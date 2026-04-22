const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { validateBody, paymentSchemas } = require('../utils/validation');
const { 
  createOrder, 
  verifyPayment, 
  createSubscriptionOrder, 
  razorpayBookingWebhook,
  processRefund,
  generateInvoice,
} = require('../controllers/paymentController');

router.post('/create-order', protect, validateBody(paymentSchemas.createOrder), createOrder);
router.post('/verify', protect, validateBody(paymentSchemas.verify), verifyPayment);
router.post('/subscription/create', protect, createSubscriptionOrder);
router.post('/refund', protect, processRefund);
router.get('/invoice/:bookingId', protect, generateInvoice);
// Razorpay webhook — no auth (signature verified inside handler)
router.post('/webhook', express.raw({ type: 'application/json' }), razorpayBookingWebhook);

module.exports = router;
