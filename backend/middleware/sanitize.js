// Input sanitization middleware
// 1. Strips XSS vectors (HTML, script tags, event handlers)
// 2. Blocks NoSQL injection operators ($where, $gt, $ne, etc.)

const NOSQL_OPERATORS = new Set([
  '$where','$gt','$gte','$lt','$lte','$ne','$in','$nin',
  '$or','$and','$not','$nor','$exists','$type','$expr',
  '$regex','$text','$mod','$all','$elemMatch','$size',
  '$slice','$comment','$meta','$rand','$natural',
]);

function hasNoSQLOperator(obj) {
  if (typeof obj !== 'object' || obj === null) return false;
  for (const key of Object.keys(obj)) {
    if (NOSQL_OPERATORS.has(key)) return true;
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
  const result = {};
  for (const key of Object.keys(obj)) {
    // Block NoSQL operator keys entirely
    if (NOSQL_OPERATORS.has(key)) continue;
    result[key] = typeof obj[key] === 'string' ? sanitizeString(obj[key]) : sanitizeObject(obj[key]);
  }
  return result;
}

// Fields that should NOT be sanitized (passwords, tokens, signatures)
const SKIP_FIELDS = new Set(['password', 'token', 'newPassword', 'otp', 'razorpay_signature', 'refreshToken']);

function sanitizeMiddleware(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    // Block entire request if NoSQL operators found in top-level body
    if (hasNoSQLOperator(req.body)) {
      return res.status(400).json({ success: false, message: 'Invalid request payload' });
    }
    const sanitized = {};
    for (const key of Object.keys(req.body)) {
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
