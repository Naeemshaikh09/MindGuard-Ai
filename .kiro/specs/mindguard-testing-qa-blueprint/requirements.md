# Requirements Document

## Introduction

This document defines the testing, QA, release-readiness, and production validation requirements for MindGuard AI — a mental health platform serving patients, doctors, and admins. It builds exclusively on top of the completed architecture documents (production architecture, performance blueprint, security and scale blueprint, page redesign, admin console, auth and payment trust, and deployment/CI-CD blueprint). No architecture is redefined here. This spec covers only the testing and quality assurance layer required to validate that all prior architecture decisions are correctly implemented and production-safe.

MindGuard operates in a high-trust mental health context. Testing requirements are therefore stricter than a typical SaaS product: clinical safety, consent flows, crisis detection, and data privacy are first-class test concerns alongside functional correctness and performance.

## Glossary

- **Test_Suite**: The complete collection of automated tests across all layers (unit, integration, API, E2E, security, load).
- **Phase_Test**: An existing backend test file named by phase (phase1 through phase12), located in `backend/tests/`.
- **E2E_Suite**: The Playwright end-to-end test suite located in `frontend/tests/e2e/`, files 01 through 08.
- **Load_Suite**: The k6 performance test scripts located in `backend/tests/load/`.
- **Release_Gate**: A mandatory pass/fail criterion that must be satisfied before a production deployment is approved.
- **Smoke_Test**: A minimal post-deployment check that verifies the platform's critical paths are alive after a deploy.
- **UAT**: User Acceptance Testing — structured manual testing by real or representative users.
- **CI_Pipeline**: The GitHub Actions workflow defined in `.github/workflows/deploy.yml`.
- **WAF**: Web Application Firewall middleware (`backend/middleware/waf.js`).
- **AuthGuard**: The frontend route protection component (`frontend/components/auth/AuthGuard.tsx`).
- **Crisis_Response**: The platform's hardcoded safe response triggered by crisis keywords, always including iCall (9152987821) and AASRA (9820466627) helpline numbers.
- **DPDP**: Digital Personal Data Protection Act 2023 — the applicable Indian data privacy law.
- **PHQ9**: Patient Health Questionnaire-9, a depression screening tool used in the assessment module.
- **GAD7**: Generalized Anxiety Disorder-7, an anxiety screening tool used in the assessment module.
- **VU**: Virtual User — a simulated concurrent user in k6 load tests.
- **p95**: 95th percentile response time — the latency below which 95% of requests complete.
- **RTO**: Recovery Time Objective — maximum acceptable downtime after an incident.
- **RPO**: Recovery Point Objective — maximum acceptable data loss window after an incident.

## Requirements

---

### Requirement 1: Unit Test Coverage

**User Story:** As a backend engineer, I want unit tests for all controllers, utilities, models, and middleware, so that individual logic units can be verified in isolation without a running server or database.

#### Acceptance Criteria

1. THE Test_Suite SHALL include unit tests for all controller functions in `backend/controllers/`, covering the happy path and at least one error path per function.
2. THE Test_Suite SHALL include unit tests for `backend/utils/scoringLogic.js` that verify PHQ9 and GAD7 score calculations produce the correct risk level for every defined score band.
3. THE Test_Suite SHALL include unit tests for `backend/utils/crisisKeywords.js` that verify crisis keyword detection returns `true` for all defined crisis phrases and `false` for non-crisis input.
4. THE Test_Suite SHALL include unit tests for `backend/middleware/waf.js` that verify IP blocklist enforcement, rate limit counter increments, and velocity check logic.
5. THE Test_Suite SHALL include unit tests for `backend/middleware/sanitize.js` that verify NoSQL operator keys (`$gt`, `$where`, `$regex`) are stripped from request bodies and query parameters.
6. THE Test_Suite SHALL include unit tests for `backend/utils/encrypt.js` that verify AES-256-GCM encryption and decryption produce the original plaintext (round-trip property).
7. WHEN a unit test exercises `scoringLogic.js`, THE Test_Suite SHALL verify that for all valid PHQ9 answer arrays of exactly 9 items with values in [0, 3], the returned score is in the range [0, 27] and the risk level is one of `['minimal', 'mild', 'moderate', 'moderately_severe', 'severe']`.
8. WHEN a unit test exercises `crisisKeywords.js`, THE Test_Suite SHALL verify that the function is deterministic — calling it twice with the same input returns the same result (idempotence property).

---

### Requirement 2: Integration Tests — API and Database

**User Story:** As a backend engineer, I want integration tests that exercise the full request-response cycle against a real database, so that controller-to-model interactions are verified end-to-end.

#### Acceptance Criteria

1. THE Test_Suite SHALL extend the existing Phase_Test files (`phase1_requirements.test.js` through `phase12_production_readiness.test.js`) to cover any gaps identified in the critical feature test matrix defined in Requirement 4.
2. WHEN an integration test creates a resource (user, booking, journal entry, mood log), THE Test_Suite SHALL verify the resource is retrievable via the corresponding GET endpoint using the same authenticated session.
3. WHEN an integration test deletes a resource, THE Test_Suite SHALL verify subsequent GET requests for that resource return 404 or 401, not 200 (round-trip deletion property).
4. THE Test_Suite SHALL include integration tests for `backend/tests/phase5_database.test.js` that verify all MongoDB indexes defined in `backend/utils/ensureIndexes.js` exist on the connected database after server startup.
5. THE Test_Suite SHALL include integration tests that verify the `/api/health` endpoint returns `{ status: 'ok', dbState: 1 }` when the database is connected.
6. WHEN the database connection is unavailable, THE Test_Suite SHALL verify the `/api/health` endpoint returns HTTP 503 with `{ status: 'degraded' }` rather than HTTP 500 or a crash.
7. THE Test_Suite SHALL include integration tests for the booking flow that verify: slot availability check → booking creation → payment order creation execute in sequence without data inconsistency.
8. THE Test_Suite SHALL include integration tests for the consent flow that verify: consent record creation via `POST /api/consent/record` is retrievable via `GET /api/consent/my` for the same authenticated user.

---

### Requirement 3: API Tests — Endpoints, Auth Headers, and Error Codes

**User Story:** As a backend engineer, I want API-level tests for every REST endpoint, so that request validation, authentication enforcement, response shapes, and HTTP status codes are verified systematically.

#### Acceptance Criteria

1. THE Test_Suite SHALL verify that every endpoint listed in the critical feature test matrix (Requirement 4) returns HTTP 401 when called without an `Authorization` header.
2. THE Test_Suite SHALL verify that every endpoint listed in the critical feature test matrix returns HTTP 401 when called with a malformed JWT (not a valid token structure).
3. THE Test_Suite SHALL verify that every endpoint listed in the critical feature test matrix returns HTTP 401 when called with an expired or tampered JWT.
4. THE Test_Suite SHALL verify that all successful API responses include a `success: true` field and a `data` object in the response body.
5. THE Test_Suite SHALL verify that all error API responses include a `success: false` field and a `message` string in the response body.
6. WHEN a required request field is missing, THE Test_Suite SHALL verify the API returns HTTP 400 with a descriptive `message` field.
7. THE Test_Suite SHALL verify that `GET /api/doctors` returns a paginated response with `doctors` array and `total` count fields, and that page 1 and page 2 return non-overlapping result sets when total doctors exceed the page size.
8. THE Test_Suite SHALL verify that `POST /api/assessment/submit` with a PHQ9 payload of exactly 9 answers returns HTTP 200 or 201 with an `assessment` object containing a numeric `score` and a string `riskLevel`.
9. THE Test_Suite SHALL verify that `POST /api/chat/send` with a valid auth token and a non-empty `message` field returns HTTP 200 with an `aiResponse.content` string, and never returns HTTP 500.
10. THE Test_Suite SHALL verify that `POST /api/payments/verify` with an invalid Razorpay signature returns HTTP 400 or 422 and `success: false`, never HTTP 200.

---

### Requirement 4: Critical Feature Test Matrix

**User Story:** As a QA engineer, I want a defined test matrix for every critical platform feature, so that no feature ships to production without verified test coverage across its core user flows.

#### Acceptance Criteria

1. THE Test_Suite SHALL include tests for the Onboarding feature covering: step navigation (step 1 → step 2 → step 3), consent checkbox presence, password strength validation, short password rejection, and localStorage persistence of onboarding progress — as partially covered by `frontend/tests/e2e/02-auth.spec.ts`.

2. THE Test_Suite SHALL include tests for the Login/Signup/Logout feature covering: valid registration creates a user and returns a JWT, duplicate display name is rejected with HTTP 400, valid login returns both `token` and `refreshToken`, wrong password returns HTTP 401, logout increments `tokenVersion` so subsequent requests with the old token return HTTP 401, and the forgot-password flow does not reveal whether a user exists (no user enumeration) — as covered by `phase2_functional.test.js` and `frontend/tests/e2e/02-auth.spec.ts`.

3. THE Test_Suite SHALL include tests for Protected Routes covering: all routes in `['/dashboard', '/chat', '/bookings', '/progress', '/journal', '/settings', '/admin']` redirect unauthenticated users to `/login` or `/onboarding`, and the `/admin` route is inaccessible to users with `role !== 'admin'` — as partially covered by `frontend/tests/e2e/07-security.spec.ts`.

4. THE Test_Suite SHALL include tests for the AI Chat feature covering: authenticated message send returns a non-empty AI response, crisis keyword input triggers a Crisis_Response containing at least one helpline number, XSS payloads in the message field do not execute JavaScript in the browser, the free-tier daily message limit (20 messages) is enforced and returns HTTP 429 or a limit-reached response after the threshold, and the chat endpoint never returns HTTP 500 — as partially covered by `phase6_security.test.js` and `frontend/tests/e2e/06-chat.spec.ts`.

5. THE Test_Suite SHALL include tests for the Doctor Listing feature covering: `GET /api/doctors` returns only doctors with `verificationStatus === 'approved'` and `isVerified === true`, category filter returns only doctors matching the requested category, language filter returns only doctors matching the requested language, doctor cards do not expose `bankDetails` or `password` fields, and the AI match endpoint (`GET /api/doctors/match`) requires authentication — as covered by `phase2_functional.test.js` and `frontend/tests/e2e/04-doctors.spec.ts`.

6. THE Test_Suite SHALL include tests for the Doctor Verification feature covering: a doctor in `pending` status does not appear in the public doctor listing, admin can update verification layer status via `PUT /api/admin/doctors/:id/verify`, verification status change is logged to `AuditLog`, and a doctor with `verificationStatus !== 'approved'` cannot be booked by a patient.

7. THE Test_Suite SHALL include tests for the Booking feature covering: slot availability check returns available slots for a verified doctor, booking creation requires a valid `doctorId`, `date`, `time`, and payment reference, double-booking the same slot for the same doctor returns HTTP 409 or HTTP 400, booking confirmation is only set after payment verification (not before), and a patient cannot access another patient's booking details.

8. THE Test_Suite SHALL include tests for the Reports feature covering: `GET /api/export/my-data` returns the authenticated user's data and no other user's data, PDF report generation completes without HTTP 500, the generated report contains the correct user's `displayName`, and the report download endpoint requires authentication.

9. THE Test_Suite SHALL include tests for the Settings and Privacy feature covering: `PUT /api/auth/profile` updates only the authenticated user's profile, `DELETE /api/auth/account` deletes the user's data and invalidates their token, privacy settings update via `PUT /api/auth/privacy` persists the change and is retrievable, and consent withdrawal is logged to `ConsentLog`.

10. THE Test_Suite SHALL include tests for the Admin Console feature covering: all `/api/admin/*` endpoints return HTTP 401 for unauthenticated requests and HTTP 403 for authenticated non-admin users, admin can retrieve the user list, admin can view crisis alerts, admin can manage coupons, and all admin actions are logged to `AuditLog` — as partially covered by `phase6_security.test.js` and `phase12_production_readiness.test.js`.

---

### Requirement 5: Security Test Checklist

**User Story:** As a security engineer, I want a comprehensive security test checklist executed before every production release, so that the platform's attack surface is verified and no known vulnerability class is left untested.

#### Acceptance Criteria

1. THE Test_Suite SHALL include auth bypass tests that verify: requests with no token, expired tokens, malformed tokens, and tokens signed with a wrong secret all return HTTP 401 — as covered by `phase6_security.test.js` section 6.1.

2. THE Test_Suite SHALL include route protection tests that verify: every protected frontend route redirects to `/login` when `localStorage` contains no token, and every protected backend route returns HTTP 401 when no `Authorization` header is present — as covered by `frontend/tests/e2e/07-security.spec.ts`.

3. THE Test_Suite SHALL include XSS prevention tests that verify: script tags and event handler payloads (`<script>alert(1)</script>`, `<img src=x onerror=alert(1)>`) submitted to login, registration, journal, chat, search, and forum fields do not trigger JavaScript execution in the browser — as covered by `phase6_security.test.js` section 6.3 and `frontend/tests/e2e/07-security.spec.ts`.

4. THE Test_Suite SHALL include NoSQL injection tests that verify: MongoDB operator objects (`{ "$gt": "" }`, `{ "$where": "1==1" }`) submitted as field values in login, registration, and filter query parameters are sanitized by the WAF and sanitize middleware and do not return unauthorized data — as covered by `phase6_security.test.js` section 6.3.

5. THE Test_Suite SHALL include file upload abuse tests that verify: uploads with disallowed MIME types (e.g., `text/html`, `application/javascript`) are rejected with HTTP 400 or 415, uploads exceeding the 5MB size limit are rejected, files with double extensions (e.g., `malware.exe.pdf`) are rejected, and the upload endpoint requires authentication.

6. THE Test_Suite SHALL include token handling tests that verify: JWT tokens are never present in URL query parameters, sensitive data (passwords, GEMINI_API_KEY, JWT_SECRET, MONGODB_URI) is never present in page source or localStorage, and an expired token stored in localStorage causes the frontend to redirect to `/login` rather than rendering protected content — as covered by `frontend/tests/e2e/07-security.spec.ts`.

7. THE Test_Suite SHALL include admin access control tests that verify: a regular patient account cannot access any `/api/admin/*` endpoint (HTTP 403), a doctor account cannot access admin endpoints (HTTP 403), and the admin panel frontend route (`/admin`) does not render admin UI for non-admin users — as covered by `phase6_security.test.js` section 6.2.

8. THE Test_Suite SHALL include consent flow tests that verify: the onboarding consent checkbox is present and must be interacted with before proceeding, consent records are created in `ConsentLog` on consent grant, and consent withdrawal updates the user's privacy settings and is logged — as covered by `frontend/tests/e2e/07-security.spec.ts` and `phase11_compliance.test.js`.

9. THE Test_Suite SHALL include data isolation tests that verify: user A cannot read, update, or delete user B's journal entries, mood logs, chat sessions, or assessment results — as covered by `phase6_security.test.js` section 6.6 and `phase11_compliance.test.js`.

10. THE Test_Suite SHALL include sensitive field exposure tests that verify: `password`, `bankDetails`, `twoFactorSecret`, and `tokenVersion` fields are never returned in any API response body — as covered by `phase6_security.test.js` section 6.6.

---

### Requirement 6: Load and Performance Test Checklist

**User Story:** As a platform engineer, I want a defined load and performance test checklist executed against staging before every production release, so that performance regressions and capacity limits are identified before they affect real users.

#### Acceptance Criteria

1. THE Load_Suite SHALL include a smoke test (`k6-smoke.js`) that runs with 1 VU for 1 minute and verifies: `/api/health` responds in under 500ms, `/api/doctors` responds in under 1000ms, registration responds in under 2000ms, and dashboard responds in under 1500ms — as implemented in `backend/tests/load/k6-smoke.js`.

2. THE Load_Suite SHALL include a full load test (`k6-load.js`) that ramps to 500 VUs and verifies: p95 response time across all endpoints is under 2000ms, p99 is under 5000ms, and the overall error rate is under 5% — as implemented in `backend/tests/load/k6-load.js`.

3. THE Load_Suite SHALL include a booking spike test (`k6-booking-spike.js`) that simulates concurrent booking attempts and verifies: no double-booking occurs for the same doctor slot, the booking endpoint error rate is under 10% under spike load, and the slot availability endpoint responds in under 300ms at p95.

4. THE Load_Suite SHALL include a stress test (`k6-stress.js`) that ramps to 1000 VUs and verifies: the server does not crash (no HTTP 500 responses from infrastructure failure), the error rate does not exceed 10%, and the server recovers to normal response times within 2 minutes after load is removed.

5. THE Load_Suite SHALL include a login load test scenario that verifies: `POST /api/auth/login` p95 latency is under 1500ms at 100 concurrent VUs, and the login endpoint does not return HTTP 500 under load.

6. THE Load_Suite SHALL include a dashboard load test scenario that verifies: `GET /api/analytics/dashboard` p95 latency is under 2000ms at 200 concurrent authenticated VUs.

7. THE Load_Suite SHALL include a doctor listing load test scenario that verifies: `GET /api/doctors` p95 latency is under 1000ms at 500 concurrent VUs, and the response always includes a `doctors` array.

8. THE Load_Suite SHALL include a chat load test scenario that verifies: `POST /api/chat/send` p95 latency is under 5000ms at 100 concurrent authenticated VUs (AI-bound), and the error rate is under 2%.

9. THE Load_Suite SHALL include a report generation load test scenario that verifies: `GET /api/export/my-data` or the PDF report endpoint completes within 8 seconds per request at 10 concurrent VUs, and does not return HTTP 500.

10. WHEN the Load_Suite runs the booking spike test, THE Load_Suite SHALL verify that worker and cron queue behavior is unaffected — specifically that the `/api/health` endpoint continues to return HTTP 200 during the spike, confirming the API server event loop is not blocked by background jobs.

---

### Requirement 7: Manual QA and UAT Checklist

**User Story:** As a product manager, I want a structured manual QA and UAT checklist executed before each major release, so that real-world usage patterns, accessibility, and trust signals are validated beyond what automated tests can cover.

#### Acceptance Criteria

1. THE UAT process SHALL include testing by at least one real or representative patient user who completes the full onboarding flow (consent → avatar selection → password setup → first assessment → dashboard), and confirms the flow is understandable without external guidance.

2. THE UAT process SHALL include testing on at least one mobile device (iOS Safari and Android Chrome) that verifies: the bottom navigation is tappable with no mis-tap on adjacent items, the chat input is not obscured by the mobile keyboard, and the dashboard renders without horizontal scroll.

3. THE UAT process SHALL include testing by a multilingual user who verifies: the language switcher changes UI text to Hindi or Marathi, the AI chat accepts and responds to Hinglish input, and no UI element displays untranslated English keys (e.g., `t('key.name')` raw strings).

4. THE UAT process SHALL include testing of the doctor use case by a representative doctor user who verifies: the doctor registration form accepts all required documents, the doctor dashboard displays upcoming sessions and earnings correctly, and the doctor can view patient intake forms for confirmed bookings.

5. THE UAT process SHALL include testing of the admin use case by an admin user who verifies: the admin panel loads the user list, the doctor verification queue shows pending doctors, approving a doctor updates their verified badge on the public listing, and the audit log records the approval action.

6. THE UAT process SHALL include trust and privacy validation that verifies: the consent checkboxes in onboarding are clearly labeled with plain-language descriptions of what is being consented to, the privacy settings page allows toggling of all consent types, and the account deletion flow displays a clear confirmation message before executing deletion.

7. THE UAT process SHALL include crisis flow validation that verifies: typing a crisis phrase in the AI chat produces a response that includes helpline numbers within 10 seconds, the crisis banner (if implemented) is visually prominent and not dismissible without acknowledgment, and the crisis response does not contain any content that could be interpreted as harmful.

8. THE UAT process SHALL include payment flow validation in test mode that verifies: the Razorpay payment modal opens correctly, a test payment completes and the booking status updates to `confirmed`, a failed test payment leaves the booking in `pending` status and displays an appropriate error message.

---

### Requirement 8: Release Readiness Gates

**User Story:** As a release manager, I want clearly defined release gates that specify what must pass before production deployment, what can remain in beta, and what blocks a release entirely, so that deployment decisions are objective and consistent.

#### Acceptance Criteria

1. THE CI_Pipeline SHALL enforce that all Phase_Test files (`phase1` through `phase12`) pass with zero failures before any merge to the `main` branch is permitted.

2. THE CI_Pipeline SHALL enforce that the E2E_Suite (`01-landing.spec.ts` through `08-ui-states.spec.ts`) passes with zero failures against the staging environment before any production deployment is approved.

3. THE CI_Pipeline SHALL enforce that the Load_Suite smoke test (`k6-smoke.js`) passes all defined thresholds against the staging environment before any production deployment is approved.

4. THE Release_Gate for security SHALL require that all items in the security test checklist (Requirement 5) pass with zero failures before production deployment.

5. THE Release_Gate for clinical safety SHALL require that crisis keyword detection tests pass — specifically that crisis phrases trigger a Crisis_Response containing at least one helpline number — before production deployment.

6. THE Release_Gate for data integrity SHALL require that the DPDP compliance tests in `phase11_compliance.test.js` pass — specifically account deletion invalidates the token and data export returns only the requesting user's data — before production deployment.

7. WHERE a feature is designated as beta (e.g., forum, peer support groups, WhatsApp notifications), THE Release_Gate SHALL permit deployment with that feature behind a feature flag, provided the feature flag disables the feature by default and the core platform gates (criteria 1–6) still pass.

8. IF any of the following conditions are true, THEN THE Release_Gate SHALL block the production deployment entirely: the `/api/health` endpoint returns non-200 on staging, any auth endpoint (login, register, logout) returns HTTP 500, the payment verification endpoint accepts an invalid Razorpay signature, or the crisis detection test fails.

9. THE Release_Gate SHALL require that the post-deployment smoke test checklist (Requirement 9) is executed and passes within 10 minutes of a production deployment completing before the deployment is declared successful.

---

### Requirement 9: Production Smoke Test Checklist

**User Story:** As a DevOps engineer, I want a defined production smoke test checklist that runs immediately after every deployment, so that critical platform functions are verified alive before users are affected by any regression.

#### Acceptance Criteria

1. WHEN a production deployment completes, THE Smoke_Test SHALL verify that `GET /api/health` returns HTTP 200 with `{ status: 'ok', dbState: 1 }` within 45 seconds of the deployment completing.

2. WHEN a production deployment completes, THE Smoke_Test SHALL verify that `POST /api/auth/register` with valid test credentials returns HTTP 201 and a JWT token, confirming the auth system and database are operational.

3. WHEN a production deployment completes, THE Smoke_Test SHALL verify that `POST /api/auth/login` with the test credentials created in criterion 2 returns HTTP 200 with both `token` and `refreshToken` fields.

4. WHEN a production deployment completes, THE Smoke_Test SHALL verify that `GET /api/analytics/dashboard` with the token from criterion 3 returns HTTP 200 with a `user` object, confirming the dashboard API and database queries are functional.

5. WHEN a production deployment completes, THE Smoke_Test SHALL verify that `POST /api/chat/send` with the token from criterion 3 and a non-empty message returns HTTP 200 or HTTP 429 (rate limited), and never HTTP 500, confirming the AI chat endpoint is alive.

6. WHEN a production deployment completes, THE Smoke_Test SHALL verify that `GET /api/doctors` returns HTTP 200 with a `doctors` array, confirming the doctor listing is publicly accessible.

7. WHEN a production deployment completes, THE Smoke_Test SHALL verify that `GET /api/notifications` with the token from criterion 3 returns HTTP 200 with an `unreadCount` field, confirming the notification system is operational.

8. WHEN a production deployment completes, THE Smoke_Test SHALL verify that `DELETE /api/auth/account` with the token from criterion 3 returns HTTP 200, confirming account deletion works and cleaning up the smoke test user.

9. WHEN a production deployment completes, THE Smoke_Test SHALL verify that `GET /api/admin/users` without an auth token returns HTTP 401, confirming admin route protection is active.

10. WHEN a production deployment completes, THE Smoke_Test SHALL verify that the frontend landing page (`/`) loads with HTTP 200 and the Next.js app shell is present in the response, confirming the frontend deployment is live.

---

### Requirement 10: Post-Deployment Validation Plan

**User Story:** As a platform engineer, I want a structured post-deployment validation plan covering the first hour, first day, and ongoing monitoring during rollout, so that regressions are caught and hotfixes are deployed before they affect a significant portion of users.

#### Acceptance Criteria

1. WHEN a production deployment completes, THE CI_Pipeline SHALL execute the production smoke test checklist (Requirement 9) automatically and alert the team via email if any check fails within the first 10 minutes.

2. WHILE a production deployment is active in its first hour, THE platform monitoring system SHALL alert the on-call engineer if the API error rate (HTTP 5xx responses) exceeds 5% over any 5-minute window, as defined in the deployment infrastructure blueprint.

3. WHILE a production deployment is active in its first hour, THE platform monitoring system SHALL alert the on-call engineer if the `/api/health` endpoint returns non-200 for two consecutive 1-minute uptime checks.

4. WHILE a production deployment is active in its first hour, THE platform monitoring system SHALL alert the on-call engineer if the Socket.io connection count drops to zero (indicating a WebSocket server failure).

5. WHEN the first day of a production deployment completes, THE platform monitoring system SHALL verify that: no new error types have appeared in the Sentry/log stream that were not present before the deployment, the MongoDB Atlas connection pool utilization has not increased by more than 50% compared to pre-deployment baseline, and the worker process heartbeat Redis key has been refreshed at least once per cron cycle.

6. WHEN the first day of a production deployment completes, THE platform monitoring system SHALL verify that at least one complete cron cycle has executed successfully — specifically that the session reminder cron, subscription expiry check, and relapse detection cron have each logged a successful execution without errors.

7. IF the error rate exceeds 10% for more than 5 minutes post-deployment, THEN THE Release_Gate SHALL trigger an automatic rollback to the previous Docker image tag, as defined in the deployment infrastructure blueprint rollback decision rules.

8. IF a critical bug is identified post-deployment that affects auth, payment, or crisis detection, THEN THE hotfix process SHALL allow a `hotfix/*` branch to bypass the manual approval gate in the CI_Pipeline and deploy directly to production after passing lint and test checks.

9. THE platform monitoring system SHALL track the following metrics during the first 24 hours post-deployment: API request rate per endpoint, p95 latency per endpoint, error rate per endpoint, active Socket.io connections, MongoDB connection pool utilization, Redis hit/miss ratio, and worker heartbeat freshness.

10. WHEN a rollback is executed, THE Smoke_Test SHALL be re-run against the rolled-back production environment within 5 minutes of the rollback completing to confirm the previous version is stable.

---

### Requirement 11: Recommended Implementation Order

**User Story:** As an engineering lead, I want a recommended implementation order for all testing and validation work, so that the highest-risk gaps are addressed first and the team has a clear sequencing plan from current state to full release readiness.

#### Acceptance Criteria

1. THE Test_Suite implementation SHALL begin with gap analysis: running all existing Phase_Test files and E2E_Suite against the current staging environment to identify which tests are failing, which are skipped, and which critical feature areas have no coverage.

2. THE Test_Suite implementation SHALL prioritize in the first phase: unit tests for `scoringLogic.js` and `crisisKeywords.js` (clinical safety), security tests for auth bypass and NoSQL injection (already in `phase6_security.test.js` — verify they pass), and the DPDP compliance tests in `phase11_compliance.test.js`.

3. THE Test_Suite implementation SHALL prioritize in the second phase: integration tests for the booking flow (slot check → booking create → payment verify), integration tests for the consent flow, and API tests for all endpoints in the critical feature test matrix (Requirement 4) that are not yet covered by existing Phase_Test files.

4. THE Test_Suite implementation SHALL prioritize in the third phase: E2E tests for the booking flow, doctor verification flow, and admin console — these are the flows least covered by the existing `01` through `08` E2E specs.

5. THE Test_Suite implementation SHALL prioritize in the fourth phase: load test execution against staging using the existing Load_Suite scripts, establishing baseline p95 measurements for all endpoints listed in the performance blueprint, and updating k6 thresholds to match the targets defined in Requirement 6.

6. THE Test_Suite implementation SHALL prioritize in the fifth phase: manual UAT execution per the checklist in Requirement 7, with particular focus on mobile, multilingual, and crisis flow validation.

7. THE Release_Gate validation SHALL be the final phase: running the complete Test_Suite against staging, verifying all release gates in Requirement 8 pass, executing the production smoke test checklist in dry-run mode against staging, and obtaining sign-off before the first production deployment.

8. WHEN all phases are complete, THE CI_Pipeline SHALL be updated to run Phase_Test files, E2E_Suite, and Load_Suite smoke test as mandatory checks on every pull request to `main`, and the production smoke test as a mandatory post-deploy step.
