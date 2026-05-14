const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const MoodLog = require('../models/MoodLog');
const ChatMessage = require('../models/ChatMessage');
const Assessment = require('../models/Assessment');
const JournalEntry = require('../models/JournalEntry');
const ForumPost = require('../models/ForumPost');
const { generateOTP, sendOTPEmail, isEmailConfigured } = require('../utils/emailService');
const redisClient = require('../utils/redisClient');
const logger = require('../utils/logger');
const { logAuthFailure } = require('../middleware/securityLogger');

const REFRESH_TTL = 30 * 24 * 60 * 60; // 30 days in seconds

const generateToken = (id, tokenVersion = 0) => {
  return jwt.sign({ id, tokenVersion }, process.env.JWT_SECRET, {
    expiresIn: '15m',
    algorithm: 'HS256',
  });
};

const generateRefreshToken = (id) => {
  return jwt.sign({ id, type: 'refresh' }, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh', {
    expiresIn: '30d',
    algorithm: 'HS256',
  });
};

// ─── Helper: set HttpOnly auth cookie ────────────────────────────────────────
// Sets the JWT in an HttpOnly cookie so it's inaccessible to JavaScript (XSS protection).
// Also returned in the JSON body for backward compat with existing clients.
function setAuthCookies(res, token, refreshToken) {
  const isProd = process.env.NODE_ENV === 'production';
  const cookieOpts = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: '/',
    // Add domain restriction in production
    ...(isProd && process.env.COOKIE_DOMAIN && { domain: process.env.COOKIE_DOMAIN })
  };
  
  // Access token — 15 min
  res.cookie('mg_token', token, { 
    ...cookieOpts, 
    maxAge: 15 * 60 * 1000,
    // Add __Secure- prefix in production for additional security
    ...(isProd && { name: '__Secure-mg_token' })
  });
  
  // Refresh token — 30 days
  if (refreshToken) {
    res.cookie('mg_refresh', refreshToken, { 
      ...cookieOpts, 
      maxAge: 30 * 24 * 60 * 60 * 1000,
      // Add __Secure- prefix in production
      ...(isProd && { name: '__Secure-mg_refresh' })
    });
  }
  
  // Presence flag for Next.js edge middleware (not HttpOnly — JS needs to read it)
  res.cookie('mindguard_auth', '1', {
    httpOnly: false,
    secure: isProd,
    sameSite: 'strict',
    path: '/',
    maxAge: 15 * 60 * 1000,
    // Add domain restriction in production
    ...(isProd && process.env.COOKIE_DOMAIN && { domain: process.env.COOKIE_DOMAIN })
  });
}

function clearAuthCookies(res) {
  const opts = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/' };
  res.clearCookie('mg_token', opts);
  res.clearCookie('mg_refresh', opts);
  res.clearCookie('mindguard_auth', { ...opts, httpOnly: false });
}

// Store SHA-256 hash of refresh token in Redis
async function storeRefreshTokenHash(userId, refreshToken) {
  const hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  await redisClient.storeRefreshToken(userId, hash, REFRESH_TTL);
}

// Delete refresh token from Redis on logout
async function deleteRefreshTokenHash(userId) {
  await redisClient.deleteRefreshToken(userId);
}

const register = async (req, res) => {
  try {
    const body = req.body || {};
    let { displayName, avatar, ageGroup, gender, password, email, phone } = body;

    if (!displayName || !password) {
      return res.status(400).json({
        success: false,
        message: 'Display name and password are required',
      });
    }

    displayName = displayName.trim().toLowerCase();

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    const existingUser = await User.findOne({ displayName });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Display name already taken. Try another one!',
      });
    }

    // Check email uniqueness
    if (email?.trim()) {
      const emailExists = await User.findOne({ email: email.trim().toLowerCase() });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: 'An account with this email already exists. Try logging in.',
        });
      }
    }

    // Check phone uniqueness
    if (phone?.trim()) {
      const phoneExists = await User.findOne({ phone: phone.trim() });
      if (phoneExists) {
        return res.status(400).json({
          success: false,
          message: 'An account with this phone number already exists.',
        });
      }
    }

    const user = await User.create({
      displayName,
      avatar: avatar || '🦋',
      ageGroup: ageGroup || '18-24',
      gender: gender || 'prefer_not_to_say',
      password,
      email: email?.trim().toLowerCase() || undefined,
      phone: phone?.trim() || undefined,
      authMethod: 'email',
      badges: ['first_step'],
    });

    const token = generateToken(user._id, user.tokenVersion || 0);
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshTokenHash(user._id, refreshToken);

    res.set('Cache-Control', 'no-store');
    res.set('Pragma', 'no-cache');
    setAuthCookies(res, token, refreshToken);
    return res.status(201).json({
      success: true,
      message: 'Welcome to MindGuard! 🧠💙',
      data: {
        token,
        refreshToken,
        user: {
          id: user._id,
          displayName: user.displayName,
          avatar: user.avatar,
          ageGroup: user.ageGroup,
          wellnessScore: user.wellnessScore,
          currentRiskLevel: user.currentRiskLevel,
          streakDays: user.streakDays,
          badges: user.badges,
          settings: user.settings,
          isFirstLogin: user.isFirstLogin,
          role: user.role,
        },
      },
    });
  } catch (error) {
    logger.error('REGISTER ERROR: ' + error.message);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const body = req.body || {};
    // Support both 'email' and 'displayName' fields for login identifier
    let { email, displayName: bodyDisplayName, password } = body;
    // Use whichever identifier was provided
    const identifier = (email || bodyDisplayName || '').trim().toLowerCase();

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    // Support login by username OR email
    const user = await User.findOne({
      $or: [
        { displayName: identifier },
        { email: identifier },
      ],
    });
    if (!user) {
      logAuthFailure(req, 'user_not_found');
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      logAuthFailure(req, 'wrong_password');
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Block suspended accounts from logging in (spec Req 4.6)
    if (user.isSuspended) {
      logAuthFailure(req, 'account_suspended');
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Please contact support.',
      });
    }

    const token = generateToken(user._id, user.tokenVersion || 0);
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshTokenHash(user._id, refreshToken);

    // Track last login for account activity display
    User.findByIdAndUpdate(user._id, {
      lastLoginAt: new Date(),
      lastLoginIP: req.ip,
      lastLoginDevice: (req.headers['user-agent'] || '').slice(0, 200),
    }).catch(() => {});

    // Create session record for device tracking (non-blocking)
    createSessionRecord(user._id, refreshToken, req).catch(err => {
      logger.error('Session tracking failed: ' + err.message);
    });

    res.set('Cache-Control', 'no-store');
    res.set('Pragma', 'no-cache');
    setAuthCookies(res, token, refreshToken);
    return res.json({
      success: true,
      message: `Welcome back, ${user.displayName}! 👋`,
      data: {
        token,
        refreshToken,
        user: {
          id: user._id,
          displayName: user.displayName,
          avatar: user.avatar,
          ageGroup: user.ageGroup,
          wellnessScore: user.wellnessScore,
          currentRiskLevel: user.currentRiskLevel,
          streakDays: user.streakDays,
          badges: user.badges,
          settings: user.settings,
          isFirstLogin: user.isFirstLogin,
          role: user.role,
          email: user.email,
          phone: user.phone,
          emailVerified: user.emailVerified,
        },
      },
    });
  } catch (error) {
    logger.error('LOGIN ERROR: ' + error.message);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -tokenVersion -twoFactorSecret');

    return res.json({
      success: true,
      data: { user },
    });
  } catch (error) {
    logger.error('GET ME ERROR: ' + error.message);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const body = req.body || {};
    const { displayName, avatar, settings, emergencyContact, phone } = body;

    const updateData = {};

    if (displayName) {
      const normalizedName = displayName.trim().toLowerCase();

      const existingUser = await User.findOne({
        displayName: normalizedName,
        _id: { $ne: req.user._id },
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Display name already taken by another user',
        });
      }

      updateData.displayName = normalizedName;
    }

    if (avatar) updateData.avatar = avatar;
    if (settings) updateData.settings = { ...req.user.settings, ...settings };
    if (emergencyContact) updateData.emergencyContact = emergencyContact;
    if (phone !== undefined) updateData.phone = phone?.trim() || undefined;

    const user = await User.findByIdAndUpdate(req.user._id, updateData, {
      returnDocument: 'after',
      runValidators: true,
    }).select('-password -tokenVersion -twoFactorSecret');

    return res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user },
    });
  } catch (error) {
    logger.error('UPDATE PROFILE ERROR: ' + error.message);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const deleteAccount = async (req, res) => {
  try {
    const userId = req.user._id;

    // v2 arch: send confirmation email before deletion (DPDP Act 2023 best practice)
    if (req.user.email && isEmailConfigured()) {
      try {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD } });
        const safeName = String(req.user.displayName || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        await transporter.sendMail({
          from: `"MindGuard AI" <${process.env.ALERT_EMAIL}>`,
          to: req.user.email,
          subject: 'Your MindGuard account has been deleted',
          html: `<p>Hi ${safeName},</p><p>Your MindGuard AI account and all associated data have been permanently deleted as requested.</p><p>This includes: mood logs, chat history, assessments, journal entries, and forum posts.</p><p>Booking records are retained for 7 years as required by financial regulations, but your personal identity has been removed from them.</p><p>If you did not request this, please contact us immediately.</p><p>Take care 💙<br/>MindGuard AI Team</p>`,
        }).catch(() => {});
      } catch { /* non-blocking */ }
    }

    await Promise.allSettled([
      // Delete personal data
      User.findByIdAndDelete(userId),
      MoodLog.deleteMany({ userId }),
      ChatMessage.deleteMany({ userId }),
      Assessment.deleteMany({ userId }),
      JournalEntry.deleteMany({ userId }),
      ForumPost.deleteMany({ userId }),
      // v2 arch: anonymize Booking records (keep for financial records)
      require('../models/Booking').updateMany(
        { userId },
        { $set: { userId: null, anonymizedAt: new Date() } }
      ),
      // v2 arch: anonymize ConsentLog (keep for DPDP compliance)
      require('../models/ConsentLog').updateMany(
        { userId },
        { $set: { userId: null, anonymizedAt: new Date() } }
      ),
      // v2 arch: anonymize SessionSummary (keep for doctor's clinical records)
      require('../models/SessionSummary').updateMany(
        { userId },
        { $set: { userId: null, anonymizedAt: new Date() } }
      ),
      // AuditLog: NOT deleted — required for security investigation
    ]);

    return res.json({
      success: true,
      message: 'Account and all data deleted successfully. Take care! 💙',
    });
  } catch (error) {
    logger.error('DELETE ACCOUNT ERROR: ' + error.message);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @route POST /api/auth/forgot-password
const requestPasswordReset = async (req, res) => {
  try {
    const { displayName, email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const query = displayName
      ? { $or: [{ displayName: displayName.trim().toLowerCase() }, { email: email.trim().toLowerCase() }] }
      : { email: email.trim().toLowerCase() };

    const user = await User.findOne(query);
    if (!user) {
      return res.json({ success: true, message: 'If this account exists, an OTP has been sent.' });
    }

    const otp = generateOTP();

    // Store OTP in Redis keyed by userId — survives server restarts and horizontal scaling
    await redisClient.storeOTP(`email:${user._id}`, otp, 600);

    if (!isEmailConfigured()) {
      logger.debug(`DEV OTP for ${user.displayName}: ${otp}`);
      if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({ success: false, message: 'Email service not configured. Contact support.' });
      }
      // SECURITY: devOTP only exposed in non-production environments
      if (process.env.NODE_ENV !== 'production') {
        return res.json({
          success: true,
          message: 'Email not configured — OTP shown below for development testing.',
          devOTP: otp,
          devNote: 'Set ALERT_EMAIL and ALERT_EMAIL_PASSWORD (Gmail App Password) in .env to send real emails.',
        });
      }
    }

    try {
      await sendOTPEmail(email, user.displayName, otp);
    } catch (emailErr) {
      logger.error('Email send error: ' + emailErr.message);
      if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({ success: false, message: 'Email delivery failed. Please try again or contact support.' });
      }
      // SECURITY: devOTP only exposed in non-production environments
      if (process.env.NODE_ENV !== 'production') {
        return res.json({
          success: true,
          message: 'Email delivery failed — OTP shown below. Fix email credentials in .env to send real emails.',
          devOTP: otp,
          devNote: emailErr.message,
        });
      }
    }

    res.set('Cache-Control', 'no-store');
    res.set('Pragma', 'no-cache');
    return res.json({ success: true, message: 'OTP sent to your email. Valid for 10 minutes.' });
  } catch (error) {
    logger.error('FORGOT PASSWORD ERROR: ' + error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @route POST /api/auth/reset-password
const verifyOTPAndReset = async (req, res) => {
  try {
    const { displayName, otp, newPassword } = req.body;
    if (!displayName || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const user = await User.findOne({ displayName: displayName.trim().toLowerCase() });
    // Return same message whether user not found or OTP invalid — prevents account enumeration
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // Validate OTP from Redis (keyed by userId — consistent with requestPasswordReset)
    const storedOTP = await redisClient.getOTP(`email:${user._id}`);
    if (!storedOTP || storedOTP !== otp.trim()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }
    // Single-use: delete immediately
    await redisClient.deleteOTP(`email:${user._id}`);

    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1; // invalidate all existing sessions
    await user.save(); // triggers bcrypt pre-save hook

    return res.json({ success: true, message: 'Password reset successfully. You can now login.' });
  } catch (error) {
    logger.error('RESET PASSWORD ERROR: ' + error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── POST /api/auth/google ────────────────────────────────────────────────────
// Verifies Google ID token and creates/finds user, returns JWT
async function googleAuth(req, res) {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({ success: false, message: 'Google credential required' });
    }

    const { OAuth2Client } = require('google-auth-library');
    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
      return res.status(503).json({
        success: false,
        message: 'Google OAuth not configured. Add GOOGLE_CLIENT_ID to .env',
      });
    }

    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    if (!googleId) {
      return res.status(400).json({ success: false, message: 'Invalid Google token' });
    }

    // Find existing user by googleId or email
    let user = await User.findOne({ $or: [{ googleId }, { email: email?.toLowerCase() }] });

    if (!user) {
      // Create new user from Google profile
      const baseDisplayName = (name || email?.split('@')[0] || 'user')
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .slice(0, 20);

      // Ensure unique display name
      let displayName = baseDisplayName;
      let counter = 1;
      while (await User.findOne({ displayName })) {
        displayName = `${baseDisplayName}_${counter++}`;
      }

      user = await User.create({
        displayName,
        avatar: '🌟',
        ageGroup: '18-24',
        gender: 'prefer_not_to_say',
        email: email?.toLowerCase(),
        googleId,
        photo: picture,
        password: require('crypto').randomBytes(32).toString('hex'), // random password, can't login with it
        badges: ['first_step'],
        emailVerified: true,
      });
    } else if (!user.googleId) {
      // Link Google to existing email account
      user.googleId = googleId;
      if (!user.photo && picture) user.photo = picture;
      await user.save();
    }

    const token = generateToken(user._id, user.tokenVersion || 0);
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshTokenHash(user._id, refreshToken);

    res.set('Cache-Control', 'no-store');
    res.set('Pragma', 'no-cache');
    setAuthCookies(res, token, refreshToken);
    return res.json({
      success: true,
      message: `Welcome, ${user.displayName}! 🧠💙`,
      data: {
        token,
        refreshToken,
        user: {
          id: user._id,
          displayName: user.displayName,
          avatar: user.avatar,
          ageGroup: user.ageGroup,
          wellnessScore: user.wellnessScore,
          currentRiskLevel: user.currentRiskLevel,
          streakDays: user.streakDays,
          badges: user.badges,
          settings: user.settings,
          isFirstLogin: user.isFirstLogin,
          role: user.role,
        },
      },
    });
  } catch (err) {
    logger.error('GOOGLE AUTH ERROR: ' + err.message);
    return res.status(401).json({ success: false, message: 'Google authentication failed: ' + err.message });
  }
}

// ─── POST /api/auth/send-otp (Phone OTP — Feature 2) ─────────────────────────
async function sendPhoneOTP(req, res) {
  try {
    const { phone } = req.body;
    if (!phone || phone.trim().length < 10) {
      return res.status(400).json({ success: false, message: 'Valid phone number required' });
    }
    const cleanPhone = phone.trim().replace(/\s+/g, '');

    // Rate limit: max 3 OTP requests per phone per 15-minute window
    const rateKey = `otp_rate:${cleanPhone}`;
    const count = await redisClient.incrementRateLimit(rateKey, 900); // 15 min TTL
    if (count > 3) {
      return res.status(429).json({
        success: false,
        message: `Too many OTP requests. Try again in 15 minutes.`,
      });
    }

    const otp = require('crypto').randomInt(100000, 1000000).toString();

    // Store OTP in Redis with 10-minute TTL
    await redisClient.storeOTP(cleanPhone, otp, 600);

    // Try Twilio SMS first
    const twilioSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioPhone = process.env.TWILIO_PHONE_NUMBER;

    if (twilioSid && twilioToken && twilioPhone &&
        !twilioSid.includes('YOUR') && !twilioToken.includes('YOUR')) {
      try {
        const twilio = require('twilio')(twilioSid, twilioToken);
        await twilio.messages.create({
          body: `Your MindGuard AI OTP is: ${otp}. Valid for 10 minutes. Do not share.`,
          from: twilioPhone,
          to: cleanPhone,
        });
        return res.json({ success: true, message: 'OTP sent to your phone.' });
      } catch (twilioErr) {
        logger.warn('Twilio SMS OTP failed: ' + twilioErr.message);
        // Try WhatsApp fallback
        const twilioWhatsApp = process.env.TWILIO_WHATSAPP_NUMBER;
        if (twilioWhatsApp) {
          try {
            const twilio = require('twilio')(twilioSid, twilioToken);
            await twilio.messages.create({
              body: `Your MindGuard AI OTP is: ${otp}. Valid for 10 minutes. Do not share.`,
              from: `whatsapp:${twilioWhatsApp}`,
              to: `whatsapp:${cleanPhone}`,
            });
            return res.json({ success: true, message: 'OTP sent via WhatsApp.' });
          } catch (waErr) {
            logger.warn('Twilio WhatsApp OTP failed: ' + waErr.message);
          }
        }
      }
    }

    // Email fallback — if user has an account with a verified email
    const { sendPhoneOTPEmail, isEmailConfigured } = require('../utils/emailService');
    const existingUser = await User.findOne({ phone: cleanPhone }).select('email emailVerified displayName');
    if (existingUser?.email && existingUser.emailVerified && isEmailConfigured()) {
      try {
        await sendPhoneOTPEmail(existingUser.email, existingUser.displayName, otp);
        return res.json({
          success: true,
          message: `OTP sent to your registered email (${existingUser.email.replace(/(.{2}).*(@.*)/, '$1***$2')}).`,
        });
      } catch (emailErr) {
        logger.warn('Email OTP fallback failed: ' + emailErr.message);
      }
    }

    // SECURITY: devOTP only exposed in non-production environments
    if (process.env.NODE_ENV !== 'production') {
      logger.info(`DEV PHONE OTP for ${cleanPhone}: ${otp}`);
      return res.json({ success: true, message: 'OTP sent (dev mode)', devOTP: otp });
    }

    return res.status(503).json({ success: false, message: 'OTP delivery failed. Please try again.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── POST /api/auth/verify-otp (Phone OTP login/signup — Feature 2) ──────────
async function verifyPhoneOTP(req, res) {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) return res.status(400).json({ success: false, message: 'Phone and OTP required' });

    const cleanPhone = phone.trim().replace(/\s+/g, '');

    // Validate OTP from Redis
    const storedOTP = await redisClient.getOTP(cleanPhone);
    if (!storedOTP || storedOTP !== otp.trim()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }
    // Single-use: delete immediately after match
    await redisClient.deleteOTP(cleanPhone);

    // Find or create user by phone
    let user = await User.findOne({ phone: cleanPhone });
    let isNew = false;

    if (!user) {
      const displayName = `user_${cleanPhone.slice(-4)}_${Date.now().toString().slice(-4)}`;
      user = await User.create({
        displayName,
        avatar: '🦋',
        phone: cleanPhone,
        phoneVerified: true,
        authMethod: 'phone',
        badges: ['first_step'],
        password: require('crypto').randomBytes(32).toString('hex'),
      });
      isNew = true;
    } else {
      await User.findByIdAndUpdate(user._id, { phoneVerified: true });
    }

    const token = generateToken(user._id, user.tokenVersion || 0);
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshTokenHash(user._id, refreshToken);

    res.set('Cache-Control', 'no-store');
    res.set('Pragma', 'no-cache');
    setAuthCookies(res, token, refreshToken);
    return res.json({
      success: true,
      message: isNew ? 'Account created! Welcome to MindGuard 💙' : 'Welcome back!',
      data: {
        token, refreshToken, isNew,
        user: {
          id: user._id,
          displayName: user.displayName,
          avatar: user.avatar,
          phone: cleanPhone,
          wellnessScore: user.wellnessScore,
          currentRiskLevel: user.currentRiskLevel,
          streakDays: user.streakDays,
          badges: user.badges,
          settings: user.settings,
          isFirstLogin: isNew,
          role: user.role,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── GET /api/auth/privacy (Consent Dashboard — Feature 7) ───────────────────
async function getPrivacySettings(req, res) {
  try {
    const user = await User.findById(req.user._id).select('settings').lean();
    const s = user?.settings || {};
    return res.json({
      success: true,
      data: {
        privacy: {
          aiAnalysisEnabled: s.aiAnalysisEnabled !== false,
          transcriptEnabled: s.transcriptEnabled !== false,
          whatsappEnabled: s.whatsappEnabled === true,
          reportSharingEnabled: s.reportSharingEnabled === true,
          trustedContactEnabled: s.trustedContactEnabled === true,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── PUT /api/auth/privacy (Consent Dashboard — Feature 7) ───────────────────
async function updatePrivacySettings(req, res) {
  try {
    const { aiAnalysisEnabled, transcriptEnabled, whatsappEnabled, reportSharingEnabled, trustedContactEnabled } = req.body;
    const update = {};
    if (aiAnalysisEnabled !== undefined) update['settings.aiAnalysisEnabled'] = !!aiAnalysisEnabled;
    if (transcriptEnabled !== undefined) update['settings.transcriptEnabled'] = !!transcriptEnabled;
    if (whatsappEnabled !== undefined) update['settings.whatsappEnabled'] = !!whatsappEnabled;
    if (reportSharingEnabled !== undefined) update['settings.reportSharingEnabled'] = !!reportSharingEnabled;
    if (trustedContactEnabled !== undefined) update['settings.trustedContactEnabled'] = !!trustedContactEnabled;

    await User.findByIdAndUpdate(req.user._id, update);

    // Log consent change
    const ConsentLog = require('../models/ConsentLog');
    const changes = Object.entries(req.body).filter(([k]) =>
      ['aiAnalysisEnabled','transcriptEnabled','whatsappEnabled','reportSharingEnabled','trustedContactEnabled'].includes(k)
    );
    for (const [type, value] of changes) {
      await ConsentLog.create({
        userId: req.user._id,
        consentType: type,
        value: !!value,
        granted: !!value,
        source: 'settings',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']?.slice(0, 200),
      }).catch(() => {});
    }

    return res.json({ success: true, message: 'Privacy settings updated.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── GET /api/user/data-summary ──────────────────────────────────────────────
async function getDataSummary(req, res) {
  try {
    const userId = req.user._id;
    
    // Get counts of user data
    const [
      moodCount,
      chatCount,
      assessmentCount,
      journalCount,
      bookingCount,
      user
    ] = await Promise.all([
      MoodLog.countDocuments({ userId }),
      ChatMessage.countDocuments({ userId, role: 'user' }),
      Assessment.countDocuments({ userId }),
      JournalEntry.countDocuments({ userId }),
      require('../models/Booking').countDocuments({ userId }),
      User.findById(userId).select('createdAt').lean()
    ]);

    // Calculate account age
    const accountAge = user?.createdAt 
      ? `${Math.floor((Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24))} days ago`
      : 'Unknown';

    const summary = {
      totalMoodLogs: moodCount,
      totalChats: chatCount,
      totalAssessments: assessmentCount,
      totalJournals: journalCount,
      totalBookings: bookingCount,
      accountAge
    };

    return res.json({ 
      success: true, 
      data: summary 
    });
  } catch (err) {
    logger.error('GET_DATA_SUMMARY_ERROR:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── GET /api/user/consent-settings ──────────────────────────────────────────
async function getConsentSettings(req, res) {
  try {
    const user = await User.findById(req.user._id).select('settings notificationPreferences').lean();
    const settings = user?.settings || {};
    const notifPrefs = user?.notificationPreferences || {};
    
    const consents = {
      assessmentSharing: settings.assessmentSharing !== false,
      anonymizedResearch: settings.anonymizedResearch !== false,
      personalizedRecommendations: settings.personalizedRecommendations !== false,
      emailNotifications: notifPrefs.email !== false,
      smsNotifications: notifPrefs.sms === true,
      whatsappNotifications: notifPrefs.whatsapp === true,
      pushNotifications: notifPrefs.push !== false,
    };

    return res.json({ 
      success: true, 
      data: consents 
    });
  } catch (err) {
    logger.error('GET_CONSENT_SETTINGS_ERROR:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── PUT /api/user/consent ────────────────────────────────────────────────────
async function updateConsent(req, res) {
  try {
    const userId = req.user._id;
    const updates = req.body;
    
    // Separate settings and notification preferences
    const settingsUpdates = {};
    const notifUpdates = {};
    
    for (const [key, value] of Object.entries(updates)) {
      if (['emailNotifications', 'smsNotifications', 'whatsappNotifications', 'pushNotifications'].includes(key)) {
        const notifKey = key.replace('Notifications', '');
        notifUpdates[`notificationPreferences.${notifKey}`] = Boolean(value);
      } else {
        settingsUpdates[`settings.${key}`] = Boolean(value);
      }
    }
    
    // Update user document
    const updateQuery = { ...settingsUpdates, ...notifUpdates };
    await User.findByIdAndUpdate(userId, { $set: updateQuery });
    
    // Log consent changes
    const ConsentLog = require('../models/ConsentLog');
    for (const [key, value] of Object.entries(updates)) {
      await ConsentLog.create({
        userId,
        consentType: key,
        granted: Boolean(value),
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']?.slice(0, 200),
      }).catch(() => {}); // Non-blocking
    }

    return res.json({ 
      success: true, 
      message: 'Consent settings updated successfully' 
    });
  } catch (err) {
    logger.error('UPDATE_CONSENT_ERROR:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// Continue with additional functions...
// Increments tokenVersion — invalidates all existing JWTs across all devices
async function logout(req, res) {
  try {
    await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    await deleteRefreshTokenHash(req.user._id);
    
    // Clear session security data
    const { clearSessionFingerprint } = require('../middleware/sessionSecurity');
    await clearSessionFingerprint(req.user._id);
    
    clearAuthCookies(res);
    return res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── POST /api/auth/refresh ───────────────────────────────────────────────────
async function refreshToken(req, res) {
  try {
    // Accept refresh token from HttpOnly cookie first, then body (backward compat)
    const token = req.cookies?.mg_refresh || req.body?.refreshToken;
    if (!token) {
      clearAuthCookies(res);
      return res.status(400).json({ success: false, message: 'Refresh token required' });
    }

    const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh';
    const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (decoded.type !== 'refresh') throw new Error('Invalid token type');

    // Validate hash against Redis — prevents use of stolen/logged-out tokens
    const incomingHash = crypto.createHash('sha256').update(token).digest('hex');
    const isValid = await redisClient.verifyRefreshToken(decoded.id, incomingHash);
    
    if (!isValid) {
      // Possible replay attack — log it and clear cookies so browser stops retrying
      const AuditLog = require('../models/AuditLog');
      AuditLog.create({
        userId: decoded.id,
        action: 'SUSPICIOUS_TOKEN_REUSE',
        resource: 'auth',
        metadata: { type: 'refresh_token_replay' },
      }).catch(() => {});
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: 'Refresh token revoked. Please log in again.' });
    }

    // Token rotation: delete old hash, issue new tokens
    await redisClient.deleteRefreshToken(decoded.id);

    const user = await User.findById(decoded.id).select('tokenVersion');
    if (!user) {
      // User was deleted — clear cookies and reject
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: 'Account not found. Please sign up.' });
    }

    const newAccessToken = generateToken(decoded.id, user.tokenVersion || 0);
    const newRefreshToken = generateRefreshToken(decoded.id);
    await storeRefreshTokenHash(decoded.id, newRefreshToken);

    res.set('Cache-Control', 'no-store');
    res.set('Pragma', 'no-cache');
    setAuthCookies(res, newAccessToken, newRefreshToken);
    return res.json({ success: true, data: { token: newAccessToken, refreshToken: newRefreshToken } });
  } catch {
    // Clear stale cookies on any JWT error (expired, malformed, etc.)
    clearAuthCookies(res);
    return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
  }
}

// ─── POST /api/auth/verify-email/request ─────────────────────────────────────
async function requestEmailVerification(req, res) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });

    const { generateOTP, sendOTPEmail, isEmailConfigured } = require('../utils/emailService');
    const otp = generateOTP();

    // Store OTP in Redis keyed by userId — consistent with password reset flow
    await redisClient.storeOTP(`email_verify:${req.user._id}`, otp, 600);

    if (!isEmailConfigured()) {
      if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({ success: false, message: 'Email service not configured. Contact support.' });
      }
      // SECURITY: devOTP only exposed in non-production environments
      if (process.env.NODE_ENV !== 'production') {
        return res.json({ success: true, message: 'Email not configured — OTP shown for dev.', devOTP: otp });
      }
    }

    await sendOTPEmail(email, req.user.displayName, otp);
    return res.json({ success: true, message: 'Verification OTP sent to your email.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── POST /api/auth/verify-email/confirm ─────────────────────────────────────
async function verifyEmail(req, res) {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP required' });

    // Validate OTP from Redis — consistent with requestEmailVerification
    const storedOTP = await redisClient.getOTP(`email_verify:${req.user._id}`);
    if (!storedOTP || storedOTP !== otp.trim()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }
    await redisClient.deleteOTP(`email_verify:${req.user._id}`);

    await User.findByIdAndUpdate(req.user._id, { email: email.trim().toLowerCase(), emailVerified: true });
    return res.json({ success: true, message: 'Email verified successfully!' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── PUT /api/auth/onboarding ─────────────────────────────────────────────────
async function updateOnboarding(req, res) {
  try {
    const {
      issueCategory, urgencyLevel, sessionPreference, budgetRange,
      doctorGenderPreference, priorTherapyHistory, workStatus, city,
    } = req.body;

    const update = {
      onboardingComplete: true,
      isFirstLogin: false,
    };
    if (issueCategory) update.issueCategory = issueCategory;
    if (urgencyLevel) update.urgencyLevel = urgencyLevel;
    if (sessionPreference) update.sessionPreference = sessionPreference;
    if (budgetRange) update.budgetRange = budgetRange;
    if (doctorGenderPreference !== undefined) update.doctorGenderPreference = doctorGenderPreference;
    if (priorTherapyHistory !== undefined) update.priorTherapyHistory = priorTherapyHistory;
    if (workStatus) update.workStatus = workStatus;
    if (city) update.city = city;

    const user = await User.findByIdAndUpdate(req.user._id, update, { returnDocument: 'after' }).select('-password -tokenVersion -twoFactorSecret');
    return res.json({ success: true, message: 'Onboarding saved', data: { user } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}


// ─── Session Management ───────────────────────────────────────────────────────

// GET /api/auth/sessions — List all active sessions for current user
async function getSessions(req, res) {
  try {
    const Session = require('../models/Session');
    const sessions = await Session.getActiveSessions(req.user._id);
    
    // Format sessions for frontend
    const formattedSessions = sessions.map(session => ({
      id: session._id,
      device: {
        type: session.device?.type || 'unknown',
        os: session.device?.os || 'Unknown',
        browser: session.device?.browser || 'Unknown',
      },
      location: {
        city: session.location?.city || 'Unknown',
        country: session.location?.country || 'Unknown',
      },
      createdAt: session.createdAt,
      lastActivityAt: session.lastActivityAt,
      isCurrent: session.sessionToken === req.cookies?.mg_refresh, // Check if this is current session
    }));
    
    return res.json({
      success: true,
      data: {
        sessions: formattedSessions,
        total: formattedSessions.length,
      },
    });
  } catch (err) {
    logger.error('Get sessions error: ' + err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// DELETE /api/auth/sessions/:id — Revoke a specific session
async function revokeSession(req, res) {
  try {
    const { id } = req.params;
    const Session = require('../models/Session');
    
    // Find session and verify it belongs to current user
    const session = await Session.findOne({ _id: id, userId: req.user._id });
    
    if (!session) {
      return res.status(404).json({ 
        success: false, 
        message: 'Session not found' 
      });
    }
    
    // Revoke the session
    await session.revoke();
    
    // Delete refresh token from Redis
    const refreshTokenHash = session.refreshTokenHash;
    if (refreshTokenHash) {
      await redisClient.deleteRefreshToken(req.user._id);
    }
    
    logger.info(`Session revoked for user: ${req.user.displayName}, session: ${id}`);
    
    return res.json({
      success: true,
      message: 'Session revoked successfully',
    });
  } catch (err) {
    logger.error('Revoke session error: ' + err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// DELETE /api/auth/sessions/all — Logout from all devices except current
async function revokeAllSessions(req, res) {
  try {
    const Session = require('../models/Session');
    const currentSessionToken = req.cookies?.mg_refresh;
    
    // Revoke all sessions except current one
    const count = await Session.revokeAllForUser(req.user._id, currentSessionToken);
    
    // Increment token version to invalidate all existing access tokens
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { tokenVersion: 1 },
    });
    
    logger.info(`All sessions revoked for user: ${req.user.displayName}. Count: ${count}`);
    
    return res.json({
      success: true,
      message: `Logged out from ${count} other device(s)`,
      data: { revokedCount: count },
    });
  } catch (err) {
    logger.error('Revoke all sessions error: ' + err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// Helper function to create session record
async function createSessionRecord(userId, refreshToken, req) {
  try {
    const Session = require('../models/Session');
    const crypto = require('crypto');
    const UAParser = require('ua-parser-js'); // Need to add this dependency
    
    // Parse user agent
    const parser = new UAParser(req.headers['user-agent']);
    const ua = parser.getResult();
    
    // Create session token hash
    const sessionToken = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const userAgentHash = crypto.createHash('sha256').update(req.headers['user-agent'] || '').digest('hex');
    
    // Create session record
    const session = await Session.create({
      userId,
      sessionToken,
      device: {
        type: ua.device.type || 'desktop',
        os: ua.os.name || 'Unknown',
        browser: ua.browser.name || 'Unknown',
        userAgent: req.headers['user-agent'] || '',
        userAgentHash,
      },
      location: {
        ip: req.ip,
        // Note: For production, integrate with IP geolocation service
        country: 'Unknown',
        city: 'Unknown',
        timezone: 'Unknown',
      },
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      refreshTokenHash: sessionToken,
      loginMethod: 'password',
    });
    
    return session;
  } catch (err) {
    logger.error('Create session record error: ' + err.message);
    // Non-blocking - don't fail login if session tracking fails
    return null;
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  deleteAccount,
  requestPasswordReset,
  verifyOTPAndReset,
  googleAuth,
  sendPhoneOTP,
  verifyPhoneOTP,
  getPrivacySettings,
  updatePrivacySettings,
  logout,
  refreshToken,
  requestEmailVerification,
  verifyEmail,
  updateOnboarding,
  // Session management
  getSessions,
  revokeSession,
  revokeAllSessions,
  // DPDP Compliance
  getDataSummary,
  getConsentSettings,
  updateConsent,
};
