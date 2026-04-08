/**
 * Seed Developer Account
 * Creates a developer-role account for platform analytics access
 * Run: node utils/seedDeveloper.js
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

const DEVELOPER_EMAIL = process.env.DEVELOPER_EMAIL || 'naeemshaikh09sss@gmail.com';
const DEVELOPER_USERNAME = process.env.DEVELOPER_USERNAME || 'mindguard_dev_2026';
const DEVELOPER_PASSWORD = process.env.DEVELOPER_PASSWORD || 'Dev@MindGuard2026';

async function seedDeveloper() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Check if developer account already exists
    const existing = await User.findOne({
      $or: [
        { displayName: DEVELOPER_USERNAME },
        { email: DEVELOPER_EMAIL },
        { role: 'developer' },
      ],
    });

    if (existing) {
      // Update existing to developer role
      await User.findByIdAndUpdate(existing._id, {
        role: 'developer',
        email: DEVELOPER_EMAIL,
        displayName: DEVELOPER_USERNAME,
      });
      console.log(`✅ Developer account updated: ${DEVELOPER_USERNAME}`);
      console.log(`   Email: ${DEVELOPER_EMAIL}`);
      console.log(`   Password: (unchanged — use existing password)`);
      console.log(`   URL: http://localhost:3000/developer`);
      process.exit(0);
    }

    // Create new developer account
    const user = await User.create({
      displayName: DEVELOPER_USERNAME,
      email: DEVELOPER_EMAIL,
      password: DEVELOPER_PASSWORD,
      avatar: '🔥',
      role: 'developer',
      ageGroup: '25-34',
      gender: 'prefer_not_to_say',
      badges: ['first_step'],
      authMethod: 'email',
    });

    console.log('✅ Developer account created!');
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  DEVELOPER LOGIN CREDENTIALS');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`  Username : ${DEVELOPER_USERNAME}`);
    console.log(`  Email    : ${DEVELOPER_EMAIL}`);
    console.log(`  Password : ${DEVELOPER_PASSWORD}`);
    console.log(`  Role     : developer`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');
    console.log('  Login at  : http://localhost:3000/login');
    console.log('  Dev page  : http://localhost:3000/developer');
    console.log('  Admin page: http://localhost:3000/admin');
    console.log('');
    console.log('  ⚠️  Keep these credentials private!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

seedDeveloper();
