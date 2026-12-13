# 02 — System Architecture

> **Title:** Sell-Ox — System Architecture Specification  
> **Status:** Baseline v1.0  
> **Date:** 2026-12-13  
> **Audience:** Lead/Architect agent, implementing agents (`app`, `api`, `workers`, `mcp`, `packages/*`, `admin`), DevOps/SRE, security & QA  
> **Related docs:** [INITIAL_PLAN.md](./INITIAL_PLAN.md) · [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) (canonical contract — wins on any conflict) · [01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md) · [03_DATABASE_DESIGN.md](./03_DATABASE_DESIGN.md) · [04_BACKEND_API_SPEC.md](./04_BACKEND_API_SPEC.md) · [05_MCP_SERVER_SPEC.md](./05_MCP_SERVER_SPEC.md) · [07_FLUTTER_APP_ARCHITECTURE.md](./07_FLUTTER_APP_ARCHITECTURE.md) · [11_INTELLIGENCE_TRUST_SAFETY.md](./11_INTELLIGENCE_TRUST_SAFETY.md) · [13_DEVOPS_ENVIRONMENTS.md](./13_DEVOPS_ENVIRONMENTS.md)

> [!IMPORTANT]
> Sell-Ox is a **greenfield** project; no application source code exists yet under `sell-ox/`. All canonical identifiers (directory layout, enums, routes, queues, MCP tools, env vars, limits) strictly follow [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md). Any proposed additions or clarifications discovered during architectural design are explicitly isolated in [§9 Proposed Contract Changes](#9-proposed-contract-changes) rather than silently altering canonical names.

---

## Table of Contents

1. [Architectural Goals & Principles](#1-architectural-goals--principles)
2. [High-Level System Context & Container Topology](#2-high-level-system-context--container-topology)
3. [Monorepo & Package Boundary Architecture](#3-monorepo--package-boundary-architecture)
4. [Runtime Module Architecture](#4-runtime-module-architecture)
5. [Key End-to-End Runtime Sequences](#5-key-end-to-end-runtime-sequences)
6. [Cross-Cutting Technical Designs](#6-cross-cutting-technical-designs)
7. [Deployment & Network Topology](#7-deployment--network-topology)
8. [Architecture Decision Records (ADR-001 through ADR-012)](#8-architecture-decision-records-adr-001-through-adr-012)
9. [Proposed Contract Changes](#9-proposed-contract-changes)

---

## 1. Architectural Goals & Principles

Sell-Ox is designed from day one to be built concurrently by parallel AI engineering agents while serving two equally first-class consumers: a **map-first Flutter mobile app** and **external AI agents over MCP**. Every structural decision optimizes for parallel build velocity, zero-drift contracts, strict privacy/trust boundaries, and low operational overhead at launch.

| Principle | Architectural Choice | Why It Fits Sell-Ox |
|---|---|---|
| **Strict Module Boundaries** | Acyclic pnpm + Turborepo package DAG (`contracts` → `config` → `db` / `intelligence` → `domain` → runtimes) | Parallel agents can implement `api/`, `workers/`, `mcp/`, and `app/` concurrently without circular imports, shared-state leakage, or file collisions. |
| **Contract-First Schema & Codegen** | Zod schemas in `packages/contracts` generate OpenAPI 3.1 JSON (`openapi.json`), Fastify validators, MCP tool JSON schemas, and Dart `freezed` DTOs | Eliminates runtime type skew between TypeScript services, Flutter mobile models, and MCP tool callers. CI fails on any contract drift. |
| **Schema-Driven Category Modes** | Top-bar modes (`all`, `real_estate`, `motors`, `gadgets`, `appliances`, `furniture`) and category attribute trees live as versioned JSONB schemas in `categories` | Adding Phase 3 modes (`fashion`, `hobbies`, `pets`, `commercial`, `free`) or new category attributes requires data/config changes rather than mobile app releases or MCP rewrites. |
| **Lean Synchronous Request Path + Async Worker Offloading** | REST requests commit state + dispatch jobs to BullMQ (`media.process`, `listing.embed`, `listing.risk_scan`, `alerts.match`, `chat.risk_scan`, `notifications.push`) | Keeps REST API p95 latency low despite heavy image resizing (`sharp`), 768-dim embedding calls, perceptual-hash scans, and spatial alert fan-out. |
| **Zero-Trust MCP Boundary + HITL** | Dedicated `mcp/` host with PAT/OAuth 2.1, least-privilege scopes, per-tier quotas, PII/exact-coordinate redaction, audit logging, and `AgentAction` approval gates | External AI clients (`Claude`, `Gemini`, `ChatGPT`, `Cursor`, `VS Code`) cannot bypass privacy rules, scrape unbounded tables, or mutate public state / contact humans without explicit user consent. |
| **Hyperlocal & Bilingual (`en`/`ml`) First** | PostGIS SRID 4326 (`geography(Point,4326)` / `Polygon`), bilingual `localities` gazetteer, deterministic coordinate fuzzing, and `Accept-Language: en\|ml` | Launch in Thiruvananthapuram (Kazhakkoottam/Technopark) requires metre-accurate spatial queries, plot polygons, Malayalam + Manglish search, and strict seller location safety. |
| **Provider-Agnostic Integrations** | Clean port interfaces for `IntelligenceProvider`, `OtpProvider`, `MapTileConfig`, `RoutingProvider`, and `PaymentGateway` | Enables full local/offline development (`mock`/`console`/MinIO/OSM) and seamless provider swaps in production (Gemini, MSG91, R2, MapTiler/OSRM, Razorpay) without touching domain code. |

### Architecture Quality & Performance Targets

> [!NOTE]
> The numerical targets below are **engineering design budgets** governing caching, indexing, and Render sizing prior to load testing.

| Metric | Target | Enforcement Mechanism |
|---|---|---|
| REST read p95 (`GET /v1/listings/:id`, `GET /v1/map/listings`) | < 150 ms | Redis cluster/detail cache + PostGIS GiST index + pooled Neon connections |
| Hybrid search p95 (`GET /v1/search`) | < 300 ms | Spatial pre-filter before FTS/trigram/HNSW RRF fusion |
| NL parse p95 (`POST /v1/search/parse`) | < 900 ms | Redis query parse cache + local gazetteer lookup + Gemini Flash |
| Media processing completion (`media.process`) | < 5 s / image | Direct R2 presigned PUT + worker `sharp` WebP pipeline |
| Socket.IO message delivery p95 | < 200 ms | In-memory fast emit via `@socket.io/redis-adapter` |
| Zero exact-location / PII leakage | 100% | Domain DTO projections strip `location`, `phone`, `email` before serialization |

---

## 2. High-Level System Context & Container Topology

Sell-Ox separates interactive client ingress (`api/`, `mcp/`, `admin/`) from asynchronous compute (`workers/`), anchored on Neon PostgreSQL 16 (relational + spatial + vector + full-text), Upstash Redis (cache, queues, pub/sub, rate limits), and Cloudflare R2 (media storage behind CDN).

```mermaid
flowchart TB
    subgraph Clients["Client Layer"]
        APP["Flutter Mobile App (app/) - Riverpod, FlutterMap, Dio, Socket.IO"]
        ADMIN["Admin Console (admin/, Phase 3) - Next.js 15 App Router"]
        EXT_AI["External MCP Clients (Claude, Gemini, ChatGPT, Cursor, VS Code)"]
        LOCAL_AI["Local Desktop AI Clients (via packages/mcp-stdio bridge)"]
    end

    subgraph Edge["Edge & Ingress"]
        CDN["Cloudflare CDN (CDN_BASE_URL public media)"]
        INGRESS["Render TLS Ingress (api.sellox.app, mcp.sellox.app, admin.sellox.app)"]
    end

    subgraph Compute["Render Singapore Compute"]
        API["Core API & Realtime (api/) - Fastify 5, Zod, Socket.IO /rt, /internal/mcp"]
        MCP["MCP Server (mcp/) - Streamable HTTP /mcp, OAuth 2.1 & PAT"]
        WORKERS["Background Workers (workers/) - BullMQ, Cron Schedulers, Redis Emitter"]
    end

    subgraph Data["Managed Data & Storage"]
        PG["Neon PostgreSQL 16 (PostGIS, pgvector, pg_trgm, unaccent, citext)"]
        REDIS["Upstash Redis TLS (Cache, BullMQ, Rate Limits, Idempotency, Adapter)"]
        R2["Cloudflare R2 / MinIO S3 (Private raw uploads & Processed WebP variants)"]
    end

    subgraph External["External Service Providers"]
        GEMINI["Gemini API (IntelligenceProvider - LLM, Vision, 768d Embeddings)"]
        AUTH_EXT["OTP Provider (MSG91 / Twilio) & Google OAuth"]
        FCM["FCM / APNs (Push Notifications)"]
        MAPS["Map Tiles Provider & OSRM / Valhalla Routing"]
        PAY["Payment Gateway (Phase 2 Boosts - Razorpay Checkout & Webhooks)"]
        OBS["Sentry & OpenTelemetry Collector"]
    end

    APP -->|"REST /v1 + Socket.IO /rt"| INGRESS
    APP -->|"Presigned PUT (raw) / GET (public)"| R2
    APP -->|"Public WebP GET"| CDN
    APP -->|"Tiles (env-configured URL)"| MAPS
    ADMIN -->|"HTTPS /v1/admin/*"| INGRESS
    EXT_AI -->|"Streamable HTTP POST/GET /mcp"| INGRESS
    LOCAL_AI -->|"stdio JSON-RPC"| EXT_AI
    LOCAL_AI -->|"HTTPS /mcp"| INGRESS

    INGRESS --> API
    INGRESS --> MCP
    INGRESS --> ADMIN

    MCP -->|"Shared @sellox/domain + Read Queries"| PG
    MCP -->|"Rate limits, Quotas, Cache"| REDIS
    MCP -->|"Writes & HITL (/internal/mcp)"| API

    API -->|"Prisma 6 + $queryRaw"| PG
    API -->|"Cache, Idempotency, BullMQ, Socket Pub/Sub"| REDIS
    API -->|"Presigned URLs"| R2
    API -->|"NL Parse, Fair Price, Search"| GEMINI
    API -->|"OTP / Google Verify"| AUTH_EXT
    API -->|"ETA Matrix"| MAPS
    API -->|"Boost Checkout & Webhooks"| PAY

    WORKERS -->|"BullMQ Consume & Socket Redis Emitter"| REDIS
    WORKERS -->|"Prisma 6 + Embeddings + Scans"| PG
    WORKERS -->|"Read Raw / Write WebP Variants"| R2
    WORKERS -->|"Drafts, Embeddings, Risk"| GEMINI
    WORKERS -->|"Push Delivery"| FCM

    CDN --> R2
    API -.->|"Errors & OTel Traces"| OBS
    MCP -.->|"Errors & OTel Traces"| OBS
    WORKERS -.->|"Errors & OTel Traces"| OBS
```

### Container Inventory & Port Mapping

| Container / Service | Canonical Path | Tech Stack | Local Port | Prod Endpoint | Statefulness & Scaling |
|---|---|---|---|---|---|
| **Mobile App** | `app/` | Flutter stable, Riverpod 2, `go_router`, `flutter_map`, `dio`, `freezed` | — | Android / iOS stores | Client device state + offline map/draft cache |
| **Core API & Realtime** | `api/` | Node.js 22 LTS, TypeScript, Fastify 5, Zod, Socket.IO `/rt` | `4100` | `https://api.sellox.app` | Stateless HTTP + Redis-adapted WebSockets; horizontal autoscaling |
| **MCP Server** | `mcp/` | Node.js 22 LTS, TypeScript, `@modelcontextprotocol/sdk` | `4200` | `https://mcp.sellox.app/mcp` | Stateless/Redis-session Streamable HTTP; horizontal autoscaling |
| **Background Workers** | `workers/` | Node.js 22 LTS, TypeScript, BullMQ, `sharp`, `@socket.io/redis-emitter` | — | Render Background Worker | Stateless queue consumers + singleton Redis Job Schedulers |
| **Admin Console (P3)** | `admin/` | Next.js 15 (App Router), TypeScript | `4300` | `https://admin.sellox.app` | Stateless SSR/RSC frontend calling `api/` `/v1/admin/*` |
| **Local MCP Bridge** | `packages/mcp-stdio/` | Node.js CLI (`npx @sellox/mcp-stdio`) | stdio | Bridges to `mcp.sellox.app` | Local CLI process per desktop AI client |
| **Primary Database** | `infra/docker/` / Neon | PostgreSQL 16 (`postgis`, `vector`, `pg_trgm`, `unaccent`, `citext`) | `5433` | Neon Singapore (`DATABASE_URL` / `DIRECT_URL`) | Managed serverless Postgres |
| **Cache & Queue Bus** | `infra/docker/` / Upstash | Redis 7 (`noeviction` for queue integrity) | `6380` | Upstash Singapore (`rediss://`) | In-memory + AOF persistence |
| **Object Storage** | `infra/docker/` / R2 | MinIO (dev) / Cloudflare R2 (prod) | `9000` / `9001` | R2 S3 API + `CDN_BASE_URL` | Durable object storage |

---

## 3. Monorepo & Package Boundary Architecture

Sell-Ox uses **pnpm workspaces + Turborepo** for all TypeScript applications and libraries (`api/`, `workers/`, `mcp/`, `admin/`, `packages/*`), while `app/` (Flutter) sits at the repository root outside pnpm (`D-19`) and consumes generated OpenAPI + Dart contracts.

> [!NOTE]
> Per `00_FOUNDATION_DECISIONS.md` §3, deployable services sit at root paths (`api/`, `workers/`, `mcp/`, `admin/`, `app/`) rather than under an `apps/` subdirectory. Their pnpm workspace names use the `@sellox/*` scope (`@sellox/api`, `@sellox/workers`, `@sellox/mcp`, `@sellox/admin`, `@sellox/contracts`, `@sellox/config`, `@sellox/db`, `@sellox/intelligence`, `@sellox/domain`, `@sellox/mcp-stdio`).

### Workspace Dependency DAG

```mermaid
flowchart BT
    CFG["packages/config (@sellox/config - env Zod, Pino logger, constants)"]
    CTR["packages/contracts (@sellox/contracts - Zod DTOs, Category Schemas, openapi.json)"]
    DB["packages/db (@sellox/db - Prisma 6, PostGIS/pgvector $queryRaw, seeds)"]
    INT["packages/intelligence (@sellox/intelligence - IntelligenceProvider, Gemini/Mock)"]
    DOM["packages/domain (@sellox/domain - Business logic, fuzzing, RRF, fair-price)"]

    API["api/ (@sellox/api - Fastify 5, Socket.IO /rt, /internal/mcp)"]
    WRK["workers/ (@sellox/workers - BullMQ processors, Cron, Redis Emitter)"]
    MCP["mcp/ (@sellox/mcp - Streamable HTTP MCP host, OAuth/PAT)"]
    STDIO["packages/mcp-stdio (@sellox/mcp-stdio - stdio-to-HTTP bridge)"]
    ADM["admin/ Phase 3 (@sellox/admin - Next.js 15 console)"]
    APP["app/ (Flutter sellox - freezed + json_serializable)"]

    CTR --> CFG
    DB --> CFG
    DB --> CTR
    INT --> CFG
    INT --> CTR
    DOM --> CFG
    DOM --> CTR
    DOM --> DB
    DOM --> INT

    API --> CFG
    API --> CTR
    API --> DB
    API --> INT
    API --> DOM

    WRK --> CFG
    WRK --> CTR
    WRK --> DB
    WRK --> INT
    WRK --> DOM

    MCP --> CFG
    MCP --> CTR
    MCP --> DB
    MCP --> INT
    MCP --> DOM

    STDIO --> CFG
    ADM --> CTR
    APP -.->|"OpenAPI -> Dart codegen"| CTR
```

### Package Responsibilities & Forbidden Import Rules

To prevent spaghetti coupling when multiple agents work in parallel, ESLint `no-restricted-imports` / `eslint-plugin-boundaries` and TypeScript project references enforce the following boundaries in CI:

| Workspace | Primary Responsibilities | Allowed Dependencies | Strictly Forbidden Imports |
|---|---|---|---|
| `packages/config` | Typed Zod env validation (`parseEnv`), Pino logger builder, canonical limits & constants (`00` §14), i18n message catalogs (`en`/`ml`) | `zod`, `pino` | All other `@sellox/*` packages, Prisma, Fastify, Redis |
| `packages/contracts` | Canonical enums (`00` §5), REST request/response Zod DTOs, Socket.IO event schemas, BullMQ job payload schemas, Category Schema JSON validator, OpenAPI 3.1 generator | `@sellox/config`, `zod`, `@asteasolutions/zod-to-openapi` | `@sellox/db`, `@prisma/client`, `fastify`, `ioredis`, `bullmq`, `@sellox/domain` |
| `packages/db` | Prisma 6 schema & migrations, connection pool singleton, typed `$queryRaw` geo/vector/FTS repository helpers, transactional wrapper, seed scripts | `@sellox/config`, `@sellox/contracts`, `@prisma/client` | `fastify`, `socket.io`, `bullmq`, `@sellox/domain`, `@sellox/intelligence` |
| `packages/intelligence` | `IntelligenceProvider` interface, Gemini SDK implementation (LLM, Vision, 768d embeddings), deterministic `mock` provider, prompt templates, circuit breaker | `@sellox/config`, `@sellox/contracts`, `@google/genai` | `@sellox/db`, `@prisma/client`, `fastify`, `bullmq`, `ioredis` |
| `packages/domain` | Pure domain state machines (Listing, Offer, Visit, AgentAction), deterministic location fuzzing, fair-price band & `best_value` scoring, hybrid RRF SQL query composer, scam/risk rule evaluators, pHash Hamming distance, MCP scope/quota policies | `@sellox/config`, `@sellox/contracts`, `@sellox/db`, `@sellox/intelligence` | `fastify`, `socket.io`, `bullmq`, `@modelcontextprotocol/sdk`, `next` |
| `api/` | Fastify 5 HTTP routes (`/v1/*`, `/internal/mcp/*`), JWT/OTP/Google auth, rate limiter, idempotency middleware, Socket.IO `/rt` gateway, BullMQ queue producers | `@sellox/{config,contracts,db,intelligence,domain}`, `fastify`, `socket.io`, `bullmq`, `ioredis` | Direct imports from `workers/`, `mcp/`, `admin/`, `app/` |
| `workers/` | BullMQ worker pools (11 queues), singleton Job Schedulers, `sharp` image pipeline, `@socket.io/redis-emitter`, FCM client | `@sellox/{config,contracts,db,intelligence,domain}`, `bullmq`, `ioredis`, `sharp`, `@socket.io/redis-emitter` | `fastify`, direct imports from `api/`, `mcp/`, `admin/` |
| `mcp/` | Streamable HTTP server (`/mcp`), PAT/OAuth 2.1 authentication, resource/prompt/tool handlers, Redis rate/export quotas, `McpAuditLog` writer, HTTP client to `/internal/mcp/*` | `@sellox/{config,contracts,db,intelligence,domain}`, `@modelcontextprotocol/sdk`, `ioredis` | Direct DB mutations to core marketplace tables (`listings`, `offers`, `messages`, `watches`, `saved_searches`); `fastify`, `bullmq` |
| `packages/mcp-stdio` | Thin CLI wrapping local `stdin`/`stdout` JSON-RPC to remote `POST/GET {MCP_PUBLIC_BASE_URL}/mcp` with Bearer PAT | `@sellox/config`, `@modelcontextprotocol/sdk` | `@sellox/db`, `@sellox/domain`, `@sellox/intelligence`, `ioredis` |
| `admin/` (P3) | Next.js 15 App Router UI for moderation queues, duplicate-photo clusters, category schema editor, MCP abuse console | `@sellox/contracts` | `@sellox/db`, `@sellox/domain`, `@prisma/client`, `ioredis` (must call `api/` `/v1/admin/*` over HTTPS) |

### Turborepo Pipeline & Contract-to-Dart Sync

1. **Turborepo Task Graph (`turbo.json`):**
   - `contracts#build` & `contracts#openapi:generate` run first, producing compiled TypeScript declarations and `packages/contracts/dist/openapi.json`.
   - `db#generate` runs `prisma generate` before `domain`, `api`, `workers`, or `mcp` typecheck/build.
   - `build`, `typecheck`, `lint`, and `test` depend on `^build` so downstream packages consume freshly built types.
2. **OpenAPI & Dart Zero-Drift Sync Pipeline:**
   - **Step 1 (Single Source):** Agents update Zod schemas and canonical enums in `packages/contracts/src/`.
   - **Step 2 (OpenAPI Generation):** `pnpm --filter @sellox/contracts openapi:generate` registers all route schemas and emits deterministic, sorted `packages/contracts/dist/openapi.json`.
   - **Step 3 (Dart Codegen):** `pnpm --filter @sellox/contracts codegen:dart` (invoking `tooling/scripts/gen-dart-contracts.ts` + `dart run build_runner build --delete-conflicting-outputs` inside `app/`) regenerates:
     - `freezed` + `json_serializable` DTOs under `app/lib/core/api/generated/models/`
     - Canonical Dart `enum` files with `@JsonValue('UPPER_CASE')` annotations (`00` §5)
     - Typed API route/endpoint constants
   - **Step 4 (CI Drift Guard):** GitHub Actions runs `openapi:generate` + `codegen:dart` and checks `git diff --exit-code packages/contracts/dist/openapi.json app/lib/core/api/generated/`. Any PR altering API contracts without regenerated Dart artifacts fails immediately.

---

## 4. Runtime Module Architecture

### 4.1 `api/` — Fastify 5 + Socket.IO `/rt`

`api/` serves public REST traffic (`/v1/*`), realtime WebSocket connections (`/rt`), health probes (`/health`), and authenticated internal MCP service mutations (`/internal/mcp/*`).

#### Plugin Stack & Request Lifecycle Order

Fastify plugins register in strict encapsulation order during server bootstrap:

1. **Infrastructure & Telemetry:** `@fastify/env` / `@sellox/config` validation → OpenTelemetry instrumentation → Pino logger → `@sellox/db` Prisma pool → `ioredis` client → S3 client → BullMQ queue producers.
2. **HTTP Hardening:** `@fastify/helmet` (strict security headers, CSP disabled for API JSON) → `@fastify/cors` (explicit mobile/admin origin allowlist) → `@fastify/sensible` → `fastify-type-provider-zod` (`validatorCompiler` and `serializerCompiler`).
3. **Realtime Gateway:** Socket.IO server attached to Fastify's Node `http.Server` on namespace `/rt`, wired to `@socket.io/redis-adapter` (dual pub/sub `ioredis` connections).

Every incoming HTTP request traverses the exact hook pipeline below:

```mermaid
flowchart LR
    REQ["Incoming HTTP Request"] --> H1["1. onRequest: RequestId & Traceparent (X-Request-Id, Accept-Language, X-Client)"]
    H1 --> H2["2. onRequest: Helmet & CORS"]
    H2 --> H3["3. onRequest: Edge IP Rate Limit (60 req/min anonymous via Redis)"]
    H3 --> H4["4. preHandler: Auth Resolver (Bearer JWT / Internal Service Token)"]
    H4 --> H5["5. preHandler: User Rate Limit & Idempotency (120 req/min + Idempotency-Key)"]
    H5 --> H6["6. preValidation: Zod Type Provider (params, query, headers, body)"]
    H6 --> H7["7. Controller to @sellox/domain (DB Tx, BullMQ Enqueue, Socket Emit)"]
    H7 --> H8["8. onSend: Envelope & Headers (data/meta, RateLimit-*, X-Request-Id)"]
    H7 -.->|"Error thrown"| ERR["Global Error Serializer (Canonical error.code + i18n en/ml)"]
```

- **Request ID & Locale:** If client passes a valid `X-Request-Id` (alphanumeric/`_`/`-`, ≤ 64 chars), it is reused; otherwise `req_<ulid>` is generated and returned in `X-Request-Id` and any error body. `Accept-Language` resolves to `en` or `ml` (default `en`).
- **Rate Limit Headers:** All rate-limited endpoints emit `RateLimit-Limit`, `RateLimit-Remaining`, and `RateLimit-Reset` (`00` §8) using an atomic Redis Lua sliding-window counter.
- **Global Error Serializer:** Maps `ZodError` → `VALIDATION_ERROR` (400), domain exceptions → exact canonical codes (`LISTING_NOT_EDITABLE`, `INVALID_STATE_TRANSITION`, `OFFER_NOT_ALLOWED`, `INSUFFICIENT_SCOPE`, etc.), Prisma `P2002` → `CONFLICT` (409), Prisma `P2025` → `NOT_FOUND` (404), and unknown errors → `INTERNAL_ERROR` (500) logged to Sentry without stack leakage.

#### Clean Module Folder Layout (`api/src/`)

```text
api/src/
├── app.ts                      # Fastify builder + plugin registration
├── server.ts                   # HTTP listener + graceful SIGTERM/SIGINT drain
├── plugins/
│   ├── auth.ts                 # authenticate, optionalAuth, requireRole, internalServiceAuth
│   ├── error-handler.ts        # Canonical { error: { code, message, details, requestId } }
│   ├── idempotency.ts          # Redis + DB Idempotency-Key guard
│   ├── otel.ts                 # W3C traceparent extraction & span tagging
│   ├── rate-limit.ts           # Sliding-window Redis limiter (IP & user)
│   ├── queues.ts               # BullMQ Queue registry (typed job dispatchers)
│   ├── redis.ts                # ioredis client + health check
│   ├── s3.ts                   # R2 / MinIO presigner
│   └── zod.ts                  # fastify-type-provider-zod setup
├── realtime/
│   ├── socket-server.ts        # Socket.IO /rt setup + @socket.io/redis-adapter
│   ├── auth-handshake.ts       # JWT verification on socket.handshake.auth.token
│   ├── room-handlers.ts        # conversation:join, conversation:leave, typing
│   └── broadcaster.ts          # Typed emit helpers matching 00 §9 events
└── modules/
    ├── health/                 # GET /health, GET /v1/meta/version
    ├── auth/                   # OTP request/verify, Google, refresh, logout
    ├── me/                     # Profile, devices, my listings, my stats
    ├── config/                 # Modes, categories, schemas, localities search
    ├── listings/               # CRUD, publish, mark-sold, reserve, renew, similar, views
    ├── media/                  # Upload URLs, completion, reorder, delete
    ├── search/                 # Structured, NL parse, image search
    ├── map/                    # Clustered viewport, boundaries, heatmap
    ├── questions/              # Public listing Q&A
    ├── watchlist/              # Watchlist CRUD
    ├── saved-searches/         # Saved searches CRUD + spatial polygons
    ├── conversations/          # Threads, messages, read, archive, masked call
    ├── offers/                 # Offer, accept, decline, counter, withdraw
    ├── visits/                 # Schedule, confirm, reschedule, cancel, complete, safe spots
    ├── reviews/                # Post-deal ratings
    ├── users/                  # Public seller profile, user listings, blocks
    ├── reports/                # User/listing/message reports
    ├── notifications/          # List, mark read, unread count
    ├── intel/                  # Price estimate, market stats, price trend
    ├── ai/                     # AI listing draft trigger + job polling
    ├── agent-actions/          # Inbox list, detail, approve, reject
    ├── ai-connect/             # PATs, MCP activity, connected MCP clients
    ├── boosts/                 # Phase 2 plans, checkout, payment webhook
    ├── admin/                  # Phase 3 /v1/admin/* moderation & schema endpoints
    └── internal/               # /internal/mcp/* service-authenticated bridge
```

---

### 4.2 `workers/` — BullMQ Topology, Singleton Schedulers & Socket Bridge

`workers/` executes all asynchronous, CPU-intensive, AI-bound, and scheduled workloads out-of-band from the HTTP cycle.

#### Horizontal Scaling vs Singleton Cron Schedulers

- **Worker Scaling:** `workers/` runs as stateless Node.js processes consuming from Redis. Each worker instance sets `concurrency` per queue and `lockDuration` appropriate for the job's SLA. Multiple worker instances can run simultaneously without duplicate job execution because BullMQ acquires atomic Redis locks per job.
- **Singleton Scheduler Registration:** Cron jobs (`listing.expire`, `alerts.digest`, `intel.aggregate`, `agent_actions.expire`) use **BullMQ Job Schedulers** (`queue.upsertJobScheduler(schedulerId, { pattern, tz }, { name, data })`) with deterministic `schedulerId` keys. Even if 4 worker replicas boot simultaneously, Redis stores one idempotent schedule definition and dispatches exactly one job per cron tick.
- **Socket.IO Emitter Bridge:** `workers/` never opens a WebSocket listener port. Instead, `workers/src/lib/socket-emitter.ts` wraps `@socket.io/redis-emitter` connected to the shared `REDIS_URL` instance. When `chat.risk_scan`, `listing.expire`, `agent_actions.expire`, or `ai.listing_draft` finishes a user-visible state change, it invokes `emitter.of('/rt').to('user:' + userId).emit(...)`, and all `api/` processes forward the packet to connected mobile sockets via `@socket.io/redis-adapter`.

#### Canonical Queue Topology (`00` §10)

| Queue Name | Trigger / Producer | Type & Cadence | Concurrency | Retry & Backoff | Timeout | Side Effects |
|---|---|---|---|---|---|---|
| `media.process` | `POST /v1/media/:id/complete` | Event | 4 | 3 attempts, exp 2s | 60 s | Magic-byte check, `sharp` WebP variants (`320`, `720`, `1600`), EXIF strip (preserve `captureTime`), 64-bit pHash, R2 write, `ListingMedia -> READY`, trigger `listing.risk_scan` if listing `ACTIVE` |
| `listing.embed` | Listing publish / significant update | Event | 5 | 4 attempts, exp 5s | 30 s | Calls `IntelligenceProvider` for `768`-dim text & image vectors; upserts `listing_embeddings` via `$executeRaw` |
| `listing.risk_scan` | Listing publish/update, `media.process` ready | Event | 5 | 3 attempts, exp 3s | 30 s | pHash Hamming duplicate check, price anomaly vs segment IQR, new-account velocity, relist spam, prohibited-content check → writes `RiskSignal`; auto-holds HIGH risk listing to `PENDING_REVIEW` |
| `listing.expire` | BullMQ Job Scheduler | Cron (`0 * * * *` UTC) | 1 | 3 attempts, exp 10s | 120 s | Transitions past-due `ACTIVE` listings to `EXPIRED`; sends `LISTING_EXPIRING` (3 days prior) and `LISTING_EXPIRED` notifications |
| `alerts.match` | Listing transitions to `ACTIVE` | Event | 8 | 3 attempts, exp 2s | 45 s | Evaluates `SavedSearch` (`INSTANT` frequency) spatial + JSONB filters, deduplicates via `saved_search_matches`, respects quiet hours, creates `Notification(NEW_MATCH)`, enqueues `notifications.push` |
| `alerts.digest` | BullMQ Job Scheduler | Cron (Daily `08:00 IST`, Weekly Mon `08:00 IST`) | 2 | 3 attempts, exp 10s | 300 s | Aggregates queued `DAILY` / `WEEKLY` matches per user into single digest notifications + push |
| `notifications.push` | Any `Notification` write | Event | 15 | 5 attempts, exp 2s | 15 s | Looks up `devices`, renders `en`/`ml` push payload + `sellox://` route, delivers via FCM/APNs, deletes invalid tokens |
| `ai.listing_draft` | `POST /v1/ai/listing-draft` (P2) | Event | 3 | 2 attempts, exp 5s | 60 s | Vision + LLM draft extraction via `IntelligenceProvider`; updates `AiJob`, emits Socket/push notification |
| `intel.aggregate` | BullMQ Job Scheduler | Cron (Nightly `02:00 IST`) | 1 | 3 attempts, exp 30s | 600 s | Computes P25/median/P75 fair-price bands, price trends, days-on-market, and pre-warms area heatmap aggregates |
| `agent_actions.expire` | BullMQ Job Scheduler | Cron (`*/15 * * * *`) | 1 | 3 attempts, exp 5s | 60 s | Expires `AgentAction` in `PENDING` older than `24 h` → `EXPIRED`; emits `agent_action:updated` via Redis Emitter |
| `chat.risk_scan` | `POST /v1/conversations/:id/messages` | Event | 10 | 3 attempts, exp 2s | 15 s | Detects advance-payment asks, payment QR images, off-platform links, OTP solicitation, mass messaging; logs `RiskSignal`, appends `SYSTEM` warning message & emits `message:new` |

Failed jobs exceeding max retries move to Redis dead-letter retention (`removeOnFail: { age: 7 * 86400, count: 5000 }`) and raise a Sentry alert tagged with `queueName` and `jobId`.

---

### 4.3 `mcp/` — Streamable HTTP MCP Host

`mcp/` implements the official **Sell-Ox MCP server** (`serverInfo.name = "sellox"`, version synced with `mcp/package.json`) over **Streamable HTTP** (`POST/GET {MCP_PUBLIC_BASE_URL}/mcp`, local `http://localhost:4200/mcp`).

#### Internal Architecture Layers

```mermaid
flowchart TB
    CLIENT["MCP Client (Claude / Gemini / ChatGPT / Cursor / mcp-stdio)"] -->|"POST/GET /mcp"| HTTP["HTTP Adapter + CORS + OAuth Metadata Routes"]
    HTTP --> AUTH["Token & Principal Resolver (Anonymous | PAT sx_pat_* | OAuth 2.1 Token)"]
    AUTH --> RL["Redis Quota & Rate Limiter (Hourly / Daily Call & Export Row Metering)"]
    RL --> DISPATCH["MCP Tool / Resource / Prompt Router (Zod Validation + Scope Check)"]

    DISPATCH -->|"Read & Analysis Tools (19), Resources & Prompts"| READ_SVC["@sellox/domain + @sellox/db (Read-Only) + @sellox/intelligence (Fuzzing & PII Redaction)"]
    DISPATCH -->|"Write & HITL Tools (9)"| WRITE_BRIDGE["Internal Service Client (POST API_INTERNAL_BASE_URL/internal/mcp/* + MCP_INTERNAL_SERVICE_TOKEN)"]

    DISPATCH -->|"Every Call (Async Buffered)"| AUDIT["McpAuditLog Writer -> PostgreSQL"]
```

#### Key Design Decisions Inside `mcp/`

1. **Token Resolution & Scopes:**
   - **Anonymous:** No `Authorization` header → principal `{ kind: 'ANONYMOUS', scopes: ['listings:read', 'market:read'], tier: 'ANON' }`. Only read/discovery/analysis tools without export (`export_results` blocked) are allowed; rate limited to `30 calls/hour/IP`.
   - **PAT (Phase 1+):** `Bearer sx_pat_...` → SHA-256 hashed → lookup in Redis cache (`auth:pat:{hash}`, 60s TTL) falling back to `api_tokens` (`kind = PAT`). Checks `revokedAt IS NULL`, `expiresAt > now`, user `status = ACTIVE`.
   - **OAuth 2.1 + PKCE (Phase 2):** Implements RFC 9728 (`/.well-known/oauth-protected-resource`), RFC 8414 (`/.well-known/oauth-authorization-server`), Dynamic Client Registration (`POST /oauth/register` → `mcp_clients`), authorization endpoint (`GET /oauth/authorize` delegating login/consent to Sell-Ox auth UI), and PKCE `S256` token exchange (`POST /oauth/token` → `oauth_authorization_codes` → `api_tokens` with `kind = OAUTH_ACCESS`).
2. **Shared `@sellox/domain` Reads vs Internal Service Writes (No Raw Public Loopback):**
   - **Reads:** `mcp/` never loops back through public HTTP for reads or market analytics. It invokes `@sellox/domain` directly over pooled Neon read queries, saving an HTTP hop and ensuring 100% identical ranking, fair-price bands, category schemas, and location fuzzing.
   - **Writes & HITL:** `mcp/` **never** writes directly to core marketplace tables (`listings`, `offers`, `messages`, `saved_searches`, `watches`, `agent_actions`). Instead, write tools call `api/`'s private internal router (`${API_INTERNAL_BASE_URL}/internal/mcp/*`) over Render's private network using `MCP_INTERNAL_SERVICE_TOKEN` + verified actor headers. This guarantees `api/` executes all transactional state checks, idempotency, BullMQ job scheduling, and Socket.IO `/rt` notifications in one place.
   - *(Phase 1 Enforcement)*: Per `D-14`, write tools return `FORBIDDEN` / remain unregistered or disabled by feature flag in Phase 1 until Phase 2 launches.
3. **Human-in-the-Loop (`AgentAction`) Gating:**
   - **Low-risk allowed writes (Phase 2, if scope granted):** `create_listing_draft` (`listings:write`), `save_search` (`alerts:write`), `watch_listing` (`alerts:write`). These execute immediately via `/internal/mcp/*` without blocking on approval.
   - **Approval-gated writes (`00` §11):** `publish_listing`, `update_listing`, `mark_sold`, `renew_listing`, `send_offer`, `ask_seller_question`.
   - On invocation, `api/` creates an `AgentAction` (`status = PENDING`, `expiresAt = now + 24h`, `payloadSnapshot`, localized summary) and emits `agent_action:new` + push notification.
   - If the MCP client supports **MCP Elicitation**, `mcp/` may request synchronous inline confirmation (`elicitation/create`) and immediately finalize if confirmed; otherwise `mcp/` returns a structured payload (`status: "pending_user_approval"`, `code: "APPROVAL_REQUIRED"`, `actionId`, `summary`, `expiresAt`) so the AI client instructs the user to check Sell-Ox's Agent Action Inbox and polls `get_action_status`.
4. **Rate Limiter & Audit Writer:**
   - Redis atomic counters enforce tier limits (`ANON`: 30/hr; `FREE`: 600/day, export ≤ 200 rows/call & 2,000 rows/day; `PRO`: 10,000/day, export ≤ 1,000 rows/call & 20,000 rows/day).
   - Every tool, resource, and prompt call records a `McpAuditLog` row (`userId`, `clientId`, `tokenId`, `tool`, `scopes`, `status`, `durationMs`, `resultCount`, `requestId`) asynchronously via a bounded in-memory batch buffer (flushed every 500 ms or 50 records, drained on `SIGTERM`).

---

## 5. Key End-to-End Runtime Sequences

### 5.1 Explore Map Viewport & Real-Estate Polygon Fetch

When the user pans or zooms `/explore` (`flutter_map`), requests are debounced (`300 ms`) on-device and sent with the current mode, viewport `bbox`, zoom level, and active schema facets.

```mermaid
sequenceDiagram
    actor U as "User (Flutter App)"
    participant API as "Core API (api/)"
    participant REDIS as "Upstash Redis"
    participant DB as "Neon PostgreSQL + PostGIS"

    U->>U: "Pan/zoom map -> 300 ms debounce"
    U->>API: "GET /v1/map/listings?mode=real_estate&bbox=...&zoom=15"
    API->>API: "Validate bbox/zoom/filters via Zod; compute tileBucket + filterHash"
    API->>REDIS: "GET map:tile:real_estate:z15:tileKey:filterHash"
    alt "Cache Hit"
        REDIS-->>API: "Cached { clusters, listings, meta }"
    else "Cache Miss (Single-flight lock)"
        API->>REDIS: "SET lock:map:tile:... NX PX 3000"
        API->>DB: "$queryRaw: ST_Intersects(public_location, bbox) + status = ACTIVE + attr filters"
        Note over DB: "zoom < 14: ST_ClusterDBSCAN grid clusters"
        Note over DB: "zoom >= 14: individual pins + ST_AsGeoJSON(boundary)"
        DB-->>API: "Cluster centroids & sanitized public listings"
        API->>API: "Project DTOs (strip private location, attach fair-price PinVerdict)"
        API->>REDIS: "SET map:tile:... EX 45"
    end
    API-->>U: "200 OK { data: { clusters, listings }, meta }"
    U->>U: "Render mode-colored pins + plot polygons + sync bottom carousel"
```

**Engineering Details:**
- **Spatial Privacy:** Viewport containment (`ST_Intersects`) and clustering run strictly over `public_location` (never private `location`), preventing edge-scraping attacks from inferring exact coordinates by shifting `bbox` boundaries pixel-by-pixel.
- **Polygon Simplification:** Real-estate `boundary` polygons are returned only when `mode=real_estate` (or `all` showing real-estate pins) at `zoom >= 14`, simplified server-side via `ST_SimplifyPreserveTopology(boundary::geometry, tolerance)` to keep payload size bounded under 150 KB per viewport.

---

### 5.2 Listing Publish Flow (Upload → Async AI/Risk Pipeline → Active)

```mermaid
sequenceDiagram
    actor S as "Seller (Flutter App)"
    participant API as "Core API (api/)"
    participant R2 as "Cloudflare R2 (S3)"
    participant Q as "BullMQ (Redis)"
    participant W as "Workers (workers/)"
    participant DB as "Neon PostgreSQL"
    participant AI as "Gemini (IntelligenceProvider)"

    S->>API: "POST /v1/listings (Idempotency-Key, DRAFT + exact location)"
    API->>API: "Compute deterministic fuzzed public_location (250-600 m)"
    API->>DB: "INSERT listings (status=DRAFT, location, public_location)"
    API-->>S: "201 Created { id, publicCode, status: DRAFT }"

    S->>API: "POST /v1/media/upload-url (listingId, mime, sizeBytes)"
    API->>DB: "INSERT listing_media (status=UPLOADING)"
    API-->>S: "200 OK { mediaId, uploadUrl (presigned PUT), rawKey }"
    S->>R2: "PUT uploadUrl (raw image <= 15 MB)"
    S->>API: "POST /v1/media/:id/complete"
    API->>DB: "UPDATE listing_media SET status=PROCESSING"
    API->>Q: "Enqueue media.process (mediaId)"
    Q->>W: "Consume media.process"
    W->>R2: "GET rawKey -> verify magic bytes -> sharp WebP (320/720/1600) -> strip EXIF -> pHash"
    W->>R2: "PUT processed variants (thumb, card, full)"
    W->>DB: "UPDATE listing_media SET status=READY, variants, pHash"

    S->>API: "POST /v1/listings/:id/publish"
    API->>DB: "Tx: validate Category.schema, quota (20/200, 3/24h), service boundary -> ACTIVE"
    API->>Q: "Enqueue listing.embed + listing.risk_scan + alerts.match"
    API-->>S: "200 OK { status: ACTIVE, expiresAt }"

    par "Async Enrichment & Safety Pipeline"
        Q->>W: "Consume listing.embed"
        W->>AI: "Generate 768-dim text + image embeddings"
        AI-->>W: "Vectors"
        W->>DB: "UPSERT listing_embeddings"
    and
        Q->>W: "Consume listing.risk_scan"
        W->>DB: "Query pHash Hamming distance + price IQR + relist velocity"
        W->>AI: "Prohibited-content check (if flagged)"
        alt "HIGH risk detected"
            W->>DB: "Tx: INSERT RiskSignal + UPDATE listings SET status=PENDING_REVIEW"
            W->>Q: "Redis Emitter -> listing:status_changed (seller user room)"
        end
    and
        Q->>W: "Consume alerts.match"
        W->>DB: "Match ACTIVE listing vs SavedSearch (ST_DWithin/ST_Contains + facets)"
        W->>DB: "INSERT saved_search_matches + notifications (NEW_MATCH)"
        W->>Q: "Enqueue notifications.push -> FCM"
    end
```

---

### 5.3 Real-Time Chat, Offer & Visit Negotiation

Writes always go over REST (`00` §9) for idempotency, transactional integrity, and optimistic locking, while Socket.IO `/rt` provides instant fan-out across connected clients and devices.

```mermaid
sequenceDiagram
    actor B as "Buyer (Flutter App)"
    participant API as "Core API + Socket.IO /rt"
    participant REDIS as "Redis Pub/Sub & BullMQ"
    participant DB as "Neon PostgreSQL"
    participant W as "Workers (chat.risk_scan & push)"
    actor S as "Seller (Flutter App)"

    B->>API: "Socket /rt connect (auth: { token: JWT })"
    API-->>B: "Join room user:{buyerId}"
    B->>API: "Emit conversation:join { conversationId }"
    API-->>B: "Verify participant -> join room conversation:{id}"

    B->>API: "POST /v1/conversations/:id/offers (Idempotency-Key, amountInr)"
    API->>DB: "Tx: Check listing ACTIVE, version lock, INSERT Offer (PENDING, 48h TTL) + Message(OFFER) + Conversation.dealStage=NEGOTIATING"
    DB-->>API: "Committed { offer, message, conversation }"
    API->>REDIS: "Socket Adapter publish: offer:updated + message:new + conversation:updated"
    API->>REDIS: "Enqueue chat.risk_scan + check Seller socket presence"
    API-->>B: "201 Created { offer, message } (reconciles optimistic UI)"

    REDIS-->>B: "Socket /rt -> message:new, offer:updated"
    alt "Seller online in /rt"
        REDIS-->>S: "Socket /rt -> message:new, offer:updated, conversation:updated"
    else "Seller offline"
        API->>REDIS: "Enqueue notifications.push (OFFER_RECEIVED)"
        REDIS->>W: "Send FCM Push to Seller devices"
    end

    REDIS->>W: "Consume chat.risk_scan"
    W->>W: "Scan text/QR patterns (advance payment, UPI QR, OTP request, external link)"
    alt "Scam signal detected"
        W->>DB: "INSERT RiskSignal + Message(type=SYSTEM, safety warning)"
        W->>REDIS: "Socket Redis Emitter -> message:new to conversation:{id}"
    end

    S->>API: "POST /v1/offers/:offerId/accept (version)"
    API->>DB: "Tx: Offer -> ACCEPTED, Listing -> RESERVED (optional), Conversation.dealStage -> AGREED"
    API->>REDIS: "Socket Adapter -> offer:updated + conversation:updated"
    API-->>S: "200 OK"
```

---

### 5.4 External AI Client MCP Write Action with In-App HITL Approval

```mermaid
sequenceDiagram
    actor U as "User"
    participant AI as "External AI Client (Claude / Gemini)"
    participant MCP as "MCP Server (mcp/)"
    participant API as "Core API (/internal/mcp & /v1)"
    participant DB as "Neon PostgreSQL"
    participant REDIS as "Redis / BullMQ / Socket Emitter"
    participant APP as "Sell-Ox App (Agent Action Inbox)"

    U->>AI: "Offer 48000 on the best 2021 Activa you found"
    AI->>MCP: "POST /mcp tools/call send_offer(listingId, amountInr=48000)"
    MCP->>MCP: "Resolve PAT/OAuth token, verify offers:write scope & daily quota"
    MCP->>API: "POST /internal/mcp/agent-actions (MCP_INTERNAL_SERVICE_TOKEN)"
    API->>DB: "Tx: validate listing/offer eligibility + INSERT AgentAction(kind=SEND_OFFER, status=PENDING, expiresAt=+24h)"
    API->>REDIS: "Socket /rt -> agent_action:new to user:{userId}"
    API->>REDIS: "Enqueue notifications.push (AGENT_ACTION_PENDING)"
    API-->>MCP: "202 { actionId, status: PENDING, summary }"
    MCP->>DB: "Write McpAuditLog (async buffer)"

    alt "Client supports MCP Elicitation (optional)"
        MCP-->>AI: "elicitation/create (Approve offer 48000?)"
        AI-->>MCP: "Accept / Decline"
    else "Standard In-App HITL (default)"
        MCP-->>AI: "APPROVAL_REQUIRED (pending_user_approval, actionId, summary)"
        REDIS->>APP: "FCM Push + Socket agent_action:new"
        U->>APP: "Open /inbox/agent-actions -> Tap Approve"
        APP->>API: "POST /v1/agent-actions/:id/approve"
        API->>DB: "Tx: CAS PENDING->EXECUTING, execute @sellox/domain.sendOffer(), AgentAction->EXECUTED"
        API->>REDIS: "Emit agent_action:updated + offer:updated + message:new + push AGENT_ACTION_RESULT"
        API-->>APP: "200 OK { agentAction: EXECUTED }"
        AI->>MCP: "tools/call get_action_status(actionId)"
        MCP->>DB: "Read AgentAction status (owner-scoped)"
        MCP-->>AI: "200 OK { status: EXECUTED, result }"
    end
```

---

### 5.5 Hybrid Natural-Language + Spatial + Vector Search

```mermaid
sequenceDiagram
    actor C as "App Client or MCP Client"
    participant API as "API / MCP (@sellox/domain)"
    participant REDIS as "Upstash Redis"
    participant INTEL as "Gemini (IntelligenceProvider)"
    participant DB as "Neon PostgreSQL (PostGIS + pgvector + FTS)"

    C->>API: "POST /v1/search/parse { query: '2020+ swift petrol under 5L near kazhakkoottam', mode: 'motors' }"
    API->>REDIS: "GET nl:parse:motors:en:sha256(query)"
    alt "Parse Cache Miss"
        API->>DB: "Fuzzy lookup localities (pg_trgm + unaccent) for 'kazhakkoottam'"
        DB-->>API: "Locality centroid + polygon + default radius"
        API->>INTEL: "parseSearchQuery(query, categorySchemas, localityHints)"
        INTEL-->>API: "Structured filter JSON + clean semanticQuery"
        API->>API: "Zod-validate parsed attributes against Category.schema"
        API->>REDIS: "SET nl:parse:... EX 3600"
    end
    API-->>C: "200 OK { filters, chips, location, semanticQuery }"

    C->>API: "GET /v1/search?mode=motors&category=motors.car&attr.fuel=petrol&attr.year.min=2020&priceMax=500000&lat=...&lng=...&radiusKm=15&q=swift"
    API->>INTEL: "Embed semanticQuery -> 768-dim queryVector (cached/short timeout; graceful skip on 503)"
    API->>DB: "$queryRaw Hybrid RRF CTE over spatial + attribute filtered ACTIVE pool"
    Note over DB: "1. Spatial filter: ST_DWithin(public_location, point, 15000)"
    Note over DB: "2. FTS: search_tsv @@ websearch_to_tsquery | 3. Trigram: pg_trgm | 4. Vector: text_vec HNSW"
    Note over DB: "5. Reciprocal Rank Fusion (k=60) + boost/trust tie-break"
    DB-->>API: "Top N scored listing IDs + cursor token"
    API-->>C: "200 OK { data: listings (fuzzed public_location), meta: { nextCursor, hasMore } }"
```

---

## 6. Cross-Cutting Technical Designs

### 6.1 Security & Authentication Architecture

1. **Phone OTP & Google Sign-In (`D-01`, `D-20`):**
   - **OTP Generation:** `crypto.randomInt(100000, 999999)` stored in `otp_challenges` as `HMAC-SHA256(JWT_REFRESH_PEPPER, otp + challengeId)` (with per-challenge salt). TTL is **5 min**, max **5 attempts**, and **3 requests / 15 min** per normalized E.164 phone (`+91...`) enforced in Redis + DB (`00` §14).
   - **OTP Provider:** `OTP_PROVIDER=console` logs masked dev OTPs locally; `msg91` / `twilio` sends transactional SMS in production.
   - **Google OAuth:** Verifies ID token signature and `aud` against `GOOGLE_OAUTH_CLIENT_IDS` before upserting `AuthIdentity(provider = GOOGLE)`.
2. **JWT Access Tokens & Rotation (`D-20`):**
   - **Short-lived Access JWT (15 min):** Signed with `JWT_ACCESS_SECRET` (HS256, `kid` header supporting dual-secret rotation during key rollover; Phase 2 `OAUTH_ISSUER` optionally exposes RS256/EdDSA JWKS at `/.well-known/jwks.json`). Claims: `sub` (`userId`), `role`, `sid` (token family ID), `lang`, `iat`, `exp`.
   - **Opaque Refresh Token Rotation (30 days) & Theft Detection:**
     - Issued as 32-byte CSPRNG secret (`sx_rt_<base64url>`). DB stores `SHA-256(token + JWT_REFRESH_PEPPER)` alongside `familyId`, `deviceId`, `expiresAt`, `revokedAt`, `replacedById`.
     - `POST /v1/auth/refresh` locks the token row inside a transaction (`FOR UPDATE`).
     - If `revokedAt IS NOT NULL` (meaning an already-rotated token was replayed), **token theft is assumed**: the entire `familyId` is immediately revoked (`revokedAt = now()`), all active sockets for that session are notified/disconnected, and a `SAFETY_ALERT` notification is triggered.
3. **Device Binding:**
   - Each mobile installation registers a `Device` (`platform`, `deviceToken` FCM/APNs, `appVersion`, `locale`), allowing targeted push delivery and clean session revocation on logout (`POST /v1/auth/logout`).
4. **Personal Access Tokens (`sx_pat_*`) & OAuth 2.1 + PKCE:**
   - **PAT Format:** `sx_pat_<8-char-prefix>_<32-byte-random>`. Only the prefix (for UI display) and `SHA-256(fullToken)` are stored in `api_tokens` (`kind = PAT`, `scopes[]`, `quotaTier`). Plaintext is displayed once upon creation and never logged.
   - **OAuth 2.1 + PKCE (Phase 2):** Supports Dynamic Client Registration (`mcp_clients`), strict redirect URI exact matching, mandatory `code_challenge_method = S256` (`plain` forbidden), 5-minute single-use `OAuthAuthorizationCode`, and scoped `OAUTH_ACCESS` tokens hashed in `api_tokens`.
5. **Input, Media & Edge Hardening:**
   - All REST and MCP arguments pass strict Zod schemas.
   - SQL queries use Prisma parameterized bindings or tagged `$queryRaw` template literals exclusively (zero dynamic SQL string interpolation).
   - Uploaded media is restricted via presigned PUT `Content-Length` (`<= 15 MB`) and validated by file magic bytes inside `workers/`; SVG uploads are rejected for user media to eliminate stored XSS risks.

---

### 6.2 Location Privacy Engine

Protecting seller residential safety while powering a map-first marketplace is a foundational invariant (`D-26`):

1. **Private vs Public Geometry:**
   - `listings.location` (`geography(Point, 4326)`) holds the seller's exact pin and is **never** returned in any public REST endpoint (`/v1/listings/*`, `/v1/map/*`, `/v1/search`) or any MCP tool/resource—even when queried via distance sorting. Only the seller (`GET /v1/me/listings` or listing edit draft) and moderators (`admin/`) may read `location`.
   - `listings.public_location` (`geography(Point, 4326)`) is computed whenever `location` or `locationPrecision` changes, and serialized in public API/MCP DTOs as the approximate public location (`publicLocation` `{ lat, lng, precision, fuzzRadiusMeters }`; never the raw private coordinate).
2. **Deterministic Seeded Fuzzing (`APPROXIMATE`):**
   - Random fuzzing on read is strictly prohibited because repeated requests would allow centroid triangulation.
   - Instead, `@sellox/domain` derives a deterministic pseudorandom angle $\theta \in [0, 2\pi)$ and radius $r \in [250, 600]\text{ m}$ using `HMAC-SHA256(LOCATION_FUZZ_SECRET, listingId)` (split into two 64-bit integers mapped uniformly to $[0, 2\pi)$ and $[250, 600]$).
   - PostGIS computes `ST_Project(exactPoint, r, theta)::geography` and writes `public_location`.
   - All map pins, radius queries (`ST_DWithin`), distance badges, and travel-time ETA calculations read `public_location` so exact distance measurements cannot reveal the hidden exact point.
3. **`EXACT` Precision & Polygon Boundary Rules:**
   - `locationPrecision = EXACT` is permitted **only** by explicit seller toggle during listing creation/editing (primarily for `real_estate` land/buildings or retail shops).
   - Even when `EXACT`, `boundary` (`geography(Polygon, 4326)`) is validated via `ST_IsValid`, ring-orientation normalization (`ST_ForcePolygonCCW`), max 200 vertices, and area sanity check (e.g., `10 m²` to `50 km²`).
   - **Service Boundary Guard (Phase 1):** During `publish`, `@sellox/domain` checks `ST_Contains(serviceRegionPolygon, location)` for Thiruvananthapuram district. Outside-boundary listings stay in `DRAFT` with a localized message (`"Sell-Ox is not yet available here"`), while browsing remains unrestricted globally.
4. **Bilingual Locality Gazetteer (`localities`):**
   - Stores hierarchical polygons/centroids (`Thiruvananthapuram` → `Kazhakkoottam`, `Technopark`, `Kulathoor`, `Sreekaryam`, etc.) with `nameEn`, `nameMl`, and `aliases[]` (covering Manglish spellings like `kazhakuttom`, `technopark`) indexed with `pg_trgm` + `unaccent`.

---

### 6.3 Caching Strategy

| Cache Domain | Redis Key Format | TTL | Invalidation Strategy | Stampede Protection |
|---|---|---|---|---|
| **Modes & Category Schemas** | `cfg:modes:v1`, `cfg:cat:{key}:v{ver}` | `1 h` | `DEL` on seed/admin schema publish (`v+1`) | Single-flight promise / Redis mutex |
| **Locality Typeahead** | `geo:loc:{lang}:{normPrefix}` | `24 h` | TTL expiry (gazetteer rarely mutates) | Bounded query normalization |
| **Explore Map Tiles / Clusters** | `map:tile:{mode}:z{zoomBucket}:{tileXY}:{filterHash}` | `45 s` | Short TTL; no per-listing spatial busting required | `SET NX PX 3000` single-flight lock + serve stale fallback |
| **Public Listing Detail** | `listing:pub:{id}:v{version}` | `5 m` | Immediate `DEL` on update/publish/status/media-ready + version key bump | Single-flight rebuild |
| **Fair-Price & Market Stats** | `intel:stats:{category}:{cellId}:{window}` | `6 h` | Rebuilt nightly by `intel.aggregate` | Serve prior window until rebuild commits |
| **Area Heatmap Grid** | `intel:heatmap:{mode}:z{zoom}:{cellId}` | `6 h` | Rebuilt nightly by `intel.aggregate` | Pre-warmed by worker |
| **NL Search Parse** | `nl:parse:{mode}:{lang}:{sha256(q)}` | `1 h` | TTL expiry (keyed by schema version if schema updates) | Single-flight dedup |
| **PAT Auth Lookup** | `auth:pat:{sha256(token)}` | `60 s` | Immediate `DEL` on token revoke (`DELETE /v1/me/api-tokens/:id`) | Direct DB fallback |

---

### 6.4 Idempotency, Concurrency & Outbox / Audit Reliability

1. **HTTP Idempotency (`Idempotency-Key`):**
   - Supported on `POST /v1/listings`, `POST /v1/conversations/:id/messages`, `POST /v1/conversations/:id/offers`, `POST /v1/media/upload-url` (`00` §8), and `/internal/mcp/*`.
   - Redis key `idem:{userId}:{method}:{route}:{idempotencyKey}` (24h TTL) uses atomic `SET NX`:
     - Stores SHA-256 of canonical request body; reusing the same key with a different body returns `409 CONFLICT`.
     - While first request is executing (`state = IN_PROGRESS`), parallel identical retries fail fast or wait up to 2s before returning `409 CONFLICT`.
     - Once completed, stored HTTP status and response JSON replay deterministically without re-executing mutations.
2. **Optimistic Concurrency Control (`version`):**
   - State-bearing entities (`listings`, `offers`, `visits`, `conversations`, `agent_actions`) carry an integer `version` column.
   - All state-machine transitions execute conditional updates (`WHERE id = $1 AND version = $2 AND status IN (...)`), mapping 0 affected rows to `INVALID_STATE_TRANSITION` (409) or `CONFLICT` (409). For example, if a buyer tries to withdraw an offer in the same millisecond the seller accepts it, exactly one succeeds and the loser receives `409`.
3. **Reliable Async Dispatch & Audit Integrity:**
   - Business state changes and security/moderation audit records (`ModerationAction`, `ListingPriceHistory`, `McpAuditLog`, `Notification` rows) commit inside the same PostgreSQL ACID transaction.
   - BullMQ jobs are dispatched immediately post-commit using deterministic `jobId` keys (e.g., `embed:${listingId}:${updatedAtMs}`, `alerts:match:${listingId}`).
   - To survive rare post-commit Redis blips without silent job loss, periodic reconciliation sweeps inside `workers/` detect un-embedded `ACTIVE` listings (`listing_embeddings` missing/stale) and un-scanned `READY` media (`pHash IS NULL`), re-enqueuing them automatically.

---

### 6.5 Observability, Structured Logging & Tracing

1. **Structured Logging (Pino):**
   - Single-line JSON logs across `api/`, `workers/`, and `mcp/` containing `timestamp`, `level`, `service`, `env`, `requestId`, `traceId`, `spanId`, `actorId` (UUID), `mcpClientId`, `durationMs`, `statusCode`.
   - Pino `redact` masks `req.headers.authorization`, `*.otp`, `*.token`, `*.refreshToken`, `*.phone`, and `*.secret` prior to stdout emission.
2. **OpenTelemetry Distributed Tracing:**
   - W3C `traceparent` headers propagate seamlessly across service boundaries:
     - `Flutter / MCP Client` → `api/` or `mcp/` (`@opentelemetry/instrumentation-http` + Fastify plugin)
     - `api/` → `BullMQ` (injects `traceparent` into `job.data._otel`) → `workers/` (extracts parent span context)
     - `mcp/` → `api/` `/internal/mcp/*` (carries `traceparent`)
     - Database (`@prisma/instrumentation`) and `IntelligenceProvider` outbound Gemini calls record child spans with latencies and status attributes.
3. **Error Tracking & Alerting (Sentry):**
   - `SENTRY_DSN` initialized in `api/`, `workers/`, `mcp/`, `admin/`, and `app/`.
   - Exceptions carry `requestId`, `traceId`, `mode`, `queueName`, and `mcpTool` tags so production errors correlate directly to logs and OTel traces.

---

## 7. Deployment & Network Topology

Sell-Ox runs on **Render (Singapore region)** alongside **Neon PostgreSQL (Singapore)**, **Upstash Redis (Singapore)**, and **Cloudflare R2** (`D-28`) to minimize round-trip latency to Kerala users while keeping DevOps simple.

### Environment Footprint: Launch (Phase 0/1) vs Scaled (Phase 2/3)

```mermaid
flowchart LR
    subgraph Internet["Public Edge"]
        USERS["Mobile Users & Admin"]
        AI_CLIENTS["External MCP Clients"]
        CF_CDN["Cloudflare CDN (cdn.sellox.app)"]
    end

    subgraph Render["Render Singapore VPC (infra/render.yaml)"]
        SVC_API["sellox-api Web Service (P0/1: 1-2x Starter | P2/3: 2-6x Standard)"]
        SVC_MCP["sellox-mcp Web Service (P0/1: 1x Starter | P2/3: 2-4x Standard)"]
        SVC_WRK["sellox-workers Background Worker (P0/1: 1x Starter | P2/3: Split Pools)"]
        SVC_ADM["sellox-admin Web Service P3 (Next.js 15 Console)"]
    end

    subgraph Managed["Managed Cloud Backends"]
        NEON_POOL["Neon PG 16 Pooled (DATABASE_URL)"]
        NEON_DIR["Neon PG 16 Direct (DIRECT_URL - CI Migrate Only)"]
        UPSTASH["Upstash Redis TLS (noeviction)"]
        R2_BKT["Cloudflare R2 Bucket"]
    end

    USERS -->|"HTTPS / WSS"| SVC_API
    USERS -->|"HTTPS WebP"| CF_CDN
    AI_CLIENTS -->|"Streamable HTTPS"| SVC_MCP
    USERS -->|"HTTPS (P3)"| SVC_ADM

    SVC_MCP -.->|"Private Network /internal/mcp/*"| SVC_API
    SVC_ADM -->|"HTTPS /v1/admin/*"| SVC_API

    SVC_API --> NEON_POOL
    SVC_MCP --> NEON_POOL
    SVC_WRK --> NEON_POOL
    SVC_API --> UPSTASH
    SVC_MCP --> UPSTASH
    SVC_WRK --> UPSTASH
    SVC_API --> R2_BKT
    SVC_WRK --> R2_BKT
    CF_CDN --> R2_BKT
```

### Critical Infrastructure Configurations

1. **Neon Pooled vs Direct Connections:**
   - Runtime services (`api`, `workers`, `mcp`) connect exclusively via `DATABASE_URL` (Neon PgBouncer transaction pooler, `?pgbouncer=true&connection_limit=10`), preventing connection exhaustion across autoscaling Render containers.
   - `DIRECT_URL` (unpooled Neon endpoint) is restricted to `packages/db` CI/CD migration jobs (`prisma migrate deploy`), extension initialization (`CREATE EXTENSION IF NOT EXISTS postgis, vector, pg_trgm, unaccent, citext`), and concurrent `CREATE INDEX` operations.
2. **Upstash Redis Eviction & TLS (`REDIS_URL`):**
   - Connected via `rediss://` TLS.
   - **Mandatory `noeviction` policy:** BullMQ job metadata and locks corrupt if Redis evicts keys under memory pressure. All non-queue cache entries carry explicit finite TTLs (`45 s` to `24 h`) to guarantee bounded cache footprint.
   - In Phase 2/3, if cache memory grows large, cache (`REDIS_CACHE_URL` with `allkeys-lru`) can cleanly separate from queue/adapter Redis (`REDIS_URL` with `noeviction`).
3. **Cloudflare R2 Public/Private Prefix Split:**
   - `raw/{userId}/{mediaId}.{ext}`: Private prefix; receives client presigned PUTs (`<= 15 MB`), blocked from CDN access, and auto-expires via R2 lifecycle rule after 24 hours.
   - `media/{listingId}/{mediaId}_{variant}.webp`: Public processed variants written only by `workers/`; served via `CDN_BASE_URL` with `Cache-Control: public, max-age=31536000, immutable`.
   - `private/verifications/{userId}/...` (Phase 3 `GOVT_ID`): Strictly private; never exposed on CDN; accessed only via 60-second presigned GETs by authenticated moderators.
4. **Local Docker Compose Parity (`infra/docker/`):**
   - `postgres` (PostgreSQL 16 + PostGIS + pgvector) on host port `5433`
   - `redis` (Redis 7 with `--maxmemory-policy noeviction`) on host port `6380`
   - `minio` (`9000` S3 API, `9001` console) auto-creating local `sellox-media` bucket
   - Local Node processes run via `pnpm dev`: `api` (`4100`), `mcp` (`4200`), `admin` (`4300`), `workers` (background).

---

## 8. Architecture Decision Records (ADR-001 through ADR-012)

### ADR-001: TypeScript (Node.js 22 LTS) + Fastify 5 + Zod Backend Stack
- **Status:** Accepted (`00` D-02, D-03)
- **Context:** Sell-Ox ships three cooperating backend runtimes (`api/`, `workers/`, `mcp/`) plus shared DTOs and category schemas consumed by Flutter and Next.js. Earlier Teritory API code used JavaScript + Express without unified schema validation.
- **Decision:** Standardize backend services on TypeScript (strict mode, Node.js 22 LTS), Fastify 5, and `fastify-type-provider-zod` with `@sellox/contracts` generating `openapi.json`.
- **Consequences:**
  - *Positive:* Compile-time and runtime type safety shared across REST, BullMQ payloads, and MCP tools; Fastify achieves high throughput with built-in request/response serialization; OpenAPI generation prevents mobile client drift.
  - *Negative:* Requires build/codegen step (`pnpm contracts:build`) before downstream services compile; mitigated by Turborepo caching.
- **Alternatives Rejected:** Plain JS + Express (lacks type safety across MCP/API boundaries); Go/Rust backend (breaks shared TypeScript SDK compatibility with `@modelcontextprotocol/sdk` and Zod contracts); NestJS (excessive decorator boilerplate for AI coding agents).

### ADR-002: Neon PostgreSQL 16 (PostGIS + pgvector + pg_trgm) & Prisma 6
- **Status:** Accepted (`00` D-04, D-05)
- **Context:** Sell-Ox requires relational ACID transactions (offers, token rotation, moderation), exact radius/polygon spatial indexing, trigram fuzzy matching (Malayalam/Manglish typos), full-text search, and `768`-dim semantic embeddings.
- **Decision:** Use a dedicated Neon PostgreSQL 16 database (`sellox`) with extensions `postgis`, `vector`, `pg_trgm`, `unaccent`, and `citext`. Use Prisma 6 for schema management, migrations, and standard CRUD, declaring PostGIS/vector columns as `Unsupported(...)` accessed via typed `$queryRaw` helpers in `packages/db`.
- **Consequences:**
  - *Positive:* Single transactional database joins spatial proximity, JSONB attributes, vector similarity, and seller trust without cross-database synchronization lag; separate DB isolates Sell-Ox from Teritory (`D-01`).
  - *Negative:* Prisma cannot natively query PostGIS/pgvector operators; mitigated by encapsulating all spatial/vector SQL inside tested typed helper modules in `packages/db`.
- **Alternatives Rejected:** Separate vector database like Pinecone/Qdrant + Postgres (adds distributed consistency bugs between `ACTIVE`/`SOLD` listing status and vector index); MongoDB (weaker transactional offer/token guarantees and spatial polygon tooling).

### ADR-003: Schema-Driven Category Modes in JSONB (`modes` + `categories.schema`)
- **Status:** Accepted (`00` D-11, `INITIAL_PLAN` §4.2)
- **Context:** Sell-Ox supports 6 MVP modes and 11 long-term modes, each with distinct attributes, facets, card slots, sell-form steps, and map pins. Hardcoding per-category columns or UI screens would require migrations and app store releases for every vertical change.
- **Decision:** Keep universal marketplace fields (`title`, `priceInr`, `listingType`, `condition`, `location`, `status`) as first-class SQL columns on `listings`, while storing category-specific attributes in `listings.attributes` (JSONB + GIN index) validated against server-hosted versioned `categories.schema` definitions.
- **Consequences:**
  - *Positive:* Flutter filters/cards/forms and MCP `get_category_schema` dynamically adapt to server schemas; adding Phase 3 modes requires zero core schema migrations or Flutter updates.
  - *Negative:* Numeric range queries inside JSONB require careful expression/B-tree functional indexes or normalized numeric fields for high-volume hot attributes; mitigated by explicit attribute typing (`00` §4.3) and targeted expression indexes in `03_DATABASE_DESIGN.md`.
- **Alternatives Rejected:** Wide sparse SQL columns per category (unmaintainable across 40+ categories); EAV tables (poor query performance for multi-facet spatial searches).

### ADR-004: Separate `mcp/` Server Sharing `@sellox/domain` & Routing Writes via `api/` Internal Layer
- **Status:** Accepted (`00` §3, §11, §13; `INITIAL_PLAN` §11.2)
- **Context:** External AI traffic has bursty, scraper-like, and long-lived connection profiles (Streamable HTTP SSE streams) distinct from mobile REST/WebSocket traffic, while still needing identical search ranking, privacy fuzzing, and business validation.
- **Decision:** Deploy `mcp/` as an independent service (`mcp.sellox.app/mcp`) sharing `@sellox/domain`, `@sellox/db` (for reads and `McpAuditLog`), and `@sellox/intelligence`, while routing all state-mutating operations (`create_listing_draft`, `save_search`, `watch_listing`, `AgentAction` creation) to `api/`'s private `/internal/mcp/*` bridge authenticated via `MCP_INTERNAL_SERVICE_TOKEN`.
- **Consequences:**
  - *Positive:* Isolates mobile API SLA from AI crawler spikes; avoids HTTP loopback latency on heavy read/comparison queries; guarantees a single authoritative write path triggering BullMQ and Socket.IO events.
  - *Negative:* Requires maintaining an internal service token and `/internal/mcp/*` router; negligible complexity relative to avoiding duplicated Socket.IO/BullMQ orchestration in `mcp/`.
- **Alternatives Rejected:** Embedding MCP inside `api/` process (mixes long-lived AI streams and OAuth/MCP middleware with mobile traffic); having `mcp/` call public `https://api.sellox.app/v1/*` with impersonated user JWTs (unnecessary external network hops and weak service boundary); allowing `mcp/` to write directly to core tables (duplicates state-machine and notification logic).

### ADR-005: Deterministic Seeded Coordinate Fuzzing (`250–600 m`) for Location Privacy
- **Status:** Accepted (`00` D-26)
- **Context:** Hyperlocal classifieds must display items on a map without exposing sellers' exact home addresses to buyers, scrapers, or external AI assistants.
- **Decision:** Store exact `location` privately and compute `public_location` once at listing save/update by offsetting `location` via `HMAC-SHA256(LOCATION_FUZZ_SECRET, listingId)` to a deterministic radius (`250–600 m`) and angle using PostGIS `ST_Project`. Expose `location` as exact (`EXACT`) only when explicitly chosen by the seller.
- **Consequences:**
  - *Positive:* Completely prevents centroid triangulation across repeated fetches or bounding-box probing; works natively with PostGIS viewport and distance queries because `public_location` is indexed directly.
  - *Negative:* Approximate items show slight distance variance (up to 600 m) from true point; acceptable and desirable for residential privacy.
- **Alternatives Rejected:** Per-request random jitter (vulnerable to averaging N requests to recover exact pin); snapping to coarse fixed grid centroids (causes unnatural pin stacking at grid centers and visibly breaks real estate neighborhood distribution).

### ADR-006: Flutter Mobile Stack (Riverpod 2, `go_router`, `dio`, `flutter_map`, `freezed`)
- **Status:** Accepted (`00` D-09)
- **Context:** Sell-Ox needs smooth 60 fps interactive maps with custom price pins, plot boundary polygons, finger-drawn lasso search, mode theming, and bilingual (`en`/`ml`) UI across Android and iOS.
- **Decision:** Build `app/` (`sellox`) in Flutter stable using Riverpod 2 (`riverpod_annotation` codegen) for reactive mode/filter state, `go_router` (`StatefulShellRoute`) for deep-linked tab persistence (`sellox://`), `dio` (with single-flight token refresh interceptor), `flutter_map` (with env-configured tiles `MAP_TILE_URL`), and `freezed` + `json_serializable` models synced from `openapi.json`.
- **Consequences:**
  - *Positive:* Reuses proven Teritory mobile patterns (`ModeSelectorSheet`, map carousel sync, boundary drawing) with zero vendor lock-in on Google Maps SDK pricing (`flutter_map` supports custom tile providers and polygon overlays natively).
  - *Negative:* Requires `build_runner` codegen step; mitigated by automated CI sync script.
- **Alternatives Rejected:** React Native (requires rebuilding Teritory's map/polygon/ETA UI from scratch); proprietary Google Maps Flutter SDK (restrictive tile licensing, weaker custom canvas pin/polygon styling, high per-load cost at scale).

### ADR-007: Presigned Direct Uploads to Cloudflare R2 + Async `sharp` WebP Pipeline
- **Status:** Accepted (`00` D-07)
- **Context:** Sellers upload up to 15 photos (≤ 15 MB each) per listing, often over mobile networks in Kerala. Proxying multi-megabyte binary uploads through `api/` would saturate Node memory and Render bandwidth.
- **Decision:** Client requests a short-lived S3 presigned PUT URL (`POST /v1/media/upload-url`), uploads raw media directly to Cloudflare R2 (`MinIO` locally), and notifies `POST /v1/media/:id/complete`. Worker `media.process` runs `sharp` to validate magic bytes, strip GPS/camera EXIF PII (keeping `captureTime`), produce `320`/`720`/`1600` WebP variants, and compute a 64-bit perceptual hash (`pHash`).
- **Consequences:**
  - *Positive:* Zero image bytes pass through `api/` memory; Cloudflare R2 eliminates egress fees behind `CDN_BASE_URL`; EXIF GPS stripping protects home privacy even if sellers upload raw camera files.
  - *Negative:* Slight delay (1–5s) before new photos reach `READY` state; UI gracefully displays local optimistic preview while processing completes.
- **Alternatives Rejected:** Multipart upload through `api/` (blocks event loop and causes OOM under concurrent uploads); synchronous image resizing in API handler (spikes p95 upload latency and Render CPU costs).

### ADR-008: BullMQ Workers & Socket.IO `/rt` with Redis Adapter + Emitter
- **Status:** Accepted (`00` D-06, D-08, `00` §9–10)
- **Context:** Chat messages, structured offers, agent action approvals, and listing status updates require sub-second delivery across multiple horizontal `api/` instances and asynchronous `workers/` processes.
- **Decision:** Host Socket.IO (`/rt`) inside `api/` backed by `@socket.io/redis-adapter`, restrict all writes to REST endpoints, use BullMQ on Upstash Redis (`noeviction`) for all 11 background queues + Job Schedulers, and allow `workers/` to push realtime events via `@socket.io/redis-emitter`.
- **Consequences:**
  - *Positive:* Clean separation of durable writes (REST + DB tx) from realtime fan-out; horizontal scaling of `api/` and `workers/` works seamlessly without a separate standalone realtime server process at launch.
  - *Negative:* Upstash Redis is a single critical dependency for queues and realtime pub/sub; mitigated by strict `noeviction`, TLS, TTL discipline, and optional queue/cache Redis split in Phase 2/3.
- **Alternatives Rejected:** Writing chat messages over WebSocket events (complicates idempotency, schema validation, auth refresh, and error envelopes); standalone microservice for Socket.IO at Phase 0/1 (unnecessary operational footprint and cold-start cost on Render).

### ADR-009: Human-in-the-Loop (`AgentAction`) Gate for External MCP Writes
- **Status:** Accepted (`00` D-14, `00` §11)
- **Context:** Prompt injection or misunderstood user intent in third-party AI assistants could publish fraudulent listings, modify prices erroneously, or send unwanted offers/messages to other users.
- **Decision:** Gate all high-impact MCP mutations (`publish_listing`, `update_listing`, `mark_sold`, `renew_listing`, `send_offer`, `ask_seller_question`) behind an explicit `AgentAction` workflow (`PENDING` → `APPROVED` → `EXECUTING` → `EXECUTED` / `FAILED` / `REJECTED` / `EXPIRED`), notified via push + Socket.IO and confirmed in the app's Agent Action Inbox (or MCP elicitation where supported). Low-risk private writes (`create_listing_draft`, `save_search`, `watch_listing`) execute directly in Phase 2+ when scoped.
- **Consequences:**
  - *Positive:* Absolute safeguard against unauthorized external actions and prompt injection; transparent audit log (`McpAuditLog` + `AgentAction`) builds user trust.
  - *Negative:* Adds an extra confirmation step for external AI workflows; mitigated by instant push deep-links (`sellox://inbox/agent-actions`) and future per-client rules (Phase 3).
- **Alternatives Rejected:** Unattended MCP writes once OAuth scope is granted (unacceptable liability for financial offers and public listing spam); permanently read-only MCP (prevents Sell-Ox's core "your AI can safely act for you" differentiator).

### ADR-010: Hybrid FTS + Trigram + `pgvector` HNSW Search with Reciprocal Rank Fusion
- **Status:** Accepted (`00` D-05, `INITIAL_PLAN` §10)
- **Context:** Kerala marketplace queries combine Malayalam/English keywords, Manglish typos (`actva`, `kzhktm`), structured filters (`year >= 2020`, `price <= 50000`), spatial radii, and semantic intent (`"quiet family home near IT park"`).
- **Decision:** Run a single PostgreSQL query (in `@sellox/domain` via `$queryRaw`) that first filters candidates by `status = 'ACTIVE'`, spatial predicate (`ST_DWithin` / `ST_Intersects`), and hard facet filters, then fuses rankings across `search_tsv` (FTS), `pg_trgm` (`unaccent` trigram similarity), and `pgvector` HNSW cosine distance (`listing_embeddings.text_vec` / `image_vec`) using Reciprocal Rank Fusion ($k = 60$).
- **Consequences:**
  - *Positive:* Handles exact matches, typos, Manglish transliterations, and semantic similarity simultaneously inside one ACID database with zero stale sync lag.
  - *Negative:* Vector search degrades if `IntelligenceProvider` embedding fails; mitigated by gracefully skipping the vector branch and falling back to FTS + Trigram + geo scoring.
- **Alternatives Rejected:** External Elasticsearch/OpenSearch cluster (adds heavy memory cost and dual-write synchronization complexity at launch); keyword-only SQL `ILIKE` (fails on typos, synonyms like fridge/refrigerator, and semantic queries).

### ADR-011: Provider-Agnostic `IntelligenceProvider` Interface with Gemini Default
- **Status:** Accepted (`00` D-15)
- **Context:** Sell-Ox uses AI across NL query parsing, vision-based listing drafting, 768-dim text/image embeddings, and prohibited-content moderation. LLM pricing, rate limits, and model quality evolve rapidly.
- **Decision:** Isolate all LLM, vision, and embedding calls behind a strict TypeScript `IntelligenceProvider` contract in `packages/intelligence`, defaulting to Gemini API (`GEMINI_API_KEY`, `AI_PROVIDER=gemini`) with a deterministic `AI_PROVIDER=mock` implementation for tests and offline dev.
- **Consequences:**
  - *Positive:* Zero vendor lock-in across `api/`, `workers/`, and `mcp/`; fast deterministic unit/integration tests without live API keys or non-deterministic LLM outputs.
  - *Negative:* Requires normalized embedding dimensions (`EMBEDDING_DIM=768`) if switching embedding providers later (would require re-embedding `listing_embeddings` via `listing.embed` backfill).
- **Alternatives Rejected:** Calling Gemini SDK directly inside route handlers and workers (couples core business flows to one vendor SDK and slows CI tests).

### ADR-012: Render Singapore Launch Topology + Neon + Upstash + Cloudflare R2
- **Status:** Accepted (`00` D-28, `00` §3)
- **Context:** MVP launches in Thiruvananthapuram with lean engineering ops and strict cost control, while needing clean horizontal scaling as listings, spatial traffic, and MCP adoption grow.
- **Decision:** Deploy `api`, `mcp`, `workers` (and Phase 3 `admin`) on Render Singapore (`infra/render.yaml`) connected to Neon PostgreSQL (Singapore), Upstash Redis (Singapore), and Cloudflare R2 (`CDN_BASE_URL`).
- **Consequences:**
  - *Positive:* Low latency to South India, zero Kubernetes/VPC maintenance overhead at Phase 0/1, fast Render preview/deploy loops, and zero R2 egress charges.
  - *Negative:* Render Starter instances experience cold-start or lower single-core limits if under-provisioned; mitigated by upgrading `api` and `mcp` to Standard always-on instances at public launch and offloading heavy work to `workers/`.
- **Alternatives Rejected:** Self-managed AWS EKS/ECS cluster at Phase 0 (unjustified ops overhead for greenfield launch); serverless AWS Lambda for `api` (incompatible with stateful Socket.IO `/rt` WebSockets and Prisma/PostGIS connection latency).

---

## 9. Proposed Contract Changes

Per [00_FOUNDATION_DECISIONS.md §15](./00_FOUNDATION_DECISIONS.md#15-amendment-process), all architectural additions or clarifications discovered while specifying `02_SYSTEM_ARCHITECTURE.md` are listed below for Lead/Architect review. No existing canonical identifiers in `00_FOUNDATION_DECISIONS.md` were altered.

| Item | Target Section in `00_FOUNDATION_DECISIONS.md` | Proposed Addition / Clarification | Rationale |
|---|---|---|---|
| **1. Internal MCP Bridge Route Group** | §7 API Surface | Add internal non-public route group `/internal/mcp/*` on `api/` (authenticated solely via `MCP_INTERNAL_SERVICE_TOKEN` + actor headers, blocked at public edge/ingress). | `00` §13 already defines `API_INTERNAL_BASE_URL` and `MCP_INTERNAL_SERVICE_TOKEN`; formally naming `/internal/mcp/*` aligns `04_BACKEND_API_SPEC.md` and `05_MCP_SERVER_SPEC.md` without exposing internal endpoints under `/v1/*`. |
| **2. `LOCATION_FUZZ_SECRET` Env Var** | §13 Environment Variables | Add `LOCATION_FUZZ_SECRET` used by `api` and `packages/domain`. | Deterministic HMAC-seeded coordinate fuzzing (`ADR-005`) needs a dedicated secret key distinct from `JWT_ACCESS_SECRET` so secret rotation for JWTs does not shift existing listings' `public_location`. |
| **3. OpenTelemetry Env Vars** | §13 Environment Variables | Add optional `OTEL_EXPORTER_OTLP_ENDPOINT` and `OTEL_SERVICE_NAME` (`api`, `workers`, `mcp`). | Enables vendor-neutral distributed trace export across HTTP → BullMQ → DB → MCP without hardcoding collector endpoints. |
| **4. Optimistic Concurrency `version` Field** | §6 Canonical Entities / `03_DATABASE_DESIGN.md` | Recommend `version Int @default(1)` on `Listing`, `Offer`, `Visit`, `Conversation`, and `AgentAction`. | Prevents race conditions on simultaneous offer accept/withdraw, listing publish/edit, and `AgentAction` approve/expire transitions. |
| **5. Redis `noeviction` Operational Constraint** | §1 D-06 / §13 | Document requirement that `REDIS_URL` uses `maxmemory-policy noeviction` (with optional `REDIS_CACHE_URL` split in Phase 2/3). | Prevents Upstash Redis from silently evicting BullMQ job state/locks under memory pressure. |
| **6. Workspace Directory Note** | §3 Repository Layout | *No change requested* — confirmed that canonical root paths (`app/`, `api/`, `workers/`, `mcp/`, `admin/`) in `00` §3 take precedence over `apps/*` grouping. | Ensures all implementing agents target identical workspace paths (`@sellox/*` package names mapped to root directories). |
