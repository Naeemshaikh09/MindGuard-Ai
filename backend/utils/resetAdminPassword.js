/**
 * resetAdminPassword.js — Reset admin account password
 * Usage: node utils/resetAdminPassword.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

async function resetAdmin() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected\n');

  const ADMIN_PASSWORD = 'Admin@MindGuard2026';
  const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';

  let admin = await User.findOne({ role: 'admin' });

  if (!admin) {
    console.log('No admin found — creating one...');
    admin = new User({
      displayName: ADMIN_USERNAME,
      role: 'admin',
      badges: [],
    });
  } else {
    console.log('Found admin:', admin.displayName);
  }

  // Set password — triggers bcrypt pre-save hook
  admin.password = ADMIN_PASSWORD;
  await admin.save();

  console.log('\nAdmin account ready:');
  console.log('  Username:', admin.displayName);
  console.log('  Password:', ADMIN_PASSWORD);
  console.log('  Login URL: http://localhost:3001/admin-login');

  process.exit(0);
}

resetAdmin().catch(e => { console.error(e.message); process.exit(1); });
