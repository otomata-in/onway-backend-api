# Handoff: `P2-CNTR-02` (Phase 2–4 Canonical OpenAPI 3.1 Extension & Strict Dart 3 Contract Codegen Sync)

**Status:** COMPLETE  
**Date:** 2026-12-23  
**Packages:** `@sellox/contracts` (`packages/contracts/`), `sellox` Flutter app (`app/`)

## Summary
Extended the canonical Sell-Ox OpenAPI 3.1.0 specification (`packages/contracts/openapi.json`) via a modular `packages/contracts/src/openapiPhase2To4.ts` registry module covering all Phase 2, Phase 3, and Phase 4 enums, component DTO schemas, and `/v1/*` endpoints (now **125 paths** and **397 component schemas** total, with zero breaking changes to Phase 0/1 schemas or `openapi_public.json`). Regenerated the standalone strict Dart 3 contracts (`app/lib/core/api/generated/{enums,models,index}.dart` — **127 enhanced enums** with `@JsonValue` + `.unknown` fallback and **299 `@immutable` DTO classes**) compiling with **0 warnings/errors** under `flutter analyze`.

## Files Created
- `packages/contracts/src/openapiPhase2To4.ts` — Modular OpenAPI 3.1 component schema and endpoint registration for Phases 2–4:
  - **Phase 2:** Structured Offers & Masked Call (`/v1/conversations/{id}/offers`, `/v1/offers/{id}/{accept,decline,counter,withdraw}`, `/v1/conversations/{id}/call`), Public Listing Q&A (`/v1/listings/{id}/questions`, `/v1/questions/{id}/answer`), Fair-Price & k-Anonymous Heatmap (`/v1/intel/price-estimate`, `/v1/intel/price-trend`, `/v1/map/heatmap`, `/v1/listings/{id}/price-insight`), AI Listing Draft/Jobs/SSE Chat/Visual Image Search (`/v1/ai/listing-draft`, `/v1/ai/jobs/{id}`, `/v1/ai/chat`, `/v1/search/image`), HITL Agent Actions (`/v1/agent-actions`, `/v1/agent-actions/{id}`, `/v1/agent-actions/{id}/{approve,reject}`), Boosts & Payment Webhooks (`/v1/boosts/plans`, `/v1/boosts/checkout`, `/v1/me/boosts`, `/v1/payments/webhook`), and Connected MCP OAuth 2.1 Clients (`/v1/me/mcp-clients`, `/v1/me/mcp-clients/{clientId}`).
  - **Phase 3:** Visits & SafeMeetSpots (`/v1/conversations/{id}/visits`, `/v1/visits/{id}/{confirm,reschedule,cancel,complete}`, `/v1/safe-meet-spots`), Post-Deal Verified Reviews (`/v1/conversations/{id}/review`, `/v1/reviews/{id}`, `/v1/users/{id}/reviews`), Seller Funnel Analytics, Moderation Appeals, Batch Listing Drafts, Tokenized `GOVT_ID` KYC & Per-Client MCP Approval Policies (`/v1/me/analytics`, `/v1/me/appeals`, `/v1/listings/batch-draft`, `/v1/verification/govt-id/{init,status}`, `/v1/me/mcp-client-policies`, `/v1/me/mcp-client-policies/{clientId}`), and Admin 4-Eyes Appeals, Geography, Category Schemas & MCP Governance (`/v1/admin/appeals`, `/v1/admin/appeals/{id}/decide`, `/v1/admin/localities/{id}`, `/v1/admin/categories/{key}/schema`, `/v1/admin/mcp-usage`, `/v1/admin/api-tokens/{id}`).
  - **Phase 4:** Developer Public API Keys (`/v1/me/public-api-keys`, `/v1/me/public-api-keys/{id}`), Partner Quotes, Bookings & Listing Inspection Status (`/v1/partners/quotes`, `/v1/partners/bookings`, `/v1/listings/{id}/inspection`), and Compliance-Gated Protected Reservations (`/v1/reservations`, `/v1/reservations/{id}`, `/v1/reservations/{id}/{capture,release,refund}`).

## Files Modified
- `packages/contracts/src/openapi.ts` — Composed `registerPhase2To4OpenApi(registry)` and added Phase 2–4 OpenAPI tag metadata while preserving all existing Phase 0/1 schema names and paths.
- `packages/contracts/src/index.ts` — Re-exported `./openapiPhase2To4.js`.
- `packages/contracts/openapi.json` — Regenerated deterministic canonical sorted OpenAPI 3.1.0 specification (`pnpm --filter @sellox/contracts openapi:generate`).
- `app/lib/core/api/generated/{enums,models,index}.dart` — Regenerated strict Dart 3 enums and `@immutable` DTO classes (`pnpm --filter @sellox/contracts codegen:dart`).
- `packages/contracts/test/dto_openapi.test.ts` & `packages/contracts/test/phase1_dto.test.ts` — Added Phase 2–4 path & component schema parity assertions and excluded `*Request` / `BatchListingDraftItem` input schemas from response-only PII checks while enforcing zero-PII/private-location leak checks on all response DTOs.
- `app/test/contracts/openapi_contract_test.dart` — Added runtime wire-value, `.unknown` fallback, and `fromJson`/`toJson` round-trip assertions across Phase 2–4 generated Dart enums and DTO models.
- `app/test/unit/features/p3_features_widgets_test.dart` — Scoped `generated/enums.dart` import with `hide` for UI-layer P3 enums so `flutter analyze` passes with 0 ambiguous-import issues.

## Verification Output
All required commands exited `0`:
```bash
pnpm --filter @sellox/contracts openapi:generate
pnpm --filter @sellox/contracts codegen:dart
pnpm --filter @sellox/contracts build && pnpm --filter @sellox/contracts typecheck && pnpm --filter @sellox/contracts lint && pnpm --filter @sellox/contracts test
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze && flutter test test/contracts/openapi_contract_test.dart
```
```text
@sellox/contracts:
 ✓ test/core.test.ts (16)
 ✓ test/dto_openapi.test.ts (8)
 ✓ test/phase1_dto.test.ts (47)
 ✓ test/phase2_dtos.test.ts (13)
 ✓ test/phase3_dtos.test.ts (8)
 ✓ test/phase4_dtos.test.ts (5)
 Test Files  6 passed (6) | Tests 97 passed (97)

sellox Flutter app:
 Analyzing app...
 No issues found!
 +4: test/contracts/openapi_contract_test.dart — All tests passed!
```

