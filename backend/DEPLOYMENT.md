# MindGuard Backend - Deployment Guide

This document covers production deployment, environment configuration, and operational procedures for the MindGuard backend.

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Environment Configuration](#environment-configuration)
- [Deployment Options](#deployment-options)
- [Health Checks](#health-checks)
- [Worker Process](#worker-process)
- [Production Checklist](#production-checklist)
- [Monitoring](#monitoring)
- [Troubleshooting](#troubleshooting)

## Architecture Overview

The MindGuard backend consists of two separate processes:

### 1. API Server (`server.js`)
- Handles all HTTP API requests
- WebSocket connections (Socket.io)
- Real-time messaging
- **Does NOT run cron jobs** (moved to worker)

### 2. Worker Process (`worker/index.js`)
- Runs all background cron jobs
- Scheduled tasks (reports, emails, cleanup)
- Database backups
- **Does NOT handle HTTP requests** (except health check)

**Why separate?** This architecture prevents:
- Cron jobs blocking API requests
- Duplicate job execution under horizontal scaling
- Worker crashes affecting API availability

## Environment Configuration

### Required Variables (All Environments)

```bash
# Database
MONGODB_URI=mongodb+srv://...

# Authentication
JWT_SECRET=<64-char-hex-string>
JWT_REFRESH_SECRET=<64-char-hex-string>

# AI
GEMINI_API_KEY=<your-gemini-key>
```

### Required Variables (Production Only)

```bash
# Server
NODE_ENV=production
FRONTEND_URL=https://app.mindguard.care
PORT=5000

# Worker
WORKER_ENABLED=true
WORKER_HEALTH_PORT=5001

# Payments
RAZORPAY_KEY_ID=rzp_live_...
RAZORPAY_KEY_SECRET=<secret>
RAZORPAY_WEBHOOK_SECRET=<webhook-secret>

# Storage
CLOUDINARY_CLOUD_NAME=<name>
CLOUDINARY_API_KEY=<key>
CLOUDINARY_API_SECRET=<secret>

# Security
ENCRYPTION_KEY=<64-char-hex-string>

# Communications
TWILIO_ACCOUNT_SID=<sid>
TWILIO_AUTH_TOKEN=<token>
TWILIO_PHONE_NUMBER=<number>

# Video
DAILY_API_KEY=<key>
NEXT_PUBLIC_DAILY_DOMAIN=<domain>
```

### Recommended Variables

```bash
# Redis (required for multi-instance deployment)
REDIS_URL=redis://...

# Email
ALERT_EMAIL=alerts@mindguard.care
ALERT_EMAIL_PASSWORD=<app-password>

# OAuth
GOOGLE_CLIENT_ID=<client-id>
```

### Generating Secrets

```bash
# JWT secrets (64 bytes = 128 hex chars)
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Encryption key (32 bytes = 64 hex chars for AES-256)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Deployment Options

### Option 1: Railway / Render (Recommended for MVP)

**API Server:**
```bash
# Build Command: npm install
# Start Command: npm start
# Environment: Add all variables via platform UI
```

**Worker Process:**
```bash
# Build Command: npm install
# Start Command: npm run worker
# Environment: Same as API server
```

**Advantages:**
- Zero-config deployment
- Automatic HTTPS
- Built-in monitoring
- Easy rollback

### Option 2: Docker (Self-Hosted)

See `Dockerfile` and `docker-compose.yml` in the project root.

```bash
# Build images
docker-compose build

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend
docker-compose logs -f worker
```

### Option 3: VPS (DigitalOcean, AWS EC2)

```bash
# Install Node.js 20+
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
sudo npm install -g pm2

# Clone and install
git clone <repo>
cd backend
npm install --production

# Start API server
pm2 start server.js --name mindguard-api

# Start worker
pm2 start worker/index.js --name mindguard-worker

# Save PM2 config
pm2 save
pm2 startup
```

## Health Checks

### API Server Health Endpoints

#### `/api/health` - Liveness Probe
Returns 200 as long as the process is alive.

```bash
curl https://api.mindguard.care/api/health
```

Response:
```json
{
  "status": "ok",
  "service": "mindguard-api",
  "env": "production",
  "db": "connected",
  "uptime": 3600,
  "timestamp": "2026-04-14T10:30:00.000Z"
}
```

**Use for:** Uptime monitors, load balancer health checks

#### `/api/ready` - Readiness Probe
Returns 200 only when all dependencies are ready.

```bash
curl https://api.mindguard.care/api/ready
```

Response (healthy):
```json
{
  "status": "ready",
  "service": "mindguard-api",
  "checks": {
    "db": { "status": "ok", "state": "connected" },
    "redis": { "status": "ok" }
  },
  "timestamp": "2026-04-14T10:30:00.000Z"
}
```

Response (degraded):
```json
{
  "status": "not_ready",
  "service": "mindguard-api",
  "checks": {
    "db": { "status": "not_ready", "state": "disconnected" },
    "redis": { "status": "ok" }
  },
  "timestamp": "2026-04-14T10:30:00.000Z"
}
```

**Use for:** Kubernetes readiness probes, deployment smoke tests

### Worker Health Endpoint

```bash
curl http://localhost:5001/health
```

Response:
```json
{
  "status": "ok",
  "service": "mindguard-worker",
  "env": "production",
  "uptime": 7200,
  "timestamp": "2026-04-14T10:30:00.000Z"
}
```

### Worker Heartbeat (Redis)

The worker writes a heartbeat to Redis every 5 minutes:

```bash
# Check worker heartbeat
redis-cli GET worker:heartbeat
```

If the key doesn't exist or is older than 15 minutes, the worker may be down.

## Worker Process

### What Runs in the Worker

- **Weekly reports** - Loops 200+ users, sends emails
- **Welcome emails** - Nodemailer calls in loop
- **Monthly reconciliation** - Aggregation + email
- **Forum AI screening** - Gemini API calls every 5 min
- **Relapse detection** - MongoDB aggregation pipeline
- **Database backups** - File I/O + DB dump
- **Session reminders** - WhatsApp notifications
- **Subscription expiry checks**
- **Follow-up reminders**
- **AI check-ins**
- **Data retention cleanup**

### Disabling the Worker

Set `WORKER_ENABLED=false` to disable all background jobs. Useful for:
- Staging environments
- Preview deployments
- Testing without side effects

### Worker Logs

```bash
# Railway/Render: View logs in platform UI
# Docker: docker-compose logs -f worker
# PM2: pm2 logs mindguard-worker
```

## Production Checklist

Before deploying to production, verify:

### Infrastructure
- [ ] MongoDB Atlas M10+ cluster provisioned (Mumbai region)
- [ ] Redis instance provisioned (Upstash or Redis Cloud)
- [ ] Cloudflare configured for all domains
- [ ] SSL certificates valid and auto-renewing
- [ ] Load balancer configured (if multi-instance)

### Environment
- [ ] All required environment variables set
- [ ] JWT secrets are 64+ characters
- [ ] Encryption key is exactly 64 hex characters
- [ ] `NODE_ENV=production` set
- [ ] `WORKER_ENABLED=true` set
- [ ] `REDIS_URL` configured (required for scaling)
- [ ] Razorpay webhook secret matches dashboard
- [ ] Cloudinary folders have correct access modes

### Security
- [ ] MongoDB Atlas IP allowlist configured
- [ ] Redis password set (if not using TLS)
- [ ] No secrets in git history
- [ ] Admin username changed from default
- [ ] 2FA enabled for all admin accounts
- [ ] HTTPS enforced (no HTTP traffic)

### Monitoring
- [ ] UptimeRobot monitoring `/api/health`
- [ ] Sentry configured for error tracking
- [ ] Log shipping configured (Logtail/Datadog)
- [ ] Atlas alerts configured (connections, disk)
- [ ] Worker heartbeat monitor configured

### Testing
- [ ] All phase tests passing against staging
- [ ] E2E tests passing against staging
- [ ] Load smoke test passing
- [ ] Production smoke test ready

### Backup
- [ ] Atlas Continuous Cloud Backup enabled
- [ ] Backup retention policy configured (7d/4w/12m)
- [ ] Restore procedure tested
- [ ] Backup encryption enabled

## Monitoring

### Key Metrics to Track

**API Server:**
- Request rate (requests/sec)
- Response time (p50, p95, p99)
- Error rate (4xx, 5xx)
- Active connections
- Memory usage
- CPU usage

**Worker:**
- Cron job execution time
- Cron job success/failure rate
- Queue depth (if using BullMQ)
- Memory usage

**Database:**
- Connection count
- Query latency
- Disk usage
- Replication lag

**Redis:**
- Hit/miss ratio
- Memory usage
- Connection count

### Alerts to Configure

| Condition | Severity | Action |
|-----------|----------|--------|
| `/api/health` returns non-200 for 2 min | Critical | Page on-call |
| Error rate > 5% for 5 min | High | Email + Slack |
| MongoDB disconnected | Critical | Page on-call |
| Worker heartbeat missing > 15 min | High | Email |
| Disk > 80% | High | Email |
| Memory > 90% | High | Email |
| SSL cert expiry < 14 days | High | Email |

### Log Levels

```bash
# Development
LOG_LEVEL=debug

# Staging
LOG_LEVEL=info

# Production
LOG_LEVEL=info
```

## Troubleshooting

### API Server Won't Start

**Symptom:** Process exits immediately after start

**Check:**
1. Environment variables: `npm run test:env` (if available)
2. Database connection: Can you connect to MongoDB Atlas?
3. Port availability: Is port 5000 already in use?
4. Logs: Check `backend/logs/` or platform logs

**Common causes:**
- Missing required environment variables
- Invalid MongoDB URI
- Port conflict
- Insufficient memory

### Worker Won't Start

**Symptom:** Worker process exits or doesn't run cron jobs

**Check:**
1. `WORKER_ENABLED=true` is set
2. Database connection works
3. Worker logs for errors
4. Worker heartbeat in Redis

**Common causes:**
- `WORKER_ENABLED=false`
- Database connection failure
- Missing cron job dependencies
- Memory limit exceeded

### Health Check Returns 503

**Symptom:** `/api/ready` returns `{ "status": "not_ready" }`

**Check:**
1. MongoDB connection state
2. Redis connection (if configured)
3. Network connectivity
4. Atlas IP allowlist

**Fix:**
- Verify MongoDB URI is correct
- Check Atlas cluster is running
- Verify IP allowlist includes server IP
- Check Redis connection string

### Cron Jobs Not Running

**Symptom:** No weekly reports, no session reminders

**Check:**
1. Worker process is running
2. Worker logs show cron job start messages
3. `WORKER_ENABLED=true`
4. Worker heartbeat exists in Redis

**Fix:**
- Restart worker process
- Check worker logs for errors
- Verify database connection
- Check email/WhatsApp credentials

### OTP Not Received

**Symptom:** Users don't receive OTP emails/SMS

**Check:**
1. Email credentials configured
2. Twilio credentials configured
3. Gmail sending limits (500/day)
4. Twilio balance
5. Worker logs for email send failures

**Fix:**
- Verify `ALERT_EMAIL` and `ALERT_EMAIL_PASSWORD`
- Check Gmail App Password is valid
- Verify Twilio credentials
- Check Twilio console for delivery status

### High Memory Usage

**Symptom:** Process crashes with "out of memory"

**Check:**
1. Memory limit on platform (Railway/Render)
2. Number of concurrent requests
3. Memory leaks in cron jobs
4. Large PDF generation

**Fix:**
- Increase memory limit
- Move PDF generation to async queue
- Optimize cron job memory usage
- Add memory monitoring

### Database Connection Lost

**Symptom:** API returns 500, logs show "MongoNetworkError"

**Check:**
1. Atlas cluster is running
2. IP allowlist includes server IP
3. Connection string is correct
4. Network connectivity

**Fix:**
- Mongoose auto-reconnects (wait 30s)
- Check Atlas cluster status
- Verify IP allowlist
- Restart API server if reconnect fails

## Rollback Procedure

If a deployment causes issues:

### Railway/Render
1. Go to deployment history
2. Click "Rollback" on previous working deployment
3. Wait for rollback to complete (~2 min)
4. Verify `/api/health` returns 200

### Docker
```bash
# Redeploy previous image tag
docker-compose down
docker-compose up -d --build <previous-tag>
```

### PM2
```bash
# Pull previous git commit
git checkout <previous-commit>
npm install
pm2 restart all
```

### Database Rollback
**Only if a migration was applied:**
1. Stop all API and worker processes
2. Restore from Atlas point-in-time backup
3. Redeploy previous application version
4. Verify data integrity

## Support

For deployment issues:
- Check logs first
- Review this guide
- Check deployment blueprint: `docs/deployment-infrastructure-blueprint.md`
- Check security blueprint: `docs/security-scale-blueprint.md`

---

**Last Updated:** April 2026  
**Version:** 1.0.0
