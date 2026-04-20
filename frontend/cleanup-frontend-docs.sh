#!/bin/bash

# Frontend Documentation Cleanup Script
# Removes unnecessary documentation files from frontend folder

echo "🧹 Starting frontend documentation cleanup..."

# Remove unnecessary .md files
rm -f AGENTS.md
rm -f CLAUDE.md

echo "✅ Removed 2 unnecessary documentation files"
echo "✅ Frontend cleanup complete!"
echo ""
echo "📁 Kept essential files:"
echo "  - README.md (updated with project info)"
echo "  - .env.example (environment variables template)"
echo "  - package.json"
echo "  - next.config.ts"
echo "  - tsconfig.json"
echo "  - Dockerfile"
echo "  - vercel.json"
