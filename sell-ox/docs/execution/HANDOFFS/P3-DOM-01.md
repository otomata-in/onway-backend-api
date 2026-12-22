# Work Package Handoff: `P3-DOM-01`

**Status:** COMPLETE  
**Date:** 2026-12-22  
**Package:** `@sellox/domain` (`packages/domain/`)  
**Scope:** Visit, Review, Moderation Appeal & Per-Client MCP Policy Machines, Guards & Services

## Files Created

### 1. Guards (`packages/domain/src/guards/`)
- [reviewGuards.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/guards/reviewGuards.ts)
  - Post-deal verified review invariants (`assertPostDealReviewEligible`, `assertNotSelfReview`, `assertValidReviewRating`, `assertValidReviewTags`, `sanitizeReviewComment`, `isWithinReviewSubmitWindow`, `assertWithinReviewSubmitWindow`, `isWithinReviewEditWindow`, `assertReviewEditWindowOpen`): enforces `conversationDealStage === 'COMPLETED'` or `'SOLD'` (or `listingStatus === 'SOLD'`), participant check, non-self-review, `14`-day submission window from completion, `48`-hour single-edit window (`MAX_REVIEW_EDITS = 1`), and `1` review per `(conversationId, reviewerId)`.
  - Per-client MCP approval policy evaluator (`isLowRiskAgentActionKind`, `evaluateMcpClientApprovalRule`): `'NEVER_ALLOW'` rejects immediately with `DomainError.forbidden` (`errors.mcp_client_never_allow`) without creating an `AgentAction`; `'ALLOW_LOW_RISK'` executes low-risk actions (`RENEW_LISTING`, `ASK_QUESTION`) directly and requires HITL `AgentAction` for high-risk public/deal writes; `'ALWAYS_ASK'` requires HITL `AgentAction` for all writes; respects per-kind `kindOverrides`.

### 2. Pure Zero-I/O State Machines (`packages/domain/src/machines/`)
- [visitMachine.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/machines/visitMachine.ts)
  - `proposeVisit` & `transitionVisit`: `PROPOSED -> CONFIRMED | RESCHEDULED | CANCELLED | COMPLETED | NO_SHOW`, enforcing turn-taking (counterparty confirms; either participant reschedules/cancels; `SYSTEM_WORKER` allowed on cancel), future scheduled window (`assertFutureVisitWindow`), mutually exclusive `safeMeetSpotId` / `customLocation`, `-2h` `VISIT_REMINDER` scheduling, and privacy invariant (`exactLocationRevealed` becomes `true` **only** upon `CONFIRMED`, resetting `exactLocationRevealed = false` and `revealedPoint = null` whenever rescheduled to `RESCHEDULED` or `PROPOSED`, cancelled, or completed).
- [reviewMachine.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/machines/reviewMachine.ts)
  - `submitReview` & `transitionReview`: `PUBLISHED -> EDITED | HIDDEN` (and `EDITED -> HIDDEN`), enforcing `1..5` integer stars, `14d` submit window, `48h` single-edit window (`editCount <= 1`), `MODERATOR`/`ADMIN`-only `HIDE`, and declarative `RECOMPUTE_USER_RATING_AGGREGATE` + `REVIEW_RECEIVED` notification side effects.
- [appealMachine.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/machines/appealMachine.ts)
  - `createModerationAppeal` & `decideModerationAppeal` (`transitionAppeal`): `OPEN -> APPROVED_OVERTURNED | REJECTED_UPHELD` (plus 1:1 `toContractAppealStatus` / `fromContractAppealStatus` helpers), enforcing `7d` submission window (`APPEAL_WINDOW_DAYS = 7`), `SUSPENDED`-owner eligibility, **strict 4-eyes enforcement** (`assertFourEyesReviewer`: `reviewerId !== originalModeratorId` and `reviewerId !== appellantId` -> `DomainError.forbidden`), and **`ADMIN`-only Tier 4 permanent suspension overturn** (`MODERATOR` rejected with `403 FORBIDDEN` when `suspensionTier === 4`).

### 3. Transactional Unit-of-Work Services (`packages/domain/src/services/`)
- [visitService.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/services/visitService.ts) — `VisitService` wrapping `visitMachine` via injectable `VisitRepository` / `VisitTx` unit-of-work port (`proposeVisit`, `confirmVisit`, `rescheduleVisit`, `cancelVisit`, `completeVisit`), enforcing `OPEN` conversation, `ACTIVE`/`RESERVED` listing, single open visit per conversation, enabled `SafeMeetSpot`, CAS version checks, and conversation `dealStage` / `exactLocationRevealedToBuyer` synchronization.
- [appealService.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/services/appealService.ts) — `AppealService` wrapping `appealMachine` via injectable `AppealRepository` / `AppealTx` unit-of-work port (`submitAppeal`, `decideAppeal`), enforcing 1-appeal-per-action uniqueness, CAS optimistic locking, 4-eyes & `ADMIN` Tier-4 guards, and atomic `restoreListing` / `liftUserSuspension` / `clearFalsePositiveRiskSignals` execution on `APPROVE_OVERTURN`.

### 4. Tests & Barrel Exports
- [phase3_domain.test.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/__tests__/phase3_domain.test.ts) — 11 comprehensive Vitest test cases covering all Phase 3 guards, state machines, privacy invariants, 4-eyes / Tier-4 governance, MCP approval policies, and transactional services.
- Updated [services/index.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/services/index.ts) and [index.ts](file:///home/akhilva/onway-api/sell-ox/packages/domain/src/index.ts) to export all new guards, machines, and services.

## Verification & Coverage Results

Command:
```bash
pnpm --filter @sellox/domain build && pnpm --filter @sellox/domain typecheck && pnpm --filter @sellox/domain lint && pnpm --filter @sellox/domain test
```
Exit code: `0` (`8/8` test files passed, `274/274` tests passed; 0 build, typecheck, or lint errors).

v8 Coverage on `P3-DOM-01` modules (`>= 90%` branch target exceeded on every file):
- Overall (`6` new modules): **`99.46%` Stmts / `95.24%` Branch / `100%` Funcs / `99.46%` Lines**
  - `guards/reviewGuards.ts`: `100%` Stmts / `98.50%` Branch / `100%` Funcs
  - `machines/visitMachine.ts`: `99.05%` Stmts / `92.06%` Branch / `100%` Funcs
  - `machines/reviewMachine.ts`: `100%` Stmts / `100%` Branch / `100%` Funcs
  - `machines/appealMachine.ts`: `99.31%` Stmts / `91.01%` Branch / `100%` Funcs
  - `services/visitService.ts`: `99.71%` Stmts / `98.13%` Branch / `100%` Funcs
  - `services/appealService.ts`: `99.35%` Stmts / `97.43%` Branch / `100%` Funcs
