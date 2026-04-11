# MindGuard â€” Module-Wise Implementation Plan

> Scope: Module-by-module execution guide only.
> No code generation. No architecture rewrite. No deployment rewrite.
> Derived from: MASTER-EXECUTION-ROADMAP, technical-execution-plan, api-route-contract-blueprint,
> frontend-route-page-component-map, worker-queue-job-architecture, all .kiro specs.

---

## How to Read This Document

Each module section follows the same structure:
1. Purpose
2. Core backend parts
3. Core frontend parts
4. API dependencies
5. Build order
6. MVP status
7. Testing expectations
8. Delivery outcome
9. Recommended implementation owner split

Modules are ordered by build dependency, not alphabetically.

---

## MODULE 1 â€” Auth

### 1. Purpose
Handles all user and doctor identity: registration, login, token lifecycle, OTP, 2FA, password reset, session invalidation, and account deletion. This is the security foundation every other module depends on.

### 2. Core Backend Parts

Routes:
- POST /api/auth/register, /login, /google, /refresh, /logout
- POST /api/auth/send-otp, /verify-otp
- POST /api/auth/verify-email/request, /verify-email/confirm
- POST /api/auth/forgot-password, /reset-password
- GET/PUT /api/auth/me, /profile, /privacy, /activity
- DELETE /api/auth/account
- POST /api/doctor-auth/register-auth, /setup-password, /login, /refresh, /logout
- POST /api/doctor-auth/2fa/setup, /2fa/verify, /forgot-password, /reset-password

Controllers/Services:
- authController.js â€” register, login, OTP, refresh, logout, privacy, account deletion
- doctorAuthController.js â€” doctor register, login, lockout, 2FA enforcement
- twoFactorController.js â€” TOTP setup and verify
- authMiddleware.js â€” protect(), requireVerifiedDoctor(), requireAdminRole(), autoAuditLog()

Models/Collections:
- User (tokenVersion, twoFactorEnabled, twoFactorSecret, deletedAt, onboardingCompleted)
- Doctor (verificationStatus, isVerified, twoFactorEnabled, loginAttempts, lockoutUntil)
- AuditLog (action, userId, adminId, severity, affectedResourceType, ip, createdAt)

Worker Jobs Involved:
- send-welcome-email (event-driven on registration)
- OTP delivery is inline (acceptable for UX â€” sub-50ms path)

Security Concerns:
- JWT access token must be 15 minutes (not 7 days â€” critical gap)
- OTP storage must be Redis-backed (otp:{phone}, TTL 600s) â€” not in-process Map
- Refresh token hashes stored in Redis, deleted on logout
- devOTP must be gated behind NODE_ENV !== 'production'
- tokenVersion embedded in all JWTs; AuditLog on mismatch
- Doctor login lockout: 5 attempts â†’ 30-min Redis lockout + email alert
- Admin accounts: mandatory 2FA + 8-hour inactivity timeout
- Approved doctors: mandatory 2FA before accessing patient data
- requireVerifiedDoctor middleware gates all patient-data routes

### 3. Core Frontend Parts

Pages/Routes:
- /login â€” user email/password + Google OAuth + 2FA same-page transition
- /signup â€” registration + email verification
- /doctor-login â€” doctor auth entry point
- /doctors/register â€” doctor multi-step registration
- /forgot-password â€” OTP-based password reset

Layouts:
- AuthLayout (centered card, no sidebar, redirect if already authenticated)

Shared Components:
- AuthGuard (components/auth/AuthGuard.tsx) â€” wraps all protected routes
- TwoFactorSetup (components/settings/TwoFactorSetup.tsx) â€” also used in settings
- ConsentGate (components/onboarding/ConsentGate.tsx) â€” consent on registration

State/Hooks:
- useAuth.ts â€” auth state, token refresh, session expiry handling
- AuthContext.tsx â€” global user/doctor session context
- Silent token refresh on 401 (interceptor in lib/api.ts)

Loading/Empty/Error States:
- Login: inline field-level errors (not toast), loading spinner on submit button
- 2FA: same-page transition (no redirect), 6-digit input with auto-submit
- Forgot password: step-by-step inline flow, no page reload between steps
- Doctor registration: multi-step with progress restoration on reload

### 4. API Dependencies
- POST /api/auth/login â†’ returns accessToken + requiresTwoFactor flag
- POST /api/auth/refresh â†’ silent background call on 401
- GET /api/auth/me â†’ populates AuthContext on app load
- POST /api/doctor-auth/login â†’ separate token, separate context

### 5. Build Order
1. utils/redisClient.js (unblocks everything)
2. JWT lifetime reduction + generateDoctorToken()
3. Redis OTP storage
4. Redis refresh token hash storage + rotation
5. devOTP production gate
6. tokenVersion + AuditLog in protect middleware
7. requireVerifiedDoctor middleware
8. Admin 2FA + inactivity timeout
9. Doctor lockout
10. Frontend: AuthLayout + AuthGuard
11. Frontend: Login page redesign
12. Frontend: Doctor login + registration
13. Frontend: Forgot password flow

Nothing else can start until steps 1â€“4 are done.

### 6. MVP Status
**CRITICAL NOW** â€” platform cannot accept any users without this.

### 7. Testing Expectations
- Unit: JWT generation (correct expiry), OTP Redis storage/retrieval, tokenVersion validation, PII masking utility
- Integration: register â†’ login â†’ refresh â†’ logout cycle; 2FA setup and verify; doctor lockout after 5 attempts; devOTP gate in production mode
- Security: phase6_security.test.js â€” token expiry, refresh invalidation on logout, admin 2FA enforcement, doctor lockout
- E2E: 02-auth.spec.ts â€” full login/logout, 2FA flow, forgot password
- Manual: Confirm devOTP does not appear in production API responses

### 8. Delivery Outcome
"Done" means:
- JWT access tokens expire in 15 minutes
- OTPs stored in Redis, not memory
- Refresh tokens invalidated on logout
- devOTP never appears in production responses
- Doctor login locks after 5 failed attempts
- Admin accounts require 2FA
- Approved doctors require 2FA to access patient data
- phase6_security.test.js passes
- E2E auth spec passes against staging

### 9. Recommended Owner Split
- Backend: JWT hardening, Redis OTP/refresh, middleware updates, lockout
- Frontend: Login/signup/doctor-login page redesigns, AuthGuard, useAuth hook
- QA: phase6 security tests, E2E 02-auth spec
- Infra: Redis provisioning (prerequisite)

---

## MODULE 2 â€” Onboarding

### 1. Purpose
Guides a newly registered user through collecting their mental health context (goals, concerns, preferences, consent) before they reach the dashboard. Persists progress so users can resume. Triggers initial assessment recommendation on completion.

### 2. Core Backend Parts

Routes:
- PUT /api/auth/onboarding (save step data, mark complete on final step)
- POST /api/intake (intake form for pre-session context â€” separate from onboarding)
- POST /api/consent (consent log creation â€” immutable)

Controllers/Services:
- authController.js â€” onboarding step persistence, completion flag
- consentController.js â€” consent log creation
- intakeController.js â€” pre-session intake (linked to bookings, not onboarding)

Models/Collections:
- User (onboardingCompleted, onboardingData, preferredLanguage, timezone, age, gender, primaryConcern, therapyGoals)
- ConsentLog (userId, dataProcessing, marketing, sharing, createdAt â€” immutable)
- IntakeForm (linked to bookingId â€” separate from onboarding)

Worker Jobs Involved:
- None directly. On onboarding completion, triggers care recommendation creation (inline, fast).

Security Concerns:
- Onboarding data is PHI â€” never log raw values
- ConsentLog is immutable â€” no update or delete endpoints
- Step data saved incrementally â€” validate each step server-side

### 3. Core Frontend Parts

Pages/Routes:
- /onboarding â€” multi-step wizard (Phase A + Phase B)

Layouts:
- OnboardingLayout (progress bar fixed at top, no sidebar, no footer, blocks browser back mid-flow)

Shared Components:
- OnboardingStep (components/onboarding/OnboardingStep.tsx) â€” step shell
- GoalSelector (components/onboarding/GoalSelector.tsx) â€” multi-select goals
- ConcernPicker (components/onboarding/ConcernPicker.tsx) â€” concern tags
- ConsentGate (components/onboarding/ConsentGate.tsx) â€” consent checkboxes
- Stepper (shared) â€” progress indicator

State/Hooks:
- Step state persisted to localStorage AND backend on each step (dual persistence)
- On reload, restore from localStorage first, then sync with backend
- Skip option: marks onboarding as skipped (not incomplete), redirects to dashboard

Loading/Empty/Error States:
- Loading: skeleton step card
- Error: save failure toast, local draft preserved, retry on next step advance
- Completion: welcome screen with first action CTA (take assessment or find a doctor)

### 4. API Dependencies
- PUT /api/auth/onboarding (per-step save)
- POST /api/consent (on consent step)
- GET /api/auth/me (to restore progress on reload)
- POST /api/assessments/submit (optional â€” initial assessment on completion)

### 5. Build Order
1. Auth module complete (user must be registered)
2. ConsentLog model + consentController
3. Onboarding endpoint in authController
4. Frontend: OnboardingLayout
5. Frontend: Step components (GoalSelector, ConcernPicker, ConsentGate)
6. Frontend: Step persistence (localStorage + backend)
7. Frontend: Completion screen

### 6. MVP Status
**CRITICAL NOW** â€” users cannot reach the dashboard without completing or skipping onboarding.

### 7. Testing Expectations
- Unit: step validation logic, consent log immutability
- Integration: full onboarding flow (steps 1â€“5, completion flag set, consent log created); skip flow; resume from step 3
- E2E: onboarding wizard completes and redirects to dashboard; skip works; consent is recorded
- Manual: verify onboarding data appears correctly in user profile after completion

### 8. Delivery Outcome
"Done" means:
- User can complete all onboarding steps with progress saved per step
- User can skip onboarding and reach dashboard
- Consent log is created on consent step (immutable)
- onboardingCompleted flag set on User on final step
- Reload mid-flow restores progress
- Redirects to dashboard on completion

### 9. Recommended Owner Split
- Backend: onboarding endpoint, consent log, step validation
- Frontend: OnboardingLayout, step components, persistence logic
- QA: integration test for full flow + skip + resume

---

## MODULE 3 â€” Dashboard

### 1. Purpose
The primary landing page for authenticated users. Consolidates wellness score, mood summary, upcoming session, AI insights, quick actions, and care recommendations into a single view. Must load fast and handle first-time users gracefully.

### 2. Core Backend Parts

Routes:
- GET /api/analytics/dashboard (consolidated â€” single call returns all widgets)
- GET /api/analytics/progress (trend data for reports page)
- GET /api/analytics/weekly-summary

Controllers/Services:
- analyticsController.js â€” dashboard-full endpoint using Promise.all internally
- moodController.js â€” mood summary data
- chatController.js â€” chat usage data
- bookingController.js â€” upcoming session data

Models/Collections:
- MoodLog, ChatMessage, Assessment, Booking, Subscription, CareRecommendation, Notification, RecoveryProgram

Worker Jobs Involved:
- weekly-wellness-report-batch (feeds weekly summary widget)
- relapse-detection-scan (feeds risk level shown on dashboard)

Security Concerns:
- Dashboard endpoint is PHI â€” Redis cache must be per-user (dashboard:stats:{userId})
- Cache TTL: 60 seconds, invalidated on mood log, booking, or notification write
- Never cache across users

### 3. Core Frontend Parts

Pages/Routes:
- /dashboard

Layouts:
- UserAppLayout (Navbar + Sidebar desktop, BottomNav mobile)

Shared Components:
- WellnessScoreCard (components/dashboard/WellnessScoreCard.tsx)
- MoodLogCard (components/dashboard/MoodLogCard.tsx) â€” emoji selector, one-tap log
- AIInsights (components/dashboard/AIInsights.tsx)
- InsightCard (components/dashboard/InsightCard.tsx)
- QuickActions (components/dashboard/QuickActions.tsx) â€” horizontal scroll on mobile
- TrendPreview (components/dashboard/TrendPreview.tsx)
- MoodReminder (components/MoodReminder.tsx)
- PushNotificationPrompt (components/common/PushNotificationPrompt.tsx) â€” first visit only

State/Hooks:
- Single consolidated fetch on mount (not 5 separate calls)
- useAuth for session state
- Streak counter derived from MoodLog history

Loading/Empty/Error States:
- Loading: skeleton cards for all widgets (render before data, not after loading flip)
- Empty (first-time user): "Complete your first mood check-in" CTA
- Error: toast + retry button, fallback to cached data if available
- Redirect to /onboarding if onboardingCompleted is false

### 4. API Dependencies
- GET /api/analytics/dashboard (single call â€” returns moodSummary, upcomingSession, latestAssessment, chatUsage, careRecommendations, recentNotifications)
- POST /api/mood (from MoodLogCard quick-log)
- Cache invalidation: mood log write â†’ invalidate dashboard:stats:{userId}

### 5. Build Order
1. Auth module complete
2. Onboarding module complete (redirect logic)
3. analyticsController dashboard-full endpoint
4. Redis cache for dashboard stats
5. Frontend: UserAppLayout (Navbar, Sidebar, BottomNav)
6. Frontend: Dashboard page with consolidated fetch
7. Frontend: All dashboard widget components
8. Frontend: Skeleton loading states

### 6. MVP Status
**CRITICAL NOW** â€” first screen users see after login.

### 7. Testing Expectations
- Unit: dashboard data aggregation logic, cache invalidation triggers
- Integration: dashboard endpoint returns all required fields; cache invalidates on mood log write
- E2E: 05-dashboard.spec.ts â€” dashboard loads, mood log quick-action works, upcoming session shows
- Performance: dashboard loads in <3s on mobile (single API call, skeleton loading)
- Manual: first-time user sees empty state CTAs; returning user sees streak and mood trend

### 8. Delivery Outcome
"Done" means:
- Single API call populates all dashboard widgets
- Redis cache active with correct invalidation
- Skeleton loading states render before data arrives
- First-time user sees appropriate empty state
- Dashboard loads in <3s on mobile
- Mood log quick-action works from dashboard

### 9. Recommended Owner Split
- Backend: consolidated dashboard endpoint, Redis caching, cache invalidation
- Frontend: UserAppLayout, all dashboard widget components, skeleton states
- QA: E2E 05-dashboard spec, performance check

---

## MODULE 4 â€” AI Chat

### 1. Purpose
The core therapeutic interaction surface. Provides a conversational AI assistant (Gemini-backed with fallback chain), crisis detection, session analysis, and subscription-gated usage limits. Must stream responses for perceived performance.

### 2. Core Backend Parts

Routes:
- POST /api/chat/send (SSE stream)
- GET /api/chat/sessions
- GET /api/chat/history/:sessionId (cursor-based pagination)
- GET /api/chat/analysis
- GET /api/chat/search
- DELETE /api/chat/clear

Controllers/Services:
- chatController.js â€” SSE streaming, crisis detection, session management, subscription gate
- sessionController.js â€” session analysis (setImmediate, non-blocking)

Models/Collections:
- ChatMessage (userId, sessionId, role, content, crisisFlag, createdAt)
- ChatSession (userId, title, status, crisisDetected, analysisData)
- Subscription (for daily limit enforcement)

Worker Jobs Involved:
- ai-checkin-inactive-users (scheduled, worker process)
- forum-ai-screen-post (separate â€” moderation module)
- session analysis via setImmediate (stays in API process â€” fast, non-blocking)

Security Concerns:
- All chat endpoints are PHI â€” never log message content
- Cursor-based pagination for chat history (not offset â€” high-volume collection)
- Redis chat history cache: chat:history:{userId}:{sessionId}, TTL 2h
- Redis subscription check: sub:{userId} INCR pattern, TTL until midnight IST
- Crisis detection must fire BEFORE Gemini call (not after)
- SSE stream must close cleanly on client disconnect
- Per-model timeout: 6s (reduced from 9s)

### 3. Core Frontend Parts

Pages/Routes:
- /chat â€” main AI chat interface
- /vent â€” anonymous free-form (same ChatWindow, anonymous mode flag)

Layouts:
- UserAppLayout (mobile: keyboard-aware, chat input pinned to bottom)

Shared Components:
- ChatWindow (components/chat/ChatWindow.tsx) â€” SSE client, token append
- ChatBubble (components/chat/ChatBubble.tsx) â€” memoized with React.memo
- ChatInput (components/chat/ChatInput.tsx) â€” send button, voice trigger
- VoiceAssistant (components/chat/VoiceAssistant.tsx) â€” code-split, load on activation
- CrisisBanner (shared) â€” renders when crisisDetected: true in SSE final chunk
- EmptyState (shared) â€” welcome message with suggested prompts

State/Hooks:
- useChat.ts â€” session management, SSE connection, message queue
- SSE client: append tokens as they arrive (not wait for full response)
- Typing indicator: show immediately on send, before first token arrives
- Mobile keyboard: viewport resize handling (scroll-into-view on input focus)

Loading/Empty/Error States:
- Loading: skeleton chat bubbles + typing indicator
- Empty: welcome message with 3 suggested prompts
- Error: "Connection lost" inline banner with reconnect button; queue messages locally
- Subscription limit: 402 response â†’ upgrade prompt inline (not redirect)

### 4. API Dependencies
- POST /api/chat/send â†’ SSE stream (Content-Type: text/event-stream)
- GET /api/chat/sessions â†’ session list for sidebar
- GET /api/chat/history/:sessionId â†’ cursor-based message history
- GET /api/subscriptions/status â†’ daily limit check (cached)

### 5. Build Order
1. Auth module complete
2. Redis client (chat history cache, subscription check cache)
3. SSE streaming endpoint (replace buffered response)
4. Crisis detection verified (fires before Gemini)
5. Subscription gate (Redis INCR pattern)
6. Frontend: ChatWindow SSE client
7. Frontend: CrisisBanner component
8. Frontend: Mobile keyboard handling
9. Frontend: VoiceAssistant (code-split)

### 6. MVP Status
**CRITICAL NOW** â€” core product differentiator.

### 7. Testing Expectations
- Unit: crisis keyword detection (crisisKeywords.js), Gemini fallback chain logic, subscription INCR counter
- Integration: send message â†’ SSE stream â†’ crisis detection â†’ session saved; subscription limit enforced at correct count
- E2E: 06-chat.spec.ts â€” send message, receive streamed response, crisis banner appears on crisis message
- Security: PHI not logged, chat history only accessible by owner
- Manual: test on mobile with keyboard open (layout must not break), test voice assistant activation

### 8. Delivery Outcome
"Done" means:
- Chat responses stream token-by-token (SSE)
- Crisis detection fires before Gemini call
- CrisisBanner renders when crisis detected
- Subscription daily limit enforced via Redis
- Chat history paginated with cursor (not offset)
- Mobile keyboard does not break layout
- 06-chat.spec.ts passes

### 9. Recommended Owner Split
- Backend: SSE streaming, Redis caching, crisis detection verification, subscription gate
- Frontend: ChatWindow SSE client, CrisisBanner, mobile keyboard handling
- AI: generateContentStream() integration, per-model timeout reduction, fallback chain
- QA: unit tests for crisis keywords, E2E 06-chat spec

---

## MODULE 5 â€” Assessments

### 1. Purpose
Delivers PHQ-9, GAD-7, and custom mental health assessments. Scores responses, assigns severity levels, stores results, and triggers care recommendations when scores indicate moderate or severe risk.

### 2. Core Backend Parts

Routes:
- GET /api/assessments/questions/:type
- POST /api/assessments/submit
- GET /api/assessments/history
- GET /api/assessments/latest

Controllers/Services:
- assessmentController.js â€” question delivery, submission, scoring
- scoringLogic.js (utils) â€” PHQ-9 and GAD-7 scoring algorithms
- carePathController.js â€” triggered on moderate/severe result

Models/Collections:
- Assessment (userId, assessmentType, responses, totalScore, severityLevel, riskLevel, wellnessScore, completedAt)
- CareRecommendation (userId, source, title, type, status)
- User (wellnessScore, currentRiskLevel â€” updated on assessment completion)

Worker Jobs Involved:
- relapse-detection-scan reads Assessment history (scheduled, worker)
- send-relapse-alert-notification triggered when score worsens significantly

Security Concerns:
- All assessment endpoints are PHI
- Raw responses not returned in list view (only score + severityLevel + completedAt)
- Rate limit: 10 submissions per user per hour (prevent gaming)

### 3. Core Frontend Parts

Pages/Routes:
- /assessment â€” question flow
- /assessment/results â€” scored results + recommendations

Layouts:
- UserAppLayout

Shared Components:
- AssessmentQuestion (components/assessment/AssessmentQuestion.tsx)
- AssessmentProgress (components/assessment/AssessmentProgress.tsx) â€” progress bar
- ResultSummaryCard (components/assessment/ResultSummaryCard.tsx)
- EmptyState (shared) â€” "No results yet â€” take your first assessment"

State/Hooks:
- useAssessment.ts â€” question flow state, answer accumulation
- No back-navigation after submit (prevent answer changes)
- Save progress locally on each answer (resume if page closes)

Loading/Empty/Error States:
- Loading: skeleton question card with progress bar
- Empty: assessment type selector (PHQ-9, GAD-7, custom)
- Error: save progress locally, allow resume; show error toast

### 4. API Dependencies
- GET /api/assessments/questions/:type â†’ question set
- POST /api/assessments/submit â†’ score + severityLevel + recommendations
- GET /api/assessments/latest â†’ dashboard widget data
- GET /api/assessments/history â†’ progress page chart data

### 5. Build Order
1. Auth module complete
2. scoringLogic.js verified correct
3. assessmentController submit + scoring
4. CareRecommendation creation on moderate/severe
5. Frontend: question flow + progress bar
6. Frontend: results page

### 6. MVP Status
**IMPORTANT NEXT** â€” functional already, needs verification and UX polish.

### 7. Testing Expectations
- Unit: scoringLogic.js â€” PHQ-9 and GAD-7 scoring correctness for all severity bands
- Integration: submit assessment â†’ correct score â†’ correct severityLevel â†’ care recommendation created on moderate/severe
- E2E: 03-assessment.spec.ts â€” complete PHQ-9, see results, see recommendation
- Manual: verify score thresholds match clinical PHQ-9/GAD-7 standards

### 8. Delivery Outcome
"Done" means:
- PHQ-9 and GAD-7 scoring is clinically correct
- Severity levels assigned correctly
- Care recommendation created on moderate/severe result
- Assessment history available for progress page
- 03-assessment.spec.ts passes

### 9. Recommended Owner Split
- Backend: scoring verification, care recommendation trigger
- Frontend: question flow, results page
- QA: unit tests for scoringLogic, E2E 03-assessment spec

---

## MODULE 6 â€” Mood Logs

### 1. Purpose
Allows users to log their daily mood (score 1â€“10 + emotion tags + optional note). Feeds the dashboard streak counter, progress charts, and weekly report. One entry per day enforced.

### 2. Core Backend Parts

Routes:
- POST /api/mood
- GET /api/mood (history, paginated)
- GET /api/mood/today
- PUT /api/mood/:id
- DELETE /api/mood/:id

Controllers/Services:
- moodController.js â€” CRUD, one-per-day enforcement, cache invalidation

Models/Collections:
- MoodLog (userId, score, emotions, note, loggedAt)
- Compound index: {userId, loggedAt} for weekly trend queries

Worker Jobs Involved:
- relapse-detection-scan reads MoodLog history
- weekly-wellness-report-batch aggregates mood data
- data-retention-cleanup deletes expired MoodLogs (retentionExpiresAt)

Security Concerns:
- MoodLog is PHI â€” never log note content
- One entry per day: 409 ALREADY_LOGGED_TODAY on duplicate
- Cache invalidation: POST /mood â†’ invalidate dashboard:stats:{userId}

### 3. Core Frontend Parts

Pages/Routes:
- /mood (can be modal or dedicated page â€” modal preferred on mobile)
- Dashboard MoodLogCard (quick-log widget)

Layouts:
- UserAppLayout (or modal overlay from dashboard)

Shared Components:
- MoodLogCard (components/dashboard/MoodLogCard.tsx) â€” emoji selector, one-tap
- MoodTrendChart (components/charts/MoodTrendChart.tsx) â€” on /progress and /report
- MoodReminder (components/MoodReminder.tsx) â€” daily reminder prompt

State/Hooks:
- useMood.ts â€” today's log state, history fetch
- Optimistic update on log submit (show immediately, rollback on error)

Loading/Empty/Error States:
- Loading: skeleton emoji row
- Empty: "Log your mood for today" prompt
- Error: toast + rollback optimistic update
- Already logged: show today's entry with edit option

### 4. API Dependencies
- POST /api/mood â†’ creates log, invalidates dashboard cache
- GET /api/mood/today â†’ dashboard widget
- GET /api/mood â†’ progress page chart data (with date range params)

### 5. Build Order
1. Auth module complete
2. MoodLog model + compound index
3. moodController with one-per-day enforcement
4. Dashboard cache invalidation on mood write
5. Frontend: MoodLogCard on dashboard
6. Frontend: MoodTrendChart on progress page

### 6. MVP Status
**IMPORTANT NEXT** â€” functional already, needs cache invalidation and UX polish.

### 7. Testing Expectations
- Unit: one-per-day enforcement logic, cache invalidation trigger
- Integration: log mood â†’ dashboard cache invalidated â†’ today's mood appears on dashboard
- E2E: mood log from dashboard quick-action, verify streak increments
- Manual: attempt to log twice in one day â†’ 409 response

### 8. Delivery Outcome
"Done" means:
- One mood log per day enforced
- Dashboard cache invalidated on new log
- Streak counter updates correctly
- MoodTrendChart renders correctly on progress page

### 9. Recommended Owner Split
- Backend: one-per-day enforcement, cache invalidation
- Frontend: MoodLogCard, MoodTrendChart
- QA: integration test for cache invalidation

---

## MODULE 7 â€” Journal

### 1. Purpose
Private encrypted journal for users to write entries with mood tagging and custom tags. Content encrypted at rest. List view never exposes content â€” only titles, mood, tags, word count.

### 2. Core Backend Parts

Routes:
- POST /api/journal
- GET /api/journal (list â€” titles only, no content)
- GET /api/journal/:id (full entry â€” owner only)
- PUT /api/journal/:id
- DELETE /api/journal/:id (soft delete)

Controllers/Services:
- journalController.js â€” CRUD, content encryption/decryption, owner enforcement

Models/Collections:
- JournalEntry (userId, title, content [encrypted], mood, tags, wordCount, deletedAt, createdAt)

Worker Jobs Involved:
- data-retention-cleanup (future â€” journal entries with retentionExpiresAt)
- weekly-wellness-report-batch may reference journal entry count (not content)

Security Concerns:
- Content is PHI â€” encrypted at rest (AES-256-GCM via encrypt.js)
- Content never returned in list view
- GET /journal/:id enforces AUTH + OWNER (403 if not owner)
- Soft delete only â€” no hard delete (compliance)

### 3. Core Frontend Parts

Pages/Routes:
- /journal â€” entry list + editor

Layouts:
- UserAppLayout

Shared Components:
- JournalEditor (components/journal/JournalEditor.tsx) â€” rich text or markdown editor
- JournalEntryCard (components/journal/JournalEntryCard.tsx) â€” title, mood, tags, word count

State/Hooks:
- Auto-save draft to localStorage every 30 seconds
- Auto-save failure banner (not toast â€” persistent until resolved)
- Tag input with autocomplete from existing tags

Loading/Empty/Error States:
- Loading: skeleton entry list + editor
- Empty: "Your journal is empty â€” write your first entry" with CTA
- Error: auto-save failure banner, local draft preserved
- Redirect to /login if unauthenticated

### 4. API Dependencies
- POST /api/journal â†’ create entry
- GET /api/journal â†’ entry list (titles only)
- GET /api/journal/:id â†’ full content (on entry open)
- PUT /api/journal/:id â†’ update
- DELETE /api/journal/:id â†’ soft delete

### 5. Build Order
1. Auth module complete
2. encrypt.js utility verified
3. JournalEntry model
4. journalController with encryption + owner enforcement
5. Frontend: JournalEditor + JournalEntryCard
6. Frontend: auto-save draft logic

### 6. MVP Status
**IMPORTANT NEXT** â€” functional already, needs encryption verification and UX polish.

### 7. Testing Expectations
- Unit: encrypt.js â€” encrypt/decrypt round-trip correctness
- Integration: create entry â†’ content encrypted in DB â†’ GET /journal list does not return content â†’ GET /journal/:id returns decrypted content to owner â†’ 403 for non-owner
- Security: phase6_security.test.js â€” sensitive field exposure test for journal content
- Manual: verify content is not readable in MongoDB directly (encrypted at rest)

### 8. Delivery Outcome
"Done" means:
- Journal content encrypted at rest
- List view never exposes content
- Owner-only access enforced
- Auto-save draft works
- Soft delete only

### 9. Recommended Owner Split
- Backend: encryption verification, owner enforcement
- Frontend: JournalEditor, auto-save logic
- QA: unit test for encrypt.js, security test for content exposure

---
t e s t  
 
---

## MODULE 8 — Doctor Verification

### 1. Purpose
Admin-controlled pipeline to approve doctors through 3 verification layers before they can see patients. Every action is audited and immutable. Doctors cannot access patient data until fully verified.

### 2. Core Backend Parts

Routes:
- POST /upload/doctor-document
- GET /api/admin/doctors
- GET /api/admin/doctors/:id/verification
- PUT /api/admin/doctors/:id/verification-layer
- GET /api/admin/doctors/:id/document-url

Controllers/Services:
- adminController.js — Layer 1/2/3 approve, reject, needs-correction actions
- doctorController.js — document upload, profile completeness
- doctorAuthController.js — new-application email on registration

Models/Collections:
- Doctor (verificationStatus, verificationHistory[], registrationExpiryDate, isVerified)
- DoctorVerificationEvent (doctorId, adminId, layer, action, reason, createdAt — immutable)
- AuditLog (every admin action recorded)

Worker Jobs Involved:
- notify-admin-new-doctor-application (event: doctor registers)
- send-doctor-approval-email (event: Layer 3 approved)
- send-doctor-rejection-email (event: rejected)
- stale-application-alert (scheduled: 48h SLA check)

Security Concerns:
- All document URLs are private Cloudinary signed URLs (15-min TTL)
- Never return raw fileUrl — only signed URL generated on demand
- Every document access logged in AuditLog
- Admin must have 2FA active to perform verification actions
- DoctorVerificationEvent is immutable — no update/delete

### 3. Core Frontend Parts (Admin Console)

Pages/Routes:
- /admin — verification queue section

Components:
- AdminDoctorTable — list of pending/approved/rejected doctors
- Doctor application detail view — documents, credentials, verification history timeline
- Approve / Reject / Needs Correction action buttons
- Bulk-assign to verification admin

State/Hooks:
- useAdmin.ts — verification queue fetch, action dispatch
- Optimistic status update on action, rollback on error

Loading/Empty/Error States:
- Loading: skeleton table rows
- Empty: "No pending applications"
- Error: toast + retry per action

### 4. API Dependencies
- GET /api/admin/doctors — verification queue list
- PUT /api/admin/doctors/:id/verification-layer — approve/reject/needs-correction
- GET /api/admin/doctors/:id/document-url — signed URL for document review

### 5. Build Order
1. Auth module complete (admin 2FA enforced)
2. Doctor model extended (verificationHistory, registrationExpiryDate)
3. DoctorVerificationEvent model
4. AuditLog model extended
5. requireAdminRole middleware
6. adminController Layer 1/2/3 actions
7. Signed URL generation endpoint
8. Worker jobs for email notifications
9. Frontend: admin verification queue UI

### 6. MVP Status
CRITICAL NOW — without this, no doctor can be approved and the platform has no supply side.

### 7. Testing Expectations
- Integration: full 3-layer approval flow end-to-end; rejection sends email; needs-correction sets correct status
- Security: document URL is signed (not raw); non-admin gets 403; AuditLog entry created on every action
- Manual: admin completes full verification workflow for a test doctor

### 8. Delivery Outcome
Done means:
- Admin can approve a doctor through all 3 layers
- Each action writes an immutable DoctorVerificationEvent
- Doctor receives email on approval, rejection, or correction request
- Document access uses signed URLs only
- isVerified: true set only after Layer 3 approval

### 9. Recommended Owner Split
- Backend: adminController verification actions, signed URL endpoint, AuditLog
- Worker/Infra: email notification jobs
- Frontend: admin verification queue UI
- QA: integration test for full 3-layer flow

---

## MODULE 9 — Doctor Listing and Profile

### 1. Purpose
Lets patients browse, filter, and view verified doctors. Feeds the booking flow. Only fully verified doctors appear. AI-matched recommendations shown at top based on user's assessment scores.

### 2. Core Backend Parts

Routes:
- GET /api/doctors (list with filters)
- GET /api/doctors/match (AI-matched recommendations)
- GET /api/doctors/:id (public profile)
- GET /api/doctors/:id/slots (available booking slots)
- POST /api/doctors/:id/review (submit review — requires completed booking)

Controllers/Services:
- doctorController.js — listing, profile, completeness score, slot availability
- Redis cache: doctors:list:{queryHash} TTL 5min, doctor:{id} TTL 10min
- completenessScore stored on Doctor model (updated on profile save, sorted in DB)

Models/Collections:
- Doctor (specializations, languages, consultationFee, rating, totalReviews, isVerified, completenessScore, availability)
- DoctorReview (doctorId, userId, rating, comment, createdAt)

Worker Jobs Involved:
- Cache invalidation on profile update or verification status change

Security Concerns:
- Never return passwordHash, licenseNumber, bankAccountRef, twoFactorSecret, email, phone in listing
- Only isVerified: true doctors appear in public listing
- Review endpoint: user must have a completed booking with that doctor (403 otherwise)

### 3. Core Frontend Parts

Pages/Routes:
- /doctors — listing with filter panel
- /doctors/[id] — full profile

Components:
- DoctorCard (components/doctor/DoctorCard.tsx) — next/image with explicit dimensions
- DoctorProfileHeader (components/doctor/DoctorProfileHeader.tsx)
- DoctorReviewList (components/doctor/DoctorReviewList.tsx)
- AvailabilityCalendar (components/doctor/AvailabilityCalendar.tsx)
- Filter panel — specialization, language, fee range, availability (bottom sheet on mobile)

State/Hooks:
- useDoctor.ts — listing fetch, filter state, profile fetch
- Filter debounce: 300ms (no request on every keystroke)
- Infinite scroll on mobile (not pagination)
- AI-recommended section at top of listing (one call on page load, not on filter change)

Loading/Empty/Error States:
- Loading: grid of 6-9 skeleton DoctorCards
- Empty: "No doctors match your filters" with reset filters CTA
- Error: toast + retry, show last cached list
- Profile 404: full-page error with back button

### 4. API Dependencies
- GET /api/doctors — filtered list
- GET /api/doctors/match — AI recommendations (called once on load)
- GET /api/doctors/:id — profile data
- GET /api/doctors/:id/slots — slot availability for booking

### 5. Build Order
1. Doctor Verification module complete (only verified doctors shown)
2. Redis cache for listing and profile
3. completenessScore field on Doctor model
4. AI match endpoint
5. Frontend: DoctorCard, filter panel, listing page
6. Frontend: Doctor profile page with sticky Book Now CTA

### 6. MVP Status
CRITICAL NOW — patients cannot book without browsing doctors.

### 7. Testing Expectations
- Integration: listing returns only verified doctors; filter by specialization works; AI match returns relevant doctors
- Security: sensitive fields never returned in listing or profile response
- E2E: 04-doctors.spec.ts — browse listing, apply filter, view profile, see availability
- Performance: listing loads with Redis cache hit under 200ms

### 8. Delivery Outcome
Done means:
- Only verified doctors appear in listing
- Filters work with 300ms debounce
- AI-recommended section renders at top
- Doctor profile shows trust-first hierarchy (verified badge, credentials, reviews)
- Sticky Book Now CTA on mobile
- 04-doctors.spec.ts passes

### 9. Recommended Owner Split
- Backend: listing endpoint, Redis cache, AI match endpoint, completeness score
- Frontend: DoctorCard, filter panel, profile page
- QA: E2E 04-doctors spec, security field exposure check

---

## MODULE 10 — Bookings

### 1. Purpose
The full booking flow from slot selection through payment confirmation to session access. Handles Razorpay payment, coupon validation, Daily.co room creation, and booking lifecycle (pending, confirmed, cancelled, completed).

### 2. Core Backend Parts

Routes:
- POST /api/bookings/create
- POST /api/bookings/:id/pay
- GET /api/bookings/my
- GET /api/bookings/:id
- PUT /api/bookings/:id/cancel
- PUT /api/bookings/:id/reschedule
- GET /api/bookings/:id/invoice
- GET /api/bookings/:id/invoice/download

Controllers/Services:
- bookingController.js — slot check, booking creation, payment verification, lifecycle
- paymentController.js — Razorpay order creation, HMAC-SHA256 webhook verification
- couponController.js — server-side coupon validation (never trust client discount)
- dailyco.js — room creation (moved to background job after payment)

Models/Collections:
- Booking (userId, doctorId, scheduledAt, sessionType, status, paymentStatus, razorpayOrderId, roomId, reminderSent)
- Payment (bookingId, razorpayPaymentId, amount, currency, status)
- Coupon (code, discountType, discountValue, usageLimit, usedCount, expiresAt)
- IntakeForm (bookingId — pre-session questionnaire)
- DirectMessage (bookingId — pre/post session messaging)

Worker Jobs Involved:
- send-booking-confirmation-email (event: payment confirmed)
- send-booking-confirmation-whatsapp (event: payment confirmed)
- send-session-reminder-whatsapp (scheduled: 30min before session)
- Daily.co room creation (async after payment — not blocking response)

Security Concerns:
- Razorpay webhook must use express.raw() + HMAC-SHA256 verification
- Webhook idempotency: check AuditLog before processing payment.captured
- Coupon validation is server-side only — client discount amount never trusted
- Booking payment status set only after server-side payment verification
- Slot availability uses Redis cache (slots:{doctorId}:{date}, TTL 60s) + optimistic lock

### 3. Core Frontend Parts

Pages/Routes:
- /doctors/[id]/book — 5-step booking flow
- /bookings — my bookings list
- /bookings/[id] — booking detail
- /bookings/[id]/messages — pre/post session messaging
- /bookings/[id]/intake — intake form
- /bookings/[id]/summary — session summary
- /bookings/[id]/invoice — payment invoice

Components:
- BookingWidget (components/bookings/BookingWidget.tsx) — Stepper shell
- AvailabilityCalendar — week-strip on mobile, full grid on desktop
- CouponInput (components/bookings/CouponInput.tsx)
- PaymentSummary (components/bookings/PaymentSummary.tsx) — persistent sidebar
- BookingCard (components/bookings/BookingCard.tsx)
- BookingStatusBadge (components/bookings/BookingStatusBadge.tsx)

State/Hooks:
- useBooking.ts — 5-step flow state, slot selection, payment
- Persistent booking summary visible on all steps
- No double-tap booking (disable slot after selection)
- Razorpay checkout: client-side SDK integration

Loading/Empty/Error States:
- Loading: skeleton calendar + slot chips
- Empty slots: "No available slots this week" with next available date
- Payment failure: dedicated failure screen with retry + support link
- Booking list empty: "No bookings yet — find a therapist" CTA

### 4. API Dependencies
- GET /api/doctors/:id/slots — slot availability
- POST /api/bookings/create — creates booking + Razorpay order
- POST /api/bookings/:id/pay — payment verification
- POST /api/coupons/validate — coupon check
- GET /api/bookings/my — booking list
- GET /api/bookings/:id — booking detail

### 5. Build Order
1. Auth module complete
2. Payment Trust hardening (Razorpay HMAC, raw body, idempotency)
3. Doctor Listing module complete (must select a verified doctor)
4. Slot availability with Redis cache
5. Booking creation + Razorpay order
6. Payment verification endpoint
7. Daily.co room creation (async)
8. Worker jobs for confirmation emails
9. Frontend: 5-step Stepper flow
10. Frontend: Booking list + detail pages

### 6. MVP Status
CRITICAL NOW — core revenue flow.

### 7. Testing Expectations
- Integration: phase7_booking_integration.test.js — slot availability, double-booking prevention, cross-user isolation
- Security: phase10_payment_notification.test.js — HMAC verification, webhook idempotency, coupon server-side validation
- E2E: full booking flow in Razorpay test mode — slot select, pay, confirmation screen
- Manual: attempt double-booking same slot, attempt client-side coupon manipulation

### 8. Delivery Outcome
Done means:
- Full booking flow works end-to-end in Razorpay test mode
- Payment status only set after server-side HMAC verification
- Coupon discount calculated server-side only
- Confirmation email + WhatsApp sent after payment
- Session reminder sent 30 minutes before session
- phase7 + phase10 tests pass

### 9. Recommended Owner Split
- Backend: booking controller, payment verification, coupon validation, slot cache
- Worker/Infra: confirmation email/WhatsApp jobs, reminder job
- Frontend: 5-step Stepper, slot calendar, payment summary
- QA: phase7 integration tests, phase10 payment tests, E2E booking flow

---

## MODULE 11 — Reports and Progress

### 1. Purpose
Gives users a visual view of their mental health journey over time — mood trends, assessment history, session count, streaks — and lets them download a PDF report. PDF generation is async (never blocks the request).

### 2. Core Backend Parts

Routes:
- GET /api/analytics/progress (trend data, range: 7d/30d/90d)
- POST /api/reports/generate (triggers async PDF job, returns jobId)
- GET /api/reports/status/:jobId (poll for readiness)
- GET /api/reports/download/:jobId (stream PDF, delete after download)
- GET /api/reports/list (past generated reports)

Controllers/Services:
- exportController.js — async PDF trigger, job status, download stream
- analyticsController.js — progress data aggregation
- pdfGenerator.js — PDF generation (runs in worker, not API process)

Models/Collections:
- Assessment (history for chart)
- MoodLog (trend data)
- ChatSession (session count)
- JournalEntry (entry count)
- SessionSummary (doctor notes)
- Report (jobId, userId, status, generatedAt)

Worker Jobs Involved:
- generate-report-pdf (event: user requests report — queue: reports)
- weekly-wellness-report-batch (scheduled: Sunday 8am — queue: ai-processing)
- PDF stored in Redis (report:{jobId}, TTL 15min) until download

Security Concerns:
- Reports are PHI — download endpoint enforces AUTH + OWNER
- PDF deleted from Redis after download (not stored permanently)
- Weekly report emails sent via worker, not inline

### 3. Core Frontend Parts

Pages/Routes:
- /progress — mood trend chart, assessment history, streaks
- /report — report viewer, download button

Components:
- MoodTrendChart (components/charts/MoodTrendChart.tsx)
- AssessmentScoreChart (components/charts/AssessmentScoreChart.tsx)
- SessionFrequencyChart (components/charts/SessionFrequencyChart.tsx)
- WellnessRadarChart (components/charts/WellnessRadarChart.tsx)

State/Hooks:
- useProgress.ts — trend data fetch with date range
- Download flow: POST generate ? poll status ? trigger download on ready
- Progress indicator during PDF generation (not spinner — show "Generating your report...")
- Charts horizontally scrollable on mobile

Loading/Empty/Error States:
- Loading: skeleton charts
- Empty: "Start tracking to see your progress" with mood log CTA
- Error: PDF generation failure toast with retry
- Partial load: show available charts even if one data source fails

### 4. API Dependencies
- GET /api/analytics/progress — chart data
- POST /api/reports/generate — async PDF trigger
- GET /api/reports/status/:jobId — poll
- GET /api/reports/download/:jobId — download

### 5. Build Order
1. Auth module complete
2. Assessments + Mood Logs modules complete (data sources)
3. Worker process running (PDF generation must be in worker)
4. exportController async flow (202 + jobId pattern)
5. Redis PDF storage
6. Frontend: progress charts
7. Frontend: async download flow with polling

### 6. MVP Status
IMPORTANT NEXT — valuable but not blocking launch.

### 7. Testing Expectations
- Integration: POST generate returns 202 + jobId; poll returns pending then ready; download streams PDF; second download returns 404 (deleted)
- Unit: pdfGenerator produces valid PDF structure
- E2E: generate report, poll, download — verify file downloads
- Manual: verify PDF content matches user's actual data

### 8. Delivery Outcome
Done means:
- PDF generation never blocks the API response
- Poll endpoint correctly reflects job status
- PDF deleted from Redis after download
- Progress charts render correctly for 7d/30d/90d ranges
- Charts are horizontally scrollable on mobile

### 9. Recommended Owner Split
- Backend: exportController async flow, Redis PDF storage
- Worker/Infra: generate-report-pdf job, pdfGenerator in worker
- Frontend: progress charts, async download flow
- QA: integration test for async PDF flow

---

## MODULE 12 — Settings, Privacy, and Consent

### 1. Purpose
Lets users manage their account security (2FA, active sessions), privacy preferences (consent toggles), notification settings, subscription plan, and exercise their DPDP Act rights (download data, delete account).

### 2. Core Backend Parts

Routes:
- GET/PUT /api/auth/me, /profile
- GET/PUT /api/auth/privacy
- DELETE /api/auth/account
- POST /api/auth/2fa/setup, /2fa/verify
- GET /api/auth/activity
- POST /api/consent (immutable consent log)
- GET /api/notifications/preferences, PUT /api/notifications/preferences
- GET /api/subscriptions/my

Controllers/Services:
- authController.js — privacy toggles, account deletion (soft delete + PII anonymization)
- twoFactorController.js — TOTP setup and disable
- consentController.js — consent log creation (immutable)
- notificationController.js — notification preferences
- subscriptionController.js — current plan info

Models/Collections:
- User (privacySettings, deletedAt, anonymizedAt)
- ConsentLog (immutable — new record per consent change)
- Notification (preferences per channel: email, WhatsApp, push)
- Subscription

Worker Jobs Involved:
- generate-export-pdf (event: user requests data download — DPDP compliance)
- data-retention-cleanup (scheduled: monthly — deletes expired records after account deletion)

Security Concerns:
- DELETE /account requires password confirmation before execution
- Account deletion: soft delete first, anonymize PII fields, invalidate all tokens, write AuditLog
- ConsentLog is immutable — every toggle change creates a new record, never updates
- Download My Data: async job, delivered via email link (not inline response)
- 2FA disable requires current TOTP code confirmation

### 3. Core Frontend Parts

Pages/Routes:
- /settings — tabbed layout

Tabs:
- Profile — name, avatar, language, timezone
- Security — 2FA setup, active sessions list, change password
- Privacy — consent toggles (analytics, marketing, data sharing), Download My Data, Delete Account
- Notifications — email/WhatsApp/push toggles per notification type
- Subscription — current plan, upgrade CTA

Components:
- TwoFactorSetup (components/settings/TwoFactorSetup.tsx)
- ConsentBlock (components/settings/ConsentBlock.tsx)
- NotificationPreferences (components/settings/NotificationPreferences.tsx)
- PrivacyControls (components/settings/PrivacyControls.tsx)

State/Hooks:
- Each tab fetches its own data independently (not one giant settings fetch)
- Delete Account: confirmation modal with password input + 30-day grace period notice
- Download My Data: trigger async job, show "You'll receive an email when ready"

Loading/Empty/Error States:
- Loading: skeleton form sections per tab
- Error: save failure toast with retry, no data loss on failed save
- 2FA: QR code display, verify code before enabling

### 4. API Dependencies
- GET/PUT /api/auth/privacy — consent toggles
- DELETE /api/auth/account — account deletion
- POST /api/auth/2fa/setup, /2fa/verify — 2FA management
- GET /api/auth/activity — active sessions
- POST /api/export/data — Download My Data trigger

### 5. Build Order
1. Auth module complete (2FA already in twoFactorController)
2. ConsentLog model + immutability enforcement
3. Account deletion endpoint (soft delete + PII anonymization)
4. Download My Data async job
5. Frontend: tabbed settings layout
6. Frontend: Privacy Center tab with consent toggles
7. Frontend: Delete Account flow

### 6. MVP Status
IMPORTANT NEXT — Privacy Center and account deletion required for DPDP compliance.

### 7. Testing Expectations
- Integration: phase8_consent_integration.test.js — consent creation, retrieval, cross-user isolation; account deletion anonymizes PII; 2FA setup and verify cycle
- Compliance: phase11_compliance.test.js — DPDP consent toggles, Download My Data, Delete Account
- Security: password required for account deletion; ConsentLog cannot be updated or deleted
- Manual: verify PII fields are anonymized in DB after account deletion

### 8. Delivery Outcome
Done means:
- Consent toggles create immutable ConsentLog records
- Account deletion soft-deletes, anonymizes PII, invalidates all tokens
- Download My Data triggers async job and emails link
- 2FA setup and disable work correctly
- phase11 compliance tests pass

### 9. Recommended Owner Split
- Backend: account deletion, PII anonymization, consent log, Download My Data job
- Frontend: tabbed settings layout, Privacy Center, Delete Account flow
- QA: phase8 consent tests, phase11 compliance tests

---

## MODULE 13 — Community and Forum

### 1. Purpose
A moderated community space where users can post, reply, and react. Every post is AI-screened for safety before going live. High-severity content is auto-hidden. A SafetyBanner is always visible. Moderation queue is accessible to admins.

### 2. Core Backend Parts

Routes:
- GET /api/forum/posts (list, paginated)
- POST /api/forum/posts (create post)
- POST /api/forum/posts/:id/reply (reply to post)
- POST /api/forum/posts/:id/react (reaction)
- POST /api/forum/posts/:id/report (user report)
- GET /api/admin/forum/queue (moderation queue — admin only)
- PUT /api/admin/forum/:id/action (approve/reject/escalate — admin only)

Controllers/Services:
- forumController.js — CRUD, AI screening trigger, moderation queue
- Forum AI screening: batch 5 posts per Gemini call (gemini-2.5-flash-lite only)

Models/Collections:
- ForumPost (userId, content, category, moderationStatus, severity, aiScreenedAt, isHidden)
- AuditLog (moderation actions)

Worker Jobs Involved:
- forum-ai-screen-post (event: post published — queue: moderation, priority 2)
- forum-ai-screening-sweep (scheduled: every 5min — catches missed event-driven screens)

Security Concerns:
- High-severity AI result: auto-hide post immediately
- Medium-severity: flag for admin review (post stays visible)
- AI failure: leave post visible, flag for manual review (never auto-hide on AI failure)
- User reports go to moderation queue, not auto-hide
- Moderation actions logged in AuditLog

### 3. Core Frontend Parts

Pages/Routes:
- /forum — post feed with category filter

Components:
- SafetyBanner — always visible at top of forum (not dismissible)
- Post list with category filter tabs
- FAB composer (floating action button, full-screen compose on mobile)
- Moderation badge on flagged posts (admin-only visibility)
- Report post button (all users)

State/Hooks:
- Optimistic UI: post appears immediately on submit, rolls back on error
- Infinite scroll (not pagination)
- Category filter as horizontal tab strip

Loading/Empty/Error States:
- Loading: skeleton post cards
- Empty: "Be the first to post" with create post CTA
- Error: toast + retry; optimistic post rolled back on failure
- Moderation hidden: "This post has been removed" placeholder

### 4. API Dependencies
- GET /api/forum/posts — post feed
- POST /api/forum/posts — create (triggers AI screening job)
- POST /api/forum/posts/:id/reply — reply
- POST /api/forum/posts/:id/report — user report

### 5. Build Order
1. Auth module complete
2. ForumPost model
3. forumController CRUD
4. AI screening worker job (forum-ai-screen-post)
5. Moderation queue admin endpoints
6. Frontend: post feed + SafetyBanner
7. Frontend: FAB composer + optimistic UI
8. Frontend: admin moderation queue (in admin console)

### 6. MVP Status
IMPORTANT NEXT — can launch with basic moderation, full severity tiers are Beta.

### 7. Testing Expectations
- Integration: post created ? AI screening job enqueued ? high-severity post auto-hidden; medium-severity flagged for review
- Unit: AI screening batch logic (5 posts per call)
- E2E: create post, see it appear optimistically, verify SafetyBanner visible
- Manual: submit a post with crisis keywords, verify it is auto-hidden

### 8. Delivery Outcome
Done means:
- Every post is AI-screened before going live
- High-severity posts auto-hidden
- SafetyBanner always visible
- Optimistic UI works with rollback on error
- Moderation queue accessible to admins
- AI failure does not auto-hide posts

### 9. Recommended Owner Split
- Backend: forumController, AI screening batch optimization
- Worker/Infra: forum-ai-screen-post job, screening sweep job
- Frontend: post feed, SafetyBanner, FAB composer, optimistic UI
- QA: integration test for AI screening flow

---

## MODULE 14 — Admin and Developer Console

### 1. Purpose
Role-gated internal operations console for the MindGuard team. Covers 6 admin roles, 10 functional sections, real-time SSE alerts, doctor verification workflow, user management, moderation, finance, and system health. Separate from the patient-facing app.

### 2. Core Backend Parts

Routes (all under /api/admin — AUTH + ADMIN required):
- GET /api/admin/stats (16 platform metrics)
- GET/PUT /api/admin/users (search, profile, suspend, unsuspend, verify, reset)
- GET /api/admin/doctors (verification queue, bulk-assign)
- GET /api/admin/bookings (list, filter, refund trigger)
- GET /api/admin/forum/queue (moderation queue)
- GET /api/admin/system/health (health endpoint, worker heartbeat, Redis status)
- GET /api/admin/audit-logs (filterable, exportable)
- GET /api/admin/notifications/stream (SSE — real-time admin alerts)
- GET/POST /api/admin/feature-flags (developer console)

Controllers/Services:
- adminController.js — all admin endpoints
- requireAdminRole middleware — 6-role gating
- autoAuditLog middleware — every admin route writes AuditLog
- PII masking utility — maskEmail, maskPhone, maskBankAccount in all admin responses

Models/Collections:
- User (role enum extended with 6 admin roles)
- AuditLog (adminId, severity, affectedResourceType)
- DoctorVerificationEvent
- UserAdminNote

Worker Jobs Involved:
- All DLQ (dead-letter queue) jobs visible in system health section
- Manual job re-trigger from admin console (re-queue from DLQ)
- database-backup manual trigger
- monthly-reconciliation manual trigger

Security Concerns:
- All admin routes require 2FA-verified admin session
- 8-hour inactivity timeout for admin accounts
- PII masked in all admin API responses (maskEmail, maskPhone)
- AuditLog written on every admin action (autoAuditLog middleware)
- 6 roles: Super_Admin, Verification_Admin, Support_Admin, Finance_Admin, Moderation_Admin, Developer

### 3. Core Frontend Parts

Pages/Routes:
- /admin — admin console (10 sections via sidebar)
- /developer — developer console (feature flags, logs, system health)

Layout:
- AdminLayout (AdminSidebar always visible, AdminTopbar, no BottomNav)
- AdminAuthGuard — redirects non-admin users
- RoleGuard — hides sections based on admin role

Sections:
1. Overview — 16 metrics, real-time SSE updates
2. Doctor Verification — queue, detail view, action buttons
3. User Management — search, profile, suspend/unsuspend
4. Bookings Operations — list, filter, refund trigger
5. Moderation — forum queue, severity tiers
6. Finance — payout processing, coupon management (Beta)
7. AI Operations — Gemini usage, DLQ ai-processing jobs
8. Notifications — delivery status, DLQ notification jobs
9. System Health — health endpoint, worker heartbeat, Redis status, DLQ viewer
10. Audit Log — filterable by admin, action, date range; exportable

Components:
- AdminUserTable, AdminDoctorTable, ModerationQueue
- FlaggedContentCard, AuditLogViewer, SystemHealthPanel
- FeatureFlagToggle (developer console)
- AdminNotificationTray (SSE client for real-time alerts)

State/Hooks:
- useAdmin.ts — all admin data fetching
- SSE connection for real-time overview metrics and alerts
- Role-based section visibility (RoleGuard)

Loading/Empty/Error States:
- Loading: skeleton tables per section
- Empty: "No flagged content" / "No users match filter"
- Error: toast + retry per section (sections are independent)
- Unauthorized role: 403 page (not redirect to login)

### 4. API Dependencies
- GET /api/admin/stats — overview metrics
- GET /api/admin/doctors — verification queue
- PUT /api/admin/doctors/:id/verification-layer — verification actions
- GET/PUT /api/admin/users — user management
- GET /api/admin/audit-logs — audit log viewer
- GET /api/admin/system/health — system health
- GET /api/admin/notifications/stream — SSE real-time alerts

### 5. Build Order
1. Auth module complete (admin 2FA, requireAdminRole middleware)
2. Doctor Verification module complete (verification workflow)
3. autoAuditLog middleware
4. PII masking utility
5. All admin endpoints in adminController
6. SSE admin notification stream
7. Frontend: AdminLayout + AdminAuthGuard + RoleGuard
8. Frontend: Overview section (SSE client)
9. Frontend: Verification, User Management, Moderation sections
10. Frontend: System Health + Audit Log sections

### 6. MVP Status
IMPORTANT NEXT — basic admin role sufficient for launch; full 6-role system is Beta.

### 7. Testing Expectations
- Integration: all /api/admin/* routes return 403 for unauthorized roles; AuditLog entry created on every admin action; PII masked in responses
- Security: phase6_security.test.js — admin role enforcement, PII masking
- E2E: admin login, complete doctor verification, view audit log
- Manual: verify each of the 6 roles can only access their permitted sections

### 8. Delivery Outcome
Done means:
- All admin routes return 403 for unauthorized roles
- Every admin action writes an AuditLog entry
- PII masked in all admin API responses
- Doctor verification workflow works end-to-end from admin console
- System health section shows worker heartbeat and Redis status
- Real-time SSE alerts work in overview section

### 9. Recommended Owner Split
- Backend: requireAdminRole, autoAuditLog, PII masking, all admin endpoints
- Frontend: AdminLayout, RoleGuard, all 10 section pages, SSE client
- QA: role enforcement tests, E2E admin console spec
- Infra: SSE stream endpoint, worker heartbeat Redis key

---

## MODULE 15 — Doctor Dashboard

### 1. Purpose
The doctor-facing app. Shows upcoming appointments, patient list, session timeline, earnings summary, verification status, and pre/post session tools. Separate auth context from patient app.

### 2. Core Backend Parts

Routes:
- GET /api/doctor/appointments (upcoming + past)
- GET /api/doctor/patients (patient list for this doctor)
- GET /api/doctor/earnings (earnings summary)
- GET /api/doctor/availability (current availability slots)
- PUT /api/doctor/availability (update availability)
- GET /api/doctor/profile, PUT /api/doctor/profile
- POST /api/sessions/:bookingId/summary (save session notes)
- GET /api/messages/:bookingId (pre/post session messages)

Controllers/Services:
- doctorDashboardController.js — appointments, patients, earnings
- doctorController.js — profile, availability management
- sessionController.js — session summary save

Models/Collections:
- Booking (doctor's appointment list)
- Doctor (availability, earnings, verificationStatus)
- SessionSummary (doctorId, bookingId, notes, aiEnhanced)
- DirectMessage (bookingId — pre/post session)

Worker Jobs Involved:
- send-session-summary-email (event: doctor saves session summary)
- Session summary AI enhancement (deferred to ai-processing queue — not blocking save)

Security Concerns:
- requireVerifiedDoctor middleware on all patient-data routes
- Doctor can only access their own patients' data (doctorId match enforced)
- Session notes are PHI — encrypted at rest
- Earnings data: bank details never returned (only masked summary)

### 3. Core Frontend Parts

Pages/Routes:
- /doctor-dashboard — main doctor view
- /doctor-profile — edit public profile, availability, rates
- /session/[roomId] — live video/audio session (Daily.co)

Layout:
- DoctorLayout (DoctorNavbar + DoctorSidebar desktop, DoctorBottomNav mobile)
- DoctorAuthGuard — redirects to /doctor-login if no doctor session

Components:
- Session timeline (upcoming appointments sorted by date)
- Earnings panel (total earned, pending payout, this month)
- Verification status indicator (pending/approved/rejected with next steps)
- Patient list with last session date
- Session notes editor (post-session)

State/Hooks:
- Separate doctor auth context from user auth context
- Availability calendar — doctor sets their own slots

Loading/Empty/Error States:
- Loading: skeleton appointment list, earnings card
- Empty: "No appointments yet — your profile is live" with profile link
- Error: toast + retry per widget
- Unverified doctor: verification status banner with progress indicator

### 4. API Dependencies
- GET /api/doctor/appointments — session timeline
- GET /api/doctor/earnings — earnings panel
- PUT /api/doctor/availability — slot management
- POST /api/sessions/:bookingId/summary — session notes
- GET /api/doctor-auth/me — doctor profile

### 5. Build Order
1. Doctor Auth module complete
2. Doctor Verification module complete (isVerified required for patient access)
3. Booking module complete (appointment data source)
4. doctorDashboardController
5. Session summary endpoint
6. Frontend: DoctorLayout + DoctorAuthGuard
7. Frontend: appointment timeline, earnings panel, verification status

### 6. MVP Status
IMPORTANT NEXT — doctors need this to manage their practice.

### 7. Testing Expectations
- Integration: doctor can only see their own patients; session summary saves and triggers email job; unverified doctor cannot access patient data
- Security: requireVerifiedDoctor enforced on all patient routes
- E2E: doctor login, view appointments, save session notes
- Manual: verify earnings calculation matches booking payment amounts

### 8. Delivery Outcome
Done means:
- Doctor can view upcoming and past appointments
- Doctor can save session notes (async AI enhancement)
- Earnings panel shows correct totals
- Verification status indicator shows current state with next steps
- requireVerifiedDoctor blocks unverified doctors from patient data

### 9. Recommended Owner Split
- Backend: doctorDashboardController, session summary, earnings aggregation
- Frontend: DoctorLayout, appointment timeline, earnings panel
- QA: security test for requireVerifiedDoctor enforcement

---

## MODULE 16 — Worker and Background Jobs

### 1. Purpose
Separates all background processing from the API process. Prevents cron-induced API latency, duplicate execution under horizontal scaling, and silent job failures. Every background job runs in a dedicated worker process with retry, backoff, and dead-letter visibility.

### 2. Core Backend Parts

Files:
- backend/worker.js — entry point: connectDB() + startAllCronJobs() + worker heartbeat
- backend/utils/cronJobs.js — all cron definitions (moved out of server.js)
- backend/utils/redisClient.js — shared Redis connection

Queue Organization (BullMQ on Redis):
- notifications — email, WhatsApp, push (concurrency: 5)
- ai-processing — Gemini calls, weekly reports, AI check-ins (concurrency: 2)
- reminders — session reminders, follow-up nudges (concurrency: 3)
- reports — PDF generation, data exports (concurrency: 2)
- subscriptions — expiry checks, renewal reminders (concurrency: 3)
- moderation — forum AI screening (concurrency: 3)
- backups — database backup (concurrency: 1)
- doctor-ops — doctor approval/rejection emails (concurrency: 3)
- data-retention — DPDP cleanup (concurrency: 1)

Key Jobs (MVP — must run in worker before launch):
- send-welcome-email (event-driven)
- send-booking-confirmation-email + whatsapp (event-driven)
- send-session-reminder-whatsapp (scheduled: every 30min)
- subscription-expiry-check (scheduled: daily 6am IST)
- database-backup (scheduled: daily 2am IST)
- forum-ai-screen-post (event-driven + 5min sweep)
- relapse-detection-scan (scheduled: daily 7am IST)
- weekly-wellness-report-batch (scheduled: Sunday 8am IST)

Worker Heartbeat:
- worker.js writes worker:heartbeat Redis key (TTL 10min) on every cron tick
- Admin console system health section reads this key to confirm worker is alive

Security Concerns:
- Worker process must not expose any HTTP endpoints
- Worker connects to same MongoDB and Redis as API
- All jobs must be idempotent (check flags before acting — e.g. reminderSent, welcomeEmailSent)
- Dead-letter queue jobs must be inspectable and re-queueable from admin console

### 3. Core Frontend Parts
None directly. Admin console system health section shows:
- Worker heartbeat status (alive/dead)
- Queue depths per queue
- DLQ job count with re-queue button
- Failed job list with error traces

### 4. API Dependencies
- Worker reads from MongoDB (same models as API)
- Worker writes to MongoDB (status flags, notification records)
- Worker reads/writes Redis (heartbeat, job queues, caches)
- API enqueues jobs to BullMQ queues (does not execute inline)

### 5. Build Order
1. Redis client (utils/redisClient.js) — prerequisite
2. worker.js entry point
3. Remove startAllCronJobs() from server.js
4. Worker heartbeat Redis key
5. Migrate each cron job to BullMQ repeatable job
6. Event-driven jobs: enqueue from API controllers (not execute inline)
7. Dead-letter queue visibility in admin console
8. Dockerfiles (backend, worker share same image, different CMD)

### 6. MVP Status
CRITICAL NOW — crons running in API process is a production blocker under horizontal scaling.

### 7. Testing Expectations
- Integration: API enqueues job ? worker picks up ? job completes ? status flag set; idempotency check prevents double-execution
- Manual: restart API process mid-cron — verify job completes in worker (not lost)
- Manual: run two worker instances — verify same job not processed twice
- Monitoring: verify worker heartbeat key exists in Redis after worker starts

### 8. Delivery Outcome
Done means:
- worker.js runs independently from server.js
- All crons removed from server.js
- Worker heartbeat visible in admin console
- Failed jobs appear in DLQ and are re-queueable
- Booking confirmation emails sent via queue (not inline)
- PDF generation runs in worker (not API process)

### 9. Recommended Owner Split
- Backend: worker.js, job migration from inline to queue
- Infra: Dockerfile.worker, docker-compose worker service, Redis provisioning
- QA: idempotency tests, duplicate execution prevention test
- Admin/Ops: DLQ monitoring setup, alert thresholds

---

## MODULE 17 — Deployment Support Tasks

### 1. Purpose
Packages the platform into Docker containers, wires the CI/CD pipeline, separates environments (dev/staging/production), and ensures the system can be deployed, rolled back, and monitored reliably.

### 2. Core Backend Parts

Files to create/update:
- backend/Dockerfile — Node.js API container
- backend/Dockerfile.worker — same base image, CMD points to worker.js
- frontend/Dockerfile — Next.js standalone output
- docker-compose.yml — backend, worker, frontend, redis, nginx services
- nginx/nginx.conf — reverse proxy, SSL termination, WebSocket upgrade headers
- .dockerignore files — exclude node_modules, .env, .git, tests/
- .github/workflows/deploy.yml — expanded CI/CD pipeline

CI/CD Pipeline Jobs (deploy.yml):
1. unit-tests — runs backend/tests/unit/ and frontend unit tests
2. integration-tests — runs phase1–phase9 test files against test DB
3. e2e-tests — runs Playwright specs 01–12 against staging
4. load-smoke — runs k6-smoke.js against staging
5. build-and-push — builds Docker images, pushes to registry
6. deploy-staging — deploys to staging environment
7. post-deploy-smoke — runs phase9_smoke.test.js against staging
8. deploy-production — manual approval gate, deploys to production

Environment Separation:
- dev: local docker-compose, NODE_ENV=development, devOTP allowed
- staging: mirrors production config, NODE_ENV=staging, devOTP blocked
- production: NODE_ENV=production, all security gates active

Health Endpoint:
- GET /api/health — returns { status: 'ok' | 'degraded', db: 'connected' | 'disconnected', redis: 'connected' | 'disconnected', worker: 'alive' | 'dead' }
- Returns 200 for ok, 503 for degraded

Security Concerns:
- .env files never in Docker images (injected at runtime via secrets)
- Branch protection on main: require CI pass + 1 reviewer before merge
- Production deploy requires manual approval in GitHub Actions
- Rollback: previous Docker image tag kept for 7 days

### 3. Core Frontend Parts
- next.config.js: output: 'standalone' required for Docker build
- PWA service worker cache version must be bumped on each deploy

### 4. API Dependencies
- GET /api/health — used by load balancer health checks and admin console
- Worker heartbeat Redis key — read by health endpoint

### 5. Build Order
1. worker.js complete (separate container requires separate entry point)
2. Redis provisioned (required by all containers)
3. Dockerfiles for backend, worker, frontend
4. docker-compose.yml
5. Nginx config
6. deploy.yml expanded with all CI jobs
7. Branch protection rules configured
8. Staging environment validated
9. Production smoke test passing

### 6. MVP Status
CRITICAL NOW — required before any public deployment.

### 7. Testing Expectations
- Smoke: phase9_smoke.test.js — 10 production smoke checks (health, auth, chat, booking, doctor listing, admin, worker heartbeat)
- CI: all pipeline jobs pass on every PR to main
- Manual: deploy to staging, run full smoke test, verify rollback procedure works
- Manual: confirm .env values not baked into Docker images

### 8. Delivery Outcome
Done means:
- Docker containers build and run for backend, worker, frontend
- CI/CD pipeline runs all test jobs on every PR
- Production deploy requires manual approval
- /api/health returns degraded when DB or Redis is unavailable
- Rollback to previous image works within 5 minutes
- Branch protection prevents direct pushes to main

### 9. Recommended Owner Split
- Infra: Dockerfiles, docker-compose, nginx config, CI/CD pipeline
- Backend: /api/health endpoint, worker heartbeat
- QA: phase9_smoke.test.js, CI pipeline validation
- Ops: staging environment setup, branch protection rules, rollback procedure

---

## MODULE 18 — Testing Support Tasks

### 1. Purpose
Closes all test gaps across unit, integration, E2E, load, security, and compliance layers. Establishes release gates that must pass before any deployment to production. Testing is not a phase — it runs in parallel with every other module.

### 2. Core Backend Parts

Test Files to Create:
- backend/tests/unit/scoringLogic.test.js — PHQ-9/GAD-7 scoring correctness
- backend/tests/unit/crisisKeywords.test.js — crisis detection keyword matching
- backend/tests/unit/encrypt.test.js — AES-256-GCM encrypt/decrypt round-trip
- backend/tests/unit/waf.test.js — rate limiting, blocked patterns
- backend/tests/unit/sanitize.test.js — input sanitization edge cases
- backend/tests/phase7_booking_integration.test.js — slot availability, double-booking, cross-user isolation
- backend/tests/phase8_consent_integration.test.js — consent creation, retrieval, cross-user isolation
- backend/tests/phase9_smoke.test.js — 10 production smoke checks

Test Files to Extend:
- phase2_functional.test.js — add doctor verification flow gaps
- phase4_api.test.js — add payment, chat, and admin endpoint gaps
- phase5_database.test.js — add health endpoint degraded state test
- phase6_security.test.js — add file upload abuse and sensitive field exposure tests

Load Test Files to Update:
- k6-load.js — add chat SSE load scenario + report generation scenario
- k6-smoke.js — already exists, verify it covers all critical paths

### 3. Core Frontend Parts

E2E Test Files to Create (Playwright):
- frontend/tests/e2e/09-booking-flow.spec.ts — full booking flow in test mode
- frontend/tests/e2e/10-doctor-verification.spec.ts — admin verification workflow
- frontend/tests/e2e/11-admin-console.spec.ts — admin login, role sections, audit log
- frontend/tests/e2e/12-reports.spec.ts — generate report, poll, download

Existing E2E Files to Verify:
- 01-landing.spec.ts, 02-auth.spec.ts, 03-assessment.spec.ts
- 04-doctors.spec.ts, 05-dashboard.spec.ts, 06-chat.spec.ts
- 07-security.spec.ts, 08-ui-states.spec.ts

### 4. Release Gates (all must pass before production deploy)

| Gate | Test File | Must Pass |
|---|---|---|
| Requirements | phase1_requirements.test.js | Yes |
| Functional | phase2_functional.test.js | Yes |
| API contracts | phase4_api.test.js | Yes |
| Database | phase5_database.test.js | Yes |
| Security | phase6_security.test.js | Yes |
| Booking integration | phase7_booking_integration.test.js | Yes |
| Consent integration | phase8_consent_integration.test.js | Yes |
| Production smoke | phase9_smoke.test.js | Yes |
| Payment + notifications | phase10_payment_notification.test.js | Yes |
| DPDP compliance | phase11_compliance.test.js | Yes |
| Production readiness | phase12_production_readiness.test.js | Yes |
| Crisis detection | unit/crisisKeywords.test.js | Yes |
| E2E suite | specs 01–12 | Yes |
| Load smoke | k6-smoke.js | Yes |

### 5. Build Order
1. Unit tests — can start immediately (no dependencies)
2. Integration tests — require relevant modules to be implemented
3. E2E tests — require frontend pages to be implemented
4. Load tests — require staging environment
5. Smoke test — requires all modules complete + staging deployed
6. CI pipeline — wires all tests as release gates

### 6. MVP Status
CRITICAL NOW — no production deploy without all release gates passing.

### 7. Testing Expectations by Type

Unit:
- scoringLogic: all PHQ-9/GAD-7 severity bands correct
- crisisKeywords: all crisis phrases detected, no false negatives on common phrases
- encrypt: encrypt ? decrypt returns original value; different keys produce different output
- waf: rate limit triggers at correct threshold; blocked patterns rejected
- sanitize: XSS payloads stripped; SQL injection patterns rejected

Integration:
- phase7: slot booked ? unavailable to second user; same user cannot double-book same slot
- phase8: consent toggle creates new ConsentLog; old record not modified; cross-user isolation enforced

Security:
- phase6: JWT expiry enforced; refresh token invalidated on logout; admin 2FA required; sensitive fields not in responses; file upload MIME type enforced

Compliance:
- phase11: consent log immutable; Download My Data returns all user data; Delete Account anonymizes PII; DPDP retention periods respected

E2E:
- 09-booking-flow: select slot ? pay (test mode) ? confirmation screen ? booking appears in list
- 10-doctor-verification: admin logs in ? approves doctor through 3 layers ? doctor receives email
- 11-admin-console: admin views metrics ? moderation queue ? audit log
- 12-reports: generate report ? poll ? download PDF

### 8. Delivery Outcome
Done means:
- All 12 phase test files pass
- All E2E specs 01–12 pass against staging
- k6-smoke.js passes against staging
- Unit tests for all 5 utility files pass
- CI pipeline runs all gates on every PR
- Zero known failing tests at time of production deploy

### 9. Recommended Owner Split
- QA: all unit tests, phase7–9 new files, extensions to phase2/4/5/6, E2E specs 09–12
- Backend: fix any failures in phase tests as modules are implemented
- Frontend: fix any failures in E2E specs as pages are implemented
- Infra: wire all test jobs into CI pipeline, configure load test environment
- Ops: UAT execution (8 manual scenarios), sign-off on production readiness checklist

---

## Summary: Module Build Order and MVP Status

| # | Module | MVP Status | Must Complete Before |
|---|---|---|---|
| 1 | Auth | CRITICAL NOW | Everything |
| 2 | Onboarding | CRITICAL NOW | Dashboard |
| 3 | Dashboard | CRITICAL NOW | All user modules |
| 4 | AI Chat | CRITICAL NOW | — |
| 5 | Assessments | IMPORTANT NEXT | Reports |
| 6 | Mood Logs | IMPORTANT NEXT | Reports |
| 7 | Journal | IMPORTANT NEXT | — |
| 8 | Doctor Verification | CRITICAL NOW | Doctor Listing, Bookings |
| 9 | Doctor Listing and Profile | CRITICAL NOW | Bookings |
| 10 | Bookings | CRITICAL NOW | Reports |
| 11 | Reports and Progress | IMPORTANT NEXT | — |
| 12 | Settings and Privacy | IMPORTANT NEXT | — |
| 13 | Community and Forum | IMPORTANT NEXT | — |
| 14 | Admin Console | IMPORTANT NEXT | Doctor Verification |
| 15 | Doctor Dashboard | IMPORTANT NEXT | Doctor Verification, Bookings |
| 16 | Worker and Jobs | CRITICAL NOW | Deployment |
| 17 | Deployment | CRITICAL NOW | All modules |
| 18 | Testing | CRITICAL NOW | Runs parallel to all |
