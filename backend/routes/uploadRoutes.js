const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { upload, processUpload } = require('../middleware/fileUpload');
const { validateBody } = require('../utils/validation');
const { uploadSchemas } = require('../utils/validation');
const Doctor = require('../models/Doctor');
const logger = require('../utils/logger');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

// Multer error handler middleware
const handleMulterError = (err, req, res, next) => {
  if (err) {
    logger.warn(`UPLOAD_ERROR: ${err.message} from IP ${req.ip}`);
    
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ success: false, message: 'File too large. Maximum size is 5MB.' });
    }
    
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ success: false, message: 'Too many files. Maximum 3 files per request.' });
    }
    
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ success: false, message: 'Unexpected file field.' });
    }
    
    // File filter errors (MIME type, extension, etc.)
    if (err.message.includes('File type not allowed') || 
        err.message.includes('File extension not allowed') ||
        err.message.includes('Suspicious file name')) {
      return res.status(415).json({ success: false, message: err.message });
    }
    
    // Magic byte validation errors
    if (err.message.includes('mismatch') || err.message.includes('does not match')) {
      return res.status(422).json({ success: false, message: err.message });
    }
    
    // Generic multer error
    return res.status(400).json({ success: false, message: 'File upload error: ' + err.message });
  }
  next();
};

// Upload rate limit: 10 files per hour — user ID preferred, IP fallback via ipKeyGenerator
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req),
  message: { success: false, message: 'Too many upload attempts. Try again later.' },
  standardHeaders: true, legacyHeaders: false,
});

router.post(
  '/doctor-documents',
  protect,
  uploadLimiter,
  validateBody(uploadSchemas.doctorDocuments),
  upload.fields([
    { name: 'degreeCertificate', maxCount: 1 },
    { name: 'registrationProof', maxCount: 1 },
    { name: 'governmentId', maxCount: 1 },
    { name: 'panCard', maxCount: 1 },
    { name: 'selfiePhoto', maxCount: 1 },
  ]),
  handleMulterError,
  async (req, res) => {
    try {
      const { doctorId } = req.body;
      if (!doctorId) return res.status(400).json({ success: false, message: 'doctorId required' });

      const doctor = await Doctor.findById(doctorId);
      if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

      // Authorization: only the linked user or an admin can upload documents for this doctor
      const isAdmin = req.user.role === 'admin';
      const isLinkedDoctor = req.user.role === 'doctor' &&
        req.user.linkedDoctorId?.toString() === doctorId.toString();
      if (!isAdmin && !isLinkedDoctor) {
        return res.status(403).json({ success: false, message: 'Not authorized to upload documents for this doctor' });
      }

      const files = req.files || {};
      const updates = {};

      for (const [fieldName, fileArray] of Object.entries(files)) {
        if (!fileArray?.length) continue;
        const file = fileArray[0];
        logger.info(`UPLOAD_START field=${fieldName} size=${file.size} mime=${file.mimetype} doctor=${doctorId}`);
        const result = await processUpload(file, 'doctor-documents');
        updates[`documents.${fieldName}`] = result.url || result.safeName;
        logger.info(`UPLOAD_OK field=${fieldName} provider=${result.provider} doctor=${doctorId}`);

        // Auto-mark identity verification flags when docs are uploaded
        if (fieldName === 'governmentId' || fieldName === 'panCard') {
          if (fieldName === 'governmentId') updates['identityVerification.aadhaarSubmitted'] = true;
          if (fieldName === 'panCard') updates['identityVerification.panSubmitted'] = true;
        }
        if (fieldName === 'selfiePhoto') updates['identityVerification.selfieSubmitted'] = true;
        if (fieldName === 'degreeCertificate') updates['credentialVerification.degreeVerified'] = false; // pending admin review
        if (fieldName === 'registrationProof') updates['credentialVerification.registrationVerified'] = false; // pending admin review
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ success: false, message: 'No valid files uploaded' });
      }

      await Doctor.findByIdAndUpdate(doctorId, updates);
      return res.json({
        success: true,
        message: 'Documents uploaded successfully. Admin will review within 2-3 business days.',
        data: { uploaded: Object.keys(updates) },
      });
    } catch (err) {
      logger.error('Document upload error: ' + err.message);
      return res.status(400).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'Upload failed. Please try again.' : err.message });
    }
  }
);

router.post(
  '/profile-photo',
  protect,
  uploadLimiter,
  upload.single('photo'),
  handleMulterError,
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
      const result = await processUpload(req.file, 'profile-photos');
      if (req.user.role === 'doctor' && req.user.linkedDoctorId) {
        await Doctor.findByIdAndUpdate(req.user.linkedDoctorId, { photo: result.url || result.safeName });
      }
      return res.json({ success: true, message: 'Photo uploaded.', data: { url: result.url || result.safeName } });
    } catch (err) {
      logger.error('Photo upload error: ' + err.message);
      return res.status(400).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'Upload failed. Please try again.' : err.message });
    }
  }
);

// ─── POST /api/upload/single — generic single file upload ────────────────────
router.post(
  '/single',
  protect,
  uploadLimiter,
  validateBody(uploadSchemas.single),
  upload.single('file'),
  handleMulterError,
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

      // Allowlist folders — prevent arbitrary path injection
      const ALLOWED_FOLDERS = new Set(['uploads', 'profile-photos', 'doctor-documents', 'reports']);
      const requestedFolder = req.body.folder || 'uploads';
      const folder = ALLOWED_FOLDERS.has(requestedFolder) ? requestedFolder : 'uploads';

      const result = await processUpload(req.file, folder);
      return res.json({ success: true, data: { url: result.url || '', provider: result.provider, name: result.safeName } });
    } catch (err) {
      logger.error('Single upload error: ' + err.message);
      return res.status(400).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'Upload failed. Please try again.' : err.message });
    }
  }
);

module.exports = router;
