const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getMySub, upgradePlan, cancelSub } = require('../controllers/subscriptionController');

router.get('/my', protect, getMySub);
router.post('/upgrade', protect, upgradePlan);
router.post('/cancel', protect, cancelSub);

module.exports = router;
