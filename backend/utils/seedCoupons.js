/**
 * seedCoupons.js — Seed default discount coupons into MongoDB
 *
 * Usage:
 *   node utils/seedCoupons.js
 *
 * Safe to run multiple times — uses upsert so existing coupons are updated,
 * not duplicated.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Coupon = require('../models/Coupon');

const COUPONS = [
  {
    code: 'WELCOME20',
    discountType: 'percent',
    discountValue: 20,
    maxUses: 500,
    minAmount: 0,
    description: '20% off for new users — welcome to MindGuard!',
    applicableTo: 'both',
    expiresAt: new Date('2027-12-31'),
    isActive: true,
  },
  {
    code: 'STUDENT40',
    discountType: 'percent',
    discountValue: 40,
    maxUses: 200,
    minAmount: 0,
    description: '40% off for students — mental health matters in college too',
    applicableTo: 'both',
    expiresAt: new Date('2027-12-31'),
    isActive: true,
  },
  {
    code: 'MENTAL100',
    discountType: 'flat',
    discountValue: 100,
    maxUses: 300,
    minAmount: 299,
    description: '₹100 off — World Mental Health Day special',
    applicableTo: 'both',
    expiresAt: new Date('2027-12-31'),
    isActive: true,
  },
  {
    code: 'FIRSTSESSION',
    discountType: 'percent',
    discountValue: 50,
    maxUses: 1000,
    minAmount: 0,
    description: '50% off your first therapy session',
    applicableTo: 'booking',
    expiresAt: new Date('2027-12-31'),
    isActive: true,
  },
  {
    code: 'CARE50',
    discountType: 'flat',
    discountValue: 500,
    maxUses: 100,
    minAmount: 999,
    description: '₹500 off the Care plan subscription',
    applicableTo: 'subscription',
    expiresAt: new Date('2027-12-31'),
    isActive: true,
  },
  {
    code: 'EARLYBIRD',
    discountType: 'percent',
    discountValue: 30,
    maxUses: 150,
    minAmount: 0,
    description: '30% off for early adopters',
    applicableTo: 'both',
    expiresAt: new Date('2027-06-30'),
    isActive: true,
  },
  {
    code: 'MINDFUL10',
    discountType: 'percent',
    discountValue: 10,
    maxUses: 9999,
    minAmount: 0,
    description: '10% off — always-on mindfulness discount',
    applicableTo: 'both',
    expiresAt: new Date('2028-12-31'),
    isActive: true,
  },
];

async function seedCoupons() {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      console.error('❌ MONGODB_URI not set in .env');
      process.exit(1);
    }

    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(uri);
    console.log('✅ Connected\n');

    let created = 0;
    let updated = 0;

    for (const coupon of COUPONS) {
      const result = await Coupon.findOneAndUpdate(
        { code: coupon.code },
        { $set: coupon },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      // If createdAt equals updatedAt (within 1 second), it was just inserted
      const isNew = Math.abs(result.createdAt - result.updatedAt) < 1000;
      if (isNew) {
        created++;
        console.log(`  ✅ Created: ${coupon.code} — ${coupon.description}`);
      } else {
        updated++;
        console.log(`  🔄 Updated: ${coupon.code} — ${coupon.description}`);
      }
    }

    console.log(`\n✅ Done! ${created} created, ${updated} updated`);
    console.log(`📊 Total coupons in DB: ${await Coupon.countDocuments()}`);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

seedCoupons();
