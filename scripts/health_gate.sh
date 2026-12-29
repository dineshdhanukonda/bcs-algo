#!/usr/bin/env bash
set -uo pipefail
URL="https://bcs-algo.34-131-84-148.sslip.io/health"

for _ in $(seq 1 12); do
  if curl -fsS -m 5 "$URL" | grep -q '"status":"ok"'; then
    echo "healthy"; exit 0
  fi
  sleep 5
done

echo "health gate FAILED - rolling back to local build"
curl -fsS -m 5 "$URL" || true
exit 1