// sessionReminderJob.js — enhanced multi-channel session reminders
const ReminderService = require('../../utils/reminderService');
const logger = require('../logger');

async function sessionReminderJob() {
  logger.info('Running enhanced session reminder job...', { job: 'sessionReminder' });
  
  try {
    // Run all reminder types
    await Promise.all([
      ReminderService.send24HourReminder(),
      ReminderService.send1HourReminder(),
      ReminderService.send15MinuteReminder()
    ]);
    
    logger.info('Enhanced session reminder job completed successfully', { job: 'sessionReminder' });
  } catch (err) {
    logger.error(`Enhanced session reminder job failed: ${err.message}`, { 
      job: 'sessionReminder',
      error: err.stack 
    });
    throw err; // Re-throw to trigger retry mechanism
  }
}

module.exports = sessionReminderJob;
