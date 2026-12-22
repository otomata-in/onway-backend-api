# Handoff: P2-API-06 — Boost Plans, Checkout & Signed Payment Webhook

## Summary
Implemented listing boost plan catalog, checkout initiation, user boost history, and raw-body HMAC-SHA256 verified idempotent payment webhooks backed by `@sellox/domain`'s `BoostService`.

## Files Created
- [api/src/modules/boosts/service.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/boosts/service.ts) — canonical boost plans catalog (`BOOST_3D`, `BOOST_7D`, `TOP_7D`), `createPrismaBoostRepository` (`FOR UPDATE` locking, `PaymentWebhookEvent` deduplication, CAS updates, `BoostStatus` ↔ `BoostLifecycleStatus` mapping), and `BoostsApiService`.
- [api/src/modules/boosts/routes.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/boosts/routes.ts) — `GET /v1/boosts/plans` and `POST /v1/boosts/checkout` (`app.authenticate`, `idempotency: true`).
- [api/src/modules/payments/webhook.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/payments/webhook.ts) — `POST /v1/payments/webhook` with raw-body `crypto.timingSafeEqual` HMAC-SHA256 signature verification (`401` on tampered/missing signature) and idempotent processing via `providerEventId` (`200` with `deduplicated: true` on replay).
- [api/src/modules/me/boosts.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/me/boosts.ts) — `GET /v1/me/boosts` (`app.authenticate`, splits `active` and `history`).

## Tests
- Covered in [api/test/p2_ai_hitl_boosts_apis.test.ts](file:///home/akhilva/onway-api/sell-ox/api/test/p2_ai_hitl_boosts_apis.test.ts) (plans catalog, tampered HMAC -> `401`, valid webhook -> `200` activating boost, duplicate webhook -> idempotent `200`).

## Notes
- `api/src/modules/index.ts` was intentionally NOT modified so all P2 API modules can be wired together in one step.
