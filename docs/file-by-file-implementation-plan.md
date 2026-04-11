# MindGuard — File-by-File Implementation Plan

> Scope: File and folder execution map only.
> No code generation. No architecture rewrite. No new feature ideation.
> Derived from: MASTER-EXECUTION-ROADMAP, module-wise-implementation-plan,
> api-route-contract-blueprint, frontend-route-page-component-map,
> database-schema-blueprint, all .kiro specs, and current codebase structure.

---

## How to Read This Document

Each file entry follows this structure:
- Path — relative to project root
- Purpose — what this file does
- Depends on — files/modules this file imports or requires
- Required by — files/modules that import or call this file
- MVP status — CRITICAL NOW / IMPORTANT NEXT / BETA / FUTURE
- Exists — YES (already in codebase) / NO (needs to be created) / PARTIAL (exists but incomplete)

Files are grouped by domain. Within each domain, they are ordered by build dependency (foundational first).

---

## CHUNK 1 — Backend: Shared Infrastructure

These files must exist before any domain-specific backend work begins.

---

### 1.1 Config

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/config/db.js` | MongoDB connection via Mongoose | `.env` (MONGO_URI) | `server.js`, all models | CRITICAL NOW | YES |
| `backend/config/redis.js` | ioredis client singleton — OTP, refresh tokens, rate limiting, caching | `.env` (REDIS_URL) | authController, chatController, waf.js, socketHandler, notificationController, doctorController | CRITICAL NOW | NO |
| `backend/config/constants.js` | App-wide constants: JWT expiry, OTP TTL, rate limits, pagination defaults, severity levels | none | All controllers, middleware | CRITICAL NOW | NO |

Notes:
- `config/redis.js` is the single highest-priority missing file. It unblocks 8+ other tasks.
- `config/constants.js` centralizes magic numbers currently scattered across controllers.

---

### 1.2 Middleware

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/middleware/authMiddleware.js` | `protect()`, `requireVerifiedDoctor()`, `requireAdminRole()`, `autoAuditLog()` | config/redis.js, models/User, models/Doctor, models/AuditLog | All protected routes | CRITICAL NOW | PARTIAL |
| `backend/middleware/errorHandler.js` | Global Express error handler — formats error responses, logs severity | utils/logger.js | server.js (last middleware) | CRITICAL NOW | YES |
| `backend/middleware/sanitize.js` | Input sanitization — strips XSS, trims whitespace, rejects null bytes | none | server.js (global), all routes | CRITICAL NOW | YES |
| `backend/middleware/waf.js` | Rate limiting, IP blocking, suspicious pattern detection | config/redis.js (Redis-backed counters) | server.js (global) | CRITICAL NOW | PARTIAL |
| `backend/middleware/fileUpload.js` | Multer config — file size limits, MIME type allowlist, storage destination | none | uploadRoutes.js, doctorRoutes.js | CRITICAL NOW | YES |
| `backend/middleware/requestTracer.js` | Assigns request ID, logs request/response metadata | utils/logger.js | server.js (global) | IMPORTANT NEXT | YES |
| `backend/middleware/securityLogger.js` | Logs security events (failed auth, suspicious requests) to AuditLog | models/AuditLog, utils/logger.js | authMiddleware.js, waf.js | IMPORTANT NEXT | YES |

Notes:
- `authMiddleware.js` is PARTIAL — `requireVerifiedDoctor()` and `requireAdminRole()` need to be added.
- `waf.js` is PARTIAL — rate limiting counters must move from in-process Map to Redis.

---

### 1.3 Utils (Shared)

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/utils/logger.js` | Winston logger — structured JSON logs, log levels, no PHI in logs | none | All controllers, middleware | CRITICAL NOW | YES |
| `backend/utils/encrypt.js` | AES-256-GCM encrypt/decrypt — journal content, bank details | `.env` (ENCRYPTION_KEY) | journalController, paymentController, doctorController | CRITICAL NOW | YES |
| `backend/utils/emailService.js` | Nodemailer/SendGrid wrapper — transactional emails | `.env` (SMTP config) | authController, doctorAuthController, adminController, bookingController | CRITICAL NOW | YES |
| `backend/utils/crisisKeywords.js` | Crisis keyword list + detection function | none | chatController | CRITICAL NOW | YES |
| `backend/utils/scoringLogic.js` | PHQ-9 and GAD-7 scoring algorithms | none | assessmentController | CRITICAL NOW | YES |
| `backend/utils/pdfGenerator.js` | PDF report generation (currently sync — needs async migration) | models/Assessment, models/MoodLog, models/JournalEntry | exportController | IMPORTANT NEXT | YES |
| `backend/utils/cronJobs.js` | All scheduled jobs — currently in server.js process (must move to worker.js) | config/redis.js, emailService, models/* | worker.js | IMPORTANT NEXT | YES |
| `backend/utils/socketHandler.js` | Socket.io event handlers — real-time messaging, notifications | config/redis.js (Redis adapter), models/DirectMessage | server.js | IMPORTANT NEXT | YES |
| `backend/utils/weeklyReport.js` | Weekly wellness report aggregation and email dispatch | models/MoodLog, models/Assessment, emailService | cronJobs.js | IMPORTANT NEXT | YES |
| `backend/utils/backup.js` | MongoDB backup utility | config/db.js | cronJobs.js | IMPORTANT NEXT | YES |
| `backend/utils/ensureIndexes.js` | Creates MongoDB compound indexes on startup | All models | server.js | IMPORTANT NEXT | YES |
| `backend/utils/dailyco.js` | Daily.co room creation for video sessions | `.env` (DAILY_API_KEY) | bookingController, sessionController | IMPORTANT NEXT | YES |
| `backend/utils/atlasSetup.js` | MongoDB Atlas search index setup | config/db.js | server.js (startup) | BETA | YES |
| `backend/utils/piiMask.js` | maskEmail(), maskPhone(), maskBankAccount() — PII masking for logs/admin views | none | adminController, authController, logger.js | CRITICAL NOW | NO |
| `backend/utils/seedDoctors.js` | Seeds demo doctor accounts for dev/staging | models/Doctor | dev scripts only | FUTURE | YES |
| `backend/utils/seedDemoDoctor.js` | Seeds single demo doctor | models/Doctor | dev scripts only | FUTURE | YES |
| `backend/utils/seedDeveloper.js` | Seeds developer account | models/User | dev scripts only | FUTURE | YES |
| `backend/utils/seedPrograms.js` | Seeds recovery programs | models/RecoveryProgram | dev scripts only | FUTURE | YES |
| `backend/utils/resetDevPassword.js` | Dev-only password reset utility | models/User | dev scripts only | FUTURE | YES |

Notes:
- `utils/piiMask.js` does not exist yet — needed before any admin endpoint returns user data.
- `cronJobs.js` must be moved out of `server.js` into `worker.js` before multi-instance deployment.

---

### 1.4 Server Entry Points

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/server.js` | Express app setup, middleware registration, route mounting, Socket.io init | All middleware, all routes, config/db.js, config/redis.js | — (entry point) | CRITICAL NOW | YES |
| `backend/worker.js` | Separate process entry point for cron jobs and BullMQ workers | utils/cronJobs.js, config/redis.js, config/db.js | Docker worker container, CI/CD | IMPORTANT NEXT | NO |

Notes:
- `worker.js` does not exist. Creating it and moving crons out of `server.js` is a Sprint 9 deliverable but should be planned now.

---

---

## CHUNK 2 — Backend: Models

All Mongoose models. Ordered by dependency (referenced models first).

---

### 2.1 Foundation Models (No Cross-Model Dependencies)

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/models/User.js` | User schema — auth fields, onboarding, wellness score, privacy, soft delete | none | authController, moodController, journalController, assessmentController, chatController, adminController | CRITICAL NOW | YES (PARTIAL) |
| `backend/models/Doctor.js` | Doctor schema — profile, verification layers, bank details, availability | none | doctorController, doctorAuthController, adminController, bookingController | CRITICAL NOW | YES (PARTIAL) |
| `backend/models/AuditLog.js` | Immutable audit trail — action, userId, adminId, severity, affectedResourceType, ip | none | authMiddleware, adminController, paymentController | CRITICAL NOW | YES (PARTIAL) |
| `backend/models/ConsentLog.js` | Immutable consent records — userId, dataProcessing, marketing, sharing | none | consentController | CRITICAL NOW | YES |
| `backend/models/Notification.js` | In-app notifications — userId, type, message, read, createdAt | none | notificationController | CRITICAL NOW | YES |
| `backend/models/Coupon.js` | Discount coupons — code, discountType, value, usageLimit, expiresAt | none | couponController, paymentController | CRITICAL NOW | YES |

---

### 2.2 Core Feature Models

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/models/Assessment.js` | Assessment results — userId, type, responses, score, severityLevel, wellnessScore | models/User | assessmentController, analyticsController, exportController | CRITICAL NOW | YES |
| `backend/models/MoodLog.js` | Daily mood entries — userId, score, emotions, note, loggedAt | models/User | moodController, analyticsController, weeklyReport | CRITICAL NOW | YES |
| `backend/models/JournalEntry.js` | Encrypted journal entries — userId, title, content (encrypted), mood, tags, wordCount, deletedAt | models/User | journalController | CRITICAL NOW | YES |
| `backend/models/ChatMessage.js` | Individual chat messages — userId, sessionId, role, content, crisisFlag | models/User, models/ChatSession | chatController | CRITICAL NOW | YES |
| `backend/models/ChatSession.js` | Chat session metadata — userId, title, status, crisisDetected, analysisData | models/User | chatController, sessionController | CRITICAL NOW | YES |
| `backend/models/IntakeForm.js` | Pre-session intake — bookingId, userId, responses | models/User, models/Booking | intakeController | CRITICAL NOW | YES |
| `backend/models/Booking.js` | Session bookings — userId, doctorId, slot, status, paymentStatus, amount | models/User, models/Doctor | bookingController, paymentController, analyticsController | CRITICAL NOW | YES (PARTIAL) |
| `backend/models/Subscription.js` | User subscription plans — userId, plan, dailyLimit, expiresAt | models/User | subscriptionController, chatController | CRITICAL NOW | YES |
| `backend/models/ForumPost.js` | Community forum posts — userId, content, tags, aiScreened, moderationStatus | models/User | forumController | IMPORTANT NEXT | YES |
| `backend/models/DirectMessage.js` | Real-time messages between user and doctor — senderId, receiverId, bookingId, content | models/User, models/Doctor, models/Booking | messageController, socketHandler | IMPORTANT NEXT | YES |
| `backend/models/DoctorReview.js` | Patient reviews of doctors — userId, doctorId, rating, comment, bookingId | models/User, models/Doctor, models/Booking | doctorController | IMPORTANT NEXT | YES |
| `backend/models/SessionSummary.js` | AI-generated session summaries — sessionId, userId, doctorId, summary, keyThemes | models/ChatSession, models/Booking | sessionController | IMPORTANT NEXT | YES |
| `backend/models/Report.js` | Generated report metadata — userId, type, status, fileUrl, generatedAt | models/User | exportController | IMPORTANT NEXT | YES |
| `backend/models/CareRecommendation.js` | Care path recommendations — userId, source, title, type, status | models/User | carePathController, assessmentController | IMPORTANT NEXT | YES |
| `backend/models/RecoveryProgram.js` | Recovery program definitions — title, description, modules, targetConditions | none | recoveryController | IMPORTANT NEXT | YES |

---

### 2.3 Models Needing Creation or Extension

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/models/DoctorVerificationEvent.js` | Immutable verification audit — doctorId, adminId, layer, action, reason, createdAt | models/Doctor, models/User | adminController | CRITICAL NOW | NO |
| `backend/models/UserAdminNote.js` | Admin notes on users — userId, adminId, note, createdAt | models/User | adminController | IMPORTANT NEXT | NO |
| `backend/models/Payout.js` | Doctor payout requests — doctorId, amount, status, razorpayPayoutId, processedAt | models/Doctor | paymentController (Beta) | BETA | NO |

---

### 2.4 Model Field Gaps (Existing Models Needing Updates)

These are not new files — they are field additions to existing models.

| Model | Missing Fields | MVP |
|---|---|---|
| `User.js` | `tokenVersion`, `twoFactorEnabled`, `twoFactorSecret`, `deletedAt`, `onboardingCompleted`, `onboardingData`, `retentionExpiresAt`, `role` (enum with 6 admin roles) | CRITICAL NOW |
| `Doctor.js` | `verificationHistory[]`, `registrationExpiryDate`, `digilockerVerified`, `loginAttempts`, `lockoutUntil`, `twoFactorEnabled`, `twoFactorSecret` | CRITICAL NOW |
| `AuditLog.js` | `adminId`, `severity`, `affectedResourceType` | CRITICAL NOW |
| `Booking.js` | `paymentVerifiedAt`, `couponId`, `discountAmount`, `finalAmount` | CRITICAL NOW |

---

---

## CHUNK 3 — Backend: Routes and Controllers

Grouped by domain. Each domain lists its route file and controller file together.

---

### 3.1 Auth Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/authRoutes.js` | Mounts all /api/auth/* endpoints | authMiddleware, authController | server.js | CRITICAL NOW | YES |
| `backend/controllers/authController.js` | register, login, OTP, refresh, logout, onboarding, privacy, account deletion | config/redis.js, models/User, models/ConsentLog, models/AuditLog, emailService | authRoutes.js | CRITICAL NOW | YES (PARTIAL) |
| `backend/routes/twoFactorRoutes.js` | Mounts /api/2fa/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/twoFactorController.js` | TOTP setup, verify, disable | models/User, models/AuditLog | twoFactorRoutes.js | CRITICAL NOW | YES |
| `backend/routes/doctorAuthRoutes.js` | Mounts /api/doctor-auth/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/doctorAuthController.js` | Doctor register, setup-password, login, lockout, 2FA enforcement | config/redis.js, models/Doctor, models/AuditLog, emailService | doctorAuthRoutes.js | CRITICAL NOW | YES (PARTIAL) |

Controller gaps in this domain:
- `authController.js` — OTP must use Redis (not in-process Map), refresh token must hash to Redis, devOTP must be gated
- `doctorAuthController.js` — lockout logic (5 attempts → Redis key → email alert), mandatory 2FA enforcement

---

### 3.2 User Profile and Settings Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/consentRoutes.js` | Mounts /api/consent/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/consentController.js` | Consent log creation (immutable), retrieval | models/ConsentLog | consentRoutes.js | CRITICAL NOW | YES |
| `backend/routes/uploadRoutes.js` | Mounts /upload/* endpoints | authMiddleware, fileUpload middleware | server.js | CRITICAL NOW | YES |

---

### 3.3 Onboarding Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/intakeRoutes.js` | Mounts /api/intake/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/intakeController.js` | Pre-session intake form — create, retrieve (linked to bookingId) | models/IntakeForm, models/Booking | intakeRoutes.js | CRITICAL NOW | YES |

Note: Onboarding step persistence lives in `authController.js` (PUT /api/auth/onboarding), not a separate controller.

---

### 3.4 Doctor Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/doctorRoutes.js` | Mounts /api/doctors/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/doctorController.js` | Doctor listing (with filters), profile, availability, document upload, review submission | config/redis.js, models/Doctor, models/DoctorReview, models/Booking | doctorRoutes.js | CRITICAL NOW | YES (PARTIAL) |
| `backend/routes/doctorDashboardRoutes.js` | Mounts /api/doctor-dashboard/* endpoints | authMiddleware (requireVerifiedDoctor) | server.js | CRITICAL NOW | YES |
| `backend/controllers/doctorDashboardController.js` | Doctor's own session list, earnings summary, patient messages, upcoming slots | models/Booking, models/DirectMessage, models/Doctor | doctorDashboardRoutes.js | CRITICAL NOW | YES (PARTIAL) |

Controller gaps:
- `doctorController.js` — doctor listing cache must use Redis (doctor:list:{filters}), signed URL generation for documents
- `doctorDashboardController.js` — earnings panel data, verification status indicator

---

### 3.5 Booking Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/bookingRoutes.js` | Mounts /api/bookings/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/bookingController.js` | Create booking, slot availability, confirmation, cancellation, reschedule | models/Booking, models/Doctor, models/User, models/Notification, dailyco.js | bookingRoutes.js | CRITICAL NOW | YES (PARTIAL) |

Controller gaps:
- `bookingController.js` — payment status must only be set after payment verification (not on booking creation), Daily.co room creation should be async

---

### 3.6 Chat Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/chatRoutes.js` | Mounts /api/chat/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/chatController.js` | SSE streaming, crisis detection, session management, subscription gate, history | config/redis.js, models/ChatMessage, models/ChatSession, models/Subscription, crisisKeywords.js | chatRoutes.js | CRITICAL NOW | YES (PARTIAL) |
| `backend/routes/sessionRoutes.js` | Mounts /api/sessions/* endpoints | authMiddleware | server.js | IMPORTANT NEXT | YES |
| `backend/controllers/sessionController.js` | Session analysis (setImmediate, non-blocking), session summary creation | models/ChatSession, models/SessionSummary | sessionRoutes.js | IMPORTANT NEXT | YES (PARTIAL) |

Controller gaps:
- `chatController.js` — SSE streaming (replace buffered response), crisis detection must fire BEFORE Gemini call, Redis subscription INCR pattern, cursor-based pagination for history

---

### 3.7 Assessment Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/assessmentRoutes.js` | Mounts /api/assessments/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/assessmentController.js` | Question delivery, submission, scoring, care recommendation trigger | models/Assessment, models/User, models/CareRecommendation, scoringLogic.js | assessmentRoutes.js | CRITICAL NOW | YES |

---

### 3.8 Mood and Journal Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/moodRoutes.js` | Mounts /api/mood/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/moodController.js` | Mood log CRUD, one-per-day enforcement, dashboard cache invalidation | config/redis.js, models/MoodLog | moodRoutes.js | CRITICAL NOW | YES (PARTIAL) |
| `backend/routes/journalRoutes.js` | Mounts /api/journal/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/journalController.js` | Journal CRUD, content encryption/decryption, owner enforcement, soft delete | models/JournalEntry, encrypt.js | journalRoutes.js | CRITICAL NOW | YES |

---

### 3.9 Notifications Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/notificationRoutes.js` | Mounts /api/notifications/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/notificationController.js` | In-app notification list, mark read, push subscription management | config/redis.js, models/Notification | notificationRoutes.js | CRITICAL NOW | YES |
| `backend/routes/whatsappRoutes.js` | Mounts /api/whatsapp/* endpoints | authMiddleware | server.js | IMPORTANT NEXT | YES |
| `backend/controllers/whatsappController.js` | WhatsApp notification dispatch via Twilio | `.env` (TWILIO config) | whatsappRoutes.js | IMPORTANT NEXT | YES |

---

### 3.10 Payments and Subscriptions Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/paymentRoutes.js` | Mounts /api/payments/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/paymentController.js` | Razorpay order creation, payment verification (HMAC), webhook handler, refunds | models/Booking, models/AuditLog, models/Subscription, encrypt.js | paymentRoutes.js | CRITICAL NOW | YES (PARTIAL) |
| `backend/routes/subscriptionRoutes.js` | Mounts /api/subscriptions/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/subscriptionController.js` | Subscription plan management, upgrade, status check | models/Subscription, models/User | subscriptionRoutes.js | CRITICAL NOW | YES |
| `backend/routes/couponRoutes.js` | Mounts /api/coupons/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/couponController.js` | Coupon validation (server-side only), creation, usage tracking | models/Coupon | couponRoutes.js | CRITICAL NOW | YES |

Controller gaps:
- `paymentController.js` — webhook must use express.raw() + HMAC-SHA256, idempotency check via AuditLog, bank details encryption, booking payment status only set after verification

---

### 3.11 Reports and Analytics Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/analyticsRoutes.js` | Mounts /api/analytics/* endpoints | authMiddleware | server.js | CRITICAL NOW | YES |
| `backend/controllers/analyticsController.js` | Dashboard consolidated endpoint, progress trends, weekly summary | config/redis.js, models/MoodLog, models/Assessment, models/Booking, models/ChatMessage | analyticsRoutes.js | CRITICAL NOW | YES (PARTIAL) |
| `backend/routes/exportRoutes.js` | Mounts /api/export/* endpoints | authMiddleware | server.js | IMPORTANT NEXT | YES |
| `backend/controllers/exportController.js` | PDF report generation trigger, report status, download URL | models/Report, pdfGenerator.js | exportRoutes.js | IMPORTANT NEXT | YES (PARTIAL) |

Controller gaps:
- `analyticsController.js` — dashboard endpoint must use Promise.all internally (single call), Redis cache per-user (dashboard:stats:{userId}, TTL 60s)
- `exportController.js` — PDF generation must move to async background job (Beta)

---

### 3.12 Community/Forum Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/forumRoutes.js` | Mounts /api/forum/* endpoints | authMiddleware | server.js | IMPORTANT NEXT | YES |
| `backend/controllers/forumController.js` | Post creation, listing, AI screening, moderation actions | models/ForumPost, models/User | forumRoutes.js | IMPORTANT NEXT | YES (PARTIAL) |

---

### 3.13 Admin Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/adminRoutes.js` | Mounts /api/admin/* endpoints | authMiddleware (requireAdminRole) | server.js | CRITICAL NOW | YES |
| `backend/controllers/adminController.js` | Doctor verification actions, user management, stats, audit log viewer, moderation queue | models/Doctor, models/User, models/AuditLog, models/DoctorVerificationEvent, models/UserAdminNote, piiMask.js | adminRoutes.js | CRITICAL NOW | YES (PARTIAL) |

Controller gaps:
- `adminController.js` — Layer 1/2/3 approve/reject/needs-correction actions, signed URL generation, 6-role enforcement, PII masking on all user data responses, all 16 stats metrics

---

### 3.14 Recovery and Care Path Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/recoveryRoutes.js` | Mounts /api/recovery/* endpoints | authMiddleware | server.js | IMPORTANT NEXT | YES |
| `backend/controllers/recoveryController.js` | Recovery program enrollment, progress tracking | models/RecoveryProgram, models/User | recoveryRoutes.js | IMPORTANT NEXT | YES |
| `backend/routes/carePathRoutes.js` | Mounts /api/care-path/* endpoints | authMiddleware | server.js | IMPORTANT NEXT | YES |
| `backend/controllers/carePathController.js` | Care recommendation creation, listing, status update | models/CareRecommendation, models/User | carePathRoutes.js | IMPORTANT NEXT | YES |

---

### 3.15 Messages Domain

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `backend/routes/messageRoutes.js` | Mounts /api/messages/* endpoints | authMiddleware | server.js | IMPORTANT NEXT | YES |
| `backend/controllers/messageController.js` | Direct message history between user and doctor (linked to booking) | models/DirectMessage, models/Booking | messageRoutes.js | IMPORTANT NEXT | YES |

---

---

## CHUNK 4 — Frontend: Shared Architecture

These files are the foundation for all frontend pages and components.

---

### 4.1 App Shell and Config

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/layout.tsx` | Root layout — font loading, global providers, PWA meta tags | context/AuthContext, context/ThemeContext, context/LanguageContext | All pages | CRITICAL NOW | YES |
| `frontend/app/globals.css` | Design system tokens — spacing, typography, shadows, border-radius, color palette | none | All components | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/page.tsx` | Landing page — hero, trust signals, dual CTAs, section order | components/landing/* | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/not-found.tsx` | 404 page | components/common/EmptyState | — | IMPORTANT NEXT | YES |
| `frontend/app/error.tsx` | Global error boundary page | none | — | IMPORTANT NEXT | YES |
| `frontend/next.config.ts` | Next.js config — PWA, image domains, env vars | none | Build | CRITICAL NOW | YES |
| `frontend/capacitor.config.ts` | Capacitor config for mobile app wrapping | none | Mobile build | FUTURE | YES |

Notes:
- `globals.css` is PARTIAL — design system tokens (spacing scale, typography scale, shadow tokens, border-radius tokens) need to be added as CSS custom properties.

---

### 4.2 Contexts (Global State)

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/context/AuthContext.tsx` | Global auth state — user/doctor session, token, role, onboarding status | lib/api.ts, lib/auth.ts | All protected pages, AuthGuard, useAuth | CRITICAL NOW | NO |
| `frontend/context/ThemeContext.tsx` | Dark/light mode state and toggle | none | layout.tsx, all components | IMPORTANT NEXT | YES |
| `frontend/context/LanguageContext.tsx` | i18n language selection state | lib/i18n.ts | layout.tsx, all text-rendering components | IMPORTANT NEXT | YES |

Notes:
- `AuthContext.tsx` does not exist as a standalone file — auth state is currently scattered. This is a critical gap.

---

### 4.3 Shared Hooks

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/hooks/useAuth.ts` | Auth state, token refresh, session expiry, logout | context/AuthContext, lib/api.ts | All protected pages, AuthGuard | CRITICAL NOW | NO |
| `frontend/hooks/useChat.ts` | Chat session management, SSE connection, message queue | lib/api.ts, context/AuthContext | app/chat/page.tsx, ChatWindow | CRITICAL NOW | NO |
| `frontend/hooks/useAssessment.ts` | Assessment question flow state, answer accumulation, progress save | lib/api.ts | app/assessment/page.tsx | CRITICAL NOW | NO |
| `frontend/hooks/useMood.ts` | Today's mood log state, history fetch, optimistic update | lib/api.ts | MoodLogCard, app/progress/page.tsx | CRITICAL NOW | NO |
| `frontend/hooks/useNotifications.ts` | Notification list, mark-read, unread count | lib/api.ts | app/notifications/page.tsx, Navbar | IMPORTANT NEXT | NO |
| `frontend/hooks/useBooking.ts` | Booking flow state, slot selection, payment step | lib/api.ts | app/doctors/[id]/book/page.tsx | IMPORTANT NEXT | NO |
| `frontend/hooks/useDoctorSearch.ts` | Doctor listing filters, debounced search, pagination | lib/api.ts | app/doctors/page.tsx | IMPORTANT NEXT | NO |
| `frontend/hooks/useSessionCountdown.ts` | Countdown timer for upcoming session | none | dashboard session reminder widget | IMPORTANT NEXT | YES |
| `frontend/hooks/usePushNotification.ts` | Push notification subscription management | lib/api.ts | PushNotificationPrompt | IMPORTANT NEXT | YES |
| `frontend/hooks/useJournal.ts` | Journal entry list, auto-save draft, tag autocomplete | lib/api.ts | app/journal/page.tsx, JournalEditor | IMPORTANT NEXT | NO |
| `frontend/hooks/useAdmin.ts` | Admin data fetching, role check, section navigation | lib/api.ts, context/AuthContext | app/admin/* pages | IMPORTANT NEXT | NO |

Notes:
- Most hooks do not exist yet. They are currently inline in page components, which makes testing and reuse difficult.

---

### 4.4 Shared Services (lib/)

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/lib/api.ts` | Axios/fetch client — base URL, auth headers, 401 interceptor (silent refresh), error normalization | none | All hooks, all page data fetching | CRITICAL NOW | YES (PARTIAL) |
| `frontend/lib/auth.ts` | Token storage (httpOnly cookie or memory), token decode, role check helpers | none | context/AuthContext, hooks/useAuth | CRITICAL NOW | YES |
| `frontend/lib/constants.ts` | Frontend constants — API base URL, plan limits, assessment types, route paths | none | All pages and hooks | CRITICAL NOW | YES |
| `frontend/lib/utils.ts` | General utilities — cn() class merge, date formatting, truncate, debounce | none | All components | CRITICAL NOW | YES |
| `frontend/lib/i18n.ts` | i18n translation loader — EN/HI/MR | none | context/LanguageContext, all text components | IMPORTANT NEXT | YES |
| `frontend/lib/storage.ts` | localStorage/sessionStorage wrapper — typed get/set/remove | none | Onboarding step persistence, journal draft | IMPORTANT NEXT | YES |
| `frontend/lib/toast.ts` | Toast notification helper — success, error, warning, info | none | All pages | IMPORTANT NEXT | YES |
| `frontend/lib/haptic.ts` | Haptic feedback wrapper for mobile | none | Chat input, mood log, booking confirm | FUTURE | YES |
| `frontend/lib/timeAgo.ts` | Relative time formatting (e.g. "2 hours ago") | none | Forum posts, notifications, chat history | IMPORTANT NEXT | YES |
| `frontend/lib/assessment-data.ts` | Static assessment question data (PHQ-9, GAD-7) | none | app/assessment/page.tsx | CRITICAL NOW | YES |
| `frontend/lib/chat-data.ts` | Static chat suggested prompts, welcome messages | none | app/chat/page.tsx | IMPORTANT NEXT | YES |
| `frontend/lib/dashboard-data.ts` | Static dashboard empty state copy, quick action definitions | none | app/dashboard/page.tsx | IMPORTANT NEXT | YES |
| `frontend/lib/journal-data.ts` | Static journal tag suggestions, mood options | none | app/journal/page.tsx | IMPORTANT NEXT | YES |
| `frontend/lib/validators.ts` | Form validation helpers — email, phone, password strength, OTP format | none | All auth forms, booking forms | CRITICAL NOW | NO |

Notes:
- `lib/api.ts` is PARTIAL — silent token refresh interceptor on 401 needs to be implemented.
- `lib/validators.ts` does not exist — validation logic is currently inline in forms.

---

### 4.5 Shared Components: Layout

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/components/layout/Navbar.tsx` | Top navigation — unauthenticated/patient/doctor states, mobile hamburger | context/AuthContext, hooks/useNotifications | All app pages | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/layout/BottomNav.tsx` | Mobile bottom navigation — patient nav, doctor nav, More bottom sheet, 44px touch targets | context/AuthContext | All mobile app pages | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/layout/Sidebar.tsx` | Desktop sidebar navigation — patient links, doctor links | context/AuthContext | Dashboard, doctor dashboard | IMPORTANT NEXT | NO |
| `frontend/components/layout/AuthLayout.tsx` | Centered card layout for auth pages — no sidebar, redirect if authenticated | context/AuthContext | login, signup, forgot-password, doctor-login | CRITICAL NOW | NO |
| `frontend/components/layout/OnboardingLayout.tsx` | Onboarding layout — progress bar fixed at top, no sidebar, blocks browser back | none | app/onboarding/page.tsx | CRITICAL NOW | NO |
| `frontend/components/layout/AdminLayout.tsx` | Admin console layout — admin sidebar, role-gated sections | context/AuthContext, hooks/useAdmin | app/admin/* pages | IMPORTANT NEXT | NO |
| `frontend/components/layout/UserAppLayout.tsx` | Main authenticated user layout — Navbar + Sidebar desktop, BottomNav mobile | Navbar, Sidebar, BottomNav | All user app pages | CRITICAL NOW | NO |
| `frontend/components/layout/DoctorAppLayout.tsx` | Doctor-facing layout — doctor Navbar, doctor BottomNav | Navbar, BottomNav | app/doctor-dashboard/*, app/session/* | CRITICAL NOW | NO |

---

### 4.6 Shared Components: Auth Guards

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/components/auth/AuthGuard.tsx` | Wraps protected routes — redirects to /login if unauthenticated | hooks/useAuth, context/AuthContext | All protected pages | CRITICAL NOW | YES |
| `frontend/components/auth/DoctorAuthGuard.tsx` | Wraps doctor-only routes — redirects to /doctor-login if not doctor | hooks/useAuth | app/doctor-dashboard/*, app/session/* | CRITICAL NOW | NO |
| `frontend/components/auth/AdminAuthGuard.tsx` | Wraps admin routes — checks admin role, redirects if unauthorized | hooks/useAuth, context/AuthContext | app/admin/* pages | CRITICAL NOW | NO |
| `frontend/components/auth/RoleGuard.tsx` | Renders children only if user has required role — used inside admin sections | hooks/useAuth | app/admin/* section components | IMPORTANT NEXT | NO |

---

### 4.7 Shared Components: Common UI

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/components/common/EmptyState.tsx` | Reusable empty state — icon, title, description, optional CTA | none | All pages with empty states | CRITICAL NOW | NO |
| `frontend/components/common/CrisisBanner.tsx` | Crisis alert banner — renders when crisisDetected in chat response | none | app/chat/page.tsx, ChatWindow | CRITICAL NOW | NO |
| `frontend/components/common/TrustBar.tsx` | Trust signal bar — verified badge, DPDP compliance, doctor count | none | Landing page, doctor profile | CRITICAL NOW | NO |
| `frontend/components/common/Stepper.tsx` | Multi-step progress indicator — used in onboarding, booking, doctor registration | none | OnboardingLayout, booking flow, doctor registration | CRITICAL NOW | NO |
| `frontend/components/common/PrivacyMessage.tsx` | Inline privacy reassurance message — "Your data is encrypted and private" | none | Chat, journal, assessment, onboarding | CRITICAL NOW | NO |
| `frontend/components/common/SkeletonCard.tsx` | Generic skeleton loading card | none | All pages with loading states | CRITICAL NOW | NO |
| `frontend/components/common/PushNotificationPrompt.tsx` | First-visit push notification opt-in prompt | hooks/usePushNotification | app/dashboard/page.tsx | IMPORTANT NEXT | YES |
| `frontend/components/common/ConfirmDialog.tsx` | Reusable confirmation dialog — used for destructive actions | none | Settings, admin actions, booking cancel | IMPORTANT NEXT | NO |
| `frontend/components/common/ErrorBoundary.tsx` | React error boundary wrapper | none | layout.tsx, section wrappers | IMPORTANT NEXT | NO |
| `frontend/components/common/LoadingSpinner.tsx` | Reusable loading spinner | none | All async operations | CRITICAL NOW | NO |
| `frontend/components/common/Badge.tsx` | Status badge — verified, pending, suspended, etc. | none | Doctor cards, admin tables | IMPORTANT NEXT | NO |
| `frontend/components/common/Avatar.tsx` | User/doctor avatar with fallback initials | none | Navbar, doctor cards, chat bubbles | IMPORTANT NEXT | NO |

---

---

## CHUNK 5 — Frontend: Page and Component Files by Domain

---

### 5.1 Auth Pages

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/login/page.tsx` | User login — split-panel, email/password, Google OAuth, 2FA same-page transition, inline errors | hooks/useAuth, lib/validators, AuthLayout | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/signup/page.tsx` | User registration — email, password, phone, OTP verification | hooks/useAuth, lib/validators, AuthLayout | — | CRITICAL NOW | NO |
| `frontend/app/forgot-password/page.tsx` | OTP-based password reset — step-by-step inline flow | hooks/useAuth, lib/validators, AuthLayout | — | CRITICAL NOW | YES |
| `frontend/app/doctor-login/page.tsx` | Doctor login — separate token, 2FA enforcement | hooks/useAuth, lib/validators, AuthLayout | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/doctors/register/page.tsx` | Doctor multi-step registration — progress restoration on reload | hooks/useAuth, components/common/Stepper, AuthLayout | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/auth/AuthGuard.tsx` | (Already listed in 4.6) | — | — | CRITICAL NOW | YES |
| `frontend/components/settings/TwoFactorSetup.tsx` | TOTP setup — QR code, 6-digit verify, backup codes | lib/api.ts | app/settings/page.tsx, login flow | CRITICAL NOW | YES |

Notes:
- `app/signup/page.tsx` does not exist as a standalone file — registration may be embedded in login. Needs to be a separate route.

---

### 5.2 Onboarding Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/onboarding/page.tsx` | Multi-step onboarding wizard — Phase A + Phase B | hooks/useAuth, lib/storage, OnboardingLayout, onboarding components | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/onboarding/OnboardingStep.tsx` | Step shell — title, description, back/next buttons | components/common/Stepper | app/onboarding/page.tsx | CRITICAL NOW | NO |
| `frontend/components/onboarding/GoalSelector.tsx` | Multi-select therapy goals | none | app/onboarding/page.tsx | CRITICAL NOW | NO |
| `frontend/components/onboarding/ConcernPicker.tsx` | Concern tag selector | none | app/onboarding/page.tsx | CRITICAL NOW | NO |
| `frontend/components/onboarding/ConsentGate.tsx` | Consent checkboxes — data processing, marketing, sharing | lib/api.ts | app/onboarding/page.tsx, app/login/page.tsx | CRITICAL NOW | NO |
| `frontend/components/onboarding/CompletionScreen.tsx` | Onboarding completion — welcome message, first action CTA | none | app/onboarding/page.tsx | CRITICAL NOW | NO |

---

### 5.3 Dashboard Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/dashboard/page.tsx` | Main user dashboard — consolidated API call, all widgets | hooks/useAuth, UserAppLayout, all dashboard components | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/dashboard/WellnessScoreCard.tsx` | Wellness score display with trend indicator | none | app/dashboard/page.tsx | CRITICAL NOW | NO |
| `frontend/components/dashboard/MoodLogCard.tsx` | Quick mood log — emoji selector, one-tap submit | hooks/useMood | app/dashboard/page.tsx | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/dashboard/AIInsights.tsx` | AI-generated insight cards | none | app/dashboard/page.tsx | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/dashboard/InsightCard.tsx` | Individual insight card | none | AIInsights | CRITICAL NOW | YES |
| `frontend/components/dashboard/QuickActions.tsx` | Horizontal scroll quick actions — Chat, Book, Journal, Assessment | none | app/dashboard/page.tsx | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/dashboard/TrendPreview.tsx` | Mini mood trend chart preview | components/charts/MoodTrendChart | app/dashboard/page.tsx | IMPORTANT NEXT | NO |
| `frontend/components/dashboard/SessionReminderCard.tsx` | Upcoming session countdown and join button | hooks/useSessionCountdown | app/dashboard/page.tsx | CRITICAL NOW | NO |
| `frontend/components/dashboard/ActionCenter.tsx` | Pending actions — incomplete assessment, unread messages, care recommendations | none | app/dashboard/page.tsx | IMPORTANT NEXT | NO |
| `frontend/components/MoodReminder.tsx` | Daily mood reminder prompt | hooks/useMood | app/dashboard/page.tsx | IMPORTANT NEXT | YES |

---

### 5.4 AI Chat Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/chat/page.tsx` | Main AI chat interface | hooks/useChat, UserAppLayout, chat components | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/vent/page.tsx` | Anonymous free-form vent mode — same ChatWindow with anonymous flag | hooks/useChat, UserAppLayout | — | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/components/chat/ChatWindow.tsx` | SSE client, token append, session management | hooks/useChat, ChatBubble, ChatInput | app/chat/page.tsx | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/chat/ChatBubble.tsx` | Individual message bubble — memoized with React.memo | none | ChatWindow | CRITICAL NOW | YES |
| `frontend/components/chat/ChatInput.tsx` | Message input — send button, voice trigger, character limit | none | ChatWindow | CRITICAL NOW | YES |
| `frontend/components/chat/VoiceAssistant.tsx` | Voice input — code-split, load on activation only | none | ChatInput | IMPORTANT NEXT | YES |
| `frontend/components/chat/SessionSidebar.tsx` | Chat session list — previous sessions, new session button | hooks/useChat | app/chat/page.tsx | IMPORTANT NEXT | NO |
| `frontend/components/chat/SupportPanel.tsx` | Crisis support resources panel — hotlines, emergency contacts | none | app/chat/page.tsx (shown on crisis) | CRITICAL NOW | NO |

---

### 5.5 Assessment Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/assessment/page.tsx` | Assessment question flow — PHQ-9, GAD-7, custom | hooks/useAssessment, UserAppLayout, assessment components | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/assessment/results/page.tsx` | Assessment results — score, severity, recommendations | hooks/useAssessment, UserAppLayout | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/assessment/AssessmentQuestion.tsx` | Individual question card — Likert scale, radio buttons | none | app/assessment/page.tsx | CRITICAL NOW | NO |
| `frontend/components/assessment/AssessmentProgress.tsx` | Progress bar for assessment flow | none | app/assessment/page.tsx | CRITICAL NOW | NO |
| `frontend/components/assessment/ResultSummaryCard.tsx` | Score summary with severity label and recommendations | none | app/assessment/results/page.tsx | CRITICAL NOW | NO |
| `frontend/components/assessment/AssessmentTypeSelector.tsx` | PHQ-9 / GAD-7 / custom selector (empty state) | none | app/assessment/page.tsx | CRITICAL NOW | NO |

---

### 5.6 Doctor Listing and Profile Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/doctors/page.tsx` | Doctor listing — filter panel, debounce, AI-recommended section | hooks/useDoctorSearch, UserAppLayout, doctor components | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/doctors/[id]/page.tsx` | Doctor profile — trust-first hierarchy, credentials, sticky Book Now | lib/api.ts, UserAppLayout, doctor components | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/search/page.tsx` | Search page — doctors, resources, forum posts | hooks/useDoctorSearch, UserAppLayout | — | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/components/doctor/DoctorCard.tsx` | Doctor listing card — photo, name, specialization, rating, availability, verified badge | components/common/Badge, components/common/Avatar | app/doctors/page.tsx | CRITICAL NOW | NO |
| `frontend/components/doctor/DoctorFilterPanel.tsx` | Filter sidebar — specialization, language, fee range, availability, gender | none | app/doctors/page.tsx | CRITICAL NOW | NO |
| `frontend/components/doctor/CredentialCard.tsx` | Doctor credential display — degree, license, experience | none | app/doctors/[id]/page.tsx | CRITICAL NOW | NO |
| `frontend/components/doctor/ReviewCard.tsx` | Patient review card — rating, comment, date | none | app/doctors/[id]/page.tsx | IMPORTANT NEXT | NO |
| `frontend/components/doctor/AvailabilityCalendar.tsx` | Slot availability calendar — available/booked/unavailable states | lib/api.ts | app/doctors/[id]/book/page.tsx | CRITICAL NOW | NO |
| `frontend/components/doctor/PhotoUpload.tsx` | Doctor profile photo upload | lib/api.ts | app/doctors/register/page.tsx | CRITICAL NOW | YES |

---

### 5.7 Booking Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/doctors/[id]/book/page.tsx` | Booking flow — 5-step Stepper (slot, intake, consent, payment, confirmation) | hooks/useBooking, UserAppLayout, booking components | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/bookings/page.tsx` | User booking list — upcoming, past, cancelled | lib/api.ts, UserAppLayout | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/bookings/[id]/summary/page.tsx` | Booking summary — session details, doctor info, payment receipt | lib/api.ts, UserAppLayout | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/bookings/[id]/intake/page.tsx` | Pre-session intake form | lib/api.ts, UserAppLayout | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/bookings/[id]/messages/page.tsx` | Direct messages for a booking | lib/api.ts, UserAppLayout | — | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/app/bookings/[id]/invoice/page.tsx` | Booking invoice / payment receipt | lib/api.ts, UserAppLayout | — | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/app/session/[roomId]/page.tsx` | Live video session — Daily.co embed | lib/api.ts, DoctorAppLayout | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/bookings/BookingSummaryPanel.tsx` | Persistent booking summary sidebar during booking flow | none | app/doctors/[id]/book/page.tsx | CRITICAL NOW | NO |
| `frontend/components/bookings/SlotPicker.tsx` | Date + time slot selection | components/doctor/AvailabilityCalendar | app/doctors/[id]/book/page.tsx | CRITICAL NOW | NO |
| `frontend/components/bookings/PaymentStep.tsx` | Razorpay payment integration step — fee breakdown, coupon input, pay button | lib/api.ts | app/doctors/[id]/book/page.tsx | CRITICAL NOW | NO |
| `frontend/components/bookings/BookingConfirmation.tsx` | Post-payment confirmation — session details, add to calendar, join link | none | app/doctors/[id]/book/page.tsx | CRITICAL NOW | NO |
| `frontend/components/bookings/BookingCard.tsx` | Booking list card — status, doctor, date, actions | components/common/Badge | app/bookings/page.tsx | CRITICAL NOW | NO |

---

### 5.8 Reports and Progress Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/progress/page.tsx` | Progress page — mood trend chart, assessment history, streak | lib/api.ts, UserAppLayout, chart components | — | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/app/report/page.tsx` | Full report page — emotional journey timeline, Download Report button | lib/api.ts, UserAppLayout, chart components | — | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/components/charts/MoodTrendChart.tsx` | Recharts/Chart.js mood trend line chart | none | app/progress/page.tsx, app/report/page.tsx, dashboard TrendPreview | IMPORTANT NEXT | YES |
| `frontend/components/charts/AssessmentHistoryChart.tsx` | Assessment score history bar/line chart | none | app/progress/page.tsx, app/report/page.tsx | IMPORTANT NEXT | NO |
| `frontend/components/charts/WellnessRadarChart.tsx` | Radar chart for multi-dimension wellness score | none | app/report/page.tsx | BETA | NO |

---

### 5.9 Journal Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/journal/page.tsx` | Journal list + editor — entry list, create/edit/delete | hooks/useJournal, UserAppLayout, journal components | — | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/components/journal/JournalEditor.tsx` | Rich text / markdown editor — auto-save draft, tag input | hooks/useJournal, lib/storage | app/journal/page.tsx | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/components/journal/JournalEntryCard.tsx` | Entry list card — title, mood, tags, word count (no content) | none | app/journal/page.tsx | IMPORTANT NEXT | NO |

---

### 5.10 Settings and Privacy Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/settings/page.tsx` | Settings — tabbed layout: Profile, Security, Privacy Center, Notifications | hooks/useAuth, UserAppLayout, settings components | — | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/components/settings/TwoFactorSetup.tsx` | (Already listed in 5.1) | — | — | CRITICAL NOW | YES |
| `frontend/components/settings/PrivacyCenter.tsx` | Privacy Center — consent toggles, Download My Data, Delete Account flow | lib/api.ts | app/settings/page.tsx | BETA | NO |
| `frontend/components/settings/NotificationPreferences.tsx` | Notification channel preferences — email, push, WhatsApp | lib/api.ts | app/settings/page.tsx | IMPORTANT NEXT | NO |
| `frontend/components/settings/ProfileEditor.tsx` | Profile edit form — name, photo, language, timezone | lib/api.ts | app/settings/page.tsx | IMPORTANT NEXT | NO |

---

### 5.11 Notifications Page

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/notifications/page.tsx` | Notification list — all notifications, mark read, filter by type | hooks/useNotifications, UserAppLayout | — | IMPORTANT NEXT | YES (PARTIAL) |

---

### 5.12 Community/Forum Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/forum/page.tsx` | Community forum — post list, SafetyBanner, FAB composer, optimistic UI | lib/api.ts, UserAppLayout, forum components | — | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/components/common/SafetyBanner.tsx` | Forum safety disclaimer banner | none | app/forum/page.tsx | IMPORTANT NEXT | NO |
| `frontend/components/forum/ForumPostCard.tsx` | Forum post card — content, tags, reactions, moderation badge | components/common/Badge | app/forum/page.tsx | IMPORTANT NEXT | NO |
| `frontend/components/forum/PostComposer.tsx` | New post composer — FAB trigger, content input, tag selector | lib/api.ts | app/forum/page.tsx | IMPORTANT NEXT | NO |

---

### 5.13 Doctor Dashboard Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/doctor-dashboard/page.tsx` | Doctor dashboard — session timeline, earnings panel, verification status | lib/api.ts, DoctorAppLayout, doctor dashboard components | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/components/doctor/SessionTimeline.tsx` | Upcoming and past sessions timeline | none | app/doctor-dashboard/page.tsx | CRITICAL NOW | NO |
| `frontend/components/doctor/EarningsPanel.tsx` | Earnings summary — total, pending payout, this month | none | app/doctor-dashboard/page.tsx | BETA | NO |
| `frontend/components/doctor/VerificationStatusCard.tsx` | Verification layer status — Layer 1/2/3 progress indicator | none | app/doctor-dashboard/page.tsx | CRITICAL NOW | NO |
| `frontend/app/doctor-profile/page.tsx` | Doctor's own profile edit page | lib/api.ts, DoctorAppLayout | — | CRITICAL NOW | YES (PARTIAL) |

---

### 5.14 Admin Console Pages and Components

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/admin/page.tsx` | Admin console root — overview stats, section navigation | hooks/useAdmin, AdminLayout, AdminAuthGuard | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/admin/verification/page.tsx` | Doctor verification queue — Layer 1/2/3 actions, document review | hooks/useAdmin, AdminLayout | — | CRITICAL NOW | NO |
| `frontend/app/admin/users/page.tsx` | User management — search, suspend, verify, admin notes | hooks/useAdmin, AdminLayout | — | CRITICAL NOW | NO |
| `frontend/app/admin/bookings/page.tsx` | Booking operations — list, refund, cancel | hooks/useAdmin, AdminLayout | — | IMPORTANT NEXT | NO |
| `frontend/app/admin/moderation/page.tsx` | Forum moderation queue — review, approve, reject, escalate | hooks/useAdmin, AdminLayout | — | IMPORTANT NEXT | NO |
| `frontend/app/admin/finance/page.tsx` | Finance section — revenue, payouts, coupons, reconciliation | hooks/useAdmin, AdminLayout | — | BETA | NO |
| `frontend/app/admin/system/page.tsx` | System health — Redis, DB, worker status, feature flags | hooks/useAdmin, AdminLayout | — | IMPORTANT NEXT | NO |
| `frontend/app/admin/audit/page.tsx` | Audit log viewer — filterable, paginated | hooks/useAdmin, AdminLayout | — | IMPORTANT NEXT | NO |
| `frontend/components/layout/AdminSidebar.tsx` | Admin navigation sidebar — 10 sections, role-gated visibility | hooks/useAdmin, components/auth/RoleGuard | AdminLayout | CRITICAL NOW | NO |
| `frontend/components/admin/StatsGrid.tsx` | Admin overview stats grid — 16 metrics | none | app/admin/page.tsx | CRITICAL NOW | NO |
| `frontend/components/admin/VerificationQueue.tsx` | Verification queue table — doctor list, layer status, action buttons | lib/api.ts | app/admin/verification/page.tsx | CRITICAL NOW | NO |
| `frontend/components/admin/UserTable.tsx` | User management table — search, filter, action menu | lib/api.ts | app/admin/users/page.tsx | CRITICAL NOW | NO |
| `frontend/components/admin/AuditLogTable.tsx` | Audit log table — filterable by action, severity, date | lib/api.ts | app/admin/audit/page.tsx | IMPORTANT NEXT | NO |
| `frontend/components/admin/AdminNotificationTray.tsx` | SSE-based real-time admin alerts — new doctor application, crisis event | lib/api.ts | AdminLayout | IMPORTANT NEXT | NO |

---

### 5.15 Recovery and Care Path Pages

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/programs/page.tsx` | Recovery program listing | lib/api.ts, UserAppLayout | — | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/app/programs/[id]/page.tsx` | Individual program detail and enrollment | lib/api.ts, UserAppLayout | — | IMPORTANT NEXT | YES (PARTIAL) |
| `frontend/app/care-path/page.tsx` | Care path recommendations | lib/api.ts, UserAppLayout | — | IMPORTANT NEXT | YES (PARTIAL) |

---

### 5.16 Pricing and Upgrade Pages

| Path | Purpose | Depends On | Required By | MVP | Exists |
|---|---|---|---|---|---|
| `frontend/app/pricing/page.tsx` | Subscription plan comparison | lib/api.ts | — | CRITICAL NOW | YES (PARTIAL) |
| `frontend/app/upgrade/page.tsx` | Upgrade flow — plan selection, payment | lib/api.ts, UserAppLayout | — | CRITICAL NOW | YES (PARTIAL) |

---

### 5.17 Stub Pages (Future / Low Priority)

These pages exist as stubs and should not be prioritized for MVP.

| Path | Purpose | MVP | Exists |
|---|---|---|---|
| `frontend/app/groups/page.tsx` | Peer support groups | FUTURE | YES (stub) |
| `frontend/app/meditation/page.tsx` | Meditation module | FUTURE | YES (stub) |
| `frontend/app/student/page.tsx` | Student-specific landing | FUTURE | YES (stub) |
| `frontend/app/therapist/page.tsx` | Therapist landing | FUTURE | YES (stub) |
| `frontend/app/for-doctors/page.tsx` | Doctor acquisition landing | FUTURE | YES (stub) |
| `frontend/app/for-institutions/page.tsx` | Institutional landing | FUTURE | YES (stub) |
| `frontend/app/resources/page.tsx` | Mental health resources library | FUTURE | YES (stub) |
| `frontend/app/developer/page.tsx` | Developer console | FUTURE | YES (stub) |

---

---

## CHUNK 6 — Shared Reusable Architecture

Files and modules that are imported across multiple domains and must be stable before domain work begins.

---

### 6.1 Auth Helpers

| File | Reused By | Notes |
|---|---|---|
| `frontend/lib/auth.ts` | AuthContext, useAuth, AuthGuard, all protected pages | Token storage, decode, role check |
| `frontend/context/AuthContext.tsx` | All pages, all hooks | Global session state — must be created |
| `frontend/hooks/useAuth.ts` | All protected pages, AuthGuard, DoctorAuthGuard, AdminAuthGuard | Must be created |
| `backend/middleware/authMiddleware.js` | All protected routes | protect(), requireVerifiedDoctor(), requireAdminRole() |
| `backend/config/redis.js` | authController, doctorAuthController, waf.js, chatController | Must be created first |

---

### 6.2 API Client

| File | Reused By | Notes |
|---|---|---|
| `frontend/lib/api.ts` | All hooks, all pages with data fetching | Silent 401 refresh interceptor must be implemented |
| `frontend/lib/constants.ts` | All pages, all hooks | API base URL, route paths, plan limits |

---

### 6.3 Error Handling

| File | Reused By | Notes |
|---|---|---|
| `backend/middleware/errorHandler.js` | server.js (last middleware) | Global Express error handler |
| `frontend/app/error.tsx` | All pages (Next.js error boundary) | Global error boundary |
| `frontend/components/common/ErrorBoundary.tsx` | Section wrappers | React error boundary for component trees |
| `backend/utils/logger.js` | All controllers, middleware | Structured logging, no PHI |

---

### 6.4 Guards

| File | Reused By | Notes |
|---|---|---|
| `frontend/components/auth/AuthGuard.tsx` | All user-protected pages | Exists — verify redirect logic |
| `frontend/components/auth/DoctorAuthGuard.tsx` | Doctor dashboard, session pages | Must be created |
| `frontend/components/auth/AdminAuthGuard.tsx` | All admin pages | Must be created |
| `frontend/components/auth/RoleGuard.tsx` | Admin section components | Must be created |
| `backend/middleware/authMiddleware.js` | All protected routes | requireAdminRole() must be added |

---

### 6.5 Validators

| File | Reused By | Notes |
|---|---|---|
| `frontend/lib/validators.ts` | All auth forms, booking forms, settings forms | Must be created — currently inline |
| `backend/middleware/sanitize.js` | All routes (global) | Exists — verify XSS and null byte handling |

---

### 6.6 Constants and Types

| File | Reused By | Notes |
|---|---|---|
| `frontend/lib/constants.ts` | All pages, all hooks | Exists |
| `backend/config/constants.js` | All controllers, middleware | Must be created — magic numbers scattered |
| `frontend/types/index.ts` | All TypeScript files | Must be created — shared TypeScript interfaces |
| `frontend/types/api.ts` | All hooks, lib/api.ts | API response type definitions |
| `frontend/types/models.ts` | All components, hooks | User, Doctor, Booking, Assessment, etc. type definitions |

Notes:
- `frontend/types/` directory does not exist. TypeScript types are currently inline or missing. Creating shared type files will reduce type errors across the codebase.

---

### 6.7 Storage Utils

| File | Reused By | Notes |
|---|---|---|
| `frontend/lib/storage.ts` | Onboarding step persistence, journal draft auto-save, assessment progress | Exists |
| `backend/utils/encrypt.js` | journalController, paymentController, doctorController | Exists — verify AES-256-GCM correctness |

---

### 6.8 UI Primitives (components/ui/)

These are shadcn/ui or custom primitive components used across all feature components.

| Path | Purpose | MVP | Exists |
|---|---|---|---|
| `frontend/components/ui/button.tsx` | Button primitive — variants, sizes, loading state | CRITICAL NOW | YES (likely) |
| `frontend/components/ui/input.tsx` | Input primitive — error state, label, helper text | CRITICAL NOW | YES (likely) |
| `frontend/components/ui/card.tsx` | Card container primitive | CRITICAL NOW | YES (likely) |
| `frontend/components/ui/dialog.tsx` | Modal/dialog primitive | IMPORTANT NEXT | YES (likely) |
| `frontend/components/ui/select.tsx` | Select/dropdown primitive | IMPORTANT NEXT | YES (likely) |
| `frontend/components/ui/tabs.tsx` | Tabs primitive | IMPORTANT NEXT | YES (likely) |
| `frontend/components/ui/badge.tsx` | Badge primitive | IMPORTANT NEXT | YES (likely) |
| `frontend/components/ui/skeleton.tsx` | Skeleton loading primitive | CRITICAL NOW | YES (likely) |
| `frontend/components/ui/toast.tsx` | Toast notification primitive | CRITICAL NOW | YES (likely) |
| `frontend/components/ui/avatar.tsx` | Avatar primitive | IMPORTANT NEXT | YES (likely) |

Note: The `components/ui/` directory exists (shadcn/ui setup confirmed by `components.json`). Verify which primitives are already installed before creating new ones.

---

---

## CHUNK 7 — Test File Planning

All test files mapped by type, domain, and priority.

---

### 7.1 Backend Unit Tests

Location: `backend/tests/unit/` (directory does not exist — must be created)

| File | Tests | Depends On | MVP | Exists |
|---|---|---|---|---|
| `backend/tests/unit/scoringLogic.test.js` | PHQ-9 and GAD-7 scoring correctness for all severity bands | utils/scoringLogic.js | CRITICAL NOW | NO |
| `backend/tests/unit/crisisKeywords.test.js` | Crisis keyword detection — true positives, false negatives, edge cases | utils/crisisKeywords.js | CRITICAL NOW | NO |
| `backend/tests/unit/encrypt.test.js` | AES-256-GCM encrypt/decrypt round-trip, key rotation, tamper detection | utils/encrypt.js | CRITICAL NOW | NO |
| `backend/tests/unit/waf.test.js` | Rate limit enforcement, IP block, suspicious pattern detection | middleware/waf.js | IMPORTANT NEXT | NO |
| `backend/tests/unit/sanitize.test.js` | XSS stripping, null byte rejection, whitespace trimming | middleware/sanitize.js | IMPORTANT NEXT | NO |
| `backend/tests/unit/piiMask.test.js` | maskEmail, maskPhone, maskBankAccount correctness | utils/piiMask.js | IMPORTANT NEXT | NO |
| `backend/tests/unit/validators.test.js` | Server-side validation helpers — email, phone, OTP format | (inline validators) | IMPORTANT NEXT | NO |

---

### 7.2 Backend Integration Tests

Location: `backend/tests/` (existing phase files + new files)

| File | Tests | MVP | Exists |
|---|---|---|---|
| `backend/tests/phase1_requirements.test.js` | Core requirements validation | CRITICAL NOW | YES |
| `backend/tests/phase2_functional.test.js` | Functional flows — auth, booking, chat, assessment | CRITICAL NOW | YES (PARTIAL) |
| `backend/tests/phase4_api.test.js` | API contract tests — all endpoints, status codes, response shapes | CRITICAL NOW | YES (PARTIAL) |
| `backend/tests/phase5_database.test.js` | DB operations — indexes, constraints, health endpoint degraded state | CRITICAL NOW | YES (PARTIAL) |
| `backend/tests/phase6_security.test.js` | Security — token expiry, refresh invalidation, admin 2FA, doctor lockout, sensitive field exposure | CRITICAL NOW | YES (PARTIAL) |
| `backend/tests/phase7_booking_integration.test.js` | Booking — slot availability, double-booking prevention, cross-user isolation, payment verification | CRITICAL NOW | NO |
| `backend/tests/phase8_consent_integration.test.js` | Consent — creation, immutability, cross-user isolation, retrieval | CRITICAL NOW | NO |
| `backend/tests/phase9_smoke.test.js` | Production smoke — 10 critical path checks (health, auth, chat, booking, payment) | CRITICAL NOW | NO |
| `backend/tests/phase10_payment_notification.test.js` | Payment — HMAC verification, idempotency, coupon validation, bank encryption | CRITICAL NOW | YES (PARTIAL) |
| `backend/tests/phase11_compliance.test.js` | DPDP compliance — consent log immutability, data deletion, PHI not in logs | CRITICAL NOW | YES (PARTIAL) |
| `backend/tests/phase12_production_readiness.test.js` | Production readiness — worker heartbeat, Redis connectivity, backup verification | IMPORTANT NEXT | YES (PARTIAL) |

Gaps in existing phase tests (extensions needed):
- `phase2_functional.test.js` — add doctor verification workflow tests
- `phase4_api.test.js` — add payment, chat SSE, and admin endpoint tests
- `phase5_database.test.js` — add health endpoint degraded state test
- `phase6_security.test.js` — add file upload abuse tests, sensitive field exposure for journal content

---

### 7.3 Frontend E2E Tests (Playwright)

Location: `frontend/tests/e2e/`

| File | Tests | MVP | Exists |
|---|---|---|---|
| `frontend/tests/e2e/01-landing.spec.ts` | Landing page — hero renders, CTAs work, trust signals visible | CRITICAL NOW | YES |
| `frontend/tests/e2e/02-auth.spec.ts` | Auth — login, logout, 2FA flow, forgot password, doctor login | CRITICAL NOW | YES |
| `frontend/tests/e2e/03-assessment.spec.ts` | Assessment — complete PHQ-9, see results, see recommendation | CRITICAL NOW | YES |
| `frontend/tests/e2e/04-doctors.spec.ts` | Doctor listing — filter, search, view profile | CRITICAL NOW | YES |
| `frontend/tests/e2e/05-dashboard.spec.ts` | Dashboard — loads, mood log quick-action, upcoming session | CRITICAL NOW | YES |
| `frontend/tests/e2e/06-chat.spec.ts` | Chat — send message, receive streamed response, crisis banner | CRITICAL NOW | YES |
| `frontend/tests/e2e/07-security.spec.ts` | Security — unauthenticated redirect, role-gated pages, XSS attempt | CRITICAL NOW | YES |
| `frontend/tests/e2e/08-ui-states.spec.ts` | UI states — skeleton loading, empty states, error states | IMPORTANT NEXT | YES |
| `frontend/tests/e2e/09-booking-flow.spec.ts` | Booking — full 5-step flow, slot selection, payment (test mode), confirmation | CRITICAL NOW | NO |
| `frontend/tests/e2e/10-doctor-verification.spec.ts` | Doctor verification — admin approves Layer 1/2/3, doctor receives email | IMPORTANT NEXT | NO |
| `frontend/tests/e2e/11-admin-console.spec.ts` | Admin console — login as admin, view stats, verify doctor, manage user | IMPORTANT NEXT | NO |
| `frontend/tests/e2e/12-reports.spec.ts` | Reports — view progress page, download report, mood trend chart renders | IMPORTANT NEXT | NO |
| `frontend/tests/e2e/helpers.ts` | Shared E2E helpers — login helper, seed data, cleanup | CRITICAL NOW | YES |

---

### 7.4 Load Tests (k6)

Location: `backend/tests/load/`

| File | Tests | MVP | Exists |
|---|---|---|---|
| `backend/tests/load/k6-smoke.js` | Smoke test — 1 VU, all critical paths, <5s response | CRITICAL NOW | YES |
| `backend/tests/load/k6-load.js` | Load test — 50 VUs, auth + chat + booking + report generation scenarios | CRITICAL NOW | YES (PARTIAL) |
| `backend/tests/load/k6-stress.js` | Stress test — ramp to 200 VUs, find breaking point | IMPORTANT NEXT | YES |
| `backend/tests/load/k6-booking-spike.js` | Booking spike — 100 concurrent booking attempts, double-booking prevention | IMPORTANT NEXT | YES |

Gaps in existing load tests:
- `k6-load.js` — add chat SSE scenario (50 VUs sending messages, measuring stream latency)
- `k6-load.js` — add report generation scenario (20 VUs triggering PDF generation)

---

### 7.5 Frontend Unit Tests

Location: `frontend/tests/unit/` (does not exist — must be created)

| File | Tests | MVP | Exists |
|---|---|---|---|
| `frontend/tests/unit/validators.test.ts` | Form validation helpers — email, phone, password strength | IMPORTANT NEXT | NO |
| `frontend/tests/unit/utils.test.ts` | Utility functions — cn(), date formatting, debounce | IMPORTANT NEXT | NO |
| `frontend/tests/unit/scoringLogic.test.ts` | Frontend scoring display logic (severity label mapping) | IMPORTANT NEXT | NO |
| `frontend/tests/unit/hooks/useAuth.test.ts` | useAuth hook — token refresh, session expiry, logout | IMPORTANT NEXT | NO |
| `frontend/tests/unit/hooks/useChat.test.ts` | useChat hook — SSE connection, message queue, crisis detection response | IMPORTANT NEXT | NO |

---

---

## CHUNK 8 — Build Sequencing

The order in which files should be created or completed. Grouped into waves. Each wave must be substantially complete before the next wave begins.

---

### Wave 1 — Absolute Prerequisites (Nothing Else Can Start Without These)

These are the files that unblock everything else. Create or fix these first.

```
1.  backend/config/redis.js                    — unblocks 8+ backend tasks
2.  backend/config/constants.js                — centralizes magic numbers
3.  backend/utils/piiMask.js                   — required before any admin endpoint
4.  backend/models/DoctorVerificationEvent.js  — required for doctor verification workflow
5.  backend/models/UserAdminNote.js            — required for admin user management
6.  frontend/types/index.ts                    — shared TypeScript interfaces
7.  frontend/types/api.ts                      — API response types
8.  frontend/types/models.ts                   — model type definitions
9.  frontend/context/AuthContext.tsx           — global auth state
10. frontend/hooks/useAuth.ts                  — auth hook used by all protected pages
11. frontend/lib/validators.ts                 — form validation used by all auth forms
```

---

### Wave 2 — Auth Hardening (Sprint 1 + Sprint 2)

With Redis available, complete all auth security fixes.

```
Backend:
12. authController.js — Redis OTP, Redis refresh token hash, devOTP gate, tokenVersion
13. doctorAuthController.js — lockout logic, mandatory 2FA enforcement
14. authMiddleware.js — requireVerifiedDoctor(), requireAdminRole(), autoAuditLog()
15. User.js — add tokenVersion, twoFactorEnabled, deletedAt, onboardingCompleted, role enum
16. Doctor.js — add verificationHistory[], loginAttempts, lockoutUntil, twoFactorEnabled
17. AuditLog.js — add adminId, severity, affectedResourceType
18. paymentController.js — HMAC webhook verification, idempotency, bank encryption
19. Booking.js — add paymentVerifiedAt, couponId, discountAmount, finalAmount

Frontend:
20. components/layout/AuthLayout.tsx           — auth page shell
21. app/login/page.tsx                         — redesign with split-panel, 2FA transition
22. app/signup/page.tsx                        — create standalone registration page
23. app/forgot-password/page.tsx               — verify step-by-step flow
24. app/doctor-login/page.tsx                  — verify 2FA enforcement
25. components/auth/DoctorAuthGuard.tsx        — create
26. components/auth/AdminAuthGuard.tsx         — create
```

---

### Wave 3 — Doctor Trust Pipeline (Sprint 3)

With auth hardened, build the doctor verification workflow.

```
Backend:
27. adminController.js — Layer 1/2/3 approve/reject/needs-correction, signed URLs
28. adminRoutes.js — verify all admin routes use requireAdminRole
29. doctorController.js — Redis listing cache, signed URL generation

Frontend:
30. components/layout/AdminLayout.tsx          — admin shell
31. components/layout/AdminSidebar.tsx         — role-gated navigation
32. components/auth/RoleGuard.tsx              — role-conditional rendering
33. hooks/useAdmin.ts                          — admin data fetching
34. app/admin/page.tsx                         — overview stats
35. app/admin/verification/page.tsx            — verification queue
36. components/admin/StatsGrid.tsx             — 16 metrics grid
37. components/admin/VerificationQueue.tsx     — verification table + actions
```

---

### Wave 4 — Core User Journey (Sprint 5 + Sprint 6)

With auth and admin foundation in place, build the primary user-facing flows.

```
Frontend Foundation:
38. globals.css — add design system tokens (spacing, typography, shadows, border-radius)
39. components/common/EmptyState.tsx           — reusable empty state
40. components/common/CrisisBanner.tsx         — crisis alert
41. components/common/TrustBar.tsx             — trust signals
42. components/common/Stepper.tsx              — multi-step progress
43. components/common/PrivacyMessage.tsx       — privacy reassurance
44. components/common/SkeletonCard.tsx         — skeleton loading
45. components/common/LoadingSpinner.tsx       — loading spinner
46. components/layout/UserAppLayout.tsx        — main user layout
47. components/layout/Navbar.tsx               — update for all states
48. components/layout/BottomNav.tsx            — update touch targets

Onboarding:
49. components/onboarding/OnboardingStep.tsx
50. components/onboarding/GoalSelector.tsx
51. components/onboarding/ConcernPicker.tsx
52. components/onboarding/ConsentGate.tsx
53. components/onboarding/CompletionScreen.tsx
54. app/onboarding/page.tsx                    — complete multi-step wizard

Dashboard:
55. analyticsController.js                     — consolidated endpoint + Redis cache
56. hooks/useMood.ts
57. components/dashboard/WellnessScoreCard.tsx
58. components/dashboard/SessionReminderCard.tsx
59. components/dashboard/TrendPreview.tsx
60. components/dashboard/ActionCenter.tsx
61. app/dashboard/page.tsx                     — consolidated API call, skeleton states

AI Chat:
62. chatController.js                          — SSE streaming, Redis cache, subscription gate
63. hooks/useChat.ts
64. components/chat/ChatWindow.tsx             — SSE client
65. components/chat/SupportPanel.tsx           — crisis support resources
66. app/chat/page.tsx                          — SSE streaming, CrisisBanner

Doctor Listing and Profile:
67. components/doctor/DoctorCard.tsx
68. components/doctor/DoctorFilterPanel.tsx
69. components/doctor/CredentialCard.tsx
70. components/doctor/AvailabilityCalendar.tsx
71. hooks/useDoctorSearch.ts
72. app/doctors/page.tsx                       — filter panel, debounce
73. app/doctors/[id]/page.tsx                  — trust-first hierarchy
```

---

### Wave 5 — Booking Flow and Secondary Pages (Sprint 7)

```
Booking:
74. hooks/useBooking.ts
75. components/bookings/SlotPicker.tsx
76. components/bookings/BookingSummaryPanel.tsx
77. components/bookings/PaymentStep.tsx
78. components/bookings/BookingConfirmation.tsx
79. components/bookings/BookingCard.tsx
80. app/doctors/[id]/book/page.tsx             — 5-step Stepper
81. app/bookings/page.tsx
82. app/bookings/[id]/summary/page.tsx

Reports and Progress:
83. components/charts/AssessmentHistoryChart.tsx
84. app/progress/page.tsx
85. app/report/page.tsx

Settings:
86. components/settings/NotificationPreferences.tsx
87. components/settings/ProfileEditor.tsx
88. app/settings/page.tsx                      — tabbed layout

Forum:
89. components/common/SafetyBanner.tsx
90. components/forum/ForumPostCard.tsx
91. components/forum/PostComposer.tsx
92. app/forum/page.tsx

Doctor Dashboard:
93. components/doctor/SessionTimeline.tsx
94. components/doctor/VerificationStatusCard.tsx
95. components/layout/DoctorAppLayout.tsx
96. app/doctor-dashboard/page.tsx
```

---

### Wave 6 — Testing Gap Closure (Sprint 8)

```
97.  backend/tests/unit/ (all 7 unit test files)
98.  backend/tests/phase7_booking_integration.test.js
99.  backend/tests/phase8_consent_integration.test.js
100. backend/tests/phase9_smoke.test.js
101. frontend/tests/e2e/09-booking-flow.spec.ts
102. frontend/tests/e2e/10-doctor-verification.spec.ts
103. frontend/tests/e2e/11-admin-console.spec.ts
104. frontend/tests/e2e/12-reports.spec.ts
105. k6-load.js — add chat SSE and report generation scenarios
```

---

### Wave 7 — Deployment and Worker Separation (Sprint 9)

```
106. backend/worker.js                         — create worker entry point
107. backend/utils/cronJobs.js                 — move all crons here from server.js
108. Dockerfile.backend
109. Dockerfile.worker
110. Dockerfile.frontend
111. docker-compose.yml
112. .github/workflows/deploy.yml              — expand with all CI jobs
```

---

### Wave 8 — Beta Features (Post-MVP)

```
113. backend/models/Payout.js
114. components/settings/PrivacyCenter.tsx
115. components/doctor/EarningsPanel.tsx
116. app/admin/finance/page.tsx
117. components/charts/WellnessRadarChart.tsx
118. frontend/tests/unit/ (all unit test files)
119. BullMQ queue setup (email-queue, report-queue, ai-queue, booking-queue)
120. exportController.js — async PDF generation via BullMQ
```

---

---

## CHUNK 9 — MVP Filtering

A consolidated view of which files are required for MVP vs optional/future.

---

### MVP — Required Before Public Launch

These files must exist and be functional before any user touches production.

**Backend (Must Create or Fix)**
- `backend/config/redis.js` — create
- `backend/config/constants.js` — create
- `backend/utils/piiMask.js` — create
- `backend/models/DoctorVerificationEvent.js` — create
- `backend/models/UserAdminNote.js` — create
- `backend/middleware/authMiddleware.js` — add requireVerifiedDoctor(), requireAdminRole(), autoAuditLog()
- `backend/middleware/waf.js` — move rate limiting to Redis
- `backend/controllers/authController.js` — Redis OTP, Redis refresh token, devOTP gate, tokenVersion
- `backend/controllers/doctorAuthController.js` — lockout, mandatory 2FA
- `backend/controllers/paymentController.js` — HMAC webhook, idempotency, bank encryption
- `backend/controllers/adminController.js` — Layer 1/2/3 verification actions, PII masking
- `backend/controllers/analyticsController.js` — consolidated dashboard endpoint, Redis cache
- `backend/controllers/chatController.js` — SSE streaming, crisis detection order, Redis subscription gate
- `backend/models/User.js` — add missing fields
- `backend/models/Doctor.js` — add missing fields
- `backend/models/AuditLog.js` — add missing fields
- `backend/models/Booking.js` — add missing fields

**Frontend (Must Create)**
- `frontend/context/AuthContext.tsx`
- `frontend/hooks/useAuth.ts`
- `frontend/hooks/useChat.ts`
- `frontend/hooks/useAssessment.ts`
- `frontend/hooks/useMood.ts`
- `frontend/hooks/useBooking.ts`
- `frontend/hooks/useDoctorSearch.ts`
- `frontend/hooks/useAdmin.ts`
- `frontend/lib/validators.ts`
- `frontend/types/index.ts`, `api.ts`, `models.ts`
- `frontend/components/layout/AuthLayout.tsx`
- `frontend/components/layout/UserAppLayout.tsx`
- `frontend/components/layout/DoctorAppLayout.tsx`
- `frontend/components/layout/AdminLayout.tsx`
- `frontend/components/layout/AdminSidebar.tsx`
- `frontend/components/layout/OnboardingLayout.tsx`
- `frontend/components/layout/Sidebar.tsx`
- `frontend/components/auth/DoctorAuthGuard.tsx`
- `frontend/components/auth/AdminAuthGuard.tsx`
- `frontend/components/auth/RoleGuard.tsx`
- `frontend/components/common/EmptyState.tsx`
- `frontend/components/common/CrisisBanner.tsx`
- `frontend/components/common/TrustBar.tsx`
- `frontend/components/common/Stepper.tsx`
- `frontend/components/common/PrivacyMessage.tsx`
- `frontend/components/common/SkeletonCard.tsx`
- `frontend/components/common/LoadingSpinner.tsx`
- `frontend/components/onboarding/` (all 5 components)
- `frontend/components/dashboard/WellnessScoreCard.tsx`
- `frontend/components/dashboard/SessionReminderCard.tsx`
- `frontend/components/dashboard/ActionCenter.tsx`
- `frontend/components/chat/SessionSidebar.tsx`
- `frontend/components/chat/SupportPanel.tsx`
- `frontend/components/doctor/DoctorCard.tsx`
- `frontend/components/doctor/DoctorFilterPanel.tsx`
- `frontend/components/doctor/CredentialCard.tsx`
- `frontend/components/doctor/AvailabilityCalendar.tsx`
- `frontend/components/bookings/` (all 5 components)
- `frontend/components/admin/StatsGrid.tsx`
- `frontend/components/admin/VerificationQueue.tsx`
- `frontend/components/admin/UserTable.tsx`
- `frontend/components/assessment/` (all 4 components)
- `frontend/app/signup/page.tsx`
- `frontend/app/admin/verification/page.tsx`
- `frontend/app/admin/users/page.tsx`

**Tests (MVP Release Gates)**
- `backend/tests/unit/` (all 7 files)
- `backend/tests/phase7_booking_integration.test.js`
- `backend/tests/phase8_consent_integration.test.js`
- `backend/tests/phase9_smoke.test.js`
- `frontend/tests/e2e/09-booking-flow.spec.ts`

---

### Beta — Can Ship Behind Feature Flag

- `frontend/components/settings/PrivacyCenter.tsx`
- `frontend/components/doctor/EarningsPanel.tsx`
- `frontend/app/admin/finance/page.tsx`
- `frontend/app/admin/moderation/page.tsx`
- `backend/models/Payout.js`
- BullMQ queue files
- `frontend/tests/e2e/10-doctor-verification.spec.ts`
- `frontend/tests/e2e/11-admin-console.spec.ts`
- `frontend/tests/e2e/12-reports.spec.ts`
- `frontend/tests/unit/` (all files)

---

### Future — Post-Launch

- `frontend/app/groups/page.tsx` (peer support groups)
- `frontend/app/meditation/page.tsx`
- `frontend/app/student/page.tsx`
- `frontend/app/for-institutions/page.tsx`
- `frontend/components/charts/WellnessRadarChart.tsx`
- `backend/utils/seedDoctors.js`, `seedDemoDoctor.js`, `seedDeveloper.js` (dev only, not production)
- DigiLocker integration files
- ElasticSearch integration files
- Prometheus metrics endpoint

---

## CHUNK 10 — File Count Summary

A quick reference for engineering planning and sprint sizing.

| Category | Total Files | Exists | Needs Creation | Needs Fix/Extension |
|---|---|---|---|---|
| Backend Config | 3 | 1 | 2 | 0 |
| Backend Middleware | 7 | 7 | 0 | 3 |
| Backend Utils | 15 | 14 | 1 | 2 |
| Backend Models | 19 | 16 | 3 | 4 (field additions) |
| Backend Routes | 26 | 26 | 0 | 0 |
| Backend Controllers | 26 | 26 | 0 | 8 |
| Backend Entry Points | 2 | 1 | 1 | 1 |
| Frontend Contexts | 3 | 2 | 1 | 0 |
| Frontend Hooks | 11 | 2 | 9 | 0 |
| Frontend Lib/Services | 14 | 13 | 1 | 2 |
| Frontend Types | 3 | 0 | 3 | 0 |
| Frontend Layout Components | 8 | 3 | 5 | 2 |
| Frontend Auth Guards | 4 | 1 | 3 | 0 |
| Frontend Common Components | 12 | 1 | 11 | 0 |
| Frontend Domain Components | ~60 | ~20 | ~40 | ~10 |
| Frontend Pages | ~45 | ~40 | 1 | ~25 (redesign) |
| Backend Unit Tests | 7 | 0 | 7 | 0 |
| Backend Integration Tests | 12 | 8 | 3 | 4 (extensions) |
| Backend Load Tests | 4 | 4 | 0 | 2 (extensions) |
| Frontend E2E Tests | 13 | 9 | 4 | 0 |
| Frontend Unit Tests | 5 | 0 | 5 | 0 |
| Deployment Files | 5 | 2 | 3 | 1 |

**Total new files to create (MVP): ~100**
**Total files to fix/extend (MVP): ~60**
**Total files already complete: ~80**

---

## Optional Follow-Up Suggestions

These are ideas that emerged during planning but are outside the requested scope. Do not apply without explicit decision.

1. Consider a `frontend/types/` directory with shared TypeScript interfaces — reduces type errors significantly across the codebase.
2. Consider a `backend/services/` layer between controllers and models — would make unit testing controllers easier without mocking Mongoose directly.
3. Consider a `backend/validators/` directory for Joi/Zod schema validation — currently validation is inline in controllers.
4. Consider a `frontend/components/ui/` audit — verify which shadcn/ui primitives are installed vs which need to be added before building feature components.
5. Consider a `frontend/tests/unit/` directory setup with Vitest — currently only Playwright E2E tests exist for the frontend.
6. The `frontend/app/api/` directory (Next.js API routes) should be audited — if backend is separate, these may be proxies or should be removed to avoid confusion.

---

*Document version: 1.0 — April 2026*
*Derived from: MASTER-EXECUTION-ROADMAP.md, module-wise-implementation-plan.md, and current codebase structure.*
*Do not modify this document to add code. This is a planning artifact only.*
