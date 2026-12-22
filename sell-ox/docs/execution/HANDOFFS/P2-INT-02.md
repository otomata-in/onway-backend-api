# Handoff: `P2-INT-02` — NL Parser, 768-dim Embedder, Safety Classifier & `GeminiIntelligenceProvider`

**Package:** `@sellox/intelligence`  
**Status:** Complete & Verified (exit 0)

## Deliverables Created
1. `packages/intelligence/src/gemini/nlParser.ts`
   - `parseNaturalLanguageSearchWithFallback(input, options)` runs deterministic `nlPreParser` first, escalates to Gemini when `allowLlmFallback` and `apiKey` are present and confidence is below threshold, and cleanly falls back to `rules_only` on missing key, timeout/`AbortError`, HTTP 503, or schema error.
2. `packages/intelligence/src/gemini/embedder.ts`
   - `embedText(text, options)` and `embedImage(bytes, mime, options)` return L2-normalized `768`-dim vectors validated by `NormalizedEmbedding768Schema`.
   - Supports live Gemini `embedContent` REST calls (with deterministic folding projection if upstream dimension differs) and offline deterministic hashed-feature vectors so cosine similarity works consistently without API keys.
3. `packages/intelligence/src/gemini/safetyClassifier.ts`
   - `classifyProhibitedListing(input, options)` and `scoreChatMessageRisk(input, options)` layer deterministic `scamPatterns` rules (QR/UPI, advance-fee, OTP, external links, mass-message spam, bilingual `en`/`ml`/Manglish) with optional Gemini LLM scoring when unflagged by rules.
   - Added extra `4/6-digit OTP` request detection while preserving benign/negated-advice and real-estate security-deposit false-positive protections.
4. `packages/intelligence/src/gemini/GeminiIntelligenceProvider.ts`
   - Implements `IntelligenceProvider` composing all Phase 2 modules with timeout guards, `CircuitBreaker` awareness, and clean deterministic fallback when the circuit is `OPEN` or `apiKey` is absent.

## Exports & Verification
- Re-exported from `packages/intelligence/src/index.ts`.
- Verified via `packages/intelligence/test/gemini_phase2.test.ts` (missing key/HTTP 503/timeout fallback, `768`-dim L2 norm within `1e-5`, bilingual scam/prohibited recall, `GeminiIntelligenceProvider` circuit-breaker degradation).
- Existing `createIntelligenceProvider` production fail-closed guard preserved (`96/96` tests passing).
- `pnpm --filter @sellox/intelligence build && typecheck && lint && test` → **exit 0**.
