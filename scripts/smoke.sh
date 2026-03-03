#!/usr/bin/env bash
set -euo pipefail

PREFERRED_PORT="${SMOKE_PORT:-4173}"
ROOT_DIR="${SMOKE_ROOT:-.}"
LOG_FILE="${SMOKE_LOG:-/tmp/inds-smoke.log}"
PORT=""
SMOKE_URL=""

cleanup() {
  if [[ -n "${SERVER_PID:-}" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT

for CANDIDATE in $(seq "$PREFERRED_PORT" $((PREFERRED_PORT + 49))); do
  : >"$LOG_FILE"
  python3 -m http.server "$CANDIDATE" -d "$ROOT_DIR" >"$LOG_FILE" 2>&1 &
  SERVER_PID=$!
  sleep 0.6

  if kill -0 "$SERVER_PID" 2>/dev/null; then
    PORT="$CANDIDATE"
    SMOKE_URL="http://localhost:${PORT}/app/"
    break
  fi

  wait "$SERVER_PID" 2>/dev/null || true
  if ! grep -q "Address already in use" "$LOG_FILE" 2>/dev/null; then
    echo "Smoke failed: server process exited during startup (pid ${SERVER_PID})."
    echo "--- server log ---"
    tail -n 40 "$LOG_FILE" || true
    exit 1
  fi
done

if [[ -z "$PORT" ]]; then
  echo "Smoke failed: no open port found in range ${PREFERRED_PORT}-$((PREFERRED_PORT + 49))."
  exit 1
fi

curl -fsS "$SMOKE_URL" >/dev/null
node --test tests/*.test.js
