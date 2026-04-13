const Notification = require('../models/Notification');

// ─── GET /api/notifications ───────────────────────────────────────────────────
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort('-createdAt').limit(30);
    const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });
    return res.json({ success: true, data: { notifications, unreadCount } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/notifications/read-all ─────────────────────────────────────────
const markAllRead = async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    return res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/notifications/:id/read ─────────────────────────────────────────
const markRead = async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID' });
    }
    await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { isRead: true });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Helper: create notification ─────────────────────────────────────────────
async function createNotification(userId, type, title, message, link = '', metadata = {}) {
  try {
    const notif = await Notification.create({ userId, type, title, message, link, metadata });
    // Push real-time notification via Socket.io (non-blocking)
    try {
      const { pushNotificationToUser } = require('../utils/socketHandler');
      pushNotificationToUser(userId.toString(), {
        _id: notif._id, type, title, message, link, isRead: false, createdAt: notif.createdAt,
      });
    } catch { /* socket may not be ready */ }
  } catch (err) {
    // Log but never throw — notification failure must not break the calling flow
    const logger = require('../utils/logger');
    logger.warn(`createNotification failed for userId=${userId}: ${err.message}`);
  }
}

module.exports = { getNotifications, markAllRead, markRead, createNotification };
