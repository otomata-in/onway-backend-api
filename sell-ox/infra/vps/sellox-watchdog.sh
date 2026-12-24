#!/usr/bin/env bash
set -uo pipefail

# Self-healing watchdog for Sell-Ox VPS infrastructure and services.
# Runs every 60s via sellox-watchdog.timer. Restarts only unhealthy components
# after a single 5s confirmation retry to avoid interfering with rolling deploys.

log() { logger -t sellox-watchdog "$*"; echo "[$(date -u +%FT%TZ)] $*"; }

# 1. Ensure Docker containers are running
for c in sellox-postgres sellox-redis sellox-storage; do
  if ! docker inspect -f '{{.State.Running}}' "$c" 2>/dev/null | grep -q '^true$'; then
    log "container $c not running; starting"
    docker start "$c" >/dev/null 2>&1 || log "failed to start container $c"
  fi
done

# 2. Ensure nginx is active
if ! systemctl is-active --quiet nginx; then
  log "nginx inactive; restarting"
  systemctl restart nginx || log "failed to restart nginx"
fi

# 3. Ensure workers systemd unit is active
if ! systemctl is-active --quiet sellox-workers; then
  log "sellox-workers inactive; restarting"
  systemctl restart sellox-workers || log "failed to restart sellox-workers"
fi

check_http() {
  local url="$1"
  local ok_codes="$2"
  local code
  code="$(curl -s -m 8 -o /dev/null -w '%{http_code}' "$url" 2>/dev/null || echo 000)"
  echo "$ok_codes" | grep -qw "$code"
}

check_and_heal() {
  local unit="$1"
  local url="$2"
  local ok_codes="$3"

  if check_http "$url" "$ok_codes"; then
    return 0
  fi

  # Single retry after 5s to avoid flapping during deploys or GC pauses
  sleep 5
  if check_http "$url" "$ok_codes"; then
    return 0
  fi

  log "$unit failed health check ($url); restarting"
  systemctl restart "$unit" || log "failed to restart $unit"
}

check_and_heal sellox-api   "http://127.0.0.1:4100/healthz" "200"
check_and_heal sellox-mcp   "http://127.0.0.1:4200/mcp"     "200 400 401 404 405 406"
check_and_heal sellox-web   "http://127.0.0.1:4300/"        "200 301 302 307 308"
check_and_heal sellox-admin "http://127.0.0.1:4400/"        "200 301 302 307 308 401"

