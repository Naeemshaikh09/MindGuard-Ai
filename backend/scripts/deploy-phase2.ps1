# Phase 2 Deployment Script (PowerShell)
# Deploys multi-instance architecture with monitoring

$ErrorActionPreference = "Stop"

Write-Host "🚀 Starting Phase 2 Deployment..." -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan

# Step 1: Pre-deployment checks
Write-Host "`nStep 1: Pre-deployment checks" -ForegroundColor Yellow
Write-Host "Checking environment variables..."

$requiredVars = @("MONGODB_URI", "REDIS_URL", "JWT_SECRET", "FRONTEND_URL")
foreach ($var in $requiredVars) {
    if (-not (Test-Path "env:$var")) {
        Write-Host "❌ Missing required environment variable: $var" -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ $var is set" -ForegroundColor Green
}

# Step 2: Run tests
Write-Host "`nStep 2: Running tests" -ForegroundColor Yellow
npm test
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Tests failed. Aborting deployment." -ForegroundColor Red
    exit 1
}
Write-Host "✅ All tests passed" -ForegroundColor Green

# Step 3: Build Docker image
Write-Host "`nStep 3: Building Docker image" -ForegroundColor Yellow
docker build -t mindguard-api:latest .
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Docker build failed" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Docker image built" -ForegroundColor Green

# Step 4: Deploy to Railway
Write-Host "`nStep 4: Deploying to Railway" -ForegroundColor Yellow
if (Get-Command railway -ErrorAction SilentlyContinue) {
    railway up --replicas 3
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Railway deployment failed" -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ Deployed to Railway with 3 replicas" -ForegroundColor Green
} else {
    Write-Host "⚠️  Railway CLI not found. Please deploy manually:" -ForegroundColor Yellow
    Write-Host "   1. Go to https://railway.app"
    Write-Host "   2. Connect your GitHub repository"
    Write-Host "   3. Set replicas to 3 in deployment settings"
}

# Step 5: Wait for deployment
Write-Host "`nStep 5: Waiting for deployment to stabilize" -ForegroundColor Yellow
Start-Sleep -Seconds 30

# Step 6: Health check
Write-Host "`nStep 6: Running health checks" -ForegroundColor Yellow
if ($env:PRODUCTION_URL) {
    try {
        $response = Invoke-WebRequest -Uri "$env:PRODUCTION_URL/api/health" -UseBasicParsing
        if ($response.StatusCode -eq 200) {
            Write-Host "✅ Health check passed" -ForegroundColor Green
        } else {
            Write-Host "❌ Health check failed (HTTP $($response.StatusCode))" -ForegroundColor Red
            exit 1
        }
    } catch {
        Write-Host "❌ Health check failed: $_" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "⚠️  PRODUCTION_URL not set. Skipping health check." -ForegroundColor Yellow
}

# Step 7: Run smoke test
Write-Host "`nStep 7: Running smoke test" -ForegroundColor Yellow
if ((Get-Command k6 -ErrorAction SilentlyContinue) -and $env:PRODUCTION_URL) {
    $env:K6_BASE_URL = $env:PRODUCTION_URL
    k6 run tests/load/k6-smoke.js
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Smoke test failed" -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ Smoke test passed" -ForegroundColor Green
} else {
    Write-Host "⚠️  k6 not found or PRODUCTION_URL not set. Skipping smoke test." -ForegroundColor Yellow
}

# Step 8: Summary
Write-Host "`n==================================" -ForegroundColor Green
Write-Host "✅ Phase 2 Deployment Complete!" -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:"
Write-Host "1. Monitor application: $env:PRODUCTION_URL/api/metrics"
Write-Host "2. Check logs: railway logs"
Write-Host "3. Run full load test: k6 run tests/load/k6-load.js"
Write-Host "4. Set up monitoring alerts"
Write-Host ""
Write-Host "Infrastructure:"
Write-Host "- Instances: 3 (auto-scaling 2-10)"
Write-Host "- Database: MongoDB Atlas (check replica set)"
Write-Host "- Cache: Redis (Upstash)"
Write-Host "- CDN: Cloudflare (configure manually)"
Write-Host ""
