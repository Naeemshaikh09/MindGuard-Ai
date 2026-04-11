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

  // Minimal health HTTP server for deployment readiness probes
  const WORKER_HEALTH_PORT = process.env.WORKER_HEALTH_PORT || 5001;
  const http = require('http');
  const mongoose = require('mongoose');
  http.createServer((req, res) => {
    if (req.url === '/health') {
      const dbReady = mongoose.connection.readyState === 1;
      res.writeHead(dbReady ? 200 : 503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: dbReady ? 'ok' : 'degraded',
        service: 'mindguard-worker',
        db: dbReady ? 'connected' : 'disconnected',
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
}

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Worker shutting down...');
  await disconnectDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Worker received SIGTERM, shutting down...');
  await disconnectDB();
  process.exit(0);
});

// Catch unhandled rejections — log but do not crash the worker
process.on('unhandledRejection', (reason) => {
  logger.error('Worker unhandledRejection: ' + (reason?.message || reason));
});

process.on('uncaughtException', (err) => {
  logger.error('Worker uncaughtException: ' + err.message);
  // Do not exit — keep worker alive for remaining scheduled jobs
});

startWorker();
