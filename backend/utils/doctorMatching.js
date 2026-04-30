const Assessment = require('../models/Assessment');
const User = require('../models/User');
const Doctor = require('../models/Doctor');

/**
 * Smart Doctor Matching Algorithm
 * Analyzes user's mental health profile and matches with suitable doctors
 */

// ─── Matching Weights ─────────────────────────────────────────────────────────
const MATCHING_WEIGHTS = {
  assessmentScore: 0.3,      // PHQ-9, GAD-7 scores
  specialization: 0.25,      // Doctor's specializations
  language: 0.15,            // Language compatibility
  availability: 0.1,         // Doctor availability
  rating: 0.1,               // Doctor rating
  budget: 0.05,              // Price compatibility
  experience: 0.05,          // Years of experience
};

// ─── Specialization Mapping ──────────────────────────────────────────────────
const CONDITION_SPECIALIZATION_MAP = {
  // Depression levels (PHQ-9)
  'severe_depression': ['Depression', 'Clinical Psychology', 'Psychiatrist'],
  'moderate_depression': ['Depression', 'Counseling Psychology', 'Clinical Psychology'],
  'mild_depression': ['Depression', 'Counseling Psychology', 'Life Coach'],
  
  // Anxiety levels (GAD-7)
  'severe_anxiety': ['Anxiety Disorders', 'Clinical Psychology', 'Psychiatrist'],
  'moderate_anxiety': ['Anxiety Disorders', 'Counseling Psychology', 'Clinical Psychology'],
  'mild_anxiety': ['Anxiety Disorders', 'Counseling Psychology', 'Life Coach'],
  
  // Combined conditions
  'depression_anxiety': ['Depression', 'Anxiety Disorders', 'Clinical Psychology'],
  'stress_burnout': ['Work Stress & Burnout', 'Counseling Psychology'],
  'relationship_issues': ['Relationship Issues', 'Family Therapy', 'Counseling Psychology'],
  'student_stress': ['Student Counseling', 'Anxiety Disorders', 'Counseling Psychology'],
};

// ─── Main Matching Function ───────────────────────────────────────────────────
async function matchDoctorsForUser(userId, preferences = {}) {
  try {
    // Get user data
    const user = await User.findById(userId).lean();
    if (!user) {
      throw new Error('User not found');
    }

    // Get user's latest assessments
    const latestAssessments = await Assessment.find({ userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    // Analyze user's mental health profile
    const userProfile = analyzeUserProfile(user, latestAssessments);

    // Get all available doctors
    const doctors = await Doctor.find({
      isVerified: true,
      isActive: true,
      'availability.slots.0': { $exists: true }, // Has at least one slot
    }).lean();

    // Calculate match scores for each doctor
    const doctorMatches = doctors.map(doctor => {
      const matchScore = calculateMatchScore(userProfile, doctor, preferences);
      return {
        doctor,
        matchScore: matchScore.total,
        matchReasons: matchScore.reasons,
        confidence: matchScore.confidence,
      };
    });

    // Sort by match score (highest first)
    doctorMatches.sort((a, b) => b.matchScore - a.matchScore);

    // Return top matches with explanations
    return doctorMatches.slice(0, 10).map(match => ({
      doctorId: match.doctor._id,
      doctor: {
        _id: match.doctor._id,
        name: match.doctor.name,
        photo: match.doctor.photo,
        specializations: match.doctor.specializations,
        languages: match.doctor.languages,
        rating: match.doctor.rating,
        reviewCount: match.doctor.reviewCount,
        experience: match.doctor.experience,
        sessionFees: match.doctor.sessionFees,
        category: match.doctor.category,
      },
      matchScore: Math.round(match.matchScore * 100), // Convert to percentage
      confidence: match.confidence,
      reasons: match.matchReasons,
    }));
  } catch (error) {
    console.error('Doctor matching error:', error);
    throw error;
  }
}

// ─── User Profile Analysis ────────────────────────────────────────────────────
function analyzeUserProfile(user, assessments) {
  const profile = {
    conditions: [],
    severity: 'mild',
    primaryConcern: null,
    languages: [user.preferredLanguage || 'English'],
    budget: 'mid', // low, mid, high
    urgency: 'normal', // low, normal, high
  };

  if (assessments.length === 0) {
    return profile;
  }

  // Analyze latest PHQ-9 (Depression)
  const latestPHQ9 = assessments.find(a => a.type === 'PHQ-9');
  if (latestPHQ9) {
    const score = latestPHQ9.totalScore;
    if (score >= 20) {
      profile.conditions.push('severe_depression');
      profile.severity = 'severe';
      profile.urgency = 'high';
    } else if (score >= 15) {
      profile.conditions.push('moderate_depression');
      profile.severity = 'moderate';
    } else if (score >= 10) {
      profile.conditions.push('mild_depression');
    }
  }

  // Analyze latest GAD-7 (Anxiety)
  const latestGAD7 = assessments.find(a => a.type === 'GAD-7');
  if (latestGAD7) {
    const score = latestGAD7.totalScore;
    if (score >= 15) {
      profile.conditions.push('severe_anxiety');
      profile.severity = 'severe';
      profile.urgency = 'high';
    } else if (score >= 10) {
      profile.conditions.push('moderate_anxiety');
      if (profile.severity !== 'severe') profile.severity = 'moderate';
    } else if (score >= 5) {
      profile.conditions.push('mild_anxiety');
    }
  }

  // Determine primary concern
  if (profile.conditions.includes('severe_depression') || profile.conditions.includes('severe_anxiety')) {
    profile.primaryConcern = profile.conditions.includes('severe_depression') ? 'depression' : 'anxiety';
  } else if (profile.conditions.length > 1) {
    profile.primaryConcern = 'mixed';
  } else if (profile.conditions.length === 1) {
    profile.primaryConcern = profile.conditions[0].includes('depression') ? 'depression' : 'anxiety';
  }

  // Infer budget from user data (could be enhanced with actual user preferences)
  if (user.subscriptionPlan === 'care') {
    profile.budget = 'high';
  } else if (user.subscriptionPlan === 'plus') {
    profile.budget = 'mid';
  } else {
    profile.budget = 'low';
  }

  return profile;
}

// ─── Match Score Calculation ──────────────────────────────────────────────────
function calculateMatchScore(userProfile, doctor, preferences) {
  const scores = {};
  const reasons = [];
  let confidence = 0.7; // Base confidence

  // 1. Assessment Score Matching (30%)
  scores.assessment = calculateAssessmentMatch(userProfile, doctor);
  if (scores.assessment > 0.8) {
    reasons.push(`Specializes in ${userProfile.primaryConcern || 'your concerns'}`);
    confidence += 0.1;
  }

  // 2. Specialization Matching (25%)
  scores.specialization = calculateSpecializationMatch(userProfile, doctor);
  if (scores.specialization > 0.7) {
    const matchedSpecs = getMatchedSpecializations(userProfile, doctor);
    if (matchedSpecs.length > 0) {
      reasons.push(`Expert in ${matchedSpecs.slice(0, 2).join(' and ')}`);
    }
  }

  // 3. Language Compatibility (15%)
  scores.language = calculateLanguageMatch(userProfile, doctor);
  if (scores.language === 1.0) {
    reasons.push('Speaks your preferred language');
  }

  // 4. Availability (10%)
  scores.availability = calculateAvailabilityScore(doctor);
  if (scores.availability > 0.8) {
    reasons.push('Good availability');
  }

  // 5. Rating & Reviews (10%)
  scores.rating = calculateRatingScore(doctor);
  if (doctor.rating >= 4.5 && doctor.reviewCount >= 10) {
    reasons.push(`Highly rated (${doctor.rating}/5 stars)`);
    confidence += 0.05;
  }

  // 6. Budget Compatibility (5%)
  scores.budget = calculateBudgetMatch(userProfile, doctor, preferences);
  if (scores.budget > 0.8) {
    reasons.push('Within your budget');
  }

  // 7. Experience (5%)
  scores.experience = calculateExperienceScore(doctor);
  if (doctor.experience >= 5) {
    reasons.push(`${doctor.experience}+ years experience`);
  }

  // Calculate weighted total
  const total = Object.keys(MATCHING_WEIGHTS).reduce((sum, key) => {
    return sum + (scores[key] || 0) * MATCHING_WEIGHTS[key];
  }, 0);

  // Boost score for severe cases with appropriate specialists
  if (userProfile.severity === 'severe' && doctor.category === 'Psychiatrist') {
    total *= 1.2;
    reasons.unshift('Psychiatrist recommended for severe symptoms');
    confidence += 0.1;
  }

  return {
    total: Math.min(total, 1.0), // Cap at 1.0
    reasons: reasons.slice(0, 4), // Top 4 reasons
    confidence: Math.min(confidence, 1.0),
    breakdown: scores,
  };
}

// ─── Individual Matching Functions ────────────────────────────────────────────
function calculateAssessmentMatch(userProfile, doctor) {
  if (!userProfile.conditions.length) return 0.5; // Neutral if no assessments

  const relevantSpecs = [];
  userProfile.conditions.forEach(condition => {
    const specs = CONDITION_SPECIALIZATION_MAP[condition] || [];
    relevantSpecs.push(...specs);
  });

  const matchCount = doctor.specializations.filter(spec => 
    relevantSpecs.includes(spec)
  ).length;

  return Math.min(matchCount / Math.max(relevantSpecs.length, 1), 1.0);
}

function calculateSpecializationMatch(userProfile, doctor) {
  if (!doctor.specializations || doctor.specializations.length === 0) return 0.3;

  // High-priority specializations based on user profile
  const prioritySpecs = [];
  if (userProfile.conditions.includes('severe_depression') || userProfile.conditions.includes('moderate_depression')) {
    prioritySpecs.push('Depression', 'Clinical Psychology');
  }
  if (userProfile.conditions.includes('severe_anxiety') || userProfile.conditions.includes('moderate_anxiety')) {
    prioritySpecs.push('Anxiety Disorders', 'Clinical Psychology');
  }

  if (prioritySpecs.length === 0) return 0.7; // Neutral if no specific needs

  const matches = doctor.specializations.filter(spec => prioritySpecs.includes(spec)).length;
  return Math.min(matches / prioritySpecs.length, 1.0);
}

function calculateLanguageMatch(userProfile, doctor) {
  if (!doctor.languages || doctor.languages.length === 0) return 0.5;
  
  const userLanguages = userProfile.languages || ['English'];
  const commonLanguages = doctor.languages.filter(lang => 
    userLanguages.some(userLang => 
      userLang.toLowerCase().includes(lang.toLowerCase()) || 
      lang.toLowerCase().includes(userLang.toLowerCase())
    )
  );

  return commonLanguages.length > 0 ? 1.0 : 0.3;
}

function calculateAvailabilityScore(doctor) {
  if (!doctor.availability) return 0.3;

  const totalSlots = doctor.availability.reduce((sum, day) => 
    sum + (day.slots ? day.slots.length : 0), 0
  );

  // More slots = better availability
  if (totalSlots >= 20) return 1.0;
  if (totalSlots >= 10) return 0.8;
  if (totalSlots >= 5) return 0.6;
  return 0.4;
}

function calculateRatingScore(doctor) {
  if (!doctor.rating || doctor.reviewCount < 3) return 0.5;

  // Weighted by review count
  const ratingScore = doctor.rating / 5.0;
  const reviewWeight = Math.min(doctor.reviewCount / 20, 1.0); // Max weight at 20 reviews
  
  return ratingScore * (0.7 + 0.3 * reviewWeight);
}

function calculateBudgetMatch(userProfile, doctor, preferences) {
  const userBudget = preferences.maxBudget || getBudgetRange(userProfile.budget);
  const doctorFee = doctor.sessionFees?.thirtyMin || doctor.sessionFees?.fortyFiveMin || 999;

  if (doctorFee <= userBudget * 0.8) return 1.0; // Well within budget
  if (doctorFee <= userBudget) return 0.8; // Within budget
  if (doctorFee <= userBudget * 1.2) return 0.5; // Slightly over
  return 0.2; // Too expensive
}

function calculateExperienceScore(doctor) {
  const years = doctor.experience || 0;
  if (years >= 10) return 1.0;
  if (years >= 5) return 0.8;
  if (years >= 2) return 0.6;
  return 0.4;
}

// ─── Helper Functions ─────────────────────────────────────────────────────────
function getBudgetRange(budgetLevel) {
  switch (budgetLevel) {
    case 'low': return 500;
    case 'mid': return 800;
    case 'high': return 1500;
    default: return 800;
  }
}

function getMatchedSpecializations(userProfile, doctor) {
  const relevantSpecs = [];
  userProfile.conditions.forEach(condition => {
    const specs = CONDITION_SPECIALIZATION_MAP[condition] || [];
    relevantSpecs.push(...specs);
  });

  return doctor.specializations.filter(spec => relevantSpecs.includes(spec));
}

// ─── Export ───────────────────────────────────────────────────────────────────
module.exports = {
  matchDoctorsForUser,
  analyzeUserProfile,
  calculateMatchScore,
};