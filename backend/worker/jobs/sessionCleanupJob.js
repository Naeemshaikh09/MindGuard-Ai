// sessionCleanupJob.js — cleanup expired sessions
// Runs daily to mark expired sessions as inactive
// Part of Phase 2: Authentication System - Device Tracking

const Session = require('../../models/Session');
const logger = require('../logger');

async function sessionCleanupJob() {
  try {
    logger.info('Starting session cleanup job...');
    
    // Cleanup expired sessions
    const count = await Session.cleanupExpired();
    
    logger.info(`Session cleanup completed: ${count} expired session(s) marked as inactive`);
    
    return {
      success: true,
      expiredCount: count,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    logger.error('Session cleanup job failed: ' + error.message);
    throw error;
  }
}

module.exports = sessionCleanupJob;
