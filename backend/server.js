require('dotenv').config(); // MUST be first

// Validate environment before anything else
const { validateEnv } = require('./utils/validateEnv');
validateEnv();

// ─── HTTPS redirect — production only ────────────────────────────────────────
// Must be applied before any route handlers. Handles reverse-proxy forwarding.
// Note: Railway/Render/Heroku set X-Forwarded-Proto; trust proxy must be enabled.


const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('./config/db');
const { initSocket } = require('./utils/socketHandler');
const { ensureIndexes } = require('./utils/ensureIndexes');
// NOTE: Background jobs are handled by the separate worker process (worker/index.js).
// Do NOT import or start cronJobs here.
const logger = require('./utils/logger');

const { requestTracer } = require('./middleware/requestTracer');

connectDB();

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

// Request tracing — assigns X-Request-ID to every request
app.use(requestTracer);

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
      connectSrc: ["'self'", process.env.FRONTEND_URL || 'http://localhost:3000'],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  } : false,
  // Referrer policy
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);

// Body parsers FIRST
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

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

// Security event logging (4xx/5xx monitoring)
app.use(require('./middleware/securityLogger').responseLogger);

// Rate limiting after body parser — skip in test environment
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 10000 : process.env.NODE_ENV === 'production' ? 300 : 2000,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
  },
});

app.use('/api', limiter);

// Main routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/2fa', require('./routes/twoFactorRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/assessment', require('./routes/assessmentRoutes'));
app.use('/api/mood', require('./routes/moodRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/journal', require('./routes/journalRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/forum', require('./routes/forumRoutes'));
app.use('/api/export', require('./routes/exportRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/doctors', require('./routes/doctorRoutes'));
app.use('/api/doctor-auth', require('./routes/doctorAuthRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/sessions', require('./routes/sessionRoutes'));
app.use('/api/subscription', require('./routes/subscriptionRoutes'));
app.use('/api/consent', require('./routes/consentRoutes'));
app.use('/api/doctor', require('./routes/doctorDashboardRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/coupons', require('./routes/couponRoutes'));
app.use('/api/intake', require('./routes/intakeRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/care-path', require('./routes/carePathRoutes'));
app.use('/api/programs', require('./routes/recoveryRoutes'));
app.use('/whatsapp', require('./routes/whatsappRoutes'));

// ─── Health + Readiness endpoints ────────────────────────────────────────────
const DB_STATES = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

/**
 * GET /api/health — liveness probe
 * Returns 200 as long as the process is alive and the event loop is running.
 * Used by: load balancers, uptime monitors (UptimeRobot, Pingdom).
 * Does NOT check DB — a slow DB should not kill the process.
 */
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  res.status(200).json({
    status: 'ok',
    service: 'mindguard-api',
    env: process.env.NODE_ENV || 'development',
    db: DB_STATES[dbState] || 'unknown',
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
  logger.info(`MindGuard AI Backend running on port ${PORT} [${process.env.NODE_ENV}]`);
  // Sync MongoDB indexes after startup (non-blocking)
  setImmediate(() => ensureIndexes().catch(() => {}));
}).on('error', (err) => {
  logger.error('Server startup error: ' + err.message);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Shutting down server...');
  await disconnectDB();
  server.close(() => process.exit(0));
});

process.on('SIGTERM', async () => {
  logger.info('Server received SIGTERM, shutting down...');
  await disconnectDB();
  server.close(() => process.exit(0));
});

// Catch unhandled promise rejections — log and exit so the process manager can restart
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection: ' + (reason?.message || reason));
  // In production, exit so the process manager (PM2/Heroku/Railway) restarts cleanly
  if (process.env.NODE_ENV === 'production') process.exit(1);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception: ' + err.message);
  process.exit(1);
});