# MindGuard AI — Technical Execution Plan

> Converts the completed MASTER-EXECUTION-ROADMAP.md and all blueprints into
> build-ready engineering workstreams. Documentation only — no code generation.
> Source of truth for all architectural decisions remains the docs/ blueprints.

---

## 1. Engineering Execution Phases

### Phase 1 — Security Foundation (Weeks 1–2) `critical now`

The platform cannot accept any real users until these are done.

| # | Task | Owner | File(s) |
|---|---|---|---|
| 1.1 | Create `utils/redisClient.js` (ioredis wrapper, connection pooling, error handling) | Backend | new file |
| 1.2 | Reduce JWT access token to 15 min; add `generateDoctorToken()` (1h expiry) | Backend | authController.js |
| 1.3 | Move OTP storage from in-process Map to Redis (`otp:{phone}`, TTL 600s) | Backend | authController.js |
| 1.4 | Store SHA-256 refresh token hashes in Redis on login; delete on logout | Backend | authController.js |
| 1.5 | Validate refresh token hash in `/api/auth/refresh` (token rotation) | Backend | authController.js |
| 1.6 | Gate `devOTP` behind `NODE_ENV !== 'production'`; add startup assertion | Backend | authController.js |
| 1.7 | Confirm `tokenVersion` embedded in all JWTs; add AuditLog on mismatch | Backend | authMiddleware.js |
| 1.8 | Add `requireVerifiedDoctor` middleware; apply to all patient-data routes | Backend | new middleware |
| 1.9 | Enforce mandatory 2FA for admin accounts in `protect` middleware | Backend | authMiddleware.js |
| 1.10 | Add admin 8-hour inactivity timeout to `protect` middleware | Backend | authMiddleware.js |
| 1.11 | Add doctor login lockout (5 attempts, 30-min Redis lockout, email alert) | Backend | doctorAuthController.js |
| 1.12 | Confirm Razorpay webhook uses `express.raw()` + HMAC-SHA256 verification | Backend | paymentController.js, server.js |
| 1.13 | Confirm webhook idempotency covers payment.authorized, payment.captured, refund.processed | Backend | paymentController.js |
| 1.14 | Encrypt `bankDetails.accountNumber` and `ifscCode` with AES-256-GCM | Backend | Doctor.js, doctorController.js |

Gate: `phase6_security.test.js` + `phase10_payment_notification.test.js` pass.

---

### Phase 2 — Doctor Trust & Admin Backend (Weeks 3–4) `critical now`

The supply side of the platform. Without this, no doctor can be approved and no patient can book.

| # | Task | Owner | File(s) |
|---|---|---|---|
| 2.1 | Add `verificationHistory[]`, `registrationExpiryDate`, `digilockerVerified` to Doctor model | Backend | Doctor.js |
| 2.2 | Create `DoctorVerificationEvent` model | Backend | new model |
| 2.3 | Create `UserAdminNote` model | Backend | new model |
| 2.4 | Extend `AuditLog` model with `adminId`, `severity`, `affectedResourceType` | Backend | AuditLog.js |
| 2.5 | Extend `User` model role enum with 6 admin roles | Backend | User.js |
| 2.6 | Implement Layer 1 approval action in adminController (AuditLog + email) | Backend | adminController.js |
| 2.7 | Implement Layer 2 approval action in adminController | Backend | adminController.js |
| 2.8 | Implement full approval (Layer 3) — sets `isVerified: true`, sends approval email | Backend | adminController.js |
| 2.9 | Implement rejection and needs-correction actions with email notifications | Backend | adminController.js |
| 2.10 | Send new-application notification email on doctor registration | Backend | doctorAuthController.js |
| 2.11 | Update document upload to `access_mode: authenticated`; store `public_id` only | Backend | doctorController.js |
| 2.12 | Add signed URL generation endpoint for admin document review (15-min TTL, AuditLog) | Backend | adminController.js |
| 2.13 | Implement `requireAdminRole` middleware (6-role gating) | Backend | new middleware |
| 2.14 | Implement `autoAuditLog` middleware for all admin routes | Backend | new middleware |
| 2.15 | Implement PII masking utility (`maskEmail`, `maskPhone`, `maskBankAccount`) | Backend | new util |
| 2.16 | Extend `getAdminStats` to return all 16 required metrics | Backend | adminController.js |
| 2.17 | Implement verification queue list and bulk-assign endpoints | Backend | adminController.js |
| 2.18 | Implement user search and admin profile endpoints (prohibited field exclusion) | Backend | adminController.js |
| 2.19 | Implement user action endpoints (suspend, unsuspend, verify, reset) | Backend | adminController.js |
| 2.20 | Add stale-application alert cron (48h SLA check, email to admin) | Worker | cronJobs.js |

Gate: All `/api/admin/*` routes return 403 for unauthorized roles. Admin can complete full 3-layer doctor verification end-to-end.

---

### Phase 3 — Frontend Redesign (Weeks 5–7) `critical now`

All 15 page areas. Design system first, then auth pages, then core user journey, then secondary pages.

| # | Task | Owner | File(s) |
|---|---|---|---|
| 3.1 | Extend design system tokens in `globals.css` (spacing, typography, shadows, border-radius) | Frontend | globals.css |
| 3.2 | Update Navbar (unauthenticated / patient / doctor states, mobile hamburger) | Frontend | Navbar.tsx |
| 3.3 | Update BottomNav (patient nav, doctor nav, More bottom sheet, 44px touch targets) | Frontend | BottomNav.tsx |
| 3.4 | Create `TrustBar` shared component | Frontend | new component |
| 3.5 | Create `Stepper` shared component | Frontend | new component |
| 3.6 | Create `CrisisBanner` shared component | Frontend | new component |
| 3.7 | Create `EmptyState` shared component | Frontend | new component |
| 3.8 | Create `PrivacyMessage` shared component | Frontend | new component |
| 3.9 | Redesign Landing Page (section order, dual CTAs, sticky nav, trust signals) | Frontend | app/page.tsx, HeroSection.tsx |
| 3.10 | Redesign User Login Page (split-panel, 2FA same-page transition, inline errors) | Frontend | app/login/page.tsx |
| 3.11 | Redesign Onboarding (Phase A + Phase B, step persistence, skip, completion screen) | Frontend | app/onboarding/page.tsx |
| 3.12 | Redesign Doctor Login and Registration (multi-step, progress restoration, trust indicators) | Frontend | app/doctor-login/page.tsx, app/doctors/register/page.tsx |
| 3.13 | Redesign User Dashboard (consolidated API call, session reminder, action center, streak) | Frontend | app/dashboard/page.tsx |
| 3.14 | Redesign AI Chat (SSE streaming, CrisisBanner, support panel, mobile keyboard handling) | Frontend | app/chat/page.tsx, ChatWindow.tsx |
| 3.15 | Redesign Doctor Listing (filter panel, debounce, AI-recommended section, empty state) | Frontend | app/doctors/page.tsx |
| 3.16 | Redesign Doctor Profile (trust-first hierarchy, credentials cards, sticky CTA on mobile) | Frontend | app/doctors/[id]/page.tsx |
| 3.17 | Redesign Booking Flow (5-step Stepper, persistent summary, slot states, confirmation) | Frontend | app/doctors/[id]/book/page.tsx, app/bookings/* |
| 3.18 | Redesign Reports/Progress Page (charts, mood timeline, Download Report button) | Frontend | app/report/page.tsx, app/progress/page.tsx |
| 3.19 | Redesign Settings/Privacy Center (tabbed layout, consent toggles, Download My Data, Delete Account) | Frontend | app/settings/page.tsx |
| 3.20 | Redesign Community Forum (SafetyBanner, optimistic UI, moderation placeholder, FAB composer) | Frontend | app/forum/page.tsx |
| 3.21 | Redesign Doctor Dashboard (session timeline, earnings panel, verification status indicator) | Frontend | app/doctor-dashboard/page.tsx |
| 3.22 | Build Admin Console frontend (AdminAuthGuard, AdminLayout, AdminSidebar, RoleGuard) | Frontend | app/admin/* |
| 3.23 | Build Admin section pages (overview, verification, users, bookings, moderation, finance, system, audit) | Frontend | app/admin/* |

Gate: Shared components render correctly. Auth E2E tests pass. Full booking flow works end-to-end in test mode. Dashboard loads in <3s on mobile.

---

### Phase 4 — Testing, CI/CD & Production Readiness (Weeks 8–9) `critical now`

Close all test gaps, wire the CI pipeline, validate production readiness.

| # | Task | Owner | File(s) |
|---|---|---|---|
| 4.1 | Create `backend/tests/unit/` with scoringLogic, crisisKeywords, encrypt, waf, sanitize tests | Testing | new files |
| 4.2 | Create `phase7_booking_integration.test.js` (slot availability, double-booking, cross-user isolation) | Testing | new file |
| 4.3 | Create `phase8_consent_integration.test.js` (consent creation, retrieval, cross-user isolation) | Testing | new file |
| 4.4 | Extend `phase2_functional.test.js` with doctor verification gaps | Testing | phase2_functional.test.js |
| 4.5 | Extend `phase4_api.test.js` with payment, chat, and admin endpoint gaps | Testing | phase4_api.test.js |
| 4.6 | Extend `phase5_database.test.js` with health endpoint degraded state test | Testing | phase5_database.test.js |
| 4.7 | Extend `phase6_security.test.js` with file upload abuse and sensitive field exposure tests | Testing | phase6_security.test.js |
| 4.8 | Create `phase9_smoke.test.js` (10 production smoke checks) | Testing | new file |
| 4.9 | Add chat load scenario and report generation scenario to `k6-load.js` | Testing | k6-load.js |
| 4.10 | Create `worker.js` entry point; move all crons out of `server.js` | Worker/Infra | new file, server.js |
| 4.11 | Create `Dockerfile` for backend, `Dockerfile.worker` for worker | Infra | new files |
| 4.12 | Create `Dockerfile` for frontend (with `output: 'standalone'` in next.config.js) | Infra | new file, next.config.js |
| 4.13 | Create `docker-compose.yml` (backend, worker, frontend, redis, nginx) | Infra | new file |
| 4.14 | Expand `.github/workflows/deploy.yml` with unit, integration, E2E, load-smoke, post-deploy-smoke jobs | Infra | deploy.yml |
| 4.15 | Configure branch protection rules on `main` branch | Infra | GitHub settings |
| 4.16 | Run full test suite against staging; confirm all release gates pass | Testing | — |
| 4.17 | Execute production smoke test checklist | Ops | — |

Gate: All phase1–12 tests pass. E2E suite passes against staging. All CI jobs pass. Smoke test passes against staging.

---

## 2. Module-by-Module Implementation Order

Each module lists its backend tasks, frontend tasks, and the order they must be built in relative to each other.

---

### Module 1 — Auth `critical now`

Backend first. Frontend depends on correct token behavior.

Backend tasks (in order):
1. `redisClient.js` — unblocks everything else
2. JWT lifetime reduction (15 min access, 7-day refresh)
3. Redis OTP storage (replace in-process Map)
4. Redis refresh token hash storage + rotation
5. `devOTP` production gate
6. `tokenVersion` validation + AuditLog in `protect` middleware
7. Admin 2FA enforcement + 8-hour inactivity timeout
8. `requireVerifiedDoctor` middleware

Frontend tasks (after backend):
1. Login page redesign (split-panel, inline errors, 2FA same-page transition)
2. Onboarding redesign (Phase A + Phase B, step persistence)
3. Forgot password flow (OTP input, inline validation)
4. `AuthGuard` component — already exists, verify it handles 15-min token expiry gracefully (silent refresh)

Data dependencies: `User.tokenVersion`, `User.twoFactorEnabled`, Redis OTP keys, Redis refresh token hashes.

---

### Module 2 — Onboarding `critical now`

Depends on: Auth (user must be registered before onboarding).

Backend tasks:
1. Onboarding step persistence endpoint (save partial progress to User document)
2. Onboarding completion endpoint (sets `onboardingComplete: true`)
3. Assessment scoring on onboarding completion (PHQ-9/GAD-7 initial scores)

Frontend tasks (in order):
1. Phase A: name, age, gender, language preference
2. Phase B: mental health goals, current challenges, preferred session type
3. Step persistence (save to localStorage + backend on each step)
4. Skip option (marks onboarding as skipped, not incomplete)
5. Completion screen (welcome message, first action CTA)

Data dependencies: `User.onboardingComplete`, `User.onboardingData`, initial `Assessment` document.

---

### Module 3 — Dashboard `critical now`

Depends on: Auth, Onboarding (redirect to onboarding if incomplete).

Backend tasks:
1. Consolidate 5 mount-time API calls into single `/api/analytics/dashboard-full` endpoint (Promise.all internally)
2. Include `carePathLatest`, `activeProgramSummary`, `subscriptionStatus` in the consolidated response
3. Redis cache for dashboard stats per user (`dashboard:stats:{userId}`, TTL 5 min)
4. Invalidate cache on new mood log, chat message, or journal entry

Frontend tasks (in order):
1. Consolidated API call on mount (single fetch, not 5)
2. Skeleton loading states (render before data, not after loading flip)
3. Session reminder widget (upcoming booking countdown)
4. Action center (next recommended action based on last activity)
5. Wellness score bar (no CLS — explicit height on container)
6. Streak counter (days of consecutive mood logs)

Data dependencies: `MoodLog`, `ChatMessage`, `Assessment`, `Booking`, `Subscription`, `CareRecommendation`, `RecoveryProgram`.

---

### Module 4 — AI Chat `critical now`

Depends on: Auth, Subscription (free-tier limit enforcement).

Backend tasks (in order):
1. SSE streaming endpoint — replace buffered response with `generateContentStream()`
2. Reduce per-model timeout from 9s to 6s
3. Redis chat history cache (`chat:history:{userId}:{sessionId}`, TTL 2h)
4. Redis subscription check cache (`sub:{userId}`, INCR pattern, TTL until midnight IST)
5. Crisis keyword detection — already implemented, verify it fires before Gemini call
6. `analyzeSession` moved to `setImmediate` (already done — verify it stays non-blocking)

Frontend tasks (in order):
1. SSE client in `ChatWindow.tsx` — append tokens as they arrive
2. Typing indicator — show immediately on send, before API response
3. `CrisisBanner` component — renders when crisis response is detected
4. Support panel — helpline numbers, emergency contacts
5. Mobile keyboard handling — viewport resize on keyboard open
6. `VoiceAssistant` — code-split, load only on activation
7. `ChatBubble` — memoize with `React.memo` to prevent re-parsing unchanged messages

Data dependencies: `ChatMessage`, `ChatSession`, `Subscription`, Redis chat history, Redis subscription counter.

---

### Module 5 — Assessments `important next`

Depends on: Auth, Onboarding (initial assessment triggered there).

Backend tasks:
1. PHQ-9 and GAD-7 scoring — already in `scoringLogic.js`, verify correctness
2. Assessment result storage with `riskLevel` and `wellnessScore` fields
3. Assessment history endpoint (for progress page)
4. Trigger care recommendation on assessment completion

Frontend tasks:
1. Assessment page — question flow, progress bar, no back-navigation on submit
2. Results page — score display, risk level badge, recommended next action
3. Assessment history chart (on progress/report page)

Data dependencies: `Assessment`, `User.wellnessScore`, `User.currentRiskLevel`, `CareRecommendation`.

---

### Module 6 — Mood Logs `important next`

Depends on: Auth, Dashboard (mood log widget lives there).

Backend tasks:
1. Mood log creation — already implemented, verify Redis cache invalidation on new log
2. Weekly mood trend query — compound index on `{userId, createdAt}` required
3. Mood log history endpoint (for progress page)

Frontend tasks:
1. `MoodLogCard` on dashboard — emoji selector, one-tap log
2. Mood trend chart on progress page (`MoodTrendChart.tsx` — already exists, verify data binding)
3. Journal prompt after mood log (optional, not blocking)

Data dependencies: `MoodLog`, Redis `dashboard:stats:{userId}` invalidation.

---

### Module 7 — Doctor Verification `critical now`

Depends on: Auth (admin 2FA must be enforced first), Phase 2 backend.

Backend tasks (in order):
1. `verificationHistory[]` on Doctor model
2. Layer 1 admin approval action
3. Layer 2 admin approval action
4. Full approval (Layer 3) — `isVerified: true`
5. Rejection and needs-correction actions
6. Signed URL generation for document review
7. Stale-application alert cron (48h SLA)

Frontend tasks (admin console):
1. Verification queue list (pending applications, sortable by date)
2. Doctor application detail view (documents, credentials, history)
3. Approve / Reject / Needs Correction action buttons
4. Verification history timeline per doctor
5. Bulk-assign to verification admin

Data dependencies: `Doctor.verificationHistory`, `Doctor.verificationStatus`, `DoctorVerificationEvent`, `AuditLog`.

---

### Module 8 — Doctor Listing & Profile `critical now`

Depends on: Doctor Verification (only verified doctors should appear).

Backend tasks:
1. `completenessScore` stored field on Doctor (updated on profile save, sorted in DB not JS)
2. Redis cache for doctor listing (`doctors:list:{queryHash}`, TTL 5 min)
3. Redis cache for single doctor profile (`doctor:{id}`, TTL 10 min)
4. Cache invalidation on profile update or verification status change
5. AI match endpoint (`/api/doctors/match`) — called once on page load, not on filter change

Frontend tasks (in order):
1. Doctor listing page — filter panel (category, language, fee range, availability)
2. Filter debounce (300ms) — no request on every keystroke
3. Doctor cards — `next/image` with explicit dimensions (no CLS), lazy-load below fold
4. AI-recommended section (top of listing, based on assessment scores)
5. Empty state (no results for filter combination)
6. Doctor profile page — trust-first hierarchy (verified badge, credentials, reviews)
7. Sticky "Book Now" CTA on mobile
8. Credentials cards (education, registration, experience)

Data dependencies: `Doctor`, `DoctorReview`, Redis listing cache, Redis slot cache.

---

### Module 9 — Bookings `critical now`

Depends on: Doctor Listing (must select a doctor), Auth, Payment Trust (Phase 1).

Backend tasks (in order):
1. Slot availability check — index on `{doctorId, date, status}`, Redis cache (`slots:{doctorId}:{date}`, TTL 60s)
2. Optimistic lock pattern — create booking with `status: 'pending'`, confirm after payment
3. Razorpay order creation — 5s timeout, 2-retry exponential backoff
4. Payment verification — HMAC-SHA256, idempotency check
5. Daily.co room creation — move to background job (async after payment verification)
6. Booking confirmation email + WhatsApp notification

Frontend tasks (in order):
1. 5-step Stepper component (Doctor → Date/Time → Details → Payment → Confirmation)
2. Slot grid — available/booked/selected states, no double-tap booking
3. Persistent booking summary sidebar (visible on all steps)
4. Fee breakdown (session fee + platform fee + coupon discount)
5. Razorpay checkout integration (client-side)
6. Confirmation screen (booking ID, session link, add-to-calendar)
7. Booking list page (upcoming, past, cancelled)
8. Booking detail page (intake form, messages, invoice, summary)

Data dependencies: `Booking`, `Doctor.availability`, `Payment`, `Coupon`, `DirectMessage`, `IntakeForm`.

---

### Module 10 — Reports `important next`

Depends on: Assessments, Mood Logs, AI Chat (data sources for the report).

Backend tasks:
1. Move PDF generation to async background job — API returns `202 Accepted` with `jobId`
2. Store generated PDF buffer in Redis (`report:{jobId}`, TTL 15 min)
3. Poll endpoint `GET /api/reports/status/:jobId`
4. Download endpoint — stream from Redis, delete after download
5. Weekly report cron — already in `weeklyReport.js`, move to worker process

Frontend tasks:
1. Reports page — emotional journey timeline, assessment history chart
2. "Download Report" button — triggers async generation, shows progress indicator
3. Poll for report readiness, then trigger download
4. Progress page — mood trend chart, wellness score history, streak

Data dependencies: `Assessment`, `MoodLog`, `ChatSession`, `JournalEntry`, `SessionSummary`.

---

### Module 11 — Settings & Privacy `important next`

Depends on: Auth (2FA setup lives here), Subscription (plan management).

Backend tasks:
1. Consent toggle endpoints (update `ConsentLog` per toggle)
2. Download My Data endpoint (DPDP compliance — export all user data as JSON)
3. Delete Account endpoint (soft delete, 30-day retention, then hard delete)
4. 2FA setup and disable endpoints — already in `twoFactorController.js`, verify

Frontend tasks:
1. Tabbed settings layout (Profile, Security, Privacy, Notifications, Subscription)
2. Privacy Center tab — consent toggles (analytics, marketing, data sharing)
3. "Download My Data" button — triggers export, email link when ready
4. "Delete Account" flow — confirmation modal, 30-day grace period notice
5. Security tab — 2FA setup (`TwoFactorSetup.tsx` — already exists), active sessions list
6. Notification preferences — email, WhatsApp, push toggles per notification type

Data dependencies: `User`, `ConsentLog`, `Subscription`, `Notification`.

---

### Module 12 — Community / Forum `important next`

Depends on: Auth, AI moderation (forum screening cron).

Backend tasks:
1. Forum AI screening batch optimization (5 posts per Gemini call, `gemini-2.5-flash-lite` only)
2. Moderation queue endpoints (list flagged posts, approve, reject, escalate)
3. Forum post creation with optimistic ID return
4. Forum post reporting endpoint

Frontend tasks:
1. Forum page — SafetyBanner (always visible), post list, category filter
2. Optimistic UI — post appears immediately on submit, rolls back on error
3. FAB composer (floating action button, full-screen compose on mobile)
4. Moderation badge on flagged posts (visible to admins only)
5. Report post button (visible to all users)

Data dependencies: `ForumPost`, `AuditLog` (moderation actions).

---

### Module 13 — Admin / Developer Console `important next`

Depends on: Phase 2 backend (all admin endpoints), Auth (6-role middleware).

Frontend tasks (in order):
1. `AdminAuthGuard` — redirects non-admin users
2. `AdminLayout` + `AdminSidebar` (10 sections)
3. `RoleGuard` component — hides sections based on admin role
4. Overview section (16 platform metrics, real-time SSE updates)
5. Doctor Verification section (queue, detail view, action buttons)
6. User Management section (search, profile, suspend/unsuspend)
7. Bookings Operations section (list, filter, refund trigger)
8. Moderation section (forum queue, severity tiers)
9. Finance section (payout processing, coupon management) — Beta
10. System Health section (health endpoint, worker heartbeat, Redis status)
11. Audit Log viewer (filterable, exportable)
12. `AdminNotificationTray` (SSE client for real-time admin alerts)

Data dependencies: All admin endpoints from Phase 2, SSE stream for real-time alerts.

---

### Module 14 — Worker / Infra `critical now`

Depends on: Redis (all worker jobs use Redis), Phase 1 security (Redis must exist first).

Tasks (in order):
1. `worker.js` entry point — `connectDB()` + `startAllCronJobs()` + worker heartbeat Redis key
2. Remove `startAllCronJobs()` from `server.js`
3. Worker heartbeat — write `worker:heartbeat` Redis key (TTL 10 min) on every cron tick
4. `Dockerfile` for backend
5. `Dockerfile.worker` for worker (same image, different CMD)
6. `Dockerfile` for frontend (`output: 'standalone'` in `next.config.js`)
7. `docker-compose.yml` (backend, worker, frontend, redis, nginx)
8. Nginx config (reverse proxy, SSL termination, WebSocket upgrade headers)
9. `.dockerignore` files (exclude `node_modules`, `.env`, `.git`, `tests/`)

Data dependencies: Redis (must be provisioned before worker starts), MongoDB Atlas.

---

### Module 15 — Testing / QA `critical now`

Depends on: All modules implemented (tests validate the implementation).

Tasks (in order):
1. Unit tests — `scoringLogic`, `crisisKeywords`, `encrypt`, `waf`, `sanitize`
2. Integration tests — `phase7_booking_integration`, `phase8_consent_integration`
3. Extend existing phase tests (phase2, phase4, phase5, phase6)
4. `phase9_smoke.test.js` — 10 production smoke checks
5. E2E specs 09–12 (booking flow, doctor verification, admin console, reports)
6. k6 chat load scenario + report generation scenario
7. CI/CD pipeline jobs (expanded `deploy.yml`)
8. UAT execution (8 manual scenarios)

---
## 3. Engineering Dependency Map

The following graph defines what must be built before what. Read top-to-bottom as a strict build order.

```
Redis (utils/redisClient.js)
  ├── OTP storage                    → authController.js
  ├── Refresh token hashes           → authController.js, doctorAuthController.js
  ├── Doctor login lockout           → doctorAuthController.js
  ├── Rate limiting counters         → waf.js (replace in-process Map)
  ├── Socket.io adapter              → socketHandler.js (before multi-instance deploy)
  ├── Chat history cache             → chatController.js
  ├── Subscription check cache       → chatController.js
  ├── Notification cache             → notificationController.js
  ├── Doctor listing cache           → doctorController.js
  ├── Dashboard stats cache          → analyticsController.js
  ├── Slot availability cache        → bookingController.js
  ├── Worker heartbeat key           → worker.js
  └── BullMQ queues                  → worker.js (Beta)

Phase 1 — Auth Hardening
  ├── Requires: Redis
  └── Required by:
        ├── Phase 2 (admin 2FA, doctor lockout)
        ├── Phase 3 frontend (correct token behavior for AuthGuard)
        ├── Doctor Trust Pipeline (requireVerifiedDoctor)
        └── All protected routes

Phase 2 — Doctor Trust + Admin Backend
  ├── Requires: Phase 1 (admin 2FA enforcement, requireVerifiedDoctor)
  ├── Requires: Redis (lockout, OTP)
  └── Required by:
        ├── Doctor Listing (only verified doctors shown)
        ├── Booking Flow (payout eligibility = isVerified)
        ├── Admin Console frontend (verification workflow)
        └── Payment Trust (payout eligibility check)

Payment Trust (Phase 1 + Phase 2)
  ├── Requires: Phase 1 (webhook HMAC, raw body)
  ├── Requires: Phase 2 (doctor isVerified for payout eligibility)
  └── Required by:
        ├── Booking Flow (payment confirmation)
        └── Admin Console finance section

Frontend Design System (globals.css tokens + shared components)
  ├── Requires: nothing (can start in parallel with Phase 1)
  └── Required by: every page redesign

Frontend Auth Pages (Login, Onboarding, Doctor Login/Register)
  ├── Requires: Phase 1 backend (correct JWT behavior)
  ├── Requires: Design System tokens
  └── Required by: all other frontend pages (user must be authenticated)

Frontend Core User Journey (Dashboard, Chat, Doctor Listing, Profile)
  ├── Requires: Auth Pages
  ├── Requires: Phase 1 backend
  ├── Requires: Phase 2 backend (verified doctor badge, booking eligibility)
  └── Required by: Booking Flow

Frontend Booking Flow
  ├── Requires: Doctor Listing + Profile
  ├── Requires: Payment Trust (Razorpay integration)
  └── Required by: Reports (booking data feeds reports)

Admin Console Frontend
  ├── Requires: Phase 2 backend (all admin endpoints)
  ├── Requires: Auth (6-role middleware)
  └── Required by: Doctor Verification workflow (ops team)

Worker / Infra
  ├── Requires: Redis
  ├── Requires: Phase 1 (crons must not run in API process)
  └── Required by:
        ├── Horizontal scaling (duplicate cron prevention)
        ├── PDF async generation (Beta)
        └── BullMQ queues (Beta)

Testing
  ├── Requires: All Phase 1–3 features implemented
  └── Required by: CI/CD pipeline (release gates)

CI/CD Pipeline
  ├── Requires: worker.js (separate container)
  ├── Requires: Dockerfiles
  ├── Requires: All tests passing
  └── Required by: Production deployment
```

### Parallel Work Streams (can run simultaneously)

These tracks have no blocking dependency on each other and can be worked in parallel:

| Track A | Track B | Track C |
|---|---|---|
| Phase 1 backend (auth hardening) | Design system tokens + shared components | Unit test setup |
| Phase 2 backend (doctor trust) | Auth page redesigns | Integration test writing |
| Admin console backend | Core user journey redesigns | E2E test writing |
| Worker.js + Dockerfiles | Booking flow redesign | k6 scenario additions |

---

## 4. Backend Workstreams

### 4.1 Services / Modules to Implement

| Service | File(s) | Status | Priority |
|---|---|---|---|
| Redis client | `utils/redisClient.js` | Missing | Critical Now |
| Auth hardening | `authController.js`, `authMiddleware.js` | Partial | Critical Now |
| Doctor auth hardening | `doctorAuthController.js` | Partial | Critical Now |
| `requireVerifiedDoctor` middleware | new middleware | Missing | Critical Now |
| `requireAdminRole` middleware | new middleware | Missing | Critical Now |
| `autoAuditLog` middleware | new middleware | Missing | Critical Now |
| PII masking utility | `utils/piiMask.js` | Missing | Critical Now |
| Doctor verification actions | `adminController.js` | Partial | Critical Now |
| Signed URL generation | `adminController.js` | Missing | Critical Now |
| Admin user management endpoints | `adminController.js` | Partial | Critical Now |
| Admin stats (16 metrics) | `adminController.js` | Partial | Critical Now |
| Razorpay webhook hardening | `paymentController.js` | Partial | Critical Now |
| Bank details encryption | `Doctor.js`, `doctorController.js` | Missing | Critical Now |
| Dashboard consolidated endpoint | `analyticsController.js` | Missing | Critical Now |
| SSE streaming for chat | `chatController.js` | Missing | Critical Now |
| Redis chat history cache | `chatController.js` | Missing | Important Next |
| Redis subscription check cache | `chatController.js` | Missing | Important Next |
| Async PDF generation | `exportController.js`, `pdfGenerator.js` | Partial | Important Next |
| Consent toggle endpoints | `consentController.js` | Partial | Important Next |
| Download My Data endpoint | `exportController.js` | Missing | Important Next |
| Delete Account endpoint | `authController.js` | Missing | Important Next |
| Forum moderation queue endpoints | `forumController.js` | Partial | Important Next |
| Forum AI screening batch optimization | `chatController.js` / cron | Partial | Important Next |
| Payout model + workflow | new model + `adminController.js` | Missing | Later (Beta) |
| Monthly reconciliation cron | `cronJobs.js` | Missing | Later (Beta) |
| Registration expiry monitoring cron | `cronJobs.js` | Missing | Later (Beta) |
| BullMQ queue setup | `worker.js` | Missing | Later (Beta) |

### 4.2 Data Dependencies

Each backend service depends on the following data being available:

| Service | Depends On |
|---|---|
| Auth hardening | `User.tokenVersion`, `User.twoFactorEnabled`, Redis |
| Doctor auth hardening | `Doctor.loginAttempts`, `Doctor.lockoutUntil`, Redis |
| Doctor verification | `Doctor.verificationHistory`, `Doctor.verificationStatus`, `DoctorVerificationEvent` |
| Admin console | `User.role` (6-role enum), `AuditLog.adminId`, `AuditLog.severity` |
| Dashboard endpoint | `MoodLog`, `ChatMessage`, `Assessment`, `Booking`, `Subscription`, `CareRecommendation` |
| Chat SSE | `ChatMessage`, `ChatSession`, `Subscription`, Redis chat history |
| Booking flow | `Booking`, `Doctor.availability`, `Payment`, `Coupon` |
| PDF generation | `Assessment`, `MoodLog`, `ChatSession`, `JournalEntry`, `SessionSummary` |
| Forum moderation | `ForumPost.moderationStatus`, `ForumPost.severity` |

### 4.3 Job Dependencies

Background jobs must run in this order on startup:

```
worker.js starts
  → connectDB()
  → ensureIndexes()          (creates missing MongoDB indexes)
  → startAllCronJobs()       (registers all cron schedules)
  → write worker:heartbeat   (Redis key, TTL 10 min)
  → log "Worker started"
```

Cron job execution order (no strict dependency between jobs, but note):
- `startSessionReminderCron` — reads `Booking`, writes `Notification` — safe to run first
- `startWeeklyReportCron` — reads all user data, sends emails — run at 2am IST (low traffic)
- `startForumAIScreeningCron` — reads `ForumPost`, calls Gemini — run every 5 min
- `startRelapseDetectionCron` — reads `Assessment`, writes `Notification` — run daily at 6am IST
- `scheduleBackup` — reads all collections, writes to disk then S3 — run at 2am IST
- `startStaleApplicationAlertCron` — reads `Doctor` (pending > 48h), sends admin email — run daily

---

## 5. Frontend Workstreams

### 5.1 Pages

| Page | Route | Status | Priority |
|---|---|---|---|
| Landing | `/` | Partial redesign needed | Critical Now |
| Login | `/login` | Partial redesign needed | Critical Now |
| Onboarding | `/onboarding` | Partial redesign needed | Critical Now |
| Doctor Login | `/doctor-login` | Partial redesign needed | Critical Now |
| Doctor Register | `/doctors/register` | Partial redesign needed | Critical Now |
| Dashboard | `/dashboard` | Partial redesign needed | Critical Now |
| AI Chat | `/chat` | Partial — SSE needed | Critical Now |
| Doctor Listing | `/doctors` | Partial redesign needed | Critical Now |
| Doctor Profile | `/doctors/[id]` | Partial redesign needed | Critical Now |
| Book Doctor | `/doctors/[id]/book` | Partial redesign needed | Critical Now |
| Bookings List | `/bookings` | Functional | Critical Now |
| Booking Detail | `/bookings/[id]/*` | Functional | Critical Now |
| Assessment | `/assessment` | Functional | Important Next |
| Assessment Results | `/assessment/results` | Functional | Important Next |
| Progress | `/progress` | Partial | Important Next |
| Report | `/report` | Partial — async PDF needed | Important Next |
| Journal | `/journal` | Functional | Important Next |
| Forum | `/forum` | Partial redesign needed | Important Next |
| Settings | `/settings` | Partial — Privacy Center needed | Important Next |
| Notifications | `/notifications` | Functional | Important Next |
| Doctor Dashboard | `/doctor-dashboard` | Partial redesign needed | Important Next |
| Doctor Profile (own) | `/doctor-profile` | Partial | Important Next |
| Admin Console | `/admin` | Partial — 6-role system needed | Important Next |
| Programs | `/programs`, `/programs/[id]` | Functional | Later |
| Care Path | `/care-path` | Functional | Later |
| Session | `/session/[roomId]` | Functional | Later |
| Groups | `/groups` | Stub | Later |
| Meditation | `/meditation` | Stub | Later |
| Upgrade | `/upgrade` | Functional | Later |
| Pricing | `/pricing` | Functional | Later |

### 5.2 Layouts

| Layout | File | Notes |
|---|---|---|
| Root layout | `app/layout.tsx` | Providers, PWA, global CSS |
| Patient layout | Navbar + BottomNav | Applied to all patient pages |
| Doctor layout | Navbar (doctor state) + BottomNav (doctor nav) | Applied to doctor pages |
| Admin layout | `AdminLayout` + `AdminSidebar` | Applied to `/admin/*` |
| Auth layout | Minimal — no nav | Applied to login, register, onboarding |
| Session layout | Fullscreen — no nav | Applied to `/session/[roomId]` |

### 5.3 Shared Components

| Component | Status | Priority |
|---|---|---|
| `TrustBar` | Missing | Critical Now |
| `Stepper` | Missing | Critical Now |
| `CrisisBanner` | Missing | Critical Now |
| `EmptyState` | Missing | Critical Now |
| `PrivacyMessage` | Missing | Critical Now |
| `AuthGuard` | Exists — verify 15-min token handling | Critical Now |
| `Navbar` | Exists — redesign needed | Critical Now |
| `BottomNav` | Exists — redesign needed | Critical Now |
| `ChatWindow` | Exists — SSE needed | Critical Now |
| `ChatBubble` | Exists — memoize | Important Next |
| `ChatInput` | Exists | Important Next |
| `VoiceAssistant` | Exists — code-split | Important Next |
| `MoodTrendChart` | Exists — verify data binding | Important Next |
| `MoodLogCard` | Exists | Important Next |
| `AIInsights` | Exists | Important Next |
| `InsightCard` | Exists | Important Next |
| `QuickActions` | Exists | Important Next |
| `JournalEditor` | Exists | Important Next |
| `TwoFactorSetup` | Exists — verify | Important Next |
| `PhotoUpload` | Exists | Important Next |
| `PushNotificationPrompt` | Exists | Later |
| `MoodReminder` | Exists | Later |
| `AdminAuthGuard` | Missing | Important Next |
| `RoleGuard` | Missing | Important Next |
| `AdminNotificationTray` | Missing | Important Next |

### 5.4 State Management Boundaries

MindGuard uses React Context for global state. The following boundaries must be respected:

| Context | Scope | What It Holds |
|---|---|---|
| `AuthContext` | App-wide | `user`, `token`, `isAuthenticated`, `logout()` |
| `ThemeContext` | App-wide | `theme`, `toggleTheme()` |
| `LanguageContext` | App-wide | `locale`, `t()` translation function |
| `NotificationContext` | App-wide | `unreadCount`, `markAsRead()` |
| `BookingContext` | Booking flow only | `selectedDoctor`, `selectedSlot`, `bookingStep` |
| `AdminContext` | Admin pages only | `adminRole`, `pendingVerifications`, `systemHealth` |

Rules:
- Never put booking flow state in `AuthContext` — it is scoped to the booking flow only
- `LanguageContext` and `ThemeContext` must use `useMemo` on context values to prevent full-tree re-renders
- Server state (API data) must use SWR or React Query — not stored in Context
- `AuthContext` must handle silent token refresh (15-min access token expiry) transparently

---

## 6. Worker / Background Task Workstreams

### 6.1 Reminders

| Job | Schedule | File | Status | Priority |
|---|---|---|---|---|
| Session reminder (30 min before) | Every 30 min | `cronJobs.js` | Functional | Critical Now — move to worker |
| Follow-up reminder (7 days post-session) | Weekly | `cronJobs.js` | Functional | Critical Now — move to worker |
| AI check-in (every 3 days, limit 50 users) | Every 3 days | `cronJobs.js` | Functional | Move to worker |
| Subscription expiry check | Daily | `cronJobs.js` | Functional | Move to worker |

### 6.2 Reports

| Job | Schedule | File | Status | Priority |
|---|---|---|---|---|
| Weekly report email (200 users) | Weekly, 2am IST | `weeklyReport.js` | Functional | Critical Now — move to worker |
| Monthly reconciliation email | Monthly | `cronJobs.js` | Missing | Later (Beta) |
| PDF report generation | On-demand (async) | `pdfGenerator.js` | Sync — must be async | Important Next |

### 6.3 Moderation

| Job | Schedule | File | Status | Priority |
|---|---|---|---|---|
| Forum AI screening | Every 5 min | `cronJobs.js` | Functional — needs batch optimization | Important Next |
| Stale application alert (48h SLA) | Daily | `cronJobs.js` | Missing | Critical Now |
| Registration expiry monitoring | Daily | `cronJobs.js` | Missing | Later (Beta) |

### 6.4 Backups

| Job | Schedule | File | Status | Priority |
|---|---|---|---|---|
| Daily JSON backup | Daily, 2am IST | `backup.js` | Functional | Critical Now — move to worker, add S3 upload |
| Backup encryption before upload | On backup | `encrypt.js` | Missing | Important Next |
| S3 upload after backup | On backup | new util | Missing | Important Next |
| Local backup file cleanup after upload | On backup | `backup.js` | Missing | Important Next |

### 6.5 Analytics Jobs

| Job | Schedule | File | Status | Priority |
|---|---|---|---|---|
| Relapse detection | Daily, 6am IST | `cronJobs.js` | Functional | Move to worker |
| Data retention cleanup | Monthly | `cronJobs.js` | Functional | Move to worker |
| Welcome email (new users) | On registration | `cronJobs.js` | Functional | Move to worker |
| Worker heartbeat | Every cron tick | `worker.js` | Missing | Critical Now |

### 6.6 Beta: BullMQ Queue Jobs

These are not MVP but must be designed now so the worker architecture supports them:

| Queue | Jobs | Concurrency |
|---|---|---|
| `email-queue` | Welcome email, weekly report, reconciliation email | 3 |
| `report-queue` | PDF generation, session analysis | 2 |
| `ai-queue` | Forum screening, session analysis | 2 |
| `booking-queue` | Daily.co room creation, booking confirmation | 5 |

---

## 7. Operational Workstreams

### 7.1 Monitoring

| Item | Tool | Status | Priority |
|---|---|---|---|
| Structured logging | Winston (already configured) | Functional | Critical Now — add log shipping |
| Log shipping to Logtail or Datadog | Winston transport | Missing | Critical Now |
| Uptime checks (`/api/health`) | Better Uptime or UptimeRobot | Missing | Critical Now |
| Frontend error monitoring | Sentry | Missing | Critical Now |
| API metrics endpoint (`/api/metrics`) | `prom-client` | Missing | Important Next |
| Worker heartbeat monitoring | Redis key check | Missing | Critical Now |
| MongoDB Atlas alerts | Atlas built-in | Missing | Critical Now |
| SSL cert expiry monitoring | UptimeRobot SSL check | Missing | Important Next |

Alert thresholds to configure:

| Condition | Severity | Channel |
|---|---|---|
| `/api/health` non-200 for 2 min | Critical | Email + WhatsApp |
| Error rate > 5% for 5 min | High | Email |
| MongoDB disconnected | Critical | Email + WhatsApp |
| Worker heartbeat missing > 15 min | High | Email |
| Disk > 80% | High | Email |
| Failed login spike > 100/min | High | Email |
| SSL cert expiry < 14 days | High | Email |

### 7.2 Deployment Prep

| Item | Status | Priority |
|---|---|---|
| `worker.js` entry point | Missing | Critical Now |
| `Dockerfile` (backend) | Missing | Critical Now |
| `Dockerfile.worker` | Missing | Critical Now |
| `Dockerfile` (frontend) | Missing | Critical Now |
| `docker-compose.yml` | Missing | Critical Now |
| Nginx config | Missing | Critical Now |
| `.dockerignore` files | Missing | Critical Now |
| `next.config.js` `output: 'standalone'` | Verify | Critical Now |
| GitHub Actions expanded `deploy.yml` | Partial | Critical Now |
| Branch protection on `main` | Missing | Critical Now |
| Manual approval gate for production deploy | Missing | Critical Now |
| Rollback strategy documented | Missing | Important Next |

### 7.3 Environment Setup

Three environments required before production launch:

| Environment | MongoDB | Redis | Purpose |
|---|---|---|---|
| development | M0 free (or local) | Local Redis | Feature work |
| staging | M10 | Upstash free tier | QA, PR previews, smoke tests |
| production | M10+ (Mumbai) | Redis Cloud or self-hosted | Live users |

Environment variable checklist (must exist in all three environments):
- `NODE_ENV`, `PORT`, `FRONTEND_URL`
- `MONGODB_URI`, `REDIS_URL`
- `JWT_SECRET`, `JWT_REFRESH_SECRET`
- `GEMINI_API_KEY`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `ALERT_EMAIL`, `ALERT_EMAIL_PASSWORD`
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM`
- `DAILY_API_KEY`, `DAILY_DOMAIN`
- `GOOGLE_CLIENT_ID`

### 7.4 Observability

| Item | Implementation | Priority |
|---|---|---|
| Request tracing | `requestTracer.js` (already exists — uses UUID per request) | Verify `crypto.randomUUID()` is used |
| Security event logging | `securityLogger.js` (already exists) | Verify it ships to log destination |
| Audit log | `AuditLog` model (already exists — extend with `adminId`, `severity`) | Critical Now |
| Health endpoint | `/api/health` (already exists — extend with Redis ping) | Critical Now |
| Worker heartbeat | Redis key `worker:heartbeat` (TTL 10 min) | Critical Now |
| Sentry source maps | Upload at build time in CI | Important Next |
| `prom-client` metrics | `/api/metrics` (internal IP only) | Important Next |

---

## 8. Recommended Team Split

### Frontend Tasks

| Task | Sprint | Priority |
|---|---|---|
| Design system tokens (`globals.css`) | 5 | Critical Now |
| Shared components (TrustBar, Stepper, CrisisBanner, EmptyState, PrivacyMessage) | 5 | Critical Now |
| Navbar + BottomNav redesign | 5 | Critical Now |
| Landing page redesign | 5 | Critical Now |
| Login page redesign | 5 | Critical Now |
| Onboarding redesign | 5 | Critical Now |
| Doctor Login + Register redesign | 5 | Critical Now |
| Dashboard redesign (consolidated API call) | 6 | Critical Now |
| AI Chat redesign (SSE streaming, CrisisBanner) | 6 | Critical Now |
| Doctor Listing redesign (filter panel, debounce) | 6 | Critical Now |
| Doctor Profile redesign (trust-first, sticky CTA) | 6 | Critical Now |
| Booking Flow redesign (5-step Stepper) | 7 | Critical Now |
| Reports page redesign | 7 | Important Next |
| Settings / Privacy Center redesign | 7 | Important Next |
| Forum redesign | 7 | Important Next |
| Doctor Dashboard redesign | 7 | Important Next |
| Admin Console (AdminAuthGuard, AdminLayout, RoleGuard) | 7 | Important Next |
| Admin section pages (10 sections) | 7 | Important Next |
| AdminNotificationTray (SSE client) | 7 | Important Next |
| E2E tests (Playwright specs 09–12) | 8 | Critical Now |
| PWA service worker cache version automation | 9 | Important Next |

### Backend Tasks

| Task | Sprint | Priority |
|---|---|---|
| `utils/redisClient.js` | 1 | Critical Now |
| JWT lifetime reduction + `generateDoctorToken()` | 1 | Critical Now |
| Redis OTP storage | 1 | Critical Now |
| Redis refresh token hashes | 1 | Critical Now |
| `devOTP` production gate | 1 | Critical Now |
| `tokenVersion` + AuditLog in protect middleware | 1 | Critical Now |
| Admin 2FA + inactivity timeout | 2 | Critical Now |
| `requireVerifiedDoctor` middleware | 2 | Critical Now |
| Doctor login lockout | 2 | Critical Now |
| Razorpay webhook hardening | 2 | Critical Now |
| Bank details encryption | 2 | Critical Now |
| Doctor model extensions (verificationHistory, etc.) | 3 | Critical Now |
| Layer 1/2/3 admin verification actions | 3 | Critical Now |
| Signed URL generation for document review | 3 | Critical Now |
| `requireAdminRole` + `autoAuditLog` middleware | 4 | Critical Now |
| PII masking utility | 4 | Critical Now |
| Admin stats (16 metrics) | 4 | Critical Now |
| User management endpoints | 4 | Critical Now |
| Dashboard consolidated endpoint | 6 | Critical Now |
| Consent toggle + Download My Data + Delete Account | 7 | Important Next |
| Forum moderation queue endpoints | 7 | Important Next |
| Unit tests (5 files) | 8 | Critical Now |
| Integration tests (phase7, phase8) | 8 | Critical Now |
| Extend phase2/4/5/6 tests | 8 | Critical Now |

### AI Tasks

| Task | Sprint | Priority |
|---|---|---|
| SSE streaming for chat endpoint (`generateContentStream()`) | 6 | Critical Now |
| Per-model timeout reduction (9s → 6s) | 6 | Critical Now |
| Redis chat history cache | 6 | Important Next |
| Redis subscription check (INCR pattern) | 6 | Important Next |
| Forum AI screening batch optimization (5 posts per call) | 7 | Important Next |
| Session analysis formalized as BullMQ job | Beta | Later |
| Model failure rate tracking in Redis (rolling 5-min window) | Beta | Later |

### Infra Tasks

| Task | Sprint | Priority |
|---|---|---|
| `worker.js` entry point | 9 | Critical Now |
| Remove `startAllCronJobs()` from `server.js` | 9 | Critical Now |
| Worker heartbeat Redis key | 9 | Critical Now |
| `Dockerfile` (backend) | 9 | Critical Now |
| `Dockerfile.worker` | 9 | Critical Now |
| `Dockerfile` (frontend) | 9 | Critical Now |
| `docker-compose.yml` | 9 | Critical Now |
| Nginx config | 9 | Critical Now |
| Expanded `deploy.yml` (CI/CD pipeline) | 9 | Critical Now |
| Branch protection on `main` | 9 | Critical Now |
| Redis provisioning (Upstash for staging, Redis Cloud for prod) | 1 | Critical Now |
| MongoDB Atlas M10 for staging | 1 | Critical Now |
| Cloudflare DNS + SSL setup | 9 | Critical Now |
| Sentry integration (frontend) | 9 | Important Next |
| Log shipping (Winston → Logtail/Datadog) | 9 | Important Next |
| BullMQ queue setup | Beta | Later |

### Admin / Ops Tasks

| Task | Sprint | Priority |
|---|---|---|
| Doctor verification queue workflow (manual review process) | 3 | Critical Now |
| Admin console access setup (create admin accounts with correct roles) | 4 | Critical Now |
| Moderation queue workflow documentation | 7 | Important Next |
| Finance section workflow (payout processing) | Beta | Later |
| System health dashboard monitoring | 9 | Critical Now |
| Audit log review process | 9 | Important Next |
| On-call rotation setup | 9 | Critical Now |
| Alert channel configuration (email + WhatsApp) | 9 | Critical Now |
| UAT execution (8 manual scenarios) | 9 | Critical Now |

### Testing Tasks

| Task | Sprint | Priority |
|---|---|---|
| `backend/tests/unit/` (5 files) | 8 | Critical Now |
| `phase7_booking_integration.test.js` | 8 | Critical Now |
| `phase8_consent_integration.test.js` | 8 | Critical Now |
| `phase9_smoke.test.js` | 8 | Critical Now |
| Extend phase2/4/5/6 tests | 8 | Critical Now |
| E2E specs 09–12 (Playwright) | 8 | Critical Now |
| k6 chat + report generation scenarios | 8 | Important Next |
| CI/CD pipeline jobs (deploy.yml) | 9 | Critical Now |
| Staging full test suite run | 9 | Critical Now |
| Production smoke test execution | 9 | Critical Now |

---

## 9. Priority Labels

### Critical Now — Must complete before any public user touches the platform

| Module / Task | Reason |
|---|---|
| `redisClient.js` | Unblocks 8 other tasks |
| JWT 15-min access token | Active security gap — 7-day token is exploitable |
| Redis OTP storage | OTPs lost on restart; breaks under horizontal scaling |
| Redis refresh token hashes | Logout does not invalidate tokens |
| `devOTP` production gate | OTP exposed in API response if NODE_ENV misconfigured |
| `requireVerifiedDoctor` middleware | Unverified doctors can access patient data |
| Razorpay webhook HMAC | Payments cannot be trusted without signature verification |
| Bank details encryption | PII stored in plaintext in MongoDB |
| Doctor verification admin workflow | No supply side without this |
| `worker.js` separation | Crons cause API latency; duplicate execution under scaling |
| All phase1–12 tests passing | Release gate — cannot deploy without |
| CI/CD pipeline | Cannot safely deploy without automated gates |
| Docker containers | Required for consistent deployment |

### Important Next — Required for beta launch or unblocks significant features

| Module / Task | Reason |
|---|---|
| Dashboard consolidated endpoint | 5 sequential API calls on every load |
| SSE streaming for chat | Perceived latency is unacceptable without streaming |
| Admin console frontend | Ops team cannot work without it |
| Async PDF generation | Sync PDF blocks event loop |
| Privacy Center (Settings) | DPDP compliance requirement |
| Forum moderation queue | Cannot run a public forum without moderation |
| Doctor Dashboard redesign | Doctors need a usable interface |
| Redis caching (listing, slots, dashboard) | Performance targets require caching |
| Sentry integration | Cannot debug production errors without it |
| Log shipping | Cannot monitor production without centralized logs |

### Later — Post-launch or scale features

| Module / Task | Reason |
|---|---|
| BullMQ queues | Needed at scale, not at launch |
| Payout model + workflow | Can process payouts manually at launch |
| Monthly reconciliation cron | Manual reconciliation acceptable at launch |
| Registration expiry monitoring | Low volume at launch |
| DigiLocker integration | Requires government API access |
| Per-device session tracking | Nice-to-have, not blocking |
| ElasticSearch for search | MongoDB text search sufficient at launch |
| Prometheus + Grafana | Logtail/Datadog sufficient at launch |
| Peer support groups | Stub page — not in MVP |
| Meditation module | Stub page — not in MVP |
| WhatsApp Business API migration | Twilio sufficient at launch |
| Face-match service | Requires ML infrastructure |

---

## 10. Immediate Next Implementation Targets

These are the exact first things the team should start building right now, in strict order. Each item is a single, well-scoped task that unblocks the next.

### Start Today

**1. Create `backend/utils/redisClient.js`**
- ioredis wrapper with connection pooling
- Graceful error handling (log error, do not crash the server)
- Export a single `redis` instance used everywhere
- This single file unblocks: OTP storage, refresh token hashes, doctor lockout, rate limiting, Socket.io adapter, chat cache, subscription cache, notification cache, doctor listing cache, worker heartbeat
- Estimated effort: 1–2 hours

**2. Reduce JWT access token to 15 minutes**
- Change `expiresIn: '7d'` to `expiresIn: '15m'` in `generateToken()` in `authController.js`
- Add `generateDoctorToken()` with `expiresIn: '1h'`
- Update `AuthGuard` on the frontend to handle silent refresh before token expiry
- Estimated effort: 2–3 hours (including frontend silent refresh)

**3. Move OTP storage to Redis**
- Replace the in-process `Map` in `authController.js` with `redis.set(otp:${phone}, otp, 'EX', 600)`
- Replace `Map.get` with `redis.get`, `Map.delete` with `redis.del`
- Estimated effort: 1–2 hours

**4. Store and validate refresh token hashes in Redis**
- On login/register: `redis.set(rt:${userId}, sha256(refreshToken), 'EX', 604800)`
- On logout: `redis.del(rt:${userId})`
- On `/api/auth/refresh`: validate hash before issuing new access token
- Estimated effort: 2–3 hours

**5. Gate `devOTP` behind `NODE_ENV !== 'production'`**
- One conditional in `authController.js`
- Add a startup assertion: `if (process.env.NODE_ENV === 'production' && process.env.DEV_OTP_ENABLED) throw new Error(...)`
- Estimated effort: 30 minutes

**6. Confirm Razorpay webhook uses `express.raw()` and HMAC-SHA256**
- Audit `server.js` route registration order — `express.raw()` must be registered before `express.json()` for the webhook route
- Audit `paymentController.js` — confirm `crypto.createHmac('sha256', secret).update(rawBody).digest('hex')` is used
- If broken: fix immediately — this is a payment integrity issue
- Estimated effort: 1 hour (audit) + up to 3 hours (fix if broken)

### Start This Week (Sprint 1 completion)

**7. Add `tokenVersion` validation to `protect` middleware**
- Embed `tokenVersion` in JWT payload on login
- In `protect`: fetch `User.tokenVersion` from DB, compare with JWT payload — if mismatch, return 401 and write AuditLog
- Estimated effort: 2–3 hours

**8. Add `requireVerifiedDoctor` middleware**
- Check `Doctor.isVerified === true` and `Doctor.verificationStatus === 'approved'`
- Apply to all routes that return patient data
- Estimated effort: 1–2 hours

**9. Encrypt `bankDetails.accountNumber` and `ifscCode`**
- Use existing `utils/encrypt.js` (AES-256-GCM already implemented)
- Encrypt on save (pre-save hook on Doctor model), decrypt on read (only in admin/payout contexts)
- Estimated effort: 2–3 hours

**10. Run existing test suite against staging**
- `cd backend && npm test` — identify which phase tests are currently failing
- This is the gap analysis that prioritizes all testing work in Sprint 8
- Do not write new tests until you know which existing ones are broken
- Estimated effort: 1–2 hours (run + document failures)

### Start Next Week (Sprint 2)

**11. Add doctor login lockout**
- 5 failed attempts → set `doctor:lockout:{doctorId}` in Redis with TTL 1800 (30 min)
- On lockout: send email notification to doctor
- In `protect` middleware: check lockout key before processing doctor login
- Estimated effort: 2–3 hours

**12. Enforce mandatory 2FA for admin accounts**
- In `protect` middleware: if `user.role` is any admin role and `user.twoFactorEnabled === false`, return 403 with message "2FA required for admin accounts"
- Estimated effort: 1 hour

**13. Add admin 8-hour inactivity timeout**
- Store `admin:lastActive:{userId}` in Redis on every admin API call
- In `protect` middleware: if admin and `lastActive` > 8 hours ago, return 401
- Estimated effort: 2 hours

**14. Begin Doctor model extensions**
- Add `verificationHistory[]`, `registrationExpiryDate`, `digilockerVerified` to `Doctor.js`
- Add `DoctorVerificationEvent` model
- These are data model changes — do them before any verification workflow code
- Estimated effort: 2 hours

**15. Begin design system tokens**
- Extend `globals.css` with spacing scale, typography scale, shadow tokens, border-radius tokens
- This unblocks all 15 page redesigns — frontend team can start in parallel with backend Sprint 1/2
- Estimated effort: 3–4 hours

---

## 11. Sprint-by-Sprint Execution Summary

| Sprint | Week | Focus | Gate |
|---|---|---|---|
| 1 | 1 | Redis setup, JWT hardening, OTP/refresh Redis, devOTP gate, tokenVersion | `phase6_security.test.js` passes |
| 2 | 2 | Doctor 2FA, admin 2FA + inactivity, doctor lockout, Razorpay hardening, bank encryption | `phase10_payment_notification.test.js` passes |
| 3 | 3 | Doctor model extensions, Layer 1/2/3 verification actions, email notifications, signed URLs | Admin can complete full 3-layer verification end-to-end |
| 4 | 4 | 6-role middleware, AuditLog extension, user management endpoints, admin stats | All `/api/admin/*` routes return 403 for unauthorized roles |
| 5 | 5 | Design tokens, shared components, Landing, Login, Onboarding, Doctor Login/Register | Shared components render; auth E2E tests pass |
| 6 | 6 | Dashboard consolidated API, SSE chat, Doctor Listing, Doctor Profile | Dashboard < 3s mobile; chat streams responses |
| 7 | 7 | Booking Flow, Reports, Settings/Privacy, Forum, Doctor Dashboard, Admin Console frontend | Full booking flow works end-to-end in test mode |
| 8 | 8 | Unit tests, integration tests, E2E specs 09–12, k6 scenarios | All phase1–12 tests pass; E2E suite passes against staging |
| 9 | 9 | `worker.js`, Dockerfiles, `docker-compose.yml`, expanded CI/CD, staging validation, smoke test | All CI jobs pass; smoke test passes against staging; post-deploy checklist complete |

---

## 12. Production Release Criteria

### Internal Demo (End of Sprint 4)
- Auth hardened (no 7-day tokens, no in-process OTPs)
- Doctor trust pipeline working (admin can verify a doctor end-to-end)
- Admin console backend complete (all endpoints, 6-role gating)
- No `devOTP` in API responses
- Full user journey works: register → onboard → chat → book → pay (test mode)

### Stable Beta (End of Sprint 7)
- All 15 frontend pages redesigned
- Full booking flow with payment
- Privacy Center with consent toggles
- Forum with moderation placeholder
- Doctor dashboard with earnings panel
- All phase1–12 tests passing
- E2E suite passing against staging
- Load smoke test passing
- Feature flags active for forum and WhatsApp notifications

### Production Launch (End of Sprint 9)
- All 8 release gates from testing spec pass
- Post-deployment checklist complete (infrastructure, auth, dashboard, chat, doctor listing, reports, admin, worker)
- Rollback strategy tested and documented
- On-call rotation established with alert channels configured
- `worker.js` running as separate container
- CI/CD pipeline fully operational with manual approval gate for production

---

*This document is the engineering execution layer derived from MASTER-EXECUTION-ROADMAP.md, deployment-infrastructure-blueprint.md, performance-blueprint.md, and security-scale-blueprint.md. All architectural decisions remain in those source documents. This document is updated as sprints complete.*
