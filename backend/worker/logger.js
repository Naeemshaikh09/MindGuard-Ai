// Worker-specific logger — tags all logs with service: 'worker'
const winston = require('winston');

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

const jsonFormat = combine(timestamp(), errors({ stack: true }), json());

const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, stack, job }) => {
    let line = `${ts} [${level}][WORKER]: ${stack || message}`;
    if (job) line += ` job=${job}`;
    return line;
  })
);

const workerLogger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: process.env.NODE_ENV === 'production' ? jsonFormat : devFormat,
  defaultMeta: { service: 'worker' },
  transports: [
    new winston.transports.Console({
      silent: process.env.NODE_ENV === 'test',
    }),
  ],
});

if (process.env.NODE_ENV === 'production') {
  workerLogger.add(new winston.transports.File({ filename: 'logs/worker-error.log', level: 'error' }));
  workerLogger.add(new winston.transports.File({ filename: 'logs/worker.log' }));
}

module.exports = workerLogger;
