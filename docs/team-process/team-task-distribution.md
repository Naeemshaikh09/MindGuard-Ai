# MindGuard AI — Team Task Distribution
**5-Member Team | 16-Week Sprint Plan**

---

## Team Overview

| Member | Role | GitHub Handle |
|---|---|---|
| **Member 1** | Frontend Web Lead | @frontend-lead |
| **Member 2** | Mobile App Lead | @mobile-lead |
| **Member 3** | Backend Node.js Lead | @backend-lead |
| **Member 4** | Java Payment + DevOps/Security Lead | @devops-lead |
| **Member 5 (You)** | Founder & Lead Full-Stack Architect | @founder |

---

## Member 1 — Frontend Web Lead

**Stack:** Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, Radix UI, Recharts, Socket.io client

### Week 1–2 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-011 | Build `@mindguard/design-tokens` package (colors, spacing, typography, Tailwind preset) | P0 |
| MG-026 | Migrate `frontend/` → `apps/web/`, wire up shared packages | P0 |
| MG-026 | Rebuild login, signup, forgot-password pages using `@mindguard/api-client` + `@mindguard/validation-schemas` | P0 |
| MG-027 | Build 4-step onboarding flow (Welcome → Goals → Challenges → Preferences) | P0 |

### Week 3–5 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-045 | Rebuild dashboard page (wellness score, mood summary, quick actions, AI insights) | P0 |
| MG-046 | Rebuild AI chat page with SSE streaming + Crisis Support Panel | P0 |
| MG-047 | Rebuild mood log page + journal page (Tiptap editor) | P0 |
| MG-048 | Rebuild assessment pages (PHQ-9, GAD-7 stepper + results) | P0 |

### Week 6–8 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-070 | Rebuild doctor listing + search + filter page | P0 |
| MG-071 | Rebuild doctor profile page | P0 |
| MG-072 | Build 5-step booking flow (slot → format → intake → payment → confirmation) | P0 |
| MG-073 | Integrate Razorpay checkout in booking flow | P0 |
| MG-072 | Build booking management pages (list, detail, messages, invoice, session room) | P0 |

### Week 9–10 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-085 | Rebuild admin portal main page (platform metrics dashboard) | P0 |
| MG-086 | Build doctor verification UI (queue, document viewer, approve/reject) | P0 |
| MG-087 | Build audit log viewer + crisis alert dashboard | P0 |

### Week 11–12 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-094 | Build notifications center page (real-time via Socket.io) | P0 |
| MG-095 | Build reports/progress page (mood charts, assessment history, session summaries) | P0 |
| MG-096 | Build DPDP privacy center (consent toggles, data export, account deletion) | P0 |

### Week 13–14 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-102 | Write Playwright E2E tests for 5 critical web flows | P1 |
| MG-107 | Performance optimization (lazy loading, skeleton states, bundle analysis) | P1 |

### Deliverables Checklist
- [ ] All pages mobile-first responsive (≥ 44px touch targets)
- [ ] Loading, error, empty states on every page
- [ ] shadcn/ui component system applied consistently
- [ ] Zero TypeScript errors
- [ ] Lighthouse score ≥ 90 on mobile

---

## Member 2 — Mobile App Lead

**Stack:** React Native 0.74+, Expo SDK 51, Expo Router, Zustand, `@mindguard/api-client`

### Week 1–2 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-015 | Scaffold `apps/mobile/` with Expo Router, Zustand, shared packages | P0 |
| MG-028 | Build mobile auth screens: login, signup, forgot-password | P0 |
| MG-028 | Build 4-step mobile onboarding flow | P0 |
| MG-029 | Implement biometric auth (Face ID / fingerprint via `expo-local-authentication`) | P0 |

### Week 3–5 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-049 | Build mobile dashboard screen (wellness score, mood summary, quick actions) | P0 |
| MG-050 | Build mobile AI chat screen with SSE streaming + Crisis Support Panel | P0 |
| MG-051 | Build mobile mood log screen (slider 1–5, note, tags, 7-day history) | P0 |

### Week 6–8 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-074 | Build mobile doctor browse + profile screens | P0 |
| MG-075 | Build mobile booking flow (slot selection, intake form, Razorpay payment) | P0 |

### Week 11–12 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-097 | Build mobile notifications screen | P0 |
| MG-098 | Implement push notification registration (Expo Notifications + FCM) | P0 |
| MG-098 | Implement deep linking for notification taps | P0 |

### Week 13–14 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-103 | Write mobile E2E tests (Detox or Maestro) for 5 critical flows | P1 |

### Week 15–16 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-114 | Configure EAS Build for Android APK | P0 |
| MG-114 | Submit Android APK to Google Play Store | P0 |

### Deliverables Checklist
- [ ] Android-first, iOS-compatible
- [ ] Bottom tab navigation (Home, Chat, Mood, Doctors, Profile)
- [ ] JWT stored in Expo SecureStore
- [ ] Auto token refresh on 401
- [ ] Push notifications working end-to-end
- [ ] Deep linking configured

---

## Member 3 — Backend Node.js Lead

**Stack:** Node.js 20, Express 5, TypeScript, MongoDB (Mongoose), Redis (ioredis), BullMQ, Socket.io, Gemini API

### Week 1–2 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-020 | Scaffold + build Auth Service (register, login, logout, refresh, introspect) | P0 |
| MG-021 | Implement JWT introspect endpoint with Redis caching (30s TTL) | P0 |
| MG-022 | Implement 2FA (TOTP) setup, verification, enforcement for doctors/admins | P0 |
| MG-023 | Implement password reset, Google OAuth, session management | P0 |

### Week 3–5 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-040 | Build Wellness Service (mood, journal AES-256-GCM, PHQ-9/GAD-7, care path, programs) | P0 |
| MG-041 | Implement DPDP data export endpoint | P0 |
| MG-042 | Build AI Service (Gemini chat, SSE streaming, context isolation) | P0 |
| MG-043 | Implement crisis detection pipeline (65+ keywords, 4 levels, event publish) | P0 |
| MG-044 | Implement session summaries, journal analysis, SOAP note generation | P0 |

### Week 6–8 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-060 | Build Doctor & Booking Service (search, profiles, availability, reviews, dashboard) | P0 |
| MG-061 | Implement Redis distributed slot locks (TTL 5min, 409 on conflict) | P0 |
| MG-062 | Implement AI smart doctor matching algorithm | P0 |

### Week 9–10 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-080 | Build Admin & Analytics Service (user mgmt, doctor verification, audit logs, analytics) | P0 |
| MG-081 | Implement 3-layer doctor verification workflow | P0 |
| MG-082 | Implement append-only audit log viewer (7-year retention) | P0 |
| MG-083 | Implement crisis alert dashboard + platform analytics | P0 |

### Week 11–12 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-090 | Build Notification Service (email, WhatsApp, push, Socket.io, Handlebars templates) | P0 |
| MG-091 | Implement all event consumers (BookingConfirmed, CrisisDetected, etc.) | P0 |
| MG-092 | Build Worker Service (BullMQ queues, 6 cron jobs, dead letter queue) | P0 |
| MG-093 | Implement weekly reports, session reminders, data cleanup cron jobs | P0 |

### Week 13–14 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-100 | Write Jest unit tests for all Node.js services | P0 |
| MG-101 | Write Supertest integration tests for all services | P0 |
| MG-107 | Add MongoDB indexes for all high-frequency query patterns | P0 |

### Deliverables Checklist
- [ ] All services implement minimum security middleware stack
- [ ] All endpoints validate input with Zod schemas
- [ ] All sensitive data encrypted (journals AES-256-GCM, doctor bank details)
- [ ] All services publish/consume domain events correctly
- [ ] Zero TypeScript errors
- [ ] Unit test coverage ≥ 80% for business logic

---

## Member 4 — Java Payment + DevOps/Security Lead

**Stack:** Java 21, Spring Boot 3.x, PostgreSQL, Flyway, Razorpay SDK, Docker, GitHub Actions, Railway

### Week 1 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-012 | Create `@mindguard/eslint-config` and `@mindguard/tsconfig` shared packages | P0 |
| MG-013 | Create `infra/docker-compose.yml` for full local stack (all 10 services + MongoDB + PostgreSQL + Redis) | P0 |
| MG-013 | Create `infra/docker-compose.test.yml` for CI integration tests | P0 |
| MG-014 | Create `.github/workflows/ci.yml` (lint, type-check, unit tests, Docker build, security scan) | P0 |
| MG-014 | Create `.github/workflows/deploy-staging.yml` and `deploy-production.yml` | P0 |

### Week 6–8 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-063 | Scaffold Spring Boot 3.x project (all 9 JPA entities, `application.yml`) | P0 |
| MG-063 | Create all 9 Flyway migrations (V1–V9) for PostgreSQL schema | P0 |
| MG-064 | Implement Razorpay order creation with idempotency (Redis TTL 24h) | P0 |
| MG-065 | Implement webhook processing (HMAC-SHA256 verification, idempotent event handling) | P0 |
| MG-066 | Implement subscription management + coupon validation | P0 |
| MG-067 | Implement refund processing with policy enforcement (100%/50%/0%) | P0 |
| MG-068 | Implement invoice PDF generation (iText/PDFBox) | P0 |
| MG-069 | Implement doctor payout ledger | P0 |

### Week 13–14 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-104 | Write JUnit 5 + MockMvc tests for all payment flows | P0 |
| MG-105 | Write k6 load tests (smoke, load, booking spike) | P0 |
| MG-106 | Run OWASP security checklist, fix vulnerabilities | P0 |
| MG-108 | Integrate Sentry across all services (Node.js + Java + Web + Mobile) | P0 |
| MG-109 | Create Dockerfiles for all Node.js services (multi-stage, alpine) | P0 |
| MG-109 | Create Dockerfile for Java Payment Service (maven builder → JRE runtime) | P0 |
| MG-109 | Configure Railway services + environment variables for all 10 services | P0 |
| MG-109 | Configure Vercel deployment for Web App | P0 |

### Week 15–16 Tasks
| Issue | Task | Priority |
|---|---|---|
| MG-112 | Set up monitoring dashboards (Railway metrics, Sentry, UptimeRobot) | P0 |

### Deliverables Checklist
- [ ] Payment Service uses Flyway — never `ddl-auto: create` in production
- [ ] Webhook HMAC verification on every Razorpay event
- [ ] Idempotency key enforced on all payment creation endpoints
- [ ] All Docker images build cleanly
- [ ] CI pipeline passes on every PR
- [ ] Staging auto-deploys on push to `develop`
- [ ] Production deploys on push to `main` with founder approval

---

## Member 5 (You) — Founder & Lead Full-Stack Architect

**Role:** Architecture Owner + API Gateway + Shared Types + Integration Owner + Final QA + GitHub Workflow

### Week 1 Tasks — Foundation (P0, Do These First)
| Issue | Task | Priority |
|---|---|---|
| MG-001 | Initialize Turborepo monorepo (turbo.json, root package.json, .nvmrc, .env.example) | P0 |
| MG-001 | Scaffold all `apps/`, `services/`, `packages/`, `infra/`, `docs/`, `.github/` directories | P0 |
| MG-002 | Write README.md + local setup guide (`docs/deployment/local-setup.md`) | P0 |
| MG-003 | Add GitHub PR template + issue templates (bug, feature, task) | P0 |
| MG-004 | Set up branch strategy + contribution guide (`docs/team-process/contribution-guide.md`) | P0 |
| MG-005 | Build `@mindguard/shared-types` (ApiResponse, ApiError, User, Role, all domain types, event envelopes) | P0 |
| MG-006 | Add role/permission types + ROLE_HIERARCHY + ROUTE_POLICIES to shared-types | P0 |
| MG-007 | Build `@mindguard/validation-schemas` (auth, wellness, doctor, payment Zod schemas) | P0 |
| MG-008 | Scaffold API Gateway base (Express 5, health route, service registry from env vars) | P0 |
| MG-009 | Implement gateway middleware: requestId, errorHandler, WAF, rate limiter, CORS, helmet | P0 |
| MG-010 | Write `docs/security/security-architecture.md` | P0 |

### Week 2 Tasks — Auth + Integration
| Issue | Task | Priority |
|---|---|---|
| MG-024 | Implement JWT validation middleware in API Gateway (calls Auth Service introspect, Redis cache 30s) | P0 |
| MG-025 | Implement RBAC policy enforcement middleware in API Gateway | P0 |
| MG-008 | Implement HTTP proxy with circuit breaker per downstream service (opossum) | P0 |
| MG-030 | Build `@mindguard/api-client` (Axios client, interceptors, typed API functions for all domains) | P0 |

### Week 3–5 Tasks — Wellness + AI Contracts
| Issue | Task | Priority |
|---|---|---|
| — | Review Auth Service architecture with Member 3, approve security design | P0 |
| — | Write `docs/ai/ai-safety-policy.md` + `docs/ai/crisis-detection-flow.md` | P0 |
| — | Finalize wellness/AI API contracts, ensure shared-types covers all response shapes | P0 |

### Week 4–5 Tasks — Booking + Payment Integration Design
| Issue | Task | Priority |
|---|---|---|
| — | Write `docs/architecture/booking-payment-flow.md` (sequence diagram, idempotency rules, slot hold strategy, webhook duplicate handling) | P0 |
| — | Review Doctor Booking Service slot lock implementation with Member 3 | P0 |
| — | Review Java Payment Service webhook + idempotency implementation with Member 4 | P0 |

### Week 6 Tasks — Admin + Compliance
| Issue | Task | Priority |
|---|---|---|
| — | Write `docs/security/audit-log-policy.md` + `docs/security/data-protection.md` | P0 |
| — | Define admin permissions matrix, review DPDP delete/export flow | P0 |
| — | Write `docs/team-process/definition-of-done.md` + `docs/team-process/release-checklist.md` | P0 |

### Week 13–14 Tasks — Security + Final QA
| Issue | Task | Priority |
|---|---|---|
| MG-106 | Run OWASP penetration testing checklist across all services | P0 |
| MG-106 | Implement CSRF protection (double-submit cookie) across all mutation endpoints | P0 |
| — | Final integration review: verify same API response format, error format, auth behavior across all services | P0 |
| — | Write `docs/testing/manual-qa-checklist.md` | P0 |

### Week 15–16 Tasks — Beta Launch
| Issue | Task | Priority |
|---|---|---|
| MG-110 | Run production smoke tests against all deployed services | P0 |
| MG-111 | Onboard 50 beta users | P0 |
| MG-113 | Onboard 5 verified doctors | P0 |
| MG-115 | Launch announcement | P0 |

### Deliverables Checklist
- [ ] Monorepo structure clean, all packages build
- [ ] API Gateway stable, all routes proxying correctly
- [ ] `@mindguard/shared-types` is single source of truth — no local type duplicates
- [ ] `@mindguard/validation-schemas` used on both frontend and backend
- [ ] All security docs written
- [ ] GitHub branch protection on `main` and `develop`
- [ ] CODEOWNERS file assigns founder to payment, gateway, packages, security, infra
- [ ] Final QA sign-off before every release

---

## Team Responsibility Matrix

| Area | Primary Owner | Reviewer |
|---|---|---|
| Product requirements | You (M5) | All |
| System architecture | You (M5) | M3 + M4 |
| Monorepo structure | You (M5) | All |
| API Gateway | You (M5) | M3 |
| `@mindguard/shared-types` | You (M5) | M1 + M2 + M3 |
| `@mindguard/api-client` | You (M5) | M1 + M2 |
| `@mindguard/validation-schemas` | You (M5) | M1 + M2 + M3 |
| `@mindguard/design-tokens` | M1 | You (M5) |
| Web App (`apps/web/`) | M1 | You (M5) |
| Mobile App (`apps/mobile/`) | M2 | You (M5) |
| Auth Service | M3 | You (M5) |
| Wellness Service | M3 | You (M5) |
| AI Service | M3 | You (M5) |
| Doctor & Booking Service | M3 | You (M5) |
| Notification Service | M3 | You (M5) |
| Worker Service | M3 | You (M5) |
| Media Service | M3 | You (M5) |
| Admin Service | M3 | You (M5) |
| Payment Service (Java) | M4 | You (M5) |
| Docker / docker-compose | M4 | You (M5) |
| CI/CD Pipelines | M4 | You (M5) |
| MongoDB Atlas setup | M3 | You (M5) |
| PostgreSQL (payment DB) | M4 | You (M5) |
| Redis (Upstash) | M4 | You (M5) |
| Security policy | You (M5) + M4 | M3 |
| OpenAPI docs | M3 + M4 | You (M5) |
| Final QA | You (M5) | All |

---

## PR Review Requirements

| Change Type | Required Reviewers |
|---|---|
| Feature PR → `develop` | 1 reviewer (any team member) |
| PR → `main` | 1 reviewer + CI pass |
| Payment service changes | **Founder approval required** |
| Security middleware changes | **Founder approval required** |
| `packages/` changes | **Founder approval required** |
| `infra/` changes | M4 + Founder |
| Database schema changes | Service owner + Founder |
| New external dependency | Service owner + Founder |

---

## Branch Naming Convention

```
feature/MG-{issue-number}-{short-description}   → new features
fix/MG-{issue-number}-{short-description}        → bug fixes
hotfix/MG-{issue-number}-{short-description}     → urgent production fixes
release/v{version}                               → release candidates
```

**Examples:**
```
feature/MG-020-auth-service-jwt
feature/MG-063-java-payment-scaffold
fix/MG-205-booking-slot-race
hotfix/MG-301-payment-webhook-signature
```

---

## Weekly Sync Schedule

| Day | Activity |
|---|---|
| Monday | 30-min team sync call (blockers, priorities, dependencies) |
| Daily | Async standup in Slack (what I did / doing / blocked on) |
| Wednesday | Integration check (API contracts, cross-service issues) |
| Friday | Demo + review (show what was built this week) |
| Sunday | Founder QA + next week priorities |

---

## GitHub Labels

```
frontend        → M1 tasks
mobile          → M2 tasks
backend         → M3 tasks
payment         → M4 tasks
architecture    → M5 tasks
security        → security-related
bug             → bug fixes
high-priority   → P0 tasks
blocked         → waiting on dependency
needs-review    → PR ready for review
documentation   → docs tasks
```

---

## Definition of Done

A task is complete only when ALL of the following are true:

- [ ] Code written and working locally
- [ ] Input validation added (Zod/Bean Validation)
- [ ] Auth/permission checks in place
- [ ] Loading, error, empty states handled (frontend)
- [ ] Unit tests added/updated
- [ ] No TypeScript errors
- [ ] No secrets committed
- [ ] PR opened with description + issue reference
- [ ] CI pipeline passes
- [ ] Reviewed by at least 1 team member
- [ ] Staging tested (for backend changes)
- [ ] Docs updated (if API contract changed)
