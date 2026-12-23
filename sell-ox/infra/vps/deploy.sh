#!/usr/bin/env bash
# Run from your machine: ships the current working tree, builds, migrates, restarts.
set -euo pipefail
HOST="${1:-sellox-vps}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
rsync -az --delete \
  --exclude=/app --exclude=/.git --exclude=node_modules --exclude=.next --exclude=dist \
  --exclude=.turbo --exclude=coverage --exclude='.env*' --exclude='*.tsbuildinfo' \
  "$ROOT/" "$HOST:/srv/sellox/app/"
ssh "$HOST" 'bash /srv/sellox/app/infra/vps/release.sh'
