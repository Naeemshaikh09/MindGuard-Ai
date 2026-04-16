const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const { protect, requireVerifiedDoctor } = require('../middleware/authMiddleware');
const { require2FAForDoctor } = require('../middleware/require2FAForDoctor');
const { validateBody } = require('../utils/validation');
const { sessionSchemas } = require('../utils/validation');
const { completeSession, generateSummary, getSummary, saveDoctorNotes, getSessionHistory, downloadSessionReport, createDailyRoom } = require('../controllers/sessionController');

// Daily.co room creation is an external API call — limit to 10 per user per hour
const roomCreateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req),
  message: { success: false, message: 'Too many room creation requests. Please try again later.' },
  standardHeaders: true, legacyHeaders: false,
});

// Session history and room creation - available to all authenticated users
router.get('/my-history', protect, require2FAForDoctor, getSessionHistory);
router.post('/create-room', protect, require2FAForDoctor, roomCreateLimiter, validateBody(sessionSchemas.create), createDailyRoom);

// Session completion and summary - doctors need verification and 2FA to complete sessions
router.post('/:bookingId/complete', protect, require2FAForDoctor, completeSession); // Ownership check in controller
router.post('/:bookingId/generate-summary', protect, require2FAForDoctor, generateSummary); // Ownership check in controller
router.get('/:bookingId/summary', protect, require2FAForDoctor, getSummary); // Ownership check in controller
router.get('/:bookingId/report/download', protect, require2FAForDoctor, downloadSessionReport); // Ownership check in controller

// Doctor notes - only verified doctors with 2FA can save notes
router.put('/:bookingId/doctor-notes', protect, require2FAForDoctor, saveDoctorNotes); // Ownership check in controller

module.exports = router;
