# AGENTS.md — Sell-Ox Multi-Agent Engineering Constitution

> **Mandatory pre-flight read for every agent operating inside `sell-ox/`.**
> Follow every rule below verbatim. Keep diffs minimal, contract-aligned, and verified after your final edit.

---

## 1. What Is Sell-Ox & Current Repository Status

- **Project Identity:** **Sell-Ox** (code id `sellox`, deep-link scheme `sellox://`, domain `sellox.app`) is a map-first, AI-native, bilingual (`en` / `ml`) hyperlocal classifieds marketplace launching in Thiruvananthapuram (Kazhakkoottam / Technopark first, then Kochi), paired with an official Streamable HTTP MCP server (`mcp/`).
- **MVP Modes (`00 §4.1`):** `all`, `real_estate`, `motors`, `gadgets`, `appliances`, `furniture`.
- **Core Stack:**
  - **Backend (`api/`, `workers/`, `mcp/`, `packages/*`):** TypeScript (Node 22 LTS, strict), Fastify 5 + Zod (`packages/contracts` → OpenAPI 3.1), Prisma 6 + Neon PostgreSQL 16 (`postgis`, `vector`, `pg_trgm`, `unaccent`, `citext`), Redis (`noeviction`) + BullMQ, Socket.IO `/rt`, S3/R2 + `sharp`, `IntelligenceProvider` (Gemini default / `mock`).
  - **Clients:** Flutter mobile app (`app/`, package `sellox`: Riverpod 2, `go_router`, `flutter_map`, `dio`, `freezed`), Next.js 15 admin console (`admin/`, Phase 3).
- **Local Dev Ports (`DEC-001`):** `api` `4100` · `mcp` `4200` · `admin` `4300` · Postgres `${SELLOX_PG_PORT:-5436}` (spec baseline `5433`) · Redis `${SELLOX_REDIS_PORT:-6382}` (spec baseline `6380`) · MinIO `${SELLOX_MINIO_PORT:-9020}` / Console `${SELLOX_MINIO_CONSOLE_PORT:-9021}` (spec baseline `9000` / `9001`); isolated E2E test stack uses `5437` / `6383` / `9022` / `9023`.
- **Greenfield Reality Check:** `sell-ox/` **starts greenfield containing only `docs/`**. **Always inspect the actual filesystem first** — never assume packages, scaffolds, or `docs/execution/*` files already exist on disk without checking.

---

## 2. Source of Truth Hierarchy

Resolve every ambiguity or conflict strictly in this order:

1. [`docs/00_FOUNDATION_DECISIONS.md`](docs/00_FOUNDATION_DECISIONS.md) — **Canonical contract (wins on any conflict).** Governs all mode/category/attribute keys, enums, Prisma models/tables, `/v1` routes, `ErrorCode`s, Socket.IO `/rt` events, BullMQ queue names, MCP tools/resources/prompts/scopes, Flutter routes/folders, env vars, and quotas.
2. `docs/execution/DECISIONS.md` — Approved execution-time clarifications and contract amendments (when present).
3. Specific architecture, database, API, MCP, UI, lifecycle, intelligence, and QA specs in `docs/` (`01_*`–`15_*`).

**Zero-Drift Rule:**
- **Never** invent divergent enum values, route paths, mode/category keys, MCP tool/prompt/resource names, table/column names, or env vars.
- If implementation reveals a genuine gap, file a **Proposed Contract Change / Contract Change Request** per `00_FOUNDATION_DECISIONS.md §15` rather than silently altering canonical identifiers.

---

## 3. Monorepo Package Boundaries & Forbidden Imports

`pnpm` + Turborepo enforces an acyclic DAG (`contracts` → `config` → `db` / `intelligence` → `domain` → `api` / `workers` / `mcp`). Flutter (`app/`) lives outside `pnpm`.

| Workspace / Path | Role | Allowed Internal Deps | Strictly Forbidden Imports & Actions |
|---|---|---|---|
| `packages/config` (`@sellox/config`) | Typed Zod env validation, Pino logger, limits/constants (`00 §14`), i18n error catalogs | `zod`, `pino` | All other `@sellox/*` packages, Prisma, Fastify, Redis |
| `packages/contracts` (`@sellox/contracts`) | Canonical enums (`00 §5`), Zod DTOs, WS/BullMQ/category schemas, OpenAPI generator | `@sellox/config`, `zod` | `@sellox/db`, `@prisma/client`, `@sellox/domain`, `fastify`, `ioredis`, `bullmq` |
| `packages/db` (`@sellox/db`) | Prisma 6 schema, migrations, typed PostGIS/pgvector `$queryRaw` helpers, seeds | `@sellox/config`, `@sellox/contracts`, `@prisma/client` | `@sellox/domain`, `@sellox/intelligence`, `fastify`, `socket.io`, `bullmq` |
| `packages/intelligence` (`@sellox/intelligence`) | `IntelligenceProvider` interface, Gemini SDK + deterministic `mock` provider, prompts | `@sellox/config`, `@sellox/contracts`, `@google/genai` | `@sellox/db`, `@prisma/client`, `fastify`, `bullmq`, `ioredis` |
| `packages/domain` (`@sellox/domain`) | Pure state machines & guards (`machines/`, `guards/`), fuzzing, scoring, RRF, transactional services (`services/`) | `@sellox/config`, `@sellox/contracts`, `@sellox/db`, `@sellox/intelligence` | `fastify`, `socket.io`, `bullmq`, `@modelcontextprotocol/sdk`, `next`. **Pure core (`machines/`, `guards/`) MUST have zero Postgres/Redis/HTTP I/O** (`no Date.now()`, `Math.random()`, `process.env` — inject `ctx.now`) |
| `api/` (`@sellox/api`) | Fastify 5 (`/v1/*`, `/internal/mcp/*`), auth, rate limits, idempotency, Socket.IO `/rt`, BullMQ producers | `@sellox/{config,contracts,db,intelligence,domain}`, `fastify`, `socket.io`, `bullmq`, `ioredis` | Direct imports from `workers/`, `mcp/`, `admin/`, `app/` |
| `workers/` (`@sellox/workers`) | BullMQ processors (11 canonical queues), singleton schedulers, `sharp`, `@socket.io/redis-emitter` | `@sellox/{config,contracts,db,intelligence,domain}`, `bullmq`, `ioredis`, `sharp` | `fastify`, direct imports from `api/`, `mcp/`, `admin/` |
| `mcp/` (`@sellox/mcp`) | Streamable HTTP `/mcp`, PAT/OAuth 2.1, quotas, redaction, `McpAuditLog`, `/internal/mcp/*` client | `@sellox/{config,contracts,db,intelligence,domain}`, `@modelcontextprotocol/sdk`, `ioredis` | **NEVER write directly to core tables** (`listings`, `offers`, `messages`, `watches`, `saved_searches`, `agent_actions`) bypassing `@sellox/domain` + `/internal/mcp/*`; no `fastify` or `bullmq` |
| `packages/mcp-stdio` | Local `stdin`/`stdout` JSON-RPC bridge to `{MCP_PUBLIC_BASE_URL}/mcp` | `@sellox/config`, `@modelcontextprotocol/sdk` | `@sellox/db`, `@sellox/domain`, `@sellox/intelligence`, `ioredis`; no non-JSON-RPC writes to `stdout` |
| `admin/` (`@sellox/admin`, P3) | Next.js 15 App Router moderation & governance UI calling `/v1/admin/*` | `@sellox/contracts` | `@sellox/db`, `@sellox/domain`, `@prisma/client`, `ioredis` |
| `app/` (`sellox`, Flutter) | Feature-first mobile client (`core/*`, `features/*`) | Generated `openapi.json` → `core/api/generated/` | Cross-feature `data/`, `presentation/`, or private `application/` imports (see rules below) |

### Additional Package & Feature Boundary Rules
- **Flutter (`app/lib/features/*`):** Features **never** import another feature's `data/`, `presentation/`, or private `application/` internals — navigate via `go_router`, share UI via `core/widgets/`, and share read state only via `core/` or documented `domain/` contracts.
- **Flutter Layering:** `presentation/` never imports `data/`, `Dio`, `SocketService`, or local storage; `domain/` is pure Dart (no `flutter/material.dart`, `Dio`, or `data/`).
- **Test Helpers:** Any `packages/test-helpers` package MUST remain `"private": true` and MUST NEVER be imported from production `src/` files.

---

## 4. Non-Negotiable Domain & Security Invariants ("Never Violate")

### Money, Conditions & Time
- **Integer INR Only (`00 D-21`):** Store all prices as **integer whole rupees (`priceInr: Int`)** — never floats or paise. `GIVEAWAY` price is `0` (rendered `"Free"` / `"സൗജന്യം"`).
- **Real Estate Condition (`00 §5`):** `condition` MUST be `null` for all `real_estate.*` listings.
- **Timezones (`00 D-23`):** Store all timestamps in **UTC** (`timestamptz`); display UI times in **`Asia/Kolkata`** (`IST`).

### Geo & Location Privacy
- **WGS84 SRID 4326 (`00 D-22`):** Store `geography(Point, 4326)` and `geography(Polygon, 4326)`; compute and return distances in **metres**.
- **Zero Exact-Location Leakage (`00 D-26`):** **NEVER** expose private `listings.location` (or `APPROXIMATE` `boundary` polygons) in discovery, list, map, search, or MCP responses — always project `publicLocation` (`publicLat`, `publicLng`, deterministic HMAC-SHA256 `250–600 m` offset via `LOCATION_FUZZ_SECRET`).
- **Exact Reveal Rules:** Exact coordinates may appear **only** when seller explicitly selects `locationPrecision = EXACT`, or in-app under deal-scoped `DEAL_EXACT_REVEALED` rules (`Visit` `CONFIRMED` at custom seller spot or explicit seller share — **never** via MCP). Phase 1 publishes must pass Thiruvananthapuram boundary checks.

### Media Pipeline
- **Direct Presigned Uploads (`00 D-07`):** Clients upload raw media (`<= 15 MB`) directly to R2/MinIO via presigned PUT URLs — never proxy binary uploads through `api/`. Validate file magic bytes and reject `image/svg+xml`.
- **Unconditional EXIF Strip (`00 §10`):** In `workers/` (`media.process`), extract `capturedAt` first, then **strip all GPS/EXIF/XMP/device metadata unconditionally** (never call `.withMetadata()` in `sharp`). Emit WebP variants (`320`, `720`, `1600`) and compute 64-bit DCT `pHash`.

### Auth, SQL, PII & MCP Safety
- **Hashed Secrets (`00 D-20`, `02 §6.1`):** Hash OTPs (`HMAC-SHA256`), rotating refresh tokens (`SHA-256` + `JWT_REFRESH_PEPPER`; replay of rotated token **revokes entire `familyId`**), and PATs (`sx_pat_*`, `SHA-256`) before DB storage. Never log plaintext tokens, OTPs, or secrets.
- **Parameterized SQL Only:** Use Prisma bindings or tagged `$queryRaw` templates exclusively — zero dynamic SQL string interpolation; validate `attr.<key>` names against `/^[a-z0-9_]+$/`.
- **Zero PII / Internal Leakage in MCP:** **NEVER** expose `phone`, `email`, KYC IDs, raw `RiskSignal.details`/`riskScore`, blocked-user existence, or other users' conversations/actions via MCP or public DTOs.
- **HITL Approval Gate (`00 D-14`, `00 §11`):** Phase 1 MCP is **read-only**. In Phase 2+, high-impact MCP writes (`publish_listing`, `update_listing`, `mark_sold`, `renew_listing`, `send_offer`, `ask_seller_question`) **MUST** create an `AgentAction` (`PENDING`, `+24h` expiry, `payloadDigest` snapshot) via `/internal/mcp/*`.
- **Prompt-Injection & SSRF Defense:** Wrap all user-authored text returned to LLM/MCP callers (`title`, `description`, `qna`, `messages`, `displayName`) through `sanitizeUntrustedText` inside `untrustedListingContent` / `untrustedChatContent` with `_safetyNotice`. SSRF-guard URL inputs (`find_similar.imageUrl`).

### Localization (`en`/`ml`), Typography & Promoted Caps
- **Bilingual Day-One (`00 D-24`):** Every user-facing string (Flutter ARB, backend error/validation copy, push notifications) MUST exist in both **`en`** and **`ml`**.
- **Tabular Numerals:** Format INR (`en_IN` grouping) and distances using `FontFeature.tabularFigures()`.
- **Malayalam (`ml`) UI Safety:** Enforce line-heights **`1.38–1.55`**, zero `.toUpperCase()`, flexible pill heights (no rigid text heights), `>= 48×48dp` touch targets, and zero overflow at `2.0×` text scaling.
- **Promoted Listing Caps:** Enforce **`<= 15%` (max 30 pins)** per map viewport and **max `2` per 20-item Browse page** (page 1 only). Never communicate `PriceVerdict` by hue alone (pair color + icon + text).

---

## 5. Concurrency, Error Handling & Verification Rules

- **Canonical Envelopes, Pagination & Headers (`00 §8`):**
  - Return `{ data, meta }` on success and `{ error: { code, message, details, requestId } }` on errors using canonical `ErrorCode`s verbatim (`VALIDATION_ERROR`, `UNAUTHORIZED`, `TOKEN_EXPIRED`, `FORBIDDEN`, `INSUFFICIENT_SCOPE`, `NOT_FOUND`, `CONFLICT`, `LISTING_NOT_EDITABLE`, `INVALID_STATE_TRANSITION`, `OFFER_NOT_ALLOWED`, `APPROVAL_REQUIRED`, etc.).
  - Cursor pagination uses `?limit=` (default `20`, max `50`) + `?cursor=`; honor `Accept-Language: en|ml` and echo `X-Request-Id`.
- **Optimistic Concurrency, Idempotency & Redis:**
  - All state transitions on `Listing`, `Offer`, `Visit`, `Conversation`, and `AgentAction` **MUST** enforce optimistic locking (`version` CAS + `SELECT ... FOR UPDATE` where mutually exclusive), returning `409 INVALID_STATE_TRANSITION` or `409 CONFLICT` on contention loss.
  - Support `Idempotency-Key` on state-changing routes (`POST /v1/listings`, `POST .../messages`, `POST .../offers`, `POST /v1/media/upload-url`, `/internal/mcp/*`). All writes go through REST — never Socket.IO.
  - Keep queue Redis (`REDIS_URL`) on `maxmemory-policy noeviction`; attach explicit finite TTLs to all cache keys.
- **Verification Integrity:**
  - **Never** skip, disable, or weaken test assertions (no `expect([200, 409]).toContain(...)`).
  - **Never** mock PostGIS, `pgvector`, or transactional concurrency locks in integration suites — test against real Postgres+PostGIS+`pgvector` and Redis.
  - **Never** report tests, lint, typechecks, or builds as passing unless you ran them **after your final edit** and observed every test pass.

---

## 6. File Ownership & Multi-Agent Workflow Rules

- **Work Package Isolation:** Edit **only** files owned by your assigned Work Package (`docs/15_WORK_BREAKDOWN.md` when present). Do not perform unrequested refactors across unrelated modules.
- **Locked Hot-Spot Files:** Do **NOT** modify `packages/db/prisma/schema.prisma`, `packages/contracts/*`, `app/lib/core/router/app_router.dart`, or `docs/00_FOUNDATION_DECISIONS.md` unless explicitly assigned to that WP.
- **Pre-Start & Handoff Checklist:**
  1. Check `docs/execution/STATUS.md` and `docs/execution/DECISIONS.md` (when present) before editing.
  2. Verify `git diff` touches only WP-owned files and run all relevant verification commands after your final edit.
  3. Write a concise handoff note per `docs/execution/HANDOFFS/README.md` listing touched files, exact verification command outputs, and any open Contract Change Requests.

---

## 7. Quick Command Reference

```bash
# TypeScript monorepo verification (run after edits)
pnpm lint
pnpm typecheck
pnpm test

# Contract & Dart zero-drift pipeline (run whenever packages/contracts changes)
pnpm --filter @sellox/contracts openapi:generate
pnpm --filter @sellox/contracts codegen:dart
cd app && dart run build_runner build --delete-conflicting-outputs

# Database migrations & spatial/integration suite
DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma migrate deploy
pnpm --filter @sellox/db test

# Flutter verification
cd app && flutter analyze && flutter test
```
