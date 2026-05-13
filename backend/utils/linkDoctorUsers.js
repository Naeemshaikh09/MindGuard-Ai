/**
 * linkDoctorUsers.js — Links userId on Doctor records to their User accounts
 * Run once after creating doctor User accounts via seedDoctors + manual setup.
 * Usage: node utils/linkDoctorUsers.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

async function linkDoctors() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected\n');

  const doctorUsers = await User.find({ role: 'doctor', linkedDoctorId: { $ne: null } })
    .select('_id linkedDoctorId displayName');
  console.log('Found', doctorUsers.length, 'doctor user accounts\n');

  for (const user of doctorUsers) {
    const result = await Doctor.findByIdAndUpdate(
      user.linkedDoctorId,
      { userId: user._id },
      { returnDocument: 'after' }
    );
    if (result) {
      console.log('  Linked:', result.name, '-> userId:', user._id);
    } else {
      console.log('  Doctor not found for linkedDoctorId:', user.linkedDoctorId);
    }
  }

  console.log('\nDone! All doctors now have userId set.');
  process.exit(0);
}

linkDoctors().catch(e => { console.error(e.message); process.exit(1); });
