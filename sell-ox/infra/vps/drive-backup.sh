#!/usr/bin/env bash
# Hourly: database, media, config and code to Google Drive in one encrypted file.
#   sellox-drive-backup           upload; the first of each day and week is also kept longer
#   sellox-drive-backup verify    download the newest file and restore it into a scratch database
# Setup, restore steps: docs/ops/BACKUPS.md
set -Eeuo pipefail
umask 077

REMOTE="${REMOTE:-gdrive:Sell-Ox Backups}"
# At least 2 of each: with 1, every copy would be fresh right after a new day or week starts.
KEEP_HOURLY="${KEEP_HOURLY:-2}"
KEEP_DAILY="${KEEP_DAILY:-2}"
KEEP_WEEKLY="${KEEP_WEEKLY:-2}"
PASS_FILE="${PASS_FILE:-/etc/sellox-backup/password}"
LOCAL=/var/backups/sellox
MEDIA=/var/lib/docker/volumes/sellox_storage_data/_data
export RCLONE_CONFIG="${RCLONE_CONFIG:-/etc/sellox-backup/rclone.conf}"

exec 9>/run/lock/sellox-drive-backup.lock
flock -n 9 || { echo "already running"; exit 1; }
work=$(mktemp -d "$LOCAL/.drive.XXXXXX")
scratch_db=""
cleanup() {
  rm -rf "$work"
  if [ -n "$scratch_db" ]; then docker exec sellox-postgres dropdb -U sellox --if-exists "$scratch_db" || true; fi
}
trap cleanup EXIT
trap 'echo "$(date -u +%FT%TZ) drive $0 ${1:-upload} FAILED at line $LINENO" >&2' ERR

rc() { rclone --quiet --retries 5 --low-level-retries 10 --drive-use-trash=false "$@"; }
decrypt() { gpg --batch --quiet --pinentry-mode loopback --passphrase-file "$PASS_FILE" --decrypt "$1"; }
# Newest first. Only names this script writes, so nothing else in the folder is ever touched.
list() { rc lsf --files-only "$REMOTE/$1" | { grep -E '^sellox-[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{4}\.tar\.gpg$' || true; } | sort -r; }
# Live-table row counts, one "table|rows" line each.
row_counts() {
  docker exec sellox-postgres psql -U sellox -d "$1" -AtXc "
    SELECT table_name || '|' || (xpath('/row/c/text()',
      query_to_xml(format('SELECT count(*) AS c FROM public.%I', table_name), false, true, '')))[1]
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY 1"
}

# Copies this run's file to FOLDER unless one from the same day or week (UTC) is there.
# A missed run is made up by the next good one.
promote() { # folder, date format
  local existing wanted
  wanted=$(date -u -d "${stamp%_*}" "$2")
  rc mkdir "$REMOTE/$1"
  for existing in $(list "$1"); do
    existing=${existing#sellox-}
    if [ "$(date -u -d "${existing%%_*}" "$2")" = "$wanted" ]; then return 0; fi
  done
  send "$1"
}
send() { # folder
  rc copyto "$work/$name" "$REMOTE/$1/$name"
  rc check --one-way "$work" "$REMOTE/$1" --include "$name"
}
# By count, not age: if backups ever stop, the last good ones stay.
prune() { # folder, how many to keep
  local old
  for old in $(list "$1" | tail -n +$(($2 + 1))); do rc deletefile "$REMOTE/$1/$old"; done
}

upload() {
  local tar_status=0
  stamp=$(date -u +%F_%H%M)
  name="sellox-$stamp.tar.gpg"

  mkdir "$work/pack"
  # Database first: every photo it mentions is then already in the media archive.
  docker exec sellox-postgres pg_dump -U sellox -Fc sellox > "$work/pack/db.dump"
  docker exec -i sellox-postgres pg_restore -l < "$work/pack/db.dump" > /dev/null
  # Status 1 only means a file changed while it was read.
  tar -C "$MEDIA" -czf "$work/pack/media.tar.gz" . || tar_status=$?
  [ "$tar_status" -le 1 ]
  # The password is left out: a copy locked inside the file it opens is no use.
  tar -C / --exclude=etc/sellox-backup/password -czf "$work/pack/config.tar.gz" \
    etc/sellox etc/sellox-backup opt/sellox etc/nginx etc/letsencrypt etc/cron.d \
    etc/systemd/system usr/local/sbin usr/local/bin
  tar -C /srv/sellox/app --exclude=node_modules --exclude=.next --exclude=dist \
    --exclude=.turbo --exclude=coverage -czf "$work/pack/code.tar.gz" .
  (cd "$work/pack" && sha256sum -- * > SHA256SUMS)

  tar -C "$work/pack" -cf - . | gpg --batch --quiet --pinentry-mode loopback \
    --passphrase-file "$PASS_FILE" --symmetric --cipher-algo AES256 --compress-algo none \
    -o "$work/$name"
  rm -rf "$work/pack"
  mkdir "$work/check"
  decrypt "$work/$name" | tar -C "$work/check" -xf -
  (cd "$work/check" && sha256sum --quiet -c SHA256SUMS)
  rm -rf "$work/check"

  send hourly
  promote daily +%F
  promote weekly +%G-%V
  prune hourly "$KEEP_HOURLY"
  prune daily "$KEEP_DAILY"
  prune weekly "$KEEP_WEEKLY"

  {
    echo "Last good backup: $(TZ=Asia/Kolkata date -r "$work/$name" '+%d %b %Y, %I:%M %p') India time"
    echo "File: hourly/$name ($(du -h "$work/$name" | cut -f1))"
    echo
    echo "This should be from the last 2 hours. If it is older, backups have stopped."
    echo "The files are locked with the backup password. Restore steps: sell-ox/docs/ops/BACKUPS.md"
  } | rc rcat "$REMOTE/LAST-BACKUP.txt"
  echo "$(date -u +%FT%TZ) drive backup ok: $name"
}

verify() {
  local name
  name=$(list hourly | head -1)
  [ -n "$name" ] || { echo "no backup found" >&2; false; }
  rc copyto "$REMOTE/hourly/$name" "$work/$name"
  mkdir "$work/out"
  decrypt "$work/$name" | tar -C "$work/out" -xf -
  (cd "$work/out" && sha256sum --quiet -c SHA256SUMS)
  scratch_db="sellox_verify_$$"
  docker exec sellox-postgres createdb -U sellox "$scratch_db"
  docker exec -i sellox-postgres pg_restore -U sellox -d "$scratch_db" --exit-on-error < "$work/out/db.dump"
  row_counts "$scratch_db" > "$work/restored"
  row_counts sellox > "$work/live"
  echo "$name: $(wc -l < "$work/restored") tables, $(awk -F'|' '{s+=$2} END {print s}' "$work/restored") rows restored"
  echo "changed since the backup (table|rows, < backup, > live now):"
  diff "$work/restored" "$work/live" | grep '^[<>]' || echo "  nothing"
  echo "media files: $(tar -tzf "$work/out/media.tar.gz" | wc -l), config files: $(tar -tzf "$work/out/config.tar.gz" | wc -l), code files: $(tar -tzf "$work/out/code.tar.gz" | wc -l)"
}

case "${1:-upload}" in
  upload) upload ;;
  verify) verify ;;
  *) echo "usage: $0 [upload|verify]" >&2; exit 2 ;;
esac
