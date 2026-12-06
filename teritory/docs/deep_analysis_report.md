# Teritory Platform — Master Architectural Audit & Full-Stack System Deep Analysis

> **Document Type:** Comprehensive Full-Stack Architectural & Security Audit  
> **Scope:** `teritory` (Flutter Client) & `teritory-api` (Node.js / Express / Prisma / PostgreSQL / Socket.IO Backend)  
> **Audit Date:** November 28, 2026  
> **Repositories Audited:** `/home/akhilva/onway-api/teritory` & `/home/akhilva/onway-api/teritory-api`

---

## Master Table of Contents

- [1. Executive Synthesis & Cross-Platform System Health](#1-executive-synthesis--cross-platform-system-health)
  - [1.1 What Changed Since the Previous Audit](#11-what-changed-since-the-previous-audit)
  - [1.2 Cross-Platform System Health Matrix](#12-cross-platform-system-health-matrix)
  - [1.3 Top 10 Critical Production Hazards & Security Vulnerabilities](#13-top-10-critical-production-hazards--security-vulnerabilities)
  - [1.4 Full-Stack Architecture Overview](#14-full-stack-architecture-overview)
- [2. Backend Infrastructure & Core Framework Audit (`teritory-api`)](#2-backend-infrastructure--core-framework-audit-teritory-api)
  - [2.1 Database Schema Audit (`prisma/schema.prisma`) — 27 Models, 16 Enums](#21-database-schema-audit-prismaschemaprisma--27-models-16-enums)
  - [2.2 Express App, Middleware & Auth Guard Audit](#22-express-app-middleware--auth-guard-audit)
  - [2.3 Redis / InMemoryRedis & Cron Job Audit](#23-redis--inmemoryredis--cron-job-audit)
  - [2.4 Socket.IO Real-Time Gateway Audit](#24-socketio-real-time-gateway-audit)
  - [2.5 Spatial Utilities & Scoring Engine Audit](#25-spatial-utilities--scoring-engine-audit)
- [3. Backend Domain Controllers & Route Modules Deep Audit](#3-backend-domain-controllers--route-modules-deep-audit)
  - [3.1 Auth & Users Modules](#31-auth--users-modules)
  - [3.2 Flags & Search Modules](#32-flags--search-modules)
  - [3.3 Clans & Communities Modules](#33-clans--communities-modules)
  - [3.4 Trips, Directions & Rallies Modules](#34-trips-directions--rallies-modules)
  - [3.5 Rankings, Services, Notifications & Upload Modules](#35-rankings-services-notifications--upload-modules)
- [4. Flutter Core Architecture & State Management (`teritory/lib/core/`)](#4-flutter-core-architecture--state-management-teritorylibcore)
  - [4.1 Dependency, Asset & Static Analysis Audit (`pubspec.yaml`)](#41-dependency-asset--static-analysis-audit-pubspecyaml)
  - [4.2 Secure Storage, Auth Lifecycle & Single-Flight Token Refresh](#42-secure-storage-auth-lifecycle--single-flight-token-refresh)
  - [4.3 Networking, Repository Monolith & Offline Queue/Cache](#43-networking-repository-monolith--offline-queuecache)
  - [4.4 Routing, Location Service & Socket Client](#44-routing-location-service--socket-client)
  - [4.5 Unified Flag Renderer, Motion Clock & Custom Chrome](#45-unified-flag-renderer-motion-clock--custom-chrome)
- [5. Flutter Feature Screens & UI/UX Audit (`teritory/lib/features/`)](#5-flutter-feature-screens--uiux-audit-teritorylibfeatures)
  - [5.1 Auth (`SplashScreen`, `LoginScreen`)](#51-auth-splashscreen-loginscreen)
  - [5.2 Home, Explore, Constellation, Omni-Search & Flag Studio](#52-home-explore-constellation-omni-search--flag-studio)
  - [5.3 Profile, Flag Management, Worldwide Map, Rankings & Wonders](#53-profile-flag-management-worldwide-map-rankings--wonders)
  - [5.4 Clans & Communities](#54-clans--communities)
  - [5.5 Trips, Active Trip, Rally, Services & Notifications](#55-trips-active-trip-rally-services--notifications)
- [6. Cross-Cutting Architectural Synthesis & End-to-End System Integration](#6-cross-cutting-architectural-synthesis--end-to-end-system-integration)
  - [6.1 Complete Client-Server Endpoint Contract Matrix](#61-complete-client-server-endpoint-contract-matrix)
  - [6.2 Test Suite Inventory & Coverage Audit](#62-test-suite-inventory--coverage-audit)
  - [6.3 CI/CD, Deployment & Infrastructure Audit (`render.yaml`, Docker, Neon)](#63-cicd-deployment--infrastructure-audit-renderyaml-docker-neon)
- [7. Consolidated Master Remediation & Implementation Roadmap](#7-consolidated-master-remediation--implementation-roadmap)
  - [7.1 P0 — Immediate Security & Data-Integrity Blockers](#71-p0--immediate-security--data-integrity-blockers)
  - [7.2 P1 — Functional Bugs, Authorization & Real-Time Wiring](#72-p1--functional-bugs-authorization--real-time-wiring)
  - [7.3 P2 — Performance, Scalability & Persistent Storage](#73-p2--performance-scalability--persistent-storage)
  - [7.4 P3 — Architecture Cleanup, Testing & CI/CD](#74-p3--architecture-cleanup-testing--cicd)

---

## 1. Executive Synthesis & Cross-Platform System Health

### 1.1 What Changed Since the Previous Audit

The Teritory platform has undergone a major architectural transformation since the earlier baseline audit. Most notably, the **"Dual-Reality Dilemma"**—where `MockDataService` and `TeritoryDataService` (`assets/data/teritory_data.json`) ran alongside or shadowed live API calls—has been **completely eliminated**. Every screen in `teritory` now operates against `teritory-api` with honest error propagation, offline caching, and an offline staked-flag sync queue.

Key milestones achieved in the current codebase:
1. **Mock Purge & Static Cleanliness:** `MockDataService`, `TeritoryDataService`, and `assets/data/teritory_data.json` are deleted. `flutter analyze --no-pub` passes with **0 issues**.
2. **Secure Token Storage & Single-Flight Refresh:** `TeritoryApiService` migrated JWT access/refresh tokens to `FlutterSecureStorage` with one-time legacy `SharedPreferences` cleanup, memory-only fallback if no keyring exists, and `_refreshInFlight` single-flight concurrency protection.
3. **Real GPS & Offline Resiliency:** Added `geolocator`-backed `LocationService` (`MapLocation` with live/stale/fallback awareness), `OfflineCacheService` for trips/saved items, and `PendingFlagStore` + `FlagQueueNotifier` + `FlagQueueSyncScope` for FIFO background sync of offline-dropped flags.
4. **Media Uploads:** Implemented `POST /v1/upload` (Multer, 5 MB limit, MIME allowlist) and `ImagePicker` integration across Flag dropping, Flag management, Profile avatars, and `CommunityChatScreen`.
5. **Custom Flag Identity & World-Wide Propagation:** Implemented `FlagStyle` (`FlagStyleCatalog`, `FlagClothPainter`, `FlagTerrainBase`, `FlagMotionHost` shared ticker) and `PATCH /v1/users/me/flag-style`, which updates `User.flagStyle` and all existing user `Flag` rows inside a Prisma `$transaction`.
6. **Territory Flag Management & Major Flag Rules:** Added `Flag.isHidden`, `PATCH /v1/flags/:id` (edit/hide/show), `DELETE /v1/flags/:id`, `FlagManagementScreen` (full-screen map with `All`/`Major`/`Minor`/`Hidden` filters and `<`/`>` traversal), and the 5 km Major Flag / `> 50` hidden-spot gate on `POST /v1/flags`.
7. **New Map & Discovery Experiences:** Built `SpotConstellationScreen` (concentric-ring explorer for overlapping spots), `ExpeditionOmniSearchSheet` (`GET /v1/search` + Nominatim geocoding), `WorldwideFlagMapScreen` + `MapTourEngine`, `WondersCatalogScreen` (`GET /v1/flags/wonders`), `SavedFlag` bookmarks, `ServiceInquiry` tracking, and the light-mode topographic `LeaderboardScreen`.
8. **Expanded Frontend Testing:** Expanded from 10 test files to **28 test files** (`107` source declarations / `111` runtime test cases: 17 offline unit/widget files + 11 live E2E smoke test files).

---

### 1.2 Cross-Platform System Health Matrix

| Domain | Previous State | Current State (Nov 28, 2026) | Health Grade | Primary Remaining Gap |
|---|---|---|---|---|
| **Flutter Static & Core** | Dual mock/live services; `SharedPreferences` tokens | Zero mocks; `FlutterSecureStorage`; `flutter analyze` 0 issues | **A-** | `TeritoryRepository` 1,366-line monolith; `SocketService` doesn't refresh rotated tokens |
| **Flag Rendering & Map UX** | Multiple inconsistent painters; no GPS | Unified `FlagClothPainter` + `FlagMotionHost` + `LocationService` + Constellation | **A** | `_MapStatusBanner` hardcoded `bottom: 160`; `FriendProfileScreen` map omits `FlagTerrainBase` |
| **Backend Auth & Security** | Unsecured dev OTP; `'teritory_secret'`; `origin: '*'` | Refresh rotation + Redis OTP rate limits added; **core gaps remain** | **D+** | `ALLOW_DEV_OTP` in `render.yaml`, `NODE_ENV !== 'production'` bug, hardcoded JWT fallback, PII leaks |
| **Backend Domain APIs** | Full-table flag scans; missing edit/delete/search | SQL bbox `geo.js`, `PATCH/DELETE /flags`, `/search`, `/upload`, `/wonders` | **C+** | `isHidden` bypasses, missing community/trip/rally auth checks, OSRM URI injection, no Joi on 11/12 modules |
| **Real-Time (`Socket.IO`)** | Unauthenticated rooms | Community chat & trip events defined; client/server auth still open | **D** | Unauthenticated guests allowed (`next()`), no room membership checks, client ignores `waypointStream`/`locationStream` |
| **Backend Performance** | In-memory full scans everywhere | SQL bbox for flags; **rankings & crons still O(N) / N+1** | **C** | `rankings.controller.js` loads all users/stamps into JS; `tripExpiry.cron.js` N+1; `InMemoryRedis` timer bug |
| **Testing & DevOps** | 10 Flutter tests, 0 backend tests, no CI | **28 Flutter tests (111 cases)**, **0 backend tests**, no CI | **C-** | 0% `teritory-api` test coverage; no `.github/workflows`; plaintext secrets in `render.yaml`; ephemeral `/uploads` |

---

### 1.3 Top 10 Critical Production Hazards & Security Vulnerabilities

1. **Production OTP Bypass & Unauthenticated Dev Code (`teritory-api` + `render.yaml`)**  
   - `teritory-api/src/modules/auth/auth.service.js:48-49` defines:  
     `const devOtpAllowed = () => process.env.ALLOW_DEV_OTP === 'true' || process.env.NODE_ENV !== 'production';`  
   - Worse, `/home/akhilva/onway-api/render.yaml` explicitly sets `ALLOW_DEV_OTP: "true"` in production! Any attacker can sign into **any** phone number using OTP `12345` without even calling `/send-otp`.
2. **Hardcoded `'teritory_secret'` JWT Fallback & Plaintext Secrets in Git**  
   - `'teritory_secret'` remains the fallback secret in `auth.service.js:10`, `authenticate.js:17`, `authenticate.js:45`, and `sockets/index.js:10`.  
   - `render.yaml` (committed in git) contains hardcoded Neon Postgres credentials and JWT secrets in plaintext.
3. **Severe PII Leakage Across User & Friend Endpoints**  
   - `getUserProfile` (`GET /v1/users/:userId`), `getFriends`, `getFriendRequests`, `getMyProfile`, and `authController.getMe` return raw Prisma `User` rows (e.g., `include: { sender: true, receiver: true }`), leaking `phone`, `email`, `fcmToken`, `lastLatitude`, and `lastLongitude` to other users and ignoring `User.isPrivate`.
4. **Open CORS (`*`) & Unauthenticated Socket.IO Room Hijacking**  
   - `origin: '*'` is still set in both Express (`src/app.js:27`) and Socket.IO (`src/server.js:19-22`).  
   - `src/sockets/index.js:17-20` calls `next()` on JWT failure, allowing unauthenticated sockets, and `join_community`, `join_trip`, `join_rally`, `chat_typing`, and `trip_location_update` perform zero membership verification.
5. **`Flag.isHidden` Visibility Bypass Leaks**  
   - While `exploreFlags` and `getWonders` filter `isHidden: false`, `getFlagById` (`GET /v1/flags/:id`), `omniSearch` (`GET /v1/search`), `getSavedFlags`, `toggleReaction`, `addComment`, `addKudos`, and `rankings` do not exclude hidden flags.
6. **Missing Authorization on Community Chat, Trip Waypoints & Invites**  
   - `getCommunityMessages` / `sendCommunityMessage` do not check `CommunityMember` membership; private communities (`isPublic: false`) are readable via `listCommunities`/`getCommunityById`/`getCommunityFeed`.  
   - `validateWaypoint` does not verify participant membership, `trip.status === 'ACTIVE'`, or `waypoint.tripPlanId === trip.tripPlanId`.  
   - `inviteFriends` allows spamming arbitrary `targetUserIds` without friendship or membership checks.
7. **Active Trip GPS Validation Bug (`ActiveTripScreen`)**  
   - `teritory/lib/features/trips/presentation/active_trip_screen.dart:119-120, 278-282` reads `detail.currentLat/Lng` (the server's *previous* recorded position) or falls back to `waypointPoints[0]` / hardcoded `LatLng(10.0889, 77.0595)` instead of `mapLocationProvider` / `LocationService`, breaking real-world GPS check-ins. Furthermore, `ActiveTripScreen` never subscribes to `SocketService.waypointStream` or `locationStream`.
8. **Ephemeral File Uploads on Render & Lack of Magic-Byte Validation**  
   - `POST /v1/upload` writes images to local `teritory-api/uploads/`, which is wiped on every Render redeploy/restart. It checks `file.mimetype` (client-spoofable) without magic-byte inspection.
9. **Full-Table Memory Exhaustion in Rankings & `InMemoryRedis` Timer Bug**  
   - `rankings.controller.js` loads all active users + `passportStamps` (and all period flags/participants) into Node memory to sort and `.slice()`.  
   - `REDIS_URL` is unset in production, so `InMemoryRedis` (`src/config/redis.js`) handles OTP limits—but `set(..., 'EX', duration)` does not clear prior `setTimeout` handles on key overwrite, causing premature TTL expiry.
10. **Zero Backend Tests & Zero CI/CD Pipelines**  
    - `teritory-api` has **0 test files** and no test runner. Neither repo has `.github/workflows/`, meaning regressions, schema drift, or accidental secret leaks are never caught automatically.

---

### 1.4 Full-Stack Architecture Overview

```mermaid
flowchart LR
    subgraph Client ["Flutter Client (teritory)"]
        UI["Feature Screens\n(Explore, Clans, Trips, Profile, Rankings)"]
        Prov["Riverpod v2 Providers\n(Auth, FlagQueue, MapLocation, Preferences)"]
        Repo["TeritoryRepository (1,366 LOC)\n& TeritoryApiService"]
        Store["FlutterSecureStorage (JWTs)\n+ SharedPreferences (Cache & FlagQueue)"]
        SockC["SocketService (socket_io_client)"]
        UI --> Prov --> Repo
        Repo --> Store
        Prov --> SockC
    end

    subgraph Backend ["Node.js / Express API (teritory-api on Render)"]
        MW["Helmet + CORS(*) + Morgan + Multer (/uploads)"]
        Auth["authenticate.js (JWT + 'teritory_secret' fallback)"]
        Mods["12 Route Modules (/v1/*)\n& Prisma Client"]
        SockS["Socket.IO Gateway\n(Unverified rooms)"]
        Cron["node-cron (tripExpiry.cron.js)\nHourly N+1 sweeps"]
        Redis["Redis / InMemoryRedis\n(OTP rate limits)"]
        MW --> Auth --> Mods
        SockS --> Mods
        Cron --> Mods
        Mods --> Redis
    end

    subgraph Data ["Data & External Services"]
        PG[("Neon Postgres\n(teritory_db — 27 tables)")]
        OSM["OSM Tiles + Nominatim + OSRM"]
    end

    Repo -- "HTTPS REST (/v1/*)" --> MW
    SockC -- "WSS (Socket.IO)" --> SockS
    UI -- "Tiles & Geocoding" --> OSM
    Mods -- "encodeURI proxy" --> OSM
    Mods -- "Prisma ORM + $queryRaw" --> PG
```

---

## 2. Backend Infrastructure & Core Framework Audit (`teritory-api`)

### 2.1 Database Schema Audit (`prisma/schema.prisma`) — 27 Models, 16 Enums

`teritory-api/prisma/schema.prisma` defines **27 models** and **16 enums** on PostgreSQL (`teritory_db`):

- **Enums (16):** `AuthProvider`, `FriendStatus`, `FriendCategory`, `ClanRole`, `CommunityRole`, `CommunityActivityType`, `TripPlanStatus`, `TripLiveStatus`, `ParticipantStatus`, `TripBadge`, `ReactionType`, `RallyStatus`, `ServiceInquiryType`, `LeaderboardScope`, `LeaderboardPeriod`, `NotificationType`.
- **Models (27):**
  - *Auth & Users:* `User` (`users`), `RefreshToken` (`refresh_tokens`)
  - *Social:* `FriendRelationship` (`friend_relationships`)
  - *Flags & Passport:* `Flag` (`flags`), `SavedFlag` (`saved_flags`), `FlagReaction` (`flag_reactions`), `FlagComment` (`flag_comments`), `PassportStamp` (`passport_stamps`)
  - *Clans & Communities:* `Clan` (`clans`), `ClanMember` (`clan_members`), `Community` (`communities`), `CommunityMember` (`community_members`), `CommunityMessage` (`community_messages`), `CommunityActivity` (`community_activities`)
  - *Expeditions & Trips:* `TripPlan` (`trip_plans`), `TripWaypoint` (`trip_waypoints`), `TripVote` (`trip_votes`), `SavedTripPlan` (`saved_trip_plans`), `Trip` (`trips`), `TripParticipant` (`trip_participants`), `WaypointValidation` (`waypoint_validations`)
  - *Rallies:* `LegendaryRally` (`legendary_rallies`), `RallyParticipant` (`rally_participants`)
  - *Services:* `ServiceProvider` (`service_providers`), `ServiceInquiry` (`service_inquiries`), `ServiceListing` (`service_listings`)
  - *Notifications:* `Notification` (`notifications`)

**Key Schema Observations:**
- **Recent Additions:** `User.flagStyle` (`Json?`), `Flag.flagStyle` (`Json?`), `Flag.isHidden` (`Boolean @default(false)`), `SavedFlag` (`@@unique([userId, flagId])`), and `ServiceInquiry` (`CALL` / `WEBSITE` / `NAVIGATE`).
- **Schema Comment vs. Controller Mismatch:** `Flag.flagStyle` carries a schema comment stating *"Never rewritten when the signature changes; a flag is historical"*, yet `users.controller.js:102-105` (`updateMyFlagStyle`) intentionally executes `prisma.flag.updateMany` to overwrite `flagStyle` across all existing user flags so style updates propagate globally.
- **Prisma Direct URL Missing:** `schema.prisma` configures only `url = env("DATABASE_URL")` without `directUrl = env("DATABASE_URL_UNPOOLED")`, while both `.env` and `render.yaml` supply Neon's `-pooler` connection string.

---

### 2.2 Express App, Middleware & Auth Guard Audit

- **`src/app.js`:** Mounts `helmet()`, `cors({ origin: '*' })`, `morgan`, `express.json()`, `/uploads` static serving (without explicit `X-Content-Type-Options: nosniff` or `Content-Disposition` hardening), `/health`, and the 12 `/v1/*` routers.
- **`express-rate-limit` Unused:** Listed in `package.json`, **never imported or mounted** anywhere in `teritory-api/src/`. Only `auth.service.js` (per-phone Redis OTP limits) and `dropFlag` (30 flags/hour DB count) perform rate limiting.
- **Joi Validation Gap:** Only `auth.routes.js` (`/send-otp`, `/verify-otp`) uses `validate(...)`. All other 11 route modules and `/auth/refresh` lack Joi request validation.
- **`src/middleware/authenticate.js`:** Hardcodes `'teritory_secret'` fallback at lines 17 and 45. Checks `user.isActive` for authenticated requests, though `refreshToken()` in `auth.service.js:154-170` omits the `isActive` check.

---

### 2.3 Redis / InMemoryRedis & Cron Job Audit

- **`src/config/redis.js`:**
  - When `REDIS_URL` is unset (current dev and `render.yaml` prod), falls back to `InMemoryRedis`.
  - **Bug:** `set(..., 'EX', duration)` schedules `setTimeout` without clearing an existing timer on key overwrite and without calling `.unref()`. Overwriting an OTP key allows the old timer to delete the fresh key prematurely.
  - When `REDIS_URL` *is* set, `ioredis` uses `lazyConnect: true` + `maxRetriesPerRequest: 1` without verifying connectivity or falling back at runtime.
- **`src/jobs/tripExpiry.cron.js`:**
  - Runs hourly in-process (`node-cron`) with **no distributed lock** (multi-instance deployments would execute duplicate expiry sweeps).
  - Performs nested N+1 queries and updates without `$transaction`, and inspects `waypoints[0]` (`orderIndex: 'desc'`) for destination validation regardless of remaining waypoints.
- **Shutdown (`src/server.js`):** Disconnects Prisma on `SIGTERM`/`SIGINT`, but does not close Socket.IO (`io.close()`) or Redis (`redis.quit()`).

---

### 2.4 Socket.IO Real-Time Gateway Audit

`src/sockets/index.js` exposes real-time rooms for communities, trips, and rallies:
- **Authentication Bypass:** Reads `socket.handshake.auth?.token || socket.handshake.query?.token` (allowing tokens in URL query strings), falls back to `'teritory_secret'`, does not check `user.isActive`, and **catches JWT/DB errors and calls `next()` anyway** (lines 17–20).
- **Room IDORs:** `join_community`, `join_trip`, and `join_rally` do not check authentication or membership. Any socket can join any `community:<id>`, `trip:<id>`, or `rally:<id>` room. `chat_typing` and `trip_location_update` check `if (user)` but do not verify room membership.

---

### 2.5 Spatial Utilities & Scoring Engine Audit

- **`src/utils/geo.js`:** Provides Haversine distance (`haversineMeters`, `haversineKm`) and bounding-box calculation (`boundingBox`) used by `flags.controller.js` (`$queryRaw` / Prisma bbox pre-filter + Haversine refinement), replacing the earlier full-table flag scans.
- **`src/utils/scoring.js`:** Centralizes point values (`POINTS`) and territory badge/rank tier calculation.

---

## 3. Backend Domain Controllers & Route Modules Deep Audit

All 12 modules are mounted under `/v1/` in `teritory-api/src/app.js`:

### 3.1 Auth & Users Modules

- **`auth` (`/v1/auth`):** `sendOtp`, `verifyOtp`, `refresh`, `logout`, `getMe`.
  - *Issues:* `devOtpAllowed()` (`auth.service.js:48-49`) enables `12345` whenever `NODE_ENV !== 'production'` or `ALLOW_DEV_OTP === 'true'`, and `verifyOtp` accepts `12345` without a prior `sendOtp`. `refreshToken()` skips `isActive`. `getMe` leaks raw `User` fields.
- **`users` (`/v1/users`):** `getMyProfile`, `updateMyProfile`, `updateTripMode`, `updateMyFlagStyle`, `deleteMyAccount`, `searchUsers`, `getFriends`, `getFriendRequests`, `sendFriendRequest`, `respondFriendRequest`, `cancelFriendRequest`, `removeFriend`, `inviteFriends`, `getUserProfile`.
  - *Issues:* `getUserProfile`, `getFriends`, `getFriendRequests`, and `getMyProfile` return raw `User` records (`phone`, `email`, `fcmToken`, `lastLatitude`, `lastLongitude`) and ignore `isPrivate`. `enrichUserWithRealStats` (`users.controller.js:10-47`) runs 5 DB queries per profile fetch plus an unawaited background `user.update`. `getUserProfile` fetches all flags for both users without `distinct` to compute mutual territories in JS. `inviteFriends` lacks friendship/membership authorization. `deleteMyAccount` performs multi-step deletes without `$transaction`.

### 3.2 Flags & Search Modules

- **`flags` (`/v1/flags`):** `dropFlag`, `updateFlag`, `deleteFlag`, `getUserFlags`, `exploreFlags`, `getSubTerritories`, `getWonders`, `getSavedFlags`, `toggleSaveFlag`, `getFlagById`, `toggleReaction`, `addKudos`, `addComment`.
  - *Strengths:* `dropFlag` enforces 30/hr rate limit, 25m duplicate guard, and the **5 km Major Flag / `> 50` hidden-spot rule**; `exploreFlags` uses `geo.js` bounding-box pre-filtering when `lat`/`lng` are supplied; `updateFlag` & `deleteFlag` enforce ownership.
  - *Issues:*
    - `exploreFlags` without `lat`/`lng` performs an unbounded `findMany` dump.
    - `getFlagById`, `getSavedFlags`, `toggleReaction`, `addComment`, and `addKudos` do not filter/block `isHidden: true`.
    - `dropFlag` counts `existingFlags` outside `$transaction` (race condition on `totalFlags`/`majorFlags`).
    - `addKudos` allows unlimited self/repeat kudos calls with no idempotency or per-user cap.
- **`search` (`/v1/search`):** `omniSearch` (`GET /v1/search`).
  - *Issues:* Does **not** filter `isHidden: false` on either `topWonders` or matching `Flag` results (`search.controller.js:16, 53`).

### 3.3 Clans & Communities Modules

- **`clans` (`/v1/clans`):** `getClans`, `getMyClans`, `getClanById`, `createClan`, `joinClan`, `leaveClan`.
  - *Issues:* Unbounded `getClans`; `joinClan`/`leaveClan` execute multi-step writes without `$transaction`.
- **`communities` (`/v1/communities`):** `listCommunities`, `getMyCommunities`, `createCommunity`, `getCommunityById`, `getCommunityMembers`, `getCommunityFeed`, `getCommunityTripPlans`, `getCommunityMessages`, `sendCommunityMessage`, `joinCommunity`, `leaveCommunity`.
  - *Issues:* `getCommunityMessages` & `sendCommunityMessage` do **not** verify `CommunityMember` membership. `listCommunities`, `getCommunityById`, `getCommunityFeed`, `getCommunityMembers`, and `getCommunityTripPlans` ignore `isPublic: false`. `joinCommunity`/`leaveCommunity` lack `$transaction`.

### 3.4 Trips, Directions & Rallies Modules

- **`trips` (`/v1/trips`):** `getTripsHub`, `getTripHistory`, `getSavedTripPlans`, `createTripPlan`, `getTripPlanById`, `voteTripPlan`, `saveTripPlan`, `startTripFromPlan`, `getActiveTrip`, `joinTrip`, `validateWaypoint`, `completeTrip`, plus `getDirections` (`directions.controller.js`).
  - *Issues:*
    - `getDirections` (`directions.controller.js:13`) interpolates `encodeURI(waypoints)` directly into the OSRM URL with no coordinate/format validation.
    - `validateWaypoint` does not verify participant membership, `trip.status === 'ACTIVE'`, or `waypoint.tripPlanId === trip.tripPlanId`.
    - `createTripPlan` does not verify `communityId` exists or caller membership; `voteTripPlan` & `completeTrip` lack `$transaction` (and `completeTrip` has N+1 participant updates).
- **`rallies` (`/v1/rallies`):** `getNearbyRallies`, `getRallyById`, `createRally`, `joinRally`, `markArrival`, `completeRally`.
  - *Issues:* Unbounded `getNearbyRallies`; `completeRally` performs N+1 updates without `$transaction`.

### 3.5 Rankings, Services, Notifications & Upload Modules

- **`rankings` (`/v1/rankings`):** `getLeaderboard`, `getMyRank`.
  - *Issues:* Loads **all** active users + `passportStamps` into Node memory, and for `WEEK`/`MONTH` loads all flags, completed trip/rally participants, and stamps globally since `since`, sorting and paginating via `.slice()`. Does not exclude `isHidden` flags.
- **`services` (`/v1/services`):** `getGearServices`, `getNearbyFood`, `recordInquiry`.
  - *Issues:* Unbounded `findMany` queries before JS distance filtering.
- **`notifications` (`/v1/notifications`):** `getNotifications`, `markRead`, `markAllRead`.
- **`upload` (`/v1/upload`):** `uploadImage` (`POST /v1/upload`).
  - *Issues:* Passes `201` as the success message helper argument in `upload.controller.js`, returning **HTTP 200** instead of `201`. Relies on `file.mimetype` (no magic-byte verification), falls back to `req.get('host')` when `PUBLIC_BASE_URL` is unset, and saves to ephemeral local disk (`uploads/`).

---

## 4. Flutter Core Architecture & State Management (`teritory/lib/core/`)

### 4.1 Dependency, Asset & Static Analysis Audit (`pubspec.yaml`)

- **SDK / Version:** `sdk: ^3.11.3`, app `version: 1.0.0+1`.
- **Static Analysis:** `flutter analyze --no-pub` passes with **0 issues** (`flutter_lints: ^6.0.0`).
- **Dependencies (17 runtime, 2 dev):** `flutter_riverpod`, `go_router`, `http`, `socket_io_client`, `connectivity_plus`, `flutter_secure_storage`, `shared_preferences`, `flutter_map`, `latlong2`, `geolocator`, `google_fonts`, `cached_network_image`, `image_picker`, `url_launcher`, `intl`, `uuid`, `cupertino_icons` (0 direct imports in `lib/`/`test/`).
- **Assets:** `assets/images/` (24 image files). `assets/data/` and `teritory_data.json` have been removed.

---

### 4.2 Secure Storage, Auth Lifecycle & Single-Flight Token Refresh

Implemented in `TeritoryApiService` (`lib/core/services/api_service.dart`) and `AuthNotifier` (`lib/core/providers/auth_provider.dart`):
- **Keystore Persistence:** Access and refresh tokens are stored in `FlutterSecureStorage` (`teritory_access_token`, `teritory_refresh_token`).
- **Legacy Migration & Safe Fallback:** `_migrateLegacyTokens()` performs a one-time migration from `SharedPreferences` and removes plaintext keys only if secure persistence succeeds. If the platform keyring throws (`_secureStorageUnavailable = true`), tokens remain **memory-only**—never falling back to plaintext `SharedPreferences`.
- **Single-Flight Refresh:** `_refreshInFlight` prevents concurrent 401 responses from double-rotating/revoking refresh tokens across `_send`, `getEnvelope`, and `uploadFile`.
- **Remaining Gaps:**
  1. A `401` when `_refreshToken == null` throws `ApiException(401)` without emitting `onUnauthorized`.
  2. `SocketService` does not refresh its handshake auth token when `TeritoryApiService` rotates the access token mid-session.

---

### 4.3 Networking, Repository Monolith & Offline Queue/Cache

- **`AppConfig` (`lib/core/config/app_config.dart`):** Defaults to `https://teritory-api.onrender.com/v1` (`API_BASE_URL`) and `https://teritory-api.onrender.com` (`SOCKET_URL`) with a 60s `requestTimeout` for Render cold starts. `appVersion` is manually mirrored from `pubspec.yaml`.
- **`TeritoryRepository` (`lib/core/services/teritory_repository.dart`, 1,366 lines):** Covers all ~55 backend endpoints + Nominatim geocoding.
  - *Issues:* Large single-file monolith with static `.instance` singletons; stale comment at line 285 (`/// Legacy mock-fallback getter...`); `searchOmni`/`searchFlags` silently swallow errors; `toggleFlagReaction`/`completeTrip`/`fetchDirections` return default values on unexpected payloads instead of throwing; `cacheSavedFlags`/`cacheSavedPlans` calls are unawaited.
- **Duplicate Model Pairs:** `lib/core/models/` retains parallel legacy-named and API-named models (`User` vs `ApiUser`, `FlagItem`/`FriendFlag` vs `ApiFlag`, `ClanMember` vs `ApiClanMember`, `TripCompletion` vs `TripHistoryEntry`), and older `fromJson` factories use unsafe `as String` / `DateTime.parse` casts.
- **Offline Storage (`SharedPreferences`, non-sensitive only):** `PreferenceStore`, `OfflineCacheService`, `PendingFlagStore` (account-scoped offline flag queue), and `map_animation_catalog.dart`.

---

### 4.4 Routing, Location Service & Socket Client

- **`AppRouter` (`lib/core/router/app_router.dart`):** `GoRouter` watching `authStatusProvider` (`restoring -> /splash`, `signedOut -> /login`, `signedIn -> /explore`) with a 5-branch `StatefulShellRoute.indexedStack` (`/explore`, `/clans`, `/trips`, `/rankings`, `/profile`).
- **`LocationService` (`lib/core/services/location_service.dart`):** `geolocator` wrapper producing honest `MapLocation` states (`isDeviceLocation`, `isStale`, `notice`) with 50m distance filter and 45s silence notice.
- **`SocketService` (`lib/core/services/socket_service.dart`):** Emits/listens for `new_message`, `user_typing`, `waypoint_validated`, and `participant_location`. Currently only `new_message` is consumed by UI providers.

---

### 4.5 Unified Flag Renderer, Motion Clock & Custom Chrome

- **`FlagClothPainter` (1,231 lines) & `TeritoryFlag` (513 lines):** Single unified rendering pipeline from `36px` map pins (`FlagPinFlag`) to `FlagStudioScreen` previews. Includes `FlagTerrainBase` (rocky hillock for minor/user flags vs. obsidian lava volcano for Major Wonders), `FlagMotionHost`/`FlagMotionScope` (shared `FlagMotionClock` ticker across all pins), WCAG contrast ink (`FlagStyleCatalog.foregroundOn`), and `MediaQuery.disableAnimations` support.
- **`SeaWaveNavBar` (`lib/core/widgets/sea_wave_nav_bar.dart`, 501 lines):**
  - *Issues:* `_MainScaffold` in `app_router.dart` never passes `isDark` (always light mode); `_SeaWavePainter` has a redundant `isDark` ternary (`Color(0xFF38BDF8)` in both branches, lines 256–258), runs `_waveLoopController.repeat()` without checking `MediaQuery.disableAnimations`, and caches `Paint`/size in `static` fields rather than instance fields.

---

## 5. Flutter Feature Screens & UI/UX Audit (`teritory/lib/features/`)

### 5.1 Auth (`SplashScreen`, `LoginScreen`)

- **`SplashScreen` (`/splash`):** Displays brand logo and session restoration state driven by `AuthStatus.restoring`.
- **`LoginScreen` (`/login`):** Phone input (`+91` default for 10-digit numbers) + 6-digit OTP input (`POST /auth/send-otp` & `/verify-otp`).
  - *Gaps:* No "Resend OTP" button/cooldown timer once `_otpSent == true`; footer Terms/Privacy text is non-interactive plain `Text` instead of links to `/profile/settings/terms` and `/profile/settings/privacy`.

---

### 5.2 Home, Explore, Constellation, Omni-Search & Flag Studio

- **`HomeMapScreen` (`/explore`):**
  - OSM tiles with Midnight Oceanic / Daylight White theme (`mapThemeProvider`), `_flagZoomScale` (`0.78^(13 - zoom)` clamped `[0.18, 1.0]`, avatar-only `< 10.5`), `MarkerLayer(rotate: true)` inside `FlagMotionHost`.
  - `_groupOverlappingFlags` (`<= 35m`), fanning (`<= 4` pins at zoom `>= 14.0`), `_buildClusterFlagPin` + `_showSpotExplorersSheet(useRootNavigator: true)`.
  - `_DeepHoldMarker` (`Listener` + `800ms` hold, `120ms` ring delay, `18px` drift tolerance) + `FlagTerrainBase`.
  - Bottom nav clearance: `padding.bottom + 76` CTA, `+ 138` carousel, `+ 236` FAB stack. *(Minor gap: `_MapStatusBanner` still uses hardcoded `bottom: 160`.)*
- **`SpotConstellationScreen`:** Nested concentric-ring map (`capacity = 8 + ring*6`), `PolylineLayer` connectors, `All`/`Friends`/`My Flags`/`Major Wonders` chips, `rotate: true`, carousel + recenter.
- **`ExpeditionOmniSearchSheet`:** 250ms debounced omni-search (`All`, `Places & Flags`, `Explorers`, `Clans`) + Nominatim geocoding.
- **`DropFlagModal`:** Enforces client-side 5 km Major Flag gate (`exploreFlagsProvider`, `<= 150m` spot count `<= 50`), multipart photo upload (`/v1/upload`), and offline fallback to `FlagQueueNotifier` + `FlagQueueSyncScope`.
- **`FlagStudioScreen`, `FlagPreviewScreen`, `EpicFlagStakingCeremony` (5-beat 4600ms cinematic), `LiveFlagDetailSheet`:** `LiveFlagDetailSheet` supports delete (`_deleteFlagWithConfirmation`), while full edit/hide/show lives in `FlagManagementScreen`.

---

### 5.3 Profile, Flag Management, Worldwide Map, Rankings & Wonders

- **`ProfileScreen` (`/profile`):** Live `myProfileProvider` + `userFlagsProvider`, `_SignatureFlagCard`, `"Manage Territory Flags"` CTA, inline `_FootprintMap` (`MapTourEngine` + `FlagTerrainBase` + `effectiveStyle`), `_StampsShelf`, filterable `_FlagListCard`. *(Minor bug: `CachedNetworkImage.errorWidget` uses `flag.flagStyle` instead of `effectiveStyle`.)*
- **`FlagManagementScreen`:** Full-screen map with `All`/`Major`/`Minor`/`Hidden` filters, `<`/`>` flag traversal at zoom `14.5`, hidden opacity `0.58`, and edit/hide/show/photo-swap/delete sheet (`PATCH /flags/:id`, `DELETE /flags/:id`) invalidating global providers.
- **`WorldwideFlagMapScreen` & `MapAnimationSettingsScreen`:** Live `MapTourEngine` (8 transitions), `FlagTerrainBase`, `ApiFlag.effectiveStyle`.
- **`FriendProfileScreen`:** Mutuals, clans, inline map. *(Minor gaps: omits `FlagTerrainBase`/`FlagMotionHost`/`effectiveStyle`; mutual `commonStates` maps from `flag.city`.)*
- **`LeaderboardScreen` (`/rankings`):** Light `TeritoryColors` topographic canvas, 7 scopes, 3 periods, paginated feed, floating HUD, collapsible ledger.
- **`WondersCatalogScreen` (`/wonders`):** Live `/flags/wonders` progress header & continent chips.
- **`SettingsScreen` & `InfoPageScreen`:** Stale copy in `InfoPageScreen.privacy()` claims account deletion is disabled, even though `SettingsScreen` actively supports `DELETE /users/me`.

---

### 5.4 Clans & Communities

- **`ClanBrowserScreen` (`/clans`) & `ClanDetailScreen` (`/clans/:clanId`) & `CreateClanSheet`:**
  - *Issues:* `ClansNotifier` filters purely client-side instead of passing `search`/`region` to `GET /clans`; `Nearby` sort (`clan_browser_screen.dart:80`) hardcodes `'india'`, `'kerala'`, `'south'`, `'asia'`; `CreateClanSheet` uses a raw URL field (no `ImagePicker`); `_MemberTile` uses `NetworkImage` without `onBackgroundImageError`.
- **`CommunityDetailScreen`, `CommunityChatScreen`, `CommunityMembersScreen`, `CommunityCreateScreen`:**
  - *Issues:* `CommunityDetailScreen`'s embedded Chat tab lacks photo upload & image bubble rendering, whereas standalone `CommunityChatScreen` (`/chat`) supports both—and `/chat` and `/members` routes are unreachable from `CommunityDetailScreen`. Neither chat auto-scrolls or calls `sendTyping`. Trip Plans tab cards lack `onTap` to `/trips/:tripId`, don't show `hasVoted`, and push `TripPlannerScreen` via `MaterialPageRoute` instead of GoRouter. `CommunityCreateScreen` uses a raw URL field for cover image.

---

### 5.5 Trips, Active Trip, Rally, Services & Notifications

- **`TripsHubScreen`, `TripPlannerScreen`, `TripPlanDetailScreen`, `ActiveTripScreen`, `SavedPlansScreen`, `TripHistoryScreen`, `TripCompletionCard`:**
  - *Critical Issues:*
    - `TripCompletionCard` (`trip_completion_card.dart:165, 188`) has empty `() {}` stubs on **Share** and **Story** buttons.
    - `ActiveTripScreen` (`active_trip_screen.dart:119-120, 278-282`) validates waypoints using server `detail.currentLat/Lng` or `waypointPoints[0]` / hardcoded `LatLng(10.0889, 77.0595)` instead of `mapLocationProvider` / `LocationService`, and **never subscribes** to `SocketService.waypointStream` or `locationStream`.
    - `ActiveTripScreen` `CircleLayer` uses `radius: 40` pixels instead of `useRadiusInMeter: true`; `TripsHubScreen` calculates active trip progress by elapsed hours while `ActiveTripScreen` uses validated stops.
    - `TripPlannerScreen` sends straight-line Haversine distance/days to `POST /trips/plans` instead of OSRM `distanceM`/`durationS`; `ReorderableListView.builder` embeds `index` in `ValueKey`; duplicate Save buttons exist in `AppBar` and `bottomNavigationBar`.
    - `TripPlanDetailScreen._forkPlan` omits `orderIndex`; `SavedPlansScreen` "Plan Route" doesn't pre-populate the selected flag.
- **`LegendaryRallySheet`:** `_arrive()` reads `mapLocationProvider` (though `_RallyDetailSheet` footer still displays outdated copy claiming *"the app has no device-location plugin yet"*).
- **`GearServiceSheet` & `ServiceProviderSheet`:** Displays explicit banner that in-app booking is unavailable; Google Maps URI includes empty `&destination_place_id=`; verified badge omitted in detail header; no `RefreshIndicator`.
- **`NotificationsScreen` (`/notifications`) & `NotificationBell`:** Optimistic read/read-all works, but `_open` (`notifications_screen.dart:109-143`) drops `/user/`, `/communities/`, and `/rallies/` `actionUrl`s into the fallback snackbar, and lacks Socket.IO push updates and pagination.

---

## 6. Cross-Cutting Architectural Synthesis & End-to-End System Integration

### 6.1 Complete Client-Server Endpoint Contract Matrix

| Module | Endpoint | Client Caller (`TeritoryRepository` / `TeritoryApiService`) | Auth / Guard Status | Known Gap |
|---|---|---|---|---|
| **Auth** | `POST /v1/auth/send-otp` | `sendOtp` | Public + Redis phone limit | Dev OTP `12345` active when `ALLOW_DEV_OTP=true` or `NODE_ENV !== 'production'` |
| **Auth** | `POST /v1/auth/verify-otp` | `loginWithOtp` | Public + Redis attempt limit | `12345` bypasses `sendOtp` check |
| **Auth** | `POST /v1/auth/refresh` | `TeritoryApiService` | Refresh token SHA-256 | Missing `user.isActive` check & Joi schema |
| **Auth** | `POST /v1/auth/logout`, `GET /v1/auth/me` | `logout`, `getMe` | Bearer JWT | `getMe` returns raw `User` |
| **Users** | `GET /v1/users/me`, `PATCH /v1/users/me`, `PATCH /v1/users/me/trip-mode`, `DELETE /v1/users/me` | `fetchMyProfileOrThrow`, `updateMyProfile`, `updateTripMode`, `deleteMyAccount` | Bearer JWT | `deleteMyAccount` lacks `$transaction`; 5-query stats on `GET /me` |
| **Users** | `PATCH /v1/users/me/flag-style` | `updateMyFlagStyle` | Bearer JWT | Updates `User.flagStyle` + all user `Flag`s in `$transaction` |
| **Users** | `GET /v1/users/:userId`, `GET /v1/users/search`, `POST /v1/users/invites` | `fetchUserProfile`, `searchUsers`, `sendInvites` | Bearer JWT | **PII leak** (`phone`, `email`, `fcmToken`, `lastLat/Lng`); ignores `isPrivate`; `invites` lacks authz |
| **Friends** | `GET /v1/users/friends`, `/requests`, `POST /request`, `/requests/:id/respond`, `DELETE /requests/:id`, `DELETE /:id` | `fetchFriends`, `fetchFriendRequests`, `sendFriendRequest`, `respondFriendRequest`, `cancelFriendRequest`, `removeFriend` | Bearer JWT | Raw `User` PII leak in `friends` & `requests` |
| **Flags** | `POST /v1/flags`, `PATCH /v1/flags/:id`, `DELETE /v1/flags/:id` | `dropFlag`, `updateFlag`, `deleteFlag` | Bearer JWT | `dropFlag` stats count outside `$transaction` |
| **Flags** | `GET /v1/flags`, `/explore`, `/sub-territories`, `/wonders`, `/saved`, `/:id`, `/search` | `fetchUserFlags`, `fetchExploreFlags`, `fetchSubTerritories`, `fetchWonders`, `fetchSavedFlags`, `fetchFlagDetail`, `searchFlags` | Optional/Bearer JWT | Unbounded `explore` without coords; `/:id` & `/saved` ignore `isHidden` |
| **Flags** | `POST /v1/flags/:id/save`, `/reactions`, `/kudos`, `/comments` | `toggleSaveFlag`, `toggleFlagReaction`, `addFlagKudos`, `addFlagComment` | Bearer JWT | Ignores `isHidden`; `kudos` uncapped |
| **Search** | `GET /v1/search` | `searchOmni` | Optional JWT | `topWonders` & flag search ignore `isHidden: false` |
| **Clans** | `GET /v1/clans`, `/my`, `/:id`, `POST /clans`, `/:id/join`, `/:id/leave` | `fetchClansLive`, `fetchMyClanIds`, `fetchClanDetail`, `createClan`, `joinClan`, `leaveClan` | Bearer JWT | Unbounded `GET /clans`; join/leave non-atomic |
| **Communities** | `GET /v1/communities`, `/mine`, `/:id`, `/:id/members`, `/:id/feed`, `/:id/trip-plans`, `/:id/messages`, `POST /`, `/:id/messages`, `/join`, `/leave` | `community_*` methods | Bearer JWT | Chat lacks membership check; `isPublic: false` ignored |
| **Trips** | `GET /v1/trips/hub`, `/history`, `/plans/saved`, `/plans/:id`, `/:id`, `/directions`, `POST /plans`, `/plans/:id/start`, `/save`, `/vote`, `/:id/join`, `/validate-waypoint`, `/complete` | `trips_*` methods & `fetchDirections` | Bearer JWT | OSRM `encodeURI` injection; `validateWaypoint` lacks authz/status check |
| **Rallies** | `GET /v1/rallies/nearby`, `/:id`, `POST /`, `/:id/join`, `/:id/arrive`, `/:id/complete` | `fetchNearbyRallies`, `fetchRallyDetail`, `createRally`, `joinRally`, `markRallyArrival`, `completeRally` | Bearer JWT | Unbounded `/nearby`; `completeRally` N+1 |
| **Rankings** | `GET /v1/rankings`, `GET /v1/rankings/me` | `fetchRankings`, `fetchMyRank` | Optional/Bearer JWT | Loads all active users + stamps into Node RAM |
| **Services** | `GET /v1/services/gear`, `/nearby-food`, `POST /v1/services/:id/inquiry` | `fetchGearServices`, `fetchNearbyFood`, `recordServiceInquiry` | Optional/Bearer JWT | Unbounded `findMany` before JS filter |
| **Notifications** | `GET /v1/notifications`, `PATCH /:id/read`, `/read-all` | `fetchNotifications`, `markNotificationRead`, `markAllNotificationsRead` | Bearer JWT | No pagination; no Socket push |
| **Upload** | `POST /v1/upload` | `uploadImage` | Bearer JWT + Multer | Returns HTTP `200` instead of `201`; no magic-byte check; ephemeral disk |

---

### 6.2 Test Suite Inventory & Coverage Audit

- **Backend (`teritory-api/`):** **0 test files**, no `test` or `lint` script, no Jest/Vitest/Supertest installed. *(Root `/home/akhilva/onway-api/tests/test_api.py` targets legacy `onway-api` on `:3000`, not Teritory.)*
- **Frontend (`teritory/test/`):** **28 test files** (`107` source declarations -> **111 runtime test cases** across 6 `group` blocks; 0 `integration_test/` files):
  - **Pure Unit Tests (6 files, 49 `test` cases):** `explore_location_query_test.dart` (4), `flag_style_test.dart` (27), `home_search_and_location_flags_test.dart` (2), `location_service_test.dart` (6), `pending_flag_queue_test.dart` (8), `preferences_test.dart` (2).
  - **Mixed Unit + Widget (1 file, 3 cases):** `expedition_omni_search_test.dart` (2 `test` + 1 `testWidgets`).
  - **Hermetic Widget Tests (10 files, 31 `testWidgets` declarations -> 35 runtime cases):** `community_create_error_test.dart` (2), `epic_flag_staking_ceremony_test.dart` (4), `flag_management_screen_test.dart` (1), `flag_painter_test.dart` (7), `flag_surfaces_test.dart` (6 declarations / 10 runtime cases across 5 viewports), `friend_profile_screen_widget_test.dart` (1), `leaderboard_screen_widget_test.dart` (1), `spot_constellation_screen_test.dart` (1), `widget_test.dart` (1, now wrapped in `ProviderScope`), `worldwide_flag_map_screen_test.dart` (7).
  - **Live API / Socket E2E Smoke Tests (11 files, 24 `test` cases):** `live_auth_smoke_test.dart` (4), `live_flows_smoke_test.dart` (9, includes Socket.IO), `live_invites_smoke_test.dart` (1), `live_notifications_smoke_test.dart` (1), `live_profile_smoke_test.dart` (2), `live_rally_smoke_test.dart` (1), `live_rankings_smoke_test.dart` (1), `live_services_smoke_test.dart` (2), `live_sub_spots_smoke_test.dart` (1), `live_trip_plan_flow_test.dart` (1), `live_wonders_smoke_test.dart` (1).
  - **Important Caveat:** Because `AppConfig.baseUrl` defaults to `https://teritory-api.onrender.com/v1`, running `flutter test test/live_*.dart` without `--dart-define=API_BASE_URL=http://localhost:4000/v1` executes against **live production** and mutates `teritory_db`.

---

### 6.3 CI/CD, Deployment & Infrastructure Audit (`render.yaml`, Docker, Neon)

- **CI/CD:** No `.github/` directory exists in the workspace root, `teritory/`, or `teritory-api/`.
- **Render Blueprint (`/home/akhilva/onway-api/render.yaml`):**
  - Two `free`-plan web services in `ohio` tracking `develop` on `PORT=10000`: `onway-api` (`neondb`) and `teritory-api` (`teritory_db`).
  - `teritory-api` sets `ALLOW_DEV_OTP: "true"`, omits `REDIS_URL`, and stores Neon DB URLs and JWT secrets in git.
- **Dockerfiles & PM2:**
  - `teritory-api/Dockerfile` uses `node:20-alpine` (vs. Node 22 LTS in `teritory-api/README.md`), exposes `PORT=4000`.
  - `ecosystem.config.js` & `deploy_teritory.sh` configure PM2 (`teritory-api` on `PORT=4000`, `500M` restart cap) and `prisma db push --accept-data-loss`.
- **Neon Postgres:** Project `cool-pond-82585350`, `us-east-2` (Ohio), default branch `production`, catalog isolation between `neondb` and `teritory_db`.

---

## 7. Consolidated Master Remediation & Implementation Roadmap

### 7.1 P0 — Immediate Security & Data-Integrity Blockers

1. **Disable Dev OTP in Production & Rotate Secrets:**
   - Remove `ALLOW_DEV_OTP: "true"` from `render.yaml`, rotate all Neon DB credentials and JWT secrets out of git into Render secret env vars.
   - Fix `devOtpAllowed()` in `teritory-api/src/modules/auth/auth.service.js:48-49` to `process.env.ALLOW_DEV_OTP === 'true' && process.env.NODE_ENV !== 'production'`, and require `sendOtp` before `verifyOtp`.
   - Remove the `'teritory_secret'` fallback in `auth.service.js`, `authenticate.js`, and `sockets/index.js` (fail fast on startup if `JWT_SECRET` is missing).
2. **Harden CORS & Socket.IO Authentication:**
   - Replace `origin: '*'` in `src/app.js` and `src/server.js` with an explicit `ALLOWED_ORIGINS` allowlist.
   - Reject invalid/missing JWTs in `src/sockets/index.js` instead of calling `next()`, verify `user.isActive`, stop accepting tokens via query string, and enforce `CommunityMember` / `TripParticipant` / `RallyParticipant` membership on `join_*`, `chat_typing`, and `trip_location_update`.
3. **Eliminate PII Leaks & Enforce `Flag.isHidden`:**
   - Introduce explicit public Prisma `select` projections (`id`, `name`, `avatarUrl`, `bio`, `flagStyle`, stats) in `getUserProfile`, `getFriends`, `getFriendRequests`, and `exploreFlags`, and respect `User.isPrivate`.
   - Filter `isHidden: false` (unless `flag.userId === req.user?.id`) in `getFlagById`, `omniSearch`, `getSavedFlags`, `toggleReaction`, `addComment`, `addKudos`, and `rankings`.
4. **Add Missing Authorization & Input Validation:**
   - Enforce `CommunityMember` checks on community chat and `isPublic: false` visibility across community endpoints.
   - Validate `validateWaypoint` (participant membership, `trip.status === 'ACTIVE'`, matching `tripPlanId`), `inviteFriends` (friendship/membership), and `getDirections` (strict `lat,lng;lat,lng` regex before calling OSRM).
   - Add Joi schemas across the remaining 11 backend route modules and `/auth/refresh`.

### 7.2 P1 — Functional Bugs, Authorization & Real-Time Wiring

1. **Fix `ActiveTripScreen` GPS & Live Socket Streams:**
   - Read `mapLocationProvider` / `LocationService` inside `_validateWaypoint` instead of stale `detail.currentLat/Lng` or `LatLng(10.0889, 77.0595)`.
   - Subscribe `ActiveTripScreen` to `SocketService.waypointStream` and `locationStream`.
   - Use `useRadiusInMeter: true` on the waypoint `CircleLayer` and align progress calculations between `TripsHubScreen` and `ActiveTripScreen`.
2. **Complete Trip & Community UX Gaps:**
   - Implement **Share** and **Story** handlers in `TripCompletionCard` (`trip_completion_card.dart:165, 188`).
   - Unify `CommunityDetailScreen`'s embedded chat tab with `CommunityChatScreen` (photo upload + image rendering + auto-scroll + `sendTyping`), wire `onTap` on trip plan cards, and use GoRouter for `TripPlannerScreen`.
   - Update `NotificationsScreen._open` to handle `/user/`, `/communities/`, and `/rallies/` routes, and update `InfoPageScreen.privacy()` copy to reflect active `DELETE /users/me` support.
   - Pass `isDark` from `AppRouter` to `SeaWaveNavBar`, respect `MediaQuery.disableAnimations`, and fix `ProfileScreen._FlagListCard` error widget to use `effectiveStyle`.
3. **Fix `TeritoryApiService` & `SocketService` Token Sync:**
   - Emit `onUnauthorized` when `401` occurs with `_refreshToken == null`; update `SocketService` auth token after token rotation.

### 7.3 P2 — Performance, Scalability & Persistent Storage

1. **Move Uploads to Object Storage (S3 / R2 / Neon Object Storage):** Replace ephemeral `teritory-api/uploads/` disk storage, add magic-byte MIME validation, and return HTTP `201` from `uploadImage`.
2. **Optimize Rankings & Cron Jobs:**
   - Replace in-memory `rankings.controller.js` full-table loads with SQL `ORDER BY ... LIMIT/OFFSET` + `COUNT(*)` and period aggregates.
   - Add `take` pagination caps to `exploreFlags`, `getClans`, `getNearbyRallies`, and `services`.
   - Wrap `dropFlag`, `joinClan`/`leaveClan`, `joinCommunity`/`leaveCommunity`, `voteTripPlan`, `completeTrip`, `completeRally`, and `deleteMyAccount` in `prisma.$transaction`.
   - Replace `InMemoryRedis` in production with managed Redis (`REDIS_URL`), fix `InMemoryRedis` timer cleanup on overwrite, and add distributed locking + graceful shutdown (`io.close()`, `redis.quit()`).

### 7.4 P3 — Architecture Cleanup, Testing & CI/CD

1. **Backend Test Suite:** Add Jest/Vitest + Supertest tests in `teritory-api/` covering auth/OTP guards, `isHidden` visibility, 5 km Major Flag rule, PII projection checks, and trip/community authorization.
2. **CI/CD Pipeline (`.github/workflows/`):** Add automated `flutter analyze`, offline `flutter test` (excluding `live_*` unless pointed at local test DB), and backend lint/test gates on PRs.
3. **Flutter Core Refactor:** Split 1,366-line `TeritoryRepository` into feature-scoped repositories, consolidate duplicate legacy/API model pairs (`User` vs `ApiUser`, `FlagItem` vs `ApiFlag`), and enforce `directUrl` in `prisma/schema.prisma`.
