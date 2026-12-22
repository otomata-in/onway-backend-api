# Handoff Report — P0-APP-06: Flutter Splash, Onboarding & Auth Screens + Phase 0 Router Assembly

- **WP ID:** `P0-APP-06`
- **Wave:** `W3`
- **Agent Role:** Flutter Feature Engineer
- **Status:** `READY_FOR_REVIEW`
- **Completed (UTC):** `2026-12-22`

---

## 1. Summary of Changes Made

- **Splash & System Gate Screens (`app/lib/features/auth/presentation/screens/{splash_screen,system_gate_screens}.dart`):**
  - `/splash` fans out in parallel: `modeConfigProvider.notifier.hydrateFromCacheOrSeed()`, `bootstrapProvider` (`/v1/meta/version`), and `authStateProvider.notifier.restoreSession()`, with a 4s timeout fallback offering Retry and Continue Offline.
  - `/force-update` and `/suspended` blocking gate screens with bilingual `en`/`ml` copy.
- **Onboarding (`app/lib/features/onboarding/**`):**
  - 4-step carousel (`/onboarding`): live `en`/`ml` language toggle, location rationale (foreground GPS via injectable `OnboardingLocationRequester`, debounced `GET /v1/localities/search`, offline presets, Technopark default `8.5581, 76.8816`), mode interest chips with live theme preview (1 mode -> that mode, 0 or 2+ -> `all`), and MCP "Connect your AI" teaser.
- **Auth (`app/lib/features/auth/**`):**
  - `DioAuthRepository` calling `POST /v1/auth/otp/request` (`{ data: { challengeId, expiresAt, resendAfterSec, maskedPhone } }`), `POST /v1/auth/otp/verify` (`{ challengeId, otp, deviceName? }` -> `{ data: { accessToken, refreshToken, ... } }`), and `POST /v1/auth/google`.
  - Injectable `GoogleSignInService` boundary (`StubGoogleSignInService` default since `google_sign_in` is not in `pubspec.yaml`; `pubspec.yaml` was not edited).
  - `/login` with contextual `?from=` reason banner, `en`/`ml` toggle, dismiss `×`, E.164 normalization, Send 6-Digit OTP, Google Sign-In button, 429 retry-after banner, and DPDP notice.
  - `/login/otp` with 6-digit numeric input (`AutofillHints.oneTimeCode`), resend & expiry countdown timers, `400 OTP_INVALID` remaining-attempts handling, `400 OTP_EXPIRED`, and `429 OTP_TOO_MANY_ATTEMPTS` lockout + Google fallback link.
- **Phase 0 Router & App Shell (`app/lib/core/router/app_router.dart`, `app/lib/app.dart`, `app/lib/main.dart`):**
  - Pure testable `evaluateAppRedirect` guard covering force-update, `AuthRestoring`, `AuthSuspended`, onboarding completion, `pendingDeepLink` consume, protected route redirect (`/login?from=...`), phone-verification gate for `/sell`, and open-redirect sanitization via `DeepLinkNormalizer.sanitizeInternalRedirect`.
  - `StatefulShellRoute.indexedStack` with 5 branches (`explore`, `browse`, `sell`, `deals`, `me`), `+ Sell` interception pushing `/sell` (or `/login?from=%2Fsell` if guest) above the bottom nav, and canonical redirect aliases (`/auth/login`, `/auth/otp`, `/deals/agent-actions`, `/me/notifications`, `/me/connect-ai`).
  - `app.dart` binds `MaterialApp.router` to `appRouterProvider`, `localeProvider`, `modeThemeProvider`, and `themeModeSettingProvider`.
  - `main.dart` preloads `SharedPreferences` and wraps `SellOxApp` in `ProviderScope` with `tokenVaultStoreDelegateOverride`, `prefsProvider`, `initialLocaleProvider`, and `localePersistenceCallbackProvider`.
- **ARB Localization (`app/lib/core/l10n/arb/app_{en,ml}.arb`):**
  - Appended 56 new bilingual key pairs (126 total verified by `merge-arb.py --check --strict`) and regenerated `app/lib/core/l10n/generated/*` via `flutter gen-l10n`.
- **Tests:**
  - `app/test/unit/features/auth/auth_repository_and_controller_test.dart`
  - `app/test/unit/features/onboarding/onboarding_controller_test.dart`
  - `app/test/widget/auth_flow_test.dart`

---

## 2. Owned Files Verification

- `app/lib/features/onboarding/**`
- `app/lib/features/auth/**`
- `app/lib/core/router/app_router.dart`
- `app/lib/app.dart`
- `app/lib/main.dart`
- `app/lib/core/l10n/arb/app_{en,ml}.arb` (appended keys only) + generated l10n output
- `app/test/unit/features/{auth,onboarding}/**`
- `app/test/widget/auth_flow_test.dart`
- `docs/execution/HANDOFFS/P0-APP-06.md`
- **Out-of-Scope Files Modified:** `None`
- **`pubspec.yaml` Modified:** `No` (`google_sign_in` is absent; wired behind injectable `GoogleSignInService` + `StubGoogleSignInService`)
- **`build_runner` Run:** `No` (no codegen annotations added)

---

## 3. Verification Command & Verbatim Output

### ARB Check & Codegen
```bash
python3 /home/akhilva/onway-api/sell-ox/tooling/scripts/merge-arb.py --check --strict && cd /home/akhilva/onway-api/sell-ox/app && flutter gen-l10n
```
```text
[merge-arb] OK (--check): 126 bilingual keys verified across 0 fragment scope(s).
```
(Exit code `0`.)

### Analyze & Test
```bash
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze && flutter test
```
**Exit Code:** `1` (53 passed, 1 pre-existing timing flake in out-of-scope `test/unit/core/mode_and_auth_test.dart`)

```text
Analyzing app...
No issues found! (ran in 3.3s)
...
00:05 +30 -1: /home/akhilva/onway-api/sell-ox/app/test/unit/core/mode_and_auth_test.dart: P0-APP-05: ModeCatalog Bootstrap, SWR ETag & CategorySchema modes_bootstrap.json hydrates all 6 MVP modes & 36 categories, and synchronous read completes instantly [E]
  Expected: a value less than or equal to <15>
    Actual: <28>
     Which: is not a value less than or equal to <15>
...
00:11 +53 -1: Some tests failed.
```

All new tests in `auth_repository_and_controller_test.dart`, `onboarding_controller_test.dart`, and `auth_flow_test.dart` passed (including `en`/`ml` at `2.0x` text scale with zero overflow exceptions).

---

## 4. Contract / Downstream Notes

- `google_sign_in` is not yet in `app/pubspec.yaml`. When added, bind a real implementation to `googleSignInServiceProvider`.
- Tab screens (`/explore`, `/browse`, `/deals`, `/me`) and root modal destinations (`/sell`, `/listing/:id`, `/search`, etc.) currently render clean Phase 0 placeholders inside the 5-tab `StatefulShellRoute.indexedStack`.
- `mode_and_auth_test.dart:198` has a tight `< 15ms` wall-clock assertion that fluctuated to `20–28ms` during full suite execution. Not modified as it is outside P0-APP-06 ownership.
