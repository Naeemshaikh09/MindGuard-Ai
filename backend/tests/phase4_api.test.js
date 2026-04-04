/**
 * Phase 4 — API Testing
 * PDF: "Tumhara system heavy API-driven hai. So backend APIs separately test honi chahiye."
 * Tests: Request validation, response codes, role-based access, pagination, consistency
 * NOTE: Requires backend running on http://localhost:5000
 */

const request = require('supertest');
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5000';

let userToken = '';

const TEST_USER = {
  displayName: `api_test_${Date.now()}`,
  password: 'ApiTest123!',
  avatar: '🌟',
  ageGroup: '25-34',
  gender: 'prefer_not_to_say',
};

beforeAll(async () => {
  const res = await request(BASE_URL).post('/api/auth/register').send(TEST_USER);
  userToken = (res.body.data && res.body.data.token) || '';
});

// ─── Health & Base Routes ─────────────────────────────────────────────────────
describe('Health & Base Routes', () => {
  test('GET /api/health returns 200', async () => {
    const res = await request(BASE_URL).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('GET / returns welcome message', async () => {
    const res = await request(BASE_URL).get('/');
    expect(res.status).toBe(200);
  });

  test('unknown route returns 404', async () => {
    const res = await request(BASE_URL).get('/api/nonexistent-route-xyz');
    expect(res.status).toBe(404);
  });
});

// ─── Auth API ─────────────────────────────────────────────────────────────────
describe('Auth API — Request Validation', () => {
  test('POST /api/auth/register — missing displayName returns 400', async () => {
    const res = await request(BASE_URL).post('/api/auth/register').send({ password: 'test123' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeTruthy();
  });

  test('POST /api/auth/login — missing fields returns 400', async () => {
    const res = await request(BASE_URL).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });

  test('POST /api/auth/refresh — missing token returns 400', async () => {
    const res = await request(BASE_URL).post('/api/auth/refresh').send({});
    expect(res.status).toBe(400);
  });

  test('GET /api/auth/me — correct response shape', async () => {
    const res = await request(BASE_URL).get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('user');
    expect(res.body.data.user).toHaveProperty('displayName');
    expect(res.body.data.user.password).toBeUndefined();
  });
});

// ─── Doctor API ───────────────────────────────────────────────────────────────
describe('Doctor API', () => {
  test('GET /api/doctors — returns paginated list', async () => {
    const res = await request(BASE_URL).get('/api/doctors');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('doctors');
    expect(res.body.data).toHaveProperty('total');
    expect(Array.isArray(res.body.data.doctors)).toBe(true);
  });

  test('GET /api/doctors — pagination works', async () => {
    const page1 = await request(BASE_URL).get('/api/doctors?page=1');
    const page2 = await request(BASE_URL).get('/api/doctors?page=2');
    expect(page1.status).toBe(200);
    expect(page2.status).toBe(200);
  });

  test('GET /api/doctors — filter by category', async () => {
    const res = await request(BASE_URL).get('/api/doctors?category=counselor');
    expect(res.status).toBe(200);
    const doctors = (res.body.data && res.body.data.doctors) || [];
    doctors.forEach(function(d) {
      if (d.category) expect(d.category).toBe('counselor');
    });
  });

  test('GET /api/doctors/:id — invalid ID returns 404 or 400', async () => {
    const res = await request(BASE_URL).get('/api/doctors/000000000000000000000000');
    expect([404, 400]).toContain(res.status);
  });
});

// ─── Assessment API ───────────────────────────────────────────────────────────
describe('Assessment API', () => {
  test('POST /api/assessment/submit — correct response shape', async () => {
    const res = await request(BASE_URL).post('/api/assessment/submit')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ type: 'PHQ9', answers: [0, 1, 2, 1, 0, 1, 2, 1, 0] });
    expect([200, 201]).toContain(res.status);
    if (res.status === 200 || res.status === 201) {
      expect(res.body.data).toHaveProperty('assessment');
    }
  });

  test('GET /api/assessment/history — returns array', async () => {
    const res = await request(BASE_URL).get('/api/assessment/history')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.assessments)).toBe(true);
  });

  test('GET /api/assessment/questions — returns questions (path param)', async () => {
    // Route is /api/assessment/questions/:type not ?type=
    const res = await request(BASE_URL).get('/api/assessment/questions/PHQ9')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.questions.length).toBe(9);
  });
});

// ─── Mood API ─────────────────────────────────────────────────────────────────
describe('Mood API', () => {
  test('POST /api/mood/log — valid data', async () => {
    const res = await request(BASE_URL).post('/api/mood/log')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ mood: 'good', score: 7, sleepHours: 8, energyLevel: 7 });
    expect([200, 201]).toContain(res.status);
  });

  test('GET /api/mood/week — returns weekly trend', async () => {
    const res = await request(BASE_URL).get('/api/mood/week')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('weeklyTrend');
  });
});

// ─── Notification API ─────────────────────────────────────────────────────────
describe('Notification API', () => {
  test('GET /api/notifications — requires auth', async () => {
    const res = await request(BASE_URL).get('/api/notifications');
    expect(res.status).toBe(401);
  });

  test('GET /api/notifications — with auth returns data', async () => {
    const res = await request(BASE_URL).get('/api/notifications')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('unreadCount');
  });
});

// ─── Subscription API ─────────────────────────────────────────────────────────
describe('Subscription API', () => {
  test('GET /api/subscription/my — requires auth', async () => {
    const res = await request(BASE_URL).get('/api/subscription/my');
    expect(res.status).toBe(401);
  });

  test('GET /api/subscription/my — with auth returns plan', async () => {
    const res = await request(BASE_URL).get('/api/subscription/my')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.subscription).toHaveProperty('plan');
  });
});

// ─── Response Format Consistency ─────────────────────────────────────────────
describe('Response Format Consistency', () => {
  const AUTH_ROUTES = [
    { method: 'get', path: '/api/auth/me' },
    { method: 'get', path: '/api/analytics/dashboard' },
    { method: 'get', path: '/api/mood/week' },
  ];

  AUTH_ROUTES.forEach(function(route) {
    test(`${route.method.toUpperCase()} ${route.path} — consistent response shape`, async () => {
      const res = await request(BASE_URL)[route.method](route.path)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.body).toHaveProperty('success');
      if (res.status !== 200) {
        expect(res.body).toHaveProperty('message');
      }
    });
  });
});

// ─── Cleanup ──────────────────────────────────────────────────────────────────
afterAll(async () => {
  if (userToken) {
    await request(BASE_URL).delete('/api/auth/account').set('Authorization', `Bearer ${userToken}`);
  }
});
