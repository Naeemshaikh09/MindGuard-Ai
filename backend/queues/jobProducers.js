/**
 * BullMQ Job Producers
 * 
 * Helper functions to add jobs to queues from controllers.
 * Provides a clean interface for enqueueing background jobs.
 * 
 * Part of: Performance Optimization (performance-blueprint.md)
 */

const { getQueues } = require('./queueConfig');
const logger = require('../utils/logger');

/**
 * Add email job to queue
 * @param {Object} emailData - Email data
 * @param {string} emailData.type - Email type (welcome, otp, notification, etc.)
 * @param {string} emailData.to - Recipient email
 * @param {string} emailData.subject - Email subject
 * @param {string} emailData.html - HTML content
 * @param {string} emailData.text - Plain text content (optional)
 * @param {Object} options - Job options (priority, delay, etc.)
 */
async function addEmailJob(emailData, options = {}) {
  try {
    const { emailQueue } = getQueues();
    
    const job = await emailQueue.add(
      emailData.type || 'email',
      emailData,
      {
        priority: options.priority || 1,
        delay: options.delay || 0,
        attempts: options.attempts || 5,
        ...options,
      }
    );
    
    logger.debug(`Email job added to queue`, { jobId: job.id, type: emailData.type });
    return job;
  } catch (err) {
    logger.error('Failed to add email job:', err.message);
    throw err;
  }
}

/**
 * Add PDF report generation job to queue
 * @param {string} userId - User ID
 * @param {Object} options - Job options
 */
async function addPDFReportJob(userId, options = {}) {
  try {
    const { reportQueue } = getQueues();
    
    const job = await reportQueue.add(
      'pdf_report',
      {
        type: 'pdf',
        userId,
        format: 'pdf',
        requestedAt: new Date(),
      },
      {
        priority: options.priority || 2,
        timeout: 60000, // 60 seconds
        ...options,
      }
    );
    
    logger.debug(`PDF report job added to queue`, { jobId: job.id, userId });
    return job;
  } catch (err) {
    logger.error('Failed to add PDF report job:', err.message);
    throw err;
  }
}

/**
 * Add data export job to queue
 * @param {string} userId - User ID
 * @param {Object} options - Job options
 */
async function addDataExportJob(userId, options = {}) {
  try {
    const { reportQueue } = getQueues();
    
    const job = await reportQueue.add(
      'data_export',
      {
        type: 'data_export',
        userId,
        format: 'json',
        requestedAt: new Date(),
      },
      {
        priority: options.priority || 2,
        ...options,
      }
    );
    
    logger.debug(`Data export job added to queue`, { jobId: job.id, userId });
    return job;
  } catch (err) {
    logger.error('Failed to add data export job:', err.message);
    throw err;
  }
}

/**
 * Add WhatsApp notification job to queue
 * @param {string} phone - Phone number
 * @param {string} message - Message content
 * @param {Object} options - Job options
 */
async function addWhatsAppJob(phone, message, options = {}) {
  try {
    const { notificationQueue } = getQueues();
    
    const job = await notificationQueue.add(
      'whatsapp',
      {
        type: 'whatsapp',
        channel: 'whatsapp',
        phone,
        message,
        sentAt: new Date(),
      },
      {
        priority: options.priority || 1,
        ...options,
      }
    );
    
    logger.debug(`WhatsApp job added to queue`, { jobId: job.id, phone });
    return job;
  } catch (err) {
    logger.error('Failed to add WhatsApp job:', err.message);
    throw err;
  }
}

/**
 * Add push notification job to queue
 * @param {string} userId - User ID
 * @param {Object} notification - Notification data
 * @param {Object} options - Job options
 */
async function addPushNotificationJob(userId, notification, options = {}) {
  try {
    const { notificationQueue } = getQueues();
    
    const job = await notificationQueue.add(
      'push_notification',
      {
        type: 'push_notification',
        channel: 'push',
        userId,
        ...notification,
        sentAt: new Date(),
      },
      {
        priority: options.priority || 1,
        ...options,
      }
    );
    
    logger.debug(`Push notification job added to queue`, { jobId: job.id, userId });
    return job;
  } catch (err) {
    logger.error('Failed to add push notification job:', err.message);
    throw err;
  }
}

/**
 * Add forum post screening job to queue
 * @param {string} postId - Post ID
 * @param {string} content - Post content
 * @param {Object} options - Job options
 */
async function addForumScreeningJob(postId, content, options = {}) {
  try {
    const { aiQueue } = getQueues();
    
    const job = await aiQueue.add(
      'forum_screening',
      {
        type: 'forum_screening',
        postId,
        content,
        screenedAt: new Date(),
      },
      {
        priority: options.priority || 3,
        ...options,
      }
    );
    
    logger.debug(`Forum screening job added to queue`, { jobId: job.id, postId });
    return job;
  } catch (err) {
    logger.error('Failed to add forum screening job:', err.message);
    throw err;
  }
}

/**
 * Add session analysis job to queue
 * @param {string} sessionId - Session ID
 * @param {Object} options - Job options
 */
async function addSessionAnalysisJob(sessionId, options = {}) {
  try {
    const { aiQueue } = getQueues();
    
    const job = await aiQueue.add(
      'session_analysis',
      {
        type: 'session_analysis',
        sessionId,
        analyzedAt: new Date(),
      },
      {
        priority: options.priority || 3,
        delay: options.delay || 0, // Can be delayed for post-session analysis
        ...options,
      }
    );
    
    logger.debug(`Session analysis job added to queue`, { jobId: job.id, sessionId });
    return job;
  } catch (err) {
    logger.error('Failed to add session analysis job:', err.message);
    throw err;
  }
}

/**
 * Add bulk email job (for weekly reports, etc.)
 * @param {Array} recipients - Array of recipient objects
 * @param {Object} emailTemplate - Email template data
 * @param {Object} options - Job options
 */
async function addBulkEmailJob(recipients, emailTemplate, options = {}) {
  try {
    const { emailQueue } = getQueues();
    
    // Add individual jobs for each recipient
    const jobs = await Promise.all(
      recipients.map((recipient, index) =>
        emailQueue.add(
          'bulk_email',
          {
            type: 'bulk_email',
            to: recipient.email,
            subject: emailTemplate.subject,
            html: emailTemplate.html.replace('{{name}}', recipient.name),
            ...emailTemplate,
          },
          {
            priority: options.priority || 2,
            delay: index * 100, // Stagger by 100ms to avoid rate limits
            ...options,
          }
        )
      )
    );
    
    logger.info(`Bulk email jobs added to queue`, { count: jobs.length });
    return jobs;
  } catch (err) {
    logger.error('Failed to add bulk email jobs:', err.message);
    throw err;
  }
}

module.exports = {
  addEmailJob,
  addPDFReportJob,
  addDataExportJob,
  addWhatsAppJob,
  addPushNotificationJob,
  addForumScreeningJob,
  addSessionAnalysisJob,
  addBulkEmailJob,
};
