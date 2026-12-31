import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/l10n/fallback_delegates.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/l10n/sellox_languages.dart';

void main() {
  test('registry has English + 22 Indian languages with RTL for Urdu/Kashmiri/Sindhi', () {
    expect(SellOxLanguages.all.length, 23);
    expect(SellOxLanguages.byCode('hi-IN')?.nativeName, 'हिन्दी');
    expect(SellOxLanguages.isRtl('ur'), isTrue);
    expect(SellOxLanguages.isRtl('ks'), isTrue);
    expect(SellOxLanguages.isRtl('sd'), isTrue);
    expect(SellOxLanguages.isRtl('hi'), isFalse);
    expect(SellOxLocales.fromCode('ta_IN').languageCode, 'en');
    expect(SellOxLocales.fromCode('ta_IN', allowHidden: true).languageCode, 'ta');
    expect(SellOxLocales.fromCode('xx').languageCode, 'en');
  });

  test('every supported language has app localizations (English fallback for missing keys)', () async {
    for (final l in SellOxLanguages.all) {
      expect(AppLocalizations.supportedLocales.map((e) => e.languageCode), contains(l.code));
      final loc = await AppLocalizations.delegate.load(l.locale);
      expect(loc.navExplore, isNotEmpty, reason: l.code);
    }
    expect((await AppLocalizations.delegate.load(const Locale('hi'))).languagePickerTitle, 'भाषा चुनें');
  });

  test('framework delegates load for locales Flutter does not ship (e.g. Santali)', () async {
    for (final d in sellOxFrameworkDelegates) {
      expect(d.isSupported(const Locale('sat')), isTrue);
    }
    final m = await sellOxFrameworkDelegates.first.load(const Locale('sat'));
    expect(m, isNotNull);
  });
}
