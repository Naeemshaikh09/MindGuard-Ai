const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { validateCoupon, applyCoupon, createCoupon, getCoupons, updateCoupon } = require('../controllers/couponController');

router.post('/validate', protect, validateCoupon);
router.post('/apply', protect, applyCoupon);
router.post('/create', protect, createCoupon);
router.get('/', protect, getCoupons);
router.put('/:id', protect, updateCoupon);

module.exports = router;
