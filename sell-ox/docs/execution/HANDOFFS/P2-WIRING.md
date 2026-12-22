# P2-WIRING Handoff

## Summary
Wired all Phase 2 backend runtime modules in `@sellox/api` and `@sellox/workers` while preserving all Phase 0 and Phase 1 exports, DI options, and tests.

## Changes
- **[api/src/modules/index.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/index.ts)**:
  - Added `PHASE2_MODULE_NAMES`, `Phase2ModuleName`, `Phase2ModulesOptions`, and `registerPhase2Modules(app, options = {})`.
  - Registered and re-exported all 17 Phase 2 route modules:
    - `offers/routes.ts`
    - `conversations/maskedCall.ts`
    - `intel/priceEstimate.ts`, `intel/priceTrend.ts`
    - `map/heatmap.ts`
    - `listings/priceInsight.ts`
    - `questions/routes.ts`
    - `ai/listingDraft.ts`, `ai/jobs.ts`, `ai/chat.ts`
    - `search/image.ts`
    - `agent-actions/routes.ts`
    - `internal/mcp.routes.ts`
    - `boosts/routes.ts`
    - `payments/webhook.ts`
    - `me/boosts.ts`
    - `ai-connect/mcpClients.ts`
- **[api/src/app.ts](file:///home/akhilva/onway-api/sell-ox/api/src/app.ts)**:
  - Added optional `phase2Modules?: Phase2ModulesOptions` to `BuildAppOptions`.
  - Invoked `registerPhase2Modules(app, opts.phase2Modules ?? {})` inside the default routes block (`!opts.disableDefaultRoutes`).
  - Re-exported `PHASE2_MODULE_NAMES`, `registerPhase2Modules`, `Phase2ModuleName`, and `Phase2ModulesOptions`.
- **[workers/src/index.ts](file:///home/akhilva/onway-api/sell-ox/workers/src/index.ts)**:
  - Added `Phase2ProcessorSpec`, `PHASE2_PROCESSOR_SPECS`, `Phase2ProcessorDeps`, and `registerPhase2Processors(host, deps)` for all 7 Phase 2 processors:
    - `listing.embed` (concurrency: 4)
    - `ai.listing_draft` (concurrency: 2)
    - `chat.risk_scan` (concurrency: 4)
    - `listing.price_eval` (concurrency: 4)
    - `intel.aggregate` (concurrency: 1)
    - `offer.expire` (concurrency: 1)
    - `agent_actions.expire` (concurrency: 1)
  - Confirmed `intelScheduler` and `p2Schedulers` are already re-exported via `workers/src/schedulers/index.ts` → `export * from './schedulers/index.js'`.
- **[api/test/boot_wiring.test.ts](file:///home/akhilva/onway-api/sell-ox/api/test/boot_wiring.test.ts)**:
  - Verified `PHASE2_MODULE_NAMES` and all newly wired Phase 2 OpenAPI paths boot cleanly with zero route collisions.
- **[workers/test/wiring.test.ts](file:///home/akhilva/onway-api/sell-ox/workers/test/wiring.test.ts)**:
  - Added assertions for `PHASE2_PROCESSOR_SPECS` (7 queues, positive concurrencies), `registerIntelScheduler`, and `registerAllPhase2Schedulers` (3 schedulers).

## Verification
- `pnpm --filter @sellox/api build && pnpm --filter @sellox/api typecheck && pnpm --filter @sellox/api lint && pnpm --filter @sellox/api test test/boot_wiring.test.ts` → exit 0 (`3 passed (3)`).
- `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers typecheck && pnpm --filter @sellox/workers lint && pnpm --filter @sellox/workers test test/wiring.test.ts` → exit 0 (`6 passed (6)`).
