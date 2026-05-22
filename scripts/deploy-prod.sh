#!/usr/bin/env bash
set -euo pipefail

: "${DEPLOY_HOST:?DEPLOY_HOST not set}"
REMOTE_BASE=${REMOTE_BASE:-/var/www/claude-ai-web}

read -p "Deploy to PRODUCTION? type 'yes': " confirm
[[ "$confirm" == "yes" ]] || { echo aborted; exit 1; }

echo "==> build server"
pnpm --filter server prisma:generate
pnpm --filter server build

echo "==> build frontends (prod mode)"
pnpm --filter website build
pnpm --filter admin build

echo "==> rsync backend"
rsync -az --delete \
  --exclude node_modules \
  server/dist/ server/package.json server/pnpm-lock.yaml server/prisma \
  "$DEPLOY_HOST:$REMOTE_BASE/prod/backend/"

rsync -az --delete apps/website/dist/ "$DEPLOY_HOST:$REMOTE_BASE/prod/frontend/website/"
rsync -az --delete apps/admin/dist/   "$DEPLOY_HOST:$REMOTE_BASE/prod/frontend/admin/"

ssh "$DEPLOY_HOST" "cd $REMOTE_BASE/prod/backend && pnpm install --prod && pnpm prisma migrate deploy && pm2 reload claude-ai-web-backend-prod || pm2 start /var/www/claude-ai-web/scripts/pm2.ecosystem.cjs --only claude-ai-web-backend-prod"

echo "done."
