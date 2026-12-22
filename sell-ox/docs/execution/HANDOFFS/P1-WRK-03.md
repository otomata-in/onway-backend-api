# Handoff — `P1-WRK-03` (Workers Saved-Search Instant Matcher & Daily Digest Scheduler)

- **Wave:** `W4`
- **Status:** Complete
- **Spec References:** `00 §10`, `01 US-10.02`, `03 §6 Q8`, `04 §5.2–5.3`

## Owned Files Created
- `workers/src/processors/alertsMatch.ts` — `processAlertsMatchJob` + `createPrismaAlertsMatchRepository` (Q8 via `matchSavedSearchesForListing`, defensive self/block exclusion, `SavedSearchMatch` `(savedSearchId, listingId)` dedup, `NEW_MATCH`/`PRICE_DROP` notification creation, `INSTANT` push enqueue).
- `workers/src/processors/alertsDigest.ts` — `processAlertsDigestJob` (groups pending `DAILY`/`WEEKLY` matches into a single consolidated notification & push per user, marks matches notified).
- `workers/src/schedulers/digestScheduler.ts` — `registerDailyDigestScheduler` (singleton BullMQ Job Scheduler `alerts-digest-daily-singleton` at `30 2 * * *` UTC = `08:00 IST`).
- `workers/test/w4_workers.test.ts` — unit tests covering dedup, seller/block exclusion, `INSTANT` vs `DAILY`, digest grouping, and scheduler registration.

## Verification
```bash
pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers typecheck && pnpm --filter @sellox/workers lint && pnpm --filter @sellox/workers test test/w4_workers.test.ts
```
- Exit code `0`: `tsc -p tsconfig.json`, `tsc --noEmit`, `eslint src test`, `vitest run test/w4_workers.test.ts` (`1 passed (1)`, `7 passed (7)`).

## Integration Note (W5)
- `workers/src/index.ts` was **not** modified; W5 should register `processAlertsMatchJob`, `processAlertsDigestJob`, and `registerDailyDigestScheduler` on `WorkerHost`.
- Open Contract Change Requests: None.
