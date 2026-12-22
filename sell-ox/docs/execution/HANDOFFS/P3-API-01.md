# Handoff Report — `P3-API-01`: Visits, `SafeMeetSpot` Suggestions & Post-Deal Verified Reviews

- **WP ID:** `P3-API-01`
- **Status:** `COMPLETE`
- **Date:** `2026-12-22`
- **Package:** `@sellox/api` (`api/`)

## Summary of Changes

1. **Visits & `SafeMeetSpot` API (`api/src/modules/visits/service.ts`, `api/src/modules/visits/routes.ts`):**
   - Implemented transactional `createPrismaVisitRepository` and `VisitsApiService` backed by `@sellox/domain` `VisitService`:
     - `POST /v1/conversations/:id/visits` (`201`) — proposes a visit (`MIN_VISIT_LEAD_MINUTES = 15`), enforcing single open visit per conversation and `exactLocationRevealed === false` (`revealedPoint: null`).
     - `GET /v1/conversations/:id/visits` (`200`) — participant-scoped visit listing suppressing exact coordinates in SQL and DTO projection unless `status === 'CONFIRMED'`.
     - `POST /v1/visits/:id/confirm` (`200`) — strict turn-taking (`counterparty !== proposerId`), unlocking `exactLocationRevealed: true` and `revealedPoint` **only** while `status === 'CONFIRMED'`.
     - `POST /v1/visits/:id/reschedule` (`200`) — transfers turn to counterparty and immediately revokes `exactLocationRevealed` (`false`, `revealedPoint: null`).
     - `POST /v1/visits/:id/cancel` (`200`) — cancels open visit and immediately revokes `exactLocationRevealed`.
     - `POST /v1/visits/:id/complete` (`200`) — marks `CONFIRMED` visit `COMPLETED` (transitioning `conversation.dealStage = 'COMPLETED'`) or `NO_SHOW`, resetting `exactLocationRevealed` to `false`.
     - `GET /v1/safe-meet-spots` (`200`) — PostGIS `ST_DWithin` nearest-first public `SafeMeetSpot` lookup (`en` + `ml`).

2. **Post-Deal Verified Reviews API (`api/src/modules/reviews/service.ts`, `api/src/modules/reviews/routes.ts`):**
   - Implemented `ReviewsApiService` backed by `@sellox/domain` `reviewGuards` (`assertPostDealReviewEligible`, `assertReviewEditWindowOpen`, `assertValidReviewRating`, `assertValidReviewTags`, `sanitizeReviewComment`) and `@sellox/db` (`checkReviewEligibility`, `recomputeUserRatingStats`):
     - `POST /v1/conversations/:id/review` (`201`) — enforces `COMPLETED`/`SOLD` deal gate (`409` before completion, `403` for non-participants/blocked conversations, `409` on duplicate review or expired `14d` window) and atomically recomputes reviewee `ratingAvg` & `ratingCount`.
     - `PATCH /v1/reviews/:id` (`200`) — allows a single edit (`editCount < 1`) within `48h` of creation (`409` on second edit or expired window) and atomically recomputes `ratingAvg` & `ratingCount`.
     - `GET /v1/users/:id/reviews` (`200`) — cursor-paginated public reviews with zero reviewer PII exposure.

## Owned / Touched Files

- `api/src/modules/visits/service.ts` (new)
- `api/src/modules/visits/routes.ts` (new)
- `api/src/modules/reviews/service.ts` (new)
- `api/src/modules/reviews/routes.ts` (new)
- `api/src/modules/index.ts` (wired in `registerPhase3Modules`)
- `api/src/app.ts` (wired in `buildApp`)

## Verification

```bash
pnpm --filter @sellox/api build && pnpm --filter @sellox/api typecheck && pnpm --filter @sellox/api lint && (set -a && source /home/akhilva/onway-api/sell-ox/.env && set +a && pnpm --filter @sellox/api test test/boot_wiring.test.ts test/integration/p3_modes_and_apis.test.ts)
```
- Exit code: `0` (`Test Files 2 passed (2)`, `Tests 9 passed (9)`).

