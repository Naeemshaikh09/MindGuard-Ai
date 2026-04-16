/**
 * Metrics and Monitoring Routes
 * 
 * Provides real-time performance metrics for monitoring and alerting
 */

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { isRedisConnected, getRedisClient } = require('../utils/redisClient');
const { getCacheStats } = require('../middleware/caching');

// In-memory metrics storage
let requestMetrics = {
  total: 0,
  success: 0,
  errors: 0,
  lastMinute: [],
  responseTimesMs: []
};

// Middleware to track request metrics
const trackRequest = (req, res, next) => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const timestamp = Date.now();
    
    requestMetrics.total++;
    if (res.statusCode < 400) {
      requestMetrics.success++;
    } else {
      requestMetrics.errors++;
    }
    
    // Track last minute of requests
    requestMetrics.lastMinute.push({ timestamp, duration, status: res.statusCode });
    requestMetrics.lastMinute = requestMetrics.lastMinute.filter(
      r => r.timestamp > Date.now() - 60000
    );
    
    // Track response times (keep last 1000)
    requestMetrics.responseTimesMs.push(duration);
    if (requestMetrics.responseTimesMs.length > 1000) {
      requestMetrics.responseTimesMs.shift();
    }
  });
  
  next();
};

// Calculate percentile
function percentile(arr, p) {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const index = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

/**
 * GET /api/metrics
 * Returns comprehensive system metrics
 */
router.get('/', async (req, res) => {
  try {
    // System metrics
    const memUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    
    // Database metrics
    const dbState = mongoose.connection.readyState;
    const dbStates = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
    
    let dbConnections = 0;
    try {
      dbConnections = mongoose.connection.client?.topology?.s?.pool?.totalConnectionCount || 0;
    } catch (err) {
      // Ignore if not available
    }
    
    // Redis metrics
    let redisInfo = { connected: false };
    if (isRedisConnected()) {
      try {
        const redisClient = getRedisClient();
        const info = await redisClient.info('stats');
        redisInfo = {
          connected: true,
          info: info
        };
      } catch (err) {
        redisInfo = { connected: false, error: err.message };
      }
    }
    
    // Cache metrics
    const cacheStats = getCacheStats();
    
    // Request metrics
    const requestsLastMinute = requestMetrics.lastMinute.length;
    const requestRate = requestsLastMinute / 60; // req/s
    const errorRate = requestMetrics.total > 0 
      ? (requestMetrics.errors / requestMetrics.total) 
      : 0;
    
    // Response time metrics
    const responseTimes = requestMetrics.responseTimesMs;
    const avgResponseTime = responseTimes.length > 0
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
      : 0;
    
    const metrics = {
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      
      // System
      system: {
        memory: {
          rss: Math.round(memUsage.rss / 1024 / 1024), // MB
          heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
          heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
          external: Math.round(memUsage.external / 1024 / 1024),
          heapUsedPercent: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100)
        },
        cpu: {
          user: Math.round(cpuUsage.user / 1000), // ms
          system: Math.round(cpuUsage.system / 1000)
        },
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch
      },
      
      // Database
      database: {
        state: dbStates[dbState] || 'unknown',
        stateCode: dbState,
        connections: dbConnections,
        maxPoolSize: 50,
        connectionUtilization: Math.round((dbConnections / 50) * 100)
      },
      
      // Redis
      redis: redisInfo,
      
      // Cache
      cache: cacheStats,
      
      // Requests
      requests: {
        total: requestMetrics.total,
        success: requestMetrics.success,
        errors: requestMetrics.errors,
        lastMinute: requestsLastMinute,
        requestRate: Math.round(requestRate * 100) / 100,
        errorRate: Math.round(errorRate * 10000) / 100, // percentage
        
        // Response times
        avgResponseTime: Math.round(avgResponseTime),
        p50: Math.round(percentile(responseTimes, 50)),
        p95: Math.round(percentile(responseTimes, 95)),
        p99: Math.round(percentile(responseTimes, 99))
      },
      
      // Health status
      health: {
        status: dbState === 1 ? 'healthy' : 'degraded',
        checks: {
          database: dbState === 1,
          redis: isRedisConnected(),
          memory: memUsage.heapUsed / memUsage.heapTotal < 0.9,
          errorRate: errorRate < 0.05
        }
      }
    };
    
    // Check metrics and send alerts if needed
    if (process.env.NODE_ENV === 'production') {
      const { checkMetricsAndAlert } = require('../utils/alerting');
      checkMetricsAndAlert(metrics).catch(err => 
        console.error('Alert check failed:', err.message)
      );
    }
    
    res.json(metrics);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve metrics',
      error: error.message
    });
  }
});

/**
 * GET /api/metrics/reset
 * Reset request metrics (admin only)
 */
router.post('/reset', (req, res) => {
  requestMetrics = {
    total: 0,
    success: 0,
    errors: 0,
    lastMinute: [],
    responseTimesMs: []
  };
  
  res.json({
    success: true,
    message: 'Metrics reset successfully'
  });
});

module.exports = { router, trackRequest };
