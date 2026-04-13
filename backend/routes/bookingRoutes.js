const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const {
  createBooking, processPayment, getMyBookings, getBookingById,
  cancelBooking, rescheduleBooking, getInvoice, downloadInvoicePDF,
  getReportStatus, checkSlotAvailability,
} = require('../controllers/bookingController');

// Booking creation: max 5 per user per hour
const bookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.user?._id?.toString() || ipKeyGenerator(req),
  message: { success: false, message: 'Too many booking attempts. Please try again later.' },
  standardHeaders: true, legacyHeaders: false,
});

router.post('/create', protect, bookingLimiter, createBooking);
router.post('/:id/pay', protect, processPayment);
router.get('/my', protect, getMyBookings);
router.get('/check-slot', protect, checkSlotAvailability);
// MUST be before /:id routes — report-status/:jobId would otherwise match /:id
router.get('/report-status/:jobId', protect, getReportStatus);
router.get('/:id/invoice/download', protect, downloadInvoicePDF);
router.get('/:id/invoice', protect, getInvoice);
router.get('/:id', protect, getBookingById);
router.put('/:id/cancel', protect, cancelBooking);
router.put('/:id/reschedule', protect, rescheduleBooking);

module.exports = router;
