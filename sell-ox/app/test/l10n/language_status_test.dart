import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/l10n_coverage.g.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/l10n/sellox_languages.dart';
import 'package:sellox/features/settings/presentation/widgets/language_picker_sheet.dart';

void main() {
  group('SellOxLanguages availability gating', () {
    test('only en and ml are available; remaining 21 are coming soon', () {
      final availableCodes = SellOxLanguages.available.map((l) => l.code).toList();
      expect(availableCodes, containsAll(<String>['en', 'ml']));
      expect(availableCodes.length, 2);
      expect(SellOxLanguages.comingSoon.length, 21);
      expect(SellOxLanguages.byCode('en')?.status, LanguageStatus.full);
      expect(SellOxLanguages.byCode('ml')?.status, LanguageStatus.full);
      expect(SellOxLanguages.byCode('hi')?.status, LanguageStatus.hidden);
      expect(kL10nKeyCount['en'], kL10nTemplateKeyCount);
      expect(kL10nKeyCount['ml'], kL10nTemplateKeyCount);
    });

    test('Manipuri uses Meetei Mayek script', () {
      final mni = SellOxLanguages.byCode('mni');
      expect(mni, isNotNull);
      expect(mni!.script, 'Mtei');
      expect(mni.nativeName, 'ꯃꯤꯇꯩꯂꯣꯟ');
    });

    test('startup fallback switches hidden language to en (or ml on ml device)', () {
      final enFallback = SellOxLocales.resolveStartupLocale(
        persistedCode: 'hi',
        deviceLocale: const Locale('en', 'IN'),
      );
      expect(enFallback.locale.languageCode, 'en');
      expect(enFallback.fallbackFromCode, 'hi');

      final mlFallback = SellOxLocales.resolveStartupLocale(
        persistedCode: 'hi',
        deviceLocale: const Locale('ml', 'IN'),
      );
      expect(mlFallback.locale.languageCode, 'ml');
      expect(mlFallback.fallbackFromCode, 'hi');

      final valid = SellOxLocales.resolveStartupLocale(
        persistedCode: 'ml',
        deviceLocale: const Locale('en', 'IN'),
      );
      expect(valid.locale.languageCode, 'ml');
      expect(valid.fallbackFromCode, isNull);
    });

    test('LocaleNotifier refuses hidden locales', () async {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      await container.read(localeProvider.notifier).setLocale(const Locale('hi'));
      expect(container.read(localeProvider).languageCode, 'en');

      await container.read(localeProvider.notifier).setLocale(const Locale('ml'));
      expect(container.read(localeProvider).languageCode, 'ml');
    });

    testWidgets('LanguagePickerSheet disables coming soon languages', (tester) async {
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
        findsOneWidget,
      );

      final enTile = tester.widget<ListTile>(
        find.byKey(const ValueKey<String>('language_option_en')),
      );
      expect(enTile.enabled, isTrue);

      final hiFinder = find.byKey(const ValueKey<String>('language_option_hi'));
      expect(hiFinder, findsOneWidget);
      final hiTile = tester.widget<ListTile>(hiFinder);
      expect(hiTile.enabled, isFalse);
      expect(hiTile.onTap, isNull);
    });
  });
}

