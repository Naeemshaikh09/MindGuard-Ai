# MindGuard AI — Deployment Guide

## Overview

MindGuard AI consists of three runtime components:

| Component | Description | Port |
|-----------|-------------|------|
| `api` | Express REST API + Socket.io | 5000 |
| `worker` | Background job processor (BullMQ) | 5001 (health) |
| `redis` | Cache, rate limiting, queues | 6379 |

The frontend (Next.js) is deployed separately on Vercel or as a Docker container.

---

## Prerequisites

- Node.js 20+
- MongoDB Atlas cluster (M10+ recommended for production)
- Redis (Upstash recommended for managed Redis)
- Cloudinary account (file uploads)
- Razorpay account (payments)
- Twilio account (WhatsApp notifications)
- Daily.co account (video sessions)
- Google Cloud project (OAuth)
- Gmail App Password (email notifications)

---

## Environment Variables

Copy `.env.production.template` to `.env` and fill in all values:

```bash
cp .env.production.template .env
```

### Required Variables

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | JWT signing secret (min 32 chars, cryptographically random) |
| `JWT_REFRESH_SECRET` | JWT refresh token secret (min 32 chars) |
| `ENCRYPTION_KEY` | AES-256 key (exactly 64 hex chars) |
| `FRONTEND_URL` | Frontend URL (e.g., `https://app.mindguard.ai`) |
| `REDIS_URL` | Redis connection URL |
| `RAZORPAY_KEY_ID` | Razorpay API key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay API key secret |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook signing secret |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `TWILIO_ACCOUNT_SID` | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | Twilio auth token |
| `TWILIO_PHONE_NUMBER` | Twilio WhatsApp number |
| `DAILY_API_KEY` | Daily.co API key |
| `GEMINI_API_KEY` | Google Gemini AI API key |
| `ALERT_EMAIL` | Gmail address for notifications |
| `ALERT_EMAIL_PASSWORD` | Gmail App Password |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `ADMIN_USERNAME` | Admin login username |

### Generating Secrets

```bash
# JWT secrets (64 hex chars = 256 bits)
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Encryption key (32 bytes = 64 hex chars for AES-256)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Docker Deployment

### Build and Start

```bash
# Copy and fill environment variables
cp .env.production.template .env
# Edit .env with your values

# Build and start all services
docker compose -f docker-compose.prod.yml up --build -d

# Check health
curl http://localhost:5000/api/health
curl http://localhost:5000/api/ready
```

### Individual Service Commands

```bash
# View logs
docker compose logs -f api
docker compose logs -f worker

# Restart a service
docker compose restart api

# Scale API (requires Redis for session sharing)
docker compose up --scale api=3 -d
```

---

## Railway Deployment

1. Connect your GitHub repository to Railway
2. Create a new project with the `backend/` directory as root
3. Set all environment variables in the Railway dashboard
4. Railway will auto-detect the `railway.toml` configuration
5. The `Procfile` or `railway.toml` start command runs `npm start`

### Worker Process

Deploy the worker as a separate Railway service:
- Root directory: `backend/`
- Start command: `npm run worker`
- Set `WORKER_ENABLED=true`

---

## Vercel Deployment (Frontend)

1. Connect your GitHub repository to Vercel
2. Set root directory to `frontend/`
3. Set environment variables:
   - `NEXT_PUBLIC_API_URL` — your Railway API URL
   - `NEXT_PUBLIC_SOCKET_URL` — your Railway API URL (same)
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID` — Razorpay public key
   - `NEXT_PUBLIC_DAILY_DOMAIN` — your Daily.co domain
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID` — Google OAuth client ID
   - `NEXT_PUBLIC_ADMIN_USERNAME` — admin username

---

## Health Checks

| Endpoint | Purpose | Expected Response |
|----------|---------|-------------------|
| `GET /api/health` | Liveness probe | `{"status":"ok"}` |
| `GET /api/ready` | Readiness probe | `{"status":"ready"}` |
| `GET /api/v1/metrics` | System metrics | JSON metrics |

---

## Database Setup

### MongoDB Atlas

1. Create an M10+ cluster (M0 free tier is NOT recommended for production)
2. Create a database user with read/write access
3. Whitelist your server IP (or use 0.0.0.0/0 with strong credentials)
4. Enable Atlas Search for doctor search functionality
5. Run index setup: `node utils/ensureIndexes.js`

### Seed Data

```bash
# Seed recovery programs
node utils/seedPrograms.js

# Seed demo doctors (optional)
node utils/seedDoctors.js

# Seed coupons
node utils/seedCoupons.js
```

---

## SSL / TLS

- In production, all traffic must be HTTPS
- The API server redirects HTTP → HTTPS automatically when `NODE_ENV=production`
- Use nginx or a load balancer to terminate SSL
- See `nginx/nginx.conf` for the reference nginx configuration

---

## Monitoring

- Health endpoint: `GET /api/health` — use with UptimeRobot or Pingdom
- Metrics endpoint: `GET /api/v1/metrics` — system performance metrics
- Logs: Winston structured JSON logs in `logs/` directory
- Worker health: `GET http://localhost:5001/health`

---

## Backup

Automated MongoDB backups run daily via the worker process.
Backup files are stored in `backups/` (local) or Cloudinary (production).

Manual backup:
```bash
node utils/backup.js
```

---

## Rollback

```bash
# Roll back to previous Docker image
docker compose down
docker compose up -d --no-build  # uses cached image

# Or redeploy previous git commit
git checkout <previous-commit>
docker compose up --build -d
```

---

## Troubleshooting

### Server won't start
- Check `NODE_ENV` is set correctly
- Verify all required env vars are present
- Check MongoDB connection string
- Run: `node -e "require('./utils/validateEnv').validateEnv()"`

### Redis connection errors
- Verify `REDIS_URL` format: `rediss://default:PASSWORD@HOST:PORT`
- For Upstash, use `rediss://` (TLS) not `redis://`
- The server degrades gracefully without Redis in development

### Payment webhook failures
- Verify `RAZORPAY_WEBHOOK_SECRET` matches the secret in Razorpay dashboard
- Ensure the webhook URL is `https://your-api.com/api/payments/webhook`
- Check that the raw body parser is applied before JSON parser for `/api/payments/webhook`
