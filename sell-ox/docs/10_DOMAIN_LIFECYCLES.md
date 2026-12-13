# 10 — Domain Lifecycles, State Machines & `@sellox/domain` Engine

> **Status:** Authoritative Domain Specification v1.0
> **Date:** December 13, 2026
> **Canonical Contract:** [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) — **wins on any conflict.** All enum names/values (`00 §5`), models (`00 §6`), error codes (`00 §8`), Socket.IO events (`00 §9`), BullMQ queues (`00 §10`), and quotas/limits (`00 §14`) follow `00` verbatim.
> **Companion Specs:** [01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md) · [02_SYSTEM_ARCHITECTURE.md](./02_SYSTEM_ARCHITECTURE.md) · [03_DATABASE_DESIGN.md](./03_DATABASE_DESIGN.md) · [04_BACKEND_API_SPEC.md](./04_BACKEND_API_SPEC.md)
> **Amendments:** Any enum value, model field, or status proposed beyond `00_FOUNDATION_DECISIONS.md` v1.0 is marked **`[Proposed — §23]`** and cataloged in [§23 Proposed Contract Changes](#23-proposed-contract-changes).

---

## Table of Contents

- [0. Conventions & Universal Invariants](#0-conventions--universal-invariants)
- [1. UserAccountStatus Lifecycle (`User.status` & Verification Progression)](#1-useraccountstatus-lifecycle-userstatus--verification-progression)
- [2. AuthSession / RefreshTokenFamily & OtpChallenge Lifecycles](#2-authsession--refreshtokenfamily--otpchallenge-lifecycles)
- [3. ListingLifecycle (`ListingStatus`)](#3-listinglifecycle-listingstatus)
- [4. MediaProcessingLifecycle (`MediaStatus`)](#4-mediaprocessinglifecycle-mediastatus)
- [5. ListingQuestionLifecycle (Public Q&A)](#5-listingquestionlifecycle-public-qa)
- [6. AiDraftJobLifecycle (`AiJobStatus` & Draft Resolution)](#6-aidraftjoblifecycle-aijobstatus--draft-resolution)
- [7. OfferLifecycle (`OfferStatus`)](#7-offerlifecycle-offerstatus)
- [8. VisitLifecycle (`VisitStatus`)](#8-visitlifecycle-visitstatus)
- [9. ConversationLifecycle (`ConversationStatus` & `DealStage`)](#9-conversationlifecycle-conversationstatus--dealstage)
- [10. WatchlistAndSavedSearchLifecycle (`Watch` & `SavedSearch`)](#10-watchlistandsavedsearchlifecycle-watch--savedsearch)
- [11. AlertDeliveryAndNotificationLifecycle (`Notification` & Quiet Hours)](#11-alertdeliveryandnotificationlifecycle-notification--quiet-hours)
- [12. VerificationLifecycle (`VerificationType` & `VerificationStatus`)](#12-verificationlifecycle-verificationtype--verificationstatus)
- [13. ReviewLifecycle (`Review`)](#13-reviewlifecycle-review)
- [14. BoostAndPaymentLifecycle (`Boost`, `BoostStatus` & Payment Webhook)](#14-boostandpaymentlifecycle-boost-booststatus--payment-webhook)
- [15. RiskSignalAndReportLifecycle (`ReportStatus` & `RiskSignal`)](#15-risksignalandreportlifecycle-reportstatus--risksignal)
- [16. ModerationActionAndAppealLifecycle (`ModerationAction` & Appeals)](#16-moderationactionandappeallifecycle-moderationaction--appeals)
- [17. McpTokenAndOAuthClientLifecycle (`ApiToken`, `McpClient` & OAuth 2.1)](#17-mcptokenandoauthclientlifecycle-apitoken-mcpclient--oauth-21)
- [18. AgentActionLifecycle (`AgentActionStatus` & HITL Guard)](#18-agentactionlifecycle-agentactionstatus--hitl-guard)
- [19. ListingLocationPrivacyLifecycle (`LocationPrecision` & Exact Reveal)](#19-listinglocationprivacylifecycle-locationprecision--exact-reveal)
- [20. Concurrency, Optimistic Locking & Distributed Saga Rules](#20-concurrency-optimistic-locking--distributed-saga-rules)
- [21. Canonical Domain Event Catalog](#21-canonical-domain-event-catalog)
- [22. `@sellox/domain` Package TypeScript Blueprint](#22-selloxdomain-package-typescript-blueprint)
- [23. Proposed Contract Changes](#23-proposed-contract-changes)

---

## 0. Conventions & Universal Invariants

1. **Zero Silent Drift:** Every transition table uses canonical `00 §5` enum identifiers. Where lifecycle concepts use alternative names (e.g., `REJECTED` vs canonical `OfferStatus.DECLINED`, `REQUESTED` vs canonical `VisitStatus.PROPOSED`, `RESOLVED_ACTIONED` vs canonical `ReportStatus.ACTIONED`, `PAUSED` vs canonical `ListingStatus.DRAFT`/`REMOVED`), the canonical identifier is authoritative and the extension/alias is documented explicitly.
2. **Actor Taxonomy:**
   - `USER` (authenticated `UserStatus.ACTIVE`), `OWNER` (`listing.sellerId === actor.userId`), `BUYER` (`conversation.buyerId === actor.userId`), `SELLER` (`conversation.sellerId === actor.userId`), `OFFER_SENDER` / `OFFER_RECIPIENT`, `VISIT_PROPOSER` / `VISIT_COUNTERPARTY`, `MODERATOR` (`role in ['MODERATOR','ADMIN']`), `ADMIN` (`role === 'ADMIN'`), `SYSTEM_WORKER` (BullMQ worker / cron), `PAYMENT_GATEWAY` (HMAC-verified webhook), `MCP_CLIENT` (scoped `ApiToken` via `/internal/mcp/*`).
3. **Time & Money (`00 D-21`, `D-23`):** All persisted timestamps are UTC `timestamptz`; quiet hours and daily digest schedules evaluate in `Asia/Kolkata` (IST, UTC+05:30). All prices are integer INR (`0` mandatory when `ListingType.GIVEAWAY`).
4. **Pure vs Side-Effect Separation:** `@sellox/domain` computes state transitions, guard validations, and `DomainEvent[]` **purely** with zero DB/Redis/HTTP I/O. Persistence (`packages/db` inside ACID transactions) and post-commit fan-out (Socket.IO `/rt`, BullMQ queues, `AnalyticsEvent`) are orchestrated by `api/`, `workers/`, and `mcp/`.
5. **Global Actor Guard:** Unless noted otherwise (e.g., `LOGIN`, `UNSUSPEND`, `APPEAL`), any mutating transition initiated by a user requires `actor.status === 'ACTIVE'` (`403 FORBIDDEN` if `SUSPENDED` or `DELETED`).

---

## 1. `UserAccountStatus` Lifecycle (`User.status` & Verification Progression)

### 1.1 Canonical Alignment
- **Canonical Enum (`00 §5`):** `UserStatus = ACTIVE | SUSPENDED | DELETED`.
- **Permanent Ban Representation:** `00 §5` models permanent bans via `UserStatus.SUSPENDED` with `suspendedUntil = null` (`01 §12.3` Tier 4), reserving `UserStatus.BANNED` as `[Proposed — §23]` if distinct UI/audit separation is desired.
- **Orthogonal Verification & Trust Progression:** Stored on `User` (`phoneVerified`, `emailVerified`, `govtIdVerified`, `isDealer`, `trustScore` `0..100`, `quotaTier` `FREE | PRO`) and backed by `Verification` records (§12).

### 1.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : "OTP verify or Google sign-in creates User"

    ACTIVE --> SUSPENDED : "Temp suspend (Tier 3) or Permanent ban (Tier 4)"
    SUSPENDED --> ACTIVE : "Moderator UNSUSPEND_USER or expiry cron"
    ACTIVE --> DELETED : "DELETE /v1/me (DPDP erasure)"
    SUSPENDED --> DELETED : "Admin-approved erasure after hold clear"
    DELETED --> [*]

    state ACTIVE {
        [*] --> UNVERIFIED_PHONE : "Google sign-in without phone"
        UNVERIFIED_PHONE --> PHONE_VERIFIED : "Phone OTP verified"
        [*] --> PHONE_VERIFIED : "Phone OTP sign-in"
        PHONE_VERIFIED --> EMAIL_VERIFIED : "Email OTP or Google verified"
        EMAIL_VERIFIED --> ID_VERIFIED : "Govt ID KYC verified"
        PHONE_VERIFIED --> ID_VERIFIED : "Govt ID KYC verified"
        ID_VERIFIED --> DEALER_VERIFIED : "Dealer GST / pro verified [Proposed]"
    }
```

### 1.3 Transition Table (`User.status`)

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `UserSignedUp` (`POST /v1/auth/otp/verify` or `/google`) | Valid OTP / Google `idToken`; no active device/phone ban blocklist hit | `ACTIVE` | Insert `User(ACTIVE, trustScore=50)`, `AuthIdentity`, `Verification(PHONE or EMAIL, VERIFIED)`; increment `version` | Domain: `UserAccountCreated`; Analytics: `auth_login_succeeded` (`is_new_user=true`) | `OTP_INVALID`, `OTP_EXPIRED`, `UNAUTHORIZED`, `FORBIDDEN` |
| `ACTIVE` | `SuspendUser` (`POST /v1/admin/users/:id/suspend`) | `MODERATOR` or `ADMIN` (`ADMIN` required if target is `MODERATOR`/`ADMIN`); `durationDays` set (`7..30` Tier 3) or `null` (Tier 4 permanent) | `SUSPENDED` | Set `status=SUSPENDED`, `suspendedUntil`, `suspendedReason`, `version+1`; revoke all `RefreshToken`, `ApiToken`, `OAuthRefreshToken`; move `ACTIVE`/`RESERVED` listings to `REMOVED`; insert `ModerationAction(SUSPEND_USER)` | Domain: `UserSuspended`; Socket `/rt`: disconnect `user:{id}` + `listing:status_changed(REMOVED)` on active chats; Queue: `notifications.push(SAFETY_ALERT/SYSTEM)`; Analytics: `moderation_action_taken` | `FORBIDDEN`, `NOT_FOUND`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `SUSPENDED` | `UnsuspendUser` (`POST /v1/admin/users/:id/suspend` w/ `UNSUSPEND_USER`, or appeal overturn, or temp suspension expiry) | `MODERATOR`/`ADMIN` (only `ADMIN` if permanent Tier 4 ban `suspendedUntil == null`), OR `SYSTEM_WORKER` when `suspendedUntil <= now()` | `ACTIVE` | Set `status=ACTIVE`, clear `suspendedUntil`/`suspendedReason`, `version+1`; insert `ModerationAction(UNSUSPEND_USER)`; previously `REMOVED` listings stay `REMOVED` until explicitly restored | Domain: `UserUnsuspended`; Queue: `notifications.push(SYSTEM)`; Analytics: `moderation_action_taken` | `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `ACTIVE` / `SUSPENDED` | `DeleteOwnAccount` (`DELETE /v1/me`) | `OWNER` (`confirmText === 'DELETE'`); NO active `RESERVED` deal (`Listing.status = RESERVED` as seller or accepted offer buyer); NO unresolved fraud/Tier-4 hold (`SUSPENDED` with `suspendedUntil == null`) | `DELETED` | Single ACID Tx (`03 §8.4`): scrub `phoneE164=null`, `email=null`, `displayName='Deleted User'`, `avatarUrl=null`, `status=DELETED`, `deletedAt=now()`; delete `AuthIdentity`, `OtpChallenge`, `RefreshToken`, `Device`, `Verification`, `Watch`, `SavedSearch`, `Notification`, `Block`; revoke `ApiToken`, `OAuthRefreshToken`, `OAuthConsent`; reject `PENDING` `AgentAction`; soft-remove non-sold listings (`REMOVED`, `location=publicLocation`, `boundary=null`); set `OPEN` conversations `BLOCKED` | Domain: `UserAccountDeleted`; Socket `/rt`: disconnect `user:{id}` + `conversation:updated`; Queue: `media.purge` (non-sold non-evidence R2 objects) | `VALIDATION_ERROR`, `FORBIDDEN`, `CONFLICT` |

### 1.4 Verification Progression Rules & Privilege Gates

| Level (`User` flags) | Requirement | Unlocks |
|---|---|---|
| `UNVERIFIED_PHONE` | Google sign-in only (`phoneVerified = false`) | Browse, search, watchlist, saved searches, read-only MCP |
| `PHONE_VERIFIED` | `Verification(PHONE, VERIFIED)` (`phoneVerified = true`) | Publish listings (`3/24h` if `<24h` old, `20` active free), start chats (`20/day` if `<7d` old), offers, visits, PAT creation |
| `EMAIL_VERIFIED` | `Verification(EMAIL, VERIFIED)` (`emailVerified = true`) | Recovery & email badge (`+5 trustScore`) |
| `ID_VERIFIED` | `Verification(GOVT_ID, VERIFIED)` (`govtIdVerified = true`) | Verified ID badge (`+20 trustScore`), higher trust weighting in search/best-value, report weight `1.5x` |
| `DEALER_VERIFIED` `[Proposed]` | `isDealer = true` + `Verification(DEALER_GST, VERIFIED)` `[Proposed]` | Dealer storefront badge + `PRO` (`200` active listings) / bulk draft eligibility |

### 1.5 Edge Cases & Invariants
- **Re-registration after DPDP deletion:** Because `phoneE164` and `email` are scrubbed to `NULL` on `DELETED`, the same phone number can later sign up as a brand-new `User` unless banned via a separate hashed fraud blocklist (`sha256(pepper + phoneE164)` retained for Tier 4 bans only).
- **Optimistic locking:** Every `User` status mutation executes `updateMany({ where: { id, version } })` so concurrent `SUSPEND_USER` and `DELETE /v1/me` serialize cleanly (`0` rows -> `409 CONFLICT`).

---

## 2. `AuthSession` / `RefreshTokenFamily` & `OtpChallenge` Lifecycles

### 2.1 Canonical Alignment
- **Canonical Enum (`00 §5`):** `AuthProvider = PHONE | GOOGLE`.
- **Models (`00 §6`):** `RefreshToken` (`refresh_tokens`), `OtpChallenge` (`otp_challenges`), `AuthIdentity` (`auth_identities`), `Device` (`devices`).
- **Token Policy (`00 D-20`, `§14`):** Access JWT = `15 min` (stateless HS256/RS256 with `sid = familyId`); Refresh token = `30 days` opaque `sx_rt_<32-byte-csprng>`, stored as `SHA-256(token + JWT_REFRESH_PEPPER)`; OTP = `6` digits, `5 min` TTL, `5` max attempts, `3` requests / `15 min` per E.164 phone.
- **State Representation:** Derived in DB via `(revokedAt, replacedById, revokeReason, expiresAt)` on `RefreshToken` and `(consumedAt, attempts, maxAttempts, expiresAt)` on `OtpChallenge` (see `[Proposed — §23]` for explicit domain enum `RefreshTokenState`).

### 2.2 State Diagrams

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : "Login creates new familyId token"

    ACTIVE --> ROTATED : "POST /v1/auth/refresh (single-use rotation)"
    ACTIVE --> REVOKED : "Logout, user suspended, or account deleted"
    ACTIVE --> EXPIRED : "expiresAt <= now (30d TTL)"
    ROTATED --> REUSE_COMPROMISED : "Replay of already-rotated token detected"
    REVOKED --> REUSE_COMPROMISED : "Replay of revoked token in family"

    ROTATED --> [*]
    REVOKED --> [*]
    REUSE_COMPROMISED --> [*]
    EXPIRED --> [*]
```

```mermaid
stateDiagram-v2
    [*] --> OTP_ACTIVE : "POST /v1/auth/otp/request (TTL 5m, attempts=0)"

    OTP_ACTIVE --> OTP_ACTIVE : "Wrong OTP (attempts < 5)"
    OTP_ACTIVE --> OTP_CONSUMED : "Correct 6-digit OTP (consumedAt=now)"
    OTP_ACTIVE --> OTP_LOCKED : "attempts reaches 5 (maxAttempts)"
    OTP_ACTIVE --> OTP_EXPIRED : "now >= expiresAt (5m)"
    OTP_ACTIVE --> OTP_SUPERSEDED : "Newer OTP requested for same phone + purpose"

    OTP_CONSUMED --> [*]
    OTP_LOCKED --> [*]
    OTP_EXPIRED --> [*]
    OTP_SUPERSEDED --> [*]
```

### 2.3 Transition Tables

#### 2.3.1 `RefreshToken` / `RefreshTokenFamily`

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `IssueTokenFamily` (OTP verify / Google login) | `user.status === 'ACTIVE'` | `ACTIVE` | Insert `RefreshToken` (`familyId = newUuid`, `expiresAt = now()+30d`, `revokedAt = null`, `replacedById = null`); bind `deviceId` if provided | Domain: `SessionStarted`; Analytics: `auth_login_succeeded` | `FORBIDDEN` |
| `ACTIVE` | `RotateRefreshToken` (`POST /v1/auth/refresh`) | Row locked `FOR UPDATE`; `revokedAt === null`; `expiresAt > now()`; `user.status === 'ACTIVE'` | `ROTATED` (old row) + `ACTIVE` (new row) | In single Tx: insert `newRow` in same `familyId` (`expiresAt = now()+30d`); update `oldRow` (`revokedAt = now()`, `replacedById = newRow.id`, `revokeReason = 'ROTATED'`); issue new 15m JWT | Domain: `RefreshTokenRotated` | `TOKEN_EXPIRED`, `UNAUTHORIZED`, `FORBIDDEN` |
| `ROTATED` or `REVOKED` (with `revokeReason='ROTATED'`) | `RefreshReplayDetected` (`POST /v1/auth/refresh`) | Presented `tokenHash` matches row where `revokedAt !== null` AND `revokeReason === 'ROTATED'` | `REUSE_COMPROMISED` (entire `familyId`) | Lock family; `UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, now()), revoke_reason = 'REUSE_DETECTED' WHERE family_id = $fam`; invalidate session cache in Redis | Domain: `TokenReuseDetected`; Socket `/rt`: force-disconnect sockets with `sid === familyId`; Queue: `notifications.push(SAFETY_ALERT)` | `UNAUTHORIZED` (`401`) |
| `ACTIVE` | `LogoutSession` (`POST /v1/auth/logout`) | Authenticated caller owns token (`userId === actor.id`) | `REVOKED` | If `allDevices`: revoke all `userId` rows (`revokeReason = 'LOGOUT_ALL'`) + revoke `devices`; else revoke matching `familyId` (`revokeReason = 'LOGOUT'`) | Domain: `SessionRevoked`; Socket `/rt`: disconnect matching sockets; Analytics: `auth_logged_out` | `UNAUTHORIZED` |
| `ACTIVE` | `AdminSuspendOrDelete` | `UserSuspended` or `UserAccountDeleted` | `REVOKED` | Revoke all active `RefreshToken` rows (`revokeReason = 'ACCOUNT_SUSPENDED' \| 'ACCOUNT_DELETED'`) | Domain: `AllSessionsRevoked` | `—` |
| `ACTIVE` | `ExpireSession` | `expiresAt <= now()` | `EXPIRED` (purged by daily GC `>7d` past expiry) | No live mutation on request (`401 TOKEN_EXPIRED`); daily cleanup deletes expired rows `>7d` | `—` | `TOKEN_EXPIRED` |

#### 2.3.2 `OtpChallenge`

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `RequestOtp` (`POST /v1/auth/otp/request`) | Redis `RATE_AUTH_OTP` (`<= 3 / 15m` per E.164 phone, `<= 10 / 15m` per IP) | `OTP_ACTIVE` | Mark prior unconsumed challenges for `(phoneE164, purpose)` superseded (`expiresAt = now()`); insert `OtpChallenge` (`codeHash = HMAC-SHA256`, `expiresAt = now()+5m`); call `OTP_PROVIDER` | Domain: `OtpRequested`; Analytics: `auth_otp_requested` | `VALIDATION_ERROR`, `OTP_TOO_MANY_ATTEMPTS`, `UPSTREAM_UNAVAILABLE` |
| `OTP_ACTIVE` | `VerifyOtpSuccess` (`POST /v1/auth/otp/verify`) | Atomic `UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = $id AND consumed_at IS NULL AND expires_at > NOW() AND attempts < max_attempts RETURNING *`; constant-time HMAC match succeeds | `OTP_CONSUMED` | Set `consumedAt = now()`; resolve/create `User` + `AuthIdentity` + `Verification(PHONE, VERIFIED)`; issue `RefreshToken` family | Domain: `OtpVerified`, `SessionStarted`; Analytics: `auth_login_succeeded` | `OTP_EXPIRED`, `OTP_TOO_MANY_ATTEMPTS` |
| `OTP_ACTIVE` | `VerifyOtpMismatch` | Atomic increment succeeds (`attempts < 5`), HMAC mismatch | `OTP_ACTIVE` (if `attempts < 5`) or `OTP_LOCKED` (if `attempts === 5`) | Persist incremented `attempts` | Analytics: `auth_login_failed` | `OTP_INVALID` (attempts 1..4) or `OTP_TOO_MANY_ATTEMPTS` (5th) |
| `OTP_ACTIVE` | `OtpTimeout` | `now() >= expiresAt` | `OTP_EXPIRED` | Purged `> 7d` later by daily cleanup job | Analytics: `auth_login_failed` (`OTP_EXPIRED`) | `OTP_EXPIRED` |

### 2.4 Edge Cases & Invariants
- **Single-Flight Client Refresh vs Reuse Detection:** Mobile clients may fire concurrent API calls when the 15-min JWT expires. The Flutter `dio` interceptor MUST serialize refreshes via single-flight lock; server-side `FOR UPDATE` row lock ensures two simultaneous `/auth/refresh` calls with the same token result in one winner and one `401` replay revocation (optional 3-second grace idempotency on `replacedById` is deliberately **omitted** per `00 D-20` unless explicitly enabled, keeping strict theft detection).
- **OTP Atomicity:** Incrementing `attempts` in SQL *before* comparing the HMAC prevents parallel brute-force race conditions from getting `> 5` guesses.

---

## 3. `ListingLifecycle` (`ListingStatus`)

### 3.1 Canonical Alignment
- **Canonical Enums (`00 §5`):**
  - `ListingStatus = DRAFT | PENDING_REVIEW | ACTIVE | RESERVED | SOLD | EXPIRED | REMOVED | REJECTED`.
  - `ListingType = SALE | RENT | GIVEAWAY` (`RENT` scoped to `real_estate` in MVP; `GIVEAWAY` forces `priceInr = 0`).
  - `ItemCondition = NEW | LIKE_NEW | GOOD | FAIR | FOR_PARTS` (`null` mandatory for `real_estate.*`).
  - `PriceVerdict = GOOD | FAIR | HIGH | UNKNOWN` (computed asynchronously by `listing.price_eval` once `ACTIVE`, defaulting to `UNKNOWN` when `< 5` comparables exist).
- **Proposed Extension (`04 §8`, `§23`):** `PAUSED` (`[Proposed — §23]` for reversible seller pause without reverting to `DRAFT`; Phase 1 fallback uses `DRAFT` or proposed `PAUSED`) and `ARCHIVED` (`[Proposed — §23]` or mapped to `REMOVED`).
- **Validity (`00 §14`):** `30 days` default; `60 days` for `real_estate.*`. Renewable within `7 days` before expiry or anytime after `EXPIRED` (unless `deletedAt !== null`).

### 3.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> DRAFT : "POST /v1/listings (AI or manual)"

    DRAFT --> ACTIVE : "Publish passes schema, geo, quota, risk"
    DRAFT --> PENDING_REVIEW : "Publish flagged by risk or pets policy"
    DRAFT --> REMOVED : "Owner deletes draft"

    PENDING_REVIEW --> ACTIVE : "Moderator APPROVE"
    PENDING_REVIEW --> REJECTED : "Moderator REJECT"
    PENDING_REVIEW --> REMOVED : "Owner delete or Moderator REMOVE"

    ACTIVE --> PAUSED : "Owner pauses listing [Proposed]"
    PAUSED --> ACTIVE : "Owner unpauses (within validity/quota)"
    ACTIVE --> PENDING_REVIEW : "Async risk_scan >= 80 or >= 3 reports"
    ACTIVE --> RESERVED : "Offer ACCEPTED or Owner reserves"
    ACTIVE --> SOLD : "Owner marks SOLD"
    ACTIVE --> EXPIRED : "Hourly cron expiresAt <= now"
    ACTIVE --> REMOVED : "Owner delete or Moderator REMOVE"

    RESERVED --> ACTIVE : "Seller releases hold or buyer backs out"
    RESERVED --> SOLD : "Owner marks SOLD"
    RESERVED --> EXPIRED : "Hold + listing expiresAt <= now"
    RESERVED --> REMOVED : "Moderator REMOVE"

    EXPIRED --> ACTIVE : "Owner renews (passes quota)"
    EXPIRED --> REMOVED : "Owner deletes expired listing"

    REJECTED --> DRAFT : "Owner edits rejected listing"
    REJECTED --> REMOVED : "Owner or Moderator deletes"

    REMOVED --> ACTIVE : "Moderator RESTORE (if unexpired)"
    REMOVED --> DRAFT : "Moderator RESTORE (if expired/incomplete)"

    SOLD --> [*]
```

### 3.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `CreateDraft` (`POST /v1/listings`) | `OWNER` (`ACTIVE`, `phoneVerified` checked on publish); `draftCount < 100`; `ListingType.GIVEAWAY -> priceInr === 0`; `real_estate.* -> condition === null` | `DRAFT` | Generate unique `publicCode` (`SX-XXXXXX`); compute fuzzed `publicLocation` (`250-600m`); normalize `area_sqft_normalized`; insert `Listing(DRAFT, version=1)` | Domain: `ListingDraftCreated`; Analytics: `sell_started` | `VALIDATION_ERROR`, `QUOTA_EXCEEDED`, `FORBIDDEN` |
| `DRAFT` | `EditDraft` (`PATCH /v1/listings/:id`) | `OWNER`; `version` matches; valid partial schema | `DRAFT` | Update fields, recompute `publicLocation` if `location`/`precision` changed (`version+1`) | Domain: `ListingUpdated` | `VALIDATION_ERROR`, `CONFLICT`, `FORBIDDEN` |
| `DRAFT` | `PublishListing` (`POST /v1/listings/:id/publish`) | `OWNER`; `phoneVerified === true`; `Category.schemaJson` required fields complete; `>= 1` `READY` image; `ST_Contains(serviceRegion, location)` (TVM in P1); active listings `< 20` (Free) / `200` (Pro); if `userAge < 24h`, publishes in 24h `< 3` | `ACTIVE` or `PENDING_REVIEW` (if `pets` or pre-publish prohibited/risk `>= 80`) | Set `publishedAt = now()`, `expiresAt = now() + validityDays`, `version+1`; bust cache | Domain: `ListingPublished` or `ListingHeldForReview`; Socket: `listing:status_changed`; Queues: `listing.embed`, `listing.risk_scan`, `listing.price_eval`, `alerts.match` (if `ACTIVE`); Analytics: `listing_published` | `VALIDATION_ERROR`, `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `QUOTA_EXCEEDED`, `CONFLICT` |
| `ACTIVE` | `EditActiveListing` (`PATCH /v1/listings/:id`) | `OWNER`; `version` matches; `categoryKey` immutable once published; if media removed, `>= 1 READY` image remains | `ACTIVE` (or `PENDING_REVIEW` if pre-check hits prohibited terms) | Update fields + `version+1`; if `priceInr` changed -> insert `ListingPriceHistory`; if `location`/`precision` changed -> recompute `publicLocation` + check fuzz epoch (§19); bust `listing:pub:{id}` cache | Domain: `ListingUpdated` + (`ListingPriceDropped` if drop `>= 5%`); Queues: `listing.embed`, `listing.risk_scan`, `listing.price_eval`, and `alerts.match` (`PRICE_DROP` if drop `>= 5%`) | `VALIDATION_ERROR`, `CONFLICT`, `LISTING_NOT_EDITABLE` |
| `ACTIVE` | `AutoModerationHold` (`listing.risk_scan` or `POST /v1/reports`) | `SYSTEM_WORKER`: aggregate `riskScore >= 80` OR `>= 3` unique verified `SCAM`/`PROHIBITED_ITEM` reports in 24h | `PENDING_REVIEW` | Set `status = PENDING_REVIEW`, update `riskScore`/`riskLevel`, `version+1`; insert `RiskSignal` | Domain: `ListingQuarantined`; Socket: `listing:status_changed`; Queue: `notifications.push(SYSTEM)` to seller; Analytics: `risk_signal_triggered` | `CONFLICT` |
| `PENDING_REVIEW` | `ModerateApprove` (`POST /v1/admin/listings/:id/moderate`) | `MODERATOR`/`ADMIN` | `ACTIVE` | Set `status = ACTIVE`, resolve open reports (`ACTIONED`/`DISMISSED`), `version+1`; insert `ModerationAction(APPROVE)`; ensure `expiresAt` set | Domain: `ListingApproved`; Socket: `listing:status_changed`; Queues: `alerts.match`, `listing.embed`, `notifications.push(LISTING_APPROVED)`; Analytics: `moderation_action_taken` | `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `PENDING_REVIEW` | `ModerateReject` | `MODERATOR`/`ADMIN`; `reasonCode` required | `REJECTED` | Set `status = REJECTED`, `version+1`; insert `ModerationAction(REJECT)`; resolve reports (`ACTIONED`) | Domain: `ListingRejected`; Socket: `listing:status_changed`; Queue: `notifications.push(LISTING_REJECTED)` (immediate) | `FORBIDDEN`, `INVALID_STATE_TRANSITION` |
| `REJECTED` | `EditRejectedListing` (`PATCH /v1/listings/:id`) | `OWNER`; `version` matches | `DRAFT` | Apply edits, reset `status = DRAFT`, `version+1` | Domain: `ListingReopenedAsDraft` | `VALIDATION_ERROR`, `CONFLICT` |
| `ACTIVE` | `PauseListing` (`POST /v1/listings/:id/pause`) `[Proposed]` | `OWNER`; `version` matches; no `ACCEPTED` offer | `PAUSED` `[Proposed]` (P1 fallback: `DRAFT`) | Set `status = PAUSED`, `version+1`; hide from search/map; keep `expiresAt` unchanged | Domain: `ListingPaused`; Socket: `listing:status_changed`; Analytics: `listing_status_updated` | `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `PAUSED` | `ResumeListing` | `OWNER`; `expiresAt > now()`; active quota not exceeded; `>= 1 READY` photo | `ACTIVE` | Set `status = ACTIVE`, `version+1`; bust cache | Domain: `ListingResumed`; Socket: `listing:status_changed`; Queue: `listing.risk_scan` | `QUOTA_EXCEEDED`, `INVALID_STATE_TRANSITION` |
| `ACTIVE` | `ReserveListing` (`POST /v1/listings/:id/reserve` OR `AcceptOffer`) | `OWNER` (manual reserve `1..72h`) OR atomic side effect of `OfferStatus.ACCEPTED` | `RESERVED` | Set `status = RESERVED`, `version+1`; if triggered by Offer, auto-decline competing `PENDING` offers on this listing | Domain: `ListingReserved`; Socket: `listing:status_changed` (seller + open chats); Analytics: `listing_status_updated` | `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `RESERVED` | `ReleaseReservation` | `OWNER`; `version` matches | `ACTIVE` | If `expiresAt > now()`, set `status = ACTIVE`, `version+1`; update agreed conversation `dealStage = CANCELLED` (or `NEGOTIATING`) | Domain: `ListingReservationReleased`; Socket: `listing:status_changed`, `conversation:updated` | `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `ACTIVE` / `RESERVED` | `MarkSold` (`POST /v1/listings/:id/mark-sold`) | `OWNER`; `version` matches | `SOLD` | Set `status = SOLD`, `soldAt = now()`, `version+1`; increment `User.soldCount`; clear `boostedUntil`; auto-decline open `PENDING`/`COUNTERED` offers; cancel upcoming `PROPOSED`/`CONFIRMED` visits (except completed deal); if `buyerConversationId` set -> `dealStage = COMPLETED`; mark active `Boost` `CANCELLED` | Domain: `ListingMarkedSold`; Socket: `listing:status_changed`, `offer:updated`, `visit:updated`; Queues: `notifications.push(LISTING_SOLD_WATCHED)` to watchers; Analytics: `listing_status_updated` | `INVALID_STATE_TRANSITION`, `FORBIDDEN`, `CONFLICT` |
| `ACTIVE` / `RESERVED` | `ExpireListing` (`listing.expire` hourly cron) | `SYSTEM_WORKER`; `expiresAt <= now()` | `EXPIRED` | Batch CAS `WHERE status IN ('ACTIVE','RESERVED') AND expires_at <= NOW()`; set `status = EXPIRED`, `version+1`; cancel open offers | Domain: `ListingExpired`; Socket: `listing:status_changed`; Queue: `notifications.push(LISTING_EXPIRED)` | `—` |
| `EXPIRED` / `ACTIVE` | `RenewListing` (`POST /v1/listings/:id/renew`) | `OWNER`; `status === 'EXPIRED'` OR (`status === 'ACTIVE'` AND `expiresAt - now() <= 7 days`); active quota `< limit` (`20`/`200`) | `ACTIVE` | Set `status = ACTIVE`, `expiresAt = GREATEST(now(), expiresAt) + validityDays`, `version+1` | Domain: `ListingRenewed`; Socket: `listing:status_changed`; Queues: `listing.risk_scan`, `intel.aggregate` | `INVALID_STATE_TRANSITION`, `QUOTA_EXCEEDED`, `CONFLICT` |
| `DRAFT` / `PENDING_REVIEW` / `ACTIVE` / `RESERVED` / `EXPIRED` / `REJECTED` / `PAUSED` | `RemoveListing` (`DELETE /v1/listings/:id` or Moderator `REMOVE`) | `OWNER` (cannot delete `SOLD` via owner delete) OR `MODERATOR`/`ADMIN` | `REMOVED` | Set `status = REMOVED`, `deletedAt = now()`, `version+1`; cancel active offers/visits; terminate active `Boost`; if moderator -> insert `ModerationAction(REMOVE)` | Domain: `ListingRemoved`; Socket: `listing:status_changed`; Queues: `notifications.push(LISTING_REJECTED)` (if mod remove) | `LISTING_NOT_EDITABLE`, `FORBIDDEN`, `CONFLICT` |
| `REMOVED` | `RestoreListing` (`MODERATOR`/`ADMIN` `RESTORE`) | `MODERATOR`/`ADMIN`; seller `UserStatus === 'ACTIVE'` | `ACTIVE` (if `expiresAt > now()`) or `DRAFT` (if expired/unreviewed) | Clear `deletedAt = null`, set `status`, `version+1`; insert `ModerationAction(RESTORE)` | Domain: `ListingRestored`; Socket: `listing:status_changed`; Queue: `notifications.push(LISTING_APPROVED)` | `FORBIDDEN`, `INVALID_STATE_TRANSITION` |

### 3.4 Edge Cases & Invariants
- **Edit Invariants on Terminal States:** `SOLD` and `REMOVED` listings ALWAYS return `409 LISTING_NOT_EDITABLE` on `PATCH /v1/listings/:id`.
- **Expiring Reminder Dedup:** `listing.expire` runs hourly; the 3-day reminder (`expiresAt BETWEEN now() AND now() + 3 days`) inserts `Notification(LISTING_EXPIRING)` with `dedupKey = 'expiring:' + listingId + ':' + expiresAtEpochDay` so repeated hourly sweeps never duplicate reminders.
- **Giveaway & Real Estate Invariants:** `GIVEAWAY` enforces `priceInr === 0`; `real_estate.*` enforces `condition === null` and `60d` validity (`30d` all others).

---

## 4. `MediaProcessingLifecycle` (`MediaStatus`)

### 4.1 Canonical Alignment
- **Canonical Enum (`00 §5`):** `MediaStatus = UPLOADING | PROCESSING | READY | FAILED | REJECTED` (`MediaType = IMAGE | VIDEO`).
- **Mapping Note:** Conceptually, `PRESIGNED` maps directly to canonical `MediaStatus.UPLOADING` (row created with presigned PUT URL), and `UPLOADED` is the transient R2 PUT completion verified via `HeadObject` inside `POST /v1/media/:id/complete` before transitioning to `PROCESSING` (see `[Proposed — §23]` if separate `PRESIGNED`/`UPLOADED` enum values are desired).

### 4.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> UPLOADING : "POST /v1/media/upload-url (presigned PUT)"

    UPLOADING --> PROCESSING : "POST /v1/media/:id/complete + HeadObject ok"
    UPLOADING --> [*] : "media.gc cron deletes > 2h abandoned upload"

    PROCESSING --> READY : "Magic bytes ok, EXIF stripped, WebP + pHash saved"
    PROCESSING --> REJECTED : "Invalid magic bytes, >60s video, or malware/format block"
    PROCESSING --> FAILED : "Transient S3/Sharp failure after 3 retries"

    READY --> READY : "Reorder sortOrder or pHash risk_scan cross-match"
    READY --> [*] : "DELETE /v1/media/:id or orphan GC > 30d"

    FAILED --> PROCESSING : "Manual or retry requeue"
    FAILED --> [*] : "media.gc cron deletes > 24h"
    REJECTED --> [*] : "media.gc cron deletes > 24h"
```

### 4.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `PresignUpload` (`POST /v1/media/upload-url`) | `OWNER` (for `LISTING` purpose); `mimeType in [jpeg,png,webp,mp4]`; `sizeBytes <= 15MB` (image) / `100MB` (video); listing image count `< 15`, video `< 1`; `VIDEO` gated by P2 flag | `UPLOADING` | Insert `ListingMedia(UPLOADING, objectKeyRaw)`; generate 5-min (image) / 10-min (video) S3 presigned PUT URL | Domain: `MediaPresigned` | `VALIDATION_ERROR`, `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`, `CONFLICT` |
| `UPLOADING` | `CompleteUpload` (`POST /v1/media/:id/complete`) | `OWNER`; R2 `HeadObject(objectKeyRaw)` exists AND `ContentLength <= maxBytes` AND `ContentLength > 0` | `PROCESSING` | Conditional update `WHERE id=$id AND status='UPLOADING'` -> `PROCESSING` | Queue: `media.process` (`jobId = media:{id}`); Analytics: `sell_media_uploaded` | `VALIDATION_ERROR`, `FORBIDDEN`, `NOT_FOUND`, `INVALID_STATE_TRANSITION` |
| `PROCESSING` | `ProcessSuccess` (`media.process` worker) | `SYSTEM_WORKER`; magic bytes valid (`JPEG/PNG/WebP/MP4`); video duration `<= 60s` (`ffprobe`); pixels `<= 64MP` | `READY` | Extract `capturedAt` EXIF (strip GPS/serials/XMP); write `thumb_320.webp`, `card_720.webp`, `full_1440.webp` (`04 §8`); compute `blurhash`, 64-bit DCT `pHash` (trigger populates `phashBand0..3`); update `status = READY` | Domain: `MediaProcessed`; Queue: if `listing.status === 'ACTIVE'` -> `listing.risk_scan` (`trigger = 'MEDIA_READY'`) + `listing.embed` | `—` |
| `PROCESSING` | `ProcessReject` (`media.process` worker) | Spoofed magic bytes, SVG, truncated file, or video `> 60s` | `REJECTED` | Set `status = REJECTED`, `rejectionReason`; delete `objectKeyRaw` from R2 | Domain: `MediaRejected` | `—` |
| `PROCESSING` | `ProcessFailExhausted` (BullMQ 3rd retry fail) | `SYSTEM_WORKER`; unexpected R2/Sharp/runtime error | `FAILED` | Set `status = FAILED`, `rejectionReason = err.code` | Domain: `MediaProcessingFailed` | `—` |
| `READY` | `PhashDuplicateDetect` (`listing.risk_scan` Q10b) | `SYSTEM_WORKER`; `bit_count(phash # other.phash) <= 6` (or `<= 8`) across different `sellerId` | `READY` (media stays `READY`, listing flagged) | Insert `RiskSignal(DUPLICATE_PHOTO, score, details={matchedListingIds, hammingDistance})`; escalate `Listing` to `PENDING_REVIEW` if aggregate `riskScore >= 80` | Domain: `DuplicatePhotoDetected`; Queue: moderation queue priority update | `—` |
| `READY` / `UPLOADING` / `FAILED` | `DeleteMedia` (`DELETE /v1/media/:id`) | `OWNER`; if listing is `ACTIVE`, remaining `READY` image count after delete MUST be `>= 1` | Deleted (hard delete row + async R2 delete) | Delete `ListingMedia` row; enqueue R2 object key cleanup | Domain: `MediaDeleted` | `FORBIDDEN`, `NOT_FOUND`, `INVALID_STATE_TRANSITION` |
| `UPLOADING` / `FAILED` / `REJECTED` / `READY` | `OrphanGarbageCollect` (`media.gc` 6h cron) | `UPLOADING > 2h` OR (`FAILED`/`REJECTED > 24h`) OR (`SEARCH > 24h`) OR (unattached `DRAFT > 30d`) | Deleted | Delete R2 `/orig` + variants + DB rows (preserving hashes linked to unresolved `RiskSignal` investigations) | Domain: `OrphanMediaPurged` | `—` |

### 4.4 Edge Cases & Invariants
- **Strict Magic-Byte Check:** `media.process` inspects the first 16 bytes before calling `sharp` (`FF D8 FF`, `89 50 4E 47`, `RIFF...WEBP`, `ftyp`), rejecting disguised HTML/SVG payloads immediately to `REJECTED`.
- **EXIF GPS Stripping:** Sharp outputs MUST NOT use `.withMetadata()`. Only `DateTimeOriginal` is extracted into `capturedAt` prior to re-encoding.
- **Active Listing Media Floor:** An `ACTIVE` or `RESERVED` listing must always maintain `>= 1` `READY` image (`409 INVALID_STATE_TRANSITION` on deleting the final photo).

---

## 5. `ListingQuestionLifecycle` (Public Q&A)

### 5.1 Canonical Alignment
- **Model (`00 §6`):** `ListingQuestion` (`listing_questions`: `question`, `answer`, `answeredById`, `answeredAt`, `isAnsweredByAi`, `isPublic`, `isHidden`).
- **Status Representation (`[Proposed — §23]`):** `00 §5` has no `QuestionStatus` enum; states below map deterministically from `(answer === null, isPublic, isHidden)` (`QuestionStatus = OPEN | ANSWERED | HIDDEN | REMOVED` proposed in §23).
- **Phase:** `P2` (human Q&A) · `P3` (seller auto-answer agent, `01 §5.9`).

### 5.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> OPEN : "POST /v1/listings/:id/questions (buyer asks)"

    OPEN --> ANSWERED : "Seller answers (POST /v1/questions/:id/answer)"
    OPEN --> ANSWERED_AI : "Phase 3 auto-answer agent replies from listing facts"
    ANSWERED_AI --> ANSWERED : "Seller edits or overrides AI answer"
    OPEN --> HIDDEN : "Seller hides or Moderator removes question"
    ANSWERED --> HIDDEN : "Seller hides or Moderator removes Q&A"
    ANSWERED_AI --> HIDDEN : "Seller hides or Moderator removes Q&A"
    HIDDEN --> ANSWERED : "Moderator RESTORE (if answered)"
    HIDDEN --> OPEN : "Moderator RESTORE (if unanswered)"
    OPEN --> REMOVED : "Listing deleted or hard moderation takedown"
    ANSWERED --> REMOVED : "Listing deleted or hard moderation takedown"
```

### 5.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `AskQuestion` (`POST /v1/listings/:id/questions`) | `USER` (`ACTIVE`); `actor.id !== listing.sellerId`; `listing.status in ['ACTIVE','RESERVED']`; no `Block` between actor and seller; `question` 5..400 chars; rate limit `<= 10 questions/day` | `OPEN` | Insert `ListingQuestion(isPublic=true, isHidden=false, answer=null)` | Domain: `QuestionAsked`; Queue: `notifications.push(SYSTEM/NEW_MESSAGE)` to seller; Analytics: `listing_question_asked` | `VALIDATION_ERROR`, `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `RATE_LIMITED` |
| `OPEN` | `AnswerQuestion` (`POST /v1/questions/:id/answer`) | `OWNER` (`actor.id === listing.sellerId`); `answer` 1..800 chars; question not `HIDDEN` | `ANSWERED` | Set `answer`, `answeredById = actor.id`, `answeredAt = now()`, `isAnsweredByAi = false` | Domain: `QuestionAnswered`; Queue: `notifications.push` to asker; Analytics: `listing_question_answered` (`seller`) | `VALIDATION_ERROR`, `FORBIDDEN`, `NOT_FOUND`, `INVALID_STATE_TRANSITION` |
| `OPEN` | `AutoAnswerQuestion` (P3 Seller Agent) | `SYSTEM_WORKER`; seller opted into auto-answer; question factual (not price haggling); answer grounded strictly in `Listing` attributes/FAQ | `ANSWERED_AI` | Set `answer`, `answeredById = null`, `answeredAt = now()`, `isAnsweredByAi = true` | Domain: `QuestionAutoAnswered`; Queue: `notifications.push` to asker + seller review notice; Analytics: `listing_question_answered` (`auto_agent`) | `—` |
| `ANSWERED_AI` / `ANSWERED` | `EditAnswer` | `OWNER`; within edit policy | `ANSWERED` | Update `answer`, set `isAnsweredByAi = false`, `answeredById = actor.id` | Domain: `QuestionAnswerUpdated` | `FORBIDDEN`, `NOT_FOUND` |
| `OPEN` / `ANSWERED` / `ANSWERED_AI` | `HideQuestion` (Seller hide or `MODERATOR` `REMOVE`) | `OWNER` (can hide spam/off-topic) OR `MODERATOR`/`ADMIN` | `HIDDEN` | Set `isHidden = true`; if moderator -> insert `ModerationAction` | Domain: `QuestionHidden` | `FORBIDDEN`, `NOT_FOUND` |

### 5.4 Edge Cases & Invariants
- **No Price Negotiation in Public Q&A:** Auto-answer agent rejects price-haggling questions (directing buyer to `POST /v1/conversations/:id/offers`); seller cannot self-ask to fabricate social proof (`403 FORBIDDEN`).
- **MCP HITL Gate:** When triggered via MCP tool `ask_seller_question` (`00 §11`), it MUST pass through `AgentAction` (`PENDING` -> `APPROVED` -> `EXECUTED`, §18) before creating `ListingQuestion`.

---

## 6. `AiDraftJobLifecycle` (`AiJobStatus` & Draft Resolution)

### 6.1 Canonical Alignment
- **Canonical Enums (`00 §5`):** `AiJobType = LISTING_DRAFT | NL_QUERY_PARSE | IMAGE_EMBED | TEXT_EMBED`; `AiJobStatus = QUEUED | RUNNING | SUCCEEDED | FAILED`.
- **Draft Lifecycle Mapping:** Worker execution uses canonical `AiJobStatus` (`QUEUED` = `PENDING`, `RUNNING` = `EXTRACTING`, `SUCCEEDED` = `READY`, `FAILED` = `FAILED`). Once `SUCCEEDED`, client/seller resolution tracks `APPLIED` vs `DISCARDED` (`[Proposed — §23]` `draftResolution` field on `AiJob` or `sell_ai_draft_applied` analytics).

### 6.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> QUEUED : "POST /v1/ai/listing-draft (PENDING)"

    QUEUED --> RUNNING : "ai.listing_draft worker starts (EXTRACTING)"
    RUNNING --> SUCCEEDED : "Gemini vision/LLM returns valid draft (READY)"
    RUNNING --> FAILED : "Provider timeout/error after 2 retries or bad media"

    SUCCEEDED --> APPLIED : "Seller applies draft into Listing DRAFT [Proposed]"
    SUCCEEDED --> DISCARDED : "Seller dismisses or edits manually [Proposed]"
    SUCCEEDED --> EXPIRED : "Unapplied job older than 7 days [Proposed]"

    FAILED --> [*]
    APPLIED --> [*]
    DISCARDED --> [*]
    EXPIRED --> [*]
```

### 6.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `RequestAiDraft` (`POST /v1/ai/listing-draft`) | `USER` (`ACTIVE`); `1..15` `mediaIds` owned by caller (status `PROCESSING` or `READY`); `RATE_AI` quota (`10/min`, `30/day` free, `200/day` Pro) | `QUEUED` | Insert `AiJob(type=LISTING_DRAFT, status=QUEUED, inputJson)` | Domain: `AiDraftQueued`; Queue: `ai.listing_draft` (`jobId = ai-draft:{jobId}`); Analytics: `sell_ai_draft_requested` | `VALIDATION_ERROR`, `FORBIDDEN`, `RATE_LIMITED`, `QUOTA_EXCEEDED` |
| `QUEUED` | `StartExtraction` (`ai.listing_draft` worker) | `SYSTEM_WORKER`; wait up to 15s if media still `PROCESSING` | `RUNNING` | Update `status = RUNNING`, `startedAt = now()` | Domain: `AiDraftStarted` | `—` |
| `RUNNING` | `ExtractionSucceeded` | `SYSTEM_WORKER`; `IntelligenceProvider` output parses cleanly against `Category.schemaJson` (invalid hallucinated attributes stripped) | `SUCCEEDED` | Set `status = SUCCEEDED`, `outputJson` (category, bilingual title, description, condition, validated attributes, fair-price band, `prohibitedFlag`), `tokensUsed`, `latencyMs`, `completedAt = now()` | Domain: `AiDraftReady`; Socket/Push optional if seller backgrounded app | `—` |
| `RUNNING` | `ExtractionFailed` | Provider `503`/timeout after 2 retries OR all media `REJECTED`/`FAILED` | `FAILED` | Set `status = FAILED`, `errorText`, `completedAt = now()` (does not block manual listing flow) | Domain: `AiDraftFailed` | `—` |
| `SUCCEEDED` | `ApplyDraftToListing` (Seller confirms wizard prefill) | `OWNER`; `status === 'SUCCEEDED'` | `APPLIED` `[Proposed]` | Create/update `Listing(DRAFT)` with extracted fields; mark `AiJob` applied (`appliedListingId`) | Domain: `AiDraftApplied`; Analytics: `sell_ai_draft_applied` | `INVALID_STATE_TRANSITION`, `FORBIDDEN` |
| `SUCCEEDED` | `DiscardDraft` (Seller dismisses AI suggestion) | `OWNER` | `DISCARDED` `[Proposed]` | Mark `AiJob` discarded | Domain: `AiDraftDiscarded` | `INVALID_STATE_TRANSITION` |

### 6.4 Edge Cases & Invariants
- **Schema Hallucination Strip:** `@sellox/domain` runs the LLM-returned `attributes` through the target `Category.schemaJson` Zod validator, silently dropping unknown keys or out-of-range values rather than failing the whole AI draft.
- **Prohibited Pre-Screen Flag:** If `prohibitedFlag === true`, the draft returns normally with a clear policy warning (`01 §12`) and marks the listing for `PENDING_REVIEW` if the seller still attempts to publish.

---

## 7. `OfferLifecycle` (`OfferStatus`)

### 7.1 Canonical Alignment
- **Canonical Enum (`00 §5`):** `OfferStatus = PENDING | COUNTERED | ACCEPTED | DECLINED | WITHDRAWN | EXPIRED`. *(Note: `DECLINED` is canonical for `REJECTED` per `04 §2.7` `POST /v1/offers/:id/decline`.)*
- **TTL (`00 §14`):** `48 hours` from offer/counter creation (`expiresAt = now() + 48h`).
- **Mutual Exclusivity Invariant:** At most **ONE** `Offer` across **ALL** conversations for a given `listingId` can ever enter `ACCEPTED` (atomically reserving the listing `ACTIVE -> RESERVED`). Additionally, at most **ONE** `PENDING` offer can exist per `Conversation` at a time.

### 7.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> PENDING : "Buyer submits offer (48h TTL)"

    PENDING --> COUNTERED : "Recipient counters -> creates child PENDING offer"
    PENDING --> ACCEPTED : "Recipient accepts -> Listing RESERVED"
    PENDING --> DECLINED : "Recipient declines or competing offer accepted"
    PENDING --> WITHDRAWN : "Sender withdraws offer"
    PENDING --> EXPIRED : "48h TTL elapsed (offer.expire)"

    COUNTERED --> [*]
    ACCEPTED --> [*]
    DECLINED --> [*]
    WITHDRAWN --> [*]
    EXPIRED --> [*]
```

### 7.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `SubmitOffer` (`POST /v1/conversations/:id/offers`) | `BUYER` (initial offer); `conversation.status === 'OPEN'`; no `Block`; `listing.status === 'ACTIVE'`; `listing.listingType !== 'GIVEAWAY'`; `amountInr > 0`; no active `PENDING` offer in conversation; if `!listing.negotiable`, reject only if strict policy enabled | `PENDING` | Insert `Offer(PENDING, expiresAt = now()+48h, version=1)`; insert `Message(OFFER)`; update `Conversation(dealStage=NEGOTIATING, lastMessageId, unreadCount+1, version+1)` | Domain: `OfferSubmitted`; Socket: `offer:updated`, `message:new`, `conversation:updated`; Queues: `offer.expire` (+48h), `notifications.push(OFFER_RECEIVED)`; Analytics: `offer_created` | `VALIDATION_ERROR`, `FORBIDDEN`, `OFFER_NOT_ALLOWED`, `CONFLICT` |
| `PENDING` | `CounterOffer` (`POST /v1/offers/:id/counter`) | `OFFER_RECIPIENT` (`actor.id !== offer.senderId`); `actor` is participant; `offer.expiresAt > now()`; `offer.version` matches; `listing.status === 'ACTIVE'`; `conversation.status === 'OPEN'`; `amountInr > 0` | Old `Offer`: `COUNTERED`; New `Offer`: `PENDING` | In Tx: CAS old `Offer` `PENDING -> COUNTERED` (`respondedAt=now(), version+1`); insert child `Offer(PENDING, counterOfId=old.id, senderId=actor.id, expiresAt=now()+48h)`; insert `Message(OFFER)`; ensure `dealStage=NEGOTIATING` | Domain: `OfferCountered`; Socket: `offer:updated` (both old & new), `message:new`, `conversation:updated`; Queues: `offer.expire` (+48h), `notifications.push(OFFER_UPDATED)`; Analytics: `offer_responded` (`counter`) | `FORBIDDEN`, `NOT_FOUND`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `PENDING` | `AcceptOffer` (`POST /v1/offers/:id/accept`) | `OFFER_RECIPIENT` (`actor.id !== offer.senderId`); `offer.expiresAt > now()`; `conversation.status === 'OPEN'`; **Lock `Listing` row (`FOR UPDATE` + `version`)**: `listing.status === 'ACTIVE'` AND zero existing `ACCEPTED` offers on `listingId` | `ACCEPTED` | Single ACID Tx: CAS `Offer` `PENDING -> ACCEPTED` (`respondedAt=now(), version+1`); CAS `Listing` `ACTIVE -> RESERVED` (`version+1`); set `Conversation.dealStage = AGREED`; auto-decline all other `PENDING` offers on the same `listingId` (`status=DECLINED`, insert `SYSTEM` message); insert `Message(SYSTEM)` in current conversation | Domain: `OfferAccepted`, `ListingReserved`; Socket: `offer:updated` (accepted + auto-declined chats), `listing:status_changed(RESERVED)`, `conversation:updated`, `message:new`; Queue: `notifications.push(OFFER_UPDATED)`; Analytics: `offer_responded` (`accept`) | `FORBIDDEN`, `NOT_FOUND`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `PENDING` | `DeclineOffer` (`POST /v1/offers/:id/decline`) | `OFFER_RECIPIENT` (`actor.id !== offer.senderId`); `offer.version` matches | `DECLINED` | CAS `Offer` `PENDING -> DECLINED` (`respondedAt=now(), version+1`); insert `Message(SYSTEM)` | Domain: `OfferDeclined`; Socket: `offer:updated`, `message:new`; Queue: `notifications.push(OFFER_UPDATED)`; Analytics: `offer_responded` (`decline`) | `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `PENDING` | `WithdrawOffer` (`POST /v1/offers/:id/withdraw`) | `OFFER_SENDER` (`actor.id === offer.senderId`); `offer.version` matches | `WITHDRAWN` | CAS `Offer` `PENDING -> WITHDRAWN` (`respondedAt=now(), version+1`); insert `Message(SYSTEM)` | Domain: `OfferWithdrawn`; Socket: `offer:updated`, `message:new`; Analytics: `offer_responded` (`withdraw`) | `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `PENDING` | `ExpireOffer` (`offer.expire` worker or 15m sweep) | `SYSTEM_WORKER`; `expiresAt <= now()` | `EXPIRED` | CAS `WHERE id=$id AND status='PENDING' AND expires_at <= NOW()` -> `EXPIRED`, `version+1` | Domain: `OfferExpired`; Socket: `offer:updated`; Queue: `notifications.push(OFFER_UPDATED)` | `—` |
| `PENDING` | `ListingClosedCascade` (Listing `SOLD`/`EXPIRED`/`REMOVED` or `Conversation` `BLOCKED`) | `OWNER` / `MODERATOR` / `SYSTEM_WORKER` | `DECLINED` (or `EXPIRED` on expiry) | Batch update open `PENDING` offers on `listingId` -> `DECLINED` (or `EXPIRED`); insert `Message(SYSTEM)` | Domain: `OfferDeclined`; Socket: `offer:updated`, `message:new` | `—` |

### 7.4 Edge Cases & Invariants
- **Counter-Offer Chain:** Only the most recent `PENDING` tail offer in a chain can be acted upon (`COUNTERED` parents are immutable terminals).
- **Accept vs Withdraw Race:** Both mutate the same `Offer` row with `WHERE id = $1 AND version = $v AND status = 'PENDING'`. Exactly one succeeds (`count = 1`); the loser gets `409 INVALID_STATE_TRANSITION`.
- **Two Buyers Accepted Simultaneously:** Even if two sellers/tabs or an agent action + seller tap Accept on Buyer A's offer and Buyer B's offer in different conversations at the exact same millisecond, locking the parent `Listing` (`FOR UPDATE` + `status = 'ACTIVE'` check + partial unique index `uq_offers_one_accepted_per_listing` `[Proposed — §23]`) guarantees only ONE offer transitions to `ACCEPTED` and reserves the listing.
- **Reservation Release:** If the seller later releases the `RESERVED` hold (`RESERVED -> ACTIVE`), the `ACCEPTED` offer's deal stage shifts to `CANCELLED` (or seller/buyer can initiate a fresh offer).

---

## 8. `VisitLifecycle` (`VisitStatus`)

### 8.1 Canonical Alignment
- **Canonical Enum (`00 §5`):** `VisitStatus = PROPOSED | CONFIRMED | RESCHEDULED | CANCELLED | COMPLETED | NO_SHOW`. *(Note: `REQUESTED` maps to canonical `VisitStatus.PROPOSED`; notification type is `VISIT_REQUESTED`.)*
- **Phase:** `P3` (`04 §2.7`).
- **Reminder Trigger:** `VISIT_REMINDER` scheduled `2 hours` before `scheduledAt` upon `CONFIRMED` (`bypassQuietHours = true`).

### 8.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> PROPOSED : "Participant proposes meet-up + spot"

    PROPOSED --> CONFIRMED : "Counterparty confirms"
    PROPOSED --> RESCHEDULED : "Participant proposes new time or spot"
    PROPOSED --> CANCELLED : "Participant cancels or listing closed"

    RESCHEDULED --> CONFIRMED : "Counterparty to latest proposer confirms"
    RESCHEDULED --> RESCHEDULED : "Participant counters schedule again"
    RESCHEDULED --> CANCELLED : "Participant cancels or listing closed"

    CONFIRMED --> RESCHEDULED : "Participant requests reschedule (resets proposerId)"
    CONFIRMED --> CANCELLED : "Participant cancels or listing closed"
    CONFIRMED --> COMPLETED : "Participant marks completed after meet window"
    CONFIRMED --> NO_SHOW : "Participant marks no-show after meet time"

    CANCELLED --> [*]
    COMPLETED --> [*]
    NO_SHOW --> [*]
```

### 8.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `ProposeVisit` (`POST /v1/conversations/:id/visits`) | `BUYER` or `SELLER`; `conversation.status === 'OPEN'`; `listing.status in ['ACTIVE','RESERVED']`; `scheduledAt > now() + 15m`; `safeMeetSpotId` (enabled) OR `customLocation`; at most 1 open (`PROPOSED`/`CONFIRMED`/`RESCHEDULED`) visit per conversation | `PROPOSED` | Insert `Visit(PROPOSED, proposerId=actor.id, version=1)`; insert `Message(VISIT)` | Domain: `VisitProposed`; Socket: `visit:updated`, `message:new`; Queue: `notifications.push(VISIT_REQUESTED)`; Analytics: `visit_scheduled` | `VALIDATION_ERROR`, `FORBIDDEN`, `CONFLICT`, `INVALID_STATE_TRANSITION` |
| `PROPOSED` / `RESCHEDULED` | `ConfirmVisit` (`POST /v1/visits/:id/confirm`) | `VISIT_COUNTERPARTY` (`actor.id !== visit.proposerId` AND participant); `visit.scheduledAt > now()`; `visit.version` matches; `conversation.status === 'OPEN'` | `CONFIRMED` | CAS `Visit` -> `CONFIRMED`, `confirmedAt = now()`, `version+1`; update `Conversation.dealStage = VISIT_SCHEDULED`; if custom seller home pin, unlock scoped exact reveal (§19) | Domain: `VisitConfirmed`; Socket: `visit:updated`, `conversation:updated`; Queue: delayed `notifications.push(VISIT_REMINDER)` at `scheduledAt - 2h` + immediate `VISIT_UPDATED`; Analytics: `visit_updated` | `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `PROPOSED` / `CONFIRMED` / `RESCHEDULED` | `RescheduleVisit` (`POST /v1/visits/:id/reschedule`) | Participant (`BUYER` or `SELLER`); `scheduledAt > now() + 15m`; `visit.version` matches; `conversation.status === 'OPEN'` | `RESCHEDULED` | CAS `Visit` -> `RESCHEDULED`, `scheduledAt`, optional `safeMeetSpotId`/`customPlace`, `proposerId = actor.id` (transfers confirmation turn to counterparty!), `confirmedAt = null`, `version+1`; revoke pending 2h reminder job; revoke scoped exact pin until re-confirmed | Domain: `VisitRescheduled`; Socket: `visit:updated`, `message:new`; Queue: `notifications.push(VISIT_UPDATED)`; Analytics: `visit_updated` | `VALIDATION_ERROR`, `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `PROPOSED` / `CONFIRMED` / `RESCHEDULED` | `CancelVisit` (`POST /v1/visits/:id/cancel`) | Participant OR `SYSTEM_WORKER` (on listing `SOLD`/`REMOVED` or conversation `BLOCKED`) | `CANCELLED` | CAS `Visit` -> `CANCELLED`, `cancelledAt = now()`, `version+1`; cancel delayed 2h reminder job; revoke scoped exact pin; revert `dealStage` to `AGREED`/`NEGOTIATING` if needed | Domain: `VisitCancelled`; Socket: `visit:updated`, `message:new`; Queue: `notifications.push(VISIT_UPDATED)`; Analytics: `visit_updated` | `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `CONFIRMED` | `CompleteVisit` (`POST /v1/visits/:id/complete` w/ `COMPLETED`) | Participant; `now() >= visit.scheduledAt - 30m`; `visit.version` matches | `COMPLETED` | CAS `Visit` -> `COMPLETED`, `completedAt = now()`, `version+1`; update `Conversation.dealStage = COMPLETED` (unlocking post-deal `Review` §13) | Domain: `VisitCompleted`; Socket: `visit:updated`, `conversation:updated`; Analytics: `visit_updated` | `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `CONFIRMED` | `MarkNoShow` (`POST /v1/visits/:id/complete` w/ `NO_SHOW`) | Participant; `now() >= visit.scheduledAt + 30m`; `visit.version` matches | `NO_SHOW` | CAS `Visit` -> `NO_SHOW`, `version+1`; record trust reliability signal if repeated | Domain: `VisitNoShow`; Socket: `visit:updated`; Analytics: `visit_updated` | `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `CONFLICT` |

### 8.4 Edge Cases & Invariants
- **Turn-Taking on Reschedule:** Whenever a participant reschedules, `proposerId` updates to the rescheduler so the *other* party must call `/confirm` before `VISIT_REMINDER` or exact-location reveal activates.
- **Safe-Meet Spot Preference:** When `safeMeetSpotId` is chosen (`SafeMeetSpot.enabled === true`), `publicLocation` privacy on the listing stays intact and no private address is ever shared (§19).

---

## 9. `ConversationLifecycle` (`ConversationStatus` & `DealStage`)

### 9.1 Canonical Alignment
- **Canonical Enums (`00 §5`):**
  - `ConversationStatus = OPEN | ARCHIVED | BLOCKED`. *(Note: `CLOSED` is `[Proposed — §23]` if distinct from `ARCHIVED`/`BLOCKED` when a listing is `SOLD`/`REMOVED`.)*
  - `DealStage = ENQUIRY | NEGOTIATING | AGREED | VISIT_SCHEDULED | COMPLETED | CANCELLED`.
- **Per-User Archival (`03 §3`):** `buyerArchived` and `sellerArchived` booleans allow one participant to archive from their inbox while keeping `Conversation.status = OPEN` for the counterparty; `ConversationStatus.ARCHIVED` indicates both archived or system archival post-expiry/closure.

### 9.2 State Diagrams

```mermaid
stateDiagram-v2
    [*] --> OPEN : "POST /v1/conversations (buyer starts chat)"

    OPEN --> ARCHIVED : "Both archive or listing REMOVED/EXPIRED > 30d"
    OPEN --> BLOCKED : "Either user blocks counterparty or account DELETED/SUSPENDED"
    ARCHIVED --> OPEN : "New valid message unarchives thread"
    ARCHIVED --> BLOCKED : "Either user blocks counterparty"
    BLOCKED --> OPEN : "Blocker unblocks (if listing ACTIVE/RESERVED)"
    BLOCKED --> ARCHIVED : "Blocker unblocks (if listing SOLD/EXPIRED/REMOVED)"
```

```mermaid
stateDiagram-v2
    [*] --> ENQUIRY : "Conversation created"

    ENQUIRY --> NEGOTIATING : "Offer submitted"
    ENQUIRY --> VISIT_SCHEDULED : "Visit confirmed directly"
    ENQUIRY --> COMPLETED : "Seller marks SOLD to this buyer"
    ENQUIRY --> CANCELLED : "Conversation BLOCKED or listing REMOVED"

    NEGOTIATING --> AGREED : "Offer ACCEPTED"
    NEGOTIATING --> VISIT_SCHEDULED : "Visit confirmed"
    NEGOTIATING --> COMPLETED : "Seller marks SOLD to this buyer"
    NEGOTIATING --> CANCELLED : "Conversation BLOCKED or listing REMOVED"

    AGREED --> VISIT_SCHEDULED : "Visit confirmed"
    AGREED --> COMPLETED : "Visit COMPLETED or Seller marks SOLD to buyer"
    AGREED --> CANCELLED : "Reservation released or BLOCKED"

    VISIT_SCHEDULED --> COMPLETED : "Visit COMPLETED or Seller marks SOLD to buyer"
    VISIT_SCHEDULED --> CANCELLED : "Visit cancelled without re-proposal or BLOCKED"
```

### 9.3 Transition Table (`Conversation.status` & Message Guards)

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `StartConversation` (`POST /v1/conversations`) | `BUYER` (`ACTIVE`, `phoneVerified` if policy enabled); `actor.id !== listing.sellerId`; `listing.status in ['ACTIVE','RESERVED']`; no `Block` either direction; if account `< 7d` old, new convs today `< 20` (`00 §14`) | `OPEN` | Upsert `Conversation(OPEN, ENQUIRY, version=1)` by unique `(listingId, buyerId)`; if `initialMessage`, insert `Message(TEXT)` + increment `sellerUnreadCount` + increment `listing.chatsCount` (on new conv) | Domain: `ConversationStarted` (+ `MessageSent`); Socket: `conversation:updated`, `message:new`; Queues: `chat.risk_scan`, `notifications.push(NEW_MESSAGE)`; Analytics: `chat_started` | `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `QUOTA_EXCEEDED` |
| `OPEN` / `ARCHIVED` | `SendMessage` (`POST /v1/conversations/:id/messages`) | Participant (`BUYER` or `SELLER`); `conversation.status !== 'BLOCKED'`; no active `Block`; `listing.status !== 'REMOVED'`; `RATE_CHAT_MSG` (`60/min`) | `OPEN` (clears `buyerArchived`/`sellerArchived` for recipient) | Idempotent on `(conversationId, clientMsgId)`; insert `Message`; update `lastMessageId`, `lastMessageAt`, recipient `unreadCount+1`, `version+1` | Domain: `MessageSent`; Socket: `message:new`, `message:ack`, `conversation:updated`; Queues: `chat.risk_scan`, `notifications.push(NEW_MESSAGE)`; Analytics: `chat_message_sent` | `VALIDATION_ERROR`, `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `RATE_LIMITED` |
| `OPEN` | `ArchiveForSelf` (`POST /v1/conversations/:id/archive`) | Participant | `OPEN` (or `ARCHIVED` if both `buyerArchived && sellerArchived`) | Set `buyerArchived` or `sellerArchived = true` | Domain: `ConversationArchived` | `FORBIDDEN`, `NOT_FOUND` |
| `OPEN` / `ARCHIVED` | `BlockParticipant` (`POST /v1/users/:id/block`) | Either participant (or `DELETE /v1/me` / `SUSPEND_USER`) | `BLOCKED` | Insert `Block`; set `Conversation.status = BLOCKED`, `phoneRevealedToBuyer = false`, `version+1`; cancel open `PENDING` offers & `PROPOSED`/`CONFIRMED` visits; force leave `conversation:{id}` socket room | Domain: `ConversationBlocked`; Socket: `conversation:updated`, `offer:updated`, `visit:updated`; Analytics: `user_blocked` | `VALIDATION_ERROR`, `NOT_FOUND` |
| `BLOCKED` | `UnblockParticipant` (`DELETE /v1/users/:id/block`) | `blockerId === actor.id` AND counterparty not `BLOCKED` in reverse AND both users `ACTIVE` | `OPEN` (if `listing.status in ['ACTIVE','RESERVED']`) else `ARCHIVED` | Delete `Block`; update `Conversation.status`, `version+1` | Domain: `ConversationUnblocked`; Socket: `conversation:updated` | `FORBIDDEN`, `NOT_FOUND` |

### 9.4 Edge Cases & Invariants
- **Post-Sold Chat Grace:** While *new* conversations cannot start on `SOLD`/`EXPIRED` listings (`409 CONFLICT`), *existing* `OPEN` conversations on a `SOLD` listing remain writable for handover coordination (and read-only archival applies once `REMOVED` or `BLOCKED`).
- **One Thread Per `(listingId, buyerId)`:** Enforced by DB unique constraint `@@unique([listingId, buyerId])`.
- **Per-User Mute `[Proposed — §23]`:** Muting push alerts on a noisy thread should live as per-participant flags (`buyerMuted`, `sellerMuted`) rather than mutating shared `ConversationStatus`.

---

## 10. `WatchlistAndSavedSearchLifecycle` (`Watch` & `SavedSearch`)

### 10.1 Canonical Alignment
- **Models (`00 §6`):** `Watch` (`watches`: PK `(userId, listingId)`, `priceAtWatchInr`, `notifyOnPriceDrop`), `SavedSearch` (`saved_searches`: `alertFrequency`, `isPaused`, `deletedAt`, `lastMatchedAt`, `lastDigestAt`), `SavedSearchMatch` (`saved_search_matches`: PK `(savedSearchId, listingId)`).
- **Canonical Enum (`00 §5`):** `AlertFrequency = INSTANT | DAILY | WEEKLY | OFF`.

### 10.2 State Diagrams

```mermaid
stateDiagram-v2
    [*] --> WATCHED : "PUT /v1/watchlist/:listingId (captures priceAtWatchInr)"

    WATCHED --> WATCHED : "Listing price drops >= 5% -> PRICE_DROP alert"
    WATCHED --> WATCHED_SOLD : "Listing transitions to SOLD -> LISTING_SOLD_WATCHED"
    WATCHED --> [*] : "DELETE /v1/watchlist/:listingId"
    WATCHED_SOLD --> [*] : "DELETE /v1/watchlist/:listingId"
```

```mermaid
stateDiagram-v2
    [*] --> ACTIVE_INSTANT : "POST /v1/saved-searches (default INSTANT)"
    [*] --> ACTIVE_DIGEST : "Created with DAILY or WEEKLY"
    [*] --> MUTED_OFF : "Created with alertFrequency = OFF"

    ACTIVE_INSTANT --> ACTIVE_DIGEST : "PATCH alertFrequency -> DAILY or WEEKLY"
    ACTIVE_DIGEST --> ACTIVE_INSTANT : "PATCH alertFrequency -> INSTANT"
    ACTIVE_INSTANT --> MUTED_OFF : "PATCH alertFrequency -> OFF"
    ACTIVE_DIGEST --> MUTED_OFF : "PATCH alertFrequency -> OFF"
    MUTED_OFF --> ACTIVE_INSTANT : "PATCH alertFrequency -> INSTANT"
    MUTED_OFF --> ACTIVE_DIGEST : "PATCH alertFrequency -> DAILY or WEEKLY"

    ACTIVE_INSTANT --> PAUSED : "User pauses or auto-paused on invalid/deleted user"
    ACTIVE_DIGEST --> PAUSED : "User pauses or auto-paused on consecutive failures"
    PAUSED --> ACTIVE_INSTANT : "User resumes (isPaused=false)"
    PAUSED --> ACTIVE_DIGEST : "User resumes (isPaused=false)"

    ACTIVE_INSTANT --> DELETED : "DELETE /v1/saved-searches/:id"
    ACTIVE_DIGEST --> DELETED : "DELETE /v1/saved-searches/:id"
    MUTED_OFF --> DELETED : "DELETE /v1/saved-searches/:id"
    PAUSED --> DELETED : "DELETE /v1/saved-searches/:id"
    DELETED --> [*]
```

### 10.3 Transition Table

| Entity / From | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `Watch`: `[*]` | `WatchListing` (`PUT /v1/watchlist/:listingId`) | `USER` (`ACTIVE`); `listing.status in ['ACTIVE','RESERVED']`; no `Block` | `WATCHED` | Upsert `Watch(priceAtWatchInr = listing.priceInr)`; if newly inserted -> increment `Listing.savesCount` + `ListingStatsDaily.savesCount` | Domain: `WatchAdded`; Analytics: `listing_watched` (`add`) | `NOT_FOUND`, `INVALID_STATE_TRANSITION`, `FORBIDDEN` |
| `Watch`: `WATCHED` | `DetectPriceDrop` (`PATCH /v1/listings/:id`) | `listing.status === 'ACTIVE'`; `newPriceInr < oldPriceInr` AND `(oldPriceInr - newPriceInr) / oldPriceInr >= 0.05` AND `newPriceInr < watch.priceAtWatchInr` AND `watch.notifyOnPriceDrop === true` | `WATCHED` | Emit `PRICE_DROP` notification (`dedupKey = price_drop:{listingId}:{newPriceInr}`); update baseline if configured `[Proposed — §23]` (`lastNotifiedPriceInr`) | Domain: `ListingPriceDropped`; Queue: `alerts.match` -> `notifications.push(PRICE_DROP)` | `—` |
| `Watch`: `WATCHED` | `UnwatchListing` (`DELETE /v1/watchlist/:listingId`) | `OWNER` (`watch.userId === actor.id`) | Deleted | Delete `Watch`; decrement `Listing.savesCount` (floored at `0`) | Domain: `WatchRemoved`; Analytics: `listing_watched` (`remove`) | `NOT_FOUND` |
| `SavedSearch`: `[*]` | `CreateSavedSearch` (`POST /v1/saved-searches`) | `USER` (`ACTIVE`); `polygon` OR (`center`+`radiusKm`); active saved searches `< 25` (Free) / `< 100` (Pro) | `ACTIVE_INSTANT` / `ACTIVE_DIGEST` / `MUTED_OFF` | Insert `SavedSearch` (`ST_MakeValid` trigger normalizes polygon) | Domain: `SavedSearchCreated`; Analytics: `saved_search_created` | `VALIDATION_ERROR`, `QUOTA_EXCEEDED` |
| `SavedSearch`: `ACTIVE_*` | `MatchListing` (`alerts.match` / `alerts.digest`) | `isPaused=false`, `deletedAt=null`, `alertFrequency != 'OFF'`, `user.status='ACTIVE'`, not seller, no `Block`, not in `SavedSearchMatch` | `ACTIVE_*` | Insert `SavedSearchMatch(savedSearchId, listingId, matchReason)`; update `SavedSearch.lastMatchedAt` | Domain: `SavedSearchMatched`; Queue: `notifications.push(NEW_MATCH)` (instant) or queued for `08:00 IST` digest | `—` |
| `SavedSearch`: `ACTIVE_*` | `PauseOrAutoPause` (`PATCH` or unsub/error) | `OWNER` OR `SYSTEM_WORKER` (e.g. `user.status !== 'ACTIVE'`, invalid category schema deprecation, or user disables push/unsubscribe) | `PAUSED` | Set `isPaused = true` | Domain: `SavedSearchPaused` | `FORBIDDEN`, `NOT_FOUND` |
| `SavedSearch`: Any | `DeleteSavedSearch` (`DELETE /v1/saved-searches/:id`) | `OWNER` | `DELETED` | Set `deletedAt = now()`, `isPaused = true` | Domain: `SavedSearchDeleted` | `FORBIDDEN`, `NOT_FOUND` |

### 10.4 Edge Cases & Invariants
- **Price-Drop Anti-Spam Hysteresis:** Comparing against `priceAtWatchInr` (and optional `lastNotifiedPriceInr`) prevents a seller from toggling `₹50,000 -> ₹55,000 -> ₹49,500` repeatedly to spam watchers. At least a `>= 5%` net reduction triggers `PRICE_DROP`.
- **Idempotent Match Dedup:** `SavedSearchMatch` primary key `(savedSearchId, listingId)` guarantees a renewed or edited listing never fires duplicate `NEW_MATCH` alerts to the same saved search.

---

## 11. `AlertDeliveryAndNotificationLifecycle` (`Notification` & Quiet Hours)

### 11.1 Canonical Alignment
- **Model (`00 §6`):** `Notification` (`notifications`: `type`, `titleEn`, `titleMl`, `bodyEn`, `bodyMl`, `deepLink`, `dedupKey`, `readAt`, `pushSentAt`).
- **Canonical Enum (`00 §5`):** All 18 `NotificationType` values (`NEW_MATCH`, `PRICE_DROP`, `NEW_MESSAGE`, `OFFER_RECEIVED`, `OFFER_UPDATED`, `VISIT_REQUESTED`, `VISIT_UPDATED`, `VISIT_REMINDER`, `LISTING_EXPIRING`, `LISTING_EXPIRED`, `LISTING_APPROVED`, `LISTING_REJECTED`, `LISTING_SOLD_WATCHED`, `AGENT_ACTION_PENDING`, `AGENT_ACTION_RESULT`, `REVIEW_RECEIVED`, `SAFETY_ALERT`, `SYSTEM`).
- **Quiet Hours Policy (`04 §6`):** Evaluated in `Asia/Kolkata` (default `22:00–07:00 IST`).
  - **Respects Quiet Hours:** `NEW_MATCH`, `PRICE_DROP`, `LISTING_EXPIRING`, `LISTING_EXPIRED`, `LISTING_APPROVED`, `LISTING_SOLD_WATCHED`, `AGENT_ACTION_RESULT`, `REVIEW_RECEIVED`, `SYSTEM`.
  - **Immediate (`bypassQuietHours = true`):** `NEW_MESSAGE`, `OFFER_RECEIVED`, `OFFER_UPDATED`, `VISIT_REQUESTED`, `VISIT_UPDATED`, `VISIT_REMINDER`, `LISTING_REJECTED`, `AGENT_ACTION_PENDING`, `SAFETY_ALERT`.

### 11.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> CREATED : "Notification persisted (unique userId + dedupKey)"

    CREATED --> DEFERRED_QUIET : "Respects quiet hours AND IST in 22..07 window"
    CREATED --> DISPATCHING_PUSH : "bypassQuietHours OR outside quiet hours"
    CREATED --> PUSH_SUPPRESSED : "User disabled category push or zero active Devices"

    DEFERRED_QUIET --> DISPATCHING_PUSH : "Delayed BullMQ job fires at quietHours.endHour IST"
    DEFERRED_QUIET --> COLLAPSED_SKIPPED : "Already read in-app before quiet window ends"

    DISPATCHING_PUSH --> PUSH_SENT : "FCM multicast succeeds (pushSentAt=now)"
    DISPATCHING_PUSH --> PUSH_FAILED : "All device tokens invalid/unregistered"

    PUSH_SENT --> READ : "POST /v1/notifications/read (readAt=now)"
    PUSH_SUPPRESSED --> READ : "User reads in-app (readAt=now)"
    PUSH_FAILED --> READ : "User reads in-app (readAt=now)"
    CREATED --> READ : "User reads in-app before push completes"

    READ --> PRUNED : "Daily retention cron deletes read > 90 days"
    PRUNED --> [*]
```

### 11.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `CreateNotification` | `user.status === 'ACTIVE'`; unique `(userId, dedupKey)` not already present (if `dedupKey` supplied) | `CREATED` | Insert `Notification(en/ml copy, deepLink, readAt=null, pushSentAt=null)` | Socket `/rt`: `notification:new` (with `unreadCount`) to `user:{userId}`; Queue: `notifications.push` (with `delay` if in quiet hours) | `—` |
| `CREATED` | `CheckQuietHours` | `!bypassQuietHours` AND `quietHours.enabled` AND current IST hour inside `[startHour, endHour)` | `DEFERRED_QUIET` | Enqueue `notifications.push` with `delay = msUntilNextQuietEndIst` | `—` | `—` |
| `CREATED` / `DEFERRED_QUIET` | `DispatchPush` (`notifications.push`) | `notification.readAt === null`; user's `alertPrefs` enables push for type; `>= 1` active `Device` (`revokedAt === null`) | `PUSH_SENT` (or `PUSH_SUPPRESSED` / `PUSH_FAILED`) | Send FCM HTTP v1 with localized `title`/`body`, `collapseKey` (`chat_{convId}`, `price_{listingId}`, etc.); set `pushSentAt = now()`; revoke any `Device` returning `registration-token-not-registered` | Domain: `PushNotificationDispatched` | `UPSTREAM_UNAVAILABLE` (BullMQ retries 5x exp) |
| Any unread | `MarkNotificationRead` (`POST /v1/notifications/read`) | `OWNER`; `all === true` or `notificationIds` owned by caller | `READ` | Set `readAt = now()` where `readAt IS NULL` | Domain: `NotificationsMarkedRead`; Analytics: `notification_opened` | `VALIDATION_ERROR`, `UNAUTHORIZED` |
| `READ` | `PruneOldNotifications` (daily `03:30 IST` cron) | `readAt !== null AND createdAt < now() - 90 days` | `PRUNED` | Batch delete up to `10,000` rows | `—` | `—` |

### 11.4 Edge Cases & Invariants
- **Collapse Keys:** High-frequency threads (`NEW_MESSAGE`, `NEW_MATCH`, `PRICE_DROP`) supply deterministic FCM `collapseKey` (`chat_{conversationId}`, `match_{savedSearchId}`, `price_{listingId}`) so offline users receive the freshest state without tray flooding.
- **In-App Socket Even During Quiet Hours:** In-app `notification:new` updates badge counts silently in the app while FCM push waits until `07:00 IST`; if the user reads the notification in-app during quiet hours, the delayed push worker sees `readAt !== null` and skips waking the device!

---

## 12. `VerificationLifecycle` (`VerificationType` & `VerificationStatus`)

### 12.1 Canonical Alignment
- **Canonical Enums (`00 §5`):** `VerificationType = PHONE | EMAIL | GOVT_ID`; `VerificationStatus = PENDING | VERIFIED | REJECTED`.
- **Extensions (`[Proposed — §23]`):** `NONE` (represented in v1.0 by absence of a `Verification` row), `EXPIRED` (represented by `expiresAt <= now()`), and `VerificationType.DEALER_GST` (plus alias `PHONE_OTP` -> canonical `PHONE`).

### 12.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> NONE : "Initial user state (no record)"

    NONE --> PENDING : "Start Email OTP or Govt ID KYC session"
    NONE --> VERIFIED : "Phone OTP signup or Google verified email"

    PENDING --> VERIFIED : "OTP verified or KYC provider webhook passes"
    PENDING --> REJECTED : "KYC mismatch, expired session, or invalid doc"

    VERIFIED --> EXPIRED : "expiresAt <= now (periodic KYC renewal) [Proposed]"
    VERIFIED --> REJECTED : "Moderator revokes verification on fraud"

    REJECTED --> PENDING : "User retries verification (rate limited)"
    EXPIRED --> PENDING : "User re-verifies"
```

### 12.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `NONE` / `REJECTED` / `EXPIRED` | `InitiateVerification` (`POST /v1/verification/email/request` or `/govt-id`) | `USER` (`ACTIVE`); `RATE_AUTH_OTP` (`3/15m` for email); no existing `VERIFIED` record for same target; `GOVT_ID` requires `phoneVerified` | `PENDING` | Insert/update `Verification(type, status=PENDING, providerRef, maskedTarget)`; return challenge or KYC session URL | Domain: `VerificationStarted` | `VALIDATION_ERROR`, `RATE_LIMITED`, `CONFLICT` |
| `NONE` / `PENDING` | `VerifySuccess` (`POST /v1/auth/otp/verify`, `/verification/email/verify`, KYC callback, or Google `email_verified`) | Valid OTP/HMAC or signed KYC provider callback; `providerRef` unique (prevent same Govt ID verified on multiple scammer accounts `[Proposed]`) | `VERIFIED` | Upsert `Verification(VERIFIED, verifiedAt=now(), expiresAt)`; denormalize `User.phoneVerified` / `emailVerified` / `govtIdVerified = true`; recompute `User.trustScore` (`+20` for `GOVT_ID`, `+5` for `EMAIL`) | Domain: `VerificationVerified`; Queue: `notifications.push(SYSTEM)` | `OTP_INVALID`, `OTP_EXPIRED`, `CONFLICT`, `UPSTREAM_UNAVAILABLE` |
| `PENDING` | `VerifyFailedOrRejected` (KYC provider failure / moderator reject) | KYC provider failure or `MODERATOR` | `REJECTED` | Set `Verification.status = REJECTED`, `rejectedReason` | Domain: `VerificationRejected`; Queue: `notifications.push(SYSTEM)` | `VALIDATION_ERROR` |
| `VERIFIED` | `ExpireVerification` (`expiresAt <= now()`) | `SYSTEM_WORKER`; `expiresAt !== null AND expiresAt <= now()` | `EXPIRED` `[Proposed]` | Clear `User.govtIdVerified = false` (or `DEALER_GST`), recalculate `trustScore` | Domain: `VerificationExpired`; Queue: `notifications.push(SYSTEM)` | `—` |

### 12.4 Edge Cases & Invariants
- **Zero Raw PII Storage (`04 §2.9`):** Sell-Ox NEVER stores raw Aadhaar numbers, PAN images, or passport scans — only `providerRef`, `maskedTarget`, and verification status.
- **Uniqueness Across Accounts:** A single `GOVT_ID` (hashed provider subject token in `metadata`) or `PHONE` cannot back two active accounts (`409 CONFLICT`), stopping banned sellers from creating verified sockpuppets.

---

## 13. `ReviewLifecycle` (`Review`)

### 13.1 Canonical Alignment
- **Model (`00 §6`, `03 §3`):** `Review` (`reviews`: `conversationId`, `reviewerId`, `revieweeId`, `rating` `1..5`, `comment`, `tags[]`, `createdAt`, `@@unique([conversationId, reviewerId])`).
- **Phase:** `P3` (`04 §2.8`).
- **Proposed Fields (`§23`):** `editedAt`, `editCount`, `isHidden` (supporting the single edit window and moderation hide while preserving canonical `03` columns).

### 13.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> INELIGIBLE : "Conversation ENQUIRY / NEGOTIATING"

    INELIGIBLE --> ELIGIBLE : "DealStage COMPLETED or Listing SOLD with verified chat/offer/visit"
    ELIGIBLE --> WINDOW_CLOSED : "14 days elapsed since deal completion or soldAt"
    ELIGIBLE --> PUBLISHED : "POST /v1/conversations/:id/review (rating 1..5)"

    PUBLISHED --> EDITED : "Single edit within 48h window [Proposed]"
    PUBLISHED --> HIDDEN : "Moderator removes abusive/retaliatory review [Proposed]"
    EDITED --> HIDDEN : "Moderator removes review [Proposed]"
    HIDDEN --> PUBLISHED : "Moderator restores review [Proposed]"

    WINDOW_CLOSED --> [*]
```

### 13.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `ELIGIBLE` | `SubmitReview` (`POST /v1/conversations/:id/review`) | Participant (`reviewerId in [buyerId, sellerId]`); `revieweeId` is counterparty (`reviewerId !== revieweeId`); (`conversation.dealStage === 'COMPLETED'` OR (`listing.status === 'SOLD'` AND verified activity: `acceptedOffer` OR `completedVisit` OR `>= 2` two-way messages)); `now() <= eligibleAnchorAt + 14 days`; no prior `Review` for `(conversationId, reviewerId)`; `rating in 1..5` | `PUBLISHED` | In single Tx: insert `Review`; atomically recompute `User.ratingAvg` and `User.ratingCount` from non-hidden `reviews` where `revieweeId = $target`; recompute `trustScore` | Domain: `ReviewSubmitted`; Queue: `notifications.push(REVIEW_RECEIVED)`; Analytics: `deal_review_submitted` | `VALIDATION_ERROR`, `FORBIDDEN`, `CONFLICT`, `INVALID_STATE_TRANSITION` |
| `PUBLISHED` | `EditReview` `[Proposed — §23]` | `reviewerId === actor.id`; `editCount === 0`; `now() <= createdAt + 48 hours`; `!isHidden` | `EDITED` | Update `rating`, `comment`, `tags`, `editedAt = now()`, `editCount = 1`; recompute reviewee `ratingAvg` | Domain: `ReviewEdited` | `FORBIDDEN`, `INVALID_STATE_TRANSITION` |
| `PUBLISHED` / `EDITED` | `ModerateHideReview` `[Proposed — §23]` | `MODERATOR`/`ADMIN` (proven harassment, profanity, or extortion) | `HIDDEN` | Set `isHidden = true`; recompute reviewee `ratingAvg` & `ratingCount` excluding hidden rows; insert `ModerationAction` | Domain: `ReviewHidden` | `FORBIDDEN`, `NOT_FOUND` |

### 13.4 Edge Cases & Invariants
- **Bidirectional Deal Verification:** Both buyer and seller can review each other once per completed `Conversation` (`@@unique([conversationId, reviewerId])`), preventing fake review farming on idle chats (`dealStage === 'ENQUIRY'` with `< 2` exchanged messages and non-sold listing is rejected with `409 INVALID_STATE_TRANSITION`).
- **Atomic Aggregate Recompute:** `ratingAvg` and `ratingCount` MUST be recalculated inside the same transaction via `SELECT COUNT(*), COALESCE(AVG(rating), 0) FROM reviews WHERE reviewee_id = $1 AND is_hidden = false` (not incremental float math) to prevent drift under concurrent reviews or moderation hides.

---

## 14. `BoostAndPaymentLifecycle` (`Boost`, `BoostStatus` & Payment Webhook)

### 14.1 Canonical Alignment
- **Canonical Enum (`00 §5`) & Model (`00 §6`):** `BoostPlan = BOOST_3D | BOOST_7D | TOP_7D`; `Boost` (`boosts` table).
- **`03 §3` Proposed Enum:** `BoostStatus = PENDING_PAYMENT | ACTIVE | EXPIRED | CANCELLED | REFUNDED`.
- **Payment Gateway Status (`[Proposed — §23]`):** `PaymentStatus = PENDING | PAID | FAILED | REFUNDED | EXPIRED` mapped on checkout order / `payment_webhook_events` (`04 §2.13`).
- **Phase:** `P2` (`00 D-17`, `04 §2.13`).

### 14.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT : "POST /v1/listings/:id/boost (Payment PENDING)"

    PENDING_PAYMENT --> ACTIVE : "HMAC webhook payment.captured (Payment PAID)"
    PENDING_PAYMENT --> FAILED : "Gateway payment.failed webhook [Proposed]"
    PENDING_PAYMENT --> EXPIRED : "Checkout TTL 30m elapsed without capture"

    ACTIVE --> EXPIRED : "endsAt <= now (72h or 168h elapsed)"
    ACTIVE --> CANCELLED : "Seller marks Listing SOLD or REMOVED"
    ACTIVE --> REFUNDED : "Moderator refund or gateway refund.processed"

    FAILED --> [*]
    EXPIRED --> [*]
    CANCELLED --> [*]
    REFUNDED --> [*]
```

### 14.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `CreateBoostCheckout` (`POST /v1/listings/:id/boost`) | `OWNER` (`ACTIVE`); `listing.status === 'ACTIVE'`; `listing.expiresAt > now() + 12h`; no overlapping `ACTIVE` boost of equal or higher tier; `Idempotency-Key` | `PENDING_PAYMENT` | Create gateway order (`providerOrderId`); insert `Boost(PENDING_PAYMENT, plan, amountInr, version=1)` | Domain: `BoostCheckoutStarted`; Analytics: `boost_checkout_started` | `FORBIDDEN`, `NOT_FOUND`, `INVALID_STATE_TRANSITION`, `CONFLICT`, `UPSTREAM_UNAVAILABLE` |
| `PENDING_PAYMENT` | `CapturePaymentWebhook` (`POST /v1/payments/webhook`, `payment.captured`) | `PAYMENT_GATEWAY` (timing-safe HMAC-SHA256 over raw body matches `PAYMENT_WEBHOOK_SECRET`); `eventId` not in `payment_webhook_events`; `Boost.version` matches | `ACTIVE` (Payment `PAID`) | In Tx: insert `PaymentWebhookEvent(eventId)`; if `listing.status === 'ACTIVE'`: CAS `Boost` `PENDING_PAYMENT -> ACTIVE` (`startsAt=now()`, `endsAt=now()+durationHours`, `version+1`), update `Listing.boostedUntil = endsAt`, `boostPlan = plan`; else if listing already `SOLD`/`REMOVED`: trigger immediate gateway refund + set `Boost.status = REFUNDED` | Domain: `BoostActivated`; Queue: `notifications.push(SYSTEM)`; Analytics: `boost_activated` | `UNAUTHORIZED`, `CONFLICT` (replay ignored `200 OK`) |
| `PENDING_PAYMENT` | `PaymentFailedOrAbandoned` (`payment.failed` or 30m checkout timeout) | `PAYMENT_GATEWAY` or `SYSTEM_WORKER` (`createdAt < now() - 30m`) | `FAILED` / `EXPIRED` (or `CANCELLED` if `BoostStatus` unchanged) | CAS `Boost` `PENDING_PAYMENT -> FAILED \| EXPIRED` (`version+1`) | Domain: `BoostCheckoutFailed` | `—` |
| `ACTIVE` | `ExpireBoostWindow` (hourly sweep or expiry check) | `SYSTEM_WORKER`; `endsAt <= now()` | `EXPIRED` | CAS `Boost` `ACTIVE -> EXPIRED`, `version+1`; clear `Listing.boostedUntil = null`, `boostPlan = null` (if no newer active boost) | Domain: `BoostExpired` | `—` |
| `ACTIVE` | `ListingSoldOrRemovedEarly` (Listing -> `SOLD` / `REMOVED`) | `OWNER` / `MODERATOR` / `SYSTEM_WORKER` | `CANCELLED` | CAS `Boost` `ACTIVE -> CANCELLED`, `version+1`; clear `Listing.boostedUntil = null`, `boostPlan = null` (**no automatic refund** on early voluntary `SOLD`) | Domain: `BoostTerminatedEarly` | `—` |
| `ACTIVE` | `PauseOrQuarantineInteraction` (Listing `PAUSED` or `PENDING_REVIEW`) | `OWNER` (pause) or `SYSTEM_WORKER` (`PENDING_REVIEW`) | `ACTIVE` (clock keeps ticking on seller `PAUSED`; eligible for credit/refund if `PENDING_REVIEW` false-positive > 24h) | `Listing` hidden from feed while `PAUSED`/`PENDING_REVIEW`; `Boost.endsAt` unchanged on user pause; moderator false-positive restore may extend `endsAt` or refund | Domain: `BoostSuspendedDuringReview` | `—` |
| `ACTIVE` | `RefundBoost` (`refund.processed` webhook or Admin refund) | `ADMIN` or `PAYMENT_GATEWAY` | `REFUNDED` | CAS `Boost` `ACTIVE -> REFUNDED`, `version+1`; clear `Listing.boostedUntil = null` | Domain: `BoostRefunded`; Queue: `notifications.push(SYSTEM)` | `FORBIDDEN`, `INVALID_STATE_TRANSITION` |

### 14.4 Edge Cases & Invariants
- **Paid While Listing Was Sold:** If a buyer triggers a race where the seller marks `SOLD` in the 3 seconds between Razorpay checkout submit and webhook arrival, the webhook transaction sees `listing.status !== 'ACTIVE'`, skips activating `boostedUntil`, and schedules an automated refund (`REFUNDED`) instead of silently taking money for a dead listing.
- **Screen Cap (`01 §13.3`):** Even when multiple listings in a viewport are `ACTIVE` boosted, search/map read queries cap promoted slots to `<= 2` per screen/page.

---

## 15. `RiskSignalAndReportLifecycle` (`ReportStatus` & `RiskSignal`)

### 15.1 Canonical Alignment
- **Canonical Enums (`00 §5`):**
  - `ReportTargetType = LISTING | USER | MESSAGE`
  - `ReportReason = SCAM | PROHIBITED_ITEM | WRONG_CATEGORY | DUPLICATE | MISLEADING | OFFENSIVE | ALREADY_SOLD | OTHER`
  - `ReportStatus = OPEN | IN_REVIEW | ACTIONED | DISMISSED` *(Note: `ACTIONED` and `DISMISSED` are canonical for `RESOLVED_ACTIONED` and `RESOLVED_DISMISSED`.)*
  - `RiskSignalType = DUPLICATE_PHOTO | PRICE_ANOMALY | NEW_ACCOUNT | RELIST_SPAM | PROHIBITED_CONTENT | CHAT_ADVANCE_PAYMENT | CHAT_PAYMENT_QR | CHAT_OFF_PLATFORM_LINK | CHAT_OTP_REQUEST | MASS_MESSAGING` *(plus `SUSPICIOUS_MCP_SCRAPING` `[Proposed — §23]`)*
  - `RiskLevel = LOW | MEDIUM | HIGH`

### 15.2 State Diagrams

```mermaid
stateDiagram-v2
    [*] --> OPEN : "POST /v1/reports (user files report)"

    OPEN --> IN_REVIEW : "Moderator claims queue item"
    OPEN --> ACTIONED : "Moderator takes enforcement action directly"
    OPEN --> DISMISSED : "Moderator dismisses invalid report"

    IN_REVIEW --> ACTIONED : "Moderator confirms violation + logs ModerationAction"
    IN_REVIEW --> DISMISSED : "Moderator clears target + resolves signals"

    ACTIONED --> [*]
    DISMISSED --> [*]
```

```mermaid
stateDiagram-v2
    [*] --> SIGNAL_OPEN : "RiskSignal inserted (resolvedAt = null)"

    SIGNAL_OPEN --> AUTO_QUARANTINED : "Aggregate score >= 80 or >= 3 high-sev reports"
    SIGNAL_OPEN --> SIGNAL_RESOLVED : "Moderator resolves via ModerationAction"
    AUTO_QUARANTINED --> SIGNAL_RESOLVED : "Moderator APPROVE / REJECT / REMOVE"

    SIGNAL_RESOLVED --> [*]
```

### 15.3 Transition Table

| Entity / From | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `Report`: `[*]` | `SubmitReport` (`POST /v1/reports`) | `USER` (`ACTIVE`); target exists; not reporting self/own listing; no prior report by same `reporterId` on `(targetType, targetId)` within `24h`; `RATE_REPORT` (`10/hr`) | `OPEN` | Insert `Report(OPEN)`; if `reason in ['SCAM','PROHIBITED_ITEM']`, also insert `RiskSignal(MEDIUM/HIGH)`; check threshold: `>= 3` unique verified reporters (`phoneVerified`) for `SCAM`/`PROHIBITED_ITEM` in `24h` -> auto-quarantine `Listing` to `PENDING_REVIEW` | Domain: `ReportSubmitted` (+ `RiskThresholdBreached` if `>= 3`); Socket: `listing:status_changed(PENDING_REVIEW)`; Analytics: `report_submitted` | `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED` |
| `Report`: `OPEN` | `ClaimReport` (Admin queue claim) | `MODERATOR` or `ADMIN` | `IN_REVIEW` | Set `status = IN_REVIEW`, `assignedToId = actor.id` | Domain: `ReportClaimed` | `FORBIDDEN`, `INVALID_STATE_TRANSITION` |
| `Report`: `OPEN` / `IN_REVIEW` | `ResolveReportActioned` (`POST /v1/admin/listings/:id/moderate` or user suspend) | `MODERATOR` or `ADMIN` | `ACTIONED` | Set `status = ACTIONED`, `resolvedAt = now()`; resolve linked open `RiskSignal`s (`resolvedAt = now()`); write `ModerationAction` | Domain: `ReportResolved`; Analytics: `moderation_action_taken` | `FORBIDDEN`, `INVALID_STATE_TRANSITION` |
| `Report`: `OPEN` / `IN_REVIEW` | `DismissReport` | `MODERATOR` or `ADMIN` | `DISMISSED` | Set `status = DISMISSED`, `resolvedAt = now()`; resolve open `RiskSignal`s; if listing was auto-quarantined (`PENDING_REVIEW`), restore `ACTIVE` via `ModerationAction(APPROVE)` | Domain: `ReportDismissed` | `FORBIDDEN`, `INVALID_STATE_TRANSITION` |
| `RiskSignal`: `[*]` | `ListingRiskScan` (`listing.risk_scan` worker) | `SYSTEM_WORKER`; evaluates `DUPLICATE_PHOTO` (`pHash` Hamming `<= 6`), `PRICE_ANOMALY` (`< 35%` median), `NEW_ACCOUNT` (`< 48h` + high risk), `RELIST_SPAM` (`>= 3` in `60d`), `PROHIBITED_CONTENT` | `SIGNAL_OPEN` or `AUTO_QUARANTINED` | Insert `RiskSignal(score, riskLevel, details)`; compute capped aggregate `Listing.riskScore` (`0..100`) and `riskLevel`; if `riskScore >= 80` and `listing.status === 'ACTIVE'` -> transition `Listing` to `PENDING_REVIEW` | Domain: `RiskSignalCreated` (+ `RiskThresholdBreached` if `>= 80`); Socket: `listing:status_changed(PENDING_REVIEW)`; Queue: `notifications.push(SYSTEM)`; Analytics: `risk_signal_triggered` | `—` |
| `RiskSignal`: `[*]` | `ChatRiskScan` (`chat.risk_scan` worker) | `SYSTEM_WORKER`; scans `Message` for `CHAT_ADVANCE_PAYMENT`, `CHAT_PAYMENT_QR`, `CHAT_OFF_PLATFORM_LINK`, `CHAT_OTP_REQUEST`, `MASS_MESSAGING` | `SIGNAL_OPEN` | Insert `RiskSignal`; update `Message.riskFlags`; insert non-blocking `Message(SYSTEM)` safety banner in conversation; if `MASS_MESSAGING` > threshold -> escalate user to moderation queue | Domain: `ChatScamSignalDetected`; Socket: `message:new` (`SYSTEM` warning); Queue: `notifications.push(SAFETY_ALERT)`; Analytics: `risk_signal_triggered`, `chat_warning_shown` | `—` |

### 15.4 Edge Cases & Invariants
- **Brigading Resistance:** Auto-quarantine from user reports requires `>= 3` **unique** `phoneVerified` reporters (not 3 reports from one user or unverified sockpuppets) within 24 hours.
- **Non-Blocking Chat Safety Nudges:** `chat.risk_scan` runs asynchronously (`< 500ms`) and injects a bilingual warning card (`SAFETY_ALERT` / `Message(SYSTEM)`) without delaying real-time message delivery, while logging `RiskSignal` for moderation if the sender triggers across multiple chats (`MASS_MESSAGING`).

---

## 16. `ModerationActionAndAppealLifecycle` (`ModerationAction` & Appeals)

### 16.1 Canonical Alignment
- **Canonical Enum (`00 §5`):** `ModerationActionType = APPROVE | REJECT | REMOVE | RESTORE | WARN_USER | SUSPEND_USER | UNSUSPEND_USER`.
- **Immutable Audit Model (`00 §6`):** `ModerationAction` (`moderation_actions` — append-only, `onDelete: Restrict` on `moderatorId`, preserved across `DELETE /v1/me`).
- **Appeal Model (`[Proposed — §23]`):** `ModerationAppeal` (`AppealStatus = SUBMITTED | IN_REVIEW | UPHELD | OVERTURNED`) implementing `01 §12.3` Enforcement Tiers 1–4.

### 16.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> ACTION_LOGGED : "Moderator executes APPROVE/REJECT/REMOVE/RESTORE/WARN/SUSPEND"

    ACTION_LOGGED --> APPEAL_WINDOW : "Target is REJECT / REMOVE / SUSPEND_USER (7d window)"
    ACTION_LOGGED --> FINAL_CLOSED : "APPROVE / RESTORE / UNSUSPEND or 7d appeal window expires"

    APPEAL_WINDOW --> APPEAL_SUBMITTED : "Affected user submits appeal within 7 days [Proposed]"
    APPEAL_SUBMITTED --> APPEAL_IN_REVIEW : "Senior Moderator / Admin picks up appeal"
    APPEAL_IN_REVIEW --> APPEAL_UPHELD : "Original decision upheld"
    APPEAL_IN_REVIEW --> APPEAL_OVERTURNED : "Decision overturned -> triggers RESTORE or UNSUSPEND_USER"

    APPEAL_UPHELD --> FINAL_CLOSED
    APPEAL_OVERTURNED --> FINAL_CLOSED
    FINAL_CLOSED --> [*]
```

### 16.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `ExecuteModerationAction` (`POST /v1/admin/listings/:id/moderate` or `/users/:id/suspend`) | `MODERATOR` or `ADMIN` (`ADMIN` mandatory for Tier 4 permanent ban overturn or targeting a `MODERATOR`); `reasonCode` non-empty | `ACTION_LOGGED` | Single Tx: insert immutable `ModerationAction`; apply target transition (`Listing`: `APPROVE`->`ACTIVE`, `REJECT`->`REJECTED`, `REMOVE`->`REMOVED`, `RESTORE`->`ACTIVE`/`DRAFT`; `User`: `WARN_USER`->notify, `SUSPEND_USER`->`SUSPENDED`, `UNSUSPEND_USER`->`ACTIVE`); resolve selected `Report`s (`ACTIONED`) & open `RiskSignal`s | Domain: `ModerationActionRecorded`; Socket: `listing:status_changed`; Queue: `notifications.push(LISTING_APPROVED \| LISTING_REJECTED \| SAFETY_ALERT \| SYSTEM)`; Analytics: `moderation_action_taken` | `FORBIDDEN`, `NOT_FOUND`, `INVALID_STATE_TRANSITION`, `VALIDATION_ERROR` |
| `APPEAL_WINDOW` | `SubmitAppeal` (`POST /v1/me/appeals` `[Proposed]`) | Affected `OWNER` (even if `UserStatus === 'SUSPENDED'`, allow appeal submission endpoint only); `now() <= moderationAction.createdAt + 7 days`; `actionType in ['REJECT','REMOVE','SUSPEND_USER']`; `<= 1` appeal per `ModerationAction` | `APPEAL_SUBMITTED` | Insert `ModerationAppeal(SUBMITTED, reasonText, evidenceMediaIds)` | Domain: `ModerationAppealSubmitted` | `FORBIDDEN`, `CONFLICT`, `INVALID_STATE_TRANSITION` |
| `APPEAL_SUBMITTED` | `ClaimAppeal` | Different `MODERATOR` (cannot review own action) or `ADMIN` | `APPEAL_IN_REVIEW` | Set `status = IN_REVIEW`, `reviewerId = actor.id` | Domain: `ModerationAppealClaimed` | `FORBIDDEN`, `INVALID_STATE_TRANSITION` |
| `APPEAL_IN_REVIEW` | `DecideAppealUpheld` | `MODERATOR`/`ADMIN` (`ADMIN` if Tier 4 ban) | `APPEAL_UPHELD` | Set `status = UPHELD`, `decidedAt = now()`, `decisionNote` | Domain: `ModerationAppealDecided`; Queue: `notifications.push(SYSTEM)` | `FORBIDDEN` |
| `APPEAL_IN_REVIEW` | `DecideAppealOverturned` | `MODERATOR`/`ADMIN` (`ADMIN` mandatory to overturn Tier 4 permanent ban) | `APPEAL_OVERTURNED` | Single Tx: set `ModerationAppeal.status = OVERTURNED`; execute inverse `ModerationAction` (`RESTORE` on listing or `UNSUSPEND_USER` on user); clear false-positive `RiskSignal` strikes | Domain: `ModerationAppealDecided`, `ModerationActionRecorded`; Queue: `notifications.push(LISTING_APPROVED \| SYSTEM)` | `FORBIDDEN` |

### 16.4 Edge Cases & Invariants
- **Four-Eyes Principle on Appeals:** A moderator CANNOT adjudicate an appeal against a `ModerationAction` where `moderationAction.moderatorId === actor.id` (`403 FORBIDDEN`).
- **Append-Only Audit Integrity:** Database triggers or permissions prevent `UPDATE`/`DELETE` on `moderation_actions`; corrections occur strictly by appending a counter-action (`RESTORE` / `UNSUSPEND_USER`).

---

## 17. `McpTokenAndOAuthClientLifecycle` (`ApiToken`, `McpClient` & OAuth 2.1)

### 17.1 Canonical Alignment
- **Canonical Enums (`00 §5`):** `TokenKind = PAT | OAUTH_ACCESS`; `McpScope = listings:read | market:read | account:read | listings:write | alerts:write | offers:write | chats:read | chats:write`.
- **Models (`00 §6` & `03 §3`):** `ApiToken` (`api_tokens`), `McpClient` (`mcp_clients`), `OAuthAuthorizationCode` (`oauth_authorization_codes`), `OAuthRefreshToken` (`oauth_refresh_tokens` `[Proposed in 03]`), `OAuthConsent` (`oauth_consents` `[Proposed in 03]`), `McpAuditLog` (`mcp_audit_logs`).
- **Quotas (`00 §14`):** Anonymous = `30 calls/hr/IP` (export disabled); Free (`PAT`/`OAuth`) = `600 calls/day`, export `<= 200 rows/call`, `2,000 rows/day`; Pro = `10,000 calls/day`, export `<= 1,000 rows/call`, `20,000 rows/day`.

### 17.2 State Diagrams

```mermaid
stateDiagram-v2
    [*] --> PAT_ACTIVE : "POST /v1/me/api-tokens (expires 7..365d)"

    PAT_ACTIVE --> PAT_ACTIVE : "MCP tool calls within scopes and daily quota"
    PAT_ACTIVE --> PAT_EXPIRED : "expiresAt <= now"
    PAT_ACTIVE --> PAT_REVOKED : "User or Admin revokes token"
    PAT_ACTIVE --> PAT_SUSPENDED_ABUSE : "Auto-suspended on SUSPICIOUS_MCP_SCRAPING"

    PAT_EXPIRED --> [*]
    PAT_REVOKED --> [*]
    PAT_SUSPENDED_ABUSE --> [*]
```

```mermaid
stateDiagram-v2
    [*] --> CLIENT_REGISTERED : "OAuth 2.1 Dynamic Client Registration (McpClient)"
    CLIENT_REGISTERED --> CONSENT_GRANTED : "User approves scopes + PKCE S256 -> AuthCode (5-10m)"
    CONSENT_GRANTED --> CODE_CONSUMED : "Token endpoint exchanges AuthCode -> OAUTH_ACCESS + RefreshToken"
    CONSENT_GRANTED --> CODE_EXPIRED : "AuthCode TTL elapsed"
    CODE_CONSUMED --> TOKEN_ROTATED : "OAuth refresh token rotation"
    TOKEN_ROTATED --> FAMILY_COMPROMISED : "AuthCode or OAuthRefreshToken replay detected"
    CODE_CONSUMED --> CLIENT_REVOKED : "DELETE /v1/me/mcp-clients/:id revokes consent + all tokens"
```

### 17.3 Transition Table

| Entity / From | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `ApiToken(PAT)`: `[*]` | `CreatePat` (`POST /v1/me/api-tokens`) | `USER` (`ACTIVE`); active PATs `< 10`; `expiresInDays in 7..365`; Phase 1 rejects write scopes (`listings:write`, `offers:write`, `chats:write`) unless `mcpWrites` flag enabled | `PAT_ACTIVE` | Generate `sx_pat_<prefix>_<32B>`; store `SHA-256(rawToken)` + `tokenPrefix` + `scopes[]` + `quotaTier`; return `rawToken` ONCE | Domain: `McpTokenCreated`; Analytics: `mcp_token_created` | `VALIDATION_ERROR`, `FORBIDDEN`, `QUOTA_EXCEEDED` |
| `ApiToken`: `ACTIVE` | `AuthorizeMcpCall` (`POST /mcp`) | Token hash exists (`revokedAt === null`, `expiresAt > now()`), `user.status === 'ACTIVE'`; required `McpScope` present in `token.scopes`; daily call & export quota under limit (`00 §14`) | `ACTIVE` | Update `lastUsedAt` (debounced); increment Redis daily quota `mcp:quota:{tokenId}:{utcDate}`; write `McpAuditLog` | Analytics: `mcp_tool_called` | `UNAUTHORIZED`, `TOKEN_EXPIRED`, `INSUFFICIENT_SCOPE`, `QUOTA_EXCEEDED` |
| `ApiToken`: `ACTIVE` | `RevokeToken` (`DELETE /v1/me/api-tokens/:id` or `/v1/admin/api-tokens/:id`) | `OWNER` or `MODERATOR`/`ADMIN` | `PAT_REVOKED` | Set `revokedAt = now()`; immediately `DEL auth:pat:{sha256}` from Redis | Domain: `McpTokenRevoked` | `FORBIDDEN`, `NOT_FOUND` |
| `ApiToken`: `ACTIVE` | `AutoSuspendScraping` (`mcp.audit_rollup` or real-time anomaly detector) | `SYSTEM_WORKER`: `SUSPICIOUS_MCP_SCRAPING` `[Proposed]` triggered (e.g., `> 3` daily quota exhaustions, sequential listing ID enumeration, or `>= 50` export bursts across rotating IPs) | `PAT_SUSPENDED_ABUSE` | Set `ApiToken.revokedAt = now()`; `DEL auth:pat:{sha256}`; insert `RiskSignal(SUSPICIOUS_MCP_SCRAPING, HIGH)` | Domain: `McpAbuseDetected`; Queue: `notifications.push(SAFETY_ALERT)` | `—` |
| `OAuthAuthCode`: `[*]` | `IssueAuthCode` (OAuth `/authorize`) | `USER` (`ACTIVE`); `McpClient.revokedAt === null`; `redirectUri` exact match in `McpClient.redirectUris`; `codeChallengeMethod === 'S256'` (`plain` forbidden); requested scopes subset of `allowedScopes` | `ISSUED` | Upsert `OAuthConsent(grantedScopes)`; insert `OAuthAuthorizationCode(codeHash, expiresAt = now()+5m)` | Domain: `McpOAuthAuthorized`; Analytics: `mcp_oauth_authorized` | `VALIDATION_ERROR`, `FORBIDDEN` |
| `OAuthAuthCode`: `ISSUED` | `ExchangeAuthCode` (OAuth `/token`) | Row locked `FOR UPDATE`; `consumedAt === null`; `expiresAt > now()`; `redirectUri` exact match; `SHA-256(codeVerifier) === codeChallenge` | `CONSUMED` | Set `consumedAt = now()`; issue `ApiToken(OAUTH_ACCESS, short TTL e.g. 1h)` + `OAuthRefreshToken(familyId, 30d)` | Domain: `McpOAuthTokenIssued` | `UNAUTHORIZED` |
| `OAuthAuthCode`: `CONSUMED` | `ReplayAuthCode` | Code presented again (`consumedAt !== null`) | `FAMILY_COMPROMISED` | Revoke all `ApiToken` and `OAuthRefreshToken` issued for `(userId, clientId)` | Domain: `TokenReuseDetected`; Queue: `notifications.push(SAFETY_ALERT)` | `UNAUTHORIZED` |
| `OAuthConsent` / `McpClient`: `GRANTED` | `RevokeMcpClient` (`DELETE /v1/me/mcp-clients/:id`) | `OWNER` | `REVOKED` | Set `revokedAt = now()` on `OAuthConsent`, `OAuthRefreshToken`, and `ApiToken` for `(userId, clientId)`; bust Redis `auth:pat:*` | Domain: `McpClientDisconnected` | `NOT_FOUND` |

### 17.4 Edge Cases & Invariants
- **Strict Redirect & PKCE S256:** `plain` PKCE and wildcard `redirect_uri` prefixes are unconditionally rejected (`400 VALIDATION_ERROR`).
- **Zero-Trust DB Isolation (`02 ADR-004`):** `mcp/` NEVER holds credentials or permissions to write directly to core tables; read tools strip `phoneE164`, `email`, exact `location`, and other users' chats.

---

## 18. `AgentActionLifecycle` (`AgentActionStatus` & HITL Guard)

### 18.1 Canonical Alignment
- **Canonical Enums (`00 §5`):**
  - `AgentActionStatus = PENDING | APPROVED | REJECTED | EXECUTING | EXECUTED | FAILED | EXPIRED`
  - `AgentActionKind = PUBLISH_LISTING | UPDATE_LISTING | MARK_SOLD | RENEW_LISTING | SEND_OFFER | ASK_QUESTION | SEND_MESSAGE`
- **Expiry (`00 §14`):** `24 hours` (`expiresAt = now() + 24h`), swept every `15 min` by `agent_actions.expire`.
- **Payload Digest Validation (`[Proposed — §23]`):** Every `AgentAction` targeting an existing listing or conversation captures a deterministic `payloadDigest` + `targetVersion` snapshot at creation time (e.g., SHA-256 of `{ listingId, status, priceInr, version }`) so stale actions are rejected safely if market/listing state changed before approval!

### 18.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> PENDING : "MCP approval-gated write tool creates AgentAction (24h TTL)"

    PENDING --> APPROVED : "User taps Approve (or MCP elicitation accept)"
    PENDING --> REJECTED : "User taps Reject or DELETE /v1/me"
    PENDING --> EXPIRED : "agent_actions.expire cron (expiresAt <= now)"

    APPROVED --> EXECUTING : "CAS lock acquired + target payloadDigest verified"
    APPROVED --> FAILED : "Target listing/price digest stale or state invalid"

    EXECUTING --> EXECUTED : "Domain command commits inside DB transaction"
    EXECUTING --> FAILED : "Domain guard throws (quota, sold, blocked, etc.)"

    REJECTED --> [*]
    EXPIRED --> [*]
    EXECUTED --> [*]
    FAILED --> [*]
```

### 18.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `CreatePendingAction` (`POST /internal/mcp/agent-actions`) | `MCP_CLIENT` w/ required write `McpScope`; `user.status === 'ACTIVE'`; target entity currently eligible (e.g., listing `ACTIVE` for `SEND_OFFER`, `DRAFT` for `PUBLISH_LISTING`); `mcpWrites` enabled (`P2`) | `PENDING` | Compute `payloadDigest` of target state (`listing.version`, `listing.priceInr`, `listing.status`); insert `AgentAction(PENDING, summaryEn/Ml, payloadJson, expiresAt=now()+24h, version=1)` | Domain: `AgentActionCreated`; Socket `/rt`: `agent_action:new` to `user:{userId}`; Queue: `notifications.push(AGENT_ACTION_PENDING)` (immediate); Analytics: `agent_action_created` | `APPROVAL_REQUIRED` (202 to MCP), `FORBIDDEN`, `INSUFFICIENT_SCOPE`, `INVALID_STATE_TRANSITION` |
| `PENDING` | `ApproveAndExecute` (`POST /v1/agent-actions/:id/approve` or MCP elicitation) | `OWNER` (`agentAction.userId === actor.id`); `actor.status === 'ACTIVE'`; `expiresAt > now()`; `version` matches; if `editedPayload` provided, passes Zod schema for `kind`; **Target Digest Check:** target entity's current `(status, priceInr, version)` still satisfies action preconditions (e.g., for `SEND_OFFER`, listing still `ACTIVE` and price hasn't *increased* above snapshot unless user acknowledged in `editedPayload`) | `APPROVED` -> `EXECUTING` -> `EXECUTED` (or `FAILED`) | **Phase A (Lock):** CAS `PENDING -> APPROVED -> EXECUTING` (`decidedAt=now(), version+1`). **Phase B (Execute):** Run pure `@sellox/domain` handler for `kind` (`publishListing`, `updateListing`, `markSold`, `renewListing`, `submitOffer`, `askQuestion`, `sendMessage`). **Phase C (Finalize):** On success -> `EXECUTED` (`resultJson`, `executedAt=now()`); on `DomainError` / stale digest -> `FAILED` (`errorText`) | Domain: `AgentActionApproved` + `AgentActionExecuted` (or `AgentActionFailed`) + inner entity event; Socket `/rt`: `agent_action:updated` + inner entity Socket events; Queue: `notifications.push(AGENT_ACTION_RESULT)`; Analytics: `agent_action_resolved` (`APPROVED`/`EDITED_APPROVED`) | `VALIDATION_ERROR`, `FORBIDDEN`, `NOT_FOUND`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `PENDING` | `RejectAction` (`POST /v1/agent-actions/:id/reject`) | `OWNER` (or `DELETE /v1/me`) | `REJECTED` | CAS `PENDING -> REJECTED`, `decidedAt=now()`, `version+1` | Domain: `AgentActionRejected`; Socket: `agent_action:updated`; Analytics: `agent_action_resolved` (`REJECTED`) | `FORBIDDEN`, `INVALID_STATE_TRANSITION`, `CONFLICT` |
| `PENDING` | `ExpireAction` (`agent_actions.expire` 15m cron) | `SYSTEM_WORKER`; `expiresAt <= now()` | `EXPIRED` | Batch CAS `WHERE status='PENDING' AND expires_at <= NOW()` -> `EXPIRED`, `version+1` | Domain: `AgentActionExpired`; Socket: `agent_action:updated`; Analytics: `agent_action_resolved` (`EXPIRED`) | `—` |

### 18.4 Per-`AgentActionKind` Stale-State Digest Rules

| `AgentActionKind` | Snapshot Captured in `payloadDigest` | Rejected with `FAILED` (`STALE_TARGET_STATE`) If… |
|---|---|---|
| `PUBLISH_LISTING` | `listing.status`, `listing.version`, `readyMediaCount` | Listing is no longer `DRAFT`, was deleted, or `version` changed externally |
| `UPDATE_LISTING` | `listing.status`, `listing.version`, `listing.priceInr` | Listing became `SOLD`/`REMOVED`, or seller edited listing manually after AI proposed update |
| `MARK_SOLD` | `listing.status`, `listing.version` | Listing is already `SOLD`, `REMOVED`, or `DRAFT` |
| `RENEW_LISTING` | `listing.status`, `listing.expiresAt` | Listing is `SOLD`/`REMOVED` or already renewed (`expiresAt` shifted forward) |
| `SEND_OFFER` | `listing.status`, `listing.priceInr`, `listing.negotiable` | Listing is no longer `ACTIVE`, `listing.priceInr` changed `> 0%`, or buyer already has a `PENDING` offer |
| `ASK_QUESTION` | `listing.status` | Listing is no longer `ACTIVE`/`RESERVED`, or seller blocked user |
| `SEND_MESSAGE` | `conversation.status`, `listing.status` | Conversation became `BLOCKED` or listing became `REMOVED` |

### 18.5 Edge Cases & Invariants
- **No Zombie `EXECUTING` State:** Because `APPROVED -> EXECUTING -> EXECUTED/FAILED` runs in a bounded database transaction (for local domain mutations) or recovers via stale `EXECUTING` watchdog (`updatedAt < now() - 60s` -> `FAILED`), an action never stalls indefinitely in `EXECUTING`.
- **Approve vs Expire Race:** CAS `WHERE id = $id AND status = 'PENDING' AND expires_at > NOW() AND version = $v` guarantees an action cannot both expire and execute simultaneously.

---

## 19. `ListingLocationPrivacyLifecycle` (`LocationPrecision` & Exact Reveal)

### 19.1 Canonical Alignment
- **Canonical Enum (`00 §5`):** `LocationPrecision = EXACT | APPROXIMATE` *(Alias note: `LocationVisibility` maps to `LocationPrecision`).*
- **Policy (`00 D-26`, `02 §6.2`, `03 §8`):** Every listing stores private `location` (`geography(Point, 4326)`) and public `publicLocation` (`geography(Point, 4326)`). Public endpoints (`/v1/map/*`, `/v1/search`, `/v1/listings/:id`, MCP tools) **ONLY** ever query/return `publicLocation`, `publicLat`, `publicLng`, and suppress `boundary` GeoJSON whenever `locationPrecision === 'APPROXIMATE'`.

### 19.2 State Diagram

```mermaid
stateDiagram-v2
    [*] --> APPROXIMATE : "Default precision (deterministic 250-600m HMAC fuzz)"
    [*] --> EXACT : "Seller explicitly opts EXACT (real_estate plots/commercial)"

    APPROXIMATE --> EXACT : "Seller opts EXACT on PATCH /v1/listings/:id"
    EXACT --> APPROXIMATE : "Seller reverts to APPROXIMATE (recompute fuzzed publicLocation)"

    APPROXIMATE --> APPROXIMATE : "Pin moved > 100m -> increment fuzzEpoch + re-fuzz"
    APPROXIMATE --> DEAL_EXACT_REVEALED : "Visit CONFIRMED at seller spot or explicit seller share"
    DEAL_EXACT_REVEALED --> APPROXIMATE : "Visit CANCELLED or Conversation BLOCKED"
```

### 19.3 Transition Table

| From State | Event / Trigger | Guards & Authorization | Target State | DB Mutations & Side Effects | Domain Event / Socket / Queue Emitted | Failure `ErrorCode` |
|---|---|---|---|---|---|---|
| `[*]` | `InitializeLocation` (`POST /v1/listings`) | `OWNER`; valid WGS84 `(-90..90, -180..180)`; `EXACT` allowed primarily for `real_estate.*` or explicit seller opt-in toggle | `APPROXIMATE` or `EXACT` | Store private `location`; if `APPROXIMATE`, run `computeSafePublicLocationSql` (`HMAC-SHA256(LOCATION_FUZZ_SECRET, listingId + ':' + fuzzEpoch)` -> `[250, 600) m` annulus inside district land polygon); if `EXACT`, `publicLocation = location` | Domain: `ListingLocationInitialized` | `VALIDATION_ERROR` |
| `APPROXIMATE` | `EnablePublicExactLocation` (`PATCH /v1/listings/:id`) | `OWNER`; explicit user confirmation (`locationPrecision = 'EXACT'`); `version` matches | `EXACT` | Set `locationPrecision = 'EXACT'`, `publicLocation = location`, `version+1` (DB trigger syncs `publicLat`/`publicLng`); expose `boundary` GeoJSON on `Q1`/`Q7`; bust cache `listing:pub:{id}` | Domain: `LocationPrecisionChanged`; Queue: `alerts.match` (if location-area match shifts) | `FORBIDDEN`, `CONFLICT` |
| `EXACT` | `RevertToApproximate` (`PATCH /v1/listings/:id`) | `OWNER`; `version` matches | `APPROXIMATE` | Increment `fuzzEpoch` (`[Proposed — §23]`); compute fresh fuzzed `publicLocation` (`250-600m`); set `locationPrecision = 'APPROXIMATE'`, `version+1`; hide `boundary` from public DTOs; bust cache | Domain: `LocationPrecisionChanged` | `FORBIDDEN`, `CONFLICT` |
| `APPROXIMATE` | `MoveLocationPin` (`PATCH /v1/listings/:id`) | `OWNER`; `version` matches | `APPROXIMATE` | Compute `moveDistM = ST_Distance(old.location, new.location)`. If `moveDistM > 100m`: increment `fuzzEpoch` so deterministic offset vector re-randomizes (prevents triangulation by moving exact pin slightly); recompute `publicLocation`. If `ACTIVE` and `moveDistM > 5000m`: check service boundary + enqueue `listing.risk_scan` + `alerts.match` | Domain: `ListingLocationMoved`; Queues: `listing.risk_scan`, `alerts.match` (if `> 5km`) | `VALIDATION_ERROR`, `FORBIDDEN`, `CONFLICT` |
| `APPROXIMATE` | `RevealExactForDeal` (`Visit` -> `CONFIRMED` w/ custom seller pin OR Seller taps "Share pickup location") | `Visit` reaches `CONFIRMED` where `!visit.safeMeetSpotId` (seller home/custom spot) OR explicit seller action on `Conversation` | `DEAL_EXACT_REVEALED` (scoped to 1 `Conversation` ONLY; public `Listing` remains `APPROXIMATE`!) | Set `Visit.exactLocationRevealed = true` / `Conversation.exactLocationRevealedToBuyer = true` `[Proposed — §23]`; return exact pickup coordinates exclusively inside authenticated `GET /v1/conversations/:id` for `(buyerId, sellerId)` | Domain: `DealLocationRevealed`; Socket `/rt`: `visit:updated` / `conversation:updated` | `FORBIDDEN`, `INVALID_STATE_TRANSITION` |
| `DEAL_EXACT_REVEALED` | `RevokeDealExactReveal` (`Visit` -> `CANCELLED`, `Listing` -> `SOLD`/`REMOVED`, or `Conversation` -> `BLOCKED`) | Participant / `MODERATOR` / `SYSTEM_WORKER` | `APPROXIMATE` | Clear `exactLocationRevealed = false` / `exactLocationRevealedToBuyer = false` | Domain: `DealLocationRevoked`; Socket `/rt`: `conversation:updated` | `—` |

### 19.4 Edge Cases & Invariants
- **Anti-Triangulation on Pin Moves:** Without `fuzzEpoch` rotation on significant pin moves (`> 100 m`), a constant `(r, theta)` offset vector for `listingId` would shift `public_location` identically to `location`. Incrementing `fuzzEpoch` on moves `> 100 m` guarantees a fresh pseudorandom offset vector inside `[250, 600) m` while keeping repeated reads at the same position 100% deterministic.
- **Boundary Polygon Suppression:** Real estate `boundary` polygons are NEVER projected in `Q1` (`map/listings`) or `Q7` (`listings/:id`) when `locationPrecision === 'APPROXIMATE'`, because polygon centroids trivially expose exact coordinates.
- **MCP Never Sees Deal-Scoped Exact Pins:** Even if a buyer has a `CONFIRMED` visit in `Conversation`, MCP tools (`get_listing`, `get_conversations`, `get_messages`) strip exact residential coordinates (`01 §5.6`).

---

## 20. Concurrency, Optimistic Locking & Distributed Saga Rules

### 20.1 Optimistic Locking Standard (`version Int @default(1)`)

Every state-bearing entity (`User`, `Listing`, `Conversation`, `Offer`, `Visit`, `AgentAction`, `Boost`, `Category`) carries `version Int @default(1)` (`03 §7.3`, `02 §6.4`). State transitions NEVER execute blind `prisma.*.update({ where: { id } })`; instead, they execute conditional Compare-And-Swap (`updateMany`):

```typescript
// Standard Prisma CAS helper inside $transaction
const { count } = await tx.offer.updateMany({
  where: {
    id: offer.id,
    version: expectedVersion,
    status: 'PENDING',
    expiresAt: { gt: now },
  },
  data: {
    status: 'ACCEPTED',
    respondedAt: now,
    version: { increment: 1 },
  },
});

if (count === 0) {
  throw new DomainError('INVALID_STATE_TRANSITION', 'Offer state changed concurrently');
}
```

### 20.2 Canonical Lock Ordering (Deadlock Prevention)

Whenever an ACID transaction locks multiple rows across tables (`SELECT ... FOR UPDATE` or `updateMany`), locks MUST be acquired in strict parent-to-child order:

1. `User` (`users`) — ordered by ascending `id` if two users locked (e.g. `Block`)
2. `Listing` (`listings`)
3. `Conversation` (`conversations`)
4. `Offer` / `Visit` / `Boost` / `AgentAction`
5. `Review` / `Report` / `ModerationAction`

> **Invariant:** A transaction must NEVER lock `Offer` first and `Listing` second if another transaction locks `Listing` first (e.g., `markSold`) and `Offer` second. Following `Listing -> Conversation -> Offer/Visit` eliminates AB-BA deadlocks completely.

### 20.3 Critical Race & Saga Specifications

| Scenario / Race Condition | Locking & Consistency Mechanism | Winner Behavior | Loser Behavior |
|---|---|---|---|
| **1. Double-Reserve / Two Offers Accepted Simultaneously** (`POST /v1/offers/:id/accept` for Offer A vs Offer B, or Accept vs `mark-sold`) | Transaction acquires `SELECT * FROM listings WHERE id = $1 FOR UPDATE` first; verifies `status = 'ACTIVE'`; CAS `Offer` `PENDING -> ACCEPTED`; CAS `Listing` `ACTIVE -> RESERVED` (`version + 1`); auto-declines all other `PENDING` offers on `listingId`; backed by DB partial unique index `uq_offers_one_accepted_per_listing` (`WHERE status = 'ACCEPTED'`) `[Proposed — §23]` | First transaction reserves listing (`RESERVED`) and accepts Offer A; competing Offer B becomes `DECLINED` | Second transaction reads `listing.status === 'RESERVED'` (or hits CAS `count === 0`) and returns `409 INVALID_STATE_TRANSITION` |
| **2. Offer Accept vs Withdraw / Expire Race** | Both `/accept`, `/withdraw`, and `offer.expire` worker match `WHERE id = $id AND version = $v AND status = 'PENDING'` | Exactly one mutation updates `status` and increments `version` | Loser sees `count === 0` and receives `409 INVALID_STATE_TRANSITION` (worker skips no-op) |
| **3. `AgentAction` Approve vs Approve vs Expire** | CAS `WHERE id = $id AND version = $v AND status = 'PENDING' AND expires_at > NOW()` transitions `PENDING -> APPROVED -> EXECUTING`, validates `payloadDigest`, then runs inner domain handler inside same DB tx (or bounded saga) | First approver executes inner domain mutation and marks `EXECUTED` (or `FAILED` if digest stale) | Duplicate tap or late expiry sweep hits `count === 0`; returns `409 INVALID_STATE_TRANSITION` |
| **4. Double-Boost / Payment Webhook Replay vs Early `SOLD`** | Durable `PaymentWebhookEvent` table (`eventId @id`) deduplicates gateway retries inside the Tx. Inside same Tx, lock `Listing` (`FOR UPDATE`) and `Boost` (`PENDING_PAYMENT -> ACTIVE`); if `listing.status !== 'ACTIVE'`, do NOT set `boostedUntil`, transition `Boost -> REFUNDED` and enqueue gateway refund | First webhook activates boost (`startsAt`, `endsAt`, `Listing.boostedUntil`) OR safely auto-refunds if item already sold | Replay webhook gets unique conflict on `eventId` and returns `200 OK { alreadyProcessed: true }` without double-extending `endsAt` |
| **5. Refresh Token Rotation Race / Replay Theft** | `POST /v1/auth/refresh` runs `SELECT * FROM refresh_tokens WHERE token_hash = $1 FOR UPDATE`. If `revoked_at IS NOT NULL`, immediately revokes all tokens with matching `family_id` | Legitimate client (serialized by Flutter single-flight `dio` lock) rotates cleanly | Any replayed/stolen token triggers family-wide revocation + `SAFETY_ALERT` + `401 UNAUTHORIZED` |
| **6. Listing Publish vs Concurrent Edit / Media Delete** | `DELETE /v1/media/:id` and `POST /v1/listings/:id/publish` lock parent `Listing` (`FOR UPDATE`), count `READY` images inside the Tx, and reject deleting the final photo of an `ACTIVE` listing | Atomic invariant: `ACTIVE`/`RESERVED` listing always has `>= 1` `READY` photo | Violating call rolls back and gets `409 INVALID_STATE_TRANSITION` |
| **7. Post-Commit Queue / Realtime Outbox & Reconciliation** | BullMQ jobs (`listing.embed`, `listing.risk_scan`, `alerts.match`, `notifications.push`) and Socket.IO `/rt` emits run **ONLY AFTER** the Prisma transaction commits, using deterministic `jobId` keys. Workers also run periodic reconciliation sweeps (un-embedded `ACTIVE` listings, unscanned `READY` media, stale `EXECUTING` agent actions `> 60s`) | Zero phantom jobs for rolled-back transactions; zero silent data loss on transient Redis blips | Stale `EXECUTING` actions recover to `FAILED`; missing embeddings/risk scans self-heal |
| **8. HTTP `Idempotency-Key` Dual-Tier Guard** | Hot path in Redis (`SET idem:{user}:{method}:{route}:{key} IN_PROGRESS NX PX 86400000`) backed by `idempotency_keys` PostgreSQL table (`03 §3`) for publish, offers, and boost payments. Checks `requestHash = SHA-256(canonicalBody)` | First call executes and saves `(statusCode, responseJson)`; exact retry replays cached response | Reusing same key with different payload throws `409 CONFLICT`; concurrent in-flight retry returns `409 CONFLICT` (`retry-after: 1s`) |

---

## 21. Canonical Domain Event Catalog

Every state machine transition returns typed `DomainEvent` records. Application services publish them post-commit to three downstream sinks:
- **Socket.IO `/rt` (`00 §9`):** Live UI updates (`user:{id}`, `conversation:{id}`).
- **BullMQ (`00 §10`, `04 §5`):** Asynchronous workers & push notifications.
- **`AnalyticsEvent` (`01 §10`):** Structured telemetry sink (`PA` PostHog/Amplitude, `PG` operational counters, `MON` Sentry/metrics).

| Domain Event | Publisher | Socket.IO `/rt` Emitted | BullMQ Queues Enqueued | `AnalyticsEvent` (`01 §10`) |
|---|---|---|---|---|
| `UserAccountCreated` | `api` (auth) | `—` | `notifications.push` (optional welcome) | `auth_login_succeeded` (`PA`, `PG`) |
| `UserSuspended` / `UserUnsuspended` | `api` (admin) / `workers` | Force disconnect `user:{id}` + `listing:status_changed(REMOVED)` | `notifications.push(SAFETY_ALERT \| SYSTEM)` | `moderation_action_taken` (`PG`, `MON`) |
| `UserAccountDeleted` | `api` (me) | Disconnect `user:{id}`, `conversation:updated(BLOCKED)` | `media.purge` | `—` |
| `SessionStarted` / `TokenReuseDetected` | `api` (auth) | Force disconnect `sid` sockets on reuse | `notifications.push(SAFETY_ALERT)` on reuse | `auth_login_succeeded` / `auth_login_failed` |
| `ListingDraftCreated` | `api` / `mcp` | `—` | `—` | `sell_started` (`PA`) |
| `ListingPublished` | `api` / `workers` | `listing:status_changed(ACTIVE)` | `listing.embed`, `listing.risk_scan`, `listing.price_eval`, `alerts.match` | `listing_published` (`PA`, `PG`) |
| `ListingHeldForReview` / `ListingQuarantined` | `api` / `workers` | `listing:status_changed(PENDING_REVIEW)` | `notifications.push(SYSTEM)` | `risk_signal_triggered` (`MON`, `PG`) |
| `ListingUpdated` | `api` | `—` | `listing.embed`, `listing.risk_scan`, `listing.price_eval` | `—` |
| `ListingPriceDropped` | `api` | `—` | `alerts.match` (`PRICE_DROP`) -> `notifications.push(PRICE_DROP)` | `—` |
| `ListingReserved` / `ListingReservationReleased` | `api` | `listing:status_changed(RESERVED \| ACTIVE)` | `—` | `listing_status_updated` (`PA`, `PG`) |
| `ListingMarkedSold` | `api` | `listing:status_changed(SOLD)`, `offer:updated`, `visit:updated` | `notifications.push(LISTING_SOLD_WATCHED)` | `listing_status_updated` (`PA`, `PG`) |
| `ListingExpired` / `ListingExpiringSoon` | `workers` (`listing.expire`) | `listing:status_changed(EXPIRED)` | `notifications.push(LISTING_EXPIRING \| LISTING_EXPIRED)` | `listing_status_updated` (`PA`, `PG`) |
| `ListingApproved` / `ListingRejected` | `api` (admin) | `listing:status_changed(ACTIVE \| REJECTED)` | `notifications.push(LISTING_APPROVED \| LISTING_REJECTED)` + `alerts.match` (on approve) | `moderation_action_taken` (`PG`, `MON`) |
| `ListingRenewed` / `ListingRemoved` / `ListingRestored` | `api` | `listing:status_changed` | `listing.risk_scan` (renew/restore) | `listing_status_updated` (`PA`, `PG`) |
| `MediaProcessed` / `MediaRejected` | `workers` (`media.process`) | `—` | `listing.risk_scan`, `listing.embed` (if listing `ACTIVE`) | `sell_media_uploaded` (`PA`, `MON`) |
| `QuestionAsked` / `QuestionAnswered` | `api` / `workers` | `—` | `notifications.push(SYSTEM)` | `listing_question_asked` / `listing_question_answered` |
| `AiDraftQueued` / `AiDraftReady` / `AiDraftApplied` | `api` / `workers` | `—` | `ai.listing_draft` | `sell_ai_draft_requested` / `sell_ai_draft_applied` |
| `OfferSubmitted` / `OfferCountered` | `api` | `offer:updated`, `message:new`, `conversation:updated` | `offer.expire` (+48h), `notifications.push(OFFER_RECEIVED \| OFFER_UPDATED)` | `offer_created` / `offer_responded` (`PA`, `PG`) |
| `OfferAccepted` / `OfferDeclined` / `OfferWithdrawn` / `OfferExpired` | `api` / `workers` | `offer:updated`, `conversation:updated`, `listing:status_changed` (on accept) | `notifications.push(OFFER_UPDATED)` | `offer_responded` (`PA`, `PG`) |
| `VisitProposed` / `VisitConfirmed` / `VisitRescheduled` / `VisitCancelled` / `VisitCompleted` / `VisitNoShow` | `api` | `visit:updated`, `message:new`, `conversation:updated` | `notifications.push(VISIT_REQUESTED \| VISIT_UPDATED \| VISIT_REMINDER)` | `visit_scheduled` / `visit_updated` (`PA`, `PG`) |
| `ConversationStarted` / `MessageSent` / `ConversationBlocked` | `api` | `conversation:updated`, `message:new`, `message:ack` | `chat.risk_scan`, `notifications.push(NEW_MESSAGE)` | `chat_started` / `chat_message_sent` / `user_blocked` |
| `WatchAdded` / `SavedSearchMatched` | `api` / `workers` | `notification:new` | `notifications.push(NEW_MATCH \| PRICE_DROP)` | `listing_watched` / `saved_search_created` |
| `VerificationVerified` / `VerificationRejected` | `api` | `—` | `notifications.push(SYSTEM)` | `—` |
| `ReviewSubmitted` | `api` | `—` | `notifications.push(REVIEW_RECEIVED)` | `deal_review_submitted` (`PA`, `PG`) |
| `BoostActivated` / `BoostRefunded` / `BoostExpired` | `api` / `workers` | `—` | `notifications.push(SYSTEM)` | `boost_checkout_started` / `boost_activated` |
| `ReportSubmitted` / `RiskSignalCreated` / `RiskThresholdBreached` | `api` / `workers` | `listing:status_changed(PENDING_REVIEW)` (on breach), `message:new` (chat warning) | `notifications.push(SAFETY_ALERT \| SYSTEM)` | `report_submitted` / `risk_signal_triggered` / `chat_warning_shown` |
| `ModerationActionRecorded` / `ModerationAppealSubmitted` | `api` | `listing:status_changed` | `notifications.push` | `moderation_action_taken` (`PG`, `MON`) |
| `McpTokenCreated` / `McpTokenRevoked` / `McpAbuseDetected` | `api` / `mcp` / `workers` | `—` | `notifications.push(SAFETY_ALERT)` (abuse) | `mcp_token_created` / `mcp_oauth_authorized` / `mcp_tool_called` |
| `AgentActionCreated` / `AgentActionApproved` / `AgentActionExecuted` / `AgentActionFailed` / `AgentActionRejected` / `AgentActionExpired` | `api` / `workers` | `agent_action:new`, `agent_action:updated` (+ inner entity events on `EXECUTED`) | `notifications.push(AGENT_ACTION_PENDING \| AGENT_ACTION_RESULT)` | `agent_action_created` / `agent_action_resolved` |
| `LocationPrecisionChanged` / `DealLocationRevealed` | `api` | `visit:updated` / `conversation:updated` | `alerts.match` (if moved `>5km`) | `—` |

---

## 22. `@sellox/domain` Package TypeScript Blueprint

### 22.1 Package Boundary & Zero-I/O Testability Rules (`02 §3`)
- **Workspace Dependencies:** `@sellox/config`, `@sellox/contracts`, `@sellox/db`, `@sellox/intelligence`.
- **Forbidden Imports:** `fastify`, `socket.io`, `bullmq`, `@modelcontextprotocol/sdk`, `next`, `ioredis`.
- **Zero-I/O Pure Core (`packages/domain/src/machines/*` & `guards/*`):**
  - Imports **ONLY** `@sellox/contracts` (enum literals, Zod types) and `@sellox/config` (canonical numeric constants from `00 §14` & Node `crypto` for deterministic HMAC/SHA-256).
  - **NEVER** accesses `Date.now()` directly (receives `ctx.now: Date`), `Math.random()`, `process.env`, Prisma, Redis, or HTTP.
  - Every state machine can be exhaustively unit-tested in `< 5 ms` via `vitest` with zero containers or mocks!
- **Port-Injected Application Services (`packages/domain/src/services/*`):**
  - Wrap pure transitions in `@sellox/db` transactions (`prisma.$transaction`), perform optimistic `version` CAS, and return `{ entity, domainEvents }` for `api/`, `workers/`, and `mcp/` to publish post-commit.

### 22.2 Package Layout

```text
packages/domain/
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts
    ├── errors/
    │   └── DomainError.ts           # Maps 1:1 to canonical ErrorCode (00 §8)
    ├── events/
    │   └── DomainEvent.ts           # Discriminated union of all §21 domain events
    ├── guards/
    │   ├── listingGuards.ts         # Schema validation, giveaway/real-estate rules, quotas, renew window
    │   ├── offerGuards.ts           # Self-accept, negotiation, 48h TTL, mutual exclusivity checks
    │   ├── agentDigest.ts           # Deterministic SHA-256 payloadDigest snapshot & verification
    │   ├── locationPrivacy.ts       # Pure HMAC-SHA256 polar vector + move distance check
    │   ├── reviewGuards.ts          # 14d window, single 48h edit, deal eligibility
    │   └── riskScoring.ts           # Price anomaly, relist velocity, chat scam regex/heuristics
    ├── machines/
    │   ├── types.ts                 # ActorContext, TransitionResult, StateMachineError
    │   ├── userMachine.ts           # UserStatus + verification level checks
    │   ├── authSessionMachine.ts    # RefreshTokenFamily reuse + OtpChallenge state machine
    │   ├── listingMachine.ts        # Full ListingStatus state machine
    │   ├── mediaMachine.ts          # MediaStatus + GC eligibility
    │   ├── questionMachine.ts       # ListingQuestion Q&A machine
    │   ├── aiDraftMachine.ts        # AiJobStatus + draft resolution
    │   ├── offerMachine.ts          # OfferStatus + counter chains + accept reservation plan
    │   ├── visitMachine.ts          # VisitStatus + turn-taking proposer + reminder plan
    │   ├── conversationMachine.ts   # ConversationStatus + DealStage coupling + block rules
    │   ├── alertMachine.ts          # Watch price-drop delta + SavedSearch + quiet hours scheduler
    │   ├── verificationMachine.ts   # VerificationStatus across PHONE/EMAIL/GOVT_ID/DEALER_GST
    │   ├── reviewMachine.ts         # Review eligibility + rating recomputation plan
    │   ├── boostMachine.ts          # BoostStatus + early-sold/pause interaction
    │   ├── moderationMachine.ts     # ReportStatus + RiskSignal quarantine + Appeal machine
    │   ├── mcpAuthMachine.ts        # PAT + OAuth 2.1 + scraping abuse suspension
    │   ├── agentActionMachine.ts    # AgentActionStatus + digest verification
    │   └── locationPrivacyMachine.ts# LocationPrecision + deal-scoped exact reveal
    ├── services/                    # Prisma-transactional orchestrators invoking pure machines
    │   ├── listingService.ts
    │   ├── offerService.ts
    │   ├── visitService.ts
    │   └── agentActionService.ts
    └── __tests__/                   # Pure Vitest unit tests (0 Postgres, 0 Redis)
```

### 22.3 Error Classes & Core Types (`errors/DomainError.ts` & `machines/types.ts`)

```typescript
// packages/domain/src/errors/DomainError.ts
import type { ErrorCode } from '@sellox/contracts';

export const ERROR_HTTP_STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  OTP_INVALID: 400,
  OTP_EXPIRED: 400,
  UNAUTHORIZED: 401,
  TOKEN_EXPIRED: 401,
  FORBIDDEN: 403,
  INSUFFICIENT_SCOPE: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  LISTING_NOT_EDITABLE: 409,
  INVALID_STATE_TRANSITION: 409,
  OFFER_NOT_ALLOWED: 409,
  APPROVAL_REQUIRED: 202,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  RATE_LIMITED: 429,
  QUOTA_EXCEEDED: 429,
  OTP_TOO_MANY_ATTEMPTS: 429,
  UPSTREAM_UNAVAILABLE: 503,
  INTERNAL_ERROR: 500,
};

export interface ErrorDetail {
  field?: string;
  issue: string;
  message: string;
}

export class DomainError extends Error {
  public readonly code: ErrorCode;
  public readonly httpStatus: number;
  public readonly messageKey: string;
  public readonly details?: ErrorDetail[];

  constructor(
    code: ErrorCode,
    message: string,
    options?: { messageKey?: string; details?: ErrorDetail[] },
  ) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.httpStatus = ERROR_HTTP_STATUS[code];
    this.messageKey = options?.messageKey ?? `errors.${code.toLowerCase()}`;
    this.details = options?.details;
  }
}
```

```typescript
// packages/domain/src/machines/types.ts
import type { UserRole, UserStatus } from '@sellox/contracts';

export interface ActorContext {
  kind: 'USER' | 'MODERATOR' | 'ADMIN' | 'SYSTEM_WORKER' | 'PAYMENT_GATEWAY' | 'MCP_CLIENT';
  userId?: string;
  role?: UserRole;
  userStatus?: UserStatus;
  phoneVerified?: boolean;
  isPro?: boolean;
  accountCreatedAt?: Date;
}

export interface TransitionContext {
  now: Date;
  actor: ActorContext;
}

export interface TransitionResult<TState, TEvent = unknown, TSideEffect = unknown> {
  nextState: TState;
  events: TEvent[];
  sideEffects: TSideEffect[];
}

export function assertActiveUser(actor: ActorContext): asserts actor is ActorContext & { userId: string } {
  if (!actor.userId || actor.userStatus !== 'ACTIVE') {
    throw new DomainError('FORBIDDEN', 'Active user account required');
  }
}
```

### 22.4 Pure Machine Signatures & Reference Implementations

```typescript
// packages/domain/src/machines/listingMachine.ts
import type { ListingStatus, ListingType, ItemCondition, LocationPrecision } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError';
import { assertActiveUser, type TransitionContext, type TransitionResult } from './types';

export interface ListingSnapshot {
  id: string;
  sellerId: string;
  modeKey: string;
  categoryKey: string;
  listingType: ListingType;
  status: ListingStatus; // + optional 'PAUSED' [Proposed]
  priceInr: number;
  negotiable: boolean;
  condition: ItemCondition | null;
  locationPrecision: LocationPrecision;
  attributes: Record<string, unknown>;
  readyImageCount: number;
  publishedAt: Date | null;
  expiresAt: Date | null;
  riskScore: number;
  version: number;
}

export interface PublishQuotaSnapshot {
  activeListingsCount: number;
  activeListingsLimit: number; // 20 Free | 200 Pro
  publishesInLast24h: number;
  inServiceBoundary: boolean;
  schemaValid: boolean;
  requiresMandatoryReview: boolean; // e.g., pets mode or pre-publish riskScore >= 80
}

export type ListingCommand =
  | { type: 'PUBLISH'; quota: PublishQuotaSnapshot }
  | { type: 'EDIT'; priceInr?: number; attributesValid: boolean; locationMovedM?: number }
  | { type: 'MARK_SOLD'; buyerConversationId?: string; soldPriceInr?: number }
  | { type: 'RESERVE'; hours: number }
  | { type: 'RELEASE_RESERVATION' }
  | { type: 'RENEW'; activeListingsCount: number; activeListingsLimit: number }
  | { type: 'PAUSE' }   // [Proposed]
  | { type: 'RESUME'; activeListingsCount: number; activeListingsLimit: number }
  | { type: 'AUTO_QUARANTINE'; reason: string; riskScore: number }
  | { type: 'MODERATE'; action: 'APPROVE' | 'REJECT' | 'REMOVE' | 'RESTORE'; reasonCode: string }
  | { type: 'EXPIRE' }
  | { type: 'DELETE' };

export function isListingEditable(status: ListingStatus): boolean {
  return status !== 'SOLD' && status !== 'REMOVED';
}

export function transitionListing(
  listing: ListingSnapshot,
  cmd: ListingCommand,
  ctx: TransitionContext,
): TransitionResult<ListingSnapshot> {
  const validityDays = listing.modeKey === 'real_estate' ? 60 : 30;
  const validityMs = validityDays * 86_400_000;

  switch (cmd.type) {
    case 'PUBLISH': {
      assertActiveUser(ctx.actor);
      if (listing.sellerId !== ctx.actor.userId) {
        throw new DomainError('FORBIDDEN', 'Only listing owner can publish');
      }
      if (listing.status !== 'DRAFT') {
        throw new DomainError('INVALID_STATE_TRANSITION', `Cannot publish from ${listing.status}`);
      }
      if (!ctx.actor.phoneVerified) {
        throw new DomainError('FORBIDDEN', 'Phone verification required before publishing');
      }
      if (!cmd.quota.schemaValid || listing.readyImageCount < 1) {
        throw new DomainError(
          listing.readyImageCount < 1 ? 'INVALID_STATE_TRANSITION' : 'VALIDATION_ERROR',
          'Listing requires valid category attributes and at least 1 READY image',
        );
      }
      if (!cmd.quota.inServiceBoundary) {
        throw new DomainError('FORBIDDEN', 'Sell-Ox is not yet available in this area');
      }
      if (cmd.quota.activeListingsCount >= cmd.quota.activeListingsLimit) {
        throw new DomainError('QUOTA_EXCEEDED', 'Active listing limit reached');
      }
      const isNewAccount =
        ctx.actor.accountCreatedAt && ctx.now.getTime() - ctx.actor.accountCreatedAt.getTime() < 86_400_000;
      if (isNewAccount && cmd.quota.publishesInLast24h >= 3) {
        throw new DomainError('QUOTA_EXCEEDED', 'New account limit: max 3 listings in first 24 hours');
      }

      const targetStatus: ListingStatus = cmd.quota.requiresMandatoryReview ? 'PENDING_REVIEW' : 'ACTIVE';
      const expiresAt = new Date(ctx.now.getTime() + validityMs);

      return {
        nextState: {
          ...listing,
          status: targetStatus,
          publishedAt: listing.publishedAt ?? ctx.now,
          expiresAt,
          version: listing.version + 1,
        },
        events: [{ type: targetStatus === 'ACTIVE' ? 'ListingPublished' : 'ListingHeldForReview', listingId: listing.id }],
        sideEffects: targetStatus === 'ACTIVE'
          ? [{ kind: 'ENQUEUE', queue: 'listing.embed' }, { kind: 'ENQUEUE', queue: 'listing.risk_scan' }, { kind: 'ENQUEUE', queue: 'alerts.match' }]
          : [{ kind: 'ENQUEUE', queue: 'listing.risk_scan' }],
      };
    }

    case 'EDIT': {
      assertActiveUser(ctx.actor);
      if (listing.sellerId !== ctx.actor.userId) {
        throw new DomainError('FORBIDDEN', 'Only listing owner can edit');
      }
      if (!isListingEditable(listing.status)) {
        throw new DomainError('LISTING_NOT_EDITABLE', `Listings in ${listing.status} cannot be edited`);
      }
      if (!cmd.attributesValid) {
        throw new DomainError('VALIDATION_ERROR', 'Invalid category attributes');
      }
      if (listing.listingType === 'GIVEAWAY' && cmd.priceInr !== undefined && cmd.priceInr !== 0) {
        throw new DomainError('VALIDATION_ERROR', 'Giveaway listings must have priceInr = 0');
      }

      const nextStatus: ListingStatus = listing.status === 'REJECTED' ? 'DRAFT' : listing.status;
      const oldPrice = listing.priceInr;
      const newPrice = cmd.priceInr ?? oldPrice;
      const priceDroppedPct = oldPrice > 0 && newPrice < oldPrice ? (oldPrice - newPrice) / oldPrice : 0;

      const events: unknown[] = [{ type: 'ListingUpdated', listingId: listing.id }];
      const sideEffects: unknown[] = [];
      if (nextStatus === 'ACTIVE') {
        sideEffects.push({ kind: 'ENQUEUE', queue: 'listing.embed' }, { kind: 'ENQUEUE', queue: 'listing.risk_scan' });
        if (priceDroppedPct >= 0.05) {
          events.push({ type: 'ListingPriceDropped', listingId: listing.id, oldPriceInr: oldPrice, newPriceInr: newPrice });
          sideEffects.push({ kind: 'ENQUEUE', queue: 'alerts.match', event: 'PRICE_DROP' });
        }
      }

      return {
        nextState: { ...listing, status: nextStatus, priceInr: newPrice, version: listing.version + 1 },
        events,
        sideEffects,
      };
    }

    case 'MARK_SOLD': {
      assertActiveUser(ctx.actor);
      if (listing.sellerId !== ctx.actor.userId) {
        throw new DomainError('FORBIDDEN', 'Only listing owner can mark sold');
      }
      if (listing.status !== 'ACTIVE' && listing.status !== 'RESERVED') {
        throw new DomainError('INVALID_STATE_TRANSITION', `Cannot mark sold from ${listing.status}`);
      }
      return {
        nextState: { ...listing, status: 'SOLD', version: listing.version + 1 },
        events: [{ type: 'ListingMarkedSold', listingId: listing.id, buyerConversationId: cmd.buyerConversationId }],
        sideEffects: [
          { kind: 'DECLINE_OPEN_OFFERS', listingId: listing.id },
          { kind: 'CANCEL_OPEN_VISITS', listingId: listing.id },
          { kind: 'TERMINATE_ACTIVE_BOOST', listingId: listing.id },
          { kind: 'NOTIFY_WATCHERS_SOLD', listingId: listing.id },
        ],
      };
    }

    case 'RENEW': {
      assertActiveUser(ctx.actor);
      if (listing.sellerId !== ctx.actor.userId) {
        throw new DomainError('FORBIDDEN', 'Only owner can renew');
      }
      const within7Days = listing.expiresAt ? listing.expiresAt.getTime() - ctx.now.getTime() <= 7 * 86_400_000 : false;
      if (listing.status !== 'EXPIRED' && !(listing.status === 'ACTIVE' && within7Days)) {
        throw new DomainError('INVALID_STATE_TRANSITION', 'Listing not eligible for renewal yet');
      }
      if (listing.status === 'EXPIRED' && cmd.activeListingsCount >= cmd.activeListingsLimit) {
        throw new DomainError('QUOTA_EXCEEDED', 'Active listing quota exceeded');
      }
      const anchorMs = Math.max(ctx.now.getTime(), listing.expiresAt?.getTime() ?? ctx.now.getTime());
      return {
        nextState: {
          ...listing,
          status: 'ACTIVE',
          expiresAt: new Date(anchorMs + validityMs),
          version: listing.version + 1,
        },
        events: [{ type: 'ListingRenewed', listingId: listing.id }],
        sideEffects: [{ kind: 'ENQUEUE', queue: 'listing.risk_scan' }],
      };
    }

    // RESERVE, RELEASE_RESERVATION, PAUSE, RESUME, AUTO_QUARANTINE, MODERATE, EXPIRE, DELETE follow same pure pattern
    default:
      throw new DomainError('INVALID_STATE_TRANSITION', 'Unsupported command');
  }
}
```

```typescript
// packages/domain/src/machines/offerMachine.ts
import type { OfferStatus, ListingStatus, ListingType, ConversationStatus } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError';
import { assertActiveUser, type TransitionContext, type TransitionResult } from './types';

export interface OfferSnapshot {
  id: string;
  conversationId: string;
  listingId: string;
  senderId: string;
  amountInr: number;
  status: OfferStatus;
  expiresAt: Date;
  version: number;
}

export interface OfferTargetContext {
  listingStatus: ListingStatus;
  listingType: ListingType;
  listingNegotiable: boolean;
  listingSellerId: string;
  conversationStatus: ConversationStatus;
  buyerId: string;
  sellerId: string;
  hasAcceptedOfferOnListing: boolean;
}

export function transitionOfferAccept(
  offer: OfferSnapshot,
  target: OfferTargetContext,
  ctx: TransitionContext,
): TransitionResult<OfferSnapshot> {
  assertActiveUser(ctx.actor);
  const actorId = ctx.actor.userId;

  if (actorId !== target.buyerId && actorId !== target.sellerId) {
    throw new DomainError('FORBIDDEN', 'Only conversation participants can respond to offers');
  }
  if (actorId === offer.senderId) {
    throw new DomainError('FORBIDDEN', 'Offer sender cannot self-accept');
  }
  if (target.conversationStatus !== 'OPEN') {
    throw new DomainError('INVALID_STATE_TRANSITION', 'Conversation is not open');
  }
  if (offer.status !== 'PENDING' || offer.expiresAt <= ctx.now) {
    throw new DomainError('INVALID_STATE_TRANSITION', 'Offer is no longer pending or has expired');
  }
  if (target.listingStatus !== 'ACTIVE' || target.hasAcceptedOfferOnListing) {
    throw new DomainError('INVALID_STATE_TRANSITION', 'Listing is no longer available to reserve');
  }

  return {
    nextState: { ...offer, status: 'ACCEPTED', version: offer.version + 1 },
    events: [
      { type: 'OfferAccepted', offerId: offer.id, listingId: offer.listingId, conversationId: offer.conversationId },
      { type: 'ListingReserved', listingId: offer.listingId, acceptedOfferId: offer.id },
    ],
    sideEffects: [
      { kind: 'RESERVE_LISTING', listingId: offer.listingId },
      { kind: 'SET_DEAL_STAGE', conversationId: offer.conversationId, dealStage: 'AGREED' },
      { kind: 'AUTO_DECLINE_COMPETING_OFFERS', listingId: offer.listingId, exceptOfferId: offer.id },
    ],
  };
}
```

```typescript
// packages/domain/src/guards/agentDigest.ts & machines/agentActionMachine.ts
import crypto from 'node:crypto';
import type { AgentActionKind, AgentActionStatus, ListingStatus } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError';
import { assertActiveUser, type TransitionContext, type TransitionResult } from '../machines/types';

export interface TargetStateDigestInput {
  kind: AgentActionKind;
  listingId?: string;
  listingStatus?: ListingStatus;
  listingPriceInr?: number;
  listingVersion?: number;
  conversationStatus?: string;
}

export function computeTargetPayloadDigest(input: TargetStateDigestInput): string {
  const canonical = JSON.stringify({
    kind: input.kind,
    listingId: input.listingId ?? null,
    listingStatus: input.listingStatus ?? null,
    listingPriceInr: input.listingPriceInr ?? null,
    listingVersion: input.listingVersion ?? null,
    conversationStatus: input.conversationStatus ?? null,
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

export interface AgentActionSnapshot {
  id: string;
  userId: string;
  kind: AgentActionKind;
  status: AgentActionStatus;
  payloadDigest: string;
  expiresAt: Date;
  version: number;
}

export function validateAndStartAgentExecution(
  action: AgentActionSnapshot,
  currentTarget: TargetStateDigestInput,
  ctx: TransitionContext,
): TransitionResult<AgentActionSnapshot> {
  assertActiveUser(ctx.actor);
  if (action.userId !== ctx.actor.userId) {
    throw new DomainError('FORBIDDEN', 'Only action owner can approve');
  }
  if (action.status !== 'PENDING') {
    throw new DomainError('INVALID_STATE_TRANSITION', `Cannot approve action in ${action.status}`);
  }
  if (action.expiresAt <= ctx.now) {
    throw new DomainError('INVALID_STATE_TRANSITION', 'Agent action has expired');
  }

  const currentDigest = computeTargetPayloadDigest(currentTarget);
  if (currentDigest !== action.payloadDigest) {
    return {
      nextState: { ...action, status: 'FAILED', version: action.version + 1 },
      events: [{ type: 'AgentActionFailed', actionId: action.id, reason: 'STALE_TARGET_STATE' }],
      sideEffects: [{ kind: 'PERSIST_FAILURE', errorText: 'Target listing or price changed since AI proposal' }],
    };
  }

  return {
    nextState: { ...action, status: 'EXECUTING', version: action.version + 1 },
    events: [{ type: 'AgentActionApproved', actionId: action.id }],
    sideEffects: [{ kind: 'RUN_AGENT_COMMAND', actionId: action.id, kindName: action.kind }],
  };
}
```

### 22.5 Zero-I/O Unit Test Pattern (`vitest`)

```typescript
// packages/domain/src/__tests__/offerMachine.test.ts
import { describe, expect, it } from 'vitest';
import { transitionOfferAccept } from '../machines/offerMachine';
import { DomainError } from '../errors/DomainError';

describe('offerMachine — zero I/O invariants', () => {
  const now = new Date('2026-12-13T12:00:00.000Z');

  it('rejects self-acceptance with FORBIDDEN', () => {
    expect(() =>
      transitionOfferAccept(
        {
          id: 'off-1',
          conversationId: 'conv-1',
          listingId: 'lst-1',
          senderId: 'buyer-1',
          amountInr: 48000,
          status: 'PENDING',
          expiresAt: new Date('2026-12-14T12:00:00.000Z'),
          version: 1,
        },
        {
          listingStatus: 'ACTIVE',
          listingType: 'SALE',
          listingNegotiable: true,
          listingSellerId: 'seller-1',
          conversationStatus: 'OPEN',
          buyerId: 'buyer-1',
          sellerId: 'seller-1',
          hasAcceptedOfferOnListing: false,
        },
        { now, actor: { kind: 'USER', userId: 'buyer-1', userStatus: 'ACTIVE' } },
      ),
    ).toThrowError(DomainError);
  });

  it('blocks second offer acceptance when listing is already RESERVED', () => {
    expect(() =>
      transitionOfferAccept(
        {
          id: 'off-2',
          conversationId: 'conv-2',
          listingId: 'lst-1',
          senderId: 'buyer-2',
          amountInr: 50000,
          status: 'PENDING',
          expiresAt: new Date('2026-12-14T12:00:00.000Z'),
          version: 1,
        },
        {
          listingStatus: 'RESERVED',
          listingType: 'SALE',
          listingNegotiable: true,
          listingSellerId: 'seller-1',
          conversationStatus: 'OPEN',
          buyerId: 'buyer-2',
          sellerId: 'seller-1',
          hasAcceptedOfferOnListing: true,
        },
        { now, actor: { kind: 'USER', userId: 'seller-1', userStatus: 'ACTIVE' } },
      ),
    ).toThrowError(/INVALID_STATE_TRANSITION|no longer available/);
  });
});
```

---

## 23. Proposed Contract Changes

Per [00_FOUNDATION_DECISIONS.md §15](./00_FOUNDATION_DECISIONS.md#15-amendment-process), all status enums, fields, models, constraints, and events referenced by these lifecycles that extend or clarify `00_FOUNDATION_DECISIONS.md` v1.0 (`§5`–`§10`) are isolated below for Lead Architect reconciliation:

| # | Target in `00` | Proposed Addition / Clarification | Canonical Baseline in `00 v1.0` | Rationale |
|---|---|---|---|---|
| **LCC-01** | `§5 UserStatus` | Clarify permanent ban representation: either add `BANNED` or formalize `SUSPENDED` + `suspendedUntil = null` (`01 §12.3` Tier 4). | `ACTIVE \| SUSPENDED \| DELETED` | Distinguishes reversible 7–30d suspensions from permanent fraud bans in UI/appeals. |
| **LCC-02** | `§5 ListingStatus` | Add `PAUSED` (already proposed in `04 §8`); document `ARCHIVED` as owner non-deleted archive or mapped to `REMOVED`. | `DRAFT \| PENDING_REVIEW \| ACTIVE \| RESERVED \| SOLD \| EXPIRED \| REMOVED \| REJECTED` | Reversible seller pause without losing active `expiresAt` or resetting to `DRAFT`. |
| **LCC-03** | `§5 MediaStatus` | Confirm `UPLOADING` covers presigned (`PRESIGNED`) and `PROCESSING` begins upon `complete` + `HeadObject` (`UPLOADED`). | `UPLOADING \| PROCESSING \| READY \| FAILED \| REJECTED` | Avoids unnecessary extra DB states while documenting conceptual upload stages. |
| **LCC-04** | `§5 OfferStatus` & `Listing` | Add partial unique index `uq_offers_one_accepted_per_listing` on `offers(listing_id)` (via denormalized `listing_id` or trigger) + `Listing.reservedOfferId` / `reservedUntil`. | `OfferStatus = PENDING \| COUNTERED \| ACCEPTED \| DECLINED \| WITHDRAWN \| EXPIRED` | Enforces hardware-level mutual exclusivity so at most 1 offer per listing can be `ACCEPTED`; also documents `DECLINED` = `REJECTED`. |
| **LCC-05** | `§5 VisitStatus` & `Visit` | Note `PROPOSED` = `REQUESTED`; add `Visit.exactLocationRevealed` & `Conversation.exactLocationRevealedToBuyer` (`Boolean @default(false)`). | `VisitStatus = PROPOSED \| CONFIRMED \| RESCHEDULED \| CANCELLED \| COMPLETED \| NO_SHOW` | Enables per-deal exact pickup pin reveal upon `CONFIRMED` visit without exposing public listing `location`. |
| **LCC-06** | `§5 ConversationStatus` | Clarify `CLOSED` maps to `ARCHIVED` when listing `SOLD`/`EXPIRED`, or add `CLOSED`; add per-user `buyerMuted` / `sellerMuted` flags on `Conversation`. | `OPEN \| ARCHIVED \| BLOCKED` | Allows muting push alerts without blocking deal state. |
| **LCC-07** | `§5 VerificationType` / `Status` | Add `DEALER_GST` to `VerificationType` (note `PHONE` = `PHONE_OTP`); optionally add `NONE` / `EXPIRED` to `VerificationStatus` (or derive `NONE` from missing row & `EXPIRED` from `expiresAt <= now()`). | `VerificationType = PHONE \| EMAIL \| GOVT_ID`; `VerificationStatus = PENDING \| VERIFIED \| REJECTED` | Supports dealer verification progression (§1, §12) and periodic KYC expiry. |
| **LCC-08** | `§5 RiskSignalType` | Add `SUSPICIOUS_MCP_SCRAPING` (`HIGH` risk level) + note `ReportStatus.ACTIONED`/`DISMISSED` correspond to `RESOLVED_ACTIONED`/`RESOLVED_DISMISSED`. | 10 `RiskSignalType` values (`00 §5`) | Enables automated PAT/OAuth token suspension on scraping abuse (§17). |
| **LCC-09** | `§5 AiJobStatus` / `AiJob` | Add `draftResolution` (`PENDING \| APPLIED \| DISCARDED \| EXPIRED`) and `appliedListingId` on `AiJob` (keeping `AiJobStatus` pure for worker execution). | `AiJobStatus = QUEUED \| RUNNING \| SUCCEEDED \| FAILED` | Tracks whether `SUCCEEDED` (`READY`) AI drafts were `APPLIED` or `DISCARDED` by the seller (§6). |
| **LCC-10** | `§6 ListingQuestion` | Optional `QuestionStatus` (`OPEN \| ANSWERED \| HIDDEN \| REMOVED`) on `ListingQuestion` (currently derived from `answer`, `isPublic`, `isHidden`). | `ListingQuestion` model (`00 §6`) | Clarifies public Q&A lifecycle & Phase 3 auto-answer state (§5). |
| **LCC-11** | `§6 Review` | Add `editedAt`, `editCount Int @default(0)`, `isHidden Boolean @default(false)` on `Review`. | `Review` (`03 §3`) | Supports 14-day review window, single 48h edit window, and moderator hide w/ rating recompute (§13). |
| **LCC-12** | `§5`/`§6` Boost & Payments | Reconcile `03` `BoostStatus` (`PENDING_PAYMENT \| ACTIVE \| EXPIRED \| CANCELLED \| REFUNDED`) with `PaymentStatus` (`PENDING \| PAID \| FAILED \| REFUNDED \| EXPIRED`) + `PaymentWebhookEvent` table. | `BoostPlan` + `Boost` (`00 §5`–`§6`) | Guarantees payment webhook idempotency & explicit checkout failure/refund state tracking (§14). |
| **LCC-13** | `§6 ModerationAppeal` | Add `ModerationAppeal` model (`AppealStatus = SUBMITTED \| IN_REVIEW \| UPHELD \| OVERTURNED`) linked to `ModerationAction`. | `ModerationAction` (`00 §6`) | Supports 7-day appeals workflow with 4-eyes reviewer check (`01 §12.3`, §16). |
| **LCC-14** | `§6 AgentAction` | Add `payloadDigest String` (SHA-256) and `targetVersion Int?` on `AgentAction` (alongside `version` from `03 §10`). | `AgentAction` (`00 §5`–`§6`) | Prevents approving stale AI actions after listing price/status changes (§18). |
| **LCC-15** | `§6 Listing` | Add `fuzzEpoch Int @default(1)` on `Listing` (`fuzz_epoch`). | `Listing` (`00 §6`) | Rotates deterministic `[250, 600) m` fuzz vector when `location` moves `> 100 m` or reverts `EXACT -> APPROXIMATE` (§19). |
| **LCC-16** | `§6 RefreshToken` / `OtpChallenge` | Formalize `RefreshTokenState` (`ACTIVE \| ROTATED \| REVOKED \| REUSE_COMPROMISED \| EXPIRED`) & `OtpChallengeStatus` (`ACTIVE \| CONSUMED \| LOCKED \| EXPIRED \| SUPERSEDED`) as domain state types (derived from DB timestamps/counters). | `RefreshToken`, `OtpChallenge` (`00 §6`) | Standardized auth state machine terminology across `api/` and `@sellox/domain` (§2). |
| **LCC-17** | `§10` BullMQ Queues | Align with `04 §8` additions (`media.gc`, `listing.price_eval`, `offer.expire`, `mcp.audit_rollup`) plus `media.purge` (`03 §8.4`) and delayed `visit.reminder` (or `notifications.push` delayed job). | 11 canonical queues (`00 §10`) | Covers every async sweep and delayed reminder in §§4, 7, 8, 11, 14, 17. |
| **LCC-18** | `§6` / `01 §10` `AnalyticsEvent` | Clarify `AnalyticsEvent` sink contract: operational counters aggregate into `PG` (`listing_stats_daily`, `mcp_audit_logs`), product funnel events emit to `PA` via async telemetry pipeline (`01 §10.1`). | `01 §10` taxonomy | Prevents ambiguity over whether a `analytics_events` Postgres table is needed vs `PA` + `PG` rollups. |
