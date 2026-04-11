# MindGuard AI — Master Execution Roadmap

> Single source of truth for implementation planning.
> Consolidated from: mindguard-product-redesign, mindguard-auth-trust-architecture,
> mindguard-admin-console, mindguard-testing-qa-blueprint, deployment-infrastructure-blueprint,
> performance-blueprint, and security-scale-blueprint.

---

## 1. Final Product Summary

### What MindGuard Is

MindGuard AI (patient-facing) / MindGuard Care (doctor-facing) is an India-focused mental health platform that connects patients with verified mental health professionals. It operates in a high-trust context — handling sensitive personal health data, financial transactions, and professional credentials — and is subject to India's DPDP Act 2023.

### What the Current Product Includes

The codebase is a working Next.js 14 frontend + Node.js/Express backend with the following modules already partially or fully implemented:

- User auth (email/password, Google OAuth, phone OTP, 2FA)
- Doctor auth (registration, setup-password, login, 3-layer verification model)
- AI chat (Gemini fallback chain, crisis detection, session analysis)
- Assessments (PHQ-9, GAD-7 scoring)
- Mood logging and journal
- Doctor listing, profile, and booking flow
- Razorpay payment integration (order creation, verification, webhooks)
- Notifications (in-app, email, WhatsApp via Twilio)
- Community forum
- Reports and PDF export
- Admin console (partial)
- Recovery programs and care path
- Socket.io real-time messaging
- Cron jobs (session reminders, weekly reports, relapse detection, etc.)
- PWA support (service worker, manifest)
- i18n (EN/HI/MR)

### What the Platform Is Evolving Into

A production-grade, trust-first mental health platform with:
- Hardened auth (15-min JWT, Redis-backed OTP/refresh tokens, mandatory 2FA for doctors/admins)
- Full doctor trust pipeline (3-layer verification, document storage, expiry monitoring)
- Complete payment trust (Razorpay HMAC verification, payout ledger, reconciliation)
- Role-gated admin console (6 operator roles, 14 functional sections)
- Comprehensive test coverage (unit, integration, E2E, load, smoke)
- Production-ready deployment (Docker, CI/CD, monitoring, backup, rollback)
- Performance-optimized stack (Redis caching, SSE streaming, worker separation, BullMQ)

---

## 2. Unified Module Breakdown

| Module | Backend Files | Frontend Files | Status |
|---|---|---|---|
| Auth | authController, authMiddleware, twoFactorController | login, onboarding, forgot-password | Partial — needs hardening |
| Doctor Auth | doctorAuthController | doctor-login, doctors/register | Partial — needs hardening |
| Onboarding | authController (register) | onboarding/page.tsx | Partial — UX redesign needed |
| Dashboard | analyticsController | dashboard/page.tsx | Partial — consolidation needed |
| AI Chat | chatController, sessionController | chat/page.tsx, ChatWindow, ChatBubble | Partial — streaming needed |
| Assessments | assessmentController | assessment/page.tsx, results/page.tsx | Functional |
| Mood Logs | moodController | dashboard (MoodLogCard) | Functional |
| Journal | journalController | journal/page.tsx, JournalEditor | Functional |
| Doctor Verification | adminController, doctorController | admin/page.tsx (partial) | Partial — admin workflow needed |
| Doctor Listing | doctorController | doctors/page.tsx | Functional — UX redesign needed |
| Doctor Profile | doctorController | doctors/[id]/page.tsx | Functional — UX redesign needed |
| Bookings | bookingController | bookings/*, doctors/[id]/book | Functional — UX redesign needed |
| Reports | exportController, pdfGenerator | report/page.tsx, progress/page.tsx | Partial — async PDF needed |
| Settings/Privacy | authController (privacy) | settings/page.tsx | Partial — Privacy Center needed |
| Community/Forum | forumController | forum/page.tsx | Partial — moderation needed |
| Doctor Dashboard | doctorDashboardController | doctor-dashboard/page.tsx | Partial — UX redesign needed |
| Admin Console | adminController | admin/page.tsx | Partial — 6-role system needed |
| Payments | paymentController, couponController | (backend only) | Partial — hardening needed |
| Notifications | notificationController | notifications/page.tsx | Functional |
| Recovery Programs | recoveryController, carePathController | programs/*, care-path | Functional |
| Deployment/Infra | server.js, cronJobs.js, backup.js | — | Partial — worker separation needed |
| Testing/QA | tests/phase1–12, load/ | tests/e2e/01–08 | Partial — gaps to fill |

---

## 3. MVP vs Beta vs Future Scope

### MVP — Must Ship Before Public Launch

These are non-negotiable. The platform cannot go live without them.

**Auth & Security**
- Reduce JWT access token to 15 minutes (currently 7 days — critical security gap)
- Move OTP storage from in-process memory to Redis
- Store refresh token hashes in Redis, delete on logout
- Gate devOTP behind NODE_ENV !== 'production'
- Enforce mandatory 2FA for all approved doctors
- Enforce mandatory 2FA for all admin accounts
- Doctor login lockout (5 attempts, 30-min lockout)
- tokenVersion validation in protect middleware with AuditLog on mismatch

**Doctor Trust**
- 3-layer verification admin workflow (Layer 1 approve, Layer 2 approve, full approval)
- verificationHistory array on Doctor model
- Admin email notifications on new application, rejection, correction request
- Private Cloudinary document storage (access_mode: authenticated, signed URLs only)

**Payment Trust**
- Razorpay webhook signature enforcement (HMAC-SHA256, raw body)
- Webhook idempotency via AuditLog
- Server-side coupon validation (never trust client discount amount)
- Bank details encryption (AES-256-GCM for accountNumber and ifscCode)
- Booking payment status only set after payment verification (not before)

**Frontend Redesign (Core Pages)**
- Design system tokens (spacing, typography, shadows, border-radius)
- Shared components: TrustBar, Stepper, CrisisBanner, EmptyState, PrivacyMessage
- Landing page (correct section order, dual CTAs, trust signals)
- Login page (split-panel, inline errors, 2FA same-page transition)
- Onboarding (Phase A + Phase B, step persistence, completion screen)
- Dashboard (consolidated API call, session reminder, action center)
- AI Chat (SSE streaming, CrisisBanner, mobile keyboard handling)
- Doctor Listing (filter panel, debounce, doctor cards)
- Doctor Profile (trust-first hierarchy, sticky Book Now on mobile)
- Booking Flow (5-step Stepper, persistent summary, fee breakdown, confirmation)

**Testing (Release Gates)**
- All phase1–phase12 tests passing
- Crisis keyword detection tests passing
- DPDP compliance tests (phase11) passing
- Security tests (phase6) passing
- Production smoke test (phase9) passing

**Deployment**
- worker.js created and crons moved out of server.js
- Docker containers (backend, worker, frontend)
- CI/CD pipeline with unit + integration + smoke test jobs
- Environment separation (dev / staging / production)
- /api/health endpoint returning degraded on DB unavailability

### Beta — Can Ship Behind Feature Flag

These are valuable but not blocking for initial launch.

- Admin console full 6-role system (can launch with basic admin role)
- Payout model and request/approval/completion workflow
- Monthly reconciliation cron with Razorpay API comparison
- Registration expiry monitoring cron
- Per-device session tracking in Redis (selective logout)
- Magic-byte file validation (file-type library)
- ClamAV document malware scanning
- Forum moderation queue (full severity tiers, SSE alerts)
- AI operations section in admin console
- Notifications operations section in admin console
- Revenue and finance section in admin console
- Reports page redesign (emotional journey timeline, Download Report)
- Settings Privacy Center (full consent toggles, Download My Data, Delete Account flow)
- Community forum redesign (optimistic UI, moderation badge, FAB composer)
- Doctor dashboard redesign (earnings panel, verification status indicator)
- E2E tests for booking flow, doctor verification, admin console, reports
- Load test chat and report generation scenarios
- BullMQ queue introduction (email-queue, report-queue, ai-queue, booking-queue)
- PDF report generation moved to async background job

### Future Scope — Post-Launch

These require significant new infrastructure or are lower priority.

- DigiLocker integration for automated Layer 1/2 verification
- Per-device selective logout (rt:{userId}:{deviceId} Redis keys)
- ElasticSearch for forum and doctor search
- MongoDB sharding on userId
- Microservice extraction for AI chat
- AWS S3 migration from Cloudinary (at ~50GB storage)
- Facebook/X OAuth (low India adoption, not MVP)
- Prometheus + Grafana metrics endpoint
- Peer support groups (groups/page.tsx — currently a stub)
- Meditation module (meditation/page.tsx — currently a stub)
- Corporate/institutional dashboard
- WhatsApp Business API (currently Twilio — migrate at scale)
- Face-match service for doctor selfie verification
- RCI/NMC registry cross-reference automation

---

## 4. Priority-Based Implementation Roadmap

### Phase 1 — Security Hardening (Weeks 1–2)

Everything that must be fixed before any user touches production. These are critical security gaps in the current codebase.

1. Reduce JWT access token to 15 minutes; add generateDoctorToken() with 1-hour expiry
2. Create utils/redisClient.js (ioredis wrapper)
3. Move OTP storage from in-process memory to Redis (otp:{phone}, TTL 600s)
4. Store SHA-256 refresh token hashes in Redis on login/register; delete on logout
5. Validate refresh token hash in /api/auth/refresh (token rotation)
6. Confirm tokenVersion is embedded in all JWTs; add AuditLog on mismatch
7. Gate devOTP behind NODE_ENV !== 'production'; add startup assertion
8. Add requireVerifiedDoctor middleware; apply to patient-data routes
9. Enforce mandatory 2FA for admin accounts in protect middleware
10. Add admin 8-hour inactivity timeout to protect middleware
11. Add doctor login lockout (5 attempts, 30-min Redis lockout, email notification)
12. Confirm Razorpay webhook uses express.raw() and HMAC-SHA256 verification
13. Confirm webhook idempotency check covers payment.authorized, payment.captured, refund.processed
14. Encrypt bankDetails.accountNumber and bankDetails.ifscCode with AES-256-GCM

### Phase 2 — Doctor Trust & Admin Workflow (Weeks 3–4)

The doctor verification pipeline and admin console foundation.

1. Add verificationHistory array, registrationExpiryDate, digilockerVerified to Doctor model
2. Implement Layer 1 approval action in adminController (with AuditLog, email notification)
3. Implement Layer 2 approval action in adminController
4. Implement full approval (Layer 3) action — sets isVerified: true, sends approval email
5. Implement rejection and needs-correction actions with email notifications
6. Send new-application notification email on doctor registration
7. Update document upload to use access_mode: authenticated, store public_id only
8. Add signed URL generation endpoint for admin document review (15-min TTL, AuditLog)
9. Extend AuditLog model with adminId, severity, affectedResourceType fields
10. Create DoctorVerificationEvent model
11. Create UserAdminNote model
12. Extend User model role enum with 6 admin roles
13. Implement requireAdminRole middleware
14. Implement autoAuditLog middleware for all admin routes
15. Implement PII masking utility (maskEmail, maskPhone, maskBankAccount)
16. Extend getAdminStats to return all 16 required metrics
17. Implement verification queue list and bulk-assign endpoints
18. Implement user search and admin profile endpoints (with prohibited field exclusion)
19. Implement user action endpoints (suspend, unsuspend, verify, reset)

### Phase 3 — Frontend Redesign (Weeks 5–7)

The full product redesign across all 15 areas.

1. Extend design system tokens in globals.css (spacing, typography, shadows, border-radius)
2. Update Navbar (unauthenticated/patient/doctor states, mobile hamburger)
3. Update BottomNav (patient nav, doctor nav, More bottom sheet, 44px touch targets)
4. Create TrustBar, Stepper, CrisisBanner, EmptyState, PrivacyMessage components
5. Redesign Landing Page (section order, dual CTAs, sticky nav, trust signals)
6. Redesign User Login Page (split-panel, 2FA same-page transition, inline errors)
7. Redesign Onboarding (Phase A + Phase B, step persistence, skip, completion screen)
8. Redesign Doctor Login and Registration (multi-step, progress restoration, trust indicators)
9. Redesign User Dashboard (consolidated API, session reminder, action center, streak)
10. Redesign AI Chat (SSE streaming, CrisisBanner, support panel, mobile keyboard)
11. Redesign Doctor Listing (filter panel, debounce, AI-recommended section, empty state)
12. Redesign Doctor Profile (trust-first hierarchy, credentials cards, sticky CTA)
13. Redesign Booking Flow (5-step Stepper, persistent summary, slot states, confirmation)
14. Redesign Reports/Progress Page (charts, mood timeline, Download Report)
15. Redesign Settings/Privacy Center (tabbed layout, Privacy Center, Security section)
16. Redesign Community Forum (SafetyBanner, optimistic UI, moderation placeholder)
17. Redesign Doctor Dashboard (session timeline, earnings panel, verification status)

### Phase 4 — Testing, CI/CD & Production Readiness (Weeks 8–9)

Close all test gaps, wire the CI pipeline, and validate production readiness.

1. Create backend/tests/unit/ directory with scoringLogic, crisisKeywords, encrypt, waf, sanitize tests
2. Create phase7_booking_integration.test.js (slot availability, double-booking, cross-user isolation)
3. Create phase8_consent_integration.test.js (consent creation, retrieval, cross-user isolation)
4. Extend phase2_functional.test.js with doctor verification gaps
5. Extend phase4_api.test.js with payment, chat, and admin endpoint gaps
6. Extend phase5_database.test.js with health endpoint degraded state test
7. Extend phase6_security.test.js with file upload abuse and sensitive field exposure tests
8. Create phase9_smoke.test.js (10 production smoke checks)
9. Add chat load scenario and report generation scenario to k6-load.js
10. Create worker.js entry point; move all crons out of server.js
11. Create Dockerfiles (frontend, backend, worker) and docker-compose.yml
12. Expand .github/workflows/deploy.yml with unit, integration, E2E, load-smoke, post-deploy-smoke jobs
13. Configure branch protection rules on main branch
14. Run full test suite against staging; confirm all release gates pass
15. Execute production smoke test checklist

---

## 5. Sprint-Wise Execution Plan

### Sprint 1 (Week 1) — Critical Security Fixes
Focus: JWT hardening, Redis OTP/refresh tokens, devOTP gate, tokenVersion audit
Deliverables: redisClient.js, hardened authController, hardened protect middleware
Gate: phase6_security.test.js passes

### Sprint 2 (Week 2) — Auth Trust Completion
Focus: Doctor 2FA enforcement, admin 2FA + inactivity, doctor lockout, Razorpay hardening, bank encryption
Deliverables: requireVerifiedDoctor middleware, hardened doctorAuthController, encrypted bankDetails
Gate: phase10_payment_notification.test.js passes

### Sprint 3 (Week 3) — Doctor Verification Pipeline
Focus: verificationHistory model, Layer 1/2/3 admin actions, email notifications, Cloudinary signed URLs
Deliverables: Extended Doctor model, extended adminController, DoctorVerificationEvent model
Gate: Admin can complete full 3-layer verification workflow end-to-end

### Sprint 4 (Week 4) — Admin Console Backend
Focus: 6-role middleware, AuditLog extension, user management endpoints, admin stats
Deliverables: requireAdminRole, autoAuditLog, adminRoutes.js, extended adminController
Gate: All /api/admin/* routes return 403 for unauthorized roles

### Sprint 5 (Week 5) — Frontend Redesign: Foundation + Auth Pages
Focus: Design tokens, shared components, Landing, Login, Onboarding, Doctor Login/Register
Deliverables: globals.css tokens, TrustBar, Stepper, CrisisBanner, EmptyState, PrivacyMessage, redesigned auth pages
Gate: Shared components render correctly; auth E2E tests pass

### Sprint 6 (Week 6) — Frontend Redesign: Core User Journey
Focus: Dashboard, AI Chat, Doctor Listing, Doctor Profile
Deliverables: Consolidated dashboard API call, SSE streaming chat, filter panel, trust-first profile
Gate: Dashboard loads in <3s on mobile; chat streams responses

### Sprint 7 (Week 7) — Frontend Redesign: Booking + Secondary Pages
Focus: Booking Flow, Reports, Settings/Privacy Center, Forum, Doctor Dashboard
Deliverables: 5-step booking Stepper, Privacy Center toggles, forum optimistic UI, doctor dashboard timeline
Gate: Full booking flow works end-to-end in test mode

### Sprint 8 (Week 8) — Testing Gap Closure
Focus: Unit tests, new integration tests, new E2E tests, load test scenarios
Deliverables: backend/tests/unit/, phase7–9 test files, E2E specs 09–12, updated k6-load.js
Gate: All phase1–12 tests pass; E2E suite passes against staging

### Sprint 9 (Week 9) — Deployment & Production Readiness
Focus: worker.js, Docker, CI/CD pipeline, staging validation, production smoke test
Deliverables: worker.js, Dockerfiles, docker-compose.yml, expanded deploy.yml, phase9_smoke.test.js
Gate: All CI jobs pass; smoke test passes against staging; post-deploy checklist complete

---

## 6. Dependency Map

```
Redis (redisClient.js)
  ├── OTP storage (authController)
  ├── Refresh token hashes (authController, doctorAuthController)
  ├── Doctor login lockout (doctorAuthController)
  ├── Rate limiting (waf.js, authController)
  ├── Socket.io adapter (socketHandler.js)
  ├── Chat history cache (chatController)
  ├── Subscription check cache (chatController)
  ├── Notification cache (notificationController)
  ├── Doctor listing cache (doctorController)
  └── BullMQ queues (future)

Auth Hardening (Phase 1)
  └── Required by: Doctor Trust, Admin Console, all protected routes

Doctor Trust Pipeline (Phase 2)
  ├── Requires: Auth Hardening (requireVerifiedDoctor, admin 2FA)
  ├── Requires: Redis (lockout, OTP)
  └── Required by: Payment Trust (payout eligibility), Admin Console (verification workflow)

Payment Trust (Phase 1 + Phase 2)
  ├── Requires: Auth Hardening (webhook security)
  ├── Requires: Doctor Trust (payout eligibility = isVerified)
  └── Required by: Booking Flow (payment confirmation), Admin Console (finance section)

Frontend Redesign (Phase 3)
  ├── Requires: Auth Hardening (correct token behavior)
  ├── Requires: Doctor Trust (verified badge, booking eligibility)
  └── Requires: Design System Tokens (all pages depend on globals.css)

Admin Console (Phase 2 + Phase 3)
  ├── Requires: Auth Hardening (6-role middleware, admin 2FA)
  ├── Requires: Doctor Trust (verification workflow)
  └── Requires: Payment Trust (finance section, payout processing)

Testing (Phase 4)
  ├── Requires: All Phase 1–3 features implemented
  └── Required by: CI/CD pipeline (release gates)

Deployment (Phase 4)
  ├── Requires: worker.js (cron separation)
  ├── Requires: Redis (multi-instance safety)
  └── Requires: Testing (all release gates passing)

Worker Separation
  ├── Requires: Redis (BullMQ, heartbeat)
  └── Required by: Horizontal scaling, PDF async generation

BullMQ Queues (Beta)
  ├── Requires: Redis
  ├── Requires: worker.js
  └── Required by: PDF async generation, email queue, AI screening queue
```

---

## 7. Team Workstream Split

### Frontend
- Design system tokens (globals.css)
- All shared components (TrustBar, Stepper, CrisisBanner, EmptyState, PrivacyMessage)
- All 15 page redesigns (landing through doctor dashboard)
- AdminAuthGuard, AdminLayout, AdminSidebar, RoleGuard
- Admin section pages (overview, verification, users, bookings, moderation, AI ops, notifications, finance, system, audit)
- AdminNotificationTray (SSE client)
- E2E tests (Playwright, specs 01–12)
- PWA service worker cache version automation

### Backend
- redisClient.js utility
- Auth hardening (JWT lifetimes, OTP/refresh Redis, tokenVersion, devOTP gate)
- Doctor auth hardening (lockout, 2FA enforcement, 1-hour token)
- protect middleware updates (tokenVersion AuditLog, admin 2FA, admin inactivity)
- requireVerifiedDoctor middleware
- requireAdminRole middleware
- autoAuditLog middleware
- PII masking utility
- Doctor verification admin actions (Layer 1/2/3 approve, reject, needs-correction)
- Admin endpoints (stats, user management, booking ops, moderation, finance, system, audit)
- Razorpay hardening (raw body, HMAC, idempotency)
- Bank details encryption
- Payout model and workflow (Beta)
- Registration expiry cron (Beta)
- Stale application alert cron
- Unit tests (scoringLogic, crisisKeywords, encrypt, waf, sanitize)
- Integration tests (phase7–9, extensions to phase2/4/5/6)

### AI
- SSE streaming for chat endpoint (generateContentStream)
- Per-model timeout reduction (9s → 6s)
- Redis-backed chat history cache (chat:history:{userId}:{sessionId})
- Redis-backed subscription check (sub:{userId} INCR)
- Forum AI screening batch optimization (5 posts per Gemini call)
- Session analysis formalization as BullMQ job (Beta)

### Worker / Infra
- worker.js entry point
- Move all crons from server.js to worker.js
- Worker heartbeat Redis key
- Dockerfiles (frontend, backend, worker)
- docker-compose.yml
- Nginx config
- BullMQ queue setup (Beta: email-queue, report-queue, ai-queue, booking-queue)
- PDF report generation async migration (Beta)
- Daily.co room creation async migration (Beta)

### Admin / Ops
- Admin console frontend (all 10 section pages)
- Doctor verification queue workflow
- Moderation queue workflow
- Finance section (payout processing, refunds, coupon management)
- System health dashboard
- Audit log viewer

### Testing / QA
- backend/tests/unit/ (all 5 unit test files)
- phase7_booking_integration.test.js
- phase8_consent_integration.test.js
- phase9_smoke.test.js
- Extensions to phase2, phase4, phase5, phase6
- E2E specs 09–12 (booking flow, doctor verification, admin console, reports)
- k6-load.js chat and report generation scenarios
- CI/CD pipeline jobs (deploy.yml expansion)
- Branch protection rules configuration
- UAT execution (manual, all 8 UAT scenarios)

---

## 8. Risk and Blocker Summary

### Critical Risks (Must Resolve Before Any Public Launch)

**R1 — JWT 7-day access token in production**
A stolen access token is valid for 7 days. This is the single highest-severity security gap. Fix: reduce to 15 minutes in Sprint 1. Blocker for all other work.

**R2 — OTP stored in process memory**
OTP codes are stored in an in-process Map. A server restart loses all pending OTPs. Under horizontal scaling, OTPs issued by instance A cannot be verified by instance B. Fix: Redis OTP storage in Sprint 1.

**R3 — Refresh tokens not invalidated on logout**
A captured refresh token can obtain new access tokens even after the user logs out. Fix: Redis refresh token hashes in Sprint 1.

**R4 — devOTP exposed in production responses**
The fallback OTP delivery path returns the OTP in the API response body. If NODE_ENV is not correctly set in production, OTPs are exposed. Fix: strict NODE_ENV gate in Sprint 1.

**R5 — Crons running in the same process as the API**
The weekly report cron loops over 200 users and sends emails in the same Node.js event loop as the Express API. Under load, this causes API latency spikes. Under horizontal scaling, every instance runs every cron — causing duplicate emails and duplicate DB writes. Fix: worker.js separation in Sprint 9.

**R6 — No Redis in production means no horizontal scaling**
Without Redis, the platform cannot run more than one API instance. OTP storage, rate limiting, Socket.io, and session caching all require Redis. Fix: Redis must be provisioned before any multi-instance deployment.

**R7 — Doctor verification has no admin workflow**
Doctors can register but there is no complete admin workflow to approve them through all 3 layers with email notifications and audit trail. Fix: Sprint 3.

**R8 — Razorpay webhook may not use raw body**
If express.json() middleware runs before the webhook route, the raw body is consumed and HMAC verification fails silently. Fix: confirm express.raw() is used for the webhook route in Sprint 2.

**R9 — Bank details stored in plaintext**
Doctor bank account numbers and IFSC codes are stored unencrypted in MongoDB. Fix: AES-256-GCM encryption in Sprint 2.

**R10 — No production smoke test**
There is no automated check that runs after a production deployment to confirm critical paths are alive. Fix: phase9_smoke.test.js in Sprint 8, wired into CI in Sprint 9.

### High Risks (Resolve Before Beta)

**R11 — PDF generation blocks the event loop**
pdfGenerator.js runs synchronously in the request handler. Fix: async background job (Beta).

**R12 — In-process rate limiting breaks under load balancing**
WAF rate limiting uses in-process Maps. Fix: Redis-backed counters (Phase 2 of auth spec).

**R13 — Socket.io without Redis adapter**
Socket.io events cannot be broadcast across multiple server instances without the Redis adapter. Fix: add @socket.io/redis-adapter before multi-instance deployment.

**R14 — No file magic-byte validation**
The file upload middleware trusts the client-supplied Content-Type header. A malicious file can bypass MIME type checks. Fix: file-type library in Beta.

**R15 — Admin console has no role separation**
The current admin system uses a single admin role. The 6-role system (Super_Admin, Verification_Admin, etc.) is needed before the admin team grows beyond 1–2 people.

---

## 9. Production Release Path

### Internal Demo (End of Sprint 4)
State: Auth hardened, doctor trust pipeline working, admin console backend complete, frontend redesign in progress.
Audience: Internal team, investors, design review.
Criteria: Full user journey works (register → onboard → chat → book → pay in test mode). Admin can verify a doctor end-to-end. No devOTP in responses.

### Stable Beta (End of Sprint 7)
State: All 15 frontend pages redesigned, full booking flow, privacy center, forum moderation, doctor dashboard.
Audience: Closed beta — 50–100 invited patients and 10–20 verified doctors.
Criteria: All phase1–12 tests passing. E2E suite passing against staging. Load smoke test passing. Feature flags active for forum and WhatsApp notifications.

### Production Launch (End of Sprint 9)
State: Full CI/CD pipeline, Docker deployment, worker separation, all release gates passing, production smoke test passing.
Audience: Public launch.
Criteria:
- All 8 release gates from testing spec pass (phase tests, E2E, load smoke, security, crisis detection, DPDP compliance, feature flags, health check)
- Post-deployment checklist complete (infrastructure, auth, dashboard, chat, doctor listing, reports, admin, worker checks)
- Rollback strategy tested and documented
- On-call rotation established with alert channels configured

### Post-Launch Scale (Month 2+)
Triggers: 1,000 MAU reached.
Actions:
- Introduce BullMQ queues (email-queue, report-queue, ai-queue, booking-queue)
- Move PDF generation to async background job
- Add Redis adapter to Socket.io
- Scale to 2–3 Express instances behind load balancer
- Upgrade MongoDB Atlas to M20 with read replica
- Enable per-device session tracking
- Add magic-byte file validation and ClamAV scanning
- Implement monthly Razorpay reconciliation cron
- Implement payout model and doctor payout workflow

---

## 10. Recommended Immediate Next Actions

These are the highest-priority tasks to start right now, in order:

1. **Create utils/redisClient.js** — everything else in Phase 1 depends on this. One file, unblocks 8 other tasks.

2. **Reduce JWT access token to 15 minutes** — single-line change in generateToken(), add generateDoctorToken() with 1-hour expiry. Highest-severity security fix.

3. **Move OTP storage to Redis** — replace in-process Map in authController.js with redis.set/get/del. Fixes production OTP reliability and horizontal scaling.

4. **Store and validate refresh token hashes in Redis** — fixes the logout-doesn't-invalidate-refresh-token gap. Required before any public users.

5. **Gate devOTP behind NODE_ENV !== 'production'** — one conditional, prevents OTP exposure in production.

6. **Add requireVerifiedDoctor middleware** — gates patient data behind doctor verification status. Required before any doctor can access patient data.

7. **Implement doctor verification admin actions (Layer 1/2/3)** — without this, doctors cannot be approved and the platform has no supply side.

8. **Create worker.js and move crons out of server.js** — prevents cron-induced API latency and duplicate execution under horizontal scaling.

9. **Run existing test suite against staging** — identify which phase tests are currently failing before writing new tests. This is the gap analysis that prioritizes all testing work.

10. **Confirm Razorpay webhook uses express.raw() and HMAC verification** — one-time audit of paymentController.js and server.js route registration. If broken, payments cannot be trusted.
