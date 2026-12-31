# Sell-Ox L10n Tooling

All platform UI strings live in per-feature source ARBs under:
`lib/core/l10n/arb_src/<feature>/app_<lang>.arb`

This layout lets parallel feature work proceed without merge conflicts on a single monolithic ARB file.

## Workflow

```sh
cd app

# 1. Merge per-feature sources -> lib/core/l10n/arb/app_<lang>.arb
dart run tool/l10n/merge_arb.dart

# 2. Validate parity, placeholders, ICU braces, scripts, and button lengths
dart run tool/l10n/validate_arb.dart          # validates full/beta locales
dart run tool/l10n/validate_arb.dart --all    # validates all 23 locales
dart run tool/l10n/validate_arb.dart --lang hi --src

# 3. Generate Flutter AppLocalizations
flutter gen-l10n

# 4. Regenerate coverage map used to gate the language picker
dart run tool/l10n/gen_coverage.dart
```

## Extracting legacy bilingual `*_strings.dart` files

```sh
dart run tool/l10n/extract_bilingual.dart lib/features/sell/presentation/sell_strings.dart sell
dart run tool/l10n/extract_bilingual.dart lib/features/sell/presentation/sell_strings.dart sell --write
```

## Native-speaker review CSV round-trip

```sh
dart run tool/l10n/export_review_csv.dart hi tool/l10n/review_hi.csv
dart run tool/l10n/import_review_csv.dart hi tool/l10n/review_hi.csv
```
