const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const { validateBody, chatSchemas } = require('../utils/validation');
const chatController = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');
const { checkUsageLimit, requireFeature } = require('../middleware/subscriptionGating');

// Per-user rate limit: max 60 messages per minute (v2 arch spec)
const chatRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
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

router.post('/send', protect, checkUsageLimit('daily_messages', 'AI Chat'), chatRateLimit, validateBody(chatSchemas.sendMessage), chatController.sendMessage);
// SSE streaming endpoint — GET with query params (EventSource doesn't support POST body)
// performance-blueprint §4.3: token-by-token streaming via generateContentStream()
router.get('/stream', protect, checkUsageLimit('daily_messages', 'AI Chat'), chatRateLimit, chatController.sendMessageStream);
router.get('/analysis', protect, chatController.getRecentAnalysis);
router.get('/search', protect, requireFeature('advanced_analytics'), chatController.searchChatHistory);
router.get('/history/:sessionId', protect, chatController.getChatHistory);
router.get('/sessions', protect, chatController.getChatSessions);
router.get('/session/:sessionId/summary', protect, requireFeature('session_summaries'), chatController.getSessionSummary);
router.delete('/clear', protect, chatController.clearChatHistory);

module.exports = router;