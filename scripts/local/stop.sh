#!/usr/bin/env bash
# Stop the local login stack started by start.sh.
pkill -f "node smtp-sink.mjs" || true; pkill -f "node gateway.mjs" || true; pkill -f "gotrue serve" || true
