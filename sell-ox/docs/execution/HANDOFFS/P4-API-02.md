# Handoff Report — `P4-API-02`: Movers & Inspection Partner Integrations + Compliance-Gated Reservation Payments

- **WP ID:** `P4-API-02`
- **Status:** `COMPLETE`
- **Date:** `2026-12-22`
- **Package:** `@sellox/api` (`api/`)

## Summary of Changes

1. **Movers & Vehicle/Property Inspection Partner Integrations (`api/src/modules/partners/service.ts`, `api/src/modules/partners/routes.ts`):**
   - `POST /v1/partners/quotes` (`200`, JWT) & `POST /public/v1/partners/quotes` (`200`, `X-Api-Key` with `public:partners:quotes` scope) — deterministic `MOVERS`, `VEHICLE_INSPECTION`, and `PROPERTY_LEGAL_CHECK` quote generation (`totalAmountInr === baseAmountInr + taxAmountInr`) with SLA commitments backed by `@sellox/domain` `PartnerService`.
   - `POST /v1/partners/bookings` (`201`, JWT + idempotency) — confirms quoted partner bookings in `partner_bookings` with `FOR UPDATE` + CAS optimistic locking and SLA due tracking.
   - `GET /v1/listings/:id/inspection` (`200`) — exposes `"Inspected"` badge status and latest partner inspection report summary by UUID or `SX-*` `publicCode`.
   - `POST /public/v1/partners/webhooks` (`200`) — constant-time `crypto.timingSafeEqual` HMAC-SHA256 verification (`X-SellOx-Partner-Signature`, returning `401` on missing/tampered signature), idempotent event deduplication via `PartnerService.syncWebhookStatus`, SLA breach transitions, and `"Inspected"` badge issuance on passed `VEHICLE_INSPECTION` / `PROPERTY_LEGAL_CHECK` completions.

2. **Compliance-Gated Protected Reservation / Token Holds (`api/src/modules/reservations/service.ts`, `api/src/modules/reservations/routes.ts`):**
   - Implemented `POST /v1/reservations` (`201`), `GET /v1/reservations/:id` (`200`), `POST /v1/reservations/:id/capture` (`200`), `POST /v1/reservations/:id/release` (`200`), and `POST /v1/reservations/:id/refund` (`200`) backed by `@sellox/domain` `ReservationService` and `reservation_holds`.
   - **Strictly fail-closed compliance gate**: dynamically checks `process.env.RESERVATIONS_COMPLIANCE_APPROVED === 'true'`, returning `403 FORBIDDEN` with `RESERVATIONS_COMPLIANCE_NOT_APPROVED` whenever unset or `false`.
   - When enabled, enforces `<= 5%` of listing price AND `<= ₹25,000` whole-rupee token hold cap, `FOR UPDATE` single active hold per listing (`409` on competing active hold), idempotent `providerEventId` payment capture (`PENDING_CAPTURE -> HELD` + `RESERVED` listing lock), handover release (`HELD -> RELEASED_TO_SELLER` + `SOLD`), and seller/staff refund (`HELD -> REFUNDED_TO_BUYER` + unlock to `ACTIVE`).

## Owned / Touched Files

- `api/src/modules/partners/service.ts` (new)
- `api/src/modules/partners/routes.ts` (new)
- `api/src/modules/reservations/service.ts` (new)
- `api/src/modules/reservations/routes.ts` (new)
- `api/src/modules/index.ts` (wired in `PHASE4_MODULE_NAMES` & `registerPhase4Modules`)
- `api/src/app.ts` (wired in `buildApp`)

## Verification

```bash
pnpm --filter @sellox/api build && pnpm --filter @sellox/api typecheck && pnpm --filter @sellox/api lint && (set -a && source /home/akhilva/onway-api/sell-ox/.env && set +a && pnpm --filter @sellox/api test test/boot_wiring.test.ts test/public_api_regression.test.ts)
```
- Exit code: `0` (`Test Files 2 passed (2)`, `Tests 8 passed (8)`).

