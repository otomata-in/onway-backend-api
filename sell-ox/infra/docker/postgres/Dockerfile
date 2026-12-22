# infra/docker/postgres/Dockerfile
# Base: PostgreSQL 16 + pgvector pre-installed (Debian Bookworm + PGDG APT repository)
# Bundles PostGIS 3 + extensions required by 00_FOUNDATION_DECISIONS.md §1 (D-05) & 03 §1.2
FROM pgvector/pgvector:pg16

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
       postgresql-16 \
       postgresql-client-16 \
       postgresql-16-pgvector \
       postgresql-16-postgis-3 \
       postgresql-16-postgis-3-scripts \
  && rm -rf /var/lib/apt/lists/*

# Pre-create required extensions on initial cluster bootstrap (idempotent with Prisma migrations)
COPY 00-extensions.sql /docker-entrypoint-initdb.d/00-extensions.sql
