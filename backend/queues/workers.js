/**
 * BullMQ Queue Workers
 * 
 * Processes background jobs from queues.
 * Each worker runs in the worker process (worker/index.js).
 * 
 * Part of: Performance Optimization (performance-blueprint.md)
 */

const { Worker } = require('bullmq');
const logger = require('../utils/logger');

// Redis connection configuration
const connection = process.env.REDIS_URL
  ? { url: process.env.REDIS_URL }
  : { host: 'localhost', port: 6379 };

/**
 * Email worker - processes email sending jobs
 */
function createEmailWorker() {
  return new Worker(
    'email',
    async (job) => {
      const { type, to, subject, html, text } = job.data;
      
      logger.info(`Processing email job: ${type}`, { jobId: job.id, to });
      
      try {
        const { sendEmail } = require('../utils/emailService');
        await sendEmail(to, subject, html, text);
        
        logger.info(`Email sent successfully: ${type}`, { jobId: job.id });
        return { success: true, sentAt: new Date() };
      } catch (err) {
        logger.error(`Email job failed: ${type}`, { jobId: job.id, error: err.message });
        throw err; // Will trigger retry
      }
    },
    {
      connection,
      concurrency: 5, // Process 5 emails concurrently
      limiter: {
        max: 10, // Max 10 jobs
        duration: 1000, // Per second
      },
    }
  );
}

/**
 * Report worker - processes PDF generation and data exports
 */
function createReportWorker() {
  return new Worker(
    'report',
    async (job) => {
      const { type, userId, format } = job.data;
      
      logger.info(`Processing report job: ${type}`, { jobId: job.id, userId, format });
      
      try {
        if (type === 'pdf') {
          const { generateUserReportPDF } = require('../utils/pdfGenerator');
          const pdfBuffer = await generateUserReportPDF(userId);
          
          logger.info(`User report PDF generated successfully`, { jobId: job.id, size: pdfBuffer.length });
          
          // Store in Redis with 1-hour TTL
          const resultKey = `report:result:${job.id}`;
          await require('../utils/redisClient').set(resultKey, pdfBuffer.toString('base64'), 'EX', 3600);
          
          return { success: true, size: pdfBuffer.length, resultKey, generatedAt: new Date() };
        } else if (type === 'data_export') {
          const { exportUserData } = require('../controllers/exportController');
          const data = await exportUserData(userId);
          
          logger.info(`Data export completed`, { jobId: job.id });
          return { success: true, recordCount: Object.keys(data).length, exportedAt: new Date() };
        }
        
        throw new Error(`Unknown report type: ${type}`);
      } catch (err) {
        logger.error(`Report job failed: ${type}`, { jobId: job.id, error: err.message });
        throw err;
      }
    },
    {
      connection,
      concurrency: 2, // Process 2 reports concurrently (CPU-intensive)
    }
  );
}

/**
 * Notification worker - processes push notifications and WhatsApp messages
 */
function createNotificationWorker() {
  return new Worker(
    'notification',
    async (job) => {
      const { type, userId, message, channel } = job.data;
      
      logger.info(`Processing notification job: ${type}`, { jobId: job.id, userId, channel });
      
      try {
        if (channel === 'whatsapp') {
          const { sendWhatsAppMessage } = require('../utils/emailService');
          await sendWhatsAppMessage(job.data.phone, message);
        } else if (channel === 'email') {
          const { sendEmail } = require('../utils/emailService');
          await sendEmail(job.data.email, job.data.subject, job.data.html);
        } else if (channel === 'push') {
          // Push notification logic (to be implemented with FCM/OneSignal)
          logger.info(`Push notification sent`, { jobId: job.id });
        }
        
        logger.info(`Notification sent successfully: ${type}`, { jobId: job.id });
        return { success: true, sentAt: new Date() };
      } catch (err) {
        logger.error(`Notification job failed: ${type}`, { jobId: job.id, error: err.message });
        throw err;
      }
    },
    {
      connection,
      concurrency: 10, // Process 10 notifications concurrently
    }
  );
}

/**
 * AI worker - processes AI analysis and screening tasks
 */
function createAIWorker() {
  return new Worker(
    'ai',
    async (job) => {
      const { type, content, userId } = job.data;
      
      logger.info(`Processing AI job: ${type}`, { jobId: job.id, userId });
      
      try {
        if (type === 'forum_screening') {
          const { screenForumPost } = require('../utils/aiScreening');
          const result = await screenForumPost(content);
          
          logger.info(`Forum post screened`, { jobId: job.id, flagged: result.flagged });
          return { success: true, result, screenedAt: new Date() };
        } else if (type === 'session_analysis') {
          const { analyzeSession } = require('../utils/sessionAnalysis');
          const analysis = await analyzeSession(job.data.sessionId);
          
          logger.info(`Session analyzed`, { jobId: job.id });
          return { success: true, analysis, analyzedAt: new Date() };
        }
        
        throw new Error(`Unknown AI job type: ${type}`);
      } catch (err) {
        logger.error(`AI job failed: ${type}`, { jobId: job.id, error: err.message });
        throw err;
      }
    },
    {
      connection,
      concurrency: 3, // Process 3 AI jobs concurrently
      limiter: {
        max: 10, // Max 10 AI calls
        duration: 60000, // Per minute (Gemini API rate limit)
      },
    }
  );
}

/**
 * Initialize all workers
 */
function initializeWorkers() {
  try {
    const emailWorker = createEmailWorker();
    const reportWorker = createReportWorker();
    const notificationWorker = createNotificationWorker();
    const aiWorker = createAIWorker();

    logger.info('BullMQ workers initialized successfully');

    // Setup worker event listeners
    const workers = [
      { name: 'email', worker: emailWorker },
      { name: 'report', worker: reportWorker },
      { name: 'notification', worker: notificationWorker },
      { name: 'ai', worker: aiWorker },
    ];

    workers.forEach(({ name, worker }) => {
      worker.on('completed', (job) => {
        logger.logCronJob(`${name}_worker`, job.finishedOn - job.processedOn, true, {
          jobId: job.id,
          jobName: job.name,
        });
      });

      worker.on('failed', (job, err) => {
        logger.logCronJob(`${name}_worker`, job.finishedOn - job.processedOn, false, {
          jobId: job.id,
          jobName: job.name,
          error: err.message,
          attempts: job.attemptsMade,
        });
      });

      worker.on('error', (err) => {
        logger.error(`Worker ${name} error:`, err.message);
      });
    });

    return {
      emailWorker,
      reportWorker,
      notificationWorker,
      aiWorker,
    };
  } catch (err) {
    logger.error('Failed to initialize BullMQ workers:', err.message);
    throw err;
  }
}

/**
 * Close all workers gracefully
 */
async function closeWorkers(workers) {
  try {
    await Promise.all([
      workers.emailWorker?.close(),
      workers.reportWorker?.close(),
      workers.notificationWorker?.close(),
      workers.aiWorker?.close(),
    ]);
    logger.info('All workers closed successfully');
  } catch (err) {
    logger.error('Error closing workers:', err.message);
  }
}

module.exports = {
  initializeWorkers,
  closeWorkers,
};
