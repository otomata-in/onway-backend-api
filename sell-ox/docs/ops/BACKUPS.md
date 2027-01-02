# Backups

`/etc/cron.d/sellox-backup` runs two independent scripts on the server:

| Script | When | Writes | Keeps |
|---|---|---|---|
| `sellox-drive-backup` (`infra/vps/drive-backup.sh`) | every hour, at 5 past | one encrypted file in Google Drive, folder `Sell-Ox Backups` | last 2 in `hourly/`, 2 in `daily/`, 2 in `weekly/` |
| `sellox-backup` (`infra/vps/backup.sh`) | 02:30 UTC (8:00 AM India time) | database dump and media archive in `/var/backups/sellox/`, same disk | 14 days |

About one hour of data is lost at most if the server is lost. The first good backup of each day (UTC, so
5:35 AM India time) also goes to `daily/`, and the first of each week (Monday) to `weekly/`. Two are kept
because with one, every copy would be fresh right after a new day or week starts. Old files are removed only
after the new one is uploaded and checked, and by count, so the last good copies stay if backups ever stop.

The Drive step is skipped until `/etc/sellox-backup/rclone.conf` exists.

**Is it working?** `LAST-BACKUP.txt` in the Drive folder shows the last good backup; the log is
`/var/log/sellox-backup.log`. The owner's computer also shows a warning, see below.

Each run uploads everything again. When a file grows past about 1 GB, switch media to incremental copies.

## Copy on the owner's computer

The server can delete its own files in Drive, so an attacker with root could delete those too. For that case
the owner's computer fetches one backup a day into `~/sellox-backups/`; the server has no access to it.
It keeps the last 7 days and the first copy of each of the last 8 weeks (at most 15 files), and keeps a file
only if it opens with the password and its checksums match.

Script `infra/vps/pull-backup.sh`, installed as `~/.local/bin/sellox-pull-backup`, run every hour by the
systemd user timer `sellox-pull-backup.timer` while the computer is on. It shows a desktop warning if the
newest backup in Drive is over 3 hours old or cannot be opened. Log: `journalctl --user -u sellox-pull-backup`.

## What is inside

`sellox-DATE_TIME.tar.gpg` holds `db.dump`, `media.tar.gz` (photos and uploads), `config.tar.gz`
(`sellox.env`, Docker, nginx, certificates, systemd, cron), `code.tar.gz` (deployed source) and `SHA256SUMS`.
Not included: Redis (sessions and queues) and the Android signing key, which is not on the server.

## The password

The files are encrypted (GPG, AES-256). **Without the password they cannot be opened by anyone.**
It is in `/etc/sellox-backup/password` on the server and in `~/tokensandmcp/google-drive/` on the
owner's computer. Keep a third copy somewhere else. Changing it does not change older files.

## Commands

```bash
ssh sellox-vps sellox-drive-backup          # back up to Drive now
ssh sellox-vps sellox-drive-backup verify   # restore the newest file into a scratch database
```

## Restore

On a new server, run `infra/vps/provision.sh` first. Download the file from Drive, then:

```bash
mkdir restore
gpg --decrypt sellox-DATE_TIME.tar.gpg | tar -C restore -xf -
cd restore && sha256sum -c SHA256SUMS

systemctl stop sellox-watchdog.timer sellox-api sellox-web sellox-admin sellox-workers sellox-mcp

# Database
docker exec -i sellox-postgres pg_restore -U sellox -d sellox --clean --if-exists < db.dump

# Photos and uploads (the old folder is kept beside it)
docker stop sellox-storage
v=/var/lib/docker/volumes/sellox_storage_data; mv $v/_data $v/_data.old; mkdir $v/_data
tar -C $v/_data -xzf media.tar.gz
docker start sellox-storage

systemctl start sellox-api sellox-web sellox-admin sellox-workers sellox-mcp sellox-watchdog.timer
```

Settings are in `config.tar.gz`; unpack it in a separate folder and copy back what is needed. On a new
server `sellox.env` must come from the backup, because new secrets break existing data and sessions. Its
database, Redis and storage passwords must match `/opt/sellox/`, so restore both together, before the
containers are first created.

## Connecting Google Drive

Rclone uses our own Google OAuth client (desktop app, published, scope `drive.file`), so the server can
only see files it created. Removing access: Google Account → Security → third-party connections.
To connect again: `RCLONE_CONFIG=/etc/sellox-backup/rclone.conf rclone config reconnect gdrive:` over an SSH
tunnel (`ssh -L localhost:53682:localhost:53682 sellox-vps`). With a different OAuth client the server cannot
see the old files, so delete those by hand.
