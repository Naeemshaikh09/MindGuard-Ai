require('dotenv').config(); // MUST be first

// Validate environment before anything else
const { validateEnv } = require('./utils/validateEnv');
validateEnv();

// ─── HIGH CONCURRENCY OPTIMIZATIONS ─────────────────────────────────────────
// Optimize Node.js for high-concurrency scenarios
process.env.UV_THREADPOOL_SIZE = process.env.UV_THREADPOOL_SIZE || '128'; // Increase thread pool
process.setMaxListeners(0); // Remove EventEmitter listener limit

// ─── HTTPS redirect — production only ────────────────────────────────────────
// Must be applied before any route handlers. Handles reverse-proxy forwarding.
// Note: Railway/Render/Heroku set X-Forwarded-Proto; trust proxy must be enabled.


const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('./config/db');
const { initRedis, closeRedis } = require('./utils/redisClient');
const { initSocket } = require('./utils/socketHandler');
const { ensureIndexes } = require('./utils/ensureIndexes');
// NOTE: Background jobs are handled by the separate worker process (worker/index.js).
// Do NOT import or start cronJobs here.
const logger = require('./utils/logger');

const { requestTracer } = require('./middleware/requestTracer');

// Start server initialization
(async () => {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await connectDB();
    console.log('✅ MongoDB connected successfully');
    
    console.log('🔄 Initializing Redis...');
    initRedis(); // Initialize Redis connection (optional in dev, required in production)
    console.log('✅ Redis initialized');
    
    startServer();
  } catch (error) {
    logger.error('❌ Server initialization failed:', error.message);
    console.error('❌ Server initialization failed:', error.message);
    process.exit(1);
  }
})();

function startServer() {
const app = express();
const server = require('http').createServer(app);

// Trust reverse proxy (Railway, Render, Heroku, Nginx) — required for req.secure and req.ip
app.set('trust proxy', 1);

// HTTPS redirect — production only
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (!req.secure && req.headers['x-forwarded-proto'] !== 'https') {
      return res.redirect(301, `https://${req.get('host')}${req.url}`);
    }
    next();
  });
}

// Request timeout — 30s to prevent slowloris / hung connections
server.setTimeout(30000);

// Initialize Socket.io
initSocket(server);

// WAF — first line of defense (DDoS, path traversal, scanner detection)
app.use(require('./middleware/waf'));

// Cookie security validation
const { validateCookieIntegrity, detectCookieManipulation, rateLimitCookieRequests } = require('./middleware/cookieValidation');
app.use(rateLimitCookieRequests);
app.use(validateCookieIntegrity);
app.use(detectCookieManipulation);

// Request tracing — assigns X-Request-ID to every request
app.use(requestTracer);

// Metrics tracking — monitor request performance
const { trackRequest } = require('./routes/metricsRoutes');
app.use(trackRequest);

// Security + middleware — hardened helmet with CSP
app.use(helmet({
  // Clickjacking protection (Section 12 of PDF)
  frameguard: { action: 'deny' },
  // XSS protection header
  xssFilter: true,
  // Prevent MIME sniffing
  noSniff: true,
  // HSTS — force HTTPS in production
  hsts: process.env.NODE_ENV === 'production'
    ? { maxAge: 31536000, includeSubDomains: true, preload: true }
    : false,
  // Content Security Policy
  contentSecurityPolicy: process.env.NODE_ENV === 'production' ? {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", process.env.FRONTEND_URL || 'http://localhost:3001'],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  } : false,
  // Referrer policy
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

// Additional security headers for cookie protection
app.use((req, res, next) => {
  // Prevent cookie access from JavaScript in production
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Set-Cookie-SameSite', 'Strict');
    res.setHeader('Set-Cookie-Secure', 'true');
  }
  
  // Additional security headers
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  
  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, Postman, server-to-server)
      if (!origin) return callback(null, true);

      const allowed = process.env.FRONTEND_URL || 'http://localhost:3001';

      // Exact match (production URL or localhost)
      if (origin === allowed) return callback(null, true);

      // In development/test: also allow any LAN IP on port 3001 or 3000
      // This lets you test from other devices on the same network
      if (process.env.NODE_ENV !== 'production') {
        const lanPattern = /^http:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+):(3000|3001)$/;
        if (lanPattern.test(origin)) return callback(null, true);
      }

      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// Cookie parser — required for HttpOnly JWT cookie auth
app.use(cookieParser());

// Body parsers — 2mb limit (10mb was excessive for a mental health API with no body file uploads)
// Razorpay webhook MUST receive raw body for HMAC-SHA256 verification — register before express.json()
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
app.use('/api/subscription/webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
// Content-Length validation — reject POST/PUT/PATCH with declared body > 2mb
// and reject requests that declare a body but send nothing (Content-Length: 0 on POST)
app.use((req, res, next) => {
  const method = req.method;
  const cl = req.headers['content-length'];
  const ct = req.headers['content-type'] || '';

  // Block oversized declared payloads before they're read
  if (cl && parseInt(cl, 10) > 2 * 1024 * 1024) {
    return res.status(413).json({ success: false, message: 'Request body too large' });
  }

  // On mutation methods with a JSON content-type, require a non-empty body
  if (['POST', 'PUT', 'PATCH'].includes(method) && ct.includes('application/json')) {
    if (cl === '0') {
      return res.status(400).json({ success: false, message: 'Request body cannot be empty' });
    }
  }

  next();
});

// Input sanitization
app.use(require('./middleware/sanitize'));

// Additional NoSQL injection protection via mongo-sanitize
const mongoSanitize = require('mongo-sanitize');
app.use((req, res, next) => {
  if (req.body) req.body = mongoSanitize(req.body);
  if (req.query) req.query = mongoSanitize(req.query);
  if (req.params) req.params = mongoSanitize(req.params);
  next();
});

// Response caching for high-concurrency optimization
const { autoCache } = require('./middleware/caching');
app.use('/api', autoCache);

// Security event logging (4xx/5xx monitoring)
app.use(require('./middleware/securityLogger').responseLogger);

// Rate limiting after body parser — skip in test environment
const { makeStore } = require('./utils/rateLimitStore');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 10000 : process.env.NODE_ENV === 'production' ? 300 : 2000,
  store: makeStore('global'),
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
  },
});

app.use('/api', limiter);

// ─── API Routes (Versioned) ──────────────────────────────────────────────────
// All routes are now versioned under /api/v1 for future-proofing
// Legacy routes (without /v1) are maintained for backward compatibility
app.use('/api', require('./routes/index'));

// WhatsApp webhook (non-API route for Twilio)
app.use('/whatsapp', require('./routes/whatsappRoutes'));

// ─── Health + Readiness endpoints ────────────────────────────────────────────
const DB_STATES = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

/**
 * GET /api/health — liveness probe
 * Returns 200 when healthy, 503 when degraded (DB disconnected).
 * Used by: load balancers, uptime monitors (UptimeRobot, Pingdom).
 * Checks DB state and returns degraded status if DB is not connected.
 */
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  // dbState: 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  const isHealthy = dbState === 1;
  
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    service: 'mindguard-api',
    env: process.env.NODE_ENV || 'development',
    db: DB_STATES[dbState] || 'unknown',
    dbState: dbState,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    ...(req.traceId && { traceId: req.traceId }),
  });
});

/**
 * GET /api/ready — readiness probe
 * Returns 200 only when ALL critical dependencies are reachable.
 * Returns 503 if DB is not connected or Redis ping fails (when Redis is configured).
 * Used by: Kubernetes readinessProbe, Railway/Render health gates, deployment smoke tests.
 */
app.get('/api/ready', async (req, res) => {
  const checks = {};
  let allReady = true;

  // DB check
  const dbState = mongoose.connection.readyState;
  checks.db = { status: dbState === 1 ? 'ok' : 'not_ready', state: DB_STATES[dbState] || 'unknown' };
  if (dbState !== 1) allReady = false;

  // Redis check (optional — only checked if REDIS_URL is configured)
  if (process.env.REDIS_URL) {
    try {
      const redis = require('./utils/redisClient');
      const pong = await Promise.race([
        redis.ping(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000)),
      ]);
      checks.redis = { status: pong === 'PONG' ? 'ok' : 'not_ready' };
      if (pong !== 'PONG') allReady = false;
    } catch (err) {
      checks.redis = { status: 'not_ready', error: err.message };
      allReady = false;
    }
  } else {
    checks.redis = { status: 'skipped', note: 'REDIS_URL not configured' };
  }

  res.status(allReady ? 200 : 503).json({
    status: allReady ? 'ready' : 'not_ready',
    service: 'mindguard-api',
    checks,
    timestamp: new Date().toISOString(),
    ...(req.traceId && { traceId: req.traceId }),
  });
});

app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to MindGuard AI API 🧠',
    version: '1.0.0',
  });
});

// Error handler
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

// 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  logger.logStartup('api', {
    port: PORT,
    database: mongoose.connection.readyState === 1 ? 'connected' : 'connecting',
    redis: process.env.REDIS_URL ? 'configured' : 'not configured (in-memory fallback)',
  });
  
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`✅ Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`✅ Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3001'}`);
  
  // Sync MongoDB indexes after startup (non-blocking)
  setImmediate(() => {
    const { ensureIndexes } = require('./utils/ensureIndexes');
    ensureIndexes()
      .then(() => logger.logDatabase('indexes_synced', { success: true }))
      .catch((err) => logger.error('Index sync failed', { error: err.message }));
  });
}).on('error', (err) => {
  logger.error('Server startup error', { error: err.message });
  console.error('❌ Server startup error:', err.message);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.logShutdown('api', 'SIGINT');
  await disconnectDB();
  await closeRedis();
  server.close(() => process.exit(0));
});

process.on('SIGTERM', async () => {
  logger.logShutdown('api', 'SIGTERM');
  await disconnectDB();
  await closeRedis();
  server.close(() => process.exit(0));
});

// Catch unhandled promise rejections — log and exit so the process manager can restart
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection', { 
    error: reason?.message || reason,
    stack: reason?.stack 
  });
  // In production, exit so the process manager (PM2/Heroku/Railway) restarts cleanly
  if (process.env.NODE_ENV === 'production') process.exit(1);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception', { 
    error: err.message,
    stack: err.stack 
  });
  process.exit(1);
});

} // End of startServer function