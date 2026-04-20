# MindGuard AI � Deployment & Production Infrastructure Blueprint
MindGuard AI — Deployment & Production Infrastructure Blueprint
Built on top of: Production Architecture (P1), Performance Blueprint (P2), Security & Scale Blueprint (P3), Page Redesign Architecture (P4), Admin/Developer Console Architecture (P5), Auth + Verification + Payment Trust Architecture (P6). This document covers ONLY the deployment, dockerization, CI/CD, monitoring, backup, and production operations layer.

1. Production Hosting Architecture
Frontend — Next.js
Recommended host: Vercel (primary) or Railway (budget alternative).

Vercel is the natural fit for Next.js. It handles SSR, ISR, edge functions, automatic preview deployments per PR, and CDN distribution globally with zero config. The NEXT_PUBLIC_* env vars inject cleanly at build time.

Production domain: app.mindguard.care
Preview deployments: auto-generated per PR branch
Static assets served from Vercel's edge CDN automatically
No Nginx needed in front of Next.js when on Vercel
If self-hosting on a VPS: run next start behind Nginx as a reverse proxy on port 3000, with PM2 for process management.

Backend — Node.js + Express
Recommended host: Railway or Render (startup phase), AWS EC2 / DigitalOcean Droplet (production scale).

Run as a single Node process initially on Railway/Render
Production: 2 instances minimum behind a load balancer (Nginx or cloud ALB)
Port: 5000 internally, exposed via reverse proxy on 443
The existing server.js is the entry point — no changes needed for basic deployment
Worker Process
Separate deployment from the API. Same host as backend but a different process/container.

Entry point: worker.js (to be created — runs startAllCronJobs() only, no Express server)
On Railway/Render: deploy as a second "service" pointing to worker.js
On Docker: separate container using the same image with CMD ["node", "worker.js"]
Database — MongoDB
MongoDB Atlas (already in use).

Startup: M10 cluster, single region (Mumbai — ap-south-1 for India latency)
Production: M20 with 1 read replica
IP allowlist: only backend server IPs + your office/VPN IP
Never expose Atlas connection string in any client-side code or public repo
Storage — Cloudinary
Already in use. No change needed at startup.

doctor-documents/ folder: access_mode: authenticated
profile-photos/ folder: public read
reports/ folder: authenticated, signed URLs only
Migration path at scale: AWS S3 + CloudFront (when storage exceeds ~50GB)
Cache / Redis
Upstash Redis (serverless, free tier available) for startup. Redis Cloud or self-hosted Redis on the same VPS for production.

Required before going multi-instance (per security + performance blueprints):

OTP storage
Rate limiting counters
Socket.io Redis adapter
Session/subscription cache
BullMQ job queues (when introduced)
2. Dockerization Plan
Three containers: frontend, backend, worker. One shared docker-compose.yml for local dev and staging.

Frontend Dockerfile
# Stage 1: build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --legacy-peer-deps
COPY . .
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_SOCKET_URL
ARG NEXT_PUBLIC_RAZORPAY_KEY_ID
ARG NEXT_PUBLIC_DAILY_DOMAIN
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
RUN npm run build

# Stage 2: runtime
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
USER appuser
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1
CMD ["node", "server.js"]
Requires output: 'standalone' in next.config.js.

Backend Dockerfile
# Stage 1: deps
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# Stage 2: runtime
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=deps /app/node_modules ./node_modules
COPY . .
USER appuser
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://localhost:5000/api/health || exit 1
CMD ["node", "server.js"]
Worker Dockerfile
Same image as backend, different CMD:

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
COPY --from=deps /app/node_modules ./node_modules
COPY . .
USER appuser
# No EXPOSE — worker has no HTTP server
HEALTHCHECK --interval=60s --timeout=10s --retries=3 \
  CMD node -e "require('./utils/cronJobs'); process.exit(0)" || exit 1
CMD ["node", "worker.js"]
worker.js (minimal entry point to create)
require('dotenv').config();
const { connectDB } = require('./config/db');
const { startAllCronJobs } = require('./utils/cronJobs');
const { ensureIndexes } = require('./utils/ensureIndexes');
const logger = require('./utils/logger');

connectDB().then(() => {
  startAllCronJobs();
  setImmediate(() => ensureIndexes().catch(() => {}));
  logger.info('MindGuard Worker started');
});

process.on('SIGINT', async () => {
  const { disconnectDB } = require('./config/db');
  await disconnectDB();
  process.exit(0);
});
docker-compose.yml (local dev / staging)
version: '3.9'
services:
  backend:
    build: ./backend
    ports: ["5000:5000"]
    env_file: ./backend/.env
    depends_on: [redis]
    restart: unless-stopped

  worker:
    build:
      context: ./backend
      dockerfile: Dockerfile.worker
    env_file: ./backend/.env
    depends_on: [redis, backend]
    restart: unless-stopped

  frontend:
    build:
      context: ./frontend
      args:
        NEXT_PUBLIC_API_URL: http://backend:5000/api
        NEXT_PUBLIC_SOCKET_URL: http://backend:5000
    ports: ["3000:3000"]
    depends_on: [backend]
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports: ["80:80", "443:443"]
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/certs:/etc/nginx/certs:ro
    depends_on: [frontend, backend]
    restart: unless-stopped
Image Hardening
Use node:20-alpine — minimal attack surface
Run as non-root user (appuser) in all containers
No dev dependencies in production images (--omit=dev)
No secrets baked into images — all via env vars at runtime
.dockerignore must exclude: node_modules, .env, .git, tests/, *.test.js
3. Worker Separation Strategy
Why Separate
The current server.js calls startAllCronJobs() inside the same process as the Express API. This means:

A slow cron (weekly report for 200 users) competes with live API requests for the Node.js event loop
A cron crash can destabilize the API server
You cannot scale cron workers independently from API servers
Under horizontal scaling (2+ API instances), every instance runs every cron — causing duplicate emails, duplicate notifications, and duplicate DB writes
Jobs That Must Run in the Worker Process
Job	Why
startWeeklyReportCron	Loops 200 users, sends emails — heavy I/O
startWelcomeEmailCron	Nodemailer calls in a loop
startMonthlyReconciliationCron	Aggregation + email
startForumAIScreeningCron	Gemini API calls every 5 min
startRelapseDetectionCron	MongoDB aggregation pipeline
scheduleBackup (from backup.js)	File I/O + DB dump
PDF report generation (future)	CPU-intensive, blocks event loop
Daily.co room creation (future)	External API call in booking flow
Jobs That Can Stay In-Process (lightweight)
Job	Reason
startSessionReminderCron	Simple DB query + WhatsApp call
startSubscriptionExpiryCheckCron	Simple find + update
startFollowUpReminderCron	Simple find + notification create
startAICheckInCron	Small user set (limit 50)
startDataRetentionCron	deleteMany with index — fast
For now, move ALL crons to worker.js and remove startAllCronJobs() from server.js. This is the safest approach and eliminates the duplicate-execution problem immediately.

4. Environment Strategy
Three Environments
Environment	Purpose	Infrastructure
development	Local dev, feature work	docker-compose or bare Node
staging	Pre-production validation, QA, PR previews	Separate Railway/Render service
production	Live users	Separate Railway/Render/VPS
Each environment has its own:

MongoDB Atlas cluster (dev: M0 free, staging: M10, production: M10+)
Cloudinary account or separate folder prefix
Redis instance
.env file — never shared between environments
Environment Variables
All secrets are injected at runtime via environment variables. Never hardcoded. Never committed.

# Core
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://app.mindguard.care

# Database
MONGODB_URI=mongodb+srv://...

# Auth
JWT_SECRET=<256-bit random>
JWT_REFRESH_SECRET=<256-bit random>

# Redis
REDIS_URL=redis://...

# AI
GEMINI_API_KEY=...

# Payments
RAZORPAY_KEY_ID=...
RAZORPAY_KEY_SECRET=...

# Storage
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

# Email
ALERT_EMAIL=...
ALERT_EMAIL_PASSWORD=...

# Comms
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_FROM=...

# Video
DAILY_API_KEY=...
DAILY_DOMAIN=...

# Google Auth
GOOGLE_CLIENT_ID=...
Secrets Management
Development: .env file (gitignored — already done)
Staging/Production: platform secrets UI (Railway, Render, Vercel) or AWS Secrets Manager
Never pass secrets as Docker build args — only as runtime env vars
Rotate JWT_SECRET and JWT_REFRESH_SECRET immediately if a breach is suspected (invalidates all sessions platform-wide — use as last resort)
CI/CD: store secrets in GitHub Actions Secrets, never in workflow YAML
5. CI/CD Pipeline Design
The existing deploy.yml covers frontend build + backend syntax check. This is the expanded pipeline.

Full Pipeline (GitHub Actions)
PR opened / push to any branch:
  → lint (ESLint frontend)
  → typecheck (tsc --noEmit)
  → backend syntax check (existing node require scan)
  → unit tests (jest --forceExit)

Push to `develop` branch:
  → all above
  → build Docker images
  → push to registry (GHCR or Docker Hub)
  → deploy to STAGING automatically
  → run smoke test against staging URL

Push to `main` branch (production release):
  → all above
  → require manual approval gate
  → tag release (v1.x.x)
  → deploy to PRODUCTION
  → run post-deploy smoke test
  → notify team on success/failure
Expanded deploy.yml Structure
name: MindGuard CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  lint-typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm', cache-dependency-path: frontend/package-lock.json }
      - run: npm ci --legacy-peer-deps
        working-directory: frontend
      - run: npx tsc --noEmit
        working-directory: frontend
      - run: npx eslint . --max-warnings 0
        working-directory: frontend

  backend-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm', cache-dependency-path: backend/package-lock.json }
      - run: npm ci
        working-directory: backend
      - run: npm test
        working-directory: backend
        env:
          NODE_ENV: test
          JWT_SECRET: ci_test_secret
          MONGODB_URI: ''

  build-images:
    needs: [lint-typecheck, backend-test]
    if: github.ref == 'refs/heads/main' || github.ref == 'refs/heads/develop'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - name: Build and push backend
        uses: docker/build-push-action@v5
        with:
          context: ./backend
          push: true
          tags: ghcr.io/${{ github.repository }}/backend:${{ github.sha }}
      - name: Build and push frontend
        uses: docker/build-push-action@v5
        with:
          context: ./frontend
          push: true
          tags: ghcr.io/${{ github.repository }}/frontend:${{ github.sha }}
          build-args: |
            NEXT_PUBLIC_API_URL=${{ secrets.NEXT_PUBLIC_API_URL }}
            NEXT_PUBLIC_SOCKET_URL=${{ secrets.NEXT_PUBLIC_SOCKET_URL }}

  deploy-staging:
    needs: build-images
    if: github.ref == 'refs/heads/develop'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to staging
        run: |
          curl -X POST "${{ secrets.STAGING_DEPLOY_WEBHOOK }}" \
            -H "Authorization: Bearer ${{ secrets.DEPLOY_TOKEN }}" \
            -d '{"image_tag":"${{ github.sha }}"}'
      - name: Smoke test staging
        run: |
          sleep 30
          curl -f "${{ secrets.STAGING_URL }}/api/health" || exit 1

  deploy-production:
    needs: build-images
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production   # requires manual approval in GitHub
    steps:
      - name: Tag release
        run: |
          git tag v$(date +%Y%m%d%H%M%S)-${{ github.sha }}
          git push --tags
      - name: Deploy to production
        run: |
          curl -X POST "${{ secrets.PROD_DEPLOY_WEBHOOK }}" \
            -H "Authorization: Bearer ${{ secrets.DEPLOY_TOKEN }}" \
            -d '{"image_tag":"${{ github.sha }}"}'
      - name: Post-deploy smoke test
        run: |
          sleep 45
          curl -f "${{ secrets.PROD_URL }}/api/health" || exit 1
Rollback Strategy
Every production deploy is tagged with a git SHA and timestamp
To rollback: re-deploy the previous image tag via the deploy webhook with the old SHA
Railway/Render both support one-click rollback to previous deploy in their UI
Database migrations (if any) must be backward-compatible — never deploy a migration that breaks the previous app version
Keep the last 5 production image tags in the registry at all times
Build Artifact Validation
Before any deploy webhook fires:

Docker image must have passed a docker run --rm image node -e "require('./server')" smoke load
Frontend build must produce a .next/standalone directory
Health check endpoint must return 200 within 45 seconds of container start
6. Monitoring and Observability
Logs
Winston is already configured in 
logger.js
. In production:

Set LOG_LEVEL=info in production, debug in staging
Ship logs to Logtail (free tier) or Datadog via Winston transport
Log format: structured JSON — already the case with Winston
Never log raw passwords, JWT tokens, OTP codes, or full request bodies containing sensitive fields
The securityLogger.js already captures 4xx/5xx — ensure it ships to the same log destination
Metrics
Use Prometheus + Grafana (self-hosted) or Datadog APM (managed).

Key metrics to track:

API request rate, p50/p95/p99 latency per endpoint
Error rate (4xx, 5xx) per endpoint
MongoDB connection pool utilization
Redis hit/miss ratio
Active Socket.io connections
Cron job execution time and success/failure count
Memory and CPU per container
Add a /api/metrics endpoint (Prometheus format) using prom-client npm package. Gate it behind an internal IP check — never expose publicly.

Uptime Checks
Use Better Uptime (free tier) or UptimeRobot:

GET /api/health — check every 1 minute, alert if down for 2 consecutive checks
Frontend landing page (/) — check every 5 minutes
Alert channels: email + Slack/WhatsApp to on-call
API Health
The existing /api/health endpoint returns dbState (Mongoose connection readyState). Extend it:

app.get('/api/health', async (req, res) => {
  const dbOk = mongoose.connection.readyState === 1;
  // optionally ping Redis here
  res.status(dbOk ? 200 : 503).json({
    status: dbOk ? 'ok' : 'degraded',
    db: dbOk ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version,
  });
});
Worker Health
Worker has no HTTP server, so health is monitored via:

Log output — if no cron log lines appear for >2 hours, alert
Process exit code — PM2 or Docker restart policy catches crashes
Add a heartbeat: worker writes a Redis key worker:heartbeat with TTL 10 minutes on every cron tick. A separate monitor checks this key exists.
Database Health
MongoDB Atlas provides built-in monitoring:

Enable Atlas alerts for: connection count > 80% of max, replication lag > 10s, disk utilization > 80%
Set up Atlas email alerts to the ops email
Frontend Error Monitoring
Integrate Sentry in the Next.js frontend:

Captures unhandled JS errors, failed API calls, and React render errors
Source maps uploaded at build time for readable stack traces
Set SENTRY_DSN as an env var — never hardcode
Filter out known non-critical errors (e.g., network timeouts on slow mobile)
Alerts Summary
Condition	Severity	Channel
/api/health returns non-200 for 2 min	Critical	Email + WhatsApp
Error rate > 5% for 5 min	High	Email
MongoDB disconnected	Critical	Email + WhatsApp
Worker heartbeat missing > 15 min	High	Email
Disk > 80% on any server	High	Email
Failed login spike > 100/min	High	Email
Cron job failure (any)	Medium	Email
SSL cert expiry < 14 days	High	Email
7. Backup and Recovery
Database Backups
MongoDB Atlas provides automated backups on M10+:

Enable Continuous Cloud Backup on Atlas (point-in-time recovery up to 7 days)
Daily snapshots retained for 7 days, weekly for 4 weeks, monthly for 12 months
Backup storage region: same as cluster (Mumbai)
The existing 
backup.js
 runs a daily backup at 2am IST via scheduleBackup. This creates a JSON export stored in backend/backups/. This is a secondary backup — not a replacement for Atlas backups.

Harden the existing backup:

Upload the JSON backup file to a private S3 bucket or Cloudinary private folder immediately after creation
Delete local backup files after successful upload (don't accumulate on disk)
Encrypt backup files before upload using AES-256 (use existing 
encrypt.js
)
Retain 30 days of backups in S3
Storage Backups
Cloudinary:

Enable Cloudinary's backup feature (available on paid plans) — backs up to your own S3 bucket
Doctor documents and reports are the critical assets — profile photos are re-uploadable
Restore Testing
Backup without a tested restore is not a backup. Monthly restore drill:

Pick a random daily backup from Atlas
Restore to a temporary Atlas cluster (M0 free tier)
Run phase5_database.test.js against the restored cluster
Verify record counts match expected ranges
Destroy the temporary cluster
Document the restore time — target: full restore in under 30 minutes.

Disaster Recovery Plan
Scenario	RTO	RPO	Action
API server crash	< 5 min	0	Docker restart policy / Railway auto-restart
Database connection lost	< 2 min	0	Mongoose auto-reconnect (already configured)
Full server loss	< 30 min	< 24h	Redeploy from Docker image + restore from Atlas backup
Database corruption	< 2h	< 1h	Atlas point-in-time restore
Cloudinary account loss	< 4h	< 24h	Restore from S3 backup to new Cloudinary account
Full platform compromise	< 4h	< 24h	Rotate all secrets, redeploy clean images, restore DB
RTO = Recovery Time Objective (how fast you're back up) RPO = Recovery Point Objective (how much data you can afford to lose)

8. Domain and SSL Readiness
Domain Setup
mindguard.care          → landing page (Vercel or static host)
app.mindguard.care      → Next.js frontend (Vercel)
api.mindguard.care      → Express backend (Railway/Render/VPS)
DNS provider: Cloudflare (recommended — free SSL, WAF, DDoS protection, CDN).

HTTPS
Cloudflare handles SSL termination at the edge for all domains
Set Cloudflare SSL mode to Full (Strict) — requires a valid cert on the origin server too
Origin cert: use Cloudflare Origin CA certificate (free, 15-year validity) on the backend server
Never run production on HTTP — enforce HTTPS redirect at Cloudflare level
Certificate Renewal
Cloudflare edge certs: auto-renewed by Cloudflare, no action needed
Origin cert: Cloudflare Origin CA certs are valid for 15 years — set a calendar reminder to renew before expiry
If using Let's Encrypt on a VPS: use certbot with auto-renewal cron (certbot renew --quiet)
Monitor cert expiry via UptimeRobot SSL check — alert at 14 days remaining
Secure Headers and Proxy Concerns
The existing server.js already sets Helmet with HSTS, CSP, frameguard, noSniff, and xssFilter in production. Additional:

Set app.set('trust proxy', 1) in Express when behind Cloudflare/Nginx — required for req.ip to return the real client IP (used by WAF rate limiting)
Nginx config must pass X-Forwarded-For, X-Real-IP, and X-Request-ID headers to the backend
Cloudflare: enable "Always Use HTTPS" and "Automatic HTTPS Rewrites" rules
Add Permissions-Policy header to disable unused browser features: camera=(), microphone=(), geolocation=()
Nginx Reverse Proxy Config (if self-hosting)
server {
    listen 443 ssl http2;
    server_name api.mindguard.care;

    ssl_certificate /etc/nginx/certs/origin.crt;
    ssl_certificate_key /etc/nginx/certs/origin.key;
    ssl_protocols TLSv1.2 TLSv1.3;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
        proxy_send_timeout 60s;
    }
}

server {
    listen 80;
    server_name api.mindguard.care;
    return 301 https://$host$request_uri;
}
9. Post-Deployment Checklist
Run this after every production deploy before announcing availability.

Infrastructure Checks
 /api/health returns { status: 'ok', db: 'connected' } with HTTP 200
 MongoDB Atlas shows active connections from the new server IP
 Redis connection confirmed (check worker heartbeat key exists)
 SSL cert valid, HTTPS enforced, HTTP redirects to HTTPS
 Cloudflare proxy active (orange cloud) for all domains
Auth Checks
 Register a new test user — receives welcome email
 Login with email/password — JWT returned, dashboard loads
 Login with Google OAuth — redirects correctly, user created
 Logout — subsequent API calls return 401
 Forgot password flow — OTP email received, password reset works
 2FA setup and verification works for a test account
Dashboard Checks
 Dashboard loads within 3 seconds on mobile
 Mood log widget renders, new mood log saves
 AI insights section loads (or shows graceful empty state)
 Subscription status displays correctly
Chat Checks
 Send a message — AI responds within 10 seconds
 Crisis keyword triggers crisis response with helpline numbers
 Chat history persists across page refresh
 Free tier message limit enforced after 20 messages
Doctor Listing Checks
 /doctors page loads with at least the seeded demo doctor
 Doctor profile page loads with correct data
 Booking flow initiates (slot selection → payment page)
 Verified badge only shows on approved doctors
Report and Notification Checks
 Notification bell shows unread count
 Marking notification as read works
 Report page loads (or shows empty state if no data)
 PDF export generates and downloads without error
Admin Checks
 Admin login works with admin credentials
 Admin panel loads user list
 Doctor verification queue visible
 Audit log shows recent entries
Worker / Cron Checks
 Worker process is running (check Railway/Render service status)
 Worker heartbeat Redis key exists
 No cron error logs in the last 30 minutes
10. Production Rollout Strategy
Phase 1 — Staging Validation (1–2 days before production)
Deploy the release candidate to staging
Run the full post-deployment checklist against staging
Run k6-smoke.js against staging API — all thresholds must pass
Run Playwright e2e suite against staging — all tests must pass
Have one team member do a full user journey manually: register → onboard → chat → book → pay (test mode)
Check staging logs for any new errors or warnings
Phase 2 — Production Release
Merge develop → main after staging sign-off
CI pipeline runs — manual approval gate in GitHub Actions required
Deploy triggers — monitor Railway/Render deploy logs in real time
Run post-deployment checklist within 5 minutes of deploy completing
Watch error rate in Sentry/Datadog for 30 minutes post-deploy
If error rate is normal: announce release
Phase 3 — Phased Traffic (for major releases)
For significant feature releases (new payment flow, new booking system):

Deploy to production but keep the feature behind a feature flag
Enable for 5% of users first (can use a simple userId % 20 === 0 check)
Monitor for 24 hours, then enable for 100%
Hotfix Readiness
Hotfix branch: hotfix/description cut from main
Hotfix CI: same pipeline but skips the manual approval gate (configured in GitHub environment settings)
Hotfix deploy: direct to production after passing lint + tests
Post-hotfix: merge back to both main and develop
Rollback Decision Rules
Rollback immediately (no discussion) if:

Error rate exceeds 10% for more than 5 minutes post-deploy
/api/health returns non-200
Auth (login/register) is broken
Payment flow is broken
Database connection is lost
Rollback after investigation if:

A specific non-critical feature is broken
Performance degradation > 50% on a single endpoint
A non-blocking UI bug affects more than 20% of users
How to rollback:

Railway/Render: click "Rollback to previous deploy" in the UI (< 2 minutes)
Docker: re-deploy previous image tag via webhook with old SHA
Database: only roll back if a migration was applied — use Atlas point-in-time restore
11. MindGuard-Specific Production Risks
Cron Blocking Issues
Risk: startAllCronJobs() runs in the same process as the Express API. A slow weekly report loop (200 users) can delay API responses.

Mitigation: Move all crons to worker.js (see Section 3). The safeAsync + setImmediate pattern already in cronJobs.js is the correct interim approach — keep it.

Watch for: cron jobs that call require() inside the loop (e.g., weeklyReport.js, emailService.js). These are fine in Node.js (modules are cached after first require) but add a small overhead on first call.

Stale Frontend Chunks
Risk: After a Next.js deploy, users with the old app open in their browser will try to load JS chunks that no longer exist on the CDN,

Est. Credits Used: 1.26
Elapsed time: 5m 21s


q   `
Revert

Continuing Section 11 — MindGuard-Specific Production Risks:

Stale Frontend Chunks
Risk: After a Next.js deploy, users with the old app open will try to load JS chunks that no longer exist on the CDN, causing a blank screen or ChunkLoadError.

Mitigation:

Add a global error boundary in 
layout.tsx
 that catches ChunkLoadError and calls window.location.reload() once
Next.js hashes chunk filenames on every build — old chunks are gone after deploy. The reload fetches the new ones.
Set Cache-Control: no-cache on the Next.js /_next/data/ path at the CDN level so data fetches always hit the latest build
Service Worker / PWA Issues
Risk: The existing 
sw.js
 caches the app shell. After a deploy, users may be served the old cached version for hours.

Mitigation:

Increment the CACHE_VERSION constant in sw.js on every production deploy (automate this in the CI pipeline with a build step that injects the git SHA as the cache version)
The service worker's activate event must call clients.claim() and delete old caches immediately
Add a "New version available — tap to refresh" banner in the frontend that fires when the service worker detects an update (registration.onupdatefound)
AI Service Delays
Risk: Gemini API has variable latency. The current fallback chain tries up to 4 models with 9-second timeouts each — worst case 36 seconds before a smart fallback response.

Mitigation (already covered in performance blueprint, reinforced here):

Reduce per-model timeout to 6 seconds
Show a typing indicator immediately on message send — users tolerate waiting if they see activity
The buildSmartFallback() function is the safety net — ensure it always fires within 100ms
Monitor Gemini API error rate in production. If it exceeds 20% over 10 minutes, alert the team — it may indicate an API key quota issue or a Gemini outage
Doctor Verification Queue Buildup
Risk: Doctors submit registration forms but admin doesn't review them within 48 hours. The queue grows, doctors get frustrated, and the platform loses supply-side trust.

Mitigation:

The security blueprint already recommends a 48-hour SLA alert — implement it: a cron job (in the worker) checks daily for doctors in pending status for more than 48 hours and sends an email to the admin
Add a badge count on the admin panel's doctor verification tab showing pending count — already planned in the admin console spec
For the first 50 doctors: manual review is fine. Beyond that, consider a needs_correction fast-path where minor issues are flagged back to the doctor without full rejection
Notification Failures
Risk: Email (Nodemailer via Gmail) and WhatsApp (Twilio) are external services. If either goes down or credentials expire, users miss session reminders, OTPs, and weekly reports silently.

Mitigation:

The existing isEmailConfigured() check in emailService.js prevents crashes — keep it
Add a notification delivery log: every email/WhatsApp send attempt should log success or failure to a NotificationLog collection (or at minimum to Winston with warn level on failure)
For OTP specifically: if email fails, fall back to showing the OTP in the API response only in development — never in production
Monitor Gmail sending limits: free Gmail allows 500 emails/day. At scale, migrate to SendGrid or AWS SES (both have generous free tiers and are more reliable)
Set up a Twilio webhook for delivery status — log failed WhatsApp messages for retry
12. Recommended Implementation Order
Do First (before any public launch)
These are blockers. Nothing ships without these.

Create worker.js and remove startAllCronJobs() from server.js — prevents cron/API conflicts and duplicate execution under scaling
Set app.set('trust proxy', 1) in server.js — required for correct IP detection behind Cloudflare/Nginx
Set up Cloudflare in front of all domains — free SSL, DDoS protection, CDN
Configure MongoDB Atlas IP allowlist — only backend server IPs
Set up UptimeRobot monitoring on /api/health and the frontend URL
Verify all .env secrets are in Railway/Render/Vercel secrets UI — not in any committed file
Run the full post-deployment checklist (Section 9) against staging before first production deploy
Enable Atlas Continuous Cloud Backup
Do Second (within first 2 weeks of launch)
Add Redis (Upstash free tier) and move OTP storage + rate limiting counters to Redis — required before any horizontal scaling
Add Sentry to the Next.js frontend — you need error visibility from day one with real users
Set up Winston log shipping to Logtail or Datadog — structured logs in production
Automate sw.js cache version bump in CI pipeline
Add the worker heartbeat Redis key and a monitor for it
Extend /api/health to include Redis ping and return 503 if degraded
Set up Atlas email alerts for connection count and disk utilization
Do Later (before scaling beyond 1,000 MAU)
Add Redis adapter to Socket.io — required before running 2+ backend instances
Introduce BullMQ for PDF generation and email queues — offloads heavy jobs from the worker cron loop
Add Prometheus /api/metrics endpoint + Grafana dashboard
Set up monthly restore drill for Atlas backups
Migrate email sending from Gmail to SendGrid or AWS SES
Add Dockerfile.worker and update docker-compose.yml for full containerized local dev
Expand CI pipeline with staging auto-deploy and smoke test (Section 5)








