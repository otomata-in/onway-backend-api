import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/theme/mode_theme_provider.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/widgets/mode_selector_sheet.dart';
import 'package:sellox/core/widgets/mode_top_bar.dart';

/// P0-QA-02 — Phase 0 Exit Gate (G0) Mode Switch Widget Test
/// Spec refs: docs/01_PRODUCT_REQUIREMENTS.md §13.1, docs/12_TESTING_QA_STRATEGY.md §6.1 (J-03)
///
/// Switches through all 6 MVP modes in both `en` and `ml` locales and asserts
/// the canonical primary theme colors:
/// `#4F46E5`, `#059669`, `#DC2626`, `#7C3AED`, `#0891B2`, `#B45309`.
void main() {
  const expectedModes = <({SellOxModeKey mode, Color primary})>[
    (mode: SellOxModeKey.all, primary: Color(0xFF4F46E5)),
    (mode: SellOxModeKey.realEstate, primary: Color(0xFF059669)),
    (mode: SellOxModeKey.motors, primary: Color(0xFFDC2626)),
    (mode: SellOxModeKey.gadgets, primary: Color(0xFF7C3AED)),
    (mode: SellOxModeKey.appliances, primary: Color(0xFF0891B2)),
    (mode: SellOxModeKey.furniture, primary: Color(0xFFB45309)),
  ];

  Widget buildHarness(ProviderContainer container) {
    return UncontrolledProviderScope(
      container: container,
      child: Consumer(
        builder: (context, ref, _) {
          final locale = ref.watch(localeProvider);
          final lightTheme = ref.watch(lightModeThemeProvider);
          return MaterialApp(
            locale: locale,
            supportedLocales: SellOxLocales.supported,
            localizationsDelegates: const <LocalizationsDelegate<dynamic>>[
              GlobalMaterialLocalizations.delegate,
              GlobalWidgetsLocalizations.delegate,
              GlobalCupertinoLocalizations.delegate,
            ],
            theme: lightTheme,
            home: Scaffold(
              appBar: ModeTopBar(
                onModeTap: () {
                  ModeSelectorSheet.show(context);
                },
              ),
              body: Builder(
                builder: (bodyCtx) {
                  final ext = SellOxModeThemeExtension.of(bodyCtx);
                  final active = ref.watch(activeModeProvider);
                  return Column(
                    children: <Widget>[
                      Text(
                        'HEX:${ext.primary.toARGB32().toRadixString(16).toUpperCase()}',
                        key: const ValueKey<String>('active_primary_hex'),
                      ),
                      Text(
                        active.labelForLocale(locale),
                        key: const ValueKey<String>('active_mode_label'),
                      ),
                    ],
                  );
                },
              ),
            ),
          );
        },
      ),
    );
  }

  for (final locale in SellOxLocales.supported) {
    testWidgets(
      'switches all 6 MVP modes with exact primary colors in ${locale.languageCode}',
      (tester) async {
        final container = ProviderContainer(
          overrides: <Override>[
            initialLocaleProvider.overrideWithValue(locale),
          ],
        );
        addTearDown(container.dispose);

        await tester.pumpWidget(buildHarness(container));
        await tester.pumpAndSettle();

        for (final entry in expectedModes) {
          final changed = await container
              .read(activeModeProvider.notifier)
              .selectMode(entry.mode);
          if (entry.mode != SellOxModeKey.all) {
            expect(changed, isTrue);
          }
          await tester.pumpAndSettle();

          final lightTheme = container.read(lightModeThemeProvider);
          expect(
            lightTheme.extension<SellOxModeThemeExtension>()?.primary,
            equals(entry.primary),
            reason:
                'Mode ${entry.mode.wireKey} primary color mismatch in ${locale.languageCode}',
          );

          final expectedHex =
              'HEX:${entry.primary.toARGB32().toRadixString(16).toUpperCase()}';
          expect(find.text(expectedHex), findsOneWidget);
          expect(
            find.text(entry.mode.labelForLocale(locale)),
            findsWidgets,
          );
          expect(tester.takeException(), isNull);
        }
      },
    );
  }
}
