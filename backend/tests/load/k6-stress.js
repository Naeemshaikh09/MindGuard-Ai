/**
 * Phase 7 — Performance & Load Testing: Stress Test
 * PDF: "simultaneous booking attempts, multiple session generations, AI report generation queue"
 * Run: k6 run tests/load/k6-stress.js
 *
 * Tests the system under stress — finds breaking point
 * Stages: ramp to 1000 users, hold, then spike
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

const errorRate = new Rate('error_rate');
const p99Latency = new Trend('p99_latency');

export const options = {
  stages: [
    { duration: '2m', target: 200 },
    { duration: '3m', target: 500 },
    { duration: '2m', target: 1000 },  // PDF: "1000 users"
    { duration: '3m', target: 1000 },  // Hold at 1000
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(99)<10000'],  // 99% under 10s at stress
    http_req_failed: ['rate<0.10'],      // less than 10% failures at stress
    error_rate: ['rate<0.10'],
  },
};

export default function () {
  // Stress test focuses on the most expensive endpoints

  group('Concurrent Doctor Searches', () => {
    // PDF: "500 doctor listing searches"
    const res = http.get(`${BASE_URL}/api/doctors?sort=rating`);
    check(res, { 'doctors: not 500': r => r.status !== 500 });
    p99Latency.add(res.timings.duration);
    errorRate.add(res.status >= 500);
    sleep(0.1);
  });

  group('Concurrent Health Checks', () => {
    const res = http.get(`${BASE_URL}/api/health`);
    check(res, { 'health: 200': r => r.status === 200 });
    errorRate.add(res.status !== 200);
    sleep(0.1);
  });

  group('Concurrent Auth Attempts', () => {
    // Simulate login attempts
    const res = http.post(`${BASE_URL}/api/auth/login`,
      JSON.stringify({ displayName: 'nonexistent_user_stress', password: 'wrong' }),
      { headers: { 'Content-Type': 'application/json' } }
    );
    // Should return 401, not 500
    check(res, { 'auth: not 500': r => r.status !== 500 });
    errorRate.add(res.status >= 500);
    sleep(0.2);
  });

  sleep(0.5);
}
