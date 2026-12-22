# Handoff: `P2-CNTR-01` (Phase 2 Contract DTOs)

**Status:** COMPLETE  
**Date:** 2026-12-22  
**Package:** `@sellox/contracts` (`packages/contracts/`)

## Files Created
- `packages/contracts/src/dto/offers.ts` — Structured offer request/action/list DTOs (`OFFER_DEFAULT_EXPIRY_HOURS = 48`, exchange note support, reuses `OfferSummaryDtoSchema` from `./deals.ts`), plus `MaskedCallInitiateRequest` / `MaskedCallResponse` / `MaskedCallStatus`.
- `packages/contracts/src/dto/questions.ts` — Public Listing Q&A DTOs (`CreateQuestionRequest`, `AnswerQuestionRequest`, `ListingQuestionDto`, `ListingQuestionsQuery`, `ListingQuestionsListResponse`). Public author summaries only (no PII).
- `packages/contracts/src/dto/intel.ts` — Fair-price estimate & insight DTOs (`PriceEstimateRequest`, `PriceEstimateResponse`, `PriceInsightDto`), price trends (`PriceTrendQuery`, `PriceTrendResponse`), and k-anonymous geo heatmap (`HeatmapQuery`, `HeatmapCellDto` enforcing nulled `value`/`medianInr` when `suppressed: true`, `HeatmapResponse`, `MIN_HEATMAP_K_ANONYMITY = 5`).
- `packages/contracts/src/dto/ai.ts` — Async AI listing draft DTOs (`CreateAiDraftRequest`, `AiDraftJobDto`, `AiDraftSuggestionDto` with bilingual `title`/`description`, `attributes`, `confidenceMap`, `qualityWarnings`), visual image search (`ImageSearchResponse`), and in-app assistant chat/SSE discriminated union (`AiChatRequest`, `AiChatSseEventDto` for `text_delta`, `tool_call`, `listing_cards`, `hitl_confirm`, `done`, `error`).
- `packages/contracts/src/dto/boosts.ts` — Boost plan definitions (`BOOST_3D`, `BOOST_7D`, `TOP_7D` via `BoostPlanSchema`), `BoostPlanDto`, `CreateBoostCheckoutRequest`, `BoostCheckoutResponse`, `PaymentWebhookPayloadDto`, `ActiveBoostSummaryDto`, `MeBoostsResponse`.
- `packages/contracts/src/dto/oauth.ts` — OAuth 2.1 + PKCE (`PkceCodeChallengeMethodSchema = z.literal('S256')`, strictly rejecting `'plain'`), DCR (`OAuthDcrRequest` / `OAuthDcrResponse`), Authorize, Token (discriminated union on `grant_type`), Revoke, and Connected OAuth Clients list DTOs.
- `packages/contracts/src/dto/agentActions.ts` — HITL Agent Action Inbox DTOs (`PayloadDigestSchema`, `AgentActionDto`, `AgentActionListQuery`, `AgentActionListResponse`, `ApproveAgentActionRequest` with optional `amountInr`/`priceInr`/`payloadDigest`, `RejectAgentActionRequest`, `AgentActionDecisionResponse`, `InternalMcpWriteRequest`, `InternalMcpWriteResponse`).
- `packages/contracts/test/phase2_dtos.test.ts` — 13 Vitest tests covering all 7 modules, including PKCE `plain` rejection, k-anonymity suppression invariant, media/expiry bounds, SSE event union, payment webhook schema, and SHA-256 `payloadDigest` validation.

## Files Modified
- `packages/contracts/src/dto/index.ts` — Exported all 7 new Phase 2 DTO modules with zero export name collisions.

## Files Untouched (Per Scope)
- `packages/contracts/openapi.json` (reserved for `P2-CNTR-02`)
- `app/lib/core/api/generated/**` (reserved for `P2-CNTR-02`)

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
 ✓ test/dto_openapi.test.ts (8) 566ms
 ✓ test/phase1_dto.test.ts (47)
 ✓ test/phase2_dtos.test.ts (13)

 Test Files  4 passed (4)
      Tests  84 passed (84)
   Start at  18:03:58
   Duration  1.54s (transform 537ms, setup 0ms, collect 1.98s, tests 644ms, environment 1ms, prepare 479ms)
```
