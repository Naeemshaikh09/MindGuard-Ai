/**
 * seedDemoDoctor.js — Creates a demo doctor account for testing
 * Run: node utils/seedDemoDoctor.js
 *
 * Creates:
 *   Doctor: Dr. Demo Sharma (psychologist, verified)
 *   User:   dr_demo / password: Demo@1234
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { connectDB } = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const DEMO_DOCTOR = {
  name: 'Dr. Demo Sharma',
  email: 'demo.doctor@mindguard.care',
  phone: '+91 9876543210',
  photo: '',
  gender: 'female',
  category: 'psychologist',
  specializations: ['Anxiety', 'Depression', 'Relationships', 'Workplace Stress'],
  degree: 'M.Phil Clinical Psychology',
  university: 'NIMHANS, Bangalore',
  registrationNumber: 'RCI/DEMO/2024',
  issuingAuthority: 'Rehabilitation Council of India',
  yearsOfExperience: 8,
  bio: 'Demo account for testing MindGuard Care platform. I specialize in anxiety, depression, and relationship issues using evidence-based CBT and mindfulness approaches.',
  approachStyle: 'CBT, Mindfulness, DBT',
  sessionExpectations: 'Structured sessions with clear goals. I provide homework and coping strategies between sessions.',
  languages: ['Hindi', 'English', 'Marathi'],
  sessionModes: ['video', 'audio', 'chat'],
  sessionFees: { thirtyMin: 399, fortyFiveMin: 599, sixtyMin: 799 },
  availability: [
    { day: 'monday', slots: ['10:00', '11:00', '14:00', '15:00', '16:00'] },
    { day: 'tuesday', slots: ['10:00', '11:00', '14:00', '15:00'] },
    { day: 'wednesday', slots: ['10:00', '11:00', '14:00', '15:00', '16:00'] },
    { day: 'thursday', slots: ['10:00', '11:00', '14:00', '15:00'] },
    { day: 'friday', slots: ['10:00', '11:00', '14:00', '15:00', '16:00'] },
  ],
  verificationStatus: 'approved',
  isVerified: true,
  verifiedAt: new Date(),
  identityVerification: {
    aadhaarSubmitted: true, panSubmitted: true, selfieSubmitted: true,
    phoneVerified: true, emailVerified: true, identityStatus: 'verified',
  },
  credentialVerification: {
    degreeVerified: true, registrationVerified: true, institutionVerified: true,
    credentialStatus: 'verified',
  },
  platformApproval: {
    profileComplete: true, adminReviewed: true,
    approvedBy: 'system', approvalNotes: 'Demo account — auto-approved',
  },
  documents: {
    degreeCertificate: 'https://example.com/demo-degree.pdf',
    registrationProof: 'https://example.com/demo-reg.pdf',
    governmentId: 'https://example.com/demo-id.pdf',
    panCard: 'https://example.com/demo-pan.pdf',
  },
  rating: 4.8,
  reviewCount: 42,
  totalSessions: 156,
  isActive: true,
  isOnline: true,
};

async function seedDemoDoctor() {
  await connectDB();
  const mongoose = require('mongoose');
  let attempts = 0;
  while (mongoose.connection.readyState !== 1 && attempts < 20) {
    await new Promise(r => setTimeout(r, 500));
    attempts++;
  }

  // Check if demo doctor already exists
  const existing = await Doctor.findOne({ email: DEMO_DOCTOR.email });
  if (existing) {
    console.log('✅ Demo doctor already exists:', existing.email);
    console.log('   Doctor ID:', existing._id.toString());

    // Check if user account exists
    const existingUser = await User.findOne({ linkedDoctorId: existing._id });
    if (existingUser) {
      console.log('   Login: dr_demo_sharma / Demo@1234');
      console.log('   URL: http://localhost:3000/doctor-login');
    } else {
      await createDoctorUser(existing._id, existing.email);
    }
    process.exit(0);
  }

  // Create doctor
  const doctor = await Doctor.create(DEMO_DOCTOR);
  console.log('✅ Demo doctor created:', doctor.name);
  console.log('   Doctor ID:', doctor._id.toString());

  await createDoctorUser(doctor._id, doctor.email);
  process.exit(0);
}

async function createDoctorUser(doctorId, email) {
  const displayName = 'dr_demo_sharma';
  const existing = await User.findOne({ displayName });
  if (existing) {
    console.log('✅ Demo doctor user already exists');
    console.log('\n🔑 DEMO DOCTOR LOGIN CREDENTIALS:');
    console.log('   URL:      http://localhost:3000/doctor-login');
    console.log('   Email:    demo.doctor@mindguard.care');
    console.log('   Password: Demo@1234');
    return;
  }

  await User.create({
    displayName,
    avatar: '🧠',
    email,
    password: 'Demo@1234',
    role: 'doctor',
    linkedDoctorId: doctorId,
    badges: [],
  });

  console.log('\n🔑 DEMO DOCTOR LOGIN CREDENTIALS:');
  console.log('   URL:      http://localhost:3000/doctor-login');
  console.log('   Email:    demo.doctor@mindguard.care');
  console.log('   Password: Demo@1234');
  console.log('\n   This account has full doctor functionality enabled.');
  console.log('   All sessions, earnings, and patients are demo data.');
}

seedDemoDoctor().catch(err => { console.error('❌ Error:', err.message); process.exit(1); });
