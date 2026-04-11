// relapseDetectionJob.js — detects worsening PHQ-9 trends and sends care alerts
const Assessment = require('../../models/Assessment');
const logger = require('../logger');

async function relapseDetectionJob() {
  const { createNotification } = require('../../controllers/notificationController');
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const recentAssessments = await Assessment.aggregate([
    { $match: { type: 'PHQ9', createdAt: { $gte: thirtyDaysAgo } } },
    { $sort: { createdAt: 1 } },
    { $group: { _id: '$userId', scores: { $push: '$totalScore' }, count: { $sum: 1 } } },
    { $match: { count: { $gte: 2 } } },
  ]);

  for (const entry of recentAssessments) {
    const scores = entry.scores;
    const latest = scores[scores.length - 1];
    const previous = scores[scores.length - 2];

    if (latest - previous >= 5) {
      try {
        await createNotification(
          entry._id,
          'ai_checkin',
          'We noticed a change in your wellbeing',
          "Your recent check-in suggests things may be harder lately. We're here — would you like to talk or book a session? 💙",
          '/care-path'
        );
        logger.info(`Relapse alert sent to user ${entry._id}`, { job: 'relapseDetection' });
      } catch (err) {
        logger.warn(`Relapse alert failed for user ${entry._id}: ${err.message}`, { job: 'relapseDetection' });
      }
    }
    await new Promise(r => setImmediate(r));
  }
}

module.exports = relapseDetectionJob;
