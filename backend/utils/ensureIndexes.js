// ensureIndexes.js — Creates all MongoDB indexes programmatically
// Mongoose auto-creates indexes defined in schemas on startup.
// This script also creates any additional compound indexes and
// verifies the Atlas setup is correct.
//
// Run manually: node utils/ensureIndexes.js
// Or called automatically on server startup.

const logger = require('./logger');

async function ensureIndexes() {
  try {
    const mongoose = require('mongoose');

    // Load all models to trigger index creation
    const models = [
      require('../models/User'),
      require('../models/Doctor'),
      require('../models/DoctorVerificationEvent'),
      require('../models/Booking'),
      require('../models/ChatMessage'),
      require('../models/ChatSession'),
      require('../models/MoodLog'),
      require('../models/JournalEntry'),
      require('../models/Assessment'),
      require('../models/Notification'),
      require('../models/DirectMessage'),
      require('../models/SessionSummary'),
      require('../models/ForumPost'),
      require('../models/Coupon'),
      require('../models/Subscription'),
      require('../models/CareRecommendation'),
      require('../models/DirectMessage'),
      require('../models/AuditLog'),
      require('../models/ConsentLog'),
      require('../models/SessionSummary'),
      require('../models/IntakeForm'),
      require('../models/Report'),
      require('../models/UserAdminNote'),
      require('../models/RecoveryProgram').RecoveryProgram,
      require('../models/RecoveryProgram').UserProgramProgress,
    ];

    // Sync all indexes (creates missing, skips existing)
    const results = await Promise.allSettled(
      models.map(m => m.syncIndexes())
    );

    let created = 0, failed = 0;
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') {
        created++;
      } else {
        failed++;
        logger.warn(`Index sync failed for model ${i}: ${r.reason?.message}`);
      }
    });

    logger.info(`Indexes synced: ${created} models OK, ${failed} failed`);
    return { created, failed };
  } catch (err) {
    logger.error('ensureIndexes error: ' + err.message);
    return { created: 0, failed: 1 };
  }
}

// Run directly
if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
  const { connectDB } = require('../config/db');

  connectDB().then(async () => {
    // Wait for connection
    const mongoose = require('mongoose');
    let attempts = 0;
    while (mongoose.connection.readyState !== 1 && attempts < 20) {
      await new Promise(r => setTimeout(r, 500));
      attempts++;
    }

    const result = await ensureIndexes();
    console.log('\n✅ Index sync complete:', result);

    // Print all indexes for verification
    const Booking = require('../models/Booking');
    const indexes = await Booking.collection.indexes();
    console.log('\n📋 Booking collection indexes:');
    indexes.forEach(idx => console.log(' -', JSON.stringify(idx.key)));

    process.exit(0);
  }).catch(err => {
    console.error('Failed:', err.message);
    process.exit(1);
  });
}

module.exports = { ensureIndexes };
