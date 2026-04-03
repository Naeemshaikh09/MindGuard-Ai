const Subscription = require('../models/Subscription');

const PLAN_CONFIG = {
  free:  { amount: 0,   aiChatsLimit: 20,  sessionsIncluded: 0 },
  plus:  { amount: 299, aiChatsLimit: -1,  sessionsIncluded: 0 },
  care:  { amount: 999, aiChatsLimit: -1,  sessionsIncluded: 1 },
};

// ─── GET /api/subscription/my ─────────────────────────────────────────────────
const getMySub = async (req, res) => {
  try {
    let sub = await Subscription.findOne({ userId: req.user._id });
    if (!sub) {
      sub = await Subscription.create({ userId: req.user._id, plan: 'free', status: 'active' });
    }
    return res.json({ success: true, data: { subscription: sub } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/subscription/upgrade ──────────────────────────────────────────
const upgradePlan = async (req, res) => {
  try {
    const { plan, billingCycle = 'monthly', paymentMethod = 'mock' } = req.body;
    if (!['plus', 'care'].includes(plan)) {
      return res.status(400).json({ success: false, message: 'Invalid plan' });
    }

    const config = PLAN_CONFIG[plan];
    const amount = billingCycle === 'annual'
      ? Math.round(config.amount * 12 * 0.8) // 20% annual discount
      : config.amount;

    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + (billingCycle === 'annual' ? 12 : 1));

    const sub = await Subscription.findOneAndUpdate(
      { userId: req.user._id },
      {
        plan,
        status: 'active',
        billingCycle,
        amount,
        startDate: new Date(),
        endDate,
        autoRenew: true,
        paymentMethod,
        paymentId: `mock_${Date.now()}`,
        aiChatsLimit: config.aiChatsLimit,
        sessionsIncluded: config.sessionsIncluded,
        sessionsUsed: 0,
        aiChatsUsed: 0,
      },
      { upsert: true, new: true }
    );

    return res.json({ success: true, message: `Upgraded to ${plan} plan!`, data: { subscription: sub } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/subscription/cancel ───────────────────────────────────────────
const cancelSub = async (req, res) => {
  try {
    const { reason = '' } = req.body;
    const sub = await Subscription.findOneAndUpdate(
      { userId: req.user._id },
      { status: 'cancelled', cancelledAt: new Date(), cancelReason: reason, autoRenew: false },
      { new: true }
    );
    if (!sub) return res.status(404).json({ success: false, message: 'No subscription found' });
    return res.json({ success: true, message: 'Subscription cancelled. Access continues until end date.', data: { subscription: sub } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getMySub, upgradePlan, cancelSub };
