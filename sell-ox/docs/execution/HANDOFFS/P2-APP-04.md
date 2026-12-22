# Handoff: P2-APP-04 — Sell Wizard Phase 2 Additions (`features/sell/`)

**Status:** COMPLETE  
**Date:** 2026-12-22  

## Summary
Added modular, exported Phase 2 components inside `app/lib/features/sell/` following existing Sell-Ox design tokens (`SellOxColors`, `SellOxTypography`, `SellOxModeThemeExtension`), bilingual `en`/`ml` layout safety, and `>= 48dp` touch targets.

## Files Created
- `app/lib/features/sell/domain/sell_p2_models.dart` — `AiDraftStatus`, `AiDraftFieldSuggestion`, `AiDraftState`, `VideoAttachmentDescriptor`, `VideoValidationError`, `VideoAttachmentValidationResult`, `VideoAttachmentValidator` (`<= 60s`, `<= 100 MB`, MP4/MOV/WebM, max 1 video), `VoiceDescriptionHelper` (`en_IN` / `ml_IN`), `PrePublishHintSeverity`, `PrePublishHint`, and `PrePublishHintEvaluator`.
- `app/lib/features/sell/application/ai_draft_controller.dart` — `AiDraftDataSource`, `AiDraftPollResult`, `AiDraftController` (`StateNotifier<AiDraftState>` driving `"Auto-fill with AI"`, polling, accept/accept-all, and manual fallback on timeout/error), and Riverpod providers (`aiDraftDataSourceProvider`, `aiDraftControllerProvider`).
- `app/lib/features/sell/presentation/widgets/ai_draft_card.dart` — `AiDraftCard` (`"Auto-fill with AI"` CTA, polling progress indicator, `"AI suggested"` confidence chips, manual fallback with Retry / Continue manually).
- `app/lib/features/sell/presentation/widgets/voice_description_button.dart` — `VoiceDescriptionButton` bilingual (`en`/`ml`) dictation toggle helper.
- `app/lib/features/sell/presentation/widgets/short_video_slot.dart` — `ShortVideoSlot` attachment slot and inline validation error display.
- `app/lib/features/sell/presentation/widgets/pre_publish_hints_banner.dart` — `PrePublishHintsBanner` non-blocking quality/price hints banner.
- `app/lib/features/sell/sell_p2_exports.dart` — Barrel export file.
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

