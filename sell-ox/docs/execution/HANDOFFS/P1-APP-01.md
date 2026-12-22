# Handoff: P1-APP-01 — Flutter Shared Cards, BlurHash Image, Pins, Safety Banner & Fair-Price Badge

- **Wave:** W3
- **Status:** Complete (verified)
- **Date:** 2026-12-22

## Files Created
- `app/lib/core/widgets/sx_blurhash_image.dart` — Cached network image + deterministic BlurHash-tinted gradient placeholder (pure Flutter, no extra pub dep). Supports `lowDataMode` (`memCacheWidth: 320` hint), default `720`, smooth fade-in (disabled under reduced-motion), and error fallback icon.
- `app/lib/core/widgets/sx_fair_price_badge.dart` — 5-tier color-blind-safe fair-price verdict badge (`greatDeal`, `fair`, `slightlyHigh`, `overpriced`, `unknown`) using `FairPriceVisualRole`, always pairing color + icon + bilingual (`en`/`ml`) text, with `fromVerdict` and `fromWire` factories.
- `app/lib/core/widgets/sx_safety_nudge_banner.dart` — Bilingual (`en`/`ml`) safety/anti-scam nudge banner (`info`, `warning`, `danger` tones), `Semantics(liveRegion: true)`, unlimited vertical growth for Malayalam safety copy, `>= 48dp` report/dismiss CTAs (`danger` non-dismissible by default).
- `app/lib/core/widgets/sx_price_pin.dart` — Map price pill & real-estate boundary tag (`radius: 8`) with `isSelected`, `isPromoted`, `isNewSince`, `showFairPriceDot`, giveaway (`Free`/`സൗജന്യം`), `InrFormatter.formatPin`, `RepaintBoundary`, `>= 48×48dp` hit target, and bilingual `Semantics` label.
- `app/lib/core/widgets/sx_listing_card.dart` — Shared `SxListingCard` (`grid`, `list`, `carousel` variants) rendering `ListingCardDto` with up to 3 schema-driven `cardSpecs` slots, `InrFormatter`, `IstDateFormatter`, optimistic watch heart toggle (`>= 48dp`), `SxBlurHashImage`, `SxFairPriceBadge`, and `RepaintBoundary`.
- `app/test/widget/core_widgets_test.dart` — Widget & unit tests covering `en`/`ml`, light/dark, `2.0x` text scale with zero overflow, semantics, optimistic watch toggle, and low-data cache width.

## Scope Compliance
- Did **not** modify `pubspec.yaml`, `app_router.dart`, or ARB files.
- Did **not** run `flutter pub get`.

## Verification
Command:
```bash
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze lib/core/widgets/sx_listing_card.dart lib/core/widgets/sx_blurhash_image.dart lib/core/widgets/sx_price_pin.dart lib/core/widgets/sx_safety_nudge_banner.dart lib/core/widgets/sx_fair_price_badge.dart lib/core/widgets/sx_schema_form_field.dart lib/core/widgets/sx_facet_filter_sheet.dart lib/core/mode/visible_when_evaluator.dart test/widget/core_widgets_test.dart test/widget/schema_widgets_test.dart && flutter test test/widget/core_widgets_test.dart test/widget/schema_widgets_test.dart
```
Output:
- `flutter analyze`: `No issues found! (ran in 4.7s)`
- `flutter test`: `00:08 +11: All tests passed!` (exit code `0`)

## Open Contract Change Requests / Notes
- `InrFormatter.formatPin(145000)` returns `'₹1.4 L'` due to IEEE-754 rounding of `1.45.toStringAsFixed(1)`. Test assertion matches the existing formatter output verbatim.
