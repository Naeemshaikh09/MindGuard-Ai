/**
 * Basic Load Test (No Redis Required)
 * Tests public endpoints that don't require Redis
 * Run: k6 run tests/load/k6-basic.js
 * 
 * Purpose: Test basic server performance without Redis dependencies
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

// Custom metrics
const errorRate = new Rate('error_rate');
const healthLatency = new Trend('health_latency');
const doctorListLatency = new Trend('doctor_list_latency');

export const options = {
  stages: [
    { duration: '30s', target: 10 },   // Ramp to 10 users
    { duration: '1m', target: 10 },    // Hold 10 users
    { duration: '30s', target: 50 },   // Ramp to 50 users
    { duration: '1m', target: 50 },    // Hold 50 users
    { duration: '30s', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000', 'p(99)<5000'],
    http_req_failed: ['rate<0.05'],
    error_rate: ['rate<0.05'],
    'health_latency': ['p(95)<500'],
    'doctor_list_latency': ['p(95)<1000'],
  },
};

export default function () {
  // Test 1: Health check (no Redis required)
  const health = http.get(`${BASE_URL}/api/health`);
  check(health, {
    'health: status 200': r => r.status === 200,
    'health: has status': r => r.body.includes('"status"'),
    'health: response < 1s': r => r.timings.duration < 1000,
  });
  healthLatency.add(health.timings.duration);
  errorRate.add(health.status !== 200);

  sleep(0.5);

  // Test 2: Doctor listing (public endpoint)
  const doctors = http.get(`${BASE_URL}/api/doctors`);
  check(doctors, {
    'doctors: status 200': r => r.status === 200,
    'doctors: has data': r => r.body.includes('"doctors"') || r.body.includes('"data"'),
    'doctors: response < 2s': r => r.timings.duration < 2000,
  });
  doctorListLatency.add(doctors.timings.duration);
  errorRate.add(doctors.status !== 200);

  sleep(0.5);

  // Test 3: Doctor filtering
  const filtered = http.get(`${BASE_URL}/api/doctors?category=counselor`);
  check(filtered, {
    'filtered doctors: status 200': r => r.status === 200,
    'filtered doctors: response < 2s': r => r.timings.duration < 2000,
  });
  errorRate.add(filtered.status !== 200);

  sleep(0.5);

  // Test 4: Doctor search
  const search = http.get(`${BASE_URL}/api/doctors?search=therapy`);
  check(search, {
    'search: status 200': r => r.status === 200,
    'search: response < 2s': r => r.timings.duration < 2000,
  });
  errorRate.add(search.status !== 200);

  sleep(1);
}

export function handleSummary(data) {
  const passed = data.metrics.checks.values.passes;
  const failed = data.metrics.checks.values.fails;
  const total = passed + failed;
  const passRate = ((passed / total) * 100).toFixed(2);

  console.log('\n' + '='.repeat(80));
  console.log('BASIC LOAD TEST SUMMARY (No Redis)');
  console.log('='.repeat(80));
  console.log(`Total Checks: ${total}`);
  console.log(`Passed: ${passed} (${passRate}%)`);
  console.log(`Failed: ${failed} (${(100 - passRate).toFixed(2)}%)`);
  console.log('='.repeat(80));

  if (passRate >= 95) {
    console.log('✅ PASS: Server performance is excellent without Redis');
    console.log('📝 Next Step: Set up Redis and run full load tests');
    console.log('📖 See: REDIS-SETUP-GUIDE.md');
  } else if (passRate >= 80) {
    console.log('⚠️  WARNING: Some performance issues detected');
    console.log('📝 Review error logs and optimize before adding Redis');
  } else {
    console.log('❌ FAIL: Significant performance issues');
    console.log('📝 Fix server issues before proceeding with Redis setup');
  }
  console.log('='.repeat(80) + '\n');

  return {
    'stdout': JSON.stringify(data, null, 2),
  };
}
