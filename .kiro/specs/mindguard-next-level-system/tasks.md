# Implementation Plan: MindGuard Next-Level System

## Overview

This plan converts the MindGuard AI monolith into a fully distributed Turborepo microservices system. Tasks are organized by the 16-week sprint roadmap from the design document, covering 10 microservices, 2 apps (web + mobile), 6 shared packages, and a Java 21 Spring Boot payment service. Each task maps to a GitHub issue (`MG-XXX`) and references the relevant requirements.

The design document does not include a Correctness Properties section, so property-based tests are not applicable. All testing tasks use unit tests and integration tests.

---

## Tasks

### Week 1: Foundation — Monorepo, Shared Packages, Gateway Base, CI

- [ ] 1. Initialize Turborepo monorepo structure
  - [ ] 1.1 Create root `turbo.json` with build, test, lint, and type-check pipeline tasks and correct dependency ordering
    - Define `dependsOn: ["^build"]` for build tasks so packages build before consumers
    - Pin Node.js to 20.x via `.nvmrc` at repository root
    - Create root `package.json` with npm workspaces referencing `apps/*`, `services/*`, `packages/*`
    - Create root `.env.example` documenting all required environment variables
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.6, 1.7 — Issue: MG-001_

  - [ ] 1.2 Scaffold all `apps/`, `services/`, and `packages/` directory structures
    - Create `apps/web/`, `apps/mobile/`, `apps/admin-web/` with stub `package.json` files
    - Create all 10 service directories under `services/` with stub `package.json` and `src/index.ts`
    - Create all 6 package directories under `packages/` with stub `package.json` and `src/index.ts`
    - Create `infra/`, `docs/`, `.github/` directory structures
    - _Requirements: 1.2, 1.3 — Issue: MG-001_

  - [ ]* 1.3 Write unit tests verifying turbo pipeline dependency graph resolves packages before apps
    - Test that `turbo build` task graph places `packages/*` in earlier waves than `apps/*` and `services/*`
    - _Requirements: 1.4, 1.5_

- [ ] 2. Build `@mindguard/shared-types` package
  - [ ] 2.1 Implement core API response and error types in `packages/shared-types/src/api.ts`
    - Export `ApiResponse<T>`, `ApiError`, `ResponseMeta`, `PaginationMeta`, `ErrorCode` enum
    - Export all 12 standard error codes: `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `PAYMENT_REQUIRED`, `SERVICE_UNAVAILABLE`, `INTERNAL_ERROR`, `SLOT_UNAVAILABLE`, `INVALID_COUPON`, `WEBHOOK_INVALID`
    - _Requirements: 2.1, 16.2, 16.3, 16.4 — Issue: MG-005_

  - [ ] 2.2 Implement auth and identity types in `packages/shared-types/src/auth.ts`
    - Export `User`, `Role` enum (`user|doctor|admin|super_admin`), `SubscriptionPlan` enum (`free|plus|care`), `JWTPayload`, `Session`, `Language` enum
    - Export `ROLE_HIERARCHY` map and `ROUTE_POLICIES` array for RBAC enforcement
    - _Requirements: 2.1, 2.2, 8.2 — Issue: MG-006_

  - [ ] 2.3 Implement domain types in `packages/shared-types/src/wellness.ts`, `doctor.ts`, `payment.ts`, `notification.ts`
    - `wellness.ts`: `MoodLog`, `JournalEntry`, `Assessment`, `CareRecommendation`, `RecoveryProgram`
    - `doctor.ts`: `Doctor`, `Booking`, `DoctorReview`, `AvailabilitySlot`, `IntakeForm`, `DirectMessage`
    - `payment.ts`: `PaymentOrder`, `Payment`, `Subscription`, `Invoice`, `Refund`, `DoctorPayout`, `Coupon`
    - `notification.ts`: `Notification`, `NotificationPreference`, `DeliveryLog`
    - _Requirements: 2.1, 2.2 — Issue: MG-005_

  - [ ] 2.4 Implement domain event types in `packages/shared-types/src/events.ts`
    - Export `DomainEvent<T>` envelope interface with `eventId`, `eventType`, `version`, `source`, `timestamp`, `correlationId`, `payload`
    - Export typed payload interfaces for all 17 core events: `UserRegistered`, `UserDeleted`, `DoctorRegistered`, `DoctorVerified`, `BookingCreated`, `BookingConfirmed`, `BookingCancelled`, `PaymentCaptured`, `PaymentFailed`, `RefundInitiated`, `SubscriptionUpgraded`, `SubscriptionExpired`, `CrisisDetected`, `SessionReminderDue`, `WeeklyReportReady`, `MoodLogged`, `AssessmentCompleted`
    - _Requirements: 2.1, 15.4, 15.5 — Issue: MG-005_

- [ ] 3. Build `@mindguard/eslint-config` and `@mindguard/tsconfig` packages
  - [ ] 3.1 Create `packages/eslint-config/` with shared ESLint configs for Next.js, React Native, and Node.js environments
    - Export `index.js` (base), `next.js`, `react-native.js`, `node.js` configs
    - _Requirements: 2.8 — Issue: MG-012_

  - [ ] 3.2 Create `packages/tsconfig/` with shared TypeScript configs in strict mode
    - Export `base.json`, `nextjs.json`, `react-native.json`, `node.json`
    - All configs must enable `strict: true`
    - _Requirements: 2.9 — Issue: MG-012_

- [ ] 4. Build `@mindguard/design-tokens` package
  - [ ] 4.1 Implement brand colors, spacing, typography, and shadows in `packages/design-tokens/src/`
    - `colors.ts`: primary `#6C63FF`, secondary `#8B5CF6`, full palette with semantic names
    - `spacing.ts`: 4px base scale (4, 8, 12, 16, 20, 24, 32, 40, 48, 64)
    - `typography.ts`: Inter, Noto Sans Devanagari, Sora font definitions with size/weight scales
    - `shadows.ts`: shadow definitions for cards, modals, buttons
    - _Requirements: 2.6 — Issue: MG-011_

  - [ ] 4.2 Create `packages/design-tokens/tailwind.config.ts` Tailwind CSS preset
    - Apply all design tokens as Tailwind theme extensions (colors, spacing, fontFamily, boxShadow)
    - _Requirements: 2.7 — Issue: MG-011_

- [ ] 5. Build `@mindguard/validation-schemas` package
  - [ ] 5.1 Implement auth Zod schemas in `packages/validation-schemas/src/auth.ts`
    - `loginSchema`: email or phone + password, refine to require at least one identifier
    - `signupSchema`: displayName, email/phone, password with uppercase + number requirements
    - `otpSchema`: identifier + 6-digit numeric OTP
    - `resetPasswordSchema`, `twoFactorSchema`
    - _Requirements: 2.5 — Issue: MG-007_

  - [ ] 5.2 Implement wellness, doctor, and payment Zod schemas
    - `wellness.ts`: `moodSchema` (mood 1–5, optional note/tags), `journalSchema`, `assessmentSchema` (PHQ-9: 9 answers 0–3, GAD-7: 7 answers 0–3)
    - `doctor.ts`: `doctorProfileSchema`, `bookingSchema`, `reviewSchema`, `availabilitySchema`
    - `payment.ts`: `orderSchema` (with idempotency key), `webhookSchema`, `couponSchema`, `refundSchema`
    - _Requirements: 2.5 — Issue: MG-007_

- [ ] 6. Build API Gateway base service
  - [ ] 6.1 Scaffold `services/api-gateway/src/index.ts` with Express 5 + TypeScript
    - Set up Express app with `helmet()`, `cors()`, `express.json({ limit: '2mb' })`, `morgan` logger
    - Implement `GET /health` endpoint returning `{ status: 'ok', service: 'api-gateway', timestamp }`
    - Load service registry from `src/config/serviceRegistry.ts` using environment variables
    - _Requirements: 3.1, 3.14 — Issue: MG-008_

  - [ ] 6.2 Implement core gateway middleware: requestId, errorHandler, security headers
    - `src/middleware/requestId.ts`: inject `X-Request-ID` (nanoid) into every request, attach to `req.requestId`
    - `src/middleware/errorHandler.ts`: catch all errors, normalize to `ApiError` envelope with `meta.requestId`
    - `src/middleware/responseNormalizer.ts`: ensure all responses follow `{ success, data, meta }` envelope
    - _Requirements: 3.9, 3.11 — Issue: MG-009_

  - [ ] 6.3 Implement WAF middleware in `services/api-gateway/src/middleware/waf.ts`
    - Detect SQL injection patterns (UNION SELECT, DROP TABLE, etc.)
    - Detect XSS payloads (`<script>`, `javascript:`, `onerror=`)
    - Detect path traversal sequences (`../`, `..%2F`)
    - Detect known scanner signatures (sqlmap, nikto, nmap user agents)
    - Return HTTP 400 with `VALIDATION_ERROR` code on detection
    - _Requirements: 3.3, 17.2 — Issue: MG-009_

  - [ ] 6.4 Implement Redis-backed rate limiter middleware
    - Global auth rate limit: 10 req/15min per IP on `POST /api/v1/auth/*`
    - Per-endpoint limits per route policy table (Section 4.2 of design)
    - Return HTTP 429 with `RATE_LIMITED` error code when exceeded
    - Use Redis key pattern `rl:{endpoint}:{ip}` with TTL matching window
    - _Requirements: 3.4, 17.3 — Issue: MG-009_

- [ ] 7. Set up local development infrastructure
  - [ ] 7.1 Create `infra/docker-compose.yml` for full local stack
    - Define services for all 10 microservices, MongoDB (port 27017), PostgreSQL (port 5432), Redis (port 6379)
    - Configure `depends_on` chains so gateway starts after all services
    - Mount named volumes for `mongo-data` and `pg-data`
    - _Requirements: 1.8, 20.6 — Issue: MG-013_

  - [ ] 7.2 Create `infra/docker-compose.test.yml` for CI integration test environment
    - Mirror `docker-compose.yml` but use in-memory/ephemeral volumes
    - Add health check conditions so tests wait for services to be ready
    - _Requirements: 19.4 — Issue: MG-013_

- [ ] 8. Set up GitHub Actions CI pipeline
  - [ ] 8.1 Create `.github/workflows/ci.yml` running on every PR
    - Job: `packages` — build and type-check all shared packages
    - Job: `services` (matrix) — tsc, ESLint, Jest unit tests, Docker build for each Node.js service
    - Job: `payment-java` — `mvn verify` + Docker build
    - Job: `web` — tsc, ESLint, Next.js build
    - Job: `mobile` — tsc, ESLint, Expo export check
    - Job: `security` — npm audit (high severity), Trivy container scan
    - _Requirements: 19.1, 19.2, 19.3 — Issue: MG-014_

  - [ ] 8.2 Create `.github/workflows/deploy-staging.yml` and `deploy-production.yml`
    - Staging: trigger on push to `develop`, build + push Docker images tagged `develop-{sha}`, deploy to Railway
    - Production: trigger on push to `main`, build + push images tagged `v{version}-{sha}`, deploy, create GitHub Release
    - Both workflows notify Slack on completion
    - _Requirements: 19.5, 19.6, 19.7, 19.8 — Issue: MG-014_

  - [ ] 8.3 Create `.github/CODEOWNERS`, PR template, and issue templates
    - CODEOWNERS: assign founder to `services/payment-service-java/`, `services/api-gateway/`, `packages/`, `docs/security/`, `infra/`
    - PR template with summary, type of change, testing checklist, security checklist
    - Issue templates: bug report, feature request, task (with MG-XXX numbering)
    - _Requirements: 19.9, 19.10, 21.10 — Issue: MG-003, MG-004_

- [ ] 9. Checkpoint — Week 1 complete
  - Ensure all packages build, CI pipeline passes, Docker Compose starts all services locally. Ask the user if questions arise.


### Weeks 2–3: Auth + Core UI — Auth Service, JWT, 2FA, Web/Mobile Auth Flows

- [ ] 10. Migrate and build Auth Service (`services/auth-service/`)
  - [ ] 10.1 Scaffold Auth Service with Express 5 + TypeScript + MongoDB connection
    - Set up `src/index.ts` with minimum security middleware stack: `helmet`, `cors`, `mongoSanitize`, `validateInternalSecret`, `requestTracer`, `errorHandler`
    - Connect to `auth-db` MongoDB using `MONGODB_URI` env var
    - Connect to Redis (Upstash) for OTP and token storage
    - Expose `GET /health` endpoint
    - _Requirements: 4.1, 17.5, 23.2 — Issue: MG-020_

  - [ ] 10.2 Implement User and Session MongoDB models
    - `models/User.ts`: all fields from design Section 5.2 (`auth-db` schema), bcrypt password hashing pre-save hook
    - `models/Session.ts`: userId, deviceId, refreshTokenHash, ipAddress, userAgent, expiresAt, revokedAt
    - `models/Device.ts`: userId, fingerprint, name, platform, lastSeenAt, isTrusted
    - `models/OTP.ts`: identifier, code, type, expiresAt — with TTL index on `expiresAt`
    - _Requirements: 4.1, 22.2 — Issue: MG-020_

  - [ ] 10.3 Implement user registration and login endpoints
    - `POST /auth/register`: validate with `signupSchema`, hash password (bcrypt 12 rounds), create user, issue JWT pair, set HttpOnly cookies
    - `POST /auth/login`: verify password, check tokenVersion, store refreshTokenHash in Redis (TTL 30d), set HttpOnly + Secure + SameSite=Strict cookies
    - `POST /auth/logout`: delete refreshTokenHash from Redis, clear cookies
    - `POST /auth/refresh`: verify refreshTokenHash in Redis, rotate token pair (delete old, issue new, store new hash)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 17.6 — Issue: MG-020_

  - [ ] 10.4 Implement JWT introspect endpoint for API Gateway
    - `POST /auth/introspect`: validate JWT signature, check tokenVersion, return `{ userId, role, tokenVersion }` within 100ms
    - Cache introspect result in Redis with key `jwt:cache:{tokenHash}` and 30-second TTL
    - Validate `X-Internal-Secret` header — reject without it (HTTP 401)
    - _Requirements: 4.5, 4.13, 23.5 — Issue: MG-021_

  - [ ] 10.5 Implement 2FA (TOTP) setup, verification, and enforcement
    - `POST /auth/2fa/setup`: generate TOTP secret, return QR code URI (otpauth://)
    - `POST /auth/2fa/verify`: verify TOTP code, activate 2FA on account
    - `POST /auth/2fa/disable`: require current TOTP code to disable
    - Middleware `require2FA.ts`: return HTTP 403 if doctor role and 2FA not enabled after 7 days of registration
    - Block admin API access until 2FA is configured
    - _Requirements: 4.6, 4.7, 4.8, 8.4 — Issue: MG-022_

  - [ ] 10.6 Implement password reset, Google OAuth, and session management
    - `POST /auth/forgot-password`: generate reset token (10-min TTL in Redis), publish event to trigger Notification Service email
    - `POST /auth/reset-password`: validate token from Redis, update password, delete token (single-use)
    - `POST /auth/google`: Google OAuth flow — create or retrieve user linked to Google identity, issue JWT tokens
    - `GET /auth/sessions`, `DELETE /auth/sessions/:id`, `DELETE /auth/sessions`: list and revoke sessions
    - `GET /auth/me`, `PATCH /auth/me`: current user profile read/update
    - `DELETE /auth/me`: schedule account for hard deletion after 30-day grace period, publish `UserDeleted` event
    - _Requirements: 4.9, 4.10, 4.11, 4.12, 4.14, 18.2, 18.4 — Issue: MG-020, MG-023_

  - [ ]* 10.7 Write unit tests for Auth Service business logic
    - Test password hashing and verification
    - Test JWT issuance and introspection
    - Test 2FA enforcement logic (7-day grace period)
    - Test OTP single-use enforcement (deleted after verification)
    - Test token rotation (old hash deleted, new hash stored)
    - _Requirements: 4.1–4.14_

- [ ] 11. Complete API Gateway JWT validation and RBAC middleware
  - [ ] 11.1 Implement JWT validation middleware in `services/api-gateway/src/middleware/jwtValidation.ts`
    - Call Auth Service `POST /auth/introspect` with `X-Internal-Secret` header
    - Cache result in Redis for 30 seconds (`jwt:cache:{tokenHash}`)
    - Return HTTP 401 with `UNAUTHORIZED` if JWT absent or invalid
    - Inject `X-User-Id` and `X-User-Role` headers into proxied request
    - _Requirements: 3.5, 3.6, 3.8 — Issue: MG-024_

  - [ ] 11.2 Implement RBAC policy enforcement middleware
    - Load `ROUTE_POLICIES` from `@mindguard/shared-types`
    - Compare `X-User-Role` against `minRole` for matched route pattern
    - Return HTTP 403 with `FORBIDDEN` if role is below minimum required
    - Allow public routes (auth/login, auth/register, GET /doctors, payments/webhook) without JWT
    - _Requirements: 3.7, 8.2 — Issue: MG-025_

  - [ ] 11.3 Implement HTTP proxy with circuit breaker per downstream service
    - Use `http-proxy-middleware` to proxy requests to target service based on URL prefix
    - Wrap each proxy in `opossum` circuit breaker: 50% error threshold, 5 request minimum, 30s reset timeout
    - Return HTTP 503 with `SERVICE_UNAVAILABLE` when circuit is open
    - Route `POST /api/v1/payments/webhook` to Payment Service without JWT validation
    - _Requirements: 3.1, 3.10, 3.13 — Issue: MG-008_

  - [ ]* 11.4 Write unit tests for gateway middleware chain
    - Test WAF blocks SQL injection, XSS, path traversal patterns
    - Test rate limiter returns 429 after threshold exceeded
    - Test JWT validation caches introspect result in Redis
    - Test RBAC blocks insufficient role with 403
    - Test circuit breaker opens after 50% error rate
    - _Requirements: 3.2–3.13_

- [ ] 12. Build Web App auth pages (migrated to `apps/web/`)
  - [ ] 12.1 Migrate existing frontend to `apps/web/` and wire up shared packages
    - Update `apps/web/package.json` to depend on `@mindguard/api-client`, `@mindguard/shared-types`, `@mindguard/validation-schemas`, `@mindguard/design-tokens`
    - Apply `@mindguard/design-tokens` Tailwind preset in `apps/web/tailwind.config.ts`
    - Replace all local type definitions with imports from `@mindguard/shared-types`
    - _Requirements: 13.2, 13.3, 13.4 — Issue: MG-026_

  - [ ] 12.2 Rebuild auth pages using shared validation schemas and api-client
    - `app/login/page.tsx`: React Hook Form + `loginSchema`, call `authApi.login()` from `@mindguard/api-client`
    - `app/signup/page.tsx`: React Hook Form + `signupSchema`, call `authApi.register()`
    - `app/forgot-password/page.tsx`: email input, call `authApi.forgotPassword()`
    - `components/auth/AuthGuard.tsx`: redirect unauthenticated users to `/login`
    - _Requirements: 13.5, 13.6 — Issue: MG-026_

  - [ ] 12.3 Build 4-step onboarding flow
    - `app/onboarding/page.tsx`: stepper with steps: Welcome → Goals → Challenges → Preferences
    - Persist onboarding state in React state, submit on final step via `authApi.updateProfile()`
    - _Requirements: 13.7 — Issue: MG-027_

- [ ] 13. Build Mobile App auth screens (`apps/mobile/`)
  - [ ] 13.1 Scaffold React Native/Expo app with Expo Router and shared packages
    - Initialize `apps/mobile/` with Expo SDK 51, Expo Router, Zustand
    - Add dependencies: `@mindguard/api-client`, `@mindguard/shared-types`, `@mindguard/validation-schemas`, `@mindguard/design-tokens`
    - Set up `app/_layout.tsx` root layout with auth guard
    - Set up `store/authStore.ts` with Zustand for user, tokens, role
    - _Requirements: 14.1, 14.2, 14.3, 14.4 — Issue: MG-015, MG-028_

  - [ ] 13.2 Build mobile auth screens: login, signup, forgot-password
    - `app/(auth)/login.tsx`: form with `loginSchema` validation, store JWT in Expo SecureStore on success
    - `app/(auth)/signup.tsx`: form with `signupSchema` validation
    - `app/(auth)/forgot-password.tsx`: email/phone input
    - Auto-refresh access token when it expires (interceptor in `@mindguard/api-client`)
    - _Requirements: 14.5 — Issue: MG-028_

  - [ ] 13.3 Build 4-step mobile onboarding flow
    - `app/(auth)/onboarding/welcome.tsx`, `goals.tsx`, `challenges.tsx`, `preferences.tsx`
    - Expo Router stack navigation between steps
    - _Requirements: 14.1 — Issue: MG-028_

  - [ ] 13.4 Implement biometric authentication
    - `hooks/useBiometric.ts`: use `expo-local-authentication` for Face ID / fingerprint
    - Show biometric prompt on app resume after initial login
    - Fall back to PIN/password if biometric fails
    - _Requirements: 14.6 — Issue: MG-029_

- [ ] 14. Build `@mindguard/api-client` package
  - [ ] 14.1 Implement Axios client with request/response interceptors
    - `packages/api-client/src/client.ts`: create Axios instance with `withCredentials: true`, 30s timeout
    - Request interceptor: inject `X-Request-ID` header (nanoid)
    - Response interceptor: on 401, call `POST /auth/refresh`, retry original request once (`_retry` flag)
    - Error normalizer: convert Axios errors to `ApiError` shape from `@mindguard/shared-types`
    - _Requirements: 2.3 — Issue: MG-030_

  - [ ] 14.2 Implement typed API call functions for all domains
    - `auth.ts`: `login`, `register`, `logout`, `refresh`, `forgotPassword`, `resetPassword`, `getMe`, `updateMe`, `setup2FA`, `verify2FA`
    - `wellness.ts`: `logMood`, `getMoodHistory`, `createJournal`, `getJournals`, `getJournal`, `updateJournal`, `deleteJournal`, `submitAssessment`, `getAssessmentHistory`, `getCarePath`, `getPrograms`, `startProgram`, `updateProgress`, `exportData`
    - `ai.ts`: `createChatSession`, `getChatSessions`, `getChatSession`, `sendMessage`, `getSessionSummary`, `analyzeJournal`, `generateSoapNote`
    - `doctors.ts`: `searchDoctors`, `getSmartMatch`, `getDoctor`, `registerDoctor`, `getAvailabilitySlots`, `createBooking`, `getBookings`, `getBooking`, `cancelBooking`, `submitIntake`, `getMessages`, `sendMessage`, `submitReview`, `getDoctorDashboard`
    - `payments.ts`: `createOrder`, `verifyPayment`, `getSubscription`, `upgradeSubscription`, `validateCoupon`, `getInvoice`, `requestRefund`
    - _Requirements: 2.4 — Issue: MG-030_

- [ ] 15. Checkpoint — Weeks 2–3 complete
  - Auth Service live, JWT introspect working, web and mobile auth flows functional, 2FA enforced for doctors/admins. Ensure all tests pass, ask the user if questions arise.


### Weeks 4–5: Wellness Core — Wellness Service, AI Service, Dashboard, Chat, Mood, Assessment UIs

- [ ] 16. Build Wellness Service (`services/wellness-service/`)
  - [ ] 16.1 Scaffold Wellness Service with Express 5 + TypeScript + MongoDB
    - Set up `src/index.ts` with minimum security middleware stack
    - Connect to `wellness-db` MongoDB
    - Define all 6 MongoDB collections from design Section 5.2
    - _Requirements: 5.1, 22.3 — Issue: MG-040_

  - [ ] 16.2 Implement mood logging and history endpoints
    - `POST /wellness/mood`: validate with `moodSchema` (mood 1–5, optional note/tags), persist `MoodLog`, publish `MoodLogged` event to Event Bus
    - `GET /wellness/mood?range=7d|30d|90d`: return mood logs within range sorted by `createdAt` descending
    - _Requirements: 5.1, 5.2, 5.12 — Issue: MG-040_

  - [ ] 16.3 Implement journal entry CRUD with AES-256-GCM encryption
    - `POST /wellness/journal`: encrypt title and content with AES-256-GCM, store `titleEncrypted`, `contentEncrypted`, `iv` in MongoDB
    - `GET /wellness/journal`, `GET /wellness/journal/:id`: decrypt title and content before returning — never expose raw encrypted bytes or IV
    - `PATCH /wellness/journal/:id`, `DELETE /wellness/journal/:id`: ownership check — return HTTP 404 if userId mismatch (not 403, to prevent data leakage)
    - _Requirements: 5.3, 5.4, 5.11, 17.8 — Issue: MG-040_

  - [ ] 16.4 Implement PHQ-9 and GAD-7 assessment scoring and care path
    - `POST /wellness/assessment`: validate answers array, calculate total score, classify severity per design rules (PHQ-9: minimal 0–4, mild 5–9, moderate 10–14, moderately_severe 15–19, severe 20–27; GAD-7: minimal 0–4, mild 5–9, moderate 10–14, severe 15–21), persist result, publish `AssessmentCompleted` event
    - `GET /wellness/assessment/history`, `GET /wellness/assessment/:id`: return assessment history
    - `GET /wellness/care-path`: apply rule-based triage engine using most recent assessment severity to generate care recommendations
    - `POST /wellness/care-path/action`: record user action on care recommendation
    - _Requirements: 5.5, 5.6, 5.7, 5.8 — Issue: MG-040_

  - [ ] 16.5 Implement recovery programs and DPDP data export
    - `GET /wellness/programs`: return all recovery programs (seed data)
    - `POST /wellness/programs/:id/start`: create `user_program_progress` record with `currentDay: 1`, `completedDays: []`, `startedAt`
    - `PATCH /wellness/programs/:id/progress`: update `currentDay` and `completedDays`
    - `GET /wellness/export`: return all mood logs, journal entries (decrypted), assessments, care recommendations for requesting user in structured JSON
    - _Requirements: 5.9, 5.10, 18.1 — Issue: MG-041_

  - [ ]* 16.6 Write unit tests for Wellness Service
    - Test PHQ-9 scoring: verify all 5 severity classifications with boundary values
    - Test GAD-7 scoring: verify all 4 severity classifications
    - Test journal encryption: encrypted bytes stored, decrypted content returned, IV never exposed
    - Test ownership check: journal entry returns 404 for wrong userId
    - Test mood range filtering: 7d, 30d, 90d return correct date ranges
    - _Requirements: 5.1–5.12_

- [ ] 17. Build AI Service (`services/ai-service/`)
  - [ ] 17.1 Scaffold AI Service with Express 5 + TypeScript + MongoDB + Gemini API
    - Set up `src/index.ts` with minimum security middleware stack
    - Connect to `ai-db` MongoDB
    - Initialize Google Gemini API client with `GEMINI_API_KEY`
    - Load crisis keywords list (65+ keywords) from `src/prompts/crisisKeywords.ts`
    - _Requirements: 6.1, 22.4 — Issue: MG-042_

  - [ ] 17.2 Implement chat session creation and message streaming
    - `POST /ai/chat/session`: create `ChatSession` record with `userId`, `moodAtStart` (from most recent mood log), return session ID
    - `POST /ai/chat/session/:id/message`: run crisis keyword detection BEFORE generating AI response; stream Gemini response token-by-token via Server-Sent Events (SSE) using `res.write()` with `text/event-stream` content type
    - Enforce context isolation: each session's message history is scoped to `sessionId` — no cross-user context leakage
    - Return HTTP 403 if `session.userId !== req.userId`
    - _Requirements: 6.1, 6.2, 6.4, 6.5, 6.12 — Issue: MG-042_

  - [ ] 17.3 Implement crisis detection pipeline
    - Before generating AI response, scan message content against 65+ crisis keywords
    - Classify crisis level: `low` (1–2 keywords), `medium` (3–4 keywords or moderate severity), `high` (5+ keywords or high severity), `critical` (explicit self-harm/suicide intent)
    - On detection: publish `CrisisDetected` event to Event Bus with `{ userId, sessionId, messageId, level, keywords }`, include expanded Crisis Support Panel in SSE response
    - Store `CrisisFlag` record in `crisis_flags` collection
    - Sanitize user input before including in Gemini prompt (prevent prompt injection)
    - _Requirements: 6.2, 6.3, 6.9, 26.1, 26.2, 26.3, 26.7 — Issue: MG-043_

  - [ ] 17.4 Implement session summaries, journal analysis, and SOAP note generation
    - `GET /ai/chat/session/:id/summary`: generate AI-powered session summary using Gemini, store in `chat_sessions.summary`
    - `POST /ai/analyze/journal/:entryId`: analyze emotional tone and themes of journal entry, return structured analysis
    - `POST /ai/soap-note/:bookingId`: generate SOAP note (Subjective, Objective, Assessment, Plan) based on session context, store in `soap_notes` collection
    - Adjust AI response tone based on `moodAtStart` (lower mood → more empathetic, supportive tone)
    - `GET /ai/crisis/alerts`: admin-only endpoint returning all `CrisisFlag` records with user, session, message, level, keyword details
    - _Requirements: 6.6, 6.7, 6.8, 6.10, 6.11 — Issue: MG-044_

  - [ ]* 17.5 Write unit tests for AI Service
    - Test crisis keyword detection: verify all 4 crisis levels are classified correctly
    - Test context isolation: verify session messages are scoped to sessionId
    - Test prompt injection prevention: verify sanitized input doesn't break Gemini prompt
    - Test session ownership: verify 403 returned for wrong userId
    - _Requirements: 6.2–6.12_

- [ ] 18. Build Web App dashboard, chat, mood, and assessment pages
  - [ ] 18.1 Rebuild dashboard page (`apps/web/app/dashboard/page.tsx`)
    - Wellness score widget (calculated from recent mood + assessment data)
    - Mood summary card with 7-day trend chart using `MoodTrendChart` component
    - Quick actions: Log Mood, Start Chat, Book Doctor, Take Assessment
    - AI insights card showing personalized recommendations
    - _Requirements: 13.7 — Issue: MG-045_

  - [ ] 18.2 Rebuild AI chat page with streaming and crisis panel
    - `apps/web/app/chat/page.tsx`: chat interface with `ChatWindow`, `ChatInput`, `ChatBubble` components
    - Implement SSE streaming: connect to `POST /ai/chat/session/:id/message` with `EventSource`, render tokens as they arrive
    - Show expanded Crisis Support Panel (emergency contacts, coping resources) when `crisisFlag: true` in SSE response
    - _Requirements: 13.8 — Issue: MG-046_

  - [ ] 18.3 Rebuild mood log and journal pages
    - `apps/web/app/progress/page.tsx`: mood history with range selector (7d/30d/90d), trend chart
    - `apps/web/app/journal/page.tsx`: journal entry list + Tiptap rich text editor for new entries
    - _Requirements: 13.7 — Issue: MG-047_

  - [ ] 18.4 Rebuild assessment pages (PHQ-9 and GAD-7)
    - `apps/web/app/assessment/page.tsx`: question stepper with 0–3 scale for each question
    - `apps/web/app/assessment/results/page.tsx`: display score, severity classification, care recommendations
    - _Requirements: 13.7 — Issue: MG-048_

- [ ] 19. Build Mobile App dashboard, chat, and mood screens
  - [ ] 19.1 Build mobile dashboard screen
    - `apps/mobile/app/(app)/index.tsx`: wellness score, mood summary, quick action buttons
    - Use `@mindguard/design-tokens` colors and spacing throughout
    - _Requirements: 14.7 — Issue: MG-049_

  - [ ] 19.2 Build mobile AI chat screen with streaming
    - `apps/mobile/app/(app)/chat/index.tsx`: chat session list
    - `apps/mobile/app/(app)/chat/[sessionId].tsx`: streaming chat with SSE, Crisis Support Panel on crisis detection
    - _Requirements: 14.8 — Issue: MG-050_

  - [ ] 19.3 Build mobile mood log screen
    - `apps/mobile/app/(app)/mood/index.tsx`: mood slider (1–5), optional note, tags, submit button
    - Show 7-day mood history below the log form
    - _Requirements: 14.7 — Issue: MG-051_

- [ ] 20. Checkpoint — Weeks 4–5 complete
  - Wellness Service and AI Service live, mood/journal/assessment/chat working end-to-end on web and mobile. Ensure all tests pass, ask the user if questions arise.


### Weeks 6–8: Doctor + Booking + Payment — Full Marketplace and Payment Flow

- [ ] 21. Build Doctor & Booking Service (`services/doctor-booking-service/`)
  - [ ] 21.1 Scaffold Doctor Booking Service with Express 5 + TypeScript + MongoDB + Redis
    - Set up `src/index.ts` with minimum security middleware stack
    - Connect to `doctor-db` MongoDB
    - Connect to Redis for distributed slot locks
    - Define all 6 MongoDB collections from design Section 5.2
    - _Requirements: 7.1, 22.5 — Issue: MG-060_

  - [ ] 21.2 Implement doctor search, filtering, and smart matching
    - `GET /doctors`: support filtering by specialization, language, fee range, availability date, session format (video/audio), rating, verification status; return paginated results (only `isVerified: true` doctors)
    - `GET /doctors/smart-match`: return AI-recommended doctors based on user's most recent assessment severity, mood history, and stated preferences
    - `GET /doctors/:id`: return full doctor profile
    - `POST /doctors/register`: create doctor profile with `verificationStatus: 'pending'`, publish `DoctorRegistered` event
    - _Requirements: 7.1, 7.2, 7.8, 25.2, 25.8 — Issue: MG-060, MG-062_

  - [ ] 21.3 Implement availability management and slot booking with Redis distributed locks
    - `PUT /doctors/availability/schedule`: update weekly availability schedule in `availability_slots` collection
    - `POST /doctors/availability/exception`: add exception (day off, extended hours)
    - `GET /doctors/availability/slots?date=`: return available slots for a doctor on a given date
    - `POST /bookings`: acquire Redis distributed lock `slot:lock:{doctorId}:{date}:{time}` (TTL 5 min); if lock fails return HTTP 409 `SLOT_UNAVAILABLE`; create booking with `status: 'pending'`, publish `BookingCreated` event
    - _Requirements: 7.3, 7.4, 7.5, 7.9 — Issue: MG-061_

  - [ ] 21.4 Implement booking management and session room creation
    - `GET /bookings`, `GET /bookings/:id`: return bookings scoped to requesting user
    - `PATCH /bookings/:id/cancel`: release slot lock, update status to `cancelled`, publish `BookingCancelled` event
    - On `BookingConfirmed` event: update booking status to `confirmed`, call Daily.co API to create video room, store `sessionRoomId` on booking
    - On session completion: update status to `completed`, trigger SOAP note generation via AI Service
    - `GET /bookings/:id` for session join: return Daily.co room URL only if requester is patient or assigned doctor
    - _Requirements: 7.6, 7.7, 27.1, 27.2, 27.3, 27.4, 27.5 — Issue: MG-060_

  - [ ] 21.5 Implement reviews, doctor dashboard, intake forms, and direct messaging
    - `POST /reviews`: validate booking exists, belongs to user, has `status: 'completed'` before creating review
    - `GET /reviews/doctor/:doctorId`: return paginated reviews for a doctor
    - `GET /doctor-dashboard/stats`, `/patients`, `/earnings`: return data scoped strictly to `booking.doctorId === req.doctorId`
    - `POST /bookings/:id/intake`, `GET /bookings/:id/intake`: store and retrieve intake form responses
    - `GET /bookings/:id/messages`, `POST /bookings/:id/messages`: allow messaging only if booking status is `confirmed` or `completed` and sender is patient or assigned doctor
    - _Requirements: 7.10, 7.11, 7.12, 7.13 — Issue: MG-060_

  - [ ]* 21.6 Write unit tests for Doctor Booking Service
    - Test slot lock acquisition and 409 on lock conflict
    - Test booking creation publishes `BookingCreated` event
    - Test review validation (must be completed booking owned by user)
    - Test doctor dashboard data scoping (only own bookings)
    - Test messaging authorization (only patient or assigned doctor)
    - _Requirements: 7.1–7.13_

- [ ] 22. Build Java Payment Service (`services/payment-service-java/`)
  - [ ] 22.1 Scaffold Spring Boot 3.x project with PostgreSQL, Redis, Flyway
    - Initialize Maven project with dependencies: Spring Web, Spring Data JPA, Spring Data Redis, Spring Security, Flyway, Razorpay Java SDK, Lombok, MapStruct
    - Configure `application.yml` with datasource, JPA (`ddl-auto: validate`), Redis, Flyway, Razorpay, internal secret
    - Create all 9 JPA entities from design Section 5.3: `PaymentOrder`, `Payment`, `WebhookEvent`, `Subscription`, `Coupon`, `Invoice`, `Refund`, `DoctorPayout`, `LedgerEntry`
    - _Requirements: 8.13, 20.7, 22.6 — Issue: MG-063_

  - [ ] 22.2 Create Flyway migrations for all PostgreSQL tables
    - `V1__create_payment_orders.sql`, `V2__create_payments.sql`, `V3__create_webhook_events.sql`
    - `V4__create_subscriptions.sql`, `V5__create_coupons.sql`, `V6__create_invoices.sql`
    - `V7__create_refunds.sql`, `V8__create_doctor_payouts.sql`, `V9__create_ledger_entries.sql`
    - All tables must match the exact schema from design Section 5.3
    - _Requirements: 8.13, 20.7 — Issue: MG-063_

  - [ ] 22.3 Implement Razorpay order creation with idempotency
    - `POST /payments/orders`: check Redis for existing response by `Idempotency-Key` (TTL 24h); if found return cached; otherwise create Razorpay order via SDK, persist to `payment_orders`, cache response, return order details
    - Validate `X-Internal-Secret` header on all endpoints
    - Validate `X-User-Id` header (injected by gateway) for user scoping
    - _Requirements: 8.1, 8.2, 23.2 — Issue: MG-064_

  - [ ] 22.4 Implement webhook processing with HMAC verification and idempotency
    - `POST /payments/webhook`: verify HMAC-SHA256 signature using `HmacVerifier.java` with `RAZORPAY_WEBHOOK_SECRET`; return HTTP 400 `WEBHOOK_INVALID` on mismatch
    - Check `payment_webhook_events` table for duplicate `event_id`; return HTTP 200 without reprocessing if found
    - On `payment.captured`: update `payment_orders` status to `paid`, create `payments` record, create `ledger_entries` record, publish `PaymentCaptured` event to Redis Pub/Sub
    - Mark webhook event as processed in `payment_webhook_events`
    - _Requirements: 8.3, 8.4, 8.5, 8.14 — Issue: MG-065_

  - [ ] 22.5 Implement subscription management and coupon validation
    - `POST /subscriptions/upgrade`: update `subscriptions` table, publish `SubscriptionUpgraded` event, enforce new plan's usage limits via Redis counters (`usage:daily:{userId}:{feature}`, `usage:monthly:{userId}:{feature}:{YYYY-MM}`)
    - `POST /coupons/validate`: check coupon is active, within validity period, has not exceeded `max_uses`, is applicable to requested plan; return discount amount
    - _Requirements: 8.9, 8.10, 24.3 — Issue: MG-066_

  - [ ] 22.6 Implement refund processing with policy enforcement
    - `POST /refunds`: calculate time until session using `RefundPolicy.calculateRefundPolicy()`; 100% refund if ≥24h before, 50% if 12–24h before, deny if <12h before
    - Call Razorpay refund API, create `refunds` record with `status: 'initiated'`
    - On refund webhook: update refund status to `processed` or `failed`, publish `RefundInitiated` event
    - _Requirements: 8.6, 8.7, 8.8, 28.1, 28.2, 28.3, 28.4, 28.5 — Issue: MG-067_

  - [ ] 22.7 Implement invoice PDF generation and doctor payout ledger
    - `GET /invoices/:id`: return invoice details; generate PDF using iText/Apache PDFBox if not yet generated, store PDF URL in `invoices` table
    - On `PaymentCaptured`: generate PDF invoice, store URL in `invoices` table
    - `POST /payouts` (admin): calculate net payout as `gross - commission`, record in `doctor_payouts` table
    - `GET /doctor-dashboard/earnings` proxy: return earnings from `doctor_payouts` scoped to doctorId
    - _Requirements: 8.11, 8.12 — Issue: MG-068, MG-069_

  - [ ]* 22.8 Write unit and integration tests for Payment Service (JUnit 5, MockMvc)
    - Test idempotency: same `Idempotency-Key` returns cached response without creating duplicate order
    - Test HMAC verification: invalid signature returns 400
    - Test webhook idempotency: duplicate `event_id` returns 200 without reprocessing
    - Test refund policy: boundary values at 12h and 24h before session
    - Test coupon validation: expired, max_uses exceeded, wrong plan all return errors
    - _Requirements: 8.1–8.14_

- [ ] 23. Build Web App doctor marketplace and booking flow
  - [ ] 23.1 Rebuild doctor listing and search page
    - `apps/web/app/doctors/page.tsx`: search bar, filter panel (specialization, language, fee range, availability, format, rating), paginated doctor cards
    - Use `doctorsApi.searchDoctors()` from `@mindguard/api-client`
    - _Requirements: 13.9 — Issue: MG-070_

  - [ ] 23.2 Rebuild doctor profile page
    - `apps/web/app/doctors/[id]/page.tsx`: photo, bio, specializations, languages, fees, rating, reviews, availability calendar
    - _Requirements: 13.9 — Issue: MG-071_

  - [ ] 23.3 Build 5-step booking flow
    - `apps/web/app/doctors/[id]/book/page.tsx`: Step 1: Select slot → Step 2: Session format → Step 3: Intake form → Step 4: Payment → Step 5: Confirmation
    - Integrate Razorpay checkout (Razorpay.js) in Step 4
    - On payment success: call `paymentsApi.verifyPayment()`, show confirmation with session room link
    - _Requirements: 13.9 — Issue: MG-072, MG-073_

  - [ ] 23.4 Build booking management and session pages
    - `apps/web/app/bookings/page.tsx`: list of user's bookings with status badges
    - `apps/web/app/bookings/[id]/page.tsx`: booking details, join session button (Daily.co room URL)
    - `apps/web/app/bookings/[id]/messages/page.tsx`: doctor-patient messaging interface
    - `apps/web/app/bookings/[id]/invoice/page.tsx`: invoice download
    - `apps/web/app/session/[roomId]/page.tsx`: Daily.co video session embed
    - _Requirements: 13.9 — Issue: MG-072_

- [ ] 24. Build Mobile App doctor browse and booking screens
  - [ ] 24.1 Build mobile doctor browse and profile screens
    - `apps/mobile/app/(app)/doctors/index.tsx`: doctor list with filter bottom sheet
    - `apps/mobile/app/(app)/doctors/[id].tsx`: doctor profile with availability calendar
    - _Requirements: 14.9 — Issue: MG-074_

  - [ ] 24.2 Build mobile booking flow screens
    - `apps/mobile/app/(app)/doctors/[id]/book.tsx`: slot selection, intake form, Razorpay payment
    - Booking confirmation screen with session details
    - _Requirements: 14.9 — Issue: MG-075_

- [ ] 25. Checkpoint — Weeks 6–8 complete
  - Doctor marketplace, booking flow, and payment processing working end-to-end. Ensure all tests pass, ask the user if questions arise.


### Weeks 9–10: Admin + Verification — Admin Service, Doctor Verification, Admin Portal

- [ ] 26. Build Admin & Analytics Service (`services/admin-service/`)
  - [ ] 26.1 Scaffold Admin Service with Express 5 + TypeScript + MongoDB
    - Set up `src/index.ts` with minimum security middleware stack
    - Connect to `admin-db` MongoDB
    - Define `audit_logs`, `consent_logs`, `admin_actions` collections
    - All endpoints require `admin` role (enforced at gateway + service level)
    - _Requirements: 11.1, 22.8 — Issue: MG-080_

  - [ ] 26.2 Implement doctor verification workflow
    - `GET /admin/doctors/pending`: return all doctors with `verificationStatus: 'pending'` with their submitted documents
    - `PATCH /admin/doctors/:id/verify`: on approval — update `verificationStatus` to `approved`, set `isVerified: true`, publish `DoctorVerified` event; on rejection — update to `rejected`, record reason
    - Support 3-layer verification: update `verificationLayers.identity`, `verificationLayers.credentials`, `verificationLayers.platform` independently
    - When all 3 layers approved: set `verificationStatus: 'approved'` and `isVerified: true`
    - _Requirements: 11.2, 11.3, 25.1, 25.3, 25.4, 25.5 — Issue: MG-081_

  - [ ] 26.3 Implement audit log viewer and consent log management
    - `GET /admin/audit-logs`: return paginated, append-only audit log entries filterable by userId, action type, and date range; enforce 7-year retention
    - `GET /admin/consent-logs`: return all consent grant and revocation events for DPDP compliance auditing
    - Auto-log all sensitive admin actions (user status changes, doctor verification, data exports) to `audit_logs` collection
    - _Requirements: 11.4, 11.5, 17.12, 18.8 — Issue: MG-082_

  - [ ] 26.4 Implement crisis alert dashboard and platform analytics
    - `GET /admin/analytics/crisis`: return all unresolved `CrisisFlag` records with user context, session details, and crisis level
    - `GET /admin/analytics/platform`: return MAU, total bookings, total revenue, crisis alert count, average session rating
    - `GET /admin/users`, `GET /admin/users/:id`, `PATCH /admin/users/:id/status`: user management with status changes logged to audit log
    - `GET /admin/health`: query health endpoints of all downstream services and return aggregated status
    - _Requirements: 11.6, 11.7, 11.8, 11.10, 26.5 — Issue: MG-083, MG-084_

  - [ ] 26.5 Implement admin data export and DPDP breach notification pipeline
    - `POST /admin/export`: generate comprehensive export of platform data (users, bookings, payments, assessments), return download link
    - Implement breach notification pipeline: on security incident, trigger alert to affected users and authorities within 72 hours
    - _Requirements: 11.9, 18.7 — Issue: MG-084_

  - [ ]* 26.6 Write unit tests for Admin Service
    - Test doctor verification state machine (pending → approved/rejected, 3-layer approval)
    - Test audit log append-only enforcement (no updates or deletes)
    - Test admin endpoint blocks non-admin role (403)
    - Test platform analytics aggregation
    - _Requirements: 11.1–11.11_

- [ ] 27. Build Web App admin portal
  - [ ] 27.1 Rebuild admin portal main page
    - `apps/web/app/admin/page.tsx`: admin dashboard with platform metrics (MAU, bookings, revenue, crisis alerts)
    - Admin-only route guard: redirect non-admin users
    - _Requirements: 13.10 — Issue: MG-085_

  - [ ] 27.2 Build doctor verification UI
    - Doctor verification queue: list of pending doctors with document viewer
    - Approve/reject controls with reason input for rejection
    - 3-layer verification status indicators (identity, credentials, platform)
    - _Requirements: 13.10 — Issue: MG-086_

  - [ ] 27.3 Build audit log viewer and crisis alert dashboard
    - `apps/web/app/admin/page.tsx` (audit tab): paginated audit log table with filters (userId, action type, date range)
    - Crisis alert dashboard: unresolved crisis flags with user context and severity badges
    - _Requirements: 13.10 — Issue: MG-087_

- [ ] 28. Checkpoint — Weeks 9–10 complete
  - Admin Service live, doctor verification workflow functional, admin portal accessible. Ensure all tests pass, ask the user if questions arise.


### Weeks 11–12: Notifications + Reports + DPDP — Notification Service, Worker Service, Privacy Center

- [ ] 29. Build Notification Service (`services/notification-service/`)
  - [ ] 29.1 Scaffold Notification Service with Express 5 + TypeScript + MongoDB + Redis + Socket.io
    - Set up `src/index.ts` with minimum security middleware stack
    - Connect to `notification-db` MongoDB
    - Initialize Socket.io server with `@socket.io/redis-adapter` for multi-instance support
    - Set up Nodemailer (email), Twilio (WhatsApp), Web Push (push notifications) clients
    - _Requirements: 9.1, 9.12, 22.7 — Issue: MG-090_

  - [ ] 29.2 Implement event consumers for all notification triggers
    - Subscribe to `BookingConfirmed`: send booking confirmation email + WhatsApp to patient and doctor, push notification to patient
    - Subscribe to `PaymentCaptured`: send payment receipt email to patient
    - Subscribe to `CrisisDetected`: send crisis alert email to admin team immediately (within 60 seconds)
    - Subscribe to `SessionReminderDue`: send session reminder email + WhatsApp to patient and doctor
    - Subscribe to `WeeklyReportReady`: send weekly wellness report email to user
    - Subscribe to `UserRegistered`: send welcome email to new user
    - Subscribe to `DoctorVerified`: send verification approval/rejection email to doctor
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 25.6, 25.7, 26.4 — Issue: MG-091_

  - [ ] 29.3 Implement Handlebars email and WhatsApp templates
    - Create `templates/` directory with Handlebars templates for: welcome, booking-confirmation, payment-receipt, crisis-alert, session-reminder, weekly-report, doctor-verified, doctor-rejected, password-reset
    - Each template must render correctly with the event payload data
    - _Requirements: 9.11 — Issue: MG-090_

  - [ ] 29.4 Implement delivery tracking, retry logic, and notification preferences
    - Log all sent notifications to `delivery_logs` collection (channel, status, timestamp)
    - On delivery failure: retry with exponential backoff up to 3 times, then mark as `failed`
    - `GET /notifications/preferences`, `PATCH /notifications/preferences`: persist and respect user notification preferences for all future notifications
    - `POST /notifications/push/subscribe`, `DELETE /notifications/push/subscribe`: store/remove push subscription endpoint
    - `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`: notification inbox management
    - _Requirements: 9.7, 9.8, 9.9, 9.10 — Issue: MG-090_

  - [ ] 29.5 Implement real-time Socket.io notifications
    - On user connection: authenticate via JWT, join user-specific room `user:{userId}`
    - Emit real-time notifications to user room when events are received
    - Use Redis adapter to support multiple Notification Service instances
    - _Requirements: 9.10, 9.12 — Issue: MG-090_

  - [ ]* 29.6 Write unit tests for Notification Service
    - Test each event consumer sends correct notification type to correct recipients
    - Test retry logic: verify exponential backoff and max 3 retries
    - Test notification preferences: verify opted-out channels are skipped
    - Test delivery log creation for all sent notifications
    - _Requirements: 9.1–9.12_

- [ ] 30. Build Worker/Scheduler Service (`services/worker-service/`)
  - [ ] 30.1 Scaffold Worker Service with BullMQ + Redis + TypeScript
    - Set up `src/index.ts` connecting to Redis (Upstash)
    - Define all 6 BullMQ queues: `email-queue` (high priority, 3 retries), `report-queue` (normal, 2 retries), `crisis-queue` (critical, 5 retries), `payout-queue` (high, 3 retries), `cleanup-queue` (low, 1 retry), `backup-queue` (low, 1 retry)
    - Configure exponential backoff for all queues
    - Expose `GET /health` on port 3009 returning status of all active queues and cron jobs
    - _Requirements: 12.1, 12.2, 12.3, 12.10 — Issue: MG-092_

  - [ ] 30.2 Implement cron jobs for reports, reminders, cleanup, backup, and subscription expiry
    - Weekly reports cron (Sunday 9:00 AM IST): generate wellness reports for all active users, enqueue `WeeklyReportReady` events
    - Session reminders cron (every 30 min): query upcoming sessions in 24h and 1h windows, enqueue `SessionReminderDue` events
    - Data cleanup cron (daily 2:00 AM IST): delete expired OTPs, old sessions, soft-deleted accounts past 30-day grace period
    - MongoDB backup cron (daily 8:30 PM IST): full backup to cloud storage
    - Subscription expiry cron (daily 1:00 AM IST): check expired subscriptions, publish `SubscriptionExpired` events
    - _Requirements: 12.4, 12.5, 12.6, 12.7, 12.8 — Issue: MG-093_

  - [ ] 30.3 Implement dead letter queue handling and crisis follow-up job
    - On job failure after all retries: move to dead letter queue, log failure with job details for admin review
    - Subscribe to `CrisisDetected` event: schedule 2-hour follow-up check-in job for affected user
    - _Requirements: 12.9, 26.6 — Issue: MG-092_

  - [ ]* 30.4 Write unit tests for Worker Service
    - Test queue priority ordering (crisis > high > normal > low)
    - Test exponential backoff configuration for each queue
    - Test dead letter queue receives jobs after max retries
    - Test cron schedule expressions are correct (use cron-parser to validate)
    - _Requirements: 12.1–12.10_

- [ ] 31. Build Media/File Service (`services/media-service/`)
  - [ ] 31.1 Scaffold Media Service with Express 5 + TypeScript + Cloudinary
    - Set up `src/index.ts` with minimum security middleware stack
    - Initialize Cloudinary client with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
    - Set up file metadata storage (MongoDB or lightweight store)
    - _Requirements: 10.1, 10.8 — Issue: MG-090_

  - [ ] 31.2 Implement secure file upload with MIME validation and magic byte check
    - `POST /media/upload/profile-photo`: validate MIME type against allowlist (image/jpeg, image/png, image/webp); perform magic byte check (first 4 bytes); reject if size exceeds limit (HTTP 400 before writing any bytes); upload to `profile-photos/` Cloudinary folder with public read access; return public URL
    - `POST /media/upload/doctor-document`: validate MIME (PDF, image); magic byte check; upload to `doctor-documents/` Cloudinary folder with authenticated access; return only file metadata ID (not direct URL)
    - `POST /media/upload/report`: upload to `reports/` folder with private access; return metadata ID
    - Store file metadata record for all uploads: `fileId`, `userId`, `folder`, `cloudinaryPublicId`, `mimeType`, `sizeBytes`, `createdAt`
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.8 — Issue: MG-090_

  - [ ] 31.3 Implement signed URL generation and file deletion
    - `GET /media/signed-url/:fileId`: generate Cloudinary signed URL with 15-minute TTL; return HTTP 403 if file does not belong to requesting user (and requester is not admin)
    - `DELETE /media/:fileId`: remove file from Cloudinary, delete metadata record
    - _Requirements: 10.5, 10.6, 10.7 — Issue: MG-090_

- [ ] 32. Build Web App notifications center and privacy center
  - [ ] 32.1 Build notifications center page
    - `apps/web/app/notifications/page.tsx`: notification list with read/unread states, mark-all-read button
    - Real-time updates via Socket.io connection
    - _Requirements: 13.7 — Issue: MG-094_

  - [ ] 32.2 Build reports and progress page
    - `apps/web/app/report/page.tsx`: weekly wellness report display, mood trend charts, assessment history
    - _Requirements: 13.7 — Issue: MG-095_

  - [ ] 32.3 Build DPDP privacy center
    - `apps/web/app/settings/page.tsx` (privacy tab): consent management toggles (data processing, marketing, analytics)
    - Data export button: call `GET /wellness/export`, download JSON
    - Account deletion flow: confirm dialog → call `DELETE /auth/me` → show 30-day grace period notice
    - _Requirements: 13.7, 18.1, 18.2, 18.4, 18.5 — Issue: MG-096_

- [ ] 33. Build Mobile App notifications and push notification setup
  - [ ] 33.1 Build mobile notifications screen
    - `apps/mobile/app/(app)/profile/notifications.tsx`: notification list with read/unread states
    - _Requirements: 14.10 — Issue: MG-097_

  - [ ] 33.2 Implement push notification registration and deep linking
    - `hooks/usePushNotifications.ts`: register for push notifications using `expo-notifications` + FCM
    - Store push subscription endpoint via `notificationsApi.subscribePush()`
    - Handle notification taps: deep link to relevant screen (booking details, chat session) using `navigation/linking.ts`
    - _Requirements: 14.10, 14.11 — Issue: MG-098_

- [ ] 34. Checkpoint — Weeks 11–12 complete
  - Notification Service, Worker Service, and Media Service live. Privacy center functional. Push notifications working on mobile. Ensure all tests pass, ask the user if questions arise.


### Weeks 13–14: Testing + Hardening — Full Test Coverage, Security, Performance, Production Deploy

- [ ] 35. Write comprehensive unit and integration tests for all Node.js services
  - [ ] 35.1 Write unit tests for all Node.js services (Jest)
    - Auth Service: registration, login, token rotation, 2FA enforcement, OTP single-use, session management
    - Wellness Service: PHQ-9/GAD-7 scoring, journal encryption/decryption, ownership checks, data export
    - AI Service: crisis detection classification, context isolation, prompt injection prevention
    - Doctor Booking Service: slot lock logic, booking state machine, review validation, dashboard scoping
    - Notification Service: event consumer routing, retry logic, preference enforcement
    - Worker Service: queue priority, cron schedule validation, dead letter queue
    - Admin Service: verification state machine, audit log append-only, RBAC enforcement
    - _Requirements: 19.1 — Issue: MG-100_

  - [ ] 35.2 Write integration tests using Supertest for all services
    - Test full request/response cycle for each service's critical endpoints
    - Test event publishing and consumption across services (using test Redis instance)
    - Test API Gateway middleware chain: WAF → rate limit → JWT → RBAC → proxy
    - Test circuit breaker opens and returns 503 after threshold
    - _Requirements: 19.4 — Issue: MG-101_

  - [ ]* 35.3 Write E2E tests with Playwright for critical web user flows
    - Flow 1: User registration → onboarding → dashboard
    - Flow 2: AI chat session with crisis detection → Crisis Support Panel displayed
    - Flow 3: Doctor search → booking → payment → session join
    - Flow 4: Admin login → doctor verification → approve doctor
    - Flow 5: User data export (DPDP) → account deletion
    - _Requirements: 19.4 — Issue: MG-102_

  - [ ]* 35.4 Write mobile E2E tests (Detox or Maestro) for critical mobile flows
    - Flow 1: Login with biometric → dashboard
    - Flow 2: Mood log → view history
    - Flow 3: AI chat with streaming response
    - Flow 4: Doctor browse → booking flow
    - Flow 5: Push notification tap → deep link to booking
    - _Requirements: 14.1–14.12 — Issue: MG-103_

- [ ] 36. Write Java Payment Service tests (JUnit 5, MockMvc)
  - [ ]* 36.1 Write unit and integration tests for all payment flows
    - Test idempotency key caching (same key returns cached response)
    - Test HMAC webhook verification (valid and invalid signatures)
    - Test webhook idempotency (duplicate event_id returns 200)
    - Test refund policy boundary values (exactly 12h, exactly 24h, 11h59m, 24h01m)
    - Test coupon validation (expired, max_uses, wrong plan, valid)
    - Test subscription upgrade updates Redis usage counters
    - Test Flyway migrations run cleanly on fresh database
    - _Requirements: 8.1–8.14, 19.2 — Issue: MG-104_

- [ ] 37. Load testing and performance optimization
  - [ ] 37.1 Write k6 load tests for critical endpoints
    - `k6-smoke.js`: 5 VUs, 1 minute — verify all services respond
    - `k6-load.js`: 50 VUs, 10 minutes — normal load on auth, wellness, AI chat, doctor search
    - `k6-booking-spike.js`: ramp to 200 VUs in 30 seconds — test slot lock under concurrent booking pressure
    - _Requirements: 19.4 — Issue: MG-105_

  - [ ] 37.2 Add MongoDB indexes for all high-frequency query patterns
    - `mood_logs`: compound index on `{ userId, createdAt }` for range queries
    - `journal_entries`: index on `{ userId, createdAt }`
    - `assessments`: index on `{ userId, type, createdAt }`
    - `bookings`: compound index on `{ patientId, status }` and `{ doctorId, status }`
    - `availability_slots`: compound index on `{ doctorId, date }`
    - `audit_logs`: compound index on `{ userId, createdAt }` and `{ actionType, createdAt }`
    - _Requirements: 22.1 — Issue: MG-107_

  - [ ] 37.3 Implement Redis caching for high-frequency read endpoints
    - Cache doctor search results (TTL 5 min) — invalidate on doctor profile update
    - Cache platform analytics (TTL 15 min)
    - Cache assessment history (TTL 10 min) — invalidate on new assessment
    - _Requirements: 3.5 — Issue: MG-107_

- [ ] 38. Security hardening and penetration testing
  - [ ] 38.1 Implement CSRF protection and cookie security across all mutation endpoints
    - API Gateway: implement double-submit cookie pattern on all `POST`, `PATCH`, `PUT`, `DELETE` endpoints
    - Verify all auth cookies use `HttpOnly`, `Secure`, `SameSite=Strict` flags
    - _Requirements: 17.9, 17.10 — Issue: MG-106_

  - [ ] 38.2 Run OWASP security checklist and fix identified vulnerabilities
    - Test all 15 security layers against OWASP Top 10
    - Verify WAF blocks all injection patterns (SQL, NoSQL, XSS, path traversal)
    - Verify rate limiting prevents brute force on auth endpoints
    - Verify all sensitive data fields are encrypted at rest (journals, doctor bank details)
    - Verify no secrets are committed to repository (use `git-secrets` or `truffleHog`)
    - _Requirements: 17.1–17.15 — Issue: MG-106_

  - [ ] 38.3 Integrate Sentry error tracking across all services
    - Install `@sentry/node` in all Node.js services, configure DSN from `SENTRY_DSN` env var
    - Install Sentry Spring Boot SDK in Java Payment Service
    - Configure Sentry in `apps/web/` and `apps/mobile/`
    - Set up Sentry alerts for unhandled errors and performance degradation
    - _Requirements: 17.15, 20.2 — Issue: MG-108_

- [ ] 39. Production deployment to Railway
  - [ ] 39.1 Create Dockerfiles for all Node.js services
    - Multi-stage Dockerfile: `node:20-alpine` builder → production image
    - Copy only `dist/` and `node_modules/` (production only) to final image
    - Set `NODE_ENV=production`, expose correct port, define `CMD`
    - _Requirements: 20.1 — Issue: MG-109_

  - [ ] 39.2 Create Dockerfile for Java Payment Service
    - Multi-stage: `maven:3.9-eclipse-temurin-21` builder → `eclipse-temurin:21-jre-alpine` runtime
    - Copy JAR from builder stage, set `JAVA_OPTS` for memory limits
    - _Requirements: 20.1 — Issue: MG-109_

  - [ ] 39.3 Configure Railway services and environment variables
    - Create Railway project with services for all 10 microservices
    - Configure Railway Postgres for Payment Service
    - Set all environment variables in Railway dashboard (never commit secrets)
    - Configure MongoDB Atlas M10 connection strings per service
    - Configure Upstash Redis URL for all services
    - _Requirements: 20.1, 20.5 — Issue: MG-109_

  - [ ] 39.4 Configure Vercel deployment for Web App
    - Connect `apps/web/` to Vercel project
    - Set `NEXT_PUBLIC_API_URL` to Railway API Gateway URL
    - Configure Vercel environment variables for production
    - _Requirements: 13.1, 20.1 — Issue: MG-109_

- [ ] 40. Checkpoint — Weeks 13–14 complete
  - All tests passing, security hardening complete, all services deployed to Railway, web app on Vercel. Ensure all tests pass, ask the user if questions arise.


### Weeks 15–16: Beta Launch — Production Smoke Tests, Monitoring, App Store, Launch

- [ ] 41. Production smoke tests and monitoring setup
  - [ ] 41.1 Run production smoke tests against all deployed services
    - Verify all 10 service health endpoints return `{ status: 'ok' }`
    - Verify API Gateway routes correctly to each service
    - Verify JWT auth flow works end-to-end in production
    - Verify Razorpay payment flow works with test credentials
    - Verify Daily.co room creation works for a test booking
    - _Requirements: 19.7 — Issue: MG-110_

  - [ ] 41.2 Set up monitoring dashboards
    - Configure Railway metrics dashboard for all services (CPU, memory, request rate, error rate)
    - Configure Sentry dashboards for error tracking and performance monitoring
    - Set up uptime monitoring (UptimeRobot or similar) for all service health endpoints
    - Configure Sentry alerts for error rate spikes and P95 latency degradation
    - _Requirements: 17.15, 20.2 — Issue: MG-112_

- [ ] 42. Build and submit mobile app
  - [ ] 42.1 Configure EAS Build for Android APK and iOS IPA
    - Set up `eas.json` with `production` build profile
    - Configure `app.json` with correct bundle ID, version, and permissions (camera, biometric, notifications)
    - Run `eas build --platform android --profile production` to generate APK
    - _Requirements: 14.12 — Issue: MG-114_

  - [ ] 42.2 Submit Android APK to Google Play Store
    - Create Play Store listing with screenshots, description, privacy policy URL
    - Submit APK for review
    - _Requirements: 14.12 — Issue: MG-114_

- [ ] 43. OpenAPI documentation aggregation
  - [ ] 43.1 Ensure all services expose Swagger UI and OpenAPI JSON
    - Each Node.js service: add `swagger-ui-express` + `swagger-jsdoc`, expose `GET /docs` and `GET /openapi.json`
    - Java Payment Service: configure `springdoc-openapi-starter-webmvc-ui`, expose `GET /docs` and `GET /openapi.json`
    - _Requirements: 16.8, 29.1 — Issue: MG-101_

  - [ ] 43.2 Implement unified OpenAPI aggregation at API Gateway
    - `GET /api/v1/docs`: fetch OpenAPI specs from all services, merge into unified spec, serve via Swagger UI
    - _Requirements: 16.9 — Issue: MG-101_

- [ ] 44. Final checkpoint — Beta launch ready
  - All services healthy in production, monitoring active, Android APK submitted, 50 beta users onboarded, 5 verified doctors active. Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP delivery
- Each task references specific requirements (e.g., `_Requirements: 3.1, 3.2_`) for full traceability
- Issue numbers (`MG-XXX`) map to GitHub Issues as defined in the 16-week roadmap
- Checkpoints at the end of each sprint phase ensure incremental validation before proceeding
- The design document does not include a Correctness Properties section, so property-based tests are not applicable — all testing uses unit tests and integration tests
- All Node.js services must implement the minimum security middleware stack: `helmet`, `cors`, `mongoSanitize`, `validateInternalSecret`, `requestTracer`, `errorHandler`
- The Java Payment Service must use Flyway for all schema migrations — never `ddl-auto: create` or `ddl-auto: update` in production
- All secrets must be stored in environment variables and never committed to the repository
- The founder must approve all PRs affecting `services/payment-service-java/`, `services/api-gateway/`, `packages/`, `docs/security/`, and `infra/`


## Task Dependency Graph

```json
{
  "waves": [
    {
      "id": 0,
      "tasks": ["1.1", "1.2", "3.1", "3.2", "4.1", "4.2", "5.1", "5.2"]
    },
    {
      "id": 1,
      "tasks": ["2.1", "2.2", "2.3", "2.4", "6.1", "7.1", "7.2", "8.1", "8.2", "8.3"]
    },
    {
      "id": 2,
      "tasks": ["1.3", "6.2", "6.3", "6.4", "14.1", "14.2"]
    },
    {
      "id": 3,
      "tasks": ["10.1", "10.2", "11.1", "11.2", "11.3"]
    },
    {
      "id": 4,
      "tasks": ["10.3", "10.4", "10.5", "10.6", "11.4"]
    },
    {
      "id": 5,
      "tasks": ["10.7", "12.1", "13.1"]
    },
    {
      "id": 6,
      "tasks": ["12.2", "12.3", "13.2", "13.3", "13.4"]
    },
    {
      "id": 7,
      "tasks": ["16.1", "17.1", "22.1", "22.2"]
    },
    {
      "id": 8,
      "tasks": ["16.2", "16.3", "16.4", "16.5", "17.2", "17.3", "17.4", "22.3", "22.4"]
    },
    {
      "id": 9,
      "tasks": ["16.6", "17.5", "18.1", "18.2", "18.3", "18.4", "19.1", "19.2", "19.3", "22.5", "22.6", "22.7"]
    },
    {
      "id": 10,
      "tasks": ["21.1", "22.8"]
    },
    {
      "id": 11,
      "tasks": ["21.2", "21.3", "21.4", "21.5"]
    },
    {
      "id": 12,
      "tasks": ["21.6", "23.1", "23.2", "24.1"]
    },
    {
      "id": 13,
      "tasks": ["23.3", "23.4", "24.2"]
    },
    {
      "id": 14,
      "tasks": ["26.1", "31.1"]
    },
    {
      "id": 15,
      "tasks": ["26.2", "26.3", "26.4", "26.5", "31.2", "31.3"]
    },
    {
      "id": 16,
      "tasks": ["26.6", "27.1", "27.2", "27.3"]
    },
    {
      "id": 17,
      "tasks": ["29.1", "30.1"]
    },
    {
      "id": 18,
      "tasks": ["29.2", "29.3", "29.4", "29.5", "30.2", "30.3"]
    },
    {
      "id": 19,
      "tasks": ["29.6", "30.4", "32.1", "32.2", "32.3", "33.1", "33.2"]
    },
    {
      "id": 20,
      "tasks": ["35.1", "35.2", "37.2", "37.3", "38.1", "38.2", "38.3"]
    },
    {
      "id": 21,
      "tasks": ["35.3", "35.4", "36.1", "37.1", "39.1", "39.2"]
    },
    {
      "id": 22,
      "tasks": ["39.3", "39.4"]
    },
    {
      "id": 23,
      "tasks": ["41.1", "43.1"]
    },
    {
      "id": 24,
      "tasks": ["41.2", "42.1", "43.2"]
    },
    {
      "id": 25,
      "tasks": ["42.2"]
    }
  ]
}
```
