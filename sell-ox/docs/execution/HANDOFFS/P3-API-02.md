# Handoff Report — `P3-API-02`: Seller Funnel Analytics, Batch Drafts (`<= 50`), Appeals & Tokenized `GOVT_ID` KYC

- **WP ID:** `P3-API-02`
- **Status:** `COMPLETE`
- **Date:** `2026-12-22`
- **Package:** `@sellox/api` (`api/`)

## Summary of Changes

1. **Seller Funnel Analytics (`api/src/modules/me/analytics.ts`):**
   - `GET /v1/me/analytics?window=7d|30d|90d` (`200`) — aggregates `ListingStatsDaily` (`views -> saves -> chats`) alongside `Offer` (`offers`) and `COMPLETED`/`SOLD` deals (`deals`) over UTC daily buckets, computing stage conversion percentages and returning active listing quota usage (`FREE=10` / `PRO=200`).

2. **User Moderation Appeals (`api/src/modules/me/appeals.ts`):**
   - `POST /v1/me/appeals` (`201`) & `GET /v1/me/appeals` (`200`) — backed by `@sellox/domain` `AppealService` and shared `createPrismaAppealRepository`, enforcing the `7`-day submission window, `1` appeal per `moderationActionId`, and explicitly allowing `SUSPENDED` account owners to submit and track appeals.

3. **Batch Listing Drafts & Wildlife / Pet Welfare Screening (`api/src/modules/listings/batchDraft.ts`, `api/src/modules/listings/service.ts`):**
   - `POST /v1/listings/batch-draft` (`201`) — capped at `1..50` items (`MAX_BATCH_LISTING_DRAFTS = 50`, `400` on `> 50`).
   - Screens every batch item (and single-draft `POST /v1/listings`) through `@sellox/intelligence` `screenPetAndWildlifeListing`, blocking protected Indian wildlife (WPA 1972), CITES Schedule I species without verified permit, animal fighting, and `< 8 weeks` unweaned puppies/kittens with `422` (`ApiHttpError('VALIDATION_ERROR', ..., { statusCode: 422 })`).
   - Added PostGIS active-locality geo-resolution fallback in `ListingsApiService.createDraft` so Kochi/Ernakulam drafts resolve `district = 'Ernakulam'` automatically when `localityId` is omitted.

4. **Tokenized `GOVT_ID` KYC Verification (`api/src/modules/verifications/govtId.ts`):**
   - `POST /v1/verification/govt-id/init` (`200`) & `GET /v1/verification/govt-id/status` (`200`) — strictly `.strict()` schema + `FORBIDDEN_RAW_GOVT_ID_KEYS` and 12-digit Aadhaar / 10-char PAN regex rejection (`400 VALIDATION_ERROR`), persisting only `providerRef` + masked `maskedTarget`, and serializing duplicate `providerRef` checks across users via `pg_advisory_xact_lock` (`409 CONFLICT`).

## Owned / Touched Files

- `api/src/modules/me/analytics.ts` (new)
- `api/src/modules/me/appeals.ts` (new)
- `api/src/modules/listings/batchDraft.ts` (new)
- `api/src/modules/listings/service.ts` (updated)
- `api/src/modules/verifications/govtId.ts` (new)

## Verification

```bash
pnpm --filter @sellox/api build && pnpm --filter @sellox/api typecheck && pnpm --filter @sellox/api lint && (set -a && source /home/akhilva/onway-api/sell-ox/.env && set +a && pnpm --filter @sellox/api test test/boot_wiring.test.ts test/integration/p3_modes_and_apis.test.ts)
```
- Exit code: `0` (`Test Files 2 passed (2)`, `Tests 9 passed (9)`).

