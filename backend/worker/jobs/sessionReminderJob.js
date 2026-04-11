// sessionReminderJob.js — sends WhatsApp reminders for upcoming sessions
const Booking = require('../../models/Booking');
const logger = require('../logger');

async function sessionReminderJob() {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  const upcoming = await Booking.find({
    status: 'upcoming',
    date: todayStr,
    reminderSent: { $ne: true },
  }).populate('userId', 'displayName phone').populate('doctorId', 'name').lean();

  for (const booking of upcoming) {
    const [h, m] = booking.time.split(':').map(Number);
    const sessionTime = new Date(now);
    sessionTime.setHours(h, m, 0, 0);

    const diff = sessionTime - now;
    if (diff > 0 && diff <= 65 * 60 * 1000) {
      await Booking.findByIdAndUpdate(booking._id, { reminderSent: true });

      const user = booking.userId;
      if (!user) continue;

      logger.info(`Session reminder queued for ${user.displayName} at ${booking.time}`, { job: 'sessionReminder' });

      try {
        const { sendSessionReminderWA } = require('../../controllers/whatsappController');
        await sendSessionReminderWA(user.phone || '', {
          patientName: user.displayName,
          doctorName: booking.doctorId?.name || 'Therapist',
          time: booking.time,
          sessionLink: booking.sessionLink,
        });
      } catch (err) {
        logger.warn(`WhatsApp reminder failed for ${user.displayName}: ${err.message}`, { job: 'sessionReminder' });
      }
    }
    await new Promise(r => setImmediate(r));
  }
}

module.exports = sessionReminderJob;
