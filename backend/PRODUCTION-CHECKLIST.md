# MindGuard AI — Production Deployment Checklist

Use this checklist before every production deployment. All items must be ✅ before going live.

---

## 🔐 Security

- [ ] `JWT_SECRET` is cryptographically random (min 64 hex chars)
- [ ] `JWT_REFRESH_SECRET` is cryptographically random (min 64 hex chars)
- [ ] `ENCRYPTION_KEY` is exactly 64 hex characters (AES-256)
- [ ] `ADMIN_USERNAME` is changed from the default `admin`
- [ ] `ENABLE_DEV_OTP` is NOT set to `true`
- [ ] `.env` file is NOT committed to git
- [ ] MongoDB Atlas IP whitelist is configured (not 0.0.0.0/0 unless necessary)
- [ ] MongoDB Atlas user has minimum required permissions (readWrite on app DB only)
- [ ] All API keys are production keys (not test/sandbox keys)
- [ ] Razorpay is in live mode (not test mode)
- [ ] HTTPS is enforced (HTTP → HTTPS redirect active)
- [ ] CORS `FRONTEND_URL` is set to the production frontend URL only
- [ ] Security headers are active (Helmet, CSP, HSTS)

---

## 🌐 Infrastructure

- [ ] `NODE_ENV=production` is set
- [ ] `MONGODB_URI` points to production Atlas cluster (M10+)
- [ ] `REDIS_URL` is configured (Upstash or managed Redis)
- [ ] `FRONTEND_URL` is set to the production frontend URL
- [ ] `PORT` is set (default: 5000)
- [ ] Worker process is deployed separately (`npm run worker`)
- [ ] `WORKER_ENABLED=true` is set on the worker service
- [ ] Health check endpoint responds: `GET /api/health` → `{"status":"ok"}`
- [ ] Readiness endpoint responds: `GET /api/ready` → `{"status":"ready"}`

---

## 💳 Payments

- [ ] `RAZORPAY_KEY_ID` is the live key (starts with `rzp_live_`)
- [ ] `RAZORPAY_KEY_SECRET` is the live secret
- [ ] `RAZORPAY_WEBHOOK_SECRET` matches the secret in Razorpay dashboard
- [ ] Razorpay webhook URL is configured: `https://api.mindguard.ai/api/payments/webhook`
- [ ] Subscription webhook URL is configured: `https://api.mindguard.ai/api/subscription/webhook`
- [ ] Test payment flow end-to-end in production (use ₹1 test booking)

---

## 📧 Notifications

- [ ] `ALERT_EMAIL` is set to a production Gmail address
- [ ] `ALERT_EMAIL_PASSWORD` is a Gmail App Password (not the account password)
- [ ] Email sending tested: password reset, booking confirmation
- [ ] `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` are set
- [ ] WhatsApp webhook configured in Twilio console: `https://api.mindguard.ai/whatsapp/webhook`
- [ ] WhatsApp message tested end-to-end

---

## 🎥 Video Sessions

- [ ] `DAILY_API_KEY` is set (production Daily.co key)
- [ ] `NEXT_PUBLIC_DAILY_DOMAIN` is set on the frontend
- [ ] Video session creation tested end-to-end
- [ ] Camera/microphone permissions work in the session page

---

## 🤖 AI Features

- [ ] `GEMINI_API_KEY` is set (production Google AI key)
- [ ] AI chat tested: sends message, receives response
- [ ] Session summary generation tested
- [ ] Mood insights generation tested
- [ ] Care path recommendation tested

---

## ☁️ File Storage

- [ ] `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` are set
- [ ] Profile photo upload tested
- [ ] Doctor document upload tested
- [ ] Cloudinary upload preset configured (if using unsigned uploads)

---

## 🔑 Authentication

- [ ] User registration flow tested (email + OTP)
- [ ] User login tested (email/phone + password)
- [ ] Google OAuth tested (redirect URI configured in Google Cloud Console)
- [ ] Doctor login tested
- [ ] Admin login tested (hidden URL: `/admin-login`)
- [ ] 2FA setup and verification tested
- [ ] Password reset flow tested (email received)
- [ ] Token refresh tested (access token expires, refresh works)
- [ ] Logout tested (tokens invalidated)

---

## 📊 Database

- [ ] MongoDB indexes are created: `node utils/ensureIndexes.js`
- [ ] Recovery programs seeded: `node utils/seedPrograms.js`
- [ ] Demo doctors seeded (optional): `node utils/seedDoctors.js`
- [ ] Coupons seeded: `node utils/seedCoupons.js`
- [ ] Atlas backups enabled (automated daily backups)
- [ ] Atlas monitoring alerts configured

---

## 🚀 Deployment

- [ ] Docker images build without errors
- [ ] All containers start and pass health checks
- [ ] `docker compose ps` shows all services as `healthy`
- [ ] No `ERROR` or `WARN` messages in startup logs
- [ ] Post-deploy smoke test passes: `npm run test:phase9`
- [ ] Frontend loads at production URL
- [ ] API responds at production URL: `GET /api/health`

---

## 📱 Frontend

- [ ] `NEXT_PUBLIC_API_URL` points to production API
- [ ] `NEXT_PUBLIC_SOCKET_URL` points to production API
- [ ] `NEXT_PUBLIC_RAZORPAY_KEY_ID` is the live Razorpay key
- [ ] `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is configured
- [ ] PWA manifest and service worker are working
- [ ] Push notification permission prompt works
- [ ] All pages load without console errors
- [ ] Mobile responsive layout verified

---

## 🔍 Monitoring

- [ ] UptimeRobot (or equivalent) monitoring `GET /api/health`
- [ ] Alert email configured for downtime notifications
- [ ] Log aggregation configured (Railway logs, Papertrail, etc.)
- [ ] Error tracking configured (Sentry recommended)
- [ ] Worker health monitored: `GET http://worker:5001/health`

---

## 📋 Final Sign-off

| Check | Owner | Status |
|-------|-------|--------|
| Security review | Security Lead | ☐ |
| Payment flow tested | QA | ☐ |
| Load test passed | DevOps | ☐ |
| Backup verified | DevOps | ☐ |
| Rollback plan ready | DevOps | ☐ |

**Deployment approved by:** ___________________  
**Date:** ___________________  
**Version:** ___________________
