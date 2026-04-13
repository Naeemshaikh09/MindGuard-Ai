/**
 * enableAdmin2FA.js — Sets up 2FA for the developer/admin account
 * and prints the TOTP secret so you can add it to an authenticator app.
 * 
 * Run: node utils/enableAdmin2FA.js
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const speakeasy = require('speakeasy');
const User = require('../models/User');

const TARGET_USERNAME = process.env.DEVELOPER_USERNAME || 'mindguard_dev_2026';

async function enableAdmin2FA() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const user = await User.findOne({
      $or: [
        { displayName: TARGET_USERNAME },
        { role: { $in: ['admin', 'developer', 'super_admin'] } },
      ],
    });

    if (!user) {
      console.error('❌ Admin/developer account not found. Run seedDeveloper.js first.');
      process.exit(1);
    }

    // Generate a TOTP secret
    const secret = speakeasy.generateSecret({
      name: `MindGuard Admin (${user.displayName})`,
      issuer: 'MindGuard AI',
      length: 20,
    });

    // Save to user
    user.twoFactorSecret = secret.base32;
    user.twoFactorEnabled = true;
    await user.save();

    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  ✅ 2FA ENABLED for:', user.displayName);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');
    console.log('  Add this secret to Google Authenticator / Authy:');
    console.log('');
    console.log('  Secret (Base32):', secret.base32);
    console.log('');
    console.log('  OTP Auth URL (scan with authenticator app):');
    console.log(' ', secret.otpauth_url);
    console.log('');
    console.log('  OR generate a current OTP right now:');

    // Generate a current valid OTP for immediate use
    const currentOTP = speakeasy.totp({
      secret: secret.base32,
      encoding: 'base32',
    });
    console.log('  Current OTP (valid ~30s):', currentOTP);
    console.log('');
    console.log('  Steps:');
    console.log('  1. Install Google Authenticator on your phone');
    console.log('  2. Tap + → Enter a setup key');
    console.log('  3. Account name: MindGuard Admin');
    console.log('  4. Key:', secret.base32);
    console.log('  5. Type: Time based → Add');
    console.log('');
    console.log('  Then use the 6-digit code from the app when prompted.');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

enableAdmin2FA();
