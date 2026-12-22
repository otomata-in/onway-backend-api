# Handoff: P2-APP-02 (Browse Best Value, Rails, Visual & Voice Search)

## Status
Completed (verified with `flutter analyze` and `flutter test`).

## Files Added / Updated
- `app/lib/features/browse/domain/browse_p2_models.dart`
  - `BrowseSortHelper` (`best_value` wire mapping, `supportedSorts`, bilingual subtitles)
  - `DiscoveryRailKind`, `DiscoveryRailItem`, `DiscoveryRailSection` (`Recently viewed` / `Because you saved`)
- `app/lib/features/browse/presentation/widgets/p2_discovery_rails.dart`
  - `SxDiscoveryRails` horizontal bilingual cards reusing `InrFormatter` and `SxFairPriceBadge`
- `app/lib/features/browse/presentation/widgets/sort_selector_sheet.dart`
  - Updated `supportedSorts` to reference `BrowseSortHelper.supportedSorts` (now includes `SortOrder.bestValue`)
- `app/lib/features/search/domain/search_p2_models.dart`
  - `VisualSearchStatus`, `VisualSearchState`, `VoiceSearchLocaleTag` (`en-IN` / `ml-IN`)
- `app/lib/features/search/presentation/widgets/p2_search_inputs.dart`
  - `SxVisualSearchCard` (idle / picking / analyzing / ready / error states, retry & clear)
  - `SxVoiceSearchButton` (`en-IN` / `ml-IN` locale badge, listening state, locale toggle, `>= 48dp` targets)

## Verification
- `flutter analyze lib/features/browse lib/features/search ...` — 0 errors, 0 warnings.
- `flutter test test/unit/features/p2_discovery_listing_widgets_test.dart` — passed across `en`/`ml` and light/dark themes with zero overflow.
