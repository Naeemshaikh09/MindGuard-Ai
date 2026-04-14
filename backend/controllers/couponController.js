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

    // Atomic check-and-increment — prevents TOCTOU race condition
    // Only increments if usedCount < maxUses (condition evaluated atomically in MongoDB)
    const coupon = await Coupon.findOneAndUpdate(
      {
        code: code.toUpperCase().trim(),
        isActive: true,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
        $expr: { $lt: ['$usedCount', '$maxUses'] },
      },
      { $inc: { usedCount: 1 } },
      { returnDocument: 'after' }
    );

    if (!coupon) {
      // Distinguish between not found and limit reached for better UX
      const exists = await Coupon.findOne({ code: code.toUpperCase().trim(), isActive: true });
      if (!exists) return res.status(404).json({ success: false, message: 'Coupon not found' });
      if (exists.expiresAt && new Date() > exists.expiresAt) {
        return res.status(400).json({ success: false, message: 'This coupon has expired' });
      }
      return res.status(400).json({ success: false, message: 'This coupon has reached its usage limit' });
    }

    return res.json({ success: true, message: 'Coupon applied!' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Admin: POST /api/coupons/create ─────────────────────────────────────────
const createCoupon = async (req, res) => {
  try {
    // Admin-only check
    const ADMIN_ROLES = new Set(['admin', 'super_admin', 'finance_admin', 'developer_ops', 'developer']);
    if (!ADMIN_ROLES.has(req.user?.role) && req.user?.displayName !== process.env.ADMIN_USERNAME) {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    const { code, discountType, discountValue, maxUses, expiresAt, description, minAmount, applicableTo } = req.body;
    if (!code || !discountType || discountValue === undefined || !maxUses) {
      return res.status(400).json({ success: false, message: 'code, discountType, discountValue, and maxUses are required' });
    }
    const coupon = await Coupon.create({ code: code.toUpperCase().trim(), discountType, discountValue, maxUses, expiresAt, description, minAmount, applicableTo });
    return res.status(201).json({ success: true, data: { coupon } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Admin: GET /api/coupons ──────────────────────────────────────────────────
const getCoupons = async (req, res) => {
  try {
    const ADMIN_ROLES = new Set(['admin', 'super_admin', 'finance_admin', 'developer_ops', 'developer']);
    if (!ADMIN_ROLES.has(req.user?.role) && req.user?.displayName !== process.env.ADMIN_USERNAME) {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    const coupons = await Coupon.find().sort('-createdAt').limit(50);
    return res.json({ success: true, data: { coupons } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Admin: PUT /api/coupons/:id ──────────────────────────────────────────────
const updateCoupon = async (req, res) => {
  try {
    const ADMIN_ROLES = new Set(['admin', 'super_admin', 'finance_admin', 'developer_ops', 'developer']);
    if (!ADMIN_ROLES.has(req.user?.role) && req.user?.displayName !== process.env.ADMIN_USERNAME) {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid coupon ID' });
    }
    // Allowlist updatable fields — prevent mass assignment
    const { code, discountType, discountValue, maxUses, expiresAt, description, minAmount, applicableTo, isActive } = req.body;
    const update = {};
    if (code !== undefined) update.code = String(code).toUpperCase().trim();
    if (discountType !== undefined) update.discountType = discountType;
    if (discountValue !== undefined) update.discountValue = Number(discountValue);
    if (maxUses !== undefined) update.maxUses = Number(maxUses);
    if (expiresAt !== undefined) update.expiresAt = expiresAt;
    if (description !== undefined) update.description = description;
    if (minAmount !== undefined) update.minAmount = Number(minAmount);
    if (applicableTo !== undefined) update.applicableTo = applicableTo;
    if (isActive !== undefined) update.isActive = Boolean(isActive);
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, update, { returnDocument: 'after' });
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
    return res.json({ success: true, data: { coupon } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { validateCoupon, applyCoupon, createCoupon, getCoupons, updateCoupon };
