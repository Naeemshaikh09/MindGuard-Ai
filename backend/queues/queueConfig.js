/**
 * BullMQ Queue Configuration
 * 
 * Centralized configuration for all background job queues.
 * Provides queue instances and shared configuration.
 * 
 * Part of: Performance Optimization (performance-blueprint.md)
 */

const { Queue } = require('bullmq');
const logger = require('../utils/logger');

// Redis connection configuration
const connection = process.env.REDIS_URL
  ? { url: process.env.REDIS_URL }
  : { host: 'localhost', port: 6379 };

/**
 * Default queue options
 */
const defaultQueueOptions = {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000, // Start with 2 seconds
    },
    removeOnComplete: {
      age: 24 * 3600, // Keep completed jobs for 24 hours
      count: 1000, // Keep last 1000 completed jobs
    },
    removeOnFail: {
      age: 7 * 24 * 3600, // Keep failed jobs for 7 days
      count: 5000, // Keep last 5000 failed jobs
    },
  },
};

/**
 * Queue instances
 */
let emailQueue;
let reportQueue;
let notificationQueue;
let aiQueue;

/**
 * Initialize all queues
 */
function initializeQueues() {
  try {
    // Email queue - for sending emails asynchronously
    emailQueue = new Queue('email', {
      ...defaultQueueOptions,
      defaultJobOptions: {
        ...defaultQueueOptions.defaultJobOptions,
        priority: 1, // High priority
        attempts: 5, // More retries for emails
      },
    });

    // Report queue - for PDF generation and data exports
    reportQueue = new Queue('report', {
      ...defaultQueueOptions,
      defaultJobOptions: {
        ...defaultQueueOptions.defaultJobOptions,
        priority: 2, // Medium priority
        timeout: 60000, // 60 second timeout for PDF generation
      },
    });

    // Notification queue - for push notifications and WhatsApp
    notificationQueue = new Queue('notification', {
      ...defaultQueueOptions,
      defaultJobOptions: {
        ...defaultQueueOptions.defaultJobOptions,
        priority: 1, // High priority
      },
    });

    // AI queue - for AI analysis and screening tasks
    aiQueue = new Queue('ai', {
      ...defaultQueueOptions,
      defaultJobOptions: {
        ...defaultQueueOptions.defaultJobOptions,
        priority: 3, // Lower priority
        timeout: 30000, // 30 second timeout for AI calls
      },
    });

    logger.info('BullMQ queues initialized successfully');
    
    // Log queue events for monitoring
    setupQueueEventListeners();
    
    return {
      emailQueue,
      reportQueue,
      notificationQueue,
      aiQueue,
    };
  } catch (err) {
    logger.error('Failed to initialize BullMQ queues:', err.message);
    throw err;
  }
}

/**
 * Setup event listeners for queue monitoring
 */
function setupQueueEventListeners() {
  const queues = [
    { name: 'email', queue: emailQueue },
    { name: 'report', queue: reportQueue },
    { name: 'notification', queue: notificationQueue },
    { name: 'ai', queue: aiQueue },
  ];

  queues.forEach(({ name, queue }) => {
    if (!queue) return;

    queue.on('error', (err) => {
      logger.error(`Queue ${name} error:`, err.message);
    });

    queue.on('waiting', (jobId) => {
      logger.debug(`Job ${jobId} waiting in ${name} queue`);
    });

    queue.on('active', (job) => {
      logger.debug(`Job ${job.id} active in ${name} queue`);
    });

    queue.on('completed', (job) => {
      logger.logCronJob(`${name}_job`, job.finishedOn - job.processedOn, true, {
        jobId: job.id,
        jobName: job.name,
      });
    });

    queue.on('failed', (job, err) => {
      logger.logCronJob(`${name}_job`, job.finishedOn - job.processedOn, false, {
        jobId: job.id,
        jobName: job.name,
        error: err.message,
        attempts: job.attemptsMade,
      });
    });
  });
}

/**
 * Get queue instances
 */
function getQueues() {
  if (!emailQueue || !reportQueue || !notificationQueue || !aiQueue) {
    throw new Error('Queues not initialized. Call initializeQueues() first.');
  }
  
  return {
    emailQueue,
    reportQueue,
    notificationQueue,
    aiQueue,
  };
}

/**
 * Close all queues gracefully
 */
async function closeQueues() {
  try {
    await Promise.all([
      emailQueue?.close(),
      reportQueue?.close(),
      notificationQueue?.close(),
      aiQueue?.close(),
    ]);
    logger.info('All queues closed successfully');
  } catch (err) {
    logger.error('Error closing queues:', err.message);
  }
}

/**
 * Get queue statistics
 */
async function getQueueStats() {
  try {
    const stats = {};
    
    const queues = [
      { name: 'email', queue: emailQueue },
      { name: 'report', queue: reportQueue },
      { name: 'notification', queue: notificationQueue },
      { name: 'ai', queue: aiQueue },
    ];

    for (const { name, queue } of queues) {
      if (!queue) continue;
      
      const [waiting, active, completed, failed, delayed] = await Promise.all([
        queue.getWaitingCount(),
        queue.getActiveCount(),
        queue.getCompletedCount(),
        queue.getFailedCount(),
        queue.getDelayedCount(),
      ]);

      stats[name] = {
        waiting,
        active,
        completed,
        failed,
        delayed,
        total: waiting + active + completed + failed + delayed,
      };
    }

    return stats;
  } catch (err) {
    logger.error('Error getting queue stats:', err.message);
    return {};
  }
}

module.exports = {
  initializeQueues,
  getQueues,
  closeQueues,
  getQueueStats,
};
