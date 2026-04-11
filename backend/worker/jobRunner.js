// jobRunner.js — safe async job executor with retry, failure isolation, and Redis heartbeat
// Each job runs in isolation; failures do not affect other jobs or the API server.

const logger = require('./logger');

const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 5000;
const HEARTBEAT_TTL_SECONDS = 7 * 24 * 60 * 60; // keep last-run for 7 days

// Lazy-load redis so worker can start even if Redis is unavailable
let _redis = null;
let _redisLoaded = false;
function getRedis() {
  if (!_redisLoaded) {
    try {
      _redis = require('../utils/redisClient');
    } catch {
      _redis = null;
    }
    _redisLoaded = true;
  }
  return _redis;
}

async function writeHeartbeat(jobName, status, error = null) {
  try {
    const redis = getRedis();
    if (!redis) return;
    const payload = JSON.stringify({
      lastRun: new Date().toISOString(),
      status,           // 'ok' | 'failed'
      error: error || null,
    });
    await redis.set(`worker:job:${jobName}`, payload, 'EX', HEARTBEAT_TTL_SECONDS);
  } catch { /* heartbeat failure must never affect job execution */ }
}

/**
 * Wraps a job function with:
 * - error isolation (never throws)
 * - basic retry logic
 * - structured logging
 * - Redis heartbeat (last-run timestamp + status)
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
      logger.info('Job started', { job: jobName, attempt });
      await fn();
      logger.info('Job completed', { job: jobName, attempt });
      await writeHeartbeat(jobName, 'ok');
      return;
    } catch (err) {
      const isLastAttempt = attempt === maxRetries + 1;
      if (isLastAttempt) {
        logger.error('Job failed permanently', { job: jobName, attempt, error: err.message });
        await writeHeartbeat(jobName, 'failed', err.message);
      } else {
        logger.warn('Job failed, retrying', { job: jobName, attempt, error: err.message });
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
  logger.info('Scheduled job registered', { job: jobName, schedule, timezone });
}

/**
 * Reads last-run status for all known jobs from Redis.
 * Used by the /api/admin/worker-status endpoint.
 *
 * @param {string[]} jobNames
 * @returns {Promise<Record<string, { lastRun: string|null, status: string, error: string|null }>>}
 */
async function getJobStatuses(jobNames) {
  const redis = getRedis();
  const result = {};
  for (const name of jobNames) {
    try {
      const raw = redis ? await redis.get(`worker:job:${name}`) : null;
      result[name] = raw ? JSON.parse(raw) : { lastRun: null, status: 'never_run', error: null };
    } catch {
      result[name] = { lastRun: null, status: 'unknown', error: null };
    }
  }
  return result;
}

module.exports = { runJob, scheduleJob, getJobStatuses };
