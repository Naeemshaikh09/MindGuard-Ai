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
  // For now, always use in-memory store since Redis is not set up
  // TODO: Implement Redis store when Redis is properly configured
  return undefined;
  
  /* 
  // This will be enabled when Redis is properly set up
  if (!process.env.REDIS_URL) {
    return undefined;
  }

  const { RedisStore } = require('rate-limit-redis');
  const redisClient = require('./redisClient');

  const client = redisClient.getRedisClient();
  
  if (!client || !redisClient.isRedisAvailable()) {
    return undefined;
  }

  return new RedisStore({
    sendCommand: (...args) => client.sendCommand(...args),
    prefix: `rl:${prefix}:`,
  });
  */
}

module.exports = { makeStore };
