#!/bin/bash
# MindGuard Backend - Production Startup Script
# Validates environment and starts the API server with proper error handling

set -e  # Exit on error

echo "🚀 Starting MindGuard Backend (Production)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Error: Node.js 18+ required (found: $(node -v))"
    exit 1
fi
echo "✓ Node.js version: $(node -v)"

# Check if .env exists (for local production testing)
if [ -f .env ]; then
    echo "✓ .env file found"
else
    echo "⚠️  No .env file found (expecting environment variables from platform)"
fi

# Validate critical environment variables
echo ""
echo "Validating environment..."

MISSING_VARS=()

# Check required variables
[ -z "$MONGODB_URI" ] && MISSING_VARS+=("MONGODB_URI")
[ -z "$JWT_SECRET" ] && MISSING_VARS+=("JWT_SECRET")
[ -z "$JWT_REFRESH_SECRET" ] && MISSING_VARS+=("JWT_REFRESH_SECRET")
[ -z "$GEMINI_API_KEY" ] && MISSING_VARS+=("GEMINI_API_KEY")

# Check production-specific variables
if [ "$NODE_ENV" = "production" ]; then
    [ -z "$FRONTEND_URL" ] && MISSING_VARS+=("FRONTEND_URL")
    [ -z "$RAZORPAY_KEY_ID" ] && MISSING_VARS+=("RAZORPAY_KEY_ID")
    [ -z "$RAZORPAY_KEY_SECRET" ] && MISSING_VARS+=("RAZORPAY_KEY_SECRET")
    [ -z "$ENCRYPTION_KEY" ] && MISSING_VARS+=("ENCRYPTION_KEY")
    
    # Warn about Redis
    if [ -z "$REDIS_URL" ]; then
        echo "⚠️  WARNING: REDIS_URL not set - multi-instance deployment will NOT work"
    fi
fi

# Fail if critical variables are missing
if [ ${#MISSING_VARS[@]} -gt 0 ]; then
    echo ""
    echo "❌ Missing required environment variables:"
    for var in "${MISSING_VARS[@]}"; do
        echo "   - $var"
    done
    echo ""
    echo "Set these variables in your deployment platform or .env file"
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
      .catch(err => { console.error('❌ Redis connection failed:', err.message); process.exit(1); });
    " || exit 1
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✓ Pre-flight checks passed"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Start the server
echo "Starting API server on port ${PORT:-5000}..."
exec node server.js
