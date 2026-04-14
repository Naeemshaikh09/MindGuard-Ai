// Session Security Middleware
const crypto = require('crypto');
const redis = require('../utils/redisClient');
const logger = require('../utils/logger');

const SESSION_FINGERPRINT_TTL = 24 * 60 * 60; // 24 hours

// Generate browser fingerprint for session binding
function generateFingerprint(req) {
  const components = [
    req.headers['user-agent'] || '',
    req.headers['accept-language'] || '',
    req.headers['accept-encoding'] || '',
    req.ip || '',
    // Don't include Accept header as it can vary
  ];
  
  return crypto
    .createHash('sha256')
    .update(components.join('|'))
    .digest('hex')
    .substring(0, 32);
}

// Middleware to bind session to browser fingerprint
async function bindSessionFingerprint(req, res, next) {
  try {
    if (!req.user) return next();
    
    const fingerprint = generateFingerprint(req);
    const key = `session_fp:${req.user._id}`;
    
    // Check if fingerprint exists
    const storedFingerprint = await redis.get(key);
    
    if (!storedFingerprint) {
      // First login - store fingerprint
      await redis.set(key, fingerprint, 'EX', SESSION_FINGERPRINT_TTL);
      logger.info(`Session fingerprint created for user ${req.user._id}`);
    } else if (storedFingerprint !== fingerprint) {
      // Fingerprint mismatch - possible session hijacking
      logger.warn(`Session fingerprint mismatch for user ${req.user._id} from IP ${req.ip}`);
      
      // Log security event
      const AuditLog = require('../models/AuditLog');
      AuditLog.create({
        userId: req.user._id,
        action: 'SESSION_FINGERPRINT_MISMATCH',
        resource: 'auth',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']?.slice(0, 200),
        metadata: { 
          expected: storedFingerprint, 
          received: fingerprint 
        }
      }).catch(() => {});
      
      return res.status(401).json({
        success: false,
        message: 'Session security validation failed. Please log in again.'
      });
    }
    
    next();
  } catch (error) {
    logger.error('Session fingerprint validation error:', error.message);
    next(); // Don't block request on Redis errors
  }
}

// Clear session fingerprint on logout
async function clearSessionFingerprint(userId) {
  try {
    await redis.del(`session_fp:${userId}`);
  } catch (error) {
    logger.error('Failed to clear session fingerprint:', error.message);
  }
}

// Detect concurrent sessions (optional - for high-security scenarios)
async function detectConcurrentSessions(req, res, next) {
  try {
    if (!req.user) return next();
    
    const sessionKey = `active_sessions:${req.user._id}`;
    const currentSession = req.headers['x-session-id'] || 'default';
    
    // Track active sessions
    await redis.sadd(sessionKey, currentSession);
    await redis.expire(sessionKey, SESSION_FINGERPRINT_TTL);
    
    // Get session count
    const sessionCount = await redis.scard(sessionKey);
    
    // Log if too many concurrent sessions
    if (sessionCount > 5) {
      logger.warn(`High concurrent session count (${sessionCount}) for user ${req.user._id}`);
      
      const AuditLog = require('../models/AuditLog');
      AuditLog.create({
        userId: req.user._id,
        action: 'HIGH_CONCURRENT_SESSIONS',
        resource: 'auth',
        ipAddress: req.ip,
        metadata: { sessionCount }
      }).catch(() => {});
    }
    
    next();
  } catch (error) {
    logger.error('Concurrent session detection error:', error.message);
    next();
  }
}

module.exports = {
  bindSessionFingerprint,
  clearSessionFingerprint,
  detectConcurrentSessions,
  generateFingerprint
};