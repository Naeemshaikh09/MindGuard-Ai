// backupJob.js — triggers daily MongoDB backup
const logger = require('../logger');

async function backupJob() {
  const { runBackup } = require('../../utils/backup');
  const result = await runBackup();
  if (result.success) {
    logger.info(`Backup completed: ${result.filename}`, { job: 'backup' });
  } else {
    logger.error(`Backup failed: ${result.error}`, { job: 'backup' });
    throw new Error(result.error); // allow jobRunner retry
  }
}

module.exports = backupJob;
