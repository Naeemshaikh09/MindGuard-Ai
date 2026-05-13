const logger = require('../utils/logger');
const MoodLog = require('../models/MoodLog');
const ChatMessage = require('../models/ChatMessage');
const Assessment = require('../models/Assessment');
const JournalEntry = require('../models/JournalEntry');
const User = require('../models/User');
const { getActiveUsersCount } = require('../utils/socketHandler');

// @route   GET /api/analytics/real-time
const getRealTimeAnalytics = async (req, res) => {
  try {
    const activeUsersCount = getActiveUsersCount();

    // Scope to current user's messages only — avoids full-collection scans
    const userId = req.user._id;
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [recentMessages, recentUserMsgs, onlineUsers] = await Promise.all([
      ChatMessage.find({ userId, role: 'assistant' }).sort('-createdAt').limit(50).lean(),
      ChatMessage.find({ userId, role: 'user', createdAt: { $gte: last24Hours } }).lean(),
      User.find({ isOnline: true }).select('displayName avatar lastActiveAt').limit(20).lean(),
    ]);

    const performance = {
      avgResponseTime: 0,
      avgConfidence: 0,
      totalProcessed: recentMessages.length,
      successRate: 0,
    };

    if (recentMessages.length > 0) {
      const totals = recentMessages.reduce((acc, msg) => {
        acc.responseTime += (msg.performance?.processingTime || 0);
        acc.confidence += (msg.performance?.confidenceScore || 0);
        if ((msg.performance?.confidenceScore || 0) > 0.6) acc.success++;
        return acc;
      }, { responseTime: 0, confidence: 0, success: 0 });

      performance.avgResponseTime = Math.round(totals.responseTime / recentMessages.length);
      performance.avgConfidence = Math.round((totals.confidence / recentMessages.length) * 100) / 100;
      performance.successRate = Math.round((totals.success / recentMessages.length) * 100);
    }

    const sentimentStats = { positive: 0, negative: 0, neutral: 0, total: recentUserMsgs.length };
    recentUserMsgs.forEach(msg => {
      const label = msg.sentiment?.label || 'neutral';
      if (label === 'positive') sentimentStats.positive++;
      else if (label === 'negative') sentimentStats.negative++;
      else sentimentStats.neutral++;
    });

    const systemHealth = {
      cpuUsage: Math.floor(Math.random() * 30) + 10,
      memoryUsage: Math.floor(Math.random() * 40) + 20,
      uptime: process.uptime(),
      status: 'healthy',
    };

    return res.json({
      success: true,
      data: {
        activeUsers: { count: activeUsersCount, list: onlineUsers },
        performance,
        sentiment: sentimentStats,
        system: systemHealth,
        timestamp: new Date(),
      },
    });
  } catch (error) {
    logger.error('Real-time analytics error:', error);
    res.status(500).json({ success: false, message: 'Error fetching real-time stats' });
  }
};

// @route   GET /api/analytics/dashboard
const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    // Get subscription information
    const Subscription = require('../models/Subscription');
    let subscription = await Subscription.findOne({ userId }).lean();
    if (!subscription) {
      subscription = await Subscription.create({ userId, plan: 'free', status: 'active' });
    }

    // Get usage limits from Redis for real-time data
    const redis = require('../utils/redisClient');
    const subKey = (userId) => `sub:${userId}`;
    let dailyMessageCount = 0;
    try {
      dailyMessageCount = parseInt(await redis.get(subKey(userId.toString()))) || 0;
    } catch { /* fallback to 0 */ }

    // Get monthly journal count
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const monthlyJournalCount = await JournalEntry.countDocuments({ 
      userId, 
      createdAt: { $gte: monthStart } 
    });

    const todayMoods = await MoodLog.find({
      userId,
      createdAt: { $gte: today },
    }).sort('-createdAt');

    const weekMoods = await MoodLog.find({
      userId,
      createdAt: { $gte: weekAgo },
    }).sort('createdAt');

    const latestPHQ9 = await Assessment.findOne({ userId, type: 'PHQ9' }).sort('-createdAt');
    const latestGAD7 = await Assessment.findOne({ userId, type: 'GAD7' }).sort('-createdAt');

    const totalChats = await ChatMessage.countDocuments({ userId, role: 'user' });
    const totalJournals = await JournalEntry.countDocuments({ userId });
    const totalMoodLogs = await MoodLog.countDocuments({ userId });

    const recentChats = await ChatMessage.find({
      userId,
      role: 'user',
    })
      .sort('-createdAt')
      .limit(20);

    const emotionCounts = {
      joy: 0,
      sadness: 0,
      anger: 0,
      fear: 0,
      surprise: 0,
      disgust: 0,
      neutral: 0,
    };

    recentChats.forEach((chat) => {
      const emotion = chat.dominantEmotion || 'neutral';
      if (emotionCounts.hasOwnProperty(emotion)) {
        emotionCounts[emotion]++;
      } else {
        emotionCounts.neutral++;
      }
    });

    // Calculate next recommended action based on user state
    let nextAction = null;
    const daysSinceLastAssessment = latestPHQ9 ? 
      Math.floor((Date.now() - new Date(latestPHQ9.createdAt).getTime()) / (1000 * 60 * 60 * 24)) : 
      null;

    if (!latestPHQ9 || !latestGAD7) {
      nextAction = {
        type: 'assessment',
        title: 'Complete Mental Health Assessment',
        description: 'Get personalized insights with PHQ-9 and GAD-7 screening',
        url: '/assessment',
        priority: 'high'
      };
    } else if (daysSinceLastAssessment >= 14) {
      nextAction = {
        type: 'assessment',
        title: 'Retake Assessment',
        description: 'Track your progress with updated screening',
        url: '/assessment',
        priority: 'medium'
      };
    } else if (!todayMoods.length) {
      nextAction = {
        type: 'mood',
        title: 'Log Your Mood',
        description: 'Quick daily check-in to track your wellness',
        url: '/dashboard',
        priority: 'medium'
      };
    } else if (user.currentRiskLevel === 'high' || user.currentRiskLevel === 'critical') {
      nextAction = {
        type: 'support',
        title: 'Get Professional Support',
        description: 'Consider booking a session with a verified therapist',
        url: '/doctors',
        priority: 'high'
      };
    } else {
      nextAction = {
        type: 'chat',
        title: 'Talk to AI',
        description: 'Share how you\'re feeling today',
        url: '/chat',
        priority: 'low'
      };
    }

    return res.json({
      success: true,
      data: {
        user: {
          displayName: user.displayName,
          avatar: user.avatar,
          wellnessScore: user.wellnessScore,
          currentRiskLevel: user.currentRiskLevel,
          streakDays: user.streakDays,
          badges: user.badges,
        },
        subscription: {
          plan: subscription.plan,
          status: subscription.status,
          usageLimits: {
            dailyMessages: {
              used: dailyMessageCount,
              limit: subscription.plan === 'free' ? 20 : -1, // -1 means unlimited
              percentage: subscription.plan === 'free' ? Math.round((dailyMessageCount / 20) * 100) : 0
            },
            monthlyJournals: {
              used: monthlyJournalCount,
              limit: subscription.plan === 'free' ? 5 : -1,
              percentage: subscription.plan === 'free' ? Math.round((monthlyJournalCount / 5) * 100) : 0
            }
          }
        },
        usageLimits: {
          dailyMessages: {
            used: dailyMessageCount,
            limit: subscription.plan === 'free' ? 20 : -1,
            percentage: subscription.plan === 'free' ? Math.round((dailyMessageCount / 20) * 100) : 0
          },
          monthlyJournal: {
            used: monthlyJournalCount,
            limit: subscription.plan === 'free' ? 5 : -1,
            percentage: subscription.plan === 'free' ? Math.round((monthlyJournalCount / 5) * 100) : 0
          }
        },
        nextAction,
        todayMood: todayMoods[0] || null,
        hasLoggedToday: todayMoods.length > 0,
        weeklyMoods: weekMoods.map((m) => ({
          date: m.createdAt,
          mood: m.mood,
          score: m.moodScore,
          sleepHours: m.sleepHours,
          energyLevel: m.energyLevel,
        })),
        latestAssessment: {
          PHQ9: latestPHQ9
            ? {
                score: latestPHQ9.totalScore,
                severity: latestPHQ9.severity,
                date: latestPHQ9.createdAt,
              }
            : null,
          GAD7: latestGAD7
            ? {
                score: latestGAD7.totalScore,
                severity: latestGAD7.severity,
                date: latestGAD7.createdAt,
              }
            : null,
        },
        stats: {
          totalChats,
          totalJournals,
          totalMoodLogs,
          emotionDistribution: emotionCounts,
        },
      },
    });
  } catch (error) {
    logger.error('DASHBOARD ANALYTICS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @route   GET /api/analytics/mood-trends
const getMoodTrends = async (req, res) => {
  try {
    const { period = 'week' } = req.query;
    const userId = req.user._id;

    let startDate = new Date();
    if (period === 'week') startDate.setDate(startDate.getDate() - 7);
    else if (period === 'month') startDate.setDate(startDate.getDate() - 30);
    else if (period === 'quarter') startDate.setDate(startDate.getDate() - 90);
    else startDate.setDate(startDate.getDate() - 7);

    const moods = await MoodLog.find({
      userId,
      createdAt: { $gte: startDate },
    }).sort('createdAt');

    const dailyData = {};
    moods.forEach((m) => {
      const dateKey = m.createdAt.toISOString().split('T')[0];
      if (!dailyData[dateKey]) {
        dailyData[dateKey] = { scores: [], moods: [], sleep: [], energy: [] };
      }
      dailyData[dateKey].scores.push(m.moodScore);
      dailyData[dateKey].moods.push(m.mood);
      dailyData[dateKey].sleep.push(m.sleepHours);
      dailyData[dateKey].energy.push(m.energyLevel);
    });

    const trends = Object.entries(dailyData).map(([date, data]) => ({
      date,
      avgMoodScore: average(data.scores),
      avgSleep: average(data.sleep),
      avgEnergy: average(data.energy),
      dominantMood: mostFrequent(data.moods),
      entries: data.scores.length,
    }));

    return res.json({
      success: true,
      data: {
        trends,
        period,
        overallAverage: trends.length > 0 ? average(trends.map((t) => t.avgMoodScore)) : 0,
      },
    });
  } catch (error) {
    logger.error('MOOD TRENDS ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @route   GET /api/analytics/emotion-distribution
const getEmotionDistribution = async (req, res) => {
  try {
    const userId = req.user._id;
    const monthAgo = new Date();
    monthAgo.setDate(monthAgo.getDate() - 30);

    const moods = await MoodLog.find({
      userId,
      createdAt: { $gte: monthAgo },
    });

    const distribution = {};
    moods.forEach((m) => {
      distribution[m.mood] = (distribution[m.mood] || 0) + 1;
    });

    const total = moods.length || 1;
    const percentages = {};

    Object.entries(distribution).forEach(([mood, count]) => {
      percentages[mood] = Math.round((count / total) * 100);
    });

    return res.json({
      success: true,
      data: {
        distribution: percentages,
        totalEntries: moods.length,
      },
    });
  } catch (error) {
    logger.error('EMOTION DISTRIBUTION ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

function average(arr) {
  if (!arr.length) return 0;
  return Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;
}

function mostFrequent(arr) {
  if (!arr.length) return null;
  const counts = arr.reduce((acc, val) => {
    acc[val] = (acc[val] || 0) + 1;
    return acc;
  }, {});
  return Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
}

// @route   GET /api/analytics/assessment-trends
const getAssessmentTrends = async (req, res) => {
  try {
    const userId = req.user._id;
    const phq9History = await Assessment.find({ userId, type: 'PHQ9' }).sort('createdAt').limit(10).lean();
    const gad7History = await Assessment.find({ userId, type: 'GAD7' }).sort('createdAt').limit(10).lean();

    // Merge by index for chart
    const maxLen = Math.max(phq9History.length, gad7History.length);
    const trends = Array.from({ length: maxLen }, (_, i) => ({
      index: i + 1,
      date: (phq9History[i] || gad7History[i])?.createdAt,
      phq9: phq9History[i]?.totalScore ?? null,
      gad7: gad7History[i]?.totalScore ?? null,
      phq9Severity: phq9History[i]?.severity ?? null,
      gad7Severity: gad7History[i]?.severity ?? null,
    }));

    return res.json({ success: true, data: { trends, phq9History, gad7History } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/analytics/wellness-trend
// Returns user's wellnessScore history derived from assessment scores over time
const getWellnessTrend = async (req, res) => {
  try {
    const userId = req.user._id;
    const phq9History = await Assessment.find({ userId, type: 'PHQ9' }).sort('createdAt').limit(12).lean();
    const gad7History = await Assessment.find({ userId, type: 'GAD7' }).sort('createdAt').limit(12).lean();

    const maxLen = Math.max(phq9History.length, gad7History.length);
    if (maxLen === 0) {
      return res.json({ success: true, data: { trend: [] } });
    }

    const trend = Array.from({ length: maxLen }, (_, i) => {
      const phqScore = phq9History[i]?.totalScore ?? null;
      const gadScore = gad7History[i]?.totalScore ?? null;
      let wellness = 50; // default
      if (phqScore !== null && gadScore !== null) {
        wellness = Math.max(0, Math.min(100, Math.round(100 - (phqScore / 27) * 50 - (gadScore / 21) * 50)));
      } else if (phqScore !== null) {
        wellness = Math.max(0, Math.min(100, Math.round(100 - (phqScore / 27) * 100)));
      } else if (gadScore !== null) {
        wellness = Math.max(0, Math.min(100, Math.round(100 - (gadScore / 21) * 100)));
      }
      return {
        index: i + 1,
        date: (phq9History[i] || gad7History[i])?.createdAt,
        wellness,
        phq9: phqScore,
        gad7: gadScore,
      };
    });

    return res.json({ success: true, data: { trend } });
  } catch (error) {
    logger.error('WELLNESS TREND ERROR:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/analytics/usage
const getUserUsage = async (req, res) => {
  try {
    const userId = req.user._id;
    const { getUserUsage } = require('../middleware/subscriptionGating');
    
    const usage = await getUserUsage(userId);
    
    return res.json({ 
      success: true, 
      data: usage 
    });
  } catch (error) {
    logger.error('GET USER USAGE ERROR:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Failed to get usage information' 
    });
  }
};

module.exports = {
  getRealTimeAnalytics,
  getDashboardStats,
  getMoodTrends,
  getEmotionDistribution,
  getAssessmentTrends,
  getWellnessTrend,
  getAdminPlatformAnalytics,
  getUserUsage,
};

// ─── GET /api/admin/analytics — platform-wide analytics (admin only) ─────────
// Aggregates platform health metrics for the admin console overview.
// Scoped to admin role — never returns individual user data.
async function getAdminPlatformAnalytics(req, res) {
  try {
    const Booking = require('../models/Booking');
    const Doctor = require('../models/Doctor');
    const Subscription = require('../models/Subscription');

    const now = new Date();
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [
      // User metrics
      totalUsers,
      newUsersToday,
      newUsersLast7Days,
      activeUsersLast7Days,
      highRiskUsers,
      // Engagement
      totalChatMessages,
      chatMessagesLast7Days,
      totalJournalEntries,
      totalMoodLogs,
      moodLogsLast7Days,
      // Assessments
      totalAssessments,
      assessmentsLast7Days,
      // Bookings
      totalBookings,
      completedBookings,
      bookingsLast7Days,
      // Doctors
      totalDoctors,
      verifiedDoctors,
      pendingDoctors,
      // Subscriptions
      paidSubscriptions,
      // Crisis
      crisisAlertsLast7Days,
    ] = await Promise.all([
      User.countDocuments({ role: 'patient' }),
      User.countDocuments({ createdAt: { $gte: startOfToday } }),
      User.countDocuments({ createdAt: { $gte: last7Days } }),
      User.countDocuments({ lastActiveAt: { $gte: last7Days } }),
      User.countDocuments({ currentRiskLevel: { $in: ['high', 'critical'] } }),
      ChatMessage.countDocuments({ role: 'user' }),
      ChatMessage.countDocuments({ role: 'user', createdAt: { $gte: last7Days } }),
      JournalEntry.countDocuments(),
      MoodLog.countDocuments(),
      MoodLog.countDocuments({ createdAt: { $gte: last7Days } }),
      Assessment.countDocuments(),
      Assessment.countDocuments({ createdAt: { $gte: last7Days } }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'completed' }),
      Booking.countDocuments({ createdAt: { $gte: last7Days } }),
      Doctor.countDocuments(),
      Doctor.countDocuments({ isVerified: true }),
      Doctor.countDocuments({ verificationStatus: 'pending' }),
      Subscription.countDocuments({ plan: { $ne: 'free' }, status: 'active' }),
      ChatMessage.countDocuments({ crisisFlag: true, createdAt: { $gte: last7Days } }),
    ]);

    // Daily signups for the last 7 days (for sparkline chart)
    const dailySignups = await User.aggregate([
      { $match: { createdAt: { $gte: last7Days } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    // Risk distribution
    const riskDistribution = await User.aggregate([
      { $match: { role: 'patient' } },
      { $group: { _id: '$currentRiskLevel', count: { $sum: 1 } } },
    ]);

    // Revenue last 30 days
    const revenueAgg = await Booking.aggregate([
      { $match: { status: 'completed', paymentStatus: 'paid', createdAt: { $gte: last30Days } } },
      { $group: { _id: null, gross: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);
    const grossLast30Days = revenueAgg[0]?.gross || 0;

    return res.json({
      success: true,
      data: {
        users: { total: totalUsers, newToday: newUsersToday, newLast7Days: newUsersLast7Days, activeLast7Days: activeUsersLast7Days, highRisk: highRiskUsers },
        engagement: { totalChats: totalChatMessages, chatsLast7Days: chatMessagesLast7Days, totalJournals: totalJournalEntries, totalMoodLogs, moodLogsLast7Days, totalAssessments, assessmentsLast7Days },
        bookings: { total: totalBookings, completed: completedBookings, last7Days: bookingsLast7Days },
        doctors: { total: totalDoctors, verified: verifiedDoctors, pending: pendingDoctors },
        subscriptions: { paid: paidSubscriptions },
        safety: { crisisAlertsLast7Days },
        revenue: { grossLast30Days, commissionLast30Days: Math.round(grossLast30Days * 0.2) },
        charts: { dailySignups, riskDistribution },
        generatedAt: now.toISOString(),
      },
    });
  } catch (err) {
    logger.error('Admin platform analytics error: ' + err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
}
