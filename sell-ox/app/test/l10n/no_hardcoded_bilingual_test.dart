import 'dart:io';
import 'package:flutter_test/flutter_test.dart';

/// Remaining non-UI / pure-formatter / DTO-label files with `isMl ?` or `languageCode == 'ml'`.
/// UI strings have been migrated to `lib/core/l10n/arb_src/<feature>/` (1,464 keys).
/// `sellox_typography.dart` & `sellox_mode_theme_extension.dart` move to `ScriptMetrics` in Phase 3.
const Set<String> _allowList = <String>{
  'lib/core/l10n/locale_provider.dart', // toggleLocale() & device ml fallback
  'lib/core/mode/mode_config_provider.dart', // server LocalizedNames DTO selection
  'lib/core/mode/mode_key.dart', // labelForLocale pure enum helper
  'lib/core/mode/visible_when_evaluator.dart', // static validation helper (no BuildContext)
  'lib/core/push/fcm_service.dart', // wire locale header 'ml' | 'en'
  'lib/core/theme/sellox_mode_theme_extension.dart', // Phase 3 ScriptMetrics
  'lib/core/theme/sellox_typography.dart', // Phase 3 ScriptMetrics
  'lib/core/utils/inr_formatter.dart', // pure currency formatter (no BuildContext)
  'lib/core/utils/ist_date_formatter.dart', // pure date formatter (no BuildContext)
  'lib/core/utils/unit_pricing.dart', // pure unit formatter (no BuildContext)
  'lib/core/widgets/sx_facet_filter_sheet.dart', // dynamic backend LocalizedLabel DTO
  'lib/core/widgets/sx_fair_price_badge.dart', // static labelForRole test helper
  'lib/core/widgets/sx_schema_form_field.dart', // dynamic backend LocalizedLabel DTO
  'lib/features/auth/presentation/screens/login_screen.dart', // language toggle boolean
  'lib/features/onboarding/presentation/screens/onboarding_screen.dart', // chip selected boolean
  'lib/features/sell/domain/sell_p2_models.dart', // speechLocaleId 'ml_IN'/'en_IN' & VoiceDescriptionHelper
  'lib/features/sell/presentation/screens/sell_wizard_screen.dart', // passes isMl bool to VoiceDescriptionButton / UnitPricingResolver
};

void main() {
  test('no new hardcoded isMl bilingual checks outside allow-list', () {
    final pattern = RegExp(r"isMl\s*\?|languageCode\s*==\s*'ml'");
    final libDir = Directory('lib');
    final offenders = <String>[];
    for (final entity in libDir.listSync(recursive: true).whereType<File>()) {
      final rel = entity.path.replaceAll('\\', '/');
      if (!rel.endsWith('.dart') || rel.contains('/generated/')) continue;
      if (_allowList.contains(rel)) continue;
      if (pattern.hasMatch(entity.readAsStringSync())) {
        offenders.add(rel);
      }
    }
    offenders.sort();
    expect(
      offenders,
      isEmpty,
      reason: 'Move bilingual strings to ARB instead of adding isMl checks: $offenders',
    );
  });
}
