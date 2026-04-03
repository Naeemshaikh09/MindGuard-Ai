const ConsentLog = require('../models/ConsentLog');
const AuditLog = require('../models/AuditLog');

// ─── POST /api/consent/record ─────────────────────────────────────────────────
const recordConsent = async (req, res) => {
  try {
    const { consentType, granted } = req.body;
    if (!consentType) return res.status(400).json({ success: false, message: 'consentType required' });

    await ConsentLog.create({
      userId: req.user._id,
      consentType,
      granted: granted !== false,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return res.json({ success: true, message: 'Consent recorded' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/consent/my ──────────────────────────────────────────────────────
const getMyConsents = async (req, res) => {
  try {
    const consents = await ConsentLog.find({ userId: req.user._id }).sort('-createdAt').limit(50);
    return res.json({ success: true, data: { consents } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/sessions/:bookingId/emergency ──────────────────────────────────
const triggerEmergency = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { message = 'User triggered emergency during session' } = req.body;

    // Log audit
    await AuditLog.create({
      userId: req.user._id,
      action: 'emergency_triggered',
      resource: 'booking',
      resourceId: bookingId,
      ipAddress: req.ip,
      metadata: { message },
    });

    try {
      const { getIo } = require('../utils/socketHandler');
      const io = getIo();
      if (io) {
        io.to('admin_room').emit('emergency_alert', {
          userId: req.user._id,
          displayName: req.user.displayName,
          bookingId,
          message,
          timestamp: new Date().toISOString(),
        });
      }
    } catch { /* socket not ready */ }

    return res.json({ success: true, message: 'Emergency alert sent. Help is on the way.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Audit logging middleware ─────────────────────────────────────────────────
const auditLog = (action, resource) => async (req, res, next) => {
  try {
    if (req.user) {
      await AuditLog.create({
        userId: req.user._id,
        action,
        resource,
        resourceId: req.params?.id || req.params?.bookingId,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });
    }
  } catch { /* non-blocking */ }
  next();
};

module.exports = { recordConsent, getMyConsents, triggerEmergency, auditLog };
