# Handoff Report — P1-CNTR-01: @sellox/contracts Phase 1 DTOs & OpenAPI/Dart Sync

- **WP ID:** `P1-CNTR-01`
- **Wave:** `W2`
- **Agent Role:** `Backend Contracts Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T10:40:00Z`
- **Completed (UTC):** `2026-12-22T10:54:21Z`

## 1. Summary of Changes Made

- Audited `dto/{search,deals,alerts,trust,mcp,admin}.ts`: no private `location`/phone/email on public DTOs; PAT create scopes limited to `listings:read|market:read|account:read`; saved-search quota 25 free / 100 pro.
- Fixed build break: duplicate `ATTRIBUTE_KEY_REGEX` export (search.ts vs categorySchema.ts) — search.ts now imports it.
- `openapi.ts` registers all Phase 1 `/v1/*` routes (map, search, feed, parse, market-stats, conversations, watchlist, saved-searches, notifications, users, reports, blocks, grievances, email verification, api-tokens, mcp-activity/status, admin moderation/metrics) with Phase 0 routes.
- Added `packages/contracts/test/phase1_dto.test.ts` (47 tests: valid/invalid payloads, route registration, PII/location absence in OpenAPI components; `NlParsedFiltersDto.location` is a geocoded user-typed locality, explicitly exempted).
- Regenerated `openapi.json` and Dart models; generator needed no change.

## 2. Owned Files Verification

```text
?? app/lib/core/api/generated/
?? packages/contracts/
?? tooling/
```
- **Out-of-Scope Files Modified:** `None` (note: packages/contracts, tooling are untracked in git so status is coarse; `tooling/scripts/gen-dart-contracts.ts` edited earlier by prior agent as permitted).

## 3. Verification Command & Verbatim Output

```bash
pnpm --filter @sellox/contracts build && pnpm --filter @sellox/contracts openapi:generate && pnpm --filter @sellox/contracts codegen:dart && pnpm --filter @sellox/contracts test && pnpm --filter @sellox/contracts lint && pnpm --filter @sellox/contracts typecheck
cd app && flutter analyze lib/core/api/generated
```

**Exit Code:** `0` (both)

```text
$ tsc -p tsconfig.json
$ tsx src/openapi.ts --write
$ tsx ../../tooling/scripts/gen-dart-contracts.ts
$ vitest run

 RUN  v2.1.9 /home/akhilva/onway-api/sell-ox/packages/contracts

 ✓ test/core.test.ts (16 tests) 36ms
 ✓ test/phase1_dto.test.ts (47 tests) 19ms
 ✓ test/dto_openapi.test.ts (8 tests) 504ms
   ✓ @sellox/contracts — Phase 0 DTOs & Deterministic OpenAPI 3.1 (P0-CNTR-04) > Deterministic OpenAPI 3.1 Export & Zero-Drift Disk Check (04 §7) > emits deterministic canonical sorted OpenAPI 3.1 JSON matching committed openapi.json 475ms

 Test Files  3 passed (3)
      Tests  71 passed (71)
   Start at  16:23:42
   Duration  1.24s (transform 400ms, setup 0ms, collect 1.27s, tests 559ms, environment 1ms, prepare 286ms)

$ eslint src test
$ tsc -p tsconfig.json --noEmit

Analyzing generated...
No issues found! (ran in 2.8s)
```

Note: generated Dart models are plain Dart (no freezed), so `build_runner` from the WP command was not run (and `app/` is being edited by other agents).

## 4. Contract / Schema / Downstream Notes

- **Exports:** all schemas/types from `dto/{search,deals,alerts,trust,mcp,admin}.ts` via `@sellox/contracts`; `MAX_SAVED_SEARCHES_FREE/PRO`, `PHASE1_MCP_READ_SCOPES`, `Phase1McpReadScopeSchema`.
- **Assumptions:** `MapPinDto.boundary` is the public (fuzzed) boundary only. Response-side `scopes` use the full `McpScopeSchema` enum (only create-body is limited to Phase 1 scopes).

## 5. Pre-Handoff Checklist

- [x] Owned requirements implemented
- [x] Zero unowned files modified
- [x] Verification executed after final edit, exit 0
- [x] No leaked PII/private coordinates
- [ ] N/A bilingual UI
