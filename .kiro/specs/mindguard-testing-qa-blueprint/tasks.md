# Implementation Plan: MindGuard Testing & QA Blueprint

## Overview

Implement the full testing architecture defined in the design document, working through seven phases in priority order. All tasks produce test files, extend existing test files, update the CI/CD workflow, or add load test scenarios. No product feature code is changed.

Language: JavaScript (Jest + Supertest for backend), TypeScript (Playwright for E2E), JavaScript (k6 for load tests).

## Tasks

- [ ] 1. Phase 1 — Gap Analysis and Clinical Safety Tests

  - [ ] 1.1 Run existing test suite against staging to identify failures
    - Execute `npm run test:all` against staging (`TEST_BASE_URL=<staging>`) and record which phase tests fail or are skipped
    - Execute `npx playwright test` against staging and record which E2E specs fail
    - Document gaps in a checklist comment — this informs which extensions in later tasks are highest priority
    - _Requirements: 11.1_

  - [ ] 1.2 Create `backend/tests/unit/` directory and add `scoringLogic.test.js`
    - Create the `backend/tests/unit/` directory
    - Add `fast-check` to `backend/package.json` devDependencies
    - Write `scoringLogic.test.js` importing `scoringLogic.js` from `backend/utils/`
    - Include example-based tests: each PHQ9 score band boundary (0, 4, 5, 9, 10, 14, 15, 19, 20, 27) maps to the correct `severity` string
    - Include example-based tests: each GAD7 score band boundary (0, 4, 5, 9, 10, 14, 15, 21) maps to the correct `severity` string
    - _Requirements: 1.2, 1.7_

  - [ ]* 1.3 Write property test for PHQ9/GAD7 score band invariant (Property 1)
    - **Property 1: PHQ9 and GAD7 score band invariant**
    - Use `fc.array(fc.record({ questionIndex: fc.nat(), answer: fc.integer({ min: 0, max: 3 }) }), { minLength: 9, maxLength: 9 })` to generate PHQ9 inputs
    - Assert `totalScore` ∈ [0, 27] and `severity` ∈ `['minimal', 'mild', 'moderate', 'moderately_severe', 'severe']` for every generated input
    - Use equivalent generator with `minLength: 7, maxLength: 7` for GAD7; assert `totalScore` ∈ [0, 21] and `severity` ∈ `['minimal', 'mild', 'moderate', 'severe']`
    - Run minimum 100 iterations (`numRuns: 100`)
    - Add comment tag: `// Feature: mindguard-testing-qa-blueprint, Property 1: PHQ9 and GAD7 score band invariant`
    - **Validates: Requirements 1.2, 1.7**

  - [ ] 1.4 Create `backend/tests/unit/crisisKeywords.test.js`
    - Import `crisisKeywords.js` from `backend/utils/`
    - Write example-based tests: each defined crisis phrase returns `detected: true` and `requiresIntervention: true`
    - Write example-based tests: non-crisis strings ("I am feeling happy", "hello", "") return `detected: false`
    - _Requirements: 1.3, 1.8_

  - [ ]* 1.5 Write property test for crisis detection determinism (Property 2)
    - **Property 2: Crisis detection determinism**
    - Use `fc.string()` and `fc.constantFrom(...CRISIS_KEYWORDS.critical)` to generate inputs
    - For each generated input, call `detectCrisis(text)` twice and assert `level`, `matchedKeywords`, and `requiresIntervention` are identical on both calls
    - Add comment tag: `// Feature: mindguard-testing-qa-blueprint, Property 2: Crisis detection determinism`
    - **Validates: Requirements 1.3, 1.8**

  - [ ] 1.6 Create `backend/tests/unit/encrypt.test.js`
    - Import `encrypt.js` from `backend/utils/`
    - Write example-based tests: known plaintext strings encrypt and decrypt back to the original value
    - Write example-based tests: two encryptions of the same plaintext produce different ciphertext (non-deterministic IV)
    - _Requirements: 1.6_

  - [ ]* 1.7 Write property test for encryption round-trip (Property 3)
    - **Property 3: Encryption round-trip**
    - Use `fc.string({ minLength: 1 })` to generate arbitrary non-empty plaintext strings
    - Assert `decrypt(encrypt(plaintext)) === plaintext` for every generated input
    - Add comment tag: `// Feature: mindguard-testing-qa-blueprint, Property 3: Encryption round-trip`
    - **Validates: Requirements 1.6**

  - [ ] 1.8 Create `backend/tests/unit/waf.test.js`
    - Import `waf.js` from `backend/middleware/`
    - Write unit tests using mock `req`/`res`/`next` objects (no HTTP server needed)
    - Test IP blocklist enforcement: a request from a blocked IP calls `res.status(403)` and does not call `next()`
    - Test rate limit counter increment: successive requests from the same IP increment the `ipRequestCounts` map
    - Test DDoS velocity threshold: when request count exceeds the threshold, the middleware blocks the request
    - Test `BLOCKED_PATHS` patterns: URLs containing `UNION SELECT` and `SELECT FROM` are blocked
    - _Requirements: 1.4_

  - [ ] 1.9 Create `backend/tests/unit/sanitize.test.js`
    - Import `sanitize.js` from `backend/middleware/`
    - Write unit tests using mock `req`/`res`/`next` objects
    - Test that `$gt`, `$where`, `$regex`, `$ne`, `$in` keys in `req.body` are stripped or cause `res.status(400)`
    - Test that the same operators in `req.query` are stripped or cause `res.status(400)`
    - Test that clean request bodies pass through unchanged and `next()` is called
    - _Requirements: 1.5_

  - [ ] 1.10 Verify `phase6_security.test.js` passes (auth bypass, NoSQL injection, crisis detection)
    - Run `npm run test:phase6` against staging and confirm sections 6.1, 6.3, and 6.5 pass with zero failures
    - Fix any test setup issues (token registration failures, BASE_URL config) without changing test assertions
    - _Requirements: 5.1, 5.4, 8.5_

  - [ ] 1.11 Verify `phase11_compliance.test.js` passes (DPDP consent, account deletion, data export)
    - Run `npm run test:phase11` against staging and confirm all tests pass with zero failures
    - Fix any test setup issues without changing test assertions
    - _Requirements: 8.6_

  - [ ] 1.12 Checkpoint — Phase 1 complete
    - Ensure all unit tests in `backend/tests/unit/` pass: `npx jest tests/unit/ --runInBand --forceExit`
    - Ensure `phase6_security.test.js` and `phase11_compliance.test.js` pass against staging
    - Ask the user if questions arise before proceeding to Phase 2

- [ ] 2. Phase 2 — Integration Tests for Critical Flows

  - [ ] 2.1 Create `backend/tests/phase7_booking_integration.test.js`
    - Register a test patient user and a test doctor (or use a seeded verified doctor) in `beforeAll`
    - Test slot availability: `GET /api/doctors/:id/slots` returns available slots for a verified doctor
    - Test booking creation: `POST /api/bookings/create` with valid `doctorId`, `date`, `time` returns HTTP 201 and a booking in `pending` status
    - Test that booking status is `pending` (not `confirmed`) before payment verification
    - Test double-booking prevention: a second `POST /api/bookings/create` for the same doctor/date/time returns HTTP 409 or HTTP 400
    - Test that a patient cannot access another patient's booking: `GET /api/bookings/:id` with user2 token returns HTTP 403 or 404
    - Clean up all created resources in `afterAll`
    - _Requirements: 2.7, 4.7_

  - [ ] 2.2 Create `backend/tests/phase8_consent_integration.test.js`
    - Register two test users (user1, user2) in `beforeAll`
    - Test consent creation: `POST /api/consent/record` with user1 token returns HTTP 200 or 201
    - Test consent retrieval: `GET /api/consent/my` with user1 token returns the consent record created above
    - Test cross-user isolation: `GET /api/consent/my` with user2 token does not return user1's consent records
    - Clean up both users in `afterAll`
    - _Requirements: 2.8_

  - [ ] 2.3 Extend `phase2_functional.test.js` with booking flow and doctor verification gaps
    - Add test: a doctor with `verificationStatus !== 'approved'` does not appear in `GET /api/doctors` response
    - Add test: `PUT /api/admin/doctors/:id/verify` (admin token) updates the doctor's verification status
    - Add test: verification status change creates an entry in `AuditLog` (verify via admin audit log endpoint)
    - Add test: a patient cannot book a doctor with `verificationStatus !== 'approved'`
    - _Requirements: 4.6_

  - [ ] 2.4 Extend `phase4_api.test.js` with payment, chat, and admin endpoint gaps
    - Add test: `POST /api/payments/verify` with an invalid Razorpay signature returns HTTP 400 or 422 and `success: false`, never HTTP 200
    - Add test: `POST /api/chat/send` with a valid auth token and non-empty `message` returns HTTP 200 with `aiResponse.content` string, never HTTP 500
    - Add test: `GET /api/admin/users` with a non-admin token returns HTTP 403
    - Add test: `GET /api/admin/crisis-alerts` with a non-admin token returns HTTP 403
    - _Requirements: 3.9, 3.10, 4.10_

  - [ ] 2.5 Extend `phase5_database.test.js` with health endpoint degraded state test
    - Add test: when the database connection is unavailable (simulate by temporarily using an invalid URI or mocking `mongoose.connection.readyState`), `GET /api/health` returns HTTP 503 with `{ status: 'degraded' }` rather than HTTP 500 or a crash
    - Use Jest module mocking or a test-only endpoint to simulate the degraded state without affecting other tests
    - _Requirements: 2.6_

  - [ ] 2.6 Extend `phase6_security.test.js` with file upload abuse tests (section 6.7)
    - Add a new `describe('6.7 File Upload Abuse', ...)` block
    - Test: upload with `Content-Type: text/html` returns HTTP 400 or 415
    - Test: upload with `Content-Type: application/javascript` returns HTTP 400 or 415
    - Test: upload exceeding 5MB returns HTTP 413
    - Test: upload without auth token returns HTTP 401
    - Use Supertest's `.attach()` method for multipart form data
    - _Requirements: 5.5_

  - [ ] 2.7 Extend `phase6_security.test.js` with sensitive field exposure tests
    - Add tests to section 6.6: verify `GET /api/auth/me` response never contains `password`, `bankDetails`, `twoFactorSecret`, or `tokenVersion` fields
    - Add tests: verify `GET /api/doctors` response objects never contain `password` or `bankDetails` (already partially covered — extend to also check `twoFactorSecret`)
    - Implement a recursive field-check helper that walks the response body and asserts none of the forbidden field names are present
    - _Requirements: 5.10_

  - [ ] 2.8 Checkpoint — Phase 2 complete
    - Run `npx jest tests/phase7_booking_integration.test.js tests/phase8_consent_integration.test.js tests/phase2_functional.test.js tests/phase4_api.test.js tests/phase5_database.test.js tests/phase6_security.test.js --runInBand --forceExit` against staging
    - Ensure all tests pass with zero failures
    - Ask the user if questions arise before proceeding to Phase 3

- [ ] 3. Phase 3 — New E2E Tests

  - [ ] 3.1 Create `frontend/tests/e2e/09-booking-flow.spec.ts`
    - Use `registerViaAPI` and `setAuthToken` helpers from `helpers.ts`
    - Test: navigate to a verified doctor's profile page, select an available slot
    - Test: the Razorpay payment modal opens when the booking button is clicked (test mode)
    - Test: after a test payment completes, the booking status updates to `confirmed` on the bookings page
    - Test: a patient cannot navigate to another patient's booking detail URL (redirected or shown 403)
    - Clean up the test user via API in `afterAll`
    - _Requirements: 4.7_

  - [ ] 3.2 Create `frontend/tests/e2e/10-doctor-verification.spec.ts`
    - Test: a doctor submits the registration form with all required fields; the form submits successfully
    - Test: the newly registered doctor does not appear in the public doctor listing (status is `pending`)
    - Test: an admin user logs in, navigates to the doctor verification queue, and approves the doctor
    - Test: after approval, the doctor appears in the public listing with a verified badge
    - _Requirements: 4.6_

  - [ ] 3.3 Create `frontend/tests/e2e/11-admin-console.spec.ts`
    - Test: admin user logs in and the admin panel (`/admin`) loads the user list with at least one entry
    - Test: the doctor verification queue shows pending doctors
    - Test: admin can create a coupon via the coupon management UI and it appears in the coupon list
    - Test: admin actions (doctor approval, coupon creation) appear in the audit log
    - Test: a non-admin user navigating to `/admin` is redirected or sees no admin UI
    - _Requirements: 4.10_

  - [ ] 3.4 Create `frontend/tests/e2e/12-reports.spec.ts`
    - Test: authenticated user navigates to the report/export page and requests data export
    - Test: `GET /api/export/my-data` returns HTTP 200 with the authenticated user's data and no other user's data
    - Test: PDF report generation completes without HTTP 500 and returns a non-empty response
    - Test: the report download endpoint returns HTTP 401 when accessed without authentication
    - _Requirements: 4.8_

  - [ ] 3.5 Checkpoint — Phase 3 complete
    - Run `npx playwright test frontend/tests/e2e/09-booking-flow.spec.ts frontend/tests/e2e/10-doctor-verification.spec.ts frontend/tests/e2e/11-admin-console.spec.ts frontend/tests/e2e/12-reports.spec.ts` against staging
    - Ensure all new E2E specs pass with zero failures
    - Ask the user if questions arise before proceeding to Phase 4

- [ ] 4. Phase 4 — Load Test Updates

  - [ ] 4.1 Add chat load scenario group to `backend/tests/load/k6-load.js`
    - Add a new `Trend` metric: `const chatLoadLatency = new Trend('chat_load_latency');`
    - Add a new `group('Chat Endpoint', ...)` block that sends `POST /api/chat/send` with a pre-registered user token and a non-empty message
    - Add threshold entry: `'chat_load_latency': ['p(95)<5000']` and `http_req_failed` for chat group `< 2%`
    - The group runs at 100 VUs during the sustained load stage
    - _Requirements: 6.8_

  - [ ] 4.2 Add report generation load scenario group to `backend/tests/load/k6-load.js`
    - Add a new `Trend` metric: `const reportLatency = new Trend('report_latency');`
    - Add a new `group('Report Generation', ...)` block that sends `GET /api/export/my-data` with a pre-registered user token
    - Add threshold entry: `'report_latency': ['p(95)<8000']` and assert no HTTP 500 responses
    - The group runs at 10 VUs (lower concurrency per Requirement 6.9)
    - _Requirements: 6.9_

  - [ ]* 4.3 Run full `k6-load.js` against staging and record baseline p95 values
    - Run: `k6 run --env BASE_URL=<staging-url> backend/tests/load/k6-load.js`
    - Record p95 values for: login, dashboard, doctor listing, chat, report generation
    - Confirm all thresholds pass (k6 exit code 0)
    - Document baseline values in a comment at the top of `k6-load.js`
    - _Requirements: 6.2, 11.5_

  - [ ]* 4.4 Run `k6-booking-spike.js` against staging and verify no double-booking
    - Run: `k6 run --env BASE_URL=<staging-url> backend/tests/load/k6-booking-spike.js`
    - Verify the `duplicateBlocked` counter is > 0 (concurrent booking attempts for the same slot returned HTTP 409)
    - Verify the `/api/health` endpoint continued returning HTTP 200 during the spike (event loop not blocked)
    - _Requirements: 6.3, 6.10_

  - [ ] 4.5 Checkpoint — Phase 4 complete
    - Confirm `k6-load.js` includes both new scenario groups and all thresholds are defined
    - Ask the user if questions arise before proceeding to Phase 5

- [ ] 5. Phase 5 — Manual UAT Execution

  - [ ]* 5.1 Execute UAT: patient onboarding flow
    - A real or representative patient user completes: consent → avatar selection → password setup → first assessment → dashboard
    - Confirm the flow is understandable without external guidance
    - Sign off in the UAT checklist document
    - _Requirements: 7.1_

  - [ ]* 5.2 Execute UAT: mobile testing (iOS Safari + Android Chrome)
    - Verify bottom navigation is tappable with no mis-tap on adjacent items
    - Verify chat input is not obscured by the mobile keyboard
    - Verify dashboard renders without horizontal scroll
    - _Requirements: 7.2_

  - [ ]* 5.3 Execute UAT: multilingual testing (Hindi/Marathi language switcher, Hinglish chat)
    - Verify language switcher changes UI text to Hindi or Marathi
    - Verify AI chat accepts and responds to Hinglish input
    - Verify no UI element displays untranslated English keys (e.g., raw `t('key.name')` strings)
    - _Requirements: 7.3_

  - [ ]* 5.4 Execute UAT: doctor use case
    - Representative doctor user verifies: registration form accepts all required documents, doctor dashboard displays upcoming sessions and earnings correctly, doctor can view patient intake forms for confirmed bookings
    - _Requirements: 7.4_

  - [ ]* 5.5 Execute UAT: admin use case
    - Admin user verifies: admin panel loads user list, doctor verification queue shows pending doctors, approving a doctor updates their verified badge on the public listing, audit log records the approval action
    - _Requirements: 7.5_

  - [ ]* 5.6 Execute UAT: trust and privacy validation
    - Verify consent checkboxes in onboarding are clearly labeled with plain-language descriptions
    - Verify privacy settings page allows toggling of all consent types
    - Verify account deletion flow displays a clear confirmation message before executing deletion
    - _Requirements: 7.6_

  - [ ]* 5.7 Execute UAT: crisis flow validation
    - Type a crisis phrase in the AI chat and verify a response containing helpline numbers appears within 10 seconds
    - Verify the crisis response does not contain any content that could be interpreted as harmful
    - _Requirements: 7.7_

  - [ ]* 5.8 Execute UAT: payment flow in test mode
    - Verify Razorpay payment modal opens correctly
    - Complete a test payment and verify booking status updates to `confirmed`
    - Verify a failed test payment leaves the booking in `pending` status with an appropriate error message
    - _Requirements: 7.8_

- [ ] 6. Phase 6 — Production Smoke Test

  - [ ] 6.1 Create `backend/tests/phase9_smoke.test.js`
    - Set `jest.setTimeout(45000)` at the top of the file to accommodate cold-start latency
    - Use a single smoke user named `smoke_${Date.now().toString().slice(-8)}` created in the first test and deleted in test 9.8
    - Implement all 10 checks in sequence per the design document's smoke test table:
      - Check 9.1: `GET /api/health` → HTTP 200, `{ status: 'ok', dbState: 1 }`
      - Check 9.2: `POST /api/auth/register` → HTTP 201, JWT token present
      - Check 9.3: `POST /api/auth/login` → HTTP 200, `token` and `refreshToken` present
      - Check 9.4: `GET /api/analytics/dashboard` → HTTP 200, `user` object present
      - Check 9.5: `POST /api/chat/send` → HTTP 200 or 429, never 500
      - Check 9.6: `GET /api/doctors` → HTTP 200, `doctors` array present
      - Check 9.7: `GET /api/notifications` → HTTP 200, `unreadCount` field present
      - Check 9.8: `DELETE /api/auth/account` → HTTP 200 (also cleans up smoke user)
      - Check 9.9: `GET /api/admin/users` (no auth) → HTTP 401
      - Check 9.10: `GET /` (frontend URL via `FRONTEND_URL` env var) → HTTP 200, Next.js app shell present
    - _Requirements: 9.1–9.10, 8.9_

  - [ ] 6.2 Checkpoint — Phase 6 complete
    - Run `npx jest tests/phase9_smoke.test.js --runInBand --forceExit --testTimeout=60000` against staging
    - Confirm all 10 smoke checks pass
    - Ask the user if questions arise before proceeding to Phase 7

- [ ] 7. Phase 7 — CI/CD Pipeline Updates

  - [ ] 7.1 Add `fast-check` dependency to `backend/package.json`
    - Add `"fast-check": "^3.x.x"` to `devDependencies` in `backend/package.json`
    - Run `npm install` in `backend/` to update `package-lock.json`
    - Verify `npx jest tests/unit/ --runInBand --forceExit` still passes after the install
    - _Requirements: 8.1_

  - [ ] 7.2 Add `backend-unit-tests` job to `.github/workflows/deploy.yml`
    - Add a new job `backend-unit-tests` that depends on `backend`
    - Working directory: `backend/`
    - Command: `npx jest tests/unit/ --runInBand --forceExit`
    - Environment variables: `NODE_ENV: test`, `JWT_SECRET: test_secret_for_ci_only`, `ENCRYPTION_KEY` from secrets
    - Runs on both `pull_request` and `push` to `main`
    - Timeout: 5 minutes
    - _Requirements: 8.1, 11.8_

  - [ ] 7.3 Add `backend-integration-tests` job to `.github/workflows/deploy.yml`
    - Add a new job `backend-integration-tests` that depends on `backend-unit-tests`
    - Working directory: `backend/`
    - Command: `npx jest tests/phase1_requirements.test.js tests/phase2_functional.test.js tests/phase4_api.test.js tests/phase5_database.test.js tests/phase6_security.test.js tests/phase7_booking_integration.test.js tests/phase8_consent_integration.test.js tests/phase10_payment_notification.test.js tests/phase11_compliance.test.js tests/phase12_production_readiness.test.js --runInBand --forceExit`
    - Environment variables: `TEST_BASE_URL` from secrets, full env vars from GitHub Secrets
    - Runs on both `pull_request` and `push` to `main`
    - Timeout: 15 minutes
    - _Requirements: 8.1, 11.8_

  - [ ] 7.4 Add `e2e-tests` job to `.github/workflows/deploy.yml`
    - Add a new job `e2e-tests` that depends on `backend-integration-tests`
    - Working directory: `frontend/`
    - Install Playwright browsers: `npx playwright install --with-deps chromium`
    - Command: `npx playwright test --reporter=github`
    - Environment variables: `PLAYWRIGHT_BASE_URL` and `NEXT_PUBLIC_API_URL` from secrets
    - Runs on `push` to `main` only (not on PRs)
    - Timeout: 20 minutes
    - _Requirements: 8.2, 11.8_

  - [ ] 7.5 Add `load-smoke` job to `.github/workflows/deploy.yml`
    - Add a new job `load-smoke` that depends on a `deploy-staging` job (or `e2e-tests` if staging deploy is handled separately)
    - Install k6: `sudo apt-get install k6` or use the `grafana/k6-action`
    - Command: `k6 run --env BASE_URL=${{ secrets.STAGING_API_URL }} backend/tests/load/k6-smoke.js`
    - Runs on `push` to `main` only
    - Timeout: 5 minutes
    - _Requirements: 8.3, 11.8_

  - [ ] 7.6 Add `post-deploy-smoke` job to `.github/workflows/deploy.yml`
    - Add a new job `post-deploy-smoke` that depends on a `deploy-production` job
    - Working directory: `backend/`
    - Command: `npx jest tests/phase9_smoke.test.js --runInBand --forceExit --testTimeout=60000`
    - Environment variables: `TEST_BASE_URL: ${{ secrets.PRODUCTION_API_URL }}`, `FRONTEND_URL: ${{ secrets.PRODUCTION_FRONTEND_URL }}`
    - Set `continue-on-error: false` so failure sends a GitHub Actions failure notification
    - Runs on `push` to `main` only
    - Timeout: 10 minutes
    - _Requirements: 8.9, 10.1_

  - [ ] 7.7 Add `hotfix/*` branch trigger to `.github/workflows/deploy.yml`
    - Update the `on.push.branches` list to include `'hotfix/*'`
    - Hotfix branches run `backend-unit-tests` and `backend-integration-tests` but skip `e2e-tests` and `load-smoke`
    - Add a condition `if: github.ref == 'refs/heads/main'` to the `e2e-tests` and `load-smoke` jobs
    - _Requirements: 10.8_

  - [ ] 7.8 Configure branch protection rules on `main` branch
    - In GitHub repository settings → Branches → Branch protection rules for `main`:
      - Enable "Require status checks to pass before merging"
      - Add required status checks: `frontend`, `backend`, `backend-unit-tests`, `backend-integration-tests`
      - Enable "Require branches to be up to date before merging"
    - Document the required steps in a comment block at the top of `deploy.yml`
    - _Requirements: 8.1, 8.2_

  - [ ] 7.9 Final checkpoint — All phases complete
    - Run the complete test suite: `npm run test:all` against staging
    - Run new E2E specs: `npx playwright test` against staging
    - Confirm all CI jobs in `.github/workflows/deploy.yml` are syntactically valid (push a test PR)
    - Confirm `phase9_smoke.test.js` passes against staging in dry-run mode
    - Obtain release sign-off before first production deployment
    - Ask the user if questions arise

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP delivery
- UAT tasks (5.1–5.8) require human execution and cannot be automated — they are all marked optional
- Load test execution tasks (4.3, 4.4) require manual k6 runs against staging — marked optional
- Property test tasks (1.3, 1.5, 1.7) require `fast-check` — add the dependency in task 7.1 before running them, or add it as part of task 1.2
- All new backend test files follow the `beforeAll` registration / `afterAll` cleanup pattern from `phase6_security.test.js`
- PBT tests include the comment tag `// Feature: mindguard-testing-qa-blueprint, Property N: ...` per the design naming convention
- The `phase9_smoke.test.js` smoke user is self-cleaning — it deletes itself in check 9.8, so no test data accumulates in production
