# Handoff Report — P0-APP-02: Flutter Design System Tokens, Localization Setup & Formatters

- **WP ID:** `P0-APP-02`
- **Wave:** `W0`
- **Agent Role:** `Flutter Design System Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-13T13:51:26Z`
- **Completed (UTC):** `2026-12-13T14:01:30Z`

---

## 1. Summary of Changes Made

- **Localization Setup (`app/l10n.yaml`, `app_en.arb`, `app_ml.arb`, `locale_provider.dart` — `00 D-24`, `06 §8.2`, `07 §10.1`):**
  - Configured `app/l10n.yaml` outputting non-nullable `AppLocalizations` directly to `lib/core/l10n/generated/app_localizations.dart` (omitting deprecated `synthetic-package` flag on Flutter 3.41 for zero CLI warnings).
  - Authored `app_en.arb` and `app_ml.arb` with **70 keys and 100% key/placeholder parity**, covering app chrome, 5 bottom tabs (`Explore`/`മാപ്പ്`, `Browse`/`ലിസ്റ്റ്`, `Sell`/`വിൽക്കുക`, `Deals`/`ഡീലുകൾ`, `Me`/`ഞാൻ`), all 11 canonical modes (`00 §4.1`), common CTAs, 5-tier fair-price labels, INR/unit/distance/radius/relative-time ICU plurals & placeholders, and offline/error banners.
  - Implemented `SellOxLocales`, `LocaleNotifier`, and `localeProvider` (`lib/core/l10n/locale_provider.dart`) supporting `Locale('en')` and `Locale('ml')` with optional persistence callback injection.
- **Compile-Time Config (`app/lib/core/config/app_env.dart` — `00 §13`, `07 §10.2`):**
  - Implemented `AppEnv` reading `ENV`, `API_BASE_URL`, `RT_BASE_URL`, `MCP_PUBLIC_BASE_URL`, `MAP_TILE_URL` (with `MAP_TILE_URL_TEMPLATE` fallback), `MAP_DARK_TILE_URL`, `MAP_TILE_ATTRIBUTION`, `GOOGLE_SERVER_CLIENT_ID`, and `SENTRY_DSN` via `String.fromEnvironment`.
- **Design Tokens (`sellox_colors.dart`, `sellox_typography.dart`, `sellox_mode_theme_extension.dart` — `00 §4.1`, `06 §2–§4`):**
  - `SellOxColors` (`typedef SxColors`): Light (`#F8FAFC`/`#FFFFFF`) & dark (`#0B1120`/`#111827`) WCAG 2.1 AA surface/ink/border ramps, 5-tier `FairPriceVisualRole` mapping `00 §5` `PriceVerdict` + `deltaPct` to color + dark tokens + color-blind safe `IconData`, trust/safety/promoted tokens, plus `SellOxSpacing` (`SxSpacing`), `SellOxRadius` (`SxRadius`), `SellOxDurations` (`SxDurations`), and `SellOxCurves` (`SxCurves`).
  - `SellOxTypography` (`typedef SxTypography`): Complete 13-token dual-script type ramp (`displayLg`, `h1`, `h2`, `h3`, `title`, `bodyLg`, `body`, `bodySm`, `caption`, `priceHero`, `pricePin`, `badge`, `mono`) with `NotoSansMalayalam` fallback stack, `1.42–1.52` Malayalam line-heights (`within 1.38–1.55`), zero positive `ml` letter-spacing, and `FontFeature.tabularFigures()`.
  - `SellOxModeThemeExtension` (`typedef SxModeTheme`) + `buildSellOxTheme`: Encodes all **11 canonical modes** (`all`, `real_estate`, `motors`, `gadgets`, `appliances`, `furniture`, `fashion`, `hobbies`, `pets`, `commercial`, `free`), WCAG AA `ctaBg` contrast step-downs (`primaryDark` for `real_estate`, `appliances`, `hobbies`, `pets`, `free`), dark-mode luminous overrides, HSL fallback synthesis (`fromHex`) for future server modes, and `48×48dp` minimum touch targets.
- **Formatters & Utilities (`inr_formatter.dart`, `ist_date_formatter.dart`, `throttle_debounce.dart` — `00 D-21`, `00 D-23`, `06 §3.3`, `07 §8.2`):**
  - `InrFormatter` (`typedef SxInrFormatter`): Indian `2,2,3` grouping (`₹1,20,000`), compact Lakh/Crore (`₹42.5 L`, `₹1.35 Cr`), map pin short labels (`₹55K`, `₹8.5K`, `₹18K/m`), `0` + `GIVEAWAY` -> `'Free'`/`'സൗജന്യം'`, rent `/mo`/`/മാസം`, land unit rates (`/cent`/`/സെന്റ്`, `/sqft`, `/acre`), and distance formatting (`450 m`/`450 മീ`, `1.2 km`/`1.2 കി.മീ`).
  - `IstDateFormatter`: Host-timezone-independent UTC -> `Asia/Kolkata` (`+05:30`) conversion, IST calendar/clock formatters, and bilingual relative age (`"5m ago"` / `"5 മിനിറ്റ് മുമ്പ്"`).
  - `Debouncer` & `Throttler`: Clean timer-backed utilities with `cancel()` and `dispose()` guards.
- **Minimal Bootstrap (`app/lib/main.dart`):** Analyzer-clean Wave `W0` `ProviderScope` bootstrap shell wired to `buildSellOxTheme`, `localeProvider`, and `AppLocalizations` (ready for `P0-APP-06` replacement in `W3`).

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `app/l10n.yaml`
- `app/lib/core/l10n/locale_provider.dart`
- `app/lib/core/l10n/arb/app_en.arb`
- `app/lib/core/l10n/arb/app_ml.arb`
- `app/lib/core/theme/sellox_colors.dart`
- `app/lib/core/theme/sellox_typography.dart`
- `app/lib/core/theme/sellox_mode_theme_extension.dart`
- `app/lib/core/utils/inr_formatter.dart`
- `app/lib/core/utils/ist_date_formatter.dart`
- `app/lib/core/utils/throttle_debounce.dart`
- `app/lib/core/config/app_env.dart`

**Actual `git status --short --untracked-files=all app/l10n.yaml app/lib/` Output:**
```text
?? app/l10n.yaml
?? app/lib/core/config/app_env.dart
?? app/lib/core/l10n/arb/app_en.arb
?? app/lib/core/l10n/arb/app_ml.arb
?? app/lib/core/l10n/generated/app_localizations.dart
?? app/lib/core/l10n/generated/app_localizations_en.dart
?? app/lib/core/l10n/generated/app_localizations_ml.dart
?? app/lib/core/l10n/locale_provider.dart
?? app/lib/core/theme/sellox_colors.dart
?? app/lib/core/theme/sellox_mode_theme_extension.dart
?? app/lib/core/theme/sellox_typography.dart
?? app/lib/core/utils/inr_formatter.dart
?? app/lib/core/utils/ist_date_formatter.dart
?? app/lib/core/utils/throttle_debounce.dart
?? app/lib/main.dart
```
- **Out-of-Scope Files Modified:** `None` (`app/lib/main.dart` kept minimal and analyzer-clean per `W0` instructions alongside co-assigned `P0-APP-01`).

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit):**
```bash
cd /home/akhilva/onway-api/sell-ox/app && flutter gen-l10n && flutter analyze lib/core/theme lib/core/utils lib/core/l10n lib/core/config
```

**Exit Code:** `0`

**Verbatim Output:**
```text
Because l10n.yaml exists, the options defined there will be used instead.
To use the command line arguments, delete the l10n.yaml file in the Flutter
project.

Analyzing 4 items...
No issues found! (ran in 2.8s)
```

*(Full `flutter analyze` across `app/` also passed with `No issues found! (ran in 3.5s)` and exit code `0`.)*

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added:**
  - `package:sellox/core/config/app_env.dart`: `AppEnv`
  - `package:sellox/core/l10n/locale_provider.dart`: `SellOxLocales`, `LocaleNotifier`, `localeProvider`, `initialLocaleProvider`, `localePersistenceCallbackProvider`
  - `package:sellox/core/l10n/generated/app_localizations.dart`: `AppLocalizations`
  - `package:sellox/core/theme/sellox_colors.dart`: `SellOxColors` (`SxColors`), `FairPriceVisualRole`, `SellOxSpacing` (`SxSpacing`), `SellOxRadius` (`SxRadius`), `SellOxDurations` (`SxDurations`), `SellOxCurves` (`SxCurves`)
  - `package:sellox/core/theme/sellox_typography.dart`: `SellOxTypography` (`SxTypography`)
  - `package:sellox/core/theme/sellox_mode_theme_extension.dart`: `SellOxModeThemeExtension` (`SxModeTheme`), `buildSellOxTheme`
  - `package:sellox/core/utils/inr_formatter.dart`: `InrFormatter` (`SxInrFormatter`)
  - `package:sellox/core/utils/ist_date_formatter.dart`: `IstDateFormatter`
  - `package:sellox/core/utils/throttle_debounce.dart`: `Debouncer`, `Throttler`
- **Open Assumptions or Deferred Edge Cases:** `None` — both `SellOx*` (`07`/`15`) and `Sx*` (`06`) type aliases are exported so downstream widget/router WPs (`P0-APP-04`..`P0-APP-07`) can import either naming convention without friction.
- **Contract Change Escalations:** `None`.

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Exact Verification Command executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`02 §3` / `07 §2.1`) and zero leaked PII/secrets/private coordinates.
- [x] Bilingual (`en`/`ml`) parity and `WCAG 2.1 AA` guidelines respected (for UI/copy WPs).
