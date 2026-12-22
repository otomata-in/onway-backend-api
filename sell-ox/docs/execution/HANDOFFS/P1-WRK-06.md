# Handoff: `P1-WRK-06` — Workers Phase 1 Processor & Singleton Scheduler Wiring

**Status:** Complete  
**Wave:** W5  

## Files Touched
- `workers/src/schedulers/index.ts` (new): Exports `PHASE1_SCHEDULER_SPECS`, `AllPhase1SchedulerQueues`, and `registerAllPhase1Schedulers(...)` idempotently upserting all 4 singleton BullMQ Job Schedulers (`media.gc` `0 */6 * * *`, `listing.expire` `0 * * * *`, `alerts.digest` `30 2 * * *` / `08:00 IST`, `mcp.audit_rollup` `5 0 * * *`).
- `workers/src/health.ts` (new): Lightweight `node:http` probe server (`createWorkerHealthServer(...)`) serving `/health`, `/healthz`, and `/readyz` (`200` healthy, `503` draining or failed check, `404` otherwise) for `sellox-workers` on Render.
- `workers/src/index.ts`: Exports `PHASE1_PROCESSOR_SPECS` (all 9 Phase 1 queues with spec concurrencies), `Phase1ProcessorDeps`, and `registerPhase1Processors(host, deps)` wiring `mediaProcess`, `mediaGc`, `alertsMatch`, `alertsDigest`, `listingExpire`, `notificationsPush`, `listingRiskScan`, `mcpAuditRollup`, and `dpdpPurge`; integrates `createWorkerHealthServer(...)` into `bootstrapWorkerRuntime(...)` with clean teardown on `SIGTERM`/`SIGINT` drain; re-exports `./health.js` and `./schedulers/index.js`.
- `workers/test/wiring.test.ts` (new): Verifies all 9 processor specs, all 4 singleton scheduler definitions & upsert calls, `/health` + `/healthz` + `/readyz` probe behavior (`200` / `503` / `404`), and graceful `SIGTERM` drain of all 9 registered workers.

## Notes
- No Contract Change Requests required.

## Verification Outputs
- `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers typecheck && pnpm --filter @sellox/workers lint && pnpm --filter @sellox/workers test test/wiring.test.ts`
  - Exit code: `0`
  - Build, typecheck, and eslint passed with zero errors.
  - `Test Files  1 passed (1)` · `Tests  4 passed (4)` (`Duration  2.57s`).

