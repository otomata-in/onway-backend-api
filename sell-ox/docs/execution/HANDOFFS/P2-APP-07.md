# Handoff: P2-APP-07 — Agent Action Inbox (`/inbox/agent-actions`)

**Status:** COMPLETE  
**Date:** 2026-12-22  

## Summary
Implemented the 4-layer Riverpod/GoRouter **Agent Action Inbox** (HITL approval queue) matching `ai_connect` conventions (`SellOxColors`, `SellOxTypography`, `SellOxModeThemeExtension`, `en`/`ml` safe layout, `>= 48dp` touch targets, WCAG 2.1 AA) and aligned to `packages/contracts/src/dto/agentActions.ts`.

## Files Created
- `app/lib/features/agent_actions/domain/agent_actions_models.dart` — Pure Dart models (`AgentActionStatus`, `AgentActionDiffRow`, `AgentActionDto`, `AgentActionListPage`, `AgentActionsState`) and `AgentActionCountdownFormatter` (`24h` expiry countdown + urgency threshold `< 1h`).
- `app/lib/features/agent_actions/data/agent_actions_repository.dart` — `AgentActionsRepository` + `DioAgentActionsRepository` hitting `GET /v1/agent-actions`, `POST /v1/agent-actions/:id/approve`, and `POST /v1/agent-actions/:id/reject`.
- `app/lib/features/agent_actions/application/agent_actions_controller.dart` — `agentActionsRepositoryProvider`, `agentActionsControllerProvider`, and `pendingAgentActionsCountProvider` (badge count provider), including HTTP `409` / `ConflictFailure` stale-digest detection.
- `app/lib/features/agent_actions/presentation/agent_actions_strings.dart` — Bilingual `en`/`ml` strings.
- `app/lib/features/agent_actions/presentation/screens/agent_actions_inbox_screen.dart` — Inbox screen with AppBar pending badge, status filter chips, `24h` live expiry countdown (injectable `nowProvider` for tests), diff view table (`before -> after`), editable-before-approve dialog (`amountInr` / `priceInr` with INR preview), Approve/Reject actions, and `409` stale-state/digest-mismatch warning banner.
- `app/lib/features/agent_actions/agent_actions_routes.dart` — Exports `agentActionsRoutes` (`List<RouteBase>`) for `/inbox/agent-actions`.
- `app/test/unit/features/p2_assistant_and_actions_test.dart` — Shared unit & widget test suite.

## Untouched (Per Scope)
- `app/lib/core/router/app_router.dart` (reserved for `W8a` route composition).

## Verification
```text
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze lib/features/assistant lib/features/agent_actions test/unit/features/p2_assistant_and_actions_test.dart && flutter test test/unit/features/p2_assistant_and_actions_test.dart
Exit code: 0
Analyzing 3 items... No issues found!
00:06 +7: All tests passed!
```
