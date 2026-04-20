#!/bin/bash

# MindGuard AI Backend - Documentation Cleanup Script
# Removes unnecessary progress tracking and old documentation

echo "🧹 Cleaning up backend documentation..."

# Files to DELETE (progress tracking, old summaries)
rm -f DEPLOYMENT.md
rm -f INFRASTRUCTURE-OPTIMIZATION.md
rm -f LOAD-TEST-RESULTS.md
rm -f NEXT-STEPS.md
rm -f PHASE-2-IMPLEMENTATION-COMPLETE.md
rm -f PRODUCTION-CHECKLIST.md
rm -f REDIS-SETUP-GUIDE.md
rm -f REDIS-SETUP-INSTRUCTIONS.md
rm -f RUN-TESTS-NOW.md
rm -f SPRINT-1-FINAL-SUMMARY.md
rm -f SPRINT-1-PROGRESS.md
rm -f TASK-1-COMPLETE.md
rm -f TASK-10-COMPLETE.md
rm -f TASK-11-COMPLETE.md
rm -f TASK-13-14-COMPLETE.md
rm -f TASK-2-COMPLETE.md
rm -f TASK-3-COMPLETE.md
rm -f TASK-4-COMPLETE.md
rm -f TASK-6-COMPLETE.md
rm -f TASK-7-COMPLETE.md
rm -f TASK-8-COMPLETE.md
rm -f TASK-9-COMPLETE.md
rm -f TEST-SUITE-COMPLETE.md
rm -f TESTING-QUICK-START.md
rm -f testGeminiModels.js

# Remove backend/docs folder (duplicate documentation)
rm -rf docs/

echo "✅ Backend cleanup complete!"
echo ""
echo "📋 Remaining essential files:"
echo "  - server.js (Main entry point)"
echo "  - package.json (Dependencies)"
echo "  - .env (Environment variables)"
echo "  - .env.production.template (Production template)"
echo "  - Dockerfile (Container configuration)"
echo "  - railway.toml (Railway deployment config)"
echo "  - ecosystem.config.js (PM2 configuration)"
echo ""
echo "🗑️  Removed 25+ unnecessary documentation files"
