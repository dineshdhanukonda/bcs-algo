#!/usr/bin/env bash
# Runs ON the VM. Usage: bash deploy.sh          -> build locally (bootstrap/manual)
#                          bash deploy.sh <tag>   -> pull ghcr images :<tag> (CI deploys)
set -euo pipefail
APP_DIR=/opt/bcs-algo
cd "$APP_DIR"

TAG="${1:-}"

if [ -n "$TAG" ]; then
  echo "$TAG" > .image_tag
  OWNER="${GHCR_OWNER:-bhyravadinesh}"
  export FRONTEND_IMAGE="ghcr.io/${OWNER}/bcs-algo-frontend:${TAG}"
  export BACKEND_IMAGE="ghcr.io/${OWNER}/bcs-algo-backend:${TAG}"
  export BOT_IMAGE="ghcr.io/${OWNER}/bcs-algo-bot:${TAG}"
  echo "$FRONTEND_IMAGE" > .env.images
fi

if docker compose version >/dev/null 2>&1; then DC="docker compose"; else DC="docker-compose"; fi

$DC pull --ignore-buildable 2>/dev/null || true
$DC up -d --build --remove-orphans
sleep 20
$DC ps
curl -fsS -m 10 https://bcs-algo.34-131-84-148.sslip.io/health && echo "" && echo "DEPLOY OK"