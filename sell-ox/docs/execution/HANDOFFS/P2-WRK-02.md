# Handoff Report: `P2-WRK-02` — Workers Valuation (`listing.price_eval`) & Intel Rollup (`intel.aggregate`)

- **WP ID:** `P2-WRK-02`
- **Status:** `DONE`
- **Date:** `2026-12-22`

## Deliverables
- `workers/src/processors/listingPriceEval.ts` — computes P25–P75 IQR range and `PriceVerdict` (`GOOD`/`FAIR`/`HIGH`/`UNKNOWN`, always `UNKNOWN` with null quantiles when `< 5` peers) via `@sellox/domain` `FairPriceService` and `@sellox/db` `queryPricePeers`, persists bilingual explanations.
- `workers/src/processors/intelAggregate.ts` — nightly aggregation and upsert of `MarketSegmentStat` rows plus k-anonymous heatmap pre-warming (`minSamples >= 5` overall, `>= 3` locality-scoped) with optional Redis caching (`intel:heatmap:*`).
- `workers/src/schedulers/intelScheduler.ts` — singleton BullMQ scheduler at `02:00 IST` (`30 20 * * *` UTC), re-exported from `workers/src/schedulers/index.ts`.
- `workers/test/p2_ops_workers.test.ts` — tests `< 5` peers -> `UNKNOWN`, `>= 5` peers -> `GOOD`/IQR, nightly rollup + heatmap cache, and scheduler cron.

## Verification
- `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers typecheck && pnpm --filter @sellox/workers lint && pnpm --filter @sellox/workers test`: **exit 0** (7 test files, 49/49 tests passed; `p2_ops_workers.test.ts`: 8/8 passed)
