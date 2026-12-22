# Handoff: `P4-CNTR-01` (Public Partner REST API, Webhook, Protected Reservation Contracts & Regional Indian Locales)

**Status:** COMPLETE  
**Date:** 2026-12-22  
**Packages:** `@sellox/contracts` (`packages/contracts/`), `@sellox/config` (`packages/config/`)

## Files Created
- `packages/contracts/src/dto/publicApi.ts` — Versioned (`/public/v1`) public developer REST API key, rate-tier, and redacted listing contracts:
  - `PublicApiTierSchema` (`'SANDBOX' | 'STARTER' | 'PARTNER'`), `PUBLIC_API_TIER_LIMITS`, `PublicApiScopeSchema`, `PublicApiKeyStatusSchema`.
  - `CreatePublicApiKeyRequestSchema`, prefix-only `PublicApiKeyDtoSchema` (`.strict()`, enforcing `sx_pub_test_*` for `SANDBOX` and `sx_pub_live_*` for `STARTER`/`PARTNER`, rejecting `plaintextKey`/`keyHash`), and create-once `CreatedPublicApiKeyResponseSchema` (returning `plaintextKey` once on creation while blocking `keyHash`).
  - `PublicListingDtoSchema`, `PublicListingSellerDtoSchema`, `PublicListingRiskSignalDtoSchema`, and `redactToPublicListingDto` enforcing strict MCP redaction parity: strips/rejects `phoneE164`, `email`, private `location`/`exactLocation`, `riskScore`, non-`EXACT` `boundary` polygons (`boundary` must be `null` whenever `locationPrecision !== 'EXACT'`), and `RiskSignal.details`.
  - `PublicListingsQuerySchema`, `PublicListingsResponseSchema`, `PublicListingIdParamSchema`.
- `packages/contracts/src/dto/partners.ts` — Movers, vehicle inspection, and property legal-check partner schemas:
  - `PartnerTypeSchema` (`'MOVERS' | 'VEHICLE_INSPECTION' | 'PROPERTY_LEGAL_CHECK'`), `PartnerBookingStatusSchema`, `PartnerSlaStatusSchema`, `InspectionVerdictSchema`, `PartnerWebhookEventTypeSchema`.
  - `PartnerQuoteRequestSchema` (requiring `pickupLocation` + `dropoffLocation` for `MOVERS`), `PartnerQuoteDtoSchema` (`totalAmountInr === baseAmountInr + taxAmountInr`), `PartnerQuotesResponseSchema`.
  - `CreatePartnerBookingRequestSchema`, `PartnerBookingDtoSchema`, `PartnerSlaSummaryDtoSchema`, `PartnerInspectionReportSummaryDtoSchema` (`checkpointsPassed <= checkpointsTotal`, `FAIL` forbids `badgeEligible`), `PartnerWebhookEventDtoSchema`, `PartnerWebhookAckResponseSchema`.
- `packages/contracts/src/dto/reservations.ts` — Compliance-gated (`RESERVATIONS_COMPLIANCE_APPROVED`) protected reservation / token hold schemas:
  - `ReservationHoldStatusSchema` (`'PENDING_CAPTURE' | 'HELD' | 'RELEASED_TO_SELLER' | 'REFUNDED_TO_BUYER' | 'EXPIRED' | 'CANCELLED'`), `ReservationRefundReasonSchema`.
  - `CreateReservationHoldRequestSchema`, `ReservationHoldDtoSchema`, and `computeMaxReservationHoldInr` enforcing dual whole-rupee caps: `holdAmountInr <= Math.floor(listingPriceInr * 0.05)` (`<= 5%` of listing price) AND `holdAmountInr <= 25_000` INR (`MAX_RESERVATION_HOLD_INR`), plus `buyerId !== sellerId` and `RELEASED_TO_SELLER` / `REFUNDED_TO_BUYER` timestamp invariants.
  - `ReleaseReservationRequestSchema` (6-digit handover confirmation code) and `RefundReservationRequestSchema`.
- `packages/contracts/src/openapiPublic.ts` & `packages/contracts/openapi_public.json` — Deterministic OpenAPI 3.1.0 public developer & partner specification covering `/public/v1/listings`, `/public/v1/listings/{id}`, `/public/v1/modes`, `/public/v1/localities`, `/public/v1/partners/quotes`, and `/public/v1/partners/webhooks`.
- `packages/contracts/test/phase4_dtos.test.ts` — Vitest suite verifying all Phase 4 contract invariants, MCP-parity redaction, partner SLA/inspection webhooks, `<= 5%` / `<= ₹25,000` reservation caps, and deterministic `openapi_public.json` parity.
- `packages/config/src/i18n/regionalLocales.ts` — Phase 4 regional Indian locale catalog supporting English (`en`), Malayalam (`ml`), Tamil (`ta`), Kannada (`kn`), and Hindi (`hi`) (`SUPPORTED_WEB_LOCALES = ['en', 'ml', 'ta', 'kn', 'hi']`, `WEB_LOCALE_METADATA`, `REGIONAL_LOCALE_CATALOGS` across navigation, UI chrome, all 11 canonical modes, and trust/safety notices, plus `normalizeWebLocale`, `getRegionalLocaleCatalog`, `getRegionalLabel`).
- `packages/config/test/regional_i18n.test.ts` — Vitest suite verifying `SUPPORTED_WEB_LOCALES`, 100% key parity across all 5 locales, native Malayalam/Tamil/Kannada/Devanagari Unicode scripts, and BCP-47 `Accept-Language` normalization.

## Files Modified
- `packages/contracts/src/dto/index.ts` — Exported `./publicApi.js`, `./partners.js`, and `./reservations.js`.
- `packages/contracts/src/index.ts` — Exported `./openapiPublic.js` alongside untouched `./openapi.js` (`openapi.json` remains byte-identical).
- `packages/contracts/package.json` — Added `openapi_public.json` to `files` and `openapi:public:generate` script.
- `packages/config/src/index.ts` & `packages/config/src/i18n/index.ts` — Exported `./i18n/regionalLocales.js` with zero breaking changes to existing `en`/`ml` catalogs and tests.

## Verification Output
Commands executed (both exited `0`):
```bash
pnpm --filter @sellox/config build && pnpm --filter @sellox/config typecheck && pnpm --filter @sellox/config lint && pnpm --filter @sellox/config test
pnpm --filter @sellox/contracts build && pnpm --filter @sellox/contracts typecheck && pnpm --filter @sellox/contracts lint && pnpm --filter @sellox/contracts test
```
```text
@sellox/config:
 ✓ test/env.test.ts (17)
 ✓ test/i18n.test.ts (7)
 ✓ test/regional_i18n.test.ts (3)
 Test Files  3 passed (3) | Tests 27 passed (27)

@sellox/contracts:
 ✓ test/core.test.ts (16)
 ✓ test/dto_openapi.test.ts (8)
 ✓ test/phase1_dto.test.ts (47)
 ✓ test/phase2_dtos.test.ts (13)
 ✓ test/phase3_dtos.test.ts (8)
 ✓ test/phase4_dtos.test.ts (5)
 Test Files  6 passed (6) | Tests 97 passed (97)
```
