# 🚀 MINDGUARD AI - COMPLETE REBUILD BLUEPRINT

**Version:** 2.0  
**Date:** April 18, 2026  
**Status:** ACTIVE REBUILD IN PROGRESS

---

## 📋 DOCUMENT PURPOSE

This document serves as the **SINGLE SOURCE OF TRUTH** for the MindGuard AI rebuild. Every feature, architecture decision, and implementation detail must align with this blueprint.

**Rule:** If current code conflicts with this blueprint → Blueprint wins.

---

## 🎯 PROJECT VISION

**Mission:**  
Making mental healthcare accessible, affordable, and stigma-free for every Indian.

**Vision:**  
India's most trusted mental health companion — where technology meets empathy.

**Target Market:**  
Indian mental health market ($3.9B in 2024, projected $11.8B by 2029)

---

## 👥 TARGET AUDIENCE

### Primary Segments:
1. **College Students (18-25)** - 35% priority HIGH
   - Pain: Exam stress, career anxiety, peer pressure
   - Need: Affordable, anonymous support

2. **Working Professionals (26-35)** - 40% priority VERY HIGH ⭐
   - Pain: Work burnout, imposter syndrome, work-life balance
   - Need: Quick access, flexible timing

3. **Senior Professionals (36-45)** - 15% priority MEDIUM
   - Pain: Career stagnation, family pressure
   - Need: Experienced therapists

4. **Parents (46-60)** - 10% priority LOW
   - Pain: Children's mental health concerns
   - Need: Family counseling options

---

## 💡 CORE VALUE PROPOSITION

### What We Solve:
1. **Stigma** - 68% don't seek help due to shame → Anonymous AI chat
2. **Cost** - ₹2000-5000 per session → Starting at ₹299
3. **Accessibility** - Only in metros → Available 24/7 anywhere
4. **Privacy** - Fear of family knowing → 100% confidential
5. **Language** - English-only therapists → Hindi/English/Marathi
6. **Waiting Time** - 2-3 weeks → Instant AI + quick booking

---

## 🏗️ SYSTEM ARCHITECTURE

### High-Level Architecture:
```
┌─────────────────────────────────────┐
│ CLOUDFLARE (CDN + DDoS Protection) │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│ API GATEWAY (Load Balancer)         │
└──────────────┬──────────────────────┘
               │
    ┌──────────┼──────────┐
    │          │          │
┌───▼────┐ ┌──▼───┐ ┌───▼────┐
│Frontend│ │Backend│ │Worker  │
│Next.js │ │Node.js│ │Queue   │
└────────┘ └───┬───┘ └────────┘
               │
    ┌──────────┼──────────┐
    │          │          │
┌───▼────┐ ┌──▼───┐ ┌───▼────┐
│MongoDB │ │Redis │ │External│
│Atlas   │ │Cache │ │Services│
└────────┘ └──────┘ └────────┘
```



## 🎨 BRAND IDENTITY

### Logo Concept:
**Lotus + Gradient** (Growth, Peace, Indian Cultural Symbol)

### Color Palette:
- **Primary Purple:** #A855F7 (Trust & Calm)
- **Secondary Coral:** #F43F5E (Hope & Energy)
- **Accent Turquoise:** #14B8A6 (Growth & Success)
- **Success Green:** #10B981
- **Warning Amber:** #F59E0B
- **Error Red:** #EF4444

### Typography:
- **Primary (English):** Inter (UI optimized)
- **Secondary (Hindi/Marathi):** Noto Sans Devanagari
- **Display (Hero):** Sora (Friendly, geometric)

### Brand Values:
1. 🤝 **Empathy** - We understand, we don't judge
2. 🔒 **Privacy** - Your secrets are safe with us
3. 🌈 **Hope** - Mental health challenges are temporary
4. 🧠 **Science** - Evidence-based, clinically validated
5. 🇮🇳 **Desi** - Built for India, by Indians

---

## 🔐 ROLE-BASED SYSTEM STRUCTURE

### 1. PUBLIC WEBSITE (No Auth Required)
**Routes:**
- `/` - Landing page with hero section
- `/about` - About us, mission, team
- `/pricing` - Subscription plans comparison
- `/blog` - Mental health articles (SEO)
- `/resources` - Free resources, crisis helplines
- `/for-doctors` - Doctor onboarding info
- `/for-institutions` - Corporate/college partnerships

### 2. AUTHENTICATION SYSTEM
**Routes:**
- `/login` - Email/Phone + Password OR OTP
- `/signup` - User registration
- `/doctor-login` - Separate doctor login
- `/admin-login` - Hidden admin login (secret URL)
- `/forgot-password` - Password recovery
- `/verify-otp` - OTP verification
- `/reset-password` - Password reset

**Auth Features:**
- JWT tokens (15-min access, 7-day refresh)
- 2FA (TOTP) - Mandatory for doctors/admins
- Biometric (mobile app)
- Social login (Google, optional)
- Session management
- Device tracking

### 3. USER PORTAL
**Routes:**
- `/dashboard` - Main user dashboard
- `/chat` - AI chat interface
- `/doctors` - Browse verified doctors
- `/doctors/[id]` - Doctor profile
- `/doctors/[id]/book` - Booking flow
- `/bookings` - My bookings/sessions
- `/bookings/[id]` - Booking details
- `/session/[roomId]` - Video session room
- `/assessments` - Take PHQ-9, GAD-7
- `/assessments/results` - Assessment results
- `/mood` - Mood tracker
- `/journal` - Personal journal
- `/analytics` - Wellness insights
- `/care-path` - Personalized care recommendations
- `/programs` - Recovery programs
- `/programs/[id]` - Program details
- `/profile` - User profile
- `/settings` - Account settings
- `/settings/privacy` - Privacy controls
- `/settings/subscription` - Manage subscription
- `/notifications` - Notification center
- `/upgrade` - Upgrade to Plus/Care



### 4. DOCTOR PORTAL (Separate Theme - Teal)
**Routes:**
- `/doctor-dashboard` - Doctor main dashboard
- `/doctor-dashboard/patients` - Patient list
- `/doctor-dashboard/schedule` - Availability management
- `/doctor-dashboard/sessions` - Upcoming/past sessions
- `/doctor-dashboard/earnings` - Revenue & payouts
- `/doctor-dashboard/reviews` - Patient reviews
- `/doctor-dashboard/profile` - Doctor profile edit
- `/doctor-dashboard/settings` - Account settings

**Doctor Features:**
- Separate authentication flow
- Verification status tracking
- Slot management (availability calendar)
- Patient notes (encrypted)
- Session history
- Earnings dashboard
- Payout requests
- Review management

### 5. ADMIN PORTAL (Hidden - Dark Theme)
**Access:** `/admin/secret-login` (not publicly linked)

**Routes:**
- `/admin` - Admin dashboard (metrics)
- `/admin/users` - User management
- `/admin/doctors` - Doctor management
- `/admin/doctors/pending` - Verify doctors
- `/admin/doctors/verified` - Verified doctors
- `/admin/doctors/rejected` - Rejected doctors
- `/admin/bookings` - All bookings
- `/admin/payments` - Payment transactions
- `/admin/analytics` - Platform analytics
- `/admin/reports` - Generate reports
- `/admin/settings` - System settings
- `/admin/logs` - Audit logs
- `/admin/alerts` - Crisis alerts

**Admin Features:**
- Real-time metrics dashboard
- User/doctor CRUD operations
- Doctor verification workflow
- Payment management
- Refund processing
- Crisis alert monitoring
- System health monitoring
- Audit log viewer
- Analytics & reports

---

## 💰 PRICING STRATEGY (FREEMIUM MODEL)

### FREE Plan (₹0/month)
**Purpose:** Viral growth + trust building  
**Target:** 70% of users

**Features:**
- ✅ 20 AI chat messages per day
- ✅ PHQ-9 & GAD-7 assessments (unlimited)
- ✅ Mood tracking (unlimited)
- ✅ Journal (5 entries per month)
- ✅ Community forum access
- ✅ Crisis helpline numbers
- ❌ No AI session summaries
- ❌ No PDF reports
- ❌ No priority support
- ❌ Ads shown (non-intrusive)

### PLUS Plan (₹299/month or ₹2,999/year - Save 20%)
**Purpose:** Power users  
**Target:** 20% of users

**Features:**
- ✅ Everything in Free
- ✅ Unlimited AI chat
- ✅ Priority AI response (< 2 sec)
- ✅ AI session summaries
- ✅ Advanced analytics dashboard
- ✅ PDF reports (shareable with doctor)
- ✅ Unlimited journal entries
- ✅ Mood insights & predictions
- ✅ Email support (24h response)
- ✅ Ad-free experience
- ✅ Data export (CSV, JSON)

### CARE Plan (₹999/month or ₹9,999/year - Save 20%)
**Purpose:** Serious users  
**Target:** 10% of active users

**Features:**
- ✅ Everything in Plus
- ✅ 1 FREE therapy session per month (₹500 value)
- ✅ Priority booking (jump the queue)
- ✅ Dedicated support (2h response)
- ✅ Family account (up to 4 members)
- ✅ Weekly check-in calls (automated)
- ✅ Crisis support priority
- ✅ Personalized wellness plan
- ✅ WhatsApp reminders
- 🎁 Bonus: After 6 months → 1 extra free session/month

### ENTERPRISE Plan (₹500/employee/year)
**Purpose:** Corporate wellness  
**Minimum:** 100 employees

**Features:**
- ✅ Unlimited access for all employees
- ✅ Admin dashboard (HR analytics)
- ✅ Usage reports (anonymized)
- ✅ Custom branding
- ✅ SSO integration (optional)
- ✅ Dedicated account manager
- ✅ On-site workshops (quarterly)



## 🤖 AI FEATURES (CORE FUNCTIONALITY)

### 1. AI Chat (Gemini 1.5 Pro)
**Features:**
- 24/7 availability
- Multi-language (Hindi, English, Marathi, Hinglish)
- Context-aware responses
- Mood-based tone adjustment
- Crisis detection (65+ keywords)
- Session summaries
- Conversation history
- Quick replies
- Typing indicators

**Crisis Keywords (65+):**
```
suicide, kill myself, end my life, no point living,
self-harm, cut myself, hurt myself, overdose, pills,
jump, rope, worthless, burden, everyone hates me,
want to die, better off dead, can't go on, give up,
no hope, end it all, final goodbye, etc.
```

**Crisis Response Flow:**
1. **Immediate AI Response:**
   - Empathetic message
   - Display crisis helplines (AASRA, Vandrevala)
   - "Talk to Counselor Now" button

2. **Backend Alert:**
   - Slack notification to admin team
   - SMS to on-call crisis counselor
   - Log in high-priority queue

3. **Follow-up:**
   - Check-in message after 2 hours
   - If no response → escalate to emergency contact

### 2. Mood-Based Responses
**Logic:**
- User logs mood (😊😐😔😢😡)
- AI adjusts tone based on mood
- Sad mood → Empathetic, supportive
- Happy mood → Encouraging, celebratory
- Angry mood → Calm, grounding techniques

### 3. Session Summaries (After Every Chat)
**Generated Content:**
- Topics discussed
- Key insights
- Action items
- Mood shift (start vs end)
- Next steps
- Downloadable PDF

### 4. Personalized Daily Check-ins
**Timing:** Every morning at user's preferred time (default 9 AM)

**Content:**
- "How are you feeling today?"
- Quick mood selector
- Sleep quality question
- Tailored recommendations based on response

### 5. Trend Analysis + Predictions
**Weekly Report (Every Sunday 9 AM):**
- 7-day mood trend graph
- Patterns detected (e.g., "Mood dips on Mondays")
- Concerns (e.g., "3 days with poor sleep")
- Recommendations
- Shareable with doctor

### 6. Smart Doctor Matching
**AI Analyzes:**
1. Chat history (what issues discussed?)
2. Assessment scores (PHQ-9, GAD-7)
3. Language preference
4. Budget
5. Availability

**Then Suggests:**
- Top 3 recommended doctors
- Match reasoning
- Next available slots
- One-click booking

### 7. Voice Chat (Future - Phase 2)
**Features:**
- Speech-to-text (Google Cloud)
- Text-to-speech (natural voice)
- Emotional tone detection
- Hands-free usage
- Accessibility for visually impaired

---

## 📊 ASSESSMENTS

### PHQ-9 (Depression Screening)
**Questions:** 9 questions
**Scoring:** 0-27
- 0-4: Minimal depression
- 5-9: Mild depression
- 10-14: Moderate depression
- 15-19: Moderately severe depression
- 20-27: Severe depression

### GAD-7 (Anxiety Screening)
**Questions:** 7 questions
**Scoring:** 0-21
- 0-4: Minimal anxiety
- 5-9: Mild anxiety
- 10-14: Moderate anxiety
- 15-21: Severe anxiety

**Assessment Features:**
- Unlimited retakes
- Progress tracking over time
- Shareable results with doctor
- Personalized insights
- Care path recommendations based on scores



## 👨‍⚕️ DOCTOR MARKETPLACE

### Doctor Verification Process
**Steps:**
1. Doctor submits registration form
2. Upload documents:
   - RCI registration certificate
   - Degree certificates
   - ID proof (Aadhaar/PAN - encrypted)
   - Photo
3. Admin reviews application
4. Verification call (optional)
5. Approve/Reject with reason
6. Email notification to doctor

**Verification Criteria:**
- Valid RCI registration ✅
- Minimum 2 years experience ✅
- Clear background check ✅
- Professional photo ✅
- Complete profile ✅

### Doctor Profile
**Information:**
- Name, photo, credentials
- Specializations (Anxiety, Depression, Trauma, etc.)
- Languages spoken
- Experience (years)
- Education
- Approach (CBT, DBT, Psychoanalysis, etc.)
- Session fees (30/45/60 min pricing)
- Availability calendar
- Rating (⭐ out of 5)
- Reviews count
- "About Me" bio
- Video introduction (optional)

### Doctor Categories
1. **Clinical Psychologist**
2. **Counseling Psychologist**
3. **Psychiatrist** (can prescribe medication)
4. **Therapist**
5. **Life Coach**

### Specializations
- Anxiety Disorders
- Depression
- Trauma & PTSD
- Relationship Issues
- Work Stress & Burnout
- Student Counseling
- Family Therapy
- Addiction
- Eating Disorders
- OCD
- Bipolar Disorder
- Grief & Loss

### Booking Flow
**Steps:**
1. Browse doctors (filter by specialization, language, price, rating)
2. View doctor profile
3. Select session duration (30/45/60 min)
4. Choose date & time slot
5. Apply coupon (if any)
6. Payment (Razorpay)
7. Booking confirmation
8. Reminders (email + SMS + WhatsApp)
9. Join session (Daily.co video room)
10. Post-session feedback

### Session Types
1. **Video Session** (Primary)
   - Daily.co integration
   - HD video quality
   - Screen sharing
   - Recording (with consent)

2. **Audio Session** (Optional)
   - Voice-only call
   - Lower bandwidth

3. **Chat Session** (Future)
   - Text-based therapy
   - Asynchronous messaging

### Pricing Structure
**Doctor Sets:**
- 30-min session: ₹299 - ₹999
- 45-min session: ₹499 - ₹1,499
- 60-min session: ₹699 - ₹1,999

**Platform Commission:**
- First 10 sessions: 20% commission
- 11-50 sessions: 15% commission
- 51+ sessions: 10% commission

**Payout:**
- Weekly payout cycle
- Minimum payout: ₹1,000
- Payment via bank transfer (NEFT/IMPS)

---

## 💳 PAYMENT SYSTEM

### Payment Gateway: Razorpay
**Features:**
- Credit/Debit cards
- UPI
- Net banking
- Wallets (Paytm, PhonePe, etc.)
- EMI options (for Care plan annual)

### Payment Flow
1. User initiates payment
2. Create Razorpay order (server-side)
3. Open Razorpay checkout
4. User completes payment
5. Razorpay webhook notification
6. Verify webhook signature (HMAC-SHA256)
7. Verify amount matches (server-side)
8. Update booking/subscription status
9. Send confirmation email
10. Generate invoice

### Security Measures
- Never store card details ✅
- All payment data tokenized ✅
- TLS 1.3 for all transactions ✅
- HMAC-SHA256 webhook verification ✅
- Server-side amount verification ✅
- Idempotency (prevent double-charging) ✅
- PCI-DSS compliant (via Razorpay) ✅

### Refund Policy
**User Cancellation:**
- 24+ hours before: 100% refund
- 12-24 hours before: 50% refund
- < 12 hours before: No refund
- Doctor no-show: 100% refund + ₹200 credit

**Refund Process:**
- Automatic for eligible cancellations
- Manual approval for refunds > ₹1,000
- Refund to original payment method
- Processing time: 5-7 business days



## 🔐 15-LAYER SECURITY ARCHITECTURE

### Layer 1: Cloudflare (Network Security)
- DDoS Protection (Layer 3/4/7)
- Bot Detection (ML-based)
- Rate Limiting (IP-based)
- SSL/TLS 1.3 Encryption
- Geographic Blocking (if needed)
- IP Reputation Filtering
- **Blocks:** 99.8% of malicious traffic

### Layer 2: WAF (Web Application Firewall)
**Custom Middleware - First line of defense**

**Detects & Blocks:**
- SQL Injection: `' OR '1'='1`
- NoSQL Injection: `{ $ne: null }`
- XSS Attacks: `<script>alert('xss')</script>`
- Path Traversal: `../../etc/passwd`
- Scanner Detection: Nmap, Nikto, SQLMap
- Suspicious User Agents
- Rapid-fire requests (>100 req/min from single IP)

### Layer 3: Rate Limiting (Adaptive)
**Using express-rate-limit + Redis**

**Global Limits:**
- 300 requests per 15 minutes per IP

**Endpoint-Specific Limits:**
- `/api/auth/login`: 5 attempts per 15 min
- `/api/auth/signup`: 3 accounts per hour per IP
- `/api/auth/otp`: 3 OTPs per 10 min
- `/api/payments/*`: 10 requests per hour
- `/api/chat`: 100 messages per day (free users)

**Adaptive Rate Limiting:**
```javascript
if (user.suspiciousActivity || user.failedLogins > 3) {
  limit = 10; // Reduce limit for suspicious users
}
```

### Layer 4: Input Validation (Strict Schema)
**Using Joi/Zod for all inputs**

**Example: Login validation**
```javascript
const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().max(100).required(),
  password: Joi.string().min(8).max(100).required(),
});
```

**Prevents:** Invalid data, injection attacks, type confusion

### Layer 5: Sanitization (XSS Prevention)
**Using DOMPurify + mongo-sanitize**

```javascript
// Remove NoSQL injection operators
req.body = mongoSanitize(req.body);
// { $ne: null } → { } (operators removed)

// HTML sanitization (for user-generated content)
const clean = DOMPurify.sanitize(userInput, {
  ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a'],
  ALLOWED_ATTR: ['href'],
});

// For chat messages, encode HTML entities
const safe = he.encode(message);
// <script> → &lt;script&gt;
```

### Layer 6: Authentication (JWT Multi-Factor)

**Access Token (Short-lived):**
- Lifetime: 15 minutes
- Algorithm: HS256 (HMAC-SHA256)
- Payload: `{ userId, role, tokenVersion, iat, exp }`
- Storage: HttpOnly cookie (not accessible via JavaScript)
- Signed with: `process.env.JWT_SECRET` (256-bit random)

**Refresh Token (Long-lived):**
- Lifetime: 7 days
- Stored: Redis (hashed with SHA-256)
- Rotated: On every refresh (old token invalidated)
- Single-use: Can't reuse same refresh token
- Device-bound: Stored with device fingerprint

**Token Versioning:**
```javascript
// User model has tokenVersion field (integer)
// On password change / logout all devices:
user.tokenVersion++; // All existing tokens invalid
```

**2FA (TOTP - Time-based OTP):**
- Mandatory for: Admins, Doctors
- Optional for: Users
- Library: speakeasy (RFC 6238 compliant)
- Window: 30 seconds
- Code: 6 digits
- Backup codes: 10 single-use codes (bcrypt hashed)

**Biometric (Mobile App):**
- Face ID / Fingerprint (iOS/Android native)
- Falls back to PIN code
- Token stored in Keychain/Keystore (hardware-backed)



### Layer 7: Authorization (RBAC - Role-Based Access Control)

**Roles Hierarchy:**
```
super_admin > admin > doctor > user
```

**Permissions Matrix:**
```
┌──────────────┬──────┬───────┬────────┬──────────────┐
│ Resource     │ User │Doctor │ Admin  │ Super Admin  │
├──────────────┼──────┼───────┼────────┼──────────────┤
│ Own Profile  │ RW   │ RW    │ RW     │ RW           │
│ Others'      │ R    │ R*    │ RW     │ RWD          │
│ Chat AI      │ R    │ -     │ R      │ RWD          │
│ Book Session │ R    │ -     │ R      │ RWD          │
│ Doctor Verif │ -    │ -     │ RW     │ RWD          │
│ Payments     │ R    │ R*    │ RW     │ RWD          │
│ System Logs  │ -    │ -     │ R      │ RW           │
└──────────────┴──────┴───────┴────────┴──────────────┘
R=Read, W=Write, D=Delete, *=Own data only
```

### Layer 8: Data Encryption

**At Rest:**
- MongoDB Atlas: Automatic AES-256 encryption
- Encrypted storage volumes
- Encrypted backups

**Sensitive Fields (Custom Encryption):**
- Doctor bank details (AES-256-GCM)
- User Aadhaar/PAN (if stored, AES-256-GCM)

**Passwords:**
- Algorithm: bcrypt
- Rounds: 12 (takes ~250ms to hash)
- Never store plain text
- Never decrypt (only compare hashes)

**In Transit:**
- TLS 1.3: All connections HTTPS only
- Certificate: Let's Encrypt (auto-renewed)
- HSTS enabled (force HTTPS)
- Perfect Forward Secrecy (PFS)

### Layer 9: Cookie Security

**Cookie Attributes:**
```javascript
res.cookie('accessToken', token, {
  httpOnly: true,      // No JavaScript access
  secure: true,        // HTTPS only (production)
  sameSite: 'strict',  // CSRF protection
  maxAge: 15 * 60 * 1000, // 15 minutes
  domain: '.mindguard.ai',
  path: '/',
});
```

**Cookie Integrity Validation:**
- HMAC signature attached to cookie
- Server verifies signature on every request
- Detects tampering (even 1 bit change)

### Layer 10: CSRF Protection

**Double-submit Cookie Pattern:**
1. Generate random CSRF token on login
2. Store in cookie (`csrfToken`)
3. Client includes token in header (`X-CSRF-Token`)
4. Server verifies cookie === header

**Applied to:**
- All POST/PUT/DELETE requests
- Payment endpoints (critical)
- Profile updates

### Layer 11: Security Headers (Helmet.js)

```javascript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://accounts.google.com"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
      connectSrc: ["'self'", "https://api.mindguard.ai"],
      frameSrc: ["'self'", "https://*.daily.co"],
      frameAncestors: ["'none'"], // Clickjacking protection
    },
  },
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },
  frameguard: { action: 'deny' },
  xssFilter: true,
  noSniff: true,
}));
```

### Layer 12: Audit Logging (Immutable Trail)

**What We Log:**
- Security Events: Login attempts, password changes, 2FA enable/disable
- Admin Actions: Doctor verification, user modifications, refunds
- Financial Events: Payments, refunds, payouts
- Data Access: Profile viewed, chat history accessed

**Schema:**
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  adminId: ObjectId,
  action: String, // 'login', 'profile_update', etc.
  resource: String, // 'user', 'doctor', 'booking'
  resourceId: ObjectId,
  details: Object,
  ipAddress: String,
  userAgent: String,
  severity: String, // 'low', 'medium', 'high', 'critical'
  createdAt: Date,
}
```

**Retention:**
- Security logs: 7 years (compliance)
- Payment logs: 7 years (legal requirement)
- Access logs: 1 year
- System logs: 90 days

### Layer 13: Dependency Security

**Automated Scanning:**
- `npm audit` (built-in)
- Snyk (continuous monitoring)
- Dependabot (GitHub - auto PRs for updates)

**Update Policy:**
- Critical: Patch within 24 hours
- High: Patch within 7 days
- Medium: Patch within 30 days
- Low: Next sprint

### Layer 14: Payment Security (PCI-DSS Compliance)

**We NEVER store card details** ✅  
**All payment data tokenized** ✅  
**TLS 1.3 for all transactions** ✅  
**HMAC-SHA256 webhook verification** ✅

**Webhook Verification:**
```javascript
const expectedSignature = crypto
  .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
  .update(JSON.stringify(req.body))
  .digest('hex');

if (expectedSignature !== actualSignature) {
  logger.critical('Invalid webhook signature', { ip, body });
  return res.status(400).send('Invalid signature');
}
```

### Layer 15: Monitoring & Incident Response

**Real-time Monitoring:**
- Error rate (>5% = alert)
- Response time (P95 >500ms = warning)
- Failed logins (>10/min = alert)
- CPU/Memory usage (>80% = scale up)

**Alert Channels:**
1. Slack (#alerts channel)
2. Email (team@mindguard.ai)
3. PagerDuty (on-call rotation)
4. SMS (critical only)



## 📜 DPDP ACT 2023 COMPLIANCE (India's Privacy Law)

### 1. Consent Management ✅

**User Consent Dashboard** (`/settings/privacy`):
- Share assessment results with assigned therapist (Toggle ON/OFF)
- Participate in anonymized research (Toggle ON/OFF)
- Receive personalized recommendations (Toggle ON/OFF)
- Email notifications (Toggle ON/OFF)
- WhatsApp notifications (Toggle ON/OFF)

**Consent Log Schema:**
```javascript
{
  userId: ObjectId,
  consentType: 'assessment_sharing',
  granted: true,
  grantedAt: Date,
  withdrawnAt: Date | null,
  ipAddress: String,
  userAgent: String,
  version: '1.0', // Consent policy version
}
```

### 2. Data Minimization ✅

**What we collect:**
- Display name (Required)
- Email (Optional)
- Phone (Optional)
- Age group (Required)
- Gender (Optional)
- Location/city (Optional)
- IP address (Auto - security)
- Device info (Auto - analytics)

**What we DON'T collect:**
- Exact location (GPS coordinates) ❌
- Contact list ❌
- Biometric data (stored locally only) ❌
- Financial details (tokenized via Razorpay) ❌

### 3. Right to Access ✅

**User can download all their data:**  
`/settings/privacy` → "Download My Data"

**Export includes:**
```
mindguard_data_[date].zip
├── profile.json
├── chat_sessions.json
├── mood_logs.json
├── assessments.json
├── bookings.json
├── payments.json
├── consent_log.json
└── README.txt
```

**Format:** JSON (machine-readable) + human-readable summary  
**Processing time:** Instant for <1 year data, email within 24h for larger accounts

### 4. Right to Deletion ✅

**Deletion Process:**
1. Confirm identity (password or OTP)
2. Show what will be deleted
3. 30-day grace period (can cancel deletion)
4. After 30 days: Hard delete most data, anonymize required data

**What's NOT deleted (legal requirements):**
- Payment records (7 years for tax)
- Audit logs (7 years for compliance)
- Anonymized analytics (no personal data)

### 5. Right to Correction ✅

**Users can update their data anytime:**  
`/profile` → Edit

**Editable fields:**
- Display name, Email, Phone, Age group, Gender, Photo, Bio

**Audit trail maintained for all changes**

### 6. Data Retention Policy

```
┌──────────────────┬────────────┬─────────────────────┐
│ Data Type        │ Retention  │ Reason              │
├──────────────────┼────────────┼─────────────────────┤
│ Active users     │ Indefinite │ Service provision   │
│ Deleted users    │ 30 days    │ Grace period        │
│ Chat sessions    │ 2 years    │ User reference      │
│ Mood logs        │ 2 years    │ Trend analysis      │
│ Assessments      │ 5 years    │ Medical records     │
│ Bookings         │ 7 years    │ Legal requirement   │
│ Payments         │ 7 years    │ Tax compliance      │
│ Audit logs       │ 7 years    │ Security/compliance │
│ System logs      │ 90 days    │ Debugging           │
│ Backups          │ 30 days    │ Disaster recovery   │
└──────────────────┴────────────┴─────────────────────┘
```

### 7. Privacy Policy & Transparency ✅

**Privacy Policy Page** (`/privacy`):
- Plain language (not legalese)
- Available in Hindi, English, Marathi
- Last updated date shown
- Changelog for major updates
- Contact info for privacy concerns

### 8. Data Breach Notification

**If data breach occurs:**

**Within 72 hours:**
1. Notify Data Protection Board of India
2. Assess impact (how many users affected)
3. Contain breach (stop ongoing attack)

**Within 7 days:**
4. Notify affected users via email + in-app notification
5. Provide remediation steps (change password, etc.)
6. Offer free credit monitoring (if financial data leaked)

---

## 🗄️ DATABASE SCHEMA (MongoDB)

### Collections Overview:
1. **users** - User accounts
2. **doctors** - Doctor profiles
3. **chatSessions** - AI chat sessions
4. **chatMessages** - Individual chat messages
5. **moodLogs** - Mood tracking entries
6. **assessments** - PHQ-9, GAD-7 results
7. **journalEntries** - Personal journal
8. **bookings** - Therapy session bookings
9. **payments** - Payment transactions
10. **subscriptions** - User subscriptions
11. **notifications** - User notifications
12. **auditLogs** - Security audit trail
13. **consentLogs** - DPDP compliance
14. **coupons** - Discount coupons
15. **reviews** - Doctor reviews
16. **careRecommendations** - Personalized care paths
17. **recoveryPrograms** - Self-help programs



### User Schema (Detailed):
```javascript
{
  _id: ObjectId,
  displayName: String, // Required
  email: String, // Optional, unique, lowercase
  phone: String, // Optional, unique
  password: String, // bcrypt hashed
  role: String, // 'user' | 'doctor' | 'admin' | 'super_admin'
  
  // Profile
  ageGroup: String, // '18-25', '26-35', '36-45', '46-60', '60+'
  gender: String, // 'male', 'female', 'other', 'prefer_not_to_say'
  city: String,
  photo: String, // Cloudinary URL
  bio: String,
  
  // Subscription
  subscriptionPlan: String, // 'free', 'plus', 'care'
  subscriptionStatus: String, // 'active', 'cancelled', 'expired'
  subscriptionStartDate: Date,
  subscriptionEndDate: Date,
  
  // Usage Limits (for free plan)
  dailyMessageCount: Number, // Reset daily
  dailyMessageLimit: Number, // 20 for free
  lastMessageDate: Date,
  monthlyJournalCount: Number, // Reset monthly
  monthlyJournalLimit: Number, // 5 for free
  
  // Authentication
  tokenVersion: Number, // For invalidating all tokens
  twoFactorEnabled: Boolean,
  twoFactorSecret: String, // Encrypted
  backupCodes: [String], // bcrypt hashed
  
  // Preferences
  language: String, // 'en', 'hi', 'mr'
  theme: String, // 'light', 'dark', 'system'
  notificationPreferences: {
    email: Boolean,
    sms: Boolean,
    whatsapp: Boolean,
    push: Boolean,
  },
  
  // Privacy
  consentGiven: {
    assessmentSharing: Boolean,
    anonymizedResearch: Boolean,
    personalizedRecommendations: Boolean,
  },
  
  // Account Status
  isActive: Boolean,
  isVerified: Boolean,
  isDeleted: Boolean,
  deletionScheduledAt: Date, // 30-day grace period
  
  // Timestamps
  createdAt: Date,
  updatedAt: Date,
  lastLoginAt: Date,
}
```

### Doctor Schema (Detailed):
```javascript
{
  _id: ObjectId,
  displayName: String,
  email: String, // Unique, required
  phone: String, // Unique, required
  password: String, // bcrypt hashed
  role: 'doctor',
  
  // Professional Info
  rciNumber: String, // RCI registration number
  qualifications: [String], // ['M.Phil Psychology', 'PhD']
  specializations: [String], // ['Anxiety', 'Depression', 'Trauma']
  experience: Number, // Years
  languages: [String], // ['English', 'Hindi', 'Marathi']
  approach: [String], // ['CBT', 'DBT', 'Psychoanalysis']
  
  // Profile
  photo: String, // Cloudinary URL
  bio: String, // About me
  videoIntro: String, // Optional video URL
  
  // Verification
  verificationStatus: String, // 'pending', 'verified', 'rejected'
  verificationDocuments: {
    rciCertificate: String, // Cloudinary URL
    degreeCertificates: [String],
    idProof: String, // Encrypted
  },
  verifiedBy: ObjectId, // Admin who verified
  verifiedAt: Date,
  rejectionReason: String,
  
  // Pricing (in rupees)
  sessionFees: {
    duration30: Number, // ₹299 - ₹999
    duration45: Number, // ₹499 - ₹1,499
    duration60: Number, // ₹699 - ₹1,999
  },
  
  // Availability
  availability: [{
    day: String, // 'monday', 'tuesday', etc.
    slots: [{
      startTime: String, // '09:00'
      endTime: String, // '10:00'
      isBooked: Boolean,
    }],
  }],
  
  // Statistics
  totalSessions: Number,
  completedSessions: Number,
  cancelledSessions: Number,
  rating: Number, // Average rating (0-5)
  reviewCount: Number,
  
  // Earnings
  totalEarnings: Number,
  pendingPayout: Number,
  lastPayoutDate: Date,
  bankDetails: {
    accountNumber: String, // Encrypted
    ifscCode: String,
    accountHolderName: String,
  },
  
  // Authentication
  tokenVersion: Number,
  twoFactorEnabled: Boolean, // Mandatory for doctors
  twoFactorSecret: String,
  
  // Account Status
  isActive: Boolean,
  isAvailable: Boolean, // Can accept bookings
  
  // Timestamps
  createdAt: Date,
  updatedAt: Date,
  lastLoginAt: Date,
}
```

### Booking Schema (Detailed):
```javascript
{
  _id: ObjectId,
  userId: ObjectId, // ref: 'User'
  doctorId: ObjectId, // ref: 'Doctor'
  
  // Session Details
  date: Date,
  time: String, // '14:00'
  duration: Number, // 30, 45, or 60 minutes
  sessionType: String, // 'video', 'audio', 'chat'
  
  // Status
  status: String, // 'pending', 'confirmed', 'completed', 'cancelled', 'no_show'
  cancellationReason: String,
  cancelledBy: String, // 'user', 'doctor', 'admin'
  cancelledAt: Date,
  
  // Payment
  amount: Number, // Total amount paid
  discount: Number, // Discount applied
  couponCode: String,
  paymentId: ObjectId, // ref: 'Payment'
  paymentStatus: String, // 'pending', 'paid', 'refunded'
  
  // Video Session
  roomUrl: String, // Daily.co room URL
  roomName: String, // Unique room identifier
  recordingUrl: String, // If recorded (with consent)
  
  // Session Notes
  doctorNotes: String, // Encrypted, only doctor can see
  sessionSummary: String, // AI-generated summary
  
  // Reminders
  remindersSent: {
    email: Boolean,
    sms: Boolean,
    whatsapp: Boolean,
  },
  
  // Timestamps
  createdAt: Date,
  updatedAt: Date,
  completedAt: Date,
}
```



## 🛠️ TECHNICAL STACK

### Frontend:
- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS + Shadcn UI
- **State Management:** Zustand (lightweight)
- **Data Fetching:** React Query (TanStack Query)
- **Forms:** React Hook Form + Zod validation
- **Charts:** Recharts
- **Real-time:** Socket.io Client
- **PWA:** next-pwa
- **Icons:** Lucide React
- **Animations:** Framer Motion
- **Date/Time:** date-fns
- **Rich Text:** Tiptap (for journal)

### Backend:
- **Runtime:** Node.js 20 LTS
- **Framework:** Express.js
- **Language:** JavaScript (ES6+)
- **Database:** MongoDB (Mongoose ODM)
- **Cache:** Redis (Upstash)
- **Real-time:** Socket.io
- **Authentication:** JWT (jsonwebtoken)
- **2FA:** speakeasy
- **Password Hashing:** bcrypt
- **Validation:** Joi
- **File Upload:** Multer + Cloudinary
- **Email:** Nodemailer
- **SMS/WhatsApp:** Twilio
- **Payment:** Razorpay SDK
- **Video:** Daily.co API
- **AI:** Google Gemini 1.5 Pro
- **PDF Generation:** PDFKit
- **Cron Jobs:** node-cron
- **Process Manager:** PM2
- **Security:** Helmet, express-rate-limit, mongo-sanitize

### DevOps & Infrastructure:
- **Frontend Hosting:** Vercel
- **Backend Hosting:** Railway
- **Database:** MongoDB Atlas (M10 cluster)
- **Cache:** Upstash Redis (Serverless)
- **CDN:** Cloudflare
- **File Storage:** Cloudinary
- **CI/CD:** GitHub Actions
- **Monitoring:** Sentry (errors) + Better Uptime (uptime)
- **Logging:** Winston + Logtail
- **Analytics:** Google Analytics 4 + Mixpanel
- **Container:** Docker (optional)

### External Services:
- **AI:** Google Gemini API
- **Payment:** Razorpay
- **Video:** Daily.co
- **SMS/WhatsApp:** Twilio
- **Email:** SMTP (Gmail/SendGrid)
- **File Storage:** Cloudinary
- **Maps:** Google Maps API (optional)

---

## 📁 PROJECT FOLDER STRUCTURE

### Backend Structure:
```
mindguard-ai/backend/
├── config/
│   └── db.js                    # MongoDB connection
├── controllers/
│   ├── authController.js        # User auth (login, signup, OTP)
│   ├── doctorAuthController.js  # Doctor auth (separate)
│   ├── adminController.js       # Admin operations
│   ├── chatController.js        # AI chat logic
│   ├── assessmentController.js  # PHQ-9, GAD-7
│   ├── moodController.js        # Mood tracking
│   ├── journalController.js     # Journal entries
│   ├── doctorController.js      # Doctor CRUD
│   ├── bookingController.js     # Booking management
│   ├── paymentController.js     # Payment processing
│   ├── subscriptionController.js # Subscription management
│   ├── notificationController.js # Notifications
│   ├── analyticsController.js   # Analytics data
│   ├── carePathController.js    # Care recommendations
│   ├── recoveryController.js    # Recovery programs
│   └── exportController.js      # Data export
├── models/
│   ├── User.js
│   ├── Doctor.js
│   ├── ChatSession.js
│   ├── ChatMessage.js
│   ├── MoodLog.js
│   ├── Assessment.js
│   ├── JournalEntry.js
│   ├── Booking.js
│   ├── Payment.js
│   ├── Subscription.js
│   ├── Notification.js
│   ├── AuditLog.js
│   ├── ConsentLog.js
│   ├── Coupon.js
│   ├── DoctorReview.js
│   ├── CareRecommendation.js
│   └── RecoveryProgram.js
├── middleware/
│   ├── authMiddleware.js        # JWT verification
│   ├── adminMiddleware.js       # Admin-only routes
│   ├── doctorMiddleware.js      # Doctor-only routes
│   ├── waf.js                   # Web Application Firewall
│   ├── rateLimiter.js           # Rate limiting
│   ├── validator.js             # Input validation
│   ├── sanitizer.js             # Input sanitization
│   ├── csrfProtection.js        # CSRF tokens
│   ├── errorHandler.js          # Global error handler
│   └── logger.js                # Request logging
├── routes/
│   ├── authRoutes.js
│   ├── doctorAuthRoutes.js
│   ├── adminRoutes.js
│   ├── chatRoutes.js
│   ├── assessmentRoutes.js
│   ├── moodRoutes.js
│   ├── journalRoutes.js
│   ├── doctorRoutes.js
│   ├── bookingRoutes.js
│   ├── paymentRoutes.js
│   ├── subscriptionRoutes.js
│   ├── notificationRoutes.js
│   ├── analyticsRoutes.js
│   ├── carePathRoutes.js
│   ├── recoveryRoutes.js
│   └── exportRoutes.js
├── utils/
│   ├── geminiAI.js              # Gemini API integration
│   ├── crisisDetection.js       # Crisis keyword detection
│   ├── emailService.js          # Email sending
│   ├── smsService.js            # SMS/WhatsApp
│   ├── dailyco.js               # Video room creation
│   ├── razorpay.js              # Payment processing
│   ├── cloudinary.js            # File upload
│   ├── pdfGenerator.js          # PDF reports
│   ├── encryption.js            # AES-256 encryption
│   ├── tokenManager.js          # JWT helpers
│   ├── socketHandler.js         # Socket.io logic
│   ├── cronJobs.js              # Scheduled tasks
│   ├── backup.js                # Database backup
│   └── logger.js                # Winston logger
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env                         # Environment variables
├── .env.example                 # Example env file
├── .gitignore
├── server.js                    # Main entry point
├── package.json
├── Dockerfile
├── docker-compose.yml
└── README.md
```



### Frontend Structure:
```
mindguard-ai/frontend/
├── app/
│   ├── (public)/                # Public routes (no auth)
│   │   ├── page.tsx             # Landing page
│   │   ├── about/
│   │   ├── pricing/
│   │   ├── blog/
│   │   ├── resources/
│   │   ├── for-doctors/
│   │   └── for-institutions/
│   ├── (auth)/                  # Auth routes
│   │   ├── login/
│   │   ├── signup/
│   │   ├── doctor-login/
│   │   ├── admin-login/
│   │   ├── forgot-password/
│   │   ├── verify-otp/
│   │   └── reset-password/
│   ├── (user)/                  # User portal
│   │   ├── layout.tsx           # User layout
│   │   ├── dashboard/
│   │   ├── chat/
│   │   ├── doctors/
│   │   │   ├── page.tsx
│   │   │   ├── [id]/
│   │   │   │   ├── page.tsx
│   │   │   │   └── book/
│   │   │   └── register/
│   │   ├── bookings/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   │       ├── page.tsx
│   │   │       ├── invoice/
│   │   │       └── summary/
│   │   ├── session/
│   │   │   └── [roomId]/
│   │   ├── assessments/
│   │   │   ├── page.tsx
│   │   │   └── results/
│   │   ├── mood/
│   │   ├── journal/
│   │   ├── analytics/
│   │   ├── care-path/
│   │   ├── programs/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   ├── profile/
│   │   ├── settings/
│   │   │   ├── page.tsx
│   │   │   ├── privacy/
│   │   │   └── subscription/
│   │   ├── notifications/
│   │   └── upgrade/
│   ├── (doctor)/                # Doctor portal
│   │   ├── layout.tsx           # Doctor layout (teal theme)
│   │   ├── doctor-dashboard/
│   │   │   ├── page.tsx
│   │   │   ├── patients/
│   │   │   ├── schedule/
│   │   │   ├── sessions/
│   │   │   ├── earnings/
│   │   │   ├── reviews/
│   │   │   ├── profile/
│   │   │   └── settings/
│   ├── (admin)/                 # Admin portal (hidden)
│   │   ├── layout.tsx           # Admin layout (dark theme)
│   │   ├── admin/
│   │   │   ├── page.tsx
│   │   │   ├── users/
│   │   │   ├── doctors/
│   │   │   │   ├── pending/
│   │   │   │   ├── verified/
│   │   │   │   └── rejected/
│   │   │   ├── bookings/
│   │   │   ├── payments/
│   │   │   ├── analytics/
│   │   │   ├── reports/
│   │   │   ├── settings/
│   │   │   └── logs/
│   ├── api/                     # API routes (if needed)
│   │   └── auth/
│   ├── layout.tsx               # Root layout
│   ├── globals.css
│   └── not-found.tsx
├── components/
│   ├── ui/                      # Shadcn components
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── textarea.tsx
│   │   ├── badge.tsx
│   │   ├── avatar.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── tabs.tsx
│   │   ├── toast.tsx
│   │   └── ... (50+ components)
│   ├── layout/
│   │   ├── Navbar.tsx           # 3 versions: Public, User, Doctor, Admin
│   │   ├── Sidebar.tsx
│   │   ├── Footer.tsx
│   │   ├── MobileNav.tsx
│   │   └── BottomNav.tsx        # Mobile bottom navigation
│   ├── landing/
│   │   ├── HeroSection.tsx
│   │   ├── FeaturesSection.tsx
│   │   ├── HowItWorks.tsx
│   │   ├── TestimonialsCarousel.tsx
│   │   ├── PricingCards.tsx
│   │   └── FAQAccordion.tsx
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   ├── SignupForm.tsx
│   │   ├── OTPInput.tsx
│   │   ├── AuthGuard.tsx
│   │   └── RoleGuard.tsx
│   ├── chat/
│   │   ├── ChatWindow.tsx
│   │   ├── MessageBubble.tsx
│   │   ├── ChatInput.tsx
│   │   ├── TypingIndicator.tsx
│   │   ├── QuickReplies.tsx
│   │   └── VoiceAssistant.tsx
│   ├── doctors/
│   │   ├── DoctorCard.tsx
│   │   ├── DoctorFilter.tsx
│   │   ├── DoctorProfile.tsx
│   │   ├── BookingFlow.tsx
│   │   ├── AvailabilityCalendar.tsx
│   │   └── PhotoUpload.tsx
│   ├── dashboard/
│   │   ├── WelcomeCard.tsx
│   │   ├── QuickActions.tsx
│   │   ├── MoodLogCard.tsx
│   │   ├── AIInsights.tsx
│   │   ├── UpcomingSession.tsx
│   │   └── InsightCard.tsx
│   ├── admin/
│   │   ├── StatsCard.tsx
│   │   ├── UserTable.tsx
│   │   ├── RevenueChart.tsx
│   │   ├── VerificationPanel.tsx
│   │   └── CrisisAlertList.tsx
│   ├── charts/
│   │   ├── MoodTrendChart.tsx
│   │   ├── ProgressChart.tsx
│   │   └── AnalyticsChart.tsx
│   ├── journal/
│   │   ├── JournalEditor.tsx
│   │   ├── JournalEntry.tsx
│   │   └── JournalList.tsx
│   ├── settings/
│   │   ├── TwoFactorSetup.tsx
│   │   ├── PrivacyControls.tsx
│   │   └── SubscriptionManager.tsx
│   └── common/
│       ├── LoadingSpinner.tsx
│       ├── ErrorBoundary.tsx
│       ├── EmptyState.tsx
│       ├── ConfirmDialog.tsx
│       ├── CookieConsent.tsx
│       ├── PWARegister.tsx
│       └── PushNotificationPrompt.tsx
├── lib/
│   ├── api.ts                   # Axios instance
│   ├── socket.ts                # Socket.io client
│   ├── utils.ts                 # Helper functions
│   ├── constants.ts             # Constants
│   └── i18n.ts                  # Internationalization
├── hooks/
│   ├── useAuth.ts
│   ├── useChat.ts
│   ├── useDoctors.ts
│   ├── useBooking.ts
│   ├── useMood.ts
│   └── useSubscription.ts
├── context/
│   ├── AuthContext.tsx
│   ├── ThemeContext.tsx
│   └── LanguageContext.tsx
├── types/
│   ├── user.ts
│   ├── doctor.ts
│   ├── booking.ts
│   └── chat.ts
├── public/
│   ├── images/
│   ├── icons/
│   ├── fonts/
│   ├── manifest.json
│   └── sw.js                    # Service worker
├── styles/
│   └── globals.css
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## 🚀 DEPLOYMENT INFRASTRUCTURE

### Production Stack:
```
┌─────────────────────────────────────┐
│ CLOUDFLARE                          │
│ mindguard.ai                        │
│ - DNS Management                    │
│ - CDN (200+ edge locations)         │
│ - DDoS Protection                   │
│ - SSL/TLS Termination               │
│ Cost: $20/month (Pro Plan)          │
└────────────┬────────────────────────┘
             │
┌────────────┴────────────┐
│                         │
┌─────────▼─────────┐ ┌──▼──────────────┐
│ VERCEL            │ │ RAILWAY         │
│ app.mindguard.ai  │ │ api.mindguard.ai│
│ Next.js 15        │ │ Node.js API     │
│ Cost: $20/month   │ │ Cost: $20/month │
└───────────────────┘ └─────────────────┘
        │                     │
        └──────────┬──────────┘
                   │
┌──────────────────┴──────────────────┐
│                                     │
┌─────────▼─────────┐ ┌───────▼───────┐
│ MONGODB ATLAS     │ │ UPSTASH REDIS │
│ M10 Cluster       │ │ Serverless    │
│ Cost: $57/month   │ │ Cost: $10/mo  │
└───────────────────┘ └───────────────┘
```

### Monthly Infrastructure Cost:
- Cloudflare Pro: $20 = ₹1,660
- Vercel Pro: $20 = ₹1,660
- Railway Pro: $20 = ₹1,660
- MongoDB Atlas M10: $57 = ₹4,731
- Upstash Redis: $10 = ₹830
- Cloudinary: ₹800
- Twilio: ₹5,000
- Better Uptime: ₹1,000
- Domain (.ai): ₹200/month

**TOTAL: ≈ ₹17,541/month (~$211)**



## 📋 IMPLEMENTATION PHASES

### PHASE 1: FOUNDATION & CLEANUP (Week 1)
**Goal:** Clean project structure, set up base architecture

**Tasks:**
- ✅ Create master blueprint document
- ⬜ Remove unnecessary .md files
- ⬜ Clean up duplicate documentation
- ⬜ Set up proper folder structure (backend + frontend)
- ⬜ Configure environment variables
- ⬜ Set up MongoDB connection
- ⬜ Set up Redis connection
- ⬜ Configure Cloudinary
- ⬜ Set up basic Express server
- ⬜ Set up Next.js 15 project
- ⬜ Install all dependencies
- ⬜ Configure TypeScript
- ⬜ Configure Tailwind CSS + Shadcn UI
- ⬜ Set up Git workflow

### PHASE 2: AUTHENTICATION SYSTEM (Week 2)
**Goal:** Complete auth system with JWT, 2FA, role-based access

**Backend Tasks:**
- ⬜ User model (with all fields from blueprint)
- ⬜ Doctor model (with verification fields)
- ⬜ JWT token generation & verification
- ⬜ Refresh token rotation
- ⬜ Password hashing (bcrypt)
- ⬜ OTP generation & verification
- ⬜ 2FA setup (TOTP)
- ⬜ Auth middleware (JWT verification)
- ⬜ Role-based middleware (admin, doctor, user)
- ⬜ Auth routes (login, signup, logout, refresh)
- ⬜ Doctor auth routes (separate)
- ⬜ Admin auth routes (hidden)

**Frontend Tasks:**
- ⬜ Login page (user)
- ⬜ Signup page (user)
- ⬜ Doctor login page (separate)
- ⬜ Admin login page (hidden URL)
- ⬜ OTP verification page
- ⬜ Forgot password flow
- ⬜ Reset password page
- ⬜ AuthContext (global auth state)
- ⬜ AuthGuard component (protect routes)
- ⬜ RoleGuard component (role-based access)
- ⬜ 2FA setup component

### PHASE 3: USER PORTAL - CORE FEATURES (Week 3-4)
**Goal:** User dashboard, AI chat, mood tracking, assessments

**Backend Tasks:**
- ⬜ ChatSession model
- ⬜ ChatMessage model
- ⬜ MoodLog model
- ⬜ Assessment model
- ⬜ Gemini AI integration
- ⬜ Crisis detection logic (65+ keywords)
- ⬜ Chat controller (send message, get history)
- ⬜ Mood controller (log mood, get trends)
- ⬜ Assessment controller (PHQ-9, GAD-7)
- ⬜ Session summary generation (AI)
- ⬜ Socket.io setup (real-time chat)
- ⬜ Chat routes
- ⬜ Mood routes
- ⬜ Assessment routes

**Frontend Tasks:**
- ⬜ User dashboard page
- ⬜ Welcome card component
- ⬜ Quick actions component
- ⬜ Mood log card
- ⬜ AI insights card
- ⬜ Chat page
- ⬜ Chat window component
- ⬜ Message bubble component
- ⬜ Chat input component
- ⬜ Typing indicator
- ⬜ Quick replies
- ⬜ Crisis alert modal
- ⬜ Mood tracker page
- ⬜ Mood calendar component
- ⬜ Mood trend chart
- ⬜ Assessment page (PHQ-9, GAD-7)
- ⬜ Assessment results page
- ⬜ Progress chart

### PHASE 4: DOCTOR MARKETPLACE (Week 5-6)
**Goal:** Doctor profiles, booking system, video sessions

**Backend Tasks:**
- ⬜ Doctor verification workflow
- ⬜ Booking model
- ⬜ Payment model
- ⬜ Doctor controller (CRUD, search, filter)
- ⬜ Booking controller (create, cancel, reschedule)
- ⬜ Payment controller (Razorpay integration)
- ⬜ Daily.co integration (video rooms)
- ⬜ Availability management
- ⬜ Slot booking logic
- ⬜ Email/SMS reminders
- ⬜ Doctor routes
- ⬜ Booking routes
- ⬜ Payment routes

**Frontend Tasks:**
- ⬜ Doctors listing page
- ⬜ Doctor card component
- ⬜ Doctor filter component
- ⬜ Doctor profile page
- ⬜ Booking flow component
- ⬜ Availability calendar
- ⬜ Payment integration (Razorpay)
- ⬜ Booking confirmation page
- ⬜ My bookings page
- ⬜ Booking details page
- ⬜ Video session page (Daily.co)
- ⬜ Session summary page
- ⬜ Invoice page

### PHASE 5: DOCTOR PORTAL (Week 7)
**Goal:** Separate doctor dashboard with patient management

**Backend Tasks:**
- ⬜ Doctor dashboard controller
- ⬜ Patient list API
- ⬜ Schedule management API
- ⬜ Earnings calculation
- ⬜ Payout management
- ⬜ Review management
- ⬜ Doctor dashboard routes

**Frontend Tasks:**
- ⬜ Doctor dashboard layout (teal theme)
- ⬜ Doctor dashboard page
- ⬜ Patients list page
- ⬜ Schedule management page
- ⬜ Earnings dashboard
- ⬜ Reviews page
- ⬜ Doctor profile edit page
- ⬜ Doctor settings page

### PHASE 6: ADMIN PORTAL (Week 8)
**Goal:** Hidden admin console for platform management

**Backend Tasks:**
- ⬜ Admin controller (user management)
- ⬜ Doctor verification API
- ⬜ Analytics API
- ⬜ Audit logs API
- ⬜ Crisis alerts API
- ⬜ System health monitoring
- ⬜ Admin routes

**Frontend Tasks:**
- ⬜ Admin dashboard layout (dark theme)
- ⬜ Admin dashboard page (metrics)
- ⬜ Users management page
- ⬜ Doctors management page
- ⬜ Doctor verification panel
- ⬜ Bookings management page
- ⬜ Payments management page
- ⬜ Analytics dashboard
- ⬜ Reports page
- ⬜ Audit logs viewer
- ⬜ Crisis alerts page

### PHASE 7: SUBSCRIPTION SYSTEM (Week 9)
**Goal:** Freemium model with subscription gating

**Backend Tasks:**
- ⬜ Subscription model
- ⬜ Subscription controller
- ⬜ Usage limit tracking
- ⬜ Subscription gating middleware
- ⬜ Razorpay subscription integration
- ⬜ Coupon system
- ⬜ Subscription routes

**Frontend Tasks:**
- ⬜ Pricing page
- ⬜ Pricing cards component
- ⬜ Upgrade modal
- ⬜ Subscription management page
- ⬜ Usage limits display
- ⬜ Upgrade prompts (when limits hit)
- ⬜ Coupon input

### PHASE 8: ADDITIONAL FEATURES (Week 10)
**Goal:** Journal, care path, recovery programs, notifications

**Backend Tasks:**
- ⬜ JournalEntry model
- ⬜ CareRecommendation model
- ⬜ RecoveryProgram model
- ⬜ Notification model
- ⬜ Journal controller
- ⬜ Care path controller
- ⬜ Recovery program controller
- ⬜ Notification controller
- ⬜ Push notification setup
- ⬜ Email notification templates
- ⬜ WhatsApp integration (Twilio)

**Frontend Tasks:**
- ⬜ Journal page
- ⬜ Journal editor (Tiptap)
- ⬜ Journal entry list
- ⬜ Care path page
- ⬜ Recovery programs page
- ⬜ Program details page
- ⬜ Notifications page
- ⬜ Push notification prompt
- ⬜ Analytics page (user insights)

### PHASE 9: SECURITY & COMPLIANCE (Week 11)
**Goal:** Implement 15-layer security + DPDP compliance

**Backend Tasks:**
- ⬜ WAF middleware (SQL injection, XSS, etc.)
- ⬜ Rate limiting (adaptive)
- ⬜ Input validation (Joi schemas)
- ⬜ Sanitization (mongo-sanitize, DOMPurify)
- ⬜ CSRF protection
- ⬜ Security headers (Helmet)
- ⬜ Audit logging
- ⬜ Consent management
- ⬜ Data export API
- ⬜ Data deletion API (30-day grace)
- ⬜ Encryption utilities (AES-256)
- ⬜ Webhook signature verification

**Frontend Tasks:**
- ⬜ Privacy settings page
- ⬜ Consent toggles
- ⬜ Data export button
- ⬜ Account deletion flow
- ⬜ Cookie consent banner
- ⬜ Privacy policy page
- ⬜ Terms of service page

### PHASE 10: TESTING & OPTIMIZATION (Week 12)
**Goal:** Comprehensive testing, performance optimization

**Tasks:**
- ⬜ Unit tests (backend controllers)
- ⬜ Integration tests (API endpoints)
- ⬜ E2E tests (Playwright)
- ⬜ Load testing (k6)
- ⬜ Security testing (OWASP)
- ⬜ Database indexing
- ⬜ Redis caching
- ⬜ Image optimization
- ⬜ Code splitting
- ⬜ Bundle analysis
- ⬜ Lighthouse audit (>90 score)
- ⬜ Accessibility audit (WCAG AA)

### PHASE 11: DEPLOYMENT & MONITORING (Week 13)
**Goal:** Production deployment with monitoring

**Tasks:**
- ⬜ Set up Vercel (frontend)
- ⬜ Set up Railway (backend)
- ⬜ Configure MongoDB Atlas
- ⬜ Configure Upstash Redis
- ⬜ Set up Cloudflare
- ⬜ Configure Cloudinary
- ⬜ Set up Sentry (error tracking)
- ⬜ Set up Better Uptime (monitoring)
- ⬜ Configure CI/CD (GitHub Actions)
- ⬜ Set up backup automation
- ⬜ Configure logging (Winston + Logtail)
- ⬜ Set up analytics (GA4 + Mixpanel)
- ⬜ Create status page
- ⬜ Production checklist verification

### PHASE 12: LAUNCH PREPARATION (Week 14)
**Goal:** Final polish, content, marketing setup

**Tasks:**
- ⬜ Landing page content
- ⬜ Blog posts (10 SEO articles)
- ⬜ Privacy policy (legal review)
- ⬜ Terms of service (legal review)
- ⬜ Refund policy
- ⬜ Email templates
- ⬜ Social media setup
- ⬜ Press kit
- ⬜ Demo video
- ⬜ User onboarding flow
- ⬜ Help documentation
- ⬜ FAQ page
- ⬜ Crisis helpline numbers
- ⬜ Final security audit
- ⬜ Load testing (1000+ concurrent users)



## ✅ COMPLETE FEATURE CHECKLIST

### Authentication & Authorization:
- ⬜ User signup (email/phone)
- ⬜ User login (email/phone + password OR OTP)
- ⬜ Doctor login (separate portal)
- ⬜ Admin login (hidden URL)
- ⬜ JWT access tokens (15-min expiry)
- ⬜ JWT refresh tokens (7-day expiry, rotated)
- ⬜ Token versioning (invalidate all tokens)
- ⬜ 2FA (TOTP) - mandatory for doctors/admins
- ⬜ Backup codes (10 single-use)
- ⬜ Biometric auth (mobile app)
- ⬜ Social login (Google)
- ⬜ Password reset flow
- ⬜ OTP verification
- ⬜ Session management
- ⬜ Device tracking
- ⬜ Role-based access control (RBAC)

### AI Chat Features:
- ⬜ Real-time chat with Gemini AI
- ⬜ Multi-language support (Hindi, English, Marathi)
- ⬜ Context-aware responses
- ⬜ Mood-based tone adjustment
- ⬜ Crisis detection (65+ keywords)
- ⬜ Crisis alert system (Slack + SMS)
- ⬜ Session summaries (AI-generated)
- ⬜ Conversation history
- ⬜ Quick replies
- ⬜ Typing indicators
- ⬜ Message limits (free plan: 20/day)
- ⬜ Voice chat (Phase 2)

### Assessments:
- ⬜ PHQ-9 (Depression screening)
- ⬜ GAD-7 (Anxiety screening)
- ⬜ Scoring logic
- ⬜ Results interpretation
- ⬜ Progress tracking over time
- ⬜ Shareable results with doctor
- ⬜ Personalized insights
- ⬜ Care path recommendations

### Mood Tracking:
- ⬜ Daily mood logging (😊😐😔😢😡)
- ⬜ Mood calendar (heatmap view)
- ⬜ 7-day mood trend graph
- ⬜ Pattern detection (e.g., "Mood dips on Mondays")
- ⬜ Mood insights
- ⬜ Weekly mood report (email)
- ⬜ Unlimited mood logs

### Journal:
- ⬜ Rich text editor (Tiptap)
- ⬜ Entry limits (free: 5/month, Plus: unlimited)
- ⬜ Entry list with search
- ⬜ Entry tags
- ⬜ Entry privacy settings
- ⬜ Export journal (PDF)

### Doctor Marketplace:
- ⬜ Doctor listing page
- ⬜ Doctor search & filters (specialization, language, price, rating)
- ⬜ Doctor profile page
- ⬜ Doctor verification system
- ⬜ Doctor categories (Psychologist, Psychiatrist, etc.)
- ⬜ Specializations (Anxiety, Depression, Trauma, etc.)
- ⬜ Session pricing (30/45/60 min)
- ⬜ Availability calendar
- ⬜ Rating & reviews
- ⬜ Video introduction (optional)
- ⬜ Smart doctor matching (AI-powered)

### Booking System:
- ⬜ Browse doctors
- ⬜ View doctor profile
- ⬜ Select session duration
- ⬜ Choose date & time slot
- ⬜ Apply coupon
- ⬜ Payment (Razorpay)
- ⬜ Booking confirmation
- ⬜ Email/SMS/WhatsApp reminders
- ⬜ Join video session (Daily.co)
- ⬜ Session recording (with consent)
- ⬜ Post-session feedback
- ⬜ Cancellation & refund
- ⬜ Reschedule booking
- ⬜ My bookings page
- ⬜ Booking details page
- ⬜ Invoice generation

### Payment System:
- ⬜ Razorpay integration
- ⬜ Credit/Debit cards
- ⬜ UPI
- ⬜ Net banking
- ⬜ Wallets
- ⬜ EMI options
- ⬜ Webhook verification (HMAC-SHA256)
- ⬜ Server-side amount verification
- ⬜ Idempotency (prevent double-charging)
- ⬜ Refund processing
- ⬜ Invoice generation
- ⬜ Payment history

### Subscription System:
- ⬜ FREE plan (₹0/month)
- ⬜ PLUS plan (₹299/month or ₹2,999/year)
- ⬜ CARE plan (₹999/month or ₹9,999/year)
- ⬜ ENTERPRISE plan (₹500/employee/year)
- ⬜ Subscription gating (message limits, features)
- ⬜ Usage tracking
- ⬜ Upgrade prompts
- ⬜ Subscription management page
- ⬜ Coupon system
- ⬜ Annual discount (20% off)
- ⬜ Razorpay subscription integration

### Doctor Portal:
- ⬜ Separate doctor dashboard (teal theme)
- ⬜ Patient list
- ⬜ Schedule management
- ⬜ Availability calendar
- ⬜ Upcoming sessions
- ⬜ Session history
- ⬜ Patient notes (encrypted)
- ⬜ Earnings dashboard
- ⬜ Payout requests
- ⬜ Reviews management
- ⬜ Doctor profile edit
- ⬜ Doctor settings

### Admin Portal:
- ⬜ Hidden admin console (dark theme)
- ⬜ Real-time metrics dashboard
- ⬜ User management (CRUD)
- ⬜ Doctor management (CRUD)
- ⬜ Doctor verification workflow
- ⬜ Bookings management
- ⬜ Payments management
- ⬜ Refund processing
- ⬜ Analytics dashboard
- ⬜ Revenue reports
- ⬜ Crisis alerts monitoring
- ⬜ Audit logs viewer
- ⬜ System health monitoring
- ⬜ Settings management

### Care Path & Programs:
- ⬜ Personalized care recommendations
- ⬜ Recovery programs (self-help)
- ⬜ Program details page
- ⬜ Progress tracking
- ⬜ Program completion certificates

### Notifications:
- ⬜ In-app notifications
- ⬜ Email notifications
- ⬜ SMS notifications
- ⬜ WhatsApp notifications (Twilio)
- ⬜ Push notifications (PWA)
- ⬜ Notification preferences
- ⬜ Notification center

### Analytics:
- ⬜ User wellness score
- ⬜ Mood trends
- ⬜ Assessment progress
- ⬜ Session insights
- ⬜ Weekly reports
- ⬜ Shareable reports (PDF)
- ⬜ Admin analytics dashboard

### Security (15 Layers):
- ⬜ Layer 1: Cloudflare (DDoS, CDN)
- ⬜ Layer 2: WAF (SQL injection, XSS, etc.)
- ⬜ Layer 3: Rate limiting (adaptive)
- ⬜ Layer 4: Input validation (Joi)
- ⬜ Layer 5: Sanitization (mongo-sanitize)
- ⬜ Layer 6: Authentication (JWT + 2FA)
- ⬜ Layer 7: Authorization (RBAC)
- ⬜ Layer 8: Data encryption (AES-256)
- ⬜ Layer 9: Cookie security
- ⬜ Layer 10: CSRF protection
- ⬜ Layer 11: Security headers (Helmet)
- ⬜ Layer 12: Audit logging
- ⬜ Layer 13: Dependency security
- ⬜ Layer 14: Payment security (PCI-DSS)
- ⬜ Layer 15: Monitoring & incident response

### DPDP Act 2023 Compliance:
- ⬜ Consent management
- ⬜ Data minimization
- ⬜ Right to access (data export)
- ⬜ Right to deletion (30-day grace)
- ⬜ Right to correction
- ⬜ Data retention policy
- ⬜ Privacy policy (Hindi, English, Marathi)
- ⬜ Terms of service
- ⬜ Cookie consent banner
- ⬜ Data breach notification plan

### PWA Features:
- ⬜ Service worker
- ⬜ Offline support
- ⬜ Install prompt
- ⬜ Push notifications
- ⬜ App manifest
- ⬜ App icons (all sizes)
- ⬜ Splash screen

### Performance:
- ⬜ Database indexing
- ⬜ Redis caching
- ⬜ Image optimization (Next.js Image)
- ⬜ Code splitting
- ⬜ Bundle optimization
- ⬜ Lazy loading
- ⬜ Compression (Gzip/Brotli)
- ⬜ CDN (Cloudflare)
- ⬜ Lighthouse score >90

### Testing:
- ⬜ Unit tests (backend)
- ⬜ Integration tests (API)
- ⬜ E2E tests (Playwright)
- ⬜ Load testing (k6)
- ⬜ Security testing (OWASP)
- ⬜ Accessibility testing (WCAG AA)

### Monitoring & Logging:
- ⬜ Error tracking (Sentry)
- ⬜ Uptime monitoring (Better Uptime)
- ⬜ Logging (Winston + Logtail)
- ⬜ Analytics (GA4 + Mixpanel)
- ⬜ Status page
- ⬜ Alert system (Slack + Email + SMS)

---

## 🎯 SUCCESS CRITERIA

### Technical:
- ✅ All features from blueprint implemented
- ✅ 15-layer security architecture in place
- ✅ DPDP Act 2023 compliant
- ✅ Lighthouse score >90
- ✅ API response time <200ms (P95)
- ✅ 99.9% uptime
- ✅ Can handle 1000+ concurrent users
- ✅ Zero critical security vulnerabilities

### Business:
- ✅ Freemium model implemented
- ✅ Payment gateway integrated
- ✅ Subscription system working
- ✅ Doctor marketplace functional
- ✅ Video sessions working
- ✅ Crisis detection active
- ✅ Multi-language support

### User Experience:
- ✅ Intuitive navigation
- ✅ Fast page loads (<2s)
- ✅ Mobile responsive
- ✅ Accessible (WCAG AA)
- ✅ Beautiful UI (Shadcn + Tailwind)
- ✅ Smooth animations
- ✅ Clear error messages

---

## 📝 NOTES FOR DEVELOPERS

### Critical Rules:
1. **Follow this blueprint 100%** - No deviations without approval
2. **Security first** - Never compromise on security
3. **Privacy by design** - DPDP compliance is mandatory
4. **Mobile-first** - Design for mobile, enhance for desktop
5. **Performance matters** - Every millisecond counts
6. **Accessibility** - WCAG AA compliance required
7. **Test everything** - No feature ships without tests
8. **Document as you go** - Code comments + API docs

### Code Standards:
- **Backend:** JavaScript ES6+, async/await, error handling
- **Frontend:** TypeScript, functional components, hooks
- **Naming:** camelCase for variables, PascalCase for components
- **Comments:** Explain WHY, not WHAT
- **Git:** Conventional commits (feat:, fix:, docs:, etc.)

### Environment Variables:
```env
# Database
MONGO_URI=mongodb+srv://...
REDIS_URL=redis://...

# JWT
JWT_SECRET=<256-bit random string>
JWT_REFRESH_SECRET=<256-bit random string>

# Encryption
ENCRYPTION_KEY=<256-bit hex string>

# External Services
GEMINI_API_KEY=...
RAZORPAY_KEY_ID=...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
DAILY_API_KEY=...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=...

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...

# Monitoring
SENTRY_DSN=...

# URLs
FRONTEND_URL=https://app.mindguard.ai
BACKEND_URL=https://api.mindguard.ai
```

---

## 🚀 READY TO BUILD

This blueprint is your **SINGLE SOURCE OF TRUTH**.  
Every line of code must align with this document.  
If in doubt, refer back to this blueprint.

**Let's build something world-class! 💪**

---

**Document Version:** 2.0  
**Last Updated:** April 18, 2026  
**Status:** ✅ COMPLETE - READY FOR IMPLEMENTATION

