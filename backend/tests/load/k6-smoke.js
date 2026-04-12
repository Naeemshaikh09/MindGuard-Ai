/**
 * Phase 7 — Performance & Load Testing: Smoke Test
 * PDF: "100 users, 500 users, 1000 users simultaneous"
 * Run: k6 run tests/load/k6-smoke.js
 * Purpose: Quick sanity check — 1 user, 1 minute, verify all endpoints respond
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

// Custom metrics
const errorRate = new Rate('error_rate');
const apiLatency = new Trend('api_latency');

export const options = {
  vus: 1,
  duration: '1m',
  thresholds: {
    http_req_duration: ['p(95)<2000'],  // 95% of requests under 2s
    http_req_failed: ['rate<0.01'],     // less than 1% failures
    error_rate: ['rate<0.05'],
  },
};

export default function () {
  // 1. Health check
  const health = http.get(`${BASE_URL}/api/health`);
  check(health, {
    'health: status 200': r => r.status === 200,
    'health: db connected': r => JSON.parse(r.body).db === 'connected',
    'health: response < 500ms': r => r.timings.duration < 500,
  });
  apiLatency.add(health.timings.duration, { endpoint: 'health' });
  errorRate.add(health.status !== 200);

  sleep(0.5);

  // 2. Doctor listing (public, no auth)
  const doctors = http.get(`${BASE_URL}/api/doctors`);
  check(doctors, {
    'doctors: status 200': r => r.status === 200,
    'doctors: has data': r => JSON.parse(r.body).data !== undefined,
    'doctors: response < 1s': r => r.timings.duration < 1000,
  });
  apiLatency.add(doctors.timings.duration, { endpoint: 'doctors' });
  errorRate.add(doctors.status !== 200);

  sleep(0.5);

  // 3. Auth — register + login
  const ts = Date.now();
  const user = {
    displayName: `k6smoke${ts.toString().slice(-6)}`,
    password: 'K6Test123!',
    avatar: '🦋',
    ageGroup: '18-24',
    gender: 'prefer_not_to_say',
  };

  const register = http.post(`${BASE_URL}/api/auth/register`,
    JSON.stringify(user),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(register, {
    'register: status 201': r => r.status === 201,
    'register: has token': r => JSON.parse(r.body).data?.token !== undefined,
    'register: response < 2s': r => r.timings.duration < 2000,
  });
  apiLatency.add(register.timings.duration, { endpoint: 'register' });

  const token = JSON.parse(register.body).data?.token;
  if (!token) return;

  sleep(0.5);

  // 4. Get dashboard
  const dashboard = http.get(`${BASE_URL}/api/analytics/dashboard`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  check(dashboard, {
    'dashboard: status 200': r => r.status === 200,
    'dashboard: has user': r => JSON.parse(r.body).data?.user !== undefined,
    'dashboard: response < 1.5s': r => r.timings.duration < 1500,
  });
  apiLatency.add(dashboard.timings.duration, { endpoint: 'dashboard' });

  sleep(0.5);

  // 5. Cleanup
  http.del(`${BASE_URL}/api/auth/account`, null, {
    headers: { Authorization: `Bearer ${token}` },
  });

  sleep(1);
}
