/**
 * K6 Load Test - Worker Performance
 * 
 * Tests worker queue processing under various load scenarios:
 * - Email queue high volume
 * - PDF generation concurrent requests
 * - AI queue processing
 * - Mixed workload
 * 
 * Usage:
 *   k6 run backend/tests/load/k6-worker.js
 *   k6 run --vus 50 --duration 5m backend/tests/load/k6-worker.js
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const emailJobSuccessRate = new Rate('email_job_success');
const pdfJobSuccessRate = new Rate('pdf_job_success');
const aiJobSuccessRate = new Rate('ai_job_success');
const jobEnqueueLatency = new Trend('job_enqueue_latency');
const jobCompletionLatency = new Trend('job_completion_latency');
const failedJobs = new Counter('failed_jobs');

// Test configuration
export const options = {
  scenarios: {
    // Scenario 1: Email queue stress test
    email_stress: {
      executor: 'ramping-vus',
      exec: 'emailQueueTest',
      startVUs: 0,
      stages: [
        { duration: '1m', target: 20 },  // Ramp up to 20 VUs
        { duration: '3m', target: 20 },  // Stay at 20 VUs
        { duration: '1m', target: 0 },   // Ramp down
      ],
      gracefulRampDown: '30s',
    },
    
    // Scenario 2: PDF generation load test
    pdf_load: {
      executor: 'ramping-vus',
      exec: 'pdfQueueTest',
      startVUs: 0,
      stages: [
        { duration: '1m', target: 10 },  // Ramp up to 10 VUs
        { duration: '3m', target: 10 },  // Stay at 10 VUs
        { duration: '1m', target: 0 },   // Ramp down
      ],
      gracefulRampDown: '30s',
      startTime: '30s',  // Start after email test begins
    },
    
    // Scenario 3: AI queue test
    ai_queue: {
      executor: 'ramping-vus',
      exec: 'aiQueueTest',
      startVUs: 0,
      stages: [
        { duration: '1m', target: 5 },   // Ramp up to 5 VUs
        { duration: '3m', target: 5 },   // Stay at 5 VUs
        { duration: '1m', target: 0 },   // Ramp down
      ],
      gracefulRampDown: '30s',
      startTime: '1m',  // Start after other tests
    },
    
    // Scenario 4: Worker health monitoring
    health_check: {
      executor: 'constant-vus',
      exec: 'workerHealthCheck',
      vus: 1,
      duration: '5m',
    },
  },
  
  thresholds: {
    // Email queue thresholds
    'email_job_success': ['rate>0.95'],  // 95% success rate
    'job_enqueue_latency': ['p(95)<500'], // 95% under 500ms
    
    // PDF queue thresholds
    'pdf_job_success': ['rate>0.90'],    // 90% success rate
    'job_completion_latency{job_type:pdf}': ['p(95)<30000'], // 95% under 30s
    
    // AI queue thresholds
    'ai_job_success': ['rate>0.90'],     // 90% success rate
    'job_completion_latency{job_type:ai}': ['p(95)<10000'],  // 95% under 10s
    
    // General thresholds
    'failed_jobs': ['count<100'],        // Less than 100 failed jobs total
    'http_req_duration': ['p(95)<2000'], // 95% of requests under 2s
    'http_req_failed': ['rate<0.05'],    // Less than 5% failed requests
  },
};

// Configuration
const BASE_URL = __ENV.BASE_URL || 'http://localhost:4000';
const WORKER_HEALTH_URL = __ENV.WORKER_HEALTH_URL || 'http://localhost:5001';

// Test data
const TEST_USER_EMAIL = 'loadtest@mindguard.ai';
const TEST_USER_PASSWORD = 'LoadTest123!';

let authToken = null;

// Setup function - runs once per VU
export function setup() {
  // Login to get auth token
  const loginRes = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({
    email: TEST_USER_EMAIL,
    password: TEST_USER_PASSWORD,
  }), {
    headers: { 'Content-Type': 'application/json' },
  });
  
  if (loginRes.status === 200) {
    const body = JSON.parse(loginRes.body);
    return { token: body.token };
  }
  
  console.error('Setup failed: Could not authenticate');
  return { token: null };
}

/**
 * Scenario 1: Email Queue Stress Test
 * Simulates high volume email sending (notifications, alerts, etc.)
 */
export function emailQueueTest(data) {
  if (!data.token) {
    console.error('No auth token available');
    return;
  }
  
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${data.token}`,
  };
  
  group('Email Queue - High Volume', () => {
    // Simulate various email triggers
    const emailTypes = [
      'booking_confirmation',
      'session_reminder',
      'mood_log_reminder',
      'weekly_report',
    ];
    
    const emailType = emailTypes[Math.floor(Math.random() * emailTypes.length)];
    
    const startTime = Date.now();
    
    // Trigger email (this should enqueue the job)
    const res = http.post(`${BASE_URL}/api/test/trigger-email`, JSON.stringify({
      type: emailType,
      userId: `test-user-${__VU}`,
    }), { headers });
    
    const latency = Date.now() - startTime;
    jobEnqueueLatency.add(latency);
    
    const success = check(res, {
      'email job enqueued': (r) => r.status === 200 || r.status === 201,
      'response has jobId': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.jobId !== undefined;
        } catch {
          return false;
        }
      },
    });
    
    emailJobSuccessRate.add(success);
    
    if (!success) {
      failedJobs.add(1);
      console.error(`Email job failed: ${res.status} - ${res.body}`);
    }
  });
  
  sleep(1); // 1 second between requests per VU
}

/**
 * Scenario 2: PDF Generation Load Test
 * Tests concurrent PDF report generation
 */
export function pdfQueueTest(data) {
  if (!data.token) {
    console.error('No auth token available');
    return;
  }
  
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${data.token}`,
  };
  
  group('PDF Queue - Concurrent Generation', () => {
    const startTime = Date.now();
    
    // Request PDF generation
    const enqueueRes = http.post(`${BASE_URL}/api/export/pdf-report`, JSON.stringify({
      reportType: 'full',
    }), { headers });
    
    const enqueueLatency = Date.now() - startTime;
    jobEnqueueLatency.add(enqueueLatency);
    
    const enqueueSuccess = check(enqueueRes, {
      'pdf job enqueued': (r) => r.status === 200 || r.status === 201,
      'response has jobId': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.jobId !== undefined;
        } catch {
          return false;
        }
      },
    });
    
    if (!enqueueSuccess) {
      failedJobs.add(1);
      pdfJobSuccessRate.add(false);
      console.error(`PDF enqueue failed: ${enqueueRes.status}`);
      return;
    }
    
    // Get jobId
    let jobId;
    try {
      const body = JSON.parse(enqueueRes.body);
      jobId = body.jobId;
    } catch {
      failedJobs.add(1);
      pdfJobSuccessRate.add(false);
      return;
    }
    
    // Poll for completion (max 60 seconds)
    const pollStartTime = Date.now();
    let completed = false;
    let attempts = 0;
    const maxAttempts = 30; // 30 attempts * 2s = 60s max
    
    while (!completed && attempts < maxAttempts) {
      sleep(2); // Wait 2 seconds between polls
      attempts++;
      
      const statusRes = http.get(`${BASE_URL}/api/export/pdf-report/${jobId}`, { headers });
      
      if (statusRes.status === 200) {
        try {
          const body = JSON.parse(statusRes.body);
          if (body.status === 'completed') {
            completed = true;
            const completionLatency = Date.now() - pollStartTime;
            jobCompletionLatency.add(completionLatency, { job_type: 'pdf' });
          } else if (body.status === 'failed') {
            failedJobs.add(1);
            break;
          }
        } catch {
          // Continue polling
        }
      }
    }
    
    pdfJobSuccessRate.add(completed);
    
    if (!completed) {
      console.warn(`PDF job ${jobId} did not complete within 60s`);
    }
  });
  
  sleep(5); // 5 seconds between PDF requests per VU
}

/**
 * Scenario 3: AI Queue Test
 * Tests AI processing jobs (screening, analysis)
 */
export function aiQueueTest(data) {
  if (!data.token) {
    console.error('No auth token available');
    return;
  }
  
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${data.token}`,
  };
  
  group('AI Queue - Processing Load', () => {
    const startTime = Date.now();
    
    // Trigger AI screening (forum post or chat message)
    const res = http.post(`${BASE_URL}/api/test/trigger-ai-screening`, JSON.stringify({
      content: 'This is a test message for AI screening to detect crisis keywords and sentiment analysis.',
      type: 'forum_post',
    }), { headers });
    
    const latency = Date.now() - startTime;
    jobEnqueueLatency.add(latency);
    
    const success = check(res, {
      'ai job enqueued': (r) => r.status === 200 || r.status === 201,
      'response has jobId': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.jobId !== undefined;
        } catch {
          return false;
        }
      },
    });
    
    aiJobSuccessRate.add(success);
    
    if (!success) {
      failedJobs.add(1);
      console.error(`AI job failed: ${res.status}`);
    } else {
      // Track completion time
      const completionLatency = Date.now() - startTime;
      jobCompletionLatency.add(completionLatency, { job_type: 'ai' });
    }
  });
  
  sleep(2); // 2 seconds between AI requests per VU
}

/**
 * Scenario 4: Worker Health Monitoring
 * Continuously monitors worker health during load test
 */
export function workerHealthCheck() {
  group('Worker Health Check', () => {
    const res = http.get(`${WORKER_HEALTH_URL}/health`);
    
    check(res, {
      'worker is healthy': (r) => r.status === 200,
      'worker has uptime': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.uptime !== undefined && body.uptime > 0;
        } catch {
          return false;
        }
      },
      'all queues connected': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.queues && 
                 body.queues.email === 'connected' &&
                 body.queues.report === 'connected' &&
                 body.queues.notification === 'connected' &&
                 body.queues.ai === 'connected';
        } catch {
          return false;
        }
      },
    });
  });
  
  sleep(10); // Check every 10 seconds
}

/**
 * Teardown function - runs once after all VUs complete
 */
export function teardown(data) {
  // Optional: Clean up test data, generate summary report
  console.log('Load test completed');
}

/**
 * Handle summary - custom summary output
 */
export function handleSummary(data) {
  return {
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
    'backend/tests/load/worker-load-test-results.json': JSON.stringify(data),
  };
}

// Helper function for text summary
function textSummary(data, options) {
  const indent = options.indent || '';
  const enableColors = options.enableColors || false;
  
  let summary = '\n';
  summary += `${indent}Worker Load Test Summary\n`;
  summary += `${indent}${'='.repeat(50)}\n\n`;
  
  // Scenarios
  summary += `${indent}Scenarios:\n`;
  for (const [name, scenario] of Object.entries(data.metrics.scenarios || {})) {
    summary += `${indent}  ${name}: ${scenario.values.count} iterations\n`;
  }
  summary += '\n';
  
  // Custom metrics
  summary += `${indent}Job Success Rates:\n`;
  summary += `${indent}  Email: ${((data.metrics.email_job_success?.values.rate || 0) * 100).toFixed(2)}%\n`;
  summary += `${indent}  PDF: ${((data.metrics.pdf_job_success?.values.rate || 0) * 100).toFixed(2)}%\n`;
  summary += `${indent}  AI: ${((data.metrics.ai_job_success?.values.rate || 0) * 100).toFixed(2)}%\n`;
  summary += '\n';
  
  // Latencies
  summary += `${indent}Latencies:\n`;
  summary += `${indent}  Job Enqueue (p95): ${(data.metrics.job_enqueue_latency?.values['p(95)'] || 0).toFixed(2)}ms\n`;
  summary += `${indent}  PDF Completion (p95): ${((data.metrics.job_completion_latency?.values['p(95)'] || 0) / 1000).toFixed(2)}s\n`;
  summary += '\n';
  
  // Failed jobs
  summary += `${indent}Failed Jobs: ${data.metrics.failed_jobs?.values.count || 0}\n`;
  summary += '\n';
  
  // HTTP metrics
  summary += `${indent}HTTP Metrics:\n`;
  summary += `${indent}  Requests: ${data.metrics.http_reqs?.values.count || 0}\n`;
  summary += `${indent}  Failed: ${((data.metrics.http_req_failed?.values.rate || 0) * 100).toFixed(2)}%\n`;
  summary += `${indent}  Duration (p95): ${(data.metrics.http_req_duration?.values['p(95)'] || 0).toFixed(2)}ms\n`;
  summary += '\n';
  
  return summary;
}
