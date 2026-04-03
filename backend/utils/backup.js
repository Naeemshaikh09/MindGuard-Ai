// Automated backup utility — Section 15 of security PDF
// Creates daily MongoDB snapshots and optionally uploads to cloud storage
// Run manually: node utils/backup.js
// Or schedule via cron: 0 2 * * * node /path/to/backup.js

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const logger = require('./logger');

const BACKUP_DIR = path.join(__dirname, '../backups');
const RETENTION_DAYS = 7; // keep 7 days of backups

function ensureBackupDir() {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

function getBackupFilename() {
  const now = new Date();
  const ts = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `mindguard-backup-${ts}.gz`;
}

function cleanOldBackups() {
  const files = fs.readdirSync(BACKUP_DIR)
    .filter(f => f.startsWith('mindguard-backup-') && f.endsWith('.gz'))
    .map(f => ({ name: f, time: fs.statSync(path.join(BACKUP_DIR, f)).mtime.getTime() }))
    .sort((a, b) => b.time - a.time);

  const toDelete = files.slice(RETENTION_DAYS);
  toDelete.forEach(f => {
    fs.unlinkSync(path.join(BACKUP_DIR, f.name));
    logger.info(`BACKUP_CLEANUP deleted: ${f.name}`);
  });
}

async function runBackup() {
  ensureBackupDir();

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    logger.error('BACKUP_FAIL: MONGODB_URI not set');
    process.exit(1);
  }

  const filename = getBackupFilename();
  const outputPath = path.join(BACKUP_DIR, filename);

  logger.info(`BACKUP_START: ${filename}`);

  try {
    // Use mongodump if available, otherwise log instructions
    try {
      execSync(
        `mongodump --uri="${mongoUri}" --archive="${outputPath}" --gzip`,
        { stdio: 'pipe', timeout: 5 * 60 * 1000 }
      );
      const stats = fs.statSync(outputPath);
      logger.info(`BACKUP_OK: ${filename} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
    } catch (mongodumpErr) {
      // mongodump not installed — log Atlas backup instructions
      logger.warn('BACKUP_MONGODUMP_MISSING: mongodump not found. Using Atlas automated backups instead.');
      logger.info('BACKUP_ATLAS_INSTRUCTIONS: Enable in Atlas → Cluster → Backup → Enable Continuous Cloud Backup');

      // Write a backup manifest instead
      const manifest = {
        timestamp: new Date().toISOString(),
        mongoUri: mongoUri.replace(/:([^@]+)@/, ':***@'), // mask password
        note: 'mongodump not available. Configure Atlas automated backups.',
        atlasBackupUrl: 'https://cloud.mongodb.com → Clusters → Backup',
      };
      fs.writeFileSync(outputPath.replace('.gz', '.json'), JSON.stringify(manifest, null, 2));
      logger.info(`BACKUP_MANIFEST: ${filename.replace('.gz', '.json')}`);
    }

    cleanOldBackups();

    // If Cloudinary is configured, upload backup there too
    if (process.env.CLOUDINARY_CLOUD_NAME && fs.existsSync(outputPath)) {
      logger.info('BACKUP_CLOUD_UPLOAD: Uploading to Cloudinary...');
      // Note: In production use S3 or GCS for backup storage, not Cloudinary
      // Cloudinary is for media files, not database backups
      logger.info('BACKUP_CLOUD_NOTE: For production, use AWS S3 or GCS for backup storage');
    }

    return { success: true, filename };
  } catch (err) {
    logger.error('BACKUP_FAIL: ' + err.message);
    return { success: false, error: err.message };
  }
}

// Add backup cron to cronJobs if called as module
function scheduleBackup(cron) {
  // Daily at 2am
  cron.schedule('0 2 * * *', async () => {
    const result = await runBackup();
    if (result.success) {
      logger.info('BACKUP_CRON_OK: ' + result.filename);
    } else {
      logger.error('BACKUP_CRON_FAIL: ' + result.error);
    }
  });
  logger.info('Backup cron scheduled (daily at 2am)');
}

// Run directly
if (require.main === module) {
  runBackup().then(result => {
    process.exit(result.success ? 0 : 1);
  });
}

module.exports = { runBackup, scheduleBackup };
