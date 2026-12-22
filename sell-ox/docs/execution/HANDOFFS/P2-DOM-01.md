# Work Package Handoff: `P2-DOM-01`

**Package:** `@sellox/domain`  
**Scope:** Phase 2 Pure State Machines & Guards (zero-I/O)  
**Status:** Complete & Verified (exit 0)

## Summary of Changes

### New Guards (`packages/domain/src/guards/`)
- [offerGuards.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/guards/offerGuards.ts): `OFFER_EXPIRY_HOURS = 48`, `MAX_EXCHANGE_NOTE_LENGTH = 500`, `assertNotSelfOffer`, `assertNotSelfAccept`, `assertValidOfferAmount`, `computeOfferExpiresAt`, `isOfferExpired`, `assertOfferNotExpired`, `assertCounterTurnAllowed`, and `sanitizeExchangeNote` (strips control chars/HTML tags, normalizes whitespace, enforces max length).
- [agentDigest.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/guards/agentDigest.ts): deterministic `canonicalizeJson`, SHA-256 `computePayloadDigest` (`node:crypto`), and constant-time `assertPayloadDigestMatches` raising `DomainError.conflict` (`errors.agent_action_digest_mismatch`) on mismatch.
- [riskScoring.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/guards/riskScoring.ts): `AUTO_HOLD_RISK_THRESHOLD = 80`, `PHASH_DUPLICATE_HAMMING_THRESHOLD = 6`, `PRICE_ANOMALY_RATIO_THRESHOLD = 0.35`, `RELIST_SPAM_THRESHOLD = 3`, `MAX_PROMOTED_PER_PAGE = 2`, `computePhashHammingDistance`, `evaluateListingRiskScore`, `assertPromotedCountWithinCap`, and `capPromotedPerPage`.

### New State Machines (`packages/domain/src/machines/`)
- [offerMachine.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/machines/offerMachine.ts): `PENDING -> ACCEPTED | DECLINED | COUNTERED | WITHDRAWN | EXPIRED` blocking self-offer/self-accept, enforcing 48h expiry, turn-taking counter-offers, and declarative side effects (`RESERVE_LISTING`, `CANCEL_COMPETING_OFFERS`, `CREATE_COUNTER_OFFER`, expiry job enqueue/cancel).
- [agentActionMachine.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/machines/agentActionMachine.ts): `PENDING -> EXECUTING -> EXECUTED | FAILED | REJECTED | EXPIRED`, 24h expiry, editable-field guard recomputing `payloadDigest`, and SHA-256 verification before `EXECUTING` (mismatch transitions `PENDING -> FAILED` with `rejection: DomainError.conflict`).
- [boostMachine.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/machines/boostMachine.ts): `PENDING_PAYMENT -> ACTIVE | FAILED | EXPIRED | TERMINATED`, `BOOST_3D` (3d) / `BOOST_7D` (7d) / `TOP_7D` (7d) durations, idempotent duplicate webhook activation matching `paymentEventId`, and `<= 2` promoted/page cap check.
- [aiDraftMachine.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/machines/aiDraftMachine.ts): `QUEUED -> PROCESSING -> COMPLETED | FAILED | APPLIED`, enforcing retry cap (`AI_DRAFT_MAX_RETRIES = 3`) and complete bilingual (`en`/`ml`) suggestion validation.
- [questionMachine.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/machines/questionMachine.ts): `OPEN -> ANSWERED | HIDDEN`, enforcing listing-owner-only answers, owner/moderator hide authorization, and text bounds (`500`/`1000` chars).

### Exports & Tests
- Exported all new guards and machines from [index.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/index.ts).
- Added 28 test cases covering all guards, valid/invalid transitions, edge cases, and error codes in [phase2_machines.test.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/__tests__/phase2_machines.test.ts).

## Verification Results

Command: `pnpm --filter @sellox/domain build && pnpm --filter @sellox/domain typecheck && pnpm --filter @sellox/domain lint && pnpm --filter @sellox/domain test:cov` (exit `0`)

- **Build / Typecheck / Lint:** 0 errors, 0 warnings
- **Tests:** 6/6 files passed, 247/247 tests passed
- **Coverage (v8):** Overall `99.94%` stmts / `98.38%` branch / `100%` funcs / `99.94%` lines
  - `offerMachine.ts`: `100%` stmts / `100%` branch / `100%` funcs
  - `boostMachine.ts`: `100%` stmts / `100%` branch / `100%` funcs
  - `questionMachine.ts`: `100%` stmts / `100%` branch / `100%` funcs
  - `agentActionMachine.ts`: `99.73%` stmts / `98.14%` branch / `100%` funcs
  - `aiDraftMachine.ts`: `100%` stmts / `94.87%` branch / `100%` funcs

## Follow-ups
- None blocking for `P2-DOM-01`. Outer API/worker packages can now consume these pure machines and guards.
