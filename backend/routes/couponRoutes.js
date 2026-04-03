const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { validateCoupon, applyCoupon, createCoupon, getCoupons } = require('../controllers/couponController');

router.post('/validate', protect, validateCoupon);
router.post('/apply', protect, applyCoupon);
router.post('/create', protect, createCoupon);
router.get('/', protect, getCoupons);
router.put('/:id', protect, async (req, res) => {
  try {
    const Coupon = require('../models/Coupon');
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
    return res.json({ success: true, data: { coupon } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
