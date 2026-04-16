const ConsentLog = require('../models/ConsentLog');
const logger = require('../utils/logger');
const AuditLog = require('../models/AuditLog');

// ─── POST /api/consent/record ─────────────────────────────────────────────────
const recordConsent = async (req, res) => {
  try {
    const { consentType, granted, purpose, details, withdrawalReason } = req.body;
    
    if (!consentType) {
      return res.status(400).json({ success: false, message: 'consentType is required' });
    }
    
    if (granted === undefined || granted === null) {
      return res.status(400).json({ success: false, message: 'granted field is required' });
    }

    // Validate consent type
    const validConsentTypes = [
      'data_processing',
      'session_recording', 
      'data_sharing',
      'marketing_communications',
      'research_participation'
    ];
    
    if (!validConsentTypes.includes(consentType)) {
      return res.status(400).json({ success: false, message: 'Invalid consent type' });
    }

    const consent = await ConsentLog.create({
      userId: req.user._id,
      consentType,
      granted: Boolean(granted),
      purpose: purpose || '',
      details: details || '',
      withdrawalReason: withdrawalReason || '',
      ipAddress: req.ip || req.connection.remoteAddress || 'unknown',
      userAgent: req.headers['user-agent'] || 'unknown',
    });

    return res.status(201).json({ 
      success: true, 
      message: 'Consent recorded successfully',
      data: { consent }
    });
  } catch (err) {
    logger.error('Error recording consent', { 
      error: err.message,
      userId: req.user?.id,
      traceId: req.traceId 
    });
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/consent/my ──────────────────────────────────────────────────────
const getMyConsents = async (req, res) => {
  try {
    const { type } = req.query;
    
    let query = { userId: req.user._id };
    if (type) {
      query.consentType = type;
    }
    
    const consents = await ConsentLog.find(query).sort({ createdAt: -1 }).limit(50);
    return res.json({ 
      success: true, 
      data: { consents } 
    });
  } catch (err) {
    logger.error('Error fetching consents', { 
      error: err.message,
      userId: req.user?.id,
      traceId: req.traceId 
    });
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/consent/latest/:type ────────────────────────────────────────────
const getLatestConsent = async (req, res) => {
  try {
    const { type } = req.params;
    
    const consent = await ConsentLog.findOne({ 
      userId: req.user._id, 
      consentType: type 
    }).sort({ createdAt: -1 });
    
    if (!consent) {
      return res.status(404).json({ 
        success: false, 
        message: 'No consent found for this type' 
      });
    }
    
    return res.json({ 
      success: true, 
      data: { consent } 
    });
  } catch (err) {
    logger.error('Error fetching latest consent', { 
      error: err.message,
      userId: req.user?.id,
      traceId: req.traceId 
    });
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

module.exports = { recordConsent, getMyConsents, getLatestConsent, triggerEmergency, auditLog };
