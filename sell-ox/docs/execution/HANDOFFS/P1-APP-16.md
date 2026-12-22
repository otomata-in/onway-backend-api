# Handoff — P1-APP-16: Flutter Deals Hub & Realtime Chat Thread (`features/deals/`)

## Status
Completed and verified (`flutter analyze`: 0 issues; `flutter test`: 7/7 passing in `deals_test.dart`).

## Owned Files Created
- `app/lib/features/deals/deals_routes.dart` — exports `dealsRoutes` (`/deals`, `/deals/:conversationId`) for W5 `P1-APP-20` wiring into `app_router.dart`.
- `app/lib/features/deals/domain/deals_models.dart` — pure Dart immutable models (`DealsRoleFilter`, `DealsInboxStatusFilter`, `MessageDeliveryStatus`, `DealCounterparty`, `DealListingSummary`, `ChatMessage`, `ConversationSummary`, `ConversationsPage`, `MessagesPage`, `DealsUnreadSummary`).
- `app/lib/features/deals/data/deals_repository.dart` — REST client over `apiDioProvider` (`/v1/conversations`, `/v1/conversations/:id`, `/v1/conversations/:id/messages`, `/v1/conversations/:id/read`, `/v1/conversations/:id/archive`, `/v1/notifications/unread-count`, `/v1/users/:id/block`, `/v1/reports`, `/v1/listings/:id/mark-sold`).
- `app/lib/features/deals/application/deals_inbox_controller.dart` — `DealsInboxController` with SWR `DiskJsonCache` hydration, All/Buying/Selling + Open/Archived + opt-in mode-scope filters (no forced reset on `activeModeProvider` switch), unread & pending `AgentAction` counters, `/rt` live thread reordering & patching (`message:new`, `conversation:updated`, `listing:status_changed`, `agent_action:new`, `agent_action:updated`), and optimistic archive/unarchive.
- `app/lib/features/deals/application/chat_thread_controller.dart` — `ChatThreadController` (`StateNotifierProvider.autoDispose.family`) with optimistic `TEXT`/`IMAGE` send (`clientTempId` + `Idempotency-Key`), `PresignedUploadManager` (`purpose: 'CHAT'`), duplicate-free reconciliation, retry preserving exact `idempotencyKey`, throttled `/rt` typing indicator, `message:read` receipts, reconnect `?after=` backfill, and archive/block/report/mark-sold actions.
- `app/lib/features/deals/presentation/deals_strings.dart` — bilingual `en`/`ml` helper strings including localized buyer & seller quick replies (`DealsStrings.quickReplies`).
- `app/lib/features/deals/presentation/screens/deals_inbox_screen.dart` — `/deals` screen with `ModeTopBar`, `SxOfflineBanner`, conditional `AgentAction` pending banner, role/status/mode-scope filter chips, swipe-to-archive with Undo snackbar, tabular prices & unread badges.
- `app/lib/features/deals/presentation/screens/chat_thread_screen.dart` — `/deals/:conversationId` screen with counterpart header + typing status, overflow menu (`Mark Sold`, `Archive`, `Report`, `Block User`), sticky listing context bar, reverse `ListView`, message bubbles with delivery ticks & failed tap-to-retry, `SxSafetyNudgeBanner` (`SxSafetyBannerTone.danger`) for `riskWarnings`, localized quick-reply strip, photo picker, and blocked-thread composer guard.
- `app/test/unit/features/deals_test.dart` — 7 unit tests covering canonical routes, bilingual quick replies, `/rt` `message:new` reordering & unread increment, optimistic archive, optimistic `TEXT` send reconciliation & `message:read` promotion, reconnect `?after=` backfill, and block/typing emissions.

## Verification Output
```
flutter analyze lib/features/sell lib/features/deals test/unit/features/sell_test.dart test/unit/features/deals_test.dart
No issues found! (ran in 4.0s)

flutter test test/unit/features/sell_test.dart test/unit/features/deals_test.dart
00:02 +21: All tests passed!
```

## Notes / Follow-ups for W5
- Wire `dealsRoutes` into `app/lib/core/router/app_router.dart` in `P1-APP-20`.
- Consolidate `DealsStrings` into ARB bundles in `P1-APP-21`.
- No edits made to `pubspec.yaml`, `app_router.dart`, or ARB files. No Contract Change Requests required.

