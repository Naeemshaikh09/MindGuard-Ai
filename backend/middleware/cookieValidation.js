// Cookie Validation and Security Middleware
const logger = require('../utils/logger');

// Validate cookie integrity and detect tampering
function validateCookieIntegrity(req, res, next) {
  try {
    const cookies = req.cookies || {};
    
    // Check for suspicious cookie patterns
    const suspiciousPatterns = [
      /javascript:/i,
      /<script/i,
      /document\./i,
      /eval\(/i,
      /alert\(/i,
      /onload=/i,
      /onerror=/i
    ];
    
    for (const [name, value] of Object.entries(cookies)) {
      if (typeof value === 'string') {
        // Check for XSS attempts in cookies
        for (const pattern of suspiciousPatterns) {
          if (pattern.test(value)) {
            logger.warn(`Suspicious cookie content detected: ${name} from IP ${req.ip}`);
            
            // Clear the suspicious cookie
            res.clearCookie(name, {
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'strict',
              path: '/'
            });
            
            return res.status(400).json({
              success: false,
              message: 'Invalid cookie content detected'
            });
          }
        }
        
        // Check cookie size (prevent cookie bombing)
        if (value.length > 4096) {
          logger.warn(`Oversized cookie detected: ${name} (${value.length} bytes) from IP ${req.ip}`);
          res.clearCookie(name);
          return res.status(400).json({
            success: false,
            message: 'Cookie size limit exceeded'
          });
        }
      }
    }
    
    // Check total cookie header size
    const cookieHeader = req.headers.cookie || '';
    if (cookieHeader.length > 8192) {
      logger.warn(`Oversized cookie header (${cookieHeader.length} bytes) from IP ${req.ip}`);
      return res.status(400).json({
        success: false,
        message: 'Cookie header too large'
      });
    }
    
    next();
  } catch (error) {
    logger.error('Cookie validation error:', error.message);
    next();
  }
}

// Detect cookie manipulation attempts
function detectCookieManipulation(req, res, next) {
  try {
    const authCookie = req.cookies?.mg_token;
    const refreshCookie = req.cookies?.mg_refresh;
    
    if (authCookie || refreshCookie) {
      // Basic JWT structure validation (without verification)
      const validateJWTStructure = (token) => {
        if (!token || typeof token !== 'string') return false;
        const parts = token.split('.');
        return parts.length === 3 && parts.every(part => part.length > 0);
      };
      
      if (authCookie && !validateJWTStructure(authCookie)) {
        logger.warn(`Malformed auth token cookie from IP ${req.ip}`);
        res.clearCookie('mg_token', {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          path: '/'
        });
      }
      
      if (refreshCookie && !validateJWTStructure(refreshCookie)) {
        logger.warn(`Malformed refresh token cookie from IP ${req.ip}`);
        res.clearCookie('mg_refresh', {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          path: '/'
        });
      }
    }
    
    next();
  } catch (error) {
    logger.error('Cookie manipulation detection error:', error.message);
    next();
  }
}

// Rate limit cookie-based requests to prevent abuse
const cookieRateLimiter = {};
function rateLimitCookieRequests(req, res, next) {
  // Skip rate limiting in test environment
  if (process.env.NODE_ENV === 'test') {
    return next();
  }
  
  try {
    const ip = req.ip;
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 minute
    const maxRequests = 100; // Max requests per minute per IP
    
    if (!cookieRateLimiter[ip]) {
      cookieRateLimiter[ip] = { count: 1, windowStart: now };
    } else {
      const timeWindow = cookieRateLimiter[ip];
      
      if (now - timeWindow.windowStart > windowMs) {
        // Reset window
        timeWindow.count = 1;
        timeWindow.windowStart = now;
      } else {
        timeWindow.count++;
        
        if (timeWindow.count > maxRequests) {
          logger.warn(`Cookie request rate limit exceeded for IP ${ip}`);
          return res.status(429).json({
            success: false,
            message: 'Too many requests'
          });
        }
      }
    }
    
    next();
  } catch (error) {
    logger.error('Cookie rate limiting error:', error.message);
    next();
  }
}

// Cleanup rate limiter memory periodically
setInterval(() => {
  const now = Date.now();
  const windowMs = 60 * 1000;
  
  for (const [ip, data] of Object.entries(cookieRateLimiter)) {
    if (now - data.windowStart > windowMs * 2) {
      delete cookieRateLimiter[ip];
    }
  }
}, 5 * 60 * 1000); // Cleanup every 5 minutes

module.exports = {
  validateCookieIntegrity,
  detectCookieManipulation,
  rateLimitCookieRequests
};