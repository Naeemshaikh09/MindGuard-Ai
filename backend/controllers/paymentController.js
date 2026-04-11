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
    const { bookingId, couponCode, discountAmount: clientDiscount = 0 } = req.body;
    const booking = await Booking.findOne({ _id: bookingId, userId: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (booking.paymentStatus === 'paid') return res.json({ success: true, message: 'Already paid', alreadyPaid: true });

    const razorpay = getRazorpay();

    // Validate coupon if provided
    let validatedDiscount = 0;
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
      // Calculate discount
      if (coupon.discountType === 'percentage') {
        validatedDiscount = Math.round(booking.amount * (coupon.discountValue / 100));
      } else {
        validatedDiscount = Math.min(coupon.discountValue, booking.amount);
      }
      // Increment usage
      await Coupon.findByIdAndUpdate(coupon._id, { $inc: { usedCount: 1 } });
    }

    const discountedAmount = Math.max(0, booking.amount - validatedDiscount);
    const totalWithGST = Math.round(discountedAmount * 1.18);

    // Mock order if Razorpay not configured
    if (!razorpay) {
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
    const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature, isMock } = req.body;

    const booking = await Booking.findOne({ _id: bookingId, userId: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    if (!isMock && process.env.RAZORPAY_KEY_SECRET) {
      // Verify signature
      const body = `${razorpay_order_id}|${razorpay_payment_id}`;
      const expectedSig = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body)
        .digest('hex');

      if (expectedSig !== razorpay_signature) {
        return res.status(400).json({ success: false, message: 'Payment verification failed' });
      }
    }

    // Mark booking as paid and promote draft → upcoming
    await Booking.findByIdAndUpdate(bookingId, {
      paymentStatus: 'paid',
      paymentMethod: isMock ? 'mock' : 'razorpay',
      paymentId: razorpay_payment_id || `mock_${Date.now()}`,
      $set: { status: booking.status === 'draft' ? 'upcoming' : booking.status },
    });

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
    const crypto = require('crypto');
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';

    // Verify webhook signature
    if (secret) {
      const signature = req.headers['x-razorpay-signature'];
      const body = JSON.stringify(req.body);
      const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
      if (signature !== expected) {
        return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
      }
    }

    const { event, payload } = req.body;
    const logger = require('../utils/logger');
    logger.info(`Razorpay booking webhook: ${event}`);

    if (event === 'payment.authorized' || event === 'payment.captured') {
      const payment = payload?.payment?.entity;
      const bookingId = payment?.notes?.bookingId;
      if (bookingId && payment?.id) {
        // v2 arch: idempotency — check AuditLog for duplicate webhook processing
        const AuditLog = require('../models/AuditLog');
        const alreadyProcessed = await AuditLog.findOne({
          action: 'payment_webhook_processed',
          'metadata.paymentId': payment.id,
        });
        if (alreadyProcessed) {
          logger.info(`Webhook duplicate skipped: paymentId=${payment.id}`);
          return res.json({ success: true });
        }

        // Atomic update — only marks paid if not already paid (prevents double-processing)
        // Also promotes draft → upcoming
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
          // Log for deduplication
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
      const payment = payload?.payment?.entity;
      const bookingId = payment?.notes?.bookingId;
      if (bookingId) {
        await Booking.findByIdAndUpdate(bookingId, { paymentStatus: 'failed' });

        // v2 arch: payment abuse — track failure count per booking
        const waf = require('../middleware/waf');
        const failKey = `booking:${bookingId}`;
        const failures = (waf.paymentFailureCounts.get(failKey) || 0) + 1;
        waf.paymentFailureCounts.set(failKey, failures);
        if (failures >= 3) {
          logger.warn(`PAYMENT_ABUSE bookingId=${bookingId} failures=${failures}`);
          // Mark booking as blocked from further payment attempts
          await Booking.findByIdAndUpdate(bookingId, { paymentStatus: 'failed' });
          const AuditLog = require('../models/AuditLog');
          AuditLog.create({
            action: 'payment_abuse_flag',
            resource: 'booking',
            resourceId: bookingId,
            metadata: { failures, paymentId: payment?.id },
          }).catch(() => {});
        }
        logger.warn(`Booking ${bookingId} payment failed via webhook`);
      }
    }

    if (event === 'refund.processed') {
      const refund = payload?.refund?.entity;
      const paymentId = refund?.payment_id;
      if (paymentId) {
        const booking = await Booking.findOneAndUpdate(
          { paymentId },
          { paymentStatus: 'refunded', status: 'cancelled' },
          { returnDocument: 'after' }
        );
        // Reverse doctor payout ledger on refund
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

          // v2 arch: notify user via in-app notification + email
          const { createNotification } = require('../controllers/notificationController');
          createNotification(
            booking.userId,
            'system',
            'Refund Processed',
            `Your refund of ₹${booking.amount} for the cancelled session has been processed. It will reflect in 5-7 business days.`,
            `/bookings/${booking._id}/invoice`
          ).catch(() => {});

          // Async email notification
          setImmediate(async () => {
            try {
              const User = require('../models/User');
              const user = await User.findById(booking.userId).select('email displayName').lean();
              if (user?.email) {
                const { isEmailConfigured } = require('../utils/emailService');
                if (isEmailConfigured()) {
                  const nodemailer = require('nodemailer');
                  const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD } });
                  await transporter.sendMail({
                    from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
                    to: user.email,
                    subject: 'Refund Processed — MindGuard Care',
                    html: `<p>Hi ${user.displayName},</p><p>Your refund of <strong>₹${booking.amount}</strong> has been processed. It will reflect in your account within 5-7 business days.</p><p>MindGuard Care Team</p>`,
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
