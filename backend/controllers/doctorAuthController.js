const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const redisClient = require('../utils/redisClient');
const logger = require('../utils/logger');

const LOCKOUT_MAX = 5;
const LOCKOUT_TTL = 30 * 60; // 30 minutes in seconds
const REFRESH_TTL = 30 * 24 * 60 * 60; // 30 days

// User access token: 15 minutes (standard security)
const generateToken = (id, tokenVersion = 0, role = 'doctor') =>
  jwt.sign({ id, tokenVersion, role }, process.env.JWT_SECRET, { expiresIn: '15m', algorithm: 'HS256' });

// Doctor access token: 1 hour (longer sessions with patients)
// Doctors need longer token validity because:
// 1. They conduct 45-60 minute therapy sessions
// 2. They review patient records during sessions
// 3. They write session notes immediately after
// 4. Frequent re-authentication disrupts clinical workflow
const generateDoctorToken = (id, tokenVersion = 0, role = 'doctor') =>
  jwt.sign({ id, tokenVersion, role }, process.env.JWT_SECRET, { expiresIn: '1h', algorithm: 'HS256' });

const generateRefreshToken = (id) =>
  jwt.sign({ id, type: 'refresh' }, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh', { expiresIn: '30d', algorithm: 'HS256' });

async function storeRefreshTokenHash(userId, refreshToken) {
  const hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  await redisClient.storeRefreshToken(userId, hash, REFRESH_TTL);
}

async function deleteRefreshTokenHash(userId) {
  await redisClient.deleteRefreshToken(userId);
}

// Set HttpOnly cookies for doctor auth — mirrors authController.setAuthCookies
function setDoctorAuthCookies(res, token, refreshToken) {
  const isProd = process.env.NODE_ENV === 'production';
  const cookieOpts = { httpOnly: true, secure: isProd, sameSite: 'strict', path: '/' };
  res.cookie('mg_token', token, { ...cookieOpts, maxAge: 60 * 60 * 1000 }); // 1 hour for doctors (longer sessions)
  if (refreshToken) {
    res.cookie('mg_refresh', refreshToken, { ...cookieOpts, maxAge: 30 * 24 * 60 * 60 * 1000 });
  }
  res.cookie('mindguard_auth', '1', {
    httpOnly: false, secure: isProd, sameSite: 'strict', path: '/', maxAge: 15 * 60 * 1000, // 15 min
  });
}

function clearDoctorAuthCookies(res) {
  const opts = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/' };
  res.clearCookie('mg_token', opts);
  res.clearCookie('mg_refresh', opts);
  res.clearCookie('mindguard_auth', { ...opts, httpOnly: false });
}

// ─── POST /api/doctor-auth/register ──────────────────────────────────────────
// Links a doctor registration to a User account for login
const doctorRegisterAuth = async (req, res) => {
  try {
    const { doctorId, password } = req.body;
    if (!doctorId || !password) return res.status(400).json({ success: false, message: 'doctorId and password required' });
    if (password.length < 8) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    // Check if already linked
    const existing = await User.findOne({ linkedDoctorId: doctorId });
    if (existing) return res.status(400).json({ success: false, message: 'This doctor account is already linked. Please login.' });

    // Create a User account for the doctor
    const displayName = `dr_${doctor.name.toLowerCase().replace(/\s+/g, '_').slice(0, 20)}_${Date.now().toString().slice(-4)}`;
    const user = await User.create({
      displayName,
      avatar: '🧠',
      password,
      email: doctor.email,
      role: 'doctor',
      linkedDoctorId: doctorId,
      badges: [],
    });

    const token = generateDoctorToken(user._id, user.tokenVersion || 0, 'doctor');
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshTokenHash(user._id, refreshToken);
    setDoctorAuthCookies(res, token, refreshToken);
    res.set('Cache-Control', 'no-store');
    res.set('Pragma', 'no-cache');
    return res.status(201).json({
      success: true,
      message: 'Doctor account created. You can now login.',
      data: { token, refreshToken, user: { id: user._id, displayName: user.displayName, role: 'doctor', doctorId } },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/doctor-auth/login ─────────────────────────────────────────────
const doctorLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

    const emailKey = email.toLowerCase().trim();

    // Check lockout
    const lockKey = `doctor_lockout:${emailKey}`;
    const isLockedOut = await redisClient.isDoctorLockedOut(emailKey);
    if (isLockedOut) {
      return res.status(429).json({
        success: false,
        message: `Account locked due to too many failed attempts. Try again in 30 minutes.`,
      });
    }

    // Find doctor by email
    const doctor = await Doctor.findOne({ email: emailKey });
    if (!doctor) {
      // Increment lockout counter even for non-existent emails (prevent enumeration)
      await redisClient.incrementLoginAttempts(emailKey);
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Find linked user account
    const user = await User.findOne({ linkedDoctorId: doctor._id });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'No login account found. Please set up your password first.',
        needsSetup: true,
        doctorId: doctor._id,
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      // Increment lockout counter
      const newAttempts = await redisClient.incrementLoginAttempts(emailKey);
      const remaining = LOCKOUT_MAX - newAttempts;
      if (remaining <= 0) {
        // Set lockout
        await redisClient.setDoctorLockout(emailKey, LOCKOUT_TTL);
        logger.warn(`Doctor account locked: ${emailKey}`);
        
        // Send lockout notification email
        if (doctor.email) {
          setImmediate(async () => {
            try {
              const { isEmailConfigured } = require('../utils/emailService');
              if (isEmailConfigured()) {
                const nodemailer = require('nodemailer');
                const transporter = nodemailer.createTransport({
                  service: 'gmail',
                  auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD }
                });
                
                const safeName = String(doctor.name || 'Doctor').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                
                await transporter.sendMail({
                  from: `"MindGuard Care Security" <${process.env.ALERT_EMAIL}>`,
                  to: doctor.email,
                  subject: '🔒 Account Locked - Too Many Failed Login Attempts',
                  html: `
                    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
                      <h2 style="color:#dc2626;">🔒 Account Locked</h2>
                      <p style="color:#475569;">Hi Dr. ${safeName},</p>
                      <p style="color:#475569;">
                        Your account has been temporarily locked due to too many failed login attempts.
                      </p>
                      <div style="background:#fee2e2;border-left:4px solid #dc2626;padding:16px;margin:16px 0;border-radius:8px;">
                        <strong style="color:#991b1b;">Security Notice</strong>
                        <p style="color:#991b1b;margin:8px 0 0 0;font-size:14px;">
                          Your account will be automatically unlocked in 30 minutes. If this wasn't you, please contact support immediately.
                        </p>
                      </div>
                      <p style="color:#475569;font-size:14px;">
                        <strong>Time:</strong> ${new Date().toLocaleString()}<br>
                        <strong>IP Address:</strong> ${req.ip || 'Unknown'}
                      </p>
                      <a href="${process.env.FRONTEND_URL}/forgot-password" 
                         style="display:inline-block;background:linear-gradient(135deg,#6c63ff,#8b5cf6);color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700;margin-top:16px;">
                        Reset Password →
                      </a>
                      <p style="color:#94a3b8;font-size:12px;margin-top:24px;">
                        MindGuard Care Security Team · DPDP Act 2023 Compliant
                      </p>
                    </div>
                  `,
                }).catch(() => {});
              }
            } catch { /* non-blocking */ }
          });
        }
        
        return res.status(429).json({ success: false, message: `Account locked for 30 minutes after too many failed attempts.` });
      }
      return res.status(401).json({ success: false, message: `Invalid email or password. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.` });
    }

    // Successful login — clear lockout counter
    await redisClient.resetLoginAttempts(emailKey);

    const token = generateDoctorToken(user._id, user.tokenVersion || 0, 'doctor');
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshTokenHash(user._id, refreshToken);

    // v2 arch: track last login for account activity
    User.findByIdAndUpdate(user._id, {
      lastLoginAt: new Date(),
      lastLoginIP: req.ip,
      lastLoginDevice: (req.headers['user-agent'] || '').slice(0, 200),
    }).catch(() => {});

    // If 2FA is enabled, signal the frontend to show the challenge
    if (user.twoFactorEnabled) {
      res.set('Cache-Control', 'no-store');
      res.set('Pragma', 'no-cache');
      return res.json({
        success: true,
        message: '2FA required',
        data: {
          token, // temporary token — only valid for 2FA verification
          requires2FA: true,
          user: {
            id: user._id,
            displayName: user.displayName,
            role: 'doctor',
            doctorId: doctor._id,
            doctorName: doctor.name,
          },
        },
      });
    }

    res.set('Cache-Control', 'no-store');
    res.set('Pragma', 'no-cache');
    setDoctorAuthCookies(res, token, refreshToken);
    return res.json({
      success: true,
      message: `Welcome back, Dr. ${doctor.name}!`,
      data: {
        token,
        refreshToken,
        user: {
          id: user._id,
          displayName: user.displayName,
          role: 'doctor',
          doctorId: doctor._id,
          doctorName: doctor.name,
          doctorCategory: doctor.category,
          isVerified: doctor.isVerified,
          verificationStatus: doctor.verificationStatus,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/doctor-auth/setup-password ────────────────────────────────────
// For doctors who registered but haven't set up login yet
const setupPassword = async (req, res) => {
  try {
    const { doctorId, email, password } = req.body;
    if (!doctorId || !email || !password) return res.status(400).json({ success: false, message: 'All fields required' });
    if (password.length < 8) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });

    const doctor = await Doctor.findOne({ _id: doctorId, email: email.toLowerCase() });
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found or email mismatch' });

    const existing = await User.findOne({ linkedDoctorId: doctorId });
    if (existing) return res.status(400).json({ success: false, message: 'Password already set. Please login.' });

    const displayName = `dr_${doctor.name.toLowerCase().replace(/\s+/g, '_').slice(0, 20)}_${Date.now().toString().slice(-4)}`;
    const user = await User.create({
      displayName, avatar: '🧠', password, email: doctor.email,
      role: 'doctor', linkedDoctorId: doctorId, badges: [],
    });

    const token = generateDoctorToken(user._id, user.tokenVersion || 0, 'doctor');
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshTokenHash(user._id, refreshToken);
    setDoctorAuthCookies(res, token, refreshToken);
    res.set('Cache-Control', 'no-store');
    res.set('Pragma', 'no-cache');
    return res.json({
      success: true,
      message: 'Password set successfully. You can now login.',
      data: { token, refreshToken, user: { id: user._id, displayName, role: 'doctor', doctorId } },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { doctorLogin, doctorRegisterAuth, setupPassword };
