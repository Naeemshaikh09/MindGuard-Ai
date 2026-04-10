const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { require2FA } = require('../controllers/twoFactorController');
const { getAdminStats, getUsers, deleteForumPost, getCrisisAlerts, getRecentActivity, updateDoctorVerificationLayer, getDoctorVerificationDetail } = require('../controllers/adminController');
const { verifyDoctor, getAdminDoctors } = require('../controllers/doctorController');

// All admin routes require auth + 2FA (when enabled)
router.get('/stats', protect, require2FA, getAdminStats);
router.get('/users', protect, require2FA, getUsers);
router.get('/recent-activity', protect, require2FA, getRecentActivity);
router.delete('/forum/:postId', protect, require2FA, deleteForumPost);
router.get('/crisis-alerts', protect, require2FA, getCrisisAlerts);
router.get('/doctors', protect, require2FA, getAdminDoctors);
router.put('/doctors/:id/verify', protect, require2FA, verifyDoctor);
// 3-layer verification endpoints
router.get('/doctors/:id/verification', protect, require2FA, getDoctorVerificationDetail);
router.put('/doctors/:id/verification-layer', protect, require2FA, updateDoctorVerificationLayer);

// v2 arch: forum moderation queue
router.get('/forum/moderation-queue', protect, require2FA, async (req, res) => {
  try {
    const ForumPost = require('../models/ForumPost');
    const { status = 'auto_hidden', page = 1 } = req.query;
    const filter = { moderationStatus: status };
    const posts = await ForumPost.find(filter)
      .sort('-createdAt')
      .skip((Number(page) - 1) * 20)
      .limit(20)
      .lean();
    const total = await ForumPost.countDocuments(filter);
    return res.json({ success: true, data: { posts, total } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// v2 arch: admin approve/remove forum post from moderation queue
router.put('/forum/:postId/moderate', protect, require2FA, async (req, res) => {
  try {
    const ForumPost = require('../models/ForumPost');
    const { action, reason = '' } = req.body; // action: 'approve' | 'remove' | 'escalate'
    const statusMap = { approve: 'approved', remove: 'removed', escalate: 'escalated' };
    const newStatus = statusMap[action];
    if (!newStatus) return res.status(400).json({ success: false, message: 'Invalid action' });

    await ForumPost.findByIdAndUpdate(req.params.postId, {
      moderationStatus: newStatus,
      moderationReason: reason,
    });

    // Notify post author if removed
    if (action === 'remove') {
      const post = await ForumPost.findById(req.params.postId).select('userId').lean();
      if (post?.userId) {
        const { createNotification } = require('../controllers/notificationController');
        createNotification(
          post.userId, 'system', 'Post removed',
          'Your post was removed by our moderation team for violating community guidelines.',
          '/forum'
        ).catch(() => {});
      }
    }

    return res.json({ success: true, message: `Post ${action}d successfully.` });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
