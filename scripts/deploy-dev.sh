#!/usr/bin/env bash
set -euo pipefail

# 环境变量必填：DEPLOY_HOST=user@host
: "${DEPLOY_HOST:?DEPLOY_HOST not set}"
REMOTE_BASE=${REMOTE_BASE:-/var/www/claude-ai-web}

echo "==> build server"
pnpm --filter server prisma:generate
pnpm --filter server build

echo "==> build frontends (dev mode)"
pnpm --filter website exec vite build --mode dev-deploy
pnpm --filter admin exec vite build --mode dev-deploy

echo "==> rsync backend"
rsync -az --delete \
  --exclude node_modules \
  server/dist/ server/package.json server/pnpm-lock.yaml server/prisma \
  "$DEPLOY_HOST:$REMOTE_BASE/dev/backend/"

echo "==> rsync frontends"
rsync -az --delete apps/website/dist/ "$DEPLOY_HOST:$REMOTE_BASE/dev/frontend/website/"
rsync -az --delete apps/admin/dist/   "$DEPLOY_HOST:$REMOTE_BASE/dev/frontend/admin/"

echo "==> install backend deps & reload pm2"
ssh "$DEPLOY_HOST" "cd $REMOTE_BASE/dev/backend && pnpm install --prod && pnpm prisma migrate deploy && pm2 reload claude-ai-web-backend-dev || pm2 start /var/www/claude-ai-web/scripts/pm2.ecosystem.cjs --only claude-ai-web-backend-dev"

echo "done."
