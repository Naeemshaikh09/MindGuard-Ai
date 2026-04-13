// worker/index.js — standalone worker process entry point
// Run independently: node worker/index.js
// Or via npm: npm run worker
// Set WORKER_ENABLED=false to disable all background jobs (e.g. staging env)

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

// Validate environment before anything else
const { validateEnv } = require('../utils/validateEnv');
validateEnv();

const logger = require('./logger');

if (process.env.WORKER_ENABLED === 'false') {
  logger.warn('Worker disabled via WORKER_ENABLED=false. Exiting.');
  process.exit(0);
}

const { connectDB, disconnectDB } = require('../config/db');
const { ensureIndexes } = require('../utils/ensureIndexes');
const { startScheduler } = require('./scheduler');
const { startEmailWorker } = require('./queues/emailProcessor');
const { startReportWorker } = require('./queues/reportProcessor');

// Global worker heartbeat — written every 5 minutes so monitors can detect a dead worker
const HEARTBEAT_INTERVAL_MS = 5 * 60 * 1000;
let heartbeatTimer = null;

async function writeWorkerHeartbeat() {
  try {
    const redis = require('../utils/redisClient');
    await redis.set('worker:heartbeat', new Date().toISOString(), 'EX', 15 * 60); // 15-min TTL
  } catch { /* Redis unavailable — heartbeat is best-effort */ }
}

async function startWorker() {
  logger.info('MindGuard Worker starting...');

  try {
    await connectDB();
    logger.info('Worker DB connected');
  } catch (err) {
    logger.error('Worker DB connection failed: ' + err.message);
    process.exit(1);
  }

  // Sync indexes (non-blocking, best-effort)
  setImmediate(() => ensureIndexes().catch(err =>
    logger.warn('Worker index sync failed: ' + err.message)
  ));

  startScheduler();

  // Start BullMQ queue workers (gracefully skipped if Redis not configured)
  let bullConnection = null;
  if (process.env.REDIS_URL) {
    try {
      const { Redis } = require('ioredis');
      bullConnection = new Redis(process.env.REDIS_URL, {
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
      });
      startEmailWorker(bullConnection);
      startReportWorker(bullConnection);
    } catch (err) {
      logger.warn('BullMQ workers not started: ' + err.message);
    }
  } else {
    logger.warn('REDIS_URL not set — BullMQ workers disabled. PDF generation will run synchronously in API process.');
  }

  // Write initial heartbeat immediately, then every 5 minutes
  await writeWorkerHeartbeat();
  heartbeatTimer = setInterval(writeWorkerHeartbeat, HEARTBEAT_INTERVAL_MS);
  heartbeatTimer.unref(); // don't prevent process exit

  // Minimal health HTTP server for deployment readiness probes
  const WORKER_HEALTH_PORT = process.env.WORKER_HEALTH_PORT || 5001;
  const http = require('http');
  const mongoose = require('mongoose');
  http.createServer(async (req, res) => {
    if (req.url === '/health') {
      const dbReady = mongoose.connection.readyState === 1;

      // Check worker heartbeat freshness
      let heartbeatAge = null;
      try {
        const redis = require('../utils/redisClient');
        const hb = await redis.get('worker:heartbeat');
        if (hb) heartbeatAge = Math.floor((Date.now() - new Date(hb).getTime()) / 1000);
      } catch { /* ignore */ }

      res.writeHead(dbReady ? 200 : 503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: dbReady ? 'ok' : 'degraded',
        service: 'mindguard-worker',
        db: dbReady ? 'connected' : 'disconnected',
        heartbeatAgeSeconds: heartbeatAge,
        uptime: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      }));
    } else {
      res.writeHead(404);
      res.end();
    }
  }).listen(WORKER_HEALTH_PORT, () => {
    logger.info(`Worker health endpoint listening on port ${WORKER_HEALTH_PORT}`);
  });

  logger.info('MindGuard Worker started successfully');
}

async function shutdown(signal) {
  logger.info(`Worker received ${signal}, shutting down gracefully...`);
  if (heartbeatTimer) clearInterval(heartbeatTimer);

  // Drain BullMQ queues — wait for in-flight jobs to complete (max 10s)
  try {
    const { getEmailQueue, getReportQueue } = require('./queues/index');
    const emailQ = getEmailQueue();
    const reportQ = getReportQueue();
    const drainPromises = [];
    if (emailQ) drainPromises.push(emailQ.close());
    if (reportQ) drainPromises.push(reportQ.close());
    if (drainPromises.length) {
      await Promise.race([
        Promise.all(drainPromises),
        new Promise(r => setTimeout(r, 10000)), // 10s max drain
      ]);
      logger.info('BullMQ queues drained');
    }
  } catch (err) {
    logger.warn('Queue drain error: ' + err.message);
  }

  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Catch unhandled rejections — log but do not crash (a single bad job should not kill all jobs)
process.on('unhandledRejection', (reason) => {
  logger.error('Worker unhandledRejection: ' + (reason?.message || reason));
});

// uncaughtException in the worker is fatal — log and exit so PM2/Docker restarts cleanly
// (unlike API server, worker has no in-flight HTTP requests to drain)
process.on('uncaughtException', (err) => {
  logger.error('Worker uncaughtException (fatal): ' + err.message);
  process.exit(1);
});

startWorker();
