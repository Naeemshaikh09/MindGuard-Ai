const cron = require('node-cron');
const Booking = require('../models/Booking');
const User = require('../models/User');
const logger = require('./logger');

// Wrap async cron handlers to prevent blocking the event loop
// setImmediate yields to the event loop before starting heavy work
function safeAsync(fn) {
  return () => setImmediate(async () => {
    try { await fn(); }
    catch (err) { logger.error('Cron unhandled error: ' + err.message); }
  });
}

// ─── Weekly report cron: every Sunday at 8am IST ─────────────────────────────
function startWeeklyReportCron() {
  cron.schedule('0 8 * * 0', safeAsync(async () => {
    const { generateWeeklyReport, sendWeeklyReportEmail } = require('./weeklyReport');
    const { isEmailConfigured } = require('./emailService');
    if (!isEmailConfigured()) return;

    const users = await User.find({ 'settings.notifications': true }).limit(200).lean();
    for (const user of users) {
      try {
        const report = await generateWeeklyReport(user._id);
        if (report && report.stats.moodLogs > 0) {
          await sendWeeklyReportEmail(process.env.ALERT_EMAIL, report);
          logger.info('Weekly report sent for: ' + user.displayName);
        }
      } catch { /* per-user errors are non-fatal */ }
      // Yield between users to avoid blocking
      await new Promise(r => setImmediate(r));
    }
  }), { timezone: 'Asia/Kolkata' });
  logger.info('Weekly report cron started (every Sunday 8am IST)');
}

// ─── Session reminder: every 30 min ──────────────────────────────────────────
function startSessionReminderCron() {
  cron.schedule('*/30 * * * *', safeAsync(async () => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const upcoming = await Booking.find({
      status: 'upcoming',
      date: todayStr,
      reminderSent: { $ne: true },
    }).populate('userId', 'displayName phone').populate('doctorId', 'name').lean();

    for (const booking of upcoming) {
      const [h, m] = booking.time.split(':').map(Number);
      const sessionTime = new Date(now);
      sessionTime.setHours(h, m, 0, 0);

      const diff = sessionTime - now;
      if (diff > 0 && diff <= 65 * 60 * 1000) {
        await Booking.findByIdAndUpdate(booking._id, { reminderSent: true });

        const user = booking.userId;
        if (!user) continue;

        logger.info('Session reminder: ' + user.displayName + ' at ' + booking.time);

        try {
          const { sendSessionReminderWA } = require('../controllers/whatsappController');
          await sendSessionReminderWA(user.phone || '', {
            patientName: user.displayName,
            doctorName: booking.doctorId?.name || 'Therapist',
            time: booking.time,
            sessionLink: booking.sessionLink,
          });
        } catch { /* silent */ }
      }
      await new Promise(r => setImmediate(r));
    }
  }), { timezone: 'Asia/Kolkata' });
  logger.info('Session reminder cron started (every 30 min)');
}

// ─── AI check-in: every 3 days at 10am IST ───────────────────────────────────
function startAICheckInCron() {
  cron.schedule('0 10 */3 * *', safeAsync(async () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const ChatMessage = require('../models/ChatMessage');
    const ChatSession = require('../models/ChatSession');

    const activeUserIds = await ChatMessage.distinct('userId', {
      createdAt: { $gte: threeDaysAgo },
      role: 'user',
    });

    const inactiveUsers = await User.find({
      _id: { $nin: activeUserIds },
      createdAt: { $lte: threeDaysAgo },
      'settings.notifications': true,
    }).limit(50).lean();

    const CHECK_IN_MESSAGES = [
      "Hey, just checking in on you 💙 How have you been feeling the past few days? I'm here whenever you want to talk.",
      "It's been a few days — I've been thinking about you. How are you doing? No pressure, just here if you need me. 💙",
      "Just a gentle check-in 🌱 Sometimes life gets busy and we forget to check in with ourselves. How are you feeling today?",
      "Hey! I noticed it's been a while. How are things going? I'm here to listen whenever you're ready. 💙",
    ];

    for (const user of inactiveUsers) {
      const sessionId = `checkin_${user._id}_${Date.now()}`;
      const msg = CHECK_IN_MESSAGES[Math.floor(Math.random() * CHECK_IN_MESSAGES.length)];

      await ChatMessage.create({
        userId: user._id, sessionId, role: 'assistant', content: msg,
        metadata: { isCheckIn: true },
      });

      await ChatSession.findOneAndUpdate(
        { userId: user._id, sessionId },
        { lastMessageAt: new Date(), isCheckIn: true },
        { upsert: true }
      );

      logger.info('AI check-in sent to: ' + user.displayName);
      await new Promise(r => setImmediate(r));
    }
  }), { timezone: 'Asia/Kolkata' });
  logger.info('AI check-in cron started (every 3 days at 10am IST)');
}

// ─── Follow-up reminder: every Monday at 9am IST ─────────────────────────────
function startFollowUpReminderCron() {
  cron.schedule('0 9 * * 1', safeAsync(async () => {
    const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

    const recentBookingUserIds = await Booking.distinct('userId', {
      createdAt: { $gte: twoWeeksAgo },
      status: { $in: ['upcoming', 'completed'] },
    });

    const usersNeedingFollowUp = await User.find({
      _id: { $nin: recentBookingUserIds },
      onboardingComplete: true,
    }).limit(50).lean();

    const { createNotification } = require('../controllers/notificationController');

    for (const user of usersNeedingFollowUp) {
      try {
        await createNotification(
          user._id,
          'ai_checkin',
          'Time for a follow-up session?',
          "It's been 2 weeks since your last session. Regular therapy leads to better outcomes. 💙",
          '/doctors'
        );
        logger.info('Follow-up reminder sent to: ' + user.displayName);
      } catch { /* non-blocking */ }
      await new Promise(r => setImmediate(r));
    }
  }), { timezone: 'Asia/Kolkata' });
  logger.info('Follow-up reminder cron started (every Monday 9am IST)');
}

function startAllCronJobs() {
  startSessionReminderCron();
  startAICheckInCron();
  startFollowUpReminderCron();
  startWeeklyReportCron();
  startRelapseDetectionCron();
  startWelcomeEmailCron();
  startSubscriptionExpiryCheckCron();
  startForumAIScreeningCron();
  startDataRetentionCron();
  startMonthlyReconciliationCron();

  // Daily backup at 2am IST
  const { scheduleBackup } = require('./backup');
  scheduleBackup(cron);
}

// ─── Welcome email: every hour — send to users who signed up in last hour ─────
function startWelcomeEmailCron() {
  cron.schedule('0 * * * *', safeAsync(async () => {
    const { isEmailConfigured } = require('./emailService');
    if (!isEmailConfigured()) return;

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

    const newUsers = await User.find({
      createdAt: { $gte: twoHoursAgo, $lt: oneHourAgo },
      email: { $exists: true, $ne: '' },
      welcomeEmailSent: { $ne: true },
    }).limit(20).lean();

    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
    });

    for (const user of newUsers) {
      try {
        await transporter.sendMail({
          from: `"MindGuard AI" <${process.env.ALERT_EMAIL}>`,
          to: user.email,
          subject: `Welcome to MindGuard AI, ${user.displayName}! 🧠`,
          html: `
            <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
              <h2 style="color:#6366f1;">Welcome to MindGuard AI 🧠</h2>
              <p style="color:#475569;">Hi <strong>${user.displayName}</strong>, we're so glad you're here.</p>
              <p style="color:#475569;">MindGuard is your private mental wellness companion — available 24/7 in Hindi, Marathi, and English.</p>
              <div style="background:#fff;border-radius:12px;padding:20px;margin:16px 0;border:1px solid #e2e8f0;">
                <p style="margin:0 0 12px;color:#1e293b;font-weight:700;">Get started:</p>
                <ul style="margin:0;padding-left:20px;color:#475569;font-size:14px;">
                  <li style="margin-bottom:8px;">💬 <a href="${process.env.FRONTEND_URL}/chat" style="color:#6366f1;">Chat with AI</a> — talk about anything</li>
                  <li style="margin-bottom:8px;">🧠 <a href="${process.env.FRONTEND_URL}/assessment" style="color:#6366f1;">Take an assessment</a> — PHQ-9 & GAD-7</li>
                  <li style="margin-bottom:8px;">🩺 <a href="${process.env.FRONTEND_URL}/doctors" style="color:#6366f1;">Find a therapist</a> — verified professionals</li>
                </ul>
              </div>
              <a href="${process.env.FRONTEND_URL}/dashboard" style="display:block;background:linear-gradient(135deg,#6c63ff,#8b5cf6);color:white;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;">Open Your Dashboard →</a>
              <p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:24px;">MindGuard AI · 100% anonymous · DPDP Act 2023 Compliant</p>
            </div>
          `,
        });
        await User.findByIdAndUpdate(user._id, { welcomeEmailSent: true });
        logger.info('Welcome email sent to: ' + user.displayName);
      } catch { /* per-user errors are non-fatal */ }
      await new Promise(r => setImmediate(r));
    }
  }), { timezone: 'Asia/Kolkata' });
  logger.info('Welcome email cron started (every hour)');
}

// ─── Relapse detection: every day at 7am IST ─────────────────────────────────
// Feature 9: Detects worsening PHQ-9/GAD-7 trends and sends alert
function startRelapseDetectionCron() {
  cron.schedule('0 7 * * *', safeAsync(async () => {
    const Assessment = require('../models/Assessment');
    const { createNotification } = require('../controllers/notificationController');

    // Find users who have taken PHQ-9 at least twice in last 30 days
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

      // Worsening = score increased by 5+ points
      if (latest - previous >= 5) {
        try {
          await createNotification(
            entry._id,
            'ai_checkin',
            'We noticed a change in your wellbeing',
            'Your recent check-in suggests things may be harder lately. We\'re here — would you like to talk or book a session? 💙',
            '/care-path'
          );
          logger.info('Relapse alert sent to user: ' + entry._id);
        } catch { /* non-blocking */ }
      }
      await new Promise(r => setImmediate(r));
    }
  }), { timezone: 'Asia/Kolkata' });
  logger.info('Relapse detection cron started (daily at 7am IST)');
}

module.exports = { startAllCronJobs };

// ─── Subscription expiry check: daily at 6am IST ─────────────────────────────
// Downgrades expired subscriptions to free plan
function startSubscriptionExpiryCheckCron() {
  cron.schedule('0 6 * * *', safeAsync(async () => {
    const Subscription = require('../models/Subscription');
    const { createNotification } = require('../controllers/notificationController');

    const now = new Date();

    // Find expired active subscriptions
    const expired = await Subscription.find({
      status: 'active',
      plan: { $ne: 'free' },
      endDate: { $lt: now },
      autoRenew: false,
    }).limit(100).lean();

    for (const sub of expired) {
      try {
        await Subscription.findByIdAndUpdate(sub._id, {
          plan: 'free',
          status: 'expired',
          aiChatsLimit: 20,
          sessionsIncluded: 0,
        });
        // Notify user
        await createNotification(
          sub.userId,
          'system',
          'Your subscription has expired',
          'Your plan has been downgraded to Free. Upgrade to continue unlimited access.',
          '/upgrade'
        );
        logger.info(`Subscription expired for user: ${sub.userId}`);
      } catch { /* non-blocking */ }
      await new Promise(r => setImmediate(r));
    }

    // Find subscriptions expiring in 3 days — send renewal reminder
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const expiringSoon = await Subscription.find({
      status: 'active',
      plan: { $ne: 'free' },
      endDate: { $gte: now, $lte: threeDaysFromNow },
      renewalReminderSent: { $ne: true },
    }).limit(100).lean();

    for (const sub of expiringSoon) {
      try {
        await createNotification(
          sub.userId,
          'system',
          'Your subscription expires in 3 days',
          `Your ${sub.plan} plan expires on ${new Date(sub.endDate).toLocaleDateString('en-IN')}. Renew to keep your access.`,
          '/upgrade'
        );
        await Subscription.findByIdAndUpdate(sub._id, { renewalReminderSent: true });
        logger.info(`Renewal reminder sent for user: ${sub.userId}`);
      } catch { /* non-blocking */ }
      await new Promise(r => setImmediate(r));
    }

    if (expired.length > 0 || expiringSoon.length > 0) {
      logger.info(`Subscription check: ${expired.length} expired, ${expiringSoon.length} expiring soon`);
    }
  }), { timezone: 'Asia/Kolkata' });
  logger.info('Subscription expiry check cron started (daily at 6am IST)');
}

// ─── Forum AI screening: every 5 min — screen new posts with Gemini ──────────
// v2 arch: async AI content screening after publish (catches nuanced violations)
function startForumAIScreeningCron() {
  if (!process.env.GEMINI_API_KEY) return; // skip if AI not configured

  cron.schedule('*/5 * * * *', safeAsync(async () => {
    const ForumPost = require('../models/ForumPost');
    const { GoogleGenerativeAI } = require('@google/generative-ai');

    // Find posts published in last 6 min that haven't been AI-screened yet
    const sixMinAgo = new Date(Date.now() - 6 * 60 * 1000);
    const posts = await ForumPost.find({
      moderationStatus: 'visible',
      createdAt: { $gte: sixMinAgo },
    }).limit(10).lean();

    if (posts.length === 0) return;

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' });

    for (const post of posts) {
      try {
        const prompt = `You are a content moderator for a mental health community platform in India.
Review this forum post and return ONLY valid JSON, no markdown:
{"safe":true,"reason":"","severity":"low"}

severity must be: low, medium, or high
Check for: medical advice ("take this medication"), off-platform solicitation, harassment, crisis content, spam.
Do NOT flag general emotional sharing, venting, or seeking support — that is the purpose of this platform.

Post: "${post.content.slice(0, 500)}"`;

        const result = await model.generateContent(prompt);
        const raw = result.response.text().replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        const match = raw.match(/\{[\s\S]*\}/);
        if (!match) continue;

        const screening = JSON.parse(match[0]);

        if (!screening.safe && screening.severity === 'high') {
          await ForumPost.findByIdAndUpdate(post._id, {
            moderationStatus: 'auto_hidden',
            moderationReason: `ai_screen: ${screening.reason}`,
          });
          logger.warn(`Forum AI screen: auto-hidden post ${post._id} — ${screening.reason}`);
        } else if (!screening.safe && screening.severity === 'medium') {
          // Flag for review but keep visible
          await ForumPost.findByIdAndUpdate(post._id, {
            moderationReason: `ai_flag: ${screening.reason}`,
          });
          logger.info(`Forum AI screen: flagged post ${post._id} for review — ${screening.reason}`);
        }
      } catch { /* per-post errors are non-fatal */ }
      await new Promise(r => setImmediate(r));
    }
  }), { timezone: 'Asia/Kolkata' });
  logger.info('Forum AI screening cron started (every 5 min)');
}

// ─── Monthly data retention cleanup: 1st of each month at 3am IST ────────────
// v2 arch: archive/delete records past retentionExpiresAt
function startDataRetentionCron() {
  cron.schedule('0 3 1 * *', safeAsync(async () => {
    const now = new Date();
    const ChatMessage = require('../models/ChatMessage');
    const MoodLog = require('../models/MoodLog');
    const Assessment = require('../models/Assessment');
    const SessionSummary = require('../models/SessionSummary');

    // Delete expired chat messages (2yr retention)
    const chatResult = await ChatMessage.deleteMany({ retentionExpiresAt: { $lt: now } });
    if (chatResult.deletedCount > 0) logger.info(`Retention: deleted ${chatResult.deletedCount} expired chat messages`);

    // Delete expired mood logs (3yr retention)
    const moodResult = await MoodLog.deleteMany({ retentionExpiresAt: { $lt: now } });
    if (moodResult.deletedCount > 0) logger.info(`Retention: deleted ${moodResult.deletedCount} expired mood logs`);

    // Log assessment and session summary expiry (don't delete — archive flag only)
    const expiredAssessments = await Assessment.countDocuments({ retentionExpiresAt: { $lt: now } });
    const expiredSummaries = await SessionSummary.countDocuments({ retentionExpiresAt: { $lt: now } });
    if (expiredAssessments > 0 || expiredSummaries > 0) {
      logger.warn(`Retention: ${expiredAssessments} assessments and ${expiredSummaries} session summaries past retention date — manual archive required`);
    }
  }), { timezone: 'Asia/Kolkata' });
  logger.info('Data retention cleanup cron started (1st of each month at 3am IST)');
}

// ─── Monthly reconciliation: 1st of each month at 4am IST ────────────────────
// v2 arch: sum paid bookings, flag discrepancies, email admin
function startMonthlyReconciliationCron() {
  cron.schedule('0 4 1 * *', safeAsync(async () => {
    const { isEmailConfigured } = require('./emailService');
    if (!isEmailConfigured()) return;

    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const monthStr = lastMonth.toISOString().slice(0, 7); // YYYY-MM

    const Booking = require('../models/Booking');
    const Doctor = require('../models/Doctor');

    const result = await Booking.aggregate([
      { $match: { paymentStatus: 'paid', date: { $regex: `^${monthStr}` } } },
      { $group: { _id: null, totalGross: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    const gross = result[0]?.totalGross || 0;
    const count = result[0]?.count || 0;
    const platformRevenue = Math.round(gross * 0.2);
    const doctorPayouts = Math.round(gross * 0.8);

    // Check for doctors with pending payouts
    const pendingPayouts = await Doctor.find({ 'payoutLedger.pendingPayout': { $gt: 0 } })
      .select('name email payoutLedger').lean();

    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
    });

    await transporter.sendMail({
      from: `"MindGuard AI" <${process.env.ALERT_EMAIL}>`,
      to: process.env.ALERT_EMAIL,
      subject: `Monthly Reconciliation Report — ${monthStr}`,
      html: `
        <h2>MindGuard Monthly Reconciliation — ${monthStr}</h2>
        <p><strong>Total Bookings Paid:</strong> ${count}</p>
        <p><strong>Total Gross:</strong> ₹${gross.toLocaleString()}</p>
        <p><strong>Platform Revenue (20%):</strong> ₹${platformRevenue.toLocaleString()}</p>
        <p><strong>Doctor Payouts (80%):</strong> ₹${doctorPayouts.toLocaleString()}</p>
        <hr/>
        <h3>Pending Payouts (${pendingPayouts.length} doctors)</h3>
        ${pendingPayouts.map(d => `<p>${d.name} — ₹${d.payoutLedger?.pendingPayout || 0}</p>`).join('')}
        <p><em>Please verify against Razorpay dashboard and process pending payouts.</em></p>
      `,
    }).catch(() => {});

    logger.info(`Monthly reconciliation: ${count} bookings, ₹${gross} gross, ${pendingPayouts.length} pending payouts`);
  }), { timezone: 'Asia/Kolkata' });
  logger.info('Monthly reconciliation cron started (1st of each month at 4am IST)');
}
