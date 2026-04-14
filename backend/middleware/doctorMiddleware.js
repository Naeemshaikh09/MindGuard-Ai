/**
 * Doctor Middleware
 * 
 * Middleware for doctor-specific authorization and verification checks.
 * Part of: Phase 2 - Doctor Verification Pipeline
 */

const Doctor = require('../models/Doctor');
const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');

/**
 * Require verified doctor middleware
 * Ensures only verified doctors with valid registrations can access patient data
 * 
 * Checks:
 * - User has doctor role
 * - Doctor profile exists
 * - Doctor is verified (isVerified === true)
 * - Verification status is 'approved'
 * - Registration hasn't expired
 * 
 * Logs unauthorized access attempts to AuditLog
 */
const requireVerifiedDoctor = async (req, res, next) => {
  try {
    // Check if user is authenticated and has doctor role
    if (!req.user || req.user.role !== 'doctor') {
      return res.status(403).json({ 
        success: false, 
        message: 'Doctor access required' 
      });
    }
    
    // Find doctor profile linked to user account
    const doctor = await Doctor.findOne({ userId: req.user._id });
    
    if (!doctor) {
      logger.warn(`Doctor profile not found for user: ${req.user._id}`);
      return res.status(404).json({ 
        success: false, 
        message: 'Doctor profile not found. Please complete your registration.' 
      });
    }
    
    // Check verification status
    if (!doctor.isVerified || doctor.verificationStatus !== 'approved') {
      // Log unauthorized access attempt
      await AuditLog.create({
        userId: req.user._id,
        action: 'UNVERIFIED_DOCTOR_ACCESS_ATTEMPT',
        resource: 'patient_data',
        resourceId: doctor._id,
        metadata: { 
          verificationStatus: doctor.verificationStatus,
          isVerified: doctor.isVerified,
          route: req.originalUrl
        },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']?.slice(0, 200)
      }).catch(() => {}); // Non-blocking
      
      logger.warn(`Unverified doctor attempted patient data access: ${doctor._id} (status: ${doctor.verificationStatus})`);
      
      return res.status(403).json({ 
        success: false, 
        message: 'Your account is pending verification. Please complete the verification process to access patient data.',
        verificationStatus: doctor.verificationStatus,
        needsVerification: true
      });
    }
    
    // Check registration expiry
    if (doctor.registrationExpiryDate && doctor.registrationExpiryDate < new Date()) {
      // Log expired registration access attempt
      await AuditLog.create({
        userId: req.user._id,
        action: 'EXPIRED_REGISTRATION_ACCESS_ATTEMPT',
        resource: 'patient_data',
        resourceId: doctor._id,
        metadata: { 
          registrationExpiryDate: doctor.registrationExpiryDate,
          route: req.originalUrl
        },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']?.slice(0, 200)
      }).catch(() => {}); // Non-blocking
      
      logger.warn(`Doctor with expired registration attempted access: ${doctor._id} (expired: ${doctor.registrationExpiryDate})`);
      
      return res.status(403).json({ 
        success: false, 
        message: 'Your registration has expired. Please renew your registration to continue accessing patient data.',
        registrationExpired: true,
        registrationExpiryDate: doctor.registrationExpiryDate
      });
    }
    
    // Attach doctor to request for downstream use
    req.doctor = doctor;
    next();
  } catch (error) {
    logger.error('requireVerifiedDoctor middleware error:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Server error during verification check' 
    });
  }
};

/**
 * Require doctor role middleware (without verification check)
 * Use for doctor-specific routes that don't require verification
 * (e.g., profile setup, document upload)
 */
const requireDoctor = (req, res, next) => {
  if (!req.user || req.user.role !== 'doctor') {
    return res.status(403).json({ 
      success: false, 
      message: 'Doctor access required' 
    });
  }
  next();
};

module.exports = { 
  requireVerifiedDoctor,
  requireDoctor
};
