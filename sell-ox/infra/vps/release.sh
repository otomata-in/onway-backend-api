#!/usr/bin/env bash
# Server side of deploy.sh. Run as root.
set -euo pipefail
chown -R sellox:sellox /srv/sellox/app
sudo -u sellox -H bash -euo pipefail <<'APP'
cd /srv/sellox/app
set -a; . /etc/sellox/sellox.env; set +a
export CI=true NEXT_TELEMETRY_DISABLED=1
pnpm install --frozen-lockfile --prod=false
pnpm db:generate
NODE_ENV=production pnpm build
pnpm db:migrate
# Reference data only (all 11 modes, 53 categories, 37+ active localities, 33 SafeMeetSpots):
# zero demo users, zero demo listings, zero demo API tokens.
cd packages/db
pnpm exec tsx prisma/seed_reference_all.ts
APP
cp /srv/sellox/app/infra/vps/nginx.conf /etc/nginx/sites-available/sellox
nginx -t && systemctl reload nginx
systemctl enable -q sellox-{api,workers,mcp,web,admin}
systemctl restart sellox-{api,workers,mcp,web,admin}
sleep 8
systemctl is-active sellox-{api,workers,mcp,web,admin}
