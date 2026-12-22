# Work Package Handoff: `P4-DOM-01`

**Status:** COMPLETE  
**Date:** 2026-12-22  
**Package:** `@sellox/domain` (`packages/domain/`)  
**Scope:** Protected Reservation / Token Hold & Logistics/Inspection Partner State Machines & Services (`00 §1 D-17`, `01 §5`, `01 §14 #14`, `01 §17 OQ-7`)

## Files Created & Updated

### 1. Pure Zero-I/O State Machines (`packages/domain/src/machines/`)
- [reservationMachine.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/machines/reservationMachine.ts)
  - `createReservation` & `transitionReservation`: `PENDING_CAPTURE -> HELD -> RELEASED_TO_SELLER | REFUNDED_TO_BUYER | EXPIRED | CANCELLED` (plus pre-capture `PENDING_CAPTURE -> EXPIRED | CANCELLED`).
  - **Fail-closed compliance gate** (`assertReservationsComplianceApproved`): rejects any `complianceApproved !== true` with `DomainError.forbidden` (`RESERVATIONS_COMPLIANCE_NOT_APPROVED`).
  - **Token hold bounds** (`computeMaxReservationTokenInr`, `assertValidReservationTokenAmount`): enforces `100 <= amountInr <= Math.min(25_000, Math.floor(listingPriceInr * 0.05))`.
  - **Deal & escrow invariants**: enforces `buyerId !== sellerId`, `ACTIVE` listing eligibility, `72h` hold expiry window (`RESERVATION_HOLD_WINDOW_HOURS = 72`, `isReservationHoldExpired`), idempotent `CAPTURE_PAYMENT` webhook handling on `providerEventId`, mutual (`APPROVE_RELEASE`) or direct (`RELEASE_TO_SELLER`) seller payout, and automatic buyer refund + listing unlock on `HELD` 72h hold expiry (`EXPIRE`) or seller cancellation (`CANCEL`).
- [partnerOrderMachine.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/machines/partnerOrderMachine.ts)
  - `createPartnerQuote`, `transitionPartnerOrder`, `calculatePartnerQuote`, & `checkPartnerSla`: `QUOTED -> BOOKED -> IN_PROGRESS -> COMPLETED | SLA_BREACHED | CANCELLED` across `MOVERS`, `VEHICLE_INSPECTION`, and `PROPERTY_LEGAL_CHECK`.
  - **SLA tracking**: compares `slaDueAt` against injected `ctx.now` (`checkPartnerSla`), transitioning overdue `BOOKED` / `IN_PROGRESS` orders to `SLA_BREACHED`.
  - **Inspection badge invariant**: sets `inspectionBadgeIssued = true` and emits `ISSUE_LISTING_INSPECTION_BADGE` (`badgeLabel: 'Inspected'`) **only** when `partnerType === 'VEHICLE_INSPECTION' | 'PROPERTY_LEGAL_CHECK'` completes with `passed: true` (`MOVERS` or `passed: false` never issue an inspection badge).
  - **Webhook idempotency**: tracks `processedWebhookEventIds` so replayed partner webhook deliveries return clean no-ops without mutating version or duplicating events/effects.

### 2. Transactional Unit-of-Work Services (`packages/domain/src/services/`)
- [reservationService.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/services/reservationService.ts)
  - `ReservationService` wrapping `reservationMachine` via injectable `ReservationRepository` / `ReservationTx` port (`createReservation`, `capturePayment`, `approveRelease`, `releaseToSeller`, `refundToBuyer`, `cancelReservation`, `sweepExpiredHolds`).
  - Defaults `complianceApproved` to `false` (fail-closed), enforces single active hold (`PENDING_CAPTURE` | `HELD`) per listing, deduplicates `providerEventId` payment captures, enforces CAS optimistic locking, synchronizes listing `RESERVED` / `SOLD` / `ACTIVE` locks, and sweeps expired holds with automatic refunds.
- [partnerService.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/services/partnerService.ts)
  - `PartnerService` wrapping `partnerOrderMachine` via injectable `PartnerRepository` / `PartnerTx` port (`getQuoteBreakdown`, `createQuote`, `bookOrder`, `syncWebhookStatus`, `cancelOrder`, `detectSlaBreaches`).
  - Enforces listing mode compatibility (`VEHICLE_INSPECTION` -> `motors`, `PROPERTY_LEGAL_CHECK` -> `real_estate`), deduplicates `webhookEventId` deliveries, detects overdue SLA breaches, and persists `"Inspected"` badges via `issueListingInspectionBadge`.

### 3. Domain Events, Barrel Exports & Tests
- [DomainEvent.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/events/DomainEvent.ts) — Added `Reservation` & `PartnerOrder` aggregate types and Phase 4 domain event payloads (`ReservationCreated`, `ReservationCaptured`, `ReservationReleased`, `ReservationRefunded`, `ReservationExpired`, `ReservationCancelled`, `PartnerOrderQuoted`, `PartnerOrderBooked`, `PartnerOrderInProgress`, `PartnerOrderCompleted`, `PartnerOrderSlaBreached`, `PartnerOrderCancelled`, `ListingInspectionBadgeIssued`).
- [services/index.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/services/index.ts) & [index.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/index.ts) — Exported all 4 modules (`reservationMachine`, `partnerOrderMachine`, `reservationService`, `partnerService`).
- [phase4_domain.test.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/__tests__/phase4_domain.test.ts) — 11 comprehensive Vitest test suites covering fail-closed compliance gating, `5%` / `₹25,000` / `₹100` token cap bounds, idempotent payment capture, mutual/direct release, auto-refund on 72h expiry and seller cancellation, SLA breach detection, webhook idempotency, and `"Inspected"` badge issuance.

## Verification & Coverage Results

Command:
```bash
pnpm --filter @sellox/domain build && pnpm --filter @sellox/domain typecheck && pnpm --filter @sellox/domain lint && pnpm --filter @sellox/domain test
```
Exit code: `0` (`9/9` test files passed, `285/285` tests passed; 0 build, typecheck, or ESLint `domainPureCoreForbidden` errors).

v8 Coverage on `P4-DOM-01` modules (`>= 90%` branch target exceeded on every file):
- Overall (`4` new modules): **`99.56%` Stmts / `97.13%` Branch / `100%` Funcs / `99.56%` Lines**
  - `machines/reservationMachine.ts`: `100%` Stmts / **`99.32%` Branch** / `100%` Funcs
  - `machines/partnerOrderMachine.ts`: `100%` Stmts / **`96.34%` Branch** / `100%` Funcs
  - `services/reservationService.ts`: `98.86%` Stmts / **`95.18%` Branch** / `100%` Funcs
  - `services/partnerService.ts`: `98.54%` Stmts / **`96.77%` Branch** / `100%` Funcs
