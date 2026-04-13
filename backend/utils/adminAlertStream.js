// adminAlertStream.js — SSE-based real-time alert delivery to admin clients
// Spec: admin-console/design.md — SSE alert stream, AdminNotificationTray

// Map of adminUserId → SSE response object
const clients = new Map();
const MAX_CLIENTS = 50; // prevent unbounded memory growth

function registerClient(adminId, res) {
  if (clients.size >= MAX_CLIENTS) {
    // Evict the oldest client to make room
    const oldest = clients.keys().next().value;
    clients.delete(oldest);
  }
  clients.set(String(adminId), res);
}

function removeClient(adminId) {
  clients.delete(String(adminId));
}

function pushAdminAlert(event) {
  const payload = JSON.stringify({ ...event, timestamp: new Date().toISOString() });
  const dead = [];
  for (const [id, res] of clients) {
    try {
      res.write(`data: ${payload}\n\n`);
    } catch {
      // Client disconnected — mark for removal
      dead.push(id);
    }
  }
  dead.forEach(id => clients.delete(id));
}

function pushAdminAlertToRoles(roles, event) {
  // Without per-connection role tracking, broadcast to all — role filtering on frontend
  pushAdminAlert(event);
}

module.exports = { registerClient, removeClient, pushAdminAlert, pushAdminAlertToRoles };
