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

module.exports = logger;
