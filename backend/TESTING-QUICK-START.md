# Testing Quick Start Guide

## The Problem

You're seeing `AggregateError` when running `npm test` because the integration tests require a **running server**.

## The Solution

### Quick Fix (Windows)

Open **PowerShell** in the `backend` directory and run:

```powershell
npm run test:integration:win
```

This will automatically:
1. ✅ Start the test server
2. ✅ Run all Phase 10 tests
3. ✅ Stop the server when done

### Alternative: Manual Method

If the automated script doesn't work, use two terminals:

**Terminal 1:**
```bash
npm run test:server
```

**Terminal 2:**
```bash
npm run test:phase10
```

## All Available Test Commands

| Command | Description |
|---------|-------------|
| `npm run test:integration:win` | Automated integration tests (PowerShell) |
| `npm run test:integration:cmd` | Automated integration tests (CMD) |
| `npm run test:integration` | Automated integration tests (Bash/Linux/Mac) |
| `npm run test:server` | Start test server manually |
| `npm run test:phase10` | Payment & Notification tests |
| `npm run test:phase11` | Compliance tests |
| `npm run test:phase12` | Production readiness tests |
| `npm test` | Run all tests (requires server running) |

## Why This Happens

The tests in `phase10`, `phase11`, and `phase12` are **integration tests** that:
- Make real HTTP requests to `http://localhost:5000`
- Test actual API endpoints
- Require a running server with database connection

They are NOT unit tests that can run in isolation.

## Troubleshooting

### Port 5000 Already in Use

```bash
# Find what's using port 5000
netstat -ano | findstr :5000

# Kill the process (replace <PID> with actual process ID)
taskkill /PID <PID> /F
```

### Server Won't Start

Check your `.env` file has:
```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000
```

### Tests Still Failing

1. Make sure MongoDB is running
2. Check server logs for errors
3. Verify all environment variables are set
4. See `tests/INTEGRATION-TESTS-README.md` for detailed troubleshooting

## Need More Help?

Read the comprehensive guide:
```bash
cat tests/INTEGRATION-TESTS-README.md
```
