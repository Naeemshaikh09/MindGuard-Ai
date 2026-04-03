// MongoDB Atlas Security & Performance Setup Guide
// Run: node utils/atlasSetup.js
// This script: checks connection, syncs indexes, and prints the Atlas hardening checklist

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

async function runAtlasSetup() {
  console.log('\n🔒 MindGuard — MongoDB Atlas Setup & Security Checklist\n');
  console.log('='.repeat(60));

  const uri = process.env.MONGODB_URI || '';

  // ── Connection checks ──────────────────────────────────────────────────────
  console.log('\n📡 Connection Checks:');
  const hasTLS = uri.includes('mongodb+srv://') || uri.includes('ssl=true');
  console.log(`  ${hasTLS ? '✅' : '❌'} TLS/SSL encryption`);
  console.log(`  ${uri.includes('@') ? '✅' : '❌'} Authentication credentials`);
  console.log(`  ${uri.includes('retryWrites=true') ? '✅' : '⚠️ '} Retry writes`);

  // ── Test connection + sync indexes ─────────────────────────────────────────
  if (uri) {
    try {
      const mongoose = require('mongoose');
      console.log('\n🔄 Connecting to MongoDB Atlas...');
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
      console.log('  ✅ Connection successful');

      // Sync all indexes
      console.log('\n🔄 Syncing indexes...');
      const { ensureIndexes } = require('./ensureIndexes');
      const result = await ensureIndexes();
      console.log(`  ✅ Indexes synced: ${result.created} models OK`);

      // Print Booking indexes (most critical for cron performance)
      const Booking = require('../models/Booking');
      const bookingIndexes = await Booking.collection.indexes();
      console.log('\n📋 Booking indexes (used by cron jobs):');
      bookingIndexes.forEach(idx => {
        const keys = Object.entries(idx.key).map(([k, v]) => `${k}:${v}`).join(', ');
        console.log(`  - { ${keys} }`);
      });

      await mongoose.disconnect();
    } catch (err) {
      console.log(`  ❌ Connection failed: ${err.message}`);
    }
  }

  // ── Atlas Dashboard Checklist ──────────────────────────────────────────────
  console.log('\n' + '='.repeat(60));
  console.log('📋 Atlas Dashboard Steps (https://cloud.mongodb.com):');
  console.log('='.repeat(60));

  console.log(`
1. NETWORK ACCESS — IP Whitelisting (CRITICAL):
   → Atlas → Security → Network Access → Add IP Address
   → For production: Add ONLY your server's IP address
   → REMOVE 0.0.0.0/0 (allow from anywhere) if present
   → For development: Add your current IP temporarily

2. DATABASE USERS — Least Privilege:
   → Atlas → Security → Database Access → Add Database User
   → App user: readWrite on mindguard database only
   → Analytics user: read-only (for reporting)
   → Remove any users with "Atlas Admin" role

3. AUTOMATED BACKUPS (CRITICAL for production):
   → Atlas → Data Services → Clusters → your cluster → Backup
   → Enable "Continuous Cloud Backup"
   → Set retention: 7 days minimum
   → Test restore: Backup → Restore → select snapshot

4. AUDIT LOGGING:
   → Atlas → Security → Advanced → Database Auditing
   → Enable for: authenticate, createCollection, dropCollection
   → Download logs weekly for review

5. PERFORMANCE ADVISOR:
   → Atlas → Performance → Performance Advisor
   → Review suggested indexes (auto-detected from slow queries)
   → Apply any suggestions for collections with high query time

6. ALERTS:
   → Atlas → Alerts → Add Alert
   → Alert on: Connections > 80%, Query targeting > 1000ms
   → Alert on: Failed logins, unusual query patterns

7. ENCRYPTION AT REST:
   → Atlas M10+ clusters: encryption at rest is automatic
   → Free/M0 tier: data is encrypted but key management is shared
   → For HIPAA/DPDP compliance: upgrade to M10+ with BYOK

8. MONITORING:
   → Atlas → Metrics → Real-Time Performance Panel
   → Watch: opcounters, connections, network bytes
   → Set up weekly performance review
`);

  console.log('='.repeat(60));
  console.log('\n✅ Run this script after any deployment to verify setup.\n');
}

runAtlasSetup().catch(err => {
  console.error('Setup script error:', err.message);
  process.exit(1);
});
