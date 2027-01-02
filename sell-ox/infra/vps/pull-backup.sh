#!/usr/bin/env bash
# Runs on the owner's computer, not the server: keeps its own copy of the Drive backups, which
# somebody in control of the server cannot delete. One per day, checked before it is kept.
# Also shows a desktop warning when the server has stopped backing up. See docs/ops/BACKUPS.md
set -euo pipefail
umask 077
DIR="${DIR:-$HOME/sellox-backups}"
PASS_FILE="${PASS_FILE:-$HOME/tokensandmcp/google-drive/backup-password.txt}"
HOST="${HOST:-sellox-vps}"
KEEP_DAYS=7      # newest days
KEEP_WEEKS=8     # plus the first copy of each of this many weeks
STALE_HOURS=3

warn() {
  echo "WARNING: $*" >&2
  notify-send -u critical "Sell-Ox backup" "$*" 2>/dev/null || true
}
remote() { ssh -n -o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=30 "$HOST" "RCLONE_CONFIG=/etc/sellox-backup/rclone.conf rclone --quiet $*"; }
copies() { find "$DIR" -maxdepth 1 -type f -name 'sellox-????-??-??.tar.gpg' -printf '%f\n' | sort -r; }

mkdir -p "$DIR"
exec 9> "$DIR/.lock"
flock -n 9 || exit 0
rm -f "$DIR"/.part

# Offline or server unreachable: try again next hour.
newest=$(remote "lsf --files-only 'gdrive:Sell-Ox Backups/hourly'") || { echo "server not reachable"; exit 0; }
newest=$(grep -E '^sellox-[0-9]{4}-[0-9]{2}-[0-9]{2}_[0-9]{4}\.tar\.gpg$' <<< "$newest" | sort | tail -1) || true
[ -n "$newest" ] || { warn "No backups found in Google Drive."; exit 1; }

stamp=${newest#sellox-}; stamp=${stamp%.tar.gpg}
made=$(date -u -d "${stamp%_*} ${stamp:11:2}:${stamp:13:2}" +%s)
if [ $(( $(date +%s) - made )) -gt $((STALE_HOURS * 3600)) ]; then
  warn "The last backup is from $(date -d "@$made" '+%d %b, %I:%M %p'). Backups may have stopped."
fi

# Named by this computer's date, so the server cannot fill the folder or replace an older copy.
target="$DIR/sellox-$(date +%F).tar.gpg"
if [ -e "$target" ]; then exit 0; fi

remote "cat 'gdrive:Sell-Ox Backups/hourly/$newest'" > "$DIR/.part"
check=$(mktemp -d "$DIR/.check.XXXXXX")
trap 'rm -rf "$check" "$DIR/.part"' EXIT
if ! { gpg --batch --quiet --pinentry-mode loopback --passphrase-file "$PASS_FILE" --decrypt "$DIR/.part" \
         | tar -C "$check" -xf - && [ -s "$check/db.dump" ] && [ -s "$check/media.tar.gz" ] \
         && (cd "$check" && sha256sum --quiet -c SHA256SUMS); }; then
  warn "Today's backup could not be opened, so it was not kept. Older copies are safe."
  exit 1
fi
mv "$DIR/.part" "$target"
chmod 400 "$target"

declare -A keep=() weeks=()
while read -r f; do keep[$f]=1; done < <(copies | head -n "$KEEP_DAYS")
# Oldest first, so the first copy of a week stays for good instead of moving along.
while read -r f; do
  d=${f#sellox-}; w=$(date -d "${d%.tar.gpg}" +%G-%V)
  [ -n "${weeks[$w]:-}" ] || weeks[$w]=$f
done < <(copies | sort)
while read -r w; do keep[${weeks[$w]}]=1; done < <(printf '%s\n' "${!weeks[@]}" | sort -r | head -n "$KEEP_WEEKS")
while read -r f; do [ -n "${keep[$f]:-}" ] || rm -f "$DIR/$f"; done < <(copies)
echo "kept $newest as $(basename "$target"); $(copies | wc -l) copies"
