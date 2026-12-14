#!/usr/bin/env bash
# Starts the API (http://localhost:8000) and the website (http://localhost:5173) together. Ctrl+C stops both.
#   bash scripts/dev.sh
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f backend/.env ] || { echo "Missing backend/.env. Copy backend/.env.example and fill in your Supabase URL and anon key."; exit 1; }
[ -f frontend/.env ] || cp frontend/.env.example frontend/.env

trap 'kill 0' EXIT INT TERM

(cd backend && if [ -x .venv/bin/uvicorn ]; then .venv/bin/uvicorn app.main:app --reload --port 8000; else uvicorn app.main:app --reload --port 8000; fi) &
(cd frontend && npm run dev) &
wait
