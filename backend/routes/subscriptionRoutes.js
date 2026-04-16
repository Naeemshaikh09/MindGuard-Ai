const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { validateBody, subscriptionSchemas } = require('../utils/validation');
const { getMySub, upgradePlan, cancelSub, razorpayWebhook } = require('../controllers/subscriptionController');

router.get('/my', protect, getMySub);
router.post('/upgrade', protect, validateBody(subscriptionSchemas.upgrade), upgradePlan);
router.post('/cancel', protect, validateBody(subscriptionSchemas.cancel), cancelSub);
// Plans list — public, no auth needed
router.get('/plans', (req, res) => {
  res.json({
    success: true,
    data: {
      plans: [
        { id: 'free',  name: 'Free',  price: 0,   aiChatsLimit: 20,  sessionsIncluded: 0, features: ['20 AI chats/day', 'Mood tracking', 'PHQ-9 & GAD-7', 'Community forum'] },
        { id: 'plus',  name: 'Plus',  price: 299, aiChatsLimit: -1,  sessionsIncluded: 0, features: ['Unlimited AI chat', 'Advanced analytics', 'Vent mode', 'All meditation', 'Priority support'] },
        { id: 'care',  name: 'Care',  price: 999, aiChatsLimit: -1,  sessionsIncluded: 1, features: ['Everything in Plus', '1 therapy session/month', 'Session AI summaries', 'Doctor matching', 'Crisis support 24/7'] },
      ],
    },
  });
});
// Item 13: Razorpay webhook — raw body needed for signature verification
router.post('/webhook', express.raw({ type: 'application/json' }), razorpayWebhook);

module.exports = router;
