# Handoff Report — P1-APP-03: Flutter Foreground Location Service & Bounded Map Tile Disk Cache

- **WP ID:** `P1-APP-03`
- **Wave:** `W3`
- **Agent Role:** `Flutter Geo & Map Infrastructure Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T11:49:04Z`
- **Completed (UTC):** `2026-12-22T11:51:45Z`

---

## 1. Summary of Changes Made

- Implemented `app/lib/core/location/location_service.dart` (`01 §3`, `01 §9.4`, `07 §8`):
  - Acquires a single foreground `whileInUse` GPS fix via `geolocator` behind injectable `GeolocatorAdapter` (zero background GPS permissions, zero continuous streams).
  - Degrades cleanly to manual locality override or canonical Technopark default (`8.5581, 76.8816`) on disabled service, denied / `deniedForever` permission, timeout, or error.
  - Exposes Riverpod `geolocatorAdapterProvider` and `locationServiceProvider`.
- Implemented `app/lib/core/location/cached_tile_provider.dart` (`07 §8.1`, offline `/explore` `J-22`):
  - `CachedTileProvider extends TileProvider` compatible with `flutter_map: ^8.1.1`.
  - Default `CacheManagerTileStore` backed by `flutter_cache_manager` (`Config('sellox_map_tiles', stalePeriod: 7d, maxNrOfCacheObjects: 1800)`).
  - Includes deterministic `BoundedLruTileCacheStore` enforcing `maxEntries`, `maxBytes`, and `stalePeriod` expiration pruning.
  - Serves fresh cache hits immediately, refreshes stale entries when online, and gracefully falls back to stale cached bytes when offline/failing.
- Added unit tests in `app/test/unit/core/location_service_test.dart` (9 tests covering GPS fix, permission flows, manual locality/Technopark fallbacks, LRU/byte/age eviction, stale offline fallback, and `flutter_map` `ImageProvider` integration).

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `app/lib/core/location/location_service.dart`
- `app/lib/core/location/cached_tile_provider.dart`
- `app/test/unit/core/location_service_test.dart`

**Actual `git status --short` Output (scoped to WP owned paths):**
```text
?? app/lib/core/location/cached_tile_provider.dart
?? app/lib/core/location/location_service.dart
?? app/test/unit/core/location_service_test.dart
```
- **Out-of-Scope Files Modified:** `None` (`pubspec.yaml`, `app_router.dart`, and ARB files untouched; `flutter pub get` not run).

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit):**
```bash
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze lib/core/location/location_service.dart lib/core/location/cached_tile_provider.dart lib/core/realtime lib/core/api/upload test/unit/core/location_service_test.dart test/unit/core/realtime_and_upload_test.dart && flutter test test/unit/core/location_service_test.dart test/unit/core/realtime_and_upload_test.dart
```

**Exit Code:** `0`

**Verbatim Output:**
```text
Analyzing 6 items...                                            
No issues found! (ran in 3.4s)
00:04 +0: ... acquires single whileInUse GPS fix when permission granted       
00:04 +1: ... once when permission denied and succeeds on whileInUse grant     
00:04 +2: ... degrades cleanly to Technopark default when permission denied    
00:04 +3: ... degrades to manual locality without prompting on deniedForever   
00:04 +4: ... cleanly when location services disabled or fix times out         
00:04 +5: ... evicts least-recently-used entries when maxEntries exceeded      
00:04 +6: ... evicts oldest entries when maxBytes exceeded and prunes expired  
00:04 +7: ... cache hits and falls back to stale tile when offline (J-22)      
00:04 +8: ... returns CachedTileImageProvider with resolved flutter_map URL    
00:05 +16: All tests passed!
```

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added:** `kTechnoparkDefaultCenter`, `kTechnoparkDefaultLocality`, `LocationFixSource`, `LocationFailureReason`, `LocationResolution`, `GeolocatorAdapter`, `DeviceGeolocatorAdapter`, `LocationService`, `geolocatorAdapterProvider`, `locationServiceProvider`, `MapTileCacheConfig`, `CachedTileRecord`, `TileCacheStore`, `CacheManagerTileStore`, `BoundedLruTileCacheStore`, `CachedTileProvider`, `CachedTileImageProvider`.
- **Open Assumptions or Deferred Edge Cases:** None.
- **Contract Change Escalations (if any):** None.

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Exact Verification Command executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`07 §2.1`) and zero background GPS / private coordinate leakage.
- [x] Bilingual (`en`/`ml`) parity and `WCAG 2.1 AA` guidelines respected (N/A for headless core infrastructure).
