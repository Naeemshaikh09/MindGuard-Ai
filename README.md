# MindGuard AI — India's Mental Wellness Platform

A production-grade, full-stack mental health platform built for India. AI-powered support, verified therapist booking, multilingual (Hindi/Marathi/English/Hinglish), DPDP Act 2023 compliant.

**GitHub:** https://github.com/Naeemshaikh09/MindGuard-Ai

---

## Tech Stack

- **Frontend:** Next.js 15.5.15 (webpack), React 19, TypeScript, Tailwind CSS v4, Sonner, Recharts
- **Backend:** Node.js, Express 5, MongoDB Atlas, Mongoose, Socket.io
- **AI:** Google Gemini (gemini-2.5-flash-lite → gemini-1.5-flash → gemini-1.5-flash-8b fallback)
- **Auth:** JWT + refresh tokens, Google OAuth, Phone OTP (Twilio), bcrypt (12 rounds)
- **Payments:** Razorpay (mock/real)
- **Video:** Daily.co (native iframe embed)
- **Email:** Nodemailer + Gmail App Password

---

## Quick Start

### Backend
```bash
cd backend
npm install
cp .env.example .env   # fill in your keys
npm run dev            # port 5000
```

### Frontend
```bash
cd frontend
npm install
cp .env.local.example .env.local   # fill in your keys
npm run dev            # port 3000
```

### Seed Demo Data
```bash
cd backend
npm run seed:doctors        # 6 verified demo doctors with photos
npm run seed:demo-doctor    # demo.doctor@mindguard.care / Demo@1234
npm run seed:programs       # 5 recovery programs
```

---

## Environment Variables

### Backend `.env`
```
MONGODB_URI=mongodb+srv://...
JWT_SECRET=...
JWT_REFRESH_SECRET=...
GEMINI_API_KEY=...
ALERT_EMAIL=your@gmail.com
ALERT_EMAIL_PASSWORD=your_app_password
ADMIN_USERNAME=mindguard_admin_2026
FRONTEND_URL=http://localhost:3000
GOOGLE_CLIENT_ID=...
TWILIO_ACCOUNT_SID=...   # optional — dev mode shows OTP in response
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=...
RAZORPAY_KEY_ID=...       # optional — mock mode works without
RAZORPAY_KEY_SECRET=...
DAILY_API_KEY=...         # optional — for video sessions
```

### Frontend `.env.local`
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=...
NEXT_PUBLIC_ADMIN_USERNAME=mindguard_admin_2026
```

---

## Features

### User Side
- AI chat (Gemini, multilingual, crisis detection, 20/day free)
- PHQ-9 + GAD-7 + Stress + Sleep + Burnout assessment (28 questions)
- Smart Care Path — AI-driven triage recommendation
- Mood tracking with offline support (IndexedDB + background sync)
- Journal with AI emotion analysis
- Guided Recovery Programs (5 programs × 7 days)
- Vent Space, Student Mode, Meditation (Pranayama/Yoga Nidra/Om)
- Anonymous peer support groups (Socket.io real-time)
- Community forum with AI moderation
- Session booking (4-step, Razorpay, 24hr cancellation)
- Video sessions (Daily.co iframe)
- Session summaries (AI-generated SOAP notes)
- Progress tracking (PHQ-9/GAD-7 trends, mood charts)
- Notifications (real-time Socket.io + email)
- Profile page with tabbed settings (Privacy, Notifications, Security, Data)
- Consent dashboard (5 toggles, DPDP Act 2023 logged)
- Data export (JSON), account deletion
- PWA with service worker, offline support
- Multi-language UI (EN/HI/MR, 100+ keys)

### Doctor Side
- 3-layer verification (Identity → Credentials → Platform Approval)
- Professional registration (5-step, file upload from device, max 5MB)
- Doctor dashboard (6 tabs: Overview, Sessions, Patients, Earnings, Availability, Security)
- AI intake summaries before sessions
- SOAP notes editor
- Payout ledger + bank/UPI details (AES-256 encrypted)
- Availability calendar management
- Patient history + risk flags

### Admin / Developer
- Admin panel (doctor approvals, reports, crisis alerts, coupons)
- Developer analytics console (users, doctors, sessions, revenue, login methods, moderation)
- 2FA mandatory for admin accounts

---

## Architecture

```
mindguard-ai/
├── backend/
│   ├── controllers/     # 25 controllers
│   ├── models/          # 22 Mongoose models
│   ├── routes/          # 26 route files
│   ├── middleware/       # WAF, auth, sanitize, security logger
│   ├── utils/           # email, socket, cron, PDF, backup
│   └── tests/           # 156 passing tests
└── frontend/
    ├── app/             # 35+ pages (Next.js App Router)
    ├── components/      # Reusable components
    ├── context/         # Language, Socket, Theme
    └── lib/             # API, auth, storage, i18n
```

---

## Test Accounts

| Role | Email | Password |
|------|-------|----------|
| Demo Doctor | demo.doctor@mindguard.care | Demo@1234 |
| Admin | Set `ADMIN_USERNAME` in `.env` | — |

---

## Security

- WAF middleware (DDoS, path traversal, scanner detection)
- Rate limiting (300 req/15min prod, 2000 dev)
- Helmet CSP, HSTS, XSS protection
- NoSQL injection prevention (mongo-sanitize)
- Prompt injection detection for AI chat
- AES-256 encryption for bank details
- DPDP Act 2023 compliant (consent logs, data export, deletion)

---

## ChunkLoadError Fix

If you see `ChunkLoadError` in the browser, clear the Next.js cache:
```bash
# Windows
Remove-Item -Recurse -Force frontend/.next
# Then restart: npm run dev
```

Or use webpack instead of Turbopack:
```bash
npm run dev:webpack
```

---

© 2026 MindGuard AI · DPDP Act 2023 Compliant
