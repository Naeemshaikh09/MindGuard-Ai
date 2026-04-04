/**
 * Phase 7 — Performance & Load Testing: Booking Spike Test
 * PDF: "simultaneous booking attempts, peak booking hour"
 * Run: k6 run tests/load/k6-booking-spike.js
 *
 * Simulates peak booking hour — many users trying to book at the same time
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

const bookingAttempts = new Counter('booking_attempts');
const bookingErrors = new Counter('booking_errors');
const duplicateBlocked = new Counter('duplicate_blocked');
const errorRate = new Rate('error_rate');

export const options = {
  scenarios: {
    peak_booking: {
      executor: 'ramping-vus',
      stages: [
        { duration: '30s', target: 50 },
        { duration: '2m', target: 50 },
        { duration: '30s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<3000'],
    // Note: http_req_failed will be high if no doctors seeded — that's expected
    // Run: node utils/seedDoctors.js first to seed test doctors
  },
};

export function setup() {
  // Register test users
  const users = [];
  for (let i = 0; i < 5; i++) {
    const user = {
      displayName: `k6book${i}${Date.now().toString().slice(-4)}`,
      password: 'K6Book123!',
      avatar: '🌟',
      ageGroup: '18-24',
      gender: 'prefer_not_to_say',
    };
    const res = http.post(`${BASE_URL}/api/auth/register`,
      JSON.stringify(user),
      { headers: { 'Content-Type': 'application/json' } }
    );
    if (res.status === 201) {
      users.push({
        token: JSON.parse(res.body).data.token,
        displayName: user.displayName,
      });
    }
  }

  // Get a doctor ID for booking
  const doctorsRes = http.get(`${BASE_URL}/api/doctors`);
  const doctors = JSON.parse(doctorsRes.body).data?.doctors || [];
  const doctorId = doctors.length > 0 ? doctors[0]?._id : null;

  if (!doctorId) {
    console.warn('No doctors found in DB — booking spike test will skip booking attempts. Seed doctors first with: node utils/seedDoctors.js');
  }

  return { users, doctorId };
}

export default function (data) {
  const users = data.users || [];
  const doctorId = data.doctorId;
  const user = users[Math.floor(Math.random() * Math.max(users.length, 1))];

  if (!user?.token || !doctorId) {
    sleep(1);
    return;
  }

  group('Booking Flow Under Load', () => {
    // 1. Check doctor slots
    const slots = http.get(`${BASE_URL}/api/doctors/${doctorId}/slots`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    check(slots, { 'slots: not 500': r => r.status !== 500 });
    errorRate.add(slots.status >= 500);

    sleep(0.3);

    // 2. Attempt booking (will fail without payment — that's expected)
    bookingAttempts.add(1);
    const booking = http.post(`${BASE_URL}/api/bookings/create`,
      JSON.stringify({
        doctorId,
        date: '2026-06-01',
        time: '10:00',
        duration: 30,
        sessionMode: 'video',
      }),
      { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` } }
    );

    // Should not return 500 (server error)
    check(booking, { 'booking: not 500': r => r.status !== 500 });
    if (booking.status >= 500) bookingErrors.add(1);
    if (booking.status === 409) duplicateBlocked.add(1); // Duplicate booking blocked
    errorRate.add(booking.status >= 500);

    sleep(0.5);

    // 3. Check my bookings
    const myBookings = http.get(`${BASE_URL}/api/bookings/my`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    check(myBookings, { 'my bookings: 200': r => r.status === 200 });
  });

  sleep(1);
}

export function teardown(data) {
  const users = data.users || [];
  for (const user of users) {
    if (user.token) {
      http.del(`${BASE_URL}/api/auth/account`, null, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
    }
  }
}
