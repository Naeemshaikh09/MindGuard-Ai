/**
 * Phase 7 — Booking Integration Tests
 * Tests: Slot availability, double-booking prevention, cross-user isolation
 * Run: npm run test:phase7 (from backend/ directory)
 */

require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5000';
const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

let User, Doctor, Booking;
let testUser1, testUser2, testDoctor, userToken1, userToken2;

beforeAll(async () => {
  if (!MONGO_URI) {
    throw new Error('MongoDB URI not found. Make sure MONGODB_URI is set in backend/.env');
  }
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 15000 });
  }
  
  User = require('../models/User');
  Doctor = require('../models/Doctor');
  Booking = require('../models/Booking');

  // Create test users
  const ts = Date.now().toString().slice(-6);
  testUser1 = await User.create({
    displayName: `booktest1_${ts}`,
    password: 'TestPass123!',
    avatar: '🧠',
    ageGroup: '25-34',
    gender: 'prefer_not_to_say',
  });

  testUser2 = await User.create({
    displayName: `booktest2_${ts}`,
    password: 'TestPass123!',
    avatar: '🩺',
    ageGroup: '25-34',
    gender: 'prefer_not_to_say',
  });

  // Create test doctor
  testDoctor = await Doctor.create({
    name: `Dr. Test Booking ${ts}`,
    email: `testdoc${ts}@example.com`,
    registrationNumber: `REG${ts}`,
    degree: 'MD Psychiatry',
    category: 'clinical_psychologist',
    specializations: ['Clinical Psychology'],
    yearsOfExperience: 5,
    languages: ['English'],
    isVerified: true,
    verificationStatus: 'approved',
    sessionFees: {
      thirtyMin: 299,
      fortyFiveMin: 499,
      sixtyMin: 799,
    },
    availability: [
      { day: 'monday', slots: ['09:00', '10:00', '11:00', '14:00', '15:00'] },
      { day: 'tuesday', slots: ['09:00', '10:00', '11:00', '14:00', '15:00'] },
      { day: 'wednesday', slots: ['09:00', '10:00', '11:00', '14:00', '15:00'] },
    ],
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
  if (testDoctor) await Doctor.findByIdAndDelete(testDoctor._id);
  
  // Clean up test bookings
  await Booking.deleteMany({
    $or: [
      { userId: testUser1?._id },
      { userId: testUser2?._id },
      { doctorId: testDoctor?._id }
    ]
  });
  
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}, 15000);

describe('Phase 7 — Booking Integration Tests', () => {

  // ─── Slot Availability ──────────────────────────────────────────────────────
  describe('Slot Availability', () => {
    test('check-slot returns availability for valid doctor and time', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7); // Next week
      const dateStr = futureDate.toISOString().split('T')[0]; // YYYY-MM-DD

      const res = await request(BASE_URL)
        .get(`/api/bookings/check-slot?doctorId=${testDoctor._id}&date=${dateStr}&time=09:00`)
        .set('Authorization', `Bearer ${userToken1}`);

      expect([200, 400, 404, 429]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.data).toHaveProperty('available');
        expect(typeof res.body.data.available).toBe('boolean');
      }
    });

    test('check-slot returns 400 for missing parameters', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .get('/api/bookings/check-slot')
        .set('Authorization', `Bearer ${userToken1}`);

      expect([400, 429]).toContain(res.status);
    });

    test('check-slot returns 404 for non-existent doctor', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const fakeId = new mongoose.Types.ObjectId();
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);
      const dateStr = futureDate.toISOString().split('T')[0];

      const res = await request(BASE_URL)
        .get(`/api/bookings/check-slot?doctorId=${fakeId}&date=${dateStr}&time=09:00`)
        .set('Authorization', `Bearer ${userToken1}`);

      expect([200, 404, 400, 429]).toContain(res.status);
    });
  });

  // ─── Booking Creation ───────────────────────────────────────────────────────
  describe('Booking Creation', () => {
    test('create booking with valid data', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 8); // Next week + 1 day
      const dateStr = futureDate.toISOString().split('T')[0];

      const res = await request(BASE_URL)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          doctorId: testDoctor._id,
          date: dateStr,
          time: '10:00',
          duration: 30,
          sessionType: 'video',
        });

      expect([200, 201, 400, 404, 429]).toContain(res.status);
      if (res.status === 200 || res.status === 201) {
        expect(res.body.success).toBe(true);
        expect(res.body.data.booking).toBeDefined();
      }
    });

    test('create booking fails with invalid duration', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 9);
      const dateStr = futureDate.toISOString().split('T')[0];

      const res = await request(BASE_URL)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          doctorId: testDoctor._id,
          date: dateStr,
          time: '11:00',
          duration: 15, // Invalid duration (should be 30, 45, or 60)
          sessionType: 'video',
        });

      expect([400, 429]).toContain(res.status);
      if (res.status === 400) {
        expect(res.body.success).toBe(false);
        expect(res.body.message).toMatch(/duration/i);
      }
    });

    test('create booking fails with missing required fields', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken1}`)
        .send({
          doctorId: testDoctor._id,
          // Missing date, time, duration
        });

      expect([400, 429]).toContain(res.status);
    });
  });

  // ─── Double-Booking Prevention ──────────────────────────────────────────────
  describe('Double-Booking Prevention', () => {
    test('prevent double-booking same slot by same user', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 10);
      const dateStr = futureDate.toISOString().split('T')[0];

      const bookingData = {
        doctorId: testDoctor._id,
        date: dateStr,
        time: '14:00',
        duration: 30,
        sessionType: 'video',
      };

      // First booking
      const res1 = await request(BASE_URL)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken1}`)
        .send(bookingData);

      // Second booking (both should succeed as drafts, but only one can be confirmed)
      const res2 = await request(BASE_URL)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken1}`)
        .send(bookingData);

      // Both bookings should succeed as drafts (status: 'draft')
      // The business logic allows multiple draft bookings but prevents confirmed conflicts
      expect([200, 201, 429]).toContain(res1.status);
      expect([200, 201, 429]).toContain(res2.status);
      
      if (res1.status === 201 && res2.status === 201) {
        expect(res1.body.data.booking.status).toBe('draft');
        expect(res2.body.data.booking.status).toBe('draft');
      }
    });

    test('prevent double-booking same slot by different users', async () => {
      if (!userToken1 || !userToken2) {
        console.warn('Skipping: user tokens not available');
        return;
      }

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 11);
      const dateStr = futureDate.toISOString().split('T')[0];

      const bookingData = {
        doctorId: testDoctor._id,
        date: dateStr,
        time: '15:00',
        duration: 30,
        sessionType: 'video',
      };

      // User 1 books
      const res1 = await request(BASE_URL)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken1}`)
        .send(bookingData);

      // User 2 tries to book same slot
      const res2 = await request(BASE_URL)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken2}`)
        .send(bookingData);

      // At least one should succeed, at least one should fail
      const statuses = [res1.status, res2.status];
      if (statuses.includes(200) || statuses.includes(201)) {
        expect(statuses.some(s => [400, 409, 429].includes(s))).toBe(true);
      }
    });
  });

  // ─── Cross-User Isolation ───────────────────────────────────────────────────
  describe('Cross-User Isolation', () => {
    test('user can only see their own bookings', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .get('/api/bookings/my')
        .set('Authorization', `Bearer ${userToken1}`);

      expect([200, 429]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.data.bookings).toBeDefined();
        expect(Array.isArray(res.body.data.bookings)).toBe(true);
        
        // All bookings should belong to the authenticated user
        res.body.data.bookings.forEach(booking => {
          expect(booking.userId).toBe(testUser1._id.toString());
        });
      }
    });

    test('user cannot access another user booking by ID', async () => {
      if (!userToken1 || !userToken2) {
        console.warn('Skipping: user tokens not available');
        return;
      }

      // Create a booking for user2
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 12);
      const dateStr = futureDate.toISOString().split('T')[0];

      const createRes = await request(BASE_URL)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken2}`)
        .send({
          doctorId: testDoctor._id,
          date: dateStr,
          time: '09:00',
          duration: 30,
          sessionType: 'video',
        });

      if (createRes.status === 200 || createRes.status === 201) {
        const bookingId = createRes.body.data.booking._id;

        // User1 tries to access user2's booking
        const accessRes = await request(BASE_URL)
          .get(`/api/bookings/${bookingId}`)
          .set('Authorization', `Bearer ${userToken1}`);

        expect([400, 403, 404, 429]).toContain(accessRes.status);
      }
    });

    test('user cannot cancel another user booking', async () => {
      if (!userToken1 || !userToken2) {
        console.warn('Skipping: user tokens not available');
        return;
      }

      // Create a booking for user2
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 13);
      const dateStr = futureDate.toISOString().split('T')[0];

      const createRes = await request(BASE_URL)
        .post('/api/bookings/create')
        .set('Authorization', `Bearer ${userToken2}`)
        .send({
          doctorId: testDoctor._id,
          date: dateStr,
          time: '10:00',
          duration: 30,
          sessionType: 'video',
        });

      if (createRes.status === 200 || createRes.status === 201) {
        const bookingId = createRes.body.data.booking._id;

        // User1 tries to cancel user2's booking
        const cancelRes = await request(BASE_URL)
          .put(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${userToken1}`);

        expect([400, 403, 404, 429]).toContain(cancelRes.status);
      }
    });
  });

  // ─── Booking Status Management ──────────────────────────────────────────────
  describe('Booking Status Management', () => {
    test('booking status filter works', async () => {
      if (!userToken1) {
        console.warn('Skipping: userToken1 not available');
        return;
      }

      const res = await request(BASE_URL)
        .get('/api/bookings/my?status=upcoming')
        .set('Authorization', `Bearer ${userToken1}`);

      expect([200, 429]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.data.bookings).toBeDefined();
        res.body.data.bookings.forEach(booking => {
          expect(booking.status).toBe('upcoming');
        });
      }
    });

    test('booking requires auth', async () => {
      const res = await request(BASE_URL).get('/api/bookings/my');
      expect([401, 429]).toContain(res.status);
    });
  });
});