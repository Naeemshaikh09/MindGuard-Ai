#!/bin/bash

# Phase 2 Deployment Script
# Deploys multi-instance architecture with monitoring

set -e  # Exit on error

echo "🚀 Starting Phase 2 Deployment..."
echo "=================================="

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Step 1: Pre-deployment checks
echo -e "\n${YELLOW}Step 1: Pre-deployment checks${NC}"
echo "Checking environment variables..."

required_vars=("MONGODB_URI" "REDIS_URL" "JWT_SECRET" "FRONTEND_URL")
for var in "${required_vars[@]}"; do
  if [ -z "${!var}" ]; then
    echo -e "${RED}❌ Missing required environment variable: $var${NC}"
    exit 1
  fi
  echo -e "${GREEN}✅ $var is set${NC}"
done

# Step 2: Run tests
echo -e "\n${YELLOW}Step 2: Running tests${NC}"
npm test || {
  echo -e "${RED}❌ Tests failed. Aborting deployment.${NC}"
  exit 1
}
echo -e "${GREEN}✅ All tests passed${NC}"

# Step 3: Build Docker image
echo -e "\n${YELLOW}Step 3: Building Docker image${NC}"
docker build -t mindguard-api:latest . || {
  echo -e "${RED}❌ Docker build failed${NC}"
  exit 1
}
echo -e "${GREEN}✅ Docker image built${NC}"

# Step 4: Deploy to Railway
echo -e "\n${YELLOW}Step 4: Deploying to Railway${NC}"
if command -v railway &> /dev/null; then
  railway up --replicas 3 || {
    echo -e "${RED}❌ Railway deployment failed${NC}"
    exit 1
  }
  echo -e "${GREEN}✅ Deployed to Railway with 3 replicas${NC}"
else
  echo -e "${YELLOW}⚠️  Railway CLI not found. Please deploy manually:${NC}"
  echo "   1. Go to https://railway.app"
  echo "   2. Connect your GitHub repository"
  echo "   3. Set replicas to 3 in deployment settings"
fi

# Step 5: Wait for deployment
echo -e "\n${YELLOW}Step 5: Waiting for deployment to stabilize${NC}"
sleep 30

# Step 6: Health check
echo -e "\n${YELLOW}Step 6: Running health checks${NC}"
if [ -n "$PRODUCTION_URL" ]; then
  response=$(curl -s -o /dev/null -w "%{http_code}" "$PRODUCTION_URL/api/health")
  if [ "$response" = "200" ]; then
    echo -e "${GREEN}✅ Health check passed${NC}"
  else
    echo -e "${RED}❌ Health check failed (HTTP $response)${NC}"
    exit 1
  fi
else
  echo -e "${YELLOW}⚠️  PRODUCTION_URL not set. Skipping health check.${NC}"
fi

# Step 7: Run smoke test
echo -e "\n${YELLOW}Step 7: Running smoke test${NC}"
if command -v k6 &> /dev/null && [ -n "$PRODUCTION_URL" ]; then
  K6_BASE_URL="$PRODUCTION_URL" k6 run tests/load/k6-smoke.js || {
    echo -e "${RED}❌ Smoke test failed${NC}"
    exit 1
  }
  echo -e "${GREEN}✅ Smoke test passed${NC}"
else
  echo -e "${YELLOW}⚠️  k6 not found or PRODUCTION_URL not set. Skipping smoke test.${NC}"
fi

# Step 8: Summary
echo -e "\n${GREEN}=================================="
echo "✅ Phase 2 Deployment Complete!"
echo "==================================${NC}"
echo ""
echo "Next steps:"
echo "1. Monitor application: $PRODUCTION_URL/api/metrics"
echo "2. Check logs: railway logs"
echo "3. Run full load test: k6 run tests/load/k6-load.js"
echo "4. Set up monitoring alerts"
echo ""
echo "Infrastructure:"
echo "- Instances: 3 (auto-scaling 2-10)"
echo "- Database: MongoDB Atlas (check replica set)"
echo "- Cache: Redis (Upstash)"
echo "- CDN: Cloudflare (configure manually)"
echo ""
