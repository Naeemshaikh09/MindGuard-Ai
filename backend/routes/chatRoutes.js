const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');

const chatController = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

// Per-user rate limit: max 30 messages per minute
// Uses ipKeyGenerator helper to properly handle IPv6 addresses
const chatRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  keyGenerator: (req) => {
    // Prefer user ID if authenticated, fall back to IP (with IPv6 support)
    if (req.user?._id) return req.user._id.toString();
    return ipKeyGenerator(req);
  },
  message: { success: false, message: 'Too many messages. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.get('/ping', (req, res) => res.json({ success: true, message: 'Chat route working' }));

router.post('/send', protect, chatRateLimit, chatController.sendMessage);
router.get('/analysis', protect, chatController.getRecentAnalysis);
router.get('/search', protect, chatController.searchChatHistory);
router.get('/history/:sessionId', protect, chatController.getChatHistory);
router.get('/sessions', protect, chatController.getChatSessions);
router.delete('/clear', protect, chatController.clearChatHistory);

module.exports = router;