# Handoff — P1-APP-12 (`features/listing/`)

## Status
Completed and verified (`flutter analyze` 0 issues, `flutter test` 4/4 passed).

## Touched Files
- `app/lib/features/listing/domain/listing_models.dart`
- `app/lib/features/listing/data/listing_repository.dart`
- `app/lib/features/listing/application/listing_providers.dart`
- `app/lib/features/listing/presentation/listing_strings.dart`
- `app/lib/features/listing/presentation/widgets/mode_specific_blocks.dart`
- `app/lib/features/listing/presentation/screens/listing_detail_screen.dart`
- `app/lib/features/listing/presentation/screens/listing_gallery_screen.dart`
- `app/lib/features/listing/listing_routes.dart`
- `app/test/unit/features/listing_test.dart`

## Exported Routes (for W5 `P1-APP-20`)
- `listingRoutes` -> `/listing/:id`, `/listing/:id/gallery`

## Acceptance Criteria Covered
- Swipeable hero carousel with `"Taken in Sell-Ox"` provenance badge + fullscreen pinch-zoom gallery (`InteractiveViewer` 1.0–4.0x) with IST capture timestamp.
- Mode-specific blocks: `real_estate` cents/sqft/acres converter & `₹/cent`/`₹/sqft`, `motors` interactive EMI estimator, `gadgets`/`appliances`/`furniture` spec callouts (battery health bar, bill/box/warranty seals, pickup size).
- `flutter_map` mini-map rendering fuzzed `APPROXIMATE` radius circle (`approxRadiusMeters`) or `EXACT` plot boundary polygon.
- Seller trust card navigating to `/seller/:id` (zero raw phone/email).
- Similar listings horizontal rail.
- `listingViewTrackerProvider` firing `POST /v1/listings/:id/view` once per session and skipping owner views.
- Report modal sheet (`SCAM`, `MISLEADING`, `OFFENSIVE`, `OTHER`).
- Guest auth gate redirecting unauthenticated Chat/Watch/Report actions to `/login?from=/listing/:id`.
- Bilingual `en`/`ml` helper strings (`ListingStrings`).
- Zero edits to `pubspec.yaml`, `app_router.dart`, or ARB files.

## Verification Output
```
Analyzing 8 items...
No issues found! (ran in 3.4s)
00:03 +18: All tests passed!
```
