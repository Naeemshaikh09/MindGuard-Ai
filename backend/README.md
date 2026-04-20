# 🔧 MindGuard AI - Backend API

Node.js + Express backend for MindGuard AI mental health platform.

---

## 🚀 Quick Start

### Prerequisites:
- Node.js 20+
- MongoDB (local or Atlas)
- Redis (local or Upstash)

### Installation:

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.production.template .env

# Edit .env with your credentials
nano .env

# Run development server
npm run dev
```

### Access:
- API Server: http://localhost:5000
- Health Check: http://localhost:5000/api/health

---

## 📁 Project Structure

```
backend/
├── config/          # Database configuration
├── controllers/     # Request handlers
├── models/          # Mongoose schemas
├── middleware/      # Express middleware
├── routes/          # API routes
├── utils/           # Helper functions
├── queues/          # Background jobs
├── worker/          # Worker processes
├── tests/           # Test suites
├── logs/            # Application logs
├── backups/         # Database backups
└── server.js        # Main entry point
```

---

## 🔑 Environment Variables

Required variables in `.env`:

```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/mindguard
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-256-bit-secret
JWT_REFRESH_SECRET=your-256-bit-refresh-secret

# External Services
GEMINI_API_KEY=your-gemini-api-key
RAZORPAY_KEY_ID=your-razorpay-key
RAZORPAY_KEY_SECRET=your-razorpay-secret
DAILY_API_KEY=your-daily-api-key
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

See `.env.production.template` for complete list.

---

## 📡 API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/forgot-password` - Password reset request
- `POST /api/auth/reset-password` - Reset password

### Chat
- `POST /api/chat/send` - Send message to AI
- `GET /api/chat/history` - Get chat history
- `GET /api/chat/sessions` - Get all sessions

### Doctors
- `GET /api/doctors` - List all doctors
- `GET /api/doctors/:id` - Get doctor details
- `POST /api/doctors/register` - Doctor registration

### Bookings
- `POST /api/bookings` - Create booking
- `GET /api/bookings` - Get user bookings
- `GET /api/bookings/:id` - Get booking details
- `PUT /api/bookings/:id/cancel` - Cancel booking

### Assessments
- `POST /api/assessments` - Submit assessment
- `GET /api/assessments` - Get assessment history
- `GET /api/assessments/:id` - Get assessment details

### Mood
- `POST /api/mood` - Log mood
- `GET /api/mood/history` - Get mood history
- `GET /api/mood/trends` - Get mood trends

For complete API documentation, see [REBUILD-BLUEPRINT.md](../REBUILD-BLUEPRINT.md)

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run specific test suite
npm test -- tests/unit/auth.test.js

# Run with coverage
npm run test:coverage

# Run load tests (requires k6)
k6 run tests/load/k6-load.js
```

---

## 🚢 Deployment

### Railway (Recommended)

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Deploy
railway up
```

### Docker

```bash
# Build image
docker build -t mindguard-backend .

# Run container
docker run -p 5000:5000 --env-file .env mindguard-backend
```

### PM2 (Production)

```bash
# Install PM2
npm install -g pm2

# Start with PM2
pm2 start ecosystem.config.js --env production

# Monitor
pm2 monit

# Logs
pm2 logs
```

---

## 🔐 Security

- 15-layer security architecture
- JWT authentication with refresh tokens
- 2FA support (TOTP)
- Rate limiting
- Input validation & sanitization
- CSRF protection
- Security headers (Helmet)
- Audit logging

See [security-scale-blueprint.md](../docs/security-scale-blueprint.md) for details.

---

## 📊 Monitoring

- Error tracking: Sentry
- Logging: Winston + Logtail
- Health checks: `/api/health`
- Metrics: `/api/metrics` (admin only)

---

## 🤝 Contributing

1. Follow the [REBUILD-BLUEPRINT.md](../REBUILD-BLUEPRINT.md)
2. Write tests for new features
3. Follow ESLint rules
4. Use conventional commits

---

## 📄 License

Proprietary and confidential.  
© 2024-2026 MindGuard AI. All rights reserved.
