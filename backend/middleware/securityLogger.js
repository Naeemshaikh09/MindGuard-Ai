// Security event logger — covers Section 35 (Logging & alerting) of security PDF
// Logs: auth failures, rate limit hits, suspicious patterns, admin actions
const logger = require('../utils/logger');

// Log failed auth attempts
function logAuthFailure(req, reason) {
  logger.warn(`AUTH_FAIL ip=${req.ip} path=${req.path} reason=${reason} ua="${req.headers['user-agent']?.slice(0, 80)}"`);
}

// Log successful admin actions for audit trail — v2 arch: writes to AuditLog with IP + user-agent
function logAdminAction(req, action, target = '') {
  logger.info(`ADMIN_ACTION user=${req.user?.displayName} action=${action} target=${target} ip=${req.ip}`);
  // Write to AuditLog (non-blocking)
  try {
    const AuditLog = require('../models/AuditLog');
    AuditLog.create({
      userId: req.user?._id,
      action: `admin.${action}`,
      resource: 'admin',
      resourceId: target,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      metadata: { adminName: req.user?.displayName },
    }).catch(() => {});
  } catch { /* non-blocking */ }
}

// Log suspicious request patterns
function logSuspicious(req, reason) {
  logger.warn(`SUSPICIOUS ip=${req.ip} path=${req.path} reason=${reason} body_keys=${Object.keys(req.body || {}).join(',')}`);
}

// Middleware: log all 4xx/5xx responses for monitoring
function responseLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    if (res.statusCode >= 400) {
      logger.warn(`${res.statusCode} ${req.method} ${req.path} ${ms}ms ip=${req.ip}`);
    }
  });
  next();
}

module.exports = { logAuthFailure, logAdminAction, logSuspicious, responseLogger };
