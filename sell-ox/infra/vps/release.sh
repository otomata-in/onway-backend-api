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
# Reference data only (categories, localities): no demo users, listings or API tokens.
cd packages/db
sed -E '/^ *(await seedUsers|for \(const l of SEED_LISTINGS|await seedTransactions)/d' prisma/seed.ts > prisma/seed_reference.ts
pnpm exec tsx prisma/seed_reference.ts
rm prisma/seed_reference.ts
APP
systemctl enable -q sellox-{api,workers,mcp,web,admin}
systemctl restart sellox-{api,workers,mcp,web,admin}
sleep 8
systemctl is-active sellox-{api,workers,mcp,web,admin}
