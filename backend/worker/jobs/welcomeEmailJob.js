// welcomeEmailJob.js — sends welcome emails to users who signed up in the last hour
const User = require('../../models/User');
const nodemailer = require('nodemailer');
const logger = require('../logger');

async function welcomeEmailJob() {
  const { isEmailConfigured } = require('../../utils/emailService');
  if (!isEmailConfigured()) return;

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

  const newUsers = await User.find({
    createdAt: { $gte: twoHoursAgo, $lt: oneHourAgo },
    email: { $exists: true, $ne: '' },
    welcomeEmailSent: { $ne: true },
  }).limit(20).lean();

  if (newUsers.length === 0) return;

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
  });

  for (const user of newUsers) {
    try {
      const safeName = String(user.displayName || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      await transporter.sendMail({
        from: `"MindGuard AI" <${process.env.ALERT_EMAIL}>`,
        to: user.email,
        subject: `Welcome to MindGuard AI, ${safeName}! 🧠`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
            <h2 style="color:#6366f1;">Welcome to MindGuard AI 🧠</h2>
            <p style="color:#475569;">Hi <strong>${safeName}</strong>, we're so glad you're here.</p>
            <p style="color:#475569;">MindGuard is your private mental wellness companion — available 24/7 in Hindi, Marathi, and English.</p>
            <div style="background:#fff;border-radius:12px;padding:20px;margin:16px 0;border:1px solid #e2e8f0;">
              <p style="margin:0 0 12px;color:#1e293b;font-weight:700;">Get started:</p>
              <ul style="margin:0;padding-left:20px;color:#475569;font-size:14px;">
                <li style="margin-bottom:8px;">💬 <a href="${process.env.FRONTEND_URL}/chat" style="color:#6366f1;">Chat with AI</a></li>
                <li style="margin-bottom:8px;">🧠 <a href="${process.env.FRONTEND_URL}/assessment" style="color:#6366f1;">Take an assessment</a></li>
                <li style="margin-bottom:8px;">🩺 <a href="${process.env.FRONTEND_URL}/doctors" style="color:#6366f1;">Find a therapist</a></li>
              </ul>
            </div>
            <a href="${process.env.FRONTEND_URL}/dashboard" style="display:block;background:linear-gradient(135deg,#6c63ff,#8b5cf6);color:white;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;">Open Your Dashboard →</a>
            <p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:24px;">MindGuard AI · 100% anonymous · DPDP Act 2023 Compliant</p>
          </div>
        `,
      });
      await User.findByIdAndUpdate(user._id, { welcomeEmailSent: true });
      logger.info(`Welcome email sent to ${user.displayName}`, { job: 'welcomeEmail' });
    } catch (err) {
      logger.warn(`Welcome email failed for ${user.displayName}: ${err.message}`, { job: 'welcomeEmail' });
    }
    await new Promise(r => setImmediate(r));
  }
}

module.exports = welcomeEmailJob;
