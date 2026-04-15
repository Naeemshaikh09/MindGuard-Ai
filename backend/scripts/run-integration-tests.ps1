# Integration Test Runner for Windows PowerShell
# Starts the test server, runs tests, then stops the server
# Usage: .\run-integration-tests.ps1 [phase1|phase2|phase4|phase5|phase6|phase7|phase8|phase9|phase10|phase11|phase12|all]

param(
    [string]$Phase = "phase10"
)

Write-Host "🚀 Starting test server..." -ForegroundColor Cyan

# Start server in background
$env:NODE_ENV = "test"
$serverProcess = Start-Process -FilePath "node" -ArgumentList "server.js" -PassThru -NoNewWindow

# Wait for server to be ready
Write-Host "⏳ Waiting for server to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Check if server is running
if ($serverProcess.HasExited) {
    Write-Host "❌ Server failed to start" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Server started (PID: $($serverProcess.Id))" -ForegroundColor Green
Write-Host "🧪 Running tests for $Phase..." -ForegroundColor Cyan

# Run the tests based on phase
$env:NODE_ENV = "test"
$testExitCode = 0

switch ($Phase) {
    "phase1" {
        npm run test:phase1
        $testExitCode = $LASTEXITCODE
    }
    "phase2" {
        npm run test:phase2
        $testExitCode = $LASTEXITCODE
    }
    "phase4" {
        npm run test:phase4
        $testExitCode = $LASTEXITCODE
    }
    "phase5" {
        npm run test:phase5
        $testExitCode = $LASTEXITCODE
    }
    "phase6" {
        npm run test:phase6
        $testExitCode = $LASTEXITCODE
    }
    "phase7" {
        npm run test:phase7
        $testExitCode = $LASTEXITCODE
    }
    "phase8" {
        npm run test:phase8
        $testExitCode = $LASTEXITCODE
    }
    "phase9" {
        npm run test:phase9
        $testExitCode = $LASTEXITCODE
    }
    "phase10" {
        npm run test:phase10
        $testExitCode = $LASTEXITCODE
    }
    "phase11" {
        npm run test:phase11
        $testExitCode = $LASTEXITCODE
    }
    "phase12" {
        npm run test:phase12
        $testExitCode = $LASTEXITCODE
    }
    "all" {
        $allPassed = $true
        
        Write-Host "Running Phase 1 (Requirements)..." -ForegroundColor Cyan
        npm run test:phase1
        if ($LASTEXITCODE -ne 0) { $allPassed = $false }
        
        Write-Host "`nRunning Phase 2 (Functional)..." -ForegroundColor Cyan
        npm run test:phase2
        if ($LASTEXITCODE -ne 0) { $allPassed = $false }
        
        Write-Host "`nRunning Phase 4 (API)..." -ForegroundColor Cyan
        npm run test:phase4
        if ($LASTEXITCODE -ne 0) { $allPassed = $false }
        
        Write-Host "`nRunning Phase 5 (Database)..." -ForegroundColor Cyan
        npm run test:phase5
        if ($LASTEXITCODE -ne 0) { $allPassed = $false }
        
        Write-Host "`nRunning Phase 6 (Security)..." -ForegroundColor Cyan
        npm run test:phase6
        if ($LASTEXITCODE -ne 0) { $allPassed = $false }
        
        Write-Host "`nRunning Phase 7 (Booking Integration)..." -ForegroundColor Cyan
        npm run test:phase7
        if ($LASTEXITCODE -ne 0) { $allPassed = $false }
        
        Write-Host "`nRunning Phase 8 (Consent Integration)..." -ForegroundColor Cyan
        npm run test:phase8
        if ($LASTEXITCODE -ne 0) { $allPassed = $false }
        
        Write-Host "`nRunning Phase 9 (Smoke)..." -ForegroundColor Cyan
        npm run test:phase9
        if ($LASTEXITCODE -ne 0) { $allPassed = $false }
        
        Write-Host "`nRunning Phase 10 (Payment & Notification)..." -ForegroundColor Cyan
        npm run test:phase10
        if ($LASTEXITCODE -ne 0) { $allPassed = $false }
        
        Write-Host "`nRunning Phase 11 (Compliance)..." -ForegroundColor Cyan
        npm run test:phase11
        if ($LASTEXITCODE -ne 0) { $allPassed = $false }
        
        Write-Host "`nRunning Phase 12 (Production Readiness)..." -ForegroundColor Cyan
        npm run test:phase12
        if ($LASTEXITCODE -ne 0) { $allPassed = $false }
        
        if (-not $allPassed) {
            $testExitCode = 1
        }
    }
    default {
        Write-Host "❌ Invalid phase: $Phase" -ForegroundColor Red
        Write-Host "Valid options: phase1, phase2, phase4, phase5, phase6, phase7, phase8, phase9, phase10, phase11, phase12, all" -ForegroundColor Yellow
        Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue
        exit 1
    }
}

# Stop the server
Write-Host "`n🛑 Stopping test server..." -ForegroundColor Yellow
Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue

# Wait a moment for cleanup
Start-Sleep -Seconds 2

if ($testExitCode -eq 0) {
    Write-Host "✅ All tests passed!" -ForegroundColor Green
} else {
    Write-Host "❌ Tests failed with exit code $testExitCode" -ForegroundColor Red
}

exit $testExitCode
