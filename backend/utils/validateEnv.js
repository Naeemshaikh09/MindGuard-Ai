/**
 * validateEnv.js — startup environment validation
 * Call this before anything else in server.js and worker/index.js.
 * Exits the process with a clear error if required vars are missing in production.
 */

const REQUIRED_IN_PRODUCTION = [
  'MONGODB_URI',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'ENCRYPTION_KEY',
  'FRONTEND_URL',
  'GEMINI_API_KEY',
  'ALERT_EMAIL',
];

// Warn if these look like placeholder/dev values in production
const UNSAFE_VALUES = ['your_', 'changeme', 'secret_here', 'placeholder', 'xxxx', 'test_secret'];

function validateEnv() {
  const env = process.env.NODE_ENV || 'development';
  const errors = [];
  const warnings = [];

  if (env === 'production') {
    for (const key of REQUIRED_IN_PRODUCTION) {
      if (!process.env[key]) {
        errors.push(`Missing required env var: ${key}`);
      }
    }

    // Warn on suspiciously short JWT secrets
    if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
      errors.push('JWT_SECRET must be at least 32 characters in production');
    }
    if (process.env.JWT_REFRESH_SECRET && process.env.JWT_REFRESH_SECRET.length < 32) {
      errors.push('JWT_REFRESH_SECRET must be at least 32 characters in production');
    }

    // Warn on placeholder-looking values
    for (const key of REQUIRED_IN_PRODUCTION) {
      const val = process.env[key] || '';
      if (UNSAFE_VALUES.some(u => val.toLowerCase().includes(u))) {
        warnings.push(`${key} looks like a placeholder value — replace before going live`);
      }
    }

    // Redis strongly recommended in production
    if (!process.env.REDIS_URL) {
      warnings.push('REDIS_URL not set — using in-memory fallback. Set REDIS_URL for multi-instance production.');
    }

    // Worker health port — warn if not set (defaults to 5001 but should be explicit)
    if (!process.env.WORKER_HEALTH_PORT) {
      warnings.push('WORKER_HEALTH_PORT not set — worker health probe will default to port 5001.');
    }

    // Razorpay webhook secret required for payment security
    if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
      warnings.push('RAZORPAY_WEBHOOK_SECRET not set — Razorpay webhook signature verification is DISABLED. Set this before accepting real payments.');
    }
  }

  // Always warn if ADMIN_USERNAME is missing
  if (!process.env.ADMIN_USERNAME) {
    warnings.push('ADMIN_USERNAME not set — admin registration will not work');
  }

  if (errors.length > 0) {
    console.error('[ENV] ❌ Environment validation failed:');
    errors.forEach(e => console.error(`  - ${e}`));
    process.exit(1);
  }

  if (warnings.length > 0) {
    warnings.forEach(w => console.warn(`[ENV] ⚠️  ${w}`));
  }
}

module.exports = { validateEnv };
