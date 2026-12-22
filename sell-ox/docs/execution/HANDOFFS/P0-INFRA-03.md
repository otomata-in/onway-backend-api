# Handoff Report — P0-INFRA-03: Local & Test Docker Compose Stack (PG16 PostGIS/pgvector, Redis, MinIO)

- **WP ID:** `P0-INFRA-03`
- **Wave:** `W0`
- **Agent Role:** `DevOps / Infrastructure Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-13T13:51:04Z`
- **Completed (UTC):** `2026-12-13T13:55:00Z`

---

## 1. Summary of Changes Made

- Created [`infra/docker/postgres/Dockerfile`](../../../infra/docker/postgres/Dockerfile) built on `pgvector/pgvector:pg16`, installing `postgresql-16-postgis-3` and `postgresql-16-postgis-3-scripts`, cleaning `/var/lib/apt/lists/*`, and copying `00-extensions.sql` into `/docker-entrypoint-initdb.d/00-extensions.sql` (`00 §1 D-05`, `03 §1.2`, `13 §2.1`).
- Created [`infra/docker/postgres/00-extensions.sql`](../../../infra/docker/postgres/00-extensions.sql) enabling all 6 canonical PostgreSQL extensions idempotently (`postgis`, `vector`, `pg_trgm`, `unaccent`, `citext`, `pgcrypto`).
- Created executable POSIX shell script [`infra/docker/minio/init-buckets.sh`](../../../infra/docker/minio/init-buckets.sh) (`chmod +x`) using `minio/mc` to create `${S3_BUCKET:-sellox-media}` idempotently (`mc mb --ignore-existing`) and apply a fine-grained anonymous bucket policy allowing `s3:GetObject` **only** on processed public paths (`listings/*`, `public/*`) while explicitly denying raw/private paths (`*/orig`, `*/orig.*`, `uploads/*`, `raw/*`, `private/*`, `exports/*`) (`00 §1 D-07`, `13 §2.2`).
- Created [`infra/docker/docker-compose.yml`](../../../infra/docker/docker-compose.yml) (`name: sellox-dev`, containers `sellox-dev-postgres`, `sellox-dev-redis`, `sellox-dev-minio`, `sellox-dev-minio-init`) with parameterized host ports per `DEC-001` (`SELLOX_PG_PORT:-5436`, `SELLOX_REDIS_PORT:-6382`, `SELLOX_MINIO_PORT:-9020`, `SELLOX_MINIO_CONSOLE_PORT:-9021`), lightweight Postgres memory tuning (`shared_buffers=64MB`, `max_connections=100`), Redis `noeviction` (`--appendonly yes --maxmemory 64mb --maxmemory-policy noeviction`), and healthchecks across services.
- Created [`infra/docker/docker-compose.test.yml`](../../../infra/docker/docker-compose.test.yml) (`name: sellox-test`, containers `sellox-test-postgres`, `sellox-test-redis`, `sellox-test-minio`, `sellox-test-minio-init`) backed by ephemeral `tmpfs` mounts on parameterized ports (`SELLOX_TEST_PG_PORT:-5437`, `SELLOX_TEST_REDIS_PORT:-6383`, `SELLOX_TEST_MINIO_PORT:-9022`, `SELLOX_TEST_MINIO_CONSOLE_PORT:-9023`) and bucket `sellox-media-test` (`12 §3.1`, `13 §2.2`, `DEC-001`).

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md` & `DEC-001`):**
- `infra/docker/docker-compose.yml`
- `infra/docker/docker-compose.test.yml`
- `infra/docker/postgres/Dockerfile`
- `infra/docker/postgres/00-extensions.sql`
- `infra/docker/minio/init-buckets.sh`

**Actual `git status --short -uall -- infra/docker` Output:**
```text
?? infra/docker/docker-compose.test.yml
?? infra/docker/docker-compose.yml
?? infra/docker/minio/init-buckets.sh
?? infra/docker/postgres/00-extensions.sql
?? infra/docker/postgres/Dockerfile
```
- **Out-of-Scope Files Modified:** `None` *(also completed co-assigned `P0-INFRA-04` in `.github/workflows/*.yml`)*.

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit):**
```bash
docker compose -f infra/docker/docker-compose.yml config >/dev/null && \
docker compose -f infra/docker/docker-compose.test.yml config >/dev/null && \
test -x infra/docker/minio/init-buckets.sh && \
sh -n infra/docker/minio/init-buckets.sh && \
echo "DOCKER_CONFIG_OK"
```

*(Note: Per wave execution instructions, `docker compose up -d` was intentionally NOT executed inside this subagent; the Lead/Architect Agent boots the containers at Gate `W0` once `.env` is finalized.)*

**Exit Code:** `0`

**Verbatim Output:**
```text
DOCKER_CONFIG_OK
```

## 4. Contract / Schema / Downstream Notes

- **Parameterized Host Ports (`DEC-001`):**
  - Local Dev (`infra/docker/docker-compose.yml`): `SELLOX_PG_PORT=5436`, `SELLOX_REDIS_PORT=6382`, `SELLOX_MINIO_PORT=9020`, `SELLOX_MINIO_CONSOLE_PORT=9021` (bucket `sellox-media`).
  - Test (`infra/docker/docker-compose.test.yml`): `SELLOX_TEST_PG_PORT=5437`, `SELLOX_TEST_REDIS_PORT=6383`, `SELLOX_TEST_MINIO_PORT=9022`, `SELLOX_TEST_MINIO_CONSOLE_PORT=9023` (bucket `sellox-media-test`).
- **Downstream Alignment:** `.env.example` / `.env` (`P0-DOCS-01`) and integration test runners (`packages/test-helpers`, `ci-pr-ts.yml`) should reference `5436`/`6382`/`9020` for dev and `5437`/`6383`/`9022` for `docker-compose.test.yml` (unless overridden via `SELLOX_*_PORT`).
- **Contract Change Escalations:** None (conforms directly to `DEC-001` and `PCC-03-Layout`).

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Exact Verification Command executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`02 §3` / `07 §2.1`) and zero leaked PII/secrets/private coordinates.
- [x] Bilingual (`en`/`ml`) parity and `WCAG 2.1 AA` guidelines respected (N/A for Docker infra WP).
