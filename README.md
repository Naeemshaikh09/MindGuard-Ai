# MindGuard AI 🧠💙

India's first AI-powered multilingual mental wellness platform. Chat in Hindi, Marathi, English or Hinglish. PHQ-9/GAD-7 assessments, crisis detection, verified therapist booking, and a full doctor verification + payout system.

## Features

### For Users
- **AI Chat** — Gemini-powered, multilingual (Hindi/Marathi/Hinglish/English + 5 more), crisis detection
- **Assessments** — PHQ-9, GAD-7, Stress, Sleep, Burnout (5-stage, 28 questions)
- **Smart Care Path Engine** — AI-powered triage: recommends AI self-help / counselor / psychologist / urgent support based on scores
- **Guided Recovery Programs** — 5 structured 7-day programs (exam stress, sleep, anxiety, burnout, daily calm)
- **Doctor Booking** — Verified therapists, 4-step booking, Razorpay payments (UPI/PhonePe/Paytm/Card)
- **Video Sessions** — Daily.co iframe embed, SOAP notes, live transcript, AI summaries
- **Progress Tracking** — PHQ-9/GAD-7 trends, mood charts, therapy adherence, relapse detection
- **Journal & Forum** — Private journal, community forum, peer support groups
- **Voice Companion** — Browser-native STT, Hindi/Hinglish/English, TTS responses
- **Consent Dashboard** — 5 granular privacy toggles (AI analysis, transcripts, WhatsApp, report sharing, trusted contact)
- **Phone OTP Login** — SMS OTP via Twilio (dev mode returns OTP in response)
- **PWA** — Offline support, push notifications, installable on mobile
- **Multi-language UI** — 100+ i18n keys, EN/HI/MR

### For Doctors
- **3-Layer Verification** — Identity (Aadhaar/PAN/selfie) + Credentials (degree/registration) + Platform approval
- **AI Intake Handoff** — Gemini-generated patient context summary before each session
- **Doctor Dashboard** — Sessions, patients, earnings ledger, availability manager, SOAP notes
- **Payout Ledger** — Total earned, pending payout, completed payout, platform commission (20%), monthly statement
- **Verified Badge** — Only approved doctors visible in public listing

### For Admins
- **3-Layer Review Panel** — Verify each layer independently, view uploaded documents
- **Crisis Alerts** — Real-time high/critical risk user monitoring
- **Coupon System** — Create/manage discount coupons
- **User Management** — Risk distribution, weekly signups chart

### Auth
- **Email + Password** — Anonymous display name, bcrypt (12 rounds)
- **Google OAuth** — Server-side token verification, JWT issued
- **Phone OTP** — Twilio SMS (dev mode: OTP in response)
- **2FA TOTP** — speakeasy, QR code setup, required for admin

### Security
- WAF (custom), Helmet, mongo-sanitize, rate limiting, AES-256-GCM encryption
- JWT + refresh tokens (7d/30d), DPDP Act 2023 compliant
- Consent logging, relapse detection cron, audit logs

## Tech Stack

**Frontend:** Next.js 16, TypeScript, Tailwind CSS v4, Socket.io, Sonner, Recharts  
**Backend:** Node.js, Express, MongoDB Atlas, Gemini AI (gemini-1.5-flash fallback chain), Winston  
**Security:** Helmet, mongo-sanitize, bcrypt, speakeasy (TOTP), AES-256-GCM, google-auth-library

## Quick Start

### 1. Clone
```bash
git clone https://github.com/Naeemshaikh09/MindGuard-Ai.git
cd MindGuard-Ai
```

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env
# Fill in your API keys in .env (MONGODB_URI and GEMINI_API_KEY are required)
node server.js
```

### 3. Frontend
```bash
cd frontend
npm install --legacy-peer-deps
cp .env.local.example .env.local
# Fill in your values in .env.local
npm run dev
```

### 4. Seed Demo Doctors
```bash
cd backend
node utils/seedDoctors.js
```

### 5. Environment Variables

**Required:**
- `MONGODB_URI` — MongoDB Atlas connection string
- `GEMINI_API_KEY` — Google AI Studio (free at aistudio.google.com)
- `JWT_SECRET` — Random 64-char string

**Optional (for full features):**
- `ALERT_EMAIL` + `ALERT_EMAIL_PASSWORD` — Gmail App Password (booking emails)
- `GOOGLE_CLIENT_ID` — Google OAuth (enables "Continue with Google")
- `DAILY_API_KEY` — Video calls (daily.co, free 10k min/month)
- `RAZORPAY_KEY_ID/SECRET` — Payments (test mode)
- `CLOUDINARY_*` — File uploads for doctor documents (free 25GB)
- `ENCRYPTION_KEY` — AES-256 for bank details encryption

## Testing

```bash
# Backend unit tests (156 tests)
cd backend
npm run test:all

# E2E tests (Playwright)
cd frontend
npm run test:e2e:chrome

# Load tests (k6)
cd backend
k6 run tests/load/k6-smoke.js
```

## Deployment

### Railway / Render (Backend)
1. Connect GitHub repo
2. Set root directory to `backend`
3. Add all env vars from `.env.example`
4. Deploy

### Vercel (Frontend)
1. Connect GitHub repo
2. Set root directory to `frontend`
3. Add all env vars from `.env.local.example`
4. Deploy

## Security Notes

- Never commit `.env` files (already in `.gitignore`)
- Set `NODE_ENV=production` in production (activates HSTS, CSP, file logging)
- Run `node utils/atlasSetup.js` to verify Atlas security settings
- Register with `ADMIN_USERNAME` value to get admin access
- Admin accounts require 2FA to be enabled

## License

MIT
