#!/bin/bash

# MindGuard AI - Railway Deployment Script
# This script deploys both API and Worker to Railway

set -e

echo "🚀 MindGuard AI - Production Deployment to Railway"
echo "=================================================="

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI not found. Install it first:"
    echo "   npm install -g @railway/cli"
    exit 1
fi

# Check if user is logged in
if ! railway whoami &> /dev/null; then
    echo "🔐 Please login to Railway first:"
    railway login
fi

echo ""
echo "📋 Pre-deployment Checklist:"
echo "  ✓ MongoDB Atlas cluster ready (M10+, Mumbai region)"
echo "  ✓ Redis instance ready (Upstash/Redis Cloud)"
echo "  ✓ All API keys obtained (Gemini, Razorpay, Cloudinary, etc.)"
echo "  ✓ Domain DNS configured"
echo ""

read -p "Continue with deployment? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Deployment cancelled."
    exit 1
fi

# Deploy API Server
echo ""
echo "🔧 Deploying API Server..."
cd backend

# Create new Railway project for API
railway new mindguard-api --name "MindGuard API"

# Set environment variables (you'll need to set these manually in Railway dashboard)
echo "⚠️  IMPORTANT: Set these environment variables in Railway dashboard:"
echo ""
cat .env.production.template | grep -E "^[A-Z_]+" | sed 's/=.*/=YOUR_VALUE/'
echo ""

# Deploy API
railway up

# Get the API URL
API_URL=$(railway domain)
echo "✅ API deployed to: $API_URL"

# Deploy Worker
echo ""
echo "🔧 Deploying Worker Process..."

# Create new Railway project for Worker
railway new mindguard-worker --name "MindGuard Worker"

# Set start command for worker
railway variables set START_COMMAND="node worker/index.js"
railway variables set WORKER_ENABLED="true"
railway variables set WORKER_HEALTH_PORT="5001"

echo "⚠️  Set the same environment variables for Worker in Railway dashboard"
echo "   (except WORKER_ENABLED=true and WORKER_HEALTH_PORT=5001)"

# Deploy Worker
railway up

echo ""
echo "🎉 Deployment Complete!"
echo "======================"
echo ""
echo "Next Steps:"
echo "1. Set environment variables in Railway dashboard for both services"
echo "2. Configure custom domains:"
echo "   - API: api.mindguard.care → $API_URL"
echo "   - Worker: (internal only, no custom domain needed)"
echo "3. Deploy frontend to Vercel with API_URL=$API_URL/api"
echo "4. Run post-deployment validation"
echo ""
echo "🔗 Railway Dashboard: https://railway.app/dashboard"
echo ""

cd ..