# Phase 3: Worker Separation - Implementation Plan

**Date:** April 14, 2026  
**Status:** Planning  
**Dependencies:** Phase 1 (Security Hardening) ✅, Phase 2 (Doctor Verification) ✅

---

## 📋 OVERVIEW

Phase 3 focuses on completing and enhancing the worker separation architecture, ensuring the platform can scale horizontally without cron-induced API latency or duplicate job execution.

### Current State Analysis

**✅ Already Implemented:**
- Separate worker process (`backend/worker/index.js`)
- Worker heartbeat mechanism (Redis-based)
- Worker health check HTTP server (port 5001)
- Cron job scheduler (`backend/worker/scheduler.js`)
- 15 cron jobs moved to worker process
- BullMQ queue configuration (`backend/queues/queueConfig.js`)
- BullMQ workers (`backend/queues/workers.js`)
- 4 queues: email, report, notification, AI
- Graceful shutdown handlers
- Job runner with Redis heartbeat tracking

**⚠️ Needs Enhancement:**
- Worker health monitoring dashboard in admin console
- Queue statistics API endpoint
- Job retry and failure tracking
- Worker scaling documentation
- Job producers (controllers need to enqueue jobs)
- Async PDF generation migration
- Async email sending migration
- Worker deployment configuration
- Load testing for worker performance
- Worker metrics and alerting

---

## 🎯 PHASE 3 OBJECTIVES

1. **Complete Worker Health Monitoring** - Admin dashboard to monitor worker status and job queues
2. **Migrate Heavy Operations to Queues** - Move PDF generation and email sending to async jobs
3. **Worker Scaling Documentation** - Document how to scale workers independently
4. **Performance Testing** - Load test worker performance under high job volume
5. **Production Deployment** - Docker configuration and deployment guides

---

## 📝 IMPLEMENTATION TASKS

### Task 1: Worker Health Monitoring API (HIGH PRIORITY)
**Estimated Time:** 2 hours  
**Files to Create:**
- `backend/routes/workerRoutes.js` - Worker status API endpoints

**Files to Modify:**
- `backend/routes/adminRoutes.js` - Add worker routes
- `backend/server.js` - Register worker routes

**Requirements:**
- GET /api/admin/worker/status - Worker heartbeat and uptime
- GET /api/admin/worker/queues - Queue statistics (waiting, active, completed, failed)
- GET /api/admin/worker/jobs/:queueName - Recent jobs in a queue
- GET /api/admin/worker/jobs/:queueName/:jobId - Job details
- POST /api/admin/worker/jobs/:queueName/:jobId/retry - Retry failed job
- DELETE /api/admin/worker/jobs/:queueName/:jobId - Remove job
- Require admin role for all endpoints
- Add audit logging for job management actions

**Implementation:**
```javascript
// backend/routes/workerRoutes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const { getQueueStats, getQueues } = require('../queues/queueConfig');
const redisClient = require('../utils/redisClient');

// GET /api/admin/worker/status
router.get('/status', protect, requireAdmin, async (req, res) => {
  try {
    // Check worker heartbeat
    const heartbeat = await redisClient.get('worker:heartbeat');
    const isAlive = heartbeat && (Date.now() - parseInt(heartbeat)) < 600000; // 10 min
    
    // Get job heartbeats
    const { JOB_NAMES } = require('../worker/scheduler');
    const jobHeartbeats = {};
    
    for (const jobName of JOB_NAMES) {
      const lastRun = await redisClient.get(`job:${jobName}:last_run`);
      jobHeartbeats[jobName] = lastRun ? new Date(parseInt(lastRun)) : null;
    }
    
    return res.json({
      success: true,
      data: {
        worker: {
          alive: isAlive,
          lastHeartbeat: heartbeat ? new Date(parseInt(heartbeat)) : null,
          uptime: heartbeat ? Math.floor((Date.now() - parseInt(heartbeat)) / 1000) : null,
        },
        jobs: jobHeartbeats,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/worker/queues
router.get('/queues', protect, requireAdmin, async (req, res) => {
  try {
    const stats = await getQueueStats();
    return res.json({ success: true, data: stats });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/worker/jobs/:queueName
router.get('/jobs/:queueName', protect, requireAdmin, async (req, res) => {
  try {
    const { queueName } = req.params;
    const { status = 'failed', limit = 50 } = req.query;
    
    const { getQueues } = require('../queues/queueConfig');
    const queues = getQueues();
    const queue = queues[`${queueName}Queue`];
    
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }
    
    let jobs;
    if (status === 'failed') {
      jobs = await queue.getFailed(0, parseInt(limit) - 1);
    } else if (status === 'completed') {
      jobs = await queue.getCompleted(0, parseInt(limit) - 1);
    } else if (status === 'active') {
      jobs = await queue.getActive(0, parseInt(limit) - 1);
    } else if (status === 'waiting') {
      jobs = await queue.getWaiting(0, parseInt(limit) - 1);
    }
    
    const jobData = jobs.map(job => ({
      id: job.id,
      name: job.name,
      data: job.data,
      progress: job.progress,
      attemptsMade: job.attemptsMade,
      timestamp: job.timestamp,
      processedOn: job.processedOn,
      finishedOn: job.finishedOn,
      failedReason: job.failedReason,
    }));
    
    return res.json({ success: true, data: { jobs: jobData, count: jobs.length } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
```

---

### Task 2: Migrate PDF Generation to Async Queue (HIGH PRIORITY)
**Estimated Time:** 3 hours  
**Files to Modify:**
- `backend/controllers/exportController.js` - Enqueue PDF generation instead of sync
- `backend/queues/jobProducers.js` - Add PDF generation job producer
- `backend/utils/pdfGenerator.js` - Ensure it's worker-safe

**Requirements:**
- POST /api/export/report - Enqueue PDF generation job, return jobId
- GET /api/export/report/:jobId - Check job status and download when complete
- Store generated PDFs in temporary storage (Redis or filesystem)
- Clean up PDFs after 24 hours
- Email user when PDF is ready (optional)

**Implementation:**
```javascript
// backend/queues/jobProducers.js
const { getQueues } = require('./queueConfig');

async function enqueuePDFGeneration(userId, reportType = 'full') {
  const { reportQueue } = getQueues();
  
  const job = await reportQueue.add('pdf_generation', {
    type: 'pdf',
    userId,
    reportType,
    requestedAt: new Date(),
  }, {
    priority: 2,
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
  });
  
  return { jobId: job.id, status: 'queued' };
}

module.exports = { enqueuePDFGeneration };
```

---

### Task 3: Migrate Email Sending to Async Queue (MEDIUM PRIORITY)
**Estimated Time:** 2 hours  
**Files to Modify:**
- `backend/utils/emailService.js` - Add enqueueEmail function
- `backend/queues/jobProducers.js` - Add email job producer
- All controllers that send emails - Use enqueueEmail instead of sendEmail

**Requirements:**
- Replace synchronous sendEmail calls with enqueueEmail
- Maintain backward compatibility for critical emails (OTP, 2FA)
- Add email templates to job data
- Track email delivery status
- Retry failed emails with exponential backoff

---

### Task 4: Worker Scaling Documentation (MEDIUM PRIORITY)
**Estimated Time:** 2 hours  
**Files to Create:**
- `docs/WORKER-SCALING-GUIDE.md` - Comprehensive scaling guide

**Requirements:**
- Document how to run multiple worker instances
- Explain Redis-based job distribution
- Provide Docker Compose examples for multi-worker setup
- Document environment variables for worker configuration
- Explain worker concurrency settings
- Provide monitoring and alerting recommendations

---

### Task 5: Worker Performance Testing (MEDIUM PRIORITY)
**Estimated Time:** 3 hours  
**Files to Create:**
- `backend/tests/load/k6-worker.js` - Worker load test scenarios

**Requirements:**
- Test email queue under high volume (1000 emails/min)
- Test PDF generation queue (100 concurrent PDFs)
- Test AI queue (50 concurrent AI calls)
- Measure job processing latency
- Measure queue throughput
- Identify bottlenecks and optimal concurrency settings

---

### Task 6: Worker Deployment Configuration (HIGH PRIORITY)
**Estimated Time:** 2 hours  
**Files to Modify:**
- `docker-compose.yml` - Add worker service
- `backend/Dockerfile.worker` - Verify worker Dockerfile
- `.github/workflows/deploy.yml` - Add worker deployment

**Requirements:**
- Separate Docker service for worker
- Worker auto-restart on failure
- Worker health check in Docker Compose
- Environment variable configuration
- Resource limits (CPU, memory)
- Logging configuration

**Implementation:**
```yaml
# docker-compose.yml
services:
  worker:
    build:
      context: ./backend
      dockerfile: Dockerfile.worker
    container_name: mindguard-worker
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - MONGODB_URI=${MONGODB_URI}
      - REDIS_URL=redis://redis:6379
      - WORKER_ENABLED=true
      - WORKER_HEALTH_PORT=5001
    depends_on:
      - redis
      - mongodb
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5001/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 1G
        reservations:
          cpus: '0.5'
          memory: 512M
```

---

### Task 7: Admin Worker Dashboard (MEDIUM PRIORITY)
**Estimated Time:** 4 hours  
**Files to Create:**
- `frontend/app/admin/worker/page.tsx` - Worker monitoring dashboard

**Requirements:**
- Real-time worker status indicator
- Queue statistics cards (waiting, active, completed, failed)
- Recent failed jobs list with retry button
- Job details modal
- Auto-refresh every 30 seconds
- Charts for job throughput over time

---

### Task 8: Job Retry and Failure Tracking (LOW PRIORITY)
**Estimated Time:** 2 hours  
**Files to Create:**
- `backend/models/JobFailure.js` - Failed job tracking model

**Requirements:**
- Store failed job details in MongoDB
- Track retry attempts and outcomes
- Admin endpoint to view failed job history
- Automatic cleanup of old failed jobs (30 days)
- Alert admin on repeated job failures

---

## 📊 IMPLEMENTATION PRIORITY

### Week 1 (High Priority - Core Functionality)
1. ✅ Task 1: Worker Health Monitoring API (2 hours)
2. ✅ Task 2: Migrate PDF Generation to Async Queue (3 hours)
3. ✅ Task 6: Worker Deployment Configuration (2 hours)

**Total: 7 hours**

### Week 2 (Medium Priority - Enhancements)
4. ✅ Task 3: Migrate Email Sending to Async Queue (2 hours)
5. ✅ Task 4: Worker Scaling Documentation (2 hours)
6. ✅ Task 5: Worker Performance Testing (3 hours)
7. ✅ Task 7: Admin Worker Dashboard (4 hours)

**Total: 11 hours**

### Week 3 (Low Priority - Operational)
8. ✅ Task 8: Job Retry and Failure Tracking (2 hours)

**Total: 2 hours**

---

## 🧪 TESTING REQUIREMENTS

### Unit Tests
- [ ] Worker heartbeat mechanism
- [ ] Queue job enqueueing
- [ ] Job retry logic
- [ ] Job failure tracking
- [ ] Queue statistics calculation

### Integration Tests
- [ ] PDF generation job end-to-end
- [ ] Email sending job end-to-end
- [ ] Worker health check endpoint
- [ ] Queue management API endpoints
- [ ] Job retry functionality

### Load Tests
- [ ] Email queue under 1000 emails/min
- [ ] PDF queue under 100 concurrent requests
- [ ] AI queue under 50 concurrent requests
- [ ] Worker performance under sustained load
- [ ] Queue throughput measurement

---

## 📝 DOCUMENTATION UPDATES

- [ ] Worker scaling guide
- [ ] Queue configuration guide
- [ ] Job producer usage guide
- [ ] Worker deployment guide
- [ ] Worker monitoring guide
- [ ] Troubleshooting guide

---

## 🚀 DEPLOYMENT CHECKLIST

### Environment Variables
```bash
# Worker configuration
WORKER_ENABLED=true
WORKER_HEALTH_PORT=5001

# Redis (required for queues)
REDIS_URL=redis://localhost:6379

# Queue concurrency settings
EMAIL_QUEUE_CONCURRENCY=5
REPORT_QUEUE_CONCURRENCY=2
NOTIFICATION_QUEUE_CONCURRENCY=10
AI_QUEUE_CONCURRENCY=3
```

### Infrastructure Requirements
- [ ] Redis instance provisioned
- [ ] Worker process deployed separately from API
- [ ] Worker health check configured
- [ ] Worker auto-restart enabled
- [ ] Worker resource limits set
- [ ] Worker logging configured

### Monitoring
- [ ] Worker heartbeat alerts
- [ ] Queue depth alerts (> 1000 waiting jobs)
- [ ] Failed job alerts (> 10 failures in 1 hour)
- [ ] Worker CPU/memory alerts
- [ ] Job processing latency alerts

---

## ✅ SUCCESS CRITERIA

Phase 3 is complete when:
- [ ] Worker health monitoring API implemented
- [ ] PDF generation migrated to async queue
- [ ] Email sending migrated to async queue
- [ ] Worker deployment configuration complete
- [ ] Worker scaling documentation complete
- [ ] Load tests passing for all queues
- [ ] Admin worker dashboard functional
- [ ] All integration tests passing
- [ ] Worker deployed to staging and validated

---

## 📈 EXPECTED IMPROVEMENTS

### Performance
- **API Latency:** Reduce P95 latency by 40% (no more cron-induced spikes)
- **PDF Generation:** Reduce user wait time from 5-10s to instant (async)
- **Email Sending:** Reduce request time from 2-3s to <100ms (async)
- **Scalability:** Support 10x more users without API degradation

### Reliability
- **Job Retries:** Automatic retry with exponential backoff
- **Failure Tracking:** Complete audit trail of failed jobs
- **Worker Isolation:** Worker crashes don't affect API
- **Horizontal Scaling:** Run multiple workers for redundancy

### Operational
- **Monitoring:** Real-time visibility into worker health
- **Debugging:** Easy access to failed job details
- **Scaling:** Independent worker scaling based on queue depth
- **Deployment:** Zero-downtime worker deployments

---

**Document Version:** 1.0  
**Last Updated:** April 14, 2026  
**Status:** Planning Complete - Ready for Implementation
