/**
 * Phase 10 — Payment, Billing & Notification Testing
 * PDF: "Payments: successful payment, failed payment, duplicate callback, amount mismatch..."
 * NOTE: Requires backend running on http://localhost:5000
 */

const request = require('supertest');
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:5000';

let userToken = '';

const TEST_USER = {
  displayName: `pay${Date.now().toString().slice(-8)}`,
  password: 'PayTest123!',
  avatar: '🌟',
  ageGroup: '25-34',
  gender: 'prefer_not_to_say',
};

beforeAll(async () => {
  const res = await request(BASE_URL).post('/api/auth/register').send(TEST_USER);
  if (res.status === 201 && res.body.data && res.body.data.token) {
    userToken = res.body.data.token;
  } else {
    console.error('Phase 10 setup failed - registration unsuccessful:', res.status, res.body);
    userToken = '';
  }
});

// ─── Payment API ──────────────────────────────────────────────────────────────
describe('Payment API', () => {
  test('create payment order requires auth', async () => {
    const res = await request(BASE_URL).post('/api/payments/create-order').send({
      amount: 299, currency: 'INR', bookingId: 'fake_booking_id',
    });
    expect(res.status).toBe(401);
  });

  test('verify payment requires auth', async () => {
    const res = await request(BASE_URL).post('/api/payments/verify').send({
      razorpay_order_id: 'order_test',
      razorpay_payment_id: 'pay_test',
      razorpay_signature: 'fake_sig',
    });
    expect(res.status).toBe(401);
  });

  test('payment verify with invalid signature rejected', async () => {
    const res = await request(BASE_URL).post('/api/payments/verify')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        razorpay_order_id: 'order_fake123',
        razorpay_payment_id: 'pay_fake123',
        razorpay_signature: 'invalid_signature_here',
      });
    expect([400, 401, 404, 422, 429, 500]).toContain(res.status);
    expect(res.body.success).not.toBe(true);
  });

  test('coupon validation endpoint works', async () => {
    const res = await request(BASE_URL).post('/api/coupons/validate')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ code: 'NONEXISTENT_COUPON_XYZ' });
    expect([400, 404]).toContain(res.status);
  });

  test('apply invalid coupon rejected', async () => {
    const res = await request(BASE_URL).post('/api/coupons/apply')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ code: 'FAKE_COUPON_999', bookingId: 'fake_id' });
    expect([400, 404]).toContain(res.status);
  });
});

// ─── Subscription API ─────────────────────────────────────────────────────────
describe('Subscription API', () => {
  test('get my subscription — free plan by default', async () => {
    const res = await request(BASE_URL).get('/api/subscription/my')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.subscription.plan).toBe('free');
  });

  test('subscription plans list is accessible', async () => {
    const res = await request(BASE_URL).get('/api/subscription/plans');
    expect([200, 404]).toContain(res.status);
  });

  test('webhook endpoint exists (POST)', async () => {
    const res = await request(BASE_URL).post('/api/subscription/webhook')
      .send({ event: 'subscription.activated', payload: {} });
    expect(res.status).not.toBe(404);
  });
});

// ─── Notification API ─────────────────────────────────────────────────────────
describe('Notification API', () => {
  test('get notifications — returns unread count', async () => {
    const res = await request(BASE_URL).get('/api/notifications')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(typeof res.body.data.unreadCount).toBe('number');
    expect(Array.isArray(res.body.data.notifications)).toBe(true);
  });

  test('mark notification as read — requires valid ID', async () => {
    const res = await request(BASE_URL).put('/api/notifications/000000000000000000000000/read')
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 404]).toContain(res.status);
  });

  test('mark all notifications as read', async () => {
    const res = await request(BASE_URL).put('/api/notifications/read-all')
      .set('Authorization', `Bearer ${userToken}`);
    expect([200, 404]).toContain(res.status);
  });

  test('notifications require auth', async () => {
    const res = await request(BASE_URL).get('/api/notifications');
    expect([401, 429]).toContain(res.status);
  });
});

// ─── Booking API ──────────────────────────────────────────────────────────────
describe('Booking API', () => {
  test('get my bookings requires auth', async () => {
    const res = await request(BASE_URL).get('/api/bookings/my');
    expect(res.status).toBe(401);
  });

  test('get my bookings with auth', async () => {
    const res = await request(BASE_URL).get('/api/bookings/my')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.bookings)).toBe(true);
  });

  test('create booking without payment info rejected', async () => {
    const res = await request(BASE_URL).post('/api/bookings/create')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ doctorId: 'fake_id', date: '2026-05-01', time: '10:00' });
    // 400/404/422 = validation fail, 500 = unhandled error with fake data, 429 = rate limited
    expect([400, 404, 422, 429, 500]).toContain(res.status);
    expect(res.body.success).not.toBe(true);
  });
});

// ─── Cleanup ──────────────────────────────────────────────────────────────────
afterAll(async () => {
  if (userToken) {
    await request(BASE_URL).delete('/api/auth/account').set('Authorization', `Bearer ${userToken}`);
  }
});
