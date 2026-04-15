const nodemailer = require('nodemailer');
const logger = require('./logger');
const { OTP: RedisOTP, Cache } = require('./redisClient');

const OTP_TTL = 600; // 10 minutes in seconds

function generateOTP() {
  return require('crypto').randomInt(100000, 1000000).toString();
}

function isEmailConfigured() {
  const email = process.env.ALERT_EMAIL || '';
  const pass  = process.env.ALERT_EMAIL_PASSWORD || '';
  return (
    email.length > 0 &&
    !email.includes('YOUR_EMAIL') &&
    pass.length > 0 &&
    !pass.includes('YOUR_APP_PASSWORD')
  );
}

function createTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.ALERT_EMAIL,
      pass: process.env.ALERT_EMAIL_PASSWORD,
    },
  });
}

async function sendOTPEmail(toEmail, displayName, otp) {
  if (!isEmailConfigured()) {
    logger.debug(`DEV EMAIL — To: ${toEmail}, User: ${displayName}, OTP: ${otp}`);
    return { devMode: true, otp };
  }

  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"MindGuard AI" <${process.env.ALERT_EMAIL}>`,
    to: toEmail,
    subject: 'MindGuard AI — Password Reset OTP',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
        <h2 style="color:#6366f1;margin-bottom:8px;">MindGuard AI 🧠</h2>
        <p style="color:#475569;font-size:16px;">Hi <strong>${displayName}</strong>,</p>
        <p style="color:#475569;">Your password reset OTP is:</p>
        <div style="background:#fff;border:2px solid #e2e8f0;border-radius:12px;padding:24px;text-align:center;margin:24px 0;">
          <span style="font-size:40px;font-weight:900;letter-spacing:12px;color:#6366f1;">${otp}</span>
        </div>
        <p style="color:#94a3b8;font-size:14px;">This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
        <p style="color:#94a3b8;font-size:12px;margin-top:24px;">If you didn't request this, ignore this email.</p>
      </div>
    `,
  });
  return { devMode: false };
}

async function sendBookingConfirmationEmail(toEmail, { patientName, doctorName, date, time, duration, mode, sessionLink, invoiceId, amount }) {
  if (!isEmailConfigured() || !toEmail) return;
  const transporter = createTransporter();
  // Escape all user-controlled fields to prevent HTML injection
  const safePatient = escapeHtml(patientName);
  const safeDoctor = escapeHtml(doctorName);
  const safeDate = escapeHtml(date);
  const safeTime = escapeHtml(time);
  const safeDuration = escapeHtml(String(duration));
  const safeMode = escapeHtml(mode);
  const safeInvoiceId = escapeHtml(invoiceId);
  const safeAmount = escapeHtml(String(amount));
  // sessionLink must be a valid https URL — reject anything else
  const safeSessionLink = (typeof sessionLink === 'string' && /^https?:\/\//.test(sessionLink))
    ? sessionLink : '#';
  await transporter.sendMail({
    from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
    to: toEmail,
    subject: `Session Confirmed — ${safeDoctor} on ${safeDate}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:0;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
        <div style="background:linear-gradient(135deg,#6c63ff,#8b5cf6);padding:28px 32px;">
          <h2 style="color:white;margin:0;font-size:20px;">MindGuard Care 🧠</h2>
          <p style="color:rgba(255,255,255,0.85);margin:4px 0 0;font-size:13px;">Your session is confirmed</p>
        </div>
        <div style="padding:28px 32px;">
          <p style="color:#1e293b;font-size:15px;margin-bottom:20px;">Hi <strong>${safePatient}</strong>, your therapy session has been booked successfully!</p>
          <div style="background:#f8fafc;border-radius:12px;padding:20px;margin-bottom:20px;">
            <table style="width:100%;border-collapse:collapse;">
              <tr><td style="color:#64748b;font-size:13px;padding:6px 0;">Therapist</td><td style="color:#1e293b;font-size:13px;font-weight:700;text-align:right;">${safeDoctor}</td></tr>
              <tr><td style="color:#64748b;font-size:13px;padding:6px 0;">Date</td><td style="color:#1e293b;font-size:13px;font-weight:700;text-align:right;">${safeDate}</td></tr>
              <tr><td style="color:#64748b;font-size:13px;padding:6px 0;">Time</td><td style="color:#1e293b;font-size:13px;font-weight:700;text-align:right;">${safeTime}</td></tr>
              <tr><td style="color:#64748b;font-size:13px;padding:6px 0;">Duration</td><td style="color:#1e293b;font-size:13px;font-weight:700;text-align:right;">${safeDuration} minutes</td></tr>
              <tr><td style="color:#64748b;font-size:13px;padding:6px 0;">Mode</td><td style="color:#1e293b;font-size:13px;font-weight:700;text-align:right;text-transform:capitalize;">${safeMode}</td></tr>
              <tr><td style="color:#64748b;font-size:13px;padding:6px 0;">Amount Paid</td><td style="color:#16a34a;font-size:13px;font-weight:700;text-align:right;">₹${safeAmount}</td></tr>
              <tr><td style="color:#64748b;font-size:13px;padding:6px 0;">Invoice ID</td><td style="color:#6c63ff;font-size:12px;text-align:right;">${safeInvoiceId}</td></tr>
            </table>
          </div>
          <a href="${safeSessionLink}" style="display:block;background:linear-gradient(135deg,#6c63ff,#8b5cf6);color:white;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;margin-bottom:16px;">Join Session →</a>
          <p style="color:#94a3b8;font-size:12px;text-align:center;">You'll receive a reminder 1 hour before your session.</p>
        </div>
        <div style="background:#f8fafc;padding:16px 32px;border-top:1px solid #e2e8f0;">
          <p style="color:#94a3b8;font-size:11px;text-align:center;margin:0;">MindGuard Care · DPDP Act 2023 Compliant · support@mindguard.care</p>
        </div>
      </div>
    `,
  });
}

// Escape HTML to prevent XSS in email templates — user-controlled content must always go through this
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

async function sendSessionSummaryEmail(toEmail, { patientName, doctorName, date, summary, recommendations, followUpInterval, bookingId }) {
  if (!isEmailConfigured() || !toEmail) return;
  const transporter = createTransporter();
  // Escape all user-controlled fields — summary and recommendations come from AI but
  // may contain user-provided content (session notes, doctor input) — must be escaped
  const safeSummary = escapeHtml(summary);
  const safePatientName = escapeHtml(patientName);
  const safeDoctorName = escapeHtml(doctorName);
  const safeDate = escapeHtml(date);
  const safeFollowUp = escapeHtml(followUpInterval || '2 weeks');
  const recList = recommendations?.map(r =>
    `<li style="color:#475569;font-size:13px;margin-bottom:6px;">${escapeHtml(r)}</li>`
  ).join('') || '';
  await transporter.sendMail({
    from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
    to: toEmail,
    subject: `Your Session Summary — ${safeDate}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:0;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
        <div style="background:linear-gradient(135deg,#6c63ff,#8b5cf6);padding:28px 32px;">
          <h2 style="color:white;margin:0;font-size:20px;">Session Summary 📋</h2>
          <p style="color:rgba(255,255,255,0.85);margin:4px 0 0;font-size:13px;">MindGuard Care</p>
        </div>
        <div style="padding:28px 32px;">
          <p style="color:#1e293b;font-size:15px;">Hi <strong>${safePatientName}</strong>, here's your session summary from ${safeDate} with ${safeDoctorName}.</p>
          <div style="background:#f8fafc;border-radius:12px;padding:16px;margin:16px 0;">
            <p style="color:#1e293b;font-size:13px;font-weight:700;margin:0 0 8px;">Session Overview</p>
            <p style="color:#475569;font-size:13px;margin:0;line-height:1.6;">${safeSummary}</p>
          </div>
          ${recList ? `<div style="margin:16px 0;"><p style="color:#1e293b;font-size:13px;font-weight:700;margin:0 0 8px;">Recommendations</p><ul style="margin:0;padding-left:20px;">${recList}</ul></div>` : ''}
          <p style="color:#64748b;font-size:13px;">Recommended follow-up: <strong>${safeFollowUp}</strong></p>
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/bookings/${bookingId}/summary" style="display:block;background:linear-gradient(135deg,#6c63ff,#8b5cf6);color:white;text-align:center;padding:14px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;margin-top:20px;">View Full Summary →</a>
        </div>
        <div style="background:#f8fafc;padding:16px 32px;border-top:1px solid #e2e8f0;">
          <p style="color:#94a3b8;font-size:11px;text-align:center;margin:0;">MindGuard Care · DPDP Act 2023 Compliant</p>
        </div>
      </div>
    `,
  });
}

async function storeOTP(key, otp) {
  // Store in Redis with 10-minute TTL
  const success = await RedisOTP.set(key.toLowerCase(), otp, OTP_TTL);
  if (success) {
    // Reset failed attempt counter when a new OTP is issued
    await Cache.delete(`otp:fail:${key.toLowerCase()}`);
  }
  return success;
}

async function verifyOTP(key, otp) {
  const normKey = key.toLowerCase();
  const stored = await RedisOTP.get(normKey);
  if (!stored) return { valid: false, reason: 'OTP not found or expired' };

  // Brute-force protection — lock after 5 failed attempts
  const failKey = `otp:fail:${normKey}`;
  const fails = parseInt((await Cache.get(failKey)) || '0', 10);
  if (fails >= 5) {
    return { valid: false, reason: 'Too many incorrect attempts. Request a new OTP.' };
  }

  if (stored !== otp) {
    // Increment failure counter (TTL matches OTP TTL so it auto-expires)
    await Cache.increment(failKey);
    await Cache.set(failKey, fails + 1, OTP_TTL);
    const remaining = 5 - (fails + 1);
    return { valid: false, reason: `Invalid OTP. ${remaining} attempt(s) remaining.` };
  }

  // Valid — delete both OTP and failure counter
  await RedisOTP.delete(normKey);
  await Cache.delete(failKey);
  return { valid: true };
}

// Rate-limit OTP send requests — max 3 per identifier per 15 minutes
async function checkOTPRateLimit(identifier) {
  const key = `otp:rate:${identifier.toLowerCase()}`;
  try {
    const count = await Cache.increment(key);
    if (count === 1) {
      await Cache.set(key, 1, 15 * 60); // 15-minute window
    }
    if (count > 3) {
      // Calculate minutes left (approximate)
      const minutesLeft = 15;
      return { allowed: false, minutesLeft };
    }
  } catch (error) {
    logger.warn('OTP rate limit check failed, allowing request:', error.message);
    // Redis unavailable — allow
  }
  return { allowed: true };
}

async function sendPhoneOTPEmail(toEmail, displayName, otp) {
  if (!isEmailConfigured()) return { devMode: true, otp };
  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"MindGuard AI" <${process.env.ALERT_EMAIL}>`,
    to: toEmail,
    subject: 'MindGuard AI — Phone Login OTP',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
        <h2 style="color:#6366f1;margin-bottom:8px;">MindGuard AI 🧠</h2>
        <p style="color:#475569;font-size:16px;">Hi <strong>${displayName}</strong>,</p>
        <p style="color:#475569;">Your phone login OTP is:</p>
        <div style="background:#fff;border:2px solid #e2e8f0;border-radius:12px;padding:24px;text-align:center;margin:24px 0;">
          <span style="font-size:40px;font-weight:900;letter-spacing:12px;color:#6366f1;">${otp}</span>
        </div>
        <p style="color:#94a3b8;font-size:14px;">This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
        <p style="color:#94a3b8;font-size:12px;margin-top:24px;">If you didn't request this, ignore this email.</p>
      </div>
    `,
  });
  return { devMode: false };
}

module.exports = { generateOTP, sendOTPEmail, sendPhoneOTPEmail, sendBookingConfirmationEmail, sendSessionSummaryEmail, storeOTP, verifyOTP, isEmailConfigured, checkOTPRateLimit };
