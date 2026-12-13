# 07 — Flutter App Technical Architecture (`app/`)

> **Title:** Sell-Ox — Flutter Mobile Client Technical Architecture Specification  
> **Status:** Baseline v1.0  
> **Date:** 2026-12-13  
> **Package / App IDs:** `sellox` · `app.sellox.android` / `app.sellox.ios` (`00` §12, pending store confirmation)  
> **Audience:** Flutter implementing agents, API/contracts engineers, QA & release engineering  
> **Related Docs:** [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) (canonical contract — wins on any conflict) · [01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md) · [02_SYSTEM_ARCHITECTURE.md](./02_SYSTEM_ARCHITECTURE.md) · [04_BACKEND_API_SPEC.md](./04_BACKEND_API_SPEC.md) · [INITIAL_PLAN.md](./INITIAL_PLAN.md)

> [!IMPORTANT]
> Sell-Ox (`app/`) is a **greenfield** Flutter codebase built strictly on the canonical **Riverpod 2 (`riverpod_annotation` codegen) + `go_router` + `dio` + `freezed` + `flutter_map`** architecture (`00` D-09, `02` ADR-006). Do **not** port legacy `teritory` singletons (`TeritoryApiService.instance`), `package:http`, or hardcoded mode enums into `app/`.

---

## Table of Contents

1. [Flutter SDK, Toolchain & Pinned `pubspec.yaml` Dependencies](#1-flutter-sdk-toolchain--pinned-pubspecyaml-dependencies)
2. [Feature-First Directory Tree (`app/lib/`) & Dependency Rules](#2-feature-first-directory-tree-applib--dependency-rules)
3. [Mode Engine & Global App State Architecture](#3-mode-engine--global-app-state-architecture)
4. [Routing (`go_router`), Shell Navigation & Deep Links](#4-routing-go_router-shell-navigation--deep-links)
5. [Networking (`Dio`), Auth Token Lifecycle, Idempotency & S3 Presigned Upload](#5-networking-dio-auth-token-lifecycle-idempotency--s3-presigned-upload)
6. [Contract Codegen & OpenAPI Drift Protection](#6-contract-codegen--openapi-drift-protection)
7. [Schema-Driven Dynamic Form & Facet Engine](#7-schema-driven-dynamic-form--facet-engine)
8. [`flutter_map` High-Performance Map Architecture](#8-flutter_map-high-performance-map-architecture)
9. [Realtime (`Socket.IO /rt`), Offline Cache & Push Notifications (`FCM`)](#9-realtime-socketior-rt-offline-cache--push-notifications-fcm)
10. [Localization (`ARB` `en` + `ml`), Flavors, Testing & Build Configuration](#10-localization-arb-en--ml-flavors-testing--build-configuration)
11. [Proposed Contract Changes](#11-proposed-contract-changes)

---

### High-Level Client Architecture

```mermaid
flowchart TB
    subgraph UI["Presentation Layer (ConsumerWidget / GoRouter Screens)"]
        SHELL["AppShell (ModeTopBar + StatefulShellRoute 5 Tabs)"]
        MAP_UI["ExploreMapScreen + SxMapPeekCarousel"]
        SELL_UI["SellWizardScreen + SxSchemaFormField + BoundaryDrawer"]
        DEAL_UI["DealsInbox + ChatThreadScreen + OfferTimeline"]
    end

    subgraph STATE["Application Layer (Riverpod 2 @riverpod Notifiers)"]
        MODE_P["activeModeProvider · modeConfigProvider · modeThemeProvider"]
        AUTH_P["authStateProvider · bootstrapProvider"]
        FORM_P["DynamicFormController · SellDraftController"]
        MAP_P["ExploreMapController · ExploreFilterNotifier"]
        RT_P["RealtimeController · UnreadBadgeNotifier"]
    end

    subgraph INFRA["Core Infrastructure & Repositories"]
        DIO["Dio Pipeline (7 Interceptors + Queued 401 Refresh)"]
        S3["PresignedUploadManager (Compress + Concurrency 2)"]
        SOCK["SocketService (/rt + Catch-Up Sync)"]
        STORE["SecureStorage (Tokens) + DiskJsonCache + DraftStore"]
        FCM["PushRouter (FCM + Local Notifications)"]
        LOC["LocationService (While-In-Use GPS)"]
    end

    UI --> STATE
    STATE --> INFRA
    DIO -->|"HTTPS /v1/*"| API["Sell-Ox API (Fastify 5)"]
    S3 -->|"Presigned PUT"| R2["Cloudflare R2 / MinIO"]
    SOCK -->|"WSS /rt"| API
    FCM -->|"FCM HTTP v1"| API
```

---

## 1. Flutter SDK, Toolchain & Pinned `pubspec.yaml` Dependencies

### 1.1 SDK Floor & Verified Local Toolchain

| Requirement | Specification | Notes |
|---|---|---|
| **Flutter SDK floor** | `>=3.27.0` (`stable` channel) | Guarantees Impeller default stability, `--dart-define-from-file` parity, and `flutter gen-l10n` `synthetic-package: false`. |
| **Dart SDK constraint** | `>=3.6.0 <4.0.0` | Supports digit separators, workspace-ready pub features, records, sealed classes, and exhaustive pattern matching. |
| **Verified host toolchain** | **Flutter `3.41.5` (`stable`) · Dart `3.11.3`** | Verified on local build host; CI pins exact Flutter stable channel via `.fvmrc` / GitHub Actions `subosito/flutter-action`. |
| **Target Platforms** | Android `minSdk 24` (`targetSdk 35`) · iOS `14.0+` | Matches split-ABI release bundle budget (`<= 25 MB` MVP Android, `<= 35 MB` iOS per `01` §9.3). |

### 1.2 Canonical `app/pubspec.yaml` Dependencies & Rationale

> **Codegen & Build Rule:** All generated files (`*.g.dart`, `*.freezed.dart`) are committed or regenerated deterministically in CI; `analysis_options.yaml` enables `flutter_lints`, `custom_lint`, `riverpod_lint`, `strict-casts: true`, `strict-inference: true`, and `strict-raw-types: true`.

| Package | Pinned Range | Role | Why Selected |
|---|---|---|---|
| `flutter_riverpod` | `^2.6.1` | State management | Canonical Riverpod 2 runtime (`00` D-09); testable via `ProviderContainer` with zero `BuildContext` coupling. |
| `riverpod_annotation` | `^2.6.1` | Provider codegen annotations | Eliminates manual `StateNotifierProvider` boilerplate; enforces `.autoDispose` / `keepAlive` explicitly. |
| `go_router` | `^15.1.3` | Declarative routing | `StatefulShellRoute.indexedStack` for 5 persistent tabs + route guards + `sellox://` / App Link deep linking. |
| `dio` | `^5.10.0` | HTTP client | `QueuedInterceptor` for single-flight 401 refresh, `CancelToken` for map pan aborts, upload `onSendProgress`. |
| `freezed_annotation` | `^2.4.4` | Immutable models & unions | Sealed failure/state unions + structural equality (`==`, `copyWith`) for DTOs and Riverpod states. |
| `json_annotation` | `^4.9.0` | JSON serialization metadata | `@JsonValue('UPPER_CASE')` enum mapping (`00` §5) and unknown-field-tolerant DTO deserialization. |
| `flutter_map` | `^8.3.2` | Map canvas & layers | Zero Google Maps SDK lock-in (`00` D-16); native `PolygonLayer`, `PolylineLayer`, `CircleLayer`, custom widgets. |
| `latlong2` | `^0.10.1` | Geodesic coordinates | Canonical `LatLng` value type used by `flutter_map` and on-device spherical area/distance math. |
| `flutter_map_marker_cluster` | `^8.2.0` | High-zoom micro-clustering | De-conflicts co-located apartment/building pins at zoom `>= 14` on top of server PostGIS clusters (`*`). |
| `flutter_secure_storage` | `^11.2.0` | Encrypted credential store | Stores access JWT, rotating refresh token (`00` D-20), and `deviceId` in Android Keystore / iOS Keychain. |
| `shared_preferences` | `^2.5.6` | Lightweight user prefs | Persists active mode, locale (`en`/`ml`), onboarding flag, recent searches, and theme preference. |
| `path_provider` | `^2.1.5` | Sandbox directories | Locates `ApplicationSupportDirectory` for SWR JSON disk caches, map tiles, and offline Sell drafts. |
| `flutter_cache_manager` | `^3.5.0` | Disk cache engine | Backs `CachedNetworkImage` and custom bounded disk `TileProvider` for offline map tile resilience. |
| `cached_network_image` | `^3.4.1` | CDN image caching | Bounded memory/disk caching for WebP variants (`thumb_320`, `card_720`, `full_1440`) with `memCacheWidth`. |
| `image_picker` | `^1.2.4` | Camera & gallery capture | Distinguishes camera (`takenInApp: true`) vs gallery (`takenInApp: false`) for trust badges (`01` §3). |
| `flutter_image_compress` | `^2.4.0` | Native image compression | Offloads JPEG/WebP resize (`<= 2048px`) and iOS HEIC -> JPEG normalization before R2 presigned PUT. |
| `geolocator` | `^14.1.2` | Foreground GPS fix | `whileInUse` single-fix acquisition for Explore center and Sell pin placement (`01` §9.4 zero background GPS). |
| `firebase_core` | `^3.12.1` | Firebase initialization | Required bootstrap for FCM push messaging on Android and iOS. |
| `firebase_messaging` | `^15.2.4` | Push notifications (FCM) | Delivers foreground/background/terminated push notifications with `sellox://` deep links (`04` §6). |
| `flutter_local_notifications` | `^18.0.1` | Foreground banners & channels | Creates Android channels (`messages`, `deals`, `alerts`, `agent_actions`, `safety`, `account`) and shows banners. |
| `google_sign_in` | `^6.2.2` | Google OAuth ID token | Obtains Google `idToken` (`serverClientId`) submitted to `POST /v1/auth/google` (`00` D-01). |
| `share_plus` | `^10.1.4` | Native OS share sheet | Shares listing URLs (`https://sellox.app/listing/SX-...`) and safety trip links. |
| `url_launcher` | `^6.3.3` | External intents | Opens `tel:` masked call bridge numbers (`04` §2.7), external maps navigation, and KYC / support links. |
| `intl` | `any` | Formatting & ICU messages | `en_IN` INR currency grouping (`₹1,20,000`), compact formatting, and `Asia/Kolkata` date/time display. |
| `flutter_localizations` | `sdk: flutter` | Material/Cupertino i18n | Provides `en` and `ml` (Malayalam) Flutter widget localization delegates (`00` D-24). |
| `shimmer` | `^3.0.0` | Skeleton loading UI | Smooth 60 fps placeholder skeletons during initial feed/detail fetches (`01` §8). |
| `blurhash_dart` | `^1.2.1` | Instant image placeholders | Decodes server `ListingMediaDto.blurHash` (`04` §3.4) into crisp placeholder pixels before CDN WebP arrives. |
| `socket_io_client` | `^3.1.6` | Realtime transport (`/rt`) | Connects to Fastify Socket.IO `/rt` namespace with JWT handshake auth (`00` §9, `04` §4). |
| `connectivity_plus` | `^7.0.0` | Network state observer | Drives offline banner, Sell draft auto-sync flush, and Socket.IO reconnect triggers. |
| `uuid` | `^4.6.0` | UUID v4 generation | Generates `X-Request-Id`, `Idempotency-Key`, and optimistic chat `clientTempId`. |
| `sentry_flutter` | `^8.14.0` | Crash & error reporting | Reports unhandled client exceptions tagged with `requestId` and `modeKey` (`00` §13, `02` §6.5). |

> `(*)` **Version Guard Note for `flutter_map_marker_cluster`:** During Phase 0 `pub get`, if `flutter_map_marker_cluster` lags behind `flutter_map: ^8.3.2`, use the pure-Dart screen-space grid declutterer already built into `core/location/pin_collision_filter.dart` (described in §8.3) with zero visual regression.

**Dev Dependencies (`dev_dependencies`):**

| Package | Role |
|---|---|
| `flutter_test` (`sdk: flutter`) | Unit, provider, widget, and golden tests. |
| `integration_test` (`sdk: flutter`) | On-device/emulator E2E runner harness. |
| `build_runner` (`^2.4.15`) | Executes `freezed`, `json_serializable`, and `riverpod_generator`. |
| `riverpod_generator` (`^2.6.3`) | Generates `*.g.dart` providers from `@riverpod` functions and classes. |
| `freezed` (`^2.5.8`) | Generates immutable union/data classes and `copyWith` / `==`. |
| `json_serializable` (`^6.9.4`) | Generates performant `fromJson` / `toJson` methods. |
| `custom_lint` (`^0.7.5`) + `riverpod_lint` (`^2.6.3`) | Enforces Riverpod dependency, disposal, and anti-pattern checks in IDE and CI. |
| `flutter_lints` (`^6.0.0`) | Standard strict Dart/Flutter lint baseline. |
| `mocktail` (`^1.0.4`) | Null-safe mocking without extra codegen for repository and interceptor unit tests. |
| `patrol` (`^3.15.0`) | Native OS permission dialog automation (GPS, Camera, Notifications) in E2E flows. |

<details>
<summary>Complete canonical <code>app/pubspec.yaml</code> template</summary>

```yaml
name: sellox
description: "Sell-Ox — Map-first, AI-native hyperlocal marketplace."
publish_to: "none"
version: 1.0.0+1

environment:
  sdk: ">=3.6.0 <4.0.0"
  flutter: ">=3.27.0"

dependencies:
  flutter:
    sdk: flutter
  flutter_localizations:
    sdk: flutter
  intl: any

  # State & Routing
  flutter_riverpod: ^2.6.1
  riverpod_annotation: ^2.6.1
  go_router: ^15.1.3

  # Networking & Models
  dio: ^5.10.0
  connectivity_plus: ^7.0.0
  freezed_annotation: ^2.4.4
  json_annotation: ^4.9.0
  uuid: ^4.6.0

  # Maps & Geo
  flutter_map: ^8.3.2
  flutter_map_marker_cluster: ^8.2.0
  latlong2: ^0.10.1
  geolocator: ^14.1.2

  # Realtime & Push
  socket_io_client: ^3.1.6
  firebase_core: ^3.12.1
  firebase_messaging: ^15.2.4
  flutter_local_notifications: ^18.0.1

  # Storage & Media
  flutter_secure_storage: ^11.2.0
  shared_preferences: ^2.5.6
  path_provider: ^2.1.5
  flutter_cache_manager: ^3.5.0
  cached_network_image: ^3.4.1
  image_picker: ^1.2.4
  flutter_image_compress: ^2.4.0
  blurhash_dart: ^1.2.1
  shimmer: ^3.0.0

  # Auth, Platform & Telemetry
  google_sign_in: ^6.2.2
  share_plus: ^10.1.4
  url_launcher: ^6.3.3
  sentry_flutter: ^8.14.0

dev_dependencies:
  flutter_test:
    sdk: flutter
  integration_test:
    sdk: flutter
  build_runner: ^2.4.15
  riverpod_generator: ^2.6.3
  freezed: ^2.5.8
  json_serializable: ^6.9.4
  custom_lint: ^0.7.5
  riverpod_lint: ^2.6.3
  flutter_lints: ^6.0.0
  mocktail: ^1.0.4
  patrol: ^3.15.0

flutter:
  uses-material-design: true
  generate: true
  assets:
    - assets/images/
    - assets/seed/modes_bootstrap.json
  fonts:
    - family: PlusJakartaSans
      fonts:
        - asset: assets/fonts/PlusJakartaSans-Regular.ttf
          weight: 400
        - asset: assets/fonts/PlusJakartaSans-Medium.ttf
          weight: 500
        - asset: assets/fonts/PlusJakartaSans-SemiBold.ttf
          weight: 600
        - asset: assets/fonts/PlusJakartaSans-Bold.ttf
          weight: 700
    - family: NotoSansMalayalam
      fonts:
        - asset: assets/fonts/NotoSansMalayalam-Regular.ttf
          weight: 400
        - asset: assets/fonts/NotoSansMalayalam-Medium.ttf
          weight: 500
        - asset: assets/fonts/NotoSansMalayalam-SemiBold.ttf
          weight: 600
        - asset: assets/fonts/NotoSansMalayalam-Bold.ttf
          weight: 700
```

</details>

---

## 2. Feature-First Directory Tree (`app/lib/`) & Dependency Rules

All top-level directories strictly follow `00` §12 (`core/{api,auth,config,mode,theme,router,location,realtime,storage,l10n,widgets,utils}` and `features/*`). Code-generated DTOs live under `core/api/generated/` (`02` §3) and are re-exported cleanly via `core/api/models/` (`04` §7.1).

```text
app/lib/
├── main.dart                                 # Flavor bootstrap, Sentry, ProviderScope overrides
├── app.dart                                  # MaterialApp.router + AnimatedTheme + locale binding
├── core/
│   ├── api/
│   │   ├── dio_providers.dart                # apiDioProvider (7 interceptors) + storageDioProvider
│   │   ├── endpoints.dart                    # Canonical /v1/* route builders
│   │   ├── app_failure.dart                  # Sealed AppFailure union mapping 00 §8 ErrorCode
│   │   ├── interceptors/
│   │   │   ├── request_id_interceptor.dart
│   │   │   ├── locale_platform_interceptor.dart
│   │   │   ├── auth_bearer_interceptor.dart
│   │   │   ├── queued_token_refresh_interceptor.dart
│   │   │   ├── idempotency_key_interceptor.dart
│   │   │   ├── api_error_mapper_interceptor.dart
│   │   │   └── retry_interceptor.dart
│   │   ├── upload/
│   │   │   └── presigned_upload_manager.dart # Image compression + concurrency-2 R2 PUT + confirm
│   │   ├── models/                           # Hand-authored envelopes (ApiResponse, PaginatedList) + barrel exports
│   │   └── generated/                        # Output of @sellox/contracts OpenAPI -> Dart codegen
│   │       ├── enums.dart                    # Canonical 00 §5 enums (@JsonValue + unknown fallback)
│   │       └── models/                       # Freezed + json_serializable DTOs
│   ├── auth/
│   │   ├── auth_state.dart                   # AuthStatus sealed union (restoring | guest | authenticated | suspended)
│   │   ├── auth_state_provider.dart          # Single-flight token refresh & session lifecycle notifier
│   │   └── token_vault.dart                  # FlutterSecureStorage wrapper (no SharedPreferences fallback)
│   ├── config/
│   │   ├── app_env.dart                      # --dart-define-from-file bindings (00 §13)
│   │   └── bootstrap_provider.dart           # /v1/meta/version + forceUpdate + feature flags
│   ├── mode/
│   │   ├── mode_key.dart                     # Known MVP + Phase 3 ModeKey constants & unknown fallback
│   │   ├── active_mode_provider.dart         # Persisted activeModeProvider + URL query sync
│   │   ├── mode_config_provider.dart         # SWR + ETag /v1/modes + /v1/categories cache
│   │   └── category_schema_provider.dart     # Per-category CategorySchemaDto family provider
│   ├── theme/
│   │   ├── sellox_colors.dart                # Base light/dark neutral surfaces & price verdict colors
│   │   ├── sellox_typography.dart            # PlusJakartaSans + NotoSansMalayalam dual-script text theme
│   │   ├── sellox_mode_theme_extension.dart  # ThemeExtension<SellOxModeThemeExtension>
│   │   └── mode_theme_provider.dart          # Derives light/dark ThemeData from activeMode + modeConfig
│   ├── router/
│   │   ├── app_router.dart                   # GoRouter + StatefulShellRoute (5 tabs) + guards
│   │   ├── deep_link_normalizer.dart         # Normalizes sellox://host/path & https://sellox.app/path
│   │   └── route_paths.dart                  # Typed route constants & path helpers
│   ├── location/
│   │   ├── location_service.dart             # Geolocator whileInUse single-fix + permission state
│   │   ├── geo_math.dart                     # Ramer-Douglas-Peucker, self-intersection, spherical area (cents/sqft)
│   │   ├── pin_collision_filter.dart         # Screen-space price-pill declutter helper
│   │   └── cached_tile_provider.dart         # Bounded LRU disk TileProvider for flutter_map
│   ├── realtime/
│   │   ├── socket_service.dart               # Socket.IO /rt client + typed event streams
│   │   ├── realtime_controller.dart          # Lifecycle binding to authState + AppLifecycle + catch-up
│   │   └── push_router.dart                  # FCM + flutter_local_notifications + cold-start deep links
│   ├── storage/
│   │   ├── disk_json_cache.dart              # Atomic ETag + timestamped JSON cache in AppSupportDir
│   │   └── prefs_provider.dart               # Typed SharedPreferences provider
│   ├── l10n/
│   │   ├── l10n.yaml                         # synthetic-package: false -> generated/
│   │   ├── locale_provider.dart              # Runtime en|ml state + PATCH /v1/me sync
│   │   ├── arb/
│   │   │   ├── app_en.arb
│   │   │   └── app_ml.arb
│   │   └── generated/                        # AppLocalizations generated files
│   ├── widgets/
│   │   ├── mode_top_bar.dart                 # Top bar logo + active mode pill + search/AI/bell
│   │   ├── mode_selector_sheet.dart          # Grid/list mode picker driven by modeConfigProvider
│   │   ├── sx_bottom_nav.dart                # Mode-tinted 5-tab bar (Explore, Browse, +Sell, Deals, Me)
│   │   ├── sx_listing_card.dart              # Schema-driven 3-slot card (grid/list/carousel variants)
│   │   ├── sx_fair_price_badge.dart          # Color + icon verdict badge (GOOD/FAIR/HIGH)
│   │   ├── sx_schema_form_field.dart         # Schema-driven dynamic form field widget
│   │   ├── sx_facet_filter_sheet.dart        # Schema-driven filter modal sheet
│   │   ├── sx_blurhash_image.dart            # BlurHash placeholder + CachedNetworkImage wrapper
│   │   └── sx_offline_banner.dart            # Non-blocking connectivity / stale-cache bar
│   └── utils/
│       ├── inr_formatter.dart                # en_IN grouping & short ₹54k / ₹4.2L / ₹1.5Cr formatting
│       ├── ist_date_formatter.dart           # UTC -> Asia/Kolkata relative & calendar display
│       └── throttle_debounce.dart            # Timer-based debounce/throttle utilities
└── features/
    ├── auth/                                 # /login, /login/otp (phone OTP + Google Sign-In)
    ├── onboarding/                           # /onboarding (language, GPS rationale, mode interests)
    ├── explore/                              # /explore (Map home, clusters, carousel, lasso, heatmap)
    ├── browse/                               # /browse (Feed rails, schema facets, sort, grid/list)
    ├── search/                               # /search, /search/image (NL chips, voice, visual search)
    ├── listing/                              # /listing/:id, /listing/:id/gallery (spec table, Q&A, insight)
    ├── compare/                              # /compare (2-4 item tray & spec diff table)
    ├── sell/                                 # /sell, /sell/draft/:id (AI draft, schema steps, boundary drawer)
    ├── deals/                                # /deals, /deals/:conversationId (chat, offers, visits, safe spots)
    ├── agent_actions/                        # /inbox/agent-actions (HITL MCP approval inbox)
    ├── assistant/                            # /assistant (in-app Sell-Ox AI chat via POST /v1/ai/chat)
    ├── me/                                   # /me, /me/listings (profile, seller dashboard, analytics)
    ├── saved/                                # /me/saved (watchlist price-drops + saved search polygon cards)
    ├── alerts/                               # /me/alerts (per-search frequency, quiet hours)
    ├── ai_connect/                           # /me/ai (PAT manager, client configs, MCP audit activity)
    ├── verification/                         # /me/verification (phone, email OTP, Phase 3 Govt ID KYC)
    ├── settings/                             # /me/settings (locale, theme, privacy, blocks, DPDP export/delete)
    ├── seller/                               # /seller/:id (public seller profile, ratings, active/sold)
    └── notifications/                        # /notifications (paginated inbox + mark read)
```

### 2.1 Four-Layer Feature Substructure & Strict Import Rules

Every directory under `app/lib/features/<feature>/` follows this invariant internal structure:

```text
features/<feature>/
├── data/
│   ├── datasources/        # Remote REST calls (Dio) & local cache DTO persistence
│   ├── mappers/            # Wire DTO <-> Domain entity mapping (only when domain differs)
│   └── repositories/       # Concrete RepositoryImpl implementing domain/ interface
├── domain/
│   ├── entities/           # Pure Dart value classes / state models (optional if DTO suffices)
│   └── repositories/       # Abstract Repository contracts (e.g. ListingRepository)
├── application/
│   ├── *_state.dart        # @freezed UI state classes
│   └── *_controller.dart   # @riverpod Notifier / AsyncNotifier / FutureProvider providers
└── presentation/
    ├── screens/            # Full-screen GoRouter destinations (ConsumerWidget)
    └── widgets/            # Feature-local UI components
```

**Enforced Import Dependency Matrix (verified in CI via `dart analyze` + import-boundary script):**

| Layer | May Import | Strictly Forbidden |
|---|---|---|
| `presentation/` | Same feature's `application/` & `domain/`, `core/theme/`, `core/widgets/`, `core/l10n/`, `core/router/`, `core/utils/`, `core/api/models/` (read-only DTOs) | Any `data/` directory, `Dio`, `SocketService`, `FlutterSecureStorage`, `SharedPreferences`, another feature's `presentation/` or `application/` internals |
| `application/` | Same feature's `domain/` & `data/` (solely via Riverpod repository provider), `core/*`, other features' **public** `domain/` or exported `application/` read providers | `flutter/widgets.dart` UI widgets (`BuildContext`, `Navigator`, `ScaffoldMessenger`), `presentation/` |
| `data/` | Same feature's `domain/`, `core/api/`, `core/storage/`, `core/location/` | `presentation/`, `application/`, other features' `data/` |
| `domain/` | Pure Dart, `core/api/models/`, `core/api/app_failure.dart`, `core/utils/` | `package:flutter/material.dart`, `Dio`, `SharedPreferences`, `data/`, `application/`, `presentation/` |
| **Cross-feature** | Navigation via `go_router` paths; shared UI via `core/widgets/`; shared read state via documented `domain/` or `core/mode/`/`core/auth/` providers | Direct imports from `features/<a>/data/*`, `features/<a>/presentation/*`, or `features/<a>/application/*` private controllers |

---

## 3. Mode Engine & Global App State Architecture

The Mode Engine implements `00` §4.1 and `01` §4 without hardcoding category knowledge inside UI screens.

```mermaid
flowchart LR
    ACT["activeModeProvider (ModeKey)"] -->|"feeds"| THEME["modeThemeProvider (Light/Dark ThemeData)"]
    CFG["modeConfigProvider (GET /v1/modes + /v1/categories)"] -->|"colors, radii, enabled flags"| THEME
    CFG -->|"category list"| SCH["categorySchemaProvider(key)"]
    ACT -->|"resets mode-scoped filters"| FLT["exploreFilterProvider & browseFilterProvider"]
    ACT -.->|"NO reset"| SELL["sellDraftController (local + draftId scoped)"]
    ACT -.->|"NO reset"| CHAT["dealsController & chatThreadProvider(id)"]
```

### 3.1 Core Mode Providers (`app/lib/core/mode/`)

1. **`activeModeProvider` (`@Riverpod(keepAlive: true)` `ActiveModeNotifier`):**
   - **State type:** `ModeKey` (backed by canonical string keys: `all`, `real_estate`, `motors`, `gadgets`, `appliances`, `furniture`, plus forward-compatible custom `ModeKey.fromWire(String key)` so Phase 3 modes enabled on the server render immediately).
   - **Initialization:** Synchronously reads preloaded value from `prefsProvider` (injected via `ProviderScope` overrides in `main.dart` before `runApp`, eliminating splash flicker) — defaults to `ModeKey.all` (or user onboarding pick).
   - **URL & Profile Sync:** Switching mode via `ModeSelectorSheet` persists to `SharedPreferences`, updates query param `?mode=<key>` when on `/explore` or `/browse` via `router.go`, and fires a best-effort `PATCH /v1/me` (`{ preferences: { preferredMode: key } }`) when authenticated.
2. **`modeConfigProvider` (`@Riverpod(keepAlive: true)` `ModeConfigNotifier`):**
   - **Offline-first SWR Startup:**
     1. Reads `diskJsonCache` (`modes_v1.json`, `categories_v1.json`); if absent on first install, loads bundled `assets/seed/modes_bootstrap.json` (`<= 1.5 ms`), immediately unlocking `build()` so cold start hits `/explore` within `<= 2.0 s` (`01` §9.3).
     2. In background (stale-while-revalidate), fetches `GET /v1/modes` + `GET /v1/categories?mode=all` with `If-None-Match: "<etag>"` (honor `Cache-Control: public, max-age=300` from `04` §1.3).
     3. On `304 Not Modified`, updates `lastValidatedAt`; on `200 OK`, atomically persists new JSON + ETag and updates state so newly enabled Phase 3 modes or localized names appear dynamically.
3. **`categorySchemaProvider(String categoryKey)` (`@riverpod` family):**
   - Looks up `schemaVersion` from `modeConfigProvider` categories list; returns disk-cached `CategorySchemaDto` immediately if `cached.schemaVersion == server.schemaVersion`, otherwise fetches `GET /v1/categories/$categoryKey/schema` and updates disk cache.
4. **`modeThemeProvider` (`@riverpod`):**
   - Derives `SellOxThemePair(ThemeData light, ThemeData dark)` from the active mode's `themePrimary` hex (`ModeSummaryDto.themePrimary`, falling back to canonical `00` §4.1 defaults: `#4F46E5`, `#059669`, `#DC2626`, `#7C3AED`, `#0891B2`, `#B45309`).
   - Attaches `SellOxModeThemeExtension` (`primary`, `surfaceTint`, `chipBackground`, `pinAccent`, `fairGood = #16A34A`, `fairNeutral = #475569`, `fairHigh = #EA580C`).
   - Wired directly to `MaterialApp.router`:
     ```dart
     MaterialApp.router(
       theme: themePair.light,
       darkTheme: themePair.dark,
       themeMode: ref.watch(themeModeSettingProvider),
       themeAnimationDuration: const Duration(milliseconds: 260),
       themeAnimationCurve: Curves.easeOutCubic,
       ...
     )
     ```
     Using `MaterialApp.router`'s built-in `AnimatedTheme` animation ensures smooth cross-fade of `ModeTopBar`, `SxBottomNav` active pills, map pin tints, and filter chips without frame drops.

### 3.2 Clean Mode-Switch Isolation Rules

Switching `activeModeProvider` MUST reset mode-specific discovery facets while preserving unrelated ongoing work:

| Provider / State | Scope & Behaviour on `activeModeProvider` Change |
|---|---|
| `exploreFilterProvider` & `browseFilterProvider` | **Resets** `categoryKey`, `attr.*` dynamic attribute filters, `listingType`, `priceMin`/`priceMax`, and `condition[]`; updates `radiusKm` to the new mode's `defaultRadiusKm` (`00` §4.1: `all=5`, `real_estate=10`, `motors=15`, `gadgets=5`, `appliances=5`, `furniture=5`) **unless** a custom drawn `polygon` is locked. **Preserves** map `center (lat, lng)` and `zoom` so the user stays in their neighborhood! |
| `exploreMapControllerProvider` | Cancels any in-flight `GET /v1/map/listings` `CancelToken`, clears prior mode's pins/clusters, and immediately fetches the new mode's pins for the current `bbox`. |
| `sellDraftControllerProvider(draftId)` | **Untouched.** Keyed by local/server `draftId` (`family`), auto-saved on disk. If a user leaves Sell mid-draft, switches Explore to `motors`, and returns to `/sell/draft/:id`, their original category draft and uploaded media remain intact. |
| `chatThreadControllerProvider(conversationId)` & `dealsInboxProvider` | **Untouched.** Active Socket.IO room subscriptions (`conversation:{id}`), unsent message text drafts, and scroll positions remain intact. Optional `"Filter by current mode"` chip in Deals is an opt-in view filter only. |
| `compareTrayProvider` | Keeps up to 4 pinned items (`01` §7.3). When active mode switches to a concrete mode, items from other modes show a subtle mode tag or filterable chip rather than silently disappearing. |

---

## 4. Routing (`go_router`), Shell Navigation & Deep Links

### 4.1 5-Tab `StatefulShellRoute.indexedStack` Architecture

Matching `00` §12, the root `GoRouter` defines a `StatefulShellRoute.indexedStack` with 5 navigator branches (`explore`, `browse`, `sell`, `deals`, `me`).

- **Explore (`0`), Browse (`1`), Deals (`3`), Me (`4`)** preserve scroll positions, map camera state, and loaded paginated lists across tab switches.
- **`+ Sell` (`2`) Tap Handling (Clean Modal Wizard Above Bottom Nav):**
  Tapping the center `+ Sell` button in `SxBottomNav` does **not** render the Sell wizard trapped inside a bottom-nav tab bar:
  1. Intercepts tab index `2` before `navigationShell.goBranch(2)`.
  2. Checks `authStateProvider`: if unauthenticated, navigates `router.push('/login?from=/sell')`.
  3. If authenticated, pushes `router.push('/sell?mode=${activeMode.key}')` on `_rootNavigatorKey` (above the bottom bar), giving full vertical height for photo capture, schema steps, and map boundary drawing, plus explicit `PopScope` discard/save-draft confirmation.
  4. Branch `2` (`_sellBranchNavKey`) remains a lightweight fallback redirect/placeholder (`SellEntryRedirect`) in case a deep link resolves directly into the shell branch index.

### 4.2 Complete Canonical Route Table (`00` §12 + Extended Sub-Routes)

> Routes marked **`00 §12`** are canonical. Sub-routes/aliases proposed to extend `00 §12` are logged in [§11 Proposed Contract Changes](#11-proposed-contract-changes).

| Path | Navigator | Screen | Auth Guard | Deep Link / Query Params |
|---|---|---|---|---|
| `/splash` | Root | `SplashScreen` | Public | Bootstrap target until cache + auth restore finish |
| `/onboarding` | Root | `OnboardingScreen` | Public | First-run language, GPS rationale, mode interests |
| `/login` | Root | `LoginScreen` (`00 §12`) | Guest-only (if authed -> `from` or `/explore`) | `?from=<encoded_route>` |
| `/login/otp` | Root | `OtpVerifyScreen` | Guest or Phone-Verify | `?challengeId=&maskedPhone=&from=&purpose=LOGIN\|PHONE_CHANGE` |
| `/explore` | Shell (0) | `ExploreMapScreen` (`00 §12`) | Public | `?mode=&lat=&lng=&radiusKm=&q=` |
| `/browse` | Shell (1) | `BrowseFeedScreen` (`00 §12`) | Public | `?mode=&category=&sort=&q=&listingType=` |
| `/search` | Root | `SearchScreen` (`00 §12`) | Public | `?q=&mode=` (NL parse + voice + history) |
| `/search/image` | Root | `ImageSearchScreen` | Public | Visual search camera/gallery picker (`POST /v1/search/image`) |
| `/listing/:id` | Root | `ListingDetailScreen` (`00 §12`) | Public (`id` = UUID or `SX-XXXXXX`) | `sellox://listing/:id` · `https://sellox.app/listing/:id` |
| `/listing/:id/gallery` | Root | `ListingGalleryScreen` (`00 §12`) | Public | `?index=0` (pinch-zoom photo/video viewer) |
| `/compare` | Root | `CompareScreen` (`00 §12`) | Public | `?ids=uuid1,uuid2,...` (2–4 in tray, API supports 2–6) |
| `/seller/:id` | Root | `PublicSellerScreen` (`00 §12`) | Public | `sellox://seller/:id` |
| `/sell` | Root | `SellWizardScreen` (`00 §12`) | Auth + Phone Verified* | `?mode=&category=` (redirects to `/login?from=/sell` if guest) |
| `/sell/draft/:id` | Root | `SellWizardScreen` (`00 §12`) | Auth (Owner) | `sellox://sell/draft/:id` |
| `/deals` | Shell (3) | `DealsInboxScreen` (`00 §12`) | Auth | `?role=all\|buyer\|seller` |
| `/deals/:conversationId` | Root | `ChatThreadScreen` (`00 §12`) | Auth (Participant) | `sellox://deals/:conversationId` |
| `/inbox/agent-actions` | Root | `AgentActionInboxScreen` (`00 §12`) | Auth | `sellox://inbox/agent-actions` |
| `/me` | Shell (4) | `MeDashboardScreen` (`00 §12`) | Guest teaser -> Auth | Profile summary, stats, quick links |
| `/me/listings` | Root | `MyListingsScreen` (`00 §12`) | Auth | `sellox://me/listings` (`?status=ACTIVE\|DRAFT\|...`) |
| `/me/saved` | Root | `SavedItemsScreen` (`00 §12`) | Auth | Watchlist + Saved Searches tabs |
| `/me/alerts` | Root | `AlertSettingsScreen` (`00 §12`) | Auth | Per-search alert frequency & quiet hours |
| `/me/ai` | Root | `ConnectAiScreen` (`00 §12`) | Auth | PAT creation, client snippets, MCP audit log |
| `/me/verification` | Root | `VerificationScreen` (`00 §12`) | Auth | `?requiredFor=sell` (Phone, Email, P3 Govt ID) |
| `/me/settings` | Root | `SettingsScreen` (`00 §12`) | Public/Auth | Locale, theme, low-data, privacy, blocks, DPDP delete |
| `/notifications` | Root | `NotificationsScreen` (`00 §12`) | Auth | `sellox://notifications` |
| `/assistant` | Root | `AssistantScreen` | Public (read) / Auth | `?mode=&listingId=` (`POST /v1/ai/chat`) |

**Canonical Redirect Aliases (in `GoRouter.routes`):**  
`/auth/login` -> `/login`, `/auth/otp` -> `/login/otp`, `/deals/agent-actions` -> `/inbox/agent-actions`, `/me/notifications` -> `/notifications`, `/me/connect-ai` -> `/me/ai`.

### 4.3 Route Guards & Post-Login Redirect Safety

```dart
String? appRedirectGuard(Ref ref, GoRouterState state) {
  final boot = ref.read(bootstrapProvider);
  final auth = ref.read(authStateProvider);
  final loc = state.matchedLocation;

  // 1. Force Update Gate (from GET /v1/meta/version)
  if (boot.valueOrNull?.forceUpdate == true && loc != RoutePaths.forceUpdate) {
    return RoutePaths.forceUpdate;
  }

  // 2. Cold-start bootstrap restore
  if (auth is AuthRestoring) {
    return loc == RoutePaths.splash ? null : RoutePaths.splash;
  }
  if (loc == RoutePaths.splash) {
    final onboarded = ref.read(onboardingCompletedProvider);
    final pendingDeepLink = ref.read(pendingDeepLinkProvider);
    if (!onboarded) return RoutePaths.onboarding;
    if (pendingDeepLink != null) return pendingDeepLink;
    return RoutePaths.explore;
  }

  // 3. Suspended Account Lock
  if (auth is AuthSuspended && loc != RoutePaths.suspended) {
    return RoutePaths.suspended;
  }

  // 4. Protected Routes -> /login?from=...
  final isAuthed = auth is AuthAuthenticated;
  if (!isAuthed && RoutePaths.isProtected(loc)) {
    final safeFrom = Uri.encodeComponent(state.uri.toString());
    return '${RoutePaths.login}?from=$safeFrom';
  }

  // 5. Google-authed user without verified phone entering Sell publish/wizard
  if (isAuthed &&
      loc.startsWith(RoutePaths.sell) &&
      !(auth as AuthAuthenticated).user.hasVerifiedPhone) {
    final safeFrom = Uri.encodeComponent(state.uri.toString());
    return '${RoutePaths.meVerification}?requiredFor=sell&from=$safeFrom';
  }

  // 6. Authenticated user leaving /login -> validated internal `from`
  if (isAuthed && loc == RoutePaths.login) {
    final rawFrom = state.uri.queryParameters['from'];
    return DeepLinkNormalizer.sanitizeInternalRedirect(rawFrom) ?? RoutePaths.explore;
  }

  return null;
}
```

- **Open-Redirect Protection:** `DeepLinkNormalizer.sanitizeInternalRedirect(rawFrom)` strictly requires a single leading `/` (rejecting `//evil.com`, `http://`, `javascript:`, or non-app schemes).

### 4.4 Deep Links (`sellox://` & Universal / App Links)

1. **Supported Schemes:**
   - Custom URI scheme: `sellox://` (`00` D-18), e.g., `sellox://listing/SX-7K3P9Q`, `sellox://deals/<conversationId>`, `sellox://inbox/agent-actions`, `sellox://sell/draft/<listingId>`.
   - HTTPS App Links / Universal Links: `https://sellox.app/...` (`00` D-18; plus `https://sellox.in/...` if configured in Android `AndroidManifest.xml` `autoVerify="true"` and iOS `Associated Domains` `applinks:sellox.app`).
2. **Critical `Uri` Host-Segment Normalization (`DeepLinkNormalizer`):**
   Dart parses `sellox://listing/b1c2` with `uri.host == 'listing'` and `uri.path == '/b1c2'`. Passing that raw `Uri` into `go_router` fails because `go_router` expects path `/listing/b1c2`.  
   `DeepLinkNormalizer.toRouterPath(Uri uri)`:
   - If `uri.scheme == 'sellox'`: constructs `'/${uri.host}${uri.path}'` + query string (mapping `sellox://explore?mode=motors` -> `/explore?mode=motors`).
   - If `uri.scheme == 'https'` and host in `{'sellox.app', 'www.sellox.app', 'sellox.in', 'www.sellox.in'}`: returns `'${uri.path.isEmpty ? '/explore' : uri.path}'` + query string.
   - Unknown external paths safely fall back to `/explore`.

---

## 5. Networking (`Dio`), Auth Token Lifecycle, Idempotency & S3 Presigned Upload

### 5.1 Dual `Dio` Client Topology

- **`apiDioProvider` (`KeepAlive`):** Points to `${AppEnv.apiBaseUrl}` (e.g., `https://api.sellox.app/v1`), `connectTimeout: 10s`, `receiveTimeout: 20s`, `sendTimeout: 30s`, `Content-Type: application/json; charset=utf-8`, `responseType: ResponseType.json`.
- **`storageDioProvider` (`KeepAlive`):** Bare `Dio` with **zero** auth/idempotency/API-error interceptors, dedicated exclusively to S3/R2/MinIO presigned `PUT` requests (`04` §1.2, §3.1). Prevents attaching `Authorization: Bearer` or `X-Request-Id` headers that break AWS SigV4 signatures and CORS preflights.

### 5.2 Exact Interceptor Pipeline Order (`apiDioProvider`)

Requests traverse interceptors in **exact deterministic registration order**:

```mermaid
flowchart LR
    REQ["Outgoing Request"] --> I1["1. RequestIdInterceptor (X-Request-Id)"]
    I1 --> I2["2. LocaleAndPlatformInterceptor (Accept-Language, X-Client, X-Device-Id, X-App-Version, X-Client-Platform)"]
    I2 --> I3["3. AuthBearerInterceptor (Authorization: Bearer JWT)"]
    I3 --> I4["4. QueuedTokenRefreshInterceptor (Single-flight 401 Mutex)"]
    I4 --> I5["5. IdempotencyKeyInterceptor (Auto UUID v4 on Mutations)"]
    I5 --> I6["6. ApiErrorMapperInterceptor (00 §8 ErrorCode -> AppFailure)"]
    I6 --> I7["7. RetryInterceptor (Idempotent GET/Key Backoff)"]
    I7 --> NET["Network / Fastify /v1"]
```

| Order | Interceptor | Exact Behaviour |
|---|---|---|
| **1** | `RequestIdInterceptor` | Sets `X-Request-Id: req_<uuidV4>` (reusing `options.extra['requestId']` across retries) and attaches current `modeKey` tag to Sentry breadcrumbs. |
| **2** | `LocaleAndPlatformInterceptor` | Attaches `Accept-Language: en\|ml`, `X-Client: sellox-app/$semver` (`00` §8), `X-Device-Id: $installUuid`, `X-App-Version: $semver+$build`, `X-Client-Platform: android\|ios` (`04` §1.3). |
| **3** | `AuthBearerInterceptor` | Reads `accessToken` from `TokenVault` memory cache; attaches `Authorization: Bearer $token` unless `options.extra['skipAuth'] == true` (used on `/auth/otp/*`, `/auth/google`, `/auth/refresh`). |
| **4** | `QueuedTokenRefreshInterceptor` | Subclasses Dio's `QueuedInterceptor` + a shared `Completer<bool>? _refreshMutex`:<br>1. Triggers ONLY on HTTP `401` (`TOKEN_EXPIRED` or `UNAUTHORIZED`) when a `refreshToken` exists and `options.extra['isRetryAfterRefresh'] != true` and path is not `/auth/*`.<br>2. All concurrent 401 responses serialize behind the single-flight `_refreshMutex`, issuing **one** `POST /v1/auth/refresh` (`00` D-20 rotating refresh tokens).<br>3. On `200 OK`: writes rotated `{ accessToken, refreshToken }` atomically to `TokenVault` (`flutter_secure_storage`), calls `socketService.refreshAuthToken(newAccessToken)` (`auth:refresh`), and replays queued requests once with `extra['isRetryAfterRefresh'] = true`.<br>4. On `401` (`UNAUTHORIZED` / `TOKEN_REUSED` / `REFRESH_EXPIRED`) or `403`: immediately calls `authStateNotifier.forceLogout(reason)`, clears `TokenVault`, disconnects `/rt` socket, and rejects queued requests with `AuthFailure.sessionExpired`. |
| **5** | `IdempotencyKeyInterceptor` | For mutating routes (`POST /v1/listings`, `POST /v1/listings/:id/publish`, `POST /v1/listings/:id/mark-sold`, `POST /v1/media/upload-url`, `POST /v1/media/:id/complete`, `POST /v1/conversations/:id/messages`, `POST /v1/conversations/:id/offers`, `POST /v1/conversations/:id/visits`, `POST /v1/reports`, `POST /v1/agent-actions/:id/approve` per `00` §8 & `04` §1.3), assigns a UUID v4 `Idempotency-Key` in `options.extra['idempotencyKey']` if missing, preserving the exact key across automatic retries and offline-queue flushes. |
| **6** | `ApiErrorMapperInterceptor` | Reads canonical `04` §1.5 JSON `{ error: { code, message, localizedMessage, details, requestId } }` and headers (`Retry-After`, `RateLimit-Reset`), converting `DioException` into typed `AppFailure` (sealed class covering all 20 canonical `ErrorCode` values in `00` §8) attached via `DioException.error`. |
| **7** | `RetryInterceptor` | Retries **only** on `connectionTimeout`, `receiveTimeout`, `connectionError`, or HTTP `502`/`503`/`504` when `method == 'GET'` OR `headers['Idempotency-Key'] != null`, and **never** when `CancelToken.isCancelled`. Max 2 retries with jittered exponential backoff (`400ms`, `1200ms`). Never auto-retries `400`, `401`, `403`, `404`, `409`, or `429`. |

### 5.3 Client Compression & `PresignedUploadManager`

Implements `04` §2.6 and §3.1–3.2 without ever proxying binary image bytes through `api/`:

```mermaid
sequenceDiagram
    actor U as "User (Sell / Chat / Avatar)"
    participant PK as "ImagePicker + FlutterImageCompress"
    participant MGR as "PresignedUploadManager (Concurrency = 2)"
    participant API as "Fastify /v1/media/*"
    participant R2 as "R2 / MinIO (storageDio)"

    U->>PK: "Pick camera (takenInApp=true) or gallery"
    PK->>PK: "Isolate: HEIC->JPEG/WebP, max 2048px, <= 15 MB"
    PK->>MGR: "enqueue(UploadTask)"
    MGR->>API: "POST /v1/media/upload-url (Idempotency-Key, mime, sizeBytes, takenInApp, clientExifCapturedAt)"
    API-->>MGR: "201 { mediaId, uploadUrl, requiredHeaders, expiresAt }"
    MGR->>R2: "PUT uploadUrl (stream bytes, requiredHeaders, onSendProgress)"
    R2-->>MGR: "200 OK (ETag)"
    MGR->>API: "POST /v1/media/:mediaId/complete ({ etag })"
    API-->>MGR: "202 { id, status: PROCESSING }"
```

**Engineering Rules in `PresignedUploadManager` (`app/lib/core/api/upload/presigned_upload_manager.dart`):**
1. **Compression & Pre-Flight Limits:** Before requesting a presigned URL, `flutter_image_compress` normalizes iOS HEIC/PNG/JPEG to `image/jpeg` (or `image/webp` on Android), bounding longest edge to `2048px` (`quality: 86`), preserving `DateTimeOriginal` into `clientExifCapturedAt`, and asserting `sizeBytes <= 15,728,640` (`00` §14).
2. **Bounded Concurrency (`2`):** Uses a semaphore queue limiting active `PUT` transfers to **2 concurrent photos**, preventing mobile 4G socket starvation and OOM on 15-photo uploads.
3. **Per-Photo Progress & Status Stream:** Exposes `Map<String, MediaUploadState>` (`compressing`, `presigning`, `uploading(progress 0..1)`, `confirming`, `processing`, `failed(AppFailure)`) keyed by `localAssetId`.
4. **Transient Failure Recovery:** Retries transient `5xx` / connection resets on the R2 `PUT` up to 2 times while `DateTime.now().isBefore(expiresAt.subtract(Duration(seconds: 20)))`; if the 300-second presigned URL expired mid-retry, requests a fresh presign cleanly. Calling `cancel(localAssetId)` cancels the per-item `CancelToken`.
5. **Optimistic Local Preview:** While backend `media.process` produces `thumb_320`, `card_720`, `full_1440` (`04` §3.3), the UI keeps displaying the local compressed file seamlessly without flicker.

---

## 6. Contract Codegen & OpenAPI Drift Protection

Sell-Ox treats `packages/contracts` (`@sellox/contracts`) as the single schema source of truth across Fastify, Workers, MCP, and Flutter (`02` §3, `04` §7).

### 6.1 End-to-End Codegen Pipeline

1. **Source (`packages/contracts/src/`):** Backend & contract changes are authored in Zod schemas (`ModeSummarySchema`, `CategorySchemaDtoSchema`, `ListingCardDtoSchema`, `ListingDetailDtoSchema`, etc.).
2. **OpenAPI Export:** `pnpm --filter @sellox/contracts openapi:generate` emits deterministic, alphabetically sorted `packages/contracts/openapi.json` (`04` §7.1).
3. **Dart Generation (`tooling/scripts/gen-dart-contracts.ts` + `build_runner`):**
   - Reads `packages/contracts/openapi.json` (`components.schemas`).
   - Emits clean `freezed` + `json_serializable` Dart source stubs into `app/lib/core/api/generated/models/` and canonical enums into `app/lib/core/api/generated/enums.dart`.
   - Runs `cd app && dart run build_runner build --delete-conflicting-outputs` to generate `*.freezed.dart` and `*.g.dart`.
4. **Re-Export Barrel (`app/lib/core/api/models/`):** Exposes generated DTOs alongside generic `ApiEnvelope<T>` and `PaginatedResponse<T>` wrappers (`04` §1.4).

### 6.2 Forward-Compatibility & Drift Enforcement Rules

- **Unknown JSON Keys Ignored:** Generated `@JsonSerializable(ignoreUnrecognizedKeys: true)` (default) ensures additive backend fields never break existing app releases (`04` §1.1).
- **Unknown Enum Fallback:** Every canonical enum (`00` §5) includes an `unknown` fallback annotated with `@JsonKey(unknownEnumValue: MyEnum.unknown)` (e.g., if `NotificationType` or `AgentActionKind` adds a Phase 3 value, older apps map it gracefully to `unknown` rather than throwing a `CheckedFromJsonException`).
- **CI Drift Gates (`.github/workflows/contracts.yml`):**
  1. Re-runs `openapi:generate` + `codegen:dart` + `build_runner` and fails on non-empty `git diff --exit-code packages/contracts/openapi.json app/lib/core/api/generated/`.
  2. Runs `app/test/contracts/openapi_contract_test.dart`, which parses `packages/contracts/openapi.json` directly in Dart test execution and asserts:
     - Every enum value in `openapi.json` exists in the corresponding Dart enum with exact `@JsonValue` string parity.
     - Required/nullable field names and types in `openapi.json` match serialized/deserialized Dart `freezed` DTO keys.
     - Sample JSON fixtures pass `fromJson` -> `toJson` round-trips cleanly.

---

## 7. Schema-Driven Dynamic Form & Facet Engine

Every category vertical (`real_estate.*`, `motors.*`, `gadgets.*`, `appliances.*`, `furniture.*`, and Phase 3 modes) is governed at runtime by `CategorySchemaDto` from `GET /v1/categories/:key/schema` (`04` §2.3). Zero category-specific field names are hardcoded into Browse, Sell, Detail, or Compare screens.

### 7.1 One Schema, Three UI Surfaces

```mermaid
flowchart TB
    DTO["CategorySchemaDto (GET /v1/categories/:key/schema)"]
    DTO -->|"facets[] + fields[]"| FACET["(a) SxFacetFilterSheet & Quick Chips (Explore & Browse)"]
    DTO -->|"sellSteps[] + fields[]"| FORM["(b) Sell Step 2 SxSchemaFormField (Sell Wizard)"]
    DTO -->|"detailSections[] + cardSlots[]"| SPEC["(c) Spec Table, Cards & Compare Rows (Listing Detail & Compare)"]
```

1. **(a) Browse & Explore Facet Filter Engine (`SxFacetFilterSheet` + Quick Chips):**
   - Reads `schema.facets` sorted ascending by `priority`.
   - `quickChip == true` renders scrollable action chips right under `ModeTopBar` using `presets[]` (e.g. `2020+` -> `attr.year.min=2020`, `Petrol` -> `attr.fuel=petrol`, `Under ₹50L` -> `priceMax=5000000`).
   - Full `SxFacetFilterSheet` joins each `CategoryFacetConfig` with its `CategoryFieldDef` (matching `fieldKey`) and builds localized (`en`/`ml`) controls:
     - `multi_enum` / `exact`: multi-select `FilterChip` grid from `field.options` -> `?attr.<key>=val1,val2`.
     - `range`: min/max numeric text inputs + preset pills + optional slider (`validation.min`..`validation.max`, `unit[lang]`) -> `?attr.<key>.min=&attr.<key>.max=`.
     - `boolean`: segmented/switch (`Any` / `Yes`) -> `?attr.<key>=true`.
   - Filter state serializes identically to `GET /v1/search`, `GET /v1/map/listings`, and `SavedSearchDto.filtersJson` (`00` §8).

2. **(b) Sell Wizard Step 2 Dynamic Attribute Form (`SxSchemaFormField`):**
   - Reads `schema.sellSteps` (`stepKey`, `title`, `fieldKeys[]`) to render progressive form sections.
   - Maps `uiHint.widget` (`text`, `number`, `chips`, `dropdown`, `toggle`, `date`, `slider`) with `label[lang]`, `unit[lang]`, and `uiHint.placeholder[lang]`.
   - **Conditional Visibility Rules:**
     - Checks `applicableListingTypes` (`04` §1.7): e.g., `deposit_inr`, `available_from`, and `tenant_preference` render **only** when `listingType == ListingType.rent`.
     - Evaluates optional `visibleWhen` predicates (proposed in §11; e.g., `rera_id` displays when `categoryKey` is residential/commercial development and `property_type != 'agricultural_land'`, or `floor_no`/`total_floors` when multi-storey). Hidden fields automatically clear validation errors and are excluded from submission.
   - **Dynamic Validation & Server Error Mapping:** Client validates `requiredForPublish`, `validation.min`/`max`, `minLength`/`maxLength`, and `pattern` before `POST /v1/listings/:id/publish`; any server `VALIDATION_ERROR.details[].field` (`"attributes.km_driven"`) maps directly back to the exact `SxSchemaFormField` inline error text.
   - **AI Draft Integration:** When `POST /v1/ai/listing-draft` finishes (`GET /v1/ai/jobs/:id` -> `SUCCEEDED`), matched attribute keys hydrate automatically into `DynamicFormState.values` with `aiPrefilledKeys` showing a gentle sparkle chip, prompting the user mainly for any missing `requiredForPublish` fields (`01` §7.6).

3. **(c) Listing Detail & Compare Formatted Spec Rows:**
   - **Card (`SxListingCard`):** Renders `cardSpecs[]` (or evaluates `schema.cardSlots` templates locally in offline/draft preview).
   - **Detail (`ListingDetailScreen`):** Iterates `schema.detailSections[]`, hides unset optional fields, formats numeric values via `NumberFormat.decimalPattern('en_IN')` + `unit[lang]`, translates enum values via `field.options.firstWhere(...).label[lang]`, and renders dates in `Asia/Kolkata` (`00` D-23).
   - **Compare (`CompareScreen`):** Merges `GET /v1/listings/compare` (`attributeRows[]`) with schema units & `bestListingId` highlights (`04` §2.5).

### 7.2 Concrete Dart Model & Form State Snippet

```dart
// app/lib/features/sell/domain/schema_form_models.dart

@freezed
class LocalizedText with _$LocalizedText {
  const factory LocalizedText({
    required String en,
    required String ml,
  }) = _LocalizedText;

  const LocalizedText._();
  String forLang(String langCode) => langCode == 'ml' ? ml : en;

  factory LocalizedText.fromJson(Map<String, dynamic> json) =>
      _$LocalizedTextFromJson(json);
}

@freezed
class FieldVisibilityRule with _$FieldVisibilityRule {
  const factory FieldVisibilityRule({
    required String fieldKey,
    required String op, // 'eq' | 'neq' | 'in' | 'not_in'
    required Object? value,
  }) = _FieldVisibilityRule;

  factory FieldVisibilityRule.fromJson(Map<String, dynamic> json) =>
      _$FieldVisibilityRuleFromJson(json);
}

@freezed
class SchemaFieldDefinition with _$SchemaFieldDefinition {
  const factory SchemaFieldDefinition({
    required String key,
    required String type, // string | integer | number | boolean | enum | date
    required LocalizedText label,
    SchemaUnitDef? unit,
    @Default(false) bool requiredForPublish,
    List<ListingType>? applicableListingTypes,
    FieldVisibilityRule? visibleWhen, // Proposed extension (§11)
    SchemaValidationRules? validation,
    @Default(<SchemaEnumOption>[]) List<SchemaEnumOption> options,
    required SchemaUiHint uiHint,
  }) = _SchemaFieldDefinition;

  const SchemaFieldDefinition._();

  bool isVisible({
    required ListingType listingType,
    required Map<String, dynamic> currentValues,
  }) {
    if (applicableListingTypes != null &&
        !applicableListingTypes!.contains(listingType)) {
      return false;
    }
    final rule = visibleWhen;
    if (rule == null) return true;
    final current = currentValues[rule.fieldKey];
    return switch (rule.op) {
      'eq' => current == rule.value,
      'neq' => current != rule.value,
      'in' => rule.value is List && (rule.value as List).contains(current),
      'not_in' => rule.value is List && !(rule.value as List).contains(current),
      _ => true,
    };
  }

  String? validateValue(dynamic raw, {required String lang}) {
    final isEmpty = raw == null || (raw is String && raw.trim().isEmpty);
    if (isEmpty) {
      return requiredForPublish
          ? (lang == 'ml' ? '${label.ml} ആവശ്യമാണ്' : '${label.en} is required')
          : null;
    }
    final rules = validation;
    if (rules == null) return null;

    if (type == 'integer' || type == 'number') {
      final num? n = raw is num ? raw : num.tryParse(raw.toString());
      if (n == null) {
        return lang == 'ml' ? 'സാധുവായ സംഖ്യ നൽകുക' : 'Enter a valid number';
      }
      if (rules.min != null && n < rules.min!) {
        return lang == 'ml'
            ? 'കുറഞ്ഞത് ${rules.min} ആയിരിക്കണം'
            : 'Minimum value is ${rules.min}';
      }
      if (rules.max != null && n > rules.max!) {
        return lang == 'ml'
            ? 'പരമാവധി ${rules.max} വരെ മാത്രം'
            : 'Maximum value is ${rules.max}';
      }
    } else if (raw is String) {
      final len = raw.trim().length;
      if (rules.minLength != null && len < rules.minLength!) {
        return lang == 'ml'
            ? 'കുറഞ്ഞത് ${rules.minLength} അക്ഷരങ്ങൾ വേണം'
            : 'Must be at least ${rules.minLength} characters';
      }
      if (rules.maxLength != null && len > rules.maxLength!) {
        return lang == 'ml'
            ? 'പരമാവധി ${rules.maxLength} അക്ഷരങ്ങൾ'
            : 'Must be under ${rules.maxLength} characters';
      }
      if (rules.pattern != null && !RegExp(rules.pattern!).hasMatch(raw.trim())) {
        return lang == 'ml' ? 'ശരിയായ ഫോർമാറ്റ് നൽകുക' : 'Invalid format';
      }
    }
    return null;
  }

  factory SchemaFieldDefinition.fromJson(Map<String, dynamic> json) =>
      _$SchemaFieldDefinitionFromJson(json);
}

@freezed
class DynamicFormState with _$DynamicFormState {
  const factory DynamicFormState({
    required String categoryKey,
    required int schemaVersion,
    required ListingType listingType,
    @Default(<String, dynamic>{}) Map<String, dynamic> values,
    @Default(<String, String>{}) Map<String, String> fieldErrors,
    @Default(<String>{}) Set<String> touchedFields,
    @Default(<String>{}) Set<String> aiPrefilledFields,
    @Default(false) bool isDirty,
  }) = _DynamicFormState;

  const DynamicFormState._();

  bool get hasErrors => fieldErrors.isNotEmpty;
}
```

---

## 8. `flutter_map` High-Performance Map Architecture

Explore (`ExploreMapScreen`) is the landing home experience (`01` §7.2). Every interaction is tuned for `>= 60 fps` and `< 60 KB` average pan payloads (`01` §9.3–9.4).

### 8.1 Tile Rendering, Dark/Light Styles & Disk Caching

- **Tile URLs:** Resolved from `bootstrapProvider` (`/v1/meta/version` -> `map.tileUrl` / `map.darkTileUrl` / `map.attribution`), falling back during offline startup to `AppEnv.mapTileUrlTemplate` (`00` §13). Public `tile.openstreetmap.org` is strictly prohibited in staging/production (`00` D-16).
- **Dark Mode Switching:** Watches `Theme.of(context).brightness == Brightness.dark` to switch cleanly between light (`tileUrl`) and dark (`darkTileUrl`) styles; always renders `RichAttributionWidget` with `map.attribution`.
- **Disk Cache (`CachedTileProvider`):** Custom `TileProvider` backed by `flutter_cache_manager` (`Config('sellox_map_tiles', stalePeriod: Duration(days: 7), maxNrOfCacheObjects: 1800)`), ensuring instant offline rendering of recently viewed neighborhoods (`01` §7.2, §9.4).

### 8.2 `ExploreMapController`: Debounce, Cancellation & Viewport Fetch

```dart
// app/lib/features/explore/application/explore_map_controller.dart (behavioural contract)
```

1. **Camera Settle Debounce (`300 ms`) + Immediate Stale-Request Cancellation (`<= 150 ms`):**
   - When `MapController.mapEventStream` emits `MapEventMoveStart` (from user touch), any pending `300ms` debounce timer is reset; if an HTTP request has been in-flight and user pans again, a `150ms` grace/debounce aborts the active Dio `CancelToken` immediately on next query dispatch (ignoring `DioExceptionType.cancel` cleanly without surfacing errors).
   - Once panning settles for `300 ms`, `ExploreMapController` computes the visible `LatLngBounds` (`bbox=minLng,minLat,maxLng,maxLat`), integer `zoom` (`1..20`), active `mode`, active filters, and optional drawn `polygon`, calling `GET /v1/map/listings`.
2. **Server Budget & Zoom Clustering:**
   - Server enforces `clusters.length + pins.length <= 200` (`04` §2.4).
   - At `zoom < 14` (or `> 120` listings in viewport), `clusters[]` render circular count badges (`12 · ₹6.2L`). Tapping a cluster fits camera smoothly (`CameraFit.bounds(bounds: cluster.bounds, padding: EdgeInsets.all(48))`).
   - At `zoom >= 14`, individual `pins[]` render **price + mode/category icon pills** tinted by `PriceVerdict` in Phase 2 (`GOOD`: `#16A34A` + check/down-tag icon, `FAIR`: `#475569`, `HIGH`: `#EA580C` + alert icon; `01` §8.1).
3. **Client-Side Non-Overlapping Pin De-Confliction:**
   - Co-located pins (e.g., multiple flats in the same Kazhakkoottam apartment tower) are handled by `flutter_map_marker_cluster` (`disableClusteringAtZoom: 18`, spiderfy on tap) **plus** `PinCollisionFilter` (`core/location/pin_collision_filter.dart`), which projects candidate `pins[]` into screen-pixel rectangles (`76×32dp`), prioritizing `isSelected` -> `isPromoted` -> `GOOD` verdict -> newest so overlapping pill labels collapse into compact `+N` dots rather than unreadable overlapping text.

### 8.3 Bidirectional Pin ↔ `SxMapPeekCarousel` Sync (Zero Infinite Loops)

Swiping the bottom listing carousel must pan the map smoothly, and tapping a map pin must scroll the carousel — **without** camera movement firing a redundant viewport refetch or carousel re-selection loop:

```mermaid
sequenceDiagram
    participant PIN as "Map Pin Tap"
    participant CTRL as "ExploreMapController"
    participant MAP as "MapController (flutter_map)"
    participant CAR as "PageController (SxMapPeekCarousel)"

    Note over CTRL: Case A: User taps a map pin
    PIN->>CTRL: "selectFromPin(listingId)"
    CTRL->>CTRL: "setSelection(id, source: pinTap)"
    CTRL->>CAR: "_isProgrammaticScroll = true; animateToPage(index)"
    CAR-->>CTRL: "onPageChanged skipped while _isProgrammaticScroll"

    Note over CTRL: Case B: User swipes bottom carousel
    CAR->>CTRL: "onPageChanged(index) [when !_isProgrammaticScroll]"
    CTRL->>CTRL: "setSelection(id, source: carouselSwipe)"
    CTRL->>MAP: "_isProgrammaticMove = true; animateCameraTo(pin.point)"
    MAP-->>CTRL: "MapEventMoveEnd suppressed when _isProgrammaticMove"
```

- **Guard Flags:** `_isProgrammaticMove` (auto-reset after animation `Ticker` completes + 50ms) suppresses the `300ms` `GET /v1/map/listings` viewport refetch when centering on an already-loaded pin inside the viewport (unless the pin is near viewport edge `< 10%` margin). `_isProgrammaticScroll` prevents `PageView.onPageChanged` from firing `selectFromPin` mid-animation.

### 8.4 Real Estate Polygons & Interactive Draw-to-Search (Lasso)

1. **Plot Polygons (`PolygonLayer` at `zoom >= 15`):**
   - `MapPinDto.boundary` (`04` §2.4) arrives simplified at `zoom >= 15` for `EXACT` `real_estate.*` listings (`hasBoundary == true`).
   - Rendered in `PolygonLayer` converting `[lng, lat]` -> `LatLng(lat, lng)` with semi-transparent emerald fill (`0x26059669`) and `2.5px` stroke when selected (`1.5px` otherwise).
   - Listing detail view renders an `APPROXIMATE` `CircleLayer` (`approxRadiusMeters` 250–600 m) when `locationPrecision == APPROXIMATE` (`00` D-26).
2. **Draw-to-Search Freehand Lasso (`core/location/geo_math.dart`):**
   - Tapping `"Draw area"` switches `ExploreMapState.interactionMode` to `drawLasso`, disabling `InteractiveFlag.drag | InteractiveFlag.pinchZoom` on `MapOptions` while keeping a transparent `GestureDetector` overlay active.
   - `onPanUpdate` samples pointer `Offset`s (`>= 8 px` apart) and projects them via `mapController.camera.pointToLatLng(...)`, rendering a live stroke via `PolylineLayer`.
   - On `onPanEnd`:
     1. **Ramer-Douglas-Peucker Simplification:** Recursively reduces points (`epsilonDeg` tuned dynamically by zoom so output has `<= 60` points, guaranteeing compliance with `GeoPolygonSchema.max(64)` in `04` §1.7!).
     2. **Closed Ring Construction:** Appends `points.first` to `points.last` (`>= 4` vertices).
     3. **On-Device Self-Intersection Pre-Check (`ST_IsValid` guard):** Runs $O(N^2)$ segment intersection test (`segmentsIntersect(p[i], p[i+1], p[j], p[j+1])` for non-adjacent edges, where $N \le 64 \implies \le 2,000$ trivial operations, `< 0.2 ms`). Rejects figure-8 / self-crossing loops locally with a friendly prompt `"Draw a non-crossing loop"` before hitting the API!
     4. **Normalization & Execution:** Ensures counter-clockwise orientation (`signedRingArea > 0`), writes `GeoPolygon` to `exploreFilterProvider`, executes `GET /v1/map/listings?polygon=...` & `GET /v1/search?polygon=...`, and displays a floating `"Save alert for drawn area"` CTA (`POST /v1/saved-searches` with `polygon`).

### 8.5 Sell Boundary Drawer & Live Geodesic Area Preview (`cents` & `sq ft`)

For `real_estate.*` listings where `schema.supportsBoundary == true`:

1. **Tap-to-Add & Drag-to-Adjust Editor:**
   - User centers map on plot (or taps `"Use my GPS"` / `"Satellite"` toggle if configured) and taps corners to place vertices (`3..64` vertices).
   - Existing vertices render draggable `Marker` handles (`28dp` touch target with visual `14dp` dot); tapping a dashed edge midpoint inserts a new vertex; toolbar provides `Undo`, `Delete Vertex`, `Clear`, and `Auto-close`.
   - Enforces non-self-intersecting polygon (`hasSelfIntersection == false`) before allowing save.
2. **Live Spherical Geodesic Area Calculation (`core/location/geo_math.dart`):**
   - Computes spherical excess area on Earth radius $R = 6,378,137.0\text{ m}$ (matching PostGIS `ST_Area(geog)` within `< 0.5%` on parcel scales):
     ```dart
     double sphericalPolygonAreaSqMeters(List<LatLng> ring) {
       if (ring.length < 3) return 0;
       const r = 6378137.0;
       double sum = 0;
       for (var i = 0; i < ring.length; i++) {
         final p1 = ring[i];
         final p2 = ring[(i + 1) % ring.length];
         final lat1 = p1.latitudeInRad;
         final lat2 = p2.latitudeInRad;
         final dLon = p2.longitudeInRad - p1.longitudeInRad;
         sum += dLon * (2 + math.sin(lat1) + math.sin(lat2));
       }
       return (sum.abs() * r * r) / 2.0;
     }
     ```
   - Derives Kerala & international units matching `04` §2.5 (`1 cent = 435.6 sq ft`, `1 acre = 43,560 sq ft`, `1 sq m = 10.7639104167 sq ft`):
     - `sqFt = areaSqM * 10.7639104167`
     - `cents = sqFt / 435.6` (`areaSqM / 40.468564224`)
     - `acres = cents / 100.0`
   - Live badge updates on every vertex drag (`5.42 cents · 2,361 sq ft`) and offers `"Use drawn area"` to populate `attributes.area_value` + `area_unit`.

---

## 9. Realtime (`Socket.IO /rt`), Offline Cache & Push Notifications (`FCM`)

### 9.1 `SocketService` & Riverpod Lifecycle (`RealtimeController`)

All writes (`POST .../messages`, `POST .../offers`, `POST .../visits`) strictly go over REST (`00` §9, `04` §4.1); Socket.IO `/rt` handles instant server fan-out and ephemeral `typing` / presence.

- **Endpoint & Auth (`04` §4.2):**
  ```dart
  io_client.io(
    '${AppEnv.rtBaseUrl}/rt',
    io_client.OptionBuilder()
        .setTransports(['websocket', 'polling'])
        .disableAutoConnect()
        .enableReconnection()
        .setReconnectionDelay(1500)
        .setReconnectionDelayMax(15000)
        .setAuth({'token': accessJwt})
        .build(),
  );
  ```
- **Lifecycle Binding (`RealtimeController` with `@Riverpod(keepAlive: true)`):**
  - Watches `authStateProvider` and `appLifecycleStateProvider` (`WidgetsBindingObserver`):
    - **`AuthAuthenticated` + Foreground (`resumed` / `inactive`):** Connects `/rt`, listens to all canonical `00` §9 events (`message:new`, `message:read`, `typing`, `offer:updated`, `visit:updated`, `conversation:updated`, `notification:new`, `agent_action:new`, `agent_action:updated`, `listing:status_changed`) + `message:ack` (`04` §4.5). Sends `presence:ping` every 60s while active.
    - **Token Rotation:** When `QueuedTokenRefreshInterceptor` rotates the JWT, calls `socketService.emitAuthRefresh(newToken)` (`auth:refresh`) so the live socket never drops (`04` §4.2).
    - **Backgrounded (`paused` > 30 s):** Gracefully disconnects socket to save mobile battery/radio (`01` §9.4), letting FCM wake the user if a message/offer arrives.
    - **`AuthGuest` / Logout / Suspended:** Immediately disconnects socket and clears active room set.
- **Reconnect & Catch-Up Sync (`04` §4.6):**
  When `socket.onConnect` fires after a drop or foreground resume:
  1. Re-emits `conversation:join` (`{ conversationId }`) if a chat thread (`activeConversationIdProvider`) is open.
  2. Triggers `chatThreadProvider(conversationId).catchUpSince(lastKnownMessageId)` calling `GET /v1/conversations/$id/messages?after=$lastKnownMessageId`, merging and deduplicating by `id` / `clientTempId`.
  3. Calls `unreadCountersProvider.refresh()` (`GET /v1/notifications/unread-count`) and refreshes `dealsInboxProvider` & `agentActionsProvider` if stale.

### 9.2 Push Notifications (`FCM` + `flutter_local_notifications`)

- **Device Registration:** Upon sign-in and on `FirebaseMessaging.instance.onTokenRefresh`, calls `POST /v1/me/devices` (`deviceId`, `pushToken`, `platform`, `appVersion`, `locale`). On logout, passes `deviceId` to `POST /v1/auth/logout` (`04` §2.2).
- **Android Notification Channels (`04` §6):** Registers `messages`, `deals`, `alerts`, `agent_actions`, `safety`, and `account` channels at boot.
- **Unified Routing (`PushRouter`):**

| Trigger | Handling |
|---|---|
| **`onMessage` (Foreground)** | Parses `data['deepLink']` and `data['conversationId']`. If user is currently inside `/deals/:conversationId` matching the message, suppresses the visual banner (Socket.IO already updates the thread live). Otherwise renders a local notification banner (`flutter_local_notifications`) or in-app top toast whose tap dispatches `DeepLinkNormalizer` -> `goRouter.push(...)`. |
| **`onMessageOpenedApp` (Background tap)** | Normalizes `message.data['deepLink']` (`sellox://deals/...`, `sellox://inbox/agent-actions`, `sellox://listing/...`) and navigates cleanly via `goRouter`. |
| **`getInitialMessage()` (Terminated cold start)** | Captured before `SplashScreen` finishes; stored in `pendingDeepLinkProvider` so `appRedirectGuard` opens the target route immediately after auth restoration (`AuthRestoring` -> `AuthAuthenticated`/`AuthGuest`). |

### 9.3 Local Persistence & Offline Resilience

| Data Domain | Storage Backend | TTL / Retention | Offline Behaviour |
|---|---|---|---|
| **Auth Tokens & Device ID** | `flutter_secure_storage` (`accessToken`, `refreshToken`, `deviceId`) | Session / 30d refresh | **Never** stored in `SharedPreferences` or JSON disk files. |
| **Preferences** | `SharedPreferences` | Persistent | `activeMode`, `locale`, `themeMode`, `lowDataMode`, `onboardingCompleted`, recent searches. |
| **Catalog & Viewport Cache** | `DiskJsonCache` (`AppSupportDir/cache/`) | SWR + ETag (`modes`, `schemas`), `24h` (`last_explore_viewport`, `watchlist`, `conversations`) | Cold offline start renders last viewport pins/cards, watchlist, and cached conversations with `SxOfflineBanner`. |
| **Sell Draft Auto-Save** | `DiskJsonCache` (`AppSupportDir/drafts/{localId}.json`) | Until published or discarded | Every field, boundary vertex, and queued photo (`localPath`, `uploadedMediaId`, `pendingIdempotencyKey`) auto-saves locally on a `400ms` debounce and resumes/flushes automatically when online (`01` §9.4). |

---

## 10. Localization (`ARB` `en` + `ml`), Flavors, Testing & Build Configuration

### 10.1 Localization (`en` & `ml` from Day One)

- **`app/l10n.yaml`:**
  ```yaml
  arb-dir: lib/core/l10n/arb
  template-arb-file: app_en.arb
  output-localization-file: app_localizations.dart
  output-class: AppLocalizations
  output-dir: lib/core/l10n/generated
  synthetic-package: false
  nullable-getter: false
  ```
  *(Using `synthetic-package: false` conforms to Flutter `>=3.27` deprecation of synthetic `flutter_gen` packages.)*
- **`ARB` Files (`app_en.arb` & `app_ml.arb`):**
  - Static UI chrome (buttons, nav labels, validation, empty states, safety warnings, onboarding) lives in `ARB` with full ICU plurals (`{count, plural, =0{No listings} =1{1 listing} other{{count} listings}}`) and placeholders (`{priceFormatted}`).
  - Dynamic domain strings (mode names, category names, schema field labels, options, units, locality names, fair-price explanations) come from server bilingual objects (`LocalizedText { en, ml }`) and `Accept-Language` (`04` §1.3, §1.7).
- **Formatting & Timezone (`00` D-21, D-23):**
  - Money (`core/utils/inr_formatter.dart`): `NumberFormat.currency(locale: 'en_IN', symbol: '₹', decimalDigits: 0)` for exact (`₹1,20,000`) + Indian compact formatter (`₹54k`, `₹4.2 L`, `₹1.5 Cr`) for map pins.
  - Time (`core/utils/ist_date_formatter.dart`): Converts all ISO-8601 UTC wire timestamps to `Asia/Kolkata` (`UTC+05:30`) before display.
- **Runtime Language Toggle:**
  Changing language in Settings/Onboarding updates `localeProvider` -> writes `SharedPreferences` -> injects `Accept-Language: ml|en` on `apiDioProvider` -> invalidates localized feed/search providers -> fires `PATCH /v1/me` (`{ language }`) + `POST /v1/me/devices` (`{ locale }`) so FCM pushes also match the chosen language.
- **Dual-Script Font Fallback & Malayalam Overflow Safety:**
  - `TextStyle` defaults `fontFamily: 'PlusJakartaSans'` with `fontFamilyFallback: ['NotoSansMalayalam']`.
  - Malayalam glyphs carry tall vowel marks and conjuncts (`chillu`); buttons, chips, and map pins enforce `height: 1.35` (`TextHeightBehavior(applyHeightToFirstAscent: false)`), `Flexible`/`Expanded` wrappers, and `maxLines` + `TextOverflow.ellipsis` instead of fixed pixel heights (`height: 32` forbidden on text containers).

### 10.2 Flavors & `--dart-define-from-file` (`00` §13)

Configuration is injected at compile/run time via `--dart-define-from-file=env/{dev,staging,prod}.json` (`00` §13):

| Variable | `env/dev.json` | `env/staging.json` | `env/prod.json` |
|---|---|---|---|
| `ENV` | `development` | `staging` | `production` |
| `API_BASE_URL` | `http://10.0.2.2:4100/v1` (Android) / `http://localhost:4100/v1` | `https://api-staging.sellox.app/v1` | `https://api.sellox.app/v1` |
| `RT_BASE_URL` | `http://10.0.2.2:4100` | `https://api-staging.sellox.app` | `https://api.sellox.app` |
| `MCP_PUBLIC_BASE_URL` | `http://localhost:4200/mcp` | `https://mcp-staging.sellox.app/mcp` | `https://mcp.sellox.app/mcp` |
| `MAP_TILE_URL_TEMPLATE` | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` (dev only) | Staging commercial/self-hosted URL | Prod commercial/self-hosted URL (overrideable via `/v1/meta/version`) |
| `MAP_DARK_TILE_URL_TEMPLATE` | Dark dev/fallback tile URL | Staging dark tile URL | Prod dark tile URL |
| `GOOGLE_SERVER_CLIENT_ID` | Dev OAuth Web Client ID | Staging OAuth Web Client ID | Prod OAuth Web Client ID |
| `SENTRY_DSN` | `""` (disabled locally) | Staging Sentry DSN | Prod Sentry DSN |

- **Native Flavors:**
  - Android `android/app/build.gradle`: `flavorDimensions += "env"` with `dev` (`applicationIdSuffix ".dev"`, `resValue "string", "app_name", "Sell-Ox Dev"`), `staging` (`.staging`), `prod` (`app.sellox.android`).
  - iOS Xcode schemes: `Dev`, `Staging`, `Prod` mapping distinct `PRODUCT_BUNDLE_IDENTIFIER` and Firebase `GoogleService-Info.plist` per flavor.
- **Canonical Build Commands:**
  ```bash
  # Local dev run
  flutter run --flavor dev --dart-define-from-file=env/dev.json

  # Production Play Store App Bundle (obfuscated + symbols)
  flutter build appbundle --release --flavor prod \
    --dart-define-from-file=env/prod.json \
    --obfuscate --split-debug-info=build/symbols/android

  # Production split-ABI APK verification (budget <= 25 MB per ABI)
  flutter build apk --release --split-per-abi --flavor prod \
    --dart-define-from-file=env/prod.json
  ```

### 10.3 Testing Patterns & Performance Guardrails

| Test Tier | Target Coverage | Concrete Patterns & Tools |
|---|---|---|
| **Unit (`test/unit/`)** | Providers, Dio pipeline, geo math, schemas, deep links | `ProviderContainer` with `mocktail` repo overrides (`QueuedTokenRefreshInterceptor` concurrent 401 single-flight test, `RamerDouglasPeucker` + `segmentsIntersect` + `sphericalPolygonAreaSqMeters` accuracy vs PostGIS `cents`/`sqft`, `SchemaFieldDefinition` conditional `visibleWhen` + validation, `DeepLinkNormalizer` `sellox://listing/123`). |
| **Contract (`test/contracts/`)** | OpenAPI DTO & enum parity | Reads `../packages/contracts/openapi.json` to assert zero enum/field drift and forward-compatible unknown field parsing. |
| **Widget & Golden (`test/widget/`)** | Reusable UI & Malayalam layout safety | Golden tests for `SxListingCard`, `SxFacetFilterSheet`, `SxSchemaFormField`, `SxMapPeekCarousel` under both `en` & `ml` locales and `MediaQuery.textScalerOf == 1.3x` (catches clipping/overflow early). |
| **Integration / E2E (`integration_test/`)** | End-to-end user journeys | `patrol` tests against local Docker + Fastify `api` (`NODE_ENV=test` + `OTP_PROVIDER=console`): OTP login -> Explore mode switch (`all` -> `motors`) -> tap pin -> Listing detail -> Send offer / message -> Sell draft + mock R2 upload -> Publish. |

**Mandatory Performance Rules (`01` §9.3 budgets: `>= 60 fps`, `<= 250 MB` RAM, `<= 2.0 s` cold start):**
1. **Granular Rebuilds:** Always `ref.watch(provider.select((s) => s.field))` on high-frequency state (map bounds, upload progress, typing indicators) and use `const` constructors on markers, badges, and dividers.
2. **`RepaintBoundary` Isolation:** Wrap `FlutterMap`, individual custom price-pin marker widgets (`ValueKey(pin.listingId)`), `SxMapPeekCarousel` cards, and `Shimmer` skeletons in `RepaintBoundary` so tile/pin pans don't repaint static chrome.
3. **Bounded Image Memory Cache:** Configure `PaintingBinding.instance.imageCache` at startup (`maximumSize = 150`, `maximumSizeBytes = 100 << 20` — 100 MB) and pass `memCacheWidth` (`360` for thumbnails, `720` for cards; `320` always when `lowDataMode == true`) to `CachedNetworkImage`.
4. **Main-Thread Protection:** Run heavy JSON response decoding (`> 50 KB` `/v1/search` or `/v1/map/listings`) and polygon simplification via `compute()` isolates where payload sizes approach budget limits.

---

## 11. Proposed Contract Changes

Per [00_FOUNDATION_DECISIONS.md §15](./00_FOUNDATION_DECISIONS.md#15-amendment-process), all client-architecture additions or clarifications beyond `00_FOUNDATION_DECISIONS.md` v1.0 are isolated below for Architect review rather than silently modifying canonical identifiers:

| # | Target Section in `00` | Proposed Addition / Clarification | Rationale |
|---|---|---|---|
| **1** | `00 §12` (Flutter Routes) | Add `/splash`, `/login/otp`, `/search/image`, and `/assistant` to the canonical route list, and formalize redirect aliases (`/auth/login` -> `/login`, `/auth/otp` -> `/login/otp`, `/deals/agent-actions` -> `/inbox/agent-actions`, `/me/notifications` -> `/notifications`, `/me/connect-ai` -> `/me/ai`). | Separates cold-start bootstrap (`/splash`), OTP step deep-linking (`/login/otp`), visual search (`/search/image`), and in-app AI assistant (`/assistant`, backed by `POST /v1/ai/chat`) while preserving every existing canonical route (`sellox://inbox/agent-actions`, `sellox://notifications`, `/me/ai`). |
| **2** | `00 §12` (Directory Layout) | Add `features/assistant/` and `features/verification/` alongside the canonical feature folders, and standardize generated OpenAPI DTO paths as `core/api/generated/` + `core/api/models/` (`02 §3`, `04 §7.1`). | Avoids overloading `features/me/` with KYC/email verification screens or `features/search/` with conversational AI chat, and eliminates ambiguity between `core/models/`, `core/api/models/`, and `core/api/generated/`. |
| **3** | `00 §1` D-18 & `§12` (Domain) | Confirm primary production universal-link domain (`sellox.app` vs `sellox.in`) for Android `assetlinks.json` and iOS `apple-app-site-association`. | Both `sellox.app` (`00` D-18) and `sellox.in` (`07` prompt) appear in planning discussions; if both are registered, `app/` will include both hosts in associated-domain manifests with canonical share URLs on the primary domain. |
| **4** | `04 §1.7` / `CategoryFieldDef` | Add optional `visibleWhen?: { fieldKey, op: 'eq' \| 'neq' \| 'in' \| 'not_in', value }` to `CategoryFieldDefSchema`. | Enables purely server-driven conditional fields in the Sell Wizard (e.g., showing `rera_id` only when `property_type != 'agricultural_land'`) without hardcoding category logic in Flutter (`02` ADR-003). |
| **5** | `00 §13` (App `--dart-define`) | Standardize `app/env/{dev,staging,prod}.json` keys: `ENV`, `API_BASE_URL`, `RT_BASE_URL` (canonical `00 §13`), `MCP_PUBLIC_BASE_URL`, `MAP_TILE_URL_TEMPLATE`, `MAP_DARK_TILE_URL_TEMPLATE`, `GOOGLE_SERVER_CLIENT_ID`, and `SENTRY_DSN`. | Aligns `00 §13` build-time defines with offline-capable map tile fallbacks (prior to `/v1/meta/version`), Google OAuth `serverClientId`, and Sentry mobile initialization. |
| **6** | `00 §7`, `§8`, `§9` (Aligned with `04 §8`) | Acknowledge and depend on contract proposals already raised in `04_BACKEND_API_SPEC.md §8`: `GET /v1/listings/compare`, `POST /v1/ai/chat`, `POST /v1/verification/email/*`, `POST /v1/verification/govt-id`, `GET /v1/me/blocks`, `GET /v1/me/mcp-status`, `error.localizedMessage`, `X-Device-Id` / `X-App-Version` / `X-Client-Platform` headers, `Retry-After` header, and Socket.IO `auth:refresh` + `message:ack`. | Required for Compare, In-App Assistant, Verification badges, Blocked Users management, localized error rendering, push device binding, and seamless 15-min JWT refresh on live Socket.IO `/rt` connections. |
