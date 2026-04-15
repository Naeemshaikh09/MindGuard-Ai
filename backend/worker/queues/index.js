// worker/queues/index.js — BullMQ queue registry
// Lazy-initialised: queues are only created when Redis is available.
// Falls back gracefully (no crash) when Redis is not configured.

const { Queue } = require('bullmq');
const logger = require('../logger');

let _emailQueue = null;
let _reportQueue = null;
let _connection = null;

function getConnection() {
  if (_connection) return _connection;
  if (!process.env.REDIS_URL) return null;
  try {
    // BullMQ requires a raw ioredis connection config, not a URL string
    const { Redis } = require('ioredis');
    _connection = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: null, // required by BullMQ
      enableReadyCheck: false,
    });
    
    // Add error handler to prevent warnings
    _connection.on('error', (err) => {
      logger.error('BullMQ Redis connection error:', err.message);
    });
    
    return _connection;
  } catch (err) {
    logger.warn('BullMQ: Redis connection failed — queues disabled: ' + err.message);
    return null;
  }
}

function getEmailQueue() {
  if (_emailQueue) return _emailQueue;
  const conn = getConnection();
  if (!conn) return null;
  _emailQueue = new Queue('email-queue', {
    connection: conn,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: { count: 100 },
      removeOnFail: { count: 50 },
    },
  });
  logger.info('BullMQ: email-queue initialised');
  return _emailQueue;
}

function getReportQueue() {
  if (_reportQueue) return _reportQueue;
  const conn = getConnection();
  if (!conn) return null;
  _reportQueue = new Queue('report-queue', {
    connection: conn,
    defaultJobOptions: {
      attempts: 2,
      backoff: { type: 'fixed', delay: 10000 },
      removeOnComplete: { count: 200 },
      removeOnFail: { count: 100 },
    },
  });
  logger.info('BullMQ: report-queue initialised');
  return _reportQueue;
}

module.exports = { getEmailQueue, getReportQueue };
