# MindGuard AI - Frontend

**Version:** 2.0  
**Framework:** Next.js 15 (App Router)  
**Language:** TypeScript  
**Styling:** Tailwind CSS 4 + Shadcn UI

---

## 📋 Overview

This is the frontend application for MindGuard AI - India's most trusted mental health companion. Built with Next.js 15 using the App Router, TypeScript, and modern React patterns.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20 LTS or higher
- npm or yarn
- Backend API running (see `../backend/README.md`)

### Installation

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Update .env.local with your values
```

### Development

```bash
# Start development server (default port 3001)
npm run dev

# Start with Turbopack (faster)
npm run dev:turbo

# Start on specific port
npm run dev:port

# Clean build and start
npm run dev:clean
```

Open [http://localhost:3001](http://localhost:3001) in your browser.

---

## 📁 Project Structure

```
frontend/
├── app/                         # Next.js 15 App Router
│   ├── (public)/               # Public routes (no auth)
│   │   ├── page.tsx            # Landing page
│   │   ├── about/
│   │   ├── pricing/
│   │   ├── blog/
│   │   └── resources/
│   ├── (auth)/                 # Authentication routes
│   │   ├── login/
│   │   ├── signup/
│   │   ├── doctor-login/
│   │   └── admin-login/
│   ├── (user)/                 # User portal
│   │   ├── dashboard/
│   │   ├── chat/
│   │   ├── doctors/
│   │   ├── bookings/
│   │   ├── assessments/
│   │   ├── mood/
│   │   ├── journal/
│   │   ├── analytics/
│   │   ├── care-path/
│   │   ├── programs/
│   │   ├── profile/
│   │   └── settings/
│   ├── (doctor)/               # Doctor portal (teal theme)
│   │   └── doctor-dashboard/
│   ├── (admin)/                # Admin portal (dark theme)
│   │   └── admin/
│   ├── layout.tsx              # Root layout
│   ├── globals.css             # Global styles
│   └── not-found.tsx           # 404 page
├── components/
│   ├── ui/                     # Shadcn UI components
│   ├── layout/                 # Layout components
│   ├── landing/                # Landing page components
│   ├── auth/                   # Auth components
│   ├── chat/                   # Chat components
│   ├── doctors/                # Doctor components
│   ├── dashboard/              # Dashboard components
│   ├── admin/                  # Admin components
│   ├── charts/                 # Chart components
│   ├── journal/                # Journal components
│   ├── settings/               # Settings components
│   └── common/                 # Common components
├── lib/
│   ├── api.ts                  # Axios instance
│   ├── socket.ts               # Socket.io client
│   ├── utils.ts                # Helper functions
│   ├── constants.ts            # Constants
│   └── i18n.ts                 # Internationalization
├── hooks/
│   ├── useAuth.ts              # Auth hook
│   ├── useChat.ts              # Chat hook
│   ├── useDoctors.ts           # Doctors hook
│   └── useBooking.ts           # Booking hook
├── context/
│   ├── AuthContext.tsx         # Auth context
│   ├── ThemeContext.tsx        # Theme context
│   └── LanguageContext.tsx     # Language context
├── types/
│   ├── user.ts                 # User types
│   ├── doctor.ts               # Doctor types
│   └── booking.ts              # Booking types
├── public/
│   ├── images/
│   ├── icons/
│   ├── manifest.json           # PWA manifest
│   └── sw.js                   # Service worker
└── tests/
    └── e2e/                    # Playwright E2E tests
```

---

## 🔧 Environment Variables

Create a `.env.local` file in the frontend directory:

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000

# External Services
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
NEXT_PUBLIC_RAZORPAY_KEY_ID=your_razorpay_key
NEXT_PUBLIC_DAILY_CO_DOMAIN=your_daily_domain

# Analytics (Optional)
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX
NEXT_PUBLIC_MIXPANEL_TOKEN=your_mixpanel_token

# Feature Flags
NEXT_PUBLIC_ENABLE_PWA=true
NEXT_PUBLIC_ENABLE_VOICE_CHAT=false
```

See `.env.example` for complete list.

---

## 🎨 Tech Stack

### Core
- **Next.js 15** - React framework with App Router
- **TypeScript** - Type safety
- **React 19** - UI library
- **Tailwind CSS 4** - Utility-first CSS

### UI Components
- **Shadcn UI** - Accessible component library
- **Lucide React** - Icon library
- **Recharts** - Charts and graphs
- **Framer Motion** - Animations (optional)

### State & Data
- **Zustand** - Lightweight state management
- **React Query** - Data fetching & caching
- **Socket.io Client** - Real-time communication
- **Axios** - HTTP client

### Forms & Validation
- **React Hook Form** - Form management
- **Zod** - Schema validation

### PWA
- **next-pwa** - Progressive Web App support
- **Service Worker** - Offline support

---

## 🧪 Testing

### E2E Tests (Playwright)

```bash
# Run all E2E tests
npm run test:e2e

# Run with UI
npm run test:e2e:ui

# Run in headed mode (see browser)
npm run test:e2e:headed

# Run specific browser
npm run test:e2e:chrome

# Run mobile tests
npm run test:e2e:mobile

# View test report
npm run test:e2e:report
```

### Test Coverage
- Landing page
- Authentication flows
- Assessment (PHQ-9, GAD-7)
- Doctor browsing & booking
- Dashboard features
- Chat functionality
- Security tests
- UI states

---

## 🏗️ Build & Deploy

### Production Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

### Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Deploy to production
vercel --prod
```

### Docker Build

```bash
# Build Docker image
docker build -t mindguard-frontend .

# Run container
docker run -p 3000:3000 mindguard-frontend
```

---

## 🎯 Key Features

### Role-Based Portals
- **Public Website** - Landing, pricing, blog
- **User Portal** - Dashboard, chat, bookings
- **Doctor Portal** - Patient management, earnings
- **Admin Portal** - Platform management

### Core Features
- AI-powered chat (Gemini 1.5 Pro)
- Mental health assessments (PHQ-9, GAD-7)
- Mood tracking & analytics
- Doctor marketplace & booking
- Video therapy sessions (Daily.co)
- Personal journal
- Care path recommendations
- Recovery programs
- Multi-language support (Hindi, English, Marathi)

### Security
- JWT authentication
- 2FA (TOTP)
- CSRF protection
- XSS prevention
- Secure cookies
- Rate limiting

### Performance
- Server-side rendering (SSR)
- Static generation (SSG)
- Image optimization
- Code splitting
- Lazy loading
- PWA support

---

## 📱 PWA Features

- Offline support
- Install prompt
- Push notifications
- App manifest
- Service worker
- Splash screen

---

## 🌍 Internationalization

Supported languages:
- English (en)
- Hindi (hi)
- Marathi (mr)

Language files: `lib/i18n.ts`

---

## 🔗 Related Documentation

- **Main Blueprint:** `../REBUILD-BLUEPRINT.md`
- **Backend API:** `../backend/README.md`
- **Deployment Guide:** `../docs/deployment-infrastructure-blueprint.md`
- **Security Guide:** `../docs/security-scale-blueprint.md`

---

## 📞 Support

For issues or questions:
- Check `../REBUILD-BLUEPRINT.md` for specifications
- Review backend API documentation
- Check deployment guides in `/docs`

---

**Last Updated:** April 18, 2026
