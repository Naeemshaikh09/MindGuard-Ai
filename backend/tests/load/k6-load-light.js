/**
 * Phase 7 — Performance & Load Testing: Light Load Test (No Redis Required)
 * Optimized for testing without Redis infrastructure
 * Run: k6 run tests/load/k6-load-light.js
 *
 * This test focuses on endpoints that don't require Redis:
 * - Public endpoints (health, doctor listings)
 * - Database performance
 * - API response times
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

// Custom metrics
const errorRate = new Rate('error_rate');
const healthLatency = new Trend('health_latency');
const doctorListLatency = new Trend('doctor_list_latency');
const apiErrors = new Counter('api_errors');

export const options = {
  stages: [
    { duration: '30s', target: 10 },   // Ramp to 10 users
    { duration: '1m', target: 10 },    // Hold 10 users
    { duration: '30s', target: 25 },   // Ramp to 25 users
    { duration: '1m', target: 25 },    // Hold 25 users
    { duration: '30s', target: 0 },    // Ramp down
  ],
  thresholds: {
    // Response time thresholds
    http_req_duration: ['p(95)<2000', 'p(99)<5000'],
    // Error rate threshold (relaxed for no-Redis testing)
    http_req_failed: ['rate<0.10'],  // Allow 10% failures without Redis
    error_rate: ['rate<0.10'],
    // Specific endpoint thresholds
    'health_latency': ['p(95)<1000'],
    'doctor_list_latency': ['p(95)<2000'],
  },
};

export default function () {
  // ─── Group 1: Health Check ────────────────────────────────────────────────
  group('Health Endpoint', () => {
    const health = http.get(`${BASE_URL}/api/health`);
    const healthOk = check(health, {
      'health: status 200': r => r.status === 200,
      'health: has db status': r => r.body.includes('db'),
      'health: response < 1s': r => r.timings.duration < 1000,
    });
    
    healthLatency.add(health.timings.duration);
    errorRate.add(!healthOk);
    if (!healthOk) apiErrors.add(1);
  });

  sleep(0.5);

  // ─── Group 2: Doctor Listings (Public) ────────────────────────────────────
  group('Doctor Listings', () => {
    // Get all doctors
    const doctors = http.get(`${BASE_URL}/api/doctors`);
    const doctorsOk = check(doctors, {
      'doctors: status 200': r => r.status === 200,
      'doctors: has data': r => r.body.includes('doctors'),
      'doctors: response < 2s': r => r.timings.duration < 2000,
    });
    
    doctorListLatency.add(doctors.timings.duration);
    errorRate.add(!doctorsOk);
    if (!doctorsOk) apiErrors.add(1);

    sleep(0.3);

    // Filter by category
    const filtered = http.get(`${BASE_URL}/api/doctors?category=counselor`);
    check(filtered, {
      'filtered doctors: status 200': r => r.status === 200,
    });

    sleep(0.3);

    // Filter by language
    const byLanguage = http.get(`${BASE_URL}/api/doctors?language=English`);
    check(byLanguage, {
      'doctors by language: status 200': r => r.status === 200,
    });
  });

  sleep(0.5);

  // ─── Group 3: Assessment (Public) ──────────────────────────────────────────
  group('Assessment Endpoints', () => {
    // Get assessment questions (public endpoint)
    const questions = http.get(`${BASE_URL}/api/assessment/questions`);
    check(questions, {
      'assessment questions: not 500': r => r.status !== 500,
    });
  });

  sleep(1);
}

export function teardown(data) {
  console.log('Light load test completed');
  console.log('Note: This test skips Redis-dependent features (auth, OTP, rate limiting)');
  console.log('For full load testing, configure Redis and run k6-load.js');
}
