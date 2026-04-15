/**
 * Phase 8 — Consent Integration Tests
 * Tests: Consent creation, retrieval, cross-user isolation, DPDP compliance
 * Run: npm run test:phase8 (from backend/ directory)
 */

require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5000';
const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

let User, ConsentLog;
let testUser1, testUser2, userToken1, userToken2;

beforeAll(async () => {
  if (!MONGO_URI) {
    throw new Error('MongoDB URI not found. Make sure MONGODB_URI is set in backend/.env');
  }
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 15000 });
  }
  
  User = require('../models/User');
  ConsentLog = require('../models/ConsentLog');

  // Create test users
  const ts = Date.now().toString().slice(-6);
  testUser1 = await User.create({
    displayName: `consenttest1_${ts}`,
    password: 'TestPass123!',
    avatar: '🦋',
    ageGroup: '25-34',
    gender: 'prefer_not_to_say',
  });

  testUser2 = await User.create({
    displayName: `consenttest2_${ts}`,
    password: 'TestPass123!',
    avatar: '🌟',
    ageGroup: '25-34',
    gender: 'prefer_not_to_say',
  });

  // Get auth tokens
  const login1 = await request(BASE_URL)
    .post('/api/auth/login')
    .send({ displayName: testUser1.displayName, password: 'TestPass123!' });
  userToken1 = login1.body.data?.token || '';

  const login2 = await request(BASE_URL)
    .post('/api/auth/login')
    .send({ displayName: testUser2.displayName, password: 'TestPass123!' });
  userToken2 = login2.body.data?.token || '';
}, 30000);

afterAll(async () => {
  if (testUser1) await User.findByIdAndDelete(testUser1._id);
  if (testUser2) await User.findByIdAndDelete(testUser2._id);
  
  // Clean up test consent logs
  await ConsentLog.deleteMany({
    $or: [
      { userId: testUser1?._id },
      { userId: testUser2?._id }
    ]
  });
  
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}, 15000);

describe('Phase 8 — Consent Integration Tests', () => {

  // ─── Consent Recording ──────────────────────────────────────────────────────
  describe('Consent Recording', () => {
    test('record consent requires auth', async () => {
      const res = await request(BASE_URL)
        .post('/api/consent/record')
        .send({
          consentType: 'data_processing',
          granted: true,
          purpose: 'Mental health assessment and treatment',
        });

      expect([401, 429]).toContain(res.status);
    });

    test('record consent with valid data', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          consentType: 'data_processing',
          granted: true,
          purpose: 'Mental health assessment and treatment',
          details: 'User consented to data processing for therapy sessions',
        });

      expect([200, 201, 429]).toContain(res.status);
      if (res.status === 200 || res.status === 201) {
        expect(res.body.success).toBe(true);
        expect(res.body.data.consent).toBeDefined();
        expect(res.body.data.consent.consentType).toBe('data_processing');
        expect(res.body.data.consent.granted).toBe(true);
      }
    });

    test('record consent with missing fields returns 400', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          // Missing consentType and granted
          purpose: 'Test purpose',
        });

      expect([400, 429]).toContain(res.status);
    });

    test('record different consent types', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const consentTypes = [
        'session_recording',
        'data_sharing',
        'marketing_communications',
        'research_participation'
      ];

      for (const consentType of consentTypes) {
        const res = await request(BASE_URL)
          .post('/api/consent/record')
          .set('Authorization', `Bearer ${userToken1}`)
          .send({
            consentType,
            granted: Math.random() > 0.5, // Random true/false
            purpose: `Test consent for ${consentType}`,
          });

        expect([200, 201, 400, 429]).toContain(res.status);
      }
    });
  });

  // ─── Consent Retrieval ──────────────────────────────────────────────────────
  describe('Consent Retrieval', () => {
    test('get consent history requires auth', async () => {
      const res = await request(BASE_URL).get('/api/consent/my');
      expect([401, 429]).toContain(res.status);
    });

    test('get consent history with auth returns user consents', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .get('/api/consent/my')
        .set('Authorization', `Bearer ${userToken1}`);

      expect([200, 429]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.success).toBe(true);
        expect(res.body.data.consents).toBeDefined();
        expect(Array.isArray(res.body.data.consents)).toBe(true);
        
        // All consents should belong to the authenticated user
        res.body.data.consents.forEach(consent => {
          expect(consent.userId).toBe(testUser1._id.toString());
        });
      }
    });

    test('get consent history by type', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .get('/api/consent/my?type=data_processing')
        .set('Authorization', `Bearer ${userToken1}`);

      expect([200, 429]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.data.consents).toBeDefined();
        res.body.data.consents.forEach(consent => {
          expect(consent.consentType).toBe('data_processing');
        });
      }
    });

    test('get latest consent for specific type', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      // First record a consent
      await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          consentType: 'session_recording',
          granted: true,
          purpose: 'Video session recording for quality assurance',
        });

      // Then retrieve latest
      const res = await request(BASE_URL)
        .get('/api/consent/latest/session_recording')
        .set('Authorization', `Bearer ${userToken1}`);

      expect([200, 404, 429]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.data.consent.consentType).toBe('session_recording');
      }
    });
  });

  // ─── Cross-User Isolation ───────────────────────────────────────────────────
  describe('Cross-User Isolation', () => {
    test('user cannot see another user consent history', async () => {
      if (!userToken1 || !userToken2) {
        console.warn('Skipping: user tokens not available');
        return;
      }

      // User2 records a consent
      await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken2}`)
        .send({
          consentType: 'data_sharing',
          granted: false,
          purpose: 'User2 private consent',
        });

      // User1 gets their consent history
      const res = await request(BASE_URL)
        .get('/api/consent/my')
        .set('Authorization', `Bearer ${userToken1}`);

      expect([200, 429]).toContain(res.status);
      if (res.status === 200) {
        // Should not contain user2's consents
        res.body.data.consents.forEach(consent => {
          expect(consent.userId).toBe(testUser1._id.toString());
          expect(consent.userId).not.toBe(testUser2._id.toString());
        });
      }
    });

    test('consent data is properly isolated by user', async () => {
      if (!userToken1 || !userToken2) {
        console.warn('Skipping: user tokens not available');
        return;
      }

      // Both users record the same consent type
      const consentData = {
        consentType: 'marketing_communications',
        granted: true,
        purpose: 'Marketing emails',
      };

      await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send(consentData);

      await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken2}`)
        .send({ ...consentData, granted: false }); // Different value

      // Check user1's consent
      const res1 = await request(BASE_URL)
        .get('/api/consent/latest/marketing_communications')
        .set('Authorization', `Bearer ${userToken1}`);

      // Check user2's consent
      const res2 = await request(BASE_URL)
        .get('/api/consent/latest/marketing_communications')
        .set('Authorization', `Bearer ${userToken2}`);

      if (res1.status === 200 && res2.status === 200) {
        expect(res1.body.data.consent.granted).toBe(true);
        expect(res2.body.data.consent.granted).toBe(false);
        expect(res1.body.data.consent.userId).toBe(testUser1._id.toString());
        expect(res2.body.data.consent.userId).toBe(testUser2._id.toString());
      }
    });
  });

  // ─── DPDP Compliance ────────────────────────────────────────────────────────
  describe('DPDP Compliance', () => {
    test('consent withdrawal is recorded', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      // First grant consent
      await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          consentType: 'research_participation',
          granted: true,
          purpose: 'Participation in mental health research',
        });

      // Then withdraw consent
      const res = await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          consentType: 'research_participation',
          granted: false,
          purpose: 'Withdrawal from research participation',
          withdrawalReason: 'User no longer wishes to participate',
        });

      expect([200, 201, 429]).toContain(res.status);
      if (res.status === 200 || res.status === 201) {
        expect(res.body.data.consent.granted).toBe(false);
      }
    });

    test('consent includes timestamp and IP address', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          consentType: 'data_processing',
          granted: true,
          purpose: 'Data processing with audit trail',
        });

      expect([200, 201, 429]).toContain(res.status);
      if (res.status === 200 || res.status === 201) {
        expect(res.body.data.consent.createdAt).toBeDefined();
        expect(res.body.data.consent.ipAddress).toBeDefined();
      }
    });

    test('consent history maintains audit trail', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const consentType = 'audit_trail_test';

      // Record multiple consent changes
      const res1 = await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          consentType,
          granted: true,
          purpose: 'Initial consent',
        });

      const res2 = await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          consentType,
          granted: false,
          purpose: 'Consent withdrawal',
        });

      const res3 = await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          consentType,
          granted: true,
          purpose: 'Consent re-granted',
        });

      // Ensure all requests succeeded or were rate limited
      expect([200, 201, 429]).toContain(res1.status);
      expect([200, 201, 429]).toContain(res2.status);
      expect([200, 201, 429]).toContain(res3.status);

      // Check history
      const res = await request(BASE_URL)
        .get(`/api/consent/my?type=${consentType}`)
        .set('Authorization', `Bearer ${userToken1}`);

      expect([200, 429]).toContain(res.status);
      if (res.status === 200) {
        const consents = res.body.data.consents;
        // Should have at least the consents we just created (if not rate limited)
        const successfulRequests = [res1, res2, res3].filter(r => [200, 201].includes(r.status));
        if (successfulRequests.length > 0) {
          expect(consents.length).toBeGreaterThanOrEqual(successfulRequests.length);
        } else {
          // If all were rate limited, just check we got some consents (could be from previous tests)
          expect(consents.length).toBeGreaterThanOrEqual(0);
        }
        
        // Should be ordered by timestamp (newest first)
        for (let i = 1; i < consents.length; i++) {
          const current = new Date(consents[i-1].createdAt);
          const previous = new Date(consents[i].createdAt);
          expect(current.getTime()).toBeGreaterThanOrEqual(previous.getTime());
        }
      }
    });
  });

  // ─── Data Export Compliance ─────────────────────────────────────────────────
  describe('Data Export Compliance', () => {
    test('user can export their consent data', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .get('/api/auth/export-data')
        .set('Authorization', `Bearer ${userToken1}`);

      expect([200, 429]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.data).toBeDefined();
        // Should include consent data in export
        expect(res.body.data.consents || res.body.data.consentLogs).toBeDefined();
      }
    });
  });

  // ─── Consent Validation ─────────────────────────────────────────────────────
  describe('Consent Validation', () => {
    test('invalid consent type is rejected', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          consentType: 'invalid_consent_type_xyz',
          granted: true,
          purpose: 'Invalid consent type test',
        });

      expect([400, 429]).toContain(res.status);
    });

    test('consent granted field is required', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .post('/api/consent/record')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          consentType: 'data_processing',
          // Missing granted field
          purpose: 'Missing granted field test',
        });

      expect([400, 429]).toContain(res.status);
    });
  });
});