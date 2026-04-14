const express = require('express');
const router = express.Router();
const { protect, requireVerifiedDoctor } = require('../middleware/authMiddleware');
const { submitIntake, getIntake, generateIntakeSummary } = require('../controllers/intakeController');

// Intake form routes - ownership checks in controller
// Doctors need verification to access patient intake forms
router.post('/generate', protect, generateIntakeSummary); // AI summary generation
router.post('/:bookingId', protect, submitIntake); // Patient submits intake
router.get('/:bookingId', protect, getIntake); // Get intake (patient or verified doctor)

module.exports = router;
