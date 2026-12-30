#!/usr/bin/env bash
# Installs the HTTPS site once a certificate exists, the plain HTTP one before that.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
conf=nginx.conf
[ -f /etc/letsencrypt/live/onwaymarket.in/fullchain.pem ] && conf=nginx-tls.conf
install -d /var/www/acme /etc/nginx/snippets
install -m 644 "$HERE/nginx-locations.conf" /etc/nginx/snippets/sellox-locations.conf
install -m 644 "$HERE/$conf" /etc/nginx/sites-available/sellox
ln -sf ../sites-available/sellox /etc/nginx/sites-enabled/sellox
rm -f /etc/nginx/sites-enabled/default /etc/nginx/sites-enabled/partners-onwaymarket
nginx -t && systemctl enable -q nginx && systemctl reload-or-restart nginx
