# Sell-Ox Infrastructure (`infra/`)

This directory houses Sell-Ox's local and isolated test Docker Compose stacks (`infra/docker/`) as well as cloud deployment blueprints (`infra/render.yaml`, Singapore region).

Canonical specification: [`docs/13_DEVOPS_ENVIRONMENTS.md`](../docs/13_DEVOPS_ENVIRONMENTS.md) and [`docs/execution/DECISIONS.md`](../docs/execution/DECISIONS.md) (`DEC-001`).

---

## 1. Directory Layout

```text
infra/
├── README.md                         This infrastructure quickstart & port reference
├── docker/
│   ├── docker-compose.yml            Local developer stack (persistent named volumes)
│   ├── docker-compose.test.yml       Isolated E2E / integration test stack (ephemeral tmpfs)
│   ├── postgres/
│   │   └── Dockerfile                PostgreSQL 16 + PostGIS 3 + pgvector + FTS extensions
│   └── minio/
│       └── init-buckets.sh           Idempotent bucket & public/private S3 policy bootstrap
└── render.yaml                       Render Singapore production/staging blueprint (Wave W2)
```

---

## 2. Host Port Matrix (`DEC-001`)

To prevent port collisions with sibling services running on developer workstations, host ports are parameterized via `.env` variables:

| Component | Container Port | Local Dev Host Port (`docker-compose.yml`) | Test Host Port (`docker-compose.test.yml`) |
|---|---|---|---|
| **PostgreSQL 16** (`postgis`, `vector`, `pg_trgm`, `unaccent`, `citext`, `pgcrypto`) | `5432` | `${SELLOX_PG_PORT:-5436}` | `${SELLOX_TEST_PG_PORT:-5437}` |
| **Redis 7** (`--maxmemory-policy noeviction`) | `6379` | `${SELLOX_REDIS_PORT:-6382}` | `${SELLOX_TEST_REDIS_PORT:-6383}` |
| **MinIO S3 API** | `9000` | `${SELLOX_MINIO_PORT:-9020}` | `${SELLOX_TEST_MINIO_PORT:-9022}` |
| **MinIO Web Console** | `9001` | `${SELLOX_MINIO_CONSOLE_PORT:-9021}` | `${SELLOX_TEST_MINIO_CONSOLE_PORT:-9023}` |

---

## 3. Local Stack Lifecycle Commands

Run all commands from the repository root (`sell-ox/`):

```bash
# Start local stack (builds custom PG16+PostGIS+pgvector image on first run)
docker compose --env-file .env -f infra/docker/docker-compose.yml up -d --build

# Inspect container health status
docker compose --env-file .env -f infra/docker/docker-compose.yml ps

# Tail logs
docker compose --env-file .env -f infra/docker/docker-compose.yml logs -f postgres redis minio

# Stop stack (preserves named volumes)
docker compose --env-file .env -f infra/docker/docker-compose.yml down

# Full reset (wipes local database, Redis, and MinIO volumes)
docker compose --env-file .env -f infra/docker/docker-compose.yml down -v
```

### Isolated Test Stack (`NODE_ENV=test`)

Integration, concurrency, and Patrol E2E suites can target the isolated `tmpfs`-backed stack without disturbing local developer data:

```bash
docker compose --env-file .env -f infra/docker/docker-compose.test.yml up -d --build
docker compose --env-file .env -f infra/docker/docker-compose.test.yml down -v
```

---

## 4. Non-Negotiable Infrastructure Invariants

1. **PostgreSQL Extensions (`00 D-05`, `03 §1.1`):** Every environment (local Docker, CI service container, Neon staging/prod) must provide `postgis`, `vector` (`pgvector`, `EMBEDDING_DIM=768`), `pg_trgm`, `unaccent`, `citext`, and `pgcrypto`.
2. **Redis `noeviction` (`AGENTS.md §5`, `13 §2.2`):** Queue Redis (`REDIS_URL`) must run with `--maxmemory-policy noeviction` so BullMQ job locks, idempotency records, and MCP quota counters are never silently evicted under memory pressure. All cache keys must set explicit finite TTLs.
3. **Media Bucket Privacy (`00 D-07`, `00 §10`):** Raw uploads (`uploads/*`, `raw/*`, `*/orig`, `private/*`) in `sellox-media` are **private**. Only EXIF-stripped processed WebP variants (`thumb_320.webp`, `card_720.webp`, `full_1440.webp`) under `listings/*` allow public read via `CDN_BASE_URL`.
