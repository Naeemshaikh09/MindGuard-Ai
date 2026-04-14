const Doctor = require('../models/Doctor');
const DoctorReview = require('../models/DoctorReview');
const { encrypt } = require('../utils/encrypt');

// ─── PUBLIC: GET /api/doctors ─────────────────────────────────────────────────
const getDoctors = async (req, res) => {
  try {
    const {
      category, language, minFee, maxFee, mode,
      specialization, page = 1, limit = 12, sort = 'rating',
    } = req.query;

    const filter = { verificationStatus: 'approved', isVerified: true, isActive: true };

    if (category) filter.category = category;
    if (language) filter.languages = { $in: [language] };
    if (mode) filter.sessionModes = { $in: [mode] };
    if (specialization) filter.specializations = { $in: [specialization] };
    if (req.query.gender) filter.gender = req.query.gender;
    if (minFee || maxFee) {
      filter['sessionFees.thirtyMin'] = {};
      if (minFee) filter['sessionFees.thirtyMin'].$gte = Number(minFee);
      if (maxFee) filter['sessionFees.thirtyMin'].$lte = Number(maxFee);
    }

    const sortMap = { rating: { rating: -1 }, experience: { yearsOfExperience: -1 }, fee: { 'sessionFees.thirtyMin': 1 }, newest: { createdAt: -1 } };
    const sortObj = sortMap[sort] || sortMap.rating;

    const skip = (Number(page) - 1) * Number(limit);
    const [doctors, total] = await Promise.all([
      Doctor.find(filter).sort(sortObj).skip(skip).limit(Number(limit)).lean(),
      Doctor.countDocuments(filter),
    ]);

    // Sanitize doctor data for public API
    const { sanitizeDoctorPublic } = require('../utils/sanitizeDoctor');
    const sanitizedDoctors = doctors.map(sanitizeDoctorPublic);

    // Sort by completeness as secondary factor: doctors with photo+bio+availability rank higher
    const ranked = sort === 'rating' ? sanitizedDoctors.sort((a, b) => {
      const scoreA = (a.photo ? 1 : 0) + (a.bio?.length > 50 ? 1 : 0) + (a.availability?.some(av => av.slots?.length > 0) ? 1 : 0);
      const scoreB = (b.photo ? 1 : 0) + (b.bio?.length > 50 ? 1 : 0) + (b.availability?.some(av => av.slots?.length > 0) ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (b.rating || 0) - (a.rating || 0);
    }) : sanitizedDoctors;

    // Cache doctor listings for 5 minutes (public, non-sensitive)
    res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=60');
    return res.json({
      success: true,
      data: { doctors: ranked, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUBLIC: GET /api/doctors/:id ─────────────────────────────────────────────
const getDoctorById = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({
      _id: req.params.id,
      verificationStatus: 'approved',
      isVerified: true,
      isActive: true,
    }).lean();

    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    // Sanitize doctor data for public API
    const { sanitizeDoctorPublic } = require('../utils/sanitizeDoctor');
    const sanitizedDoctor = sanitizeDoctorPublic(doctor);

    const reviews = await DoctorReview.find({ doctorId: doctor._id })
      .sort('-createdAt').limit(10)
      .populate('userId', 'displayName avatar');

    // Cache individual doctor profiles for 10 minutes
    res.set('Cache-Control', 'public, max-age=600, stale-while-revalidate=120');
    return res.json({ success: true, data: { doctor: sanitizedDoctor, reviews } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUBLIC: GET /api/doctors/:id/slots ──────────────────────────────────────
const getDoctorSlots = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ success: false, message: 'Date is required' });

    const doctor = await Doctor.findOne({
      _id: req.params.id,
      verificationStatus: 'approved',
      isVerified: true,
      isActive: true,
    }).select('availability');
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const dayAvailability = doctor.availability.find(a => a.day === dayName);
    const allSlots = dayAvailability?.slots || [];

    // Filter out already-booked slots
    const Booking = require('../models/Booking');
    const bookedSlots = await Booking.find({
      doctorId: req.params.id,
      date,
      status: { $in: ['upcoming', 'in_progress'] },
    }).select('time');

    const bookedTimes = new Set(bookedSlots.map(b => b.time));
    const availableSlots = allSlots.filter(slot => !bookedTimes.has(slot));

    return res.json({ success: true, data: { date, day: dayName, slots: availableSlots, bookedSlots: [...bookedTimes] } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── AUTH: POST /api/doctors/register ────────────────────────────────────────
const registerDoctor = async (req, res) => {
  try {
    const {
      name, email, phone, category, specializations, degree, university,
      registrationNumber, issuingAuthority, yearsOfExperience, bio,
      languages, sessionFees, sessionModes, availability, approachStyle,
      sessionExpectations, bankDetails,
    } = req.body;

    if (!name || !email || !category || !degree || !registrationNumber) {
      return res.status(400).json({ success: false, message: 'Name, email, category, degree, and registration number are required' });
    }

    // Spec req 9.1 — detect duplicate registrations by email, phone, and registrationNumber
    const [emailExists, regExists, phoneExists] = await Promise.all([
      Doctor.findOne({ email: email.toLowerCase() }).select('_id').lean(),
      Doctor.findOne({ registrationNumber }).select('_id').lean(),
      phone ? Doctor.findOne({ phone }).select('_id').lean() : Promise.resolve(null),
    ]);

    if (emailExists) return res.status(400).json({ success: false, message: 'A doctor with this email already exists' });
    if (regExists) return res.status(400).json({ success: false, message: 'A doctor with this registration number already exists' });
    if (phoneExists) return res.status(400).json({ success: false, message: 'A doctor with this phone number already exists' });

    const doctor = await Doctor.create({
      name, email, phone, category, specializations: specializations || [],
      degree, university, registrationNumber, issuingAuthority,
      yearsOfExperience: yearsOfExperience || 0, bio,
      languages: languages || ['English'],
      sessionFees: sessionFees || {},
      sessionModes: sessionModes || ['video'],
      availability: availability || [],
      approachStyle, sessionExpectations,
      bankDetails: bankDetails ? {
        accountNumber: encrypt(bankDetails.accountNumber || ''),
        ifscCode: encrypt(bankDetails.ifscCode || ''),
        accountName: bankDetails.accountName || '',
        panNumber: encrypt(bankDetails.panNumber || ''),
        upiId: bankDetails.upiId || '',
        phonePeNumber: bankDetails.phonePeNumber || '',
        paytmNumber: bankDetails.paytmNumber || '',
      } : {},
      verificationStatus: 'pending',
      // Pre-set email verified flag if email provided
      'identityVerification.emailVerified': !!email,
    });

    // Async admin notification on new doctor registration (spec task 8.7)
    // Must be before the return statement — setImmediate after return is dead code
    setImmediate(async () => {
      try {
        const { isEmailConfigured } = require('../utils/emailService');
        if (isEmailConfigured()) {
          const nodemailer = require('nodemailer');
          const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD } });
          const esc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
          await transporter.sendMail({
            from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
            to: process.env.ALERT_EMAIL,
            subject: `New Doctor Registration — Dr. ${esc(doctor.name)}`,
            html: `<p>A new doctor has registered and is pending verification.</p><p><strong>Name:</strong> Dr. ${esc(doctor.name)}</p><p><strong>Category:</strong> ${esc(doctor.category)}</p><p><strong>Email:</strong> ${esc(doctor.email)}</p><p><strong>Registration No:</strong> ${esc(doctor.registrationNumber)}</p><p><a href="${process.env.FRONTEND_URL}/admin">Review in Admin Panel →</a></p>`,
          }).catch(() => {});
        }
      } catch { /* non-blocking */ }
    });

    return res.status(201).json({
      success: true,
      message: 'Registration submitted. Our team will review your profile within 2-3 business days.',
      data: { doctorId: doctor._id, status: doctor.verificationStatus },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── AUTH: POST /api/doctors/:id/review ──────────────────────────────────────
const addReview = async (req, res) => {
  try {
    const { rating, comment, isAnonymous = true } = req.body;
    const userId = req.user._id;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
    }

    const doctor = await Doctor.findOne({
      _id: req.params.id,
      verificationStatus: 'approved',
      isVerified: true,
    });
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
    await DoctorReview.findOneAndUpdate(
      { doctorId: doctor._id, userId },
      { rating, comment, isAnonymous },
      { upsert: true, returnDocument: 'after' }
    );

    // Recalculate average rating
    const reviews = await DoctorReview.find({ doctorId: doctor._id });
    const avgRating = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
    await Doctor.findByIdAndUpdate(doctor._id, { rating: Math.round(avgRating * 10) / 10, reviewCount: reviews.length });

    return res.json({ success: true, message: 'Review submitted successfully' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── AUTH: GET /api/doctors/match — AI-powered matching ──────────────────────
const matchDoctors = async (req, res) => {
  try {
    const { phq9Score = 0, gad7Score = 0, language = 'english', budget = 500 } = req.query;

    // Determine recommended category based on scores
    let recommendedCategory = 'counselor';
    const phq = Number(phq9Score);
    const gad = Number(gad7Score);
    if (phq >= 20 || gad >= 15) recommendedCategory = 'psychiatrist';
    else if (phq >= 10 || gad >= 10) recommendedCategory = 'clinical_psychologist';
    else if (phq >= 5 || gad >= 5) recommendedCategory = 'psychologist';

    const filter = {
      verificationStatus: 'approved',
      isVerified: true,
      isActive: true,
      'sessionFees.thirtyMin': { $lte: Number(budget) },
    };

    // Language matching
    const langMap = {
      hindi: ['Hindi', 'English'], marathi: ['Marathi', 'Hindi', 'English'],
      tamil: ['Tamil', 'English'], telugu: ['Telugu', 'English'],
      bengali: ['Bengali', 'English'], english: ['English'],
    };
    const langs = langMap[language.toLowerCase()] || ['English'];
    filter.languages = { $in: langs };

    // Gender preference filtering
    const { genderPreference } = req.query;
    if (genderPreference && genderPreference !== 'no_preference') {
      filter.gender = genderPreference;
    }

    const doctors = await Doctor.find(filter)
      .sort({ rating: -1, yearsOfExperience: -1 })
      .limit(6)
      .select('-bankDetails -documents -verificationHistory -twoFactorSecret -twoFactorEnabled -twoFactorVerified -digilockerVerified -bankDetailsEncrypted -registrationNumber');

    // If no exact match, broaden search
    if (doctors.length === 0) {
      const broadDoctors = await Doctor.find({ verificationStatus: 'approved', isVerified: true, isActive: true })
        .sort({ rating: -1 }).limit(6)
        .select('-bankDetails -documents -verificationHistory -twoFactorSecret -twoFactorEnabled -twoFactorVerified -digilockerVerified -bankDetailsEncrypted -registrationNumber');
      return res.json({ success: true, data: { doctors: broadDoctors, recommendedCategory, matchReason: 'Showing top-rated doctors' } });
    }

    return res.json({
      success: true,
      data: {
        doctors,
        recommendedCategory,
        matchReason: `Based on your assessment scores and ${language} language preference`,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── ADMIN: PUT /api/admin/doctors/:id/verify ─────────────────────────────────
// Legacy single-call verify endpoint — kept for backward compat.
// Writes to verificationHistory and DoctorVerificationEvent for full audit trail.
const verifyDoctor = async (req, res) => {
  try {
    const { status, notes } = req.body;
    if (!['approved', 'rejected', 'under_review', 'needs_correction'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const fromStatus = doctor.verificationStatus;

    doctor.verificationStatus = status;
    doctor.verificationNotes = notes || '';
    doctor.isVerified = status === 'approved';
    if (status === 'approved') doctor.verifiedAt = new Date();
    else doctor.verifiedAt = null;

    // Append to verificationHistory + write DoctorVerificationEvent
    const DoctorVerificationEvent = require('../models/DoctorVerificationEvent');
    doctor.verificationHistory.push({
      status,
      adminId: req.user?._id || null,
      timestamp: new Date(),
      notes: notes || `Status set to ${status}`,
    });
    DoctorVerificationEvent.create({
      doctorId: doctor._id,
      layer: 'overall',
      fromStatus,
      toStatus: status,
      adminId: req.user?._id || null,
      adminDisplayName: req.user?.displayName || '',
      notes: notes || `Status set to ${status}`,
      ipAddress: req.ip || '',
    }).catch(() => {});

    await doctor.save();

    // Send verification email to doctor
    if (status === 'approved' && doctor.email) {
      try {
        const { isEmailConfigured } = require('../utils/emailService');
        if (isEmailConfigured()) {
          const nodemailer = require('nodemailer');
          const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD } });
          const safeName = String(doctor.name || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
          await transporter.sendMail({
            from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
            to: doctor.email,
            subject: '🎉 Your MindGuard Care profile is approved!',
            html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
              <h2 style="color:#6c63ff;">Welcome to MindGuard Care, Dr. ${safeName}! 🧠</h2>
              <p style="color:#475569;">Your profile has been verified and is now live on our platform.</p>
              <a href="${process.env.FRONTEND_URL}/doctor-login" style="display:inline-block;background:linear-gradient(135deg,#6c63ff,#8b5cf6);color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700;margin-top:16px;">Login to Your Dashboard →</a>
              <p style="color:#94a3b8;font-size:12px;margin-top:24px;">MindGuard Care · DPDP Act 2023 Compliant</p>
            </div>`,
          }).catch(() => {});
        }
      } catch { /* non-blocking */ }
    }

    return res.json({ success: true, message: `Doctor ${status}`, data: { doctor } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── ADMIN: GET /api/admin/doctors ────────────────────────────────────────────
const getAdminDoctors = async (req, res) => {
  try {
    const { status = 'pending', page = 1 } = req.query;
    const filter = status === 'all' ? {} : { verificationStatus: status };
    const skip = (Number(page) - 1) * 20;

    const [doctors, total] = await Promise.all([
      Doctor.find(filter).sort('-createdAt').skip(skip).limit(20).lean(),
      Doctor.countDocuments(filter),
    ]);

    // Sanitize doctor data for admin API
    const { sanitizeDoctorAdmin } = require('../utils/sanitizeDoctor');
    const sanitizedDoctors = doctors.map(sanitizeDoctorAdmin);

    return res.json({ success: true, data: { doctors: sanitizedDoctors, total, page: Number(page) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/doctors/:id/completeness ───────────────────────────────────────
async function getDoctorCompleteness(req, res) {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    // Ownership check — only the doctor themselves (or admin) can view completeness
    // Prevents enumeration of which fields other doctors are missing
    const isOwner = req.user?.linkedDoctorId?.toString() === doctor._id.toString();
    const isAdmin = ['admin', 'super_admin', 'verification_admin', 'developer_ops', 'developer'].includes(req.user?.role);
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const checks = [
      { field: 'name', label: 'Full name', done: !!doctor.name },
      { field: 'photo', label: 'Profile photo', done: !!doctor.photo },
      { field: 'bio', label: 'Bio', done: doctor.bio?.length > 50 },
      { field: 'specializations', label: 'Specializations', done: doctor.specializations?.length > 0 },
      { field: 'languages', label: 'Languages', done: doctor.languages?.length > 0 },
      { field: 'availability', label: 'Availability set', done: doctor.availability?.some(a => a.slots?.length > 0) },
      { field: 'bankDetails', label: 'Bank details', done: !!doctor.bankDetails?.accountNumber },
      { field: 'sessionFees', label: 'Session fees', done: doctor.sessionFees?.thirtyMin > 0 },
      { field: 'degree', label: 'Degree', done: !!doctor.degree },
      { field: 'registrationNumber', label: 'Registration number', done: !!doctor.registrationNumber },
    ];

    const completed = checks.filter(c => c.done).length;
    const score = Math.round((completed / checks.length) * 100);
    const missing = checks.filter(c => !c.done).map(c => c.label);

    return res.json({ success: true, data: { score, completed, total: checks.length, checks, missing } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { getDoctors, getDoctorById, getDoctorSlots, registerDoctor, addReview, matchDoctors, verifyDoctor, getAdminDoctors, getDoctorCompleteness, getNextAvailableSlots };

// ─── GET /api/doctors/:id/next-slots ─────────────────────────────────────────
// Returns next 3 available slots across upcoming days — used on doctor profile page
// Redis-cached per doctor for 5 minutes (300s) — avoids up to 14 DB queries per call
async function getNextAvailableSlots(req, res) {
  try {
    const redis = require('../utils/redisClient');
    const cacheKey = `next_slots:${req.params.id}`;

    // Try cache first
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json({ success: true, data: { slots: JSON.parse(cached), fromCache: true } });
    }

    const doctor = await Doctor.findOne({
      _id: req.params.id,
      verificationStatus: 'approved',
      isVerified: true,
      isActive: true,
    }).select('availability');
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const Booking = require('../models/Booking');
    const results = [];
    const today = new Date();

    for (let dayOffset = 0; dayOffset < 14 && results.length < 3; dayOffset++) {
      const d = new Date(today);
      d.setDate(today.getDate() + dayOffset);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

      const dayAvail = doctor.availability.find(a => a.day === dayName);
      if (!dayAvail || !dayAvail.slots.length) continue;

      const bookedSlots = await Booking.find({
        doctorId: req.params.id,
        date: dateStr,
        status: { $in: ['upcoming', 'in_progress'] },
      }).select('time');
      const bookedTimes = new Set(bookedSlots.map(b => b.time));

      for (const slot of dayAvail.slots) {
        if (!bookedTimes.has(slot) && results.length < 3) {
          results.push({ date: dateStr, time: slot, day: dayName });
        }
      }
    }

    // Cache for 5 minutes — invalidated naturally on next booking creation
    await redis.set(cacheKey, JSON.stringify(results), 'EX', 300);

    return res.json({ success: true, data: { slots: results } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

