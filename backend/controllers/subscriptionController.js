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
    const { plan, billingCycle = 'monthly', paymentMethod = 'mock', couponCode, amount } = req.body;

    // Validate plan is in the known config — prevents arbitrary plan injection
    if (!Object.prototype.hasOwnProperty.call(PLAN_CONFIG, plan) || plan === 'free') {
      return res.status(400).json({ success: false, message: 'Invalid plan. Choose: plus or care' });
    }
    if (!['monthly', 'annual'].includes(billingCycle)) {
      return res.status(400).json({ success: false, message: 'Invalid billingCycle. Choose: monthly or annual' });
    }

    const config = PLAN_CONFIG[plan];
    let finalAmount = billingCycle === 'annual'
      ? Math.round(config.amount * 12 * 0.8) // 20% annual discount
      : config.amount;

    // Apply coupon if provided
    if (couponCode) {
      try {
        const { applyCoupon } = require('./couponController');
        await applyCoupon({ body: { code: couponCode }, user: req.user }, { 
          json: () => {}, 
          status: () => ({ json: () => {} }) 
        });
        
        // If coupon application succeeded and amount is provided, use it
        if (amount && amount < finalAmount) {
          finalAmount = amount;
        }
      } catch (couponError) {
        return res.status(400).json({ 
          success: false, 
          message: 'Invalid coupon code or coupon application failed' 
        });
      }
    }

    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + (billingCycle === 'annual' ? 12 : 1));

    const sub = await Subscription.findOneAndUpdate(
      { userId: req.user._id },
      {
        plan,
        status: 'active',
        billingCycle,
        amount: finalAmount,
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
      { upsert: true, returnDocument: 'after' }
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
      { returnDocument: 'after' }
    );
    if (!sub) return res.status(404).json({ success: false, message: 'No subscription found' });
    return res.json({ success: true, message: 'Subscription cancelled. Access continues until end date.', data: { subscription: sub } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getMySub, upgradePlan, cancelSub, razorpayWebhook };

// ─── POST /api/subscription/webhook ──────────────────────────────────────────
// Razorpay webhook for subscription renewal/failure
async function razorpayWebhook(req, res) {
  try {
    const crypto = require('crypto');
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';

    // Verify webhook signature using RAW body (express.raw() must be used for this route)
    if (secret) {
      const signature = req.headers['x-razorpay-signature'];
      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
      const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
      if (signature !== expected) {
        return res.status(400).json({ success: false, message: 'Invalid signature' });
      }
    }

    // Parse body — Buffer when express.raw() is used, object when express.json() ran
    const payload = Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString()) : req.body;
    const { event } = payload;
    const logger = require('../utils/logger');
    logger.info('Razorpay subscription webhook: ' + event);

    if (event === 'subscription.activated' || event === 'subscription.charged') {
      const subEntity = payload?.payload?.subscription?.entity;
      const subId = subEntity?.id;
      const paymentId = payload?.payload?.payment?.entity?.id;
      
      if (subId) {
        // Idempotency check — prevent duplicate processing
        const AuditLog = require('../models/AuditLog');
        const alreadyProcessed = await AuditLog.findOne({
          action: 'subscription_webhook_processed',
          'metadata.subscriptionId': subId,
          'metadata.event': event,
          'metadata.paymentId': paymentId,
        });
        
        if (alreadyProcessed) {
          logger.info(`Subscription webhook duplicate skipped: subId=${subId}, event=${event}`);
          return res.json({ success: true });
        }
        
        await Subscription.findOneAndUpdate(
          { razorpaySubscriptionId: subId },
          { status: 'active', lastRenewedAt: new Date() }
        );
        
        // Record processing
        await AuditLog.create({
          action: 'subscription_webhook_processed',
          resource: 'subscription',
          metadata: { subscriptionId: subId, event, paymentId },
        }).catch(() => {});
      }
    }

    if (event === 'subscription.halted' || event === 'subscription.cancelled') {
      const subId = payload?.payload?.subscription?.entity?.id;
      if (subId) {
        await Subscription.findOneAndUpdate(
          { razorpaySubscriptionId: subId },
          { status: 'cancelled' }
        );
      }
    }

    if (event === 'payment.failed') {
      const subId = payload?.payload?.payment?.entity?.subscription_id;
      if (subId) {
        await Subscription.findOneAndUpdate(
          { razorpaySubscriptionId: subId },
          { status: 'past_due' }
        );
      }
    }

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
