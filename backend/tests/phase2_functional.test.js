/**
 * Phase 2 — Functional Testing
 * PDF: "Har feature ka happy path + edge case test karo"
 * Tests: User auth, onboarding, assessment, doctor system, booking, session, post-session
 */

const request = require('supertest');
const mongoose = require('mongoose');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5000';

// ─── Test Data ────────────────────────────────────────────────────────────────
const TEST_USER = {
  displayName: `test_user_${Date.now()}`,
  password: 'TestPass123!',
  avatar: '🦋',
  ageGroup: '18-24',
  gender: 'prefer_not_to_say',
};

let userToken = '';
let userId = '';

// ─── A. User Auth ─────────────────────────────────────────────────────────────
describe('A. User Auth', () => {
  test('signup — valid data creates user', async () => {
    const res = await request(BASE_URL).post('/api/auth/register').send(TEST_USER);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    userToken = res.body.data.token;
    userId = res.body.data.user.id;
  });

  test('signup — duplicate display name rejected', async () => {
    const res = await request(BASE_URL).post('/api/auth/register').send(TEST_USER);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('signup — missing password rejected', async () => {
    const res = await request(BASE_URL).post('/api/auth/register').send({ displayName: 'no_pass_user' });
    expect(res.status).toBe(400);
  });

  test('signup — password too short rejected', async () => {
    const res = await request(BASE_URL).post('/api/auth/register').send({ displayName: 'short_pass', password: '123' });
    expect(res.status).toBe(400);
  });

  test('login — valid credentials', async () => {
    const res = await request(BASE_URL).post('/api/auth/login').send({
      displayName: TEST_USER.displayName,
      password: TEST_USER.password,
    });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
  });

  test('login — wrong password rejected', async () => {
    const res = await request(BASE_URL).post('/api/auth/login').send({
      displayName: TEST_USER.displayName,
      password: 'wrongpassword',
    });
    expect(res.status).toBe(401);
  });

  test('login — non-existent user rejected', async () => {
    const res = await request(BASE_URL).post('/api/auth/login').send({
      displayName: 'ghost_user_xyz_999',
      password: 'anypassword',
    });
    expect(res.status).toBe(401);
  });

  test('getMe — valid token returns user', async () => {
    const res = await request(BASE_URL).get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.displayName).toBe(TEST_USER.displayName);
  });

  test('getMe — no token returns 401', async () => {
    const res = await request(BASE_URL).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('getMe — invalid token returns 401', async () => {
    const res = await request(BASE_URL).get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(res.status).toBe(401);
  });

  test('refresh token — valid refresh token returns new access token', async () => {
    const loginRes = await request(BASE_URL).post('/api/auth/login').send({
      displayName: TEST_USER.displayName,
      password: TEST_USER.password,
    });
    const { refreshToken } = loginRes.body.data;
    const res = await request(BASE_URL).post('/api/auth/refresh').send({ refreshToken });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
  });

  test('forgot password — missing fields rejected', async () => {
    const res = await request(BASE_URL).post('/api/auth/forgot-password').send({ displayName: 'someone' });
    expect(res.status).toBe(400);
  });
});

// ─── B. Assessment ────────────────────────────────────────────────────────────
describe('B. Assessment', () => {
  const PHQ9_ANSWERS = Array(9).fill(1); // mild scores
  const GAD7_ANSWERS = Array(7).fill(1);

  test('submit PHQ-9 assessment', async () => {
    const res = await request(BASE_URL).post('/api/assessment/submit')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ type: 'PHQ9', answers: PHQ9_ANSWERS });
    expect([200, 201]).toContain(res.status);
    expect(res.body.success).toBe(true);
  });

  test('submit GAD-7 assessment', async () => {
    const res = await request(BASE_URL).post('/api/assessment/submit')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ type: 'GAD7', answers: GAD7_ANSWERS });
    expect([200, 201]).toContain(res.status);
  });

  test('get assessment history', async () => {
    const res = await request(BASE_URL).get('/api/assessment/history')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.assessments)).toBe(true);
  });

  test('assessment without auth rejected', async () => {
    const res = await request(BASE_URL).post('/api/assessment/submit')
      .send({ type: 'PHQ9', answers: PHQ9_ANSWERS });
    expect(res.status).toBe(401);
  });

  test('assessment with wrong answer count rejected', async () => {
    const res = await request(BASE_URL).post('/api/assessment/submit')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ type: 'PHQ9', answers: [1, 2] }); // only 2 answers
    expect([400, 422]).toContain(res.status);
  });
});

// ─── C. Mood Log ──────────────────────────────────────────────────────────────
describe('C. Mood Log', () => {
  let moodLogId = '';

  test('create mood log', async () => {
    const res = await request(BASE_URL).post('/api/mood/log')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ mood: 'okay', score: 6, note: 'Feeling alright today', sleepHours: 7, energyLevel: 6 });
    expect([200, 201]).toContain(res.status);
    moodLogId = res.body.data?.moodLog?._id || res.body.data?._id;
  });

  test('get mood history', async () => {
    const res = await request(BASE_URL).get('/api/mood/history')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
  });

  test('mood log without auth rejected', async () => {
    const res = await request(BASE_URL).post('/api/mood/log')
      .send({ mood: 'good', score: 7 });
    expect(res.status).toBe(401);
  });
});

// ─── D. Doctor System ─────────────────────────────────────────────────────────
describe('D. Doctor System', () => {
  test('list verified doctors', async () => {
    const res = await request(BASE_URL).get('/api/doctors');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.doctors)).toBe(true);
  });

  test('filter doctors by category', async () => {
    const res = await request(BASE_URL).get('/api/doctors?category=counselor');
    expect(res.status).toBe(200);
  });

  test('filter doctors by language', async () => {
    const res = await request(BASE_URL).get('/api/doctors?language=Hindi');
    expect(res.status).toBe(200);
  });

  test('doctor recommendations require auth', async () => {
    const res = await request(BASE_URL).get('/api/doctors/recommendations');
    expect(res.status).toBe(401);
  });

  test('doctor recommendations with auth', async () => {
    const res = await request(BASE_URL).get('/api/doctors/recommendations')
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 404]).toContain(res.status); // 404 if no assessment yet
  });
});

// ─── E. Journal ───────────────────────────────────────────────────────────────
describe('E. Journal', () => {
  let journalId = '';

  test('create journal entry', async () => {
    const res = await request(BASE_URL).post('/api/journal')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Test Entry', content: 'Today was a good day for testing.', mood: 'good', isPrivate: true });
    expect([200, 201]).toContain(res.status);
    journalId = res.body.data?.entry?._id;
  });

  test('get journal entries', async () => {
    const res = await request(BASE_URL).get('/api/journal')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
  });

  test('journal without auth rejected', async () => {
    const res = await request(BASE_URL).post('/api/journal')
      .send({ title: 'Unauthorized', content: 'Should fail' });
    expect(res.status).toBe(401);
  });
});

// ─── F. Analytics Dashboard ───────────────────────────────────────────────────
describe('F. Analytics Dashboard', () => {
  test('dashboard data requires auth', async () => {
    const res = await request(BASE_URL).get('/api/analytics/dashboard');
    expect(res.status).toBe(401);
  });

  test('dashboard data with auth', async () => {
    const res = await request(BASE_URL).get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user).toBeTruthy();
    expect(res.body.data.stats).toBeTruthy();
  });
});

// ─── Cleanup ──────────────────────────────────────────────────────────────────
afterAll(async () => {
  // Delete test user
  if (userToken) {
    await request(BASE_URL).delete('/api/auth/account')
      .set('Authorization', `Bearer ${userToken}`);
  }
});
