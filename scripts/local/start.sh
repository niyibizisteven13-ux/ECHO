#!/usr/bin/env bash
# Start the local login stack: mail catcher (:2500), gateway (:54321), Supabase Auth (:9999).
# Codes land in scripts/local/mail/<email>.eml. Stop with: bash scripts/local/stop.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; AUTH_DIR="${AUTH_DIR:-$HOME/supabase}"; LOG="$HERE/mail"
[ -x "$AUTH_DIR/gotrue" ] || { echo "Supabase Auth not found in $AUTH_DIR. Run setup.sh, or set AUTH_DIR."; exit 1; }
mkdir -p "$LOG"; sudo service postgresql start
(cd "$HERE" && nohup node smtp-sink.mjs 2500 > "$LOG/sink.log" 2>&1 < /dev/null &)
(cd "$HERE" && nohup node gateway.mjs > "$LOG/gateway.log" 2>&1 < /dev/null &)
(cd "$AUTH_DIR/auth" && set -a && . "$AUTH_DIR/gotrue.env" && set +a && nohup "$AUTH_DIR/gotrue" serve > "$LOG/auth.log" 2>&1 < /dev/null &)
for i in $(seq 1 30); do
  if curl -sf http://127.0.0.1:54321/auth/v1/health > /dev/null; then echo "Login stack is up."; exit 0; fi
  sleep 1
done
echo "Auth did not start. See scripts/local/mail/auth.log"; exit 1
