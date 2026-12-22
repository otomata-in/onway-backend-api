# HANDOFF — `P1-DOM-03` (`@sellox/domain` Search, Conversation, Alert & Moderation Services)

## Status
DONE (verified against in-memory fake repositories; real Postgres/PostGIS integration tests remain for QA WPs)

## Owned Files Touched
- `packages/domain/src/services/searchService.ts`
- `packages/domain/src/services/conversationService.ts`
- `packages/domain/src/services/alertService.ts`
- `packages/domain/src/services/moderationService.ts`
- `packages/domain/src/services/index.ts`
- `packages/domain/src/index.ts` (added `export * from './services/index.js';`)
- `packages/domain/src/__tests__/phase1_services.test.ts`

## Summary of Implementation
- `SearchService` (`composeP1SearchQuery`, `createDbSearchExecutor`): composes Phase 1 search input via `@sellox/intelligence`'s deterministic rule-based `parseNaturalLanguageQuery`, keeping explicit caller filters above NL-inferred facets, validating dynamic attribute filter keys against `/^[a-z0-9_]+$/`, and delegating to `searchListingsP1` (or injected `SearchExecutor`).
- `ConversationService` (`createPrismaConversationRepository`): wraps `conversationMachine` with transactional idempotent `startOrGetConversation` (`phoneVerified`, non-owner, bidirectional block check, `< 7d` `20/day` cap, optional initial message, `chatsCount` increment) and `sendMessage` (`clientMsgId` dedup, `60/min` rate limit, `version` CAS) plus `markRead`.
- `AlertService`: wraps `alertMachine` for idempotent `addWatch` / `removeWatch` (updating `savesCount`) and `createSavedSearch` / `updateSavedSearch` / `pauseSavedSearch` / `resumeSavedSearch` / `deleteSavedSearch` enforcing `25` Free / `100` Pro quotas (`SAVED_SEARCH_LIMITS`).
- `ModerationService` (`createPrismaModerationRepository`): wraps `moderationMachine` for `submitUserReport` (24h dedup, 10/h rate limit, anti-brigading verified-reporter auto-quarantine on 3rd high-sev report), `claimReport`, and atomic `applyModerationAction` (role guard, immutable `ModerationAction` audit write, report status transition, open `RiskSignal` resolution, listing/user enforcement).

## Verification Output
Command:
```bash
pnpm --filter @sellox/domain build && pnpm --filter @sellox/domain typecheck && pnpm --filter @sellox/domain lint && pnpm --filter @sellox/domain test:cov
```
Result: Exit code `0`
- `tsc -p tsconfig.json`: passed
- `tsc -p tsconfig.json --noEmit`: passed
- `eslint src`: passed
- `vitest run --coverage`: `Test Files 5 passed (5)`, `Tests 219 passed (219)`
  - Coverage (`All files`): `99.94% Stmts | 98.36% Branch | 100% Funcs | 99.94% Lines`
- Forbidden-import check (`fastify|bullmq|socket.io|@modelcontextprotocol/sdk|next`): `CLEAN: no forbidden imports`

## Notes & Limitations
- Unit tests in `src/__tests__/phase1_services.test.ts` use in-memory fake repositories (not the live Postgres database at `127.0.0.1:5436/sellox`).
- No Contract Change Requests filed.
