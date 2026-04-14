// CSRF Protection Middleware
const crypto = require('crypto');
const redis = require('../utils/redisClient');
const logger = require('../utils/logger');

const CSRF_TOKEN_TTL = 60 * 60; // 1 hour
const CSRF_HEADER = 'x-csrf-token';
const CSRF_COOKIE = 'csrf_token';

// Generate cryptographically secure CSRF token
function generateCSRFToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Middleware to generate and set CSRF token
async function setCSRFToken(req, res, next) {
  try {
    if (!req.user) return next();
    
    const token = generateCSRFToken();
    const key = `csrf:${req.user._id}`;
    
    // Store token in Redis with TTL
    await redis.set(key, token, 'EX', CSRF_TOKEN_TTL);
    
    // Set CSRF token in cookie (not HttpOnly - frontend needs to read it)
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie(CSRF_COOKIE, token, {
      httpOnly: false,
      secure: isProd,
      sameSite: 'strict',
      maxAge: CSRF_TOKEN_TTL * 1000,
      path: '/'
    });
    
    next();
  } catch (error) {
    logger.error('CSRF token generation failed:', error.message);
    next();
  }
}

// Middleware to validate CSRF token on state-changing requests
async function validateCSRFToken(req, res, next) {
  try {
    // Skip CSRF validation for safe methods
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      return next();
    }
    
    // Skip if no user (will be caught by auth middleware)
    if (!req.user) return next();
    
    const tokenFromHeader = req.headers[CSRF_HEADER];
    const tokenFromCookie = req.cookies[CSRF_COOKIE];
    
    if (!tokenFromHeader) {
      return res.status(403).json({
        success: false,
        message: 'CSRF token required in X-CSRF-Token header'
      });
    }
    
    // Validate token against Redis store
    const key = `csrf:${req.user._id}`;
    const storedToken = await redis.get(key);
    
    if (!storedToken || tokenFromHeader !== storedToken) {
      logger.warn(`CSRF validation failed for user ${req.user._id} from IP ${req.ip}`);
      return res.status(403).json({
        success: false,
        message: 'Invalid CSRF token'
      });
    }
    
    next();
  } catch (error) {
    logger.error('CSRF validation error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'CSRF validation failed'
    });
  }
}

// Clear CSRF token on logout
async function clearCSRFToken(req, res, next) {
  try {
    if (req.user) {
      await redis.del(`csrf:${req.user._id}`);
    }
    res.clearCookie(CSRF_COOKIE, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/'
    });
    next();
  } catch (error) {
    logger.error('CSRF token cleanup failed:', error.message);
    next();
  }
}

module.exports = {
  setCSRFToken,
  validateCSRFToken,
  clearCSRFToken,
  CSRF_HEADER,
  CSRF_COOKIE
};