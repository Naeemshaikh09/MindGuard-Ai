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

  const users = await User.find({ 'settings.notifications': true }).limit(200).lean();

  for (const user of users) {
    try {
      const report = await generateWeeklyReport(user._id);
      if (report && report.stats.moodLogs > 0) {
        await sendWeeklyReportEmail(process.env.ALERT_EMAIL, report);
        logger.info(`Weekly report sent for ${user.displayName}`, { job: 'weeklyReport' });
      }
    } catch (err) {
      logger.warn(`Weekly report failed for ${user.displayName}: ${err.message}`, { job: 'weeklyReport' });
    }
    await new Promise(r => setImmediate(r));
  }
}

module.exports = weeklyReportJob;
