const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../utils/validation');
const { carePathSchemas } = require('../utils/validation');
const { generateCarePath, getLatestCarePath, getCarePathHistory, trackCarePathProgress, getCarePathInsights } = require('../controllers/carePathController');

router.post('/generate', protect, validateBody(carePathSchemas.generate), generateCarePath);
router.get('/latest', protect, getLatestCarePath);
router.get('/history', protect, getCarePathHistory);
router.post('/progress', protect, trackCarePathProgress);
router.get('/insights', protect, getCarePathInsights);

module.exports = router;
