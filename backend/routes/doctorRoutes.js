const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const rateLimit = require('express-rate-limit');
const { validateBody, doctorSchemas } = require('../utils/validation');
const {
  getDoctors, getDoctorById, getDoctorSlots,
  registerDoctor, addReview, matchDoctors, getDoctorCompleteness,
  getNextAvailableSlots, getSearchSuggestions,
  getAvailableDates, getSlotsEnhanced,
  setWeeklySchedule, addException, removeException,
  getAvailabilitySettings, bulkUpdateSlots,
  getSmartMatches, getMatchExplanation,
} = require('../controllers/doctorController');

// Doctor registration: 3 per IP per day
const doctorRegisterLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  max: 3,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many registration attempts. Try again tomorrow.' },
  standardHeaders: true, legacyHeaders: false,
});

// Review: 3 per user per hour — IP-based rate limiting
const reviewLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many review attempts.' },
  standardHeaders: true, legacyHeaders: false,
});

// v2 arch: GET /doctors — 300 per 15 min per IP
const doctorsListLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many requests. Please slow down.' },
  standardHeaders: true, legacyHeaders: false,
});

// Public
router.get('/', doctorsListLimiter, getDoctors);
router.get('/search-suggestions', getSearchSuggestions);
router.get('/match', protect, matchDoctors);
router.get('/smart-match', protect, getSmartMatches);
router.get('/match-explanation/:doctorId', protect, getMatchExplanation);
router.get('/:id', getDoctorById);
// Enhanced slot endpoints
router.get('/:id/available-dates', getAvailableDates);
router.get('/:id/slots', getSlotsEnhanced); // Enhanced version with metadata

// Legacy endpoints (keep for backward compatibility)
router.get('/:id/slots-legacy', getDoctorSlots);
router.get('/:id/next-slots', getNextAvailableSlots);
// Completeness is doctor-only — requires auth (only the doctor checks their own profile)
router.get('/:id/completeness', protect, getDoctorCompleteness);

// Auth required
router.post('/register', doctorRegisterLimiter, validateBody(doctorSchemas.register), registerDoctor);
router.post('/:id/review', protect, reviewLimiter, addReview);

// Doctor Availability Management (requires doctor authentication)
const { requireVerifiedDoctor } = require('../middleware/doctorMiddleware');
router.put('/availability/schedule', requireVerifiedDoctor, setWeeklySchedule);
router.post('/availability/exception', requireVerifiedDoctor, addException);
router.delete('/availability/exception/:date', requireVerifiedDoctor, removeException);
router.get('/availability/settings', requireVerifiedDoctor, getAvailabilitySettings);
router.put('/availability/bulk-update', requireVerifiedDoctor, bulkUpdateSlots);

module.exports = router;
