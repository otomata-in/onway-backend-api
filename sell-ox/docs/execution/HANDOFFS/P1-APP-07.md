# HANDOFF — P1-APP-07 (`features/settings/` — `/me/settings`)

- **Status:** Complete
- **Wave:** `W3`
- **Owned Files Created:**
  - `app/lib/features/settings/domain/settings_models.dart`
  - `app/lib/features/settings/data/settings_repository.dart`
  - `app/lib/features/settings/application/settings_controller.dart`
  - `app/lib/features/settings/presentation/settings_strings.dart`
  - `app/lib/features/settings/presentation/screens/settings_screen.dart`
  - `app/lib/features/settings/settings_routes.dart` (`settingsRoutes`)
  - `app/test/unit/features/settings_test.dart`

## Summary of Implementation
- Follows strict 4-layer feature tree (`domain` pure Dart, `data` Dio repository, `application` Riverpod `Notifier`, `presentation` widgets).
- Implements runtime `en` ↔ `ml` language switch updating `localeProvider` immediately and syncing `PATCH /v1/me` + best-effort `POST /v1/me/devices`.
- Includes System / Light / Dark appearance selector, Night Map preference (`Auto 6 PM–6 AM IST`, `Always Dark`, `Match App`), and Low-Data Mode switch.
- Includes default `LocationPrecision` (`APPROXIMATE` / `EXACT`), `showPhoneOnApproved` toggle, notification category switches, Phase 2 Quiet Hours label, and Blocked Users sheet with `GET /v1/me/blocks` + Unblock (`DELETE /v1/users/:id/block`).
- Implements DPDP `Export My Data` (`POST /v1/me/export`), Log Out with optional all-devices checkbox, and Account Erasure (`DELETE /v1/me`) requiring typed uppercase `DELETE` confirmation and surfacing `409 CONFLICT` active deal warnings clearly.
- Renders bilingual IT Rules 2021 Grievance Officer & Prohibited Items Legal view backed by `GET /v1/meta/legal` with offline defaults (`wavelet.in@gmail.com`, Ack <= 24h, Resolution <= 15d).
- Exports `settingsRoutes` for W5 `P1-APP-20` wiring. Does **not** edit `pubspec.yaml`, `app_router.dart`, or ARB files.

## Verification Output
Command:
```bash
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze lib/features/ai_connect lib/features/verification lib/features/settings test/unit/features/ai_connect_test.dart test/unit/features/verification_test.dart test/unit/features/settings_test.dart && flutter test test/unit/features/ai_connect_test.dart test/unit/features/verification_test.dart test/unit/features/settings_test.dart
```
Result:
- `flutter analyze`: `No issues found! (ran in 4.7s)`
- `flutter test`: `00:07 +10: All tests passed!` (includes 3 tests in `settings_test.dart`).

## Notes for Integration
- W5 `P1-APP-20` should wire `settingsRoutes` into `app_router.dart`.
- W5 `P1-APP-21` should consolidate `SettingsStrings` into ARB files.
- Open Contract Change Requests: None.
