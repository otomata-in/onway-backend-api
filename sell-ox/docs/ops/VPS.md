# Sell-Ox VPS (context for operators and future AI chat sessions)

Set up 2026-12-23. **No passwords or secrets belong in this file or anywhere in the repo.**

## Server

| Item | Value |
|---|---|
| Provider | Hostinger VPS |
| IP | `193.203.163.77` |
| OS | Ubuntu 24.04 LTS, x86_64, 2 vCPU, 8 GB RAM, 96 GB disk, 4 GB swap |
| Access | `ssh sellox-vps` (alias in the owner's `~/.ssh/config`, key `~/.ssh/id_sellox_vps`) |
| Root password | Held by the owner only |
| Stage | **Staging** (mock AI, push and payments), HTTPS on `onwaymarket.in` |
| Domain | `onwaymarket.in`, `www`, `api`, `mcp`, `partners`, `dealers`; DNS at Hostinger. No mail (null MX) |

On another machine: add that machine's public key to `/root/.ssh/authorized_keys`, then add the alias.
Hostinger's `monarx-agent` (malware scanner) was preinstalled and is left running.

## Layout

| Component | How it runs | Listens on |
|---|---|---|
| nginx | system package | public `:80` (`:443` open, unused) |
| api / workers / mcp | systemd `sellox-api`, `sellox-workers`, `sellox-mcp` | `:4100` / none / `:4200` (blocked by ufw) |
| web / admin | systemd `sellox-web`, `sellox-admin` (Next.js) | `127.0.0.1:4400` / `127.0.0.1:4300` |
| PostgreSQL 16 + PostGIS + pgvector | Docker `sellox-postgres` | `127.0.0.1:5432` |
| Redis 7 (`noeviction`, AOF) | Docker `sellox-redis` | `127.0.0.1:6379` |
| SeaweedFS (S3 API) | Docker `sellox-storage` | `127.0.0.1:8333` |

nginx routes: `/v1`, `/public/v1`, `/socket.io`, `/health`, `/healthz`, `/readyz` → api; `/mcp`, `/oauth`, `/.well-known/oauth*` → mcp;
`/sellox-media/` → storage; everything else → web (`@sellox/web` full 16-route consumer marketplace & developer portal).

SeaweedFS replaces MinIO on this box because MinIO's open-source releases are discontinued.
Anonymous users can read only `sellox-media/listings/*`.

| Path on server | Contents |
|---|---|
| `/srv/sellox/app` | deployed code (owned by user `sellox`) |
| `/etc/sellox/sellox.env` | app environment and secrets, generated on the server |
| `/opt/sellox/` | compose file, `data.env` (DB/Redis passwords), `s3.json` |
| `/var/backups/sellox/` | nightly backups, copied to Google Drive: see [BACKUPS.md](BACKUPS.md) |

Scripts live in [`infra/vps/`](../../infra/vps/).

## Common tasks

```bash
# Deploy the current working tree (includes uncommitted changes)
./infra/vps/deploy.sh

# Status and logs
ssh sellox-vps 'systemctl status "sellox-*" --no-pager; docker ps'
ssh sellox-vps 'journalctl -u sellox-api -f'

# Restart (needed after editing /etc/sellox/sellox.env)
ssh sellox-vps 'systemctl restart sellox-api sellox-workers sellox-mcp'

# Admin console: tunnel the page and the API, then open http://localhost:4300
# (stop a local API on :4100 first)
ssh -L 4300:127.0.0.1:4300 -L 4100:127.0.0.1:4100 sellox-vps
# Sign in there with the phone number of a MODERATOR or ADMIN account (SMS code). You stay signed in
# until you sign out or stay away for 30 days. To make an account staff, sign up in the app first, then in the database shell:
#   update users set role = 'MODERATOR' where phone_e164 = '+91...';

# Database shell
ssh -t sellox-vps 'docker exec -it sellox-postgres psql -U sellox sellox'

# OTP problems: SMS goes through Twilio Verify
ssh sellox-vps 'journalctl -u sellox-api --since -15m | grep -i twilio'

# Re-run base setup after changing compose, nginx or unit definitions
rsync -a infra/vps/ sellox-vps:/root/sellox-provision/
ssh sellox-vps 'bash /root/sellox-provision/provision.sh'

# Backup now / restore the database (stop the app services first)
ssh sellox-vps sellox-backup
ssh sellox-vps 'docker exec -i sellox-postgres pg_restore -U sellox -d sellox --clean --if-exists' < db.dump
```

## Rules for anyone changing this server

- Never publish a Docker port without the `127.0.0.1:` prefix. Docker bypasses ufw.
- Never set `OTP_BYPASS_TEST_CODE` here. The box is public.
- Do not run the full `pnpm db:seed` here: it creates demo users and API tokens. Deploys load reference data only.
- Keep `LOCATION_FUZZ_SECRET` and the peppers stable; changing them breaks existing data or sessions.

## Logging in (two-factor)

SSH accepts either a registered key, or the password **plus** a 6-digit code from the owner's authenticator
app. Keys need no code, so deploys are not affected. `/root/.google_authenticator` holds the secret.

- Settings: `/etc/ssh/sshd_config.d/00-sellox-2fa.conf` and the `pam_google_authenticator.so` line in
  `/etc/pam.d/sshd` (package `libpam-google-authenticator`). `provision.sh` does not set this up.
- Phone lost: use the key, or an emergency code from `~/tokensandmcp/vps/`. New phone: run
  `google-authenticator` on the server as root.
- Undo: `/root/ssh-before-2fa/restore.sh`. Test a new login before closing the one you have.

## SMS OTP (Twilio Verify)

- `OTP_PROVIDER=twilio` with `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` in `/etc/sellox/sellox.env`.
- Uses the Zipfoo Twilio account, with a separate Verify service named `Sell-Ox` (6-digit codes).
  The `onwaymarket` service sends 5 digits and must not be reused.
- The account is a **trial**: SMS reaches only numbers verified in the Twilio console. Upgrade it for real users.
- To go back to log-only codes: set `OTP_PROVIDER=console` and restart `sellox-api`.

## HTTPS

Let's Encrypt via `certbot` (webroot `/var/www/acme`), auto-renewed by `certbot.timer`.
nginx config is in the repo (`infra/vps/nginx*.conf`, installed by `install-nginx.sh` on every deploy);
do not use `certbot --nginx`, a deploy would overwrite its edits.
To add a hostname, create its DNS record, then list every name again (one certificate covers them all):

```bash
certbot certonly --webroot -w /var/www/acme --cert-name onwaymarket.in --expand \
  -d onwaymarket.in -d api.onwaymarket.in -d mcp.onwaymarket.in -d www.onwaymarket.in -d partners.onwaymarket.in \
  -d dealers.onwaymarket.in
systemctl reload nginx
```

## Dealer portal (`partners.onwaymarket.in`)

Same website and API as the main domain, opening on `/partners`. Dealer discovery needs a `MODERATOR` or `ADMIN` account.
The API re-syncs link-based catalogs (Google Sheet, CSV link, website feed) every `syncIntervalHours`, checked every
10 minutes, once the dealer has synced the source by hand. An empty or unreadable feed is `FAILED` and changes nothing.

## Dealer invite campaign (`dealers.onwaymarket.in`)

Part of the admin app (`:4300`), see `docs/17_DEALER_CAMPAIGN_PORTAL.md`. nginx passes on only the portal's own paths;
never add `location /` to `:4300` there, it would publish the admin console. Admins add people on the Team page.
Dealer files sit in storage under `dealer-files/`, which anonymous visitors cannot read.

## Website reads and rate limits

The web server renders pages for all visitors from one address. It sends `SELLOX_WEB_SSR_TOKEN`
(in `sellox.env`, 32+ chars) so its GET requests skip the API rate limit. Never expose it as `NEXT_PUBLIC_*`.
Search engine indexing stays off until `SEO_INDEXING=true` is set there.

## Before production

1. Set up mail for the domain and update the `@sellox.app` contact addresses in app and web.
2. Gemini key, FCM credentials, payment provider; then `NODE_ENV=production`
   (the app refuses to start in production while any mock provider is set).
3. Rotate the root password (it has been shared in chat).
4. Connect Google Drive so backups leave the server ([BACKUPS.md](BACKUPS.md)).
5. Workers only register the media processor; the other queues have no production processor in code yet.
