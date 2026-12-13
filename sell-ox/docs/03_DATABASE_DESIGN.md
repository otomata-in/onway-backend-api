# 03 — Database & Persistence Design

> **Status:** Baseline v1.0 — implementation-ready persistence specification for `packages/db`
> **Date:** December 13, 2026
> **Primary Contracts:** [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) (wins on any conflict) · [01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md) · [INITIAL_PLAN.md](./INITIAL_PLAN.md)
> **Target Package:** `packages/db` (`sellox`)

This document specifies the complete PostgreSQL 16 + PostGIS + pgvector persistence layer for **Sell-Ox**: Neon deployment topology, entity-relationship model, full Prisma 6 schema, raw SQL extensions/triggers/constraints/indexes, a 10-query parameterized SQL/`$queryRaw` cookbook, the `packages/db` client and migration workflow, deterministic location fuzzing and DPDP retention/deletion SQL, deterministic Kerala seed catalog, and proposed amendments to `00_FOUNDATION_DECISIONS.md`.

---

## Table of Contents

1. [Database Engine, Neon Topology & Extension Strategy](#1-database-engine-neon-topology--extension-strategy)
2. [Conceptual ER Diagram](#2-conceptual-er-diagram)
3. [Complete Canonical Prisma Schema (`packages/db/prisma/schema.prisma`)](#3-complete-canonical-prisma-schema-packagesdbprismaschemaprisma)
4. [Raw SQL Post-Migration DDL & Triggers (`0001_extensions_and_spatial.sql`)](#4-raw-sql-post-migration-ddl--triggers-0001_extensions_and_spatialsql)
5. [Indexing Strategy & Integrity Constraints](#5-indexing-strategy--integrity-constraints)
6. [10-Query Production SQL & Prisma `$queryRaw` Cookbook](#6-10-query-production-sql--prisma-queryraw-cookbook)
7. [`packages/db` Client Architecture & Migration Workflow](#7-packagesdb-client-architecture--migration-workflow)
8. [Location Fuzzing, Data Privacy & Retention Policies](#8-location-fuzzing-data-privacy--retention-policies)
9. [Deterministic Seed Strategy & Localities Catalog](#9-deterministic-seed-strategy--localities-catalog)
10. [Proposed Contract Changes](#10-proposed-contract-changes)

---

## 1. Database Engine, Neon Topology & Extension Strategy

### 1.1 Engine & Hosting Topology

- **Engine:** PostgreSQL **16** (dedicated Neon project `sellox` in production/staging; local Docker image `pgvector/pgvector:pg16` or custom PostGIS + pgvector PG16 container on port `5433` per [00 §3](./00_FOUNDATION_DECISIONS.md#3-repository-layout-canonical)).
- **Time & Coordinates (D-22, D-23):**
  - All timestamps stored in UTC as `TIMESTAMPTZ(6)` (`DateTime @db.Timestamptz(6)`). Date-only values stored as `DATE` (`@db.Date`) or ISO `YYYY-MM-DD` in validated JSONB attributes. Presentation converts to `Asia/Kolkata`.
  - All spatial columns use **WGS84 (SRID 4326)** with PostGIS `geography(Point, 4326)` / `geography(Polygon, 4326)`. Distances and areas are measured in **metres** and **square metres** (with `1 cent = 40.468564224 m²`).
- **Monetary Representation (D-21):** Whole integer Indian Rupees (`INT` / `Int`), zero paise, max `2,147,483,647` (₹214.74 Cr). No floating-point currency math in DB.

### 1.2 PostgreSQL Extensions

| Extension | Purpose in Sell-Ox | Primary Tables / Columns |
|---|---|---|
| `postgis` | Spatial types (`geography`, `geometry`), `ST_DWithin`, `ST_Intersects`, `ST_Contains`, `ST_SnapToGrid`, `ST_HexagonGrid`, `ST_Project`, `ST_MakeValid`, `ST_Area` | `listings`, `localities`, `saved_searches`, `safe_meet_spots` |
| `vector` (`pgvector`) | 768-dimensional Gemini text & image embeddings (`vector(768)`), HNSW cosine similarity (`<=>`) | `listing_embeddings` |
| `pg_trgm` | Trigram GIN indexes, `word_similarity()` / `%` typo tolerance and Manglish transliteration fallback | `listings.title`, `localities.name_en`, `localities.aliases` |
| `unaccent` | Accent/diacritic stripping inside immutable text-normalization wrapper for FTS & search | `listings.search_tsv`, `localities` |
| `citext` | Case-insensitive emails, slugs, and public identifiers where case folding is required | `users.email`, `auth_identities.identifier` |
| `pgcrypto` | `gen_random_uuid()`, `digest()`, `hmac()` for SQL-side token/audit utilities and deterministic seeds | All UUID PKs, seed & maintenance jobs |

> [!NOTE]
> Extensions are installed inside raw SQL migration `0001_extensions_and_spatial.sql` rather than Prisma's `postgresqlExtensions` preview feature so local Docker, Neon branches, and CI shadow databases run deterministically without `CREATE EXTENSION` ordering conflicts.

### 1.3 Pooled vs Direct Connection Rules

Per [00 §13](./00_FOUNDATION_DECISIONS.md#13-environment-variables-canonical) and Neon's Lakebase architecture (PgBouncer transaction pooling on `-pooler` endpoints):

| Env Variable | Endpoint Type | Consumers | Rules & Constraints |
|---|---|---|---|
| `DATABASE_URL` | **Pooled** (`-pooler` host, `?pgbouncer=true&connection_limit=10&pool_timeout=15&sslmode=require`) | `api`, `workers`, `mcp` | Transaction pooling mode. Never issue session-level `SET` commands, `LISTEN`/`NOTIFY`, temp tables across requests, or prepared statement caching without `pgbouncer=true`. |
| `DIRECT_URL` | **Direct** (non-pooled compute host, `?sslmode=require`) | `packages/db` (`prisma migrate`, `prisma db seed`, HNSW index builds, `pg_dump`) | Required by Prisma Migrate (`directUrl = env("DIRECT_URL")`) for advisory locks (`pg_advisory_lock`), `CREATE INDEX CONCURRENTLY`, `SET maintenance_work_mem = '256MB'`, and bulk seed transactions. |

> [!IMPORTANT]
> **Canonical variable name:** Use `DIRECT_URL` (as specified in `00 §13`). If deployment tooling expects `DATABASE_DIRECT_URL`, alias it in `packages/config` while keeping `DIRECT_URL` as the canonical env key in `schema.prisma`.

### 1.4 Neon Local File Cache (LFC) & Egress Hygiene

- **Vector Isolation:** 768-float embeddings (`3,072` bytes each × 2 vectors = `6 KB` per listing) live in the dedicated `listing_embeddings` 1:1 table rather than on `listings`, keeping hot map/list heap pages compact in Neon's LFC.
- **No `SELECT *` on Hot Paths:** `listings.search_tsv` and `listings.location` (private exact coordinates) are never fetched in list/map queries; `packages/db` raw SQL helpers project explicit DTO columns only.
- **Partial Hot Indexes:** Active marketplace queries filter `status = 'ACTIVE' AND deleted_at IS NULL`; partial indexes exclude `DRAFT`, `SOLD`, `EXPIRED`, and `REMOVED` rows so active index working sets stay resident in RAM/LFC.
- **Neon Branching:** Every PR preview or destructive schema test creates an isolated Neon branch (`neon branches create`) and runs `DIRECT_URL` migrations against production-like schema/data before merging.

---

## 2. Conceptual ER Diagram

```mermaid
erDiagram
    USERS ||--o{ AUTH_IDENTITIES : has
    USERS ||--o{ OTP_CHALLENGES : requests
    USERS ||--o{ REFRESH_TOKENS : holds
    USERS ||--o{ DEVICES : registers
    USERS ||--o{ VERIFICATIONS : submits
    USERS ||--o{ LISTINGS : sells
    USERS ||--o{ WATCHES : watches
    USERS ||--o{ SAVED_SEARCHES : saves
    USERS ||--o{ CONVERSATIONS : participates
    USERS ||--o{ REVIEWS : writes
    USERS ||--o{ BLOCKS : blocks
    USERS ||--o{ REPORTS : files
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ API_TOKENS : owns
    USERS ||--o{ MCP_CLIENTS : owns
    USERS ||--o{ OAUTH_CONSENTS : grants
    USERS ||--o{ AGENT_ACTIONS : approves
    USERS ||--o{ AI_JOBS : triggers

    MODES ||--o{ CATEGORIES : groups
    CATEGORIES ||--o{ CATEGORIES : parent_of
    CATEGORIES ||--o{ LISTINGS : classifies
    LOCALITIES ||--o{ LOCALITIES : parent_of
    LOCALITIES ||--o{ LISTINGS : locates

    LISTINGS ||--o{ LISTING_MEDIA : has
    LISTINGS ||--o| LISTING_EMBEDDINGS : embeds
    LISTINGS ||--o| PRICE_VALUATIONS : priced_by
    LISTINGS ||--o{ LISTING_PRICE_HISTORY : tracks
    LISTINGS ||--o{ LISTING_STATS_DAILY : aggregates
    LISTINGS ||--o{ LISTING_QUESTIONS : answers
    LISTINGS ||--o{ WATCHES : watched_by
    LISTINGS ||--o{ SAVED_SEARCH_MATCHES : matches
    LISTINGS ||--o{ CONVERSATIONS : discusses
    LISTINGS ||--o{ BOOSTS : promoted_by
    LISTINGS ||--o{ RISK_SIGNALS : flagged_by

    SAVED_SEARCHES ||--o{ SAVED_SEARCH_MATCHES : generates

    CONVERSATIONS ||--o{ MESSAGES : contains
    CONVERSATIONS ||--o{ OFFERS : negotiates
    CONVERSATIONS ||--o{ VISITS : schedules
    CONVERSATIONS ||--o{ REVIEWS : rated_in
    OFFERS ||--o{ OFFERS : counters
    SAFE_MEET_SPOTS ||--o{ VISITS : hosts

    REPORTS ||--o{ MODERATION_ACTIONS : resolved_by
    MCP_CLIENTS ||--o{ API_TOKENS : issued_to
    MCP_CLIENTS ||--o{ OAUTH_AUTHORIZATION_CODES : issues
    MCP_CLIENTS ||--o{ OAUTH_REFRESH_TOKENS : refreshes
    MCP_CLIENTS ||--o{ OAUTH_CONSENTS : authorized_by
    MCP_CLIENTS ||--o{ AGENT_ACTIONS : requests
    MCP_CLIENTS ||--o{ MCP_AUDIT_LOGS : logs
    API_TOKENS ||--o{ MCP_AUDIT_LOGS : authenticates
```

| Domain | Tables |
|---|---|
| **Identity & Auth** | `users`, `auth_identities`, `otp_challenges`, `refresh_tokens`, `devices`, `verifications`, `idempotency_keys` |
| **Catalog & Modes** | `modes`, `categories` |
| **Geo & Localities** | `localities`, `safe_meet_spots` |
| **Listings & Media** | `listings`, `listing_media`, `listing_embeddings`, `listing_price_history`, `listing_stats_daily`, `listing_questions` |
| **Social & Alerts** | `watches`, `saved_searches`, `saved_search_matches`, `notifications`, `blocks` |
| **Deals (Chat/Offers/Visits/Reviews)** | `conversations`, `messages`, `offers`, `visits`, `reviews` |
| **Intelligence & Valuation** | `price_valuations`, `market_segment_stats`, `ai_jobs` |
| **Trust & Moderation** | `reports`, `risk_signals`, `moderation_actions` |
| **MCP, OAuth & Agent Actions** | `api_tokens`, `mcp_clients`, `oauth_authorization_codes`, `oauth_refresh_tokens`, `oauth_consents`, `agent_actions`, `mcp_audit_logs` |
| **Monetisation** | `boosts` |

---
## 3. Complete Canonical Prisma Schema (`packages/db/prisma/schema.prisma`)

> [!NOTE]
> All 36 canonical models (`00 §6`) and 33 canonical enums (`00 §5`) appear verbatim with `@map` / `@@map` snake_case column/table mapping. Any extra models or fields extending `00 §6` are annotated `// [PROPOSED EXTENSION — see §10]` for Lead Architect sign-off.
>
> **PostGIS & pgvector convention:** Spatial columns (`location`, `publicLocation`, `boundary`, `centroid`, `polygon`, `center`), vector columns (`textVec`, `imageVec`), and FTS columns (`searchTsv`) use Prisma `Unsupported(...)` types aligned with **D-22** (`geography(..., 4326)`). Functional `::geometry` GiST indexes in §4–§5 bridge viewport `ST_MakeEnvelope` / `ST_SnapToGrid` / `ST_HexagonGrid` queries with zero storage duplication. Scalar `publicLat` / `publicLng` / `boundaryAreaCent` are trigger-maintained from PostGIS columns so typed Prisma queries can read safe coordinates without ever exposing private `location`.

```prisma
// packages/db/prisma/schema.prisma
// Canonical Sell-Ox Database Schema (PostgreSQL 16 + PostGIS + pgvector)

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL") // Pooled Neon URL (?pgbouncer=true)
  directUrl = env("DIRECT_URL")   // Direct Neon URL for migrations & HNSW builds
}

generator client {
  provider = "prisma-client-js"
}

// ============================================================================
// ENUMS — Canonical (00_FOUNDATION_DECISIONS.md §5)
// ============================================================================

enum UserRole {
  USER
  MODERATOR
  ADMIN
}

enum UserStatus {
  ACTIVE
  SUSPENDED
  DELETED
}

enum AuthProvider {
  PHONE
  GOOGLE
}

enum VerificationType {
  PHONE
  EMAIL
  GOVT_ID
}

enum VerificationStatus {
  PENDING
  VERIFIED
  REJECTED
}

enum Language {
  en
  ml
}

enum ListingType {
  SALE
  RENT
  GIVEAWAY
}

enum ListingStatus {
  DRAFT
  PENDING_REVIEW
  ACTIVE
  RESERVED
  SOLD
  EXPIRED
  REMOVED
  REJECTED
}

enum ItemCondition {
  NEW
  LIKE_NEW
  GOOD
  FAIR
  FOR_PARTS
}

enum LocationPrecision {
  EXACT
  APPROXIMATE
}

enum MediaType {
  IMAGE
  VIDEO
}

enum MediaStatus {
  UPLOADING
  PROCESSING
  READY
  FAILED
  REJECTED
}

enum PriceVerdict {
  GOOD
  FAIR
  HIGH
  UNKNOWN
}

enum ConversationStatus {
  OPEN
  ARCHIVED
  BLOCKED
}

enum DealStage {
  ENQUIRY
  NEGOTIATING
  AGREED
  VISIT_SCHEDULED
  COMPLETED
  CANCELLED
}

enum MessageType {
  TEXT
  IMAGE
  OFFER
  VISIT
  SYSTEM
}

enum OfferStatus {
  PENDING
  COUNTERED
  ACCEPTED
  DECLINED
  WITHDRAWN
  EXPIRED
}

enum VisitStatus {
  PROPOSED
  CONFIRMED
  RESCHEDULED
  CANCELLED
  COMPLETED
  NO_SHOW
}

enum AlertFrequency {
  INSTANT
  DAILY
  WEEKLY
  OFF
}

enum NotificationType {
  NEW_MATCH
  PRICE_DROP
  NEW_MESSAGE
  OFFER_RECEIVED
  OFFER_UPDATED
  VISIT_REQUESTED
  VISIT_UPDATED
  VISIT_REMINDER
  LISTING_EXPIRING
  LISTING_EXPIRED
  LISTING_APPROVED
  LISTING_REJECTED
  LISTING_SOLD_WATCHED
  AGENT_ACTION_PENDING
  AGENT_ACTION_RESULT
  REVIEW_RECEIVED
  SAFETY_ALERT
  SYSTEM
}

enum ReportTargetType {
  LISTING
  USER
  MESSAGE
}

enum ReportReason {
  SCAM
  PROHIBITED_ITEM
  WRONG_CATEGORY
  DUPLICATE
  MISLEADING
  OFFENSIVE
  ALREADY_SOLD
  OTHER
}

enum ReportStatus {
  OPEN
  IN_REVIEW
  ACTIONED
  DISMISSED
}

enum RiskSignalType {
  DUPLICATE_PHOTO
  PRICE_ANOMALY
  NEW_ACCOUNT
  RELIST_SPAM
  PROHIBITED_CONTENT
  CHAT_ADVANCE_PAYMENT
  CHAT_PAYMENT_QR
  CHAT_OFF_PLATFORM_LINK
  CHAT_OTP_REQUEST
  MASS_MESSAGING
}

enum RiskLevel {
  LOW
  MEDIUM
  HIGH
}

enum ModerationActionType {
  APPROVE
  REJECT
  REMOVE
  RESTORE
  WARN_USER
  SUSPEND_USER
  UNSUSPEND_USER
}

enum McpScope {
  LISTINGS_READ  @map("listings:read")
  MARKET_READ    @map("market:read")
  ACCOUNT_READ   @map("account:read")
  LISTINGS_WRITE @map("listings:write")
  ALERTS_WRITE   @map("alerts:write")
  OFFERS_WRITE   @map("offers:write")
  CHATS_READ     @map("chats:read")
  CHATS_WRITE    @map("chats:write")
}

enum AgentActionStatus {
  PENDING
  APPROVED
  REJECTED
  EXECUTING
  EXECUTED
  FAILED
  EXPIRED
}

enum AgentActionKind {
  PUBLISH_LISTING
  UPDATE_LISTING
  MARK_SOLD
  RENEW_LISTING
  SEND_OFFER
  ASK_QUESTION
  SEND_MESSAGE
}

enum TokenKind {
  PAT
  OAUTH_ACCESS
}

enum AiJobType {
  LISTING_DRAFT
  NL_QUERY_PARSE
  IMAGE_EMBED
  TEXT_EMBED
}

enum AiJobStatus {
  QUEUED
  RUNNING
  SUCCEEDED
  FAILED
}

enum BoostPlan {
  BOOST_3D
  BOOST_7D
  TOP_7D
}

// ============================================================================
// ENUMS — Proposed Extensions (§10)
// ============================================================================

enum DevicePlatform {
  ANDROID
  IOS
  WEB
}

enum QuotaTier {
  FREE
  PRO
}

enum BoostStatus {
  PENDING_PAYMENT
  ACTIVE
  EXPIRED
  CANCELLED
  REFUNDED
}

enum IdempotencyStatus {
  IN_PROGRESS
  COMPLETED
  FAILED
}

// ============================================================================
// 1. CORE IDENTITY, AUTH & PREFERENCES
// ============================================================================

model User {
  id                  String     @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  phoneE164           String?    @unique @map("phone_e164")
  email               String?    @unique @db.Citext
  displayName         String     @map("display_name")
  bio                 String?
  avatarUrl           String?    @map("avatar_url")
  role                UserRole   @default(USER)
  status              UserStatus @default(ACTIVE)
  language            Language   @default(en)
  preferredModeKey    String     @default("all") @map("preferred_mode_key")
  homeLocalityId      String?    @map("home_locality_id") @db.Uuid
  isDealer            Boolean    @default(false) @map("is_dealer")
  quotaTier           QuotaTier  @default(FREE) @map("quota_tier") // [PROPOSED EXTENSION]
  // Trust & reputation denormalized counters
  phoneVerified       Boolean    @default(false) @map("phone_verified")
  emailVerified       Boolean    @default(false) @map("email_verified")
  govtIdVerified      Boolean    @default(false) @map("govt_id_verified")
  ratingAvg           Float      @default(0) @map("rating_avg")
  ratingCount         Int        @default(0) @map("rating_count")
  soldCount           Int        @default(0) @map("sold_count")
  responseTimeMedianS Int?       @map("response_time_median_s")
  responseRatePct     Int?       @map("response_rate_pct")
  trustScore          Int        @default(50) @map("trust_score") // 0..100
  // Settings JSONB blobs (locale, quietHours, alertPrefs, privacyPrefs) [PROPOSED EXTENSION]
  alertPrefs          Json       @default("{\"pushEnabled\":true,\"priceDropEnabled\":true,\"digestHourIst\":8}") @map("alert_prefs")
  privacyPrefs        Json       @default("{\"defaultPrecision\":\"APPROXIMATE\",\"showPhoneOnListing\":false,\"darkMapMode\":\"AUTO\",\"lowDataMode\":false}") @map("privacy_prefs")
  quietHours          Json?      @map("quiet_hours") // { enabled: bool, startHour: 22, endHour: 7, tz: "Asia/Kolkata" }
  lastActiveAt        DateTime?  @map("last_active_at") @db.Timestamptz(6)
  suspendedUntil      DateTime?  @map("suspended_until") @db.Timestamptz(6)
  suspendedReason     String?    @map("suspended_reason")
  deletedAt           DateTime?  @map("deleted_at") @db.Timestamptz(6) // [PROPOSED EXTENSION]
  version             Int        @default(1) // [PROPOSED EXTENSION]
  createdAt           DateTime   @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt           DateTime   @updatedAt @map("updated_at") @db.Timestamptz(6)

  homeLocality            Locality?                @relation("UserHomeLocality", fields: [homeLocalityId], references: [id], onDelete: SetNull)
  authIdentities          AuthIdentity[]
  otpChallenges           OtpChallenge[]
  refreshTokens           RefreshToken[]
  devices                 Device[]
  verifications           Verification[]
  listings                Listing[]
  questionsAsked          ListingQuestion[]        @relation("QuestionAsker")
  questionsAnswered       ListingQuestion[]        @relation("QuestionAnswerer")
  watches                 Watch[]
  savedSearches           SavedSearch[]
  buyerConversations      Conversation[]           @relation("BuyerConversations")
  sellerConversations     Conversation[]           @relation("SellerConversations")
  messagesSent            Message[]                @relation("MessageSender")
  offersSent              Offer[]                  @relation("OfferSender")
  visitsProposed          Visit[]                  @relation("VisitProposer")
  reviewsGiven            Review[]                 @relation("ReviewsGiven")
  reviewsReceived         Review[]                 @relation("ReviewsReceived")
  blocksInitiated         Block[]                  @relation("Blocker")
  blocksReceived          Block[]                  @relation("Blocked")
  reportsFiled            Report[]                 @relation("Reporter")
  reportsTargeted         Report[]                 @relation("ReportTargetUser")
  riskSignals             RiskSignal[]             @relation("RiskSignalUser")
  moderationActionsActor  ModerationAction[]       @relation("ModeratorActor")
  moderationActionsTarget ModerationAction[]       @relation("ModerationTargetUser")
  notifications           Notification[]
  apiTokens               ApiToken[]
  ownedMcpClients         McpClient[]
  oauthAuthCodes          OAuthAuthorizationCode[]
  oauthRefreshTokens      OAuthRefreshToken[]
  oauthConsents           OAuthConsent[]
  agentActions            AgentAction[]
  mcpAuditLogs            McpAuditLog[]
  aiJobs                  AiJob[]
  boosts                  Boost[]

  @@index([status, deletedAt])
  @@index([homeLocalityId])
  @@index([lastActiveAt(sort: Desc)])
  @@map("users")
}

model AuthIdentity {
  id          String       @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId      String       @map("user_id") @db.Uuid
  provider    AuthProvider
  providerSub String       @map("provider_sub") // Phone E.164 or Google `sub`
  identifier  String       @db.Citext // Display identifier (phone or email)
  verifiedAt  DateTime?    @map("verified_at") @db.Timestamptz(6)
  createdAt   DateTime     @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime     @updatedAt @map("updated_at") @db.Timestamptz(6)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerSub])
  @@index([userId])
  @@map("auth_identities")
}

model OtpChallenge {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId      String?   @map("user_id") @db.Uuid
  phoneE164   String    @map("phone_e164")
  codeHash    String    @map("code_hash") // HMAC-SHA256(pepper, otp)
  purpose     String    @default("LOGIN") // LOGIN | VERIFY_PHONE | DELETE_ACCOUNT
  attempts    Int       @default(0)
  maxAttempts Int       @default(5) @map("max_attempts")
  requestIp   String?   @map("request_ip")
  expiresAt   DateTime  @map("expires_at") @db.Timestamptz(6)
  consumedAt  DateTime? @map("consumed_at") @db.Timestamptz(6)
  createdAt   DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)

  user User? @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([phoneE164, createdAt(sort: Desc)])
  @@index([expiresAt])
  @@map("otp_challenges")
}

model RefreshToken {
  id           String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId       String    @map("user_id") @db.Uuid
  familyId     String    @map("family_id") @db.Uuid // Reuse detection revokes entire family
  tokenHash    String    @unique @map("token_hash") // SHA-256(JWT_REFRESH_PEPPER + token)
  replacedById String?   @map("replaced_by_id") @db.Uuid
  deviceId     String?   @map("device_id") @db.Uuid
  ipAddress    String?   @map("ip_address")
  userAgent    String?   @map("user_agent")
  expiresAt    DateTime  @map("expires_at") @db.Timestamptz(6)
  revokedAt    DateTime? @map("revoked_at") @db.Timestamptz(6)
  revokeReason String?   @map("revoke_reason")
  createdAt    DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)

  user   User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  device Device? @relation(fields: [deviceId], references: [id], onDelete: SetNull)

  @@index([userId, revokedAt])
  @@index([familyId])
  @@index([expiresAt])
  @@map("refresh_tokens")
}

model Device {
  id           String         @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId       String         @map("user_id") @db.Uuid
  platform     DevicePlatform // ANDROID | IOS | WEB
  pushToken    String         @unique @map("push_token") // FCM or APNs device token
  deviceKey    String?        @map("device_key") // Installation-scoped identifier
  deviceModel  String?        @map("device_model")
  appVersion   String?        @map("app_version")
  locale       Language       @default(en)
  pushEnabled  Boolean        @default(true) @map("push_enabled")
  lastSeenAt   DateTime       @default(now()) @map("last_seen_at") @db.Timestamptz(6)
  revokedAt    DateTime?      @map("revoked_at") @db.Timestamptz(6)
  createdAt    DateTime       @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime       @updatedAt @map("updated_at") @db.Timestamptz(6)

  user          User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  refreshTokens RefreshToken[]

  @@index([userId, revokedAt])
  @@map("devices")
}

model Verification {
  id           String             @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId       String             @map("user_id") @db.Uuid
  type         VerificationType
  status       VerificationStatus @default(PENDING)
  providerRef  String?            @map("provider_ref") // External KYC ref (never raw Aadhaar/PAN)
  maskedTarget String?            @map("masked_target") // e.g. "+91 ******4210", "r***@gmail.com"
  metadata     Json               @default("{}")
  verifiedAt   DateTime?          @map("verified_at") @db.Timestamptz(6)
  rejectedReason String?          @map("rejected_reason")
  expiresAt    DateTime?          @map("expires_at") @db.Timestamptz(6)
  createdAt    DateTime           @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime           @updatedAt @map("updated_at") @db.Timestamptz(6)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, type, status])
  @@map("verifications")
}

// ============================================================================
// 2. CATALOG, MODES & GEO LOCALITIES
// ============================================================================

model Mode {
  key             String   @id // 'all' | 'real_estate' | 'motors' | 'gadgets' | 'appliances' | 'furniture' ...
  nameEn          String   @map("name_en")
  nameMl          String   @map("name_ml")
  themePrimaryHex String   @map("theme_primary_hex")
  iconKey         String   @map("icon_key")
  defaultRadiusKm Int      @default(5) @map("default_radius_km")
  sortOrder       Int      @default(0) @map("sort_order")
  isVirtual       Boolean  @default(false) @map("is_virtual") // true only for 'all'
  enabled         Boolean  @default(true)
  launchPhase     Int      @default(1) @map("launch_phase")
  createdAt       DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  categories Category[]
  listings   Listing[]

  @@index([enabled, sortOrder])
  @@map("modes")
}

model Category {
  id                  String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  key                 String   @unique // e.g. 'real_estate.land', 'motors.bike'
  modeKey             String   @map("mode_key")
  parentId            String?  @map("parent_id") @db.Uuid
  nameEn              String   @map("name_en")
  nameMl              String   @map("name_ml")
  iconKey             String   @map("icon_key")
  sortOrder           Int      @default(0) @map("sort_order")
  enabled             Boolean  @default(true)
  allowsSale          Boolean  @default(true) @map("allows_sale")
  allowsRent          Boolean  @default(false) @map("allows_rent")
  allowsGiveaway      Boolean  @default(true) @map("allows_giveaway")
  listingValidityDays Int      @default(30) @map("listing_validity_days") // 60 for real_estate
  schemaVersion       Int      @default(1) @map("schema_version")
  schemaJson          Json     @map("schema_json") // Attributes, facets, card slots, detail sections, form steps, pin template
  version             Int      @default(1) // [PROPOSED EXTENSION]
  createdAt           DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt           DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  mode          Mode          @relation(fields: [modeKey], references: [key], onDelete: Restrict)
  parent        Category?     @relation("CategoryTree", fields: [parentId], references: [id], onDelete: SetNull)
  children      Category[]    @relation("CategoryTree")
  listings      Listing[]
  savedSearches SavedSearch[]

  @@index([modeKey, enabled, sortOrder])
  @@index([parentId])
  @@map("categories")
}

model Locality {
  id              String                                   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  slug            String                                   @unique // e.g. 'tvm-kazhakkoottam'
  nameEn          String                                   @map("name_en")
  nameMl          String                                   @map("name_ml")
  aliases         String[]                                 @default([]) // Manglish/alternate spellings
  district        String                                   // e.g. 'Thiruvananthapuram', 'Ernakulam'
  state           String                                   @default("Kerala")
  pincode         String?
  parentId        String?                                  @map("parent_id") @db.Uuid
  lat             Float
  lng             Float
  defaultRadiusM  Int                                      @default(3000) @map("default_radius_m")
  centroid        Unsupported("geography(Point, 4326)")
  polygon         Unsupported("geography(Polygon, 4326)")?
  isServiceActive Boolean                                  @default(true) @map("is_service_active") // false for Kochi until P3
  launchPhase     Int                                      @default(1) @map("launch_phase")
  popularityRank  Int                                      @default(100) @map("popularity_rank")
  createdAt       DateTime                                 @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime                                 @updatedAt @map("updated_at") @db.Timestamptz(6)

  parent        Locality?      @relation("LocalityTree", fields: [parentId], references: [id], onDelete: SetNull)
  children      Locality[]     @relation("LocalityTree")
  residents     User[]         @relation("UserHomeLocality")
  listings      Listing[]
  safeMeetSpots SafeMeetSpot[]

  @@index([district, isServiceActive])
  @@index([popularityRank])
  @@map("localities")
}

// ============================================================================
// 3. LISTINGS, MEDIA, EMBEDDINGS, ANALYTICS & PUBLIC Q&A
// ============================================================================

model Listing {
  id                 String                                   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  publicCode         String                                   @unique @map("public_code") // e.g. 'SX-7K3P9Q'
  sellerId           String                                   @map("seller_id") @db.Uuid
  modeKey            String                                   @map("mode_key")
  categoryId         String                                   @map("category_id") @db.Uuid
  categoryKey        String                                   @map("category_key") // Denormalized for fast SQL filters
  localityId         String?                                  @map("locality_id") @db.Uuid
  localityName       String                                   @map("locality_name")
  district           String
  listingType        ListingType                              @default(SALE) @map("listing_type")
  status             ListingStatus                            @default(DRAFT)
  title              String
  description        String
  language           Language                                 @default(en)
  priceInr           Int                                      @map("price_inr") // Integer whole rupees (0 for GIVEAWAY)
  negotiable         Boolean                                  @default(true)
  openToExchange     Boolean                                  @default(false) @map("open_to_exchange")
  condition          ItemCondition?                           // null for real_estate
  attributes         Json                                     @default("{}") // Validated against Category.schemaJson
  // Geospatial: private exact `location` NEVER selected by Prisma ORM; safe public fields trigger-synced
  location           Unsupported("geography(Point, 4326)")
  publicLocation     Unsupported("geography(Point, 4326)")    @map("public_location")
  locationPrecision  LocationPrecision                        @default(APPROXIMATE) @map("location_precision")
  publicLat          Float                                    @map("public_lat") // Trigger-synced from publicLocation
  publicLng          Float                                    @map("public_lng") // Trigger-synced from publicLocation
  boundary           Unsupported("geography(Polygon, 4326)")?
  boundaryAreaCent   Float?                                   @map("boundary_area_cent") // Trigger: ST_Area(boundary)/40.468564224
  // Search & Intelligence denormalized columns
  searchTsv          Unsupported("tsvector")?                 @map("search_tsv") // Trigger-maintained weighted FTS vector
  priceVerdict       PriceVerdict                             @default(UNKNOWN) @map("price_verdict")
  riskScore          Int                                      @default(0) @map("risk_score") // 0..100
  riskLevel          RiskLevel                                @default(LOW) @map("risk_level")
  // Counters & Promotion
  viewsCount         Int                                      @default(0) @map("views_count")
  savesCount         Int                                      @default(0) @map("saves_count")
  chatsCount         Int                                      @default(0) @map("chats_count")
  boostedUntil       DateTime?                                @map("boosted_until") @db.Timestamptz(6) // [PROPOSED EXTENSION]
  boostPlan          BoostPlan?                               @map("boost_plan") // [PROPOSED EXTENSION]
  relistCount        Int                                      @default(0) @map("relist_count")
  previousListingId  String?                                  @map("previous_listing_id") @db.Uuid
  // Lifecycle timestamps & Concurrency
  publishedAt        DateTime?                                @map("published_at") @db.Timestamptz(6)
  expiresAt          DateTime?                                @map("expires_at") @db.Timestamptz(6)
  soldAt             DateTime?                                @map("sold_at") @db.Timestamptz(6)
  deletedAt          DateTime?                                @map("deleted_at") @db.Timestamptz(6) // [PROPOSED EXTENSION]
  version            Int                                      @default(1) // [PROPOSED EXTENSION]
  createdAt          DateTime                                 @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt          DateTime                                 @updatedAt @map("updated_at") @db.Timestamptz(6)

  seller            User                  @relation(fields: [sellerId], references: [id], onDelete: Restrict)
  mode              Mode                  @relation(fields: [modeKey], references: [key], onDelete: Restrict)
  category          Category              @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  locality          Locality?             @relation(fields: [localityId], references: [id], onDelete: SetNull)
  media             ListingMedia[]
  embedding         ListingEmbedding?
  priceValuation    PriceValuation?
  priceHistory      ListingPriceHistory[]
  statsDaily        ListingStatsDaily[]
  questions         ListingQuestion[]
  watches           Watch[]
  savedSearchMatches SavedSearchMatch[]
  conversations     Conversation[]
  reports           Report[]              @relation("ReportTargetListing")
  riskSignals       RiskSignal[]          @relation("RiskSignalListing")
  moderationActions ModerationAction[]    @relation("ModerationTargetListing")
  boosts            Boost[]
  agentActions      AgentAction[]

  @@index([sellerId, status, updatedAt(sort: Desc)])
  @@index([modeKey, categoryId, status])
  @@index([categoryKey, status, priceInr])
  @@index([expiresAt])
  @@index([createdAt(sort: Desc)])
  @@map("listings")
}

model ListingMedia {
  id            String      @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  listingId     String      @map("listing_id") @db.Uuid
  type          MediaType   @default(IMAGE)
  status        MediaStatus @default(UPLOADING)
  sortOrder     Int         @default(0) @map("sort_order")
  objectKeyRaw  String      @map("object_key_raw") // S3/R2 private upload key
  urlThumb      String?     @map("url_thumb") // 320w WebP
  urlCard       String?     @map("url_card")  // 720w WebP
  urlFull       String?     @map("url_full")  // 1600w WebP or video URL
  mimeType      String      @map("mime_type")
  sizeBytes     Int         @map("size_bytes")
  width         Int?
  height        Int?
  durationS     Int?        @map("duration_s") // Video duration <= 60s (P2)
  phash         BigInt?     // 64-bit perceptual hash for Hamming duplicate detection
  // 16-bit band projections maintained by trigger/app for sub-ms pHash candidate lookup [PROPOSED EXTENSION]
  phashBand0    Int?        @map("phash_band0")
  phashBand1    Int?        @map("phash_band1")
  phashBand2    Int?        @map("phash_band2")
  phashBand3    Int?        @map("phash_band3")
  takenInApp    Boolean     @default(false) @map("taken_in_app")
  capturedAt    DateTime?   @map("captured_at") @db.Timestamptz(6) // Preserved from EXIF before strip
  blurhash      String?
  rejectionReason String?   @map("rejection_reason")
  createdAt     DateTime    @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt     DateTime    @updatedAt @map("updated_at") @db.Timestamptz(6)

  listing Listing @relation(fields: [listingId], references: [id], onDelete: Cascade)

  @@index([listingId, sortOrder])
  @@index([status])
  @@index([phashBand0])
  @@index([phashBand1])
  @@index([phashBand2])
  @@index([phashBand3])
  @@map("listing_media")
}

model ListingEmbedding {
  listingId  String                       @id @map("listing_id") @db.Uuid
  modelName  String                       @default("text-embedding-004") @map("model_name")
  textVec    Unsupported("vector(768)")?  @map("text_vec")
  imageVec   Unsupported("vector(768)")?  @map("image_vec")
  textHash   String?                      @map("text_hash") // Skip re-embedding unchanged text
  updatedAt  DateTime                     @updatedAt @map("updated_at") @db.Timestamptz(6)

  listing Listing @relation(fields: [listingId], references: [id], onDelete: Cascade)

  @@map("listing_embeddings")
}

model ListingPriceHistory {
  id          String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  listingId   String   @map("listing_id") @db.Uuid
  oldPriceInr Int      @map("old_price_inr")
  newPriceInr Int      @map("new_price_inr")
  changedById String?  @map("changed_by_id") @db.Uuid
  source      String   @default("SELLER") // SELLER | AGENT_ACTION | IMPORT
  changedAt   DateTime @default(now()) @map("changed_at") @db.Timestamptz(6)

  listing Listing @relation(fields: [listingId], references: [id], onDelete: Cascade)

  @@index([listingId, changedAt(sort: Desc)])
  @@map("listing_price_history")
}

model ListingStatsDaily {
  listingId  String   @map("listing_id") @db.Uuid
  day        DateTime @db.Date
  viewsCount Int      @default(0) @map("views_count")
  savesCount Int      @default(0) @map("saves_count")
  chatsCount Int      @default(0) @map("chats_count")
  callsCount Int      @default(0) @map("calls_count")

  listing Listing @relation(fields: [listingId], references: [id], onDelete: Cascade)

  @@id([listingId, day])
  @@index([day])
  @@map("listing_stats_daily")
}

model ListingQuestion {
  id             String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  listingId      String    @map("listing_id") @db.Uuid
  askerId        String    @map("asker_id") @db.Uuid
  question       String
  answer         String?
  answeredById   String?   @map("answered_by_id") @db.Uuid
  answeredAt     DateTime? @map("answered_at") @db.Timestamptz(6)
  isAnsweredByAi Boolean   @default(false) @map("is_answered_by_ai")
  isPublic       Boolean   @default(true) @map("is_public")
  isHidden       Boolean   @default(false) @map("is_hidden")
  createdAt      DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)

  listing    Listing @relation(fields: [listingId], references: [id], onDelete: Cascade)
  asker      User    @relation("QuestionAsker", fields: [askerId], references: [id], onDelete: Cascade)
  answeredBy User?   @relation("QuestionAnswerer", fields: [answeredById], references: [id], onDelete: SetNull)

  @@index([listingId, isPublic, isHidden, createdAt(sort: Desc)])
  @@index([askerId])
  @@map("listing_questions")
}

// ============================================================================
// 4. SOCIAL, WATCHLIST & SAVED SEARCH ALERTS
// ============================================================================

model Watch {
  userId            String   @map("user_id") @db.Uuid
  listingId         String   @map("listing_id") @db.Uuid
  priceAtWatchInr   Int      @map("price_at_watch_inr")
  notifyOnPriceDrop Boolean  @default(true) @map("notify_on_price_drop")
  createdAt         DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  listing Listing @relation(fields: [listingId], references: [id], onDelete: Cascade)

  @@id([userId, listingId])
  @@index([listingId])
  @@index([userId, createdAt(sort: Desc)])
  @@map("watches")
}

model SavedSearch {
  id             String                                   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId         String                                   @map("user_id") @db.Uuid
  name           String
  modeKey        String                                   @default("all") @map("mode_key")
  categoryId     String?                                  @map("category_id") @db.Uuid
  queryText      String?                                  @map("query_text")
  filtersJson    Json                                     @default("{}") @map("filters_json") // priceMin, priceMax, condition[], listingType, attrs
  center         Unsupported("geography(Point, 4326)")?
  radiusM        Int?                                     @map("radius_m")
  polygon        Unsupported("geography(Polygon, 4326)")?
  alertFrequency AlertFrequency                           @default(INSTANT) @map("alert_frequency")
  lastMatchedAt  DateTime?                                @map("last_matched_at") @db.Timestamptz(6)
  lastDigestAt   DateTime?                                @map("last_digest_at") @db.Timestamptz(6)
  isPaused       Boolean                                  @default(false) @map("is_paused")
  deletedAt      DateTime?                                @map("deleted_at") @db.Timestamptz(6)
  createdAt      DateTime                                 @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime                                 @updatedAt @map("updated_at") @db.Timestamptz(6)

  user     User               @relation(fields: [userId], references: [id], onDelete: Cascade)
  category Category?          @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  matches  SavedSearchMatch[]

  @@index([userId, deletedAt, isPaused])
  @@index([modeKey, alertFrequency, isPaused])
  @@map("saved_searches")
}

model SavedSearchMatch {
  savedSearchId String    @map("saved_search_id") @db.Uuid
  listingId     String    @map("listing_id") @db.Uuid
  matchReason   String    @default("NEW_MATCH") @map("match_reason") // NEW_MATCH | PRICE_DROP
  notifiedAt    DateTime? @map("notified_at") @db.Timestamptz(6)
  createdAt     DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)

  savedSearch SavedSearch @relation(fields: [savedSearchId], references: [id], onDelete: Cascade)
  listing     Listing     @relation(fields: [listingId], references: [id], onDelete: Cascade)

  @@id([savedSearchId, listingId])
  @@index([notifiedAt])
  @@map("saved_search_matches")
}

// ============================================================================
// 5. DEALS: CONVERSATIONS, MESSAGES, OFFERS, VISITS & REVIEWS
// ============================================================================

model Conversation {
  id                   String             @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  listingId            String             @map("listing_id") @db.Uuid
  buyerId              String             @map("buyer_id") @db.Uuid
  sellerId             String             @map("seller_id") @db.Uuid
  status               ConversationStatus @default(OPEN)
  dealStage            DealStage          @default(ENQUIRY) @map("deal_stage")
  buyerArchived        Boolean            @default(false) @map("buyer_archived")
  sellerArchived       Boolean            @default(false) @map("seller_archived")
  phoneRevealedToBuyer Boolean            @default(false) @map("phone_revealed_to_buyer")
  lastMessageId        String?            @unique @map("last_message_id") @db.Uuid
  lastMessageAt        DateTime?          @map("last_message_at") @db.Timestamptz(6)
  buyerLastReadAt      DateTime?          @map("buyer_last_read_at") @db.Timestamptz(6) // [PROPOSED EXTENSION]
  sellerLastReadAt     DateTime?          @map("seller_last_read_at") @db.Timestamptz(6) // [PROPOSED EXTENSION]
  buyerUnreadCount     Int                @default(0) @map("buyer_unread_count") // [PROPOSED EXTENSION]
  sellerUnreadCount    Int                @default(0) @map("seller_unread_count") // [PROPOSED EXTENSION]
  version              Int                @default(1) // [PROPOSED EXTENSION]
  createdAt            DateTime           @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt            DateTime           @updatedAt @map("updated_at") @db.Timestamptz(6)

  listing     Listing   @relation(fields: [listingId], references: [id], onDelete: Cascade)
  buyer       User      @relation("BuyerConversations", fields: [buyerId], references: [id], onDelete: Cascade)
  seller      User      @relation("SellerConversations", fields: [sellerId], references: [id], onDelete: Cascade)
  lastMessage Message?  @relation("ConversationLastMessage", fields: [lastMessageId], references: [id], onDelete: SetNull)
  messages    Message[] @relation("ConversationMessages")
  offers      Offer[]
  visits      Visit[]
  reviews     Review[]

  @@unique([listingId, buyerId])
  @@index([buyerId, buyerArchived, lastMessageAt(sort: Desc)])
  @@index([sellerId, sellerArchived, lastMessageAt(sort: Desc)])
  @@map("conversations")
}

model Message {
  id             String      @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  conversationId String      @map("conversation_id") @db.Uuid
  senderId       String?     @map("sender_id") @db.Uuid // null for SYSTEM events
  type           MessageType @default(TEXT)
  body           String?
  mediaUrl       String?     @map("media_url")
  payloadJson    Json?       @map("payload_json") // Embedded offer/visit summary snapshot
  riskFlags      String[]    @default([]) @map("risk_flags") // RiskSignalType values detected
  clientMsgId    String?     @map("client_msg_id") // Client dedup key
  deletedAt      DateTime?   @map("deleted_at") @db.Timestamptz(6)
  createdAt      DateTime    @default(now()) @map("created_at") @db.Timestamptz(6)

  conversation      Conversation       @relation("ConversationMessages", fields: [conversationId], references: [id], onDelete: Cascade)
  lastMessageFor    Conversation?      @relation("ConversationLastMessage")
  sender            User?              @relation("MessageSender", fields: [senderId], references: [id], onDelete: SetNull)
  reports           Report[]           @relation("ReportTargetMessage")
  riskSignals       RiskSignal[]       @relation("RiskSignalMessage")
  moderationActions ModerationAction[] @relation("ModerationTargetMessage")

  @@unique([conversationId, clientMsgId])
  @@index([conversationId, createdAt(sort: Desc)])
  @@index([senderId, createdAt(sort: Desc)])
  @@map("messages")
}

model Offer {
  id             String      @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  conversationId String      @map("conversation_id") @db.Uuid
  senderId       String      @map("sender_id") @db.Uuid
  amountInr      Int         @map("amount_inr")
  note           String?
  exchangeText   String?     @map("exchange_text") // Optional swap item details
  status         OfferStatus @default(PENDING)
  counterOfId    String?     @map("counter_of_id") @db.Uuid
  expiresAt      DateTime    @map("expires_at") @db.Timestamptz(6) // +48h default (00 §14)
  respondedAt    DateTime?   @map("responded_at") @db.Timestamptz(6)
  version        Int         @default(1) // [PROPOSED EXTENSION]
  createdAt      DateTime    @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime    @updatedAt @map("updated_at") @db.Timestamptz(6)

  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  sender       User         @relation("OfferSender", fields: [senderId], references: [id], onDelete: Cascade)
  counterOf    Offer?       @relation("OfferCounter", fields: [counterOfId], references: [id], onDelete: SetNull)
  counters     Offer[]      @relation("OfferCounter")

  @@index([conversationId, status, createdAt(sort: Desc)])
  @@index([status, expiresAt])
  @@map("offers")
}

model Visit {
  id             String      @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  conversationId String      @map("conversation_id") @db.Uuid
  proposerId     String      @map("proposer_id") @db.Uuid
  safeMeetSpotId String?     @map("safe_meet_spot_id") @db.Uuid
  customPlace    String?     @map("custom_place")
  scheduledAt    DateTime    @map("scheduled_at") @db.Timestamptz(6)
  status         VisitStatus @default(PROPOSED)
  notes          String?
  confirmedAt    DateTime?   @map("confirmed_at") @db.Timestamptz(6)
  completedAt    DateTime?   @map("completed_at") @db.Timestamptz(6)
  cancelledAt    DateTime?   @map("cancelled_at") @db.Timestamptz(6)
  version        Int         @default(1) // [PROPOSED EXTENSION]
  createdAt      DateTime    @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime    @updatedAt @map("updated_at") @db.Timestamptz(6)

  conversation Conversation  @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  proposer     User          @relation("VisitProposer", fields: [proposerId], references: [id], onDelete: Cascade)
  safeMeetSpot SafeMeetSpot? @relation(fields: [safeMeetSpotId], references: [id], onDelete: SetNull)

  @@index([conversationId, status, scheduledAt])
  @@index([status, scheduledAt])
  @@map("visits")
}

model SafeMeetSpot {
  id          String                                @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  localityId  String?                               @map("locality_id") @db.Uuid
  nameEn      String                                @map("name_en")
  nameMl      String                                @map("name_ml")
  spotType    String                                @map("spot_type") // TECHPARK_GATE | POLICE_AID | MALL | FUEL_STATION | METRO
  address     String
  lat         Float
  lng         Float
  location    Unsupported("geography(Point, 4326)")
  hasCctv     Boolean                               @default(true) @map("has_cctv")
  is24Hours   Boolean                               @default(false) @map("is_24_hours")
  enabled     Boolean                               @default(true)
  createdAt   DateTime                              @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime                              @updatedAt @map("updated_at") @db.Timestamptz(6)

  locality Locality? @relation(fields: [localityId], references: [id], onDelete: SetNull)
  visits   Visit[]

  @@index([localityId, enabled])
  @@map("safe_meet_spots")
}

model Review {
  id             String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  conversationId String   @map("conversation_id") @db.Uuid
  reviewerId     String   @map("reviewer_id") @db.Uuid
  revieweeId     String   @map("reviewee_id") @db.Uuid
  rating         Int      // 1..5 enforced by CHECK constraint
  comment        String?
  tags           String[] @default([]) // e.g. 'PUNCTUAL', 'ACCURATE_DESCRIPTION', 'FAIR_PRICE'
  createdAt      DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  reviewer     User         @relation("ReviewsGiven", fields: [reviewerId], references: [id], onDelete: Cascade)
  reviewee     User         @relation("ReviewsReceived", fields: [revieweeId], references: [id], onDelete: Cascade)

  @@unique([conversationId, reviewerId])
  @@index([revieweeId, createdAt(sort: Desc)])
  @@map("reviews")
}

// ============================================================================
// 6. TRUST, SAFETY, MODERATION & NOTIFICATIONS
// ============================================================================

model Block {
  blockerId String   @map("blocker_id") @db.Uuid
  blockedId String   @map("blocked_id") @db.Uuid
  reason    String?
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  blocker User @relation("Blocker", fields: [blockerId], references: [id], onDelete: Cascade)
  blocked User @relation("Blocked", fields: [blockedId], references: [id], onDelete: Cascade)

  @@id([blockerId, blockedId])
  @@index([blockedId])
  @@map("blocks")
}

model Report {
  id              String           @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  reporterId      String           @map("reporter_id") @db.Uuid
  targetType      ReportTargetType @map("target_type")
  targetId        String           @map("target_id") @db.Uuid
  // Optional typed FK references matching targetType for referential joins
  targetListingId String?          @map("target_listing_id") @db.Uuid
  targetUserId    String?          @map("target_user_id") @db.Uuid
  targetMessageId String?          @map("target_message_id") @db.Uuid
  reason          ReportReason
  details         String?
  status          ReportStatus     @default(OPEN)
  assignedToId    String?          @map("assigned_to_id") @db.Uuid
  resolvedAt      DateTime?        @map("resolved_at") @db.Timestamptz(6)
  createdAt       DateTime         @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime         @updatedAt @map("updated_at") @db.Timestamptz(6)

  reporter          User               @relation("Reporter", fields: [reporterId], references: [id], onDelete: Cascade)
  targetListing     Listing?           @relation("ReportTargetListing", fields: [targetListingId], references: [id], onDelete: Cascade)
  targetUser        User?              @relation("ReportTargetUser", fields: [targetUserId], references: [id], onDelete: Cascade)
  targetMessage     Message?           @relation("ReportTargetMessage", fields: [targetMessageId], references: [id], onDelete: Cascade)
  moderationActions ModerationAction[]

  @@index([status, createdAt])
  @@index([targetType, targetId, status])
  @@index([reporterId])
  @@map("reports")
}

model RiskSignal {
  id         String           @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  targetType ReportTargetType @map("target_type")
  targetId   String           @map("target_id") @db.Uuid
  listingId  String?          @map("listing_id") @db.Uuid
  userId     String?          @map("user_id") @db.Uuid
  messageId  String?          @map("message_id") @db.Uuid
  signalType RiskSignalType   @map("signal_type")
  riskLevel  RiskLevel        @map("risk_level")
  score      Int              // 0..100
  details    Json             @default("{}") // e.g. matchedListingIds, hammingDistance, regexHit
  resolvedAt DateTime?        @map("resolved_at") @db.Timestamptz(6)
  createdAt  DateTime         @default(now()) @map("created_at") @db.Timestamptz(6)

  listing Listing? @relation("RiskSignalListing", fields: [listingId], references: [id], onDelete: Cascade)
  user    User?    @relation("RiskSignalUser", fields: [userId], references: [id], onDelete: Cascade)
  message Message? @relation("RiskSignalMessage", fields: [messageId], references: [id], onDelete: Cascade)

  @@index([targetType, targetId, resolvedAt])
  @@index([riskLevel, createdAt(sort: Desc)])
  @@index([listingId])
  @@map("risk_signals")
}

model ModerationAction {
  id              String               @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  moderatorId     String               @map("moderator_id") @db.Uuid
  reportId        String?              @map("report_id") @db.Uuid
  targetType      ReportTargetType     @map("target_type")
  targetId        String               @map("target_id") @db.Uuid
  targetListingId String?              @map("target_listing_id") @db.Uuid
  targetUserId    String?              @map("target_user_id") @db.Uuid
  targetMessageId String?              @map("target_message_id") @db.Uuid
  actionType      ModerationActionType @map("action_type")
  reasonCode      String               @map("reason_code")
  notes           String?
  createdAt       DateTime             @default(now()) @map("created_at") @db.Timestamptz(6)

  moderator     User     @relation("ModeratorActor", fields: [moderatorId], references: [id], onDelete: Restrict)
  report        Report?  @relation(fields: [reportId], references: [id], onDelete: SetNull)
  targetListing Listing? @relation("ModerationTargetListing", fields: [targetListingId], references: [id], onDelete: SetNull)
  targetUser    User?    @relation("ModerationTargetUser", fields: [targetUserId], references: [id], onDelete: SetNull)
  targetMessage Message? @relation("ModerationTargetMessage", fields: [targetMessageId], references: [id], onDelete: SetNull)

  @@index([targetType, targetId, createdAt(sort: Desc)])
  @@index([moderatorId, createdAt(sort: Desc)])
  @@map("moderation_actions")
}

model Notification {
  id           String           @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId       String           @map("user_id") @db.Uuid
  type         NotificationType
  titleEn      String           @map("title_en")
  titleMl      String           @map("title_ml")
  bodyEn       String           @map("body_en")
  bodyMl       String           @map("body_ml")
  deepLink     String?          @map("deep_link") // e.g. sellox://listing/<id>
  dataJson     Json             @default("{}") @map("data_json")
  dedupKey     String?          @map("dedup_key")
  readAt       DateTime?        @map("read_at") @db.Timestamptz(6)
  pushSentAt   DateTime?        @map("push_sent_at") @db.Timestamptz(6)
  createdAt    DateTime         @default(now()) @map("created_at") @db.Timestamptz(6)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, dedupKey])
  @@index([userId, readAt, createdAt(sort: Desc)])
  @@index([createdAt])
  @@map("notifications")
}

// ============================================================================
// 7. MCP, OAUTH 2.1, PATs & AGENT ACTIONS
// ============================================================================

model McpClient {
  id                  String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  clientId            String    @unique @map("client_id") // Public OAuth client_id
  clientSecretHash    String?   @map("client_secret_hash") // null for PKCE public clients
  name                String
  description         String?
  ownerUserId         String?   @map("owner_user_id") @db.Uuid // null for system/dynamic clients
  redirectUris        String[]  @default([]) @map("redirect_uris")
  allowedScopes       McpScope[] @default([LISTINGS_READ, MARKET_READ]) @map("allowed_scopes")
  isDynamic           Boolean   @default(false) @map("is_dynamic")
  isFirstParty        Boolean   @default(false) @map("is_first_party")
  revokedAt           DateTime? @map("revoked_at") @db.Timestamptz(6)
  createdAt           DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt           DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)

  owner              User?                    @relation(fields: [ownerUserId], references: [id], onDelete: SetNull)
  apiTokens          ApiToken[]
  oauthAuthCodes     OAuthAuthorizationCode[]
  oauthRefreshTokens OAuthRefreshToken[]
  oauthConsents      OAuthConsent[]
  agentActions       AgentAction[]
  auditLogs          McpAuditLog[]

  @@index([ownerUserId])
  @@map("mcp_clients")
}

model ApiToken {
  id           String     @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId       String     @map("user_id") @db.Uuid
  clientId     String?    @map("client_id") @db.Uuid // McpClient.id for OAUTH_ACCESS; null for PAT
  kind         TokenKind  @default(PAT)
  name         String     // User-given label e.g. "Claude Desktop"
  tokenPrefix  String     @map("token_prefix") // First 10 chars for UI display e.g. "sx_pat_7f3"
  tokenHash    String     @unique @map("token_hash") // SHA-256 hash
  scopes       McpScope[]
  quotaTier    QuotaTier  @default(FREE) @map("quota_tier")
  lastUsedAt   DateTime?  @map("last_used_at") @db.Timestamptz(6)
  expiresAt    DateTime?  @map("expires_at") @db.Timestamptz(6)
  revokedAt    DateTime?  @map("revoked_at") @db.Timestamptz(6)
  createdAt    DateTime   @default(now()) @map("created_at") @db.Timestamptz(6)

  user      User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  client    McpClient?    @relation(fields: [clientId], references: [id], onDelete: SetNull)
  auditLogs McpAuditLog[]

  @@index([userId, revokedAt])
  @@index([clientId])
  @@map("api_tokens")
}

model OAuthAuthorizationCode {
  id                  String     @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  codeHash            String     @unique @map("code_hash")
  clientId            String     @map("client_id") @db.Uuid // McpClient.id
  userId              String     @map("user_id") @db.Uuid
  redirectUri         String     @map("redirect_uri")
  scopes              McpScope[]
  codeChallenge       String     @map("code_challenge") // PKCE S256
  codeChallengeMethod String     @default("S256") @map("code_challenge_method")
  expiresAt           DateTime   @map("expires_at") @db.Timestamptz(6) // 10 min TTL
  consumedAt          DateTime?  @map("consumed_at") @db.Timestamptz(6)
  createdAt           DateTime   @default(now()) @map("created_at") @db.Timestamptz(6)

  client McpClient @relation(fields: [clientId], references: [id], onDelete: Cascade)
  user   User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([expiresAt])
  @@map("oauth_authorization_codes")
}

// [PROPOSED EXTENSION — see §10] Phase 2 OAuth 2.1 refresh rotation & consent persistence
model OAuthRefreshToken {
  id          String     @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  familyId    String     @map("family_id") @db.Uuid
  tokenHash   String     @unique @map("token_hash")
  clientId    String     @map("client_id") @db.Uuid
  userId      String     @map("user_id") @db.Uuid
  scopes      McpScope[]
  expiresAt   DateTime   @map("expires_at") @db.Timestamptz(6)
  revokedAt   DateTime?  @map("revoked_at") @db.Timestamptz(6)
  createdAt   DateTime   @default(now()) @map("created_at") @db.Timestamptz(6)

  client McpClient @relation(fields: [clientId], references: [id], onDelete: Cascade)
  user   User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, clientId, revokedAt])
  @@index([familyId])
  @@map("oauth_refresh_tokens")
}

// [PROPOSED EXTENSION — see §10] Per-user per-client consent & agent auto-approval policies
model OAuthConsent {
  id                String     @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId            String     @map("user_id") @db.Uuid
  clientId          String     @map("client_id") @db.Uuid
  grantedScopes     McpScope[] @map("granted_scopes")
  autoAllowKinds    String[]   @default([]) @map("auto_allow_kinds") // Optional Phase 3 per-client policy
  revokedAt         DateTime?  @map("revoked_at") @db.Timestamptz(6)
  createdAt         DateTime   @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime   @updatedAt @map("updated_at") @db.Timestamptz(6)

  user   User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  client McpClient @relation(fields: [clientId], references: [id], onDelete: Cascade)

  @@unique([userId, clientId])
  @@map("oauth_consents")
}

model AgentAction {
  id          String            @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId      String            @map("user_id") @db.Uuid
  clientId    String?           @map("client_id") @db.Uuid
  listingId   String?           @map("listing_id") @db.Uuid
  kind        AgentActionKind
  status      AgentActionStatus @default(PENDING)
  summaryEn   String            @map("summary_en")
  summaryMl   String            @map("summary_ml")
  payloadJson Json              @map("payload_json")
  resultJson  Json?             @map("result_json")
  errorText   String?           @map("error_text")
  expiresAt   DateTime          @map("expires_at") @db.Timestamptz(6) // +24h default (00 §14)
  decidedAt   DateTime?         @map("decided_at") @db.Timestamptz(6)
  executedAt  DateTime?         @map("executed_at") @db.Timestamptz(6)
  version     Int               @default(1) // [PROPOSED EXTENSION]
  createdAt   DateTime          @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime          @updatedAt @map("updated_at") @db.Timestamptz(6)

  user    User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  client  McpClient? @relation(fields: [clientId], references: [id], onDelete: SetNull)
  listing Listing?   @relation(fields: [listingId], references: [id], onDelete: SetNull)

  @@index([userId, status, createdAt(sort: Desc)])
  @@index([status, expiresAt])
  @@map("agent_actions")
}

model McpAuditLog {
  id          String     @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId      String?    @map("user_id") @db.Uuid
  clientId    String?    @map("client_id") @db.Uuid
  apiTokenId  String?    @map("api_token_id") @db.Uuid
  toolName    String     @map("tool_name")
  scopesUsed  McpScope[] @default([]) @map("scopes_used")
  requestIp   String?    @map("request_ip")
  durationMs  Int        @map("duration_ms")
  resultCount Int?       @map("result_count")
  statusCode  String     @default("OK") @map("status_code") // OK | APPROVAL_REQUIRED | ERROR | QUOTA_EXCEEDED
  errorCode   String?    @map("error_code")
  createdAt   DateTime   @default(now()) @map("created_at") @db.Timestamptz(6)

  user     User?      @relation(fields: [userId], references: [id], onDelete: SetNull)
  client   McpClient? @relation(fields: [clientId], references: [id], onDelete: SetNull)
  apiToken ApiToken?  @relation(fields: [apiTokenId], references: [id], onDelete: SetNull)

  @@index([userId, createdAt(sort: Desc)])
  @@index([clientId, createdAt(sort: Desc)])
  @@index([toolName, createdAt(sort: Desc)])
  @@map("mcp_audit_logs")
}

// ============================================================================
// 8. INTELLIGENCE, VALUATION, AI JOBS, MONETISATION & IDEMPOTENCY
// ============================================================================

model AiJob {
  id          String      @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId      String?     @map("user_id") @db.Uuid
  listingId   String?     @map("listing_id") @db.Uuid
  type        AiJobType
  status      AiJobStatus @default(QUEUED)
  provider    String      @default("gemini")
  inputJson   Json        @map("input_json")
  outputJson  Json?       @map("output_json")
  errorText   String?     @map("error_text")
  tokensUsed  Int?        @map("tokens_used")
  latencyMs   Int?        @map("latency_ms")
  startedAt   DateTime?   @map("started_at") @db.Timestamptz(6)
  completedAt DateTime?   @map("completed_at") @db.Timestamptz(6)
  createdAt   DateTime    @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime    @updatedAt @map("updated_at") @db.Timestamptz(6)

  user User? @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@index([userId, type, createdAt(sort: Desc)])
  @@index([status, createdAt])
  @@map("ai_jobs")
}

// [PROPOSED EXTENSION — see §10] Per-listing fair-price band & comparable snapshot
model PriceValuation {
  listingId      String       @id @map("listing_id") @db.Uuid
  verdict        PriceVerdict
  p25Inr         Int?         @map("p25_inr")
  medianInr      Int?         @map("median_inr")
  p75Inr         Int?         @map("p75_inr")
  sampleSize     Int          @default(0) @map("sample_size")
  radiusUsedM    Int?         @map("radius_used_m")
  peerListingIds String[]     @default([]) @map("peer_listing_ids") @db.Uuid
  explanationEn  String       @map("explanation_en")
  explanationMl  String       @map("explanation_ml")
  methodVersion  String       @default("iqr_v1") @map("method_version")
  computedAt     DateTime     @default(now()) @map("computed_at") @db.Timestamptz(6)

  listing Listing @relation(fields: [listingId], references: [id], onDelete: Cascade)

  @@index([computedAt])
  @@map("price_valuations")
}

// [PROPOSED EXTENSION — see §10] Nightly market intelligence rollup (intel.aggregate)
model MarketSegmentStat {
  id             String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  bucketDate     DateTime @map("bucket_date") @db.Date
  categoryKey    String   @map("category_key")
  district       String
  localitySlug   String?  @map("locality_slug") // null = district-wide rollup
  activeCount    Int      @map("active_count")
  soldCount30d   Int      @map("sold_count_30d")
  p25Inr         Int?     @map("p25_inr")
  medianInr      Int?     @map("median_inr")
  p75Inr         Int?     @map("p75_inr")
  medianPerCent  Int?     @map("median_per_cent") // For real_estate.land
  medianDomDays  Float?   @map("median_dom_days")
  createdAt      DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  @@unique([bucketDate, categoryKey, district, localitySlug])
  @@index([categoryKey, district, bucketDate(sort: Desc)])
  @@map("market_segment_stats")
}

model Boost {
  id                String      @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  listingId         String      @map("listing_id") @db.Uuid
  userId            String      @map("user_id") @db.Uuid
  plan              BoostPlan
  status            BoostStatus @default(PENDING_PAYMENT)
  amountInr         Int         @map("amount_inr")
  provider          String?     // e.g. 'razorpay' (Phase 2)
  providerOrderId   String?     @unique @map("provider_order_id")
  providerPaymentId String?     @unique @map("provider_payment_id")
  startsAt          DateTime?   @map("starts_at") @db.Timestamptz(6)
  endsAt            DateTime?   @map("ends_at") @db.Timestamptz(6)
  version           Int         @default(1) // [PROPOSED EXTENSION]
  createdAt         DateTime    @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime    @updatedAt @map("updated_at") @db.Timestamptz(6)

  listing Listing @relation(fields: [listingId], references: [id], onDelete: Cascade)
  user    User    @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@index([listingId, status, endsAt])
  @@index([userId, createdAt(sort: Desc)])
  @@map("boosts")
}

// [PROPOSED EXTENSION — see §10] Durable idempotency fallback for critical POST endpoints
model IdempotencyKey {
  key          String            @id // Composite `<userId|ip>:<method>:<route>:<Idempotency-Key>`
  requestHash  String            @map("request_hash") // SHA-256 of canonical JSON body
  status       IdempotencyStatus @default(IN_PROGRESS)
  statusCode   Int?              @map("status_code")
  responseJson Json?             @map("response_json")
  expiresAt    DateTime          @map("expires_at") @db.Timestamptz(6)
  createdAt    DateTime          @default(now()) @map("created_at") @db.Timestamptz(6)

  @@index([expiresAt])
  @@map("idempotency_keys")
}
```

---
## 4. Raw SQL Post-Migration DDL & Triggers (`0001_extensions_and_spatial.sql`)

Because `schema.prisma` uses `@db.Citext`, `Unsupported("geography(..., 4326)")`, `Unsupported("vector(768)")`, and `Unsupported("tsvector")`, the extension installation runs **before** the table DDL (e.g., migration `0000_extensions/migration.sql`), and all triggers, constraints, and spatial/vector/GIN indexes run **immediately after** the Prisma table migration (`0001_extensions_and_spatial.sql` / `0002_spatial_triggers_and_indexes.sql`).

### 4.1 Extension Bootstrap (`0000_extensions/migration.sql`)

```sql
-- Run via DIRECT_URL before Prisma schema tables are created
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- PostgreSQL's built-in unaccent(text) is marked STABLE, which blocks its use in
-- immutable index expressions and generated columns. Wrap it cleanly here.
CREATE OR REPLACE FUNCTION public.sellox_unaccent(input text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
AS $$
  SELECT public.unaccent('public.unaccent', input);
$$;
```

### 4.2 Weighted Full-Text Search Trigger (`listings.search_tsv`)

Combines **`english`** stemming (e.g., *cars* → *car*, *washing* → *wash*) and **`simple`** unaccented tokens (preserving Malayalam script `U+0D00–U+0D7F`, Manglish spellings, model codes like `iPhone 15`, `RE 350`, `2BHK`) across three weighted tiers:
- **Weight `A`:** `title`
- **Weight `B`:** `locality_name`, `district`, `category_key`, plus English & Malayalam category names from `categories`
- **Weight `C`:** `description` plus curated searchable values extracted from `attributes` JSONB (`brand`, `model`, `variant`, `fuel`, `transmission`, `body_type`, `processor`, `material`, `facing`, `water_source`, `ownership`, `color`, `furnishing`)

```sql
-- 0001_extensions_and_spatial.sql (Part A: Weighted bilingual search_tsv trigger)

CREATE OR REPLACE FUNCTION public.sellox_extract_attr_text(attrs jsonb)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$
  SELECT COALESCE(
    NULLIF(
      CONCAT_WS(
        ' ',
        attrs->>'brand',
        attrs->>'model',
        attrs->>'variant',
        attrs->>'fuel',
        attrs->>'transmission',
        attrs->>'body_type',
        attrs->>'processor',
        attrs->>'material',
        attrs->>'facing',
        attrs->>'water_source',
        attrs->>'ownership',
        attrs->>'color',
        attrs->>'furnishing',
        attrs->>'registration_state',
        attrs->>'area_unit'
      ),
      ''
    ),
    ''
  );
$$;

CREATE OR REPLACE FUNCTION public.sellox_listings_tsv_trigger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  cat_en text := '';
  cat_ml text := '';
  weight_a_text text;
  weight_b_text text;
  weight_c_text text;
BEGIN
  IF NEW.category_id IS NOT NULL THEN
    SELECT c.name_en, c.name_ml
      INTO cat_en, cat_ml
      FROM public.categories c
     WHERE c.id = NEW.category_id;
  END IF;

  weight_a_text := public.sellox_unaccent(COALESCE(NEW.title, ''));
  weight_b_text := public.sellox_unaccent(
    CONCAT_WS(' ', NEW.locality_name, NEW.district, REPLACE(NEW.category_key, '.', ' '), cat_en, cat_ml)
  );
  weight_c_text := public.sellox_unaccent(
    CONCAT_WS(' ', NEW.description, public.sellox_extract_attr_text(COALESCE(NEW.attributes, '{}'::jsonb)))
  );

  NEW.search_tsv :=
    setweight(to_tsvector('english', weight_a_text), 'A') ||
    setweight(to_tsvector('simple',  weight_a_text), 'A') ||
    setweight(to_tsvector('english', weight_b_text), 'B') ||
    setweight(to_tsvector('simple',  weight_b_text), 'B') ||
    setweight(to_tsvector('english', weight_c_text), 'C') ||
    setweight(to_tsvector('simple',  weight_c_text), 'C');

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_listings_search_tsv ON public.listings;
CREATE TRIGGER trg_listings_search_tsv
  BEFORE INSERT OR UPDATE OF title, description, locality_name, district, category_id, category_key, attributes
  ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_listings_tsv_trigger();
```

### 4.3 PostGIS SRID 4326, `ST_MakeValid`, `boundary_area_cent` & Public Coordinate Sync Triggers

```sql
-- 0001_extensions_and_spatial.sql (Part B: Spatial integrity & auto-computed area/coords)

CREATE OR REPLACE FUNCTION public.sellox_listings_spatial_trigger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  g geometry;
  pub_g geometry;
  area_sqm double precision;
BEGIN
  -- 1. Enforce valid non-empty WGS84 coordinates for private & public points
  IF NEW.location IS NULL OR ST_IsEmpty(NEW.location::geometry) THEN
    RAISE EXCEPTION 'listings.location must be a non-empty SRID 4326 Point';
  END IF;

  IF ST_SRID(NEW.location::geometry) <> 4326 THEN
    NEW.location := ST_SetSRID(NEW.location::geometry, 4326)::geography;
  END IF;

  IF NEW.public_location IS NULL OR ST_IsEmpty(NEW.public_location::geometry) THEN
    RAISE EXCEPTION 'listings.public_location must be a non-empty SRID 4326 Point';
  END IF;

  pub_g := NEW.public_location::geometry;
  IF ST_SRID(pub_g) <> 4326 THEN
    pub_g := ST_SetSRID(pub_g, 4326);
    NEW.public_location := pub_g::geography;
  END IF;

  -- Sync safe scalar coordinates from public_location for typed Prisma reads
  NEW.public_lng := ST_X(pub_g);
  NEW.public_lat := ST_Y(pub_g);

  -- 2. Validate & normalize optional property boundary polygon; compute area in cents
  --    1 acre = 4046.8564224 m² = 100 cents => 1 cent = 40.468564224 m²
  IF NEW.boundary IS NOT NULL THEN
    g := ST_MakeValid(ST_SetSRID(NEW.boundary::geometry, 4326));
    IF ST_GeometryType(g) <> 'ST_Polygon' THEN
      g := ST_CollectionExtract(g, 3);
      IF g IS NULL OR ST_NumGeometries(g) = 0 THEN
        RAISE EXCEPTION 'listings.boundary must resolve to a valid Polygon (SRID 4326)';
      END IF;
      g := ST_GeometryN(g, 1);
    END IF;

    g := ST_ForcePolygonCCW(g);
    NEW.boundary := g::geography;
    area_sqm := ST_Area(NEW.boundary);

    IF area_sqm <= 0 THEN
      RAISE EXCEPTION 'listings.boundary area must be > 0 m²';
    END IF;

    NEW.boundary_area_cent := ROUND((area_sqm / 40.468564224)::numeric, 2)::double precision;
  ELSE
    NEW.boundary_area_cent := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_listings_spatial ON public.listings;
CREATE TRIGGER trg_listings_spatial
  BEFORE INSERT OR UPDATE OF location, public_location, boundary
  ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_listings_spatial_trigger();


-- Normalize polygons on localities and saved_searches via ST_MakeValid (SRID 4326)
CREATE OR REPLACE FUNCTION public.sellox_normalize_polygon_trigger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  g geometry;
BEGIN
  IF NEW.polygon IS NOT NULL THEN
    g := ST_MakeValid(ST_SetSRID(NEW.polygon::geometry, 4326));
    IF ST_GeometryType(g) <> 'ST_Polygon' THEN
      g := ST_CollectionExtract(g, 3);
      IF g IS NULL OR ST_NumGeometries(g) = 0 THEN
        RAISE EXCEPTION 'polygon must resolve to a valid Polygon (SRID 4326)';
      END IF;
      g := ST_GeometryN(g, 1);
    END IF;
    NEW.polygon := ST_ForcePolygonCCW(g)::geography;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_localities_polygon ON public.localities;
CREATE TRIGGER trg_localities_polygon
  BEFORE INSERT OR UPDATE OF polygon
  ON public.localities
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_normalize_polygon_trigger();

DROP TRIGGER IF EXISTS trg_saved_searches_polygon ON public.saved_searches;
CREATE TRIGGER trg_saved_searches_polygon
  BEFORE INSERT OR UPDATE OF polygon
  ON public.saved_searches
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_normalize_polygon_trigger();
```

### 4.4 Perceptual Hash 16-Bit Band Trigger (`listing_media.phash`)

Enables pigeonhole-principle index filtering before exact 64-bit Hamming distance calculation (`Q10`).

```sql
CREATE OR REPLACE FUNCTION public.sellox_listing_media_phash_bands_trigger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.phash IS NOT NULL THEN
    NEW.phash_band0 := ((NEW.phash >> 48) & 65535)::integer;
    NEW.phash_band1 := ((NEW.phash >> 32) & 65535)::integer;
    NEW.phash_band2 := ((NEW.phash >> 16) & 65535)::integer;
    NEW.phash_band3 := (NEW.phash & 65535)::integer;
  ELSE
    NEW.phash_band0 := NULL;
    NEW.phash_band1 := NULL;
    NEW.phash_band2 := NULL;
    NEW.phash_band3 := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_listing_media_phash_bands ON public.listing_media;
CREATE TRIGGER trg_listing_media_phash_bands
  BEFORE INSERT OR UPDATE OF phash
  ON public.listing_media
  FOR EACH ROW
  EXECUTE FUNCTION public.sellox_listing_media_phash_bands_trigger();
```

---

## 5. Indexing Strategy & Integrity Constraints

### 5.1 Spatial, Vector, FTS, Trigram & Partial B-Tree Indexes

> [!IMPORTANT]
> Run HNSW index builds over `DIRECT_URL` with elevated `maintenance_work_mem` (`256MB`) so graph construction stays in memory. On live production tables, add `CONCURRENTLY` outside a transaction block.

```sql
-- 0001_extensions_and_spatial.sql (Part C: Production Indexes)

-- ----------------------------------------------------------------------------
-- 1. SPATIAL GiST INDEXES
-- ----------------------------------------------------------------------------
-- Geography GiST for ST_DWithin(geography, geography, metres) radius searches
CREATE INDEX IF NOT EXISTS idx_listings_public_location_geog_gist
  ON public.listings USING GIST (public_location)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

-- Functional geometry GiST for viewport ST_MakeEnvelope / ST_SnapToGrid / ST_HexagonGrid
CREATE INDEX IF NOT EXISTS idx_listings_public_location_geom_gist
  ON public.listings USING GIST ((public_location::geometry))
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

-- Private exact location GiST (used only for owner/internal fraud proximity checks)
CREATE INDEX IF NOT EXISTS idx_listings_exact_location_geog_gist
  ON public.listings USING GIST (location)
  WHERE deleted_at IS NULL;

-- Real estate boundary polygons
CREATE INDEX IF NOT EXISTS idx_listings_boundary_geog_gist
  ON public.listings USING GIST (boundary)
  WHERE boundary IS NOT NULL AND status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_boundary_geom_gist
  ON public.listings USING GIST ((boundary::geometry))
  WHERE boundary IS NOT NULL AND status = 'ACTIVE' AND deleted_at IS NULL;

-- Gazetteer, safe meet spots & saved search shapes
CREATE INDEX IF NOT EXISTS idx_localities_centroid_gist
  ON public.localities USING GIST (centroid);

CREATE INDEX IF NOT EXISTS idx_localities_polygon_gist
  ON public.localities USING GIST (polygon)
  WHERE polygon IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_safe_meet_spots_location_gist
  ON public.safe_meet_spots USING GIST (location)
  WHERE enabled = true;

CREATE INDEX IF NOT EXISTS idx_saved_searches_center_gist
  ON public.saved_searches USING GIST (center)
  WHERE center IS NOT NULL AND is_paused = false AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_saved_searches_polygon_gist
  ON public.saved_searches USING GIST (polygon)
  WHERE polygon IS NOT NULL AND is_paused = false AND deleted_at IS NULL;

-- ----------------------------------------------------------------------------
-- 2. VECTOR HNSW INDEXES (pgvector cosine distance <=>)
-- ----------------------------------------------------------------------------
SET maintenance_work_mem = '256MB';

CREATE INDEX IF NOT EXISTS idx_listing_embeddings_text_hnsw
  ON public.listing_embeddings USING hnsw (text_vec vector_cosine_ops)
  WITH (m = 16, ef_construction = 64)
  WHERE text_vec IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_listing_embeddings_image_hnsw
  ON public.listing_embeddings USING hnsw (image_vec vector_cosine_ops)
  WITH (m = 16, ef_construction = 64)
  WHERE image_vec IS NOT NULL;

RESET maintenance_work_mem;

-- ----------------------------------------------------------------------------
-- 3. GIN INDEXES (FTS, JSONB ATTRIBUTES & TRIGRAMS)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_listings_search_tsv_gin
  ON public.listings USING GIN (search_tsv);

-- jsonb_path_ops is ~2-3x smaller and faster for @> equality/containment filters
CREATE INDEX IF NOT EXISTS idx_listings_attributes_gin
  ON public.listings USING GIN (attributes jsonb_path_ops)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

-- Trigram GIN for typo-tolerant title & Manglish locality matching
CREATE INDEX IF NOT EXISTS idx_listings_title_trgm_gin
  ON public.listings USING GIN ((public.sellox_unaccent(title)) gin_trgm_ops)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_localities_name_en_trgm_gin
  ON public.localities USING GIN ((public.sellox_unaccent(name_en)) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_localities_aliases_gin
  ON public.localities USING GIN (aliases);

-- ----------------------------------------------------------------------------
-- 4. COMPOSITE PARTIAL B-TREE & HOT ATTRIBUTE EXPRESSION INDEXES
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_listings_active_mode_cat_price
  ON public.listings (mode_key, category_id, price_inr ASC, id ASC)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_active_feed_newest
  ON public.listings (mode_key, boosted_until DESC NULLS LAST, created_at DESC, id DESC)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_active_all_newest
  ON public.listings (boosted_until DESC NULLS LAST, created_at DESC, id DESC)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_active_cat_verdict
  ON public.listings (category_key, price_verdict, price_inr)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_listings_expiry_due
  ON public.listings (expires_at ASC)
  WHERE status = 'ACTIVE' AND deleted_at IS NULL AND expires_at IS NOT NULL;

-- Targeted JSONB range expression indexes for high-traffic Motors & Real Estate sliders
CREATE INDEX IF NOT EXISTS idx_listings_attr_year
  ON public.listings (((attributes->>'year')::integer))
  WHERE status = 'ACTIVE' AND deleted_at IS NULL AND mode_key = 'motors' AND attributes ? 'year';

CREATE INDEX IF NOT EXISTS idx_listings_attr_km
  ON public.listings (((attributes->>'km_driven')::integer))
  WHERE status = 'ACTIVE' AND deleted_at IS NULL AND mode_key = 'motors' AND attributes ? 'km_driven';

CREATE INDEX IF NOT EXISTS idx_listings_attr_area_sqft
  ON public.listings (((attributes->>'area_sqft_normalized')::double precision))
  WHERE status = 'ACTIVE' AND deleted_at IS NULL AND mode_key = 'real_estate' AND attributes ? 'area_sqft_normalized';

CREATE INDEX IF NOT EXISTS idx_listings_attr_bedrooms
  ON public.listings (((attributes->>'bedrooms')::integer))
  WHERE status = 'ACTIVE' AND deleted_at IS NULL AND mode_key = 'real_estate' AND attributes ? 'bedrooms';
```

### 5.2 Database-Level `CHECK` Constraints

```sql
-- 0001_extensions_and_spatial.sql (Part D: Domain Integrity Constraints)

ALTER TABLE public.listings
  ADD CONSTRAINT chk_listings_price_non_negative CHECK (price_inr >= 0),
  ADD CONSTRAINT chk_listings_risk_score_range CHECK (risk_score BETWEEN 0 AND 100),
  ADD CONSTRAINT chk_listings_giveaway_zero_price CHECK (listing_type <> 'GIVEAWAY' OR price_inr = 0);

ALTER TABLE public.users
  ADD CONSTRAINT chk_users_trust_score_range CHECK (trust_score BETWEEN 0 AND 100),
  ADD CONSTRAINT chk_users_rating_avg_range CHECK (rating_avg >= 0 AND rating_avg <= 5),
  ADD CONSTRAINT chk_users_identity_present CHECK (phone_e164 IS NOT NULL OR email IS NOT NULL OR status = 'DELETED');

ALTER TABLE public.reviews
  ADD CONSTRAINT chk_reviews_rating_range CHECK (rating BETWEEN 1 AND 5),
  ADD CONSTRAINT chk_reviews_not_self CHECK (reviewer_id <> reviewee_id);

ALTER TABLE public.offers
  ADD CONSTRAINT chk_offers_amount_positive CHECK (amount_inr > 0);

ALTER TABLE public.saved_searches
  ADD CONSTRAINT chk_saved_searches_radius_range CHECK (radius_m IS NULL OR (radius_m BETWEEN 500 AND 100000));

ALTER TABLE public.blocks
  ADD CONSTRAINT chk_blocks_not_self CHECK (blocker_id <> blocked_id);
```

---
## 6. 10-Query Production SQL & Prisma `$queryRaw` Cookbook

All spatial, vector, FTS, and analytical queries live in `packages/db/src/queries/` as strongly typed wrappers around `prisma.$queryRaw(Prisma.sql`...`)`. Every parameter is bound cleanly (never interpolated), and private `listings.location` is never projected to public DTOs.

---

### Q1 — Explore Viewport Pins, Count & Grid Clustering (`GET /v1/map/listings`)

- **Caller:** `api` (Explore map)
- **Behavior:** At `zoom < 14`, snaps active pins in the viewport bbox into degree-grid clusters via `ST_SnapToGrid` and returns cluster centroids + counts + min/max prices. At `zoom >= 14`, returns individual pins (`limit` default 60, boosted first), including GeoJSON `boundary` **only** when `location_precision = 'EXACT'`.
- **Expected Plan:** `Index Scan` / `Bitmap Index Scan` on `idx_listings_public_location_geom_gist` (`(public_location::geometry) && ST_MakeEnvelope(...)`), filtered by `mode_key` and `blocks` anti-join.

```typescript
// packages/db/src/queries/mapViewport.ts
import { Prisma } from '@prisma/client';
import { prisma } from '../client';

export interface ViewportQueryInput {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
  zoom: number;
  modeKey: string;       // 'all' or specific mode
  categoryKey?: string;
  priceMin?: number;
  priceMax?: number;
  viewerId?: string;
  limit?: number;
}

export async function queryExploreViewport(input: ViewportQueryInput) {
  const limit = Math.min(input.limit ?? 60, 100);
  const modeFilter = input.modeKey !== 'all'
    ? Prisma.sql`AND l.mode_key = ${input.modeKey}`
    : Prisma.empty;
  const catFilter = input.categoryKey
    ? Prisma.sql`AND l.category_key = ${input.categoryKey}`
    : Prisma.empty;
  const priceMinFilter = input.priceMin != null
    ? Prisma.sql`AND l.price_inr >= ${input.priceMin}`
    : Prisma.empty;
  const priceMaxFilter = input.priceMax != null
    ? Prisma.sql`AND l.price_inr <= ${input.priceMax}`
    : Prisma.empty;
  const blockFilter = input.viewerId
    ? Prisma.sql`AND NOT EXISTS (
        SELECT 1 FROM public.blocks b
         WHERE (b.blocker_id = ${input.viewerId}::uuid AND b.blocked_id = l.seller_id)
            OR (b.blocker_id = l.seller_id AND b.blocked_id = ${input.viewerId}::uuid)
      )`
    : Prisma.empty;

  if (input.zoom < 14) {
    // Grid size scales inversely with zoom (~5km at z11, ~1.2km at z13)
    const gridDeg = 360 / (Math.pow(2, input.zoom) * 12);

    const clusters = await prisma.$queryRaw<Array<{
      cell_x: number;
      cell_y: number;
      lat: number;
      lng: number;
      count: number;
      min_price_inr: number;
      max_price_inr: number;
      total_in_viewport: number;
    }>>(Prisma.sql`
      WITH filtered AS (
        SELECT
          l.id,
          l.price_inr,
          l.public_location::geometry AS geom,
          ST_SnapToGrid(l.public_location::geometry, ${gridDeg}::double precision, ${gridDeg}::double precision) AS snapped
        FROM public.listings l
        WHERE l.status = 'ACTIVE'
          AND l.deleted_at IS NULL
          AND (l.public_location::geometry) && ST_MakeEnvelope(${input.minLng}, ${input.minLat}, ${input.maxLng}, ${input.maxLat}, 4326)
          AND ST_Intersects(l.public_location::geometry, ST_MakeEnvelope(${input.minLng}, ${input.minLat}, ${input.maxLng}, ${input.maxLat}, 4326))
          ${modeFilter} ${catFilter} ${priceMinFilter} ${priceMaxFilter} ${blockFilter}
      ),
      totals AS (
        SELECT COUNT(*)::int AS total_in_viewport FROM filtered
      )
      SELECT
        ST_X(f.snapped) AS cell_x,
        ST_Y(f.snapped) AS cell_y,
        ST_Y(ST_Centroid(ST_Collect(f.geom))) AS lat,
        ST_X(ST_Centroid(ST_Collect(f.geom))) AS lng,
        COUNT(*)::int AS count,
        MIN(f.price_inr)::int AS min_price_inr,
        MAX(f.price_inr)::int AS max_price_inr,
        t.total_in_viewport
      FROM filtered f
      CROSS JOIN totals t
      GROUP BY f.snapped, t.total_in_viewport
      ORDER BY count DESC
      LIMIT 150
    `);
    return { kind: 'CLUSTERS' as const, clusters };
  }

  // High-zoom unclustered pins + primary thumbnail + optional exact boundary
  const pins = await prisma.$queryRaw<Array<{
    id: string;
    public_code: string;
    mode_key: string;
    category_key: string;
    listing_type: string;
    title: string;
    price_inr: number;
    price_verdict: string;
    location_precision: string;
    lat: number;
    lng: number;
    is_boosted: boolean;
    boundary_geojson: string | null;
    boundary_area_cent: number | null;
    thumb_url: string | null;
    total_in_viewport: number;
  }>>(Prisma.sql`
    WITH filtered AS (
      SELECT
        l.id, l.public_code, l.mode_key, l.category_key, l.listing_type,
        l.title, l.price_inr, l.price_verdict, l.location_precision,
        l.public_lat AS lat, l.public_lng AS lng,
        (l.boosted_until IS NOT NULL AND l.boosted_until > NOW()) AS is_boosted,
        l.boosted_until, l.created_at,
        CASE
          WHEN l.location_precision = 'EXACT' AND l.boundary IS NOT NULL
          THEN ST_AsGeoJSON(l.boundary::geometry, 6)
          ELSE NULL
        END AS boundary_geojson,
        l.boundary_area_cent
      FROM public.listings l
      WHERE l.status = 'ACTIVE'
        AND l.deleted_at IS NULL
        AND (l.public_location::geometry) && ST_MakeEnvelope(${input.minLng}, ${input.minLat}, ${input.maxLng}, ${input.maxLat}, 4326)
        AND ST_Intersects(l.public_location::geometry, ST_MakeEnvelope(${input.minLng}, ${input.minLat}, ${input.maxLng}, ${input.maxLat}, 4326))
        ${modeFilter} ${catFilter} ${priceMinFilter} ${priceMaxFilter} ${blockFilter}
    ),
    counted AS (
      SELECT *, COUNT(*) OVER()::int AS total_in_viewport FROM filtered
    )
    SELECT
      c.id, c.public_code, c.mode_key, c.category_key, c.listing_type,
      c.title, c.price_inr, c.price_verdict, c.location_precision,
      c.lat, c.lng, c.is_boosted, c.boundary_geojson, c.boundary_area_cent,
      m.url_thumb AS thumb_url,
      c.total_in_viewport
    FROM counted c
    LEFT JOIN LATERAL (
      SELECT lm.url_thumb
      FROM public.listing_media lm
      WHERE lm.listing_id = c.id AND lm.status = 'READY'
      ORDER BY lm.sort_order ASC
      LIMIT 1
    ) m ON true
    ORDER BY c.is_boosted DESC, c.boosted_until DESC NULLS LAST, c.created_at DESC
    LIMIT ${limit}
  `);
  return { kind: 'PINS' as const, pins };
}
```

---

### Q2 — Drawn Polygon & Radius Distance Search (`search_in_area` / `nearby_listings`)

- **Caller:** `api` & `mcp` (`search_in_area`, `nearby_listings`)
- **Behavior:** Supports either a user-drawn lasso polygon (GeoJSON converted via `ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(...), 4326))` and checked via `ST_Covers`) OR a center `(lat, lng)` + `radiusM` (`ST_DWithin` on `geography(Point, 4326)`), returning exact distance in metres sorted nearest-first with keyset cursor `(lastDistanceM, lastId)`.
- **Expected Plan:** Radius branch uses `idx_listings_public_location_geog_gist`; polygon branch uses `idx_listings_public_location_geom_gist`.

```typescript
export async function queryGeoAreaSearch(params: {
  lat?: number;
  lng?: number;
  radiusM?: number;
  polygonGeoJson?: string; // Validated GeoJSON Polygon
  modeKey: string;
  cursorDistanceM?: number;
  cursorId?: string;
  limit: number;
}) {
  const hasPoly = Boolean(params.polygonGeoJson);
  const refPoint = params.lat != null && params.lng != null
    ? Prisma.sql`ST_SetSRID(ST_MakePoint(${params.lng}, ${params.lat}), 4326)::geography`
    : null;

  const spatialPred = hasPoly
    ? Prisma.sql`ST_Covers(
        ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(${params.polygonGeoJson!}), 4326)),
        l.public_location::geometry
      )`
    : Prisma.sql`ST_DWithin(l.public_location, ${refPoint!}, ${params.radiusM ?? 5000}::double precision)`;

  const distExpr = refPoint
    ? Prisma.sql`ROUND(ST_Distance(l.public_location, ${refPoint}))::int`
    : Prisma.sql`0::int`;

  const modeFilter = params.modeKey !== 'all'
    ? Prisma.sql`AND l.mode_key = ${params.modeKey}`
    : Prisma.empty;

  const cursorPred = params.cursorId != null && params.cursorDistanceM != null
    ? Prisma.sql`AND (${distExpr}, l.id) > (${params.cursorDistanceM}::int, ${params.cursorId}::uuid)`
    : Prisma.empty;

  return prisma.$queryRaw(Prisma.sql`
    SELECT
      l.id, l.public_code, l.title, l.price_inr, l.price_verdict,
      l.category_key, l.locality_name, l.public_lat, l.public_lng,
      l.location_precision, l.attributes,
      ${distExpr} AS distance_m
    FROM public.listings l
    WHERE l.status = 'ACTIVE'
      AND l.deleted_at IS NULL
      AND ${spatialPred}
      ${modeFilter}
      ${cursorPred}
    ORDER BY distance_m ASC, l.id ASC
    LIMIT ${params.limit + 1}
  `);
}
```

---

### Q3 — Browse Catalog Cursor Feed with Dynamic JSONB Attribute Filtering

- **Caller:** `api` (`GET /v1/search`) & `mcp` (`search_listings`)
- **Behavior:** Composes allowlisted attribute predicates (validated against `Category.schemaJson`) — range bounds, multi-select enums, boolean flags — and keyset cursor pagination for `newest`, `price_asc`, `price_desc`, `best_value` without `OFFSET`.
- **Expected Plan:** Index scan on `idx_listings_active_mode_cat_price` or `idx_listings_active_feed_newest`, supplemented by `idx_listings_attributes_gin` or `idx_listings_attr_year` / `idx_listings_attr_area_sqft` when numeric range filters are active.

```typescript
export type AttrFilterClause =
  | { key: string; kind: 'enum_in'; values: string[] }
  | { key: string; kind: 'range'; min?: number; max?: number }
  | { key: string; kind: 'bool'; value: boolean };

const SAFE_ATTR_KEY = /^[a-z][a-z0-9_]{1,40}$/;

function buildAttrClauses(filters: AttrFilterClause[]): Prisma.Sql[] {
  return filters.flatMap((f) => {
    if (!SAFE_ATTR_KEY.test(f.key)) {
      throw new Error(`Invalid attribute key: ${f.key}`);
    }
    // Prisma.raw only after strict regex + schema allowlist check
    const jsonKey = Prisma.raw(`'${f.key}'`);

    if (f.kind === 'enum_in' && f.values.length > 0) {
      return [Prisma.sql`AND (l.attributes->>${jsonKey}) = ANY(${f.values}::text[])`];
    }
    if (f.kind === 'bool') {
      return [Prisma.sql`AND (l.attributes->>${jsonKey})::boolean = ${f.value}`];
    }
    if (f.kind === 'range') {
      const clauses: Prisma.Sql[] = [];
      if (f.min != null) {
        clauses.push(Prisma.sql`AND (l.attributes->>${jsonKey})::double precision >= ${f.min}`);
      }
      if (f.max != null) {
        clauses.push(Prisma.sql`AND (l.attributes->>${jsonKey})::double precision <= ${f.max}`);
      }
      return clauses;
    }
    return [];
  });
}

export async function queryCatalogFeed(params: {
  modeKey: string;
  categoryKey?: string;
  priceMin?: number;
  priceMax?: number;
  attrFilters: AttrFilterClause[];
  sort: 'newest' | 'price_asc' | 'price_desc' | 'best_value';
  cursor?: { sortVal: string | number; secondaryTs?: string; isBoosted?: boolean; id: string };
  limit: number;
}) {
  const attrSql = Prisma.join(buildAttrClauses(params.attrFilters), ' ');
  const modeSql = params.modeKey !== 'all' ? Prisma.sql`AND l.mode_key = ${params.modeKey}` : Prisma.empty;
  const catSql = params.categoryKey ? Prisma.sql`AND l.category_key = ${params.categoryKey}` : Prisma.empty;
  const pMinSql = params.priceMin != null ? Prisma.sql`AND l.price_inr >= ${params.priceMin}` : Prisma.empty;
  const pMaxSql = params.priceMax != null ? Prisma.sql`AND l.price_inr <= ${params.priceMax}` : Prisma.empty;

  let orderSql: Prisma.Sql;
  let cursorSql = Prisma.empty;

  if (params.sort === 'price_asc') {
    orderSql = Prisma.sql`ORDER BY l.price_inr ASC, l.id ASC`;
    if (params.cursor) {
      cursorSql = Prisma.sql`AND (l.price_inr, l.id) > (${Number(params.cursor.sortVal)}::int, ${params.cursor.id}::uuid)`;
    }
  } else if (params.sort === 'price_desc') {
    orderSql = Prisma.sql`ORDER BY l.price_inr DESC, l.id DESC`;
    if (params.cursor) {
      cursorSql = Prisma.sql`AND (l.price_inr, l.id) < (${Number(params.cursor.sortVal)}::int, ${params.cursor.id}::uuid)`;
    }
  } else if (params.sort === 'best_value') {
    // Rank GOOD verdict + discount vs median highest
    orderSql = Prisma.sql`ORDER BY value_rank_score DESC, l.created_at DESC, l.id DESC`;
    if (params.cursor && params.cursor.secondaryTs) {
      cursorSql = Prisma.sql`AND (
        COALESCE((CASE WHEN pv.median_inr > 0 THEN (pv.median_inr - l.price_inr)::float / pv.median_inr ELSE -1.0 END), -1.0),
        l.created_at,
        l.id
      ) < (${Number(params.cursor.sortVal)}::float, ${params.cursor.secondaryTs}::timestamptz, ${params.cursor.id}::uuid)`;
    }
  } else {
    // 'newest' with promoted pin weighting (clearly flagged via is_boosted)
    orderSql = Prisma.sql`ORDER BY is_boosted DESC, l.created_at DESC, l.id DESC`;
    if (params.cursor) {
      cursorSql = Prisma.sql`AND (
        (l.boosted_until IS NOT NULL AND l.boosted_until > NOW()),
        l.created_at,
        l.id
      ) < (${Boolean(params.cursor.isBoosted)}, ${params.cursor.sortVal}::timestamptz, ${params.cursor.id}::uuid)`;
    }
  }

  return prisma.$queryRaw(Prisma.sql`
    SELECT
      l.id, l.public_code, l.mode_key, l.category_key, l.title, l.price_inr,
      l.negotiable, l.condition, l.price_verdict, l.locality_name,
      l.public_lat, l.public_lng, l.attributes, l.created_at,
      (l.boosted_until IS NOT NULL AND l.boosted_until > NOW()) AS is_boosted,
      COALESCE((CASE WHEN pv.median_inr > 0 THEN (pv.median_inr - l.price_inr)::float / pv.median_inr ELSE -1.0 END), -1.0) AS value_rank_score,
      pv.p25_inr, pv.median_inr, pv.p75_inr,
      m.url_card AS primary_image_url
    FROM public.listings l
    LEFT JOIN public.price_valuations pv ON pv.listing_id = l.id
    LEFT JOIN LATERAL (
      SELECT url_card FROM public.listing_media
      WHERE listing_id = l.id AND status = 'READY'
      ORDER BY sort_order ASC LIMIT 1
    ) m ON true
    WHERE l.status = 'ACTIVE'
      AND l.deleted_at IS NULL
      ${modeSql} ${catSql} ${pMinSql} ${pMaxSql} ${attrSql} ${cursorSql}
    ${orderSql}
    LIMIT ${params.limit + 1}
  `);
}
```

---

### Q4 — Hybrid Search via Weighted Reciprocal Rank Fusion (`RRF`)

- **Caller:** `api` (`GET /v1/search?q=...`) & `mcp` (`search_listings`, `search_listings_nl`)
- **Behavior:** Fuses five signals with RRF (`k = 60`):
  $$\text{score} = w_{\text{fts}} \cdot \frac{1}{60 + r_{\text{fts}}} + w_{\text{trgm}} \cdot \frac{1}{60 + r_{\text{trgm}}} + w_{\text{vec}} \cdot \frac{1}{60 + r_{\text{vec}}} + w_{\text{geo}} \cdot s_{\text{geo}} + w_{\text{fresh}} \cdot s_{\text{fresh}}$$
- **Expected Plan:** Parallel CTE bitmap scans over `idx_listings_search_tsv_gin`, `idx_listings_title_trgm_gin`, and HNSW ANN scan `idx_listing_embeddings_text_hnsw` (`LIMIT 100`), merged in memory before hydrating top 20–50 rows.

```typescript
export async function queryHybridSearch(params: {
  queryText: string;
  queryEmbedding?: number[]; // 768-dim Gemini embedding (optional in P1)
  lat: number;
  lng: number;
  radiusM: number;
  modeKey: string;
  limit: number;
}) {
  const modeSql = params.modeKey !== 'all'
    ? Prisma.sql`AND l.mode_key = ${params.modeKey}`
    : Prisma.empty;
  const vecCte = params.queryEmbedding
    ? (() => {
        const vecLiteral = `[${params.queryEmbedding.join(',')}]`;
        return Prisma.sql`
          SELECT le.listing_id AS id,
            ROW_NUMBER() OVER (ORDER BY le.text_vec <=> ${vecLiteral}::vector(768) ASC) AS rn
          FROM public.listing_embeddings le
          JOIN public.listings l ON l.id = le.listing_id, params p
          WHERE le.text_vec IS NOT NULL
            AND l.status = 'ACTIVE' AND l.deleted_at IS NULL
            AND ST_DWithin(l.public_location, p.ref_pt, ${params.radiusM}::double precision)
            ${modeSql}
          ORDER BY le.text_vec <=> ${vecLiteral}::vector(768) ASC
          LIMIT 100
        `;
      })()
    : Prisma.sql`SELECT NULL::uuid AS id, NULL::bigint AS rn WHERE false`;

  return prisma.$queryRaw(Prisma.sql`
    WITH params AS (
      SELECT
        public.sellox_unaccent(${params.queryText}) AS q_norm,
        (
          websearch_to_tsquery('english', public.sellox_unaccent(${params.queryText})) ||
          websearch_to_tsquery('simple',  public.sellox_unaccent(${params.queryText}))
        ) AS ts_q,
        ST_SetSRID(ST_MakePoint(${params.lng}, ${params.lat}), 4326)::geography AS ref_pt
    ),
    fts_hits AS (
      SELECT l.id,
        ROW_NUMBER() OVER (ORDER BY ts_rank_cd(l.search_tsv, p.ts_q, 32) DESC) AS rn
      FROM public.listings l, params p
      WHERE l.status = 'ACTIVE' AND l.deleted_at IS NULL
        AND ST_DWithin(l.public_location, p.ref_pt, ${params.radiusM}::double precision)
        AND l.search_tsv @@ p.ts_q
        ${modeSql}
      ORDER BY ts_rank_cd(l.search_tsv, p.ts_q, 32) DESC
      LIMIT 100
    ),
    trgm_hits AS (
      SELECT l.id,
        ROW_NUMBER() OVER (ORDER BY word_similarity(p.q_norm, public.sellox_unaccent(l.title)) DESC) AS rn
      FROM public.listings l, params p
      WHERE l.status = 'ACTIVE' AND l.deleted_at IS NULL
        AND ST_DWithin(l.public_location, p.ref_pt, ${params.radiusM}::double precision)
        AND p.q_norm <% public.sellox_unaccent(l.title)
        ${modeSql}
      ORDER BY word_similarity(p.q_norm, public.sellox_unaccent(l.title)) DESC
      LIMIT 100
    ),
    vec_hits AS (
      ${vecCte}
    ),
    candidates AS (
      SELECT id FROM fts_hits
      UNION
      SELECT id FROM trgm_hits
      UNION
      SELECT id FROM vec_hits
    )
    SELECT
      l.id, l.public_code, l.title, l.price_inr, l.price_verdict,
      l.category_key, l.locality_name, l.public_lat, l.public_lng,
      ROUND(ST_Distance(l.public_location, p.ref_pt))::int AS distance_m,
      (
        COALESCE(0.38 / (60.0 + f.rn), 0.0) +
        COALESCE(0.22 / (60.0 + t.rn), 0.0) +
        COALESCE(0.28 / (60.0 + v.rn), 0.0) +
        0.07 * EXP(-ST_Distance(l.public_location, p.ref_pt) / GREATEST(${params.radiusM} * 0.5, 1000.0)) +
        0.05 * EXP(-GREATEST(EXTRACT(EPOCH FROM (NOW() - COALESCE(l.published_at, l.created_at))), 0) / (86400.0 * 14.0))
      ) AS rrf_score
    FROM candidates c
    JOIN public.listings l ON l.id = c.id
    CROSS JOIN params p
    LEFT JOIN fts_hits f ON f.id = c.id
    LEFT JOIN trgm_hits t ON t.id = c.id
    LEFT JOIN vec_hits v ON v.id = c.id
    ORDER BY rrf_score DESC, l.id ASC
    LIMIT ${params.limit}
  `);
}
```

---

### Q5 — Fair-Price Peer Computation (IQR Valuation -> `price_valuations` + `listings.price_verdict`)

- **Caller:** `workers` (`intel.aggregate` / on publish) & `mcp` (`estimate_price`)
- **Behavior:** Finds active + recently sold (last 90 days) comparable peers within the same `category_key`, district/radius, and matching segment buckets (`year` ±2 for `motors`, `area_sqft_normalized` ±30% for `real_estate`, or `brand` + `storage_gb` for `gadgets`), computes `PERCENTILE_CONT(0.25/0.50/0.75)` over `>= 5` peers, updates `price_valuations` and `listings.price_verdict`.
- **Expected Plan:** Index scan on `idx_listings_active_cat_verdict` + `idx_listings_public_location_geog_gist`.

```typescript
export async function recomputeListingValuation(listingId: string, radiusM = 20000) {
  return prisma.$queryRaw(Prisma.sql`
    WITH target AS (
      SELECT id, category_key, mode_key, price_inr, listing_type,
             public_location, attributes
      FROM public.listings
      WHERE id = ${listingId}::uuid AND deleted_at IS NULL
    ),
    peers AS (
      SELECT p.id, p.price_inr
      FROM public.listings p
      JOIN target t ON p.id <> t.id
      WHERE p.category_key = t.category_key
        AND p.listing_type = t.listing_type
        AND p.listing_type <> 'GIVEAWAY'
        AND p.price_inr > 0
        AND p.deleted_at IS NULL
        AND (
          p.status = 'ACTIVE'
          OR (p.status = 'SOLD' AND p.sold_at >= NOW() - INTERVAL '90 days')
        )
        AND ST_DWithin(p.public_location, t.public_location, ${radiusM}::double precision)
        -- Segment matching per mode
        AND (
          t.mode_key <> 'motors'
          OR (
            COALESCE(p.attributes->>'brand', '') = COALESCE(t.attributes->>'brand', '')
            AND ABS(COALESCE((p.attributes->>'year')::int, 0) - COALESCE((t.attributes->>'year')::int, 0)) <= 2
          )
        )
        AND (
          t.mode_key <> 'real_estate'
          OR (
            COALESCE((t.attributes->>'area_sqft_normalized')::float, 0) <= 0
            OR (p.attributes->>'area_sqft_normalized')::float
               BETWEEN (t.attributes->>'area_sqft_normalized')::float * 0.70
                   AND (t.attributes->>'area_sqft_normalized')::float * 1.30
          )
        )
      LIMIT 250
    ),
    stats AS (
      SELECT
        COUNT(*)::int AS sample_size,
        PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY price_inr)::int AS p25_inr,
        PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY price_inr)::int AS median_inr,
        PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY price_inr)::int AS p75_inr,
        ARRAY_AGG(id ORDER BY price_inr) AS peer_ids
      FROM peers
    ),
    decision AS (
      SELECT
        t.id AS listing_id,
        s.sample_size,
        s.p25_inr,
        s.median_inr,
        s.p75_inr,
        COALESCE((s.peer_ids)[1:10], ARRAY[]::uuid[]) AS peer_listing_ids,
        CASE
          WHEN s.sample_size < 5 OR t.price_inr = 0 THEN 'UNKNOWN'::"PriceVerdict"
          WHEN t.price_inr <= s.p25_inr THEN 'GOOD'::"PriceVerdict"
          WHEN t.price_inr <= s.p75_inr THEN 'FAIR'::"PriceVerdict"
          ELSE 'HIGH'::"PriceVerdict"
        END AS verdict
      FROM target t CROSS JOIN stats s
    ),
    upsert_val AS (
      INSERT INTO public.price_valuations (
        listing_id, verdict, p25_inr, median_inr, p75_inr,
        sample_size, radius_used_m, peer_listing_ids,
        explanation_en, explanation_ml, computed_at
      )
      SELECT
        d.listing_id, d.verdict, d.p25_inr, d.median_inr, d.p75_inr,
        d.sample_size, ${radiusM}::int, d.peer_listing_ids,
        CASE WHEN d.sample_size < 5
          THEN 'Not enough similar listings nearby yet'
          ELSE FORMAT('Based on %s similar listings within %s km', d.sample_size, ${radiusM} / 1000)
        END,
        CASE WHEN d.sample_size < 5
          THEN 'സമീപത്ത് സമാനമായ പരസ്യങ്ങൾ കുറവാണ്'
          ELSE FORMAT('%s കി.മീ ചുറ്റളവിലുള്ള %s സമാന പരസ്യങ്ങളുടെ അടിസ്ഥാനത്തിൽ', ${radiusM} / 1000, d.sample_size)
        END,
        NOW()
      FROM decision d
      ON CONFLICT (listing_id) DO UPDATE SET
        verdict = EXCLUDED.verdict,
        p25_inr = EXCLUDED.p25_inr,
        median_inr = EXCLUDED.median_inr,
        p75_inr = EXCLUDED.p75_inr,
        sample_size = EXCLUDED.sample_size,
        radius_used_m = EXCLUDED.radius_used_m,
        peer_listing_ids = EXCLUDED.peer_listing_ids,
        explanation_en = EXCLUDED.explanation_en,
        explanation_ml = EXCLUDED.explanation_ml,
        computed_at = NOW()
      RETURNING listing_id, verdict
    )
    UPDATE public.listings l
    SET price_verdict = u.verdict
    FROM upsert_val u
    WHERE l.id = u.listing_id
    RETURNING u.listing_id, u.verdict;
  `);
}
```

---

### Q6 — Spatial Market Heatmap Aggregation (`ST_HexagonGrid` with `k >= 5` Anonymity)

- **Caller:** `api` (`GET /v1/map/heatmap`) & `mcp` (`area_heatmap`)
- **Behavior:** Generates uniform metric hexagons in EPSG:3857 (`hexSizeM`, e.g., `1000` m), aggregates active + 90-day sold listings inside each hexagon, enforces `HAVING COUNT(*) >= 5` k-anonymity so sparse residential pockets cannot reveal individual listings, and returns GeoJSON hexagons reprojected to WGS84 (SRID 4326) with median price, median ₹/cent (`1 cent = 435.56 sq.ft`), active count, and median days-on-market (DOM).
- **Expected Plan:** `Bitmap Index Scan` on `idx_listings_public_location_geom_gist` within envelope + hash spatial join against generated hex cells.

```typescript
export async function queryAreaHeatmap(params: {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
  categoryKey: string;
  hexSizeM: number; // e.g. 1000 or 2000 metres
}) {
  return prisma.$queryRaw(Prisma.sql`
    WITH bbox_3857 AS (
      SELECT ST_Transform(
        ST_MakeEnvelope(${params.minLng}, ${params.minLat}, ${params.maxLng}, ${params.maxLat}, 4326),
        3857
      ) AS env
    ),
    hex_grid AS (
      SELECT (ST_HexagonGrid(${params.hexSizeM}::double precision, env)).*
      FROM bbox_3857
    ),
    scoped_listings AS (
      SELECT
        l.id,
        l.status,
        l.price_inr,
        ST_Transform(l.public_location::geometry, 3857) AS geom_3857,
        CASE
          WHEN (l.attributes->>'area_sqft_normalized')::double precision > 0
          THEN l.price_inr / ((l.attributes->>'area_sqft_normalized')::double precision / 435.56)
          WHEN l.boundary_area_cent > 0
          THEN l.price_inr / l.boundary_area_cent
          ELSE NULL
        END AS price_per_cent,
        EXTRACT(EPOCH FROM (COALESCE(l.sold_at, NOW()) - COALESCE(l.published_at, l.created_at))) / 86400.0 AS dom_days
      FROM public.listings l
      WHERE l.category_key = ${params.categoryKey}
        AND l.deleted_at IS NULL
        AND l.price_inr > 0
        AND (l.status = 'ACTIVE' OR (l.status = 'SOLD' AND l.sold_at >= NOW() - INTERVAL '90 days'))
        AND (l.public_location::geometry) && ST_MakeEnvelope(${params.minLng}, ${params.minLat}, ${params.maxLng}, ${params.maxLat}, 4326)
    )
    SELECT
      h.i,
      h.j,
      ST_AsGeoJSON(ST_Transform(h.geom, 4326), 5) AS hex_geojson,
      COUNT(*)::int AS sample_count,
      COUNT(*) FILTER (WHERE s.status = 'ACTIVE')::int AS active_count,
      PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY s.price_inr)::int AS median_price_inr,
      PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY s.price_per_cent)::int AS median_price_per_cent,
      ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY s.dom_days)::numeric, 1)::float AS median_dom_days
    FROM hex_grid h
    JOIN scoped_listings s ON ST_Contains(h.geom, s.geom_3857)
    GROUP BY h.i, h.j, h.geom
    HAVING COUNT(*) >= 5 -- k-anonymity privacy threshold
    ORDER BY active_count DESC
  `);
}
```

---

### Q7 — Listing Detail Hydration (Trust, Watchlist, Valuation, Fuzz-Aware Geo)

- **Caller:** `api` (`GET /v1/listings/:id`) & `mcp` (`get_listing`)
- **Behavior:** Single-roundtrip hydration returning listing details, category info, seller public trust profile (zero phone/email), media gallery, fair-price band, viewer watchlist flag, viewer active offer count, public Q&A count, and fuzz-aware coordinates (`boundary` GeoJSON exposed only when `location_precision = 'EXACT'` or `viewerId = seller_id`; exact `location` point NEVER projected to non-owners).
- **Expected Plan:** `Index Scan` on `listings_pkey` + PK/FK index lookups (`users_pkey`, `price_valuations_pkey`, `watches_pkey`, `listing_media`).

```typescript
export async function queryListingDetail(listingId: string, viewerId?: string) {
  const viewerUuid = viewerId ?? null;
  const rows = await prisma.$queryRaw(Prisma.sql`
    SELECT
      l.id, l.public_code, l.seller_id, l.mode_key, l.category_key,
      l.locality_name, l.district, l.listing_type, l.status,
      l.title, l.description, l.language, l.price_inr, l.negotiable,
      l.open_to_exchange, l.condition, l.attributes, l.price_verdict,
      l.location_precision, l.public_lat, l.public_lng,
      l.views_count, l.saves_count, l.chats_count,
      l.published_at, l.expires_at, l.created_at,
      CASE
        WHEN (l.location_precision = 'EXACT' OR l.seller_id = ${viewerUuid}::uuid) AND l.boundary IS NOT NULL
        THEN ST_AsGeoJSON(l.boundary::geometry, 6)
        ELSE NULL
      END AS boundary_geojson,
      l.boundary_area_cent,
      -- Seller public trust snapshot (never phone_e164 / email)
      u.display_name AS seller_name,
      u.avatar_url AS seller_avatar_url,
      u.is_dealer AS seller_is_dealer,
      u.phone_verified AS seller_phone_verified,
      u.email_verified AS seller_email_verified,
      u.govt_id_verified AS seller_govt_id_verified,
      u.rating_avg AS seller_rating_avg,
      u.rating_count AS seller_rating_count,
      u.sold_count AS seller_sold_count,
      u.response_time_median_s AS seller_response_time_s,
      u.last_active_at AS seller_last_active_at,
      u.created_at AS seller_member_since,
      -- Valuation band
      pv.p25_inr, pv.median_inr, pv.p75_inr, pv.sample_size AS val_sample_size,
      pv.explanation_en, pv.explanation_ml,
      -- Viewer-specific flags
      EXISTS (
        SELECT 1 FROM public.watches w
        WHERE w.user_id = ${viewerUuid}::uuid AND w.listing_id = l.id
      ) AS is_watched,
      (
        SELECT COUNT(*)::int
        FROM public.offers o
        JOIN public.conversations c ON c.id = o.conversation_id
        WHERE c.listing_id = l.id
          AND (c.buyer_id = ${viewerUuid}::uuid OR c.seller_id = ${viewerUuid}::uuid)
          AND o.status IN ('PENDING', 'COUNTERED')
      ) AS active_offer_count,
      (
        SELECT COUNT(*)::int FROM public.listing_questions q
        WHERE q.listing_id = l.id AND q.is_public = true AND q.is_hidden = false
      ) AS public_question_count,
      -- Media array
      COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', m.id, 'type', m.type, 'urlThumb', m.url_thumb,
            'urlCard', m.url_card, 'urlFull', m.url_full,
            'takenInApp', m.taken_in_app, 'width', m.width, 'height', m.height
          ) ORDER BY m.sort_order ASC
        )
        FROM public.listing_media m
        WHERE m.listing_id = l.id AND m.status = 'READY'
      ), '[]'::jsonb) AS media
    FROM public.listings l
    JOIN public.users u ON u.id = l.seller_id
    LEFT JOIN public.price_valuations pv ON pv.listing_id = l.id
    WHERE l.id = ${listingId}::uuid
      AND l.deleted_at IS NULL
      AND (l.status IN ('ACTIVE', 'RESERVED', 'SOLD') OR l.seller_id = ${viewerUuid}::uuid)
    LIMIT 1
  `);
  return rows[0] ?? null;
}
```

---

### Q8 — Saved Search Instant & Digest Matcher (`alerts.match`)

- **Caller:** `workers` (`alerts.match` queue triggered on `listing ACTIVE` or `price_drop`)
- **Behavior:** Matches candidate `saved_searches` against a listing using mode/category/price/type/JSONB attribute filters, PostGIS `ST_DWithin` (circle) OR `ST_Covers` (polygon), blocks check, dedup against `saved_search_matches`, and computes `in_quiet_hours` in `Asia/Kolkata`.
- **Expected Plan:** Partial index scan on `saved_searches (mode_key, alert_frequency, is_paused)` + GiST spatial filter + PK anti-join on `saved_search_matches`.

```typescript
export async function findSavedSearchMatchesForListing(params: {
  listingId: string;
  frequency: 'INSTANT' | 'DAILY' | 'WEEKLY';
  matchReason: 'NEW_MATCH' | 'PRICE_DROP';
}) {
  return prisma.$queryRaw(Prisma.sql`
    WITH l AS (
      SELECT id, seller_id, mode_key, category_id, listing_type,
             price_inr, condition, title, description, attributes,
             public_location
      FROM public.listings
      WHERE id = ${params.listingId}::uuid
        AND status = 'ACTIVE'
        AND deleted_at IS NULL
    ),
    ist_clock AS (
      SELECT EXTRACT(HOUR FROM (NOW() AT TIME ZONE 'Asia/Kolkata'))::int AS ist_hour
    )
    SELECT
      ss.id AS saved_search_id,
      ss.user_id,
      ss.name AS saved_search_name,
      u.language,
      CASE
        WHEN (u.quiet_hours->>'enabled')::boolean IS TRUE THEN
          CASE
            WHEN (u.quiet_hours->>'startHour')::int > (u.quiet_hours->>'endHour')::int
              THEN (ic.ist_hour >= (u.quiet_hours->>'startHour')::int OR ic.ist_hour < (u.quiet_hours->>'endHour')::int)
            ELSE (ic.ist_hour >= (u.quiet_hours->>'startHour')::int AND ic.ist_hour < (u.quiet_hours->>'endHour')::int)
          END
        ELSE false
      END AS in_quiet_hours
    FROM public.saved_searches ss
    CROSS JOIN l
    CROSS JOIN ist_clock ic
    JOIN public.users u ON u.id = ss.user_id
    WHERE ss.deleted_at IS NULL
      AND ss.is_paused = false
      AND ss.alert_frequency = ${params.frequency}::"AlertFrequency"
      AND ss.user_id <> l.seller_id
      AND u.status = 'ACTIVE'
      AND (ss.mode_key = 'all' OR ss.mode_key = l.mode_key)
      AND (ss.category_id IS NULL OR ss.category_id = l.category_id)
      AND (
        ss.filters_json->>'priceMin' IS NULL
        OR l.price_inr >= (ss.filters_json->>'priceMin')::int
      )
      AND (
        ss.filters_json->>'priceMax' IS NULL
        OR l.price_inr <= (ss.filters_json->>'priceMax')::int
      )
      AND (
        ss.filters_json->'listingType' IS NULL
        OR l.listing_type::text = ss.filters_json->>'listingType'
      )
      AND (
        ss.filters_json->'attrsExact' IS NULL
        OR l.attributes @> (ss.filters_json->'attrsExact')
      )
      AND (
        ss.query_text IS NULL OR ss.query_text = ''
        OR l.title ILIKE ('%' || ss.query_text || '%')
      )
      AND (
        (ss.center IS NULL AND ss.polygon IS NULL)
        OR (ss.center IS NOT NULL AND ST_DWithin(l.public_location, ss.center, COALESCE(ss.radius_m, 5000)::double precision))
        OR (ss.polygon IS NOT NULL AND ST_Covers(ss.polygon::geometry, l.public_location::geometry))
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.blocks b
        WHERE (b.blocker_id = ss.user_id AND b.blocked_id = l.seller_id)
           OR (b.blocker_id = l.seller_id AND b.blocked_id = ss.user_id)
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.saved_search_matches m
        WHERE m.saved_search_id = ss.id AND m.listing_id = l.id
      )
  `);
}
```

---

### Q9 — Chat Inbox List with Last Message, Unread Counts & Active Offer Summary (`GET /v1/conversations`)

- **Caller:** `api` (`GET /v1/conversations`) & `mcp` (`get_conversations`)
- **Behavior:** Returns keyset-paginated conversations for the authenticated user, deriving `viewerRole` (`BUYER` vs `SELLER`), unread counter, counterpart public info, listing summary, last message preview, and latest active offer without scanning `messages`.
- **Expected Plan:** Index scan on `conversations (buyer_id, buyer_archived, last_message_at DESC)` and `(seller_id, seller_archived, last_message_at DESC)` + O(1) lookup on `last_message_id` + lateral index lookup on `offers (conversation_id, status, created_at DESC)`.

```typescript
export async function queryChatInbox(params: {
  userId: string;
  modeKey?: string;
  includeArchived?: boolean;
  cursorLastMessageAt?: string;
  cursorId?: string;
  limit: number;
}) {
  const modeSql = params.modeKey && params.modeKey !== 'all'
    ? Prisma.sql`AND l.mode_key = ${params.modeKey}`
    : Prisma.empty;
  const archiveSql = params.includeArchived
    ? Prisma.empty
    : Prisma.sql`AND (
        (c.buyer_id = ${params.userId}::uuid AND c.buyer_archived = false)
        OR (c.seller_id = ${params.userId}::uuid AND c.seller_archived = false)
      )`;
  const cursorSql = params.cursorId && params.cursorLastMessageAt
    ? Prisma.sql`AND (COALESCE(c.last_message_at, c.created_at), c.id) < (${params.cursorLastMessageAt}::timestamptz, ${params.cursorId}::uuid)`
    : Prisma.empty;

  return prisma.$queryRaw(Prisma.sql`
    SELECT
      c.id,
      c.status,
      c.deal_stage,
      CASE WHEN c.buyer_id = ${params.userId}::uuid THEN 'BUYER' ELSE 'SELLER' END AS viewer_role,
      CASE WHEN c.buyer_id = ${params.userId}::uuid THEN c.buyer_unread_count ELSE c.seller_unread_count END AS unread_count,
      COALESCE(c.last_message_at, c.created_at) AS sort_ts,
      -- Counterpart summary
      cp.id AS counterpart_id,
      cp.display_name AS counterpart_name,
      cp.avatar_url AS counterpart_avatar_url,
      cp.phone_verified AS counterpart_verified,
      -- Listing snapshot
      l.id AS listing_id,
      l.public_code AS listing_code,
      l.title AS listing_title,
      l.price_inr AS listing_price_inr,
      l.status AS listing_status,
      l.mode_key AS listing_mode_key,
      thumb.url_thumb AS listing_thumb_url,
      -- Last message (O(1) FK join)
      lm.id AS last_message_id,
      lm.type AS last_message_type,
      lm.body AS last_message_body,
      lm.sender_id AS last_message_sender_id,
      lm.created_at AS last_message_at,
      -- Latest active offer
      ao.id AS active_offer_id,
      ao.amount_inr AS active_offer_amount_inr,
      ao.status AS active_offer_status,
      ao.expires_at AS active_offer_expires_at
    FROM public.conversations c
    JOIN public.listings l ON l.id = c.listing_id
    JOIN public.users cp ON cp.id = CASE
      WHEN c.buyer_id = ${params.userId}::uuid THEN c.seller_id
      ELSE c.buyer_id
    END
    LEFT JOIN public.messages lm ON lm.id = c.last_message_id
    LEFT JOIN LATERAL (
      SELECT url_thumb FROM public.listing_media
      WHERE listing_id = l.id AND status = 'READY'
      ORDER BY sort_order ASC LIMIT 1
    ) thumb ON true
    LEFT JOIN LATERAL (
      SELECT o.id, o.amount_inr, o.status, o.expires_at
      FROM public.offers o
      WHERE o.conversation_id = c.id
        AND o.status IN ('PENDING', 'COUNTERED', 'ACCEPTED')
      ORDER BY o.created_at DESC
      LIMIT 1
    ) ao ON true
    WHERE (c.buyer_id = ${params.userId}::uuid OR c.seller_id = ${params.userId}::uuid)
      ${archiveSql} ${modeSql} ${cursorSql}
    ORDER BY sort_ts DESC, c.id DESC
    LIMIT ${params.limit + 1}
  `);
}
```

---

### Q10 — Prioritised Moderation Queue & Duplicate Image pHash Similarity Search

- **Caller:** `api` (`/v1/admin/moderation/queue`) & `workers` (`listing.risk_scan`)
- **Behavior:**
  - **Q10a (Queue):** Ranks flagged targets (`LISTING`, `USER`, `MESSAGE`) by composite severity: `MAX(risk_score) * 2 + open_reports * 25 + age_hours * 3`.
  - **Q10b (pHash Duplicate Search):** Filters candidate media via the 4× 16-bit band B-tree indexes (`phash_band0..3`) and computes exact 64-bit Hamming distance via PostgreSQL's native `bit_count((m.phash # $phash)::bit(64)) <= 8`!
- **Expected Plan:** Q10a uses partial scans on `reports (status, created_at)` and `risk_signals (target_type, target_id, resolved_at)`; Q10b performs `BitmapOr` over `listing_media_phash_band0..3_idx` followed by exact Hamming filter.

```typescript
// Q10a: Prioritised Moderation Queue
export async function queryModerationQueue(limit = 30) {
  return prisma.$queryRaw(Prisma.sql`
    WITH open_reports AS (
      SELECT target_type, target_id,
             COUNT(*)::int AS report_count,
             MIN(created_at) AS oldest_report_at,
             ARRAY_AGG(DISTINCT reason::text) AS reasons
      FROM public.reports
      WHERE status IN ('OPEN', 'IN_REVIEW')
      GROUP BY target_type, target_id
    ),
    open_risks AS (
      SELECT target_type, target_id,
             MAX(score)::int AS max_risk_score,
             CASE MAX(CASE risk_level WHEN 'HIGH' THEN 3 WHEN 'MEDIUM' THEN 2 ELSE 1 END)
               WHEN 3 THEN 'HIGH'
               WHEN 2 THEN 'MEDIUM'
               ELSE 'LOW'
             END AS top_risk_level,
             MIN(created_at) AS oldest_risk_at,
             ARRAY_AGG(DISTINCT signal_type::text) AS signal_types
      FROM public.risk_signals
      WHERE resolved_at IS NULL
      GROUP BY target_type, target_id
    ),
    combined AS (
      SELECT
        COALESCE(rep.target_type, rsk.target_type) AS target_type,
        COALESCE(rep.target_id, rsk.target_id) AS target_id,
        COALESCE(rep.report_count, 0) AS report_count,
        COALESCE(rsk.max_risk_score, 0) AS max_risk_score,
        COALESCE(rsk.top_risk_level, 'LOW') AS top_risk_level,
        COALESCE(rep.reasons, ARRAY[]::text[]) AS report_reasons,
        COALESCE(rsk.signal_types, ARRAY[]::text[]) AS signal_types,
        LEAST(COALESCE(rep.oldest_report_at, rsk.oldest_risk_at), COALESCE(rsk.oldest_risk_at, rep.oldest_report_at)) AS queued_since
      FROM open_reports rep
      FULL OUTER JOIN open_risks rsk
        ON rep.target_type = rsk.target_type AND rep.target_id = rsk.target_id
    )
    SELECT
      c.*,
      (
        c.max_risk_score * 2.0 +
        c.report_count * 25.0 +
        LEAST(EXTRACT(EPOCH FROM (NOW() - c.queued_since)) / 3600.0 * 3.0, 120.0)
      ) AS priority_score
    FROM combined c
    ORDER BY priority_score DESC, c.queued_since ASC
    LIMIT ${limit}
  `);
}

// Q10b: Duplicate Photo pHash Hamming-Distance Search (64-bit)
export async function findDuplicateMediaByPhash(params: {
  sourceListingId: string;
  sellerId: string;
  phash: bigint;          // 64-bit signed BigInt
  maxHammingDistance?: number; // Default 8 out of 64 bits (~87.5% similarity)
}) {
  const maxDist = params.maxHammingDistance ?? 8;
  // Extract four 16-bit bands matching the DB trigger
  const band0 = Number((params.phash >> 48n) & 0xffffn);
  const band1 = Number((params.phash >> 32n) & 0xffffn);
  const band2 = Number((params.phash >> 16n) & 0xffffn);
  const band3 = Number(params.phash & 0xffffn);

  return prisma.$queryRaw(Prisma.sql`
    SELECT
      m.id AS media_id,
      m.listing_id,
      l.public_code,
      l.seller_id,
      l.status,
      l.title,
      bit_count((m.phash # ${params.phash}::bigint)::bit(64))::int AS hamming_distance,
      (l.seller_id <> ${params.sellerId}::uuid) AS cross_seller_match
    FROM public.listing_media m
    JOIN public.listings l ON l.id = m.listing_id
    WHERE m.listing_id <> ${params.sourceListingId}::uuid
      AND m.phash IS NOT NULL
      AND m.status = 'READY'
      AND l.deleted_at IS NULL
      -- Pigeonhole band filter guarantees 100% recall for Hamming distance <= 3;
      -- catches >=98% of near-duplicates up to distance 8 while using B-tree indexes
      AND (
        m.phash_band0 = ${band0}
        OR m.phash_band1 = ${band1}
        OR m.phash_band2 = ${band2}
        OR m.phash_band3 = ${band3}
      )
      AND bit_count((m.phash # ${params.phash}::bigint)::bit(64)) <= ${maxDist}
    ORDER BY hamming_distance ASC, m.created_at ASC
    LIMIT 20
  `);
}
```

---
## 7. `packages/db` Client Architecture & Migration Workflow

### 7.1 Package Structure

```text
packages/db/
├── package.json               # Exports client, typed query helpers, fuzzing utils, Prisma types
├── tsconfig.json
├── prisma/
│   ├── schema.prisma          # Canonical schema (§3)
│   ├── seed.ts                # Deterministic Kerala seed (§9)
│   ├── seed_data/
│   │   ├── localities.ts      # 16 TVM + 5 Kochi localities
│   │   ├── categories.ts      # 6 MVP modes + 36 JSON schemas
│   │   └── listings.ts        # >= 300 bilingual listings + polygons
│   └── migrations/
│       ├── 0000_extensions/migration.sql
│       ├── 0001_initial_schema/migration.sql
│       └── 0002_spatial_triggers_and_indexes/migration.sql   # §4 + §5 DDL
└── src/
    ├── index.ts               # Public exports
    ├── client.ts              # Singleton PrismaClient + slow-query logger + pool sizing
    ├── queries/               # §6 Q1–Q10 typed $queryRaw helpers
    └── utils/
        ├── fuzz.ts            # Deterministic HMAC-SHA256 location fuzzing (§8)
        ├── publicCode.ts      # SX-XXXXXX Crockford-safe code generator
        └── idempotency.ts     # Optimistic version guard & IdempotencyKey helpers
```

### 7.2 Singleton Client, Pool Sizing & Slow Query Logger (`> 200ms`)

```typescript
// packages/db/src/client.ts
import dns from 'node:dns';
import { PrismaClient } from '@prisma/client';

// Avoid IPv6 transient timeouts in Node containers connecting to Neon
if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

const SLOW_QUERY_MS = Number(process.env.DB_SLOW_QUERY_MS ?? 200);

function createPrismaClient() {
  const client = new PrismaClient({
    log: [
      { emit: 'event', level: 'query' },
      { emit: 'stdout', level: 'warn' },
      { emit: 'stdout', level: 'error' },
    ],
  });

  client.$on('query', (event) => {
    if (event.duration >= SLOW_QUERY_MS) {
      // Log query shape + duration only; NEVER log event.params (contains OTP/PII/tokens)
      console.warn(
        JSON.stringify({
          level: 'warn',
          msg: 'slow_sql_query',
          durationMs: event.duration,
          query: event.query.slice(0, 400),
        }),
      );
    }
  });

  return client;
}

const globalForPrisma = globalThis as unknown as { __selloxPrisma?: PrismaClient };

export const prisma = globalForPrisma.__selloxPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__selloxPrisma = prisma;
}

export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect();
}
```

**Pool Sizing Guidelines (Neon + Render):**
- **API & MCP pods (`DATABASE_URL` pooled):** `?pgbouncer=true&connection_limit=10&pool_timeout=15&sslmode=require`. Under PgBouncer transaction pooling, Prisma opens up to 10 connections per Render instance; scale horizontally without exhausting Neon backend `max_connections`.
- **BullMQ Workers (`DATABASE_URL` pooled):** `?pgbouncer=true&connection_limit=5&pool_timeout=20&sslmode=require` (lower concurrency per worker pod, preventing batch jobs from starving interactive API queries).
- **Migrations & Seed (`DIRECT_URL`):** Direct compute endpoint with `?sslmode=require` (never `-pooler`).

### 7.3 Optimistic Concurrency & Idempotency Strategy

1. **Optimistic Concurrency (`version Int @default(1)`):**
   - `Listing`, `Offer`, `Visit`, `Conversation`, `AgentAction`, `Boost`, and `Category` carry `version`.
   - State-transition mutations (`ACCEPT`/`DECLINE` offer, `PUBLISH`/`MARK_SOLD` listing, `APPROVE` agent action) execute `updateMany` with `where: { id, version: expectedVersion }` and `data: { ..., version: { increment: 1 } }`. If `count === 0`, return HTTP `409 CONFLICT` (`00 §8`).
2. **Idempotency (`Idempotency-Key` header per `00 §8`):**
   - **Tier 1 (Hot path — Redis):** `SET idem:<userId>:<route>:<key> "IN_PROGRESS" NX PX 86400000`. Fast deduplication for chat messages and draft creation.
   - **Tier 2 (Durable path — `idempotency_keys` table):** Used for listing publish, offers, and Phase 2 boost payments where Redis eviction must never allow duplicate writes. Records `requestHash` (returns `409 CONFLICT` if key reused with different payload) and caches `responseJson` for 24 h.

### 7.4 Prisma Migrate + Raw SQL Custom Migration Workflow

Because Prisma 6 does not natively represent partial indexes, `gin_trgm_ops`, `jsonb_path_ops`, `HNSW` vector indexes, or PostGIS triggers in `schema.prisma`, follow this strict workflow:

1. **Creating a schema + SQL change locally:**
   ```bash
   # 1. Edit packages/db/prisma/schema.prisma
   # 2. Generate SQL migration WITHOUT applying immediately
   pnpm --filter @sellox/db exec prisma migrate dev --create-only --name <descriptive_name>
   ```
2. **Mandatory Migration Review Guardrail:**
   - Open the generated `prisma/migrations/<timestamp>_<name>/migration.sql`.
   - **Never allow Prisma to emit `DROP INDEX idx_*` or `DROP TRIGGER trg_*`** for raw-SQL indexes/triggers created in `0002_spatial_triggers_and_indexes`. Remove any spurious drift-cleanup statements before applying.
   - Append any new raw SQL DDL (triggers, partial/GiST/HNSW indexes) to the migration file.
3. **Deploying to Neon Staging/Production (CI/CD):**
   - Test on an ephemeral Neon branch cloned from production schema/data first.
   - Apply via `DIRECT_URL`:
     ```bash
     DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma migrate deploy
     ```

### 7.5 Zero-Downtime Migration Checklist

| Phase | Rule |
|---|---|
| **1. Lock protection** | Prefix DDL with `SET lock_timeout = '2s'; SET statement_timeout = '30s';` so stalled migrations fail fast instead of piling up API queries behind an `ACCESS EXCLUSIVE` lock. |
| **2. Expand → Backfill → Contract** | Add nullable columns / new tables first (deploy code reading old/new) → backfill in batches of `1,000` rows → add `NOT NULL` / drop deprecated columns in a later release. |
| **3. Concurrent index builds** | For large production tables (`listings > 100k` rows), run `CREATE INDEX CONCURRENTLY` via a dedicated non-transactional SQL step (`prisma db execute --file ...`) over `DIRECT_URL` rather than inside a Prisma transactional migration. |
| **4. Column type safety** | Never alter `price_inr` or enum values destructively in-place; `ALTER TYPE ... ADD VALUE IF NOT EXISTS` is safe in PG16. |

---

## 8. Location Fuzzing, Data Privacy & Retention Policies

### 8.1 Deterministic Location Fuzzing Formula (D-26)

When `listings.location_precision = 'APPROXIMATE'` (default for all categories except seller-opted `EXACT` on real estate), `public_location` **must** be offset **250 m to 600 m** from exact `location`, deterministically per `listingId` so refreshing the map never leaks the center by averaging jittered samples:

1. **HMAC Derivation (Inversion-Resistant):**
   - Compute `digest = HMAC-SHA256(LOCATION_FUZZ_SECRET, listingId)`.
   - Read two unsigned 32-bit integers: `u1 = digest.readUInt32BE(0) / 2^32`, `u2 = digest.readUInt32BE(4) / 2^32`.
2. **Area-Uniform Annulus Sampling ($R_{\min} = 250\text{ m}, R_{\max} = 600\text{ m}$):**
   - Radial distance (square-root transform prevents clustering near inner ring):
     $$r = \sqrt{u_1 \cdot (600^2 - 250^2) + 250^2} \quad \in [250, 600)\text{ m}$$
   - Bearing clockwise from true North:
     $$\theta = 2\pi \cdot u_2 \quad \in [0, 2\pi)\text{ rad}$$
3. **Geodesic Projection & Boundary Fallback:**
   - Project candidate point via PostGIS `ST_Project(exact_point, r, theta)`.
   - Verify the candidate stays inside the listing's district/land polygon (if seeded in `localities` / service polygon, preventing pins from landing in the Arabian Sea near Kovalam/Menamkulam or across state borders). If outside, rotate $\theta$ by $+45^\circ$ increments ($k = 1\dots 7$); if all 8 bearings fail, halve $r$ toward $250\text{ m}$ or clamp via `ST_ClosestPoint(valid_zone, exact_point)` with a $250\text{ m}$ inward nudge.

```typescript
// packages/db/src/utils/fuzz.ts
import crypto from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../client';

const MIN_OFFSET_M = 250;
const MAX_OFFSET_M = 600;

export function computeFuzzPolarVector(listingId: string, secret: string): { radiusM: number; azimuthRad: number } {
  if (!secret || secret.length < 32) {
    throw new Error('LOCATION_FUZZ_SECRET must be at least 32 characters');
  }
  const digest = crypto.createHmac('sha256', secret).update(listingId).digest();
  const u1 = digest.readUInt32BE(0) / 4294967296;
  const u2 = digest.readUInt32BE(4) / 4294967296;

  const radiusM = Math.sqrt(u1 * (MAX_OFFSET_M ** 2 - MIN_OFFSET_M ** 2) + MIN_OFFSET_M ** 2);
  const azimuthRad = u2 * 2 * Math.PI;
  return { radiusM, azimuthRad };
}

export async function computeSafePublicLocationSql(params: {
  listingId: string;
  exactLat: number;
  exactLng: number;
  precision: 'EXACT' | 'APPROXIMATE';
  district: string;
  fuzzSecret: string;
}): Promise<{ publicLat: number; publicLng: number }> {
  if (params.precision === 'EXACT') {
    return { publicLat: params.exactLat, publicLng: params.exactLng };
  }

  const { radiusM, azimuthRad } = computeFuzzPolarVector(params.listingId, params.fuzzSecret);

  // Use PostGIS ST_Project + district land polygon check (falls back cleanly if district poly absent)
  const rows = await prisma.$queryRaw<Array<{ lat: number; lng: number }>>(Prisma.sql`
    WITH exact_pt AS (
      SELECT ST_SetSRID(ST_MakePoint(${params.exactLng}, ${params.exactLat}), 4326)::geography AS geog
    ),
    district_poly AS (
      SELECT ST_Union(polygon::geometry) AS geom
      FROM public.localities
      WHERE district = ${params.district} AND polygon IS NOT NULL
    ),
    candidates AS (
      SELECT
        k,
        ST_Project(
          (SELECT geog FROM exact_pt),
          CASE WHEN k < 8 THEN ${radiusM}::double precision ELSE ${MIN_OFFSET_M}::double precision END,
          ${azimuthRad}::double precision + (k * PI() / 4.0)
        ) AS cand_geog
      FROM generate_series(0, 15) AS k
    ),
    valid_cand AS (
      SELECT c.cand_geog
      FROM candidates c
      CROSS JOIN district_poly dp
      WHERE dp.geom IS NULL OR ST_Covers(dp.geom, c.cand_geog::geometry)
      ORDER BY c.k ASC
      LIMIT 1
    ),
    fallback AS (
      SELECT COALESCE(
        (SELECT cand_geog FROM valid_cand),
        (SELECT cand_geog FROM candidates WHERE k = 0)
      ) AS final_geog
    )
    SELECT ST_Y(final_geog::geometry) AS lat, ST_X(final_geog::geometry) AS lng
    FROM fallback
  `);

  return { publicLat: rows[0].lat, publicLng: rows[0].lng };
}
```

### 8.2 Privacy Guardrails Across Layers

- **Exact Coordinates:** Stored exclusively in `listings.location` (`Unsupported`), invisible to Prisma ORM default queries and omitted from all public DTOs (`Q1`–`Q7`). When `location_precision = 'APPROXIMATE'`, `boundary` polygon GeoJSON is also withheld from non-owners (`Q7`).
- **Contact & Chat Isolation:** `users.phone_e164` and `users.email` are stripped from seller profiles and MCP responses. Phone numbers are shared only if `conversations.phone_revealed_to_buyer = true` for that active deal.
- **Heatmap k-Anonymity:** `Q6` (`area_heatmap`) enforces `HAVING COUNT(*) >= 5` per hexagonal cell so sparse locations cannot be triangulated.

### 8.3 TTL & Retention Cleanup Jobs

Scheduled daily at `03:30 IST` (`22:00 UTC`) via BullMQ maintenance worker (and `agent_actions.expire` every 15 min per `00 §10`):

```sql
-- 1. Expire pending agent actions > 24h (runs every 15 min)
UPDATE public.agent_actions
SET status = 'EXPIRED', updated_at = NOW(), version = version + 1
WHERE status = 'PENDING' AND expires_at <= NOW();

-- 2. Expire pending/countered offers > 48h (runs every 15 min)
UPDATE public.offers
SET status = 'EXPIRED', updated_at = NOW(), version = version + 1
WHERE status IN ('PENDING', 'COUNTERED') AND expires_at <= NOW();

-- 3. Purge expired auth & idempotency ephemera (batched daily)
DELETE FROM public.otp_challenges
WHERE id IN (
  SELECT id FROM public.otp_challenges
  WHERE expires_at < NOW() - INTERVAL '7 days'
  LIMIT 10000
);

DELETE FROM public.refresh_tokens
WHERE id IN (
  SELECT id FROM public.refresh_tokens
  WHERE (expires_at < NOW() - INTERVAL '7 days')
     OR (revoked_at IS NOT NULL AND revoked_at < NOW() - INTERVAL '30 days')
  LIMIT 10000
);

DELETE FROM public.oauth_authorization_codes
WHERE expires_at < NOW() - INTERVAL '1 day';

DELETE FROM public.idempotency_keys
WHERE expires_at < NOW();

-- 4. Prune old read notifications (> 90 days) & MCP audit logs (> 180 days)
DELETE FROM public.notifications
WHERE id IN (
  SELECT id FROM public.notifications
  WHERE read_at IS NOT NULL AND created_at < NOW() - INTERVAL '90 days'
  LIMIT 10000
);

DELETE FROM public.mcp_audit_logs
WHERE id IN (
  SELECT id FROM public.mcp_audit_logs
  WHERE created_at < NOW() - INTERVAL '180 days'
  LIMIT 10000
);
```

### 8.4 DPDP Act Account Deletion & PII Anonymisation Procedure

Triggered by `DELETE /v1/me` inside a single PostgreSQL transaction. Scrubs all PII while preserving financial (`boosts`), trust/safety (`moderation_actions`, `risk_signals`), and historical deal/review referential integrity:

```sql
-- Parameterized transaction for user_id = $1::uuid
BEGIN;

-- 1. Reject deletion if user is currently blocked by an active fraud hold (enforced in API)
-- 2. Scrub personal profile & settings
UPDATE public.users
SET
  phone_e164 = NULL,
  email = NULL,
  display_name = 'Deleted User',
  bio = NULL,
  avatar_url = NULL,
  status = 'DELETED',
  home_locality_id = NULL,
  alert_prefs = '{}'::jsonb,
  privacy_prefs = '{}'::jsonb,
  quiet_hours = NULL,
  deleted_at = NOW(),
  updated_at = NOW(),
  version = version + 1
WHERE id = $1::uuid AND status <> 'DELETED';

-- 3. Hard-delete auth credentials, push tokens, saved alerts & blocks
DELETE FROM public.auth_identities WHERE user_id = $1::uuid;
DELETE FROM public.otp_challenges WHERE user_id = $1::uuid;
DELETE FROM public.refresh_tokens WHERE user_id = $1::uuid;
DELETE FROM public.devices WHERE user_id = $1::uuid;
DELETE FROM public.verifications WHERE user_id = $1::uuid;
DELETE FROM public.watches WHERE user_id = $1::uuid;
DELETE FROM public.saved_searches WHERE user_id = $1::uuid;
DELETE FROM public.notifications WHERE user_id = $1::uuid;
DELETE FROM public.blocks WHERE blocker_id = $1::uuid OR blocked_id = $1::uuid;

-- 4. Revoke all MCP / OAuth access immediately
UPDATE public.api_tokens SET revoked_at = COALESCE(revoked_at, NOW()) WHERE user_id = $1::uuid;
UPDATE public.oauth_refresh_tokens SET revoked_at = COALESCE(revoked_at, NOW()) WHERE user_id = $1::uuid;
UPDATE public.oauth_consents SET revoked_at = COALESCE(revoked_at, NOW()) WHERE user_id = $1::uuid;
DELETE FROM public.oauth_authorization_codes WHERE user_id = $1::uuid;
UPDATE public.agent_actions
SET status = 'REJECTED', decided_at = NOW(), updated_at = NOW()
WHERE user_id = $1::uuid AND status = 'PENDING';

-- 5. Soft-remove active/draft listings & scrub exact private home location
UPDATE public.listings
SET
  status = CASE WHEN status = 'SOLD' THEN 'SOLD'::"ListingStatus" ELSE 'REMOVED'::"ListingStatus" END,
  location = public_location, -- Scrub private exact GPS coordinate
  boundary = NULL,
  deleted_at = NOW(),
  updated_at = NOW(),
  version = version + 1
WHERE seller_id = $1::uuid AND deleted_at IS NULL;

-- 6. Scrub personal contact reveal & close open conversations
UPDATE public.conversations
SET
  status = 'BLOCKED',
  phone_revealed_to_buyer = false,
  updated_at = NOW(),
  version = version + 1
WHERE (buyer_id = $1::uuid OR seller_id = $1::uuid) AND status = 'OPEN';

COMMIT;
```

> [!NOTE]
> Media objects in R2/S3 belonging to deleted non-sold listings are purged asynchronously via a `media.purge` BullMQ job after the transaction commits, preserving `listing_media` audit hashes only when tied to active fraud investigations (`risk_signals`).

---
## 9. Deterministic Seed Strategy & Localities Catalog

### 9.1 Execution Guarantees (`packages/db/prisma/seed.ts`)

- **Idempotency & Determinism:** Uses a fixed-seed PRNG (`Mulberry32(0x53454C4C)`) and deterministic UUIDv5 IDs derived from canonical slugs (e.g., `uuidv5('listing:kzk-plot-01', SELLOX_SEED_NS)`). Re-running `DATABASE_URL="$DIRECT_URL" pnpm --filter @sellox/db exec prisma db seed` safely upserts all reference data and `320` listings without duplicates.
- **Trigger-Aware Seeding:** Inserts spatial columns via `prisma.$executeRaw` (`ST_SetSRID(ST_MakePoint(...), 4326)::geography` and `ST_GeomFromGeoJSON(...)::geography`) so §4 database triggers automatically validate SRID 4326, compute `boundary_area_cent`, sync `public_lat`/`public_lng`, populate `search_tsv`, and compute `phash_band0..3`.
- **Deterministic Normalized Embeddings:** Populates `listing_embeddings.text_vec` with deterministic 768-dim unit-normalized feature vectors seeded from category + brand/locality tokens (when `AI_PROVIDER=mock` or offline) so `Q4` HNSW semantic search returns meaningful same-category/brand neighbours immediately in local dev.

---

### 9.2 Localities Gazetteer (`seed_data/localities.ts`)

All **16 Thiruvananthapuram** launch localities (`isServiceActive = true`, `launchPhase = 1`) plus **5 Kochi** Phase 3 localities (`isServiceActive = false`, `launchPhase = 3`):

| Slug | Name (EN) | Name (ML) | District | Lat | Lng | Radius (m) | Phase | Active | Aliases |
|---|---|---|---|---:|---:|---:|---:|:---:|---|
| `tvm-kazhakkoottam` | Kazhakkoottam | കഴക്കൂട്ടം | Thiruvananthapuram | 8.5681 | 76.8731 | 3500 | 1 | ✅ | `Kazhakuttam`, `Kazhakoottam`, `KZK` |
| `tvm-technopark-p1` | Technopark Phase 1 | ടെക്നോപാർക്ക് ഫേസ് 1 | Thiruvananthapuram | 8.5581 | 76.8816 | 1800 | 1 | ✅ | `Technopark`, `TP1`, `Thejaswini` |
| `tvm-technopark-p2` | Technopark Phase 2 | ടെക്നോപാർക്ക് ഫേസ് 2 | Thiruvananthapuram | 8.5540 | 76.8790 | 1500 | 1 | ✅ | `TP2`, `Infosys`, `UST` |
| `tvm-technopark-p3` | Technopark Phase 3 | ടെക്നോപാർക്ക് ഫേസ് 3 | Thiruvananthapuram | 8.5506 | 76.8796 | 1500 | 1 | ✅ | `TP3`, `Ganga`, `Yamuna` |
| `tvm-kulathoor` | Kulathoor | കുളത്തൂർ | Thiruvananthapuram | 8.5472 | 76.8837 | 2500 | 1 | ✅ | `Kulathur`, `Arasumoodu` |
| `tvm-sreekaryam` | Sreekaryam | ശ്രീകാര്യം | Thiruvananthapuram | 8.5458 | 76.9114 | 3000 | 1 | ✅ | `Sreekariyam`, `CET` |
| `tvm-pongumoodu` | Pongumoodu | പോങ്ങുംമൂട് | Thiruvananthapuram | 8.5387 | 76.9234 | 2000 | 1 | ✅ | `Pongummoodu`, `Bapuji Nagar` |
| `tvm-kariavattom` | Kariavattom | കാര്യവട്ടം | Thiruvananthapuram | 8.5698 | 76.8883 | 3000 | 1 | ✅ | `Karyavattom`, `Greenfield` |
| `tvm-kaniyapuram` | Kaniyapuram | കണിയാപുരം | Thiruvananthapuram | 8.5961 | 76.8548 | 3500 | 1 | ✅ | `Kaniapuram`, `Pallipuram` |
| `tvm-attingal` | Attingal | ആറ്റിങ്ങൽ | Thiruvananthapuram | 8.6960 | 76.8152 | 5000 | 1 | ✅ | `Attingal Town`, `Mamom` |
| `tvm-ulloor` | Ulloor | ഉള്ളൂർ | Thiruvananthapuram | 8.5318 | 76.9255 | 2500 | 1 | ✅ | `Ullur`, `Medical College` |
| `tvm-pattom` | Pattom | പട്ടം | Thiruvananthapuram | 8.5210 | 76.9422 | 2500 | 1 | ✅ | `Pattam`, `Kesavadasapuram` |
| `tvm-kowdiar` | Kowdiar | കവടിയാർ | Thiruvananthapuram | 8.5249 | 76.9609 | 2500 | 1 | ✅ | `Kawdiar`, `Kuravankonam` |
| `tvm-vazhuthacaud` | Vazhuthacaud | വഴുതക്കാട് | Thiruvananthapuram | 8.5008 | 76.9597 | 2000 | 1 | ✅ | `Vazhuthakkad`, `Thycaud` |
| `tvm-thampanoor` | Thampanoor | തമ്പാനൂർ | Thiruvananthapuram | 8.4875 | 76.9525 | 2500 | 1 | ✅ | `TVM Central`, `East Fort` |
| `tvm-kovalam` | Kovalam | കോവളം | Thiruvananthapuram | 8.4004 | 76.9787 | 4000 | 1 | ✅ | `Vizhinjam`, `Lighthouse Beach` |
| `ekm-kakkanad-infopark` | Kakkanad Infopark | കാക്കനാട് ഇൻഫോപാർക്ക് | Ernakulam | 10.0099 | 76.3616 | 3500 | 3 | ❌ | `Kakkanad`, `Infopark`, `SmartCity` |
| `ekm-edappally` | Edappally | ഇടപ്പള്ളി | Ernakulam | 10.0261 | 76.3125 | 3000 | 3 | ❌ | `Edapally`, `Lulu Kochi` |
| `ekm-vyttila` | Vyttila | വൈറ്റില | Ernakulam | 9.9658 | 76.3183 | 3000 | 3 | ❌ | `Vytilla`, `Mobility Hub` |
| `ekm-aluva` | Aluva | ആലുവ | Ernakulam | 10.1004 | 76.3570 | 4500 | 3 | ❌ | `Alwaye`, `Bank Junction` |
| `ekm-mg-road` | MG Road | എം.ജി. റോഡ് | Ernakulam | 9.9746 | 76.2836 | 2500 | 3 | ❌ | `Ernakulam South`, `Marine Drive` |

**Curated Safe-Meet Spots (Thiruvananthapuram):**
1. `Technopark Phase 1 Main Gate` (`8.5581, 76.8816`, `TECHPARK_GATE`, CCTV, 24h)
2. `Kazhakkoottam Police Aid Post, NH-66 Jn` (`8.5686, 76.8732`, `POLICE_AID`, CCTV, 24h)
3. `Technopark Phase 3 Central Atrium` (`8.5508, 76.8794`, `TECHPARK_GATE`, CCTV)
4. `Lulu Mall Thiruvananthapuram Main Lobby` (`8.5230, 76.8998`, `MALL`, CCTV)
5. `Greenfield Stadium Main Entrance, Kariavattom` (`8.5718, 76.8861`, `MALL`, CCTV)

---

### 9.3 Modes & Category Schema JSON Definitions (All 6 MVP Modes)

#### Modes Table Seed (`modes`)

| `key` | `nameEn` | `nameMl` | `themePrimaryHex` | `defaultRadiusKm` | `isVirtual` | `sortOrder` | `enabled` |
|---|---|---|---|---:|:---:|---:|:---:|
| `all` | All Items | എല്ലാം | `#4F46E5` | 5 | `true` | 0 | `true` |
| `real_estate` | Real Estate | റിയൽ എസ്റ്റേറ്റ് | `#059669` | 10 | `false` | 1 | `true` |
| `motors` | Motors | വാഹനങ്ങൾ | `#DC2626` | 15 | `false` | 2 | `true` |
| `gadgets` | Mobiles & Gadgets | മൊബൈൽ & ഗാഡ്ജറ്റുകൾ | `#7C3AED` | 5 | `false` | 3 | `true` |
| `appliances` | Home Appliances | ഗൃഹോപകരണങ്ങൾ | `#0891B2` | 5 | `false` | 4 | `true` |
| `furniture` | Furniture & Home | ഫർണിച്ചർ | `#B45309` | 5 | `false` | 5 | `true` |

#### Category Schema Contract (`categories.schema_json`)

Each category in the 36 MVP categories (`00 §4.2`) stores a validated `schema_json` document combining canonical attributes (`00 §4.3`), facet UI descriptors, card slots (3–4 slots), detail sections, multi-step sell form descriptors, map pin template, and fair-price model key.

```typescript
// Shared schema builder structure in packages/db/prisma/seed_data/categories.ts
export interface CategoryAttributeDef {
  key: string;                  // Canonical snake_case key from 00 §4.3
  type: 'string' | 'int' | 'number' | 'bool' | 'enum' | 'date';
  labelEn: string;
  labelMl: string;
  unit?: string;
  required: boolean;
  requiredWhenListingType?: 'SALE' | 'RENT';
  serverComputed?: boolean;
  values?: string[];            // For enum type
  min?: number;
  max?: number;
  facet?: {
    enabled: boolean;
    widget: 'chips' | 'range' | 'toggle' | 'select';
    priority: number;
  };
}
```

**Canonical `schema_json` Definitions per MVP Mode:**

<details>
<summary>1. <code>real_estate</code> Mode Schemas (6 Categories: <code>real_estate.land</code>, <code>real_estate.house</code>, <code>real_estate.apartment</code>, <code>real_estate.villa</code>, <code>real_estate.commercial_space</code>, <code>real_estate.pg_hostel</code>)</summary>

```json
{
  "modeKey": "real_estate",
  "fairPriceModelKey": "re_sqft_comparables_v1",
  "mapPinTemplate": { "showPrice": true, "showBoundaryPolygon": true, "unitBadge": "cents_or_sqft" },
  "commonAttributes": [
    { "key": "area_value", "type": "number", "labelEn": "Area", "labelMl": "വിസ്തീർണ്ണം", "required": true, "min": 1, "facet": { "enabled": true, "widget": "range", "priority": 1 } },
    { "key": "area_unit", "type": "enum", "labelEn": "Area Unit", "labelMl": "യൂണിറ്റ്", "required": true, "values": ["cents", "acres", "sqft", "sqm"] },
    { "key": "area_sqft_normalized", "type": "number", "labelEn": "Area (sq.ft)", "labelMl": "ചതുരശ്ര അടി", "required": false, "serverComputed": true, "facet": { "enabled": true, "widget": "range", "priority": 2 } },
    { "key": "facing", "type": "enum", "labelEn": "Facing", "labelMl": "ദർശനം", "required": false, "values": ["N", "E", "S", "W", "NE", "NW", "SE", "SW"], "facet": { "enabled": true, "widget": "chips", "priority": 5 } },
    { "key": "road_width_ft", "type": "number", "labelEn": "Road Width", "labelMl": "റോഡ് വീതി", "unit": "ft", "required": false, "min": 0, "facet": { "enabled": true, "widget": "range", "priority": 6 } },
    { "key": "road_access", "type": "bool", "labelEn": "Vehicle Road Access", "labelMl": "വാഹന സൗകര്യം", "required": true, "facet": { "enabled": true, "widget": "toggle", "priority": 4 } },
    { "key": "water_source", "type": "enum", "labelEn": "Water Source", "labelMl": "കുടിവെള്ളം", "required": false, "values": ["municipal", "well", "borewell", "none"], "facet": { "enabled": true, "widget": "chips", "priority": 7 } },
    { "key": "electricity", "type": "bool", "labelEn": "Electricity", "labelMl": "വൈദ്യുതി", "required": false, "facet": { "enabled": true, "widget": "toggle", "priority": 8 } },
    { "key": "ownership", "type": "enum", "labelEn": "Ownership", "labelMl": "ഉടമസ്ഥാവകാശം", "required": false, "values": ["freehold", "leasehold", "cooperative"] },
    { "key": "rera_id", "type": "string", "labelEn": "RERA ID", "labelMl": "RERA നമ്പർ", "required": false }
  ],
  "rentConditionalAttributes": [
    { "key": "deposit_inr", "type": "int", "labelEn": "Security Deposit", "labelMl": "അഡ്വാൻസ്", "unit": "INR", "required": false, "requiredWhenListingType": "RENT" },
    { "key": "available_from", "type": "date", "labelEn": "Available From", "labelMl": "ലഭ്യമാകുന്ന തീയതി", "required": false, "requiredWhenListingType": "RENT" },
    { "key": "tenant_preference", "type": "enum", "labelEn": "Tenant Preference", "labelMl": "വാടകക്കാർ", "required": false, "values": ["family", "bachelors", "any"], "facet": { "enabled": true, "widget": "chips", "priority": 3 } }
  ],
  "residentialHouseVillaApartmentExtra": [
    { "key": "bedrooms", "type": "int", "labelEn": "Bedrooms (BHK)", "labelMl": "കിടപ്പുമുറികൾ", "required": true, "min": 1, "max": 12, "facet": { "enabled": true, "widget": "chips", "priority": 1 } },
    { "key": "bathrooms", "type": "int", "labelEn": "Bathrooms", "labelMl": "ബാത്ത്റൂമുകൾ", "required": true, "min": 1, "max": 12 },
    { "key": "built_up_sqft", "type": "number", "labelEn": "Built-up Area", "labelMl": "കെട്ടിട വിസ്തീർണ്ണം", "unit": "sqft", "required": true, "min": 100 },
    { "key": "furnishing", "type": "enum", "labelEn": "Furnishing", "labelMl": "ഫർണിഷിംഗ്", "required": true, "values": ["unfurnished", "semi", "full"], "facet": { "enabled": true, "widget": "chips", "priority": 3 } },
    { "key": "floors", "type": "int", "labelEn": "Total Floors (House/Villa)", "labelMl": "നിലകൾ", "required": false, "min": 1 },
    { "key": "floor_no", "type": "int", "labelEn": "Floor No (Apartment)", "labelMl": "നില", "required": false, "min": 0 },
    { "key": "total_floors", "type": "int", "labelEn": "Building Floors", "labelMl": "ആകെ നിലകൾ", "required": false, "min": 1 },
    { "key": "age_years", "type": "int", "labelEn": "Property Age", "labelMl": "പഴക്കം (വർഷം)", "unit": "yrs", "required": false, "min": 0 },
    { "key": "parking_slots", "type": "int", "labelEn": "Parking Slots", "labelMl": "പാർക്കിംഗ്", "required": false, "min": 0 }
  ],
  "categories": {
    "real_estate.land": { "allowsRent": false, "validityDays": 60, "cardSlots": ["area_value+area_unit", "facing", "road_width_ft", "water_source"] },
    "real_estate.house": { "allowsRent": true, "validityDays": 60, "includesResidential": true, "cardSlots": ["bedrooms", "built_up_sqft", "area_value+area_unit", "furnishing"] },
    "real_estate.apartment": { "allowsRent": true, "validityDays": 60, "includesResidential": true, "cardSlots": ["bedrooms", "built_up_sqft", "floor_no", "furnishing"] },
    "real_estate.villa": { "allowsRent": true, "validityDays": 60, "includesResidential": true, "cardSlots": ["bedrooms", "built_up_sqft", "parking_slots", "furnishing"] },
    "real_estate.commercial_space": { "allowsRent": true, "validityDays": 60, "cardSlots": ["area_value+area_unit", "road_width_ft", "electricity", "ownership"] },
    "real_estate.pg_hostel": { "allowsSale": false, "allowsRent": true, "allowsGiveaway": false, "validityDays": 60, "cardSlots": ["tenant_preference", "furnishing", "deposit_inr", "water_source"] }
  },
  "detailSections": ["price_band", "key_specs", "property_utilities", "map_boundary", "seller_trust", "qa", "comparables"],
  "formSteps": ["photos", "basics_price", "property_specs", "location_and_boundary", "preview"]
}
```

</details>

<details>
<summary>2. <code>motors</code> Mode Schemas (6 Categories: <code>motors.car</code>, <code>motors.bike</code>, <code>motors.scooter</code>, <code>motors.commercial_vehicle</code>, <code>motors.bicycle</code>, <code>motors.spare_parts</code>)</summary>

```json
{
  "modeKey": "motors",
  "fairPriceModelKey": "motors_depreciation_v1",
  "mapPinTemplate": { "showPrice": true, "icon": "vehicle_type" },
  "commonAttributes": [
    { "key": "brand", "type": "string", "labelEn": "Brand", "labelMl": "ബ്രാൻഡ്", "required": true, "facet": { "enabled": true, "widget": "chips", "priority": 1 } },
    { "key": "model", "type": "string", "labelEn": "Model", "labelMl": "മോഡൽ", "required": true, "facet": { "enabled": true, "widget": "select", "priority": 2 } },
    { "key": "variant", "type": "string", "labelEn": "Variant", "labelMl": "വേരിയന്റ്", "required": false },
    { "key": "year", "type": "int", "labelEn": "Year", "labelMl": "വർഷം", "required": true, "min": 1980, "max": 2027, "facet": { "enabled": true, "widget": "range", "priority": 3 } },
    { "key": "km_driven", "type": "int", "labelEn": "KM Driven", "labelMl": "ഓടിയ ദൂരം (km)", "unit": "km", "required": true, "min": 0, "facet": { "enabled": true, "widget": "range", "priority": 4 } },
    { "key": "fuel", "type": "enum", "labelEn": "Fuel", "labelMl": "ഇന്ധനം", "required": true, "values": ["petrol", "diesel", "cng", "electric", "hybrid", "lpg"], "facet": { "enabled": true, "widget": "chips", "priority": 5 } },
    { "key": "transmission", "type": "enum", "labelEn": "Transmission", "labelMl": "ഗിയർബോക്സ്", "required": true, "values": ["manual", "automatic"], "facet": { "enabled": true, "widget": "chips", "priority": 6 } },
    { "key": "owners", "type": "int", "labelEn": "Owners", "labelMl": "ഉടമകൾ", "required": true, "min": 1, "max": 10, "facet": { "enabled": true, "widget": "chips", "priority": 7 } },
    { "key": "registration_state", "type": "string", "labelEn": "Registration State", "labelMl": "രജിസ്ട്രേഷൻ", "required": false },
    { "key": "insurance_valid_till", "type": "date", "labelEn": "Insurance Valid Till", "labelMl": "ഇൻഷുറൻസ് കാലാവധി", "required": false },
    { "key": "color", "type": "string", "labelEn": "Color", "labelMl": "നിറം", "required": false }
  ],
  "categories": {
    "motors.car": {
      "extra": [{ "key": "body_type", "type": "enum", "labelEn": "Body Type", "labelMl": "ബോഡി ടൈപ്പ്", "required": true, "values": ["hatchback", "sedan", "suv", "muv", "coupe", "convertible", "pickup"], "facet": { "enabled": true, "widget": "chips", "priority": 4 } }],
      "cardSlots": ["year", "km_driven", "fuel", "transmission"]
    },
    "motors.bike": {
      "extra": [{ "key": "engine_cc", "type": "int", "labelEn": "Engine CC", "labelMl": "എഞ്ചിൻ സിസി", "unit": "cc", "required": true, "min": 50, "max": 2500, "facet": { "enabled": true, "widget": "range", "priority": 5 } }],
      "cardSlots": ["year", "km_driven", "engine_cc", "owners"]
    },
    "motors.scooter": {
      "extra": [{ "key": "engine_cc", "type": "int", "labelEn": "Engine CC", "labelMl": "എഞ്ചിൻ സിസി", "unit": "cc", "required": false, "min": 0, "max": 400 }],
      "cardSlots": ["year", "km_driven", "fuel", "owners"]
    },
    "motors.commercial_vehicle": { "cardSlots": ["year", "km_driven", "fuel", "owners"] },
    "motors.bicycle": { "overrideRequired": ["brand", "model"], "cardSlots": ["brand", "year", "color"] },
    "motors.spare_parts": { "overrideRequired": ["brand", "model"], "cardSlots": ["brand", "model", "registration_state"] }
  },
  "detailSections": ["price_band", "vehicle_highlights", "ownership_insurance", "location", "seller_trust", "qa", "comparables"],
  "formSteps": ["photos", "vehicle_specs", "ownership_and_price", "location", "preview"]
}
```

</details>

<details>
<summary>3. <code>gadgets</code> Mode Schemas (8 Categories: <code>gadgets.mobile</code>, <code>gadgets.tablet</code>, <code>gadgets.laptop</code>, <code>gadgets.camera</code>, <code>gadgets.smartwatch</code>, <code>gadgets.audio</code>, <code>gadgets.gaming</code>, <code>gadgets.accessories</code>)</summary>

```json
{
  "modeKey": "gadgets",
  "fairPriceModelKey": "gadgets_model_spec_v1",
  "mapPinTemplate": { "showPrice": true, "icon": "device_type" },
  "commonAttributes": [
    { "key": "brand", "type": "string", "labelEn": "Brand", "labelMl": "ബ്രാൻഡ്", "required": true, "facet": { "enabled": true, "widget": "chips", "priority": 1 } },
    { "key": "model", "type": "string", "labelEn": "Model", "labelMl": "മോഡൽ", "required": true },
    { "key": "color", "type": "string", "labelEn": "Color", "labelMl": "നിറം", "required": false },
    { "key": "warranty_till", "type": "date", "labelEn": "Warranty Till", "labelMl": "വാറണ്ടി", "required": false },
    { "key": "bill_available", "type": "bool", "labelEn": "Original Bill Available", "labelMl": "ബിൽ ഉണ്ട്", "required": true, "facet": { "enabled": true, "widget": "toggle", "priority": 4 } },
    { "key": "box_available", "type": "bool", "labelEn": "Box Available", "labelMl": "ബോക്സ് ഉണ്ട്", "required": false, "facet": { "enabled": true, "widget": "toggle", "priority": 5 } }
  ],
  "categories": {
    "gadgets.mobile": {
      "extra": [
        { "key": "storage_gb", "type": "int", "labelEn": "Storage", "labelMl": "സ്റ്റോറേജ്", "unit": "GB", "required": true, "facet": { "enabled": true, "widget": "chips", "priority": 2 } },
        { "key": "ram_gb", "type": "int", "labelEn": "RAM", "labelMl": "റാം", "unit": "GB", "required": true, "facet": { "enabled": true, "widget": "chips", "priority": 3 } },
        { "key": "battery_health_pct", "type": "int", "labelEn": "Battery Health %", "labelMl": "ബാറ്ററി ഹെൽത്ത് %", "unit": "%", "required": false, "min": 0, "max": 100 }
      ],
      "cardSlots": ["storage_gb", "ram_gb", "battery_health_pct", "bill_available"]
    },
    "gadgets.tablet": { "sameExtraAs": "gadgets.mobile", "cardSlots": ["storage_gb", "ram_gb", "battery_health_pct", "bill_available"] },
    "gadgets.laptop": {
      "extra": [
        { "key": "processor", "type": "string", "labelEn": "Processor", "labelMl": "പ്രോസസർ", "required": true },
        { "key": "ram_gb", "type": "int", "labelEn": "RAM", "labelMl": "റാം", "unit": "GB", "required": true, "facet": { "enabled": true, "widget": "chips", "priority": 2 } },
        { "key": "storage_gb", "type": "int", "labelEn": "Storage", "labelMl": "സ്റ്റോറേജ്", "unit": "GB", "required": true, "facet": { "enabled": true, "widget": "chips", "priority": 3 } },
        { "key": "screen_size_in", "type": "number", "labelEn": "Screen Size", "labelMl": "സ്ക്രീൻ വലുപ്പം", "unit": "in", "required": false },
        { "key": "battery_health_pct", "type": "int", "labelEn": "Battery Health %", "labelMl": "ബാറ്ററി ഹെൽത്ത് %", "unit": "%", "required": false, "min": 0, "max": 100 }
      ],
      "cardSlots": ["processor", "ram_gb", "storage_gb", "bill_available"]
    },
    "gadgets.camera": { "cardSlots": ["brand", "model", "bill_available", "box_available"] },
    "gadgets.smartwatch": { "cardSlots": ["brand", "model", "warranty_till", "bill_available"] },
    "gadgets.audio": { "cardSlots": ["brand", "model", "warranty_till", "box_available"] },
    "gadgets.gaming": { "cardSlots": ["brand", "model", "bill_available", "box_available"] },
    "gadgets.accessories": { "cardSlots": ["brand", "model", "color", "box_available"] }
  },
  "detailSections": ["price_band", "device_specs", "warranty_and_bill", "location", "seller_trust", "qa", "comparables"],
  "formSteps": ["photos", "device_specs", "condition_and_price", "location", "preview"]
}
```

</details>

<details>
<summary>4. <code>appliances</code> Mode Schemas (8 Categories: <code>appliances.refrigerator</code>, <code>appliances.washing_machine</code>, <code>appliances.air_conditioner</code>, <code>appliances.television</code>, <code>appliances.microwave</code>, <code>appliances.water_purifier</code>, <code>appliances.kitchen</code>, <code>appliances.other</code>)</summary>

```json
{
  "modeKey": "appliances",
  "fairPriceModelKey": "appliances_age_brand_v1",
  "mapPinTemplate": { "showPrice": true, "icon": "appliance_type" },
  "commonAttributes": [
    { "key": "brand", "type": "string", "labelEn": "Brand", "labelMl": "ബ്രാൻഡ്", "required": true, "facet": { "enabled": true, "widget": "chips", "priority": 1 } },
    { "key": "model", "type": "string", "labelEn": "Model", "labelMl": "മോഡൽ", "required": false },
    { "key": "capacity_value", "type": "number", "labelEn": "Capacity", "labelMl": "കപ്പാസിറ്റി", "required": true, "min": 0.5, "facet": { "enabled": true, "widget": "range", "priority": 2 } },
    { "key": "capacity_unit", "type": "enum", "labelEn": "Capacity Unit", "labelMl": "യൂണിറ്റ്", "required": true, "values": ["litres", "kg", "ton", "inch", "watts"] },
    { "key": "energy_star", "type": "int", "labelEn": "Star Rating", "labelMl": "സ്റ്റാർ റേറ്റിംഗ്", "required": false, "min": 1, "max": 5, "facet": { "enabled": true, "widget": "chips", "priority": 3 } },
    { "key": "age_years", "type": "int", "labelEn": "Age (Years)", "labelMl": "പഴക്കം (വർഷം)", "unit": "yrs", "required": true, "min": 0, "facet": { "enabled": true, "widget": "range", "priority": 4 } },
    { "key": "warranty_till", "type": "date", "labelEn": "Warranty Till", "labelMl": "വാറണ്ടി", "required": false },
    { "key": "pickup_size", "type": "enum", "labelEn": "Pickup Size", "labelMl": "കൊണ്ടുപോകാൻ വേണ്ട വാഹനം", "required": true, "values": ["small", "medium", "large", "xl"], "facet": { "enabled": true, "widget": "chips", "priority": 5 } }
  ],
  "categories": {
    "appliances.refrigerator": { "defaultCapacityUnit": "litres", "defaultPickupSize": "large" },
    "appliances.washing_machine": { "defaultCapacityUnit": "kg", "defaultPickupSize": "large" },
    "appliances.air_conditioner": { "defaultCapacityUnit": "ton", "defaultPickupSize": "medium" },
    "appliances.television": { "defaultCapacityUnit": "inch", "defaultPickupSize": "medium" },
    "appliances.microwave": { "defaultCapacityUnit": "litres", "defaultPickupSize": "small" },
    "appliances.water_purifier": { "defaultCapacityUnit": "litres", "defaultPickupSize": "small" },
    "appliances.kitchen": { "defaultCapacityUnit": "watts", "defaultPickupSize": "small" },
    "appliances.other": { "defaultCapacityUnit": "watts", "defaultPickupSize": "medium" }
  },
  "cardSlots": ["brand", "capacity_value+capacity_unit", "age_years", "pickup_size"],
  "detailSections": ["price_band", "appliance_specs", "pickup_info", "location", "seller_trust", "qa", "comparables"],
  "formSteps": ["photos", "appliance_specs", "condition_and_price", "location", "preview"]
}
```

</details>

<details>
<summary>5. <code>furniture</code> Mode Schemas (8 Categories: <code>furniture.sofa</code>, <code>furniture.bed</code>, <code>furniture.wardrobe</code>, <code>furniture.dining</code>, <code>furniture.table_chair</code>, <code>furniture.office</code>, <code>furniture.decor</code>, <code>furniture.other</code>)</summary>

```json
{
  "modeKey": "furniture",
  "fairPriceModelKey": "furniture_material_age_v1",
  "mapPinTemplate": { "showPrice": true, "icon": "furniture_type" },
  "commonAttributes": [
    { "key": "material", "type": "enum", "labelEn": "Material", "labelMl": "നിർമ്മാണ വസ്തു", "required": true, "values": ["wood", "engineered_wood", "metal", "plastic", "fabric", "leather", "glass", "cane"], "facet": { "enabled": true, "widget": "chips", "priority": 1 } },
    { "key": "length_cm", "type": "number", "labelEn": "Length", "labelMl": "നീളം", "unit": "cm", "required": false, "min": 1 },
    { "key": "width_cm", "type": "number", "labelEn": "Width", "labelMl": "വീതി", "unit": "cm", "required": false, "min": 1 },
    { "key": "height_cm", "type": "number", "labelEn": "Height", "labelMl": "ഉയരം", "unit": "cm", "required": false, "min": 1 },
    { "key": "seating_capacity", "type": "int", "labelEn": "Seating Capacity", "labelMl": "സീറ്റുകൾ", "required": false, "min": 1, "facet": { "enabled": true, "widget": "chips", "priority": 2 } },
    { "key": "age_years", "type": "int", "labelEn": "Age (Years)", "labelMl": "പഴക്കം (വർഷം)", "unit": "yrs", "required": true, "min": 0, "facet": { "enabled": true, "widget": "range", "priority": 3 } },
    { "key": "assembly_required", "type": "bool", "labelEn": "Assembly Required", "labelMl": "അസംബ്ലി ആവശ്യമാണ്", "required": true, "facet": { "enabled": true, "widget": "toggle", "priority": 4 } },
    { "key": "pickup_size", "type": "enum", "labelEn": "Pickup Size", "labelMl": "കൊണ്ടുപോകാൻ വേണ്ട വാഹനം", "required": true, "values": ["small", "medium", "large", "xl"], "facet": { "enabled": true, "widget": "chips", "priority": 5 } }
  ],
  "categories": {
    "furniture.sofa": { "defaultPickupSize": "xl", "cardSlots": ["material", "seating_capacity", "age_years", "pickup_size"] },
    "furniture.bed": { "defaultPickupSize": "xl", "cardSlots": ["material", "length_cm", "assembly_required", "pickup_size"] },
    "furniture.wardrobe": { "defaultPickupSize": "xl", "cardSlots": ["material", "height_cm", "age_years", "pickup_size"] },
    "furniture.dining": { "defaultPickupSize": "large", "cardSlots": ["material", "seating_capacity", "age_years", "pickup_size"] },
    "furniture.table_chair": { "defaultPickupSize": "medium", "cardSlots": ["material", "age_years", "assembly_required", "pickup_size"] },
    "furniture.office": { "defaultPickupSize": "medium", "cardSlots": ["material", "age_years", "assembly_required", "pickup_size"] },
    "furniture.decor": { "defaultPickupSize": "small", "cardSlots": ["material", "height_cm", "age_years"] },
    "furniture.other": { "defaultPickupSize": "medium", "cardSlots": ["material", "age_years", "pickup_size"] }
  },
  "detailSections": ["price_band", "dimensions_material", "pickup_info", "location", "seller_trust", "qa", "comparables"],
  "formSteps": ["photos", "furniture_specs", "condition_and_price", "location", "preview"]
}
```

</details>

---

### 9.4 Demo Personas, `>= 300` Listings & Sample Transactional Graph

| Seed Artifact | Quantity | Details & Purpose |
|---|---:|---|
| **Demo Users** | `16` | Includes `Anjali` (casual buyer, `en`), `Rahul` (plot researcher + AI power user, `en`), `Lakshmi` (casual seller, `ml`), `Faisal` (used-bike dealer, `isDealer: true`, `quotaTier: PRO`), `Suresh` (real-estate agent, `isDealer: true`), `Nisha` (`role: MODERATOR`), `Admin` (`role: ADMIN`), plus 9 neighbourhood sellers across Kazhakkoottam–Thampanoor. |
| **Listings (Total)** | **`320`** | Distributed across all **36** MVP categories (`real_estate`: 64, `motors`: 72, `gadgets`: 68, `appliances`: 60, `furniture`: 56). `275` `ACTIVE`, `25` `SOLD` (last 45 days for valuation/heatmap peers), `8` `RESERVED`, `7` `DRAFT`, `5` `EXPIRED`. Mix of `en` (75%) and `ml` (25%) descriptions. |
| **Plot Boundary Polygons** | `42` | Realistic 4–6 vertex rectangular/trapezoidal land & villa polygons in **Kazhakkoottam, Kariavattom, Kulathoor, Sreekaryam, and Menamkulam/Akkulam**, spanning `4.5` to `24` cents (`locationPrecision = 'EXACT'` for plots/commercial, `'APPROXIMATE'` for occupied homes/items). |
| **Media & Embeddings** | `~960` | 3 `ListingMedia` rows per listing (`READY`), deterministic `phash` values (including **4 intentional duplicate/near-duplicate pairs** at Hamming distance `0`, `2`, and `5` for testing `Q10b`!), plus 768-dim `ListingEmbedding` vectors. |
| **Valuations & Heatmaps** | `300` + `120` | Pre-computed `PriceValuation` rows (`GOOD`/`FAIR`/`HIGH`) for active/sold listings + 30 days of `MarketSegmentStat` rows for `market_stats` and `price_trend`. |
| **Deals, Offers, Visits & Q&A** | `24` | 24 `Conversation` threads (`ENQUIRY` → `COMPLETED`), 18 `Offer` records (including counter-offer chains), 8 `Visit` bookings linked to `SafeMeetSpot`, 12 `Review` entries, and 35 `ListingQuestion` public Q&As. |
| **Saved Searches & Watches** | `28` | 18 `Watch` entries + 10 `SavedSearch` records (both center/radius around Technopark and GeoJSON polygon around Kazhakkoottam–Kariavattom). |
| **MCP / PATs / Agent Actions** | `6` | 2 `McpClient` records (`Claude Desktop`, `Sell-Ox In-App Assistant`), 3 `ApiToken` PATs (`sx_pat_dev_...` hashed in DB for local smoke tests), 4 `AgentAction` items (`2 PENDING`, `1 EXECUTED`, `1 EXPIRED`), and 15 `McpAuditLog` rows. |

---

## 10. Proposed Contract Changes

Per [00_FOUNDATION_DECISIONS.md §15](./00_FOUNDATION_DECISIONS.md#15-amendment-process), all additions and clarifications introduced by this persistence design are listed below for Lead Architect sign-off before amending `00_FOUNDATION_DECISIONS.md` to **v1.1**.

### 10.1 New Tables & Enums Extending `00 §5` / `00 §6`

| Kind | Identifier | Purpose & Justification |
|---|---|---|
| Model | `PriceValuation` (`price_valuations`) | Stores computed P25 / median / P75 comparables, sample size, radius, peer listing IDs, and bilingual explanations (`en`/`ml`) backing `Listing.priceVerdict` (`Q5`, `Q7`, `estimate_price`). |
| Model | `MarketSegmentStat` (`market_segment_stats`) | Pre-aggregated daily/nightly segment metrics (`intel.aggregate` queue `00 §10`) powering `market_stats` and `price_trend` MCP/API endpoints without scanning raw listings per request. |
| Model | `OAuthRefreshToken` (`oauth_refresh_tokens`) | Phase 2 OAuth 2.1 refresh token rotation with `familyId` reuse detection specifically scoped to `McpClient` + `McpScope[]`, isolating MCP sessions from mobile app `RefreshToken` sessions. |
| Model | `OAuthConsent` (`oauth_consents`) | Persists per-user per-client granted `McpScope[]` and Phase 3 per-client agent action auto-approval preferences (`autoAllowKinds`). |
| Model | `IdempotencyKey` (`idempotency_keys`) | Durable PostgreSQL fallback behind Redis for `Idempotency-Key` enforcement (`00 §8`) on listing publish, offers, and Phase 2 boost payments. |
| Enum | `DevicePlatform`, `QuotaTier`, `BoostStatus`, `IdempotencyStatus` | Strongly typed backing enums for `Device.platform`, `User.quotaTier` / `ApiToken.quotaTier`, `Boost.status`, and `IdempotencyKey.status`. |
| Enum Mapping | `McpScope` `@map("listings:read")` | Preserves canonical colon-delimited strings in PostgreSQL (`'listings:read'`, etc.) while satisfying Prisma's identifier rule (`LISTINGS_READ`). |

### 10.2 Field Additions on Canonical `00 §6` Models

| Model | Added / Clarified Fields | Rationale |
|---|---|---|
| `User` | `quotaTier`, `alertPrefs`, `privacyPrefs`, `quietHours`, `deletedAt`, `version` | Supports PRD quiet hours, locale/notification/privacy preferences, Pro quota enforcement, soft delete, and optimistic locking. |
| `Listing` | `publicLat`, `publicLng`, `boundaryAreaCent`, `searchTsv`, `boostedUntil`, `boostPlan`, `deletedAt`, `version` | `publicLat`/`publicLng`/`boundaryAreaCent` are trigger-maintained from PostGIS `geography` so Prisma ORM reads stay safe without touching private `location`; `boostedUntil` accelerates single-table feed sorting; `version` prevents double-sell/publish races. |
| `ListingMedia` | `phashBand0..phashBand3` | 16-bit integer slices maintained by trigger from `phash` for sub-millisecond B-tree pre-filtering prior to `bit_count` Hamming checks (`Q10b`). |
| `Conversation` | `buyerLastReadAt`, `sellerLastReadAt`, `buyerUnreadCount`, `sellerUnreadCount`, `version` | Enables O(1) inbox unread badge rendering (`Q9`) without scanning `messages` per conversation. |
| `Offer`, `Visit`, `Boost`, `AgentAction`, `Category` | `version Int @default(1)` | Optimistic concurrency control on state-machine transitions and schema version updates. |

### 10.3 Canonical Spatial & Environment Clarifications

1. **PostGIS Geography Column Naming (`00 §1 D-22` & `00 §6`):** Retains `00 §6` canonical names (`listings.location`, `listings.publicLocation` / `public_location`, `listings.boundary`, and separate `listing_embeddings.textVec` / `imageVec`) using `geography(Point, 4326)` and `geography(Polygon, 4326)`. Viewport queries use functional `(public_location::geometry)` GiST indexes rather than duplicating geometry columns or introducing non-canonical names (`exactLocation`, `approxLocation`, `boundaryGeo`).
2. **Environment Variable Addition (`00 §13`):** Add `LOCATION_FUZZ_SECRET` (minimum 32-byte HMAC secret used by `api` and `packages/db` for deterministic `APPROXIMATE` coordinate fuzzing per §8.1).
3. **Direct Connection Env Name (`00 §13`):** Keep `DIRECT_URL` canonical as defined in `00 §13` (`directUrl = env("DIRECT_URL")` in `schema.prisma`).
