#!/usr/bin/env bash
# Nightly: Postgres dump + object storage archive, 14 days retained, same disk.
set -euo pipefail
umask 077
d=/var/backups/sellox; ts=$(date +%Y%m%d-%H%M)
docker exec sellox-postgres pg_dump -U sellox -Fc sellox > "$d/db-$ts.dump.part"
mv "$d/db-$ts.dump.part" "$d/db-$ts.dump"
tar -C /var/lib/docker/volumes/sellox_storage_data/_data -czf "$d/media-$ts.tar.gz" . || [ $? -eq 1 ]
find "$d" -type f -mtime +14 -delete
echo "$ts backup ok"
