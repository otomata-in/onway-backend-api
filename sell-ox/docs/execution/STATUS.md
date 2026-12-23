# Sell-Ox — Live Execution Status Board (`STATUS.md`)

> **Current Gate:** `Google Play Store Release Bundle (app-prod-release.aab) Signed, R8-Shrunk (23.74 MiB <= 25 MiB), 16 KB ELF-Aligned & Web Legal/Deletion/AssetLinks Live`  
> **Active Wave:** `Play Store Submission Ready · Remaining Manual Steps: Point Production Domain/TLS + Upload app-prod-release.aab to Play Console Internal/Closed Track`  
> **Last Updated:** `2026-12-23`  
> **Authoritative Backlog:** [../15_WORK_BREAKDOWN.md](../15_WORK_BREAKDOWN.md)  
> **Decision Ledger:** [./DECISIONS.md](./DECISIONS.md)  
> **Handoff Template & Artifacts:** [./HANDOFFS/README.md](./HANDOFFS/README.md)

---

## 1. Summary Counters (Phase 0 & Phase 1 MVP)

### 1.1 Totals by Phase

| Phase | Total WPs | `NOT_STARTED` | `IN_PROGRESS` | `IN_REVIEW` | `DONE` | `BLOCKED` | Target Gate |
|---|---:|---:|---:|---:|---:|---:|---|
| **Phase 0 (`P0-*`)** | **27** | 0 | 0 | 0 | 27 | 0 | **Gate G0** (`P0-QA-02`) |
| **Phase 1 (`P1-*`)** | **63** | 1 | 0 | 2 | 60 | 0 | **Gate G1** (`P1-QA-09`) |
| **Phase 0 + Phase 1 Total** | **90** | 1 | 0 | 2 | 87 | 0 | **MVP Launch (TVM)** |

*(Phase 2 `W7`–`W8` [38 WPs], Phase 3 `W9`–`W10` [20 WPs], and Phase 4 `W11`–`W12` [9 WPs] are catalogued in [15_WORK_BREAKDOWN.md §5–§6](../15_WORK_BREAKDOWN.md) and will be appended to this board upon Gate `G1` sign-off.)*

### 1.2 Totals by Wave (`W0`–`W6`)

| Wave | Scope Summary | Total | `NOT_STARTED` | `IN_PROGRESS` | `IN_REVIEW` | `DONE` | `BLOCKED` | Wave Exit Condition |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **`W0`** | Monorepo, Infra, Docker, CI, Docs, Config, Contracts Core, App Scaffold/Tokens | **9** | 0 | 0 | 0 | 9 | 0 | `pnpm -v`, Docker up, Flutter analyze green |
| **`W1`** | P0 DTOs + Codegen, Config i18n, DB Schema + Triggers, Domain Auth/User, Intelligence Mock, API Core, App Net/Geo, Test Helpers | **10** | 0 | 0 | 0 | 10 | 0 | `prisma migrate deploy`, `openapi.json` + Dart generated, `domain`/`intelligence` tests pass |
| **`W2`** | Seeds (≥320), Spatial Queries, P0 APIs, App Mode/Shell, P1 Contracts, P1 DB/Domain/NL/Wrk/MCP Scaffolds, Render/R2 Infra | **13** | 0 | 0 | 0 | 13 | 0 | `prisma db seed` ok, P1 DTOs frozen in Dart, P0 APIs compile |
| **`W3`** | P0 Auth UI + **Gate G0**, Domain Services, Media/Map/Socket `/rt` APIs, Media Workers, MCP Sanitizer/stdio, Shared Widgets & Account Screens | **17** | 0 | 0 | 0 | 17 | 0 | **`P0-QA-02` Gate G0 Passed**; Media/Map/RT modules pass unit/build |
| **`W4`** | P1 Feature APIs, Alert/Push/Risk Workers, MCP Read Tools, All Discovery/Sell/Deals/Me/Saved/Alerts App Modules | **23** | 0 | 0 | 0 | 23 | 0 | All P1 backend modules & Flutter feature modules pass unit tests & analyzer |
| **`W5`** | API Route/Queue Wiring, Worker Registry Wiring, Full `GoRouter`, Full `en`/`ml` ARB Parity, Beta ≥500 Seed, Ops Runbooks | **6** | 0 | 0 | 0 | 6 | 0 | Full API, Workers & Flutter app wired end-to-end; `seed_beta.ts` ≥500 active |
| **`W6`** | OpenAPI Freeze, Integration, Concurrency (`RC-03`, `RC-05`), Workers/MCP/NL QA, Goldens, Patrol E2E, OWASP/MCP Security, Load Smoke | **12** | 1 | 0 | 2 | 9 | 0 | **Gate G1 (`01 §13.2`) — external checks pending** |

---

## 2. Architect Wave-Boundary Update Protocol

The **Lead / Architect Agent** maintains this board at every wave kickoff and wave boundary. Coding subagents **never** edit `STATUS.md` directly — they submit a completed handoff report under `docs/execution/HANDOFFS/<WP-ID>.md`.

### Allowed Status Values
- `NOT_STARTED` — Ready in backlog; waiting for wave activation or upstream dependencies.
- `IN_PROGRESS` — Assigned to a subagent in the currently active wave.
- `IN_REVIEW` — Subagent submitted `HANDOFFS/<WP-ID>.md`; Architect is verifying diffs and test outputs.
- `DONE` — Architect verified: (1) all owned files complete, (2) zero out-of-scope file modifications, (3) exact Verification Command passed verbatim after final edit, (4) zero ESLint boundary / Dart analyzer violations.
- `BLOCKED` — Blocked by an upstream dependency, external credential, or unresolved contract conflict (must link to a `DEC-*` / `REC-*` entry in `DECISIONS.md`).

### Wave-Boundary Checklist (Run Before Opening Wave `W(k+1)`)
1. **Verify Handoffs:** Confirm every WP in Wave `Wk` has `docs/execution/HANDOFFS/<WP-ID>.md` with verbatim passing command output (`12 §9.1`).
2. **Audit File Boundaries:** Run `git status` / `git diff --name-only` across merged agent worktrees to guarantee zero unapproved cross-WP edits or contract drift (`git diff --exit-code packages/contracts/openapi.json app/lib/core/api/generated/` when applicable).
3. **Run Workspace Integration Sanity:** Run `pnpm turbo typecheck lint` and `cd app && flutter analyze` after integrating Wave `Wk`.
4. **Update `STATUS.md`:** Flip verified WPs to `DONE`, record handoff links, recompute §1 summary counters, update `Current Gate` and `Active Wave`, and log any resolved contract clarifications in [DECISIONS.md](./DECISIONS.md).
5. **Dispatch Wave `W(k+1)`:** Launch independent WPs in `W(k+1)` in parallel batches (~10 concurrent agents per batch) passing only their explicit WP card and owned file boundaries.

---

## 3. Live Work Package Board (`W0`–`W6`)

### Wave `W0` — Monorepo, Infra, Config & Core Contracts (9 WPs)

| WP ID | Title | Phase | Agent Role | Dependencies | Status | Owner | Handoff | Blocker / Notes |
|---|---|---|---|---|---|---|---|---|
| `P0-INFRA-01` | Monorepo Root, pnpm Workspaces, Turborepo & TypeScript Presets | P0 | Platform / DevOps Engineer | — | `DONE` | W0-Infra | [P0-INFRA-01.md](./HANDOFFS/P0-INFRA-01.md) | Verified turbo build/lint/test |
| `P0-INFRA-02` | ESLint Package-Boundary Rules & Prettier Configuration | P0 | Platform / Tooling Engineer | — | `DONE` | W0-Infra | [P0-INFRA-02.md](./HANDOFFS/P0-INFRA-02.md) | Verified ESLint 9 DAG rules |
| `P0-INFRA-03` | Local & Test Docker Compose Stack (PG16 PostGIS/pgvector, Redis, MinIO) | P0 | DevOps / Infrastructure Engineer | — | `DONE` | W0-Docker | [P0-INFRA-03.md](./HANDOFFS/P0-INFRA-03.md) | All 3 containers healthy (`postgis 3.7`, `vector 1.0`) |
| `P0-INFRA-04` | GitHub Actions CI/CD & Release-Gate Workflow Definitions | P0 | DevOps / CI Engineer | — | `DONE` | W0-Docker | [P0-INFRA-04.md](./HANDOFFS/P0-INFRA-04.md) | All 5 YAML workflows validated |
| `P0-DOCS-01` | Repository `AGENTS.md`, `README.md` & Environment Templates | P0 | Lead / Technical Writer | — | `DONE` | W0-Infra | [P0-DOCS-01.md](./HANDOFFS/P0-DOCS-01.md) | 73 env vars configured (`DEC-001`) |
| `P0-CNTR-01` | `@sellox/config` Env Validation, Pino Redacting Logger & Canonical Constants | P0 | Backend Contracts Engineer | — | `DONE` | W0-Config | [P0-CNTR-01.md](./HANDOFFS/P0-CNTR-01.md) | 17/17 Vitest tests passed |
| `P0-CNTR-02` | `@sellox/contracts` Core Enums, Envelopes, Category Schema, Queues, Realtime & Analytics | P0 | Backend Contracts Engineer | — | `DONE` | W0-Contracts | [P0-CNTR-02.md](./HANDOFFS/P0-CNTR-02.md) | 16/16 Vitest tests passed |
| `P0-APP-01` | Flutter App Scaffold, Dependencies (`pubspec.yaml`), Flavors & Assets | P0 | Flutter Core Engineer | — | `DONE` | W0-App | [P0-APP-01.md](./HANDOFFS/P0-APP-01.md) | `flutter pub get` & `analyze` 0 issues |
| `P0-APP-02` | Flutter Design System Tokens, Localization Setup & Formatters | P0 | Flutter Design System Engineer | — | `DONE` | W0-App | [P0-APP-02.md](./HANDOFFS/P0-APP-02.md) | 70 `en`/`ml` ARB keys + `Sx*` tokens |

### Wave `W1` — Phase 0 Contracts/Codegen, DB DDL & Triggers, Domain Core, API Core & Client Foundations (10 WPs)

| WP ID | Title | Phase | Agent Role | Dependencies | Status | Owner | Handoff | Blocker / Notes |
|---|---|---|---|---|---|---|---|---|
| `P0-CNTR-03` | `@sellox/config` Bilingual (`en`/`ml`) Error & Notification Template Catalogs | P0 | Backend Contracts & i18n Engineer | `P0-CNTR-01`, `P0-CNTR-02` | `DONE` | W1-Contracts | [P0-CNTR-03.md](./HANDOFFS/P0-CNTR-03.md) | 24/24 `@sellox/config` tests green |
| `P0-CNTR-04` | `@sellox/contracts` Phase 0 DTOs, OpenAPI Export & Dart `freezed` Codegen Pipeline | P0 | Backend Contracts / Codegen Engineer | `P0-CNTR-01`, `P0-CNTR-02`, `P0-APP-01` | `DONE` | W1-Contracts | [P0-CNTR-04.md](./HANDOFFS/P0-CNTR-04.md) | 24/24 tests + Dart DTOs 0 issues |
| `P0-DB-01` | Prisma 6 Schema & Core Extensions/Tables Migrations (`0000`, `0001`) | P0 | Database Engineer | `P0-INFRA-01`, `P0-INFRA-03`, `P0-CNTR-01`, `P0-CNTR-02` | `DONE` | W1-DB | [P0-DB-01.md](./HANDOFFS/P0-DB-01.md) | 39 enums, 47 tables, 631 cols deployed |
| `P0-DB-02` | Spatial Triggers, Weighted FTS, pHash Bands & Indexes Migration (`0002`) + DB Utils | P0 | Database / PostGIS Engineer | `P0-INFRA-01`, `P0-INFRA-03`, `P0-CNTR-01`, `P0-CNTR-02` | `DONE` | W1-DB | [P0-DB-02.md](./HANDOFFS/P0-DB-02.md) | `SELLOX_DB_INVARIANTS_OK` + 9/9 tests |
| `P0-DOM-01` | `@sellox/domain` Core Errors, Events, Types, `userMachine` & `authSessionMachine` | P0 | Domain Engineer | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P0-CNTR-02` | `DONE` | W1-Domain-Intel | [P0-DOM-01.md](./HANDOFFS/P0-DOM-01.md) | 13/13 tests (`94.07%` branch cov) |
| `P0-INT-01` | `@sellox/intelligence` Provider Contract, Errors, Circuit Breaker & `MockIntelligenceProvider` | P0 | AI / Intelligence Engineer | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P0-CNTR-02` | `DONE` | W1-Domain-Intel | [P0-INT-01.md](./HANDOFFS/P0-INT-01.md) | 7/7 tests (`98.62%` stmt cov) |
| `P0-API-01` | Fastify 5 App Builder, Server Lifecycle, Core Plugins & `openapi.ts` | P0 | Backend Core API Engineer | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P0-CNTR-02` | `DONE` | W1-API | [P0-API-01.md](./HANDOFFS/P0-API-01.md) | 6/6 Fastify plugin tests green |
| `P0-APP-03` | Flutter `core/api` (7-Interceptor `Dio` Pipeline) & `core/storage` | P0 | Flutter Networking & Storage Engineer | `P0-APP-01`, `P0-APP-02` | `DONE` | W1-Flutter | [P0-APP-03.md](./HANDOFFS/P0-APP-03.md) | Single-flight refresh & failure tests green |
| `P0-APP-04` | Flutter `core/router` Constants/Deep Links & `core/location` Pure Geo Math | P0 | Flutter Spatial & Routing Engineer | `P0-APP-01`, `P0-APP-02` | `DONE` | W1-Flutter | [P0-APP-04.md](./HANDOFFS/P0-APP-04.md) | 16/16 Flutter unit tests green |
| `P0-QA-01` | `@sellox/test-helpers` Testcontainers Harness, DB Reset & Privacy Assertions | P0 | QA Automation Engineer | `P0-INFRA-01..03`, `P0-CNTR-01`, `P0-CNTR-02` | `DONE` | W1-QA | [P0-QA-01.md](./HANDOFFS/P0-QA-01.md) | 13/13 privacy & builder tests green |

### Wave `W2` — Seeds, Spatial Queries, Phase 0 APIs, Mode Engine, Workers/MCP Hosts & Phase 1 DTOs (13 WPs)

| WP ID | Title | Phase | Agent Role | Dependencies | Status | Owner | Handoff | Blocker / Notes |
|---|---|---|---|---|---|---|---|---|
| `P0-DB-03` | `@sellox/db` Phase 0–1 Core Typed `$queryRaw` Helpers (`Q1`, `Q3`, `Q7`, `Q9`, `localities`) | P0 | Database / SQL Engineer | `P0-DB-01`, `P0-DB-02`, `P0-CNTR-04` | `DONE` | W2-DB | [P0-DB-03.md](./HANDOFFS/P0-DB-03.md) | — |
| `P0-DB-04` | `@sellox/db` Deterministic Kerala Seed Catalog (≥320 Listings, 42 Polygons, 21 Localities) | P0 | Database / Data Seed Engineer | `P0-DB-01`, `P0-DB-02` | `DONE` | W2-DB | [P0-DB-04.md](./HANDOFFS/P0-DB-04.md) | — |
| `P0-DOM-02` | `@sellox/domain` Location Privacy, Listing Guards, `listingMachine` & `mediaMachine` | P0 | Domain Engineer | `P0-DOM-01` | `DONE` | W2-Domain-Intel | [P0-DOM-02.md](./HANDOFFS/P0-DOM-02.md) | `REC-05` (`PAUSED`) ratified |
| `P0-API-02` | API Health (`/health`, `/readyz`), Meta & Config/Locality Routes | P0 | Backend API Engineer | `P0-API-01`, `P0-DB-01`, `P0-CNTR-04` | `DONE` | W2-API | [P0-API-02.md](./HANDOFFS/P0-API-02.md) | — |
| `P0-API-03` | API Auth (OTP, Google, Refresh Reuse, Logout) & Me Profile/Devices Routes | P0 | Backend Auth & Security Engineer | `P0-API-01`, `P0-DB-01`, `P0-DOM-01`, `P0-CNTR-03`, `P0-CNTR-04` | `DONE` | W2-API | [P0-API-03.md](./HANDOFFS/P0-API-03.md) | — |
| `P0-APP-05` | Flutter Auth State, Mode Config Engine & Global Shell Chrome | P0 | Flutter State & Shell Engineer | `P0-APP-03`, `P0-APP-04`, `P0-CNTR-04` | `DONE` | W2-Flutter | [P0-APP-05.md](./HANDOFFS/P0-APP-05.md) | — |
| `P1-CNTR-01` | `@sellox/contracts` Phase 1 DTOs (`search`, `deals`, `alerts`, `trust`, `mcp`, `admin`) & OpenAPI/Dart Sync | P1 | Backend Contracts Engineer | `P0-CNTR-04` | `DONE` | W2-Contracts | [P1-CNTR-01.md](./HANDOFFS/P1-CNTR-01.md) | `REC-01..06` ratified |
| `P1-DB-01` | `@sellox/db` Phase 1 Search, Saved-Search Matcher & Moderation Raw-SQL Queries | P1 | Database / SQL Engineer | `P0-DB-01`, `P0-DB-02` | `DONE` | W2-DB | [P1-DB-01.md](./HANDOFFS/P1-DB-01.md) | — |
| `P1-DOM-01` | `@sellox/domain` Phase 1 Pure State Machines (`conversation`, `alert`, `verification`, `moderation`) | P1 | Domain Engineer | `P0-DOM-01` | `DONE` | W2-Domain-Intel | [P1-DOM-01.md](./HANDOFFS/P1-DOM-01.md) | — |
| `P1-INT-01` | `@sellox/intelligence` Phase 1 Rule/Gazetteer NL Pre-Parser & Manglish/Scam Lexicons | P1 | AI / NLP Engineer | `P0-INT-01` | `DONE` | W2-Domain-Intel | [P1-INT-01.md](./HANDOFFS/P1-INT-01.md) | — |
| `P1-WRK-01` | BullMQ Workers Bootstrap (`workers/`), Redis Client, Socket Emitter & S3 Adapter | P1 | Backend Workers Engineer | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P0-CNTR-02`, `P0-DB-01` | `DONE` | W2-Wrk-Mcp-Infra | [P1-WRK-01.md](./HANDOFFS/P1-WRK-01.md) | — |
| `P1-MCP-01` | `mcp/` Streamable HTTP Host, Redis Session Store, PAT Auth & Atomic Quota Limiter | P1 | MCP Platform Engineer | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P0-CNTR-02`, `P0-DB-01` | `DONE` | W2-Wrk-Mcp-Infra | [P1-MCP-01.md](./HANDOFFS/P1-MCP-01.md) | — |
| `P1-INFRA-01` | Render Staging/Prod Blueprint, Cloudflare R2 CORS/Lifecycle & Migration Scripts | P1 | DevOps / SRE Engineer | `P0-INFRA-01`, `P0-INFRA-03`, `P0-INFRA-04` | `DONE` | W2-Wrk-Mcp-Infra | [P1-INFRA-01.md](./HANDOFFS/P1-INFRA-01.md) | — |

### Wave `W3` — Phase 0 Gate Sign-Off (`G0`), Domain Services, Media/Map/RT APIs, Media Workers & Shared UI (17 WPs)

| WP ID | Title | Phase | Agent Role | Dependencies | Status | Owner | Handoff | Blocker / Notes |
|---|---|---|---|---|---|---|---|---|
| `P0-APP-06` | Flutter Splash, Onboarding & Auth Screens + Phase 0 Router Assembly | P0 | Flutter Feature Engineer | `P0-APP-05`, `P0-API-03` | `DONE` | W3-Done | [P0-APP-06.md](./HANDOFFS/P0-APP-06.md) | — |
| `P0-QA-02` | Phase 0 Exit Gate (`G0`) Verification Suite (`SP-01`..`SP-06`, `RC-03`, Contract & Mode Switch) | P0 | QA Automation Engineer | `P0-DB-03`, `P0-DB-04`, `P0-API-02`, `P0-API-03`, `P0-APP-05`, `P0-QA-01` | `DONE` | W3-Done | [P0-QA-02.md](./HANDOFFS/P0-QA-02.md) | **Gate G0 Sign-Off WP** |
| `P1-DOM-02` | `@sellox/domain` Transactional Listing Lifecycle Service | P1 | Backend Domain Engineer | `P0-DB-02`, `P0-DB-03`, `P0-DOM-02`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-DOM-02.md](./HANDOFFS/P1-DOM-02.md) | — |
| `P1-DOM-03` | `@sellox/domain` Search, Conversation, Alert & Moderation Services | P1 | Backend Domain Engineer | `P1-DB-01`, `P1-DOM-01`, `P1-INT-01`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-DOM-03.md](./HANDOFFS/P1-DOM-03.md) | — |
| `P1-API-01` | API Media Routes (Presigned Upload, Complete, Delete, Reorder) | P1 | Backend API Engineer | `P0-API-01`, `P0-DB-02`, `P0-DOM-02`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-API-01.md](./HANDOFFS/P1-API-01.md) | — |
| `P1-API-02` | API Map Viewport Clustering & OSRM/Valhalla Travel ETA Routes | P1 | Backend Spatial API Engineer | `P0-API-01`, `P0-DB-03`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-API-02.md](./HANDOFFS/P1-API-02.md) | — |
| `P1-API-03` | API Socket.IO `/rt` Realtime Gateway, Auth Handshake & Broadcaster | P1 | Backend Realtime Engineer | `P0-API-01`, `P0-DB-01`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-API-03.md](./HANDOFFS/P1-API-03.md) | — |
| `P1-WRK-02` | Workers Media Pipeline (`mediaProcess` + `mediaGc`) | P1 | Backend Media Pipeline Engineer | `P1-WRK-01`, `P0-DB-01`, `P0-DOM-02` | `DONE` | W3-Done | [P1-WRK-02.md](./HANDOFFS/P1-WRK-02.md) | Resolve `REC-01` (`full_1440` vs `1600`) |
| `P1-MCP-02` | `mcp/` Zero-Leak PII/Location Redactor, Prompt-Injection Sanitizer & Async Audit Writer | P1 | MCP Security Engineer | `P1-MCP-01`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-MCP-02.md](./HANDOFFS/P1-MCP-02.md) | — |
| `P1-MCP-03` | `@sellox/mcp-stdio` Local CLI Bridge (`npx @sellox/mcp-stdio`) | P1 | MCP Tooling Engineer | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-MCP-03.md](./HANDOFFS/P1-MCP-03.md) | — |
| `P1-APP-01` | Flutter Shared Cards, BlurHash Image, Pins, Safety Banner & Fair-Price Badge | P1 | Flutter UI Component Engineer | `P0-APP-02`, `P0-APP-05`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-APP-01.md](./HANDOFFS/P1-APP-01.md) | — |
| `P1-APP-02` | Flutter Schema-Driven Dynamic Form & Facet Filter Sheet Widgets | P1 | Flutter Dynamic Schema UI Engineer | `P0-APP-02`, `P0-APP-05`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-APP-02.md](./HANDOFFS/P1-APP-02.md) | — |
| `P1-APP-03` | Flutter Foreground Location Service & Bounded Map Tile Disk Cache | P1 | Flutter Geo & Map Infrastructure Engineer | `P0-APP-03`, `P0-APP-04` | `DONE` | W3-Done | [P1-APP-03.md](./HANDOFFS/P1-APP-03.md) | — |
| `P1-APP-04` | Flutter Realtime Socket `/rt`, Presigned Upload Manager & FCM Push Router | P1 | Flutter Realtime & Media Engineer | `P0-APP-03`, `P0-APP-05`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-APP-04.md](./HANDOFFS/P1-APP-04.md) | — |
| `P1-APP-05` | Flutter Connect Your AI Feature (`features/ai_connect/` — `/me/ai`) | P1 | Flutter Feature Engineer | `P0-APP-03`, `P0-APP-05`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-APP-05.md](./HANDOFFS/P1-APP-05.md) | — |
| `P1-APP-06` | Flutter Verification Centre Feature (`features/verification/` — `/me/verification`) | P1 | Flutter Feature Engineer | `P0-APP-03`, `P0-APP-05`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-APP-06.md](./HANDOFFS/P1-APP-06.md) | Resolve `REC-03` (Verification routes) |
| `P1-APP-07` | Flutter Settings, Blocks, DPDP Export/Delete & Legal (`features/settings/` — `/me/settings`) | P1 | Flutter Feature Engineer | `P0-APP-02`, `P0-APP-03`, `P0-APP-05`, `P1-CNTR-01` | `DONE` | W3-Done | [P1-APP-07.md](./HANDOFFS/P1-APP-07.md) | — |

### Wave `W4` — Phase 1 Feature APIs, Alert/Push/Risk Workers, MCP Read Tools & Flutter Feature Modules (23 WPs)

| WP ID | Title | Phase | Agent Role | Dependencies | Status | Owner | Handoff | Blocker / Notes |
|---|---|---|---|---|---|---|---|---|
| `P1-API-04` | API Listings CRUD, Lifecycle, Similar, View Tracking & Compare | P1 | Backend API Engineer | `P1-DOM-02`, `P0-DB-03`, `P1-CNTR-01` | `DONE` | W4-Done | [P1-API-04.md](./HANDOFFS/P1-API-04.md) | — |
| `P1-API-05` | API Search (Structured + NL Parse) & Baseline Market Stats | P1 | Backend Search API Engineer | `P1-DOM-03`, `P1-DB-01`, `P1-INT-01`, `P1-CNTR-01` | `DONE` | W4-Done | [P1-API-05.md](./HANDOFFS/P1-API-05.md) | — |
| `P1-API-06` | API Watchlist & Saved Searches Routes | P1 | Backend API Engineer | `P1-DOM-03`, `P0-DB-01`, `P1-CNTR-01` | `DONE` | W4-Done | [P1-API-06.md](./HANDOFFS/P1-API-06.md) | Resolve `REC-02` (Saved Search cap) |
| `P1-API-07` | API Notifications, Public Users/Blocks, Reports & Grievances | P1 | Backend API Engineer | `P1-DOM-03`, `P1-API-03`, `P1-CNTR-01` | `DONE` | W4-Done | [P1-API-07.md](./HANDOFFS/P1-API-07.md) | — |
| `P1-API-08` | API Me Inventory/Stats/Blocks, Email Verification & DPDP Export/Delete | P1 | Backend Account & Privacy API Engineer | `P1-DOM-03`, `P0-DB-03`, `P1-CNTR-01` | `DONE` | W4-Done | [P1-API-08.md](./HANDOFFS/P1-API-08.md) | Resolve `REC-03` (Verification routes) |
| `P1-API-09` | API Conversations & Realtime Messages | P1 | Backend Chat & Realtime API Engineer | `P1-DOM-03`, `P1-API-03`, `P0-DB-03`, `P1-CNTR-01` | `DONE` | W4-Done | [P1-API-09.md](./HANDOFFS/P1-API-09.md) | — |
| `P1-API-10` | API AI Connect (PAT/Audit/Status) & P1 Minimal Internal Moderation Endpoints | P1 | Backend MCP & Moderation API Engineer | `P1-DOM-03`, `P0-DB-01`, `P1-DB-01`, `P1-CNTR-01` | `DONE` | W4-Done | [P1-API-10.md](./HANDOFFS/P1-API-10.md) | — |
| `P1-WRK-03` | Workers Saved-Search Instant Matcher & Daily Digest Scheduler | P1 | Backend Workers Engineer | `P1-WRK-01`, `P1-DB-01`, `P1-DOM-01` | `DONE` | W4-Done | [P1-WRK-03.md](./HANDOFFS/P1-WRK-03.md) | — |
| `P1-WRK-04` | Workers Listing Expiry Sweep & FCM Push Delivery | P1 | Backend Workers Engineer | `P1-WRK-01`, `P0-DOM-02`, `P0-CNTR-03` | `DONE` | W4-Done | [P1-WRK-04.md](./HANDOFFS/P1-WRK-04.md) | — |
| `P1-WRK-05` | Workers Phase 1 Risk Scan, MCP Audit Daily Rollup & DPDP Media Purge | P1 | Backend Trust & Workers Engineer | `P1-WRK-01`, `P1-DB-01`, `P1-INT-01` | `DONE` | W4-Done | [P1-WRK-05.md](./HANDOFFS/P1-WRK-05.md) | — |
| `P1-MCP-04` | MCP Phase 1 Read Tools (`7+1` Tools & `FEATURE_MCP_WRITES=false` Guard) | P1 | MCP Tools Engineer | `P1-MCP-01`, `P1-MCP-02`, `P0-DB-03`, `P1-DB-01`, `P1-CNTR-01` | `DONE` | W4-Done | [P1-MCP-04.md](./HANDOFFS/P1-MCP-04.md) | — |
| `P1-APP-08` | Flutter Explore Map Feature (`features/explore/` — `/explore`) | P1 | Flutter Map Feature Engineer | `P0-APP-06`, `P1-APP-01`, `P1-APP-02`, `P1-APP-03` | `DONE` | W4-Done | [P1-APP-08.md](./HANDOFFS/P1-APP-08.md) | — |
| `P1-APP-09` | Flutter Browse & Schema Facets Feature (`features/browse/` — `/browse`) | P1 | Flutter Feature Engineer | `P0-APP-06`, `P1-APP-01`, `P1-APP-02` | `DONE` | W4-Done | [P1-APP-09.md](./HANDOFFS/P1-APP-09.md) | — |
| `P1-APP-10` | Flutter Unified Search Feature (`features/search/` — `/search`) | P1 | Flutter Search Feature Engineer | `P0-APP-06`, `P1-APP-01`, `P1-APP-02` | `DONE` | W4-Done | [P1-APP-10.md](./HANDOFFS/P1-APP-10.md) | — |
| `P1-APP-11` | Flutter Side-by-Side Compare Feature (`features/compare/` — `/compare`) | P1 | Flutter Feature Engineer | `P0-APP-06`, `P1-APP-01` | `DONE` | W4-Done | [P1-APP-11.md](./HANDOFFS/P1-APP-11.md) | — |
| `P1-APP-12` | Flutter Listing Detail & Fullscreen Media Gallery (`features/listing/` — `/listing/:id`) | P1 | Flutter Feature Engineer | `P0-APP-06`, `P1-APP-01`, `P1-APP-03` | `DONE` | W4-Done | [P1-APP-12.md](./HANDOFFS/P1-APP-12.md) | — |
| `P1-APP-13` | Flutter Public Seller Profile (`features/seller/` — `/seller/:id`) | P1 | Flutter Feature Engineer | `P0-APP-06`, `P1-APP-01` | `DONE` | W4-Done | [P1-APP-13.md](./HANDOFFS/P1-APP-13.md) | — |
| `P1-APP-14` | Flutter Notifications Centre (`features/notifications/` — `/notifications`) | P1 | Flutter Feature Engineer | `P0-APP-06`, `P1-APP-04` | `DONE` | W4-Done | [P1-APP-14.md](./HANDOFFS/P1-APP-14.md) | — |
| `P1-APP-15` | Flutter Sell Wizard & Real Estate Plot Boundary Drawer (`features/sell/` — `/sell`) | P1 | Flutter Sell & Geo Canvas Engineer | `P0-APP-06`, `P1-APP-01..04` | `DONE` | W4-Done | [P1-APP-15.md](./HANDOFFS/P1-APP-15.md) | — |
| `P1-APP-16` | Flutter Deals Hub & Realtime Chat Thread (`features/deals/` — `/deals`) | P1 | Flutter Chat & Realtime Engineer | `P0-APP-06`, `P1-APP-01`, `P1-APP-04` | `DONE` | W4-Done | [P1-APP-16.md](./HANDOFFS/P1-APP-16.md) | — |
| `P1-APP-17` | Flutter Me Hub & Seller Inventory Dashboard (`features/me/` — `/me`, `/me/listings`) | P1 | Flutter Feature Engineer | `P0-APP-06`, `P1-APP-01` | `DONE` | W4-Done | [P1-APP-17.md](./HANDOFFS/P1-APP-17.md) | — |
| `P1-APP-18` | Flutter Saved / Watchlist Feature (`features/saved/` — `/me/saved`) | P1 | Flutter Feature Engineer | `P0-APP-06`, `P1-APP-01` | `DONE` | W4-Done | [P1-APP-18.md](./HANDOFFS/P1-APP-18.md) | — |
| `P1-APP-19` | Flutter Saved Searches & Alerts Feature (`features/alerts/` — `/me/alerts`) | P1 | Flutter Feature Engineer | `P0-APP-06`, `P1-APP-01`, `P1-APP-02` | `DONE` | W4-Done | [P1-APP-19.md](./HANDOFFS/P1-APP-19.md) | — |

### Wave `W5` — Runtime Wiring, Full Router/ARB Parity, Beta Seed & Ops Runbooks (6 WPs)

| WP ID | Title | Phase | Agent Role | Dependencies | Status | Owner | Handoff | Blocker / Notes |
|---|---|---|---|---|---|---|---|---|
| `P1-API-11` | API Phase 1 Module Registry, Queue Producers & End-to-End Boot Wiring | P1 | Backend Integration Architect | `P0-API-02`, `P0-API-03`, `P1-API-01..10` | `DONE` | W5-Done | [P1-API-11.md](./HANDOFFS/P1-API-11.md) | — |
| `P1-WRK-06` | Workers Phase 1 Processor & Singleton Scheduler Wiring | P1 | Backend Workers Integrator | `P1-WRK-01..05` | `DONE` | W5-Done | [P1-WRK-06.md](./HANDOFFS/P1-WRK-06.md) | — |
| `P1-APP-20` | Full `GoRouter` Phase 1 Route Composition & Deep-Link Wiring | P1 | Flutter Integration Architect | `P0-APP-06`, `P1-APP-05..19` | `DONE` | W5-Done | [P1-APP-20.md](./HANDOFFS/P1-APP-20.md) | — |
| `P1-APP-21` | Complete Bilingual (`en`/`ml`) ARB Parity & Accessibility Polish | P1 | Flutter i18n & Accessibility Engineer | `P1-APP-05..19` | `DONE` | W5-Done | [P1-APP-21.md](./HANDOFFS/P1-APP-21.md) | — |
| `P1-DB-02` | Beta Launch Supply Seed (≥500 Active Thiruvananthapuram Listings) | P1 | Database / Supply Data Engineer | `P0-DB-04` | `DONE` | W5-Done | [P1-DB-02.md](./HANDOFFS/P1-DB-02.md) | — |
| `P1-DOCS-01` | Phase 1 Moderation Ops Runbook, MCP Setup Guide & Store Compliance Docs | P1 | Technical Writer / Ops Lead | `P1-API-10`, `P1-MCP-03`, `P1-INFRA-01` | `DONE` | W5-Done | [P1-DOCS-01.md](./HANDOFFS/P1-DOCS-01.md) | — |

### Wave `W6` — Phase 1 MVP Release Gate (`G1`): Contract Freeze, QA, Security, Goldens, Patrol & Load (12 WPs)

| WP ID | Title | Phase | Agent Role | Dependencies | Status | Owner | Handoff | Blocker / Notes |
|---|---|---|---|---|---|---|---|---|
| `P1-CNTR-02` | Phase 1 OpenAPI Freeze, `oasdiff` Guard & Dart Fixture Validation | P1 | Contracts & Release Engineer | `P1-API-11`, `P1-APP-20` | `IN_REVIEW` | W6-Lead | — | Zero git drift on `openapi.json` & generated Dart; `oasdiff` CLI not installed on host |
| `P1-QA-01` | API Phase 1 Integration & Strict Zod Response Suite | P1 | Backend QA Engineer | `P1-API-11`, `P0-QA-01`, `P0-DB-04` | `DONE` | W6-API | [P1-QA-01.md](./HANDOFFS/P1-QA-01.md) | 6/6 PASS (fixed `phoneVerified` & `PAUSED` renew bugs) |
| `P1-QA-02` | API Phase 1 Concurrency & Idempotency Race Suite (`RC-03`, `RC-05`) | P1 | Backend Reliability Engineer | `P1-API-11`, `P0-QA-01` | `DONE` | W6-API | [P1-QA-02.md](./HANDOFFS/P1-QA-02.md) | 3/3 PASS (`RC-03`, `RC-05`, parallel `Idempotency-Key`) |
| `P1-QA-03` | Workers Phase 1 Integration Suite (`media`, `alerts`, `expire`, `push`, `purge`) | P1 | Backend Workers QA Engineer | `P1-WRK-06`, `P0-QA-01`, `P0-DB-04` | `DONE` | W6-Wrk-MCP | [P1-QA-03.md](./HANDOFFS/P1-QA-03.md) | 7/7 PASS |
| `P1-QA-04` | MCP Phase 1 Protocol, Scope, Quota & `mcp-stdio` Verification Suite | P1 | MCP QA Engineer | `P1-MCP-03`, `P1-MCP-04`, `P0-QA-01`, `P0-DB-04` | `DONE` | W6-Wrk-MCP | [P1-QA-04.md](./HANDOFFS/P1-QA-04.md) | 9/9 PASS (MCP HTTP + stdio bridge) |
| `P1-QA-05` | Intelligence NL Pre-Parser Bilingual & Manglish Eval Suite | P1 | AI / Search Eval Engineer | `P1-INT-01` | `DONE` | W6-Wrk-MCP | [P1-QA-05.md](./HANDOFFS/P1-QA-05.md) | 2/2 PASS (`F1=98.13%`, `p95=6.910ms`) |
| `P1-QA-06` | Flutter Provider & Repository Unit Test Integration Suite | P1 | Flutter QA Engineer | `P1-APP-20`, `P1-APP-21` | `DONE` | W6-Flutter | [P1-QA-06.md](./HANDOFFS/P1-QA-06.md) | 8/8 PASS, 0 analyzer issues |
| `P1-QA-07` | Flutter 4-Variant Golden Matrix & Accessibility (`WCAG 2.1 AA`) Suite | P1 | Flutter Accessibility & Visual QA Engineer | `P1-APP-20`, `P1-APP-21` | `DONE` | W6-Flutter | [P1-QA-07.md](./HANDOFFS/P1-QA-07.md) | 28/28 a11y PASS (`2.0x` scale, `en`/`ml`, light/dark); PNG goldens deferred |
| `P1-QA-08` | Patrol End-to-End Phase 1 Critical Journeys Suite (`J-01`..`J-22` P1 Subset) | P1 | Mobile E2E Automation Engineer | `P1-API-11`, `P1-WRK-06`, `P1-MCP-04`, `P1-APP-20`, `P1-APP-21`, `P0-DB-04` | `NOT_STARTED` | Unassigned | — | Deferred: requires Android emulator / device runtime |
| `P1-SEC-01` | OWASP API Top-10, SQLi/BOLA/BFLA & Privacy Leak Security Suite | P1 | Application Security Engineer | `P1-API-11`, `P0-QA-01`, `P0-DB-04` | `DONE` | W6-API | [P1-SEC-01.md](./HANDOFFS/P1-SEC-01.md) | 9/9 PASS |
| `P1-SEC-02` | MCP Phase 1 Security, Redaction, Session Hijack & Secret Scan Suite | P1 | AI / MCP Security Engineer | `P1-MCP-04`, `P0-QA-01` | `DONE` | W6-Wrk-MCP | [P1-SEC-02.md](./HANDOFFS/P1-SEC-02.md) | 4/4 PASS + `.gitleaks.toml` (CLI binary not installed) |
| `P1-QA-09` | Phase 1 Load Smoke (`k6`) & MVP Release Gate Sign-Off Report | P1 | Performance / Release QA Lead | `P1-API-11`, `P1-WRK-06`, `P1-MCP-04`, `P1-DB-02`, `P1-APP-20` | `IN_REVIEW` | W6-Lead | [P1-QA-09.md](./HANDOFFS/P1-QA-09.md) | **Gate G1 Sign-Off Report** (`k6`, `gitleaks`, `oasdiff`, Patrol, goldens & APK pending CI/host) |


---

## 4. Phase 2 Progress Snapshot (`W7`–`W8a` Implemented & Verified)

| Sub-Wave | Work Packages | Status | Handoffs / Verified Result |
|---|---|---|---|
| **`W7a` (6/6)** | `P2-CNTR-01`, `P2-DB-01`, `P2-DOM-01`, `P2-DOM-02`, `P2-INT-01`, `P2-INT-02` | `DONE` | Contracts `84/84`, DB `phase2_queries` `13/13`, Domain `263/263` (`98.38%` branch cov on new machines), Intelligence `96/96` (incl. `gemini_phase2.test.ts` `11/11`) |
| **`W7b` (14/14)** | `P2-API-01..06`, `P2-WRK-01..05`, `P2-MCP-01..03` | `DONE` | API `81/81` (incl. `p2_core_apis` `8/8`, `p2_ai_hitl_boosts_apis` `6/6`), Workers `49/49`, MCP `56/56` (OAuth 2.1 PKCE `S256` `8/8`, P2 tools/resources/HITL `6/6`, zero Fastify/BullMQ imports) |
| **`W8a` (11/11)** | `P2-CNTR-02`, `P2-APP-01..10` + `app_router.dart` (`/assistant`, `/inbox/agent-actions`) | `DONE` | `openapi.json` (**125 paths, 397 schemas**) + Dart codegen (**127 enums, 299 DTOs**); Flutter `flutter analyze` `0` issues, `flutter test` **`282/282`** passed (`268` bilingual ARB keys OK); `oasdiff` CLI deferred to CI |
| **`W8b` Wiring & Security** | `P2-WIRING` (17 API routes + 7 worker processors), `P2-SEC-01`, `P2-QA-01` | `DONE` | `boot_wiring` `3/3`, `wiring` `6/6`, `red_team_injection` `8/8`, `p2_webhooks_ssrf` + `p2_races` `6/6`; see [PHASE2_GATE_REPORT.md](./PHASE2_GATE_REPORT.md) |
| **Deferred / CI (`W8`)** | `P2-QA-02..06` (expanded evals, Patrol E2E, goldens, `k6` 50k load) | `NOT_STARTED` | `k6`, `gitleaks`, `oasdiff`, and Android emulator are not installed on this host |


---

## 5. Phase 3 Progress Snapshot (`W9`–`W10` Implemented & Verified)

| Sub-Wave | Work Packages | Status | Handoffs / Verified Result |
|---|---|---|---|
| **`W9a` Foundations (4/4)** | `P3-CNTR-01`, `P3-DB-01`, `P3-DOM-01`, `P3-INT-01` | `DONE` | Contracts `92/92`; Kochi seed **558 active Kochi + 517 TVM = 1,075 listings** across 11 modes & 53 categories (`phase3_kochi_queries` `8/8`); Domain `274/274` (`95.24%` branch cov on P3); Intelligence `103/103` (**100%** wildlife/`<8w` block & Q&A guardrails) |
| **`W9b` Backend, Workers & MCP (5/5)** | `P3-API-01..03`, `P3-WRK-01`, `P3-MCP-01` | `DONE` | API + wiring (`boot_wiring` + `p3_modes_and_apis` `9/9`); Workers + wiring (`wiring` + `p3_workers` `12/12`); MCP `69/69` (`send_message`, `<= 50` batch drafts, `NEVER_ALLOW` `403`) |
| **`W9`/`W10` Next.js 15 Admin Console (5/5)** | `P3-ADM-01..04`, `P3-QA-02` | `DONE` | `@sellox/admin` Next.js `15.5.31` `next build` (`10/10` static routes), strict DAG `lint`/`typecheck` `0` errors, `admin_console.test.ts` `12/12` (**`89.66%` cov**) |
| **`W10` Flutter & QA/Gate (5/6)** | `P3-APP-01..03`, `P3-QA-01`, `P3-SEC-01` | `DONE` / `IN_REVIEW` | `flutter analyze` `0` issues, `p3_features_widgets_test.dart` `14/14`; `pnpm turbo run build typecheck lint` **34/34 passed** across all 11 packages; see [PHASE3_GATE_REPORT.md](./PHASE3_GATE_REPORT.md) |
| **Deferred / CI (`W10`)** | `P3-QA-03` (`k6` 250k-listing scale load & Patrol E2E) | `NOT_STARTED` | `k6` CLI and Android emulator not installed on this host |


---

## 6. Phase 4 Progress Snapshot (`W11`–`W12` Implemented & Verified)

| Sub-Wave | Work Packages | Status | Handoffs / Verified Result |
|---|---|---|---|
| **`W11a` Foundations (3/3)** | `P4-CNTR-01`, `P4-DB-01`, `P4-DOM-01` | `DONE` | Contracts `97/97` + `openapi_public.json`; Config `27/27` (`en`, `ml`, `ta`, `kn`, `hi`); Migration `0003_p4_platform` + **144 multi-city listings** (**1,220 total active** across TVM, Kochi, Kozhikode, Thrissur, Coimbatore, Bengaluru; `phase4_multicity` `6/6`); Domain `285/285` (**`97.13%` branch cov**) |
| **`W11b` Public API, Partners & Reservations (3/3)** | `P4-API-01`, `P4-API-02`, `P4-QA-01` | `DONE` | Wired in `api/src/modules/index.ts`; `boot_wiring` + live Postgres/Redis `public_api_regression` **8/8 passed** (`sx_pub_*` keys, tiered `429`, MCP-parity redaction, HMAC partner webhooks + `"Inspected"` badge, fail-closed `403` vs enabled `<= 5%`/`₹25k` holds) |
| **`W11`/`W12` Consumer Web & Dev Portal (3/3)** | `P4-APP-01`, `P4-DOCS-01`, `P4-SEC-01` | `DONE` | `@sellox/web` Next.js `15.5.31` full 16-route marketplace (`/`, `/explore`, `/listing/[id]`, `/compare`, `/seller/[id]`, `/login`, `/sell`, `/deals`, `/me`, `/me/saved`, `/me/alerts`, `/me/ai`, `/assistant`, `/inbox/agent-actions`, `/developers`), strict DAG `#10b`, `13/13` web tests; `pnpm turbo run build typecheck lint test` **49/49 passed** across all 12 packages; see [PHASE4_GATE_REPORT.md](./PHASE4_GATE_REPORT.md) |


---

## 7. Staging VPS (`193.203.163.77`) & Physical Android Device (`192.168.1.2:46417`) Verification (`2026-12-23`)

- **VPS Deployment (`sellox-vps` / `http://193.203.163.77`)**:
  - All 5 systemd services (`sellox-api`, `sellox-workers`, `sellox-mcp`, `sellox-web`, `sellox-admin`) + `nginx` + `127.0.0.1`-bound Docker (`postgres` PG16+PostGIS+pgvector, `redis` 7.4, `seaweedfs` S3) `active` and healthy (`/readyz` `200 OK`).
  - `sellox-workers` running all **19 Phase 1–3 BullMQ queues** and **10 singleton cron schedulers** against Prisma/Redis/SeaweedFS.
  - Reference + token-free showcase catalog seeded (`11` modes, `53` categories, `41` active localities across 6 South India cities, `33` `SafeMeetSpot`s, `60` bilingual active showcase listings with `12` CCW plot polygons, and **`token_rows = 0`**).
  - Phase 2 AI & MCP evaluation suites verified (`P2-QA-03` `5/5` PASS: NL `98.13%` F1, Fair-Price `2.99%` MAPE & `100% UNKNOWN` `< 5` peers, AI Draft `100%`, `pHash` `100%`, Scam Shield `97.50%` recall / `0.00%` FPR; `P2-QA-04` `2/2` PASS: `28/28` `100%` tool selection & `218` fuzzed inputs `0` unhandled exceptions).
- **Physical Android 15 Device Verification (`motorola edge (2022)`, `arm64-v8a`, `192.168.1.2:46417`)**:
  - Built and installed `app-arm64-v8a-staging-release.apk` (`flutter analyze` `0` issues, `flutter test` `289/289` PASS) connected to `http://193.203.163.77`.
  - Manually verified via ADB UI automation (`ZERO_CRASHES` in `adb logcat`):
    1. **Onboarding & Explore Map (`/explore`)**: Bilingual `en`/`ml` launch, OpenStreetMap street tiles, live VPS price pills & plot boundaries, `Heatmap` / `Draw` / `Ask AI` overlays, and full theme + subcategory switching across `All Items`, `Real Estate` (emerald), and `Motors` (crimson).
    2. **Browse Feed (`/browse`), NL Search (`/search`) & Visual Image Search (`/search/image`)**: Live GPS proximity matching (`Guruvayur` Malayalam listing `3.7 km` away), cross-city NL search (`"plot kazhakkoottam"` -> `Kazhakkoottam` + `real_estate.land` chips -> 3 bilingual Kazhakkoottam plot listings), and Photo Search screen.
    3. **Listing Detail (`/listing/:id`) & Public Seller Profile (`/seller/:id`)**: `Taken in Sell-Ox` provenance badge, `Inspected` partner card, `< 5` peer Fair-Price suppression guard, Price History, Area & Unit Rate (`₹/cent`, `₹/sqft`), privacy-radius mini-map (`~450m`), Public Q&A, dark-mode high-contrast verification badges (`Phone Verified`, `Email Verified`, `ID Verified`), `Active Listings (19)`, `Sold (15)`, and `Reviews (22)`.
    4. **Live End-to-End Phone OTP Auth & Authenticated Flows**: Live OTP request/verify (`POST /v1/auth/otp/request` & `/verify` `200`, Socket.IO `/rt` WebSocket `101`), `Me` Seller Funnel analytics (`7d`/`30d`/`90d`), `Connect Your AI (MCP)` (`http://193.203.163.77/mcp` online, client config snippets, 6-scope PAT creation sheet & OAuth `ALWAYS_ASK` policy selector), `Verification & Trust` (`50/100` trust score + tokenized DigiLocker/DL/Passport KYC), Malayalam `ക്രമീകരണങ്ങൾ` (`ml` toggle, Night Map, Low-Data, Approximate Location, Quiet Hours), `+ Sell` 5-step wizard (`Auto-fill with AI` + short video), `Deals` + `AI Approvals`, and `Sell-Ox AI Assistant`.
