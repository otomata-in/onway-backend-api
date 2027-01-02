#!/usr/bin/env bash
# One-time (idempotent) base setup of the Sell-Ox VPS. Run as root on the server.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a
APT="apt-get -o DPkg::Lock::Timeout=600 -y -q -o Dpkg::Options::=--force-confold"
HERE="$(cd "$(dirname "$0")" && pwd)"

$APT update
$APT upgrade
$APT install ca-certificates curl gnupg rsync git build-essential nginx certbot python3-certbot-nginx ufw fail2ban unattended-upgrades

if ! node -v 2>/dev/null | grep -q '^v22'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  $APT install nodejs
fi
npm install -g pnpm@12.29.0

if ! swapon --show | grep -q /swapfile; then
  fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo 'vm.swappiness=10' > /etc/sysctl.d/90-sellox.conf
fi
echo 'vm.overcommit_memory=1' > /etc/sysctl.d/91-redis.conf
sysctl --system >/dev/null

ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

printf '[sshd]\nenabled = true\nbackend = systemd\nmaxretry = 5\nfindtime = 10m\nbantime = 1h\n' > /etc/fail2ban/jail.local
systemctl enable fail2ban && systemctl restart fail2ban

[ -f /etc/docker/daemon.json ] || {
  mkdir -p /etc/docker
  echo '{"log-driver":"json-file","log-opts":{"max-size":"20m","max-file":"3"}}' > /etc/docker/daemon.json
  systemctl restart docker
}

id sellox >/dev/null 2>&1 || useradd --system --create-home --home-dir /srv/sellox --shell /bin/bash sellox
install -d -o sellox -g sellox -m 755 /srv/sellox /srv/sellox/app
install -d -m 700 /opt/sellox /var/backups/sellox
install -d -m 750 -g sellox /etc/sellox

# Secrets are generated once, on the server only.
PUBLIC_IP="${PUBLIC_IP:-$(curl -4 -fsS https://ifconfig.me)}"
rand() { openssl rand -hex "${1:-32}"; }
if [ ! -f /etc/sellox/sellox.env ]; then
  PG=$(rand 24); RD=$(rand 24); S3K=$(rand 10); S3S=$(rand 24)
  umask 027
  cat > /opt/sellox/data.env <<E
POSTGRES_PASSWORD=$PG
REDIS_PASSWORD=$RD
E
  cat > /opt/sellox/s3.json <<E
{"identities":[
 {"name":"app","credentials":[{"accessKey":"$S3K","secretKey":"$S3S"}],"actions":["Admin","Read","Write","List","Tagging"]},
 {"name":"anonymous","actions":["Read:sellox-media/listings/*"]}
]}
E
  chmod 644 /opt/sellox/s3.json   # parent dir is 0700; the container user must read it
  cat > /etc/sellox/sellox.env <<E
NODE_ENV=development
ENV_STAGE=staging
LOG_LEVEL=info
API_PORT=4100
MCP_PORT=4200
CORS_ALLOWED_ORIGINS=http://$PUBLIC_IP,https://claude.ai,https://chatgpt.com,https://aistudio.google.com
DATABASE_URL=postgresql://sellox:$PG@127.0.0.1:5432/sellox?schema=public
DIRECT_URL=postgresql://sellox:$PG@127.0.0.1:5432/sellox?schema=public
REDIS_URL=redis://:$RD@127.0.0.1:6379
JWT_ACCESS_SECRET=$(rand)
JWT_REFRESH_PEPPER=$(rand)
LOCATION_FUZZ_SECRET=$(rand)
IDENTITY_BAN_PEPPER=$(rand)
MCP_INTERNAL_SERVICE_TOKEN=$(rand)
METRICS_AUTH_TOKEN=$(rand)
PAYMENT_WEBHOOK_SECRET=$(rand)
OTP_PROVIDER=console
AI_PROVIDER=mock
FCM_MODE=mock
PAYMENT_PROVIDER=mock
MASKED_CALL_PROVIDER=mock
S3_ENDPOINT=http://$PUBLIC_IP
S3_REGION=auto
S3_BUCKET=sellox-media
S3_ACCESS_KEY_ID=$S3K
S3_SECRET_ACCESS_KEY=$S3S
S3_FORCE_PATH_STYLE=true
CDN_BASE_URL=http://$PUBLIC_IP/sellox-media
MCP_PUBLIC_BASE_URL=http://$PUBLIC_IP
API_INTERNAL_BASE_URL=http://127.0.0.1:4100
SELLOX_API_BASE_URL=http://127.0.0.1:4100
SELLOX_WEB_SSR_TOKEN=$(rand)
E
  chgrp sellox /etc/sellox/sellox.env
fi

# Data services (loopback only)
cp "$HERE/docker-compose.yml" "$HERE/postgres.Dockerfile" /opt/sellox/
docker compose --env-file /opt/sellox/data.env -f /opt/sellox/docker-compose.yml up -d --build --wait

docker exec sellox-storage sh -c 'echo "s3.bucket.create -name sellox-media" | weed shell' >/dev/null

# Reverse proxy, app units, backups
bash "$HERE/install-nginx.sh"

unit() { # name, directory, command, extra-environment
  cat > "/etc/systemd/system/sellox-$1.service" <<E
[Unit]
Description=Sell-Ox $1
After=network-online.target docker.service
Wants=network-online.target

[Service]
User=sellox
WorkingDirectory=/srv/sellox/app/$2
EnvironmentFile=/etc/sellox/sellox.env
$4
ExecStart=$3
Restart=always
RestartSec=5
TimeoutStopSec=35
NoNewPrivileges=true
ProtectSystem=full
ProtectHome=read-only
PrivateTmp=true

[Install]
WantedBy=multi-user.target
E
}
unit api api "/usr/bin/node dist/server.js" ""
unit workers workers "/usr/bin/node dist/index.js" ""
unit mcp mcp "/usr/bin/node dist/index.js" ""
unit web web "/usr/bin/node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 4400" "Environment=NODE_ENV=production"
unit admin admin "/usr/bin/node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 4300" "Environment=NODE_ENV=production"
install -m 755 "$HERE/backup.sh" /usr/local/sbin/sellox-backup
install -m 755 "$HERE/drive-backup.sh" /usr/local/sbin/sellox-drive-backup
install -d -m 700 /etc/sellox-backup
# Google Drive copy: starts once rclone is connected, see docs/ops/BACKUPS.md
cat > /etc/cron.d/sellox-backup <<'E'
30 2 * * * root /usr/local/sbin/sellox-backup >> /var/log/sellox-backup.log 2>&1
5 * * * * root [ ! -s /etc/sellox-backup/rclone.conf ] || nice -n 10 /usr/local/sbin/sellox-drive-backup >> /var/log/sellox-backup.log 2>&1
E
systemctl daemon-reload
echo PROVISION OK
