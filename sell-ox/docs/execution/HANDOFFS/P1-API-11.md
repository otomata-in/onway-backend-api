# Handoff: `P1-API-11` — API Phase 1 Module Registry, Queue Producers & End-to-End Boot Wiring

**Status:** Complete  
**Wave:** W5  

## Files Touched
- `api/src/modules/index.ts` (new): Exports `PHASE1_MODULE_NAMES`, `Phase1ModulesOptions`, and `registerPhase1Modules(app, options)` registering all 20 Phase 1 route plugins (`media`, `map`, `listings`, `search`, `intel`, `watchlist`, `saved-searches`, `notifications`, `users`, `reports`, `grievances`, `me/listings`, `me/stats`, `me/blocks`, `me/export`, `me/deleteAccount`, `verifications`, `conversations`, `ai-connect`, `admin`) with zero route collisions.
- `api/src/plugins/queues.ts`: Exports canonical `PHASE1_QUEUE_NAMES` (all 9 Phase 1 queues: `media.process`, `listing.risk_scan`, `alerts.match`, `notifications.push`, `media.gc`, `listing.expire`, `alerts.digest`, `mcp.audit_rollup`, `media.purge`) and `Phase1QueueName`.
- `api/src/app.ts`: Mounts `registerPhase1Modules` in `buildApp()` by default; adds `disableDefaultRoutes?: boolean` and `phase1Modules?: Phase1ModulesOptions` for backward compatibility with plugin-only unit tests; re-exports `registerPhase1Modules`, `PHASE1_MODULE_NAMES`, and `PHASE1_QUEUE_NAMES`.
- `api/test/boot_wiring.test.ts` (new): Verifies full app boot with zero duplicate routes, all 9 Phase 1 queues accessible on `app.queues`, OpenAPI 3.1 document parity across Phase 0 + Phase 1 paths, unauthenticated `401` on protected routes, `USER -> 403` on `/v1/admin/*`, and `buildApp({ disableDefaultRoutes: true })` backward compatibility.
- `mcp/src/index.ts` (companion W5 wiring): Wires `registerPhase1McpTools(...)` (`7+1` read tools, `dtoRedactor`, `sanitizer`, `McpAuditWriter`) into `bootstrapMcpRuntime(...)` with clean `SIGTERM`/`SIGINT` audit drain and read-only `createPhase1McpDataSource()`.

## Notes
- `api/src/server.ts` was left untouched (outside strict owned files); Socket.IO `/rt` gateway bootstrap (`attachRealtimeServer`) is already implemented in `api/src/realtime/socket-server.ts` and ready for attachment in `startServer()` when desired.
- No Contract Change Requests required.

## Verification Outputs
1. `pnpm --filter @sellox/api build && pnpm --filter @sellox/api typecheck && pnpm --filter @sellox/api lint && pnpm --filter @sellox/api test test/boot_wiring.test.ts`
   - Exit code: `0`
   - Build, typecheck, and eslint passed with zero errors.
   - `Test Files  1 passed (1)` · `Tests  3 passed (3)` (`Duration  2.46s`).
2. `pnpm --filter @sellox/mcp build && pnpm --filter @sellox/mcp typecheck && pnpm --filter @sellox/mcp lint && pnpm --filter @sellox/mcp test`
   - Exit code: `0`
   - Build, typecheck, and eslint passed with zero errors.
   - `Test Files  3 passed (3)` · `Tests  31 passed (31)` (`Duration  3.49s`).

