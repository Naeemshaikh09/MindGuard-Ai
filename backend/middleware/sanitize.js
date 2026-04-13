// Input sanitization middleware
// 1. Strips XSS vectors (HTML, script tags, event handlers)
// 2. Blocks NoSQL injection operators ($where, $gt, $ne, etc.)
// 3. Blocks prototype pollution keys (__proto__, constructor, prototype)

const NOSQL_OPERATORS = new Set([
  '$where','$gt','$gte','$lt','$lte','$ne','$in','$nin',
  '$or','$and','$not','$nor','$exists','$type','$expr',
  '$regex','$text','$mod','$all','$elemMatch','$size',
  '$slice','$comment','$meta','$rand','$natural',
]);

// Keys that enable prototype pollution — block entirely
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function hasNoSQLOperator(obj) {
  if (typeof obj !== 'object' || obj === null) return false;
  if (Array.isArray(obj)) return obj.some(item => hasNoSQLOperator(item));
  for (const key of Object.keys(obj)) {
    if (NOSQL_OPERATORS.has(key) || DANGEROUS_KEYS.has(key)) return true;
    if (typeof obj[key] === 'object' && hasNoSQLOperator(obj[key])) return true;
  }
  return false;
}

function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
}

function sanitizeObject(obj) {
  if (typeof obj !== 'object' || obj === null) return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeObject);
  const result = Object.create(null); // use null prototype to prevent pollution
  for (const key of Object.keys(obj)) {
    // Block NoSQL operator keys and prototype pollution keys
    if (NOSQL_OPERATORS.has(key) || DANGEROUS_KEYS.has(key)) continue;
    result[key] = typeof obj[key] === 'string' ? sanitizeString(obj[key]) : sanitizeObject(obj[key]);
  }
  return result;
}

// Fields that should NOT be sanitized (passwords, tokens, signatures)
const SKIP_FIELDS = new Set(['password', 'token', 'newPassword', 'otp', 'razorpay_signature', 'refreshToken']);

function sanitizeMiddleware(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    // Block entire request if NoSQL operators or prototype pollution found anywhere in body
    if (hasNoSQLOperator(req.body)) {
      return res.status(400).json({ success: false, message: 'Invalid request payload' });
    }
    const sanitized = {};
    for (const key of Object.keys(req.body)) {
      // Also block prototype pollution at top level
      if (DANGEROUS_KEYS.has(key)) continue;
      sanitized[key] = SKIP_FIELDS.has(key) ? req.body[key] : sanitizeObject(req.body[key]);
    }
    req.body = sanitized;
  }

  // Also sanitize query params (for search injection)
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (typeof req.query[key] === 'string') {
        req.query[key] = sanitizeString(req.query[key]);
      }
    }
  }

  next();
}

module.exports = sanitizeMiddleware;
