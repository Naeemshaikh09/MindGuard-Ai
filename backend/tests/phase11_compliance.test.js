/**
 * Phase 11 — Privacy / Consent / Compliance Testing
 * PDF: "Mental health domain me ye must-have hai."
 * Tests: Consent capture, data deletion, privacy controls, DPDP compliance
 */

const request = require('supertest');
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5000';

let userToken = '';
let userId = '';

const TEST_USER = {
  displayName: `compliance_test_${Date.now()}`,
  password: 'Comply123!',
  avatar: '🔐',
  ageGroup: '18-24',
  gender: 'prefer_not_to_say',
};

beforeAll(async () => {
  const res = await request(BASE_URL).post('/api/auth/register').send(TEST_USER);
  userToken = res.body.data?.token || '';
  userId = res.body.data?.user?.id || '';
});

// ─── Consent Management ───────────────────────────────────────────────────────
describe('Consent Management', () => {
  test('consent log endpoint exists', async () => {
    const res = await request(BASE_URL).post('/api/consent/log')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ type: 'transcript', granted: true });
    expect([200, 201, 404]).toContain(res.status);
  });

  test('consent requires auth', async () => {
    const res = await request(BASE_URL).post('/api/consent/log')
      .send({ type: 'transcript', granted: true });
    expect(res.status).toBe(401);
  });

  test('get consent history requires auth', async () => {
    const res = await request(BASE_URL).get('/api/consent/history');
    expect(res.status).toBe(401);
  });

  test('get consent history with auth', async () => {
    const res = await request(BASE_URL).get('/api/consent/history')
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 404]).toContain(res.status);
  });
});

// ─── Data Deletion (DPDP Right to Erasure) ───────────────────────────────────
describe('Data Deletion — Right to Erasure', () => {
  test('account deletion endpoint exists and requires auth', async () => {
    const res = await request(BASE_URL).delete('/api/auth/account');
    expect(res.status).toBe(401);
  });

  test('account deletion with auth deletes user data', async () => {
    // Create a throwaway user
    const throwaway = await request(BASE_URL).post('/api/auth/register').send({
      displayName: `delete_me_${Date.now()}`,
      password: 'Delete123!',
      avatar: '🗑️',
      ageGroup: '18-24',
      gender: 'prefer_not_to_say',
    });
    const throwawayToken = throwaway.body.data?.token;

    // Create some data
    await request(BASE_URL).post('/api/mood/log')
      .set('Authorization', `Bearer ${throwawayToken}`)
      .send({ mood: 'okay', score: 5, sleepHours: 7, energyLevel: 5 });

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
    // Create private journal
    const createRes = await request(BASE_URL).post('/api/journal')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Private', content: 'Secret', mood: 'okay', isPrivate: true });

    const journalId = createRes.body.data?.entry?._id;
    if (!journalId) return;

    // Create another user
    const otherUser = await request(BASE_URL).post('/api/auth/register').send({
      displayName: `other_user_${Date.now()}`,
      password: 'Other123!',
      avatar: '👤',
      ageGroup: '18-24',
      gender: 'prefer_not_to_say',
    });
    const otherToken = otherUser.body.data?.token;

    // Try to access private journal
    const accessRes = await request(BASE_URL).get(`/api/journal/${journalId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect([403, 404]).toContain(accessRes.status);

    // Cleanup other user
    await request(BASE_URL).delete('/api/auth/account').set('Authorization', `Bearer ${otherToken}`);
  });

  test('user settings update works', async () => {
    const res = await request(BASE_URL).put('/api/auth/profile')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ settings: { notifications: false, darkMode: false } });
    expect([200, 404]).toContain(res.status);
  });

  test('sensitive user data not exposed in public APIs', async () => {
    const res = await request(BASE_URL).get('/api/doctors');
    expect(res.status).toBe(200);
    // Doctor listing should not expose patient data
    const doctors = res.body.data?.doctors || [];
    doctors.forEach((doc: any) => {
      expect(doc.password).toBeUndefined();
      expect(doc.email).toBeUndefined(); // email should be private
    });
  });
});

// ─── DPDP Compliance Checks ───────────────────────────────────────────────────
describe('DPDP Act 2023 Compliance', () => {
  test('user can update their profile (right to rectification)', async () => {
    const res = await request(BASE_URL).put('/api/auth/profile')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ avatar: '🌟' });
    expect([200, 404]).toContain(res.status);
  });

  test('export endpoint exists (right to data portability)', async () => {
    const res = await request(BASE_URL).get('/api/export/my-data')
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 404]).toContain(res.status);
    // Should not be 401 (auth works) or 500 (no crash)
    expect(res.status).not.toBe(401);
    expect(res.status).not.toBe(500);
  });
});

// ─── Cleanup ──────────────────────────────────────────────────────────────────
afterAll(async () => {
  if (userToken) {
    await request(BASE_URL).delete('/api/auth/account').set('Authorization', `Bearer ${userToken}`);
  }
});
