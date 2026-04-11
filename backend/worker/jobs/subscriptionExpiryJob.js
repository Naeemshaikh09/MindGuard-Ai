// subscriptionExpiryJob.js — downgrades expired subscriptions and sends renewal reminders
const Subscription = require('../../models/Subscription');
const logger = require('../logger');

async function subscriptionExpiryJob() {
  const { createNotification } = require('../../controllers/notificationController');
  const now = new Date();

  // Downgrade expired subscriptions
  const expired = await Subscription.find({
    status: 'active',
    plan: { $ne: 'free' },
    endDate: { $lt: now },
    autoRenew: false,
  }).limit(100).lean();

  for (const sub of expired) {
    try {
      await Subscription.findByIdAndUpdate(sub._id, {
        plan: 'free',
        status: 'expired',
        aiChatsLimit: 20,
        sessionsIncluded: 0,
      });
      await createNotification(
        sub.userId,
        'system',
        'Your subscription has expired',
        'Your plan has been downgraded to Free. Upgrade to continue unlimited access.',
        '/upgrade'
      );
      logger.info(`Subscription expired for user ${sub.userId}`, { job: 'subscriptionExpiry' });
    } catch (err) {
      logger.warn(`Subscription expiry failed for user ${sub.userId}: ${err.message}`, { job: 'subscriptionExpiry' });
    }
    await new Promise(r => setImmediate(r));
  }

  // Send renewal reminders for subscriptions expiring in 3 days
  const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const expiringSoon = await Subscription.find({
    status: 'active',
    plan: { $ne: 'free' },
    endDate: { $gte: now, $lte: threeDaysFromNow },
    renewalReminderSent: { $ne: true },
  }).limit(100).lean();

  for (const sub of expiringSoon) {
    try {
      await createNotification(
        sub.userId,
        'system',
        'Your subscription expires in 3 days',
        `Your ${sub.plan} plan expires on ${new Date(sub.endDate).toLocaleDateString('en-IN')}. Renew to keep your access.`,
        '/upgrade'
      );
      await Subscription.findByIdAndUpdate(sub._id, { renewalReminderSent: true });
      logger.info(`Renewal reminder sent for user ${sub.userId}`, { job: 'subscriptionExpiry' });
    } catch (err) {
      logger.warn(`Renewal reminder failed for user ${sub.userId}: ${err.message}`, { job: 'subscriptionExpiry' });
    }
    await new Promise(r => setImmediate(r));
  }

  if (expired.length > 0 || expiringSoon.length > 0) {
    logger.info(`Subscription check: ${expired.length} expired, ${expiringSoon.length} expiring soon`, { job: 'subscriptionExpiry' });
  }
}

module.exports = subscriptionExpiryJob;
