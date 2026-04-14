// staleApplicationAlertJob.js — spec task 23.1
// Every 6 hours: alert admin if any doctor application has been pending/under_review for >48 hours
const logger = require('../logger');

module.exports = async function staleApplicationAlertJob() {
  const Doctor = require('../../models/Doctor');
  const { isEmailConfigured } = require('../../utils/emailService');

  const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);

  const staleDoctors = await Doctor.find({
    verificationStatus: { $in: ['pending', 'under_review'] },
    updatedAt: { $lt: fortyEightHoursAgo },
  }).select('name email verificationStatus updatedAt createdAt');

  if (!staleDoctors.length) {
    logger.info('staleApplicationAlertJob: no stale applications found');
    return;
  }

  logger.warn(`staleApplicationAlertJob: ${staleDoctors.length} stale application(s) found`);

  if (!process.env.ALERT_EMAIL || !isEmailConfigured()) {
    logger.warn('staleApplicationAlertJob: email not configured — skipping admin alert');
    return;
  }

  const esc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const list = staleDoctors
    .map(d => `<li>Dr. ${esc(d.name)} — status: ${esc(d.verificationStatus)} — last updated: ${esc(d.updatedAt?.toDateString())}</li>`)
    .join('');

  const nodemailer = require('nodemailer');
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
  });

  await transporter.sendMail({
    from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
    to: process.env.ALERT_EMAIL,
    subject: `⚠️ ${staleDoctors.length} stale doctor application(s) require review`,
    html: `<p>The following doctor applications have been waiting for more than 48 hours without admin action:</p><ul>${list}</ul><p><a href="${process.env.FRONTEND_URL}/admin">Review in Admin Panel →</a></p>`,
  }).catch(err => logger.warn(`staleApplicationAlertJob: email send failed: ${err.message}`));

  logger.info(`staleApplicationAlertJob: alert sent for ${staleDoctors.length} stale application(s)`);
};
