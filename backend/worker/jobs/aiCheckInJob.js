// aiCheckInJob.js — sends AI check-in messages to inactive users
const User = require('../../models/User');
const ChatMessage = require('../../models/ChatMessage');
const ChatSession = require('../../models/ChatSession');
const logger = require('../logger');

const CHECK_IN_MESSAGES = [
  "Hey, just checking in on you 💙 How have you been feeling the past few days? I'm here whenever you want to talk.",
  "It's been a few days — I've been thinking about you. How are you doing? No pressure, just here if you need me. 💙",
  "Just a gentle check-in 🌱 Sometimes life gets busy and we forget to check in with ourselves. How are you feeling today?",
  "Hey! I noticed it's been a while. How are things going? I'm here to listen whenever you're ready. 💙",
];

async function aiCheckInJob() {
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

  const activeUserIds = await ChatMessage.distinct('userId', {
    createdAt: { $gte: threeDaysAgo },
    role: 'user',
  });

  const inactiveUsers = await User.find({
    _id: { $nin: activeUserIds },
    createdAt: { $lte: threeDaysAgo },
    'settings.notifications': true,
  }).limit(50).lean();

  for (const user of inactiveUsers) {
    const sessionId = `checkin_${user._id}_${Date.now()}`;
    const msg = CHECK_IN_MESSAGES[Math.floor(Math.random() * CHECK_IN_MESSAGES.length)];

    try {
      await ChatMessage.create({
        userId: user._id, sessionId, role: 'assistant', content: msg,
        metadata: { isCheckIn: true },
      });
      await ChatSession.findOneAndUpdate(
        { userId: user._id, sessionId },
        { lastMessageAt: new Date(), isCheckIn: true },
        { upsert: true }
      );
      logger.info(`AI check-in sent to ${user.displayName}`, { job: 'aiCheckIn' });
    } catch (err) {
      logger.warn(`AI check-in failed for ${user.displayName}: ${err.message}`, { job: 'aiCheckIn' });
    }
    await new Promise(r => setImmediate(r));
  }
}

module.exports = aiCheckInJob;
