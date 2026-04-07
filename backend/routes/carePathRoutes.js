const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { generateCarePath, getLatestCarePath, getCarePathHistory } = require('../controllers/carePathController');

router.post('/generate', protect, generateCarePath);
router.get('/latest', protect, getLatestCarePath);
router.get('/history', protect, getCarePathHistory);

module.exports = router;
