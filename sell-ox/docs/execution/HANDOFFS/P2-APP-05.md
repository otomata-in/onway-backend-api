# Handoff: P2-APP-05 — Deals & Chat Phase 2 Additions (`features/deals/`)

**Status:** COMPLETE  
**Date:** 2026-12-22  

## Summary
Added modular, exported Phase 2 components inside `app/lib/features/deals/` following existing Sell-Ox design tokens (`SellOxColors`, `SellOxTypography`, `SellOxModeThemeExtension`), `InrFormatter`, bilingual `en`/`ml` layout safety, and `>= 48dp` touch targets.

## Files Created
- `app/lib/features/deals/domain/deals_p2_models.dart` — `kOfferExpiryDuration` (`48h`), `DealOfferStatus`, `DealOffer` (expiry/countdown helpers), `MaskedCallBridgeState` (`tel:` bridge URI without exposing raw phone numbers), `ChatScamRiskLevel`, and `ChatScamWarning` (`advancePaymentDefault`).
- `app/lib/features/deals/presentation/widgets/sx_offer_card.dart` — `SxOfferCard` inline structured Offer card supporting Send/Counter/Accept/Decline/Withdraw actions, `48h` expiry countdown pill, formatted INR amount, and optional exchange note.
- `app/lib/features/deals/presentation/widgets/masked_call_button.dart` — `MaskedCallButton` privacy-preserving `tel:` relay call button with `chat-only` toggle.
- `app/lib/features/deals/presentation/widgets/sx_chat_scam_banner.dart` — `SxChatScamBanner` non-blocking, high-contrast bilingual `SYSTEM` risk warning banner with `Semantics(liveRegion: true)`.
- `app/lib/features/deals/deals_p2_exports.dart` — Barrel export file.
- `app/test/unit/features/p2_sell_and_deals_widgets_test.dart` — Shared unit & widget test suite.

## Untouched (Per Scope)
- `app_router.dart` and all feature folders outside `features/sell/` and `features/deals/`.

## Verification
```text
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze lib/features/sell lib/features/deals test/unit/features/p2_sell_and_deals_widgets_test.dart && flutter test test/unit/features/p2_sell_and_deals_widgets_test.dart
Exit code: 0
Analyzing 3 items... No issues found! (ran in 2.3s)
00:03 +13: All tests passed!
```

