# 09 — Page Specifications: Transact, Account & Admin

> **Status:** Implementation-Ready Specification v1.0  
> **Date:** December 13, 2026  
> **Package Scope:** `app/` (Flutter mobile features: `sell`, `deals`, `agent_actions`, `me`, `saved`, `alerts`, `ai_connect`, `verification`, `settings`), `admin/` (Phase 3 Next.js 15 console), `api/` (`/v1/*`), `workers/` (BullMQ)  
> **Canonical Contract:** [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) — **wins on any conflict**. Routes (`§12`), REST endpoints (`§7`), Socket.IO events (`§9`), MCP tools/scopes (`§11`), enums (`§5`), and quotas/limits (`§14`) strictly conform to `00`.  
> **Companion Specs:** [01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md) · [02_SYSTEM_ARCHITECTURE.md](./02_SYSTEM_ARCHITECTURE.md) · [03_DATABASE_DESIGN.md](./03_DATABASE_DESIGN.md) · [04_BACKEND_API_SPEC.md](./04_BACKEND_API_SPEC.md) · [05_MCP_SERVER_SPEC.md](./05_MCP_SERVER_SPEC.md) · [06_UI_DESIGN_SYSTEM.md](./06_UI_DESIGN_SYSTEM.md) · [07_FLUTTER_APP_ARCHITECTURE.md](./07_FLUTTER_APP_ARCHITECTURE.md) · [10_DOMAIN_LIFECYCLES.md](./10_DOMAIN_LIFECYCLES.md)

---

## Table of Contents

- [0. Cross-Cutting Screen Architecture & Contract Reconciliation](#0-cross-cutting-screen-architecture--contract-reconciliation)
- [1. Sell / Edit Listing Wizard (`/sell`, `/sell/draft/:id`)](#1-sell--edit-listing-wizard-sell-selldraftid)
- [2. Deals Hub / Conversations List (`/deals`)](#2-deals-hub--conversations-list-deals)
- [3. Chat Thread & Deal Workspace (`/deals/:conversationId`)](#3-chat-thread--deal-workspace-dealsconversationid)
- [4. Agent Action Inbox (`/inbox/agent-actions`, alias `/deals/agent-actions`)](#4-agent-action-inbox-inboxagent-actions-alias-dealsagent-actions)
- [5. Me / Profile Hub (`/me`)](#5-me--profile-hub-me)
- [6. My Listings & Seller Dashboard (`/me/listings`)](#6-my-listings--seller-dashboard-melistings)
- [7. Saved / Watchlist (`/me/saved`)](#7-saved--watchlist-mesaved)
- [8. Saved Searches & Alerts (`/me/alerts`)](#8-saved-searches--alerts-mealerts)
- [9. Connect Your AI (`/me/ai`, alias `/me/connect-ai`)](#9-connect-your-ai-meai-alias-meconnect-ai)
- [10. Verification Centre (`/me/verification`)](#10-verification-centre-meverification)
- [11. Settings (`/me/settings`)](#11-settings-mesettings)
- [12. Admin & Moderation Console (`admin/` Next.js P3 + P1 Moderator API View)](#12-admin--moderation-console-admin-nextjs-p3--p1-moderator-api-view)
- [13. Proposed Contract Changes](#13-proposed-contract-changes)

---

## 0. Cross-Cutting Screen Architecture & Contract Reconciliation

### 0.1 Master Page Inventory (12 Transact, Account & Admin Screens)

| # | Screen | Canonical Route (`00 §12` / `02 §2`) | Redirect Aliases (`07 §4.2`) | Phase | Auth / Role Gate | Primary Feature Module |
|---:|---|---|---|---|---|---|
| 1 | **Sell / Edit Listing Wizard** | `/sell`, `/sell/draft/:id` | `sellox://sell/draft/:id` | P1 (Manual) · P2 (AI Draft, Price Advice, Boost, Video) | Auth + `phoneVerified == true` | `app/lib/features/sell/` |
| 2 | **Deals Hub / Conversations** | `/deals` | `?role=all\|buyer\|seller` | P1 (Chats) · P2 (Offers, Agent Banner) · P3 (Visits) | Auth (`USER`) | `app/lib/features/deals/` |
| 3 | **Chat Thread & Deal Workspace** | `/deals/:conversationId` | `sellox://deals/:conversationId` | P1 (Chat) · P2 (Offers, Calls, Risk) · P3 (Visits, Review) | Auth + Participant | `app/lib/features/deals/` |
| 4 | **Agent Action Inbox** | `/inbox/agent-actions` | `/deals/agent-actions` → `/inbox/agent-actions` | P2 (HITL Queue) · P3 (Per-client policy tags) | Auth (`USER`) | `app/lib/features/agent_actions/` |
| 5 | **Me / Profile Hub** | `/me` | — | P1 (Hub) · P2 (AI/Agent badges) · P3 (`GOVT_ID`, Reviews) | Guest teaser → Auth | `app/lib/features/me/` |
| 6 | **My Listings & Seller Dashboard** | `/me/listings` | `sellox://me/listings?status=` | P1 (Inventory) · P2 (Price Hints, Boosts) · P3 (Funnel, Pro) | Auth (`USER`) | `app/lib/features/me/` |
| 7 | **Saved / Watchlist** | `/me/saved` | `sellox://me/saved` | P1 (Watchlist, Compare) · P2 (Price-drop push) | Auth (`USER`) | `app/lib/features/saved/` |
| 8 | **Saved Searches & Alerts** | `/me/alerts` | — | P1 (Radius, Instant/Daily) · P2 (Polygon, Weekly) | Auth (`USER`) | `app/lib/features/alerts/` |
| 9 | **Connect Your AI** | `/me/ai` | `/me/connect-ai` → `/me/ai` | P1 (PAT, Configs, Audit) · P2 (OAuth, Write Scopes) · P3 (Policies) | Auth (`USER`) | `app/lib/features/ai_connect/` |
| 10 | **Verification Centre** | `/me/verification` | `?requiredFor=sell&from=` | P1 (Phone, Email OTP) · P3 (`GOVT_ID`, Dealer GST) | Auth (`USER`) | `app/lib/features/verification/` |
| 11 | **Settings** | `/me/settings` | — | P1 (Locale, Theme, Blocks, Export, Delete) · P2 (Quiet Hours) | Public (Prefs/Legal) / Auth | `app/lib/features/settings/` |
| 12 | **Admin & Moderation Console** | `admin/` (`:4300`, `https://admin.sellox.app`) | `/v1/admin/*` API (P1) | P1 (Moderator API) · P3 (Next.js 15 App Router UI) | Auth + `MODERATOR \| ADMIN` | `admin/src/app/` |

### 0.2 Canonical Route & Endpoint Reconciliations

To guarantee zero drift between product shorthand and the canonical backend/app contracts (`00 §7`, `04 §2.0`, `07 §4.2`):

| Informal / Prompt Name | Canonical Identifier (`00` / `04` / `07`) | Client Handling |
|---|---|---|
| `/deals/agent-actions` | `/inbox/agent-actions` (`sellox://inbox/agent-actions`) | `GoRouter` registers `/deals/agent-actions` as a redirect alias to `/inbox/agent-actions`. |
| `/me/connect-ai` | `/me/ai` (`sellox://me/ai`) | `GoRouter` registers `/me/connect-ai` as a redirect alias to `/me/ai`. |
| `POST /v1/media/presign` | `POST /v1/media/upload-url` + `POST /v1/media/:id/complete` | `PresignedUploadManager` calls `/v1/media/upload-url` and `/v1/media/:id/complete`. |
| `GET /v1/mcp/audit` | `GET /v1/me/mcp-activity` (`GET /v1/me/mcp-status`) | `ai_connect` repository calls `/v1/me/mcp-activity` and `/v1/me/mcp-status`. |

### 0.3 Universal Client Invariants Across Pages 1–11

1. **Mode Continuity vs. Isolation (`07 §3.2`):** Switching `activeModeProvider` re-tints `SxModeTheme` across navigation bars, buttons, and status chips in `< 280 ms` (`AnimatedTheme`), **never** discards an open `sellDraftControllerProvider(draftId)`, active `chatThreadControllerProvider(conversationId)`, or `dealsInboxProvider` state.
2. **Whole-Rupee & IST Formatting (`00 D-21`, `D-23`):** All prices are `int` INR rendered via `SxInrFormatter` (`₹1,20,000`, `₹42.5 L`, `Free` / `സൗജന്യം`); all UTC ISO timestamps convert to `Asia/Kolkata` (`IST`).
3. **Bilingual (`en`/`ml`) & WCAG 2.1 AA (`06 §3`, `§8`):** Minimum `48×48 dp` hit areas, `1.38–1.55` Malayalam line-heights, `Wrap` / `IntrinsicHeight` over fixed text box heights, `2.0x` font-scale button stacking, and icon-paired semantic colors.
4. **Auth & Error Pipeline (`07 §5.2`):** All mutations pass `RequestIdInterceptor`, `LocaleAndPlatformInterceptor`, `AuthBearerInterceptor`, single-flight `QueuedTokenRefreshInterceptor`, `IdempotencyKeyInterceptor` (UUID v4 preserved across retries), and `ApiErrorMapperInterceptor` mapping all `00 §8` `ErrorCode`s to localized `AppFailure` banners.

---

## 1. Sell / Edit Listing Wizard (`/sell`, `/sell/draft/:id`)

### 1.1 Route & Phase

- **Canonical Routes (`00 §12`):** `/sell` (`?mode=&category=`, presented on `_rootNavigatorKey` above `SxBottomNav` per `07 §4.1`) and `/sell/draft/:id` (`sellox://sell/draft/:id`).
- **Phase Rollout:**
  - **Phase 1 (MVP):** 5-step schema-driven wizard, presigned R2/MinIO photo upload (`1–15` images `<= 15 MB`), in-app camera provenance (`takenInApp`), local `400 ms` debounced draft auto-save + `PATCH /v1/listings/:id`, GPS/manual location picker + `APPROXIMATE`/`EXACT` precision, Real-Estate polygon boundary drawer (`cents`/`sq ft` preview), Phase 1 Thiruvananthapuram boundary guard, publish quotas (`20` Free / `3` in first 24h for new accounts), duplicate-from-existing draft support.
  - **Phase 2:** Photo-to-AI Draft (`POST /v1/ai/listing-draft` + `GET /v1/ai/jobs/:id` with animated prefill diff), Voice description (`en`/`ml`), Fair-Price Advice preview (`POST /v1/intel/price-estimate`), pre-publish photo quality/anomaly warnings (`acceptWarnings`), 1 video (`<= 60 s`, `<= 100 MB`), and post-publish optional Boost upsell (`BOOST_3D`, `BOOST_7D`, `TOP_7D`).
  - **Phase 3:** Pro dealer 200-listing quota & batch draft review queue.

### 1.2 Entry / Exit

- **Entry Points:**
  1. Center `+ Sell` FAB in `SxBottomNav` (intercepted before branch switch per `07 §4.1`).
  2. `"Resume Draft"`, `"Edit"`, or `"Duplicate"` actions in `/me/listings`.
  3. `"Edit in Sell-Ox"` link returned by MCP `create_listing_draft` (`sellox://sell/draft/:id`).
  4. `"Sell similar"` CTA on `/listing/:id` (optional future shortcut).
- **Pre-Entry Guards (`appRedirectGuard`, `07 §4.3`):**
  1. Guest user → redirected to `/login?from=%2Fsell`.
  2. Google-authenticated user with `hasVerifiedPhone == false` → redirected to `/me/verification?requiredFor=sell&from=%2Fsell` (must verify `PHONE` OTP before drafting/publishing).
  3. `UserStatus.SUSPENDED` → locked to `/suspended`.
- **Exit Points:**
  - `PopScope` on hardware/app-bar back: if unsaved local changes or incomplete draft exist, opens `SxConfirmationSheet` with `"Save Draft & Exit"` (persists locally + fires best-effort `PATCH /v1/listings/:id`) or `"Discard Draft"` (if never created on server or user confirms delete).
  - Publish Success → Post-Publish Celebration sheet → `"View Listing"` (`/listing/:id`), `"Go to My Listings"` (`/me/listings`), or `"Boost Listing"` (Razorpay checkout webview/intent, P2).

### 1.3 Component & Provider Tree

```text
SellWizardScreen (ConsumerStatefulWidget — Root Navigator, PopScope)
├── SellWizardAppBar ("Sell in {Mode}" / "Edit {publicCode}", Step Progress 1..5, [Save Draft])
├── SxOfflineBanner (visible when offline; shows "Draft saved locally — will sync online")
├── RejectedNoticeBanner (visible only when editing a REJECTED listing; shows moderation reason)
├── PageView / IndexedStepBody (Non-swipeable programmatic steps 1..5)
│   ├── Step 1: SellMediaAndAiStep
│   │   ├── SxMediaPickerGrid (Camera `takenInApp: true`, Gallery, P2 Video <=60s/100MB, Drag Reorder)
│   │   ├── AiDraftTriggerCard (P2: "Auto-fill details from photos" + Voice Note mic en/ml)
│   │   └── AiPrefillDiffSheet / Banner (animated category/title/attribute diff + "Apply All" / per-field accept)
│   ├── Step 2: SellModeAndAttributesStep
│   │   ├── ModeAndCategorySelector (locked if status != DRAFT && != REJECTED)
│   │   ├── ListingTypeSegmentedRow (SALE | RENT [real_estate only in P1] | GIVEAWAY [price=0])
│   │   ├── ItemConditionChips (hidden & null for real_estate.*)
│   │   ├── Title & Description Fields (+ P2 Voice Dictation en/ml)
│   │   └── DynamicSchemaStepList -> SxSchemaFormField[] (driven by CategorySchemaDto.sellSteps)
│   ├── Step 3: SellLocationAndBoundaryStep
│   │   ├── SxLocationPickerMap (Center pin crosshair, GPS FAB, GET /v1/localities/search)
│   │   ├── ServiceBoundaryWarningBanner (blocked outside Thiruvananthapuram in P1)
│   │   ├── LocationPrecisionSelector (APPROXIMATE 250-600m [Recommended] vs EXACT warning)
│   │   └── SxBoundaryDrawerCanvas (real_estate.* where supportsBoundary == true; vertex editor + area badge)
│   ├── Step 4: SellPriceAndAdviceStep
│   │   ├── SxPriceInputInr (whole INR, Indian grouping, lakh/crore helper, missing-zero alert)
│   │   ├── NegotiableToggle & OpenToExchangeToggle
│   │   └── SxFairPriceGauge (P2, variant: sellerGuidance -> Sell faster / Balanced / Maximise chips)
│   └── Step 5: SellReviewAndPublishStep
│       ├── PreviewCard (ListingCard + MiniMap privacy/boundary preview)
│       ├── PublishReadinessChecklist (Photos >=1 READY, Required Attrs, Service Boundary, Quota)
│       ├── PrePublishQualityTips (P2: blurry/low-light/low-count advisories + acceptWarnings)
│       └── PostPublishCelebrationSheet (publicCode SX-XXXXXX, Share, View Live, P2 Boost CTA)
└── StickyWizardFooter ([Back] + [Next Step] / [Publish Listing] / [Save Changes])
```

- **Riverpod Providers (`app/lib/features/sell/application/`):**
  - `sellDraftControllerProvider(String? draftId)` (`@riverpod` `AutoDisposeAsyncNotifier` holding `SellDraftState`: `localDraftId`, `serverListingId`, `publicCode`, `version`, `currentStep`, `modeKey`, `categoryKey`, `listingType`, `title`, `description`, `priceInr`, `negotiable`, `condition`, `openToExchange`, `attributes`, `location`, `locationPrecision`, `boundary`, `mediaItems`, `aiJobState`, `dirtyFields`, `lastSyncedAt`).
  - `presignedUploadManagerProvider` (`keepAlive: true`, semaphore concurrency `2`).
  - `categorySchemaProvider(String categoryKey)` (SWR disk-cached `CategorySchemaDto`).
  - `dynamicFormValidatorProvider(categoryKey, listingType)` (runs `SchemaFieldDefinition.validateValue` + `isVisible`).
  - `aiListingDraftPollProvider(String jobId)` (P2 polling controller).
  - `priceEstimateProvider` (P2 debounced `POST /v1/intel/price-estimate`).
  - `boostPlansProvider` (P2 `GET /v1/boost-plans`).

### 1.4 Complete Step-by-Step Functionality Lifecycle

```mermaid
sequenceDiagram
    actor S as "Seller (Flutter App)"
    participant WZ as "SellDraftController + DiskDraftStore"
    participant UP as "PresignedUploadManager"
    participant API as "Fastify API (/v1)"
    participant R2 as "R2 / MinIO Storage"
    participant WRK as "Workers (media.process / ai.listing_draft)"
    participant DB as "Neon Postgres + PostGIS"

    S->>WZ: "Open /sell (or /sell/draft/:id)"
    alt "New Listing"
        WZ->>WZ: "Init localDraftId in AppSupportDir/drafts/"
        S->>WZ: "Select concrete mode + category (or first photo)"
        WZ->>API: "POST /v1/listings (Idempotency-Key, DRAFT, location)"
        API->>DB: "Compute fuzzed publicLocation, insert Listing(DRAFT, v1)"
        API-->>WZ: "201 { id, publicCode: SX-..., version: 1 }"
    else "Resume /sell/draft/:id"
        WZ->>API: "GET /v1/listings/:id"
        API-->>WZ: "200 ListingDetailDto (merge newer local dirty fields)"
    end

    Note over S,WRK: "Step 1: Photo Upload + Optional P2 AI Draft"
    S->>UP: "Snap camera (takenInApp=true) or pick gallery (1..15)"
    UP->>UP: "Isolate compress (<=2048px JPEG/WebP, <=15MB, read EXIF date)"
    UP->>API: "POST /v1/media/upload-url (Idempotency-Key, purpose=LISTING)"
    API-->>UP: "201 { mediaId, uploadUrl, requiredHeaders }"
    UP->>R2: "PUT uploadUrl (storageDio, progress 0..1)"
    R2-->>UP: "200 ETag"
    UP->>API: "POST /v1/media/:mediaId/complete"
    API->>WRK: "Enqueue media.process"
    API-->>UP: "202 { status: PROCESSING }"
    WRK->>R2: "Strip EXIF GPS, write 320/720/1440 WebP, BlurHash, pHash"
    WRK->>DB: "Update ListingMedia -> READY"

    opt "P2: Seller taps Auto-fill with AI"
        S->>API: "POST /v1/ai/listing-draft { mediaIds, language }"
        API->>WRK: "Enqueue ai.listing_draft"
        API-->>S: "202 { jobId, status: QUEUED }"
        loop "Poll every 1.5s until SUCCEEDED/FAILED"
            S->>API: "GET /v1/ai/jobs/:jobId"
            API-->>S: "200 { status, result (category, title, attrs, priceBand) }"
        end
        S->>WZ: "Animate prefill diff -> user applies selected fields"
    end

    Note over S,DB: "Steps 2-4: Dynamic Attrs, Boundary Drawer, Fair-Price Advice"
    S->>WZ: "Edit attrs / draw real_estate polygon / toggle precision / price"
    WZ->>WZ: "Local 400ms debounce save + self-intersection & area check"
    WZ->>API: "PATCH /v1/listings/:id (auto-save dirty delta + version)"
    API->>DB: "Normalize area_sqft_normalized, recompute publicLocation if moved"
    opt "P2: Step 4 Fair-Price Advice"
        S->>API: "POST /v1/intel/price-estimate { categoryKey, attrs, lat, lng, price }"
        API-->>S: "200 { fairPriceBand, guidance: sellFaster/balanced/maximize }"
    end

    Note over S,DB: "Step 5: Validate, Publish & Optional P2 Boost"
    S->>API: "POST /v1/listings/:id/publish (Idempotency-Key)"
    API->>DB: "Check phoneVerified, >=1 READY photo, schema, TVM boundary, quota (20/200, 3/24h)"
    API->>WRK: "Enqueue listing.embed, listing.risk_scan, listing.price_eval, alerts.match"
    API-->>S: "200 { status: ACTIVE | PENDING_REVIEW, expiresAt }"
    opt "P2: Seller taps Boost Listing on Celebration Sheet"
        S->>API: "POST /v1/listings/:id/boost { plan: BOOST_7D }"
        API-->>S: "201 { checkoutUrl, gatewayOrderId }"
    end
```

1. **Step 1 — Photos/Video & AI Draft (`ai.listing_draft`):**
   - Camera button launches `image_picker` with `ImageSource.camera`, stamping `takenInApp = true`; gallery uses `ImageSource.gallery` (`takenInApp = false`).
   - Compression isolate converts iOS HEIC/PNG to JPEG/WebP (`<= 2048px` longest edge, `quality: 86`), extracts `DateTimeOriginal` into `clientExifCapturedAt`, and verifies `<= 15 MB` (`15,728,640` bytes) before requesting presign. Video (P2) enforces `video/mp4`, `<= 60 s`, `<= 100 MB` (`104,857,600` bytes).
   - `PresignedUploadManager` limits concurrent R2 PUTs to **2**, displaying circular progress per tile and caching local preview images so thumbnails never flicker while `media.process` runs.
   - Reordering tiles updates `sortOrder` via `PATCH /v1/listings/:id/media/order`; slot `0` wears `"Cover"` badge.
   - **P2 AI Draft:** Tapping `"Auto-fill with AI"` (requires `>= 1` uploaded media ID) triggers `POST /v1/ai/listing-draft`. Polling `GET /v1/ai/jobs/:id` shows stage text (`QUEUED` -> `RUNNING` -> `SUCCEEDED`). When `SUCCEEDED`, an animated diff sheet highlights new values vs current draft fields (e.g., `Category: gadgets.laptop`, `Title`, `RAM: 16 GB`, `Storage: 512 GB`, `Condition: LIKE_NEW`, `Suggested Price: ₹72k–₹84k`). Invalid or unknown keys were already stripped server-side (`10 §6.4`). Tapping `"Apply"` populates `DynamicFormState` and sets `aiPrefilledFields` sparkle badges.
2. **Step 2 — Mode, Category & Dynamic Schema Attributes (`SxSchemaFormField`):**
   - If opened from `all` mode, user selects concrete mode (`real_estate`, `motors`, `gadgets`, `appliances`, `furniture`) and leaf category (`motors.bike`, `real_estate.land`, etc.). Once published (`ACTIVE`/`RESERVED`), `categoryKey` is locked (`PATCH` rejects category changes on published listings per `04 §2.5`).
   - `ListingType` toggles between `SALE`, `RENT` (strictly enabled only when `allowedListingTypes` includes `RENT` — `real_estate.*` in MVP), and `GIVEAWAY` (locks `priceInr = 0`).
   - `ItemCondition` chips (`NEW`, `LIKE_NEW`, `GOOD`, `FAIR`, `FOR_PARTS`) are **omitted and sent as `null`** whenever `schema.requiresCondition == false` (`real_estate.*`).
   - Renders `schema.sellSteps[]` using `SxSchemaFormField` (`text`, `number`, `chips`, `dropdown`, `toggle`, `date`, `slider`), dynamically showing/hiding fields per `applicableListingTypes` (e.g., `deposit_inr`, `available_from`, `tenant_preference` only when `RENT`) and `visibleWhen` (`07 §7.2`).
3. **Step 3 — Location Pin, Real-Estate Boundary Drawer & Privacy:**
   - `SxLocationPickerMap` centers via foreground `Geolocator` (`whileInUse` single fix) or manual `GET /v1/localities/search?q=`.
   - **Phase 1 Service Area Check:** Client checks selected coordinate against cached Thiruvananthapuram service bounding polygon (and server re-validates via `ST_Contains(serviceRegion, location)` on `publish`). If outside Thiruvananthapuram, displays non-blocking amber/red banner `"Sell-Ox is not yet available in this area — you can still save as draft"`.
   - **Real-Estate Boundary Drawer (`SxBoundaryDrawerCanvas`):** Shown when `schema.supportsBoundary == true`.
     - Tap map corners (`>= 3` vertices -> auto-closes to `>= 4` points, max `64` per `GeoPolygonSchema`) or freehand trace (simplified via Ramer-Douglas-Peucker).
     - Drag existing `28 dp` hit-target vertex handles; tap dashed edge midpoints to insert vertex; `"Undo"`, `"Clear"`, Satellite tile toggle.
     - **Self-Intersection Guard (`core/location/geo_math.dart`):** Runs $O(N^2)$ `segmentsIntersect` check on every vertex drop/add; blocks saving bow-tie polygons (`"Boundary lines cannot cross"`).
     - **Live Geodesic Area Preview:** Computes `sphericalPolygonAreaSqMeters` ($R = 6,378,137.0\text{ m}$), rendering live badge `"5.42 cents · 2,361 sq ft"` (`"5.42 സെന്റ് · 2,361 ച.അടി"` in `ml`), plus one-tap `"Apply area to listing"` writing `area_value` and `area_unit = 'cents'` (or `'sqft'`).
   - **Visibility Precision (`LocationPrecision`):** Defaults to `APPROXIMATE` (`00 D-26`: deterministic 250–600 m fuzzed `publicLocation`; hides plot boundary publicly). Selecting `EXACT` triggers an explicit warning card explaining the pin (and plot boundary) will appear publicly at the exact coordinates.
4. **Step 4 — Price, Fair-Price Advice & Negotiability:**
   - `SxPriceInputInr` formats digits live in `en_IN` (`1,20,000`), displays scaled unit readout (`= ₹1.20 Lakhs`), and fires a polite missing-zero sanity prompt if entered price is `< 30%` of comparable median (catching accidental `45000` instead of `450000`).
   - P2 `POST /v1/intel/price-estimate` populates `SxFairPriceGauge(variant: sellerGuidance)` with 3 tappable pricing strategies (`Sell faster`, `Balanced`, `Maximise`) + comparable count & `"Why?"` breakdown.
5. **Step 5 — Review, Offline Auto-Save, Publish & Celebration:**
   - Every change across Steps 1–4 triggers a `400 ms` debounced local write to `AppSupportDir/drafts/{localId}.json` and (when online and `serverListingId` exists) a `2.0 s` debounced `PATCH /v1/listings/:id` (`version` CAS). Offline edits queue cleanly and replay on reconnect.
   - Pre-publish validation checks: `>= 1` `READY` photo (`mediaItems` still `PROCESSING` wait with inline indicator; `FAILED` items prompt retry/remove), all `requiredForPublish` fields valid, price valid, inside Thiruvananthapuram service boundary.
   - `POST /v1/listings/:id/publish` (`Idempotency-Key`) transitions `DRAFT -> ACTIVE` (valid `30 days`, or `60 days` for `real_estate.*`) or `PENDING_REVIEW` (if `pets` P3 or pre-publish `riskScore >= 80`).
   - **Editing Live Listing:** When editing an `ACTIVE` / `RESERVED` listing, footer reads `"Save Changes"` (`PATCH /v1/listings/:id`); if price dropped `>= 5%`, backend automatically logs `ListingPriceHistory` and enqueues `PRICE_DROP` alerts; if listing was `REJECTED`, saving edits moves it back to `DRAFT` ready for re-publish.
   - **Post-Publish Celebration:** Displays `SX-XXXXXX` badge, `"Share Listing"` (`share_plus`), `"View Live"`, `"Done"` (`/me/listings`), and P2 Boost upsell card (`BOOST_3D` ₹99 / `BOOST_7D` ₹199 / `TOP_7D` ₹399).

### 1.5 API / Socket / Telemetry Bindings

| Channel | Endpoint / Event / Metric | Trigger & Payload Notes |
|---|---|---|
| **REST** | `GET /v1/categories/:key/schema` | Load dynamic steps, `fields`, `sellSteps`, `supportsBoundary`, `requiresCondition`. |
| **REST** | `POST /v1/listings` (`Idempotency-Key`) | Create `DRAFT`; returns `{ id, publicCode, version }`. |
| **REST** | `GET /v1/listings/:id` | Hydrate `/sell/draft/:id` for owner (`DRAFT`, `ACTIVE`, `RESERVED`, `EXPIRED`, `REJECTED`). |
| **REST** | `PATCH /v1/listings/:id` | Debounced draft auto-save & live listing edit (returns updated `version`; `409` on conflict). |
| **REST** | `POST /v1/media/upload-url`, `PUT <presigned>`, `POST /v1/media/:id/complete` | Direct R2/MinIO photo/video upload pipeline (`purpose: 'LISTING'`). |
| **REST** | `PATCH /v1/listings/:id/media/order`, `DELETE /v1/media/:id` | Reorder cover photo & delete media (`409` if deleting final photo of `ACTIVE` listing). |
| **REST** | `GET /v1/localities/search?q=&lat=&lng=` | Locality autocomplete & reverse locality snap in Step 3. |
| **REST (P2)** | `POST /v1/ai/listing-draft`, `GET /v1/ai/jobs/:id` | Enqueue `ai.listing_draft` & poll `AiJobStatus` until `SUCCEEDED`/`FAILED`. |
| **REST (P2)** | `POST /v1/intel/price-estimate` | Fair-price band + `sellFasterInr` / `balancedInr` / `maximizeInr` in Step 4. |
| **REST** | `POST /v1/listings/:id/publish` (`Idempotency-Key`) | Validate schema, media, boundary, quota → `ACTIVE` or `PENDING_REVIEW`. |
| **REST (P2)** | `GET /v1/boost-plans`, `POST /v1/listings/:id/boost` | Post-publish boost checkout initiation (`checkoutUrl`). |
| **Socket `/rt`** | `listing:status_changed` | Listens for async quarantine (`ACTIVE -> PENDING_REVIEW`) or media completion updates. |
| **Telemetry (`01 §10`)** | `sell_started`, `sell_media_uploaded`, `sell_ai_draft_requested`, `sell_ai_draft_applied`, `sell_step_completed`, `listing_published`, `boost_checkout_started` | Includes `mode`, `category_key`, `used_ai_draft`, `photo_count`, `location_precision`, `time_to_publish_sec`. |

### 1.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Loading (Init)** | Shimmer skeleton for category schema fields while fetching `GET /v1/categories/:key/schema` or `/v1/listings/:id`. |
| **Media Uploading / Processing** | Circular progress ring on photo tile during R2 `PUT`; `"Processing..."` micro-badge while `MediaStatus == PROCESSING`; local file remains visible. |
| **AI Drafting (P2)** | Animated progress banner (`"Reading photos..."` -> `"Drafting title & specs..."`); manual navigation remains unlocked if user prefers not to wait. |
| **Offline Mode** | `SxOfflineBanner` active; all form edits & local photo paths save to `drafts/{localId}.json`; `"Publish"` CTA disabled with `"Connect to internet to publish"` helper. |
| **Outside Service Area (P1)** | Non-blocking `dangerRed` banner in Step 3 (`"Sell-Ox is currently live in Thiruvananthapuram district only"`); allows saving `DRAFT`, blocks `Publish`. |
| **Validation / Quota Error** | `VALIDATION_ERROR` highlights exact `details[].field` on `SxSchemaFormField`; `QUOTA_EXCEEDED` shows active cap (`20` Free / `200` Pro) or `3/24h` new-account notice with link to `/me/listings`. |
| **Hold (`PENDING_REVIEW`)** | Calm amber confirmation screen explaining automated/manual safety check SLA instead of live celebration. |

### 1.7 Edge Cases

1. **Mode Switch Isolation (`07 §3.2`):** Changing `activeModeProvider` elsewhere never resets an open `sellDraftControllerProvider(draftId)`.
2. **Last Photo Deletion Guard:** Removing photos on a `DRAFT` is allowed down to `0` (blocks Publish until `>= 1` `READY`), whereas deleting the final `READY` photo on an `ACTIVE` listing returns `409 INVALID_STATE_TRANSITION` and is prevented in UI.
3. **Boundary vs. `APPROXIMATE` Privacy:** If a seller draws a `real_estate` boundary polygon in Step 3 while `LocationPrecision` is `APPROXIMATE`, the UI clearly warns `"Plot boundaries are hidden publicly unless location precision is set to Exact"` (matching `10 §19.4`).
4. **Concurrent Version Conflict:** Editing the same draft on two devices returns `409 CONFLICT` on `PATCH`; UI fetches fresh server state and prompts user to review/keep edits.
5. **AI Draft Failure / Timeout:** `AiJobStatus.FAILED` or `503 UPSTREAM_UNAVAILABLE` shows a dismissible toast `"Couldn't read photos automatically — continue manually"` with zero data loss.

### 1.8 Test Acceptance Criteria

1. **Given** a phone-verified seller opens `/sell`, uploads 2 photos (`1` via camera `takenInApp: true`), fills required `motors.bike` attributes, places a pin in Kazhakkoottam (`APPROXIMATE`), enters price `₹52,000`, and taps **Publish**, **When** `POST /v1/listings/:id/publish` succeeds, **Then** status transitions to `ACTIVE`, `expiresAt` is `+30 days`, `publicCode` (`SX-*`) is displayed in Post-Publish Celebration, and total median completion flow executes cleanly.
2. **Given** a seller in `real_estate.land` draws a 4-vertex plot boundary with crossing edges, **When** the crossing edge closes, **Then** `SxBoundaryDrawerCanvas` blocks saving locally with a self-intersection error before any API call; when drawn validly, live `cents` and `sq ft` match `1 cent = 435.6 sq ft` within `0.5%`.
3. **Given** a seller places a pin in Kochi during Phase 1 (`Thiruvananthapuram` boundary only), **When** tapping **Publish**, **Then** `POST /v1/listings/:id/publish` returns `403 FORBIDDEN` (`"Sell-Ox is not yet available in this area"`) and keeps the listing safely as `DRAFT`.
4. **Given** a new account (`< 24h` old) has already published `3` listings, **When** attempting to publish a 4th, **Then** API returns `429 QUOTA_EXCEEDED` and UI shows the new-account 24h limit banner.
5. **Given** P2 `ai.listing_draft` finishes (`SUCCEEDED`), **When** the user taps **Apply** in the diff sheet, **Then** matched schema attributes hydrate with `"AI suggested"` chips, hallucinated keys are absent, and `sell_ai_draft_applied` fires.

---

## 2. Deals Hub / Conversations List (`/deals`)

### 2.1 Route & Phase

- **Canonical Route (`00 §12`):** `/deals` (Shell Tab Branch `3` inside `StatefulShellRoute.indexedStack`, query `?role=all|buyer|seller`).
- **Phase Rollout:**
  - **Phase 1 (MVP):** Unified Buying/Selling thread list, unread badges, `ENQUIRY`/`COMPLETED`/`CANCELLED` stage pills, archive filter, realtime reorder on Socket.IO `/rt` `message:new` / `conversation:updated`.
  - **Phase 2:** **Agent Action Inbox Pending Banner Card** (`pendingAgentActions > 0`), `NEGOTIATING`/`AGREED` stage pills, `activeOffer` amount badge (`"Offer ₹48,000"`).
  - **Phase 3:** `VISIT_SCHEDULED` stage pill + upcoming visit time chip (`"Visit Sun 5 PM"`).

### 2.2 Entry / Exit

- **Entry Points:** Bottom navigation `Deals` tab (`SxBottomNav` index `3`), notification deep links (`sellox://deals`), returning from `/deals/:conversationId` or `/inbox/agent-actions`.
- **Auth Guard:** Unauthenticated guest tapping `Deals` tab is redirected to `/login?from=%2Fdeals`.
- **Exit Points:** Tapping a conversation card → pushes `/deals/:conversationId` on `_rootNavigatorKey`; tapping Agent Action banner → pushes `/inbox/agent-actions`; tapping listing thumbnail → `/listing/:id`.

### 2.3 Component & Provider Tree

```text
DealsInboxScreen (ConsumerWidget — Shell Branch 3)
├── SxModeSwitcherBar (variant: pinnedAppBar, title + mode pill + Search/AI/Bell)
├── SxOfflineBanner (when connectivity lost)
├── AgentActionInboxBannerCard (P2: shown when pendingAgentActions > 0; client icon + count badge + "Review")
├── DealsFilterHeader
│   ├── RoleFilterChips ([All] [Buying] [Selling])
│   ├── ModeScopeChip (opt-in "Filter: {activeMode}" toggle; default OFF per 07 §3.2)
│   └── StatusMenuChip ([Open] vs [Archived])
└── RefreshIndicator -> ListView.builder
    └── ConversationListTile (minHeight: 84dp)
        ├── ListingThumbnail (56x56dp rounded 10dp + status tint if SOLD/RESERVED)
        ├── CounterpartRow (displayName + verified shield + relative IST timestamp)
        ├── ListingTitleAndPrice ("Honda Activa 6G · ₹52,000")
        ├── LastMessagePreview (maxLines: 1 ellipsis; or "Offer ₹48K" / "Photo")
        └── DealStatusFooter (DealStage pill + ActiveOffer/Visit micro-chip + UnreadBadge count)
```

- **Riverpod Providers (`app/lib/features/deals/application/`):**
  - `dealsInboxProvider({role, status, modeFilter})` (`@riverpod` managing `PaginatedList<ConversationDto>` + `DiskJsonCache` SWR).
  - `unreadCountersProvider` (`@Riverpod(keepAlive: true)` synced with `GET /v1/notifications/unread-count` and `/rt` events; feeds `SxBottomNav` badge).
  - `realtimeControllerProvider` (routes `/rt` `message:new`, `offer:updated`, `visit:updated`, `conversation:updated`, `agent_action:new`, `agent_action:updated`, `listing:status_changed` into live list reordering/patching without full refetch).

### 2.4 Complete Step-by-Step Functionality Lifecycle

1. **Bootstrap & SWR Cache Hydration:** Immediately renders cached conversations from `DiskJsonCache` (`conversations_v1.json`) with zero blank flash, then concurrently executes `GET /v1/conversations?role={role}&status={status}&limit=20` and `GET /v1/notifications/unread-count`.
2. **Agent Action Inbox Banner (P2):** Whenever `unreadCountersProvider.pendingAgentActions > 0`, a pinned `cautionAmber` / `mode.primarySoft` action banner renders at the top of `/deals` showing `"N AI actions waiting for your approval"` with latest client badge (`Claude Desktop`, `Gemini`, etc.) and `"Review"` CTA → `/inbox/agent-actions`.
3. **Filter Switching (`All / Buying / Selling` & `Open / Archived`):** Switching role pills queries `GET /v1/conversations?role=buyer|seller|all` (matching `userId == conversation.buyerId` vs `sellerId`) while updating URL query `?role=...` cleanly. Optional `"Filter by {activeMode}"` chip lets users scope to current mode without forcing reset when switching top-bar mode (`07 §3.2`).
4. **Live Reordering & State Updates (`/rt`):**
   - On `message:new`: updates matching conversation's `lastMessage`, `lastMessageAt`, increments `unreadCount` (if `senderId != self` and thread not currently open in `activeConversationIdProvider`), and moves thread to index `0`. If thread wasn't in memory (brand new incoming buyer chat), fetches `GET /v1/conversations/:id` and prepends.
   - On `offer:updated` / `visit:updated` / `conversation:updated`: patches `dealStage`, `activeOffer`, `upcomingVisit`, and `status` in-place.
   - On `listing:status_changed`: updates nested `conversation.listing.status` (`SOLD`, `RESERVED`, `EXPIRED`, `REMOVED`).
   - On `agent_action:new` / `agent_action:updated`: updates `pendingAgentActions` count badge immediately.
5. **Swipe-to-Archive / Unarchive:** Swiping a thread tile left prompts/triggers `POST /v1/conversations/:id/archive` (`{ archived: true }`), removing it from `OPEN` view with an `"Undo"` `SxToast`.
6. **Cursor Pagination:** Scrolling within `300 px` of list bottom fetches `?cursor={nextCursor}` when `hasMore == true`.

### 2.5 API / Socket / Telemetry Bindings

| Channel | Identifier | Usage |
|---|---|---|
| **REST** | `GET /v1/conversations` | `?role=all\|buyer\|seller&status=OPEN\|ARCHIVED&mode=&limit=20&cursor=` |
| **REST** | `GET /v1/conversations/:id` | Hydrate single newly arrived thread on `/rt` `message:new`. |
| **REST** | `POST /v1/conversations/:id/archive` | `{ archived: true \| false }` per-user archive action. |
| **REST** | `GET /v1/notifications/unread-count` | Sync `unreadMessages`, `pendingAgentActions`, `unreadNotifications`. |
| **Socket `/rt`** | `message:new`, `message:read`, `offer:updated`, `visit:updated`, `conversation:updated`, `agent_action:new`, `agent_action:updated`, `listing:status_changed` | Real-time thread reordering, badge increment/clear, stage updates, banner visibility. |
| **Telemetry** | `notification_opened`, `mode_switched` | Tracks navigation source and opt-in mode filter usage. |

### 2.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Loading (Cold)** | `5` `SxSkeletonCard` list-row skeletons. |
| **Empty (`All`)** | `SxEmptyState` (`"No conversations yet"`, CTA `"Explore Nearby"` → `/explore` + `"List an Item"` → `/sell`). |
| **Empty (`Buying` / `Selling` / `Archived`)** | Filter-specific message (`"No buying chats yet"`, `"No archived chats"`). |
| **Active + Agent Banner** | Pinned top `AgentActionInboxBannerCard` (`badge > 0`) + color-coded `DealStage` pills (`NEGOTIATING`, `AGREED`, `VISIT_SCHEDULED`, `COMPLETED`). |
| **Blocked / Sold Listing** | `SOLD` / `REMOVED` pill on listing thumbnail; `BLOCKED` badge if user blocked counterparty. |
| **Offline / Error** | Cached threads visible with `SxOfflineBanner`; `SxErrorBanner` with `"Retry"` if initial fetch fails without cache. |

### 2.7 Edge Cases

1. **Auto-Unarchive on New Message (`10 §9.3`):** If User A archived a thread and User B sends a valid message, `conversation.status` remains/returns `OPEN` for User A and `/rt` brings it back to the top of `OPEN` inbox.
2. **Zero Mode Leakage (`07 §3.2`):** Switching `activeMode` in top bar updates theme colors of unread discs and stage chips immediately **without** wiping cached conversations or losing scroll offset.
3. **Concurrent Socket Catch-Up:** On app foreground resume, `RealtimeController` calls `GET /v1/notifications/unread-count` and refreshes `dealsInboxProvider` so messages received while socket slept appear cleanly.

### 2.8 Test Acceptance Criteria

1. **Given** User A has 1 pending `AgentAction` and 2 unread messages across 3 threads, **When** opening `/deals`, **Then** the Agent Action banner displays `"1 pending AI approval"` and tapping it navigates to `/inbox/agent-actions`.
2. **Given** `/deals` is open on `All` and a buyer sends a message on thread #3 via Socket.IO `message:new`, **When** the event arrives, **Then** thread #3 moves immediately to index `0`, displays the updated preview, and increments its unread badge without a full list reload.
3. **Given** the user selects `Selling` filter pill, **When** `GET /v1/conversations?role=seller` resolves, **Then** only threads where `conversation.sellerId == currentUser.id` render.

---

## 3. Chat Thread & Deal Workspace (`/deals/:conversationId`)

### 3.1 Route & Phase

- **Canonical Route (`00 §12`):** `/deals/:conversationId` (`sellox://deals/:conversationId`).
- **Phase Rollout:**
  - **Phase 1 (MVP):** Socket.IO `/rt` live text & presigned photo messaging, typing indicator, read receipts, optimistic send (`clientTempId` + `Idempotency-Key`), quick-reply chips (`en`/`ml`), archive/block/report, `Mark Sold` shortcut for seller.
  - **Phase 2:** Structured Offer Composer & inline `SxOfferCard` (`Accept` / `Decline` / `Counter` / `Withdraw` + 48h countdown), Masked Voice Calls (`POST /v1/conversations/:id/call`), inline Scam Safety Nudge banner (`chat.risk_scan`).
  - **Phase 3:** Visit Proposal & Safe-Meet Spot Picker (`SxVisitCard` confirm/reschedule/cancel/complete + `.ics`/share trip), Deal Stage Timeline bar, Post-Deal Review CTA (`POST /v1/conversations/:id/review`).

### 3.2 Entry / Exit

- **Entry Points:** Thread tap on `/deals`, `"Chat"` or `"Make Offer"` CTA on `/listing/:id` (`POST /v1/conversations`), FCM push `NEW_MESSAGE` / `OFFER_RECEIVED` / `OFFER_UPDATED` / `VISIT_REQUESTED` / `VISIT_UPDATED` / `VISIT_REMINDER` / `SAFETY_ALERT` (`sellox://deals/:conversationId`).
- **Exit Points:** Back arrow pops to `/deals` or `/listing/:id`; emits `conversation:leave { conversationId }`, clears `activeConversationIdProvider`, and cancels any active `typing: true` state.

### 3.3 Component & Provider Tree

```text
ChatThreadScreen (ConsumerStatefulWidget — Root Navigator)
├── ChatAppBar
│   ├── CounterpartHeader (Avatar, DisplayName, Verification shields, Online/lastActiveAt -> /seller/:id)
│   ├── MaskedCallIconButton (P2: 48dp target, disabled if Chat-only / SOLD / blocked)
│   └── OverflowMenu ([Mute Notifications], [Archive Chat], [Block User], [Report])
├── StickyListingContextHeader
│   ├── ListingRow (44dp thumb, title, price, listing status pill -> /listing/:id)
│   └── DealStageStepperBar (P3 expandable: ENQUIRY -> NEGOTIATING -> AGREED -> VISIT_SCHEDULED -> COMPLETED)
├── ActivePinnedDealBanner (sticky summary of active PENDING/ACCEPTED offer or CONFIRMED visit)
├── ThreadBody (ListView.builder reverse: true)
│   ├── TypingIndicatorBubble (animated 3-dot when counterpart typing == true)
│   ├── MessageItemRenderer
│   │   ├── SxChatBubble (TEXT or IMAGE via CachedNetworkImage + BlurHash + Hero gallery tap)
│   │   ├── SxOfferCard (OFFER: amount, % diff, note, 48h countdown, Accept/Decline/Counter/Withdraw)
│   │   ├── SxVisitCard (P3 VISIT: IST datetime, SafeMeetSpot shield/custom map, Confirm/Reschedule/Cancel/Complete)
│   │   ├── SxSafetyNudgeBanner (P2: triggered by message.riskWarnings[] or SYSTEM safety message)
│   │   └── SystemEventPill (centered muted pill: "Offer accepted", "Listing marked sold")
│   ├── MarkSoldAndReviewActionCard (Seller "Mark Sold" in AGREED/VISIT_SCHEDULED; P3 "Rate Deal" when COMPLETED)
│   └── PaginationLoader (at top of scroll history -> ?cursor=)
└── ChatBottomDock
    ├── QuickReplyChipStrip (en/ml buyer & seller templates)
    ├── DealActionToolbar ([💰 Offer] [📅 Visit (P3)] [📷 Photo])
    └── MessageInputRow (TextField max 2000 chars + Send 48dp button)
```

- **Riverpod Providers (`app/lib/features/deals/application/`):**
  - `chatThreadControllerProvider(String conversationId)` (`@riverpod`, manages `ConversationDto`, ordered `MessageDto[]` + optimistic pending messages keyed by `clientTempId`, `isCounterpartTyping`, `activeOffer`, `upcomingVisit`, reconnect catch-up `?after=`).
  - `activeConversationIdProvider` (`StateProvider<String?>` used by `PushRouter` to suppress redundant foreground notifications for the open chat).
  - `safeMeetSpotsProvider(lat, lng)` (P3 `GET /v1/safe-meet-spots`).
  - `presignedUploadManagerProvider` (`purpose: 'CHAT'`).

### 3.4 Complete Step-by-Step Functionality Lifecycle

```mermaid
sequenceDiagram
    actor B as "Buyer (Flutter App)"
    participant UI as "ChatThreadController"
    participant RT as "Socket.IO /rt"
    participant API as "Fastify API (/v1)"
    participant WRK as "Workers (chat.risk_scan / push / offer.expire)"
    participant DB as "Neon Postgres"
    actor S as "Seller (Flutter App)"

    B->>API: "GET /v1/conversations/:id + /messages?limit=30"
    B->>RT: "emit conversation:join { conversationId }"
    B->>API: "POST /v1/conversations/:id/read { lastReadMessageId }"
    RT-->>S: "message:read { conversationId, userId, lastReadMessageId }"

    Note over B,S: "1. Optimistic Text/Image Send + Async Scam Risk Scan"
    B->>UI: "Type message -> emit typing(true) throttled 2s"
    B->>UI: "Tap Send (assign clientTempId + Idempotency-Key)"
    UI->>UI: "Insert optimistic SxChatBubble (status=sending)"
    UI->>API: "POST /v1/conversations/:id/messages { type: TEXT, body, clientTempId }"
    API->>DB: "Insert Message, increment seller unreadCount"
    API->>RT: "Emit message:new + message:ack + conversation:updated"
    API->>WRK: "Enqueue chat.risk_scan + notifications.push"
    API-->>UI: "201 MessageDto (replaces sending bubble)"
    RT-->>S: "message:new { conversationId, message }"
    WRK->>WRK: "Scan text/QR (advance payment, UPI QR, OTP, phishing link)"
    opt "Scam pattern matched (P2)"
        WRK->>DB: "Insert RiskSignal + attach riskWarnings / SYSTEM banner"
        WRK->>RT: "Redis Emitter -> message:new (SxSafetyNudgeBanner)"
    end

    Note over B,S: "2. Structured Offer -> Accept -> Listing Reserved (P2)"
    B->>API: "POST /v1/conversations/:id/offers { amountInr: 48000, note }"
    API->>DB: "Tx: Insert Offer(PENDING, +48h) + Message(OFFER), dealStage=NEGOTIATING"
    API->>WRK: "Schedule offer.expire (+48h) + push OFFER_RECEIVED"
    API->>RT: "Emit offer:updated + message:new"
    S->>API: "POST /v1/offers/:offerId/accept (version)"
    API->>DB: "Tx: Lock Listing FOR UPDATE -> Offer ACCEPTED, Listing RESERVED, dealStage=AGREED, decline competing PENDING offers"
    API->>RT: "Emit offer:updated + listing:status_changed(RESERVED) + conversation:updated"

    Note over B,S: "3. Visit Schedule -> Safe-Meet Spot -> Complete -> Review (P3)"
    B->>API: "GET /v1/safe-meet-spots?lat=&lng="
    B->>API: "POST /v1/conversations/:id/visits { scheduledAt, safeMeetSpotId }"
    API->>RT: "Emit visit:updated + message:new"
    S->>API: "POST /v1/visits/:visitId/confirm"
    API->>DB: "Visit CONFIRMED, dealStage=VISIT_SCHEDULED"
    API->>WRK: "Schedule VISIT_REMINDER (-2h before scheduledAt)"
    S->>API: "POST /v1/listings/:id/mark-sold { buyerConversationId }"
    API->>DB: "Listing SOLD, dealStage=COMPLETED"
    B->>API: "POST /v1/conversations/:id/review { rating: 5, tags: ['PUNCTUAL'] }"
```

1. **Thread Initialization, Socket Join & Read Receipts:**
   - Fetches `GET /v1/conversations/:id` and `GET /v1/conversations/:id/messages?limit=30` concurrently; renders cached messages immediately if available.
   - Emits `conversation:join { conversationId }` and sets `activeConversationIdProvider = conversationId`.
   - When newest message enters viewport, calls `POST /v1/conversations/:id/read { lastReadMessageId }` (and/or socket `read:ack` `[Proposed]`), clearing caller's `unreadCount` and emitting `message:read` to counterparty (`✓✓` blue/mode-tinted ticks).
   - **Socket Reconnect Catch-Up (`04 §4.6`):** On `/rt` reconnect, re-emits `conversation:join` and calls `GET /v1/conversations/:id/messages?after={lastConfirmedMessageId}` to fill any missed gap without duplicates.
2. **Optimistic Text & Photo Messaging:**
   - Typing emits `typing { conversationId, isTyping: true }` throttled to max 1 emit per `2 s`, auto-stopping after `5 s` inactivity or send.
   - Sending `TEXT` generates `clientTempId` (`uuid v4`) and `Idempotency-Key`, appending an optimistic bubble (`sending` state). `201 Created` (or `/rt` `message:new` / `message:ack`) reconciles `clientTempId` cleanly into confirmed state. Failed sends mark `failed` with `"Tap to retry"` preserving the exact `Idempotency-Key`.
   - Tapping **Photo (`📷`)** picks/compresses image (`<= 15 MB`), uploads via `PresignedUploadManager` (`POST /v1/media/upload-url` `purpose: 'CHAT'` -> R2 PUT -> `POST /v1/media/:id/complete`), and posts `POST /v1/conversations/:id/messages { type: 'IMAGE', mediaId, clientTempId }`.
3. **Inline Scam Safety Nudge (`chat.risk_scan`, P2):**
   - Server/worker evaluates incoming text (`en`, `ml`, Manglish) and image QR patterns for `CHAT_ADVANCE_PAYMENT`, `CHAT_PAYMENT_QR`, `CHAT_OFF_PLATFORM_LINK`, `CHAT_OTP_REQUEST`.
   - When `message.riskWarnings` is non-empty (or a `SYSTEM` safety banner arrives), `SxSafetyNudgeBanner` renders directly beneath the flagged bubble (`dangerRed` for `HIGH`, non-dismissible for advance-payment/QR/OTP scams; `cautionAmber` for off-platform links) with localized copy and a one-tap `"Report"` CTA (`POST /v1/reports` with `targetType: 'MESSAGE'`).
4. **Structured Offers & 48h Negotiation (`SxOfferCard`, P2):**
   - Disabled if `listing.listingType == GIVEAWAY`, `listing.status != ACTIVE`, or an active `PENDING` offer already exists in the thread (`409 OFFER_NOT_ALLOWED`).
   - **Send Offer:** Buyer taps `💰 Offer` → `OfferComposerSheet` (INR input + quick discount pills `-5%`, `-10%`, `-15%` + optional `note` / exchange swap proposal if `listing.openToExchange == true`) → `POST /v1/conversations/:id/offers` (`Idempotency-Key`). Creates `Offer(PENDING, expiresAt = +48h)` + `Message(OFFER)`, shifts `dealStage = NEGOTIATING`.
   - **Counterparty Actions (strictly `actorId != offer.senderId`):**
     - `Accept` (`POST /v1/offers/:id/accept`): `SxConfirmationSheet` warns `"Accepting reserves this listing for this buyer and declines competing offers"` → atomically marks `Offer = ACCEPTED`, `Listing = RESERVED`, `dealStage = AGREED`, and declines all other `PENDING` offers across other conversations (`10 §7.3`).
     - `Decline` (`POST /v1/offers/:id/decline`): Optional reason → marks `DECLINED`.
     - `Counter` (`POST /v1/offers/:id/counter`): Opens `OfferComposerSheet` → marks prior offer `COUNTERED`, inserts child `PENDING` offer (`counterOfId`) with fresh `48h` TTL.
   - **Sender Action:** `Withdraw` (`POST /v1/offers/:id/withdraw`) cancels own `PENDING` offer (`WITHDRAWN`).
   - Live 1-minute ticker computes remaining `"Expires in 47h 12m"` until `expiresAt`; expired offers render muted `EXPIRED`.
5. **Visit Proposal & Safe-Meet Spot Picker (`SxVisitCard`, P3):**
   - Tap `📅 Visit` → `VisitProposalSheet` -> date/time picker (`>= now + 15 min` IST) + nearby vetted Safe-Meet spots (`GET /v1/safe-meet-spots?lat=&lng=`, e.g., Technopark Phase 1 Gate, Police Aid Posts, Malls with category badges & opening hours) OR custom map pin (`customLocation`) + optional notes → `POST /v1/conversations/:id/visits`.
   - **Turn-Taking Actions (`10 §8`):** Counterparty (`actorId != visit.proposedById`) sees `[Confirm]` (`POST /v1/visits/:id/confirm` -> `CONFIRMED`, `dealStage = VISIT_SCHEDULED`, schedules 2h `VISIT_REMINDER`, unlocks scoped pickup coordinates if custom seller spot) and `[Reschedule]` (`POST /v1/visits/:id/reschedule` -> swaps `proposedById` to requester!). Both parties see `[Cancel]` (`POST /v1/visits/:id/cancel`), `[Directions]` (`url_launcher`), `[Add to Calendar]` (`.ics` export), `[Share Live Trip]` (`share_plus`), and `[Mark Completed]` / `[No-Show]` (`POST /v1/visits/:id/complete` once within `30 min` of `scheduledAt`).
6. **Masked Calling (`P2`):**
   - Tap `📞` → `POST /v1/conversations/:id/call` → returns temporary bridge `{ virtualNumber, expiresAt }` valid `30 min` → opens system dialer via `url_launcher` (`tel:$virtualNumber`). Real phone numbers are never transmitted (`04 §2.7`). Disabled if seller opted `"Chat only"` (`403 FORBIDDEN`) or either account lacks verified phone.
7. **Quick Replies, Mark Sold, Review & Thread Safety Actions:**
   - Localized `QuickReplyChipStrip` (`en` / `ml`) adapts by role (buyer vs seller) and `dealStage` (e.g., `"Is this still available?"` in `ENQUIRY`, `"Can we meet at Technopark Gate?"` in `AGREED`).
   - Seller sees `"Mark Sold"` shortcut in `AGREED`/`VISIT_SCHEDULED` (`POST /v1/listings/:id/mark-sold { buyerConversationId }`).
   - Once `dealStage == COMPLETED` (via `COMPLETED` visit or `SOLD` to this buyer), both participants see `ReviewPromptCard` (`1–5★` + up to 5 tags `PUNCTUAL`, `FAIR_PRICE`, `ITEM_AS_DESCRIBED`, `RESPONSIVE`, `POLITE` + comment `<= 600` chars → `POST /v1/conversations/:id/review`) within the 14-day window (`10 §13`).
   - Overflow Menu: **Mute Alerts** (`[Proposed]` per-user mute toggle), **Archive** (`POST /v1/conversations/:id/archive`), **Block User** (`SxConfirmationSheet` -> `POST /v1/users/:id/block`, setting `ConversationStatus.BLOCKED`), **Report** (`ReportSheet` -> `POST /v1/reports` with `ReportReason` + details).

### 3.5 API / Socket / Telemetry Bindings

| Channel | Endpoint / Event / Metric | Notes |
|---|---|---|
| **REST** | `GET /v1/conversations/:id`, `GET /v1/conversations/:id/messages`, `POST /v1/conversations/:id/messages` (`Idempotency-Key`), `POST /v1/conversations/:id/read`, `POST /v1/conversations/:id/archive` | Core thread & messaging (`60 msg/min` limit). |
| **REST** | `POST /v1/media/upload-url` (`purpose: 'CHAT'`), `POST /v1/media/:id/complete` | Chat photo attachment upload. |
| **REST (P2)** | `POST /v1/conversations/:id/offers`, `POST /v1/offers/:id/{accept,decline,counter,withdraw}` | Structured offer lifecycle (`48h` TTL). |
| **REST (P2)** | `POST /v1/conversations/:id/call` | Masked call bridge (`5/hr` per conversation). |
| **REST (P3)** | `GET /v1/safe-meet-spots`, `POST /v1/conversations/:id/visits`, `POST /v1/visits/:id/{confirm,reschedule,cancel,complete}` | Safe-meet spot picker & visit lifecycle. |
| **REST (P3)** | `POST /v1/conversations/:id/review` | Post-deal mutual rating (`1..5`). |
| **REST** | `POST /v1/listings/:id/mark-sold`, `POST /v1/users/:id/block`, `POST /v1/reports` | Deal closure, blocking, scam reporting. |
| **Socket `/rt`** | Emit: `conversation:join`, `conversation:leave`, `typing`, `read:ack`; Listen: `message:new`, `message:ack`, `message:read`, `typing`, `offer:updated`, `visit:updated`, `conversation:updated`, `listing:status_changed` | Room `conversation:{conversationId}`. |
| **Telemetry (`01 §10`)** | `chat_started`, `chat_message_sent`, `offer_created`, `offer_responded`, `masked_call_initiated`, `visit_scheduled`, `visit_updated`, `deal_review_submitted`, `chat_warning_shown`, `user_blocked`, `report_submitted` | Zero message body text or phone PII ever emitted to analytics (`01 §10.1`). |

### 3.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Loading** | Top listing context shimmer + 6 alternating left/right chat bubble skeletons. |
| **Empty (New Thread)** | Centered prompt `"Start the conversation safely in Sell-Ox"` + highlighted quick-reply chips. |
| **Open & Connected** | Live stream, typing dots, blue read ticks, active offer/visit cards. |
| **Offline / Reconnecting** | `SxOfflineBanner` `"Reconnecting live chat..."`; queued optimistic sends display `"Pending connection"` and flush with `Idempotency-Key` on reconnect. |
| **Scam Warning Active** | Non-dismissible `dangerRed` `SxSafetyNudgeBanner` pinned below flagged message + `"Report"` button. |
| **Blocked / Listing Removed** | Composer bar replaced with muted footer `"You can no longer message in this conversation"` (`Unblock` button if current user is the blocker). |
| **Listing Sold (Post-Deal)** | Existing chat remains writable for handover (`10 §9.4`), Offer/Visit buttons disabled, Review CTA active for deal buyer/seller. |

### 3.7 Edge Cases

1. **Offer Accept Race (`10 §20.3`):** If Seller taps Accept on Buyer A's offer in thread A while another buyer's offer or `mark-sold` simultaneously won, API returns `409 INVALID_STATE_TRANSITION`; UI refreshes thread & displays `"Listing was just reserved or sold"`.
2. **Self-Accept / Self-Counter Block:** UI hides `[Accept]`/`[Counter]`/`[Decline]` from `offer.senderId` (showing `[Withdraw]` only); backend additionally enforces `403 FORBIDDEN`.
3. **Deal-Scoped Exact Location Reveal (`10 §19.3`):** For `APPROXIMATE` listings, exact pickup pin is revealed **only** inside this thread after a `CONFIRMED` custom-location visit (or explicit share), and immediately revoked if Visit is `CANCELLED` or Conversation `BLOCKED`.
4. **Rate-Limit Protection (`60 msg/min`):** On `429 RATE_LIMITED`, disable Send for `Retry-After` seconds with inline countdown while preserving draft text.
5. **Existing Thread vs New Thread on `POST /v1/conversations`:** Unique `(listingId, buyerId)` constraint prevents duplicate threads per listing.

### 3.8 Test Acceptance Criteria

1. **Given** Buyer taps Send on `"Is this available?"`, **When** network latency is simulated (`800 ms`), **Then** optimistic bubble renders immediately with `sending` icon, transitions to `sent` on `201` / `message:new` without duplicating (`clientTempId` match), and updates to `read` when Seller emits `message:read`.
2. **Given** a counterparty sends `"Pay ₹2000 token to army QR code"` (or `"മുൻകൂർ പണം അയയ്ക്കുക"`), **When** `chat.risk_scan` completes, **Then** a non-dismissible `SxSafetyNudgeBanner` (`CHAT_ADVANCE_PAYMENT` / `CHAT_PAYMENT_QR`) appears under the message in active locale (`en`/`ml`) with a working `"Report"` CTA.
3. **Given** Buyer submits a `₹48,000` offer (`POST /v1/conversations/:id/offers`), **When** Seller taps **Accept**, **Then** `Offer` transitions to `ACCEPTED`, `Listing` transitions to `RESERVED`, `dealStage` becomes `AGREED`, and any competing `PENDING` offers in other conversations transition to `DECLINED`.
4. **Given** both Buyer and Seller complete a `CONFIRMED` visit (`POST /v1/visits/:id/complete`), **When** Buyer submits a `5★` review (`POST /v1/conversations/:id/review`), **Then** review persists, Seller's `ratingAvg` recalculates, and submitting a second review in the same conversation fails with `409 CONFLICT`.

---

## 4. Agent Action Inbox (`/inbox/agent-actions`, alias `/deals/agent-actions`)

### 4.1 Route & Phase

- **Canonical Route (`00 §12`):** `/inbox/agent-actions` (`sellox://inbox/agent-actions`).
- **Redirect Alias (`07 §4.2`):** `/deals/agent-actions` → redirects cleanly via `GoRouter` to `/inbox/agent-actions`.
- **Phase Rollout:**
  - **Phase 1:** Disabled (`mcpWrites = false`). Deep links or taps show a clean Phase 2 informational notice (`"AI write actions launch in Phase 2 — read-only MCP is active in Connect Your AI"`).
  - **Phase 2 (`P2`):** Full HITL approval queue (`PUBLISH_LISTING`, `UPDATE_LISTING`, `MARK_SOLD`, `RENEW_LISTING`, `SEND_OFFER`, `ASK_QUESTION`, `SEND_MESSAGE`), 24h expiry (`agent_actions.expire`), allowlisted inline edits, `payloadDigest` stale check, biometric/tap confirm.
  - **Phase 3:** Per-client policy indicators (`blockedTools` / `alwaysAskTools` shortcuts linking to `/me/ai`).

### 4.2 Entry / Exit

- **Entry Points:**
  1. `AgentActionInboxBannerCard` on `/deals`.
  2. `AiConnectionStatusPill` or `"Agent Inbox"` shortcut on `/me`.
  3. FCM Push `AGENT_ACTION_PENDING` or `AGENT_ACTION_RESULT` (`sellox://inbox/agent-actions`).
  4. Deep link presented by an external AI client when MCP returns `APPROVAL_REQUIRED` (`202`, `05 §6.1`).
- **Exit Points:** Back arrow pops to previous screen; tapping `"Inspect Listing"` pushes `/listing/:id` (or `/sell/draft/:id` for `PUBLISH_LISTING`); tapping executed offer/message `"View in Chat"` pushes `/deals/:conversationId`.

### 4.3 Component & Provider Tree

```text
AgentActionInboxScreen (ConsumerStatefulWidget — Root Navigator)
├── AppBar ("Agent Action Inbox", Help Sheet explaining HITL safety, [Settings -> /me/ai])
├── SegmentedTabBar ([Pending (N)] | [History (Executed / Rejected / Expired / Failed)])
├── SxOfflineBanner (disables approve/reject when offline)
└── RefreshIndicator -> ListView.builder
    └── SxAgentActionCard
        ├── CardHeader (AgentActionKind icon + label, ClientIdentityPill [Claude / Gemini / Cursor / PAT], ExpiryCountdownPill)
        ├── SummaryAndTargetBlock (Localized summary + Target Listing thumbnail, title, publicCode, current price)
        ├── StaleStateWarningBanner (cautionAmber/dangerRed if payloadDigest stale or listing price/status changed!)
        ├── ParameterPreviewBox (JetBrains Mono key-value table / old -> new field diff)
        ├── ResultOrFailureBanner (on History items: green "Executed" + link, or red failureReason)
        └── ActionFooter (Pending only)
            ├── SxSecondaryButton ("Reject" -> optional reason sheet)
            ├── EditPayloadButton (allowlisted fields only -> AgentActionEditSheet)
            └── SxPrimaryButton ("Approve & Execute" -> Biometric / Tap Confirm -> POST /approve)
```

- **Riverpod Providers (`app/lib/features/agent_actions/application/`):**
  - `agentActionsControllerProvider(AgentActionsTab tab)` (`@riverpod` managing `PENDING` vs `History` cursor-paginated `AgentActionDto[]`).
  - `agentActionDetailProvider(String actionId)` (fetches `GET /v1/agent-actions/:id` + live target `ListingDetailDto` snapshot for client-side stale price/status verification).
  - `biometricGateServiceProvider` (optional `local_auth` / device-PIN confirmation for high-stakes financial/public approvals `SEND_OFFER`, `PUBLISH_LISTING`, `MARK_SOLD`).
  - `unreadCountersProvider` & `realtimeControllerProvider` (subscribes to `/rt` `agent_action:new` & `agent_action:updated`).

### 4.4 Complete Step-by-Step Functionality Lifecycle

```mermaid
sequenceDiagram
    actor U as "User (Mobile + AI Client)"
    participant AI as "AI Client (Claude / Gemini / Cursor)"
    participant MCP as "MCP Server (mcp/)"
    participant API as "Fastify API (/internal/mcp & /v1)"
    participant DB as "Neon Postgres"
    participant APP as "Flutter AgentActionInboxScreen"

    U->>AI: "Offer ₹48,000 on the 2021 Activa SX-7K3P9Q"
    AI->>MCP: "tools/call send_offer(listingId=SX-7K3P9Q, amountInr=48000)"
    MCP->>API: "POST /internal/mcp/agent-actions"
    API->>DB: "Compute targetSnapshot + SHA-256 payloadDigest"
    API->>DB: "INSERT AgentAction(status=PENDING, expiresAt=now+24h, version=1)"
    API->>APP: "Socket /rt agent_action:new + FCM Push AGENT_ACTION_PENDING"
    API-->>MCP: "202 { actionId, status: PENDING, summary }"
    MCP-->>AI: "isError:false { code: APPROVAL_REQUIRED, actionId, deepLink }"

    U->>APP: "Open /inbox/agent-actions"
    APP->>API: "GET /v1/agent-actions?status=PENDING"
    API-->>APP: "200 AgentActionDto[] (clientName, summary, payload, expiresAt)"
    APP->>API: "GET /v1/listings/:listingId (verify live price/status vs snapshot)"
    alt "Listing price increased or status changed since proposal"
        APP->>APP: "Render StaleStateWarningBanner (payloadDigest mismatch risk)"
    end

    opt "User tweaks allowlisted fields (e.g. amountInr: 48000 -> 49000)"
        U->>APP: "Tap Edit -> AgentActionEditSheet -> save local editedPayload"
    end

    U->>APP: "Tap Approve & Execute -> Biometric / Explicit Tap Confirm"
    APP->>API: "POST /v1/agent-actions/:id/approve (Idempotency-Key, { editedPayload })"
    API->>DB: "Tx: CAS PENDING -> APPROVED -> EXECUTING (check expiresAt > now, token active, payloadDigest)"
    alt "Target digest valid & domain guard passes"
        API->>DB: "Execute domain write (e.g. Offer PENDING + Message OFFER)"
        API->>DB: "Finalize AgentAction -> EXECUTED (resultEntityId)"
        API->>APP: "Socket agent_action:updated + Push AGENT_ACTION_RESULT"
        API-->>APP: "200 OK { status: EXECUTED, resultEntityId }"
    else "Target listing sold/edited or PAT revoked meanwhile"
        API->>DB: "Finalize AgentAction -> FAILED (failureReason)"
        API-->>APP: "200/409 { status: FAILED | CONFLICT, failureReason }"
    end
    AI->>MCP: "tools/call get_action_status(actionId)"
    MCP-->>AI: "200 { status: EXECUTED | REJECTED | FAILED | EXPIRED }"
```

1. **Inbox Fetch & Live `/rt` Streaming:**
   - Loads `GET /v1/agent-actions?status=PENDING` (Pending tab) and `GET /v1/agent-actions?status=EXECUTED,REJECTED,FAILED,EXPIRED` (History tab, cursor-paginated `limit=20`).
   - Listens to Socket.IO `/rt` `agent_action:new` (prepends to Pending list with live 24h countdown ticker) and `agent_action:updated` (moves resolved/expired card cleanly from Pending to History).
2. **Client Identity, Tool Summary & Parameter Diff Box:**
   - Displays distinct client chip (`Claude Desktop`, `Gemini CLI`, `Cursor`, `ChatGPT`, or custom PAT label) + `AgentActionKind` pill (`Publish Listing`, `Update Listing`, `Mark Sold`, `Renew Listing`, `Send Offer`, `Ask Question`, `Send Message`).
   - Renders `summary` in active locale (`en`/`ml`) + `JetBrains Mono` parameter preview box (e.g., for `UPDATE_LISTING`, shows old vs new `₹54,000 → ₹49,500 (-8.3%)`).
3. **`payloadDigest` Stale-Check Warning:**
   - Every `AgentAction` snapshots `targetSnapshot` (`listingVersion`, `listingStatus`, `listingPriceInr`) and `payloadDigest` at creation (`10 §18.4`, `05 §6.2`).
   - On card expansion/focus, client cross-checks live listing state (or inspects server-returned stale indicator): if listing price increased, listing became `RESERVED`/`SOLD`/`REMOVED`, or `targetVersion` shifted, renders an explicit amber/red warning `"Listing price changed from ₹52,000 to ₹55,000 since AI queued this action"` before the user can approve.
4. **Allowlisted Inline Edit (`05 §6.2`):**
   - `"Edit"` button renders strictly when `kind` has allowlisted editable fields:
     - `SEND_OFFER`: `amountInr` (INR input + % vs ask), `note`.
     - `UPDATE_LISTING`: `title`, `description`, `priceInr`, `negotiable`, `openToExchange`.
     - `MARK_SOLD`: `soldPriceInr`, `channel`, `buyerConversationId`.
     - `ASK_QUESTION`: `question`, `channel` (`public_qna` vs `private_chat`).
     - `PUBLISH_LISTING`: `locationPrecision`, `acceptWarnings`.
     - `RENEW_LISTING`: no editable fields (confirm-only).
   - Non-allowlisted fields (`listingId`, `categoryKey`) are locked read-only to prevent prompt-injected target swaps.
5. **Biometric / Explicit Tap Confirmation & Execution:**
   - Tapping `"Approve & Execute"` triggers either OS biometric confirmation (`local_auth` when enabled in `/me/settings` or device-secured, with fallback to explicit `SxConfirmationSheet` tap confirm) for monetary/public actions (`SEND_OFFER`, `PUBLISH_LISTING`, `MARK_SOLD`).
   - Fires `POST /v1/agent-actions/:id/approve` (`Idempotency-Key`, `{ editedPayload? }`). Button enters `EXECUTING` spinner (`"Executing..."`).
   - On `EXECUTED`: moves card to History, shows `verifiedGreen` toast with `"View"` action deep-linking to `resultEntityId` (chat thread, live listing, or Q&A).
   - On `"Reject"`: optional short reason sheet -> `POST /v1/agent-actions/:id/reject` -> transitions to `REJECTED` with zero side effects.

### 4.5 API / Socket / Telemetry Bindings

| Channel | Endpoint / Event / Metric | Notes |
|---|---|---|
| **REST** | `GET /v1/agent-actions` | `?status=PENDING` or history statuses, `?limit=20`, `?cursor=`. |
| **REST** | `GET /v1/agent-actions/:id` | Single action detail + target snapshot. |
| **REST** | `POST /v1/agent-actions/:id/approve` (`Idempotency-Key`) | `{ editedPayload?: Record<string, unknown> }` → CAS `PENDING -> APPROVED -> EXECUTING -> EXECUTED \| FAILED`. |
| **REST** | `POST /v1/agent-actions/:id/reject` (`Idempotency-Key`) | `{ reason?: string }` → `REJECTED`. |
| **Socket `/rt`** | `agent_action:new`, `agent_action:updated` | Room `user:{userId}`; real-time queue insertion & expiry/resolution updates. |
| **Telemetry (`01 §10`)** | `agent_action_resolved` | `action_id`, `kind`, `resolution` (`APPROVED \| EDITED_APPROVED \| REJECTED \| EXPIRED`), `decision_latency_sec`. |

### 4.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Loading** | 3 `SxSkeletonCard` approval cards with pulsing header & parameter box placeholders. |
| **Empty (`Pending`)** | `SxEmptyState` (`"No pending AI approvals"`, `"Actions from Claude, Gemini, or Cursor that modify listings or contact sellers appear here for your approval."`, CTA `"Connect Your AI"` → `/me/ai`). |
| **Pending (Valid)** | Countdown timer (`"23h 41m left"`), parameter box, `[Reject]`, `[Edit]`, `[Approve & Execute]`. |
| **Stale Warning** | Prominent `cautionAmber` banner `"Listing changed since AI proposed this action"`; `"Approve"` either prompts confirm or fails gracefully on server (`FAILED`: `STALE_TARGET_STATE`). |
| **Executing** | Full-card disabled state with spinner inside primary button; `SxConfirmationSheet` barrier locked. |
| **Failed / Expired** | History card with `dangerRed` (`failureReason`) or muted grey (`"Expired after 24 hours"`). |
| **Offline** | Cached list readable with `SxOfflineBanner`; Approve/Reject buttons disabled until online. |

### 4.7 Edge Cases

1. **Approve vs. 15-Minute Expiry Cron Race (`10 §18.5`):** Server executes atomic CAS `WHERE id=$id AND status='PENDING' AND expires_at > NOW() AND version=$v`; late tap returns `409 INVALID_STATE_TRANSITION`, moving the card cleanly to `EXPIRED`.
2. **Revoked Token Guard (`05 §6.2`):** If the user revoked the originating PAT or OAuth client after the action was queued, `POST /approve` rejects with `409 CONFLICT` (`"Originating AI client or token has been revoked"`).
3. **Biometric Unavailable Fallback:** On devices without enrolled biometrics/PIN, falls back seamlessly to explicit two-tap `SxConfirmationSheet` confirmation without blocking approval.
4. **Concurrent Multi-Device Double-Tap:** `Idempotency-Key` + `version` CAS guarantees `SEND_OFFER` or `PUBLISH_LISTING` executes at most once.

### 4.8 Test Acceptance Criteria

1. **Given** an MCP client invokes `send_offer(listingId, 48000)`, **When** `/inbox/agent-actions` is open, **Then** `agent_action:new` inserts the `PENDING` card showing client badge (`Claude Desktop`), `₹48,000`, target listing title, and `24h` countdown.
2. **Given** the user taps **Edit** on a `PENDING` `SEND_OFFER`, changes `amountInr` to `49000`, and taps **Approve & Execute**, **When** confirmed, **Then** `POST /v1/agent-actions/:id/approve` sends `{ editedPayload: { amountInr: 49000 } }`, transitions action to `EXECUTED`, creates the `₹49,000` offer, and emits `agent_action_resolved (EDITED_APPROVED)`.
3. **Given** the seller changed listing price after `AgentAction` creation (`payloadDigest` stale), **When** the user views or attempts to approve the action, **Then** UI shows a stale-state warning and server rejects stale blind approval safely (`FAILED` / `CONFLICT`).
4. **Given** a `PENDING` action passes `expiresAt` (`24h`), **When** `agent_actions.expire` runs or user taps **Approve**, **Then** action becomes `EXPIRED` and late approval returns `409 INVALID_STATE_TRANSITION`.

---

## 5. Me / Profile Hub (`/me`)

### 5.1 Route & Phase

- **Canonical Route (`00 §12`):** `/me` (Shell Tab Branch `4` inside `StatefulShellRoute.indexedStack`).
- **Phase Rollout:**
  - **Phase 1 (MVP):** Guest sign-in teaser vs authenticated identity card (`displayName`, `avatarUrl`, `Edit Profile` sheet), `PHONE`/`EMAIL` verification chips, seller/buyer trust stats (`ratingAvg`, `soldCount`, `responseTime`, `activeListingCount`), quick-grid shortcuts, `AiConnectionStatusPill` (PAT count + daily calls), `activeMode` accent continuity.
  - **Phase 2:** Live pending `AgentAction` badge on `"Agent Inbox"` shortcut, `isProSeller` badge, price-drop watchlist badge.
  - **Phase 3:** `GOVT_ID` verified shield chip, post-deal rating stars & review link (`"See my reviews"` -> `/seller/:id`).

### 5.2 Entry / Exit

- **Entry Points:** Bottom navigation `Me` tab (`SxBottomNav` index `4`), returning from any `/me/*` sub-screen.
- **Guest Handling:** Unlike `/deals` or `/sell`, `/me` does **not** hard-redirect guests to `/login`; it renders a welcoming `GuestProfileTeaser` with `"Sign in / Create Account"` CTA plus public access to Language & Theme inside `/me/settings`.
- **Exit Points:** Quick-grid tiles push `/me/listings`, `/me/saved`, `/me/alerts`, `/me/ai`, `/me/verification`, `/notifications`, `/inbox/agent-actions` (P2), `/me/settings`, or `/seller/:id` (`"Preview Public Profile"`).

### 5.3 Component & Provider Tree

```text
MeDashboardScreen (ConsumerWidget — Shell Branch 4)
├── SxModeSwitcherBar (variant: pinnedAppBar, mode pill + Search/AI/Bell)
└── RefreshIndicator -> CustomScrollView
    ├── [If Guest] GuestProfileTeaserCard (Sign in via Phone OTP or Google + App Language/Settings tile)
    └── [If Authenticated]
        ├── ProfileIdentityCard
        │   ├── AvatarCircle (64dp, tap to upload AVATAR via PresignedUploadManager)
        │   ├── NameAndMemberSince (displayName + "Member since Dec 2026" + [Edit] button)
        │   ├── VerificationChipWrap ([✓ Phone] [✓ Email] [ID Verified (P3)] [PRO (P2)]) -> taps to /me/verification
        │   └── PreviewPublicProfileLink ("View as buyers see" -> /seller/:myId)
        ├── TrustAndActivityStatsRow (4 compact metric tiles: Active | Sold | Rating ★ | Avg Reply)
        ├── VerifyPhoneNudgeBanner (shown only if Google-only user has phoneVerified == false)
        ├── AiConnectionStatusPillCard (mode-tinted surfaceMuted card -> /me/ai)
        │   ├── StatusDot ("MCP Online · 2 PATs · 48/600 calls today")
        │   └── PendingAgentActionBadge (P2: if pending > 0 -> tap straight to /inbox/agent-actions)
        └── MeQuickGrid (2-column responsive Grid / Wrap, minHeight 84dp per tile for ml safety)
            ├── QuickTile("My Listings", badge: activeCount/quota) -> /me/listings
            ├── QuickTile("Saved", badge: savedCount) -> /me/saved
            ├── QuickTile("Alerts", badge: savedSearchesCount) -> /me/alerts
            ├── QuickTile("Connect Your AI", badge: patCount) -> /me/ai
            ├── QuickTile("Verification", badge: tierLabel) -> /me/verification
            ├── QuickTile("Notifications", badge: unreadNotifications) -> /notifications
            ├── QuickTile("Agent Inbox", badge: pendingAgentActions) -> /inbox/agent-actions (P2)
            └── QuickTile("Settings") -> /me/settings
```

- **Riverpod Providers (`app/lib/features/me/application/`):**
  - `meProfileProvider` (`@riverpod` fetching `GET /v1/me` + SWR cache).
  - `meStatsProvider` (`@riverpod` fetching `GET /v1/me/stats`).
  - `mcpStatusProvider` (`@riverpod` fetching `GET /v1/me/mcp-status`).
  - `unreadCountersProvider` (`GET /v1/notifications/unread-count` + `/rt`).
  - `activeModeProvider` & `modeThemeProvider` (re-tints icons, accent discs, quota bars continuously).

### 5.4 Complete Step-by-Step Functionality Lifecycle

1. **Auth-Aware Boot:** Watches `authStateProvider`. If `AuthGuest`, renders `GuestProfileTeaserCard` + Settings shortcut. If `AuthAuthenticated`, renders cached `/v1/me` profile immediately while refreshing `GET /v1/me`, `GET /v1/me/stats`, `GET /v1/me/mcp-status`, and `GET /v1/notifications/unread-count` in parallel.
2. **Inline Profile & Avatar Editing:** Tapping `"Edit"` opens `EditProfileSheet` (`displayName` `2..60` chars + avatar picker). Picking an avatar invokes `PresignedUploadManager` (`POST /v1/media/upload-url` `purpose: 'AVATAR'` -> R2 PUT -> `POST /v1/media/:id/complete`), then saves `PATCH /v1/me { displayName, avatarMediaId }`.
3. **AI Connection Status Pill:** Reads `GET /v1/me/mcp-status` and displays connection state (`0 PATs — Tap to connect Claude/Gemini` vs `2 Active PATs · 48/600 calls today`) + P2 pending `AgentAction` pill (`"1 pending approval"`).
4. **Mode Accent Continuity:** Switching active mode via top-bar `SxModeSwitcherBar` smoothly animates icon wells (`mode.primarySoft`), badge tints (`mode.ctaBg`), and tile highlights (`280 ms` `AnimatedTheme`) without resetting scroll position.

### 5.5 API / Socket / Telemetry Bindings

| Channel | Endpoint / Event / Metric | Notes |
|---|---|---|
| **REST** | `GET /v1/me`, `PATCH /v1/me` | Profile identity, `verifications[]`, `quotas`, `preferences`. |
| **REST** | `GET /v1/me/stats` | `activeCount`, `soldCount`, `totalViews`, `totalSaves`, `totalChats`, `avgResponseTimeMinutes`, `ratingAvg`. |
| **REST** | `GET /v1/me/mcp-status` | `activePatCount`, `connectedOauthClientsCount`, `quota.dailyUsed`, `quota.dailyLimit`. |
| **REST** | `POST /v1/media/upload-url` (`purpose: 'AVATAR'`), `POST /v1/media/:id/complete` | Avatar upload (`320×320` WebP). |
| **Socket `/rt`** | `notification:new`, `agent_action:new`, `agent_action:updated`, `listing:status_changed` | Keeps badge counters & active listing count current in real time. |
| **Telemetry** | `mode_switched`, `notification_opened` | Standard shell navigation events. |

### 5.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Guest** | Sign-in card + Benefits list + Settings link (`/me/settings` accessible without auth). |
| **Loading** | Profile header skeleton + 4 stat card shimmers + 6 quick-grid shimmers. |
| **Authenticated** | Identity card, verification chips, trust stats, AI status pill, 8-tile quick grid. |
| **Unverified Phone (Google User)** | Prominent `cautionAmber` action strip `"Verify mobile number to publish listings"` → `/me/verification`. |
| **Offline** | Cached profile & stats shown with `SxOfflineBanner`; profile editing disabled. |
| **Error** | Non-blocking `SxErrorBanner` above cached profile or full retry card if cache empty. |

### 5.7 Edge Cases

1. **Malayalam Quick-Grid Expansion (`06 §8.2`):** Quick-grid tiles use `IntrinsicHeight` rows (never fixed square `childAspectRatio: 1.0`) so long Malayalam labels (`"നിങ്ങളുടെ AI ബന്ധിപ്പിക്കുക"`, `"സ്ഥിരീകരണ കേന്ദ്രം"`) never clip at `2.0x` font scale.
2. **Stale Badge Sync:** Returning from `/me/listings`, `/me/saved`, `/inbox/agent-actions`, or `/notifications` triggers lightweight counter invalidation so numbers on `/me` match instantly.

### 5.8 Test Acceptance Criteria

1. **Given** an authenticated user with `PHONE` and `EMAIL` verified, 3 active listings, and 1 active PAT opens `/me`, **When** API calls resolve, **Then** identity card displays both verification chips, trust stats (`Active: 3`), AI status pill (`1 active PAT`), and quick-grid shortcuts.
2. **Given** the user switches active mode from `all` to `real_estate` on `/me`, **When** theme updates, **Then** quick-grid icon tints and AI status accents morph to Emerald (`#059669`) within 1 transition without losing scroll state.
3. **Given** an unauthenticated Guest taps `Me` tab, **When** `/me` renders, **Then** Guest teaser appears with `"Sign in"` and `"Settings"` tiles (zero `401` redirect loop).

---

## 6. My Listings & Seller Dashboard (`/me/listings`)

### 6.1 Route & Phase

- **Canonical Route (`00 §12`):** `/me/listings` (`sellox://me/listings?status=ACTIVE|DRAFT|PENDING_REVIEW|RESERVED|SOLD|EXPIRED|REMOVED`).
- **Phase Rollout:**
  - **Phase 1 (MVP):** Status tabs (`ACTIVE`, `DRAFT`, `PENDING_REVIEW`, `RESERVED`, `SOLD`, `EXPIRED`/`REMOVED`), active listing quota bar (`20` Free / `200` Pro), per-listing views/saves/chats counters, Quick Actions (`Edit`, `Publish`, `Duplicate`, `Mark Sold` w/ buyer selector, `Renew`, `Reserve`/`Release`, `Pause`/`Resume`, `Delete`).
  - **Phase 2:** Seller price competitiveness hints (`"Similar items sell 10% lower"` + one-tap `"Drop price"`), `Boost Listing` Razorpay checkout (`BOOST_3D`, `BOOST_7D`, `TOP_7D`), per-listing daily analytics drawer (`GET /v1/listings/:id/analytics`).
  - **Phase 3:** Full Seller Analytics funnel (`7d/30d/90d` views -> saves -> chats -> offers), Pro 200-listing quota, Dealer batch draft review queue.

### 6.2 Entry / Exit

- **Entry Points:** `/me` `"My Listings"` tile, Post-Publish celebration `"Manage Listings"`, `LISTING_EXPIRING` / `LISTING_EXPIRED` push deep links (`sellox://me/listings`).
- **Exit Points:** Tapping an `ACTIVE`/`RESERVED`/`SOLD` row → `/listing/:id`; tapping `DRAFT`/`REJECTED` or `"Edit"` → `/sell/draft/:id`; tapping `"Duplicate"` → creates new draft and pushes `/sell/draft/:newId`; tapping `"+ New Listing"` FAB → `/sell`.

### 6.3 Component & Provider Tree

```text
MyListingsScreen (ConsumerStatefulWidget — Root Navigator)
├── AppBar ("My Listings", [Analytics Funnel (P3)], [+ New Listing])
├── QuotaAndSummaryHeader
│   ├── ActiveQuotaBar ("3 of 20 active listings used" [Free] / "42 of 200" [Pro] + Upgrade CTA P2)
│   └── SummaryKpiStrip (Views | Saves | Chats | Sold in 30d from GET /v1/me/stats)
├── StatusFilterTabBar (Horizontal scrollable chips: Active, Drafts, Under Review, Reserved, Sold, Expired/Removed)
├── ModeFilterChipRow (Optional filter by mode)
└── RefreshIndicator -> ListView.builder
    └── SellerListingCard (extends SxListingListTile)
        ├── MediaThumb + StatusBadge + ExpiringSoonChip ("Expires in 2d") + PromotedChip (P2)
        ├── Title, PublicCode (SX-...), FormattedPrice
        ├── SellerMetricsBar (👁️ views · ♡ saves · 💬 chats · 💰 pendingOffers + [Analytics ↗])
        ├── PriceNudgeBanner (P2: "Similar items sell 10% lower" + [Drop Price] shortcut)
        ├── RejectionReasonBanner (when REJECTED: moderation reason + [Fix & Resubmit])
        └── QuickActionsRow / ActionMenu
            ├── [Edit] / [Duplicate]
            ├── [Mark Sold] -> MarkSoldSheet (select buyerConversationId + soldPriceInr)
            ├── [Renew] (when EXPIRED or <=7d left) / [Pause / Resume]
            └── [Boost Listing (P2)] -> BoostCheckoutSheet (Razorpay) / [Delete]
```

- **Riverpod Providers (`app/lib/features/me/application/`):**
  - `myListingsControllerProvider(ListingStatus status, String? modeFilter)` (`@riverpod` managing cursor-paginated seller listings + optimistic lifecycle updates).
  - `meStatsProvider` (`GET /v1/me/stats` KPI summary).
  - `listingConversationsForSoldProvider(String listingId)` (`GET /v1/conversations?listingId=:id` to populate buyer selector inside `MarkSoldSheet`).
  - `listingAnalyticsProvider(String listingId, int days)` (P2/P3 `GET /v1/listings/:id/analytics`).
  - `boostPlansProvider` (P2 `GET /v1/boost-plans`).

### 6.4 Complete Step-by-Step Functionality Lifecycle

1. **Dashboard Hydration:** Concurrently fetches `GET /v1/me/stats` and `GET /v1/me/listings?status={selectedTab}&limit=20`. Displays active quota bar (`activeCount / quotaLimit`: `20` Free, `200` Pro) with amber highlight when `>= 90%` full and red warning when `100%` full.
2. **Status Tab Switching & Live Socket Updates:** Switching tabs (`ACTIVE`, `DRAFT`, `PENDING_REVIEW`, `RESERVED`, `SOLD`, `EXPIRED`, `REMOVED`) queries `GET /v1/me/listings?status=...`. Subscribes to `/rt` `listing:status_changed` so background `PENDING_REVIEW` quarantines, `EXPIRED` sweeps, or `RESERVED` offer acceptances update cards and tab counts immediately.
3. **Lifecycle Quick Actions (enforcing `10 §3` `ListingMachine` guards):**
   - **Edit:** Opens `/sell/draft/:id` (disabled for `SOLD`/`REMOVED` per `LISTING_NOT_EDITABLE`).
   - **Duplicate:** Calls `POST /v1/listings` copying `categoryKey`, `listingType`, `title`, `description`, `priceInr`, `negotiable`, `condition`, `openToExchange`, `attributes`, `location`, `locationPrecision`, `boundary` into a fresh `DRAFT` (never copying `status`, `soldAt`, or stats) and navigates to `/sell/draft/:newId` (`US-07.03`).
   - **Mark Sold (`ACTIVE` / `RESERVED`):** Opens `MarkSoldSheet`: fetches `GET /v1/conversations?listingId=:id` so seller can pick the Sell-Ox buyer (`buyerConversationId`) or select `"Sold outside Sell-Ox"` (`channel: 'EXTERNAL'`), confirms optional `soldPriceInr` -> `POST /v1/listings/:id/mark-sold` (`Idempotency-Key`). Transitions listing to `SOLD`, declines open offers, cancels open visits, stops active boost, notifies watchers, and advances buyer's `dealStage` to `COMPLETED` (unlocking P3 reviews).
   - **Renew (`EXPIRED` or `ACTIVE` with `<= 7 days` left):** Checks active quota (`20`/`200` if `EXPIRED -> ACTIVE`); calls `POST /v1/listings/:id/renew` (`Idempotency-Key`), extending `expiresAt` by `30d` (`60d` for `real_estate`).
   - **Pause / Resume (`ACTIVE` <-> `PAUSED` `[Proposed]` / `DRAFT`):** Calls `POST /v1/listings/:id/pause` (hides from map/search while keeping `expiresAt`; guarded if an offer is `ACCEPTED`), or resumes via `PATCH` / `publish`.
   - **Reserve / Release (`ACTIVE` <-> `RESERVED`):** Manual hold (`POST /v1/listings/:id/reserve { hours: 24 }`) or release back to `ACTIVE` (`PATCH`).
   - **Delete (`!= SOLD`):** Opens `SxConfirmationSheet` -> `DELETE /v1/listings/:id` -> moves to `REMOVED`.
4. **Per-Listing Analytics & P2 Price Hints:** Tapping `"Analytics"` opens `SellerAnalyticsSheet` showing `GET /v1/listings/:id/analytics` daily views/saves/chats sparkline (`7d`/`30d`) and P2 `priceAdvice`. Tapping `"Drop Price"` on a `priceHint` opens `QuickPriceEditSheet` -> `PATCH /v1/listings/:id` (price drop `>= 5%` triggers `ListingPriceHistory` + `PRICE_DROP` watcher pushes).
5. **Boost Listing (P2 Razorpay Checkout):** Only available for `ACTIVE` listings (`expiresAt > now + 12h`, no equal/higher active boost). Opens `BoostPlanSheet` (`GET /v1/boost-plans`: `BOOST_3D` ₹99, `BOOST_7D` ₹199, `TOP_7D` ₹399) -> `POST /v1/listings/:id/boost` (`Idempotency-Key`) -> opens `checkoutUrl` (Razorpay). Webhook `POST /v1/payments/webhook` activates `Boost`; UI refreshes `GET /v1/listings/:id` on checkout return showing `"Promoted"` badge + expiry.

### 6.5 API / Socket / Telemetry Bindings

| Channel | Endpoint / Event / Metric | Notes |
|---|---|---|
| **REST** | `GET /v1/me/listings`, `GET /v1/me/stats` | Paginated seller inventory + `sellerStats` + 30d KPI rollup. |
| **REST** | `POST /v1/listings` (Duplicate), `PATCH /v1/listings/:id` (Quick price drop / release), `DELETE /v1/listings/:id` | Inventory mutations. |
| **REST** | `POST /v1/listings/:id/mark-sold`, `/reserve`, `/renew`, `/pause` (`[Proposed]`) | Lifecycle transitions (`10 §3`). |
| **REST (P2)** | `GET /v1/listings/:id/analytics`, `GET /v1/boost-plans`, `POST /v1/listings/:id/boost` | Funnel daily series & Razorpay boost order creation. |
| **REST** | `GET /v1/conversations?listingId=:id` | Populate buyer selector in `MarkSoldSheet`. |
| **Socket `/rt`** | `listing:status_changed`, `offer:updated` | Live status badge & pending offer counter updates. |
| **Telemetry (`01 §10`)** | `listing_status_updated`, `boost_checkout_started`, `sell_started` (`source: duplicate`) | Tracks `from_status`, `to_status`, `sold_via_sellox`, `days_active`. |

### 6.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Loading** | Quota bar shimmer + 4 seller listing skeleton cards. |
| **Empty (Tab)** | Status-specific `SxEmptyState` (e.g., on `ACTIVE`: `"No live listings yet"`, CTA `"Post a Listing"` -> `/sell`; on `SOLD`: `"Items you mark sold appear here"`). |
| **Quota Full (`20/20`)** | Red quota bar `"20/20 active limit reached"` — `Renew`, `Resume`, and `Publish` show inline prompt `"Mark an item sold or upgrade to Pro (200)"`. |
| **Expiring Soon (`<= 3d`)** | Amber pill `"Expires in 2 days"` + prominent inline `[Renew Free]` button. |
| **Pending Boost Checkout** | Returning from Razorpay polls listing status up to 5× (1s interval) for webhook activation confirmation. |
| **Offline** | Cached list visible with `SxOfflineBanner`; lifecycle mutations disabled. |

### 6.7 Edge Cases

1. **Expired -> Renew at Quota Limit:** `POST /v1/listings/:id/renew` from `EXPIRED` fails with `429 QUOTA_EXCEEDED` if seller already has `20` `ACTIVE` listings (`200` Pro); UI explains cleanly without losing the expired row.
2. **Boost Paid While Simultaneously Marked Sold (`10 §14.4`):** Backend payment webhook detects `listing.status != ACTIVE` and issues automated gateway refund (`BoostStatus.REFUNDED`).
3. **Sold Item Protections:** `SOLD` listings hide `Edit`, `Pause`, `Renew`, `Boost`, and `Delete` actions; only `Duplicate` and `View Listing` remain enabled.
4. **Pending Review Clarity:** `PENDING_REVIEW` cards clearly state `"Automated/safety review in progress — buyers cannot see this yet"`.

### 6.8 Test Acceptance Criteria

1. **Given** Seller has 3 `ACTIVE` listings and taps **Mark Sold** on listing A, selects Buyer 1's conversation in `MarkSoldSheet`, and confirms, **When** `POST /v1/listings/:id/mark-sold` returns `200`, **Then** listing A moves from `ACTIVE` tab to `SOLD` tab, quota bar decrements `3 -> 2`, and `listing_status_updated` fires.
2. **Given** an `EXPIRED` listing on `/me/listings`, **When** Seller taps **Renew** while under active quota, **Then** `POST /v1/listings/:id/renew` returns `200 ACTIVE` with refreshed `expiresAt` (`+30d` or `+60d` real estate).
3. **Given** Seller taps **Duplicate** on an existing `motors.bike` listing, **When** `POST /v1/listings` completes, **Then** a new `DRAFT` opens at `/sell/draft/:newId` with copied category/attributes/location and zero copied `sold`/`boost` state.
4. **Given** an `ACTIVE` listing has a P2 `priceHint` and Seller taps **Drop Price** (`-10%`), **When** `PATCH /v1/listings/:id` succeeds, **Then** price updates on card and backend logs `ListingPriceHistory` + enqueues `PRICE_DROP` alerts.

---

## 7. Saved / Watchlist (`/me/saved`)

### 7.1 Route & Phase

- **Canonical Route (`00 §12`):** `/me/saved` (`sellox://me/saved`).
- **Phase Rollout:**
  - **Phase 1 (MVP):** Watchlist grid/list toggle, live price-drop calculation (`priceAtWatchInr` vs `currentPriceInr`, e.g., `"₹5,000 down"`), dimmed `SOLD` / `EXPIRED` / `REMOVED` overlay + `"Find Similar"`, swipe/tap unsave with Undo toast, Compare multi-select mode (`2–4` items → `/compare?ids=...`), offline watchlist disk cache.
  - **Phase 2:** Automated `PRICE_DROP` push notifications (`>= 5%` drop) + `LISTING_SOLD_WATCHED` push deep links.

### 7.2 Entry / Exit

- **Entry Points:** `/me` `"Saved"` tile, `PRICE_DROP` / `LISTING_SOLD_WATCHED` notification taps, optional shortcut from `/browse`.
- **Exit Points:** Tapping an active card → `/listing/:id`; tapping `"Find Similar"` → `/browse?mode=...&category=...&lat=...&lng=...` (or `/listing/:id` similar sheet); tapping `"Compare (N)"` → `/compare?ids=id1,id2,...`.

### 7.3 Component & Provider Tree

```text
SavedItemsScreen (ConsumerStatefulWidget — Root Navigator)
├── AppBar ("Saved Items (N)", [Grid/List Toggle], [Compare Select Mode Toggle], [Alerts -> /me/alerts])
├── SxOfflineBanner (renders cached watchlist when offline)
├── CompareModeBanner (shown during multi-select: "Pick 2-4 listings of same/any mode to compare")
├── RefreshIndicator -> GridView / ListView
│   └── WatchlistItemCard (SxListingGridCard or SxListingListTile)
│       ├── MediaThumb + ModeBadge (if mixed modes)
│       ├── PriceDropPill (greatDealSoft: "₹6,000 down (-10%)" + strikethrough priceAtWatchInr)
│       ├── StatusDimOverlay (40% scrim + dark pill "SOLD" / "EXPIRED" / "UNAVAILABLE" + [Find Similar] + [Remove])
│       ├── CompareSelectionCheckbox (shown only in Compare multi-select mode)
│       └── WatchHeartToggle / Dismissible Swipe-to-Unsave
└── FloatingCompareBar (visible in Compare mode when selected.length >= 2 -> SxPrimaryButton "Compare (N)")
```

- **Riverpod Providers (`app/lib/features/saved/application/`):**
  - `watchlistControllerProvider` (`@riverpod` managing cursor-paginated `WatchlistEntry[]` + `DiskJsonCache` SWR + optimistic remove/restore).
  - `watchlistLayoutProvider` (`grid | list` persisted in `SharedPreferences`).
  - `compareSelectionProvider` (holds up to 4 selected IDs for multi-select Compare mode, synced or isolated from `compareTrayProvider`).
  - `realtimeControllerProvider` (updates item status live on `listing:status_changed`).

### 7.4 Complete Step-by-Step Functionality Lifecycle

1. **Load & Price-Drop Calculation:** Reads cached watchlist from `DiskJsonCache` immediately, then fetches `GET /v1/watchlist?limit=20`. For each entry where `listing.status == ACTIVE` and `currentPriceInr < priceAtWatchInr` (and `priceAtWatchInr > 0`), computes `priceDropInr = priceAtWatchInr - currentPriceInr` and renders `"₹{formatted} down"` badge (`greatDealSoft` / `greatDealText`) beside strikethrough original watched price (`"Was ₹60,000"`).
2. **Dimmed Sold / Expired Overlay & "Find Similar":** When `listing.status` is `SOLD`, `EXPIRED`, or `REMOVED`, card thumbnail dims to `40%` opacity with a crisp status pill (`"SOLD"`, `"EXPIRED"`, `"REMOVED"`), disabling direct price-drop badges and surfacing two clear actions:
   - `"Find Similar"` → calls `GET /v1/listings/:id/similar` or deep-links into `/browse?mode={modeKey}&category={categoryKey}&priceMax={priceInr*1.2}` near the item's locality.
   - `"Remove"` → immediately unwatches (`DELETE /v1/watchlist/:listingId`).
3. **Optimistic Unsave (Swipe or Heart Tap):**
   - Swiping `Dismissible` or tapping heart removes item from UI state immediately and fires `DELETE /v1/watchlist/:listingId`.
   - Displays `SxToast("Removed from Saved", action: "Undo", duration: 5s)`. Tapping `"Undo"` fires `PUT /v1/watchlist/:listingId` and restores the entry cleanly; API failure rolls back removal with `SxErrorBanner`.
4. **Compare Multi-Select Mode:**
   - Tapping `"Compare"` icon in AppBar switches cards into selection mode (`checkbox` overlay, max `4` items per `01 §7.3`).
   - Selecting `>= 2` items (ideally matching mode/category; displays soft hint if mixing incompatible modes like `real_estate` + `motors`) enables floating `"Compare (N)"` pill → navigates to `/compare?ids=...`.
5. **Realtime Updates:** Listening to `/rt` `listing:status_changed` flips an item to dimmed `SOLD`/`EXPIRED` overlay live without pull-to-refresh.

### 7.5 API / Socket / Telemetry Bindings

| Channel | Endpoint / Event / Metric | Notes |
|---|---|---|
| **REST** | `GET /v1/watchlist` | `?limit=20&cursor=`; returns `priceAtWatchInr`, `currentPriceInr`, `priceDropInr`, `priceDropPct`, `listing`. |
| **REST** | `PUT /v1/watchlist/:listingId`, `DELETE /v1/watchlist/:listingId` | Idempotent watch/unwatch (`Undo` support). |
| **REST** | `GET /v1/listings/:id/similar` | Powers `"Find Similar"` on sold/expired items. |
| **Socket `/rt`** | `listing:status_changed` | Live updates when watched item sells or expires. |
| **Telemetry (`01 §10`)** | `listing_watched` (`action: remove\|add`), `compare_item_added`, `compare_viewed` | Source tagged as `'saved'`. |

### 7.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Loading** | Grid/list of 4 `SxSkeletonCard` placeholders. |
| **Empty** | `SxEmptyState` (`"No saved items yet"`, `"Tap the heart on any listing to track price drops."`, CTA `"Explore Nearby"` → `/explore`). |
| **Active (Price Drop)** | Green `"₹X down"` pill + strikethrough `priceAtWatchInr`. |
| **Sold / Expired / Removed** | Dimmed `40%` image + status badge + `"Find Similar"` & `"Remove"` buttons. |
| **Compare Select Active** | Checkboxes on cards + floating `"Compare (2/4)"` bar; tapping 5th card shows toast `"Max 4 listings can be compared"`. |
| **Offline** | Cached saved items readable with `SxOfflineBanner`; unsave queues or prompts connection. |

### 7.7 Edge Cases

1. **Giveaway / Free Items (`priceAtWatchInr == 0`):** Guard against `0` denominator when computing `priceDropPct`; never render `"-₹0 down"` pill.
2. **Price Increased Since Saved (`currentPriceInr > priceAtWatchInr`):** Show current price silently without a price-drop badge (never show negative savings).
3. **Mixed Categories in Compare Mode:** Warn gently (`"Select items in the same category for spec comparison"`) if user selects e.g. a Bike and a Sofa, or auto-filter selectable cards to the first selected item's `modeKey`/`categoryKey`.

### 7.8 Test Acceptance Criteria

1. **Given** User watched a scooter at `₹60,000` and seller later lowered price to `₹54,000`, **When** User opens `/me/saved`, **Then** card renders `₹54,000`, strikethrough `₹60,000`, and `"₹6,000 down (-10%)"` badge.
2. **Given** a watched item transitioned to `SOLD`, **When** rendered in `/me/saved`, **Then** card displays dimmed `SOLD` overlay with `"Find Similar"` CTA navigating to comparable active items.
3. **Given** User swipes to unsave an item and taps **Undo** in `SxToast`, **When** Undo runs, **Then** `PUT /v1/watchlist/:listingId` restores the item immediately.
4. **Given** User enters Compare multi-select mode, picks 2 laptops, and taps **Compare (2)**, **When** tapped, **Then** router navigates to `/compare?ids=id1,id2`.

---

## 8. Saved Searches & Alerts (`/me/alerts`)

### 8.1 Route & Phase

- **Canonical Route (`00 §12`):** `/me/alerts`.
- **Phase Rollout:**
  - **Phase 1 (MVP):** Saved search alert cards with mode pill, radius circle preview, frequency picker (`INSTANT`, `DAILY`, `OFF`), Pause/Resume toggle, unread match count + `"View Matches"` deep link into `/browse` or `/explore`, quota indicator.
  - **Phase 2:** Drawn polygon mini-map preview (`polygon != null`), `WEEKLY` Monday `08:00 IST` digest frequency option, Quiet Hours (`22:00–07:00 IST`) quick link to `/me/settings`.

### 8.2 Entry / Exit

- **Entry Points:** `/me` `"Alerts"` tile, `/me/saved` quick link, `"Manage Alerts"` link after creating a search from `/explore` or `/browse`, `NEW_MATCH` notification deep link.
- **Exit Points:** Tapping `"View Matches"` hydrates filters/area and navigates to `/browse` (or `"Map"` icon → `/explore`); tapping `"Quiet Hours & Push Prefs"` → `/me/settings`.

### 8.3 Component & Provider Tree

```text
AlertSettingsScreen (ConsumerWidget — Root Navigator)
├── AppBar ("Saved Searches & Alerts", [Quiet Hours -> /me/settings])
├── QuotaUsageBanner ("4 of 10 alerts used (Free)" / "Pro: 50" — see §13 quota note)
├── QuietHoursSummaryStrip (P2: "Quiet hours: 10:00 PM - 7:00 AM IST [Edit]")
├── SxOfflineBanner (when offline)
└── RefreshIndicator -> ListView.builder
    └── SavedSearchAlertCard (SxElevation.level1, radius 12dp)
        ├── CardTopRow (ModePill + CategoryLabel + UnreadMatchesBadge ["3 new"] + Pause/Resume Switch)
        ├── TitleAndAreaRow
        │   ├── MiniSpatialPreview (72x72dp static/vector FlutterMap preview: RadiusCircle OR DrawnPolygon)
        │   └── Column (Alert Name [editable], FilterSummaryChips ["<= ₹50L", "2020+", "Petrol"], LastMatchedIST)
        ├── FrequencySelectorRow ([Instant] [Daily (8 AM)] [Weekly (Mon, P2)] [Off])
        └── CardActionFooter ([View Matches -> /browse] [Show on Map -> /explore] [Rename / Delete])
```

- **Riverpod Providers (`app/lib/features/alerts/application/`):**
  - `savedSearchesControllerProvider` (`@riverpod` managing `List<SavedSearchDto>`, optimistic `PATCH /v1/saved-searches/:id`, `DELETE /v1/saved-searches/:id`).
  - `exploreFilterProvider` & `browseFilterProvider` (target filter stores hydrated on `"View Matches"`).
  - `activeModeProvider` (switched cleanly to saved search's `modeKey` when opening matches).

### 8.4 Complete Step-by-Step Functionality Lifecycle

1. **Load Alerts & Quota Meter:** Calls `GET /v1/saved-searches` and reads `quotas.savedSearchesUsed` / `savedSearchesLimit` from `GET /v1/me`. Displays progress indicator (`Free: 10` [or `25` per `04 §2.8` — reconciled in §13] / `Pro: 50` [or `100`]).
2. **Spatial Mini-Preview (`MiniSpatialPreview`):**
   - If `savedSearch.polygon != null` (P2 lasso area): renders non-interactive mini `FlutterMap` (or crisp normalized vector preview over cached tile) fitting `PolygonLayer` bounds in `mode.primary`.
   - Otherwise (`center + radiusKm`): renders `CircleLayer` centered at `center` showing `"{radiusKm} km radius"` pill.
3. **Frequency Selection & Pause/Resume Toggle:**
   - Tapping `INSTANT`, `DAILY` (`08:00 IST`), `WEEKLY` (`Mon 08:00 IST`, P2), or `OFF` fires optimistic update + `PATCH /v1/saved-searches/:id { alertFrequency }`.
   - Toggling the Pause/Resume `Switch` fires `PATCH /v1/saved-searches/:id { isPaused: !current }` (`10 §10`), immediately dimming frequency chips when paused while preserving saved filters and polygon.
4. **"View Matches" Deep Link into `/browse` or `/explore`:**
   - Tapping `"View Matches"` (or `"Show on Map"`):
     1. Switches `activeModeProvider` to `savedSearch.modeKey`.
     2. Writes `categoryKey`, `filtersJson` (`priceMin`, `priceMax`, `condition[]`, `attr.*`, `q`), and spatial bounds (`center`, `radiusKm`, or `polygon`) directly into `browseFilterProvider` and `exploreFilterProvider`.
     3. Navigates to `/browse` (list) or `/explore` (map centered on the saved search bounds) so the user lands directly on live matching listings.
5. **Rename & Delete:** Overflow menu lets seller rename (`name` `1..80` chars via `PATCH /v1/saved-searches/:id`) or delete (`SxConfirmationSheet` -> `DELETE /v1/saved-searches/:id`).

### 8.5 API / Socket / Telemetry Bindings

| Channel | Endpoint / Event / Metric | Notes |
|---|---|---|
| **REST** | `GET /v1/saved-searches` | Lists caller's saved searches with `unreadMatchesCount` & spatial geometry. |
| **REST** | `PATCH /v1/saved-searches/:id` | Updates `name`, `alertFrequency`, `isPaused`. |
| **REST** | `DELETE /v1/saved-searches/:id` | Soft-deletes (`deletedAt = now()`, stops alerts). |
| **REST** | `GET /v1/me` | Reads `quotas.savedSearchesUsed` & `savedSearchesLimit`. |
| **Socket `/rt`** | `notification:new` (`type == NEW_MATCH`) | Increments `unreadMatchesCount` live while screen is open. |
| **Telemetry (`01 §10`)** | `notification_opened`, `saved_search_created` | Tracks alert frequency edits and `"View Matches"` launches. |

### 8.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Loading** | Quota banner skeleton + 3 saved search card skeletons. |
| **Empty** | `SxEmptyState` (`"No saved search alerts"`, `"Draw an area on the map or filter in Browse and tap Save Search to get instant alerts."`, CTA `"Explore Map"` → `/explore`). |
| **Active (`INSTANT`/`DAILY`/`WEEKLY`)** | Mode pill, mini radius/polygon map, filter chips, highlighted active frequency pill, `"View Matches"`. |
| **Paused / `OFF`** | Muted card header `"Paused"` pill; frequency chips disabled/dimmed until resumed. |
| **Quota Reached** | Amber banner `"Alert limit reached — delete an unused search or upgrade to Pro"` linking cleanup. |
| **Offline** | Cached alerts rendered read-only with `SxOfflineBanner`; frequency/pause toggles disabled. |

### 8.7 Edge Cases

1. **Quota Reconciliation (`10/50` vs `25/100`):** Display dynamically from `GET /v1/me` (`quotas.savedSearchesLimit`) rather than hardcoding `10` or `25` in Flutter; see §13 for Architect reconciliation between `10 Free / 50 Pro` and `04 §2.8` (`25 Free / 100 Pro`).
2. **Phase 1 `WEEKLY` Gate:** While P2 features are disabled (`bootstrapProvider.features`), hide or show `"Phase 2"` lock tag on `WEEKLY` frequency option (`INSTANT`, `DAILY`, `OFF` active in P1).
3. **Deleted Category Schema Migration:** If a saved search references a deprecated/disabled category, show warning `"Category updated — tap to refine filters"` rather than crashing filter hydration.

### 8.8 Test Acceptance Criteria

1. **Given** User has 2 saved searches (`1` `real_estate` polygon, `1` `motors` 10 km radius), **When** `/me/alerts` loads, **Then** both cards render mode pills, accurate polygon/radius mini-previews, filter summary chips, and match counts.
2. **Given** User changes alert #1 from `DAILY` to `INSTANT` and taps **Pause** on alert #2, **When** `PATCH /v1/saved-searches/:id` returns `200`, **Then** both changes persist across screen reload.
3. **Given** User taps **View Matches** on a `motors.scooter` Kazhakkoottam alert, **When** `/browse` opens, **Then** `activeModeProvider` switches to `motors`, filters match `savedSearch.filtersJson`, and results scope to the saved radius/polygon.

---

## 9. Connect Your AI (`/me/ai`, alias `/me/connect-ai`)

### 9.1 Route & Phase

- **Canonical Route (`00 §12`):** `/me/ai` (`sellox://me/ai`).
- **Redirect Alias (`07 §4.2`):** `/me/connect-ai` → redirects via `GoRouter` to `/me/ai`.
- **Phase Rollout:**
  - **Phase 1 (MVP):** Hero onboarding explainer (`"Ask Claude or Gemini about plots near Technopark"`), Create PAT (`sx_pat_*`) with label + read scopes (`listings:read`, `market:read`, `account:read`) + expiry (`7..365 days`) + show-once copy banner, One-Tap Config Snippets (`Claude Desktop`, `Claude.ai`, `Gemini CLI`, `ChatGPT`, `Cursor`, `VS Code`, Generic HTTP + `npx @sellox/mcp-stdio`), daily quota meter (`600/day` Free, `10,000/day` Pro), MCP Audit Log viewer (`GET /v1/me/mcp-activity`), Revoke single PAT + **Revoke All** panic button.
  - **Phase 2:** OAuth 2.1 + PKCE Connected Clients management (`GET /v1/me/mcp-clients`, `DELETE /v1/me/mcp-clients/:id`), write scopes (`listings:write`, `alerts:write`, `offers:write`, `chats:read`, `chats:write`), optional inline MCP elicitation policy toggle (`05 §6.1`).
  - **Phase 3:** Per-client granular tool policies (`PATCH /v1/me/mcp-clients/:id`: `blockedTools`, `alwaysAskTools` per `05 §6.3`).

### 9.2 Entry / Exit

- **Entry Points:** `/me` `"Connect Your AI"` tile or `AiConnectionStatusPill`, `/onboarding` `"Learn about AI Connect"` card, `/inbox/agent-actions` settings shortcut, `05 §9.7` troubleshooting deep link.
- **Exit Points:** Back to `/me`; tapping `"Agent Action Inbox"` link pushes `/inbox/agent-actions`; tapping `"Upgrade to Pro (10,000/day)"` opens Pro checkout (P2).

### 9.3 Component & Provider Tree

```text
ConnectAiScreen (ConsumerStatefulWidget — Root Navigator)
├── AppBar ("Connect Your AI (MCP)", [Refresh], [Agent Inbox -> /inbox/agent-actions])
├── SxOfflineBanner
└── RefreshIndicator -> ListView
    ├── AiHeroExplainerCard
    │   ├── Headline ("Use Sell-Ox inside Claude, Gemini, ChatGPT or Cursor")
    │   └── TryAskingPromptCarousel (tap to copy: "Find best-value plots near Technopark...", etc.)
    ├── McpStatusAndQuotaCard (from GET /v1/me/mcp-status)
    │   ├── EndpointCopyRow ("https://mcp.sellox.app/mcp" + Online Green Dot + [Copy URL])
    │   ├── DailyCallsMeter ("48 / 600 calls today (Free)" or "10,000 (Pro)" + IST reset countdown)
    │   └── ExportRowsMeter (P2: "0 / 2,000 export rows today")
    ├── ShowOncePatBanner (visible ONLY immediately after POST /v1/me/api-tokens)
    │   ├── SecurityWarning ("Copy this token now — it won't be shown again")
    │   ├── RawTokenMonoBox ("sx_pat_9f4a..." + [Copy Token] + [Dismiss])
    ├── OneTapConfigSnippetsSection
    │   ├── ClientTabStrip ([Claude Desktop] [Claude.ai] [Gemini CLI] [ChatGPT] [Cursor] [VS Code])
    │   └── ConfigCodeCard (JetBrains Mono JSON/stdio snippet auto-filled if ShowOnce open + [Copy Config])
    ├── PersonalAccessTokensSection ([+ Generate PAT] button -> CreatePatSheet)
    │   └── PatTokenTile[] (label, tokenPrefix sx_pat_9f4a..., ScopePills, lastUsedAt IST, expiresAt, [Revoke])
    ├── ConnectedOAuthClientsSection (P2/P3, from GET /v1/me/mcp-clients)
    │   └── OAuthClientTile[] (clientName, grantedScopes, lastUsedAt, [Policies (P3)], [Disconnect])
    ├── McpAuditLogSection (from GET /v1/me/mcp-activity; filter by tool)
    │   └── AuditLogRow[] (toolName, clientName, scopesUsed, durationMs, resultCount, status pill, IST timestamp)
    └── EmergencyRevokeAllCard
        └── SxSecondaryButton(destructive: true, "Revoke All AI Access (Panic)" -> SxConfirmationSheet)
```

- **Riverpod Providers (`app/lib/features/ai_connect/application/`):**
  - `connectAiControllerProvider` (`@riverpod` aggregating `GET /v1/me/mcp-status`, `GET /v1/me/api-tokens`, `GET /v1/me/mcp-clients`, `GET /v1/me/mcp-activity`).
  - `newlyMintedPatProvider` (`StateProvider<String?>` — kept strictly in volatile RAM only while show-once banner is displayed; cleared on dismiss or screen dispose, **never** persisted to disk/prefs!).
  - `selectedSnippetClientProvider` (`claudeDesktop | claudeWeb | geminiCli | chatgpt | cursor | vscode`).
  - `mcpAuditPaginationProvider(String? toolFilter)` (cursor-paginated `McpAuditLog` stream).

### 9.4 Complete Step-by-Step Functionality Lifecycle

```mermaid
sequenceDiagram
    actor U as "User (Flutter /me/ai)"
    participant APP as "ConnectAiController"
    participant API as "Fastify API (/v1/me/*)"
    participant REDIS as "Upstash Redis"
    participant DB as "Neon Postgres"
    participant AI as "Claude / Gemini / Cursor"
    participant MCP as "MCP Server (mcp/)"

    U->>APP: "Open /me/ai"
    par "Parallel Hydration"
        APP->>API: "GET /v1/me/mcp-status"
        APP->>API: "GET /v1/me/api-tokens"
        APP->>API: "GET /v1/me/mcp-activity?limit=20"
        opt "P2 OAuth enabled"
            APP->>API: "GET /v1/me/mcp-clients"
        end
    end
    API-->>APP: "Endpoint URL, Quota (used/600 or 10000), PAT prefixes, Audit rows"

    U->>APP: "Tap + Generate PAT (label='Claude Laptop', scopes=['listings:read','market:read'], 90d)"
    APP->>API: "POST /v1/me/api-tokens"
    API->>DB: "Generate sx_pat_<prefix>_<32B>, store SHA-256 hash only in api_tokens"
    API-->>APP: "201 { tokenMeta, rawToken: 'sx_pat_...' } (returned ONCE)"
    APP->>APP: "Hold rawToken in volatile RAM -> ShowOncePatBanner + inject into Config Snippet"
    U->>APP: "Tap Copy Config on [Claude Desktop] / [Gemini CLI] -> paste into client"

    AI->>MCP: "POST /mcp (Bearer sx_pat_..., tools/call search_listings)"
    MCP->>REDIS: "Check auth:pat:{sha256} + INCR mcp:quota:calls:{userId}:{YYYYMMDD}"
    MCP-->>AI: "200 JSON-RPC result (PII & exact locations stripped)"
    MCP->>DB: "Buffered insert into mcp_audit_logs"

    U->>APP: "Pull-to-refresh Audit Log"
    APP->>API: "GET /v1/me/mcp-activity"
    API-->>APP: "200 [{ tool: 'search_listings', durationMs: 42, resultCount: 14, status: 'OK' }]"

    opt "Security Panic: Tap Revoke All AI Access"
        U->>APP: "Confirm SxConfirmationSheet ('Revoke ALL tokens & clients?')"
        APP->>API: "DELETE /v1/me/api-tokens/:id (all) + DELETE /v1/me/mcp-clients/:id (all)"
        API->>DB: "Set revokedAt = NOW()"
        API->>REDIS: "DEL auth:pat:{sha256} & auth:oat:{sha256}"
        AI->>MCP: "Next /mcp call -> 401 UNAUTHORIZED within <100ms"
    end
```

1. **Onboarding Explainer & Quota Meter:**
   - Hero section explains what connecting an AI unlocks (`"Ask Claude or Gemini about plots near Technopark, compare 6 bikes, or track price trends"`) with 1-tap copyable starter prompts (`Try it`).
   - `McpStatusAndQuotaCard` renders live server health (`ONLINE`), copyable endpoint URL (`https://mcp.sellox.app/mcp`), and daily usage meter (`dailyUsed / 600` Free or `dailyUsed / 10,000` Pro) plus UTC midnight reset time converted to `Asia/Kolkata` (`05:30 AM IST`).
2. **Create Personal Access Token (`sx_pat_*`) + Show-Once Copy Banner:**
   - Tapping `"+ Generate PAT"` opens `CreatePatSheet`:
     - **Label (`name`):** `2..60` chars (e.g. `"Claude Desktop Home"`).
     - **Scopes (`McpScope[]`):** Plain-language checkboxes (`listings:read`, `market:read`, `account:read` enabled in **P1**; `listings:write`, `alerts:write`, `offers:write`, `chats:read`, `chats:write` marked `"Phase 2"` & disabled when `mcpWrites == false`).
     - **Expiry (`expiresInDays`):** Quick chips `30 days`, `90 days` (default), `180 days`, `365 days` (`7..365` per `04 §2.12`).
   - Submitting calls `POST /v1/me/api-tokens`. Server returns `rawToken` (`sx_pat_...`) **one time only** (DB retains solely `SHA-256`).
   - `ShowOncePatBanner` highlights the token in `JetBrains Mono` with `"Copy Token"` and warning `"Save this token now — Sell-Ox cannot display it again"`. While `newlyMintedPatProvider != null`, the One-Tap Config Snippets automatically substitute `<YOUR_SELLOX_PAT>` with the new token for 1-tap copy; dismissing the banner or leaving `/me/ai` permanently wipes `newlyMintedPatProvider` from memory.
3. **One-Tap Client Config Snippets (`05 §9`):**
   - Renders ready-to-copy snippets matching exact `05 §9` formats:
     - **Claude Desktop:** `claude_desktop_config.json` spawning `npx -y @sellox/mcp-stdio` with `SELLOX_MCP_URL` & `SELLOX_PAT`.
     - **Claude.ai:** Remote URL `https://mcp.sellox.app/mcp` (P1 custom bearer header; P2 OAuth 2.1 native connector).
     - **Gemini CLI:** `~/.gemini/settings.json` (`httpUrl` + `Authorization: Bearer ...` + `Accept-Language`).
     - **ChatGPT:** Developer Mode MCP Connector instructions (`OAuth` in P2).
     - **Cursor:** `.cursor/mcp.json` (`url` + `${env:SELLOX_PAT}`).
     - **VS Code:** `.vscode/mcp.json` (`${input:sellox_pat}` secure prompt input).
4. **OAuth Connected Clients & Per-Client Policies (`P2` / `P3`):**
   - Lists OAuth 2.1 clients from `GET /v1/me/mcp-clients` with granted scopes and `lastUsedAt`.
   - `"Disconnect"` calls `DELETE /v1/me/mcp-clients/:id`, revoking consent + refresh/access tokens.
   - **P3 Per-Client Policy Modal (`PATCH /v1/me/mcp-clients/:id`):** Lets users configure `blockedTools[]` (`NEVER_ALLOW`), `alwaysAskTools[]`, and `"Allow inline MCP elicitation"` — enforcing the hard safety ceiling (`SEND_OFFER`, `PUBLISH_LISTING`, `MARK_SOLD`, `ASK_QUESTION`, `UPDATE_LISTING` can **never** auto-allow per `05 §6.3`).
5. **MCP Audit Log Viewer (`GET /v1/me/mcp-activity`):**
   - Cursor-paginated chronological log showing tool name (`search_listings`, `estimate_price`, etc.), client name, scopes used, latency (`durationMs`), `resultCount`, status pill (`OK`, `APPROVAL_REQUIRED`, `ERROR`, `QUOTA_EXCEEDED`), and IST timestamp; filterable by `?tool=`.
6. **Instant Revoke & Revoke All Panic Button:**
   - Single PAT `"Revoke"` calls `DELETE /v1/me/api-tokens/:id` (or `POST /v1/me/api-tokens/revoke-all` `[Proposed]` / sequential batch delete across all active PATs and OAuth clients when user triggers the red **"Revoke All AI Access"** panic button via `SxConfirmationSheet`). Clears Redis token caches immediately (`< 100 ms`).

### 9.5 API / Socket / Telemetry Bindings

| Channel | Endpoint / Event / Metric | Notes |
|---|---|---|
| **REST** | `GET /v1/me/mcp-status` | Server status, `mcpEndpointUrl`, `writesEnabled`, `oauthEnabled`, daily call/export quota. |
| **REST** | `GET /v1/me/api-tokens`, `POST /v1/me/api-tokens`, `DELETE /v1/me/api-tokens/:id` | List metadata, mint show-once PAT, immediate revoke. |
| **REST** | `GET /v1/me/mcp-activity` (canonical for `/v1/mcp/audit`) | `?tool=&limit=20&cursor=` audit log stream. |
| **REST (P2/P3)** | `GET /v1/me/mcp-clients`, `DELETE /v1/me/mcp-clients/:id`, `PATCH /v1/me/mcp-clients/:id` (`P3`) | Connected OAuth 2.1 apps & per-client tool policies. |
| **Telemetry (`01 §10`)** | `mcp_token_created`, `mcp_oauth_authorized` | Never logs raw token string (`01 §10.1`). |

### 9.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Loading** | Quota meter shimmer + 2 token card shimmers + 4 audit row shimmers. |
| **No Tokens Yet** | Prominent Hero CTA `"+ Generate Your First PAT"` + anonymous try-out tip (`30 calls/hr`). |
| **Show-Once Token Active** | Highlighted green/amber callout card with raw `sx_pat_*`, copy button, and auto-injected config snippets. |
| **Audit Log Empty** | `"No AI tool activity yet — copy a config above and ask your AI about Sell-Ox!"` |
| **Quota Near / Exceeded** | Meter turns amber (`>= 80%`) or red (`100%`) showing exact reset countdown (`05:30 IST`) + P2 Pro upgrade (`10,000/day`). |
| **Offline** | `SxOfflineBanner`; cached snippets remain copyable, token creation & revocation disabled until online. |

### 9.7 Edge Cases

1. **Max 10 Active PATs (`04 §2.12`):** Attempting to create an 11th PAT returns `429 QUOTA_EXCEEDED`; UI instructs user to revoke an unused token first.
2. **Phase 1 Write-Scope Rejection:** Even if an old build attempts `POST /v1/me/api-tokens` with `listings:write` in P1, server rejects `403 FORBIDDEN`; UI keeps write-scope checkboxes disabled until `mcpStatus.writesEnabled == true`.
3. **Never Persist Raw PAT on Device:** `newlyMintedPatProvider` lives only in RAM and clears automatically on `dispose()` or `ShowOncePatBanner` dismissal so OS backups/caches never retain secrets.
4. **Revoke All Partial Failure Resilience:** If batch revocation uses parallel `DELETE` calls and one fails transiently, show exact count remaining and keep `"Retry Revoke Remaining"` active.

### 9.8 Test Acceptance Criteria

1. **Given** an authenticated user on `/me/ai` taps **Generate PAT**, enters `"Cursor Dev"`, picks `listings:read` + `market:read`, `90 days`, and submits, **When** `POST /v1/me/api-tokens` returns `201`, **Then** `ShowOncePatBanner` displays `sx_pat_*` once, Cursor config snippet reflects the token until dismissed, and subsequent `GET /v1/me/api-tokens` displays only `tokenPrefix` (`sx_pat_...`).
2. **Given** an AI client calls `search_listings` via `/mcp` using that PAT, **When** the user pulls to refresh `/me/ai`, **Then** `dailyUsed` increments by `1` and `GET /v1/me/mcp-activity` displays the new `search_listings` audit row with latency and result count.
3. **Given** the user taps **Revoke All AI Access** and confirms, **When** revocation finishes, **Then** active PAT count drops to `0`, Connected Clients clears, and the next `/mcp` call with the old PAT fails with `401 UNAUTHORIZED`.

---

## 10. Verification Centre (`/me/verification`)

### 10.1 Route & Phase

- **Canonical Route (`00 §12`):** `/me/verification` (`?requiredFor=sell&from=<encoded_route>`).
- **Phase Rollout:**
  - **Phase 1 (MVP):** Trust Tier summary card, `PHONE` verified badge + Phone OTP linking flow (`purpose: PHONE_CHANGE` for Google-only sign-in users), `EMAIL` verification OTP flow (`POST /v1/verification/email/request`, `POST /v1/verification/email/verify`).
  - **Phase 3:** `GOVT_ID` compliant KYC verification (`POST /v1/verification/govt-id` via DigiLocker / Driving License / Passport), `DEALER_GST` verification (`[Proposed]` in `10 §1.4`).

### 10.2 Entry / Exit

- **Entry Points:** `/me` `"Verification"` tile or trust chips, `VerifyPhoneNudgeBanner` on `/me`, `appRedirectGuard` redirecting a Google-only user attempting to enter `/sell` (`/me/verification?requiredFor=sell&from=%2Fsell`).
- **Exit Points:** Back arrow pops to `/me`; if entered with `?requiredFor=sell&from=...` and `PHONE` transitions to `VERIFIED`, auto-redirects cleanly via `DeepLinkNormalizer.sanitizeInternalRedirect(from)` straight into `/sell`.

### 10.3 Component & Provider Tree

```text
VerificationScreen (ConsumerStatefulWidget — Root Navigator)
├── AppBar ("Verification & Trust Centre")
├── RequiredForSellBanner (shown if ?requiredFor=sell: "Verify your mobile number once to publish listings")
├── TrustTierCard
│   ├── CurrentTierBadge ("Phone Verified" / "Email Verified" / "ID Verified" / "Dealer Verified")
│   ├── TrustScoreBar (50 base -> +5 Email -> +20 Govt ID; visual progression milestones)
│   └── UnlockedPrivilegesList (Publish 20 listings, Start chats, Mint PATs, Trust shield)
├── VerificationStepsList
│   ├── VerificationStepTile(PHONE: verified phoneMasked OR [Verify Phone Number])
│   ├── VerificationStepTile(EMAIL: verified email OR [Verify Email via OTP])
│   ├── VerificationStepTile(GOVT_ID [P3]: "Govt ID Verified" + Privacy Shield OR [Start KYC])
│   └── VerificationStepTile(DEALER_GST [P3]: "Dealer GST" + Pro Storefront badge)
├── EmailOtpSheet (email input -> 6-digit OTP boxes -> resend timer 60s)
└── GovtIdPrivacySheet (P3: DPDP privacy guarantee, document type selector [DIGILOCKER | DRIVING_LICENSE | PASSPORT], masked provider launch)
```

- **Riverpod Providers (`app/lib/features/verification/application/`):**
  - `verificationControllerProvider` (`@riverpod` reading `GET /v1/me` `verifications[]` + managing Email OTP / Phone OTP / Govt ID state).
  - `authStateProvider` (updated immediately when `PHONE` verification completes so `appRedirectGuard` unlocks `/sell`).

### 10.4 Complete Step-by-Step Functionality Lifecycle

1. **Hydration & Trust Tier Rendering:** Fetches `GET /v1/me` and evaluates `verifications[]` (`VerificationType`: `PHONE`, `EMAIL`, `GOVT_ID`, plus `DEALER_GST` `[Proposed]`; `VerificationStatus`: `PENDING`, `VERIFIED`, `REJECTED`). Displays Trust Tier card and unlocked capabilities (`10 §1.4`).
2. **Phone Linking OTP Flow (for Google-only accounts):**
   - Tapping `"Verify Phone"` prompts E.164 `+91` phone input → calls `POST /v1/auth/otp/request { phone, purpose: 'PHONE_CHANGE' }` (`RATE_AUTH_OTP` `3 / 15 min`, `60s` resend cooldown) → navigates to `/login/otp` (or inline OTP sheet) → `POST /v1/auth/otp/verify` (`5` max attempts).
   - Server attaches `AuthIdentity(PHONE)` + `Verification(PHONE, VERIFIED)` to the authenticated `User`, refreshes `authStateProvider` (`hasVerifiedPhone = true`), and immediately resumes `from` (`/sell`) if `?requiredFor=sell`.
3. **Email OTP Flow (`P1`):**
   - Tapping `"Verify Email"` opens `EmailOtpSheet` → user enters email → `POST /v1/verification/email/request { email }` (`RATE_AUTH_OTP` `3 / 15 min`) → returns `{ challengeId, expiresAt, maskedEmail }`.
   - User enters 6-digit OTP → `POST /v1/verification/email/verify { challengeId, code }` → marks `Verification(EMAIL, VERIFIED)`, refreshes `/v1/me`, adds `+5 trustScore` and Email badge.
4. **Govt ID Privacy Guarantee & Compliant KYC (`P3`):**
   - Tapping `"Verify Govt ID"` opens `GovtIdPrivacySheet` displaying the **explicit privacy guarantee** (`04 §2.9`, `10 §12.4`): *"Sell-Ox uses an accredited KYC / DigiLocker provider and NEVER stores your Aadhaar/PAN numbers, document photos, or raw scans — only a masked reference token and verified status."*
   - User selects `DIGILOCKER`, `DRIVING_LICENSE`, or `PASSPORT` and confirms → `POST /v1/verification/govt-id { documentType, redirectReturnUrl: 'sellox://me/verification' }` → receives `providerSessionUrl` (`status: PENDING`).
   - Launches compliant external KYC session; on return deep-link (`sellox://me/verification`), refreshes `GET /v1/me` until provider webhook updates status to `VERIFIED` (`+20 trustScore` + `"ID Verified"` shield) or `REJECTED` (shows reason + `"Retry"`).

### 10.5 API / Socket / Telemetry Bindings

| Channel | Endpoint / Event / Metric | Notes |
|---|---|---|
| **REST** | `GET /v1/me` | Authoritative `verifications[]` & trust status. |
| **REST** | `POST /v1/auth/otp/request` (`purpose: PHONE_CHANGE`), `POST /v1/auth/otp/verify` | Phone OTP linking for Google sign-in users. |
| **REST** | `POST /v1/verification/email/request`, `POST /v1/verification/email/verify` | Email 6-digit OTP verification (`3/15m` limit, `5` attempts). |
| **REST (P3)** | `POST /v1/verification/govt-id` | Initiates DigiLocker/DL/Passport KYC session (`providerSessionUrl`). |
| **Telemetry** | `auth_otp_requested`, `auth_login_succeeded` | No raw phone, email, or KYC tokens emitted (`01 §10.1`). |

### 10.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Loading** | Trust card shimmer + 4 step row skeletons. |
| **Phone Unverified (`requiredFor=sell`)** | Highlighted top banner `"One-time mobile verification required to post listings"`; Phone row expanded/focused. |
| **OTP Sent / Countdown** | 6-digit auto-focus boxes, `5:00` TTL notice, `60s` resend timer, remaining attempts on `OTP_INVALID`. |
| **Pending KYC (`P3`)** | `"Verification in progress"` amber badge + `"Refresh Status"` button. |
| **Rejected** | `dangerRed` card showing rejection reason + `"Try Again"` CTA. |
| **Verified** | `verifiedGreen` checkmark chip + masked verified value (`+91******3210` / `a***@example.com`). |

### 10.7 Edge Cases

1. **Duplicate Govt ID / Phone Across Accounts (`10 §12.4`):** Attempting to verify a phone or `GOVT_ID` already bound to another active or Tier-4 banned account returns `409 CONFLICT` (`"This phone/ID is already linked to another account"`).
2. **OTP Lockout (`429 OTP_TOO_MANY_ATTEMPTS`):** 5 wrong guesses lock the challenge; `3` requests / `15 min` triggers cooldown countdown using `Retry-After`.
3. **Phase 1 Disabled P3 Tiles:** `GOVT_ID` and `DEALER_GST` display crisp `"Coming in Phase 3"` muted tags when feature flags are off.

### 10.8 Test Acceptance Criteria

1. **Given** a Google-only user without verified phone taps `+ Sell`, **When** `appRedirectGuard` redirects to `/me/verification?requiredFor=sell&from=%2Fsell` and user completes Phone OTP verification, **Then** `Verification(PHONE, VERIFIED)` updates and router automatically pushes `/sell`.
2. **Given** an authenticated user requests Email OTP (`POST /v1/verification/email/request`) and submits the valid 6-digit code, **When** `POST /v1/verification/email/verify` returns `200`, **Then** `EMAIL` badge flips to `VERIFIED` on `/me/verification` and `/me`.
3. **Given** a user initiates `GOVT_ID` in Phase 3, **When** `GovtIdPrivacySheet` opens, **Then** explicit zero-raw-PII notice renders prior to launching `providerSessionUrl`.

---

## 11. Settings (`/me/settings`)

### 11.1 Route & Phase

- **Canonical Route (`00 §12`):** `/me/settings`.
- **Phase Rollout:**
  - **Phase 1 (MVP):** Language switcher (`English` / `മലയാളം` synced immediately with backend + `ARB` locale + push device locale), Theme (`Light` / `Dark` / `System` + Night Map Auto 6 PM–6 AM IST), Low-Data Mode (`thumb_320`), Location Precision default (`APPROXIMATE`/`EXACT`), Notification category toggles, Blocked Users list & Unblock, Legal / Prohibited Items Policy / IT Rules Grievance Officer contact, Export My Data (DPDP), Log Out & Delete Account (`DELETE /v1/me`).
  - **Phase 2:** `Asia/Kolkata` Quiet Hours (`22:00–07:00` customizable window) + Biometric Approval gate toggle for Agent Actions.

### 11.2 Entry / Exit

- **Entry Points:** `/me` `"Settings"` tile, Guest teaser `"Language & Settings"`, `/me/alerts` `"Quiet Hours & Push"` link.
- **Exit Points:** Back arrow pops to `/me`; `"Log Out"` or `"Delete Account"` clears session/caches and navigates to `/explore` as Guest.

### 11.3 Component & Provider Tree

```text
SettingsScreen (ConsumerWidget — Root Navigator)
├── AppBar ("Settings")
└── ListView
    ├── Section("Language & Region")
    │   └── LanguageSegmentedTile (English [en] | മലയാളം [ml] -> instant ARB + API sync)
    ├── Section("Appearance & Data")
    │   ├── ThemeModeSelector (System | Light | Dark)
    │   ├── NightMapModeTile (P1/P2: Auto 6 PM-6 AM IST | Always Dark | Match App)
    │   └── LowDataModeSwitch ("Use compact 320px images, disable pre-fetching")
    ├── Section("Privacy & Safety") [Auth only]
    │   ├── DefaultLocationPrecisionTile (APPROXIMATE [Recommended] vs EXACT)
    │   ├── ShowPhoneOnApprovedToggle (preferences.showPhoneOnApproved)
    │   └── BlockedUsersNavTile -> BlockedUsersSheet (GET /v1/me/blocks + Unblock)
    ├── Section("Notifications & Quiet Hours") [Auth only]
    │   ├── Toggle("New Saved Search Matches", newMatch)
    │   ├── Toggle("Price Drops", priceDrop)
    │   ├── Toggle("Chat Messages", messages)
    │   ├── Toggle("Offers & Visits", offers)
    │   ├── Toggle("Tips & Product Updates", marketing)
    │   └── QuietHoursTile (P2: Switch + IST Start/End Picker default 22:00 - 07:00; note: Safety Alerts bypass)
    ├── Section("Security & AI Approvals") [Auth only, P2]
    │   └── BiometricAgentApprovalSwitch ("Require fingerprint/FaceID before approving AI actions")
    ├── Section("Legal, Safety Policy & Support")
    │   ├── LinkTile("Prohibited Items Policy" -> full 01 §12 summary sheet)
    │   ├── LinkTile("Privacy Policy & Terms of Use")
    │   └── GrievanceOfficerCard ("Grievance Officer (IT Rules 2021): grievance@sellox.app · Ack <=24h, Resolution <=15d")
    └── Section("Your Data & Account") [Auth only]
        ├── ExportDataTile ("Export My Data (DPDP)" -> POST /v1/me/export -> download/status)
        ├── LogOutTile (POST /v1/auth/logout -> allDevices option)
        └── DeleteAccountTile (dangerRed -> DeleteAccountFlowSheet w/ active-deal check & "DELETE" phrase)
```

- **Riverpod Providers (`app/lib/features/settings/application/`):**
  - `localeProvider` (`@Riverpod(keepAlive: true)` updating `SharedPreferences`, `MaterialApp.locale`, `apiDioProvider` `Accept-Language` header, `PATCH /v1/me`, and `POST /v1/me/devices`).
  - `themeModeSettingProvider` & `nightMapPreferenceProvider` & `lowDataModeProvider`.
  - `settingsControllerProvider` (`PATCH /v1/me`, `GET /v1/me/blocks`, `DELETE /v1/users/:id/block`, `POST /v1/me/export`, `POST /v1/auth/logout`, `DELETE /v1/me`).

### 11.4 Complete Step-by-Step Functionality Lifecycle

1. **Instant Bilingual Language Switch (`English` ↔ `മലയാളം`):**
   - Tapping `മലയാളം` (`ml`) or `English` (`en`) immediately updates `localeProvider` (`SharedPreferences`), causing `MaterialApp` to re-render all `AppLocalizations` (`ARB`) strings and `Noto Sans Malayalam` (`1.38–1.55` line heights) in **1 frame**.
   - Simultaneously updates `LocaleAndPlatformInterceptor` (`Accept-Language: ml|en`), invalidates localized discovery caches (`modeConfigProvider`, `categorySchemaProvider`, `exploreMapControllerProvider`, `browseFeedProvider`), and (when authenticated) fires `PATCH /v1/me { language }` + `POST /v1/me/devices { locale }` so future FCM pushes arrive in the selected language (`07 §10.1`).
2. **Theme, Night Map & Low-Data Mode:**
   - Theme (`Light` / `Dark` / `System`) applies `SxTheme.build(...)` immediately (`06 §8.3`).
   - Night Map toggle lets drivers switch `flutter_map` dark tiles on automatically `18:00–06:00 IST`.
   - Low-Data Mode forces `thumb_320` WebP variants across cards and suppresses background prefetching (`01 US-08.03`).
3. **Notification Categories & `Asia/Kolkata` Quiet Hours (`22:00–07:00`):**
   - Category switches persist via `PATCH /v1/me { preferences: { notifications: {...} } }`.
   - Quiet Hours toggle + IST time range picker (`default 22:00 – 07:00 IST`) updates `preferences.quietHours { enabled, startIst, endIst }`. Helper copy states explicitly: *"Safety alerts, chat messages, offers, and pending AI approvals deliver immediately for your security"* (`10 §11.1`).
4. **Blocked Users List & Unblock:**
   - Tapping `"Blocked Users"` opens `BlockedUsersSheet` calling `GET /v1/me/blocks`.
   - Tapping `"Unblock"` confirms via `SxConfirmationSheet` and calls `DELETE /v1/users/:id/block`, updating `ConversationStatus` (`BLOCKED -> ARCHIVED` / `OPEN`) and restoring visibility in feeds (`04 §2.11`).
5. **Legal, Prohibited Items & Grievance Officer:**
   - Displays bilingual Prohibited Items checklist (`01 §12`), Privacy Policy, Terms of Use, and mandatory India IT Rules 2021 Grievance Officer contact details with SLA (`<= 24h` acknowledgement, `<= 15 days` resolution, `01 §9.5`).
6. **Export My Data (DPDP Act 2023):**
   - Tapping `"Export My Data"` calls `POST /v1/me/export` (`01 §18 PCC-02`). For small accounts returns immediate download link/JSON bundle; for larger accounts queues async bundle ready within `<= 24h` and notifies via `SYSTEM` notification.
7. **Log Out & Delete Account Flow (`DELETE /v1/me`):**
   - **Log Out:** `SxConfirmationSheet` with optional `"Sign out from all devices"` checkbox (`allDevices: true|false`) -> `POST /v1/auth/logout { refreshToken, allDevices, deviceId }` -> clears `TokenVault`, private `DiskJsonCache`, disconnects `/rt` -> `/explore`.
   - **Delete Account:**
     1. Pre-checks active `RESERVED` listings/deals (`quotas` / `myListings`) — if any `RESERVED` listing or unresolved fraud hold exists, displays a clear blocking warning (`"Complete or release your reserved deal before deleting your account"`).
     2. Otherwise opens `DeleteAccountConfirmationSheet` explaining permanent PII erasure (`displayName = "Deleted User"`, listings removed, tokens/PATs revoked, `scheduledPurgeAt +30d`), requiring the user to type the exact confirmation phrase **`DELETE`** (`confirmText: 'DELETE'` per `04 §2.2`) + optional reason.
     3. Calls `DELETE /v1/me { confirmText: 'DELETE', reason }`. On `200`, wipes `TokenVault` & local drafts/caches, closes Socket.IO `/rt`, and navigates to `/explore` as Guest with confirmation toast.

### 11.5 API / Socket / Telemetry Bindings

| Channel | Endpoint / Event / Metric | Notes |
|---|---|---|
| **REST** | `GET /v1/me`, `PATCH /v1/me` | Persists `language`, `defaultLocationPrecision`, `lowDataMode`, `quietHours`, `notifications`. |
| **REST** | `POST /v1/me/devices` | Syncs device `locale` for localized FCM push notifications. |
| **REST** | `GET /v1/me/blocks`, `DELETE /v1/users/:id/block` | List and unblock blocked counterparties. |
| **REST** | `POST /v1/me/export` (`01 §18 PCC-02`) | DPDP Act self-serve personal data export. |
| **REST** | `POST /v1/auth/logout`, `DELETE /v1/me` | Session teardown & DPDP account erasure. |
| **Telemetry** | `auth_logged_out`, `user_blocked` (`unblock`) | Standard lifecycle events. |

### 11.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Guest** | Displays Language, Appearance/Night Map/Low-Data, Legal/Grievance Officer, and `"Sign In"` CTA; hides authenticated Privacy/Quiet Hours/Export/Delete sections. |
| **Loading (Blocks / Export)** | Inline progress indicator inside sheet/tile. |
| **Blocked List Empty** | `"You haven't blocked anyone"` inside `BlockedUsersSheet`. |
| **Delete Blocked (`409 CONFLICT`)** | Highlighted `dangerRed` notice inside Delete flow explaining active `RESERVED` deal or safety hold preventing erasure (`10 §1.3`). |
| **Delete Phrase Mismatch** | `"Confirm Delete"` button stays disabled until typed text equals exact `'DELETE'`. |
| **Offline** | Local toggles (Theme, Low-Data) stay responsive; server-synced toggles (`PATCH /v1/me`), Export, and Delete show `"Internet required"` prompt. |

### 11.7 Edge Cases

1. **Language Switch While Draft Open:** Switching to `ml` switches UI labels and `CategorySchemaDto` `ml` titles immediately while preserving user-typed draft text untouched.
2. **Logout / Delete Cleanup Hygiene (`07 §9.3`):** Logout and `DELETE /v1/me` MUST purge `TokenVault` (`flutter_secure_storage`), clear private disk caches (`conversations`, `watchlist`, `drafts`, `notifications`), and deregister push `deviceId` so a subsequent user signing in on the same phone never receives prior notifications.
3. **Quiet Hours Wrap-Around Midnight (`22:00–07:00 IST`):** UI picker handles overnight spans (`start > end`) cleanly and previews `"10:00 PM – 7:00 AM IST"`.

### 11.8 Test Acceptance Criteria

1. **Given** User is on `/me/settings` in English and taps **മലയാളം (`ml`)**, **When** tapped, **Then** UI switches to Malayalam (`AppLocalizations`), `PATCH /v1/me { language: 'ml' }` and `POST /v1/me/devices { locale: 'ml' }` execute, and `Accept-Language: ml` applies to subsequent requests.
2. **Given** User opens **Blocked Users** and taps **Unblock** on User B, **When** `DELETE /v1/users/:id/block` returns `200`, **Then** User B disappears from the list immediately.
3. **Given** User has an active `RESERVED` listing and attempts **Delete Account** with `"DELETE"`, **When** `DELETE /v1/me` runs, **Then** API returns `409 CONFLICT` and UI explains the active reservation must be resolved first.
4. **Given** User has zero active holds, types `"DELETE"`, and confirms, **When** `DELETE /v1/me` returns `200`, **Then** local tokens and private caches wipe completely and app lands on `/explore` as Guest.

---

## 12. Admin & Moderation Console (`admin/` Next.js P3 + P1 Moderator API View)

### 12.1 Route & Phase

- **Deployment & Routes (`00 §3`, `00 D-10`, `02 §2`):**
  - **Phase 1 (MVP — API-Only Moderator View):** Fastify endpoints `/v1/admin/moderation/queue`, `/v1/admin/listings/:id/moderate`, `/v1/admin/users/:id/suspend`, `/v1/admin/metrics` (`04 §2.14`) authenticated via `UserRole` in `['MODERATOR', 'ADMIN']` (403 `FORBIDDEN` otherwise) for internal Trust & Safety triage CLI/dashboard use on day one (`01 US-18.02`).
  - **Phase 3 (Full Web Console):** `admin/` (`@sellox/admin`, Next.js 15 App Router + TypeScript, local port `4300`, prod `https://admin.sellox.app`). Strictly calls `api/` `/v1/admin/*` over HTTPS using `@sellox/contracts` DTOs (forbidden from importing `@prisma/client` or `ioredis` directly per `02 §3`).
  - **Next.js App Router Routes (`admin/src/app/`):**
    - `/login` — Moderator/Admin Phone OTP or Google Sign-In (`role` check).
    - `/` — Platform KPI Overview (`metrics`, SLA charts, backlog alerts).
    - `/queue` — Priority Moderation Queue + Duplicate-Photo Cluster Viewer.
    - `/appeals` — Moderation Appeals Workbench (`4-eyes` rule).
    - `/geography` — Locality Gazetteer, Polygon & Phase 3 Service Boundary Editor.
    - `/schemas` — Live Category Schema & Mode Rollout Editor.
    - `/mcp` — MCP Scraping / Abuse Monitor & Emergency Token Revocation.

### 12.2 Entry / Exit

- **Entry Gate:** Requires JWT with `UserRole.MODERATOR` or `UserRole.ADMIN` (plus `ADMIN` strict elevation for Tier 4 permanent ban overturns, suspending another `MODERATOR`, editing `/schemas`, and editing `/geography` boundaries). Non-privileged `USER` tokens receive `403 FORBIDDEN`.
- **Audit Invariant:** Every state-changing moderator/admin call inserts an immutable append-only `ModerationAction` row (`10 §16.4`).

### 12.3 Component & Provider Tree (`admin/src/`)

```text
AdminLayout (Next.js App Router RSC Shell + AuthGuard)
├── AdminSidebarNav (KPI Overview, Moderation Queue [count], Appeals [count], Geography, Schemas, MCP Governance)
├── TopAuditHeader (Moderator identity, Role badge [MODERATOR | ADMIN], Live SLA ticker)
└── Route Pages
    ├── / (PlatformKpiOverviewPage -> GET /v1/admin/metrics)
    │   ├── KpiCardGrid (Open Reports, Pending Review, High Risk 24h, Median SLA mins, New Users 24h, MCP Calls 24h)
    │   └── ModeSupplyChart (activeListingsByMode breakdown)
    ├── /queue (PriorityModerationQueuePage -> GET /v1/admin/moderation/queue)
    │   ├── QueueFilterToolbar (Kind: ALL|REPORTED|PENDING_REVIEW|HIGH_RISK, Mode filter)
    │   ├── PriorityQueueTable (sorted by Q10a priority_score DESC: riskScore*2 + openReports*25 + ageHours*3)
    │   └── CaseInspectorSplitPane
    │       ├── ListingSnapshotPanel (Full photos, private exact location vs publicLocation, price anomaly vs median, Seller strikes)
    │       ├── DuplicatePhotoClusterViewer (Side-by-side comparison of Q10b pHash Hamming <= 8 matches across sellers)
    │       ├── ReportsAndSignalsPanel (Reporter reasons, RiskSignalType[] tags, redacted chat snippet if target=MESSAGE)
    │       └── OneClickModerateModal (APPROVE|REJECT|REMOVE|RESTORE + reasonCode template + resolveReportIds[] + Tier 1-4 SuspendUserModal)
    ├── /appeals (AppealsReviewPage -> 4-eyes enforcement)
    │   ├── AppealList (SUBMITTED | IN_REVIEW | UPHELD | OVERTURNED)
    │   └── AppealDecisionPanel (Disables actions if originalModerationAction.moderatorId === currentActor.id!)
    ├── /geography (LocalityAndBoundaryEditorPage -> PATCH /v1/admin/localities/:id)
    │   ├── MapPolygonEditor (Leaflet/MapLibre polygon vertices + district boundary)
    │   └── LocalityConfigForm (enabledForSelling toggle, en/ml names, Manglish aliases[], defaultRadiusKm)
    ├── /schemas (CategorySchemaEditorPage -> PATCH /v1/admin/categories/:key/schema)
    │   └── JsonSchemaFormBuilder + Zod Meta-Validator + Version Bump Publish
    └── /mcp (McpAbuseMonitorPage -> GET /v1/admin/mcp-usage, DELETE /v1/admin/api-tokens/:id)
        ├── AnomalyAlertsTable (SUSPICIOUS_MCP_SCRAPING: grid-sweepers, ID enumerators, quota hammerers)
        └── TopClientsAndTokensTable (calls 24h, export rows 24h, error %, [Emergency Revoke Token / Suspend Client])
```

### 12.4 Complete Step-by-Step Functionality Lifecycle

1. **Priority Moderation Queue & `pHash` Duplicate Cluster Viewer (`03 Q10a/Q10b`, `04 §2.14`):**
   - Loads `GET /v1/admin/moderation/queue?kind=...` ranked deterministically by `Q10a`: `max_risk_score * 2 + open_reports * 25 + LEAST(age_hours * 3, 120)`.
   - Selecting a case loads the full listing snapshot (including private `location` vs `publicLocation`, which only sellers and moderators can read per `02 §6.4`), open `Report[]` rows, seller strike history, and active `RiskSignal[]`.
   - When `DUPLICATE_PHOTO` (`Q10b`: 64-bit `pHash` Hamming distance `<= 8` across different `sellerId`s) is present, **DuplicatePhotoClusterViewer** renders the flagged listing's photos **side-by-side** against matched source/cross-seller listings with exact Hamming distance (`e.g., 2/64 bits`), seller IDs, listing statuses, and timestamps so moderators spot stolen photos in seconds.
2. **One-Click Moderate Modal & Tier 1–4 User Enforcement (`10 §16`):**
   - Moderator opens **One-Click Moderate** modal:
     - Listing Action: `APPROVE` (`-> ACTIVE`, schedules `alerts.match` + `listing.embed` + `LISTING_APPROVED`), `REJECT` (`-> REJECTED` + `LISTING_REJECTED`), `REMOVE` (`-> REMOVED`), or `RESTORE` (`-> ACTIVE`/`DRAFT`). Requires standardized `reasonCode` template (`SCAM_CONFIRMED`, `PROHIBITED_WILDLIFE`, `DUPLICATE_SPAM`, `FALSE_POSITIVE`, etc.) + optional note + `resolveReportIds[]`.
     - Optional User Enforcement (`POST /v1/admin/users/:id/suspend`):
       - **Tier 1:** Quality nudge (`REJECT` w/ edit tips).
       - **Tier 2:** `WARN_USER` + content removal.
       - **Tier 3:** `SUSPEND_USER` (`durationDays: 7..30`), revoking active tokens/listings temporarily.
       - **Tier 4:** Permanent Ban (`SUSPEND_USER` with `durationDays: null`), revoking all `RefreshToken`, `ApiToken`, `OAuthRefreshToken`, terminating `/rt` sockets, removing all `ACTIVE`/`RESERVED` listings, and retaining hashed phone blocklist (`10 §1.5`).
   - Submitting executes `POST /v1/admin/listings/:id/moderate` (`Idempotency-Key`), committing atomically (`ModerationAction` immutable append + `Report -> ACTIONED/DISMISSED` + `Listing` transition) and immediately advancing to the next queue item (`01 US-19.01`).
3. **Appeals Review (`4-Eyes` Rule, `10 §16`):**
   - Affected users can submit an appeal within `7 days` (`POST /v1/me/appeals` `[Proposed]`).
   - Queue disables Claim/Decide controls whenever `moderationAction.moderatorId === currentActor.id` (server also rejects with `403 FORBIDDEN` to enforce the **4-eyes rule**).
   - Overturning a Tier 4 permanent ban requires `UserRole.ADMIN` (`403 FORBIDDEN` for standard `MODERATOR`).
   - Deciding `UPHELD` closes appeal; deciding `OVERTURNED` atomically appends inverse `ModerationAction` (`RESTORE` or `UNSUSPEND_USER`) and clears false-positive risk strikes.
4. **Locality Polygon & Service Boundary Editor (`PATCH /v1/admin/localities/:id`, `ADMIN`):**
   - Visual map editor updates `Locality.boundary` (`GeoPolygonSchema`), `enabledForSelling` boolean (e.g., activating Kochi / Ernakulam districts in Phase 3 without mobile app deployment), bilingual `aliases[]` (Manglish/Malayalam variants), and `defaultRadiusKm`.
   - `PATCH /v1/admin/categories/:key/schema` validates updated category schemas against Zod meta-schema, bumps `schemaVersion`, and invalidates Redis `cfg:cat:*`.
5. **MCP Scraping / Abuse Monitor & Emergency Token Revocation (`05 §8`, `04 §2.14`):**
   - Displays `GET /v1/admin/mcp-usage` showing top `McpClient` apps, 24h call volume, export row volume, error/429 spikes, and tokens flagged with `SUSPICIOUS_MCP_SCRAPING` (grid-sweeping `> 25` area calls/5m, ID enumeration `> 40` `get_listing` w/ `> 30%` `NOT_FOUND`, quota hammering).
   - Moderator/Admin clicks **Emergency Revoke** → `DELETE /v1/admin/api-tokens/:id` (or client revoke) → sets `revokedAt = NOW()`, clears Redis `auth:pat:*` immediately, logs `ModerationAction` / audit record, and dispatches `SAFETY_ALERT`.
6. **Platform KPI Overview (`GET /v1/admin/metrics`):**
   - Real-time operational cards: `openReports`, `pendingReviewListings`, `highRiskListingsLast24h`, `activeListingsByMode`, `newUsersLast24h`, `mcpCallsLast24h`, `medianModerationSlaMinutes` (target `< 240 min` / `< 4h` per `01 §11.2`).

### 12.5 API / Socket / Telemetry Bindings

| Channel | Endpoint / Event / Metric | Notes |
|---|---|---|
| **REST (P1 + P3)** | `GET /v1/admin/moderation/queue` | Prioritized queue (`Q10a`) + pHash duplicate matches (`Q10b`). |
| **REST (P1 + P3)** | `POST /v1/admin/listings/:id/moderate` (`Idempotency-Key`) | `APPROVE \| REJECT \| REMOVE \| RESTORE` + `reasonCode` + `resolveReportIds[]`. |
| **REST (P1 + P3)** | `POST /v1/admin/users/:id/suspend` (`Idempotency-Key`) | `WARN_USER \| SUSPEND_USER \| UNSUSPEND_USER` + `durationDays` (`null` = Tier 4 permanent). |
| **REST (P1 + P3)** | `GET /v1/admin/metrics` | Platform health, backlog & SLA metrics. |
| **REST (P3)** | `GET /v1/admin/appeals`, `POST /v1/admin/appeals/:id/decide` (`[Proposed]`) | 4-eyes appeal adjudication (`UPHELD \| OVERTURNED`). |
| **REST (P3)** | `PATCH /v1/admin/localities/:id`, `PATCH /v1/admin/categories/:key/schema` (`ADMIN` only) | Service area boundary & category schema rollout. |
| **REST (P3)** | `GET /v1/admin/mcp-usage`, `DELETE /v1/admin/api-tokens/:id` | MCP scraping monitor & instant token kill switch. |
| **Telemetry (`01 §10`)** | `moderation_action_taken`, `risk_signal_triggered` | Emitted to `PG` (`moderation_actions`) and `MON` (Sentry/metrics). |

### 12.6 UI States Matrix

| State | Visual & Interactive Behaviour |
|---|---|
| **Unauthorized (`USER` Role)** | `403 FORBIDDEN` access-denied screen with zero admin data rendered. |
| **Loading** | Skeleton KPI tiles + table shimmer rows. |
| **Queue Empty** | Crisp `"Inbox Zero — All reports & risk flags reviewed!"` badge + SLA summary. |
| **pHash Match Found** | Side-by-side image diff cards highlighting Hamming distance (`<= 8` bits) and cross-seller flags. |
| **4-Eyes Conflict (Appeals)** | Decision buttons disabled with tooltip `"You authored the original action — another moderator must review"`. |
| **Offline / API Error** | Toast + retry banner; optimistic mutations disallowed (`Idempotency-Key` required). |

### 12.7 Edge Cases

1. **Moderator vs. Admin Privilege Boundary (`04 §2.14`, `10 §16`):** Only `ADMIN` can suspend a `MODERATOR`, overturn a Tier 4 permanent ban (`suspendedUntil == null`), edit `Locality` service boundaries, or publish `Category` schema changes; `MODERATOR` receives `403 FORBIDDEN` on those routes.
2. **P1 Moderator API vs. P3 Next.js UI:** Before `admin/` launches in Phase 3, `MODERATOR` endpoints (`queue`, `moderate`, `suspend`, `metrics`) remain operational in `api/` for authenticated Phase 1 Trust & Safety ops (`01 US-18.02`).
3. **Deleted Account Evidence Preservation (`10 §1.3`):** Even if an abusive seller calls `DELETE /v1/me`, immutable `ModerationAction` logs and fraud `pHash` / hashed-phone blocklist entries persist so appeals and Tier 4 bans remain auditable.

### 12.8 Test Acceptance Criteria

1. **Given** a normal `UserRole.USER` JWT requests `GET /v1/admin/moderation/queue`, **When** processed, **Then** Fastify returns `403 FORBIDDEN` with zero leaked queue items.
2. **Given** Listing A (`score=90`, `DUPLICATE_PHOTO`) and Listing B (`score=20`, `1 report`) exist in queue, **When** Moderator loads `/queue`, **Then** Listing A ranks above Listing B (`Q10a`), displays side-by-side pHash matches (`Q10b`), and clicking **Reject** (`reasonCode: 'DUPLICATE'`) commits `ModerationAction`, marks reports `ACTIONED`, transitions Listing A to `REJECTED`, and notifies the seller (`LISTING_REJECTED`).
3. **Given** Moderator M1 authored a `REMOVE` action and User appeals within 7 days, **When** M1 attempts to claim/decide the appeal on `/appeals`, **Then** UI disables controls and API enforces `403 FORBIDDEN` (`4-eyes` rule), while Moderator M2 can adjudicate cleanly.
4. **Given** an AI token triggers `SUSPICIOUS_MCP_SCRAPING` on `/mcp`, **When** Admin clicks **Emergency Revoke** (`DELETE /v1/admin/api-tokens/:id`), **Then** Redis `auth:pat:*` clears immediately and subsequent `/mcp` calls with that token fail with `401 UNAUTHORIZED`.

---

## 13. Proposed Contract Changes

Per [00_FOUNDATION_DECISIONS.md §15](./00_FOUNDATION_DECISIONS.md#15-amendment-process), all routes, limits, and schema details required across these 12 pages that extend or require reconciliation against `00_FOUNDATION_DECISIONS.md` v1.0 are recorded below rather than silently diverging:

| # | Target in `00` / Companion Docs | Item / Reconciliation | Rationale & Recommended Resolution |
|---|---|---|---|
| **1** | `00 §14` & `04 §2.8` (Saved Search Quota) | Saved search cap appears as **`25` Free / `100` Pro** in `04 §2.8`, `05 §5.5`, `10 §10`, and **`10` Free / `50` Pro** in Page 8 UI spec requirements. | Reconcile to a single canonical limit in `00 §14` (`10` Free / `50` Pro or `25` Free / `100` Pro); Flutter UI reads `GET /v1/me` `quotas.savedSearchesLimit` dynamically so zero client code breaks either way. |
| **2** | `00 §12` (Flutter Routes) | Canonical `/inbox/agent-actions` & `/me/ai` vs alias routes `/deals/agent-actions` & `/me/connect-ai` (already proposed in `07 §11`). | Keep `/inbox/agent-actions` and `/me/ai` canonical (`00 §12`, `sellox://` deep links) and keep `/deals/agent-actions` and `/me/connect-ai` as permanent `GoRouter` redirect aliases. |
| **3** | `00 §7` (Settings, Privacy & Appeals) | Incorporates proposed endpoints from `01 §18`, `04 §8`, and `10 §23`: `POST /v1/me/export`, `GET /v1/me/blocks`, `POST /v1/verification/email/{request,verify}`, `POST /v1/verification/govt-id`, `POST /v1/listings/:id/pause`, `GET /v1/listings/:id/analytics`, `POST /v1/me/appeals`, `GET /v1/admin/appeals`, `POST /v1/admin/appeals/:id/decide`, and `POST /v1/me/api-tokens/revoke-all` (convenience panic batch endpoint alongside `DELETE /v1/me/api-tokens/:id`). | Supports DPDP self-serve export, Settings blocked-users screen, Verification Centre flows, reversible listing pause, Seller Dashboard analytics, 4-eyes moderation appeals, and 1-tap AI Panic Revoke. |
| **4** | `00 §5` / `§6` (Domain Extensions) | Incorporates `10 §23` extensions: `AgentAction.payloadDigest` + `targetVersion`, `Conversation.buyerMuted` / `sellerMuted`, `ListingStatus.PAUSED`, `VerificationType.DEALER_GST`, `ModerationAppeal` (`AppealStatus`), and `RiskSignalType.SUSPICIOUS_MCP_SCRAPING`. | Required for Agent Action stale-state safety warnings (Page 4), non-blocking chat mute (Page 3), reversible seller pause (Page 6), dealer verification (Page 10), 4-eyes appeals & MCP abuse monitoring (Page 12). |
