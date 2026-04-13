// jobRunner.js — safe async job executor with retry, failure isolation, Redis heartbeat,
// execution timing, and overlap-prevention lock.
// Each job runs in isolation; failures do not affect other jobs or the API server.

const logger = require('./logger');

const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 5000;
const HEARTBEAT_TTL_SECONDS = 7 * 24 * 60 * 60; // keep last-run for 7 days
// Overlap lock TTL — if a job is still running after this, the lock is considered stale
const LOCK_TTL_SECONDS = 10 * 60; // 10 minutes max per job run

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

async function writeHeartbeat(jobName, status, durationMs = null, error = null) {
  try {
    const redis = getRedis();
    if (!redis) return;
    const payload = JSON.stringify({
      lastRun: new Date().toISOString(),
      status,           // 'ok' | 'failed' | 'skipped_overlap'
      durationMs: durationMs || null,
      error: error || null,
    });
    await redis.set(`worker:job:${jobName}`, payload, 'EX', HEARTBEAT_TTL_SECONDS);
  } catch { /* heartbeat failure must never affect job execution */ }
}

// Push admin alert when a job fails permanently (non-blocking)
function alertJobFailure(jobName, errorMessage) {
  try {
    const { pushAdminAlert } = require('../utils/adminAlertStream');
    pushAdminAlert({
      type: 'worker_job_failed',
      title: `Worker job failed: ${jobName}`,
      message: errorMessage,
      severity: 'error',
      resourceType: 'worker_job',
      resourceId: jobName,
    });
  } catch { /* adminAlertStream may not be available in all contexts */ }
}

/**
 * Acquires a Redis-backed distributed lock for a job.
 * Returns true if lock was acquired, false if another instance is already running.
 * Falls back to true (no lock) when Redis is unavailable.
 */
async function acquireLock(jobName) {
  try {
    const redis = getRedis();
    if (!redis) return true; // no Redis — allow run (single-instance assumed)
    const key = `worker:lock:${jobName}`;
    // NX = only set if not exists, EX = TTL in seconds
    const result = await redis.set(key, '1', 'NX', 'EX', LOCK_TTL_SECONDS);
    return result === 'OK';
  } catch {
    return true; // Redis error — allow run
  }
}

async function releaseLock(jobName) {
  try {
    const redis = getRedis();
    if (!redis) return;
    await redis.del(`worker:lock:${jobName}`);
  } catch { /* ignore */ }
}

/**
 * Wraps a job function with:
 * - overlap prevention (Redis lock — skips if already running)
 * - error isolation (never throws)
 * - basic retry logic
 * - execution duration logging
 * - structured logging
 * - Redis heartbeat (last-run timestamp + status + duration)
 *
 * @param {string} jobName
 * @param {() => Promise<void>} fn
 * @param {{ maxRetries?: number, retryDelayMs?: number }} [opts]
 */
async function runJob(jobName, fn, opts = {}) {
  const maxRetries = opts.maxRetries ?? DEFAULT_MAX_RETRIES;
  const retryDelayMs = opts.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;

  // Overlap prevention — skip if another instance is already running this job
  const locked = await acquireLock(jobName);
  if (!locked) {
    logger.warn('Job skipped — already running (overlap prevention)', { job: jobName });
    await writeHeartbeat(jobName, 'skipped_overlap');
    return;
  }

  const startTime = Date.now();

  try {
    for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
      try {
        logger.info('Job started', { job: jobName, attempt });
        await fn();
        const durationMs = Date.now() - startTime;
        logger.info('Job completed', { job: jobName, attempt, durationMs });
        await writeHeartbeat(jobName, 'ok', durationMs);
        return;
      } catch (err) {
        const isLastAttempt = attempt === maxRetries + 1;
        if (isLastAttempt) {
          const durationMs = Date.now() - startTime;
          logger.error('Job failed permanently', { job: jobName, attempt, durationMs, error: err.message });
          await writeHeartbeat(jobName, 'failed', durationMs, err.message);
          // Push real-time alert to admin SSE stream
          alertJobFailure(jobName, err.message);
        } else {
          logger.warn('Job failed, retrying', { job: jobName, attempt, error: err.message });
          await new Promise(r => setTimeout(r, retryDelayMs));
        }
      }
    }
  } finally {
    await releaseLock(jobName);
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
 * @returns {Promise<Record<string, { lastRun: string|null, status: string, durationMs: number|null, error: string|null }>>}
 */
async function getJobStatuses(jobNames) {
  const redis = getRedis();
  const result = {};
  for (const name of jobNames) {
    try {
      const raw = redis ? await redis.get(`worker:job:${name}`) : null;
      result[name] = raw ? JSON.parse(raw) : { lastRun: null, status: 'never_run', durationMs: null, error: null };
    } catch {
      result[name] = { lastRun: null, status: 'unknown', durationMs: null, error: null };
    }
  }
  return result;
}

module.exports = { runJob, scheduleJob, getJobStatuses };
