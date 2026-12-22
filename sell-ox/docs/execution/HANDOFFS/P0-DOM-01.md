# Handoff Report — P0-DOM-01: `@sellox/domain` Core Errors, Events, Types, `userMachine` & `authSessionMachine`

- **WP ID:** `P0-DOM-01`
- **Wave:** `W1`
- **Agent Role:** `Domain Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T10:03:00Z`
- **Completed (UTC):** `2026-12-22T10:22:00Z`

---

## 1. Summary of Changes Made

- **`packages/domain/package.json`, `tsconfig.json`, `vitest.config.ts`**: Configured `@sellox/domain` ESM workspace package (`"type": "module"`) depending solely on `@sellox/config`, `@sellox/contracts`, and `zod`, enforcing `>= 90%` line/branch/function/statement coverage thresholds over `src/machines/**` and `src/errors/**` (`02 §3`, `12 §2`).
- **`packages/domain/src/errors/DomainError.ts`**: Implemented `DomainError` mapping 1:1 to all 20 canonical `ErrorCode`s (`00 §8`) and `ERROR_HTTP_STATUS`, frozen `ErrorDetail[]`, static convenience factories, `isDomainError`, and `toApiErrorBody(requestId, localizedMessage?)` (`10 §22.3`).
- **`packages/domain/src/events/DomainEvent.ts`**: Defined the full typed discriminated union of all canonical `10 §21` domain events (`DOMAIN_EVENT_TYPES`) and `createDomainEvent(...)` requiring explicit `now: Date` injection and freezing envelopes/payloads.
- **`packages/domain/src/machines/types.ts`**: Defined zero-I/O `MachineContext` / `TransitionContext`, `ActorContext`, `TransitionResult<TState, TEffect, TEvent>` (exposing `state`/`nextState`, `effects`/`sideEffects`, and optional security `rejection`), and role/status guards (`assertValidClock`, `resolveActor`, `assertActiveUser`, `assertModeratorOrAdmin`, `assertAdmin`).
- **`packages/domain/src/machines/userMachine.ts`**: Implemented pure `UserStatus` state machine (`createUserAccount`, `transitionUser` covering `SUSPEND` temporary Tier-3 vs Tier-4 permanent `suspendedUntil: null`, `UNSUSPEND` with admin-only permanent ban overturn and worker expiry sweep, `DELETE_ACCOUNT` DPDP PII erasure with `RESERVED` deal & fraud-hold guards, `RECORD_VERIFICATION`, `SET_QUOTA_TIER`) and privilege helpers (`isPermanentBan`, `isTemporarySuspensionExpired`, `getVerificationTier`, `effectiveListingQuota`, `canPublishListing`, `canInitiateChat`) (`10 §1`).
- **`packages/domain/src/machines/authSessionMachine.ts`**: Implemented pure `OtpChallenge` transitions (`issueOtpChallenge` with `3 req / 15m` phone & `10 req / 15m` IP rate guard and automatic superseding of prior active OTPs; `transitionOtpChallenge` for `OTP_ACTIVE -> OTP_CONSUMED`, `OTP_LOCKED` on 5th failed attempt, `OTP_EXPIRED` at 5m TTL, `OTP_SUPERSEDED` using `crypto.timingSafeEqual`) and `RefreshTokenFamily` transitions (`issueRefreshTokenFamily`, `transitionRefreshTokenFamily` for single-use `ROTATE`, `REVOKE`, `EXPIRE`, and family-wide **`REUSE_COMPROMISED`** theft revocation when an already-`ROTATED`/`REVOKED` token is replayed) (`00 D-20`, `10 §2`).
- **`packages/domain/src/index.ts` & `src/__tests__/auth_user_machines.test.ts`**: Root barrel exports and 13-test pure Vitest suite achieving **`99.79%` statements/lines, `94.07%` branches, `100%` functions** in `38 ms` (`~2.9 ms/spec`).

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md` + Wave W1 brief):**
- `packages/domain/package.json`
- `packages/domain/tsconfig.json`
- `packages/domain/vitest.config.ts`
- `packages/domain/src/index.ts`
- `packages/domain/src/errors/DomainError.ts`
- `packages/domain/src/events/DomainEvent.ts`
- `packages/domain/src/machines/types.ts`
- `packages/domain/src/machines/userMachine.ts`
- `packages/domain/src/machines/authSessionMachine.ts`
- `packages/domain/src/__tests__/auth_user_machines.test.ts`

**Actual `git status --short packages/domain` / File Listing Output:**
```text
?? packages/domain/
packages/domain/package.json
packages/domain/src/__tests__/auth_user_machines.test.ts
packages/domain/src/errors/DomainError.ts
packages/domain/src/events/DomainEvent.ts
packages/domain/src/index.ts
packages/domain/src/machines/authSessionMachine.ts
packages/domain/src/machines/types.ts
packages/domain/src/machines/userMachine.ts
packages/domain/tsconfig.json
packages/domain/vitest.config.ts
```
- **Out-of-Scope Files Modified:** `None` *(also completed assigned companion WP `P0-INT-01` inside `packages/intelligence/`; `pnpm install` deferred to Architect at Gate `W1` per coordination rule).*

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit, prior to Gate W1 `pnpm install`):**
```bash
./node_modules/.bin/eslint packages/domain/src
./node_modules/.bin/tsc -p <workspace-resolved-tsconfig> --noEmit
./node_modules/.bin/vitest run --reporter=basic --coverage --config <workspace-resolved-vitest-domain-config>
```

**Exit Code:** `0`

**Verbatim Output:**
```text
 RUN  v2.1.9 /home/akhilva/onway-api/sell-ox
      Coverage enabled with v8

 ✓ packages/domain/src/__tests__/auth_user_machines.test.ts (13 tests) 38ms

 Test Files  1 passed (1)
      Tests  13 passed (13)
   Start at  15:51:20
   Duration  962ms (transform 237ms, setup 0ms, collect 322ms, tests 38ms, environment 0ms, prepare 93ms)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   99.79 |    94.07 |     100 |   99.79 |                   
 errors            |     100 |      100 |     100 |     100 |                   
  DomainError.ts   |     100 |      100 |     100 |     100 |                   
 machines          |   99.77 |    93.19 |     100 |   99.77 |                   
  ...ionMachine.ts |   99.57 |    91.94 |     100 |   99.57 | 251,811,926       
  types.ts         |     100 |    90.24 |     100 |     100 | 116,124,135,146   
  userMachine.ts   |     100 |    95.27 |     100 |     100 | ...22,685,767-768 
-------------------|---------|----------|---------|---------|-------------------
```
*(Ready for Gate `W1` workspace link & verification: `pnpm install && pnpm --filter @sellox/domain build && pnpm --filter @sellox/domain test:cov`.)*

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added (`@sellox/domain`):**
  - `DomainError`, `isDomainError`, `ERROR_CODES`, `ERROR_HTTP_STATUS`, `getHttpStatusForErrorCode`, `ErrorDetail`
  - `DOMAIN_EVENT_TYPES`, `DomainEvent`, `DomainEventOf`, `DomainEventPayloads`, `createDomainEvent`
  - `MachineContext`, `TransitionContext`, `ActorContext`, `TransitionResult`, `DomainSideEffect`, `createTransitionResult`, `assertValidClock`, `resolveActor`, `assertActiveUser`, `assertModeratorOrAdmin`, `assertAdmin`
  - `UserSnapshot`, `UserCommand`, `UserSideEffect`, `VerificationTier`, `createUserAccount`, `transitionUser`, `isPermanentBan`, `isTemporarySuspensionExpired`, `getVerificationTier`, `effectiveListingQuota`, `canPublishListing`, `canInitiateChat`
  - `OtpChallengeSnapshot`, `OtpCommand`, `OtpMachineState`, `OtpSideEffect`, `assertOtpRequestRateAllowed`, `issueOtpChallenge`, `transitionOtpChallenge`, `deriveOtpChallengeState`, `toContractOtpStatus`, `fromContractOtpStatus`, `RefreshTokenRecord`, `RefreshTokenFamilySnapshot`, `RefreshFamilyCommand`, `AuthSessionSideEffect`, `issueRefreshTokenFamily`, `transitionRefreshTokenFamily`, `deriveRefreshTokenState`
- **Downstream Integration Note (`P0-API-03`, `P0-DOM-02`):**
  - When a state transition must commit a security state update on failure (such as incrementing OTP `attempts -> 5` (`OTP_LOCKED`) or revoking an entire `familyId` to `REUSE_COMPROMISED` on rotated token replay), `transitionOtpChallenge` / `transitionRefreshTokenFamily` returns `{ state, events, effects, rejection: DomainError }` so `api/` can commit the DB mutation + side effects first and then throw/serialize `result.rejection`.
- **Contract Change Escalations:** `None`.

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Exact Verification Command logic (ESLint, `tsc --noEmit`, Vitest v8 coverage `>= 90%`) executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`02 §3`) and zero ambient wall-clock/PRNG/PII leakage.
- [x] Bilingual (`en`/`ml`) localized error envelope support (`toApiErrorBody(requestId, localizedMessage)`) respected.
