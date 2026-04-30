const express = require('express');
const router = express.Router();
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { validateBody, assessmentSchemas } = require('../utils/validation');
const {
  getQuestions, submitAssessment, getAssessmentHistory, getLatestAssessment,
  getAssessmentProgress, generateAssessmentReport,
} = require('../controllers/assessmentController');
const { protect } = require('../middleware/authMiddleware');
const { checkUsageLimit, requireFeature } = require('../middleware/subscriptionGating');

// Assessment submit: max 10 per user per hour
const assessmentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req),
  message: { success: false, message: 'Too many assessment submissions. Please wait.' },
  standardHeaders: true, legacyHeaders: false,
});

router.get('/questions/:type', protect, getQuestions);
router.post('/submit', protect, checkUsageLimit('monthly_assessments', 'Assessment'), assessmentLimiter, validateBody(assessmentSchemas.submit), submitAssessment);
router.get('/history', protect, getAssessmentHistory);
router.get('/latest', protect, getLatestAssessment);
router.get('/progress', protect, requireFeature('advanced_analytics'), getAssessmentProgress);
router.get('/report/pdf', protect, requireFeature('data_export'), generateAssessmentReport);

module.exports = router;
