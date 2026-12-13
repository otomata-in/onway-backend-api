# 04 — Backend API, Realtime, Media & Workers Specification

> **Status:** Baseline v1.0
> **Date:** December 13, 2026
> **Package Scope:** `api/` (Fastify 5 + Socket.IO), `workers/` (BullMQ), `packages/contracts/` (Zod + OpenAPI 3.1)
> **Canonical Contract:** [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) — **wins on any conflict**. All routes, enums, error codes, Socket.IO events, BullMQ queues, env vars, and quotas come from `00` §4–§14. New/extended identifiers proposed in this document are explicitly marked **[Proposed — §8]** and cataloged in [§8 Proposed Contract Changes](#8-proposed-contract-changes).
> **Related Docs:** [INITIAL_PLAN.md](./INITIAL_PLAN.md) · [01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md)

---

## Table of Contents

1. [API Foundations & Wire Conventions](#1-api-foundations--wire-conventions)
   - [1.1 Base URLs, Versioning & Ports](#11-base-urls-versioning--ports)
   - [1.2 Content Negotiation & Upload Strategy](#12-content-negotiation--upload-strategy)
   - [1.3 Request & Response Headers](#13-request--response-headers)
   - [1.4 Response Envelopes & Cursor Pagination](#14-response-envelopes--cursor-pagination)
   - [1.5 Error Envelope & Complete Error Code Mapping](#15-error-envelope--complete-error-code-mapping)
   - [1.6 Rate Limiting & Quota Buckets](#16-rate-limiting--quota-buckets)
   - [1.7 Core Shared TypeScript DTO & Zod Contracts (`@sellox/contracts`)](#17-core-shared-typescript-dto--zod-contracts-selloxcontracts)
2. [Complete REST Endpoint Catalog (`/v1`)](#2-complete-rest-endpoint-catalog-v1)
   - [2.0 Route Reconciliation Reference](#20-route-reconciliation-reference)
   - [2.1 Health & Config](#21-health--config)
   - [2.2 Auth, Sessions & Profile (`/v1/auth/*`, `/v1/me/*`)](#22-auth-sessions--profile-v1auth-v1me)
   - [2.3 Modes, Categories & Localities](#23-modes-categories--localities)
   - [2.4 Explore Map, Feed, Search & Intelligence](#24-explore-map-feed-search--intelligence)
   - [2.5 Listings & Q&A](#25-listings--qa)
   - [2.6 Media](#26-media)
   - [2.7 Conversations, Offers & Visits](#27-conversations-offers--visits)
   - [2.8 Watchlist, Saved Searches, Notifications, Sellers & Reviews](#28-watchlist-saved-searches-notifications-sellers--reviews)
   - [2.9 Verification](#29-verification)
   - [2.10 AI & In-App Assistant](#210-ai--in-app-assistant)
   - [2.11 Trust, Reports & Blocks](#211-trust-reports--blocks)
   - [2.12 MCP Platform & Agent Action Inbox](#212-mcp-platform--agent-action-inbox)
   - [2.13 Monetisation & Boosts (Phase 2)](#213-monetisation--boosts-phase-2)
   - [2.14 Admin & Moderation (`/v1/admin/*`)](#214-admin--moderation-v1admin)
3. [Media Upload & Processing Pipeline Specification](#3-media-upload--processing-pipeline-specification)
4. [Realtime Socket.IO (`/rt`) Specification](#4-realtime-socketio-rt-specification)
5. [BullMQ Workers & Scheduled Jobs Specification](#5-bullmq-workers--scheduled-jobs-specification)
6. [Push & Notification Template Registry](#6-push--notification-template-registry)
7. [OpenAPI Generation & Contract CI Pipeline](#7-openapi-generation--contract-ci-pipeline)
8. [Proposed Contract Changes](#8-proposed-contract-changes)

---

## 1. API Foundations & Wire Conventions

### 1.1 Base URLs, Versioning & Ports

| Environment | REST API Base URL | Socket.IO (`/rt`) Base URL | MCP Streamable HTTP | Media CDN | Local Port |
|---|---|---|---|---|---|
| **Local dev** | `http://localhost:4100/v1` | `http://localhost:4100` (ns `/rt`) | `http://localhost:4200/mcp` | `http://localhost:9000/sellox-media` | `4100` |
| **Staging** | `https://api-staging.sellox.app/v1` | `https://api-staging.sellox.app` (ns `/rt`) | `https://mcp-staging.sellox.app/mcp` | `https://cdn-staging.sellox.app` | — |
| **Production** | `https://api.sellox.app/v1` | `https://api.sellox.app` (ns `/rt`) | `https://mcp.sellox.app/mcp` | `https://cdn.sellox.app` | — |

- **Versioning:** All domain routes live under `/v1` (`00 §7`). Only infrastructure probes (`/health`, `/readyz`) sit at root.
- **Compatibility Policy:** Additive optional fields in JSON responses are non-breaking (Flutter `freezed`/`json_serializable` models must ignore unknown fields). Breaking changes (removing fields, narrowing types, changing enum semantics) require `/v2` with a minimum 90-day `Deprecation` + `Sunset` header window.
- **Timezone & Money:** All timestamps are ISO-8601 UTC (`2026-12-13T12:37:37.000Z`); date-only fields use `YYYY-MM-DD`; display timezone in client UI is `Asia/Kolkata` (`00 D-23`). All monetary amounts are **integer whole INR rupees** (`Int`, `00 D-21`); no paise/decimals.

### 1.2 Content Negotiation & Upload Strategy

- **JSON Only:** All API request and response bodies use `Content-Type: application/json; charset=utf-8` (except `POST /v1/ai/chat` when `stream: true`, which responds with `text/event-stream`). Requests with non-JSON bodies on JSON endpoints return `415 UNSUPPORTED_MEDIA_TYPE`.
- **No `multipart/form-data` on API:** Binary image/video uploads are **never** proxied through Fastify (`00 D-07`). Clients request a presigned S3/R2 PUT URL (`POST /v1/media/upload-url`), upload bytes directly to Cloudflare R2 (prod) or MinIO (dev), and call `POST /v1/media/:id/complete`.
- **Raw Body Preservation:** `POST /v1/payments/webhook` retains raw UTF-8 request bytes prior to JSON parsing so HMAC webhook signatures verify against exact wire bytes.

### 1.3 Request & Response Headers

#### Request Headers

| Header | Required | Format / Values | Behaviour |
|---|---|---|---|
| `Authorization` | Protected routes | `Bearer <jwt_or_pat>` | 15-min JWT access token for app/admin; `sx_pat_<...>` PAT or OAuth token where PAT/API access is allowed. |
| `X-Request-Id` | Recommended | UUID v4 or ULID (`req_...`) | Echoed verbatim in response `X-Request-Id` and `error.requestId`; server generates `req_<ulid>` if omitted. |
| `Idempotency-Key` | Recommended on creates | UUID v4 (max 64 ASCII chars) | Enforced via Redis lock/cache (24h TTL) on `POST /v1/listings`, `POST /v1/media/upload-url`, `POST /v1/conversations/:id/messages`, `POST /v1/conversations/:id/offers`, `POST /v1/conversations/:id/visits`, `POST /v1/listings/:id/boost`, `POST /v1/reports`. |
| `Accept-Language` | Optional (default `en`) | `en` \| `ml` | Selects localized labels for modes, categories, schema enums, localities, and `error.localizedMessage`. |
| `X-Client` | Recommended (`00 §8`) | `sellox-app/<semver>` \| `sellox-admin/<semver>` \| `sellox-mcp/<semver>` | Telemetry & min-version diagnostics. |
| `X-Device-Id` **[Proposed — §8]** | Optional | Stable per-install UUID | Ties refresh/push devices & view deduplication; hashed in analytics. |
| `X-App-Version` **[Proposed — §8]** | Optional | `<semver>+<build>` (e.g. `1.0.0+42`) | Soft/hard update checks against `/v1/meta/version`. |
| `X-Client-Platform` **[Proposed — §8]** | Optional | `android` \| `ios` \| `web` \| `mcp` | Platform-specific diagnostics & push routing. |
| `X-Internal-Service-Token` | Internal MCP only | Shared `MCP_INTERNAL_SERVICE_TOKEN` | Authenticates trusted calls from `mcp/` to `api/`; paired with `X-Act-As-User-Id` when acting on a user's behalf. |

**Idempotency Replay Semantics:**
1. Keyed in Redis as `idemp:{actorIdOrAnon}:{method}:{routePattern}:{idempotencyKey}` with SHA-256 of canonicalized request body.
2. In-flight duplicate request while first is executing returns `409 CONFLICT` (`code: "CONFLICT"`, message `"Request with this Idempotency-Key is currently in flight"`).
3. Completed duplicate with **identical** body hash replays the exact stored HTTP status code and JSON body (with header `X-Idempotency-Replayed: true`).
4. Reused `Idempotency-Key` with a **different** body hash returns `409 CONFLICT`.

#### Response Headers

| Header | Always / Conditional | Description |
|---|---|---|
| `X-Request-Id` | Always | Echoed or generated request correlation ID. |
| `RateLimit-Limit` | Always (rate-limited routes) | Maximum requests allowed in the active bucket window. |
| `RateLimit-Remaining` | Always (rate-limited routes) | Remaining requests in current window. |
| `RateLimit-Reset` | Always (rate-limited routes) | Integer **seconds remaining** until the active bucket resets. |
| `Retry-After` **[Proposed — §8]** | On `429` / `503` | Integer seconds to wait before retrying (matches `RateLimit-Reset` on `429`). |
| `Cache-Control` | Always | `public, max-age=300` on catalog endpoints (`/v1/modes`, `/v1/categories`, `/v1/categories/:key/schema`); `no-store` on auth/me/conversations/agent-actions. |

### 1.4 Response Envelopes & Cursor Pagination

#### Single Resource Envelope (`200` / `201`)

```json
{
  "data": {
    "id": "b1c2d3e4-f5a6-47b8-9c0d-1e2f3a4b5c6d",
    "publicCode": "SX-7K3P9Q"
  },
  "meta": {
    "requestId": "req_01JEXAMPLE0000000000000001"
  }
}
```

#### Cursor-Paginated List Envelope (`200`)

```json
{
  "data": [
    { "id": "..." }
  ],
  "meta": {
    "cursor": null,
    "nextCursor": "eyJ2IjoxLCJzIjoiMjAyNi0xMi0xM1QxMjoyMDowMC4wMDBaIiwiaWQiOiJiMWMyZDNlNCJ9",
    "hasMore": true,
    "totalApprox": 142
  }
}
```

- **Pagination Query Params:** `?limit=20` (default `20`, min `1`, max `50`) and `?cursor=<opaque_base64url>`.
- **Cursor Fields:** `nextCursor` and `hasMore` are canonical (`00 §8`). `cursor` (echoed request cursor) and `totalApprox` (fast estimated count via Postgres `EXPLAIN` or `COUNT(*)` capped at 1000) are **[Proposed — §8]**.
- **Deterministic Keyset Ordering:** Every list endpoint orders by `(primary_sort_col DESC|ASC, id ASC)` so concurrent writes never skip or duplicate items. Invalid or tampered cursor strings fail with `400 VALIDATION_ERROR`.

### 1.5 Error Envelope & Complete Error Code Mapping

#### Canonical Error Envelope (`00 §8`)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Price must be a positive whole number in INR",
    "localizedMessage": "വില പൂർണ്ണസംഖ്യയായി (INR) നൽകുക",
    "details": [
      {
        "field": "priceInr",
        "issue": "too_small",
        "message": "Number must be greater than or equal to 0"
      }
    ],
    "requestId": "req_01JEXAMPLE0000000000000001"
  }
}
```

- `error.localizedMessage` is **[Proposed — §8]**: returns `ml` when `Accept-Language: ml`, otherwise `en`.

#### Complete Canonical `ErrorCode` Table (`00 §8`)

| `ErrorCode` | HTTP | Retryable | Common Triggers | Client Recovery UX (Flutter) |
|---|---|---|---|---|
| `VALIDATION_ERROR` | `400` | No | Invalid query/body/Zod schema, invalid cursor, missing required category field on publish | Highlight invalid `details[].field` inputs inline; show `localizedMessage` |
| `OTP_INVALID` | `400` | No | Wrong 6-digit OTP entered | Clear OTP boxes, show remaining attempts & `localizedMessage` |
| `OTP_EXPIRED` | `400` | No | OTP TTL (5 min) elapsed or challenge already consumed | Enable "Resend OTP" CTA immediately |
| `UNAUTHORIZED` | `401` | After refresh | Missing/malformed JWT, revoked refresh token, reused refresh token family | Attempt single-flight `/v1/auth/refresh` once; if failed, clear session & push `/login` |
| `TOKEN_EXPIRED` | `401` | After refresh | Access JWT older than 15 min | Transparent single-flight refresh via `POST /v1/auth/refresh`, then replay original request |
| `FORBIDDEN` | `403` | No | Non-owner mutating listing/conversation, blocked user, suspended account, outside service boundary | Show permission/block banner; if `UserStatus=SUSPENDED`, lock session to suspension screen |
| `INSUFFICIENT_SCOPE` | `403` | No | PAT / OAuth token lacks required `McpScope` (e.g. `offers:write`) | Prompt user in AI Connect / MCP client to re-authorize with needed scope |
| `NOT_FOUND` | `404` | No | Unknown UUID/publicCode, hidden `DRAFT`/`REMOVED` listing viewed by non-owner | Show "Listing unavailable or removed" state with "Browse nearby" button |
| `CONFLICT` | `409` | Conditional | Idempotency-Key body mismatch, duplicate report within 24h, messaging own listing | On in-flight idempotency, retry after 1s; otherwise show contextual dialog |
| `LISTING_NOT_EDITABLE` | `409` | No | Editing `SOLD` or `REMOVED` listing | Disable edit controls and refresh listing state |
| `INVALID_STATE_TRANSITION` | `409` | No | Publishing without photos, accepting expired/declined offer, completing cancelled visit | Refetch entity state and update action buttons |
| `OFFER_NOT_ALLOWED` | `409` | No | Offer on `GIVEAWAY` listing, second `PENDING` offer while one is active, non-negotiable block | Refresh conversation deal timeline and explain active offer state |
| `APPROVAL_REQUIRED` | `202` | Poll status | MCP/assistant write action queued in `AgentAction` inbox awaiting user approval (`00 §8`) | Navigate/deep-link to `/inbox/agent-actions` or render inline Approve/Reject card |
| `PAYLOAD_TOO_LARGE` | `413` | No | Image `> 15 MB`, video `> 100 MB`, or JSON body `> 1 MB` | Compress image on-device or reject file picker selection with size notice |
| `UNSUPPORTED_MEDIA_TYPE` | `415` | No | Non-JSON API request body, or presign MIME outside `jpeg/png/webp/mp4` | Convert/transcode media on-device or block unsupported file |
| `RATE_LIMITED` | `429` | After wait | Request rate exceeded for bucket | Disable submit and show countdown using `RateLimit-Reset` / `Retry-After` |
| `QUOTA_EXCEEDED` | `429` | After reset / upgrade | Active listings > `20` (free), AI daily cap reached, MCP daily call/export cap reached | Show quota banner with upgrade/cleanup CTA (e.g., mark old items sold) |
| `OTP_TOO_MANY_ATTEMPTS` | `429` | After wait | `> 5` wrong OTP attempts on challenge or `> 3` OTP requests / 15 min (`00 §14`) | Show lockout timer from `Retry-After` and suggest Google Sign-In |
| `UPSTREAM_UNAVAILABLE` | `503` | Yes (exp) | Gemini API, OTP provider, R2, Redis, or OSRM unreachable; `/readyz` failed | Show non-blocking retry banner; queue offline draft locally if selling |
| `INTERNAL_ERROR` | `500` | Yes (1–2x) | Unhandled exception or unexpected DB constraint error | Log `requestId` to Sentry, show generic retry prompt with support `requestId` |

### 1.6 Rate Limiting & Quota Buckets

Rate limiting is enforced in Fastify via Redis (`rl:{bucket}:{identifier}`) using sliding-window counters.

| Bucket ID | Window | Limit | Key Dimension | Endpoints |
|---|---|---|---|---|
| `RATE_AUTH_OTP` | `15 min` | `3` / phone + `10` / IP | Normalized E.164 phone & client IP | `POST /v1/auth/otp/request`, `POST /v1/verification/email/request` |
| `RATE_AUTH_VERIFY` | `15 min` | `15` / IP (`5` attempts / challenge) | Client IP & `challengeId` | `POST /v1/auth/otp/verify`, `POST /v1/auth/google`, `POST /v1/auth/refresh`, `POST /v1/verification/email/verify` |
| `RATE_WRITE` | `1 min` | `30` / user | `userId` | Listing mutations, offers, visits, reviews, saved searches, profile updates, agent-action approvals |
| `RATE_CHAT_MSG` | `1 min` | `60` / user (`00 §14`) | `userId` | `POST /v1/conversations/:id/messages` (+ `20` new convs/day if account `< 7 days`) |
| `RATE_SEARCH` | `1 min` | `60` / user (`30` / IP anon) | `userId` or IP | `GET /v1/search`, `GET /v1/map/listings`, `GET /v1/map/heatmap`, `GET /v1/feed` |
| `RATE_AI` | `1 min` & `24 h` | `10` / min; `30` / day free (`200` Pro) | `userId` | `POST /v1/ai/*`, `POST /v1/search/parse` (LLM path), `POST /v1/search/image`, `POST /v1/intel/price-estimate` |
| `RATE_REPORT` | `1 hour` | `10` / user | `userId` | `POST /v1/reports`, `POST /v1/users/:id/block` |
| `RATE_DEFAULT` | `1 min` | `120` / user (`60` / IP anon) (`00 §14`) | `userId` or IP | All remaining REST endpoints |
| `RATE_MCP_QUOTA` | `1 h` / `24 h` | Anon `30/hr`; PAT Free `600/day`; Pro `10k/day` | Token ID or IP | Calls authenticated via PAT/OAuth or MCP internal proxy |

### 1.7 Core Shared TypeScript DTO & Zod Contracts (`@sellox/contracts`)

All schemas below live in `packages/contracts/src/` and are compiled for `api/`, `workers/`, `mcp/`, and `admin/`, and exported to `openapi.json` for Flutter Dart codegen.

```typescript
import { z } from 'zod';

// ============================================================================
// 1. Canonical Enums (00_FOUNDATION_DECISIONS.md §5)
// ============================================================================
export const UserRoleSchema = z.enum(['USER', 'MODERATOR', 'ADMIN']);
export const UserStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'DELETED']);
export const AuthProviderSchema = z.enum(['PHONE', 'GOOGLE']);
export const VerificationTypeSchema = z.enum(['PHONE', 'EMAIL', 'GOVT_ID']);
export const VerificationStatusSchema = z.enum(['PENDING', 'VERIFIED', 'REJECTED']);
export const LanguageSchema = z.enum(['en', 'ml']);

export const ListingTypeSchema = z.enum(['SALE', 'RENT', 'GIVEAWAY']);
export const ListingStatusSchema = z.enum([
  'DRAFT',
  'PENDING_REVIEW',
  'ACTIVE',
  'RESERVED',
  'SOLD',
  'EXPIRED',
  'REMOVED',
  'REJECTED',
  // [Proposed — §8]: optionally 'PAUSED' if pause transitions outside DRAFT
]);
export const ItemConditionSchema = z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'FOR_PARTS']);
export const LocationPrecisionSchema = z.enum(['EXACT', 'APPROXIMATE']);
export const MediaTypeSchema = z.enum(['IMAGE', 'VIDEO']);
export const MediaStatusSchema = z.enum(['UPLOADING', 'PROCESSING', 'READY', 'FAILED', 'REJECTED']);
export const PriceVerdictSchema = z.enum(['GOOD', 'FAIR', 'HIGH', 'UNKNOWN']);

export const ConversationStatusSchema = z.enum(['OPEN', 'ARCHIVED', 'BLOCKED']);
export const DealStageSchema = z.enum([
  'ENQUIRY',
  'NEGOTIATING',
  'AGREED',
  'VISIT_SCHEDULED',
  'COMPLETED',
  'CANCELLED',
]);
export const MessageTypeSchema = z.enum(['TEXT', 'IMAGE', 'OFFER', 'VISIT', 'SYSTEM']);
export const OfferStatusSchema = z.enum([
  'PENDING',
  'COUNTERED',
  'ACCEPTED',
  'DECLINED',
  'WITHDRAWN',
  'EXPIRED',
]);
export const VisitStatusSchema = z.enum([
  'PROPOSED',
  'CONFIRMED',
  'RESCHEDULED',
  'CANCELLED',
  'COMPLETED',
  'NO_SHOW',
]);

export const AlertFrequencySchema = z.enum(['INSTANT', 'DAILY', 'WEEKLY', 'OFF']);
export const NotificationTypeSchema = z.enum([
  'NEW_MATCH',
  'PRICE_DROP',
  'NEW_MESSAGE',
  'OFFER_RECEIVED',
  'OFFER_UPDATED',
  'VISIT_REQUESTED',
  'VISIT_UPDATED',
  'VISIT_REMINDER',
  'LISTING_EXPIRING',
  'LISTING_EXPIRED',
  'LISTING_APPROVED',
  'LISTING_REJECTED',
  'LISTING_SOLD_WATCHED',
  'AGENT_ACTION_PENDING',
  'AGENT_ACTION_RESULT',
  'REVIEW_RECEIVED',
  'SAFETY_ALERT',
  'SYSTEM',
]);

export const ReportTargetTypeSchema = z.enum(['LISTING', 'USER', 'MESSAGE']);
export const ReportReasonSchema = z.enum([
  'SCAM',
  'PROHIBITED_ITEM',
  'WRONG_CATEGORY',
  'DUPLICATE',
  'MISLEADING',
  'OFFENSIVE',
  'ALREADY_SOLD',
  'OTHER',
]);
export const ReportStatusSchema = z.enum(['OPEN', 'IN_REVIEW', 'ACTIONED', 'DISMISSED']);
export const RiskSignalTypeSchema = z.enum([
  'DUPLICATE_PHOTO',
  'PRICE_ANOMALY',
  'NEW_ACCOUNT',
  'RELIST_SPAM',
  'PROHIBITED_CONTENT',
  'CHAT_ADVANCE_PAYMENT',
  'CHAT_PAYMENT_QR',
  'CHAT_OFF_PLATFORM_LINK',
  'CHAT_OTP_REQUEST',
  'MASS_MESSAGING',
]);
export const RiskLevelSchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);
export const ModerationActionTypeSchema = z.enum([
  'APPROVE',
  'REJECT',
  'REMOVE',
  'RESTORE',
  'WARN_USER',
  'SUSPEND_USER',
  'UNSUSPEND_USER',
]);

export const McpScopeSchema = z.enum([
  'listings:read',
  'market:read',
  'account:read',
  'listings:write',
  'alerts:write',
  'offers:write',
  'chats:read',
  'chats:write',
]);
export const AgentActionStatusSchema = z.enum([
  'PENDING',
  'APPROVED',
  'REJECTED',
  'EXECUTING',
  'EXECUTED',
  'FAILED',
  'EXPIRED',
]);
export const AgentActionKindSchema = z.enum([
  'PUBLISH_LISTING',
  'UPDATE_LISTING',
  'MARK_SOLD',
  'RENEW_LISTING',
  'SEND_OFFER',
  'ASK_QUESTION',
  'SEND_MESSAGE',
]);
export const TokenKindSchema = z.enum(['PAT', 'OAUTH_ACCESS']);
export const AiJobTypeSchema = z.enum([
  'LISTING_DRAFT',
  'NL_QUERY_PARSE',
  'IMAGE_EMBED',
  'TEXT_EMBED',
]);
export const AiJobStatusSchema = z.enum(['QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED']);
export const BoostPlanSchema = z.enum(['BOOST_3D', 'BOOST_7D', 'TOP_7D']);

export const ErrorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'TOKEN_EXPIRED',
  'FORBIDDEN',
  'INSUFFICIENT_SCOPE',
  'NOT_FOUND',
  'CONFLICT',
  'LISTING_NOT_EDITABLE',
  'INVALID_STATE_TRANSITION',
  'OFFER_NOT_ALLOWED',
  'APPROVAL_REQUIRED',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'RATE_LIMITED',
  'QUOTA_EXCEEDED',
  'OTP_INVALID',
  'OTP_EXPIRED',
  'OTP_TOO_MANY_ATTEMPTS',
  'UPSTREAM_UNAVAILABLE',
  'INTERNAL_ERROR',
]);

// ============================================================================
// 2. Shared Value Objects & Envelopes
// ============================================================================
export const LocalizedTextSchema = z.object({
  en: z.string().min(1),
  ml: z.string().min(1),
});

export const GeoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

// GeoJSON Polygon ring in [lng, lat] order, closed ring >= 4 points, max 64 vertices
export const GeoPolygonSchema = z.object({
  type: z.literal('Polygon'),
  coordinates: z
    .array(
      z
        .array(z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]))
        .min(4)
        .max(64),
    )
    .length(1),
});

export const PriceDisplaySchema = z.object({
  amountInr: z.number().int().min(0).max(2_147_483_647),
  formatted: z.string(),        // e.g. "₹1,20,000" or "Free"
  shortFormatted: z.string(),   // e.g. "₹1.2 L" or "₹55k"
  negotiable: z.boolean(),
  listingType: ListingTypeSchema,
  pricePerUnit: z
    .object({
      value: z.number(),
      unit: z.string(),         // e.g. "cent" | "sqft"
      formatted: z.string(),    // e.g. "₹4.5 L/cent"
    })
    .nullable()
    .optional(),
});

export const FairPriceBandSchema = z.object({
  verdict: PriceVerdictSchema,
  bandMinInr: z.number().int().nullable(),
  bandMaxInr: z.number().int().nullable(),
  medianInr: z.number().int().nullable(),
  deltaPct: z.number().nullable(),     // negative = below median (good), positive = above
  comparableCount: z.number().int().min(0),
  radiusKm: z.number(),
  windowDays: z.number().int(),
  explanation: z.string(),             // Localized per Accept-Language
});

export const PaginationMetaSchema = z.object({
  cursor: z.string().nullable().optional(),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
  totalApprox: z.number().int().nonnegative().optional(),
});

export const apiSuccessSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    data: dataSchema,
    meta: PaginationMetaSchema.partial().optional(),
  });

// ============================================================================
// 3. Modes & Category Schema Dialect
// ============================================================================
export const ModeSummarySchema = z.object({
  key: z.string(),
  name: z.string(),             // Localized by Accept-Language
  names: LocalizedTextSchema,   // Always provides en & ml for instant offline switching
  themePrimary: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  iconKey: z.string(),
  defaultRadiusKm: z.number().int().positive(),
  displayOrder: z.number().int(),
  enabled: z.boolean(),
  isVirtual: z.boolean(),       // true for 'all'
});

export const CategoryFieldDefSchema = z.object({
  key: z.string().regex(/^[a-z0-9_]+$/),
  type: z.enum(['string', 'integer', 'number', 'boolean', 'enum', 'date']),
  label: LocalizedTextSchema,
  unit: z
    .object({
      key: z.string(),
      en: z.string(),
      ml: z.string(),
    })
    .nullable()
    .optional(),
  requiredForPublish: z.boolean(),
  applicableListingTypes: z.array(ListingTypeSchema).optional(),
  validation: z
    .object({
      min: z.number().optional(),
      max: z.number().optional(),
      minLength: z.number().int().optional(),
      maxLength: z.number().int().optional(),
      pattern: z.string().optional(),
    })
    .optional(),
  options: z
    .array(
      z.object({
        value: z.string(),
        label: LocalizedTextSchema,
      }),
    )
    .optional(),
  uiHint: z.object({
    widget: z.enum(['text', 'number', 'chips', 'dropdown', 'toggle', 'date', 'slider']),
    placeholder: LocalizedTextSchema.optional(),
    group: z.string(),
  }),
});

export const CategoryFacetConfigSchema = z.object({
  fieldKey: z.string(),
  filterType: z.enum(['exact', 'multi_enum', 'range', 'boolean']),
  priority: z.number().int(),
  quickChip: z.boolean(),
  presets: z
    .array(
      z.object({
        label: LocalizedTextSchema,
        value: z.union([z.string(), z.boolean()]).optional(),
        min: z.number().optional(),
        max: z.number().optional(),
      }),
    )
    .optional(),
});

export const CategoryCardSlotSchema = z.object({
  fieldKey: z.string(),
  formatTemplate: LocalizedTextSchema, // e.g. { en: "{{km_driven}} km", ml: "{{km_driven}} കി.മീ" }
  iconKey: z.string().optional(),
});

export const CategorySchemaDtoSchema = z.object({
  categoryKey: z.string(),
  modeKey: z.string(),
  schemaVersion: z.number().int().positive(),
  name: LocalizedTextSchema,
  allowedListingTypes: z.array(ListingTypeSchema),
  requiresCondition: z.boolean(),
  supportsBoundary: z.boolean(),
  fairPriceModelKey: z.string(),
  fields: z.array(CategoryFieldDefSchema),
  facets: z.array(CategoryFacetConfigSchema),
  cardSlots: z.array(CategoryCardSlotSchema).max(4),
  detailSections: z.array(
    z.object({
      id: z.string(),
      title: LocalizedTextSchema,
      fieldKeys: z.array(z.string()),
    }),
  ),
  sellSteps: z.array(
    z.object({
      stepKey: z.string(),
      title: LocalizedTextSchema,
      fieldKeys: z.array(z.string()),
    }),
  ),
  mapPinTemplate: z.object({
    iconKey: z.string(),
    badgeFieldKey: z.string().nullable().optional(),
    showBoundary: z.boolean(),
  }),
});

// ============================================================================
// 4. Media, Seller, Listing & Map DTOs
// ============================================================================
export const MediaVariantsSchema = z.object({
  thumb320: z.string().url().nullable(),
  card720: z.string().url().nullable(),
  full1440: z.string().url().nullable(),
  poster720: z.string().url().nullable().optional(),
  video720p: z.string().url().nullable().optional(),
});

export const ListingMediaDtoSchema = z.object({
  id: z.string().uuid(),
  type: MediaTypeSchema,
  status: MediaStatusSchema,
  sortOrder: z.number().int().min(0),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  durationSec: z.number().int().nullable().optional(),
  blurHash: z.string().nullable(),
  takenInApp: z.boolean(),
  variants: MediaVariantsSchema,
});

export const SellerPublicDtoSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string(),
  avatarUrl: z.string().url().nullable(),
  verifications: z.array(VerificationTypeSchema), // e.g. ["PHONE", "EMAIL"]
  ratingAvg: z.number().min(0).max(5).nullable(),
  ratingCount: z.number().int().min(0),
  soldCount: z.number().int().min(0),
  activeListingCount: z.number().int().min(0),
  responseTimeMinutes: z.number().int().nullable(),
  memberSince: z.string().datetime(),
  lastActiveAt: z.string().datetime().nullable(),
  isProSeller: z.boolean(),
});

export const ListingCardDtoSchema = z.object({
  id: z.string().uuid(),
  publicCode: z.string(),
  modeKey: z.string(),
  categoryKey: z.string(),
  listingType: ListingTypeSchema,
  status: ListingStatusSchema,
  title: z.string(),
  price: PriceDisplaySchema,
  fairPriceVerdict: PriceVerdictSchema,
  condition: ItemConditionSchema.nullable(),
  openToExchange: z.boolean(),
  thumbnail: ListingMediaDtoSchema.nullable(),
  mediaCount: z.number().int().min(0),
  cardSpecs: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      valueText: z.string(),
      iconKey: z.string().nullable().optional(),
    }),
  ),
  localityName: z.string(),
  district: z.string(),
  publicPoint: GeoPointSchema,
  locationPrecision: LocationPrecisionSchema,
  hasBoundary: z.boolean(),
  distanceMeters: z.number().int().nullable().optional(),
  etaMinutes: z.number().int().nullable().optional(),
  isPromoted: z.boolean(),
  boostPlan: BoostPlanSchema.nullable().optional(),
  isWatched: z.boolean().optional(),
  seller: SellerPublicDtoSchema.pick({
    id: true,
    displayName: true,
    avatarUrl: true,
    verifications: true,
    ratingAvg: true,
  }),
  publishedAt: z.string().datetime().nullable(),
  expiresAt: z.string().datetime().nullable(),
});

export const ListingDetailDtoSchema = ListingCardDtoSchema.extend({
  description: z.string(),
  schemaVersion: z.number().int(),
  attributes: z.record(z.unknown()),
  media: z.array(ListingMediaDtoSchema),
  boundary: GeoPolygonSchema.nullable(),
  approxRadiusMeters: z.number().int().nullable(), // non-null when APPROXIMATE (e.g. 500)
  fairPriceBand: FairPriceBandSchema.nullable(),
  priceChangeCount: z.number().int().min(0),
  relistCount: z.number().int().min(0),
  riskNotice: z
    .object({
      level: RiskLevelSchema,
      reasons: z.array(z.string()), // Safe user-facing warnings only
    })
    .nullable(),
  seller: SellerPublicDtoSchema,
  stats: z.object({
    views: z.number().int().min(0),
    saves: z.number().int().min(0),
  }),
  viewerContext: z
    .object({
      isOwner: z.boolean(),
      isWatched: z.boolean(),
      conversationId: z.string().uuid().nullable(),
      hasReported: z.boolean(),
    })
    .optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const MapClusterDtoSchema = z.object({
  clusterId: z.string(),
  point: GeoPointSchema,
  count: z.number().int().min(2),
  minPriceInr: z.number().int().nullable(),
  medianPriceInr: z.number().int().nullable(),
  bounds: z.object({
    minLat: z.number(),
    minLng: z.number(),
    maxLat: z.number(),
    maxLng: z.number(),
  }),
  expandZoom: z.number().int().min(1).max(20),
});

export const MapPinDtoSchema = z.object({
  listingId: z.string().uuid(),
  publicCode: z.string(),
  point: GeoPointSchema, // Always public_location
  priceInr: z.number().int(),
  shortPrice: z.string(),
  modeKey: z.string(),
  categoryKey: z.string(),
  listingType: ListingTypeSchema,
  priceVerdict: PriceVerdictSchema,
  isPromoted: z.boolean(),
  isNewSince: z.boolean(),
  hasBoundary: z.boolean(),
  boundary: GeoPolygonSchema.nullable().optional(), // Included at zoom >= 15
});

// ============================================================================
// 5. Chat, Offers, Visits, Saved Searches & Agent Actions
// ============================================================================
export const OfferDtoSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  senderId: z.string().uuid(),
  amountInr: z.number().int().positive(),
  note: z.string().max(500).nullable(),
  status: OfferStatusSchema,
  counterOfId: z.string().uuid().nullable(),
  expiresAt: z.string().datetime(),
  createdAt: z.string().datetime(),
  respondedAt: z.string().datetime().nullable(),
});

export const SafeMeetSpotDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  category: z.string(), // e.g. 'POLICE_STATION' | 'MALL' | 'TECH_PARK_GATE' | 'BANK'
  address: z.string(),
  point: GeoPointSchema,
  distanceMeters: z.number().int().optional(),
  hoursNote: z.string().nullable(),
});

export const VisitDtoSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  proposedById: z.string().uuid(),
  scheduledAt: z.string().datetime(),
  status: VisitStatusSchema,
  safeMeetSpot: SafeMeetSpotDtoSchema.nullable(),
  customLocation: z
    .object({
      label: z.string(),
      point: GeoPointSchema,
    })
    .nullable(),
  notes: z.string().max(500).nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const MessageDtoSchema = z.object({
  id: z.string().uuid(),
  conversationId: z.string().uuid(),
  senderId: z.string().uuid().nullable(), // null for SYSTEM
  type: MessageTypeSchema,
  body: z.string().nullable(),
  media: ListingMediaDtoSchema.nullable().optional(),
  offer: OfferDtoSchema.nullable().optional(),
  visit: VisitDtoSchema.nullable().optional(),
  riskWarnings: z.array(
    z.object({
      signal: RiskSignalTypeSchema,
      bannerText: z.string(), // Localized safety warning shown below message
    }),
  ),
  clientTempId: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
});

export const ConversationDtoSchema = z.object({
  id: z.string().uuid(),
  listing: ListingCardDtoSchema.pick({
    id: true,
    publicCode: true,
    title: true,
    price: true,
    status: true,
    thumbnail: true,
    modeKey: true,
    categoryKey: true,
  }),
  buyerId: z.string().uuid(),
  sellerId: z.string().uuid(),
  counterpart: SellerPublicDtoSchema.pick({
    id: true,
    displayName: true,
    avatarUrl: true,
    verifications: true,
    lastActiveAt: true,
  }),
  status: ConversationStatusSchema,
  dealStage: DealStageSchema,
  unreadCount: z.number().int().min(0),
  lastMessage: MessageDtoSchema.nullable(),
  activeOffer: OfferDtoSchema.nullable(),
  upcomingVisit: VisitDtoSchema.nullable(),
  lastMessageAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});

export const SavedSearchDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(80),
  modeKey: z.string(),
  categoryKey: z.string().nullable(),
  filtersJson: z.record(z.unknown()),
  center: GeoPointSchema.nullable(),
  radiusKm: z.number().min(1).max(100).nullable(),
  polygon: GeoPolygonSchema.nullable(),
  alertFrequency: AlertFrequencySchema,
  unreadMatchesCount: z.number().int().min(0),
  lastMatchedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});

export const AgentActionDtoSchema = z.object({
  id: z.string().uuid(),
  kind: AgentActionKindSchema,
  status: AgentActionStatusSchema,
  clientName: z.string(),
  summary: z.string(),               // Localized human-readable description
  payload: z.record(z.unknown()),    // Editable before approve where applicable
  listingId: z.string().uuid().nullable(),
  resultEntityId: z.string().uuid().nullable(),
  failureReason: z.string().nullable(),
  expiresAt: z.string().datetime(),
  createdAt: z.string().datetime(),
  resolvedAt: z.string().datetime().nullable(),
});

export type ModeSummaryDto = z.infer<typeof ModeSummarySchema>;
export type CategorySchemaDto = z.infer<typeof CategorySchemaDtoSchema>;
export type ListingCardDto = z.infer<typeof ListingCardDtoSchema>;
export type ListingDetailDto = z.infer<typeof ListingDetailDtoSchema>;
export type MapClusterDto = z.infer<typeof MapClusterDtoSchema>;
export type MapPinDto = z.infer<typeof MapPinDtoSchema>;
export type OfferDto = z.infer<typeof OfferDtoSchema>;
export type VisitDto = z.infer<typeof VisitDtoSchema>;
export type ConversationDto = z.infer<typeof ConversationDtoSchema>;
export type MessageDto = z.infer<typeof MessageDtoSchema>;
export type SavedSearchDto = z.infer<typeof SavedSearchDtoSchema>;
export type AgentActionDto = z.infer<typeof AgentActionDtoSchema>;
```

---

## 2. Complete REST Endpoint Catalog (`/v1`)

### 2.0 Route Reconciliation Reference

Per [00_FOUNDATION_DECISIONS.md §7](./00_FOUNDATION_DECISIONS.md#7-api-surface-canonical-route-groups-v1), canonical route paths below are authoritative. Where product shorthand or legacy draft names appear in earlier notes, use this mapping:

| Shorthand / Alias | Canonical Route (`00 §7`) | Status |
|---|---|---|
| `/healthz`, `/v1/config` | `GET /health`, `GET /v1/meta/version` | Canonical (`00 §7`); `/readyz` proposed in §8 |
| `GET /v1/localities` | `GET /v1/localities/search?q=` | Canonical (`q` optional when `lat/lng` supplied) |
| `GET /v1/explore/pins` | `GET /v1/map/listings` | Canonical (`00 §7`) |
| `GET /v1/stats/heatmap` | `GET /v1/map/heatmap` | Canonical (`00 §7`) |
| `GET /v1/stats/market` | `GET /v1/intel/market-stats` | Canonical (`00 §7`) |
| `POST /v1/ai/price-check` | `POST /v1/intel/price-estimate` | Canonical (`00 §7`) |
| `POST /v1/ai/draft-from-photos` | `POST /v1/ai/listing-draft` | Canonical (`00 §7`) |
| `POST /v1/listings/:id/sold` | `POST /v1/listings/:id/mark-sold` | Canonical (`00 §7`) |
| `POST /v1/media/presign`, `.../confirm`, `.../reorder` | `POST /v1/media/upload-url`, `POST /v1/media/:id/complete`, `PATCH /v1/listings/:id/media/order` | Canonical (`00 §7`) |
| `/v1/chats/*`, `.../mask-call` | `/v1/conversations/*`, `.../call` | Canonical (`00 §7`) |
| `POST /v1/offers/:id/reject` | `POST /v1/offers/:id/decline` | Canonical (`00 §7`, `OfferStatus.DECLINED`) |
| `POST /v1/watchlist/:listingId` | `PUT /v1/watchlist/:listingId` | Canonical (`00 §7`, idempotent upsert) |
| `POST /v1/notifications/read-all` | `POST /v1/notifications/read` | Canonical (`00 §7`, supports `{ all: true }`) |
| `GET /v1/sellers/:id`, `.../reviews`, `POST /v1/listings/:id/review` | `GET /v1/users/:id`, `GET /v1/users/:id/reviews`, `POST /v1/conversations/:id/review` | Canonical (`00 §7`, reviews tied to completed deal) |
| `/v1/mcp/tokens`, `GET /v1/mcp/audit` | `/v1/me/api-tokens`, `GET /v1/me/mcp-activity` | Canonical (`00 §7`) |
| `GET /v1/boosts/plans`, `POST /v1/webhooks/payment` | `GET /v1/boost-plans`, `POST /v1/payments/webhook` | Canonical (`00 §7`) |

---

### 2.1 Health & Config

#### `GET /health`
- **Phase:** `P0` · **Auth:** Public · **Rate Limit:** Exempt · **Idempotency:** Safe
- **Note:** Infrastructure alias `GET /healthz` **[Proposed — §8]** mirrors this exact handler for orchestrator compatibility.
- **Response (`200 OK`):**
```json
{
  "data": {
    "status": "ok",
    "service": "sellox-api",
    "version": "1.0.0",
    "uptimeSec": 14820,
    "timestamp": "2026-12-13T12:37:37.000Z"
  }
}
```
- **Error Codes:** None (always `200` while Node event loop responds).

#### `GET /readyz` **[Proposed — §8]**
- **Phase:** `P0` · **Auth:** Public · **Rate Limit:** Exempt · **Idempotency:** Safe
- **Response (`200 OK`):**
```json
{
  "data": {
    "status": "ready",
    "checks": {
      "postgres": { "ok": true, "latencyMs": 4 },
      "redis": { "ok": true, "latencyMs": 2 },
      "storage": { "ok": true, "latencyMs": 18 }
    }
  }
}
```
- **Error Codes:** `503 UPSTREAM_UNAVAILABLE` if Postgres, Redis, or S3/R2 `HeadBucket` fails within 2,000 ms.

#### `GET /v1/meta/version`
- **Phase:** `P0` · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Note:** Serves app bootstrap configuration (`00 §13` explicitly binds `MAP_TILE_URL` & `MAP_TILE_ATTRIBUTION` here; `GET /v1/config` may be added as alias if desired in §8).
- **Query Params:** `?platform=android|ios|web` (optional), `?appVersion=1.0.0` (optional).
- **Response (`200 OK`):**
```json
{
  "data": {
    "minSupportedVersion": { "android": "1.0.0", "ios": "1.0.0" },
    "latestVersion": { "android": "1.0.0", "ios": "1.0.0" },
    "forceUpdate": false,
    "map": {
      "tileUrl": "https://tiles.example.com/styles/positron/{z}/{x}/{y}.png",
      "darkTileUrl": "https://tiles.example.com/styles/dark/{z}/{x}/{y}.png",
      "attribution": "© OpenStreetMap contributors",
      "defaultCenter": { "lat": 8.5581, "lng": 76.8816 },
      "defaultZoom": 14
    },
    "serviceArea": {
      "sellAllowedDistricts": ["Thiruvananthapuram"],
      "browseRestricted": false
    },
    "features": {
      "aiListingDraft": false,
      "fairPriceBands": false,
      "structuredOffers": false,
      "maskedCalls": false,
      "visits": false,
      "boosts": false,
      "mcpWrites": false,
      "videoUploads": false
    },
    "limits": {
      "maxPhotosPerListing": 15,
      "maxImageBytes": 15728640,
      "maxVideoBytes": 104857600,
      "maxActiveListingsFree": 20,
      "maxActiveListingsPro": 200
    }
  }
}
```
- **Business Rules:** `Cache-Control: public, max-age=60`. Evaluates `forceUpdate` when `appVersion < minSupportedVersion[platform]`.

---

### 2.2 Auth, Sessions & Profile (`/v1/auth/*`, `/v1/me/*`)

#### `POST /v1/auth/otp/request`
- **Phase:** `P0` · **Auth:** Public · **Rate Limit:** `RATE_AUTH_OTP` (`3 / 15 min` per phone, `10 / 15 min` per IP) · **Idempotency:** No
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    phone: z.string().regex(/^\+[1-9]\d{7,14}$/), // E.164 e.g. "+919876543210"
    purpose: z.enum(['LOGIN', 'PHONE_CHANGE']).default('LOGIN'),
  })
  ```
- **Response (`200 OK`):**
```json
{
  "data": {
    "challengeId": "5d8d09f4-9b7d-4e92-9234-1b2c3d4e5f60",
    "expiresAt": "2026-12-13T12:42:37.000Z",
    "resendAfterSec": 60,
    "maskedPhone": "+91******3210"
  }
}
```
- **Error Codes:** `400 VALIDATION_ERROR`, `429 OTP_TOO_MANY_ATTEMPTS`, `503 UPSTREAM_UNAVAILABLE`.
- **Business Rules & Side Effects:** Generates cryptographically random 6-digit OTP (`crypto.randomInt(100000, 1000000)`), stores `SHA-256(otp + challengeId + PEPPER)` in `otp_challenges` with 5-minute TTL (`00 §14`), invalidates prior active challenges for the same phone, dispatches SMS via `OTP_PROVIDER` (`console` logs OTP to stdout only in `NODE_ENV=development`).

#### `POST /v1/auth/otp/verify`
- **Phase:** `P0` · **Auth:** Public · **Rate Limit:** `RATE_AUTH_VERIFY` (`5` attempts per challenge) · **Idempotency:** No
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    challengeId: z.string().uuid(),
    otp: z.string().regex(/^\d{6}$/),
    deviceName: z.string().max(80).optional(),
  })
  ```
- **Response (`200 OK`):**
```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "sx_rt_9f8e7d6c5b4a3210...",
    "expiresInSec": 900,
    "isNewUser": true,
    "user": {
      "id": "a1b2c3d4-0000-4000-8000-000000000001",
      "displayName": "Sell-Ox User",
      "phoneMasked": "+91******3210",
      "language": "en",
      "role": "USER",
      "status": "ACTIVE",
      "verifications": ["PHONE"]
    }
  }
}
```
- **Error Codes:** `400 VALIDATION_ERROR`, `400 OTP_INVALID`, `400 OTP_EXPIRED`, `403 FORBIDDEN` (suspended user), `429 OTP_TOO_MANY_ATTEMPTS`.
- **Business Rules & Side Effects:** Increments `attempts` atomically before comparison; locks challenge at `attempts >= 5`. On first sign-in for that phone, creates `User`, `AuthIdentity(PHONE)`, and `Verification(PHONE, VERIFIED)` in one Prisma transaction. Signs 15-min HS256/RS256 access JWT (`sub`, `role`, `ver`, `jti`) and inserts 30-day opaque refresh token (`SHA-256(token + JWT_REFRESH_PEPPER)`, new `familyId`) in `refresh_tokens`.

#### `POST /v1/auth/google`
- **Phase:** `P0` · **Auth:** Public · **Rate Limit:** `RATE_AUTH_VERIFY` · **Idempotency:** No
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    idToken: z.string().min(20),
    deviceName: z.string().max(80).optional(),
  })
  ```
- **Response (`200 OK`):** Same auth payload as `POST /v1/auth/otp/verify`.
- **Error Codes:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED` (invalid/aud mismatch), `403 FORBIDDEN` (suspended user), `503 UPSTREAM_UNAVAILABLE`.
- **Business Rules & Side Effects:** Verifies Google ID token signature, expiry, and `aud` against `GOOGLE_OAUTH_CLIENT_IDS` (`00 §13`). Matches existing `AuthIdentity(GOOGLE, sub)` or verified matching email (or creates a new user with `Email` verification if `email_verified=true`). Phone verification remains optional until selling/chatting if policy requires (configurable; MVP allows Google login and prompts phone OTP before first listing publish if phone unverified).

#### `POST /v1/auth/refresh`
- **Phase:** `P0` · **Auth:** Public (refresh token in body) · **Rate Limit:** `RATE_AUTH_VERIFY` · **Idempotency:** No
- **Request Body (`Zod`):** `z.object({ refreshToken: z.string().min(20) })`
- **Response (`200 OK`):**
```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "sx_rt_newrotatedtoken...",
    "expiresInSec": 900
  }
}
```
- **Error Codes:** `401 TOKEN_EXPIRED`, `401 UNAUTHORIZED` (invalid or reused token), `403 FORBIDDEN` (user suspended/deleted).
- **Business Rules & Side Effects (`00 D-20`):** Looks up `SHA-256(refreshToken + JWT_REFRESH_PEPPER)`. **Reuse Detection:** If token exists with `revokedAt !== null` (already rotated), immediately revokes **every** row sharing `familyId`, emits a security audit log, and returns `401 UNAUTHORIZED`. Otherwise atomically revokes current token (`replacedById`) and creates a fresh 30-day token in the same `familyId`.

#### `POST /v1/auth/logout`
- **Phase:** `P0` · **Auth:** Authenticated (`USER|MODERATOR|ADMIN`) · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Yes (inherent)
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    refreshToken: z.string().optional(),
    allDevices: z.boolean().default(false),
    deviceId: z.string().optional(),
  })
  ```
- **Response (`200 OK`):** `{ "data": { "loggedOut": true } }`
- **Error Codes:** `401 UNAUTHORIZED`, `401 TOKEN_EXPIRED`.
- **Business Rules:** Revokes refresh token family (or all user `refresh_tokens` when `allDevices: true`) and clears matching push `Device` token if `deviceId` provided.

#### `GET /v1/me`
- **Phase:** `P0` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Response (`200 OK`):**
```json
{
  "data": {
    "id": "a1b2c3d4-0000-4000-8000-000000000001",
    "displayName": "Anjali Nair",
    "avatarUrl": "https://cdn.sellox.app/uploads/.../thumb_320.webp",
    "phoneMasked": "+91******3210",
    "email": "anjali@example.com",
    "language": "en",
    "role": "USER",
    "status": "ACTIVE",
    "isProSeller": false,
    "verifications": [
      { "type": "PHONE", "status": "VERIFIED", "verifiedAt": "2026-12-01T10:00:00.000Z" },
      { "type": "EMAIL", "status": "PENDING", "verifiedAt": null }
    ],
    "preferences": {
      "defaultLocationPrecision": "APPROXIMATE",
      "preferredMode": "all",
      "defaultRadiusKm": 5,
      "showPhoneOnApproved": false,
      "lowDataMode": false,
      "quietHours": { "enabled": true, "startIst": "22:00", "endIst": "07:00" },
      "notifications": {
        "newMatch": true,
        "priceDrop": true,
        "messages": true,
        "offers": true,
        "marketing": false
      }
    },
    "quotas": {
      "activeListingsUsed": 3,
      "activeListingsLimit": 20,
      "savedSearchesUsed": 2,
      "savedSearchesLimit": 25
    },
    "createdAt": "2026-12-01T10:00:00.000Z"
  }
}
```
- **Error Codes:** `401 UNAUTHORIZED`, `401 TOKEN_EXPIRED`, `403 FORBIDDEN`.

#### `PATCH /v1/me`
- **Phase:** `P0` · **Auth:** Authenticated · **Rate Limit:** `RATE_WRITE` · **Idempotency:** No
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    displayName: z.string().trim().min(2).max(60).optional(),
    avatarMediaId: z.string().uuid().nullable().optional(),
    language: LanguageSchema.optional(),
    preferences: z.object({
      defaultLocationPrecision: LocationPrecisionSchema.optional(),
      preferredMode: z.string().optional(),
      defaultRadiusKm: z.number().int().min(1).max(50).optional(),
      showPhoneOnApproved: z.boolean().optional(),
      lowDataMode: z.boolean().optional(),
      quietHours: z.object({
        enabled: z.boolean(),
        startIst: z.string().regex(/^\d{2}:\d{2}$/),
        endIst: z.string().regex(/^\d{2}:\d{2}$/),
      }).optional(),
      notifications: z.record(z.boolean()).optional(),
    }).optional(),
  })
  ```
- **Response (`200 OK`):** Updated `GET /v1/me` payload.
- **Error Codes:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `404 NOT_FOUND` (bad `avatarMediaId`).

#### `POST /v1/me/devices`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes (upsert by `(userId, deviceId)`)
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    deviceId: z.string().min(4).max(128),
    pushToken: z.string().min(20).max(512),
    platform: z.enum(['android', 'ios', 'web']),
    appVersion: z.string().max(32),
    locale: LanguageSchema.default('en'),
  })
  ```
- **Response (`200 OK`):** `{ "data": { "id": "uuid", "deviceId": "...", "platform": "android", "registeredAt": "..." } }`
- **Error Codes:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`.
- **Business Rules:** Upserts `Device` row; detaches the same `pushToken` from any previous user account on the same physical device to prevent cross-account push leaks.

#### `DELETE /v1/me/devices/:id`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Response (`200 OK`):** `{ "data": { "deleted": true } }`
- **Error Codes:** `401 UNAUTHORIZED`, `404 NOT_FOUND`.

#### `DELETE /v1/me`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):** `z.object({ reason: z.string().max(200).optional(), confirmText: z.literal('DELETE') })`
- **Response (`200 OK`):** `{ "data": { "status": "DELETED", "scheduledPurgeAt": "2027-01-12T12:37:37.000Z" } }`
- **Error Codes:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `409 CONFLICT` (active `RESERVED` deal or unresolved safety hold).
- **Business Rules:** Soft-deletes user (`UserStatus.DELETED`), transitions `ACTIVE` listings to `REMOVED`, revokes all `refresh_tokens`, `api_tokens`, and `devices`, anonymizes PII (`displayName = "Deleted User"`) while retaining immutable moderation/audit references per DPDP compliance.

#### `GET /v1/me/listings`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?status=ACTIVE|DRAFT|RESERVED|SOLD|EXPIRED|PENDING_REVIEW|REJECTED`, `?mode=`, `?limit=20`, `?cursor=`
- **Response (`200 OK`):** Paginated `ListingCardDto[]` extended with seller telemetry:
  ```json
  {
    "data": [
      {
        "id": "...",
        "publicCode": "SX-7K3P9Q",
        "title": "2021 Honda Activa 6G",
        "status": "ACTIVE",
        "price": { "amountInr": 54000, "formatted": "₹54,000", "shortFormatted": "₹54k", "negotiable": true, "listingType": "SALE" },
        "sellerStats": {
          "views": 184,
          "saves": 14,
          "chats": 6,
          "pendingOffers": 1,
          "priceHint": "Similar items sell 10% lower"
        },
        "expiresAt": "2027-01-12T00:00:00.000Z"
      }
    ],
    "meta": { "cursor": null, "nextCursor": null, "hasMore": false, "totalApprox": 1 }
  }
  ```
- **Error Codes:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`.

#### `GET /v1/me/stats`
- **Phase:** `P1` (basic) / `P3` (full series) · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?mode=`, `?windowDays=30`
- **Response (`200 OK`):**
```json
{
  "data": {
    "activeCount": 3,
    "draftCount": 1,
    "soldCount": 5,
    "quotaLimit": 20,
    "windowDays": 30,
    "totalViews": 1240,
    "totalSaves": 88,
    "totalChats": 29,
    "avgResponseTimeMinutes": 18,
    "ratingAvg": 4.8,
    "ratingCount": 4
  }
}
```
- **Error Codes:** `401 UNAUTHORIZED`.

---

### 2.3 Modes, Categories & Localities

#### `GET /v1/modes`
- **Phase:** `P0` · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?includeDisabled=false`
- **Response (`200 OK`):** `{ "data": ModeSummaryDto[] }` (see §1.7). Returns the 6 MVP modes (`all`, `real_estate`, `motors`, `gadgets`, `appliances`, `furniture`) with `enabled: true`, and Phase 3 modes (`fashion`, `hobbies`, `pets`, `commercial`, `free`) when `includeDisabled=true`.
- **Business Rules:** `Cache-Control: public, max-age=300`.

#### `GET /v1/categories`
- **Phase:** `P0` · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?mode=motors` (optional; `all` returns all enabled categories across modes)
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "key": "motors.bike",
      "parentKey": "motors",
      "modeKey": "motors",
      "name": "Motorcycles & Bikes",
      "names": { "en": "Motorcycles & Bikes", "ml": "ബൈക്കുകൾ" },
      "iconKey": "two_wheeler",
      "schemaVersion": 1,
      "enabled": true,
      "activeCountApprox": 312
    }
  ]
}
```
- **Error Codes:** `400 VALIDATION_ERROR` (unknown mode key).

#### `GET /v1/categories/:key/schema`
- **Phase:** `P0` · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Path Params:** `key` = canonical category key (e.g. `motors.bike`, `real_estate.land`).
- **Category Schema Dialect (v1):**
  1. `fields[]`: Authoritative attribute dictionary (`00 §4.3`). Validated server-side via dynamic Zod builder on `POST /v1/listings/:id/publish` and `PATCH /v1/listings/:id`. Enum `options` supply localized `en` and `ml` labels; numeric fields specify `unit` and `validation.min`/`max`. `applicableListingTypes` conditionally activates fields (e.g. `deposit_inr`, `available_from`, `tenant_preference` only when `listingType = RENT` in `real_estate`).
  2. `facets[]`: Drives Browse filter sheet & quick chips. Sorted by `priority`; `quickChip: true` renders directly under the top mode bar.
  3. `cardSlots[]` (max 4): Template strings rendered onto `ListingCardDto.cardSpecs` and Flutter cards without category-specific Flutter code.
  4. `detailSections[]` & `sellSteps[]`: Organizes Listing Detail spec table and Sell Wizard multi-step forms dynamically.
  5. `mapPinTemplate`: Controls Explore pin badge & polygon rendering (`showBoundary`).
- **Response (`200 OK`, example for `motors.bike`):**
```json
{
  "data": {
    "categoryKey": "motors.bike",
    "modeKey": "motors",
    "schemaVersion": 1,
    "name": { "en": "Motorcycles & Bikes", "ml": "ബൈക്കുകൾ" },
    "allowedListingTypes": ["SALE", "GIVEAWAY"],
    "requiresCondition": true,
    "supportsBoundary": false,
    "fairPriceModelKey": "motors.two_wheeler.v1",
    "fields": [
      {
        "key": "brand",
        "type": "string",
        "label": { "en": "Brand", "ml": "ബ്രാൻഡ്" },
        "unit": null,
        "requiredForPublish": true,
        "validation": { "minLength": 2, "maxLength": 40 },
        "uiHint": { "widget": "text", "placeholder": { "en": "e.g. Honda, Royal Enfield", "ml": "ഉദാ. ഹോണ്ട, റോയൽ എൻഫീൽഡ്" }, "group": "identity" }
      },
      {
        "key": "year",
        "type": "integer",
        "label": { "en": "Manufacture Year", "ml": "നിർമ്മാണ വർഷം" },
        "unit": null,
        "requiredForPublish": true,
        "validation": { "min": 1970, "max": 2027 },
        "uiHint": { "widget": "number", "group": "identity" }
      },
      {
        "key": "km_driven",
        "type": "integer",
        "label": { "en": "KM Driven", "ml": "ഓടിയ ദൂരം" },
        "unit": { "key": "km", "en": "km", "ml": "കി.മീ" },
        "requiredForPublish": true,
        "validation": { "min": 0, "max": 500000 },
        "uiHint": { "widget": "number", "group": "usage" }
      },
      {
        "key": "fuel",
        "type": "enum",
        "label": { "en": "Fuel", "ml": "ഇന്ധനം" },
        "requiredForPublish": true,
        "options": [
          { "value": "petrol", "label": { "en": "Petrol", "ml": "പെട്രോൾ" } },
          { "value": "electric", "label": { "en": "Electric", "ml": "ഇലക്ട്രിക്" } }
        ],
        "uiHint": { "widget": "chips", "group": "specs" }
      },
      {
        "key": "engine_cc",
        "type": "integer",
        "label": { "en": "Engine CC", "ml": "എഞ്ചിൻ സിസി" },
        "unit": { "key": "cc", "en": "cc", "ml": "സിസി" },
        "requiredForPublish": false,
        "validation": { "min": 50, "max": 2500 },
        "uiHint": { "widget": "number", "group": "specs" }
      }
    ],
    "facets": [
      { "fieldKey": "year", "filterType": "range", "priority": 1, "quickChip": true, "presets": [{ "label": { "en": "2020+", "ml": "2020+" }, "min": 2020 }] },
      { "fieldKey": "fuel", "filterType": "multi_enum", "priority": 2, "quickChip": true },
      { "fieldKey": "km_driven", "filterType": "range", "priority": 3, "quickChip": false }
    ],
    "cardSlots": [
      { "fieldKey": "year", "formatTemplate": { "en": "{{year}}", "ml": "{{year}}" }, "iconKey": "calendar" },
      { "fieldKey": "km_driven", "formatTemplate": { "en": "{{km_driven}} km", "ml": "{{km_driven}} കി.മീ" }, "iconKey": "speed" },
      { "fieldKey": "fuel", "formatTemplate": { "en": "{{fuel}}", "ml": "{{fuel}}" }, "iconKey": "fuel" }
    ],
    "detailSections": [
      { "id": "identity", "title": { "en": "Vehicle Info", "ml": "വാഹന വിവരങ്ങൾ" }, "fieldKeys": ["brand", "model", "variant", "year", "color"] },
      { "id": "usage", "title": { "en": "Usage & Ownership", "ml": "ഉപയോഗവും ഉടമസ്ഥതയും" }, "fieldKeys": ["km_driven", "owners", "registration_state", "insurance_valid_till"] },
      { "id": "specs", "title": { "en": "Specifications", "ml": "സവിശേഷതകൾ" }, "fieldKeys": ["fuel", "transmission", "engine_cc"] }
    ],
    "sellSteps": [
      { "stepKey": "vehicle", "title": { "en": "Bike Details", "ml": "ബൈക്ക് വിവരങ്ങൾ" }, "fieldKeys": ["brand", "model", "variant", "year", "fuel", "transmission"] },
      { "stepKey": "history", "title": { "en": "Usage & Paperwork", "ml": "ഉപയോഗവും രേഖകളും" }, "fieldKeys": ["km_driven", "owners", "registration_state", "insurance_valid_till", "engine_cc", "color"] }
    ],
    "mapPinTemplate": { "iconKey": "two_wheeler", "badgeFieldKey": "year", "showBoundary": false }
  }
}
```
- **Error Codes:** `404 NOT_FOUND` (unknown category key).

#### `GET /v1/localities/search`
- **Phase:** `P1` · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?q=` (optional if `lat`+`lng` provided), `?lat=`, `?lng=`, `?district=`, `?limit=10` (max 25).
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "name": "Kazhakkoottam",
      "names": { "en": "Kazhakkoottam", "ml": "കഴക്കൂട്ടം" },
      "district": "Thiruvananthapuram",
      "state": "Kerala",
      "center": { "lat": 8.5667, "lng": 76.8731 },
      "defaultRadiusKm": 5,
      "activeListingsCount": 248
    }
  ]
}
```
- **Business Rules:** Combines `unaccent(name) ILIKE`, `pg_trgm` similarity (`> 0.25`), and `aliases` array (`"kazhakootam"`, `"technopark"`, Malayalam script) for Manglish/typo resilience.

---

### 2.4 Explore Map, Feed, Search & Intelligence

#### `GET /v1/map/listings`
- **Phase:** `P1` · **Auth:** Optional (personalized `isWatched` / excludes blocked sellers if authenticated) · **Rate Limit:** `RATE_SEARCH` · **Idempotency:** Safe
- **Canonical Note:** Canonical route for Explore map pins (`00 §7`; alias `/v1/explore/pins`).
- **Query Params (`Zod`):**
  ```typescript
  z.object({
    bbox: z.string().regex(/^-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?,-?\d+(\.\d+)?$/), // minLng,minLat,maxLng,maxLat
    zoom: z.coerce.number().int().min(1).max(20),
    mode: z.string().default('all'),
    category: z.string().optional(),
    listingType: ListingTypeSchema.optional(),
    priceMin: z.coerce.number().int().min(0).optional(),
    priceMax: z.coerce.number().int().min(0).optional(),
    condition: z.union([ItemConditionSchema, z.array(ItemConditionSchema)]).optional(),
    polygon: z.string().optional(),      // Encoded polyline or base64 GeoPolygon
    since: z.string().datetime().optional(), // Sets isNewSince=true for publishedAt > since
    // Plus dynamic attr.<key> & attr.<key>.min/max parsed from query
  })
  ```
- **Clustering, Pin Budget & Shape Differentiation Rules:**
  1. **Hard Budget (`<= 200`):** Total returned items (`clusters.length + pins.length`) MUST NEVER exceed **200** per viewport fetch.
  2. **Zoom-Based Clustering (`ST_SnapToGrid` / Supercluster):**
     - When `zoom < 14`, OR when total matching `ACTIVE` listings inside `bbox` exceed `120`, server groups points into spatial grid cells sized inversely with `2^zoom`. Cells with `count >= 2` return as `MapClusterDto`; singleton cells return as `MapPinDto`.
     - When `zoom >= 14` and count `<= 120`, server returns individual `MapPinDto` items (always using `public_location`, never private `location`).
  3. **Promoted Pin Priority:** Active boosted listings (`TOP_7D` then `BOOST_7D`/`BOOST_3D`) inside `bbox` are reserved priority slots up to **15%** of the pin budget (max 30 promoted pins per viewport), marked `isPromoted: true`.
  4. **Real Estate Shape Differentiation:** Listings with `boundary IS NOT NULL` (`real_estate.*`) always carry `hasBoundary: true` so the client renders a distinct polygon/plot marker shape vs circular item pins. At `zoom >= 15`, `pins[].boundary` includes a simplified GeoJSON polygon (`ST_SimplifyPreserveTopology(boundary, 0.00003)`).
- **Response (`200 OK`):**
```json
{
  "data": {
    "mode": "real_estate",
    "zoom": 15,
    "totalInViewport": 47,
    "clusters": [
      {
        "clusterId": "c_15_11420_2341",
        "point": { "lat": 8.5612, "lng": 76.8790 },
        "count": 12,
        "minPriceInr": 450000,
        "medianPriceInr": 6200000,
        "bounds": { "minLat": 8.555, "minLng": 76.872, "maxLat": 8.568, "maxLng": 76.885 },
        "expandZoom": 17
      }
    ],
    "pins": [
      {
        "listingId": "b1c2d3e4-f5a6-47b8-9c0d-1e2f3a4b5c6d",
        "publicCode": "SX-7K3P9Q",
        "point": { "lat": 8.5589, "lng": 76.8812 },
        "priceInr": 4200000,
        "shortPrice": "₹42 L",
        "modeKey": "real_estate",
        "categoryKey": "real_estate.land",
        "listingType": "SALE",
        "priceVerdict": "GOOD",
        "isPromoted": false,
        "isNewSince": true,
        "hasBoundary": true,
        "boundary": {
          "type": "Polygon",
          "coordinates": [[[76.8810, 8.5587], [76.8814, 8.5587], [76.8814, 8.5591], [76.8810, 8.5591], [76.8810, 8.5587]]]
        }
      }
    ]
  }
}
```
- **Error Codes:** `400 VALIDATION_ERROR` (malformed bbox/polygon or span > 5°), `429 RATE_LIMITED`.

#### `GET /v1/map/heatmap`
- **Phase:** `P2` · **Auth:** Public · **Rate Limit:** `RATE_SEARCH` · **Idempotency:** Safe
- **Query Params:** `bbox` (required), `mode` (`real_estate` default), `category` (optional), `metric=price_per_cent|price_per_sqft|median_price|density`.
- **Response (`200 OK`):**
```json
{
  "data": {
    "metric": "price_per_cent",
    "unit": "INR/cent",
    "generatedAt": "2026-12-13T02:00:00.000Z",
    "cells": [
      {
        "cellId": "h3_8961...",
        "center": { "lat": 8.5667, "lng": 76.8731 },
        "bounds": { "minLat": 8.562, "minLng": 76.868, "maxLat": 8.571, "maxLng": 76.878 },
        "value": 850000,
        "formatted": "₹8.5 L/cent",
        "sampleCount": 19,
        "intensity": 0.78
      }
    ]
  }
}
```
- **Business Rules:** Serves precomputed cells from `intel.aggregate` Redis/table cache; suppresses cells with `sampleCount < 3` to avoid outlier leaks.

#### `GET /v1/search`
- **Phase:** `P1` · **Auth:** Optional · **Rate Limit:** `RATE_SEARCH` · **Idempotency:** Safe
- **Query Params (`00 §8` canonical filter grammar):**
  - `mode`, `category`, `listingType`, `priceMin`, `priceMax`, `condition[]` (multi-value)
  - Spatial (pick one): `lat` + `lng` + `radiusKm` (default from mode), OR `bbox=minLng,minLat,maxLng,maxLat`, OR `polygon` (encoded polyline / GeoJSON)
  - `q` (keyword + Manglish/synonym expansion)
  - `attr.<key>=val1,val2` (exact/multi-enum), `attr.<key>.min=`, `attr.<key>.max=` (range)
  - `sort`: `relevance` (default when `q`), `nearest` (default when `lat/lng` without `q`), `newest`, `price_asc`, `price_desc`, `best_value` (P2), `most_saved`
  - `travelMode`: `walk` | `two_wheeler` | `car` (optional; computes batch OSRM ETA for top page items when `lat/lng` provided)
  - `limit` (1–50, default 20), `cursor`
- **Response (`200 OK`):** Paginated `{ "data": ListingCardDto[], "meta": { "cursor": ..., "nextCursor": ..., "hasMore": true, "totalApprox": 84 } }`
- **Error Codes:** `400 VALIDATION_ERROR` (invalid attribute filter type for category, invalid cursor), `429 RATE_LIMITED`.
- **Business Rules:** Excludes listings from users blocked by caller. Caps promoted items (`isPromoted: true`) at max 2 per 20-item page (first page only) and marks them clearly (`01 §2.3`).

#### `GET /v1/feed` **[Proposed — §8]**
- **Phase:** `P1` (nearby rail) / `P2` (personalized rails) · **Auth:** Optional · **Rate Limit:** `RATE_SEARCH` · **Idempotency:** Safe
- **Query Params:** `?lat=&lng=&mode=all&limit=10`
- **Response (`200 OK`):**
```json
{
  "data": {
    "rails": [
      {
        "key": "new_near_you",
        "title": "New near you",
        "items": [ /* ListingCardDto[] */ ]
      },
      {
        "key": "price_drops",
        "title": "Recent price drops",
        "items": [ /* ListingCardDto[] */ ]
      },
      {
        "key": "recently_viewed",
        "title": "Recently viewed",
        "items": [ /* ListingCardDto[] */ ]
      }
    ]
  }
}
```

#### `POST /v1/search/parse`
- **Phase:** `P1` (deterministic rules + gazetteer) / `P2` (Gemini LLM fallback) · **Auth:** Optional · **Rate Limit:** `RATE_AI` · **Idempotency:** Safe
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    query: z.string().trim().min(2).max(200),
    modeHint: z.string().optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
  })
  ```
- **Response (`200 OK`):**
```json
{
  "data": {
    "parsed": {
      "mode": "motors",
      "category": "motors.car",
      "listingType": "SALE",
      "priceMin": null,
      "priceMax": 500000,
      "attributes": {
        "brand": "Maruti Suzuki",
        "model": "Swift",
        "fuel": "diesel",
        "year": { "min": 2019 }
      },
      "location": {
        "localityId": "f47ac10b-...",
        "name": "Kazhakkoottam",
        "lat": 8.5667,
        "lng": 76.8731,
        "radiusKm": 10
      },
      "remainingTextQuery": ""
    },
    "confidence": 0.91,
    "parserSource": "rules_and_llm",
    "explanations": ["Matched '5L' → max ₹5,00,000", "Matched '2019+' → year >= 2019"]
  }
}
```
- **Error Codes:** `400 VALIDATION_ERROR`, `429 RATE_LIMITED`, `503 UPSTREAM_UNAVAILABLE` (gracefully falls back to deterministic parser + raw `remainingTextQuery` before failing).

#### `POST /v1/search/image`
- **Phase:** `P2` · **Auth:** Optional · **Rate Limit:** `RATE_AI` · **Idempotency:** No
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    mediaId: z.string().uuid().optional(),        // Uploaded with purpose='SEARCH'
    imageBase64: z.string().max(2_800_000).optional(), // <= ~2 MB binary
    mode: z.string().optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
    radiusKm: z.number().min(1).max(100).default(25),
    limit: z.number().int().min(1).max(30).default(15),
  }).refine((d) => Boolean(d.mediaId) !== Boolean(d.imageBase64), {
    message: 'Provide exactly one of mediaId or imageBase64',
  })
  ```
- **Response (`200 OK`):** `{ "data": { "detectedCategory": "furniture.sofa", "items": ListingCardDto[] } }`
- **Error Codes:** `400 VALIDATION_ERROR`, `413 PAYLOAD_TOO_LARGE`, `429 RATE_LIMITED`, `503 UPSTREAM_UNAVAILABLE`.

#### `POST /v1/intel/price-estimate`
- **Phase:** `P2` · **Auth:** Authenticated (or MCP `market:read`) · **Rate Limit:** `RATE_AI` · **Idempotency:** Safe
- **Canonical Note:** Canonical route for fair-price check (`00 §7`; alias `/v1/ai/price-check`).
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    categoryKey: z.string(),
    listingType: ListingTypeSchema.default('SALE'),
    condition: ItemConditionSchema.nullable().optional(),
    attributes: z.record(z.unknown()),
    lat: z.number(),
    lng: z.number(),
    askingPriceInr: z.number().int().min(0).optional(),
  })
  ```
- **Response (`200 OK`):**
```json
{
  "data": {
    "fairPriceBand": {
      "verdict": "GOOD",
      "bandMinInr": 50000,
      "bandMaxInr": 62000,
      "medianInr": 56000,
      "deltaPct": -7.1,
      "comparableCount": 23,
      "radiusKm": 20,
      "windowDays": 90,
      "explanation": "Based on 23 similar bikes within 20 km over 90 days"
    },
    "guidance": {
      "sellFasterInr": 51000,
      "balancedInr": 56000,
      "maximizeInr": 61000
    }
  }
}
```
- **Error Codes:** `400 VALIDATION_ERROR`, `404 NOT_FOUND` (unknown category), `429 RATE_LIMITED`.

#### `GET /v1/intel/market-stats`
- **Phase:** `P1` (basic counts/median) / `P2` (full IQR & DoM) · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `category` (required), `listingType=SALE`, `lat` + `lng` + `radiusKm` OR `localityId`, `windowDays=30|90|180`.
- **Response (`200 OK`):**
```json
{
  "data": {
    "categoryKey": "real_estate.land",
    "localityName": "Kazhakkoottam",
    "windowDays": 90,
    "activeCount": 42,
    "soldCount": 18,
    "medianPriceInr": 4800000,
    "p25PriceInr": 3600000,
    "p75PriceInr": 6400000,
    "avgDaysOnMarket": 24,
    "pricePerUnit": { "unit": "cent", "median": 850000, "p25": 700000, "p75": 1020000 }
  }
}
```

#### `GET /v1/intel/price-trend`
- **Phase:** `P2` · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `category` (required), `localityId` or `lat/lng/radiusKm`, `interval=week|month`, `periods=12`.
- **Response (`200 OK`):**
```json
{
  "data": {
    "categoryKey": "motors.scooter",
    "interval": "month",
    "series": [
      { "periodStart": "2026-10-01", "medianPriceInr": 52000, "sampleCount": 31 },
      { "periodStart": "2026-11-01", "medianPriceInr": 53500, "sampleCount": 29 },
      { "periodStart": "2026-12-01", "medianPriceInr": 53000, "sampleCount": 24 }
    ]
  }
}
```

---

### 2.5 Listings & Q&A

> [!NOTE]
> **Fastify Route Registration Order:** Register static path `GET /v1/listings/compare` **before** parameterized `GET /v1/listings/:id` so `"compare"` is never routed as `:id`.

#### `POST /v1/listings`
- **Phase:** `P1` · **Auth:** Authenticated (`USER|MODERATOR|ADMIN`) · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes (`Idempotency-Key`)
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    categoryKey: z.string(),
    listingType: ListingTypeSchema.default('SALE'),
    title: z.string().trim().min(5).max(120).optional(),
    description: z.string().trim().max(4000).optional(),
    priceInr: z.number().int().min(0).max(2_147_483_647).optional(),
    negotiable: z.boolean().default(true),
    condition: ItemConditionSchema.nullable().optional(),
    openToExchange: z.boolean().default(false),
    attributes: z.record(z.unknown()).default({}),
    location: GeoPointSchema,
    locationPrecision: LocationPrecisionSchema.default('APPROXIMATE'),
    boundary: GeoPolygonSchema.nullable().optional(),
    localityId: z.string().uuid().optional(),
  })
  ```
- **Response (`201 Created`):** `{ "data": ListingDetailDto }` (with `status: "DRAFT"`).
- **Error Codes:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND` (category), `409 CONFLICT`, `429 QUOTA_EXCEEDED` (new account `> 3` drafts/publishes in 24h enforced on publish; hard cap `100` drafts per user).
- **Business Rules & Side Effects:**
  - Always creates in `DRAFT` status; `publicCode` generated (`SX-` + 6 Crockford base32 chars, unique).
  - Computes deterministic fuzzed `publicLocation` (`250–600 m` bearing/offset derived from `HMAC-SHA256(listingId, serverSalt)`) when `locationPrecision === 'APPROXIMATE'`; copies exact `location` when `EXACT` (`00 D-26`).
  - If `real_estate.*` and `attributes.area_value` + `area_unit` present, auto-computes `attributes.area_sqft_normalized` (`1 cent = 435.6 sqft`, `1 acre = 43560 sqft`, `1 sqm = 10.7639 sqft`).
  - Enforces `condition === null` for `real_estate.*` (`00 §5`).
  - Forces `priceInr = 0` when `listingType === 'GIVEAWAY'`.

#### `GET /v1/listings/:id`
- **Phase:** `P1` · **Auth:** Optional · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Path Params:** `:id` = UUID OR `publicCode` (`SX-7K3P9Q`).
- **Response (`200 OK`):** `{ "data": ListingDetailDto }`
- **Error Codes:** `404 NOT_FOUND` (missing, or `DRAFT`/`PENDING_REVIEW`/`REJECTED`/`REMOVED` viewed by non-owner/non-moderator), `403 FORBIDDEN` (blocked relationship).
- **Business Rules:** Never leaks private `location` coordinates to non-owners when `locationPrecision === 'APPROXIMATE'`. Never includes seller phone/email.

#### `PATCH /v1/listings/:id`
- **Phase:** `P1` · **Auth:** Owner (`USER`) · **Rate Limit:** `RATE_WRITE` · **Idempotency:** No
- **Request Body (`Zod`):** Partial of `POST /v1/listings` create schema (excluding `categoryKey` once published unless moving back to `DRAFT`).
- **Response (`200 OK`):** `{ "data": ListingDetailDto }`
- **Error Codes:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 LISTING_NOT_EDITABLE` (`SOLD` or `REMOVED` listings cannot be edited).
- **Business Rules & Side Effects:**
  - If `priceInr` changed: inserts row into `listing_price_history`, increments `priceChangeCount`, and if `ACTIVE` + price dropped `>= 5%`, enqueues `alerts.match` (for `PRICE_DROP` notifications to watchers).
  - If listing is `ACTIVE` and text/attributes/location changed: re-validates against category schema and enqueues `listing.embed`, `listing.risk_scan`, `listing.price_eval`.
  - If listing was `REJECTED`, editing moves status back to `DRAFT`.

#### `POST /v1/listings/:id/publish`
- **Phase:** `P1` · **Auth:** Owner · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes (`Idempotency-Key`)
- **Request Body:** `{}` (optional `{ acceptWarnings: boolean }` for non-blocking photo quality tips).
- **Response (`200 OK`):** `{ "data": ListingDetailDto }` (`status: "ACTIVE"` or `"PENDING_REVIEW"`).
- **Error Codes:** `400 VALIDATION_ERROR` (missing required category schema fields or missing title/price), `403 FORBIDDEN` (outside Phase 1 Thiruvananthapuram service boundary → message `"Sell-Ox is not yet available in this area"`), `409 INVALID_STATE_TRANSITION` (already `SOLD`/`REMOVED` or `< 1` `READY` photo), `429 QUOTA_EXCEEDED` (active listings `>= 20` free / `200` pro, OR account `< 24h` old with `>= 3` listings published in last 24h).
- **Business Rules & Side Effects:**
  - Sets `publishedAt = now()`, `expiresAt = now() + (mode === 'real_estate' ? 60 days : 30 days)` (`00 §14`).
  - Sets `status = ACTIVE` (or `PENDING_REVIEW` if pre-publish risk rules flag high-risk prohibited terms or `NEW_ACCOUNT` + price anomaly).
  - Enqueues `listing.embed`, `listing.risk_scan`, `listing.price_eval`, and (when `ACTIVE`) `alerts.match`.

#### `POST /v1/listings/:id/pause` **[Proposed — §8]**
- **Phase:** `P1` / `P2` · **Auth:** Owner · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Response (`200 OK`):** `{ "data": { "id": "...", "status": "DRAFT" } }` (or `"PAUSED"` if `ListingStatus` enum is amended per §8).
- **Error Codes:** `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE_TRANSITION` (only `ACTIVE` listings can be paused).

#### `POST /v1/listings/:id/mark-sold`
- **Phase:** `P1` · **Auth:** Owner · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Canonical Note:** Canonical for `/v1/listings/:id/sold` (`00 §7`).
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    soldPriceInr: z.number().int().min(0).optional(),
    buyerConversationId: z.string().uuid().optional(),
    channel: z.enum(['SELLOX_CHAT', 'EXTERNAL']).default('SELLOX_CHAT'),
  }).optional()
  ```
- **Response (`200 OK`):** `{ "data": ListingDetailDto }` (`status: "SOLD"`).
- **Error Codes:** `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE_TRANSITION` (requires `ACTIVE` or `RESERVED`).
- **Business Rules & Side Effects:** Updates listing `status = SOLD`, `soldAt = now()`. If `buyerConversationId` provided, advances `conversation.dealStage = COMPLETED` (enabling Phase 3 reviews). Declines open `PENDING` offers (`OFFER_UPDATED`), notifies watchers (`LISTING_SOLD_WATCHED`), emits Socket.IO `listing:status_changed` to active chat rooms.

#### `POST /v1/listings/:id/reserve`
- **Phase:** `P2` / `P3` · **Auth:** Owner · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):** `z.object({ conversationId: z.string().uuid().optional(), hours: z.number().int().min(1).max(72).default(24) })`
- **Response (`200 OK`):** `{ "data": ListingDetailDto }` (`status: "RESERVED"`).
- **Error Codes:** `409 INVALID_STATE_TRANSITION`.

#### `POST /v1/listings/:id/renew`
- **Phase:** `P1` · **Auth:** Owner · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Response (`200 OK`):** `{ "data": ListingDetailDto }` (`status: "ACTIVE"`, new `expiresAt`).
- **Error Codes:** `409 INVALID_STATE_TRANSITION` (only allowed when `EXPIRED` or within 7 days of `expiresAt`), `429 QUOTA_EXCEEDED` (if `EXPIRED -> ACTIVE` exceeds active listing cap).

#### `DELETE /v1/listings/:id`
- **Phase:** `P1` · **Auth:** Owner (or `MODERATOR`/`ADMIN`) · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Response (`200 OK`):** `{ "data": { "id": "...", "status": "REMOVED" } }`
- **Business Rules:** Soft-deletes listing (`status = REMOVED`, `deletedAt = now()`), removes from active search/map indices, emits `listing:status_changed`.

#### `POST /v1/listings/:id/view`
- **Phase:** `P1` · **Auth:** Optional · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Deduplicated (1h Redis key per `(listingId, userId || ipHash)`)
- **Response (`200 OK`):** `{ "data": { "counted": true } }`

#### `GET /v1/listings/:id/similar`
- **Phase:** `P1` (geo + category) / `P2` (pgvector cosine) · **Auth:** Optional · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?limit=10` (max 20).
- **Response (`200 OK`):** `{ "data": { "similar": ListingCardDto[], "cheaperNearby": ListingCardDto[] } }`

#### `GET /v1/listings/:id/price-history`
- **Phase:** `P2` · **Auth:** Optional · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Response (`200 OK`):**
```json
{
  "data": {
    "listingId": "...",
    "relistCount": 1,
    "relistNotice": "Item was previously listed once in the last 60 days",
    "history": [
      { "oldPriceInr": 60000, "newPriceInr": 54000, "deltaPct": -10.0, "changedAt": "2026-12-10T09:15:00.000Z" }
    ]
  }
}
```

#### `GET /v1/listings/:id/price-insight`
- **Phase:** `P2` · **Auth:** Optional · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Response (`200 OK`):** `{ "data": { "fairPriceBand": FairPriceBandDto, "comparables": ListingCardDto[] } }`

#### `GET /v1/listings/compare` **[Proposed — §8]**
- **Phase:** `P1` · **Auth:** Optional · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?ids=uuid1,uuid2[,uuid3..uuid6]` (2 to 6 listing IDs or `publicCode`s).
- **Response (`200 OK`):**
```json
{
  "data": {
    "listings": [ /* ListingDetailDto summary fields */ ],
    "attributeRows": [
      {
        "key": "km_driven",
        "label": "KM Driven",
        "unit": "km",
        "bestListingId": "uuid1",
        "values": { "uuid1": 14500, "uuid2": 32000 }
      }
    ],
    "priceComparison": {
      "lowestPriceId": "uuid2",
      "bestValueId": "uuid1"
    }
  }
}
```
- **Error Codes:** `400 VALIDATION_ERROR` (`< 2` or `> 6` IDs), `404 NOT_FOUND`.

#### `GET /v1/listings/:id/analytics` **[Proposed — §8]**
- **Phase:** `P2` / `P3` · **Auth:** Owner only · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?days=30` (7–90).
- **Response (`200 OK`):** `{ "data": { "totals": { "views": 412, "saves": 28, "chats": 9, "offers": 3 }, "daily": [{ "date": "2026-12-12", "views": 22, "saves": 2, "chats": 1 }], "priceAdvice": "Pricing 8% lower matches top-quartile quick sales" } }`
- **Error Codes:** `403 FORBIDDEN` (non-owner).

#### `GET /v1/listings/:id/questions`, `POST /v1/listings/:id/questions`, `POST /v1/questions/:id/answer`
- **Phase:** `P2` · **Auth:** `GET` Optional; `POST questions` Authenticated; `POST answer` Listing Owner only · **Rate Limit:** `RATE_WRITE` · **Idempotency:** No
- **Request (`POST questions`):** `z.object({ question: z.string().trim().min(5).max(400) })`
- **Request (`POST answer`):** `z.object({ answer: z.string().trim().min(1).max(800) })`
- **Response (`200/201`):**
```json
{
  "data": {
    "id": "uuid",
    "listingId": "uuid",
    "question": "Is the original charger and bill available?",
    "answer": "Yes, Apple box, bill and 20W charger included.",
    "askerDisplayName": "Rahul M.",
    "answeredAt": "2026-12-13T11:20:00.000Z",
    "createdAt": "2026-12-13T11:05:00.000Z"
  }
}
```
- **Business Rules:** Owner cannot ask a question on their own listing; blocked users get `403 FORBIDDEN`; answering notifies asker via `notifications.push`.

---

### 2.6 Media

#### `POST /v1/media/upload-url`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes (`Idempotency-Key`)
- **Canonical Note:** Canonical for `/v1/media/presign` (`00 §7`).
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    purpose: z.enum(['LISTING', 'AVATAR', 'CHAT', 'SEARCH']),
    listingId: z.string().uuid().optional(), // Required when purpose === 'LISTING'
    type: MediaTypeSchema.default('IMAGE'),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'video/mp4']),
    sizeBytes: z.number().int().positive(),
    takenInApp: z.boolean().default(false),
    clientExifCapturedAt: z.string().datetime().optional(),
  })
  ```
- **Response (`201 Created`):**
```json
{
  "data": {
    "mediaId": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "uploadUrl": "https://r2.sellox.app/sellox-media/listings/.../orig?X-Amz-Algorithm=...",
    "method": "PUT",
    "requiredHeaders": {
      "Content-Type": "image/jpeg",
      "Content-Length": "2485120"
    },
    "objectKey": "listings/b1c2d3e4-.../7c9e6679-.../orig",
    "expiresAt": "2026-12-13T12:42:37.000Z"
  }
}
```
- **Error Codes:** `400 VALIDATION_ERROR`, `403 FORBIDDEN` (non-owner of `listingId`), `409 CONFLICT` (`>= 15` photos or `>= 1` video on listing), `413 PAYLOAD_TOO_LARGE` (`> 15 MB` image, `> 100 MB` video), `415 UNSUPPORTED_MEDIA_TYPE` (video rejected in P1 while feature flag disabled).

#### `POST /v1/media/:id/complete`
- **Phase:** `P1` · **Auth:** Owner · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Canonical Note:** Canonical for `/v1/media/:id/confirm` (`00 §7`).
- **Request Body (`Zod`):** `z.object({ etag: z.string().optional() }).optional()`
- **Response (`202 Accepted`):**
```json
{
  "data": {
    "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "status": "PROCESSING"
  }
}
```
- **Error Codes:** `400 VALIDATION_ERROR` (object missing from R2 or byte size mismatch), `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE_TRANSITION`.
- **Business Rules:** Performs S3 `HeadObject` verification, transitions `UPLOADING -> PROCESSING`, enqueues `media.process` BullMQ job.

#### `DELETE /v1/media/:id`
- **Phase:** `P1` · **Auth:** Owner · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Response (`200 OK`):** `{ "data": { "deleted": true } }`
- **Error Codes:** `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE_TRANSITION` (cannot delete the last remaining `READY` photo of an `ACTIVE` listing).

#### `PATCH /v1/listings/:id/media/order`
- **Phase:** `P1` · **Auth:** Owner · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Canonical Note:** Canonical for `/v1/listings/:id/media/reorder` (`00 §7`).
- **Request Body (`Zod`):** `z.object({ mediaIds: z.array(z.string().uuid()).min(1).max(16) })`
- **Response (`200 OK`):** `{ "data": ListingMediaDto[] }`
- **Error Codes:** `400 VALIDATION_ERROR` (`mediaIds` must match the exact set of listing media IDs), `403 FORBIDDEN`, `404 NOT_FOUND`.

---

### 2.7 Conversations, Offers & Visits

#### `GET /v1/conversations`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Canonical Note:** Canonical for `/v1/chats` (`00 §7`).
- **Query Params:** `?role=buyer|seller|all` (default `all`), `?mode=`, `?status=OPEN|ARCHIVED` (default `OPEN`), `?listingId=`, `?limit=20`, `?cursor=`.
- **Response (`200 OK`):** Paginated `{ "data": ConversationDto[], "meta": PaginationMeta }` ordered by `(lastMessageAt DESC NULLS LAST, id ASC)`.
- **Error Codes:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`.

#### `POST /v1/conversations`
- **Phase:** `P1` · **Auth:** Authenticated (`USER`) · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes (unique `(listingId, buyerId)` upsert)
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    listingId: z.string().uuid(),
    initialMessage: z.string().trim().min(1).max(2000).optional(),
  })
  ```
- **Response (`200 OK` if existing / `201 Created` if new):** `{ "data": ConversationDto }`
- **Error Codes:** `403 FORBIDDEN` (blocked user or suspended), `404 NOT_FOUND` (listing), `409 CONFLICT` (messaging own listing, or listing not `ACTIVE`/`RESERVED`), `429 QUOTA_EXCEEDED` (account `< 7 days` old creating `> 20` new conversations/day, `00 §14`).
- **Business Rules & Side Effects:** Checks `Block` in both directions. If `initialMessage` provided and new/open, atomically creates `Message(TEXT)`, emits `message:new` & `conversation:updated`, enqueues `chat.risk_scan` & `notifications.push`.

#### `GET /v1/conversations/:id`
- **Phase:** `P1` · **Auth:** Participant (`buyerId` or `sellerId`) · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Response (`200 OK`):** `{ "data": ConversationDto }`
- **Error Codes:** `403 FORBIDDEN`, `404 NOT_FOUND`.

#### `GET /v1/conversations/:id/messages`
- **Phase:** `P1` · **Auth:** Participant · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?limit=30` (max 50), `?cursor=` (older messages), `?after=` (optional message ID for Socket.IO reconnect catch-up).
- **Response (`200 OK`):** Paginated `{ "data": MessageDto[], "meta": PaginationMeta }` ordered newest-first (when `cursor`) or oldest-first (when `after`).
- **Error Codes:** `403 FORBIDDEN`, `404 NOT_FOUND`.

#### `POST /v1/conversations/:id/messages`
- **Phase:** `P1` · **Auth:** Participant · **Rate Limit:** `RATE_CHAT_MSG` (`60 msg / min` per user, `00 §14`) · **Idempotency:** Yes (`Idempotency-Key`)
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    type: z.enum(['TEXT', 'IMAGE']).default('TEXT'),
    body: z.string().trim().min(1).max(2000).optional(),
    mediaId: z.string().uuid().optional(),
    clientTempId: z.string().max(64).optional(),
  }).refine((m) => (m.type === 'TEXT' ? Boolean(m.body) : Boolean(m.mediaId)), {
    message: 'TEXT requires body; IMAGE requires mediaId',
  })
  ```
- **Response (`201 Created`):** `{ "data": MessageDto }`
- **Error Codes:** `400 VALIDATION_ERROR`, `403 FORBIDDEN` (blocked or non-participant), `404 NOT_FOUND`, `409 INVALID_STATE_TRANSITION` (`conversation.status === 'BLOCKED'`), `429 RATE_LIMITED`.
- **Business Rules & Side Effects:** Persists `Message`, updates `conversation.lastMessageAt` & recipient unread counter, emits Socket.IO `message:new` (`conversation:{id}` & `user:{recipientId}`), emits `message:ack` (`clientTempId`), enqueues `chat.risk_scan` (P2) and `notifications.push` (`NEW_MESSAGE`).

#### `POST /v1/conversations/:id/read`
- **Phase:** `P1` · **Auth:** Participant · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Yes
- **Request Body (`Zod`):** `z.object({ lastReadMessageId: z.string().uuid() })`
- **Response (`200 OK`):** `{ "data": { "conversationId": "...", "unreadCount": 0, "lastReadMessageId": "..." } }`
- **Side Effects:** Resets caller's unread counter and emits Socket.IO `message:read` to `conversation:{id}`.

#### `POST /v1/conversations/:id/archive`
- **Phase:** `P1` · **Auth:** Participant · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):** `z.object({ archived: z.boolean().default(true) })`
- **Response (`200 OK`):** `{ "data": { "id": "...", "archived": true } }`

#### `POST /v1/conversations/:id/call`
- **Phase:** `P2` · **Auth:** Participant · **Rate Limit:** `RATE_WRITE` (`5 / hour` per conversation) · **Idempotency:** No
- **Canonical Note:** Canonical for `/v1/conversations/:id/mask-call` (`00 §7`).
- **Response (`200 OK`):**
```json
{
  "data": {
    "sessionId": "call_01J...",
    "virtualNumber": "+918047001234",
    "expiresAt": "2026-12-13T13:07:37.000Z",
    "provider": "exotel"
  }
}
```
- **Error Codes:** `403 FORBIDDEN` (blocked, or caller/callee has no verified phone), `409 INVALID_STATE_TRANSITION` (listing `SOLD`/`REMOVED`), `503 UPSTREAM_UNAVAILABLE`.
- **Business Rules:** Allocates a short-lived (30 min) bridge number via `MASKED_CALL_PROVIDER`; **never** returns the counterparty's real phone number.

#### `POST /v1/conversations/:id/offers`
- **Phase:** `P2` · **Auth:** Participant (typically buyer; seller uses counter) · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes (`Idempotency-Key`)
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    amountInr: z.number().int().positive().max(2_147_483_647),
    note: z.string().trim().max(500).optional(),
  })
  ```
- **Response (`201 Created`):** `{ "data": OfferDto }`
- **Error Codes:** `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `409 OFFER_NOT_ALLOWED` (listing is `GIVEAWAY`, not `ACTIVE`, `negotiable === false` when strict seller rule enabled, or another `PENDING` offer already exists in this conversation).
- **Business Rules & Side Effects:** Sets `expiresAt = now() + 48 hours` (`00 §14`). Inserts `Offer(PENDING)` + `Message(type='OFFER')`, sets `dealStage = NEGOTIATING`, emits `offer:updated` & `message:new`, schedules delayed `offer.expire` job, enqueues `notifications.push` (`OFFER_RECEIVED`).

#### `POST /v1/offers/:id/accept`
- **Phase:** `P2` · **Auth:** Offer recipient only (never the offer sender) · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Response (`200 OK`):** `{ "data": OfferDto }` (`status: "ACCEPTED"`).
- **Error Codes:** `403 FORBIDDEN` (sender trying to self-accept), `404 NOT_FOUND`, `409 INVALID_STATE_TRANSITION` (not `PENDING` or past `expiresAt`).
- **Side Effects:** Updates `Offer.status = ACCEPTED`, `Conversation.dealStage = AGREED`, appends `Message(SYSTEM)`, emits `offer:updated` & `conversation:updated`, enqueues `notifications.push` (`OFFER_UPDATED`).

#### `POST /v1/offers/:id/decline`
- **Phase:** `P2` · **Auth:** Offer recipient only · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Canonical Note:** Canonical for `/v1/offers/:id/reject` (`00 §7`).
- **Request Body (`Zod`):** `z.object({ reason: z.string().max(240).optional() }).optional()`
- **Response (`200 OK`):** `{ "data": OfferDto }` (`status: "DECLINED"`).

#### `POST /v1/offers/:id/counter`
- **Phase:** `P2` · **Auth:** Offer recipient only · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):** `z.object({ amountInr: z.number().int().positive(), note: z.string().max(500).optional() })`
- **Response (`201 Created`):** `{ "data": OfferDto }` (new `PENDING` offer with `counterOfId` pointing to prior offer, `+48h` expiry; prior offer marked `COUNTERED`).

#### `POST /v1/offers/:id/withdraw`
- **Phase:** `P2` · **Auth:** Offer creator only · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Response (`200 OK`):** `{ "data": OfferDto }` (`status: "WITHDRAWN"`).

#### `POST /v1/conversations/:id/visits`
- **Phase:** `P3` · **Auth:** Participant · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes (`Idempotency-Key`)
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    scheduledAt: z.string().datetime(),
    safeMeetSpotId: z.string().uuid().optional(),
    customLocation: z.object({ label: z.string().min(3).max(120), point: GeoPointSchema }).optional(),
    notes: z.string().max(500).optional(),
  }).refine((v) => Boolean(v.safeMeetSpotId) || Boolean(v.customLocation), {
    message: 'Select a safeMeetSpotId or customLocation',
  })
  ```
- **Response (`201 Created`):** `{ "data": VisitDto }` (`status: "PROPOSED"`).
- **Side Effects:** Validates `scheduledAt > now() + 15 min`, creates `Visit` + `Message(VISIT)`, emits `visit:updated`, enqueues `VISIT_REQUESTED` push.

#### `POST /v1/visits/:id/confirm`
- **Phase:** `P3` · **Auth:** Counterparty (not `proposedById`) · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Response (`200 OK`):** `{ "data": VisitDto }` (`status: "CONFIRMED"`, `dealStage = VISIT_SCHEDULED`). Schedules delayed `VISIT_REMINDER` push 2 hours before `scheduledAt`.

#### `POST /v1/visits/:id/reschedule`
- **Phase:** `P3` · **Auth:** Participant · **Rate Limit:** `RATE_WRITE` · **Idempotency:** No
- **Request Body (`Zod`):** `z.object({ scheduledAt: z.string().datetime(), notes: z.string().max(500).optional() })`
- **Response (`200 OK`):** `{ "data": VisitDto }` (`status: "RESCHEDULED"`, updates `proposedById` to requester so counterparty re-confirms).

#### `POST /v1/visits/:id/cancel`
- **Phase:** `P3` · **Auth:** Participant · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):** `z.object({ reason: z.string().max(240).optional() }).optional()`
- **Response (`200 OK`):** `{ "data": VisitDto }` (`status: "CANCELLED"`).

#### `POST /v1/visits/:id/complete`
- **Phase:** `P3` · **Auth:** Participant · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):** `z.object({ outcome: z.enum(['COMPLETED', 'NO_SHOW']).default('COMPLETED') })`
- **Response (`200 OK`):** `{ "data": VisitDto }`. When `COMPLETED`, advances `dealStage = COMPLETED` (unlocking post-deal review).

#### `GET /v1/safe-meet-spots`
- **Phase:** `P3` · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?lat=&lng=&radiusKm=10` (both `lat` & `lng` required).
- **Response (`200 OK`):** `{ "data": SafeMeetSpotDto[] }` sorted by PostGIS `ST_Distance` ascending (max 20).

---

### 2.8 Watchlist, Saved Searches, Notifications, Sellers & Reviews

#### `GET /v1/watchlist`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?limit=20`, `?cursor=`
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "listingId": "...",
      "priceAtWatchInr": 60000,
      "currentPriceInr": 54000,
      "priceDropInr": 6000,
      "priceDropPct": 10.0,
      "watchedAt": "2026-12-08T09:00:00.000Z",
      "listing": { /* ListingCardDto */ }
    }
  ],
  "meta": { "cursor": null, "nextCursor": null, "hasMore": false }
}
```

#### `PUT /v1/watchlist/:listingId`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes (inherent)
- **Canonical Note:** Canonical `PUT` (`00 §7`; replaces `POST /v1/watchlist/:listingId`).
- **Response (`200 OK`):** `{ "data": { "listingId": "...", "priceAtWatchInr": 54000, "watchedAt": "..." } }`
- **Error Codes:** `404 NOT_FOUND`, `409 INVALID_STATE_TRANSITION` (cannot watch `DRAFT`/`REMOVED`).
- **Side Effects:** Upserts `Watch` row capturing `priceAtWatchInr` on insert, increments `listing_stats_daily.saves` on new insert.

#### `DELETE /v1/watchlist/:listingId`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Response (`200 OK`):** `{ "data": { "removed": true } }`

#### `GET /v1/saved-searches`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Response (`200 OK`):** `{ "data": SavedSearchDto[] }`

#### `POST /v1/saved-searches`
- **Phase:** `P1` (center + radius) / `P2` (polygon) · **Auth:** Authenticated · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    name: z.string().trim().min(1).max(80),
    modeKey: z.string(),
    categoryKey: z.string().nullable().optional(),
    filtersJson: z.record(z.unknown()).default({}),
    center: GeoPointSchema.nullable().optional(),
    radiusKm: z.number().min(1).max(100).nullable().optional(),
    polygon: GeoPolygonSchema.nullable().optional(),
    alertFrequency: AlertFrequencySchema.default('INSTANT'),
  }).refine((s) => Boolean(s.polygon) || (Boolean(s.center) && Boolean(s.radiusKm)), {
    message: 'Provide either polygon or center + radiusKm',
  })
  ```
- **Response (`201 Created`):** `{ "data": SavedSearchDto }`
- **Error Codes:** `400 VALIDATION_ERROR`, `429 QUOTA_EXCEEDED` (max `25` saved searches free / `100` Pro).

#### `PATCH /v1/saved-searches/:id` & `DELETE /v1/saved-searches/:id`
- **Phase:** `P1` · **Auth:** Owner · **Rate Limit:** `RATE_WRITE`
- **`PATCH` Body:** Partial of `POST /v1/saved-searches`. Returns `{ "data": SavedSearchDto }`.
- **`DELETE` Response (`200 OK`):** `{ "data": { "deleted": true } }`.

#### `GET /v1/notifications`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?unreadOnly=false`, `?type=`, `?limit=20`, `?cursor=`
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": "uuid",
      "type": "NEW_MATCH",
      "title": "New match: Kazhakkoottam Plots",
      "body": "5 cents residential plot at ₹42 L matches your saved search",
      "deepLink": "sellox://listing/b1c2d3e4-...",
      "entityType": "LISTING",
      "entityId": "b1c2d3e4-...",
      "isRead": false,
      "createdAt": "2026-12-13T12:00:00.000Z"
    }
  ],
  "meta": { "cursor": null, "nextCursor": null, "hasMore": false }
}
```

#### `POST /v1/notifications/read`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Canonical Note:** Canonical for `/v1/notifications/read-all` (`00 §7`).
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    all: z.boolean().optional(),
    notificationIds: z.array(z.string().uuid()).max(100).optional(),
  }).refine((b) => b.all === true || (b.notificationIds?.length ?? 0) > 0)
  ```
- **Response (`200 OK`):** `{ "data": { "markedCount": 12, "unreadCount": 0 } }`

#### `GET /v1/notifications/unread-count`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Response (`200 OK`):** `{ "data": { "unreadNotifications": 4, "pendingAgentActions": 1, "unreadMessages": 2 } }`

#### `GET /v1/users/:id`
- **Phase:** `P1` · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Canonical Note:** Canonical for `/v1/sellers/:id` (`00 §7`).
- **Response (`200 OK`):** `{ "data": SellerPublicDto }` (**never** exposes phone, email, or home coordinates).

#### `GET /v1/users/:id/listings`
- **Phase:** `P1` · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?status=ACTIVE|SOLD` (default `ACTIVE`), `?mode=`, `?limit=20`, `?cursor=`.
- **Response (`200 OK`):** Paginated `ListingCardDto[]`.

#### `GET /v1/users/:id/reviews`
- **Phase:** `P3` · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Canonical Note:** Canonical for `/v1/sellers/:id/reviews` (`00 §7`).
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": "uuid",
      "rating": 5,
      "tags": ["PUNCTUAL", "ITEM_AS_DESCRIBED"],
      "comment": "Smooth handover near Technopark gate.",
      "reviewer": { "id": "uuid", "displayName": "Anjali N.", "avatarUrl": null },
      "listingTitle": "IFB 6kg Washing Machine",
      "createdAt": "2026-12-10T17:00:00.000Z"
    }
  ],
  "meta": { "cursor": null, "nextCursor": null, "hasMore": false }
}
```

#### `POST /v1/conversations/:id/review`
- **Phase:** `P3` · **Auth:** Participant in conversation · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Canonical Note:** Canonical for `/v1/listings/:id/review` (`00 §7`; ties rating strictly to verified participants of a completed deal).
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    rating: z.number().int().min(1).max(5),
    tags: z.array(z.enum(['PUNCTUAL', 'FAIR_PRICE', 'ITEM_AS_DESCRIBED', 'RESPONSIVE', 'POLITE'])).max(5).default([]),
    comment: z.string().trim().max(600).optional(),
  })
  ```
- **Response (`201 Created`):** `{ "data": ReviewDto }`
- **Error Codes:** `403 FORBIDDEN`, `409 CONFLICT` (already reviewed by this user), `409 INVALID_STATE_TRANSITION` (requires `dealStage === 'COMPLETED'` or `listing.status === 'SOLD'` with verified conversation activity).
- **Side Effects:** Recalculates reviewee's `ratingAvg` and `ratingCount`, enqueues `REVIEW_RECEIVED` push.

---

### 2.9 Verification

> [!NOTE]
> All verification routes below are **[Proposed — §8]** additions to `00 §7`.

#### `POST /v1/verification/email/request` **[Proposed — §8]**
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_AUTH_OTP` (`3 / 15 min`) · **Idempotency:** No
- **Request Body (`Zod`):** `z.object({ email: z.string().email().max(120) })`
- **Response (`200 OK`):** `{ "data": { "challengeId": "uuid", "expiresAt": "2026-12-13T12:52:37.000Z", "maskedEmail": "a***@example.com" } }`

#### `POST /v1/verification/email/verify` **[Proposed — §8]**
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_AUTH_VERIFY` · **Idempotency:** No
- **Request Body (`Zod`):** `z.object({ challengeId: z.string().uuid(), code: z.string().regex(/^\d{6}$/) })`
- **Response (`200 OK`):** `{ "data": { "type": "EMAIL", "status": "VERIFIED", "verifiedAt": "..." } }`
- **Error Codes:** `400 OTP_INVALID`, `400 OTP_EXPIRED`, `429 OTP_TOO_MANY_ATTEMPTS`.

#### `POST /v1/verification/govt-id` **[Proposed — §8]**
- **Phase:** `P3` · **Auth:** Authenticated · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):** `z.object({ documentType: z.enum(['DIGILOCKER', 'DRIVING_LICENSE', 'PASSPORT']), redirectReturnUrl: z.string().url() })`
- **Response (`201 Created`):** `{ "data": { "verificationId": "uuid", "providerSessionUrl": "https://kyc.provider.in/session/...", "status": "PENDING" } }`
- **Business Rules:** Uses compliant third-party KYC/DigiLocker provider. Sell-Ox **never** persists raw Aadhaar/PAN images or full ID numbers — only provider reference token, verified name match score, and `VerificationStatus`.

---

### 2.10 AI & In-App Assistant

#### `POST /v1/ai/listing-draft`
- **Phase:** `P2` · **Auth:** Authenticated · **Rate Limit:** `RATE_AI` · **Idempotency:** Yes (`Idempotency-Key`)
- **Canonical Note:** Canonical for `/v1/ai/draft-from-photos` (`00 §7`).
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    mediaIds: z.array(z.string().uuid()).min(1).max(15),
    modeHint: z.string().optional(),
    voiceTranscript: z.string().max(1500).optional(),
    language: LanguageSchema.default('en'),
  })
  ```
- **Response (`202 Accepted`):** `{ "data": { "jobId": "uuid", "type": "LISTING_DRAFT", "status": "QUEUED" } }`
- **Error Codes:** `400 VALIDATION_ERROR`, `403 FORBIDDEN` (media not owned by caller), `429 RATE_LIMITED` / `QUOTA_EXCEEDED`.
- **Side Effects:** Creates `AiJob(LISTING_DRAFT, QUEUED)` and enqueues `ai.listing_draft`.

#### `GET /v1/ai/jobs/:id`
- **Phase:** `P2` · **Auth:** Owner of `AiJob` · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Response (`200 OK`):**
```json
{
  "data": {
    "id": "uuid",
    "type": "LISTING_DRAFT",
    "status": "SUCCEEDED",
    "result": {
      "suggestedCategoryKey": "gadgets.laptop",
      "confidence": 0.94,
      "title": { "en": "Apple MacBook Air M2 16GB / 512GB Space Grey", "ml": "ആപ്പിൾ മാക്ബുക്ക് എയർ M2 16GB / 512GB" },
      "description": "Clean Space Grey MacBook Air M2 in original box...",
      "condition": "LIKE_NEW",
      "attributes": { "brand": "Apple", "model": "MacBook Air M2", "ram_gb": 16, "storage_gb": 512, "color": "Space Grey", "box_available": true },
      "suggestedPriceBand": { "verdict": "FAIR", "bandMinInr": 72000, "bandMaxInr": 84000, "medianInr": 78000 },
      "qualityWarnings": [],
      "prohibitedFlag": false
    },
    "errorMessage": null,
    "completedAt": "2026-12-13T12:38:04.000Z"
  }
}
```

#### `POST /v1/ai/chat` **[Proposed — §8]**
- **Phase:** `P2` · **Auth:** Authenticated (or restricted read-only anonymous mode) · **Rate Limit:** `RATE_AI` · **Idempotency:** No
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    sessionId: z.string().uuid().optional(),
    message: z.string().trim().min(1).max(1000),
    context: z.object({
      modeKey: z.string().optional(),
      listingId: z.string().uuid().optional(),
      location: GeoPointSchema.optional(),
      bbox: z.string().optional(),
    }).optional(),
    stream: z.boolean().default(false),
  })
  ```
- **Response (`200 OK`, `stream: false`):**
```json
{
  "data": {
    "sessionId": "uuid",
    "reply": "I found 3 well-priced 2021+ Activa scooters within 8 km of Technopark:",
    "toolCallsUsed": ["search_listings", "rank_best_value"],
    "listings": [ /* ListingCardDto[] */ ],
    "agentAction": null
  }
}
```
- **Streaming Mode (`stream: true`):** Responds with `Content-Type: text/event-stream`, emitting `event: delta` (`{ text }`), `event: listings` (`{ items }`), `event: agent_action` (`{ agentAction }`), and `event: done`.
- **Business Rules (`01 §5.8`, `00 D-14`):** Invokes the internal MCP tool service (`@sellox/domain`) under caller permissions. Any write tool (`send_offer`, `publish_listing`, `ask_seller_question`) creates a `PENDING` `AgentAction` and never executes directly without explicit user approval!

---

### 2.11 Trust, Reports & Blocks

#### `POST /v1/reports`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_REPORT` (`10 / hour`) · **Idempotency:** Yes (`Idempotency-Key`)
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    targetType: ReportTargetTypeSchema,
    targetId: z.string().uuid(),
    reason: ReportReasonSchema,
    details: z.string().trim().max(1000).optional(),
  })
  ```
- **Response (`201 Created`):** `{ "data": { "reportId": "uuid", "status": "OPEN" } }`
- **Error Codes:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `409 CONFLICT` (duplicate report by same user on same target within 24h).
- **Side Effects:** Auto-creates a `RiskSignal` if `reason` is `SCAM` or `PROHIBITED_ITEM`. If `>= 3` unique verified users report the same listing as `SCAM`/`PROHIBITED_ITEM` within 24h, automatically transitions listing to `PENDING_REVIEW` and notifies moderation queue.

#### `POST /v1/users/:id/block` & `DELETE /v1/users/:id/block`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_REPORT` · **Idempotency:** Yes
- **Response (`200 OK`):** `{ "data": { "blockedUserId": "uuid", "blocked": true } }` (or `false` on `DELETE`).
- **Error Codes:** `400 VALIDATION_ERROR` (cannot block self), `404 NOT_FOUND`.
- **Side Effects:** On `POST`, sets any shared `Conversation.status = BLOCKED` and emits `conversation:updated`; excludes blocked user's listings from caller's search/map responses. On `DELETE`, restores `BLOCKED -> ARCHIVED`.

#### `GET /v1/me/blocks` **[Proposed — §8]**
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Response (`200 OK`):** Paginated `{ "data": [{ "userId": "uuid", "displayName": "...", "avatarUrl": null, "blockedAt": "..." }], "meta": ... }`

---

### 2.12 MCP Platform & Agent Action Inbox

#### `GET /v1/agent-actions` & `GET /v1/agent-actions/:id`
- **Phase:** `P2` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params (`GET /v1/agent-actions`):** `?status=PENDING|APPROVED|REJECTED|EXECUTED|FAILED|EXPIRED`, `?limit=20`, `?cursor=`.
- **Response (`200 OK`):** `{ "data": AgentActionDto[], "meta": ... }` (or single `AgentActionDto` for `:id`).

#### `POST /v1/agent-actions/:id/approve`
- **Phase:** `P2` · **Auth:** Owner of `AgentAction` · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):** `z.object({ editedPayload: z.record(z.unknown()).optional() }).optional()`
- **Response (`200 OK`):** `{ "data": AgentActionDto }` (`status: "EXECUTED"`, `resultEntityId: "uuid"`).
- **Error Codes:** `400 VALIDATION_ERROR` (invalid `editedPayload`), `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE_TRANSITION` (not `PENDING`, or past 24h expiry `expiresAt`).
- **Business Rules & Side Effects:** Acquires row lock (`PENDING -> APPROVED -> EXECUTING`), executes domain write action (`publishListing`, `updateListing`, `markSold`, `renewListing`, `createOffer`, `postQuestion`, `sendMessage`), marks `EXECUTED` (or `FAILED` with `failureReason`), emits Socket.IO `agent_action:updated` to `user:{userId}`, writes `McpAuditLog`.

#### `POST /v1/agent-actions/:id/reject`
- **Phase:** `P2` · **Auth:** Owner of `AgentAction` · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):** `z.object({ reason: z.string().max(240).optional() }).optional()`
- **Response (`200 OK`):** `{ "data": AgentActionDto }` (`status: "REJECTED"`).

#### `GET /v1/me/api-tokens`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Canonical Note:** Canonical for `/v1/mcp/tokens` (`00 §7`).
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Claude Desktop",
      "tokenPrefix": "sx_pat_9f4a...",
      "kind": "PAT",
      "scopes": ["listings:read", "market:read"],
      "quotaTier": "FREE",
      "lastUsedAt": "2026-12-13T11:55:00.000Z",
      "expiresAt": "2027-03-13T12:00:00.000Z",
      "createdAt": "2026-12-13T12:00:00.000Z"
    }
  ]
}
```

#### `POST /v1/me/api-tokens`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_WRITE` · **Idempotency:** No
- **Canonical Note:** Canonical for `/v1/mcp/tokens` (`00 §7`).
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    name: z.string().trim().min(2).max(60),
    scopes: z.array(McpScopeSchema).min(1),
    expiresInDays: z.number().int().min(7).max(365).default(90),
  })
  ```
- **Response (`201 Created`):** Returns metadata PLUS `"rawToken": "sx_pat_..."` **one time only** (stored solely as `SHA-256` hash in `api_tokens`).
- **Error Codes:** `400 VALIDATION_ERROR`, `403 FORBIDDEN` (in Phase 1, write scopes `listings:write`, `offers:write`, `chats:write` are rejected unless feature flag `mcpWrites` is active), `429 QUOTA_EXCEEDED` (max 10 active PATs per user).

#### `DELETE /v1/me/api-tokens/:id`
- **Phase:** `P1` · **Auth:** Owner · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Response (`200 OK`):** `{ "data": { "revoked": true } }`

#### `GET /v1/me/mcp-activity`
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Canonical Note:** Canonical for `/v1/mcp/audit` (`00 §7`).
- **Query Params:** `?tool=`, `?limit=20`, `?cursor=`
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": "uuid",
      "tool": "search_listings",
      "clientName": "Claude Desktop",
      "tokenKind": "PAT",
      "scopesUsed": ["listings:read"],
      "durationMs": 42,
      "resultCount": 14,
      "status": "OK",
      "createdAt": "2026-12-13T12:30:00.000Z"
    }
  ],
  "meta": { "cursor": null, "nextCursor": null, "hasMore": false }
}
```

#### `GET /v1/me/mcp-clients` & `DELETE /v1/me/mcp-clients/:id`
- **Phase:** `P2` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` / `RATE_WRITE`
- **Response (`GET`):** Connected OAuth 2.1 clients (`clientId`, `clientName`, `scopes`, `lastUsedAt`, `grantedAt`).
- **Response (`DELETE`):** `{ "data": { "revoked": true } }` — immediately revokes OAuth refresh/access tokens issued to that client.

#### `GET /v1/me/mcp-status` **[Proposed — §8]**
- **Phase:** `P1` · **Auth:** Authenticated · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Note:** Alias `GET /v1/mcp/status` may point here (`MCP_PUBLIC_BASE_URL` status + caller quota summary).
- **Response (`200 OK`):**
```json
{
  "data": {
    "mcpEndpointUrl": "https://mcp.sellox.app/mcp",
    "serverStatus": "ONLINE",
    "oauthEnabled": false,
    "writesEnabled": false,
    "activePatCount": 2,
    "connectedOauthClientsCount": 0,
    "quota": { "tier": "FREE", "dailyUsed": 48, "dailyLimit": 600, "exportsUsedRows": 0, "exportsDailyLimitRows": 2000, "resetAt": "2026-12-14T00:00:00.000Z" }
  }
}
```

---

### 2.13 Monetisation & Boosts (Phase 2)

#### `GET /v1/boost-plans`
- **Phase:** `P2` · **Auth:** Public · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Canonical Note:** Canonical for `/v1/boosts/plans` (`00 §7`).
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "plan": "BOOST_3D",
      "name": { "en": "3-Day Spotlight", "ml": "3 ദിവസത്തെ സ്പോട്ട്‌ലൈറ്റ്" },
      "durationHours": 72,
      "priceInr": 99,
      "perks": ["Priority map pin", "Promoted badge in local feed"]
    },
    {
      "plan": "BOOST_7D",
      "name": { "en": "7-Day Spotlight", "ml": "7 ദിവസത്തെ സ്പോട്ട്‌ലൈറ്റ്" },
      "durationHours": 168,
      "priceInr": 199,
      "perks": ["Priority map pin", "Promoted badge in local feed"]
    },
    {
      "plan": "TOP_7D",
      "name": { "en": "7-Day Top Placement", "ml": "7 ദിവസത്തെ ടോപ്പ് പ്ലേസ്‌മെന്റ്" },
      "durationHours": 168,
      "priceInr": 399,
      "perks": ["Top viewport pin priority", "Featured top slot in Browse"]
    }
  ]
}
```

#### `POST /v1/listings/:id/boost`
- **Phase:** `P2` · **Auth:** Listing Owner · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes (`Idempotency-Key`)
- **Request Body (`Zod`):** `z.object({ plan: BoostPlanSchema })`
- **Response (`201 Created`):**
```json
{
  "data": {
    "boostId": "uuid",
    "listingId": "uuid",
    "plan": "BOOST_7D",
    "amountInr": 199,
    "paymentProvider": "razorpay",
    "gatewayOrderId": "order_P01...",
    "checkoutUrl": "https://checkout.razorpay.com/..."
  }
}
```
- **Error Codes:** `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATE_TRANSITION` (listing must be `ACTIVE`, no overlapping active boost of equal/higher tier), `503 UPSTREAM_UNAVAILABLE`.

#### `POST /v1/payments/webhook`
- **Phase:** `P2` · **Auth:** Payment Gateway HMAC Signature (no JWT) · **Rate Limit:** Exempt (trusted IP + HMAC) · **Idempotency:** Yes (by gateway `eventId`)
- **Canonical Note:** Canonical for `/v1/webhooks/payment` (`00 §7`).
- **Signature Verification Rules (Mandatory):**
  1. Read raw UTF-8 request body **before** JSON parsing.
  2. Require signature header (`X-Razorpay-Signature` or provider-configured `X-Payment-Signature`).
  3. Compute `expected = crypto.createHmac('sha256', env.PAYMENT_WEBHOOK_SECRET).update(rawBody).digest('hex')`.
  4. Compare with `crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))`; reject mismatch with `401 UNAUTHORIZED`.
  5. Record `eventId` in `payment_webhook_events` (unique constraint) for strict replay safety; activate `Boost` (`startsAt = now()`, `endsAt = now() + durationHours`).

---

### 2.14 Admin & Moderation (`/v1/admin/*`)

> [!IMPORTANT]
> `00 §7` reserves `/v1/admin/*`. The concrete sub-routes below are **[Proposed — §8]** and provide **minimal `MODERATOR`-role API access in Phase 1** (prior to the Phase 3 Next.js Admin Console `00 D-10`). Every `/v1/admin/*` route enforces `UserRole` in `['MODERATOR', 'ADMIN']` (403 `FORBIDDEN` otherwise) and writes immutable audit records.

#### `GET /v1/admin/moderation/queue` **[Proposed — §8]**
- **Phase:** `P1` (minimal API) / `P3` (full UI) · **Auth:** `MODERATOR | ADMIN` · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Query Params:** `?kind=ALL|REPORTED|PENDING_REVIEW|HIGH_RISK`, `?mode=`, `?limit=20`, `?cursor=`
- **Response (`200 OK`):** Prioritized queue items sorted by `(highestRiskScore DESC, openReportCount DESC, createdAt ASC)`, embedding listing snapshot, `RiskSignal[]`, open `Report[]`, and seller strike summary.

#### `POST /v1/admin/listings/:id/moderate` **[Proposed — §8]**
- **Phase:** `P1` (minimal API) / `P3` (full UI) · **Auth:** `MODERATOR | ADMIN` · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    action: z.enum(['APPROVE', 'REJECT', 'REMOVE', 'RESTORE']),
    reasonCode: z.string().min(2).max(64),
    note: z.string().max(1000).optional(),
    resolveReportIds: z.array(z.string().uuid()).optional(),
  })
  ```
- **Response (`200 OK`):** `{ "data": { "listingId": "...", "newStatus": "REJECTED", "moderationActionId": "uuid" } }`
- **Side Effects:** Updates `Listing.status`, inserts immutable `ModerationAction` row, resolves open reports (`ACTIONED`), emits `listing:status_changed`, dispatches localized notification (`LISTING_APPROVED` or `LISTING_REJECTED`).

#### `POST /v1/admin/users/:id/suspend` **[Proposed — §8]**
- **Phase:** `P1` (minimal API) / `P3` (full UI) · **Auth:** `MODERATOR | ADMIN` (`ADMIN` required to suspend another `MODERATOR`) · **Rate Limit:** `RATE_WRITE` · **Idempotency:** Yes
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    action: z.enum(['WARN_USER', 'SUSPEND_USER', 'UNSUSPEND_USER']),
    reason: z.string().min(3).max(500),
    durationDays: z.number().int().min(1).max(3650).nullable().optional(),
  })
  ```
- **Response (`200 OK`):** `{ "data": { "userId": "...", "status": "SUSPENDED", "moderationActionId": "uuid" } }`
- **Side Effects:** On `SUSPEND_USER`, sets `User.status = SUSPENDED`, revokes all `refresh_tokens` and `api_tokens`, moves all `ACTIVE` listings to `REMOVED`, closes active Socket.IO connections for `user:{id}`, writes `ModerationAction`.

#### `GET /v1/admin/metrics` **[Proposed — §8]**
- **Phase:** `P1` (minimal) / `P3` (full) · **Auth:** `MODERATOR | ADMIN` · **Rate Limit:** `RATE_DEFAULT` · **Idempotency:** Safe
- **Response (`200 OK`):**
```json
{
  "data": {
    "openReports": 7,
    "pendingReviewListings": 3,
    "highRiskListingsLast24h": 2,
    "activeListingsByMode": { "real_estate": 124, "motors": 198, "gadgets": 145, "appliances": 87, "furniture": 92 },
    "newUsersLast24h": 41,
    "mcpCallsLast24h": 1820,
    "medianModerationSlaMinutes": 64
  }
}
```

#### `PATCH /v1/admin/localities/:id` **[Proposed — §8]**
- **Phase:** `P3` · **Auth:** `ADMIN` · **Rate Limit:** `RATE_WRITE` · **Idempotency:** No
- **Request Body (`Zod`):**
  ```typescript
  z.object({
    enabledForSelling: z.boolean().optional(),
    aliases: z.array(z.string()).optional(),
    defaultRadiusKm: z.number().int().min(1).max(50).optional(),
    boundary: GeoPolygonSchema.optional(),
  })
  ```
- **Response (`200 OK`):** `{ "data": LocalityDto }` (enables Kochi / Phase 3 geography expansion without an app release, `01 §3`).

#### Additional Phase 3 Admin Routes (`00 §7` `/v1/admin/*`) **[Proposed — §8]**
- `PATCH /v1/admin/categories/:key/schema` (`ADMIN`) — publishes a new `schemaVersion` for a category/mode without app releases.
- `GET /v1/admin/mcp-usage` & `DELETE /v1/admin/api-tokens/:id` (`MODERATOR | ADMIN`) — inspects high-volume MCP clients and revokes abusive tokens.

---

## 3. Media Upload & Processing Pipeline Specification

### 3.1 End-to-End Upload & Processing Flow

```mermaid
sequenceDiagram
    actor C as "Flutter Client"
    participant API as "Fastify API"
    participant R2 as "R2 / MinIO Object Storage"
    participant Q as "BullMQ (media.process)"
    participant W as "Media Worker (Sharp)"
    participant DB as "Postgres (listing_media)"

    C->>API: "POST /v1/media/upload-url"
    API->>DB: "Insert ListingMedia (status=UPLOADING)"
    API-->>C: "201 { mediaId, uploadUrl, requiredHeaders }"
    C->>R2: "PUT uploadUrl (raw bytes, Content-Type, Content-Length)"
    R2-->>C: "200 OK (ETag)"
    C->>API: "POST /v1/media/:id/complete"
    API->>R2: "HeadObject (verify exists + byte count)"
    API->>DB: "Update status=PROCESSING"
    API->>Q: "Enqueue media.process { mediaId }"
    API-->>C: "202 Accepted"
    Q->>W: "Consume job"
    W->>R2: "Stream /orig bytes"
    W->>W: "Verify magic bytes, read capture date, strip EXIF/GPS"
    W->>W: "Generate thumb_320, card_720, full_1440 WebP + BlurHash + pHash"
    W->>R2: "Put WebP variants (immutable cache)"
    W->>DB: "Update status=READY, variants, blurHash, pHash, capturedAt"
    W->>Q: "If listing ACTIVE -> enqueue listing.risk_scan"
```

### 3.2 Presign Constraints & Validation

| Constraint | Images | Video (Phase 2) | Enforcement Layer |
|---|---|---|---|
| **Allowed MIME types** | `image/jpeg`, `image/png`, `image/webp` | `video/mp4` | Presign Zod validation (`415 UNSUPPORTED_MEDIA_TYPE`) + magic bytes in worker |
| **Max byte size** (`00 §14`) | `15 MB` (`15,728,640` bytes) | `100 MB` (`104,857,600` bytes) | Presign (`413 PAYLOAD_TOO_LARGE`) + S3 signed `Content-Length` + `HeadObject` |
| **Max duration** (`00 §14`) | — | `60 s` | Worker `ffprobe` inspection (`status -> REJECTED` if `> 60 s`) |
| **Per-listing count** (`00 §14`) | `1–15` (publish requires `>= 1`) | `0–1` | Presign checks active count (`409 CONFLICT`) |
| **Presign URL TTL** | `300 s` (5 minutes) | `600 s` (10 minutes) | S3/R2 presigner |
| **Client normalization** | Flutter compresses/transcodes iOS HEIC → JPEG before presign | Flutter transcodes MOV → H.264 MP4 before presign | Client camera/gallery picker |

**Magic Byte Check (Worker):**
Before decoding with `sharp`, the worker reads the initial 16 bytes of `/orig` and verifies genuine headers (`FF D8 FF` for JPEG, `89 50 4E 47` for PNG, `52 49 46 46 ... 57 45 42 50` for WebP, `ftyp` box for MP4). Spoofed extensions/headers mark `ListingMedia.status = REJECTED` and delete the `/orig` object.

### 3.3 Object Storage (R2 / MinIO) Key Naming & Access Policy

| Asset | Key Pattern | Public CDN? | Cache-Control |
|---|---|---|---|
| **Original upload** | `listings/{listingId}/{mediaId}/orig` (or `uploads/{userId}/{mediaId}/orig`) | **NEVER** (private bucket prefix; blocked at CDN/WAF) | Private |
| **Thumbnail (320w)** | `listings/{listingId}/{mediaId}/thumb_320.webp` | Yes (`CDN_BASE_URL`) | `public, max-age=31536000, immutable` |
| **Card (720w)** | `listings/{listingId}/{mediaId}/card_720.webp` | Yes (`CDN_BASE_URL`) | `public, max-age=31536000, immutable` |
| **Full (1440w)** **[Proposed — §8]** | `listings/{listingId}/{mediaId}/full_1440.webp` | Yes (`CDN_BASE_URL`) | `public, max-age=31536000, immutable` |
| **Video & Poster (P2)** | `listings/{listingId}/{mediaId}/video_720p.mp4` & `poster_720.webp` | Yes (`CDN_BASE_URL`) | `public, max-age=31536000, immutable` |

> **Resolution Note:** `00 §10` notes `1600` for the full variant while this specification targets `full_1440` (`1440px` longest edge) for crisp mobile retina rendering and lower R2/CDN bandwidth; see [§8 Proposed Contract Changes](#8-proposed-contract-changes).

### 3.4 EXIF Privacy Stripping, Sharp Pipeline, BlurHash & pHash

1. **Pre-Strip Metadata Extraction (`00 §10`):**
   - Read EXIF `DateTimeOriginal` / `CreateDate` using `exif-reader` before Sharp strips metadata; store in `listing_media.captured_at` (`timestamptz`) so Sell-Ox can surface freshness hints and corroborate `takenInApp`.
   - **Never persist** `GPSLatitude`, `GPSLongitude`, `GPSAltitude`, `Make/Model` serial numbers, or owner author XMP tags anywhere in DB or processed assets.
2. **Sharp Processing Steps:**
   - Initialize `sharp(origBuffer, { limitInputPixels: 64_000_000, failOn: 'truncated' })`.
   - Call `.rotate()` (auto-applies EXIF orientation tag before stripping EXIF).
   - Call `.toColorspace('srgb')` (prevents washed-out P3 colors after ICC strip).
   - Do **not** call `.withMetadata()` on output variants — Sharp omits all EXIF, IPTC, XMP, and GPS tags by default!
   - Resize variants with `{ withoutEnlargement: true, fit: 'inside' }`:
     - `thumb_320.webp`: width `320`, WebP `quality: 78`, `effort: 4`
     - `card_720.webp`: width `720`, WebP `quality: 82`, `effort: 4`
     - `full_1440.webp`: max width/height `1440`, WebP `quality: 85`, `effort: 4`
   - For `purpose === 'AVATAR'`, generate `thumb_320.webp` (`320×320`, `fit: 'cover'`) only.
3. **BlurHash Generation:**
   - Resize source to `32×32` raw RGBA (`ensureAlpha().raw().toBuffer()`), run `encode(pixels, 32, 32, 4, 3)` (`blurhash` package) → ~24-char string stored in `listing_media.blur_hash` for instant Flutter placeholder rendering.
4. **Perceptual Hash (64-bit DCT pHash):**
   - Convert to `32×32` grayscale raw pixels, apply 2D DCT, take top-left `8×8` low-frequency coefficients (excluding DC term `[0,0]`), threshold against median to produce a 64-bit binary digest stored as 16-char hex (`p_hash`) in `listing_media.p_hash`.
   - `listing.risk_scan` computes Hamming distance across active/recent listings; `distance <= 6` across different `sellerId`s generates a `DUPLICATE_PHOTO` `RiskSignal`.
5. **Post-Processing Cleanup:**
   - Once `READY` variants are uploaded and DB updated, either retain `/orig` with private lifecycle deletion after 30 days (for moderation dispute re-processing) or delete immediately for `CHAT`/`SEARCH` uploads.

### 3.5 Orphan Media Garbage Collection (`media.gc`)

Scheduled repeatable BullMQ job running every **6 hours** (`0 */6 * * *`):
- Deletes `ListingMedia` rows (and matching R2 objects) in `UPLOADING` older than **2 hours** (abandoned presigns).
- Deletes `ListingMedia` rows in `FAILED` / `REJECTED` older than **24 hours**.
- Deletes `SEARCH` purpose uploads older than **24 hours** and unattached `DRAFT` uploads older than **30 days**.

---

## 4. Realtime Socket.IO (`/rt`) Specification

### 4.1 Transport, Namespace & Horizontal Scaling

- **Namespace:** `/rt` (`00 §9`), hosted inside the Fastify API process (`api/`).
- **Transports:** `['websocket', 'polling']` (`pingInterval: 25000`, `pingTimeout: 20000`).
- **Multi-Instance Scaling:** Configured with `@socket.io/redis-adapter` using dedicated Redis pub/sub clients (`REDIS_URL`), guaranteeing cross-pod delivery across Render API replicas.
- **Architectural Boundary (`00 §9`):** All state-changing mutations (sending messages, offers, visits, read state persistence) MUST go through **REST** endpoints. Socket.IO delivers low-latency server pushes and ephemeral states (`typing`, presence).

### 4.2 Authentication Middleware & Mid-Session Token Refresh

```typescript
// Connection handshake (Flutter socket_io_client)
// io(RT_BASE_URL + '/rt', { auth: { token: accessJwt }, transports: ['websocket'] })

io.of('/rt').use(async (socket, next) => {
  const token = socket.handshake.auth?.token as string | undefined;
  if (!token) return next(new Error('UNAUTHORIZED'));
  try {
    const claims = verifyAccessJwt(token); // 15-min JWT
    const user = await checkUserActiveCached(claims.sub);
    if (!user || user.status !== 'ACTIVE') return next(new Error('FORBIDDEN'));
    socket.data.userId = claims.sub;
    socket.data.tokenExp = claims.exp;
    socket.join(`user:${claims.sub}`);
    await redis.set(`presence:${claims.sub}`, '1', 'EX', 90);
    return next();
  } catch (err) {
    return next(new Error(err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'UNAUTHORIZED'));
  }
});
```

- **Mid-Session Refresh (`auth:refresh` [Proposed — §8]):** When the Flutter client rotates its 15-min access token via `POST /v1/auth/refresh`, it emits `auth:refresh` (`{ token }`) so the socket stays open without reconnecting. Sockets whose JWT expires without refresh are disconnected gracefully after a 60-second grace window.

### 4.3 Canonical Room Naming (`00 §9`)

| Room Name | Join Policy | Purpose |
|---|---|---|
| `user:{userId}` | Auto-joined during handshake | Personal notifications, agent actions, conversation list updates, message badges |
| `conversation:{conversationId}` | Joined via `conversation:join` after DB check that `userId ∈ {buyerId, sellerId}` | Live messages, read receipts, typing indicators, offer/visit updates inside active thread |

*(Note: `chat:{id}` is an informal alias; `conversation:{conversationId}` is canonical per `00 §9`.)*

### 4.4 Client → Server Events

| Event | Status | Payload (`TypeScript`) | Ack / Server Behaviour |
|---|---|---|---|
| `conversation:join` | Canonical (`00 §9`) | `{ conversationId: string }` | Verifies participant & non-blocked; joins `conversation:{id}`; acks `{ ok: true } \| { ok: false, code: 'FORBIDDEN' \| 'NOT_FOUND' }`. *(Alias `join:chat` deprecated)* |
| `conversation:leave` | Canonical (`00 §9`) | `{ conversationId: string }` | Leaves room `conversation:{id}` and clears any active typing flag. *(Alias `leave:chat` deprecated)* |
| `typing` | Canonical (`00 §9`) | `{ conversationId: string; isTyping: boolean }` | Verifies room membership; broadcasts `typing` to others in `conversation:{id}` (`socket.to(...)`), throttled to 1 emit / 2 s, auto-clears after 5 s. *(Aliases `typing:start` / `typing:stop` mapped here if supported)* |
| `read:ack` | **[Proposed — §8]** | `{ conversationId: string; lastReadMessageId: string }` | Fast-path read receipt (persists asynchronously & broadcasts `message:read`); REST `POST /v1/conversations/:id/read` remains authoritative. |
| `presence:ping` | **[Proposed — §8]** | `{}` | Refreshes `presence:{userId}` Redis TTL (`90s`) and updates `users.last_active_at` (throttled to once per 60s). |
| `auth:refresh` | **[Proposed — §8]** | `{ token: string }` | Re-verifies access JWT (`sub === socket.data.userId`), extends socket auth window; acks `{ ok: true }`. |

### 4.5 Server → Client Events (Canonical `00 §9` + Payloads)

| Event Name | Status | Target Rooms | Payload Type |
|---|---|---|---|
| `message:new` | Canonical (`00 §9`) | `conversation:{id}`, `user:{recipientId}` | `RtMessageNewPayload` |
| `message:ack` | **[Proposed — §8]** | `user:{senderId}` | `RtMessageAckPayload` |
| `message:read` | Canonical (`00 §9`, alias `chat:read`) | `conversation:{id}`, `user:{counterpartyId}` | `RtMessageReadPayload` |
| `typing` | Canonical (`00 §9`, alias `chat:typing`) | `conversation:{id}` (excluding sender) | `RtTypingPayload` |
| `offer:updated` | Canonical (`00 §9`) | `conversation:{id}`, `user:{buyerId}`, `user:{sellerId}` | `RtOfferUpdatedPayload` |
| `visit:updated` | Canonical (`00 §9`) | `conversation:{id}`, `user:{buyerId}`, `user:{sellerId}` | `RtVisitUpdatedPayload` |
| `conversation:updated` | Canonical (`00 §9`) | `user:{buyerId}`, `user:{sellerId}` | `RtConversationUpdatedPayload` |
| `notification:new` | Canonical (`00 §9`) | `user:{userId}` | `RtNotificationNewPayload` |
| `agent_action:new` | Canonical (`00 §9`) | `user:{userId}` | `RtAgentActionNewPayload` |
| `agent_action:updated` | Canonical (`00 §9`, alias `agent_action:resolved`) | `user:{userId}` | `RtAgentActionUpdatedPayload` |
| `listing:status_changed` | Canonical (`00 §9`, alias `listing:status`) | `user:{sellerId}`, active `conversation:{id}` | `RtListingStatusChangedPayload` |

```typescript
// Event: `message:new`
// Target room: `conversation:{conversationId}` AND `user:{recipientId}`
export interface RtMessageNewPayload {
  conversationId: string;
  message: MessageDto;
}

// Event: `message:ack` [Proposed — §8]
// Target room: `user:{senderId}` (when clientTempId present on POST /messages)
export interface RtMessageAckPayload {
  conversationId: string;
  clientTempId: string;
  messageId: string;
  createdAt: string;
}

// Event: `message:read` (00 §9; alias `chat:read`)
// Target room: `conversation:{conversationId}` (and `user:{counterpartyId}`)
export interface RtMessageReadPayload {
  conversationId: string;
  userId: string;
  lastReadMessageId: string;
  readAt: string;
}

// Event: `typing` (00 §9; alias `chat:typing`)
// Target room: `conversation:{conversationId}` (excluding sender)
export interface RtTypingPayload {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

// Event: `offer:updated`
// Target room: `conversation:{conversationId}` AND `user:{buyerId}` AND `user:{sellerId}`
export interface RtOfferUpdatedPayload {
  conversationId: string;
  offer: OfferDto;
}

// Event: `visit:updated`
// Target room: `conversation:{conversationId}` AND `user:{buyerId}` AND `user:{sellerId}`
export interface RtVisitUpdatedPayload {
  conversationId: string;
  visit: VisitDto;
}

// Event: `conversation:updated`
// Target room: `user:{buyerId}` AND `user:{sellerId}`
export interface RtConversationUpdatedPayload {
  conversation: ConversationDto;
}

// Event: `notification:new`
// Target room: `user:{userId}`
export interface RtNotificationNewPayload {
  notification: {
    id: string;
    type: NotificationType;
    title: string;
    body: string;
    deepLink: string;
    createdAt: string;
  };
  unreadCount: number;
}

// Event: `agent_action:new`
// Target room: `user:{userId}`
export interface RtAgentActionNewPayload {
  agentAction: AgentActionDto;
}

// Event: `agent_action:updated` (00 §9; alias `agent_action:resolved`)
// Target room: `user:{userId}`
export interface RtAgentActionUpdatedPayload {
  agentAction: AgentActionDto;
}

// Event: `listing:status_changed` (00 §9; alias `listing:status`)
// Target room: `user:{sellerId}` AND active `conversation:{id}` rooms for this listing
export interface RtListingStatusChangedPayload {
  listingId: string;
  status: ListingStatus;
  reason?: string;
}
```

#### Example Server → Client JSON Payloads

```json
// message:new
{
  "conversationId": "c1d2e3f4-0000-4000-8000-000000000010",
  "message": {
    "id": "m1000000-0000-4000-8000-000000000001",
    "conversationId": "c1d2e3f4-0000-4000-8000-000000000010",
    "senderId": "a1b2c3d4-0000-4000-8000-000000000001",
    "type": "TEXT",
    "body": "Is the Activa available for inspection near Technopark today?",
    "media": null,
    "offer": null,
    "visit": null,
    "riskWarnings": [],
    "clientTempId": "tmp_1734093457",
    "createdAt": "2026-12-13T12:37:37.000Z"
  }
}

// agent_action:new
{
  "agentAction": {
    "id": "aa000000-0000-4000-8000-000000000009",
    "kind": "SEND_OFFER",
    "status": "PENDING",
    "clientName": "Claude Desktop",
    "summary": "Send offer of ₹48,000 for 2021 Honda Activa 6G",
    "payload": { "listingId": "b1c2d3e4-...", "amountInr": 48000, "note": "Can inspect tomorrow morning" },
    "listingId": "b1c2d3e4-...",
    "resultEntityId": null,
    "failureReason": null,
    "expiresAt": "2026-12-14T12:37:37.000Z",
    "createdAt": "2026-12-13T12:37:37.000Z",
    "resolvedAt": null
  }
}
```

### 4.6 Reconnect & Catch-Up Semantics

On Socket.IO reconnect (`connect` after disconnect):
1. Client re-emits `conversation:join` for any currently open chat screen.
2. Client calls `GET /v1/conversations/:id/messages?after={lastKnownMessageId}` to backfill any messages missed while offline.
3. Client calls `GET /v1/notifications/unread-count` to synchronize badge counters.

---

## 5. BullMQ Workers & Scheduled Jobs Specification

### 5.1 Worker Runtime & Default Queue Options

- **Process:** `workers/` deployed independently on Render (`00 D-28`), sharing `@sellox/db`, `@sellox/domain`, `@sellox/intelligence`, `@sellox/config`.
- **Redis Configuration:** `maxRetriesPerRequest: null`, `enableReadyCheck: false` (Upstash TLS compatible).
- **Default Job Options:** `removeOnComplete: { age: 86400, count: 1000 }`, `removeOnFail: { age: 604800 }` (7-day DLQ retention for inspection).
- **Graceful Shutdown:** Handles `SIGTERM` by calling `worker.close()` across all registered workers with a 25-second drain timeout before process exit.

### 5.2 Complete Queue & Scheduler Registry

| Queue Name (`00 §10`) | Trigger / Cron | Concurrency | Retries & Backoff | Idempotency (`jobId`) | Phase |
|---|---|---|---|---|---|
| `media.process` | `POST /v1/media/:id/complete` | `4` | `3` × exp (`5s`, `15s`, `45s`) | `media:{mediaId}` | `P1` |
| `media.gc` **[Proposed — §8]** | Cron `0 */6 * * *` (every 6h) | `1` | `2` × exp (`30s`) | `media-gc:{hourBucket}` | `P1` |
| `listing.embed` | Publish / Update `ACTIVE` | `3` | `4` × exp (`10s`, `30s`, `90s`, `270s`) | `embed:{listingId}:{updatedAtMs}` | `P2` |
| `listing.price_eval` **[Proposed — §8]** | Publish / Price or attr update | `4` | `3` × exp (`10s`) | `price-eval:{listingId}:{updatedAtMs}` | `P2` |
| `listing.risk_scan` | Publish / Update / Media `READY` | `4` | `3` × exp (`5s`) | `risk:{listingId}:{triggerHash}` | `P1`/`P2` |
| `chat.risk_scan` | `POST /conversations/:id/messages` | `6` | `2` × exp (`3s`) | `chat-risk:{messageId}` | `P2` |
| `alerts.match` | Listing `ACTIVE` or price drop `>= 5%` | `5` | `3` × exp (`5s`) | `alert-match:{listingId}:{eventType}:{tsBucket}` | `P1`/`P2` |
| `alerts.digest` | Cron `30 2 * * *` (`08:00 IST`) & `30 2 * * 1` | `2` | `3` × exp (`30s`) | `digest:{freq}:{istDate}` | `P1`/`P2` |
| `listing.expire` | Cron `0 * * * *` (hourly) | `2` | `3` × exp (`15s`) | `expire-sweep:{hourBucket}` | `P1` |
| `offer.expire` **[Proposed — §8]** | Delayed `+48h` + Cron `*/15 * * * *` | `2` | `3` × exp (`5s`) | `offer-expire:{offerId}` | `P2` |
| `notifications.push` | Any notification created | `10` | `5` × exp (`2s`, `4s`, `8s`, `16s`, `32s`) | `push:{notificationId}` | `P1` |
| `ai.listing_draft` | `POST /v1/ai/listing-draft` | `3` | `2` × exp (`5s`) | `ai-draft:{jobId}` | `P2` |
| `agent_actions.expire` | Cron `*/15 * * * *` (every 15m) | `1` | `3` × exp (`10s`) | `agent-expire:{quarterHourBucket}` | `P2` |
| `intel.aggregate` | Cron `30 20 * * *` (`02:00 IST` nightly) | `2` | `3` × exp (`60s`) | `intel-agg:{istDate}` | `P2` |
| `mcp.audit_rollup` **[Proposed — §8]** | Cron `5 0 * * *` (`00:05 UTC` daily) | `1` | `2` × exp (`30s`) | `mcp-rollup:{utcDate}` | `P1`/`P2` |

*(Alias mapping vs informal names: `listing.risk_scan` covers `moderation.scan`; `alerts.match` covers `alert.match_instant`; `alerts.digest` covers `alert.digest`; `listing.expire` covers `listing.expiry`; `notifications.push` covers `notification.push`; `intel.aggregate` covers `stats.heatmap_refresh`.)*

### 5.3 Typed BullMQ Job Payloads & Worker Behaviour

```typescript
// packages/contracts/src/queues.ts

export interface MediaProcessJobPayload {
  mediaId: string;
  listingId: string | null;
  userId: string;
  purpose: 'LISTING' | 'AVATAR' | 'CHAT' | 'SEARCH';
  objectKey: string;
  type: 'IMAGE' | 'VIDEO';
}

export interface ListingEmbedJobPayload {
  listingId: string;
  triggeredBy: 'PUBLISH' | 'UPDATE' | 'BACKFILL';
}

export interface ListingPriceEvalJobPayload {
  listingId: string;
}

export interface ListingRiskScanJobPayload {
  listingId: string;
  trigger: 'PUBLISH' | 'UPDATE' | 'MEDIA_READY';
  mediaId?: string;
}

export interface ChatRiskScanJobPayload {
  messageId: string;
  conversationId: string;
  senderId: string;
}

export interface AlertsMatchJobPayload {
  listingId: string;
  event: 'NEW_ACTIVE' | 'PRICE_DROP';
  oldPriceInr?: number;
  newPriceInr?: number;
}

export interface AlertsDigestJobPayload {
  frequency: 'DAILY' | 'WEEKLY';
  windowStartIso: string;
  windowEndIso: string;
}

export interface OfferExpireJobPayload {
  offerId: string;
}

export interface NotificationPushJobPayload {
  notificationId: string;
  userId: string;
  type: NotificationType;
  templateVars: Record<string, string | number>;
  deepLink: string;
  collapseKey?: string;
  bypassQuietHours: boolean;
}

export interface AiListingDraftJobPayload {
  aiJobId: string;
  userId: string;
  mediaIds: string[];
  modeHint?: string;
  voiceTranscript?: string;
  language: 'en' | 'ml';
}
```

#### Key Worker Processing Rules
- **`listing.embed`:** Concatenates `mode + category + title + description + normalized attributes + localityName`, generates 768-dim `text_vec` and primary photo 768-dim `image_vec` via `IntelligenceProvider`, and upserts `listing_embeddings`.
- **`listing.price_eval`:** Queries comparable `ACTIVE`/`SOLD` listings in the same category within expanding radius (`10 -> 25 -> 50 km`, 90d window) using attribute tolerances (e.g. `year ± 2`, `km_driven ± 30%`, `area_sqft ± 25%`), computes P25–P75 band and `PriceVerdict`, updates cached verdict columns on `listings`. Requires `>= 5` comparables, else sets `PriceVerdict.UNKNOWN`.
- **`listing.risk_scan`:** Evaluates `DUPLICATE_PHOTO` (pHash Hamming `<= 6`), `PRICE_ANOMALY` (`< 35%` of category median), `NEW_ACCOUNT` (account `< 48h` + high-risk item), `RELIST_SPAM` (`>= 3` relists in 60d), and `PROHIBITED_CONTENT` (keyword + AI classifier). Score `>= 80` auto-moves listing to `PENDING_REVIEW` and notifies moderation queue.
- **`chat.risk_scan`:** Scans message text (and QR/UPI image hints) for `CHAT_ADVANCE_PAYMENT` ("token", "booking amount", "army", "CISF"), `CHAT_PAYMENT_QR`, `CHAT_OFF_PLATFORM_LINK`, `CHAT_OTP_REQUEST`, `MASS_MESSAGING`. Writes `RiskSignal` + attaches non-blocking safety warning banner to `Message`.
- **`alerts.match`:** Uses `SavedSearchMatch` unique key `(savedSearchId, listingId)` so the same listing never triggers duplicate `NEW_MATCH` pushes; for `PRICE_DROP` on `Watch` rows, respects user quiet hours (`22:00–07:00 IST`) by scheduling delayed delivery for `07:00 IST` next morning.
- **`notifications.push`:** Renders localized template (`en` / `ml`) from `User.language`, dispatches via `firebase-admin` FCM HTTP v1 multicast, and automatically marks `Device` rows inactive when FCM returns `messaging/registration-token-not-registered`.
- **`intel.aggregate`:** Computes per-category, per-locality medians/IQR/avg days-on-market and `real_estate` ₹/cent spatial grid cells (`ST_SnapToGrid` ~500m cells with `sampleCount >= 3`), atomically swapping Redis cache keys (`heatmap:{mode}:{metric}`).

---

## 6. Push & Notification Template Registry

Every `NotificationType` defined in [00_FOUNDATION_DECISIONS.md §5](./00_FOUNDATION_DECISIONS.md#5-canonical-enums) maps deterministically to localized push copy (`en` and `ml`), a `sellox://` deep link matching [00 §12](./00_FOUNDATION_DECISIONS.md#12-flutter-app-canonical-identifiers), an FCM collapse key / Android channel, and an in-app action button.

| `NotificationType` | Push Title (`en` / `ml`) | Push Body (`en` / `ml`) | Deep Link (`sellox://...`) | Collapse Key / Channel | Action Button (`en` / `ml`) | Quiet Hours? |
|---|---|---|---|---|---|---|
| `NEW_MATCH` | **en:** `New match: {{searchName}}`<br>**ml:** `പുതിയ പൊരുത്തം: {{searchName}}` | **en:** `{{title}} · {{priceFormatted}} in {{locality}}`<br>**ml:** `{{title}} · {{priceFormatted}} ({{locality}})` | `sellox://listing/{{listingId}}` | `match_{{savedSearchId}}` / `alerts` | `View Listing` / `കാണുക` | Respects |
| `PRICE_DROP` | **en:** `Price dropped {{dropPct}}%`<br>**ml:** `വില {{dropPct}}% കുറഞ്ഞു` | **en:** `{{title}} is now {{newPrice}} (was {{oldPrice}})`<br>**ml:** `{{title}} ഇപ്പോൾ {{newPrice}} (മുൻപ് {{oldPrice}})` | `sellox://listing/{{listingId}}` | `price_{{listingId}}` / `alerts` | `Check Deal` / `വില കാണുക` | Respects |
| `NEW_MESSAGE` | **en:** `{{senderName}}`<br>**ml:** `{{senderName}}` | **en:** `{{listingTitle}}: {{preview}}`<br>**ml:** `{{listingTitle}}: {{preview}}` | `sellox://deals/{{conversationId}}` | `chat_{{conversationId}}` / `messages` | `Reply` / `മറുപടി` | Immediate |
| `OFFER_RECEIVED` | **en:** `New offer: {{amountFormatted}}`<br>**ml:** `പുതിയ ഓഫർ: {{amountFormatted}}` | **en:** `{{buyerName}} offered {{amountFormatted}} for {{listingTitle}}`<br>**ml:** `{{listingTitle}}-ന് {{buyerName}} {{amountFormatted}} വാഗ്ദാനം ചെയ്തു` | `sellox://deals/{{conversationId}}` | `offer_{{conversationId}}` / `deals` | `Review Offer` / `ഓഫർ കാണുക` | Immediate |
| `OFFER_UPDATED` | **en:** `Offer {{statusLabel}}`<br>**ml:** `ഓഫർ {{statusLabelMl}}` | **en:** `{{listingTitle}}: {{amountFormatted}} by {{actorName}}`<br>**ml:** `{{listingTitle}}: {{actorName}} ({{amountFormatted}})` | `sellox://deals/{{conversationId}}` | `offer_{{conversationId}}` / `deals` | `Open Deal` / `ഡീൽ തുറക്കുക` | Immediate |
| `VISIT_REQUESTED` | **en:** `Visit request for {{listingTitle}}`<br>**ml:** `സന്ദർശന അഭ്യർത്ഥന: {{listingTitle}}` | **en:** `{{actorName}} suggested {{visitTimeIst}} at {{locationName}}`<br>**ml:** `{{visitTimeIst}}-ന് {{locationName}}-ൽ കാണാൻ {{actorName}} അഭ്യർത്ഥിച്ചു` | `sellox://deals/{{conversationId}}` | `visit_{{visitId}}` / `deals` | `Respond` / `പ്രതികരിക്കുക` | Immediate |
| `VISIT_UPDATED` | **en:** `Visit {{statusLabel}}`<br>**ml:** `സന്ദർശനം {{statusLabelMl}}` | **en:** `{{listingTitle}} · {{visitTimeIst}}`<br>**ml:** `{{listingTitle}} · {{visitTimeIst}}` | `sellox://deals/{{conversationId}}` | `visit_{{visitId}}` / `deals` | `View Visit` / `കാണുക` | Immediate |
| `VISIT_REMINDER` | **en:** `Upcoming meet-up in 2 hours`<br>**ml:** `2 മണിക്കൂറിനുള്ളിൽ കൂടിക്കാഴ്ച` | **en:** `{{listingTitle}} at {{locationName}} ({{visitTimeIst}})`<br>**ml:** `{{locationName}}-ൽ {{visitTimeIst}}-ന് ({{listingTitle}})` | `sellox://deals/{{conversationId}}` | `visit_rem_{{visitId}}` / `deals` | `View Spot` / `സ്ഥലം കാണുക` | Immediate |
| `LISTING_EXPIRING` | **en:** `Listing expires in 3 days`<br>**ml:** `പരസ്യം 3 ദിവസത്തിനുള്ളിൽ അവസാനിക്കും` | **en:** `Renew {{listingTitle}} for free to keep getting leads`<br>**ml:** `{{listingTitle}} സൗജന്യമായി പുതുക്കുക` | `sellox://me/listings` | `expiring_{{listingId}}` / `account` | `Renew` / `പുതുക്കുക` | Respects |
| `LISTING_EXPIRED` | **en:** `Listing expired`<br>**ml:** `പരസ്യ കാലാവധി അവസാനിച്ചു` | **en:** `{{listingTitle}} is no longer visible. Renew anytime.`<br>**ml:** `{{listingTitle}} ഇപ്പോൾ മറച്ചിരിക്കുന്നു. എപ്പോൾ വേണമെങ്കിലും പുതുക്കാം.` | `sellox://me/listings` | `expired_{{listingId}}` / `account` | `Renew Now` / `ഇപ്പോൾ പുതുക്കുക` | Respects |
| `LISTING_APPROVED` | **en:** `Listing is now live!`<br>**ml:** `പരസ്യം ലൈവായി!` | **en:** `{{listingTitle}} is visible to buyers nearby`<br>**ml:** `{{listingTitle}} ഇപ്പോൾ സമീപത്തുള്ളവർക്ക് കാണാം` | `sellox://listing/{{listingId}}` | `status_{{listingId}}` / `account` | `View Live` / `കാണുക` | Respects |
| `LISTING_REJECTED` | **en:** `Listing needs attention`<br>**ml:** `പരസ്യത്തിൽ മാറ്റം ആവശ്യമാണ്` | **en:** `{{listingTitle}} wasn't approved: {{reason}}`<br>**ml:** `{{listingTitle}} അംഗീകരിക്കാനായില്ല: {{reason}}` | `sellox://sell/draft/{{listingId}}` | `status_{{listingId}}` / `account` | `Edit Listing` / `തിരുത്തുക` | Immediate |
| `LISTING_SOLD_WATCHED` | **en:** `Watched item sold`<br>**ml:** `നിങ്ങൾ സേവ് ചെയ്ത ഇനം വിറ്റുപോയി` | **en:** `{{listingTitle}} was marked sold. Explore similar nearby.`<br>**ml:** `{{listingTitle}} വിറ്റുപോയി. സമാനമായവ സമീപത്ത് തിരയുക.` | `sellox://listing/{{listingId}}` | `sold_{{listingId}}` / `alerts` | `See Similar` / `സമാനമായവ` | Respects |
| `AGENT_ACTION_PENDING` | **en:** `Approve AI action: {{actionLabel}}`<br>**ml:** `AI നടപടി സ്ഥിരീകരിക്കുക: {{actionLabelMl}}` | **en:** `{{clientName}} wants to {{summary}}`<br>**ml:** `{{clientName}}: {{summary}}` | `sellox://inbox/agent-actions` | `agent_{{actionId}}` / `agent_actions` | `Review & Approve` / `പരിശോധിക്കുക` | Immediate |
| `AGENT_ACTION_RESULT` | **en:** `AI action {{statusLabel}}`<br>**ml:** `AI നടപടി {{statusLabelMl}}` | **en:** `{{summary}}`<br>**ml:** `{{summary}}` | `sellox://inbox/agent-actions` | `agent_res_{{actionId}}` / `agent_actions` | `View Details` / `വിശദാംശങ്ങൾ` | Respects |
| `REVIEW_RECEIVED` | **en:** `You received a {{rating}}★ review`<br>**ml:** `നിങ്ങൾക്ക് {{rating}}★ റിവ്യൂ ലഭിച്ചു` | **en:** `{{reviewerName}} rated your deal for {{listingTitle}}`<br>**ml:** `{{listingTitle}} ഡീലിന് {{reviewerName}} റേറ്റിംഗ് നൽകി` | `sellox://seller/{{revieweeId}}` | `review_{{reviewId}}` / `account` | `View Profile` / `പ്രൊഫൈൽ` | Respects |
| `SAFETY_ALERT` | **en:** `Safety notice in chat`<br>**ml:** `സുരക്ഷാ മുന്നറിയിപ്പ്` | **en:** `{{warningShort}} — never pay advances before inspection.`<br>**ml:** `{{warningShortMl}} — നേരിട്ട് കാണാതെ മുൻകൂർ പണം നൽകരുത്.` | `sellox://deals/{{conversationId}}` | `safety_{{conversationId}}` / `safety` | `Safety Tips` / `നിർദ്ദേശങ്ങൾ` | Immediate |
| `SYSTEM` | **en:** `{{title}}`<br>**ml:** `{{titleMl}}` | **en:** `{{body}}`<br>**ml:** `{{bodyMl}}` | `sellox://notifications` | `sys_{{notificationId}}` / `account` | `Open` / `തുറക്കുക` | Respects |

---

## 7. OpenAPI Generation & Contract CI Pipeline

### 7.1 Single Source of Truth (`@sellox/contracts`)

1. **Schema-First Fastify Routes (`00 D-03`):**
   Every route handler in `api/src/modules/*` registers Zod schemas imported directly from `packages/contracts/` via `fastify-type-provider-zod`:
   ```typescript
   app.withTypeProvider<ZodTypeProvider>().route({
     method: 'GET',
     url: '/v1/listings/:id',
     schema: {
       tags: ['Listings'],
       params: z.object({ id: z.string() }),
       response: {
         200: apiSuccessSchema(ListingDetailDtoSchema),
         404: ApiErrorEnvelopeSchema,
       },
     },
     handler: getListingHandler,
   });
   ```
2. **Deterministic OpenAPI 3.1 Generation (`packages/contracts/openapi.json`):**
   - `pnpm --filter @sellox/api openapi:generate` boots Fastify in schema-only mode (no DB/Redis connections), configures `@fastify/swagger` with `jsonSchemaTransform`, and writes formatted `packages/contracts/openapi.json`.
   - Every security scheme (`bearerAuth` JWT/PAT, `internalServiceToken`), error envelope (`400`–`503`), and shared DTO component (`$ref`) is emitted cleanly.
3. **Runtime & Test Contract Enforcement:**
   - In `NODE_ENV=test`, Fastify response serialization runs Zod `strict()` validation assertions inside `inject()` integration tests (`api/test/contract/*.test.ts`), guaranteeing no leaked private columns (`users.phone`, `listings.location` when `APPROXIMATE`) ever pass CI.
   - A lightweight Dart check verifies `app/lib/core/api/models/` generated enums & DTO fields stay aligned with `openapi.json`.

### 7.2 CI Gate Workflow (`.github/workflows/contracts.yml`)

1. **Step 1 — Regenerate & Drift Check:**
   Run `pnpm --filter @sellox/api openapi:generate` and assert `git diff --exit-code packages/contracts/openapi.json`. Fails the PR if a route or DTO changed without committing updated `openapi.json`.
2. **Step 2 — Breaking-Change Guard (`oasdiff`):**
   Run `oasdiff breaking origin/main packages/contracts/openapi.json --fail-on ERR` to block accidental breaking `/v1` changes (removed routes/properties, narrowed enums, newly required request fields) unless explicitly approved under `/v2`.
3. **Step 3 — Type & Test Verification:**
   Run `pnpm --filter @sellox/contracts typecheck` and `pnpm --filter @sellox/api test:contracts`.

---

## 8. Proposed Contract Changes

Per [00_FOUNDATION_DECISIONS.md §15](./00_FOUNDATION_DECISIONS.md#15-amendment-process), the following items extend or clarify `00_FOUNDATION_DECISIONS.md` v1.0 and should be reviewed by the Lead/Architect agent before amending `00`:

| Area | Proposed Addition / Clarification | Rationale |
|---|---|---|
| **Headers (`00 §8`)** | Add optional `X-Device-Id`, `X-App-Version`, `X-Client-Platform` request headers and `Retry-After` response header (`429`/`503`). | Needed for push-device binding, force-update comparison, and standard HTTP retry backoff alongside `RateLimit-Reset`. |
| **Envelopes (`00 §8`)** | Add optional `meta.cursor`, `meta.totalApprox`, and `error.localizedMessage`. | Lets Flutter display instant localized error text (`en`/`ml`) and approximate result counts on search/feed screens. |
| **Health & Feed (`00 §7`)** | Add `GET /readyz` (and `/healthz` alias of `GET /health`) and `GET /v1/feed`. | Render readiness probing (`postgres` + `redis` + `storage`); personalized discovery rails (`newNearYou`, `priceDrops`, `recentlyViewed`). |
| **Listings (`00 §7`, `§5`)** | Add `GET /v1/listings/compare`, `GET /v1/listings/:id/analytics`, and `POST /v1/listings/:id/pause` (plus optional `ListingStatus.PAUSED` if pause shouldn't reuse `DRAFT`). | Supports Compare Tray (`01 §7.3`), per-listing Seller Dashboard daily chart (`01 §7.8`), and reversible pause without editing drafts. |
| **Verification (`00 §7`)** | Add `POST /v1/verification/email/request`, `POST /v1/verification/email/verify`, `POST /v1/verification/govt-id`. | Required to fulfill `VerificationType` (`EMAIL`, `GOVT_ID`) badge flows (`00 §5`). |
| **AI Assistant & Blocks (`00 §7`)** | Add `POST /v1/ai/chat`, `GET /v1/me/blocks`, and `GET /v1/me/mcp-status` (or `/v1/mcp/status`). | Powers the in-app assistant (`01 §5.8`), Settings → Blocked Users list, and Connect-your-AI quota/status widget. |
| **Admin Routes (`00 §7`)** | Concrete paths under `/v1/admin/*`: `GET /v1/admin/moderation/queue`, `POST /v1/admin/listings/:id/moderate`, `POST /v1/admin/users/:id/suspend`, `GET /v1/admin/metrics`, `PATCH /v1/admin/localities/:id`, `PATCH /v1/admin/categories/:key/schema`, `GET /v1/admin/mcp-usage`, `DELETE /v1/admin/api-tokens/:id`. | `00 §7` lists `/v1/admin/*` as wildcard; concrete routes enable P1 minimal moderator access and P3 admin UI without drift. |
| **Media Pipeline (`00 §10`)** | Standardize full-size image variant as `full_1440.webp` (`1440px` longest edge) instead of `1600`. | Balances sharp mobile retina display with ~20% lower R2 storage/egress; configurable via media constants. |
| **Socket.IO `/rt` (`00 §9`)** | Add client events `read:ack`, `presence:ping`, `auth:refresh` and server event `message:ack`. | Enables seamless mid-connection JWT refresh (`D-20`), online presence TTL, and instant optimistic message confirmation (`clientTempId`). |
| **BullMQ Queues (`00 §10`)** | Add `media.gc`, `listing.price_eval`, `offer.expire`, `mcp.audit_rollup`. | Explicitly isolates orphan media cleanup, per-listing fair-price band scoring, 48h offer expiration (`00 §14`), and daily MCP audit retention rollup. |
