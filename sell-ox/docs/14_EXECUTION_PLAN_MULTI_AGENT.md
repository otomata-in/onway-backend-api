# 14 — Multi-Agent Agentic IDE Execution Plan

> **Title:** Sell-Ox — Coordinated Parallel AI Coding Execution Plan  
> **Status:** Baseline v1.0  
> **Date:** December 13, 2026  
> **Audience:** `Architect / Integrator Agent`, all implementing & QA agents, engineering leads orchestrating parallel Agentic IDE sessions  
> **Canonical Contract:** [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) — **wins on any conflict.** All repository paths (`§3`), enums (`§5`), entities (`§6`), API routes (`§7`), Socket.IO events (`§9`), BullMQ queues (`§10`), MCP tools (`§11`), Flutter routes/features (`§12`), env vars (`§13`), and quotas (`§14`) come strictly from `00`.  
> **Companion Specs:** [01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md) · [02_SYSTEM_ARCHITECTURE.md](./02_SYSTEM_ARCHITECTURE.md) · [03_DATABASE_DESIGN.md](./03_DATABASE_DESIGN.md) · [04_BACKEND_API_SPEC.md](./04_BACKEND_API_SPEC.md) · [05_MCP_SERVER_SPEC.md](./05_MCP_SERVER_SPEC.md) · [06_UI_DESIGN_SYSTEM.md](./06_UI_DESIGN_SYSTEM.md) · [07_FLUTTER_APP_ARCHITECTURE.md](./07_FLUTTER_APP_ARCHITECTURE.md) · [08_PAGE_SPECS_DISCOVERY.md](./08_PAGE_SPECS_DISCOVERY.md) · [09_PAGE_SPECS_TRANSACT_ACCOUNT.md](./09_PAGE_SPECS_TRANSACT_ACCOUNT.md) · [10_DOMAIN_LIFECYCLES.md](./10_DOMAIN_LIFECYCLES.md) · [11_INTELLIGENCE_TRUST_SAFETY.md](./11_INTELLIGENCE_TRUST_SAFETY.md) · [12_TESTING_QA_STRATEGY.md](./12_TESTING_QA_STRATEGY.md) · [13_DEVOPS_ENVIRONMENTS.md](./13_DEVOPS_ENVIRONMENTS.md) · [15_WORK_BREAKDOWN.md](./15_WORK_BREAKDOWN.md)  
> **Live Execution Tracking:** [execution/STATUS.md](./execution/STATUS.md) · [execution/DECISIONS.md](./execution/DECISIONS.md) · [execution/HANDOFFS/README.md](./execution/HANDOFFS/README.md)

---

## Table of Contents

1. [Multi-Agent Execution Philosophy & Golden Rules](#1-multi-agent-execution-philosophy--golden-rules)
2. [Agent Roster & Roles](#2-agent-roster--roles)
3. [Git Branching, Worktree Strategy & File Ownership Matrix](#3-git-branching-worktree-strategy--file-ownership-matrix)
4. [Wave Execution Plan (`W0` through `W12`)](#4-wave-execution-plan-w0-through-w12)
5. [The Integration Gate Protocol](#5-the-integration-gate-protocol)
6. [Work Package Prompting & Handoff Protocol](#6-work-package-prompting--handoff-protocol)
7. [Conflict Resolution, Drift Prevention & Recovery Playbooks](#7-conflict-resolution-drift-prevention--recovery-playbooks)
8. [Execution Risk Register & Estimated Wave Cadence](#8-execution-risk-register--estimated-wave-cadence)
9. [Proposed Contract Changes](#9-proposed-contract-changes)

---

## 1. Multi-Agent Execution Philosophy & Golden Rules

Sell-Ox is a greenfield monorepo spanning **six deployable/client surfaces in Phases 0–3** (`app/`, `api/`, `workers/`, `mcp/`, `admin/`, `packages/mcp-stdio/`, plus `web/` in Phase 4) and **six shared TypeScript packages** (`config`, `contracts`, `db`, `intelligence`, `domain`, `test-helpers`). Running 8–10 AI coding agents in parallel can compress months of engineering into days—**or collapse into merge conflicts, type drift, and broken builds within two hours** if shared files are left unguarded.

### 1.1 Contract-First Serialization + Feature Parallelism

Sell-Ox solves multi-agent contention through **Strict Wave Serialization at Contract Boundaries** paired with **Wide Disjoint Vertical Parallelism inside Waves** across **157 Work Packages (`W0`–`W12`, defined in [15_WORK_BREAKDOWN.md](./15_WORK_BREAKDOWN.md))**:

1. **Serialize the Spine (`W0` -> `W1` -> `W2` -> `W3`):** Foundations (`00_FOUNDATION_DECISIONS.md`, `@sellox/config`, `@sellox/contracts`, `packages/db/prisma/schema.prisma`, `openapi.json`, Dart `freezed` codegen, and `app/lib/core/`) settle through `W0`–`W2` (`P1-CNTR-01` freezes Phase 1 DTOs in `W2`), culminating in **Gate `G0`** (`P0-QA-02`) at `W3` exit *before* vertical feature agents start in `W4`.
2. **Fan Out Vertically at Peak Waves (`W4` = 23 WPs, `W7` = 20 WPs, `W8` = 18 WPs):** Once contracts, domain services, and shared UI skeletons pass `W2`–`W3` (`Gate G0`), backend API modules (`api/src/modules/<m>/`), workers (`workers/src/processors/*`), MCP (`mcp/src/tools/*`), and Flutter feature directories (`app/lib/features/<f>/`) operate on **strictly disjoint file subtrees** with zero shared write targets. In `W4`, all 23 WPs are independent and scheduled either in ~10-agent batches or up to 23 isolated parallel branches with zero conflicts.
3. **Never Edit Shared Registries Mid-Wave:** Parallel agents never edit `app_router.dart`, `app_en.arb`/`app_ml.arb`, `api/src/app.ts`, `workers/src/index.ts`, `schema.prisma`, or `packages/contracts/src/` concurrently. Instead, they work inside isolated module/feature subtrees (`api/src/modules/<m>/`, `workers/src/processors/*`, `app/lib/features/<f>/` with local route/ARB slices—or `PCC-03-Layout` disjoint fragment files `routes/<scope>_routes.dart`, `arb/fragments/<scope>_{en,ml}.arb`), which dedicated **`W5`** wiring WPs (`P1-API-11`, `P1-WRK-06`, `P1-APP-20`, `P1-APP-21`) and **`W8a`** (`P2-APP-09`, `P2-APP-10`) compose under `Architect / Integrator Agent` review.

### 1.2 Why Unconstrained Parallel Agents Fail (and How Sell-Ox Prevents It)

| Failure Mode in Naive Multi-Agent Coding | Root Cause | Sell-Ox Structural Elimination |
|---|---|---|
| **`schema.prisma` & Migration Number Collisions** | Two agents add columns/enums simultaneously, generating conflicting Prisma migrations and stale `node_modules/.prisma` clients. | Full Phase 0–3 relational/spatial/vector `schema.prisma` (`0000` + `0001`) is authored once in `W1` (`P0-DB-01`, matching [03_DATABASE_DESIGN.md §3](./03_DATABASE_DESIGN.md)), concurrently with `0002_spatial_triggers_and_indexes` (`P0-DB-02`). Phase 4 (`0003_p4_platform`) is added solely in `W11` (`P4-DB-01`). |
| **OpenAPI / Dart Model Drift (`openapi.json` ↔ `freezed`)** | Backend agent adds a field in `api/`, Flutter agent guesses a different field name or enum spelling in `app/`. | `packages/contracts` (Zod) is the single source of truth (`02 §3`). `openapi:generate` + `codegen:dart` run solely in dedicated contract WPs (`P0-CNTR-04` in `W1`, `P1-CNTR-01` in `W2`, `P1-CNTR-02` in `W6`, `P2-CNTR-02` in `W8a`, `P3-CNTR-01` in `W9`, `P4-CNTR-01` in `W11`); CI fails on `git diff --exit-code` (`12 §4`). |
| **`app_router.dart` & `api/src/app.ts` Merge Wars** | 12 Flutter feature agents all append routes to `app_router.dart` and 7 API agents all register plugins in `api/src/app.ts`. | **Isolated Subtrees + Dedicated Wiring WPs:** Each feature/module agent owns only `app/lib/features/<f>/**` (plus optional `PCC-03-Layout` `routes/<scope>_routes.dart`) or `api/src/modules/<m>/**`. Only `P1-API-11` (`W5`), `P1-APP-20` (`W5`), `P2-APP-09` (`W8a`), and the `Architect` wire root `app_router.dart` / `api/src/app.ts`. |
| **ARB Localization File Thrashing (`app_en.arb` / `app_ml.arb`)** | JSON merge conflicts on trailing commas and duplicate keys across `en` and `ml`. | Feature agents keep `en`/`ml` string slices inside `app/lib/features/<f>/` (or `arb/fragments/<scope>_{en,ml}.arb` per `PCC-03-Layout`). Dedicated i18n WPs (`P1-APP-21` in `W5`, `P2-APP-10` in `W8a`) and `arb:merge --strict` validate uniqueness + `en`/`ml` parity and regenerate `app_{en,ml}.arb`. |
| **Cross-Layer Circular Imports & Privacy Leaks** | Agents import `@sellox/db` inside `packages/intelligence`, `fastify` inside `packages/domain`, or `features/<a>/data` inside `features/<b>/presentation`. | ESLint `eslint-plugin-boundaries` / `no-restricted-imports` (`02 §3`) and Dart import-boundary checks (`07 §2.1`) fail builds automatically; `packages/test-helpers` asserts zero `location` / `phoneE164` / `email` leaks (`12 §8.2`). |
| **Dirty Working Tree & Build Cache Thrashing** | Agents sharing one checkout overwrite `.dart_tool/`, `dist/`, `.prisma/`, or run `git checkout` while a sibling agent is testing. | **1 Work Package = 1 Isolated Workspace (`share` or `git worktree`) = 1 Branch (`wp/<WP-ID>-<slug>`).** |

### 1.3 The Six Golden Rules for Every Agent

1. **Canonical Contract Wins:** Never invent an enum value, route path, table name, error code, Socket.IO event, queue name, or env var. Check [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) and [execution/DECISIONS.md](./execution/DECISIONS.md) first; if something is missing, file a **Proposed Contract Change** in your handoff instead of guessing.
2. **Respect Write Scope Religiously:** Only create or modify files explicitly listed in your Work Package's **`Exact Files/Folders Owned`** in [15_WORK_BREAKDOWN.md](./15_WORK_BREAKDOWN.md). Any edit outside scope causes automatic PR rejection at the Gate.
3. **Never Mutate Gate-Locked Files Mid-Wave:** `00_FOUNDATION_DECISIONS.md`, `docs/execution/STATUS.md`, `packages/contracts/`, `packages/db/prisma/schema.prisma`, `app/lib/core/api/generated/`, `app/lib/core/router/app_router.dart`, `app/lib/core/l10n/arb/app_*.arb`, `api/src/app.ts`, and `workers/src/index.ts` are strictly read-only to vertical feature agents.
4. **Verify Locally Before Handoff:** Every agent must pass its exact WP Verification Command (`15_WORK_BREAKDOWN.md` and `12 §9.1`) inside its isolated workspace *after* its final edit before writing `docs/execution/HANDOFFS/<WP-ID>.md` per [execution/HANDOFFS/README.md](./execution/HANDOFFS/README.md).
5. **No Relaxed Tests or Skipped Privacy Checks:** Never replace failing assertions with weak matchers or `.skip` (`12 §2`); never mock PostGIS/pgvector SQL or `FOR UPDATE` concurrency races.
6. **Leave Zero Uncommitted Artifacts:** Never commit `.env`, `node_modules/`, generated `.dart_tool/`, or unowned build outputs outside your WP's declared scope.

---

## 2. Agent Roster & Roles

Sell-Ox uses **1 Lead Coordinator (`Architect / Integrator Agent`)** overseeing **8 Specialized Implementing & Verification Archetypes** (9 distinct operational roles matching `00 §3` and `02 §3`). During peak waves (`W3` = 17 WPs, `W4` = 23 WPs, `W7b` = 14 WPs, `W8a` = 11 WPs, `W9` = 11 WPs), multiple instances of `Backend API Agent`, `Workers & Intelligence Agent`, `MCP Server Agent`, `Flutter Feature Agent`, and `QA & Eval Agent` run concurrently across non-overlapping directories—scheduled in ~10-agent batches when wave fan-out exceeds 10.

| # | Agent Role | Primary Directory / File Ownership | Strictly Forbidden Files | Max Parallel Instances | Phase 2–4 Notes |
|---|---|---|---|---:|---|
| **0** | **`Architect / Integrator Agent`** *(Lead Coordinator)* | `docs/00_FOUNDATION_DECISIONS.md`, `docs/execution/{STATUS.md,DECISIONS.md}`, `AGENTS.md`, root `package.json` / `pnpm-workspace.yaml` / `turbo.json`, `tooling/`, `packages/config/**`, `packages/contracts/**` (plus `W5`/`W8a` wiring review on `api/src/app.ts`, `workers/src/index.ts`, `app_router.dart`, `app_{en,ml}.arb`) | Direct feature implementation inside `api/src/modules/*` or `app/lib/features/*` during active parallel waves | **1** *(Singleton)* | Resolves `REC-01..06` / `PCC-*` / `DEC-*`, runs Wave Checkpoints `W0`–`W12` and Gates `G0`–`G4`, merges `wp/*` PRs to `main` |
| **1** | **`DB & Infra Agent`** | `packages/db/prisma/{schema.prisma,migrations/**,sql/*,seed*.ts}`, `packages/db/src/**`, `infra/**`, `.github/workflows/**` | `packages/domain/**`, `api/src/modules/**`, `app/**`, `mcp/**`, `packages/contracts/**` | **1–2** *(Disjoint DDL vs Triggers/Seeds/Queries)* | Owns `P2-DB-01` (`W7a`), `P3-DB-01` Kochi (`W9`), `P4-DB-01` multi-city (`W11`) |
| **2** | **`Domain Logic Agent`** | `packages/domain/src/**`, `packages/domain/__tests__/**` (pure zero-I/O state machines, guards, pricing, RRF composer, transactional services) | `fastify`, `socket.io`, `bullmq`, `@modelcontextprotocol/sdk`, `next`, `api/**`, `workers/**`, `app/**`, `packages/db/**` | **1–2** *(Disjoint services in `W3`)* | Extends Offer/AgentAction/Boost (`W7a`), Visit/Review/Appeal (`W9`), Reservations/Partners (`W11`) |
| **3** | **`Backend API Agent(s)`** | Assigned `api/src/modules/<assigned-module>/**`, plus `api/src/plugins/*` (`W1` `P0-API-01`), `api/src/realtime/*` (`W3` `P1-API-03`), `admin/**` (`W9`–`W10`), and `web/**` (`W11`) when explicitly assigned | Unassigned `api/src/modules/*`, `api/src/app.ts` (outside `P0-API-01`/`P1-API-11`), `packages/contracts/**`, `packages/db/**`, `packages/domain/**`, `workers/**`, `mcp/**` | **2–7** *(7 modules in `W4`; 6 in `W7b`)* | Builds `admin/` Next.js 15 UI (`P3-ADM-01..04` in `W9`–`W10`) and `web/` (`P4-APP-01` in `W11`) |
| **4** | **`Workers & Intelligence Agent`** | `packages/intelligence/src/**`, `workers/src/processors/*.ts`, `workers/src/schedulers/*.ts`, `workers/src/lib/*`, `workers/test/**` | `api/**`, `mcp/**`, `app/**`, `packages/db/**` (no `@prisma/client` inside `packages/intelligence` per `11 §1.1`) | **1–5** *(5 worker queues in `W7b`)* | Splits `intelligence/` (`W7a` `P2-INT-01/02`) vs `workers/` (`W7b` `P2-WRK-01..05`); `P3-INT-01`/`P3-WRK-01` in `W9` |
| **5** | **`MCP Server Agent`** | `mcp/src/**`, `mcp/test/**`, `packages/mcp-stdio/src/**`, `packages/mcp-stdio/test/**` | Direct writes to `packages/db` core marketplace tables (`02 ADR-004`), `api/**`, `workers/**`, `app/**` | **1–3** *(3 MCP WPs in `W7b`)* | OAuth 2.1/DCR + 33 tools/resources/prompts (`W7b` `P2-MCP-01..03`), per-client policies + batch drafts (`W9` `P3-MCP-01`) |
| **6** | **`Flutter UI Core & Shell Agent`** | `app/{pubspec.yaml,analysis_options.yaml,l10n.yaml,env/*,assets/**}`, `app/lib/core/{config,auth,api/*,storage,l10n/*,theme,mode,location,realtime,widgets,utils}/**`, `app/lib/core/router/{route_paths,deep_link_normalizer}.dart`, `app/lib/{app,main}.dart` | `app/lib/features/**` (outside `P0-APP-06`), `app/lib/core/api/generated/**` (Contracts-regenerated), `api/**` | **1–4** *(4 disjoint core UI tracks in `W3`)* | `P1-APP-20/21` wire P1 router/ARB in `W5`; `P2-APP-10` syncs P2 ARB in `W8a` |
| **7** | **`Flutter Feature Agent(s)`** | Assigned `app/lib/features/<assigned-features>/**`, `app/test/unit/features/<assigned>*` (keeps route/ARB slices isolated inside owned subtree or `PCC-03-Layout` fragments) | Unassigned `features/*`, `core/router/app_router.dart`, `core/l10n/arb/app_{en,ml}.arb`, `core/widgets/**`, `core/theme/**`, `core/api/**`, `pubspec.yaml` | **2–12** *(12 features in `W4`; 9 in `W8a`)* | Builds P2 AI/Offer/HITL features (`W8a` `P2-APP-01..09`) and P3 Visits/Reviews/KYC/Batch UI (`W10` `P3-APP-01..03`) |
| **8** | **`QA, Security & Eval Agent`** | `packages/test-helpers/**`, `api/test/{integration,concurrency,security,contract}/**`, `mcp/test/{phase1,evals,security}/**`, `packages/intelligence/test/evals/**`, `workers/test/integration/**`, `admin/test/**`, `app/{integration_test,test/{goldens,accessibility,contracts,unit}}/**`, `tooling/load/**` | Modifying production `src/` files directly (logs defects or opens fix WPs via Architect instead) | **1–11** *(11 QA/SEC WPs in `W6`; 7 in `W8b`)* | Owns `G0` (`P0-QA-02`), `G1` (`P1-QA-01..09`/`P1-SEC-01..02`), `G2` (`P2-QA-01..06`/`P2-SEC-01`), `G3` (`P3-QA-01..03`/`P3-SEC-01`), `G4` (`P4-QA-01`/`P4-SEC-01`) |

> [!NOTE]
> **Admin Console (`admin/`, Phase 3) & Consumer Web (`web/`, Phase 4):** To preserve strict specialization without adding idle Phase 0–2 roles, `P3-ADM-01..04` (Next.js 15 App Router in `W9`–`W10`) and `P4-APP-01` (Consumer Web SSR/SEO in `W11`) are executed by TypeScript Full-Stack Web / `Backend API Agent` instances consuming `@sellox/contracts` over HTTPS (`/v1/admin/*` and public REST per `02 §3`), reviewed by `Architect / Integrator Agent`.

---

## 3. Git Branching, Worktree Strategy & File Ownership Matrix

### 3.1 Branching & Isolated Workspace Standard

Every Work Package follows a single immutable rule:
**`1 Work Package (WP-ID) = 1 Isolated Workspace (git worktree or Agentic share) = 1 Branch -> PR & Gate Merge by Architect`**

1. **Canonical Branch Naming:**
   ```text
   wp/<WP-ID>-<kebab-slug>
   ```
   Examples:
   - `wp/P0-DB-02-spatial-triggers-and-utils` (`W1`)
   - `wp/P1-MCP-01-mcp-host-session-auth-quota` (`W2`)
   - `wp/P1-API-02-map-clustering-and-eta` (`W3`)
   - `wp/P1-APP-08-explore-map-screen` (`W4`)
   - `wp/P2-WRK-01-listing-embed-and-ai-draft` (`W7b`)

2. **Isolated Workspace Provisioning (`git worktree` / IDE `share`):**
   - When using the Agentic IDE's `workspace: "share"` mode, each subagent receives an isolated working copy sharing the parent `.git` store.
   - When managing workspaces manually in Git, the `Architect / Integrator Agent` creates one worktree per WP from the latest passed gate tag (e.g., `gate/W2-passed` or `main`):
     ```bash
     # Provision isolated worktree for a Wave 3 agent
     git worktree add ../sellox-wt/P1-API-02 -b wp/P1-API-02-map-clustering-and-eta gate/W2-passed

     # Inside ../sellox-wt/P1-API-02 (symlink or pnpm install offline store)
     pnpm install --frozen-lockfile
     pnpm --filter @sellox/contracts build
     pnpm --filter @sellox/db exec prisma generate
     ```
   - **Why Never Share One Working Directory:** Shared `node_modules/.prisma/client`, `app/.dart_tool/build`, and `packages/*/dist` caches race and corrupt incremental builds when two agents run `build_runner`, `prisma generate`, or `tsc` simultaneously.
   - **Post-Gate Cleanup:** After `Architect` merges the WP at the Wave Checkpoint / Integration Gate and tags `gate/W<N>-passed`, remove the worktree and delete the merged local branch:
     ```bash
     git worktree remove ../sellox-wt/P1-API-02
     git branch -d wp/P1-API-02-map-clustering-and-eta
     ```

3. **Gate Tagging Convention:**
   - `main` always stays green and deployable.
   - Every completed Wave checkpoint creates an annotated tag: `gate/W0-passed`, `gate/W1-passed`, ..., `gate/W12-passed` (plus sub-wave checkpoints `gate/W7a-passed` and `gate/W8a-passed`).
   - Phase release gates additionally apply milestone tags matching `12 §9.2`: `v0.1.0` (**Gate `G0`** at `W3` exit), `v1.0.0` (**Gate `G1`** at `W6` exit), `v2.0.0` (**Gate `G2`** at `W8b` exit), `v3.0.0` (**Gate `G3`** at `W10` exit), and `v4.0.0` (**Gate `G4`** at `W12` exit).

---

### 3.2 Complete File Ownership & Hot-Spot Lock Table

Every directory and hot-spot file under `sell-ox/` (`00 §3`, `02 §3`, `07 §2`, `10 §22`, `11 §1.2`) falls into one of three concurrency policies:

- **`Single Owner`**: Exactly one assigned WP/agent may edit this path during a wave.
- **`Append-Only Split Files`**: Parallel agents **never** edit the central root file; instead, each agent works inside its disjoint feature/module directory (or namespaced fragment file), which `W5`/`W8a` wiring WPs and `Architect` compose at the Gate.
- **`Lock Required`**: Strictly frozen during active parallel feature waves (`W3`, `W4`, `W7b`, `W10`); only the explicitly assigned contract/wiring WP or `Architect / Integrator Agent` may modify and regenerate downstream artifacts.

| Path / Pattern | Policy | Owner / Write Rule | Gate Composition / Regeneration Mechanism |
|---|---|---|---|
| `docs/00_FOUNDATION_DECISIONS.md` | **`Lock Required`** | `Architect / Integrator Agent` exclusively (`00 §15`) | Updated **only at Pre-`W0` / Gate boundaries** after reviewing `DECISIONS.md` |
| `docs/execution/STATUS.md` | **`Lock Required`** | `Architect / Integrator Agent` exclusively | Updated after every Wave Checkpoint (`00 §15`, `STATUS.md §2`) |
| `docs/execution/DECISIONS.md` | **`Lock Required`** | `Architect / Integrator Agent` exclusively | Records `REC-01..06`, consolidated `PCC-*`, and execution-time `DEC-NNN` decisions |
| `docs/execution/HANDOFFS/<WP-ID>.md` | **`Append-Only Split Files`** | Each WP agent writes strictly its own `<WP-ID>.md` file | Follows [execution/HANDOFFS/README.md](./execution/HANDOFFS/README.md); verified before Gate merge |
| `AGENTS.md`, `README.md`, `.env.example`, `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tooling/**` | **`Lock Required`** | `W0` (`P0-INFRA-01`, `P0-INFRA-02`, `P0-DOCS-01`); `W1` (`P0-CNTR-04` Dart script) | Locked after `W0`/`W1` (`Architect` only at Gates) |
| `packages/config/**` | **`Lock Required`** | `P0-CNTR-01` (`W0`), `P0-CNTR-03` (`W1` i18n), `P4-APP-01` (`W11` extra locales) | Downstream packages import `@sellox/config` read-only |
| `packages/contracts/src/**` | **`Lock Required`** | Dedicated contract WPs (`P0-CNTR-02` `W0`, `P0-CNTR-04` `W1`, `P1-CNTR-01` `W2`, `P2-CNTR-01` `W7a`, `P3-CNTR-01` `W9`, `P4-CNTR-01` `W11`) | Frozen during all parallel API/feature coding waves (`W3`, `W4`, `W7b`, `W8a`, `W10`) |
| `packages/contracts/openapi.json` | **`Lock Required`** | Canonical path per `DECISIONS.md REC-06` (`P0-CNTR-04`, `P1-CNTR-01`, `P1-CNTR-02`, `P2-CNTR-02`, `P3-CNTR-01`; `openapi_public.json` in `W11`) | Verified via `oasdiff breaking` + `git diff --exit-code` (`12 §4`) |
| `packages/db/prisma/schema.prisma` | **`Lock Required`** | `P0-DB-01` (`W1` full P0–P3 schema); `P4-DB-01` (`W11` P4 extension) | Zero mid-wave edits; `Architect` + `DB` review only at Gates |
| `packages/db/prisma/migrations/**` | **`Single Owner`** | `P0-DB-01` (`0000_extensions`, `0001_initial_schema` in `W1`), `P0-DB-02` (`0002_spatial_triggers_and_indexes` in `W1`), `P4-DB-01` (`0003_p4_platform` in `W11`) | `DIRECT_URL` `prisma migrate deploy` verified at Gate |
| `packages/db/prisma/seed*.ts`, `packages/db/src/**` | **`Single Owner`** | `W1` (`P0-DB-01/02`), `W2` (`P0-DB-03/04`, `P1-DB-01`), `W5` (`P1-DB-02`), `W7a` (`P2-DB-01`), `W9` (`P3-DB-01`), `W11` (`P4-DB-01`) | Idempotency verified by running seed twice at Gate |
| `packages/domain/src/**` | **`Single Owner`** | `W1` (`P0-DOM-01`), `W2` (`P0-DOM-02`, `P1-DOM-01`), `W3` (`P1-DOM-02/03`), `W7a` (`P2-DOM-01/02`), `W9` (`P3-DOM-01`), `W11` (`P4-DOM-01`) | `>= 90%` unit test coverage (`vitest`), zero I/O in `machines/` & `guards/` |
| `packages/intelligence/src/**` | **`Single Owner`** | `W1` (`P0-INT-01`), `W2` (`P1-INT-01`), `W7a` (`P2-INT-01/02`), `W9` (`P3-INT-01`) | Must never import `@sellox/db` or `@prisma/client` (`11 §1.1`) |
| `packages/mcp-stdio/src/**` | **`Single Owner`** | `P1-MCP-03` (`W3`) | `stdout` JSON-RPC purity verified by test |
| `packages/test-helpers/src/**` | **`Single Owner`** | `P0-QA-01` (`W1`), expanded by `QA` at Gates | ESLint forbids import from any non-test `src/` (`12 §3.4`) |
| `api/src/app.ts`, `api/src/server.ts`, `api/src/plugins/**`, `api/src/realtime/**` | **`Single Owner` / `Lock Required`** | `P0-API-01` (`W1`), `P1-API-03` (`W3` realtime), **`P1-API-11` (`W5` registry & queue wiring)**; locked during `W3`/`W4`/`W7b`/`W9`/`W11` | `P1-API-11` (`W5`) and Gate integrations mount `modules/<m>/` plugins into `api/src/app.ts` |
| `api/src/modules/<m>/**` | **`Single Owner`** *(per module)* | Disjoint modules across `W2` (`health`, `config`, `auth`), `W3` (`media`, `map`), `W4` (`P1-API-04..10`), `W7b` (`P2-API-01..06`), `W9` (`P3-API-01..03`), `W11` (`P4-API-01..02`) | Each `<m>` exposes `register<Module>Routes(app)` cleanly with zero edits to `app.ts` |
| `workers/src/index.ts`, `workers/src/lib/**` | **`Single Owner` / `Lock Required`** | `P1-WRK-01` (`W2`), **`P1-WRK-06` (`W5` scheduler/processor registry wiring)**; locked during `W3`/`W4`/`W7b`/`W9` | Composes `workers/src/processors/*.ts` & `workers/src/schedulers/*.ts` |
| `workers/src/processors/*.ts`, `workers/src/schedulers/*.ts` | **`Append-Only Split Files`** | Assigned per WP (`W3` `P1-WRK-02`, `W4` `P1-WRK-03..05`, `W7b` `P2-WRK-01..05`, `W9` `P3-WRK-01`) | Registered centrally by `P1-WRK-06` (`W5`) and at `W7b`/`W9` Gates |
| `mcp/src/**` | **`Single Owner`** *(per subtree)* | `W2` (`P1-MCP-01` host/session/auth/quota), `W3` (`P1-MCP-02` redact/audit), `W4` (`P1-MCP-04` tools), `W7b` (`P2-MCP-01..03` OAuth/tools/HITL), `W9` (`P3-MCP-01`) | Strictly disjoint files per WP (`oauth/`, `redact/`, `audit/`, `tools/`, `bridge/`, `elicitation/`) |
| `admin/**` | **`Single Owner`** *(per subtree)* | `W9` (`P3-ADM-01` shell, `P3-ADM-02` queue), `W10` (`P3-ADM-03` appeals/geo, `P3-ADM-04` schemas/mcp, `P3-QA-02` `admin/test/**`) | Consumes `@sellox/contracts` + `/v1/admin/*` only (`02 §3`) |
| `web/**` | **`Single Owner`** | `W11` (`P4-APP-01` SSR/SEO web app), `W12` (`P4-DOCS-01` `web/src/app/developers/**`) | Consumes `@sellox/contracts` / public REST API (`01 §5`) |
| `app/pubspec.yaml`, `app/l10n.yaml`, `app/env/**`, `app/lib/{main,app}.dart` | **`Lock Required`** | `W0` (`P0-APP-01/02`), `W3` (`P0-APP-06`), `W5` (`P1-APP-20`) | Feature agents never add pub dependencies mid-wave without a `DEC-*` |
| `app/lib/core/api/generated/**` & `app/lib/core/api/models/**` | **`Lock Required`** | Generated by `P0-CNTR-04` (`W1`), `P1-CNTR-01` (`W2`), `P1-CNTR-02` (`W6`), `P2-CNTR-02` (`W8a`), `P3-CNTR-01` (`W9`) | Read-only to all feature agents; verified clean in CI |
| `app/lib/core/{config,auth,api/*,storage,l10n/locale_provider*,theme,mode,location,realtime,widgets,utils}/**` | **`Single Owner` / `Lock Required`** | `W0`–`W2` (`P0-APP-02..05`), `W3` (`P1-APP-01..04`); **locked** during `W4`/`W10` feature waves | Disjoint widget/service files per WP (`15_WORK_BREAKDOWN.md`) |
| `app/lib/core/router/app_router.dart` | **`Lock Required`** | `P0-APP-06` (`W3` P0 shell), **`P1-APP-20` (`W5` full P1 composition)**, `P2-APP-09` (`W8a` P2 routes) | Locked during `W4`/`W10`; composes feature route definitions |
| `app/lib/core/l10n/arb/app_{en,ml}.arb` | **`Lock Required`** | `P0-APP-02` (`W0` setup), **`P1-APP-21` (`W5` full P1 parity)**, **`P2-APP-10` (`W8a` P2 extensions)** | Feature agents **must not** edit `app_{en,ml}.arb` mid-wave; `flutter gen-l10n` + parity tests run in `W5`/`W8a` |
| `app/lib/features/<f>/**` | **`Single Owner`** *(per feature)* | Disjoint features across `W3` (`auth`, `onboarding`, `ai_connect`, `verification`, `settings`), **`W4` (`P1-APP-08..19`, 12 features)**, `W8a` (`P2-APP-01..09`), `W10` (`P3-APP-01..03`) | Zero cross-feature imports outside public `domain/` / `core/` (`07 §2.1`); isolate route/ARB slices inside feature folder (or `PCC-03-Layout` fragments) until `W5`/`W8a` wiring |
| `app/integration_test/**`, `tooling/load/**` | **`Single Owner`** | `QA` WPs (`W6` `P1-QA-08/09`, `W8b` `P2-QA-05/06`, `W10` `P3-QA-03`, `W12` `P4-QA-01`) | Runs against full Docker Compose test stack (`NODE_ENV=test`) |
| `infra/**`, `.github/workflows/**` | **`Single Owner`** | `P0-INFRA-03/04` (`W0`), `P1-INFRA-01` (`W2`) | Changes validated against `render.yaml` & GitHub Actions YAML syntax |

### 3.3 How Hot-Spot Append-Only Fragments & Wiring WPs Work in Practice

To guarantee zero merge contention across wide parallel waves (`W3`, `W4`, `W7b`, `W8a`, `W9`, `W10`), Sell-Ox separates **isolated slice creation** from **central wiring**:

1. **Flutter Routes (`app/lib/features/<f>/` -> `P1-APP-20` in `W5`):**
   - During `W3`–`W4`, each `Flutter Feature Agent` defines its isolated route list inside its owned feature directory (e.g., `app/lib/features/explore/.../explore_routes.dart`, or `app/lib/core/router/routes/<scope>_routes.dart` when `PCC-03-Layout` is active) and tests navigation locally by mounting a standalone `GoRouter(initialLocation: '/explore', routes: exploreRoutes)` without touching `app_router.dart`.
   - In **`W5` (`P1-APP-20`)** (and **`W8a` (`P2-APP-09`)**), the integration WP wires `...exploreRoutes`, `...sellRoutes`, etc. into `app/lib/core/router/app_router.dart` (`StatefulShellRoute.indexedStack` + `_rootNavigatorKey`) and validates `router_wiring_test.dart`.
2. **Flutter Bilingual ARB Strings (`en` / `ml` -> `P1-APP-21` in `W5`):**
   - During `W3`–`W4`, each feature WP keeps its localized `en`/`ml` strings scoped to its owned feature directory (e.g., `app/lib/features/explore/l10n/explore_{en,ml}.arb` or `PCC-03-Layout` `app/lib/core/l10n/arb/fragments/<scope>_{en,ml}.arb`) using strict `<scope>`-prefixed keys (`exploreSearchThisArea`, `exploreRadiusKm`).
   - Feature WPs never commit diffs to `app/lib/core/l10n/arb/app_{en,ml}.arb` or `app/lib/core/l10n/generated/**`.
   - In **`W5` (`P1-APP-21`)** (and **`W8a` (`P2-APP-10`)**), the i18n WP consolidates all fragments via `python3 tooling/scripts/merge-arb.py --strict` (failing on any key collision or `en`/`ml` placeholder mismatch), runs `flutter gen-l10n`, and verifies `l10n_arb_parity_test.dart`.
3. **Fastify Modules (`api/src/modules/<m>/` -> `P1-API-11` in `W5`) & BullMQ Processors (`workers/src/processors/` -> `P1-WRK-06` in `W5`):**
   - Each `Backend API Agent` exports `export const register<Module>Routes: FastifyPluginAsync = async (app) => { ... }` inside its owned module folder without touching `api/src/app.ts`; each `Workers` WP exports pure processor/scheduler handlers under `workers/src/processors/*.ts` and `workers/src/schedulers/*.ts` without touching `workers/src/index.ts`.
   - In **`W5` (`P1-API-11` and `P1-WRK-06`)** (and Gate integrations in `W7b`/`W9`/`W11`), the integration WPs wire all modules, queue producers, processors, and singleton Job Schedulers into `api/src/app.ts` and `workers/src/index.ts`.

---

## 4. Wave Execution Plan (`W0` through `W12`)

Sell-Ox executes across **13 canonical Waves (`W0`–`W12`, with Phase 2 waves sequenced internally as `W7a` -> `W7b` and `W8a` -> `W8b`)** totaling **157 Work Packages** across **Phases `0`–`4`**. Every WP's exact file ownership, dependencies, effort tier, and verification command lives authoritatively in [15_WORK_BREAKDOWN.md](./15_WORK_BREAKDOWN.md) and is tracked live in [execution/STATUS.md](./execution/STATUS.md).

### 4.1 Canonical Wave Dependency & Phase Gate Graph (`W0`–`W12`)

```mermaid
flowchart LR
    subgraph P0_PREP["Phases 0-1 Spine and Gate G0 (W0-W3)"]
        W0["W0: Monorepo, Docker, CI, Docs, Config, Core Contracts, App Scaffold (9 WPs)"]
        W1["W1: P0 DTOs, Prisma Schema + Triggers, Domain, Intel Mock, API Core, Net/Geo, Helpers (10 WPs)"]
        W2["W2: 320+ Seeds, SQL, P0 APIs, Mode Shell, P1 DTOs, WRK/MCP Hosts, Render/R2 (13 WPs)"]
        W3["W3: Auth UI, Domain Services, Media/Map/RT APIs, Media WRK, Shared UI (17 WPs)"]
        G0{"Gate G0 - Phase 0 Exit (P0-QA-02, 27 P0 WPs)"}
    end

    subgraph P1_MVP["Phase 1: MVP Launch - Thiruvananthapuram (W4-W6)"]
        W4["W4: PEAK WAVE - 12 Flutter + 7 API + 3 WRK + 1 MCP Disjoint Verticals (23 WPs)"]
        W5["W5: API/WRK/GoRouter/ARB Wiring, 500+ Beta Seed, Ops Runbooks (6 WPs)"]
        W6["W6: OpenAPI Freeze, Integration, Concurrency, Security, Goldens, Patrol, k6 (12 WPs)"]
        G1{"Gate G1 - MVP Launch (P1-QA-09, 90 P0+P1 WPs)"}
    end

    subgraph P2_AI["Phase 2: AI, Trust and MCP Writes (W7-W8, 38 WPs)"]
        W7a["W7a: P2 DTOs, Vector/Hex SQL, P2 Domain, Gemini Draft/NL/Embed (6 WPs)"]
        W7b["W7b: Offers/AI/Actions/Boosts APIs, P2 WRK, OAuth 2.1 + 33 MCP Tools (14 WPs)"]
        W8a["W8a: P2 OpenAPI Freeze and 10 Flutter P2 Feature + i18n WPs (11 WPs)"]
        W8b["W8b: Races, AI/MCP Evals, Prompt-Injection Red-Team, Patrol, k6 (7 WPs)"]
        G2{"Gate G2 - Phase 2 Exit (P2-QA-06, 128 WPs)"}
    end

    subgraph P3_SCALE["Phase 3: Deals, Admin and Kochi (W9-W10, 20 WPs)"]
        W9["W9: P3 DTOs, Kochi Seed, Visits/Reviews/Admin APIs, Auto-Answer, Admin Core (11 WPs)"]
        W10["W10: Admin Appeals/Schema UI, P3 App Flows, 5x 250k Load, KYC Audit (9 WPs)"]
        G3{"Gate G3 - Kochi Scale Exit (P3-SEC-01, 148 WPs)"}
    end

    subgraph P4_PLAT["Phase 4: Platform Expansion (W11-W12, 9 WPs)"]
        W11["W11: Public API/Partner Contracts, Multi-City DB, Reservations, Web App (6 WPs)"]
        W12["W12: Developer Portal, Web Lighthouse/Contract QA, RBI/Partner Sign-Off (3 WPs)"]
        G4{"Gate G4 - Platform Complete (P4-SEC-01, 157 WPs)"}
    end

    W0 --> W1 --> W2 --> W3 --> G0 --> W4 --> W5 --> W6 --> G1 --> W7a --> W7b --> W8a --> W8b --> G2 --> W9 --> W10 --> G3 --> W11 --> W12 --> G4
```

### 4.2 Phase Summary & `W4` Peak Parallel Scheduling Pool (`23` Disjoint WPs)

| Phase | Waves | WP Count | Cumulative WPs | Release Gate | Milestone Tag |
|---|---|---:|---:|---|---|
| **Phase 0 — Foundations** | `W0` (9), `W1` (10), `W2` (6), `W3` (2) | **27** | **27** | **Gate `G0`** (`P0-QA-02`, `W3` exit) | `v0.1.0` |
| **Phase 1 — MVP (TVM Launch)** | `W2` (7), `W3` (15), `W4` (23), `W5` (6), `W6` (12) | **63** | **90** *(P0+P1)* | **Gate `G1`** (`P1-QA-09`, `W6` exit) | `v1.0.0` |
| **Phase 2 — AI, Trust & MCP Writes** | `W7` (`W7a`: 6, `W7b`: 14 = 20), `W8` (`W8a`: 11, `W8b`: 7 = 18) | **38** | **128** | **Gate `G2`** (`P2-QA-06`, `W8b` exit) | `v2.0.0` |
| **Phase 3 — Deals, Admin & Kochi** | `W9` (11), `W10` (9) | **20** | **148** | **Gate `G3`** (`P3-SEC-01`, `W10` exit) | `v3.0.0` |
| **Phase 4 — Platform Expansion** | `W11` (6), `W12` (3) | **9** | **157** | **Gate `G4`** (`P4-SEC-01`, `W12` exit) | `v4.0.0` |

> [!IMPORTANT]
> **How Orchestrators Schedule Peak Wave `W4` (`23` Disjoint WPs):**
> Wave `W4` contains **`23` strictly independent WPs** (`12` Flutter feature modules `P1-APP-08..19` + `7` Backend API modules `P1-API-04..10` + `3` Worker processors `P1-WRK-03..05` + `1` MCP read toolset `P1-MCP-04`). Every `W4` WP depends solely on `gate/W3-passed` and touches zero overlapping files or central registries (`api/src/app.ts`, `workers/src/index.ts`, `app_router.dart`, and `app_{en,ml}.arb` remain locked until `W5`).
>
> Consequently, the coordinator treats `W4` as a **single logical zero-overlap pool**:
> - **Option A — ~10-Slot Batched Dispatch (Recommended on a single workstation / per fast-parallelism rule):** Run ~10 concurrent agent slots across 2 clean sub-batches (e.g., **Batch 1 [11 Backend WPs]:** `P1-API-04..10`, `P1-WRK-03..05`, `P1-MCP-04`; **Batch 2 [12 Flutter WPs]:** `P1-APP-08..19`), merging all 23 cleanly at the single `W4 -> W5` Checkpoint.
> - **Option B — Unbounded Cloud Fan-Out:** Dispatch all **23** isolated `share` / `git worktree` branches simultaneously with **zero merge conflicts**!

### 4.3 Canonical Wave Governance Summary (`W0`–`W12`, All `157` WPs)

For full WP titles, dependencies, exact file lists, spec references, and verification commands, follow the direct links into [15_WORK_BREAKDOWN.md](./15_WORK_BREAKDOWN.md).

| Wave | Phase Breakdown & Count | Canonical WP IDs *(Authoritative Spec in `15_WORK_BREAKDOWN.md`)* | Parallel Batching / Concurrency Notes | Wave Exit Checkpoint / Phase Gate |
|---|---:|---|---|---|
| **`W0`** | **9** (`9 P0`) | `P0-INFRA-01..04`, `P0-DOCS-01`, `P0-CNTR-01..02`, `P0-APP-01..02` · [Backlog §4 W0](./15_WORK_BREAKDOWN.md#wave-w0--monorepo-infra-config--core-contracts-9-wps) | Pre-`W0` `REC-01..06` & `PCC-*` ratified into `00 v1.1` first; all 9 `W0` WPs run concurrently (`~9` agents) | **`W0 -> W1` Checkpoint:** `pnpm -v`, ESLint DAG rules pass, Docker PG16+Redis+MinIO healthy, `flutter gen-l10n` & `flutter analyze` green; tag `gate/W0-passed` |
| **`W1`** | **10** (`10 P0`) | `P0-CNTR-03..04`, `P0-DB-01..02`, `P0-DOM-01`, `P0-INT-01`, `P0-API-01`, `P0-APP-03..04`, `P0-QA-01` · [Backlog §4 W1](./15_WORK_BREAKDOWN.md#wave-w1--phase-0-contractscodegen-db-ddl--triggers-domain-core-api-core--client-foundations-10-wps) | 10 concurrent agents (`P0-DB-01` owns schema/0000–0001; `P0-DB-02` owns `0002` triggers/utils without touching `schema.prisma`) | **`W1 -> W2` Checkpoint:** `prisma migrate deploy` (`0000`–`0002`), `openapi.json` + Dart `freezed` sync, `domain`/`intelligence` tests (`>= 90%`/`>= 75%`), Dio/Geo tests pass; tag `gate/W1-passed` |
| **`W2`** | **13** (`6 P0` + `7 P1`) | `P0-DB-03..04`, `P0-DOM-02`, `P0-API-02..03`, `P0-APP-05`, `P1-CNTR-01`, `P1-DB-01`, `P1-DOM-01`, `P1-INT-01`, `P1-WRK-01`, `P1-MCP-01`, `P1-INFRA-01` · [Backlog §4 W2](./15_WORK_BREAKDOWN.md#wave-w2--seeds-spatial-queries-phase-0-apis-mode-engine-workersmcp-hosts--phase-1-dtos-13-wps) | 13 disjoint WPs (~10 agents + 3 overflow, or 13 parallel); `P1-CNTR-01` freezes Phase 1 DTOs + Dart models | **`W2 -> W3` Checkpoint:** `prisma db seed` (`>= 320` listings, 2× idempotent), P0 APIs compile, `P1-CNTR-01` OpenAPI/Dart sync clean, `P1-WRK-01`/`P1-MCP-01` unit suites pass; tag `gate/W2-passed` |
| **`W3`** | **17** (`2 P0` + `15 P1`) | `P0-APP-06`, **`P0-QA-02`**, `P1-DOM-02..03`, `P1-API-01..03`, `P1-WRK-02`, `P1-MCP-02..03`, `P1-APP-01..07` · [Backlog §4 W3](./15_WORK_BREAKDOWN.md#wave-w3--phase-0-gate-sign-off-domain-services-mediamaprealtime-apis-media-workers--shared-ui-17-wps) | 17 disjoint WPs dispatched in 2 ~9-agent batches (Core/Backend vs App UI) or 17 parallel; closes Phase 0 | **`Gate G0` (Phase 0 Exit — `01 §13.1`):** **`P0-QA-02`** passes `SP-01..06`, `RC-03`, `openapi_contract_test.dart`, and 6-mode `en`/`ml` boot; media/map/`/rt` builds pass; tag `gate/W3-passed` + **`v0.1.0`** |
| **`W4`** | **23** (`23 P1`) | `P1-API-04..10` (7), `P1-WRK-03..05` (3), `P1-MCP-04` (1), `P1-APP-08..19` (12) · [Backlog §4 W4](./15_WORK_BREAKDOWN.md#wave-w4--phase-1-feature-apis-alertpushrisk-workers-mcp-p1-read-tools--flutter-feature-modules-23-wps) | **PEAK WAVE (`23` disjoint WPs):** Single logical zero-overlap pool (~10 concurrent slots across 2 sub-batches or up to 23 parallel branches; zero edits to `app.ts`/`app_router.dart`/`app_*.arb`) | **`W4 -> W5` Checkpoint:** All 7 API modules, 3 worker groups, MCP `7+1` read tools, and 12 Flutter feature modules pass local build/analyze/unit checks with zero out-of-scope edits; tag `gate/W4-passed` |
| **`W5`** | **6** (`6 P1`) | `P1-API-11`, `P1-WRK-06`, `P1-APP-20..21`, `P1-DB-02`, `P1-DOCS-01` · [Backlog §4 W5](./15_WORK_BREAKDOWN.md#wave-w5--runtime-wiring-full-routerarb-parity-beta-seed--ops-runbooks-6-wps) | Dedicated central composition & beta supply wave (`6` concurrent agents wiring `app.ts`, `workers/src/index.ts`, `app_router.dart`, `app_{en,ml}.arb`) | **`W5 -> W6` Checkpoint:** Full API/Workers/App wired end-to-end, `arb:merge --strict` & `flutter gen-l10n` 100% parity, `seed_beta.ts` loads `>= 500` TVM active listings, Docker runtime `/readyz` green; tag `gate/W5-passed` |
| **`W6`** | **12** (`12 P1`) | `P1-CNTR-02`, `P1-QA-01..09`, `P1-SEC-01..02` · [Backlog §4 W6](./15_WORK_BREAKDOWN.md#wave-w6--phase-1-mvp-release-gate-contract-freeze-integration-concurrency-security-goldens-patrol--load-12-wps) | 12 verification WPs (~10 slots + 2 overflow); `P1-QA-09` consolidates final Phase 1 Gate report | **`Gate G1` (MVP Launch — `01 §13.2`):** **`P1-QA-09`** signs off `90` P0+P1 WPs, `0` P0/S1/privacy bugs, `RC-03`/`RC-05`, OWASP/MCP security, 4× goldens, Patrol P1 journeys, APK `<= 25 MB`, `2×` `k6` load; tag `gate/W6-passed` + **`v1.0.0`** |
| **`W7a`** | **6** (`6 P2`) | `P2-CNTR-01`, `P2-DB-01`, `P2-DOM-01..02`, `P2-INT-01..02` · [Backlog §5 W7](./15_WORK_BREAKDOWN.md#5-phase-2-work-package-catalog--ai-trust-mcp-writes--boosts-waves-w7w8-38-wps) | Phase 2 foundation spine (`6` concurrent agents freezing P2 DTOs, RRF/IQR/hex SQL, Offer/AgentAction/Boost domain, Gemini SDK) | **`W7a -> W7b` Checkpoint:** P2 Zod DTOs build, `SP-07` k-anon & RRF SQL pass, P2 domain `>= 90%` cov, Gemini mock/fault draft & embed tests pass; tag `gate/W7a-passed` |
| **`W7b`** | **14** (`14 P2`) | `P2-API-01..06` (6), `P2-WRK-01..05` (5), `P2-MCP-01..03` (3) · [Backlog §5 W7](./15_WORK_BREAKDOWN.md#5-phase-2-work-package-catalog--ai-trust-mcp-writes--boosts-waves-w7w8-38-wps) | 14 disjoint backend/worker/MCP WPs (~10 slots in 2 sub-batches or 14 parallel); enables `FEATURE_MCP_WRITES=true` + OAuth 2.1 + 33 MCP tools | **`W7b -> W8a` Checkpoint:** All 6 P2 API groups, 5 P2 worker pipelines, and full 33-tool/4-resource/5-prompt OAuth 2.1 MCP server build & pass typecheck; tag `gate/W7b-passed` |
| **`W8a`** | **11** (`11 P2`) | `P2-CNTR-02`, `P2-APP-01..10` · [Backlog §5 W8](./15_WORK_BREAKDOWN.md#5-phase-2-work-package-catalog--ai-trust-mcp-writes--boosts-waves-w7w8-38-wps) | `P2-CNTR-02` freezes P2 OpenAPI/Dart models -> `P2-APP-01..09` (9 Flutter P2 tracks) -> `P2-APP-10` ARB parity sync | **`W8a -> W8b` Checkpoint:** `oasdiff breaking` zero `/v1` regressions, clean `git diff` on generated Dart models, `flutter analyze` + `flutter gen-l10n` + P2 unit tests green; tag `gate/W8a-passed` |
| **`W8b`** | **7** (`7 P2`) | `P2-QA-01..06`, `P2-SEC-01` · [Backlog §5 W8](./15_WORK_BREAKDOWN.md#5-phase-2-work-package-catalog--ai-trust-mcp-writes--boosts-waves-w7w8-38-wps) | 7 concurrent QA/Eval/Security WPs verifying Phase 2 AI, HITL, concurrency, red-team & 50k load | **`Gate G2` (Phase 2 Exit — `01 §13.3`):** **`P2-QA-06`** signs off `RC-01/02/04/06`, NL `>= 90%`, MAPE `<= 15%`, AI Draft `>= 70%`, Scam/pHash `>= 90%`, MCP 28-prompt `>= 95%`, `100%` 8-case red-team defense, Patrol P2, 50k `k6` load; tag `gate/W8-passed` + **`v2.0.0`** |
| **`W9`** | **11** (`11 P3`) | `P3-CNTR-01`, `P3-DB-01`, `P3-DOM-01`, `P3-INT-01`, `P3-API-01..03`, `P3-WRK-01`, `P3-MCP-01`, `P3-ADM-01..02` · [Backlog §6](./15_WORK_BREAKDOWN.md#6-phase-3--phase-4-work-package-catalog-waves-w9w12-29-wps) | 11 WPs (~10 slots): P3 contracts, Kochi `>= 500` seed, Visit/Review/Appeal/Wildlife, Visits/KYC/Admin APIs, Auto-Answer WRK, MCP policies, `admin/` shell & queue | **`W9 -> W10` Checkpoint:** P3 contracts synced, `>= 500` Kochi listings seeded, 4-eyes appeal & wildlife `100%` checks pass, `admin/` shell + queue build cleanly; tag `gate/W9-passed` |
| **`W10`** | **9** (`9 P3`) | `P3-ADM-03..04`, `P3-APP-01..03`, `P3-QA-01..03`, `P3-SEC-01` · [Backlog §6](./15_WORK_BREAKDOWN.md#6-phase-3--phase-4-work-package-catalog-waves-w9w12-29-wps) | 9 WPs completing `admin/` UI, Flutter P3 features, 5 P3 modes QA, 5× 250k scale load, Patrol (`J-10`/`J-17`), and KYC/SLA audit | **`Gate G3` (Kochi Scale Exit — `01 §13.4`):** **`P3-SEC-01`** signs off 5 P3 modes, `>= 500` Kochi listings, 5× `250k` `k6` SLAs, `< 4 h` moderation SLA drill, zero raw Aadhaar/PAN DPDP audit; tag `gate/W10-passed` + **`v3.0.0`** |
| **`W11`** | **6** (`6 P4`) | `P4-CNTR-01`, `P4-DB-01`, `P4-DOM-01`, `P4-API-01..02`, `P4-APP-01` · [Backlog §6](./15_WORK_BREAKDOWN.md#6-phase-3--phase-4-work-package-catalog-waves-w9w12-29-wps) | 6 concurrent WPs: public developer API contracts, multi-city DB (`0003_p4_platform`), reservation/partner machines & APIs, `web/` SSR/SEO consumer app | **`W11 -> W12` Checkpoint:** `0003_p4_platform` migrates cleanly, public REST API & partner/reservation suites pass (`RESERVATIONS_COMPLIANCE_APPROVED` gated), `web/` builds; tag `gate/W11-passed` |
| **`W12`** | **3** (`3 P4`) | `P4-DOCS-01`, `P4-QA-01`, `P4-SEC-01` · [Backlog §6](./15_WORK_BREAKDOWN.md#6-phase-3--phase-4-work-package-catalog-waves-w9w12-29-wps) | 3 closing WPs: developer portal, Lighthouse (`Perf >= 85`, `a11y >= 95`) + public API regression, RBI/partner legal compliance sign-off | **`Gate G4` (Platform Exit — `01 §13.5`):** **`P4-SEC-01`** signs off Lighthouse budgets, 100% public API contract regression, partner SLAs & RBI payment/escrow compliance; tag `gate/W12-passed` + **`v4.0.0`** |

### 4.4 Phase Release Gate Unlock Criteria (`Gate G0`–`Gate G4`)

1. **`Gate G0` (Phase 0 Exit — `W3`, `P0-QA-02`, `v0.1.0`):**
   - `00_FOUNDATION_DECISIONS.md v1.1` ratified in `DECISIONS.md` (`REC-01..06` + `PCC-*` resolved).
   - `prisma migrate deploy` + `prisma db seed` idempotently load `>= 320` Kerala listings across 36 MVP leaf categories and 21 localities.
   - `SP-01`..`SP-06` (`packages/db`), `@sellox/domain` (`>= 90%` cov), and `RC-03` refresh-reuse theft race (`api/`) pass on real Postgres+PostGIS+Redis containers.
   - `openapi:generate` + `codegen:dart` + `flutter analyze` + `openapi_contract_test.dart` + 6-mode `en`/`ml` boot smoke (`#4F46E5`, `#059669`, `#DC2626`, `#7C3AED`, `#0891B2`, `#B45309`) pass cleanly.
2. **`Gate G1` (Phase 1 MVP Launch — `W6`, `P1-QA-09`, `v1.0.0`):**
   - **100% of P0 stories (`EP-01`..`EP-21`)** verified across **90 P0+P1 WPs**; **0 open P0/S1 bugs**; **0 PII/privacy defects** across `/v1/*` and `/mcp`.
   - `>= 500` active listings in TVM (`>= 50` per concrete MVP mode); cold start `<= 2.0 s`; split-ABI APK `<= 25 MB`; 7+1 MCP read tools `>= 98%` success; `2×` `k6` load SLAs (`L-01..L-05`) pass.
   - `en`/`ml` linguistic + TalkBack/VoiceOver sign-off and Play/App Store compliance assets complete.
3. **`Gate G2` (Phase 2 AI & Trust — `W8b`, `P2-QA-06`, `v2.0.0`):**
   - **100% of P1 stories** passing across **38 P2 WPs** (`128` cumulative); all concurrency races (`RC-01`..`RC-06`) passing with zero relaxed assertions.
   - Eval thresholds met: NL `>= 90%`, Fair-Price MAPE `<= 15%` (`100% UNKNOWN` `< 5` peers), AI Draft `>= 70%` (`<= 8.0 s`), pHash/Chat Scam `>= 90%` (`FPR < 3%`), MCP 28-prompt `>= 95%`, 8 prompt-injection red-team cases `100%` defense.
   - OAuth 2.1 + PKCE (`S256`) + DCR security review, signed payment webhook HMAC check, and `50k` `k6` load SLAs signed off.
4. **`Gate G3` (Phase 3 Deals, Admin & Kochi — `W10`, `P3-SEC-01`, `v3.0.0`):**
   - Next.js 15 `admin/` console (`>= 75%` cov, RBAC, 4-eyes appeal block) live; `< 4 h` median moderation SLA verified in ops drill.
   - `>= 500` Kochi listings active; all 5 Phase 3 modes (`fashion`, `hobbies`, `pets`, `commercial`, `free`) verified with `100%` `pets` wildlife policy accuracy.
   - `5×` Phase 2 scale load tests (`L-01`..`L-04` on `250k` rows/embeddings) + full `J-01`..`J-22` Patrol E2E + zero raw Aadhaar/PAN DPDP KYC audit signed off.
5. **`Gate G4` (Phase 4 Platform — `W12`, `P4-SEC-01`, `v4.0.0`):**
   - Consumer `web/` SSR/SEO app achieves Lighthouse Performance `>= 85` and Accessibility `>= 95`.
   - Public REST API + interactive developer portal published with 100% contract regression pass; RBI Payment Aggregator / legal compliance and partner SLAs signed off before enabling production reservations.

---

## 5. The Integration Gate Protocol

Between every Wave (`W0` -> `W1` -> `W2` -> `W3` [`Gate G0`] -> `W4` -> `W5` -> `W6` [`Gate G1`] -> `W7a` -> `W7b` -> `W8a` -> `W8b` [`Gate G2`] -> `W9` -> `W10` [`Gate G3`] -> `W11` -> `W12` [`Gate G4`]), **no next-wave agent may be launched** until the `Architect / Integrator Agent` completes all **8 steps** of the Integration Gate Protocol in order:

### Step-by-Step Gate Checklist (`Architect / Integrator Agent`)

1. **Step 1 — Collect Handoffs & Triage Contract Decisions (`DECISIONS.md`):**
   - Read every `docs/execution/HANDOFFS/<WP-ID>.md` from the finishing wave.
   - Verify each WP reported zero out-of-scope file edits (`git diff --stat gate/W<N-1>-passed..wp/<WP-ID>`) against its `Exact Files/Folders Owned` in `15_WORK_BREAKDOWN.md`.
   - Review all `Proposed Contract Changes`; record accepted/rejected decisions (`REC-*`, `PCC-*`, `DEC-NNN`) in `docs/execution/DECISIONS.md` and amend `00_FOUNDATION_DECISIONS.md` (bumping minor/patch version + changelog per `00 §15`) **before** merging code if a contract update is approved.

2. **Step 2 — Deterministic Merge Order (DAG Topological Order):**
   Merge completed `wp/*` branches into a staging integration branch `gate/W<N>-candidate` (never blindly onto `main`) strictly following the monorepo DAG (`02 §3`):
   ```text
   1. contracts / config / tooling
   2. packages/db (schema -> migrations -> seeders -> queries)
   3. packages/intelligence
   4. packages/domain
   5. api/ (plugins/realtime -> modules/* -> app.ts wiring)
   6. workers/ (processors/schedulers -> index.ts wiring)
   7. mcp/ & packages/mcp-stdio
   8. admin/ (W9–W10) & web/ (W11–W12)
   9. app/ (core/* -> features/* -> app_router.dart & app_{en,ml}.arb wiring)
   10. packages/test-helpers, infra/, .github/workflows/, integration_test/, tooling/load/
   ```

3. **Step 3 — Reconcile Hot-Spot Composition & Parity Checks:**
   - **API (`W5` `P1-API-11` / Gate):** Verify all `api/src/modules/<m>/` plugins and BullMQ queue producers are registered cleanly inside `api/src/app.ts` and `api/src/plugins/queues.ts`.
   - **Workers (`W5` `P1-WRK-06` / Gate):** Verify all `workers/src/processors/*.ts` and `workers/src/schedulers/*.ts` are registered cleanly inside `workers/src/index.ts`.
   - **Flutter Router (`W5` `P1-APP-20` / `W8a` `P2-APP-09`):** Verify all feature routes are composed into `app/lib/core/router/app_router.dart` (`StatefulShellRoute.indexedStack` + root routes).
   - **Flutter ARB Localization (`W5` `P1-APP-21` / `W8a` `P2-APP-10`):** Run strict deterministic fragment merge (when `PCC-03-Layout` fragments are present) and bilingual parity verification:
     ```bash
     python3 tooling/scripts/merge-arb.py --strict
     cd app && flutter gen-l10n && flutter test test/unit/core/l10n_arb_parity_test.dart
     ```
     *(Fails immediately if duplicate keys exist across slices or any placeholder/plural mismatches occur between `en` and `ml`.)*

4. **Step 4 — Contract & Codegen Synchronization:**
   ```bash
   pnpm --filter @sellox/contracts build
   pnpm --filter @sellox/db exec prisma generate
   pnpm --filter @sellox/api openapi:generate
   oasdiff breaking origin/main packages/contracts/openapi.json --fail-on ERR
   pnpm --filter @sellox/contracts codegen:dart
   cd app && dart run build_runner build --delete-conflicting-outputs
   ```
   Verify `git diff --exit-code packages/contracts/openapi.json app/lib/core/api/generated/` once committed to `gate/W<N>-candidate`.

5. **Step 5 — Full Automated Verification Suite:**
   ```bash
   # TypeScript workspace checks & coverage
   pnpm turbo typecheck lint build
   pnpm turbo test:cov

   # Fresh DB migration & idempotent seed check
   DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma migrate deploy
   DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma db seed
   DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma db seed

   # Flutter analysis, unit, contract & golden tests
   cd app
   flutter analyze
   flutter test --coverage
   flutter test test/contracts/openapi_contract_test.dart
   flutter test test/goldens/
   ```

6. **Step 6 — Runtime Boot Smoke Test (`infra/docker/docker-compose.yml`):**
   - Start `postgres` (`:5433`), `redis` (`:6380`), `minio` (`:9000/:9001`).
   - Boot `api` (`:4100`), `mcp` (`:4200`), and `workers`; verify `GET http://localhost:4100/health`, `GET http://localhost:4100/readyz`, `GET http://localhost:4200/readyz`, `(in W9+) admin (:4300)`, and `(in W11+) web` all return `200 OK`.
   - Run Phase-Gate E2E / security / eval / `k6` suites (`Gate G0`, `Gate G1`, `Gate G2`, `Gate G3`, `Gate G4`).

7. **Step 7 — Fast-Forward Merge, Tag & Cleanup:**
   - Merge `gate/W<N>-candidate` to `main` (fast-forward or squash-clean per Gate).
   - Tag `git tag -a gate/W<N>-passed -m "Wave W<N> Gate passed"` (plus `gate/W7a-passed` / `gate/W8a-passed` for sub-waves, and `v0.1.0`/`v1.0.0`/`v2.0.0`/`v3.0.0`/`v4.0.0` at Phase Gates `G0`–`G4`).
   - Prune merged worktrees (`git worktree remove ...`) and delete merged `wp/*` branches.

8. **Step 8 — Update Live Board & Dispatch Next Wave:**
   - Update `docs/execution/STATUS.md` (flipping verified WPs to `DONE`, recomputing summary counters, updating `Current Gate` and `Active Wave`, and appending `W7`–`W12` at `Gate G1` sign-off).
   - Dispatch all next-wave Work Package prompts concurrently (or in ~10-agent batches for waves `> 10` WPs) in isolated workspaces branched from `gate/W<N>-passed`.

---

## 6. Work Package Prompting & Handoff Protocol

### 6.1 Copy-Paste Work Package Briefing Template

Copy this exact structure when briefing any subagent or external coding session:

````markdown
## Work Package Brief: <WP-ID> — <Short Title>

- **Wave:** <W0..W12 / W7a..W8b> (Phase <0..4>)
- **Agent Role:** <Exact Role from 14 §2 / 15_WORK_BREAKDOWN.md>
- **Base Ref / Tag:** `gate/W<N-1>-passed` *(or `gate/W7a-passed` / `gate/W8a-passed`)*
- **Branch Name:** `wp/<WP-ID>-<kebab-slug>`
- **Isolated Workspace:** `../sellox-wt/<WP-ID>` (or IDE `share` workspace)

### 1. Context & Goal
<2–4 sentences explaining what exists at `gate/W<N-1>-passed` and the exact capability this WP delivers.>

### 2. Canonical References (Read Before Coding)
- `AGENTS.md` (Repository constitution, zero-drift & forbidden-import rules)
- `docs/00_FOUNDATION_DECISIONS.md` (Canonical contract — wins on any conflict; cite exact §§)
- `docs/execution/DECISIONS.md` (Approved `REC-*`, `PCC-*`, `DEC-*` resolutions)
- <Domain-specific spec docs + exact §§>
- `docs/15_WORK_BREAKDOWN.md` (Authoritative WP spec & verification command)
- `docs/12_TESTING_QA_STRATEGY.md` (§9.1 local verification commands)
- `docs/14_EXECUTION_PLAN_MULTI_AGENT.md` (§3.2 File Ownership, §7 Recovery Playbooks)

### 3. Exact File Write Scope (Allowed Writes ONLY)
- `<exact/files/or/folders/from/15_WORK_BREAKDOWN.md>`
- `docs/execution/HANDOFFS/<WP-ID>.md`

### 4. Forbidden Files & Boundaries
- **DO NOT** modify `docs/00_FOUNDATION_DECISIONS.md`, `docs/execution/STATUS.md`, `packages/contracts/**`, `packages/db/prisma/schema.prisma`, `app/lib/core/api/generated/**`, `app/lib/core/router/app_router.dart`, `app/lib/core/l10n/arb/app_{en,ml}.arb`, `api/src/app.ts`, `workers/src/index.ts`, or any unassigned module/feature unless explicitly owned by this WP.
- **DO NOT** import forbidden cross-layer packages (`02 §3` / `07 §2.1`).

### 5. Implementation & Architectural Constraints
- <Concrete invariants: e.g., fuzzing, optimistic `version`, Idempotency-Key, `en`/`ml`, `48×48dp` tap targets, PII stripping, etc.>
- If you discover any missing canonical identifier or contract bug, log it in your Handoff under Contract Change Escalations (`docs/execution/HANDOFFS/README.md`) rather than mutating locked files.

### 6. Required Tests & Verification Commands
```bash
<Exact Verification Command from 15_WORK_BREAKDOWN.md>
```

### 7. Definition of Done (DoD)
- [ ] All files changed lie strictly inside §3 (`git diff --name-only` verified).
- [ ] All §6 commands exit `0` after the final edit with zero skipped security/privacy assertions.
- [ ] Zero PII / private `location` leaks verified.
- [ ] Handoff file written at `docs/execution/HANDOFFS/<WP-ID>.md`.

### 8. Handoff Output Format
Write `docs/execution/HANDOFFS/<WP-ID>.md` following `docs/execution/HANDOFFS/README.md` (summarized in `14 §6.3`) and return a concise summary with commit SHA, verbatim verification output, and any escalations.
````

---

### 6.2 Four Concrete Ready-to-Run Work Package Briefings

#### Example 1: `P0-DB-02` — Spatial Triggers, Weighted FTS, pHash Bands & Indexes Migration (`0002`) + DB Utils (`W1`)

````markdown
## Work Package Brief: P0-DB-02 — Spatial Triggers, Weighted FTS, pHash Bands & Indexes Migration (0002) + DB Utils

- **Wave:** W1 (Phase 0 — Foundations)
- **Agent Role:** DB & Infra Agent (Database / PostGIS Engineer)
- **Base Ref / Tag:** `gate/W0-passed`
- **Branch Name:** `wp/P0-DB-02-spatial-triggers-and-utils`
- **Isolated Workspace:** `../sellox-wt/P0-DB-02`

### 1. Context & Goal
`gate/W0-passed` provides the monorepo workspace (`P0-INFRA-01`), Docker PG16 PostGIS+pgvector stack (`P0-INFRA-03`), `@sellox/config` (`P0-CNTR-01`), and `@sellox/contracts` core enums/schemas (`P0-CNTR-02`). Concurrently with `P0-DB-01` (which authors `schema.prisma` and `0000`/`0001` migrations in `W1`), implement migration `0002_spatial_triggers_and_indexes/migration.sql`, `verify_invariants.sql`, and the zero-overlap TypeScript DB utilities (`fuzz.ts`, `publicCode.ts`, `idempotency.ts`).

### 2. Canonical References (Read Before Coding)
- `docs/00_FOUNDATION_DECISIONS.md` (§1 D-22/D-25/D-26, §4, §5, §6, §13, §14)
- `docs/03_DATABASE_DESIGN.md` (§4.2–4.4, §5.1–5.2, §7.3, §8.1)
- `docs/10_DOMAIN_LIFECYCLES.md` (§7.4 `uq_offers_one_accepted_per_listing`)
- `docs/15_WORK_BREAKDOWN.md` (`P0-DB-02` specification)

### 3. Exact File Write Scope (Allowed Writes ONLY)
- `packages/db/prisma/migrations/0002_spatial_triggers_and_indexes/migration.sql`
- `packages/db/prisma/sql/verify_invariants.sql`
- `packages/db/src/utils/fuzz.ts`
- `packages/db/src/utils/publicCode.ts`
- `packages/db/src/utils/idempotency.ts`
- `docs/execution/HANDOFFS/P0-DB-02.md`

### 4. Forbidden Files & Boundaries
- **DO NOT** modify `packages/db/package.json`, `packages/db/prisma/schema.prisma`, `migrations/0000_extensions/*`, `migrations/0001_initial_schema/*`, `packages/db/src/client.ts`, `packages/db/src/index.ts` (owned concurrently in `W1` by `P0-DB-01`), `packages/db/src/queries/**` (`W2` `P0-DB-03`), `packages/db/prisma/seed*.ts` (`W2` `P0-DB-04`), or `packages/db/test/**` (`W3` `P0-QA-02`).
- **DO NOT** modify `docs/00_FOUNDATION_DECISIONS.md`, `packages/contracts/**`, `packages/domain/**`, `api/**`, or `app/**`.
- **DO NOT** import `fastify`, `socket.io`, `bullmq`, `@sellox/domain`, or `@sellox/intelligence` inside `packages/db` (`02 §3`).

### 5. Implementation & Architectural Constraints
- **Triggers & Indexes (`0002_spatial_triggers_and_indexes/migration.sql`):**
  - Prefix DDL with `SET lock_timeout = '2s'; SET statement_timeout = '30s';`.
  - Implement `public.sellox_extract_attr_text(jsonb)` + weighted (`A`/`B`/`C`) bilingual `english` + `simple` `unaccent` trigger (`trg_listings_search_tsv`) on `listings.search_tsv`.
  - Implement `trg_listings_spatial` enforcing SRID 4326 on `location` & `public_location`, syncing `public_lat` / `public_lng`, running `ST_MakeValid` + `ST_ForcePolygonCCW` on `boundary`, rejecting degenerate `<= 0 m²` polygons, and computing `boundary_area_cent = ROUND((ST_Area(boundary) / 40.468564224)::numeric, 2)`.
  - Implement `trg_listing_media_phash_bands` (`phash_band0..3`), `trg_localities_polygon`, `trg_saved_searches_polygon`, partial GiST/GIN/HNSW indexes, `CHECK` constraints, and `uq_offers_one_accepted_per_listing`.
- **Invariant SQL (`prisma/sql/verify_invariants.sql`):** Deterministic SQL assertions verifying required triggers, partial indexes, and `uq_offers_one_accepted_per_listing` exist post-migration.
- **Utilities (`src/utils/`):**
  - `fuzz.ts`: Deterministic `HMAC-SHA256(LOCATION_FUZZ_SECRET, listingId + ':' + fuzzEpoch)` annulus `[250, 600)` m + coastal/district clamp (`03 §8.1`).
  - `publicCode.ts`: Crockford base-32 `SX-XXXXXX` listing public code generator.
  - `idempotency.ts`: Optimistic `version` CAS helper and payload digest verification helper.

### 6. Required Tests & Verification Commands
```bash
pnpm --filter @sellox/db exec tsc --noEmit && ls packages/db/prisma/migrations/0002_spatial_triggers_and_indexes/migration.sql
```
*(Note: When `P0-DB-01` is integrated at the `W1 -> W2` Checkpoint, `Architect` runs `DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma migrate deploy` and `psql "$DIRECT_URL" -f packages/db/prisma/sql/verify_invariants.sql`.)*

### 7. Definition of Done (DoD)
- [ ] All SQL triggers (`search_tsv`, spatial/CCW/`boundary_area_cent`, `phash_band0..3`), constraints, partial indexes, and `verify_invariants.sql` are complete and idempotent.
- [ ] `fuzz.ts`, `publicCode.ts`, and `idempotency.ts` typecheck cleanly under strict TS with zero forbidden imports.
- [ ] Exact §6 command exits `0` and all changed paths stay strictly inside §3.
- [ ] Handoff written to `docs/execution/HANDOFFS/P0-DB-02.md`.
````

---

#### Example 2: `P1-MCP-01` — Streamable HTTP Host, Session Store, PAT Auth & Atomic Quota Limiter (`W2`)

````markdown
## Work Package Brief: P1-MCP-01 — mcp/ Streamable HTTP Host, Redis Session Store, PAT Auth & Atomic Quota Limiter

- **Wave:** W2 (Phase 1 — Infrastructure & Host Foundations)
- **Agent Role:** MCP Server Agent (MCP Platform Engineer)
- **Base Ref / Tag:** `gate/W1-passed`
- **Branch Name:** `wp/P1-MCP-01-mcp-host-session-auth-quota`
- **Isolated Workspace:** `../sellox-wt/P1-MCP-01`

### 1. Context & Goal
`gate/W1-passed` delivers monorepo tooling/ESLint DAG rules (`P0-INFRA-01/02`), `@sellox/config` (`P0-CNTR-01`), `@sellox/contracts` (`P0-CNTR-02/04`), and `@sellox/db` Prisma 6 client (`P0-DB-01`). Build the standalone Streamable HTTP MCP server (`mcp/`, port `4200`), health/readiness probes, DNS-rebinding Origin allowlist, Redis session binding (`mcp:sess:{sessionId}`), PAT authentication (`sx_pat_*`), atomic Lua quota limiter, and `auth_quota.test.ts`. *(Redaction/audit writer runs in `W3` `P1-MCP-02`, `packages/mcp-stdio` runs in `W3` `P1-MCP-03`, and the 7+1 read tools run in `W4` `P1-MCP-04`.)*

### 2. Canonical References (Read Before Coding)
- `docs/00_FOUNDATION_DECISIONS.md` (§3, §11, §13, §14 `30/hr/IP` anon, `600/day` free, `10000/day` pro)
- `docs/02_SYSTEM_ARCHITECTURE.md` (§4.3)
- `docs/05_MCP_SERVER_SPEC.md` (§2.1, §2.4, §3.1–3.3)
- `docs/15_WORK_BREAKDOWN.md` (`P1-MCP-01` specification)

### 3. Exact File Write Scope (Allowed Writes ONLY)
- `mcp/package.json`
- `mcp/tsconfig.json`
- `mcp/vitest.config.ts`
- `mcp/src/index.ts`
- `mcp/src/server.ts`
- `mcp/src/transport/streamableHttp.ts`
- `mcp/src/transport/sessionStore.ts`
- `mcp/src/auth/patAuth.ts`
- `mcp/src/ratelimit/quotaLua.ts`
- `mcp/test/auth_quota.test.ts`
- `docs/execution/HANDOFFS/P1-MCP-01.md`

### 4. Forbidden Files & Boundaries
- **DO NOT** create or edit `mcp/src/redact/**`, `mcp/src/audit/**` (`W3` `P1-MCP-02`), `packages/mcp-stdio/**` (`W3` `P1-MCP-03`), or `mcp/src/tools/**` (`W4` `P1-MCP-04`).
- **DO NOT** modify `api/**`, `workers/**`, `app/**`, `packages/db/**`, `packages/domain/**`, `packages/contracts/**`, or `docs/00_FOUNDATION_DECISIONS.md`.
- **DO NOT** import `fastify` or `bullmq` inside `mcp/` (`02 §3`).

### 5. Implementation & Architectural Constraints
- **Transport (`streamableHttp.ts`, `sessionStore.ts`):**
  - Serve `POST /mcp`, `GET /mcp` (SSE w/ `20s` heartbeat), `DELETE /mcp`, plus `GET /health`, `/healthz`, `/readyz` (checking Neon `SELECT 1`, Redis `PING`, and `${API_INTERNAL_BASE_URL}/health`).
  - Set `serverInfo = { name: "sellox", version }` matching `mcp/package.json` (`00 §11`).
  - Store sessions in Redis `mcp:sess:{sessionId}` (`1800s` TTL) with strict `principalHash` binding (`403 FORBIDDEN` on cross-user `Mcp-Session-Id` hijack) and Origin allowlist check against `CORS_ALLOWED_ORIGINS` (`05 §2.1`).
- **PAT Auth & Atomic Lua Quota (`patAuth.ts`, `quotaLua.ts`):**
  - Tier 0 Anonymous: `30` tool calls/hr/IP, `10` RPM; `export_results` denied (`UNAUTHORIZED`).
  - Tier 1 PAT (`Bearer sx_pat_<8>_<32B>`): SHA-256 lookup cached in Redis `auth:pat:{sha256}` (`60s` TTL) -> `api_tokens` (`kind = 'PAT'`, active user, not revoked/expired); `600` calls/day Free (`10,000` Pro) summed per `userId` via atomic Redis Lua script emitting `RateLimit-*` and `Retry-After` headers.

### 6. Required Tests & Verification Commands
```bash
pnpm --filter @sellox/mcp build && pnpm --filter @sellox/mcp test test/auth_quota.test.ts
```

### 7. Definition of Done (DoD)
- [ ] `POST/GET/DELETE /mcp`, `/health`, `/healthz`, `/readyz`, Origin allowlist, and session hijack `403` verified.
- [ ] PAT SHA-256 verification and atomic Lua quota ceilings (`30/hr/IP` anon, `600/day` free, `10,000/day` pro) pass in `mcp/test/auth_quota.test.ts`.
- [ ] Zero forbidden imports (`fastify`, `bullmq`) and all modified paths strictly inside §3.
- [ ] Handoff written to `docs/execution/HANDOFFS/P1-MCP-01.md`.
````

---

#### Example 3: `P1-API-02` — API Map Viewport Clustering & OSRM/Valhalla Travel ETA Routes (`W3`)

````markdown
## Work Package Brief: P1-API-02 — API Map Viewport Clustering & OSRM/Valhalla Travel ETA Routes

- **Wave:** W3 (Phase 1 — Shared Infrastructure & Core Services)
- **Agent Role:** Backend API Agent (Backend Spatial API Engineer)
- **Base Ref / Tag:** `gate/W2-passed`
- **Branch Name:** `wp/P1-API-02-map-clustering-and-eta`
- **Isolated Workspace:** `../sellox-wt/P1-API-02`

### 1. Context & Goal
`gate/W2-passed` includes Fastify 5 core plugins (`P0-API-01`), frozen Phase 1 Zod DTOs + Dart sync (`P1-CNTR-01`), and `@sellox/db` typed spatial raw-SQL `Q1` helpers (`P0-DB-03`). Implement the `api/src/modules/map/` plugin serving `GET /v1/map/listings` with PostGIS spatial clustering, fuzzed `public_location` pins, `z >= 14`/`15` simplified `real_estate` `EXACT` plot polygons, Redis `45 s` tile caching with single-flight stampede guard, promoted pin caps, and graceful OSRM/Valhalla travel ETA batching. *(Note: `/v1/search` & `/v1/intel/market-stats` belong to `W4` `P1-API-05`, root `api/src/app.ts` wiring belongs to `W5` `P1-API-11`, and integration/security suites belong to `W6` `P1-QA-01` / `P1-SEC-01`.)*

### 2. Canonical References (Read Before Coding)
- `docs/00_FOUNDATION_DECISIONS.md` (§7 `GET /v1/map/listings`, §8, §13, §14)
- `docs/01_PRODUCT_REQUIREMENTS.md` (`US-03.01..03.04`, §9.2 graceful degradation)
- `docs/02_SYSTEM_ARCHITECTURE.md` (§5.1, §6.3 tile caching)
- `docs/03_DATABASE_DESIGN.md` (§6 `Q1`)
- `docs/04_BACKEND_API_SPEC.md` (§2.4 `GET /v1/map/listings`)
- `docs/15_WORK_BREAKDOWN.md` (`P1-API-02` specification)

### 3. Exact File Write Scope (Allowed Writes ONLY)
- `api/src/modules/map/routes.ts`
- `api/src/modules/map/service.ts`
- `api/src/modules/map/routingClient.ts`
- `docs/execution/HANDOFFS/P1-API-02.md`

### 4. Forbidden Files & Boundaries
- **DO NOT** edit `api/src/app.ts` (`W5` `P1-API-11`), `api/src/server.ts`, `api/src/plugins/**`, `api/src/realtime/**`, `api/src/modules/search/**`, `api/src/modules/intel/**`, or any other module.
- **DO NOT** edit `packages/contracts/**`, `packages/db/**`, `packages/domain/**`, `packages/intelligence/**`, or `docs/00_FOUNDATION_DECISIONS.md`.
- Export a clean Fastify plugin (`registerMapRoutes`) so `P1-API-11` (`W5`) mounts it into `api/src/app.ts` with zero conflicts.

### 5. Implementation & Architectural Constraints
- **Spatial & Privacy (`routes.ts`, `service.ts`):**
  - Validate `bbox` (`span <= 5°`, else `400 VALIDATION_ERROR`), `zoom` (`1..20`), `mode`, `category`, `listingType`, `priceMin`/`Max`, `condition[]`, `polygon`, `since`, and dynamic `attr.*` filters (`/^[a-z0-9_]+$/` strictly enforced before `$queryRaw`).
  - Query strictly over `public_location` via `packages/db` `Q1` helpers (never private `listings.location`); exclude bidirectional `blocks` if authenticated.
  - Enforce hard total cap **`<= 200`** items (`clusters.length + pins.length <= 200`), clustering via `ST_ClusterDBSCAN` / `ST_SnapToGrid` at low zoom and returning individual fuzzed pins + simplified `ST_AsGeoJSON(boundary)` ONLY for `real_estate` `EXACT` listings at `zoom >= 14`/`15` (never for `APPROXIMATE`).
  - Reserve up to **15%** (max `30`) promoted pins (`isPromoted: true`).
  - Cache responses in Redis (`map:tile:{mode}:z{zoomBucket}:{tileXY}:{filterHash}`, `45 s` TTL) with `SET NX PX 3000` single-flight stampede guard.
- **Routing ETA (`routingClient.ts`):** Batch optional `ROUTING_BASE_URL` (OSRM/Valhalla) calls for `travelMode` (`walk`, `two_wheeler`, `car`) with bounded timeout; degrade gracefully to geodesic metres (omitting ETA rather than returning `5xx`) when `ROUTING_BASE_URL` is unreachable/times out.

### 6. Required Tests & Verification Commands
```bash
pnpm --filter @sellox/api build && pnpm --filter @sellox/api exec tsc --noEmit
```

### 7. Definition of Done (DoD)
- [ ] `GET /v1/map/listings` DTO contracts, `Q1` spatial clustering, `<= 15%` promoted cap, `EXACT`-only simplified boundaries, Redis tile cache, and OSRM fallback build with zero TypeScript errors.
- [ ] Zero private `location` or seller PII fields projected anywhere in `service.ts` / `routes.ts`.
- [ ] Exact §6 command exits `0` and all modified paths stay strictly inside §3.
- [ ] Handoff written to `docs/execution/HANDOFFS/P1-API-02.md`.
````

---

#### Example 4: `P1-APP-08` — Flutter Explore Map Feature (`features/explore/` — `/explore`) (`W4`)

````markdown
## Work Package Brief: P1-APP-08 — Flutter Explore Map Feature (features/explore/ — /explore)

- **Wave:** W4 (Phase 1 — Peak Parallel Feature Wave)
- **Agent Role:** Flutter Feature Agent (Flutter Map Feature Engineer)
- **Base Ref / Tag:** `gate/W3-passed` *(Gate G0 signed off via `P0-QA-02`)*
- **Branch Name:** `wp/P1-APP-08-explore-map-screen`
- **Isolated Workspace:** `../sellox-wt/P1-APP-08`

### 1. Context & Goal
`gate/W3-passed` delivers Phase 0 Gate `G0` sign-off (`P0-QA-02`), onboarding/auth shell (`P0-APP-06`), frozen P1 Dart `freezed` DTOs (`core/api/generated/`), shared `Sx*` map pins/cards/fair-price widgets (`P1-APP-01`), dynamic facet filter sheet (`P1-APP-02`), and `LocationService` + `CachedTileProvider` (`P1-APP-03`). Implement the complete `/explore` feature module (`app/lib/features/explore/**`) and unit test suite (`app/test/unit/features/explore_test.dart`), leaving `app_router.dart` and unified `app_{en,ml}.arb` untouched for `W5` wiring (`P1-APP-20`, `P1-APP-21`).

### 2. Canonical References (Read Before Coding)
- `docs/00_FOUNDATION_DECISIONS.md` (§4.1, §8, §12 `/explore`, §13)
- `docs/01_PRODUCT_REQUIREMENTS.md` (`EP-03`, `US-03.01..03.04`)
- `docs/06_UI_DESIGN_SYSTEM.md` (§5, §7.2, §8.1)
- `docs/07_FLUTTER_APP_ARCHITECTURE.md` (§2.1, §8)
- `docs/08_PAGE_SPECS_DISCOVERY.md` (§5 Page 5: Explore Map Home `/explore`)
- `docs/15_WORK_BREAKDOWN.md` (`P1-APP-08` specification)

### 3. Exact File Write Scope (Allowed Writes ONLY)
- `app/lib/features/explore/**`
- `app/test/unit/features/explore_test.dart`
- `docs/execution/HANDOFFS/P1-APP-08.md`

### 4. Forbidden Files & Boundaries
- **DO NOT** modify `app/lib/core/router/app_router.dart` (`W5` `P1-APP-20`), `app/lib/core/l10n/arb/app_en.arb`, `app/lib/core/l10n/arb/app_ml.arb`, `app/lib/core/l10n/generated/**` (`W5` `P1-APP-21`), `app/lib/core/api/**`, `app/lib/core/theme/**`, `app/lib/core/mode/**`, `app/lib/core/widgets/**`, `app/pubspec.yaml`, or any other `app/lib/features/*` directory (`P1-APP-09..19` run concurrently in `W4`).
- **DO NOT** violate feature layer rules (`07 §2.1`): `presentation/` must never import `data/` or `Dio`, and `domain/` must remain pure Dart.

### 5. Implementation & Architectural Constraints
- **Map Initialization & Fallback (`08 §5.4`):**
  - Acquire foreground GPS (`whileInUse` single fix via `LocationService`) or manual onboarding origin; on denial/timeout, center on Technopark Phase 1 (`8.5581, 76.8816`, zoom `14`) with zero repeated permission loops.
  - Render `flutter_map` with `CachedTileProvider`, `minZoom: 7` (`bbox` span `<= 5°` guard), and visible `MAP_TILE_ATTRIBUTION` (`00 D-16`).
- **Debounced Fetch & Mode-Switch Isolation (`07 §3.2`):**
  - Pan/zoom settles trigger `300 ms` debounce -> show `"Search this area"` pill or auto-fetch via `CancelToken` (cancelling superseded requests cleanly).
  - Switching `activeModeProvider` resets mode-specific category/`attr.*`/price facets, adopts the new mode's `defaultRadiusKm` (`1..50 km`), cancels in-flight `CancelToken`, and **preserves map center & zoom**.
- **Bidirectional Pin ↔ Carousel Sync (`07 §8.3`, `08 §5.4`):**
  - Tap `SxPricePin` -> animates `SxMapPeekCarousel` `PageController` and centers pin only if near viewport edge using `_isProgrammaticMove` guard (no refetch loop).
  - Swipe `SxMapPeekCarousel` -> updates `selectedListingId` using `_isProgrammaticScroll` guard; tapping `SxClusterMarker` fits `cluster.bounds`.
- **Real Estate Polygons, Travel ETA, Offline & Accessibility (`06 §8.1`, `07 §10.3`):**
  - At `zoom >= 15`, render plot boundary polygons for `real_estate` `EXACT` pins with `hasBoundary == true`; render dashed privacy circle (`approxRadiusMeters`) for selected `APPROXIMATE` pins.
  - Include quick filter chips, radius selector (`1..50 km`), Walk/2W/Car ETA toggle, accessible `"List View"` parity button (`>= 48×48dp` target), offline `DiskJsonCache` fallback + `SxOfflineBanner`, and `RepaintBoundary` around map/pins/cards.
  - Keep isolated route definitions (`exploreRoutes`) and `en`/`ml` string definitions inside `app/lib/features/explore/` so `P1-APP-20` & `P1-APP-21` wire them cleanly in `W5`.

### 6. Required Tests & Verification Commands
```bash
cd app && dart run build_runner build --delete-conflicting-outputs && flutter analyze lib/features/explore && flutter test test/unit/features/explore_test.dart
```

### 7. Definition of Done (DoD)
- [ ] Unit/widget tests in `app/test/unit/features/explore_test.dart` verify Technopark fallback, mode-switch filter reset + viewport preservation, `CancelToken` abort, bidirectional pin/carousel sync, and offline cached-viewport fallback.
- [ ] `flutter analyze lib/features/explore` exits `0` with zero warnings or layer-boundary violations.
- [ ] Only `app/lib/features/explore/**`, `app/test/unit/features/explore_test.dart`, and handoff are modified.
- [ ] Handoff written to `docs/execution/HANDOFFS/P1-APP-08.md`.
````

---

### 6.3 Handoff Note Standard (`docs/execution/HANDOFFS/<WP-ID>.md`)

Every completing agent **must** commit `docs/execution/HANDOFFS/<WP-ID>.md` following the canonical template in [execution/HANDOFFS/README.md](./execution/HANDOFFS/README.md) as its final step before reporting readiness for Gate integration:

```markdown
# Handoff Report — <WP-ID>: <WP Title>

- **WP ID:** `<WP-ID>`
- **Wave:** `W<k>`
- **Agent Role:** `<Role>`
- **Status:** `READY_FOR_REVIEW` | `BLOCKED`
- **Started (UTC):** `YYYY-MM-DDTHH:MM:SSZ`
- **Completed (UTC):** `YYYY-MM-DDTHH:MM:SSZ`

## 1. Summary of Changes Made
- <Concrete bullet list of implemented modules, schemas, endpoints, widgets, or tests mapped to `00 §...`, `01 US-...`>

## 2. Owned Files Verification
**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `<path-1>`
**Actual `git status --short` / `git diff --name-only` Output:**
- `<paste exact verbatim output>`
- **Out-of-Scope Files Modified:** `None` *(or explain escalation)*

## 3. Verification Command & Verbatim Output
- **Command(s) Executed (post-final-edit):** `<exact command from 15_WORK_BREAKDOWN.md>`
- **Exit Code:** `0`
- **Verbatim Output:** `<paste exact terminal output, test counts, coverage summary, or analyzer result>`

## 4. Contract / Schema / Downstream Notes
- **Exports / Public APIs Added:** `<exact symbols, routes, queues, or providers>`
- **Open Assumptions or Deferred Edge Cases:** `<any deferred items>`
- **Contract Change Escalations (if any):** `None` *(or reference `DEC-*` / `PCC-*` target in `00_FOUNDATION_DECISIONS.md`)*

## 5. Pre-Handoff Checklist
- [ ] Owned files complete; zero unowned files modified.
- [ ] Exact Verification Command passed post-final-edit (exit `0`).
- [ ] Zero forbidden imports (`02 §3` / `07 §2.1`) and zero leaked PII/secrets/private coordinates.
- [ ] Bilingual (`en`/`ml`) parity and `WCAG 2.1 AA` respected (for UI/copy WPs).
```

---

### 6.4 Live Execution Tracking & Amendment Workflow (`docs/execution/`)

1. **`docs/execution/STATUS.md` (Architect-Only Write):**
   Maintains the live board across `W0`–`W6` (`90` P0+P1 MVP WPs, appending Phase 2–4 `W7`–`W12` [`67` WPs] at `Gate G1` sign-off per `STATUS.md §1`): current active Gate, table of every `WP-ID` (`NOT_STARTED` | `IN_PROGRESS` | `IN_REVIEW` | `DONE` | `BLOCKED`), owner, handoff link, and blockers.
2. **`docs/execution/DECISIONS.md` (Architect-Only Write):**
   Records pre-`W0` reconciliations (`REC-01`..`REC-06`), consolidated `Proposed Contract Changes` across specs `01`–`14` (`PCC-*`), and execution-time decisions (`DEC-000`, `DEC-NNN`), noting resolution status, impacted WPs, and whether `00_FOUNDATION_DECISIONS.md` was amended.
3. **Gate-Only Contract Amendment (`00 §15`):**
   `00_FOUNDATION_DECISIONS.md` **never** changes mid-wave. Approved `PCC-*`/`DEC-*` items batch cleanly into `00_FOUNDATION_DECISIONS.md` at Pre-`W0` (`v1.1`) and **Step 1 of the Integration Gate Protocol**, followed immediately by `openapi:generate` + `codegen:dart` in **Step 4**, so every agent in the next wave boots from one synchronized contract.

---

## 7. Conflict Resolution, Drift Prevention & Recovery Playbooks

### Playbook A — Mid-Wave Schema or Contract Change Request (`DEC-*` / `PCC-*`)

- **Trigger:** An agent implementing `W4` or `W7b` (or any parallel wave) discovers a missing DTO field, missing enum value, or missing endpoint parameter in `00_FOUNDATION_DECISIONS.md` / `packages/contracts`.
- **Forbidden Action:** Editing `00_FOUNDATION_DECISIONS.md`, `packages/contracts/`, or `schema.prisma` inside a feature branch.
- **Resolution Steps:**
  1. **Check Severity:** Can the missing field wait until the end of the current wave, or does it hard-block dependent WPs now?
  2. **Non-Blocking Path (Default):** Implement against the existing frozen contract, note the gap under `Contract Change Escalations` in `docs/execution/HANDOFFS/<WP-ID>.md`, and schedule the amendment in `DECISIONS.md` for the upcoming Wave Checkpoint (`Step 1`).
  3. **Hard-Blocker Path (Emergency Mini-Gate):** Agent marks `Status: BLOCKED` in `HANDOFFS/<WP-ID>.md` and messages `Architect`. `Architect` logs a `DEC-NNN` entry in `DECISIONS.md` and evaluates whether to issue an immediate **Additive Patch Gate** (`gate/W<N>-patch1`): amends `00`, updates `packages/contracts`, regenerates `openapi.json` + Dart DTOs, tags `gate/W<N>-patch1`, and notifies active sibling agents to `git rebase gate/W<N>-patch1`.

### Playbook B — Stale, Duplicate, or Mismatched ARB Translations (`en` / `ml`)

- **Trigger:** `P1-APP-21` (`W5`), `P2-APP-10` (`W8a`), `arb:merge --strict`, or `flutter gen-l10n` fails due to duplicate key names across feature slices, missing Malayalam translation, or mismatched ICU placeholders (`{count}` vs `{n}`).
- **Resolution Steps:**
  1. `tooling/scripts/merge-arb.py --strict` prints the exact conflicting fragment filenames and key names.
  2. `Architect` / i18n engineer renames colliding keys to enforce strict namespace prefixes (`explore*`, `sell*`, `deals*`, `me*`) or fills missing `ml` strings in the offending slice (or bounces back to the originating `Flutter Feature Agent` if `> 5` keys are untranslated).
  3. Re-run `python3 tooling/scripts/merge-arb.py --strict`, `flutter gen-l10n`, `flutter test test/unit/core/l10n_arb_parity_test.dart`, and `flutter test test/goldens/` at `2.0x` scale to verify Malayalam layout safety (`06 §8`, `12 §8.3`).

### Playbook C — `openapi.json` / Dart `freezed` Drift or `oasdiff` Breaking Change

- **Trigger:** `ci-contracts.yml` fails on `git diff --exit-code packages/contracts/openapi.json app/lib/core/api/generated/` or `oasdiff breaking origin/main packages/contracts/openapi.json --fail-on ERR`.
- **Resolution Steps:**
  1. If drift (forgotten codegen): run `pnpm --filter @sellox/contracts build && pnpm --filter @sellox/api openapi:generate && pnpm --filter @sellox/contracts codegen:dart && cd app && dart run build_runner build --delete-conflicting-outputs` and commit regenerated artifacts.
  2. If `oasdiff` reports a breaking `/v1` change (removed field, narrowed enum, newly required query/body property): **reject the breaking change** on `/v1`. Make new fields optional/defaulted (`04 §1.1`) or move truly incompatible shapes to `/v2` with explicit `Architect` sign-off in `DECISIONS.md`.

### Playbook D — Flaky Integration, Concurrency, or Patrol E2E Tests

- **Trigger:** A Testcontainers, Socket.IO, BullMQ, or Patrol test passes intermittently (`> 0.5%` flake rate) during a Wave Gate (`12 §2`).
- **Resolution Steps:**
  1. **Zero-Skip Policy:** Security, privacy (`SP-05`), and concurrency race (`RC-01`..`RC-06`) tests may **never** be skipped or weakened.
  2. Diagnose the root cause by category:
     - *Async worker / Socket race:* Replace fixed `sleep(200)` with deterministic event listeners or bounded `waitForCondition` polling (`vi.waitFor`).
     - *Fake timers blocking Postgres/Redis I/O:* Ensure `vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })` leaves `setImmediate`/`nextTick` real (`12 §3.3`).
     - *Cross-test DB/Redis pollution:* Verify real committed transactions + `TRUNCATE ... RESTART IDENTITY CASCADE` + Redis `FLUSHDB` in `beforeEach` (`12 §3.2`).
     - *Testcontainers port or OOM under parallel Vitest workers:* Bound Vitest `--poolOptions.threads.maxThreads` / container reuse per workspace project.
  3. Fix inside a dedicated `wp/<WP-ID>-flake-fix` branch within 48 hours and re-run 5 consecutive iterations (`--repeat 5`) before tagging the Gate.

### Playbook E — Broken Gate Integration Merge & Clean Rollback

- **Trigger:** Two valid WPs pass individually in isolation, but fail together inside `gate/W<N>-candidate` during Step 5/6 (e.g., subtle runtime interaction between `api/` payload shape and `workers/` consumer).
- **Resolution Steps:**
  1. Because `main` is never touched until Step 7, `main` remains clean and unbroken (`gate/W<N-1>-passed`).
  2. Identify the minimal breaking commit(s) via `git bisect` across the sequential merges on `gate/W<N>-candidate`, or run `git revert -m 1 <merge-sha>` on `gate/W<N>-candidate` to isolate the single failing WP.
  3. Keep all verified sibling WPs merged on `gate/W<N>-candidate` (or fix the tiny integration seam directly if `< 20` lines inside `app.ts`/wiring), dispatch a targeted fix brief to the owning agent rebased on `gate/W<N>-candidate`, and re-run Steps 4–6 before fast-forwarding to `main`.

### Playbook F — Forbidden Import or PII / Exact-Location Leak Caught in CI

- **Trigger:** ESLint `no-restricted-imports`, Dart layer analyzer, or `api/test/security/` recursive JSON walker detects `location`, `phoneE164`, `email`, or forbidden cross-layer dependency.
- **Resolution Steps:**
  1. Block Gate merge immediately (`S1` severity).
  2. Replace `SELECT *` / full Prisma entity return with explicit DTO projection + `.strict()` Zod schema (`12 §4 #3`).
  3. Move shared logic down to the proper DAG layer (`packages/domain`, `packages/contracts`, or `app/lib/core/`) via an approved `DEC-NNN` entry in `DECISIONS.md` if multiple features need it.

---

## 8. Execution Risk Register & Estimated Wave Cadence

### 8.1 Multi-Agent Execution Risk Register

| Risk ID | Risk Description | Likelihood | Impact | Preventive Control & Recovery Plan |
|---|---|---|---|---|
| **ER-01** | **Peak-Wave Hot-Spot Merge Collisions** (`W4` 23 WPs, `W7b` 14 WPs, `W8a` 11 WPs, `W9` 11 WPs hitting `app_router.dart`, ARB files, `api/src/app.ts`, or `workers/src/index.ts`) | High *(if unmanaged)* | High | Enforced strictly disjoint module/feature ownership (`15_WORK_BREAKDOWN.md`) + isolated `git worktree` per WP + dedicated central wiring WPs in `W5` (`P1-API-11`, `P1-WRK-06`, `P1-APP-20`, `P1-APP-21`) and `W8a` (`P2-APP-09/10`). |
| **ER-02** | **OpenAPI / Dart Model Drift** between parallel Backend API & Flutter Feature agents | Medium | High | Strict contract syncs at `W1` (`P0-CNTR-04`), `W2` (`P1-CNTR-01`), `W6` (`P1-CNTR-02`), `W8a` (`P2-CNTR-02`), `W9` (`P3-CNTR-01`), and `W11` (`P4-CNTR-01`); read-only `packages/contracts` & `core/api/generated/` mid-wave; `oasdiff` + `openapi_contract_test.dart` CI blockers. |
| **ER-03** | **Local Docker / Testcontainers Resource Exhaustion** when 6–10 agents run PG16 + PostGIS + Redis + `flutter test` simultaneously on one host | Medium–High | Medium | Stagger heavy container suites (~10-agent batches in `W3`/`W4`/`W6`/`W7b`) or share one local Docker compose instance with isolated per-WP database schemas/Redis DB indices (`0..15`); run full isolated Testcontainers per workspace at Gates & CI. |
| **ER-04** | **Malayalam (`ml`) UI Overflow & Accessibility Regressions** discovered late in E2E | Medium | Medium | Enforce 4-variant golden matrix (`en`/`ml`, light/dark, `2.0x` scale) + `androidTapTargetGuideline` inside core & feature UI WPs (`P1-APP-01..19`, `P2-APP-01..10`) and dedicated Gate suites (`P1-QA-07`, `P2-QA-05`, `P3-QA-03`). |
| **ER-05** | **AI Non-Determinism / Gemini Quota Exhaustion** blocking parallel `W7`–`W10` agents | Medium | Medium | All PR & local dev suites default to `AI_PROVIDER=mock` (`MockIntelligenceProvider` + `MOCK_AI_FAULT`); live Gemini staging runs strictly nightly (`ci-nightly-e2e-eval.yml`) and at Phase Gates `G1`/`G2`/`G3` (`12 §3.1`, `§7`). |
| **ER-06** | **Flutter `flutter_map_marker_cluster` Compatibility Lag** against `flutter_map: ^8.3.2` (`07 §1.2`) | Low–Med | Low | Built-in pure-Dart `core/location/pin_collision_filter.dart` (`P0-APP-04` in `W1`) provides immediate fallback with zero visual regression. |
| **ER-07** | **Scope Creep / Unreviewed `PCC` Additions** during implementation waves | Medium | Medium | `Architect` rejects unapproved feature additions in PR diff review; deviations must go through `docs/execution/DECISIONS.md` & `00_FOUNDATION_DECISIONS.md` amendment process (`00 §15`). |

---

### 8.2 Estimated Wave Cadence & Effort Budget (`157` WPs / `W0`–`W12`)

The estimates below distinguish **Sequential Agent-Hours** (derived from `15_WORK_BREAKDOWN.md §2.2` effort tiers `S`/`M`/`L`/`XL` at ~8 hrs/day across all `157` WPs) from **Parallel Agentic IDE Wall-Clock Cadence** (assuming ~10 concurrent subagent slots per batch plus `1–2` hours per Wave Checkpoint / Phase Gate for integration, codegen, and smoke tests). Because `W2` (`6 P0 + 7 P1`) and `W3` (`2 P0 + 15 P1`) interleave Phase 0 completion with Phase 1 groundwork, `W0`–`W6` (`90` MVP WPs) compresses to **~11–14 calendar days** (`15 §7.2` critical path: `~10.25` pure engineering days).

> [!NOTE]
> Estimates assume specifications `00`–`15` and execution ledgers ([execution/DECISIONS.md](./execution/DECISIONS.md), [execution/STATUS.md](./execution/STATUS.md)) are complete (as of December 13, 2026) and exclude external third-party lead times (Apple/Google store review, India TRAI DLT SMS registration `01 R-06`, and legal/KYC/RBI PA vendor onboarding `01 §15`).

| Phase | Waves | WP Count | Peak Fan-Out & Concurrency | Sequential Effort (Agent-Hours) | Parallel Wall-Clock (at ~10 Slots) | Cumulative Milestone & Gate |
|---|---|---:|---:|---:|---:|---|
| **Phase 0: Foundations** | `W0`–`W3` (`9+10+6+2`) | **27 WPs** | `10` WPs (`W1`) | ~220–260 hrs | **~5.5–6.5 days** *(overlapped w/ P1 prep in `W2`–`W3`)* | Monorepo, PG16+PostGIS+pgvector, `>= 320` seeds, OTP/Google Auth, App Shell + 6 modes (`Gate G0`, `v0.1.0`) |
| **Phase 1: MVP (TVM Launch)** | `W2`–`W6` (`7+15+23+6+12`) | **63 WPs** | **`23` WPs (`W4`, 2 batches of ~11)** | ~560–640 hrs | **~6.0–7.5 days** *(incremental past `W0`–`W3` overlap)* | Map/Browse/Search/Sell/Chat/Watch/Alerts/PAT, `7+1` MCP read tools, `>= 500` TVM seed, Patrol/k6/OWASP (`Gate G1`, `90` P0+P1 WPs, `v1.0.0`) |
| **Phase 2: AI, Trust & MCP Writes** | `W7` (`6+14`) & `W8` (`11+7`) | **38 WPs** | `14` WPs (`W7b`), `11` (`W8a`) | ~400–480 hrs | **~6.0–8.0 days** | Gemini photo draft/NL/embeddings, Fair-Price, Offers, Scam Shield, OAuth 2.1 + 33 MCP tools, HITL Inbox, Evals & Red-team (`Gate G2`, `128` WPs, `v2.0.0`) |
| **Phase 3: Deals, Admin & Kochi** | `W9`–`W10` (`11+9`) | **20 WPs** | `11` WPs (`W9`) | ~200–250 hrs | **~3.0–4.0 days** | Visits/Safe-Meet/Reviews, `GOVT_ID` KYC, 5 P3 modes, Kochi (`>= 500`), Next.js `admin/`, 5× `250k` load & `< 4h` SLA (`Gate G3`, `148` WPs, `v3.0.0`) |
| **Phase 4: Platform Expansion** | `W11`–`W12` (`6+3`) | **9 WPs** | `6` WPs (`W11`) | ~95–125 hrs | **~2.5–3.5 days** | Consumer `web/` SSR/SEO (Lighthouse `>= 85`/`95`), Public REST API + Dev Portal, Partners & RBI-gated Reservations (`Gate G4`, `157` WPs, `v4.0.0`) |
| **Grand Total (Phases 0–4)** | **`W0`–`W12`** | **157 WPs** | **`23` disjoint (`W4`)** | **~1,475–1,755 agent-hrs** | **~23–29.5 calendar days** *(`~11–14d` to MVP `G1`)* | Full End-to-End Platform Delivery (`01 §13.1–13.5`) |

---

## 9. Proposed Contract Changes

Per [00_FOUNDATION_DECISIONS.md §15](./00_FOUNDATION_DECISIONS.md#15-amendment-process) and the Pre-`W0` Amendment Gate (`15 §1`), all `Proposed Contract Changes` across specifications `01`–`14` — including [13_DEVOPS_ENVIRONMENTS.md §9](./13_DEVOPS_ENVIRONMENTS.md#9-proposed-contract-changes) (`OPS-01`..`OPS-05`) and the execution-plan items below — are consolidated in [execution/DECISIONS.md](./execution/DECISIONS.md) for Lead/Architect ratification into **`00_FOUNDATION_DECISIONS.md v1.1`** before `W1` begins:

| # | Target Section in `00` | `DECISIONS.md` Ledger ID | Proposed Addition / Clarification | Rationale |
|---|---|---|---|---|
| **1** | `00 §3` (`docs/execution/`) & `§15` | `PCC-03-Layout` | Standardize the canonical tracking artifacts under `docs/execution/`: `STATUS.md` (Architect-only WP board), `DECISIONS.md` (reconciliations, `PCC-*` & `DEC-*` ledger), and `HANDOFFS/<WP-ID>.md` following `HANDOFFS/README.md`. | `00 §3` & `§15` already reference `docs/execution/` and `STATUS.md`; standardizing `DECISIONS.md` and `HANDOFFS/<WP-ID>.md` prevents ad-hoc handoff filenames across all `157` WPs. |
| **2** | `00 §3` (`tooling/`) & `§12` (Flutter ARB/Router) | `PCC-03-Layout` | Formalize feature-isolated route/ARB slices (`routes/<scope>_routes.dart`, `arb/fragments/<scope>_{en,ml}.arb`, `tooling/scripts/merge-arb.py` / `pnpm arb:merge`) composed solely by `W5`/`W8a` wiring WPs (`P1-APP-20`, `P1-APP-21`, `P2-APP-09`, `P2-APP-10`). | Eliminates merge contention on monolithic `app_router.dart` and `app_{en,ml}.arb` across parallel Flutter feature waves (`W3`, `W4`, `W8a`, `W10`), including `12` concurrent features in `W4`. |
| **3** | `00 §3` (`packages/contracts`) | `REC-06` / `PCC-03-Layout` | Confirm single canonical generated OpenAPI path `packages/contracts/openapi.json` (root of `packages/contracts/`, avoiding committing generated files inside git-ignored `dist/`). | Reconciles `02 §3` (`dist/openapi.json`) with `04 §7`, `07 §6`, `12 §4`, and `13 §3.3` (`packages/contracts/openapi.json`) so `ci-contracts.yml` (`git diff --exit-code`) and Dart codegen check one deterministic path. |
| **4** | `00 §15` (Pre-`W0` / `W0` Amendment Gate) | `PCC-15-Gate` / `DEC-000` | Authorize Lead / Architect ratification of `00_FOUNDATION_DECISIONS.md v1.1` at the Pre-`W0` / `W0` Gate resolving `REC-01`..`REC-06` and approved `PCC-*` items across `01`–`14` (including `13 §9` `OPS-01`..`OPS-05`: `FEATURE_MCP_WRITES`, `OAUTH_ENABLED`, `CORS_ALLOWED_ORIGINS`, `S3_FORCE_PATH_STYLE`, `MAP_DARK_TILE_URL`, `DB_POOL_LIMIT`, `JWT_ACCESS_SECRET_PREVIOUS`, `METRICS_AUTH_TOKEN`, `GET /metrics`, `infra/docker/` paths, `packages/test-helpers`, and non-prod test guards `OTP_BYPASS_TEST_CODE`, `FCM_MODE`, `MOCK_AI_FAULT`) before `W1` begins. | Ensures all `157` WPs across `W0`–`W12` execute against one reconciled `v1.1` baseline with zero ambiguity from Day 1. |
