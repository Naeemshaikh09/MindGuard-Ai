const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getNotifications, markAllRead, markRead } = require('../controllers/notificationController');

router.get('/', protect, getNotifications);
router.put('/read-all', protect, markAllRead);
router.put('/:id/read', protect, markRead);

// Admin: send notification to a specific user
router.post('/', protect, async (req, res) => {
  try {
    const User = require('../models/User');
    const user = await User.findById(req.user._id).select('role displayName');
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const isAdmin = user?.role === 'admin' || user?.role === 'developer' || user?.displayName === adminUsername;
    if (!isAdmin) {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    const { userId, type, title, message, link } = req.body;
    if (!userId || !title || !message) {
      return res.status(400).json({ success: false, message: 'userId, title, and message are required' });
    }
    const { createNotification } = require('../controllers/notificationController');
    await createNotification(userId, type || 'system', title, message, link || null);
    return res.json({ success: true, message: 'Notification sent' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});
// Push notification subscription — stores endpoint for server-sent push
router.post('/subscribe', protect, async (req, res) => {
  try {
    // Store subscription endpoint (for future server-push implementation)
    // For now, just acknowledge — push notifications work via service worker
    return res.json({ success: true, message: 'Push subscription registered' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
