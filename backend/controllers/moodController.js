const logger = require('../utils/logger');
const MoodLog = require('../models/MoodLog');
const User = require('../models/User');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// @route   POST /api/mood/log
const logMood = async (req, res) => {
  try {
    const body = req.body || {};
    const { mood, moodScore, note, activities, sleepHours, energyLevel } = body;
    const userId = req.user._id;

    if (!mood || moodScore === undefined || moodScore === null) {
      return res.status(400).json({ success: false, message: 'Mood and mood score are required' });
    }

    // Validate moodScore is a number in range 1-10
    const score = Number(moodScore);
    if (!Number.isFinite(score) || score < 1 || score > 10) {
      return res.status(400).json({ success: false, message: 'moodScore must be a number between 1 and 10' });
    }

    // Validate sleepHours if provided
    const sleep = sleepHours !== undefined ? Number(sleepHours) : 7;
    if (!Number.isFinite(sleep) || sleep < 0 || sleep > 24) {
      return res.status(400).json({ success: false, message: 'sleepHours must be between 0 and 24' });
    }

    // Validate energyLevel if provided
    const energy = energyLevel !== undefined ? Number(energyLevel) : 5;
    if (!Number.isFinite(energy) || energy < 1 || energy > 10) {
      return res.status(400).json({ success: false, message: 'energyLevel must be between 1 and 10' });
    }

    const moodLog = await MoodLog.create({
      userId,
      mood,
      moodScore: score,
      note: note || '',
      activities: activities || [],
      sleepHours: sleep,
      energyLevel: energy,
    });

    const user = await User.findById(userId);
    const newStreak = user.updateStreak();
    await user.save();

    let newBadge = null;

    if (newStreak >= 7 && !user.badges.includes('week_warrior')) {
      await User.findByIdAndUpdate(userId, {
        $push: { badges: 'week_warrior' },
      });
      newBadge = 'week_warrior';
    } else if (newStreak >= 30 && !user.badges.includes('champion')) {
      await User.findByIdAndUpdate(userId, {
        $push: { badges: 'champion' },
      });
      newBadge = 'champion';
    }

    return res.status(201).json({
      success: true,
      message: 'Mood logged successfully! 🌟',
      data: {
        moodLog,
        streakDays: newStreak,
        newBadge,
      },
    });
  } catch (error) {
    logger.error('LOG MOOD ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @route   GET /api/mood/today
const getTodayMood = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayMoods = await MoodLog.find({
      userId: req.user._id,
      createdAt: { $gte: today, $lt: tomorrow },
    }).sort('-createdAt');

    return res.json({
      success: true,
      data: {
        moods: todayMoods,
        hasLoggedToday: todayMoods.length > 0,
      },
    });
  } catch (error) {
    logger.error('GET TODAY MOOD ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @route   GET /api/mood/week
const getWeekMoods = async (req, res) => {
  try {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const moods = await MoodLog.find({
      userId: req.user._id,
      createdAt: { $gte: weekAgo },
    }).sort('createdAt');

    const dailyData = {};

    moods.forEach((m) => {
      const dateKey = m.createdAt.toISOString().split('T')[0];

      if (!dailyData[dateKey]) {
        dailyData[dateKey] = { scores: [], moods: [], sleepHours: [] };
      }

      dailyData[dateKey].scores.push(m.moodScore);
      dailyData[dateKey].moods.push(m.mood);
      dailyData[dateKey].sleepHours.push(m.sleepHours);
    });

    const weeklyTrend = Object.entries(dailyData).map(([date, data]) => ({
      date,
      avgScore: roundOne(data.scores.reduce((a, b) => a + b, 0) / data.scores.length),
      dominantMood: getMostFrequent(data.moods),
      avgSleep: roundOne(data.sleepHours.reduce((a, b) => a + b, 0) / data.sleepHours.length),
    }));

    const overallAvg =
      moods.length > 0
        ? roundOne(moods.reduce((sum, m) => sum + m.moodScore, 0) / moods.length)
        : 0;

    return res.json({
      success: true,
      data: {
        weeklyTrend,
        overallAverage: overallAvg,
        totalEntries: moods.length,
        trend: calculateTrend(weeklyTrend),
      },
    });
  } catch (error) {
    logger.error('GET WEEK MOODS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @route   GET /api/mood/month
const getMonthMoods = async (req, res) => {
  try {
    const monthAgo = new Date();
    monthAgo.setDate(monthAgo.getDate() - 30);

    const moods = await MoodLog.find({
      userId: req.user._id,
      createdAt: { $gte: monthAgo },
    }).sort('createdAt');

    const dailyData = {};

    moods.forEach((m) => {
      const dateKey = m.createdAt.toISOString().split('T')[0];

      if (!dailyData[dateKey]) {
        dailyData[dateKey] = { scores: [] };
      }

      dailyData[dateKey].scores.push(m.moodScore);
    });

    const monthlyTrend = Object.entries(dailyData).map(([date, data]) => ({
      date,
      avgScore: roundOne(data.scores.reduce((a, b) => a + b, 0) / data.scores.length),
    }));

    return res.json({
      success: true,
      data: {
        monthlyTrend,
        totalEntries: moods.length,
      },
    });
  } catch (error) {
    logger.error('GET MONTH MOODS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

function getMostFrequent(arr) {
  const freq = {};
  arr.forEach((item) => {
    freq[item] = (freq[item] || 0) + 1;
  });
  return Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0] || 'neutral';
}

function calculateTrend(data) {
  if (data.length < 2) return 'stable';

  const firstHalf = data.slice(0, Math.floor(data.length / 2));
  const secondHalf = data.slice(Math.floor(data.length / 2));

  const firstAvg =
    firstHalf.reduce((sum, item) => sum + item.avgScore, 0) / firstHalf.length;
  const secondAvg =
    secondHalf.reduce((sum, item) => sum + item.avgScore, 0) / secondHalf.length;

  if (secondAvg > firstAvg + 0.5) return 'improving';
  if (secondAvg < firstAvg - 0.5) return 'declining';
  return 'stable';
}

function roundOne(value) {
  return Math.round(value * 10) / 10;
}

// ─── GET /api/mood/insights ──────────────────────────────────────────────────
// AI-powered mood insights and pattern detection
const getMoodInsights = async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Get last 30 days of mood data
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const moods = await MoodLog.find({
      userId,
      createdAt: { $gte: thirtyDaysAgo }
    }).sort('createdAt').lean();

    if (moods.length < 7) {
      return res.json({
        success: true,
        data: {
          insights: ['Log your mood for at least a week to get personalized insights'],
          patterns: [],
          recommendations: ['Try logging your mood daily to track patterns'],
          moodTrend: 'insufficient_data',
          averageScore: 0,
          totalEntries: moods.length
        }
      });
    }

    // Analyze patterns
    const patterns = detectMoodPatterns(moods);
    const insights = generateMoodInsights(moods, patterns);
    const recommendations = generateMoodRecommendations(moods, patterns);
    
    // Calculate overall metrics
    const averageScore = moods.reduce((sum, m) => sum + m.moodScore, 0) / moods.length;
    const recentWeek = moods.slice(-7);
    const previousWeek = moods.slice(-14, -7);
    
    let moodTrend = 'stable';
    if (recentWeek.length >= 3 && previousWeek.length >= 3) {
      const recentAvg = recentWeek.reduce((sum, m) => sum + m.moodScore, 0) / recentWeek.length;
      const previousAvg = previousWeek.reduce((sum, m) => sum + m.moodScore, 0) / previousWeek.length;
      
      if (recentAvg > previousAvg + 0.5) moodTrend = 'improving';
      else if (recentAvg < previousAvg - 0.5) moodTrend = 'declining';
    }

    return res.json({
      success: true,
      data: {
        insights,
        patterns,
        recommendations,
        moodTrend,
        averageScore: roundOne(averageScore),
        totalEntries: moods.length,
        weeklyComparison: {
          recent: recentWeek.length > 0 ? roundOne(recentWeek.reduce((sum, m) => sum + m.moodScore, 0) / recentWeek.length) : 0,
          previous: previousWeek.length > 0 ? roundOne(previousWeek.reduce((sum, m) => sum + m.moodScore, 0) / previousWeek.length) : 0
        }
      }
    });

  } catch (error) {
    logger.error('GET MOOD INSIGHTS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate mood insights'
    });
  }
};

// ─── GET /api/mood/predictions ───────────────────────────────────────────────
// AI-powered mood predictions based on patterns
const getMoodPredictions = async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Get last 60 days for better prediction accuracy
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
    
    const moods = await MoodLog.find({
      userId,
      createdAt: { $gte: sixtyDaysAgo }
    }).sort('createdAt').lean();

    if (moods.length < 14) {
      return res.json({
        success: true,
        data: {
          predictions: [],
          confidence: 0,
          message: 'Need at least 2 weeks of mood data for predictions',
          riskFactors: [],
          protectiveFactors: []
        }
      });
    }

    const predictions = await generateMoodPredictions(moods);
    
    return res.json({
      success: true,
      data: predictions
    });

  } catch (error) {
    logger.error('GET MOOD PREDICTIONS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate mood predictions'
    });
  }
};

// ─── GET /api/mood/weekly-report ─────────────────────────────────────────────
// Generate comprehensive weekly mood report
const generateWeeklyReport = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).select('displayName email').lean();
    
    // Get last week's data
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    const weekMoods = await MoodLog.find({
      userId,
      createdAt: { $gte: weekAgo }
    }).sort('createdAt').lean();

    // Get previous week for comparison
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    
    const previousWeekMoods = await MoodLog.find({
      userId,
      createdAt: { $gte: twoWeeksAgo, $lt: weekAgo }
    }).sort('createdAt').lean();

    const report = await generateComprehensiveWeeklyReport(weekMoods, previousWeekMoods, user);
    
    return res.json({
      success: true,
      data: {
        weekSummary: report,
        insights: report.insights,
        recommendations: report.recommendations
      }
    });

  } catch (error) {
    logger.error('GENERATE WEEKLY REPORT ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate weekly report'
    });
  }
};

// ─── HELPER FUNCTIONS ────────────────────────────────────────────────────────

function detectMoodPatterns(moods) {
  const patterns = [];
  
  // Day of week patterns
  const dayPatterns = {};
  moods.forEach(mood => {
    const day = new Date(mood.createdAt).getDay();
    const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day];
    if (!dayPatterns[dayName]) dayPatterns[dayName] = [];
    dayPatterns[dayName].push(mood.moodScore);
  });

  // Find consistently low/high days
  Object.entries(dayPatterns).forEach(([day, scores]) => {
    if (scores.length >= 3) {
      const avg = scores.reduce((sum, score) => sum + score, 0) / scores.length;
      if (avg <= 4) {
        patterns.push({
          type: 'day_pattern',
          description: `Mood tends to be lower on ${day}s`,
          severity: 'medium',
          day,
          averageScore: roundOne(avg)
        });
      } else if (avg >= 8) {
        patterns.push({
          type: 'day_pattern',
          description: `Mood tends to be higher on ${day}s`,
          severity: 'positive',
          day,
          averageScore: roundOne(avg)
        });
      }
    }
  });

  // Sleep correlation
  const sleepMoodCorrelation = calculateSleepMoodCorrelation(moods);
  if (sleepMoodCorrelation.correlation > 0.6) {
    patterns.push({
      type: 'sleep_correlation',
      description: 'Better sleep strongly correlates with better mood',
      severity: 'positive',
      correlation: roundOne(sleepMoodCorrelation.correlation)
    });
  } else if (sleepMoodCorrelation.correlation < -0.4) {
    patterns.push({
      type: 'sleep_correlation',
      description: 'Poor sleep appears to negatively impact mood',
      severity: 'high',
      correlation: roundOne(sleepMoodCorrelation.correlation)
    });
  }

  // Streak patterns
  const streaks = calculateMoodStreaks(moods);
  if (streaks.longestLowStreak >= 3) {
    patterns.push({
      type: 'streak_pattern',
      description: `Experienced ${streaks.longestLowStreak} consecutive days of low mood`,
      severity: 'high',
      streakLength: streaks.longestLowStreak
    });
  }

  return patterns;
}

function generateMoodInsights(moods, patterns) {
  const insights = [];
  
  // Overall trend insight
  const recentWeek = moods.slice(-7);
  const previousWeek = moods.slice(-14, -7);
  
  if (recentWeek.length >= 3 && previousWeek.length >= 3) {
    const recentAvg = recentWeek.reduce((sum, m) => sum + m.moodScore, 0) / recentWeek.length;
    const previousAvg = previousWeek.reduce((sum, m) => sum + m.moodScore, 0) / previousWeek.length;
    
    if (recentAvg > previousAvg + 0.5) {
      insights.push('Your mood has been improving this week compared to last week! 📈');
    } else if (recentAvg < previousAvg - 0.5) {
      insights.push('Your mood has been lower this week. Consider what might be affecting you. 💙');
    } else {
      insights.push('Your mood has been relatively stable this week.');
    }
  }

  // Consistency insight
  const moodVariance = calculateVariance(moods.map(m => m.moodScore));
  if (moodVariance < 2) {
    insights.push('Your mood has been quite consistent, which shows good emotional stability.');
  } else if (moodVariance > 6) {
    insights.push('Your mood has been quite variable. Consider tracking what triggers these changes.');
  }

  // Activity correlation
  const activityInsights = analyzeActivityCorrelations(moods);
  insights.push(...activityInsights);

  return insights;
}

function generateMoodRecommendations(moods, patterns) {
  const recommendations = [];
  
  // Based on patterns
  patterns.forEach(pattern => {
    switch (pattern.type) {
      case 'day_pattern':
        if (pattern.severity === 'medium' || pattern.severity === 'high') {
          recommendations.push(`Plan self-care activities for ${pattern.day}s when your mood tends to be lower`);
        }
        break;
      case 'sleep_correlation':
        if (pattern.severity === 'high') {
          recommendations.push('Focus on improving sleep quality - it significantly impacts your mood');
        }
        break;
      case 'streak_pattern':
        recommendations.push('Consider reaching out for support during difficult periods');
        break;
    }
  });

  // General recommendations based on recent mood
  const recentAvg = moods.slice(-7).reduce((sum, m) => sum + m.moodScore, 0) / Math.min(moods.length, 7);
  
  if (recentAvg < 5) {
    recommendations.push('Try incorporating one small positive activity into your daily routine');
    recommendations.push('Consider talking to someone you trust about how you\'re feeling');
  } else if (recentAvg > 7) {
    recommendations.push('Great job maintaining positive mood! Keep up the good habits');
  }

  // Always include general wellness tips
  recommendations.push('Continue tracking your mood daily to identify helpful patterns');
  
  return recommendations;
}

async function generateMoodPredictions(moods) {
  try {
    // Generate predictions for next 3 days
    const predictions = [];
    
    // Analyze recent trend
    const recentWeek = moods.slice(-7);
    const trend = recentWeek.length >= 5 ? calculateTrendDirection(recentWeek.map(m => m.moodScore)) : 'stable';
    
    // Generate predictions for next 3 days
    for (let i = 1; i <= 3; i++) {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + i);
      const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][futureDate.getDay()];
      
      // Base prediction on trend and day-of-week patterns
      const dayMoods = moods.filter(m => new Date(m.createdAt).getDay() === futureDate.getDay());
      const dayAvg = dayMoods.length > 0 ? dayMoods.reduce((sum, m) => sum + m.moodScore, 0) / dayMoods.length : 5;
      
      let prediction, confidence, description;
      
      if (trend === 'improving') {
        prediction = 'mood_improvement';
        confidence = 0.7;
        description = `${dayName}: Your mood trend suggests continued improvement`;
      } else if (trend === 'declining') {
        prediction = 'mood_decline_risk';
        confidence = 0.6;
        description = `${dayName}: Consider extra self-care as your mood has been declining`;
      } else if (dayAvg < 4.5) {
        prediction = 'challenging_day';
        confidence = 0.6;
        description = `${dayName}: This day tends to be more challenging for you`;
      } else {
        prediction = 'stable_mood';
        confidence = 0.5;
        description = `${dayName}: Mood likely to remain stable based on your patterns`;
      }
      
      predictions.push({
        day: i,
        date: futureDate.toISOString().split('T')[0],
        dayName,
        prediction,
        confidence,
        description
      });
    }

    // Ensure exactly 3 predictions
    while (predictions.length < 3) {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + predictions.length + 1);
      const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][futureDate.getDay()];
      
      predictions.push({
        day: predictions.length + 1,
        date: futureDate.toISOString().split('T')[0],
        dayName,
        prediction: 'stable_mood',
        confidence: 0.5,
        description: `${dayName}: Mood likely to remain stable`
      });
    }

    return {
      predictions: predictions.slice(0, 3), // Ensure exactly 3
      confidence: predictions.length > 0 ? 0.65 : 0,
      riskFactors: identifyRiskFactors(moods),
      protectiveFactors: identifyProtectiveFactors(moods)
    };

  } catch (error) {
    logger.error('Mood prediction error:', error);
    return {
      predictions: [
        { day: 1, date: new Date(Date.now() + 86400000).toISOString().split('T')[0], dayName: 'Tomorrow', prediction: 'stable_mood', confidence: 0.5, description: 'Mood likely to remain stable' },
        { day: 2, date: new Date(Date.now() + 172800000).toISOString().split('T')[0], dayName: 'Day After', prediction: 'stable_mood', confidence: 0.5, description: 'Mood likely to remain stable' },
        { day: 3, date: new Date(Date.now() + 259200000).toISOString().split('T')[0], dayName: 'In 3 Days', prediction: 'stable_mood', confidence: 0.5, description: 'Mood likely to remain stable' }
      ],
      confidence: 0,
      riskFactors: [],
      protectiveFactors: []
    };
  }
}

async function generateComprehensiveWeeklyReport(weekMoods, previousWeekMoods, user) {
  const report = {
    user: {
      name: user.displayName,
      reportDate: new Date().toISOString().split('T')[0]
    },
    summary: {
      totalEntries: weekMoods.length,
      averageScore: weekMoods.length > 0 ? roundOne(weekMoods.reduce((sum, m) => sum + m.moodScore, 0) / weekMoods.length) : 0,
      bestDay: null,
      challengingDay: null,
      moodRange: { min: 10, max: 0 }
    },
    comparison: {
      previousWeekAverage: previousWeekMoods.length > 0 ? roundOne(previousWeekMoods.reduce((sum, m) => sum + m.moodScore, 0) / previousWeekMoods.length) : 0,
      change: 0,
      trend: 'stable'
    },
    insights: [],
    recommendations: [],
    achievements: [],
    weeklyGoals: []
  };

  if (weekMoods.length > 0) {
    // Calculate summary stats
    weekMoods.forEach(mood => {
      if (mood.moodScore < report.summary.moodRange.min) report.summary.moodRange.min = mood.moodScore;
      if (mood.moodScore > report.summary.moodRange.max) report.summary.moodRange.max = mood.moodScore;
    });

    // Find best and challenging days
    const dailyAverages = {};
    weekMoods.forEach(mood => {
      const date = mood.createdAt.toISOString().split('T')[0];
      if (!dailyAverages[date]) dailyAverages[date] = { scores: [], date };
      dailyAverages[date].scores.push(mood.moodScore);
    });

    Object.values(dailyAverages).forEach(day => {
      day.average = day.scores.reduce((sum, score) => sum + score, 0) / day.scores.length;
    });

    const sortedDays = Object.values(dailyAverages).sort((a, b) => b.average - a.average);
    if (sortedDays.length > 0) {
      report.summary.bestDay = { date: sortedDays[0].date, score: roundOne(sortedDays[0].average) };
      report.summary.challengingDay = { date: sortedDays[sortedDays.length - 1].date, score: roundOne(sortedDays[sortedDays.length - 1].average) };
    }

    // Comparison with previous week
    if (previousWeekMoods.length > 0) {
      report.comparison.change = roundOne(report.summary.averageScore - report.comparison.previousWeekAverage);
      if (report.comparison.change > 0.5) report.comparison.trend = 'improving';
      else if (report.comparison.change < -0.5) report.comparison.trend = 'declining';
    }

    // Generate insights
    if (report.comparison.trend === 'improving') {
      report.insights.push('🎉 Your mood improved this week compared to last week!');
    } else if (report.comparison.trend === 'declining') {
      report.insights.push('💙 Your mood was lower this week. Remember, it\'s okay to have difficult periods.');
    }

    if (weekMoods.length >= 5) {
      report.insights.push(`✅ Great consistency! You logged your mood ${weekMoods.length} times this week.`);
      report.achievements.push('Consistent mood tracking');
    }

    // Sleep analysis
    const sleepData = weekMoods.filter(m => m.sleepHours).map(m => m.sleepHours);
    if (sleepData.length > 0) {
      const avgSleep = sleepData.reduce((sum, hours) => sum + hours, 0) / sleepData.length;
      if (avgSleep >= 7) {
        report.insights.push('😴 Good sleep habits this week - keep it up!');
      } else {
        report.insights.push('😴 Consider prioritizing sleep - it can significantly impact mood.');
        report.recommendations.push('Aim for 7-9 hours of sleep per night');
      }
    }

    // Generate recommendations
    if (report.summary.averageScore < 5) {
      report.recommendations.push('Consider reaching out to a friend or counselor for support');
      report.recommendations.push('Try incorporating one small positive activity daily');
    } else if (report.summary.averageScore > 7) {
      report.recommendations.push('Keep up the great work with your mental wellness!');
    }

    report.recommendations.push('Continue daily mood tracking to identify helpful patterns');

    // Weekly goals
    report.weeklyGoals.push('Log mood at least 5 days this week');
    if (report.summary.averageScore < 6) {
      report.weeklyGoals.push('Try one new self-care activity');
    }
    report.weeklyGoals.push('Maintain consistent sleep schedule');
  }

  return report;
}

// ─── UTILITY FUNCTIONS ───────────────────────────────────────────────────────

function calculateSleepMoodCorrelation(moods) {
  const sleepMoodPairs = moods.filter(m => m.sleepHours).map(m => ({ sleep: m.sleepHours, mood: m.moodScore }));
  
  if (sleepMoodPairs.length < 5) {
    return { correlation: 0, significance: 'insufficient_data' };
  }

  // Simple correlation calculation
  const n = sleepMoodPairs.length;
  const sumSleep = sleepMoodPairs.reduce((sum, pair) => sum + pair.sleep, 0);
  const sumMood = sleepMoodPairs.reduce((sum, pair) => sum + pair.mood, 0);
  const sumSleepMood = sleepMoodPairs.reduce((sum, pair) => sum + (pair.sleep * pair.mood), 0);
  const sumSleepSq = sleepMoodPairs.reduce((sum, pair) => sum + (pair.sleep * pair.sleep), 0);
  const sumMoodSq = sleepMoodPairs.reduce((sum, pair) => sum + (pair.mood * pair.mood), 0);

  const numerator = (n * sumSleepMood) - (sumSleep * sumMood);
  const denominator = Math.sqrt(((n * sumSleepSq) - (sumSleep * sumSleep)) * ((n * sumMoodSq) - (sumMood * sumMood)));

  const correlation = denominator === 0 ? 0 : numerator / denominator;
  
  return {
    correlation: isNaN(correlation) ? 0 : correlation,
    significance: Math.abs(correlation) > 0.5 ? 'significant' : 'weak'
  };
}

function calculateMoodStreaks(moods) {
  let longestLowStreak = 0;
  let longestHighStreak = 0;
  let currentLowStreak = 0;
  let currentHighStreak = 0;

  moods.forEach(mood => {
    if (mood.moodScore <= 4) {
      currentLowStreak++;
      currentHighStreak = 0;
      longestLowStreak = Math.max(longestLowStreak, currentLowStreak);
    } else if (mood.moodScore >= 7) {
      currentHighStreak++;
      currentLowStreak = 0;
      longestHighStreak = Math.max(longestHighStreak, currentHighStreak);
    } else {
      currentLowStreak = 0;
      currentHighStreak = 0;
    }
  });

  return { longestLowStreak, longestHighStreak };
}

function calculateVariance(scores) {
  if (scores.length === 0) return 0;
  const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length;
  return variance;
}

function analyzeActivityCorrelations(moods) {
  const insights = [];
  const activityMoodMap = {};

  moods.forEach(mood => {
    if (mood.activities && mood.activities.length > 0) {
      mood.activities.forEach(activity => {
        if (!activityMoodMap[activity]) activityMoodMap[activity] = [];
        activityMoodMap[activity].push(mood.moodScore);
      });
    }
  });

  Object.entries(activityMoodMap).forEach(([activity, scores]) => {
    if (scores.length >= 3) {
      const avg = scores.reduce((sum, score) => sum + score, 0) / scores.length;
      if (avg >= 7) {
        insights.push(`${activity} seems to boost your mood! Consider doing it more often.`);
      } else if (avg <= 4) {
        insights.push(`${activity} might be challenging for your mood. Consider modifying or reducing it.`);
      }
    }
  });

  return insights;
}

function calculateTrendDirection(scores) {
  if (scores.length < 3) return 'stable';
  
  const firstHalf = scores.slice(0, Math.floor(scores.length / 2));
  const secondHalf = scores.slice(Math.floor(scores.length / 2));
  
  const firstAvg = firstHalf.reduce((sum, score) => sum + score, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((sum, score) => sum + score, 0) / secondHalf.length;
  
  if (secondAvg > firstAvg + 0.5) return 'improving';
  if (secondAvg < firstAvg - 0.5) return 'declining';
  return 'stable';
}

function identifyRiskFactors(moods) {
  const riskFactors = [];
  
  // Low sleep correlation
  const sleepCorr = calculateSleepMoodCorrelation(moods);
  if (sleepCorr.correlation < -0.4) {
    riskFactors.push('Poor sleep quality affecting mood');
  }

  // Consistent low mood
  const recentMoods = moods.slice(-7);
  const lowMoodDays = recentMoods.filter(m => m.moodScore <= 4).length;
  if (lowMoodDays >= 3) {
    riskFactors.push('Multiple days of low mood recently');
  }

  return riskFactors;
}

function identifyProtectiveFactors(moods) {
  const protectiveFactors = [];
  
  // Good sleep correlation
  const sleepCorr = calculateSleepMoodCorrelation(moods);
  if (sleepCorr.correlation > 0.5) {
    protectiveFactors.push('Good sleep habits supporting mood');
  }

  // Consistent tracking
  if (moods.length >= 20) {
    protectiveFactors.push('Consistent mood tracking and self-awareness');
  }

  // Recent positive trend
  const recentMoods = moods.slice(-7);
  const avgRecent = recentMoods.reduce((sum, m) => sum + m.moodScore, 0) / recentMoods.length;
  if (avgRecent >= 6) {
    protectiveFactors.push('Generally positive mood recently');
  }

  return protectiveFactors;
}

module.exports = {
  logMood,
  getTodayMood,
  getWeekMoods,
  getMonthMoods,
  deleteMoodLog,
  updateMoodLog,
  getMoodInsights,
  getMoodPredictions,
  generateWeeklyReport,
};

// ─── DELETE /api/mood/:id ─────────────────────────────────────────────────────
async function deleteMoodLog(req, res) {
  try {
    const log = await MoodLog.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!log) return res.status(404).json({ success: false, message: 'Mood log not found' });
    return res.json({ success: true, message: 'Mood log deleted' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── PUT /api/mood/:id ────────────────────────────────────────────────────────
async function updateMoodLog(req, res) {
  try {
    const { mood, moodScore, note, sleepHours, energyLevel } = req.body;

    // Validate ranges if provided
    if (moodScore !== undefined) {
      const score = Number(moodScore);
      if (!Number.isFinite(score) || score < 1 || score > 10) {
        return res.status(400).json({ success: false, message: 'moodScore must be between 1 and 10' });
      }
    }
    if (sleepHours !== undefined) {
      const sleep = Number(sleepHours);
      if (!Number.isFinite(sleep) || sleep < 0 || sleep > 24) {
        return res.status(400).json({ success: false, message: 'sleepHours must be between 0 and 24' });
      }
    }
    if (energyLevel !== undefined) {
      const energy = Number(energyLevel);
      if (!Number.isFinite(energy) || energy < 1 || energy > 10) {
        return res.status(400).json({ success: false, message: 'energyLevel must be between 1 and 10' });
      }
    }

    const log = await MoodLog.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { mood, moodScore, note, sleepHours, energyLevel },
      { returnDocument: 'after', runValidators: true }
    );
    if (!log) return res.status(404).json({ success: false, message: 'Mood log not found' });
    return res.json({ success: true, message: 'Mood log updated', data: { moodLog: log } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
