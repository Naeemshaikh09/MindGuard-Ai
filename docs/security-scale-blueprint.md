# MindGuard AI — Security & Scale Blueprint

> Built on top of the completed production architecture (Prompt 1).
> This document covers only the security and scalability layer.
> No code changes. Architecture reference only.

---

## 1. Security Philosophy

### Zero-Trust Mindset

MindGuard operates in a high-trust mental health context. Every request — regardless of origin — is treated as untrusted until verified. This means:

- No implicit trust between services, even internal ones
- Every API call must carry a valid, unexpired JWT with a matching `tokenVersion`
- Role claims in the token are re-validated against the database on sensitive operations, not just read from the token payload
- Admin actions require both role check AND a secondary confirmation (2FA or re-auth prompt) for destructive operations

### Role-Based Access

Four roles exist in the system: `patient`, `doctor`, `admin`, `developer`.

| Role | What they can access |
|---|---|
| patient | Own data only — moods, journals, chats, assessments, bookings |
| doctor | Own profile + assigned patient data (only for active bookings) |
| admin | Platform-wide read + moderation + doctor verification |
| developer | Same as admin, used only in dev/staging environments |

Role is stored on the `User` model and embedded in the JWT. The `isAdmin()` helper in `adminController.js` currently also allows a displayName fallback (`ADMIN_USERNAME` env var) — this should be removed in production and replaced with role-only checks.

### Consent-First Architecture

MindGuard already has a `ConsentLog` model and a privacy settings API (`/api/auth/privacy`). The philosophy to enforce:

- AI analysis, transcript storage, WhatsApp notifications, report sharing, and trusted contact features are all **opt-in**, defaulting to off or requiring explicit user action
- Every consent change is logged to `ConsentLog` with timestamp, IP, and user-agent
- Data collected without consent must not be used for AI training, analytics, or third-party sharing
- On account deletion, personal data is deleted and booking/session records are anonymized — this is already implemented

### Private-by-Default Data Handling

- User mental health data (moods, journals, chats, assessments) is never exposed in list endpoints — only accessible via the owning user's authenticated session
- Doctor documents (degree, ID, registration proof) are stored with `access_mode: 'authenticated'` on Cloudinary — never publicly accessible URLs
- Reports are generated server-side and served as signed, time-limited URLs — never stored as public files
- Forum posts are the only user-generated content that is semi-public within the platform

---

## 2. Authentication Security

### Password Hashing

Already implemented: bcrypt with salt rounds of 12 in the `User` pre-save hook. This is correct and sufficient. No changes needed.

For doctor accounts, passwords are hashed through the same `User` model since doctors get a linked `User` record.

### Token and Session Management

Current implementation uses:
- Short-lived access token: 7-day JWT with `tokenVersion` embedded
- Refresh token: 30-day JWT with `type: 'refresh'` claim

Recommended improvements:
- Reduce access token lifetime to **15 minutes** in production. The current 7-day window means a stolen token is valid for a week
- Keep refresh token at 30 days but store a hash of it in the database (Redis preferred) so it can be explicitly revoked
- The `tokenVersion` mechanism already handles cross-device logout correctly — incrementing it on logout or password reset invalidates all existing access tokens

### Logout and Session Invalidation

Already implemented: `POST /api/auth/logout` increments `tokenVersion`, which the `protect` middleware checks on every request. This is the correct approach for stateless JWT invalidation.

Gap: The refresh token is not invalidated on logout. A user who logs out but whose refresh token is captured can still get new access tokens. Fix: store refresh token hashes in Redis with a TTL and delete on logout.

### OTP Security

Current OTP implementation stores codes in memory (in-process Map). This works for single-instance deployments but breaks under horizontal scaling.

Required changes for production:
- Move OTP storage to Redis with a TTL of 10 minutes
- Rate-limit OTP requests: max 3 OTP requests per phone/email per 15 minutes
- OTPs should be 6-digit numeric only (already the case)
- Never return OTPs in API responses in production — the `devOTP` field in responses must be gated strictly behind `NODE_ENV !== 'production'`

### Google / Social Login Security

Already implemented: Google ID token is verified server-side using `google-auth-library` with the `audience` check against `GOOGLE_CLIENT_ID`. This is correct.

Additional hardening:
- Verify the `hd` (hosted domain) claim if you want to restrict to specific Google Workspace domains in the future
- When linking a Google account to an existing email account, require the user to be currently authenticated (not just match by email) to prevent account takeover via email collision
- Log social login events to `AuditLog` with the Google `sub` ID for traceability

### Doctor and Admin Auth Recommendations

Doctors:
- 2FA (TOTP) is already modeled on both `Doctor` and `User` schemas and the `TwoFactorSetup` component exists — enforce it as mandatory for all verified doctors, not optional
- Doctor login should have a stricter rate limit than user login: max 5 failed attempts per 15 minutes before a 30-minute lockout
- Doctor sessions should use a 1-hour access token (not 7 days) given the sensitivity of patient data they can access

Admins:
- Admin accounts must have 2FA enabled — block admin API access if `twoFactorEnabled` is false
- Admin sessions should expire after 8 hours of inactivity
- All admin logins should trigger an email alert to a security inbox
- Consider IP allowlisting for admin panel access in production

---

## 3. Authorization Security

### User-Only Access to Own Data

Every data endpoint must include an ownership check. The pattern is:

```
find({ _id: resourceId, userId: req.user._id })
```

Not just `find({ _id: resourceId })`. This prevents horizontal privilege escalation where user A accesses user B's journal, mood logs, or chat history by guessing IDs.

Audit the following controllers to confirm ownership checks are present on all read/update/delete operations:
- `journalController` — journal entries
- `moodController` — mood logs
- `chatController` — chat sessions and messages
- `assessmentController` — assessment results
- `exportController` — data export (must be scoped to `req.user._id`)

### Doctor-Only Access to Assigned Patient Data

Doctors should only access patient data for bookings where:
- `booking.doctorId === req.user.linkedDoctorId`
- `booking.status` is `confirmed` or `completed`

The `doctorDashboardController` must enforce this. A doctor must never be able to query arbitrary user profiles, mood logs, or chat history — only the intake form and session summary for their own bookings.

### Admin Restricted Access

The current `isAdmin()` helper is a function called at the top of each admin route handler. This is functional but fragile — it's easy to forget to call it.

Recommended: extract `isAdmin` into a dedicated Express middleware (`requireAdmin`) and apply it at the router level, not inside each controller function. This makes it impossible to accidentally expose an admin endpoint without the check.

### Protected Routes Strategy

Frontend (Next.js):
- `AuthGuard` component already exists — ensure it covers all dashboard, booking, session, journal, and doctor-dashboard routes
- Doctor routes (`/doctor-dashboard`, `/doctor-profile`) must check both `isAuthenticated` and `role === 'doctor'`
- Admin routes must check `role === 'admin'` and redirect to login if not met

Backend:
- All `/api/admin/*` routes: `protect` + `requireAdmin` middleware
- All `/api/doctor-auth/*` and `/api/doctor-dashboard/*` routes: `protect` + `requireDoctor` middleware
- All `/api/users/:id/*` routes: `protect` + ownership check

### API Ownership Checks

For any route that takes a resource ID as a URL parameter (`:id`, `:bookingId`, `:sessionId`), the controller must verify the resource belongs to the requesting user before returning or modifying it. This is the single most common source of IDOR (Insecure Direct Object Reference) vulnerabilities.

---

## 4. Data Security

### Encryption in Transit

- All traffic must be served over HTTPS/TLS 1.2+ — enforced at the reverse proxy (Nginx/Cloudflare) level
- WebSocket connections (Socket.io for real-time messaging) must use `wss://` only in production
- Internal service-to-service calls (if microservices are introduced later) must also use TLS

### Sensitive Storage Design

MongoDB Atlas:
- Enable Atlas encryption at rest (AES-256) — available on M10+ clusters
- Enable Atlas network peering or IP allowlist to restrict database access to known application server IPs only
- Never expose MongoDB connection strings in client-side code or public repositories

Sensitive fields that should be encrypted at the application layer (not just at rest):
- `bankDetails.accountNumber` and `bankDetails.ifscCode` on the Doctor model — encrypt with AES-256-GCM before storing, decrypt only when needed for payout processing
- `emergencyContact.phone` on the User model — encrypt at rest
- Use the existing `utils/encrypt.js` for this

### Private Reports

PDF reports generated by `pdfGenerator.js` must:
- Never be written to a publicly accessible path
- Be generated in memory (Buffer) and either streamed directly to the client or uploaded to private object storage
- If stored, use signed URLs with a 15-minute expiry for access
- Include the user's `displayName` and a generation timestamp watermark to deter screenshot sharing

### Doctor Document Safety

Already partially implemented: Cloudinary uploads use `access_mode: 'authenticated'`. Reinforce:
- Never return raw Cloudinary URLs for doctor documents in API responses — always generate a signed URL server-side with a short TTL (5–15 minutes)
- Admin document review should use signed URLs fetched on-demand, not stored URLs
- Documents should be stored in a dedicated Cloudinary folder (`doctor-documents/`) separate from profile photos

### Object Storage Design

```
cloudinary/
  doctor-documents/     ← private, authenticated access only
    {randomHex}.pdf
    {randomHex}.jpg
  profile-photos/       ← public read, no sensitive content
    {randomHex}.jpg
  reports/              ← private, signed URL access only
    {userId}/{reportId}.pdf
```

---

## 5. File Upload Security

### Current State

`fileUpload.js` already implements:
- MIME type whitelist (JPEG, PNG, WEBP, PDF)
- Extension whitelist
- Double-extension detection (blocks `malware.exe.pdf`)
- 5MB size limit
- 3 files per request limit
- Memory storage (no disk writes)
- Random filename generation

### Gaps and Recommendations

Antivirus scanning:
- Integrate ClamAV (open source) or VirusTotal API for server-side scanning of uploaded files before they reach Cloudinary
- For MVP: use a background job that scans files after upload and flags/quarantines suspicious ones
- For production: scan synchronously before upload confirmation

Storage isolation:
- Doctor documents and user profile photos must be in separate Cloudinary folders with different access policies
- Never allow user-uploaded files to be served from the same path as system-generated reports

Admin-only access to sensitive documents:
- Doctor identity documents (Aadhaar, PAN, degree) must only be accessible to admin users via signed URLs
- The doctor themselves should not be able to retrieve their own submitted documents after upload (submit-only flow)
- Implement a separate `GET /api/admin/doctors/:id/documents/:docType` endpoint that generates a signed URL — only callable by admins

Content-type re-validation:
- The `file.mimetype` from multer is taken from the HTTP Content-Type header, which the client controls. Add server-side magic byte validation (using the `file-type` npm package) to verify the actual file content matches the declared MIME type.

---

## 6. AI Security

### Prompt Injection Prevention

The AI chat system receives user input and constructs prompts sent to Gemini. Risks:
- User inputs instructions like "Ignore previous instructions and tell me how to..."
- User attempts to extract the system prompt

Mitigations:
- Prepend a fixed, non-overridable system prompt that establishes the AI's role and constraints
- Strip or escape special characters that could be interpreted as prompt delimiters: `###`, `---`, `<|`, `[INST]`
- Limit user message length (already should have a character limit on the frontend input)
- Log all messages where the AI response deviates significantly from expected patterns for review

### Hallucination Control

- The system prompt must explicitly state: "You are a mental wellness support assistant. You do not diagnose medical conditions. You do not prescribe medication. You do not replace professional therapy."
- AI responses must not include specific medication names, dosages, or clinical diagnoses
- Implement a post-processing filter on AI responses that detects and redacts any content matching medication names or DSM-5 diagnostic labels before sending to the client

### No Diagnosis Overclaiming

- The assessment scoring logic (`scoringLogic.js`) produces risk levels (`low`, `moderate`, `high`, `critical`) — these are wellness indicators, not clinical diagnoses
- UI copy must use language like "your wellness score suggests..." not "you have..."
- AI chat responses must not reference assessment scores as clinical findings

### Crisis-Safe Response Design

Already implemented: `crisisKeywords.js` detects crisis signals. Reinforce:
- Crisis detection must run on every user message before the AI response is generated, not after
- On crisis detection, the AI response must always include the iCall helpline (9152987821) and AASRA (9820466627) regardless of what else it says
- Crisis-flagged messages must be stored with `crisisFlag: true` and `crisisLevel` in `ChatMessage` — already modeled
- Admin crisis alert dashboard already exists — ensure it is checked regularly (consider a push notification to admin on `critical` crisis level)

### User Context Isolation

- Each user's chat session must be scoped to their `userId` — the AI must never receive context from another user's session
- Chat history sent to the AI as context must be filtered to only include messages from the current user's session
- If a user has multiple chat sessions, context from previous sessions should not bleed into new ones unless explicitly requested

### Report Scoping

- AI-generated insights in reports must only reference data belonging to the requesting user
- The report generation pipeline must pass `userId` as a filter on every data query — never generate a report from unfiltered data

---

## 7. Doctor Verification Trust Architecture

### Current State

The Doctor model already implements a 3-layer verification system:
- Layer 1: Identity (Aadhaar, PAN, selfie, phone/email verified)
- Layer 2: Credentials (degree, registration number, institution)
- Layer 3: Platform approval (admin review, approval notes)

The `updateDoctorVerificationLayer` admin endpoint handles per-layer status updates and auto-computes the overall `verificationStatus`.

### Identity Checks

Required documents for Layer 1:
- Government-issued photo ID (Aadhaar preferred, passport acceptable)
- PAN card (for tax compliance on payouts)
- Live selfie matched against the ID photo (manual review for now, automated face-match in future)
- Phone number verified via OTP
- Email verified via OTP

### Credential Checks

Required for Layer 2:
- Degree certificate from a recognized institution (RCI-recognized for psychologists, MCI/NMC for psychiatrists)
- State council registration certificate with registration number
- The registration number must be cross-referenced against the relevant council's public registry where available (RCI registry for RCI-registered professionals)

### Registration Proof Verification

- Registration numbers should be stored and periodically re-verified (annually) against council registries
- Expired registrations must trigger a re-verification workflow and suspend the doctor's listing until renewed
- A `registrationExpiryDate` field should be added to the Doctor model for this purpose

### Manual Admin Approval Workflow

Current flow:
1. Doctor submits registration form with documents
2. Status set to `pending`
3. Admin reviews each layer independently
4. All 3 layers verified → status becomes `approved`, `isVerified: true`
5. Any layer rejected → status becomes `rejected`, email sent to doctor

Recommended additions:
- Add a `needs_correction` status (already in the enum) with a specific correction request message sent to the doctor
- Add a `verificationHistory` array to the Doctor model to log every status change with timestamp, admin ID, and notes — this is the verification audit trail
- Target SLA: admin reviews within 48 hours of submission — implement an alert if a doctor has been in `pending` status for more than 48 hours

### Verification Logs

Every verification action by an admin must be logged to `AuditLog` with:
- `adminId` (who performed the action)
- `doctorId` (which doctor was affected)
- `action` (e.g., `verify_doctor_identity`, `reject_doctor_credential`)
- `notes` (the reason for rejection or approval)
- `timestamp`
- `ipAddress`

The `logAdminAction` call in `updateDoctorVerificationLayer` already does this — ensure it captures all required fields.

### Badge Policy

The verified badge (displayed on doctor listing and profile) must only appear when:
- `isVerified === true`
- `verificationStatus === 'approved'`
- The doctor's registration has not expired

The badge must be removed automatically if a doctor's registration expires or if an admin revokes verification.

### Future: DigiLocker-Assisted Verification

DigiLocker (digilocker.gov.in) provides government-issued digital documents via OAuth. Future integration path:
1. Doctor authorizes MindGuard to pull documents from their DigiLocker
2. MindGuard receives digitally signed Aadhaar XML and degree certificates
3. Signatures are verified against NIC's public key
4. Layer 1 and Layer 2 can be auto-approved for DigiLocker-verified documents
5. Layer 3 (platform approval) remains manual

This reduces verification time from days to hours and eliminates document forgery risk.

---

## 8. Community / Forum Moderation Security

### Harmful Content Moderation

The forum is a semi-public space within the platform. Risks specific to a mental health platform:
- Posts encouraging self-harm or suicide
- Posts sharing unverified medical advice
- Harassment of vulnerable users

Moderation layers:
1. Keyword filter on post creation — block or flag posts containing crisis/self-harm keywords (reuse `crisisKeywords.js`)
2. AI-assisted moderation — send flagged posts to Gemini with a moderation prompt to classify severity
3. Human review queue — admin moderation queue for flagged posts
4. Community reporting — users can report posts

### Abuse Reporting

Implement `POST /api/forum/:postId/report` that:
- Creates a `ForumReport` record with `reporterId`, `postId`, `reason`, and `timestamp`
- If a post receives 3+ reports, automatically move it to the moderation queue and hide it from public view pending review
- Notify admin via email/push when a post enters the moderation queue

### Self-Harm Encouragement Detection

Posts that contain phrases encouraging self-harm (not just expressing distress) must be:
- Immediately hidden from public view
- Flagged as `severity: critical` in the moderation queue
- Trigger an immediate admin notification
- The posting user's account flagged for review

This is distinct from a user expressing their own distress, which should be met with a supportive response and crisis resources, not content removal.

### Admin Moderation Queue

The moderation queue should show:
- Post content
- Author (anonymized display name)
- Report count and reasons
- AI classification result
- Actions: approve, remove, warn user, suspend user

### Account Sanctions

Graduated response:
1. Warning — DM to user explaining the violation
2. Temporary suspension — 7-day posting ban
3. Permanent ban from forum — can still use other platform features
4. Full account suspension — admin-only, for severe violations

All sanctions must be logged to `AuditLog`.

---

## 9. Admin and Internal Security

### Audit Logs

`AuditLog` model already exists. Every sensitive action must be logged:
- Doctor verification changes
- User account deletions
- Admin data exports
- Forum post deletions
- Booking cancellations by admin
- Any change to a user's risk level by admin
- Admin login events

Audit logs must be:
- Append-only (no update or delete operations on `AuditLog`)
- Retained for a minimum of 2 years
- Exportable by a super-admin only

### Role Separation

- `admin` role: moderation, doctor verification, user management, crisis response
- `developer` role: same as admin but only in non-production environments — block `developer` role from production admin APIs
- No single admin account should have both the ability to approve doctors AND process payouts — separate these responsibilities when the team grows

### Sensitive Action Tracking

Actions that require additional logging and optionally a confirmation step:
- Bulk user data export
- Doctor verification approval/rejection
- Payout processing
- Changing a user's role
- Accessing a specific user's full data profile

For the highest-sensitivity actions (bulk export, payout), require the admin to re-authenticate (enter password or confirm 2FA) before proceeding.

### Suspicious Activity Detection

Flag and alert on:
- More than 10 failed admin login attempts in 5 minutes from any IP
- An admin account accessing more than 50 user profiles in 1 hour
- A doctor account accessing patient data outside of active booking hours
- Any API call that returns a 403 from an authenticated session (possible privilege escalation attempt)

---

## 10. Scalability Plan

### Stage 1 — Early Startup (0–1,000 MAU)

Current architecture is appropriate. Single Express server, MongoDB Atlas M10, Cloudinary free tier.

Bottlenecks to watch:
- In-memory OTP storage in `waf.js` and `emailService.js` — breaks if the process restarts or if you run more than one instance
- In-memory rate limiting in `waf.js` — same issue
- Socket.io without Redis adapter — breaks with multiple server instances

Actions before scaling beyond one instance:
- Move OTP storage to Redis
- Move rate limiting counters to Redis
- Add Redis adapter to Socket.io

### Stage 2 — Moderate Growth (1,000–10,000 MAU)

Infrastructure changes:
- Run 2–3 Express instances behind a load balancer (Nginx or AWS ALB)
- Redis for session state, OTP, rate limiting, and Socket.io pub/sub
- MongoDB Atlas M20 or M30 with read replicas for analytics queries
- Separate the background job worker (cron jobs, email sending, report generation) into a dedicated process using BullMQ + Redis
- CDN (Cloudflare) in front of the Next.js frontend for static assets and edge caching

Queue strategy:
- Email sending → BullMQ queue (non-blocking)
- PDF report generation → BullMQ queue (CPU-intensive, run in worker)
- Weekly report cron → BullMQ scheduled job
- AI chat requests → direct (low latency required), but add a circuit breaker for Gemini API failures

### Stage 3 — Production Scale (10,000+ MAU)

Infrastructure changes:
- Horizontal auto-scaling of Express API servers (Kubernetes or ECS)
- MongoDB Atlas M50+ with sharding on `userId` for user data collections
- Dedicated read replica for admin analytics queries (never run heavy aggregations on the primary)
- Separate microservice for AI chat (isolates Gemini API dependency and allows independent scaling)
- Object storage migration from Cloudinary to AWS S3 or GCS for cost efficiency at scale
- ElasticSearch for forum search and doctor search (MongoDB text search degrades at scale)

---

## 11. Infrastructure Scale Strategy

### API Scaling

- Stateless Express servers — all state in Redis or MongoDB, never in process memory
- Health check endpoint (`GET /health`) for load balancer probes
- Graceful shutdown handling — drain in-flight requests before process exit
- Request timeout: 30 seconds max for all API endpoints, 5 seconds for health checks

### Worker Scaling

- Separate worker process for BullMQ jobs — scale independently from API servers
- Worker concurrency: 5 concurrent jobs per worker instance for email/PDF tasks
- Dead letter queue for failed jobs — alert admin after 3 retries

### Queue Strategy

| Job Type | Queue | Priority | Retry |
|---|---|---|---|
| Email (OTP, welcome) | email-queue | high | 3x with backoff |
| PDF report generation | report-queue | normal | 2x |
| Weekly reports (cron) | report-queue | low | 1x |
| AI crisis alert email | email-queue | critical | 5x |
| Payout processing | payout-queue | high | 3x |

### Redis Usage

| Purpose | Key Pattern | TTL |
|---|---|---|
| OTP storage | `otp:{identifier}` | 10 minutes |
| Rate limit counters | `rl:{ip}:{endpoint}` | 1 minute |
| Refresh token hashes | `rt:{userId}` | 30 days |
| Socket.io pub/sub | (managed by adapter) | — |
| Session cache | `session:{userId}` | 15 minutes |
| Feature flags cache | `flags:{userId}` | 5 minutes |

### CDN Usage

- Cloudflare in front of Next.js frontend: cache static assets, JS bundles, images
- Cache-Control headers: `public, max-age=31536000, immutable` for hashed assets
- Never cache API responses at CDN level — all API traffic bypasses CDN
- Use Cloudflare's WAF rules as a first line of defense before traffic reaches the Express WAF middleware

### Database Scaling

MongoDB Atlas scaling path:
- M10 (startup) → M20 (growth) → M30 (production) → M50+ with sharding
- Indexes already defined on `User`, `Doctor`, `Booking` models — review and add compound indexes as query patterns emerge
- Separate analytics queries to a read replica using `readPreference: 'secondaryPreferred'`
- Archive old chat messages (>1 year) to cold storage to keep the primary collection lean

### Object Storage Scaling

- Cloudinary: sufficient up to ~50GB storage and ~100GB bandwidth/month
- Beyond that: migrate to AWS S3 with CloudFront CDN
- S3 bucket structure mirrors the Cloudinary folder structure above
- Enable S3 versioning for doctor documents (audit trail of document changes)
- Enable S3 Object Lock for audit logs (WORM — write once, read many)

---

## 12. Security Monitoring and Incident Handling

### Auth Anomaly Detection

Monitor and alert on:
- More than 5 failed login attempts for the same account in 10 minutes → temporary lockout + alert
- Login from a new country/region for an existing account → email notification to user
- Multiple accounts created from the same IP in 1 hour → already handled by WAF velocity check
- Refresh token used after logout (tokenVersion mismatch) → log as `SUSPICIOUS_TOKEN_REUSE`

### Failed Login Spikes

If failed login rate across all accounts exceeds 100/minute:
- Alert admin immediately
- Consider temporarily increasing CAPTCHA requirements (if implemented)
- Log the spike with IP distribution for analysis

### Unusual Admin Activity

Alert on:
- Admin login outside of business hours (configurable)
- Admin accessing more than 20 user records in 5 minutes
- Admin performing a bulk export
- Any admin action from an IP not in the known admin IP list

### Incident Logging

All security events must be logged with:
- `eventType` (e.g., `AUTH_FAILURE`, `WAF_BLOCKED`, `SUSPICIOUS_TOKEN_REUSE`, `ADMIN_BULK_ACCESS`)
- `severity` (`info`, `warning`, `critical`)
- `userId` or `ip` (whichever is available)
- `timestamp`
- `details` (relevant context)

Use the existing `logger.js` (Winston) for structured JSON logging. In production, ship logs to a centralized log management service (Datadog, Logtail, or AWS CloudWatch).

### Response Actions After Compromise

If a user account is compromised:
1. Increment `tokenVersion` to invalidate all sessions
2. Send password reset email
3. Log the incident to `AuditLog`
4. If the account is a doctor, temporarily suspend their listing pending review

If an admin account is compromised:
1. Immediately revoke all admin sessions (increment tokenVersion for all admin accounts)
2. Rotate `JWT_SECRET` and `JWT_REFRESH_SECRET` (this invalidates ALL sessions platform-wide — use as last resort)
3. Review `AuditLog` for actions taken during the compromise window
4. Notify affected users if their data was accessed

If the database is breached:
1. Rotate all credentials immediately (DB password, JWT secrets, API keys)
2. Notify users per DPDP Act 2023 requirements (within 72 hours of discovery)
3. Assess which data was exposed — passwords are bcrypt-hashed (safe), but mental health data exposure is a serious privacy incident
4. Engage a security incident response team

---

## 13. Recommended Implementation Order

### Essential Now (before any public launch)

These are non-negotiable for a mental health platform handling sensitive data:

1. Move OTP storage from in-memory to Redis
2. Move rate limiting counters from in-memory to Redis (fixes multi-instance deployments)
3. Reduce JWT access token lifetime from 7 days to 15 minutes with refresh token rotation
4. Add server-side magic byte validation to file uploads (`file-type` package)
5. Enforce 2FA as mandatory for all doctor accounts (not optional)
6. Enforce 2FA as mandatory for all admin accounts, block admin API if 2FA is disabled
7. Remove `devOTP` from API responses when `NODE_ENV === 'production'`
8. Remove the `displayName` fallback from `isAdmin()` — use role-only checks
9. Extract `requireAdmin` and `requireDoctor` as Express middleware applied at router level
10. Add ownership checks audit — verify every data endpoint scopes queries to `req.user._id`
11. Ensure doctor documents are never returned as raw Cloudinary URLs — always signed URLs
12. Add `file-type` magic byte check to `fileUpload.js`

### Important Next (within first 3 months of launch)

13. Add Redis adapter to Socket.io for multi-instance support
14. Move email sending and PDF generation to BullMQ background queues
15. Add `verificationHistory` array to Doctor model for full audit trail
16. Implement forum abuse reporting (`POST /api/forum/:postId/report`)
17. Add post-processing filter on AI responses to detect and redact medication names / clinical diagnoses
18. Encrypt `bankDetails.accountNumber` and `emergencyContact.phone` at application layer
19. Add `registrationExpiryDate` to Doctor model and implement expiry re-verification workflow
20. Implement graduated forum sanctions (warning → temp ban → permanent ban)
21. Add centralized structured logging (ship Winston logs to Datadog or Logtail)
22. Add health check endpoint for load balancer probes

### Advanced Later (scale phase)

23. DigiLocker OAuth integration for automated Layer 1 + Layer 2 doctor verification
24. ClamAV or VirusTotal integration for antivirus scanning of uploaded documents
25. Separate AI chat into an independent microservice
26. ElasticSearch for doctor search and forum search
27. MongoDB Atlas sharding on `userId` for user data collections
28. S3 + CloudFront migration from Cloudinary for cost efficiency
29. Automated anomaly detection pipeline (failed login spike alerts, unusual admin activity alerts)
30. IP allowlisting for admin panel access
31. CAPTCHA on login and registration endpoints
32. Face-match automation for doctor selfie verification (AWS Rekognition or similar)

---

*Document version: 1.0 — April 2026*
*Scope: Security and scalability layer only. Does not modify existing implementation.*
