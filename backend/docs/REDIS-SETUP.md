# Redis Setup Guide

## Overview

Redis is a critical component of MindGuard AI's infrastructure, providing:

1. **OTP Storage** - Phone verification codes with automatic expiry
2. **Refresh Token Management** - Secure token invalidation on logout
3. **Doctor Login Lockout** - Brute force protection
4. **Rate Limiting** - Multi-instance DDoS protection
5. **Socket.io Adapter** - Real-time messaging across multiple servers
6. **Caching** - Chat history, subscriptions, notifications, doctor listings

## Requirements

### Development
- **Optional** - The app will run without Redis using in-memory fallbacks
- **Recommended** - Install Redis locally for testing production behavior

### Production
- **REQUIRED** - Redis is mandatory for production deployment
- **Why**: Without Redis, the app cannot scale horizontally or maintain security guarantees

## Local Development Setup

### Option 1: Docker (Recommended)

```bash
# Start Redis in Docker
docker run -d --name mindguard-redis -p 6379:6379 redis:7-alpine

# Verify it's running
docker ps | grep redis

# Test connection
docker exec -it mindguard-redis redis-cli ping
# Should return: PONG
```

### Option 2: Native Installation

**Windows:**
```powershell
# Using Chocolatey
choco install redis-64

# Or download from: https://github.com/microsoftarchive/redis/releases
```

**macOS:**
```bash
# Using Homebrew
brew install redis

# Start Redis
brew services start redis
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install redis-server

# Start Redis
sudo systemctl start redis-server
sudo systemctl enable redis-server
```

### Verify Installation

```bash
# Test connection
redis-cli ping
# Should return: PONG

# Check version
redis-cli --version
```

## Configuration

### Environment Variables

Add to your `.env` file:

```env
# Local development
REDIS_URL=redis://localhost:6379

# Production (example providers)
# Railway: redis://default:password@redis.railway.internal:6379
# Render: redis://red-xxxxx:6379
# Upstash: redis://default:password@region.upstash.io:6379
```

### Connection Options

The Redis client is configured with:
- **Max retries**: 3 attempts per request
- **Retry strategy**: Exponential backoff (50ms → 2000ms)
- **Reconnect on error**: Automatic reconnection on READONLY errors
- **Graceful degradation**: App continues without Redis in development

## Production Deployment

### Recommended Providers

1. **Railway** (Easiest)
   - Built-in Redis plugin
   - Automatic connection string
   - $5/month for 256MB

2. **Render**
   - Managed Redis service
   - Free tier available (25MB)
   - Easy integration

3. **Upstash** (Serverless)
   - Pay-per-request pricing
   - Global edge caching
   - Free tier: 10K requests/day

4. **AWS ElastiCache**
   - Enterprise-grade
   - Multi-AZ replication
   - Expensive but scalable

### Railway Setup (Recommended)

```bash
# 1. Install Railway CLI
npm install -g @railway/cli

# 2. Login
railway login

# 3. Link your project
railway link

# 4. Add Redis plugin
railway add redis

# 5. Get connection string
railway variables
# Copy REDIS_URL value

# 6. Add to your Railway environment variables
railway variables set REDIS_URL=<your_redis_url>
```

### Render Setup

1. Go to Render Dashboard
2. Click "New +" → "Redis"
3. Choose plan (Free or Paid)
4. Copy the "Internal Redis URL"
5. Add to your environment variables

### Security Considerations

**Production Checklist:**
- ✅ Use TLS/SSL connection (`rediss://` instead of `redis://`)
- ✅ Enable password authentication
- ✅ Restrict network access (VPC/private network)
- ✅ Enable persistence (AOF or RDB)
- ✅ Set maxmemory policy (`allkeys-lru` recommended)
- ✅ Monitor memory usage and eviction rate
- ✅ Set up alerts for connection failures

## Testing Redis Integration

### Run Unit Tests

```bash
# Make sure Redis is running
redis-cli ping

# Run Redis unit tests
npm test tests/unit/redisClient.test.js
```

### Manual Testing

```bash
# Start the server
npm run dev

# Check logs for Redis connection
# Should see: ✅ Redis client connected and ready

# Test OTP storage (in Node REPL or test script)
node
> const { storeOTP, getOTP } = require('./utils/redisClient');
> await storeOTP('+919876543210', '123456', 600);
> await getOTP('+919876543210');
// Should return: '123456'
```

### Verify in Redis CLI

```bash
# Connect to Redis
redis-cli

# Check stored keys
KEYS *

# Check OTP
GET otp:+919876543210

# Check TTL (time to live)
TTL otp:+919876543210

# Check refresh token
GET rt:user123

# Check login attempts
GET login:attempts:doctor123

# Check lockout
GET login:lockout:doctor123

# Exit
exit
```

## Monitoring & Debugging

### Check Redis Status

```bash
# Connection info
redis-cli INFO server

# Memory usage
redis-cli INFO memory

# Key statistics
redis-cli INFO keyspace

# Monitor commands in real-time
redis-cli MONITOR
```

### Common Issues

**Issue: Connection refused**
```
Error: connect ECONNREFUSED 127.0.0.1:6379
```
**Solution**: Redis is not running. Start Redis service.

**Issue: Authentication failed**
```
Error: NOAUTH Authentication required
```
**Solution**: Add password to REDIS_URL: `redis://:password@localhost:6379`

**Issue: Memory limit reached**
```
Error: OOM command not allowed when used memory > 'maxmemory'
```
**Solution**: Increase maxmemory or enable eviction policy.

**Issue: Slow responses**
```
Warning: Redis command took 500ms
```
**Solution**: Check network latency, enable pipelining, or upgrade Redis instance.

## Performance Optimization

### Recommended Settings

```bash
# In redis.conf or via CONFIG SET

# Max memory (adjust based on your instance)
maxmemory 256mb

# Eviction policy (remove least recently used keys)
maxmemory-policy allkeys-lru

# Persistence (balance between durability and performance)
save 900 1      # Save after 900s if 1 key changed
save 300 10     # Save after 300s if 10 keys changed
save 60 10000   # Save after 60s if 10000 keys changed

# AOF (Append Only File) for better durability
appendonly yes
appendfsync everysec
```

### Key Naming Conventions

We use prefixed keys for organization:
- `otp:{phone}` - OTP codes
- `rt:{userId}` - Refresh token hashes
- `login:attempts:{doctorId}` - Login attempt counters
- `login:lockout:{doctorId}` - Lockout flags
- `chat:history:{userId}:{sessionId}` - Chat history cache
- `sub:{userId}` - Subscription check cache
- `doctors:list` - Doctor listing cache

### TTL Strategy

| Key Type | TTL | Reason |
|----------|-----|--------|
| OTP | 10 minutes | Security (short-lived codes) |
| Refresh Token | 7 days | Match JWT refresh token expiry |
| Login Attempts | 30 minutes | Reset after lockout period |
| Lockout | 30 minutes | Temporary brute force protection |
| Chat History | 1 hour | Reduce DB queries |
| Subscription Cache | 5 minutes | Balance freshness and performance |
| Doctor Listing | 15 minutes | Infrequent updates |

## Scaling Considerations

### Single Instance (MVP)
- 256MB Redis instance
- Handles ~1000 concurrent users
- Cost: $5-10/month

### Multi-Instance (Growth)
- 1GB Redis instance with replication
- Handles ~10,000 concurrent users
- Enable Redis Cluster for horizontal scaling
- Cost: $50-100/month

### Enterprise (Scale)
- Redis Cluster with 3+ nodes
- Read replicas for caching
- Separate Redis instances for different use cases:
  - Instance 1: OTP + Auth (high security)
  - Instance 2: Caching (high throughput)
  - Instance 3: BullMQ queues (background jobs)
- Cost: $500+/month

## Migration Path

### Phase 1: Development (Current)
- Optional Redis
- In-memory fallbacks
- Local Redis for testing

### Phase 2: Production MVP
- Single Redis instance
- All features using Redis
- Basic monitoring

### Phase 3: Scale
- Redis replication (master-replica)
- Socket.io Redis adapter
- BullMQ queues

### Phase 4: Enterprise
- Redis Cluster
- Separate instances by use case
- Advanced monitoring (Prometheus + Grafana)

## Backup & Recovery

### Backup Strategy

```bash
# Manual backup
redis-cli BGSAVE

# Backup file location
# Linux: /var/lib/redis/dump.rdb
# macOS: /usr/local/var/db/redis/dump.rdb
# Windows: C:\Program Files\Redis\dump.rdb

# Copy backup
cp /var/lib/redis/dump.rdb /backup/redis-$(date +%Y%m%d).rdb
```

### Restore from Backup

```bash
# Stop Redis
sudo systemctl stop redis-server

# Replace dump.rdb
sudo cp /backup/redis-20260415.rdb /var/lib/redis/dump.rdb

# Start Redis
sudo systemctl start redis-server
```

### Automated Backups (Production)

Most managed Redis providers (Railway, Render, AWS) handle backups automatically:
- Daily snapshots
- Point-in-time recovery
- Cross-region replication

## Next Steps

1. ✅ **Task 1 Complete**: Redis client created
2. ⏭️ **Task 2**: Reduce JWT access token to 15 minutes
3. ⏭️ **Task 3**: Move OTP storage to Redis (use `storeOTP`, `getOTP`, `deleteOTP`)
4. ⏭️ **Task 4**: Store refresh token hashes in Redis (use `storeRefreshToken`, `verifyRefreshToken`, `deleteRefreshToken`)
5. ⏭️ **Task 5**: Gate devOTP behind `NODE_ENV !== 'production'`

## Resources

- [Redis Documentation](https://redis.io/docs/)
- [ioredis GitHub](https://github.com/redis/ioredis)
- [Redis Best Practices](https://redis.io/docs/manual/patterns/)
- [Redis Security](https://redis.io/docs/manual/security/)
