# Handoff — `P1-APP-08` (Flutter Explore Map Feature — `features/explore/`)

- **Wave:** `W4`
- **Status:** Complete
- **Route Export:** `exploreRoutes` (`/explore`) + exported `discoveryFilterProvider` in `app/lib/features/explore/explore_routes.dart` (ready for W5 `P1-APP-20` wiring in `app_router.dart`).

## Files Created
- `app/lib/features/explore/domain/discovery_filter_state.dart` — Shared pure-Dart `DiscoveryFilterState` (`mode`, `categoryKey`, `listingType`, `priceMin`, `priceMax`, `conditions`, `attributes`, `center`, `radiusKm`, `query`, `sort`, `bbox`, `polygon`, `resetForMode`, `clearFacets`, `toMapQueryParams`, `toSearchQueryParams`).
- `app/lib/features/explore/domain/explore_models.dart` — Pure-Dart `ExploreViewportCacheSnapshot` and `ExploreRepository` interface.
- `app/lib/features/explore/data/explore_repository.dart` — `ExploreRepositoryImpl` backed by `apiDioProvider` (`GET /v1/map/listings`, `GET /v1/search`) and `DiskJsonCache` (`last_explore_viewport_{mode}`, 24h TTL).
- `app/lib/features/explore/application/discovery_filter_provider.dart` — Shared `discoveryFilterProvider` listening to `modeSwitchEpochProvider` to reset mode-scoped facets while preserving map center and locality.
- `app/lib/features/explore/application/explore_map_controller.dart` — `ExploreMapState` and `ExploreMapController` (`300ms` pan debounce, `CancelToken` abort on pan/mode change/dispose, `<= 30` promoted pin cap, `visibleExactBoundaryPins` gated strictly to `zoom >= 15 && LocationPrecision.exact`, offline cached-area fallback, bidirectional loop-guarded `selectFromPin` / `selectFromCarouselIndex`).
- `app/lib/features/explore/presentation/explore_strings.dart` — Bilingual `en` / `ml` UI strings.
- `app/lib/features/explore/presentation/widgets/sx_map_peek_carousel.dart` — `SxMapPeekCarousel` (loop-guarded horizontal `PageView` with `RepaintBoundary` cards and auto-expanded Malayalam/text-scale height) and `SxClusterMarker`.
- `app/lib/features/explore/presentation/widgets/sx_radius_selector_sheet.dart` — Radius selector modal (`1..50 km` slider + `[1, 3, 5, 10, 25, 50]` km presets).
- `app/lib/features/explore/presentation/screens/explore_map_screen.dart` — `ExploreMapScreen` with `FlutterMap`, `CachedTileProvider`, `bootstrapProvider.mapTileAttribution`, `CircleLayer` (radius + `APPROXIMATE` privacy ring), `PolygonLayer` (`real_estate` `EXACT` polygons at `z >= 15`), `PinCollisionFilter`-filtered `RepaintBoundary` `SxPricePin`s, `SxOfflineBanner`, `ModeTopBar`, quick filter chips, `"Search this area"` pill, `"List View"` parity button (`-> /browse`), and synced `SxMapPeekCarousel`.
- `app/lib/features/explore/explore_routes.dart` — Exports `exploreRoutes` and `discoveryFilterProvider`.
- `app/test/unit/features/explore_test.dart` — Unit and widget tests.

## Verification
```bash
cd /home/akhilva/onway-api/sell-ox/app && \
  flutter analyze lib/features/explore lib/features/browse lib/features/search test/unit/features/explore_test.dart test/unit/features/browse_test.dart test/unit/features/search_test.dart && \
  flutter test test/unit/features/explore_test.dart test/unit/features/browse_test.dart test/unit/features/search_test.dart
```
- Result: `No issues found!` and `00:04 +16: All tests passed!` (zero errors, zero warnings, zero infos).
- Did NOT edit `pubspec.yaml`, `app_router.dart`, or ARB files. Did NOT run `flutter pub get`.
