const logger = require('../utils/logger');
const ForumPost = require('../models/ForumPost');
const User = require('../models/User');

// Escape a string so it's safe to use as a literal MongoDB $regex pattern.
// Prevents ReDoS attacks via user-supplied regex metacharacters.
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
const CRISIS_PATTERNS = [
  /\b(suicide|suicidal|kill myself|end my life|want to die|self.harm|cut myself|overdose)\b/i,
  /\b(khud ko maarna|marna chahta|jeena nahi|zindagi khatam)\b/i,
];

// ─── Auto-hide decision (v2 arch: moderation state machine) ──────────────────
function getAutoModerationStatus(content, userCreatedAt) {
  // Crisis content → auto_hidden + crisis flag
  if (CRISIS_PATTERNS.some(p => p.test(content))) {
    return { status: 'auto_hidden', reason: 'crisis_content', isCrisis: true };
  }
  // Phone numbers or email addresses → spam pattern
  if (/\b\d{10}\b/.test(content) || /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(content)) {
    return { status: 'auto_hidden', reason: 'personal_info' };
  }
  // External URLs → potential spam
  if (/https?:\/\/(?!mindguard)/i.test(content)) {
    return { status: 'auto_hidden', reason: 'external_url' };
  }
  // New account (< 1 hour old) → hold for review
  if (userCreatedAt && (Date.now() - new Date(userCreatedAt).getTime()) < 60 * 60 * 1000) {
    return { status: 'auto_hidden', reason: 'new_account' };
  }
  return { status: 'visible', reason: '' };
}

// @route   POST /api/forum/create
const createPost = async (req, res) => {
  try {
    const body = req.body || {};
    const { content, category } = body;
    const userId = req.user._id;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Post content is required' });
    }

    // Check forum ban
    if (req.user.forumBannedUntil && new Date(req.user.forumBannedUntil) > new Date()) {
      const until = new Date(req.user.forumBannedUntil).toLocaleDateString('en-IN');
      return res.status(403).json({ success: false, message: `You are banned from posting until ${until}.` });
    }

    // Redis-backed per-user rate limit: 5 posts per hour
    try {
      const redis = require('../utils/redisClient');
      const rKey = `forum:post:${userId}`;
      const count = await redis.incr(rKey);
      if (count === 1) await redis.expire(rKey, 3600);
      if (count > 5) {
        return res.status(429).json({ success: false, message: 'Too many posts. You can post up to 5 times per hour.' });
      }
    } catch { /* Redis unavailable — allow */ }

    // Hard-block patterns (sexual, harassment, spam)
    const BLOCKED_PATTERNS = [
      /\b(spam|advertisement|buy now|click here|free money|earn \$|make money fast|whatsapp me|call me at)\b/i,
      /\b(hate|kill|murder|rape|abuse|molest|harass)\s+(all|every|those|you|her|him)\b/i,
      /\b(sex|sexy|nude|naked|porn|xxx|boobs|dick|pussy|fuck|bitch|slut|whore)\b/i,
      /\b(fake news|conspiracy|illuminati|government is|they are hiding)\b/i,
    ];
    if (BLOCKED_PATTERNS.some(p => p.test(content))) {
      return res.status(400).json({
        success: false,
        message: 'Your post was blocked by our content filter. Please keep the community safe and supportive.',
      });
    }

    if (content.trim().length > 2000) {
      return res.status(400).json({ success: false, message: 'Post too long. Maximum 2000 characters.' });
    }

    // Auto-moderation decision
    const modResult = getAutoModerationStatus(content, req.user.createdAt);

    const post = await ForumPost.create({
      userId,
      authorName: req.user.displayName,
      authorAvatar: req.user.avatar,
      content,
      category: category || 'general',
      moderationStatus: modResult.status,
      moderationReason: modResult.reason,
    });

    // If crisis content detected in forum post — flag user risk level + send helpline notification
    if (modResult.isCrisis) {
      User.findByIdAndUpdate(userId, { currentRiskLevel: 'high' }).catch(() => {});
      // Send private in-app notification to author with helpline numbers
      const { createNotification } = require('./notificationController');
      createNotification(
        userId,
        'system',
        'We noticed your post 💙',
        'If you\'re struggling, please reach out: iCall 9152987821 | Vandrevala 1860-2662-345 (24/7) | Emergency 112. You are not alone.',
        '/chat',
        { isCrisisAlert: true }
      ).catch(() => {});
    }

    let newBadge = null;
    const postCount = await ForumPost.countDocuments({ userId });
    if (postCount === 1 && !req.user.badges.includes('community_love')) {
      await User.findByIdAndUpdate(userId, { $push: { badges: 'community_love' } });
      newBadge = 'community_love';
    }

    const message = modResult.status === 'auto_hidden'
      ? 'Post submitted for review. It will appear once approved by our team. 💙'
      : 'Post shared! Thank you for opening up. 💙';

    return res.status(201).json({
      success: true,
      message,
      data: { post, newBadge },
    });
  } catch (error) {
    logger.error('CREATE FORUM POST ERROR:', { message: error.message, traceId: req.traceId });
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/forum/posts
const getPosts = async (req, res) => {
  try {
    const { category, page = 1, search } = req.query;
    const limit = 20;
    const skip = (Number(page) - 1) * limit;

    // Only show visible/approved posts to regular users
    const filter = { moderationStatus: { $in: ['visible', 'approved'] } };
    if (category && category !== 'all') filter.category = category;
    if (search?.trim()) {
      filter.content = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    const posts = await ForumPost.find(filter)
      .sort('-createdAt')
      .skip(skip)
      .limit(limit);

    const total = await ForumPost.countDocuments(filter);

    return res.json({
      success: true,
      data: {
        posts,
        pagination: { page: parseInt(page), totalPages: Math.ceil(total / limit), totalPosts: total },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @route   POST /api/forum/like/:postId
const likePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const post = await ForumPost.findById(postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }

    const alreadyLiked = post.likes.some((id) => id.toString() === userId.toString());

    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== userId.toString());
      post.likeCount = Math.max(0, post.likeCount - 1);
    } else {
      post.likes.push(userId);
      post.likeCount += 1;
    }

    await post.save();

    return res.json({
      success: true,
      data: {
        liked: !alreadyLiked,
        likeCount: post.likeCount,
      },
    });
  } catch (error) {
    logger.error('LIKE FORUM POST ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @route   POST /api/forum/comment/:postId
const addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const body = req.body || {};
    const { content } = body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Comment content is required' });
    }

    if (content.trim().length > 500) {
      return res.status(400).json({ success: false, message: 'Comment too long. Maximum 500 characters.' });
    }

    // Check forum ban before allowing comment
    if (req.user.forumBannedUntil && new Date(req.user.forumBannedUntil) > new Date()) {
      const until = new Date(req.user.forumBannedUntil).toLocaleDateString('en-IN');
      return res.status(403).json({ success: false, message: `You are banned from commenting until ${until}.` });
    }

    const post = await ForumPost.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    post.comments.push({
      userId: req.user._id,
      authorName: req.user.displayName,
      authorAvatar: req.user.avatar,
      content: content.trim(),
    });

    await post.save();

    return res.json({ success: true, message: 'Comment added! 💙', data: { post } });
  } catch (error) {
    logger.error('COMMENT FORUM POST ERROR:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/forum/search
const searchPosts = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Search query must be at least 2 characters' });
    }
    const posts = await ForumPost.find({
      content: { $regex: escapeRegex(q), $options: 'i' },
      moderationStatus: { $in: ['visible', 'approved'] },
    }).sort('-createdAt').limit(20);

    return res.json({ success: true, data: { posts, query: q, count: posts.length } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @route   POST /api/forum/report/:postId — user reports a post
const reportPost = async (req, res) => {
  try {
    const { reason = '' } = req.body;
    const post = await ForumPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    // Increment report count atomically
    const updated = await ForumPost.findByIdAndUpdate(
      req.params.postId,
      { $inc: { reportCount: 1 } },
      { returnDocument: 'after' }
    );

    // Auto-hide if 2+ reports
    if (updated.reportCount >= 2 && updated.moderationStatus === 'visible') {
      await ForumPost.findByIdAndUpdate(req.params.postId, {
        moderationStatus: 'auto_hidden',
        moderationReason: 'multiple_reports',
      });
    }

    return res.json({ success: true, message: 'Post reported. Our team will review it.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createPost,
  getPosts,
  likePost,
  addComment,
  searchPosts,
  reportPost,
};
