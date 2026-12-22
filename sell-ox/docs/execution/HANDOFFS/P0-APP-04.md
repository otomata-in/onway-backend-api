# Handoff Report — P0-APP-04: Flutter `core/router` Constants/Deep Links & `core/location` Pure Geo Math

- **WP ID:** `P0-APP-04`
- **Wave:** `W1`
- **Agent Role:** `Flutter Spatial & Routing Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T10:02:51Z`
- **Completed (UTC):** `2026-12-22T10:21:45Z`

---

## 1. Summary of Changes Made

- **Canonical Route Constants & Guard Predicates (`app/lib/core/router/route_paths.dart` — `00 §12`, `DEC-001 PCC-12-Flutter`, `07 §4.2–4.3`):**
  - Defined `RoutePaths` constants and URI-encoded path builders for all canonical routes (`/splash`, `/onboarding`, `/force-update`, `/suspended`, `/login`, `/login/otp`, `/explore`, `/browse`, `/search`, `/search/image`, `/listing/:id`, `/listing/:id/gallery`, `/compare`, `/seller/:id`, `/sell`, `/sell/draft/:id`, `/deals`, `/deals/:conversationId`, `/inbox/agent-actions`, `/me`, `/me/listings`, `/me/saved`, `/me/alerts`, `/me/ai`, `/me/verification`, `/me/settings`, `/notifications`, `/assistant`), 5 shell tab branch keys (`bottomTabBranches`), `redirectAliases`, `isKnownCanonicalPath`, and `isProtected`.
- **Deep-Link Normalization & Open-Redirect Sanitizer (`app/lib/core/router/deep_link_normalizer.dart` — `00 D-18`, `DEC-001 REC-04`, `07 §4.3–4.4`, `08 §0 #1`):**
  - Implemented `DeepLinkNormalizer.toRouterPath` and `DeepLinkNormalizer.normalize` handling Dart's `sellox://<host-segment>/<path>` URI parsing as well as `https://sellox.app/...`, `https://www.sellox.app/...` (plus secondary associated domains `sellox.in` / `www.sellox.in`), resolving all 5 redirect aliases (`/auth/login` -> `/login`, `/auth/otp` -> `/login/otp`, `/deals/agent-actions` -> `/inbox/agent-actions`, `/me/connect-ai` -> `/me/ai`, `/me/notifications` -> `/notifications`) and falling back to `/explore` on untrusted hosts or unknown routes.
  - Implemented `DeepLinkNormalizer.sanitizeInternalRedirect` blocking open-redirect vectors (`//evil.com`, `///evil.com`, `/\evil.com`, `/%2f/evil.com`, `http://...`, `https://...`, `javascript:...`, `data:...`, `sellox://...`, CR/LF injection, and `/login` self-loops).
  - Exported `pendingDeepLinkProvider` (`PendingDeepLinkNotifier`) for cold-start `/splash` deep-link holding (`08 §1.3`).
- **Pure WGS84 Geodesic Math & Polygon Validators (`app/lib/core/location/geo_math.dart` — `00 D-22`, `07 §8.4–8.5`, `12 §5.1 SP-01..03`):**
  - Implemented pure-Dart `haversineMeters` (`haversineDistanceMeters`), spherical/Gaussian-ellipsoidal `polygonAreaSqMeters` (`sphericalPolygonAreaSqMeters`), `sqMetersToCents` (`/ 40.468564224`), `centsToSqMeters`, `sqMetersToSqFt` (`* 10.7639104`), `sqMetersToAcres`, `signedRingArea`, `ensureClosedCounterClockwiseRing`, iterative/adaptive `ramerDouglasPeucker` (`<= 64` vertex guarantee matching `GeoPolygonSchema.max(64)`), `segmentsIntersect`, and `hasSelfIntersection` bow-tie/foldback detector.
- **Screen-Space Map Pin Declutterer (`app/lib/core/location/pin_collision_filter.dart` — `04 §2.4`, `07 §8.2 #3`, `AGENTS.md §4`):**
  - Implemented `PinCollisionFilter` projecting `LatLng` candidates at `zoom` into Web Mercator pixels (`76×32dp` default price-pill boxes), prioritizing `isSelected` -> `isPromoted` (capped at `<= 30` promoted viewport slots) -> `PinVerdictRank.good` -> newest (`updatedAtEpochMs`) -> `id`, enforcing the `<= 200` visible pin budget and tracking collapsed `+N` counts per anchor.
- **Unit Test Suite (`app/test/unit/core/geo_and_deeplink_test.dart`):**
  - Verifies `sellox://` and `https://sellox.app` normalization, all 5 redirect aliases, open-redirect blocking, 10-cent Kazhakkoottam parcel spherical area (`10.0 ± 0.05` cents, `4,356 sq ft`), Technopark-to-Kazhakkoottam Haversine distance (`~1,452.5 m`), CCW ring closure, RDP `<= 64`-vertex simplification, bow-tie self-intersection detection, and `PinCollisionFilter` priority + `<= 200` budget enforcement.

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `app/lib/core/router/route_paths.dart`
- `app/lib/core/router/deep_link_normalizer.dart`
- `app/lib/core/location/geo_math.dart`
- `app/lib/core/location/pin_collision_filter.dart`
- `app/test/unit/core/geo_and_deeplink_test.dart`

**Actual `git status --short --untracked-files=all` Output (for `P0-APP-04` owned paths):**
```text
?? app/lib/core/location/geo_math.dart
?? app/lib/core/location/pin_collision_filter.dart
?? app/lib/core/router/deep_link_normalizer.dart
?? app/lib/core/router/route_paths.dart
?? app/test/unit/core/geo_and_deeplink_test.dart
```
- **Out-of-Scope Files Modified:** `None`.

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit):**
```bash
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze lib/core/api/dio_providers.dart lib/core/api/endpoints.dart lib/core/api/app_failure.dart lib/core/api/interceptors lib/core/api/models lib/core/storage lib/core/router lib/core/location && flutter test --reporter compact test/unit/core/dio_refresh_test.dart test/unit/core/geo_and_deeplink_test.dart
```

**Exit Code:** `0`

**Verbatim Output:**
```text
Analyzing 8 items...
No issues found! (ran in 3.6s)
00:02 +16: All tests passed!
```

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added:**
  - `package:sellox/core/router/route_paths.dart`: `RoutePaths`
  - `package:sellox/core/router/deep_link_normalizer.dart`: `DeepLinkNormalizer`, `PendingDeepLinkNotifier`, `pendingDeepLinkProvider`
  - `package:sellox/core/location/geo_math.dart`: `GeoMath`, `haversineMeters`, `haversineDistanceMeters`, `polygonAreaSqMeters`, `sphericalPolygonAreaSqMeters`, `sqMetersToCents`, `centsToSqMeters`, `sqMetersToSqFt`, `sqMetersToAcres`, `signedRingArea`, `ensureClosedCounterClockwiseRing`, `ramerDouglasPeucker`, `segmentsIntersect`, `hasSelfIntersection`
  - `package:sellox/core/location/pin_collision_filter.dart`: `ScreenPoint`, `PinVerdictRank`, `MapPinCandidate<T>`, `CollapsedPinDot<T>`, `PinCollisionResult<T>`, `PinCollisionFilter`
- **Downstream Integration Note for `W3` (`P0-APP-06`) & `W4` (`ExploreMapScreen` / `SellWizardScreen`):** `app_router.dart` should wire `DeepLinkNormalizer.toRouterPath` + `DeepLinkNormalizer.sanitizeInternalRedirect` + `RoutePaths.redirectAliases` + `pendingDeepLinkProvider`.
- **Contract Change Escalations:** `None`.

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Exact Verification Command executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`02 §3` / `07 §2.1`) and zero leaked PII/secrets/private coordinates.
- [x] Bilingual (`en`/`ml`) parity and `WCAG 2.1 AA` guidelines respected.

