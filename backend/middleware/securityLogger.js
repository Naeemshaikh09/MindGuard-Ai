// Security event logger — covers Section 35 (Logging & alerting) of security PDF
// Logs: auth failures, rate limit hits, suspicious patterns, admin actions
// Field masking: email and phone are masked before logging to prevent PII leakage
const logger = require('../utils/logger');

// ─── PII masking helpers ──────────────────────────────────────────────────────

/**
 * Mask an email address: keep first 2 chars + domain TLD.
 * e.g. "john.doe@gmail.com" → "jo***@***.com"
 */
function maskEmail(email) {
  if (!email || typeof email !== 'string') return '[no-email]';
  const [local, domain] = email.split('@');
  if (!domain) return `${local.slice(0, 2)}***`;
  const domainParts = domain.split('.');
  const tld = domainParts.pop();
  return `${local.slice(0, 2)}***@***.${tld}`;
}

/**
 * Mask a phone number: keep last 4 digits only.
 * e.g. "+919876543210" → "***3210"
 */
function maskPhone(phone) {
  if (!phone || typeof phone !== 'string') return '[no-phone]';
  const digits = phone.replace(/\D/g, '');
  return `***${digits.slice(-4)}`;
}

/**
 * Safely extract and mask PII from a request body for logging.
 * Returns a sanitized string — never logs raw email/phone/password.
 */
function safeBodySummary(body) {
  if (!body || typeof body !== 'object') return '';
  const parts = [];
  if (body.email) parts.push(`email=${maskEmail(body.email)}`);
  if (body.phone) parts.push(`phone=${maskPhone(body.phone)}`);
  if (body.displayName) parts.push(`user=${String(body.displayName).slice(0, 20)}`);
  // Never log: password, token, otp, refreshToken, credential, secret
  return parts.join(' ');
}

// ─── Exported logging functions ───────────────────────────────────────────────

// Log failed auth attempts — masks PII from body
function logAuthFailure(req, reason) {
  const pii = safeBodySummary(req.body);
  logger.warn(`AUTH_FAIL ip=${req.ip} path=${req.path} reason=${reason}${pii ? ' ' + pii : ''} ua="${(req.headers['user-agent'] || '').slice(0, 80)}"`);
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
      userAgent: (req.headers['user-agent'] || '').slice(0, 200),
      metadata: { adminName: req.user?.displayName },
    }).catch(() => {});
  } catch { /* non-blocking */ }
}

// Log suspicious request patterns — masks PII
function logSuspicious(req, reason) {
  const pii = safeBodySummary(req.body);
  logger.warn(`SUSPICIOUS ip=${req.ip} path=${req.path} reason=${reason}${pii ? ' ' + pii : ''} body_keys=${Object.keys(req.body || {}).join(',')}`);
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

module.exports = { logAuthFailure, logAdminAction, logSuspicious, responseLogger, maskEmail, maskPhone };
