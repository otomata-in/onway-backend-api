# Handoff: `P3-CNTR-01` (Phase 3 Contract Extensions)

**Status:** COMPLETE  
**Date:** 2026-12-22  
**Package:** `@sellox/contracts` (`packages/contracts/`)

## Files Created
- `packages/contracts/src/dto/visits.ts` — Visit scheduling, turn-taking lifecycle, and curated `SafeMeetSpot` DTOs (`ProposeVisitRequest`, `ConfirmVisitRequest`, `RescheduleVisitRequest`, `CancelVisitRequest`, `CompleteVisitRequest`, `VisitDto`, `SafeMeetSpotDto`, `SafeMeetSpotsQuery`, `SafeMeetSpotsResponse`). Enforces `exactLocationRevealed === true` **only** when `status === 'CONFIRMED'` (and blocks `revealedPoint` whenever `exactLocationRevealed === false`).
- `packages/contracts/src/dto/reviews.ts` — Post-deal verified review DTOs (`CreateDealReviewRequest` enforcing integer `1..5` stars, unique `DealReviewTag` tags, `<= 600` char comment; `UpdateDealReviewRequest` within `48h` single-edit window; `DealReviewDto` blocking self-reviews and `> 48h` edits; `UserReviewsListQuery`, `UserReviewsListResponse`). Public reviewer summaries only (zero PII).
- `packages/contracts/src/dto/appeals.ts` — Moderation appeal (`CreateModerationAppealRequest` within `APPEAL_SUBMISSION_WINDOW_DAYS = 7`, `<= 5` unique `evidenceMediaIds`) and 4-eyes adjudication DTOs (`ModerationAppealDto` enforcing `reviewerId !== originalModeratorId` and `reviewerId !== appellantId`, `DecideModerationAppealRequest` with `APPROVE_OVERTURN | REJECT_UPHOLD` + `reasonCode`, `AdminAppealsListQuery`, `AdminAppealsListResponse`).
- `packages/contracts/src/dto/p3Modes.ts` —
  - Canonical Phase 3 mode definitions (`PHASE3_MODE_DEFINITIONS`) and all 31 bilingual (`en` + `ml`) `CategorySchemaDto` definitions (`PHASE3_CATEGORY_SCHEMAS`, `PHASE3_CATEGORY_SCHEMA_LIST`) across `fashion` (7), `hobbies` (6), `pets` (6 — enforcing `age_weeks >= 8` via `MIN_PET_AGE_WEEKS = 8` and required `non_wildlife_declaration` boolean), `commercial` (6), and `free` (6 — locked to `GIVEAWAY` / `priceInr === 0`).
  - Batch listing draft DTOs (`BatchListingDraftItem`, `BatchCreateListingDraftsRequest` capped at `1..50` items via `MAX_BATCH_LISTING_DRAFTS = 50`, `BatchCreateListingDraftsResponse`).
  - Per-client MCP approval policy DTOs (`McpClientApprovalRuleSchema`: `'ALWAYS_ASK' | 'ALLOW_LOW_RISK' | 'NEVER_ALLOW'`, `LOW_RISK_AGENT_ACTION_KINDS`, `McpClientPolicyDto`, `UpsertMcpClientPolicyRequest`).
  - Seller funnel analytics DTOs (`SellerAnalyticsWindowSchema`: `'7d' | '30d' | '90d'`, `SellerFunnelAnalyticsQuery`, `SellerFunnelAnalyticsDto` tracking `views -> saves -> chats -> offers -> deals` + conversion rates & daily series).
  - Tokenized `GOVT_ID` KYC verification DTOs (`GovtIdDocumentTypeSchema`, `GovtIdVerificationInitRequest`, `GovtIdVerificationStatusDto`) using `.strict()` and Aadhaar/PAN pattern guards so only `providerRef` + masked `maskedTarget` are accepted (zero raw Aadhaar/PAN fields or values).
- `packages/contracts/test/phase3_dtos.test.ts` — 8 Vitest test suites verifying all 4 Phase 3 DTO modules and security/domain invariants (`CONFIRMED`-only `exactLocationRevealed`, `1..5` star bounds & `48h` edit window, `7d` appeal window & 4-eyes `reviewerId !== originalModeratorId`, `< 8 weeks` pet rejection & `non_wildlife_declaration`, `<= 50` batch draft cap, `NEVER_ALLOW` client policy, `7d/30d/90d` funnel analytics, and strict rejection of raw Aadhaar/PAN keys and values).

## Files Modified
- `packages/contracts/src/dto/deals.ts` — Removed unused 2-line `VisitDtoSchema` / `VisitDto` placeholder alias (`VisitSummaryDtoSchema` preserved byte-identically) so `visits.ts` canonically owns `VisitDtoSchema` / `VisitDto` with zero export collision and zero OpenAPI drift.
- `packages/contracts/src/dto/index.ts` — Re-exported `./visits.js`, `./reviews.js`, `./appeals.js`, and `./p3Modes.js`.

## Verbatim Verification Output
Command:
```bash
pnpm --filter @sellox/contracts build && pnpm --filter @sellox/contracts typecheck && pnpm --filter @sellox/contracts lint && pnpm --filter @sellox/contracts test
```
Exit code: `0`
```text
$ tsc -p tsconfig.json
$ tsc -p tsconfig.json --noEmit
$ eslint src test
$ vitest run

 RUN  v2.1.9 /home/akhilva/onway-api/sell-ox/packages/contracts

 ✓ test/core.test.ts (16)
 ✓ test/dto_openapi.test.ts (8) 535ms
 ✓ test/phase1_dto.test.ts (47)
 ✓ test/phase2_dtos.test.ts (13)
 ✓ test/phase3_dtos.test.ts (8)

 Test Files  5 passed (5)
      Tests  92 passed (92)
   Start at  21:19:20
   Duration  1.47s (transform 649ms, setup 0ms, collect 2.80s, tests 653ms, environment 1ms, prepare 553ms)
```
