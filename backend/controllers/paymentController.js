const Booking = require('../models/Booking');
const crypto = require('crypto');

function getRazorpay() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return null;
  const Razorpay = require('razorpay');
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

// ─── POST /api/payments/create-order ─────────────────────────────────────────
const createOrder = async (req, res) => {
  try {
    const { bookingId, couponCode } = req.body;
    const booking = await Booking.findOne({ _id: bookingId, userId: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (booking.paymentStatus === 'paid') return res.json({ success: true, message: 'Already paid', alreadyPaid: true });

    // Block payment attempts on abuse-flagged bookings (spec task 25.1)
    if (booking.paymentAbuseFlagged) {
      return res.status(400).json({ success: false, message: 'Payment attempts blocked for this booking due to repeated failures.' });
    }

    const razorpay = getRazorpay();

    // Server-side coupon validation — never trust client discount amount (spec req 7.4)
    let validatedDiscount = 0;
    let appliedCouponCode = '';
    if (couponCode) {
      const Coupon = require('../models/Coupon');
      const coupon = await Coupon.findOne({
        code: couponCode.toUpperCase().trim(),
        isActive: true,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
      });
      if (!coupon) {
        return res.status(400).json({ success: false, message: 'Invalid or expired coupon code' });
      }
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        return res.status(400).json({ success: false, message: 'Coupon usage limit reached' });
      }
      // Recalculate discount server-side — never use clientDiscount
      if (coupon.discountType === 'percentage') {
        validatedDiscount = Math.round(booking.amount * (coupon.discountValue / 100));
      } else {
        validatedDiscount = Math.min(coupon.discountValue, booking.amount);
      }
      appliedCouponCode = coupon.code;
      await Coupon.findByIdAndUpdate(coupon._id, { $inc: { usedCount: 1 } });
    }

    const discountedAmount = Math.max(0, booking.amount - validatedDiscount);
    const gstAmount = Math.round(discountedAmount * 0.18);
    const totalWithGST = discountedAmount + gstAmount;

    // Mock order if Razorpay not configured
    if (!razorpay) {
      // Store order details on booking even in mock mode
      await Booking.findByIdAndUpdate(bookingId, {
        razorpayOrderId: `mock_order_${Date.now()}`,
        couponCode: appliedCouponCode,
        discountAmount: validatedDiscount,
        gstAmount,
        totalAmount: totalWithGST,
      });
      return res.json({
        success: true,
        data: {
          orderId: `mock_order_${Date.now()}`,
          amount: totalWithGST * 100,
          currency: 'INR',
          keyId: 'mock_key',
          isMock: true,
          discountApplied: validatedDiscount,
        },
      });
    }

    const order = await razorpay.orders.create({
      amount: totalWithGST * 100,
      currency: 'INR',
      receipt: booking.invoiceId,
      notes: { bookingId, userId: req.user._id.toString(), discountAmount: String(validatedDiscount) },
    });

    // Persist order details on booking (spec req 7.9 — invoiceId already set at creation)
    await Booking.findByIdAndUpdate(bookingId, {
      razorpayOrderId: order.id,
      couponCode: appliedCouponCode,
      discountAmount: validatedDiscount,
      gstAmount,
      totalAmount: totalWithGST,
    });

    return res.json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        isMock: false,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/payments/verify ────────────────────────────────────────────────
const verifyPayment = async (req, res) => {
  try {
    const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature, isMock, method } = req.body;

    const booking = await Booking.findOne({ _id: bookingId, userId: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (booking.paymentStatus === 'paid') return res.json({ success: true, message: 'Already paid' });

    if (!isMock && process.env.RAZORPAY_KEY_SECRET) {
      // Validate that the order ID matches what we created — prevents cross-booking payment injection
      if (booking.razorpayOrderId && booking.razorpayOrderId !== razorpay_order_id) {
        return res.status(400).json({ success: false, message: 'Order ID mismatch. Payment verification failed.' });
      }

      // Verify HMAC signature
      const body = `${razorpay_order_id}|${razorpay_payment_id}`;
      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body)
        .digest('hex');

      if (expectedSig !== razorpay_signature) {
        return res.status(400).json({ success: false, message: 'Payment verification failed' });
      }
    }

    // Atomic update — use $set with condition to prevent race condition double-payment
    const updated = await Booking.findOneAndUpdate(
      { _id: bookingId, userId: req.user._id, paymentStatus: { $ne: 'paid' } },
      {
        paymentStatus: 'paid',
        paymentMethod: isMock ? (method || 'mock') : 'razorpay',
        paymentId: razorpay_payment_id || `mock_${Date.now()}`,
        $set: { status: booking.status === 'draft' ? 'upcoming' : booking.status },
      },
      { returnDocument: 'after' }
    );

    if (!updated) {
      // Another request already processed this payment
      return res.json({ success: true, message: 'Payment already processed.' });
    }

    // Update doctor payout ledger
    const Doctor = require('../models/Doctor');
    const net = Math.round(booking.amount * 0.8);
    const commission = Math.round(booking.amount * 0.2);
    await Doctor.findByIdAndUpdate(booking.doctorId, {
      $inc: {
        'payoutLedger.totalGross': booking.amount,
        'payoutLedger.totalNet': net,
        'payoutLedger.totalCommission': commission,
        'payoutLedger.pendingPayout': net,
      },
    });

    return res.json({ success: true, message: 'Payment verified successfully!' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/payments/subscription/create ───────────────────────────────────
const createSubscriptionOrder = async (req, res) => {
  try {
    const { plan, billingCycle = 'monthly' } = req.body;
    const PLAN_AMOUNTS = { plus: 299, care: 999 };
    const amount = PLAN_AMOUNTS[plan];
    if (!amount) return res.status(400).json({ success: false, message: 'Invalid plan' });

    const finalAmount = billingCycle === 'annual' ? Math.round(amount * 12 * 0.8) : amount;

    const razorpay = getRazorpay();
    if (!razorpay) {
      return res.json({
        success: true,
        data: { orderId: `mock_sub_${Date.now()}`, amount: finalAmount * 100, currency: 'INR', keyId: 'mock_key', isMock: true },
      });
    }

    const order = await razorpay.orders.create({
      amount: finalAmount * 100,
      currency: 'INR',
      receipt: `sub_${req.user._id}_${Date.now()}`,
      notes: { userId: req.user._id.toString(), plan, billingCycle },
    });

    return res.json({
      success: true,
      data: { orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID, isMock: false },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/payments/refund ────────────────────────────────────────────────
const processRefund = async (req, res) => {
  try {
    const { bookingId, reason } = req.body;
    
    // Verify booking belongs to user or is admin
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Check authorization
    const isAdmin = req.user.role === 'admin' || req.user.role === 'super_admin';
    const isOwner = booking.userId.toString() === req.user._id.toString();
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    // Check if already refunded
    if (booking.paymentStatus === 'refunded') {
      return res.json({ success: true, message: 'Already refunded' });
    }

    // Check if payment was made
    if (booking.paymentStatus !== 'paid') {
      return res.status(400).json({ success: false, message: 'No payment to refund' });
    }

    const razorpay = getRazorpay();
    
    // Calculate refund amount based on cancellation policy
    const now = new Date();
    const sessionDate = new Date(booking.date);
    const hoursUntilSession = (sessionDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    let refundPercentage = 0;
    if (hoursUntilSession >= 24) {
      refundPercentage = 100; // Full refund
    } else if (hoursUntilSession >= 12) {
      refundPercentage = 50; // 50% refund
    } else {
      refundPercentage = 0; // No refund
    }

    const refundAmount = Math.round((booking.totalAmount || booking.amount) * (refundPercentage / 100));

    if (refundAmount === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'No refund available. Cancellation is less than 12 hours before session.' 
      });
    }

    // Process refund via Razorpay
    if (razorpay && booking.paymentId && !booking.paymentId.startsWith('mock_')) {
      const refund = await razorpay.payments.refund(booking.paymentId, {
        amount: refundAmount * 100, // Convert to paise
        notes: {
          bookingId: booking._id.toString(),
          reason: reason || 'User cancellation',
        },
      });

      // Update booking
      await Booking.findByIdAndUpdate(bookingId, {
        paymentStatus: 'refunded',
        refundAmount,
        refundId: refund.id,
        refundReason: reason || 'User cancellation',
        refundedAt: new Date(),
      });
    } else {
      // Mock refund
      await Booking.findByIdAndUpdate(bookingId, {
        paymentStatus: 'refunded',
        refundAmount,
        refundId: `mock_refund_${Date.now()}`,
        refundReason: reason || 'User cancellation',
        refundedAt: new Date(),
      });
    }

    // Update doctor payout ledger
    const Doctor = require('../models/Doctor');
    const net = Math.round(refundAmount * 0.8);
    const commission = Math.round(refundAmount * 0.2);
    await Doctor.findByIdAndUpdate(booking.doctorId, {
      $inc: {
        'payoutLedger.totalGross': -refundAmount,
        'payoutLedger.totalNet': -net,
        'payoutLedger.totalCommission': -commission,
        'payoutLedger.pendingPayout': -net,
      },
    });

    // Create notification
    const { createNotification } = require('./notificationController');
    await createNotification(
      booking.userId,
      'system',
      'Refund Processed',
      `Your refund of ₹${refundAmount} has been initiated. It will reflect in 5-7 business days.`,
      `/bookings/${bookingId}`
    );

    // Audit log
    const AuditLog = require('../models/AuditLog');
    await AuditLog.create({
      userId: req.user._id,
      action: 'refund_processed',
      resource: 'booking',
      resourceId: bookingId,
      metadata: { refundAmount, refundPercentage, reason },
    });

    return res.json({
      success: true,
      message: 'Refund processed successfully',
      data: { refundAmount, refundPercentage },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/payments/invoice/:bookingId ─────────────────────────────────────
const generateInvoice = async (req, res) => {
  try {
    const { bookingId } = req.params;
    
    const booking = await Booking.findById(bookingId)
      .populate('userId', 'displayName email phone')
      .populate('doctorId', 'name email phone');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Check authorization
    const isAdmin = req.user.role === 'admin' || req.user.role === 'super_admin';
    const isOwner = booking.userId._id.toString() === req.user._id.toString();
    const isDoctor = booking.doctorId._id.toString() === req.user._id.toString();
    
    if (!isAdmin && !isOwner && !isDoctor) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    // Generate PDF invoice
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 50 });

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Invoice-${booking.invoiceId}.pdf`);

    // Pipe PDF to response
    doc.pipe(res);

    // Header
    doc.fontSize(20).text('MindGuard Care', { align: 'center' });
    doc.fontSize(10).text('Mental Health & Wellness Platform', { align: 'center' });
    doc.moveDown();

    // Invoice details
    doc.fontSize(16).text('INVOICE', { align: 'center', underline: true });
    doc.moveDown();

    doc.fontSize(10);
    doc.text(`Invoice ID: ${booking.invoiceId}`);
    doc.text(`Date: ${new Date(booking.createdAt).toLocaleDateString('en-IN')}`);
    doc.text(`Payment Status: ${booking.paymentStatus.toUpperCase()}`);
    doc.moveDown();

    // Customer details
    doc.fontSize(12).text('Bill To:', { underline: true });
    doc.fontSize(10);
    doc.text(`Name: ${booking.userId.displayName}`);
    doc.text(`Email: ${booking.userId.email || 'N/A'}`);
    doc.text(`Phone: ${booking.userId.phone || 'N/A'}`);
    doc.moveDown();

    // Service details
    doc.fontSize(12).text('Service Details:', { underline: true });
    doc.fontSize(10);
    doc.text(`Therapist: ${booking.doctorId.name}`);
    doc.text(`Session Date: ${new Date(booking.date).toLocaleDateString('en-IN')}`);
    doc.text(`Session Time: ${booking.time}`);
    doc.text(`Duration: ${booking.duration} minutes`);
    doc.text(`Mode: ${booking.mode.toUpperCase()}`);
    doc.moveDown();

    // Payment breakdown
    doc.fontSize(12).text('Payment Breakdown:', { underline: true });
    doc.fontSize(10);
    doc.text(`Session Fee: ₹${booking.amount}`);
    if (booking.discountAmount > 0) {
      doc.text(`Discount (${booking.couponCode}): -₹${booking.discountAmount}`);
    }
    if (booking.gstAmount > 0) {
      doc.text(`GST (18%): ₹${booking.gstAmount}`);
    }
    doc.fontSize(12).text(`Total Amount: ₹${booking.totalAmount || booking.amount}`, { bold: true });
    doc.moveDown();

    if (booking.paymentStatus === 'refunded' && booking.refundAmount) {
      doc.fontSize(10).fillColor('red');
      doc.text(`Refund Amount: ₹${booking.refundAmount}`);
      doc.text(`Refund Date: ${new Date(booking.refundedAt).toLocaleDateString('en-IN')}`);
      doc.fillColor('black');
      doc.moveDown();
    }

    // Footer
    doc.fontSize(8).text('Thank you for choosing MindGuard Care!', { align: 'center' });
    doc.text('For support, contact: support@mindguard.ai', { align: 'center' });

    // Finalize PDF
    doc.end();
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { 
  createOrder, 
  verifyPayment, 
  createSubscriptionOrder, 
  razorpayBookingWebhook,
  processRefund,
  generateInvoice,
};

// ─── POST /api/payments/webhook ───────────────────────────────────────────────
// Handles Razorpay payment.authorized and payment.failed events for bookings
async function razorpayBookingWebhook(req, res) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';

    // Verify webhook signature using RAW body (express.raw() must be used for this route)
    // If express.json() runs first, the raw body is consumed and HMAC will always fail
    if (secret) {
      const signature = req.headers['x-razorpay-signature'];
      // req.body is a Buffer when express.raw() is used
      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
      const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
      if (signature !== expected) {
        const AuditLog = require('../models/AuditLog');
        AuditLog.create({
          action: 'webhook_invalid_signature',
          resource: 'payment',
          ipAddress: req.ip,
          metadata: { receivedSig: signature?.slice(0, 16) },
        }).catch(() => {});
        return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
      }
    }

    // Parse body — Buffer when express.raw() is used, object when express.json() ran
    const payload = Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString()) : req.body;
    const { event } = payload;
    const logger = require('../utils/logger');
    const redis = require('../utils/redisClient');
    logger.info(`Razorpay booking webhook: ${event}`);

    if (event === 'payment.authorized' || event === 'payment.captured') {
      const payment = payload?.payload?.payment?.entity;
      const bookingId = payment?.notes?.bookingId;
      if (bookingId && payment?.id) {
        // Idempotency — check AuditLog for duplicate webhook processing
        const AuditLog = require('../models/AuditLog');
        const alreadyProcessed = await AuditLog.findOne({
          action: 'payment_webhook_processed',
          'metadata.paymentId': payment.id,
        });
        if (alreadyProcessed) {
          logger.info(`Webhook duplicate skipped: paymentId=${payment.id}`);
          return res.json({ success: true });
        }

        const booking = await Booking.findOneAndUpdate(
          { _id: bookingId, paymentStatus: { $ne: 'paid' } },
          { paymentStatus: 'paid', paymentMethod: 'razorpay', paymentId: payment.id, $set: { status: 'upcoming' } },
          { returnDocument: 'after' }
        );

        if (booking) {
          const Doctor = require('../models/Doctor');
          const net = Math.round(booking.amount * 0.8);
          const commission = Math.round(booking.amount * 0.2);
          await Doctor.findByIdAndUpdate(booking.doctorId, {
            $inc: {
              'payoutLedger.totalGross': booking.amount,
              'payoutLedger.totalNet': net,
              'payoutLedger.totalCommission': commission,
              'payoutLedger.pendingPayout': net,
            },
          });
          await AuditLog.create({
            action: 'payment_webhook_processed',
            resource: 'booking',
            resourceId: bookingId,
            metadata: { paymentId: payment.id, event },
          }).catch(() => {});
          logger.info(`Booking ${bookingId} marked paid via webhook paymentId=${payment.id}`);
        }
      }
    }

    if (event === 'payment.failed') {
      const payment = payload?.payload?.payment?.entity;
      const bookingId = payment?.notes?.bookingId;
      if (bookingId) {
        await Booking.findByIdAndUpdate(bookingId, { $inc: { paymentFailureCount: 1 } });

        // Redis-backed failure counter (spec task 25.1) — replaces in-process waf.paymentFailureCounts
        const failKey = `payment_fail:${bookingId}`;
        const failures = await redis.incr(failKey);
        await redis.expire(failKey, 86400); // 24-hour TTL

        if (failures >= 3) {
          logger.warn(`PAYMENT_ABUSE bookingId=${bookingId} failures=${failures}`);
          await Booking.findByIdAndUpdate(bookingId, { paymentAbuseFlagged: true });
          const AuditLog = require('../models/AuditLog');
          AuditLog.create({
            action: 'payment_abuse_flag',
            resource: 'booking',
            resourceId: bookingId,
            metadata: { failures, paymentId: payment?.id },
          }).catch(() => {});
        }
        logger.warn(`Booking ${bookingId} payment failed via webhook (total failures: ${failures})`);
      }
    }

    if (event === 'refund.processed') {
      const refund = payload?.payload?.refund?.entity;
      const paymentId = refund?.payment_id;
      if (paymentId) {
        // Idempotency check for refunds (spec task 11.1)
        const AuditLog = require('../models/AuditLog');
        const alreadyProcessed = await AuditLog.findOne({
          action: 'refund_webhook_processed',
          'metadata.refundId': refund.id,
        });
        if (alreadyProcessed) {
          logger.info(`Refund webhook duplicate skipped: refundId=${refund.id}`);
          return res.json({ success: true });
        }

        const booking = await Booking.findOneAndUpdate(
          { paymentId },
          { paymentStatus: 'refunded', status: 'cancelled' },
          { returnDocument: 'after' }
        );
        if (booking) {
          const Doctor = require('../models/Doctor');
          const net = Math.round(booking.amount * 0.8);
          const commission = Math.round(booking.amount * 0.2);
          await Doctor.findByIdAndUpdate(booking.doctorId, {
            $inc: {
              'payoutLedger.totalGross': -booking.amount,
              'payoutLedger.totalNet': -net,
              'payoutLedger.totalCommission': -commission,
              'payoutLedger.pendingPayout': -net,
            },
          });

          await AuditLog.create({
            action: 'refund_webhook_processed',
            resource: 'booking',
            resourceId: booking._id,
            metadata: { refundId: refund.id, paymentId },
          }).catch(() => {});

          const { createNotification } = require('../controllers/notificationController');
          createNotification(
            booking.userId,
            'system',
            'Refund Processed',
            `Your refund of ₹${booking.amount} for the cancelled session has been processed. It will reflect in 5-7 business days.`,
            `/bookings/${booking._id}/invoice`
          ).catch(() => {});

          setImmediate(async () => {
            try {
              const User = require('../models/User');
              const user = await User.findById(booking.userId).select('email displayName').lean();
              if (user?.email) {
                const { isEmailConfigured } = require('../utils/emailService');
                if (isEmailConfigured()) {
                  const nodemailer = require('nodemailer');
                  const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD } });
                  const safeName = String(user.displayName || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
                  await transporter.sendMail({
                    from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
                    to: user.email,
                    subject: 'Refund Processed — MindGuard Care',
                    html: `<p>Hi ${safeName},</p><p>Your refund of <strong>₹${booking.amount}</strong> has been processed. It will reflect in your account within 5-7 business days.</p><p>MindGuard Care Team</p>`,
                  });
                }
              }
            } catch { /* non-blocking */ }
          });

          logger.info(`Refund processed for booking ${booking._id}, payout ledger reversed`);
        }
      }
    }

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
