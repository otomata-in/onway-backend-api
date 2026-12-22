# Handoff: P2-APP-03 (Listing Fair-Price IQR, History, RiskSignal & Q&A)

## Status
Completed (verified with `flutter analyze` and `flutter test`).

## Files Added
- `app/lib/features/listing/domain/listing_p2_models.dart`
  - `PriceHistoryEventKind`, `PriceHistoryEvent`
  - `RiskSignalSeverity`, `ListingRiskSignal` (bilingual `en`/`ml` title & body)
  - `ListingQaItem` (`answeredByOwner` badge support)
- `app/lib/features/listing/presentation/widgets/p2_listing_widgets.dart`
  - `SxFairPriceIqrBar` (P25–P75 IQR range bar with verdict badge & `"Why?"` trigger)
  - `SxFairPriceWhySheet` (comparable count, radius km, window days, median, explanation)
  - `SxPriceHistoryTimeline` (collapsible price/relist history with IST date formatting)
  - `SxRiskSignalBanner` (non-dismissible wrapper over `SxSafetyNudgeBanner` with `dismissible: false`)
  - `SxPublicQaThread` (buyer ask button, `Owner` / `ഉടമ` badge, `"Ask AI"` handoff chip)

## Verification
- `flutter analyze lib/features/listing ...` — 0 errors, 0 warnings.
- `flutter test test/unit/features/p2_discovery_listing_widgets_test.dart` — passed across `en`/`ml` and light/dark themes with zero overflow.
