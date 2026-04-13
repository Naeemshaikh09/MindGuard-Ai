const logger = require('../utils/logger');
const MoodLog = require('../models/MoodLog');
const User = require('../models/User');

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

module.exports = {
  logMood,
  getTodayMood,
  getWeekMoods,
  getMonthMoods,
  deleteMoodLog,
  updateMoodLog,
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
