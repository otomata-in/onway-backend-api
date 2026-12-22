# Sell-Ox (`sellox`)

**Sell-Ox** is a map-first, AI-native, bilingual (`en` / `ml`) hyperlocal classifieds marketplace launching in **Thiruvananthapuram** (Kazhakkoottam / Technopark first, then Kochi), built with a contract-first TypeScript backend, a Flutter mobile client, and an official Streamable HTTP **MCP Server** (`mcp/`).

> **Mandatory Pre-Flight Reading:** Every contributor and AI engineering agent must read [`AGENTS.md`](./AGENTS.md), [`docs/00_FOUNDATION_DECISIONS.md`](./docs/00_FOUNDATION_DECISIONS.md) (**v1.1** canonical contract), and [`docs/README.md`](./docs/README.md) before modifying code.

---

## 1. Monorepo Layout & Package DAG

TypeScript services and shared libraries are orchestrated with **pnpm workspaces + Turborepo**, while the Flutter mobile app lives in [`app/`](./app) outside `pnpm` and consumes generated OpenAPI 3.1 + Dart `freezed` contracts.

```text
sell-ox/
├── AGENTS.md                 Multi-agent engineering constitution & invariants
├── docs/                     Canonical contract (00) & full specs (01–15)
│   └── execution/            STATUS.md, DECISIONS.md, HANDOFFS/
├── app/                      Flutter mobile client (package: sellox)
├── api/                      @sellox/api — Fastify 5 REST (/v1/*) + Socket.IO (/rt)
├── workers/                  @sellox/workers — BullMQ background processors & schedulers
├── mcp/                      @sellox/mcp — Streamable HTTP MCP server (/mcp)
├── admin/                    @sellox/admin — Next.js 15 moderation console (Phase 3)
├── packages/
│   ├── config/               @sellox/config — Zod env parser, Pino redacting logger, constants
│   ├── contracts/            @sellox/contracts — Enums, Zod DTOs, category schemas, openapi.json
│   ├── db/                   @sellox/db — Prisma 6, PostGIS/pgvector SQL helpers, seeds
│   ├── intelligence/         @sellox/intelligence — IntelligenceProvider (Gemini + mock)
│   ├── domain/               @sellox/domain — Pure state machines, location fuzzing, RRF, services
│   ├── mcp-stdio/            @sellox/mcp-stdio — Local stdio-to-HTTP MCP bridge CLI
│   └── test-helpers/         @sellox/test-helpers — Private test builders (banned in src/)
├── infra/                    Docker Compose (PG16+PostGIS+pgvector, Redis, MinIO) & Render blueprint
└── tooling/                  Shared TypeScript presets, ESLint boundary matrix, ARB merge scripts
```

**Acyclic Workspace Dependency Flow (`02 §3`, enforced via [`eslint.config.mjs`](./eslint.config.mjs)):**

`@sellox/config` → `@sellox/contracts` → (`@sellox/db`, `@sellox/intelligence`) → `@sellox/domain` → (`@sellox/api`, `@sellox/workers`, `@sellox/mcp`)

---

## 2. Local Service Ports

Per `00 §3` and workstation port parameterization (`DEC-001` in [`docs/execution/DECISIONS.md`](./docs/execution/DECISIONS.md)):

| Service | Host Port / Env Override | Notes |
|---|---|---|
| **Core API & Socket.IO (`/rt`)** | `http://localhost:4100` (`API_PORT`) | REST `/v1/*`, `/health`, `/internal/mcp/*` |
| **MCP Server (`/mcp`)** | `http://localhost:4200/mcp` (`MCP_PORT`) | Streamable HTTP MCP host |
| **Admin Console (Phase 3)** | `http://localhost:4300` (`ADMIN_PORT`) | Next.js 15 App Router |
| **PostgreSQL 16 (PostGIS + pgvector)** | `${SELLOX_PG_PORT:-5436}` | Test stack: `5437` (`spec baseline: 5433`) |
| **Redis 7 (`noeviction`)** | `${SELLOX_REDIS_PORT:-6382}` | Test stack: `6383` (`spec baseline: 6380`) |
| **MinIO S3 API / Web Console** | `${SELLOX_MINIO_PORT:-9020}` / `${SELLOX_MINIO_CONSOLE_PORT:-9021}` | Bucket: `sellox-media` (test: `9022`/`9023`) |

---

## 3. Quickstart (Local Development)

### Prerequisites
- **Node.js** `22 LTS` (`.nvmrc` pins `22`) & **pnpm** (`>= 9`)
- **Docker** & **Docker Compose v2**
- **Python 3.10+** (for deterministic bilingual ARB fragment merging)
- **Flutter SDK** (stable channel, for `app/`)

### Step-by-Step Setup

```bash
# 1. Copy environment template (already pre-populated locally if .env exists)
[ -f .env ] || cp .env.example .env

# 2. Install workspace dependencies
pnpm install

# 3. Start local Docker infrastructure (Postgres 16 + PostGIS + pgvector, Redis, MinIO)
pnpm docker:up

# 4. Build core contracts, run Prisma migrations, and seed Kerala catalog
pnpm build
pnpm db:migrate
pnpm db:seed

# 5. Start API (:4100), MCP (:4200), and Workers with hot-reload
pnpm dev

# 6. Run Flutter mobile app (Android emulator)
cd app && flutter run --flavor dev --dart-define-from-file=env/dev.json
```

See [`infra/README.md`](./infra/README.md) for container lifecycle, isolated E2E test stack commands, and troubleshooting.

---

## 4. Common Commands

| Command | Purpose |
|---|---|
| `pnpm build` | Compile all TypeScript packages in topological order (`^generate`, `^build`) |
| `pnpm typecheck` | Run strict `tsc --noEmit` across all workspaces |
| `pnpm lint` | Run ESLint 9 + `02 §3` package-boundary & `@sellox/test-helpers` checks |
| `pnpm test` / `pnpm test:cov` | Execute Vitest unit/integration suites (with V8 coverage) |
| `pnpm format` / `pnpm format:check` | Format or verify repository files with Prettier |
| `pnpm openapi:generate` | Regenerate deterministic `packages/contracts/openapi.json` |
| `pnpm codegen:dart` | Regenerate Flutter Dart `freezed` DTOs & enums from `openapi.json` |
| `pnpm arb:merge` / `pnpm arb:check` | Merge & validate bilingual `en` / `ml` Flutter ARB fragments |
| `pnpm docker:up` / `pnpm docker:down` | Start or stop local Docker Compose infrastructure |

---

## 5. Specification Index

- [`AGENTS.md`](./AGENTS.md) — Engineering constitution, domain/privacy invariants & file-ownership rules
- [`docs/README.md`](./docs/README.md) — Complete specification reading guide (`00`–`15`)
- [`docs/00_FOUNDATION_DECISIONS.md`](./docs/00_FOUNDATION_DECISIONS.md) — **Canonical contract (v1.1)**
- [`docs/02_SYSTEM_ARCHITECTURE.md`](./docs/02_SYSTEM_ARCHITECTURE.md) — Container topology & package boundaries
- [`docs/13_DEVOPS_ENVIRONMENTS.md`](./docs/13_DEVOPS_ENVIRONMENTS.md) — Environments, CI/CD, Render Singapore & runbooks
- [`docs/15_WORK_BREAKDOWN.md`](./docs/15_WORK_BREAKDOWN.md) — Wave `W0`–`W12` granular work package specifications
- [`docs/execution/DECISIONS.md`](./docs/execution/DECISIONS.md) — Architecture & contract decision ledger (`DEC-*`)
