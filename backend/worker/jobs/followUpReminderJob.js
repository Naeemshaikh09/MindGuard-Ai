// followUpReminderJob.js — sends follow-up booking reminders to users inactive for 2+ weeks
const Booking = require('../../models/Booking');
const User = require('../../models/User');
const logger = require('../logger');

async function followUpReminderJob() {
  const { createNotification } = require('../../controllers/notificationController');
  const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const recentBookingUserIds = await Booking.distinct('userId', {
    createdAt: { $gte: twoWeeksAgo },
    status: { $in: ['upcoming', 'completed'] },
  });

  const usersNeedingFollowUp = await User.find({
    _id: { $nin: recentBookingUserIds },
    onboardingComplete: true,
  }).limit(50).lean();

  for (const user of usersNeedingFollowUp) {
    try {
      await createNotification(
        user._id,
        'ai_checkin',
        'Time for a follow-up session?',
        "It's been 2 weeks since your last session. Regular therapy leads to better outcomes. 💙",
        '/doctors'
      );
      logger.info(`Follow-up reminder sent to ${user.displayName}`, { job: 'followUpReminder' });
    } catch (err) {
      logger.warn(`Follow-up reminder failed for ${user.displayName}: ${err.message}`, { job: 'followUpReminder' });
    }
    await new Promise(r => setImmediate(r));
  }
}

module.exports = followUpReminderJob;
