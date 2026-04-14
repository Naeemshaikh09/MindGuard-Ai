/**
 * Two-Factor Authentication Reminder Job
 * 
 * Part of: Phase 2 - Doctor Verification Pipeline
 * 
 * Sends reminder emails to verified doctors who haven't enabled 2FA
 * Runs daily at 10am IST
 * 
 * Reminders sent at:
 * - Day 3 after verification (4 days remaining)
 * - Day 6 after verification (1 day remaining)
 */

const logger = require('../logger');
const { getDoctorsNeedingReminder, send2FAReminderEmail } = require('../../middleware/require2FAForDoctor');

async function twoFactorReminderJob() {
  try {
    logger.info('Starting 2FA reminder job...');

    // Get doctors who need reminders
    const doctors = await getDoctorsNeedingReminder();

    if (doctors.length === 0) {
      logger.info('No doctors need 2FA reminders today');
      return { success: true, reminders: 0 };
    }

    logger.info(`Found ${doctors.length} doctors needing 2FA reminders`);

    // Send reminders
    let sent = 0;
    let failed = 0;

    for (const doctor of doctors) {
      try {
        await send2FAReminderEmail(doctor);
        sent++;
      } catch (error) {
        logger.error(`Failed to send 2FA reminder to doctor ${doctor.doctorId}:`, error);
        failed++;
      }
    }

    logger.info(`2FA reminder job complete: ${sent} sent, ${failed} failed`);

    return {
      success: true,
      reminders: sent,
      failed,
      total: doctors.length
    };
  } catch (error) {
    logger.error('2FA reminder job error:', error);
    throw error;
  }
}

module.exports = twoFactorReminderJob;
