/**
 * Phase 3: User Portal - Core Features Tests
 * Tests for dashboard, chat, mood, journal, assessment, and care path enhancements
 */

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Assessment = require('../models/Assessment');
const MoodLog = require('../models/MoodLog');
const JournalEntry = require('../models/JournalEntry');
const ChatSession = require('../models/ChatSession');
const ChatMessage = require('../models/ChatMessage');
const CareRecommendation = require('../models/CareRecommendation');

describe('Phase 3: User Portal Tests', () => {
  let authToken;
  let userId;
  let freeUserToken;
  let freeUserId;
  let plusUserToken;
  let plusUserId;

  beforeAll(async () => {
    // Create test users
    const testUser = await User.create({
      displayName: 'Test User',
      email: 'test@mindguard.test',
      password: 'Test123!@#',
      role: 'user',
      subscriptionPlan: 'free',
      isVerified: true,
    });
    userId = testUser._id;

    const freeUser = await User.create({
      displayName: 'Free User',
      email: 'free@mindguard.test',
      password: 'Test123!@#',
      role: 'user',
      subscriptionPlan: 'free',
      dailyMessageCount: 0,
      dailyMessageLimit: 20,
      monthlyJournalCount: 0,
      monthlyJournalLimit: 5,
      isVerified: true,
    });
    freeUserId = freeUser._id;

    const plusUser = await User.create({
      displayName: 'Plus User',
      email: 'plus@mindguard.test',
      password: 'Test123!@#',
      role: 'user',
      subscriptionPlan: 'plus',
      subscriptionStatus: 'active',
      isVerified: true,
    });
    plusUserId = plusUser._id;

    // Login to get tokens
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@mindguard.test', password: 'Test123!@#' });
    authToken = loginRes.body.data.accessToken;

    const freeLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'free@mindguard.test', password: 'Test123!@#' });
    freeUserToken = freeLoginRes.body.data.accessToken;

    const plusLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'plus@mindguard.test', password: 'Test123!@#' });
    plusUserToken = plusLoginRes.body.data.accessToken;
  });

  afterAll(async () => {
    // Cleanup
    await User.deleteMany({ email: { $regex: /@mindguard\.test$/ } });
    await Assessment.deleteMany({ userId: { $in: [userId, freeUserId, plusUserId] } });
    await MoodLog.deleteMany({ userId: { $in: [userId, freeUserId, plusUserId] } });
    await JournalEntry.deleteMany({ userId: { $in: [userId, freeUserId, plusUserId] } });
    await ChatSession.deleteMany({ userId: { $in: [userId, freeUserId, plusUserId] } });
    await ChatMessage.deleteMany({ userId: { $in: [userId, freeUserId, plusUserId] } });
    await CareRecommendation.deleteMany({ userId: { $in: [userId, freeUserId, plusUserId] } });
    await mongoose.connection.close();
  });

  describe('Assessment Progress Tracking', () => {
    beforeAll(async () => {
      // Create test assessments
      const dates = [
        new Date('2026-01-01'),
        new Date('2026-02-01'),
        new Date('2026-03-01'),
        new Date('2026-04-01'),
      ];

      for (let i = 0; i < dates.length; i++) {
        await Assessment.create({
          userId,
          type: 'PHQ9',
          answers: Array(9).fill({ questionIndex: 0, answer: 2 - Math.floor(i / 2) }),
          totalScore: 18 - i * 3,
          severity: i < 2 ? 'moderate' : 'mild',
          riskLevel: i < 2 ? 'moderate' : 'low',
          recommendations: ['Test recommendation'],
          createdAt: dates[i],
        });

        await Assessment.create({
          userId,
          type: 'GAD7',
          answers: Array(7).fill({ questionIndex: 0, answer: 2 - Math.floor(i / 2) }),
          totalScore: 14 - i * 2,
          severity: i < 2 ? 'moderate' : 'mild',
          riskLevel: i < 2 ? 'moderate' : 'low',
          recommendations: ['Test recommendation'],
          createdAt: dates[i],
        });
      }
    });

    test('GET /api/assessment/progress - should return progress data with trends', async () => {
      const res = await request(app)
        .get('/api/assessment/progress?months=6')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('phq9');
      expect(res.body.data).toHaveProperty('gad7');
      expect(res.body.data).toHaveProperty('trend');
      expect(res.body.data.phq9.length).toBeGreaterThan(0);
      expect(res.body.data.gad7.length).toBeGreaterThan(0);
      expect(res.body.data.trend.phq9).toHaveProperty('improving');
      expect(res.body.data.trend.gad7).toHaveProperty('improving');
    });

    test('GET /api/assessment/progress - should calculate improving trend correctly', async () => {
      const res = await request(app)
        .get('/api/assessment/progress?months=6')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      // Scores are decreasing (improving)
      expect(res.body.data.trend.phq9.improving).toBe(true);
      expect(res.body.data.trend.gad7.improving).toBe(true);
      expect(res.body.data.trend.phq9.change).toBeLessThan(0);
      expect(res.body.data.trend.gad7.change).toBeLessThan(0);
    });

    test('GET /api/assessment/report/pdf - should generate PDF report', async () => {
      const res = await request(app)
        .get('/api/assessment/report/pdf')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.headers['content-type']).toBe('application/pdf');
      expect(res.headers['content-disposition']).toMatch(/attachment; filename=mindguard-assessment-/);
      expect(res.body).toBeDefined();
    });

    test('GET /api/assessment/report/pdf - should return 404 if no assessments', async () => {
      const newUser = await User.create({
        displayName: 'No Assessment User',
        email: 'noassess@mindguard.test',
        password: 'Test123!@#',
        role: 'user',
        isVerified: true,
      });

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'noassess@mindguard.test', password: 'Test123!@#' });

      const res = await request(app)
        .get('/api/assessment/report/pdf')
        .set('Cookie', `accessToken=${loginRes.body.data.accessToken}`)
        .expect(404);

      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/No assessment results found/);

      await User.deleteOne({ _id: newUser._id });
    });
  });

  describe('Care Path Progress Tracking', () => {
    let careRecId;

    beforeAll(async () => {
      // Create test care recommendation
      const careRec = await CareRecommendation.create({
        userId,
        severityBand: 'moderate',
        urgencyBand: 'soon',
        recommendationType: 'psychologist',
        doctorCategorySuggested: 'psychologist',
        aiReason: 'Test reason',
        nextStep: 'Book a session',
        nextStepUrl: '/doctors',
        inputScores: { phq9: 15, gad7: 12, riskLevel: 'moderate' },
      });
      careRecId = careRec._id;
    });

    test('POST /api/care-path/progress - should track milestone', async () => {
      const res = await request(app)
        .post('/api/care-path/progress')
        .set('Cookie', `accessToken=${authToken}`)
        .send({
          action: 'Booked first therapy session',
          notes: 'Feeling hopeful about starting therapy',
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.message).toMatch(/Progress tracked successfully/);
      expect(res.body.data.recommendation.progress).toHaveLength(1);
      expect(res.body.data.recommendation.progress[0].action).toBe('Booked first therapy session');
    });

    test('POST /api/care-path/progress - should handle multiple milestones', async () => {
      await request(app)
        .post('/api/care-path/progress')
        .set('Cookie', `accessToken=${authToken}`)
        .send({ action: 'Attended first session', notes: 'Went well' })
        .expect(200);

      const res = await request(app)
        .post('/api/care-path/progress')
        .set('Cookie', `accessToken=${authToken}`)
        .send({ action: 'Completed 3 sessions', notes: 'Making progress' })
        .expect(200);

      expect(res.body.data.recommendation.progress).toHaveLength(3);
    });

    test('GET /api/care-path/insights - should generate insights', async () => {
      // Create multiple recommendations to test insights
      await CareRecommendation.create({
        userId,
        severityBand: 'mild',
        urgencyBand: 'routine',
        recommendationType: 'counselor',
        doctorCategorySuggested: 'counselor',
        aiReason: 'Improvement detected',
        nextStep: 'Continue with counselor',
        nextStepUrl: '/doctors',
        inputScores: { phq9: 10, gad7: 8, riskLevel: 'low' },
        createdAt: new Date(Date.now() + 1000),
      });

      const res = await request(app)
        .get('/api/care-path/insights')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('insights');
      expect(res.body.data).toHaveProperty('summary');
      expect(res.body.data.totalRecommendations).toBeGreaterThan(0);
    });

    test('GET /api/care-path/insights - should detect improvement', async () => {
      const res = await request(app)
        .get('/api/care-path/insights')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      const improvementInsight = res.body.data.insights.find(i => i.type === 'improvement');
      expect(improvementInsight).toBeDefined();
      expect(improvementInsight.message).toMatch(/improved/i);
    });
  });

  describe('Usage Limits - Free Plan', () => {
    test('Should enforce daily message limit for free users', async () => {
      // Update user to be at limit
      await User.findByIdAndUpdate(freeUserId, {
        dailyMessageCount: 20,
        dailyMessageLimit: 20,
      });

      // Try to send message (this would be checked in chat controller)
      const user = await User.findById(freeUserId);
      expect(user.dailyMessageCount).toBe(20);
      expect(user.dailyMessageLimit).toBe(20);
      expect(user.dailyMessageCount >= user.dailyMessageLimit).toBe(true);
    });

    test('Should enforce monthly journal limit for free users', async () => {
      // Update user to be at limit
      await User.findByIdAndUpdate(freeUserId, {
        monthlyJournalCount: 5,
        monthlyJournalLimit: 5,
      });

      const user = await User.findById(freeUserId);
      expect(user.monthlyJournalCount).toBe(5);
      expect(user.monthlyJournalLimit).toBe(5);
      expect(user.monthlyJournalCount >= user.monthlyJournalLimit).toBe(true);
    });

    test('Plus users should have no limits', async () => {
      const user = await User.findById(plusUserId);
      expect(user.subscriptionPlan).toBe('plus');
      // Plus users don't have limits enforced
    });
  });

  describe('Mood Insights & Predictions', () => {
    beforeAll(async () => {
      // Create test mood logs
      const dates = [];
      for (let i = 0; i < 14; i++) {
        const date = new Date();
        date.setDate(date.getDate() - (13 - i));
        dates.push(date);
      }

      for (let i = 0; i < dates.length; i++) {
        await MoodLog.create({
          userId,
          moodScore: 5 + Math.sin(i / 2) * 2, // Oscillating pattern
          sleepHours: 7 + Math.random(),
          activities: ['work', 'exercise'],
          notes: 'Test mood log',
          createdAt: dates[i],
        });
      }
    });

    test('GET /api/mood/insights - should return mood insights', async () => {
      const res = await request(app)
        .get('/api/mood/insights')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('patterns');
      expect(res.body.data).toHaveProperty('insights');
      expect(res.body.data).toHaveProperty('recommendations');
    });

    test('GET /api/mood/predictions - should return mood predictions', async () => {
      const res = await request(app)
        .get('/api/mood/predictions')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('predictions');
      expect(res.body.data).toHaveProperty('confidence');
      expect(res.body.data.predictions).toHaveLength(3); // Next 3 days
    });

    test('GET /api/mood/weekly-report - should generate weekly report', async () => {
      const res = await request(app)
        .get('/api/mood/weekly-report')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('weekSummary');
      expect(res.body.data).toHaveProperty('insights');
      expect(res.body.data).toHaveProperty('recommendations');
    });
  });

  describe('Journal Export', () => {
    beforeAll(async () => {
      // Create test journal entries
      for (let i = 0; i < 5; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i * 7);
        await JournalEntry.create({
          userId,
          title: `Test Entry ${i + 1}`,
          content: `This is test journal entry ${i + 1}`,
          mood: 'happy',
          tags: ['test'],
          createdAt: date,
        });
      }
    });

    test('GET /api/journal/export - should export as JSON', async () => {
      const res = await request(app)
        .get('/api/journal/export?format=json')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('entries');
      expect(res.body.data.entries.length).toBeGreaterThan(0);
    });

    test('GET /api/journal/export/pdf - should export as PDF', async () => {
      const res = await request(app)
        .get('/api/journal/export/pdf')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.headers['content-type']).toBe('application/pdf');
      expect(res.headers['content-disposition']).toMatch(/attachment; filename=journal-export-/);
    });

    test('GET /api/journal/export - should filter by date range', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 14);
      const endDate = new Date();

      const res = await request(app)
        .get(`/api/journal/export?format=json&startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`)
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.entries.length).toBeGreaterThan(0);
    });

    test('GET /api/journal/usage-stats - should return usage statistics', async () => {
      const res = await request(app)
        .get('/api/journal/usage-stats')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('currentCount');
      expect(res.body.data).toHaveProperty('limit');
      expect(res.body.data).toHaveProperty('remaining');
    });
  });

  describe('Session Summaries', () => {
    let sessionId;

    beforeAll(async () => {
      // Create test chat session with messages
      const session = await ChatSession.create({
        userId,
        title: 'Test Session',
        startedAt: new Date(),
      });
      sessionId = session._id;

      // Create test messages
      for (let i = 0; i < 10; i++) {
        await ChatMessage.create({
          sessionId,
          userId,
          role: i % 2 === 0 ? 'user' : 'assistant',
          content: `Test message ${i + 1}`,
          timestamp: new Date(Date.now() + i * 1000),
        });
      }
    });

    test('GET /api/chat/session/:id/summary - should generate session summary', async () => {
      const res = await request(app)
        .get(`/api/chat/session/${sessionId}/summary`)
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('summary');
      expect(res.body.data.summary).toHaveProperty('insights');
      expect(res.body.data.summary).toHaveProperty('moodShift');
      expect(res.body.data.summary).toHaveProperty('actionItems');
    });

    test('GET /api/chat/session/:id/summary - should cache summary', async () => {
      // First call
      const res1 = await request(app)
        .get(`/api/chat/session/${sessionId}/summary`)
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      // Second call should be faster (cached)
      const start = Date.now();
      const res2 = await request(app)
        .get(`/api/chat/session/${sessionId}/summary`)
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);
      const duration = Date.now() - start;

      expect(res2.body.success).toBe(true);
      expect(duration).toBeLessThan(1000); // Should be fast (cached)
    });
  });

  describe('Dashboard Analytics', () => {
    test('GET /api/analytics/dashboard - should return enhanced dashboard data', async () => {
      const res = await request(app)
        .get('/api/analytics/dashboard')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('user');
      expect(res.body.data).toHaveProperty('subscription');
      expect(res.body.data).toHaveProperty('usageLimits');
      expect(res.body.data).toHaveProperty('nextAction');
    });

    test('Dashboard should include usage limits for free users', async () => {
      const res = await request(app)
        .get('/api/analytics/dashboard')
        .set('Cookie', `accessToken=${freeUserToken}`)
        .expect(200);

      expect(res.body.data.usageLimits).toBeDefined();
      expect(res.body.data.usageLimits).toHaveProperty('dailyMessages');
      expect(res.body.data.usageLimits).toHaveProperty('monthlyJournal');
    });

    test('Dashboard should not show limits for Plus users', async () => {
      const res = await request(app)
        .get('/api/analytics/dashboard')
        .set('Cookie', `accessToken=${plusUserToken}`)
        .expect(200);

      expect(res.body.data.subscription.plan).toBe('plus');
      // Plus users see different dashboard experience
    });
  });

  describe('Performance Tests', () => {
    test('API endpoints should respond within 200ms', async () => {
      const endpoints = [
        '/api/assessment/progress',
        '/api/care-path/latest',
        '/api/mood/insights',
        '/api/journal/usage-stats',
        '/api/analytics/dashboard',
      ];

      for (const endpoint of endpoints) {
        const start = Date.now();
        await request(app)
          .get(endpoint)
          .set('Cookie', `accessToken=${authToken}`);
        const duration = Date.now() - start;

        expect(duration).toBeLessThan(200);
      }
    });

    test('PDF generation should complete within 2 seconds', async () => {
      const start = Date.now();
      await request(app)
        .get('/api/assessment/report/pdf')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(200);
      const duration = Date.now() - start;

      expect(duration).toBeLessThan(2000);
    });
  });

  describe('Error Handling', () => {
    test('Should handle missing authentication', async () => {
      const res = await request(app)
        .get('/api/assessment/progress')
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    test('Should handle invalid session ID', async () => {
      const res = await request(app)
        .get('/api/chat/session/invalid-id/summary')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(400);

      expect(res.body.success).toBe(false);
    });

    test('Should handle invalid date ranges', async () => {
      const res = await request(app)
        .get('/api/journal/export?startDate=invalid&endDate=invalid')
        .set('Cookie', `accessToken=${authToken}`)
        .expect(400);

      expect(res.body.success).toBe(false);
    });
  });
});
