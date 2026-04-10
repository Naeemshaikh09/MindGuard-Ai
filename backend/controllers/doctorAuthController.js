const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const generateToken = (id, role = 'doctor') =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const generateRefreshToken = (id) =>
  jwt.sign({ id, type: 'refresh' }, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh', { expiresIn: '30d' });

// ─── POST /api/doctor-auth/register ──────────────────────────────────────────
// Links a doctor registration to a User account for login
const doctorRegisterAuth = async (req, res) => {
  try {
    const { doctorId, password } = req.body;
    if (!doctorId || !password) return res.status(400).json({ success: false, message: 'doctorId and password required' });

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

    const token = generateToken(user._id, 'doctor');
    const refreshToken = generateRefreshToken(user._id);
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

    // Find doctor by email
    const doctor = await Doctor.findOne({ email: email.toLowerCase().trim() });
    if (!doctor) return res.status(401).json({ success: false, message: 'Invalid email or password' });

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
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid email or password' });

    const token = generateToken(user._id, 'doctor');
    const refreshToken = generateRefreshToken(user._id);

    // v2 arch: track last login for account activity
    User.findByIdAndUpdate(user._id, {
      lastLoginAt: new Date(),
      lastLoginIP: req.ip,
      lastLoginDevice: (req.headers['user-agent'] || '').slice(0, 200),
    }).catch(() => {});

    // If 2FA is enabled, signal the frontend to show the challenge
    if (user.twoFactorEnabled) {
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

    const doctor = await Doctor.findOne({ _id: doctorId, email: email.toLowerCase() });
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found or email mismatch' });

    const existing = await User.findOne({ linkedDoctorId: doctorId });
    if (existing) return res.status(400).json({ success: false, message: 'Password already set. Please login.' });

    const displayName = `dr_${doctor.name.toLowerCase().replace(/\s+/g, '_').slice(0, 20)}_${Date.now().toString().slice(-4)}`;
    const user = await User.create({
      displayName, avatar: '🧠', password, email: doctor.email,
      role: 'doctor', linkedDoctorId: doctorId, badges: [],
    });

    const token = generateToken(user._id, 'doctor');
    const refreshToken = generateRefreshToken(user._id);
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
