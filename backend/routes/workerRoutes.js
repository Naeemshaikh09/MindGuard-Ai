/**
 * Worker Management Routes
 * 
 * Admin endpoints for monitoring and managing background workers and job queues.
 * Part of: Phase 3 - Worker Separation
 * 
 * Endpoints:
 * - GET /api/admin/worker/status - Worker heartbeat and uptime
 * - GET /api/admin/worker/queues - Queue statistics
 * - GET /api/admin/worker/jobs/:queueName - Recent jobs in a queue
 * - GET /api/admin/worker/jobs/:queueName/:jobId - Job details
 * - POST /api/admin/worker/jobs/:queueName/:jobId/retry - Retry failed job
 * - DELETE /api/admin/worker/jobs/:queueName/:jobId - Remove job
 */

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');

/**
 * GET /api/admin/worker/status
 * Get worker heartbeat and job status
 */
router.get('/status', protect, requireAdmin, async (req, res) => {
  try {
    const redisClient = require('../utils/redisClient');
    
    // Check worker heartbeat
    const heartbeat = await redisClient.get('worker:heartbeat');
    const isAlive = heartbeat && (Date.now() - parseInt(heartbeat)) < 600000; // 10 min
    
    // Get job heartbeats
    const { JOB_NAMES } = require('../worker/scheduler');
    const jobHeartbeats = {};
    
    for (const jobName of JOB_NAMES) {
      const lastRun = await redisClient.get(`job:${jobName}:last_run`);
      const lastStatus = await redisClient.get(`job:${jobName}:last_status`);
      
      jobHeartbeats[jobName] = {
        lastRun: lastRun ? new Date(parseInt(lastRun)) : null,
        lastStatus: lastStatus || 'unknown',
        timeSinceLastRun: lastRun ? Math.floor((Date.now() - parseInt(lastRun)) / 1000) : null,
      };
    }
    
    return res.json({
      success: true,
      data: {
        worker: {
          alive: isAlive,
          lastHeartbeat: heartbeat ? new Date(parseInt(heartbeat)) : null,
          timeSinceHeartbeat: heartbeat ? Math.floor((Date.now() - parseInt(heartbeat)) / 1000) : null,
        },
        jobs: jobHeartbeats,
        timestamp: new Date(),
      },
    });
  } catch (err) {
    logger.error('Error getting worker status:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/admin/worker/queues
 * Get statistics for all job queues
 */
router.get('/queues', protect, requireAdmin, async (req, res) => {
  try {
    const { getQueueStats } = require('../queues/queueConfig');
    const stats = await getQueueStats();
    
    return res.json({
      success: true,
      data: stats,
      timestamp: new Date(),
    });
  } catch (err) {
    logger.error('Error getting queue stats:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/admin/worker/jobs/:queueName
 * Get recent jobs from a specific queue
 */
router.get('/jobs/:queueName', protect, requireAdmin, async (req, res) => {
  try {
    const { queueName } = req.params;
    const { status = 'failed', limit = 50 } = req.query;
    
    const { getQueues } = require('../queues/queueConfig');
    const queues = getQueues();
    const queue = queues[`${queueName}Queue`];
    
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }
    
    let jobs;
    const limitNum = Math.min(parseInt(limit), 100); // Max 100 jobs
    
    if (status === 'failed') {
      jobs = await queue.getFailed(0, limitNum - 1);
    } else if (status === 'completed') {
      jobs = await queue.getCompleted(0, limitNum - 1);
    } else if (status === 'active') {
      jobs = await queue.getActive(0, limitNum - 1);
    } else if (status === 'waiting') {
      jobs = await queue.getWaiting(0, limitNum - 1);
    } else if (status === 'delayed') {
      jobs = await queue.getDelayed(0, limitNum - 1);
    } else {
      return res.status(400).json({ success: false, message: 'Invalid status. Use: failed, completed, active, waiting, delayed' });
    }
    
    const jobData = jobs.map(job => ({
      id: job.id,
      name: job.name,
      data: job.data,
      progress: job.progress,
      attemptsMade: job.attemptsMade,
      timestamp: job.timestamp,
      processedOn: job.processedOn,
      finishedOn: job.finishedOn,
      failedReason: job.failedReason,
      stacktrace: job.stacktrace ? job.stacktrace.slice(0, 500) : null, // Truncate stacktrace
    }));
    
    return res.json({
      success: true,
      data: {
        queue: queueName,
        status,
        jobs: jobData,
        count: jobs.length,
      },
    });
  } catch (err) {
    logger.error('Error getting queue jobs:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/admin/worker/jobs/:queueName/:jobId
 * Get details for a specific job
 */
router.get('/jobs/:queueName/:jobId', protect, requireAdmin, async (req, res) => {
  try {
    const { queueName, jobId } = req.params;
    
    const { getQueues } = require('../queues/queueConfig');
    const queues = getQueues();
    const queue = queues[`${queueName}Queue`];
    
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }
    
    const job = await queue.getJob(jobId);
    
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    
    const jobData = {
      id: job.id,
      name: job.name,
      data: job.data,
      opts: job.opts,
      progress: job.progress,
      attemptsMade: job.attemptsMade,
      timestamp: job.timestamp,
      processedOn: job.processedOn,
      finishedOn: job.finishedOn,
      failedReason: job.failedReason,
      stacktrace: job.stacktrace,
      returnvalue: job.returnvalue,
      delay: job.delay,
    };
    
    return res.json({
      success: true,
      data: jobData,
    });
  } catch (err) {
    logger.error('Error getting job details:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/admin/worker/jobs/:queueName/:jobId/retry
 * Retry a failed job
 */
router.post('/jobs/:queueName/:jobId/retry', protect, requireAdmin, async (req, res) => {
  try {
    const { queueName, jobId } = req.params;
    
    const { getQueues } = require('../queues/queueConfig');
    const queues = getQueues();
    const queue = queues[`${queueName}Queue`];
    
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }
    
    const job = await queue.getJob(jobId);
    
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    
    // Retry the job
    await job.retry();
    
    // Audit log
    await AuditLog.create({
      userId: req.user._id,
      action: 'RETRY_JOB',
      resource: 'worker',
      resourceId: jobId,
      metadata: { queue: queueName, jobName: job.name },
      ipAddress: req.ip,
    }).catch(() => {});
    
    logger.info(`Job ${jobId} in ${queueName} queue retried by admin ${req.user._id}`);
    
    return res.json({
      success: true,
      message: 'Job retried successfully',
      data: { jobId, queue: queueName },
    });
  } catch (err) {
    logger.error('Error retrying job:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * DELETE /api/admin/worker/jobs/:queueName/:jobId
 * Remove a job from the queue
 */
router.delete('/jobs/:queueName/:jobId', protect, requireAdmin, async (req, res) => {
  try {
    const { queueName, jobId } = req.params;
    
    const { getQueues } = require('../queues/queueConfig');
    const queues = getQueues();
    const queue = queues[`${queueName}Queue`];
    
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }
    
    const job = await queue.getJob(jobId);
    
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }
    
    // Remove the job
    await job.remove();
    
    // Audit log
    await AuditLog.create({
      userId: req.user._id,
      action: 'REMOVE_JOB',
      resource: 'worker',
      resourceId: jobId,
      metadata: { queue: queueName, jobName: job.name },
      ipAddress: req.ip,
    }).catch(() => {});
    
    logger.info(`Job ${jobId} in ${queueName} queue removed by admin ${req.user._id}`);
    
    return res.json({
      success: true,
      message: 'Job removed successfully',
      data: { jobId, queue: queueName },
    });
  } catch (err) {
    logger.error('Error removing job:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
