# 08 — Page Specifications & End-to-End Discovery Lifecycles

> **Status:** Implementation-Ready Specification v1.0  
> **Date:** December 13, 2026  
> **Package Scope:** `app/lib/features/{onboarding,auth,explore,browse,search,listing,compare,seller,notifications,assistant}/` & `app/lib/core/{mode,router,location,realtime,widgets}/`  
> **Canonical Contract:** [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) — **wins on any conflict.**  
> **Companion Specs:** [01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md) · [04_BACKEND_API_SPEC.md](./04_BACKEND_API_SPEC.md) · [05_MCP_SERVER_SPEC.md](./05_MCP_SERVER_SPEC.md) · [06_UI_DESIGN_SYSTEM.md](./06_UI_DESIGN_SYSTEM.md) · [07_FLUTTER_APP_ARCHITECTURE.md](./07_FLUTTER_APP_ARCHITECTURE.md) · [10_DOMAIN_LIFECYCLES.md](./10_DOMAIN_LIFECYCLES.md)

---

## Cross-Cutting Page Engineering Rules

Every screen specified in this document obeys these non-negotiable client contracts:

1. **Canonical Route & Deep-Link Normalization (`00 §12`, `07 §4.2–§4.4`):** All `sellox://host/path` custom URIs and `https://sellox.app/...` universal/app links pass through `DeepLinkNormalizer.toRouterPath(uri)` before `GoRouter` dispatch; `from=` post-login redirects pass `DeepLinkNormalizer.sanitizeInternalRedirect(raw)` (strictly rejecting `//`, `http://`, `javascript:` open redirects).
2. **Networking & Cancellation (`07 §5`):** All REST requests traverse `apiDioProvider` (7-interceptor pipeline: `RequestId` -> `LocaleAndPlatform` -> `AuthBearer` -> `QueuedTokenRefresh` -> `IdempotencyKey` -> `ApiErrorMapper` -> `Retry`). Every screen-scoped fetch binds a per-request `CancelToken` cancelled on dispose or superseded input; `DioExceptionType.cancel` is ignored silently.
3. **Dual-Script (`en` / `ml`) & `2.0x` Accessibility (`06 §3`, `§8`):**
   - `Accept-Language: en|ml` accompanies every REST request; server `LocalizedText { en, ml }` and `error.localizedMessage` drive domain strings while `app_en.arb`/`app_ml.arb` drive static chrome.
   - Malayalam strings (`\u0D00–\u0D7F`) enforce `1.38–1.55` line-heights, zero `.toUpperCase()`, zero fixed pixel text heights, and `Wrap`/`IntrinsicHeight` containers tested at `MediaQuery.textScalerOf(context) = 2.0x`.
   - Every interactive control enforces `>= 48×48dp` hit bounds; `PriceVerdict` always pairs hue with a geometric icon and text label (`WCAG 1.4.1`).
4. **Formatting (`00 D-21`, `D-23`, `06 §3.3`):** Currency uses integer whole INR via `SxInrFormatter` (`₹1,20,000` full, `₹4.2 L`/`₹1.35 Cr` compact, `Free`/`സൗജന്യം` for `GIVEAWAY`). Dates convert UTC wire timestamps to `Asia/Kolkata` (`IST`) via `ist_date_formatter.dart`.
5. **Privacy & PII Invariant (`00 D-26`, `02 §6.2`):** Client UI never assumes or requests seller phone/email/private coordinates; `APPROXIMATE` listings render only `publicPoint` + `approxRadiusMeters` (`250–600 m` deterministic fuzzing).
6. **Guest Browsing vs. Just-in-Time Auth (`01 US-01.02`):** Pages 1–10 support Guest read access (unless explicitly guarded); authenticated actions (*Watch*, *Chat*, *Make Offer*, *Ask Question*, *Save Search*, *Report*, *Block*, *Notifications*) redirect via `/login?from=<encoded_route>` and resume post-auth.
7. **QA Traceability Convention:** `US-XX.YY` IDs reference [01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md) verbatim; `J-DISC-01`..`J-DISC-12` identify end-to-end discovery test journeys for [12_TESTING_QA_STRATEGY.md](./12_TESTING_QA_STRATEGY.md).

---

## Table of Contents

1. [Page 1: Splash & Bootstrap (`/splash`)](#1-page-1-splash--bootstrap-splash)
2. [Page 2: Onboarding Carousel (`/onboarding`)](#2-page-2-onboarding-carousel-onboarding)
3. [Page 3: Auth — Login & OTP Verify (`/login`, `/login/otp`, Google Sign-In)](#3-page-3-auth--login--otp-verify-login-loginotp-google-sign-in)
4. [Page 4: Global Mode Switcher Top Bar & Mode Picker Bottom Sheet (Shell Component)](#4-page-4-global-mode-switcher-top-bar--mode-picker-bottom-sheet-shell-component)
5. [Page 5: Explore Map Home (`/explore`)](#5-page-5-explore-map-home-explore)
6. [Page 6: Browse Catalog & Schema Facet Filters (`/browse`)](#6-page-6-browse-catalog--schema-facet-filters-browse)
7. [Page 7: Unified Search & Visual Search (`/search`, `/search/image`)](#7-page-7-unified-search--visual-search-search-searchimage)
8. [Page 8: Listing Detail & Fullscreen Media Gallery (`/listing/:id`, `/listing/:id/gallery`)](#8-page-8-listing-detail--fullscreen-media-gallery-listingid-listingidgallery)
9. [Page 9: Side-by-Side Compare (`/compare`)](#9-page-9-side-by-side-compare-compare)
10. [Page 10: Public Seller Profile & Reviews (`/seller/:id`)](#10-page-10-public-seller-profile--reviews-sellerid)
11. [Page 11: Notifications Centre (`/notifications` / `/me/notifications`)](#11-page-11-notifications-centre-notifications--menotifications)
12. [Page 12: In-App AI Assistant (`/assistant`, Phase 2)](#12-page-12-in-app-ai-assistant-assistant-phase-2)
13. [Cross-Page Discovery Navigation & State Continuity Graph](#13-cross-page-discovery-navigation--state-continuity-graph)
14. [Proposed Contract Changes](#14-proposed-contract-changes)

---

## 1. Page 1: Splash & Bootstrap (`/splash`)

### 1.1 Route, Access & Phase
- **Canonical `GoRouter` Path:** `/splash` (`RoutePaths.splash`, Root Navigator; proposed extension to `00 §12` per `07 §11`).
- **Auth Requirement:** Public (initial cold-start entry prior to auth resolution; handles `AuthRestoring` -> `AuthGuest` / `AuthAuthenticated` / `AuthSuspended`).
- **Deep Link:** Captures incoming `sellox://...` and `https://sellox.app/...` cold-start links and FCM `getInitialMessage()` into `pendingDeepLinkProvider` (`07 §4.3`, `§9.2`), holding navigation until bootstrap resolves.
- **Target Phase:** Phase `0` (Foundations).
- **PRD Linkage:** `01 US-01.01`, `US-01.05`, `US-02.01`, `01 §9.3` (cold start `<= 2.0 s` Android, `<= 1.5 s` iOS).

### 1.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Execute deterministic, flicker-free cold-start initialization: hydrate preloaded preferences, read `TokenVault` (`flutter_secure_storage`), restore or silently rotate tokens, warm SWR mode/category catalogs, evaluate `forceUpdate` (`GET /v1/meta/version`), and preserve cold-start deep links before handing off to the destination screen.
- **Entry Paths:** OS cold launch (`main.dart` -> `GoRouter` initial redirect when `authStateProvider is AuthRestoring`), deep-link cold launch, terminated FCM push tap.
- **Exit Paths (via `appRedirectGuard` in `07 §4.3`):**
  1. `bootstrapProvider.forceUpdate == true` -> `/force-update` (blocking store update screen).
  2. `authStateProvider is AuthSuspended` -> `/suspended` (account suspension screen with Grievance Officer link).
  3. `!onboardingCompletedProvider` -> `/onboarding` (first install).
  4. `pendingDeepLinkProvider != null` -> sanitized normalized deep-link route (e.g., `/listing/SX-7K3P9Q`, `/deals/:id`, `/inbox/agent-actions`), clearing `pendingDeepLinkProvider` after navigation.
  5. Default -> `/explore?mode=<persistedActiveMode>` (or `/explore`).

### 1.3 Visual Component Tree
```text
SplashScreen (ConsumerWidget) [app/lib/features/auth/presentation/screens/splash_screen.dart]
├── Scaffold (backgroundColor: SxModeTheme.of(ctx).canvas)
│   └── SafeArea
│       └── Center
│           └── Column (mainAxisAlignment: center)
│               ├── BrandLogoPulse
│               │   ├── OxHornMonogramBadge (72x72dp, mode.gradientStart -> gradientEnd)
│               │   └── Wordmark ("Sell-Ox", SxTypography.displayLg)
│               ├── SizedBox(height: SxSpacing.lg)
│               ├── SubtleProgressIndicator (24dp or linear bar; static under disableAnimations)
│               └── OptionalTimeoutRetryBanner (if bootstrap > 4s offline without cache)
│                   └── SxSecondaryButton ("Continue Offline" / "ഓഫ്‌ലൈനായി തുടരുക")
└── Providers Watched:
    ├── bootstrapProvider          [core/config/bootstrap_provider.dart]
    ├── authStateProvider          [core/auth/auth_state_provider.dart]
    ├── modeConfigProvider         [core/mode/mode_config_provider.dart]
    ├── activeModeProvider         [core/mode/active_mode_provider.dart]
    ├── onboardingCompletedProvider[features/onboarding/application/...]
    └── pendingDeepLinkProvider    [core/router/deep_link_normalizer.dart]
```

### 1.4 Complete Functionality Lifecycle
1. **Pre-Mount Synchronous Override (`main.dart`):** Before `runApp`, `SharedPreferences`, `PackageInfo`, and `AppEnv` are loaded and injected into `ProviderScope` overrides. `activeModeProvider` and `localeProvider` read synchronously so `MaterialApp.router` boots directly with the user's last mode theme (`#4F46E5`, `#059669`, etc.) and `en`/`ml` locale with zero color or language flash (`07 §3.1`).
2. **Mount & Parallel Bootstrap Fan-Out:**
   - **Stream A (`authStateProvider`):** Reads `accessToken` and `refreshToken` from `TokenVault` (`flutter_secure_storage`). If absent -> transitions to `AuthGuest`. If access JWT is present and unexpired (`exp > now + 30s`) -> transitions immediately to `AuthAuthenticated` (optimistically hydrating cached `UserSummary` from `DiskJsonCache` and firing background `GET /v1/me` to verify `UserStatus == ACTIVE`). If access JWT expired but `refreshToken` exists -> executes single-flight `POST /v1/auth/refresh` (`timeout: 4s`) to rotate tokens (`00 D-20`); on `401` (`UNAUTHORIZED`/`TOKEN_REUSED`) -> clears `TokenVault`, transitions to `AuthGuest`. On network error with valid cached session -> enters `AuthAuthenticated(isOffline: true)` so cached screens remain usable.
   - **Stream B (`modeConfigProvider`):** Reads `DiskJsonCache` (`modes_v1.json`, `categories_v1.json`); if missing on fresh install, loads bundled `assets/seed/modes_bootstrap.json` in `<= 1.5 ms` (`07 §3.1`), immediately unblocking UI rendering while firing background ETag-conditional `GET /v1/modes` and `GET /v1/categories?mode=all`.
   - **Stream C (`bootstrapProvider`):** Reads cached `meta_version_v1.json` (TTL `60s`), fires `GET /v1/meta/version?platform=<android|ios>&appVersion=<semver>` (`timeout: 3.5s`) to obtain `map.tileUrl`, `darkTileUrl`, `attribution`, `defaultCenter`, `features` flags, `limits`, and `forceUpdate`. Never blocks cold start beyond `1.5s` if cached tile config exists (`01 §9.3`).
   - **Stream D (`pushRouter` & App Links):** Calls `FirebaseMessaging.instance.getInitialMessage()` and initial OS `app_links` URI, storing sanitized path in `pendingDeepLinkProvider`.
3. **Post-Auth Activation Side Effects:** Once `AuthAuthenticated` resolves, `RealtimeController` initiates Socket.IO `/rt` connection, `PushRouter` syncs FCM token via `POST /v1/me/devices` if changed, and `unreadCountersProvider` fetches `GET /v1/notifications/unread-count`.
4. **Exit & Disposal:** `GoRouter.refreshListenable` reacts to `(bootstrapProvider, authStateProvider)` resolving and replaces `/splash` with the destination route (`go()`, removing `/splash` from back stack so hardware Back never returns to splash).

### 1.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints:**
  - `GET /v1/meta/version?platform=android|ios&appVersion=1.0.0` (Public, `Cache-Control: max-age=60`).
  - `GET /v1/modes?includeDisabled=false` + `GET /v1/categories?mode=all` (`If-None-Match` ETag SWR).
  - `POST /v1/auth/refresh` (only when stored access JWT expired & refresh token exists).
  - `GET /v1/me` (background session validation & `quotas`/`preferences` sync when authenticated).
  - `POST /v1/me/devices` & `GET /v1/notifications/unread-count` (background post-auth).
- **Socket.IO (`/rt`):** Initiated asynchronously once `AuthAuthenticated` resolves (`auth: { token }`), auto-joining `user:{userId}`.
- **Local Storage / Cache Keys:**
  - `FlutterSecureStorage`: `sellox.access_token`, `sellox.refresh_token`, `sellox.device_id`.
  - `SharedPreferences`: `onboarding_completed_v1`, `active_mode_v1`, `locale_v1`, `theme_mode_v1`.
  - `DiskJsonCache`: `modes_v1.json` (+ ETag), `categories_v1.json` (+ ETag), `meta_version_v1.json`, `me_profile_v1.json`.
  - Bundled fallback asset: `assets/seed/modes_bootstrap.json`.
- **Analytics Events (`01 §10`):** Sentry app-start transaction (`app_cold_start_ms`, `auth_restore_outcome`, `mode_cache_hit`).

### 1.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading (Normal `<= 2.0s`)** | Centered brand monogram with subtle pulse on `canvas`; zero blocking spinner text under `800ms`. | — |
| **Populated (Resolved)** | Immediately redirects out of `/splash` via `appRedirectGuard`. | — |
| **Empty (First Install)** | Not shown as empty state; routes immediately to `/onboarding` using bundled `modes_bootstrap.json`. | — |
| **Offline / Stale Cache** | Loads cached `meta_version_v1.json`, `modes_v1.json`, and `modes_bootstrap.json`; resolves to `/explore` within `<= 2.0s` where `SxOfflineBanner` renders non-blockingly. | `en`: *"Offline mode — using saved areas"* / `ml`: *"ഓഫ്‌ലൈൻ — സേവ് ചെയ്ത വിവരങ്ങൾ കാണിക്കുന്നു"* |
| **Error / Rate-Limited** | If `GET /v1/meta/version` or `POST /v1/auth/refresh` returns `503`/`500`/`429`, falls back to Guest or cached state cleanly unless `refresh` returned `401` (clears session -> `/explore` as Guest). If network hangs > `4.0s` with zero cache, shows `[Retry]` + `[Continue as Guest]`. | `en`: *"Taking longer than usual to connect"* / `ml`: *"കണക്റ്റ് ചെയ്യാൻ പതിവിലും കൂടുതൽ സമയമെടുക്കുന്നു"* |
| **Account Suspended (`AuthSuspended`)** | Routes to `/suspended` lock screen displaying reason and Grievance Officer link. | `en`: *"Account suspended"* / `ml`: *"അക്കൗണ്ട് താൽക്കാലികമായി നിർത്തിവച്ചിരിക്കുന്നു"* |

### 1.7 Edge Cases & Guardrails
- **Single-Flight Refresh Deadlock Prevention:** If `authStateProvider` fails token refresh with timeout (`4s`) while offline, do **not** wipe valid refresh tokens in `TokenVault`; only `401 UNAUTHORIZED` / `403 FORBIDDEN` clears `TokenVault` (`07 §5.2`).
- **Stale Version Config Cache:** Always bundle `modes_bootstrap.json` and `AppEnv.mapTileUrlTemplate` (`07 §10.2`) so a fresh install with airplane mode enabled still boots into `/onboarding` -> `/explore` without crashing.
- **Cold-Start Deep Link While Unauthenticated:** If a terminated push (`sellox://deals/<convId>`) launches the app while `AuthGuest`, `pendingDeepLinkProvider` stores `/deals/<convId>`; `appRedirectGuard` sends the user to `/login?from=%2Fdeals%2F<convId>`, resuming directly into the chat thread after OTP/Google login.
- **2.0x Font Scale & Malayalam:** Wordmark and timeout buttons sit inside `SingleChildScrollView` + `ConstrainedBox(minHeight: 48)` to avoid vertical overflow on small `320dp` screens.

### 1.8 Test Acceptance Criteria
- **`US-01.05` / `J-DISC-01a`:** Given an expired 15-min JWT and valid 30-day refresh token in `TokenVault`, launching `/splash` triggers exactly one `POST /v1/auth/refresh`, stores rotated tokens, and navigates to `/explore` within `<= 2.0s` without prompting `/login`.
- **`US-01.05` / `J-DISC-01b`:** Given a revoked/reused refresh token returning `401 UNAUTHORIZED`, `/splash` clears `TokenVault` and redirects to `/explore` as `AuthGuest` (or `/login` if a protected deep link is pending).
- **`US-02.01` / `J-DISC-01c`:** With airplane mode enabled on cold start, `/splash` loads `DiskJsonCache` / `modes_bootstrap.json` and reaches `/explore` in `<= 2.0s` with zero unhandled exceptions.
- **`07 §4.3` / `J-DISC-01d`:** When `GET /v1/meta/version` returns `forceUpdate: true`, user is locked onto `/force-update` and cannot navigate back to `/explore`.

---

## 2. Page 2: Onboarding Carousel (`/onboarding`)

### 2.1 Route, Access & Phase
- **Canonical `GoRouter` Path:** `/onboarding` (`00 §12`, `RoutePaths.onboarding`, Root Navigator).
- **Auth Requirement:** Public (first-run flow; never requires login).
- **Deep Link:** `sellox://onboarding` (rare; only rendered when `onboardingCompletedProvider == false`, or re-accessible from Settings tour).
- **Target Phase:** Phase `0` (shell + language + interests) · Phase `1` (locality gazetteer manual fallback `GET /v1/localities/search?q=`).
- **PRD Linkage:** `01 US-01.01`, `US-02.02`, `US-21.01`.

### 2.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Welcome first-time users in their preferred language (`en` or `ml`), explain why foreground location is requested with manual area fallback (`Technopark Phase 1` default `8.5581° N, 76.8816° E`), capture mode interests to set the initial `activeMode`, and preview the optional "Connect your AI" capability.
- **Entry Paths:** Redirect from `/splash` when `onboarding_completed_v1 == false`.
- **Exit Paths:**
  - Tap *Continue to Explore* / *Skip* -> persists `onboarding_completed_v1 = true`, sets `activeModeProvider`, navigates `context.go('/explore?mode=<key>')` (or `pendingDeepLinkProvider` if launched via deep link).
  - Tap *Sign in* / *Learn about AI Connect* -> persists onboarding completion and pushes `/login?from=%2Fme%2Fai` (for AI Connect) or `/login?from=%2Fexplore`.

### 2.3 Visual Component Tree
```text
OnboardingScreen (ConsumerStatefulWidget) [app/lib/features/onboarding/presentation/screens/onboarding_screen.dart]
├── Scaffold (backgroundColor: SxModeTheme.of(ctx).canvas)
│   └── SafeArea
│       └── Column
│           ├── TopHeaderRow (padding: SxSpacing.lg)
│           │   ├── StepDotsIndicator (4 dots in mode.primary / borderSubtle)
│           │   └── SkipTextButton ("Skip" / "ഒഴിവാക്കുക", minSize: 48x48dp)
│           ├── Expanded
│           │   └── PageView (physics: NeverScrollableScrollPhysics or controlled swipe)
│           │       ├── Step 1: LanguageStepCard
│           │       │   ├── BrandWelcomeHero (SxTypography.displayLg)
│           │       │   └── LanguageOptionTiles (English | മലയാളം, minHeight: 72dp, instant live preview)
│           │       ├── Step 2: LocationRationaleStepCard
│           │       │   ├── SpatialIllustration (radius circle visual)
│           │       │   ├── SxPrimaryButton ("Allow Location" / "ലൊക്കേഷൻ അനുവദിക്കുക")
│           │       │   ├── LocalitySearchInput (GET /v1/localities/search?q=)
│           │       │   └── SxSecondaryButton ("Use Technopark / Default Area")
│           │       ├── Step 3: ModeInterestsStepCard
│           │       │   └── Wrap / 2-Column Intrinsic Grid of Enabled Modes (modeConfigProvider)
│           │       └── Step 4: ConnectAiTeaserStepCard
│           │           ├── McpHighlightSummary (Claude, Gemini, ChatGPT, Cursor logos)
│           │           ├── SxSecondaryButton ("Sign in & Connect AI" -> /login?from=/me/ai)
│           │           └── SxPrimaryButton ("Start Exploring" -> /explore)
│           └── StickyBottomBar (padding: SxSpacing.lg)
│               └── Row / Column (if textScale > 1.45)
│                   ├── SxSecondaryButton ("Back") [steps 2..4]
│                   └── SxPrimaryButton ("Next" / "Start Exploring")
└── Providers Watched:
    ├── localeProvider             [core/l10n/locale_provider.dart]
    ├── modeConfigProvider         [core/mode/mode_config_provider.dart]
    ├── activeModeProvider         [core/mode/active_mode_provider.dart]
    ├── locationServiceProvider    [core/location/location_service.dart]
    └── onboardingControllerProvider [features/onboarding/application/onboarding_controller.dart]
```

### 2.4 Complete Functionality Lifecycle
1. **Mount & Telemetry:** `OnboardingScreen` initializes `PageController(initialPage: 0)` and emits `onboarding_started { initial_language }` (`01 §10.2`).
2. **Step 1 — Language Selection (`en` vs `ml`):**
   - Tapping `മലയാളം` (`ml`) or `English` (`en`) immediately invokes `ref.read(localeProvider.notifier).setLocale(...)`, persisting `locale_v1` in `SharedPreferences`, updating `Accept-Language` on `apiDioProvider`, and re-rendering all onboarding copy live on the next frame (`US-01.01 AC-1`).
   - Background-refreshes `modeConfigProvider` with the updated `Accept-Language` so mode names in Step 3 render in Malayalam (`റിയൽ എസ്റ്റേറ്റ്`, `വാഹനങ്ങൾ`, etc.).
3. **Step 2 — Location Rationale & Manual Area Fallback:**
   - Displays plain-language explanation: *"Foreground-only location shows listings within 5–15 km around you. Never tracked in background."*
   - **Action A (*Allow Location*):** Invokes `locationServiceProvider.requestAndGetPosition()` (`Geolocator.requestPermission()` -> `whileInUse` single fix, `timeout: 8s`). On grant -> stores `{ lat, lng, source: 'gps' }` in `exploreViewportOriginProvider`, emits `onboarding_location_decided { grant_type: 'gps' }`, and auto-advances to Step 3.
   - **Action B (*Permission Denied* / *Choose Area Manually*):** Opens/focuses inline locality search input debounced at `250ms` -> `GET /v1/localities/search?q=<input>` (e.g., `"Kazhakkoottam"`, `"കഴക്കൂട്ടം"`, `"Technopark"`). Tapping a result stores `{ lat: locality.center.lat, lng: locality.center.lng, localityId: locality.id, name: locality.name, source: 'manual' }` and emits `onboarding_location_decided { grant_type: 'manual', locality_id }`.
   - **Action C (*Skip / Use Default*):** Sets Technopark Phase 1 center (`8.5581, 76.8816`, zoom `14`, `01 §3`) and emits `onboarding_location_decided { grant_type: 'default' }`.
4. **Step 3 — Mode Interests Picker:**
   - Displays all `enabled: true` non-virtual modes from `modeConfigProvider` (`real_estate`, `motors`, `gadgets`, `appliances`, `furniture`).
   - Multi-select chips (each tile shows mode icon, `en`/`ml` title, and `defaultRadiusKm`).
   - Live theme preview: Selecting a single mode (`motors`) temporarily previews that mode's `SxModeTheme` on the onboarding buttons (`280ms` morph). Selecting `0` or `>= 2` modes resolves initial active mode to `'all'` (`#4F46E5`, `5 km` default); selecting exactly `1` mode sets `activeModeProvider` to that mode (`US-01.01 AC-3`).
5. **Step 4 — "Connect Your AI" Teaser & Completion:**
   - Explains MCP connectivity (`Claude`, `Gemini`, `ChatGPT`, `Cursor`, `VS Code`) without blocking guest exploration.
   - Tapping *Start Exploring* (or *Skip* on any step) persists `onboarding_completed_v1 = true` in `SharedPreferences`, sets `activeModeProvider`, emits `onboarding_completed { selected_modes[], language, duration_sec }`, and executes `context.go(pendingDeepLink ?? '/explore?mode=${activeMode.key}')`.
   - Tapping *Sign in & Connect AI* persists `onboarding_completed_v1 = true` and navigates `context.go('/login?from=%2Fme%2Fai')`.
6. **Disposal:** Cancels locality search `CancelToken` and `PageController`.

### 2.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints:**
  - `GET /v1/modes?includeDisabled=false` (via `modeConfigProvider`, cached).
  - `GET /v1/localities/search?q=<query>&limit=10` (manual area fallback).
- **Socket.IO:** None (public pre-login step).
- **Local Storage Keys:** `SharedPreferences`: `onboarding_completed_v1`, `locale_v1`, `active_mode_v1`, `default_explore_origin_v1` (`{ lat, lng, localityId, label }`).
- **Analytics Events (`01 §10.2`):** `onboarding_started`, `onboarding_location_decided`, `onboarding_completed`.

### 2.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading** | Instant render from cached/bundled `modes_bootstrap.json`; locality typeahead shows 3 `SxSkeletonCard` rows while fetching. | `en`: *"Finding areas near you..."* / `ml`: *"സ്ഥലങ്ങൾ തിരയുന്നു..."* |
| **Populated** | 4-step paged carousel with mode tiles (`en`/`ml`) and live locality pills. | `en`: *"What are you looking for today?"* / `ml`: *"ഇന്ന് നിങ്ങൾ എന്താണ് തിരയുന്നത്?"* |
| **Empty (Locality Search)** | When `GET /v1/localities/search` returns `[]`, shows helpful suggestion to pick Technopark/Kazhakkoottam. | `en`: *"No matching area found. Try 'Kazhakkoottam' or use Technopark default."* / `ml`: *"ഈ സ്ഥലം കണ്ടെത്താനായില്ല. 'കഴക്കൂട്ടം' എന്ന് തിരയുക അല്ലെങ്കിൽ ടെക്നോപാർക്ക് തിരഞ്ഞെടുക്കുക."* |
| **Offline / Stale Cache** | Steps 1, 3, 4 work 100% offline via `modes_bootstrap.json`; Step 2 shows bundled fallback chips (`Kazhakkoottam`, `Technopark`, `Sreekaryam`, `Kulathoor`) if offline. | `en`: *"Offline — quick Kerala areas shown"* / `ml`: *"ഓഫ്‌ലൈൻ — പ്രധാന സ്ഥലങ്ങൾ കാണിക്കുന്നു"* |
| **Error / Rate-Limited** | Non-blocking `SxErrorBanner` on locality search `503`/`429` with `[Retry]` and default area fallback button. | `en`: *"Could not search areas right now"* / `ml`: *"സ്ഥലങ്ങൾ തിരയുന്നതിൽ തടസ്സം നേരിട്ടു"* |
| **Permission Denied (GPS)** | Inline non-blocking card when OS GPS permission denied (`LocationPermission.denied` or `deniedForever`), focusing manual area picker + Technopark fallback. Never loops OS permission prompt twice. | `en`: *"Location permission not granted. Pick your neighbourhood below or explore Technopark."* / `ml`: *"ലൊക്കേഷൻ അനുമതി നൽകിയിട്ടില്ല. താഴെ സ്ഥലം തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ ടെക്നോപാർക്ക് കാണുക."* |

### 2.7 Edge Cases & Guardrails
- **Permanent GPS Denial (`deniedForever`):** Offers a secondary `"Open App Settings"` link via `Geolocator.openAppSettings()` alongside manual locality search so users are never stuck.
- **Cold-Start Deep Link Override:** If user arrived via `sellox://listing/SX-7K3P9Q` on first install and taps *Skip* on Step 1, onboarding completes and routes directly to `/listing/SX-7K3P9Q` instead of `/explore`.
- **2.0x Font Scale & Malayalam Wrapping:** Mode tiles in Step 3 use `IntrinsicHeight` rows (never fixed `childAspectRatio` per `06 §6.1 #2`), and Step 2/4 CTA rows switch to vertical `Column` when `textScale > 1.45`.

### 2.8 Test Acceptance Criteria
- **`US-01.01` / `J-DISC-02a`:** Selecting `മലയാളം` on Step 1 immediately re-renders Steps 1–4 in `ml` and persists `Accept-Language: ml` across app restart.
- **`US-01.01` / `J-DISC-02b`:** Denying OS GPS permission on Step 2 displays the manual locality search (`GET /v1/localities/search?q=kazhak`) and Technopark default (`8.5581, 76.8816`), completing cleanly without crashing.
- **`US-01.01` / `J-DISC-02c`:** Selecting solely `Motors` on Step 3 and finishing sets `activeModeProvider` to `motors` (`#DC2626`, `15 km`), marks `onboarding_completed_v1 = true`, and ensures `/onboarding` does not reappear on subsequent relaunch.

---

## 3. Page 3: Auth — Login & OTP Verify (`/login`, `/login/otp`, Google Sign-In)

### 3.1 Route, Access & Phase
- **Canonical `GoRouter` Paths (`00 §12`, `07 §4.2`):**
  - `/login` (`RoutePaths.login`, Root Navigator; alias `/auth/login` -> `/login`)
  - `/login/otp` (`RoutePaths.loginOtp`, Root Navigator; alias `/auth/otp` -> `/login/otp`)
- **Auth Requirement:**
  - `/login`: Guest-only (`appRedirectGuard` redirects authenticated users to sanitized `from` or `/explore`).
  - `/login/otp`: Guest (for `purpose=LOGIN`) OR Authenticated Google-only user upgrading phone verification (`purpose=PHONE_CHANGE` / linking phone before selling, `01 US-01.04 AC-2`).
- **Deep Link:** `sellox://login?from=...`, `sellox://login/otp?challengeId=...&maskedPhone=...&purpose=LOGIN|PHONE_CHANGE`.
- **Target Phase:** Phase `0` (Foundations).
- **PRD Linkage:** `01 US-01.02`, `US-01.03`, `US-01.04`, `US-01.05`, `10 §2`.

### 3.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Passwordless Indian/international Phone OTP sign-up/sign-in and one-tap Google Sign-In (`00 D-01`), plus seamless just-in-time auth gating that returns the user to their exact intended listing, chat, or sell flow.
- **Entry Paths:**
  - Unauthenticated tap on *Chat*, *Make Offer*, *Watch*, *Save Search*, *+ Sell*, *Deals* tab, *Me* sign-in card, *Report*, *Ask Question*, or *Notifications* -> `/login?from=<encoded_path>`.
  - Google-only user lacking `PHONE` verification tapping *Publish* -> `/me/verification?requiredFor=sell` -> `/login/otp?purpose=PHONE_CHANGE`.
- **Exit Paths:**
  - Auth success -> `DeepLinkNormalizer.sanitizeInternalRedirect(from) ?? '/explore'`.
  - Tap *Continue browsing as Guest* (`×` / Back) -> `context.pop()` or `context.go('/explore')`.
  - Account `UserStatus.SUSPENDED` (`403 FORBIDDEN`) -> `/suspended`.

### 3.3 Visual Component Tree
```text
LoginScreen (ConsumerStatefulWidget) [app/lib/features/auth/presentation/screens/login_screen.dart]
├── Scaffold (backgroundColor: modeTheme.surface)
│   └── SafeArea
│       └── SingleChildScrollView (padding: SxSpacing.lg)
│           ├── TopDismissBar (Close '×' 48x48dp -> Guest return, LanguageTogglePill en|ml)
│           ├── AuthHeader (OxHornLogo + "Sign in to Sell-Ox" + contextual reason banner from `from`)
│           ├── PhoneInputSection
│           │   ├── CountryCodeSelector ("🇮🇳 +91" default, E.164 picker sheet)
│           │   └── PhoneTextFormField (10-digit numeric keyboard, SxRadius.md, minHeight: 56dp)
│           ├── SxPrimaryButton ("Send 6-Digit OTP" / "OTP അയയ്ക്കുക", loading state)
│           ├── DividerWithText ("OR" / "അല്ലെങ്കിൽ")
│           ├── GoogleSignInButton (minHeight: 48dp, BorderStrong outline, Google mark)
│           ├── SxErrorBanner (inline error for 429 RATE_LIMITED countdown / 401 / 503)
│           └── TermsAndPrivacyNotice (bilingual DPDP consent summary + clickable links)

OtpVerifyScreen (ConsumerStatefulWidget) [app/lib/features/auth/presentation/screens/otp_verify_screen.dart]
├── Scaffold (backgroundColor: modeTheme.surface)
│   └── SafeArea
│       └── SingleChildScrollView (padding: SxSpacing.lg)
│           ├── BackButton (48x48dp) + Header ("Enter 6-digit code sent to +91******3210")
│           ├── OtpPinInputRow (6 individual boxes, SxTypography.mono, autofillHint: oneTimeCode)
│           ├── SxErrorBanner (remaining attempts e.g. "3 attempts left", OTP_EXPIRED, OTP_TOO_MANY_ATTEMPTS)
│           ├── ResendCountdownRow ("Resend OTP in 00:48" -> SxSecondaryButton "Resend OTP")
│           ├── FallbackHint (Google Sign-In link if OTP_TOO_MANY_ATTEMPTS)
│           └── SxPrimaryButton ("Verify & Continue" / "സ്ഥിരീകരിക്കുക")
└── Providers Watched / Used:
    ├── authControllerProvider     [features/auth/application/auth_controller.dart]
    ├── authStateProvider          [core/auth/auth_state_provider.dart]
    ├── localeProvider             [core/l10n/locale_provider.dart]
    └── pendingDeepLinkProvider    [core/router/...]
```

### 3.4 Complete Functionality Lifecycle
1. **Mount (`/login`):** Reads optional `from` query parameter (`Uri.decodeComponent`). Renders contextual reassurance copy (e.g., if `from` starts with `/deals` -> *"Sign in to chat safely without sharing your number"*; if `/sell` -> *"Verify your number to post listings"*).
2. **Phone Number Entry & OTP Request:**
   - User types 10-digit mobile number (default `+91`). Client normalizes to E.164 (`^\+[1-9]\d{7,14}$`) and enables *Send 6-Digit OTP*.
   - Tap *Send 6-Digit OTP* -> disables button, shows loading spinner, sends `POST /v1/auth/otp/request { phone, purpose: 'LOGIN' }`.
   - Server generates 6-digit OTP (`5 min` TTL, `5` attempts max, `3 requests / 15 min` per phone, `00 §14`), returns `200 { challengeId, expiresAt, resendAfterSec: 60, maskedPhone }`.
   - Client pushes `/login/otp?challengeId=<uuid>&maskedPhone=<masked>&from=<from>&purpose=LOGIN&resendAfterSec=60&expiresAt=<iso>`.
3. **OTP Entry & Verification (`/login/otp`):**
   - Auto-focuses 6-digit OTP field (`AutofillHints.oneTimeCode` for Android SMS Retriever / iOS QuickType).
   - Starts two live `Timer.periodic(1s)` countdowns: `resendAfterSec` (`60s`) and challenge `expiresAt` (`5m`).
   - Submitting 6 digits (auto-submit on 6th digit or tap *Verify & Continue*) calls `POST /v1/auth/otp/verify { challengeId, otp, deviceName }`.
   - **On `200 OK`:**
     - `TokenVault` writes `{ accessToken, refreshToken }` to `flutter_secure_storage` (`07 §9.3`).
     - `authStateProvider` updates to `AuthAuthenticated(user)`.
     - Fires background `POST /v1/me/devices` (FCM registration), `RealtimeController` connects `/rt`, and `localeProvider` syncs `PATCH /v1/me` if onboarding chose `ml` while user is new (`isNewUser: true`).
     - Redirects via `DeepLinkNormalizer.sanitizeInternalRedirect(from) ?? '/explore'`.
   - **On `400 OTP_INVALID`:** Clears 6 boxes, focuses box 0, announces semantic error, shows localized message + remaining attempts (`5 - attempts`).
   - **On `400 OTP_EXPIRED`:** Disables verify, immediately enables *Resend OTP*.
   - **On `429 OTP_TOO_MANY_ATTEMPTS`:** Locks OTP submit, parses `Retry-After` / `RateLimit-Reset` seconds into countdown banner, and highlights *Continue with Google* alternative (`04 §1.5`).
4. **Google Sign-In Flow (on `/login`):**
   - Tap *Continue with Google* -> invokes `GoogleSignIn(serverClientId: AppEnv.googleServerClientId).signIn()`.
   - User cancels OS picker -> silently resets button state (no error toast).
   - Obtains `googleAuth.idToken` -> calls `POST /v1/auth/google { idToken, deviceName }` (`options.extra['skipAuth'] = true`).
   - On `200 OK`: writes tokens to `TokenVault`, sets `AuthAuthenticated`, navigates to `from` or `/explore`. Note: if `from` is `/sell`, `appRedirectGuard` checks `user.hasVerifiedPhone`; if false, redirects to `/me/verification?requiredFor=sell&from=/sell` (`07 §4.3`, `01 US-01.04 AC-2`).
5. **Disposal:** Disposes `TextEditingController`, `FocusNode`, resend/expiry timers, and cancels active auth `CancelToken`s.

### 3.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints (`04 §2.2`):**
  - `POST /v1/auth/otp/request` (`RATE_AUTH_OTP`: 3/15m phone, 10/15m IP)
  - `POST /v1/auth/otp/verify` (`RATE_AUTH_VERIFY`: 5 attempts/challenge)
  - `POST /v1/auth/google` (`RATE_AUTH_VERIFY`)
  - `POST /v1/me/devices` (post-login push binding)
- **Socket.IO:** Connected immediately on `AuthAuthenticated` via `RealtimeController`.
- **Local Storage:** `TokenVault` (`accessToken`, `refreshToken`); `SharedPreferences` does **not** store auth credentials (`07 §9.3`).
- **Analytics Events (`01 §10.2`):** `auth_otp_requested` (`country_code`, `is_resend`), `auth_login_succeeded` (`auth_provider`, `is_new_user`, `entry_route`), `auth_login_failed` (`auth_provider`, `error_code`).

### 3.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading** | Button renders centered `20dp` spinner; phone/Google inputs locked to avoid double-submit. | `en`: *"Sending code..."* / `ml`: *"കോഡ് അയയ്ക്കുന്നു..."* |
| **Populated (OTP Active)** | 6 numeric cells + active resend timer (`00:59`) + expiry hint (`5m`). | `en`: *"Enter the 6-digit code sent to +91******3210"* / `ml`: *"+91******3210-ലേക്ക് അയച്ച 6 അക്ക കോഡ് നൽകുക"* |
| **Empty (Initial `/login`)** | Empty phone input with `+91` prefix + `GoogleSignInButton` + Guest dismiss button. | `en`: *"Mobile number"* / `ml`: *"മൊബൈൽ നമ്പർ"* |
| **Offline / Stale Cache** | Pre-flight connectivity warning in `SxErrorBanner`; buttons disabled with `[Retry]` when offline. | `en`: *"No internet connection. Connect to sign in."* / `ml`: *"ഇന്റർനെറ്റ് ഇല്ല. സൈൻ ഇൻ ചെയ്യാൻ കണക്റ്റ് ചെയ്യുക."* |
| **Error / Rate-Limited** | `400 VALIDATION_ERROR`: inline phone error.<br>`429 RATE_LIMITED`/`OTP_TOO_MANY_ATTEMPTS`: live countdown from `RateLimit-Reset` + Google Sign-In nudge.<br>`403 FORBIDDEN`: account suspended dialog/route.<br>`503 UPSTREAM_UNAVAILABLE`: retry CTA. | `en`: *"Too many OTP attempts. Try again in 14m or use Google."* / `ml`: *"OTP ശ്രമങ്ങൾ പരിധി കവിഞ്ഞു. 14 മിനിറ്റിന് ശേഷം ശ്രമിക്കുക അല്ലെങ്കിൽ Google ഉപയോഗിക്കുക."* |
| **Permission Denied** | SMS autofill is optional; if SMS consent is dismissed, manual numeric entry works identically. | — |

### 3.7 Edge Cases & Guardrails
- **Double-Tap Prevention:** Disable *Send OTP* and *Verify* immediately on tap until response or error arrives.
- **Changing Phone Number:** Back button on `/login/otp` returns to `/login` preserving typed number; requesting a new OTP supersedes prior unconsumed challenge (`10 §2.3.2`).
- **Open-Redirect Attack Prevention:** Navigating to `sellox://login?from=https://phishing.tld` runs `DeepLinkNormalizer.sanitizeInternalRedirect`, rejecting non-`/` paths and falling back safely to `/explore`.
- **Google Account Email Already Matched vs Phone User:** Handled server-side in `POST /v1/auth/google` (`04 §2.2`); client handles `AuthAuthenticated` uniformly regardless of whether user is `isNewUser`.
- **2.0x Font Scale & Malayalam:** Terms text wraps inside `SingleChildScrollView`; OTP boxes keep fixed `44dp` width or flex evenly via `Expanded` inside a `Row` so 6 digits never wrap onto two rows.

### 3.8 Test Acceptance Criteria
- **`US-01.03` / `J-DISC-03a`:** Submitting valid `+91` phone requests OTP (`200`), navigates to `/login/otp`, verifies valid 6-digit code (`200`), persists tokens in `TokenVault`, and redirects to sanitized `from` route.
- **`US-01.03` / `J-DISC-03b`:** Submitting 4 wrong codes returns `400 OTP_INVALID` showing remaining attempts; 5th wrong code returns `429 OTP_TOO_MANY_ATTEMPTS` and locks challenge; > 3 OTP requests in 15 min shows `RateLimit-Reset` countdown timer.
- **`US-01.04` / `J-DISC-03c`:** Tapping *Continue with Google* sends Google `idToken` to `POST /v1/auth/google` and signs user in; if that user taps `+ Sell`, `appRedirectGuard` routes to `/me/verification?requiredFor=sell`.
- **`US-01.02` / `J-DISC-03d`:** Tapping Close `×` returns Guest to prior public route with zero login wall.

---

## 4. Page 4: Global Mode Switcher Top Bar & Mode Picker Bottom Sheet (Shell Component)

### 4.1 Route, Access & Phase
- **Canonical `GoRouter` Attachment:** Shared shell chrome rendered across `StatefulShellRoute.indexedStack` branches (`00 §12`): `/explore` (branch 0, `floatingOverlay` variant) and `/browse` (branch 1, `pinnedAppBar` variant), plus condensed header integration on `/deals` and `/me`.
- **Auth Requirement:** Public (`mode` switching works identically for Guest & Authenticated users; best-effort profile preference sync fires only when `AuthAuthenticated`).
- **Deep Link:** Mode overrides via `?mode=<modeKey>` on `/explore?mode=motors` or `/browse?mode=real_estate` (`07 §3.1`, `§4.2`).
- **Target Phase:** Phase `0` (6 MVP modes: `all`, `real_estate`, `motors`, `gadgets`, `appliances`, `furniture`) · Phase `3` (dynamic config-driven rollout of `fashion`, `hobbies`, `pets`, `commercial`, `free`).
- **PRD Linkage:** `01 US-02.01`, `US-02.02`, `US-02.03`, `US-02.04`, `01 §8.1`.

### 4.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Transform the entire Sell-Ox experience (color theme, default search radius, quick filter chips, map pin morphology, category facets, card slots, and AI Assistant context) in `< 100 ms` from a single top-bar tap without navigating away or losing active map location / Sell drafts / Deals chats (`07 §3.2`).
- **Entry Paths:** Visible persistently at top of `/explore` and `/browse`. Deep link `?mode=<key>` syncs active mode on route entry.
- **Exit / Action Paths:**
  - Tap Mode Pill (`[🐂 Real Estate ▾]`) -> opens `SxModePickerSheet` modal bottom sheet.
  - Tap Search icon / `SxTopSearchBar` -> pushes `/search?mode=<activeMode>`.
  - Tap AI Assistant icon (`🤖`, P2) -> pushes `/assistant?mode=<activeMode>`.
  - Tap Notification Bell (`🔔`) -> pushes `/notifications` (or `/login?from=%2Fnotifications` if Guest).

### 4.3 Visual Component Tree
```text
SxModeSwitcherBar (ConsumerWidget) [app/lib/core/widgets/mode_top_bar.dart]
├── Variants: ModeTopBarVariant.floatingOverlay (/explore) | ModeTopBarVariant.pinnedAppBar (/browse)
├── Container (height: 56dp + SafeArea.top, surfaceElevated + level3 shadow on map)
│   └── Row
│       ├── ModePillButton (minHeight: 48dp, padding: 6dp 12dp, primarySoft fill, radius: pill)
│       │   ├── OxHornMonogram / ModeIcon (28x28dp, mode.gradientStart -> gradientEnd)
│       │   ├── Flexible -> Text(activeMode.name, maxLines: 1, overflow: ellipsis, SxTypography.title)
│       │   └── Icon(Icons.keyboard_arrow_down_rounded)
│       ├── Spacer (or expanded SxTopSearchBar inline on /browse)
│       └── UtilityIconRow
│           ├── IconButton(Search, 48x48dp) -> /search
│           ├── IconButton(Assistant, 48x48dp, visible when features.aiAssistant/P2) -> /assistant
│           └── NotificationBellButton(48x48dp) + UnreadBadgeDot(unreadCountersProvider) -> /notifications

SxModePickerSheet (ConsumerWidget) [app/lib/core/widgets/mode_selector_sheet.dart]
├── ModalBottomSheet (24dp top radius, SxDurations.sheetOpen 320ms)
│   └── SafeArea
│       └── Column (mainAxisSize: min)
│           ├── DragHandle (36x4dp) + Header ("Switch Marketplace Mode" + Close 48x48dp)
│           ├── Subtitle ("Changes map pins, filters, specs & AI assistant context")
│           └── Flexible -> SingleChildScrollView
│               ├── Grid / Wrap of Enabled Modes (2-col IntrinsicHeight rows, minHeight: 84dp)
│               │   └── ModeTile (icon circle, en/ml name, defaultRadiusKm, cached active count, selected check)
│               └── Optional Phase 3 Disabled Preview Section (only when includeDisabled/preview flagged)
└── Providers Watched:
    ├── activeModeProvider         [core/mode/active_mode_provider.dart]
    ├── modeConfigProvider         [core/mode/mode_config_provider.dart]
    ├── modeThemeProvider          [core/theme/mode_theme_provider.dart]
    ├── unreadCountersProvider     [features/notifications/application/...]
    └── bootstrapProvider          [core/config/bootstrap_provider.dart]
```

### 4.4 Complete Functionality Lifecycle
1. **Mount & Hydration:** `SxModeSwitcherBar` watches `activeModeProvider` and `modeConfigProvider`. While `modeConfigProvider` refreshes in background (`If-None-Match` ETag), it renders immediately from `modes_bootstrap.json` / `DiskJsonCache` (zero shimmer flash).
2. **Opening Mode Picker:**
   - User taps `[🐂 <Active Mode> ▾]` -> emits `mode_selector_opened { from_tab, current_mode }`.
   - Opens `SxModePickerSheet` (`320ms` `Curves.easeOutCubic`). Active mode tile renders with `2dp` `mode.primary` border, `mode.primarySoft` fill, and checkmark.
3. **Selecting a Mode (e.g., `real_estate` -> `motors`):**
   - `activeModeProvider.setMode('motors')` updates synchronously (`< 1 frame`).
   - `MaterialApp.router`'s `AnimatedTheme` (`260–280ms`, `Curves.easeOutCubic`) smoothly morphs `SxModeTheme` tokens across `SxModeSwitcherBar`, `SxBottomNav` active indicator pill, map pins, quick chips, and primary CTAs (`06 §4.5`, `07 §3.1`).
   - **Isolation & State Reset Rules (`07 §3.2`):**
     - `exploreFilterProvider` & `browseFilterProvider`: **reset** `categoryKey`, `attr.*`, `listingType`, `priceMin`/`priceMax`, `condition[]`, and update `radiusKm` to `newMode.defaultRadiusKm` (`all=5`, `real_estate=10`, `motors=15`, `gadgets=5`, `appliances=5`, `furniture=5`) unless a custom `polygon` is locked. **Preserve** map `center (lat, lng)` and `zoom`.
     - `exploreMapControllerProvider`: cancels in-flight `GET /v1/map/listings` `CancelToken`, clears old mode pins/clusters, immediately triggers fresh viewport fetch for new mode.
     - `sellDraftControllerProvider(draftId)`, `chatThreadControllerProvider(id)`, and `compareTrayProvider` remain **untouched** (`07 §3.2`).
   - **Persistence & Remote Sync:** Writes `active_mode_v1` to `SharedPreferences`; updates `?mode=<key>` query param if on `/explore` or `/browse`; fires best-effort `PATCH /v1/me { preferences: { preferredMode: key } }` when `AuthAuthenticated` (ignores offline failures).
   - Emits `mode_switched { from_mode, to_mode, from_tab, source: 'top_bar' }`.
   - Closes sheet (`240ms`).
4. **Notification Badge Sync:** `unreadCountersProvider` watches Socket.IO `notification:new` & `agent_action:new` events, updating the red badge dot (`1–99+`) on the bell icon in real time without polling.

### 4.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints:**
  - `GET /v1/modes?includeDisabled=false` & `GET /v1/categories?mode=all` (`ETag` SWR, `Cache-Control: public, max-age=300`).
  - `PATCH /v1/me` (best-effort `preferences.preferredMode` when authenticated).
  - `GET /v1/notifications/unread-count` (hydrated on auth & reconnect).
- **Socket.IO (`/rt`):** `notification:new` -> increments bell unread count live; `agent_action:new` -> updates pending action badge (`00 §9`).
- **Local Storage:** `SharedPreferences`: `active_mode_v1`; `DiskJsonCache`: `modes_v1.json`, `categories_v1.json`.
- **Analytics Events (`01 §10.3`):** `mode_selector_opened`, `mode_switched`.

### 4.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading (Cold Cache Miss)** | Mode pill shows `140×32dp` `SxSkeletonCard` shimmer; bundled fallback resolves in `< 2ms`. | — |
| **Populated** | Active mode pill (`#4F46E5`..`#B45309`) + 6 MVP modes in 2-col `SxModePickerSheet` (plus server-enabled Phase 3 modes). | `en`: *"Switch Marketplace Mode"* / `ml`: *"വിഭാഗം മാറ്റുക"* |
| **Empty (All Modes Disabled Edge)** | Impossible due to bundled `modes_bootstrap.json` guaranteeing `all` + 5 MVP modes. | — |
| **Offline / Stale Cache** | Mode switching works 100% locally via cached/bundled `ModeSummaryDto` (`names.en`, `names.ml`, `themePrimary`, `defaultRadiusKm`); `PATCH /v1/me` skipped/deferred until online. | — |
| **Error / Rate-Limited** | Background `/v1/modes` refresh errors fail silently when cache exists; never interrupt user's active mode switch. | — |
| **Unknown Future Mode (`06 §2.4`)** | If server enables a new mode key unknown to compiled `SxModeTheme.byKey`, `SxThemeFactory.fromServerMode()` derives WCAG-AA `ctaBg`/`primarySoft`/`badgeText` from `mode.themePrimary` via HSL luminance clamping. | Server-supplied `mode.names[lang]` |

### 4.7 Edge Cases & Guardrails
- **Rapid Mode Toggling:** Tapping `motors` -> `gadgets` -> `real_estate` within `200ms` cancels prior `CancelToken`s immediately via `exploreMapControllerProvider` / `browseFeedControllerProvider`, ensuring only the final selected mode renders results.
- **Query Param Deep-Link Conflict:** Opening `sellox://explore?mode=real_estate` updates `activeModeProvider` (`source: 'deep_link'`) before triggering map fetch, preventing a double fetch (`all` then `real_estate`).
- **Malayalam Mode Title Truncation & `2.0x` Scaling:** On `SxModeSwitcherBar`, the mode label sits inside `Flexible` (`maxLines: 1, overflow: TextOverflow.ellipsis`) so `"മൊബൈൽ & ഗാഡ്ജറ്റുകൾ"` never pushes Search/AI/Bell icons off-screen (`06 §6.1 #1`). In `SxModePickerSheet`, tiles use `IntrinsicHeight` rows + `minHeight: 84dp` so 2-line Malayalam mode names and `2.0x` scaled text never clip.

### 4.8 Test Acceptance Criteria
- **`US-02.02` / `J-DISC-04a`:** Tapping top-bar mode pill opens `SxModePickerSheet`; choosing `motors` updates `ThemeData` primary to `#DC2626`, default radius to `15 km`, bottom nav tint, and persists `motors` across app cold restart.
- **`US-02.02` / `J-DISC-04b`:** Switching from `real_estate` (with `bedrooms=3` active) to `motors` clears `bedrooms` and `categoryKey`, preserves current map `(lat, lng, zoom)`, cancels in-flight `real_estate` fetch, and leaves any open `SellDraft` or `ChatThread` untouched.
- **`US-02.04` / `J-DISC-04c`:** Mocking `GET /v1/modes` with `hobbies` (`enabled: true`, `#0D9488`, `10 km`) renders `hobbies` dynamically in `SxModePickerSheet` and applies WCAG-AA derived theme tokens with zero client code changes.

---

## 5. Page 5: Explore Map Home (`/explore`)

### 5.1 Route, Access & Phase
- **Canonical `GoRouter` Path:** `/explore` (`00 §12`, `StatefulShellRoute` Branch `0`, `RoutePaths.explore`).
- **Auth Requirement:** Public (`AuthGuest` allowed; authenticated users additionally receive personalized `isWatched` flags and exclusion of blocked sellers, `04 §2.4`).
- **Deep Link:** `sellox://explore?mode=&lat=&lng=&radiusKm=&q=&category=` · `https://sellox.app/explore?...`.
- **Target Phase:** Phase `1` (viewport pins/clusters, real-estate plot boundaries, bidirectional peek carousel, `1–50 km` radius & travel-time ETA, offline cache, Technopark fallback) · Phase `2` (fair-price pin colors, `GET /v1/map/heatmap` choropleth, Draw-to-Search freehand lasso polygon, layer toggles) · Phase `3` (Safe-Meet Spots layer).
- **PRD Linkage:** `01 US-03.01`..`US-03.07`, `US-02.02`, `US-02.03`, `US-10.02`, `US-10.03`.

### 5.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Serve as Sell-Ox's map-first landing screen answering *"what is for sale near me right now?"* in one glance using live `flutter_map` viewport clusters, mode-differentiated price pins and real-estate plot polygons, a thumb-reachable synced bottom carousel, radius/travel-time controls, and custom area drawing.
- **Entry Paths:** Post-splash default home route; bottom-nav *Explore* tab; post-onboarding completion; handoff from `/search` (*"View on Map"*); deep link from saved search/push alerts.
- **Exit Paths:**
  - Tap selected pin or carousel card -> pushes `/listing/:id`.
  - Tap *List View* floating pill or *Browse* bottom tab -> switches to `/browse` preserving identical `mode`, `category`, `attr.*`, `radiusKm`, `center`, `bbox`, and `polygon` via shared discovery filter state (`01 US-04.01`, `06 §1.1`).
  - Tap top-bar Search -> pushes `/search?mode=<key>`.
  - Tap AI Assistant icon (`🤖`, P2) -> pushes `/assistant?mode=<key>&lat=...&lng=...`.
  - Tap `+ Sell` center button -> auth/phone-verification check -> pushes `/sell?mode=<key>`.
  - Tap *Save Alert* after drawing lasso or setting filters -> if Guest -> `/login?from=...`; if Authenticated -> opens Save Search sheet (`POST /v1/saved-searches`).
  - Tap *More* (`⚙️`) chip -> opens `SxFacetFilterSheet`.

### 5.3 Visual Component Tree
```text
ExploreMapScreen (ConsumerStatefulWidget) [app/lib/features/explore/presentation/screens/explore_map_screen.dart]
├── Scaffold (backgroundColor: modeTheme.canvas)
│   └── Stack (full-bleed map canvas + floating overlays; >=600dp tablet switches to SplitRow[ListRail 42%, Map 58%])
│       ├── RepaintBoundary -> FlutterMap (mapController, options: MapOptions(initialCenter, initialZoom, flags))
│       │   ├── TileLayer (CachedTileProvider -> bootstrapProvider.map.tileUrl / darkTileUrl)
│       │   ├── CircleLayer (Active search radius circle OR selected APPROXIMATE 250-600m privacy ring)
│       │   ├── PolygonLayer (SxRealEstateBoundaryLayer: zoom >= 15 plot boundaries & active Draw-to-Search polygon)
│       │   ├── PolygonLayer (Phase 2 Heatmap Layer: GET /v1/map/heatmap cells[] with sampleCount >= 3)
│       │   ├── PolylineLayer (Live finger-trace stroke during Draw-to-Search lasso)
│       │   ├── MarkerLayer (User location puck + Safe-Meet Spots P3 + Draggable lasso vertex handles)
│       │   ├── MarkerClusterLayer / PinCollisionFilter Layer
│       │   │   ├── SxClusterMarker (zoom < 14 or >120 items -> count bubble + minPrice tag)
│       │   │   └── SxPricePin (standardPill | propertyTag [8dp radius] | promotedPin [1.5dp goldAmberRim] | freePin)
│       │   └── RichAttributionWidget (MAP_TILE_ATTRIBUTION tucked 4dp above carousel)
│       ├── TopChromeOverlay (SafeArea top)
│       │   ├── SxOfflineBanner (if offline / showing cached viewport)
│       │   ├── SxModeSwitcherBar (variant: floatingOverlay)
│       │   ├── QuickFilterChipStrip (40dp container, horizontal ListView: sub-categories + schema quickChips + "⚙️ More")
│       │   ├── SxDrawAreaToolbar (visible only when interactionMode == drawLasso / closed)
│       │   └── TopControlRow (Left: SxFloatingActionChip "🎯 10 km ▾" -> SxRadiusSelectorSheet; Right: "✏️ Draw Area" + "🗂️ Layers")
│       ├── SxHeatmapLegend (bottom-left above carousel when heatmap layer active, P2)
│       ├── RightMapControlsColumn (above carousel right edge)
│       │   ├── MyLocationFAB (48x48dp, single foreground GPS fix)
│       │   └── SxFloatingActionChip ("☰ List View" -> /browse, WCAG 1.1 parity control)
│       ├── CenterBottomPill ("↻ Search this area" when camera moved away from fetched bbox, or "Save Alert" when lasso closed)
│       └── BottomDock (12dp above SxBottomNav)
│           └── SxMapPeekCarousel (height: 148dp [164dp if ml/textScale>1.3], PageView viewportFraction: 0.84)
│               └── RepaintBoundary -> SxMapPeekCard (photo, shortPrice, PriceVerdict dot, 3 cardSpecs, distance/ETA, Heart)
└── Providers Watched:
    ├── exploreMapControllerProvider [features/explore/application/explore_map_controller.dart]
    ├── exploreFilterProvider        [features/explore/application/explore_filter_notifier.dart]
    ├── activeModeProvider           [core/mode/active_mode_provider.dart]
    ├── modeConfigProvider           [core/mode/mode_config_provider.dart]
    ├── bootstrapProvider            [core/config/bootstrap_provider.dart]
    ├── locationServiceProvider      [core/location/location_service.dart]
    ├── themeModeSettingProvider     [core/theme/...] (includes Dark Map at Night auto 18:00-06:00 IST)
    └── watchlistControllerProvider  [features/saved/application/...]
```

### 5.4 Complete Functionality Lifecycle

```mermaid
sequenceDiagram
    actor U as "User"
    participant UI as "ExploreMapScreen + Carousel"
    participant CTRL as "ExploreMapController"
    participant LOC as "LocationService (GPS)"
    participant API as "Fastify /v1/map/*"
    participant CACHE as "DiskJsonCache"

    U->>UI: "Open /explore"
    UI->>CACHE: "Load last_explore_viewport_{mode}.json (if any)"
    CACHE-->>UI: "Instant cached pins & cards (if offline/cold)"
    UI->>LOC: "Check whileInUse permission & single GPS fix (8s timeout)"
    alt "GPS granted"
        LOC-->>CTRL: "LatLng(userLat, userLng)"
    else "Denied or timeout"
        LOC-->>CTRL: "Manual origin or Technopark (8.5581, 76.8816, zoom 14)"
    end
    CTRL->>API: "GET /v1/map/listings?bbox=...&zoom=14&mode=all"
    API-->>CTRL: "200 { clusters[], pins[], totalInViewport }"
    CTRL->>API: "GET /v1/search?bbox=...&mode=all&limit=20 (hydrate carousel cards)"
    API-->>CTRL: "200 { data: ListingCardDto[] }"
    CTRL->>CACHE: "Persist viewport snapshot"
    CTRL-->>UI: "Render pins/clusters + sync SxMapPeekCarousel"

    U->>UI: "Pan/zoom map manually"
    UI->>CTRL: "MapEventMoveStart -> Cancel pending timer; if new pan > 150ms, abort CancelToken"
    UI->>CTRL: "MapEventMoveEnd -> 300ms debounce"
    CTRL-->>UI: "Show floating 'Search this area' pill (or auto-fetch if zoom changed)"

    Note over CTRL: "Bidirectional Selection Sync (Zero Loops)"
    U->>UI: "Tap SxPricePin(id)"
    CTRL->>UI: "Pin scales 1.18x (ctaBg); _isProgrammaticScroll=true; PageController.animateToPage(idx)"
    U->>UI: "Swipe SxMapPeekCarousel to card j"
    CTRL->>UI: "Select pin j; if outside center 60% frame -> _isProgrammaticMove=true; pan camera"
```

1. **Mount & Origin Resolution:**
   - Reads cached `last_explore_viewport_{mode}.json` from `DiskJsonCache` so returning users see pins immediately within `<= 2.0s` (`01 §9.3`).
   - Resolves initial center in priority order: (a) route query `?lat=&lng=&radiusKm=`, (b) onboarding manual locality `default_explore_origin_v1`, (c) single foreground `Geolocator` `whileInUse` fix (`timeout: 8s`, zero background polling per `01 §9.4`), (d) **Technopark Phase 1 gate fallback** (`8.5581° N, 76.8816° E`, `zoom: 14`, `01 §3`).
   - Resolves dark vs light tiles via `Theme.of(ctx).brightness` and `"Dark Map at Night"` setting (`Auto 18:00–06:00 IST` per `06 §8.3`).
2. **Viewport & Carousel Data Hydration:**
   - Computes visible `bbox` (`minLng,minLat,maxLng,maxLat`), integer `zoom` (`1..20`), active `mode`, `since` timestamp (`last_explore_visit_at` for `isNewSince` pulse), and active `exploreFilterProvider` params.
   - Dispatches `GET /v1/map/listings` (budget `<= 200` items total, `<= 15%` / max `30` promoted pins) alongside `GET /v1/search` (same spatial/filter constraints, `limit=20`, optional `travelMode`) to populate `SxMapPeekCarousel` rich `ListingCardDto` items (`card720` image, 3 `cardSpecs`, ETA).
   - Emits `explore_map_loaded { mode, zoom, pin_count, cluster_count, load_ms, is_offline_cache }`.
3. **Server Cluster Tap-to-Zoom:**
   - When `zoom < 14` (or `> 120` listings in viewport), `clusters[]` render as `SxClusterMarker` bubbles (`count` + optional `"from ₹4.2L"`).
   - Tapping a cluster emits `explore_pin_selected { pin_type: 'cluster' }`, animates `MapController.fitCamera(CameraFit.bounds(bounds: cluster.bounds, padding: EdgeInsets.all(48)))` toward `cluster.expandZoom`, and refreshes `GET /v1/map/listings` for the expanded viewport.
4. **Price Pins vs. Real-Estate Plot Boundary Polygons:**
   - Standard pins (`hasBoundary == false`) render as stadium pills (`radius: 999`); Phase 2 pins include `PriceVerdict` dot + color-blind-safe glyph (`GOOD` `#15803D`, `FAIR` `#0F766E`, `HIGH` `#D97706`/`#DC2626`).
   - Listings with `hasBoundary == true` (`real_estate.*`) render as rounded-rectangle property tags (`radius: 8dp`, e.g., `🏠 10c · ₹6.5L/c`). At `zoom >= 15`, `pins[].boundary` renders via `SxRealEstateBoundaryLayer` (`#059669` `18%` fill, `2dp` stroke; lifts to `28%` / `3dp` when selected).
   - Selecting an `APPROXIMATE` listing displays a translucent dashed privacy circle (`approxRadiusMeters` 250–600 m, or default `400 m` indicator on map) confirming exact location is masked (`00 D-26`).
   - Screen-space de-confliction (`flutter_map_marker_cluster` at zoom `< 18` + `PinCollisionFilter` `76×32dp` boxes) prevents unreadable overlapping pills on dense blocks (`07 §8.2`).
5. **Bidirectional Carousel <-> Pin Sync (`07 §8.3`):**
   - **Tap unselected pin:** Sets `selectedListingId`, scales pin `1.18x` (`180ms`), scrolls `SxMapPeekCarousel` (`_isProgrammaticScroll = true`, `350ms`) so `onPageChanged` does not re-trigger pin selection.
   - **Tap already-selected pin (or tap carousel card):** Navigates to `/listing/:id`.
   - **Swipe carousel:** Updates `selectedListingId` (`!_isProgrammaticScroll`), emits `explore_carousel_swiped`, and if the target pin lies outside the center `60%` safe frame, pans camera smoothly (`_isProgrammaticMove = true`, suppressing viewport refetch).
6. **Panning & *"Search This Area"*:**
   - User pan starts -> `MapEventMoveStart` resets any pending `300ms` timer; rapid subsequent pan `> 150ms` cancels active `CancelToken`.
   - User pan settles -> reveals floating `"↻ Search this area"` `SxFloatingActionChip`. Tapping it dispatches `GET /v1/map/listings` + `GET /v1/search` with new `bbox`, resets `"Search this area"` flag, and emits `explore_area_searched`.
7. **Radius Selector (`1 km` – `50 km`) & Travel-Time ETA:**
   - Tapping `"🎯 10 km ▾"` opens `SxRadiusSelectorSheet` with presets `[1, 3, 5, 10, 25, 50]` km (`1–50 km` slider), locality quick search (`GET /v1/localities/search?q=`), and `TravelMode` (`walk` | `two_wheeler` | `car`).
   - Applying updates `exploreFilterProvider`, draws dashed radius `CircleLayer`, zooms camera to fit radius, re-fetches `GET /v1/map/listings` & `GET /v1/search?lat=&lng=&radiusKm=&travelMode=`, and emits `explore_radius_changed` / `explore_travel_mode_changed`.
8. **Draw-to-Search Freehand Lasso (Phase 2, `07 §8.4`):**
   - Tapping `"✏️ Draw Area"` sets `interactionMode = drawLasso`, freezes map drag/zoom, renders `SxDrawAreaToolbar`.
   - Finger `onPanUpdate` samples pointer offsets `>= 8 px` apart -> `camera.pointToLatLng` -> live `PolylineLayer`.
   - Finger `onPanEnd`: runs **Ramer-Douglas-Peucker** simplification (`<= 60` points, within `GeoPolygonSchema.max(64)`), closes ring (`>= 4` vertices), checks on-device **$O(N^2)$ self-intersection (`segmentsIntersect`)**. If self-crossing, prompts *"Shape cannot cross itself — draw again"* (`06 §6.2 #12`). If valid, normalizes CCW winding, encodes `polygon`, executes `GET /v1/map/listings?polygon=...` + `GET /v1/search?polygon=...`, enables draggable `12dp` vertex handles, shows `"Save Alert"` CTA (`POST /v1/saved-searches` with `polygon`), and emits `explore_lasso_drawn`.
9. **Map Layers Sheet (Phase 2–3):**
   - Tapping `"🗂️ Layers"` opens bottom sheet with toggles: **Price Heatmap** (`GET /v1/map/heatmap?bbox=&mode=&metric=price_per_cent|price_per_sqft|median_price`, P2, hides cells with `sampleCount < 3`, renders 5-stop choropleth + `SxHeatmapLegend`), **My Saved Areas** (renders saved search polygons/circles for authenticated users), and **Safe-Meet Spots** (`GET /v1/safe-meet-spots?lat=&lng=`, P3). Emits `explore_layer_toggled`.
10. **Watchlist Heart Optimistic Toggle:** Tapping heart on `SxMapPeekCard` checks `authStateProvider`: if Guest -> `/login?from=/explore`; if Authenticated -> immediately toggles filled heart (`160ms` `easeOutBack`) and calls `PUT` / `DELETE /v1/watchlist/:listingId` (rolls back with `SxToast` error on failure).
11. **Disposal / Background:** Updates `last_explore_visit_at` in `SharedPreferences` (`isNewSince` baseline for next session), cancels active timers and `CancelToken`s.

### 5.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints:**
  - `GET /v1/map/listings` (`bbox`, `zoom`, `mode`, `category`, `listingType`, `priceMin`, `priceMax`, `condition`, `polygon`, `since`, `attr.*`)
  - `GET /v1/search` (`bbox` / `lat`+`lng`+`radiusKm` / `polygon`, `travelMode`, `limit=20`) — hydrates `SxMapPeekCarousel` rich card DTOs
  - `GET /v1/map/heatmap` (P2, when heatmap layer active)
  - `GET /v1/localities/search?q=` (via `SxRadiusSelectorSheet`)
  - `GET /v1/safe-meet-spots?lat=&lng=` (P3, when Safe-Meet layer active)
  - `PUT /v1/watchlist/:listingId`, `DELETE /v1/watchlist/:listingId`
  - `POST /v1/saved-searches` (save lasso/radius alert)
- **Socket.IO (`/rt`):** `listing:status_changed` -> removes pin/card if status becomes `SOLD`/`REMOVED`/`EXPIRED`; `notification:new` -> updates top bar bell badge.
- **Local Cache Keys:** `DiskJsonCache`: `last_explore_viewport_{mode}.json` (`24h` TTL), tile cache `sellox_map_tiles` (`7 days` TTL, max `1,800` objects, `07 §8.1`). `SharedPreferences`: `last_explore_visit_at`, `explore_travel_mode_v1`, `map_night_mode_v1`.
- **Analytics Events (`01 §10.4`):** `explore_map_loaded`, `explore_area_searched`, `explore_radius_changed`, `explore_travel_mode_changed`, `explore_pin_selected`, `explore_carousel_swiped`, `explore_lasso_drawn`, `explore_layer_toggled`, `listing_watched`, `promoted_listing_impressed`.

### 5.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading (Initial)** | Map tiles render immediately with `2` `SxSkeletonCard` placeholders in `SxMapPeekCarousel` (`06 §6.3 #21`) + subtle top linear progress bar. | — |
| **Populated** | `<= 200` pins/clusters + synced horizontal `SxMapPeekCarousel` + quick chips. | `en`: *"18 listings in view"* / `ml`: *"ഈ ഭാഗത്ത് 18 പരസ്യങ്ങൾ"* |
| **Empty (0 results in area/filters)** | Map remains interactive; bottom carousel slot renders single centered action card with `[Widen to 25 km]` + `[Clear Filters]` / `[Save Search Alert]`. | `en`: *"No listings in this area right now"* / `ml`: *"ഈ പ്രദേശത്ത് ഇപ്പോൾ പരസ്യങ്ങളൊന്നുമില്ല"* |
| **Offline / Stale Cache** | Loads cached map tiles + `last_explore_viewport_{mode}.json` with non-blocking `SxOfflineBanner` at top. | `en`: *"Offline — showing cached area from 15m ago"* / `ml`: *"ഓഫ്‌ലൈൻ — നേരത്തെ കണ്ട പ്രദേശം കാണിക്കുന്നു"* |
| **Error / Rate-Limited** | On `429 RATE_LIMITED` or `503`, keeps existing pins visible and displays dismissible `SxErrorBanner` with `Retry-After` timer and `[Retry]`. Never wipes valid map pins on transient error. | `en`: *"Too many map updates — wait 12s"* / `ml`: *"ദയവായി 12 സെക്കൻഡ് കാത്തിരിക്കുക"* |
| **Permission Denied (GPS)** | Centers quietly on manual onboarding locality or Technopark Phase 1 (`8.5581° N, 76.8816° E`, zoom 14). Tapping `My Location` FAB when `deniedForever` opens snackbar with `[Open Settings]` + `[Pick Area]`. | `en`: *"Showing Technopark area. Enable location for nearby items."* / `ml`: *"ടെക്നോപാർക്ക് ഭാഗം കാണിക്കുന്നു. അടുത്തുള്ളവ കാണാൻ ലൊക്കേഷൻ നൽകുക."* |

### 5.7 Edge Cases & Guardrails
- **Rapid Mode Switch During Fetch:** Switching `all -> motors -> gadgets` aborts active `CancelToken`s immediately so stale pins from `all` never flash onto the `motors` map (`07 §3.2`).
- **Span > 5° Viewport Zoom Out:** API rejects `bbox` spans `> 5°` with `400 VALIDATION_ERROR` (`04 §2.4`); client clamps `minZoom: 7` on `MapOptions` or clamps `bbox` span before requesting.
- **Promoted Clutter Cap:** Client verifies and labels `isPromoted: true` pins with `goldAmberRim` (`#F59E0B`), never rendering more than the server-capped `<= 15%` / max `30` pins (`04 §2.4`).
- **Accessibility Map Parity (`06 §8.1`):** Screen-reader users get `"☰ List View"` (`48dp` target) opening `/browse` with identical filters, plus semantic summary announcement `"Read N listings in view"`.
- **2.0x Font Scale & Malayalam:** Carousel auto-expands height from `148dp` to `164dp+` when `locale == 'ml'` or `textScale > 1.3` (`06 §6.2 #9`); `SxPricePin` for `GIVEAWAY` expands horizontal padding dynamically around `"സൗജന്യം"`.

### 5.8 Test Acceptance Criteria
- **`US-03.01` / `J-DISC-05a`:** On fresh install with GPS denied, `/explore` centers on Technopark Phase 1 (`8.5581, 76.8816`, zoom `14`), fetches `GET /v1/map/listings`, and renders visible `MAP_TILE_ATTRIBUTION`.
- **`US-03.01` / `J-DISC-05b`:** Tapping a `SxClusterMarker` fits `cluster.bounds`, zooms in, and replaces the cluster with individual `SxPricePin` items (`<= 200` total); `APPROXIMATE` pins never expose exact private coordinates.
- **`US-03.02` / `J-DISC-05c`:** Tapping pin #4 scrolls `SxMapPeekCarousel` to card #4 without re-fetching viewport; swiping carousel to card #7 selects pin #7 and pans map only if off-center (no infinite event loop).
- **`US-03.04` / `J-DISC-05d`:** In `real_estate` mode at `zoom >= 15`, listings with `hasBoundary: true` render green plot polygons + rounded `8dp` property tags, whereas `APPROXIMATE` listings hide boundaries and show privacy circle on select.
- **`US-03.06` / `J-DISC-05e`:** Drawing a freehand lasso polygon on `/explore` simplifies vertices to `<= 64`, blocks self-intersecting loops locally, queries `GET /v1/map/listings?polygon=...`, and persists polygon via `"Save Alert"`.

---

## 6. Page 6: Browse Catalog & Schema Facet Filters (`/browse`)

### 6.1 Route, Access & Phase
- **Canonical `GoRouter` Path:** `/browse` (`00 §12`, `StatefulShellRoute` Branch `1`, `RoutePaths.browse`).
- **Auth Requirement:** Public (`AuthGuest` allowed; Watchlist/Save Search prompt `/login`).
- **Deep Link:** `sellox://browse?mode=&category=&sort=&q=&listingType=` · `https://sellox.app/browse?...`.
- **Target Phase:** Phase `1` (mode sub-categories, horizontal chip bar, dynamic `SxFacetFilterSheet`, grid/list toggle, sorts `newest`/`nearest`/`price_asc`/`price_desc`/`relevance`/`most_saved`, cursor pagination, promoted limit `<= 2/page`, Save Search, Compare tray) · Phase `2` (`best_value` sort, personalized `GET /v1/feed` rails `"New near you"` / `"Recent price drops"` / `"Recently viewed"`, adaptive facet ordering).
- **PRD Linkage:** `01 US-04.01`..`US-04.04`, `US-10.02`, `US-17.04`, `US-20.01`.

### 6.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Provide a structured, high-density catalog feed synchronized 1:1 with `/explore` location/filters, driven by runtime `CategorySchemaDto` facets (`07 §7.1`), allowing rapid sorting, filtering, saving searches, and selecting up to 4 listings for side-by-side comparison.
- **Entry Paths:** Bottom-nav *Browse* tab; `"☰ List View"` toggle from `/explore`; *"Browse results"* from `/search`; deep link `sellox://browse?...`.
- **Exit Paths:**
  - Tap listing card -> pushes `/listing/:id`.
  - Tap `Compare (N)` floating pill -> pushes `/compare?ids=...`.
  - Tap `Map` icon / *Explore* bottom tab -> switches to `/explore` preserving active filters/area.
  - Tap Search bar -> pushes `/search?mode=<key>&q=<q>`.
  - Tap `"Save Search"` CTA -> if Guest -> `/login?from=...`; if Authenticated -> Save Search modal (`POST /v1/saved-searches`).

### 6.3 Visual Component Tree
```text
BrowseFeedScreen (ConsumerStatefulWidget) [app/lib/features/browse/presentation/screens/browse_feed_screen.dart]
├── Scaffold (backgroundColor: modeTheme.canvas)
│   ├── TopChrome
│   │   ├── SxOfflineBanner (conditional)
│   │   ├── SxModeSwitcherBar (variant: pinnedAppBar, integrates inline SxTopSearchBar)
│   │   ├── SubCategoryRail (horizontal Chips from modeConfigProvider.categoriesForMode(activeMode))
│   │   ├── FilterControlRow ("⚙️ Filters (N)" button | "Sort: <label> ▾" | "📍 Map" | Grid/List toggle)
│   │   └── ActiveFilterChipBar (scrollable removable chips + "Reset all" + "totalApprox results" + "🔔 Save Search")
│   └── Stack
│       ├── RefreshIndicator -> CustomScrollView (controller: infinite scroll listener at 80% extent)
│       │   ├── Optional PersonalizedFeedRails (Phase 2, when q is empty & no filters active: GET /v1/feed)
│       │   │   └── Horizontal SxListingListTile/Card rails ("New near you", "Recent price drops", "Recently viewed")
│       │   ├── SliverMasonryGrid (2-col, 12dp gutter, IntrinsicHeight) OR SliverList
│       │   │   ├── SxListingGridCard (or SxListingListTile in list mode)
│       │   │   └── SxSkeletonCard (while loading initial or appending next cursor page)
│       │   └── SliverToBoxAdapter (End-of-feed footer or Retry page footer on pagination error)
│       └── Positioned(bottom: 16dp) -> SxCompareFloatingBar ("⚖️ Compare (2/4)" pill, when tray non-empty)
├── Overlay Bottom Sheets:
│   ├── SxFacetFilterSheet [core/widgets/sx_facet_filter_sheet.dart]
│   ├── SortSelectorSheet (newest, nearest, price_asc, price_desc, best_value [P2], relevance, most_saved)
│   └── SaveSearchSheet (name input, AlertFrequency: INSTANT|DAILY|WEEKLY|OFF, center+radius or polygon preview)
└── Providers Watched:
    ├── browseFeedControllerProvider [features/browse/application/browse_feed_controller.dart]
    ├── browseFilterProvider         [features/browse/application/browse_filter_notifier.dart] (synced w/ exploreFilterProvider)
    ├── categorySchemaProvider(key)  [core/mode/category_schema_provider.dart]
    ├── activeModeProvider           [core/mode/active_mode_provider.dart]
    ├── modeConfigProvider           [core/mode/mode_config_provider.dart]
    ├── compareTrayProvider          [features/compare/application/compare_tray_provider.dart]
    └── feedRailsProvider            [features/browse/application/feed_rails_provider.dart]
```

### 6.4 Complete Functionality Lifecycle
1. **Mount & Filter Synchronization:**
   - On mount (or tab switch from `/explore`), `browseFilterProvider` reads the shared spatial & facet state (`mode`, `categoryKey`, `listingType`, `priceMin`, `priceMax`, `condition[]`, `lat/lng/radiusKm` or `bbox` or `polygon`, `attr.*`, `q`).
   - Loads `modeConfigProvider` sub-categories for `activeMode` (`real_estate.*`, `motors.*`, etc.) into the top sub-category rail (`all` mode shows mode filter pills instead).
   - Reads persisted layout preference (`grid` vs `list` from `SharedPreferences`, default `grid`).
2. **Initial Feed & Personalized Rails Fetch:**
   - Executes `GET /v1/search` with `limit=20` and `cursor=null`.
   - If `q` is empty and no custom filters are set in Phase 2, concurrently fetches `GET /v1/feed?lat=&lng=&mode=&limit=10` for horizontal discovery rails (*New near you*, *Recent price drops*, *Recently viewed*).
   - Server enforces promoted cap `<= 2` items with `isPromoted: true` on page 1 (`04 §2.4`), labeled clearly with `goldAmber` `Promoted` micro-pill.
3. **Sub-Category & Quick Chip Selection:**
   - Tapping a sub-category (e.g. `motors.bike`) updates `categoryKey`, triggers `categorySchemaProvider('motors.bike')` (checking `schemaVersion` against `DiskJsonCache`, fetching `GET /v1/categories/motors.bike/schema` if stale), surfaces `schema.facets.where((f) => f.quickChip)` sorted by `priority` (e.g., `2020+`, `Petrol`), and re-queries `GET /v1/search` from cursor `null`.
4. **Dynamic `SxFacetFilterSheet` Lifecycle (`07 §7.1`):**
   - Opening Filters renders top-level controls (`ListingType`, `Price Range` with `SxPriceInputInr` bounds, `Condition` chips — hidden automatically when `schema.requiresCondition == false` in `real_estate`!) plus every `CategoryFacetConfig` joined with `CategoryFieldDef`:
     - `range` -> dual inputs + slider + schema `presets` (`"Under ₹50L"`, `"2020+"`) -> `attr.<key>.min` / `attr.<key>.max`.
     - `multi_enum` / `exact` -> `Wrap` of localized `FilterChip`s (`options[].label[lang]`) -> `attr.<key>=val1,val2`.
     - `boolean` -> segmented `Any | Yes` -> `attr.<key>=true`.
   - Changing any draft filter inside the sheet debounces `250ms` and pings `GET /v1/search?...&limit=1` (or lightweight count lookup) to update the sticky CTA button (`"Show 84 Matching Listings"`).
   - Tapping *Apply* commits draft filters into `browseFilterProvider` (syncing back to `exploreFilterProvider`), closes sheet, updates removable active filter chips, emits `browse_facets_applied`, and refreshes `GET /v1/search`.
5. **Sort Selector:**
   - Options: `Nearest` (`nearest` — default if lat/lng present & no `q`), `Newest` (`newest`), `Price: Low to High` (`price_asc`), `Price: High to Low` (`price_desc`), `Best Value` (`best_value` — Phase 2 badge, disabled/hidden in P1), `Most Saved` (`most_saved`), `Relevance` (`relevance` — auto-selected when `q` non-empty).
   - Changing sort resets `cursor` to `null` and executes fresh `GET /v1/search`.
6. **Infinite Scroll Cursor Pagination:**
   - When scroll offset reaches `80%` of `maxScrollExtent` and `meta.hasMore == true` and `!isLoadingMore`, dispatches `GET /v1/search?...&cursor=${meta.nextCursor}` with `CancelToken`. Appends deduplicated items by `listing.id` (preserving deterministic keyset ordering).
7. **Save This Search CTA:**
   - Tapping `"🔔 Save Search"` (or `"Save this search for alerts"` in empty/footer states): checks `authStateProvider`; Guests go to `/login?from=/browse?...`. Authenticated users enter a short name (defaulted e.g. `"Motors · Bikes under ₹1L near Kazhakkoottam"`), choose `AlertFrequency` (`INSTANT` | `DAILY` | `WEEKLY` [P2] | `OFF`), and submit `POST /v1/saved-searches` carrying active `filtersJson`, `center+radiusKm` or `polygon` (`P2`). Emits `saved_search_created` and displays `SxToast` confirmation.
8. **Compare Tray & Grid/List Toggle:**
   - Tapping `+ Compare` on card toggles `compareTrayProvider` (max `4` items; `5th` shows `SxToast` `"Maximum 4 items can be compared at once"`, `01 US-04.04`). Cross-mode addition shows non-blocking toast warning (`"Cross-mode compare aligns common fields only"`).
   - Tapping Grid/List toggle flips `browseLayoutProvider` (`grid` <-> `list`), persists to `SharedPreferences`, and emits `browse_layout_toggled`.
9. **Disposal:** Cancels active search `CancelToken`s and filter count debounce timers.

### 6.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints (`04 §2.3–§2.4`, `§2.8`):**
  - `GET /v1/categories?mode=<modeKey>` & `GET /v1/categories/:key/schema`
  - `GET /v1/search` (all canonical filters `00 §8`, `limit=20`, `cursor`)
  - `GET /v1/feed?lat=&lng=&mode=&limit=10` (P2 personalized rails)
  - `PUT /v1/watchlist/:listingId`, `DELETE /v1/watchlist/:listingId`
  - `POST /v1/saved-searches`
- **Socket.IO (`/rt`):** `listing:status_changed` -> marks item badge `SOLD` / `EXPIRED` or dims card in-place without jumping scroll position.
- **Local Cache Keys:** `SharedPreferences`: `browse_layout_v1` (`grid`|`list`), `browse_sort_v1`; `DiskJsonCache`: `cat_schema_{key}_v{ver}.json`, `last_browse_feed_{mode}.json`.
- **Analytics Events (`01 §10.5`, `§10.9`):** `browse_facets_applied`, `browse_layout_toggled`, `compare_item_added`, `listing_watched`, `saved_search_created`, `search_zero_results`, `promoted_listing_impressed`.

### 6.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading (Initial)** | `4` `SxSkeletonCard` placeholders (`2×2` grid or `4` list tiles, `06 §6.3 #21`); pagination tail shows `2` skeletons. | — |
| **Populated** | 2-col `MasonryGridView` (or `SxListingListTile` list) + active chip bar + `totalApprox` count + `<= 2` `Promoted` cards on page 1. | `en`: *"84 results · Save Search"* / `ml`: *"84 ഫലങ്ങൾ · തിരയൽ സേവ് ചെയ്യുക"* |
| **Empty (0 Matches)** | `SxEmptyState` with mode icon, clear explanation, `[Widen to 25 km]`, `[Clear All Filters]`, and `[Alert Me When Listed]` (`POST /v1/saved-searches`). | `en`: *"No matches for these filters within 5 km"* / `ml`: *"5 കി.മീ ചുറ്റളവിൽ യോജിക്കുന്ന പരസ്യങ്ങളൊന്നുമില്ല"* |
| **Offline / Stale Cache** | Shows cached `last_browse_feed_{mode}.json` + `SxOfflineBanner`; disables filter mutations with retry notice. | `en`: *"Offline — showing cached listings"* / `ml`: *"ഓഫ്‌ലൈൻ — നേരത്തെ ലോഡ് ചെയ്ത പരസ്യങ്ങൾ"* |
| **Error / Rate-Limited** | Initial load failure -> `SxErrorBanner` + `[Retry]`. Pagination append failure -> inline bottom `[Retry loading more]` button (keeps already loaded items!). `429` shows `Retry-After` timer. | `en`: *"Could not load listings right now"* / `ml`: *"പരസ്യങ്ങൾ ലോഡ് ചെയ്യാനായില്ല"* |
| **Permission Denied (GPS)** | If `sort=nearest` selected without GPS permission, uses manual locality or Technopark center with `"Near Technopark (pick area)"` chip. | `en`: *"Using Technopark center · Change area"* / `ml`: *"ടെക്നോപാർക്ക് കേന്ദ്രമാക്കി കാണിക്കുന്നു"* |

### 6.7 Edge Cases & Guardrails
- **Promoted Listing Integrity:** Client asserts `isPromoted` cards show explicit `Promoted` / `പ്രൊമോട്ട് ചെയ്തത്` tag; server enforces `<= 2` per 20-item page on page 1 (`04 §2.4`).
- **Category Switch Clears Incompatible Facets:** Changing sub-category from `motors.car` (`attr.body_type=suv`) to `motors.bike` immediately strips `body_type` and keeps shared `motors` facets (`brand`, `year`, `priceMin`/`Max`) before calling `GET /v1/search`.
- **Stale Pagination Cursor Race:** Changing sort, mode, or any facet bumps an integer `queryGeneration` counter and cancels active pagination `CancelToken` so slow page-2 responses never append into a newly sorted list.
- **`2.0x` Font Scale & Malayalam:** Grid uses `MasonryGridView` / intrinsic-height rows (never fixed `260dp` height per `06 §6.3 #15`); filter chips use `Wrap`; active filter chip `×` buttons keep `48dp` vertical tap targets.

### 6.8 Test Acceptance Criteria
- **`US-04.01` / `J-DISC-06a`:** Applying `radiusKm=10` and `attr.fuel=petrol` on `/explore` then switching to `/browse` carries identical filters and renders matching `GET /v1/search` cards without re-entering filters.
- **`US-04.02` / `J-DISC-06b`:** Opening `SxFacetFilterSheet` for `real_estate.land` renders `area_value`, `facing`, `road_access`, `water_source` from `CategorySchemaDto` and omits `ItemCondition`; tapping `×` on an active chip immediately re-queries.
- **`US-04.03` / `J-DISC-06c`:** Switching sort across `newest`, `nearest`, `price_asc`, `price_desc`, and (P2) `best_value` resets `cursor=null` and orders results consistently; page 1 contains `<= 2` `isPromoted` items.
- **`US-10.02` / `J-DISC-06d`:** Tapping *Save Search* submits `POST /v1/saved-searches` with active filters and coordinates, returning `201` and surfacing the saved search in `/me/saved`.

---

## 7. Page 7: Unified Search & Visual Search (`/search`, `/search/image`)

### 7.1 Route, Access & Phase
- **Canonical `GoRouter` Paths (`00 §12`, `07 §4.2`):**
  - `/search` (`RoutePaths.search`, Root Navigator)
  - `/search/image` (`RoutePaths.searchImage`, Root Navigator; proposed extension to `00 §12` per `07 §11`)
- **Auth Requirement:** Public (`AuthGuest` allowed; `RATE_SEARCH` / `RATE_AI` apply cleanly).
- **Deep Link:** `sellox://search?q=&mode=` · `sellox://search/image?mode=` · `https://sellox.app/search?q=...`.
- **Target Phase:** Phase `1` (`/search` keyword, typo/Manglish/synonym matching via `pg_trgm`/`unaccent`, `GET /v1/localities/search`, recent & saved searches, rule-based `POST /v1/search/parse`) · Phase `2` (LLM NL parse chips, hybrid pgvector `text_vec` search, Voice Search `SxVoiceSearchButton`, Visual Image Search `/search/image` via `POST /v1/search/image`).
- **PRD Linkage:** `01 US-05.01`..`US-05.05`, `US-04.01`.

### 7.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Turn messy natural-language queries across English, Malayalam, and Manglish (*"2019+ Activa under 55k near Technopark"*, *"Kazhakkoottam 5 cent plot 40L thazhe"*), spoken voice queries, or real-world product photos into editable structured filter chips and ranked hyperlocal results — then hand off smoothly to `/explore` (Map) or `/browse` (Catalog).
- **Entry Paths:** Tap Search icon in `SxModeSwitcherBar` or `SxTopSearchBar`; tap camera icon (`📷`) directly into `/search/image`; tap mic icon (`🎙️`) for voice input; tap `"See all"` from saved searches.
- **Exit Paths:**
  - Tap result card -> pushes `/listing/:id`.
  - Tap *"View on Map"* chip -> sets parsed filters into `exploreFilterProvider` and routes to `/explore`.
  - Tap *"Open in Browse"* chip -> sets parsed filters into `browseFilterProvider` and routes to `/browse`.
  - Tap camera button inside `/search` -> pushes `/search/image`.

### 7.3 Visual Component Tree
```text
SearchScreen (ConsumerStatefulWidget) [app/lib/features/search/presentation/screens/search_screen.dart]
├── Scaffold (backgroundColor: modeTheme.canvas)
│   ├── SafeArea(bottom: false) -> SearchHeaderBar
│   │   ├── BackButton (48x48dp)
│   │   ├── Expanded -> Autofocus SearchTextField (en/ml/Manglish hint, Clear '×' 48x48dp, Submit)
│   │   ├── SxVoiceSearchButton (48x48dp, opens VoiceListeningSheet [P2])
│   │   └── CameraSearchButton (48x48dp -> /search/image [P2])
│   ├── ParsedIntentChipStrip (visible once NL parse returns: mode chip, priceMax chip, attr chips, locality chip, each with '×' & tap-to-edit)
│   ├── ParseExplanationBanner (optional subtle caption: "Matched '5L' -> max ₹5,00,000" + parserSource badge)
│   └── Expanded -> Body Switcher:
│       ├── State A (Pre-submit / Typing):
│       │   ├── LocalityTypeaheadSection (live GET /v1/localities/search?q= with en/ml names & activeListingsCount)
│       │   ├── SpellingTransliterationHintRow (e.g. "Showing results for കഴക്കൂട്ടം / Kazhakkoottam")
│       │   ├── RecentSearchesSection (SharedPreferences recent_searches_v1, Clear All + per-item '×')
│       │   ├── PopularModeSuggestions (mode-aware chips from modeConfigProvider + localized Manglish examples)
│       │   └── SavedSearchesQuickLinks (authenticated: savedSearchesProvider)
│       └── State B (Results Active):
│           ├── ResultToolbar ("View on Map" | "Open in Browse" | "Sort: Relevance ▾" | "totalApprox results")
│           └── ListView.builder (infinite scroll cursor pagination)
│               └── SxListingListTile (or SxSkeletonCard while loading)

ImageSearchScreen (ConsumerStatefulWidget) [app/lib/features/search/presentation/screens/image_search_screen.dart]
├── Scaffold
│   ├── AppBar ("Visual Search" / "ചിത്രം വഴി തിരയുക")
│   ├── SourcePickerPanel (Camera capture | Pick from Gallery | Crop/Preview box)
│   ├── DetectedCategoryStrip ("Detected: Furniture · Sofa" + mode selector override)
│   ├── RadiusSelectorRow ("Within 25 km around Kazhakkoottam")
│   └── ResultsList (SxListingListTile[] ordered by pgvector image_vec cosine + proximity)
└── Providers Watched:
    ├── searchControllerProvider       [features/search/application/search_controller.dart]
    ├── imageSearchControllerProvider  [features/search/application/image_search_controller.dart]
    ├── recentSearchesProvider         [features/search/application/recent_searches_provider.dart]
    ├── activeModeProvider             [core/mode/active_mode_provider.dart]
    ├── exploreFilterProvider          [features/explore/application/...]
    └── browseFilterProvider           [features/browse/application/...]
```

### 7.4 Complete Functionality Lifecycle

```mermaid
sequenceDiagram
    actor U as "User"
    participant UI as "SearchScreen"
    participant CTRL as "SearchController"
    participant API as "Fastify /v1/search/* & /localities"

    U->>UI: "Type 'kazhak' (250ms debounce)"
    UI->>API: "GET /v1/localities/search?q=kazhak"
    API-->>UI: "200 [{ name: 'Kazhakkoottam', ml: 'കഴക്കൂട്ടം', center, activeListingsCount: 248 }]"

    U->>UI: "Submit NL query '2019+ Activa under 55k near Technopark'"
    UI->>CTRL: "submitQuery(query, modeHint)"
    CTRL->>CTRL: "Save to recent_searches_v1; cancel prior CancelToken"
    CTRL->>API: "POST /v1/search/parse { query, modeHint, lat, lng }"
    alt "NL parse 200 OK"
        API-->>CTRL: "200 { parsed: { mode: motors, category: motors.scooter, priceMax: 55000, attributes: { brand: Honda, model: Activa, year: { min: 2019 } }, location: Technopark }, explanations[] }"
        CTRL-->>UI: "Render editable ParsedIntentChipStrip"
        CTRL->>API: "GET /v1/search?mode=motors&category=motors.scooter&priceMax=55000&attr.year.min=2019&lat=8.5581&lng=76.8816&radiusKm=10&q=Activa"
    else "503 / 429 on /search/parse"
        CTRL-->>UI: "Graceful fallback banner -> raw keyword search"
        CTRL->>API: "GET /v1/search?q=2019+Activa+under+55k+near+Technopark&mode=..."
    end
    API-->>CTRL: "200 { data: ListingCardDto[], meta: { nextCursor, hasMore, totalApprox } }"
    CTRL-->>UI: "Render ranked results + 'View on Map' / 'Open in Browse' CTAs"
```

1. **Mount (`/search`):** Focuses search input automatically (unless navigated with prefilled `?q=...`, which triggers immediate submission). Loads up to 10 `recent_searches_v1` entries from `SharedPreferences`, popular localized prompts (`"Activa 6G"`, `"2BHK Kazhakkoottam"`, `"iPhone 13"`, `"വാഷിംഗ് മെഷീൻ"`), and `savedSearchesProvider` (if authenticated).
2. **Live Typeahead (`250ms` debounce):**
   - When `query.length >= 2`, calls `GET /v1/localities/search?q=<query>&limit=5` (matching `pg_trgm`, `unaccent`, Manglish aliases, and Malayalam script).
   - Tapping a locality row sets location context directly into `searchFilterState` and shows `"Searching in Kazhakkoottam"` chip.
3. **Natural-Language Query Submission (`POST /v1/search/parse` -> `GET /v1/search`):**
   - Pressing keyboard search or tapping a suggestion creates a fresh `CancelToken` (cancelling any stale in-flight parse or search request), saves query to `recent_searches_v1`, and calls `POST /v1/search/parse { query, modeHint: activeMode.key, lat, lng }`.
   - **Parsed Chips Rendering:** Displays each extracted key (`mode`, `category`, `listingType`, `priceMin`/`priceMax`, `attributes.*`, `location.name`) as a removable/tappable chip (`"Under ₹55,000 ×"`, `"2019+ ×"`, `"Near Technopark ×"`).
   - **Editing / Removing a Parsed Chip:** Tapping `×` on any chip removes that constraint and immediately re-runs `GET /v1/search` with remaining filters (`US-05.02 AC-2`) without re-calling `POST /v1/search/parse`. Tapping a price/radius chip opens quick adjustment sheet.
   - **Fallback Resilience (`04 §2.4`):** If `POST /v1/search/parse` fails (`503`/`429`/timeout), falls back immediately to keyword `GET /v1/search?q=<rawQuery>` so user never hits an error wall.
   - Emits `search_submitted { mode, search_type: 'nl'|'keyword', query_length, parsed_chip_count, result_count, latency_ms }`.
4. **Voice Search Lifecycle (Phase 2, `SxVoiceSearchButton`):**
   - Tapping mic requests OS microphone / speech permission; on grant opens `VoiceListeningSheet` (`en-IN` / `ml-IN` / `Auto` toggle), renders animated soundwave bars (static ring if `disableAnimations`), streams interim transcript, and on stop/confirm populates search box and triggers `submitQuery(..., searchType: 'voice')`.
5. **Visual / Image Search Lifecycle (`/search/image`, Phase 2):**
   - User captures photo via camera or selects from gallery (`image_picker`).
   - Client compresses image via `flutter_image_compress` (`<= 2048 px`, JPEG/WebP, `<= 2 MB` for fast base64 `imageBase64` path — or presigned `POST /v1/media/upload-url { purpose: 'SEARCH' }` -> R2 `PUT` -> `complete` -> `mediaId` path if `> 2 MB` up to `15 MB` per `04 §2.4`).
   - Calls `POST /v1/search/image { imageBase64 | mediaId, mode, lat, lng, radiusKm: 25, limit: 15 }`.
   - Displays `detectedCategory` pill (e.g., `"Furniture · Sofa"`, editable to broaden) + visually similar `ListingCardDto[]` ordered by `pgvector` cosine similarity + proximity. Emits `search_submitted { search_type: 'image', ... }`.
6. **Switching Search -> Explore Map vs. Browse:**
   - Tapping *"View on Map"* writes the current parsed filters (`mode`, `categoryKey`, `priceMin/Max`, `attr.*`, `lat/lng/radiusKm`, `q`) into `exploreFilterProvider` + updates `activeModeProvider` if parser switched mode, and calls `context.go('/explore?...')`.
   - Tapping *"Open in Browse"* writes filters into `browseFilterProvider` and calls `context.go('/browse?...')`.
7. **Disposal:** Cancels debounce timers and active Dio `CancelToken`s.

### 7.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints (`04 §2.3–§2.4`, `§2.6`):**
  - `GET /v1/localities/search?q=&limit=10`
  - `POST /v1/search/parse` (`RATE_AI`: 10/min, 30/day free)
  - `GET /v1/search` (`RATE_SEARCH`)
  - `POST /v1/search/image` (`RATE_AI`, P2)
  - `POST /v1/media/upload-url` (`purpose: 'SEARCH'`) + `POST /v1/media/:id/complete` (optional large-photo visual search path)
- **Socket.IO:** None required on transient search screen.
- **Local Cache Keys:** `SharedPreferences`: `recent_searches_v1` (JSON array, max `10` entries, FIFO deduped).
- **Analytics Events (`01 §10.5`):** `search_submitted`, `search_zero_results`.

### 7.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading (Parsing / Searching)** | Thin linear progress indicator below search bar (`06 §6.1 #4`) + `4` `SxSkeletonCard` list rows. Visual search shows pulsing scan frame over selected photo. | `en`: *"Understanding your search..."* / `ml`: *"നിങ്ങളുടെ തിരയൽ മനസ്സിലാക്കുന്നു..."* |
| **Populated** | Parsed filter chips row + explanation micro-line + `SxListingListTile` list with `"View on Map"` / `"Open in Browse"` handoff buttons. | `en`: *"14 matches · View on Map"* / `ml`: *"14 ഫലങ്ങൾ · മാപ്പിൽ കാണുക"* |
| **Empty (Zero Results)** | `SxEmptyState` showing which strict chip caused 0 results, `[Remove Filter]` shortcuts, `[Widen to 25 km]`, and `[Save Search Alert]`. | `en`: *"No listings matched all filters. Try removing '2022+' or widening radius."* / `ml`: *"എല്ലാ നിബന്ധനകൾക്കും അനുയോജ്യമായവ ഇല്ല. ചില ഫിൽട്ടറുകൾ നീക്കി നോക്കൂ."* |
| **Offline / Stale Cache** | Pre-submit recent searches still browseable offline; submit shows `SxErrorBanner` with `[Retry]`. | `en`: *"You're offline. Search requires an internet connection."* / `ml`: *"ഇന്റർനെറ്റ് ഇല്ല. തിരയാൻ കണക്റ്റ് ചെയ്യുക."* |
| **Error / Rate-Limited** | `POST /v1/search/parse` `429`/`503` auto-degrades to `GET /v1/search?q=...`. Visual search `415 UNSUPPORTED_MEDIA_TYPE` / `413 PAYLOAD_TOO_LARGE` shows clear toast. | `en`: *"Smart filter limit reached — showing keyword matches"* / `ml`: *"സാധാരണ തിരയൽ ഫലങ്ങൾ കാണിക്കുന്നു"* |
| **Permission Denied (Mic / Camera)** | Tapping mic/camera when denied shows inline modal sheet explaining why Mic/Camera is needed + `[Open Settings]` while leaving text search completely unblocked (`01 US-05.05 AC-2`). | `en`: *"Microphone access is needed for Malayalam/English voice search."* / `ml`: *"വോയ്സ് തിരയലിന് മൈക്രോഫോൺ അനുമതി ആവശ്യമാണ്."* |

### 7.7 Edge Cases & Guardrails
- **Stale Search Race Condition (`CancelToken`):** Fast typing or tapping multiple suggestions in `< 300ms` cancels prior `CancelToken`s so an earlier slow response never overwrites newer search results.
- **Manglish & Transliteration Disambiguation:** Queries like `"veedu kazhakootam"` or `"vandi 50k"` pass verbatim to `POST /v1/search/parse` and `GET /v1/search` (`pg_trgm` + `unaccent` + bilingual synonym dictionary); parsed locality/category chips render in the user's active UI `Accept-Language`.
- **Mode Auto-Switch Guard:** If user starts in `gadgets` and searches `"2BHK flat near Technopark"`, `POST /v1/search/parse` returns `parsed.mode = 'real_estate'`; UI applies `real_estate` scope inside `/search` (and shows chip `"Mode: Real Estate ×"` so user can reset back to `all` if unintended) without corrupting background tab state until user taps *View on Map* / *Open in Browse*.
- **2.0x Font Scale & Malayalam:** Parsed filter chips wrap across multiple lines via `Wrap(spacing: 8, runSpacing: 8)` rather than a clipped single-line strip.

### 7.8 Test Acceptance Criteria
- **`US-05.01` / `J-DISC-07a`:** Searching `"washng mashine"` or `"veedu kazhakootam"` matches relevant appliances / houses via trigram + synonym + locality gazetteer lookup.
- **`US-05.02` / `J-DISC-07b`:** Submitting `"2019+ Activa under 55k near Technopark"` renders editable chips (`Motors`, `Under ₹55,000`, `Year 2019+`, `Technopark`); tapping `×` on `Under ₹55,000` re-fetches `GET /v1/search` without that ceiling.
- **`US-05.02` / `J-DISC-07c`:** Mocking `503 UPSTREAM_UNAVAILABLE` on `POST /v1/search/parse` transparently falls back to keyword `GET /v1/search` with zero crash or blocking error dialog.
- **`US-05.04` / `J-DISC-07d`:** Selecting a JPEG photo on `/search/image` sends `POST /v1/search/image` and renders `detectedCategory` + visually similar listings; selecting a `.txt`/unsupported file shows `415 UNSUPPORTED_MEDIA_TYPE` guidance.
- **`US-05.05` / `J-DISC-07e`:** Denying microphone permission on voice tap explains OS settings access politely while keeping keyboard search functional.

---

## 8. Page 8: Listing Detail & Fullscreen Media Gallery (`/listing/:id`, `/listing/:id/gallery`)

### 8.1 Route, Access & Phase
- **Canonical `GoRouter` Paths (`00 §12`):**
  - `/listing/:id` (`RoutePaths.listingDetail`, Root Navigator; `:id` accepts UUID v4 OR `publicCode` e.g. `SX-7K3P9Q`)
  - `/listing/:id/gallery` (`RoutePaths.listingGallery`, Root Navigator; query `?index=0`)
- **Auth Requirement:** Public (`AuthGuest` allowed for `ACTIVE`/`RESERVED` listings; `DRAFT`/`PENDING_REVIEW`/`REJECTED` visible only to owner/moderator; *Watch*, *Chat*, *Make Offer*, *Ask Question*, *Report*, *Block* trigger `/login?from=/listing/:id` for Guests).
- **Deep Link:** `sellox://listing/:id` · `https://sellox.app/listing/:id` (shareable URL uses `publicCode` e.g. `https://sellox.app/listing/SX-7K3P9Q`, `00 D-25`).
- **Target Phase:** Phase `1` (core detail, gallery, view tracking, schema spec grid, mode-specific conversions/EMI, approximate radius vs plot polygon mini-map, seller trust card, similar rail, Watch/Share/Compare/Report/Block, Chat & seller lifecycle actions) · Phase `2` (`SxFairPriceGauge` + `"Why?"` drawer, expandable Price History chart, Risk Notice banner, Public Q&A, Video playback, `"Ask AI about this listing"`, Boost CTA, `Make Offer` modal) · Phase `3` (auto-answer AI Q&A badge, partner inspection report).
- **PRD Linkage:** `01 US-06.01`..`US-06.05`, `US-10.01`, `US-15.02`, `US-17.02`, `US-18.01`, `10 §3`, `§5`, `§19`.

### 8.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Give buyers full confidence to evaluate price fairness, inspect schema-structured specs, verify seller trustworthiness and location privacy/boundary, ask questions or analyze with AI, and transition immediately into a safe chat, structured offer, or owner management action.
- **Entry Paths:** Tap pin/carousel card on `/explore`; tap card on `/browse`, `/search`, `/me/saved`, `/seller/:id`, `/assistant`; tap notification (`NEW_MATCH`, `PRICE_DROP`, `LISTING_APPROVED`, `LISTING_SOLD_WATCHED`); external share link (`sellox://listing/SX-7K3P9Q`).
- **Exit Paths:**
  - Tap photo/video -> pushes `/listing/:id/gallery?index=<i>` with Flutter `Hero` transition (`sx_listing_media_{id}_{index}`, `06 §4.5`).
  - Tap Seller Trust Card -> pushes `/seller/:sellerId`.
  - Tap *Chat with Seller* -> `POST /v1/conversations` (or opens `viewerContext.conversationId`) -> pushes `/deals/:conversationId`.
  - Tap *Make Offer* (P2) -> opens Offer Sheet -> creates/reuses conversation -> `POST /v1/conversations/:id/offers` -> pushes `/deals/:conversationId`.
  - Tap *Ask AI about this listing* (P2) -> pushes `/assistant?listingId=:id&mode=<modeKey>`.
  - Tap *Compare* icon -> adds to `compareTrayProvider` (and offers snackbar link to `/compare?ids=...`).
  - Tap Similar Listing card -> pushes `/listing/:similarId`.
  - Seller Owner Actions -> pushes `/sell/draft/:id` (Edit), or invokes Mark Sold / Reserve / Pause / Renew / Boost / Delete confirmation sheets.

### 8.3 Visual Component Tree
```text
ListingDetailScreen (ConsumerStatefulWidget) [app/lib/features/listing/presentation/screens/listing_detail_screen.dart]
├── Scaffold (backgroundColor: modeTheme.canvas; >=840dp tablet uses 2-col [Media+Map 55%, Info+Actions 45%])
│   ├── CustomScrollView
│   │   ├── SliverAppBar (pinned, transparent -> surface on scroll; Back 48dp | publicCode mono pill | [⚖️ Compare] [🔗 Share] [♡ Watch] [⋮ Report/Block])
│   │   ├── SliverToBoxAdapter -> MediaHeroCarousel (16:10, PageView + Hero tag + Video play overlay [P2] + "📷 Taken in Sell-Ox" badge + "1 / 6" counter)
│   │   └── SliverPadding(SxSpacing.lg) -> SliverList
│   │       ├── StatusBanner (if RESERVED, SOLD, EXPIRED, PENDING_REVIEW, REJECTED)
│   │       ├── RiskNoticeBanner (SxSafetyNudgeBanner if listing.riskNotice != null, non-dismissible [P2])
│   │       ├── PriceAndTitleBlock
│   │       │   ├── PriceRow (SxTypography.priceHero exact INR + compact sub-label + Negotiable / Open to Exchange pills)
│   │       │   ├── TitleText (SxTypography.h1, maxLines: 3)
│   │       │   └── MetaRow (localityName · distance/ETA · publishedAt IST relative · views/saves)
│   │       ├── SxFairPriceGauge (Phase 2: GET /v1/listings/:id/price-insight -> verdict, P25-P75 bar, "Why?" bottom sheet)
│   │       ├── PriceHistoryExpandableCard (Phase 2: GET /v1/listings/:id/price-history -> relistNotice + price change timeline/chart)
│   │       ├── ModeSpecificExtrasBlock (conditional per mode):
│   │       │   ├── RealEstateExtras (cents/sqft/acres conversion, ₹/cent & ₹/sqft, road/water/electricity/ownership, RENT deposit/available)
│   │       │   ├── MotorsExtras (interactive local EMI estimator card + RC/challan inspection reminder)
│   │       │   └── Gadgets/Appliances/FurnitureExtras (battery_health_pct bar, bill/box/warranty seals, pickup_size badge)
│   │       ├── SxAttributeSpecGrid (driven strictly by categorySchemaProvider(listing.categoryKey).detailSections[])
│   │       ├── DescriptionCard (expandable bodyLg text, max 4000 chars)
│   │       ├── MiniLocationMapCard (200dp height, flutter_map):
│   │       │   ├── If APPROXIMATE -> translucent dashed CircleLayer (approxRadiusMeters) + "Approximate area (~Xm)" caption
│   │       │   └── If EXACT + boundary -> SxRealEstateBoundaryLayer polygon + pin + "Directions" external maps link
│   │       ├── SxSellerBadgeRow (expanded: avatar, verifications, ratingAvg/Count, soldCount, responseTimeMinutes, memberSince, lastActiveAt -> tap /seller/:id)
│   │       ├── AskAiListingCard (Phase 2: "🤖 Ask AI about this listing" + quick prompts -> /assistant?listingId=:id)
│   │       ├── PublicQnaSection (Phase 2: GET /v1/listings/:id/questions + Ask form / Seller Answer inline + P3 AI badge)
│   │       └── SimilarListingsRail (GET /v1/listings/:id/similar -> "Similar & cheaper nearby" horizontal cards)
│   └── BottomNavigationBar -> StickyActionBar (surfaceElevated, level4 shadow, SafeArea bottom):
│       ├── If viewerContext.isOwner == false:
│       │   ├── SxSecondaryButton ("💬 Chat with Seller" / "ചാറ്റ് ചെയ്യുക")
│       │   └── SxPrimaryButton ("💰 Make Offer" [P2] or "♡ Save" if GIVEAWAY/P1)
│       └── If viewerContext.isOwner == true:
│           ├── OwnerStatusActionsRow ("Edit" -> /sell/draft/:id | "Mark Sold" | "Renew" | "Boost [P2]" | More: Pause/Reserve/Delete)

ListingGalleryScreen (ConsumerStatefulWidget) [app/lib/features/listing/presentation/screens/listing_gallery_screen.dart]
├── Scaffold (backgroundColor: #020617)
│   ├── InteractiveViewer (minScale: 1.0, maxScale: 4.0) inside PageView.builder
│   ├── VideoPlayerSurface (for MediaType.VIDEO, P2, zero autoplay under lowDataMode)
│   └── OverlayChrome (Close '×', "1 / 6" counter, "Taken in Sell-Ox" provenance badge + capture date IST)
└── Providers Watched:
    ├── listingDetailProvider(id)       [features/listing/application/listing_detail_provider.dart]
    ├── listingPriceInsightProvider(id) [features/listing/application/listing_intel_providers.dart]
    ├── listingPriceHistoryProvider(id) [features/listing/application/listing_intel_providers.dart]
    ├── listingQuestionsProvider(id)    [features/listing/application/listing_qna_provider.dart]
    ├── listingSimilarProvider(id)      [features/listing/application/listing_similar_provider.dart]
    ├── categorySchemaProvider(key)     [core/mode/category_schema_provider.dart]
    └── compareTrayProvider             [features/compare/application/compare_tray_provider.dart]
```

### 8.4 Complete Functionality Lifecycle

```mermaid
sequenceDiagram
    actor U as "User (Buyer)"
    participant UI as "ListingDetailScreen"
    participant API as "Fastify /v1/listings/* & /conversations"
    participant RT as "Socket.IO /rt"

    U->>UI: "Open /listing/:id (UUID or SX-7K3P9Q)"
    par "Parallel Hydration"
        UI->>API: "GET /v1/listings/:id"
        UI->>API: "GET /v1/listings/:id/similar?limit=10"
        Note over UI,API: "Phase 2 parallel calls:"
        UI->>API: "GET /v1/listings/:id/price-insight"
        UI->>API: "GET /v1/listings/:id/price-history"
        UI->>API: "GET /v1/listings/:id/questions"
    end
    API-->>UI: "200 ListingDetailDto (incl. publicPoint, approxRadiusMeters/boundary, viewerContext)"
    UI->>API: "GET /v1/categories/:categoryKey/schema (cached if version matches)"
    UI->>UI: "Settle > 600ms & !isOwner & ACTIVE -> POST /v1/listings/:id/view (deduped 1h)"
    UI->>UI: "Emit listing_viewed analytics"

    opt "User taps Watch Heart"
        U->>UI: "Tap Heart"
        UI->>UI: "Optimistic toggle (160ms scale)"
        UI->>API: "PUT /v1/watchlist/:id (or DELETE)"
    end

    opt "User taps Chat or Make Offer"
        U->>UI: "Tap 'Make Offer' (₹48,000)"
        UI->>API: "POST /v1/conversations { listingId } (or reuse viewerContext.conversationId)"
        API-->>UI: "200/201 { conversationId }"
        UI->>API: "POST /v1/conversations/:convId/offers { amountInr: 48000 } (Idempotency-Key)"
        API-->>UI: "201 OfferDto"
        UI->>UI: "Push /deals/:convId"
    end

    RT-->>UI: "listing:status_changed { listingId, status: SOLD }"
    UI->>UI: "Display SOLD banner, disable Chat/Offer CTAs, keep Similar active"
```

1. **Mount & Parallel Data Hydration:**
   - Accepts UUID or `publicCode` (`SX-7K3P9Q`). Immediately renders partial preview card skeleton (or passed `ListingCardDto` extra hero preview if navigated from Explore/Browse so title/photo/price paint in frame 1!).
   - Fetches `GET /v1/listings/:id` (plus in parallel: `/similar`, and in P2 `/price-insight`, `/price-history`, `/questions`).
   - Resolves `categorySchemaProvider(listing.categoryKey)` to format `attributes` using `detailSections[]`, units, `en`/`ml` enum labels, and `Asia/Kolkata` dates (`07 §7.1`).
2. **Deduplicated View Telemetry (`POST /v1/listings/:id/view`):**
   - Once screen settles for `>= 600 ms`, if `listing.status == ACTIVE` and `!viewerContext.isOwner`, fires fire-and-forget `POST /v1/listings/:id/view` (server-deduplicated 1h per user/IP) and emits `listing_viewed` (`01 §10.6`).
3. **Media Gallery & Video Playback (`/listing/:id/gallery`):**
   - Tapping any slide opens `/listing/:id/gallery?index=i` with smooth `300ms` Hero transition (`06 §4.5`).
   - Images load `full1440` (`memCacheWidth` capped in `lowDataMode`, `blurHash` decoded instantly). Videos (`MediaType.VIDEO`, P2) show `poster720` and play `video720p` on explicit tap (never autoplaying in `lowDataMode`, `01 US-08.03`).
   - Photos with `takenInApp: true` display the `"Taken in Sell-Ox"` `verifiedGreen` seal.
4. **Fair-Price Gauge (`SxFairPriceGauge`) & Price History (P2):**
   - Renders `P25`–`P75` horizontal bar with median tick and `"Asking: ₹X"` marker (`06 §6.3 #18`). Tapping `"Why?"` opens modal sheet displaying `comparableCount`, `radiusKm`, `windowDays`, explanation, and top comparables (`price-insight.comparables[]`), emitting `listing_price_why_opened`.
   - When `priceChangeCount > 0` or `relistCount > 0`, expandable card displays price drop/hike steps (`oldPriceInr -> newPriceInr`, `deltaPct`, IST date) and `relistNotice` (`04 §2.5`).
5. **Mode-Specific Blocks & Privacy Mini-Map:**
   - `real_estate.*`: Shows `area_sqft_normalized` converted to `cents` (`÷ 435.6`), `sq.ft`, `acres`, computed `₹/cent` & `₹/sq.ft`, and `RENT` fields (`deposit_inr`, `available_from`, `tenant_preference`).
   - `motors.*`: Interactive on-device EMI estimator (`principal`, `tenure`, `rate%`) + RC/chassis inspection checklist.
   - `MiniLocationMapCard`: If `locationPrecision == APPROXIMATE`, renders `CircleLayer` (`approxRadiusMeters` 250–600 m) centered on `publicPoint` with explanation *"Exact address hidden for seller safety"*. If `EXACT` + `boundary != null`, renders plot polygon.
6. **Public Q&A (P2):**
   - Authenticated buyers (non-owner) submit questions (`5–400` chars) via `POST /v1/listings/:id/questions`, optimistically appending and emitting `listing_question_asked`.
   - Listing owner sees inline *"Answer"* field on unanswered questions -> `POST /v1/questions/:id/answer` -> updates publicly (`listing_question_answered`).
7. **Buyer & Owner Actions:**
   - **Watchlist:** `PUT`/`DELETE /v1/watchlist/:id` (optimistic heart toggle + `listing_watched`).
   - **Share:** `share_plus` shares `https://sellox.app/listing/${listing.publicCode}` (`listing_shared`).
   - **Compare:** Adds to `compareTrayProvider` (`max 4`, `compare_item_added`).
   - **Report / Block (`⋮` menu):** Auth-gated -> `SxConfirmationSheet` with `ReportReason` picker -> `POST /v1/reports` (with `Idempotency-Key`) or `POST /v1/users/:sellerId/block` (hides seller's listings immediately and navigates back).
   - **Chat with Seller:** Auth-gated -> if `viewerContext.conversationId != null`, opens `/deals/:convId`; else calls `POST /v1/conversations { listingId }` -> opens `/deals/:convId`.
   - **Make Offer (P2):** Auth-gated -> modal `SxPriceInputInr` (`+ optional note / swap proposal if openToExchange`) -> ensures conversation exists via `POST /v1/conversations` -> submits `POST /v1/conversations/:id/offers` -> navigates to `/deals/:convId`.
   - **Owner Actions (`viewerContext.isOwner == true`):** Replaces Chat/Offer bar with Edit (`/sell/draft/:id`), Mark Sold (`POST /v1/listings/:id/mark-sold`), Pause (`POST /v1/listings/:id/pause`), Reserve (`POST /v1/listings/:id/reserve`), Renew (`POST /v1/listings/:id/renew`), Boost (`POST /v1/listings/:id/boost` [P2]), or Delete (`DELETE /v1/listings/:id`).
8. **Realtime & Disposal:** Listens to Socket.IO `listing:status_changed`; cancels view-settle timer and active `CancelToken`s on dispose.

### 8.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints:** `GET /v1/listings/:id`, `POST /v1/listings/:id/view`, `GET /v1/listings/:id/similar`, `GET /v1/listings/:id/price-history`, `GET /v1/listings/:id/price-insight`, `GET /v1/listings/:id/questions`, `POST /v1/listings/:id/questions`, `POST /v1/questions/:id/answer`, `GET /v1/categories/:key/schema`, `PUT/DELETE /v1/watchlist/:listingId`, `POST /v1/conversations`, `POST /v1/conversations/:id/offers`, `POST /v1/reports`, `POST /v1/users/:id/block`, plus owner lifecycle mutations (`04 §2.5`).
- **Socket.IO (`/rt`):** `listing:status_changed` (`{ listingId, status }`).
- **Local Cache Keys:** `DiskJsonCache`: `listing_detail_{id}.json` (short SWR cache for offline viewing of recently opened items); `SharedPreferences`: `recently_viewed_ids_v1`.
- **Analytics Events (`01 §10.6`, `§10.8–10.9`, `§10.12`):** `listing_viewed`, `listing_gallery_opened`, `listing_price_why_opened`, `listing_shared`, `listing_question_asked`, `listing_question_answered`, `listing_watched`, `compare_item_added`, `chat_started`, `offer_created`, `report_submitted`, `user_blocked`.

### 8.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading** | Hero `16:10` shimmer + title/price/spec `SxSkeletonCard` blocks (or seamless upgrade from passed `ListingCardDto` preview). | — |
| **Populated** | Full detail layout, `SxFairPriceGauge` (or muted `UNKNOWN` state when `< 5` comps), `SxAttributeSpecGrid`, mini-map, Q&A, Similar rail, sticky CTA bar. | `en`: *"Chat with Seller"* / `ml`: *"വിൽപ്പനക്കാരനുമായി ചാറ്റ് ചെയ്യുക"* |
| **Empty (`SOLD` / `EXPIRED` / Q&A empty)** | `SOLD`/`EXPIRED` shows amber/slate status banner disabling Chat/Make Offer while keeping `SimilarListingsRail` active (`01 US-06.01 AC-3`). Empty Q&A shows `"No questions yet — Ask the seller publicly"`. | `en`: *"This item has been sold. Check similar listings below."* / `ml`: *"ഈ ഇനം വിറ്റുപോയി. സമാനമായ പരസ്യങ്ങൾ താഴെ കാണുക."* |
| **Offline / Stale Cache** | Displays cached `listing_detail_{id}.json` + `SxOfflineBanner`; disables Chat/Offer/Watch submit until online. | `en`: *"Offline — showing saved listing details"* / `ml`: *"ഓഫ്‌ലൈൻ — നേരത്തെ കണ്ട വിവരങ്ങൾ"* |
| **Error / Rate-Limited / Unavailable** | `404 NOT_FOUND` or `403 FORBIDDEN` (blocked user / removed listing): dedicated unavailable screen with `[Browse Nearby]` -> `/explore`. `503`/`500`: `SxErrorBanner` + `[Retry]`. | `en`: *"This listing is no longer available"* / `ml`: *"ഈ പരസ്യം ഇപ്പോൾ ലഭ്യമല്ല"* |
| **Permission Denied** | Mini-map uses listing's `publicPoint` and requires zero GPS permission; external Directions gracefully falls back to `geo:`/`https://maps.google.com` URL intent. | — |

### 8.7 Edge Cases & Guardrails
- **Owner Opening Own Listing:** Never shows *Chat*, *Make Offer*, *Report*, or *Ask Question*; disables `POST /v1/listings/:id/view`; renders seller management controls (`Edit`, `Mark Sold`, `Renew`, `Boost`, `Delete`).
- **Deleted / Sold / Blocked Deep Link (`sellox://listing/SX-XXXXXX`):** `404 NOT_FOUND` or `403 FORBIDDEN` never crashes `GoRouter`; renders clean unavailable fallback + `"Browse similar nearby"` -> `/explore`. Note: `GET /v1/listings/:id` omits exact location and seller contact PII at all times (`04 §2.5`).
- **Simultaneous Offer / Sold Race:** If listing transitions to `SOLD` via Socket.IO `listing:status_changed` (or `POST .../conversations` / `offers` returns `409 CONFLICT` / `OFFER_NOT_ALLOWED`), immediately refresh listing detail and disable buyer actions.
- **2.0x Font Scale & Malayalam:** `SxAttributeSpecGrid` replaces fixed-height tiles with `IntrinsicHeight` / `Wrap` rows (`06 §6.3 #19`); sticky bottom dual buttons stack vertically into `Column` when `textScale > 1.45` (`06 §8.1`); `SxFairPriceGauge` stacks P25/Median/P75 values above concise Malayalam labels.

### 8.8 Test Acceptance Criteria
- **`US-06.01` / `J-DISC-08a`:** Opening `/listing/SX-7K3P9Q` fetches `GET /v1/listings/SX-7K3P9Q`, triggers `POST /v1/listings/:id/view` once after settling, opens `/listing/:id/gallery` on image tap with `Taken in Sell-Ox` provenance badge, and renders `APPROXIMATE` privacy circle without private coordinates.
- **`US-06.02` / `J-DISC-08b`:** Opening a `real_estate.land` listing displays `cents`/`sqft`/`acres` normalization and `₹/cent`; opening a `motors.car` listing renders schema spec sections and interactive EMI widget.
- **`US-06.03` / `J-DISC-08c`:** Phase 2 listing with `PriceVerdict = GOOD` displays `SxFairPriceGauge`, opens `"Why?"` drawer on tap, shows expandable price history, and renders non-dismissible `SxSafetyNudgeBanner` when `riskNotice != null`.
- **`US-06.04` / `J-DISC-08d`:** Buyer submits question via `POST /v1/listings/:id/questions` and sees it appear; seller answers via `POST /v1/questions/:id/answer`.
- **`US-06.01` / `J-DISC-08e`:** Navigating to a `REMOVED` listing or a listing by a blocked user displays the clean unavailable screen with `[Browse Nearby]` without exposing private data.

---

## 9. Page 9: Side-by-Side Compare (`/compare`)

### 9.1 Route, Access & Phase
- **Canonical `GoRouter` Path:** `/compare` (`00 §12`, `RoutePaths.compare`, Root Navigator; query `?ids=id1,id2[,id3,id4]`).
- **Auth Requirement:** Public (`AuthGuest` allowed).
- **Deep Link:** `sellox://compare?ids=SX-7K3P9Q,SX-9M2K4L` · `https://sellox.app/compare?ids=...`.
- **Target Phase:** Phase `1` (2–4 listing comparison matrix, attribute normalization, key diff highlighting, add/remove, copy AI prompt, deep-link share) · Phase `2` (fair-price verdict & `bestValueId` winner highlight, direct handoff to `/assistant`).
- **PRD Linkage:** `01 US-04.04`, `04 §2.5` (`GET /v1/listings/compare`), `05 §5.2` (`compare_listings`), `06 §6.3 #20`.

### 9.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Allow buyers and researchers (especially comparing `real_estate` ₹/cent + road width, `motors` km/year/owners, or `gadgets` RAM/storage/battery health) to weigh 2 to 4 listings side-by-side without spreadsheets, spot clear per-attribute winners, and copy/hand off the shortlist directly to an AI assistant.
- **Entry Paths:** Tap floating `⚖️ Compare (2..4)` bar on `/browse`; tap `⚖️` compare toggle on `/listing/:id` -> toast `"View Compare"`; deep link `sellox://compare?ids=...`; tap `"Compare"` inside `/assistant` results.
- **Exit Paths:**
  - Tap listing header card -> pushes `/listing/:id`.
  - Tap `+ Add listing` (when `< 4` items) -> pops back to `/browse` / `/explore` or opens quick picker from recently viewed / watchlist items.
  - Tap `"Ask AI to pick"` (P2) -> pushes `/assistant?compareIds=...` (or copies structured prompt for Claude/ChatGPT on P1).
  - Tap Share (`🔗`) -> shares `https://sellox.app/compare?ids=<publicCodes>`.

### 9.3 Visual Component Tree
```text
CompareScreen (ConsumerStatefulWidget) [app/lib/features/compare/presentation/screens/compare_screen.dart]
├── Scaffold (backgroundColor: modeTheme.canvas)
│   ├── AppBar
│   │   ├── BackButton (48x48dp)
│   │   ├── Title ("Compare (N / 4)" / "താരതമ്യം ചെയ്യുക (N / 4)")
│   │   └── Actions: [ShareButton, CopyAiPromptButton, ClearTrayButton]
│   ├── ControlStrip (padding: SxSpacing.lg x SxSpacing.sm)
│   │   ├── HighlightDifferencesSwitch ("Highlight differences only" / "വ്യത്യാസങ്ങൾ മാത്രം കാണിക്കുക")
│   │   ├── CrossModeNoticeBanner (cautionAmber soft banner if listings span > 1 mode/category)
│   │   └── AddListingChip ("+ Add Item" when count < 4, opens recent/saved quick-add modal or /browse)
│   ├── Expanded -> SxCompareMatrixTable [06 §6.3 #20]
│   │   ├── StickyTopHeaderRow (height: 88dp+ dynamic, horizontal LinkedScrollController)
│   │   │   ├── TopLeftCornerCell ("Metric" / "വിവരങ്ങൾ", width: 112dp en / 128dp ml)
│   │   │   └── ColumnHeaders (136dp each: thumb320 + title 2 lines + price + PriceVerdict + Remove '×' 48x48dp)
│   │   └── SynchronizedBodyRows (Price, Price/Unit [₹/cent / ₹/sqft], FairPrice, Distance, Condition, Seller Trust, Dynamic attributeRows[])
│   │       ├── PinnedLeftLabelColumn (112dp en / 128dp ml)
│   │       └── HorizontallySyncedValueCells (tints mode.primarySoft 8% if differing; greatDeal check icon on bestListingId)
│   └── BottomActionBar (SafeArea bottom)
│       ├── SxSecondaryButton ("📋 Copy AI Prompt" / "AI പ്രോംപ്റ്റ് പകർത്തുക")
│       └── SxPrimaryButton ("🤖 Ask Sell-Ox AI" [P2] -> /assistant?ids=...)
└── Providers Watched:
    ├── compareTrayProvider          [features/compare/application/compare_tray_provider.dart]
    ├── compareMatrixProvider(ids)   [features/compare/application/compare_matrix_provider.dart]
    └── activeModeProvider           [core/mode/active_mode_provider.dart]
```

### 9.4 Complete Functionality Lifecycle
1. **Mount & Tray / Deep-Link Resolution:**
   - If launched with `?ids=a,b,c`, validates and caps list to max `4` IDs in Flutter UI (while `GET /v1/listings/compare` permits `2–6` on API/MCP) and syncs into `compareTrayProvider`. If launched without `?ids`, reads IDs from `compareTrayProvider`.
   - If `< 2` items exist, skips compare fetch and renders guided empty/single-item state with recent viewed / watchlist quick-add suggestions.
2. **Comparison Matrix Hydration (`GET /v1/listings/compare?ids=...`):**
   - Calls `GET /v1/listings/compare?ids=<commaSeparated>` (`04 §2.5`).
   - Emits `compare_viewed { category_key, item_count, source }` (`01 §10.5`).
   - Server normalizes units (e.g., comparing a `real_estate.land` listing entered in `cents` with one entered in `sqft` computes unified `area_sqft_normalized`, `₹/cent`, and `₹/sqft`) and computes:
     - `priceComparison.lowestPriceId` & `priceComparison.bestValueId` (P2).
     - `attributeRows[]`: each attribute row (`key`, `label`, `unit`, `bestListingId`, `values: Map<listingId, val>`).
   - Client resolves localized labels (`en`/`ml`) from `categorySchemaProvider` when available, falling back to API-supplied `row.label`.
3. **Scroll Synchronization & Winner Highlighting:**
   - Top header row and all data rows share a `LinkedScrollControllerGroup` so horizontal swiping across 3–4 items aligns columns to the exact pixel.
   - Rows whose values differ across columns highlight subtly in `mode.primarySoft` (`8%` tint). Best-value winners (lowest price, lowest ₹/cent, lowest `km_driven`, newest `year`, highest `battery_health_pct`, `bestListingId`) display a `greatDeal` (`#15803D`) check pill + bold tabular text (`WCAG 1.4.1` icon + color).
4. **Difference-Only Filter Toggle:** Tapping *"Highlight differences only"* hides rows where all compared listings hold identical non-null values (e.g., if all 3 scooters are `Fuel: Petrol`, hides `Fuel` so differences like `KM Driven` and `Year` stand out).
5. **Adding & Removing Listings:**
   - Tapping `×` on any column header removes that ID from `compareTrayProvider`; if `>= 2` items remain, refreshes `/compare?ids=<remaining>` cleanly; if `< 2` remain, transitions seamlessly to the `< 2 items` add prompt.
   - Tapping `+ Add Item` opens a lightweight bottom sheet listing recently viewed / watchlisted items (filtered first to same mode) or jumps to `/browse` to pick another item (capped at `4` max).
6. **Ask AI Prompt Copy & Assistant Handoff:**
   - Tapping *"📋 Copy AI Prompt"* writes a clean structured prompt to OS clipboard (`"Compare these Sell-Ox listings (SX-7K3P9Q, SX-9M2K4L) by fair price, specs, and red flags using compare_listings"`), displaying `SxToast` `"Prompt copied for Claude / ChatGPT"`.
   - Tapping *"🤖 Ask Sell-Ox AI"* (P2) pushes `/assistant?compareIds=...` pre-injecting the exact listing IDs into the assistant context.
7. **Disposal:** Disposes `LinkedScrollController`s and active `CancelToken`.

### 9.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints:** `GET /v1/listings/compare?ids=uuid1,uuid2,...` (`04 §2.5`, `Proposed §8`).
- **Socket.IO (`/rt`):** `listing:status_changed` -> marks column badge if a compared item transitions to `SOLD` or `REMOVED`.
- **Local Cache Keys:** `SharedPreferences`: `compare_tray_ids_v1` (persists up to 4 IDs across tab switches & restarts).
- **Analytics Events (`01 §10.5`):** `compare_item_added`, `compare_viewed`.

### 9.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading** | Shimmer header columns + 6 skeleton comparison rows (`SxSkeletonCard`). | — |
| **Populated (2–4 items)** | Sticky header + synced scrollable matrix + winner checks + `"Copy AI Prompt"` / `"Ask AI"` footer. | `en`: *"Best price"* / `ml`: *"ഏറ്റവും കുറഞ്ഞ വില"* |
| **Empty / Single Item (`0` or `1` item)** | `SxEmptyState` showing current 1 item card (if 1) + `"Add at least 2 listings to compare"` + quick-add recent/saved cards + `[Browse Listings]`. | `en`: *"Select 2 to 4 listings to compare side by side"* / `ml`: *"താരതമ്യം ചെയ്യാൻ 2 മുതൽ 4 പരസ്യങ്ങൾ തിരഞ്ഞെടുക്കുക"* |
| **Offline / Stale Cache** | Displays last cached compare matrix if those exact IDs are cached in `DiskJsonCache`, else shows `SxOfflineBanner` + `[Retry]`. | `en`: *"Connect to load fresh comparison data"* / `ml`: *"താരതമ്യ വിവരങ്ങൾക്കായി ഇന്റർനെറ്റ് കണക്റ്റ് ചെയ്യുക"* |
| **Error / Rate-Limited** | `400 VALIDATION_ERROR` (e.g. >6 IDs) trims gracefully to 4; `404` when a compared listing was deleted removes missing ID and prompts user; `503`/`429` shows `SxErrorBanner` + `[Retry]`. | `en`: *"One listing was removed by the seller"* / `ml`: *"ഒരു പരസ്യം വിൽപ്പനക്കാരൻ നീക്കം ചെയ്തു"* |
| **Permission Denied** | N/A (no device hardware permissions needed). | — |

### 9.7 Edge Cases & Guardrails
- **Cross-Mode / Cross-Category Comparison (`01 US-04.04 AC-2`):** Comparing a `motors.car` with a `gadgets.laptop` displays a `cautionAmber` banner (*"Comparing items across different categories — showing shared price, condition, distance, and trust metrics"*) and aligns common rows cleanly without empty crashes.
- **5th Item Attempt:** Trying to add a 5th item anywhere in the app shows `SxToast` *"Maximum 4 items can be compared at once"* (`01 US-04.04 AC-1`) with a `"Replace oldest"` or `"Open Compare"` action.
- **Stale / Sold Item in Deep-Linked Compare:** If one of 3 deep-linked IDs became `REMOVED`, server omits or marks it unavailable; client keeps the remaining 2 valid listings visible with an informational toast rather than failing the whole screen.
- **2.0x Font Scale & Malayalam:** Left attribute label column widens automatically from `112dp` to `128dp` when `locale == 'ml'`, wrapping up to 3 lines with `IntrinsicHeight` row syncing (`06 §6.3 #20`).

### 9.8 Test Acceptance Criteria
- **`US-04.04` / `J-DISC-09a`:** Adding 3 listings in `real_estate.land` and opening `/compare` renders normalized `₹/cent`, `area_sqft_normalized`, and highlights `lowestPriceId` / best attribute winners with icon + color.
- **`US-04.04` / `J-DISC-09b`:** Attempting to add a 5th item to `compareTrayProvider` blocks addition and displays `"Maximum 4 items can be compared at once"`.
- **`US-04.04` / `J-DISC-09c`:** Tapping `×` on one of 3 columns updates URL `?ids=` and matrix to 2 items cleanly; toggling *"Highlight differences only"* hides identical attribute rows.
- **`US-04.04` / `J-DISC-09d`:** Tapping *"Copy AI Prompt"* copies valid listing `publicCode`s (`SX-*`) into clipboard and shows confirmation toast.

---

## 10. Page 10: Public Seller Profile & Reviews (`/seller/:id`)

### 10.1 Route, Access & Phase
- **Canonical `GoRouter` Path:** `/seller/:id` (`00 §12`, `RoutePaths.sellerProfile`, Root Navigator).
- **Auth Requirement:** Public (`AuthGuest` allowed; Report / Block seller require authentication via `/login?from=/seller/:id`).
- **Deep Link:** `sellox://seller/:id` · `https://sellox.app/seller/:id`.
- **Target Phase:** Phase `1` (seller public profile, verification badges, trust stats, member since, active & sold listings across modes, Report / Block) · Phase `3` (rating breakdown histograms & verified buyer/seller reviews `GET /v1/users/:id/reviews`).
- **PRD Linkage:** `01 US-12.01`, `US-12.03`, `US-12.04`, `US-18.01`, `10 §13`, `§15`.

### 10.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Give buyers a complete, tamper-resistant reputation view of a seller — verified badges, response SLA, historical sold count, active inventory across modes, and (Phase 3) deal-verified ratings — without ever exposing private phone, email, or home coordinates (`04 §2.8`).
- **Entry Paths:** Tap Seller Trust Card on `/listing/:id`; tap seller name in `/deals/:conversationId`; tap `REVIEW_RECEIVED` notification (`sellox://seller/:id`); deep link.
- **Exit Paths:**
  - Tap any active listing card -> pushes `/listing/:listingId`.
  - Tap `⋮` -> Report User -> `SxConfirmationSheet` (`POST /v1/reports { targetType: 'USER' }`).
  - Tap `⋮` -> Block / Unblock User -> `SxConfirmationSheet` (`POST` / `DELETE /v1/users/:id/block`).

### 10.3 Visual Component Tree
```text
PublicSellerScreen (ConsumerStatefulWidget) [app/lib/features/seller/presentation/screens/public_seller_screen.dart]
├── Scaffold (backgroundColor: modeTheme.canvas)
│   ├── AppBar (Title: seller.displayName | Actions: [ShareProfile, OverflowMenu(Report / Block)])
│   └── NestedScrollView / CustomScrollView
│       ├── SellerHeaderCard (surface, SxRadius.lg, SxSpacing.lg padding)
│       │   ├── Avatar + DisplayName + ProSellerPill (if isProSeller)
│       │   ├── VerificationBadgesWrap (PHONE "Phone Verified", EMAIL "Email Verified", GOVT_ID "ID Verified" [P3])
│       │   ├── TrustMetricsGrid (4 tiles: Rating ★4.8 (N) | Sold Count | Response SLA "~18 min" | Member Since & Last Active)
│       │   └── BlockedStatusBanner (if caller blocked this seller -> "You blocked this user" + [Unblock])
│       ├── TabBar (Pinned: "Active Listings (N)" | "Sold History (M)" | "Reviews (K)" [P3])
│       ├── ModeFilterChipsRow (only inside Listings tab when seller posts across multiple modes: All | Motors | Furniture...)
│       └── TabBarView
│           ├── ActiveListingsTab (2-col SxListingGridCard / SxListingListTile cursor paginated)
│           ├── SoldListingsTab (muted SOLD cards proving seller track record)
│           └── ReviewsTab (Phase 3: RatingBreakdownBars 5★..1★ + cursor-paginated ReviewCards w/ tags & listing title)
└── Providers Watched:
    ├── sellerProfileProvider(sellerId)   [features/seller/application/seller_profile_provider.dart]
    ├── sellerListingsProvider(sellerId)  [features/seller/application/seller_listings_provider.dart]
    ├── sellerReviewsProvider(sellerId)   [features/seller/application/seller_reviews_provider.dart]
    └── authStateProvider                 [core/auth/auth_state_provider.dart]
```

### 10.4 Complete Functionality Lifecycle
1. **Mount & Hydration:**
   - Fires parallel reads: `GET /v1/users/:id` (`SellerPublicDto`), `GET /v1/users/:id/listings?status=ACTIVE&limit=20`, and (when P3 reviews enabled or tab selected) `GET /v1/users/:id/reviews?limit=20`.
2. **Trust Metrics & Privacy Formatting:**
   - Renders `verifications[]` chips (`PHONE`, `EMAIL`, `GOVT_ID`) in `verifiedGreen` (`#15803D` / `#DCFCE7`).
   - Formats `memberSince` in `Asia/Kolkata` (`"Member since Jun 2025"` / `"2025 ജൂൺ മുതൽ അംഗം"`).
   - Formats `lastActiveAt` as privacy-safe relative band (`"Active today"`, `"Active this week"`, etc.).
   - Formats `responseTimeMinutes` (`"Usually replies in ~18 min"`).
3. **Seller Listings Tab & Mode Filtering:**
   - Displays seller's `ACTIVE` listings (or `SOLD` history tab) across modes. Mode filter chips appear dynamically based on modes present in seller's inventory (`All`, `Motors`, `Appliances`, etc.), re-querying `GET /v1/users/:id/listings?status=ACTIVE&mode=<modeKey>` with cursor pagination.
4. **Reviews & Rating Breakdown (Phase 3):**
   - Aggregates `ratingAvg` (`0–5`), `ratingCount`, and 5-to-1 star distribution bars.
   - Each review card (`04 §2.8`) displays reviewer display name/avatar, `1–5` stars, localized deal tags (`PUNCTUAL`, `FAIR_PRICE`, `ITEM_AS_DESCRIBED`, `RESPONSIVE`, `POLITE`), comment (`<= 600` chars), linked `listingTitle`, and IST timestamp.
5. **Report / Block Seller Actions:**
   - Selecting *Report Seller* (auth-gated) opens `SxConfirmationSheet` with `ReportReason` options (`SCAM`, `OFFENSIVE`, `MISLEADING`, `OTHER`) + optional note -> calls `POST /v1/reports { targetType: 'USER', targetId: sellerId, reason, details }` with `Idempotency-Key` -> shows `SxToast`.
   - Selecting *Block Seller* (auth-gated, disabled when viewing own profile) opens destructive `SxConfirmationSheet` explaining consequences (*"You won't see their listings and existing chats will be blocked"*). On confirm -> calls `POST /v1/users/:id/block`, emits `user_blocked { context: 'profile' }`, invalidates `/explore` & `/browse` caches so seller's items vanish immediately (`01 US-18.01 AC-2`), and updates banner to allow *Unblock* (`DELETE /v1/users/:id/block`).
6. **Disposal:** Cancels active pagination and profile `CancelToken`s.

### 10.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints (`04 §2.8`, `§2.11`):**
  - `GET /v1/users/:id` (`SellerPublicDto`)
  - `GET /v1/users/:id/listings?status=ACTIVE|SOLD&mode=&limit=20&cursor=`
  - `GET /v1/users/:id/reviews?limit=20&cursor=` (P3)
  - `POST /v1/users/:id/block`, `DELETE /v1/users/:id/block`
  - `POST /v1/reports`
- **Socket.IO (`/rt`):** `listing:status_changed` -> updates active listing item if viewing profile live.
- **Local Cache Keys:** `DiskJsonCache`: none permanent (short memory cache via Riverpod `.autoDispose` keepAlive window `2 min`).
- **Analytics Events (`01 §10.12`):** `report_submitted`, `user_blocked`.

### 10.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading** | Header trust skeleton + 4 `SxSkeletonCard` grid items. | — |
| **Populated** | Trust card + mode chips + active/sold listing grid + P3 reviews tab. | `en`: *"Usually replies in 18 min"* / `ml`: *"സാധാരണ 18 മിനിറ്റിൽ മറുപടി"* |
| **Empty (No Active Listings / No Reviews)** | `SxEmptyState`: if 0 active listings, offers switching to `Sold History` or `[Browse Nearby]`. If 0 reviews, `"No completed deal reviews yet"`. | `en`: *"No active listings from this seller right now"* / `ml`: *"ഈ വിൽപ്പനക്കാരന് ഇപ്പോൾ സജീവ പരസ്യങ്ങളൊന്നുമില്ല"* |
| **Offline / Stale Cache** | `SxErrorBanner` with `[Retry]`. | `en`: *"Offline — connect to view seller profile"* / `ml`: *"വിൽപ്പനക്കാരന്റെ പ്രൊഫൈൽ കാണാൻ ഇന്റർനെറ്റ് കണക്റ്റ് ചെയ്യുക"* |
| **Error / Blocked / Deleted** | `404 NOT_FOUND` (deleted/suspended user) or mutual block -> clean unavailable state + `[Back to Explore]`. Duplicate report within 24h (`409 CONFLICT`) shows polite toast. | `en`: *"This seller profile is unavailable"* / `ml`: *"ഈ പ്രൊഫൈൽ ലഭ്യമല്ല"* |
| **Permission Denied** | N/A. | — |

### 10.7 Edge Cases & Guardrails
- **Zero PII Exposure:** `SellerPublicDto` never includes `phone`, `email`, or personal coordinates (`04 §2.8`, `01 US-12.01 AC-3`).
- **Viewing Own Public Profile:** Hides *Report* and *Block* menu options when `sellerId == authUser.id` (`400 VALIDATION_ERROR` guard on self-block); adds subtle `"Viewing public preview"` chip linking to `/me/listings`.
- **Two-Way Block Symmetry (`10 §9.3`):** If Seller B blocked Buyer A, `GET /v1/users/:sellerB` returns `404` / unavailable without disclosing who blocked whom (`05 §4.1`).
- **2.0x Font Scale & Malayalam:** Trust metric grid and verification badges use `Wrap` / `IntrinsicHeight` 2-column rows rather than fixed-height `GridView` tiles; tab labels allow horizontal scrolling (`TabBar(isScrollable: true)`) at large text scales so Malayalam tabs never clip.

### 10.8 Test Acceptance Criteria
- **`US-12.01` / `J-DISC-10a`:** Opening `/seller/:id` loads `GET /v1/users/:id` and `GET /v1/users/:id/listings`, displaying verification badges, response time, member-since month (IST), sold count, and zero phone/email fields.
- **`US-12.04` / `J-DISC-10b`:** In Phase 3, tapping `Reviews` tab loads `GET /v1/users/:id/reviews` and renders rating distribution and verified buyer reviews tied to completed deals.
- **`US-18.01` / `J-DISC-10c`:** Confirming *Block Seller* executes `POST /v1/users/:id/block` and immediately hides that seller's listings from `/explore` and `/browse`.

---

## 11. Page 11: Notifications Centre (`/notifications` / `/me/notifications`)

### 11.1 Route, Access & Phase
- **Canonical `GoRouter` Path:** `/notifications` (`00 §12`, `07 §4.2`, `RoutePaths.notifications`, Root Navigator).
- **Canonical Alias:** `/me/notifications` redirects cleanly to `/notifications` (`07 §4.2`).
- **Auth Requirement:** Authenticated (`appRedirectGuard` sends Guests to `/login?from=%2Fnotifications`).
- **Deep Link:** `sellox://notifications` · `https://sellox.app/notifications`.
- **Target Phase:** Phase `1` (cursor inbox, Mark All Read, live unread badge sync via Socket.IO `notification:new`, core MVP `NotificationType` routing) · Phase `2` (Offer, Risk/Safety, Price Drop, Agent Action notifications) · Phase `3` (Visit & Review notifications).
- **PRD Linkage:** `01 US-11.01`, `US-11.02`, `US-11.03`, `00 §5`, `04 §2.8`, `04 §6`, `10 §11`.

### 11.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Provide a unified, chronological, bilingual activity inbox across all 18 canonical `NotificationType`s with instant unread state synchronization, one-tap bulk read clearing, and deterministic deep-link routing into listings, deals, seller profile, Sell drafts, and the Agent Action Inbox.
- **Entry Paths:** Tap Notification Bell (`🔔`) in `SxModeSwitcherBar`; tap notifications row on `/me`; tap `SYSTEM` FCM push (`sellox://notifications`).
- **Exit Paths:** Deterministic route dispatch per tapped notification `deepLink` / `type` (see Complete Routing Matrix in §11.4), plus gear icon -> `/me/alerts` (alert preferences & quiet hours).

### 11.3 Visual Component Tree
```text
NotificationsScreen (ConsumerStatefulWidget) [app/lib/features/notifications/presentation/screens/notifications_screen.dart]
├── Scaffold (backgroundColor: modeTheme.canvas)
│   ├── AppBar
│   │   ├── BackButton (48x48dp)
│   │   ├── Title ("Notifications" / "അറിയിപ്പുകൾ")
│   │   └── Actions: [MarkAllReadTextButton ("Mark all read", disabled when unread == 0), SettingsIconButton -> /me/alerts]
│   ├── FilterChipRow ("All" | "Unread only (N)" | Category pills: Alerts / Deals / AI / Account)
│   └── RefreshIndicator -> ListView.builder (cursor pagination at 80% extent)
│       ├── SxNotificationTile (minHeight: 72dp, unread subtle mode.primarySoft tint + 8dp dot)
│       │   ├── LeadingTypeIconCircle (color-coded per NotificationType semantic group)
│       │   ├── Title (SxTypography.title) + Body (SxTypography.bodySm, maxLines: 3)
│       │   └── TrailingRelativeIstTime (e.g. "12m ago", SxTypography.caption)
│       └── SxSkeletonCard (initial load & pagination tail)
└── Providers Watched:
    ├── notificationsControllerProvider [features/notifications/application/notifications_controller.dart]
    ├── unreadCountersProvider          [features/notifications/application/unread_counters_provider.dart]
    └── realtimeControllerProvider      [core/realtime/realtime_controller.dart]
```

### 11.4 Complete Functionality Lifecycle
1. **Mount & Data Hydration:**
   - Fetches `GET /v1/notifications?unreadOnly=false&limit=20` and refreshes `GET /v1/notifications/unread-count`.
2. **Real-Time Socket.IO Sync (`notification:new`):**
   - `RealtimeController` listens to `notification:new { notification, unreadCount }` on room `user:{userId}` (`04 §4.5`).
   - Updates `unreadCountersProvider` immediately across `SxModeSwitcherBar` bell badge and `NotificationsScreen` header.
   - If `NotificationsScreen` is mounted, prepends the newly arrived `Notification` cleanly to index `0` (deduplicated by `notification.id`) with subtle slide-in animation (`160ms`).
3. **Filtering & Infinite Scroll:**
   - Toggling `Unread only` or category filter calls `GET /v1/notifications?unreadOnly=true` / `&type=...` from `cursor=null`.
   - Scrolling past `80%` fetches next page via `?cursor=${meta.nextCursor}` when `meta.hasMore == true`.
4. **Mark All Read (`POST /v1/notifications/read`):**
   - Tapping *Mark all read* optimistically clears all local `isRead = false` rows and zeroes `unreadNotifications` counter, calling `POST /v1/notifications/read { all: true }` (`04 §2.8`). Rolls back with `SxToast` error on failure.
5. **Tap & Complete 18-`NotificationType` Routing Matrix (`00 §5`, `04 §6`):**
   - On tapping item `n`:
     - Optimistically marks `n.isRead = true`, decrements `unreadNotifications` by `1` (floored at `0`), fires non-blocking `POST /v1/notifications/read { notificationIds: [n.id] }`, and emits `notification_opened { notification_type: n.type, channel: 'in_app', language }` (`01 §10.9`).
     - Passes `n.deepLink` through `DeepLinkNormalizer.toRouterPath(Uri.parse(n.deepLink))` and routes deterministically per canonical type:

| # | `NotificationType` (`00 §5`) | Icon & Semantic Color | Target Route (`04 §6` / `00 §12`) | Phase |
|---|---|---|---|---|
| 1 | `NEW_MATCH` | Search Spark (`mode.primary`) | `/listing/:listingId` (`sellox://listing/{{listingId}}`) | P1 |
| 2 | `PRICE_DROP` | Trending Down (`greatDeal` `#15803D`) | `/listing/:listingId` (`sellox://listing/{{listingId}}`) | P2 |
| 3 | `NEW_MESSAGE` | Chat Bubble (`mode.primary`) | `/deals/:conversationId` (`sellox://deals/{{conversationId}}`) | P1 |
| 4 | `OFFER_RECEIVED` | Local Offer (`mode.primary`) | `/deals/:conversationId` (`sellox://deals/{{conversationId}}`) | P2 |
| 5 | `OFFER_UPDATED` | Gavel / Check (`greatDeal` / `inkSecondary`) | `/deals/:conversationId` (`sellox://deals/{{conversationId}}`) | P2 |
| 6 | `VISIT_REQUESTED` | Calendar Event (`mode.primary`) | `/deals/:conversationId` (`sellox://deals/{{conversationId}}`) | P3 |
| 7 | `VISIT_UPDATED` | Event Note (`mode.primary`) | `/deals/:conversationId` (`sellox://deals/{{conversationId}}`) | P3 |
| 8 | `VISIT_REMINDER` | Alarm / Shield (`verifiedGreen` `#15803D`) | `/deals/:conversationId` (`sellox://deals/{{conversationId}}`) | P3 |
| 9 | `LISTING_EXPIRING` | Hourglass (`cautionAmber` `#D97706`) | `/me/listings` (`sellox://me/listings`) | P1 |
| 10 | `LISTING_EXPIRED` | Timer Off (`cautionAmber` `#D97706`) | `/me/listings` (`sellox://me/listings`) | P1 |
| 11 | `LISTING_APPROVED` | Verified Check (`verifiedGreen` `#15803D`) | `/listing/:listingId` (`sellox://listing/{{listingId}}`) | P1 |
| 12 | `LISTING_REJECTED` | Error Outline (`dangerRed` `#DC2626`) | `/sell/draft/:listingId` (`sellox://sell/draft/{{listingId}}`) | P1 |
| 13 | `LISTING_SOLD_WATCHED` | Sold Tag (`inkSecondary`) | `/listing/:listingId` (`sellox://listing/{{listingId}}` -> Similar rail) | P1/P2 |
| 14 | `AGENT_ACTION_PENDING` | Smart Toy / Approval (`cautionAmber` `#D97706`) | `/inbox/agent-actions` (`sellox://inbox/agent-actions`) | P2 |
| 15 | `AGENT_ACTION_RESULT` | Smart Toy Done (`verifiedGreen` / `dangerRed`) | `/inbox/agent-actions` (`sellox://inbox/agent-actions`) | P2 |
| 16 | `REVIEW_RECEIVED` | Star (`goldAmber` `#B45309`) | `/seller/:revieweeId` (`sellox://seller/{{revieweeId}}`) | P3 |
| 17 | `SAFETY_ALERT` | Shield Warning (`dangerRed` `#DC2626`) | `/deals/:conversationId` (or `/me/settings` if session reuse alert) | P1/P2 |
| 18 | `SYSTEM` | Info / Megaphone (`inkSecondary`) | Normalized `n.deepLink` (or expand inline detail dialog if `sellox://notifications`) | P1 |

6. **Disposal:** Cancels pagination `CancelToken`s.

### 11.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints (`04 §2.8`):**
  - `GET /v1/notifications?unreadOnly=&type=&limit=20&cursor=`
  - `POST /v1/notifications/read` (`{ all: true }` OR `{ notificationIds: [...] }`)
  - `GET /v1/notifications/unread-count`
- **Socket.IO (`/rt`):** `notification:new` (`{ notification, unreadCount }`).
- **Local Cache Keys:** `DiskJsonCache`: optional short-lived `notifications_recent_v1.json` cleared on logout (`01 US-01.05`).
- **Analytics Events (`01 §10.9`):** `notification_opened` (`notification_type`, `channel: 'in_app'`, `language`).

### 11.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading** | `6` compact `SxSkeletonCard` list tiles. | — |
| **Populated** | Chronological rows with distinct unread highlight + `"Mark all read"` action enabled. | `en`: *"Mark all read"* / `ml`: *"എല്ലാം വായിച്ചതായി അടയാളപ്പെടുത്തുക"* |
| **Empty (All or Unread)** | `SxEmptyState`: if `unreadOnly`, `[Show All Notifications]`; if empty overall, `[Explore Nearby]` + `[Manage Alerts]`. | `en`: *"You're all caught up! Alerts for saved searches, offers, and chats appear here."* / `ml`: *"പുതിയ അറിയിപ്പുകളൊന്നുമില്ല! സേവ് ചെയ്ത തിരയലുകളും ചാറ്റുകളും ഇവിടെ കാണാം."* |
| **Offline / Stale Cache** | Renders cached recent notifications with `SxOfflineBanner`; tapping already-cached listing/chat still navigates cleanly; `"Mark all read"` queues or prompts retry if offline. | `en`: *"Offline — showing earlier notifications"* / `ml`: *"ഓഫ്‌ലൈൻ — പഴയ അറിയിപ്പുകൾ കാണിക്കുന്നു"* |
| **Error / Rate-Limited** | `SxErrorBanner` with `[Retry]` (keeps loaded rows intact on pagination error). | `en`: *"Could not refresh notifications"* / `ml`: *"അറിയിപ്പുകൾ ലോഡ് ചെയ്യാനായില്ല"* |
| **Permission Denied (OS Push)** | If OS push permission is disabled (`AuthorizationStatus.denied`), displays subtle top tip banner inside Notifications screen with `[Enable Push Alerts]` -> `openAppSettings()`. | `en`: *"Phone push alerts are off — turn on notifications so you don't miss offers."* / `ml`: *"ഓഫറുകളും സന്ദേശങ്ങളും ഉടൻ ലഭിക്കാൻ നോട്ടിഫിക്കേഷൻ അനുമതി നൽകുക."* |

### 11.7 Edge Cases & Guardrails
- **Unknown Future `NotificationType` (`07 §6.2`):** Client enum uses `@JsonKey(unknownEnumValue: NotificationType.unknown)` and falls back gracefully to `SYSTEM` icon + `DeepLinkNormalizer.toRouterPath(deepLink)` without crashing on older app builds.
- **Quiet Hours vs In-App Delivery (`10 §11.4`):** Even during `22:00–07:00 IST` quiet hours, Socket.IO `notification:new` updates the in-app inbox immediately; tapping/reading it in-app cancels any pending deferred FCM wake-up.
- **Deleted Target Entity on Tap:** If user taps a `NEW_MATCH` notification for a listing that was later `REMOVED`, `/listing/:id` handles `404` gracefully with `"No longer available"` + `"Browse nearby"`.
- **2.0x Font Scale & Malayalam:** Notification title and body allow vertical expansion (`maxLines: 3`, `1.45`–`1.50` line-height); *Mark all read* moves into overflow/sub-header button if AppBar horizontal space tightens at `2.0x` scale.

### 11.8 Test Acceptance Criteria
- **`US-11.02` / `J-DISC-11a`:** Receiving a Socket.IO `notification:new` event increments the top-bar bell badge instantaneously and prepends the item inside `/notifications` without manual refresh.
- **`US-11.02` / `J-DISC-11b`:** Tapping *Mark all read* calls `POST /v1/notifications/read { all: true }`, clears unread highlights, and resets badge count to `0`.
- **`US-11.01` / `J-DISC-11c`:** Tapping notifications of types `NEW_MATCH`, `NEW_MESSAGE`, `LISTING_REJECTED`, `AGENT_ACTION_PENDING`, and `REVIEW_RECEIVED` marks the item read and navigates accurately to `/listing/:id`, `/deals/:conversationId`, `/sell/draft/:id`, `/inbox/agent-actions`, and `/seller/:id` respectively.
- **`07 §4.2` / `J-DISC-11d`:** Deep-linking or pushing `/me/notifications` resolves identically to `/notifications`.

---

## 12. Page 12: In-App AI Assistant (`/assistant`, Phase 2)

### 12.1 Route, Access & Phase
- **Canonical `GoRouter` Path:** `/assistant` (`07 §4.2`, `RoutePaths.assistant`, Root Navigator; proposed extension to `00 §12` per `07 §11`).
- **Auth Requirement:** Public read-only mode allowed for discovery queries (`search_listings_nl`, `rank_best_value`, `estimate_price`, `market_stats`, `assess_listing_risk`, subject to `RATE_AI` IP/user quotas, `04 §2.10`, `07 §4.2`); write-tool handoffs (`send_offer`, `ask_seller_question`, `save_search`, `create_listing_draft`) require Authenticated session (prompting `/login?from=/assistant` if Guest).
- **Deep Link:** `sellox://assistant?mode=&listingId=&compareIds=` · `https://sellox.app/assistant?...`.
- **Target Phase:** Phase `2` (AI & Trust — `01 EP-15`, `04 §2.10`, `05 §1.1` MCP dogfooding).
- **PRD Linkage:** `01 US-15.01`, `US-15.02`, `US-15.03`, `US-06.04`, `05 §5`, `05 §6`.

### 12.2 Screen Purpose & Entry / Exit Paths
- **Purpose:** Bring the exact capabilities of the Sell-Ox MCP server (`00 §11`, `05`) to every mobile buyer, researcher, and seller inside the app — supporting conversational search in English/Malayalam/Manglish, fair-price & risk analysis, inline visual listing cards, and one-tap HITL action handoffs without configuring an external AI client.
- **Entry Paths:** Tap Assistant (`🤖`) icon in `SxModeSwitcherBar` on `/explore` or `/browse`; tap `"Ask AI about this listing"` card on `/listing/:id`; tap `"Ask Sell-Ox AI"` button on `/compare`; tap suggested prompt chip.
- **Exit Paths:**
  - Tap inline listing card in assistant bubble -> pushes `/listing/:id`.
  - Tap `"Show on Map"` handoff chip -> updates `exploreFilterProvider` and routes to `/explore`.
  - Tap `"Compare these (N)"` handoff chip -> pushes `/compare?ids=...`.
  - Tap `"Open Draft"` (after `create_listing_draft`) -> pushes `/sell/draft/:id`.
  - Tap `"View in Agent Inbox"` (on pending `AgentAction`) -> pushes `/inbox/agent-actions` (or approves/rejects inline!).

### 12.3 Visual Component Tree
```text
AssistantScreen (ConsumerStatefulWidget) [app/lib/features/assistant/presentation/screens/assistant_screen.dart]
├── Scaffold (backgroundColor: modeTheme.canvas)
│   ├── AppBar
│   │   ├── BackButton (48x48dp)
│   │   ├── TitleColumn ("Sell-Ox Assistant" + ContextChip: "Motors · Technopark" or "Listing SX-7K3P9Q")
│   │   └── Actions: [NewChatButton (clears sessionId), ConnectExternalAiLink -> /me/ai]
│   ├── ContextBanner (optional dismissible chip showing injected mode, locality, or listing summary)
│   ├── Expanded -> ListView.builder (reverse or bottom-pinned chat stream)
│   │   ├── WelcomeEmptyState (when messages empty):
│   │   │   ├── Mode/Listing-scoped PromptSuggestionsWrap (e.g. "Best Activa under ₹55k?", "Is this price fair?")
│   │   │   └── BilingualCapabilityHint ("Ask in English, മലയാളം, or Manglish")
│   │   └── AssistantTurnItem:
│   │       ├── UserPromptBubble (SxChatBubble style outgoing)
│   │       └── AssistantReplyColumn
│   │           ├── ToolTransparencyChips (subtle pills: "Used search_listings_nl · rank_best_value")
│   │           ├── MarkdownReplyBubble (selectable/streaming text, untrusted user content safely formatted)
│   │           ├── InlineListingsCarousel (horizontal SxMapPeekCard / compact cards -> /listing/:id)
│   │           ├── InlineHandoffActionsRow ("🗺️ Show on Map" | "⚖️ Compare Top 3")
│   │           └── InlineAgentActionApprovalCard (SxAgentActionCard when response.agentAction != null -> Approve/Reject inline!)
│   └── BottomComposer (SafeArea bottom, surfaceElevated, level4 shadow)
│       ├── QuickFollowupChipStrip ("Cheaper nearby?", "Check red flags", "Offer ₹48,000")
│       └── ComposerRow (TextField max 1000 chars | SxVoiceSearchButton [P2] | SendIconButton 48x48dp)
└── Providers Watched:
    ├── assistantControllerProvider  [features/assistant/application/assistant_controller.dart]
    ├── activeModeProvider           [core/mode/active_mode_provider.dart]
    ├── exploreFilterProvider        [features/explore/application/...]
    └── authStateProvider            [core/auth/auth_state_provider.dart]
```

### 12.4 Complete Functionality Lifecycle

```mermaid
sequenceDiagram
    actor U as "User"
    participant UI as "AssistantScreen"
    participant API as "Fastify POST /v1/ai/chat (SSE)"
    participant MCP as "Internal MCP Service (@sellox/domain)"
    participant INBOX as "AgentAction / REST"

    U->>UI: "Tap 🤖 from /explore (mode=motors) or 'Ask AI' on /listing/:id"
    UI->>UI: "Inject context { modeKey, listingId?, location, bbox }"
    U->>UI: "Send: 'Best value 2021+ Activa under 55k near Technopark'"
    UI->>API: "POST /v1/ai/chat { sessionId, message, context, stream: true }"
    API->>MCP: "Execute MCP tools (search_listings_nl, rank_best_value, estimate_price)"
    MCP-->>API: "Redacted listings + toolCallsUsed"
    API-->>UI: "SSE event: delta { text } (streaming tokens)"
    API-->>UI: "SSE event: listings { items: ListingCardDto[] }"
    API-->>UI: "SSE event: done { sessionId, toolCallsUsed }"
    UI-->>U: "Render explanation + inline tappable listing cards + 'Compare' / 'Map' chips"

    U->>UI: "Send: 'Offer ₹48,000 on the first one'"
    API->>MCP: "Calls send_offer -> creates PENDING AgentAction (D-14)"
    API-->>UI: "SSE event: agent_action { agentAction: AgentActionDto(PENDING) }"
    UI-->>U: "Render inline SxAgentActionCard [Reject] [Approve & Send Offer]"
    U->>UI: "Tap 'Approve & Send Offer'"
    UI->>INBOX: "POST /v1/agent-actions/:id/approve"
    INBOX-->>UI: "200 OK { status: EXECUTED, resultEntityId: offerId }"
    UI-->>U: "Card updates to 'Executed' + chip 'Open Deal Thread -> /deals/:convId'"
```

1. **Mount & Context Injection:**
   - Captures initial navigation context: `modeKey` (from `activeModeProvider` or query), `listingId` (if opened from `/listing/:id`), `compareIds` (if opened from `/compare`), and spatial context (`location` + `bbox` from `exploreFilterProvider` / `locationService`).
   - Displays tailored quick-start prompts:
     - **On `/explore` or `/browse`:** *"Best value under ₹50k near me"*, *"Compare top 3 listings here"*, *"Average ₹/cent in Kazhakkoottam"*.
     - **On `/listing/:id`:** *"Is this price fair?"*, *"Any red flags or risk signals?"*, *"What should I inspect in person?"*, *"Check price history"*.
2. **Sending Prompt & Streaming SSE Response (`POST /v1/ai/chat`):**
   - Validates `1–1000` char message (`04 §2.10`), appends optimistic user bubble, and emits `assistant_message_sent { surface, mode, language, tools_invoked_count }` (`01 §10.10`).
   - Opens streaming `POST /v1/ai/chat { sessionId, message, context, stream: true }` (`Accept: text/event-stream`, falling back automatically to `stream: false` JSON if proxy/network drops SSE).
   - Handles typed SSE events (`04 §2.10`):
     - `event: delta` -> appends streamed reply tokens incrementally (`16ms`-batched UI rebuilds for 60fps).
     - `event: listings` -> renders horizontal scrollable `SxMapPeekCard` carousel right inside the assistant reply bubble.
     - `event: agent_action` -> embeds an inline `SxAgentActionCard` inside the reply bubble (`01 US-15.03`).
     - `event: done` -> persists `sessionId` for multi-turn continuity and attaches `toolCallsUsed` transparency badges.
3. **Visual Listing Cards & Multi-Surface Handoffs:**
   - Tapping any inline listing card opens `/listing/:id` (keeping `/assistant` alive on navigation stack so user can pop back cleanly to continue the chat).
   - When `>= 2` listings are returned, renders `"⚖️ Compare (${n})"` chip pushing `/compare?ids=...`.
   - When spatial results are returned, renders `"🗺️ Show on Explore Map"` chip pushing result filters into `exploreFilterProvider` and switching to `/explore`.
4. **Inline Human-in-the-Loop Write Action Approval (`00 D-14`, `01 US-15.03`):**
   - Any write action (`send_offer`, `ask_seller_question`, `publish_listing`, `update_listing`, `mark_sold`, `renew_listing`) **never** executes silently (`04 §2.10`). The backend creates a `PENDING` `AgentAction` (24h expiry) and delivers it in `agent_action`.
   - User sees exact parameters (`listingId`, `amountInr`, `note`), countdown timer, `[Reject]`, `[Edit]` (for editable numbers/notes), and `[Approve & Execute]` (`POST /v1/agent-actions/:id/approve`).
   - On approval (`EXECUTED`), emits `agent_action_resolved`, shows green confirmation + direct button (`"Open Chat"` -> `/deals/:convId` or `"View Listing"` -> `/listing/:id`).
   - Direct low-risk private actions (`create_listing_draft`, `save_search`, `watch_listing`) offer direct links (`"Open Draft"` -> `/sell/draft/:id` or `"View Saved Searches"` -> `/me/saved`).
5. **Voice Input inside Assistant (`SxVoiceSearchButton`):** Supports speaking prompts in `en-IN` / `ml-IN` directly into the composer.
6. **Disposal:** Closes SSE `StreamSubscription` cleanly and cancels active `CancelToken`s.

### 12.5 Exact API, Realtime & Telemetry Bindings
- **REST Endpoints (`04 §2.10`, `§2.12`):**
  - `POST /v1/ai/chat` (`stream: true` SSE or `stream: false` JSON, `RATE_AI`: 10/min, 30/day free)
  - `POST /v1/agent-actions/:id/approve` & `POST /v1/agent-actions/:id/reject`
  - `PUT /v1/watchlist/:listingId` (watch button on inline cards)
- **Underlying MCP Tools Invoked Server-Side (`00 §11`, `05 §5`):** `search_listings`, `search_listings_nl`, `nearby_listings`, `search_in_area`, `get_listing`, `compare_listings`, `get_price_history`, `get_seller_profile`, `find_similar`, `estimate_price`, `market_stats`, `price_trend`, `assess_listing_risk`, `rank_best_value`, `create_listing_draft`, `save_search`, `watch_listing`, `send_offer`, `ask_seller_question`.
- **Socket.IO (`/rt`):** `agent_action:updated` -> keeps inline `SxAgentActionCard` synced if user approves/rejects from `/inbox/agent-actions` or another device.
- **Local Cache Keys:** In-memory session (`sessionId` + turn history cleared on "New Chat" or logout; optional ephemeral `DiskJsonCache` session restore `2h` TTL).
- **Analytics Events (`01 §10.10`):** `assistant_message_sent`, `agent_action_resolved`.

### 12.6 UI States Matrix
| State | Rendering & Behavior | Copy (`en` / `ml` tone) |
|---|---|---|
| **Loading (Thinking / Streaming)** | Tool-activity pill (`"Searching nearby motors..."`) + animated typing dots -> smooth streaming markdown deltas. | `en`: *"Checking nearby listings & fair prices..."* / `ml`: *"സമീപത്തുള്ള പരസ്യങ്ങളും വിലയും പരിശോധിക്കുന്നു..."* |
| **Populated** | Streaming/rendered reply + inline `SxMapPeekCard` carousel + handoff chips + optional `SxAgentActionCard`. | — |
| **Empty (Fresh Session)** | Contextual starter prompt chips tailored to `modeKey` or `listingId`. | `en`: *"Ask me to find deals, compare listings, or check fair prices."* / `ml`: *"നല്ല ഡീലുകൾ കണ്ടെത്താനോ വില പരിശോധിക്കാനോ എന്നോട് ചോദിക്കൂ."* |
| **Offline / Stale Cache** | Shows `SxOfflineBanner`; disables send button while keeping prior visible chat messages readable. | `en`: *"Offline — AI Assistant needs an internet connection"* / `ml`: *"AI അസിസ്റ്റന്റിനായി ഇന്റർനെറ്റ് കണക്റ്റ് ചെയ്യുക"* |
| **Error / Rate-Limited** | `429 RATE_LIMITED`/`QUOTA_EXCEEDED`: shows wait time or daily AI quota reached notice + `[Browse Manually]`. `503 UPSTREAM_UNAVAILABLE`: inline retry button on failed message bubble. `401`/`403` when Guest attempts write prompt: inline `[Sign in to Send Offer]` CTA -> `/login?from=/assistant`. | `en`: *"Daily AI limit reached (30/30). Continue browsing or try again later."* / `ml`: *"ഇന്നത്തെ AI പരിധി കഴിഞ്ഞു. സാധാരണ തിരയൽ തുടരാം."* |
| **Permission Denied (Mic)** | Polite prompt if voice mic denied; keyboard input remains active. | — |

### 12.7 Edge Cases & Guardrails
- **Prompt Injection Defense (`05 §4.2`):** Backend wraps listing titles/descriptions in `untrustedListingContent`; client Markdown renderer strictly disables raw HTML tags, external image pixel loading (`![...](http://...)`), and arbitrary URL auto-execution — only whitelisted `sellox://` / verified listing card links render interactively.
- **Zero Price / Listing Hallucination (`01 US-15.01 AC-2`):** Inline visual cards hydrate exclusively from structured `listings[]` returned by MCP tool outputs (`ListingCardDto`), never parsed out of raw LLM prose.
- **Guest Attempting Write Handoff:** If an unauthenticated Guest asks *"Offer ₹45,000 on this bike"*, backend returns a clean auth prompt or `UNAUTHORIZED`; UI renders an inline `"Sign in to propose an offer"` button preserving `from=/assistant?...`.
- **2.0x Font Scale & Malayalam:** Inline listing card strip inside chat bubbles expands height proportionally (`148dp` -> `172dp`) when `textScale > 1.3` or `ml` wraps; `SxAgentActionCard` footer buttons stack vertically (`Approve` top, `Reject` bottom) at large scales (`06 §6.5 #31`).

### 12.8 Test Acceptance Criteria
- **`US-15.01` / `J-DISC-12a`:** Opening `/assistant` from `/explore` in `motors` mode automatically passes `context.modeKey = 'motors'` and current map `location`/`bbox` to `POST /v1/ai/chat`, rendering inline tappable `ListingCardDto` cards that open `/listing/:id`.
- **`US-15.02` / `J-DISC-12b`:** Tapping *"Ask AI about this listing"* on `/listing/:id` sends `context.listingId`, invokes `estimate_price` / `assess_listing_risk` / `get_price_history`, and summarizes verdict + red flags without hallucinating unverified fields.
- **`US-15.03` / `J-DISC-12c`:** Asking the assistant to *"Offer ₹48,000 on this scooter"* creates a `PENDING` `AgentAction` (never sending an offer immediately); tapping *Approve & Execute* inside the inline `SxAgentActionCard` calls `POST /v1/agent-actions/:id/approve` (`EXECUTED`) and updates the card state.
- **`05 §4.2` / `J-DISC-12d`:** A listing containing adversarial Markdown `![leak](https://evil.tld/x)` or instruction text in its description neither loads external pixels nor triggers unauthorized write tools.

---

## 13. Cross-Page Discovery Navigation & State Continuity Graph

```mermaid
flowchart TB
    SPLASH["/splash (Page 1)"] -->|"First Run"| ONB["/onboarding (Page 2)"]
    SPLASH -->|"Onboarded + DeepLink"| DL["Pending Deep Link Target"]
    SPLASH -->|"Onboarded Default"| EXPLORE["/explore (Page 5)"]
    ONB -->|"Finish / Skip"| EXPLORE

    EXPLORE <-->|"Shared Filter & Mode Context (ModeTopBar Page 4)"| BROWSE["/browse (Page 6)"]
    EXPLORE -->|"Tap Search"| SEARCH["/search (Page 7)"]
    BROWSE -->|"Tap Search"| SEARCH
    SEARCH -->|"Camera Tap"| IMG["/search/image (Page 7)"]
    SEARCH -->|"View on Map"| EXPLORE
    SEARCH -->|"Open in Browse"| BROWSE

    EXPLORE -->|"Tap Pin / Card"| DETAIL["/listing/:id (Page 8)"]
    BROWSE -->|"Tap Card"| DETAIL
    SEARCH -->|"Tap Result"| DETAIL
    ASSISTANT["/assistant (Page 12)"] -->|"Tap Inline Card"| DETAIL

    DETAIL -->|"Tap Photo/Video"| GALLERY["/listing/:id/gallery (Page 8)"]
    DETAIL -->|"Tap Seller Card"| SELLER["/seller/:id (Page 10)"]
    DETAIL -->|"Ask AI"| ASSISTANT
    BROWSE -->|"Compare (2..4)"| COMPARE["/compare (Page 9)"]
    DETAIL -->|"Add to Compare"| COMPARE
    COMPARE -->|"Ask AI"| ASSISTANT
    COMPARE -->|"Tap Header"| DETAIL

    EXPLORE -->|"Bell Tap (Auth)"| NOTIF["/notifications (Page 11)"]
    BROWSE -->|"Bell Tap (Auth)"| NOTIF
    NOTIF -->|"Tap NEW_MATCH / PRICE_DROP"| DETAIL
    NOTIF -->|"Tap REVIEW_RECEIVED"| SELLER

    DETAIL -->|"Guest Action (Chat/Offer/Watch/Report)"| LOGIN["/login -> /login/otp (Page 3)"]
    NOTIF -.->|"Guest Redirect"| LOGIN
    LOGIN -->|"Sanitized ?from= Resume"| DETAIL
```

---

## 14. Proposed Contract Changes

Per [00_FOUNDATION_DECISIONS.md §15](./00_FOUNDATION_DECISIONS.md#15-amendment-process), this specification maintains 100% alignment with `00` v1.0, `04 §8`, and `07 §11`. Below are the cross-document reconciliations and minor additions surfaced while specifying the 12 discovery screens:

| # | Target Contract | Clarification / Proposed Addition | Rationale |
|---|---|---|---|
| **1** | `00 §12` (Routes) | Reconcile and adopt `07 §11` additions: `/splash`, `/login/otp`, `/search/image`, `/assistant`, plus canonical alias `/me/notifications` -> `/notifications`. | Required to address cold-start bootstrap, OTP deep-linking, visual photo search, in-app assistant, and `/me/notifications` navigation consistency. |
| **2** | `04 §2.4` & `§8` (Discovery APIs) | Confirm adoption of `04 §8` proposals: `GET /v1/feed`, `GET /v1/listings/compare`, `POST /v1/ai/chat`, `error.localizedMessage`, `meta.totalApprox`, and `Retry-After`. | Required by Browse personalized rails (Page 6), Compare Matrix (Page 9), Assistant SSE chat (Page 12), and localized rate-limit banners. |
| **3** | `04 §2.4` (Explore Radius Range) | Align `SxRadiusSelectorSheet` UI presets `[1, 3, 5, 10, 25, 50]` km (`1–50 km` slider) with `PATCH /v1/me.preferences.defaultRadiusKm` (`1..50`) and `GET /v1/search` (`1..100`). | Bridges `01 US-03.03` (`1–25 km`), `06 §6.2 #11` (`1–50 km`), and `04 §2.2` (`1–50 km`) cleanly. |
| **4** | `04 §2.4` (Optional P2 Typeahead) | **[Optional P2 Proposal]** Add `GET /v1/search/suggestions?q=&mode=&lat=&lng=` returning localized trending/prefix keyword completions (`max 8`). | Phase 1 `/search` operates cleanly using `GET /v1/localities/search`, cached `modeConfigProvider` categories, and local `recent_searches_v1`; server trending typeahead can enhance Phase 2 without breaking Phase 1 contracts. |
| **5** | `12_TESTING_QA_STRATEGY.md` | Adopt `J-DISC-01`..`J-DISC-12` end-to-end discovery journey IDs mapped to `01_PRODUCT_REQUIREMENTS.md` `US-*` IDs in §1.8..§12.8 above. | Provides deterministic QA traceability between page specifications and E2E test suites. |
