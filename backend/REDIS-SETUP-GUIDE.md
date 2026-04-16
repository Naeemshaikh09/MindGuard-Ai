# Redis Setup Guide for MindGuard AI

## Why Redis is Required

Redis is **CRITICAL** for production deployment and proper load testing. It provides:

1. **OTP Storage** - Phone verification codes
2. **Refresh Token Management** - Secure logout/invalidation
3. **Rate Limiting** - DDoS protection across multiple instances
4. **Doctor Login Lockout** - Security after failed attempts
5. **Socket.io Adapter** - Real-time features across multiple servers
6. **Caching** - Performance optimization for doctor listings, notifications, etc.

---

## Quick Setup Options

### Option 1: Cloud Redis (Recommended for Testing) ⭐

**Upstash Redis** - Free tier, instant setup, perfect for load testing

1. Go to [https://upstash.com](https://upstash.com)
2. Sign up (free, no credit card required)
3. Click "Create Database"
4. Select region closest to you
5. Copy the Redis URL (looks like: `rediss://default:xxxxx@xxxxx.upstash.io:6379`)
6. Add to your `.env` file:
   ```bash
   REDIS_URL=rediss://default:your_password@your_host.upstash.io:6379
   ```
7. Restart your server

**Time to setup**: 2 minutes  
**Cost**: Free (up to 10,000 commands/day)  
**Best for**: Load testing, staging, small production

---

### Option 2: Local Redis (Windows)

#### Using Memurai (Redis for Windows)

1. Download Memurai from [https://www.memurai.com/get-memurai](https://www.memurai.com/get-memurai)
2. Install (free developer edition)
3. Memurai runs automatically as a Windows service
4. Add to your `.env` file:
   ```bash
   REDIS_URL=redis://localhost:6379
   ```
5. Restart your server

**Time to setup**: 5 minutes  
**Cost**: Free (developer edition)  
**Best for**: Local development

#### Using WSL2 + Redis

1. Install WSL2 if not already installed:
   ```powershell
   wsl --install
   ```
2. Inside WSL2:
   ```bash
   sudo apt update
   sudo apt install redis-server
   sudo service redis-server start
   ```
3. Add to your `.env` file:
   ```bash
   REDIS_URL=redis://localhost:6379
   ```
4. Restart your server

**Time to setup**: 10 minutes  
**Cost**: Free  
**Best for**: Local development with Linux tools

---

### Option 3: Docker Redis

If you have Docker installed:

```bash
docker run -d --name mindguard-redis -p 6379:6379 redis:alpine
```

Add to your `.env` file:
```bash
REDIS_URL=redis://localhost:6379
```

**Time to setup**: 1 minute  
**Cost**: Free  
**Best for**: Development with Docker

---

### Option 4: Production Redis

For production deployment, use managed Redis services:

#### Railway (Recommended)
- Go to [https://railway.app](https://railway.app)
- Add Redis service to your project
- Copy connection URL
- Cost: ~$5/month

#### Render
- Go to [https://render.com](https://render.com)
- Create Redis instance
- Copy connection URL
- Cost: Free tier available, $7/month for production

#### AWS ElastiCache
- Enterprise-grade Redis
- High availability, automatic failover
- Cost: Starts at $15/month

#### Redis Cloud
- Official Redis hosting
- Free tier: 30MB
- Cost: Free to $100+/month

---

## Verification

After setting up Redis, verify it's working:

### 1. Test Redis Connection

```bash
# If using local Redis
redis-cli ping
# Should return: PONG
```

### 2. Check Server Logs

Start your backend server and look for:
```
✅ Redis client connected and ready
```

### 3. Run Smoke Test

```bash
cd backend
k6 run tests/load/k6-smoke.js
```

Should show:
- ✅ 0% error rate
- ✅ All endpoints passing
- ✅ No Redis connection warnings

---

## Current Status (Without Redis)

Your application currently runs **WITHOUT Redis** using in-memory fallbacks:

### ✅ What Works:
- Health checks
- Doctor listings
- Public endpoints
- Database queries
- Basic API functionality

### ❌ What Doesn't Work:
- User registration (OTP storage fails)
- Refresh token invalidation (logout not secure)
- Rate limiting (vulnerable to DDoS)
- Doctor login lockout (security risk)
- Multi-instance deployment (Socket.io fails)
- Performance caching (slower responses)

### Load Test Impact:
- **Without Redis**: 67% failure rate at 10 concurrent users
- **With Redis**: Expected <1% failure rate at 500+ concurrent users

---

## Recommended Next Steps

### For Load Testing (Today):
1. **Quick**: Use Upstash free tier (2 minutes setup)
2. **Run**: `k6 run tests/load/k6-smoke.js` (verify 0% errors)
3. **Run**: `k6 run tests/load/k6-load.js` (full load test)
4. **Run**: `k6 run tests/load/k6-stress.js` (stress test)

### For Production (This Week):
1. **Choose**: Railway or Render managed Redis
2. **Configure**: High availability, backups
3. **Monitor**: Set up Redis metrics and alerts
4. **Test**: Run full load test suite with production Redis

---

## Troubleshooting

### "Redis connection failed"
- Check REDIS_URL format: `redis://host:port` or `rediss://` for TLS
- Verify Redis server is running
- Check firewall/network settings
- Test with `redis-cli -u $REDIS_URL ping`

### "ECONNREFUSED"
- Redis server not started
- Wrong port (default is 6379)
- Check if another service is using the port

### "Authentication failed"
- Check password in REDIS_URL
- Format: `redis://username:password@host:port`
- Upstash requires password in URL

### "Timeout"
- Redis server overloaded
- Network latency too high
- Increase `maxRetriesPerRequest` in redisClient.js

---

## Environment Variables

Add to your `.env` file:

```bash
# Local Redis
REDIS_URL=redis://localhost:6379

# Upstash (with password)
REDIS_URL=rediss://default:your_password@your_host.upstash.io:6379

# Railway/Render (they provide the full URL)
REDIS_URL=redis://default:password@host:port

# With username and password
REDIS_URL=redis://username:password@host:port/0
```

---

## Performance Impact

### Response Times (with Redis):
- OTP operations: <10ms
- Rate limit checks: <5ms
- Cache hits: <2ms
- Token validation: <8ms

### Response Times (without Redis):
- OTP operations: ❌ Fails
- Rate limit checks: ❌ Skipped (security risk)
- Cache hits: ❌ Database query every time (100-500ms)
- Token validation: ⚠️ Insecure fallback

---

## Summary

**For Load Testing**: Use Upstash free tier (fastest setup)  
**For Development**: Use Memurai or Docker (local control)  
**For Production**: Use Railway or Render (managed, reliable)

**Next Command**:
```bash
# After setting up Redis, run:
cd backend
k6 run tests/load/k6-smoke.js
```

Expected result: ✅ 100% success rate, 0% errors

---

**Questions?** Check the Redis logs in your server console or review `backend/utils/redisClient.js` for connection details.
