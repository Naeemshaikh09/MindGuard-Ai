const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const { protect, requireVerifiedDoctor } = require('../middleware/authMiddleware');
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
router.get('/my-history', protect, getSessionHistory);
router.post('/create-room', protect, roomCreateLimiter, createDailyRoom);

// Session completion and summary - doctors need verification to complete sessions
router.post('/:bookingId/complete', protect, completeSession); // Ownership check in controller
router.post('/:bookingId/generate-summary', protect, generateSummary); // Ownership check in controller
router.get('/:bookingId/summary', protect, getSummary); // Ownership check in controller
router.get('/:bookingId/report/download', protect, downloadSessionReport); // Ownership check in controller

// Doctor notes - only verified doctors can save notes
router.put('/:bookingId/doctor-notes', protect, saveDoctorNotes); // Ownership check in controller

module.exports = router;
