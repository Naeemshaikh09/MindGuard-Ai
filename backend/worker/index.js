/**
 * MindGuard Worker Process
 * 
 * Handles all background jobs (cron jobs, scheduled tasks) separately from the API server.
 * This prevents cron-induced API latency and duplicate execution under horizontal scaling.
 * 
 * Part of: Deployment Hardening (deployment-infrastructure-blueprint.md Section 3)
 * 
 * Jobs handled:
 * - Weekly reports (heavy I/O - loops 200+ users)
 * - Welcome emails (Nodemailer calls in loop)
 * - Monthly reconciliation (aggregation + email)
 * - Forum AI screening (Gemini API calls every 5 min)
 * - Relapse detection (MongoDB aggregation pipeline)
 * - Database backups (file I/O + DB dump)
 * - Session reminders
 * - Subscription expiry checks
 * - Follow-up reminders
 * - AI check-ins
 * - Data retention cleanup
 */

require('dotenv').config();

const { validateEnv } = require('../utils/validateEnv');
const { connectDB, disconnectDB } = require('../config/db');
const { startAllCronJobs } = require('../utils/cronJobs');
const { ensureIndexes } = require('../utils/ensureIndexes');
const logger = require('../utils/logger');

// Validate environment before starting
try {
  validateEnv();
} catch (err) {
  logger.error('Environment validation failed:', err.message);
  process.exit(1);
}

// Check if worker is enabled
if (process.env.WORKER_ENABLED === 'false') {
  logger.info('Worker is disabled (WORKER_ENABLED=false), exiting');
  process.exit(0);
}

/**
 * Initialize worker heartbeat
 * Writes a Redis key every 5 minutes to indicate the worker is alive
 */
async function initHeartbeat() {
  if (!process.env.REDIS_URL) {
    logger.warn('Redis not configured - worker heartbeat disabled');
    return;
  }

  try {
    const redis = require('../utils/redisClient');
    
    // Initial heartbeat
    await redis.set('worker:heartbeat', Date.now(), 'EX', 600); // 10 min TTL
    logger.info('Worker heartbeat initialized');

    // Update heartbeat every 5 minutes
    setInterval(async () => {
      try {
        await redis.set('worker:heartbeat', Date.now(), 'EX', 600);
        logger.debug('Worker heartbeat updated');
      } catch (err) {
        logger.error('Failed to update worker heartbeat:', err.message);
      }
    }, 5 * 60 * 1000);
  } catch (err) {
    logger.error('Failed to initialize worker heartbeat:', err.message);
  }
}

/**
 * Health check HTTP server for worker
 * Used by load balancers and deployment platforms to verify worker is running
 */
function startHealthServer() {
  const http = require('http');
  const port = process.env.WORKER_HEALTH_PORT || 5001;

  const server = http.createServer((req, res) => {
    if (req.url === '/health' || req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: 'ok',
        service: 'mindguard-worker',
        env: process.env.NODE_ENV || 'development',
        uptime: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      }));
    } else {
      res.writeHead(404);
      res.end();
    }
  });

  server.listen(port, () => {
    logger.info(`Worker health server listening on port ${port}`);
  });

  return server;
}

/**
 * Main worker initialization
 */
async function startWorker() {
  try {
    logger.info('Starting MindGuard Worker...');
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);

    // Connect to database
    await connectDB();
    logger.info('Database connected');

    // Ensure indexes (non-blocking)
    setImmediate(() => {
      ensureIndexes()
        .then(() => logger.info('Database indexes verified'))
        .catch(err => logger.error('Index verification failed:', err.message));
    });

    // Initialize heartbeat
    await initHeartbeat();

    // Initialize BullMQ queues and workers (if Redis is available)
    let workers = null;
    if (process.env.REDIS_URL) {
      try {
        const { initializeQueues } = require('../queues/queueConfig');
        const { initializeWorkers } = require('../queues/workers');
        
        initializeQueues();
        workers = initializeWorkers();
        logger.info('BullMQ queues and workers initialized');
      } catch (err) {
        logger.warn('BullMQ initialization failed:', err.message);
        logger.warn('Falling back to cron-only mode');
      }
    } else {
      logger.warn('Redis not configured - BullMQ queues disabled');
    }

    // Start all cron jobs
    startAllCronJobs();
    logger.info('All cron jobs started');

    // Start health check server
    const healthServer = startHealthServer();

    logger.info('✓ MindGuard Worker started successfully');

    // Graceful shutdown handlers
    const shutdown = async (signal) => {
      logger.info(`Received ${signal}, shutting down worker...`);
      
      // Close health server
      healthServer.close();
      
      // Close BullMQ workers
      if (workers) {
        const { closeWorkers } = require('../queues/workers');
        await closeWorkers(workers);
      }
      
      // Disconnect from database
      await disconnectDB();
      
      logger.info('Worker shutdown complete');
      process.exit(0);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

    // Error handlers
    process.on('unhandledRejection', (reason) => {
      logger.error('Unhandled rejection in worker:', reason?.message || reason);
      if (process.env.NODE_ENV === 'production') {
        // In production, exit so the process manager restarts cleanly
        process.exit(1);
      }
    });

    process.on('uncaughtException', (err) => {
      logger.error('Uncaught exception in worker:', err.message);
      process.exit(1);
    });

  } catch (err) {
    logger.error('Failed to start worker:', err.message);
    process.exit(1);
  }
}

// Start the worker
startWorker();
