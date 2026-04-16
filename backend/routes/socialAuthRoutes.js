/**
 * Social Authentication Routes
 * Handles Facebook, GitHub, LinkedIn OAuth
 */

const express = require('express');
const router = express.Router();
const { facebookAuth, githubAuth, linkedinAuth } = require('../controllers/socialAuthController');

// ─── SOCIAL AUTH ENDPOINTS ────────────────────────────────────────────────────

/**
 * @route   POST /api/social-auth/facebook
 * @desc    Authenticate with Facebook
 * @access  Public
 * @body    { accessToken: string }
 */
router.post('/facebook', facebookAuth);

/**
 * @route   POST /api/social-auth/github
 * @desc    Authenticate with GitHub
 * @access  Public
 * @body    { code: string }
 */
router.post('/github', githubAuth);

/**
 * @route   POST /api/social-auth/linkedin
 * @desc    Authenticate with LinkedIn
 * @access  Public
 * @body    { code: string }
 */
router.post('/linkedin', linkedinAuth);

module.exports = router;
