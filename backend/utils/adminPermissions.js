// adminPermissions.js — Role-based permission map for admin console
// Spec: admin-console/design.md — Permission Map
// Spec: admin-console/requirements.md — Requirement 1

const ADMIN_PERMISSIONS = {
  super_admin: ['*'],
  verification_admin: [
    'doctors:read', 'doctors:write',
    'audit:verification:read',
    'overview:read',
  ],
  support_admin: [
    'users:read', 'users:write',
    'bookings:read', 'bookings:write',
    'notifications:read',
    'overview:read',
  ],
  moderation_admin: [
    'moderation:read', 'moderation:write',
    'audit:moderation:read',
    'overview:read',
  ],
  finance_admin: [
    'finance:read', 'finance:write',
    'bookings:read',
    'audit:finance:read',
    'overview:read',
  ],
  developer_ops: [
    'system:read', 'system:queues:write',
    'ai:read',
    'notifications:read',
    'overview:read',
  ],
};

/**
 * Normalize legacy role values for backward compatibility.
 * 'admin' → 'super_admin', 'developer' → 'developer_ops'
 */
function normalizeRole(role) {
  if (role === 'admin') return 'super_admin';
  if (role === 'developer') return 'developer_ops';
  return role;
}

/**
 * Check if a role has a specific permission.
 * super_admin always returns true.
 */
function hasPermission(role, permission) {
  const normalized = normalizeRole(role);
  const perms = ADMIN_PERMISSIONS[normalized];
  if (!perms) return false;
  if (perms.includes('*')) return true;
  return perms.includes(permission);
}

/**
 * Get all permissions for a role.
 */
function getPermissions(role) {
  const normalized = normalizeRole(role);
  return ADMIN_PERMISSIONS[normalized] || [];
}

/**
 * Check if a role is any admin-family role.
 */
function isAdminRole(role) {
  const normalized = normalizeRole(role);
  return Object.keys(ADMIN_PERMISSIONS).includes(normalized);
}

module.exports = { ADMIN_PERMISSIONS, normalizeRole, hasPermission, getPermissions, isAdminRole };
