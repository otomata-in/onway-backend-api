#!/usr/bin/env bash
# Copies the newest local backup (see backup.sh) plus config and code to Google Drive, encrypted.
#   sellox-drive-backup           upload; keeps KEEP_DAILY daily and KEEP_WEEKLY weekly files
#   sellox-drive-backup verify    download the newest file and restore it into a scratch database
# Setup, restore steps: docs/ops/BACKUPS.md
set -Eeuo pipefail
umask 077

REMOTE="${REMOTE:-gdrive:Sell-Ox Backups}"
KEEP_DAILY="${KEEP_DAILY:-2}"
KEEP_WEEKLY="${KEEP_WEEKLY:-4}"
PASS_FILE="${PASS_FILE:-/etc/sellox-backup/password}"
LOCAL=/var/backups/sellox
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

rc() { rclone --retries 5 --low-level-retries 10 --drive-use-trash=false "$@"; }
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

upload() {
  local db ts stamp name old
  db=$(find "$LOCAL" -maxdepth 1 -name 'db-*.dump' -mmin -180 | sort | tail -1)
  [ -n "$db" ] || { echo "no local backup from the last 3 hours; run sellox-backup first" >&2; false; }
  ts=${db##*/db-}; ts=${ts%.dump}
  stamp=$(date -u -r "$db" +%F_%H%M)
  name="sellox-$stamp.tar.gpg"

  mkdir "$work/pack"
  cp "$db" "$work/pack/db.dump"
  cp "$LOCAL/media-$ts.tar.gz" "$work/pack/media.tar.gz"
  docker exec -i sellox-postgres pg_restore -l < "$work/pack/db.dump" > /dev/null
  gzip -t "$work/pack/media.tar.gz"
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

  rc copyto "$work/$name" "$REMOTE/daily/$name"
  rc check --one-way "$work" "$REMOTE/daily" --include "$name"

  # One file per ISO week (from Monday). A missed Monday is made up by the next good run.
  rc mkdir "$REMOTE/weekly"
  local week existing have=""
  week=$(date -u -d "${stamp%_*}" +%G-%V)
  while read -r existing; do
    [ -n "$existing" ] || continue
    old=${existing#sellox-}
    if [ "$(date -u -d "${old%%_*}" +%G-%V)" = "$week" ]; then have=1; fi
  done <<< "$(list weekly)"
  if [ -z "$have" ]; then
    rc copyto "$work/$name" "$REMOTE/weekly/$name"
    rc check --one-way "$work" "$REMOTE/weekly" --include "$name"
  fi

  # By count, not age: if backups ever stop, the last good ones stay.
  list daily | tail -n +$((KEEP_DAILY + 1)) | while read -r old; do rc deletefile "$REMOTE/daily/$old"; done
  list weekly | tail -n +$((KEEP_WEEKLY + 1)) | while read -r old; do rc deletefile "$REMOTE/weekly/$old"; done

  {
    echo "Last good backup: $(TZ=Asia/Kolkata date -r "$work/$name" '+%d %b %Y, %I:%M %p') India time"
    echo "File: daily/$name ($(du -h "$work/$name" | cut -f1))"
    echo
    echo "This should be from today or yesterday. If it is older, backups have stopped."
    echo "The files are locked with the backup password. Restore steps: sell-ox/docs/ops/BACKUPS.md"
  } | rc rcat "$REMOTE/LAST-BACKUP.txt"
  echo "$(date -u +%FT%TZ) drive backup ok: $name"
}

verify() {
  local name
  name=$(list daily | head -1)
  [ -n "$name" ] || { echo "no backup found" >&2; false; }
  rc copyto "$REMOTE/daily/$name" "$work/$name"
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
