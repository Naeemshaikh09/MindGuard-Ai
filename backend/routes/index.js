/**
 * API Routes Index - Centralized API versioning
 * All routes are versioned under /api/v1
 */

const express = require('express');
const router = express.Router();

// ─── API v1 Routes ────────────────────────────────────────────────────────────
const v1Routes = express.Router();

// Authentication & Authorization
v1Routes.use('/auth', require('./authRoutes'));
v1Routes.use('/social-auth', require('./socialAuthRoutes'));
v1Routes.use('/2fa', require('./twoFactorRoutes'));

// User Features
v1Routes.use('/assessments', require('./assessmentRoutes'));
v1Routes.use('/assessment', require('./assessmentRoutes')); // Alias for backward compatibility
v1Routes.use('/mood', require('./moodRoutes'));
v1Routes.use('/journal', require('./journalRoutes'));
v1Routes.use('/chat', require('./chatRoutes'));
v1Routes.use('/notifications', require('./notificationRoutes'));
v1Routes.use('/messages', require('./messageRoutes'));
v1Routes.use('/intake', require('./intakeRoutes'));

// Doctor Features
v1Routes.use('/doctors', require('./doctorRoutes'));
v1Routes.use('/doctor-auth', require('./doctorAuthRoutes'));
v1Routes.use('/doctor-dashboard', require('./doctorDashboardRoutes'));
v1Routes.use('/doctor', require('./doctorDashboardRoutes')); // Alias for backward compatibility
v1Routes.use('/bookings', require('./bookingRoutes'));
v1Routes.use('/sessions', require('./sessionRoutes'));
v1Routes.use('/reviews', require('./reviewRoutes'));

// Recovery & Care
v1Routes.use('/recovery', require('./recoveryRoutes'));
v1Routes.use('/programs', require('./recoveryRoutes')); // Alias for backward compatibility
v1Routes.use('/care-path', require('./carePathRoutes'));
v1Routes.use('/forum', require('./forumRoutes'));

// Payments & Subscriptions
v1Routes.use('/payments', require('./paymentRoutes'));
v1Routes.use('/subscriptions', require('./subscriptionRoutes'));
v1Routes.use('/subscription', require('./subscriptionRoutes')); // Alias for backward compatibility
v1Routes.use('/coupons', require('./couponRoutes'));

// Admin
v1Routes.use('/admin', require('./adminRoutes'));
v1Routes.use('/admin/worker', require('./workerRoutes'));
v1Routes.use('/analytics', require('./analyticsRoutes'));
v1Routes.use('/export', require('./exportRoutes'));

// Integrations
v1Routes.use('/consent', require('./consentRoutes'));

// File Uploads
v1Routes.use('/upload', require('./uploadRoutes'));

// Monitoring & Metrics
const { router: metricsRouter } = require('./metricsRoutes');
v1Routes.use('/metrics', metricsRouter);

// ─── Mount v1 Routes ──────────────────────────────────────────────────────────
router.use('/v1', v1Routes);

// Default to v1 for backward compatibility (temporary)
router.use('/', v1Routes);

// ─── API Info Endpoint ────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'MindGuard AI API',
    version: '1.0.0',
    apiVersion: 'v1',
    endpoints: {
      v1: '/api/v1',
      docs: '/api-docs',
      health: '/health',
      metrics: '/api/v1/metrics',
    },
    documentation: process.env.NODE_ENV === 'production' 
      ? 'https://docs.mindguard.ai' 
      : 'http://localhost:5000/api-docs',
  });
});

module.exports = router;
