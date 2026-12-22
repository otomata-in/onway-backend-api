# Handoff Report: `P2-WRK-05` — Offer/AgentAction Expiry, Phase 2 Schedulers & Quiet Hours

- **WP ID:** `P2-WRK-05`
- **Status:** `DONE`
- **Date:** `2026-12-22`

## Deliverables
- `workers/src/processors/offerExpire.ts` — supports delayed single-offer and periodic sweep expiration of past-due `PENDING` offers (`48h` TTL) via optimistic CAS, emitting `offer:updated` to conversation rooms.
- `workers/src/processors/agentActionsExpire.ts` — sweeps expired `PENDING` `AgentAction` rows (`> 24h` TTL) via optimistic CAS.
- `workers/src/schedulers/p2Schedulers.ts` — singleton BullMQ schedulers for `offer.expire` (`*/15 * * * *`), `agent_actions.expire` (`*/15 * * * *`), and Monday `08:00 IST` `WEEKLY` `alerts.digest` (`30 2 * * 1` UTC); re-exported from `workers/src/schedulers/index.ts`.
- `workers/src/processors/notificationsPush.ts` — added `isWithinIstQuietHours`, `computeNextIstQuietHoursEnd`, and `shouldBypassQuietHours` deferring non-safety pushes during `22:30–07:00 IST` until `07:00 IST` while always bypassing for `SAFETY_ALERT`.
- `workers/test/p2_ops_workers.test.ts` — verifies offer expiry + socket emit, agent-action expiry, Phase 2 schedulers, quiet-hours deferral, and `SAFETY_ALERT` bypass.

## Verification
- `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers typecheck && pnpm --filter @sellox/workers lint && pnpm --filter @sellox/workers test`: **exit 0** (7 test files, 49/49 tests passed)
