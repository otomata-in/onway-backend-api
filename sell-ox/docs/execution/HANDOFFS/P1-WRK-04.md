# Handoff — `P1-WRK-04` (Workers Listing Expiry Sweep & FCM Push Delivery)

- **Wave:** `W4`
- **Status:** Complete
- **Spec References:** `00 §10`, `01 US-07.03`, `US-11.01`, `04 §5.2`, `04 §6`, `12 §3.1`

## Owned Files Created
- `workers/src/lib/fcmTransport.ts` — `createMockFcmTransport` (`FCM_MODE=mock` capture sink with `simulateUnregisteredToken`), `createFcmHttpV1Transport` (FCM HTTP v1 adapter shell mapping `UNREGISTERED`/`NOT_FOUND`/invalid registration token errors to `unregistered: true`), `createFcmTransport`.
- `workers/src/processors/listingExpire.ts` — `processListingExpireJob` (sends `-3d` `LISTING_EXPIRING` once per listing, transitions past-due `ACTIVE` listings to `EXPIRED` via CAS, emits `listing:status_changed` via `RealtimeSocketEmitter`, enqueues `LISTING_EXPIRED` push).
- `workers/src/processors/notificationsPush.ts` — `processNotificationsPushJob` (renders `en`/`ml` copy via `@sellox/config/i18n` `renderNotificationTemplate`, delivers via `FcmTransport`, deletes unregistered/expired device tokens).
- `workers/src/schedulers/expiryScheduler.ts` — `registerExpiryScheduler` (singleton BullMQ Job Scheduler `listing-expire-singleton` at `0 * * * *` UTC).
- `workers/test/w4_workers.test.ts` — unit tests covering `-3d` reminder idempotency, expiry CAS + socket emit, `en`/`ml` mock FCM delivery + dead-token cleanup, HTTP v1 `UNREGISTERED` mapping, and scheduler registration.

## Verification
```bash
pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers typecheck && pnpm --filter @sellox/workers lint && pnpm --filter @sellox/workers test test/w4_workers.test.ts
```
- Exit code `0`: `tsc -p tsconfig.json`, `tsc --noEmit`, `eslint src test`, `vitest run test/w4_workers.test.ts` (`1 passed (1)`, `7 passed (7)`).

## Integration Note (W5)
- `workers/src/index.ts` was **not** modified; W5 should wire `processListingExpireJob`, `processNotificationsPushJob`, `createFcmTransport`, and `registerExpiryScheduler`.
- Open Contract Change Requests: None.
