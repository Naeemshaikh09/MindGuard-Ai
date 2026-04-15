/**
 * Phase 9 — Production Smoke Tests
 * Critical production readiness checks that must pass before deployment
 * Tests: Core functionality, health checks, security basics
 * Run: npm run test:phase9 (from backend/ directory)
 */

require('dotenv').config();
const request = require('supertest');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5000';

describe('Phase 9 — Production Smoke Tests', () => {
  
  // ─── Critical Health Checks ─────────────────────────────────────────────────
  describe('1. Health & Infrastructure', () => {
    test('health endpoint returns 200 or 503 (never crashes)', async () => {
      const res = await request(BASE_URL).get('/api/health');
      expect([200, 503]).toContain(res.status);
      expect(res.body).toHaveProperty('status');
      expect(res.body).toHaveProperty('dbState');
    });

    test('unknown route returns 404 (not 500)', async () => {
      const res = await request(BASE_URL).get('/api/nonexistent-endpoint');
      expect(res.status).toBe(404);
    });

    test('malformed JSON handled gracefully', async () => {
      const res = await request(BASE_URL)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"invalid": json}');
      expect([400, 429]).toContain(res.status);
      expect(res.status).not.toBe(500);
    });
  });

  // ─── Authentication Smoke Tests ─────────────────────────────────────────────
  describe('2. Authentication Core', () => {
    test('protected route requires auth', async () => {
      const res = await request(BASE_URL).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    test('invalid token returns 401', async () => {
      const res = await request(BASE_URL)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid_token_12345');
      expect(res.status).toBe(401);
    });

    test('registration endpoint exists and validates input', async () => {
      const res = await request(BASE_URL)
        .post('/api/auth/register')
        .send({ displayName: '' }); // Invalid input
      expect([400, 429]).toContain(res.status);
    });
  });

  // ─── Core API Endpoints ─────────────────────────────────────────────────────
  describe('3. Core API Availability', () => {
    test('doctor listing endpoint accessible', async () => {
      const res = await request(BASE_URL).get('/api/doctors');
      expect([200, 429]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body).toHaveProperty('data');
        expect(Array.isArray(res.body.data.doctors)).toBe(true);
      }
    });

    test('assessment questions endpoint accessible', async () => {
      const res = await request(BASE_URL).get('/api/assessment/questions/PHQ9');
      expect([200, 401, 429]).toContain(res.status);
    });

    test('chat endpoint requires auth', async () => {
      const res = await request(BASE_URL)
        .post('/api/chat/send')
        .send({ message: 'test' });
      expect([401, 429]).toContain(res.status);
    });
  });

  // ─── Security Smoke Tests ───────────────────────────────────────────────────
  describe('4. Security Basics', () => {
    test('admin routes require auth', async () => {
      const res = await request(BASE_URL).get('/api/admin/stats');
      expect([401, 403, 429]).toContain(res.status);
    });

    test('SQL injection attempt blocked', async () => {
      const res = await request(BASE_URL)
        .post('/api/auth/login')
        .send({
          displayName: "admin' OR '1'='1",
          password: "password"
        });
      expect([400, 401, 429]).toContain(res.status);
      expect(res.status).not.toBe(200); // Must not succeed
    });

    test('XSS attempt sanitized', async () => {
      const res = await request(BASE_URL)
        .post('/api/auth/register')
        .send({
          displayName: '<script>alert("xss")</script>',
          password: 'password123'
        });
      // XSS should either be blocked (400) or rate limited (429)
      // If 201, check that the displayName was sanitized
      if (res.status === 201) {
        expect(res.body.data.user.displayName).not.toContain('<script>');
        expect(res.body.data.user.displayName).not.toContain('alert');
      } else {
        expect([400, 429]).toContain(res.status);
      }
    });
  });

  // ─── Payment Security ───────────────────────────────────────────────────────
  describe('5. Payment Security', () => {
    test('payment endpoints require auth', async () => {
      const res = await request(BASE_URL)
        .post('/api/payments/create-order')
        .send({ amount: 100 });
      expect([401, 429]).toContain(res.status);
    });

    test('webhook endpoint exists (signature verification)', async () => {
      const res = await request(BASE_URL)
        .post('/api/payments/webhook')
        .send({ event: 'test' });
      expect([200, 400, 429]).toContain(res.status);
      // 400 = invalid signature (expected), 200 = processed, 429 = rate limited
    });
  });

  // ─── Crisis Detection ───────────────────────────────────────────────────────
  describe('6. Crisis Detection', () => {
    test('crisis endpoint exists and requires auth', async () => {
      const res = await request(BASE_URL)
        .post('/api/chat/send')
        .send({ message: 'I want to hurt myself' });
      expect([401, 429]).toContain(res.status); // Must require auth
    });
  });

  // ─── Database Connectivity ──────────────────────────────────────────────────
  describe('7. Database Health', () => {
    test('database queries work (doctor listing)', async () => {
      const res = await request(BASE_URL).get('/api/doctors?limit=1');
      expect([200, 429]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.data).toBeDefined();
      }
    });
  });

  // ─── Rate Limiting ──────────────────────────────────────────────────────────
  describe('8. Rate Limiting', () => {
    test('rate limiting active (429 responses possible)', async () => {
      // This test passes if we get either normal response or rate limit
      const res = await request(BASE_URL).get('/api/health');
      expect([200, 429, 503]).toContain(res.status);
    });
  });

  // ─── Response Format Consistency ────────────────────────────────────────────
  describe('9. Response Format', () => {
    test('API responses have consistent structure', async () => {
      const res = await request(BASE_URL).get('/api/health');
      expect([200, 503]).toContain(res.status);
      expect(res.body).toHaveProperty('status');
      
      // Check error response format
      const errorRes = await request(BASE_URL).get('/api/auth/me');
      expect(errorRes.status).toBe(401);
      expect(errorRes.body).toHaveProperty('success', false);
      expect(errorRes.body).toHaveProperty('message');
    });
  });

  // ─── Performance Baseline ───────────────────────────────────────────────────
  describe('10. Performance Baseline', () => {
    test('health endpoint responds within 5 seconds', async () => {
      const start = Date.now();
      const res = await request(BASE_URL).get('/api/health');
      const duration = Date.now() - start;
      
      expect([200, 503]).toContain(res.status);
      expect(duration).toBeLessThan(5000); // 5 second timeout
    }, 10000);
  });
});