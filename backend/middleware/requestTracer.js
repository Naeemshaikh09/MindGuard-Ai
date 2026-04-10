/**
 * Request Tracing Middleware — v2 Architecture
 * Assigns X-Request-ID to every request for end-to-end tracing.
 * Nginx generates this header in production; we generate it here as fallback.
 */
const crypto = require('crypto');
const logger = require('../utils/logger');

const requestTracer = (req, res, next) => {
  // Use Nginx-generated ID if present, otherwise generate one
  const traceId = req.headers['x-request-id'] || crypto.randomUUID();
  req.traceId = traceId;

  // Propagate to response headers so frontend can read it for error reporting
  res.setHeader('X-Request-ID', traceId);

  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';

    // Skip health checks from logs to reduce noise
    if (req.path === '/api/health') return;

    logger[level](`${req.method} ${req.path}`, {
      traceId,
      status: res.statusCode,
      duration,
      ip: req.ip,
      userId: req.user?._id?.toString(),
    });
  });

  next();
};

module.exports = { requestTracer };
