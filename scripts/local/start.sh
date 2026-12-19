#!/usr/bin/env bash
# Start the local login stack: mail catcher (:2500), gateway (:54321), Supabase Auth (:9999).
# Codes land in scripts/local/mail/<email>.eml. Stop with: bash scripts/local/stop.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; AUTH_DIR="${AUTH_DIR:-$HOME/supabase}"; LOG="$HERE/mail"
mkdir -p "$LOG"; sudo service postgresql start
(cd "$HERE" && nohup node smtp-sink.mjs 2500 > "$LOG/sink.log" 2>&1 &)
(cd "$HERE" && nohup node gateway.mjs > "$LOG/gateway.log" 2>&1 &)
(cd "$AUTH_DIR/auth" && set -a && . "$AUTH_DIR/gotrue.env" && set +a && nohup "$AUTH_DIR/gotrue" serve > "$LOG/auth.log" 2>&1 &)
sleep 2; curl -s http://127.0.0.1:54321/auth/v1/health && echo && echo "Login stack is up."
