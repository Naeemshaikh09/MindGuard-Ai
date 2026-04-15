#!/bin/bash

# Integration Test Runner
# Starts the test server, runs tests, then stops the server

echo "🚀 Starting test server..."

# Start server in background
NODE_ENV=test node server.js &
SERVER_PID=$!

# Wait for server to be ready
echo "⏳ Waiting for server to start..."
sleep 5

# Check if server is running
if ! kill -0 $SERVER_PID 2>/dev/null; then
    echo "❌ Server failed to start"
    exit 1
fi

echo "✅ Server started (PID: $SERVER_PID)"
echo "🧪 Running tests..."

# Run the tests
npm run test:phase10

# Capture test exit code
TEST_EXIT_CODE=$?

# Stop the server
echo "🛑 Stopping test server..."
kill $SERVER_PID 2>/dev/null || true

# Wait for server to stop
wait $SERVER_PID 2>/dev/null || true

if [ $TEST_EXIT_CODE -eq 0 ]; then
    echo "✅ All tests passed!"
else
    echo "❌ Tests failed with exit code $TEST_EXIT_CODE"
fi

exit $TEST_EXIT_CODE
