# MindGuard AI 🧠💙

India's first AI-powered multilingual mental wellness platform. Chat in Hindi, Marathi, English or Hinglish. PHQ-9/GAD-7 assessments, crisis detection, verified therapist booking.

## Features

- **AI Chat** — Gemini-powered, multilingual (Hindi/Marathi/Hinglish/English), crisis detection
- **Assessments** — PHQ-9, GAD-7, Stress, Sleep, Burnout (5-stage, 28 questions)
- **Doctor Booking** — Verified therapists, 4-step booking, Razorpay payments
- **Video Sessions** — Daily.co integration, SOAP notes, live transcript, AI summaries
- **Progress Tracking** — PHQ-9/GAD-7 trends, mood charts, therapy adherence
- **PWA** — Offline support, push notifications, installable on mobile
- **Security** — 2FA TOTP, WAF, AES-256 encryption, JWT refresh tokens, rate limiting

## Tech Stack

**Frontend:** Next.js 16, TypeScript, Tailwind CSS, Socket.io, Sonner, Recharts  
**Backend:** Node.js, Express, MongoDB Atlas, Gemini AI, Winston logger  
**Security:** Helmet, mongo-sanitize, bcrypt, speakeasy (TOTP), AES-256-GCM

## Setup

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
# Fill in your API keys in .env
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

### 4. Environment Variables

Copy `.env.example` → `.env` (backend) and `.env.local.example` → `.env.local` (frontend).

Required keys:
- `MONGODB_URI` — MongoDB Atlas connection string
- `GEMINI_API_KEY` — Google AI Studio (free)
- `JWT_SECRET` — Random 64-char string
- `ALERT_EMAIL` + `ALERT_EMAIL_PASSWORD` — Gmail App Password

Optional (for full features):
- `DAILY_API_KEY` — Video calls (daily.co, free 10k min/month)
- `RAZORPAY_KEY_ID/SECRET` — Payments (test mode)
- `CLOUDINARY_*` — File uploads (free 25GB)
- `ENCRYPTION_KEY` — Bank details encryption

## Atlas Setup

Run the setup script after configuring MongoDB:
```bash
cd backend
node utils/atlasSetup.js
```

## Mobile App (Capacitor)

To build for Android/iOS App Store:
```bash
cd frontend

# Install Capacitor
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios

# Build Next.js as static export first
npm run build

# Initialize Capacitor (already configured in capacitor.config.ts)
npx cap sync

# Add platforms
npx cap add android
npx cap add ios

# Open in Android Studio / Xcode
npx cap open android
npx cap open ios
```

> Note: Set `output: 'export'` in next.config.ts for static export, or use a live server URL in capacitor.config.ts for development.

## Security Notes

- Never commit `.env` files
- Set `NODE_ENV=production` in production
- Run `node utils/atlasSetup.js` to verify Atlas security
- Register with `ADMIN_USERNAME` value to get admin access

## License

MIT
