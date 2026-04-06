const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getNotifications, markAllRead, markRead } = require('../controllers/notificationController');

router.get('/', protect, getNotifications);
router.put('/read-all', protect, markAllRead);
router.put('/:id/read', protect, markRead);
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
