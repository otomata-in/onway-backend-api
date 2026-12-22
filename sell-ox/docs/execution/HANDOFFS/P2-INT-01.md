# Handoff: `P2-INT-01` — Gemini Prompts, Schemas, Mode Draft Fixtures & Unit Modules

**Package:** `@sellox/intelligence`  
**Status:** Complete & Verified (exit 0)

## Deliverables Created
1. `packages/intelligence/src/gemini/prompts.ts`
   - Bilingual (`en`/`ml`/Manglish) system prompts for listing drafting, NL search parsing, prohibited-item classification, chat scam detection, and assistant turns.
   - `wrapUntrustedData(label, content)` delimits user transcripts, queries, and chat messages with `trust="untrusted_data"` and escapes nested closing tags to block prompt injection.
2. `packages/intelligence/src/gemini/schemas.ts`
   - Strict Zod schemas for Gemini REST envelopes and structured JSON outputs (`GeminiListingDraftPayloadSchema`, `GeminiNlParsePayloadSchema`, `GeminiProhibitedClassificationPayloadSchema`, `GeminiChatRiskPayloadSchema`, `NormalizedEmbedding768Schema`).
   - `extractJsonFromModelText()` strips optional markdown code fences before parsing.
3. `packages/intelligence/src/mock/draftFixtures.ts`
   - Deterministic mode-specific mock listing fixtures (`real_estate`, `gadgets`, `appliances`, `furniture`, `motors`) with bilingual `title`/`description`, schema-valid `attributes`, `confidenceMap`, and `qualityWarnings`.
   - Enforces `condition: null` for `real_estate.*`.
4. `packages/intelligence/src/gemini/draftProvider.ts`
   - `draftListingFromPhotos(input, options)` supports live Gemini `generateContent` HTTP calls when `apiKey` is provided and falls back cleanly to `MODE_DRAFT_FIXTURES` + quality warnings (`LOW_PHOTO_COUNT`, `STOCK_PHOTO_SUSPECTED`, `WATERMARK_DETECTED`) and prohibited checks when unconfigured/mocked/failing.

## Exports & Verification
- Re-exported from `packages/intelligence/src/index.ts`.
- Verified via `packages/intelligence/test/gemini_phase2.test.ts` (schema validity across all 5 modes, untrusted-data framing, prohibited & stock-photo warnings, live HTTP parse + HTTP 503 fallback).
- `pnpm --filter @sellox/intelligence build && typecheck && lint && test` → **exit 0** (4 test files, 96 tests passed).
