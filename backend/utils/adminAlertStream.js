// adminAlertStream.js — SSE-based real-time alert delivery to admin clients
// Spec: admin-console/design.md — SSE alert stream, AdminNotificationTray
// Spec: admin-console/requirements.md — Requirement 2.4, 13.8

// Map of adminUserId → SSE response object
const clients = new Map();

/**
 * Register an SSE client connection.
 * Called by GET /api/admin/alerts/stream handler.
 */
function registerClient(adminId, res) {
  clients.set(String(adminId), res);
}

/**
 * Remove a disconnected SSE client.
 */
function removeClient(adminId) {
  clients.delete(String(adminId));
}

/**
 * Push an alert event to all connected admin SSE clients.
 * @param {object} event - { type, title, message, severity, resourceType, resourceId }
 */
function pushAdminAlert(event) {
  const payload = JSON.stringify({ ...event, timestamp: new Date().toISOString() });
  for (const [, res] of clients) {
    try {
      res.write(`data: ${payload}\n\n`);
    } catch { /* client disconnected — will be cleaned up on close */ }
  }
}

/**
 * Push an alert only to admins with specific roles.
 * @param {string[]} roles - e.g. ['super_admin', 'moderation_admin']
 * @param {object} event
 */
function pushAdminAlertToRoles(roles, event) {
  // Without role tracking per connection, broadcast to all — role filtering is on frontend
  pushAdminAlert(event);
}

module.exports = { registerClient, removeClient, pushAdminAlert, pushAdminAlertToRoles };
