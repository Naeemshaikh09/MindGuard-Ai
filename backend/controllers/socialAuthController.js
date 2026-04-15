/**
 * Social Authentication Controller
 * Handles Facebook, GitHub, LinkedIn, Twitter, Apple, Microsoft OAuth
 * 
 * Pattern: Same as Google OAuth in authController.js
 * - Verify OAuth token from provider
 * - Find or create user
 * - Return JWT + refresh token
 */

const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const redis = require('../utils/redisClient');
const logger = require('../utils/logger');

const REFRESH_TTL = 30 * 24 * 60 * 60; // 30 days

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

function setAuthCookies(res, token, refreshToken) {
  const isProd = process.env.NODE_ENV === 'production';
  const cookieOpts = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: '/',
    ...(isProd && process.env.COOKIE_DOMAIN && { domain: process.env.COOKIE_DOMAIN })
  };
  
  res.cookie('mg_token', token, { ...cookieOpts, maxAge: 15 * 60 * 1000 });
  if (refreshToken) {
    res.cookie('mg_refresh', refreshToken, { ...cookieOpts, maxAge: 30 * 24 * 60 * 60 * 1000 });
  }
  res.cookie('mindguard_auth', '1', {
    httpOnly: false,
    secure: isProd,
    sameSite: 'strict',
    path: '/',
    maxAge: 15 * 60 * 1000,
    ...(isProd && process.env.COOKIE_DOMAIN && { domain: process.env.COOKIE_DOMAIN })
  });
}

async function storeRefreshTokenHash(userId, refreshToken) {
  const hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  await redis.storeRefreshToken(userId, hash, REFRESH_TTL);
}

async function deleteRefreshTokenHash(userId) {
  await redis.deleteRefreshToken(userId);
}

// ─── FACEBOOK AUTH ────────────────────────────────────────────────────────────
/**
 * POST /api/auth/facebook
 * Body: { accessToken: "facebook_access_token" }
 */
async function facebookAuth(req, res) {
  try {
    const { accessToken } = req.body;
    if (!accessToken) {
      return res.status(400).json({ success: false, message: 'Facebook access token required' });
    }

    // Verify Facebook token by calling Facebook Graph API
    const axios = require('axios');
    const response = await axios.get(`https://graph.facebook.com/me`, {
      params: {
        fields: 'id,name,email,picture',
        access_token: accessToken,
      },
    });

    const { id: facebookId, name, email, picture } = response.data;

    if (!facebookId) {
      return res.status(400).json({ success: false, message: 'Invalid Facebook token' });
    }

    // Find existing user by facebookId or email
    let user = await User.findOne({ 
      $or: [
        { 'socialAuth.facebookId': facebookId },
        ...(email ? [{ email: email.toLowerCase() }] : [])
      ] 
    });

    if (!user) {
      // Create new user
      const baseDisplayName = (name || email?.split('@')[0] || 'user')
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .slice(0, 20);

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
        socialAuth: {
          facebookId,
          facebookEmail: email,
        },
        photo: picture?.data?.url,
        password: crypto.randomBytes(32).toString('hex'),
        badges: ['first_step'],
        emailVerified: !!email,
        authMethod: 'facebook',
      });
    } else if (!user.socialAuth?.facebookId) {
      // Link Facebook to existing account
      if (!user.socialAuth) user.socialAuth = {};
      user.socialAuth.facebookId = facebookId;
      user.socialAuth.facebookEmail = email;
      if (!user.photo && picture?.data?.url) user.photo = picture.data.url;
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
          photo: user.photo,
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
    logger.error('FACEBOOK AUTH ERROR: ' + err.message);
    return res.status(401).json({ success: false, message: 'Facebook authentication failed: ' + err.message });
  }
}

// ─── GITHUB AUTH ──────────────────────────────────────────────────────────────
/**
 * POST /api/auth/github
 * Body: { code: "github_oauth_code" }
 */
async function githubAuth(req, res) {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'GitHub code required' });
    }

    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return res.status(503).json({
        success: false,
        message: 'GitHub OAuth not configured. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to .env',
      });
    }

    // Exchange code for access token
    const axios = require('axios');
    const tokenResponse = await axios.post('https://github.com/login/oauth/access_token', {
      client_id: clientId,
      client_secret: clientSecret,
      code,
    }, {
      headers: { Accept: 'application/json' },
    });

    const accessToken = tokenResponse.data.access_token;
    if (!accessToken) {
      return res.status(400).json({ success: false, message: 'Failed to get GitHub access token' });
    }

    // Get user info
    const userResponse = await axios.get('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const { id: githubId, login, name, email, avatar_url } = userResponse.data;

    // Find existing user
    let user = await User.findOne({ 
      $or: [
        { 'socialAuth.githubId': githubId.toString() },
        ...(email ? [{ email: email.toLowerCase() }] : [])
      ] 
    });

    if (!user) {
      // Create new user
      const baseDisplayName = (login || name || email?.split('@')[0] || 'user')
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .slice(0, 20);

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
        socialAuth: {
          githubId: githubId.toString(),
          githubEmail: email,
        },
        photo: avatar_url,
        password: crypto.randomBytes(32).toString('hex'),
        badges: ['first_step'],
        emailVerified: !!email,
        authMethod: 'github',
      });
    } else if (!user.socialAuth?.githubId) {
      // Link GitHub to existing account
      if (!user.socialAuth) user.socialAuth = {};
      user.socialAuth.githubId = githubId.toString();
      user.socialAuth.githubEmail = email;
      if (!user.photo && avatar_url) user.photo = avatar_url;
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
          photo: user.photo,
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
    logger.error('GITHUB AUTH ERROR: ' + err.message);
    return res.status(401).json({ success: false, message: 'GitHub authentication failed: ' + err.message });
  }
}

// ─── LINKEDIN AUTH ────────────────────────────────────────────────────────────
/**
 * POST /api/auth/linkedin
 * Body: { code: "linkedin_oauth_code" }
 */
async function linkedinAuth(req, res) {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'LinkedIn code required' });
    }

    const clientId = process.env.LINKEDIN_CLIENT_ID;
    const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
    const redirectUri = process.env.LINKEDIN_REDIRECT_URI || `${process.env.FRONTEND_URL}/auth/linkedin/callback`;

    if (!clientId || !clientSecret) {
      return res.status(503).json({
        success: false,
        message: 'LinkedIn OAuth not configured',
      });
    }

    // Exchange code for access token
    const axios = require('axios');
    const tokenResponse = await axios.post('https://www.linkedin.com/oauth/v2/accessToken', null, {
      params: {
        grant_type: 'authorization_code',
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
      },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    const accessToken = tokenResponse.data.access_token;

    // Get user info
    const userResponse = await axios.get('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const { sub: linkedinId, name, email, picture } = userResponse.data;

    // Find existing user
    let user = await User.findOne({ 
      $or: [
        { 'socialAuth.linkedinId': linkedinId },
        ...(email ? [{ email: email.toLowerCase() }] : [])
      ] 
    });

    if (!user) {
      // Create new user
      const baseDisplayName = (name || email?.split('@')[0] || 'user')
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .slice(0, 20);

      let displayName = baseDisplayName;
      let counter = 1;
      while (await User.findOne({ displayName })) {
        displayName = `${baseDisplayName}_${counter++}`;
      }

      user = await User.create({
        displayName,
        avatar: '🌟',
        ageGroup: '25-34',
        gender: 'prefer_not_to_say',
        email: email?.toLowerCase(),
        socialAuth: {
          linkedinId,
          linkedinEmail: email,
        },
        photo: picture,
        password: crypto.randomBytes(32).toString('hex'),
        badges: ['first_step'],
        emailVerified: !!email,
        authMethod: 'linkedin',
      });
    } else if (!user.socialAuth?.linkedinId) {
      // Link LinkedIn to existing account
      if (!user.socialAuth) user.socialAuth = {};
      user.socialAuth.linkedinId = linkedinId;
      user.socialAuth.linkedinEmail = email;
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
          photo: user.photo,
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
    logger.error('LINKEDIN AUTH ERROR: ' + err.message);
    return res.status(401).json({ success: false, message: 'LinkedIn authentication failed: ' + err.message });
  }
}

module.exports = {
  facebookAuth,
  githubAuth,
  linkedinAuth,
};
