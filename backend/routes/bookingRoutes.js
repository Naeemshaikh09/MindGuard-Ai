const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { require2FAForDoctor } = require('../middleware/require2FAForDoctor');
const rateLimit = require('express-rate-limit');
const { validateBody, bookingSchemas } = require('../utils/validation');
const {
  createBooking, processPayment, getMyBookings, getBookingById,
  cancelBooking, rescheduleBooking, getInvoice, downloadInvoicePDF,
  getReportStatus, checkSlotAvailability, savePreSessionData, emailInvoice,
} = require('../controllers/bookingController');

// Booking creation: max 5 per IP per hour
const bookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many booking attempts. Please try again later.' },
  standardHeaders: true, legacyHeaders: false,
});

router.post('/create', protect, bookingLimiter, validateBody(bookingSchemas.create), createBooking);
router.post('/:id/pay', protect, processPayment);
router.get('/my', protect, require2FAForDoctor, getMyBookings);
router.get('/check-slot', protect, checkSlotAvailability);
// MUST be before /:id routes — report-status/:jobId would otherwise match /:id
router.get('/report-status/:jobId', protect, require2FAForDoctor, getReportStatus);
router.get('/:id/invoice/download', protect, require2FAForDoctor, downloadInvoicePDF);
router.get('/:id/invoice', protect, require2FAForDoctor, getInvoice);
router.post('/:id/email-invoice', protect, emailInvoice);
router.get('/:id', protect, require2FAForDoctor, getBookingById);
router.post('/:id/pre-session', protect, savePreSessionData);
router.put('/:id/cancel', protect, require2FAForDoctor, validateBody(bookingSchemas.cancel), cancelBooking);
router.put('/:id/reschedule', protect, require2FAForDoctor, validateBody(bookingSchemas.reschedule), rescheduleBooking);

module.exports = router;
