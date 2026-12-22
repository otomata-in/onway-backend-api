# Handoff — P1-APP-15: Flutter Sell Wizard & Real Estate Plot Boundary Drawer (`features/sell/`)

## Status
Completed and verified (`flutter analyze`: 0 issues; `flutter test`: 14/14 passing in `sell_test.dart`).

## Owned Files Created
- `app/lib/features/sell/sell_routes.dart` — exports `sellRoutes` (`/sell`, `/sell/draft/:id`) for W5 `P1-APP-20` wiring into `app_router.dart`.
- `app/lib/features/sell/domain/sell_models.dart` — pure Dart immutable models (`SellWizardStep`, `SellMediaItem`, `SellLocationPoint`, `LocalitySuggestion`, `ThiruvananthapuramServiceArea`, `BoundaryAreaSummary`, `SellDraftState` with `toJson`/`fromJson` and `toBoundaryGeoJson` CCW normalization).
- `app/lib/features/sell/data/sell_repository.dart` — REST client over `apiDioProvider` (`/v1/listings`, `/v1/listings/:id`, `/v1/listings/:id/publish`, `/v1/listings/:id/media/order`, `/v1/media/:id`, `/v1/localities/search`).
- `app/lib/features/sell/application/sell_draft_controller.dart` — `SellDraftController` (`StateNotifierProvider.family` keyed by `draftId` for strict mode-switch isolation `J-03`), `400ms` local offline auto-save via `draftDiskJsonCacheProvider` + reconnect `flushPendingSync()`, `PresignedUploadManager` integration (`takenInApp`), drag reorder + last-active-photo delete guard, `real_estate` boundary vertex operations with `geo_math.dart` self-intersection guard and spherical `cents`/`sqft` calculation, `condition = null` enforcement for `real_estate`, `priceInr = 0` lock for `GIVEAWAY`.
- `app/lib/features/sell/presentation/sell_strings.dart` — bilingual `en`/`ml` helper strings (`SellStrings.of(isMl)`).
- `app/lib/features/sell/presentation/widgets/sell_boundary_drawer.dart` — interactive `flutter_map` (`CachedTileProvider`) plot boundary drawer with vertex tap-to-add, undo/clear, live tabular `cents`/`sqft` badge, self-intersection error state, one-tap `"Apply area to listing"`, and `APPROXIMATE` privacy warning.
- `app/lib/features/sell/presentation/screens/sell_wizard_screen.dart` — 5-step schema-driven wizard (`Photos`, `Specs`, `Location`, `Price`, `Review`) enforcing `phoneVerified` gate, concrete mode/category picker when entering from `all`, `SxSchemaFormField` dynamic attributes, `APPROXIMATE`/`EXACT` privacy toggle (`RadioGroup`), `InrFormatter` live readout & missing-zero warning, `SxOfflineBanner`, `PopScope` save/discard sheet, and post-publish celebration view.
- `app/test/unit/features/sell_test.dart` — 14 unit tests covering routes, TVM boundary, missing-zero warning, spherical `cents`/`sqft` & bow-tie guard, bilingual strings, concrete mode picker, `real_estate` condition nulling & `GIVEAWAY` price lock, debounced offline auto-save & restore, reconnect flush, active photo deletion guard, media reordering, upload fallback, and `429 QUOTA_EXCEEDED`.

## Verification Output
```
flutter analyze lib/features/sell lib/features/deals test/unit/features/sell_test.dart test/unit/features/deals_test.dart
No issues found! (ran in 4.0s)

flutter test test/unit/features/sell_test.dart test/unit/features/deals_test.dart
00:02 +21: All tests passed!
```

## Notes / Follow-ups for W5
- Wire `sellRoutes` into `app/lib/core/router/app_router.dart` in `P1-APP-20`.
- Consolidate `SellStrings` into ARB bundles in `P1-APP-21`.
- No edits made to `pubspec.yaml`, `app_router.dart`, or ARB files. No Contract Change Requests required.

