# Redis Setup Instructions - Upstash

## Quick Setup (2 Minutes)

### Step 1: Get Redis URL from Upstash
1. Go to: https://console.upstash.com
2. Login to your account
3. Click on your `mindguard-redis` database
4. Look for "Redis Connect" or "Connect" tab
5. Find the **Redis URL** (NOT REST API URL)
6. It should look like: `rediss://default:PASSWORD@host.upstash.io:6379`

### Step 2: Update .env File
Replace the Redis section in your `.env` file with:

```bash
# Redis Configuration - Production Ready
REDIS_URL=rediss://default:YOUR_ACTUAL_PASSWORD@right-anchovy-99971.upstash.io:6379
```

### Step 3: Verify Connection
1. Restart server: `npm start`
2. Look for: `✅ Redis client connected and ready`
3. Run smoke test: `k6 run tests/load/k6-smoke.js`
4. Expected: 0% error rate

## Alternative: Quick Local Redis (Windows)
If Upstash is taking time, install local Redis:

```powershell
# Install Memurai (Redis for Windows)
choco install memurai

# Add to .env
REDIS_URL=redis://localhost:6379
```

## Expected Impact
- **Before**: 96% error rate at 500 users
- **After**: <5% error rate at 500 users
- **Improvement**: 90% error reduction