# MindGuard AI — API Route & Contract Blueprint

> Documentation only. No code. No Express files.
> This is the canonical backend/frontend contract foundation for all implementation work.
> Aligned with: database-schema-blueprint, MASTER-EXECUTION-ROADMAP, auth-trust-architecture, admin-console specs.

---

## PART 0 — CONVENTIONS

---

### 0.1 Standard Response Shapes

All API responses follow a consistent envelope. Frontend must never assume a raw value — always unwrap from `data`.

**Success (single resource)**
```json
{
  "success": true,
  "data": { ... }
}
```

**Success (list/paginated)**
```json
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 143,
      "totalPages": 8,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

**Error (generic)**
```json
{
  "success": false,
  "message": "Human-readable error description",
  "code": "ERROR_CODE_CONSTANT"
}
```

**Validation error (field-level)**
```json
{
  "success": false,
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "errors": [
    { "field": "email", "message": "Must be a valid email address" },
    { "field": "password", "message": "Must be at least 8 characters" }
  ]
}
```

**Rate limit error**
```json
{
  "success": false,
  "message": "Too many requests. Please wait 15 minutes.",
  "code": "RATE_LIMITED",
  "retryAfter": 900
}
```

---

### 0.2 Auth & Role Conventions

| Symbol | Meaning |
|---|---|
| PUBLIC | No token required |
| AUTH | Valid JWT access token required (`Authorization: Bearer <token>`) |
| AUTH + DOCTOR | JWT must belong to a doctor account |
| AUTH + ADMIN | JWT must belong to an admin/developer role |
| AUTH + OWNER | JWT user must own the resource (userId match) |
| AUTH + DOCTOR_OR_OWNER | Either the linked doctor or the patient who owns the record |

Token delivery: `Authorization: Bearer <accessToken>` header on all AUTH routes.

Access token lifetime: 15 minutes (MVP hardening requirement).
Refresh token: httpOnly cookie or body, 7-day TTL, Redis-backed hash.

---

### 0.3 Pagination Conventions

All list endpoints accept:
- `page` (default: 1)
- `limit` (default: 20, max: 100)

Cursor-based pagination is reserved for high-volume collections (chatMessages, auditLogs) — marked where applicable.

---

### 0.4 Sensitive Route Markers

Routes marked `[SENSITIVE]` require:
- Stricter rate limiting
- AuditLog entry on every call
- Signed/private URLs in responses (never raw object storage URLs)
- PII masking in logs

Routes marked `[IMMUTABLE]` write records that must never be updated or deleted (consentLogs, auditLogs, doctorVerificationLogs).

Routes marked `[PHI]` handle Protected Health Information — responses must never be cached by CDN or logged in plaintext.

---

### 0.5 Readiness Markers

| Marker | Meaning |
|---|---|
| `[MVP]` | Required before public launch |
| `[BETA]` | Can ship behind feature flag |
| `[FUTURE]` | Post-launch, requires new infrastructure |

---

## PART 1 — AUTH MODULE

Base path: `/api/auth`

---

### Route List

| Method | Path | Purpose | Readiness |
|---|---|---|---|
| POST | /register | Create new user account | [MVP] |
| POST | /login | Email/password login | [MVP] |
| POST | /google | Google OAuth login/register | [MVP] |
| POST | /refresh | Rotate access token using refresh token | [MVP] |
| POST | /logout | Invalidate refresh token | [MVP] |
| GET | /me | Get current user profile | [MVP] |
| PUT | /profile | Update user profile fields | [MVP] |
| PUT | /onboarding | Save onboarding step data | [MVP] |
| POST | /verify-email/request | Send email verification OTP | [MVP] |
| POST | /verify-email/confirm | Confirm email with OTP | [MVP] |
| POST | /forgot-password | Request password reset OTP | [MVP] |
| POST | /reset-password | Verify OTP and set new password | [MVP] |
| POST | /send-otp | Send phone OTP for login | [MVP] |
| POST | /verify-otp | Verify phone OTP and login | [MVP] |
| GET | /privacy | Get user privacy/consent settings | [MVP] |
| PUT | /privacy | Update privacy/consent settings | [MVP] [SENSITIVE] |
| GET | /activity | Get recent account activity log | [MVP] |
| DELETE | /account | Soft-delete account (GDPR erasure) | [MVP] [SENSITIVE] |
| POST | /contact | Public inquiry / institution demo request | [MVP] |

---

### Contracts

**POST /register**
- Auth: PUBLIC
- Rate limit: 5 per IP per hour
- Request body:
```json
{
  "name": "string, required",
  "email": "string, required, valid email",
  "password": "string, required, min 8 chars",
  "phone": "string, optional",
  "preferredLanguage": "en | hi | mr, optional, default en"
}
```
- Response 201:
```json
{
  "success": true,
  "data": {
    "accessToken": "string",
    "user": {
      "_id": "string",
      "name": "string",
      "email": "string",
      "role": "user",
      "isVerified": false,
      "onboardingCompleted": false,
      "subscriptionId": null
    }
  }
}
```
- Errors: 400 VALIDATION_ERROR, 409 EMAIL_ALREADY_EXISTS

---

**POST /login**
- Auth: PUBLIC
- Rate limit: 10 per IP per 15 min
- Request body:
```json
{
  "email": "string, required",
  "password": "string, required",
  "twoFactorCode": "string, optional — required if 2FA enabled"
}
```
- Response 200:
```json
{
  "success": true,
  "data": {
    "accessToken": "string",
    "requiresTwoFactor": false,
    "user": {
      "_id": "string",
      "name": "string",
      "email": "string",
      "role": "string",
      "isVerified": "boolean",
      "onboardingCompleted": "boolean",
      "twoFactorEnabled": "boolean",
      "subscriptionId": "string | null"
    }
  }
}
```
- If 2FA required but not provided, return 200 with `requiresTwoFactor: true` and no accessToken.
- Errors: 401 INVALID_CREDENTIALS, 401 ACCOUNT_SUSPENDED, 403 TWO_FACTOR_REQUIRED, 429 RATE_LIMITED

---

**POST /refresh**
- Auth: PUBLIC (refresh token in body or httpOnly cookie)
- Request body:
```json
{ "refreshToken": "string, required if not in cookie" }
```
- Response 200:
```json
{
  "success": true,
  "data": { "accessToken": "string" }
}
```
- Errors: 401 INVALID_REFRESH_TOKEN, 401 REFRESH_TOKEN_EXPIRED

---

**GET /me**
- Auth: AUTH
- Response 200:
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "string",
      "name": "string",
      "email": "string",
      "phone": "string | null",
      "role": "string",
      "avatarUrl": "string | null",
      "preferredLanguage": "string",
      "timezone": "string",
      "isVerified": "boolean",
      "onboardingCompleted": "boolean",
      "twoFactorEnabled": "boolean",
      "consentGiven": "boolean",
      "subscriptionId": "string | null",
      "createdAt": "ISO date"
    }
  }
}
```
- Never return: passwordHash, twoFactorSecret, deletedAt

---

**PUT /privacy** [SENSITIVE] [IMMUTABLE side-effect]
- Auth: AUTH
- Request body:
```json
{
  "dataProcessing": "boolean",
  "marketing": "boolean",
  "sharing": "boolean"
}
```
- Side effect: writes a new consentLog record (immutable audit trail)
- Response 200: `{ "success": true, "data": { "privacy": { ... updated fields } } }`
- Errors: 400 VALIDATION_ERROR

---

**DELETE /account** [SENSITIVE]
- Auth: AUTH
- Request body:
```json
{ "password": "string, required for confirmation" }
```
- Behavior: sets `deletedAt`, anonymizes PII fields, invalidates all tokens
- Side effect: AuditLog entry, consentLog revocation entry
- Response 200: `{ "success": true, "message": "Account scheduled for deletion." }`
- Errors: 401 INVALID_PASSWORD

---

## PART 2 — DOCTOR AUTH MODULE

Base path: `/api/doctor-auth`

---

### Route List

| Method | Path | Purpose | Readiness |
|---|---|---|---|
| POST | /register-auth | Step 1: submit doctor registration info | [MVP] |
| POST | /setup-password | Step 2: set password after email verification | [MVP] |
| POST | /login | Doctor email/password login | [MVP] [SENSITIVE] |
| POST | /refresh | Rotate doctor access token | [MVP] |
| POST | /logout | Invalidate doctor refresh token | [MVP] |
| GET | /me | Get current doctor profile | [MVP] |
| PUT | /profile | Update doctor profile fields | [MVP] |
| POST | /2fa/setup | Initiate 2FA setup (mandatory for approved doctors) | [MVP] |
| POST | /2fa/verify | Confirm 2FA TOTP code | [MVP] |
| POST | /forgot-password | Request password reset | [MVP] |
| POST | /reset-password | Verify OTP and set new password | [MVP] |

---

### Contracts

**POST /register-auth**
- Auth: PUBLIC
- Rate limit: 3 per IP per day
- Request body:
```json
{
  "name": "string, required",
  "email": "string, required",
  "phone": "string, required",
  "specializations": ["string array, required, min 1"],
  "licenseNumber": "string, required",
  "licenseCountry": "string, required",
  "yearsOfExperience": "number, required",
  "bio": "string, optional",
  "consultationFee": "number, required"
}
```
- Response 201:
```json
{
  "success": true,
  "data": {
    "doctorId": "string",
    "message": "Registration received. Check your email to set your password."
  }
}
```
- Side effect: sends setup-password email, creates doctor record with `verificationStatus: pending`
- Errors: 409 EMAIL_ALREADY_EXISTS, 400 VALIDATION_ERROR

---

**POST /login** [SENSITIVE]
- Auth: PUBLIC
- Rate limit: 10 per IP per 15 min; lockout after 5 failed attempts (30-min Redis lockout)
- Request body:
```json
{
  "email": "string, required",
  "password": "string, required",
  "twoFactorCode": "string — required once doctor is approved and 2FA enforced"
}
```
- Response 200:
```json
{
  "success": true,
  "data": {
    "accessToken": "string",
    "requiresTwoFactor": "boolean",
    "doctor": {
      "_id": "string",
      "name": "string",
      "email": "string",
      "verificationStatus": "pending | approved | rejected | suspended",
      "isVerified": "boolean",
      "twoFactorEnabled": "boolean"
    }
  }
}
```
- Errors: 401 INVALID_CREDENTIALS, 403 ACCOUNT_LOCKED, 403 ACCOUNT_SUSPENDED, 403 TWO_FACTOR_REQUIRED

---

**GET /me**
- Auth: AUTH + DOCTOR
- Response: same shape as user /me but with doctor-specific fields:
  - `specializations`, `languages`, `bio`, `profilePhotoUrl`, `yearsOfExperience`, `consultationFee`, `availabilitySlots`, `rating`, `totalReviews`, `verificationStatus`, `isVerified`
- Never return: passwordHash, twoFactorSecret, licenseNumber, bankAccountRef

---

## PART 3 — USER PROFILE & ONBOARDING MODULE

Base path: `/api/auth` (profile routes live under auth)

---

### Route List

| Method | Path | Purpose | Readiness |
|---|---|---|---|
| GET | /auth/me | Get full profile | [MVP] |
| PUT | /auth/profile | Update name, avatar, language, timezone | [MVP] |
| PUT | /auth/onboarding | Save onboarding phase data | [MVP] |
| POST | /upload/avatar | Upload profile photo | [MVP] |
| GET | /auth/activity | Recent account activity | [MVP] |

---

### Contracts

**PUT /auth/onboarding**
- Auth: AUTH
- Purpose: saves onboarding step data incrementally; frontend calls this per step
- Request body:
```json
{
  "step": "number, 1–5",
  "data": {
    "age": "number, optional",
    "gender": "string, optional",
    "primaryConcern": "string, optional",
    "therapyGoals": ["string array, optional"],
    "previousTherapy": "boolean, optional",
    "preferredLanguage": "string, optional",
    "timezone": "string, optional",
    "completed": "boolean — true only on final step"
  }
}
```
- Response 200:
```json
{
  "success": true,
  "data": {
    "onboardingCompleted": "boolean",
    "nextStep": "number | null"
  }
}
```
- Note: when `completed: true`, sets `onboardingCompleted: true` on user and triggers initial assessment recommendation
- Errors: 400 VALIDATION_ERROR, 400 INVALID_STEP

---

**POST /upload/avatar**
- Auth: AUTH
- Content-Type: multipart/form-data
- Field: `avatar` (image file, max 5MB, jpg/png/webp only)
- Response 200:
```json
{
  "success": true,
  "data": { "avatarUrl": "string — CDN URL" }
}
```
- Errors: 400 INVALID_FILE_TYPE, 413 FILE_TOO_LARGE

---

## PART 4 — DASHBOARD MODULE

Base path: `/api/analytics`

The dashboard is a single consolidated API call. Frontend must not make 5 separate calls to populate the dashboard — one endpoint returns everything needed.

---

### Route List

| Method | Path | Purpose | Readiness |
|---|---|---|---|
| GET | /analytics/dashboard | Consolidated dashboard data | [MVP] |
| GET | /analytics/progress | Progress/trend data for reports page | [MVP] |
| GET | /analytics/weekly-summary | Weekly mental health summary | [MVP] |

---

### Contracts

**GET /analytics/dashboard**
- Auth: AUTH
- Purpose: single call that returns all dashboard widgets
- Response 200:
```json
{
  "success": true,
  "data": {
    "user": {
      "name": "string",
      "streakDays": "number",
      "onboardingCompleted": "boolean"
    },
    "moodSummary": {
      "todayScore": "number | null",
      "weekAverage": "number",
      "trend": "up | down | stable"
    },
    "upcomingSession": {
      "bookingId": "string | null",
      "doctorName": "string | null",
      "scheduledAt": "ISO date | null",
      "sessionType": "video | audio | chat | null"
    },
    "latestAssessment": {
      "type": "string | null",
      "severityLevel": "string | null",
      "completedAt": "ISO date | null"
    },
    "chatUsage": {
      "messagesUsedToday": "number",
      "dailyLimit": "number | -1 for unlimited",
      "planName": "string"
    },
    "careRecommendations": [
      {
        "_id": "string",
        "title": "string",
        "type": "string",
        "status": "active | dismissed"
      }
    ],
    "recentNotifications": [
      {
        "_id": "string",
        "title": "string",
        "body": "string",
        "isRead": "boolean",
        "createdAt": "ISO date"
      }
    ]
  }
}
```
- Note: this is a read-heavy endpoint — cache in Redis with 60s TTL per userId, invalidate on mood log, booking, or notification write

---

**GET /analytics/progress**
- Auth: AUTH
- Query params: `range` (7d | 30d | 90d, default 30d)
- Response 200:
```json
{
  "success": true,
  "data": {
    "moodTrend": [
      { "date": "YYYY-MM-DD", "score": "number", "emotions": ["string"] }
    ],
    "assessmentHistory": [
      { "type": "string", "score": "number", "severityLevel": "string", "completedAt": "ISO date" }
    ],
    "sessionCount": "number",
    "journalEntryCount": "number",
    "programsEnrolled": "number",
    "programsCompleted": "number"
  }
}
```

---

## PART 5 — AI CHAT MODULE

Base path: `/api/chat`

---

### Route List

| Method | Path | Purpose | Readiness |
|---|---|---|---|
| POST | /chat/send | Send message, get AI response (SSE stream) | [MVP] [PHI] |
| GET | /chat/sessions | List user's chat sessions | [MVP] |
| GET | /chat/history/:sessionId | Get messages for a session | [MVP] [PHI] |
| GET | /chat/analysis | Get recent session analysis/insights | [MVP] |
| GET | /chat/search | Search chat history by keyword | [MVP] [PHI] |
| DELETE | /chat/clear | Clear all chat history | [MVP] [SENSITIVE] |

---

### Contracts

**POST /chat/send** [PHI]
- Auth: AUTH
- Rate limit: 60 messages per minute per user
- Request body:
```json
{
  "message": "string, required, max 2000 chars",
  "sessionId": "string, optional — omit to start new session",
  "language": "en | hi | mr, optional"
}
```
- Response: Server-Sent Events (SSE) stream
  - Content-Type: `text/event-stream`
  - Each chunk: `data: {"token": "string", "done": false}`
  - Final chunk: `data: {"token": "", "done": true, "crisisDetected": false, "sessionId": "string", "messageId": "string"}`
- If crisis detected: final chunk includes `"crisisDetected": true, "crisisResources": [{"name": "string", "phone": "string"}]`
- Subscription gate: if free plan and daily limit exceeded, return 402 CHAT_LIMIT_REACHED before streaming
- Errors: 400 MESSAGE_TOO_LONG, 402 CHAT_LIMIT_REACHED, 503 AI_UNAVAILABLE

---

**GET /chat/history/:sessionId** [PHI]
- Auth: AUTH + OWNER
- Query params: `cursor` (ISO date for cursor-based pagination), `limit` (default 50)
- Response 200:
```json
{
  "success": true,
  "data": {
    "session": {
      "_id": "string",
      "title": "string",
      "status": "active | ended | archived",
      "crisisDetected": "boolean",
      "createdAt": "ISO date"
    },
    "messages": [
      {
        "_id": "string",
        "role": "user | assistant",
        "content": "string",
        "crisisFlag": "boolean",
        "createdAt": "ISO date"
      }
    ],
    "nextCursor": "ISO date | null"
  }
}
```
- Note: cursor-based pagination — do not use offset for this collection

---

**DELETE /chat/clear** [SENSITIVE]
- Auth: AUTH
- Behavior: soft-archives all sessions for the user; does not hard-delete (compliance)
- Response 200: `{ "success": true, "message": "Chat history archived." }`
- Side effect: AuditLog entry

---

## PART 6 — ASSESSMENTS MODULE

Base path: `/api/assessments`

---

### Route List

| Method | Path | Purpose | Readiness |
|---|---|---|---|
| GET | /assessments/questions/:type | Get questions for an assessment type | [MVP] |
| POST | /assessments/submit | Submit completed assessment | [MVP] [PHI] |
| GET | /assessments/history | Get all past assessments | [MVP] [PHI] |
| GET | /assessments/latest | Get most recent assessment result | [MVP] [PHI] |

---

### Contracts

**GET /assessments/questions/:type**
- Auth: AUTH
- Params: `type` = PHQ9 | GAD7 | custom | onboarding
- Response 200:
```json
{
  "success": true,
  "data": {
    "type": "string",
    "title": "string",
    "description": "string",
    "questions": [
      {
        "id": "number",
        "text": "string",
        "options": [
          { "value": "number", "label": "string" }
        ]
      }
    ]
  }
}
```
- Errors: 400 INVALID_ASSESSMENT_TYPE

---

**POST /assessments/submit** [PHI]
- Auth: AUTH
- Rate limit: 10 per user per hour
- Request body:
```json
{
  "assessmentType": "PHQ9 | GAD7 | custom | onboarding",
  "responses": [
    { "questionId": "number", "answer": "number" }
  ]
}
```
- Response 201:
```json
{
  "success": true,
  "data": {
    "assessmentId": "string",
    "totalScore": "number",
    "severityLevel": "minimal | mild | moderate | severe",
    "recommendations": ["string"],
    "completedAt": "ISO date"
  }
}
```
- Side effect: if severityLevel is moderate or severe, triggers careRecommendation creation
- Errors: 400 VALIDATION_ERROR, 400 INVALID_ASSESSMENT_TYPE

---

**GET /assessments/history** [PHI]
- Auth: AUTH
- Query params: `page`, `limit`, `type` (filter by assessment type)
- Response 200: paginated list of past assessments (score, severityLevel, completedAt — no raw responses in list view)

---

## PART 7 — MOOD LOGS MODULE

Base path: `/api/mood`

---

### Route List

| Method | Path | Purpose | Readiness |
|---|---|---|---|
| POST | /mood | Log today's mood | [MVP] |
| GET | /mood | Get mood log history | [MVP] |
| GET | /mood/today | Get today's mood entry | [MVP] |
| PUT | /mood/:id | Update a mood entry | [MVP] |
| DELETE | /mood/:id | Delete a mood entry | [MVP] |

---

### Contracts

**POST /mood**
- Auth: AUTH
- Request body:
```json
{
  "score": "number, required, 1–10",
  "emotions": ["string array, optional, max 5 tags"],
  "note": "string, optional, max 500 chars"
}
```
- Response 201:
```json
{
  "success": true,
  "data": {
    "_id": "string",
    "score": "number",
    "emotions": ["string"],
    "note": "string | null",
    "loggedAt": "ISO date"
  }
}
```
- Side effect: invalidates dashboard Redis cache for this user
- Errors: 400 VALIDATION_ERROR, 409 ALREADY_LOGGED_TODAY (one entry per day enforced)

---

**GET /mood**
- Auth: AUTH
- Query params: `page`, `limit`, `from` (ISO date), `to` (ISO date)
- Response 200: paginated mood log list

---

## PART 8 — JOURNAL MODULE

Base path: `/api/journal`

---

### Route List

| Method | Path | Purpose | Readiness |
|---|---|---|---|
| POST | /journal | Create journal entry | [MVP] [PHI] |
| GET | /journal | List journal entries (titles only) | [MVP] [PHI] |
| GET | /journal/:id | Get full journal entry | [MVP] [PHI] |
| PUT | /journal/:id | Update journal entry | [MVP] [PHI] |
| DELETE | /journal/:id | Soft-delete journal entry | [MVP] [PHI] |

---

### Contracts

**POST /journal** [PHI]
- Auth: AUTH
- Request body:
```json
{
  "title": "string, required, max 200 chars",
  "content": "string, required, max 10000 chars",
  "mood": "string, optional",
  "tags": ["string array, optional, max 10"]
}
```
- Response 201:
```json
{
  "success": true,
  "data": {
    "_id": "string",
    "title": "string",
    "mood": "string | null",
    "tags": ["string"],
    "wordCount": "number",
    "createdAt": "ISO date"
  }
}
```
- Note: content is encrypted at rest; never returned in list view, only in single-entry GET

**GET /journal** [PHI]
- Auth: AUTH
- Returns titles, mood, tags, wordCount, createdAt — never content in list view
- Query params: `page`, `limit`, `tag` (filter by tag)

**GET /journal/:id** [PHI]
- Auth: AUTH + OWNER
- Returns full entry including content
- Errors: 403 FORBIDDEN (if not owner), 404 NOT_FOUND

---

## PART 9 — DOCTORS MODULE

Base path: `/api/doctors`

---

### Route List

| Method | Path | Purpose | Readiness |
|---|---|---|---|
| GET | /doctors | List verified doctors with filters | [MVP] |
| GET | /doctors/match | AI-matched doctor recommendations | [MVP] |
| GET | /doctors/:id | Get doctor public profile | [MVP] |
| GET | /doctors/:id/slots | Get available booking slots | [MVP] |
| GET | /doctors/:id/completeness | Get profile completeness score | [MVP] |
| POST | /doctors/register | Submit doctor registration | [MVP] |
| POST | /doctors/:id/review | Submit a review for a doctor | [MVP] |

---

### Contracts

**GET /doctors**
- Auth: PUBLIC (basic list); AUTH (for personalized sort/match signals)
- Rate limit: 300 per IP per 15 min
- Query params:
  - `specialization` (string)
  - `language` (string)
  - `minFee` / `maxFee` (number)
  - `minRating` (number)
  - `available` (boolean — only show doctors with open slots)
  - `page`, `limit`
  - `sort` (rating | fee_asc | fee_desc | newest)
- Response 200:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "_id": "string",
        "name": "string",
        "specializations": ["string"],
        "languages": ["string"],
        "bio": "string",
        "profilePhotoUrl": "string",
        "yearsOfExperience": "number",
        "consultationFee": "number",
        "rating": "number",
        "totalReviews": "number",
        "isVerified": "boolean",
        "nextAvailableSlot": "ISO date | null"
      }
    ],
    "pagination": { ... }
  }
}
```
- Never return: passwordHash, licenseNumber, bankAccountRef, twoFactorSecret, email, phone

---

**GET /doctors/match**
- Auth: AUTH
- Purpose: returns AI-recommended doctors based on user's latest assessment and onboarding data
- Response 200:
```json
{
  "success": true,
  "data": {
    "matchReason": "string — e.g. Based on your PHQ-9 score and preference for Hindi",
    "doctors": [ { ... same shape as list item } ]
  }
}
```

---

**GET /doctors/:id/slots**
- Auth: AUTH
- Query params: `from` (ISO date), `to` (ISO date, max 14 days range)
- Response 200:
```json
{
  "success": true,
  "data": {
    "doctorId": "string",
    "slots": [
      {
        "date": "YYYY-MM-DD",
        "times": [
          { "startTime": "HH:MM", "available": "boolean" }
        ]
      }
    ]
  }
}
```

---

**POST /doctors/:id/review**
- Auth: AUTH
- Rate limit: 3 per user per hour per doctor
- Constraint: user must have a completed booking with this doctor
- Request body:
```json
{
  "rating": "number, required, 1–5",
  "comment": "string, optional, max 500 chars"
}
```
- Response 201: `{ "success": true, "data": { "reviewId": "string" } }`
- Errors: 403 NO_COMPLETED_BOOKING, 409 ALREADY_REVIEWED

---

## PART 10 — DOCTOR VERIFICATION MODULE

Base path: `/api/admin/doctors` (admin-gated) and `/api/doctor-auth` (doctor-facing)

This module is [SENSITIVE] throughout. Every action writes an AuditLog entry.

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| POST | /upload/doctor-document | Upload verification document | AUTH + DOCTOR | [MVP] [SENSITIVE] |
| GET | /admin/doctors | List all doctors with verification status | AUTH + ADMIN | [MVP] |
| GET | /admin/doctors/:id/verification | Get full verification detail + documents | AUTH + ADMIN | [MVP] [SENSITIVE] |
| PUT | /admin/doctors/:id/verification-layer | Approve/reject a verification layer | AUTH + ADMIN | [MVP] [SENSITIVE] [IMMUTABLE side-effect] |
| PUT | /admin/doctors/:id/verify | Legacy: full approve shortcut | AUTH + ADMIN | [MVP] [SENSITIVE] |
| GET | /admin/doctors/:id/document-url | Get signed URL for a document | AUTH + ADMIN | [MVP] [SENSITIVE] |

---

### Contracts

**POST /upload/doctor-document** [SENSITIVE]
- Auth: AUTH + DOCTOR
- Content-Type: multipart/form-data
- Fields:
  - `document` (file, required, max 10MB, pdf/jpg/png only)
  - `documentType` (license | degree | nationalId | other)
- Response 201:
```json
{
  "success": true,
  "data": {
    "documentId": "string",
    "documentType": "string",
    "status": "pending",
    "uploadedAt": "ISO date"
  }
}
```
- Note: fileUrl stored as private Cloudinary public_id only — never returned to client
- Errors: 400 INVALID_FILE_TYPE, 413 FILE_TOO_LARGE, 400 INVALID_DOCUMENT_TYPE

---

**PUT /admin/doctors/:id/verification-layer** [SENSITIVE] [IMMUTABLE side-effect]
- Auth: AUTH + ADMIN (requires 2FA)
- Request body:
```json
{
  "layer": "number, 1 | 2 | 3",
  "action": "approve | reject | needs_correction",
  "reason": "string, required if action is reject or needs_correction",
  "documentIds": ["string array, optional — documents reviewed in this action"]
}
```
- Response 200:
```json
{
  "success": true,
  "data": {
    "doctorId": "string",
    "layer": "number",
    "action": "string",
    "newVerificationStatus": "string",
    "isFullyVerified": "boolean"
  }
}
```
- Side effects:
  - Writes immutable DoctorVerificationLog entry
  - Sends email to doctor (approval / rejection / correction request)
  - If layer 3 approved: sets `isVerified: true`, enforces 2FA requirement
- Errors: 400 INVALID_LAYER, 400 INVALID_ACTION, 404 DOCTOR_NOT_FOUND

---

**GET /admin/doctors/:id/document-url** [SENSITIVE]
- Auth: AUTH + ADMIN (requires 2FA)
- Response 200:
```json
{
  "success": true,
  "data": {
    "documentId": "string",
    "signedUrl": "string — 15-minute TTL signed URL",
    "expiresAt": "ISO date"
  }
}
```
- Side effect: AuditLog entry recording which admin accessed which document
- Errors: 404 DOCUMENT_NOT_FOUND, 403 FORBIDDEN

---

## PART 11 — BOOKINGS MODULE

Base path: `/api/bookings`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| POST | /bookings/create | Create a new booking | AUTH | [MVP] |
| POST | /bookings/:id/pay | Process payment for booking | AUTH | [MVP] [SENSITIVE] |
| GET | /bookings/my | List user's bookings | AUTH | [MVP] |
| GET | /bookings/:id | Get booking detail | AUTH + OWNER | [MVP] |
| PUT | /bookings/:id/cancel | Cancel a booking | AUTH + OWNER | [MVP] |
| PUT | /bookings/:id/reschedule | Reschedule a booking | AUTH + OWNER | [MVP] |
| GET | /bookings/:id/invoice | Get invoice for a booking | AUTH + OWNER | [MVP] |
| GET | /bookings/:id/invoice/download | Download invoice PDF | AUTH + OWNER | [MVP] |

---

### Contracts

**POST /bookings/create**
- Auth: AUTH
- Rate limit: 5 per user per hour
- Request body:
```json
{
  "doctorId": "string, required",
  "scheduledAt": "ISO date, required",
  "sessionType": "video | audio | chat, required",
  "couponCode": "string, optional"
}
```
- Response 201:
```json
{
  "success": true,
  "data": {
    "bookingId": "string",
    "doctorId": "string",
    "doctorName": "string",
    "scheduledAt": "ISO date",
    "sessionType": "string",
    "consultationFee": "number",
    "discountAmount": "number",
    "finalAmount": "number",
    "currency": "string",
    "status": "pending",
    "razorpayOrderId": "string — Razorpay order created server-side"
  }
}
```
- Note: coupon validation is server-side only — client discount amount is never trusted
- Errors: 400 SLOT_UNAVAILABLE, 400 DOCTOR_NOT_VERIFIED, 400 INVALID_COUPON, 409 DOUBLE_BOOKING

---

**POST /bookings/:id/pay** [SENSITIVE]
- Auth: AUTH + OWNER
- Request body:
```json
{
  "razorpayPaymentId": "string, required",
  "razorpayOrderId": "string, required",
  "razorpaySignature": "string, required"
}
```
- Behavior: server verifies HMAC-SHA256 signature before updating booking status
- Response 200:
```json
{
  "success": true,
  "data": {
    "bookingId": "string",
    "status": "confirmed",
    "paymentId": "string",
    "invoiceId": "string",
    "roomId": "string — Daily.co room reference"
  }
}
```
- Side effects: creates Payment record, creates Invoice, sends confirmation email + notification, creates Daily.co room
- Errors: 400 SIGNATURE_INVALID, 409 ALREADY_PAID, 404 BOOKING_NOT_FOUND

---

**GET /bookings/my**
- Auth: AUTH
- Query params: `status` (pending | confirmed | completed | cancelled), `page`, `limit`
- Response 200: paginated list with booking summary (no intake form content, no session notes)

---

**PUT /bookings/:id/cancel**
- Auth: AUTH + OWNER (or AUTH + DOCTOR for their own bookings)
- Request body:
```json
{ "reason": "string, optional" }
```
- Response 200: `{ "success": true, "data": { "bookingId": "string", "status": "cancelled", "refundEligible": "boolean" } }`
- Errors: 400 CANNOT_CANCEL_COMPLETED, 400 CANCELLATION_WINDOW_EXPIRED

---

## PART 12 — INTAKE FORMS MODULE

Base path: `/api/intake`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| POST | /intake/:bookingId | Submit intake form for a booking | AUTH + OWNER | [MVP] [PHI] |
| GET | /intake/:bookingId | Get intake form (user or linked doctor) | AUTH + DOCTOR_OR_OWNER | [MVP] [PHI] [SENSITIVE] |

---

### Contracts

**POST /intake/:bookingId** [PHI]
- Auth: AUTH + OWNER
- Request body:
```json
{
  "responses": [
    { "question": "string", "answer": "string" }
  ]
}
```
- Response 201: `{ "success": true, "data": { "intakeFormId": "string", "submittedAt": "ISO date" } }`
- Errors: 404 BOOKING_NOT_FOUND, 403 NOT_YOUR_BOOKING, 409 ALREADY_SUBMITTED

**GET /intake/:bookingId** [PHI] [SENSITIVE]
- Auth: AUTH + DOCTOR_OR_OWNER
- Response 200: full intake form with responses
- Side effect: AuditLog entry when doctor accesses patient intake form

---

## PART 13 — SESSION SUMMARIES MODULE

Base path: `/api/sessions`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| GET | /sessions/my-history | List user's completed sessions | AUTH | [MVP] |
| POST | /sessions/create-room | Create Daily.co video room | AUTH | [MVP] |
| POST | /sessions/:bookingId/complete | Mark session as complete | AUTH + DOCTOR | [MVP] |
| POST | /sessions/:bookingId/generate-summary | Generate AI session summary | AUTH + DOCTOR | [MVP] [PHI] |
| GET | /sessions/:bookingId/summary | Get session summary | AUTH + DOCTOR_OR_OWNER | [MVP] [PHI] [SENSITIVE] |
| PUT | /sessions/:bookingId/doctor-notes | Save/update doctor notes | AUTH + DOCTOR | [MVP] [PHI] [SENSITIVE] |
| GET | /sessions/:bookingId/report/download | Download session PDF report | AUTH + DOCTOR_OR_OWNER | [MVP] [SENSITIVE] |

---

### Contracts

**GET /sessions/:bookingId/summary** [PHI] [SENSITIVE]
- Auth: AUTH + DOCTOR_OR_OWNER
- Response 200:
```json
{
  "success": true,
  "data": {
    "bookingId": "string",
    "doctorName": "string",
    "sessionDate": "ISO date",
    "aiSummary": "string",
    "followUpRecommended": "boolean",
    "followUpNotes": "string | null",
    "pdfUrl": "string — signed URL, 15-min TTL"
  }
}
```
- Note: `doctorNotes` and `prescriptionNotes` are returned only to the doctor, not the patient
- Side effect: AuditLog entry on every access

---

**PUT /sessions/:bookingId/doctor-notes** [PHI] [SENSITIVE]
- Auth: AUTH + DOCTOR (must be the linked doctor for this booking)
- Request body:
```json
{
  "doctorNotes": "string, required",
  "prescriptionNotes": "string, optional",
  "followUpRecommended": "boolean",
  "followUpNotes": "string, optional"
}
```
- Response 200: `{ "success": true, "data": { "summaryId": "string", "updatedAt": "ISO date" } }`
- Side effect: AuditLog entry

---

## PART 14 — REPORTS & EXPORT MODULE

Base path: `/api/export`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| GET | /export/report | Generate and download full mental health report | AUTH | [MVP] [PHI] [SENSITIVE] |
| GET | /export/data | Download all user data (GDPR) | AUTH | [MVP] [SENSITIVE] |

---

### Contracts

**GET /export/report** [PHI] [SENSITIVE]
- Auth: AUTH
- Query params: `format` (pdf | json, default pdf), `range` (30d | 90d | all)
- Response: PDF file stream (Content-Type: application/pdf) or JSON
- Note: PDF generation is synchronous now (MVP); move to async BullMQ job at Beta
- Beta behavior: return `{ "success": true, "data": { "jobId": "string", "status": "queued" } }` and deliver via notification when ready
- Side effect: AuditLog entry

**GET /export/data** [SENSITIVE]
- Auth: AUTH
- Behavior: returns all user data as JSON (GDPR data portability)
- Response: JSON file download
- Rate limit: 1 per user per 24 hours
- Side effect: AuditLog entry, consentLog entry

---

## PART 15 — NOTIFICATIONS MODULE

Base path: `/api/notifications`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| GET | /notifications | List notifications for current user | AUTH | [MVP] |
| PUT | /notifications/read-all | Mark all as read | AUTH | [MVP] |
| PUT | /notifications/:id/read | Mark single notification as read | AUTH | [MVP] |
| POST | /notifications/subscribe | Register push notification endpoint | AUTH | [MVP] |
| POST | /notifications | Send notification to a user (admin only) | AUTH + ADMIN | [MVP] |

---

### Contracts

**GET /notifications**
- Auth: AUTH
- Query params: `page`, `limit`, `unreadOnly` (boolean)
- Response 200:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "_id": "string",
        "type": "booking | reminder | crisis | system | message | payment",
        "title": "string",
        "body": "string",
        "isRead": "boolean",
        "readAt": "ISO date | null",
        "actionUrl": "string | null",
        "createdAt": "ISO date"
      }
    ],
    "unreadCount": "number",
    "pagination": { ... }
  }
}
```

---

## PART 16 — SETTINGS & PRIVACY MODULE

Base path: `/api/auth` (privacy routes) and `/api/2fa` (2FA routes)

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| GET | /auth/privacy | Get privacy/consent settings | AUTH | [MVP] |
| PUT | /auth/privacy | Update consent toggles | AUTH | [MVP] [SENSITIVE] [IMMUTABLE side-effect] |
| GET | /auth/activity | Account activity log | AUTH | [MVP] |
| POST | /2fa/setup | Generate 2FA TOTP secret + QR code | AUTH | [MVP] |
| POST | /2fa/verify | Confirm 2FA setup with TOTP code | AUTH | [MVP] |
| POST | /2fa/disable | Disable 2FA (requires password) | AUTH | [MVP] [SENSITIVE] |
| GET | /consent | Get full consent log history | AUTH | [MVP] |
| POST | /consent | Record a new consent action | AUTH | [MVP] [IMMUTABLE] |

---

### Contracts

**POST /2fa/setup**
- Auth: AUTH
- Response 200:
```json
{
  "success": true,
  "data": {
    "secret": "string — base32 TOTP secret",
    "qrCodeUrl": "string — data URI for QR code image",
    "backupCodes": ["string array — 8 one-time backup codes"]
  }
}
```
- Note: secret is shown once; user must confirm with /2fa/verify before it's activated

**POST /2fa/disable** [SENSITIVE]
- Auth: AUTH
- Request body: `{ "password": "string, required" }`
- Note: doctors with `isVerified: true` cannot disable 2FA — enforced server-side
- Response 200: `{ "success": true, "message": "Two-factor authentication disabled." }`
- Side effect: AuditLog entry

**GET /consent**
- Auth: AUTH
- Response 200: paginated list of all consent log entries for the user (immutable history)

**POST /consent** [IMMUTABLE]
- Auth: AUTH
- Request body:
```json
{
  "consentType": "dataProcessing | marketing | sharing | terms | cookies",
  "action": "granted | revoked",
  "version": "string — policy version"
}
```
- Response 201: `{ "success": true, "data": { "consentLogId": "string", "createdAt": "ISO date" } }`
- Note: this record can never be updated or deleted

---

## PART 17 — FORUM & COMMUNITY MODULE

Base path: `/api/forum`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| GET | /forum/posts | List forum posts | AUTH | [MVP] |
| POST | /forum/create | Create a new post | AUTH | [MVP] |
| GET | /forum/search | Search posts | AUTH | [MVP] |
| POST | /forum/like/:postId | Upvote a post | AUTH | [MVP] |
| POST | /forum/comment/:postId | Add a comment | AUTH | [MVP] |
| POST | /forum/report/:postId | Report a post | AUTH | [MVP] |
| GET | /forum/my-posts | Get current user's posts | AUTH | [MVP] |

---

### Contracts

**GET /forum/posts**
- Auth: AUTH
- Query params: `category`, `page`, `limit`, `sort` (latest | popular)
- Response 200:
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "_id": "string",
        "title": "string",
        "content": "string — truncated to 300 chars in list view",
        "category": "string",
        "tags": ["string"],
        "isAnonymous": "boolean",
        "author": "string | 'Anonymous' — never expose authorId when isAnonymous is true",
        "upvotes": "number",
        "commentCount": "number",
        "status": "active | flagged",
        "createdAt": "ISO date"
      }
    ],
    "pagination": { ... }
  }
}
```
- Critical: when `isAnonymous: true`, the `author` field must be the string `"Anonymous"` and `authorId` must never appear in the response

---

**POST /forum/create**
- Auth: AUTH
- Rate limit: 5 posts per 10 min per user
- Request body:
```json
{
  "title": "string, required, max 200 chars",
  "content": "string, required, max 5000 chars",
  "category": "string, required",
  "tags": ["string array, optional, max 5"],
  "isAnonymous": "boolean, optional, default false"
}
```
- Response 201:
```json
{
  "success": true,
  "data": {
    "_id": "string",
    "title": "string",
    "status": "active | auto_hidden — if AI screening flags it",
    "moderationStatus": "string"
  }
}
```
- Side effect: AI content screening runs asynchronously; if flagged, `moderationStatus` is set to `auto_hidden` and post is not visible until admin review

---

**POST /forum/report/:postId**
- Auth: AUTH
- Request body:
```json
{
  "reason": "spam | harassment | misinformation | inappropriate | other",
  "description": "string, optional"
}
```
- Response 201: `{ "success": true, "message": "Report submitted. Our team will review it." }`
- Note: reporterId is never exposed to the reported party

---

## PART 18 — ADMIN MODULE

Base path: `/api/admin`

All routes require: AUTH + ADMIN role + 2FA verified session.

---

### Route List

| Method | Path | Purpose | Readiness |
|---|---|---|---|
| GET | /admin/stats | Platform overview metrics | [MVP] |
| GET | /admin/recent-activity | Recent audit log entries | [MVP] |
| GET | /admin/users | List all users with search/filter | [MVP] |
| PUT | /admin/users/:id/force-logout | Force-invalidate all user sessions | [MVP] [SENSITIVE] |
| GET | /admin/doctors | List all doctors with verification status | [MVP] |
| GET | /admin/doctors/:id/verification | Full doctor verification detail | [MVP] [SENSITIVE] |
| PUT | /admin/doctors/:id/verification-layer | Approve/reject verification layer | [MVP] [SENSITIVE] |
| PUT | /admin/doctors/:id/verify | Full approve (legacy shortcut) | [MVP] [SENSITIVE] |
| GET | /admin/doctors/:id/document-url | Get signed document URL | [MVP] [SENSITIVE] |
| GET | /admin/forum/moderation-queue | Forum posts pending moderation | [MVP] |
| PUT | /admin/forum/:postId/moderate | Approve/remove/escalate a post | [MVP] |
| GET | /admin/crisis-alerts | Recent crisis-flagged chat sessions | [MVP] |
| GET | /admin/crisis-spike | Crisis spike detection (last 1 hour) | [MVP] |
| GET | /admin/bookings | List all bookings with filters | [BETA] |
| GET | /admin/payments | Payment and revenue overview | [BETA] |
| POST | /admin/coupons | Create a coupon | [MVP] |
| GET | /admin/coupons | List all coupons | [MVP] |
| PUT | /admin/coupons/:id | Update coupon | [MVP] |
| DELETE | /admin/coupons/:id | Deactivate coupon | [MVP] |
| GET | /admin/audit-logs | Full audit log viewer | [MVP] [SENSITIVE] |
| GET | /admin/system/health | System health status | [MVP] |

---

### Contracts

**GET /admin/stats**
- Auth: AUTH + ADMIN + 2FA
- Response 200:
```json
{
  "success": true,
  "data": {
    "users": {
      "total": "number",
      "activeToday": "number",
      "newThisWeek": "number",
      "deletedAccounts": "number"
    },
    "doctors": {
      "total": "number",
      "verified": "number",
      "pendingVerification": "number",
      "suspended": "number"
    },
    "bookings": {
      "totalCompleted": "number",
      "totalThisMonth": "number",
      "cancellationRate": "number"
    },
    "revenue": {
      "totalThisMonth": "number",
      "currency": "string"
    },
    "chat": {
      "totalSessionsToday": "number",
      "crisisAlertsToday": "number"
    },
    "forum": {
      "postsAwaitingModeration": "number"
    }
  }
}
```

---

**GET /admin/users**
- Auth: AUTH + ADMIN + 2FA
- Query params: `search` (name/email), `role`, `isVerified`, `isActive`, `page`, `limit`
- Response 200: paginated user list
- PII masking: email and phone are masked in list view (e.g. `j***@gmail.com`, `+91 98***1234`)
- Never return: passwordHash, twoFactorSecret

---

**GET /admin/audit-logs** [SENSITIVE]
- Auth: AUTH + ADMIN + 2FA
- Query params: `actorId`, `action`, `targetType`, `from`, `to`, `page`, `limit`
- Response 200: paginated audit log entries
- Note: immutable — no delete or update endpoints exist for this collection

---

**GET /admin/system/health**
- Auth: AUTH + ADMIN
- Response 200:
```json
{
  "success": true,
  "data": {
    "status": "healthy | degraded | down",
    "services": {
      "database": "connected | disconnected",
      "redis": "connected | disconnected",
      "ai": "available | unavailable",
      "email": "configured | unconfigured",
      "storage": "available | unavailable"
    },
    "uptime": "number — seconds",
    "timestamp": "ISO date"
  }
}
```

---

## PART 19 — SUBSCRIPTIONS MODULE

Base path: `/api/subscriptions`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| GET | /subscriptions/plans | List available plans | PUBLIC | [MVP] |
| GET | /subscriptions/my | Get current user's subscription | AUTH | [MVP] |
| POST | /subscriptions/upgrade | Upgrade to a paid plan | AUTH | [MVP] |
| POST | /subscriptions/cancel | Cancel subscription | AUTH | [MVP] |
| POST | /subscriptions/webhook | Razorpay subscription webhook | PUBLIC (HMAC verified) | [MVP] [SENSITIVE] |

---

### Contracts

**GET /subscriptions/plans**
- Auth: PUBLIC
- Response 200:
```json
{
  "success": true,
  "data": {
    "plans": [
      {
        "id": "free | plus | care",
        "name": "string",
        "price": "number — INR per month",
        "billingCycles": ["monthly", "annual"],
        "aiChatsLimit": "number | -1 for unlimited",
        "sessionsIncluded": "number",
        "features": ["string"]
      }
    ]
  }
}
```

**GET /subscriptions/my**
- Auth: AUTH
- Response 200:
```json
{
  "success": true,
  "data": {
    "plan": "free | plus | care",
    "status": "active | cancelled | expired | trialing",
    "billingCycle": "monthly | annual | null",
    "currentPeriodEnd": "ISO date | null",
    "features": ["string"],
    "aiChatsLimit": "number | -1",
    "sessionsIncluded": "number"
  }
}
```

**POST /subscriptions/upgrade**
- Auth: AUTH
- Request body:
```json
{
  "plan": "plus | care",
  "billingCycle": "monthly | annual",
  "couponCode": "string, optional"
}
```
- Response 200:
```json
{
  "success": true,
  "data": {
    "razorpayOrderId": "string",
    "amount": "number",
    "currency": "string",
    "planId": "string"
  }
}
```
- Note: payment verification happens via the subscription webhook

---

## PART 20 — PAYMENTS MODULE

Base path: `/api/payments`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| POST | /payments/create-order | Create Razorpay order for booking | AUTH | [MVP] |
| POST | /payments/verify | Verify payment signature | AUTH | [MVP] [SENSITIVE] |
| POST | /payments/webhook | Razorpay booking webhook | PUBLIC (HMAC verified) | [MVP] [SENSITIVE] |
| POST | /payments/subscription/create | Create Razorpay subscription order | AUTH | [MVP] |
| GET | /payments/coupons/validate | Validate a coupon code | AUTH | [MVP] |

---

### Contracts

**POST /payments/verify** [SENSITIVE]
- Auth: AUTH
- Request body:
```json
{
  "razorpayOrderId": "string, required",
  "razorpayPaymentId": "string, required",
  "razorpaySignature": "string, required",
  "bookingId": "string, required"
}
```
- Behavior: HMAC-SHA256 verification using `razorpay_order_id|razorpay_payment_id` and Razorpay secret
- Response 200: `{ "success": true, "data": { "verified": true, "bookingId": "string" } }`
- Errors: 400 SIGNATURE_INVALID, 409 ALREADY_VERIFIED

**POST /payments/webhook** [SENSITIVE]
- Auth: PUBLIC — Razorpay HMAC signature verified inside handler
- Content-Type: application/json (raw body required — must use express.raw() before this route)
- Idempotency: check AuditLog for existing `gatewayTransactionId` before processing
- Events handled: `payment.authorized`, `payment.captured`, `refund.processed`
- Response: always 200 (Razorpay retries on non-200)

**GET /payments/coupons/validate**
- Auth: AUTH
- Query params: `code` (string), `doctorId` (string), `amount` (number)
- Response 200:
```json
{
  "success": true,
  "data": {
    "valid": "boolean",
    "discountType": "percent | fixed",
    "discountValue": "number",
    "discountAmount": "number — computed server-side",
    "finalAmount": "number"
  }
}
```
- Note: discount amount is always computed server-side; client must use this value, never compute it locally

---

## PART 21 — RECOVERY PROGRAMS MODULE

Base path: `/api/recovery` and `/api/care-path`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| GET | /recovery/programs | List all published programs | AUTH | [MVP] |
| GET | /recovery/programs/:id | Get program detail with steps | AUTH | [MVP] |
| POST | /recovery/programs/:id/enroll | Enroll in a program | AUTH | [MVP] |
| GET | /recovery/my-programs | Get user's enrolled programs | AUTH | [MVP] |
| PUT | /recovery/programs/:id/progress | Update step progress | AUTH | [MVP] |
| GET | /care-path | Get user's care recommendations | AUTH | [MVP] |
| PUT | /care-path/:id/dismiss | Dismiss a recommendation | AUTH | [MVP] |

---

### Contracts

**GET /recovery/programs**
- Auth: AUTH
- Query params: `category` (anxiety | depression | stress | sleep | general), `page`, `limit`
- Response 200: paginated list of published programs (no step content in list view)

**POST /recovery/programs/:id/enroll**
- Auth: AUTH
- Response 201: `{ "success": true, "data": { "progressId": "string", "enrolledAt": "ISO date" } }`
- Errors: 409 ALREADY_ENROLLED

**PUT /recovery/programs/:id/progress**
- Auth: AUTH
- Request body: `{ "completedStep": "number" }`
- Response 200: `{ "success": true, "data": { "currentStep": "number", "completedSteps": ["number"], "status": "active | completed" } }`

---

## PART 22 — DOCTOR DASHBOARD MODULE

Base path: `/api/doctor-dashboard`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| GET | /doctor-dashboard/overview | Doctor dashboard summary | AUTH + DOCTOR | [MVP] |
| GET | /doctor-dashboard/upcoming | Upcoming sessions | AUTH + DOCTOR | [MVP] |
| GET | /doctor-dashboard/patients | Patient list | AUTH + DOCTOR | [MVP] [SENSITIVE] |
| GET | /doctor-dashboard/earnings | Earnings summary | AUTH + DOCTOR | [BETA] |
| PUT | /doctor-dashboard/availability | Update availability slots | AUTH + DOCTOR | [MVP] |

---

### Contracts

**GET /doctor-dashboard/overview**
- Auth: AUTH + DOCTOR
- Response 200:
```json
{
  "success": true,
  "data": {
    "doctor": {
      "name": "string",
      "verificationStatus": "string",
      "isVerified": "boolean",
      "profileCompleteness": "number — 0–100"
    },
    "stats": {
      "totalSessions": "number",
      "sessionsThisMonth": "number",
      "upcomingCount": "number",
      "averageRating": "number",
      "totalReviews": "number"
    },
    "nextSession": {
      "bookingId": "string | null",
      "patientName": "string | null",
      "scheduledAt": "ISO date | null",
      "sessionType": "string | null"
    },
    "pendingIntakeForms": "number"
  }
}
```

---

## PART 23 — DIRECT MESSAGES MODULE

Base path: `/api/messages`

Scoped strictly to confirmed booking relationships. A user can only message the doctor linked to a confirmed booking.

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| GET | /messages/:bookingId | Get message thread for a booking | AUTH + DOCTOR_OR_OWNER | [MVP] [PHI] |
| POST | /messages/:bookingId | Send a message | AUTH + DOCTOR_OR_OWNER | [MVP] [PHI] |

---

### Contracts

**POST /messages/:bookingId** [PHI]
- Auth: AUTH + DOCTOR_OR_OWNER
- Request body: `{ "content": "string, required, max 2000 chars" }`
- Response 201:
```json
{
  "success": true,
  "data": {
    "_id": "string",
    "senderId": "string",
    "senderType": "user | doctor",
    "content": "string",
    "createdAt": "ISO date"
  }
}
```
- Side effect: real-time delivery via Socket.io to the other party; push notification if offline
- Errors: 403 NOT_YOUR_BOOKING, 400 BOOKING_NOT_CONFIRMED

---

## PART 24 — TWO FACTOR AUTH MODULE

Base path: `/api/2fa`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| POST | /2fa/setup | Generate TOTP secret + QR | AUTH | [MVP] |
| POST | /2fa/verify | Confirm setup with TOTP code | AUTH | [MVP] |
| POST | /2fa/disable | Disable 2FA | AUTH | [MVP] [SENSITIVE] |
| POST | /2fa/validate | Validate TOTP during login flow | PUBLIC (pre-auth) | [MVP] |

---

## PART 25 — WHATSAPP / NOTIFICATION DELIVERY MODULE

Base path: `/api/whatsapp`

---

### Route List

| Method | Path | Purpose | Auth | Readiness |
|---|---|---|---|---|
| POST | /whatsapp/send | Send WhatsApp message (internal/admin) | AUTH + ADMIN | [BETA] |
| POST | /whatsapp/webhook | Twilio WhatsApp inbound webhook | PUBLIC (Twilio signature) | [BETA] |

---

---

## PART 26 — SENSITIVE ROUTES SUMMARY

The following routes require the strongest protections. Each must have: rate limiting, AuditLog on every call, no CDN caching, PII masking in logs, and signed/private URLs in responses.

| Route | Risk | Protection Required |
|---|---|---|
| POST /doctor-auth/login | Credential brute force | Lockout after 5 attempts, 30-min Redis lockout, email alert |
| PUT /admin/doctors/:id/verification-layer | Irreversible admin action | 2FA required, AuditLog, email to doctor |
| GET /admin/doctors/:id/document-url | PHI document access | Signed URL (15-min TTL), AuditLog per access |
| GET /sessions/:bookingId/summary | Clinical PHI | DOCTOR_OR_OWNER only, AuditLog, signed PDF URL |
| PUT /sessions/:bookingId/doctor-notes | Clinical PHI write | DOCTOR only, AuditLog |
| GET /intake/:bookingId | PHI intake data | DOCTOR_OR_OWNER only, AuditLog |
| POST /payments/verify | Payment integrity | HMAC-SHA256 verification, idempotency check |
| POST /payments/webhook | Payment integrity | Raw body, HMAC-SHA256, idempotency |
| POST /2fa/disable | Security downgrade | Password confirmation, AuditLog |
| DELETE /auth/account | Irreversible | Password confirmation, AuditLog, consentLog |
| PUT /auth/privacy | Consent change | AuditLog, immutable consentLog side-effect |
| GET /export/report | PHI bulk export | AuditLog, rate limit 1/day |
| GET /export/data | GDPR data export | AuditLog, rate limit 1/day |
| PUT /admin/users/:id/force-logout | Admin power action | 2FA required, AuditLog |
| GET /admin/audit-logs | Audit trail access | 2FA required, read-only |

---

## PART 27 — FUTURE-READY ROUTES

Routes that are architecturally planned but not required for MVP launch.

| Route | Purpose | Trigger |
|---|---|---|
| GET /admin/payments | Revenue dashboard | Beta launch |
| GET /admin/bookings | Booking operations | Beta launch |
| GET /doctor-dashboard/earnings | Doctor earnings panel | Beta launch |
| POST /whatsapp/send | WhatsApp delivery | Beta launch |
| GET /export/report (async) | Async PDF via BullMQ | 1,000 MAU |
| POST /recovery/programs (admin create) | Admin program authoring | Beta launch |
| GET /doctors/search (ElasticSearch) | Full-text doctor search | Post-launch scale |
| POST /groups | Peer support groups | Future scope |
| GET /meditation | Meditation content | Future scope |
| POST /institutions | B2B institutional accounts | Future scope |
| GET /admin/payouts | Doctor payout management | Beta launch |
| POST /admin/payouts/:id/process | Process doctor payout | Beta launch |

---

## PART 28 — FRONTEND INTEGRATION GUIDE

---

### 28.1 Page-to-API Mapping

| Frontend Page | Primary API Calls | Notes |
|---|---|---|
| Landing (`/`) | GET /subscriptions/plans | Public, no auth |
| Login (`/login`) | POST /auth/login | On 2FA required: show TOTP input, resubmit |
| Register (`/register`) | POST /auth/register | Redirect to onboarding on success |
| Onboarding (`/onboarding`) | PUT /auth/onboarding (per step) | Call per step, not on final submit only |
| Dashboard (`/dashboard`) | GET /analytics/dashboard | Single call — do not split into multiple |
| AI Chat (`/chat`) | POST /chat/send (SSE), GET /chat/sessions | SSE stream — use EventSource or fetch with ReadableStream |
| Assessment (`/assessment`) | GET /assessments/questions/:type, POST /assessments/submit | |
| Assessment Results (`/assessment/results`) | GET /assessments/latest | |
| Mood Log | POST /mood, GET /mood/today | Check today's entry before showing log form |
| Journal (`/journal`) | GET /journal, POST /journal, GET /journal/:id | Never fetch content in list view |
| Doctor Listing (`/doctors`) | GET /doctors | Debounce filter changes — min 300ms |
| Doctor Profile (`/doctors/:id`) | GET /doctors/:id, GET /doctors/:id/slots | |
| Book Doctor (`/doctors/:id/book`) | POST /bookings/create, GET /payments/coupons/validate, POST /payments/verify | Coupon validation is server-side — never compute discount client-side |
| Bookings (`/bookings`) | GET /bookings/my | |
| Booking Detail (`/bookings/:id`) | GET /bookings/:id | |
| Intake Form (`/bookings/:id/intake`) | POST /intake/:bookingId | |
| Session (`/session/:roomId`) | POST /sessions/create-room | Room created server-side |
| Session Summary (`/bookings/:id/summary`) | GET /sessions/:bookingId/summary | |
| Invoice (`/bookings/:id/invoice`) | GET /bookings/:id/invoice | |
| Progress (`/progress`) | GET /analytics/progress | |
| Report (`/report`) | GET /export/report | PDF download — use blob response |
| Notifications (`/notifications`) | GET /notifications, PUT /notifications/read-all | |
| Settings (`/settings`) | GET /auth/me, GET /auth/privacy, GET /auth/activity | |
| Forum (`/forum`) | GET /forum/posts, POST /forum/create | |
| Doctor Dashboard (`/doctor-dashboard`) | GET /doctor-dashboard/overview, GET /doctor-dashboard/upcoming | |
| Admin (`/admin`) | GET /admin/stats, GET /admin/users, GET /admin/doctors | All require 2FA session |
| Pricing (`/pricing`) | GET /subscriptions/plans | Public |
| Upgrade (`/upgrade`) | POST /subscriptions/upgrade, POST /payments/verify | |

---

### 28.2 Route Dependency Notes

- Dashboard must not render until GET /analytics/dashboard resolves — show skeleton, not spinner
- Booking flow depends on: doctor slots loaded → booking created → coupon validated → payment verified → confirmation
- Chat depends on: subscription check embedded in POST /chat/send response (402 = limit reached)
- Doctor profile page should prefetch slots alongside profile in parallel (Promise.all)
- Onboarding step data should be persisted to backend per step, not only on final submit — prevents data loss on refresh
- Session summary page must check `followUpRecommended` and surface follow-up CTA if true

---

### 28.3 Async vs Sync Routes

| Route | Type | Frontend Handling |
|---|---|---|
| POST /chat/send | Async SSE stream | Use EventSource or fetch ReadableStream; show typing indicator |
| GET /export/report (MVP) | Sync — blocks until PDF ready | Show loading state; do not navigate away |
| GET /export/report (Beta) | Async — returns jobId | Poll or wait for notification; show "Generating..." state |
| POST /sessions/:bookingId/generate-summary | Async — AI generation | Show loading state; poll GET /sessions/:bookingId/summary |
| POST /bookings/create | Sync | Razorpay order returned immediately |
| POST /payments/verify | Sync | Confirmation returned immediately after HMAC check |

---

### 28.4 Routes That Trigger Background Jobs

| Route | Background Job Triggered |
|---|---|
| POST /auth/register | Welcome email (email-queue) |
| POST /bookings/:id/pay | Confirmation email, reminder scheduling (booking-queue) |
| POST /assessments/submit | Care recommendation generation (ai-queue) |
| POST /sessions/:bookingId/generate-summary | AI summary generation (ai-queue) |
| GET /export/report (Beta) | PDF generation (report-queue) |
| PUT /admin/doctors/:id/verification-layer | Doctor notification email (email-queue) |
| POST /forum/create | AI content screening (ai-queue) |
| DELETE /auth/account | PII anonymization job (system-queue) |

---

### 28.5 Real-Time Routes (Socket.io)

These routes have a real-time counterpart via Socket.io in addition to the REST endpoint.

| REST Route | Socket.io Event | Direction |
|---|---|---|
| POST /messages/:bookingId | `new_message` | Server → recipient |
| GET /notifications | `new_notification` | Server → user |
| POST /chat/send | SSE stream (not Socket.io) | Server → user |
| GET /admin/crisis-spike | `crisis_spike_alert` | Server → admin clients |
| PUT /admin/forum/:postId/moderate | `moderation_update` | Server → admin clients |

---

*End of MindGuard AI — API Route & Contract Blueprint*
*Version: 1.0 | Status: Planning/Documentation | Last updated: April 2026*
