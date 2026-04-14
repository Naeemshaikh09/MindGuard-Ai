# MindGuard Backend - Production Readiness Checklist

This checklist must be completed before deploying to production. Check off each item as you verify it.

## Infrastructure Setup

### Database
- [ ] MongoDB Atlas M10+ cluster provisioned
- [ ] Cluster region set to Mumbai (ap-south-1) for India latency
- [ ] IP allowlist configured (only backend server IPs)
- [ ] Database user created with strong password
- [ ] Connection string tested and working
- [ ] Continuous Cloud Backup enabled
- [ ] Backup retention policy configured (7d/4w/12m)
- [ ] Atlas alerts configured:
  - [ ] Connection count > 80% of max
  - [ ] Replication lag > 10s
  - [ ] Disk utilization > 80%
  - [ ] CPU utilization > 80%

### Redis
- [ ] Redis instance provisioned (Upstash/Redis Cloud/self-hosted)
- [ ] Redis password set (if not using TLS)
- [ ] Connection string tested and working
- [ ] Redis persistence enabled (AOF or RDB)
- [ ] Redis maxmemory policy set (allkeys-lru recommended)

### Domain & SSL
- [ ] Domain registered (mindguard.care)
- [ ] DNS configured:
  - [ ] api.mindguard.care → backend server
  - [ ] app.mindguard.care → frontend
- [ ] Cloudflare configured for all domains
- [ ] SSL certificates valid and auto-renewing
- [ ] HTTPS enforced (HTTP redirects to HTTPS)
- [ ] SSL mode set to "Full (Strict)" in Cloudflare

### Hosting Platform
- [ ] Backend API deployed (Railway/Render/VPS)
- [ ] Worker process deployed separately
- [ ] Both processes have health checks configured
- [ ] Auto-restart enabled on crash
- [ ] Resource limits set appropriately:
  - [ ] API: 512MB RAM minimum
  - [ ] Worker: 256MB RAM minimum
- [ ] Load balancer configured (if multi-instance)

## Environment Configuration

### Required Variables
- [ ] `NODE_ENV=production` set
- [ ] `PORT=5000` set
- [ ] `FRONTEND_URL` set to production URL
- [ ] `MONGODB_URI` set with production cluster
- [ ] `REDIS_URL` set with production Redis
- [ ] `JWT_SECRET` set (64+ characters)
- [ ] `JWT_REFRESH_SECRET` set (64+ characters)
- [ ] `ENCRYPTION_KEY` set (exactly 64 hex characters)
- [ ] `GEMINI_API_KEY` set
- [ ] `RAZORPAY_KEY_ID` set (LIVE key, not test)
- [ ] `RAZORPAY_KEY_SECRET` set
- [ ] `RAZORPAY_WEBHOOK_SECRET` set
- [ ] `CLOUDINARY_CLOUD_NAME` set
- [ ] `CLOUDINARY_API_KEY` set
- [ ] `CLOUDINARY_API_SECRET` set
- [ ] `TWILIO_ACCOUNT_SID` set
- [ ] `TWILIO_AUTH_TOKEN` set
- [ ] `TWILIO_PHONE_NUMBER` set
- [ ] `DAILY_API_KEY` set
- [ ] `NEXT_PUBLIC_DAILY_DOMAIN` set
- [ ] `ADMIN_USERNAME` changed from default

### Worker Configuration
- [ ] `WORKER_ENABLED=true` set
- [ ] `WORKER_HEALTH_PORT=5001` set
- [ ] Worker process has same environment variables as API

### Optional but Recommended
- [ ] `ALERT_EMAIL` set
- [ ] `ALERT_EMAIL_PASSWORD` set
- [ ] `GOOGLE_CLIENT_ID` set (if using Google OAuth)
- [ ] `LOG_LEVEL=info` set

### Security Validation
- [ ] No secrets in git history
- [ ] No `.env` file committed
- [ ] All secrets stored in platform secrets UI
- [ ] JWT secrets are cryptographically random (not "secret123")
- [ ] Encryption key is exactly 64 hex characters
- [ ] `ENABLE_DEV_OTP` is NOT set (or set to false)

## Security Hardening

### Authentication
- [ ] JWT access token lifetime is 15 minutes (not 7 days)
- [ ] Refresh token rotation enabled
- [ ] OTP storage moved to Redis (not in-memory)
- [ ] Refresh token hashes stored in Redis
- [ ] `tokenVersion` validation enabled
- [ ] 2FA mandatory for all admin accounts
- [ ] 2FA mandatory for all verified doctors
- [ ] Doctor login lockout enabled (5 attempts, 30 min)
- [ ] Admin session timeout set to 8 hours

### API Security
- [ ] Rate limiting enabled (300 req/15min in production)
- [ ] WAF middleware active
- [ ] Input sanitization enabled
- [ ] NoSQL injection protection enabled
- [ ] CORS configured with production frontend URL only
- [ ] Helmet security headers enabled
- [ ] HSTS enabled with 1-year max-age
- [ ] CSP configured
- [ ] Cookie security flags set (HttpOnly, Secure, SameSite)

### File Upload Security
- [ ] File size limit set to 5MB
- [ ] MIME type whitelist enforced
- [ ] Double-extension detection enabled
- [ ] Random filename generation enabled
- [ ] Doctor documents stored with `access_mode: authenticated`
- [ ] Signed URLs used for document access (15-min TTL)

### Payment Security
- [ ] Razorpay webhook uses `express.raw()` for body
- [ ] HMAC-SHA256 signature verification enabled
- [ ] Webhook idempotency check enabled
- [ ] Server-side coupon validation enabled
- [ ] Bank details encrypted with AES-256-GCM
- [ ] Booking payment status only set after verification

## Monitoring & Alerting

### Uptime Monitoring
- [ ] UptimeRobot (or similar) configured
- [ ] `/api/health` monitored every 1 minute
- [ ] Frontend URL monitored every 5 minutes
- [ ] Alert channels configured (email + Slack/WhatsApp)
- [ ] Alert on 2 consecutive failures

### Error Tracking
- [ ] Sentry configured in frontend
- [ ] Sentry DSN set in backend (optional)
- [ ] Error rate alerts configured
- [ ] Source maps uploaded for frontend

### Log Management
- [ ] Winston configured for structured JSON logs
- [ ] Log shipping configured (Logtail/Datadog/CloudWatch)
- [ ] Log retention policy set (30 days minimum)
- [ ] Error logs retained for 90 days
- [ ] Log level set to `info` in production

### Performance Monitoring
- [ ] Response time monitoring configured
- [ ] Database query performance monitored
- [ ] Redis hit/miss ratio monitored
- [ ] Memory usage monitored
- [ ] CPU usage monitored

### Alerts Configured
- [ ] API health check fails for 2 minutes → Critical
- [ ] Error rate > 5% for 5 minutes → High
- [ ] MongoDB disconnected → Critical
- [ ] Worker heartbeat missing > 15 minutes → High
- [ ] Disk usage > 80% → High
- [ ] Memory usage > 90% → High
- [ ] SSL cert expiry < 14 days → High
- [ ] Failed login spike > 100/min → High

## Testing & Validation

### Pre-Deployment Testing
- [ ] All phase1-12 tests passing against staging
- [ ] E2E tests passing against staging
- [ ] Load smoke test passing (k6-smoke.js)
- [ ] Security tests passing (phase6)
- [ ] DPDP compliance tests passing (phase11)
- [ ] Crisis detection tests passing

### Smoke Test (Post-Deployment)
- [ ] `/api/health` returns 200
- [ ] `/api/ready` returns 200 with all checks OK
- [ ] User registration works
- [ ] User login works
- [ ] Dashboard loads
- [ ] AI chat responds
- [ ] Doctor listing loads
- [ ] Notifications load
- [ ] Account deletion works
- [ ] Admin endpoints return 401 without auth
- [ ] Frontend loads and renders

### Manual UAT
- [ ] Patient onboarding flow works end-to-end
- [ ] Mobile testing (iOS Safari + Android Chrome)
- [ ] Multilingual testing (Hindi/Marathi)
- [ ] Doctor registration and verification flow
- [ ] Admin panel loads and functions
- [ ] Crisis flow triggers helpline numbers
- [ ] Payment flow works in test mode
- [ ] Privacy settings work correctly

## Operational Readiness

### Documentation
- [ ] DEPLOYMENT.md reviewed and up-to-date
- [ ] Production environment variables documented
- [ ] Rollback procedure documented
- [ ] Incident response plan documented
- [ ] On-call rotation established

### Backup & Recovery
- [ ] Atlas backup tested (restore drill completed)
- [ ] Backup encryption enabled
- [ ] Restore procedure documented and tested
- [ ] RTO (Recovery Time Objective) defined: < 30 minutes
- [ ] RPO (Recovery Point Objective) defined: < 1 hour

### Runbooks
- [ ] API server won't start → troubleshooting steps documented
- [ ] Worker won't start → troubleshooting steps documented
- [ ] Database connection lost → recovery steps documented
- [ ] High memory usage → mitigation steps documented
- [ ] OTP not received → troubleshooting steps documented

### Team Readiness
- [ ] On-call rotation established
- [ ] Alert channels configured (email, Slack, WhatsApp)
- [ ] Escalation path defined
- [ ] Incident response team identified
- [ ] Post-mortem template prepared

## Compliance & Legal

### DPDP Act 2023 (India)
- [ ] Privacy policy published
- [ ] Terms of service published
- [ ] Consent collection implemented
- [ ] Consent logs stored with timestamp and IP
- [ ] Data export functionality works
- [ ] Account deletion functionality works
- [ ] Data retention policy implemented
- [ ] Breach notification procedure documented

### Doctor Verification
- [ ] 3-layer verification workflow implemented
- [ ] Document storage is private (authenticated access only)
- [ ] Verification history logged
- [ ] Admin email notifications configured
- [ ] 48-hour SLA alert configured

### Payment Compliance
- [ ] Razorpay KYC completed
- [ ] Bank details encrypted
- [ ] Payment webhook signature verified
- [ ] Refund workflow tested
- [ ] Invoice generation works

## Final Checks

### Pre-Launch
- [ ] All items above checked off
- [ ] Staging environment matches production config
- [ ] Production smoke test passing
- [ ] Team briefed on launch plan
- [ ] Rollback plan tested
- [ ] Support channels ready

### Launch Day
- [ ] Deploy during low-traffic hours
- [ ] Monitor error rate for first 30 minutes
- [ ] Monitor response time for first hour
- [ ] Check worker heartbeat
- [ ] Verify cron jobs running
- [ ] Test critical user flows manually
- [ ] Announce launch only after smoke test passes

### Post-Launch (First 24 Hours)
- [ ] Monitor error rate continuously
- [ ] Check database connection stability
- [ ] Verify worker is processing jobs
- [ ] Check email/WhatsApp delivery
- [ ] Monitor payment flow
- [ ] Review logs for anomalies
- [ ] Verify backups are running

### Post-Launch (First Week)
- [ ] Review all alerts and adjust thresholds
- [ ] Analyze performance metrics
- [ ] Review user feedback
- [ ] Check for any security incidents
- [ ] Verify all cron jobs executed successfully
- [ ] Review backup integrity
- [ ] Plan first post-launch retrospective

---

## Sign-Off

**Deployment Lead:** _____________________ Date: _____

**Technical Lead:** _____________________ Date: _____

**Security Review:** _____________________ Date: _____

**Final Approval:** _____________________ Date: _____

---

**Last Updated:** April 2026  
**Version:** 1.0.0
