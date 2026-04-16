const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { validateBody, couponSchemas } = require('../utils/validation');
const { validateCoupon, applyCoupon, createCoupon, getCoupons, updateCoupon } = require('../controllers/couponController');

router.post('/validate', protect, validateBody(couponSchemas.validate), validateCoupon);
router.post('/apply', protect, validateBody(couponSchemas.apply), applyCoupon);
router.post('/create', protect, validateBody(couponSchemas.create), createCoupon);
router.get('/', protect, getCoupons);
router.put('/:id', protect, validateBody(couponSchemas.update), updateCoupon);

module.exports = router;
