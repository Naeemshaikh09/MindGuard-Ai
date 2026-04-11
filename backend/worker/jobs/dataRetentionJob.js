// dataRetentionJob.js — deletes expired records per DPDP Act 2023 retention policy
const ChatMessage = require('../../models/ChatMessage');
const MoodLog = require('../../models/MoodLog');
const Assessment = require('../../models/Assessment');
const SessionSummary = require('../../models/SessionSummary');
const logger = require('../logger');

async function dataRetentionJob() {
  const now = new Date();

  const chatResult = await ChatMessage.deleteMany({ retentionExpiresAt: { $lt: now } });
  if (chatResult.deletedCount > 0) {
    logger.info(`Retention: deleted ${chatResult.deletedCount} expired chat messages`, { job: 'dataRetention' });
  }

  const moodResult = await MoodLog.deleteMany({ retentionExpiresAt: { $lt: now } });
  if (moodResult.deletedCount > 0) {
    logger.info(`Retention: deleted ${moodResult.deletedCount} expired mood logs`, { job: 'dataRetention' });
  }

  const expiredAssessments = await Assessment.countDocuments({ retentionExpiresAt: { $lt: now } });
  const expiredSummaries = await SessionSummary.countDocuments({ retentionExpiresAt: { $lt: now } });
  if (expiredAssessments > 0 || expiredSummaries > 0) {
    logger.warn(
      `Retention: ${expiredAssessments} assessments and ${expiredSummaries} session summaries past retention date — manual archive required`,
      { job: 'dataRetention' }
    );
  }
}

module.exports = dataRetentionJob;
