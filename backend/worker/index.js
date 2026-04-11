// worker/index.js — standalone worker process entry point
// Run independently: node worker/index.js
// Or via npm: npm run worker
// Set WORKER_ENABLED=false to disable all background jobs (e.g. staging env)

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

if (process.env.WORKER_ENABLED === 'false') {
  const logger = require('./logger');
  logger.warn('Worker disabled via WORKER_ENABLED=false. Exiting.');
  process.exit(0);
}

const { connectDB, disconnectDB } = require('../config/db');
const { ensureIndexes } = require('../utils/ensureIndexes');
const { startScheduler } = require('./scheduler');
const logger = require('./logger');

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
