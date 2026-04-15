/**
 * Create Admin User Script
 * 
 * Creates a super admin user for testing and initial setup.
 * 
 * Usage:
 *   node backend/scripts/createAdmin.js
 * 
 * Or with custom credentials:
 *   ADMIN_USERNAME=myadmin ADMIN_PASSWORD=mypassword node backend/scripts/createAdmin.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/mindguard';

async function createAdmin() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const User = require('../models/User');

    // Get credentials from environment or use defaults
    const displayName = process.env.ADMIN_USERNAME || 'admin';
    const email = process.env.ADMIN_EMAIL || 'admin@mindguard.ai';
    const password = process.env.ADMIN_PASSWORD || 'Admin@123';

    // Check if admin already exists
    const existingAdmin = await User.findOne({ 
      $or: [
        { displayName },
        { email }
      ]
    });

    if (existingAdmin) {
      console.log('⚠️  Admin user already exists:');
      console.log(`   Display Name: ${existingAdmin.displayName}`);
      console.log(`   Email: ${existingAdmin.email}`);
      console.log(`   Role: ${existingAdmin.role}`);
      console.log(`   2FA Enabled: ${existingAdmin.twoFactorEnabled}`);
      
      // Ask if user wants to update to admin role
      if (existingAdmin.role !== 'super_admin') {
        console.log('\n🔄 Updating user to super_admin role...');
        existingAdmin.role = 'super_admin';
        existingAdmin.twoFactorEnabled = false; // Disable 2FA for initial testing
        await existingAdmin.save();
        console.log('✅ User updated to super_admin');
      }
      
      console.log('\n📋 Admin Credentials:');
      console.log(`   Display Name: ${existingAdmin.displayName}`);
      console.log(`   Email: ${existingAdmin.email}`);
      console.log(`   Password: [use your existing password]`);
      console.log(`   Role: ${existingAdmin.role}`);
      console.log('\n🌐 Login at: http://localhost:3001/login');
      console.log('🔐 Admin Panel: http://localhost:3001/admin');
      
      await mongoose.disconnect();
      return;
    }

    // Hash password
    console.log('🔐 Hashing password...');
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create admin user
    console.log('👤 Creating admin user...');
    const admin = await User.create({
      displayName,
      email,
      password: hashedPassword,
      role: 'super_admin',
      avatar: '🧠',
      ageGroup: '25-34',
      gender: 'prefer_not_to_say',
      emailVerified: true,
      phoneVerified: false,
      onboardingComplete: true,
      isFirstLogin: false,
      twoFactorEnabled: false, // Disable 2FA for initial testing
      authMethod: 'email',
      wellnessScore: 100,
      currentRiskLevel: 'low',
      streakDays: 0,
      lastCheckIn: new Date(),
      isOnline: false,
      lastActiveAt: new Date(),
      settings: {
        language: 'en',
        darkMode: false,
        notifications: true,
        weeklyReport: false,
        aiAnalysisEnabled: true,
        transcriptEnabled: true,
        whatsappEnabled: false,
        reportSharingEnabled: false,
        trustedContactEnabled: false,
      },
      featureFlags: {
        voiceAssistant: true,
        teleconsultation: true,
        corporateDashboard: true,
      },
    });

    console.log('\n✅ Admin user created successfully!');
    console.log('\n📋 Admin Credentials:');
    console.log(`   Display Name: ${displayName}`);
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`   Role: super_admin`);
    console.log(`   2FA: Disabled (for testing)`);
    console.log('\n⚠️  IMPORTANT: Change the password after first login!');
    console.log('\n🌐 Login at: http://localhost:3001/login');
    console.log('🔐 Admin Panel: http://localhost:3001/admin');
    console.log('\n💡 To enable 2FA (recommended for production):');
    console.log('   1. Login to admin account');
    console.log('   2. Go to Settings');
    console.log('   3. Enable Two-Factor Authentication');

    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

// Run the script
createAdmin();
