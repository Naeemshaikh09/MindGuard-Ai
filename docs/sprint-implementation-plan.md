# MindGuard — Sprint-Wise Implementation Plan

> Implementation planning only. No code generation. No architecture rewrites.
> Derived from: MASTER-EXECUTION-ROADMAP.md, technical-execution-plan.md,
> frontend-route-page-component-map.md, worker-queue-job-architecture.md,
> and all .kiro/specs blueprints.
> This is the practical execution guide for the engineering team.

---

## Overview

| Sprint | Name | Weeks | MVP/Post-MVP |
|---|---|---|---|
| S1 | Security Foundation | 1 | MVP |
| S2 | Auth Trust Completion | 2 | MVP |
| S3 | Doctor Trust Pipeline | 3 | MVP |
| S4 | Admin Console Backend | 4 | MVP |
| S5 | Frontend Foundation + Auth Pages | 5 | MVP |
| S6 | Core User Journey | 6 | MVP |
| S7 | Booking + Secondary Pages | 7 | MVP |
| S8 | Testing Gap Closure | 8 | MVP |
| S9 | Deployment + Production Hardening | 9 | MVP |
| S10 | Admin Console Frontend | 10 | Post-MVP (Beta) |
| S11 | Worker Queue Migration (BullMQ) | 11–12 | Post-MVP (Beta) |
| S12 | Scale Hardening | 13–14 | Post-MVP (Scale) |

---

## CHUNK 1 — Sprint 1: Security Foundation (Week 1)

### Classification: MVP — CRITICAL BLOCKER

No real users can touch the platform until this sprint is complete.
Every subsequent sprint depends on the auth layer being correct.

---

### Goals
- Eliminate the 7-day JWT access token (highest-severity security gap)
- Move OTP storage out of in-process memory into Redis
- Invalidate refresh tokens on logout
- Gate devOTP from ever appearing in production responses
- Establish Redis as the shared state layer for all subsequent work

---

### Modules Covered
- `utils/redisClient.js` (new)
- `controllers/authController.js`
- `middleware/authMiddleware.js`

---

### Backend Tasks

| # | Task | File | Notes |
|---|---|---|---|
| B1.1 | Create `utils/redisClient.js` — ioredis wrapper, connection pooling, graceful error handling | new file | Unblocks everything else in this sprint |
| B1.2 | Reduce JWT access token lifetime to 15 minutes in `generateToken()` | authController.js | Single constant change — highest-severity fix |
| B1.3 | Add `generateDoctorToken()` with 1-hour expiry | authController.js | Doctors need longer sessions than patients |
| B1.4 | Replace in-process OTP Map with Redis `otp:{phone}` keys (TTL 600s) | authController.js | Fixes OTP loss on restart and horizontal scaling |
| B1.5 | Store SHA-256 hashed refresh tokens in Redis on login and register | authController.js | Key: `rt:{userId}`, TTL 7 days |
| B1.6 | Delete refresh token hash from Redis on logout | authController.js | Fixes the logout-doesn't-invalidate gap |
| B1.7 | Validate refresh token hash in `/api/auth/refresh` with token rotation | authController.js | Old hash deleted, new hash stored on each refresh |
| B1.8 | Gate `devOTP` behind `NODE_ENV !== 'production'`; add startup assertion that crashes if NODE_ENV is unset | authController.js | Prevents OTP exposure in production |
| B1.9 | Confirm `tokenVersion` is embedded in all JWTs; add `AuditLog` entry on mismatch in `protect` middleware | authMiddleware.js | Detects token replay after forced logout |

---

### Frontend Tasks

None in this sprint. Frontend auth pages depend on correct backend token behavior — they are Sprint 5.

---

### AI Tasks

None in this sprint.

---

### Worker / Infra Tasks

| # | Task | Notes |
|---|---|---|
| W1.1 | Provision Redis instance (local Docker for dev, Redis Cloud / ElastiCache for staging) | Required before any backend task can be tested |
| W1.2 | Add `REDIS_URL` to `.env.example` and staging environment config | Document the new dependency |

---

### Testing Tasks

| # | Task |
|---|---|
| T1.1 | Run `phase6_security.test.js` against the hardened auth — confirm JWT lifetime, OTP, and refresh token tests pass |
| T1.2 | Manual test: login → logout → attempt refresh with old token → confirm 401 |
| T1.3 | Manual test: login on instance A → restart server → OTP still verifiable (Redis-backed) |

---

### Dependencies

- Redis must be provisioned (W1.1) before any backend task can be completed
- No dependency on any other sprint

---

### Deliverables

- `utils/redisClient.js` — working, tested, error-handled
- Hardened `authController.js` — 15-min JWT, Redis OTP, Redis refresh tokens, devOTP gate
- Hardened `authMiddleware.js` — tokenVersion validation with AuditLog

---

### Blockers and Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Redis not provisioned in time | High | Provision on Day 1 before any coding starts |
| Existing sessions invalidated when JWT lifetime drops to 15 min | Medium | Expected behavior — communicate to internal testers |
| `phase6_security.test.js` may need updates to test Redis-backed OTP | Low | Update test setup to mock Redis client |

---

### Validation Criteria (Sprint Gate)

- `phase6_security.test.js` passes
- No `devOTP` appears in any API response when `NODE_ENV=production`
- Logout invalidates refresh token — confirmed by attempting refresh after logout and receiving 401
- OTP survives a server restart (Redis-backed)

---

### Team Split

| Role | Tasks |
|---|---|
| Backend (1 dev) | B1.1 through B1.9 |
| Infra/DevOps | W1.1, W1.2 |
| QA | T1.1 through T1.3 |

---

## CHUNK 2 — Sprint 2: Auth Trust Completion (Week 2)

### Classification: MVP — CRITICAL BLOCKER

Completes the auth hardening layer. Closes the remaining security gaps before any doctor or admin can access the platform.

---

### Goals
- Enforce mandatory 2FA for all admin accounts
- Add admin inactivity timeout
- Add doctor login lockout
- Harden Razorpay webhook (HMAC verification, raw body, idempotency)
- Encrypt doctor bank details at rest

---

### Modules Covered
- `middleware/authMiddleware.js`
- `controllers/doctorAuthController.js`
- `controllers/paymentController.js`
- `models/Doctor.js`
- `server.js` (webhook route registration)

---

### Backend Tasks

| # | Task | File |
|---|---|---|
| B2.1 | Enforce mandatory 2FA for all admin accounts in `protect` middleware — reject with 403 if admin has not completed 2FA setup | authMiddleware.js |
| B2.2 | Add 8-hour admin inactivity timeout to `protect` middleware — check `lastActiveAt` in JWT or Redis | authMiddleware.js |
| B2.3 | Add `requireVerifiedDoctor` middleware — rejects requests from unverified doctors accessing patient data routes | new middleware file |
| B2.4 | Add doctor login lockout — 5 failed attempts triggers 30-min Redis lockout (`lockout:doctor:{email}`), sends email alert | doctorAuthController.js |
| B2.5 | Confirm Razorpay webhook route uses `express.raw()` before `express.json()` in `server.js` — fix if not | server.js, paymentController.js |
| B2.6 | Confirm HMAC-SHA256 webhook signature verification is enforced — reject any webhook without valid signature | paymentController.js |
| B2.7 | Add idempotency check for `payment.authorized`, `payment.captured`, and `refund.processed` events via `AuditLog` lookup | paymentController.js |
| B2.8 | Encrypt `bankDetails.accountNumber` and `bankDetails.ifscCode` with AES-256-GCM on save; decrypt on read | Doctor.js, doctorController.js |

---

### Frontend Tasks

None in this sprint.

---

### AI Tasks

None in this sprint.

---

### Worker / Infra Tasks

None in this sprint. Redis from Sprint 1 is used for lockout keys.

---

### Testing Tasks

| # | Task |
|---|---|
| T2.1 | Run `phase10_payment_notification.test.js` — confirm webhook HMAC and idempotency tests pass |
| T2.2 | Manual test: attempt doctor login 5 times with wrong password → confirm lockout response and email alert |
| T2.3 | Manual test: admin without 2FA setup attempts protected route → confirm 403 |
| T2.4 | Manual test: save doctor bank details → confirm stored value is encrypted in MongoDB |

---

### Dependencies

- Sprint 1 must be complete (Redis required for lockout keys)

---

### Deliverables

- `requireVerifiedDoctor` middleware
- Hardened `doctorAuthController.js` with lockout
- Hardened `authMiddleware.js` with admin 2FA enforcement and inactivity timeout
- Hardened `paymentController.js` with HMAC verification and idempotency
- Encrypted bank details in `Doctor.js`

---

### Blockers and Risks

| Risk | Severity | Mitigation |
|---|---|---|
| `express.raw()` not applied to webhook route — HMAC verification silently fails | High | Audit `server.js` route registration order on Day 1 of this sprint |
| Existing doctor bank details in DB are plaintext — migration needed | Medium | Write a one-time migration script to encrypt existing records before deploying |
| Admin 2FA enforcement may lock out existing admin accounts that haven't set up 2FA | Medium | Ensure all admin accounts complete 2FA setup before deploying this change to staging |

---

### Validation Criteria (Sprint Gate)

- `phase10_payment_notification.test.js` passes
- `phase6_security.test.js` still passes (regression check)
- Doctor lockout confirmed working
- Bank details confirmed encrypted in DB

---

### Team Split

| Role | Tasks |
|---|---|
| Backend (1 dev) | B2.1 through B2.8 |
| QA | T2.1 through T2.4 |

---

## CHUNK 3 — Sprint 3: Doctor Trust Pipeline (Week 3)

### Classification: MVP — CRITICAL BLOCKER

Without this sprint, no doctor can be approved and the platform has no supply side.
This is the most complex backend sprint.

---

### Goals
- Build the complete 3-layer doctor verification admin workflow
- Add verification history and audit trail to Doctor model
- Secure document storage with signed URLs
- Notify admins on new applications and doctors on status changes
- Add stale-application SLA monitoring

---

### Modules Covered
- `models/Doctor.js`
- `models/AuditLog.js`
- New models: `DoctorVerificationEvent`, `UserAdminNote`
- `controllers/adminController.js`
- `controllers/doctorAuthController.js`
- `utils/cronJobs.js` (stale application alert)

---

### Backend Tasks

| # | Task | File |
|---|---|---|
| B3.1 | Add `verificationHistory[]`, `registrationExpiryDate`, `digilockerVerified` fields to Doctor model | Doctor.js |
| B3.2 | Create `DoctorVerificationEvent` model (adminId, doctorId, action, notes, timestamp) | new model |
| B3.3 | Create `UserAdminNote` model (adminId, userId, note, createdAt) | new model |
| B3.4 | Extend `AuditLog` model with `adminId`, `severity`, `affectedResourceType` fields | AuditLog.js |
| B3.5 | Implement Layer 1 approval action in `adminController` — updates `verificationStatus`, creates `DoctorVerificationEvent`, sends email, writes AuditLog | adminController.js |
| B3.6 | Implement Layer 2 approval action in `adminController` | adminController.js |
| B3.7 | Implement full approval (Layer 3) — sets `isVerified: true`, sends approval email to doctor | adminController.js |
| B3.8 | Implement rejection action — sets `verificationStatus: rejected`, sends rejection email with reason | adminController.js |
| B3.9 | Implement needs-correction action — sends email to doctor listing required corrections | adminController.js |
| B3.10 | Send new-application notification email to admin on doctor registration | doctorAuthController.js |
| B3.11 | Update document upload to use `access_mode: authenticated` in Cloudinary; store only `public_id`, never the URL | doctorController.js |
| B3.12 | Add signed URL generation endpoint for admin document review — 15-min TTL, writes AuditLog on each access | adminController.js |
| B3.13 | Add stale-application alert cron — checks for applications pending > 48h, emails admin | cronJobs.js |

---

### Frontend Tasks

None in this sprint. Admin console frontend is Sprint 10.
The verification workflow is testable via API calls / Postman during this sprint.

---

### AI Tasks

None in this sprint.

---

### Worker / Infra Tasks

None in this sprint. Email notifications use the existing `emailService.js` inline for now.
Migration to queue-based email delivery is Sprint 11.

---

### Testing Tasks

| # | Task |
|---|---|
| T3.1 | Manual end-to-end: doctor registers → admin receives email → admin approves Layer 1 → Layer 2 → Layer 3 → doctor receives approval email |
| T3.2 | Manual test: admin rejects application → doctor receives rejection email with reason |
| T3.3 | Manual test: admin requests correction → doctor receives correction email |
| T3.4 | Manual test: admin accesses document via signed URL → AuditLog entry created → URL expires after 15 min |
| T3.5 | Extend `phase2_functional.test.js` with doctor verification workflow tests |

---

### Dependencies

- Sprint 1 (Redis) and Sprint 2 (admin 2FA enforcement, `requireVerifiedDoctor`) must be complete

---

### Deliverables

- Extended `Doctor.js` model with verification history
- `DoctorVerificationEvent` and `UserAdminNote` models
- Extended `AuditLog.js`
- Complete 3-layer verification workflow in `adminController.js`
- Signed URL endpoint
- Stale-application alert cron

---

### Blockers and Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Cloudinary `access_mode: authenticated` requires account plan upgrade | Medium | Verify Cloudinary plan supports private assets before starting B3.11 |
| Existing doctor documents stored as public URLs — migration needed | Medium | Write migration to re-upload existing documents as private assets |
| Email service (nodemailer) may not be configured for production SMTP | Low | Verify SMTP credentials in `.env` before testing email notifications |

---

### Validation Criteria (Sprint Gate)

- Admin can complete full 3-layer verification workflow end-to-end via API
- Doctor receives correct email at each stage
- Signed URLs expire after 15 minutes
- AuditLog entries created for every admin action
- Stale-application cron fires correctly in test environment

---

### Team Split

| Role | Tasks |
|---|---|
| Backend (1–2 devs) | B3.1 through B3.13 |
| QA | T3.1 through T3.5 |

---

## CHUNK 4 — Sprint 4: Admin Console Backend (Week 4)

### Classification: MVP

Completes the backend for the admin console. The frontend (Sprint 10) depends on all these endpoints existing and being role-gated.

---

### Goals
- Implement 6-role admin middleware
- Build all admin management endpoints (users, bookings, moderation, stats)
- Add PII masking utility
- Complete audit log infrastructure

---

### Modules Covered
- `middleware/authMiddleware.js` (new `requireAdminRole`)
- New middleware: `autoAuditLog`
- New util: `utils/piiMask.js`
- `controllers/adminController.js`
- `models/User.js`

---

### Backend Tasks

| # | Task | File |
|---|---|---|
| B4.1 | Extend `User` model role enum with 6 admin roles: `Super_Admin`, `Verification_Admin`, `Support_Admin`, `Finance_Admin`, `Moderation_Admin`, `Analytics_Admin` | User.js |
| B4.2 | Implement `requireAdminRole(roles[])` middleware — accepts array of allowed roles, returns 403 if role not in array | new middleware |
| B4.3 | Implement `autoAuditLog` middleware — automatically writes AuditLog entry for every admin route hit | new middleware |
| B4.4 | Implement PII masking utility — `maskEmail`, `maskPhone`, `maskBankAccount` functions | utils/piiMask.js |
| B4.5 | Extend `getAdminStats` to return all 16 required platform metrics (DAU, MAU, new registrations, active bookings, revenue, etc.) | adminController.js |
| B4.6 | Implement verification queue list endpoint — paginated, sortable, filterable by status | adminController.js |
| B4.7 | Implement bulk-assign endpoint — assign multiple pending applications to a verification admin | adminController.js |
| B4.8 | Implement user search endpoint — search by name/email/phone, returns PII-masked results | adminController.js |
| B4.9 | Implement admin user profile endpoint — full user data with prohibited fields excluded | adminController.js |
| B4.10 | Implement user action endpoints — suspend, unsuspend, verify email, reset password | adminController.js |
| B4.11 | Implement booking operations endpoints — list all bookings, filter by status/date/doctor, trigger refund | adminController.js |
| B4.12 | Implement moderation queue endpoints — list flagged forum posts, approve, reject, escalate | adminController.js (or forumController.js) |
| B4.13 | Apply `requireAdminRole` to all `/api/admin/*` routes with appropriate role restrictions | adminRoutes.js |

---

### Frontend Tasks

None in this sprint. Admin console frontend is Sprint 10.

---

### AI Tasks

None in this sprint.

---

### Worker / Infra Tasks

None in this sprint.

---

### Testing Tasks

| # | Task |
|---|---|
| T4.1 | Confirm all `/api/admin/*` routes return 403 for non-admin users |
| T4.2 | Confirm each admin role can only access its permitted sections (e.g. `Finance_Admin` cannot access moderation endpoints) |
| T4.3 | Confirm PII masking is applied in user search results |
| T4.4 | Extend `phase4_api.test.js` with admin endpoint coverage |
| T4.5 | Confirm `autoAuditLog` middleware creates AuditLog entries for all admin route hits |

---

### Dependencies

- Sprint 3 must be complete (Doctor model extensions, AuditLog extensions)
- Sprint 2 must be complete (admin 2FA enforcement)

---

### Deliverables

- `requireAdminRole` middleware
- `autoAuditLog` middleware
- `utils/piiMask.js`
- All admin management endpoints in `adminController.js`
- Role-gated `adminRoutes.js`

---

### Blockers and Risks

| Risk | Severity | Mitigation |
|---|---|---|
| 16 admin stats metrics may require expensive aggregation queries | Medium | Add MongoDB indexes for all aggregation fields before implementing; use Redis cache (TTL 5 min) for stats endpoint |
| Role enum change on User model requires migration for existing admin accounts | Low | Write migration to set `role: 'Super_Admin'` on existing admin users |

---

### Validation Criteria (Sprint Gate)

- All `/api/admin/*` routes return 403 for unauthorized roles
- `phase4_api.test.js` admin section passes
- Admin stats endpoint returns all 16 metrics
- PII masking confirmed in user search results

---

### Internal Demo Gate (End of Sprint 4)

At the end of Sprint 4, the platform is ready for an internal demo:
- Auth is hardened
- Doctor trust pipeline is working
- Admin can verify a doctor end-to-end via API
- All admin endpoints are role-gated
- Frontend redesign begins in Sprint 5

---

### Team Split

| Role | Tasks |
|---|---|
| Backend (1–2 devs) | B4.1 through B4.13 |
| QA | T4.1 through T4.5 |

---

---

## CHUNK 5 — Sprint 5: Frontend Foundation + Auth Pages (Week 5)

### Classification: MVP

Design system and shared components must be built before any page redesign can start.
Auth pages must work correctly before any other user-facing page is accessible.

---

### Goals
- Establish design system tokens (spacing, typography, shadows, border-radius)
- Build all shared components that every page depends on
- Redesign landing, login, onboarding, and doctor auth pages
- Update navigation components for all three user states

---

### Modules Covered
- `frontend/app/globals.css`
- `frontend/components/layout/Navbar.tsx`, `BottomNav.tsx`
- New shared components: `TrustBar`, `Stepper`, `CrisisBanner`, `EmptyState`, `PrivacyMessage`
- `frontend/app/page.tsx`, `HeroSection.tsx`
- `frontend/app/login/page.tsx`
- `frontend/app/onboarding/page.tsx`
- `frontend/app/doctor-login/page.tsx`
- `frontend/app/doctors/register/page.tsx`

---

### Frontend Tasks

| # | Task | File |
|---|---|---|
| F5.1 | Extend design system tokens in `globals.css` — spacing scale, typography scale, shadow levels, border-radius scale, color tokens | globals.css |
| F5.2 | Update `Navbar.tsx` — unauthenticated state, patient state, doctor state, mobile hamburger menu | Navbar.tsx |
| F5.3 | Update `BottomNav.tsx` — patient nav (5 items), doctor nav (4 items), More bottom sheet, 44px minimum touch targets | BottomNav.tsx |
| F5.4 | Create `TrustBar` component — displays verification badges, security indicators | new component |
| F5.5 | Create `Stepper` component — step indicator with labels, active/complete/upcoming states | new component |
| F5.6 | Create `CrisisBanner` component — fixed-top banner with helpline numbers, dismissible | new component |
| F5.7 | Create `EmptyState` component — icon, title, description, optional CTA button | new component |
| F5.8 | Create `PrivacyMessage` component — inline privacy notice with consent link | new component |
| F5.9 | Redesign Landing Page — correct section order (Hero → Trust signals → Features → Testimonials → CTA), dual CTAs (patient + doctor), sticky nav | app/page.tsx, HeroSection.tsx |
| F5.10 | Redesign User Login Page — split-panel layout (left: brand, right: form), inline field errors, 2FA same-page transition (no redirect) | app/login/page.tsx |
| F5.11 | Redesign Onboarding — Phase A (name, age, gender, language), Phase B (goals, challenges, session preference), step persistence to localStorage + backend, skip option, completion screen | app/onboarding/page.tsx |
| F5.12 | Redesign Doctor Login — trust indicators, lockout state display | app/doctor-login/page.tsx |
| F5.13 | Redesign Doctor Registration — multi-step form, document upload progress, progress restoration on reload | app/doctors/register/page.tsx |

---

### Backend Tasks

| # | Task | Notes |
|---|---|---|
| B5.1 | Add onboarding step persistence endpoint — `PATCH /api/auth/onboarding-progress` saves partial data to User document | Required for F5.11 step persistence |
| B5.2 | Add onboarding completion endpoint — sets `onboardingComplete: true`, triggers initial assessment scoring | Required for F5.11 completion screen |

---

### AI Tasks

None in this sprint.

---

### Worker / Infra Tasks

None in this sprint.

---

### Testing Tasks

| # | Task |
|---|---|
| T5.1 | Run E2E spec `02-auth.spec.ts` — confirm login, 2FA transition, and logout flows pass |
| T5.2 | Run E2E spec `01-landing.spec.ts` — confirm landing page renders correctly |
| T5.3 | Manual test: onboarding step persistence — refresh mid-flow, confirm progress is restored |
| T5.4 | Visual regression check: shared components render correctly in light and dark mode |

---

### Dependencies

- Sprint 1 and Sprint 2 must be complete (correct JWT behavior required for AuthGuard and login page)
- Design tokens (F5.1) must be done before any page redesign starts

---

### Deliverables

- `globals.css` with complete design token system
- Updated `Navbar.tsx` and `BottomNav.tsx`
- 5 new shared components: `TrustBar`, `Stepper`, `CrisisBanner`, `EmptyState`, `PrivacyMessage`
- Redesigned: Landing, Login, Onboarding, Doctor Login, Doctor Registration

---

### Blockers and Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Design token decisions may require design review before implementation | Medium | Agree on token values (colors, spacing scale) with the team before F5.1 starts |
| Onboarding step persistence requires backend endpoint (B5.1) — frontend blocks if backend is delayed | Low | Frontend can use localStorage-only persistence initially and add backend sync when B5.1 is ready |

---

### Validation Criteria (Sprint Gate)

- Shared components render correctly in isolation
- Auth E2E tests pass (`01-landing.spec.ts`, `02-auth.spec.ts`)
- Onboarding flow completes end-to-end with step persistence

---

### Team Split

| Role | Tasks |
|---|---|
| Frontend (1–2 devs) | F5.1 through F5.13 |
| Backend (part-time) | B5.1, B5.2 |
| QA | T5.1 through T5.4 |

---

## CHUNK 6 — Sprint 6: Core User Journey (Week 6)

### Classification: MVP

The primary product loop: dashboard → chat → find a doctor → view profile.
This is what users experience every day.

---

### Goals
- Consolidate dashboard API calls into a single endpoint
- Implement SSE streaming for AI chat
- Redesign doctor listing with filter panel and debounce
- Redesign doctor profile with trust-first hierarchy

---

### Modules Covered
- `controllers/analyticsController.js`
- `controllers/chatController.js`
- `controllers/doctorController.js`
- `frontend/app/dashboard/page.tsx`
- `frontend/app/chat/page.tsx`, `ChatWindow.tsx`
- `frontend/app/doctors/page.tsx`
- `frontend/app/doctors/[id]/page.tsx`

---

### Backend Tasks

| # | Task | File |
|---|---|---|
| B6.1 | Create consolidated `/api/analytics/dashboard-full` endpoint — single `Promise.all` call returning mood, assessment, chat insights, care path, subscription status | analyticsController.js |
| B6.2 | Add Redis cache for dashboard stats per user — `dashboard:stats:{userId}`, TTL 5 min | analyticsController.js |
| B6.3 | Invalidate dashboard cache on new mood log, chat message, or journal entry | moodController.js, chatController.js, journalController.js |
| B6.4 | Replace buffered chat response with SSE streaming — `generateContentStream()` with token-by-token delivery | chatController.js |
| B6.5 | Reduce per-model Gemini timeout from 9s to 6s | chatController.js |
| B6.6 | Add Redis chat history cache — `chat:history:{userId}:{sessionId}`, TTL 2h | chatController.js |
| B6.7 | Add Redis subscription check cache — `sub:{userId}` INCR pattern, TTL until midnight IST | chatController.js |
| B6.8 | Add `completenessScore` stored field on Doctor model — updated on profile save, used for sort | Doctor.js, doctorController.js |
| B6.9 | Add Redis cache for doctor listing — `doctors:list:{queryHash}`, TTL 5 min | doctorController.js |
| B6.10 | Add Redis cache for single doctor profile — `doctor:{id}`, TTL 10 min | doctorController.js |
| B6.11 | Add AI match endpoint `/api/doctors/match` — called once on page load, returns top 3 recommended doctors based on assessment scores | doctorController.js |

---

### Frontend Tasks

| # | Task | File |
|---|---|---|
| F6.1 | Redesign Dashboard — single consolidated API call on mount, skeleton loading states, session reminder widget, action center, wellness score bar (no CLS), streak counter | app/dashboard/page.tsx |
| F6.2 | Redesign AI Chat — SSE client in `ChatWindow.tsx` (append tokens as they arrive), typing indicator, `CrisisBanner` on crisis response, support panel with helplines, mobile keyboard handling | app/chat/page.tsx, ChatWindow.tsx |
| F6.3 | Memoize `ChatBubble` with `React.memo` — prevent re-parsing unchanged messages | ChatBubble.tsx |
| F6.4 | Code-split `VoiceAssistant` — load only on activation, not on page load | VoiceAssistant.tsx |
| F6.5 | Redesign Doctor Listing — filter panel (category, language, fee range, availability), 300ms debounce on filter changes, AI-recommended section at top, `EmptyState` for no results, `next/image` with explicit dimensions on doctor cards | app/doctors/page.tsx |
| F6.6 | Redesign Doctor Profile — trust-first hierarchy (verified badge → credentials → reviews → availability), credentials cards, sticky "Book Now" CTA on mobile | app/doctors/[id]/page.tsx |

---

### AI Tasks

| # | Task | Notes |
|---|---|---|
| A6.1 | Implement SSE streaming in chat endpoint (B6.4) — this is an AI task because it requires understanding the Gemini streaming API | Coordinate with backend dev on B6.4 |
| A6.2 | Implement AI match endpoint (B6.11) — define the matching logic based on PHQ-9/GAD-7 scores and doctor specializations | Coordinate with backend dev on B6.11 |

---

### Worker / Infra Tasks

None in this sprint.

---

### Testing Tasks

| # | Task |
|---|---|
| T6.1 | Run E2E spec `05-dashboard.spec.ts` — confirm dashboard loads with consolidated API call |
| T6.2 | Run E2E spec `06-chat.spec.ts` — confirm SSE streaming works, crisis banner appears on crisis response |
| T6.3 | Run E2E spec `04-doctors.spec.ts` — confirm filter panel, debounce, and doctor profile load |
| T6.4 | Performance check: dashboard loads in < 3s on mobile (Chrome DevTools throttled 3G) |
| T6.5 | Performance check: chat first token appears within 2s of sending a message |

---

### Dependencies

- Sprint 5 must be complete (design tokens and shared components required for all page redesigns)
- Sprint 1 (Redis) required for caching tasks B6.2, B6.6, B6.7, B6.9, B6.10
- Sprint 3 (doctor verification) required for verified badge display in F6.5, F6.6

---

### Deliverables

- Consolidated dashboard API endpoint with Redis cache
- SSE streaming chat endpoint
- Redis-cached doctor listing and profile endpoints
- Redesigned: Dashboard, AI Chat, Doctor Listing, Doctor Profile

---

### Blockers and Risks

| Risk | Severity | Mitigation |
|---|---|---|
| SSE streaming requires frontend and backend to be developed in sync | Medium | Backend (B6.4) and frontend (F6.2) should be developed by the same dev or in close coordination |
| Gemini streaming API behavior may differ from buffered API — crisis detection must still fire | High | Verify crisis keyword detection fires before the stream starts, not after it completes |
| Doctor listing filter debounce — too aggressive debounce causes poor UX, too loose causes excessive API calls | Low | 300ms is the standard; test with real users in beta |

---

### Validation Criteria (Sprint Gate)

- Dashboard loads in < 3s on mobile
- Chat streams responses (tokens appear progressively)
- Doctor listing filter works with debounce
- E2E specs 04, 05, 06 pass

---

### Team Split

| Role | Tasks |
|---|---|
| Frontend (1–2 devs) | F6.1 through F6.6 |
| Backend (1 dev) | B6.1 through B6.11 |
| AI | A6.1, A6.2 (coordinate with backend) |
| QA | T6.1 through T6.5 |

---

## CHUNK 7 — Sprint 7: Booking + Secondary Pages (Week 7)

### Classification: MVP

Completes the full user journey through booking and payment.
Also covers the secondary pages that complete the product experience.

---

### Goals
- Build the 5-step booking flow end-to-end
- Redesign reports, settings/privacy center, forum, and doctor dashboard
- Ensure full booking flow works in Razorpay test mode

---

### Modules Covered
- `controllers/bookingController.js`
- `frontend/app/doctors/[id]/book/page.tsx`
- `frontend/app/bookings/*`
- `frontend/app/report/page.tsx`, `progress/page.tsx`
- `frontend/app/settings/page.tsx`
- `frontend/app/forum/page.tsx`
- `frontend/app/doctor-dashboard/page.tsx`

---

### Backend Tasks

| # | Task | File |
|---|---|---|
| B7.1 | Add slot availability Redis cache — `slots:{doctorId}:{date}`, TTL 60s | bookingController.js |
| B7.2 | Implement optimistic lock pattern — create booking with `status: pending`, confirm only after payment verification | bookingController.js |
| B7.3 | Add Razorpay order creation with 5s timeout and 2-retry exponential backoff | bookingController.js |
| B7.4 | Move Daily.co room creation to `setImmediate` after payment verification (async, non-blocking) | bookingController.js |
| B7.5 | Add booking confirmation email + WhatsApp notification after payment verification | bookingController.js |
| B7.6 | Add consent toggle endpoints — `PATCH /api/consent/:type` updates `ConsentLog` | consentController.js |
| B7.7 | Add Download My Data endpoint — exports all user data as JSON (DPDP compliance) | exportController.js |
| B7.8 | Add Delete Account endpoint — soft delete with 30-day retention flag | authController.js |
| B7.9 | Add forum moderation queue endpoints — list flagged posts, approve, reject, escalate | forumController.js |
| B7.10 | Optimize forum AI screening — batch 5 posts per Gemini call using `gemini-2.5-flash-lite` | forumController.js or cronJobs.js |

---

### Frontend Tasks

| # | Task | File |
|---|---|---|
| F7.1 | Redesign Booking Flow — 5-step `Stepper` (Doctor → Date/Time → Details → Payment → Confirmation), slot grid with available/booked/selected states, persistent booking summary sidebar, fee breakdown, Razorpay checkout integration, confirmation screen with add-to-calendar | app/doctors/[id]/book/page.tsx |
| F7.2 | Redesign Booking List — `BookingCard` components, upcoming/past/cancelled tabs, `EmptyState` | app/bookings/page.tsx |
| F7.3 | Redesign Booking Detail — intake form, messages tab, invoice tab, session summary tab | app/bookings/[id]/* |
| F7.4 | Redesign Reports/Progress Page — emotional journey timeline, assessment history chart, mood trend chart, "Download Report" button with async generation progress indicator | app/report/page.tsx, app/progress/page.tsx |
| F7.5 | Redesign Settings/Privacy Center — tabbed layout (Profile, Security, Privacy, Notifications, Subscription), Privacy Center tab with consent toggles, "Download My Data" button, "Delete Account" flow with confirmation modal | app/settings/page.tsx |
| F7.6 | Redesign Community Forum — `SafetyBanner` always visible, post list, optimistic UI (post appears immediately on submit), FAB composer on mobile, report post button | app/forum/page.tsx |
| F7.7 | Redesign Doctor Dashboard — session timeline, earnings panel, verification status indicator, patient messages | app/doctor-dashboard/page.tsx |

---

### AI Tasks

None in this sprint.

---

### Worker / Infra Tasks

None in this sprint.

---

### Testing Tasks

| # | Task |
|---|---|
| T7.1 | Manual end-to-end: full booking flow in Razorpay test mode — select doctor → pick slot → enter details → pay → receive confirmation |
| T7.2 | Manual test: double-booking prevention — attempt to book same slot twice simultaneously |
| T7.3 | Manual test: coupon validation — apply valid coupon, apply expired coupon, apply wrong-user coupon |
| T7.4 | Manual test: Download My Data — confirm JSON export contains all user data |
| T7.5 | Manual test: Delete Account — confirm soft delete, confirm data still accessible for 30 days |
| T7.6 | Run E2E spec `03-assessment.spec.ts` as regression check |

---

### Dependencies

- Sprint 6 must be complete (Doctor Listing and Profile required before booking flow)
- Sprint 2 must be complete (Razorpay HMAC verification required for payment)
- Sprint 5 must be complete (`Stepper` component required for booking flow)

---

### Deliverables

- Complete 5-step booking flow (frontend + backend)
- Redesigned: Reports, Settings/Privacy Center, Forum, Doctor Dashboard
- Consent toggle endpoints
- Download My Data and Delete Account endpoints

---

### Blockers and Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Razorpay test mode credentials must be configured in staging `.env` | High | Verify Razorpay test keys are in staging environment before starting F7.1 |
| Daily.co room creation may fail in test environment | Medium | Mock Daily.co in test environment; test real room creation in staging |
| Optimistic UI for forum posts requires careful rollback on error | Low | Implement with a local state flag; roll back on API error response |

---

### Validation Criteria (Sprint Gate)

- Full booking flow works end-to-end in Razorpay test mode
- Double-booking prevention confirmed
- Privacy Center consent toggles work
- Forum optimistic UI works with rollback on error

---

### Stable Beta Gate (End of Sprint 7)

At the end of Sprint 7, the platform is ready for closed beta:
- All 15 frontend pages redesigned
- Full booking flow working
- Privacy center and DPDP compliance features in place
- Forum with safety banner and moderation
- Doctor dashboard functional
- Audience: 50–100 invited patients, 10–20 verified doctors

---

### Team Split

| Role | Tasks |
|---|---|
| Frontend (1–2 devs) | F7.1 through F7.7 |
| Backend (1 dev) | B7.1 through B7.10 |
| QA | T7.1 through T7.6 |

---

---

## CHUNK 8 — Sprint 8: Testing Gap Closure (Week 8)

### Classification: MVP

All release gates must pass before Sprint 9 (deployment) can begin.
This sprint closes every known test gap identified in the testing/QA blueprint.

---

### Goals
- Create all missing unit tests
- Create missing integration tests (booking, consent)
- Extend existing phase tests with known gaps
- Add production smoke test
- Add load test scenarios for chat and report generation

---

### Modules Covered
- `backend/tests/unit/` (new directory)
- `backend/tests/phase2_functional.test.js`
- `backend/tests/phase4_api.test.js`
- `backend/tests/phase5_database.test.js`
- `backend/tests/phase6_security.test.js`
- New: `phase7_booking_integration.test.js`
- New: `phase8_consent_integration.test.js`
- New: `phase9_smoke.test.js`
- `backend/tests/load/k6-load.js`
- `frontend/tests/e2e/` (new specs)

---

### Backend Testing Tasks

| # | Task | File |
|---|---|---|
| T8.1 | Create `backend/tests/unit/scoringLogic.test.js` — PHQ-9 and GAD-7 scoring correctness, edge cases | new file |
| T8.2 | Create `backend/tests/unit/crisisKeywords.test.js` — keyword detection, false positive rate, language variants | new file |
| T8.3 | Create `backend/tests/unit/encrypt.test.js` — AES-256-GCM encrypt/decrypt roundtrip, key rotation | new file |
| T8.4 | Create `backend/tests/unit/waf.test.js` — rate limiting, SQL injection detection, XSS detection | new file |
| T8.5 | Create `backend/tests/unit/sanitize.test.js` — input sanitization, HTML stripping, special character handling | new file |
| T8.6 | Create `phase7_booking_integration.test.js` — slot availability, double-booking prevention, cross-user booking isolation | new file |
| T8.7 | Create `phase8_consent_integration.test.js` — consent creation, retrieval, cross-user isolation, DPDP compliance | new file |
| T8.8 | Extend `phase2_functional.test.js` — add doctor verification workflow tests (Layer 1/2/3 approve, reject, needs-correction) | phase2_functional.test.js |
| T8.9 | Extend `phase4_api.test.js` — add payment endpoint tests, chat endpoint tests, admin endpoint tests | phase4_api.test.js |
| T8.10 | Extend `phase5_database.test.js` — add health endpoint degraded state test (DB unavailable → returns `degraded`) | phase5_database.test.js |
| T8.11 | Extend `phase6_security.test.js` — add file upload abuse tests (wrong MIME type, oversized file), sensitive field exposure tests | phase6_security.test.js |
| T8.12 | Create `phase9_smoke.test.js` — 10 production smoke checks: health endpoint, auth flow, doctor listing, chat, booking initiation, payment initiation, admin stats, notifications, worker heartbeat, Redis connectivity | new file |

---

### Load Testing Tasks

| # | Task | File |
|---|---|---|
| T8.13 | Add chat load scenario to `k6-load.js` — simulate 50 concurrent users sending chat messages, measure p95 response time | k6-load.js |
| T8.14 | Add report generation scenario to `k6-load.js` — simulate 20 concurrent report generation requests, measure queue depth and completion time | k6-load.js |

---

### Frontend E2E Testing Tasks

| # | Task | File |
|---|---|---|
| T8.15 | Create E2E spec for full booking flow — select doctor, pick slot, enter details, complete Razorpay test payment, confirm booking | new spec |
| T8.16 | Create E2E spec for doctor verification workflow — doctor registers, admin approves through all 3 layers, doctor receives approval | new spec |
| T8.17 | Create E2E spec for admin console — admin login, view stats, view verification queue, view user list | new spec |
| T8.18 | Create E2E spec for reports — generate report, wait for completion, download PDF | new spec |

---

### Dependencies

- Sprints 1–7 must be complete (tests validate the implementation)
- All phase1–12 test files must be runnable against staging

---

### Deliverables

- `backend/tests/unit/` directory with 5 unit test files
- `phase7_booking_integration.test.js`
- `phase8_consent_integration.test.js`
- `phase9_smoke.test.js`
- Extended phase2, phase4, phase5, phase6 test files
- Updated `k6-load.js` with chat and report scenarios
- 4 new E2E specs (booking, doctor verification, admin, reports)

---

### Blockers and Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Some phase tests may be failing before this sprint starts — unknown gap size | High | Run the full test suite against staging at the start of this sprint to identify all failures before writing new tests |
| E2E tests for booking flow require Razorpay test mode to be configured in CI | Medium | Add Razorpay test keys to CI environment secrets |
| k6 load tests require a staging environment that can handle load — not a local machine | Medium | Run k6 tests against staging, not local dev |

---

### Validation Criteria (Sprint Gate)

- All phase1–12 tests pass against staging
- All 5 unit test files pass
- E2E suite passes against staging
- k6 smoke test passes (p95 < 500ms for API endpoints)
- Crisis keyword detection tests pass
- DPDP compliance tests (phase11) pass
- Security tests (phase6) pass

---

### Team Split

| Role | Tasks |
|---|---|
| Backend / QA (1–2 devs) | T8.1 through T8.14 |
| Frontend / QA (1 dev) | T8.15 through T8.18 |

---

## CHUNK 9 — Sprint 9: Deployment + Production Hardening (Week 9)

### Classification: MVP — PRODUCTION LAUNCH GATE

This sprint makes the platform deployable and production-ready.
Nothing ships to real users until this sprint is complete and all gates pass.

---

### Goals
- Separate worker process from API process
- Containerize all services with Docker
- Build complete CI/CD pipeline
- Validate all release gates against staging
- Execute production smoke test

---

### Modules Covered
- New: `backend/worker.js`
- `backend/server.js` (cron removal)
- New: `Dockerfile`, `Dockerfile.worker`, `frontend/Dockerfile`
- New: `docker-compose.yml`
- New: `nginx.conf`
- `.github/workflows/deploy.yml`

---

### Worker / Infra Tasks

| # | Task | File |
|---|---|---|
| W9.1 | Create `backend/worker.js` — `connectDB()` + `startAllCronJobs()` + worker heartbeat Redis key (`worker:heartbeat`, TTL 10 min, refreshed on every cron tick) | new file |
| W9.2 | Remove `startAllCronJobs()` call from `backend/server.js` — API process no longer runs crons | server.js |
| W9.3 | Create `backend/Dockerfile` — Node.js image, production dependencies only, non-root user | new file |
| W9.4 | Create `backend/Dockerfile.worker` — same base image as backend, `CMD ["node", "worker.js"]` | new file |
| W9.5 | Create `frontend/Dockerfile` — Next.js standalone output, multi-stage build | new file |
| W9.6 | Add `output: 'standalone'` to `next.config.js` | next.config.js |
| W9.7 | Create `docker-compose.yml` — services: backend, worker, frontend, redis, nginx | new file |
| W9.8 | Create `nginx.conf` — reverse proxy to backend and frontend, SSL termination, WebSocket upgrade headers for Socket.io | new file |
| W9.9 | Create `.dockerignore` files for backend and frontend — exclude `node_modules`, `.env`, `.git`, `tests/` | new files |
| W9.10 | Expand `.github/workflows/deploy.yml` — add jobs: unit tests, integration tests, E2E tests, load smoke test, build Docker images, push to registry, deploy to staging, post-deploy smoke test | deploy.yml |
| W9.11 | Configure branch protection rules on `main` — require all CI jobs to pass before merge | GitHub settings |
| W9.12 | Add `/api/health` endpoint — returns `{ status: 'ok' }` normally, `{ status: 'degraded', reason: 'db' }` when MongoDB is unavailable | server.js |

---

### Backend Tasks

| # | Task | Notes |
|---|---|---|
| B9.1 | Verify worker heartbeat is visible in admin console system health section | Coordinate with Sprint 10 admin console frontend |
| B9.2 | Add `@socket.io/redis-adapter` to `socketHandler.js` — required before multi-instance deployment | socketHandler.js |

---

### Testing Tasks

| # | Task |
|---|---|
| T9.1 | Run full test suite against staging — confirm all phase1–12 tests pass |
| T9.2 | Run E2E suite against staging — confirm all specs pass |
| T9.3 | Run k6 smoke test against staging — confirm p95 < 500ms |
| T9.4 | Execute `phase9_smoke.test.js` against staging — confirm all 10 smoke checks pass |
| T9.5 | Execute post-deployment checklist manually: infrastructure checks, auth checks, dashboard, chat, doctor listing, reports, admin, worker heartbeat |
| T9.6 | Test rollback procedure — deploy a broken build, confirm rollback restores previous version |

---

### Dependencies

- Sprint 8 must be complete (all tests must pass before CI pipeline is wired)
- Redis must be provisioned in staging and production environments
- MongoDB Atlas must be configured for staging and production
- Razorpay production keys must be available (for production deployment only — staging uses test keys)

---

### Deliverables

- `backend/worker.js` — standalone worker process
- `Dockerfile`, `Dockerfile.worker`, `frontend/Dockerfile`
- `docker-compose.yml`
- `nginx.conf`
- Expanded `deploy.yml` with all CI/CD jobs
- `/api/health` endpoint
- Socket.io Redis adapter

---

### Blockers and Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Docker build may fail due to missing environment variables at build time | High | Use build args for non-secret config; inject secrets at runtime via environment |
| CI/CD pipeline may time out on E2E tests | Medium | Set appropriate timeout limits per job; parallelize E2E specs |
| Worker process crash does not restart automatically without PM2 or systemd | High | Configure PM2 or Docker restart policy (`restart: unless-stopped`) for worker container |
| Socket.io Redis adapter requires `@socket.io/redis-adapter` package — may not be installed | Low | Add to `package.json` before starting B9.2 |

---

### Validation Criteria (Sprint Gate — Production Launch Gate)

- All 8 release gates pass:
  1. All phase1–12 tests pass
  2. E2E suite passes against staging
  3. k6 load smoke test passes
  4. Security tests (phase6) pass
  5. Crisis keyword detection tests pass
  6. DPDP compliance tests (phase11) pass
  7. Feature flags active for forum and WhatsApp notifications
  8. `/api/health` returns correct status
- Post-deployment checklist complete
- Rollback procedure tested and documented
- On-call rotation established with alert channels configured

---

### Production Launch Gate (End of Sprint 9)

At the end of Sprint 9, the platform is ready for public launch:
- Full CI/CD pipeline
- Docker deployment
- Worker separation
- All release gates passing
- Production smoke test passing

---

### Team Split

| Role | Tasks |
|---|---|
| Infra/DevOps (1 dev) | W9.1 through W9.12 |
| Backend (part-time) | B9.1, B9.2 |
| QA | T9.1 through T9.6 |

---

## CHUNK 10 — Sprint 10: Admin Console Frontend (Week 10)

### Classification: Post-MVP (Beta)

The admin console backend is complete from Sprint 4.
This sprint builds the frontend. Can launch with basic admin access before this sprint is complete.

---

### Goals
- Build the complete admin console frontend with role-based access
- All 10 admin sections functional
- Real-time SSE alerts for admin notifications

---

### Modules Covered
- `frontend/app/admin/page.tsx` and all admin sub-pages
- New components: `AdminAuthGuard`, `AdminLayout`, `AdminSidebar`, `RoleGuard`
- All admin section components

---

### Frontend Tasks

| # | Task | File |
|---|---|---|
| F10.1 | Create `AdminAuthGuard` — redirects non-admin users to `/login` | new component |
| F10.2 | Create `AdminLayout` — `AdminSidebar` + `AdminTopbar`, no BottomNav | new component |
| F10.3 | Create `AdminSidebar` — 10 sections, active state, role-based visibility | new component |
| F10.4 | Create `RoleGuard` — hides sections and actions based on admin role | new component |
| F10.5 | Build Overview section — 16 platform metrics, real-time SSE updates via `AdminNotificationTray` | app/admin/page.tsx |
| F10.6 | Build Doctor Verification section — queue list, application detail view, Layer 1/2/3 action buttons, verification history timeline, bulk-assign | new admin page |
| F10.7 | Build User Management section — search, profile view, suspend/unsuspend/verify/reset actions | new admin page |
| F10.8 | Build Bookings Operations section — list, filter by status/date/doctor, refund trigger | new admin page |
| F10.9 | Build Moderation section — forum queue, severity tiers, approve/reject/escalate actions | new admin page |
| F10.10 | Build System Health section — health endpoint status, worker heartbeat, Redis status, queue depths | new admin page |
| F10.11 | Build Audit Log viewer — filterable by admin, action type, date range; exportable | new admin page |
| F10.12 | Create `AdminNotificationTray` — SSE client for real-time admin alerts (new doctor application, flagged content, DLQ alert) | new component |

---

### Backend Tasks

| # | Task | Notes |
|---|---|---|
| B10.1 | Add SSE endpoint for admin real-time alerts — `/api/admin/alerts/stream` | Required for F10.12 |
| B10.2 | Add system health endpoint — returns worker heartbeat status, Redis connectivity, queue depths | Required for F10.10 |

---

### Testing Tasks

| # | Task |
|---|---|
| T10.1 | E2E spec for admin console — login as each of the 6 roles, confirm correct sections are visible/hidden |
| T10.2 | Manual test: complete doctor verification workflow through admin console UI |
| T10.3 | Manual test: suspend a user, confirm user cannot log in, unsuspend, confirm login works |
| T10.4 | Manual test: approve and reject forum posts through moderation queue |

---

### Dependencies

- Sprint 4 must be complete (all admin backend endpoints required)
- Sprint 9 must be complete (production deployment required for SSE to work correctly)

---

### Deliverables

- Complete admin console frontend with all 10 sections
- `AdminAuthGuard`, `AdminLayout`, `AdminSidebar`, `RoleGuard`
- `AdminNotificationTray` with SSE
- SSE admin alerts endpoint

---

### Team Split

| Role | Tasks |
|---|---|
| Frontend (1–2 devs) | F10.1 through F10.12 |
| Backend (part-time) | B10.1, B10.2 |
| QA | T10.1 through T10.4 |

---

## CHUNK 11 — Sprint 11–12: Worker Queue Migration (Weeks 11–12)

### Classification: Post-MVP (Beta — First Month Post-Launch)

Migrates all background jobs from in-process crons to BullMQ queues.
Required before horizontal scaling. Not a launch blocker.

---

### Goals
- Introduce BullMQ with Redis as the queue backend
- Migrate all 25 background jobs from `cronJobs.js` to queue-based workers
- Add Bull Board monitoring UI
- Implement dead-letter queue visibility in admin console

---

### Modules Covered
- New: `backend/queues/` directory
- `backend/worker.js` (extended)
- `backend/utils/cronJobs.js` (deprecated)
- `backend/controllers/` (inline job calls moved to queue enqueue)

---

### Worker / Infra Tasks

| # | Task | Notes |
|---|---|---|
| W11.1 | Install BullMQ and create `backend/queues/index.js` — initialize all 10 queues (notifications, ai-processing, reminders, reports, subscriptions, moderation, backups, reconciliation, doctor-ops, data-retention) | |
| W11.2 | Create queue processor files for each queue — `processors/notifications.js`, `processors/aiProcessing.js`, etc. | |
| W11.3 | Migrate all 25 jobs from `cronJobs.js` to BullMQ repeatable jobs | See Part 9 of worker-queue-job-architecture.md for full job inventory |
| W11.4 | Move inline email/WhatsApp calls in controllers to queue enqueue calls | bookingController.js, sessionController.js, adminController.js |
| W11.5 | Move PDF generation from inline `exportController.js` to `reports` queue | exportController.js |
| W11.6 | Implement dead-letter queue visibility — failed jobs surfaced in admin console | |
| W11.7 | Add Bull Board UI at `/admin/queues` (admin-only, behind `requireAdminRole`) | |
| W11.8 | Add queue health metrics to system health endpoint | |
| W11.9 | Implement idempotency checks in all job processors (see worker-queue-job-architecture.md Part 3) | |
| W11.10 | Deprecate `cronJobs.js` — remove all cron definitions, keep file as empty stub with deprecation comment | |

---

### Testing Tasks

| # | Task |
|---|---|
| T11.1 | Verify no duplicate emails sent when 2 worker instances run simultaneously |
| T11.2 | Verify failed jobs appear in DLQ and are re-queueable from admin console |
| T11.3 | Verify booking confirmation email is sent within 30 seconds of payment confirmation |
| T11.4 | Verify weekly report batch completes for 200 users without Gemini rate limit errors |
| T11.5 | Verify PDF generation returns `202 Accepted` immediately and delivers via email when ready |

---

### Dependencies

- Sprint 9 must be complete (worker.js must exist and Redis must be provisioned)
- Sprint 10 admin console must be complete (DLQ visibility requires admin UI)

---

### Deliverables

- `backend/queues/` directory with all queue definitions and processors
- All 25 jobs migrated to BullMQ
- Bull Board monitoring UI
- DLQ visibility in admin console
- Deprecated `cronJobs.js`

---

### Team Split

| Role | Tasks |
|---|---|
| Backend (1–2 devs) | W11.1 through W11.10 |
| QA | T11.1 through T11.5 |

---

## CHUNK 12 — Sprint 12: Scale Hardening (Weeks 13–14)

### Classification: Post-MVP (Scale — Triggered at 1,000 MAU)

These are not needed at launch. Implement when usage data justifies the investment.

---

### Goals
- Enable horizontal scaling of API and worker processes
- Add file security hardening
- Implement payout model for doctors
- Add per-device session tracking

---

### Modules Covered
- `utils/socketHandler.js`
- `middleware/fileUpload.js`
- New: `models/Payout.js`
- `controllers/doctorController.js`

---

### Tasks

| # | Task | Trigger |
|---|---|---|
| S12.1 | Add `@socket.io/redis-adapter` to `socketHandler.js` — enables Socket.io across multiple API instances | Before adding 2nd API instance |
| S12.2 | Add magic-byte file validation using `file-type` library — rejects files where MIME type doesn't match content | Before scaling file uploads |
| S12.3 | Add ClamAV document malware scanning for doctor credential uploads | Before scaling doctor registrations |
| S12.4 | Implement payout model — `Payout` document, request/approval/completion workflow | When doctor count > 20 |
| S12.5 | Implement monthly Razorpay reconciliation cron — compare DB bookings vs Razorpay API | When monthly revenue > ₹1L |
| S12.6 | Implement per-device session tracking in Redis — `rt:{userId}:{deviceId}` keys, selective logout | When user base > 1,000 |
| S12.7 | Implement registration expiry monitoring cron — alert doctors 30 days before RCI/NMC registration expires | When doctor count > 50 |
| S12.8 | Upgrade MongoDB Atlas to M20 with read replica | When DB query latency > 100ms p95 |
| S12.9 | Scale to 2–3 Express instances behind load balancer | When CPU > 70% sustained |

---

### Dependencies

- Sprint 11 must be complete (BullMQ required for reconciliation cron)
- Usage metrics must justify each task (don't implement prematurely)

---

---

## CHUNK 13 — Dependency-Aware Sequencing

This is the strict build order. A sprint cannot start until its dependencies are complete.

```
Sprint 1 (Security Foundation)
  └── No dependencies — start immediately

Sprint 2 (Auth Trust Completion)
  └── Requires: Sprint 1 (Redis for lockout keys)

Sprint 3 (Doctor Trust Pipeline)
  └── Requires: Sprint 1 (Redis), Sprint 2 (admin 2FA, requireVerifiedDoctor)

Sprint 4 (Admin Console Backend)
  └── Requires: Sprint 3 (Doctor model extensions, AuditLog extensions)

Sprint 5 (Frontend Foundation + Auth Pages)
  └── Requires: Sprint 1, Sprint 2 (correct JWT behavior for AuthGuard)
  └── CAN START IN PARALLEL with Sprint 3 and Sprint 4 (design tokens have no backend dependency)

Sprint 6 (Core User Journey)
  └── Requires: Sprint 5 (design tokens, shared components)
  └── Requires: Sprint 1 (Redis for caching)
  └── Requires: Sprint 3 (verified doctor badge)

Sprint 7 (Booking + Secondary Pages)
  └── Requires: Sprint 6 (Doctor Listing and Profile)
  └── Requires: Sprint 2 (Razorpay HMAC)
  └── Requires: Sprint 5 (Stepper component)

Sprint 8 (Testing Gap Closure)
  └── Requires: Sprints 1–7 (tests validate the implementation)

Sprint 9 (Deployment + Production Hardening)
  └── Requires: Sprint 8 (all tests must pass)

Sprint 10 (Admin Console Frontend)
  └── Requires: Sprint 4 (admin backend endpoints)
  └── Requires: Sprint 9 (production deployment for SSE)

Sprint 11–12 (Worker Queue Migration)
  └── Requires: Sprint 9 (worker.js, Redis)
  └── Requires: Sprint 10 (DLQ visibility in admin console)

Sprint 12 (Scale Hardening)
  └── Requires: Sprint 11 (BullMQ)
  └── Triggered by usage metrics, not calendar
```

### Parallel Work Streams

These tracks can run simultaneously without blocking each other:

| Track A (Backend) | Track B (Frontend) | Track C (Testing) |
|---|---|---|
| Sprint 1: Auth hardening | Sprint 5: Design tokens + shared components | Unit test setup |
| Sprint 2: Auth trust completion | Sprint 5: Auth page redesigns | Integration test writing |
| Sprint 3: Doctor trust pipeline | Sprint 6: Core user journey | E2E test writing |
| Sprint 4: Admin console backend | Sprint 7: Booking + secondary pages | k6 scenario additions |

Track B (Frontend) can start Sprint 5 design token work in parallel with Track A Sprint 3/4, as long as Sprint 1 and Sprint 2 are complete before any auth-dependent frontend work begins.

---

## CHUNK 14 — MVP vs Post-MVP Split

### MVP Sprints (Required for Public Launch)

| Sprint | Why It's MVP |
|---|---|
| S1 — Security Foundation | Critical security gaps — platform cannot accept real users without this |
| S2 — Auth Trust Completion | Doctor lockout, admin 2FA, payment HMAC — all required before any real transactions |
| S3 — Doctor Trust Pipeline | No supply side without doctor verification — platform has no doctors without this |
| S4 — Admin Console Backend | Admin endpoints required for doctor verification workflow and user management |
| S5 — Frontend Foundation + Auth Pages | Users cannot log in or onboard without this |
| S6 — Core User Journey | Primary product loop — dashboard, chat, doctor listing |
| S7 — Booking + Secondary Pages | Revenue-generating flow — booking and payment |
| S8 — Testing Gap Closure | All release gates must pass before launch |
| S9 — Deployment + Production Hardening | Platform cannot go live without Docker, CI/CD, and worker separation |

### Post-MVP Sprints (Beta and Scale)

| Sprint | Why It's Post-MVP | When to Start |
|---|---|---|
| S10 — Admin Console Frontend | Can launch with API-only admin access; UI is a quality-of-life improvement | Immediately after S9 (Beta) |
| S11–12 — Worker Queue Migration | Crons in worker.js are sufficient for launch; BullMQ adds reliability and visibility | First month post-launch |
| S12 — Scale Hardening | Not needed until 1,000 MAU | When usage metrics trigger it |

---

## CHUNK 15 — Risk and Blocker Summary Per Sprint

| Sprint | Top Blocker | Mitigation |
|---|---|---|
| S1 | Redis not provisioned | Provision on Day 1 before any coding |
| S2 | Razorpay webhook using wrong body parser | Audit `server.js` route order on Day 1 of S2 |
| S3 | Cloudinary plan doesn't support private assets | Verify plan before starting document upload work |
| S4 | Admin stats aggregation queries are slow | Add MongoDB indexes before implementing; use Redis cache |
| S5 | Design token decisions not agreed | Agree on token values before F5.1 starts |
| S6 | SSE streaming + crisis detection must work together | Verify crisis detection fires before stream starts |
| S7 | Razorpay test keys not in staging `.env` | Verify on Day 1 of S7 |
| S8 | Unknown test failure count before sprint starts | Run full test suite on Day 1 of S8 to size the work |
| S9 | Worker process doesn't restart on crash | Configure Docker restart policy before deploying |
| S10 | SSE admin alerts require correct CORS and proxy config | Test SSE through Nginx before building frontend |
| S11 | Duplicate job execution during migration | Keep old crons running until new queue jobs are verified |
| S12 | Premature scaling wastes engineering time | Only implement when usage metrics justify it |

---

## CHUNK 16 — Recommended Team Work Split

For a small team of 4–6 engineers:

### Frontend Developer (1–2)
- Sprints 5, 6, 7, 10
- Design system tokens, shared components, all 15 page redesigns
- Admin console frontend
- E2E test writing (Playwright)

### Backend Developer (1–2)
- Sprints 1, 2, 3, 4
- Auth hardening, doctor trust pipeline, admin endpoints
- Dashboard consolidated endpoint, SSE chat, booking flow backend
- Unit and integration test writing

### AI Engineer (part-time or shared with backend)
- Sprint 6: SSE streaming implementation, AI match endpoint
- Sprint 11: AI queue processor (Gemini rate limiting, fallback logic)
- Forum AI screening optimization

### Infra / DevOps (1)
- Sprint 1: Redis provisioning
- Sprint 9: Docker, CI/CD pipeline, Nginx, worker separation
- Sprint 11: BullMQ setup, Bull Board
- Sprint 12: Horizontal scaling, load balancer

### QA / Testing (1 or shared)
- Sprint 8: All test gap closure
- Regression testing after each sprint
- UAT execution (8 manual scenarios before launch)
- k6 load test execution

---

## CHUNK 17 — Immediate Next Implementation Targets

These are the exact tasks to start right now, in priority order:

1. Provision Redis — everything in Sprint 1 is blocked until Redis exists. This is a 30-minute infrastructure task that unblocks 8 engineering tasks.

2. Create `utils/redisClient.js` — one file, unblocks all Redis-dependent work in Sprint 1.

3. Reduce JWT access token to 15 minutes — single constant change in `generateToken()`. Highest-severity security fix. Can be done in 10 minutes.

4. Move OTP storage to Redis — replace in-process Map in `authController.js`. Fixes production OTP reliability.

5. Store and validate refresh token hashes in Redis — fixes the logout-doesn't-invalidate gap.

6. Gate `devOTP` behind `NODE_ENV !== 'production'` — one conditional. Prevents OTP exposure in production.

7. Audit `server.js` for Razorpay webhook route order — confirm `express.raw()` is applied before `express.json()`. If broken, fix immediately. This is a 15-minute audit.

8. Run the existing test suite against staging — identify which phase tests are currently failing. This gap analysis sizes all testing work in Sprint 8.

9. Start design token work in parallel — a frontend developer can begin `globals.css` token definitions and shared component scaffolding while backend Sprint 1 work is in progress.

10. Agree on Cloudinary plan for private assets — verify before Sprint 3 starts. If the plan doesn't support `access_mode: authenticated`, upgrade or find an alternative before doctor document upload work begins.

---

*End of Sprint Implementation Plan*
*Version: 1.0 — April 2026*
*Source documents: MASTER-EXECUTION-ROADMAP.md, technical-execution-plan.md, frontend-route-page-component-map.md, worker-queue-job-architecture.md, all .kiro/specs blueprints*
