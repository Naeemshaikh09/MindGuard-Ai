# Integration Tests Guide

## Overview

The Phase 10, 11, and 12 tests are **integration tests** that require a running server. They test real HTTP endpoints with actual database connections.

## Why Tests Are Failing

If you see `AggregateError` in test results, it means the tests cannot connect to the server because:
- The server is not running
- The server is running on a different port
- There's a network/firewall issue

## How to Run Integration Tests

### Option 1: Automated Script (Recommended)

**On Windows (PowerShell):**
```bash
npm run test:integration:win
```

**On Linux/Mac:**
```bash
npm run test:integration
```

This script will:
1. Start the test server automatically
2. Wait for it to be ready
3. Run the tests
4. Stop the server when done

### Option 2: Manual (Two Terminals)

**Terminal 1 - Start the test server:**
```bash
cd mindguard-ai/backend
npm run test:server
```

Wait until you see:
```
🚀 MindGuard API listening on port 5000
📊 Environment: test
```

**Terminal 2 - Run the tests:**
```bash
cd mindguard-ai/backend
npm run test:phase10
```

### Option 3: Run All Integration Tests

To run all integration test phases:

**Terminal 1:**
```bash
npm run test:server
```

**Terminal 2:**
```bash
npm run test:phase10
npm run test:phase11
npm run test:phase12
```

## Test Requirements

### Environment Variables

Make sure your `.env` file has:
```env
NODE_ENV=test
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
RAZORPAY_KEY_ID=your_razorpay_key
RAZORPAY_KEY_SECRET=your_razorpay_secret
```

### Database

- Tests will create and delete test users automatically
- Test users have names like `pay12345678` (timestamp-based)
- Tests clean up after themselves in the `afterAll` hook

## Troubleshooting

### Server Won't Start

**Check if port 5000 is already in use:**
```bash
# Windows
netstat -ano | findstr :5000

# Linux/Mac
lsof -i :5000
```

**Kill the process using port 5000:**
```bash
# Windows
taskkill /PID <PID> /F

# Linux/Mac
kill -9 <PID>
```

### Tests Timeout

If tests timeout, increase the Jest timeout in `package.json`:
```json
"jest": {
  "testTimeout": 60000
}
```

### Database Connection Issues

Make sure MongoDB is running and accessible:
```bash
# Check MongoDB connection
mongosh "your_mongodb_uri"
```

### Rate Limiting Issues

If you run tests multiple times quickly, you might hit rate limits. Wait a few minutes or restart the server.

## Test Coverage

### Phase 10: Payment, Billing & Notifications
- Payment order creation
- Payment verification
- Coupon validation and application
- Subscription management
- Notification system
- Booking API

### Phase 11: Compliance
- GDPR data export
- Data deletion
- Consent management
- Audit logging

### Phase 12: Production Readiness
- Health checks
- Error handling
- Security headers
- Rate limiting
- Monitoring endpoints

## CI/CD Integration

For automated testing in CI/CD pipelines, use the automated script:

```yaml
# GitHub Actions example
- name: Run Integration Tests
  run: |
    cd backend
    npm run test:integration
```

## Best Practices

1. **Always run tests against a test database** - Never use production data
2. **Clean up test data** - Tests should clean up after themselves
3. **Use unique identifiers** - Test users use timestamps to avoid conflicts
4. **Check server logs** - If tests fail, check the server terminal for errors
5. **Run tests in isolation** - Don't run multiple test suites simultaneously

## Need Help?

If tests are still failing:
1. Check server logs in Terminal 1
2. Verify all environment variables are set
3. Ensure MongoDB is running and accessible
4. Check that all required services (Redis, etc.) are running
5. Review the test output for specific error messages
