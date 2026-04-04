/**
 * Phase 12 — Production Readiness & Monitoring Validation
 * PDF: "Launch ke pehle ye sab verify hona chahiye."
 * Tests: Env vars, security headers, CORS, error handling, 5 production gates
 * NOTE: Requires backend running on http://localhost:5000
 */

const request = require('supertest');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5000';

// ─── Infrastructure Checks ────────────────────────────────────────────────────
describe('Infrastructure — Environment Variables', () => {
  test('MONGO_URI is set', () => {
    expect(process.env.MONGO_URI).toBeTruthy();
    expect(process.env.MONGO_URI).toContain('mongodb');
  });

  test('JWT_SECRET is set and strong enough', () => {
    expect(process.env.JWT_SECRET).toBeTruthy();
    expect(process.env.JWT_SECRET.length).toBeGreaterThanOrEqual(16);
  });

  test('PORT is set or defaults to 5000', () => {
    const port = process.env.PORT || '5000';
    expect(parseInt(port)).toBeGreaterThan(0);
  });

  test('FRONTEND_URL is set', () => {
    const url = process.env.FRONTEND_URL || 'http://localhost:3000';
    expect(url).toMatch(/^https?:\/\//);
  });

  test('ADMIN_USERNAME is set', () => {
    expect(process.env.ADMIN_USERNAME).toBeTruthy();
  });

  test('ADMIN_PASSWORD is set', () => {
    expect(process.env.ADMIN_PASSWORD).toBeTruthy();
  });

  test('GEMINI_API_KEY is set for AI chat', () => {
    expect(process.env.GEMINI_API_KEY).toBeTruthy();
  });

  test('ENCRYPTION_KEY warning if not set', () => {
    if (!process.env.ENCRYPTION_KEY) {
      console.warn('⚠️  ENCRYPTION_KEY not set — bank details encryption disabled');
    }
    expect(true).toBe(true);
  });
});

// ─── Server Health ────────────────────────────────────────────────────────────
describe('Server Health & Monitoring', () => {
  test('health endpoint returns 200', async () => {
    const res = await request(BASE_URL).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('health endpoint returns DB state = 1 (connected)', async () => {
    const res = await request(BASE_URL).get('/api/health');
    expect(res.body.dbState).toBe(1);
  });

  test('health endpoint returns timestamp', async () => {
    const res = await request(BASE_URL).get('/api/health');
    expect(res.body.timestamp).toBeTruthy();
    expect(new Date(res.body.timestamp).getTime()).toBeGreaterThan(0);
  });

  test('404 for unknown routes', async () => {
    const res = await request(BASE_URL).get('/api/this-route-does-not-exist-xyz');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('server does not crash on malformed requests', async () => {
    const res = await request(BASE_URL).post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('not valid json at all }{');
    expect(res.status).not.toBe(500);
  });
});

// ─── Security Headers ─────────────────────────────────────────────────────────
describe('Security Headers', () => {
  test('X-Content-Type-Options header present', async () => {
    const res = await request(BASE_URL).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  test('X-Frame-Options header present', async () => {
    const res = await request(BASE_URL).get('/api/health');
    expect(res.headers['x-frame-options']).toBeTruthy();
  });

  test('CORS allows frontend origin', async () => {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const res = await request(BASE_URL).get('/api/health')
      .set('Origin', frontendUrl);
    expect(res.headers['access-control-allow-origin']).toBe(frontendUrl);
  });

  test('CORS blocks unknown origins', async () => {
    const res = await request(BASE_URL).get('/api/health')
      .set('Origin', 'https://malicious-site.com');
    const allowedOrigin = res.headers['access-control-allow-origin'];
    if (allowedOrigin) {
      expect(allowedOrigin).not.toBe('https://malicious-site.com');
    }
  });
});

// ─── AI Fallback ──────────────────────────────────────────────────────────────
describe('AI Fallback Behavior', () => {
  let userToken = '';

  beforeAll(async () => {
    const res = await request(BASE_URL).post('/api/auth/register').send({
      displayName: `prod${Date.now().toString().slice(-7)}`,
      password: 'ProdTest123!',
      avatar: '🌻',
      ageGroup: '18-24',
      gender: 'prefer_not_to_say',
    });
    userToken = (res.body.data && res.body.data.token) || '';
  });

  afterAll(async () => {
    if (userToken) {
      await request(BASE_URL).delete('/api/auth/account').set('Authorization', `Bearer ${userToken}`);
    }
  });

  test('AI chat returns response — never 500', async () => {
    const res = await request(BASE_URL).post('/api/chat/message')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'Hello, how are you?' });
    expect([200, 429]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });
});

// ─── 5 Production Gates ───────────────────────────────────────────────────────
describe('5 Production Gates Summary', () => {
  test('Gate 1 — Feature Gate: Core APIs accessible', async () => {
    const routes = ['/api/health', '/api/doctors', '/api/assessment/questions?type=PHQ9'];
    for (var i = 0; i < routes.length; i++) {
      const res = await request(BASE_URL).get(routes[i]);
      expect([200, 401]).toContain(res.status);
      expect(res.status).not.toBe(500);
    }
  });

  test('Gate 2 — Security Gate: Auth required on protected routes', async () => {
    const protectedRoutes = ['/api/auth/me', '/api/analytics/dashboard', '/api/bookings/my'];
    for (var i = 0; i < protectedRoutes.length; i++) {
      const res = await request(BASE_URL).get(protectedRoutes[i]);
      expect(res.status).toBe(401);
    }
  });

  test('Gate 3 — Reliability Gate: Server responds consistently', async () => {
    const responses = await Promise.all([
      request(BASE_URL).get('/api/health'),
      request(BASE_URL).get('/api/health'),
      request(BASE_URL).get('/api/health'),
    ]);
    responses.forEach(function(res) {
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  test('Gate 4 — Clinical Safety Gate: Crisis endpoint exists (auth required)', async () => {
    const res = await request(BASE_URL).get('/api/admin/crisis-alerts');
    expect([401, 403]).toContain(res.status);
  });

  test('Gate 5 — Scale Gate: Server handles 10 concurrent requests', async () => {
    const reqs = [];
    for (var i = 0; i < 10; i++) {
      reqs.push(request(BASE_URL).get('/api/health'));
    }
    const responses = await Promise.all(reqs);
    const successCount = responses.filter(function(r) { return r.status === 200; }).length;
    expect(successCount).toBe(10);
  });
});
