/**
 * Phase 5 — Database Testing
 * PDF: "Production me data consistency bahut important hoti hai."
 * Tests: Data integrity, relationships, orphan records, index performance
 */

const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

let User, Assessment, MoodLog, JournalEntry, Booking, Doctor;

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
    });
  }
  User = require('../models/User');
  Assessment = require('../models/Assessment');
  MoodLog = require('../models/MoodLog');
  JournalEntry = require('../models/JournalEntry');
  Booking = require('../models/Booking');
  Doctor = require('../models/Doctor');
});

afterAll(async () => {
  await mongoose.disconnect();
});

// ─── Data Integrity ───────────────────────────────────────────────────────────
describe('Data Integrity', () => {
  let testUserId;

  beforeAll(async () => {
    const user = await User.create({
      displayName: `db_test_${Date.now()}`,
      password: 'TestPass123!',
      avatar: '🧪',
      ageGroup: '18-24',
      gender: 'prefer_not_to_say',
    });
    testUserId = user._id;
  });

  afterAll(async () => {
    await User.findByIdAndDelete(testUserId);
    await Assessment.deleteMany({ userId: testUserId });
    await MoodLog.deleteMany({ userId: testUserId });
    await JournalEntry.deleteMany({ userId: testUserId });
  });

  test('assessment saved with correct userId reference', async () => {
    const assessment = await Assessment.create({
      userId: testUserId,
      type: 'PHQ9',
      answers: [0, 1, 2, 1, 0, 1, 2, 1, 0],
      score: 9,
      severity: 'mild',
    });
    expect(assessment.userId.toString()).toBe(testUserId.toString());
    expect(assessment.type).toBe('PHQ9');
    expect(assessment.score).toBe(9);
  });

  test('mood log linked to correct user', async () => {
    const log = await MoodLog.create({
      userId: testUserId,
      mood: 'okay',
      score: 6,
      sleepHours: 7,
      energyLevel: 6,
    });
    expect(log.userId.toString()).toBe(testUserId.toString());
  });

  test('journal entry linked to correct user', async () => {
    const entry = await JournalEntry.create({
      userId: testUserId,
      title: 'Test Entry',
      content: 'Test content for database testing',
      mood: 'good',
      isPrivate: true,
    });
    expect(entry.userId.toString()).toBe(testUserId.toString());
  });

  test('user has required fields', async () => {
    const user = await User.findById(testUserId);
    expect(user).toBeTruthy();
    expect(user.displayName).toBeTruthy();
    expect(user.password).toBeTruthy();
    expect(user.wellnessScore).toBeDefined();
    expect(user.currentRiskLevel).toBeDefined();
  });

  test('password is hashed (bcrypt)', async () => {
    const user = await User.findById(testUserId);
    expect(user.password).toMatch(/^\$2[aby]\$/);
    expect(user.password).not.toMatch(/^TestPass/);
  });
});

// ─── Index Performance ────────────────────────────────────────────────────────
describe('Index Performance', () => {
  test('User model has displayName index', async () => {
    const indexes = await User.collection.indexes();
    const hasIndex = indexes.some(idx => idx.key && idx.key.displayName !== undefined);
    expect(hasIndex).toBe(true);
  });

  test('Assessment model has userId index', async () => {
    const indexes = await Assessment.collection.indexes();
    const hasIndex = indexes.some(idx => idx.key && idx.key.userId !== undefined);
    expect(hasIndex).toBe(true);
  });

  test('MoodLog model has userId index', async () => {
    const indexes = await MoodLog.collection.indexes();
    const hasIndex = indexes.some(idx => idx.key && idx.key.userId !== undefined);
    expect(hasIndex).toBe(true);
  });

  test('Booking model has status+date compound index', async () => {
    const indexes = await Booking.collection.indexes();
    const hasIndex = indexes.some(idx => idx.key && idx.key.status !== undefined && idx.key.date !== undefined);
    expect(hasIndex).toBe(true);
  });
});

// ─── Orphan Record Prevention ─────────────────────────────────────────────────
describe('Orphan Record Prevention', () => {
  test('assessments can be queried by userId', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const assessments = await Assessment.find({ userId: fakeId });
    expect(Array.isArray(assessments)).toBe(true);
    expect(assessments.length).toBe(0);
  });

  test('mood logs can be queried by userId', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const logs = await MoodLog.find({ userId: fakeId });
    expect(Array.isArray(logs)).toBe(true);
  });
});

// ─── Doctor Verification State ────────────────────────────────────────────────
describe('Doctor Verification State', () => {
  test('only verified doctors returned in public listing', async () => {
    const doctors = await Doctor.find({ isVerified: true }).limit(10);
    doctors.forEach(doc => {
      expect(doc.isVerified).toBe(true);
    });
  });
});

// ─── Model Validation ─────────────────────────────────────────────────────────
describe('Model Validation', () => {
  test('User requires displayName', async () => {
    let threw = false;
    try {
      await User.create({ password: 'test123' });
    } catch (err) {
      threw = true;
      expect(err.name).toBe('ValidationError');
    }
    expect(threw).toBe(true);
  });

  test('Assessment requires userId and type', async () => {
    let threw = false;
    try {
      await Assessment.create({ answers: [1, 2, 3], score: 6 });
    } catch (err) {
      threw = true;
      expect(err.name).toBe('ValidationError');
    }
    expect(threw).toBe(true);
  });
});
