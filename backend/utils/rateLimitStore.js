/**
 * rateLimitStore.js — Redis-backed store for express-rate-limit.
 *
 * When REDIS_URL is set and Redis is reachable, returns a RedisStore so rate
 * limit counters are shared across all server instances (required for
 * horizontal scaling and multi-instance deployments).
 *
 * Falls back to the default in-memory store when Redis is not configured or
 * unavailable (single-instance dev / test environments).
 *
 * Usage:
 *   const { makeStore } = require('../utils/rateLimitStore');
 *   rateLimit({ store: makeStore('login'), windowMs, max, ... })
 *
 * The prefix argument namespaces each limiter so counters don't collide.
 */

function makeStore(prefix) {
  // Skip Redis store in test environment — in-memory is fine for tests
  if (process.env.NODE_ENV === 'test') {
    return undefined;
  }

  // Only attempt Redis store when REDIS_URL is configured
  if (!process.env.REDIS_URL) {
    return undefined;
  }

  try {
    // Lazy-require so the module loads even when rate-limit-redis is absent
    const { RedisStore } = require('rate-limit-redis');
    const redisClient = require('./redisClient');

    // Only use Redis store if the client is available and connected
    if (!redisClient.isRedisConnected || !redisClient.isRedisConnected()) {
      return undefined;
    }

    const client = redisClient.getRedisClient ? redisClient.getRedisClient() : null;
    if (!client) {
      return undefined;
    }

    return new RedisStore({
      sendCommand: (...args) => client.sendCommand(args),
      prefix: `rl:${prefix}:`,
    });
  } catch (err) {
    // rate-limit-redis not installed or Redis unavailable — fall back to in-memory
    if (process.env.NODE_ENV !== 'test') {
      console.warn(`[rateLimitStore] Falling back to in-memory store for "${prefix}": ${err.message}`);
    }
    return undefined;
  }
}

module.exports = { makeStore };
