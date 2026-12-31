import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/l10n_coverage.g.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/l10n/sellox_languages.dart';
import 'package:sellox/features/settings/presentation/widgets/language_picker_sheet.dart';

void main() {
  group('SellOxLanguages availability gating (all 23 at 100%)', () {
    test('all 23 languages are available; en/ml are full and 21 are beta', () {
      expect(SellOxLanguages.available.length, 23);
      expect(SellOxLanguages.comingSoon, isEmpty);
      expect(SellOxLanguages.byCode('en')?.status, LanguageStatus.full);
      expect(SellOxLanguages.byCode('ml')?.status, LanguageStatus.full);
      for (final lang in SellOxLanguages.all) {
        expect(kL10nKeyCount[lang.code], kL10nTemplateKeyCount, reason: lang.code);
        if (lang.code != 'en' && lang.code != 'ml') {
          expect(lang.status, LanguageStatus.beta, reason: lang.code);
        }
      }
    });

    test('Manipuri uses Meetei Mayek script', () {
      final mni = SellOxLanguages.byCode('mni');
      expect(mni, isNotNull);
      expect(mni!.script, 'Mtei');
      expect(mni.nativeName, 'ꯃꯤꯇꯩꯂꯣꯟ');
    });

    test('LocaleNotifier accepts all 23 available locales and ignores unknown codes', () async {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      await container.read(localeProvider.notifier).setLocale(const Locale('hi'));
      expect(container.read(localeProvider).languageCode, 'hi');

      await container.read(localeProvider.notifier).setLocale(const Locale('sat'));
      expect(container.read(localeProvider).languageCode, 'sat');

      await container.read(localeProvider.notifier).setLocale(const Locale('xx'));
      expect(container.read(localeProvider).languageCode, 'sat');
    });

    testWidgets('LanguagePickerSheet enables beta languages with no coming soon section', (tester) async {
      await tester.pumpWidget(
        const ProviderScope(
          child: MaterialApp(
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: Scaffold(body: LanguagePickerSheet()),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(
        find.byKey(const ValueKey<String>('language_coming_soon_header')),
        findsNothing,
      );

      final enTile = tester.widget<ListTile>(
        find.byKey(const ValueKey<String>('language_option_en')),
      );
      expect(enTile.enabled, isTrue);

      final hiTile = tester.widget<ListTile>(
        find.byKey(const ValueKey<String>('language_option_hi')),
      );
      expect(hiTile.enabled, isTrue);
      expect(hiTile.onTap, isNotNull);
    });
  });
}
