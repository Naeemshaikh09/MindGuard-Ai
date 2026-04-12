const Coupon = require('../models/Coupon');

// ─── POST /api/coupons/validate ───────────────────────────────────────────────
const validateCoupon = async (req, res) => {
  try {
    const { code, amount, type = 'booking' } = req.body;
    if (!code) return res.status(400).json({ success: false, message: 'Coupon code required' });

    const coupon = await Coupon.findOne({ code: code.toUpperCase().trim(), isActive: true });
    if (!coupon) return res.status(404).json({ success: false, message: 'Invalid or expired coupon code' });

    if (coupon.expiresAt && new Date() > coupon.expiresAt) {
      return res.status(400).json({ success: false, message: 'This coupon has expired' });
    }
    if (coupon.usedCount >= coupon.maxUses) {
      return res.status(400).json({ success: false, message: 'This coupon has reached its usage limit' });
    }
    if (amount && amount < coupon.minAmount) {
      return res.status(400).json({ success: false, message: `Minimum amount ₹${coupon.minAmount} required for this coupon` });
    }
    if (coupon.applicableTo !== 'both' && coupon.applicableTo !== type) {
      return res.status(400).json({ success: false, message: `This coupon is only valid for ${coupon.applicableTo}s` });
    }

    const discount = coupon.discountType === 'percent'
      ? Math.round((amount || 0) * coupon.discountValue / 100)
      : coupon.discountValue;

    return res.json({
      success: true,
      data: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discount,
        finalAmount: Math.max(0, (amount || 0) - discount),
        description: coupon.description,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/coupons/apply ──────────────────────────────────────────────────
const applyCoupon = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ success: false, message: 'Coupon code required' });
    const coupon = await Coupon.findOne({ code: code.toUpperCase().trim(), isActive: true });
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });

    // Re-validate before applying
    if (coupon.expiresAt && new Date() > coupon.expiresAt) {
      return res.status(400).json({ success: false, message: 'This coupon has expired' });
    }
    if (coupon.usedCount >= coupon.maxUses) {
      return res.status(400).json({ success: false, message: 'This coupon has reached its usage limit' });
    }

    await Coupon.findByIdAndUpdate(coupon._id, { $inc: { usedCount: 1 } });
    return res.json({ success: true, message: 'Coupon applied!' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Admin: POST /api/coupons/create ─────────────────────────────────────────
const createCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.create(req.body);
    return res.status(201).json({ success: true, data: { coupon } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Admin: GET /api/coupons ──────────────────────────────────────────────────
const getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort('-createdAt').limit(50);
    return res.json({ success: true, data: { coupons } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Admin: PUT /api/coupons/:id ──────────────────────────────────────────────
const updateCoupon = async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid coupon ID' });
    }
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
    return res.json({ success: true, data: { coupon } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { validateCoupon, applyCoupon, createCoupon, getCoupons, updateCoupon };
