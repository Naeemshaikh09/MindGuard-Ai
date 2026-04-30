const express = require('express');
const router = express.Router();

const analyticsController = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');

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
router.get('/usage', protect, analyticsController.getUserUsage);

module.exports = router;