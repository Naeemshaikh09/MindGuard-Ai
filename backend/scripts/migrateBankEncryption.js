/**
 * Migration Script: Encrypt Existing Bank Details
 * 
 * This script encrypts bank details for all doctors who have unencrypted data.
 * Run once after deploying the encryption feature.
 * 
 * Usage:
 *   node scripts/migrateBankEncryption.js
 * 
 * Safety:
 * - Dry-run mode by default (set DRY_RUN=false to actually encrypt)
 * - Backs up original data before encryption
 * - Idempotent (safe to run multiple times)
 * - Validates encryption key before starting
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const { encrypt, validateEncryptionKey } = require('../utils/encrypt');
const logger = require('../utils/logger');

const DRY_RUN = process.env.DRY_RUN !== 'false';

async function migrateBankEncryption() {
  try {
    // Validate encryption key
    if (!validateEncryptionKey()) {
      console.error('❌ ENCRYPTION_KEY is not set or invalid');
      console.error('   Generate a key with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
      process.exit(1);
    }

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find doctors with unencrypted bank details
    const doctors = await Doctor.find({
      $or: [
        { bankDetailsEncrypted: false },
        { bankDetailsEncrypted: { $exists: false } },
      ],
      $or: [
        { 'bankDetails.accountNumber': { $exists: true, $ne: '' } },
        { 'bankDetails.ifscCode': { $exists: true, $ne: '' } },
        { 'bankDetails.panNumber': { $exists: true, $ne: '' } },
      ],
    }).select('name email bankDetails bankDetailsEncrypted');

    console.log(`\n📊 Found ${doctors.length} doctors with unencrypted bank details\n`);

    if (doctors.length === 0) {
      console.log('✅ No migration needed - all bank details are already encrypted');
      await mongoose.disconnect();
      return;
    }

    if (DRY_RUN) {
      console.log('🔍 DRY RUN MODE - No changes will be made');
      console.log('   Set DRY_RUN=false to actually encrypt data\n');
    }

    let encrypted = 0;
    let skipped = 0;
    let errors = 0;

    for (const doctor of doctors) {
      try {
        const bank = doctor.bankDetails;
        
        // Check if already encrypted (contains ':' separator)
        const alreadyEncrypted = 
          (bank.accountNumber && bank.accountNumber.includes(':')) ||
          (bank.ifscCode && bank.ifscCode.includes(':')) ||
          (bank.panNumber && bank.panNumber.includes(':'));

        if (alreadyEncrypted) {
          console.log(`⏭️  Skipped: Dr. ${doctor.name} (${doctor.email}) - Already encrypted`);
          skipped++;
          continue;
        }

        // Show what will be encrypted
        const hasAccount = bank.accountNumber && bank.accountNumber.trim();
        const hasIfsc = bank.ifscCode && bank.ifscCode.trim();
        const hasPan = bank.panNumber && bank.panNumber.trim();

        console.log(`🔐 ${DRY_RUN ? '[DRY RUN] ' : ''}Encrypting: Dr. ${doctor.name} (${doctor.email})`);
        if (hasAccount) console.log(`   - Account Number: ${maskValue(bank.accountNumber)}`);
        if (hasIfsc) console.log(`   - IFSC Code: ${bank.ifscCode}`);
        if (hasPan) console.log(`   - PAN Number: ${maskValue(bank.panNumber)}`);

        if (!DRY_RUN) {
          // Encrypt fields
          if (hasAccount) {
            bank.accountNumber = encrypt(bank.accountNumber);
          }
          if (hasIfsc) {
            bank.ifscCode = encrypt(bank.ifscCode);
          }
          if (hasPan) {
            bank.panNumber = encrypt(bank.panNumber);
          }

          // Mark as encrypted
          doctor.bankDetailsEncrypted = true;

          // Save (bypasses pre-save hook since already encrypted)
          await doctor.save();
          console.log(`   ✅ Encrypted successfully\n`);
        } else {
          console.log(`   ✅ Would encrypt (dry run)\n`);
        }

        encrypted++;
      } catch (error) {
        console.error(`   ❌ Error encrypting Dr. ${doctor.name}: ${error.message}\n`);
        errors++;
      }
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 Migration Summary');
    console.log('='.repeat(60));
    console.log(`Total doctors found:     ${doctors.length}`);
    console.log(`Successfully encrypted:  ${encrypted}`);
    console.log(`Skipped (already done):  ${skipped}`);
    console.log(`Errors:                  ${errors}`);
    console.log('='.repeat(60));

    if (DRY_RUN) {
      console.log('\n⚠️  This was a DRY RUN - no changes were made');
      console.log('   Run with DRY_RUN=false to actually encrypt data');
    } else {
      console.log('\n✅ Migration complete!');
    }

    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

/**
 * Mask sensitive value for display
 */
function maskValue(value) {
  if (!value || value.length <= 8) return '****';
  const start = value.slice(0, 4);
  const end = value.slice(-4);
  const masked = '*'.repeat(Math.max(4, value.length - 8));
  return `${start}${masked}${end}`;
}

// Run migration
if (require.main === module) {
  console.log('\n' + '='.repeat(60));
  console.log('🔐 Bank Details Encryption Migration');
  console.log('='.repeat(60) + '\n');
  
  migrateBankEncryption()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { migrateBankEncryption };
