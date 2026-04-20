#!/bin/bash

# MindGuard AI - /docs Folder Cleanup Script
# Removes old planning documents, keeps only production-essential docs

echo "🧹 Cleaning up /docs folder..."

cd docs

# Files to DELETE (old planning, implementation plans, outdated blueprints)
rm -f api-route-contract-blueprint.md
rm -f database-schema-blueprint.md
rm -f file-by-file-implementation-plan.md
rm -f frontend-route-page-component-map.md
rm -f MASTER-EXECUTION-ROADMAP.md
rm -f module-wise-implementation-plan.md
rm -f performance-blueprint.md
rm -f sprint-implementation-plan.md
rm -f technical-execution-plan.md
rm -f worker-queue-job-architecture.md

# Files to KEEP (production-essential):
# - deployment-infrastructure-blueprint.md (deployment reference)
# - security-scale-blueprint.md (security reference)
# - CREDENTIAL_ROTATION.md (security operations)
# - OAUTH-IMPLEMENTATION-GUIDE.md (auth reference)
# - WORKER-SCALING-GUIDE.md (scaling reference)

echo "✅ /docs cleanup complete!"
echo ""
echo "📋 Remaining essential documents:"
echo "  - deployment-infrastructure-blueprint.md (Deployment reference)"
echo "  - security-scale-blueprint.md (Security reference)"
echo "  - CREDENTIAL_ROTATION.md (Security operations)"
echo "  - OAUTH-IMPLEMENTATION-GUIDE.md (OAuth reference)"
echo "  - WORKER-SCALING-GUIDE.md (Scaling reference)"
echo ""
echo "🗑️  Removed 10 old planning documents"
