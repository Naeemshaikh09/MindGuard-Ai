const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getMySub, upgradePlan, cancelSub, razorpayWebhook } = require('../controllers/subscriptionController');

router.get('/my', protect, getMySub);
router.post('/upgrade', protect, upgradePlan);
router.post('/cancel', protect, cancelSub);
// Item 13: Razorpay webhook — raw body needed for signature verification
router.post('/webhook', express.raw({ type: 'application/json' }), razorpayWebhook);

module.exports = router;
