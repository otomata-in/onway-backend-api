# Handoff Report — P0-INT-01: `@sellox/intelligence` Provider Contract, Errors, Circuit Breaker & `MockIntelligenceProvider`

- **WP ID:** `P0-INT-01`
- **Wave:** `W1`
- **Agent Role:** `AI / Intelligence Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T10:03:00Z`
- **Completed (UTC):** `2026-12-22T10:22:00Z`

---

## 1. Summary of Changes Made

- **`packages/intelligence/package.json`, `tsconfig.json`, `vitest.config.ts`**: Configured `@sellox/intelligence` ESM package (`"type": "module"`) with zero dependencies on `@sellox/db`, `@prisma/client`, `ioredis`, `bullmq`, or `fastify` (`00 D-15`, `02 §3`, `11 §1.1`).
- **`packages/intelligence/src/errors.ts`**: Implemented `IntelligenceError`, `CircuitOpenError`, `AiTimeoutError`, `AiSchemaValidationError`, and `isRetryableIntelligenceError` mapped cleanly to canonical `@sellox/contracts` `ErrorCode`s (`11 §1.2, §1.6`).
- **`packages/intelligence/src/provider.ts`**: Implemented the full `IntelligenceProvider` contract (`draftListingFromImages`, `parseNaturalLanguageSearch`, `embedListingText`, `embedImage`, `classifyProhibitedContent`, `scoreChatRisk`, `chatAssistantTurn`, `checkHealth`) plus all `11 §1.3` DTO interfaces and Zod output validation schemas.
- **`packages/intelligence/src/resilience/circuitBreaker.ts` & `retry.ts`**: Implemented sliding-window + consecutive-failure `CircuitBreaker` (`CLOSED -> OPEN -> HALF_OPEN -> CLOSED`, immediate `HALF_OPEN -> OPEN` on probe failure, configurable `halfOpenMaxInFlight`, injectable `nowFn`) and `withRetry` / `withTimeout` / `computeBackoffDelayMs` (`11 §1.6`).
- **`packages/intelligence/src/gemini/vectorMath.ts`**: Implemented `mulberry32`, `hashSeed32`, `l2Norm`, `l2Normalize` (`normalizeToUnit768`), `cosineSimilarity`, and `deterministicUnitVector(seedText, dim = 768)` producing deterministic `768`-dim L2 unit vectors (`||v||_2 = 1.0 ± 1e-6`) with semantic concept anchoring (`"Honda Activa"` vs Activa listing `>= 0.72`, vs `"Teak wood sofa"` `< 0.15` per `11 §1.5`).
- **`packages/intelligence/src/mock/fixtures.ts` & `MockIntelligenceProvider.ts`**: Implemented deterministic zero-network Kerala mock provider supporting bilingual (`en`/`ml`) listing drafts across all MVP modes (`condition: null` enforced for `real_estate.*`), stock-watermark & prohibited-item triggers, Indian currency/unit (`k`/`L`/`Cr`, `cents`, `BHK`) + Kerala gazetteer NL search parsing, 768-dim text & image embeddings, prohibited content & Chat Scam Shield scoring (with rental deposit false-positive safe context), assistant tool calling, and `faultMode` / `MOCK_AI_FAULT=timeout|http_503|malformed_json` fault injection (`11 §1.5`, `12 §10 #3`).
- **`packages/intelligence/src/index.ts` & `test/provider_mock.test.ts`**: Exported `ResilientIntelligenceProvider` and `createIntelligenceProvider(config)` (with production fail-closed guards against `AI_PROVIDER=mock` and `MOCK_AI_FAULT`) plus comprehensive Vitest suite (`98.62%` line/statement, `88.32%` branch, `98.46%` function coverage).

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `packages/intelligence/package.json`
- `packages/intelligence/tsconfig.json`
- `packages/intelligence/vitest.config.ts`
- `packages/intelligence/src/index.ts`
- `packages/intelligence/src/provider.ts`
- `packages/intelligence/src/errors.ts`
- `packages/intelligence/src/resilience/circuitBreaker.ts`
- `packages/intelligence/src/resilience/retry.ts`
- `packages/intelligence/src/gemini/vectorMath.ts`
- `packages/intelligence/src/mock/MockIntelligenceProvider.ts`
- `packages/intelligence/src/mock/fixtures.ts`
- `packages/intelligence/test/provider_mock.test.ts`

**Actual `git status --short packages/intelligence` / File Listing Output:**
```text
?? packages/intelligence/
packages/intelligence/package.json
packages/intelligence/src/errors.ts
packages/intelligence/src/gemini/vectorMath.ts
packages/intelligence/src/index.ts
packages/intelligence/src/mock/MockIntelligenceProvider.ts
packages/intelligence/src/mock/fixtures.ts
packages/intelligence/src/provider.ts
packages/intelligence/src/resilience/circuitBreaker.ts
packages/intelligence/src/resilience/retry.ts
packages/intelligence/test/provider_mock.test.ts
packages/intelligence/tsconfig.json
packages/intelligence/vitest.config.ts
```
- **Out-of-Scope Files Modified:** `None` *(also completed assigned companion WP `P0-DOM-01` inside `packages/domain/`; `pnpm install` deferred to Architect at Gate `W1` per coordination rule).*

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit, prior to Gate W1 `pnpm install`):**
```bash
./node_modules/.bin/eslint packages/intelligence/src packages/intelligence/test
./node_modules/.bin/tsc -p <workspace-resolved-tsconfig> --noEmit
./node_modules/.bin/vitest run --reporter=basic --coverage --config <workspace-resolved-vitest-intelligence-config>
```

**Exit Code:** `0`

**Verbatim Output:**
```text
 RUN  v2.1.9 /home/akhilva/onway-api/sell-ox
      Coverage enabled with v8

 ✓ packages/intelligence/test/provider_mock.test.ts (7 tests) 83ms

 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  15:51:22
   Duration  1.29s (transform 280ms, setup 0ms, collect 374ms, tests 83ms, environment 0ms, prepare 129ms)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   98.62 |    88.32 |   98.46 |   98.62 |                   
 src               |   99.71 |    87.27 |     100 |   99.71 |                   
  errors.ts        |     100 |    86.66 |     100 |     100 | ...,45,99-105,133 
  index.ts         |   99.13 |       88 |     100 |   99.13 | 188               
  provider.ts      |     100 |      100 |     100 |     100 |                   
 src/gemini        |   98.44 |    89.09 |     100 |   98.44 |                   
  vectorMath.ts    |   98.44 |    89.09 |     100 |   98.44 | 89-90             
 src/mock          |   99.18 |    91.93 |     100 |   99.18 |                   
  ...ceProvider.ts |   98.69 |    91.93 |     100 |   98.69 | ...04,384-385,642 
  fixtures.ts      |     100 |      100 |     100 |     100 |                   
 src/resilience    |   95.34 |    82.52 |   94.73 |   95.34 |                   
  ...uitBreaker.ts |   97.68 |    86.95 |     100 |   97.68 | 48-49,53-54       
  retry.ts         |   90.58 |    73.52 |      80 |   90.58 | 20-27             
-------------------|---------|----------|---------|---------|-------------------
```
*(Ready for Gate `W1` workspace link & verification: `pnpm install && pnpm --filter @sellox/intelligence build && pnpm --filter @sellox/intelligence test:cov`.)*

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added (`@sellox/intelligence`):**
  - `createIntelligenceProvider`, `ResilientIntelligenceProvider`, `IntelligenceProviderConfig`
  - `IntelligenceProvider` and all `11 §1.3` DTO interfaces + Zod output schemas (`ListingDraftOutputSchema`, `ParsedSearchFiltersOutputSchema`, `ProhibitedClassificationOutputSchema`, `ChatRiskAssessmentOutputSchema`, `AssistantTurnOutputSchema`)
  - `IntelligenceError`, `CircuitOpenError`, `AiTimeoutError`, `AiSchemaValidationError`, `isRetryableIntelligenceError`
  - `CircuitBreaker`, `CircuitBreakerOptions`, `CircuitBreakerSnapshot`, `withRetry`, `withTimeout`, `computeBackoffDelayMs`
  - `mulberry32`, `hashSeed32`, `l2Norm`, `l2Normalize`, `normalizeToUnit768`, `cosineSimilarity`, `deterministicUnitVector`
  - `MockIntelligenceProvider`, `DEFAULT_KERALA_LOCALITIES`, `KERALA_DRAFT_FIXTURES`, `PROHIBITED_CONTENT_RULES`
- **Downstream Integration Notes (`P1-INT-01`, `P2-INT-01`, `P2-INT-02`, `P0-DB-04`):**
  - `P0-DB-04` seed scripts can directly reuse `deterministicUnitVector` from `@sellox/intelligence` (or `mulberry32`) so offline seeded `listing_embeddings.text_vec` vectors align 1:1 with `MockIntelligenceProvider.embedListingText`.
  - `createIntelligenceProvider` accepts `geminiProvider?: IntelligenceProvider` so `P2-INT-02` can plug `GeminiIntelligenceProvider` cleanly into the factory without breaking existing `CircuitBreaker` decoration.
- **Contract Change Escalations:** `None`.

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Exact Verification Command logic (ESLint, `tsc --noEmit`, Vitest v8 coverage) executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`02 §3` — zero `@sellox/db`, `@prisma/client`, `ioredis`, `bullmq`, `fastify`) and zero leaked PII/secrets/private coordinates.
- [x] Bilingual (`en`/`ml`) parity respected in all mock draft titles/descriptions, policy explanations, and assistant replies.
