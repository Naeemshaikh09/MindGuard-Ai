const logger = require('../utils/logger');
const User = require('../models/User');
const MoodLog = require('../models/MoodLog');
const ChatMessage = require('../models/ChatMessage');
const Assessment = require('../models/Assessment');
const JournalEntry = require('../models/JournalEntry');
const ForumPost = require('../models/ForumPost');
const Booking = require('../models/Booking');
const redis = require('../utils/redisClient');

const EXPORT_COOLDOWN_TTL = 24 * 60 * 60; // 24 hours in seconds

// @route GET /api/export/my-data
// Returns all user data as JSON (DPDP Act compliance)
const exportUserData = async (req, res) => {
  try {
    const userId = req.user._id;
    const userIdStr = userId.toString();

    // Rate limit — 1 export per 24 hours per user (Redis-backed, survives restarts)
    const cooldownKey = `export_cooldown:${userIdStr}`;
    const lastExport = await redis.get(cooldownKey);
    if (lastExport) {
      const ttl = await redis.ttl(cooldownKey);
      const hoursLeft = Math.ceil(ttl / 3600);
      return res.status(429).json({ success: false, message: `Data export is limited to once per 24 hours. Try again in ${hoursLeft} hour(s).` });
    }
    await redis.set(cooldownKey, '1', 'EX', EXPORT_COOLDOWN_TTL);

    const ConsentLog = require('../models/ConsentLog');
    const SessionSummary = require('../models/SessionSummary');
    const [user, moods, chats, assessments, journals, posts, bookings, consentHistory, sessionSummaries] = await Promise.all([
      User.findById(userId).select('-password').lean(),
      MoodLog.find({ userId }).sort('-createdAt').lean(),
      ChatMessage.find({ userId }).sort('-createdAt').limit(500).lean(),
      Assessment.find({ userId }).sort('-createdAt').lean(),
      JournalEntry.find({ userId }).sort('-createdAt').lean(),
      ForumPost.find({ userId }).sort('-createdAt').lean(),
      Booking.find({ userId }).sort('-createdAt').lean(),
      ConsentLog.find({ userId }).sort('-createdAt').lean(),
      SessionSummary.find({ userId }).sort('-createdAt').select('-transcript').lean(),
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
        totalSessionSummaries: sessionSummaries.length,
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
      sessionSummaries: sessionSummaries.map(s => ({
        summary: s.summary,
        emotionalThemes: s.emotionalThemes,
        keyPoints: s.keyPoints,
        copingRecommendations: s.copingRecommendations,
        riskLevel: s.riskLevel,
        overallSentiment: s.overallSentiment,
        followUpInterval: s.followUpInterval,
        nextGoals: s.nextGoals,
        createdAt: s.createdAt,
      })),
      // v2 arch: consent history included per DPDP Act 2023
      consentHistory: consentHistory.map(c => ({
        consentType: c.consentType,
        granted: c.granted,
        value: c.value ?? c.granted,
        date: c.createdAt,
      })),
    };

    // Log export to AuditLog
    const AuditLog = require('../models/AuditLog');
    AuditLog.create({
      userId,
      action: 'export_data',
      resource: 'user',
      resourceId: userIdStr,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    }).catch(() => {});

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="mindguard-data-${Date.now()}.json"`);
    return res.json(exportData);
  } catch (error) {
    logger.error('EXPORT ERROR:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { exportUserData };

