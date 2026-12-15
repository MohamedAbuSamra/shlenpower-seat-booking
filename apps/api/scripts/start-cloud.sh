#!/bin/sh
# Free Render web services cannot run a separate paid background worker.
# Migrate, seed, then keep two worker processes beside the API (R10-style concurrency).
set -e
cd "$(dirname "$0")/.."
node dist/migrate.js
node dist/seed.js
WORKER_ID="${WORKER_ID:-render-worker}-1" node dist/worker.js &
worker1_pid=$!
WORKER_ID="${WORKER_ID:-render-worker}-2" node dist/worker.js &
worker2_pid=$!
trap 'kill "$worker1_pid" "$worker2_pid" 2>/dev/null || true' EXIT INT TERM
node dist/main.js
