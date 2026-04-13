const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  discountType: { type: String, enum: ['percent', 'flat'], default: 'percent' },
  discountValue: { type: Number, required: true }, // % or ₹
  maxUses: { type: Number, default: 100 },
  usedCount: { type: Number, default: 0 },
  minAmount: { type: Number, default: 0 }, // minimum booking amount
  expiresAt: { type: Date },
  isActive: { type: Boolean, default: true },
  description: { type: String, default: '' },
  applicableTo: { type: String, enum: ['booking', 'subscription', 'both'], default: 'both' },
}, { timestamps: true });

// code unique index is created by unique:true in schema definition
// Compound index for coupon lookup in paymentController (isActive + expiresAt)
couponSchema.index({ isActive: 1, expiresAt: 1 });
couponSchema.index({ code: 1, isActive: 1 }); // fast lookup by code
module.exports = mongoose.model('Coupon', couponSchema);
