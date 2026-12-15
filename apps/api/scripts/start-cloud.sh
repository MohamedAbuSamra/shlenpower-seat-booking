#!/bin/sh
# Free Render web services cannot run a separate paid worker.
# Migrate, seed, then keep the worker beside the API in this one process tree.
set -e
cd "$(dirname "$0")/.."
node dist/migrate.js
node dist/seed.js
node dist/worker.js &
worker_pid=$!
trap 'kill "$worker_pid" 2>/dev/null || true' EXIT INT TERM
node dist/main.js
