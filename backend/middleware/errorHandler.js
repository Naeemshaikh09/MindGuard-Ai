const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  logger.error(`${req.method} ${req.path} — ${err.message}`, {
    traceId: req.traceId,
    userId: req.user?._id?.toString(),
  });

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err.code === 11000) {
    statusCode = 400;
    message = 'This display name is already taken. Please choose another.';
  }

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  }

  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired. Please login again.';
  }

  // Never expose stack traces or internal error messages in production
  // Sanitize 500 errors — don't leak DB schema, file paths, or internal state
  if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'An internal error occurred. Please try again or contact support.';
  }

  res.status(statusCode).json({
    success: false,
    message,
    // v2 arch: include traceId in error responses for support debugging
    ...(req.traceId && { traceId: req.traceId }),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
