# Handoff — `P1-APP-18` (`features/saved/` — `/me/saved`)

## Status
Completed and verified (zero analyzer issues, all unit tests passing).

## Files Touched
- `app/lib/features/saved/domain/saved_models.dart`
- `app/lib/features/saved/data/saved_repository.dart`
- `app/lib/features/saved/application/saved_controller.dart`
- `app/lib/features/saved/presentation/saved_strings.dart`
- `app/lib/features/saved/presentation/screens/saved_items_screen.dart`
- `app/lib/features/saved/saved_routes.dart` (exports `savedRoutes`)
- `app/test/unit/features/saved_test.dart`

## Scope Delivered
- **`/me/saved` Watchlist:** Displays watched items via `SxListingCard` with grid/list toggle, `priceAtWatchInr` vs current `priceInr` delta pill (e.g. `"-₹5,000 since saved (-10%)"` + strikethrough watched price; safely hidden for `GIVEAWAY` `0` and price increases), dimmed `SOLD`/`EXPIRED`/`REMOVED` state with `"Find Similar"` (`/browse`) and quick `"Remove"` unwatch buttons.
- Optimistic `Dismissible` swipe-to-unwatch & heart toggle with 5s Undo snackbar (`PUT /v1/watchlist/:listingId`).
- Offline cached read fallback via `DiskJsonCache` (`watchlist_v1`) with `SxOfflineBanner`.
- Compare multi-select mode (max 4 items) launching `/compare?ids=...`.
- Bilingual `en`/`ml` helper strings in `SavedStrings`.
- Exported `savedRoutes` for W5 `P1-APP-20` wiring (did not touch `app_router.dart`, `pubspec.yaml`, or ARB files).

## Verification Output
```text
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze lib/features/me lib/features/saved lib/features/alerts test/unit/features/me_test.dart test/unit/features/saved_test.dart test/unit/features/alerts_test.dart && flutter test test/unit/features/me_test.dart test/unit/features/saved_test.dart test/unit/features/alerts_test.dart
Analyzing 6 items...
No issues found! (ran in 3.4s)
00:02 +26: All tests passed!
```

## Open Contract Change Requests
None.
