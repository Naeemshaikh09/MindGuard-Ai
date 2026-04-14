const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    plan: { type: String, enum: ['free', 'plus', 'care'], default: 'free' },
    status: { type: String, enum: ['active', 'cancelled', 'expired', 'trial', 'past_due'], default: 'active' },
    billingCycle: { type: String, enum: ['monthly', 'annual'], default: 'monthly' },
    amount: { type: Number, default: 0 },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    autoRenew: { type: Boolean, default: true },
    paymentMethod: { type: String, default: 'mock' },
    paymentId: { type: String },
    razorpaySubscriptionId: { type: String }, // for webhook matching
    cancelledAt: { type: Date },
    cancelReason: { type: String },
    // Usage limits
    aiChatsUsed: { type: Number, default: 0 },
    aiChatsLimit: { type: Number, default: 20 }, // free: 20/day, plus/care: unlimited
    sessionsIncluded: { type: Number, default: 0 }, // care: 1/month
    sessionsUsed: { type: Number, default: 0 },
    renewalReminderSent: { type: Boolean, default: false },
    lastRenewedAt: { type: Date },
  },
  { timestamps: true }
);

// Plan limits
subscriptionSchema.statics.PLAN_CONFIG = {
  free:  { amount: 0,   aiChatsLimit: 20,  sessionsIncluded: 0, label: 'Free' },
  plus:  { amount: 299, aiChatsLimit: -1,  sessionsIncluded: 0, label: 'Plus' },
  care:  { amount: 999, aiChatsLimit: -1,  sessionsIncluded: 1, label: 'Care' },
};

// Indexes for expiry cron and subscription lookup
subscriptionSchema.index({ status: 1, endDate: 1 });           // expiry cron query
subscriptionSchema.index({ plan: 1, status: 1, endDate: 1 });  // downgrade cron query
subscriptionSchema.index({ userId: 1, status: 1 });            // per-user active plan lookup

module.exports = mongoose.model('Subscription', subscriptionSchema);
