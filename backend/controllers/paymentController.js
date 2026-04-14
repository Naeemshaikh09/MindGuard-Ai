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

module.exports = { createOrder, verifyPayment, createSubscriptionOrder, razorpayBookingWebhook };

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
