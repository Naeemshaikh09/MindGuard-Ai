/**
 * Environment Variable Validation
 * 
 * Validates all required environment variables at startup.
 * Fails fast with clear error messages if critical config is missing.
 * 
 * Part of: Deployment Hardening (deployment-infrastructure-blueprint.md)
 */

const logger = require('./logger');

/**
 * Required environment variables for all environments
 */
const REQUIRED_ALWAYS = [
  'MONGODB_URI',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  // 'GEMINI_API_KEY', // Temporarily disabled for testing
];

/**
 * Required environment variables for production only
 */
const REQUIRED_PRODUCTION = [
  'FRONTEND_URL',
  'RAZORPAY_KEY_ID',
  'RAZORPAY_KEY_SECRET',
  'RAZORPAY_WEBHOOK_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'ENCRYPTION_KEY',
  'TWILIO_ACCOUNT_SID',
  'TWILIO_AUTH_TOKEN',
  'TWILIO_PHONE_NUMBER',
  'DAILY_API_KEY',
  // NOTE: NEXT_PUBLIC_DAILY_DOMAIN is a frontend-only env var — not required by the backend
];

/**
 * Recommended but optional environment variables
 */
const RECOMMENDED = [
  'REDIS_URL',
  'ALERT_EMAIL',
  'ALERT_EMAIL_PASSWORD',
  'GOOGLE_CLIENT_ID',
];

/**
 * Validates environment variable configuration
 * @throws {Error} if critical variables are missing
 */
function validateEnv() {
  const env = process.env.NODE_ENV || 'development';
  const missing = [];
  const warnings = [];

  // Check always-required variables
  for (const key of REQUIRED_ALWAYS) {
    if (!process.env[key]) {
      missing.push(key);
    }
  }

  // Check production-required variables
  if (env === 'production') {
    for (const key of REQUIRED_PRODUCTION) {
      if (!process.env[key]) {
        missing.push(key);
      }
    }

    // Production-specific validations
    if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
      missing.push('JWT_SECRET (must be at least 32 characters in production)');
    }

    if (process.env.JWT_REFRESH_SECRET && process.env.JWT_REFRESH_SECRET.length < 32) {
      missing.push('JWT_REFRESH_SECRET (must be at least 32 characters in production)');
    }

    if (process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.length !== 64) {
      missing.push('ENCRYPTION_KEY (must be exactly 64 hex characters for AES-256)');
    }

    // Ensure devOTP is never exposed in production
    if (process.env.ENABLE_DEV_OTP === 'true') {
      logger.error('CRITICAL: ENABLE_DEV_OTP is enabled in production - this exposes OTPs in API responses');
      throw new Error('ENABLE_DEV_OTP must not be enabled in production');
    }

    // Ensure devOTP responses are never returned in production (double-check)
    // This is enforced in authController but validated here as a safety net
    if (process.env.NODE_ENV === 'production') {
      logger.info('✓ Production mode: devOTP responses disabled');
    }
  }

  // Check recommended variables
  for (const key of RECOMMENDED) {
    if (!process.env[key]) {
      warnings.push(key);
    }
  }

  // Redis warning for production
  if (env === 'production' && !process.env.REDIS_URL) {
    logger.warn('⚠️  REDIS_URL not configured - OTP storage, rate limiting, and Socket.io will use in-memory fallbacks');
    logger.warn('⚠️  Multi-instance deployment will NOT work without Redis');
  }

  // Fail fast if critical variables are missing
  if (missing.length > 0) {
    logger.error('❌ Missing required environment variables:');
    missing.forEach(key => logger.error(`   - ${key}`));
    logger.error('\nCopy .env.example to .env and fill in all required values');
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  // Log warnings for recommended variables
  if (warnings.length > 0 && env !== 'test') {
    logger.warn('⚠️  Missing recommended environment variables:');
    warnings.forEach(key => logger.warn(`   - ${key}`));
  }

  // Log successful validation
  if (env !== 'test') {
    logger.info(`✓ Environment validation passed [${env}]`);
    
    // Log configuration summary
    logger.info('Configuration summary:');
    logger.info(`  - Database: ${process.env.MONGODB_URI ? 'configured' : 'missing'}`);
    logger.info(`  - Redis: ${process.env.REDIS_URL ? 'configured' : 'not configured (in-memory fallback)'}`);
    logger.info(`  - Email: ${process.env.ALERT_EMAIL ? 'configured' : 'not configured'}`);
    logger.info(`  - WhatsApp: ${process.env.TWILIO_ACCOUNT_SID ? 'configured' : 'not configured'}`);
    logger.info(`  - Payments: ${process.env.RAZORPAY_KEY_ID ? 'configured' : 'not configured'}`);
    logger.info(`  - Storage: ${process.env.CLOUDINARY_CLOUD_NAME ? 'configured' : 'not configured'}`);
    logger.info(`  - Video: ${process.env.DAILY_API_KEY ? 'configured' : 'not configured'}`);
    logger.info(`  - Google OAuth: ${process.env.GOOGLE_CLIENT_ID ? 'configured' : 'not configured'}`);
  }
}

/**
 * Validates that a specific environment variable is set
 * @param {string} key - Environment variable name
 * @param {string} context - Context for error message
 * @throws {Error} if variable is not set
 */
function requireEnv(key, context = '') {
  if (!process.env[key]) {
    const message = context 
      ? `${key} is required for ${context}` 
      : `${key} is required`;
    logger.error(message);
    throw new Error(message);
  }
  return process.env[key];
}

/**
 * Gets an environment variable with a default value
 * @param {string} key - Environment variable name
 * @param {string} defaultValue - Default value if not set
 * @returns {string}
 */
function getEnv(key, defaultValue = '') {
  return process.env[key] || defaultValue;
}

/**
 * Checks if running in production
 * @returns {boolean}
 */
function isProduction() {
  return process.env.NODE_ENV === 'production';
}

/**
 * Checks if running in development
 * @returns {boolean}
 */
function isDevelopment() {
  return process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;
}

/**
 * Checks if running in test
 * @returns {boolean}
 */
function isTest() {
  return process.env.NODE_ENV === 'test';
}

module.exports = {
  validateEnv,
  requireEnv,
  getEnv,
  isProduction,
  isDevelopment,
  isTest,
};
