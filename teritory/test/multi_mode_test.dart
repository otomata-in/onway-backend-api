import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:teritory/core/providers/app_mode_provider.dart';
import 'package:teritory/core/theme/mode_theme.dart';
import 'package:teritory/core/widgets/mode_selector_sheet.dart';
import 'package:teritory/core/widgets/sea_wave_nav_bar.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;

  group('AppModeNotifier', () {
    test('defaults to TeritoryMode.explorer when no preference is stored', () async {
      SharedPreferences.setMockInitialValues({});
      final container = ProviderContainer();
      addTearDown(container.dispose);

      expect(container.read(appModeProvider), TeritoryMode.explorer);
      await Future<void>.delayed(Duration.zero);
      expect(container.read(appModeProvider), TeritoryMode.explorer);
    });

    test('setMode transitions across all modes and persists to SharedPreferences',
        () async {
      SharedPreferences.setMockInitialValues({});
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final notifier = container.read(appModeProvider.notifier);

      for (final mode in [
        TeritoryMode.realEstate,
        TeritoryMode.jobsLabors,
        TeritoryMode.constructions,
        TeritoryMode.med,
        TeritoryMode.explorer,
      ]) {
        await notifier.setMode(mode);
        expect(container.read(appModeProvider), mode);

        final prefs = await SharedPreferences.getInstance();
        expect(prefs.getString('teritory_app_mode'), mode.name);
      }
    });

    test('restores persisted mode on fresh ProviderContainer', () async {
      SharedPreferences.setMockInitialValues({
        'teritory_app_mode': TeritoryMode.constructions.name,
      });

      final container = ProviderContainer();
      addTearDown(container.dispose);

      // Build returns explorer synchronously, then _loadFromPrefs updates state.
      container.read(appModeProvider);
      await Future<void>.delayed(const Duration(milliseconds: 20));

      expect(container.read(appModeProvider), TeritoryMode.constructions);
    });

    test('ignores invalid stored mode string and keeps explorer default',
        () async {
      SharedPreferences.setMockInitialValues({
        'teritory_app_mode': 'non_existent_mode',
      });

      final container = ProviderContainer();
      addTearDown(container.dispose);

      container.read(appModeProvider);
      await Future<void>.delayed(const Duration(milliseconds: 20));

      expect(container.read(appModeProvider), TeritoryMode.explorer);
    });
  });

  group('TeritoryModeTheme', () {
    test('returns distinct primary and waveTint colors for all 5 modes', () {
      final themes = TeritoryMode.values.map(TeritoryModeTheme.of).toList();

      final primaries = themes.map((t) => t.primary).toSet();
      final waveTints = themes.map((t) => t.waveTint).toSet();
      final icons = themes.map((t) => t.icon).toSet();

      expect(primaries.length, 5);
      expect(waveTints.length, 5);
      expect(icons.length, 5);

      expect(
        TeritoryModeTheme.of(TeritoryMode.explorer),
        same(TeritoryModeTheme.explorer),
      );
      expect(
        TeritoryModeTheme.of(TeritoryMode.realEstate),
        same(TeritoryModeTheme.realEstate),
      );
      expect(
        TeritoryModeTheme.of(TeritoryMode.jobsLabors),
        same(TeritoryModeTheme.jobsLabors),
      );
      expect(
        TeritoryModeTheme.of(TeritoryMode.constructions),
        same(TeritoryModeTheme.constructions),
      );
      expect(
        TeritoryModeTheme.of(TeritoryMode.med),
        same(TeritoryModeTheme.med),
      );
    });
  });

  group('ModeSelectorSheet', () {
    testWidgets('renders all 5 modes and switches appModeProvider on tap', (
      tester,
    ) async {
      SharedPreferences.setMockInitialValues({});
      late ProviderContainer container;

      await tester.pumpWidget(
        ProviderScope(
          child: MaterialApp(
            home: Consumer(
              builder: (context, ref, _) {
                container = ProviderScope.containerOf(context, listen: false);
                final mode = ref.watch(appModeProvider);
                return Scaffold(
                  body: Center(
                    child: ElevatedButton(
                      onPressed: () => ModeSelectorSheet.show(context),
                      child: Text('Mode: ${mode.name}'),
                    ),
                  ),
                );
              },
            ),
          ),
        ),
      );

      expect(find.text('Mode: explorer'), findsOneWidget);

      await tester.tap(find.text('Mode: explorer'));
      await tester.pumpAndSettle();

      expect(find.text('Switch Teritory Mode'), findsOneWidget);
      for (final mode in TeritoryMode.values) {
        expect(find.text(mode.label), findsOneWidget);
        expect(find.text(mode.subtitle), findsOneWidget);
      }
      expect(find.byIcon(Icons.check_circle_rounded), findsOneWidget);

      await tester.tap(find.text(TeritoryMode.realEstate.label));
      await tester.pumpAndSettle();

      expect(container.read(appModeProvider), TeritoryMode.realEstate);
      expect(find.text('Switch Teritory Mode'), findsNothing);
      expect(find.text('Mode: realEstate'), findsOneWidget);
    });
  });

  group('SeaWaveNavBar', () {
    testWidgets('renders custom modeTheme and invokes onTap', (tester) async {
      int? tappedIndex;
      const items = [
        SeaWaveNavItem(icon: Icons.map_rounded, label: 'Map'),
        SeaWaveNavItem(icon: Icons.apartment_rounded, label: 'Listings'),
        SeaWaveNavItem(icon: Icons.home_work_rounded, label: 'My Properties'),
        SeaWaveNavItem(icon: Icons.analytics_rounded, label: 'Market'),
        SeaWaveNavItem(icon: Icons.person_pin_rounded, label: 'Profile'),
      ];

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            bottomNavigationBar: SeaWaveNavBar(
              currentIndex: 1,
              items: items,
              modeTheme: TeritoryModeTheme.realEstate,
              onTap: (index) => tappedIndex = index,
            ),
          ),
        ),
      );
      await tester.pump(const Duration(milliseconds: 50));

      for (final item in items) {
        expect(find.text(item.label), findsOneWidget);
      }

      // Active label uses the custom modeTheme primary color.
      final activeText = tester.widget<Text>(find.text('Listings'));
      expect(activeText.style?.color, TeritoryModeTheme.realEstate.primary);

      // Active circular disc uses the custom modeTheme gradient.
      final activeDiscFinder = find.byWidgetPredicate((widget) {
        if (widget is! Container) return false;
        final decoration = widget.decoration;
        if (decoration is! BoxDecoration) return false;
        final gradient = decoration.gradient;
        if (gradient is! LinearGradient) return false;
        return gradient.colors.length == 2 &&
            gradient.colors[0] ==
                TeritoryModeTheme.realEstate.activeDiscGradient[0] &&
            gradient.colors[1] ==
                TeritoryModeTheme.realEstate.activeDiscGradient[1];
      });
      expect(activeDiscFinder, findsOneWidget);

      await tester.tap(find.text('Market'));
      await tester.pump(const Duration(milliseconds: 50));
      expect(tappedIndex, 3);
    });
  });
}
