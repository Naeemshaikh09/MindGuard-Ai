// jobRunner.js — safe async job executor with retry and failure isolation
// Each job runs in isolation; failures do not affect other jobs or the API server.

const logger = require('./logger');

const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 5000;

/**
 * Wraps a job function with:
 * - error isolation (never throws)
 * - basic retry logic
 * - structured logging
 *
 * @param {string} jobName
 * @param {() => Promise<void>} fn
 * @param {{ maxRetries?: number, retryDelayMs?: number }} [opts]
 */
async function runJob(jobName, fn, opts = {}) {
  const maxRetries = opts.maxRetries ?? DEFAULT_MAX_RETRIES;
  const retryDelayMs = opts.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      logger.info(`Job started`, { job: jobName, attempt });
      await fn();
      logger.info(`Job completed`, { job: jobName, attempt });
      return;
    } catch (err) {
      const isLastAttempt = attempt === maxRetries + 1;
      if (isLastAttempt) {
        logger.error(`Job failed permanently`, { job: jobName, attempt, error: err.message });
      } else {
        logger.warn(`Job failed, retrying`, { job: jobName, attempt, error: err.message });
        await new Promise(r => setTimeout(r, retryDelayMs));
      }
    }
  }
}

/**
 * Schedules a cron job with safe async execution and job isolation.
 *
 * @param {object} cron - node-cron instance
 * @param {string} schedule - cron expression
 * @param {string} jobName
 * @param {() => Promise<void>} fn
 * @param {{ timezone?: string, maxRetries?: number, retryDelayMs?: number }} [opts]
 */
function scheduleJob(cron, schedule, jobName, fn, opts = {}) {
  const timezone = opts.timezone || 'Asia/Kolkata';
  cron.schedule(schedule, () => {
    setImmediate(() => runJob(jobName, fn, opts));
  }, { timezone });
  logger.info(`Scheduled job registered`, { job: jobName, schedule, timezone });
}

module.exports = { runJob, scheduleJob };
