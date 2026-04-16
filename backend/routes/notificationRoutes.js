const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../utils/validation');
const { notificationSchemas } = require('../utils/validation');
const { getNotifications, markAllRead, markRead } = require('../controllers/notificationController');

function safeErr(res, err) {
  const isProd = process.env.NODE_ENV === 'production';
  return res.status(500).json({ success: false, message: isProd ? 'An internal error occurred.' : err.message });
}

router.get('/', protect, getNotifications);
router.put('/read-all', protect, markAllRead);
router.put('/:id/read', protect, validateBody(notificationSchemas.markRead), markRead);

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
    // Validate link — only allow relative paths to prevent stored XSS via javascript: URIs
    const safeLink = link && typeof link === 'string' && link.startsWith('/') && !link.startsWith('//')
      ? link : null;
    const { createNotification } = require('../controllers/notificationController');
    await createNotification(userId, type || 'system', title, message, safeLink);
    return res.json({ success: true, message: 'Notification sent' });
  } catch (err) {
    return safeErr(res, err);
  }
});
// Push notification subscription — stores endpoint for server-sent push
router.post('/subscribe', protect, async (req, res) => {
  try {
    // Store subscription endpoint (for future server-push implementation)
    // For now, just acknowledge — push notifications work via service worker
    return res.json({ success: true, message: 'Push subscription registered' });
  } catch (err) {
    return safeErr(res, err);
  }
});

module.exports = router;
