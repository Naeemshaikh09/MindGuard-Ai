#!/bin/bash

# MindGuard AI - Production Validation Script
# Runs comprehensive checks after deployment

set -e

# Configuration
API_URL="${1:-https://api.mindguard.care}"
FRONTEND_URL="${2:-https://app.mindguard.care}"

echo "🔍 MindGuard AI - Production Validation"
echo "======================================="
echo "API URL: $API_URL"
echo "Frontend URL: $FRONTEND_URL"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

# Helper function to run tests
run_test() {
    local test_name="$1"
    local test_command="$2"
    
    echo -n "Testing $test_name... "
    
    if eval "$test_command" &>/dev/null; then
        echo -e "${GREEN}✓ PASS${NC}"
        ((TESTS_PASSED++))
    else
        echo -e "${RED}✗ FAIL${NC}"
        ((TESTS_FAILED++))
    fi
}

# 1. Basic Connectivity Tests
echo "🌐 Basic Connectivity Tests"
echo "----------------------------"

run_test "API Health Endpoint" "curl -f -s $API_URL/api/health"
run_test "Frontend Loading" "curl -f -s $FRONTEND_URL"
run_test "API HTTPS Redirect" "curl -s -o /dev/null -w '%{http_code}' http://api.mindguard.care | grep -q '301'"

# 2. API Functionality Tests
echo ""
echo "🔧 API Functionality Tests"
echo "---------------------------"

run_test "Doctor Listing API" "curl -f -s $API_URL/api/doctors | jq -e '.success == true'"
run_test "Health Check Returns DB Status" "curl -s $API_URL/api/health | jq -e '.db == \"connected\"'"
run_test "Auth Endpoints Exist" "curl -s -o /dev/null -w '%{http_code}' $API_URL/api/auth/login | grep -q '400\\|401'"

# 3. Security Tests
echo ""
echo "🔒 Security Tests"
echo "-----------------"

run_test "HTTPS Enforced" "curl -s -I $API_URL | grep -q 'Strict-Transport-Security'"
run_test "Security Headers Present" "curl -s -I $API_URL | grep -q 'X-Content-Type-Options'"
run_test "CORS Headers Present" "curl -s -I $API_URL | grep -q 'Access-Control-Allow-Origin'"

# 4. Performance Tests
echo ""
echo "⚡ Performance Tests"
echo "--------------------"

# Test response times
api_response_time=$(curl -o /dev/null -s -w '%{time_total}' $API_URL/api/health)
frontend_response_time=$(curl -o /dev/null -s -w '%{time_total}' $FRONTEND_URL)

if (( $(echo "$api_response_time < 2.0" | bc -l) )); then
    echo -e "API Response Time: ${GREEN}✓ ${api_response_time}s (< 2s)${NC}"
    ((TESTS_PASSED++))
else
    echo -e "API Response Time: ${RED}✗ ${api_response_time}s (> 2s)${NC}"
    ((TESTS_FAILED++))
fi

if (( $(echo "$frontend_response_time < 3.0" | bc -l) )); then
    echo -e "Frontend Response Time: ${GREEN}✓ ${frontend_response_time}s (< 3s)${NC}"
    ((TESTS_PASSED++))
else
    echo -e "Frontend Response Time: ${RED}✗ ${frontend_response_time}s (> 3s)${NC}"
    ((TESTS_FAILED++))
fi

# 5. Load Test (if k6 is available)
echo ""
echo "📊 Load Test"
echo "------------"

if command -v k6 &> /dev/null; then
    echo "Running k6 smoke test..."
    cd backend
    if k6 run tests/load/k6-smoke.js --env BASE_URL=$API_URL --quiet; then
        echo -e "${GREEN}✓ Load test passed${NC}"
        ((TESTS_PASSED++))
    else
        echo -e "${RED}✗ Load test failed${NC}"
        ((TESTS_FAILED++))
    fi
    cd ..
else
    echo -e "${YELLOW}⚠ k6 not installed, skipping load test${NC}"
fi

# 6. Database Tests (if backend tests are available)
echo ""
echo "🗄️  Database Tests"
echo "------------------"

if [ -d "backend/tests" ]; then
    echo "Running production readiness tests..."
    cd backend
    if npm run test:phase12 --silent; then
        echo -e "${GREEN}✓ Production readiness tests passed${NC}"
        ((TESTS_PASSED++))
    else
        echo -e "${RED}✗ Production readiness tests failed${NC}"
        ((TESTS_FAILED++))
    fi
    cd ..
else
    echo -e "${YELLOW}⚠ Backend tests not found, skipping${NC}"
fi

# Summary
echo ""
echo "📋 Validation Summary"
echo "====================="
echo -e "Tests Passed: ${GREEN}$TESTS_PASSED${NC}"
echo -e "Tests Failed: ${RED}$TESTS_FAILED${NC}"

if [ $TESTS_FAILED -eq 0 ]; then
    echo ""
    echo -e "${GREEN}🎉 All tests passed! MindGuard AI is ready for production.${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Set up monitoring alerts"
    echo "2. Configure backup schedules"
    echo "3. Brief the team on support procedures"
    echo "4. Announce the launch!"
    exit 0
else
    echo ""
    echo -e "${RED}❌ Some tests failed. Please fix issues before going live.${NC}"
    echo ""
    echo "Common fixes:"
    echo "- Check environment variables are set correctly"
    echo "- Verify database connection"
    echo "- Ensure all services are running"
    echo "- Check DNS configuration"
    exit 1
fi