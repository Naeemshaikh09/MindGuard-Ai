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
    const { bookingId, discountAmount = 0 } = req.body;
    const booking = await Booking.findOne({ _id: bookingId, userId: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (booking.paymentStatus === 'paid') return res.json({ success: true, message: 'Already paid', alreadyPaid: true });

    const razorpay = getRazorpay();
    const discountedAmount = Math.max(0, booking.amount - Number(discountAmount));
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
        },
      });
    }

    const order = await razorpay.orders.create({
      amount: totalWithGST * 100,
      currency: 'INR',
      receipt: booking.invoiceId,
      notes: { bookingId, userId: req.user._id.toString(), discountAmount: String(discountAmount) },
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

    // Mark booking as paid
    await Booking.findByIdAndUpdate(bookingId, {
      paymentStatus: 'paid',
      paymentMethod: isMock ? 'mock' : 'razorpay',
      paymentId: razorpay_payment_id || `mock_${Date.now()}`,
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

module.exports = { createOrder, verifyPayment, createSubscriptionOrder };
