/**
 * rateLimitStore.js — Redis-backed store for express-rate-limit.
 *
 * When REDIS_URL is set, returns a RedisStore so rate limit counters are
 * shared across all server instances (required for horizontal scaling).
 * Falls back to the default in-memory store when Redis is not configured
 * (single-instance dev / test environments).
 *
 * Usage:
 *   const { makeStore } = require('../utils/rateLimitStore');
 *   rateLimit({ store: makeStore('login'), windowMs, max, ... })
 *
 * The prefix argument namespaces each limiter so counters don't collide.
 */

function makeStore(prefix) {
  if (!process.env.REDIS_URL) {
    // No Redis — use default in-memory store (express-rate-limit built-in)
    return undefined;
  }

  const { RedisStore } = require('rate-limit-redis');
  const redis = require('./redisClient');

  return new RedisStore({
    // sendCommand bridges ioredis to the interface rate-limit-redis expects
    sendCommand: (...args) => redis.call(...args),
    prefix: `rl:${prefix}:`,
  });
}

module.exports = { makeStore };
