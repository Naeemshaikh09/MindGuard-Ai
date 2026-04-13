// weeklyReportJob.js — generates and emails weekly wellness reports
const User = require('../../models/User');
const logger = require('../logger');

async function weeklyReportJob() {
  const { isEmailConfigured } = require('../../utils/emailService');
  if (!isEmailConfigured()) {
    logger.info('Weekly report skipped — email not configured', { job: 'weeklyReport' });
    return;
  }

  const { generateWeeklyReport, sendWeeklyReportEmail } = require('../../utils/weeklyReport');

  // Only users who have email notifications enabled and have an email address
  const users = await User.find({
    'settings.notifications': true,
    email: { $exists: true, $ne: '' },
  }).limit(200).select('_id displayName email').lean();

  let sent = 0;
  let skipped = 0;

  for (const user of users) {
    try {
      const report = await generateWeeklyReport(user._id);
      if (report && report.stats.moodLogs > 0) {
        // Send to the user's own email, not the admin alert email
        await sendWeeklyReportEmail(user.email, report);
        sent++;
        logger.info(`Weekly report sent to ${user.displayName}`, { job: 'weeklyReport' });
      } else {
        skipped++;
      }
    } catch (err) {
      logger.warn(`Weekly report failed for ${user.displayName}: ${err.message}`, { job: 'weeklyReport' });
    }
    // Yield to event loop between users to avoid blocking
    await new Promise(r => setImmediate(r));
  }

  logger.info(`Weekly report job complete: ${sent} sent, ${skipped} skipped (no activity)`, { job: 'weeklyReport' });
}

module.exports = weeklyReportJob;
