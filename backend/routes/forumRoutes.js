const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');

const forumController = require('../controllers/forumController');
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../utils/validation');
const { forumSchemas } = require('../utils/validation');

// v2 arch: forum spam prevention — max 5 posts per 10 minutes per user
const forumPostLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req),
  message: { success: false, message: 'You are posting too frequently. Please wait 10 minutes.' },
  standardHeaders: true, legacyHeaders: false,
});

// Like: 10 per minute per user (toggle-based, but prevent rapid spam)
const forumLikeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req),
  message: { success: false, message: 'Too many like actions. Please slow down.' },
  standardHeaders: true, legacyHeaders: false,
});

// Comment: 5 per minute per user
const forumCommentLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req),
  message: { success: false, message: 'Too many comments. Please slow down.' },
  standardHeaders: true, legacyHeaders: false,
});

// Report: 3 per 15 minutes per user (prevent report spam)
const forumReportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req),
  message: { success: false, message: 'Too many reports. Please wait 15 minutes.' },
  standardHeaders: true, legacyHeaders: false,
});

router.get('/ping', (req, res) => {
  res.json({ success: true, message: 'Forum route working' });
});

router.post('/create', protect, forumPostLimiter, validateBody(forumSchemas.createPost), forumController.createPost);
router.get('/posts', protect, forumController.getPosts);
router.get('/search', protect, forumController.searchPosts);
router.post('/like/:postId', protect, forumLikeLimiter, forumController.likePost);
router.post('/comment/:postId', protect, forumCommentLimiter, validateBody(forumSchemas.addComment), forumController.addComment);
router.post('/report/:postId', protect, forumReportLimiter, validateBody(forumSchemas.reportPost), forumController.reportPost);

// v2 arch: author can see their own auto_hidden posts (under review)
router.get('/my-posts', protect, async (req, res) => {
  try {
    const ForumPost = require('../models/ForumPost');
    const { status } = req.query;
    const filter = { userId: req.user._id };
    if (status) filter.moderationStatus = status;
    const posts = await ForumPost.find(filter).sort('-createdAt').limit(10).lean();
    return res.json({ success: true, data: { posts } });
  } catch (err) {
    return res.status(500).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'An internal error occurred.' : err.message });
  }
});

module.exports = router;