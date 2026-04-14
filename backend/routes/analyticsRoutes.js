const express = require('express');
const router = express.Router();

const analyticsController = require('../controllers/analyticsController');
const { protect, requireAdminRole } = require('../middleware/authMiddleware');

router.get('/ping', (req, res) => {
  res.json({
    success: true,
    message: 'Analytics route working',
  });
});

router.get('/dashboard', protect, analyticsController.getDashboardStats);
router.get('/real-time', protect, analyticsController.getRealTimeAnalytics);
router.get('/mood-trends', protect, analyticsController.getMoodTrends);
router.get('/emotion-distribution', protect, analyticsController.getEmotionDistribution);
router.get('/assessment-trends', protect, analyticsController.getAssessmentTrends);
router.get('/wellness-trend', protect, analyticsController.getWellnessTrend);

// Admin-only platform-wide analytics — requires admin role
router.get(
  '/admin/platform',
  protect,
  requireAdminRole(['super_admin', 'admin', 'developer_ops', 'developer', 'finance_admin', 'support_admin', 'moderation_admin', 'verification_admin']),
  analyticsController.getAdminPlatformAnalytics
);

module.exports = router;