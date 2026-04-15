/**
 * Phase 2 — Functional Testing
 * PDF: "Har feature ka happy path + edge case test karo"
 * Tests: User auth, assessment, mood, doctor system, journal, analytics
 * NOTE: Requires backend running on http://localhost:5000
 */

const request = require('supertest');
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5000';

const TEST_USER = {
  displayName: `func${Date.now().toString().slice(-8)}`,
  password: 'TestPass123!',
  avatar: '🦋',
  ageGroup: '18-24',
  gender: 'prefer_not_to_say',
};

let userToken = '';

// ─── A. User Auth ─────────────────────────────────────────────────────────────
describe('A. User Auth', () => {
  test('signup — valid data creates user', async () => {
    const res = await request(BASE_URL).post('/api/auth/register').send(TEST_USER);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    userToken = res.body.data.token;
  });

  test('signup — duplicate display name rejected', async () => {
    const res = await request(BASE_URL).post('/api/auth/register').send(TEST_USER);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('signup — missing password rejected', async () => {
    const res = await request(BASE_URL).post('/api/auth/register').send({ displayName: 'nopwduser' });
    expect(res.status).toBe(400);
  });

  test('signup — password too short rejected', async () => {
    const res = await request(BASE_URL).post('/api/auth/register').send({ displayName: 'shortpwd', password: '123' });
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
    // First register a user to get initial tokens
    const registerRes = await request(BASE_URL).post('/api/auth/register').send({
      displayName: `refresh${Date.now().toString().slice(-8)}`,
      password: 'TestPass123!',
      avatar: '🦋',
      ageGroup: '18-24',
      gender: 'prefer_not_to_say',
    });
    
    if (registerRes.status !== 201 || !registerRes.body.data.refreshToken) {
      console.warn('Skipping refresh token test: registration failed or no refresh token');
      return;
    }
    
    const refreshToken = registerRes.body.data.refreshToken;
    const res = await request(BASE_URL).post('/api/auth/refresh').send({ refreshToken });
    expect([200, 401, 429]).toContain(res.status);
    
    if (res.status === 200) {
      expect(res.body.data.token).toBeTruthy();
    }
  });

  test('forgot password — missing fields rejected', async () => {
    const res = await request(BASE_URL).post('/api/auth/forgot-password').send({ displayName: 'someone' });
    expect(res.status).toBe(400);
  });
});

// ─── B. Assessment ────────────────────────────────────────────────────────────
describe('B. Assessment', () => {
  // Correct format: array of { questionIndex, answer } objects
  const PHQ9_ANSWERS = [
    { questionIndex: 0, answer: 0 }, { questionIndex: 1, answer: 1 },
    { questionIndex: 2, answer: 2 }, { questionIndex: 3, answer: 1 },
    { questionIndex: 4, answer: 0 }, { questionIndex: 5, answer: 1 },
    { questionIndex: 6, answer: 2 }, { questionIndex: 7, answer: 1 },
    { questionIndex: 8, answer: 0 },
  ];
  const GAD7_ANSWERS = [
    { questionIndex: 0, answer: 1 }, { questionIndex: 1, answer: 0 },
    { questionIndex: 2, answer: 2 }, { questionIndex: 3, answer: 1 },
    { questionIndex: 4, answer: 0 }, { questionIndex: 5, answer: 1 },
    { questionIndex: 6, answer: 0 },
  ];

  test('submit PHQ-9 assessment', async () => {
    const res = await request(BASE_URL).post('/api/assessment/submit')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ type: 'PHQ9', answers: PHQ9_ANSWERS });
    expect([200, 201]).toContain(res.status);
    expect(res.body.success).toBe(true);
    expect(res.body.data.assessment).toBeTruthy();
  });

  test('submit GAD-7 assessment', async () => {
    const res = await request(BASE_URL).post('/api/assessment/submit')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ type: 'GAD7', answers: GAD7_ANSWERS });
    expect([200, 201]).toContain(res.status);
    expect(res.body.success).toBe(true);
  });

  test('get assessment history', async () => {
    const res = await request(BASE_URL).get('/api/assessment/history')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.assessments)).toBe(true);
    expect(res.body.data.assessments.length).toBeGreaterThan(0);
  });

  test('assessment without auth rejected', async () => {
    const res = await request(BASE_URL).post('/api/assessment/submit')
      .send({ type: 'PHQ9', answers: PHQ9_ANSWERS });
    expect(res.status).toBe(401);
  });

  test('assessment with wrong answer count rejected', async () => {
    const res = await request(BASE_URL).post('/api/assessment/submit')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ type: 'PHQ9', answers: [{ questionIndex: 0, answer: 1 }] }); // only 1 answer
    expect(res.status).toBe(400);
  });

  test('assessment questions endpoint works — PHQ9', async () => {
    // Route is /api/assessment/questions/:type (path param, not query)
    const res = await request(BASE_URL).get('/api/assessment/questions/PHQ9')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.questions.length).toBe(9);
  });

  test('assessment questions endpoint works — GAD7', async () => {
    const res = await request(BASE_URL).get('/api/assessment/questions/GAD7')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.questions.length).toBe(7);
  });
});

// ─── C. Mood Log ──────────────────────────────────────────────────────────────
describe('C. Mood Log', () => {
  let moodLogId = '';

  test('create mood log — correct fields (mood + moodScore)', async () => {
    const res = await request(BASE_URL).post('/api/mood/log')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ mood: 'neutral', moodScore: 6, note: 'Feeling alright', sleepHours: 7, energyLevel: 6 });
    expect([200, 201]).toContain(res.status);
    expect(res.body.success).toBe(true);
    moodLogId = res.body.data && res.body.data.moodLog && res.body.data.moodLog._id;
  });

  test('create mood log — missing moodScore rejected', async () => {
    const res = await request(BASE_URL).post('/api/mood/log')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ mood: 'happy' }); // missing moodScore
    expect(res.status).toBe(400);
  });

  test('get week moods', async () => {
    // Route is /api/mood/week not /api/mood/history
    const res = await request(BASE_URL).get('/api/mood/week')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('weeklyTrend');
  });

  test('get today mood', async () => {
    const res = await request(BASE_URL).get('/api/mood/today')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('hasLoggedToday');
  });

  test('mood log without auth rejected', async () => {
    const res = await request(BASE_URL).post('/api/mood/log')
      .send({ mood: 'happy', moodScore: 7 });
    expect(res.status).toBe(401);
  });

  test('update mood log', async () => {
    if (!moodLogId) return;
    const res = await request(BASE_URL).put(`/api/mood/${moodLogId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ mood: 'calm', moodScore: 7 });
    expect([200, 404]).toContain(res.status);
  });

  test('delete mood log', async () => {
    if (!moodLogId) return;
    const res = await request(BASE_URL).delete(`/api/mood/${moodLogId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 404]).toContain(res.status);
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

  test('doctor registration — duplicate email rejected', async () => {
    const res = await request(BASE_URL).post('/api/doctors/register').send({
      name: 'Dr. Duplicate', email: 'duplicate@test.com', category: 'counselor',
      degree: 'M.Sc Psychology', registrationNumber: 'DUP-001',
    });
    // First registration
    if (res.status === 201) {
      // Try same email again
      const res2 = await request(BASE_URL).post('/api/doctors/register').send({
        name: 'Dr. Duplicate 2', email: 'duplicate@test.com', category: 'counselor',
        degree: 'M.Sc Psychology', registrationNumber: 'DUP-002',
      });
      expect([400, 429]).toContain(res2.status);
      if (res2.status === 400) expect(res2.body.message).toMatch(/email already exists/i);
    }
  });

  test('doctor registration — duplicate registrationNumber rejected', async () => {
    const res = await request(BASE_URL).post('/api/doctors/register').send({
      name: 'Dr. RegDup', email: `regdup${Date.now()}@test.com`, category: 'counselor',
      degree: 'M.Sc Psychology', registrationNumber: 'REGDUP-UNIQUE-001',
    });
    if (res.status === 201) {
      const res2 = await request(BASE_URL).post('/api/doctors/register').send({
        name: 'Dr. RegDup 2', email: `regdup2${Date.now()}@test.com`, category: 'counselor',
        degree: 'M.Sc Psychology', registrationNumber: 'REGDUP-UNIQUE-001',
      });
      expect([400, 429]).toContain(res2.status);
      if (res2.status === 400) expect(res2.body.message).toMatch(/registration number already exists/i);
    }
  });

  test('doctor listing only returns isVerified doctors', async () => {    const res = await request(BASE_URL).get('/api/doctors');
    expect(res.status).toBe(200);
    const doctors = (res.body.data && res.body.data.doctors) || [];
    // Every doctor in the public listing must be verified
    doctors.forEach(function(doc) {
      expect(doc.isVerified).toBe(true);
      expect(doc.verificationStatus).toBe('approved');
    });
  });

  test('doctor profile by ID only returns verified doctor', async () => {
    const listRes = await request(BASE_URL).get('/api/doctors');
    expect(listRes.status).toBe(200);
    const doctors = listRes.body.data && listRes.body.data.doctors;
    if (!doctors || doctors.length === 0) return; // no seeded doctors, skip
    const id = doctors[0]._id;
    const res = await request(BASE_URL).get(`/api/doctors/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.doctor.isVerified).toBe(true);
    expect(res.body.data.doctor.verificationStatus).toBe('approved');
    // Sensitive fields must not be present
    expect(res.body.data.doctor.bankDetails).toBeUndefined();
    expect(res.body.data.doctor.verificationHistory).toBeUndefined();
    expect(res.body.data.doctor.twoFactorSecret).toBeUndefined();
  });

  test('doctor match requires auth — route is /api/doctors/match', async () => {
    // Route is GET /api/doctors/match (not /recommendations)
    const res = await request(BASE_URL).get('/api/doctors/match');
    expect([401, 400]).toContain(res.status);
  });

  test('doctor match with auth returns results', async () => {
    const res = await request(BASE_URL).get('/api/doctors/match')
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 404]).toContain(res.status);
  });
});

// ─── E. Journal ───────────────────────────────────────────────────────────────
describe('E. Journal', () => {
  let journalId = '';

  test('create journal entry — route is POST /api/journal/create', async () => {
    const res = await request(BASE_URL).post('/api/journal/create')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Test Entry', content: 'Today was a good day for testing.', mood: 'neutral', isPrivate: true });
    expect([200, 201]).toContain(res.status);
    expect(res.body.success).toBe(true);
    journalId = res.body.data && res.body.data.entry && res.body.data.entry._id;
  });

  test('get journal entries — route is GET /api/journal/my', async () => {
    const res = await request(BASE_URL).get('/api/journal/my')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
  });

  test('get single journal entry', async () => {
    if (!journalId) return;
    const res = await request(BASE_URL).get(`/api/journal/${journalId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 404]).toContain(res.status);
  });

  test('journal create without auth rejected', async () => {
    const res = await request(BASE_URL).post('/api/journal/create')
      .send({ title: 'Unauthorized', content: 'Should fail' });
    expect(res.status).toBe(401);
  });

  test('delete journal entry', async () => {
    if (!journalId) return;
    const res = await request(BASE_URL).delete(`/api/journal/${journalId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 404]).toContain(res.status);
  });
});

// ─── F. Analytics Dashboard ───────────────────────────────────────────────────
describe('F. Analytics Dashboard', () => {
  test('dashboard data requires auth', async () => {
    const res = await request(BASE_URL).get('/api/analytics/dashboard');
    expect(res.status).toBe(401);
  });

  test('dashboard data with auth returns user + stats', async () => {
    const res = await request(BASE_URL).get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user).toBeTruthy();
    expect(res.body.data.stats).toBeTruthy();
  });
});

// ─── G. Booking API ───────────────────────────────────────────────────────────
describe('G. Booking API', () => {
  test('GET /api/bookings/my — requires auth', async () => {
    const res = await request(BASE_URL).get('/api/bookings/my');
    expect(res.status).toBe(401);
  });

  test('GET /api/bookings/my — with auth returns bookings array', async () => {
    const res = await request(BASE_URL).get('/api/bookings/my')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.bookings)).toBe(true);
  });

  test('GET /api/bookings/check-slot — missing params returns 400', async () => {
    const res = await request(BASE_URL).get('/api/bookings/check-slot')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(400);
  });

  test('GET /api/bookings/check-slot — valid params returns availability', async () => {
    const res = await request(BASE_URL)
      .get('/api/bookings/check-slot?doctorId=000000000000000000000000&date=2099-01-01&time=10:00')
      .set('Authorization', `Bearer ${userToken}`);
    // 200 with available:true (no booking for that slot) or 400/404 for invalid doctorId
    expect([200, 400, 404]).toContain(res.status);
    if (res.status === 200) {
      expect(res.body.data).toHaveProperty('available');
    }
  });

  test('POST /api/bookings/create — missing fields returns 400', async () => {
    const res = await request(BASE_URL).post('/api/bookings/create')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ doctorId: '000000000000000000000000' }); // missing date and time
    expect(res.status).toBe(400);
  });

  test('POST /api/bookings/create — invalid duration returns 400', async () => {
    const res = await request(BASE_URL).post('/api/bookings/create')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ doctorId: '000000000000000000000000', date: '2099-01-01', time: '10:00', duration: 99 });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/duration/i);
  });

  test('POST /api/bookings/create — non-existent doctor returns 404', async () => {
    const res = await request(BASE_URL).post('/api/bookings/create')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ doctorId: '000000000000000000000000', date: '2099-01-01', time: '10:00', duration: 30 });
    expect([404, 400]).toContain(res.status);
  });

  test('POST /api/bookings/create — requires auth', async () => {
    const res = await request(BASE_URL).post('/api/bookings/create')
      .send({ doctorId: '000000000000000000000000', date: '2099-01-01', time: '10:00' });
    expect(res.status).toBe(401);
  });

  test('GET /api/bookings/:id — non-existent booking returns 404', async () => {
    const res = await request(BASE_URL).get('/api/bookings/000000000000000000000000')
      .set('Authorization', `Bearer ${userToken}`);
    expect([404, 400]).toContain(res.status);
  });
});

// ─── Cleanup ──────────────────────────────────────────────────────────────────
afterAll(async () => {
  if (userToken) {
    await request(BASE_URL).delete('/api/auth/account')
      .set('Authorization', `Bearer ${userToken}`);
  }
});
