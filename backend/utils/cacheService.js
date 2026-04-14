/**
 * Redis Caching Service
 * 
 * Provides a unified caching layer for frequently accessed data.
 * Reduces database load and improves response times.
 * 
 * Part of: Performance Optimization (performance-blueprint.md)
 */

const redis = require('./redisClient');
const logger = require('./logger');

/**
 * Cache TTL configurations (in seconds)
 */
const TTL = {
  USER_PROFILE: 15 * 60,        // 15 minutes
  DOCTOR_PROFILE: 30 * 60,      // 30 minutes
  DOCTOR_LIST: 5 * 60,          // 5 minutes
  SUBSCRIPTION_STATUS: 10 * 60, // 10 minutes
  CHAT_HISTORY: 30 * 60,        // 30 minutes
  DASHBOARD_DATA: 5 * 60,       // 5 minutes
  ASSESSMENT_RESULTS: 60 * 60,  // 1 hour
  NOTIFICATION_COUNT: 2 * 60,   // 2 minutes
};

/**
 * Get data from cache
 * @param {string} key - Cache key
 * @returns {Promise<any|null>} Cached data or null if not found
 */
async function get(key) {
  try {
    const data = await redis.get(key);
    if (!data) return null;
    
    logger.logMetric('cache_hit', 1, 'count', { key });
    return JSON.parse(data);
  } catch (err) {
    logger.warn('Cache get error:', { key, error: err.message });
    return null;
  }
}

/**
 * Set data in cache
 * @param {string} key - Cache key
 * @param {any} value - Data to cache
 * @param {number} ttl - Time to live in seconds (optional, uses default if not provided)
 * @returns {Promise<boolean>} Success status
 */
async function set(key, value, ttl = 300) {
  try {
    const serialized = JSON.stringify(value);
    await redis.set(key, serialized, 'EX', ttl);
    logger.logMetric('cache_set', 1, 'count', { key, ttl });
    return true;
  } catch (err) {
    logger.warn('Cache set error:', { key, error: err.message });
    return false;
  }
}

/**
 * Delete data from cache
 * @param {string} key - Cache key
 * @returns {Promise<boolean>} Success status
 */
async function del(key) {
  try {
    await redis.del(key);
    logger.logMetric('cache_delete', 1, 'count', { key });
    return true;
  } catch (err) {
    logger.warn('Cache delete error:', { key, error: err.message });
    return false;
  }
}

/**
 * Delete multiple keys matching a pattern
 * @param {string} pattern - Key pattern (e.g., 'user:*')
 * @returns {Promise<number>} Number of keys deleted
 */
async function delPattern(pattern) {
  try {
    const keys = await redis.keys(pattern);
    if (keys.length === 0) return 0;
    
    await redis.del(...keys);
    logger.logMetric('cache_delete_pattern', keys.length, 'count', { pattern });
    return keys.length;
  } catch (err) {
    logger.warn('Cache delete pattern error:', { pattern, error: err.message });
    return 0;
  }
}

/**
 * Get or set pattern - fetch from cache or compute and cache
 * @param {string} key - Cache key
 * @param {Function} fetchFn - Function to fetch data if not in cache
 * @param {number} ttl - Time to live in seconds
 * @returns {Promise<any>} Data from cache or freshly fetched
 */
async function getOrSet(key, fetchFn, ttl = 300) {
  try {
    // Try cache first
    const cached = await get(key);
    if (cached !== null) {
      return cached;
    }
    
    // Cache miss - fetch data
    logger.logMetric('cache_miss', 1, 'count', { key });
    const data = await fetchFn();
    
    // Cache the result
    if (data !== null && data !== undefined) {
      await set(key, data, ttl);
    }
    
    return data;
  } catch (err) {
    logger.error('Cache getOrSet error:', { key, error: err.message });
    // On error, try to fetch directly without caching
    try {
      return await fetchFn();
    } catch (fetchErr) {
      throw fetchErr;
    }
  }
}

/**
 * Invalidate user-related caches
 * @param {string} userId - User ID
 */
async function invalidateUser(userId) {
  await Promise.all([
    del(`user:${userId}`),
    del(`dashboard:${userId}`),
    del(`subscription:${userId}`),
    del(`notifications:count:${userId}`),
  ]);
}

/**
 * Invalidate doctor-related caches
 * @param {string} doctorId - Doctor ID
 */
async function invalidateDoctor(doctorId) {
  await Promise.all([
    del(`doctor:${doctorId}`),
    delPattern('doctors:list:*'), // Invalidate all doctor list caches
  ]);
}

/**
 * Invalidate chat-related caches
 * @param {string} userId - User ID
 * @param {string} sessionId - Session ID (optional)
 */
async function invalidateChat(userId, sessionId = null) {
  if (sessionId) {
    await del(`chat:history:${userId}:${sessionId}`);
  } else {
    await delPattern(`chat:history:${userId}:*`);
  }
}

/**
 * Get cache statistics
 * @returns {Promise<Object>} Cache statistics
 */
async function getStats() {
  try {
    const info = await redis.info('stats');
    const lines = info.split('\r\n');
    const stats = {};
    
    for (const line of lines) {
      if (line.includes(':')) {
        const [key, value] = line.split(':');
        stats[key] = value;
      }
    }
    
    return {
      hits: parseInt(stats.keyspace_hits || 0),
      misses: parseInt(stats.keyspace_misses || 0),
      hitRate: stats.keyspace_hits && stats.keyspace_misses
        ? (parseInt(stats.keyspace_hits) / (parseInt(stats.keyspace_hits) + parseInt(stats.keyspace_misses)) * 100).toFixed(2) + '%'
        : 'N/A',
    };
  } catch (err) {
    logger.warn('Cache stats error:', err.message);
    return { hits: 0, misses: 0, hitRate: 'N/A' };
  }
}

/**
 * Warm up cache with frequently accessed data
 * Called on server startup
 */
async function warmup() {
  try {
    logger.info('Cache warmup started');
    
    // Warmup logic can be added here
    // For example: pre-cache top doctors, popular programs, etc.
    
    logger.info('Cache warmup completed');
  } catch (err) {
    logger.warn('Cache warmup error:', err.message);
  }
}

module.exports = {
  get,
  set,
  del,
  delPattern,
  getOrSet,
  invalidateUser,
  invalidateDoctor,
  invalidateChat,
  getStats,
  warmup,
  TTL,
};
