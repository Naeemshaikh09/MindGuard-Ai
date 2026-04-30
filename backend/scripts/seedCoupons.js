const mongoose = require('mongoose');
const Coupon = require('../models/Coupon');
require('dotenv').config();

const COUPONS = [
  {
    code: 'WELCOME20',
    discountType: 'percent',
    discountValue: 20,
    maxUses: 1000,
    description: 'Welcome offer - 20% off for new users',
    applicableTo: 'both',
    expiresAt: new Date('2026-12-31'),
    minAmount: 100
  },
  {
    code: 'STUDENT40',
    discountType: 'percent',
    discountValue: 40,
    maxUses: 500,
    description: 'Student discount - 40% off with valid .edu email',
    applicableTo: 'subscription',
    expiresAt: new Date('2026-12-31'),
    minAmount: 200
  },
  {
    code: 'MENTAL100',
    discountType: 'flat',
    discountValue: 100,
    maxUses: 200,
    description: 'Mental Health Awareness - ₹100 off',
    applicableTo: 'both',
    expiresAt: new Date('2026-10-10'), // World Mental Health Day
    minAmount: 300
  },
  {
    code: 'FIRSTSESSION',
    discountType: 'percent',
    discountValue: 50,
    maxUses: 1000,
    description: 'First therapy session - 50% off',
    applicableTo: 'booking',
    expiresAt: new Date('2026-12-31'),
    minAmount: 500
  },
  {
    code: 'CARE50',
    discountType: 'flat',
    discountValue: 500,
    maxUses: 100,
    description: 'Care plan special - ₹500 off',
    applicableTo: 'subscription',
    expiresAt: new Date('2026-12-31'),
    minAmount: 999
  },
  {
    code: 'EARLYBIRD',
    discountType: 'percent',
    discountValue: 30,
    maxUses: 300,
    description: 'Early bird offer - 30% off',
    applicableTo: 'subscription',
    expiresAt: new Date('2026-06-30'),
    minAmount: 250
  }
];

async function seedCoupons() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mindguard');
    console.log('Connected to MongoDB');

    // Clear existing coupons (optional)
    const existingCount = await Coupon.countDocuments();
    console.log(`Found ${existingCount} existing coupons`);

    // Insert new coupons
    for (const couponData of COUPONS) {
      const existingCoupon = await Coupon.findOne({ code: couponData.code });
      
      if (existingCoupon) {
        console.log(`Coupon ${couponData.code} already exists, skipping...`);
        continue;
      }

      const coupon = new Coupon(couponData);
      await coupon.save();
      console.log(`Created coupon: ${coupon.code} (${coupon.discountType === 'percent' ? coupon.discountValue + '%' : '₹' + coupon.discountValue} off)`);
    }

    console.log('\n✅ Coupon seeding completed successfully!');
    
    // Display summary
    const totalCoupons = await Coupon.countDocuments();
    const activeCoupons = await Coupon.countDocuments({ isActive: true });
    
    console.log(`\n📊 Summary:`);
    console.log(`Total coupons: ${totalCoupons}`);
    console.log(`Active coupons: ${activeCoupons}`);
    
    // Display all coupons
    const allCoupons = await Coupon.find().sort({ createdAt: -1 });
    console.log(`\n📋 All Coupons:`);
    allCoupons.forEach(coupon => {
      const discount = coupon.discountType === 'percent' ? `${coupon.discountValue}%` : `₹${coupon.discountValue}`;
      const status = coupon.isActive ? '✅' : '❌';
      const usage = `${coupon.usedCount}/${coupon.maxUses}`;
      console.log(`${status} ${coupon.code} - ${discount} off (${usage} used) - ${coupon.description}`);
    });

  } catch (error) {
    console.error('❌ Error seeding coupons:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
    process.exit(0);
  }
}

// Run the seeding function
if (require.main === module) {
  seedCoupons();
}

module.exports = { seedCoupons, COUPONS };