#!/bin/sh
# Two worker processes in one Fly machine (assignment concurrency; free 3-machine cap).
set -e
cd "$(dirname "$0")/.."
WORKER_ID="${WORKER_ID:-fly-worker}-1" node dist/worker.js &
w1=$!
WORKER_ID="${WORKER_ID:-fly-worker}-2" node dist/worker.js &
w2=$!
trap 'kill "$w1" "$w2" 2>/dev/null || true' EXIT INT TERM
wait
