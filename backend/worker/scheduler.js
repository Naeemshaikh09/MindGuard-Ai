// scheduler.js — registers all background jobs with their cron schedules
// This is the single place to add/remove/adjust job schedules.

const cron = require('node-cron');
const { scheduleJob } = require('./jobRunner');
const logger = require('./logger');

// Job imports
const sessionReminderJob = require('./jobs/sessionReminderJob');
const weeklyReportJob = require('./jobs/weeklyReportJob');
const welcomeEmailJob = require('./jobs/welcomeEmailJob');
const relapseDetectionJob = require('./jobs/relapseDetectionJob');
const subscriptionExpiryJob = require('./jobs/subscriptionExpiryJob');
const aiCheckInJob = require('./jobs/aiCheckInJob');
const followUpReminderJob = require('./jobs/followUpReminderJob');
const forumAIScreeningJob = require('./jobs/forumAIScreeningJob');
const dataRetentionJob = require('./jobs/dataRetentionJob');
const monthlyReconciliationJob = require('./jobs/monthlyReconciliationJob');
const backupJob = require('./jobs/backupJob');
const registrationExpiryJob = require('./jobs/registrationExpiryJob');
const staleApplicationAlertJob = require('./jobs/staleApplicationAlertJob');
const adminInactivityJob = require('./jobs/adminInactivityJob');
const twoFactorReminderJob = require('./jobs/twoFactorReminderJob');
const sessionCleanupJob = require('./jobs/sessionCleanupJob');

function startScheduler() {
  logger.info('Starting MindGuard worker scheduler...');

  // Every 30 min — session reminders
  scheduleJob(cron, '*/30 * * * *', 'sessionReminder', sessionReminderJob);

  // Every hour — welcome emails
  scheduleJob(cron, '0 * * * *', 'welcomeEmail', welcomeEmailJob);

  // Every 5 min — forum AI screening
  scheduleJob(cron, '*/5 * * * *', 'forumAIScreening', forumAIScreeningJob);

  // Daily at 6am IST — subscription expiry check
  scheduleJob(cron, '0 6 * * *', 'subscriptionExpiry', subscriptionExpiryJob);

  // Daily at 7am IST — relapse detection
  scheduleJob(cron, '0 7 * * *', 'relapseDetection', relapseDetectionJob);

  // Every Sunday at 8am IST — weekly reports
  scheduleJob(cron, '0 8 * * 0', 'weeklyReport', weeklyReportJob);

  // Every Monday at 9am IST — follow-up reminders
  scheduleJob(cron, '0 9 * * 1', 'followUpReminder', followUpReminderJob);

  // Every 3 days at 10am IST — AI check-ins
  scheduleJob(cron, '0 10 */3 * *', 'aiCheckIn', aiCheckInJob);

  // Daily at 2am IST — database backup
  scheduleJob(cron, '0 2 * * *', 'backup', backupJob, { maxRetries: 1 });

  // 1st of each month at 3am IST — data retention cleanup
  scheduleJob(cron, '0 3 1 * *', 'dataRetention', dataRetentionJob);

  // 1st of each month at 4am IST — monthly reconciliation
  scheduleJob(cron, '0 4 1 * *', 'monthlyReconciliation', monthlyReconciliationJob);

  // Daily at 2am IST — registration expiry monitoring (spec task 22.1)
  scheduleJob(cron, '0 2 * * *', 'registrationExpiry', registrationExpiryJob);

  // Every 6 hours — stale application alert (spec task 23.1)
  scheduleJob(cron, '0 */6 * * *', 'staleApplicationAlert', staleApplicationAlertJob);

  // Daily at 1am IST — admin account inactivity deactivation (spec Req 1.10)
  scheduleJob(cron, '0 1 * * *', 'adminInactivity', adminInactivityJob);

  // Daily at 10am IST — 2FA reminder for verified doctors (Phase 2 Task 4)
  scheduleJob(cron, '0 10 * * *', 'twoFactorReminder', twoFactorReminderJob);

  // Daily at 3am IST — session cleanup (Phase 2: Device Tracking)
  scheduleJob(cron, '0 3 * * *', 'sessionCleanup', sessionCleanupJob);

  logger.info('All jobs scheduled. Worker is running.');
}

// All registered job names — used by /api/admin/worker-status to query Redis heartbeats
const JOB_NAMES = [
  'sessionReminder',
  'welcomeEmail',
  'forumAIScreening',
  'subscriptionExpiry',
  'relapseDetection',
  'weeklyReport',
  'followUpReminder',
  'aiCheckIn',
  'backup',
  'dataRetention',
  'monthlyReconciliation',
  'registrationExpiry',
  'staleApplicationAlert',
  'adminInactivity',
  'twoFactorReminder',
  'sessionCleanup',
];

module.exports = { startScheduler, JOB_NAMES };
