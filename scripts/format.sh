#!/usr/bin/env bash
# Formats frontend (Prettier) and backend (ruff) exactly the way CI checks them.
# Run once after installing dependencies, then before committing.
#   bash scripts/format.sh
set -euo pipefail
cd "$(dirname "$0")/.."

echo "-> frontend: prettier"; (cd frontend && npm run format)
echo "-> backend: ruff";      (cd backend && ruff check --fix . && ruff format .)
echo "done"
