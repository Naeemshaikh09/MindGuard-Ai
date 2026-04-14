#!/bin/bash
# MindGuard Worker - Production Startup Script
# Validates environment and starts the worker process

set -e  # Exit on error

echo "🔧 Starting MindGuard Worker (Production)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Check if worker is enabled
if [ "$WORKER_ENABLED" = "false" ]; then
    echo "⚠️  Worker is disabled (WORKER_ENABLED=false)"
    echo "Exiting..."
    exit 0
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Error: Node.js 18+ required (found: $(node -v))"
    exit 1
fi
echo "✓ Node.js version: $(node -v)"

# Validate critical environment variables
echo ""
echo "Validating environment..."

MISSING_VARS=()

[ -z "$MONGODB_URI" ] && MISSING_VARS+=("MONGODB_URI")
[ -z "$JWT_SECRET" ] && MISSING_VARS+=("JWT_SECRET")
[ -z "$GEMINI_API_KEY" ] && MISSING_VARS+=("GEMINI_API_KEY")

# Fail if critical variables are missing
if [ ${#MISSING_VARS[@]} -gt 0 ]; then
    echo ""
    echo "❌ Missing required environment variables:"
    for var in "${MISSING_VARS[@]}"; do
        echo "   - $var"
    done
    exit 1
fi

echo "✓ All required environment variables present"

# Check database connectivity
echo ""
echo "Testing database connection..."
node -e "
const mongoose = require('mongoose');
mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => { console.log('✓ Database connection successful'); process.exit(0); })
  .catch(err => { console.error('❌ Database connection failed:', err.message); process.exit(1); });
" || exit 1

# Check Redis connectivity (if configured)
if [ -n "$REDIS_URL" ]; then
    echo ""
    echo "Testing Redis connection..."
    node -e "
    const Redis = require('ioredis');
    const redis = new Redis(process.env.REDIS_URL, { connectTimeout: 5000 });
    redis.ping()
      .then(() => { console.log('✓ Redis connection successful'); redis.disconnect(); process.exit(0); })
      .catch(err => { console.error('⚠️  Redis connection failed:', err.message); process.exit(0); });
    "
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✓ Pre-flight checks passed"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Start the worker
echo "Starting worker process on health port ${WORKER_HEALTH_PORT:-5001}..."
exec node worker/index.js
