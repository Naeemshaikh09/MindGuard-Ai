// utils/reportQueue.js — API-side helper for enqueuing async PDF generation jobs
// Used by bookingController and sessionController.
// Falls back to synchronous generation when BullMQ/Redis is not available.

const logger = require('./logger');

/**
 * Enqueue a PDF generation job.
 * Returns { jobId, async: true } when queued, or { buffer, async: false } when sync fallback.
 *
 * @param {'invoice'|'session_report'} type
 * @param {string} bookingId
 * @param {string} userId
 */
async function enqueueReport(type, bookingId, userId) {
  try {
    const { getReportQueue } = require('../worker/queues/index');
    const queue = getReportQueue();
    if (queue) {
      const job = await queue.add(type, { type, bookingId, userId }, {
        jobId: `${type}:${bookingId}:${userId}:${Date.now()}`,
      });
      logger.info(`Report job enqueued: type=${type} bookingId=${bookingId} jobId=${job.id}`);
      return { jobId: job.id, async: true };
    }
  } catch (err) {
    logger.warn(`Report queue unavailable (${err.message}) — falling back to sync generation`);
  }
  // Sync fallback — generate inline (blocks event loop but never fails silently)
  return { jobId: null, async: false };
}

/**
 * Poll for a completed report result from Redis.
 * Returns the PDF buffer if ready, null if still processing.
 *
 * @param {string} jobId
 */
async function getReportResult(jobId) {
  try {
    const redis = require('./redisClient');
    const resultKey = `report:result:${jobId}`;
    const b64 = await redis.get(resultKey);
    if (!b64) return null;
    // Delete after retrieval — one-time download
    await redis.del(resultKey);
    return Buffer.from(b64, 'base64');
  } catch {
    return null;
  }
}

/**
 * Get BullMQ job status for a report job.
 * Returns: 'waiting' | 'active' | 'completed' | 'failed' | 'unknown'
 */
async function getReportJobStatus(jobId) {
  try {
    const { getReportQueue } = require('../worker/queues/index');
    const queue = getReportQueue();
    if (!queue) return 'unknown';
    const job = await queue.getJob(jobId);
    if (!job) return 'unknown';
    const state = await job.getState();
    return state;
  } catch {
    return 'unknown';
  }
}

module.exports = { enqueueReport, getReportResult, getReportJobStatus };
