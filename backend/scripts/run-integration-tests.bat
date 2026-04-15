@echo off
REM Integration Test Runner for Windows CMD
REM Starts the test server, runs tests, then stops the server

echo 🚀 Starting test server...

REM Start server in background
set NODE_ENV=test
start /B node server.js
timeout /t 5 /nobreak >nul

echo ✅ Server started
echo 🧪 Running tests...

REM Run the tests
call npm run test:phase10

REM Capture test exit code
set TEST_EXIT_CODE=%ERRORLEVEL%

REM Stop the server
echo 🛑 Stopping test server...
taskkill /F /IM node.exe /FI "WINDOWTITLE eq *server.js*" >nul 2>&1

if %TEST_EXIT_CODE% EQU 0 (
    echo ✅ All tests passed!
) else (
    echo ❌ Tests failed with exit code %TEST_EXIT_CODE%
)

exit /b %TEST_EXIT_CODE%
