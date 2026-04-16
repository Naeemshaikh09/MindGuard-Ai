/**
 * Response Caching Middleware
 * 
 * Implements intelligent caching for high-concurrency scenarios:
 * - Doctor listings (cache for 5 minutes)
 * - Assessment questions (cache for 1 hour)
 * - User dashboard data (cache for 30 seconds)
 * - Health checks (cache for 10 seconds)
 * 
 * Uses Redis when available, falls back to in-memory cache
 */

const { getRedisClient, isRedisConnected, cacheGet, cacheSet } = require('../utils/redisClient');
const logger = require('../utils/logger');

// In-memory cache fallback (for when Redis is not available)
const memoryCache = new Map();
const MEMORY_CACHE_MAX_SIZE = 1000;

/**
 * Cache configuration for different endpoints
 */
const CACHE_CONFIG = {
  // Doctor listings - changes infrequently
  'GET:/api/doctors': { ttl: 300, key: 'doctors:list' }, // 5 minutes
  'GET:/api/doctors?category=': { ttl: 300, key: 'doctors:category' }, // 5 minutes
  
  // Assessment questions - static content
  'GET:/api/assessment/questions': { ttl: 3600, key: 'assessment:questions' }, // 1 hour
  
  // Health check - very frequent, short cache
  'GET:/api/health': { ttl: 10, key: 'health:status' }, // 10 seconds
  
  // User dashboard - personalized but can be cached briefly
  'GET:/api/analytics/dashboard': { ttl: 30, key: 'dashboard' }, // 30 seconds (per user)
};

/**
 * Generate cache key for request
 */
function generateCacheKey(req, baseKey) {
  const method = req.method;
  const path = req.route?.path || req.path;
  const query = JSON.stringify(req.query);
  const userId = req.user?.id || 'anonymous';
  
  // For user-specific endpoints, include user ID
  if (baseKey.includes('dashboard')) {
    return `${baseKey}:${userId}:${query}`;
  }
  
  return `${baseKey}:${query}`;
}

/**
 * Memory cache operations (fallback)
 */
function setMemoryCache(key, value, ttl) {
  // Implement simple LRU by removing oldest entries
  if (memoryCache.size >= MEMORY_CACHE_MAX_SIZE) {
    const firstKey = memoryCache.keys().next().value;
    memoryCache.delete(firstKey);
  }
  
  const expiry = Date.now() + (ttl * 1000);
  memoryCache.set(key, { value, expiry });
}

function getMemoryCache(key) {
  const cached = memoryCache.get(key);
  if (!cached) return null;
  
  if (Date.now() > cached.expiry) {
    memoryCache.delete(key);
    return null;
  }
  
  return cached.value;
}

/**
 * Cache middleware factory
 */
function createCacheMiddleware(config) {
  return async (req, res, next) => {
    // Skip caching for non-GET requests
    if (req.method !== 'GET') {
      return next();
    }
    
    // Skip caching if disabled
    if (process.env.DISABLE_CACHING === 'true') {
      return next();
    }
    
    const cacheKey = generateCacheKey(req, config.key);
    
    try {
      // Try to get from cache
      let cachedResponse = null;
      
      if (isRedisConnected()) {
        cachedResponse = await cacheGet(cacheKey);
      } else {
        cachedResponse = getMemoryCache(cacheKey);
      }
      
      if (cachedResponse) {
        // Cache hit - return cached response
        res.set('X-Cache', 'HIT');
        res.set('X-Cache-Key', cacheKey);
        return res.json(cachedResponse);
      }
      
      // Cache miss - continue to route handler
      res.set('X-Cache', 'MISS');
      
      // Override res.json to cache the response
      const originalJson = res.json;
      res.json = function(data) {
        // Only cache successful responses
        if (res.statusCode === 200) {
          // Cache the response
          if (isRedisConnected()) {
            cacheSet(cacheKey, data, config.ttl).catch(err => 
              logger.warn(`Failed to cache response: ${err.message}`)
            );
          } else {
            setMemoryCache(cacheKey, data, config.ttl);
          }
        }
        
        // Call original json method
        return originalJson.call(this, data);
      };
      
      next();
      
    } catch (error) {
      logger.warn(`Cache middleware error: ${error.message}`);
      // Continue without caching on error
      next();
    }
  };
}

/**
 * Auto-cache middleware - automatically applies caching based on route
 */
function autoCache(req, res, next) {
  const method = req.method;
  const path = req.route?.path || req.path;
  const routeKey = `${method}:${path}`;
  
  // Check if this route has caching configured
  const config = CACHE_CONFIG[routeKey] || CACHE_CONFIG[`${method}:${path.split('?')[0]}`];
  
  if (config) {
    return createCacheMiddleware(config)(req, res, next);
  }
  
  // No caching configured for this route
  next();
}

/**
 * Cache invalidation helpers
 */
async function invalidateCache(pattern) {
  if (!isRedisConnected()) {
    // Clear memory cache entries matching pattern
    for (const key of memoryCache.keys()) {
      if (key.includes(pattern)) {
        memoryCache.delete(key);
      }
    }
    return;
  }
  
  try {
    const redisClient = getRedisClient();
    const keys = await redisClient.keys(`*${pattern}*`);
    if (keys.length > 0) {
      await redisClient.del(...keys);
      logger.info(`Invalidated ${keys.length} cache entries for pattern: ${pattern}`);
    }
  } catch (error) {
    logger.warn(`Cache invalidation failed: ${error.message}`);
  }
}

/**
 * Cache statistics
 */
function getCacheStats() {
  return {
    memoryCache: {
      size: memoryCache.size,
      maxSize: MEMORY_CACHE_MAX_SIZE,
    },
    redis: {
      connected: isRedisConnected(),
    },
    config: Object.keys(CACHE_CONFIG),
  };
}

module.exports = {
  createCacheMiddleware,
  autoCache,
  invalidateCache,
  getCacheStats,
  CACHE_CONFIG,
};