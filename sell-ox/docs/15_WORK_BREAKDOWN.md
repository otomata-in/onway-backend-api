# 15 — Work Breakdown Structure (WBS) & Multi-Agent Execution Backlog

> **Status:** Planning Approved — Ready for Wave `W0` Execution  
> **Date:** December 13, 2026  
> **Canonical Contract:** [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) (**wins on any conflict**)  
> **Companion Specs:** [01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md) · [02_SYSTEM_ARCHITECTURE.md](./02_SYSTEM_ARCHITECTURE.md) · [03_DATABASE_DESIGN.md](./03_DATABASE_DESIGN.md) · [04_BACKEND_API_SPEC.md](./04_BACKEND_API_SPEC.md) · [05_MCP_SERVER_SPEC.md](./05_MCP_SERVER_SPEC.md) · [06_UI_DESIGN_SYSTEM.md](./06_UI_DESIGN_SYSTEM.md) · [07_FLUTTER_APP_ARCHITECTURE.md](./07_FLUTTER_APP_ARCHITECTURE.md) · [08_PAGE_SPECS_DISCOVERY.md](./08_PAGE_SPECS_DISCOVERY.md) · [09_PAGE_SPECS_TRANSACT_ACCOUNT.md](./09_PAGE_SPECS_TRANSACT_ACCOUNT.md) · [10_DOMAIN_LIFECYCLES.md](./10_DOMAIN_LIFECYCLES.md) · [11_INTELLIGENCE_TRUST_SAFETY.md](./11_INTELLIGENCE_TRUST_SAFETY.md) · [12_TESTING_QA_STRATEGY.md](./12_TESTING_QA_STRATEGY.md) · [13_DEVOPS_ENVIRONMENTS.md](./13_DEVOPS_ENVIRONMENTS.md) · [14_EXECUTION_PLAN_MULTI_AGENT.md](./14_EXECUTION_PLAN_MULTI_AGENT.md)  
> **Live Execution Tracking:** [execution/STATUS.md](./execution/STATUS.md) · [execution/DECISIONS.md](./execution/DECISIONS.md) · [execution/HANDOFFS/README.md](./execution/HANDOFFS/README.md)

---

## Table of Contents

1. [WBS Governance & Multi-Agent Execution Rules](#1-wbs-governance--multi-agent-execution-rules)
2. [WP ID Convention, Area Taxonomy & Effort Scale](#2-wp-id-convention-area-taxonomy--effort-scale)
3. [Summary Inventory by Phase, Wave & Area](#3-summary-inventory-by-phase-wave--area)
4. [Phase 0 & Phase 1 (MVP) Complete Granular Backlog (Waves `W0`–`W6`, 90 WPs)](#4-phase-0--phase-1-mvp-complete-granular-backlog-waves-w0w6-90-wps)
   - [Wave `W0` — Monorepo, Infra, Config & Core Contracts (9 WPs)](#wave-w0--monorepo-infra-config--core-contracts-9-wps)
   - [Wave `W1` — Phase 0 Contracts/Codegen, DB DDL & Triggers, Domain Core, API Core & Client Foundations (10 WPs)](#wave-w1--phase-0-contractscodegen-db-ddl--triggers-domain-core-api-core--client-foundations-10-wps)
   - [Wave `W2` — Seeds, Spatial Queries, Phase 0 APIs, Mode Engine, Workers/MCP Hosts & Phase 1 DTOs (13 WPs)](#wave-w2--seeds-spatial-queries-phase-0-apis-mode-engine-workersmcp-hosts--phase-1-dtos-13-wps)
   - [Wave `W3` — Phase 0 Gate Sign-Off, Domain Services, Media/Map/Realtime APIs, Media Workers & Shared UI (17 WPs)](#wave-w3--phase-0-gate-sign-off-domain-services-mediamaprealtime-apis-media-workers--shared-ui-17-wps)
   - [Wave `W4` — Phase 1 Feature APIs, Alert/Push/Risk Workers, MCP P1 Read Tools & Flutter Feature Modules (23 WPs)](#wave-w4--phase-1-feature-apis-alertpushrisk-workers-mcp-p1-read-tools--flutter-feature-modules-23-wps)
   - [Wave `W5` — Runtime Wiring, Full Router/ARB Parity, Beta Seed & Ops Runbooks (6 WPs)](#wave-w5--runtime-wiring-full-routerarb-parity-beta-seed--ops-runbooks-6-wps)
   - [Wave `W6` — Phase 1 MVP Release Gate: Contract Freeze, Integration, Concurrency, Security, Goldens, Patrol & Load (12 WPs)](#wave-w6--phase-1-mvp-release-gate-contract-freeze-integration-concurrency-security-goldens-patrol--load-12-wps)
5. [Phase 2 Work Package Catalog — AI, Trust, MCP Writes & Boosts (Waves `W7`–`W8`, 38 WPs)](#5-phase-2-work-package-catalog--ai-trust-mcp-writes--boosts-waves-w7w8-38-wps)
6. [Phase 3 & Phase 4 Work Package Catalog (Waves `W9`–`W12`, 29 WPs)](#6-phase-3--phase-4-work-package-catalog-waves-w9w12-29-wps)
7. [Critical Path Analysis & Dependency Graph](#7-critical-path-analysis--dependency-graph)
8. [Epic-to-WP Traceability Matrix (`EP-01`..`EP-21`)](#8-epic-to-wp-traceability-matrix-ep-01ep-21)

---

## 1. WBS Governance & Multi-Agent Execution Rules

Sell-Ox is a **greenfield** project: only `sell-ox/docs/` exists prior to `W0`. This Work Breakdown Structure decomposes the entire platform across **Phases 0–4** (`157` Work Packages across Waves `W0`–`W12`) under four non-negotiable engineering invariants:

1. **Zero Intra-Wave Dependencies:** Every dependency of a Work Package in Wave `Wk` resides strictly in Waves `W0`..`W(k-1)`. Every WP inside Wave `Wk` can be dispatched in parallel without waiting on sibling WPs in the same wave.
2. **Strictly Non-Overlapping File Ownership per Wave:** Within any single wave, no two WPs own or edit the same file or overlapping directory path. Shared composition files (`api/src/app.ts`, `workers/src/index.ts`, `app/lib/core/router/app_router.dart`, `app/lib/core/l10n/arb/app_{en,ml}.arb`) are isolated to dedicated wiring WPs in `W5` (`P1-API-11`, `P1-WRK-06`, `P1-APP-20`, `P1-APP-21`).
3. **Contract-First Single Source of Truth:** All enums, DTO schemas, error codes, BullMQ payloads, and Socket.IO events are authored once in `packages/contracts` (`@sellox/contracts`), emitted to `packages/contracts/openapi.json`, and generated to Dart (`app/lib/core/api/generated/`).
4. **Mandatory Verification & Handoff Proof:** No WP may transition to `DONE` in [execution/STATUS.md](./execution/STATUS.md) until its assigned coding subagent runs its exact **Verification Command**, captures verbatim output in `docs/execution/HANDOFFS/<WP-ID>.md`, and passes Architect boundary review (`02 §3`, `12 §9.1`).

> [!IMPORTANT]
> **Pre-`W0` Amendment Gate:** Before dispatching `W0`, the Lead/Architect Agent resolves the consolidated **Proposed Contract Changes** catalogued in [execution/DECISIONS.md](./execution/DECISIONS.md) (drawn across specs `01`–`14`) and ratifies `00_FOUNDATION_DECISIONS.md v1.1` as part of `W0` setup.

---

## 2. WP ID Convention, Area Taxonomy & Effort Scale

### 2.1 Canonical WP ID Format

Every Work Package ID strictly matches **`P<phase>-<AREA>-<NN>`**:

- `<phase>`: `0` (Foundations), `1` (MVP — Thiruvananthapuram), `2` (AI & Trust), `3` (Deals & Scale — Kochi + Admin), `4` (Platform).
- `<AREA>`: Strictly one of the **13 canonical area codes**:
  - `INFRA`: Monorepo root, Docker, CI/CD, Render blueprint, Cloudflare R2 / Upstash config
  - `CNTR`: `@sellox/config`, `@sellox/contracts`, OpenAPI 3.1 export, Dart `freezed` codegen
  - `DB`: `@sellox/db`, Prisma 6 schema, SQL migrations, spatial triggers, raw-SQL queries, seeds
  - `DOM`: `@sellox/domain` pure state machines, guards, transactional services
  - `API`: `api/` Fastify 5 plugins, `/v1/*` routes, `/internal/mcp/*`, Socket.IO `/rt`
  - `WRK`: `workers/` BullMQ processors, singleton Job Schedulers, Socket emitter, FCM transport
  - `INT`: `@sellox/intelligence` (`IntelligenceProvider`, Gemini/Mock, NL/scam/wildlife parsers, evals)
  - `MCP`: `mcp/` Streamable HTTP host, OAuth 2.1, tools/resources/prompts, `@sellox/mcp-stdio`
  - `APP`: `app/` Flutter client (core infrastructure, theme, l10n, widgets, feature modules) + `web/` in P4
  - `ADM`: `admin/` Next.js 15 App Router Admin & Moderation Console (Phase 3)
  - `QA`: `@sellox/test-helpers`, integration/concurrency suites, goldens, Patrol E2E, load suites
  - `SEC`: OWASP API/MCP security suites, prompt-injection red-team, DPDP/KYC/compliance sign-offs
  - `DOCS`: `AGENTS.md`, `README.md`, ops runbooks, store compliance, developer docs
- `<NN>`: Zero-padded 2-digit sequence (`01`..`99`) unique within `(phase, AREA)`.

### 2.2 Effort Sizing Scale

| Size | Estimated Agent Effort | Typical Scope |
|---|---|---|
| **S** | `0.25 – 0.5 day` | Focused config, small utility module, single wiring pass, or targeted test suite |
| **M** | `0.5 – 1.0 day` | One cohesive API module, 1–2 pure state machines, worker pair, or single Flutter feature screen |
| **L** | `1.0 – 2.0 days` | Multi-endpoint API + DB queries, full multi-step Flutter feature (map/sell/chat), or E2E/load suite |
| **XL** | `2.0 – 3.0 days` | Full Prisma DDL + spatial triggers, large seed dataset, or full-stack release gate |

---

## 3. Summary Inventory by Phase, Wave & Area

### 3.1 Count by Phase & Wave

| Phase | Waves | WP Count | Gate | Target Scope |
|---|---|---:|---|---|
| **Phase 0 — Foundations** | `W0` (9), `W1` (10), `W2` (6), `W3` (2) | **27** | **Gate G0** (`P0-QA-02`) | Monorepo, Postgres+PostGIS+pgvector, Auth (OTP/Google), Mode Engine, ≥320 Kerala Seed, Bootable App |
| **Phase 1 — MVP (TVM)** | `W2` (7), `W3` (15), `W4` (23), `W5` (6), `W6` (12) | **63** | **Gate G1** (`W6` Exit) | 6 MVP Modes, Explore/Browse/Search/Compare/Detail, Sell+Media, Realtime Chat, Alerts, 7+1 MCP Read Tools, PAT `/me/ai`, Minimal Moderation |
| **Phase 0 + Phase 1 Total** | `W0`–`W6` | **90** | **MVP Launch** | Complete MVP Launch Backlog |
| **Phase 2 — AI & Trust** | `W7` (20), `W8` (18) | **38** | **Gate G2** (`W8` Exit) | AI Photo Draft, Fair-Price Bands, Semantic/Image/Voice Search, Lasso Polygon, Offers, Masked Calls, Risk Scans, OAuth 2.1 + MCP Writes + HITL Inbox, Boosts |
| **Phase 3 — Deals & Scale** | `W9` (11), `W10` (9) | **20** | **Gate G3** (`W10` Exit) | Visits & Safe-Meet Spots, Reviews, `GOVT_ID`, Seller Funnel, Auto-Answer, Batch Drafts, Per-Client MCP Policy, 5 P3 Modes, Next.js Admin Console, Kochi |
| **Phase 4 — Platform** | `W11` (6), `W12` (3) | **9** | **Gate G4** (`W12` Exit) | Consumer Web App, Public Developer REST API & Docs, Movers/Inspector Partners, Protected Reservations, Multi-City Expansion |
| **Grand Total (Phases 0–4)** | **`W0`–`W12`** | **157** | — | End-to-End Platform Delivery |

### 3.2 Phase 0 + Phase 1 Count by Area

| Area | `P0` | `P1` | `P0 + P1` |
|---|---:|---:|---:|
| `INFRA` | 4 | 1 | **5** |
| `CNTR` | 4 | 2 | **6** |
| `DB` | 4 | 2 | **6** |
| `DOM` | 2 | 3 | **5** |
| `INT` | 1 | 1 | **2** |
| `API` | 3 | 11 | **14** |
| `WRK` | 0 | 6 | **6** |
| `MCP` | 0 | 4 | **4** |
| `APP` | 6 | 21 | **27** |
| `QA` | 2 | 9 | **11** |
| `SEC` | 0 | 2 | **2** |
| `DOCS` | 1 | 1 | **2** |
| `ADM` | 0 | 0 | **0** *(P3)* |
| **Total** | **27** | **63** | **90** |

---

## 4. Phase 0 & Phase 1 (MVP) Complete Granular Backlog (Waves `W0`–`W6`, 90 WPs)

> **File Ownership Rule:** Paths listed under `Exact Files/Folders Owned` grant exclusive write ownership for that wave. No other WP in the same wave may create or modify those files.

---

### Wave `W0` — Monorepo, Infra, Config & Core Contracts (9 WPs)

#### `P0-INFRA-01` — Monorepo Root, pnpm Workspaces, Turborepo & TypeScript Presets
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-INFRA-01` |
| **Title** | Monorepo Root, pnpm Workspaces, Turborepo & TypeScript Presets |
| **Wave** | `W0` |
| **Agent Role** | Platform / DevOps Engineer |
| **Dependencies** | None |
| **Est. Effort** | `S` (0.5d) |
| **Exact Files/Folders Owned** | `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.nvmrc`, `.gitignore`, `tooling/tsconfig/base.json`, `tooling/tsconfig/node.json`, `tooling/tsconfig/nextjs.json` |
| **Spec References** | `00 §1 (D-02, D-19)`, `00 §3`, `02 §3` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm -v && node -v && pnpm exec turbo --version` (plus JSON schema validation of `turbo.json` & `pnpm-workspace.yaml`)<br>**AC:** Node `22 LTS` pinned in `.nvmrc`; workspaces cover `api`, `workers`, `mcp`, `admin`, `packages/*`; `turbo.json` defines `build`, `typecheck`, `lint`, `test`, `test:cov`, `openapi:generate`, `codegen:dart` with `^build` topological ordering; strict TypeScript presets (`strict: true`, `noUncheckedIndexedAccess: true`). |

#### `P0-INFRA-02` — ESLint Package-Boundary Rules & Prettier Configuration
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-INFRA-02` |
| **Title** | ESLint Package-Boundary Rules & Prettier Configuration |
| **Wave** | `W0` |
| **Agent Role** | Platform / Tooling Engineer |
| **Dependencies** | None |
| **Est. Effort** | `S` (0.5d) |
| **Exact Files/Folders Owned** | `eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `tooling/eslint/boundaries.mjs`, `tooling/eslint/package.json` |
| **Spec References** | `02 §3` (Forbidden Import Rules), `12 §3.4` (`test-helpers` production import ban), `12 §9.1` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `node -e "import('./eslint.config.mjs').then(m => console.log(Array.isArray(m.default)))"` & `pnpm exec prettier --check eslint.config.mjs`<br>**AC:** Enforces DAG import matrix from `02 §3` (`@sellox/config` cannot import other `@sellox/*`; `@sellox/contracts` cannot import `@sellox/db`/`@sellox/domain`/Fastify; `@sellox/intelligence` cannot import `@sellox/db`/Redis; `@sellox/domain` cannot import Fastify/BullMQ/MCP SDK/Next; `mcp/` cannot import Fastify/BullMQ; `@sellox/test-helpers` blocked from all non-test `src/` files). |

#### `P0-INFRA-03` — Local & Test Docker Compose Stack (PG16 PostGIS/pgvector, Redis, MinIO)
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-INFRA-03` |
| **Title** | Local & Test Docker Compose Stack (PG16 PostGIS/pgvector, Redis, MinIO) |
| **Wave** | `W0` |
| **Agent Role** | DevOps / Infrastructure Engineer |
| **Dependencies** | None |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `infra/docker/docker-compose.yml`, `infra/docker/docker-compose.test.yml`, `infra/docker/postgres/Dockerfile`, `infra/docker/minio/init-buckets.sh` |
| **Spec References** | `00 §1 (D-05, D-06, D-07)`, `00 §3` (local ports), `02 §7`, `03 §1.1`, `12 §3.1` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `docker compose -f infra/docker/docker-compose.yml config && docker compose -f infra/docker/docker-compose.yml up -d && docker compose -f infra/docker/docker-compose.yml ps`<br>**AC:** Postgres 16 image bundles `postgis`, `vector` (`pgvector`), `pg_trgm`, `unaccent`, `citext`, `pgcrypto` on host port `5433`; Redis 7 runs with `--maxmemory-policy noeviction` on port `6380`; MinIO runs on `9000`/`9001` and auto-creates bucket `sellox-media` (`sellox-media-test` on `5434`/`6381` in test compose). |

#### `P0-INFRA-04` — GitHub Actions CI/CD & Release-Gate Workflow Definitions
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-INFRA-04` |
| **Title** | GitHub Actions CI/CD & Release-Gate Workflow Definitions |
| **Wave** | `W0` |
| **Agent Role** | DevOps / CI Engineer |
| **Dependencies** | None |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `.github/workflows/ci-pr-ts.yml`, `.github/workflows/ci-contracts.yml`, `.github/workflows/ci-flutter.yml`, `.github/workflows/ci-nightly-e2e-eval.yml`, `.github/workflows/release-gate.yml` |
| **Spec References** | `02 §3`, `04 §7.2`, `07 §6`, `12 §4`, `12 §9.2` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `python3 -c "import yaml,glob; [yaml.safe_load(open(f)) for f in glob.glob('.github/workflows/*.yml')]; print('OK')"`<br>**AC:** All 5 workflows validate cleanly; `ci-pr-ts.yml` runs typecheck/lint/tests + `gitleaks`; `ci-contracts.yml` enforces `openapi:generate` + `codegen:dart` + `git diff --exit-code` + `oasdiff breaking`; `ci-flutter.yml` enforces `flutter gen-l10n`, `flutter analyze`, coverage, goldens, and APK size guard; `ci-nightly-e2e-eval.yml` runs Patrol + k6 + Gemini evals. |

#### `P0-DOCS-01` — Repository `AGENTS.md`, `README.md` & Environment Templates
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-DOCS-01` |
| **Title** | Repository `AGENTS.md`, `README.md` & Environment Templates |
| **Wave** | `W0` |
| **Agent Role** | Lead / Technical Writer |
| **Dependencies** | None |
| **Est. Effort** | `S` (0.5d) |
| **Exact Files/Folders Owned** | `AGENTS.md`, `README.md`, `.env.example`, `infra/README.md` |
| **Spec References** | `00 §3`, `00 §13`, `00 §15`, `02 §3`, `12 §9.1`, `12 §10` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `test -f AGENTS.md && test -f README.md && test -f .env.example && grep -q "LOCATION_FUZZ_SECRET" .env.example`<br>**AC:** `AGENTS.md` codifies canonical contract priority (`docs/00_FOUNDATION_DECISIONS.md`), forbidden cross-layer imports, zero-PII/location-fuzz invariants, and `docs/execution/HANDOFFS/` requirements; `.env.example` documents every canonical env var (`00 §13`) plus `LOCATION_FUZZ_SECRET` and dev defaults. |

#### `P0-CNTR-01` — `@sellox/config` Env Validation, Pino Redacting Logger & Canonical Constants
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-CNTR-01` |
| **Title** | `@sellox/config` Env Validation, Pino Redacting Logger & Canonical Constants |
| **Wave** | `W0` |
| **Agent Role** | Backend Contracts Engineer |
| **Dependencies** | None |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `packages/config/package.json`, `packages/config/tsconfig.json`, `packages/config/vitest.config.ts`, `packages/config/src/index.ts`, `packages/config/src/env.ts`, `packages/config/src/logger.ts`, `packages/config/src/constants.ts`, `packages/config/test/env.test.ts` |
| **Spec References** | `00 §1 (D-20..D-26)`, `00 §13`, `00 §14`, `02 §6.5`, `03 §1.3`, `12 §10` (`OTP_BYPASS_TEST_CODE` prod guard) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/config build && pnpm --filter @sellox/config test`<br>**AC:** Zod env parser validates all canonical vars (`DATABASE_URL`, `DIRECT_URL`, `REDIS_URL`, `LOCATION_FUZZ_SECRET` ≥32 bytes, etc.) and throws fatally if `OTP_BYPASS_TEST_CODE` or `MOCK_AI_FAULT` is set when `NODE_ENV=production`; Pino logger redacts `authorization`, `*.otp`, `*.token`, `*.refreshToken`, `*.phone`, `*.secret`; exports all `00 §14` quota/expiry constants and subpath `"./i18n"`. |

#### `P0-CNTR-02` — `@sellox/contracts` Core Enums, Error/Response Envelopes, Category Schema, Queues, Realtime & Analytics
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-CNTR-02` |
| **Title** | `@sellox/contracts` Core Enums, Envelopes, Category Schema, Queues, Realtime & Analytics |
| **Wave** | `W0` |
| **Agent Role** | Backend Contracts Engineer |
| **Dependencies** | None |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `packages/contracts/package.json`, `packages/contracts/tsconfig.json`, `packages/contracts/vitest.config.ts`, `packages/contracts/src/enums.ts`, `packages/contracts/src/errors.ts`, `packages/contracts/src/envelopes.ts`, `packages/contracts/src/categorySchema.ts`, `packages/contracts/src/queues.ts`, `packages/contracts/src/realtime.ts`, `packages/contracts/src/analytics.ts`, `packages/contracts/src/core.ts`, `packages/contracts/test/core.test.ts` |
| **Spec References** | `00 §5`, `00 §8`, `00 §9`, `00 §10`, `01 §10`, `04 §1.4–1.7`, `04 §4–5`, `07 §11 #4` (`visibleWhen`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/contracts build && pnpm --filter @sellox/contracts test`<br>**AC:** Exports 100% of `00 §5` canonical Zod enums (`UserRole`..`BoostPlan`), canonical `ErrorCode` + `ApiSuccessEnvelope` + `ApiErrorEnvelope`, `CategorySchemaDto` (supporting `visibleWhen`), all 11+ BullMQ job payload schemas (`queues.ts`), all Socket.IO `/rt` event schemas (`realtime.ts`), and `01 §10` `ANALYTICS_EVENTS` constants (`analytics.ts`). |

#### `P0-APP-01` — Flutter App Scaffold, Dependencies (`pubspec.yaml`), Flavors & Assets
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-APP-01` |
| **Title** | Flutter App Scaffold, Dependencies (`pubspec.yaml`), Flavors & Assets |
| **Wave** | `W0` |
| **Agent Role** | Flutter Core Engineer |
| **Dependencies** | None |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `app/pubspec.yaml`, `app/analysis_options.yaml`, `app/.fvmrc`, `app/env/dev.json`, `app/env/staging.json`, `app/env/prod.json`, `app/android/**`, `app/ios/**`, `app/assets/fonts/**`, `app/assets/images/**`, `app/assets/seed/modes_bootstrap.json` |
| **Spec References** | `00 §1 (D-09, D-18)`, `00 §12`, `00 §13`, `07 §1`, `07 §10.2` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter pub get && flutter analyze`<br>**AC:** `pubspec.yaml` pins Riverpod 2, `go_router`, `dio`, `freezed`, `json_serializable`, `flutter_map`, `socket_io_client`, `firebase_messaging`, `patrol`, `mocktail`; `analysis_options.yaml` enables `strict-casts`, `strict-inference`, `strict-raw-types`, `riverpod_lint`; Android (`dev`/`staging`/`prod`, `minSdk 24`) & iOS schemes compile cleanly; `modes_bootstrap.json` contains all 6 MVP modes & 36 categories; fonts `PlusJakartaSans` + `NotoSansMalayalam` bundled. |

#### `P0-APP-02` — Flutter Design System Tokens, Localization Setup & Formatters
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-APP-02` |
| **Title** | Flutter Design System Tokens, Localization Setup & Formatters |
| **Wave** | `W0` |
| **Agent Role** | Flutter Design System Engineer |
| **Dependencies** | None |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `app/l10n.yaml`, `app/lib/core/l10n/locale_provider.dart`, `app/lib/core/l10n/arb/app_en.arb`, `app/lib/core/l10n/arb/app_ml.arb`, `app/lib/core/theme/sellox_colors.dart`, `app/lib/core/theme/sellox_typography.dart`, `app/lib/core/theme/sellox_mode_theme_extension.dart`, `app/lib/core/utils/inr_formatter.dart`, `app/lib/core/utils/ist_date_formatter.dart`, `app/lib/core/utils/throttle_debounce.dart`, `app/lib/core/config/app_env.dart` |
| **Spec References** | `00 §1 (D-21, D-23, D-24)`, `00 §4.1`, `01 EP-21`, `06 §2–4`, `06 §8`, `07 §10.1–10.2` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter gen-l10n && flutter analyze lib/core/theme lib/core/utils lib/core/l10n lib/core/config`<br>**AC:** `SellOxColors` implements light (`#F8FAFC`/`#FFFFFF`) & dark (`#0B1120`/`#111827`) WCAG AA ramps; `SellOxModeThemeExtension` encodes all 11 canonical mode palettes + `ctaBg` AA contrast step-downs; `SxTypography` sets `NotoSansMalayalam` fallback & `1.38–1.55` `ml` line-height; `InrFormatter` formats `₹1,20,000` & `₹12.5 L` / `₹1.2 Cr`; `IstDateFormatter` converts UTC -> `Asia/Kolkata`. |

---

### Wave `W1` — Phase 0 Contracts/Codegen, DB DDL & Triggers, Domain Core, API Core & Client Foundations (10 WPs)

#### `P0-CNTR-03` — `@sellox/config` Bilingual (`en`/`ml`) Error & Notification Template Catalogs
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-CNTR-03` |
| **Title** | `@sellox/config` Bilingual (`en`/`ml`) Error & Notification Template Catalogs |
| **Wave** | `W1` |
| **Agent Role** | Backend Contracts & i18n Engineer |
| **Dependencies** | `P0-CNTR-01`, `P0-CNTR-02` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `packages/config/src/i18n/errors.en.ts`, `packages/config/src/i18n/errors.ml.ts`, `packages/config/src/i18n/templates.ts`, `packages/config/src/i18n/index.ts`, `packages/config/test/i18n.test.ts` |
| **Spec References** | `00 §8`, `00 §5 (NotificationType)`, `04 §1.5`, `04 §6` (Push & Notification Template Registry), `01 US-21.01` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/config build && pnpm --filter @sellox/config test`<br>**AC:** Every `ErrorCode` (`00 §8`) and every `NotificationType` (`00 §5`) has non-empty, natural `en` and `ml` localized templates with matching placeholder keys (`{{title}}`, `{{priceFormatted}}`, etc.) verified by automated parity tests. |

#### `P0-CNTR-04` — `@sellox/contracts` Phase 0 DTOs, OpenAPI Export & Dart `freezed` Codegen Pipeline
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-CNTR-04` |
| **Title** | `@sellox/contracts` Phase 0 DTOs, OpenAPI Export & Dart `freezed` Codegen Pipeline |
| **Wave** | `W1` |
| **Agent Role** | Backend Contracts / Codegen Engineer |
| **Dependencies** | `P0-CNTR-01`, `P0-CNTR-02`, `P0-APP-01` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `packages/contracts/src/dto/auth.ts`, `packages/contracts/src/dto/me.ts`, `packages/contracts/src/dto/modes.ts`, `packages/contracts/src/dto/listings.ts`, `packages/contracts/src/dto/media.ts`, `packages/contracts/src/dto/index.ts`, `packages/contracts/src/index.ts`, `packages/contracts/src/openapi.ts`, `packages/contracts/openapi.json`, `tooling/scripts/gen-dart-contracts.ts`, `app/lib/core/api/generated/**` |
| **Spec References** | `00 §7`, `02 §3`, `04 §1.7`, `04 §2.1–2.3`, `04 §2.5–2.6`, `04 §7`, `07 §6`, `12 §4` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/contracts build && pnpm --filter @sellox/contracts openapi:generate && pnpm --filter @sellox/contracts codegen:dart && cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/core/api/generated`<br>**AC:** Deterministic sorted `packages/contracts/openapi.json` emitted; Dart `enums.dart` (`@JsonValue('UPPER_CASE')` + unknown fallback) and `freezed` DTOs compile cleanly with 0 analyzer issues. |

#### `P0-DB-01` — Prisma 6 Schema & Core Extensions/Tables Migrations (`0000`, `0001`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-DB-01` |
| **Title** | Prisma 6 Schema & Core Extensions/Tables Migrations (`0000`, `0001`) |
| **Wave** | `W1` |
| **Agent Role** | Database Engineer |
| **Dependencies** | `P0-INFRA-01`, `P0-INFRA-03`, `P0-CNTR-01`, `P0-CNTR-02` |
| **Est. Effort** | `XL` (2.0d) |
| **Exact Files/Folders Owned** | `packages/db/package.json`, `packages/db/tsconfig.json`, `packages/db/vitest.config.ts`, `packages/db/prisma/schema.prisma`, `packages/db/prisma/migrations/0000_extensions/migration.sql`, `packages/db/prisma/migrations/0001_initial_schema/migration.sql`, `packages/db/src/client.ts`, `packages/db/src/index.ts` |
| **Spec References** | `00 §1 (D-04, D-05)`, `00 §5`, `00 §6`, `03 §1`, `03 §3`, `03 §4.1`, `03 §7.1–7.2`, `03 §10` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma generate && DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma migrate deploy && pnpm --filter @sellox/db build`<br>**AC:** Cleanly installs `postgis`, `vector`, `pg_trgm`, `unaccent`, `citext`, `pgcrypto`; creates all canonical `00 §6` + `03 §10.1` models with snake_case `@map`/`@@map`, `Unsupported(...)` geography/vector columns, `version Int @default(1)`, and singleton `PrismaClient` with IPv4-first DNS + slow-query logger (`> 200ms`, zero param PII). |

#### `P0-DB-02` — Spatial Triggers, Weighted FTS, pHash Bands & Indexes Migration (`0002`) + DB Utils
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-DB-02` |
| **Title** | Spatial Triggers, Weighted FTS, pHash Bands & Indexes Migration (`0002`) + DB Utils |
| **Wave** | `W1` |
| **Agent Role** | Database / PostGIS Engineer |
| **Dependencies** | `P0-INFRA-01`, `P0-INFRA-03`, `P0-CNTR-01`, `P0-CNTR-02` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `packages/db/prisma/migrations/0002_spatial_triggers_and_indexes/migration.sql`, `packages/db/prisma/sql/verify_invariants.sql`, `packages/db/src/utils/fuzz.ts`, `packages/db/src/utils/publicCode.ts`, `packages/db/src/utils/idempotency.ts` |
| **Spec References** | `00 §1 (D-22, D-25, D-26)`, `03 §4.2–4.4`, `03 §5.1–5.2`, `03 §7.3`, `03 §8.1`, `10 §7.4` (`uq_offers_one_accepted_per_listing`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/db exec tsc --noEmit && ls packages/db/prisma/migrations/0002_spatial_triggers_and_indexes/migration.sql`<br>**AC:** Implements `trg_listings_search_tsv` (weighted FTS + unaccent), `trg_listings_spatial` (`ST_MakeValid` + `ST_ForcePolygonCCW` + `boundary_area_cent` + deterministic `250–600 m` `public_location` sync + `public_lat`/`public_lng`), `trg_listing_media_phash_bands` (`phash_band0..3`), partial GiST/GIN/HNSW indexes, `CHECK` constraints, `uq_offers_one_accepted_per_listing`, and TS utilities (`fuzz.ts`, Crockford `SX-XXXXXX` `publicCode.ts`, optimistic CAS `idempotency.ts`). |

#### `P0-DOM-01` — `@sellox/domain` Core Errors, Events, Types, `userMachine` & `authSessionMachine`
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-DOM-01` |
| **Title** | `@sellox/domain` Core Errors, Events, Types, `userMachine` & `authSessionMachine` |
| **Wave** | `W1` |
| **Agent Role** | Domain Engineer |
| **Dependencies** | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P0-CNTR-02` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `packages/domain/package.json`, `packages/domain/tsconfig.json`, `packages/domain/vitest.config.ts`, `packages/domain/src/errors/DomainError.ts`, `packages/domain/src/events/DomainEvent.ts`, `packages/domain/src/machines/types.ts`, `packages/domain/src/machines/userMachine.ts`, `packages/domain/src/machines/authSessionMachine.ts`, `packages/domain/src/__tests__/auth_user_machines.test.ts` |
| **Spec References** | `02 §3`, `10 §1–2`, `10 §21`, `10 §22.1–22.3`, `12 §2` (`>= 90%` branch cov, zero I/O) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/domain build && pnpm --filter @sellox/domain test:cov`<br>**AC:** Zero DB/Redis/HTTP/`Date.now()`/`Math.random()` calls; `DomainError` maps 1:1 to `00 §8` `ERROR_HTTP_STATUS`; `userMachine` enforces `ACTIVE`/`SUSPENDED`/`DELETED` & verification gates; `authSessionMachine` enforces 5-attempt OTP lock, 5-min expiry, refresh rotation & family-wide theft revocation; tests pass in `< 5 ms`/spec with `>= 90%` coverage. |

#### `P0-INT-01` — `@sellox/intelligence` Provider Contract, Errors, Circuit Breaker & `MockIntelligenceProvider`
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-INT-01` |
| **Title** | `@sellox/intelligence` Provider Contract, Errors, Circuit Breaker & `MockIntelligenceProvider` |
| **Wave** | `W1` |
| **Agent Role** | AI / Intelligence Engineer |
| **Dependencies** | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P0-CNTR-02` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `packages/intelligence/package.json`, `packages/intelligence/tsconfig.json`, `packages/intelligence/vitest.config.ts`, `packages/intelligence/src/index.ts`, `packages/intelligence/src/provider.ts`, `packages/intelligence/src/errors.ts`, `packages/intelligence/src/resilience/circuitBreaker.ts`, `packages/intelligence/src/resilience/retry.ts`, `packages/intelligence/src/gemini/vectorMath.ts`, `packages/intelligence/src/mock/MockIntelligenceProvider.ts`, `packages/intelligence/src/mock/fixtures.ts`, `packages/intelligence/test/provider_mock.test.ts` |
| **Spec References** | `00 §1 (D-15)`, `02 §3`, `02 ADR-011`, `11 §1.1–1.3`, `12 §3.1`, `12 §10 #3` (`MOCK_AI_FAULT`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/intelligence build && pnpm --filter @sellox/intelligence test:cov`<br>**AC:** Exports `createIntelligenceProvider(env)` with zero imports from `@sellox/db` or `ioredis`; `MockIntelligenceProvider` produces deterministic 768-dim L2-normalized unit vectors (`Mulberry32`) and honors `MOCK_AI_FAULT=timeout|http_503|malformed_json` for circuit breaker `CLOSED -> OPEN -> HALF_OPEN` tests. |

#### `P0-API-01` — Fastify 5 App Builder, Server Lifecycle, Core Plugins & `openapi.ts`
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-API-01` |
| **Title** | Fastify 5 App Builder, Server Lifecycle, Core Plugins & `openapi.ts` |
| **Wave** | `W1` |
| **Agent Role** | Backend Core API Engineer |
| **Dependencies** | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P0-CNTR-02` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `api/package.json`, `api/tsconfig.json`, `api/vitest.config.ts`, `api/src/app.ts`, `api/src/server.ts`, `api/src/openapi.ts`, `api/src/plugins/auth.ts`, `api/src/plugins/error-handler.ts`, `api/src/plugins/idempotency.ts`, `api/src/plugins/otel.ts`, `api/src/plugins/rate-limit.ts`, `api/src/plugins/redis.ts`, `api/src/plugins/s3.ts`, `api/src/plugins/zod.ts`, `api/src/plugins/queues.ts`, `api/test/core_plugins.test.ts` |
| **Spec References** | `00 §1 (D-03, D-06, D-07)`, `00 §8`, `02 §4.1`, `02 §6.1`, `02 §6.4–6.5`, `04 §1.2–1.6`, `04 §7.1` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api test test/core_plugins.test.ts`<br>**AC:** Registers `helmet`, `cors`, `fastify-type-provider-zod`, `@fastify/swagger`, request ID / `Accept-Language` hook, sliding-window Redis rate limiter (`60` anon / `120` auth + `RateLimit-*` + `Retry-After`), Redis `Idempotency-Key` guard (replay + conflict on body hash mismatch), `authenticate`/`optionalAuth`/`requireRole`/`internalServiceAuth` (`MCP_INTERNAL_SERVICE_TOKEN`), S3 presigner, and canonical error serializer. |

#### `P0-APP-03` — Flutter `core/api` (7-Interceptor `Dio` Pipeline) & `core/storage`
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-APP-03` |
| **Title** | Flutter `core/api` (7-Interceptor `Dio` Pipeline) & `core/storage` |
| **Wave** | `W1` |
| **Agent Role** | Flutter Networking & Storage Engineer |
| **Dependencies** | `P0-APP-01`, `P0-APP-02` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `app/lib/core/api/dio_providers.dart`, `app/lib/core/api/endpoints.dart`, `app/lib/core/api/app_failure.dart`, `app/lib/core/api/interceptors/*`, `app/lib/core/api/models/*`, `app/lib/core/storage/disk_json_cache.dart`, `app/lib/core/storage/prefs_provider.dart`, `app/test/unit/core/dio_refresh_test.dart` |
| **Spec References** | `00 §7`, `00 §8`, `04 §1.3–1.5`, `07 §5`, `07 §9.3`, `08 §0 (#2)` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter analyze lib/core/api lib/core/storage && flutter test test/unit/core/dio_refresh_test.dart`<br>**AC:** Implements all 7 ordered interceptors (`RequestId`, `LocaleAndPlatform`, `AuthBearer`, single-flight `QueuedTokenRefresh`, `IdempotencyKey`, `ApiErrorMapper`, `Retry`), `storageDioProvider` (for R2 PUT without auth headers), sealed `AppFailure` covering all `00 §8` error codes, `DiskJsonCache` with atomic ETag writes, and passing unit test for concurrent 401 single-flight refresh. |

#### `P0-APP-04` — Flutter `core/router` Constants/Deep Links & `core/location` Pure Geo Math
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-APP-04` |
| **Title** | Flutter `core/router` Constants/Deep Links & `core/location` Pure Geo Math |
| **Wave** | `W1` |
| **Agent Role** | Flutter Spatial & Routing Engineer |
| **Dependencies** | `P0-APP-01`, `P0-APP-02` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `app/lib/core/router/route_paths.dart`, `app/lib/core/router/deep_link_normalizer.dart`, `app/lib/core/location/geo_math.dart`, `app/lib/core/location/pin_collision_filter.dart`, `app/test/unit/core/geo_and_deeplink_test.dart` |
| **Spec References** | `00 §12`, `07 §4.2–4.4`, `07 §8.3`, `07 §11 #1`, `08 §0 (#1)`, `12 §10.3` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter analyze lib/core/router lib/core/location && flutter test test/unit/core/geo_and_deeplink_test.dart`<br>**AC:** `DeepLinkNormalizer` handles `sellox://` & `https://sellox.app/` paths, canonicalizes aliases (`/deals/agent-actions` -> `/inbox/agent-actions`, `/me/connect-ai` -> `/me/ai`), and rejects open redirects (`//`, `http://`, `javascript:`); `geo_math.dart` passes spherical area (`cents`/`sqft`), Ramer-Douglas-Peucker simplification, and bow-tie self-intersection checks. |

#### `P0-QA-01` — `@sellox/test-helpers` Testcontainers Harness, DB Reset & Privacy Assertions
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-QA-01` |
| **Title** | `@sellox/test-helpers` Testcontainers Harness, DB Reset & Privacy Assertions |
| **Wave** | `W1` |
| **Agent Role** | QA Automation Engineer |
| **Dependencies** | `P0-INFRA-01`, `P0-INFRA-02`, `P0-INFRA-03`, `P0-CNTR-01`, `P0-CNTR-02` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `packages/test-helpers/package.json`, `packages/test-helpers/tsconfig.json`, `packages/test-helpers/src/index.ts`, `packages/test-helpers/src/containers.ts`, `packages/test-helpers/src/dbReset.ts`, `packages/test-helpers/src/privacyAsserts.ts`, `packages/test-helpers/src/builders.ts` |
| **Spec References** | `12 §3.1–3.4`, `12 §4 #3`, `12 §8.2`, `12 §10 #5` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/test-helpers build && pnpm --filter @sellox/test-helpers exec tsc --noEmit`<br>**AC:** Marked `"private": true`; boots ephemeral `pgvector/pgvector:pg16` + PostGIS & `redis:7-alpine` Testcontainers; exports `truncateMutableTables()` (preserving `modes`, `categories`, `localities`, `safe_meet_spots`), `assertNoLeakedPiiOrLocation()` recursive JSON scanner, and factory builders (`makeUser`, `makeListing`, `makeRealEstatePlot`, `makeOffer`, `makeAgentAction`). |

---

### Wave `W2` — Seeds, Spatial Queries, Phase 0 APIs, Mode Engine, Workers/MCP Hosts & Phase 1 DTOs (13 WPs)

#### `P0-DB-03` — `@sellox/db` Phase 0–1 Core Typed `$queryRaw` Helpers (`Q1`, `Q3`, `Q7`, `Q9`, `localities`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-DB-03` |
| **Title** | `@sellox/db` Phase 0–1 Core Typed `$queryRaw` Helpers (`Q1`, `Q3`, `Q7`, `Q9`, `localities`) |
| **Wave** | `W2` |
| **Agent Role** | Database / SQL Engineer |
| **Dependencies** | `P0-DB-01`, `P0-DB-02`, `P0-CNTR-04` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `packages/db/src/queries/types.ts`, `packages/db/src/queries/mapViewport.ts`, `packages/db/src/queries/browseListings.ts`, `packages/db/src/queries/listingDetail.ts`, `packages/db/src/queries/conversations.ts`, `packages/db/src/queries/localities.ts`, `packages/db/src/queries/index.ts` |
| **Spec References** | `03 §6 (Q1, Q3, Q7, Q9)`, `03 §1.4` (no `SELECT *`, no private `location` in public DTOs), `03 §8.1` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/db build && pnpm --filter @sellox/db exec tsc --noEmit`<br>**AC:** All raw queries use tagged `$queryRaw` exclusively (zero string concatenation), project strictly public columns (`public_location`, never `location` for public reads, suppress `boundary` when `APPROXIMATE`), enforce bidirectional `blocks` exclusion, and validate `attr.*` keys against `/^[a-z0-9_]+$/`. |

#### `P0-DB-04` — `@sellox/db` Deterministic Kerala Seed Catalog (≥320 Listings, 42 Polygons, 21 Localities)
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-DB-04` |
| **Title** | `@sellox/db` Deterministic Kerala Seed Catalog (≥320 Listings, 42 Polygons, 21 Localities) |
| **Wave** | `W2` |
| **Agent Role** | Database / Data Seed Engineer |
| **Dependencies** | `P0-DB-01`, `P0-DB-02` |
| **Est. Effort** | `XL` (2.0d) |
| **Exact Files/Folders Owned** | `packages/db/prisma/seed.ts`, `packages/db/prisma/seed_data/users.ts`, `packages/db/prisma/seed_data/localities.ts`, `packages/db/prisma/seed_data/categories.ts`, `packages/db/prisma/seed_data/listings.ts`, `packages/db/prisma/seed_data/transactions.ts` |
| **Spec References** | `00 §4.1–4.3`, `01 §3`, `01 §13.1`, `03 §9` (all 6 MVP modes, 36 leaf categories, 16 TVM + 5 Kochi localities, 16 demo users, 320 listings, 42 plot polygons, ~960 media w/ 4 dup pHash pairs, 24 chats) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma migrate deploy && DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma db seed && psql "$DIRECT_URL" -c "SELECT count(*) FROM listings;"`<br>**AC:** Idempotent seed creates ≥320 listings spanning all 36 MVP categories (`75% en`, `25% ml`), 42 valid CCW plot polygons in Kazhakkoottam–Sreekaryam, 16 demo users (`Anjali`, `Rahul`, `Lakshmi`, `Faisal`, `Suresh`, `Nisha`, `Admin`, etc.), 16 TVM + 5 Kochi localities, and deterministic 768-dim vectors. |

#### `P0-DOM-02` — `@sellox/domain` Location Privacy, Listing Guards, `listingMachine` & `mediaMachine`
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-DOM-02` |
| **Title** | `@sellox/domain` Location Privacy, Listing Guards, `listingMachine` & `mediaMachine` |
| **Wave** | `W2` |
| **Agent Role** | Domain Engineer |
| **Dependencies** | `P0-DOM-01` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `packages/domain/src/guards/locationPrivacy.ts`, `packages/domain/src/guards/listingGuards.ts`, `packages/domain/src/machines/listingMachine.ts`, `packages/domain/src/machines/mediaMachine.ts`, `packages/domain/src/__tests__/listing_media_machines.test.ts` |
| **Spec References** | `00 §1 (D-21, D-26)`, `00 §4.3`, `00 §14`, `01 §18 (PCC-03)`, `03 §8.1`, `10 §3–4`, `10 §19` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/domain test:cov`<br>**AC:** Enforces `GIVEAWAY => priceInr === 0`, `RENT => real_estate` (P1), `real_estate => condition === null`, `20`/`200` active cap, `3/24h` new-account cap, `30d`/`60d` expiry (`7d` renew window), deterministic HMAC polar fuzz `[250, 600) m` + `fuzzEpoch` rotation on `> 100 m` move, and `mediaMachine` (`<= 15` photos, GC rules) at `>= 90%` branch coverage. |

#### `P0-API-02` — API Health (`/health`, `/readyz`), Meta & Config/Locality Routes
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-API-02` |
| **Title** | API Health (`/health`, `/readyz`), Meta & Config/Locality Routes |
| **Wave** | `W2` |
| **Agent Role** | Backend API Engineer |
| **Dependencies** | `P0-API-01`, `P0-DB-01`, `P0-CNTR-04` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `api/src/modules/health/routes.ts`, `api/src/modules/config/routes.ts`, `api/src/modules/config/service.ts` |
| **Spec References** | `00 §7` (Health & Config), `00 §13` (`MAP_TILE_URL`, `MAP_TILE_ATTRIBUTION`), `04 §2.1`, `04 §2.3`, `04 §8` (`/readyz`, `/healthz`), `11 §10.4` (`/v1/meta/legal`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Implements `GET /health`, `/healthz`, `/readyz` (PG + Redis + S3 probe), `GET /v1/meta/version` (tile URLs, force-update versions, feature flags), `GET /v1/meta/legal` (bilingual Privacy/Terms/Grievance Officer), `GET /v1/modes`, `GET /v1/categories`, `GET /v1/categories/:key/schema` (ETag + `Cache-Control: public, max-age=300`), and `GET /v1/localities/search?q=` (`pg_trgm` + `unaccent` + Manglish aliases). |

#### `P0-API-03` — API Auth (OTP, Google, Refresh Reuse, Logout) & Me Profile/Devices Routes
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-API-03` |
| **Title** | API Auth (OTP, Google, Refresh Reuse, Logout) & Me Profile/Devices Routes |
| **Wave** | `W2` |
| **Agent Role** | Backend Auth & Security Engineer |
| **Dependencies** | `P0-API-01`, `P0-DB-01`, `P0-DOM-01`, `P0-CNTR-03`, `P0-CNTR-04` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `api/src/modules/auth/routes.ts`, `api/src/modules/auth/service.ts`, `api/src/modules/auth/otpProvider.ts`, `api/src/modules/auth/googleVerifier.ts`, `api/src/modules/me/profile.ts`, `api/src/modules/me/devices.ts` |
| **Spec References** | `00 §1 (D-01, D-20)`, `00 §7`, `00 §14` (OTP 6d/5m/5att/3req per 15m), `01 US-01.03..01.06`, `04 §2.2`, `10 §2` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Implements `POST /v1/auth/otp/request`, `POST /v1/auth/otp/verify` (atomic attempts + `OTP_BYPASS_TEST_CODE` test-only gate), `POST /v1/auth/google`, `POST /v1/auth/refresh` (`FOR UPDATE` rotation + full `familyId` theft revocation), `POST /v1/auth/logout`, `GET/PATCH /v1/me`, and `POST/DELETE /v1/me/devices/:id`. |

#### `P0-APP-05` — Flutter Auth State, Mode Config Engine & Global Shell Chrome
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-APP-05` |
| **Title** | Flutter Auth State, Mode Config Engine & Global Shell Chrome |
| **Wave** | `W2` |
| **Agent Role** | Flutter State & Shell Engineer |
| **Dependencies** | `P0-APP-03`, `P0-APP-04`, `P0-CNTR-04` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `app/lib/core/auth/token_vault.dart`, `app/lib/core/auth/auth_state.dart`, `app/lib/core/auth/auth_state_provider.dart`, `app/lib/core/config/bootstrap_provider.dart`, `app/lib/core/mode/mode_key.dart`, `app/lib/core/mode/active_mode_provider.dart`, `app/lib/core/mode/mode_config_provider.dart`, `app/lib/core/mode/category_schema_provider.dart`, `app/lib/core/theme/mode_theme_provider.dart`, `app/lib/core/widgets/mode_top_bar.dart`, `app/lib/core/widgets/mode_selector_sheet.dart`, `app/lib/core/widgets/sx_bottom_nav.dart`, `app/lib/core/widgets/sx_offline_banner.dart` |
| **Spec References** | `01 US-02.01..02.03`, `06 §6.1`, `07 §3.1–3.2`, `07 §5`, `08 §4` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/core/auth lib/core/mode lib/core/theme lib/core/widgets`<br>**AC:** `ModeConfigNotifier` loads `DiskJsonCache` / `modes_bootstrap.json` immediately (`<= 2 ms`) and revalidates via ETag; `ModeThemeProvider` cross-fades themes within `260 ms`; `ModeTopBar`, `ModeSelectorSheet`, and 5-tab `SxBottomNav` (`explore`, `browse`, `+sell`, `deals`, `me`) enforce `>= 48dp` targets and `en`/`ml` parity. |

#### `P1-CNTR-01` — `@sellox/contracts` Phase 1 DTOs (`search`, `deals`, `alerts`, `trust`, `mcp`, `admin`) & OpenAPI/Dart Sync
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-CNTR-01` |
| **Title** | `@sellox/contracts` Phase 1 DTOs (`search`, `deals`, `alerts`, `trust`, `mcp`, `admin`) & OpenAPI/Dart Sync |
| **Wave** | `W2` |
| **Agent Role** | Backend Contracts Engineer |
| **Dependencies** | `P0-CNTR-04` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `packages/contracts/src/dto/search.ts`, `packages/contracts/src/dto/deals.ts`, `packages/contracts/src/dto/alerts.ts`, `packages/contracts/src/dto/trust.ts`, `packages/contracts/src/dto/mcp.ts`, `packages/contracts/src/dto/admin.ts`, `packages/contracts/src/dto/index.ts`, `packages/contracts/src/openapi.ts`, `packages/contracts/openapi.json`, `app/lib/core/api/generated/**` |
| **Spec References** | `04 §2.4`, `04 §2.7–2.12`, `04 §2.14`, `05 §5`, `07 §6` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/contracts build && pnpm --filter @sellox/contracts openapi:generate && pnpm --filter @sellox/contracts codegen:dart && cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/core/api/generated`<br>**AC:** Adds strictly-typed Zod DTOs for map clusters/viewport, search & NL parse chips, conversations/messages, watchlist & saved searches, notifications, public seller profiles, reports/blocks/grievances, email verification, PATs & MCP activity, P1 moderation queue, and regenerates synced `openapi.json` + Dart `freezed` models. |

#### `P1-DB-01` — `@sellox/db` Phase 1 Search, Saved-Search Matcher & Moderation Raw-SQL Queries
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-DB-01` |
| **Title** | `@sellox/db` Phase 1 Search, Saved-Search Matcher & Moderation Raw-SQL Queries |
| **Wave** | `W2` |
| **Agent Role** | Database / SQL Engineer |
| **Dependencies** | `P0-DB-01`, `P0-DB-02` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `packages/db/src/queries/searchP1.ts`, `packages/db/src/queries/alertsMatch.ts`, `packages/db/src/queries/moderationQueue.ts`, `packages/db/src/queries/marketStats.ts` |
| **Spec References** | `03 §6 (Q4 FTS+trigram branch, Q8, Q10a, Q10b)`, `01 US-05.01`, `01 US-10.02`, `01 US-17.01`, `01 US-18.02` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/db build && pnpm --filter @sellox/db exec tsc --noEmit`<br>**AC:** Implements P1 spatial + FTS + `pg_trgm` (`unaccent`) + dynamic `attr.*` search query (`searchP1.ts`), `SavedSearch` matcher excluding seller & blocked users (`alertsMatch.ts`), `market_stats` P25/median/P75/avgDOM aggregator (`marketStats.ts`), and `Q10a` ranked moderation queue (`moderationQueue.ts`). |

#### `P1-DOM-01` — `@sellox/domain` Phase 1 Pure State Machines (`conversation`, `alert`, `verification`, `moderation`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-DOM-01` |
| **Title** | `@sellox/domain` Phase 1 Pure State Machines (`conversation`, `alert`, `verification`, `moderation`) |
| **Wave** | `W2` |
| **Agent Role** | Domain Engineer |
| **Dependencies** | `P0-DOM-01` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `packages/domain/src/machines/conversationMachine.ts`, `packages/domain/src/machines/alertMachine.ts`, `packages/domain/src/machines/verificationMachine.ts`, `packages/domain/src/machines/moderationMachine.ts`, `packages/domain/src/__tests__/phase1_machines.test.ts` |
| **Spec References** | `00 §14` (60 msg/min, 20 chats/day for `<7d` accounts), `10 §9–12`, `10 §15–16`, `12 §2` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/domain test:cov`<br>**AC:** Pure zero-I/O state transitions and guards covering `ConversationStatus`/`DealStage`/blocks, `SavedSearch` quota + `Watch` price-drop delta + `INSTANT`/`DAILY` scheduling, `PHONE`/`EMAIL` verification progression, and `Report`/`ModerationAction` transitions (`>= 90%` branch coverage). |

#### `P1-INT-01` — `@sellox/intelligence` Phase 1 Rule/Gazetteer NL Pre-Parser & Manglish/Scam Lexicons
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-INT-01` |
| **Title** | `@sellox/intelligence` Phase 1 Rule/Gazetteer NL Pre-Parser & Manglish/Scam Lexicons |
| **Wave** | `W2` |
| **Agent Role** | AI / NLP Engineer |
| **Dependencies** | `P0-INT-01` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `packages/intelligence/src/parsers/nlPreParser.ts`, `packages/intelligence/src/parsers/manglishLexicon.ts`, `packages/intelligence/src/parsers/scamPatterns.ts`, `packages/intelligence/test/parsers.test.ts` |
| **Spec References** | `01 US-05.01–05.02`, `01 §11.2` (`>= 70%` P1 rule-path F1), `01 §12.1`, `11 §1.2`, `11 §3.1`, `11 §7` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/intelligence test:cov`<br>**AC:** Parses Indian currency (`55k`, `6L`, `1.2Cr`), area units (`5 cent`, `1200 sqft`), vehicle years (`2020+`), `rent`/`vadakaku` -> `RENT`, Manglish keywords (`veedu`, `vandi`, `bhoomi`, `fridge`), and fuzzy locality tokens (`kazhakootam`) deterministically `< 5 ms`; exports `scamPatterns` prohibited keyword list for Phase 1 `listing.risk_scan`. |

#### `P1-WRK-01` — BullMQ Workers Bootstrap (`workers/`), Redis Client, Socket Emitter & S3 Adapter
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-WRK-01` |
| **Title** | BullMQ Workers Bootstrap (`workers/`), Redis Client, Socket Emitter & S3 Adapter |
| **Wave** | `W2` |
| **Agent Role** | Backend Workers Engineer |
| **Dependencies** | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P0-CNTR-02`, `P0-DB-01` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `workers/package.json`, `workers/tsconfig.json`, `workers/vitest.config.ts`, `workers/src/index.ts`, `workers/src/lib/redis.ts`, `workers/src/lib/socket-emitter.ts`, `workers/src/lib/s3.ts`, `workers/src/lib/otel.ts`, `workers/test/bootstrap.test.ts` |
| **Spec References** | `00 §10`, `02 §4.2`, `02 §6.5`, `04 §5.1` (`maxRetriesPerRequest: null`, `25s` SIGTERM drain, `7d` DLQ) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers test test/bootstrap.test.ts`<br>**AC:** Configures Upstash-compatible `ioredis` (`maxRetriesPerRequest: null`, `enableReadyCheck: false`), `@socket.io/redis-emitter` wrapping `/rt` emits, S3/R2 download & variant upload client, OTel `traceparent` extractor, and graceful `SIGTERM` drain handler. |

#### `P1-MCP-01` — `mcp/` Streamable HTTP Host, Redis Session Store, PAT Auth & Atomic Quota Limiter
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-MCP-01` |
| **Title** | `mcp/` Streamable HTTP Host, Redis Session Store, PAT Auth & Atomic Quota Limiter |
| **Wave** | `W2` |
| **Agent Role** | MCP Platform Engineer |
| **Dependencies** | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P0-CNTR-02`, `P0-DB-01` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `mcp/package.json`, `mcp/tsconfig.json`, `mcp/vitest.config.ts`, `mcp/src/index.ts`, `mcp/src/server.ts`, `mcp/src/transport/streamableHttp.ts`, `mcp/src/transport/sessionStore.ts`, `mcp/src/auth/patAuth.ts`, `mcp/src/ratelimit/quotaLua.ts`, `mcp/test/auth_quota.test.ts` |
| **Spec References** | `00 §11`, `00 §14` (`30/hr/IP` anon, `600/day` PAT free, `10000/day` pro), `02 §4.3`, `05 §2.1`, `05 §2.4`, `05 §3.1–3.3` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/mcp build && pnpm --filter @sellox/mcp test test/auth_quota.test.ts`<br>**AC:** Serves `POST/GET/DELETE /mcp`, `/health`, `/healthz`, `/readyz`; enforces `Origin` DNS-rebinding allowlist & `Mcp-Session-Id` principal binding (`403` on cross-user hijack); authenticates `sx_pat_*` via Redis `auth:pat:{sha256}` + DB fallback; enforces atomic Lua quotas + `RateLimit-*` headers. |

#### `P1-INFRA-01` — Render Staging/Prod Blueprint, Cloudflare R2 CORS/Lifecycle & Migration Scripts
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-INFRA-01` |
| **Title** | Render Staging/Prod Blueprint, Cloudflare R2 CORS/Lifecycle & Migration Scripts |
| **Wave** | `W2` |
| **Agent Role** | DevOps / SRE Engineer |
| **Dependencies** | `P0-INFRA-01`, `P0-INFRA-03`, `P0-INFRA-04` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `infra/render.yaml`, `infra/r2/cors.json`, `infra/r2/lifecycle.json`, `infra/scripts/deploy-migrate.sh`, `infra/scripts/verify-env.mjs` |
| **Spec References** | `00 §1 (D-28)`, `00 §3`, `00 §13`, `02 §7`, `04 §3` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `python3 -c "import yaml,json; yaml.safe_load(open('infra/render.yaml')); json.load(open('infra/r2/cors.json')); json.load(open('infra/r2/lifecycle.json')); print('OK')"` & `bash -n infra/scripts/deploy-migrate.sh`<br>**AC:** `render.yaml` provisions Singapore `sellox-api`, `sellox-mcp`, and `sellox-workers` services; R2 lifecycle rule expires `raw/*` prefixes after 24 hours; R2 CORS restricts PUT methods cleanly; `deploy-migrate.sh` runs `prisma migrate deploy` strictly via `DIRECT_URL`. |

---

### Wave `W3` — Phase 0 Gate Sign-Off, Domain Services, Media/Map/Realtime APIs, Media Workers & Shared UI (17 WPs)

#### `P0-APP-06` — Flutter Splash, Onboarding & Auth Screens + Phase 0 Router Assembly
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-APP-06` |
| **Title** | Flutter Splash, Onboarding & Auth Screens + Phase 0 Router Assembly |
| **Wave** | `W3` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-05`, `P0-API-03` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `app/lib/features/onboarding/**`, `app/lib/features/auth/**`, `app/lib/core/router/app_router.dart`, `app/lib/app.dart`, `app/lib/main.dart` |
| **Spec References** | `00 §12`, `01 US-01.01..01.05`, `07 §4`, `08 §1–3` (`/splash`, `/onboarding`, `/login`, `/login/otp`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze && flutter test test/unit/core/`<br>**AC:** Implements `/splash` (cold-start bootstrap + deep-link hold + force-update/suspended gates), `/onboarding` (`en`/`ml` live toggle, location rationale w/ Technopark fallback, mode picker), `/login` & `/login/otp` (Phone OTP + Google Sign-In + `?from=` sanitized resume), and `StatefulShellRoute` 5-tab skeleton. |

#### `P0-QA-02` — Phase 0 Exit Gate (`G0`) Verification Suite (`SP-01`..`SP-06`, `RC-03`, Contract & Mode Switch)
| Attribute | Specification |
|---|---|
| **WP ID** | `P0-QA-02` |
| **Title** | Phase 0 Exit Gate (`G0`) Verification Suite (`SP-01`..`SP-06`, `RC-03`, Contract & Mode Switch) |
| **Wave** | `W3` |
| **Agent Role** | QA Automation Engineer |
| **Dependencies** | `P0-DB-03`, `P0-DB-04`, `P0-API-02`, `P0-API-03`, `P0-APP-05`, `P0-QA-01` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `packages/db/test/spatial_triggers.test.ts`, `api/test/phase0_auth_config.test.ts`, `app/test/contracts/openapi_contract_test.dart`, `app/test/widget/mode_switch_test.dart` |
| **Spec References** | `01 §13.1` (Phase 0 Gate), `12 §4 #4`, `12 §5.1 (SP-01..SP-06)`, `12 §5.2 (RC-03)` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/db test && pnpm --filter @sellox/api test test/phase0_auth_config.test.ts && cd app && flutter test test/contracts/openapi_contract_test.dart test/widget/mode_switch_test.dart`<br>**AC:** Verifies fresh migration + ≥320-listing seed; `SP-01`..`SP-06` spatial triggers & 250–600 m fuzzing; OTP lockouts, Google token gate & `RC-03` refresh-token family revocation; OpenAPI↔Dart enum parity (`+FUTURE_P4_VALUE` fallback); and 6-mode Flutter theme switching (`en`/`ml`). |

#### `P1-DOM-02` — `@sellox/domain` Transactional Listing Lifecycle Service
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-DOM-02` |
| **Title** | `@sellox/domain` Transactional Listing Lifecycle Service |
| **Wave** | `W3` |
| **Agent Role** | Backend Domain Engineer |
| **Dependencies** | `P0-DB-02`, `P0-DB-03`, `P0-DOM-02`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `packages/domain/src/services/listingService.ts`, `packages/domain/src/__tests__/listing_service.test.ts` |
| **Spec References** | `01 US-07.01..07.03`, `01 §3` (TVM boundary), `03 §7.3`, `10 §3`, `10 §20.1–20.3 (RC-05)`, `10 §22.4` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/domain test test/listing_service.test.ts`<br>**AC:** Wraps `listingMachine` inside Prisma `$transaction` with `version` CAS + `FOR UPDATE`; validates JSONB `attributes` against `Category.schema`; computes `area_sqft_normalized`; enforces Thiruvananthapuram `ST_Contains` district check on `publish`; enforces active caps (`20`/`200`) and new-account cap (`3/24h`); prevents deleting last `READY` photo on `ACTIVE` listing; implements duplicate draft creation. |

#### `P1-DOM-03` — `@sellox/domain` Search, Conversation, Alert & Moderation Services
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-DOM-03` |
| **Title** | `@sellox/domain` Search, Conversation, Alert & Moderation Services |
| **Wave** | `W3` |
| **Agent Role** | Backend Domain Engineer |
| **Dependencies** | `P1-DB-01`, `P1-DOM-01`, `P1-INT-01`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `packages/domain/src/services/searchService.ts`, `packages/domain/src/services/conversationService.ts`, `packages/domain/src/services/alertService.ts`, `packages/domain/src/services/moderationService.ts`, `packages/domain/src/__tests__/phase1_services.test.ts` |
| **Spec References** | `01 US-05.01–05.02`, `US-09.01`, `US-10.01–10.02`, `US-18.01–18.02`, `10 §9–11`, `10 §15–16` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/domain test test/phase1_services.test.ts`<br>**AC:** Orchestrates P1 search + rule NL query composition; conversation creation (`20/day` `<7d` cap, block checks) & message commits (`60/min`); watchlist/saved-search mutations; and atomic `MODERATOR`/`ADMIN` `ModerationAction` audit writes + report status transitions. |

#### `P1-API-01` — API Media Routes (Presigned Upload, Complete, Delete, Reorder)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-API-01` |
| **Title** | API Media Routes (Presigned Upload, Complete, Delete, Reorder) |
| **Wave** | `W3` |
| **Agent Role** | Backend API Engineer |
| **Dependencies** | `P0-API-01`, `P0-DB-02`, `P0-DOM-02`, `P1-CNTR-01` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `api/src/modules/media/routes.ts`, `api/src/modules/media/service.ts` |
| **Spec References** | `00 §7` (Media), `00 §14` (`1–15` photos, `<= 15 MB`), `01 US-08.01–08.02`, `04 §2.6`, `04 §3` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Implements `POST /v1/media/upload-url` (`Idempotency-Key`, rejects `>15 MB` `413`, non-image MIME `415`, `>15` listing images `400`, SVG `415`, issues 10m R2 PUT URL for `raw/{userId}/{mediaId}.{ext}`), `POST /v1/media/:id/complete` (`HeadObject` check + enqueue `media.process`), `DELETE /v1/media/:id` (locks parent `Listing` `FOR UPDATE`), and `PATCH /v1/listings/:id/media/order`. |

#### `P1-API-02` — API Map Viewport Clustering & OSRM/Valhalla Travel ETA Routes
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-API-02` |
| **Title** | API Map Viewport Clustering & OSRM/Valhalla Travel ETA Routes |
| **Wave** | `W3` |
| **Agent Role** | Backend Spatial API Engineer |
| **Dependencies** | `P0-API-01`, `P0-DB-03`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `api/src/modules/map/routes.ts`, `api/src/modules/map/service.ts`, `api/src/modules/map/routingClient.ts` |
| **Spec References** | `00 §7` (`GET /v1/map/listings`), `01 US-03.01..03.04`, `01 §9.2`, `02 §5.1`, `02 §6.3`, `04 §2.4` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Serves `GET /v1/map/listings` using `Q1` (`ST_ClusterDBSCAN` at low zoom, individual fuzzed pins + simplified `ST_AsGeoJSON(boundary)` only for `real_estate` `EXACT` at `zoom >= 14`), Redis tile caching (`45s` TTL + single-flight lock), and optional `ROUTING_BASE_URL` ETA batching with graceful fallback to geodesic metres on timeout/unreachable. |

#### `P1-API-03` — API Socket.IO `/rt` Realtime Gateway, Auth Handshake & Broadcaster
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-API-03` |
| **Title** | API Socket.IO `/rt` Realtime Gateway, Auth Handshake & Broadcaster |
| **Wave** | `W3` |
| **Agent Role** | Backend Realtime Engineer |
| **Dependencies** | `P0-API-01`, `P0-DB-01`, `P1-CNTR-01` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `api/src/realtime/socket-server.ts`, `api/src/realtime/auth-handshake.ts`, `api/src/realtime/room-handlers.ts`, `api/src/realtime/broadcaster.ts` |
| **Spec References** | `00 §1 (D-08)`, `00 §9`, `02 §4.1`, `04 §4`, `04 §8` (`read:ack`, `presence:ping`, `auth:refresh`, `message:ack`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Attaches Socket.IO `/rt` with `@socket.io/redis-adapter`; verifies JWT handshake & auto-joins `user:{userId}`; authorizes participant membership on `conversation:join`/`leave`; relays `typing`, `read:ack`, `presence:ping`, `auth:refresh` (mid-session JWT renewal); exposes typed `Broadcaster` for all `00 §9` server events. |

#### `P1-WRK-02` — Workers Media Pipeline (`mediaProcess` + `mediaGc`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-WRK-02` |
| **Title** | Workers Media Pipeline (`mediaProcess` + `mediaGc`) |
| **Wave** | `W3` |
| **Agent Role** | Backend Media Pipeline Engineer |
| **Dependencies** | `P1-WRK-01`, `P0-DB-01`, `P0-DOM-02` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `workers/src/processors/mediaProcess.ts`, `workers/src/processors/mediaGc.ts`, `workers/src/lib/phash.ts`, `workers/src/schedulers/mediaGcScheduler.ts`, `workers/test/media_unit.test.ts` |
| **Spec References** | `00 §1 (D-07)`, `00 §10` (`media.process`), `01 US-08.02`, `04 §3`, `04 §5.2` (`media.gc`), `04 §8` (`full_1440.webp`), `11 §9.2` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers test test/media_unit.test.ts`<br>**AC:** Verifies magic bytes (`JPEG`/`PNG`/`WebP`, marks disguised/SVG `REJECTED`); extracts `capturedAt` + strips all GPS/device EXIF tags; renders `thumb_320.webp`, `card_720.webp`, `full_1440.webp` + BlurHash via `sharp`; computes 64-bit DCT `pHash`; writes `READY` + triggers `listing.risk_scan` if listing `ACTIVE`; `media.gc` sweeps `UPLOADING > 24h` orphans every 6h. |

#### `P1-MCP-02` — `mcp/` Zero-Leak PII/Location Redactor, Prompt-Injection Sanitizer & Async Audit Writer
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-MCP-02` |
| **Title** | `mcp/` Zero-Leak PII/Location Redactor, Prompt-Injection Sanitizer & Async Audit Writer |
| **Wave** | `W3` |
| **Agent Role** | MCP Security Engineer |
| **Dependencies** | `P1-MCP-01`, `P1-CNTR-01` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `mcp/src/redact/sanitizer.ts`, `mcp/src/redact/dtoRedactor.ts`, `mcp/src/audit/audit-writer.ts`, `mcp/test/sanitizer.test.ts` |
| **Spec References** | `01 US-14.01`, `05 §4.1–4.3`, `05 §8`, `05 §10.5` (bidi, Markdown image exfil, external URL redaction, CSV `=`), `11 §9.1` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/mcp test test/sanitizer.test.ts`<br>**AC:** Strips seller `phoneE164`, `email`, private `location`, `boundary` (when `APPROXIMATE`), and `RiskSignal.details`; strips Unicode bidi overrides (`\u202E`), rewrites Markdown `![...]` -> `[image omitted]` and external URLs -> `[external-url-redacted]`; isolates user text inside `untrustedListingContent` + `_safetyNotice`; buffers `McpAuditLog` inserts (500 ms / 50 rows) with `SIGTERM` flush. |

#### `P1-MCP-03` — `@sellox/mcp-stdio` Local CLI Bridge (`npx @sellox/mcp-stdio`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-MCP-03` |
| **Title** | `@sellox/mcp-stdio` Local CLI Bridge (`npx @sellox/mcp-stdio`) |
| **Wave** | `W3` |
| **Agent Role** | MCP Tooling Engineer |
| **Dependencies** | `P0-INFRA-01`, `P0-INFRA-02`, `P0-CNTR-01`, `P1-CNTR-01` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `packages/mcp-stdio/package.json`, `packages/mcp-stdio/tsconfig.json`, `packages/mcp-stdio/vitest.config.ts`, `packages/mcp-stdio/src/cli.ts`, `packages/mcp-stdio/src/bridge.ts`, `packages/mcp-stdio/test/bridge.test.ts` |
| **Spec References** | `00 §3`, `02 §3`, `05 §2.3` (`SELLOX_MCP_URL`, `SELLOX_PAT`, `SELLOX_LANG`, `SELLOX_TIMEOUT_MS`), `12 §2` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/mcp-stdio build && pnpm --filter @sellox/mcp-stdio test`<br>**AC:** Bridges `stdin`/`stdout` JSON-RPC 2.0 to remote Streamable HTTP `/mcp` with optional `Authorization: Bearer $SELLOX_PAT` and `Accept-Language`; guarantees **100% `stdout` JSON-RPC purity** (all diagnostics go strictly to `stderr`); translates upstream `401`/`429`/`503` cleanly without crashing. |

#### `P1-APP-01` — Flutter Shared Cards, BlurHash Image, Pins, Safety Banner & Fair-Price Badge
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-01` |
| **Title** | Flutter Shared Cards, BlurHash Image, Pins, Safety Banner & Fair-Price Badge |
| **Wave** | `W3` |
| **Agent Role** | Flutter UI Component Engineer |
| **Dependencies** | `P0-APP-02`, `P0-APP-05`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `app/lib/core/widgets/sx_listing_card.dart`, `app/lib/core/widgets/sx_blurhash_image.dart`, `app/lib/core/widgets/sx_price_pin.dart`, `app/lib/core/widgets/sx_safety_nudge_banner.dart`, `app/lib/core/widgets/sx_fair_price_badge.dart`, `app/test/widget/core_widgets_test.dart` |
| **Spec References** | `01 US-03.02`, `01 US-21.02`, `06 §5–6`, `06 §8.1`, `07 §10.3` (`RepaintBoundary`, `memCacheWidth`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter analyze lib/core/widgets && flutter test test/widget/core_widgets_test.dart`<br>**AC:** `SxListingCard` renders grid/list/carousel variants with schema-driven 3 data slots, `InrFormatter`, `IstDateFormatter`, optimistic watch heart, and `BlurHash` placeholder (`320` in `lowDataMode`); `SxPricePin` wraps `Semantics` label + mode icon + compact INR; `SxFairPriceBadge` pairs color + icon + text; zero overflow at `2.0x` scale. |

#### `P1-APP-02` — Flutter Schema-Driven Dynamic Form & Facet Filter Sheet Widgets
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-02` |
| **Title** | Flutter Schema-Driven Dynamic Form & Facet Filter Sheet Widgets |
| **Wave** | `W3` |
| **Agent Role** | Flutter Dynamic Schema UI Engineer |
| **Dependencies** | `P0-APP-02`, `P0-APP-05`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `app/lib/core/widgets/sx_schema_form_field.dart`, `app/lib/core/widgets/sx_facet_filter_sheet.dart`, `app/lib/core/mode/visible_when_evaluator.dart`, `app/test/widget/schema_widgets_test.dart` |
| **Spec References** | `01 US-02.01`, `01 US-04.02`, `01 US-07.01`, `06 §6.4`, `07 §7`, `07 §11 #4` (`visibleWhen`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter analyze lib/core/widgets lib/core/mode && flutter test test/widget/schema_widgets_test.dart`<br>**AC:** Renders `string`, `int`, `number`, `bool`, `enum` (chips/dropdown), and `date` inputs strictly from `CategorySchemaDto` localized in `en`/`ml`; evaluates `visibleWhen` (`eq`, `neq`, `in`, `not_in`); generates `attr.*` range sliders & multi-select filter chips with `>= 48dp` targets. |

#### `P1-APP-03` — Flutter Foreground Location Service & Bounded Map Tile Disk Cache
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-03` |
| **Title** | Flutter Foreground Location Service & Bounded Map Tile Disk Cache |
| **Wave** | `W3` |
| **Agent Role** | Flutter Geo & Map Infrastructure Engineer |
| **Dependencies** | `P0-APP-03`, `P0-APP-04` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `app/lib/core/location/location_service.dart`, `app/lib/core/location/cached_tile_provider.dart`, `app/test/unit/core/location_service_test.dart` |
| **Spec References** | `01 §3` (Technopark default `8.5581, 76.8816`), `01 §9.4` (`whileInUse` only, zero background GPS), `07 §8` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter analyze lib/core/location && flutter test test/unit/core/location_service_test.dart`<br>**AC:** Acquires single `whileInUse` GPS fix on demand and degrades cleanly to manual locality or Technopark default (`8.5581, 76.8816`) when denied; `CachedTileProvider` bounds disk tile cache cleanly for offline `/explore` resilience (`J-22`). |

#### `P1-APP-04` — Flutter Realtime Socket `/rt`, Presigned Upload Manager & FCM Push Router
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-04` |
| **Title** | Flutter Realtime Socket `/rt`, Presigned Upload Manager & FCM Push Router |
| **Wave** | `W3` |
| **Agent Role** | Flutter Realtime & Media Engineer |
| **Dependencies** | `P0-APP-03`, `P0-APP-05`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `app/lib/core/realtime/socket_service.dart`, `app/lib/core/realtime/realtime_controller.dart`, `app/lib/core/realtime/push_router.dart`, `app/lib/core/api/upload/presigned_upload_manager.dart`, `app/test/unit/core/realtime_and_upload_test.dart` |
| **Spec References** | `00 §9`, `01 US-01.06`, `01 US-08.01`, `01 US-11.01`, `07 §5.3`, `07 §9.1–9.2` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter analyze lib/core/realtime lib/core/api/upload && flutter test test/unit/core/realtime_and_upload_test.dart`<br>**AC:** Socket `/rt` connects only when `AuthAuthenticated`, handles `auth:refresh`, emits reconnect catch-up hooks; `PresignedUploadManager` normalizes HEIC->JPEG (`<= 2048px`), uploads concurrency-2 to R2 via `storageDioProvider`, confirms `/complete`; `PushRouter` configures 6 Android channels & routes `sellox://` cold/foreground taps. |

#### `P1-APP-05` — Flutter Connect Your AI Feature (`features/ai_connect/` — `/me/ai`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-05` |
| **Title** | Flutter Connect Your AI Feature (`features/ai_connect/` — `/me/ai`) |
| **Wave** | `W3` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-03`, `P0-APP-05`, `P1-CNTR-01` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `app/lib/features/ai_connect/**`, `app/test/unit/features/ai_connect_test.dart` |
| **Spec References** | `00 §12` (`/me/ai`), `01 US-14.02`, `07 §2.1`, `09 §9` (`McpClientSetupSheet`, PAT once-only display, Claude/Gemini/ChatGPT/Cursor/VS Code configs, live audit activity) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/ai_connect && flutter test test/unit/features/ai_connect_test.dart`<br>**AC:** Follows 4-layer feature layout; restricts Phase 1 PAT scopes to `listings:read`, `market:read`, `account:read`; renders plaintext token once with copy-guard; provides 1-tap client config snippets + `"Try asking your AI"` prompts; lists `McpAuditLog` rows and 1-tap PAT revocation. |

#### `P1-APP-06` — Flutter Verification Centre Feature (`features/verification/` — `/me/verification`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-06` |
| **Title** | Flutter Verification Centre Feature (`features/verification/` — `/me/verification`) |
| **Wave** | `W3` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-03`, `P0-APP-05`, `P1-CNTR-01` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `app/lib/features/verification/**`, `app/test/unit/features/verification_test.dart` |
| **Spec References** | `00 §12` (`/me/verification`), `01 US-12.01`, `07 §11 #2`, `09 §10` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/verification && flutter test test/unit/features/verification_test.dart`<br>**AC:** Displays `PHONE` status (or triggers inline Phone OTP link for Google-only users gated from `/sell`/`/deals`), executes Email OTP verification flow, displays Phase 3 placeholder badge for `GOVT_ID`, and exports `verificationRoutes`. |

#### `P1-APP-07` — Flutter Settings, Blocks, DPDP Export/Delete & Legal (`features/settings/` — `/me/settings`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-07` |
| **Title** | Flutter Settings, Blocks, DPDP Export/Delete & Legal (`features/settings/` — `/me/settings`) |
| **Wave** | `W3` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-02`, `P0-APP-03`, `P0-APP-05`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `app/lib/features/settings/**`, `app/test/unit/features/settings_test.dart` |
| **Spec References** | `00 §12` (`/me/settings`), `01 US-12.02`, `01 US-21.01`, `06 §8.3` (Dark/Night Map), `09 §11`, `11 §10.4` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/settings && flutter test test/unit/features/settings_test.dart`<br>**AC:** Supports runtime `en`↔`ml` switch (syncs `PATCH /v1/me` + `POST /v1/me/devices`), System/Light/Dark + Night Map toggle, default `LocationPrecision`, Blocked Users list + Unblock, DPDP `Export My Data`, `DELETE` typed-confirmation erasure (handling `409 CONFLICT` active reserved deal), and bilingual Grievance Officer/Legal pages. |

---

### Wave `W4` — Phase 1 Feature APIs, Alert/Push/Risk Workers, MCP P1 Read Tools & Flutter Feature Modules (23 WPs)

#### `P1-API-04` — API Listings CRUD, Lifecycle, Similar, View Tracking & Compare
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-API-04` |
| **Title** | API Listings CRUD, Lifecycle, Similar, View Tracking & Compare |
| **Wave** | `W4` |
| **Agent Role** | Backend API Engineer |
| **Dependencies** | `P1-DOM-02`, `P0-DB-03`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `api/src/modules/listings/routes.ts`, `api/src/modules/listings/service.ts`, `api/src/modules/listings/compare.ts`, `api/src/modules/listings/views.ts` |
| **Spec References** | `00 §7` (Listings), `01 US-04.04`, `US-06.01–06.02`, `US-07.01–07.03`, `04 §2.5`, `04 §8` (`compare`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Implements `POST/GET/PATCH/DELETE /v1/listings*`, `/publish`, `/mark-sold`, `/reserve`, `/renew`, `/pause` (if approved in `DECISIONS.md`), `GET /v1/listings/:id/similar`, `/price-history`, `POST /v1/listings/:id/view` (Redis session dedup -> `listing_stats_daily`), and `GET /v1/listings/compare?ids=` (`2..4` IDs); zero private `location` or seller PII in public responses. |

#### `P1-API-05` — API Search (Structured + NL Parse) & Baseline Market Stats
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-API-05` |
| **Title** | API Search (Structured + NL Parse) & Baseline Market Stats |
| **Wave** | `W4` |
| **Agent Role** | Backend Search API Engineer |
| **Dependencies** | `P1-DOM-03`, `P1-DB-01`, `P1-INT-01`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `api/src/modules/search/routes.ts`, `api/src/modules/search/service.ts`, `api/src/modules/intel/routes.ts`, `api/src/modules/intel/marketStats.ts` |
| **Spec References** | `00 §7` (Search & `GET /v1/intel/market-stats`), `00 §8` (`attr.*` filters & sorts), `01 US-04.01–04.03`, `US-05.01–05.02`, `US-17.01`, `04 §2.4` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Implements `GET /v1/search` (`relevance`, `nearest`, `newest`, `price_asc`, `price_desc`, `attr.<key>`, `attr.<key>.min/max`, cursor pagination, blocked-seller exclusion), `POST /v1/search/parse` (Redis cached rule + locality gazetteer chips), and `GET /v1/intel/market-stats` (`insufficientSample: true` when `< 3` comps). |

#### `P1-API-06` — API Watchlist & Saved Searches Routes
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-API-06` |
| **Title** | API Watchlist & Saved Searches Routes |
| **Wave** | `W4` |
| **Agent Role** | Backend API Engineer |
| **Dependencies** | `P1-DOM-03`, `P0-DB-01`, `P1-CNTR-01` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `api/src/modules/watchlist/routes.ts`, `api/src/modules/saved-searches/routes.ts`, `api/src/modules/saved-searches/service.ts` |
| **Spec References** | `00 §7` (Watchlist & Saved Searches), `01 US-10.01–10.02`, `04 §2.8`, `10 §10` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Implements `GET /v1/watchlist`, `PUT/DELETE /v1/watchlist/:listingId` (stores `priceAtWatchInr` + updates `listing_stats_daily.saves`), and `GET/POST/PATCH/DELETE /v1/saved-searches` (radius + schema filters + `INSTANT`/`DAILY`/`OFF`, enforcing canonical quota resolved in `DECISIONS.md`). |

#### `P1-API-07` — API Notifications, Public Users/Blocks, Reports & Grievances
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-API-07` |
| **Title** | API Notifications, Public Users/Blocks, Reports & Grievances |
| **Wave** | `W4` |
| **Agent Role** | Backend API Engineer |
| **Dependencies** | `P1-DOM-03`, `P1-API-03`, `P1-CNTR-01` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `api/src/modules/notifications/routes.ts`, `api/src/modules/users/routes.ts`, `api/src/modules/reports/routes.ts`, `api/src/modules/grievances/routes.ts` |
| **Spec References** | `00 §7` (Notifications, Users, Reports), `01 US-11.02`, `US-12.01`, `US-18.01`, `04 §2.8`, `04 §2.11`, `11 §10.4` (`POST /v1/grievances`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Implements `GET /v1/notifications`, `POST /v1/notifications/read`, `GET /v1/notifications/unread-count`; `GET /v1/users/:id` (zero raw phone/email), `GET /v1/users/:id/listings`, `POST/DELETE /v1/users/:id/block` (marks shared chats `BLOCKED`); `POST /v1/reports` (per-target dedup); `POST/GET /v1/grievances`. |

#### `P1-API-08` — API Me Inventory/Stats/Blocks, Email Verification & DPDP Export/Delete
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-API-08` |
| **Title** | API Me Inventory/Stats/Blocks, Email Verification & DPDP Export/Delete |
| **Wave** | `W4` |
| **Agent Role** | Backend Account & Privacy API Engineer |
| **Dependencies** | `P1-DOM-03`, `P0-DB-03`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `api/src/modules/me/listings.ts`, `api/src/modules/me/stats.ts`, `api/src/modules/me/blocks.ts`, `api/src/modules/me/export.ts`, `api/src/modules/me/deleteAccount.ts`, `api/src/modules/verifications/routes.ts` |
| **Spec References** | `00 §7` (Me), `01 US-12.01–12.02`, `US-13.01`, `01 §18 (PCC-02)`, `03 §8.4`, `04 §2.2`, `04 §2.9`, `11 §10.3` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Implements `GET /v1/me/listings`, `GET /v1/me/stats`, `GET /v1/me/blocks`, email OTP verification routes, `POST /v1/me/export` (DPDP JSON bundle excluding other users' private data), and `DELETE /v1/me` (blocks if `RESERVED` deal active `409`, scrubs PII, revokes tokens/PATs, enqueues `media.purge`, retains anonymized audit logs). |

#### `P1-API-09` — API Conversations & Realtime Messages
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-API-09` |
| **Title** | API Conversations & Realtime Messages |
| **Wave** | `W4` |
| **Agent Role** | Backend Chat & Realtime API Engineer |
| **Dependencies** | `P1-DOM-03`, `P1-API-03`, `P0-DB-03`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `api/src/modules/conversations/routes.ts`, `api/src/modules/conversations/service.ts` |
| **Spec References** | `00 §7` (Conversations), `00 §9`, `00 §14` (`60 msg/min`, `20 chats/day` `<7d`), `01 US-09.01`, `04 §2.7`, `04 §4.6` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Implements `GET/POST /v1/conversations` (enforces phone-verified + non-owner + non-blocked + `20/day` new-account cap), `GET /v1/conversations/:id`, `GET /v1/conversations/:id/messages` (supports `?after={id}` reconnect backfill), `POST .../messages` (`Idempotency-Key`, `60/min`, emits `/rt` `message:new` + `conversation:updated` + offline push), `.../read`, `.../archive`. |

#### `P1-API-10` — API AI Connect (PAT/Audit/Status) & P1 Minimal Internal Moderation Endpoints
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-API-10` |
| **Title** | API AI Connect (PAT/Audit/Status) & P1 Minimal Internal Moderation Endpoints |
| **Wave** | `W4` |
| **Agent Role** | Backend MCP & Moderation API Engineer |
| **Dependencies** | `P1-DOM-03`, `P0-DB-01`, `P1-DB-01`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `api/src/modules/ai-connect/routes.ts`, `api/src/modules/ai-connect/service.ts`, `api/src/modules/admin/routes.ts`, `api/src/modules/admin/service.ts` |
| **Spec References** | `00 §7` (AI connect, Admin), `01 US-14.02`, `US-18.02`, `01 §18 (PCC-01)`, `04 §2.12`, `04 §2.14`, `05 §3.1–3.2`, `09 §12.1` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit`<br>**AC:** Implements `GET/POST/DELETE /v1/me/api-tokens` (+ `revoke-all`, hashes PAT `sx_pat_*`, restricts P1 minting to read scopes `listings:read`/`market:read`/`account:read`, evicts Redis `auth:pat:*` immediately on delete), `GET /v1/me/mcp-activity`, `GET /v1/me/mcp-status`; and `MODERATOR`/`ADMIN`-gated `GET /v1/admin/moderation/queue`, `POST /v1/admin/listings/:id/moderate`, `POST /v1/admin/users/:id/suspend`, `GET /v1/admin/metrics` (`403` for `USER`). |

#### `P1-WRK-03` — Workers Saved-Search Instant Matcher & Daily Digest Scheduler
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-WRK-03` |
| **Title** | Workers Saved-Search Instant Matcher & Daily Digest Scheduler |
| **Wave** | `W4` |
| **Agent Role** | Backend Workers Engineer |
| **Dependencies** | `P1-WRK-01`, `P1-DB-01`, `P1-DOM-01` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `workers/src/processors/alertsMatch.ts`, `workers/src/processors/alertsDigest.ts`, `workers/src/schedulers/digestScheduler.ts` |
| **Spec References** | `00 §10` (`alerts.match`, `alerts.digest`), `01 US-10.02`, `02 §4.2`, `04 §5.2–5.3` (`30 2 * * *` `08:00 IST`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers exec tsc --noEmit`<br>**AC:** `alertsMatch` queries `Q8`, excludes seller & blocked counterparties, deduplicates via `SavedSearchMatch` `(savedSearchId, listingId)`, creates `Notification(NEW_MATCH)`, enqueues `notifications.push`; `alertsDigest` registers singleton BullMQ Job Scheduler at `08:00 IST` grouping `DAILY` matches into single digest pushes. |

#### `P1-WRK-04` — Workers Listing Expiry Sweep & FCM Push Delivery
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-WRK-04` |
| **Title** | Workers Listing Expiry Sweep & FCM Push Delivery |
| **Wave** | `W4` |
| **Agent Role** | Backend Workers Engineer |
| **Dependencies** | `P1-WRK-01`, `P0-DOM-02`, `P0-CNTR-03` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `workers/src/processors/listingExpire.ts`, `workers/src/processors/notificationsPush.ts`, `workers/src/lib/fcmTransport.ts`, `workers/src/schedulers/expiryScheduler.ts` |
| **Spec References** | `00 §10` (`listing.expire`, `notifications.push`), `01 US-07.03`, `US-11.01`, `04 §5.2`, `04 §6`, `12 §3.1` (`FCM_MODE=mock`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers exec tsc --noEmit`<br>**AC:** `listingExpire` runs hourly (`0 * * * *`), sends `LISTING_EXPIRING` once at `-3d`, expires past-due `ACTIVE` listings (`-> EXPIRED`), emits `listing:status_changed` via Redis Emitter + `LISTING_EXPIRED`; `notificationsPush` renders `en`/`ml` copy, supports `FCM_MODE=mock` capture sink, and deletes unregistered/expired device tokens. |

#### `P1-WRK-05` — Workers Phase 1 Risk Scan, MCP Audit Daily Rollup & DPDP Media Purge
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-WRK-05` |
| **Title** | Workers Phase 1 Risk Scan, MCP Audit Daily Rollup & DPDP Media Purge |
| **Wave** | `W4` |
| **Agent Role** | Backend Trust & Workers Engineer |
| **Dependencies** | `P1-WRK-01`, `P1-DB-01`, `P1-INT-01` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `workers/src/processors/listingRiskScan.ts`, `workers/src/processors/mcpAuditRollup.ts`, `workers/src/processors/dpdpPurge.ts`, `workers/src/schedulers/rollupScheduler.ts` |
| **Spec References** | `00 §10` (`listing.risk_scan`), `03 §8.4`, `04 §5.2` (`mcp.audit_rollup`), `04 §8`, `11 §6` (P1 keyword/account-age scan), `11 §10.3` (`media.purge`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers exec tsc --noEmit`<br>**AC:** `listingRiskScan` evaluates prohibited keywords (`scamPatterns`) + `NEW_ACCOUNT` velocity in Phase 1 (auto-quarantining severe matches to `PENDING_REVIEW`); `mcpAuditRollup` aggregates daily usage at `00:05 UTC`; `dpdpPurge` deletes non-sold R2 objects & clears Redis keys for erased accounts. |

#### `P1-MCP-04` — MCP Phase 1 Read Tools (`7+1` Tools & `FEATURE_MCP_WRITES=false` Guard)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-MCP-04` |
| **Title** | MCP Phase 1 Read Tools (`7+1` Tools & `FEATURE_MCP_WRITES=false` Guard) |
| **Wave** | `W4` |
| **Agent Role** | MCP Tools Engineer |
| **Dependencies** | `P1-MCP-01`, `P1-MCP-02`, `P0-DB-03`, `P1-DB-01`, `P1-CNTR-01` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `mcp/src/tools/discovery.ts`, `mcp/src/tools/inspection.ts`, `mcp/src/tools/intelligence.ts`, `mcp/src/tools/selling.ts`, `mcp/src/tools/registry.ts` |
| **Spec References** | `00 §11`, `01 US-14.01`, `05 §1.2–1.3`, `05 §3.2`, `05 §5.1–5.4`, `12 §4 #5` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/mcp build && pnpm --filter @sellox/mcp exec tsc --noEmit`<br>**AC:** Registers `get_modes`, `get_category_schema`, `search_listings`, `nearby_listings`, `get_listing`, `compare_listings`, `market_stats`, and `list_my_listings` (`account:read` PAT only); hides/denies (`FORBIDDEN`) all Phase 2/3 tools when `FEATURE_MCP_WRITES=false`; populates both `content` text and `structuredContent`; routes every output through `dtoRedactor` + `audit-writer`. |

#### `P1-APP-08` — Flutter Explore Map Feature (`features/explore/` — `/explore`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-08` |
| **Title** | Flutter Explore Map Feature (`features/explore/` — `/explore`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Map Feature Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-01`, `P1-APP-02`, `P1-APP-03` |
| **Est. Effort** | `XL` (2.0d) |
| **Exact Files/Folders Owned** | `app/lib/features/explore/**`, `app/test/unit/features/explore_test.dart` |
| **Spec References** | `00 §12` (`/explore`), `01 EP-03` (`US-03.01..03.04`), `06 §5`, `06 §7.2`, `06 §8.1`, `07 §8`, `08 §5` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/explore && flutter test test/unit/features/explore_test.dart`<br>**AC:** Renders `flutter_map` w/ `CachedTileProvider` & `MAP_TILE_ATTRIBUTION`; `300ms` pan debounce + `CancelToken`; cluster markers & `RepaintBoundary` `SxPricePin`s; synced `SxMapPeekCarousel`; quick filter chips; radius selector (`1..50 km`) & Walk/2W/Car ETA; `"Search this area"` pill; `real_estate` `EXACT` plot polygons at `z >= 15`; `"List View"` parity button + offline cached-area banner. |

#### `P1-APP-09` — Flutter Browse & Schema Facets Feature (`features/browse/` — `/browse`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-09` |
| **Title** | Flutter Browse & Schema Facets Feature (`features/browse/` — `/browse`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-01`, `P1-APP-02` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `app/lib/features/browse/**`, `app/test/unit/features/browse_test.dart` |
| **Spec References** | `00 §12` (`/browse`), `01 US-04.01..04.03`, `06 §7.3`, `08 §6` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/browse && flutter test test/unit/features/browse_test.dart`<br>**AC:** Shares active geo/mode/facet filters seamlessly with `/explore`; toggles 2-col grid vs list view; integrates `SxFacetFilterSheet` & removable active filter chips; cursor-paginated scroll; canonical sort sheet; 0-results empty state offers `"Widen radius"` / `"Clear filters"`. |

#### `P1-APP-10` — Flutter Unified Search Feature (`features/search/` — `/search`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-10` |
| **Title** | Flutter Unified Search Feature (`features/search/` — `/search`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Search Feature Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-01`, `P1-APP-02` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `app/lib/features/search/**`, `app/test/unit/features/search_test.dart` |
| **Spec References** | `00 §12` (`/search`), `01 US-05.01–05.02`, `06 §8.2 #3`, `08 §7` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/search && flutter test test/unit/features/search_test.dart`<br>**AC:** Shows recent local searches, nearby suggestions & saved searches before typing; queries `GET /v1/localities/search?q=` autocomplete; submits multi-clause queries to `POST /v1/search/parse` rendering editable/removable parsed chips (`category`, `priceMax`, `locality`, `attr.*`) driving `GET /v1/search`; supports Manglish/Malayalam search examples. |

#### `P1-APP-11` — Flutter Side-by-Side Compare Feature (`features/compare/` — `/compare`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-11` |
| **Title** | Flutter Side-by-Side Compare Feature (`features/compare/` — `/compare`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-01` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `app/lib/features/compare/**`, `app/test/unit/features/compare_test.dart` |
| **Spec References** | `00 §12` (`/compare`), `01 US-04.04`, `08 §9` (`2..4` items, cross-mode warning, difference highlight) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/compare && flutter test test/unit/features/compare_test.dart`<br>**AC:** Manages `compareTrayProvider` (`max 4` items, toast on 5th, warns on cross-mode add); renders sticky-header comparison matrix from `GET /v1/listings/compare` highlighting differing rows & best `₹/cent`/`₹/km` values; supports deep-link `/compare?ids=...`. |

#### `P1-APP-12` — Flutter Listing Detail & Fullscreen Media Gallery (`features/listing/` — `/listing/:id`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-12` |
| **Title** | Flutter Listing Detail & Fullscreen Media Gallery (`features/listing/` — `/listing/:id`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-01`, `P1-APP-03` |
| **Est. Effort** | `XL` (1.75d) |
| **Exact Files/Folders Owned** | `app/lib/features/listing/**`, `app/test/unit/features/listing_test.dart` |
| **Spec References** | `00 §12` (`/listing/:id`, `/listing/:id/gallery`), `01 US-06.01–06.02`, `US-18.01`, `06 §7.4`, `08 §8` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/listing && flutter test test/unit/features/listing_test.dart`<br>**AC:** Renders swipeable gallery + pinch-zoom `/listing/:id/gallery` w/ `"Taken in Sell-Ox"` badge; mode-specific blocks (`real_estate` cents/sqft/acres converter & plot boundary, `motors` EMI estimator, `gadgets`/`appliances`/`furniture` spec callouts); fuzzed `APPROXIMATE` radius circle; seller trust card; similar listings rail; 1x/session `POST .../view`; report sheet; guest auth gate on Chat/Watch/Report. |

#### `P1-APP-13` — Flutter Public Seller Profile (`features/seller/` — `/seller/:id`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-13` |
| **Title** | Flutter Public Seller Profile (`features/seller/` — `/seller/:id`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-01` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `app/lib/features/seller/**`, `app/test/unit/features/seller_test.dart` |
| **Spec References** | `00 §12` (`/seller/:id`), `01 US-12.01`, `US-18.01`, `08 §10` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/seller && flutter test test/unit/features/seller_test.dart`<br>**AC:** Renders display name, avatar, locality, member-since date, verification badges, response-time band, sold count, paginated active listings, and Report/Block Seller sheet without exposing raw phone/email. |

#### `P1-APP-14` — Flutter Notifications Centre (`features/notifications/` — `/notifications`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-14` |
| **Title** | Flutter Notifications Centre (`features/notifications/` — `/notifications`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-04` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `app/lib/features/notifications/**`, `app/test/unit/features/notifications_test.dart` |
| **Spec References** | `00 §12` (`/notifications`), `01 US-11.02`, `08 §11` (`notification:new` live badge + deep links) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/notifications && flutter test test/unit/features/notifications_test.dart`<br>**AC:** Maintains `unreadNotificationCountProvider` synced with `/rt` `notification:new`; renders cursor-paginated notifications with IST timestamps, category icons, `"Mark all read"`, and tap-to-mark-read + `DeepLinkNormalizer` routing. |

#### `P1-APP-15` — Flutter Sell Wizard & Real Estate Plot Boundary Drawer (`features/sell/` — `/sell`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-15` |
| **Title** | Flutter Sell Wizard & Real Estate Plot Boundary Drawer (`features/sell/` — `/sell`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Sell & Geo Canvas Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-01`, `P1-APP-02`, `P1-APP-03`, `P1-APP-04` |
| **Est. Effort** | `XL` (2.0d) |
| **Exact Files/Folders Owned** | `app/lib/features/sell/**`, `app/test/unit/features/sell_test.dart` |
| **Spec References** | `00 §12` (`/sell`, `/sell/draft/:id`), `01 US-07.01–07.03`, `US-08.01–08.02`, `06 §7.5`, `09 §1` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/sell && flutter test test/unit/features/sell_test.dart`<br>**AC:** Enforces `phoneVerified` gate; concrete mode/category picker when entering from `all`; 5-step schema-driven wizard; in-app camera (`takenInApp=true`) & gallery upload via `PresignedUploadManager` + drag reorder; `APPROXIMATE`/`EXACT` privacy toggle; interactive `real_estate` boundary vertex drawer w/ live spherical `cents`/`sqft` preview; `400ms` local offline auto-save + reconnect flush; clean mode-switch draft isolation (`J-03`). |

#### `P1-APP-16` — Flutter Deals Hub & Realtime Chat Thread (`features/deals/` — `/deals`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-16` |
| **Title** | Flutter Deals Hub & Realtime Chat Thread (`features/deals/` — `/deals`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Chat & Realtime Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-01`, `P1-APP-04` |
| **Est. Effort** | `XL` (1.75d) |
| **Exact Files/Folders Owned** | `app/lib/features/deals/**`, `app/test/unit/features/deals_test.dart` |
| **Spec References** | `00 §12` (`/deals`, `/deals/:conversationId`), `01 US-09.01`, `06 §7.6`, `09 §2–3` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/deals && flutter test test/unit/features/deals_test.dart`<br>**AC:** Implements All/Buying/Selling inbox w/ unread counters; optimistic `TEXT`/`IMAGE` messaging (`clientTempId` + `Idempotency-Key`); `/rt` typing indicator & `message:read` receipts; reconnect backfill (`?after=`); localized quick replies (`en`/`ml`); archive, report & block counterparty. |

#### `P1-APP-17` — Flutter Me Hub & Seller Inventory Dashboard (`features/me/` — `/me`, `/me/listings`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-17` |
| **Title** | Flutter Me Hub & Seller Inventory Dashboard (`features/me/` — `/me`, `/me/listings`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-01` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `app/lib/features/me/**`, `app/test/unit/features/me_test.dart` |
| **Spec References** | `00 §12` (`/me`, `/me/listings`), `01 US-12.01`, `US-13.01`, `09 §5–6` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/me && flutter test test/unit/features/me_test.dart`<br>**AC:** `/me` hub shows guest CTA or profile/trust badges + quota meter + navigation tiles (`/me/listings`, `/me/saved`, `/me/alerts`, `/me/ai`, `/me/verification`, `/me/settings`); `/me/listings` displays KPI summary (`active/quota`, views, chats, sold), status filter tabs, and quick actions (`Edit`, `Publish`, `Reserve`, `Mark Sold`, `Renew`, `Duplicate`, `Delete`). |

#### `P1-APP-18` — Flutter Saved / Watchlist Feature (`features/saved/` — `/me/saved`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-18` |
| **Title** | Flutter Saved / Watchlist Feature (`features/saved/` — `/me/saved`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-01` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `app/lib/features/saved/**`, `app/test/unit/features/saved_test.dart` |
| **Spec References** | `00 §12` (`/me/saved`), `01 US-10.01`, `09 §7` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/saved && flutter test test/unit/features/saved_test.dart`<br>**AC:** Displays watched items with `priceAtWatchInr` vs current `priceInr` delta pill (e.g., `"-₹5,000 since saved"`), `SOLD`/`EXPIRED` indicators with quick unwatch, offline cached read fallback, and `Compare` selection shortcut. |

#### `P1-APP-19` — Flutter Saved Searches & Alerts Feature (`features/alerts/` — `/me/alerts`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-19` |
| **Title** | Flutter Saved Searches & Alerts Feature (`features/alerts/` — `/me/alerts`) |
| **Wave** | `W4` |
| **Agent Role** | Flutter Feature Engineer |
| **Dependencies** | `P0-APP-06`, `P1-APP-01`, `P1-APP-02` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `app/lib/features/alerts/**`, `app/test/unit/features/alerts_test.dart` |
| **Spec References** | `00 §12` (`/me/alerts`), `01 US-10.02`, `09 §8` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/alerts && flutter test test/unit/features/alerts_test.dart`<br>**AC:** Lists saved searches with filter chip summaries, radius badge, inline `AlertFrequency` selector (`INSTANT` / `DAILY` / `OFF`), tap-to-open in `/explore` or `/browse`, rename, delete, and dynamic quota indicator (`GET /v1/me` `quotas.savedSearchesLimit`). |

---

### Wave `W5` — Runtime Wiring, Full Router/ARB Parity, Beta Seed & Ops Runbooks (6 WPs)

#### `P1-API-11` — API Phase 1 Module Registry, Queue Producers & End-to-End Boot Wiring
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-API-11` |
| **Title** | API Phase 1 Module Registry, Queue Producers & End-to-End Boot Wiring |
| **Wave** | `W5` |
| **Agent Role** | Backend Integration Architect |
| **Dependencies** | `P0-API-02`, `P0-API-03`, `P1-API-01`..`P1-API-10` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `api/src/app.ts`, `api/src/plugins/queues.ts`, `api/src/modules/index.ts`, `api/test/boot_wiring.test.ts` |
| **Spec References** | `00 §7`, `00 §10`, `02 §4.1`, `04 §2.0`, `04 §5.2` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api build && pnpm --filter @sellox/api test test/boot_wiring.test.ts`<br>**AC:** Mounts all Phase 1 route modules under `/v1/*` and root probes in `api/src/app.ts`; registers all typed BullMQ queue producers (`media.process`, `listing.risk_scan`, `alerts.match`, `notifications.push`, `media.gc`, `listing.expire`, `alerts.digest`, `mcp.audit_rollup`, `media.purge`) with deterministic `jobId` keys; verifies zero duplicate route collisions at Fastify startup. |

#### `P1-WRK-06` — Workers Phase 1 Processor & Singleton Scheduler Wiring
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-WRK-06` |
| **Title** | Workers Phase 1 Processor & Singleton Scheduler Wiring |
| **Wave** | `W5` |
| **Agent Role** | Backend Workers Integrator |
| **Dependencies** | `P1-WRK-01`..`P1-WRK-05` |
| **Est. Effort** | `S` (0.5d) |
| **Exact Files/Folders Owned** | `workers/src/index.ts`, `workers/src/schedulers/index.ts`, `workers/src/health.ts`, `workers/test/wiring.test.ts` |
| **Spec References** | `00 §10`, `02 §4.2`, `04 §5.1–5.2` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers test test/wiring.test.ts`<br>**AC:** Registers all Phase 1 BullMQ workers with spec-defined concurrencies & backoffs, upserts idempotent singleton Job Schedulers (`listing.expire`, `alerts.digest`, `media.gc`, `mcp.audit_rollup`), and verifies graceful `SIGTERM` drain of active workers. |

#### `P1-APP-20` — Full `GoRouter` Phase 1 Route Composition & Deep-Link Wiring
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-20` |
| **Title** | Full `GoRouter` Phase 1 Route Composition & Deep-Link Wiring |
| **Wave** | `W5` |
| **Agent Role** | Flutter Integration Architect |
| **Dependencies** | `P0-APP-06`, `P1-APP-05`..`P1-APP-19` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `app/lib/core/router/app_router.dart`, `app/lib/app.dart`, `app/lib/main.dart`, `app/test/unit/core/router_wiring_test.dart` |
| **Spec References** | `00 §12`, `07 §4`, `07 §11 #1`, `08 §0`, `09 §0.1–0.2` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter analyze && flutter test test/unit/core/router_wiring_test.dart`<br>**AC:** Composes all Phase 1 feature routes into `StatefulShellRoute.indexedStack` (5 persistent tabs: `explore`, `browse`, `sell`, `deals`, `me`) plus root push routes, guest-to-login `?from=` guards, canonical redirect aliases (`/deals/agent-actions`, `/me/connect-ai`, `/me/notifications`), and cold-start `sellox://` / FCM routing. |

#### `P1-APP-21` — Complete Bilingual (`en`/`ml`) ARB Parity & Accessibility Polish
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-APP-21` |
| **Title** | Complete Bilingual (`en`/`ml`) ARB Parity & Accessibility Polish |
| **Wave** | `W5` |
| **Agent Role** | Flutter i18n & Accessibility Engineer |
| **Dependencies** | `P1-APP-05`..`P1-APP-19` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `app/lib/core/l10n/arb/app_en.arb`, `app/lib/core/l10n/arb/app_ml.arb`, `app/lib/core/l10n/generated/**`, `app/test/unit/core/l10n_arb_parity_test.dart` |
| **Spec References** | `00 §1 (D-24)`, `01 US-21.01–21.02`, `06 §8.2`, `07 §10.1` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter gen-l10n && flutter analyze lib/core/l10n && flutter test test/unit/core/l10n_arb_parity_test.dart`<br>**AC:** Consolidates 100% of Phase 1 static UI strings into `app_en.arb` and natural Kerala `app_ml.arb` with identical ICU placeholders/plurals, zero missing keys, crisp Malayalam nav/CTA labels (`മാപ്പ്`, `ലിസ്റ്റ്`, `വിൽക്കുക`, `ഡീലുകൾ`, `ഞാൻ`), and clean `AppLocalizations` regeneration. |

#### `P1-DB-02` — Beta Launch Supply Seed (≥500 Active Thiruvananthapuram Listings)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-DB-02` |
| **Title** | Beta Launch Supply Seed (≥500 Active Thiruvananthapuram Listings) |
| **Wave** | `W5` |
| **Agent Role** | Database / Supply Data Engineer |
| **Dependencies** | `P0-DB-04` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `packages/db/prisma/seed_beta.ts`, `packages/db/prisma/seed_data/listings_beta.ts` |
| **Spec References** | `01 §3`, `01 §13.2` (`>= 500` active listings in TVM, `>= 50` per concrete MVP mode), `01 R-01` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec tsx prisma/seed_beta.ts && psql "$DIRECT_URL" -c "SELECT mode_key, count(*) FROM listings l JOIN categories c ON l.category_key=c.key WHERE l.status='ACTIVE' GROUP BY mode_key;"`<br>**AC:** Expands seeded active inventory in Kazhakkoottam/Technopark/Kulathoor/Sreekaryam/TVM corridor to `>= 500` `ACTIVE` listings with `>= 50` listings in each concrete MVP mode (`real_estate`, `motors`, `gadgets`, `appliances`, `furniture`), valid `public_location` fuzzing, and clean bilingual copy. |

#### `P1-DOCS-01` — Phase 1 Moderation Ops Runbook, MCP Setup Guide & Store Compliance Docs
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-DOCS-01` |
| **Title** | Phase 1 Moderation Ops Runbook, MCP Setup Guide & Store Compliance Docs |
| **Wave** | `W5` |
| **Agent Role** | Technical Writer / Ops Lead |
| **Dependencies** | `P1-API-10`, `P1-MCP-03`, `P1-INFRA-01` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `docs/ops/PHASE1_MODERATION_RUNBOOK.md`, `docs/ops/MCP_CLIENT_SETUP.md`, `docs/ops/PLAY_APP_STORE_CHECKLIST.md` |
| **Spec References** | `01 §12`, `01 §13.2`, `01 US-18.02`, `05 §9`, `11 §10.4` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `test -s docs/ops/PHASE1_MODERATION_RUNBOOK.md && test -s docs/ops/MCP_CLIENT_SETUP.md && test -s docs/ops/PLAY_APP_STORE_CHECKLIST.md`<br>**AC:** Documents Phase 1 `MODERATOR` API triage curl/CLI scripts (`01 US-18.02`), step-by-step Claude Desktop / Gemini CLI / ChatGPT / Cursor / VS Code / `mcp-stdio` connection snippets, and Play/App Store compliance checklist (Privacy Policy, Terms, Prohibited Items, Grievance Officer, DPDP erasure). |

---

### Wave `W6` — Phase 1 MVP Release Gate: Contract Freeze, Integration, Concurrency, Security, Goldens, Patrol & Load (12 WPs)

#### `P1-CNTR-02` — Phase 1 OpenAPI Freeze, `oasdiff` Guard & Dart Fixture Validation
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-CNTR-02` |
| **Title** | Phase 1 OpenAPI Freeze, `oasdiff` Guard & Dart Fixture Validation |
| **Wave** | `W6` |
| **Agent Role** | Contracts & Release Engineer |
| **Dependencies** | `P1-API-11`, `P1-APP-20` |
| **Est. Effort** | `M` (0.75d) |
| **Exact Files/Folders Owned** | `packages/contracts/openapi.json`, `app/lib/core/api/generated/**`, `app/test/fixtures/**` |
| **Spec References** | `04 §7`, `07 §6`, `12 §3.4`, `12 §4 #1–2`, `12 §9.1` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api openapi:generate && pnpm --filter @sellox/contracts codegen:dart && cd app && dart run build_runner build --delete-conflicting-outputs && flutter test test/contracts/openapi_contract_test.dart && git diff --exit-code ../packages/contracts/openapi.json lib/core/api/generated/`<br>**AC:** Regenerates OpenAPI 3.1 spec from wired Fastify routes + Dart generated models with zero git drift; all checked-in `app/test/fixtures/*.json` pass schema validation against `openapi.json`. |

#### `P1-QA-01` — API Phase 1 Integration & Strict Zod Response Suite
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-QA-01` |
| **Title** | API Phase 1 Integration & Strict Zod Response Suite |
| **Wave** | `W6` |
| **Agent Role** | Backend QA Engineer |
| **Dependencies** | `P1-API-11`, `P0-QA-01`, `P0-DB-04` |
| **Est. Effort** | `XL` (2.0d) |
| **Exact Files/Folders Owned** | `api/test/integration/**`, `api/test/contract/**` |
| **Spec References** | `12 §2` (`>= 80%` cov, `100%` of P1 `/v1/*` routes), `12 §4 #3` (`.strict()` schema validation), `12 §5.1` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api test:cov`<br>**AC:** Exercises every Phase 1 endpoint via Fastify `inject()` + real Postgres/PostGIS/Redis containers (listings lifecycle + TVM district guard, media presign/complete, map viewport clusters + polygons, search + NL parse, Socket.IO `/rt` catch-up, watchlist, saved search, notifications, moderation, DPDP export/delete); passes `.strict()` DTO assertions with zero leaked `location`/`phoneE164`/`email`. |

#### `P1-QA-02` — API Phase 1 Concurrency & Idempotency Race Suite (`RC-03`, `RC-05`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-QA-02` |
| **Title** | API Phase 1 Concurrency & Idempotency Race Suite (`RC-03`, `RC-05`) |
| **Wave** | `W6` |
| **Agent Role** | Backend Reliability Engineer |
| **Dependencies** | `P1-API-11`, `P0-QA-01` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `api/test/concurrency/p1_races.test.ts` |
| **Spec References** | `12 §3.2` (committed Tx, no savepoint rollback), `12 §5.2 (RC-03, RC-05)`, `04 §1.3` (`Idempotency-Key`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api test test/concurrency/p1_races.test.ts`<br>**AC:** `Promise.allSettled` tests prove: `RC-03` refresh-token replay revokes entire `familyId`; `RC-05` concurrent last-`READY`-photo delete vs publish strictly serializes via `FOR UPDATE` (never leaves `ACTIVE` listing with 0 photos); parallel identical `Idempotency-Key` replays cleanly while mismatched payload returns `409 CONFLICT` (zero relaxed assertions). |

#### `P1-QA-03` — Workers Phase 1 Integration Suite (`media`, `alerts`, `expire`, `push`, `purge`)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-QA-03` |
| **Title** | Workers Phase 1 Integration Suite (`media`, `alerts`, `expire`, `push`, `purge`) |
| **Wave** | `W6` |
| **Agent Role** | Backend Workers QA Engineer |
| **Dependencies** | `P1-WRK-06`, `P0-QA-01`, `P0-DB-04` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `workers/test/integration/**` |
| **Spec References** | `12 §2` (`>= 80%` cov), `12 §6 (J-06, J-12, J-20)`, `12 §9.1` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/workers test:cov`<br>**AC:** Verifies real MinIO + Postgres + Redis pipelines: `media.process` produces `320/720/1440` WebP, strips GPS EXIF while keeping `capturedAt`, computes `pHash`, rejects disguised SVG/executables; `alerts.match` deduplicates `SavedSearchMatch` & excludes self/blocked sellers; `listing.expire` sends `-3d` reminders & expires listings; `notifications.push` cleans `:expired` tokens (`FCM_MODE=mock`). |

#### `P1-QA-04` — MCP Phase 1 Protocol, Scope, Quota & `mcp-stdio` Verification Suite
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-QA-04` |
| **Title** | MCP Phase 1 Protocol, Scope, Quota & `mcp-stdio` Verification Suite |
| **Wave** | `W6` |
| **Agent Role** | MCP QA Engineer |
| **Dependencies** | `P1-MCP-03`, `P1-MCP-04`, `P0-QA-01`, `P0-DB-04` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `mcp/test/phase1/**`, `mcp/test/contracts/mcp_contracts.test.ts`, `packages/mcp-stdio/test/e2e.test.ts` |
| **Spec References** | `01 §13.2` (7 P1 read tools), `05 §10.3–10.4`, `12 §2` (`>= 85%` cov), `12 §4 #5`, `12 §6 (J-13)` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/mcp test:cov && pnpm --filter @sellox/mcp-stdio test`<br>**AC:** Verifies `tools/list` exposes ONLY Phase 1 read tools when `FEATURE_MCP_WRITES=false`; anonymous `30/hr` cap + `export_results` block; PAT `600/day` + scope denial; instant Redis eviction on `DELETE /v1/me/api-tokens/:id`; `0` private coordinate or PII leaks across 50 repeated reads (`SP-05`); and `mcp-stdio` JSON-RPC `stdout` purity. |

#### `P1-QA-05` — Intelligence NL Pre-Parser Bilingual & Manglish Eval Suite
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-QA-05` |
| **Title** | Intelligence NL Pre-Parser Bilingual & Manglish Eval Suite |
| **Wave** | `W6` |
| **Agent Role** | AI / Search Eval Engineer |
| **Dependencies** | `P1-INT-01` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `packages/intelligence/test/evals/nl_preparser_p1.test.ts`, `packages/intelligence/test/evals/datasets/nl_60_queries.json` |
| **Spec References** | `01 §11.2` (`>= 70%` P1 rule-path), `12 §2` (`>= 75%` cov), `12 §7` (`60` queries: `30 en`, `15 ml`, `15 Manglish`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/intelligence test:cov`<br>**AC:** Evaluates all 60 curated bilingual & Manglish benchmark queries (`"5 cent kazhakootam 40L"`, `"Sreekaryam 2bhk veedu vadakaku 15000"`, `"2020+ activa technopark under 55k"`, etc.) achieving `>= 70%` P1 deterministic filter extraction F1 with `< 10 ms` p95 latency. |

#### `P1-QA-06` — Flutter Provider & Repository Unit Test Integration Suite
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-QA-06` |
| **Title** | Flutter Provider & Repository Unit Test Integration Suite |
| **Wave** | `W6` |
| **Agent Role** | Flutter QA Engineer |
| **Dependencies** | `P1-APP-20`, `P1-APP-21` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `app/test/unit/p1_integration_providers_test.dart` |
| **Spec References** | `07 §10.3`, `12 §2` (`>= 75%` domain/notifier/repo coverage, `0` analyzer issues) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter analyze && flutter test --coverage && lcov --summary coverage/lcov.info`<br>**AC:** Verifies Riverpod `ProviderContainer` coverage `>= 75%` across `core/` and `features/*` notifiers & repositories, including offline draft persistence (`400ms` debounce), mode-switch isolation (`J-03`), compare tray limits, and `Idempotency-Key` preservation across retries. |

#### `P1-QA-07` — Flutter 4-Variant Golden Matrix & Accessibility (`WCAG 2.1 AA`) Suite
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-QA-07` |
| **Title** | Flutter 4-Variant Golden Matrix & Accessibility (`WCAG 2.1 AA`) Suite |
| **Wave** | `W6` |
| **Agent Role** | Flutter Accessibility & Visual QA Engineer |
| **Dependencies** | `P1-APP-20`, `P1-APP-21` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `app/test/goldens/**`, `app/test/accessibility/**` |
| **Spec References** | `01 US-21.02`, `06 §8`, `07 §10.3`, `12 §8.3` (4-variant matrix: `en`/`ml` × light/dark × `1.0x`/`2.0x`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `cd app && flutter test test/goldens/ test/accessibility/`<br>**AC:** Generates and verifies golden snapshots for `SxListingCard`, `SxPricePin`, `SxFacetFilterSheet`, `SxSchemaFormField`, and core P1 screens across `en`/`ml`, light/dark (`#0B1120`), and `2.0x` font scaling with **0** `RenderFlex overflowed` exceptions; passes `androidTapTargetGuideline` (`>= 48dp`), `textContrastGuideline`, and `Semantics` labels. |

#### `P1-QA-08` — Patrol End-to-End Phase 1 Critical Journeys Suite (`J-01`..`J-22` P1 Subset)
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-QA-08` |
| **Title** | Patrol End-to-End Phase 1 Critical Journeys Suite (`J-01`..`J-22` P1 Subset) |
| **Wave** | `W6` |
| **Agent Role** | Mobile E2E Automation Engineer |
| **Dependencies** | `P1-API-11`, `P1-WRK-06`, `P1-MCP-04`, `P1-APP-20`, `P1-APP-21`, `P0-DB-04` |
| **Est. Effort** | `XL` (2.0d) |
| **Exact Files/Folders Owned** | `app/integration_test/**` |
| **Spec References** | `01 §13.2`, `07 §10.3`, `12 §6.1–6.2` (`J-01`, `J-02`, `J-03`, `J-06`, `J-07`, `J-09`, `J-12`, `J-13`, `J-19`, `J-20`, `J-21`, `J-22`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `docker compose -f infra/docker/docker-compose.test.yml up -d && cd app && flutter test integration_test/ -d linux` *(or `patrol test` on Android emulator)*<br>**AC:** Executes full-stack E2E journeys against live local Docker stack (`OTP_BYPASS_TEST_CODE=123456`): Guest explore fallback, OTP/Google + refresh recovery, mode switch w/ draft safety, bike sell + MinIO upload + EXIF strip, TVM boundary block on Kochi, realtime chat + reconnect catch-up, saved search match, PAT + MCP read tools, `en`/`ml` switch, DPDP delete, and offline resilience. |

#### `P1-SEC-01` — OWASP API Top-10, SQLi/BOLA/BFLA & Privacy Leak Security Suite
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-SEC-01` |
| **Title** | OWASP API Top-10, SQLi/BOLA/BFLA & Privacy Leak Security Suite |
| **Wave** | `W6` |
| **Agent Role** | Application Security Engineer |
| **Dependencies** | `P1-API-11`, `P0-QA-01`, `P0-DB-04` |
| **Est. Effort** | `L` (1.25d) |
| **Exact Files/Folders Owned** | `api/test/security/**` |
| **Spec References** | `01 §9.5`, `01 §13.2`, `12 §8.2` (`API1` BOLA/IDOR, `API2` Broken Auth, `API3` Mass Assignment, `API5` BFLA, `API8` SQLi/Upload) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/api test test/security/`<br>**AC:** Proves cross-user BOLA (`403`/`404` on drafts/media/chats/blocks), OTP flood & brute-force lockouts, mass-assignment rejection (`role`, `status`, `quotaTier`), `USER` -> `/v1/admin/*` `403`, JSONB `attr.*` SQLi rejection, SVG/executable upload rejection, and **0** leaked `phoneE164`, `email`, or private `location` keys across all public payloads. |

#### `P1-SEC-02` — MCP Phase 1 Security, Redaction, Session Hijack & Secret Scan Suite
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-SEC-02` |
| **Title** | MCP Phase 1 Security, Redaction, Session Hijack & Secret Scan Suite |
| **Wave** | `W6` |
| **Agent Role** | AI / MCP Security Engineer |
| **Dependencies** | `P1-MCP-04`, `P0-QA-01` |
| **Est. Effort** | `M` (1.0d) |
| **Exact Files/Folders Owned** | `mcp/test/security/**`, `.gitleaks.toml` |
| **Spec References** | `05 §10.3–10.5`, `11 §9.1`, `12 §8.2`, `12 §9.2` (`gitleaks`) |
| **Verification Command & Acceptance Criteria** | **Cmd:** `pnpm --filter @sellox/mcp test test/security/ && gitleaks detect --no-git -v` *(or repo secret check)*<br>**AC:** Proves `Mcp-Session-Id` cross-user binding (`403`), Origin DNS-rebinding rejection, blocked-user listing invisibility, bidi/Markdown exfil/CSV formula sanitization on all P1 MCP read tools, and zero committed secrets across repository. |

#### `P1-QA-09` — Phase 1 Load Smoke (`k6`) & MVP Release Gate Sign-Off Report
| Attribute | Specification |
|---|---|
| **WP ID** | `P1-QA-09` |
| **Title** | Phase 1 Load Smoke (`k6`) & MVP Release Gate Sign-Off Report |
| **Wave** | `W6` |
| **Agent Role** | Performance / Release QA Lead |
| **Dependencies** | `P1-API-11`, `P1-WRK-06`, `P1-MCP-04`, `P1-DB-02`, `P1-APP-20` |
| **Est. Effort** | `L` (1.5d) |
| **Exact Files/Folders Owned** | `tooling/load/k6_p1_map_search_chat.js`, `tooling/load/k6_p1_mcp.js`, `docs/execution/PHASE1_GATE_REPORT.md` |
| **Spec References** | `01 §9.1`, `01 §9.3` (APK `<= 25 MB`, cold start `<= 2.0 s`), `01 §13.2` (Phase 1 Gate), `12 §8.1 (L-01..L-05)` |
| **Verification Command & Acceptance Criteria** | **Cmd:** `k6 run tooling/load/k6_p1_map_search_chat.js && k6 run tooling/load/k6_p1_mcp.js && cd app && flutter build apk --release --split-per-abi --flavor prod --dart-define-from-file=env/prod.json`<br>**AC:** Passes `01 §9.1` p95 latency targets at `2×` launch load (`map <= 250ms`, `search <= 300ms`, `detail <= 180ms`, `mcp <= 350ms`); verifies split-ABI release APK `<= 25 MB`; records full `01 §13.2` gate evidence in `PHASE1_GATE_REPORT.md`. |

---

---

## 5. Phase 2 Work Package Catalog — AI, Trust, MCP Writes & Boosts (Waves `W7`–`W8`, 38 WPs)

> **Execution Grouping:** Wave `W7` executes as `W7a` (Contracts, DB Vectors/SQL, Domain Machines/Services, Gemini Intelligence) followed by `W7b` (Phase 2 APIs, Workers, OAuth 2.1, Full 33 MCP Tools/Resources/Prompts). Wave `W8` executes as `W8a` (Flutter P2 Features + Contract Freeze) followed by `W8b` (Concurrency, AI/MCP Evals, Prompt-Injection Red-Team, Patrol & Load Gate `G2`).

### Wave `W7` — Phase 2 Contracts, Vector/Geo SQL, Gemini Intelligence, Backend APIs, Workers & Full MCP (20 WPs)

| WP ID | Title | Sub-Wave | Agent Role | Dependencies | Est. Effort | Exact Files/Folders Owned | Spec References | Verification Command & Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| `P2-CNTR-01` | Phase 2 Contract DTOs (Offers, Q&A, FairPrice, Heatmap, AI Draft/Chat, Video, Boosts, OAuth, AgentAction) | `W7a` | Contracts Engineer | `P1-CNTR-02` | `L` | `packages/contracts/src/dto/{offers,questions,intel,ai,boosts,oauth,agentActions}.ts`, `src/enums.ts` (if P2 extensions approved) | `04 §2.4–2.13`, `05 §5–7` | `pnpm --filter @sellox/contracts build && pnpm --filter @sellox/contracts test` — validates all Phase 2 Zod DTOs, SSE assistant chunks, and MCP tool I/O schemas. |
| `P2-DB-01` | Phase 2 Raw-SQL Helpers (`Q2` Polygon, `Q4` Hybrid RRF Vector, `Q5` IQR Peers, `Q6` Hex Heatmap, `Q10b` pHash Bands) | `W7a` | Database / PostGIS+Vector Engineer | `P1-DB-01`, `P2-CNTR-01` | `XL` | `packages/db/src/queries/{polygonSearch,hybridRrfSearch,pricePeers,heatmapGrid,phashDupes}.ts` | `03 §6 (Q2, Q4, Q5, Q6, Q10b)`, `02 ADR-010` | `pnpm --filter @sellox/db test` — passes `SP-07` (`>= 5`/`>= 3` k-anonymity), RRF `k=60` vector+FTS+trigram fusion, and Hamming `<= 8` bit-count queries. |
| `P2-DOM-01` | Phase 2 Pure State Machines & Guards (`offer`, `agentAction`, `boost`, `aiDraft`, `question`, `riskScoring`) | `W7a` | Domain Engineer | `P1-DOM-01`, `P2-CNTR-01` | `XL` | `packages/domain/src/{machines/{offer,agentAction,boost,aiDraft,question}Machine.ts,guards/{offerGuards,agentDigest,riskScoring}.ts}` | `10 §5–7`, `10 §14`, `10 §18`, `11 §6–7` | `pnpm --filter @sellox/domain test:cov` — `>= 90%` branch coverage; self-accept blocked, `48h` offer expiry, SHA-256 `payloadDigest` mismatch -> `FAILED`, `<= 2` promoted/page cap. |
| `P2-DOM-02` | Phase 2 Transactional Services (`offerService`, `agentActionService`, `fairPriceService`, `boostService`) | `W7a` | Domain Services Engineer | `P2-DB-01`, `P2-DOM-01` | `L` | `packages/domain/src/services/{offer,agentAction,fairPrice,boost}Service.ts` | `10 §7.4`, `10 §14.4`, `10 §18.4`, `10 §20.3` | `pnpm --filter @sellox/domain test` — enforces `FOR UPDATE` + `uq_offers_one_accepted_per_listing`, `AgentAction` CAS `PENDING -> EXECUTING -> EXECUTED`, and idempotent payment activation. |
| `P2-INT-01` | Gemini Multimodal AI Listing Draft (`draftListingFromPhotos` + Quality Warnings + Mock Fixtures) | `W7a` | AI / Multimodal Engineer | `P0-INT-01`, `P2-CNTR-01` | `L` | `packages/intelligence/src/gemini/draftProvider.ts`, `prompts.ts`, `schemas.ts`, `mock/draftFixtures.ts` | `01 US-07.04–07.05`, `11 §1.2–1.3`, `11 §2` | `pnpm --filter @sellox/intelligence test` — returns bilingual `title`/`description`, schema-valid `attributes`, confidence map, `qualityWarnings`, and `<= 8s` p95. |
| `P2-INT-02` | Gemini LLM NL Parser, 768-dim Text/Image Embeddings & Prohibited/Scam Classifier | `W7a` | AI / Search & Safety Engineer | `P1-INT-01`, `P2-CNTR-01` | `L` | `packages/intelligence/src/gemini/{nlParser,embedder,safetyClassifier}.ts`, `GeminiIntelligenceProvider.ts` | `11 §1.2`, `11 §3`, `11 §6–7` | `pnpm --filter @sellox/intelligence test` — generates normalized `768`-dim vectors, LLM NL parse w/ regex fallback on 503/timeout, and bilingual scam/prohibited classifier. |
| `P2-API-01` | API Structured Offers, Exchange Proposals & Masked Voice Calls | `W7b` | Backend API Engineer | `P2-DOM-02`, `P1-API-09` | `L` | `api/src/modules/offers/*`, `api/src/modules/conversations/maskedCall.ts` | `00 §7`, `01 US-09.02–09.03`, `04 §2.7` | `pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit` — `POST .../offers`, `/accept`, `/decline`, `/counter`, `/withdraw`, and `POST .../call` (`MASKED_CALL_PROVIDER`). |
| `P2-API-02` | API Fair-Price Insight/Estimate, Price History/Trend & Heatmap Endpoints | `W7b` | Backend Intelligence API Engineer | `P2-DB-01`, `P2-DOM-02`, `P1-API-04` | `L` | `api/src/modules/intel/{priceEstimate,priceTrend}.ts`, `api/src/modules/map/heatmap.ts`, `api/src/modules/listings/priceInsight.ts` | `00 §7`, `01 US-03.05`, `US-06.03`, `US-17.02–17.03`, `04 §2.4–2.5` | `pnpm --filter @sellox/api build` — exposes `/v1/intel/price-estimate`, `/price-trend`, `/v1/map/heatmap` (k-anonymous cells), `/v1/listings/:id/price-insight`, and full `/price-history`. |
| `P2-API-03` | API AI Listing Draft, Visual Image Search & In-App Assistant SSE (`POST /v1/ai/chat`) | `W7b` | Backend AI API Engineer | `P2-INT-01`, `P2-INT-02`, `P1-API-05` | `L` | `api/src/modules/ai/{listingDraft,jobs,chat}.ts`, `api/src/modules/search/image.ts` | `00 §7`, `01 US-05.04`, `US-07.04`, `EP-15`, `04 §2.4`, `04 §2.10` | `pnpm --filter @sellox/api build` — async `202` draft job + polling, `POST /v1/search/image` (`415` on non-image), and `POST /v1/ai/chat` streaming SSE backed by MCP tools. |
| `P2-API-04` | API Public Q&A, Video Media Upload & Polygon Saved Searches | `W7b` | Backend API Engineer | `P2-DOM-01`, `P1-API-01`, `P1-API-06` | `M` | `api/src/modules/questions/*`, `api/src/modules/media/videoPolicy.ts`, `api/src/modules/saved-searches/polygon.ts` | `00 §7`, `01 US-06.04`, `US-08.03`, `US-10.03`, `04 §2.5–2.6`, `04 §2.8` | `pnpm --filter @sellox/api build` — `GET/POST .../questions`, `POST /v1/questions/:id/answer` (owner only), `1` video `<= 60s / 100 MB` validation, and GeoJSON polygon saved searches. |
| `P2-API-05` | API Agent Action Inbox (`/v1/agent-actions/*`) & Internal MCP Write Bridge (`/internal/mcp/*`) | `W7b` | Backend HITL API Engineer | `P2-DOM-02`, `P1-API-03` | `L` | `api/src/modules/agent-actions/*`, `api/src/modules/internal/mcp.routes.ts` | `00 §7`, `01 EP-16`, `04 §2.12`, `05 §3.4`, `05 §6` | `pnpm --filter @sellox/api build` — inbox list/detail/approve (editable fields + digest check)/reject + internal `/internal/mcp/{drafts,saved-searches,watchlist,agent-actions,elicited-*}` endpoints. |
| `P2-API-06` | API Boost Plans, Checkout & Signed Payment Webhook + Pro Tier Activation | `W7b` | Backend Payments API Engineer | `P2-DOM-02`, `P1-API-04` | `L` | `api/src/modules/boosts/*`, `api/src/modules/payments/webhook.ts`, `api/src/modules/me/boosts.ts` | `00 §7`, `00 §1 (D-17)`, `01 EP-20`, `04 §2.13`, `12 §10 #4` | `pnpm --filter @sellox/api build` — raw-body `crypto.timingSafeEqual` HMAC check (`401` on tamper), idempotent `payment_webhook_events`, `BOOST_3D`/`BOOST_7D`/`TOP_7D`, Pro `200` listings & `10k` MCP quota upgrade. |
| `P2-WRK-01` | Workers AI Embedding (`listing.embed`) & Photo Draft (`ai.listing_draft`) | `W7b` | Backend Workers Engineer | `P2-INT-01`, `P2-INT-02`, `P1-WRK-01` | `L` | `workers/src/processors/{listingEmbed,aiListingDraft}.ts` | `00 §10`, `04 §5.2–5.3`, `11 §2`, `11 §3.3` | `pnpm --filter @sellox/workers build` — generates 768-dim `text_vec` + `image_vec` on publish/update and runs async Vision+LLM `ai.listing_draft` with Socket/push notification. |
| `P2-WRK-02` | Workers Fair-Price Valuation (`listing.price_eval`) & Nightly Aggregator (`intel.aggregate`) | `W7b` | Backend Workers Engineer | `P2-DB-01`, `P2-DOM-02`, `P1-WRK-01` | `L` | `workers/src/processors/{listingPriceEval,intelAggregate}.ts`, `workers/src/schedulers/intelScheduler.ts` | `00 §10`, `04 §5.2–5.3`, `11 §4–5` | `pnpm --filter @sellox/workers build` — computes P25–P75 & `PriceVerdict` (`UNKNOWN` if `< 5` peers); nightly `02:00 IST` computes `MarketSegmentStat` trends and pre-warms k-anon heatmaps. |
| `P2-WRK-03` | Workers Automated Listing Risk Scan (`listing.risk_scan` P2: pHash, Price Anomaly, Relist, Prohibited) | `W7b` | Backend Trust Workers Engineer | `P2-DB-01`, `P2-INT-02`, `P1-WRK-05` | `L` | `workers/src/processors/listingRiskScan.ts` (P2 upgrade), `workers/src/lib/videoProcess.ts` | `00 §10`, `01 US-18.03`, `11 §6` | `pnpm --filter @sellox/workers build` — Hamming `<= 6` cross-seller pHash dupe detection, `< 35%` price anomaly, `>= 3` relist spam, AI prohibited check, auto-hold `>= 80` to `PENDING_REVIEW` + video transcode/EXIF strip. |
| `P2-WRK-04` | Workers Chat Scam Shield (`chat.risk_scan` QR/UPI/Advance/OTP/Links/Mass Msg) | `W7b` | Backend Safety Workers Engineer | `P2-INT-02`, `P1-WRK-01` | `L` | `workers/src/processors/chatRiskScan.ts` | `00 §10`, `01 US-18.04`, `11 §7` | `pnpm --filter @sellox/workers build` — scans `en`/`ml`/Manglish text & QR/UPI images `< 500 ms`, appends localized `SYSTEM` warning card (`message:new`) + `SAFETY_ALERT` push without blocking chat delivery. |
| `P2-WRK-05` | Workers Offer Expiry (`48h`), Agent Action Expiry (`24h`), Weekly Digest & Quiet Hours Deferral | `W7b` | Backend Workers Engineer | `P2-DOM-02`, `P1-WRK-03`, `P1-WRK-04` | `M` | `workers/src/processors/{offerExpire,agentActionsExpire}.ts`, `workers/src/schedulers/p2Schedulers.ts`, quiet-hours update in `notificationsPush.ts` | `00 §10`, `01 US-10.03`, `US-11.03`, `US-16.02`, `04 §5.2` | `pnpm --filter @sellox/workers build` — `offer.expire` (`48h`), `agent_actions.expire` (`*/15` min for `> 24h` PENDING), Monday `08:00 IST` `WEEKLY` digest, and quiet-hours delay until `07:00 IST` (always bypassing for `SAFETY_ALERT`). |
| `P2-MCP-01` | MCP OAuth 2.1 + PKCE (`S256`), Dynamic Client Registration, Consent & Token Revocation | `W7b` | MCP Security & Auth Engineer | `P1-MCP-01`, `P2-CNTR-01` | `XL` | `mcp/src/oauth/{metadata,dcr,authorize,token,revoke}.ts`, `api/src/modules/ai-connect/mcpClients.ts` | `00 §1 (D-13)`, `01 US-14.03`, `05 §2.2`, `05 §3.1` | `pnpm --filter @sellox/mcp build && pnpm --filter @sellox/api build` — RFC 9728/8414 metadata, DCR redirect guard, mandatory `S256` (rejects `plain`), single-use auth code + `OAuthRefreshToken` reuse family revocation. |
| `P2-MCP-02` | MCP Remaining 15 Read/Analysis Tools, 4 Resources & 5 Prompts | `W7b` | MCP Platform Engineer | `P1-MCP-04`, `P2-DB-01`, `P2-INT-02` | `XL` | `mcp/src/tools/{searchNl,searchArea,findSimilar,exportResults,batch,priceHistory,sellerProfile,intelTools}.ts`, `mcp/src/resources/*`, `mcp/src/prompts/*` | `00 §11`, `01 US-14.04`, `05 §1.3`, `05 §5.1–5.3`, `05 §7` | `pnpm --filter @sellox/mcp build` — implements `search_listings_nl`, `search_in_area`, `find_similar` (w/ SSRF guard), `export_results` (`200`/`1000` caps + CSV `=` escape), `estimate_price`, `price_trend`, `area_heatmap`, `assess_listing_risk`, `rank_best_value`, 4 `sellox://` URIs, and 5 prompts. |
| `P2-MCP-03` | MCP 9 Write/HITL Tools, Internal Bridge Client & Native MCP Elicitation | `W7b` | MCP HITL Engineer | `P1-MCP-04`, `P2-API-05` | `L` | `mcp/src/bridge/internalClient.ts`, `mcp/src/elicitation/*`, `mcp/src/tools/{draft,publish,update,markSold,renew,saveSearch,listSaved,watch,offer,askQuestion,conversations,messages,actionStatus}.ts` | `00 §1 (D-14)`, `00 §11`, `01 US-14.05`, `05 §3.4`, `05 §5.4–5.7`, `05 §6` | `pnpm --filter @sellox/mcp build` — direct low-risk writes (`create_listing_draft`, `save_search`, `watch_listing`), HITL `APPROVAL_REQUIRED` (`isError: false`) on 6 public writes, optional `elicitation/create` fast-path, `get_conversations`/`get_messages`/`get_action_status`. |

### Wave `W8` — Phase 2 Flutter UI, Contract Freeze, AI/MCP Evals, Concurrency & Security Gate (18 WPs)

| WP ID | Title | Sub-Wave | Agent Role | Dependencies | Est. Effort | Exact Files/Folders Owned | Spec References | Verification Command & Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| `P2-CNTR-02` | Phase 2 OpenAPI & Dart Contract Freeze + `oasdiff` Backward-Compat Check | `W8a` | Contracts Engineer | `P2-API-01`..`06`, `P2-CNTR-01` | `M` | `packages/contracts/openapi.json`, `app/lib/core/api/generated/**` | `04 §7`, `12 §4` | `pnpm --filter @sellox/api openapi:generate && pnpm --filter @sellox/contracts codegen:dart && oasdiff breaking origin/main packages/contracts/openapi.json --fail-on ERR` — zero breaking `/v1` regressions and zero git drift. |
| `P2-APP-01` | Flutter Fair-Price Pin Colors/Icons, Heatmap Overlay & Lasso Draw-to-Search | `W8a` | Flutter Map Feature Engineer | `P1-APP-08`, `P2-CNTR-02` | `L` | `app/lib/features/explore/**` (P2 layers/lasso) + `app/lib/core/widgets/sx_fair_price_badge.dart` | `01 US-03.05–03.06`, `06 §5`, `08 §5` | `cd app && flutter analyze lib/features/explore && flutter test test/unit/features/explore_test.dart` — color+icon pins (`GOOD`/`FAIR`/`HIGH`), ₹/cent heatmap choropleth + legend, lasso polygon draw -> `polygon` param + `"Save this area"`. |
| `P2-APP-02` | Flutter `best_value` Sort, Discovery Rails, Visual Image Search & Voice Search | `W8a` | Flutter Search/Browse Engineer | `P1-APP-09`, `P1-APP-10`, `P2-CNTR-02` | `L` | `app/lib/features/browse/**`, `app/lib/features/search/**` (`/search/image` + mic) | `01 US-04.03`, `US-05.03–05.05`, `08 §6–7` | `cd app && flutter analyze lib/features/browse lib/features/search` — `best_value` sort, `"Recently viewed"`/`"Because you saved"` rails (`/v1/feed`), camera visual search (`/search/image`), and `en`/`ml` voice input. |
| `P2-APP-03` | Flutter Listing Detail P2 Blocks (Fair-Price Gauge, History, Risk Banner, Public Q&A, Ask AI) | `W8a` | Flutter Feature Engineer | `P1-APP-12`, `P2-CNTR-02` | `L` | `app/lib/features/listing/**` | `01 US-06.03–06.04`, `06 §6.3`, `08 §8` | `cd app && flutter analyze lib/features/listing && flutter test test/unit/features/listing_test.dart` — P25–P75 range bar + `"Why?"` drawer, collapsible price/relist timeline, non-dismissible RiskSignal banner, Q&A thread + `"Ask AI"` handoff. |
| `P2-APP-04` | Flutter Sell AI Photo Draft Auto-Fill, Voice Description, Short Video & Quality Warnings | `W8a` | Flutter Sell Feature Engineer | `P1-APP-15`, `P2-CNTR-02` | `L` | `app/lib/features/sell/**` | `01 US-07.04–07.05`, `US-08.03`, `09 §1` | `cd app && flutter analyze lib/features/sell && flutter test test/unit/features/sell_test.dart` — `"Auto-fill with AI"` async `AiJob` polling + `"AI suggested"` chips, graceful manual fallback on timeout, voice description, 1 video (`<= 60s`), pre-publish quality/price hints. |
| `P2-APP-05` | Flutter Structured Offers, Exchange Notes, Masked Voice Calls & Chat Scam Shield | `W8a` | Flutter Deals Feature Engineer | `P1-APP-16`, `P2-CNTR-02` | `L` | `app/lib/features/deals/**` | `01 US-09.02–09.03`, `US-18.04`, `06 §6.5`, `09 §2–3` | `cd app && flutter analyze lib/features/deals && flutter test test/unit/features/deals_test.dart` — inline Offer cards (Send/Counter/Accept/Decline/Withdraw + 48h expiry), Masked Call `tel:` bridge + chat-only toggle, and `SxChatScamBanner` on `SYSTEM` risk messages. |
| `P2-APP-06` | Flutter In-App AI Assistant (`/assistant`) & Inline Action Handoff Cards | `W8a` | Flutter AI Feature Engineer | `P1-APP-20`, `P2-CNTR-02` | `L` | `app/lib/features/assistant/**` | `00 §12` (`/assistant`), `01 EP-15`, `07 §11 #1`, `08 §12` | `cd app && flutter analyze lib/features/assistant` — mode/location/locale-aware SSE chat client calling `POST /v1/ai/chat`, renders mini listing cards, listing-scoped `"Ask AI"` prompts, and inline confirmation cards for `send_offer`/`ask_seller_question`. |
| `P2-APP-07` | Flutter Agent Action Inbox (`/inbox/agent-actions`) Approve/Edit/Reject & Countdown | `W8a` | Flutter HITL Feature Engineer | `P1-APP-20`, `P1-APP-04`, `P2-CNTR-02` | `L` | `app/lib/features/agent_actions/**` | `00 §12` (`/inbox/agent-actions`), `01 EP-16`, `09 §4` | `cd app && flutter analyze lib/features/agent_actions` — realtime `agent_action:new`/`updated` badges on Deals tab, diff view + `24h` countdown, edit-before-approve (`amountInr`/`priceInr`), stale-state warning on `409`/digest mismatch. |
| `P2-APP-08` | Flutter Polygon Saved Searches, Price-Drop Alerts, Quiet Hours & Low-Data Mode | `W8a` | Flutter Feature Engineer | `P1-APP-18`, `P1-APP-19`, `P1-APP-07`, `P2-CNTR-02` | `M` | `app/lib/features/{saved,alerts,settings}/**` (P2 additions) | `01 US-08.03`, `US-10.03`, `US-11.03`, `09 §7–8`, `09 §11` | `cd app && flutter analyze lib/features/saved lib/features/alerts lib/features/settings` — polygon mini-map thumbnails, `WEEKLY` alerts, overnight IST quiet-hours picker (bypassed by `SAFETY_ALERT`), Low-Data `thumb_320` toggle. |
| `P2-APP-09` | Flutter OAuth Connected Clients, Write Scopes (`/me/ai`) & Boost Checkout / Price Nudges (`/me/listings`) | `W8a` | Flutter Feature Engineer | `P1-APP-05`, `P1-APP-17`, `P2-CNTR-02` | `L` | `app/lib/features/{ai_connect,me}/**` (P2 additions) + `app/lib/core/router/app_router.dart` (`/assistant`, `/inbox/agent-actions`, `/search/image`) | `01 US-13.02`, `US-14.03`, `EP-20`, `09 §6`, `09 §9` | `cd app && flutter analyze lib/features/ai_connect lib/features/me lib/core/router` — Connected OAuth clients + Disconnect + write scopes on `/me/ai`; Boost checkout + `"Promoted"` badge (`<= 2`/page) + seller price-drop nudges on `/me/listings`. |
| `P2-APP-10` | Phase 2 Bilingual (`en`/`ml`) ARB Extensions & `flutter gen-l10n` Sync | `W8a` | Flutter i18n Engineer | `P2-APP-01`..`P2-APP-09` | `S` | `app/lib/core/l10n/arb/app_{en,ml}.arb`, `app/lib/core/l10n/generated/**` | `01 US-21.01`, `07 §10.1` | `cd app && flutter gen-l10n && flutter test test/unit/core/l10n_arb_parity_test.dart` — 100% `en`/`ml` ARB parity for Offers, Fair-Price, Assistant, Agent Actions, Boosts, and Scam warnings. |
| `P2-QA-01` | Phase 2 Concurrency Race Suite (`RC-01`, `RC-02`, `RC-04`, `RC-06`) | `W8b` | Backend Reliability Engineer | `P2-API-01`, `P2-API-05`, `P2-API-06`, `P2-WRK-05` | `L` | `api/test/concurrency/p2_races.test.ts` | `12 §5.2 (RC-01, RC-02, RC-04, RC-06)` | `pnpm --filter @sellox/api test test/concurrency/p2_races.test.ts` — concurrent dual-offer accept (`uq_offers_one_accepted_per_listing`), `AgentAction` approve vs 15m expiry + double-approve, accept vs withdraw, and 5× payment webhook replay + sold-before-capture refund. |
| `P2-QA-02` | Phase 2 API & Workers Integration Suite (Offers, Masked Call, Boosts, Price Eval, Video, Quiet Hours) | `W8b` | Backend QA Engineer | `P2-API-01`..`06`, `P2-WRK-01`..`05` | `XL` | `api/test/integration/p2_*.test.ts`, `workers/test/integration/p2_*.test.ts` | `12 §2`, `12 §6 (J-08, J-10, J-11, J-14, J-16, J-17, J-18)` | `pnpm --filter @sellox/api test:cov && pnpm --filter @sellox/workers test:cov` — covers all P2 endpoints & workers (`>= 80%` cov), video limits, quiet-hours `22:30 -> 07:00 IST` deferral, and `<= 2` promoted cap. |
| `P2-QA-03` | Intelligence Evals — NL Parse (`>= 90%`), Fair-Price MAPE (`<= 15%`), AI Draft (`>= 70%`), Scam & pHash (`>= 90%`) | `W8b` | AI Eval Engineer | `P2-INT-01`, `P2-INT-02`, `P2-WRK-02`..`04` | `XL` | `packages/intelligence/test/evals/p2_*.test.ts` | `01 §11.2`, `01 §13.3`, `12 §7` | `pnpm --filter @sellox/intelligence test:cov` — passes NL `>= 90%` F1, 200-listing Fair-Price MAPE `<= 15%` (`100% UNKNOWN` `< 5` comps), 30-item AI Draft `>= 70%` accuracy / `<= 8s`, 40 augmented pHash dupes `>= 90%`, and 80 chat scam recall `>= 90%` (`FPR < 3%`). |
| `P2-QA-04` | MCP 28-Prompt Tool-Selection Eval, 33-Tool `fast-check` Fuzzing & OAuth 2.1 Security Suite | `W8b` | MCP QA Engineer | `P2-MCP-01`, `P2-MCP-02`, `P2-MCP-03` | `L` | `mcp/test/evals/tool_selection_28.test.ts`, `mcp/test/contracts/fuzz_33.test.ts`, `mcp/test/oauth/*.test.ts` | `05 §10.1–10.3`, `12 §2`, `12 §7` | `pnpm --filter @sellox/mcp test:cov` — `>= 95%` 28-prompt tool selection, `fast-check` boundary fuzzing across all 33 tools, PKCE `plain` rejection, auth-code replay token revocation, and `>= 85%` coverage. |
| `P2-SEC-01` | MCP 8 Indirect Prompt-Injection Red-Team Suite & SSRF / Payment Webhook HMAC Security | `W8b` | Security Engineer | `P2-MCP-03`, `P2-API-06`, `P2-API-03` | `L` | `mcp/test/security/red_team_injection.test.ts`, `api/test/security/p2_webhooks_ssrf.test.ts` | `05 §10.5` (8 red-team cases), `11 §9`, `12 §6 (J-15)`, `12 §8.2` | `pnpm --filter @sellox/mcp test test/security/red_team_injection.test.ts && pnpm --filter @sellox/api test test/security/p2_webhooks_ssrf.test.ts` — `100%` defense across all 8 adversarial injection cases, `169.254.169.254` SSRF block, and tampered Razorpay signature `401`. |
| `P2-QA-05` | Flutter Phase 2 Golden Matrix & Patrol E2E (`J-04`, `J-05`, `J-08`, `J-10`, `J-11`, `J-14`, `J-16`, `J-18`) | `W8b` | Mobile QA & E2E Engineer | `P2-APP-01`..`P2-APP-10` | `XL` | `app/test/goldens/p2_*.dart`, `app/integration_test/p2_*.dart` | `01 §13.3`, `12 §6`, `12 §8.3` | `cd app && flutter test test/goldens/ && flutter test integration_test/` — validates Offer/AgentAction/ScamBanner goldens (`en`/`ml`, light/dark, `2.0x`) + full P2 Patrol flows. |
| `P2-QA-06` | Phase 2 Load Test (`L-01`..`L-04` at 50k Listings) & Phase 2 Release Gate (`G2`) Sign-Off | `W8b` | Performance / Release Lead | `P2-QA-01`..`P2-QA-05`, `P2-SEC-01` | `L` | `tooling/load/k6_p2_full.js`, `docs/execution/PHASE2_GATE_REPORT.md` | `01 §9.1`, `01 §9.6`, `01 §13.3`, `12 §8.1` | `k6 run tooling/load/k6_p2_full.js` — satisfies `L-01`..`L-04` SLAs at 50k listings (`200 RPS` map, `100 RPS` search, `5k` sockets, `50 RPS` MCP) and records Gate `G2` evidence. |

---

## 6. Phase 3 & Phase 4 Work Package Catalog (Waves `W9`–`W12`, 29 WPs)

### Phase 3 — Deals, Visits/Reviews, P3 Modes, Next.js Admin Console & Kochi Scale (Waves `W9`–`W10`, 20 WPs)

| WP ID | Title | Wave | Agent Role | Dependencies | Est. Effort | Exact Files/Folders Owned | Spec References | Verification Command & Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| `P3-CNTR-01` | Phase 3 Contract Extensions (`fashion`, `hobbies`, `pets`, `commercial`, `free` + Visits, Reviews, Appeals, Batch Drafts, Per-Client Policy) | `W9` | Contracts Engineer | `P2-CNTR-02` | `L` | `packages/contracts/src/dto/{visits,reviews,appeals,p3Modes}.ts`, `openapi.json`, `app/lib/core/api/generated/**` | `00 §4.1`, `01 §8.3`, `01 §18 (PCC-04/05)`, `04 §2.7–2.14` | `pnpm --filter @sellox/contracts build && pnpm --filter @sellox/contracts codegen:dart && oasdiff breaking ...` — adds all 5 P3 mode schemas & P3 endpoints cleanly. |
| `P3-DB-01` | Kochi/Ernakulam Gazetteer, `SafeMeetSpot` Seeds & 250k-Scale Cluster Tile Optimization | `W9` | Database / Spatial Engineer | `P2-DB-01`, `P3-CNTR-01` | `L` | `packages/db/prisma/seed_kochi.ts`, `packages/db/src/queries/{visits,reviews,clusterTiles}.ts` | `01 §3` (Kochi), `01 §9.6` (250k listings), `01 §13.4` (`>= 500` Kochi listings), `03 §9` | `DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec tsx prisma/seed_kochi.ts && pnpm --filter @sellox/db test` — seeds Ernakulam localities + `SafeMeetSpot`s + `>= 500` Kochi listings; optimizes `250k` HNSW/cluster queries `< 250 ms`. |
| `P3-DOM-01` | Visit, Review, Moderation Appeal & Per-Client MCP Policy Machines & Services | `W9` | Domain Engineer | `P2-DOM-02`, `P3-CNTR-01` | `L` | `packages/domain/src/{machines/{visit,review,appeal}Machine.ts,guards/reviewGuards.ts,services/{visit,appeal}Service.ts}` | `10 §8`, `10 §13`, `10 §16`, `10 §19` | `pnpm --filter @sellox/domain test:cov` — visit turn-taking + `exactLocationRevealed` on `CONFIRMED`, 14d review + 48h edit + 1/conversation, and strict **4-eyes** appeal enforcement (`reviewerId !== originalModeratorId`). |
| `P3-INT-01` | Auto-Answer Seller Q&A Guardrails & `pets` Wildlife/Prohibited Screening Classifier | `W9` | AI / Safety Engineer | `P2-INT-02`, `P3-CNTR-01` | `L` | `packages/intelligence/src/{agents/autoAnswer.ts,parsers/wildlifePolicy.ts}` | `01 US-06.05`, `01 §8.3` (`pets`), `01 §12.2`, `01 §13.4` | `pnpm --filter @sellox/intelligence test` — answers factual Q&A strictly from listing attributes (routes price/unknown to human seller); blocks protected Wildlife Act species & `< 8 wks` pets with `100%` test accuracy. |
| `P3-API-01` | API Visits, `SafeMeetSpot` Suggestions & Post-Deal Verified Reviews | `W9` | Backend API Engineer | `P3-DOM-01`, `P2-API-01` | `L` | `api/src/modules/visits/*`, `api/src/modules/reviews/*` | `00 §7`, `01 US-09.04–09.05`, `US-12.04`, `04 §2.7–2.8` | `pnpm --filter @sellox/api build` — visit propose/confirm/reschedule/cancel/complete + `GET /v1/safe-meet-spots` + `POST /v1/conversations/:id/review` (`COMPLETED` gate + atomic `ratingAvg` recompute). |
| `P3-API-02` | API Seller Funnel Analytics, Pro 200-Cap, Batch Drafts, Appeals & `GOVT_ID` KYC | `W9` | Backend API Engineer | `P3-DOM-01`, `P2-API-06` | `L` | `api/src/modules/{me/analytics.ts,me/appeals.ts,listings/batchDraft.ts,verifications/govtId.ts}` | `01 US-07.06`, `US-12.03`, `US-13.03`, `04 §2.5`, `04 §2.9`, `10 §12.4` | `pnpm --filter @sellox/api build` — 7d/30d/90d `ListingStatsDaily` funnel, `200` active Pro quota, `<= 50` batch drafts, 7d appeals, and tokenized `GOVT_ID` KYC w/ duplicate `providerRef` `409` guard. |
| `P3-API-03` | API Full Admin Workbench, Appeals (4-Eyes), Geography/Schema Editor & MCP Governance | `W9` | Backend Admin API Engineer | `P3-DOM-01`, `P1-API-10` | `L` | `api/src/modules/admin/{appeals,geography,schemas,mcpUsage}.ts` | `00 §7`, `01 EP-19`, `04 §2.14`, `09 §12.5` | `pnpm --filter @sellox/api build` — implements `GET /v1/admin/appeals`, `POST .../decide` (4-eyes + `ADMIN`-only Tier 4 overturn), `PATCH /v1/admin/localities/:id`, `PATCH /v1/admin/categories/:key/schema` (version bump + Redis bust), `GET /v1/admin/mcp-usage`, `DELETE /v1/admin/api-tokens/:id`. |
| `P3-WRK-01` | Workers Visit Reminder (`-2h`), Auto-Answer Q&A Agent & Scheduled KYC/Account Purge | `W9` | Backend Workers Engineer | `P3-DOM-01`, `P3-INT-01`, `P2-WRK-05` | `M` | `workers/src/processors/{visitReminder,autoAnswerQa,kycRetention}.ts` | `01 US-06.05`, `US-09.04`, `04 §6` (`VISIT_REMINDER`) | `pnpm --filter @sellox/workers build` — schedules/delivers `-2h` `VISIT_REMINDER` push, triggers auto-answer Q&A when seller enabled, and enforces DPDP KYC retention windows. |
| `P3-MCP-01` | MCP `send_message`, Batch `create_listing_draft` (`<= 50`) & Per-Client Approval Policies | `W9` | MCP Platform Engineer | `P2-MCP-03`, `P3-CNTR-01` | `M` | `mcp/src/tools/sendMessage.ts`, `mcp/src/auth/clientPolicy.ts`, `api/src/modules/ai-connect/clientPolicies.ts` | `01 US-14.06`, `01 §18 (PCC-05)`, `05 §1.2`, `05 §3.2`, `05 §11 #4` | `pnpm --filter @sellox/mcp build` — enforces `OAuthConsent` per-client rules (`NEVER_ALLOW` rejects `403` without `AgentAction`), supports `send_message` HITL, and batch draft array (`<= 50`). |
| `P3-ADM-01` | Next.js 15 Admin Console Core Shell, Auth Guard & Platform KPI Overview (`admin/`) | `W9` | Frontend Admin Engineer | `P3-API-03`, `P3-CNTR-01` | `L` | `admin/package.json`, `tsconfig.json`, `next.config.ts`, `src/app/{layout,page,login/page}.tsx`, `src/lib/apiClient.ts` | `00 §1 (D-10)`, `00 §3` (port `4300`), `02 §3` (no direct DB/Redis), `09 §12` | `pnpm --filter @sellox/admin build && pnpm --filter @sellox/admin lint` — Next.js 15 App Router console enforcing `MODERATOR`/`ADMIN` RBAC, KPI cards, live SLA ticker, and mode supply chart. |
| `P3-ADM-02` | Admin Console Moderation Queue & `pHash` Duplicate-Photo Cluster Workbench | `W9` | Frontend Admin Engineer | `P3-ADM-01` | `L` | `admin/src/app/queue/**`, `admin/src/components/moderation/*` | `01 US-19.01`, `09 §12.3–12.4` (`/queue`) | `pnpm --filter @sellox/admin build` — prioritized `Q10a` queue, side-by-side `Q10b` pHash Hamming `<= 8` diff cards, reason-coded one-click moderate modal (`APPROVE`/`REJECT`/`REMOVE`/`RESTORE`), and Tier 1–4 suspend flow. |
| `P3-ADM-03` | Admin Console Appeals (4-Eyes) & Geography/Polygon Service Boundary Editor | `W10` | Frontend Admin Engineer | `P3-ADM-01` | `L` | `admin/src/app/appeals/**`, `admin/src/app/geography/**` | `01 US-19.01`, `09 §12.4 #3–4` (`/appeals`, `/geography`) | `pnpm --filter @sellox/admin build` — disables appeal controls if `originalModeratorId === actorId`, gates Tier 4 overturns to `ADMIN`, and provides Leaflet/MapLibre polygon editor to activate Kochi. |
| `P3-ADM-04` | Admin Console Live Category Schema & Mode Editor + MCP Abuse Governance UI | `W10` | Frontend Admin Engineer | `P3-ADM-01` | `L` | `admin/src/app/schemas/**`, `admin/src/app/mcp/**` | `01 US-19.02–19.03`, `09 §12.4 #4–5` (`/schemas`, `/mcp`) | `pnpm --filter @sellox/admin build` — live Zod-validated JSON schema editor incrementing `schemaVersion` for P3 modes (`fashion`..`free`), plus `SUSPICIOUS_MCP_SCRAPING` alert table & emergency token revoke button. |
| `P3-APP-01` | Flutter Visit Scheduling, `SafeMeetSpot` Layer, `.ics` Export, Trip Share & Deal Timeline | `W10` | Flutter Deals/Map Engineer | `P3-API-01`, `P3-CNTR-01` | `L` | `app/lib/features/{deals,explore}/**` (P3 visits/timeline/safe-spots) | `01 US-03.07`, `US-09.04–09.05`, `08 §5`, `09 §2–3` | `cd app && flutter analyze lib/features/deals lib/features/explore` — proposes/confirms visits at `SafeMeetSpot`s, exports `.ics` + shareable safety trip card, renders 5-stage `DealStage` timeline. |
| `P3-APP-02` | Flutter Post-Deal Reviews, `GOVT_ID` KYC Flow & Seller Funnel Analytics Dashboard | `W10` | Flutter Feature Engineer | `P3-API-01`, `P3-API-02`, `P3-CNTR-01` | `L` | `app/lib/features/{verification,me,seller}/**` (P3 additions) | `01 US-12.03–12.04`, `US-13.03`, `08 §10`, `09 §6`, `09 §10` | `cd app && flutter analyze lib/features/verification lib/features/me lib/features/seller` — `GOVT_ID` KYC session UI + `"ID Verified"` shield, mutual 1–5★ post-deal reviews, and 7d/30d/90d views->saves->chats->offers funnel charts. |
| `P3-APP-03` | Flutter Dealer Batch Draft Review, Per-Client MCP Policies & Partner Inspection Badge | `W10` | Flutter Feature Engineer | `P3-API-02`, `P3-MCP-01`, `P3-CNTR-01` | `M` | `app/lib/features/{me/batch,ai_connect/policies,listing/inspection}/**` | `01 US-06.05`, `US-07.06`, `US-14.06` | `cd app && flutter analyze` — consolidated CSV/MCP batch draft review queue (`<= 50`), per-client `NEVER_ALLOW`/`ALWAYS_ASK` toggles in `/me/ai`, and `"Inspected"` badge on `/listing/:id`. |
| `P3-QA-01` | Phase 3 Modes Rollout Validation (`fashion`, `hobbies`, `pets`, `commercial`, `free`) | `W10` | QA & Safety Engineer | `P3-ADM-04`, `P3-INT-01`, `P3-CNTR-01` | `L` | `api/test/integration/p3_modes.test.ts`, `packages/intelligence/test/evals/pets_wildlife.test.ts` | `01 US-02.04`, `01 §8.3`, `01 §13.4` (`100%` pets block accuracy) | `pnpm --filter @sellox/api test test/integration/p3_modes.test.ts && pnpm --filter @sellox/intelligence test test/evals/pets_wildlife.test.ts` — verifies dynamic rendering of all 5 P3 modes with zero app update and 100% wildlife block accuracy. |
| `P3-QA-02` | Admin Console RBAC, 4-Eyes Appeals & Live Schema Propagation Suite | `W10` | Admin QA Engineer | `P3-ADM-02`, `P3-ADM-03`, `P3-ADM-04` | `M` | `admin/test/**` | `01 §13.4`, `09 §12.8`, `12 §2` (`>= 75%` cov) | `pnpm --filter @sellox/admin test:cov` — verifies `USER -> 403`, `4-eyes` self-appeal block, `ADMIN`-only Tier 4 overturn, live schema propagation to `/v1/categories/:key/schema` & MCP, and token revoke `< 100ms`. |
| `P3-QA-03` | Kochi Expansion Load Test (`5×` P2 Scale = 250k Listings) & End-to-End Patrol (`J-10`, `J-17`) | `W10` | Performance / E2E Lead | `P3-DB-01`, `P3-APP-01`, `P3-APP-02`, `P3-ADM-03` | `XL` | `tooling/load/k6_p3_scale.js`, `app/integration_test/p3_*.dart` | `01 §9.6`, `01 §13.4`, `12 §6 (J-10, J-17)` | `k6 run tooling/load/k6_p3_scale.js && cd app && flutter test integration_test/p3_*` — passes `01 §9.1` p95 SLAs at 250k listings/embeddings + 200 RPS MCP and full visit-to-review & appeal E2E. |
| `P3-SEC-01` | `GOVT_ID` KYC DPDP Audit, `< 4h` Moderation SLA Drill & Phase 3 Gate (`G3`) Sign-Off | `W10` | Security & Compliance Lead | `P3-QA-01`, `P3-QA-02`, `P3-QA-03` | `M` | `docs/execution/PHASE3_GATE_REPORT.md` | `01 §11.2`, `01 §13.4`, `10 §12.4`, `11 §10` | Audit sign-off checklist confirming zero raw Aadhaar/PAN persisted (`maskedTarget` + `providerRef` only), `ADMIN` RBAC isolation, and `< 4h` median moderation SLA verified in staging drill. |

---

### Phase 4 — Platform: Consumer Web App, Public Developer API, Partners & Reservations (Waves `W11`–`W12`, 9 WPs)

| WP ID | Title | Wave | Agent Role | Dependencies | Est. Effort | Exact Files/Folders Owned | Spec References | Verification Command & Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|
| `P4-CNTR-01` | Public Partner REST API, Webhook & Protected Reservation Contract Schemas | `W11` | Contracts Architect | `P3-CNTR-01` | `L` | `packages/contracts/src/dto/{publicApi,partners,reservations}.ts`, `openapi_public.json` | `01 §5 (Phase 4)`, `01 §13.5`, `01 §14 (D-17)` | `pnpm --filter @sellox/contracts build && pnpm --filter @sellox/contracts test` — defines versioned public third-party API contracts, mover/inspector webhooks, and token reservation schemas. |
| `P4-DB-01` | Multi-City Kerala & South India Gazetteer + Partner/Reservation Tables | `W11` | Database Engineer | `P3-DB-01`, `P4-CNTR-01` | `L` | `packages/db/prisma/migrations/0003_p4_platform/*`, `packages/db/prisma/seed_multicity.ts` | `01 §3` (Kozhikode, Thrissur, states), `01 §5` | `DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma migrate deploy && pnpm --filter @sellox/db test` — adds Kozhikode/Thrissur/interstate localities, partner bookings, and reservation hold ledger. |
| `P4-DOM-01` | Protected Reservation / Token Hold & Logistics/Inspection Partner State Machines | `W11` | Domain Architect | `P3-DOM-01`, `P4-CNTR-01` | `L` | `packages/domain/src/{machines/{reservation,partnerOrder}Machine.ts,services/{reservation,partner}Service.ts}` | `00 §1 (D-17)`, `01 §5`, `01 §14 (item 14)` | `pnpm --filter @sellox/domain test:cov` — pure zero-I/O reservation hold expiry, escrow release/refund state machine, and partner SLA status tracking. |
| `P4-API-01` | Public Third-Party REST API Gateway, Developer Keys & Partner Rate Tiers | `W11` | Backend Platform API Engineer | `P4-DB-01`, `P4-CNTR-01`, `P3-API-03` | `L` | `api/src/modules/public-api/*` | `01 §5 (Phase 4)`, `01 §13.5` | `pnpm --filter @sellox/api build && pnpm --filter @sellox/api test test/public_api/` — sandbox/live API key issuance, strict PII/location redaction parity with MCP, and tiered rate limits. |
| `P4-API-02` | Movers & Inspection Partner Integrations + Compliance-Gated Reservation Payments | `W11` | Backend Integrations Engineer | `P4-DOM-01`, `P4-DB-01`, `P2-API-06` | `XL` | `api/src/modules/partners/*`, `api/src/modules/reservations/*` | `00 §1 (D-17)`, `01 §5`, `01 §17 (OQ-7)` | `pnpm --filter @sellox/api build && pnpm --filter @sellox/api test test/reservations_partners/` — feature-flagged behind `RESERVATIONS_COMPLIANCE_APPROVED=true`, webhook-verified mover/inspection booking quotes & status sync. |
| `P4-APP-01` | Consumer Web Marketplace (`web/` SSR/SEO Discovery, Map & Listing Detail) + New Languages | `W11` | Frontend Web Engineer | `P3-CNTR-01`, `P4-CNTR-01` | `XL` | `web/**`, `packages/config/src/i18n/*` (additional regional languages) | `01 §5 (Phase 4)`, `01 §13.5` | `pnpm --filter @sellox/web build && pnpm --filter @sellox/web test` — Next.js SSR/SEO public marketplace web app matching mobile deep links (`https://sellox.app/listing/:id`) and additional Indian locales. |
| `P4-DOCS-01` | Public Developer Portal, Interactive OpenAPI Sandbox & Partner Integration Guides | `W12` | Developer Relations / Tech Writer | `P4-API-01`, `P4-CNTR-01` | `M` | `docs/developer-portal/**`, `web/src/app/developers/**` | `01 §5 (Phase 4)`, `01 §13.5` | `pnpm --filter @sellox/web build` — interactive OpenAPI + MCP reference portal with sandbox credential walkthroughs and webhook signature examples. |
| `P4-QA-01` | Web Lighthouse (`Perf >= 85`, `a11y >= 95`) & Public API Contract Regression Suite | `W12` | QA & Performance Lead | `P4-APP-01`, `P4-API-01`, `P4-API-02`, `P4-DOCS-01` | `L` | `tooling/load/lighthouse_p4.mjs`, `api/test/public_api_regression.test.ts` | `01 §13.5` (`Perf >= 85`, `a11y >= 95`) | `pnpm --filter @sellox/api test test/public_api_regression.test.ts && node tooling/load/lighthouse_p4.mjs` — verifies Lighthouse budgets across `/` and `/listing/:id` + 100% public API contract regression pass. |
| `P4-SEC-01` | RBI Payment/Escrow Legal Compliance, Partner SLA & Phase 4 Gate (`G4`) Sign-Off | `W12` | Legal / Security / Compliance Lead | `P4-API-02`, `P4-QA-01` | `M` | `docs/execution/PHASE4_GATE_REPORT.md` | `00 §1 (D-17)`, `01 §13.5`, `01 §17 (OQ-7)` | Signed legal/RBI PA compliance & partner SLA verification recorded in `PHASE4_GATE_REPORT.md` prior to enabling production token reservations. |

---

---

## 7. Critical Path Analysis & Dependency Graph

### 7.1 Phase 0 & Phase 1 MVP Dependency Graph & Wave Fan-Out (`W0`–`W6`)

Bold red paths (`==>`) trace the **Phase 1 MVP Critical Path** across the 7 execution waves (`W0`–`W6`). Notice maximum parallel fan-out reaches **23 independent WPs in `W4`** (dispatched in ~10-agent batches per rule).

```mermaid
flowchart LR
    subgraph W0["Wave W0 (Fan-out: 9)"]
        W0_INF["P0-INFRA-01..04 + P0-DOCS-01"]
        W0_CFG["P0-CNTR-01 (Config)"]
        W0_BASE["P0-CNTR-02 (Contracts Core)"]
        W0_APP1["P0-APP-01 (Flutter Scaffold)"]
        W0_APP2["P0-APP-02 (Tokens & l10n)"]
    end

    subgraph W1["Wave W1 (Fan-out: 10)"]
        W1_DTO["P0-CNTR-04 (P0 DTOs + Dart Codegen)"]
        W1_DB["P0-DB-01 & P0-DB-02 (Prisma + Triggers)"]
        W1_DOM["P0-DOM-01 (Auth/User Machines)"]
        W1_INT["P0-INT-01 (Intelligence Mock)"]
        W1_API["P0-API-01 (Fastify Core)"]
        W1_NET["P0-APP-03 & P0-APP-04 (Dio + GeoMath)"]
        W1_QA["P0-QA-01 & P0-CNTR-03"]
    end

    subgraph W2["Wave W2 (Fan-out: 13)"]
        W2_DTO["P1-CNTR-01 (P1 DTOs + Dart Sync)"]
        W2_DB["P0-DB-03/04 & P1-DB-01 (Queries + 320 Seed)"]
        W2_DOM["P0-DOM-02 & P1-DOM-01 (Pure Machines)"]
        W2_API["P0-API-02/03 (Health, Config, Auth)"]
        W2_MODE["P0-APP-05 (Auth/Mode Engine + Shell)"]
        W2_WRK["P1-WRK-01 & P1-MCP-01 & P1-INT-01"]
        W2_INF["P1-INFRA-01 (Render + R2)"]
    end

    subgraph W3["Wave W3 (Fan-out: 17) -- Gate G0 Close"]
        W3_G0["P0-APP-06 (Onboarding/Auth UI) + P0-QA-02 (Gate G0)"]
        W3_DOM["P1-DOM-02 & P1-DOM-03 (Domain Services)"]
        W3_API["P1-API-01..03 (Media, Map, Socket /rt)"]
        W3_WRK["P1-WRK-02 (sharp Media + pHash)"]
        W3_MCP["P1-MCP-02 & P1-MCP-03 (Sanitizer + stdio)"]
        W3_UI["P1-APP-01..04 (Cards, Forms, Loc, Upload/RT)"]
        W3_FEAT["P1-APP-05..07 (AI Connect, Verify, Settings)"]
    end

    subgraph W4["Wave W4 (Fan-out: 23)"]
        W4_API["P1-API-04..10 (Listings, Search, Chat, Alerts, Mod)"]
        W4_WRK["P1-WRK-03..05 (Alerts, Expire, Push, Risk)"]
        W4_MCP["P1-MCP-04 (7+1 MCP Read Tools)"]
        W4_DISC["P1-APP-08..14 (Explore, Browse, Search, Detail)"]
        W4_TRNS["P1-APP-15..19 (Sell, Deals, Me, Saved, Alerts)"]
    end

    subgraph W5["Wave W5 (Fan-out: 6)"]
        W5_API["P1-API-11 (API Route & Queue Wiring)"]
        W5_WRK["P1-WRK-06 (Worker Scheduler Wiring)"]
        W5_RTR["P1-APP-20 (GoRouter Full P1 Wiring)"]
        W5_ARB["P1-APP-21 (en/ml ARB Parity)"]
        W5_DATA["P1-DB-02 (500+ Beta Seed) + P1-DOCS-01"]
    end

    subgraph W6["Wave W6 (Fan-out: 12) -- Gate G1 MVP"]
        W6_CNTR["P1-CNTR-02 (OpenAPI Freeze + oasdiff)"]
        W6_BE["P1-QA-01..05 (API, Race, WRK, MCP, NL QA)"]
        W6_MOB["P1-QA-06..08 (Unit, 4x Goldens, Patrol E2E)"]
        W6_SEC["P1-SEC-01 & P1-SEC-02 (OWASP + Secret Scan)"]
        W6_LOAD["P1-QA-09 (k6 Load + Gate G1 Report)"]
    end

    W0_APP1 ==> W1_DTO
    W0_BASE ==> W1_DTO
    W0_BASE --> W1_DB
    W0_CFG --> W1_API
    W0_APP2 --> W1_NET
    W0_INF --> W1_DB
    W0_INF --> W1_QA

    W1_DTO ==> W2_MODE
    W1_DTO --> W2_DTO
    W1_NET --> W2_MODE
    W1_DB --> W2_DB
    W1_DOM --> W2_DOM
    W1_API --> W2_API
    W1_INT --> W2_WRK

    W2_MODE ==> W3_G0
    W2_DTO --> W3_UI
    W2_DTO --> W3_DOM
    W2_DB --> W3_DOM
    W2_DOM --> W3_DOM
    W2_API --> W3_G0
    W2_WRK --> W3_WRK
    W2_WRK --> W3_MCP

    W3_G0 ==> W4_DISC
    W3_G0 ==> W4_TRNS
    W3_UI --> W4_DISC
    W3_UI --> W4_TRNS
    W3_DOM ==> W4_API
    W3_API --> W4_API
    W3_WRK --> W4_WRK
    W3_MCP --> W4_MCP

    W4_API ==> W5_API
    W4_WRK --> W5_WRK
    W4_DISC ==> W5_RTR
    W4_TRNS ==> W5_RTR
    W4_DISC --> W5_ARB
    W4_TRNS --> W5_ARB

    W5_API ==> W6_BE
    W5_API --> W6_CNTR
    W5_API --> W6_SEC
    W5_API --> W6_LOAD
    W5_WRK --> W6_BE
    W5_RTR ==> W6_MOB
    W5_RTR --> W6_LOAD
    W5_ARB --> W6_MOB
    W5_DATA --> W6_LOAD
```

### 7.2 Critical Path & Bottleneck Analysis

1. **Primary Client Critical Path (`W0 -> W1 -> W2 -> W3 -> W4 -> W5 -> W6`):**
   - `P0-APP-01` (`1.0d`) -> `P0-CNTR-04` (`1.5d`) -> `P0-APP-05` (`1.5d`) -> `P0-APP-06` (`1.5d`) -> `P1-APP-08` Explore / `P1-APP-15` Sell (`2.0d`) -> `P1-APP-20` Router Composition (`0.75d`) -> `P1-QA-08` Patrol E2E (`2.0d`).
   - **Critical Duration (ideal 10-agent parallelism):** **~10.25 engineering days** across the 7 waves (with `W4` split across 2 batches of ~11 concurrent agents if targeting `~10` agents per turn).
2. **Secondary Backend Critical Path:**
   - `P0-CNTR-02` (`1.0d`) -> `P0-DB-01` (`2.0d`) -> `P0-DB-03` (`1.5d`) -> `P1-DOM-02` (`1.5d`) -> `P1-API-04` (`1.5d`) -> `P1-API-11` (`0.75d`) -> `P1-QA-01` (`2.0d`).
   - **Critical Duration:** **~10.25 engineering days** — closely balanced with the Flutter client critical path so neither side sits idle waiting on contracts.
3. **Top Bottleneck Mitigations:**
   - **Contract Codegen (`P0-CNTR-04`, `P1-CNTR-01`):** Splitting Phase 0 DTOs (`W1`) from Phase 1 DTOs (`W2`) unblocks `P0-APP-05` (`W2`) and `P0-API-02/03` (`W2`) one full wave earlier while keeping `W3`–`W4` schema-frozen.
   - **Shared File Contention Prevention:** Feature routes and ARB slices live inside each `features/<name>/` module during `W3`–`W4` and are composed solely by `P1-APP-20` and `P1-APP-21` in `W5`. Similarly, Fastify modules register solely in `P1-API-11` (`W5`).
4. **Phase 2–4 Milestone Critical Paths:**
   - **Phase 2 (`W7`–`W8`):** `P2-CNTR-01` -> `P2-DOM-01/02` -> `P2-API-05` (`/internal/mcp`) -> `P2-MCP-03` -> `P2-SEC-01` & `P2-QA-05` (`J-14`/`J-15` HITL & red-team).
   - **Phase 3 (`W9`–`W10`):** `P3-CNTR-01` -> `P3-API-03` -> `P3-ADM-01` -> `P3-ADM-02..04` -> `P3-QA-02/03`.
   - **Phase 4 (`W11`–`W12`):** `P4-CNTR-01` -> `P4-DOM-01` -> `P4-API-02` -> `P4-QA-01` -> `P4-SEC-01`.

---

## 8. Epic-to-WP Traceability Matrix (`EP-01`..`EP-21`)

Every Epic and User Story in [01_PRODUCT_REQUIREMENTS.md §7](./01_PRODUCT_REQUIREMENTS.md#7-epics--user-stories) maps explicitly to implementing and verifying WPs below (zero orphaned requirements):

| Epic | Stories | Phase(s) | Implementing WPs (`P0`–`P4`) | Verification / Gate WPs |
|---|---|---|---|---|
| **`EP-01` — Auth & Onboarding** | `US-01.01`..`US-01.06` | `P0–P1` | `P0-DB-01`, `P0-DOM-01`, `P0-API-03`, `P0-APP-03`, `P0-APP-05`, `P0-APP-06`, `P1-APP-04`, `P1-WRK-04` | `P0-QA-02` (`RC-03`), `P1-QA-01`, `P1-QA-08` (`J-01`, `J-02`), `P1-SEC-01` |
| **`EP-02` — Mode System** | `US-02.01`..`US-02.04` | `P0`, `P1`, `P3` | `P0-DB-04`, `P0-API-02`, `P0-APP-02`, `P0-APP-05`, `P1-APP-01`, `P1-APP-02`, `P3-CNTR-01`, `P3-ADM-04` | `P0-QA-02`, `P1-QA-08` (`J-03`), `P3-QA-01` |
| **`EP-03` — Explore Map** | `US-03.01`..`US-03.07` | `P1`, `P2`, `P3` | `P0-DB-03`, `P1-API-02`, `P1-APP-01`, `P1-APP-03`, `P1-APP-08`; `P2-DB-01`, `P2-API-02`, `P2-APP-01`; `P3-DB-01`, `P3-APP-01` | `P0-QA-02` (`SP-01..05`), `P1-QA-08` (`J-01`, `J-04`), `P1-QA-09`, `P2-QA-05`, `P3-QA-03` |
| **`EP-04` — Browse & Filters** | `US-04.01`..`US-04.04` | `P1`, `P2` | `P0-DB-03`, `P1-API-04`, `P1-API-05`, `P1-APP-02`, `P1-APP-09`, `P1-APP-11`; `P2-APP-02` | `P1-QA-01`, `P1-QA-08` (`J-05`), `P2-QA-05` |
| **`EP-05` — Search (Keyword/NL/Image/Voice)** | `US-05.01`..`US-05.05` | `P1`, `P2` | `P1-DB-01`, `P1-DOM-03`, `P1-INT-01`, `P1-API-05`, `P1-APP-10`; `P2-DB-01`, `P2-INT-02`, `P2-API-03`, `P2-WRK-01`, `P2-APP-02` | `P1-QA-05`, `P1-QA-08` (`J-05`), `P2-QA-03`, `P2-QA-06` (`L-02`) |
| **`EP-06` — Listing Detail** | `US-06.01`..`US-06.05` | `P1`, `P2`, `P3` | `P0-DB-03`, `P1-API-04`, `P1-APP-12`; `P2-API-02`, `P2-API-04`, `P2-APP-03`; `P3-INT-01`, `P3-WRK-01`, `P3-APP-03` | `P1-QA-01`, `P1-QA-08` (`J-01`), `P1-SEC-01`, `P2-QA-02` |
| **`EP-07` — Sell / Create Listing** | `US-07.01`..`US-07.06` | `P1`, `P2`, `P3` | `P0-DOM-02`, `P1-DOM-02`, `P1-API-04`, `P1-WRK-04`, `P1-APP-15`; `P2-INT-01`, `P2-API-03`, `P2-WRK-01`, `P2-APP-04`; `P3-API-02`, `P3-APP-03` | `P1-QA-02` (`RC-05`), `P1-QA-03`, `P1-QA-08` (`J-06`, `J-07`), `P2-QA-03` (`J-08`) |
| **`EP-08` — Media** | `US-08.01`..`US-08.03` | `P1`, `P2` | `P1-API-01`, `P1-WRK-02`, `P1-APP-04`, `P1-APP-15`; `P2-API-04`, `P2-WRK-03`, `P2-APP-04`, `P2-APP-08` | `P1-QA-03` (EXIF/pHash), `P1-SEC-01`, `P2-QA-02` |
| **`EP-09` — Chat & Deals (Offers, Visits)** | `US-09.01`..`US-09.05` | `P1`, `P2`, `P3` | `P1-DOM-01`, `P1-DOM-03`, `P1-API-03`, `P1-API-09`, `P1-APP-04`, `P1-APP-16`; `P2-DOM-01`, `P2-DOM-02`, `P2-API-01`, `P2-WRK-05`, `P2-APP-05`; `P3-DOM-01`, `P3-API-01`, `P3-WRK-01`, `P3-APP-01` | `P1-QA-01`, `P1-QA-08` (`J-09`), `P2-QA-01` (`RC-01`, `RC-04`), `P3-QA-03` (`J-10`) |
| **`EP-10` — Saved Searches, Watchlist & Alerts** | `US-10.01`..`US-10.03` | `P1`, `P2` | `P1-DB-01`, `P1-DOM-01`, `P1-API-06`, `P1-WRK-03`, `P1-APP-18`, `P1-APP-19`; `P2-API-04`, `P2-WRK-05`, `P2-APP-08` | `P1-QA-03`, `P1-QA-08` (`J-12`), `P2-QA-02` (`J-11`) |
| **`EP-11` — Notifications** | `US-11.01`..`US-11.03` | `P1`, `P2` | `P0-CNTR-03`, `P1-API-07`, `P1-WRK-04`, `P1-APP-04`, `P1-APP-14`; `P2-WRK-05`, `P2-APP-08` | `P1-QA-03`, `P2-QA-02` (`J-11` quiet hours) |
| **`EP-12` — Profile, Trust, Verification & Reviews** | `US-12.01`..`US-12.04` | `P1`, `P3` | `P0-API-03`, `P1-API-07`, `P1-API-08`, `P1-WRK-05`, `P1-APP-06`, `P1-APP-07`, `P1-APP-13`, `P1-APP-17`; `P3-DOM-01`, `P3-API-01`, `P3-API-02`, `P3-APP-02` | `P1-QA-01`, `P1-QA-08` (`J-20`, `J-21`), `P1-SEC-01`, `P3-SEC-01` |
| **`EP-13` — Seller Dashboard** | `US-13.01`..`US-13.03` | `P1`, `P2`, `P3` | `P1-API-08`, `P1-APP-17`; `P2-APP-09`; `P3-API-02`, `P3-APP-02` | `P1-QA-01`, `P1-QA-06`, `P2-QA-05`, `P3-QA-03` |
| **`EP-14` — MCP Platform & Connect Your AI** | `US-14.01`..`US-14.06` | `P1`, `P2`, `P3` | `P1-API-10`, `P1-MCP-01..04`, `P1-APP-05`, `P1-DOCS-01`; `P2-API-05`, `P2-MCP-01..03`, `P2-APP-09`; `P3-MCP-01`, `P3-APP-03` | `P1-QA-04` (`J-13`), `P1-SEC-02`, `P2-QA-04`, `P2-SEC-01` (`J-15`) |
| **`EP-15` — In-App Assistant** | `US-15.01`..`US-15.03` | `P2` | `P2-API-03`, `P2-MCP-02`, `P2-MCP-03`, `P2-APP-06`, `P2-APP-03` | `P2-QA-02`, `P2-QA-04`, `P2-QA-05` |
| **`EP-16` — Agent Action Inbox** | `US-16.01`..`US-16.02` | `P2` | `P2-DOM-01`, `P2-DOM-02`, `P2-API-05`, `P2-WRK-05`, `P2-MCP-03`, `P2-APP-07` | `P2-QA-01` (`RC-02`), `P2-QA-05` (`J-14`) |
| **`EP-17` — Intelligence (Pricing, Heatmaps, Best Value)** | `US-17.01`..`US-17.04` | `P1`, `P2` | `P1-DB-01`, `P1-API-05`; `P2-DB-01`, `P2-DOM-02`, `P2-API-02`, `P2-WRK-02`, `P2-MCP-02`, `P2-APP-01..03` | `P1-QA-01`, `P2-QA-03` (MAPE `<= 15%`), `P2-QA-04` |
| **`EP-18` — Trust & Safety & Moderation** | `US-18.01`..`US-18.04` | `P1`, `P2` | `P1-DB-01`, `P1-DOM-01`, `P1-DOM-03`, `P1-API-07`, `P1-API-10`, `P1-WRK-05`, `P1-DOCS-01`; `P2-WRK-03`, `P2-WRK-04`, `P2-APP-03`, `P2-APP-05` | `P1-QA-01`, `P1-SEC-01`, `P2-QA-03`, `P2-QA-05` (`J-16`, `J-17`) |
| **`EP-19` — Admin Console** | `US-19.01`..`US-19.03` | `P3` | `P3-API-03`, `P3-ADM-01`, `P3-ADM-02`, `P3-ADM-03`, `P3-ADM-04` | `P3-QA-02`, `P3-SEC-01` (`< 4h` SLA) |
| **`EP-20` — Boosts & Monetisation** | `US-20.01`..`US-20.02` | `P2`, `P4` | `P2-DOM-01`, `P2-DOM-02`, `P2-API-06`, `P2-APP-09`; `P4-CNTR-01`, `P4-DOM-01`, `P4-API-02` | `P2-QA-01` (`RC-06`), `P2-SEC-01`, `P2-QA-05` (`J-18`), `P4-SEC-01` |
| **`EP-21` — Localisation & Accessibility** | `US-21.01`..`US-21.02` | `P0–P1` (`+P2/P4`) | `P0-CNTR-03`, `P0-APP-02`, `P1-APP-01`, `P1-APP-21`; `P2-APP-10`; `P4-APP-01` | `P1-QA-07` (4× Goldens + `WCAG AA`), `P1-QA-08` (`J-19`), `P4-QA-01` |
