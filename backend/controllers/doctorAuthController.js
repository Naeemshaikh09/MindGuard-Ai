const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const redis = require('../utils/redisClient');
const logger = require('../utils/logger');

const LOCKOUT_MAX = 5;
const LOCKOUT_TTL = 30 * 60; // 30 minutes in seconds
const REFRESH_TTL = 30 * 24 * 60 * 60; // 30 days

const generateToken = (id, tokenVersion = 0, role = 'doctor') =>
  jwt.sign({ id, tokenVersion, role }, process.env.JWT_SECRET, { expiresIn: '15m', algorithm: 'HS256' });

const generateRefreshToken = (id) =>
  jwt.sign({ id, type: 'refresh' }, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh', { expiresIn: '30d', algorithm: 'HS256' });

async function storeRefreshToken(userId, refreshToken) {
  const hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  await redis.set(`rt:${userId}`, hash, 'EX', REFRESH_TTL).catch(() => {});
}

// Set HttpOnly cookies for doctor auth — mirrors authController.setAuthCookies
function setDoctorAuthCookies(res, token, refreshToken) {
  const isProd = process.env.NODE_ENV === 'production';
  const cookieOpts = { httpOnly: true, secure: isProd, sameSite: 'strict', path: '/' };
  res.cookie('mg_token', token, { ...cookieOpts, maxAge: 15 * 60 * 1000 }); // 15 min for doctors (matches user tokens)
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

    const token = generateToken(user._id, user.tokenVersion || 0, 'doctor');
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshToken(user._id, refreshToken);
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
    const attempts = parseInt(await redis.get(lockKey) || '0', 10);
    if (attempts >= LOCKOUT_MAX) {
      const ttl = await redis.ttl(lockKey);
      return res.status(429).json({
        success: false,
        message: `Account locked due to too many failed attempts. Try again in ${Math.ceil(ttl / 60)} minutes.`,
      });
    }

    // Find doctor by email
    const doctor = await Doctor.findOne({ email: emailKey });
    if (!doctor) {
      // Atomic increment with expiry — avoids race condition between incr and expire
      const pipeline = redis.pipeline ? redis.pipeline() : null;
      if (pipeline) {
        pipeline.incr(lockKey);
        pipeline.expire(lockKey, LOCKOUT_TTL);
        await pipeline.exec().catch(() => {});
      } else {
        await redis.incr(lockKey).catch(() => {});
        await redis.expire(lockKey, LOCKOUT_TTL).catch(() => {});
      }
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
      // Atomic increment with expiry
      const pipeline = redis.pipeline ? redis.pipeline() : null;
      let newAttempts;
      if (pipeline) {
        const results = await pipeline.incr(lockKey).expire(lockKey, LOCKOUT_TTL).exec().catch(() => [[null, 1]]);
        newAttempts = results?.[0]?.[1] ?? 1;
      } else {
        newAttempts = await redis.incr(lockKey).catch(() => 1);
        await redis.expire(lockKey, LOCKOUT_TTL).catch(() => {});
      }
      const remaining = LOCKOUT_MAX - newAttempts;
      if (remaining <= 0) {
        logger.warn(`Doctor account locked: ${emailKey}`);
        return res.status(429).json({ success: false, message: `Account locked for 30 minutes after too many failed attempts.` });
      }
      return res.status(401).json({ success: false, message: `Invalid email or password. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.` });
    }

    // Successful login — clear lockout counter
    await redis.del(lockKey).catch(() => {});

    const token = generateToken(user._id, user.tokenVersion || 0, 'doctor');
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshToken(user._id, refreshToken);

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

    const token = generateToken(user._id, user.tokenVersion || 0, 'doctor');
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshToken(user._id, refreshToken);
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
