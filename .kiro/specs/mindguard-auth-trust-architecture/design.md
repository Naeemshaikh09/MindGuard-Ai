# Design Document: MindGuard Auth, Doctor Trust and Payment Trust Architecture

## Overview

MindGuard operates three interconnected trust systems that together form the security and financial backbone of the platform. This document defines the complete production-grade architecture for all three.

**Auth System** — proves identity for patients, doctors, and admins. Issues and validates JWTs, manages sessions, handles Google OAuth and phone OTP, and enforces 2FA.

**Doctor Trust System** — verifies that every doctor on the platform is a real, qualified mental health professional. Implements a three-layer sequential verification model with document storage, admin workflow, and expiry monitoring.

**Payment Trust System** — ensures all money flows through the platform, protects patients with refunds, pays doctors accurately and on time, and prevents fraud via signature verification, idempotency, and reconciliation.

These three systems are not independent. Auth gates access to the Doctor Trust workflow (only admins can approve doctors). Doctor Trust gates access to the Payment Trust system (only approved doctors receive payouts). Payment Trust depends on Auth for webhook security and on Doctor Trust for payout eligibility.

## Architecture

### Component Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Next.js Frontend                             │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────┐  ┌───────────┐  │
│  │ Auth UI  │  │ Doctor Portal│  │ Patient App  │  │ Admin UI  │  │
│  └────┬─────┘  └──────┬───────┘  └──────┬───────┘  └─────┬─────┘  │
└───────┼───────────────┼─────────────────┼────────────────┼─────────┘
        │               │                 │                │
        ▼               ▼                 ▼                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     Express Backend API                             │
│                                                                     │
│  ┌─────────────────┐  ┌──────────────────┐  ┌──────────────────┐  │
│  │  authController  │  │doctorAuthCtrl    │  │ paymentController│  │
│  │  - register      │  │- doctorLogin     │  │ - createOrder    │  │
│  │  - login         │  │- setupPassword   │  │ - verifyPayment  │  │
│  │  - googleAuth    │  │- doctorRegister  │  │ - webhook        │  │
│  │  - sendPhoneOTP  │  └──────────────────┘  └──────────────────┘  │
│  │  - verifyOTP     │                                               │
│  │  - logout        │  ┌──────────────────┐  ┌──────────────────┐  │
│  │  - refreshToken  │  │twoFactorController│  │ adminController  │  │
│  └─────────────────┘  │- setup2FA        │  │ - verifyDoctor   │  │
│                        │- verify2FA       │  │ - approveDoctor  │  │
│  ┌─────────────────┐  │- require2FA      │  │ - rejectDoctor   │  │
│  │  authMiddleware  │  └──────────────────┘  └──────────────────┘  │
│  │  - protect       │                                               │
│  │  - requireRole   │  ┌──────────────────────────────────────────┐ │
│  │  - require2FA    │  │              Middleware Stack             │ │
│  └─────────────────┘  │  waf → sanitize → protect → require2FA   │ │
│                        └──────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
        │           │           │           │           │
        ▼           ▼           ▼           ▼           ▼
   ┌─────────┐ ┌────────┐ ┌─────────┐ ┌──────────┐ ┌──────────┐
   │ MongoDB │ │ Redis  │ │Razorpay │ │Cloudinary│ │  Twilio  │
   │         │ │        │ │         │ │          │ │ WhatsApp │
   │ User    │ │refresh │ │ Orders  │ │ doctor-  │ │  Email   │
   │ Doctor  │ │ tokens │ │ Webhooks│ │documents/│ │ fallback │
   │ Booking │ │ OTPs   │ │ Refunds │ │ (private)│ └──────────┘
   │ Payout  │ │ locks  │ │ Payouts │ └──────────┘
   │AuditLog │ │ rate   │ └─────────┘
   └─────────┘ └────────┘
```

### Three-System Dependency Map

```
Auth System
    │
    ├── gates ──► Doctor Trust System
    │                   │
    │                   ├── gates ──► Payment Trust System
    │                   │                   │
    │                   │                   └── writes ──► AuditLog
    │                   └── writes ──► AuditLog
    └── writes ──► AuditLog
```

### Data Flow Overview

1. Patient registers/logs in → Auth System issues JWT + refresh token → stored in browser
2. Patient books a session → Booking created with invoiceId → payment flow begins
3. Patient pays → Razorpay order created → payment verified via HMAC → webhook confirms → ledger updated
4. Doctor registers → Doctor document created (pending) → setup-password creates linked User → login available
5. Admin reviews doctor → three-layer verification → approved → doctor gets full access + mandatory 2FA
6. Doctor earns → pendingPayout accumulates → monthly cron triggers payout → Payout record created → bank transfer

## Components and Interfaces

### 1. Authentication System

#### 1.1 User Auth Flows

**Email/Password Flow**

```
POST /api/auth/register
  body: { displayName, password, email?, phone? }
  → validate displayName (3-30 chars, /^[a-z0-9_]+$/)
  → validate password (>= 6 chars)
  → check uniqueness: displayName, email, phone
  → bcrypt hash password (salt rounds: 12)
  → create User document
  → generateToken(userId, tokenVersion=0) → 15-min JWT
  → generateRefreshToken(userId) → 30-day JWT
  → store SHA-256(refreshToken) in Redis: key=rt:{userId}, TTL=30d
  → return { token, refreshToken, user }

POST /api/auth/login
  body: { displayName, password }  (displayName OR email accepted)
  → find User by displayName OR email
  → bcrypt.compare(password, user.password)
  → on failure: log to securityLogger
  → on success: generateToken(userId, tokenVersion), generateRefreshToken
  → store refresh hash in Redis
  → update lastLoginAt, lastLoginIP, lastLoginDevice (async, non-blocking)
  → return { token, refreshToken, user }
```

**Google OAuth Flow**

```
POST /api/auth/google
  body: { credential }  (Google ID token from GIS frontend)
  → OAuth2Client.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID })
  → extract { sub: googleId, email, name, picture } from payload
  → find User by googleId OR email
  → if not found: create User (emailVerified: true, authMethod: 'google', random password)
  → if found by email but no googleId: link googleId to existing account
  → generateToken + generateRefreshToken
  → store refresh hash in Redis
  → return { token, refreshToken, user }

Account linking rules:
  - New Google user (no match): create fresh User
  - Email match (existing email/password account): link googleId, require current auth session
  - Phone-OTP account (no email): add Google email, set emailVerified: true, link googleId
  - googleId match: standard login
```

**Phone OTP Flow**

```
POST /api/auth/send-otp
  body: { phone }
  → normalize phone (strip spaces)
  → check rate limit: Redis key otp_rate:{phone}, max 3 per 15-min window
    → if exceeded: return 429 with Retry-After header
  → generate 6-digit numeric OTP: Math.floor(100000 + Math.random() * 900000)
  → store in Redis: key=otp:{phone}, value=OTP, TTL=600s (10 min)
  → increment rate limit counter: otp_rate:{phone}, TTL=900s (15 min)
  → delivery cascade:
    1. Twilio SMS (if TWILIO_ACCOUNT_SID configured)
    2. WhatsApp via Twilio (if SMS fails)
    3. Email fallback (if phone linked to account with verified email)
    4. Dev mode: return devOTP in response (NODE_ENV !== production only)

POST /api/auth/verify-otp
  body: { phone, otp }
  → fetch from Redis: key=otp:{phone}
  → if not found or expired: return 400 "OTP invalid or expired"
  → if match: delete key from Redis (single-use)
  → find or create User by phone
  → set phoneVerified: true
  → generateToken + generateRefreshToken
  → store refresh hash in Redis
  → return { token, refreshToken, user, isNew }
```

#### 1.2 JWT Structure

**Access Token Payload**
```json
{
  "id": "<userId>",
  "tokenVersion": 3,
  "role": "patient|doctor|admin",
  "linkedDoctorId": "<doctorId>",
  "iat": 1700000000,
  "exp": 1700000900
}
```

- Signed with: `JWT_SECRET`
- Expiry: 15 minutes (production), 7 days (dev — must be changed before launch)
- Doctor access tokens: 1-hour expiry (separate `generateDoctorToken` function)

**Refresh Token Payload**
```json
{
  "id": "<userId>",
  "type": "refresh",
  "iat": 1700000000,
  "exp": 1702592000
}
```

- Signed with: `JWT_REFRESH_SECRET` (separate secret from access token)
- Expiry: 30 days
- Storage: SHA-256 hash stored in Redis, key `rt:{userId}`, TTL 30 days

#### 1.3 Refresh Token Architecture

```
Redis key structure:
  rt:{userId}          → SHA-256(refreshToken)   TTL: 30 days
  otp:{phone}          → "123456"                TTL: 10 min
  otp_rate:{phone}     → "3"                     TTL: 15 min
  doctor_lockout:{email} → "1"                   TTL: 30 min
  admin_active:{userId}  → timestamp             TTL: 8 hours

Token rotation on refresh:
  POST /api/auth/refresh
    body: { refreshToken }
    → verify JWT signature with JWT_REFRESH_SECRET
    → compute SHA-256(refreshToken)
    → fetch rt:{userId} from Redis
    → compare hashes — if mismatch: return 401 (replay attack)
    → delete rt:{userId} from Redis
    → generate new accessToken + new refreshToken
    → store SHA-256(newRefreshToken) in Redis: rt:{userId}, TTL=30d
    → return { token, refreshToken }

Logout:
  POST /api/auth/logout
    → User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } })
    → Redis.del(rt:{userId})
    → return 200
```

#### 1.4 tokenVersion Invalidation Mechanism

The `tokenVersion` field on the User document is the cross-device session kill switch.

```
Increment triggers:
  - POST /api/auth/logout
  - POST /api/auth/reset-password (verifyOTPAndReset)
  - Admin force-logout action

protect middleware decision tree:
  1. Extract Bearer token from Authorization header
  2. jwt.verify(token, JWT_SECRET) → decoded
     → if invalid signature: 401 "invalid token"
  3. User.findById(decoded.id).select('-password')
     → if not found: 401 "user not found"
  4. if decoded.tokenVersion !== user.tokenVersion:
     → AuditLog.create({ action: 'SUSPICIOUS_TOKEN_REUSE', userId, ip })
     → return 401 "Session expired. Please log in again."
  5. if user.role === 'admin':
     → check lastActiveAt: if now - lastActiveAt > 8h → 401 "Session timed out"
     → update lastActiveAt = now
  6. if user.twoFactorEnabled:
     → check X-2FA-Token header
     → speakeasy.totp.verify(secret, token, window=1)
     → if invalid: 401 "Invalid 2FA token"
  7. req.user = user → next()
```

#### 1.5 OTP Delivery Cascade

```
Priority order for phone OTP delivery:
  1. Twilio SMS
     → twilio.messages.create({ to: phone, from: TWILIO_PHONE_NUMBER, body: "Your OTP: {otp}" })
     → on success: return
     → on failure: log warning, try next

  2. Twilio WhatsApp
     → twilio.messages.create({ to: "whatsapp:{phone}", from: "whatsapp:{TWILIO_WHATSAPP_NUMBER}" })
     → on success: return
     → on failure: log warning, try next

  3. Email fallback
     → User.findOne({ phone }).select('email emailVerified')
     → if email exists and emailVerified: send OTP via nodemailer
     → on success: return masked email in response

  4. Dev mode (NODE_ENV !== 'production' only)
     → return devOTP in response body
     → log OTP to server console
```

### 2. Doctor Authentication System

#### 2.1 Two-Record Architecture

```
Doctor document (Doctor collection):
  - Professional profile, credentials, verification state
  - payout ledger, bank details (encrypted)
  - verificationStatus, isVerified, verificationHistory
  - twoFactorSecret, twoFactorEnabled (TOTP on Doctor document)

User document (User collection):
  - Login credentials (email, bcrypt password)
  - role: 'doctor'
  - linkedDoctorId → ObjectId ref to Doctor document
  - tokenVersion (for cross-device logout)
  - twoFactorEnabled, twoFactorSecret (TOTP on User document)

Relationship: User.linkedDoctorId = Doctor._id
Lookup pattern: User.findOne({ linkedDoctorId: doctorId })
```

#### 2.2 Doctor Registration → Setup-Password → Login Flow

```
Step 1: Doctor submits registration form
  POST /api/doctors/register
    body: { name, email, phone, category, degree, registrationNumber, ... }
    → duplicate check: email + phone + registrationNumber
    → Doctor.create({ verificationStatus: 'pending', isVerified: false })
    → send admin notification email: "New doctor application awaiting review"
    → return { doctorId }  (no User created yet, no token issued)

Step 2: Doctor sets up login password
  POST /api/doctor-auth/setup-password
    body: { doctorId, email, password }
    → Doctor.findOne({ _id: doctorId, email })  (email must match)
    → check no existing User.linkedDoctorId === doctorId
    → User.create({ email, password, role: 'doctor', linkedDoctorId: doctorId })
    → generateToken(userId, tokenVersion=0, role='doctor', expiry=1h)
    → generateRefreshToken(userId)
    → store refresh hash in Redis
    → return { token, refreshToken, user }

Step 3: Doctor logs in
  POST /api/doctor-auth/login
    body: { email, password }
    → check lockout: Redis key doctor_lockout:{email}
      → if exists: return 423 "Account locked. Try again in 30 minutes."
    → Doctor.findOne({ email })
    → User.findOne({ linkedDoctorId: doctor._id })
    → bcrypt.compare(password, user.password)
    → on failure:
      → increment failure counter in Redis: doctor_fail:{email}, TTL=900s
      → if counter >= 5:
        → Redis.set(doctor_lockout:{email}, '1', TTL=1800s)
        → send lockout email to doctor
      → return 401
    → on success:
      → delete doctor_fail:{email} from Redis
      → if user.twoFactorEnabled:
        → return { requires2FA: true, token: tempToken }  (temp token, 2FA not yet passed)
      → generateToken(userId, tokenVersion, role='doctor', expiry=1h)
      → generateRefreshToken
      → store refresh hash in Redis
      → AuditLog.create({ action: 'doctor_login', userId, doctorId, ip, userAgent })
      → return { token, refreshToken, user: { verificationStatus, isVerified, requires2FA: false } }
```

#### 2.3 verificationStatus State Machine

```
States: pending → under_review → approved
                              → rejected
                              → needs_correction → under_review (on resubmit)

Transitions:
  pending → under_review:
    Trigger: Admin approves Layer 1 (identityStatus: verified)
    Action: verificationStatus = 'under_review'

  under_review → approved:
    Trigger: Admin approves all three layers
    Action: verificationStatus = 'approved', isVerified = true, verifiedAt = now
    Side effect: send approval email to doctor

  under_review → rejected:
    Trigger: Admin rejects any layer
    Action: verificationStatus = 'rejected', verificationNotes = reason
    Side effect: send rejection email with reason

  under_review → needs_correction:
    Trigger: Admin requests corrections
    Action: verificationStatus = 'needs_correction', verificationNotes = correction request
    Side effect: send correction request email

  needs_correction → under_review:
    Trigger: Doctor resubmits documents
    Action: verificationStatus = 'under_review'

  approved → rejected:
    Trigger: Registration expiry or admin revocation
    Action: isVerified = false, verificationStatus = 'rejected'
```

#### 2.4 Access Gating by verificationStatus

```
Route access matrix:
  pending / under_review / needs_correction / rejected:
    ✓ GET /api/doctor-auth/profile (read-only profile)
    ✓ GET /api/doctor-auth/verification-status
    ✓ POST /api/doctor-auth/resubmit-documents
    ✗ GET /api/bookings (blocked)
    ✗ GET /api/patients/* (blocked)
    ✗ GET /api/payouts/* (blocked)
    ✗ POST /api/sessions/* (blocked)

  approved (isVerified: true):
    ✓ All above
    ✓ GET /api/bookings
    ✓ GET /api/doctor-dashboard/*
    ✓ POST /api/sessions/*
    ✓ GET /api/payouts/* (if 2FA configured)
    ✗ Payout endpoints (if 2FA not yet configured)

Middleware: requireVerifiedDoctor
  → if user.role !== 'doctor': pass through
  → Doctor.findById(user.linkedDoctorId).select('verificationStatus isVerified')
  → if verificationStatus !== 'approved' or !isVerified: return 403 with status
```

#### 2.5 Doctor Login Response Structure

```json
{
  "success": true,
  "data": {
    "token": "<1-hour JWT>",
    "refreshToken": "<30-day JWT>",
    "requires2FA": false,
    "user": {
      "id": "<userId>",
      "displayName": "dr_jane_smith_1234",
      "role": "doctor",
      "doctorId": "<doctorId>",
      "doctorName": "Dr. Jane Smith",
      "doctorCategory": "psychologist",
      "isVerified": true,
      "verificationStatus": "approved"
    }
  }
}
```

When `requires2FA: true`, the response omits `refreshToken` and the token is a short-lived (5-min) challenge token only valid for the 2FA verification endpoint.

### 3. Session and Token Design

#### 3.1 Dual-Token Lifecycle

```
Login
  │
  ├── Access Token (JWT, 15 min / 1 hr for doctors)
  │     Stored: browser memory (not localStorage)
  │     Used: Authorization: Bearer <token> on every API call
  │     Validated: signature + tokenVersion on every request
  │
  └── Refresh Token (JWT, 30 days)
        Stored: httpOnly cookie OR secure localStorage
        Used: POST /api/auth/refresh when access token expires
        Validated: signature + Redis hash match
        Rotated: new refresh token issued on every use

Logout
  │
  ├── tokenVersion++ on User document (invalidates all access tokens)
  └── Redis.del(rt:{userId}) (invalidates refresh token)

Password Reset
  │
  └── tokenVersion++ (same effect as logout, all devices)
```

#### 3.2 Multi-Device Session Model

The current architecture uses a single refresh token hash per user (`rt:{userId}`). This means:
- Login on device B overwrites device A's refresh token hash in Redis
- Logout on any device invalidates all devices (via tokenVersion increment)
- This is the MVP model — acceptable for launch

Future per-device model (Production phase):
```
Redis key: rt:{userId}:{deviceId}   (set of hashes)
Selective logout: Redis.del(rt:{userId}:{deviceId})
Global logout: Redis.del all keys matching rt:{userId}:*
```

#### 3.3 Admin 8-Hour Inactivity Timeout

```
protect middleware (admin path):
  → if user.role === 'admin':
    → now = Date.now()
    → lastActive = user.lastActiveAt (from DB)
    → if (now - lastActive) > 8 * 60 * 60 * 1000:
      → return 401 { message: 'Admin session timed out. Please log in again.' }
    → User.findByIdAndUpdate(userId, { lastActiveAt: now })  (async, non-blocking)

Note: lastActiveAt is already present on User model. No schema change needed.
```

#### 3.4 Security Headers on Token Responses

All endpoints that issue tokens (`/login`, `/register`, `/refresh`, `/google`, `/verify-otp`) must set:
```
Cache-Control: no-store
Pragma: no-cache
```

These prevent tokens from being cached by CDNs, proxies, or browser caches.

## Data Models

### User Model — Fields to Add

The existing `User.js` model already has most required fields. The following additions are needed:

```
Already present:
  tokenVersion, lastActiveAt, lastLoginAt, lastLoginIP, lastLoginDevice
  googleId, authMethod, emailVerified, phoneVerified
  twoFactorSecret, twoFactorEnabled
  linkedDoctorId, role

Fields to add:
  (none required for MVP — all fields are present)

Fields to enforce (behavioral, not schema):
  - lastActiveAt: must be updated on every admin request (middleware)
  - tokenVersion: must be embedded in every issued JWT (already done in generateToken)
```

### Doctor Model — Fields to Add

```
Already present:
  verificationStatus, isVerified, verifiedAt, verificationNotes
  identityVerification (3-layer sub-documents)
  credentialVerification, platformApproval
  documents (degreeCertificate, registrationProof, governmentId, panCard, selfiePhoto)
  bankDetails (accountNumber, ifscCode, accountName, panNumber, upiId)
  payoutLedger (totalGross, totalNet, totalCommission, pendingPayout, completedPayout)
  twoFactorSecret, twoFactorEnabled, twoFactorVerified
  registrationNumber, issuingAuthority

Fields to add:
  verificationHistory: [
    {
      status: String,           // the new status set
      adminId: ObjectId,        // ref: User (admin who made the change)
      timestamp: Date,
      notes: String
    }
  ]

  registrationExpiryDate: Date  // for tracking registration renewal
  digilockerVerified: Boolean   // default: false (future DigiLocker integration)

  // Bank details encryption flag
  bankDetailsEncrypted: Boolean  // default: false, set to true after encryption migration
```

**Bank details encryption**: `bankDetails.accountNumber` and `bankDetails.ifscCode` are stored as AES-256-GCM encrypted strings using the existing `encrypt.js` utility. Format: `iv(hex):tag(hex):ciphertext(hex)`. Decryption happens only in the payout processing function.

### Booking Model — Fields to Add

```
Already present:
  paymentStatus, paymentId, invoiceId, amount, currency
  status, userId, doctorId, date, time, duration, mode
  cancelledBy, cancellationReason, cancelledAt

Fields to add:
  razorpayOrderId: String   // Razorpay order ID, stored at order creation
  couponCode: String        // applied coupon code (for audit)
  discountAmount: Number    // validated server-side discount
  gstAmount: Number         // 18% GST component
  totalAmount: Number       // final amount charged (after discount + GST)
  paymentFailureCount: Number  // default: 0, incremented on payment.failed webhook
  paymentAbuseFlagged: Boolean // default: false, set when failureCount >= 3
```

### New Payout Model

```javascript
// models/Payout.js
{
  doctorId: ObjectId,           // ref: Doctor
  adminId: ObjectId,            // ref: User (admin who approved)
  amount: Number,               // net payout amount in INR
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  initiatedAt: Date,
  processedAt: Date,
  completedAt: Date,
  failureReason: String,

  // Snapshot of bank details at time of payout (encrypted)
  bankDetailsSnapshot: {
    accountNumber: String,      // AES-256-GCM encrypted
    ifscCode: String,           // AES-256-GCM encrypted
    accountName: String,        // plaintext (not sensitive)
    upiId: String,              // plaintext
    panNumber: String           // plaintext (required for TDS)
  },

  // Payout period
  periodStart: Date,
  periodEnd: Date,

  // Bookings included in this payout
  bookingIds: [ObjectId],

  // TDS
  tdsDeducted: Number,          // default: 0
  tdsRate: Number,              // default: 0 (10% when annual earnings > 50,000)

  // Audit
  notes: String,
  createdAt: Date,
  updatedAt: Date
}

Indexes:
  { doctorId: 1, status: 1 }
  { status: 1, initiatedAt: -1 }
  { createdAt: -1 }
```

### AuditLog Model — No Schema Changes Needed

The existing schema (`userId, action, resource, resourceId, ipAddress, userAgent, metadata`) is sufficient. The `metadata` Mixed field carries event-specific data.

Required action strings for this architecture:
```
Auth:
  'login', 'logout', 'password_reset', 'google_auth', 'phone_otp_verified'
  'SUSPICIOUS_TOKEN_REUSE', 'doctor_login', 'admin_login'
  'doctor_login_lockout', '2fa_enabled', '2fa_disabled'

Doctor Verification:
  'verify_doctor_identity', 'verify_doctor_credentials', 'approve_doctor'
  'reject_doctor', 'needs_correction_doctor', 'doctor_document_accessed'
  'doctor_registration_expired'

Payment:
  'payment_order_created', 'payment_verified', 'payment_webhook_processed'
  'refund_initiated', 'refund_processed', 'payment_abuse_flag'

Payout:
  'payout_requested', 'payout_approved', 'payout_completed', 'payout_failed'
  'payout_ledger_updated'

Admin:
  'admin_reauthenticated', 'bulk_export', 'signed_url_generated'
```

### Redis Key Namespace Summary

```
rt:{userId}                    Refresh token SHA-256 hash          TTL: 30 days
otp:{phone}                    Phone OTP value                     TTL: 10 min
otp_rate:{phone}               OTP request counter                 TTL: 15 min
doctor_fail:{email}            Doctor login failure counter        TTL: 15 min
doctor_lockout:{email}         Doctor lockout flag                 TTL: 30 min
admin_active:{userId}          Admin last active timestamp         TTL: 8 hours
payment_fail:{bookingId}       Payment failure counter             TTL: 24 hours
reconcile_lock                 Monthly reconciliation mutex        TTL: 1 hour
```

## Doctor Verification System Design

### Three-Layer Sequential Gate Logic

```
Layer 1: Identity Verification
  Required documents:
    - Government-issued photo ID (Aadhaar preferred, passport acceptable)
    - PAN card (required for payout TDS compliance)
    - Live selfie photo
    - Phone number (OTP-verified: phoneVerified: true)
    - Email address (OTP-verified: emailVerified: true)

  Admin review actions:
    - Approve Layer 1 → identityVerification.identityStatus = 'verified'
                      → verificationStatus = 'under_review'
                      → append to verificationHistory
    - Reject Layer 1  → identityVerification.identityStatus = 'rejected'
                      → verificationStatus = 'rejected'
                      → send rejection email with reason

  Gate: Doctor cannot submit Layer 2 documents until Layer 1 is approved.

Layer 2: Credential Verification
  Required documents:
    - Degree certificate (RCI-recognized for counselors/psychologists, NMC for psychiatrists)
    - State council registration certificate
    - Registration number (stored as registrationNumber, used for cross-reference)
    - registrationExpiryDate (if applicable)

  Admin review actions:
    - Approve Layer 2 → credentialVerification.credentialStatus = 'verified'
                      → append to verificationHistory
    - Reject Layer 2  → credentialVerification.credentialStatus = 'rejected'
                      → verificationStatus = 'rejected'
                      → send rejection email

  Gate: Doctor cannot receive platform approval until Layer 2 is approved.

Layer 3: Platform Approval
  This is a business judgment layer, not a document check.
  Admin reviews:
    - Profile completeness (bio, photo, specializations, availability, session fees)
    - Overall application quality
    - Any red flags from Layers 1 and 2

  Admin review actions:
    - Approve → platformApproval.adminReviewed = true
              → platformApproval.approvedBy = adminId
              → verificationStatus = 'approved'
              → isVerified = true
              → verifiedAt = now
              → send approval email to doctor
              → append to verificationHistory
    - Reject  → verificationStatus = 'rejected'
              → send rejection email
    - Request corrections → verificationStatus = 'needs_correction'
                          → send correction request email
```

### verificationHistory Array Schema

Each entry appended on every status change:
```json
{
  "status": "under_review",
  "adminId": "<ObjectId>",
  "timestamp": "2024-01-15T10:30:00Z",
  "notes": "Layer 1 identity documents verified. Proceeding to credential review."
}
```

The array is append-only. No entry is ever modified or deleted. This provides a complete audit trail of the doctor's verification journey.

### Document Storage Design

```
Cloudinary configuration:
  folder: doctor-documents/{doctorId}/
  access_mode: authenticated
  resource_type: raw (for PDFs) or image (for photos)

Upload flow:
  1. File arrives at POST /api/doctors/upload-document
  2. Magic-byte validation (file-type library) — reject if MIME mismatch
  3. ClamAV scan (or VirusTotal API) — reject and quarantine if malware detected
  4. Upload to Cloudinary with access_mode: authenticated
  5. Store Cloudinary public_id (not URL) in Doctor.documents.{fieldName}
  6. Log to AuditLog: action='document_uploaded', doctorId, fieldName

Signed URL generation (admin document review):
  1. Admin requests document: GET /api/admin/doctors/{doctorId}/documents/{fieldName}
  2. Require admin re-authentication (2FA code in X-2FA-Token header)
  3. cloudinary.utils.private_download_url(public_id, format, { expires_at: now + 900 })
     → generates signed URL valid for 15 minutes
  4. Log to AuditLog: action='doctor_document_accessed', adminId, doctorId, fieldName
  5. Return signed URL — never return raw Cloudinary storage URL

Raw Cloudinary URLs are NEVER returned in any API response.
```

### Admin Notification Triggers

```
1. New doctor application submitted:
   → Email to ADMIN_EMAIL: "New doctor application: {name}, {category}"
   → Include: doctorId, registration number, submission timestamp

2. 48-hour stale application alert (cron job, runs every 6 hours):
   → Query: Doctor.find({ verificationStatus: { $in: ['pending', 'under_review'] },
                          updatedAt: { $lt: now - 48h } })
   → Email to ADMIN_EMAIL: "Stale applications requiring review: {count}"

3. Doctor approved:
   → Email to doctor: "Your MindGuard Care application has been approved"
   → Include: next steps (set up 2FA, configure availability, bank details)

4. Doctor rejected:
   → Email to doctor: "Your application requires attention"
   → Include: specific rejection reason from verificationNotes

5. Registration expiry (cron job, runs daily at 02:00 IST):
   → Query: Doctor.find({ registrationExpiryDate: { $lte: now }, isVerified: true })
   → For each: isVerified = false, append to verificationHistory
   → Email to doctor: "Your registration has expired — please renew"
   → Email to admin: "Doctor registration expired: {name}"
```

### Verified Badge Display Logic

The frontend displays the verified badge on a doctor's listing and profile card only when ALL three conditions are true:
1. `doctor.isVerified === true`
2. `doctor.verificationStatus === 'approved'`
3. `doctor.registrationExpiryDate` is null OR `doctor.registrationExpiryDate > now`

The backend enforces this in the doctor listing query — expired doctors are excluded from search results even if `isVerified` has not yet been updated by the cron job.

### DigiLocker Integration Design (Future Phase)

**Why MVP uses manual-only flow**: DigiLocker OAuth requires a registered organization account with NIC, a production callback URL, and integration testing. This is a 2-4 week integration effort that is not on the critical path for launch.

**Future DigiLocker OAuth 2.0 flow**:
```
1. Doctor clicks "Verify with DigiLocker" on registration form
2. Frontend redirects to DigiLocker OAuth URL with:
   client_id, redirect_uri, response_type=code, scope=aadhaar,pan,degree
3. Doctor authorizes MindGuard on DigiLocker
4. DigiLocker redirects to /api/digilocker/callback?code={code}
5. Backend exchanges code for access token
6. Backend fetches digitally signed XML documents from DigiLocker API
7. Backend verifies XML signature against NIC public key
8. Auto-approve relevant sub-checks:
   - Aadhaar XML verified → identityVerification.aadhaarSubmitted = true, digilockerVerified = true
   - PAN data verified → identityVerification.panSubmitted = true
   - Degree certificate (ABC) → credentialVerification.degreeVerified = true
9. Items NOT auto-approved via DigiLocker:
   - Council registration certificates (RCI/NMC not yet on DigiLocker)
   - Live selfie (requires face-match service)
   - Layer 3 platform approval (business judgment)
```

**digilockerVerified flag placement**: On the Doctor document, as a top-level boolean field. Also as sub-field flags on `identityVerification` and `credentialVerification` sub-documents to distinguish DigiLocker-verified items from manually reviewed items in the audit trail.

**Raw Aadhaar number**: Never stored. Only the digitally signed XML is processed and discarded after verification. The verification result (verified: true/false) is stored, not the document content.

## Payment System Design

### Booking-Linked Payment Flow

```
1. Patient books session
   POST /api/bookings
   → Booking.create({ status: 'upcoming', paymentStatus: 'pending' })
   → invoiceId = 'INV-{timestamp}-{random4}' (assigned at creation)
   → return { bookingId, invoiceId }

2. Patient initiates payment
   POST /api/payments/create-order
   body: { bookingId, couponCode? }
   → Booking.findOne({ _id: bookingId, userId, status: 'upcoming' })
   → if paymentStatus === 'paid': return { alreadyPaid: true }
   → server-side coupon validation (see below)
   → amount = round((booking.amount - validatedDiscount) * 1.18)
   → razorpay.orders.create({ amount: amount * 100, currency: 'INR', receipt: invoiceId })
   → Booking.findByIdAndUpdate(bookingId, { razorpayOrderId: order.id, discountAmount, gstAmount, totalAmount })
   → AuditLog: action='payment_order_created'
   → return { orderId, amount, currency, keyId }

3. Patient completes payment on Razorpay checkout
   (client-side: Razorpay.js handles card/UPI/netbanking)

4. Client-side verification (immediate confirmation)
   POST /api/payments/verify
   body: { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature }
   → HMAC-SHA256 verify: body = "{orderId}|{paymentId}", key = RAZORPAY_KEY_SECRET
   → if signature mismatch: return 400, do NOT mark as paid
   → atomic update: Booking.findOneAndUpdate({ _id: bookingId, paymentStatus: { $ne: 'paid' } },
                                              { paymentStatus: 'paid', paymentId })
   → atomic ledger update (same operation or immediate follow-up):
     Doctor.findByIdAndUpdate(doctorId, { $inc: { payoutLedger.totalGross: amount,
                                                   payoutLedger.totalNet: net,
                                                   payoutLedger.totalCommission: commission,
                                                   payoutLedger.pendingPayout: net } })
   → AuditLog: action='payment_verified'
   → return { success: true }

5. Webhook confirmation (secondary path, handles async payment methods)
   POST /api/payments/webhook
   → HMAC-SHA256 verify webhook signature (RAZORPAY_WEBHOOK_SECRET)
   → idempotency check: AuditLog.findOne({ action: 'payment_webhook_processed', 'metadata.paymentId' })
   → if duplicate: return 200 (skip processing)
   → handle event: payment.authorized / payment.captured / refund.processed / payment.failed
   → AuditLog: action='payment_webhook_processed'
```

### Amount Calculation Formula

```
baseAmount = booking.amount  (session fee in INR, set at booking creation)

Server-side coupon validation:
  if coupon.discountType === 'percentage':
    discount = round(baseAmount * (coupon.discountValue / 100))
  else:  // flat
    discount = min(coupon.discountValue, baseAmount)

discountedAmount = max(0, baseAmount - discount)
gstAmount = round(discountedAmount * 0.18)
totalAmount = discountedAmount + gstAmount  // = round(discountedAmount * 1.18)
razorpayAmount = totalAmount * 100  // paise

Ledger split (on totalAmount, NOT on discountedAmount):
  net = round(booking.amount * 0.80)        // 80% of original session fee
  commission = round(booking.amount * 0.20) // 20% of original session fee
  (GST is collected from patient but remitted to government — not part of doctor's net)
```

### Payment Verification: HMAC-SHA256

```
Signature verification:
  body = razorpay_order_id + "|" + razorpay_payment_id
  expectedSig = HMAC-SHA256(body, RAZORPAY_KEY_SECRET).hexdigest()
  if expectedSig !== razorpay_signature: reject

Webhook signature verification:
  body = JSON.stringify(req.body)  (raw body, before JSON parsing)
  expectedSig = HMAC-SHA256(body, RAZORPAY_WEBHOOK_SECRET).hexdigest()
  if req.headers['x-razorpay-signature'] !== expectedSig: return 400

IMPORTANT: Webhook endpoint must use express.raw() middleware (not express.json())
to receive the raw body for signature verification. The raw body must be preserved
before JSON parsing.
```

### Webhook Processing

```
Events handled:
  payment.authorized:
    → idempotency check
    → mark booking paid (if not already)
    → update payout ledger
    → log to AuditLog

  payment.captured:
    → same as payment.authorized (idempotency prevents double-processing)

  payment.failed:
    → Booking.findByIdAndUpdate(bookingId, { paymentStatus: 'failed' })
    → increment Redis counter: payment_fail:{bookingId}
    → if counter >= 3:
      → Booking.findByIdAndUpdate(bookingId, { paymentAbuseFlagged: true })
      → AuditLog: action='payment_abuse_flag'
      → alert admin email

  refund.processed:
    → Booking.findOneAndUpdate({ paymentId }, { paymentStatus: 'refunded', status: 'cancelled' })
    → reverse payout ledger: $inc all fields by negative amounts
    → notify patient: in-app notification + email
    → AuditLog: action='refund_processed'

Idempotency implementation:
  Before processing any payment.authorized or payment.captured event:
    existing = AuditLog.findOne({
      action: 'payment_webhook_processed',
      'metadata.paymentId': payment.id
    })
    if existing: return res.json({ success: true })  // skip, already processed
```

### Atomic Payout Ledger Update

The ledger update must be atomic with the booking status update to prevent inconsistency if the server crashes between the two operations.

```
Implementation using MongoDB session (transaction):
  session.startTransaction()
  try:
    await Booking.findOneAndUpdate(
      { _id: bookingId, paymentStatus: { $ne: 'paid' } },
      { paymentStatus: 'paid', paymentId },
      { session }
    )
    await Doctor.findByIdAndUpdate(
      doctorId,
      { $inc: { 'payoutLedger.totalGross': amount,
                'payoutLedger.totalNet': net,
                'payoutLedger.totalCommission': commission,
                'payoutLedger.pendingPayout': net } },
      { session }
    )
    await session.commitTransaction()
  catch:
    await session.abortTransaction()
    throw

Note: MongoDB transactions require a replica set. For single-node dev environments,
use the non-transactional approach with idempotency guards (already implemented via
the $ne: 'paid' condition on the booking update).
```

### Refund Flow

```
Eligibility check:
  booking.date + booking.time → sessionDateTime
  if (sessionDateTime - now) < 2 hours: return 400 "Refund window has passed"
  if booking.paymentStatus !== 'paid': return 400 "Booking is not paid"

Refund initiation:
  POST /api/payments/refund
  body: { bookingId }
  → eligibility check
  → razorpay.payments.refund(booking.paymentId, { amount: booking.totalAmount * 100 })
  → Booking.findByIdAndUpdate(bookingId, { paymentStatus: 'refund_pending', status: 'cancelled' })
  → AuditLog: action='refund_initiated'
  → return { success: true, message: 'Refund initiated. 5-7 business days.' }

Refund confirmation (via webhook refund.processed):
  → Booking.findOneAndUpdate({ paymentId }, { paymentStatus: 'refunded' })
  → reverse payout ledger
  → notify patient
  → AuditLog: action='refund_processed'

Partial refund (within 2 hours — 50% policy):
  → amount = round(booking.totalAmount * 0.5)
  → razorpay.payments.refund(paymentId, { amount: amount * 100 })
  → Booking.findByIdAndUpdate(bookingId, { paymentStatus: 'partial_refund' })
  → reverse 50% of ledger entries
```

### Invoice Generation

```
Invoice fields:
  - invoiceId (assigned at booking creation: INV-{timestamp}-{random4})
  - bookingId
  - patientDisplayName (anonymized — display name, not real name)
  - doctorName
  - sessionDate, sessionTime, sessionDuration, sessionMode
  - sessionFee (base amount before discount)
  - discountAmount, couponCode (if applied)
  - discountedAmount
  - gstAmount (18% GST)
  - totalAmount
  - paymentId (Razorpay payment ID)
  - paymentTimestamp
  - platformName: "MindGuard Care"
  - platformGSTIN: (to be configured)

Storage: Generated as PDF using pdfGenerator.js, stored in Cloudinary (invoices/ folder)
Retrieval: GET /api/bookings/{bookingId}/invoice → return signed URL (15-min TTL)
```

## Payout System Design

### Payout Request → Approval → Processing → Completion Flow

```
1. Doctor requests payout
   POST /api/payouts/request
   → require2FA (doctor must have 2FA configured)
   → Doctor.findById(linkedDoctorId)
   → checks:
     a. verificationStatus === 'approved'
     b. pendingPayout > 0
     c. pendingPayout >= 500 (minimum threshold)
     d. bankDetails.accountNumber OR bankDetails.upiId configured
     e. bankDetails.panNumber present (TDS compliance)
   → Doctor.findByIdAndUpdate(doctorId, { payoutStatus: 'requested' })
   → Payout.create({ doctorId, amount: pendingPayout, status: 'pending',
                     bankDetailsSnapshot: encryptedSnapshot, initiatedAt: now })
   → AuditLog: action='payout_requested'
   → notify admin email: "Payout request from Dr. {name}: ₹{amount}"

2. Admin approves payout
   POST /api/admin/payouts/{payoutId}/approve
   → require admin re-authentication (X-2FA-Token or password confirmation)
   → Payout.findByIdAndUpdate(payoutId, { status: 'processing', adminId, processedAt: now })
   → AuditLog: action='payout_approved', adminId, doctorId, amount

3. Payout processing (manual bank transfer or Razorpay Payouts API)
   MVP: Admin manually initiates NEFT/UPI transfer using decrypted bank details
   Advanced: Razorpay Payouts API (automated)

   Decrypt bank details at processing time only:
   → decrypt(payout.bankDetailsSnapshot.accountNumber)
   → decrypt(payout.bankDetailsSnapshot.ifscCode)
   → use for transfer, then discard decrypted values (never log or store)

4. Payout completion
   POST /api/admin/payouts/{payoutId}/complete
   body: { transactionReference }
   → Payout.findByIdAndUpdate(payoutId, { status: 'completed', completedAt: now, transactionReference })
   → Doctor.findByIdAndUpdate(doctorId, {
       $inc: { 'payoutLedger.pendingPayout': -amount,
               'payoutLedger.completedPayout': amount },
       $set: { 'payoutLedger.lastPayoutDate': now,
               'payoutLedger.lastPayoutAmount': amount,
               payoutStatus: 'paid' }
     })
   → AuditLog: action='payout_completed'
   → send payout statement email to doctor
```

### Monthly Payout Cycle

```
Cron job: runs on 7th of each month at 09:00 IST
  → query all doctors with:
    verificationStatus: 'approved'
    pendingPayout >= 500
    payoutStatus: 'pending'
  → for each doctor:
    → create Payout record (status: 'pending')
    → set Doctor.payoutStatus = 'requested'
    → notify admin: batch payout list
  → admin reviews and approves each payout
  → admin processes transfers
  → admin marks each payout as completed

Note: The cron job creates payout records but does NOT automatically transfer money.
All transfers require admin approval in the MVP phase.
```

### Bank Details Encryption

```
Encryption: AES-256-GCM (existing encrypt.js utility)
Key source: ENCRYPTION_KEY env var (32 bytes / 64 hex chars)
Key derivation: SHA-256 of ENCRYPTION_KEY string if not 64 hex chars

Fields encrypted:
  Doctor.bankDetails.accountNumber
  Doctor.bankDetails.ifscCode
  Payout.bankDetailsSnapshot.accountNumber
  Payout.bankDetailsSnapshot.ifscCode

Fields NOT encrypted (not sensitive enough to warrant encryption overhead):
  bankDetails.accountName
  bankDetails.panNumber
  bankDetails.upiId

Encryption format: "{iv_hex}:{tag_hex}:{ciphertext_hex}"
Decryption: only in payout processing function, result used immediately and not stored

Key management:
  - ENCRYPTION_KEY stored in environment variables only
  - Never committed to source control
  - Rotated annually or on suspected compromise
  - Key rotation requires re-encrypting all stored bank details (migration script)
```

### Refund-After-Payout Handling

When a booking is refunded after the payout for that booking has already been processed:

```
1. Refund webhook received (refund.processed)
2. Reverse payout ledger entries:
   Doctor.findByIdAndUpdate(doctorId, {
     $inc: { 'payoutLedger.totalGross': -amount,
             'payoutLedger.totalNet': -net,
             'payoutLedger.totalCommission': -commission,
             'payoutLedger.pendingPayout': -net }  // may go negative
   })
3. If pendingPayout goes negative, it represents a debt to be deducted from next payout
4. Next payout cycle: payout amount = pendingPayout (which accounts for the deduction)
5. AuditLog: action='payout_ledger_updated', trigger='refund_after_payout'

Note: We do NOT attempt to reverse a completed bank transfer. The deduction is
carried forward to the next cycle. This is the standard practice for payment platforms.
```

## Security Controls Design

### Duplicate Doctor Detection

```
At POST /api/doctors/register:
  1. Check email uniqueness: Doctor.findOne({ email })
  2. Check phone uniqueness: Doctor.findOne({ phone })
  3. Check registration number uniqueness: Doctor.findOne({ registrationNumber })

  If 2 or more fields match an existing doctor:
    → flag for admin review (do not auto-reject)
    → Doctor.create({ ..., duplicateFlag: true, duplicateMatchFields: ['email', 'phone'] })
    → notify admin: "Potential duplicate registration detected"
    → return 201 with warning (doctor can still proceed, admin reviews)

  If only 1 field matches:
    → return 400 with specific field error
    → "An account with this email already exists"
    → "An account with this phone number already exists"
    → "This registration number is already registered"
```

### Document Upload Security

```
Upload pipeline (in order):
  1. Multer: receive file, store in memory (not disk)
  2. Magic-byte validation:
     → import { fileTypeFromBuffer } from 'file-type'
     → allowedTypes: ['image/jpeg', 'image/png', 'application/pdf']
     → if fileType.mime !== req.headers['content-type']: reject 400
  3. ClamAV scan:
     → clamscan.scanBuffer(buffer)
     → if infected: reject 400, log to AuditLog: action='malware_detected'
     → quarantine: store in separate Cloudinary folder (quarantine/) for admin review
  4. Cloudinary upload:
     → cloudinary.uploader.upload_stream({ folder: 'doctor-documents/{doctorId}',
                                            access_mode: 'authenticated',
                                            resource_type: 'auto' })
  5. Store public_id (not URL) in Doctor.documents.{fieldName}
  6. AuditLog: action='document_uploaded'
```

### Webhook Security

```
Razorpay webhook endpoint: POST /api/payments/webhook

Security layers:
  1. HMAC-SHA256 signature verification (see Payment System Design)
  2. Idempotency via AuditLog (see Payment System Design)
  3. IP allowlist (optional, Razorpay publishes their webhook IP ranges)
  4. Rate limiting: max 100 webhook requests per minute (WAF layer)

On invalid signature:
  → return 400 { success: false, message: 'Invalid webhook signature' }
  → AuditLog: action='webhook_invalid_signature', metadata: { ip, userAgent }
  → alert admin email: "Invalid webhook signature received"
```

### Payment Abuse Detection

```
Redis counter: payment_fail:{bookingId}
  → incremented on payment.failed webhook
  → TTL: 24 hours

Threshold: 3 failures
  → Booking.findByIdAndUpdate(bookingId, { paymentAbuseFlagged: true })
  → AuditLog: action='payment_abuse_flag', metadata: { bookingId, failures, paymentId }
  → alert admin email: "Payment abuse detected for booking {bookingId}"
  → block further payment attempts for this booking (check paymentAbuseFlagged in createOrder)
```

### Monthly Reconciliation

```
Cron job: runs on 1st of each month at 03:00 IST
  1. Query MongoDB: sum of all Booking.totalAmount where paymentStatus='paid'
     and createdAt in previous month
  2. Query Razorpay API: sum of all captured payments for the same period
     → razorpay.payments.all({ from: periodStart, to: periodEnd, count: 100 })
     → paginate through all results
  3. Compare sums
  4. If discrepancy > INR 100:
     → AuditLog: action='reconciliation_discrepancy', metadata: { mongoSum, razorpaySum, diff }
     → alert admin email: "Reconciliation discrepancy: ₹{diff}"
  5. If sums match:
     → AuditLog: action='reconciliation_passed', metadata: { period, amount }
```

### AuditLog Append-Only Enforcement

```
Schema enforcement:
  - No update operations on AuditLog collection
  - No delete operations on AuditLog collection
  - MongoDB role: AuditLog collection user has insert + read only (no update/delete)

Application enforcement:
  - AuditLog.create() only — never findByIdAndUpdate or deleteOne
  - No admin endpoint exposes AuditLog modification

Retention:
  - Minimum 2 years
  - TTL index: { createdAt: 1 }, expireAfterSeconds: 63072000 (2 years)
  - For financial records (payment events): retain 7 years (override TTL for these)

Admin re-authentication requirement:
  Sensitive actions requiring re-auth:
    - POST /api/admin/payouts/{id}/approve
    - POST /api/admin/doctors/{id}/approve
    - POST /api/admin/doctors/{id}/reject
    - POST /api/admin/export/bulk

  Re-auth mechanism:
    → require X-2FA-Token header with valid TOTP code
    → OR require X-Admin-Password header with current password (bcrypt verify)
    → Log to AuditLog: action='admin_reauthenticated'
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Display Name and Password Validation

*For any* string submitted as a display name, the registration endpoint SHALL accept it if and only if it matches `/^[a-z0-9_]{3,30}$/`, and SHALL accept a password if and only if its length is at least 6 characters.

**Validates: Requirements 1.2**

### Property 2: Registration Uniqueness Enforcement

*For any* set of user registrations, no two successfully registered users SHALL share the same display name, email address, or phone number. When a duplicate is detected, the error response SHALL identify the specific duplicated field.

**Validates: Requirements 1.3**

### Property 3: tokenVersion Invalidation

*For any* user, after a logout or password reset increments `tokenVersion`, all previously issued JWTs for that user SHALL be rejected with a 401 response by the protect middleware, regardless of whether the JWT's signature is valid.

**Validates: Requirements 1.15, 1.16, 1.17, 4.3, 4.4, 4.5**

### Property 4: OTP Generation and Storage

*For any* valid phone number, a generated OTP SHALL be exactly 6 numeric digits, SHALL be stored in Redis under key `otp:{phone}` with a TTL between 595 and 600 seconds, and SHALL be deleted from Redis after a single successful verification.

**Validates: Requirements 1.11, 1.13**

### Property 5: OTP Rate Limiting

*For any* phone number, after 3 OTP requests within a 15-minute window, all subsequent requests within that window SHALL return HTTP 429 with a Retry-After header.

**Validates: Requirements 1.14**

### Property 6: Doctor Login Response Completeness

*For any* successful doctor login, the response SHALL contain `verificationStatus` and `isVerified` fields reflecting the current state of the Doctor document at login time.

**Validates: Requirements 2.4**

### Property 7: Doctor Login Lockout

*For any* doctor email address, after 5 consecutive failed login attempts within a 15-minute window, all subsequent login attempts for that email SHALL return HTTP 423 for 30 minutes, and a lockout notification email SHALL be sent.

**Validates: Requirements 2.7**

### Property 8: Refresh Token Hash Round-Trip

*For any* issued refresh token, the SHA-256 hash of that token SHALL be findable in Redis under key `rt:{userId}` with a TTL greater than 0. After the token is used once (rotation), the same token SHALL not be accepted again.

**Validates: Requirements 4.6, 4.7**

### Property 9: verificationHistory Append-Only Growth

*For any* sequence of N admin verification actions on a Doctor document, the `verificationHistory` array SHALL have exactly N entries, each containing `status`, `adminId`, `timestamp`, and `notes`, and no existing entry SHALL be modified.

**Validates: Requirements 5.9**

### Property 10: Payment Amount Calculation

*For any* booking amount (in INR) and any validated discount amount, the Razorpay order amount in paise SHALL equal `round((bookingAmount - discount) * 1.18) * 100`, and the server SHALL recalculate the discount from the coupon record rather than trusting the client-supplied value.

**Validates: Requirements 7.3, 7.4**

### Property 11: Payment Signature Rejection

*For any* payment verification request where the HMAC-SHA256 signature computed from `razorpay_order_id + "|" + razorpay_payment_id` does not match `razorpay_signature`, the system SHALL return HTTP 400 and SHALL NOT update the booking's `paymentStatus` to `paid`.

**Validates: Requirements 7.5**

### Property 12: Payout Ledger Invariant

*For any* booking payment confirmation, the doctor's payout ledger SHALL satisfy: `totalGross += bookingAmount`, `totalNet += round(bookingAmount * 0.80)`, `totalCommission += round(bookingAmount * 0.20)`, `pendingPayout += round(bookingAmount * 0.80)`. The sum `totalNet + totalCommission` SHALL equal `totalGross` for all completed payments.

**Validates: Requirements 7.7, 8.1**

### Property 13: Bank Details Encryption Round-Trip

*For any* bank account number or IFSC code, `decrypt(encrypt(value))` SHALL return the original value, and the value stored in the database SHALL not be the plaintext original.

**Validates: Requirements 8.4**

### Property 14: Webhook Idempotency

*For any* Razorpay `payment.authorized` or `payment.captured` webhook event, processing the same event twice (same `paymentId`) SHALL result in the same final state as processing it once — the booking SHALL be marked paid exactly once and the payout ledger SHALL be incremented exactly once.

**Validates: Requirements 7.6, 9.7**

### Property 15: Webhook Signature Enforcement

*For any* incoming webhook request where the HMAC-SHA256 signature does not match the `x-razorpay-signature` header, the system SHALL return HTTP 400 and SHALL NOT process the event.

**Validates: Requirements 9.6**

## Error Handling

### Auth Errors

| Scenario | HTTP Status | Response |
|---|---|---|
| Missing token | 401 | "Not authorized — no token provided" |
| Invalid JWT signature | 401 | "Not authorized — invalid token" |
| tokenVersion mismatch | 401 | "Session expired. Please log in again." |
| User not found in DB | 401 | "User not found" |
| Invalid 2FA token | 401 | "Invalid 2FA token" |
| Admin session timed out | 401 | "Admin session timed out. Please log in again." |
| Wrong password | 401 | "Invalid credentials" |
| Doctor account locked | 423 | "Account locked. Try again in 30 minutes." |
| OTP expired or invalid | 400 | "OTP invalid or expired" |
| OTP rate limit exceeded | 429 | "Too many OTP requests. Retry after {seconds}s." |
| Duplicate display name | 400 | "Display name already taken." |
| Duplicate email | 400 | "An account with this email already exists." |
| Duplicate phone | 400 | "An account with this phone number already exists." |
| Google OAuth not configured | 503 | "Google OAuth not configured." |
| Invalid Google token | 401 | "Google authentication failed: {reason}" |

### Doctor Verification Errors

| Scenario | HTTP Status | Response |
|---|---|---|
| Doctor not found | 404 | "Doctor not found" |
| Password already set | 400 | "Password already set. Please login." |
| Verification not approved | 403 | "Access restricted. Verification status: {status}" |
| 2FA not configured (approved doctor) | 403 | "2FA is required for verified doctors." |
| Document MIME mismatch | 400 | "File type not allowed. Upload PDF, JPG, or PNG." |
| Document malware detected | 400 | "File failed security scan. Upload rejected." |

### Payment Errors

| Scenario | HTTP Status | Response |
|---|---|---|
| Booking not found | 404 | "Booking not found" |
| Booking already paid | 200 | "{ alreadyPaid: true }" |
| Booking not in upcoming status | 400 | "Payment not allowed for this booking status." |
| Invalid coupon | 400 | "Invalid or expired coupon code" |
| Coupon usage limit reached | 400 | "Coupon usage limit reached" |
| Payment signature mismatch | 400 | "Payment verification failed" |
| Invalid webhook signature | 400 | "Invalid webhook signature" |
| Refund window passed | 400 | "Refund window has passed (must be >2 hours before session)" |

### Payout Errors

| Scenario | HTTP Status | Response |
|---|---|---|
| Doctor not approved | 403 | "Payout requires approved verification status." |
| No pending payout | 400 | "No pending payout balance." |
| Below minimum threshold | 400 | "Minimum payout amount is ₹500." |
| Bank details not configured | 400 | "Please configure bank details or UPI ID before requesting payout." |
| PAN not provided | 400 | "PAN number required for payout processing." |

### Error Response Format

All errors follow the standard format:
```json
{
  "success": false,
  "message": "Human-readable error description"
}
```

Validation errors may include an additional `field` property identifying the specific field that failed.

## Testing Strategy

### Dual Testing Approach

This feature uses both unit/example-based tests and property-based tests. The auth and payment logic contains pure functions (token generation, HMAC verification, amount calculation, encryption) that are well-suited to property-based testing. Infrastructure concerns (Razorpay API calls, Cloudinary uploads, email delivery) use example-based integration tests.

### Property-Based Testing

**Library**: `fast-check` (JavaScript/Node.js)
**Minimum iterations**: 100 per property test
**Tag format**: `// Feature: mindguard-auth-trust-architecture, Property {N}: {property_text}`

Properties to implement as automated tests:

| Property | Test Target | fast-check Arbitraries |
|---|---|---|
| P1: Display name validation | `validateDisplayName(str)` | `fc.string()`, `fc.integer()` |
| P2: Registration uniqueness | `register()` endpoint | `fc.record({ displayName, email, phone })` |
| P3: tokenVersion invalidation | `protect` middleware | `fc.integer()` for tokenVersion |
| P4: OTP generation | `generateOTP()`, Redis mock | `fc.string()` for phone |
| P5: OTP rate limiting | `sendPhoneOTP()` | `fc.string()` for phone |
| P6: Doctor login response | `doctorLogin()` | `fc.record()` for doctor states |
| P7: Doctor lockout | `doctorLogin()` | `fc.string()` for email |
| P8: Refresh token round-trip | `refreshToken()` | `fc.string()` for userId |
| P9: verificationHistory growth | `verifyDoctor()` | `fc.array()` of admin actions |
| P10: Amount calculation | `calculateOrderAmount()` | `fc.integer({ min: 100, max: 100000 })` |
| P11: Signature rejection | `verifyPayment()` | `fc.string()` for tampered signatures |
| P12: Ledger invariant | `updatePayoutLedger()` | `fc.integer({ min: 100 })` for amounts |
| P13: Encryption round-trip | `encrypt()`, `decrypt()` | `fc.string()` for bank details |
| P14: Webhook idempotency | `razorpayBookingWebhook()` | `fc.string()` for paymentId |
| P15: Webhook signature | `razorpayBookingWebhook()` | `fc.string()` for tampered body |

### Unit / Example-Based Tests

Focus on:
- Specific login flows (email, Google, phone OTP) with concrete fixtures
- Doctor registration → setup-password → login sequence
- Three-layer verification state machine transitions
- Refund eligibility boundary (exactly 2 hours before session)
- Payout minimum threshold (INR 499 rejected, INR 500 accepted)
- Admin 8-hour inactivity timeout boundary

### Integration Tests

Focus on (1-3 examples each, not property-based):
- Razorpay order creation with real/mock Razorpay client
- Cloudinary signed URL generation
- Twilio OTP delivery (mock Twilio in CI)
- Email notification delivery (mock nodemailer in CI)
- MongoDB transaction atomicity for payment + ledger update
- Redis TTL correctness for OTP and refresh token storage

### Test Configuration

```javascript
// fast-check configuration
fc.configureGlobal({ numRuns: 100, verbose: true });

// Example property test structure:
test('P10: Amount calculation', () => {
  // Feature: mindguard-auth-trust-architecture, Property 10: Payment amount calculation
  fc.assert(
    fc.property(
      fc.integer({ min: 100, max: 100000 }),  // booking amount
      fc.integer({ min: 0, max: 50000 }),      // discount
      (amount, discount) => {
        const validDiscount = Math.min(discount, amount);
        const expected = Math.round((amount - validDiscount) * 1.18);
        const result = calculateOrderAmount(amount, validDiscount);
        return result === expected;
      }
    )
  );
});
```

### Implementation Order (from Requirement 10)

**MVP Phase** (required before public launch):
1. Reduce access token lifetime to 15 min (doctors: 1 hr)
2. Move OTP storage from in-process memory to Redis
3. Store refresh token hashes in Redis, delete on logout
4. Gate devOTP behind `NODE_ENV !== 'production'`
5. Enforce doctor 2FA as mandatory for approved doctors
6. Enforce admin 2FA as mandatory
7. Implement 3-layer doctor verification admin workflow with email notifications
8. Store doctor documents in private Cloudinary with signed URL access
9. Verify Razorpay webhook signature enforcement in production
10. Verify webhook idempotency in production
11. Encrypt bankDetails.accountNumber and bankDetails.ifscCode
12. Implement 5-failed-attempt doctor login lockout
13. Add verificationHistory array to Doctor model

**Production Phase** (post-launch, before 1,000 MAU):
1. Move rate limiting counters to Redis
2. Implement refresh token rotation
3. Add per-device session tracking
4. Implement magic-byte file validation
5. Integrate ClamAV for document scanning
6. Implement monthly reconciliation cron
7. Implement Payout model and approval workflow
8. Add registrationExpiryDate and expiry monitoring cron
9. Implement 48-hour pending application alert cron
10. Add admin re-authentication for sensitive actions
11. Implement payment failure count tracking
12. Add 8-hour admin session inactivity timeout

**Advanced Phase** (future):
1. DigiLocker OAuth integration
2. Automated RCI registry cross-reference
3. Face-match service for selfie verification
4. Automated payout via Razorpay Payouts API
5. TDS calculation and Form 16A generation
6. Per-device refresh token management
7. ML-based payment fraud scoring
