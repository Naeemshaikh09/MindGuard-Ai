# Design Document — MindGuard Testing & QA Blueprint

## Overview

This document translates the MindGuard testing and QA requirements into a concrete testing architecture. It covers tooling decisions, test file structure, property-based testing design, CI/CD integration, security test execution, load test execution, release gate enforcement, production smoke test automation, and post-deployment monitoring integration.

MindGuard is a mental health platform with clinical safety obligations. The testing architecture reflects that: crisis detection, consent flows, and data isolation are first-class test concerns, not afterthoughts. The design builds exclusively on top of the existing test infrastructure — the phase1–phase12 backend test files, the 01–08 Playwright E2E specs, the k6 load scripts, and the GitHub Actions workflow in `.github/workflows/deploy.yml`.

No new architecture is introduced here. This document describes how to test the architecture that already exists.

---

## Architecture

### Test Layer Stack

The complete test suite is organized into seven layers, each with a distinct scope, tooling, and execution trigger:

```
┌─────────────────────────────────────────────────────────────────┐
│  Layer 7: Post-Deploy Monitoring (UptimeRobot / Render alerts)  │
├─────────────────────────────────────────────────────────────────┤
│  Layer 6: Production Smoke Tests (k6-smoke.js post-deploy)      │
├─────────────────────────────────────────────────────────────────┤
│  Layer 5: UAT / Manual QA Checklist (pre-release sign-off)      │
├─────────────────────────────────────────────────────────────────┤
│  Layer 4: Load & Performance Tests (k6 against staging)         │
├─────────────────────────────────────────────────────────────────┤
│  Layer 3: E2E Tests (Playwright, frontend/tests/e2e/01–08)      │
├─────────────────────────────────────────────────────────────────┤
│  Layer 2: Integration & API Tests (Jest + Supertest, phase1–12) │
├─────────────────────────────────────────────────────────────────┤
│  Layer 1: Unit Tests (Jest, pure functions + middleware)         │
└─────────────────────────────────────────────────────────────────┘
```

Each layer depends on the layers below it passing. The CI pipeline enforces this dependency order: unit and integration tests run first, then E2E, then load smoke, then post-deploy smoke.

### Execution Contexts

| Context | Layers Executed | Trigger |
|---|---|---|
| Pull Request to `main` | Layers 1–2 (unit + integration) | `pull_request` event |
| Merge to `main` | Layers 1–3 (unit + integration + E2E) | `push` to `main` |
| Pre-deploy staging gate | Layers 1–4 (all automated) | Manual or scheduled |
| Post-deploy production | Layer 6 (smoke) | Post-deploy hook |
| Pre-release sign-off | Layer 5 (UAT) | Manual |
| Ongoing production | Layer 7 (monitoring) | Continuous |

---

## Components and Interfaces

### Backend Test Files (Jest + Supertest)

All backend tests live in `backend/tests/` and run against a live backend server (`http://localhost:5000` by default, overridable via `TEST_BASE_URL` env var). They use Jest as the test runner and Supertest for HTTP assertions.

**Existing phase files and their scope:**

| File | Current Scope | Gap Areas |
|---|---|---|
| `phase1_requirements.test.js` | Feature checklist, risk register, critical path definitions | No executable assertions — documentation only |
| `phase2_functional.test.js` | Auth flows, doctor listing, assessment submission | Booking flow, consent flow, doctor verification |
| `phase4_api.test.js` | REST endpoint shapes, pagination, auth enforcement | Payment verify, chat endpoint, admin endpoints |
| `phase5_database.test.js` | MongoDB index verification, DB connection state | Health endpoint degraded state (503) |
| `phase6_security.test.js` | Auth bypass, authorization, NoSQL injection, XSS, data isolation | File upload abuse, token-in-URL, sensitive field exposure |
| `phase10_payment_notification.test.js` | Payment order creation, Razorpay signature verification | Invalid signature rejection (HTTP 400/422) |
| `phase11_compliance.test.js` | DPDP consent, account deletion, data export isolation | Consent withdrawal logging |
| `phase12_production_readiness.test.js` | Env vars, security headers, CORS, 5 production gates | — |

**New test files to be added:**

| File | Purpose |
|---|---|
| `backend/tests/unit/scoringLogic.test.js` | PBT for PHQ9/GAD7 score bands (Requirement 1.2, 1.7) |
| `backend/tests/unit/crisisKeywords.test.js` | PBT for crisis detection idempotence (Requirement 1.3, 1.8) |
| `backend/tests/unit/encrypt.test.js` | PBT for AES-256-GCM round-trip (Requirement 1.6) |
| `backend/tests/unit/waf.test.js` | Unit tests for WAF IP blocklist, rate counter, velocity check (Requirement 1.4) |
| `backend/tests/unit/sanitize.test.js` | Unit tests for NoSQL operator stripping (Requirement 1.5) |
| `backend/tests/phase3_unit.test.js` | Aggregated unit test runner for all controller happy/error paths (Requirement 1.1) |
| `backend/tests/phase7_booking_integration.test.js` | Booking flow integration: slot check → create → payment verify (Requirement 2.7) |
| `backend/tests/phase8_consent_integration.test.js` | Consent flow integration: create → retrieve (Requirement 2.8) |
| `backend/tests/phase9_smoke.test.js` | Production smoke test checklist as automated Jest suite (Requirement 9) |

### Frontend E2E Test Files (Playwright)

All E2E tests live in `frontend/tests/e2e/` and run against the full stack (frontend + backend). They use Playwright with the helpers defined in `frontend/tests/e2e/helpers.ts`.

**Existing E2E specs and their scope:**

| File | Current Scope | Gap Areas |
|---|---|---|
| `01-landing.spec.ts` | Landing page load, hero section, navigation links | — |
| `02-auth.spec.ts` | Registration, login, logout, onboarding steps | Forgot-password no-enumeration, token version invalidation |
| `03-assessment.spec.ts` | PHQ9/GAD7 submission, results display | Score band display accuracy |
| `04-doctors.spec.ts` | Doctor listing, filters, doctor profile | Unverified doctor not shown, AI match auth |
| `05-dashboard.spec.ts` | Dashboard load, mood log, analytics display | — |
| `06-chat.spec.ts` | Chat message send, AI response, crisis keyword | Free-tier limit enforcement (HTTP 429 flow) |
| `07-security.spec.ts` | XSS prevention, route protection, token security, consent UI | File upload abuse (frontend), admin route non-render |
| `08-ui-states.spec.ts` | Loading states, error states, empty states | — |

**New E2E specs to be added:**

| File | Purpose |
|---|---|
| `frontend/tests/e2e/09-booking-flow.spec.ts` | Full booking flow: slot selection → payment modal → confirmation (Requirement 4.7) |
| `frontend/tests/e2e/10-doctor-verification.spec.ts` | Doctor registration → admin approval → verified badge (Requirement 4.6) |
| `frontend/tests/e2e/11-admin-console.spec.ts` | Admin panel: user list, doctor queue, coupon management, audit log (Requirement 4.10) |
| `frontend/tests/e2e/12-reports.spec.ts` | Report generation, PDF download, data export (Requirement 4.8) |

### Load Test Files (k6)

All k6 scripts live in `backend/tests/load/`. They are run manually against staging using the k6 CLI, not via Jest.

**Existing k6 scripts:**

| File | Scenario | VU Target | Key Thresholds |
|---|---|---|---|
| `k6-smoke.js` | 1 VU, 1 min, all critical endpoints | 1 | p95 < 2000ms, error rate < 1% |
| `k6-load.js` | Ramp 100→500 VUs, 13 min total | 500 | p95 < 2000ms, p99 < 5000ms, error < 5% |
| `k6-booking-spike.js` | 50 VUs, booking flow under spike | 50 | p95 < 3000ms, no HTTP 500 |
| `k6-stress.js` | Ramp to 1000 VUs, find breaking point | 1000 | p99 < 10000ms, error < 10% |

**Missing scenarios to be added to existing scripts:**

The existing `k6-load.js` already covers login, dashboard, and doctor listing. The following scenarios need to be added as new groups within `k6-load.js` or as separate scripts:

| Scenario | Target File | Addition |
|---|---|---|
| Chat load (100 VUs, AI-bound) | `k6-load.js` new group | p95 < 5000ms, error < 2% |
| Report generation (10 VUs) | `k6-load.js` new group | p95 < 8000ms, no HTTP 500 |
| Login-only scenario (100 VUs) | Already in `k6-load.js` | Verify p95 < 1500ms threshold is set |

---

## Data Models

### Test Data Lifecycle

All automated tests that create data must clean up after themselves. The pattern used throughout the existing phase tests is:

```
beforeAll → register test user(s) → get token(s)
[tests run]
afterAll → DELETE /api/auth/account for each test user
```

This pattern must be followed in all new test files. Test users use a timestamp suffix in their `displayName` to avoid collisions across parallel runs (e.g., `sec1${Date.now().toString().slice(-7)}`).

### Test User Roles

Three test user archetypes are needed across the test suite:

| Archetype | How Created | Used In |
|---|---|---|
| Regular patient | `POST /api/auth/register` | All phase tests, E2E tests |
| Admin user | Seeded via `ADMIN_USERNAME` env var or role promotion | phase6, phase12, E2E admin specs |
| Doctor user | `POST /api/doctors/register` | phase tests for booking/verification flows |

### Score Band Definitions (for PBT generators)

The PHQ9 and GAD7 scoring functions in `backend/utils/scoringLogic.js` define these bands:

**PHQ9** (9 questions, each 0–3, total 0–27):
- 0–4: minimal / low
- 5–9: mild / moderate
- 10–14: moderate / high
- 15–19: moderately_severe / high
- 20–27: severe / critical

**GAD7** (7 questions, each 0–3, total 0–21):
- 0–4: minimal / low
- 5–9: mild / moderate
- 10–14: moderate / high
- 15–21: severe / critical

PBT generators must produce answer arrays that respect these constraints: exactly N items, each item is `{ questionIndex: i, answer: v }` where `v ∈ {0, 1, 2, 3}`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Property-based testing is applicable to this feature for the pure utility functions: `scoringLogic.js`, `crisisKeywords.js`, and `encrypt.js`. These are pure functions with well-defined input spaces and universal invariants. PBT is not applied to the API layer, CI configuration, load tests, or monitoring setup — those are covered by integration tests, smoke tests, and example-based unit tests respectively.

The PBT library to use is **fast-check** (npm package `fast-check`), which integrates natively with Jest and supports arbitrary generators for arrays, integers, strings, and records.

**Property Reflection:** After reviewing all prework candidates, the following consolidations were made:
- Requirements 1.7 and 1.2 both describe PHQ9 score invariants — they are merged into Property 1.
- Requirements 1.6 describes encrypt round-trip — this is a single property (Property 3).
- Requirements 1.8 describes crisisKeywords idempotence — this is a single property (Property 2).
- Requirements 2.3 (deletion round-trip) and 3.1 (401 without auth) are universal API properties — Properties 4 and 5.
- Requirements 5.3 (XSS) and 5.4 (NoSQL injection) are universal input validation properties — Properties 6 and 7.

### Property 1: PHQ9 and GAD7 score band invariant

*For any* valid answer array of exactly 9 items (PHQ9) or 7 items (GAD7), where each item has an `answer` value in {0, 1, 2, 3}, the scoring function SHALL return a `totalScore` within the valid range and a `severity` value that is a member of the defined severity enum.

Specifically: `scorePHQ9(answers).totalScore` must be in [0, 27] and `severity` must be one of `['minimal', 'mild', 'moderate', 'moderately_severe', 'severe']`. For GAD7: `totalScore` in [0, 21] and `severity` in `['minimal', 'mild', 'moderate', 'severe']`.

**Validates: Requirements 1.2, 1.7**

### Property 2: Crisis detection determinism

*For any* input string (including empty strings, crisis phrases, non-crisis text, and mixed-language text), calling `detectCrisis(text)` twice with the same input SHALL return identical values for `level`, `matchedKeywords`, and `requiresIntervention` on both calls.

**Validates: Requirements 1.3, 1.8**

### Property 3: Encryption round-trip

*For any* non-empty plaintext string, `decrypt(encrypt(plaintext))` SHALL return a string equal to the original `plaintext`.

**Validates: Requirements 1.6**

### Property 4: Resource deletion round-trip

*For any* resource created via an authenticated POST endpoint, after a successful DELETE of that resource, a subsequent GET request for that specific resource SHALL return HTTP 404 or HTTP 401, never HTTP 200.

**Validates: Requirements 2.3**

### Property 5: Protected endpoint authentication enforcement

*For any* endpoint in the critical feature test matrix that requires authentication, a request sent without an `Authorization` header SHALL return HTTP 401. A request sent with a malformed JWT SHALL return HTTP 401. A request sent with an expired or tampered JWT SHALL return HTTP 401.

**Validates: Requirements 3.1, 3.2, 3.3**

### Property 6: XSS payload sanitization

*For any* XSS payload string (script tags, event handler attributes, javascript: URIs) submitted to any user-facing input field (login, registration, journal, chat, search, forum), the payload SHALL NOT trigger JavaScript execution in the browser, and the stored or reflected value SHALL NOT contain executable script content.

**Validates: Requirements 5.3**

### Property 7: NoSQL operator rejection

*For any* request body or query parameter containing a MongoDB operator key (`$gt`, `$where`, `$regex`, `$ne`, `$in`, etc.), the sanitize middleware SHALL either strip the operator key from the payload or reject the request with HTTP 400, and the response SHALL NOT contain data belonging to any user other than the authenticated requester.

**Validates: Requirements 5.4**

---

## Error Handling

### Test Failure Handling in CI

When a test fails in the CI pipeline, the behavior depends on the layer:

- **Unit/integration test failure (phase1–phase12)**: The `backend-tests` CI job fails. The merge to `main` is blocked. No deployment proceeds.
- **E2E test failure (01–08 specs)**: The `e2e-tests` CI job fails. The deployment job does not run. The team is notified via GitHub Actions failure notification.
- **Load smoke test failure**: The `load-smoke` CI job fails. The deployment is blocked. The team investigates the threshold breach before re-running.
- **Post-deploy smoke test failure**: The `post-deploy-smoke` CI job fails. An alert email is sent to `ALERT_EMAIL`. The on-call engineer initiates rollback per the deployment infrastructure blueprint.

### Flaky Test Policy

Tests that depend on external services (Gemini AI, Razorpay, Daily.co) must use `expect([200, 429]).toContain(res.status)` patterns to tolerate rate limiting, as already established in `phase6_security.test.js` and `phase12_production_readiness.test.js`. Tests must never assert a specific AI response content — only that the response is non-empty and non-500.

### Test Isolation

Each test file that creates database state must clean up in `afterAll`. Tests must not depend on execution order. The `beforeAll` registration pattern used in `phase6_security.test.js` (registering two users, running tests, deleting both in `afterAll`) is the canonical pattern for all new integration test files.

---

## Testing Strategy

### Unit Testing (Layer 1)

**Tooling:** Jest (already configured in `backend/package.json`)

**New unit test files** live in `backend/tests/unit/` to separate them from the integration phase tests.

**scoringLogic.test.js** uses fast-check to generate random PHQ9 and GAD7 answer arrays. The generator produces `fc.array(fc.record({ questionIndex: fc.nat(), answer: fc.integer({ min: 0, max: 3 }) }), { minLength: 9, maxLength: 9 })` for PHQ9. Each property test runs a minimum of 100 iterations.

**crisisKeywords.test.js** uses fast-check to generate random strings via `fc.string()` and `fc.constantFrom(...CRISIS_KEYWORDS.critical)`. For each generated input, `detectCrisis` is called twice and the deterministic fields are compared.

**encrypt.test.js** uses fast-check to generate random strings via `fc.string({ minLength: 1 })`. For each string, `encrypt` then `decrypt` is called and the result is compared to the original.

**waf.test.js** uses Jest with direct function calls (not HTTP). It tests the in-memory `ipRequestCounts` map behavior: incrementing the counter, triggering the DDoS threshold, and the registration velocity check. Since `wafMiddleware` is an Express middleware function, tests use mock `req`/`res`/`next` objects.

**sanitize.test.js** uses Jest with direct function calls. It tests `sanitizeMiddleware` with mock `req` objects containing NoSQL operator keys in `req.body` and `req.query`. It verifies the middleware either strips the keys or calls `res.status(400)`.

**Tag format for PBT tests:**
```
// Feature: mindguard-testing-qa-blueprint, Property 1: PHQ9 and GAD7 score band invariant
```

### Integration and API Testing (Layer 2)

**Tooling:** Jest + Supertest (already configured)

**Extending existing phase files:** New test cases are added to existing phase files where the scope fits. New phase files are created for flows not covered by any existing file.

**phase7_booking_integration.test.js** covers the three-step booking flow: `GET /api/doctors/:id/slots` → `POST /api/bookings/create` → `POST /api/payments/verify`. It verifies that a booking is only confirmed after payment verification, and that double-booking the same slot returns HTTP 409.

**phase8_consent_integration.test.js** covers: `POST /api/consent/record` → `GET /api/consent/my`. It verifies the consent record is retrievable by the same user and not by a different user.

**phase9_smoke.test.js** implements the production smoke test checklist (Requirement 9) as a Jest test suite. It runs the 10 checks in sequence, using a dedicated smoke test user that is created and deleted within the suite. This file can be run both in dry-run mode against staging and as a post-deploy check against production.

### E2E Testing (Layer 3)

**Tooling:** Playwright (already configured in `frontend/`)

**09-booking-flow.spec.ts** tests the full booking flow from the patient perspective: navigate to a doctor profile, select a slot, open the Razorpay modal (test mode), complete a test payment, verify the booking status updates to `confirmed`. It uses the `helpers.ts` `registerViaAPI` and `setAuthToken` utilities.

**10-doctor-verification.spec.ts** tests the doctor registration and admin approval flow: doctor submits registration form, admin logs in and approves the doctor, the doctor's verified badge appears on the public listing.

**11-admin-console.spec.ts** tests the admin panel: user list loads, doctor verification queue shows pending doctors, coupon management CRUD works, audit log entries are visible.

**12-reports.spec.ts** tests report generation: authenticated user requests data export, PDF download link is returned, the downloaded file is non-empty.

### Load Testing (Layer 4)

**Tooling:** k6 (already installed, scripts in `backend/tests/load/`)

**Execution environment:** All load tests run against the staging environment, never production. The `BASE_URL` environment variable is set to the staging URL when running in CI.

**Threshold enforcement:** k6 exits with a non-zero code when any threshold is breached. The CI job treats a non-zero exit code as a failure.

**Missing scenarios** (chat load, report generation load) are added as new `group()` blocks within `k6-load.js` rather than as separate files, to keep the load test inventory manageable.

### UAT (Layer 5)

**Tooling:** Manual checklist (no automation)

**Execution:** UAT is executed by a designated tester before each major release. The checklist from Requirement 7 is tracked in a shared document or GitHub issue. Sign-off is required from the product manager before the release gate is cleared.

**UAT is not automated** because it covers subjective quality criteria (UI clarity, mobile feel, multilingual correctness, trust signals) that cannot be expressed as executable assertions.

### Production Smoke Tests (Layer 6)

**Tooling:** `phase9_smoke.test.js` (Jest + Supertest) for automated execution; `k6-smoke.js` for load-aware smoke

**Execution trigger:** The `post-deploy-smoke` CI job runs `phase9_smoke.test.js` automatically after every successful deployment to production. The job is configured with a 10-minute timeout per Requirement 8.9.

**Smoke test user lifecycle:** The smoke test creates a dedicated user (`smoke_${timestamp}`), runs all checks using that user's token, then deletes the user in the final check (criterion 9.8 — `DELETE /api/auth/account`). This ensures no test data accumulates in production.

### Post-Deployment Monitoring (Layer 7)

**Tooling:** UptimeRobot (uptime checks), Render/Railway built-in metrics (error rate, response time), Sentry (error tracking) — as defined in the deployment infrastructure blueprint.

**Alert thresholds** are configured in the monitoring platform, not in test code. The design here covers how those thresholds connect to the CI/CD pipeline.

---


## CI/CD Integration Design

### Current State of `.github/workflows/deploy.yml`

The existing workflow has two jobs:
1. `frontend` — TypeScript check + Next.js build
2. `backend` — Syntax check (requires all JS files to load without errors)

Neither job runs any tests. The workflow triggers on `push` to `main` and `pull_request` to `main`.

### Target State

The workflow needs five additional jobs. Each job is described below with its trigger condition, dependencies, and failure behavior.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  Trigger: pull_request to main                                               │
│                                                                              │
│  frontend ──┐                                                                │
│             ├──► backend-unit-tests ──► backend-integration-tests           │
│  backend  ──┘                                                                │
│                                                                              │
│  All three must pass before merge is permitted (branch protection rule)      │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│  Trigger: push to main (merge)                                               │
│                                                                              │
│  frontend ──┐                                                                │
│             ├──► backend-unit-tests ──► backend-integration-tests           │
│  backend  ──┘         │                        │                            │
│                        └────────────────────────┴──► e2e-tests              │
│                                                        │                    │
│                                                        ▼                    │
│                                                   deploy-staging            │
│                                                        │                    │
│                                                        ▼                    │
│                                                   load-smoke                │
│                                                        │                    │
│                                                        ▼                    │
│                                                   deploy-production         │
│                                                        │                    │
│                                                        ▼                    │
│                                                  post-deploy-smoke          │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Job Definitions

**`backend-unit-tests`**
- Runs on: `pull_request` and `push` to `main`
- Depends on: `backend` (syntax check)
- Working directory: `backend/`
- Command: `npx jest tests/unit/ --runInBand --forceExit`
- Environment: `NODE_ENV=test`, `JWT_SECRET=test_secret`, `ENCRYPTION_KEY=<64-hex-char test key>`, `MONGODB_URI=<test Atlas URI or in-memory>`
- Failure behavior: Blocks merge (PR) or blocks all downstream jobs (push)
- Timeout: 5 minutes

**`backend-integration-tests`**
- Runs on: `pull_request` and `push` to `main`
- Depends on: `backend-unit-tests`
- Working directory: `backend/`
- Command: `npx jest tests/phase1_requirements.test.js tests/phase2_functional.test.js tests/phase4_api.test.js tests/phase5_database.test.js tests/phase6_security.test.js tests/phase7_booking_integration.test.js tests/phase8_consent_integration.test.js tests/phase10_payment_notification.test.js tests/phase11_compliance.test.js tests/phase12_production_readiness.test.js --runInBand --forceExit`
- Environment: `TEST_BASE_URL=<staging URL>`, full env vars from GitHub Secrets
- Failure behavior: Blocks merge (PR) or blocks all downstream jobs (push)
- Timeout: 15 minutes

**`e2e-tests`**
- Runs on: `push` to `main` only (not on PRs — too slow)
- Depends on: `backend-integration-tests`
- Working directory: `frontend/`
- Command: `npx playwright test --reporter=github`
- Environment: `PLAYWRIGHT_BASE_URL=<staging frontend URL>`, `NEXT_PUBLIC_API_URL=<staging API URL>`
- Failure behavior: Blocks `deploy-staging` and all downstream jobs
- Timeout: 20 minutes

**`load-smoke`**
- Runs on: `push` to `main` only
- Depends on: `deploy-staging` (staging must be deployed first)
- Command: `k6 run --env BASE_URL=<staging API URL> backend/tests/load/k6-smoke.js`
- Failure behavior: Blocks `deploy-production`
- Timeout: 5 minutes

**`post-deploy-smoke`**
- Runs on: `push` to `main` only
- Depends on: `deploy-production`
- Working directory: `backend/`
- Command: `npx jest tests/phase9_smoke.test.js --runInBand --forceExit --testTimeout=60000`
- Environment: `TEST_BASE_URL=<production URL>`
- Failure behavior: Sends alert email to `ALERT_EMAIL` secret; does not roll back automatically (rollback is triggered by monitoring, not CI)
- Timeout: 10 minutes

### Branch Protection Rules

The following branch protection rules must be configured on the `main` branch in GitHub:

- Require status checks to pass before merging: `frontend`, `backend`, `backend-unit-tests`, `backend-integration-tests`
- Require branches to be up to date before merging: yes
- Restrict who can push to `main`: only CI service account and release managers

### Hotfix Path

Per Requirement 10.8, `hotfix/*` branches bypass the manual approval gate but still run lint and test checks. This is implemented by adding a workflow trigger:

```yaml
on:
  push:
    branches: [main, 'hotfix/*']
  pull_request:
    branches: [main]
```

Hotfix branches run `backend-unit-tests` and `backend-integration-tests` but skip `e2e-tests` and `load-smoke`. They deploy directly to production after tests pass.

---

## Security Test Execution Design

### Structure

Security tests are distributed across two existing files and one new file:

- `backend/tests/phase6_security.test.js` — backend security (auth bypass, authorization, NoSQL injection, XSS sanitization, data isolation, AI security)
- `frontend/tests/e2e/07-security.spec.ts` — frontend security (route protection, XSS in browser, token handling, consent UI)
- `backend/tests/unit/waf.test.js` — WAF middleware unit tests (new)
- `backend/tests/unit/sanitize.test.js` — sanitize middleware unit tests (new)

### Auth Bypass Tests (`phase6_security.test.js` section 6.1)

Four token states are tested for every protected endpoint:
1. No `Authorization` header → HTTP 401
2. Malformed JWT (not a valid three-part structure) → HTTP 401
3. Valid structure but wrong signature → HTTP 401
4. Expired token (past `iat` with short `exp`) → HTTP 401

The existing tests in section 6.1 cover cases 2–4. Case 1 (no header) is covered by the `phase12_production_readiness.test.js` Gate 2. Both files must be run as part of the security release gate.

### XSS Prevention Tests

**Backend layer** (`phase6_security.test.js` section 6.3): Tests that `<script>` tags and `onerror` attributes submitted in request bodies are stripped by `sanitize.js` before reaching the database. The test submits XSS payloads to registration, journal creation, and chat endpoints, then verifies the stored value does not contain executable script content.

**Frontend layer** (`07-security.spec.ts`): Tests that XSS payloads submitted to search, journal title, and vent/forum textarea fields do not trigger `dialog` events in the browser. Playwright's `page.on('dialog', ...)` listener is used to detect any `alert()` execution.

**Middleware unit layer** (`sanitize.test.js`): Tests the `sanitizeString` function directly with a table of known XSS vectors and verifies each is stripped.

### NoSQL Injection Tests

**Backend layer** (`phase6_security.test.js` section 6.3): Tests that `{ "$gt": "" }` and `{ "$where": "1==1" }` submitted as field values in login and registration bodies are rejected with HTTP 400 or HTTP 401, and that no token is returned.

**Middleware unit layer** (`sanitize.test.js`): Tests the `hasNoSQLOperator` and `sanitizeObject` functions directly. The full set of operators in `NOSQL_OPERATORS` is tested — each operator key must be stripped or cause a 400 response.

**WAF layer** (`waf.test.js`): Tests that the WAF's `BLOCKED_PATHS` patterns catch SQL injection patterns in URLs (`UNION SELECT`, `SELECT FROM`). These are tested with mock `req.originalUrl` values.

### File Upload Abuse Tests

File upload tests are added to `phase6_security.test.js` as a new section 6.7. The `backend/middleware/fileUpload.js` and `backend/routes/uploadRoutes.js` are the targets.

Four cases are tested:
1. Upload with `Content-Type: text/html` → HTTP 400 or 415
2. Upload with `Content-Type: application/javascript` → HTTP 400 or 415
3. Upload exceeding 5MB → HTTP 413
4. Upload without auth token → HTTP 401

The test uses Supertest's `.attach()` method to send multipart form data.

### Data Isolation Tests

Data isolation tests in `phase6_security.test.js` section 6.6 use two registered users (USER1 and USER2). The pattern is:
1. USER1 creates a resource (journal entry, mood log, chat session, assessment)
2. USER2 attempts to read/update/delete that resource using its ID
3. The response must be HTTP 403 or HTTP 404, never HTTP 200

The existing section 6.6 covers journal entries and mood logs. Assessment results and chat sessions need to be added.

### Sensitive Field Exposure Tests

Tests in section 6.6 verify that `GET /api/auth/me`, `GET /api/doctors`, and `GET /api/admin/users` (admin token) never return `password`, `bankDetails`, `twoFactorSecret`, or `tokenVersion` fields in any response object. The test iterates over the response body recursively to check for these field names.

### Security Release Gate

The security release gate (Requirement 8.4) is enforced by requiring all of the following to pass with zero failures before production deployment:
- `phase6_security.test.js` (all sections 6.1–6.7)
- `frontend/tests/e2e/07-security.spec.ts` (all describe blocks)
- `backend/tests/unit/waf.test.js`
- `backend/tests/unit/sanitize.test.js`

These are all included in the `backend-integration-tests` and `e2e-tests` CI jobs respectively.

---

## Load Test Execution Design

### Execution Environment

All load tests run against the staging environment. The staging URL is passed via the `BASE_URL` k6 environment variable:

```
k6 run --env BASE_URL=https://mindguard-staging.onrender.com backend/tests/load/k6-smoke.js
```

Load tests are never run against production. The `load-smoke` CI job runs only `k6-smoke.js` (1 VU, 1 min) as the release gate check. The full load test (`k6-load.js`), booking spike (`k6-booking-spike.js`), and stress test (`k6-stress.js`) are run manually by the platform engineer before major releases.

### Threshold Enforcement

k6 thresholds are defined in the `options.thresholds` object of each script. When a threshold is breached, k6 exits with code 99. The CI job treats any non-zero exit code as a failure.

**Current thresholds vs. required thresholds (Requirement 6):**

| Script | Metric | Current Threshold | Required Threshold | Status |
|---|---|---|---|---|
| `k6-smoke.js` | `http_req_duration` p95 | < 2000ms | < 2000ms | ✓ matches |
| `k6-smoke.js` | health endpoint | < 500ms (check) | < 500ms | ✓ matches |
| `k6-smoke.js` | doctors endpoint | < 1000ms (check) | < 1000ms | ✓ matches |
| `k6-smoke.js` | register endpoint | < 2000ms (check) | < 2000ms | ✓ matches |
| `k6-smoke.js` | dashboard endpoint | < 1500ms (check) | < 1500ms | ✓ matches |
| `k6-load.js` | `http_req_duration` p95 | < 2000ms | < 2000ms | ✓ matches |
| `k6-load.js` | `http_req_duration` p99 | < 5000ms | < 5000ms | ✓ matches |
| `k6-load.js` | `http_req_failed` | < 5% | < 5% | ✓ matches |
| `k6-load.js` | `login_latency` p95 | < 1500ms | < 1500ms | ✓ matches |
| `k6-load.js` | `doctor_list_latency` p95 | < 1000ms | < 1000ms | ✓ matches |
| `k6-stress.js` | `http_req_failed` | < 10% | < 10% | ✓ matches |
| `k6-load.js` | chat p95 | not set | < 5000ms | ✗ needs addition |
| `k6-load.js` | report generation p95 | not set | < 8000ms | ✗ needs addition |

The two missing thresholds are added as new `Trend` metrics and threshold entries in `k6-load.js`.

### Result Reporting

k6 outputs a summary to stdout. In CI, the `load-smoke` job captures this output and includes it in the GitHub Actions job summary using `k6 run --out json=results.json` and a summary step. For manual runs, the platform engineer reviews the terminal output and records the p95/p99 values in the release checklist.

### Booking Spike — Double-Booking Verification

The `k6-booking-spike.js` script verifies no double-booking occurs by checking that concurrent booking attempts for the same doctor slot return HTTP 409 (conflict) rather than HTTP 200 for the second attempt. The `duplicateBlocked` counter tracks how many 409 responses were received. After the test, the engineer verifies that `duplicateBlocked > 0` when multiple VUs attempted the same slot.

### Health Endpoint During Spike

Per Requirement 6.10, the `/api/health` endpoint must continue returning HTTP 200 during the booking spike. The `k6-booking-spike.js` script includes a health check in each VU iteration. If the health check fails during the spike, it indicates the event loop is blocked by background jobs (cron, worker). The `errorRate` metric captures this.

---

## Release Gate Enforcement Design

### Gate Definitions

Eight release gates are defined in Requirement 8. Each gate maps to a specific CI job or manual check:

| Gate | Requirement | Enforcement Mechanism | Blocks |
|---|---|---|---|
| Phase tests pass | 8.1 | `backend-integration-tests` CI job (zero failures) | Merge to `main` |
| E2E suite passes | 8.2 | `e2e-tests` CI job (zero failures) | `deploy-production` |
| Load smoke passes | 8.3 | `load-smoke` CI job (k6 exit code 0) | `deploy-production` |
| Security checklist passes | 8.4 | Included in `backend-integration-tests` and `e2e-tests` | `deploy-production` |
| Crisis detection passes | 8.5 | Included in `backend-integration-tests` (phase6 section 6.5) | `deploy-production` |
| DPDP compliance passes | 8.6 | Included in `backend-integration-tests` (phase11) | `deploy-production` |
| Beta features behind flags | 8.7 | Manual review in PR checklist | Merge to `main` |
| Hard blockers | 8.8 | Included in `backend-integration-tests` and `post-deploy-smoke` | `deploy-production` |
| Post-deploy smoke passes | 8.9 | `post-deploy-smoke` CI job | Deployment declared successful |

### Hard Blockers (Requirement 8.8)

The following conditions block production deployment entirely. They are verified by the `backend-integration-tests` job (pre-deploy) and the `post-deploy-smoke` job (post-deploy):

1. `/api/health` returns non-200 on staging → verified in `phase12_production_readiness.test.js` "Server Health" describe block
2. Any auth endpoint returns HTTP 500 → verified in `phase2_functional.test.js` and `phase4_api.test.js`
3. Payment verification accepts invalid Razorpay signature → verified in `phase10_payment_notification.test.js`
4. Crisis detection test fails → verified in `phase6_security.test.js` section 6.5

If any of these tests fail, the CI job fails and the `deploy-production` job does not run.

### Beta Feature Flag Gate (Requirement 8.7)

Features designated as beta (forum, peer support groups, WhatsApp notifications) must be deployed behind a feature flag. The PR checklist includes a manual item: "Confirm beta features are behind feature flags and disabled by default." This is enforced by the PR template, not by automated tests.

### Release Sign-Off Checklist

Before the `deploy-production` job is triggered, the release manager must confirm:
- [ ] All CI jobs on the merge commit are green
- [ ] UAT checklist (Requirement 7) has been completed and signed off
- [ ] Load test results (full `k6-load.js` run) have been reviewed and p95 values are within thresholds
- [ ] Security checklist has been reviewed (all `phase6_security.test.js` tests pass)
- [ ] Beta features are confirmed behind feature flags

---

## Production Smoke Test Design

### Automated Execution via `phase9_smoke.test.js`

The production smoke test checklist (Requirement 9) is implemented as a Jest test suite in `backend/tests/phase9_smoke.test.js`. The suite runs the 10 checks in sequence using a single smoke test user.

**Test sequence and mapping to Requirement 9:**

| Test | Requirement | Endpoint | Expected |
|---|---|---|---|
| Health check | 9.1 | `GET /api/health` | HTTP 200, `{ status: 'ok', dbState: 1 }` within 45s |
| Register smoke user | 9.2 | `POST /api/auth/register` | HTTP 201, JWT token present |
| Login smoke user | 9.3 | `POST /api/auth/login` | HTTP 200, `token` and `refreshToken` present |
| Dashboard API | 9.4 | `GET /api/analytics/dashboard` | HTTP 200, `user` object present |
| Chat endpoint alive | 9.5 | `POST /api/chat/send` | HTTP 200 or 429, never 500 |
| Doctor listing | 9.6 | `GET /api/doctors` | HTTP 200, `doctors` array present |
| Notifications | 9.7 | `GET /api/notifications` | HTTP 200, `unreadCount` field present |
| Delete smoke user | 9.8 | `DELETE /api/auth/account` | HTTP 200 |
| Admin route protection | 9.9 | `GET /api/admin/users` (no auth) | HTTP 401 |
| Frontend shell | 9.10 | `GET /` (frontend URL) | HTTP 200, Next.js app shell present |

**Smoke user naming:** `smoke_${Date.now().toString().slice(-8)}` — unique per run, cleaned up in test 9.8.

**Timeout configuration:** Each test has a 45-second Jest timeout (`jest.setTimeout(45000)`) to accommodate cold-start latency on Render/Railway free tier deployments.

**Failure alerting:** The `post-deploy-smoke` CI job is configured with `continue-on-error: false`. If it fails, GitHub Actions sends a failure notification. The CI job also runs a notification step that sends an email to `ALERT_EMAIL` using the existing email service pattern.

### k6-smoke.js as Secondary Smoke Check

After `phase9_smoke.test.js` passes, the `k6-smoke.js` script is optionally run against production with 1 VU for 1 minute to verify response time thresholds are met in the production environment. This is a manual step, not automated in CI, because running k6 against production creates real test users that must be cleaned up.

---

## Post-Deployment Monitoring Integration

### Monitoring Stack

Per the deployment infrastructure blueprint, MindGuard uses:
- **UptimeRobot** — uptime checks every 1 minute against `/api/health`
- **Render/Railway built-in metrics** — CPU, memory, request rate, error rate
- **Sentry** — error tracking and new error type detection
- **Redis** — worker heartbeat key freshness

### Alert Thresholds (Requirement 10)

| Metric | Threshold | Alert Target | Window |
|---|---|---|---|
| API error rate (5xx) | > 5% | On-call engineer email | 5-minute window |
| `/api/health` non-200 | 2 consecutive failures | On-call engineer email | 1-minute checks |
| Socket.io connection count | drops to 0 | On-call engineer email | Immediate |
| MongoDB connection pool | > 50% increase vs. baseline | On-call engineer email | First 24 hours |
| Worker heartbeat key | not refreshed in 1 cron cycle | On-call engineer email | Per cron schedule |

These thresholds are configured in the monitoring platform (UptimeRobot alert contacts, Render alert rules), not in test code. The design here defines what the thresholds should be; the deployment infrastructure blueprint defines how they are configured.

### First-Hour Monitoring Protocol

During the first hour after a production deployment:

1. The on-call engineer monitors the Render/Railway dashboard for error rate spikes.
2. UptimeRobot sends an alert if `/api/health` fails two consecutive 1-minute checks.
3. The Socket.io connection count is monitored via the server's `/api/health` response (which includes `socketConnections` if implemented) or via Render metrics.
4. If the error rate exceeds 10% for more than 5 minutes, the rollback procedure from the deployment infrastructure blueprint is initiated.

### First-Day Monitoring Protocol

After 24 hours:

1. Sentry is reviewed for new error types not present before the deployment. New error types are triaged and either hotfixed or accepted as known issues.
2. MongoDB Atlas connection pool utilization is compared to the pre-deployment baseline. A > 50% increase triggers investigation.
3. The cron job execution log is reviewed to confirm session reminder, subscription expiry check, and relapse detection crons have each completed at least one successful cycle.

### Rollback Integration

Per Requirement 10.7, if the error rate exceeds 10% for more than 5 minutes, an automatic rollback to the previous Docker image tag is triggered. After rollback:

1. The `post-deploy-smoke` job (`phase9_smoke.test.js`) is re-run against the rolled-back production environment within 5 minutes.
2. If the smoke test passes, the rollback is declared successful and the on-call engineer is notified.
3. If the smoke test fails on the rolled-back version, the incident is escalated.

### Cron Job Health Verification

The worker heartbeat Redis key (set by `backend/utils/cronJobs.js` on each successful cron cycle) is checked by the monitoring system. If the key has not been refreshed within the expected cron interval (e.g., 1 hour for the session reminder cron), an alert is sent. This is the mechanism for Requirement 10.6 — verifying that at least one complete cron cycle has executed successfully on the first day.

---

## Appendix: Test File Inventory

### Backend Tests

```
backend/tests/
├── unit/                          (new directory)
│   ├── scoringLogic.test.js       (new — PBT, Properties 1)
│   ├── crisisKeywords.test.js     (new — PBT, Property 2)
│   ├── encrypt.test.js            (new — PBT, Property 3)
│   ├── waf.test.js                (new — unit, middleware)
│   └── sanitize.test.js           (new — unit, middleware)
├── phase1_requirements.test.js    (existing)
├── phase2_functional.test.js      (existing — extend with booking/consent gaps)
├── phase3_unit.test.js            (new — controller happy/error paths)
├── phase4_api.test.js             (existing — extend with payment/chat/admin)
├── phase5_database.test.js        (existing — extend with 503 degraded state)
├── phase6_security.test.js        (existing — extend with file upload, sensitive fields)
├── phase7_booking_integration.test.js  (new)
├── phase8_consent_integration.test.js  (new)
├── phase9_smoke.test.js           (new — production smoke checklist)
├── phase10_payment_notification.test.js (existing)
├── phase11_compliance.test.js     (existing)
├── phase12_production_readiness.test.js (existing)
└── load/
    ├── k6-smoke.js                (existing)
    ├── k6-load.js                 (existing — extend with chat + report groups)
    ├── k6-booking-spike.js        (existing)
    └── k6-stress.js               (existing)
```

### Frontend E2E Tests

```
frontend/tests/e2e/
├── helpers.ts                     (existing)
├── 01-landing.spec.ts             (existing)
├── 02-auth.spec.ts                (existing)
├── 03-assessment.spec.ts          (existing)
├── 04-doctors.spec.ts             (existing)
├── 05-dashboard.spec.ts           (existing)
├── 06-chat.spec.ts                (existing)
├── 07-security.spec.ts            (existing)
├── 08-ui-states.spec.ts           (existing)
├── 09-booking-flow.spec.ts        (new)
├── 10-doctor-verification.spec.ts (new)
├── 11-admin-console.spec.ts       (new)
└── 12-reports.spec.ts             (new)
```

### Naming Conventions

- Backend unit tests: `{moduleName}.test.js` in `backend/tests/unit/`
- Backend integration/API tests: `phase{N}_{description}.test.js` in `backend/tests/`
- E2E tests: `{NN}-{feature}.spec.ts` in `frontend/tests/e2e/`
- Load tests: `k6-{scenario}.js` in `backend/tests/load/`
- All test files use the same Jest config defined in `backend/package.json`
- PBT tests include a comment tag: `// Feature: mindguard-testing-qa-blueprint, Property {N}: {property_text}`
