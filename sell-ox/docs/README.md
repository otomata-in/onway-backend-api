# Sell-Ox Project Documentation Index

> **Project Status:** Greenfield Planning Complete — Ready for Pre-`W0` Decision Sign-Off & Wave `W0` Execution  
> **Repository Constitution:** [../AGENTS.md](../AGENTS.md)  
> **Canonical Contract:** [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) (**Baseline v1.0 — single source of truth on any conflict**)  
> **Live Execution Tracker:** [execution/STATUS.md](./execution/STATUS.md) · [execution/DECISIONS.md](./execution/DECISIONS.md) · [execution/HANDOFFS/README.md](./execution/HANDOFFS/README.md)

Sell-Ox (`sellox`) is a **map-first, hyperlocal classifieds and property marketplace** built in Flutter + TypeScript (Fastify 5, BullMQ, Socket.IO `/rt`, Prisma 6, PostgreSQL 16 + PostGIS + `pgvector`) with an **official Streamable HTTP MCP server** so users can query, compare, analyse, and (via human-in-the-loop in-app approval) act on marketplace data directly from Claude, Gemini, ChatGPT, Cursor, or VS Code.

---

## Complete Document Catalog

| Document | Audience | Purpose & Key Contents |
|---|---|---|
| **[AGENTS.md](../AGENTS.md)** | All AI & human engineers | Non-negotiable workspace constitution: monorepo import boundaries, location privacy, whole-rupee INR invariants, MCP HITL rules, PR verification standards. |
| **[INITIAL_PLAN.md](./INITIAL_PLAN.md)** | Product & stakeholders | Origin vision, 24 OLX pain points & Sell-Ox solutions, 11 modes, MCP differentiator, navigation overview, monetisation & roadmap. |
| **[00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md)** | Everyone *(read first)* | Canonical decisions `D-01`–`D-28`, directory layout, modes & 36 MVP leaf categories, canonical Prisma enums/models, `/v1/*` routes, error codes, `/rt` events, queues, 33 MCP tools, Flutter routes, env vars & quotas. |
| **[01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md)** | Product, Engineering, QA | Full PRD: Personas, Phases 0–4 scope, Epics `EP-01`–`EP-21` (84 User Stories + Acceptance Criteria), per-mode requirements, NFRs, analytics taxonomy, KPIs, prohibited items, release gates. |
| **[02_SYSTEM_ARCHITECTURE.md](./02_SYSTEM_ARCHITECTURE.md)** | Architects, Backend, Infra | System topology, monorepo dependency DAG, Fastify/BullMQ/MCP internals, 5 end-to-end runtime sequence diagrams, security/fuzzing/caching/OTel design, Render Singapore topology, `ADR-001`–`ADR-012`. |
| **[03_DATABASE_DESIGN.md](./03_DATABASE_DESIGN.md)** | DB & Backend engineers | ER diagram, complete Prisma 6 `schema.prisma`, raw SQL PostGIS/pgvector/`search_tsv`/`pHash` migrations & constraints, 10-query SQL cookbook (`Q1`–`Q10`), deterministic fuzzing, retention & >=320-listing Kerala seed blueprint. |
| **[04_BACKEND_API_SPEC.md](./04_BACKEND_API_SPEC.md)** | Backend, Flutter, MCP, QA | REST envelopes & error codes, Zod DTOs, every `/v1/*` endpoint contract, S3 presign + Sharp WebP pipeline, Socket.IO `/rt`, BullMQ job payloads & crons, `en`/`ml` notification templates, OpenAPI CI pipeline. |
| **[05_MCP_SERVER_SPEC.md](./05_MCP_SERVER_SPEC.md)** | MCP, Security, AI evals | Streamable HTTP `/mcp` & `packages/mcp-stdio`, OAuth 2.1 + PKCE + `sx_pat_*`, zero-leak redaction & prompt-injection defense, all 33 tools JSON Schemas, HITL `AgentAction` approval & elicitation, 4 resources, 5 prompts, client configs & evals. |
| **[06_UI_DESIGN_SYSTEM.md](./06_UI_DESIGN_SYSTEM.md)** | Flutter UI, Design, a11y | `Sx*` color/typography/spacing tokens, per-mode palettes & WCAG AA contrast, Malayalam dual-script typography, Indian `₹` formatting, map pins & plot polygons, 35 `Sx*` component specs, wireframes, accessibility & dark mode. |
| **[07_FLUTTER_APP_ARCHITECTURE.md](./07_FLUTTER_APP_ARCHITECTURE.md)** | Flutter engineers | Pinned `pubspec.yaml`, feature-first tree, Riverpod codegen, Mode Engine, `go_router` + deep links, 7-interceptor `Dio` + presigned upload, schema-driven dynamic form/facet engine, `flutter_map` clustering & boundary drawer, `/rt` + FCM + ARB l10n. |
| **[08_PAGE_SPECS_DISCOVERY.md](./08_PAGE_SPECS_DISCOVERY.md)** | Flutter & QA | Complete specifications & step-by-step lifecycles for 12 discovery screens: `/splash`, `/onboarding`, `/login`, Mode Switcher, `/explore`, `/browse`, `/search`, `/search/image`, `/listing/:id`, `/compare`, `/seller/:id`, `/notifications`, `/assistant`. |
| **[09_PAGE_SPECS_TRANSACT_ACCOUNT.md](./09_PAGE_SPECS_TRANSACT_ACCOUNT.md)** | Flutter, Admin, QA | Complete specifications & step-by-step lifecycles for 12 transactional/account screens: `/sell`, `/deals`, `/deals/:conversationId`, `/inbox/agent-actions`, `/me`, `/me/listings`, `/me/saved`, `/me/alerts`, `/me/ai`, `/me/verification`, `/me/settings`, `admin/` console. |
| **[10_DOMAIN_LIFECYCLES.md](./10_DOMAIN_LIFECYCLES.md)** | Domain, Backend, Workers, QA | All 19 domain state machines (`stateDiagram-v2`), transition tables, concurrency/optimistic-locking rules, canonical domain event catalog, `@sellox/domain` pure TypeScript module blueprint. |
| **[11_INTELLIGENCE_TRUST_SAFETY.md](./11_INTELLIGENCE_TRUST_SAFETY.md)** | Intelligence, Trust, Legal | `IntelligenceProvider` (Gemini + Mock), AI photo draft, 18 English/Malayalam/Manglish NL search examples & hybrid RRF ranking, fair-price IQR valuation, heatmaps, all 10 `RiskSignalType` detectors, Chat Scam Shield, moderation SLAs, DPDP/IT Rules compliance. |
| **[12_TESTING_QA_STRATEGY.md](./12_TESTING_QA_STRATEGY.md)** | QA, All engineers | Test pyramid, coverage floors, Testcontainers factories, OpenAPI/Dart drift checks, spatial `SP-01`..`SP-07` & concurrency `RC-01`..`RC-06` races, Patrol E2E journeys `J-01`–`J-22`, AI/MCP evals, k6 load, OWASP & PR Definition of Done. |
| **[13_DEVOPS_ENVIRONMENTS.md](./13_DEVOPS_ENVIRONMENTS.md)** | Infra, DevOps, Release | Local Docker Compose (PG16+PostGIS+pgvector, Redis `noeviction`, MinIO), `.env.example`, Turborepo/GitHub Actions CI/CD, `infra/render.yaml` Singapore blueprint, Neon/R2/Upstash, Sentry/OTel, 6 incident runbooks, Phase 1–3 cost model. |
| **[14_EXECUTION_PLAN_MULTI_AGENT.md](./14_EXECUTION_PLAN_MULTI_AGENT.md)** | Lead/Architect, Orchestrator | Multi-agent IDE operating model: agent roster, worktree/branch model, file ownership & hot-spot locks, Waves `W0`–`W12`, Integration Gates `G0`–`G4`, copy-paste WP briefing templates, handoff/amendment workflow, drift playbooks & cadence. |
| **[15_WORK_BREAKDOWN.md](./15_WORK_BREAKDOWN.md)** | All agents & coordinator | Granular **157-WP backlog** (`P<phase>-<AREA>-<NN>`) across Waves `W0`–`W12` (90 MVP WPs in `W0`–`W6`), exact non-overlapping file paths, dependencies, verification commands, critical path graph & `EP-01`–`EP-21` traceability. |

---

## Role-Based Reading Guide

Before writing code for any Work Package in `15_WORK_BREAKDOWN.md`, follow this mandatory reading path:

- **Architect / Coordinator Agent:** `AGENTS.md` -> `00` -> `execution/DECISIONS.md` -> `14` -> `15` -> `02` -> `12`
- **Database & Infra Agent (`DB` / `INFRA`):** `AGENTS.md` -> `00` -> `03` -> `13` -> `15`
- **Domain Logic Agent (`DOM`):** `AGENTS.md` -> `00` -> `10` -> `11` -> `12`
- **Backend API Agent (`API`):** `AGENTS.md` -> `00` -> `02` -> `03` (`§6` cookbook) -> `04` -> `10` -> `12`
- **Workers & Intelligence Agent (`WRK` / `INT`):** `AGENTS.md` -> `00` -> `04` (`§5–§6`) -> `10` -> `11` -> `12`
- **MCP Server Agent (`MCP`):** `AGENTS.md` -> `00` -> `02` (`§4.3`) -> `05` -> `11` (`§9`) -> `12` (`§7`)
- **Flutter Core & Feature Agents (`APP`):** `AGENTS.md` -> `00` -> `06` -> `07` -> `08` / `09` -> `04` -> `12`
- **QA & Security Agent (`QA` / `SEC`):** `AGENTS.md` -> `00` -> `01` -> `10` -> `11` -> `12` -> `15`

---

## Getting Started (Pre-`W0` -> `W0`)

1. Review the 6 open pre-`W0` decisions (`REC-01`–`REC-06`) and consolidated `PCC-*` ledger in [execution/DECISIONS.md](./execution/DECISIONS.md) and ratify **`00_FOUNDATION_DECISIONS.md v1.1`**.
2. Begin **Wave `W0`** by dispatching the 9 disjoint foundation Work Packages (`P0-INFRA-01..04`, `P0-DOCS-01`, `P0-CNTR-01..02`, `P0-APP-01..02`) listed in [15_WORK_BREAKDOWN.md](./15_WORK_BREAKDOWN.md) using the briefing format in [14_EXECUTION_PLAN_MULTI_AGENT.md](./14_EXECUTION_PLAN_MULTI_AGENT.md).
3. Track live progress in [execution/STATUS.md](./execution/STATUS.md) and archive WP completion proofs under [execution/HANDOFFS/](./execution/HANDOFFS/README.md).

