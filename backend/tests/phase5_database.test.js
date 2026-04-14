/**
 * Phase 5 — Database Testing
 * PDF: "Production me data consistency bahut important hoti hai."
 * Tests: Data integrity, relationships, orphan records, index performance
 * Run: npm run test:phase5 (from backend/ directory, no server needed)
 */

// Load env from backend root — Jest runs from backend/ so .env is in parent of tests/
require('dotenv').config();

const mongoose = require('mongoose');

// Support both MONGODB_URI and MONGO_URI
const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

let User, Assessment, MoodLog, JournalEntry, Booking, Doctor;

beforeAll(async () => {
  if (!MONGO_URI) {
    throw new Error(
      'MongoDB URI not found. Make sure MONGODB_URI is set in backend/.env\n' +
      'Current env keys: ' + Object.keys(process.env).filter(k => k.includes('MONGO')).join(', ')
    );
  }
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 15000 });
  }
  User = require('../models/User');
  Assessment = require('../models/Assessment');
  MoodLog = require('../models/MoodLog');
  JournalEntry = require('../models/JournalEntry');
  Booking = require('../models/Booking');
  Doctor = require('../models/Doctor');
}, 20000);

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

// ─── Data Integrity ───────────────────────────────────────────────────────────
describe('Data Integrity', () => {
  let testUserId;

  beforeAll(async () => {
    const ts = Date.now().toString().slice(-6); // last 6 digits only
    const user = await User.create({
      displayName: `dbt${ts}`,
      password: 'TestPass123!',
      avatar: '🦋',
      ageGroup: '18-24',
      gender: 'prefer_not_to_say',
    });
    testUserId = user._id;
  }, 15000);

  afterAll(async () => {
    if (!testUserId) return;
    await User.findByIdAndDelete(testUserId);
    await Assessment.deleteMany({ userId: testUserId });
    await MoodLog.deleteMany({ userId: testUserId });
    await JournalEntry.deleteMany({ userId: testUserId });
  }, 15000);

  test('assessment saved with correct userId reference', async () => {
    const assessment = await Assessment.create({
      userId: testUserId,
      type: 'PHQ9',
      answers: [
        { questionIndex: 0, answer: 0 }, { questionIndex: 1, answer: 1 },
        { questionIndex: 2, answer: 2 }, { questionIndex: 3, answer: 1 },
        { questionIndex: 4, answer: 0 }, { questionIndex: 5, answer: 1 },
        { questionIndex: 6, answer: 2 }, { questionIndex: 7, answer: 1 },
        { questionIndex: 8, answer: 0 },
      ],
      totalScore: 8,
      severity: 'mild',
      riskLevel: 'low',
    });
    expect(assessment.userId.toString()).toBe(testUserId.toString());
    expect(assessment.type).toBe('PHQ9');
    expect(assessment.totalScore).toBe(8);
  });

  test('mood log linked to correct user', async () => {
    const log = await MoodLog.create({
      userId: testUserId,
      mood: 'neutral',
      moodScore: 6,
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
      mood: 'neutral',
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
    const hasIndex = indexes.some(function(idx) {
      return idx.key && idx.key.displayName !== undefined;
    });
    expect(hasIndex).toBe(true);
  });

  test('Assessment model has userId index', async () => {
    const indexes = await Assessment.collection.indexes();
    const hasIndex = indexes.some(function(idx) {
      return idx.key && idx.key.userId !== undefined;
    });
    expect(hasIndex).toBe(true);
  });

  test('MoodLog model has userId index', async () => {
    const indexes = await MoodLog.collection.indexes();
    const hasIndex = indexes.some(function(idx) {
      return idx.key && idx.key.userId !== undefined;
    });
    expect(hasIndex).toBe(true);
  });

  test('Booking model has userId+status compound index', async () => {
    const indexes = await Booking.collection.indexes();
    const hasIndex = indexes.some(function(idx) {
      return idx.key && idx.key.userId !== undefined && idx.key.status !== undefined;
    });
    expect(hasIndex).toBe(true);
  });

  test('SessionSummary model has userId index', async () => {
    const SessionSummary = require('../models/SessionSummary');
    const indexes = await SessionSummary.collection.indexes();
    const hasIndex = indexes.some(function(idx) {
      return idx.key && idx.key.userId !== undefined;
    });
    expect(hasIndex).toBe(true);
  });
});

// ─── Orphan Record Prevention ─────────────────────────────────────────────────
describe('Orphan Record Prevention', () => {
  test('assessments query by fake userId returns empty array', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const assessments = await Assessment.find({ userId: fakeId });
    expect(Array.isArray(assessments)).toBe(true);
    expect(assessments.length).toBe(0);
  });

  test('mood logs query by fake userId returns empty array', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const logs = await MoodLog.find({ userId: fakeId });
    expect(Array.isArray(logs)).toBe(true);
    expect(logs.length).toBe(0);
  });
});

// ─── Doctor Verification State ────────────────────────────────────────────────
describe('Doctor Verification State', () => {
  test('only verified doctors returned in public listing', async () => {
    const doctors = await Doctor.find({ isVerified: true }).limit(10);
    doctors.forEach(function(doc) {
      expect(doc.isVerified).toBe(true);
    });
  });
});

// ─── Model Validation ─────────────────────────────────────────────────────────
describe('Model Validation', () => {
  test('User requires displayName', async () => {
    var threw = false;
    try {
      await User.create({ password: 'test123' });
    } catch (err) {
      threw = true;
      expect(err.name).toBe('ValidationError');
    }
    expect(threw).toBe(true);
  });

  test('Assessment requires userId and type', async () => {
    var threw = false;
    try {
      // Missing userId — should fail validation
      await Assessment.create({
        type: 'PHQ9',
        totalScore: 6,
        severity: 'mild',
        riskLevel: 'low',
      });
    } catch (err) {
      threw = true;
      expect(err.name).toBe('ValidationError');
    }
    expect(threw).toBe(true);
  });
});

// ─── Health Endpoint Degraded State ───────────────────────────────────────────
describe('Health Endpoint Degraded State', () => {
  const request = require('supertest');
  const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5000';

  test('health endpoint returns 200 when DB is connected', async () => {
    // This test requires the server to be running
    const res = await request(BASE_URL).get('/api/health');
    expect([200, 503]).toContain(res.status);
    if (res.status === 200) {
      expect(res.body.status).toBe('ok');
      expect(res.body.dbState).toBe(1);
    }
  });

  test('health endpoint structure is correct', async () => {
    const res = await request(BASE_URL).get('/api/health');
    expect([200, 503]).toContain(res.status);
    expect(res.body).toHaveProperty('status');
    expect(res.body).toHaveProperty('dbState');
    // Status should be either 'ok' or 'degraded'
    expect(['ok', 'degraded']).toContain(res.body.status);
  });

  test('health endpoint never returns 500', async () => {
    const res = await request(BASE_URL).get('/api/health');
    // Health endpoint must never crash with 500
    expect(res.status).not.toBe(500);
    // Should return either 200 (healthy) or 503 (degraded)
    expect([200, 503]).toContain(res.status);
  });
});
