# Sell-Ox — Architecture & Contract Decision Ledger (`DECISIONS.md`)

> **Baseline Authority:** [../00_FOUNDATION_DECISIONS.md](../00_FOUNDATION_DECISIONS.md) (**v1.0**, dated `2026-12-13`)  
> **Amendment Governance:** Per [00 §15](../00_FOUNDATION_DECISIONS.md#15-amendment-process), implementing agents **never** invent or silently alter canonical identifiers. All contract extensions or ambiguities are recorded here for Lead/Architect resolution and reflected into `00_FOUNDATION_DECISIONS.md` v1.1 before dependent WPs run.  
> **Documentation Coverage Note:** This ledger consolidates every `Proposed Contract Changes` section across all specification documents **`01` through `14`** (`01 §18`, `02 §9`, `03 §10`, `04 §8`, `05 §11`, `06 §9`, `07 §11`, `08 §14`, `09 §13`, `10 §23`, `11 §11`, `12 §10`, `13 §9`, `14 §9`).

---

## 1. Seed Baseline Summary (`00_FOUNDATION_DECISIONS.md` v1.0)

| Baseline Block | Reference | Locked Decisions Summary |
|---|---|---|
| **Core Stack & Identity** | `00 §1 (D-01..D-28)` | Separate Sell-Ox identity (Phone OTP + Google); TS Node 22 LTS + Fastify 5 + Zod; Prisma 6 + Neon PG16 (`postgis`, `vector`, `pg_trgm`, `unaccent`, `citext`); Upstash Redis + BullMQ; Cloudflare R2 / MinIO + `sharp`; Socket.IO `/rt`; Flutter + Riverpod 2 + `go_router` + `dio` + `flutter_map` + `freezed`; Next.js 15 Admin (P3); Render Singapore hosting; pnpm + Turborepo. |
| **Domain Invariants** | `00 §1 (D-20..D-26)` | 15m JWT + 30d rotating opaque refresh tokens w/ family reuse revocation; integer whole INR rupees (`Int`, zero paise); WGS84 SRID 4326 (`metres`); UTC storage / `Asia/Kolkata` display; bilingual `en` + `ml` from day one; deterministic `250–600 m` location fuzzing (`APPROXIMATE` default); read-only MCP in P1 (`D-13`, `D-14`). |
| **Canonical Contracts** | `00 §3–§14` | Root monorepo layout & ports (`api` 4100, `mcp` 4200, `admin` 4300, PG 5433, Redis 6380, MinIO 9000/9001); 6 MVP modes + 5 P3 modes; 36 MVP leaf categories; canonical enums, models, `/v1` routes, error codes, `/rt` events, 11 BullMQ queues, 33 MCP tools / 4 resources / 5 prompts, Flutter routes, env vars, and quotas. |

---

## 2. Pre-`W0` Cross-Document Reconciliations (Resolve Before Kickoff!)

The items below reflect **direct conflicts or ambiguities surfaced across specs `01`–`12`** that must be decided by the Lead/Architect Agent prior to `W0` / `W1` / `W3` execution:

| ID | Topic & Conflicting Specs | Options | Recommended Resolution | Blocks WPs | Status |
|---|---|---|---|---|---|
| **`REC-01`** | **Full Image Variant Resolution:** `00 §10` specifies `full 1600` (`1600px`), whereas `04 §3.2`/`§8` & `07 §1.2` specify `full_1440.webp` (`1440px` longest edge). | A) Adopt `full_1440.webp` (`04`/`07`) saving ~20% R2 egress.<br>B) Keep `1600px` (`00 §10`). | **Recommend A (`full_1440.webp`)**, parameterized in `@sellox/config` constants; update `00 §10` in v1.1. | `P1-WRK-02`, `P1-QA-03` | `OPEN_PRE_W0` |
| **`REC-02`** | **Saved Search Quota Cap:** `04 §2.8`, `05 §5.5`, `10 §10` specify `25 Free / 100 Pro`, whereas `09 §8` (`Page 8`) & `09 §13 #1` cite `10 Free / 50 Pro`. | A) Standardize on `25 Free / 100 Pro`.<br>B) Standardize on `10 Free / 50 Pro`. | **Recommend A (`25 Free / 100 Pro`)** in `00 §14`; Flutter `/me/alerts` dynamically reads `GET /v1/me.quotas.savedSearchesLimit` either way. | `P0-CNTR-01`, `P1-API-06`, `P1-DOM-01` | `OPEN_PRE_W0` |
| **`REC-03`** | **Email & Govt-ID Verification Endpoints:** `01 §18 (PCC-02)` proposes `/v1/me/verifications*`, whereas `04 §2.9`/`§8`, `07 §11 #6`, `09 §10` use `POST /v1/verification/email/{request,verify}` & `POST /v1/verification/govt-id` (plus `GET /v1/me/verifications`). | A) Adopt `04 §2.9` (`/v1/verification/*` + `GET /v1/me/verifications`).<br>B) Consolidate under `/v1/me/verifications`. | **Recommend A (`04 §2.9`)**, already aligned across `04`, `07`, `09`, `12` (`J-21`); amend `00 §7` in v1.1. | `P1-CNTR-01`, `P1-API-08`, `P1-APP-06` | `OPEN_PRE_W0` |
| **`REC-04`** | **Primary Domain & Mobile Bundle IDs (`01 §17 OQ-1`):** `00 §1 D-18` & `00 §12` list `sellox.app`, `app.sellox.android`, `app.sellox.ios` "(to confirm)"; `07 §11 #3` notes `sellox.app` vs `sellox.in`. | Confirm canonical primary universal-link domain (`sellox.app` vs `sellox.in`) and Android/iOS IDs. | **Recommend `sellox.app`** as canonical primary universal-link host (+ optional `sellox.in` secondary in associated-domains) and `app.sellox.android` / `app.sellox.ios`. | `P0-APP-01`, `P0-APP-04`, `P1-INFRA-01` | `OPEN_PRE_W0` |
| **`REC-05`** | **Reversible Listing Pause (`ListingStatus.PAUSED`):** `04 §8`, `09 §13 #4`, `10 §23 LCC-02` propose adding `PAUSED` + `POST /v1/listings/:id/pause` vs reusing `DRAFT`/`REMOVED`. | A) Add `PAUSED` to `ListingStatus` (`00 §5`) + `POST /v1/listings/:id/pause`.<br>B) Omit `PAUSED` in MVP. | **Recommend A** — prevents paused listings from losing `expiresAt` or confusing Seller Dashboard `DRAFT` tabs (`09 §6`). | `P0-CNTR-02`, `P0-DB-01`, `P0-DOM-02` | `OPEN_PRE_W0` |
| **`REC-06`** | **Canonical `openapi.json` Output Path:** `02 §3` references `packages/contracts/dist/openapi.json`, whereas `04 §7`, `07 §6`, and `12 §4` reference `packages/contracts/openapi.json`. | Standardize on single path checked into git. | **Recommend `packages/contracts/openapi.json`** (root of `packages/contracts/`), avoiding committing files inside git-ignored `dist/`. | `P0-CNTR-04`, `P0-INFRA-04`, `P1-CNTR-02` | `OPEN_PRE_W0` |

---

## 3. Consolidated `Proposed Contract Changes` Catalog (`01`–`14`)

Every extension to `00_FOUNDATION_DECISIONS.md` v1.0 surfaced during specification (`01`–`14`) is grouped below by target section in `00` for batch Architect sign-off (`00_FOUNDATION_DECISIONS.md` **v1.1**):

| Ledger ID | Source Spec(s) | Target in `00` | Proposed Addition / Clarification | Target Phase | Architect Decision |
|---|---|---|---|---|---|
| **`PCC-03-Layout`** | `12 §10 #5`, `13 §9 OPS-05`, `14 §9 #1–#3` | `00 §3` (Repo Layout) | Add private workspace `packages/test-helpers` (`@sellox/test-helpers`); formalize `infra/docker/{docker-compose.yml,docker-compose.test.yml,postgres/}`; standardize `docs/execution/{STATUS.md,DECISIONS.md,HANDOFFS/*}`; formalize `routes/*_routes.dart` & `arb/fragments/*` + `tooling/scripts/merge-arb.py`; adopt unified `packages/contracts/openapi.json` (`REC-06`). | `P0` | `PENDING_REVIEW` |
| **`PCC-04-Rules`** | `01 §18 PCC-03`, `07 §11 #4` | `00 §4.3`, `04 §1.7` | Formalize first-class validation rules (`GIVEAWAY => priceInr=0`, `RENT => real_estate` in P1, `real_estate => condition=null`) + optional `CategoryFieldDef.visibleWhen`. | `P0–P1` | `PENDING_REVIEW` |
| **`PCC-04-P3Modes`** | `01 §8.3`, `01 §18 PCC-04` | `00 §4.2–4.3` | Define canonical Phase 3 category keys & attributes for `fashion`, `hobbies`, `pets`, `commercial`, `free`. | `P3` | `DEFERRED_TO_P3_PREP` |
| **`PCC-05-Enums`** | `03 §10.1`, `04 §8`, `05 §11 #5`, `06 §9 #1`, `09 §13 #4`, `10 §23`, `11 §11` | `00 §5` (Enums) | Add enums `DevicePlatform`, `QuotaTier`, `BoostStatus`, `PaymentStatus`, `IdempotencyStatus`, `AppealStatus`; add `ListingStatus.PAUSED` (`REC-05`), `VerificationType.DEALER_GST`, `RiskSignalType.{SUSPICIOUS_MCP_SCRAPING, HIGH_REPORT_VELOCITY, COORDINATED_ABUSE}`; keep `PriceVerdict` 4-tier in API (5-tier UI mapping in `06 §9`); clarify `McpScope` `@map("listings:read")`, `UserStatus` Tier 4 (`suspendedUntil=null`), `RefreshTokenState`/`OtpChallengeStatus`. | `P0–P3` | `PENDING_REVIEW` |
| **`PCC-06-Models`** | `02 §9 #4`, `03 §10.1–10.2`, `05 §11 #2`, `10 §23`, `11 §11` | `00 §6` (Entities) | Add tables: `PriceValuation`, `MarketSegmentStat`, `OAuthRefreshToken`, `OAuthConsent`, `IdempotencyKey`, `PaymentWebhookEvent`, `ModerationAppeal`, `BannedIdentityHash`, `UserConsentRecord`, `GrievanceTicket`. Add `version Int @default(1)` across state-bearing tables; `Listing.{publicLat, publicLng, boundaryAreaCent, searchTsv, boostedUntil, boostPlan, fuzzEpoch, reservedOfferId, reservedUntil, deletedAt}`; `ListingMedia.phashBand0..3`; `User.{quotaTier, alertPrefs, privacyPrefs, quietHours, deletedAt}`; `Conversation.{buyerLastReadAt, sellerLastReadAt, buyerUnreadCount, sellerUnreadCount, buyerMuted, sellerMuted, exactLocationRevealedToBuyer}`; `AgentAction.{payloadDigest, targetVersion, errorText}`; `AiJob.{draftResolution, appliedListingId}`; `Review.{editedAt, editCount, isHidden}`; `Visit.exactLocationRevealed`; `uq_offers_one_accepted_per_listing`. | `P0–P3` | `PENDING_REVIEW` |
| **`PCC-07-Routes`** | `01 §18`, `02 §9`, `04 §8`, `05 §11`, `08 §14`, `09 §13`, `11 §11`, `13 §9 OPS-04` | `00 §7` (API Surface) | Add root probes `GET /readyz`, `/healthz`, token-gated `GET /metrics`; add `/internal/mcp/*` bridge routes; add `GET /v1/feed`, `GET /v1/listings/compare`, `GET /v1/listings/:id/analytics`, `POST /v1/listings/:id/pause`, `POST /v1/listings/batch-draft` (P3), `POST /v1/ai/chat`, `POST /v1/verification/email/{request,verify}`, `POST /v1/verification/govt-id`, `GET /v1/me/blocks`, `GET /v1/me/mcp-status`, `GET /v1/me/boosts`, `POST /v1/me/export` (+ `/:jobId`), `POST/GET /v1/me/appeals`, `POST/GET /v1/grievances`, `POST /v1/me/api-tokens/revoke-all`, `PATCH /v1/me/mcp-clients/:id` (P3); formalize P1+P3 concrete `/v1/admin/*` routes (`queue`, `moderate`, `suspend`, `metrics`, `appeals`, `localities`, `categories/schema`, `mcp-usage`, `api-tokens/:id`). *(Optional P2: `GET /v1/search/suggestions`.)* | `P1–P3` | `PENDING_REVIEW` |
| **`PCC-08-Conventions`** | `04 §8`, `08 §14 #3`, `09 §13 #1` | `00 §8`, `00 §14` | Add optional headers `X-Device-Id`, `X-App-Version`, `X-Client-Platform`, `Retry-After`; envelope fields `meta.cursor`, `meta.totalApprox`, `error.localizedMessage`; align Explore radius slider `1..50 km` (`08 §14 #3`); resolve Saved Search cap (`REC-02`). | `P0–P1` | `PENDING_REVIEW` |
| **`PCC-09-Realtime`** | `04 §8`, `07 §11 #6` | `00 §9` (Socket.IO) | Add client events `read:ack`, `presence:ping`, `auth:refresh` and server event `message:ack` on `/rt`. | `P1` | `PENDING_REVIEW` |
| **`PCC-10-Queues`** | `04 §8`, `10 §23 LCC-17`, `11 §11` | `00 §10` (Queues) | Add queues `media.gc`, `media.purge`, `listing.price_eval`, `offer.expire`, `mcp.audit_rollup`, `dpdp.export`, plus delayed `visit.reminder` (`notifications.push` / dedicated queue); resolve `full_1440.webp` vs `1600` (`REC-01`). | `P1–P3` | `PENDING_REVIEW` |
| **`PCC-11-MCP`** | `01 §18 PCC-05`, `05 §11 #3–4` | `00 §11` (MCP) | Allow `account:read` (alongside `alerts:write`) for `list_saved_searches` & `sellox://me/saved-searches`; optionally add `sellox://modes` & `sellox://localities` in P2; add P3 `send_message` tool + batch `create_listing_draft` (`<= 50`). | `P2–P3` | `PENDING_REVIEW` |
| **`PCC-12-Flutter`** | `07 §11 #1–2`, `08 §14 #1`, `09 §13 #2` | `00 §12` (Flutter) | Add routes `/splash`, `/login/otp`, `/search/image`, `/assistant`; register redirect aliases (`/auth/login`, `/auth/otp`, `/deals/agent-actions`, `/me/notifications`, `/me/connect-ai`); add feature folders `features/assistant/`, `features/verification/`; standardize generated DTO dirs `core/api/generated/` + `core/api/models/`. | `P0–P2` | `PENDING_REVIEW` |
| **`PCC-13-Env`** | `02 §9`, `03 §10.3`, `07 §11`, `11 §11`, `12 §10`, `13 §9 OPS-01..03` | `00 §13` (Env Vars) | Add `LOCATION_FUZZ_SECRET`, `IDENTITY_BAN_PEPPER`, `GRIEVANCE_OFFICER_NAME`, `GRIEVANCE_OFFICER_EMAIL`, `GEMINI_{TEXT,VISION,EMBED,IMAGE_EMBED}_MODEL`, `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_SERVICE_NAME`; add operational toggles/infra vars `FEATURE_MCP_WRITES`, `OAUTH_ENABLED`, `CORS_ALLOWED_ORIGINS`, `S3_FORCE_PATH_STYLE`, `MAP_DARK_TILE_URL`, `DB_POOL_LIMIT`, `JWT_ACCESS_SECRET_PREVIOUS`, `METRICS_AUTH_TOKEN`; standardize `--dart-define-from-file` keys in `app/env/*.json`; add test/non-prod harness vars `OTP_BYPASS_TEST_CODE`, `FCM_MODE`, `MOCK_AI_FAULT`, `PAYMENT_PROVIDER=mock`; mandate Redis `noeviction`. | `P0–P2` | `PENDING_REVIEW` |
| **`PCC-15-Gate`** | `14 §9 #4`, `15 §1` | `00 §15` (Amendment Rule) | Authorize Pre-`W0` / `W0` Architect ratification of `00_FOUNDATION_DECISIONS.md v1.1` resolving `REC-01`..`REC-06` and approved `PCC-*` items cleanly before `W1` begins. | `P0` | `PENDING_REVIEW` |
| **`PCC-16-Analytics`** | `01 §18 PCC-06`, `10 §23 LCC-18`, `08 §14 #5` | `00 §16` (New) | Adopt `01 §10` snake_case analytics event names into `@sellox/contracts`; clarify dual sink (`PG` operational rollups + `PA` funnel telemetry); adopt `J-DISC-01..12` & `J-01..22` QA journey IDs. | `P0–P1` | `PENDING_REVIEW` |

---

## 4. Execution-Time Decision Log

Record runtime decisions made during `W0`–`W12` below using consecutive `DEC-NNN` IDs.

| Decision ID | Date | Wave / WP | Decision Summary | Rationale | Impacted WPs / Specs | Owner |
|---|---|---|---|---|---|---|
| **`DEC-000`** | `2026-12-13` | `Pre-W0` | Baseline v1.0 contract (`00_FOUNDATION_DECISIONS.md`) and 157-WP breakdown (`15_WORK_BREAKDOWN.md`) approved as execution baseline. | Aligns all greenfield implementing agents prior to `W0` kickoff. | All `W0`–`W12` WPs | Lead / Architect |
| **`DEC-001`** | `2026-12-13` | `Pre-W0` | Ratified `00_FOUNDATION_DECISIONS.md v1.1`: resolved `REC-01` (`full_1440.webp`), `REC-02` (`25 Free / 100 Pro` saved searches), `REC-03` (`/v1/verification/*` + `GET /v1/me/verifications`), `REC-04` (`sellox.app`, `app.sellox.android`, `app.sellox.ios`), `REC-05` (`ListingStatus.PAUSED`), `REC-06` (`packages/contracts/openapi.json`), approved `PCC-*` (`P0`–`P2`), and parameterized local Docker host ports (`SELLOX_PG_PORT=5436`, `SELLOX_REDIS_PORT=6382`, `SELLOX_MINIO_PORT=9020`, `SELLOX_MINIO_CONSOLE_PORT=9021`; test `5437`/`6383`/`9022`/`9023`) to avoid colliding with existing containers occupying `5433`/`6380`/`9000` on the dev workstation. | Zero ambiguity and zero host port conflicts from Wave `W0` onward. | All `W0`–`W12` WPs | Lead / Architect |
| **`DEC-002`** | `2027-01-01` | `Post-P4` / `OPS` | Add the staff-only Listing Import Portal: tables `listing_import_{batches,items,events}`, routes `/v1/admin/imports*`, admin page `/imports`. Listings enter only with the seller's agreement; no crawling of Facebook, OLX or other third-party sites, and `DISALLOWED_THIRD_PARTY_DOMAINS` is unchanged. | The product owner asked for batch import with validation and undo, filled by scraping Facebook Marketplace. Meta's terms forbid that, and copied ads have no reachable seller. Spec: [`16_LISTING_IMPORT_PORTAL.md`](../16_LISTING_IMPORT_PORTAL.md). | `00 §6`, `00 §7`, `09 §12.4` | Approved by product owner |

### Template for New Execution-Time Decisions

```markdown
### DEC-NNN — <Short Title>
- **Date:** YYYY-MM-DD
- **Wave / WP:** W<k> / P<phase>-<AREA>-<NN>
- **Context:** What ambiguity, blocker, or trade-off arose during implementation?
- **Decision:** Exact canonical choice made (including exact enum/route/env/file changes).
- **Contract Amendment Required?:** Yes (`00_FOUNDATION_DECISIONS.md` bumped to v1.x) / No
- **Impacted WPs Notified:** List downstream WPs updated in `STATUS.md`.
- **Owner:** Architect Agent / Product Owner
```
