# 🧠 MindGuard AI

**India's First AI Mental Health Companion**

> Making mental healthcare accessible, affordable, and stigma-free for every Indian.

---

## 🚀 Project Status

**Current Phase:** Phase 3 - User Portal (Starting)  
**Phase 1 Status:** ✅ 100% Complete (April 18, 2026)  
**Phase 2 Status:** ✅ 100% Complete (April 18, 2026)  
**Overall Progress:** 16.7% (2 of 12 phases complete)

### Recent Milestones:
- ✅ **Phase 1 Complete** - Foundation & Cleanup
  - 87+ unnecessary files removed
  - 305+ files verified and organized
  - 15 security layers implemented
  - 11 comprehensive documentation files created
  - 85% blueprint alignment achieved

- ✅ **Phase 2 Complete** - Authentication System (100% Complete)
  - ✅ JWT token system verified
  - ✅ 2FA (TOTP) system verified
  - ✅ Backup codes system implemented (10 single-use codes)
  - ✅ Enhanced token rotation verified
  - ✅ Device tracking system implemented
  - ✅ Session management endpoints (3 new)
  - ✅ Session cleanup cron job added
  - ✅ Session management UI created
  - ✅ Backup codes component created
  - ✅ Admin login page created
  - ✅ All auth pages verified
  - ✅ AuthGuard and RoleGuard verified

### Next Milestone:
- 🎯 **Phase 3** - User Portal - Core Features
  - Dashboard enhancements
  - AI chat improvements
  - Mood tracking
  - Journal features
  - Assessment system
  - Estimated: 2-3 weeks

---

## 🌟 Overview

MindGuard AI is a comprehensive mental health platform that combines AI-powered therapy with verified mental health professionals. We provide 24/7 support in Hindi, English, and Marathi, making mental healthcare accessible to millions of Indians.

### Key Features:
- 🤖 **AI Chat Therapy** - 24/7 support with Google Gemini AI
- 👨‍⚕️ **Verified Doctors** - Book sessions with RCI-registered psychologists
- 📊 **Mental Health Assessments** - PHQ-9, GAD-7 with personalized insights
- 📝 **Mood Tracking** - Daily mood logs with trend analysis
- 📖 **Personal Journal** - Secure, encrypted journaling
- 🎯 **Care Paths** - Personalized recovery recommendations
- 🔒 **100% Private** - End-to-end encrypted, DPDP Act 2023 compliant

---

## 💰 Pricing

### FREE (₹0/month)
- 20 AI chat messages per day
- Unlimited assessments & mood tracking
- 5 journal entries per month

### PLUS (₹299/month)
- Unlimited AI chat
- Advanced analytics
- PDF reports
- Ad-free experience

### CARE (₹999/month)
- Everything in Plus
- 1 FREE therapy session per month
- Priority booking
- Family account (4 members)

---

## 🛠️ Tech Stack

### Frontend:
- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS + Shadcn UI
- **State:** Zustand + React Query

### Backend:
- **Runtime:** Node.js 20
- **Framework:** Express.js
- **Database:** MongoDB Atlas
- **Cache:** Redis (Upstash)
- **Real-time:** Socket.io

### External Services:
- **AI:** Google Gemini 1.5 Pro
- **Payment:** Razorpay
- **Video:** Daily.co
- **SMS/WhatsApp:** Twilio
- **File Storage:** Cloudinary

---

## 📁 Project Structure

```
mindguard-ai/
├── backend/          # Node.js API server
├── frontend/         # Next.js web application
├── docs/             # Additional documentation
├── REBUILD-BLUEPRINT.md    # Complete technical specification
├── REBUILD-STATUS.md       # Current progress tracking
└── README.md               # This file
```

---

## 🚀 Getting Started

### Prerequisites:
- Node.js 20+
- MongoDB
- Redis
- Git

### Installation:

1. **Clone the repository:**
```bash
git clone https://github.com/yourusername/mindguard-ai.git
cd mindguard-ai
```

2. **Backend setup:**
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your credentials
npm run dev
```

3. **Frontend setup:**
```bash
cd frontend
npm install
cp .env.example .env.local
# Edit .env.local with your credentials
npm run dev
```

4. **Access the application:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

---

## 📚 Documentation

- **[REBUILD-BLUEPRINT.md](./REBUILD-BLUEPRINT.md)** - Complete technical specification (SINGLE SOURCE OF TRUTH)
- **[REBUILD-STATUS.md](./REBUILD-STATUS.md)** - Current implementation progress
- **[Backend README](./backend/README.md)** - Backend API documentation
- **[Frontend README](./frontend/README.md)** - Frontend application guide

---

## 🔐 Security

MindGuard AI implements a **15-layer security architecture**:

1. Cloudflare (DDoS Protection)
2. WAF (Web Application Firewall)
3. Rate Limiting (Adaptive)
4. Input Validation
5. Sanitization
6. Authentication (JWT + 2FA)
7. Authorization (RBAC)
8. Data Encryption (AES-256)
9. Cookie Security
10. CSRF Protection
11. Security Headers
12. Audit Logging
13. Dependency Security
14. Payment Security (PCI-DSS)
15. Monitoring & Incident Response

---

## 📜 Compliance

- ✅ **DPDP Act 2023** (India's Digital Personal Data Protection Act)
- ✅ **PCI-DSS** (Payment Card Industry Data Security Standard)
- ✅ **WCAG AA** (Web Content Accessibility Guidelines)
- ✅ **ISO 27001** (Information Security Management)

---

## 🤝 Contributing

We welcome contributions! Please read our contributing guidelines before submitting PRs.

### Development Workflow:
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is proprietary and confidential.  
© 2024-2026 MindGuard AI. All rights reserved.

---

## 📞 Contact

- **Website:** https://mindguard.ai
- **Email:** support@mindguard.ai
- **Twitter:** @MindGuardAI
- **LinkedIn:** MindGuard AI

---

## 🙏 Acknowledgments

- Google Gemini AI for powering our AI chat
- Razorpay for secure payment processing
- Daily.co for video session infrastructure
- All our verified mental health professionals
- Our users who trust us with their mental health journey

---

**Made with ❤️ in India**
