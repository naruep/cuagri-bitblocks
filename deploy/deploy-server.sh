#!/usr/bin/env bash
# Deploy the static build to the faculty Ubuntu server (nginx).
# Usage:  ./deploy/deploy-server.sh user@server /var/www/cuagri-bitblocks
set -euo pipefail

HOST="${1:?usage: deploy-server.sh user@host /var/www/cuagri-bitblocks}"
DEST="${2:?usage: deploy-server.sh user@host /var/www/cuagri-bitblocks}"

npm ci
npm run build
# --delete keeps the server identical to dist/ (old hashed assets are removed)
rsync -avz --delete dist/ "${HOST}:${DEST}/"
echo "Deployed to ${HOST}:${DEST}"
