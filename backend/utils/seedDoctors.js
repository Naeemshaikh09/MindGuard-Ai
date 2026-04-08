require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');

const DEMO_DOCTORS = [
  {
    name: "Dr. Priya Sharma", email: "priya.sharma@mindguard.demo",
    photo: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200&h=200&fit=crop&crop=face",
    category: "psychologist", degree: "M.Phil Clinical Psychology",
    university: "NIMHANS, Bangalore", registrationNumber: "RCI/2018/12345",
    yearsOfExperience: 8, bio: "Specializing in anxiety, depression, and relationship issues. I believe in a warm, non-judgmental approach that helps clients discover their own strengths.",
    languages: ["Hindi", "English", "Marathi"], specializations: ["Anxiety", "Depression", "Relationships"],
    sessionFees: { thirtyMin: 399, fortyFiveMin: 599, sixtyMin: 799 },
    sessionModes: ["video", "audio", "chat"], rating: 4.8, reviewCount: 124,
    approachStyle: "CBT + Mindfulness", sessionExpectations: "Safe, confidential space to explore your thoughts and feelings.",
    availability: [
      { day: "monday", slots: ["10:00", "11:00", "14:00", "15:00", "16:00"] },
      { day: "wednesday", slots: ["10:00", "11:00", "14:00", "15:00"] },
      { day: "friday", slots: ["10:00", "11:00", "14:00", "15:00", "16:00"] },
    ],
    verificationStatus: "approved", isVerified: true, isActive: true,
  },
  {
    name: "Dr. Rahul Mehta", email: "rahul.mehta@mindguard.demo",
    photo: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop&crop=face",
    category: "clinical_psychologist", degree: "Ph.D Clinical Psychology",
    university: "Tata Institute of Social Sciences, Mumbai", registrationNumber: "RCI/2015/67890",
    yearsOfExperience: 12, bio: "Expert in trauma, PTSD, and severe depression. I use evidence-based therapies including EMDR and CBT to help clients heal and grow.",
    languages: ["Hindi", "English", "Gujarati"], specializations: ["Trauma", "PTSD", "Severe Depression", "OCD"],
    sessionFees: { thirtyMin: 799, fortyFiveMin: 1099, sixtyMin: 1499 },
    sessionModes: ["video", "audio"], rating: 4.9, reviewCount: 89,
    approachStyle: "EMDR + CBT + Trauma-focused therapy",
    sessionExpectations: "Structured sessions with clear goals and measurable progress.",
    availability: [
      { day: "tuesday", slots: ["09:00", "10:00", "11:00", "15:00", "16:00"] },
      { day: "thursday", slots: ["09:00", "10:00", "11:00", "15:00"] },
      { day: "saturday", slots: ["10:00", "11:00", "12:00"] },
    ],
    verificationStatus: "approved", isVerified: true, isActive: true,
  },
  {
    name: "Dr. Ananya Krishnan", email: "ananya.krishnan@mindguard.demo",
    photo: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=200&h=200&fit=crop&crop=face",
    category: "counselor", degree: "M.Sc Counselling Psychology",
    university: "Christ University, Bangalore", registrationNumber: "RCI/2020/11111",
    yearsOfExperience: 4, bio: "Specializing in student mental health, academic stress, and career anxiety. I speak Tamil and English fluently and understand the unique pressures of Indian students.",
    languages: ["Tamil", "English", "Hindi"], specializations: ["Student Mental Health", "Academic Stress", "Career Anxiety", "JEE/NEET Pressure"],
    sessionFees: { thirtyMin: 199, fortyFiveMin: 299, sixtyMin: 399 },
    sessionModes: ["video", "audio", "chat"], rating: 4.7, reviewCount: 203,
    approachStyle: "Solution-focused + Motivational Interviewing",
    sessionExpectations: "Practical, goal-oriented sessions focused on immediate relief and long-term strategies.",
    availability: [
      { day: "monday", slots: ["18:00", "19:00", "20:00"] },
      { day: "tuesday", slots: ["18:00", "19:00", "20:00"] },
      { day: "wednesday", slots: ["18:00", "19:00", "20:00"] },
      { day: "thursday", slots: ["18:00", "19:00", "20:00"] },
      { day: "friday", slots: ["18:00", "19:00", "20:00"] },
    ],
    verificationStatus: "approved", isVerified: true, isActive: true,
  },
  {
    name: "Dr. Suresh Nair", email: "suresh.nair@mindguard.demo",
    photo: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=200&h=200&fit=crop&crop=face",
    category: "psychiatrist", degree: "MBBS, MD Psychiatry",
    university: "AIIMS, New Delhi", registrationNumber: "MCI/2012/99999",
    yearsOfExperience: 15, bio: "Senior psychiatrist with expertise in severe mental health conditions. I provide medication management alongside therapy for comprehensive care.",
    languages: ["Malayalam", "Hindi", "English"], specializations: ["Bipolar Disorder", "Schizophrenia", "Severe Depression", "Medication Management"],
    sessionFees: { thirtyMin: 999, fortyFiveMin: 1499, sixtyMin: 1999 },
    sessionModes: ["video"], rating: 4.9, reviewCount: 67,
    approachStyle: "Biological psychiatry + Psychotherapy integration",
    sessionExpectations: "Comprehensive assessment and evidence-based treatment planning.",
    availability: [
      { day: "monday", slots: ["09:00", "10:00", "11:00"] },
      { day: "wednesday", slots: ["09:00", "10:00", "11:00"] },
      { day: "friday", slots: ["09:00", "10:00"] },
    ],
    verificationStatus: "approved", isVerified: true, isActive: true,
  },
  {
    name: "Dr. Meera Patel", email: "meera.patel@mindguard.demo",
    photo: "https://images.unsplash.com/photo-1651008376811-b90baee60c1f?w=200&h=200&fit=crop&crop=face",
    category: "psychologist", degree: "M.A Psychology, M.Phil",
    university: "Gujarat University", registrationNumber: "RCI/2017/22222",
    yearsOfExperience: 7, bio: "Specializing in women's mental health, postpartum depression, and relationship counseling. I offer sessions in Gujarati, Hindi, and English.",
    languages: ["Gujarati", "Hindi", "English"], specializations: ["Women's Mental Health", "Postpartum Depression", "Relationship Issues", "Grief"],
    sessionFees: { thirtyMin: 349, fortyFiveMin: 499, sixtyMin: 699 },
    sessionModes: ["video", "audio", "chat"], rating: 4.8, reviewCount: 156,
    approachStyle: "Person-centered + Feminist therapy",
    sessionExpectations: "Empathetic, culturally sensitive sessions in your preferred language.",
    availability: [
      { day: "tuesday", slots: ["10:00", "11:00", "14:00", "15:00"] },
      { day: "thursday", slots: ["10:00", "11:00", "14:00", "15:00"] },
      { day: "saturday", slots: ["10:00", "11:00", "12:00", "14:00"] },
    ],
    verificationStatus: "approved", isVerified: true, isActive: true,
  },
  {
    name: "Dr. Arjun Reddy", email: "arjun.reddy@mindguard.demo",
    photo: "https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=200&h=200&fit=crop&crop=face",
    category: "psychologist", degree: "M.Phil Clinical Psychology",
    university: "Osmania University, Hyderabad", registrationNumber: "RCI/2019/33333",
    yearsOfExperience: 5, bio: "Telugu and English speaking psychologist specializing in workplace stress, burnout, and performance anxiety. I work with IT professionals and students.",
    languages: ["Telugu", "English", "Hindi"], specializations: ["Workplace Stress", "Burnout", "Performance Anxiety", "Work-Life Balance"],
    sessionFees: { thirtyMin: 299, fortyFiveMin: 449, sixtyMin: 599 },
    sessionModes: ["video", "audio", "chat"], rating: 4.6, reviewCount: 98,
    approachStyle: "ACT + Mindfulness-based stress reduction",
    sessionExpectations: "Practical strategies for managing stress and improving performance.",
    availability: [
      { day: "monday", slots: ["19:00", "20:00"] },
      { day: "wednesday", slots: ["19:00", "20:00"] },
      { day: "friday", slots: ["19:00", "20:00"] },
      { day: "saturday", slots: ["10:00", "11:00", "12:00", "14:00", "15:00"] },
    ],
    verificationStatus: "approved", isVerified: true, isActive: true,
  },
];

async function seedDoctors() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const existing = await Doctor.countDocuments({ verificationStatus: 'approved' });
    if (existing >= 6) {
      // Update photos for existing doctors
      console.log(`${existing} doctors found. Updating photos...`);
      for (const d of DEMO_DOCTORS) {
        if (d.photo) {
          await Doctor.findOneAndUpdate({ email: d.email }, { photo: d.photo });
          console.log(`  Updated photo for ${d.name}`);
        }
      }
      console.log('✅ Photos updated!');
      process.exit(0);
    }

    await Doctor.deleteMany({ email: { $in: DEMO_DOCTORS.map(d => d.email) } });
    await Doctor.insertMany(DEMO_DOCTORS);

    // Set 3-layer verification for all seeded doctors (they're pre-approved demo doctors)
    await Doctor.updateMany(
      { email: { $in: DEMO_DOCTORS.map(d => d.email) } },
      {
        $set: {
          'identityVerification.identityStatus': 'verified',
          'identityVerification.aadhaarSubmitted': true,
          'identityVerification.panSubmitted': true,
          'identityVerification.selfieSubmitted': true,
          'identityVerification.phoneVerified': true,
          'identityVerification.emailVerified': true,
          'credentialVerification.credentialStatus': 'verified',
          'credentialVerification.degreeVerified': true,
          'credentialVerification.registrationVerified': true,
          'credentialVerification.institutionVerified': true,
          'platformApproval.adminReviewed': true,
          'platformApproval.approvedBy': 'system',
          'platformApproval.approvalNotes': 'Demo doctor — pre-approved',
          verifiedAt: new Date(),
        },
      }
    );

    console.log(`✅ Seeded ${DEMO_DOCTORS.length} demo doctors with full 3-layer verification`);
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

seedDoctors();
