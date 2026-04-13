const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const { protect } = require('../middleware/authMiddleware');
const { completeSession, generateSummary, getSummary, saveDoctorNotes, getSessionHistory, downloadSessionReport, createDailyRoom } = require('../controllers/sessionController');

// Daily.co room creation is an external API call — limit to 10 per user per hour
const roomCreateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req),
  message: { success: false, message: 'Too many room creation requests. Please try again later.' },
  standardHeaders: true, legacyHeaders: false,
});

router.get('/my-history', protect, getSessionHistory);
router.post('/create-room', protect, roomCreateLimiter, createDailyRoom);
router.post('/:bookingId/complete', protect, completeSession);
router.post('/:bookingId/generate-summary', protect, generateSummary);
router.get('/:bookingId/summary', protect, getSummary);
router.get('/:bookingId/report/download', protect, downloadSessionReport);
router.put('/:bookingId/doctor-notes', protect, saveDoctorNotes);

module.exports = router;
