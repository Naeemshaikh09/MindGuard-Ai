const mongoose = require('mongoose');

// Spec: admin-console/design.md — Extended AuditLog Model
const auditLogSchema = new mongoose.Schema({
  // Existing fields
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  resource: { type: String },
  resourceId: { type: String },
  ipAddress: { type: String },
  userAgent: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed },

  // New fields — admin console extension
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  severity: {
    type: String,
    enum: ['info', 'warning', 'critical'],
    default: 'info',
  },
  affectedResourceType: {
    type: String,
    enum: ['user', 'doctor', 'booking', 'forum_post', 'payout', 'coupon', 'system'],
  },
  affectedResourceId: { type: String },
  notes: { type: String, default: '' },
  environment: {
    type: String,
    enum: ['development', 'staging', 'production'],
    default: process.env.NODE_ENV || 'development',
  },
}, { timestamps: true });

// Existing indexes
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

// New compound indexes per spec
auditLogSchema.index({ adminId: 1, createdAt: -1 });
auditLogSchema.index({ affectedResourceType: 1, createdAt: -1 });
auditLogSchema.index({ severity: 1, createdAt: -1 });
auditLogSchema.index({ environment: 1, createdAt: -1 });

// TTL index — auto-delete audit logs older than 90 days (7,776,000 seconds)
// Spec: DPDP Act 2023 — retain for compliance period, then auto-purge
// Override: set retainUntil field to a future date to keep specific logs longer
auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 });

// Append-only enforcement — block updates and deletes at model level
// Spec: admin-console/design.md — Property 12
auditLogSchema.pre(['findOneAndUpdate', 'updateOne', 'updateMany', 'deleteOne', 'deleteMany', 'findOneAndDelete'], function () {
  throw new Error('AuditLog is append-only. Updates and deletes are not permitted.');
});

module.exports = mongoose.model('AuditLog', auditLogSchema);
