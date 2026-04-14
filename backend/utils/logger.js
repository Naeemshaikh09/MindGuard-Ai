const winston = require('winston');

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

// ─── Structured JSON format for production ────────────────────────────────────
const jsonFormat = combine(
  timestamp(),
  errors({ stack: true }),
  json()
);

// ─── Human-readable format for development ───────────────────────────────────
const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, stack, traceId, userId, action, duration, status }) => {
    let line = `${ts} [${level}]: ${stack || message}`;
    if (traceId) line += ` traceId=${traceId}`;
    if (userId) line += ` userId=${userId}`;
    if (action) line += ` action=${action}`;
    if (duration !== undefined) line += ` ${duration}ms`;
    if (status !== undefined) line += ` status=${status}`;
    return line;
  })
);

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: process.env.NODE_ENV === 'production' ? jsonFormat : devFormat,
  defaultMeta: { service: 'api' },
  transports: [
    new winston.transports.Console({
      silent: process.env.NODE_ENV === 'test',
    }),
  ],
});

// In production, also write to files with daily rotation
if (process.env.NODE_ENV === 'production') {
  const DailyRotateFile = require('winston-daily-rotate-file');
  logger.add(new DailyRotateFile({
    filename: 'logs/error-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    level: 'error',
    maxSize: '20m',
    maxFiles: '14d', // keep 14 days of error logs
    zippedArchive: true,
  }));
  logger.add(new DailyRotateFile({
    filename: 'logs/combined-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    maxSize: '50m',
    maxFiles: '7d', // keep 7 days of combined logs
    zippedArchive: true,
  }));
}

/**
 * Operational logging helpers for structured production logs
 */

/**
 * Log a startup event
 * @param {string} component - Component name (e.g., 'api', 'worker')
 * @param {Object} meta - Additional metadata
 */
logger.logStartup = function(component, meta = {}) {
  this.info('Service starting', {
    component,
    env: process.env.NODE_ENV,
    nodeVersion: process.version,
    ...meta,
  });
};

/**
 * Log a shutdown event
 * @param {string} component - Component name
 * @param {string} reason - Shutdown reason
 */
logger.logShutdown = function(component, reason = 'SIGTERM') {
  this.info('Service shutting down', {
    component,
    reason,
    uptime: Math.floor(process.uptime()),
  });
};

/**
 * Log a database operation
 * @param {string} operation - Operation name (e.g., 'connect', 'disconnect', 'query')
 * @param {Object} meta - Additional metadata
 */
logger.logDatabase = function(operation, meta = {}) {
  this.info('Database operation', {
    operation,
    ...meta,
  });
};

/**
 * Log an external API call
 * @param {string} service - Service name (e.g., 'gemini', 'razorpay', 'twilio')
 * @param {string} operation - Operation name
 * @param {number} duration - Duration in milliseconds
 * @param {boolean} success - Whether the call succeeded
 * @param {Object} meta - Additional metadata
 */
logger.logExternalCall = function(service, operation, duration, success, meta = {}) {
  const level = success ? 'info' : 'warn';
  this[level]('External API call', {
    service,
    operation,
    duration,
    success,
    ...meta,
  });
};

/**
 * Log a cron job execution
 * @param {string} jobName - Cron job name
 * @param {number} duration - Duration in milliseconds
 * @param {boolean} success - Whether the job succeeded
 * @param {Object} meta - Additional metadata (e.g., recordsProcessed)
 */
logger.logCronJob = function(jobName, duration, success, meta = {}) {
  const level = success ? 'info' : 'error';
  this[level]('Cron job execution', {
    jobName,
    duration,
    success,
    ...meta,
  });
};

/**
 * Log a security event
 * @param {string} event - Event type (e.g., 'auth_failure', 'rate_limit', 'suspicious_activity')
 * @param {Object} meta - Event metadata (userId, ip, etc.)
 */
logger.logSecurity = function(event, meta = {}) {
  this.warn('Security event', {
    event,
    ...meta,
  });
};

/**
 * Log a performance metric
 * @param {string} metric - Metric name
 * @param {number} value - Metric value
 * @param {string} unit - Unit (e.g., 'ms', 'bytes', 'count')
 * @param {Object} meta - Additional metadata
 */
logger.logMetric = function(metric, value, unit, meta = {}) {
  this.debug('Performance metric', {
    metric,
    value,
    unit,
    ...meta,
  });
};

/**
 * Log a business event
 * @param {string} event - Event name (e.g., 'user_registered', 'booking_created', 'payment_completed')
 * @param {Object} meta - Event metadata
 */
logger.logBusinessEvent = function(event, meta = {}) {
  this.info('Business event', {
    event,
    ...meta,
  });
};

module.exports = logger;
