# 00 — Foundation Decisions & Canonical Contract

> **Status:** Baseline v1.1 (Pre-`W0` Ratified) — **source of truth for all other Sell-Ox documents and all implementing agents.**
> **Date:** December 13, 2026
> **Rule:** If any document or code disagrees with this file, **this file wins** until it is formally amended (see §15).

This document fixes the decisions left open in [INITIAL_PLAN.md §17](./INITIAL_PLAN.md#17-open-questions--decisions-needed) with sensible defaults, and defines every **canonical identifier** (names, enums, keys, routes, events, error codes, env vars) so that many agents can build in parallel without drifting apart.

---

## 1. Decisions (defaults — revisable via §13)

| ID | Topic | Decision | Rationale |
|---|---|---|---|
| D-01 | Accounts | **Separate Sell-Ox identity** (own `users` table). Phone OTP + Google sign-in. Onway SSO may be added later. | Products evolve independently; no coupling to Teritory DB. |
| D-02 | Backend language | **TypeScript** (Node.js 22 LTS), strict mode. | Shared types between API, workers and MCP server. |
| D-03 | API framework | **Fastify 5** + **Zod** schemas (`fastify-type-provider-zod`), OpenAPI generated from Zod. | Fast, schema-first, generates the API contract. |
| D-04 | ORM | **Prisma 6**. PostGIS & pgvector columns declared as `Unsupported(...)`; geo/vector queries via `$queryRaw` (typed via helper functions in `packages/db`). | Familiar from Teritory; raw SQL only where Prisma can't express it. |
| D-05 | Database | **New Neon project `sellox`**, PostgreSQL 16 with extensions **postgis, vector (pgvector), pg_trgm, unaccent, citext**. | Proper radius/polygon/cluster queries and semantic search. |
| D-06 | Cache/queues | **Redis** (Upstash in prod, container locally) + **BullMQ** for background jobs. | Rate limits, queues, ephemeral state. |
| D-07 | Media storage | **S3-compatible object storage** (Cloudflare R2 in prod, MinIO locally), **presigned uploads**, CDN delivery. Image processing with `sharp` in workers. | Cheap egress, direct client upload. |
| D-08 | Realtime | **Socket.IO** served by the API process (namespace `/rt`). | Same pattern as Teritory. |
| D-09 | Mobile app | **Flutter** (stable channel), **Riverpod 2** (`flutter_riverpod` + `riverpod_annotation` codegen), **go_router**, **flutter_map**, **dio**, **freezed** + **json_serializable**. | Teritory stack + codegen for safer models. |
| D-10 | Admin console | **Next.js 15** (App Router) + TypeScript, Phase 3. | Web admin/moderation. |
| D-11 | MVP modes | `all`, `real_estate`, `motors`, `gadgets`, `appliances`, `furniture`. | Highest liquidity categories. |
| D-12 | Launch geography | Thiruvananthapuram (Kazhakkoottam / Technopark first), then Kochi. | Matches Teritory seed geography. |
| D-13 | MCP access | Public anonymous **read** with low limits; signed-in access via **Personal Access Token (Phase 1)** and **OAuth 2.1 + PKCE (Phase 2)**. | Easy try-out; secure personal access. |
| D-14 | AI write actions | Phase 1: **read-only** MCP. Phase 2: drafts, watch, saved searches allowed by scope; **publish, update, mark sold, offers, questions require user approval** (Agent Action Inbox / MCP elicitation). | Human-in-the-loop safety. |
| D-15 | AI provider | Provider-agnostic `IntelligenceProvider` interface; **default Gemini API** (LLM, vision, embeddings). | Swap providers without touching callers. |
| D-16 | Map tiles & routing | Tile URL & routing base URL are **env-configured**. Dev: OSM tiles with attribution. Prod: commercial/self-hosted tiles (MapTiler/Stadia/self-hosted) + OSRM/Valhalla. | Public OSM tile servers are not for production apps. |
| D-17 | Payments | **Out of scope until Phase 4** (boost payments in Phase 2 use a payment gateway checkout only; no escrow). | Compliance first. |
| D-18 | Brand | Display name **Sell-Ox**; code identifier **`sellox`**; deep-link scheme `sellox://`; placeholder domain **`sellox.app`** (to be confirmed). | Consistent naming. |
| D-19 | Monorepo tooling | **pnpm workspaces + Turborepo** for TS packages; Flutter app lives in `app/` outside pnpm. | Fast, cached builds. |
| D-20 | Auth tokens | JWT access token (**15 min**) + rotating opaque refresh token (**30 days**, SHA-256 hashed in DB, reuse detection revokes family). | Proven Teritory pattern, hardened. |
| D-21 | Money | Store prices as **integer whole rupees** (`Int`, INR). No paise. Max ₹2,147,483,647 is sufficient. | Avoid BigInt JSON pain. |
| D-22 | Geo | WGS84, SRID **4326**, PostGIS `geography(Point,4326)` / `geography(Polygon,4326)`. Distances in **metres**. | Standard. |
| D-23 | Time | Store **UTC** (`timestamptz`); display in **Asia/Kolkata**. Dates without time stored as `date`. | Standard. |
| D-24 | Languages | `en` and `ml` (Malayalam) from day one. | Kerala launch. |
| D-25 | IDs | `uuid` (`@default(uuid())`) for all primary keys; human-friendly `publicCode` on listings (e.g. `SX-7K3P9Q`). | Safe, shareable. |
| D-26 | Location privacy | Every listing stores a private exact point and a **public point**. `APPROXIMATE` precision → public point offset 250–600 m (deterministic per listing). `EXACT` only by seller choice. | Seller safety. |
| D-27 | API style | REST JSON under `/v1`, cursor pagination, standard envelope (§8). | Consistency. |
| D-28 | Hosting | **Render** for `api`, `workers`, `mcp` (and `admin` later); Neon for DB; Upstash Redis; R2 storage. | Same as Teritory. |

---

## 2. Glossary

| Term | Meaning |
|---|---|
| **Mode** | Top-level marketplace context switched from the top bar (e.g. `motors`). Drives theme, filters, forms. |
| **Category** | Leaf/branch in the category tree under a mode, key format `mode.slug` (e.g. `motors.bike`). |
| **Category schema** | Server-side JSON describing a category's attributes, facets, card slots, form steps. |
| **Listing** | An item/property offered for sale, rent or giveaway. |
| **Public point** | The coordinate shown to others (may be fuzzed). |
| **Fair-price band** | Estimated P25–P75 market range for a listing/segment with a verdict (`GOOD`, `FAIR`, `HIGH`). |
| **Deal** | The negotiation state of a buyer–seller conversation about one listing (`dealStage`). |
| **Agent action** | A write operation requested by an AI client via MCP that needs (or got) user approval. |
| **PAT** | Personal Access Token for MCP/API access created by a user. |
| **Wave** | A batch of parallel work packages in the execution plan. |
| **WP** | Work package — the unit of work assigned to one implementing agent. |

---

## 3. Repository Layout (canonical)

```
sell-ox/
├── AGENTS.md                      Rules for implementing agents (read first)
├── README.md                      Project overview & quick start
├── docs/                          All planning & specification documents
│   └── execution/                 Live execution tracking (status board, handoffs)
├── app/                           Flutter mobile app (package name: sellox)
├── api/                           Fastify REST API + Socket.IO realtime
├── workers/                       BullMQ background job processors
├── mcp/                           MCP server (Streamable HTTP) 
├── admin/                         Next.js admin & moderation console (Phase 3)
├── packages/
│   ├── db/                        Prisma schema, migrations, raw-SQL helpers, seeds
│   ├── contracts/                 Zod schemas (API DTOs, category schemas) + generated openapi.json
│   ├── domain/                    Pure business logic shared by api/workers/mcp
│   ├── intelligence/              IntelligenceProvider interface + Gemini implementation
│   ├── config/                    Shared env parsing (zod), logger, constants
│   └── mcp-stdio/                 stdio bridge for local MCP clients
├── infra/
│   ├── docker/                    docker-compose (postgres+postgis+pgvector, redis, minio)
│   └── render.yaml                Render blueprint
└── tooling/                       eslint/prettier/tsconfig presets, scripts
```

**Local ports:** `api` 4100 · `mcp` 4200 · `admin` 4300 · Postgres 5433 · Redis 6380 · MinIO 9000/9001.

---

## 4. Modes & Category Keys (canonical)

### 4.1 Modes

| Mode key | Display (en) | Display (ml) | Theme primary | MVP | Default radius (km) |
|---|---|---|---|---|---|
| `all` | All Items | എല്ലാം | `#4F46E5` | ✅ | 5 |
| `real_estate` | Real Estate | റിയൽ എസ്റ്റേറ്റ് | `#059669` | ✅ | 10 |
| `motors` | Motors | വാഹനങ്ങൾ | `#DC2626` | ✅ | 15 |
| `gadgets` | Mobiles & Gadgets | മൊബൈൽ & ഗാഡ്ജറ്റുകൾ | `#7C3AED` | ✅ | 5 |
| `appliances` | Home Appliances | ഗൃഹോപകരണങ്ങൾ | `#0891B2` | ✅ | 5 |
| `furniture` | Furniture & Home | ഫർണിച്ചർ | `#B45309` | ✅ | 5 |
| `fashion` | Fashion & Lifestyle | ഫാഷൻ | `#DB2777` | Phase 3 | 5 |
| `hobbies` | Hobbies, Books & Sports | ഹോബികൾ | `#0D9488` | Phase 3 | 10 |
| `pets` | Pets & Supplies | വളർത്തുമൃഗങ്ങൾ | `#D97706` | Phase 3 | 15 |
| `commercial` | Commercial & Industrial | വ്യാവസായികം | `#475569` | Phase 3 | 25 |
| `free` | Free & Giveaway | സൗജന്യം | `#16A34A` | Phase 3 | 3 |

`all` is a virtual mode (no own categories); it aggregates every enabled mode.

### 4.2 MVP categories

| Mode | Category keys |
|---|---|
| `real_estate` | `real_estate.land`, `real_estate.house`, `real_estate.apartment`, `real_estate.villa`, `real_estate.commercial_space`, `real_estate.pg_hostel` |
| `motors` | `motors.car`, `motors.bike`, `motors.scooter`, `motors.commercial_vehicle`, `motors.bicycle`, `motors.spare_parts` |
| `gadgets` | `gadgets.mobile`, `gadgets.tablet`, `gadgets.laptop`, `gadgets.camera`, `gadgets.smartwatch`, `gadgets.audio`, `gadgets.gaming`, `gadgets.accessories` |
| `appliances` | `appliances.refrigerator`, `appliances.washing_machine`, `appliances.air_conditioner`, `appliances.television`, `appliances.microwave`, `appliances.water_purifier`, `appliances.kitchen`, `appliances.other` |
| `furniture` | `furniture.sofa`, `furniture.bed`, `furniture.wardrobe`, `furniture.dining`, `furniture.table_chair`, `furniture.office`, `furniture.decor`, `furniture.other` |

### 4.3 Canonical attribute keys (snake_case, stored in `listings.attributes` JSONB)

| Scope | Attribute keys (type) |
|---|---|
| **real_estate (common)** | `area_value` (number), `area_unit` (enum `cents`,`acres`,`sqft`,`sqm`), `area_sqft_normalized` (number, server-computed), `facing` (enum `N`,`E`,`S`,`W`,`NE`,`NW`,`SE`,`SW`), `road_width_ft` (number), `road_access` (bool), `water_source` (enum `municipal`,`well`,`borewell`,`none`), `electricity` (bool), `ownership` (enum `freehold`,`leasehold`,`cooperative`), `rera_id` (string, optional) |
| real_estate.house / villa / apartment | + `bedrooms` (int), `bathrooms` (int), `built_up_sqft` (number), `furnishing` (enum `unfurnished`,`semi`,`full`), `floors` (int), `floor_no` (int, apartment), `total_floors` (int, apartment), `age_years` (int), `parking_slots` (int) |
| real_estate (when `listingType = RENT`) | + `deposit_inr` (int), `available_from` (date), `tenant_preference` (enum `family`,`bachelors`,`any`) |
| **motors (common)** | `brand` (string), `model` (string), `variant` (string), `year` (int), `km_driven` (int), `fuel` (enum `petrol`,`diesel`,`cng`,`electric`,`hybrid`,`lpg`), `transmission` (enum `manual`,`automatic`), `owners` (int), `registration_state` (string, e.g. `KL`), `insurance_valid_till` (date), `color` (string) |
| motors.car | + `body_type` (enum `hatchback`,`sedan`,`suv`,`muv`,`coupe`,`convertible`,`pickup`) |
| motors.bike / scooter | + `engine_cc` (int) |
| **gadgets (common)** | `brand`, `model` (string), `color` (string), `warranty_till` (date, optional), `bill_available` (bool), `box_available` (bool) |
| gadgets.mobile / tablet | + `storage_gb` (int), `ram_gb` (int), `battery_health_pct` (int 0–100) |
| gadgets.laptop | + `processor` (string), `ram_gb` (int), `storage_gb` (int), `screen_size_in` (number), `battery_health_pct` (int) |
| **appliances (common)** | `brand`, `model` (string), `capacity_value` (number), `capacity_unit` (enum `litres`,`kg`,`ton`,`inch`,`watts`), `energy_star` (int 1–5), `age_years` (int), `warranty_till` (date), `pickup_size` (enum `small`,`medium`,`large`,`xl`) |
| **furniture (common)** | `material` (enum `wood`,`engineered_wood`,`metal`,`plastic`,`fabric`,`leather`,`glass`,`cane`), `length_cm`, `width_cm`, `height_cm` (number), `seating_capacity` (int), `age_years` (int), `assembly_required` (bool), `pickup_size` (enum as above) |

Columns that are **not** attributes (first-class on `listings`): `title`, `description`, `priceInr`, `negotiable`, `listingType`, `condition`, `openToExchange`, location fields.

---

## 5. Canonical Enums

```text
UserRole            = USER | MODERATOR | ADMIN
UserStatus          = ACTIVE | SUSPENDED | DELETED
AuthProvider        = PHONE | GOOGLE
VerificationType    = PHONE | EMAIL | GOVT_ID
VerificationStatus  = PENDING | VERIFIED | REJECTED
Language            = en | ml

ListingType         = SALE | RENT | GIVEAWAY
ListingStatus       = DRAFT | PENDING_REVIEW | ACTIVE | RESERVED | SOLD | EXPIRED | REMOVED | REJECTED
ItemCondition       = NEW | LIKE_NEW | GOOD | FAIR | FOR_PARTS        (null for real_estate)
LocationPrecision   = EXACT | APPROXIMATE
MediaType           = IMAGE | VIDEO
MediaStatus         = UPLOADING | PROCESSING | READY | FAILED | REJECTED
PriceVerdict        = GOOD | FAIR | HIGH | UNKNOWN

ConversationStatus  = OPEN | ARCHIVED | BLOCKED
DealStage           = ENQUIRY | NEGOTIATING | AGREED | VISIT_SCHEDULED | COMPLETED | CANCELLED
MessageType         = TEXT | IMAGE | OFFER | VISIT | SYSTEM
OfferStatus         = PENDING | COUNTERED | ACCEPTED | DECLINED | WITHDRAWN | EXPIRED
VisitStatus         = PROPOSED | CONFIRMED | RESCHEDULED | CANCELLED | COMPLETED | NO_SHOW

AlertFrequency      = INSTANT | DAILY | WEEKLY | OFF
NotificationType    = NEW_MATCH | PRICE_DROP | NEW_MESSAGE | OFFER_RECEIVED | OFFER_UPDATED |
                      VISIT_REQUESTED | VISIT_UPDATED | VISIT_REMINDER | LISTING_EXPIRING |
                      LISTING_EXPIRED | LISTING_APPROVED | LISTING_REJECTED | LISTING_SOLD_WATCHED |
                      AGENT_ACTION_PENDING | AGENT_ACTION_RESULT | REVIEW_RECEIVED |
                      SAFETY_ALERT | SYSTEM

ReportTargetType    = LISTING | USER | MESSAGE
ReportReason        = SCAM | PROHIBITED_ITEM | WRONG_CATEGORY | DUPLICATE | MISLEADING |
                      OFFENSIVE | ALREADY_SOLD | OTHER
ReportStatus        = OPEN | IN_REVIEW | ACTIONED | DISMISSED
RiskSignalType      = DUPLICATE_PHOTO | PRICE_ANOMALY | NEW_ACCOUNT | RELIST_SPAM |
                      PROHIBITED_CONTENT | CHAT_ADVANCE_PAYMENT | CHAT_PAYMENT_QR |
                      CHAT_OFF_PLATFORM_LINK | CHAT_OTP_REQUEST | MASS_MESSAGING
RiskLevel           = LOW | MEDIUM | HIGH
ModerationActionType= APPROVE | REJECT | REMOVE | RESTORE | WARN_USER | SUSPEND_USER | UNSUSPEND_USER

McpScope            = listings:read | market:read | account:read | listings:write |
                      alerts:write | offers:write | chats:read | chats:write
AgentActionStatus   = PENDING | APPROVED | REJECTED | EXECUTING | EXECUTED | FAILED | EXPIRED
AgentActionKind     = PUBLISH_LISTING | UPDATE_LISTING | MARK_SOLD | RENEW_LISTING |
                      SEND_OFFER | ASK_QUESTION | SEND_MESSAGE
TokenKind           = PAT | OAUTH_ACCESS
AiJobType           = LISTING_DRAFT | NL_QUERY_PARSE | IMAGE_EMBED | TEXT_EMBED
AiJobStatus         = QUEUED | RUNNING | SUCCEEDED | FAILED
BoostPlan           = BOOST_3D | BOOST_7D | TOP_7D            (Phase 2)
```

Dart enums mirror these names in `lowerCamelCase` values with `@JsonValue('UPPER_CASE')` mapping.

---

## 6. Canonical Entities (Prisma model names → table names)

| Model | Table | Purpose |
|---|---|---|
| `User` | `users` | Account, profile, trust counters |
| `AuthIdentity` | `auth_identities` | Phone / Google identities per user |
| `OtpChallenge` | `otp_challenges` | Hashed OTP codes, attempts, expiry |
| `RefreshToken` | `refresh_tokens` | Rotating refresh tokens (hashed, family id) |
| `Device` | `devices` | Push tokens (FCM/APNs), platform, locale |
| `Verification` | `verifications` | Phone/email/ID verification records |
| `Mode` | `modes` | Mode config (key, names, theme, order, enabled) |
| `Category` | `categories` | Category tree + schema JSON + version |
| `Locality` | `localities` | Gazetteer of place names (en/ml/aliases) with geometry for NL & search |
| `Listing` | `listings` | Core listing incl. `location` (private) and `public_location` geography, `boundary` polygon |
| `ListingMedia` | `listing_media` | Photos/videos, variants, pHash, takenInApp |
| `ListingEmbedding` | `listing_embeddings` | `text_vec vector(768)`, `image_vec vector(768)` |
| `ListingPriceHistory` | `listing_price_history` | Price changes |
| `ListingStatsDaily` | `listing_stats_daily` | Views, saves, chats per day |
| `ListingQuestion` | `listing_questions` | Public Q&A (question + answer) |
| `Watch` | `watches` | Watchlist with price at watch time |
| `SavedSearch` | `saved_searches` | Filters + area (polygon or centre/radius) + alert frequency |
| `SavedSearchMatch` | `saved_search_matches` | Dedup of notified matches |
| `Conversation` | `conversations` | Buyer–seller thread per listing, `dealStage` |
| `Message` | `messages` | Text/image/offer/visit/system messages, risk flags |
| `Offer` | `offers` | Structured offers & counters |
| `Visit` | `visits` | Scheduled visits/meet-ups |
| `SafeMeetSpot` | `safe_meet_spots` | Curated public meet locations |
| `Review` | `reviews` | Post-deal ratings |
| `Block` | `blocks` | User blocks |
| `Report` | `reports` | User reports |
| `RiskSignal` | `risk_signals` | Detected risk signals per listing/user/message |
| `ModerationAction` | `moderation_actions` | Moderator decisions (audit) |
| `Notification` | `notifications` | In-app notifications |
| `ApiToken` | `api_tokens` | PATs + OAuth access tokens (hashed), scopes, quota tier |
| `McpClient` | `mcp_clients` | Registered OAuth clients (incl. dynamic registration) |
| `OAuthAuthorizationCode` | `oauth_authorization_codes` | PKCE auth codes (Phase 2) |
| `AgentAction` | `agent_actions` | Approval-gated AI actions |
| `McpAuditLog` | `mcp_audit_logs` | Every MCP tool call |
| `AiJob` | `ai_jobs` | Async AI jobs (listing drafts, embeddings) |
| `Boost` | `boosts` | Paid promotions (Phase 2) |

Naming: Prisma models `PascalCase`, fields `camelCase`, mapped to `snake_case` columns/tables via `@map` / `@@map`.

---

## 7. API Surface (canonical route groups, `/v1`)

| Group | Endpoints (method path) |
|---|---|
| Health | `GET /health`, `GET /v1/meta/version` |
| Auth | `POST /v1/auth/otp/request`, `POST /v1/auth/otp/verify`, `POST /v1/auth/google`, `POST /v1/auth/refresh`, `POST /v1/auth/logout` |
| Me | `GET /v1/me`, `PATCH /v1/me`, `DELETE /v1/me`, `POST /v1/me/devices`, `DELETE /v1/me/devices/:id`, `GET /v1/me/listings`, `GET /v1/me/stats` |
| Config | `GET /v1/modes`, `GET /v1/categories`, `GET /v1/categories/:key/schema`, `GET /v1/localities/search?q=` |
| Listings | `POST /v1/listings` (create draft), `GET /v1/listings/:id`, `PATCH /v1/listings/:id`, `POST /v1/listings/:id/publish`, `POST /v1/listings/:id/mark-sold`, `POST /v1/listings/:id/reserve`, `POST /v1/listings/:id/renew`, `DELETE /v1/listings/:id`, `GET /v1/listings/:id/similar`, `GET /v1/listings/:id/price-history`, `GET /v1/listings/:id/price-insight`, `POST /v1/listings/:id/view` |
| Media | `POST /v1/media/upload-url`, `POST /v1/media/:id/complete`, `DELETE /v1/media/:id`, `PATCH /v1/listings/:id/media/order` |
| Search & Map | `GET /v1/search` (structured), `POST /v1/search/parse` (NL → filters), `POST /v1/search/image`, `GET /v1/map/listings` (viewport, clustered), `GET /v1/map/heatmap` |
| Q&A | `GET /v1/listings/:id/questions`, `POST /v1/listings/:id/questions`, `POST /v1/questions/:id/answer` |
| Watchlist | `GET /v1/watchlist`, `PUT /v1/watchlist/:listingId`, `DELETE /v1/watchlist/:listingId` |
| Saved searches | `GET /v1/saved-searches`, `POST /v1/saved-searches`, `PATCH /v1/saved-searches/:id`, `DELETE /v1/saved-searches/:id` |
| Conversations | `GET /v1/conversations`, `POST /v1/conversations` (start for listing), `GET /v1/conversations/:id`, `GET /v1/conversations/:id/messages`, `POST /v1/conversations/:id/messages`, `POST /v1/conversations/:id/read`, `POST /v1/conversations/:id/archive`, `POST /v1/conversations/:id/call` (masked call session) |
| Offers | `POST /v1/conversations/:id/offers`, `POST /v1/offers/:id/accept`, `POST /v1/offers/:id/decline`, `POST /v1/offers/:id/counter`, `POST /v1/offers/:id/withdraw` |
| Visits | `POST /v1/conversations/:id/visits`, `POST /v1/visits/:id/confirm`, `POST /v1/visits/:id/reschedule`, `POST /v1/visits/:id/cancel`, `POST /v1/visits/:id/complete`, `GET /v1/safe-meet-spots?lat=&lng=` |
| Reviews | `POST /v1/conversations/:id/review`, `GET /v1/users/:id/reviews` |
| Users (public) | `GET /v1/users/:id`, `GET /v1/users/:id/listings`, `POST /v1/users/:id/block`, `DELETE /v1/users/:id/block` |
| Reports | `POST /v1/reports` |
| Notifications | `GET /v1/notifications`, `POST /v1/notifications/read`, `GET /v1/notifications/unread-count` |
| Intelligence | `POST /v1/intel/price-estimate`, `GET /v1/intel/market-stats`, `GET /v1/intel/price-trend` |
| AI | `POST /v1/ai/listing-draft`, `GET /v1/ai/jobs/:id` |
| Agent actions | `GET /v1/agent-actions`, `GET /v1/agent-actions/:id`, `POST /v1/agent-actions/:id/approve`, `POST /v1/agent-actions/:id/reject` |
| AI connect | `GET /v1/me/api-tokens`, `POST /v1/me/api-tokens`, `DELETE /v1/me/api-tokens/:id`, `GET /v1/me/mcp-activity`, `GET /v1/me/mcp-clients`, `DELETE /v1/me/mcp-clients/:id` |
| Boosts (P2) | `GET /v1/boost-plans`, `POST /v1/listings/:id/boost`, `POST /v1/payments/webhook` |
| Admin (P3) | `/v1/admin/*` — moderation queue, reports, risk signals, users, categories, MCP usage |

---

## 8. API Conventions

**Success envelope**
```json
{ "data": { }, "meta": { "nextCursor": "eyJ...", "hasMore": true } }
```
**Error envelope**
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Human readable", "details": [ ], "requestId": "req_01J..." } }
```

| Error code | HTTP |
|---|---|
| `VALIDATION_ERROR` | 400 |
| `UNAUTHORIZED` | 401 |
| `TOKEN_EXPIRED` | 401 |
| `FORBIDDEN` | 403 |
| `INSUFFICIENT_SCOPE` | 403 |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `LISTING_NOT_EDITABLE` | 409 |
| `INVALID_STATE_TRANSITION` | 409 |
| `OFFER_NOT_ALLOWED` | 409 |
| `APPROVAL_REQUIRED` | 202 (MCP/agent flows return pending action) |
| `PAYLOAD_TOO_LARGE` | 413 |
| `UNSUPPORTED_MEDIA_TYPE` | 415 |
| `RATE_LIMITED` | 429 |
| `QUOTA_EXCEEDED` | 429 |
| `OTP_INVALID` / `OTP_EXPIRED` / `OTP_TOO_MANY_ATTEMPTS` | 400 / 400 / 429 |
| `UPSTREAM_UNAVAILABLE` | 503 |
| `INTERNAL_ERROR` | 500 |

- **Pagination:** `?limit=` (default 20, max 50) + `?cursor=` (opaque base64). Response `meta.nextCursor`, `meta.hasMore`.
- **Filters on search:** `mode`, `category`, `listingType`, `priceMin`, `priceMax`, `condition[]`, `lat`, `lng`, `radiusKm`, `bbox` (`minLng,minLat,maxLng,maxLat`), `polygon` (encoded polyline), `sort` (`relevance`,`nearest`,`newest`,`price_asc`,`price_desc`,`best_value`), `q`, plus attribute filters as `attr.<key>=` (exact/enum, comma-separated for multiple), `attr.<key>.min=`, `attr.<key>.max=`.
- **Headers:** `Authorization: Bearer <access>`, `Accept-Language: en|ml`, `X-Request-Id` (echoed), `X-Client: sellox-app/<version>`.
- **Idempotency:** `Idempotency-Key` header supported on `POST /v1/listings`, `POST .../messages`, `POST .../offers`, `POST /v1/media/upload-url`.
- **Rate limit headers:** `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`.

---

## 9. Realtime (Socket.IO namespace `/rt`)

- Auth: `auth: { token: <access JWT> }` in handshake.
- Rooms: `user:{userId}`, `conversation:{conversationId}`.

| Event (server → client) | Payload |
|---|---|
| `message:new` | `{ conversationId, message }` |
| `message:read` | `{ conversationId, userId, lastReadMessageId }` |
| `typing` | `{ conversationId, userId, isTyping }` |
| `offer:updated` | `{ conversationId, offer }` |
| `visit:updated` | `{ conversationId, visit }` |
| `conversation:updated` | `{ conversation }` |
| `notification:new` | `{ notification }` |
| `agent_action:new` | `{ agentAction }` |
| `agent_action:updated` | `{ agentAction }` |
| `listing:status_changed` | `{ listingId, status }` |

| Event (client → server) | Payload |
|---|---|
| `conversation:join` / `conversation:leave` | `{ conversationId }` |
| `typing` | `{ conversationId, isTyping }` |

Writes (sending messages/offers) go through **REST**, not sockets.

---

## 10. Background Queues (BullMQ, canonical names)

| Queue | Producer | Job |
|---|---|---|
| `media.process` | media complete | Resize variants (thumb 320, card 720, full 1600, WebP), strip EXIF (keep capture time), pHash |
| `listing.embed` | publish/update | Text + image embeddings into `listing_embeddings` |
| `listing.risk_scan` | publish/update, media ready | Duplicate photo, price anomaly, prohibited content |
| `listing.expire` | scheduler (hourly) | Expire listings past `expiresAt`; send expiring reminders 3 days before |
| `alerts.match` | listing ACTIVE | Match against saved searches (INSTANT) |
| `alerts.digest` | scheduler (daily 08:00 IST, weekly Mon) | Digest notifications |
| `notifications.push` | any notification | Push via FCM |
| `ai.listing_draft` | `POST /v1/ai/listing-draft` | Vision + LLM draft |
| `intel.aggregate` | scheduler (nightly) | Segment price stats, heatmap tiles |
| `agent_actions.expire` | scheduler (15 min) | Expire PENDING actions older than 24h |
| `chat.risk_scan` | new message | Scam pattern detection → warnings |

---

## 11. MCP (canonical names)

- Endpoint: `POST/GET {MCP_PUBLIC_BASE_URL}/mcp` (Streamable HTTP). Local: `http://localhost:4200/mcp`.
- Server name: `sellox`, version follows `mcp/package.json`.

**Tools:** `get_modes`, `get_category_schema`, `search_listings`, `search_listings_nl`, `nearby_listings`, `search_in_area`, `get_listing`, `get_listings_batch`, `compare_listings`, `get_price_history`, `get_seller_profile`, `find_similar`, `export_results`, `estimate_price`, `market_stats`, `price_trend`, `area_heatmap`, `assess_listing_risk`, `rank_best_value`, `list_my_listings`, `create_listing_draft`, `publish_listing`, `update_listing`, `mark_sold`, `renew_listing`, `save_search`, `list_saved_searches`, `watch_listing`, `send_offer`, `ask_seller_question`, `get_conversations`, `get_messages`, `get_action_status`.

**Resources:** `sellox://listing/{id}`, `sellox://category/{key}/schema`, `sellox://me/saved-searches`, `sellox://me/listings`.

**Prompts:** `find_best_deal`, `evaluate_used_vehicle`, `evaluate_property`, `draft_my_listing`, `weekly_market_report`.

**Tool → scope mapping:** read discovery/analysis tools → `listings:read` / `market:read` (anonymous allowed with low limits); `list_my_listings` → `account:read`; `create_listing_draft`, `publish_listing`, `update_listing`, `mark_sold`, `renew_listing` → `listings:write`; `save_search`, `list_saved_searches`, `watch_listing` → `alerts:write`; `send_offer` → `offers:write`; `ask_seller_question` → `chats:write`; `get_conversations`, `get_messages` → `chats:read`; `get_action_status` → any authenticated scope.

**Approval-gated tools:** `publish_listing`, `update_listing`, `mark_sold`, `renew_listing`, `send_offer`, `ask_seller_question`.

---

## 12. Flutter App (canonical identifiers)

- Package: `sellox`; app id: `app.sellox.android` / `app.sellox.ios` (to confirm).
- Routes (go_router): `/onboarding`, `/login`, `/explore`, `/browse`, `/search`, `/listing/:id`, `/listing/:id/gallery`, `/compare`, `/sell`, `/sell/draft/:id`, `/deals`, `/deals/:conversationId`, `/inbox/agent-actions`, `/me`, `/me/listings`, `/me/saved`, `/me/alerts`, `/me/ai`, `/me/settings`, `/me/verification`, `/seller/:id`, `/notifications`.
- Bottom tabs (StatefulShellRoute branches): `explore`, `browse`, `sell`, `deals`, `me`.
- Feature folders: `lib/features/{auth,onboarding,explore,browse,search,listing,compare,sell,deals,agent_actions,me,saved,alerts,ai_connect,settings,seller,notifications}`.
- Core: `lib/core/{api,auth,config,mode,theme,router,location,realtime,storage,l10n,widgets,utils}`.

---

## 13. Environment Variables (canonical)

| Variable | Used by | Notes |
|---|---|---|
| `NODE_ENV` | all | `development` / `test` / `production` |
| `DATABASE_URL` | api, workers, mcp | Pooled Neon URL |
| `DIRECT_URL` | packages/db | Direct URL for migrations |
| `REDIS_URL` | api, workers, mcp | |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_PEPPER` | api, mcp | |
| `OTP_PROVIDER` | api | `console` (dev) / `msg91` / `twilio` |
| `OTP_PROVIDER_API_KEY` | api | |
| `GOOGLE_OAUTH_CLIENT_IDS` | api | Comma-separated (android, ios, web) |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | api, workers | |
| `CDN_BASE_URL` | api, workers | Public media base |
| `AI_PROVIDER` | packages/intelligence | `gemini` (default) / `mock` |
| `GEMINI_API_KEY` | packages/intelligence | |
| `EMBEDDING_DIM` | db, intelligence | `768` |
| `MAP_TILE_URL`, `MAP_TILE_ATTRIBUTION` | app (via `/v1/meta/version` config), admin | |
| `ROUTING_BASE_URL` | api | OSRM/Valhalla |
| `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` | workers | |
| `MASKED_CALL_PROVIDER`, `MASKED_CALL_API_KEY` | api | Phase 2 |
| `MCP_PUBLIC_BASE_URL` | mcp | e.g. `https://mcp.sellox.app` |
| `API_INTERNAL_BASE_URL` | mcp | API base for internal calls |
| `MCP_INTERNAL_SERVICE_TOKEN` | mcp, api | Service-to-service auth |
| `OAUTH_ISSUER` | api, mcp | Phase 2 |
| `PAYMENT_PROVIDER`, `PAYMENT_KEY_ID`, `PAYMENT_KEY_SECRET`, `PAYMENT_WEBHOOK_SECRET` | api | Phase 2 |
| `SENTRY_DSN` | all | |
| `LOG_LEVEL` | all | `info` default |

App build-time (`--dart-define`): `API_BASE_URL`, `RT_BASE_URL`, `MCP_PUBLIC_BASE_URL`, `ENV`.

---

## 14. Quotas & Limits (defaults)

| Limit | Value |
|---|---|
| Photos per listing | 1–15 (images ≤ 15 MB each before processing) |
| Video per listing | 1 (≤ 60 s, ≤ 100 MB), Phase 2 |
| Active listings per user (free) | 20 (Pro: 200) |
| Listing validity | 30 days (real estate 60 days), renewable |
| New-account posting limit | 3 listings in first 24 h |
| Messages | 60/min per user; new conversations 20/day for accounts < 7 days old |
| REST rate limit (authenticated) | 120 req/min per user; anonymous 60 req/min per IP |
| MCP anonymous | 5 tool calls/hour per IP, export disabled |
| MCP free (PAT/OAuth) | 50 tool calls/day, export ≤ 100 rows/call, 2,000 rows/day |
| MCP pro | 200 tool calls/day, export ≤ 1,000 rows/call, 20,000 rows/day |
| Agent action expiry | 24 h |
| Offer expiry | 48 h |
| OTP | 6 digits, 5 min TTL, 5 attempts, 3 requests / 15 min per phone |

---

## 15. Amendment Process

1. Any agent that needs a new/changed canonical identifier writes it in its document under **"Proposed Contract Changes"** — it must not silently invent conflicting names.
2. The Lead/Architect agent reviews and updates this file, bumps the version, and records it in the changelog below.
3. Dependent work packages are notified via `docs/execution/STATUS.md`.

### Changelog

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-13 | Initial canonical contract; defaults for INITIAL_PLAN §17 decisions. |
| 1.1 | 2026-12-13 | Pre-`W0` Architect ratification (`DEC-001` in `docs/execution/DECISIONS.md`): adopted `full_1440.webp` (`REC-01`), Saved Search quota `25 Free / 100 Pro` (`REC-02`), `/v1/verification/*` + `GET /v1/me/verifications` (`REC-03`), `sellox.app` + `app.sellox.android` / `app.sellox.ios` (`REC-04`), `ListingStatus.PAUSED` + `POST /v1/listings/:id/pause` (`REC-05`), canonical `packages/contracts/openapi.json` (`REC-06`), env-parameterized local Docker host ports (`SELLOX_PG_PORT`, `SELLOX_REDIS_PORT`, `SELLOX_MINIO_PORT`), and approved `PCC-*` extensions across specs `01`–`14`. |
| 1.2 | 2027-01-02 | `§14`: MCP daily tool calls are now 50 for free accounts (was 600) and 200 for Pro accounts and verified dealers (was 10,000). Export limits are unchanged. Product owner decision `DEC-004`. |
| 1.3 | 2027-01-02 | `§14`: MCP calls without signing in are now 5 an hour per IP (was 30), and a free account can export 100 rows a call (was 200). Pro accounts and verified dealers stay at 1,000. Product owner decision `DEC-005`. |
