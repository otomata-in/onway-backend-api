# Work Package Handoff: `P2-DOM-02`

**Package:** `@sellox/domain`  
**Scope:** Phase 2 Transactional Services (`OfferService`, `AgentActionService`, `FairPriceService`, `BoostService`)  
**Status:** Complete & Verified (exit 0)

## Summary of Changes

### Services (`packages/domain/src/services/`)
- [offerService.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/services/offerService.ts): `OfferService` wrapping `offerMachine` inside `OfferRepository` / `OfferTx` transactions with `FOR UPDATE` locking, strict turn-taking counter-offers, decline/withdraw/expire transitions, atomic listing reservation & competing-offer cancellation, and `isUniqueAcceptedOfferConflict` mapping `uq_offers_one_accepted_per_listing` (`P2002` / `23505`) to `DomainError.conflict` (`errors.offer_already_accepted`).
- [agentActionService.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/services/agentActionService.ts): `AgentActionService` wrapping `agentActionMachine` with atomic CAS `PENDING -> EXECUTING -> EXECUTED`, SHA-256 `payloadDigest` verification (committing `FAILED` and throwing `DomainError.conflict` on mismatch), editable-field recomputation before execute, reject, expire, and failure persistence when the executor callback throws.
- [fairPriceService.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/services/fairPriceService.ts): `FairPriceService` delegating peer comp stats to injectable `FairPricePeerProvider` (`queryPricePeers`), computing IQR verdict (`GOOD` / `FAIR` / `HIGH` / `UNKNOWN` when `< 5` peers), IQR range, confidence score, median delta %, and price-per-unit formatting cues (`sqft`, `cent`, `acre`, `km`, custom unit).
- [boostService.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/services/boostService.ts): `BoostService` wrapping `boostMachine` with idempotent payment webhook activation deduplicated by `providerEventId`, `BOOST_3D` / `BOOST_7D` / `TOP_7D` duration metadata, Pro tier upgrade metadata, `<= 2` promoted/page cap (`capPromotedListingsPerPage`), and fail/expire/terminate transitions.

### Exports & Tests
- Confirmed all 4 services and their port/result types are re-exported from [services/index.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/services/index.ts) and [index.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/index.ts).
- Added 16 unit tests in [phase2_services.test.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/__tests__/phase2_services.test.ts) covering:
  - `OfferService` (submit, participant mismatch, counter turn-taking, accept + reserve + cancel competing, double-accept conflict mapping for `P2002`/`23505`, decline, withdraw, expire, CAS version check)
  - `AgentActionService` (CAS `PENDING -> EXECUTING -> EXECUTED`, SHA-256 digest mismatch -> persisted `FAILED` + `DomainError.conflict`, editable patch recompute + original digest verification, executor failure -> `FAILED`, edit/reject/expire)
  - `FairPriceService` (`GOOD` / `FAIR` / `HIGH` / `UNKNOWN` when `< 5` peers, IQR range, confidence score, INR & price-per-unit cues, default 90-day window)
  - `BoostService` (idempotent webhook activation via `providerEventId`, `BOOST_3D` / `BOOST_7D` / `TOP_7D` durations, `<= 2` promoted/page cap, Pro tier metadata, fail/expire/terminate)

## Verification Results

Command: `pnpm --filter @sellox/domain build && pnpm --filter @sellox/domain typecheck && pnpm --filter @sellox/domain lint && pnpm --filter @sellox/domain test` (exit `0`)

- **Build / Typecheck / Lint:** 0 errors, 0 warnings
- **Tests:** 7/7 files passed, 263/263 tests passed (16 new in `phase2_services.test.ts`)

## Follow-ups
- None blocking for `P2-DOM-02`. API routes and workers can now wire concrete Prisma/Postgres repositories to these service ports.
