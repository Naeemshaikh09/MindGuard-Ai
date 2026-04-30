const Doctor = require('../models/Doctor');
const DoctorReview = require('../models/DoctorReview');
const { encrypt } = require('../utils/encrypt');

// ─── PUBLIC: GET /api/doctors ─────────────────────────────────────────────────
const getDoctors = async (req, res) => {
  try {
    const {
      category, language, minFee, maxFee, mode,
      specialization, page = 1, limit = 12, sort = 'rating',
      search, availability, minExperience, maxExperience, minRating,
      priceRange, // budget, mid, premium
    } = req.query;

    const filter = { verificationStatus: 'approved', isVerified: true, isActive: true };

    // Enhanced search with full-text search on name, bio, specializations
    if (search && search.trim()) {
      const searchTerm = search.trim();
      filter.$or = [
        { name: { $regex: searchTerm, $options: 'i' } },
        { bio: { $regex: searchTerm, $options: 'i' } },
        { specializations: { $regex: searchTerm, $options: 'i' } },
        { approachStyle: { $regex: searchTerm, $options: 'i' } },
      ];
    }

    // Existing filters
    if (category) filter.category = category;
    if (language) filter.languages = { $in: [language] };
    if (mode) filter.sessionModes = { $in: [mode] };
    if (specialization) filter.specializations = { $in: [specialization] };
    if (req.query.gender) filter.gender = req.query.gender;

    // Enhanced price filtering with presets
    if (priceRange) {
      const priceRanges = {
        budget: { min: 0, max: 500 },
        mid: { min: 500, max: 1000 },
        premium: { min: 1000, max: 10000 },
      };
      const range = priceRanges[priceRange];
      if (range) {
        filter['sessionFees.thirtyMin'] = { $gte: range.min, $lte: range.max };
      }
    } else if (minFee || maxFee) {
      filter['sessionFees.thirtyMin'] = {};
      if (minFee) filter['sessionFees.thirtyMin'].$gte = Number(minFee);
      if (maxFee) filter['sessionFees.thirtyMin'].$lte = Number(maxFee);
    }

    // Experience range filter
    if (minExperience || maxExperience) {
      filter.yearsOfExperience = {};
      if (minExperience) filter.yearsOfExperience.$gte = Number(minExperience);
      if (maxExperience) filter.yearsOfExperience.$lte = Number(maxExperience);
    }

    // Rating filter
    if (minRating) {
      filter.rating = { $gte: Number(minRating) };
    }

    // Availability filter (available today, this week)
    if (availability) {
      const today = new Date();
      const dayName = today.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
      
      if (availability === 'today') {
        filter['availability.day'] = dayName;
        filter['availability.slots.0'] = { $exists: true }; // Has at least one slot
      } else if (availability === 'this_week') {
        filter['availability.slots.0'] = { $exists: true }; // Has at least one slot
      }
    }

    const sortMap = { 
      rating: { rating: -1, reviewCount: -1 }, 
      experience: { yearsOfExperience: -1, rating: -1 }, 
      fee: { 'sessionFees.thirtyMin': 1, rating: -1 }, 
      newest: { createdAt: -1 },
      relevance: { rating: -1, yearsOfExperience: -1 }, // For search results
    };
    const sortObj = sortMap[sort] || sortMap.rating;

    const skip = (Number(page) - 1) * Number(limit);
    const [doctors, total] = await Promise.all([
      Doctor.find(filter).sort(sortObj).skip(skip).limit(Number(limit)).lean(),
      Doctor.countDocuments(filter),
    ]);

    // Sanitize doctor data for public API
    const { sanitizeDoctorPublic } = require('../utils/sanitizeDoctor');
    const sanitizedDoctors = doctors.map(sanitizeDoctorPublic);

    // Enhanced ranking algorithm with profile completeness and relevance
    const ranked = sanitizedDoctors.map(doc => {
      // Calculate profile completeness score (0-100)
      const completenessScore = [
        doc.photo ? 20 : 0,
        doc.bio?.length > 100 ? 20 : doc.bio?.length > 50 ? 10 : 0,
        doc.availability?.some(av => av.slots?.length > 0) ? 20 : 0,
        doc.specializations?.length >= 3 ? 15 : doc.specializations?.length > 0 ? 10 : 0,
        doc.languages?.length >= 2 ? 10 : doc.languages?.length > 0 ? 5 : 0,
        doc.approachStyle?.length > 50 ? 15 : 0,
      ].reduce((sum, score) => sum + score, 0);

      // Calculate relevance score for search results
      let relevanceScore = 0;
      if (search && search.trim()) {
        const searchLower = search.trim().toLowerCase();
        if (doc.name.toLowerCase().includes(searchLower)) relevanceScore += 50;
        if (doc.specializations?.some(s => s.toLowerCase().includes(searchLower))) relevanceScore += 40;
        if (doc.bio?.toLowerCase().includes(searchLower)) relevanceScore += 20;
        if (doc.approachStyle?.toLowerCase().includes(searchLower)) relevanceScore += 10;
      }

      return {
        ...doc,
        _completenessScore: completenessScore,
        _relevanceScore: relevanceScore,
      };
    });

    // Sort by completeness and relevance as secondary factors
    if (sort === 'rating' || sort === 'relevance') {
      ranked.sort((a, b) => {
        // If search is active, prioritize relevance
        if (search && search.trim()) {
          if (b._relevanceScore !== a._relevanceScore) {
            return b._relevanceScore - a._relevanceScore;
          }
        }
        // Then by rating
        if ((b.rating || 0) !== (a.rating || 0)) {
          return (b.rating || 0) - (a.rating || 0);
        }
        // Then by completeness
        return b._completenessScore - a._completenessScore;
      });
    }

    // Remove internal scoring fields before sending
    const finalDoctors = ranked.map(({ _completenessScore, _relevanceScore, ...doc }) => doc);

    // Cache doctor listings for 5 minutes (public, non-sensitive)
    res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=60');
    return res.json({
      success: true,
      data: { 
        doctors: finalDoctors, 
        total, 
        page: Number(page), 
        totalPages: Math.ceil(total / Number(limit)),
        filters: {
          category, language, mode, specialization, gender: req.query.gender,
          minFee, maxFee, priceRange, minExperience, maxExperience, minRating,
          availability, search,
        },
      },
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

    // Get reviews
    const reviews = await DoctorReview.find({ doctorId: doctor._id })
      .sort('-createdAt').limit(10)
      .populate('userId', 'displayName avatar');

    // Calculate trust score (0-100)
    const trustScore = calculateTrustScore(doctor);

    // Get statistics
    const Booking = require('../models/Booking');
    const [completedSessions, totalBookings, responseTime] = await Promise.all([
      Booking.countDocuments({ doctorId: doctor._id, status: 'completed' }),
      Booking.countDocuments({ doctorId: doctor._id }),
      calculateAverageResponseTime(doctor._id),
    ]);

    const statistics = {
      completedSessions,
      totalBookings,
      responseTime: responseTime || '< 2 hours',
      yearsActive: Math.max(1, new Date().getFullYear() - new Date(doctor.createdAt).getFullYear()),
      patientsHelped: completedSessions, // Approximate
    };

    // Cache individual doctor profiles for 10 minutes
    res.set('Cache-Control', 'public, max-age=600, stale-while-revalidate=120');
    return res.json({ 
      success: true, 
      data: { 
        doctor: sanitizedDoctor, 
        reviews,
        trustScore,
        statistics,
      } 
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Helper: Calculate trust score based on multiple factors
function calculateTrustScore(doctor) {
  let score = 0;
  
  // Verification (30 points)
  if (doctor.isVerified) score += 30;
  
  // Profile completeness (20 points)
  if (doctor.photo) score += 5;
  if (doctor.bio && doctor.bio.length > 100) score += 5;
  if (doctor.videoIntroUrl) score += 5;
  if (doctor.certifications && doctor.certifications.length > 0) score += 5;
  
  // Experience (20 points)
  if (doctor.yearsOfExperience >= 15) score += 20;
  else if (doctor.yearsOfExperience >= 10) score += 15;
  else if (doctor.yearsOfExperience >= 5) score += 10;
  else if (doctor.yearsOfExperience >= 2) score += 5;
  
  // Rating (20 points)
  if (doctor.rating >= 4.8) score += 20;
  else if (doctor.rating >= 4.5) score += 15;
  else if (doctor.rating >= 4.0) score += 10;
  else if (doctor.rating >= 3.5) score += 5;
  
  // Reviews (10 points)
  if (doctor.reviewCount >= 100) score += 10;
  else if (doctor.reviewCount >= 50) score += 7;
  else if (doctor.reviewCount >= 20) score += 5;
  else if (doctor.reviewCount >= 10) score += 3;
  
  return Math.min(100, score);
}

// Helper: Calculate average response time (placeholder - would need actual data)
async function calculateAverageResponseTime(doctorId) {
  // In production, this would calculate based on message response times
  // For now, return a default value
  return '< 2 hours';
}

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
    const userId = req.user?._id;

    // Determine recommended category and specializations based on scores
    let recommendedCategory = 'counselor';
    let recommendedSpecializations = [];
    const phq = Number(phq9Score);
    const gad = Number(gad7Score);
    
    if (phq >= 20 || gad >= 15) {
      recommendedCategory = 'psychiatrist';
      recommendedSpecializations = ['Severe Depression', 'Severe Anxiety', 'Crisis Intervention'];
    } else if (phq >= 15 || gad >= 10) {
      recommendedCategory = 'clinical_psychologist';
      recommendedSpecializations = ['Depression', 'Anxiety', 'Cognitive Behavioral Therapy'];
    } else if (phq >= 10 || gad >= 5) {
      recommendedCategory = 'psychologist';
      recommendedSpecializations = ['Anxiety', 'Stress Management', 'Depression'];
    } else if (phq >= 5 || gad >= 3) {
      recommendedCategory = 'counselor';
      recommendedSpecializations = ['Stress Management', 'Life Coaching', 'Wellness'];
    }

    const filter = {
      verificationStatus: 'approved',
      isVerified: true,
      isActive: true,
      'sessionFees.thirtyMin': { $lte: Number(budget) },
    };

    // Language matching with fallback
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

    // Get doctors and calculate match scores
    const doctors = await Doctor.find(filter)
      .sort({ rating: -1, yearsOfExperience: -1 })
      .limit(20) // Get more for scoring
      .select('-bankDetails -documents -verificationHistory -twoFactorSecret -twoFactorEnabled -twoFactorVerified -digilockerVerified -bankDetailsEncrypted -registrationNumber')
      .lean();

    // Calculate match score for each doctor
    const scoredDoctors = doctors.map(doc => {
      let matchScore = 0;
      let matchReasons = [];

      // Category match (40 points)
      if (doc.category === recommendedCategory) {
        matchScore += 40;
        matchReasons.push(`Specializes in ${recommendedCategory.replace('_', ' ')}`);
      }

      // Specialization match (30 points)
      const matchingSpecs = doc.specializations?.filter(s => 
        recommendedSpecializations.some(rs => s.toLowerCase().includes(rs.toLowerCase()))
      ) || [];
      if (matchingSpecs.length > 0) {
        matchScore += 30;
        matchReasons.push(`Expert in ${matchingSpecs[0]}`);
      }

      // Language match (15 points)
      const primaryLang = langs[0];
      if (doc.languages?.includes(primaryLang)) {
        matchScore += 15;
        matchReasons.push(`Speaks ${primaryLang}`);
      }

      // Experience (10 points)
      if (doc.yearsOfExperience >= 10) {
        matchScore += 10;
        matchReasons.push(`${doc.yearsOfExperience}+ years experience`);
      } else if (doc.yearsOfExperience >= 5) {
        matchScore += 5;
      }

      // Rating (5 points)
      if (doc.rating >= 4.5) {
        matchScore += 5;
        matchReasons.push(`Highly rated (${doc.rating}★)`);
      }

      return {
        ...doc,
        matchScore,
        matchReasons,
      };
    });

    // Sort by match score and take top 6
    const topMatches = scoredDoctors
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 6);

    // If no good matches, broaden search
    if (topMatches.length === 0 || topMatches[0].matchScore < 30) {
      const broadDoctors = await Doctor.find({ 
        verificationStatus: 'approved', 
        isVerified: true, 
        isActive: true 
      })
        .sort({ rating: -1 })
        .limit(6)
        .select('-bankDetails -documents -verificationHistory -twoFactorSecret -twoFactorEnabled -twoFactorVerified -digilockerVerified -bankDetailsEncrypted -registrationNumber')
        .lean();
      
      return res.json({ 
        success: true, 
        data: { 
          doctors: broadDoctors, 
          recommendedCategory, 
          matchReason: 'Showing top-rated therapists. Consider adjusting your budget or language preference for better matches.',
          isGenericMatch: true,
        } 
      });
    }

    return res.json({
      success: true,
      data: {
        doctors: topMatches,
        recommendedCategory,
        recommendedSpecializations,
        matchReason: `Based on your assessment scores (PHQ-9: ${phq}, GAD-7: ${gad}) and ${language} language preference`,
        assessmentSummary: {
          phq9Score: phq,
          gad7Score: gad,
          severity: phq >= 15 || gad >= 10 ? 'moderate-severe' : phq >= 10 || gad >= 5 ? 'moderate' : 'mild',
        },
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

// ─── GET /api/doctors/:id/available-dates ────────────────────────────────────
const getAvailableDates = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Get next 30 days with available slots
    const dates = [];
    const today = new Date();
    
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      
      // Check if doctor has any available slots on this date
      const slots = await generateDoctorSlots(doctor, dateStr);
      if (slots.length > 0) {
        dates.push(dateStr);
      }
    }

    return res.json({
      success: true,
      data: { dates }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/doctors/:id/slots (Enhanced) ───────────────────────────────────
const getSlotsEnhanced = async (req, res) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }

    if (!date || !date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return res.status(400).json({ success: false, message: 'Valid date (YYYY-MM-DD) is required' });
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Generate available slots
    const slots = await generateDoctorSlots(doctor, date);
    
    // Get slot metadata (popularity, remaining count)
    const slotsWithMetadata = await Promise.all(
      slots.map(async (slot) => {
        // Calculate popularity based on historical bookings
        const popularity = await calculateSlotPopularity(id, slot);
        
        // For now, assume 1 slot per time (can be enhanced later)
        const remainingSlots = 1;
        
        return {
          time: slot,
          available: true,
          popularity,
          remainingSlots
        };
      })
    );

    // Find next available slot
    const nextAvailable = slots.length > 0 ? slots[0] : "";

    return res.json({
      success: true,
      data: {
        slots: slotsWithMetadata,
        nextAvailable,
        date,
        doctorId: id
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Helper: Calculate Slot Popularity ───────────────────────────────────────
async function calculateSlotPopularity(doctorId, time) {
  try {
    const Booking = require('../models/Booking');
    
    // Count bookings for this time slot in the last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const bookingCount = await Booking.countDocuments({
      doctorId,
      time,
      createdAt: { $gte: thirtyDaysAgo },
      status: { $in: ['upcoming', 'completed'] }
    });

    // Determine popularity based on booking frequency
    if (bookingCount >= 8) return 'high';
    if (bookingCount >= 4) return 'medium';
    return 'low';
  } catch {
    return 'low'; // Default to low if calculation fails
  }
}

// ─── Helper: Generate Doctor Slots ───────────────────────────────────────────
async function generateDoctorSlots(doctor, date) {
  try {
    const Booking = require('../models/Booking');
    
    // Basic slot generation (9 AM to 6 PM, 1-hour intervals)
    const baseSlots = [
      '09:00', '10:00', '11:00', '12:00', '13:00', 
      '14:00', '15:00', '16:00', '17:00', '18:00'
    ];

    // Filter out booked slots
    const bookedSlots = await Booking.find({
      doctorId: doctor._id,
      date,
      status: { $in: ['upcoming', 'in_progress'] }
    }).select('time');

    const bookedTimes = bookedSlots.map(b => b.time);
    const availableSlots = baseSlots.filter(slot => !bookedTimes.includes(slot));

    return availableSlots;
  } catch {
    return []; // Return empty array if generation fails
  }
}

// ─── DOCTOR: PUT /api/doctors/availability/schedule ──────────────────────────
const setWeeklySchedule = async (req, res) => {
  try {
    const { schedule } = req.body; // { monday: ['09:00', '10:00'], tuesday: [], ... }
    const doctorId = req.user._id;

    // Validate schedule format
    const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const availability = [];

    for (const [day, slots] of Object.entries(schedule)) {
      if (!validDays.includes(day)) {
        return res.status(400).json({
          success: false,
          message: `Invalid day: ${day}`,
        });
      }

      // Validate time slots
      if (Array.isArray(slots)) {
        for (const slot of slots) {
          if (!/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(slot)) {
            return res.status(400).json({
              success: false,
              message: `Invalid time format: ${slot}. Use HH:MM format.`,
            });
          }
        }
        
        availability.push({
          day,
          slots: slots.sort(), // Sort slots chronologically
        });
      }
    }

    // Update doctor's availability
    await Doctor.findByIdAndUpdate(doctorId, { availability });

    // Audit log
    const AuditLog = require('../models/AuditLog');
    await AuditLog.create({
      userId: doctorId,
      action: 'schedule_updated',
      resource: 'doctor',
      resourceId: doctorId,
      metadata: { totalSlots: availability.reduce((sum, day) => sum + day.slots.length, 0) },
    });

    return res.json({
      success: true,
      message: 'Weekly schedule updated successfully',
      data: { availability },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DOCTOR: POST /api/doctors/availability/exception ────────────────────────
const addException = async (req, res) => {
  try {
    const { date, reason, type = 'unavailable' } = req.body; // type: 'unavailable' | 'custom_slots'
    const doctorId = req.user._id;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Initialize exceptions array if it doesn't exist
    if (!doctor.availabilityExceptions) {
      doctor.availabilityExceptions = [];
    }

    // Check if exception already exists for this date
    const existingIndex = doctor.availabilityExceptions.findIndex(
      exc => exc.date.toISOString().split('T')[0] === date
    );

    const exception = {
      date: new Date(date),
      type,
      reason: reason || '',
      customSlots: type === 'custom_slots' ? req.body.customSlots || [] : [],
    };

    if (existingIndex >= 0) {
      // Update existing exception
      doctor.availabilityExceptions[existingIndex] = exception;
    } else {
      // Add new exception
      doctor.availabilityExceptions.push(exception);
    }

    await doctor.save();

    // Audit log
    const AuditLog = require('../models/AuditLog');
    await AuditLog.create({
      userId: doctorId,
      action: 'availability_exception_added',
      resource: 'doctor',
      resourceId: doctorId,
      metadata: { date, type, reason },
    });

    return res.json({
      success: true,
      message: 'Availability exception added successfully',
      data: exception,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DOCTOR: DELETE /api/doctors/availability/exception/:date ─────────────────
const removeException = async (req, res) => {
  try {
    const { date } = req.params;
    const doctorId = req.user._id;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    if (!doctor.availabilityExceptions) {
      return res.status(404).json({ success: false, message: 'Exception not found' });
    }

    // Remove exception for the specified date
    const initialLength = doctor.availabilityExceptions.length;
    doctor.availabilityExceptions = doctor.availabilityExceptions.filter(
      exc => exc.date.toISOString().split('T')[0] !== date
    );

    if (doctor.availabilityExceptions.length === initialLength) {
      return res.status(404).json({ success: false, message: 'Exception not found' });
    }

    await doctor.save();

    // Audit log
    const AuditLog = require('../models/AuditLog');
    await AuditLog.create({
      userId: doctorId,
      action: 'availability_exception_removed',
      resource: 'doctor',
      resourceId: doctorId,
      metadata: { date },
    });

    return res.json({
      success: true,
      message: 'Availability exception removed successfully',
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DOCTOR: GET /api/doctors/availability/settings ──────────────────────────
const getAvailabilitySettings = async (req, res) => {
  try {
    const doctorId = req.user._id;

    const doctor = await Doctor.findById(doctorId)
      .select('availability availabilityExceptions timezone bufferTime')
      .lean();

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Get upcoming exceptions (next 30 days)
    const today = new Date();
    const thirtyDaysFromNow = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    const upcomingExceptions = (doctor.availabilityExceptions || []).filter(
      exc => exc.date >= today && exc.date <= thirtyDaysFromNow
    );

    return res.json({
      success: true,
      data: {
        weeklySchedule: doctor.availability || [],
        exceptions: upcomingExceptions,
        timezone: doctor.timezone || 'Asia/Kolkata',
        bufferTime: doctor.bufferTime || 15, // minutes between sessions
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DOCTOR: PUT /api/doctors/availability/bulk-update ───────────────────────
const bulkUpdateSlots = async (req, res) => {
  try {
    const { operations } = req.body; // Array of { action: 'block'|'unblock', date, time }
    const doctorId = req.user._id;

    const results = [];
    const errors = [];

    for (const operation of operations) {
      try {
        const { action, date, time } = operation;

        if (action === 'block') {
          // Add to blocked slots (could be stored in a separate collection or as exceptions)
          // For now, we'll add as unavailable exceptions
          await addException({
            user: { _id: doctorId },
            body: {
              date,
              reason: `Slot ${time} manually blocked`,
              type: 'unavailable',
            },
          }, { json: () => {} }); // Mock response object

          results.push({ date, time, action: 'blocked' });
        } else if (action === 'unblock') {
          // Remove from blocked slots
          const doctor = await Doctor.findById(doctorId);
          if (doctor.availabilityExceptions) {
            doctor.availabilityExceptions = doctor.availabilityExceptions.filter(
              exc => !(exc.date.toISOString().split('T')[0] === date && 
                      exc.reason.includes(`Slot ${time}`))
            );
            await doctor.save();
          }

          results.push({ date, time, action: 'unblocked' });
        }
      } catch (err) {
        errors.push({ operation, error: err.message });
      }
    }

    // Audit log
    const AuditLog = require('../models/AuditLog');
    await AuditLog.create({
      userId: doctorId,
      action: 'bulk_slots_update',
      resource: 'doctor',
      resourceId: doctorId,
      metadata: { operationsCount: operations.length, successCount: results.length, errorCount: errors.length },
    });

    return res.json({
      success: true,
      message: `Bulk update completed. ${results.length} successful, ${errors.length} errors.`,
      data: { results, errors },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/doctors/smart-match ────────────────────────────────────────────
const getSmartMatches = async (req, res) => {
  try {
    const userId = req.user._id;
    const { maxBudget, preferredLanguage, urgency } = req.query;

    const preferences = {
      maxBudget: maxBudget ? parseInt(maxBudget) : null,
      preferredLanguage,
      urgency,
    };

    const { matchDoctorsForUser } = require('../utils/doctorMatching');
    const matches = await matchDoctorsForUser(userId, preferences);

    // Audit log
    const AuditLog = require('../models/AuditLog');
    await AuditLog.create({
      userId,
      action: 'smart_match_requested',
      resource: 'doctor',
      metadata: { matchesFound: matches.length, preferences },
    });

    return res.json({
      success: true,
      data: {
        matches,
        totalMatches: matches.length,
        algorithm: 'v1.0',
        generatedAt: new Date(),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/doctors/match-explanation/:doctorId ────────────────────────────
const getMatchExplanation = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const userId = req.user._id;

    const User = require('../models/User');
    const Assessment = require('../models/Assessment');
    const { analyzeUserProfile, calculateMatchScore } = require('../utils/doctorMatching');

    // Get user and doctor data
    const [user, doctor, assessments] = await Promise.all([
      User.findById(userId).lean(),
      Doctor.findById(doctorId).lean(),
      Assessment.find({ userId }).sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    if (!user || !doctor) {
      return res.status(404).json({ success: false, message: 'User or doctor not found' });
    }

    // Analyze user profile and calculate match
    const userProfile = analyzeUserProfile(user, assessments);
    const matchResult = calculateMatchScore(userProfile, doctor, {});

    return res.json({
      success: true,
      data: {
        matchScore: Math.round(matchResult.total * 100),
        confidence: Math.round(matchResult.confidence * 100),
        reasons: matchResult.reasons,
        breakdown: {
          assessmentMatch: Math.round(matchResult.breakdown.assessment * 100),
          specializationMatch: Math.round(matchResult.breakdown.specialization * 100),
          languageMatch: Math.round(matchResult.breakdown.language * 100),
          availabilityScore: Math.round(matchResult.breakdown.availability * 100),
          ratingScore: Math.round(matchResult.breakdown.rating * 100),
          budgetMatch: Math.round(matchResult.breakdown.budget * 100),
          experienceScore: Math.round(matchResult.breakdown.experience * 100),
        },
        userProfile: {
          conditions: userProfile.conditions,
          severity: userProfile.severity,
          primaryConcern: userProfile.primaryConcern,
          urgency: userProfile.urgency,
        },
        doctorProfile: {
          name: doctor.name,
          specializations: doctor.specializations,
          languages: doctor.languages,
          experience: doctor.experience,
          rating: doctor.rating,
          category: doctor.category,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { 
  getDoctors, 
  getDoctorById, 
  getDoctorSlots, 
  registerDoctor, 
  addReview, 
  matchDoctors, 
  verifyDoctor, 
  getAdminDoctors, 
  getDoctorCompleteness, 
  getNextAvailableSlots, 
  getSearchSuggestions,
  getAvailableDates,
  getSlotsEnhanced,
  setWeeklySchedule,
  addException,
  removeException,
  getAvailabilitySettings,
  bulkUpdateSlots,
  getSmartMatches,
  getMatchExplanation,
};

// ─── PUBLIC: GET /api/doctors/search-suggestions ─────────────────────────────
// Returns search suggestions based on partial query
async function getSearchSuggestions(req, res) {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
      return res.json({ success: true, data: { suggestions: [] } });
    }

    const searchTerm = q.trim();
    const redis = require('../utils/redisClient');
    const cacheKey = `search_suggestions:${searchTerm.toLowerCase()}`;

    // Try cache first (5 minute TTL)
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json({ success: true, data: { suggestions: JSON.parse(cached), fromCache: true } });
    }

    // Get unique specializations that match
    const specializationMatches = await Doctor.aggregate([
      {
        $match: {
          verificationStatus: 'approved',
          isVerified: true,
          isActive: true,
          specializations: { $regex: searchTerm, $options: 'i' },
        },
      },
      { $unwind: '$specializations' },
      {
        $match: {
          specializations: { $regex: searchTerm, $options: 'i' },
        },
      },
      {
        $group: {
          _id: '$specializations',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    // Get doctor names that match
    const doctorMatches = await Doctor.find({
      verificationStatus: 'approved',
      isVerified: true,
      isActive: true,
      name: { $regex: searchTerm, $options: 'i' },
    })
      .select('name category')
      .limit(3)
      .lean();

    const suggestions = [
      ...specializationMatches.map(s => ({
        type: 'specialization',
        text: s._id,
        count: s.count,
      })),
      ...doctorMatches.map(d => ({
        type: 'doctor',
        text: d.name,
        category: d.category,
      })),
    ];

    // Cache for 5 minutes
    await redis.set(cacheKey, JSON.stringify(suggestions), 'EX', 300);

    return res.json({ success: true, data: { suggestions } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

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

