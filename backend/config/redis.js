const Redis = require('ioredis');

let redis;

try {
  // Redis configuration
  const redisConfig = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB) || 0,
    retryDelayOnFailover: 100,
    maxRetriesPerRequest: 3,
    lazyConnect: true,
    keepAlive: 30000,
    connectTimeout: 10000,
    commandTimeout: 5000,
  };

  // Create Redis instance
  redis = new Redis(redisConfig);

  redis.on('connect', () => {
    console.log('✅ Redis connected successfully');
  });

  redis.on('error', (err) => {
    console.warn('⚠️ Redis connection error:', err.message);
    // Don't crash the app if Redis fails
  });

  redis.on('close', () => {
    console.log('🔌 Redis connection closed');
  });

  redis.on('reconnecting', () => {
    console.log('🔄 Redis reconnecting...');
  });

} catch (error) {
  console.warn('⚠️ Redis initialization failed:', error.message);
  
  // Create a mock Redis client that fails gracefully
  redis = {
    get: async () => null,
    set: async () => 'OK',
    setex: async () => 'OK',
    incr: async () => 1,
    del: async () => 1,
    exists: async () => 0,
    expire: async () => 1,
    rename: async () => 'OK',
    disconnect: async () => {},
    on: () => {},
    status: 'disconnected'
  };
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  if (redis && typeof redis.disconnect === 'function') {
    await redis.disconnect();
  }
});

process.on('SIGINT', async () => {
  if (redis && typeof redis.disconnect === 'function') {
    await redis.disconnect();
  }
});

module.exports = redis;