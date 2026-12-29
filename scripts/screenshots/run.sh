#!/usr/bin/env bash
# Takes the README pictures of the real app with an example user and an example receipt.
# Needs Docker, Node with Playwright, and a Python with requirements.txt installed (PYTHON, default python3).
# Usage: run.sh <output folder>
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p "$1"; out=$(cd "$1" && pwd)
export PYTHON=${PYTHON:-python3} UPLOAD_DIR
UPLOAD_DIR=$(mktemp -d)
export DATABASE_URL=postgresql://mealsplit:password@localhost:5432/mealsplit REDIS_URL=redis://localhost:6379/0
export SECRET_KEY=example-only-secret-key-32-characters-long BACKEND_CORS_ORIGINS='["http://localhost:5173"]'
cleanup() {
  kill $(jobs -p) 2>/dev/null || true
  pkill -f "vite --port 5173 --strictPort" 2>/dev/null || true
  docker compose -p mealsplit-shots down -v >/dev/null 2>&1 || true
  rm -rf "$UPLOAD_DIR"
}
trap cleanup EXIT
docker compose -p mealsplit-shots up -d --wait postgres redis
PYTHONPATH=. "$PYTHON" scripts/screenshots/create_tables.py
"$PYTHON" -m uvicorn app.main:app --port 8002 &   # the port the web app calls
(cd "MealSplit Web App" && npm install --no-audit --no-fund && exec npx vite --port 5173 --strictPort) &
for url in http://localhost:8002/docs http://localhost:5173; do
  for _ in {1..90}; do curl -fs -o /dev/null "$url" && break; sleep 1; done
  curl -fs -o /dev/null "$url"
done
node scripts/screenshots/capture.js "$out"
