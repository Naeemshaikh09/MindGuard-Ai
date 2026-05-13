const mongoose = require('mongoose');

// Session model for device tracking and session management
// Allows users to see and manage active sessions across devices
const sessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    
    // Session identification
    sessionToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    
    // Device information
    device: {
      type: {
        type: String, // 'desktop', 'mobile', 'tablet'
        default: 'unknown',
      },
      os: String, // 'Windows', 'macOS', 'iOS', 'Android', 'Linux'
      browser: String, // 'Chrome', 'Firefox', 'Safari', 'Edge'
      userAgent: String, // Full user-agent string
      userAgentHash: String, // SHA-256 hash for quick comparison
    },
    
    // Location information (approximate)
    location: {
      ip: String,
      country: String,
      city: String,
      timezone: String,
    },
    
    // Session status
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    
    // Timestamps
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      // index defined below via sessionSchema.index({ expiresAt: 1 })
    },
    revokedAt: Date,
    
    // Security
    refreshTokenHash: String, // SHA-256 hash of refresh token
    
    // Metadata
    loginMethod: {
      type: String,
      enum: ['password', 'google', 'phone', '2fa', 'backup_code'],
      default: 'password',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
sessionSchema.index({ userId: 1, isActive: 1, lastActivityAt: -1 });
sessionSchema.index({ userId: 1, createdAt: -1 });
sessionSchema.index({ expiresAt: 1 }); // For cleanup cron job

// Method to check if session is expired
sessionSchema.methods.isExpired = function() {
  return Date.now() > this.expiresAt.getTime();
};

// Method to update last activity
sessionSchema.methods.updateActivity = async function() {
  this.lastActivityAt = new Date();
  await this.save();
};

// Method to revoke session
sessionSchema.methods.revoke = async function() {
  this.isActive = false;
  this.revokedAt = new Date();
  await this.save();
};

// Static method to cleanup expired sessions
sessionSchema.statics.cleanupExpired = async function() {
  const result = await this.updateMany(
    { expiresAt: { $lt: new Date() }, isActive: true },
    { isActive: false, revokedAt: new Date() }
  );
  return result.modifiedCount;
};

// Static method to get active sessions for user
sessionSchema.statics.getActiveSessions = async function(userId) {
  return this.find({
    userId,
    isActive: true,
    expiresAt: { $gt: new Date() },
  }).sort({ lastActivityAt: -1 });
};

// Static method to revoke all sessions for user (logout all devices)
sessionSchema.statics.revokeAllForUser = async function(userId, exceptSessionToken = null) {
  const query = { userId, isActive: true };
  if (exceptSessionToken) {
    query.sessionToken = { $ne: exceptSessionToken };
  }
  
  const result = await this.updateMany(
    query,
    { isActive: false, revokedAt: new Date() }
  );
  return result.modifiedCount;
};

module.exports = mongoose.model('Session', sessionSchema);
