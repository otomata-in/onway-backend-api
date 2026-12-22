# HANDOFF — P1-APP-05 (`features/ai_connect/` — `/me/ai`)

- **Status:** Complete
- **Wave:** `W3`
- **Owned Files Created:**
  - `app/lib/features/ai_connect/domain/ai_connect_models.dart`
  - `app/lib/features/ai_connect/data/ai_connect_repository.dart`
  - `app/lib/features/ai_connect/application/ai_connect_controller.dart`
  - `app/lib/features/ai_connect/presentation/ai_connect_strings.dart`
  - `app/lib/features/ai_connect/presentation/screens/connect_ai_screen.dart`
  - `app/lib/features/ai_connect/ai_connect_routes.dart` (`aiConnectRoutes`)
  - `app/test/unit/features/ai_connect_test.dart`

## Summary of Implementation
- Follows strict 4-layer feature tree (`domain` pure Dart, `data` Dio repository, `application` Riverpod `Notifier`, `presentation` widgets).
- Enforces Phase 1 read-only PAT scopes (`listings:read`, `market:read`, `account:read`) in both UI (`_CreatePatSheet`) and repository (`DioAiConnectRepository.createPat`). Phase 2 write scopes are visibly disabled with `"Phase 2"` badge.
- Show-once plaintext PAT (`newlyMintedPatProvider`) lives strictly in volatile RAM, renders in `ShowOncePatCard` with copy guard, auto-injects into 1-tap snippets while active, and clears on dismiss or screen `dispose()`.
- Provides 1-tap config snippets for **Claude Desktop**, **Claude.ai**, **Gemini CLI**, **ChatGPT**, **Cursor**, and **VS Code** plus copyable bilingual `"Try asking your AI"` prompts.
- Lists `McpAuditLog` rows from `GET /v1/me/mcp-activity` with tool filters, pagination, IST timestamps, latency, and result counts.
- Supports 1-tap single PAT revoke (`DELETE /v1/me/api-tokens/:id`) and destructive **Revoke All** (`POST /v1/me/api-tokens/revoke-all` with fallback to per-token delete on 404/405).
- Uses bilingual `en`/`ml` helper strings (`AiConnectStrings`) ready for W5 `P1-APP-21` ARB consolidation. Does **not** edit `pubspec.yaml`, `app_router.dart`, or ARB files.

## Verification Output
Command:
```bash
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze lib/features/ai_connect lib/features/verification lib/features/settings test/unit/features/ai_connect_test.dart test/unit/features/verification_test.dart test/unit/features/settings_test.dart && flutter test test/unit/features/ai_connect_test.dart test/unit/features/verification_test.dart test/unit/features/settings_test.dart
```
Result:
- `flutter analyze`: `No issues found! (ran in 4.7s)`
- `flutter test`: `00:07 +10: All tests passed!` (includes 4 tests in `ai_connect_test.dart`).

## Notes for Integration
- W5 `P1-APP-20` should wire `aiConnectRoutes` into `app_router.dart`.
- W5 `P1-APP-21` should consolidate `AiConnectStrings` into ARB files.
- Open Contract Change Requests: None.
