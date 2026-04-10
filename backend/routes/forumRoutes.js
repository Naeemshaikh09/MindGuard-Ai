const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');

const forumController = require('../controllers/forumController');
const { protect } = require('../middleware/authMiddleware');

// v2 arch: forum spam prevention — max 5 posts per 10 minutes per user
const forumPostLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req),
  message: { success: false, message: 'You are posting too frequently. Please wait 10 minutes.' },
  standardHeaders: true, legacyHeaders: false,
});

router.get('/ping', (req, res) => {
  res.json({ success: true, message: 'Forum route working' });
});

router.post('/create', protect, forumPostLimiter, forumController.createPost);
router.get('/posts', protect, forumController.getPosts);
router.get('/search', protect, forumController.searchPosts);
router.post('/like/:postId', protect, forumController.likePost);
router.post('/comment/:postId', protect, forumController.addComment);
router.post('/report/:postId', protect, forumController.reportPost);

module.exports = router;