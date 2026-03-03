#!/usr/bin/env bash
set -euo pipefail

PORT="${SMOKE_PORT:-4173}"
HOLDER_LOG="/tmp/inds-smoke-conflict-holder.log"
SMOKE_LOG="/tmp/inds-smoke-conflict.log"

python3 -m http.server "$PORT" -d . >"$HOLDER_LOG" 2>&1 &
HOLDER_PID=$!
cleanup() {
  if kill -0 "$HOLDER_PID" 2>/dev/null; then
    kill "$HOLDER_PID" 2>/dev/null || true
    wait "$HOLDER_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT

sleep 1

set +e
npm run smoke >"$SMOKE_LOG" 2>&1
STATUS=$?
set -e

if [[ $STATUS -ne 0 ]]; then
  echo "Expected smoke to recover when port ${PORT} is occupied, but it failed with status ${STATUS}."
  echo "--- smoke output ---"
  cat "$SMOKE_LOG"
  exit 1
fi

echo "Conflict check passed: smoke auto-selected a free port while ${PORT} was occupied."
