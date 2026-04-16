const express = require('express');
const router = express.Router();
const { protect, requireVerifiedDoctor } = require('../middleware/authMiddleware');
const { require2FAForDoctor } = require('../middleware/require2FAForDoctor');
const { validateBody } = require('../utils/validation');
const { intakeSchemas } = require('../utils/validation');
const { submitIntake, getIntake, generateIntakeSummary } = require('../controllers/intakeController');

// Intake form routes - ownership checks in controller
// Doctors need verification and 2FA to access patient intake forms
router.post('/generate', protect, require2FAForDoctor, validateBody(intakeSchemas.generateSummary), generateIntakeSummary); // AI summary generation
router.post('/:bookingId', protect, validateBody(intakeSchemas.submit), submitIntake); // Patient submits intake
router.get('/:bookingId', protect, require2FAForDoctor, getIntake); // Get intake (patient or verified doctor with 2FA)

module.exports = router;
