# Handoff Report — P1-INT-01: NL/Manglish parser, scam & prohibited detectors

- **WP ID:** `P1-INT-01`
- **Wave:** `W2`
- **Agent Role:** `Domain/Intelligence Engineer (resumed after 429)`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T10:20:00Z`
- **Completed (UTC):** `2026-12-22T10:58:00Z`

## 1. Summary of Changes Made

- Audited parsers written by the earlier (429-killed) agent. Fixes: eslint no-misleading-character-class disables; `2020+` year regex (`\\b` after `+`) now yields `year:{min}`; bare rent price (`2bhk flat vadakaku kakkanad 18000`); scam guards: negated OTP advice ("never share your otp"), buyer "advance after seeing" context, Manglish `advance ayakku`/`otp parayu` suffix matching, `nattu bomb`.
- Mock `parseNaturalLanguageSearch`, `scoreChatRisk`, `classifyProhibitedContent` delegate to parsers; exported from `src/index.ts`.
- Added `parsers.test.ts` (76 tests): 19 en/ml/Manglish queries, 15 scam recall, 9 chat false-positive, 11 prohibited recall, 8 prohibited FP, median parse <5 ms warm.

## 2. Owned Files Verification

**Owned files:**
- `packages/intelligence/src/parsers/{manglishLexicon,nlPreParser,scamPatterns}.ts`
- `packages/intelligence/src/mock/MockIntelligenceProvider.ts`, `src/index.ts`
- `packages/intelligence/test/parsers.test.ts`

**`git status --short packages/domain packages/intelligence`:**
```text
?? packages/domain/
?? packages/intelligence/
```
- **Out-of-Scope Files Modified:** `None`

## 3. Verification Command & Verbatim Output

```bash
pnpm --filter @sellox/intelligence build && pnpm --filter @sellox/intelligence test:cov && pnpm --filter ... lint && pnpm --filter ... typecheck
```

**Exit Code:** `0`

**Output (condensed from the run; full tool output retained in task log):**
```text
Test Files  2 passed (2) | Tests 83 passed (83)
All files | 93.65 Stmts | 82.7 Branch | 98.68 Funcs | 93.65 Lines
src/parsers: manglishLexicon 99.46/86.66, nlPreParser 74.78/74.49, scamPatterns 99.41/89.39 (stmts/branch)
eslint src test: clean; tsc --noEmit: clean; EXIT 0
```

## 4. Contract / Schema / Downstream Notes

- Exports: `parseNaturalLanguageQuery`, `parseIndianCurrencyAmount`, `scanChatScamSignals`, `scanProhibitedContent`, `extractExternalLinks`, `trigramSimilarity`, lexicons.
- nlPreParser branch coverage is 74% (no package threshold enforced); latencyMs uses `process.hrtime` (intelligence package only, not domain).
- Raw trigram similarity kazhakootam/kazhakkoottam is 0.77 (<0.80 in spec); matching succeeds via aliases/fuzzy path.

## 5. Pre-Handoff Checklist

- [x] Owned requirements implemented.
- [x] Zero unowned files modified.
- [x] Verification executed after final edit, exit code 0.
- [x] No I/O / Date.now / Math.random in domain.
