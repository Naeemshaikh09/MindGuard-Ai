const User = require('../models/User');
const ChatMessage = require('../models/ChatMessage');
const MoodLog = require('../models/MoodLog');
const Assessment = require('../models/Assessment');
const JournalEntry = require('../models/JournalEntry');
const ForumPost = require('../models/ForumPost');
const { logAdminAction } = require('../middleware/securityLogger');

// Admin check — uses role field (preferred) with displayName fallback
const isAdmin = (req) => req.user?.role === 'admin' || req.user?.displayName === (process.env.ADMIN_USERNAME || 'admin');

// @route GET /api/admin/stats
const getAdminStats = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    const [
      totalUsers, activeToday, highRiskUsers,
      totalChats, totalJournals, totalMoods,
      recentPosts, crisisMessages,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ lastActiveAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
      User.countDocuments({ currentRiskLevel: { $in: ['high', 'critical'] } }),
      ChatMessage.countDocuments({ role: 'user' }),
      JournalEntry.countDocuments(),
      MoodLog.countDocuments(),
      ForumPost.find().sort('-createdAt').limit(10).lean(),
      ChatMessage.countDocuments({ crisisFlag: true }),
    ]);

    const riskDistribution = await User.aggregate([
      { $group: { _id: '$currentRiskLevel', count: { $sum: 1 } } },
    ]);

    const weeklySignups = await User.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    return res.json({
      success: true,
      data: {
        overview: { totalUsers, activeToday, highRiskUsers, totalChats, totalJournals, totalMoods, crisisMessages },
        riskDistribution,
        weeklySignups,
        recentPosts,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/admin/users
const getUsers = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    const { page = 1, risk, search } = req.query;
    const limit = 20;
    const filter = {};
    if (risk) filter.currentRiskLevel = risk;
    if (search) filter.displayName = { $regex: search, $options: 'i' };

    const users = await User.find(filter)
      .select('-password')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const total = await User.countDocuments(filter);

    return res.json({
      success: true,
      data: { users, total, page: parseInt(page), totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// @route DELETE /api/admin/forum/:postId
const deleteForumPost = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    await ForumPost.findByIdAndDelete(req.params.postId);
    logAdminAction(req, 'delete_forum_post', req.params.postId);
    return res.json({ success: true, message: 'Post deleted' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/admin/crisis-alerts
const getCrisisAlerts = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    const alerts = await ChatMessage.find({ crisisFlag: true, crisisLevel: { $in: ['critical', 'high'] } })
      .sort('-createdAt')
      .limit(50)
      .populate('userId', 'displayName avatar currentRiskLevel')
      .lean();

    return res.json({ success: true, data: { alerts } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAdminStats, getUsers, deleteForumPost, getCrisisAlerts };
