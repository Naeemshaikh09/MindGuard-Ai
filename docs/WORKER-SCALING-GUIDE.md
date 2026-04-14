# Worker Scaling Guide

**Version:** 1.0  
**Last Updated:** April 14, 2026  
**Status:** Production Ready

---

## 📋 OVERVIEW

This guide explains how to scale MindGuard's worker processes independently from the API server to handle increased background job volume. The worker architecture uses Redis-backed BullMQ queues for distributed job processing.

---

## 🏗️ ARCHITECTURE

### Components

```
┌─────────────────┐
│   API Server    │ ──► Enqueues jobs to Redis
└─────────────────┘
         │
         ▼
┌─────────────────┐
│   Redis Queue   │ ──► Distributes jobs across workers
└─────────────────┘
         │
    ┌────┴────┬────────┬────────┐
    ▼         ▼        ▼        ▼
┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
│Worker 1│ │Worker 2│ │Worker 3│ │Worker N│
└────────┘ └────────┘ └────────┘ └────────┘
```

### Queue Types

1. **Email Queue** - Transactional emails, notifications
2. **Report Queue** - PDF generation, analytics reports
3. **Notification Queue** - Push notifications, in-app alerts
4. **AI Queue** - AI screening, session analysis

---

## 🚀 SCALING STRATEGIES

### Vertical Scaling (Single Worker)

**When to use:**
- < 1,000 daily active users
- < 10,000 jobs per day
- Development/staging environments

**Configuration:**
```bash
# Increase concurrency per queue
EMAIL_QUEUE_CONCURRENCY=10
REPORT_QUEUE_CONCURRENCY=5
NOTIFICATION_QUEUE_CONCURRENCY=15
AI_QUEUE_CONCURRENCY=5
```

**Resource Allocation:**
- CPU: 1-2 cores
- Memory: 512MB - 1GB
- Redis: Single instance

---

### Horizontal Scaling (Multiple Workers)

**When to use:**
- > 1,000 daily active users
- > 10,000 jobs per day
- Production environments
- High availability requirements

**Benefits:**
- Fault tolerance (one worker failure doesn't stop all jobs)
- Load distribution across multiple processes
- Independent scaling per queue type
- Zero-downtime deployments

---

## 📦 DEPLOYMENT CONFIGURATIONS

### Single Worker (Development)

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
      - NODE_ENV=development
      - MONGODB_URI=${MONGODB_URI}
      - REDIS_URL=redis://redis:6379
      - WORKER_ENABLED=true
      - WORKER_HEALTH_PORT=5001
      - EMAIL_QUEUE_CONCURRENCY=5
      - REPORT_QUEUE_CONCURRENCY=2
      - NOTIFICATION_QUEUE_CONCURRENCY=10
      - AI_QUEUE_CONCURRENCY=3
    depends_on:
      - redis
      - mongodb
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5001/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

---

### Multiple Workers (Production)

```yaml
# docker-compose.yml
services:
  # General purpose worker (handles all queues)
  worker-1:
    build:
      context: ./backend
      dockerfile: Dockerfile.worker
    container_name: mindguard-worker-1
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - MONGODB_URI=${MONGODB_URI}
      - REDIS_URL=redis://redis:6379
      - WORKER_ENABLED=true
      - WORKER_HEALTH_PORT=5001
      - EMAIL_QUEUE_CONCURRENCY=5
      - REPORT_QUEUE_CONCURRENCY=2
      - NOTIFICATION_QUEUE_CONCURRENCY=10
      - AI_QUEUE_CONCURRENCY=3
    depends_on:
      - redis
      - mongodb
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 1G
        reservations:
          cpus: '0.5'
          memory: 512M

  # Redundant worker for high availability
  worker-2:
    build:
      context: ./backend
      dockerfile: Dockerfile.worker
    container_name: mindguard-worker-2
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - MONGODB_URI=${MONGODB_URI}
      - REDIS_URL=redis://redis:6379
      - WORKER_ENABLED=true
      - WORKER_HEALTH_PORT=5002  # Different port
      - EMAIL_QUEUE_CONCURRENCY=5
      - REPORT_QUEUE_CONCURRENCY=2
      - NOTIFICATION_QUEUE_CONCURRENCY=10
      - AI_QUEUE_CONCURRENCY=3
    depends_on:
      - redis
      - mongodb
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

### Specialized Workers (High Volume)

For high-volume production environments, dedicate workers to specific queue types:

```yaml
# docker-compose.yml
services:
  # Email-only worker (high volume)
  worker-email:
    build:
      context: ./backend
      dockerfile: Dockerfile.worker
    container_name: mindguard-worker-email
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - MONGODB_URI=${MONGODB_URI}
      - REDIS_URL=redis://redis:6379
      - WORKER_ENABLED=true
      - WORKER_HEALTH_PORT=5001
      - WORKER_QUEUES=email  # Only process email queue
      - EMAIL_QUEUE_CONCURRENCY=20
    deploy:
      replicas: 2  # Run 2 instances
      resources:
        limits:
          cpus: '1.0'
          memory: 512M

  # Report-only worker (CPU intensive)
  worker-report:
    build:
      context: ./backend
      dockerfile: Dockerfile.worker
    container_name: mindguard-worker-report
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - MONGODB_URI=${MONGODB_URI}
      - REDIS_URL=redis://redis:6379
      - WORKER_ENABLED=true
      - WORKER_HEALTH_PORT=5002
      - WORKER_QUEUES=report  # Only process report queue
      - REPORT_QUEUE_CONCURRENCY=3
    deploy:
      resources:
        limits:
          cpus: '2.0'  # More CPU for PDF generation
          memory: 2G

  # AI-only worker (memory intensive)
  worker-ai:
    build:
      context: ./backend
      dockerfile: Dockerfile.worker
    container_name: mindguard-worker-ai
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - MONGODB_URI=${MONGODB_URI}
      - REDIS_URL=redis://redis:6379
      - WORKER_ENABLED=true
      - WORKER_HEALTH_PORT=5003
      - WORKER_QUEUES=ai  # Only process AI queue
      - AI_QUEUE_CONCURRENCY=5
    deploy:
      resources:
        limits:
          cpus: '1.5'
          memory: 2G  # More memory for AI models
```

---

## ⚙️ CONFIGURATION REFERENCE

### Environment Variables

| Variable | Description | Default | Recommended |
|----------|-------------|---------|-------------|
| `WORKER_ENABLED` | Enable worker process | `false` | `true` |
| `WORKER_HEALTH_PORT` | Health check HTTP port | `5001` | `5001-5010` |
| `WORKER_QUEUES` | Comma-separated queue names | `all` | `all` or `email,report` |
| `EMAIL_QUEUE_CONCURRENCY` | Email jobs in parallel | `5` | `5-20` |
| `REPORT_QUEUE_CONCURRENCY` | Report jobs in parallel | `2` | `2-5` |
| `NOTIFICATION_QUEUE_CONCURRENCY` | Notification jobs in parallel | `10` | `10-30` |
| `AI_QUEUE_CONCURRENCY` | AI jobs in parallel | `3` | `3-10` |
| `REDIS_URL` | Redis connection string | - | Required |
| `MONGODB_URI` | MongoDB connection string | - | Required |

### Concurrency Guidelines

**Email Queue:**
- Low volume (< 1,000/day): 5
- Medium volume (1,000-10,000/day): 10
- High volume (> 10,000/day): 20+

**Report Queue (CPU intensive):**
- Single worker: 2-3
- Multiple workers: 2 per worker
- High CPU server: 5

**Notification Queue:**
- Low volume: 10
- Medium volume: 20
- High volume: 30+

**AI Queue (memory intensive):**
- Low volume: 3
- Medium volume: 5
- High volume: 10 (requires more memory)

---

## 📊 MONITORING

### Health Checks

Each worker exposes a health endpoint:

```bash
# Check worker health
curl http://localhost:5001/health

# Response
{
  "status": "healthy",
  "uptime": 3600,
  "queues": {
    "email": "connected",
    "report": "connected",
    "notification": "connected",
    "ai": "connected"
  }
}
```

### Worker Status API

Admin endpoints for monitoring:

```bash
# Get worker heartbeat status
GET /api/admin/worker/status

# Get queue statistics
GET /api/admin/worker/queues

# Get recent jobs
GET /api/admin/worker/jobs/email?status=failed&limit=50
```

### Redis Monitoring

Monitor queue depth:

```bash
# Connect to Redis
redis-cli

# Check queue lengths
LLEN bull:email:wait
LLEN bull:report:wait
LLEN bull:notification:wait
LLEN bull:ai:wait

# Check active jobs
LLEN bull:email:active
```

### Recommended Alerts

1. **Worker Down Alert**
   - Trigger: Worker heartbeat > 10 minutes old
   - Action: Restart worker, notify ops team

2. **Queue Depth Alert**
   - Trigger: Waiting jobs > 1,000
   - Action: Scale up workers, investigate bottleneck

3. **Failed Jobs Alert**
   - Trigger: > 10 failed jobs in 1 hour
   - Action: Review error logs, check external services

4. **High Memory Alert**
   - Trigger: Worker memory > 80%
   - Action: Reduce concurrency or scale horizontally

---

## 🔧 TROUBLESHOOTING

### Worker Not Processing Jobs

**Symptoms:**
- Jobs stuck in "waiting" state
- Worker heartbeat not updating

**Solutions:**
1. Check Redis connection: `redis-cli ping`
2. Check worker logs: `docker logs mindguard-worker`
3. Verify environment variables are set
4. Restart worker: `docker restart mindguard-worker`

---

### High Job Failure Rate

**Symptoms:**
- Many jobs in "failed" state
- Error logs showing timeouts

**Solutions:**
1. Check external service availability (email, AI API)
2. Reduce concurrency to prevent rate limiting
3. Increase job timeout settings
4. Review error logs for specific failures

---

### Memory Issues

**Symptoms:**
- Worker crashes with OOM errors
- High memory usage in monitoring

**Solutions:**
1. Reduce concurrency (especially AI queue)
2. Increase worker memory limits
3. Scale horizontally instead of vertically
4. Review memory leaks in job handlers

---

### Queue Backlog

**Symptoms:**
- Waiting jobs > 1,000
- Job processing latency increasing

**Solutions:**
1. Scale up workers (add more instances)
2. Increase concurrency per worker
3. Optimize job handlers (reduce processing time)
4. Consider queue prioritization

---

## 📈 SCALING DECISION MATRIX

| Metric | Action | Configuration |
|--------|--------|---------------|
| Queue depth > 1,000 | Add worker instance | Deploy worker-2 |
| Job latency > 5 min | Increase concurrency | Bump concurrency +5 |
| Worker CPU > 80% | Add CPU cores | Increase CPU limit |
| Worker memory > 80% | Add memory or scale horizontally | Increase memory or add worker |
| Failed jobs > 5% | Reduce concurrency | Lower concurrency -2 |
| Email volume > 10k/day | Dedicated email worker | Deploy worker-email |
| PDF requests > 100/hour | Dedicated report worker | Deploy worker-report |

---

## 🚀 DEPLOYMENT WORKFLOW

### Adding a New Worker

1. **Update docker-compose.yml:**
   ```yaml
   worker-3:
     # Copy worker-1 config
     # Change container_name and WORKER_HEALTH_PORT
   ```

2. **Deploy:**
   ```bash
   docker-compose up -d worker-3
   ```

3. **Verify:**
   ```bash
   # Check health
   curl http://localhost:5003/health
   
   # Check admin dashboard
   curl http://localhost:4000/api/admin/worker/status
   ```

4. **Monitor:**
   - Watch queue depth decrease
   - Monitor job processing latency
   - Check worker CPU/memory usage

---

### Removing a Worker

1. **Graceful shutdown:**
   ```bash
   docker stop mindguard-worker-3
   ```
   - Worker completes active jobs before stopping
   - Pending jobs remain in Redis queue
   - Other workers pick up remaining jobs

2. **Remove from docker-compose.yml**

3. **Verify:**
   - Check remaining workers are healthy
   - Monitor queue depth for backlog

---

## 🔐 SECURITY CONSIDERATIONS

1. **Worker Isolation:**
   - Workers should not expose public endpoints
   - Only health check port should be accessible
   - Use internal Docker network

2. **Redis Security:**
   - Use Redis password authentication
   - Enable TLS for Redis connections in production
   - Restrict Redis access to API and worker only

3. **Environment Variables:**
   - Never commit secrets to version control
   - Use Docker secrets or environment files
   - Rotate credentials regularly

4. **Resource Limits:**
   - Always set CPU and memory limits
   - Prevent resource exhaustion attacks
   - Monitor resource usage

---

## 📚 ADDITIONAL RESOURCES

- [BullMQ Documentation](https://docs.bullmq.io/)
- [Redis Best Practices](https://redis.io/topics/admin)
- [Docker Compose Scaling](https://docs.docker.com/compose/compose-file/deploy/)
- [MindGuard Worker Architecture](./deployment-infrastructure-blueprint.md)

---

## 🎯 QUICK REFERENCE

### Common Commands

```bash
# View worker logs
docker logs -f mindguard-worker

# Restart worker
docker restart mindguard-worker

# Scale workers
docker-compose up -d --scale worker=3

# Check Redis queue depth
redis-cli LLEN bull:email:wait

# Monitor worker health
watch -n 5 'curl -s http://localhost:5001/health | jq'
```

### Performance Targets

- **Job Processing Latency:** < 30 seconds (P95)
- **Queue Depth:** < 500 waiting jobs
- **Worker Uptime:** > 99.9%
- **Failed Job Rate:** < 1%
- **Worker CPU:** < 70% average
- **Worker Memory:** < 70% average

---

**Document Version:** 1.0  
**Last Updated:** April 14, 2026  
**Maintained By:** MindGuard DevOps Team
