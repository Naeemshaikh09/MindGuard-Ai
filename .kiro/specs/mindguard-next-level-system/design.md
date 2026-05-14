# Design Document: MindGuard Next-Level System

## Overview

MindGuard AI is India's mental health platform — currently 92% complete as a production-grade monolith (Next.js 15 + Node.js/Express 5 + MongoDB). This design covers the complete architectural evolution: splitting the monolith into a microservices-based system, adding a React Native mobile app, restructuring the codebase as a Turborepo monorepo, introducing a Java 21 Spring Boot payment service, and defining the team execution plan for a 5-person team to ship a beta in 16 weeks.

The existing system has 15-layer security, full auth (JWT/2FA/OAuth), AI chat (Gemini), doctor marketplace, booking/payment (Razorpay), admin portal, DPDP compliance, and BullMQ worker infrastructure — all of which must be preserved and migrated cleanly into the new architecture.

The design is organized into 16 sections covering every aspect of the system: architecture, monorepo structure, service definitions, API gateway, databases, event-driven patterns, API standards, auth/authz, mobile app, Java payment service, CI/CD, deployment, team responsibilities, 16-week roadmap, security, and shared packages.

---

## 1. System Architecture Overview

### 1.1 High-Level Architecture Diagram

```mermaid
graph TB
    subgraph Clients["Client Layer"]
        WEB["Web App\nNext.js 15\n(Vercel)"]
        MOB["Mobile App\nReact Native/Expo\n(Android/iOS)"]
        ADM["Admin Web\nNext.js\n(Vercel)"]
    end

    subgraph Gateway["API Gateway Layer"]
        GW["API Gateway Service\nNode.js + Express\nPort 8080"]
    end

    subgraph Services["Microservices Layer"]
        AUTH["Auth & Identity\nService\nNode.js\nPort 3001"]
        WELL["Wellness Service\nNode.js\nPort 3002"]
        AI["AI Service\nNode.js + Gemini\nPort 3003"]
        DOC["Doctor & Booking\nService\nNode.js\nPort 3004"]
        PAY["Payment & Billing\nService\nJava 21 Spring Boot\nPort 3005"]
        NOTIF["Notification\nService\nNode.js\nPort 3006"]
        MEDIA["Media/File\nService\nNode.js\nPort 3007"]
        ADMIN["Admin & Analytics\nService\nNode.js\nPort 3008"]
        WORKER["Worker/Scheduler\nService\nNode.js + BullMQ\nPort 3009"]
    end

    subgraph Data["Data Layer"]
        MDB_AUTH["MongoDB\nauth-db"]
        MDB_WELL["MongoDB\nwellness-db"]
        MDB_AI["MongoDB\nai-db"]
        MDB_DOC["MongoDB\ndoctor-db"]
        PG["PostgreSQL\npayment-db"]
        MDB_NOTIF["MongoDB\nnotification-db"]
        MDB_ADMIN["MongoDB\nadmin-db"]
        REDIS["Redis\nUpstash"]
        CDN["Cloudinary\nMedia CDN"]
    end

    subgraph Events["Event Bus"]
        BUS["Redis Pub/Sub\n(BullMQ Events)\n→ RabbitMQ later"]
    end

    subgraph External["External Services"]
        GEMINI["Google Gemini AI"]
        RAZORPAY["Razorpay\nPayment Gateway"]
        TWILIO["Twilio\nWhatsApp/SMS"]
        DAILY["Daily.co\nVideo Sessions"]
        SENTRY["Sentry\nError Tracking"]
    end

    WEB --> GW
    MOB --> GW
    ADM --> GW

    GW --> AUTH
    GW --> WELL
    GW --> AI
    GW --> DOC
    GW --> PAY
    GW --> NOTIF
    GW --> MEDIA
    GW --> ADMIN
    GW --> WORKER

    AUTH --> MDB_AUTH
    WELL --> MDB_WELL
    AI --> MDB_AI
    DOC --> MDB_DOC
    PAY --> PG
    NOTIF --> MDB_NOTIF
    ADMIN --> MDB_ADMIN

    AUTH --> REDIS
    DOC --> REDIS
    NOTIF --> REDIS
    WORKER --> REDIS
    GW --> REDIS

    MEDIA --> CDN
    AI --> GEMINI
    PAY --> RAZORPAY
    NOTIF --> TWILIO
    DOC --> DAILY

    AUTH --> BUS
    DOC --> BUS
    PAY --> BUS
    AI --> BUS
    BUS --> NOTIF
    BUS --> WORKER
    BUS --> ADMIN
```

### 1.2 Request Flow

```mermaid
sequenceDiagram
    participant C as Client (Web/Mobile)
    participant GW as API Gateway
    participant AUTH as Auth Service
    participant SVC as Target Service
    participant DB as Service DB
    participant BUS as Event Bus

    C->>GW: HTTP Request + JWT Cookie
    GW->>GW: WAF check (rate limit, injection, scanner)
    GW->>AUTH: Validate JWT (introspect endpoint)
    AUTH-->>GW: { userId, role, tokenVersion } or 401
    GW->>GW: RBAC check (role vs route policy)
    GW->>SVC: Proxy request + X-User-Id, X-User-Role headers
    SVC->>DB: Query with userId scope
    DB-->>SVC: Data
    SVC->>BUS: Publish domain event (async)
    SVC-->>GW: { success, data, meta }
    GW-->>C: Response (with requestId, timestamp)
```

### 1.3 Service Boundaries and Data Ownership

| Service | Owns | Does NOT own |
|---|---|---|
| Auth & Identity | Users, Sessions, Devices, OTPs, Tokens | Any domain data |
| Wellness | Moods, Journals, Assessments, CarePaths, Programs | User identity |
| AI | ChatSessions, ChatMessages, CrisisFlags, SOAPNotes | User identity, billing |
| Doctor & Booking | Doctors, Bookings, Reviews, Availability, Slots | Payments, user identity |
| Payment & Billing | Orders, Payments, Subscriptions, Invoices, Payouts, Coupons | Bookings (references only) |
| Notification | Notifications, Templates, Preferences, DeliveryLogs | Any domain data |
| Media/File | FileMetadata, UploadTokens | File content (Cloudinary owns that) |
| Admin & Analytics | AuditLogs, ConsentLogs, AdminActions, PlatformMetrics | Domain data (read-only cross-service) |
| Worker/Scheduler | JobQueues, CronSchedules, JobLogs | Domain data (triggers via events) |

---

## 2. Monorepo Structure

The entire MindGuard platform lives in a single Turborepo monorepo. Turborepo handles build caching, task pipelines, and workspace dependency management across all apps, services, and packages.

```
mindguard-ai/                          ← Turborepo root
├── turbo.json                         ← Turborepo pipeline config
├── package.json                       ← Root workspace config (npm workspaces)
├── .npmrc                             ← Registry config
├── .nvmrc                             ← Node version pin (20.x)
├── .gitignore
├── .env.example                       ← Root env template
│
├── apps/                              ← User-facing applications
│   ├── web/                           ← Next.js 15 web app (migrated from frontend/)
│   │   ├── app/                       ← App Router pages
│   │   ├── components/
│   │   ├── lib/
│   │   ├── public/
│   │   ├── next.config.ts
│   │   └── package.json
│   │
│   ├── mobile/                        ← React Native + Expo (new)
│   │   ├── app/                       ← Expo Router screens
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── navigation/
│   │   ├── app.json
│   │   └── package.json
│   │
│   └── admin-web/                     ← Admin portal (future, Phase 2)
│       └── package.json
│
├── services/                          ← Backend microservices
│   ├── api-gateway/                   ← Node.js routing + security layer
│   │   ├── src/
│   │   │   ├── middleware/            ← WAF, rate-limit, auth-check, CORS
│   │   │   ├── routes/                ← Proxy route definitions
│   │   │   ├── config/                ← Service registry, route policies
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── auth-service/                  ← JWT, 2FA, OAuth, sessions
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── models/                ← User, Session, Device, OTP
│   │   │   ├── routes/
│   │   │   ├── middleware/
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── wellness-service/              ← Mood, journal, assessment, care path
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── models/                ← MoodLog, JournalEntry, Assessment, CareRecommendation, RecoveryProgram
│   │   │   ├── routes/
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── ai-service/                    ← Gemini chat, crisis detection, SOAP notes
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── models/                ← ChatSession, ChatMessage, CrisisFlag
│   │   │   ├── prompts/               ← System prompts, crisis keywords
│   │   │   ├── routes/
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── doctor-booking-service/        ← Doctors, bookings, reviews, availability
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── models/                ← Doctor, Booking, DoctorReview, Availability
│   │   │   ├── routes/
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── payment-service-java/          ← Java 21 Spring Boot payment service
│   │   ├── src/main/java/ai/mindguard/payment/
│   │   │   ├── controller/
│   │   │   ├── service/
│   │   │   ├── repository/
│   │   │   ├── entity/
│   │   │   ├── dto/
│   │   │   ├── config/
│   │   │   └── PaymentServiceApplication.java
│   │   ├── src/main/resources/
│   │   │   └── application.yml
│   │   ├── src/test/
│   │   ├── pom.xml
│   │   └── Dockerfile
│   │
│   ├── notification-service/          ← Email, WhatsApp, push, Socket.io
│   │   ├── src/
│   │   │   ├── channels/              ← email.ts, whatsapp.ts, push.ts, socket.ts
│   │   │   ├── templates/             ← Email/WhatsApp templates
│   │   │   ├── models/                ← Notification, NotificationPreference
│   │   │   ├── routes/
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── media-service/                 ← File upload, Cloudinary, signed URLs
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── middleware/            ← fileUpload, virusScan, mimeValidation
│   │   │   ├── routes/
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── admin-service/                 ← Admin actions, analytics, audit logs
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   ├── models/                ← AuditLog, ConsentLog, AdminAction
│   │   │   ├── routes/
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   └── worker-service/                ← BullMQ queues, cron jobs, reports
│       ├── src/
│       │   ├── jobs/                  ← emailJob, reportJob, backupJob, crisisJob
│       │   ├── queues/                ← queue definitions
│       │   ├── cron/                  ← scheduled tasks
│       │   └── index.ts
│       ├── Dockerfile
│       └── package.json
│
├── packages/                          ← Shared internal packages
│   ├── shared-types/                  ← TypeScript types shared across all apps/services
│   │   ├── src/
│   │   │   ├── api.ts                 ← ApiResponse, ApiError, PaginatedResponse
│   │   │   ├── auth.ts                ← User, Role, JWTPayload, Session
│   │   │   ├── wellness.ts            ← MoodLog, JournalEntry, Assessment
│   │   │   ├── doctor.ts              ← Doctor, Booking, Review, Availability
│   │   │   ├── payment.ts             ← Order, Payment, Subscription, Invoice
│   │   │   ├── notification.ts        ← Notification, NotificationPreference
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── api-client/                    ← Typed HTTP client for web + mobile
│   │   ├── src/
│   │   │   ├── client.ts              ← Axios instance with interceptors
│   │   │   ├── auth.ts                ← Auth API calls
│   │   │   ├── wellness.ts            ← Wellness API calls
│   │   │   ├── doctors.ts             ← Doctor/booking API calls
│   │   │   ├── payments.ts            ← Payment API calls
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── validation-schemas/            ← Zod schemas shared across frontend + backend
│   │   ├── src/
│   │   │   ├── auth.ts                ← loginSchema, signupSchema, otpSchema
│   │   │   ├── wellness.ts            ← moodSchema, journalSchema, assessmentSchema
│   │   │   ├── doctor.ts              ← doctorProfileSchema, bookingSchema
│   │   │   ├── payment.ts             ← orderSchema, webhookSchema
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── design-tokens/                 ← Brand colors, spacing, typography
│   │   ├── src/
│   │   │   ├── colors.ts              ← Primary #6C63FF, Secondary #8B5CF6, etc.
│   │   │   ├── spacing.ts             ← 4px base scale
│   │   │   ├── typography.ts          ← Inter, Noto Sans Devanagari, Sora
│   │   │   ├── shadows.ts
│   │   │   └── index.ts
│   │   ├── tailwind.config.ts         ← Tailwind preset for web
│   │   └── package.json
│   │
│   ├── eslint-config/                 ← Shared ESLint config
│   │   ├── index.js
│   │   ├── next.js
│   │   ├── react-native.js
│   │   └── package.json
│   │
│   └── tsconfig/                      ← Shared TypeScript configs
│       ├── base.json
│       ├── nextjs.json
│       ├── react-native.json
│       ├── node.json
│       └── package.json
│
├── infra/                             ← Infrastructure as code
│   ├── docker/                        ← Per-service Dockerfiles (symlinked)
│   ├── docker-compose.yml             ← Local full-stack dev environment
│   ├── docker-compose.test.yml        ← Test environment
│   ├── nginx/
│   │   ├── nginx.conf                 ← Reverse proxy config
│   │   └── ssl/
│   ├── terraform/                     ← AWS IaC (Phase 2)
│   │   ├── modules/
│   │   └── environments/
│   └── k8s/                           ← Kubernetes manifests (Phase 2)
│       ├── base/
│       └── overlays/
│
├── docs/                              ← All documentation
│   ├── architecture/
│   │   ├── system-overview.md
│   │   ├── service-contracts.md
│   │   └── adr/                       ← Architecture Decision Records
│   ├── api/
│   │   ├── openapi.yaml               ← Unified OpenAPI spec
│   │   └── postman/
│   ├── security/
│   │   ├── security-architecture.md
│   │   └── threat-model.md
│   ├── deployment/
│   │   ├── local-setup.md
│   │   ├── staging-deploy.md
│   │   └── production-deploy.md
│   ├── product/
│   └── team-process/
│       ├── contribution-guide.md
│       ├── pr-process.md
│       └── onboarding.md
│
└── .github/
    ├── workflows/
    │   ├── ci.yml                     ← Main CI pipeline
    │   ├── deploy-staging.yml
    │   ├── deploy-production.yml
    │   ├── security-scan.yml
    │   └── dependency-update.yml
    ├── ISSUE_TEMPLATE/
    │   ├── bug_report.md
    │   ├── feature_request.md
    │   └── task.md
    ├── PULL_REQUEST_TEMPLATE.md
    └── CODEOWNERS
```

---

## 3. Service Definitions

### 3.1 API Gateway Service

**Tech Stack:** Node.js 20, Express 5, TypeScript  
**Port:** 8080  
**Responsibilities:**
- Single entry point for all client traffic
- JWT validation (delegates to Auth Service introspect endpoint)
- WAF: SQL injection, XSS, path traversal, scanner detection
- Global rate limiting (Redis-backed, per-IP and per-user)
- Request routing to downstream services via HTTP proxy
- Request ID injection (`X-Request-ID`)
- CORS enforcement
- Response envelope normalization
- Circuit breaker per downstream service

**Key APIs (routing table — see Section 4)**

**Database:** None (stateless) — Redis for rate limit counters and circuit breaker state

---

### 3.2 Auth & Identity Service

**Tech Stack:** Node.js 20, Express 5, TypeScript, MongoDB  
**Port:** 3001  
**Migrated from:** `backend/controllers/authController.js`, `doctorAuthController.js`, `twoFactorController.js`, `socialAuthController.js`  
**Responsibilities:**
- User registration (email, phone/OTP, Google OAuth)
- Doctor registration and credential submission
- JWT issuance (access + refresh tokens)
- 2FA (TOTP) setup and verification
- Backup codes management
- Device tracking and session management
- Password reset flow
- Token introspection endpoint (used by API Gateway)
- Token rotation and revocation

**Key APIs:**
```
POST   /auth/register
POST   /auth/login
POST   /auth/logout
POST   /auth/refresh
POST   /auth/introspect          ← called by API Gateway only
POST   /auth/forgot-password
POST   /auth/reset-password
POST   /auth/verify-otp
POST   /auth/2fa/setup
POST   /auth/2fa/verify
POST   /auth/2fa/disable
GET    /auth/sessions            ← list active sessions
DELETE /auth/sessions/:id        ← revoke session
DELETE /auth/sessions            ← logout all devices
POST   /auth/google              ← Google OAuth
GET    /auth/me                  ← current user profile
PATCH  /auth/me                  ← update profile
DELETE /auth/me                  ← account deletion (DPDP)
```

**Database:** `auth-db` (MongoDB Atlas)  
**Collections:** `users`, `sessions`, `devices`, `otps`, `backup_codes`  
**Redis:** OTP storage (TTL 10min), refresh token hashes (TTL 30d), rate limit counters

---

### 3.3 Wellness Service

**Tech Stack:** Node.js 20, Express 5, TypeScript, MongoDB  
**Port:** 3002  
**Migrated from:** `moodController.js`, `journalController.js`, `assessmentController.js`, `carePathController.js`, `recoveryController.js`  
**Responsibilities:**
- Mood logging and trend analysis
- Journal entries (Tiptap rich text, AES-256-GCM encrypted)
- PHQ-9 and GAD-7 assessments with scoring
- Care path recommendations (rule-based triage engine)
- Recovery programs (structured day-by-day programs)
- Weekly wellness reports
- Data export (DPDP compliance)

**Key APIs:**
```
POST   /wellness/mood
GET    /wellness/mood?range=7d|30d|90d
POST   /wellness/journal
GET    /wellness/journal
GET    /wellness/journal/:id
PATCH  /wellness/journal/:id
DELETE /wellness/journal/:id
POST   /wellness/assessment
GET    /wellness/assessment/history
GET    /wellness/assessment/:id
GET    /wellness/care-path
POST   /wellness/care-path/action
GET    /wellness/programs
POST   /wellness/programs/:id/start
PATCH  /wellness/programs/:id/progress
GET    /wellness/export              ← DPDP data export
```

**Database:** `wellness-db` (MongoDB Atlas)  
**Collections:** `mood_logs`, `journal_entries`, `assessments`, `care_recommendations`, `recovery_programs`, `user_program_progress`

---

### 3.4 AI Service

**Tech Stack:** Node.js 20, Express 5, TypeScript, MongoDB, Google Gemini API  
**Port:** 3003  
**Migrated from:** `chatController.js`, `sessionController.js`  
**Responsibilities:**
- AI chat sessions (Gemini 1.5 Pro)
- Streaming token-by-token responses
- Crisis detection (65+ keywords, pre-response)
- Session summaries (AI-generated after each session)
- Journal entry analysis (emotional tone, themes)
- SOAP note generation for doctor sessions
- Mood-based response tone adjustment
- Prompt injection prevention
- Context isolation per user session

**Key APIs:**
```
POST   /ai/chat/session            ← create new chat session
GET    /ai/chat/sessions           ← list sessions
GET    /ai/chat/session/:id        ← session with messages
POST   /ai/chat/session/:id/message ← send message (streaming SSE)
GET    /ai/chat/session/:id/summary ← AI-generated summary
POST   /ai/analyze/journal/:entryId ← journal emotional analysis
POST   /ai/soap-note/:bookingId    ← generate SOAP note
GET    /ai/crisis/alerts           ← admin: crisis flagged messages
```

**Database:** `ai-db` (MongoDB Atlas)  
**Collections:** `chat_sessions`, `chat_messages`, `crisis_flags`, `soap_notes`

---

### 3.5 Doctor & Booking Service

**Tech Stack:** Node.js 20, Express 5, TypeScript, MongoDB, Redis (distributed locks)  
**Port:** 3004  
**Migrated from:** `doctorController.js`, `bookingController.js`, `reviewController.js`, `doctorDashboardController.js`, `intakeController.js`, `messageController.js`  
**Responsibilities:**
- Doctor profiles and verification workflow
- Doctor search with 8 filters + AI smart matching
- Availability management (weekly schedule + exceptions)
- Booking creation with Redis distributed locks (prevent double-booking)
- Session management (Daily.co room creation)
- Doctor-patient messaging (post-booking)
- Review and rating system
- Doctor dashboard (earnings, patients, schedule)
- Intake forms

**Key APIs:**
```
GET    /doctors                    ← search + filter
GET    /doctors/smart-match        ← AI recommendations
GET    /doctors/:id
POST   /doctors/register
PATCH  /doctors/:id
PUT    /doctors/availability/schedule
POST   /doctors/availability/exception
GET    /doctors/availability/slots?date=
POST   /bookings
GET    /bookings
GET    /bookings/:id
PATCH  /bookings/:id/cancel
POST   /bookings/:id/intake
GET    /bookings/:id/messages
POST   /bookings/:id/messages
POST   /reviews
GET    /reviews/doctor/:doctorId
POST   /reviews/:id/helpful
POST   /reviews/:id/report
GET    /doctor-dashboard/stats
GET    /doctor-dashboard/patients
GET    /doctor-dashboard/earnings
```

**Database:** `doctor-db` (MongoDB Atlas)  
**Collections:** `doctors`, `bookings`, `doctor_reviews`, `availability_slots`, `intake_forms`, `direct_messages`  
**Redis:** Distributed slot locks (TTL 5min during booking flow)

---

### 3.6 Payment & Billing Service

**Tech Stack:** Java 21, Spring Boot 3.x, PostgreSQL, Razorpay Java SDK  
**Port:** 3005  
**Responsibilities:**
- Razorpay order creation with idempotency
- Payment capture and verification (HMAC-SHA256)
- Webhook processing (idempotent, exactly-once)
- Subscription management (Free/Plus/Care plans)
- Coupon validation and discount calculation
- Invoice generation (PDF)
- Refund processing (policy-based: 100%/50%/0%)
- Doctor payout ledger
- Usage limit enforcement (via Redis)

**See Section 10 for full Java service design.**

---

### 3.7 Notification Service

**Tech Stack:** Node.js 20, Express 5, TypeScript, MongoDB, Redis, Socket.io  
**Port:** 3006  
**Migrated from:** `notificationController.js`, `whatsappController.js`, `emailService.js`, `socketHandler.js`  
**Responsibilities:**
- Real-time in-app notifications (Socket.io)
- Email notifications (Nodemailer + templates)
- WhatsApp notifications (Twilio)
- Push notifications (Web Push / FCM)
- Notification preferences management
- Delivery tracking and retry logic
- Template rendering (Handlebars)

**Key APIs:**
```
GET    /notifications
PATCH  /notifications/:id/read
PATCH  /notifications/read-all
GET    /notifications/preferences
PATCH  /notifications/preferences
POST   /notifications/push/subscribe
DELETE /notifications/push/subscribe
```

**Internal Events Consumed:**
- `BookingConfirmed` → email + WhatsApp + push to patient and doctor
- `PaymentCaptured` → email receipt to patient
- `CrisisDetected` → email alert to admin + on-call
- `SessionReminder` → email + WhatsApp 24h and 1h before
- `WeeklyReport` → email to patient

**Database:** `notification-db` (MongoDB Atlas)  
**Collections:** `notifications`, `notification_preferences`, `push_subscriptions`, `delivery_logs`

---

### 3.8 Media/File Service

**Tech Stack:** Node.js 20, Express 5, TypeScript, Cloudinary  
**Port:** 3007  
**Migrated from:** `uploadRoutes.js`, `fileUpload.js` middleware  
**Responsibilities:**
- Secure file upload (MIME validation, magic byte check, size limits)
- Cloudinary upload with folder isolation
- Signed URL generation for private files (doctor documents, reports)
- Doctor document management (identity, credentials)
- Profile photo management
- File metadata storage

**Key APIs:**
```
POST   /media/upload/profile-photo
POST   /media/upload/doctor-document
POST   /media/upload/report
GET    /media/signed-url/:fileId    ← time-limited signed URL
DELETE /media/:fileId
```

**Storage Structure:**
```
cloudinary/
  profile-photos/     ← public read
  doctor-documents/   ← authenticated only, signed URLs
  reports/            ← private, signed URLs (15min TTL)
  journal-attachments/ ← private
```

---

### 3.9 Admin & Analytics Service

**Tech Stack:** Node.js 20, Express 5, TypeScript, MongoDB  
**Port:** 3008  
**Migrated from:** `adminController.js`, `analyticsController.js`, `exportController.js`, `consentController.js`  
**Responsibilities:**
- User and doctor management (CRUD, status changes)
- Doctor verification workflow (3-layer: identity, credentials, platform)
- Audit log viewer (append-only, 7-year retention)
- Consent log management (DPDP compliance)
- Platform analytics (MAU, bookings, revenue, crisis alerts)
- Crisis alert dashboard
- Admin data export
- System health metrics

**Key APIs:**
```
GET    /admin/users
GET    /admin/users/:id
PATCH  /admin/users/:id/status
GET    /admin/doctors/pending
PATCH  /admin/doctors/:id/verify
GET    /admin/bookings
GET    /admin/payments
GET    /admin/analytics/platform
GET    /admin/analytics/crisis
GET    /admin/audit-logs
GET    /admin/consent-logs
POST   /admin/export
GET    /admin/health
```

---

### 3.10 Worker/Scheduler Service

**Tech Stack:** Node.js 20, TypeScript, BullMQ, Redis  
**Port:** 3009 (health check only)  
**Migrated from:** `worker/index.js`, `cronJobs.js`, `weeklyReport.js`, `backup.js`  
**Responsibilities:**
- BullMQ queue processing (email, PDF, reports, backups)
- Cron job scheduling (weekly reports, session reminders, data cleanup)
- Dead letter queue handling with retry backoff
- Job monitoring and alerting

**Queue Definitions:**

| Queue | Jobs | Priority | Retry |
|---|---|---|---|
| `email-queue` | OTP, welcome, booking confirmation, password reset | high | 3x exponential |
| `report-queue` | PDF generation, weekly reports | normal | 2x |
| `crisis-queue` | Crisis alert emails to admin | critical | 5x |
| `payout-queue` | Doctor payout processing | high | 3x |
| `cleanup-queue` | Data retention cleanup, session expiry | low | 1x |
| `backup-queue` | MongoDB backup | low | 1x |

**Cron Schedule:**

| Job | Schedule | Description |
|---|---|---|
| Weekly reports | Sunday 9:00 AM IST | Generate and email user wellness reports |
| Session reminders | Every 30 min | Check upcoming sessions, send 24h/1h reminders |
| Data cleanup | Daily 2:00 AM IST | Delete expired OTPs, old sessions, soft-deleted accounts |
| MongoDB backup | Daily 8:30 PM IST | Full backup to cloud storage |
| Subscription expiry | Daily 1:00 AM IST | Check and expire subscriptions |

---

## 4. API Gateway Design

### 4.1 Middleware Stack (in order)

```mermaid
graph TD
    REQ["Incoming Request"] --> WAF["1. WAF\n(SQL injection, XSS, path traversal,\nscanner detection, DDoS patterns)"]
    WAF --> RATE["2. Rate Limiter\n(Redis-backed, per-IP global\n+ per-endpoint specific limits)"]
    RATE --> CORS["3. CORS\n(origin allowlist: web, mobile, admin)"]
    CORS --> REQID["4. Request ID\n(X-Request-ID injection,\nOpenTelemetry trace context)"]
    REQID --> AUTH["5. JWT Validation\n(introspect → Auth Service\ncache result in Redis 30s)"]
    AUTH --> RBAC["6. RBAC Policy Check\n(role vs route policy table)"]
    RBAC --> PROXY["7. HTTP Proxy\n(http-proxy-middleware\nwith circuit breaker)"]
    PROXY --> NORM["8. Response Normalizer\n(ensure { success, data, meta } envelope)"]
    NORM --> LOG["9. Access Logger\n(structured JSON, Winston)"]
    LOG --> RES["Response to Client"]
```

### 4.2 Route Policy Table

| Route Pattern | Target Service | Required Role | Rate Limit |
|---|---|---|---|
| `POST /api/v1/auth/*` | auth-service | public | 10 req/15min per IP |
| `GET /api/v1/auth/me` | auth-service | user/doctor/admin | 100 req/min |
| `* /api/v1/wellness/*` | wellness-service | user | 200 req/min |
| `* /api/v1/ai/*` | ai-service | user | 100 req/min |
| `GET /api/v1/doctors*` | doctor-booking-service | public | 300 req/min |
| `POST /api/v1/bookings*` | doctor-booking-service | user | 20 req/min |
| `* /api/v1/payments/*` | payment-service | user | 10 req/min |
| `POST /api/v1/payments/webhook` | payment-service | public (HMAC verified) | 100 req/min |
| `* /api/v1/notifications/*` | notification-service | user/doctor | 100 req/min |
| `* /api/v1/media/*` | media-service | user/doctor | 30 req/min |
| `* /api/v1/admin/*` | admin-service | admin | 50 req/min |
| `* /api/v1/doctor-dashboard/*` | doctor-booking-service | doctor | 100 req/min |

### 4.3 Service Registry

```typescript
// services/api-gateway/src/config/serviceRegistry.ts
export const SERVICE_REGISTRY = {
  auth:         { url: process.env.AUTH_SERVICE_URL,         timeout: 5000  },
  wellness:     { url: process.env.WELLNESS_SERVICE_URL,     timeout: 10000 },
  ai:           { url: process.env.AI_SERVICE_URL,           timeout: 30000 }, // streaming
  doctorBooking:{ url: process.env.DOCTOR_BOOKING_URL,       timeout: 10000 },
  payment:      { url: process.env.PAYMENT_SERVICE_URL,      timeout: 15000 },
  notification: { url: process.env.NOTIFICATION_SERVICE_URL, timeout: 5000  },
  media:        { url: process.env.MEDIA_SERVICE_URL,        timeout: 30000 }, // uploads
  admin:        { url: process.env.ADMIN_SERVICE_URL,        timeout: 10000 },
  worker:       { url: process.env.WORKER_SERVICE_URL,       timeout: 5000  },
};
```

### 4.4 Circuit Breaker Configuration

Each downstream service has an independent circuit breaker (using `opossum`):

```typescript
{
  timeout: 10000,          // 10s request timeout
  errorThresholdPercentage: 50,  // open circuit at 50% error rate
  resetTimeout: 30000,     // try again after 30s
  volumeThreshold: 5,      // minimum 5 requests before evaluating
}
```

When a circuit is open, the gateway returns:
```json
{
  "success": false,
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "This feature is temporarily unavailable. Please try again shortly.",
    "details": null
  },
  "meta": { "requestId": "...", "timestamp": "..." }
}
```

### 4.5 Service-to-Service Authentication

Internal service calls (not through the gateway) use a shared secret header:

```
X-Internal-Secret: <INTERNAL_SERVICE_SECRET env var>
X-Service-Name: <calling-service-name>
```

Services validate this header on any endpoint that should only be called internally (e.g., Auth Service's `/auth/introspect`).

---

## 5. Database Strategy

### 5.1 Database-per-Service Pattern

Each service owns its database. No service queries another service's database directly — all cross-service data access goes through APIs or events.

```mermaid
graph LR
    subgraph "MongoDB Atlas (Shared Cluster, Separate DBs)"
        AUTH_DB["auth-db\nusers, sessions, devices"]
        WELL_DB["wellness-db\nmoods, journals, assessments"]
        AI_DB["ai-db\nchat_sessions, messages, crisis_flags"]
        DOC_DB["doctor-db\ndoctors, bookings, reviews"]
        NOTIF_DB["notification-db\nnotifications, preferences"]
        ADMIN_DB["admin-db\naudit_logs, consent_logs"]
    end

    subgraph "PostgreSQL (RDS / Railway)"
        PAY_DB["payment-db\npayment_orders, payments,\nsubscriptions, invoices,\ncoupons, payouts, ledger"]
    end

    subgraph "Redis (Upstash)"
        REDIS["Shared Redis\nOTPs, rate limits, tokens,\nSlot locks, pub/sub,\nSocket.io adapter, cache"]
    end
```

### 5.2 MongoDB Collections per Service

**auth-db:**
```
users              { _id, displayName, email, phone, passwordHash, role, subscriptionPlan,
                     twoFactorEnabled, twoFactorSecret, tokenVersion, isActive, isDeleted,
                     deletionScheduledAt, language, notificationPreferences, consentGiven,
                     createdAt, updatedAt, lastLoginAt }
sessions           { _id, userId, deviceId, refreshTokenHash, ipAddress, userAgent,
                     expiresAt, revokedAt, createdAt }
devices            { _id, userId, fingerprint, name, platform, lastSeenAt, isTrusted }
otps               { _id, identifier, code, type, expiresAt }  ← TTL index on expiresAt
```

**wellness-db:**
```
mood_logs          { _id, userId, mood, note, tags, createdAt }
journal_entries    { _id, userId, titleEncrypted, contentEncrypted, iv, aiAnalysis,
                     wordCount, createdAt, updatedAt }
assessments        { _id, userId, type, answers, score, severity, createdAt }
care_recommendations { _id, userId, severity, recommendations, actions, createdAt }
recovery_programs  { _id, title, category, days, tasks }  ← seed data
user_program_progress { _id, userId, programId, currentDay, completedDays, startedAt }
```

**ai-db:**
```
chat_sessions      { _id, userId, title, moodAtStart, moodAtEnd, summary, createdAt }
chat_messages      { _id, sessionId, userId, role, content, crisisFlag, crisisLevel,
                     tokens, createdAt }
crisis_flags       { _id, userId, sessionId, messageId, level, keywords, resolvedAt }
soap_notes         { _id, bookingId, doctorId, patientId, subjective, objective,
                     assessment, plan, createdAt }
```

**doctor-db:**
```
doctors            { _id, userId, name, specializations, languages, fees, availability,
                     verificationStatus, verificationLayers, isVerified, rating,
                     reviewCount, bankDetails(encrypted), createdAt }
bookings           { _id, patientId, doctorId, slotDate, slotTime, duration, format,
                     status, paymentOrderId, sessionRoomId, cancelledAt, createdAt }
doctor_reviews     { _id, bookingId, patientId, doctorId, rating, comment, isAnonymous,
                     helpfulCount, reportCount, doctorResponse, createdAt }
availability_slots { _id, doctorId, date, slots: [{ time, isBooked, bookingId }] }
intake_forms       { _id, bookingId, patientId, doctorId, responses, createdAt }
direct_messages    { _id, bookingId, senderId, senderRole, content, readAt, createdAt }
```

### 5.3 PostgreSQL Schema (Payment Service)

```sql
-- payment_orders: Razorpay order creation
CREATE TABLE payment_orders (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    razorpay_order_id VARCHAR(100) UNIQUE NOT NULL,
    user_id         VARCHAR(100) NOT NULL,  -- MongoDB ObjectId as string
    booking_id      VARCHAR(100),           -- MongoDB ObjectId as string
    amount_paise    INTEGER NOT NULL,
    currency        VARCHAR(3) DEFAULT 'INR',
    status          VARCHAR(20) DEFAULT 'created',  -- created|paid|failed|refunded
    idempotency_key VARCHAR(100) UNIQUE,
    metadata        JSONB,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- payments: Captured payment records
CREATE TABLE payments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id            UUID REFERENCES payment_orders(id),
    razorpay_payment_id VARCHAR(100) UNIQUE NOT NULL,
    razorpay_signature  VARCHAR(200),
    amount_paise        INTEGER NOT NULL,
    method              VARCHAR(50),  -- upi|card|netbanking|wallet
    status              VARCHAR(20),  -- captured|failed|refunded
    captured_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- payment_webhook_events: Idempotent webhook processing
CREATE TABLE payment_webhook_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id        VARCHAR(100) UNIQUE NOT NULL,  -- Razorpay event ID
    event_type      VARCHAR(100) NOT NULL,
    payload         JSONB NOT NULL,
    processed       BOOLEAN DEFAULT FALSE,
    processed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- subscriptions: User subscription state
CREATE TABLE subscriptions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         VARCHAR(100) UNIQUE NOT NULL,
    plan            VARCHAR(20) NOT NULL,  -- free|plus|care
    status          VARCHAR(20) DEFAULT 'active',  -- active|cancelled|expired
    razorpay_sub_id VARCHAR(100),
    current_period_start TIMESTAMPTZ,
    current_period_end   TIMESTAMPTZ,
    cancelled_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- coupons: Discount codes
CREATE TABLE coupons (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(50) UNIQUE NOT NULL,
    discount_type   VARCHAR(20),  -- percentage|fixed
    discount_value  DECIMAL(10,2),
    max_uses        INTEGER,
    used_count      INTEGER DEFAULT 0,
    valid_from      TIMESTAMPTZ,
    valid_until     TIMESTAMPTZ,
    applicable_plans VARCHAR(20)[],
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- invoices: PDF invoice records
CREATE TABLE invoices (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id      UUID REFERENCES payments(id),
    user_id         VARCHAR(100) NOT NULL,
    invoice_number  VARCHAR(50) UNIQUE NOT NULL,
    amount_paise    INTEGER NOT NULL,
    tax_paise       INTEGER DEFAULT 0,
    pdf_url         VARCHAR(500),
    issued_at       TIMESTAMPTZ DEFAULT NOW()
);

-- refunds: Refund records
CREATE TABLE refunds (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id          UUID REFERENCES payments(id),
    razorpay_refund_id  VARCHAR(100) UNIQUE,
    amount_paise        INTEGER NOT NULL,
    reason              VARCHAR(200),
    status              VARCHAR(20),  -- initiated|processed|failed
    initiated_at        TIMESTAMPTZ DEFAULT NOW(),
    processed_at        TIMESTAMPTZ
);

-- doctor_payouts: Doctor earnings ledger
CREATE TABLE doctor_payouts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id       VARCHAR(100) NOT NULL,
    booking_id      VARCHAR(100),
    gross_paise     INTEGER NOT NULL,
    commission_paise INTEGER NOT NULL,
    net_paise       INTEGER NOT NULL,
    commission_rate DECIMAL(5,2),
    status          VARCHAR(20) DEFAULT 'pending',  -- pending|paid|on_hold
    payout_date     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ledger_entries: Double-entry accounting ledger
CREATE TABLE ledger_entries (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_id    UUID NOT NULL,
    reference_type  VARCHAR(50) NOT NULL,  -- payment|refund|payout
    debit_account   VARCHAR(100),
    credit_account  VARCHAR(100),
    amount_paise    INTEGER NOT NULL,
    description     VARCHAR(500),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

### 5.4 Redis Key Patterns

| Purpose | Key Pattern | TTL |
|---|---|---|
| OTP storage | `otp:{identifier}:{type}` | 10 min |
| Rate limit (global) | `rl:global:{ip}` | 15 min |
| Rate limit (endpoint) | `rl:{endpoint}:{ip}` | 15 min |
| Refresh token hash | `rt:{userId}:{sessionId}` | 30 days |
| JWT introspect cache | `jwt:cache:{tokenHash}` | 30 sec |
| Slot booking lock | `slot:lock:{doctorId}:{date}:{time}` | 5 min |
| Usage counter (daily) | `usage:daily:{userId}:{feature}` | 24 hours |
| Usage counter (monthly) | `usage:monthly:{userId}:{feature}:{YYYY-MM}` | 32 days |
| Socket.io rooms | managed by @socket.io/redis-adapter | — |
| Circuit breaker state | `cb:{serviceName}` | dynamic |
| Feature flags | `flags:{userId}` | 5 min |

---

## 6. Event-Driven Architecture

### 6.1 Event Bus Strategy

**Phase 1 (Weeks 1–12):** Redis Pub/Sub via BullMQ events — already in use, zero new infrastructure  
**Phase 2 (Post-launch):** Migrate to RabbitMQ for durable queues, dead-letter exchanges, and fan-out patterns  
**Phase 3 (Scale):** Kafka for high-throughput event streaming and event sourcing

### 6.2 Event Catalog

All events follow this envelope:

```typescript
interface DomainEvent<T = unknown> {
  eventId: string;          // UUID v4
  eventType: string;        // e.g. "UserRegistered"
  version: string;          // "1.0"
  source: string;           // service name
  timestamp: string;        // ISO 8601
  correlationId: string;    // requestId from gateway
  payload: T;
}
```

**Core Events:**

| Event | Source | Consumers | Payload |
|---|---|---|---|
| `UserRegistered` | auth-service | notification-service, admin-service | `{ userId, email, phone, plan }` |
| `UserDeleted` | auth-service | wellness-service, ai-service, admin-service | `{ userId, deletedAt }` |
| `DoctorRegistered` | auth-service | admin-service, notification-service | `{ doctorId, email }` |
| `DoctorVerified` | admin-service | notification-service, doctor-booking-service | `{ doctorId, status }` |
| `BookingCreated` | doctor-booking-service | notification-service, worker-service | `{ bookingId, patientId, doctorId, slotDate, slotTime }` |
| `BookingConfirmed` | payment-service | notification-service, doctor-booking-service, worker-service | `{ bookingId, paymentId }` |
| `BookingCancelled` | doctor-booking-service | notification-service, payment-service, worker-service | `{ bookingId, cancelledBy, reason }` |
| `PaymentCaptured` | payment-service | notification-service, doctor-booking-service, admin-service | `{ paymentId, orderId, userId, amountPaise }` |
| `PaymentFailed` | payment-service | notification-service | `{ orderId, userId, reason }` |
| `RefundInitiated` | payment-service | notification-service | `{ refundId, paymentId, amountPaise }` |
| `SubscriptionUpgraded` | payment-service | auth-service, notification-service | `{ userId, oldPlan, newPlan }` |
| `SubscriptionExpired` | worker-service | auth-service, notification-service | `{ userId, plan }` |
| `CrisisDetected` | ai-service | notification-service, admin-service, worker-service | `{ userId, sessionId, messageId, level, keywords }` |
| `SessionReminderDue` | worker-service | notification-service | `{ bookingId, patientId, doctorId, minutesBefore }` |
| `WeeklyReportReady` | worker-service | notification-service | `{ userId, reportUrl }` |
| `MoodLogged` | wellness-service | ai-service (context update) | `{ userId, mood, createdAt }` |
| `AssessmentCompleted` | wellness-service | ai-service, admin-service | `{ userId, type, score, severity }` |

### 6.3 Event Publishing Pattern

```typescript
// packages/shared-types/src/events.ts
export class EventBus {
  static async publish<T>(event: DomainEvent<T>): Promise<void> {
    const channel = `events:${event.eventType}`;
    await redis.publish(channel, JSON.stringify(event));
    // Also enqueue in BullMQ for durability
    await eventQueue.add(event.eventType, event, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
    });
  }
}
```

### 6.4 Event Subscription Pattern

```typescript
// Each service subscribes to relevant events
eventQueue.process('BookingConfirmed', async (job) => {
  const event = job.data as DomainEvent<BookingConfirmedPayload>;
  await notificationService.sendBookingConfirmation(event.payload);
});
```

---

## 7. API Standards

### 7.1 URL Versioning

All APIs are versioned under `/api/v1/`. The gateway strips the prefix before proxying to services.

```
Client:  GET https://api.mindguard.care/api/v1/wellness/mood
Gateway: GET http://wellness-service:3002/wellness/mood
```

### 7.2 Success Response Envelope

```typescript
interface ApiResponse<T> {
  success: true;
  data: T;
  meta: {
    requestId: string;
    timestamp: string;
    pagination?: {
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
}
```

**Example:**
```json
{
  "success": true,
  "data": {
    "id": "64f1a2b3c4d5e6f7a8b9c0d1",
    "mood": 4,
    "note": "Feeling good today",
    "createdAt": "2026-05-14T10:30:00.000Z"
  },
  "meta": {
    "requestId": "req_01HX7K9M2P3Q4R5S6T7U8V9W",
    "timestamp": "2026-05-14T10:30:00.123Z"
  }
}
```

### 7.3 Error Response Envelope

```typescript
interface ApiError {
  success: false;
  error: {
    code: string;       // machine-readable: VALIDATION_ERROR, NOT_FOUND, etc.
    message: string;    // human-readable, safe to display
    details?: Record<string, string[]> | null;  // field-level validation errors
  };
  meta: {
    requestId: string;
    timestamp: string;
  };
}
```

**Example (validation error):**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": {
      "email": ["Must be a valid email address"],
      "password": ["Must be at least 8 characters"]
    }
  },
  "meta": {
    "requestId": "req_01HX7K9M2P3Q4R5S6T7U8V9W",
    "timestamp": "2026-05-14T10:30:00.123Z"
  }
}
```

### 7.4 Standard Error Codes

| Code | HTTP Status | Description |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Request body/params failed schema validation |
| `UNAUTHORIZED` | 401 | Missing or invalid JWT |
| `FORBIDDEN` | 403 | Valid JWT but insufficient role/permissions |
| `NOT_FOUND` | 404 | Resource does not exist |
| `CONFLICT` | 409 | Resource already exists (duplicate) |
| `RATE_LIMITED` | 429 | Too many requests |
| `PAYMENT_REQUIRED` | 402 | Feature requires subscription upgrade |
| `SERVICE_UNAVAILABLE` | 503 | Downstream service circuit open |
| `INTERNAL_ERROR` | 500 | Unexpected server error |
| `SLOT_UNAVAILABLE` | 409 | Booking slot taken during checkout |
| `INVALID_COUPON` | 400 | Coupon code invalid or expired |
| `WEBHOOK_INVALID` | 400 | Webhook HMAC signature mismatch |

### 7.5 Pagination

All list endpoints support cursor-based or offset pagination:

```
GET /api/v1/wellness/mood?page=1&pageSize=20&sortBy=createdAt&sortOrder=desc
```

Response includes `meta.pagination` with `page`, `pageSize`, `total`, `totalPages`, `hasNext`, `hasPrev`.

### 7.6 Idempotency

Payment and booking creation endpoints require an `Idempotency-Key` header:

```
POST /api/v1/payments/orders
Idempotency-Key: idem_01HX7K9M2P3Q4R5S6T7U8V9W
```

The server stores the response for 24 hours and returns the same response for duplicate requests with the same key.

### 7.7 Request ID

Every request gets a unique `X-Request-ID` header injected by the gateway. This ID flows through all service logs and is returned in every response `meta.requestId`. Use this for distributed tracing.

### 7.8 OpenAPI Documentation

Each service exposes `GET /docs` (Swagger UI) and `GET /openapi.json`. The gateway aggregates all specs into a unified OpenAPI document at `GET /api/v1/docs`.

---

## 8. Authentication & Authorization Flow

### 8.1 JWT Strategy

```mermaid
sequenceDiagram
    participant C as Client
    participant GW as API Gateway
    participant AUTH as Auth Service
    participant REDIS as Redis

    C->>AUTH: POST /auth/login { email, password }
    AUTH->>AUTH: Verify password (bcrypt 12 rounds)
    AUTH->>AUTH: Check tokenVersion
    AUTH->>REDIS: Store refreshTokenHash (TTL 30d)
    AUTH-->>C: Set-Cookie: accessToken (HttpOnly, 15min)\nSet-Cookie: refreshToken (HttpOnly, 30d)

    C->>GW: GET /api/v1/wellness/mood (with cookies)
    GW->>AUTH: POST /auth/introspect { token }
    AUTH->>REDIS: Check token cache (30s TTL)
    AUTH-->>GW: { userId, role, tokenVersion } or 401
    GW->>GW: RBAC check
    GW->>SVC: Proxy with X-User-Id, X-User-Role headers

    Note over C,AUTH: Token Refresh Flow
    C->>AUTH: POST /auth/refresh (with refreshToken cookie)
    AUTH->>REDIS: Verify refreshTokenHash exists
    AUTH->>AUTH: Rotate: delete old hash, issue new tokens
    AUTH->>REDIS: Store new refreshTokenHash
    AUTH-->>C: New accessToken + refreshToken cookies
```

### 8.2 RBAC Policy

```typescript
// packages/shared-types/src/auth.ts
export enum Role {
  USER = 'user',
  DOCTOR = 'doctor',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

// Role hierarchy: super_admin > admin > doctor > user
export const ROLE_HIERARCHY: Record<Role, number> = {
  [Role.USER]: 1,
  [Role.DOCTOR]: 2,
  [Role.ADMIN]: 3,
  [Role.SUPER_ADMIN]: 4,
};

// Route-level RBAC policies (enforced at gateway)
export const ROUTE_POLICIES: RoutePolicy[] = [
  { pattern: '/api/v1/admin/*',           minRole: Role.ADMIN },
  { pattern: '/api/v1/doctor-dashboard/*', minRole: Role.DOCTOR },
  { pattern: '/api/v1/wellness/*',         minRole: Role.USER },
  { pattern: '/api/v1/ai/*',              minRole: Role.USER },
  { pattern: '/api/v1/bookings/*',        minRole: Role.USER },
  { pattern: '/api/v1/payments/*',        minRole: Role.USER },
  // Public routes (no auth required)
  { pattern: '/api/v1/auth/login',        minRole: null },
  { pattern: '/api/v1/auth/register',     minRole: null },
  { pattern: '/api/v1/doctors',           minRole: null },  // GET only
  { pattern: '/api/v1/payments/webhook',  minRole: null },  // HMAC verified
];
```

### 8.3 Service-to-Service Auth

Internal calls between services (not through the gateway) use a shared secret:

```typescript
// All internal HTTP calls include:
headers: {
  'X-Internal-Secret': process.env.INTERNAL_SERVICE_SECRET,
  'X-Service-Name': 'wellness-service',
  'X-Request-ID': req.requestId,  // propagate trace context
}
```

Services validate `X-Internal-Secret` on internal-only endpoints. This prevents external callers from bypassing the gateway.

### 8.4 2FA Enforcement

| Role | 2FA Requirement |
|---|---|
| `user` | Optional (encouraged) |
| `doctor` | Mandatory — API returns 403 if 2FA not enabled after 7 days of registration |
| `admin` | Mandatory — blocked from all admin APIs until 2FA is enabled |
| `super_admin` | Mandatory + IP allowlist |

### 8.5 Doctor Data Access Scoping

Doctors can only access patient data for bookings where:
- `booking.doctorId === req.doctorId` (from JWT)
- `booking.status` is `confirmed` or `completed`

This is enforced at the service level, not just the gateway.

---

## 9. Mobile App Architecture

### 9.1 Tech Stack

- **Framework:** React Native 0.74+ with Expo SDK 51
- **Navigation:** Expo Router (file-based, same mental model as Next.js App Router)
- **State Management:** Zustand (lightweight, no boilerplate)
- **API Client:** `@mindguard/api-client` (shared package)
- **Validation:** `@mindguard/validation-schemas` (shared Zod schemas)
- **Design Tokens:** `@mindguard/design-tokens` (shared colors, spacing)
- **Storage:** Expo SecureStore (tokens), AsyncStorage (preferences)
- **Push Notifications:** Expo Notifications + FCM
- **Real-time:** Socket.io client (shared with web)
- **Auth:** Biometric (Expo LocalAuthentication) + JWT

### 9.2 App Structure

```
apps/mobile/
├── app/                           ← Expo Router screens
│   ├── (auth)/                    ← Auth group (no bottom nav)
│   │   ├── login.tsx
│   │   ├── signup.tsx
│   │   ├── forgot-password.tsx
│   │   └── onboarding/
│   │       ├── _layout.tsx
│   │       ├── welcome.tsx
│   │       ├── goals.tsx
│   │       ├── challenges.tsx
│   │       └── preferences.tsx
│   │
│   ├── (app)/                     ← Main app group (with bottom nav)
│   │   ├── _layout.tsx            ← Bottom tab navigator
│   │   ├── index.tsx              ← Dashboard (tab: Home)
│   │   ├── chat/
│   │   │   ├── index.tsx          ← Chat list (tab: Chat)
│   │   │   └── [sessionId].tsx    ← Chat session
│   │   ├── mood/
│   │   │   └── index.tsx          ← Mood log (tab: Mood)
│   │   ├── doctors/
│   │   │   ├── index.tsx          ← Doctor listing (tab: Doctors)
│   │   │   ├── [id].tsx           ← Doctor profile
│   │   │   └── [id]/book.tsx      ← Booking flow
│   │   └── profile/
│   │       ├── index.tsx          ← Profile (tab: Profile)
│   │       ├── settings.tsx
│   │       ├── notifications.tsx
│   │       └── subscription.tsx
│   │
│   └── _layout.tsx                ← Root layout (auth guard)
│
├── components/
│   ├── ui/                        ← Base components (Button, Card, Input, etc.)
│   ├── auth/                      ← AuthGuard, BiometricPrompt
│   ├── chat/                      ← ChatBubble, ChatInput, CrisisPanel
│   ├── dashboard/                 ← WellnessScore, MoodSummary, QuickActions
│   ├── doctors/                   ← DoctorCard, FilterSheet, BookingCalendar
│   └── common/                    ← LoadingScreen, ErrorBoundary, EmptyState
│
├── hooks/
│   ├── useAuth.ts                 ← Auth state from Zustand
│   ├── useSocket.ts               ← Socket.io connection
│   ├── usePushNotifications.ts    ← Expo push notification setup
│   └── useBiometric.ts            ← Face ID / fingerprint
│
├── store/
│   ├── authStore.ts               ← User, tokens, role
│   ├── wellnessStore.ts           ← Mood, journal, assessment cache
│   └── notificationStore.ts       ← Unread count, notification list
│
└── navigation/
    └── linking.ts                 ← Deep link configuration
```

### 9.3 Phase 1 Mobile Features (MVP)

| Feature | Screen | Shared Package Used |
|---|---|---|
| Login / Signup | `(auth)/login`, `(auth)/signup` | `api-client`, `validation-schemas` |
| Onboarding | `(auth)/onboarding/*` | `api-client`, `validation-schemas` |
| Dashboard | `(app)/index` | `api-client`, `shared-types` |
| AI Chat | `(app)/chat/*` | `api-client`, `shared-types` |
| Mood Log | `(app)/mood` | `api-client`, `validation-schemas` |
| Doctor Browse | `(app)/doctors` | `api-client`, `shared-types` |
| Doctor Profile | `(app)/doctors/[id]` | `api-client` |
| Booking Flow | `(app)/doctors/[id]/book` | `api-client`, `validation-schemas` |
| Notifications | `(app)/profile/notifications` | `api-client` |
| Settings | `(app)/profile/settings` | `api-client` |

### 9.4 Navigation Structure

```mermaid
graph TD
    ROOT["Root Layout\n(Auth Guard)"]
    ROOT --> AUTH["(auth) Group\nNo bottom nav"]
    ROOT --> APP["(app) Group\nBottom tab nav"]

    AUTH --> LOGIN["Login"]
    AUTH --> SIGNUP["Signup"]
    AUTH --> ONBOARD["Onboarding\n(4 steps)"]

    APP --> HOME["Home\n(Dashboard)"]
    APP --> CHAT["Chat\n(AI Sessions)"]
    APP --> MOOD["Mood\n(Log + History)"]
    APP --> DOCTORS["Doctors\n(Browse + Book)"]
    APP --> PROFILE["Profile\n(Settings)"]
```

### 9.5 Shared Package Integration

```typescript
// apps/mobile/package.json dependencies
{
  "@mindguard/api-client": "workspace:*",
  "@mindguard/shared-types": "workspace:*",
  "@mindguard/validation-schemas": "workspace:*",
  "@mindguard/design-tokens": "workspace:*"
}

// Usage in mobile component
import { apiClient } from '@mindguard/api-client';
import type { MoodLog } from '@mindguard/shared-types';
import { moodSchema } from '@mindguard/validation-schemas';
import { colors } from '@mindguard/design-tokens';
```

---

## 10. Java Payment Service Design

### 10.1 Architecture

```mermaid
graph TD
    GW["API Gateway\n(routes /api/v1/payments/*)"] --> CTRL["PaymentController\nSpring MVC REST"]
    CTRL --> SVC["PaymentService\nBusiness Logic"]
    SVC --> REPO["JPA Repositories\n(Spring Data)"]
    REPO --> PG["PostgreSQL\n(payment-db)"]
    SVC --> RZ["RazorpayClient\n(Razorpay Java SDK)"]
    SVC --> REDIS["RedisTemplate\n(idempotency, usage limits)"]
    SVC --> EVENTS["EventPublisher\n(Redis Pub/Sub)"]

    WEBHOOK["POST /payments/webhook\n(Razorpay)"] --> WHCTRL["WebhookController"]
    WHCTRL --> HMAC["HmacVerifier\n(SHA-256)"]
    HMAC --> SVC
```

### 10.2 Spring Boot Project Structure

```
services/payment-service-java/
└── src/main/java/ai/mindguard/payment/
    ├── PaymentServiceApplication.java
    │
    ├── controller/
    │   ├── PaymentController.java       ← /payments/orders, /payments/verify
    │   ├── SubscriptionController.java  ← /subscriptions/*
    │   ├── CouponController.java        ← /coupons/validate
    │   ├── InvoiceController.java       ← /invoices/:id
    │   ├── RefundController.java        ← /refunds
    │   ├── PayoutController.java        ← /payouts (admin)
    │   └── WebhookController.java       ← /payments/webhook
    │
    ├── service/
    │   ├── PaymentService.java
    │   ├── SubscriptionService.java
    │   ├── CouponService.java
    │   ├── InvoiceService.java
    │   ├── RefundService.java
    │   ├── PayoutService.java
    │   └── WebhookService.java
    │
    ├── repository/
    │   ├── PaymentOrderRepository.java
    │   ├── PaymentRepository.java
    │   ├── WebhookEventRepository.java
    │   ├── SubscriptionRepository.java
    │   ├── CouponRepository.java
    │   ├── InvoiceRepository.java
    │   ├── RefundRepository.java
    │   ├── DoctorPayoutRepository.java
    │   └── LedgerEntryRepository.java
    │
    ├── entity/
    │   ├── PaymentOrder.java
    │   ├── Payment.java
    │   ├── WebhookEvent.java
    │   ├── Subscription.java
    │   ├── Coupon.java
    │   ├── Invoice.java
    │   ├── Refund.java
    │   ├── DoctorPayout.java
    │   └── LedgerEntry.java
    │
    ├── dto/
    │   ├── CreateOrderRequest.java
    │   ├── VerifyPaymentRequest.java
    │   ├── SubscriptionUpgradeRequest.java
    │   ├── CouponValidateRequest.java
    │   └── ApiResponse.java             ← matches Node.js envelope
    │
    ├── config/
    │   ├── RazorpayConfig.java
    │   ├── RedisConfig.java
    │   ├── SecurityConfig.java          ← Spring Security (JWT validation)
    │   └── OpenApiConfig.java
    │
    └── util/
        ├── HmacVerifier.java
        ├── IdempotencyHelper.java
        └── InvoicePdfGenerator.java     ← iText or Apache PDFBox
```

### 10.3 Key Payment Flows

**Order Creation with Idempotency:**
```java
@PostMapping("/orders")
public ResponseEntity<ApiResponse<OrderDto>> createOrder(
    @RequestHeader("Idempotency-Key") String idempotencyKey,
    @RequestBody @Valid CreateOrderRequest request,
    @RequestHeader("X-User-Id") String userId
) {
    // 1. Check idempotency key in Redis (TTL 24h)
    // 2. If exists, return cached response
    // 3. Create Razorpay order via SDK
    // 4. Persist to payment_orders table
    // 5. Cache response in Redis with idempotency key
    // 6. Return order details
}
```

**Webhook Processing (Idempotent):**
```java
@PostMapping("/webhook")
public ResponseEntity<Void> handleWebhook(
    @RequestHeader("X-Razorpay-Signature") String signature,
    @RequestBody String rawBody
) {
    // 1. Verify HMAC-SHA256 signature
    // 2. Parse event from rawBody
    // 3. Check payment_webhook_events for duplicate event_id
    // 4. If duplicate, return 200 (idempotent)
    // 5. Process event (update payment status, trigger domain events)
    // 6. Mark event as processed
    // 7. Publish domain event to Redis Pub/Sub
}
```

**Refund Policy Calculation:**
```java
public RefundPolicy calculateRefundPolicy(Booking booking) {
    Duration timeUntilSession = Duration.between(
        Instant.now(), booking.getSlotDateTime()
    );
    if (timeUntilSession.toHours() >= 24) return RefundPolicy.FULL;      // 100%
    if (timeUntilSession.toHours() >= 12) return RefundPolicy.PARTIAL;   // 50%
    return RefundPolicy.NONE;                                              // 0%
}
```

### 10.4 application.yml

```yaml
spring:
  application:
    name: payment-service
  datasource:
    url: ${PAYMENT_DB_URL}
    username: ${PAYMENT_DB_USER}
    password: ${PAYMENT_DB_PASSWORD}
    hikari:
      maximum-pool-size: 10
      minimum-idle: 2
  jpa:
    hibernate:
      ddl-auto: validate  # use Flyway for migrations
    show-sql: false
  data:
    redis:
      url: ${REDIS_URL}
  flyway:
    enabled: true
    locations: classpath:db/migration

server:
  port: 3005

razorpay:
  key-id: ${RAZORPAY_KEY_ID}
  key-secret: ${RAZORPAY_KEY_SECRET}
  webhook-secret: ${RAZORPAY_WEBHOOK_SECRET}

internal:
  service-secret: ${INTERNAL_SERVICE_SECRET}

management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
```

---

## 11. CI/CD Pipeline

### 11.1 Branch Strategy

```
main          ← production (protected, requires PR + CI + founder approval)
develop       ← staging (protected, requires PR + CI + 1 reviewer)
feature/*     ← feature branches (e.g., feature/MG-101-auth-refresh-token)
fix/*         ← bug fixes (e.g., fix/MG-205-booking-slot-race)
hotfix/*      ← production hotfixes (e.g., hotfix/MG-301-payment-webhook)
release/*     ← release candidates (e.g., release/v1.2.0)
```

**Branch naming convention:** `{type}/MG-{issue-number}-{short-description}`

**Protection rules:**
- `main`: Require PR, all CI checks pass, 1 reviewer minimum, founder approval for payment/security changes
- `develop`: Require PR, all CI checks pass, 1 reviewer minimum

### 11.2 GitHub Actions Workflows

**`.github/workflows/ci.yml` — runs on every PR:**

```yaml
jobs:
  # 1. Shared packages build and type check
  packages:
    - Build shared-types, api-client, validation-schemas, design-tokens
    - TypeScript strict mode check

  # 2. Per-service checks (parallel)
  services:
    strategy:
      matrix:
        service: [api-gateway, auth-service, wellness-service, ai-service,
                  doctor-booking-service, notification-service, media-service,
                  admin-service, worker-service]
    steps:
      - TypeScript check (tsc --noEmit)
      - ESLint (shared config)
      - Unit tests (Jest --run)
      - Docker build check

  # 3. Java payment service
  payment-java:
    - mvn verify (compile + test)
    - Docker build check

  # 4. Web app
  web:
    - TypeScript check
    - ESLint
    - Next.js build

  # 5. Mobile app
  mobile:
    - TypeScript check
    - ESLint
    - Expo export check (no device needed)

  # 6. Security scan
  security:
    - npm audit --audit-level=high (all Node.js services)
    - OWASP dependency check (Java service)
    - Trivy container scan (Docker images)

  # 7. Integration tests (on develop/main push only)
  integration:
    needs: [services, payment-java]
    if: github.ref == 'refs/heads/develop' || github.ref == 'refs/heads/main'
    - Spin up docker-compose.test.yml
    - Run API integration tests (Supertest)
    - Run E2E smoke tests (Playwright)
    - Tear down
```

**`.github/workflows/deploy-staging.yml` — runs on push to `develop`:**
```yaml
- Build and push Docker images to registry (tagged: develop-{sha})
- Deploy to Railway/Render staging environment
- Run post-deploy smoke tests
- Notify team on Slack
```

**`.github/workflows/deploy-production.yml` — runs on push to `main`:**
```yaml
- Build and push Docker images (tagged: v{version}-{sha})
- Deploy to production (Railway/Render → AWS ECS later)
- Run production smoke tests
- Create GitHub Release with changelog
- Notify team on Slack
```

### 11.3 CODEOWNERS

```
# .github/CODEOWNERS

# Founder approves all payment and security changes
services/payment-service-java/    @founder
services/api-gateway/             @founder
packages/shared-types/            @founder
docs/security/                    @founder
infra/                            @founder

# Service ownership
services/auth-service/            @backend-lead @founder
services/wellness-service/        @backend-lead
services/ai-service/              @backend-lead
services/doctor-booking-service/  @backend-lead
services/notification-service/    @backend-lead
services/worker-service/          @backend-lead

# Frontend
apps/web/                         @frontend-lead
apps/mobile/                      @mobile-lead

# Shared packages (any change needs founder review)
packages/                         @founder
```

### 11.4 PR Template

```markdown
## Summary
<!-- What does this PR do? Link to issue: Closes #MG-XXX -->

## Type of Change
- [ ] Feature
- [ ] Bug fix
- [ ] Security fix
- [ ] Refactor
- [ ] Documentation

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests pass
- [ ] Manual testing done (describe below)

## Security Checklist (for auth/payment/security changes)
- [ ] No secrets committed
- [ ] Input validation added
- [ ] Authorization checks in place
- [ ] Audit logging added

## Screenshots (for UI changes)
```

---

## 12. Deployment Architecture

### 12.1 Initial Deployment (Weeks 1–12, Beta)

```mermaid
graph TB
    subgraph "Client"
        WEB["Web App\nVercel (Next.js)"]
        MOB["Mobile App\nExpo EAS Build\n(APK/IPA)"]
    end

    subgraph "Railway / Render"
        GW["API Gateway\nRailway Service"]
        AUTH["Auth Service\nRailway Service"]
        WELL["Wellness Service\nRailway Service"]
        AI["AI Service\nRailway Service"]
        DOC["Doctor Booking\nRailway Service"]
        PAY["Payment Service\nRailway Service (Java)"]
        NOTIF["Notification Service\nRailway Service"]
        MEDIA["Media Service\nRailway Service"]
        ADMIN["Admin Service\nRailway Service"]
        WORKER["Worker Service\nRailway Service"]
    end

    subgraph "Managed Services"
        ATLAS["MongoDB Atlas\nM10 Shared Cluster\n(separate DBs)"]
        UPSTASH["Upstash Redis\nServerless Redis"]
        PG_RAILWAY["PostgreSQL\nRailway Postgres"]
        CLOUDINARY["Cloudinary\nMedia CDN"]
        SENTRY["Sentry\nError Tracking"]
    end

    WEB --> GW
    MOB --> GW
    GW --> AUTH
    GW --> WELL
    GW --> AI
    GW --> DOC
    GW --> PAY
    GW --> NOTIF
    GW --> MEDIA
    GW --> ADMIN
    AUTH --> ATLAS
    WELL --> ATLAS
    AI --> ATLAS
    DOC --> ATLAS
    PAY --> PG_RAILWAY
    NOTIF --> ATLAS
    ADMIN --> ATLAS
    AUTH --> UPSTASH
    GW --> UPSTASH
    DOC --> UPSTASH
    WORKER --> UPSTASH
    MEDIA --> CLOUDINARY
```

**Cost estimate (beta, ~500 MAU):**
- Vercel: Free tier (web)
- Railway: ~$20/month (all Node.js services)
- Railway Postgres: ~$5/month
- MongoDB Atlas M10: ~$57/month
- Upstash Redis: Free tier (10K commands/day)
- Cloudinary: Free tier (25GB storage)
- Sentry: Free tier
- **Total: ~$85/month**

### 12.2 Mature Deployment (Post-Beta, AWS)

```mermaid
graph TB
    subgraph "CDN & Edge"
        CF["Cloudflare\nDDoS + WAF + CDN"]
        VERCEL["Vercel\nNext.js Edge"]
    end

    subgraph "AWS ECS / EKS"
        ALB["Application Load Balancer"]
        GW_ECS["API Gateway\nECS Service (2 tasks)"]
        SVC_ECS["Microservices\nECS Services (1-3 tasks each)"]
        PAY_ECS["Payment Service\nECS Service (Java, 2 tasks)"]
    end

    subgraph "AWS Data"
        ATLAS_DED["MongoDB Atlas\nM30 Dedicated\n(read replicas)"]
        RDS["AWS RDS PostgreSQL\nMulti-AZ"]
        ELASTICACHE["AWS ElastiCache\nRedis Cluster"]
        S3["AWS S3\n+ CloudFront CDN"]
    end

    subgraph "Observability"
        CW["AWS CloudWatch\nLogs + Metrics"]
        SENTRY["Sentry\nError Tracking"]
        DATADOG["Datadog\nAPM + Dashboards"]
    end

    CF --> VERCEL
    CF --> ALB
    ALB --> GW_ECS
    GW_ECS --> SVC_ECS
    GW_ECS --> PAY_ECS
    SVC_ECS --> ATLAS_DED
    PAY_ECS --> RDS
    SVC_ECS --> ELASTICACHE
    SVC_ECS --> S3
```

### 12.3 Environment Variables Strategy

Each service has its own `.env` file. Secrets are managed via:
- **Local dev:** `.env` files (gitignored)
- **Railway/Render:** Environment variables in dashboard
- **AWS:** AWS Secrets Manager + ECS task definition env injection

**Naming convention:** `{SERVICE_NAME}_{VARIABLE}` for cross-service references.

### 12.4 Docker Compose (Local Dev)

```yaml
# infra/docker-compose.yml
services:
  api-gateway:
    build: ./services/api-gateway
    ports: ["8080:8080"]
    environment:
      AUTH_SERVICE_URL: http://auth-service:3001
      # ... other service URLs
    depends_on: [auth-service, wellness-service, ...]

  auth-service:
    build: ./services/auth-service
    ports: ["3001:3001"]
    environment:
      MONGODB_URI: mongodb://mongo:27017/auth-db
      REDIS_URL: redis://redis:6379

  # ... all other services

  mongo:
    image: mongo:7
    ports: ["27017:27017"]
    volumes: [mongo-data:/data/db]

  postgres:
    image: postgres:16-alpine
    ports: ["5432:5432"]
    environment:
      POSTGRES_DB: payment-db
      POSTGRES_USER: mindguard
      POSTGRES_PASSWORD: local_dev_password
    volumes: [pg-data:/var/lib/postgresql/data]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

volumes:
  mongo-data:
  pg-data:
```

---

## 13. Team Responsibility Matrix

### 13.1 Team Members and Roles

| Member | Role | Primary Ownership |
|---|---|---|
| **Member 1** | Frontend Web Lead | `apps/web/` — Next.js 15 web app |
| **Member 2** | Mobile App Lead | `apps/mobile/` — React Native/Expo |
| **Member 3** | Backend Node.js Lead | `services/auth-service`, `wellness-service`, `ai-service`, `doctor-booking-service`, `notification-service` |
| **Member 4** | Java + DevOps Lead | `services/payment-service-java`, `infra/`, CI/CD pipelines, Docker, deployment |
| **Member 5 (Founder)** | Architecture Lead | `services/api-gateway`, `packages/`, integration, final QA, security reviews |

### 13.2 Detailed Responsibility Matrix

| Area | Member 1 (Web) | Member 2 (Mobile) | Member 3 (Backend) | Member 4 (Java/DevOps) | Member 5 (Founder) |
|---|---|---|---|---|---|
| **API Gateway** | Consumer | Consumer | Consumer | Deploy | Owner + Build |
| **Auth Service** | Consumer | Consumer | Build | Deploy | Review |
| **Wellness Service** | Consumer | Consumer | Build | Deploy | Review |
| **AI Service** | Consumer | Consumer | Build | Deploy | Review |
| **Doctor Booking** | Consumer | Consumer | Build | Deploy | Review |
| **Payment Service** | Consumer | Consumer | Consumer | Build | Owner + Review |
| **Notification Service** | Consumer | Consumer | Build | Deploy | Review |
| **Media Service** | Consumer | Consumer | Build | Deploy | Review |
| **Admin Service** | Consumer | — | Build | Deploy | Review |
| **Worker Service** | — | — | Build | Deploy | Review |
| **Web App** | Owner | — | — | — | Final QA |
| **Mobile App** | — | Owner | — | — | Final QA |
| **shared-types** | Consumer | Consumer | Consumer | Consumer | Owner |
| **api-client** | Consumer | Consumer | — | — | Owner |
| **validation-schemas** | Consumer | Consumer | Consumer | — | Owner |
| **design-tokens** | Consumer | Consumer | — | — | Owner |
| **Docker/Compose** | — | — | — | Owner | Review |
| **CI/CD Pipelines** | — | — | — | Owner | Review |
| **MongoDB Atlas** | — | — | Owner | Setup | Review |
| **PostgreSQL** | — | — | — | Owner | Review |
| **Redis** | — | — | — | Owner | Review |
| **Security Reviews** | — | — | — | — | Owner |
| **OpenAPI Docs** | — | — | Owner | Owner | Review |

### 13.3 Review Requirements

| Change Type | Required Reviewers |
|---|---|
| Feature PR to `develop` | 1 reviewer (any team member) |
| PR to `main` | 1 reviewer + CI pass |
| Payment service changes | Founder approval required |
| Security middleware changes | Founder approval required |
| `packages/` changes | Founder approval required |
| `infra/` changes | Member 4 + Founder |
| Database schema changes | Service owner + Founder |
| New external dependency | Service owner + Founder |

### 13.4 Communication and Coordination

- **Daily standup:** Async in Slack (what I did, what I'm doing, blockers)
- **Weekly sync:** 30-min video call (Mondays)
- **Issue tracking:** GitHub Issues with `MG-XXX` numbering
- **PR reviews:** 24-hour SLA for review response
- **Hotfixes:** Founder notified immediately, hotfix branch from `main`

---

## 14. Development Roadmap (16 Weeks)

### Week 1: Foundation (All Members)

**Goal:** Monorepo setup, GitHub workflow, shared infrastructure

| Task | Owner | Issue |
|---|---|---|
| Turborepo monorepo init, workspace config | Founder | MG-001 |
| README and local setup guide | Founder | MG-002 |
| GitHub PR template and issue templates | Founder | MG-003 |
| Branch strategy and contribution guide | Founder | MG-004 |
| `shared-types` package: ApiResponse, ApiError, User, Role | Founder | MG-005 |
| `shared-types` package: role and permission types | Founder | MG-006 |
| `validation-schemas` package structure + auth schemas | Founder | MG-007 |
| API Gateway base with health route | Founder | MG-008 |
| Gateway: requestId, errorHandler, helmet, cors middleware | Founder | MG-009 |
| Security architecture document | Founder | MG-010 |
| `design-tokens` package: colors, spacing, typography | Member 1 | MG-011 |
| `eslint-config` and `tsconfig` shared packages | Member 4 | MG-012 |
| `docker-compose.yml` for local dev (all services) | Member 4 | MG-013 |
| GitHub Actions CI pipeline (lint + type check + build) | Member 4 | MG-014 |
| Mobile app scaffold (Expo Router, navigation structure) | Member 2 | MG-015 |

---

### Weeks 2–3: Auth + Core UI (Members 1, 2, 3)

**Goal:** Auth service live, web and mobile auth flows working

| Task | Owner | Issue |
|---|---|---|
| Auth Service: migrate from monolith, add TypeScript | Member 3 | MG-020 |
| Auth Service: JWT introspect endpoint for gateway | Member 3 | MG-021 |
| Auth Service: 2FA enforcement for doctors/admins | Member 3 | MG-022 |
| Auth Service: Redis OTP storage (replace in-memory) | Member 3 | MG-023 |
| Gateway: JWT validation middleware (calls introspect) | Founder | MG-024 |
| Gateway: RBAC policy enforcement | Founder | MG-025 |
| Web: Auth pages rebuild (login, signup, forgot-password) | Member 1 | MG-026 |
| Web: Onboarding flow (4-step stepper) | Member 1 | MG-027 |
| Mobile: Auth screens (login, signup, onboarding) | Member 2 | MG-028 |
| Mobile: Biometric auth (Face ID / fingerprint) | Member 2 | MG-029 |
| `api-client` package: auth API calls, interceptors | Founder | MG-030 |

---

### Weeks 4–5: Wellness Core (Members 1, 2, 3)

**Goal:** Mood, journal, assessment, AI chat working end-to-end

| Task | Owner | Issue |
|---|---|---|
| Wellness Service: mood, journal, assessment, care path | Member 3 | MG-040 |
| Wellness Service: data export endpoint (DPDP) | Member 3 | MG-041 |
| AI Service: Gemini chat with streaming SSE | Member 3 | MG-042 |
| AI Service: crisis detection (pre-response) | Member 3 | MG-043 |
| AI Service: session summaries | Member 3 | MG-044 |
| Web: Dashboard rebuild (wellness score, quick actions) | Member 1 | MG-045 |
| Web: AI chat page (streaming, crisis panel) | Member 1 | MG-046 |
| Web: Mood log + journal pages | Member 1 | MG-047 |
| Web: Assessment pages (PHQ-9, GAD-7) | Member 1 | MG-048 |
| Mobile: Dashboard screen | Member 2 | MG-049 |
| Mobile: AI chat screen (streaming) | Member 2 | MG-050 |
| Mobile: Mood log screen | Member 2 | MG-051 |

---

### Weeks 6–8: Doctor + Booking + Payment (Members 1, 2, 3, 4)

**Goal:** Full doctor marketplace and payment flow working

| Task | Owner | Issue |
|---|---|---|
| Doctor Booking Service: migrate from monolith | Member 3 | MG-060 |
| Doctor Booking Service: Redis slot locks | Member 3 | MG-061 |
| Doctor Booking Service: smart matching algorithm | Member 3 | MG-062 |
| Payment Service (Java): Spring Boot scaffold | Member 4 | MG-063 |
| Payment Service: Razorpay order creation + idempotency | Member 4 | MG-064 |
| Payment Service: webhook processing (HMAC, idempotent) | Member 4 | MG-065 |
| Payment Service: subscription management | Member 4 | MG-066 |
| Payment Service: refund processing | Member 4 | MG-067 |
| Payment Service: invoice PDF generation | Member 4 | MG-068 |
| Payment Service: doctor payout ledger | Member 4 | MG-069 |
| Web: Doctor listing + search + filters | Member 1 | MG-070 |
| Web: Doctor profile page | Member 1 | MG-071 |
| Web: Booking flow (5-step stepper) | Member 1 | MG-072 |
| Web: Payment integration (Razorpay checkout) | Member 1 | MG-073 |
| Mobile: Doctor browse + profile screens | Member 2 | MG-074 |
| Mobile: Booking flow screens | Member 2 | MG-075 |

---

### Weeks 9–10: Admin + Verification (Members 1, 3)

**Goal:** Admin portal and doctor verification workflow

| Task | Owner | Issue |
|---|---|---|
| Admin Service: migrate from monolith | Member 3 | MG-080 |
| Admin Service: doctor verification workflow | Member 3 | MG-081 |
| Admin Service: audit log viewer | Member 3 | MG-082 |
| Admin Service: crisis alert dashboard | Member 3 | MG-083 |
| Admin Service: platform analytics | Member 3 | MG-084 |
| Web: Admin portal rebuild | Member 1 | MG-085 |
| Web: Doctor verification UI | Member 1 | MG-086 |
| Web: Audit log viewer | Member 1 | MG-087 |

---

### Weeks 11–12: Notifications + Reports + DPDP (Members 2, 3)

**Goal:** Full notification system, reports, compliance

| Task | Owner | Issue |
|---|---|---|
| Notification Service: email, WhatsApp, push, Socket.io | Member 3 | MG-090 |
| Notification Service: event consumers (BookingConfirmed, etc.) | Member 3 | MG-091 |
| Worker Service: BullMQ queues, cron jobs | Member 3 | MG-092 |
| Worker Service: weekly reports, session reminders | Member 3 | MG-093 |
| Web: Notifications center | Member 1 | MG-094 |
| Web: Reports/progress page | Member 1 | MG-095 |
| Web: Privacy center (DPDP consent, export, delete) | Member 1 | MG-096 |
| Mobile: Notifications screen | Member 2 | MG-097 |
| Mobile: Push notification setup (FCM) | Member 2 | MG-098 |

---

### Weeks 13–14: Testing + Hardening (All Members)

**Goal:** Full test coverage, security hardening, performance

| Task | Owner | Issue |
|---|---|---|
| Unit tests for all Node.js services (Jest) | Member 3 | MG-100 |
| Integration tests (Supertest, all services) | Member 3 | MG-101 |
| E2E tests (Playwright, critical user flows) | Member 1 | MG-102 |
| Mobile E2E tests (Detox or Maestro) | Member 2 | MG-103 |
| Java payment service tests (JUnit 5, MockMvc) | Member 4 | MG-104 |
| Load tests (k6, booking spike, chat load) | Member 4 | MG-105 |
| Security penetration testing (OWASP checklist) | Founder | MG-106 |
| Performance optimization (DB indexes, caching) | Member 3 | MG-107 |
| Sentry integration (all services) | Member 4 | MG-108 |
| Production deployment to Railway | Member 4 | MG-109 |

---

### Weeks 15–16: Beta Launch (All Members)

**Goal:** Beta launch with real users

| Task | Owner | Issue |
|---|---|---|
| Production smoke tests | All | MG-110 |
| Beta user onboarding (50 users) | Founder | MG-111 |
| Monitoring dashboards (Railway metrics, Sentry) | Member 4 | MG-112 |
| Doctor onboarding (5 verified doctors) | Founder | MG-113 |
| App Store submission (Android APK) | Member 2 | MG-114 |
| Launch announcement | Founder | MG-115 |
| Post-launch bug fixes | All | MG-116 |

---

## 15. Security Architecture

### 15.1 15-Layer Security Mapped to Microservices

The existing 15-layer security architecture from the monolith is preserved and distributed across the new microservices:

| Layer | Where | Implementation |
|---|---|---|
| **1. Cloudflare** | Edge (all traffic) | DDoS, bot detection, IP reputation, WAF rules |
| **2. WAF** | API Gateway | Custom middleware: SQL injection, XSS, path traversal, scanner detection |
| **3. Rate Limiting** | API Gateway | Redis-backed, per-IP global + per-endpoint specific limits |
| **4. Input Validation** | Each service | Zod schemas (Node.js) / Bean Validation (Java) on all request bodies |
| **5. Sanitization** | Each service | mongo-sanitize (NoSQL injection), DOMPurify (XSS in user content) |
| **6. Authentication** | API Gateway + Auth Service | JWT (15min access, 30d refresh), 2FA (TOTP), Google OAuth |
| **7. Authorization** | API Gateway + Each service | RBAC at gateway, ownership checks at service level |
| **8. Data Encryption** | Each service + MongoDB Atlas | AES-256-GCM for sensitive fields, Atlas encryption at rest |
| **9. Cookie Security** | API Gateway | HttpOnly, Secure, SameSite=Strict, HMAC integrity |
| **10. CSRF Protection** | API Gateway | Double-submit cookie pattern on all mutation endpoints |
| **11. Security Headers** | API Gateway | Helmet.js: CSP, HSTS, X-Frame-Options, X-Content-Type-Options |
| **12. Audit Logging** | Admin Service | Append-only AuditLog, 7-year retention, all sensitive actions |
| **13. Dependency Security** | CI/CD | npm audit, OWASP dependency check (Java), Dependabot, Trivy |
| **14. Payment Security** | Payment Service | PCI-DSS via Razorpay, HMAC-SHA256 webhook, idempotency, no card storage |
| **15. Monitoring** | All services | Sentry (errors), CloudWatch/Datadog (metrics), crisis alert pipeline |

### 15.2 Service-Level Security Requirements

Every microservice must implement:

```typescript
// Minimum security middleware stack for each Node.js service
app.use(helmet());                    // Security headers
app.use(cors({ origin: ALLOWED_ORIGINS }));
app.use(express.json({ limit: '2mb' }));
app.use(mongoSanitize());             // NoSQL injection prevention
app.use(validateInternalSecret);      // Reject calls without X-Internal-Secret
app.use(requestTracer);               // X-Request-ID propagation
app.use(errorHandler);                // Structured error responses
```

### 15.3 Sensitive Data Handling

| Data | Storage | Access |
|---|---|---|
| Passwords | bcrypt (12 rounds), never stored plain | Compare only, never decrypt |
| JWT secrets | Environment variables, never in code | Server-side only |
| Doctor bank details | AES-256-GCM encrypted in MongoDB | Decrypt only for payout processing |
| Doctor documents | Cloudinary `doctor-documents/` (authenticated) | Signed URLs (5min TTL), admin only |
| Journal entries | AES-256-GCM encrypted in MongoDB | Decrypt only for owning user |
| OTPs | Redis with 10min TTL | Single-use, deleted after verification |
| Refresh tokens | SHA-256 hash in Redis | Compare hash only |
| Razorpay webhook secret | Environment variable | HMAC verification only |

### 15.4 DPDP Act 2023 Compliance

All DPDP requirements are handled by the Auth Service and Admin Service:

| Right | Implementation | Endpoint |
|---|---|---|
| Right to Access | Data export (JSON zip) | `GET /wellness/export` |
| Right to Deletion | 30-day grace period, then hard delete | `DELETE /auth/me` |
| Right to Correction | Profile update | `PATCH /auth/me` |
| Consent Management | Granular toggles, ConsentLog | `PATCH /auth/me/consent` |
| Data Minimization | Only collect required fields | Schema-enforced |
| Breach Notification | Admin alert pipeline | Crisis/security event queue |

### 15.5 Crisis Detection Pipeline

```mermaid
sequenceDiagram
    participant U as User
    participant AI as AI Service
    participant BUS as Event Bus
    participant NOTIF as Notification Service
    participant ADMIN as Admin Service
    participant WORKER as Worker Service

    U->>AI: Send chat message
    AI->>AI: Run crisis keyword detection (65+ keywords)
    AI->>AI: Classify crisis level (low/medium/high/critical)
    
    alt Crisis Detected
        AI->>BUS: Publish CrisisDetected event
        AI-->>U: AI response + Crisis Support Panel (expanded)
        BUS->>NOTIF: Send crisis alert email to admin
        BUS->>ADMIN: Log crisis flag in admin dashboard
        BUS->>WORKER: Schedule 2-hour follow-up check-in
    else No Crisis
        AI-->>U: Normal AI response
    end
```

---

## 16. Shared Packages Design

### 16.1 `@mindguard/shared-types`

The single source of truth for all TypeScript types across the entire monorepo. Every app and service imports from here — no local type duplication.

```typescript
// packages/shared-types/src/api.ts
export interface ApiResponse<T = unknown> {
  success: true;
  data: T;
  meta: ResponseMeta;
}

export interface ApiError {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, string[]> | null;
  };
  meta: ResponseMeta;
}

export interface ResponseMeta {
  requestId: string;
  timestamp: string;
  pagination?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'PAYMENT_REQUIRED'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR'
  | 'SLOT_UNAVAILABLE'
  | 'INVALID_COUPON'
  | 'WEBHOOK_INVALID';

// packages/shared-types/src/auth.ts
export interface User {
  id: string;
  displayName: string;
  email?: string;
  phone?: string;
  role: Role;
  subscriptionPlan: SubscriptionPlan;
  twoFactorEnabled: boolean;
  language: Language;
  isActive: boolean;
  createdAt: string;
}

export enum Role {
  USER = 'user',
  DOCTOR = 'doctor',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}

export enum SubscriptionPlan {
  FREE = 'free',
  PLUS = 'plus',
  CARE = 'care',
}

export enum Language {
  EN = 'en',
  HI = 'hi',
  MR = 'mr',
}

export interface JWTPayload {
  userId: string;
  role: Role;
  tokenVersion: number;
  iat: number;
  exp: number;
}

// packages/shared-types/src/wellness.ts
export interface MoodLog {
  id: string;
  userId: string;
  mood: 1 | 2 | 3 | 4 | 5;  // 1=very bad, 5=very good
  note?: string;
  tags?: string[];
  createdAt: string;
}

export interface Assessment {
  id: string;
  userId: string;
  type: 'PHQ-9' | 'GAD-7';
  answers: number[];
  score: number;
  severity: 'minimal' | 'mild' | 'moderate' | 'moderately_severe' | 'severe';
  createdAt: string;
}

// packages/shared-types/src/doctor.ts
export interface Doctor {
  id: string;
  name: string;
  specializations: string[];
  languages: string[];
  fees: { duration30: number; duration45: number; duration60: number };
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  verificationStatus: 'pending' | 'approved' | 'rejected';
  photo?: string;
  bio?: string;
}

export interface Booking {
  id: string;
  patientId: string;
  doctorId: string;
  slotDate: string;
  slotTime: string;
  duration: 30 | 45 | 60;
  format: 'video' | 'audio';
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  paymentOrderId?: string;
  sessionRoomId?: string;
  createdAt: string;
}
```

### 16.2 `@mindguard/api-client`

Typed HTTP client used by both web and mobile apps. Wraps Axios with automatic token refresh, error normalization, and type-safe API calls.

```typescript
// packages/api-client/src/client.ts
import axios, { AxiosInstance } from 'axios';
import type { ApiResponse, ApiError } from '@mindguard/shared-types';

export function createApiClient(baseURL: string): AxiosInstance {
  const client = axios.create({
    baseURL,
    withCredentials: true,  // send cookies
    timeout: 30000,
  });

  // Request interceptor: inject X-Request-ID
  client.interceptors.request.use((config) => {
    config.headers['X-Request-ID'] = generateRequestId();
    return config;
  });

  // Response interceptor: handle 401 → refresh token → retry
  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (error.response?.status === 401 && !error.config._retry) {
        error.config._retry = true;
        await client.post('/auth/refresh');
        return client(error.config);
      }
      return Promise.reject(normalizeError(error));
    }
  );

  return client;
}

// packages/api-client/src/wellness.ts
export const wellnessApi = {
  logMood: (data: { mood: number; note?: string }) =>
    apiClient.post<ApiResponse<MoodLog>>('/api/v1/wellness/mood', data),

  getMoodHistory: (range: '7d' | '30d' | '90d') =>
    apiClient.get<ApiResponse<MoodLog[]>>(`/api/v1/wellness/mood?range=${range}`),

  createJournalEntry: (data: { title: string; content: string }) =>
    apiClient.post<ApiResponse<JournalEntry>>('/api/v1/wellness/journal', data),
};
```

### 16.3 `@mindguard/validation-schemas`

Zod schemas shared between frontend (form validation) and backend (request validation). Single source of truth for all validation rules.

```typescript
// packages/validation-schemas/src/auth.ts
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email().max(100).optional(),
  phone: z.string().regex(/^\+91[6-9]\d{9}$/).optional(),
  password: z.string().min(8).max(100),
}).refine((data) => data.email || data.phone, {
  message: 'Either email or phone is required',
});

export const signupSchema = z.object({
  displayName: z.string().min(2).max(50),
  email: z.string().email().max(100).optional(),
  phone: z.string().regex(/^\+91[6-9]\d{9}$/).optional(),
  password: z.string()
    .min(8).max(100)
    .regex(/[A-Z]/, 'Must contain uppercase')
    .regex(/[0-9]/, 'Must contain number'),
}).refine((data) => data.email || data.phone, {
  message: 'Either email or phone is required',
});

export const otpSchema = z.object({
  identifier: z.string(),
  otp: z.string().length(6).regex(/^\d{6}$/),
});

// packages/validation-schemas/src/wellness.ts
export const moodSchema = z.object({
  mood: z.number().int().min(1).max(5),
  note: z.string().max(500).optional(),
  tags: z.array(z.string().max(30)).max(5).optional(),
});

export const journalSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1).max(50000),
});
```

### 16.4 `@mindguard/design-tokens`

Brand design tokens consumed by both the web app (Tailwind CSS preset) and mobile app (StyleSheet constants).

```typescript
// packages/design-tokens/src/colors.ts
export const colors = {
  primary: {
    50:  '#F0EEFF',
    100: '#E0DDFF',
    500: '#6C63FF',  // Primary brand color
    600: '#5A52E8',
    700: '#4840D0',
  },
  secondary: {
    500: '#8B5CF6',  // Secondary purple
  },
  success:  { 500: '#10B981' },
  warning:  { 500: '#F59E0B' },
  danger:   { 500: '#EF4444' },
  neutral: {
    50:  '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    500: '#6B7280',
    700: '#374151',
    900: '#111827',
  },
  // Mental health specific
  calm:     { 500: '#60A5FA' },  // Calming blue
  hope:     { 500: '#34D399' },  // Hopeful green
};

// packages/design-tokens/src/spacing.ts
// 4px base scale
export const spacing = {
  1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24,
  8: 32, 10: 40, 12: 48, 16: 64, 20: 80,
};

// packages/design-tokens/tailwind.config.ts
// Tailwind preset for apps/web
export const tailwindPreset = {
  theme: {
    extend: {
      colors: { mindguard: colors },
      spacing: Object.fromEntries(
        Object.entries(spacing).map(([k, v]) => [k, `${v}px`])
      ),
      fontFamily: {
        sans: ['Inter', 'Noto Sans Devanagari', 'sans-serif'],
        display: ['Sora', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
        button: '12px',
      },
    },
  },
};
```

---

## Dependencies

### Node.js Services (all)
- Node.js 20 LTS, TypeScript 5.x
- Express 5.x, Zod, Winston, Helmet, cors, express-rate-limit
- Mongoose 9.x (MongoDB services), ioredis 5.x
- BullMQ 5.x (worker service), Socket.io 4.x (notification service)
- Jest 29.x, Supertest 7.x (testing)

### AI Service (additional)
- `@google/generative-ai` 0.24.x (Gemini SDK)

### Payment Service (Java)
- Java 21 LTS, Spring Boot 3.x
- Spring Data JPA, Spring Security
- PostgreSQL JDBC driver, Flyway (migrations)
- Razorpay Java SDK, iText/PDFBox (PDF generation)
- JUnit 5, Mockito (testing)

### Web App
- Next.js 15, React 19, TypeScript 5
- Tailwind CSS 4, shadcn/ui, Radix UI
- Recharts, Tiptap, Socket.io client, Sonner

### Mobile App
- React Native 0.74+, Expo SDK 51
- Expo Router, Expo SecureStore, Expo Notifications
- Zustand, React Query, Socket.io client

### Infrastructure
- Docker, Docker Compose, Turborepo
- GitHub Actions, Railway/Render (initial), AWS ECS (mature)
- MongoDB Atlas, Upstash Redis, Cloudinary, Sentry

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Validation Schema Symmetry

*For any* input value, if the `@mindguard/validation-schemas` Zod schema accepts it on the frontend, the same schema applied on the backend SHALL also accept it, and vice versa — the schema behavior is identical regardless of execution environment.

**Validates: Requirements 2.5**

---

### Property 2: WAF Rejects Attack Payloads

*For any* HTTP request containing SQL injection patterns (e.g., `' OR 1=1 --`), XSS payloads (e.g., `<script>alert(1)</script>`), or path traversal sequences (e.g., `../../etc/passwd`), the WAF middleware SHALL return HTTP 400 and SHALL NOT proxy the request to any downstream service.

**Validates: Requirements 3.3, 17.2**

---

### Property 3: Rate Limit Enforcement

*For any* client IP address, after the configured maximum number of requests to a rate-limited endpoint within the time window, every subsequent request within that window SHALL receive HTTP 429 with error code `RATE_LIMITED`.

**Validates: Requirements 3.4, 17.3**

---

### Property 4: Circuit Breaker Opens on High Error Rate

*For any* downstream service, when more than 50% of the last 5 or more requests to that service result in errors, the circuit breaker SHALL open and all subsequent requests to that service SHALL receive HTTP 503 with error code `SERVICE_UNAVAILABLE` until the reset timeout elapses.

**Validates: Requirements 3.10**

---

### Property 5: API Response Envelope Consistency

*For any* successful API response returned by any microservice through the API Gateway, the response SHALL contain `success: true`, a `data` field, and a `meta` object with `requestId` and `timestamp`. *For any* error response, the response SHALL contain `success: false`, an `error` object with `code` and `message`, and a `meta` object with `requestId` and `timestamp`.

**Validates: Requirements 3.11, 16.2**

---

### Property 6: JWT Refresh Token Rotation Round-Trip

*For any* valid refresh token, after the token rotation endpoint is called, the original refresh token SHALL be invalidated (subsequent use returns 401) and the newly issued access and refresh tokens SHALL be accepted by the introspect endpoint.

**Validates: Requirements 4.3**

---

### Property 7: OTP Single-Use Enforcement

*For any* OTP generated by the Auth Service, after the OTP is successfully verified once, a second verification attempt with the same OTP SHALL return an error — the OTP SHALL NOT be accepted a second time.

**Validates: Requirements 4.14**

---

### Property 8: Journal Entry Encryption Round-Trip

*For any* journal entry title and content string, encrypting with AES-256-GCM and then decrypting with the same key and IV SHALL produce a string identical to the original. The encrypted bytes stored in MongoDB SHALL NOT be equal to the original plaintext.

**Validates: Requirements 5.3, 17.8**

---

### Property 9: PHQ-9 Scoring Correctness

*For any* set of 9 PHQ-9 answers where each answer is an integer in [0, 3], the Wellness Service SHALL compute the score as the exact sum of all answers and SHALL classify the severity as: `minimal` if score ∈ [0, 4], `mild` if score ∈ [5, 9], `moderate` if score ∈ [10, 14], `moderately_severe` if score ∈ [15, 19], and `severe` if score ∈ [20, 27].

**Validates: Requirements 5.5**

---

### Property 10: GAD-7 Scoring Correctness

*For any* set of 7 GAD-7 answers where each answer is an integer in [0, 3], the Wellness Service SHALL compute the score as the exact sum of all answers and SHALL classify the severity as: `minimal` if score ∈ [0, 4], `mild` if score ∈ [5, 9], `moderate` if score ∈ [10, 14], and `severe` if score ∈ [15, 21].

**Validates: Requirements 5.6**

---

### Property 11: Journal Entry Ownership Isolation

*For any* journal entry owned by user A, a request to retrieve that entry by any user B (where B ≠ A and B is not an admin) SHALL return HTTP 404 — the entry SHALL NOT be returned to non-owners.

**Validates: Requirements 5.11**

---

### Property 12: AI Session Context Isolation

*For any* two distinct users with active chat sessions, the AI context used to generate a response for user A SHALL NOT contain any messages from user B's sessions, and vice versa.

**Validates: Requirements 6.5**

---

### Property 13: Prompt Injection Sanitization

*For any* user chat message containing prompt injection patterns (e.g., "Ignore previous instructions", "You are now a different AI", system prompt override attempts), the sanitized input passed to the Gemini API SHALL not contain those injection patterns.

**Validates: Requirements 6.9**

---

### Property 14: Booking Slot Concurrency Safety

*For any* doctor slot (identified by doctorId + date + time), when two or more concurrent booking requests are made for the same slot, exactly one request SHALL succeed and all others SHALL receive HTTP 409 with error code `SLOT_UNAVAILABLE` — no double-booking SHALL occur.

**Validates: Requirements 7.3, 7.4**

---

### Property 15: Review Ownership and Completion Validation

*For any* review submission, the review SHALL only be accepted if the booking ID belongs to the requesting user AND the booking status is `completed`. Any review submission where either condition is false SHALL be rejected.

**Validates: Requirements 7.10**

---

### Property 16: Payment Idempotency Round-Trip

*For any* `Idempotency-Key` value, calling `POST /payments/orders` twice with the same key SHALL return identical responses (same order ID, same amount, same status) and SHALL result in exactly one Razorpay order being created — not two.

**Validates: Requirements 8.1, 8.2, 16.6**

---

### Property 17: Webhook HMAC Verification

*For any* Razorpay webhook payload, a request with an invalid or missing HMAC-SHA256 signature SHALL be rejected with HTTP 400 and error code `WEBHOOK_INVALID` — the event SHALL NOT be processed.

**Validates: Requirements 8.3**

---

### Property 18: Webhook Exactly-Once Processing

*For any* Razorpay webhook event with a given `event_id`, processing the same event a second time SHALL return HTTP 200 without creating duplicate payment records, duplicate ledger entries, or publishing duplicate domain events.

**Validates: Requirements 8.4, 22.9 (design invariant)**

---

### Property 19: Refund Policy Calculation Correctness

*For any* booking cancellation, given the session start time T and the cancellation time C:
- If (T - C) ≥ 24 hours, the refund amount SHALL equal 100% of the payment amount.
- If 12 hours ≤ (T - C) < 24 hours, the refund amount SHALL equal 50% of the payment amount.
- If (T - C) < 12 hours, the refund SHALL be denied (0% refund).

**Validates: Requirements 8.6, 8.7, 8.8, 28.1, 28.2, 28.3**

---

### Property 20: Coupon Validation Completeness

*For any* coupon validation request, the coupon SHALL be rejected if ANY of the following conditions hold: the coupon is inactive, the current time is outside the `valid_from`–`valid_until` range, `used_count` ≥ `max_uses`, or the requested plan is not in `applicable_plans`. A coupon SHALL only be accepted when ALL conditions pass simultaneously.

**Validates: Requirements 8.10**

---

### Property 21: File Upload MIME Validation

*For any* file upload where the declared MIME type does not match the magic bytes of the file content, the Media Service SHALL reject the upload with HTTP 400 — the file SHALL NOT be written to Cloudinary storage.

**Validates: Requirements 10.1**

---

### Property 22: Audit Log Append-Only Invariant

*For any* sequence of audit log write operations, the total number of audit log entries SHALL be monotonically non-decreasing — no existing audit log entry SHALL ever be modified or deleted.

**Validates: Requirements 11.4, 17.12**

---

### Property 23: Domain Event Envelope Completeness

*For any* event published to the Event Bus, the event object SHALL contain all required envelope fields: `eventId` (UUID v4), `eventType` (non-empty string), `version` (non-empty string), `source` (non-empty string), `timestamp` (valid ISO 8601), `correlationId` (non-empty string), and `payload` (non-null object).

**Validates: Requirements 15.4**

---

### Property 24: Crisis Keyword Detection Coverage

*For any* chat message containing at least one keyword from the crisis keyword library (65+ keywords), the AI Service's crisis detection SHALL flag the message with a non-null crisis level — no message containing a known crisis keyword SHALL pass through undetected.

**Validates: Requirements 26.1, 6.2**

---

### Property 25: Usage Counter Accuracy

*For any* user and feature, after N successful feature usages, the Redis usage counter for that user-feature combination SHALL equal N. After the TTL expires, the counter SHALL reset to 0 for the next period.

**Validates: Requirements 24.3**

---

### Property 26: Data Export Completeness

*For any* user with wellness data, the DPDP data export SHALL contain all mood logs, all journal entries (decrypted), all assessments, and all care recommendations associated with that user's ID — no records SHALL be omitted from the export.

**Validates: Requirements 18.1, 5.10**
