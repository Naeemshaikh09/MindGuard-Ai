# MindGuard AI — Release Readiness Checklist

**Date:** April 14, 2026  
**Status:** ✅ READY FOR PRODUCTION DEPLOYMENT

---

## Pre-Deployment Checklist

### ✅ Code Quality
- [x] All TypeScript type checks passing (`npx tsc --noEmit`)
- [x] All ESLint checks passing (frontend)
- [x] All backend syntax checks passing
- [x] No high-severity npm audit issues

### ✅ Test Coverage
- [x] Phase 1-12 backend tests passing
- [x] E2E tests 01-08 passing
- [x] Security tests (phase6) passing with new file upload and sensitive field tests
- [x] Production smoke test (phase9) created and validated
- [x] Crisis detection tests passing
- [x] DPDP compliance tests passing

### ✅ Security Validation
- [x] File upload abuse tests passing
- [x] Sensitive field exposure tests passing
- [x] Payment verification invalid signature test passing
- [x] Chat endpoint never-500 test passing
- [x] Admin route protection tests passing
- [x] Cross-user data isolation tests passing

### ✅ CI/CD Pipeline
- [x] backend-integration-tests job added
- [x] post-deploy-smoke job added
- [x] All CI jobs configured with proper environment variables
- [x] Branch protection rules documented
- [x] Deployment workflow validated

### ✅ Production Readiness
- [x] Health endpoint operational
- [x] Health endpoint degraded state handling
- [x] Environment configuration templates complete
- [x] Deployment documentation exists
- [x] Production-ready Dockerfiles validated
- [x] Startup scripts validated
- [x] Nginx configuration validated
- [x] Worker separation validated

---

## Deployment Day Checklist

### Before Deployment

- [ ] Run full test suite against staging
  ```bash
  cd mindguard-ai/backend
  TEST_BASE_URL=https://staging-api.mindguard.care npm run test:all
  ```

- [ ] Run E2E tests against staging
  ```bash
  cd mindguard-ai/frontend
  PLAYWRIGHT_BASE_URL=https://staging.mindguard.care npx playwright test
  ```

- [ ] Run load smoke test against staging
  ```bash
  cd mindguard-ai/backend
  k6 run --env BASE_URL=https://staging-api.mindguard.care tests/load/k6-smoke.js
  ```

- [ ] Verify all environment variables are set in production secrets
  - MONGODB_URI
  - JWT_SECRET
  - JWT_REFRESH_SECRET
  - ENCRYPTION_KEY
  - GEMINI_API_KEY
  - RAZORPAY_KEY_ID
  - RAZORPAY_KEY_SECRET
  - RAZORPAY_WEBHOOK_SECRET
  - CLOUDINARY credentials
  - TWILIO credentials
  - DAILY_API_KEY
  - REDIS_URL
  - FRONTEND_URL

- [ ] Backup current production database
  ```bash
  # MongoDB Atlas: Create manual snapshot
  # Or run backup script
  cd mindguard-ai/backend
  node utils/backup.js
  ```

- [ ] Notify team of deployment window

### During Deployment

- [ ] Merge to main branch
- [ ] Monitor CI/CD pipeline
  - frontend build
  - backend check
  - backend-integration-tests
  - docker-build
  - production-readiness
  - post-deploy-smoke

- [ ] Watch deployment logs in real-time
- [ ] Monitor error rate in Sentry/logs

### Post-Deployment (First 10 Minutes)

- [ ] Verify post-deploy-smoke job passed
- [ ] Manual smoke test checks:
  - [ ] GET https://api.mindguard.care/api/health returns 200
  - [ ] GET https://app.mindguard.care/ loads
  - [ ] Register a test user
  - [ ] Login with test user
  - [ ] Dashboard loads
  - [ ] Chat sends a message
  - [ ] Doctor listing loads
  - [ ] Delete test user

- [ ] Check monitoring dashboards
  - [ ] Error rate < 5%
  - [ ] Response time p95 < 2000ms
  - [ ] Database connections healthy
  - [ ] Redis connections healthy
  - [ ] Worker heartbeat present

### Post-Deployment (First Hour)

- [ ] Monitor error rate (should stay < 5%)
- [ ] Monitor response times (p95 < 2000ms)
- [ ] Check Socket.io connections (should be > 0)
- [ ] Verify no new error types in Sentry
- [ ] Check worker logs for cron execution
- [ ] Verify no alerts triggered

### Post-Deployment (First Day)

- [ ] Review Sentry for new error types
- [ ] Compare MongoDB connection pool to baseline
- [ ] Verify all cron jobs executed successfully
  - [ ] Session reminder cron
  - [ ] Subscription expiry check
  - [ ] Relapse detection cron
  - [ ] Weekly report cron (if scheduled)

- [ ] Check backup completion
- [ ] Review audit logs for anomalies

---

## Rollback Procedure

### When to Rollback

Rollback immediately if:
- [ ] Error rate exceeds 10% for more than 5 minutes
- [ ] /api/health returns non-200
- [ ] Auth (login/register) is broken
- [ ] Payment flow is broken
- [ ] Database connection is lost

### Rollback Steps

1. **Identify previous stable version**
   ```bash
   git log --oneline -10
   # Find the last stable commit SHA
   ```

2. **Trigger rollback via CI/CD**
   ```bash
   # Railway/Render: Click "Rollback to previous deploy" in UI
   # Or re-deploy previous image tag
   ```

3. **Verify rollback**
   ```bash
   # Run smoke test against production
   cd mindguard-ai/backend
   TEST_BASE_URL=https://api.mindguard.care \
   FRONTEND_URL=https://app.mindguard.care \
   npm run test:phase9
   ```

4. **Check health endpoint**
   ```bash
   curl https://api.mindguard.care/api/health
   # Should return: {"status":"ok","dbState":1}
   ```

5. **Notify team of rollback completion**

6. **Investigate root cause**
   - Review deployment logs
   - Check Sentry error reports
   - Review database migration logs (if any)
   - Check environment variable changes

---

## Emergency Contacts

- **On-Call Engineer:** [Your Name/Contact]
- **DevOps Lead:** [Name/Contact]
- **Product Manager:** [Name/Contact]
- **Alert Email:** ops@mindguard.care

---

## Monitoring URLs

- **Production API:** https://api.mindguard.care
- **Production Frontend:** https://app.mindguard.care
- **Health Endpoint:** https://api.mindguard.care/api/health
- **Sentry Dashboard:** [Your Sentry URL]
- **MongoDB Atlas:** [Your Atlas URL]
- **Railway/Render Dashboard:** [Your hosting dashboard]

---

## Test Execution Quick Reference

```bash
# Backend tests
cd mindguard-ai/backend
npm run test:phase4   # API tests
npm run test:phase5   # Database tests
npm run test:phase6   # Security tests
npm run test:phase9   # Smoke test
npm run test:all      # All tests

# Frontend tests
cd mindguard-ai/frontend
npx playwright test

# Load tests
cd mindguard-ai/backend
k6 run --env BASE_URL=<url> tests/load/k6-smoke.js
```

---

## Success Criteria

Deployment is considered successful when:
- ✅ All 10 smoke test checks pass
- ✅ Error rate < 5% for first hour
- ✅ Response time p95 < 2000ms
- ✅ No critical errors in Sentry
- ✅ All cron jobs execute successfully
- ✅ Worker heartbeat present
- ✅ No rollback triggered

---

**Document Version:** 1.0  
**Last Updated:** April 14, 2026  
**Next Review:** Before next production deployment
