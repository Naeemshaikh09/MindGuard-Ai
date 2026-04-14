# Phase 2: Doctor Verification Pipeline - Implementation Plan

**Date:** April 14, 2026  
**Status:** Planning  
**Dependencies:** Phase 1 (Security Hardening) ✅ COMPLETE

---

## 📋 OVERVIEW

Phase 2 focuses on completing and hardening the doctor verification pipeline, ensuring trust and compliance in the doctor onboarding process.

### Current State Analysis

**✅ Already Implemented:**
- 3-layer verification model in Doctor schema
- `verificationHistory` array for audit trail
- `DoctorVerificationEvent` model for unbounded event storage
- Admin verification endpoints: `approveLayer1`, `approveLayer2`, `approveDoctor`, `rejectDoctor`, `requestCorrection`
- Email notifications for verification events
- Verification queue and bulk assignment
- Document upload with Cloudinary
- Admin stats and recent activity tracking

**⚠️ Needs Completion:**
- Signed URL generation for document viewing
- Registration expiry monitoring
- Mandatory 2FA enforcement for doctors
- Doctor login lockout mechanism
- requireVerifiedDoctor middleware
- Document access control hardening
- Verification SLA monitoring and alerts

---

## 🎯 PHASE 2 OBJECTIVES

1. **Complete Doctor Trust Pipeline** - Ensure all 3 layers work end-to-end with proper security
2. **Document Security** - Implement signed URLs and access control
3. **Doctor Auth Hardening** - Add lockout, 2FA enforcement, and session management
4. **Verification Monitoring** - Add SLA tracking and expiry monitoring
5. **Admin Workflow Enhancement** - Improve verification queue and bulk operations

---

## 📝 IMPLEMENTATION TASKS

### Task 1: Signed URL Generation for Documents (HIGH PRIORITY)
**Estimated Time:** 2 hours  
**Files to Modify:**
- `backend/controllers/adminController.js` - Add `getDocumentSignedUrl` endpoint
- `backend/routes/adminRoutes.js` - Add route for signed URL generation

**Requirements:**
- Generate Cloudinary signed URLs with 15-minute TTL
- Only accessible by admin users
- Log document access to AuditLog
- Never return raw Cloudinary URLs in API responses

**Implementation:**
```javascript
// GET /api/admin/doctors/:id/documents/:docType/signed-url
async function getDocumentSignedUrl(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  
  const { id, docType } = req.params;
  const doctor = await Doctor.findById(id);
  
  if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
  
  const publicId = doctor.documents[docType];
  if (!publicId) return res.status(404).json({ success: false, message: 'Document not found' });
  
  // Generate signed URL with 15-minute expiry
  const signedUrl = cloudinary.utils.private_download_url(publicId, 'pdf', {
    expires_at: Math.floor(Date.now() / 1000) + 900 // 15 minutes
  });
  
  // Log access
  await AuditLog.create({
    userId: req.user._id,
    action: 'VIEW_DOCTOR_DOCUMENT',
    resource: 'doctor',
    resourceId: id,
    metadata: { docType, adminId: req.user._id },
    ipAddress: req.ip
  });
  
  return res.json({ success: true, data: { signedUrl, expiresIn: 900 } });
}
```

---

### Task 2: requireVerifiedDoctor Middleware (HIGH PRIORITY)
**Estimated Time:** 1 hour  
**Files to Create:**
- `backend/middleware/doctorMiddleware.js`

**Files to Modify:**
- `backend/routes/bookingRoutes.js` - Apply middleware to patient data routes
- `backend/routes/sessionRoutes.js` - Apply middleware to session routes

**Requirements:**
- Check if doctor is verified (`isVerified === true`)
- Check if doctor's registration hasn't expired
- Return 403 if not verified
- Log unauthorized access attempts

**Implementation:**
```javascript
// backend/middleware/doctorMiddleware.js
const Doctor = require('../models/Doctor');
const logger = require('../utils/logger');

const requireVerifiedDoctor = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'doctor') {
      return res.status(403).json({ success: false, message: 'Doctor access required' });
    }
    
    const doctor = await Doctor.findOne({ userId: req.user._id });
    
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }
    
    if (!doctor.isVerified || doctor.verificationStatus !== 'approved') {
      logger.warn(`Unverified doctor attempted access: ${doctor._id}`);
      return res.status(403).json({ 
        success: false, 
        message: 'Your account is pending verification. Please complete the verification process.',
        verificationStatus: doctor.verificationStatus
      });
    }
    
    // Check registration expiry
    if (doctor.registrationExpiryDate && doctor.registrationExpiryDate < new Date()) {
      logger.warn(`Doctor with expired registration attempted access: ${doctor._id}`);
      return res.status(403).json({ 
        success: false, 
        message: 'Your registration has expired. Please renew your registration.',
        registrationExpired: true
      });
    }
    
    req.doctor = doctor;
    next();
  } catch (error) {
    logger.error('requireVerifiedDoctor middleware error:', error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { requireVerifiedDoctor };
```

---

### Task 3: Doctor Login Lockout (HIGH PRIORITY)
**Estimated Time:** 2 hours  
**Files to Modify:**
- `backend/controllers/doctorAuthController.js` - Already has lockout logic, needs verification

**Requirements:**
- Max 5 failed attempts per 30 minutes
- Use Redis for lockout tracking
- Email notification on lockout
- Clear lockout on successful login

**Status:** ✅ Already implemented in doctorAuthController (lines 95-153)  
**Action:** Verify it's working correctly and add email notification on lockout

---

### Task 4: Mandatory 2FA for Doctors (HIGH PRIORITY)
**Estimated Time:** 2 hours  
**Files to Modify:**
- `backend/middleware/authMiddleware.js` - Add 2FA check for doctors
- `backend/controllers/doctorAuthController.js` - Enforce 2FA setup after verification

**Requirements:**
- All verified doctors must have 2FA enabled
- Block access to patient data if 2FA not enabled
- Grace period: 7 days after verification to set up 2FA
- Email reminder after 3 days if not set up

**Implementation:**
```javascript
// In authMiddleware.js
const require2FAForDoctor = async (req, res, next) => {
  if (req.user.role !== 'doctor') return next();
  
  const doctor = await Doctor.findOne({ userId: req.user._id });
  
  if (!doctor || !doctor.isVerified) return next();
  
  // Check if 2FA is enabled
  if (!req.user.twoFactorEnabled) {
    // Check grace period (7 days after verification)
    const gracePeriodEnd = new Date(doctor.verifiedAt);
    gracePeriodEnd.setDate(gracePeriodEnd.getDate() + 7);
    
    if (new Date() > gracePeriodEnd) {
      return res.status(403).json({
        success: false,
        message: '2FA is mandatory for verified doctors. Please set up 2FA to continue.',
        requires2FA: true
      });
    }
  }
  
  next();
};
```

---

### Task 5: Registration Expiry Monitoring (MEDIUM PRIORITY)
**Estimated Time:** 3 hours  
**Files to Create:**
- `backend/utils/registrationExpiryCron.js`

**Files to Modify:**
- `backend/utils/cronJobs.js` - Add expiry check cron
- `backend/models/Doctor.js` - Verify `registrationExpiryDate` field exists

**Requirements:**
- Daily cron to check for expiring registrations
- Email notification 30 days before expiry
- Email notification 7 days before expiry
- Auto-suspend doctor listing on expiry
- Admin notification for expired registrations

**Implementation:**
```javascript
// backend/utils/registrationExpiryCron.js
const Doctor = require('../models/Doctor');
const { sendDoctorEmail } = require('./emailService');
const logger = require('./logger');

async function checkRegistrationExpiry() {
  try {
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    // Find doctors with expiring registrations
    const expiringSoon = await Doctor.find({
      isVerified: true,
      registrationExpiryDate: { $lte: thirtyDaysFromNow, $gt: now }
    });
    
    for (const doctor of expiringSoon) {
      const daysUntilExpiry = Math.ceil((doctor.registrationExpiryDate - now) / (24 * 60 * 60 * 1000));
      
      if (daysUntilExpiry === 30 || daysUntilExpiry === 7) {
        await sendDoctorEmail(
          doctor.email,
          'Registration Renewal Required',
          `Your registration expires in ${daysUntilExpiry} days. Please renew to continue practicing on MindGuard.`
        );
        logger.info(`Sent expiry reminder to doctor ${doctor._id}: ${daysUntilExpiry} days`);
      }
    }
    
    // Find expired registrations
    const expired = await Doctor.find({
      isVerified: true,
      registrationExpiryDate: { $lte: now }
    });
    
    for (const doctor of expired) {
      // Suspend listing
      await Doctor.findByIdAndUpdate(doctor._id, {
        isActive: false,
        verificationStatus: 'needs_correction'
      });
      
      await sendDoctorEmail(
        doctor.email,
        'Registration Expired - Action Required',
        'Your registration has expired. Please submit renewed registration documents to reactivate your profile.'
      });
      
      logger.warn(`Doctor registration expired: ${doctor._id}`);
    }
    
    logger.info(`Registration expiry check complete: ${expiringSoon.length} expiring soon, ${expired.length} expired`);
  } catch (error) {
    logger.error('Registration expiry cron error:', error);
  }
}

module.exports = { checkRegistrationExpiry };
```

---

### Task 6: Verification SLA Monitoring (MEDIUM PRIORITY)
**Estimated Time:** 2 hours  
**Files to Create:**
- `backend/utils/verificationSLACron.js`

**Files to Modify:**
- `backend/utils/cronJobs.js` - Add SLA check cron

**Requirements:**
- Target SLA: 48 hours for initial review
- Daily cron to check pending applications > 48 hours
- Email alert to admin team
- Dashboard indicator for SLA breaches

**Implementation:**
```javascript
// backend/utils/verificationSLACron.js
const Doctor = require('../models/Doctor');
const { sendAdminAlert } = require('./emailService');
const logger = require('./logger');

async function checkVerificationSLA() {
  try {
    const slaThreshold = new Date(Date.now() - 48 * 60 * 60 * 1000); // 48 hours ago
    
    const breachedApplications = await Doctor.find({
      verificationStatus: 'pending',
      createdAt: { $lt: slaThreshold }
    }).select('name email createdAt category');
    
    if (breachedApplications.length > 0) {
      const breachList = breachedApplications.map(d => 
        `${d.name} (${d.category}) - ${Math.floor((Date.now() - d.createdAt) / (60 * 60 * 1000))} hours pending`
      ).join('\n');
      
      await sendAdminAlert(
        'Verification SLA Breach Alert',
        `${breachedApplications.length} doctor applications have exceeded the 48-hour SLA:\n\n${breachList}`
      );
      
      logger.warn(`Verification SLA breach: ${breachedApplications.length} applications`);
    } else {
      logger.info('Verification SLA check: All applications within SLA');
    }
  } catch (error) {
    logger.error('Verification SLA cron error:', error);
  }
}

module.exports = { checkVerificationSLA };
```

---

### Task 7: Document Access Control Hardening (HIGH PRIORITY)
**Estimated Time:** 2 hours  
**Files to Modify:**
- `backend/controllers/doctorController.js` - Remove raw Cloudinary URLs from responses
- `backend/controllers/adminController.js` - Ensure signed URLs only

**Requirements:**
- Never return raw `documents.*` fields in API responses
- Doctor profile endpoint should not include documents
- Admin endpoints should use signed URLs only
- Add PII masking for bank details in responses

**Implementation:**
```javascript
// In doctorController.js - getDoctorProfile
async function getDoctorProfile(req, res) {
  const doctor = await Doctor.findById(req.params.id)
    .select('-documents -bankDetails -twoFactorSecret'); // Exclude sensitive fields
  
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }
  
  return res.json({ success: true, data: { doctor } });
}
```

---

### Task 8: Admin Middleware Extraction (MEDIUM PRIORITY)
**Estimated Time:** 1 hour  
**Files to Create:**
- `backend/middleware/adminMiddleware.js`

**Files to Modify:**
- `backend/routes/adminRoutes.js` - Apply middleware at router level
- `backend/controllers/adminController.js` - Remove inline `isAdmin()` checks

**Requirements:**
- Extract `isAdmin()` into `requireAdmin` middleware
- Remove `displayName` fallback (security risk)
- Apply at router level, not in controllers
- Add admin 2FA enforcement
- Add admin inactivity timeout (8 hours)

**Implementation:**
```javascript
// backend/middleware/adminMiddleware.js
const ADMIN_ROLE_SET = new Set(['admin', 'super_admin', 'verification_admin', 'support_admin', 'finance_admin', 'system_admin']);

const requireAdmin = (req, res, next) => {
  if (!req.user || !ADMIN_ROLE_SET.has(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  
  // Enforce 2FA for admins
  if (!req.user.twoFactorEnabled) {
    return res.status(403).json({ 
      success: false, 
      message: '2FA is mandatory for admin accounts',
      requires2FA: true
    });
  }
  
  next();
};

const requireAdminRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: `This action requires one of the following roles: ${allowedRoles.join(', ')}`
      });
    }
    next();
  };
};

module.exports = { requireAdmin, requireAdminRole };
```

---

## 📊 IMPLEMENTATION PRIORITY

### Week 1 (High Priority - Security Critical)
1. ✅ Task 2: requireVerifiedDoctor Middleware (1 hour)
2. ✅ Task 1: Signed URL Generation (2 hours)
3. ✅ Task 7: Document Access Control Hardening (2 hours)
4. ✅ Task 4: Mandatory 2FA for Doctors (2 hours)
5. ✅ Task 8: Admin Middleware Extraction (1 hour)

**Total: 8 hours**

### Week 2 (Medium Priority - Operational)
6. ✅ Task 5: Registration Expiry Monitoring (3 hours)
7. ✅ Task 6: Verification SLA Monitoring (2 hours)
8. ✅ Task 3: Verify Doctor Login Lockout (1 hour)

**Total: 6 hours**

---

## 🧪 TESTING REQUIREMENTS

### Unit Tests
- [ ] requireVerifiedDoctor middleware blocks unverified doctors
- [ ] requireVerifiedDoctor middleware allows verified doctors
- [ ] Signed URL generation creates valid URLs
- [ ] Signed URL generation logs access
- [ ] 2FA enforcement blocks doctors without 2FA after grace period
- [ ] Registration expiry cron identifies expiring registrations
- [ ] SLA monitoring identifies breached applications

### Integration Tests
- [ ] Full verification workflow (Layer 1 → Layer 2 → Layer 3)
- [ ] Document access requires admin role
- [ ] Signed URLs expire after 15 minutes
- [ ] Unverified doctor cannot access patient data
- [ ] Doctor with expired registration is suspended
- [ ] Admin without 2FA cannot access admin endpoints

### E2E Tests
- [ ] Admin can verify doctor through all 3 layers
- [ ] Admin can view doctor documents via signed URLs
- [ ] Doctor receives email notifications at each verification stage
- [ ] Doctor cannot access patient data until verified
- [ ] Admin receives SLA breach alerts

---

## 📝 DOCUMENTATION UPDATES

- [ ] Update API documentation with new endpoints
- [ ] Document signed URL generation process
- [ ] Document verification workflow for admins
- [ ] Update deployment checklist with new crons
- [ ] Document 2FA enforcement policy

---

## 🚀 DEPLOYMENT CHECKLIST

### Environment Variables
```bash
# Already required
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

# Admin alerts
ADMIN_ALERT_EMAIL=admin@mindguard.ai
```

### Database Migrations
- [ ] Verify `registrationExpiryDate` field exists on Doctor model
- [ ] Verify `verificationHistory` array exists on Doctor model
- [ ] Verify `DoctorVerificationEvent` collection exists

### Cron Jobs
- [ ] Add registration expiry check (daily at 9 AM)
- [ ] Add verification SLA check (daily at 10 AM)

### Monitoring
- [ ] Alert on SLA breaches
- [ ] Alert on expired registrations
- [ ] Monitor signed URL generation rate
- [ ] Monitor unverified doctor access attempts

---

## ✅ SUCCESS CRITERIA

Phase 2 is complete when:
- [ ] All high-priority tasks implemented and tested
- [ ] requireVerifiedDoctor middleware applied to all patient data routes
- [ ] Signed URLs working for all document types
- [ ] 2FA mandatory for all verified doctors
- [ ] Registration expiry monitoring active
- [ ] Verification SLA monitoring active
- [ ] All integration tests passing
- [ ] Documentation updated
- [ ] Deployed to staging and validated

---

**Document Version:** 1.0  
**Last Updated:** April 14, 2026  
**Status:** Planning Complete - Ready for Implementation
