# MindGuard AI - Production Deployment Guide

This guide walks you through deploying MindGuard AI to production.

## Prerequisites

- [ ] Domain registered (`mindguard.care`)
- [ ] MongoDB Atlas account (M10+ cluster recommended)
- [ ] Redis instance (Upstash/Redis Cloud/self-hosted)
- [ ] Cloudinary account for file storage
- [ ] Razorpay account (KYC completed)
- [ ] Twilio account for WhatsApp/SMS
- [ ] Daily.co account for video calls
- [ ] Gemini API key from Google AI Studio

## Quick Start (Railway/Render)

### 1. Backend API Deployment

```bash
# 1. Fork/clone the repository
git clone https://github.com/yourusername/mindguard-ai
cd mindguard-ai/backend

# 2. Create production environment
cp .env.production.template .env
# Fill in all the values in .env

# 3. Deploy to Railway
railway login
railway new mindguard-api
railway add
railway up

# Or deploy to Render
# Connect your GitHub repo to Render dashboard
# Set environment variables in Render dashboard
```

### 2. Worker Process Deployment

```bash
# Deploy worker as separate service
railway new mindguard-worker
# Set same environment variables + WORKER_ENABLED=true
# Set start command: node worker/index.js
railway up
```

### 3. Frontend Deployment (Vercel)

```bash
cd ../frontend

# Deploy to Vercel
vercel --prod
# Set environment variables in Vercel dashboard:
# NEXT_PUBLIC_API_URL=https://your-api-domain.railway.app/api
# NEXT_PUBLIC_SOCKET_URL=https://your-api-domain.railway.app
# NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_...
```

## Docker Deployment

### 1. Build and Push Images

```bash
# Build backend image
docker build -t mindguard-api:latest ./backend

# Build worker image  
docker build -f ./backend/Dockerfile.worker -t mindguard-worker:latest ./backend

# Build frontend image
docker build -t mindguard-frontend:latest ./frontend

# Push to registry (Docker Hub/GHCR)
docker push yourusername/mindguard-api:latest
docker push yourusername/mindguard-worker:latest
docker push yourusername/mindguard-frontend:latest
```

### 2. Deploy with Docker Compose

```bash
# Copy production compose file
cp docker-compose.prod.yml docker-compose.yml

# Set environment variables
export MONGODB_URI="mongodb+srv://..."
export REDIS_URL="redis://..."
# ... set all other variables

# Deploy
docker-compose up -d
```

## Environment Setup

### 1. MongoDB Atlas

1. Create M10+ cluster in Mumbai (ap-south-1)
2. Create database user with strong password
3. Configure IP allowlist (backend server IPs only)
4. Enable Continuous Cloud Backup
5. Set up Atlas alerts for connection/disk usage

### 2. Redis Setup

**Option A: Upstash (Recommended for startups)**
```bash
# Sign up at upstash.com
# Create Redis database
# Copy REDIS_URL to environment
```

**Option B: Redis Cloud**
```bash
# Sign up at redis.com
# Create subscription
# Copy connection string to REDIS_URL
```

### 3. Domain & SSL

1. Point DNS to your deployment:
   ```
   api.mindguard.care → Railway/Render app URL
   app.mindguard.care → Vercel deployment
   ```

2. Enable Cloudflare proxy (orange cloud)
3. Set SSL mode to "Full (Strict)"
4. Enable "Always Use HTTPS"

## Production Validation

### 1. Run Health Checks

```bash
# API health
curl https://api.mindguard.care/api/health

# Worker health  
curl https://api.mindguard.care:5001/health

# Frontend
curl https://app.mindguard.care
```

### 2. Run Test Suite

```bash
cd backend

# Run all production tests
npm run test:phase12
npm run test:phase6  # Security tests
npm run test:phase11 # Compliance tests

# Run load test
k6 run tests/load/k6-smoke.js --env BASE_URL=https://api.mindguard.care
```

### 3. Manual Validation

1. **User Registration**: Create test account
2. **AI Chat**: Send message, verify response
3. **Doctor Listing**: Browse doctors
4. **Admin Panel**: Login with admin credentials
5. **Payment Flow**: Test in Razorpay test mode first

## Monitoring Setup

### 1. Uptime Monitoring

```bash
# UptimeRobot setup
# Monitor: https://api.mindguard.care/api/health (1 min)
# Monitor: https://app.mindguard.care (5 min)
# Alert: Email + WhatsApp on 2 consecutive failures
```

### 2. Error Tracking

```bash
# Sentry setup
# Add SENTRY_DSN to environment variables
# Verify error reporting works
```

### 3. Performance Monitoring

```bash
# Railway/Render built-in metrics
# Monitor: Response time, error rate, memory usage
# Set up alerts for high error rate (>5%)
```

## Security Checklist

- [ ] All secrets in environment variables (not code)
- [ ] JWT tokens expire in 15 minutes
- [ ] HTTPS enforced on all domains
- [ ] CORS configured for frontend domain only
- [ ] Rate limiting enabled (300 req/15min)
- [ ] File upload size limited to 5MB
- [ ] Database IP allowlist configured
- [ ] Admin 2FA enforced
- [ ] Doctor verification workflow active

## Backup & Recovery

### 1. Database Backups

- [ ] Atlas Continuous Cloud Backup enabled
- [ ] Point-in-time recovery configured (7 days)
- [ ] Monthly restore drill scheduled

### 2. File Storage Backups

- [ ] Cloudinary backup enabled (paid plans)
- [ ] Doctor documents backed up to S3

### 3. Application Backups

```bash
# Daily backup cron (already configured)
# Runs at 2 AM IST, stores in backend/backups/
# Upload to S3/Cloudinary for redundancy
```

## Rollback Plan

### 1. Application Rollback

```bash
# Railway: Click "Rollback" in dashboard
# Render: Redeploy previous commit
# Docker: Deploy previous image tag
```

### 2. Database Rollback

```bash
# Atlas point-in-time restore
# Create temporary cluster from backup
# Switch connection string
```

## Go-Live Checklist

### Pre-Launch (24 hours before)

- [ ] All environment variables configured
- [ ] SSL certificates valid
- [ ] Monitoring alerts configured
- [ ] Team briefed on launch plan
- [ ] Rollback plan tested

### Launch Day

- [ ] Deploy during low-traffic hours (2-4 AM IST)
- [ ] Monitor error rate for first 30 minutes
- [ ] Run post-deployment smoke test
- [ ] Verify all critical flows work
- [ ] Announce launch after validation

### Post-Launch (First 24 hours)

- [ ] Monitor error rate continuously
- [ ] Check database connection stability
- [ ] Verify worker processing jobs
- [ ] Check email/WhatsApp delivery
- [ ] Review logs for anomalies

## Support & Maintenance

### Daily Tasks

- [ ] Check error rate in monitoring dashboard
- [ ] Review application logs for warnings
- [ ] Verify backup completion
- [ ] Monitor database performance

### Weekly Tasks

- [ ] Review user feedback and bug reports
- [ ] Check security alerts
- [ ] Review performance metrics
- [ ] Update dependencies if needed

### Monthly Tasks

- [ ] Security audit and penetration testing
- [ ] Performance optimization review
- [ ] Backup restore drill
- [ ] Team retrospective and improvements

## Troubleshooting

### Common Issues

**API returns 500 errors**
```bash
# Check logs: railway logs or render logs
# Verify environment variables set
# Check database connection
```

**Worker not processing jobs**
```bash
# Check worker health: curl worker-url:5001/health
# Verify WORKER_ENABLED=true
# Check Redis connection
```

**Frontend not loading**
```bash
# Check Vercel deployment logs
# Verify API_URL environment variable
# Check CORS configuration
```

**Database connection issues**
```bash
# Verify MongoDB Atlas IP allowlist
# Check connection string format
# Verify database user permissions
```

## Contact & Support

- **Technical Issues**: Create GitHub issue
- **Production Emergencies**: [Your emergency contact]
- **Documentation**: See `/docs` folder for detailed blueprints

---

**Last Updated**: April 2026  
**Version**: 1.0.0