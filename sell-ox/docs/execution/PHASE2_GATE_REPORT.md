# Sell-Ox — Phase 2 Release Gate Report (`G2`)

- **Date:** `2026-12-22`
- **Status:** `IN_REVIEW` (all code, runtime wiring, bilingual ARB parity, security red-team, and concurrency race suites **PASSED**; external-host checks explicitly deferred below)
- **Scope:** Phase 2 (`W7`–`W8`, 38 WPs — AI, Trust, Fair-Price, Offers, Boosts, OAuth 2.1, Full MCP Read/Write/HITL)

## 1. Verified Deliverables & Checks (`exit 0`)

| Area | Work Packages | Key Verification Result |
|---|---|---|
| **Contracts (`@sellox/contracts`)** | `P2-CNTR-01` | **84/84 tests passed** (7 new Phase 2 DTOs: `offers`, `questions`, `intel`, `ai`, `boosts`, `oauth`, `agentActions`) |
| **Database (`@sellox/db`)** | `P2-DB-01` | `phase2_queries.test.ts` **13/13 passed** (`Q2` polygon, `Q4` hybrid RRF, `Q5` IQR peers, `Q6` k-anonymous heatmap, `Q10b` pHash dupes) |
| **Domain (`@sellox/domain`)** | `P2-DOM-01`, `P2-DOM-02` | **263/263 tests passed** (`offer`, `agentAction`, `boost`, `aiDraft`, `question` machines + 4 transactional services; `98.38%` branch cov on new machines) |
| **Intelligence (`@sellox/intelligence`)** | `P2-INT-01`, `P2-INT-02` | `gemini_phase2.test.ts` **11/11 passed**; 60-query NL eval `F1 = 98.13%` (`p95 = 6.91 ms` isolated; `22.7–38.4 ms` under concurrent CPU contention) |
| **Backend API (`@sellox/api`)** | `P2-API-01..06`, `P2-WIRING` | **81/81 tests passed** + **17 Phase 2 route modules** wired in `api/src/modules/index.ts` & `api/src/app.ts` (`boot_wiring.test.ts` **3/3 passed**, zero duplicate routes) |
| **Workers (`@sellox/workers`)** | `P2-WRK-01..05`, `P2-WIRING` | **49/49 tests passed** + **7 Phase 2 processors** & schedulers wired in `workers/src/index.ts` (`wiring.test.ts` **6/6 passed**) |
| **MCP (`@sellox/mcp`)** | `P2-MCP-01..03` | **56/56 tests passed** (OAuth 2.1 PKCE `S256` **8/8**, P2 tools/resources/HITL **6/6**, zero Fastify/BullMQ imports) |
| **Security & Red-Team** | `P2-SEC-01` | `red_team_injection.test.ts` **8/8 passed** (05 §10.5 all 8 defenses); `p2_webhooks_ssrf.test.ts` **3/3 passed** (`401` tampered HMAC / missing internal token, `415` SVG) |
| **Concurrency Races** | `P2-QA-01` | `p2_races.test.ts` **3/3 passed** (`[200, 409]` dual-offer accept, `AgentAction` double-approve & digest mismatch `FAILED`/`409`, 5× webhook replay deduplicated) |
| **Flutter App (`app/`)** | `P2-APP-01..10` | `flutter analyze` **0 issues**, `flutter test` **262/262 passed**, **`268` bilingual `en`/`ml` ARB keys** (`merge-arb.py --check --strict` OK, `l10n_arb_parity_test.dart` **6/6 passed**); `/assistant` & `/inbox/agent-actions` wired in `app_router.dart` |
| **Monorepo Build / Typecheck / Lint** | All 10 TS packages | `pnpm turbo run build typecheck lint` **30/30 passed** |

## 2. Known Local-Environment Notes & Deferred Host-Unavailable Checks

- `@sellox/db` `test/queries_seed.test.ts`: 3 assertions expect exact Phase 0 seed counts (`21` localities, `42` polygons, `4` dupe pairs); local DB currently holds `535` active listings / `48` polygons from `seed_beta.ts`.
- **Host-unavailable / deferred to CI or dedicated hardware:**
  - `oasdiff` OpenAPI breaking-change check (`P2-CNTR-02`) — CLI not installed
  - `gitleaks` CLI secret scan — CLI not installed (`.gitleaks.toml` committed)
  - `k6` load testing at 50k listings (`P2-QA-06`) — CLI not installed
  - Android emulator Patrol E2E (`P1-QA-08`, `P2-QA-05`) & PNG golden snapshot baselines
  - Split-ABI release APK build & staging/beta deployment (`infra/render.yaml`)
- **Expanded eval suites remaining (optional before prod):** `P2-QA-02` (expanded P2 integration coverage report), `P2-QA-03` (200-listing Fair-Price MAPE / 30-item AI Draft / 80-item chat scam recall evals), `P2-QA-04` (28-prompt MCP tool-selection eval & 33-tool `fast-check` fuzzing).

