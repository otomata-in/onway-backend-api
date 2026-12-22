# Handoff — `P1-WRK-05` (Workers Phase 1 Risk Scan, MCP Audit Daily Rollup & DPDP Media Purge)

- **Wave:** `W4`
- **Status:** Complete
- **Spec References:** `00 §10`, `03 §8.4`, `04 §5.2`, `04 §8`, `11 §6`, `11 §10.3`

## Owned Files Created
- `workers/src/processors/listingRiskScan.ts` — `processListingRiskScanJob` (evaluates prohibited keywords via `scanProhibitedContent` from `@sellox/intelligence` + `NEW_ACCOUNT` velocity `< 24h` & `>= 3` listings, creates `RiskSignal` rows, auto-quarantines severe matches to `PENDING_REVIEW` via CAS + emits `listing:status_changed`).
- `workers/src/processors/mcpAuditRollup.ts` — `processMcpAuditRollupJob` (aggregates `mcp_audit_logs` daily for `utcDate`, upserts rollup rows, prunes raw logs older than `retentionDays`, default `180`).
- `workers/src/processors/dpdpPurge.ts` — `processDpdpPurgeJob` (deletes non-sold R2/S3 objects via `WorkerS3Adapter.deleteObjects`, preserves sold/protected keys, clears Redis user/session/PAT cache keys).
- `workers/src/schedulers/rollupScheduler.ts` — `registerRollupScheduler` (singleton BullMQ Job Scheduler `mcp-audit-rollup-singleton` at `5 0 * * *` UTC).
- `workers/test/w4_workers.test.ts` — unit tests covering prohibited keyword quarantine, `NEW_ACCOUNT` velocity, daily rollup + retention pruning, scheduler registration, and DPDP object/Redis purge.

## Verification
```bash
pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers typecheck && pnpm --filter @sellox/workers lint && pnpm --filter @sellox/workers test test/w4_workers.test.ts
```
- Exit code `0`: `tsc -p tsconfig.json`, `tsc --noEmit`, `eslint src test`, `vitest run test/w4_workers.test.ts` (`1 passed (1)`, `7 passed (7)`).

## Integration Note (W5)
- `workers/src/index.ts` was **not** modified; W5 should wire `processListingRiskScanJob`, `processMcpAuditRollupJob`, `processDpdpPurgeJob`, and `registerRollupScheduler`.
- Open Contract Change Requests: None.
