# 13 — DevOps, Environments, CI/CD, Infrastructure & Runbooks

> **Status:** Baseline v1.0  
> **Date:** December 13, 2026  
> **Scope:** Local Dev Stack, Workspace Pipelines, GitHub Actions CI/CD, Render Singapore Blueprint, Neon/Upstash/R2 Infra, Observability, Incident Runbooks, Security & Costing  
> **Canonical Contract:** [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) — **wins on any conflict**. All package names, directory paths, ports (`00 §3`), BullMQ queues (`00 §10`), environment variables (`00 §13`), and quotas (`00 §14`) follow `00`.  
> **Related Docs:** [02_SYSTEM_ARCHITECTURE.md (§2, §3, §6.5, §7)](./02_SYSTEM_ARCHITECTURE.md) · [03_DATABASE_DESIGN.md (§1, §7)](./03_DATABASE_DESIGN.md) · [04_BACKEND_API_SPEC.md (§2.1, §3, §5)](./04_BACKEND_API_SPEC.md) · [05_MCP_SERVER_SPEC.md (§2.1, §10)](./05_MCP_SERVER_SPEC.md) · [07_FLUTTER_APP_ARCHITECTURE.md (§10.2)](./07_FLUTTER_APP_ARCHITECTURE.md) · [11_INTELLIGENCE_TRUST_SAFETY.md (§1.4–1.6)](./11_INTELLIGENCE_TRUST_SAFETY.md) · [12_TESTING_QA_STRATEGY.md (§3, §4, §9)](./12_TESTING_QA_STRATEGY.md)

---

## Table of Contents

1. [Environments Matrix & Topology](#1-environments-matrix--topology)
2. [Complete Local Developer Environment (`infra/docker/` & `.env.example`)](#2-complete-local-developer-environment-infradocker--envexample)
3. [Turborepo, pnpm & Flutter Workspace Pipeline](#3-turborepo-pnpm--flutter-workspace-pipeline)
4. [GitHub Actions CI/CD Workflows (`.github/workflows/`)](#4-github-actions-cicd-workflows-githubworkflows)
5. [Cloud Infrastructure & Render Blueprint (`infra/render.yaml`)](#5-cloud-infrastructure--render-blueprint-infrarenderyaml)
6. [Observability, Alerting & Operational Runbooks](#6-observability-alerting--operational-runbooks)
7. [Security Hardening & Secret Rotation](#7-security-hardening--secret-rotation)
8. [Infrastructure Cost Estimate (Phase 0–1 vs Phase 2 vs Phase 3)](#8-infrastructure-cost-estimate-phase-01-vs-phase-2-vs-phase-3)
9. [Proposed Contract Changes](#9-proposed-contract-changes)

---

## 1. Environments Matrix & Topology

Sell-Ox runs across **four deterministic environments** (`local`, `preview`, `staging`, `production`), keeping production workloads pinned to **Singapore** across Render, Neon PostgreSQL, and Upstash Redis (`00 D-28`, `02 §7`) to minimize round-trip latency to Kerala users (`~40–65 ms` RTT from Thiruvananthapuram/Kochi) while isolating every PR and staging release from customer data.

### 1.1 Environments Matrix

| Dimension | `local` (Developer Laptop) | `preview` (Ephemeral PR) | `staging` (Pre-Production) | `production` (Live Kerala) |
|---|---|---|---|---|
| **Purpose** | Feature dev, unit/integration tests, Patrol E2E on emulator/device | Automated PR checks, migration dry-runs, optional Render PR preview | Continuous integration on `main`, live Gemini evals, `k6` load & QA sign-off | Live mobile users, MCP clients (`Claude`/`Gemini`/`ChatGPT`), Phase 3 Admin |
| **Compute Host** | Local Node.js 22 (`pnpm dev`) + Flutter emulator / physical USB device | GitHub Actions runners (`ubuntu-latest` / `macos-latest`) + optional Render PR preview | **Render Singapore** (`api`, `mcp`, `workers`, `admin` P3) | **Render Singapore** (`api`, `mcp`, `workers`, `admin` P3) |
| **API Base URL** | `http://localhost:4100` (`http://10.0.2.2:4100` Android emulator) | Ephemeral (`127.0.0.1` in `inject()` / Testcontainers) | `https://api-staging.sellox.app` | `https://api.sellox.app` |
| **MCP Endpoint** | `http://localhost:4200/mcp` | Ephemeral (`inject()` / local port) | `https://mcp-staging.sellox.app/mcp` | `https://mcp.sellox.app/mcp` |
| **Admin URL (P3)** | `http://localhost:4300` | — | `https://admin-staging.sellox.app` | `https://admin.sellox.app` |
| **PostgreSQL 16** | Docker `pgvector/pgvector:pg16` + PostGIS (`localhost:5433`) | CI service container (`5432`) + ephemeral Neon branch `pr-<num>` for schema dry-run | **Neon `sellox` project — `staging` branch** (Singapore, pooled + direct) | **Neon `sellox` project — `main` branch** (Singapore, pooled + direct + PITR) |
| **Redis 7** | Docker `redis:7-alpine` (`localhost:6380`, `noeviction`) | CI Redis 7 service container (`noeviction`) | **Upstash Redis Singapore** (`staging` DB, `rediss://`, `noeviction`) | **Upstash Redis Singapore** (`prod` DB, `rediss://`, `noeviction`) |
| **Object Storage & CDN** | Docker MinIO (`9000` API / `9001` Console, bucket `sellox-media`) | CI MinIO container (`sellox-media-test`) | **Cloudflare R2** (`sellox-media-staging` + `cdn-staging.sellox.app`) | **Cloudflare R2** (`sellox-media-prod` + `cdn.sellox.app`) |
| **Push (FCM / APNs)** | `FCM_MODE=mock` (or Firebase dev project `sellox-dev`) | `FCM_MODE=mock` (`InMemoryFcmTransport`) | Firebase `sellox-staging` project (`FCM_MODE=fcm`) | Firebase `sellox-prod` project (`FCM_MODE=fcm`) |
| **OTP / SMS** | `OTP_PROVIDER=console` + `OTP_BYPASS_TEST_CODE=123456` | `OTP_PROVIDER=console` + `OTP_BYPASS_TEST_CODE=123456` | `OTP_PROVIDER=console` (or MSG91 sandbox + allowlisted test phones) | `OTP_PROVIDER=msg91` (TRAI DLT registered; Twilio failover) |
| **Intelligence (`AI_PROVIDER`)** | `mock` default (`gemini` optional with dev key) | `mock` in PR CI (`MOCK_AI_FAULT` enabled) | `gemini` (`gemini-2.5-flash` + `text-embedding-004`, nightly evals) | `gemini` (budget-capped, circuit breaker active) |
| **Map Tiles & Routing** | OSM dev tiles (`MAP_TILE_URL`) + local/mock OSRM | Mocked / stubbed routing HTTP | MapTiler/Stadia staging key + staging OSRM/Valhalla | Commercial MapTiler/Stadia or self-hosted tiles + OSRM/Valhalla |
| **Payments (P2)** | `PAYMENT_PROVIDER=mock` | `PAYMENT_PROVIDER=mock` | Razorpay Test Mode (`rzp_test_*`) | Razorpay Live Mode (`rzp_live_*`) |
| **Observability** | Pino pretty/JSON stdout, `SENTRY_DSN=""` | CI test logs & JUnit/LCOV artifacts | Pino JSON + Sentry `staging` + OTel Collector | Pino JSON + Sentry `production` + OTel Collector + Prometheus/Alerts |
| **Flutter Build Flavor** | `dev` (`app.sellox.android.dev`, `env/dev.json`) | CI analyzer/tests (`env/dev.json`) | `staging` (`app.sellox.android.staging`, `env/staging.json`) | `prod` (`app.sellox.android`, `env/prod.json`) |
| **Deploy / Lifecycle** | Developer CLI (`pnpm bootstrap`) | Every PR; Neon branch auto-expires after 48h / PR close | Auto-deploy on merge to `main` | Manual approval + release tag `vX.Y.Z` |

### 1.2 Environment Promotion & Branch Topology

```mermaid
flowchart LR
    DEV["Local Dev (Docker: PG16+PostGIS+pgvector, Redis, MinIO)"] -->|"git push / Open PR"| PR["Preview / CI PR Gate (Service Containers + Neon pr-N Branch)"]
    PR -->|"All CI & Contract Gates Green -> Merge to main"| STG["Staging (Render SG + Neon staging + R2 staging + Firebase staging)"]
    STG -->|"Smoke Tests + Nightly Gemini Evals + k6 Load Pass"| PROMO{"Release Tag vX.Y.Z + Manual Approval"}
    PROMO -->|"Backup Snapshot Check + Expand/Contract Migration"| PROD["Production (Render SG + Neon main + R2 prod + Upstash + Firebase prod)"]
```

### 1.3 Non-Production Safety & Fail-Closed Boot Guards

`packages/config/src/env.ts` validates all environment variables via Zod on process startup across `api/`, `workers/`, and `mcp/` and **aborts startup (`process.exit(1)`)** if any unsafe non-production flag leaks into production (`12 §10`):

- **`NODE_ENV === 'production'` AND `ENV_STAGE === 'production'` (or non-staging live deployment):**
  - `OTP_BYPASS_TEST_CODE` MUST be undefined/empty (fatal exit if set).
  - `OTP_PROVIDER` MUST NOT be `'console'`.
  - `FCM_MODE` MUST NOT be `'mock'`.
  - `AI_PROVIDER` MUST NOT be `'mock'`.
  - `MOCK_AI_FAULT` MUST be undefined or `'none'`.
  - `PAYMENT_PROVIDER` MUST NOT be `'mock'` once Phase 2 boost billing is enabled.
  - `JWT_ACCESS_SECRET`, `JWT_REFRESH_PEPPER`, `LOCATION_FUZZ_SECRET`, `IDENTITY_BAN_PEPPER`, and `MCP_INTERNAL_SERVICE_TOKEN` MUST each be at least `32` characters (`>= 256` bits entropy) and MUST NOT contain placeholder values (`dev-secret`, `changeme`, `test`).
  - `DATABASE_URL` MUST use SSL (`sslmode=require`) and point to Neon pooled host (`-pooler`) while `REDIS_URL` MUST use TLS (`rediss://`).

---

## 2. Complete Local Developer Environment (`infra/docker/` & `.env.example`)

Per `00 §3`, Docker definitions live under `infra/docker/` (`infra/docker/docker-compose.yml` and `infra/docker/postgres/Dockerfile`) while Node services run natively on the host with hot-reload via `pnpm dev` (`api` on `4100`, `mcp` on `4200`, `admin` on `4300`, `workers` in background).

### 2.1 PostgreSQL 16 Image with PostGIS + pgvector (`infra/docker/postgres/Dockerfile`)

Neither stock `postgis/postgis:16-3.4` (missing `pgvector`) nor stock `pgvector/pgvector:pg16` (missing `postgis`) ships both extensions together. Following `12 §3.1`, Sell-Ox builds from the official `pgvector/pgvector:pg16` Debian Bookworm image (which includes the PGDG APT repository) and installs `postgresql-16-postgis-3` cleanly:

```dockerfile
# infra/docker/postgres/Dockerfile
# Base: PostgreSQL 16 + pgvector compiled and installed (Debian Bookworm + PGDG repo)
FROM pgvector/pgvector:pg16

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
       postgresql-16-postgis-3 \
       postgresql-16-postgis-3-scripts \
  && rm -rf /var/lib/apt/lists/*

# Pre-create extensions on initial cluster bootstrap (idempotent with Prisma 0000_extensions)
COPY init/00-extensions.sql /docker-entrypoint-initdb.d/00-extensions.sql
```

*(Verified equivalent alternative: `FROM postgis/postgis:16-3.4` with `apt-get update && apt-get install -y --no-install-recommends postgresql-16-pgvector`. Keep one canonical `Dockerfile` so local Docker, Patrol E2E, and Testcontainers stay identical.)*

```sql
-- infra/docker/postgres/init/00-extensions.sql
-- Matches 00 §1 D-05 and 03_DATABASE_DESIGN.md §1.2
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
```

### 2.2 Complete Local `infra/docker/docker-compose.yml`

```yaml
# infra/docker/docker-compose.yml
# Canonical local ports (00 §3): Postgres 5433, Redis 6380, MinIO 9000/9001

name: sellox-local

services:
  postgres:
    build:
      context: ./postgres
      dockerfile: Dockerfile
    container_name: sellox-postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-sellox}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-sellox_dev_password}
      POSTGRES_DB: ${POSTGRES_DB:-sellox}
      TZ: UTC
    ports:
      - "5433:5432"
    shm_size: 512mb
    command:
      - postgres
      - -c
      - shared_buffers=256MB
      - -c
      - work_mem=16MB
      - -c
      - maintenance_work_mem=128MB
      - -c
      - max_connections=100
      - -c
      - log_min_duration_statement=200
    volumes:
      - sellox_pg_data:/var/lib/postgresql/data
    healthcheck:
      test:
        [
          "CMD-SHELL",
          "pg_isready -U ${POSTGRES_USER:-sellox} -d ${POSTGRES_DB:-sellox} && psql -U ${POSTGRES_USER:-sellox} -d ${POSTGRES_DB:-sellox} -tAc \"SELECT 1 FROM pg_extension WHERE extname IN ('postgis','vector','pg_trgm','unaccent','citext') HAVING count(*)=5\" | grep -q 1"
        ]
      interval: 5s
      timeout: 5s
      retries: 15
      start_period: 15s

  redis:
    image: redis:7-alpine
    container_name: sellox-redis
    restart: unless-stopped
    ports:
      - "6380:6379"
    # Mandatory --maxmemory-policy noeviction so BullMQ locks/jobs are never evicted
    command:
      - redis-server
      - --appendonly
      - "yes"
      - --maxmemory
      - 256mb
      - --maxmemory-policy
      - noeviction
      - --save
      - "60 1"
    volumes:
      - sellox_redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10

  minio:
    image: minio/minio:latest # Pin specific RELEASE tag in lock/production setups
    container_name: sellox-minio
    restart: unless-stopped
    environment:
      MINIO_ROOT_USER: ${S3_ACCESS_KEY_ID:-selloxminio}
      MINIO_ROOT_PASSWORD: ${S3_SECRET_ACCESS_KEY:-selloxminiosecret123}
    ports:
      - "9000:9000"
      - "9001:9001"
    command: server /data --console-address ":9001"
    volumes:
      - sellox_minio_data:/data
    healthcheck:
      test: ["CMD", "curl", "-sf", "http://localhost:9000/minio/health/live"]
      interval: 5s
      timeout: 5s
      retries: 12
      start_period: 10s

  minio-init:
    image: minio/mc:latest
    container_name: sellox-minio-init
    depends_on:
      minio:
        condition: service_healthy
    environment:
      S3_BUCKET: ${S3_BUCKET:-sellox-media}
      MINIO_ROOT_USER: ${S3_ACCESS_KEY_ID:-selloxminio}
      MINIO_ROOT_PASSWORD: ${S3_SECRET_ACCESS_KEY:-selloxminiosecret123}
    entrypoint:
      - /bin/sh
      - -ceu
      - |
        mc alias set local http://minio:9000 "$$MINIO_ROOT_USER" "$$MINIO_ROOT_PASSWORD"
        mc mb --ignore-existing "local/$$S3_BUCKET"
        # Allow public GET on processed WebP/MP4 variants while denying /orig & private/*
        cat <<EOF > /tmp/policy.json
        {
          "Version": "2012-10-17",
          "Statement": [
            {
              "Sid": "DenyPrivateAndRawOriginals",
              "Effect": "Deny",
              "Principal": "*",
              "Action": ["s3:GetObject"],
              "Resource": [
                "arn:aws:s3:::$$S3_BUCKET/*/orig",
                "arn:aws:s3:::$$S3_BUCKET/uploads/*",
                "arn:aws:s3:::$$S3_BUCKET/raw/*",
                "arn:aws:s3:::$$S3_BUCKET/private/*"
              ]
            },
            {
              "Sid": "PublicReadProcessedVariants",
              "Effect": "Allow",
              "Principal": "*",
              "Action": ["s3:GetObject"],
              "Resource": ["arn:aws:s3:::$$S3_BUCKET/listings/*"]
            }
          ]
        }
        EOF
        mc anonymous set-json /tmp/policy.json "local/$$S3_BUCKET"
        echo "MinIO bucket $$S3_BUCKET initialized with private /orig and public variants."
    restart: "no"

  # Optional local SMTP inbox for email OTP verification & digest preview
  # Start with: docker compose -f infra/docker/docker-compose.yml --profile tools up -d
  mailpit:
    image: axllent/mailpit:latest
    container_name: sellox-mailpit
    profiles: ["tools"]
    restart: unless-stopped
    ports:
      - "1025:1025" # SMTP
      - "8025:8025" # Web UI

volumes:
  sellox_pg_data:
  sellox_redis_data:
  sellox_minio_data:
```

> **Dedicated E2E Test Compose (`infra/docker/docker-compose.test.yml`):** Mirrors the stack above using `tmpfs` data mounts on non-conflicting ports (`Postgres: 5434`, `Redis: 6381`, `MinIO: 9002/9003`, bucket `sellox-media-test`) so running `NODE_ENV=test` Patrol E2E (`12 §3.1`) never wipes a developer's local seed data.

### 2.3 Complete `.env.example` (Root & Service Env Vars)

Every canonical variable from `00 §13` is included below alongside cross-spec operational additions (`LOCATION_FUZZ_SECRET`, `IDENTITY_BAN_PEPPER`, `OTEL_*`, non-prod test guards, and model overrides).

```dotenv
# ==============================================================================
# Sell-Ox Environment Configuration (.env.example)
# Canonical reference: docs/00_FOUNDATION_DECISIONS.md §13
# Copy to .env for local development. NEVER commit real .env secrets.
# ==============================================================================

# --- Runtime & Logging ---
NODE_ENV=development                          # development | test | production
LOG_LEVEL=debug                               # trace | debug | info | warn | error
API_PORT=4100                                 # Canonical local port (00 §3)
MCP_PORT=4200                                 # Canonical local port (00 §3)
ADMIN_PORT=4300                               # Canonical local port (00 §3, Phase 3)
CORS_ALLOWED_ORIGINS=http://localhost:4300,https://claude.ai,https://chatgpt.com,https://aistudio.google.com

# --- Database (Neon in Staging/Prod; Local Docker Postgres 16 on 5433) ---
# Runtime services MUST use pooled URL (?pgbouncer=true in Neon)
DATABASE_URL=postgresql://sellox:sellox_dev_password@localhost:5433/sellox?schema=public
# Migrations, seeds & concurrent index builds MUST use direct unpooled URL
DIRECT_URL=postgresql://sellox:sellox_dev_password@localhost:5433/sellox?schema=public
DB_SLOW_QUERY_MS=200

# --- Cache, BullMQ & Realtime Adapter (Redis 7 with --maxmemory-policy noeviction) ---
REDIS_URL=redis://localhost:6380
# Optional Phase 2/3 split cache instance (allkeys-lru) keeping BullMQ on REDIS_URL (noeviction)
# REDIS_CACHE_URL=redis://localhost:6380

# --- Auth, Security & Privacy Secrets (>= 32 random bytes in staging/prod!) ---
JWT_ACCESS_SECRET=dev-only-change-me-access-secret-min-32-chars-01
# Optional during zero-downtime key rotation (dual-kid verification)
# JWT_ACCESS_SECRET_PREVIOUS=
JWT_REFRESH_PEPPER=dev-only-change-me-refresh-pepper-min-32-chars-02
LOCATION_FUZZ_SECRET=dev-only-change-me-location-fuzz-secret-32-chars-03
IDENTITY_BAN_PEPPER=dev-only-change-me-identity-ban-pepper-32-chars-04

# --- Phone OTP & Google OAuth ---
OTP_PROVIDER=console                          # console (dev/test) | msg91 | twilio
OTP_PROVIDER_API_KEY=
# NON-PROD ONLY: Server aborts startup if set while NODE_ENV=production
OTP_BYPASS_TEST_CODE=123456
# Comma-separated Google OAuth Web/Android/iOS Client IDs
GOOGLE_OAUTH_CLIENT_IDS=dev-web-client-id.apps.googleusercontent.com

# --- Object Storage (MinIO locally; Cloudflare R2 in staging/prod) ---
S3_ENDPOINT=http://localhost:9000
S3_REGION=auto                                # 'us-east-1' or 'auto' (R2 uses 'auto')
S3_BUCKET=sellox-media
S3_ACCESS_KEY_ID=selloxminio
S3_SECRET_ACCESS_KEY=selloxminiosecret123
S3_FORCE_PATH_STYLE=true                      # true for MinIO, false for Cloudflare R2
CDN_BASE_URL=http://localhost:9000/sellox-media

# --- Intelligence / Gemini API ---
AI_PROVIDER=mock                              # gemini (staging/prod default) | mock (local/CI)
GEMINI_API_KEY=
EMBEDDING_DIM=768
GEMINI_TEXT_MODEL=gemini-2.5-flash
GEMINI_VISION_MODEL=gemini-2.5-flash
GEMINI_EMBED_MODEL=text-embedding-004
GEMINI_IMAGE_EMBED_MODEL=multimodalembedding@001
# TEST ONLY: none | timeout | http_503 | malformed_json
MOCK_AI_FAULT=none

# --- Map Tiles & Routing (00 D-16) ---
MAP_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png
MAP_DARK_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png
MAP_TILE_ATTRIBUTION=© OpenStreetMap contributors
ROUTING_BASE_URL=http://localhost:5000        # OSRM / Valhalla instance (optional locally)

# --- Push Notifications (FCM / APNs) ---
FCM_MODE=mock                                 # mock (dev/CI) | fcm (staging/prod)
FCM_PROJECT_ID=
FCM_CLIENT_EMAIL=
FCM_PRIVATE_KEY=

# --- MCP Server & Service-to-Service Bridge ---
MCP_PUBLIC_BASE_URL=http://localhost:4200
API_INTERNAL_BASE_URL=http://localhost:4100
MCP_INTERNAL_SERVICE_TOKEN=dev-only-mcp-internal-service-token-min-32-chars-05
FEATURE_MCP_WRITES=false                      # false in Phase 1 (read-only); true in Phase 2+
OAUTH_ENABLED=false                           # false in Phase 1 (PAT only); true in Phase 2+
OAUTH_ISSUER=http://localhost:4200            # Phase 2+ OAuth 2.1 issuer (https://mcp.sellox.app)

# --- Phase 2 Integrations (Payments & Masked Calls) ---
PAYMENT_PROVIDER=mock                         # mock (dev/CI) | razorpay (Phase 2+)
PAYMENT_KEY_ID=
PAYMENT_KEY_SECRET=
PAYMENT_WEBHOOK_SECRET=dev-only-webhook-secret-min-32-chars
MASKED_CALL_PROVIDER=mock                     # mock | exotel (Phase 2+)
MASKED_CALL_API_KEY=

# --- Observability & Statutory Compliance ---
SENTRY_DSN=
OTEL_EXPORTER_OTLP_ENDPOINT=                  # e.g. http://localhost:4318 (empty disables OTLP export)
OTEL_SERVICE_NAME=sellox-local
METRICS_AUTH_TOKEN=dev-only-metrics-scrape-token-32-chars
GRIEVANCE_OFFICER_NAME=Sell-Ox Grievance Officer
GRIEVANCE_OFFICER_EMAIL=grievance@sellox.app
```

#### Flutter App Flavor Env File (`app/env/dev.json`, committed template; secrets omitted)

Per `07 §10.2`, mobile builds inject compile-time constants via `--dart-define-from-file`:

```json
// app/env/dev.json (use http://localhost:4100 for iOS Simulator / physical adb reverse)
{
  "ENV": "development",
  "API_BASE_URL": "http://10.0.2.2:4100/v1",
  "RT_BASE_URL": "http://10.0.2.2:4100",
  "MCP_PUBLIC_BASE_URL": "http://10.0.2.2:4200/mcp",
  "MAP_TILE_URL_TEMPLATE": "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  "MAP_DARK_TILE_URL_TEMPLATE": "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  "GOOGLE_SERVER_CLIENT_ID": "dev-web-client-id.apps.googleusercontent.com",
  "SENTRY_DSN": ""
}
```

### 2.4 One-Command Local Bootstrap (`pnpm bootstrap` / `tooling/scripts/bootstrap.sh`)

```bash
#!/usr/bin/env bash
# tooling/scripts/bootstrap.sh — Idempotent local developer environment setup
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

echo "[1/7] Preparing .env if absent..."
[ -f .env ] || cp .env.example .env
set -a && source .env && set +a

echo "[2/7] Installing workspace Node dependencies..."
pnpm install --frozen-lockfile

echo "[3/7] Starting Docker infrastructure (Postgres+PostGIS+pgvector, Redis, MinIO)..."
docker compose -f infra/docker/docker-compose.yml up -d --build

echo "[4/7] Waiting for Postgres & Redis healthchecks..."
until docker compose -f infra/docker/docker-compose.yml ps --status healthy | grep -q "sellox-postgres"; do
  sleep 2
done
until docker compose -f infra/docker/docker-compose.yml ps --status healthy | grep -q "sellox-redis"; do
  sleep 1
done

echo "[5/7] Building contracts & generating Prisma client..."
pnpm --filter @sellox/contracts build
pnpm --filter @sellox/db exec prisma generate

echo "[6/7] Applying SQL/Prisma migrations & seeding Kerala catalog (300+ listings)..."
DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma migrate deploy
DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma db seed

echo "[7/7] Bootstrapping Flutter app (if Flutter SDK present)..."
if command -v flutter >/dev/null 2>&1; then
  (cd app && flutter pub get && flutter gen-l10n && dart run build_runner build --delete-conflicting-outputs)
fi

echo ""
echo "Bootstrap complete! Run:"
echo "  Backend (API :4100, MCP :4200, Workers): pnpm dev"
echo "  Flutter Android Emulator: cd app && flutter run --flavor dev --dart-define-from-file=env/dev.json"
```

**Manual step-by-step quickstart (`README.md` / root `package.json` aliases):**

```bash
pnpm install
docker compose -f infra/docker/docker-compose.yml up -d
pnpm db:migrate          # DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma migrate deploy
pnpm db:seed             # DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma db seed
pnpm dev                 # Starts api (:4100), mcp (:4200), workers (background) via Turborepo
cd app && flutter run --flavor dev --dart-define-from-file=env/dev.json
```

*(For physical Android devices connected over USB, run `adb reverse tcp:4100 tcp:4100 && adb reverse tcp:4200 tcp:4200 && adb reverse tcp:9000 tcp:9000` and override `API_BASE_URL=http://localhost:4100/v1`.)*

---

## 3. Turborepo, pnpm & Flutter Workspace Pipeline

### 3.1 `pnpm-workspace.yaml`

Per `00 §3` and `02 §3`, deployable services sit at repository root (`api/`, `workers/`, `mcp/`, `admin/`) alongside shared packages (`packages/*`), while `app/` stays outside pnpm:

```yaml
# pnpm-workspace.yaml
packages:
  - "api"
  - "workers"
  - "mcp"
  - "admin"
  - "packages/*"
```

### 3.2 `turbo.json` Task DAG & Caching Rules

The dependency chain follows `02 §3`: `config` → `contracts` (`build` + `openapi:generate`) → `db` (`generate` + `build`) & `intelligence` (`build`) → `domain` (`build`) → `api` / `workers` / `mcp` / `admin` (`build`, `typecheck`, `lint`, `test`).

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["tsconfig.base.json", "tooling/eslint/**", ".env*"],
  "globalEnv": ["NODE_ENV", "CI"],
  "tasks": {
    "codegen": {
      "dependsOn": ["^codegen", "^build"],
      "inputs": ["src/**/*.ts", "package.json", "tsconfig.json"],
      "outputs": ["dist/**", "openapi.json"]
    },
    "generate": {
      "dependsOn": ["@sellox/contracts#build", "@sellox/contracts#codegen", "@sellox/config#build"],
      "inputs": ["prisma/schema.prisma", "prisma/migrations/**"],
      "outputs": ["node_modules/.prisma/**", "src/generated/**"]
    },
    "build": {
      "dependsOn": ["^build", "^codegen", "^generate"],
      "inputs": ["src/**", "package.json", "tsconfig.json", "next.config.*"],
      "outputs": ["dist/**", ".next/**", "!.next/cache/**", "openapi.json"]
    },
    "typecheck": {
      "dependsOn": ["^build", "^codegen", "^generate"],
      "inputs": ["src/**", "test/**", "tsconfig.json"],
      "outputs": []
    },
    "lint": {
      "dependsOn": ["^build"],
      "inputs": ["src/**", "test/**", ".eslintrc*", "eslint.config.*"],
      "outputs": []
    },
    "test": {
      "dependsOn": ["^build", "^codegen", "^generate"],
      "inputs": ["src/**", "test/**", "vitest.config.*"],
      "env": [
        "DATABASE_URL",
        "DIRECT_URL",
        "REDIS_URL",
        "S3_*",
        "AI_PROVIDER",
        "OTP_PROVIDER",
        "OTP_BYPASS_TEST_CODE",
        "FCM_MODE",
        "MOCK_AI_FAULT",
        "LOCATION_FUZZ_SECRET",
        "JWT_ACCESS_SECRET",
        "JWT_REFRESH_PEPPER"
      ],
      "outputs": ["coverage/**"]
    },
    "test:cov": {
      "dependsOn": ["^build", "^codegen", "^generate"],
      "inputs": ["src/**", "test/**", "vitest.config.*"],
      "env": [
        "DATABASE_URL",
        "DIRECT_URL",
        "REDIS_URL",
        "S3_*",
        "AI_PROVIDER",
        "OTP_PROVIDER",
        "OTP_BYPASS_TEST_CODE",
        "FCM_MODE",
        "MOCK_AI_FAULT",
        "LOCATION_FUZZ_SECRET",
        "JWT_ACCESS_SECRET",
        "JWT_REFRESH_PEPPER"
      ],
      "outputs": ["coverage/**"]
    },
    "dev": {
      "dependsOn": ["@sellox/contracts#build", "@sellox/db#generate"],
      "cache": false,
      "persistent": true
    }
  }
}
```

**Caching & Remote Cache Policy:**
- **Local Cache:** Enabled by default under `.turbo/`. Deterministic outputs (`dist/**`, `openapi.json`, `coverage/**`) invalidate automatically when upstream Zod contracts or `schema.prisma` change.
- **Optional Turborepo Remote Cache (CI Acceleration):** Set GitHub repository secret `TURBO_TOKEN` and variable `TURBO_TEAM` (Vercel Remote Cache or self-hosted `ducktors/turborepo-remote-cache` backed by Cloudflare R2). PR builds skip rebuilding untouched `@sellox/*` packages via `pnpm turbo run typecheck lint test --affected` (or `--filter=...[origin/main]`).

### 3.3 Flutter & Contract-to-Dart Pipeline Integration

Because `app/` sits outside pnpm (`00 D-19`), a root `Makefile` and `package.json` scripts bridge TypeScript contracts to Flutter cleanly:

```makefile
# Makefile (root orchestration bridging pnpm/Turbo + Flutter)
.PHONY: contracts-sync flutter-gen flutter-verify

contracts-sync:
	pnpm --filter @sellox/contracts build
	pnpm --filter @sellox/api openapi:generate
	pnpm --filter @sellox/contracts codegen:dart
	cd app && flutter pub get && flutter gen-l10n && dart run build_runner build --delete-conflicting-outputs

flutter-gen:
	cd app && flutter pub get && flutter gen-l10n && dart run build_runner build --delete-conflicting-outputs

flutter-verify:
	cd app && flutter analyze --fatal-infos && \
	  flutter test --coverage && \
	  flutter test test/contracts/openapi_contract_test.dart && \
	  flutter test test/goldens/
```

*(Note: `packages/contracts#codegen:dart` executes `tooling/scripts/gen-dart-contracts.ts`, emitting deterministic `freezed` DTOs and `@JsonValue('UPPER_CASE')` enums under `app/lib/core/api/generated/` so `dart run build_runner` and `openapi_contract_test.dart` verify 100% parity with `packages/contracts/openapi.json`.)*

---

## 4. GitHub Actions CI/CD Workflows (`.github/workflows/`)

### 4.1 Workflow Architecture & Alignment with `12 §9.2`

To satisfy every blocking gate in [12_TESTING_QA_STRATEGY.md §9.2](./12_TESTING_QA_STRATEGY.md#92-ci-pipeline-gate-matrix-githubworkflows), CI/CD consists of:
1. **`ci-pr.yml`:** Pull Request gate combining affected Turborepo TS checks (with Postgres 16 + PostGIS + `pgvector`, Redis 7 `noeviction`, and MinIO service containers), OpenAPI diff + Dart codegen freshness guard, Flutter analyze/unit/widget/golden tests, MCP tool/prompt-injection evals (`AI_PROVIDER=mock`), secret scanning (`gitleaks`), and an optional ephemeral Neon PR schema dry-run branch (`pr-<number>`). *(Teams preferring separate GitHub status-check names may split its independent jobs into `ci-pr-ts.yml`, `ci-contracts.yml`, and `ci-flutter.yml` as catalogued in `12 §9.2`.)*
2. **`cd-staging.yml`:** Runs on push to `main`. Migrates Neon `staging` branch (`DIRECT_URL`), builds & pushes multi-arch/amd64 container images to GHCR, triggers Render staging deploy hooks, waits for `/readyz`, and runs HTTP + MCP smoke tests.
3. **`cd-production.yml`:** Triggered manually (`workflow_dispatch`) or on semantic release tag `v*` with GitHub Environment protection (`production` manual reviewer required). Captures/verifies Neon backup snapshot, runs zero-downtime migration check + apply, triggers rolling Render production deploy + canary health verify, and runs the Flutter release pipeline (Play Internal Track / TestFlight via Fastlane, optional Shorebird OTA patch for Dart-only hotfixes, and Sentry symbol upload).
4. **Nightly & Milestone Gates (`ci-nightly-e2e-eval.yml` & `release-gate.yml`):** Defined in `12 §9.2` for full Docker Compose Patrol E2E (`J-01`–`J-22`), live staging Gemini evals, `k6` load benchmarks (`L-01`–`L-04`), and phase sign-off.

### 4.2 `.github/workflows/ci-pr.yml`

```yaml
# .github/workflows/ci-pr.yml
name: CI — PR Verification Gate

on:
  pull_request:
    branches: [main]

concurrency:
  group: ci-pr-${{ github.event.pull_request.number }}
  cancel-in-progress: true

env:
  NODE_VERSION: "22"
  PNPM_VERSION: "9"
  FLUTTER_VERSION: "3.27.4" # Pin stable channel matching project SDK

jobs:
  detect-changes:
    runs-on: ubuntu-latest
    outputs:
      ts: ${{ steps.filter.outputs.ts }}
      contracts: ${{ steps.filter.outputs.contracts }}
      flutter: ${{ steps.filter.outputs.flutter }}
      db: ${{ steps.filter.outputs.db }}
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: dorny/paths-filter@v3
        id: filter
        with:
          filters: |
            ts:
              - 'api/**'
              - 'workers/**'
              - 'mcp/**'
              - 'admin/**'
              - 'packages/**'
              - 'tooling/**'
              - 'package.json'
              - 'pnpm-lock.yaml'
              - 'turbo.json'
            contracts:
              - 'packages/contracts/**'
              - 'api/src/**'
              - 'app/lib/core/api/**'
            flutter:
              - 'app/**'
              - 'packages/contracts/**'
            db:
              - 'packages/db/**'
              - 'infra/docker/postgres/**'

  security-scan:
    name: Secret & Supply-Chain Scan
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
      - uses: pnpm/action-setup@v4
        with:
          version: ${{ env.PNPM_VERSION }}
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: pnpm
      - run: pnpm audit --audit-level=high

  ts-workspace-and-integration:
    name: TS Lint, Typecheck, Unit, Integration & MCP Evals
    needs: detect-changes
    if: needs.detect-changes.outputs.ts == 'true'
    runs-on: ubuntu-latest
    env:
      NODE_ENV: test
      DATABASE_URL: postgresql://sellox:sellox_test_password@localhost:5434/sellox_test?schema=public
      DIRECT_URL: postgresql://sellox:sellox_test_password@localhost:5434/sellox_test?schema=public
      REDIS_URL: redis://localhost:6381
      S3_ENDPOINT: http://localhost:9002
      S3_REGION: us-east-1
      S3_BUCKET: sellox-media-test
      S3_ACCESS_KEY_ID: selloxminio
      S3_SECRET_ACCESS_KEY: selloxminiosecret123
      S3_FORCE_PATH_STYLE: "true"
      CDN_BASE_URL: http://localhost:9002/sellox-media-test
      AI_PROVIDER: mock
      OTP_PROVIDER: console
      OTP_BYPASS_TEST_CODE: "123456"
      FCM_MODE: mock
      PAYMENT_PROVIDER: mock
      JWT_ACCESS_SECRET: ci-test-access-secret-minimum-32-chars-long-001
      JWT_REFRESH_PEPPER: ci-test-refresh-pepper-minimum-32-chars-long-002
      LOCATION_FUZZ_SECRET: ci-test-fuzz-secret-minimum-32-chars-long-003
      IDENTITY_BAN_PEPPER: ci-test-ban-pepper-minimum-32-chars-long-004
      MCP_INTERNAL_SERVICE_TOKEN: ci-test-mcp-internal-minimum-32-chars-005
      API_INTERNAL_BASE_URL: http://127.0.0.1:4100
      MCP_PUBLIC_BASE_URL: http://127.0.0.1:4200
      FEATURE_MCP_WRITES: "false"
      TURBO_TOKEN: ${{ secrets.TURBO_TOKEN }}
      TURBO_TEAM: ${{ vars.TURBO_TEAM }}
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: pnpm/action-setup@v4
        with:
          version: ${{ env.PNPM_VERSION }}
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - name: Boot Postgres 16 (PostGIS+pgvector), Redis 7 (noeviction) & MinIO test stack
        run: |
          docker compose -f infra/docker/docker-compose.test.yml up -d --build --wait
      - name: Generate Prisma client & run migrations + seed
        run: |
          pnpm --filter @sellox/contracts build
          pnpm --filter @sellox/db exec prisma generate
          DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma migrate deploy
          DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma db seed
      - name: Affected Turborepo lint, typecheck, build & tests
        run: |
          pnpm turbo run lint typecheck build --filter=...[origin/main]
          pnpm turbo run test:cov --filter=...[origin/main]
      - name: MCP tool-selection & prompt-injection evals (AI_PROVIDER=mock)
        run: |
          pnpm --filter @sellox/intelligence test:evals
          pnpm --filter @sellox/mcp test:evals
      - name: Teardown test containers
        if: always()
        run: docker compose -f infra/docker/docker-compose.test.yml down -v

  neon-preview-branch:
    name: Neon Ephemeral PR Migration Dry-Run
    needs: detect-changes
    if: needs.detect-changes.outputs.db == 'true' && vars.NEON_PROJECT_ID != ''
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: neondatabase/create-branch-action@v6
        id: create-branch
        with:
          project_id: ${{ vars.NEON_PROJECT_ID }}
          parent_id: ${{ vars.NEON_STAGING_BRANCH_ID }}
          branch_name: pr-${{ github.event.pull_request.number }}
          expires_at: ${{ fromJSON('""') }} # Or set +48h ISO timestamp via script / API
          api_key: ${{ secrets.NEON_API_KEY }}
      - uses: pnpm/action-setup@v4
        with:
          version: ${{ env.PNPM_VERSION }}
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - name: Verify Prisma migrate deploy on Neon preview branch
        env:
          DIRECT_URL: ${{ steps.create-branch.outputs.db_url }}
          DATABASE_URL: ${{ steps.create-branch.outputs.db_url }}
        run: |
          pnpm --filter @sellox/db exec prisma generate
          pnpm --filter @sellox/db exec prisma migrate deploy
          pnpm --filter @sellox/db test
      - name: Cleanup Neon PR branch on failure or completion
        if: always()
        uses: neondatabase/delete-branch-action@v3
        with:
          project_id: ${{ vars.NEON_PROJECT_ID }}
          branch: pr-${{ github.event.pull_request.number }}
          api_key: ${{ secrets.NEON_API_KEY }}

  contract-and-codegen-guard:
    name: OpenAPI Diff & Dart Codegen Freshness Guard
    needs: detect-changes
    if: needs.detect-changes.outputs.contracts == 'true' || needs.detect-changes.outputs.flutter == 'true'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: pnpm/action-setup@v4
        with:
          version: ${{ env.PNPM_VERSION }}
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: pnpm
      - uses: subosito/flutter-action@v2
        with:
          flutter-version: ${{ env.FLUTTER_VERSION }}
          channel: stable
          cache: true
      - run: pnpm install --frozen-lockfile
      - name: Regenerate OpenAPI & Dart freezed contracts
        run: |
          pnpm --filter @sellox/contracts build
          pnpm --filter @sellox/db exec prisma generate
          pnpm --filter @sellox/api openapi:generate
          pnpm --filter @sellox/contracts codegen:dart
          cd app && flutter pub get && flutter gen-l10n && dart run build_runner build --delete-conflicting-outputs
      - name: Fail on uncommitted contract or generated Dart drift
        run: |
          git diff --exit-code packages/contracts/openapi.json app/lib/core/api/generated/
      - name: Check breaking OpenAPI changes against main (oasdiff)
        uses: oasdiff/oasdiff-action/breaking@main
        with:
          base: origin/main:packages/contracts/openapi.json
          revision: packages/contracts/openapi.json
          fail-on-diff: "true"

  flutter-ci:
    name: Flutter Analyze, Unit, Widget, Contract & Golden Tests
    needs: [detect-changes, contract-and-codegen-guard]
    if: always() && (needs.detect-changes.outputs.flutter == 'true') && (needs.contract-and-codegen-guard.result == 'success' || needs.contract-and-codegen-guard.result == 'skipped')
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: subosito/flutter-action@v2
        with:
          flutter-version: ${{ env.FLUTTER_VERSION }}
          channel: stable
          cache: true
      - name: Flutter pub get, l10n & static analysis
        working-directory: app
        run: |
          flutter pub get
          flutter gen-l10n
          flutter analyze --fatal-infos --fatal-warnings
      - name: Run unit, widget, contract & golden suites
        working-directory: app
        run: |
          flutter test --coverage test/unit/ test/widget/ test/contracts/openapi_contract_test.dart
          flutter test --update-goldens=false test/goldens/
      - name: Upload golden diff failures (if any)
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: flutter-golden-failures
          path: app/test/goldens/**/failures/*.png
```

### 4.3 `.github/workflows/cd-staging.yml`

```yaml
# .github/workflows/cd-staging.yml
name: CD — Deploy Staging (Singapore)

on:
  push:
    branches: [main]

concurrency:
  group: cd-staging
  cancel-in-progress: false # Never cancel mid-migration

env:
  REGISTRY: ghcr.io
  IMAGE_PREFIX: ghcr.io/${{ github.repository_owner }}/sellox

jobs:
  migrate-staging-db:
    name: Migrate Neon Staging Branch
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: "9"
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - name: Apply Prisma + SQL migrations over DIRECT_URL
        env:
          DATABASE_URL: ${{ secrets.STAGING_DIRECT_URL }}
          DIRECT_URL: ${{ secrets.STAGING_DIRECT_URL }}
        run: |
          pnpm --filter @sellox/contracts build
          pnpm --filter @sellox/db exec prisma generate
          pnpm --filter @sellox/db exec prisma migrate deploy
          pnpm --filter @sellox/db exec prisma migrate status

  build-and-push-images:
    name: Build & Push Docker Images (api, workers, mcp)
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    strategy:
      matrix:
        service: [api, workers, mcp]
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v6
        with:
          context: .
          file: infra/docker/node.Dockerfile
          build-args: |
            SERVICE=${{ matrix.service }}
            PACKAGE_NAME=@sellox/${{ matrix.service }}
          push: true
          tags: |
            ${{ env.IMAGE_PREFIX }}-${{ matrix.service }}:staging
            ${{ env.IMAGE_PREFIX }}-${{ matrix.service }}:${{ github.sha }}
          cache-from: type=gha,scope=${{ matrix.service }}
          cache-to: type=gha,mode=max,scope=${{ matrix.service }}

  deploy-render-staging:
    name: Trigger Render Staging Deploys & Smoke Verify
    needs: [migrate-staging-db, build-and-push-images]
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - name: Trigger Render staging deploy hooks (API, Workers, MCP)
        run: |
          curl -fsSL -X POST "${{ secrets.RENDER_STAGING_DEPLOY_HOOK_API }}"
          curl -fsSL -X POST "${{ secrets.RENDER_STAGING_DEPLOY_HOOK_WORKERS }}"
          curl -fsSL -X POST "${{ secrets.RENDER_STAGING_DEPLOY_HOOK_MCP }}"

      - name: Wait for staging API & MCP /readyz (max 5 min)
        run: |
          for i in $(seq 1 30); do
            API_OK=$(curl -s -o /dev/null -w "%{http_code}" https://api-staging.sellox.app/readyz || true)
            MCP_OK=$(curl -s -o /dev/null -w "%{http_code}" https://mcp-staging.sellox.app/readyz || true)
            echo "Attempt $i: API=$API_OK MCP=$MCP_OK"
            if [ "$API_OK" = "200" ] && [ "$MCP_OK" = "200" ]; then
              break
            fi
            sleep 10
          done
          [ "$API_OK" = "200" ] && [ "$MCP_OK" = "200" ]

      - name: Run Staging Smoke Tests (/health, /readyz, /v1/modes, MCP tools/list)
        run: |
          curl -fsSL https://api-staging.sellox.app/health | jq -e '.data.status == "ok"'
          curl -fsSL https://api-staging.sellox.app/readyz | jq -e '.data.status == "ready"'
          curl -fsSL https://api-staging.sellox.app/v1/modes | jq -e '.data | length >= 6'
          curl -fsSL -X POST https://mcp-staging.sellox.app/mcp \
            -H 'Content-Type: application/json' \
            -H 'Accept: application/json, text/event-stream' \
            -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' \
            | jq -e '.result.tools | map(.name) | index("search_listings") != null'
```

### 4.4 `.github/workflows/cd-production.yml`

```yaml
# .github/workflows/cd-production.yml
name: CD — Deploy Production & Mobile Release

on:
  push:
    tags:
      - "v[0-9]+.[0-9]+.[0-9]+"
  workflow_dispatch:
    inputs:
      release_tag:
        description: "Git tag or commit SHA to promote (e.g. v1.0.0)"
        required: true
      mobile_release_mode:
        description: "Mobile release channel"
        type: choice
        default: none
        options: [none, store_internal_testflight, shorebird_ota_patch]

concurrency:
  group: cd-production
  cancel-in-progress: false

env:
  IMAGE_PREFIX: ghcr.io/${{ github.repository_owner }}/sellox

jobs:
  pre-deploy-backup-and-migrate:
    name: Neon Snapshot Check & Zero-Downtime Migration
    runs-on: ubuntu-latest
    environment: production # Requires manual reviewer approval in GitHub Settings
    outputs:
      target_sha: ${{ steps.resolve.outputs.sha }}
      release_version: ${{ steps.resolve.outputs.version }}
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.inputs.release_tag || github.ref }}
      - name: Resolve exact release SHA & version
        id: resolve
        run: |
          echo "sha=$(git rev-parse HEAD)" >> "$GITHUB_OUTPUT"
          REL="${{ github.event.inputs.release_tag || github.ref_name }}"
          echo "version=${REL#v}" >> "$GITHUB_OUTPUT"
      - name: Create pre-release Neon safety branch/snapshot before DDL
        env:
          NEON_API_KEY: ${{ secrets.NEON_API_KEY }}
          PROJECT_ID: ${{ vars.NEON_PROJECT_ID }}
          MAIN_BRANCH_ID: ${{ vars.NEON_MAIN_BRANCH_ID }}
        run: |
          SNAP_NAME="pre-deploy-${GITHUB_RUN_NUMBER}-$(date -u +%Y%m%d%H%M%S)"
          curl -fsSL -X POST "https://console.neon.tech/api/v2/projects/${PROJECT_ID}/branches" \
            -H "Authorization: Bearer ${NEON_API_KEY}" \
            -H "Content-Type: application/json" \
            -d "{\"branch\":{\"parent_id\":\"${MAIN_BRANCH_ID}\",\"name\":\"${SNAP_NAME}\"}}" \
            | jq -e '.branch.id != null'
          echo "Pre-deploy Neon safety branch ${SNAP_NAME} created."
      - uses: pnpm/action-setup@v4
        with:
          version: "9"
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - name: Verify migration safety & run prisma migrate deploy (Expand/Contract)
        env:
          DATABASE_URL: ${{ secrets.PROD_DIRECT_URL }}
          DIRECT_URL: ${{ secrets.PROD_DIRECT_URL }}
        run: |
          pnpm --filter @sellox/contracts build
          pnpm --filter @sellox/db exec prisma generate
          # Fail fast if any pending migration violates lock_timeout or contains destructive DROP INDEX idx_*
          pnpm --filter @sellox/db exec tsx ../../tooling/scripts/check-migration-safety.ts
          PGOPTIONS="-c lock_timeout=2000 -c statement_timeout=30000" \
            pnpm --filter @sellox/db exec prisma migrate deploy

  rolling-render-deploy:
    name: Rolling Production Render Deploy & Canary Health Verify
    needs: pre-deploy-backup-and-migrate
    runs-on: ubuntu-latest
    environment: production
    permissions:
      contents: read
      packages: write
    steps:
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - name: Promote verified SHA images to :production tag (manifest re-tag)
        run: |
          TARGET_SHA="${{ needs.pre-deploy-backup-and-migrate.outputs.target_sha }}"
          for svc in api workers mcp; do
            docker buildx imagetools create \
              -t "${{ env.IMAGE_PREFIX }}-${svc}:production" \
              "${{ env.IMAGE_PREFIX }}-${svc}:${TARGET_SHA}"
          done
      - name: Trigger Render rolling deploy (Workers first, then API, then MCP)
        run: |
          curl -fsSL -X POST "${{ secrets.RENDER_PROD_DEPLOY_HOOK_WORKERS }}"
          sleep 15
          curl -fsSL -X POST "${{ secrets.RENDER_PROD_DEPLOY_HOOK_API }}"
          curl -fsSL -X POST "${{ secrets.RENDER_PROD_DEPLOY_HOOK_MCP }}"
      - name: Canary health & contract verification (60s sustained probe)
        run: |
          for attempt in $(seq 1 24); do
            STATUS_API=$(curl -s -o /dev/null -w "%{http_code}" https://api.sellox.app/readyz || true)
            STATUS_MCP=$(curl -s -o /dev/null -w "%{http_code}" https://mcp.sellox.app/readyz || true)
            if [ "$STATUS_API" = "200" ] && [ "$STATUS_MCP" = "200" ]; then
              break
            fi
            sleep 10
          done
          [ "$STATUS_API" = "200" ] && [ "$STATUS_MCP" = "200" ]
          # Verify critical read & meta endpoints + Sentry release registration
          for i in $(seq 1 6); do
            curl -fsSL https://api.sellox.app/v1/meta/version | jq -e '.data.map.tileUrl != null'
            curl -fsSL https://api.sellox.app/v1/modes | jq -e '.data | length >= 6'
            sleep 10
          done

  flutter-android-release:
    name: Flutter Android (Play Internal / Shorebird / Sentry Symbols)
    needs: rolling-render-deploy
    if: github.event.inputs.mobile_release_mode != 'none' || startsWith(github.ref, 'refs/tags/v')
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.inputs.release_tag || github.ref }}
      - uses: subosito/flutter-action@v2
        with:
          flutter-version: "3.27.4"
          channel: stable
          cache: true
      - uses: ruby/setup-ruby@v1
        with:
          ruby-version: "3.3"
          bundler-cache: true
          working-directory: app/android
      - name: Decode Play Store keystore & prod env
        run: |
          echo "${{ secrets.ANDROID_KEYSTORE_BASE64 }}" | base64 -d > app/android/upload-keystore.jks
          echo "${{ secrets.PLAY_SERVICE_ACCOUNT_JSON }}" > /tmp/play-sa.json
          echo "${{ secrets.FLUTTER_PROD_ENV_JSON }}" > app/env/prod.json
      - name: Build AppBundle (obfuscated + split debug symbols) or Shorebird Patch
        working-directory: app
        run: |
          flutter pub get && flutter gen-l10n
          if [ "${{ github.event.inputs.mobile_release_mode }}" = "shorebird_ota_patch" ]; then
            curl --proto '=https' --tlsv1.2 https://raw.githubusercontent.com/shorebirdtech/install/main/install.sh -sSf | bash
            shorebird patch android --release-version="${{ needs.pre-deploy-backup-and-migrate.outputs.release_version }}" -- --dart-define-from-file=env/prod.json
          else
            flutter build appbundle --release --flavor prod \
              --dart-define-from-file=env/prod.json \
              --obfuscate --split-debug-info=build/symbols/android
            flutter build apk --release --split-per-abi --flavor prod --dart-define-from-file=env/prod.json
            ls -lh build/app/outputs/flutter-apk/*.apk
          fi
      - name: Upload Android symbols to Sentry & push AAB to Play Internal Track (Fastlane)
        if: github.event.inputs.mobile_release_mode != 'shorebird_ota_patch'
        env:
          SENTRY_AUTH_TOKEN: ${{ secrets.SENTRY_AUTH_TOKEN }}
          SENTRY_ORG: sellox
          SENTRY_PROJECT: sellox-flutter
          SUPPLY_JSON_KEY: /tmp/play-sa.json
        run: |
          sentry-cli debug-files upload app/build/symbols/android
          cd app/android && bundle exec fastlane internal

  flutter-ios-release:
    name: Flutter iOS (TestFlight / Sentry Symbols)
    needs: rolling-render-deploy
    if: (github.event.inputs.mobile_release_mode == 'store_internal_testflight') || startsWith(github.ref, 'refs/tags/v')
    runs-on: macos-14
    environment: production
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.inputs.release_tag || github.ref }}
      - uses: subosito/flutter-action@v2
        with:
          flutter-version: "3.27.4"
          channel: stable
          cache: true
      - uses: ruby/setup-ruby@v1
        with:
          ruby-version: "3.3"
          bundler-cache: true
          working-directory: app/ios
      - name: Build IPA & Upload to TestFlight via Fastlane Match/Pilot
        env:
          APP_STORE_CONNECT_API_KEY_B64: ${{ secrets.ASC_API_KEY_B64 }}
          MATCH_PASSWORD: ${{ secrets.IOS_MATCH_PASSWORD }}
          SENTRY_AUTH_TOKEN: ${{ secrets.SENTRY_AUTH_TOKEN }}
        run: |
          echo "${{ secrets.FLUTTER_PROD_ENV_JSON }}" > app/env/prod.json
          cd app
          flutter pub get && flutter gen-l10n
          flutter build ipa --release --flavor prod \
            --dart-define-from-file=env/prod.json \
            --obfuscate --split-debug-info=build/symbols/ios \
            --export-options-plist=ios/ExportOptions.plist
          sentry-cli debug-files upload build/symbols/ios
          cd ios && bundle exec fastlane beta
```

**Shorebird OTA Governance Rule:** Shorebird patches (`shorebird_ota_patch`) are permitted **strictly** for Dart-only UI/bugfixes where zero native Android/iOS plugins (`pubspec.lock`), zero `AndroidManifest.xml`/`Info.plist` permissions, zero ARB asset additions, and zero breaking API contracts changed. Any binary/native/asset change requires a full Play Internal + TestFlight Fastlane release.

---

## 5. Cloud Infrastructure & Render Blueprint (`infra/render.yaml`)

### 5.1 Multi-Stage Pruned Container Build (`infra/docker/node.Dockerfile`)

A single parameterized multi-stage Dockerfile builds `sellox-api`, `sellox-workers`, or `sellox-mcp` cleanly using `turbo prune`, preserving `sharp`/`libvips` native binaries in `workers/` and Prisma's Linux OpenSSL engine across all services:

```dockerfile
# infra/docker/node.Dockerfile
ARG NODE_VERSION=22-bookworm-slim
FROM node:${NODE_VERSION} AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

FROM base AS pruner
ARG PACKAGE_NAME
WORKDIR /app
COPY . .
RUN pnpm dlx turbo@2 prune "${PACKAGE_NAME}" --docker

FROM base AS builder
ARG PACKAGE_NAME
WORKDIR /app
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
RUN pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ .
RUN pnpm --filter @sellox/db exec prisma generate
RUN pnpm turbo run build --filter="${PACKAGE_NAME}"...

FROM base AS runner
ARG SERVICE
WORKDIR /app
ENV NODE_ENV=production
RUN groupadd --system --gid 1001 sellox && useradd --system --uid 1001 --gid sellox sellox
COPY --from=builder --chown=sellox:sellox /app .
USER sellox
WORKDIR /app/${SERVICE}
CMD ["node", "dist/server.js"]
```

### 5.2 Complete `infra/render.yaml` Blueprint (Singapore)

```yaml
# infra/render.yaml
# Sell-Ox Render Blueprint — Region: Singapore (00 D-28, 02 §7)
# Deploy: api, mcp, workers (Phase 3 adds admin)

envVarGroups:
  - name: sellox-shared-secrets
    envVars:
      - key: DATABASE_URL
        sync: false # Neon Singapore POOLED URL (?pgbouncer=true&connection_limit=10&pool_timeout=15&sslmode=require)
      - key: REDIS_URL
        sync: false # Upstash Singapore TLS URL (rediss://..., maxmemory-policy=noeviction)
      - key: JWT_ACCESS_SECRET
        generateValue: true
      - key: JWT_REFRESH_PEPPER
        generateValue: true
      - key: LOCATION_FUZZ_SECRET
        generateValue: true
      - key: IDENTITY_BAN_PEPPER
        generateValue: true
      - key: MCP_INTERNAL_SERVICE_TOKEN
        generateValue: true
      - key: S3_ENDPOINT
        sync: false # https://<account_id>.r2.cloudflarestorage.com
      - key: S3_REGION
        value: auto
      - key: S3_BUCKET
        sync: false # sellox-media-prod
      - key: S3_ACCESS_KEY_ID
        sync: false
      - key: S3_SECRET_ACCESS_KEY
        sync: false
      - key: S3_FORCE_PATH_STYLE
        value: "false"
      - key: CDN_BASE_URL
        value: https://cdn.sellox.app
      - key: GEMINI_API_KEY
        sync: false
      - key: OTP_PROVIDER
        value: msg91
      - key: OTP_PROVIDER_API_KEY
        sync: false
      - key: GOOGLE_OAUTH_CLIENT_IDS
        sync: false
      - key: FCM_MODE
        value: fcm
      - key: FCM_PROJECT_ID
        sync: false
      - key: FCM_CLIENT_EMAIL
        sync: false
      - key: FCM_PRIVATE_KEY
        sync: false
      - key: SENTRY_DSN
        sync: false
      - key: OTEL_EXPORTER_OTLP_ENDPOINT
        sync: false
      - key: METRICS_AUTH_TOKEN
        generateValue: true

  - name: sellox-prod-config
    envVars:
      - key: NODE_ENV
        value: production
      - key: LOG_LEVEL
        value: info
      - key: AI_PROVIDER
        value: gemini
      - key: EMBEDDING_DIM
        value: "768"
      - key: GEMINI_TEXT_MODEL
        value: gemini-2.5-flash
      - key: GEMINI_VISION_MODEL
        value: gemini-2.5-flash
      - key: GEMINI_EMBED_MODEL
        value: text-embedding-004
      - key: GEMINI_IMAGE_EMBED_MODEL
        value: multimodalembedding@001
      - key: MAP_TILE_URL
        sync: false
      - key: MAP_DARK_TILE_URL
        sync: false
      - key: MAP_TILE_ATTRIBUTION
        sync: false
      - key: ROUTING_BASE_URL
        sync: false
      - key: CORS_ALLOWED_ORIGINS
        value: https://admin.sellox.app,https://claude.ai,https://chatgpt.com,https://aistudio.google.com
      - key: FEATURE_MCP_WRITES
        value: "false" # Flip to "true" at Phase 2 launch
      - key: OAUTH_ENABLED
        value: "false" # Flip to "true" at Phase 2 launch
      - key: OAUTH_ISSUER
        value: https://mcp.sellox.app
      - key: MCP_PUBLIC_BASE_URL
        value: https://mcp.sellox.app
      - key: GRIEVANCE_OFFICER_NAME
        value: Sell-Ox Grievance Officer
      - key: GRIEVANCE_OFFICER_EMAIL
        value: grievance@sellox.app

services:
  # 1. Core API + Socket.IO /rt + /internal/mcp/*
  - type: web
    name: sellox-api
    runtime: image
    region: singapore
    plan: standard # Phase 0-1 pre-launch: starter; Public launch: standard (always-on, zero cold-start)
    image:
      url: ghcr.io/sellox/sellox-api:production
      creds:
        fromRegistry: ghcr-sellox
    dockerCommand: node dist/server.js
    healthCheckPath: /readyz
    autoDeploy: false # Managed by cd-production.yml after Neon migration + :production re-tag
    numInstances: 2 # Phase 2+ autoscaling below; Phase 1: 1-2 instances
    scaling:
      minInstances: 2
      maxInstances: 6
      targetMemoryPercent: 75
      targetCPUPercent: 70
    domains:
      - api.sellox.app
    envVars:
      - fromGroup: sellox-shared-secrets
      - fromGroup: sellox-prod-config
      - key: OTEL_SERVICE_NAME
        value: sellox-api
      - key: PORT
        value: "10000"
      - key: DB_POOL_LIMIT
        value: "10"

  # 2. Streamable HTTP MCP Server (/mcp, OAuth 2.1, PAT, Read Tools + Internal Bridge)
  - type: web
    name: sellox-mcp
    runtime: image
    region: singapore
    plan: standard # Phase 0-1 pre-launch: starter; Public launch: standard
    image:
      url: ghcr.io/sellox/sellox-mcp:production
      creds:
        fromRegistry: ghcr-sellox
    dockerCommand: node dist/server.js
    healthCheckPath: /readyz
    autoDeploy: false
    numInstances: 1
    scaling:
      minInstances: 1
      maxInstances: 4
      targetMemoryPercent: 75
      targetCPUPercent: 70
    domains:
      - mcp.sellox.app
    envVars:
      - fromGroup: sellox-shared-secrets
      - fromGroup: sellox-prod-config
      - key: OTEL_SERVICE_NAME
        value: sellox-mcp
      - key: PORT
        value: "10000"
      - key: DB_POOL_LIMIT
        value: "8"
      # Private Render VPC host:port — never traverses public internet or Cloudflare WAF
      - key: API_INTERNAL_BASE_URL
        fromService:
          type: web
          name: sellox-api
          property: hostport
        # Code prefixes http:// automatically if property hostport omits scheme

  # 3. BullMQ Background Workers & Singleton Job Schedulers (sharp, embeddings, alerts, expiry)
  - type: worker
    name: sellox-workers
    runtime: image
    region: singapore
    plan: standard # Minimum 2 GB RAM recommended when processing concurrent 15 MB sharp buffers
    image:
      url: ghcr.io/sellox/sellox-workers:production
      creds:
        fromRegistry: ghcr-sellox
    dockerCommand: node dist/main.js
    autoDeploy: false
    numInstances: 1 # Phase 2+: scale horizontally; Job Schedulers remain singleton in Redis
    envVars:
      - fromGroup: sellox-shared-secrets
      - fromGroup: sellox-prod-config
      - key: OTEL_SERVICE_NAME
        value: sellox-workers
      - key: DATABASE_URL
        sync: false # Override with ?pgbouncer=true&connection_limit=5&pool_timeout=20&sslmode=require
      - key: DB_POOL_LIMIT
        value: "5"

  # 4. Admin & Moderation Console (Phase 3, 00 D-10)
  # - type: web
  #   name: sellox-admin
  #   runtime: node
  #   region: singapore
  #   plan: starter
  #   buildCommand: pnpm install --frozen-lockfile && pnpm turbo run build --filter=@sellox/admin
  #   startCommand: pnpm --filter @sellox/admin start
  #   healthCheckPath: /api/health
  #   domains: [admin.sellox.app]
```

*(Note: Staging uses the identical blueprint structure with `:staging` image tags, `*-staging.sellox.app` domains, and `starter` plans. If building directly on Render instead of pulling prebuilt GHCR images from `cd-staging.yml`/`cd-production.yml`, switch `runtime: image` to `runtime: docker` with thin per-service wrapper Dockerfiles `infra/docker/{api,mcp,workers}.Dockerfile` passing `SERVICE` and `PACKAGE_NAME` defaults into `node.Dockerfile`.)*

#### Zero-Downtime Deploy & Probe Semantics (`/health` vs `/readyz`)

- **`GET /health` (`/healthz` alias):** Fast liveness check returning `200 OK` whenever the Node event loop responds (`04 §2.1`, `05 §2.1`). Used by external uptime monitors and quick container liveness.
- **`GET /readyz`:** Readiness probe executed with a `2,000 ms` total timeout (`04 §2.1`, `05 §2.1`).
  - **Hard dependencies:** PostgreSQL (`SELECT 1`) and Redis (`PING`). Failure returns `503 UPSTREAM_UNAVAILABLE` so Render blocks traffic cutover during a rolling deploy or takes a broken pod out of rotation.
  - **Soft/Degraded dependency on `sellox-api`:** R2 `HeadBucket` runs with a `1,500 ms` timeout; during rolling deploy smoke checks, CD verifies `data.checks.storage.ok === true`, while Render's runtime health probe distinguishes `storage` failures (`degraded` log + Sentry alert) from Postgres/Redis loss so a transient Cloudflare R2 API blip does not crash-loop healthy read/chat pods.
- **Graceful `SIGTERM` Drain:** On Render rolling replacement, Render sends `SIGTERM` and waits `30 s` before `SIGKILL`:
  - `sellox-api` stops accepting new HTTP requests (`fastify.close()`), notifies connected Socket.IO `/rt` sockets (`server:draining` hint so clients smoothly reconnect to new instances), flushes buffered telemetry/Sentry events, and disconnects Prisma + Redis.
  - `sellox-workers` invokes `worker.close()` across all 15 BullMQ queues (`04 §5.1`), waiting up to `25 s` for active `sharp` / Gemini / FCM jobs to finish cleanly before releasing locks.
  - `sellox-mcp` flushes the in-memory `McpAuditLog` batch buffer (`02 §4.3`, `05 §8.3`) to PostgreSQL and closes active SSE streams cleanly.

### 5.3 Neon PostgreSQL Architecture & Connection Math

- **Region & Extensions:** Dedicated Neon project `sellox` in `aws-ap-southeast-1` (Singapore). Extensions (`postgis`, `vector`, `pg_trgm`, `unaccent`, `citext`, `pgcrypto`) installed via `0000_extensions/migration.sql`.
- **Branch Hierarchy & PITR Retention:**
  - `main` (**Production**): Automated Point-in-Time Recovery (PITR) retention `7 days` (Neon Launch, Phase 0–1) → **`30 days`** (Neon Scale, Phase 2–3), plus pre-deploy snapshot branches retained `72 h` before `cd-production.yml` migrations.
  - `staging` (**Staging**): Persistent branch refreshed periodically from anonymized/sanitized schema + deterministic seed (`03 §9`).
  - `pr-<number>` (**Preview**): Ephemeral copy-on-write branches created in `ci-pr.yml` on DB PRs and deleted automatically on PR completion (`<= 48 h` max TTL).
- **Pooled vs Direct Endpoints:**
  - `DATABASE_URL` (`-pooler` hostname, `?pgbouncer=true&connection_limit=<N>&pool_timeout=15&sslmode=require`): Used by `api`, `mcp`, and `workers`.
  - `DIRECT_URL` (unpooled compute hostname, `?sslmode=require`): Used strictly by `prisma migrate deploy`, `prisma db seed`, concurrent HNSW index builds, and `pg_dump`.

#### Connection Limit Calculation (Avoiding Neon Exhaustion)

Neon PgBouncer supports up to `10,000` virtual client connections multiplexed onto the compute backend's `max_connections` (e.g., ~`104` on 0.25–1 CU, ~`450` on 2 CU, ~`1,700` on 4+ CU). Because transaction pooling releases a backend Postgres connection immediately between transactions, keeping each service's Prisma `connection_limit` tight prevents backend connection queueing:

| Service | Pool Limit / Pod | Phase 0–1 Max Pods | Phase 0–1 Client Pool Slots | Phase 2–3 Max Pods | Phase 2–3 Client Pool Slots | Notes |
|---|---:|---:|---:|---:|---:|---|
| `sellox-api` | `10` | `2` | `20` | `6` | `60` | Interactive REST + auth + chat |
| `sellox-mcp` | `8` | `2` | `16` | `4` | `32` | Heavy RRF search & `McpAuditLog` batch inserts |
| `sellox-workers` | `5` | `1` | `5` | `4` | `20` | Capped lower so batch jobs never starve API |
| `sellox-admin` (P3) | `0` | `0` | `0` | `2` | `0` | Calls `api/` `/v1/admin/*`; zero direct DB pools |
| **CI Migrations / Ops (`DIRECT_URL`)** | — | — | `5` reserved | — | `10` reserved | Short-lived CI deploy / `psql` triage |
| **Total Max Client Connections** | — | — | **`46`** | — | **`122`** | Safely within Neon Launch (1–2 CU) & Scale (2–4+ CU) |

### 5.4 Upstash Redis Architecture (`noeviction` Mandate)

- **Mandatory `maxmemory-policy = noeviction`:** BullMQ stores active job states, delayed sorted sets, Job Scheduler cron definitions, and Lua atomic locks in Redis. Any LRU/LFU eviction policy silently drops job state or locks, causing duplicate executions, stalled workers, and lost notifications (`02 ADR-008`, `02 §9 #5`).
- **Upstash TLS & `ioredis` Options:**
  - Connect over `rediss://` TLS with `maxRetriesPerRequest: null` and `enableReadyCheck: false` (`04 §5.1`).
  - Share connections carefully: each `api` instance uses 1 general client (rate limit, cache, idempotency, queue producers) + 2 `@socket.io/redis-adapter` pub/sub clients (`3` TCP sockets/pod). Each `workers` instance shares 1 QueueEvents/Emitter connection + BullMQ blocking worker connections.
- **Cache Key TTL Discipline (`02 §6.3`):** Every non-BullMQ key MUST carry an explicit finite TTL (`map:tile:*` `45s`, `auth:pat:*` `60s`, `listing:pub:*` `5m`, `nl:parse:*` `1h`, `cfg:*` `1h`, `intel:*` `6h`, `geo:loc:*` `24h`, `idem:*` `24h`) so memory never grows unboundedly under `noeviction`.
- **Phase 2–3 Split Option:** When cache footprint exceeds `50%` of the primary BullMQ Redis instance, provision a separate Upstash cache database (`REDIS_CACHE_URL` with `allkeys-lru` eviction) for `map:tile:*`, `listing:pub:*`, and `nl:parse:*`, keeping `REDIS_URL` (`noeviction`) dedicated to BullMQ, Socket.IO pub/sub, rate limits, and idempotency (`02 §7`).

### 5.5 Cloudflare R2 Storage, CDN, CORS & Lifecycle Policy

- **Bucket Isolation:** Separate buckets per environment: `sellox-media-staging` (`cdn-staging.sellox.app`) and `sellox-media-prod` (`cdn.sellox.app`).
- **Public CDN vs Signed Private Objects (`04 §3.3`, `02 §7`):**
  - **Public (`CDN_BASE_URL`):** Processed WebP variants (`listings/{listingId}/{mediaId}/thumb_320.webp`, `card_720.webp`, `full_1440.webp`, and P2 `video_720p.mp4` / `poster_720.webp`) are served via Cloudflare Custom Domain `cdn.sellox.app` with `Cache-Control: public, max-age=31536000, immutable`.
  - **Strictly Private (Blocked on CDN):** Raw seller uploads (`*/orig`, `uploads/*`, `raw/*`) and Phase 3 KYC documents (`private/verifications/*`) are **never** served through `cdn.sellox.app`. A Cloudflare WAF Custom Rule blocks `http.host eq "cdn.sellox.app" and (ends_with(http.request.uri.path, "/orig") or starts_with(http.request.uri.path, "/uploads/") or starts_with(http.request.uri.path, "/raw/") or starts_with(http.request.uri.path, "/private/"))` with HTTP `403`. Moderator review of `GOVT_ID` assets uses 60-second presigned `GetObject` URLs against the private R2 S3 API endpoint.
- **R2 Bucket CORS Policy (Direct Flutter & Admin Presigned `PUT`):**

```json
[
  {
    "AllowedOrigins": [
      "https://admin.sellox.app",
      "https://sellox.app",
      "capacitor://localhost",
      "http://localhost:*"
    ],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type", "Content-Length", "Content-MD5", "x-amz-*"],
    "ExposeHeaders": ["ETag", "x-amz-request-id"],
    "MaxAgeSeconds": 3600
  }
]
```

*(Note: Mobile Flutter `storageDio` (`07 §5.2`) strips `Authorization` and `X-Request-Id` before R2 `PUT` so SigV4 presign signatures match cleanly and preflights succeed if ever invoked from Flutter Web / Admin.)*

- **R2 Lifecycle Rules (Storage Cost & Orphan Protection):**

```json
{
  "Rules": [
    {
      "ID": "abort-incomplete-multipart-uploads",
      "Status": "Enabled",
      "Filter": { "Prefix": "" },
      "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 1 }
    },
    {
      "ID": "expire-ephemeral-visual-search-uploads",
      "Status": "Enabled",
      "Filter": { "Prefix": "searches/" },
      "Expiration": { "Days": 1 }
    },
    {
      "ID": "expire-raw-original-uploads-after-30d",
      "Status": "Enabled",
      "Filter": { "Prefix": "uploads/" },
      "Expiration": { "Days": 30 }
    }
  ]
}
```

*(Complemented by the `media.gc` BullMQ job every 6 hours (`04 §3.5`), which actively deletes abandoned `UPLOADING > 2 h` objects, `FAILED`/`REJECTED > 24 h`, and `listings/*/orig` keys after retention or immediate `CHAT`/`SEARCH` processing.)*

---

## 6. Observability, Alerting & Operational Runbooks

### 6.1 Structured Pino JSON Logs

`packages/config/src/logger.ts` builds a unified Pino JSON logger across `api`, `workers`, and `mcp`:

- **Standard Fields:** `time` (ISO UTC), `level`, `service` (`sellox-api` | `sellox-workers` | `sellox-mcp`), `env`, `requestId` (`req_<ulid>`), `traceId`, `spanId`, `actorId` (UUID only), `mcpClientId`, `queueName`, `jobId`, `durationMs`, `statusCode`.
- **Mandatory Redaction (`pino` `redact` paths):**
  `['req.headers.authorization', 'req.headers["x-internal-service-token"]', '*.otp', '*.otpCode', '*.token', '*.refreshToken', '*.accessToken', '*.phone', '*.phoneE164', '*.email', '*.secret', '*.password', '*.exactLocation', 'body.location']`.
- **Slow Query Logging:** `packages/db` logs SQL shape + duration whenever `durationMs >= DB_SLOW_QUERY_MS` (`200 ms`), **never** logging bound query parameters (`03 §7.2`).

### 6.2 OpenTelemetry Tracing & W3C `traceparent` Propagation

Distributed tracing (`@opentelemetry/sdk-node`, `@opentelemetry/auto-instrumentations-node`, `@prisma/instrumentation`, `@opentelemetry/exporter-trace-otlp-http`) propagates W3C `traceparent` end-to-end:

1. **Ingress (`api/` & `mcp/`):** Extracts incoming `traceparent` header (or starts a root span), tagging `sellox.request_id`, `sellox.mode`, and `http.route`.
2. **Service Bridge (`mcp/` → `api/`):** Outbound `POST /internal/mcp/*` requests inject active `traceparent` and `X-Request-Id` (`05 §3.2`).
3. **Async Queue Hop (`api/` → `BullMQ` → `workers/`):** Queue dispatchers inject `traceparent` into `job.data._otel.traceparent`. BullMQ workers extract that parent context on pickup so a single waterfall trace links `POST /v1/listings/:id/publish` → `listing.embed` → Gemini API → `listing_embeddings` upsert, and `alerts.match` → `notifications.push` → FCM.

### 6.3 Sentry Error Tracking & Prometheus `/metrics`

- **Sentry (`SENTRY_DSN`):**
  - Initialized in `api/`, `workers/`, `mcp/`, `admin/`, and `app/`.
  - All unhandled 500s, BullMQ DLQ exhaustions (`removeOnFail`), Gemini circuit-breaker trips, and mobile crashes carry `environment`, `release` (`git sha` / `vX.Y.Z`), `requestId`, `traceId`, `queueName`, and `mcpTool` tags.
  - Android & iOS debug symbols are uploaded automatically in `cd-production.yml` (`sentry-cli debug-files upload`).
- **Internal Prometheus Metrics (`GET /metrics`):**
  - Exposed by `api`, `mcp`, and a lightweight HTTP metrics listener inside `workers` (port `9090` / route `/metrics` protected by constant-time `Authorization: Bearer ${METRICS_AUTH_TOKEN}` — **never** publicly accessible without token).
  - **Core Metrics:**
    - `sellox_http_requests_total{service,route,method,status}` & `sellox_http_request_duration_seconds` (histogram for p50/p95/p99)
    - `sellox_db_pool_active_connections` & `sellox_db_slow_queries_total`
    - `sellox_bullmq_queue_waiting{queue}`, `sellox_bullmq_queue_failed_total{queue}`, `sellox_bullmq_job_duration_seconds{queue}`
    - `sellox_redis_memory_used_bytes` / `sellox_redis_memory_ratio`
    - `sellox_intel_requests_total{provider,method,status}` & `sellox_intel_circuit_state{state}` (`0=CLOSED, 1=HALF_OPEN, 2=OPEN`)
    - `sellox_mcp_tool_calls_total{tool,tier,status}` & `sellox_mcp_scraping_signals_total`

### 6.4 Alert Thresholds & Escalation Matrix

| Alert Name | Signal / Metric Expression | Warning Threshold | Critical (Page On-Call) | Window | Runbook |
|---|---|---|---|---|---|
| **API 5xx Error Spike** | `rate(sellox_http_requests_total{status=~"5.."}[5m]) / rate(sellox_http_requests_total[5m])` | `> 0.5%` | **`> 1.0%`** (or `/readyz` fails `>= 2` probes) | `5 min` | `RB-1` |
| **API p95 Latency Breach** | `histogram_quantile(0.95, sellox_http_request_duration_seconds)` | `> 350 ms` | **`> 500 ms`** (`> 900 ms` `/search/parse`) | `5 min` | `RB-1` |
| **BullMQ Queue Lag / DLQ** | `sum(sellox_bullmq_queue_waiting)` or `increase(sellox_bullmq_queue_failed_total[5m])` | `> 300` waiting or `> 5` fails | **`> 1,000` waiting** (or oldest job `> 5 min`, or `> 20` DLQ fails/5m) | `5 min` | `RB-2` |
| **Redis Memory Saturation** | `used_memory / maxmemory` on Upstash `REDIS_URL` | `> 70%` | **`> 80%`** (or `> 90%` immediate page — `noeviction` writes fail at 100%!) | `3 min` | `RB-2` |
| **R2 / Media Pipeline Failure** | `rate(sellox_bullmq_queue_failed_total{queue="media.process"}[10m])` or upload 5xx | `> 3%` media fails | **`> 10%` media fails** or `/readyz` `storage.ok == false` | `10 min` | `RB-3` |
| **Gemini 429 / Circuit Open** | `sellox_intel_circuit_state == 2` OR Gemini `429` rate `> 10%` | `429` rate `> 5%` | **Circuit `OPEN` `> 3 min`** or daily budget `>= 90%` | `3 min` | `RB-4` |
| **MCP Scraping / Abuse Surge** | `increase(sellox_mcp_scraping_signals_total[10m])` OR MCP `429` rate spike | `> 5` risk signals/10m | **`> 20` scraping signals/10m** or MCP pod CPU `> 85%` | `10 min` | `RB-5` |
| **DB Pool / Migration Lock** | Prisma `P2024` pool timeouts or Postgres lock wait `> 2 s` | `> 2` `P2024`/5m | **`> 10` `P2024`/5m** or `lock_timeout` aborted | `5 min` | `RB-1` / `RB-6` |

### 6.5 Operational Incident Runbooks (`RB-1` through `RB-6`)

#### `RB-1`: API Latency Spike / Database Pool Exhaustion
- **Trigger / Symptoms:** API `p95 > 500 ms`, `5xx > 1%`, Prisma `P2024` (*Timed out fetching a new connection from the connection pool*), or `/readyz` Postgres latency spiking `> 500 ms`.
- **Immediate Triage (0–5 min):**
  1. Check Render dashboard CPU/memory & active instances for `sellox-api`, and Neon Console active queries / Compute CU utilization.
  2. Query `GET /metrics` for `sellox_db_pool_active_connections` and filter Pino logs for `slow_sql_query` or `P2024`.
- **Diagnostics:**
  - Connect over `DIRECT_URL` (`psql "$PROD_DIRECT_URL"`) and inspect blocked/long-running queries:
    ```sql
    SELECT pid, now() - query_start AS duration, state, wait_event_type, wait_event, left(query, 180)
    FROM pg_stat_activity
    WHERE state <> 'idle' AND datname = current_database()
    ORDER BY duration DESC LIMIT 20;
    ```
  - Check whether heavy `workers/` batch queries (`intel.aggregate`, `alerts.match`) or unindexed `$queryRaw` queries are saturating Neon CPU/IOPS.
- **Mitigation & Recovery:**
  1. Terminate runaway read queries (`SELECT pg_terminate_backend(<pid>);` — never terminate active migration/write transactions without verifying impact).
  2. Temporarily scale `sellox-api` replicas or raise Neon Compute CU max autoscaling limit; ensure `DB_POOL_LIMIT` per pod (`10` API, `5` Workers) stays within total Neon limits.
  3. If Redis cache missed caused a thundering herd on `/v1/map/listings`, verify Redis `PING` health and check single-flight lock `SET NX PX 3000` (`02 §6.3`).
- **Verification:** Confirm `p95 < 250 ms`, zero `P2024` errors in 10 min, and add missing partial/expression index via concurrent migration if slow SQL recurred.

#### `RB-2`: BullMQ Backlog / Worker Crash / Redis Memory Pressure
- **Trigger / Symptoms:** BullMQ waiting count `> 1,000`, DLQ spike (`> 20` fails in 5 min), `media.process` photos stuck in `PROCESSING`, or Redis memory `> 80%`.
- **Immediate Triage (0–5 min):**
  1. Check Render `sellox-workers` logs & memory chart for OOM (`exit 137`, often caused by huge concurrent `sharp` buffers if `media.process` concurrency is too high) or unhandled promise rejections.
  2. Inspect queue counts & failed job stacks via admin CLI / Redis inspection (`LLEN bull:media.process:wait`, `ZCARD bull:media.process:failed`).
- **Diagnostics & Mitigation:**
  - **If Worker OOM / Crash Loop:** Reduce `media.process` worker concurrency (`4 -> 2`), confirm `sharp(buf, { limitInputPixels: 64_000_000 })` is enforced (`04 §3.4`), and bump Render worker instance tier (Starter 512MB → Standard 2GB).
  - **If Redis Memory `> 80%` (`noeviction`):**
    1. Immediately inspect large keys (`redis-cli --bigkeys` or Upstash Data Browser) — verify `removeOnComplete` (`age: 86400, count: 1000`) and `removeOnFail` (`age: 604800, count: 5000`) are active (`04 §5.1`).
    2. Flush non-critical cache prefixes safely (`map:tile:*`, `nl:parse:*`) — **NEVER** run `FLUSHALL` or `FLUSHDB` on the BullMQ Redis instance!
    3. Upgrade Upstash memory plan or split `REDIS_CACHE_URL` (`02 §7`).
  - **If Downstream Outage Caused DLQ Spike (e.g., FCM or Gemini):** Once upstream recovers, replay retryable failed jobs in small batches (`job.retry()`).
- **Verification:** Queue depth drains cleanly below `50` and `listing_media` rows transition from `PROCESSING` to `READY`.

#### `RB-3`: Cloudflare R2 Upload / Media Processing Failures
- **Trigger / Symptoms:** `POST /v1/media/upload-url` or `/complete` errors, `/readyz` `storage.ok: false`, Flutter clients reporting `PUT` 403/5xx to R2, or `cdn.sellox.app` 404/502s.
- **Immediate Triage (0–5 min):**
  1. Check Cloudflare R2 status page and `sellox-api` / `sellox-workers` logs for S3 `AccessDenied`, `SignatureDoesNotMatch`, or `EntityTooLarge`.
  2. Test presign + PUT + `HeadObject` manually against `S3_ENDPOINT` using staging test credentials.
- **Diagnostics & Mitigation:**
  - **If `SignatureDoesNotMatch` / CORS Error on Mobile or Web:** Verify `S3_FORCE_PATH_STYLE=false` for R2, confirm bucket CORS policy (§5.5) matches client headers, and check that `storageDio` is not sending `Authorization` or custom `X-Request-Id` headers (`07 §5.2`).
  - **If `AccessDenied` after Key Rotation:** Re-verify `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` in Render `sellox-shared-secrets` match the active R2 API token with `Object Read & Write` scope on `sellox-media-prod`, then redeploy/restart `sellox-api` and `sellox-workers`.
  - **If `media.process` Rejecting Legitimate Photos:** Inspect `rejectionReason` on recent `MediaStatus = REJECTED` rows; check `sharp` WebP/HEIC handling (clients must transcode HEIC → JPEG prior to presign per `04 §3.2`).
- **Verification:** End-to-end test photo upload reaches `MediaStatus.READY` and renders over `https://cdn.sellox.app/listings/.../card_720.webp`.

#### `RB-4`: Gemini / `IntelligenceProvider` Outage or Quota Exhaustion
- **Trigger / Symptoms:** `sellox_intel_circuit_state == 2` (`OPEN`), Gemini `429 RESOURCE_EXHAUSTED` / `503` spike, or `intel:daily_tokens` hitting `>= 90%` cap (`11 §1.4`).
- **Immediate Triage (0–5 min):**
  1. Confirm the circuit breaker (`11 §1.6`) opened automatically and verify core APIs (`/v1/search`, `/v1/search/parse`, `/v1/map/listings`, `/v1/listings`) remain green (`200 OK` via FTS + Trigram + deterministic rule pre-parser `nlPreParser.ts`).
  2. Check Google AI Studio / Cloud Billing console for quota exhaustion, key revocation, or regional Gemini outage.
- **Diagnostics & Mitigation:**
  - **Quota / Spend Spike (`429`):** Inspect Redis `intel:daily_tokens:*` and API logs for `RATE_AI` abuse on `/v1/ai/listing-draft` or `/v1/search/image`. Tighten `RATE_AI` temporary limits or check if cache TTL on `nl:parse:*` (`1 h`) is missing hits.
  - **Model Deprecation / Upstream 5xx:** Swap `GEMINI_TEXT_MODEL` / `GEMINI_VISION_MODEL` env vars in Render to fallback Gemini model version without code changes (`11 §1.4`), or raise quota tier.
  - **Complete Prolonged Outage:** System operates automatically in degraded mode (`11 §1.6`): search drops the vector branch, NL parse uses `rules_only`, AI drafts fail fast to manual wizard, and `listing.risk_scan`/`chat.risk_scan` continue running deterministic `pHash`, IQR, and scam regex detectors.
- **Verification:** Circuit returns `HALF_OPEN` → `CLOSED` after 2 consecutive healthy probes; queue any missed `listing_embeddings` via `listing.embed` backfill sweep (`02 §6.4`).

#### `RB-5`: MCP Abuse / Scraping Attack
- **Trigger / Symptoms:** Surge in `SUSPICIOUS_MCP_SCRAPING` risk signals (`05 §11 #5`, `11 §11`), anonymous `429 RATE_LIMITED` floods on `POST /mcp`, systematic `bbox` grid sweeps, sequential `SX-*` ID enumeration, or `sellox-mcp` CPU/DB spike.
- **Immediate Triage (0–5 min):**
  1. Query `mcp_audit_logs` grouped by `ipHash`, `clientId`, `tokenId`, and `tool`:
     ```sql
     SELECT token_id, client_id, ip_hash, tool_name, count(*), sum(result_count) AS rows_returned
     FROM mcp_audit_logs
     WHERE created_at >= now() - interval '30 minutes'
     GROUP BY 1, 2, 3, 4
     ORDER BY count(*) DESC LIMIT 25;
     ```
  2. Inspect Cloudflare Analytics / WAF logs for distributed IP pools hitting `mcp.sellox.app`.
- **Mitigation & Recovery:**
  1. **Revoke Abusive Tokens/Clients:** Call `DELETE /v1/admin/api-tokens/:id` (or update `api_tokens.revoked_at = now()` + `DEL auth:pat:{hash}` in Redis so revocation takes effect in `< 1 s` instead of waiting for the 60 s PAT cache TTL).
  2. **Block/Throttle at Edge:** Enable Cloudflare WAF Rate Limiting rule on `mcp.sellox.app/mcp` (e.g., temporary challenge or drop above anonymous threshold `30 req/hr/IP`) and disable anonymous MCP access temporarily if severe (`MCP_ALLOW_ANONYMOUS=false` emergency switch).
  3. **Audit Data Safety:** Confirm `public_location` fuzzing and PII stripping remained 100% intact across all returned responses (`02 §6.2`).
- **Verification:** `sellox-mcp` DB load normalizes and legitimate PAT/OAuth clients resume `< 350 ms` p95.

#### `RB-6`: Neon Bad Migration Rollback
- **Trigger / Symptoms:** `prisma migrate deploy` fails mid-run with `lock_timeout` / constraint failure, or newly deployed `api`/`workers` fail with `P2022` (column missing/renamed) or broken trigger behavior (`trg_listings_spatial`).
- **Immediate Triage (0–5 min):**
  1. **STOP** triggering further deploys. Remember Prisma `03 §7.5` rules: `expand -> backfill -> contract`.
  2. Inspect `prisma migrate status` and recent `_prisma_migrations` rows over `DIRECT_URL`.
- **Mitigation & Recovery (Decision Tree):**
  - **Case A — Migration Aborted (`lock_timeout` / syntax error, no partial schema damage):**
    1. Previous `sellox-api` pods remain live and healthy.
    2. Fix migration SQL locally (verify no `DROP INDEX idx_*` or `DROP TRIGGER trg_*` was emitted per `03 §7.4`), run `prisma migrate resolve --rolled-back "<migration_name>"` if marked failed, and re-run CD.
  - **Case B — Migration Applied Destructively & Broke Production App:**
    1. **Fastest Rollback (Code First):** If additive columns broke validation, revert git commit or rollback Render services to the previous image SHA.
    2. **Point-in-Time Recovery (Data/Schema Corruption):** Using the pre-deploy safety branch created in `cd-production.yml` (`pre-deploy-...`) or Neon PITR timestamp *immediately prior* to the bad migration:
       - Create a restore branch via Neon Console / API at exact pre-migration timestamp `T - 1s`.
       - Verify schema & row counts on the restore branch.
       - Promote/swap Neon primary branch (or update `DATABASE_URL` / `DIRECT_URL` secret to the restored branch endpoint and restart Render services) while putting `api` briefly in maintenance if write reconciliation from the last few seconds is needed.
- **Verification:** Confirm `prisma migrate status`, verify `SELECT count(*) FROM pg_trigger WHERE tgname LIKE 'trg_listings_%'`, and verify `/readyz` returns `200 OK`.

---

## 7. Security Hardening & Secret Rotation

### 7.1 Transport, WAF & Network Isolation

- **TLS 1.3 Everywhere:** Cloudflare proxies `api.sellox.app`, `mcp.sellox.app`, `cdn.sellox.app`, and `admin.sellox.app` with TLS 1.3 minimum/preferred and HSTS enabled. Internal hops enforce Neon `sslmode=require` and Upstash `rediss://`.
- **Cloudflare WAF & Edge Rules:**
  - Block public external calls to `/internal/*` and `/metrics` at Cloudflare Edge (HTTP `403`) — `/internal/mcp/*` is reachable exclusively over Render's private service network (`fromService` hostport) AND guarded by `X-Internal-Service-Token`.
  - Block CDN fetches to `*/orig`, `/uploads/*`, `/raw/*`, and `/private/*` on `cdn.sellox.app`.
  - Enable OWASP Core Ruleset + Bot Fight Mode on auth endpoints (`POST /v1/auth/otp/request`, `POST /v1/auth/otp/verify`) complementing Redis IP/phone limits (`3 OTP req / 15 min`).

### 7.2 Secret Rotation Cadence & Impact Analysis

| Secret | Rotation Cadence | Zero-Downtime Rotation Mechanism | Impact Warning / Operational Notes |
|---|---|---|---|
| **`JWT_ACCESS_SECRET`** | Every **90 days** | **Dual-key `kid` rollover (`02 §6.1`):** Sign new 15-min JWTs with `JWT_ACCESS_SECRET` (`kid: v2`); verify tokens against `JWT_ACCESS_SECRET` OR `JWT_ACCESS_SECRET_PREVIOUS` (`kid: v1`) for `>= 20 min`, then clear `JWT_ACCESS_SECRET_PREVIOUS`. | Zero user logouts during normal rotation. Emergency leak compromise drops `PREVIOUS` immediately (users re-auth silently via refresh token). |
| **`MCP_INTERNAL_SERVICE_TOKEN`** | Every **90 days** | Support comma-separated dual tokens (`new,old`) during rolling restart of `sellox-api` then `sellox-mcp`, then remove `old`. | Rotating single-value without overlap breaks MCP writes until both services restart. |
| **`S3_ACCESS_KEY_ID` / `SECRET`** | Every **180 days** | Create second R2 API token, update Render secret group, rolling restart `api` & `workers`, revoke old R2 token after `15 min` (past 600s presign TTL). | Existing in-flight 300–600s presigned PUT URLs use the old key until restart + TTL expiry. |
| **`GEMINI_API_KEY` / `OTP_PROVIDER_API_KEY`** | Every **180 days** | Generate new vendor key, swap in Render, rolling restart, revoke old key. | Zero state impact. |
| **`PAYMENT_WEBHOOK_SECRET`** | Every **180 days** / on compromise | Update in Razorpay + Render simultaneously during low-traffic window (`02:00–04:00 IST`) or support dual-secret window. | Mismatched secret rejects webhooks (`401`); Razorpay retries webhooks automatically for 24h. |
| **`JWT_REFRESH_PEPPER` / `IDENTITY_BAN_PEPPER`** | **Emergency only** (never routine!) | Requires dual-pepper verification fallback or re-hashing. | Rotating `JWT_REFRESH_PEPPER` invalidates ALL active 30-day refresh tokens (forces full mobile re-login) and invalidates live 5-min OTP challenges. Rotating `IDENTITY_BAN_PEPPER` breaks lookup against existing `banned_identity_hashes`. |
| **`LOCATION_FUZZ_SECRET`** | **Emergency only** — **CRITICAL WARNING** | **Do NOT routinely rotate.** | **Rotation Impact (`02 §6.2`, `10 §19`):** Public coordinates are computed via `HMAC-SHA256(LOCATION_FUZZ_SECRET, listingId + ':' + fuzzEpoch)` (`03 §8.1`, `10 §23 LCC-15`). Recomputing active listings after changing `LOCATION_FUZZ_SECRET` shifts `public_location` for every `APPROXIMATE` listing, **which could allow an attacker comparing pre- vs post-rotation map snapshots to triangulate sellers' exact home pins!** If compromised, rotate key ONLY for newly created listings/epochs (via versioned key prefix `v2:` in `fuzzEpoch` / `fuzzKeyVersion`) so active listings keep their existing `public_location` until expired/deleted. |

### 7.3 Least-Privilege IAM & Supply-Chain Hygiene

- **Cloudflare R2 Tokens:** Production app runtime uses an API token scoped **strictly** to `Object Read & Write` on `sellox-media-prod` (cannot delete buckets, modify CORS/lifecycle, or touch Cloudflare DNS/WAF). Lifecycle/CORS changes run only via Terraform/Ops token.
- **GitHub Actions OIDC & Environments:** Separate `staging` and `production` GitHub Environments with distinct Neon/Render/R2 credentials and required human reviewer approval on `production`.
- **Container & Dependency Security:** Non-root UID `1001` (`sellox`) in `infra/docker/node.Dockerfile`, `--frozen-lockfile`, `gitleaks` + `pnpm audit --audit-level=high` on every PR.

---

## 8. Infrastructure Cost Estimate (Phase 0–1 vs Phase 2 vs Phase 3)

Baseline FX assumption: **`1 USD = ₹85 INR`** (estimates cover fixed infrastructure + typical third-party usage; payment gateway MDR ~2% is variable COGS deducted per Boost transaction).

### 8.1 Monthly Infrastructure Cost Matrix

| Component | Phase 0–1 Launch (TVM: ~1k–5k MAU, ~2k listings) | Phase 2 AI & Trust (Kerala: ~20k MAU, ~35k listings) | Phase 3 Growth (Multi-City: ~100k+ MAU, ~250k listings) |
|---|---|---|---|
| **Render Compute (Singapore)** | `api` Starter ($7) + `mcp` Starter ($7) + `workers` Starter ($7) — or Standard API ($25) at public launch:<br>**\$21 – \$39** (`₹1,785 – ₹3,315`) | `api` 2× Standard ($50) + `mcp` 1× Standard ($25) + `workers` 1× Standard ($25):<br>**\$100** (`₹8,500`) | `api` 3–4× Standard ($75–100) + `mcp` 2× Standard ($50) + `workers` 2× Standard ($50) + `admin` Starter ($7):<br>**\$182 – \$207** (`₹15,470 – ₹17,595`) |
| **Neon PostgreSQL 16 (Singapore)** | Neon Launch (0.25–2 CU autoscale, 10 GB storage, 7d PITR):<br>**\$19** (`₹1,615`) | Neon Launch / Scale (1–4 CU autoscale, 50 GB storage, `pgvector` HNSW in RAM):<br>**\$69** (`₹5,865`) | Neon Scale (2–8 CU autoscale, 150 GB storage, 30d PITR, optional read replica):<br>**\$180 – \$250** (`₹15,300 – ₹21,250`) |
| **Upstash Redis (Singapore)** | Pay-as-you-go / Fixed 250 MB (`noeviction`):<br>**\$5 – \$10** (`₹425 – ₹850`) | Fixed 1 GB (`noeviction`) or small Queue + Cache split:<br>**\$20 – \$35** (`₹1,700 – ₹2,975`) | Dedicated Pro / Split Queue (`noeviction`) + Cache (`allkeys-lru`):<br>**\$60 – \$90** (`₹5,100 – ₹7,650`) |
| **Cloudflare R2 + CDN** | 10 GB free storage + zero egress (`$0.015/GB` above 10 GB):<br>**\$0 – \$2** (`₹0 – ₹170`) | ~150 GB processed WebP + ops:<br>**\$4** (`₹340`) | ~800 GB processed WebP/video + ops:<br>**\$18** (`₹1,530`) |
| **Gemini API (`IntelligenceProvider`)** | Phase 1 rule-only NL + minimal embeddings:<br>**\$0 – \$5** (`₹0 – ₹425`) | ~15k AI drafts (`< ₹0.45` ea) + NL parse + embeddings + risk:<br>**\$35 – \$65** (`₹2,975 – ₹5,525`) | ~80k AI drafts + visual search + chat shield:<br>**\$140 – \$220** (`₹11,900 – ₹18,700`) |
| **OTP SMS (MSG91 + DLT)** | ~2,000 OTPs/mo @ `₹0.20` + DLT amortized:<br>**\$5 – \$8** (`₹425 – ₹680`) | ~15,000 OTPs/mo @ `₹0.18`:<br>**\$32** (`₹2,720`) | ~60,000 OTPs/mo + Masked Call (`Exotel`) base:<br>**\$140 – \$190** (`₹11,900 – ₹16,150`) |
| **Map Tiles & Routing (`00 D-16`)** | MapTiler Free/Flex starter (100k tile reqs free) + OSRM optional:<br>**\$0 – \$10** (`₹0 – ₹850`) | MapTiler Flex / Stadia + small OSRM Kerala droplet:<br>**\$25 – \$45** (`₹2,125 – ₹3,825`) | Commercial Tiles + dedicated OSRM/Valhalla South India node:<br>**\$80 – \$130** (`₹6,800 – ₹11,050`) |
| **Observability (Sentry + OTel)** | Sentry Developer (Free) + Render logs:<br>**\$0** (`₹0`) | Sentry Team ($26) + OTel/Grafana Free/Starter:<br>**\$26 – \$40** (`₹2,210 – ₹3,400`) | Sentry Team/Business + Grafana Cloud / Axiom:<br>**\$80 – \$120** (`₹6,800 – ₹10,200`) |
| **Domains & Store Fees (Amortized)** | `.app` domain ($1.5/mo) + Google Play ($25 one-time) + Apple Dev ($99/yr ≈ $8.25/mo):<br>**\$10** (`₹850`) | **\$10** (`₹850`) | **\$15** (`₹1,275`) |
| **Staging Env Overhead** | Shared Neon `staging` branch + free/starter Render:<br>**\$7 – \$14** (`₹595 – ₹1,190`) | Dedicated Render Staging (`api` + `workers` + `mcp` Starter):<br>**\$21** (`₹1,785`) | Render Staging + Load test bursts:<br>**\$35** (`₹2,975`) |
| **TOTAL MONTHLY ESTIMATE** | **\$67 – \$107 / mo** (**`₹5,700 – ₹9,100 / mo`**) | **\$342 – \$421 / mo** (**`₹29,070 – ₹35,785 / mo`**) | **\$930 – \$1,275 / mo** (**`₹79,050 – ₹1,08,375 / mo`**) |

### 8.2 Variable Unit Economics & Cost-Control Guardrails

| Unit Event | Cost Drivers | Target Unit Cost (INR) | Enforcement Mechanism |
|---|---|---|---|
| **New Listing (5 WebP photos + text embed)** | ~1.5 MB R2 storage (`₹0.002/mo`) + `text-embedding-004` (`< ₹0.01`) | **`< ₹0.05 / listing`** | `sharp` WebP compression, `/orig` deleted after 30d lifecycle, `listing_embeddings.text_hash` dedup |
| **AI Photo Listing Draft (`ai.listing_draft`)** | `gemini-2.5-flash` up to 6 `card_720` frames (`11 §1.4`) | **`< ₹0.45 / draft`** (`01 §14`) | Frame cap (`<= 6`), `RATE_AI` (`30/day` Free, `200/day` Pro), Redis global daily token budget |
| **NL Search Parse (`POST /v1/search/parse`)** | Rule fast-path (`₹0`) or `gemini-2.5-flash` (`~₹0.02`) | **`~₹0.005` blended** | Stage 1 rule parser handles >= 60% queries (`₹0`); 1h Redis `nl:parse:*` cache |
| **Phone OTP Verification** | MSG91 India DLT transactional SMS | **`₹0.18 – ₹0.22 / OTP`** | 3 req / 15 min per phone, 30-day refresh tokens minimize repeat logins |

---

## 9. Proposed Contract Changes

Per [00_FOUNDATION_DECISIONS.md §15](./00_FOUNDATION_DECISIONS.md#15-amendment-process), all environment variables, health/metrics endpoints, and infrastructure path conventions referenced in this specification are checked strictly against `00_FOUNDATION_DECISIONS.md §3` and `§13`.

### 9.1 Already-Proposed Cross-Doc Additions Reused Without Conflict

The following additions were formally proposed by peer specifications (`02`, `04`, `05`, `07`, `11`, `12`) and are adopted verbatim here:
- `LOCATION_FUZZ_SECRET` (`02 §9 #2`, `03 §10.3 #2`, `11 §11 ITS-06`)
- `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_SERVICE_NAME` (`02 §9 #3`)
- `REDIS_CACHE_URL` optional Phase 2/3 cache split (`02 §9 #5`)
- `GET /readyz`, `GET /healthz` (`04 §8`, `05 §2.1`)
- `OTP_BYPASS_TEST_CODE`, `FCM_MODE`, `MOCK_AI_FAULT` (`12 §10 #1–3`)
- `GEMINI_TEXT_MODEL`, `GEMINI_VISION_MODEL`, `GEMINI_EMBED_MODEL`, `GEMINI_IMAGE_EMBED_MODEL`, `IDENTITY_BAN_PEPPER`, `GRIEVANCE_OFFICER_NAME`, `GRIEVANCE_OFFICER_EMAIL` (`11 §11 ITS-06`)
- `app/env/{dev,staging,prod}.json` `--dart-define-from-file` keys (`07 §11 #5`)

### 9.2 New DevOps & Operations Proposals for `00_FOUNDATION_DECISIONS.md`

| # | Target Section in `00` | Proposed Addition / Clarification | Rationale |
|---|---|---|---|
| **OPS-01** | `00 §13` (Env Vars) | Add `FEATURE_MCP_WRITES` (`boolean`, default `false` in P1) and `OAUTH_ENABLED` (`boolean`, default `false` in P1) to canonical env registry. | Referenced by `05 §3.1` & `12 §4 #5` to enforce Phase 1 read-only MCP (`D-14`) and PAT-only auth (`D-13`) cleanly via Render config without code edits. |
| **OPS-02** | `00 §13` (Env Vars) | Add `CORS_ALLOWED_ORIGINS` (comma-separated origins for `api/` and `mcp/`), `S3_FORCE_PATH_STYLE` (`true` for MinIO, `false` for R2), `MAP_DARK_TILE_URL`, and `DB_POOL_LIMIT`. | Required for MinIO/R2 S3 SDK compatibility (`02 ADR-007`), dark-mode map fallback (`04 §2.1`, `07 §10.2`), MCP web client Origin security (`05 §2.1`), and Neon per-pod pool sizing (`03 §7.2`). |
| **OPS-03** | `00 §13` (Env Vars) | Add `JWT_ACCESS_SECRET_PREVIOUS` (optional) and `METRICS_AUTH_TOKEN` (required in staging/prod). | Enables zero-downtime `kid`-based JWT key rollover (§7.2) and secures the Prometheus scrape endpoint against unauthenticated public scraping (§6.3). |
| **OPS-04** | `00 §7` (API Surface) | Add token-protected internal endpoint `GET /metrics` (`Authorization: Bearer ${METRICS_AUTH_TOKEN}`, blocked at public Cloudflare WAF edge) across `api/`, `mcp/`, and `workers/`. | Exposes Prometheus RED, BullMQ lag, DB pool, and Gemini circuit-breaker metrics for alerting (§6.3–6.4). |
| **OPS-05** | `00 §3` (Repo Layout) | Formalize sub-paths `infra/docker/docker-compose.yml`, `infra/docker/docker-compose.test.yml`, `infra/docker/postgres/Dockerfile`, `infra/docker/node.Dockerfile`, `.github/workflows/{ci-pr,cd-staging,cd-production}.yml`, and `tooling/scripts/bootstrap.sh`. | Eliminates ambiguity between `infra/docker-compose.yml` shorthand and `00 §3`'s canonical `infra/docker/` directory. |
