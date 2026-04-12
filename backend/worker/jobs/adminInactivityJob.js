// adminInactivityJob.js — deactivate admin accounts inactive for 90+ days
// Spec: admin-console/requirements.md — Requirement 1.10
// Spec: admin-console/design.md — Property 13 (inactive account deactivation classifier)
// Runs daily. Queries all admin-role users, deactivates those inactive > 90 days.

const User = require('../../models/User');
const AuditLog = require('../../models/AuditLog');
const logger = require('../logger');

const ADMIN_ROLES = ['admin', 'super_admin', 'verification_admin', 'support_admin', 'moderation_admin', 'finance_admin', 'developer_ops', 'developer'];
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

/**
 * Spec Property 13: shouldDeactivate returns true when lastActiveAt > 90 days ago.
 * Pure function — testable without DB.
 */
function shouldDeactivate(lastActiveAt, now = new Date()) {
  if (!lastActiveAt) return false;
  return (now.getTime() - new Date(lastActiveAt).getTime()) > NINETY_DAYS_MS;
}

async function adminInactivityJob() {
  const now = new Date();
  const cutoff = new Date(now.getTime() - NINETY_DAYS_MS);

  const staleAdmins = await User.find({
    role: { $in: ADMIN_ROLES },
    isActive: { $ne: false }, // only active accounts
    lastActiveAt: { $lt: cutoff },
  }).select('_id displayName role lastActiveAt').lean();

  if (staleAdmins.length === 0) {
    logger.info('[adminInactivityJob] No stale admin accounts found.');
    return;
  }

  const ids = staleAdmins.map(a => a._id);
  await User.updateMany({ _id: { $in: ids } }, { isActive: false });

  // Log each deactivation to AuditLog
  const auditEntries = staleAdmins.map(admin => ({
    action: 'admin_account_deactivated_inactivity',
    resource: 'user',
    resourceId: admin._id.toString(),
    affectedResourceType: 'user',
    affectedResourceId: admin._id.toString(),
    notes: `Admin account deactivated after 90 days of inactivity. Last active: ${admin.lastActiveAt?.toISOString() || 'never'}`,
    severity: 'warning',
    environment: process.env.NODE_ENV || 'development',
  }));

  await AuditLog.insertMany(auditEntries).catch(() => {});

  logger.info(`[adminInactivityJob] Deactivated ${staleAdmins.length} stale admin accounts.`);
}

module.exports = adminInactivityJob;
module.exports.shouldDeactivate = shouldDeactivate; // exported for property-based tests
