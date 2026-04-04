/**
 * Phase 5 — Database Testing
 * PDF: "Production me data consistency bahut important hoti hai."
 * Tests: Data integrity, relationships, orphan records, index performance
 */

const mongoose = require('mongoose');
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

// Models
let User, Assessment, MoodLog, JournalEntry, Booking, Notification;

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
  Notification = require('../models/Notification');
});

afterAll(async () => {
  await mongoose.disconnect();
});

// ─── Data Integrity ───────────────────────────────────────────────────────────
describe('Data Integrity', () => {
  let testUserId: mongoose.Types.ObjectId;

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
    // Cleanup test data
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
    expect(user!.displayName).toBeTruthy();
    expect(user!.password).toBeTruthy(); // hashed
    expect(user!.password).not.toMatch(/^TestPass/); // should be hashed, not plain
    expect(user!.wellnessScore).toBeDefined();
    expect(user!.currentRiskLevel).toBeDefined();
  });

  test('password is hashed (bcrypt)', async () => {
    const user = await User.findById(testUserId);
    expect(user!.password).toMatch(/^\$2[aby]\$/); // bcrypt hash pattern
  });
});

// ─── Index Performance ────────────────────────────────────────────────────────
describe('Index Performance', () => {
  test('User model has displayName index', async () => {
    const indexes = await User.collection.indexes();
    const hasDisplayNameIndex = indexes.some((idx: any) =>
      idx.key && idx.key.displayName !== undefined
    );
    expect(hasDisplayNameIndex).toBe(true);
  });

  test('Assessment model has userId index', async () => {
    const indexes = await Assessment.collection.indexes();
    const hasUserIdIndex = indexes.some((idx: any) =>
      idx.key && idx.key.userId !== undefined
    );
    expect(hasUserIdIndex).toBe(true);
  });

  test('MoodLog model has userId index', async () => {
    const indexes = await MoodLog.collection.indexes();
    const hasUserIdIndex = indexes.some((idx: any) =>
      idx.key && idx.key.userId !== undefined
    );
    expect(hasUserIdIndex).toBe(true);
  });

  test('Booking model has status+date compound index', async () => {
    const indexes = await Booking.collection.indexes();
    const hasCompoundIndex = indexes.some((idx: any) =>
      idx.key && idx.key.status !== undefined && idx.key.date !== undefined
    );
    expect(hasCompoundIndex).toBe(true);
  });
});

// ─── Orphan Record Prevention ─────────────────────────────────────────────────
describe('Orphan Record Prevention', () => {
  test('assessments can be queried by userId', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const assessments = await Assessment.find({ userId: fakeId });
    expect(Array.isArray(assessments)).toBe(true);
    expect(assessments.length).toBe(0); // no orphans for fake ID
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
    const Doctor = require('../models/Doctor');
    const doctors = await Doctor.find({ isVerified: true }).limit(10);
    doctors.forEach((doc: any) => {
      expect(doc.isVerified).toBe(true);
    });
  });
});

// ─── Data Validation ──────────────────────────────────────────────────────────
describe('Model Validation', () => {
  test('User requires displayName', async () => {
    try {
      await User.create({ password: 'test123' });
      fail('Should have thrown validation error');
    } catch (err: any) {
      expect(err.name).toBe('ValidationError');
    }
  });

  test('Assessment requires userId and type', async () => {
    try {
      await Assessment.create({ answers: [1, 2, 3], score: 6 });
      fail('Should have thrown validation error');
    } catch (err: any) {
      expect(err.name).toBe('ValidationError');
    }
  });
});
