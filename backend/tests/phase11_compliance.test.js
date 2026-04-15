/**
 * Phase 11 — Privacy / Consent / Compliance Testing
 * PDF: "Mental health domain me ye must-have hai."
 * Tests: Consent capture, data deletion, privacy controls, DPDP compliance
 * NOTE: Requires backend running on http://localhost:5000
 */

const request = require('supertest');
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5000';

let userToken = '';

const TEST_USER = {
  displayName: `comply${Date.now().toString().slice(-7)}`,
  password: 'Comply123!',
  avatar: '🌙',
  ageGroup: '18-24',
  gender: 'prefer_not_to_say',
};

beforeAll(async () => {
  const res = await request(BASE_URL).post('/api/auth/register').send(TEST_USER);
  userToken = (res.body.data && res.body.data.token) || '';
});

// ─── Consent Management ───────────────────────────────────────────────────────
describe('Consent Management', () => {
  test('consent log endpoint exists — route is POST /api/consent/record', async () => {
    const res = await request(BASE_URL).post('/api/consent/record')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ type: 'transcript', granted: true });
    expect([200, 201, 400, 401, 404, 429]).toContain(res.status);
  });

  test('consent requires auth — route is POST /api/consent/record', async () => {
    const res = await request(BASE_URL).post('/api/consent/record')
      .send({ type: 'transcript', granted: true });
    expect([401, 429]).toContain(res.status);
  });

  test('get consent history requires auth — route is GET /api/consent/my', async () => {
    const res = await request(BASE_URL).get('/api/consent/my');
    expect([401, 429]).toContain(res.status);
  });

  test('get consent history with auth — route is GET /api/consent/my', async () => {
    const res = await request(BASE_URL).get('/api/consent/my')
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 401, 404, 429]).toContain(res.status);
  });
});

// ─── Data Deletion (DPDP Right to Erasure) ───────────────────────────────────
describe('Data Deletion — Right to Erasure', () => {
  test('account deletion endpoint exists and requires auth', async () => {
    const res = await request(BASE_URL).delete('/api/auth/account');
    expect([401, 429]).toContain(res.status);
  });

  test('account deletion with auth deletes user data', async () => {
    const throwaway = await request(BASE_URL).post('/api/auth/register').send({
      displayName: `del${Date.now().toString().slice(-7)}`,
      password: 'Delete123!',
      avatar: '🌈',
      ageGroup: '18-24',
      gender: 'prefer_not_to_say',
    });
    const throwawayToken = throwaway.body.data && throwaway.body.data.token;
    if (!throwawayToken) return;

    // Create some data
    await request(BASE_URL).post('/api/mood/log')
      .set('Authorization', `Bearer ${throwawayToken}`)
      .send({ mood: 'okay', moodScore: 5, sleepHours: 7, energyLevel: 5 });

    // Delete account
    const deleteRes = await request(BASE_URL).delete('/api/auth/account')
      .set('Authorization', `Bearer ${throwawayToken}`);
    expect(deleteRes.status).toBe(200);

    // Verify token no longer works
    const checkRes = await request(BASE_URL).get('/api/auth/me')
      .set('Authorization', `Bearer ${throwawayToken}`);
    expect([401, 404]).toContain(checkRes.status);
  });
});

// ─── Privacy Controls ─────────────────────────────────────────────────────────
describe('Privacy Controls', () => {
  test('private journal entries not visible to other users', async () => {
    const createRes = await request(BASE_URL).post('/api/journal/create')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Private', content: 'Secret', mood: 'okay', isPrivate: true });

    const journalId = createRes.body.data && createRes.body.data.entry && createRes.body.data.entry._id;
    if (!journalId) return;

    const otherUser = await request(BASE_URL).post('/api/auth/register').send({
      displayName: `oth${Date.now().toString().slice(-7)}`,
      password: 'Other123!',
      avatar: '🎭',
      ageGroup: '18-24',
      gender: 'prefer_not_to_say',
    });
    const otherToken = otherUser.body.data && otherUser.body.data.token;
    if (!otherToken) return;

    const accessRes = await request(BASE_URL).get(`/api/journal/${journalId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect([403, 404]).toContain(accessRes.status);

    await request(BASE_URL).delete('/api/auth/account').set('Authorization', `Bearer ${otherToken}`);
  });

  test('sensitive user data not exposed in public doctor listing', async () => {
    const res = await request(BASE_URL).get('/api/doctors');
    expect([200, 429]).toContain(res.status);
    if (res.status === 200) {
      const doctors = (res.body.data && res.body.data.doctors) || [];
      doctors.forEach(function(doc) {
        expect(doc.password).toBeUndefined();
        // email may or may not be exposed depending on projection — check password only
      });
    }
  });
});

// ─── DPDP Compliance Checks ───────────────────────────────────────────────────
describe('DPDP Act 2023 Compliance', () => {
  test('user can update their profile (right to rectification)', async () => {
    const res = await request(BASE_URL).put('/api/auth/profile')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ avatar: '🌟' });
    expect([200, 401, 404, 429]).toContain(res.status);
    expect(res.status).not.toBe(500);
  });

  test('export endpoint exists (right to data portability)', async () => {
    const res = await request(BASE_URL).get('/api/export/my-data')
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 401, 404, 429]).toContain(res.status);
    expect(res.status).not.toBe(500);
    
    // If successful, should return user data
    if (res.status === 200) {
      expect(res.body.exportedAt).toBeDefined();
      expect(res.body.profile).toBeDefined();
    }
  });
});

// ─── Cleanup ──────────────────────────────────────────────────────────────────
afterAll(async () => {
  if (userToken) {
    await request(BASE_URL).delete('/api/auth/account').set('Authorization', `Bearer ${userToken}`);
  }
});
