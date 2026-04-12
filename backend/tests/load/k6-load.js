/**
 * Phase 7 — Performance & Load Testing: Full Load Test
 * PDF: "100 users, 500 users, 1000 users simultaneous"
 * Run: k6 run tests/load/k6-load.js
 * Run with 500 users: k6 run --vus 500 --duration 5m tests/load/k6-load.js
 *
 * Stages:
 *   0→100 users in 2min (ramp up)
 *   100 users for 5min (sustained load)
 *   100→500 users in 2min (peak load)
 *   500 users for 3min (peak sustained)
 *   500→0 in 1min (ramp down)
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

// Custom metrics
const errorRate = new Rate('error_rate');
const loginLatency = new Trend('login_latency');
const dashboardLatency = new Trend('dashboard_latency');
const doctorListLatency = new Trend('doctor_list_latency');
const chatLatency = new Trend('chat_latency');
const registrationErrors = new Counter('registration_errors');

export const options = {
  stages: [
    { duration: '2m', target: 100 },   // Ramp to 100 users
    { duration: '5m', target: 100 },   // Hold 100 users
    { duration: '2m', target: 500 },   // Ramp to 500 users (peak)
    { duration: '3m', target: 500 },   // Hold 500 users
    { duration: '1m', target: 0 },     // Ramp down
  ],
  thresholds: {
    // PDF: "API response time" — 95% under 2s
    http_req_duration: ['p(95)<2000', 'p(99)<5000'],
    // PDF: "failure recovery" — less than 5% failures
    http_req_failed: ['rate<0.05'],
    error_rate: ['rate<0.05'],
    // Specific endpoint thresholds
    'login_latency': ['p(95)<1500'],
    'dashboard_latency': ['p(95)<2000'],
    'doctor_list_latency': ['p(95)<1000'],
  },
};

// Shared token pool (pre-registered users)
const SHARED_USERS = [];

export function setup() {
  // Pre-register 10 shared users for load testing
  const users = [];
  for (let i = 0; i < 10; i++) {
    const user = {
      displayName: `k6load${i}${Date.now().toString().slice(-4)}`,
      password: 'K6Load123!',
      avatar: '🦋',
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
        password: user.password,
      });
    }
  }
  return { users };
}

export default function (data) {
  const users = data.users || [];
  const user = users[Math.floor(Math.random() * Math.max(users.length, 1))];

  // ─── Group 1: Public endpoints (no auth) ─────────────────────────────────
  group('Public Endpoints', () => {
    // Health check
    const health = http.get(`${BASE_URL}/api/health`);
    check(health, { 'health 200': r => r.status === 200 });
    errorRate.add(health.status !== 200);

    sleep(0.3);

    // Doctor listing — PDF: "500 doctor listing searches"
    const doctors = http.get(`${BASE_URL}/api/doctors`);
    check(doctors, {
      'doctors 200': r => r.status === 200,
      'doctors has data': r => r.body.includes('"doctors"'),
    });
    doctorListLatency.add(doctors.timings.duration);
    errorRate.add(doctors.status !== 200);

    sleep(0.3);

    // Doctor filter
    const filtered = http.get(`${BASE_URL}/api/doctors?category=counselor`);
    check(filtered, { 'filtered doctors 200': r => r.status === 200 });
  });

  sleep(0.5);

  // ─── Group 2: Auth endpoints ──────────────────────────────────────────────
  group('Auth Endpoints', () => {
    if (!user) return;

    // Login — PDF: "login speed"
    const login = http.post(`${BASE_URL}/api/auth/login`,
      JSON.stringify({ displayName: user.displayName, password: user.password }),
      { headers: { 'Content-Type': 'application/json' } }
    );
    check(login, {
      'login 200': r => r.status === 200,
      'login has token': r => r.body.includes('"token"'),
    });
    loginLatency.add(login.timings.duration);
    errorRate.add(login.status !== 200);

    const freshToken = login.status === 200 ? JSON.parse(login.body).data?.token : user.token;
    if (!freshToken) return;

    sleep(0.3);

    // Dashboard — PDF: "dashboard load speed"
    const dashboard = http.get(`${BASE_URL}/api/analytics/dashboard`, {
      headers: { Authorization: `Bearer ${freshToken}` },
    });
    check(dashboard, {
      'dashboard 200': r => r.status === 200,
      'dashboard has user': r => r.body.includes('"user"'),
    });
    dashboardLatency.add(dashboard.timings.duration);
    errorRate.add(dashboard.status !== 200);
  });

  sleep(0.5);

  // ─── Group 3: Assessment ──────────────────────────────────────────────────
  group('Assessment Endpoints', () => {
    if (!user?.token) return;

    const history = http.get(`${BASE_URL}/api/assessment/history`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    check(history, { 'assessment history 200': r => r.status === 200 });
    errorRate.add(history.status !== 200);
  });

  sleep(0.5);

  // ─── Group 4: Notifications ───────────────────────────────────────────────
  group('Notification Endpoints', () => {
    if (!user?.token) return;

    // PDF: "many notifications"
    const notifs = http.get(`${BASE_URL}/api/notifications`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    check(notifs, { 'notifications 200': r => r.status === 200 });
    errorRate.add(notifs.status !== 200);
  });

  // ─── Group 5: Booking Endpoints ───────────────────────────────────────────
  group('Booking Endpoints', () => {
    if (!user?.token) return;

    // My bookings list
    const myBookings = http.get(`${BASE_URL}/api/bookings/my`, {
      headers: { Authorization: `Bearer ${user.token}` },
    });
    check(myBookings, {
      'my bookings 200': r => r.status === 200,
      'my bookings has array': r => r.body.includes('"bookings"'),
    });
    errorRate.add(myBookings.status !== 200);

    sleep(0.3);

    // Check slot availability (public-ish endpoint)
    const slotCheck = http.get(
      `${BASE_URL}/api/bookings/check-slot?doctorId=000000000000000000000000&date=2099-01-01&time=10:00`,
      { headers: { Authorization: `Bearer ${user.token}` } }
    );
    // 400 = invalid doctorId (expected), 200 = valid response
    check(slotCheck, { 'slot check not 500': r => r.status !== 500 });
  });

  sleep(1);
}

export function teardown(data) {
  // Cleanup pre-registered users
  const users = data.users || [];
  for (const user of users) {
    if (user.token) {
      http.del(`${BASE_URL}/api/auth/account`, null, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
    }
  }
}
