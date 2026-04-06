const logger = require('../utils/logger');
const User = require('../models/User');
const MoodLog = require('../models/MoodLog');
const ChatMessage = require('../models/ChatMessage');
const Assessment = require('../models/Assessment');
const JournalEntry = require('../models/JournalEntry');
const ForumPost = require('../models/ForumPost');
const Booking = require('../models/Booking');

// @route GET /api/export/my-data
// Returns all user data as JSON (DPDP Act compliance)
const exportUserData = async (req, res) => {
  try {
    const userId = req.user._id;

    const [user, moods, chats, assessments, journals, posts, bookings] = await Promise.all([
      User.findById(userId).select('-password').lean(),
      MoodLog.find({ userId }).sort('-createdAt').lean(),
      ChatMessage.find({ userId }).sort('-createdAt').limit(500).lean(),
      Assessment.find({ userId }).sort('-createdAt').lean(),
      JournalEntry.find({ userId }).sort('-createdAt').lean(),
      ForumPost.find({ userId }).sort('-createdAt').lean(),
      Booking.find({ userId }).sort('-createdAt').lean(),
    ]);

    const exportData = {
      exportedAt: new Date().toISOString(),
      exportedBy: 'MindGuard AI — DPDP Act 2023 Compliance',
      profile: {
        displayName: user.displayName,
        avatar: user.avatar,
        ageGroup: user.ageGroup,
        gender: user.gender,
        wellnessScore: user.wellnessScore,
        currentRiskLevel: user.currentRiskLevel,
        streakDays: user.streakDays,
        badges: user.badges,
        settings: user.settings,
        createdAt: user.createdAt,
      },
      moodLogs: moods.map(m => ({
        mood: m.mood,
        score: m.moodScore,
        note: m.note,
        activities: m.activities,
        sleepHours: m.sleepHours,
        energyLevel: m.energyLevel,
        date: m.createdAt,
      })),
      chatHistory: chats.map(c => ({
        role: c.role,
        content: c.content,
        dominantEmotion: c.dominantEmotion,
        sentiment: c.sentiment?.label,
        date: c.createdAt,
      })),
      assessments: assessments.map(a => ({
        type: a.type,
        totalScore: a.totalScore,
        severity: a.severity,
        riskLevel: a.riskLevel,
        recommendations: a.recommendations,
        date: a.createdAt,
      })),
      journalEntries: journals.map(j => ({
        title: j.title,
        content: j.content,
        mood: j.mood,
        dominantEmotion: j.aiAnalysis?.dominantEmotion,
        themes: j.aiAnalysis?.themes,
        date: j.createdAt,
      })),
      forumPosts: posts.map(p => ({
        content: p.content,
        category: p.category,
        likeCount: p.likeCount,
        commentCount: p.comments?.length || 0,
        date: p.createdAt,
      })),
      summary: {
        totalMoodLogs: moods.length,
        totalChats: chats.filter(c => c.role === 'user').length,
        totalAssessments: assessments.length,
        totalJournals: journals.length,
        totalForumPosts: posts.length,
        totalBookings: bookings.length,
      },
      bookings: bookings.map(b => ({
        date: b.date,
        time: b.time,
        duration: b.duration,
        mode: b.mode,
        amount: b.amount,
        status: b.status,
        paymentStatus: b.paymentStatus,
        createdAt: b.createdAt,
      })),
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="mindguard-data-${Date.now()}.json"`);
    return res.json(exportData);
  } catch (error) {
    logger.error('EXPORT ERROR:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { exportUserData };

