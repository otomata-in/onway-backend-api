import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/browse/domain/browse_p2_models.dart';
import 'package:sellox/features/browse/presentation/widgets/p2_discovery_rails.dart';
import 'package:sellox/features/browse/presentation/widgets/sort_selector_sheet.dart';
import 'package:sellox/features/explore/application/explore_p2_controllers.dart';
import 'package:sellox/features/explore/domain/explore_p2_models.dart';
import 'package:sellox/features/explore/presentation/widgets/p2_explore_overlays.dart';
import 'package:sellox/features/listing/domain/listing_p2_models.dart';
import 'package:sellox/features/listing/presentation/widgets/p2_listing_widgets.dart';
import 'package:sellox/features/search/domain/search_p2_models.dart';
import 'package:sellox/features/search/presentation/widgets/p2_search_inputs.dart';

Widget _wrap(
  Widget child, {
  Locale locale = const Locale('en'),
  Brightness brightness = Brightness.light,
}) {
  final ext = SellOxModeThemeExtension.resolve(
    modeKey: 'all',
    brightness: brightness,
    locale: locale,
  );
  return MaterialApp(
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
    locale: locale,
    theme: ThemeData(
      brightness: brightness,
      useMaterial3: true,
      extensions: <ThemeExtension<dynamic>>[ext],
    ),
    home: Scaffold(
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: child,
      ),
    ),
  );
}

void main() {
  group('P2-APP-01 Explore controllers & overlays', () {
    test('FairPricePinStyle maps GOOD/FAIR/HIGH/UNKNOWN with distinct icons', () {
      final good = FairPricePinStyle.resolve(PriceVerdict.good);
      final fair = FairPricePinStyle.resolve(PriceVerdict.fair);
      final high = FairPricePinStyle.resolve(PriceVerdict.high, deltaPct: 12);
      final unknown = FairPricePinStyle.resolve(PriceVerdict.unknown);

      expect(good.icon, isNot(equals(fair.icon)));
      expect(fair.icon, isNot(equals(high.icon)));
      expect(high.icon, isNot(equals(unknown.icon)));
      expect(
        FairPricePinStyle.resolve(
          PriceVerdict.good,
          locale: const Locale('ml'),
        ).label,
        isNotEmpty,
      );
    });

    test('HeatmapOverlayController filters k-anonymity suppressed cells', () {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final ctrl = container.read(heatmapOverlayControllerProvider.notifier);
      ctrl.setEnabled(true);
      ctrl.setUnit(HeatmapUnit.inrPerSqft);
      ctrl.setCells(const <HeatmapCellModel>[
        HeatmapCellModel(id: 'c1', sampleCount: 8, unitRateInr: 4200, bucketIndex: 2),
        HeatmapCellModel(id: 'c2', sampleCount: 3, unitRateInr: 5100, bucketIndex: 4),
        HeatmapCellModel(id: 'c3', sampleCount: 6, isSuppressed: true),
      ]);

      final state = container.read(heatmapOverlayControllerProvider);
      expect(state.isEnabled, isTrue);
      expect(state.unit, HeatmapUnit.inrPerSqft);
      expect(state.visibleCells.map((c) => c.id), <String>['c1']);
      expect(state.suppressedCount, 2);
    });

    test('LassoPolygonController closes polygon ring cleanly in GeoJSON order', () {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final ctrl = container.read(lassoPolygonControllerProvider.notifier);
      ctrl.startDrawing();
      ctrl.addVertex(const LatLng(8.55, 76.88));
      ctrl.addVertex(const LatLng(8.56, 76.88));
      expect(ctrl.closePolygon(), isFalse);

      ctrl.addVertex(const LatLng(8.56, 76.89));
      ctrl.addVertex(const LatLng(8.56, 76.89)); // duplicate ignored
      expect(ctrl.closePolygon(), isTrue);

      final state = container.read(lassoPolygonControllerProvider);
      expect(state.isClosed, isTrue);
      final geo = ctrl.toGeoJsonPolygon();
      expect(geo, isNotNull);
      expect(geo!['type'], 'Polygon');
      final ring = (geo['coordinates'] as List<List<List<double>>>).first;
      expect(ring.length, 4);
      expect(ring.first, equals(ring.last));
      expect(ring.first, <double>[76.88, 8.55]);

      ctrl.clear();
      expect(container.read(lassoPolygonControllerProvider).points, isEmpty);
    });

    testWidgets('Explore P2 widgets render in en/ml and light/dark without overflow',
        (tester) async {
      for (final locale in const <Locale>[Locale('en'), Locale('ml')]) {
        for (final brightness in Brightness.values) {
          var saved = false;
          var toggled = false;
          await tester.pumpWidget(
            _wrap(
              Column(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  SxFairPricePinBadge(
                    verdict: PriceVerdict.good,
                    deltaPct: -8,
                    locale: locale,
                  ),
                  const SizedBox(height: 8),
                  SxHeatmapLegendCard(
                    state: const HeatmapOverlayState(
                      isEnabled: true,
                      unit: HeatmapUnit.inrPerCent,
                      cells: <HeatmapCellModel>[
                        HeatmapCellModel(id: 'a', sampleCount: 10, unitRateInr: 650000),
                        HeatmapCellModel(id: 'b', sampleCount: 2, unitRateInr: 900000),
                      ],
                    ),
                    locale: locale,
                    onUnitChanged: (_) {},
                    onToggle: () => toggled = true,
                  ),
                  const SizedBox(height: 8),
                  SxLassoActionBar(
                    state: const LassoPolygonState(
                      isClosed: true,
                      points: <LatLng>[
                        LatLng(8.55, 76.88),
                        LatLng(8.56, 76.88),
                        LatLng(8.56, 76.89),
                      ],
                    ),
                    locale: locale,
                    onSaveArea: () => saved = true,
                    onClear: () {},
                    onUndo: () {},
                  ),
                ],
              ),
              locale: locale,
              brightness: brightness,
            ),
          );
          await tester.pumpAndSettle();
          expect(tester.takeException(), isNull);

          await tester.tap(find.byKey(const ValueKey<String>('heatmap_toggle_button')));
          await tester.tap(find.byKey(const ValueKey<String>('lasso_save_area_button')));
          expect(toggled, isTrue);
          expect(saved, isTrue);
        }
      }
    });
  });

  group('P2-APP-02 Browse & Search widgets', () {
    test('BrowseSortHelper includes best_value and resolves wire value', () {
      expect(BrowseSortHelper.supportedSorts, contains(SortOrder.bestValue));
      expect(SortSelectorSheet.supportedSorts, contains(SortOrder.bestValue));
      expect(BrowseSortHelper.isBestValue(SortOrder.bestValue), isTrue);
      expect(BrowseSortHelper.fromWire('best_value'), SortOrder.bestValue);
      expect(
        BrowseSortHelper.subtitleFor(
          SortOrder.bestValue,
          locale: const Locale('ml'),
        ),
        isNotEmpty,
      );
    });

    testWidgets('Discovery rails, visual search card, and voice button render cleanly',
        (tester) async {
      for (final locale in const <Locale>[Locale('en'), Locale('ml')]) {
        for (final brightness in Brightness.values) {
          var voiceTapped = false;
          var toggledLocale = false;
          await tester.pumpWidget(
            _wrap(
              Column(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  SxDiscoveryRails(
                    locale: locale,
                    onItemTap: (_) {},
                    sections: const <DiscoveryRailSection>[
                      DiscoveryRailSection(
                        kind: DiscoveryRailKind.recentlyViewed,
                        items: <DiscoveryRailItem>[
                          DiscoveryRailItem(
                            id: 'l1',
                            title: 'Honda Activa 6G 2021',
                            priceInr: 62000,
                            localityName: 'Kazhakkoottam',
                            priceVerdict: PriceVerdict.good,
                          ),
                        ],
                      ),
                      DiscoveryRailSection(
                        kind: DiscoveryRailKind.becauseYouSaved,
                        items: <DiscoveryRailItem>[
                          DiscoveryRailItem(
                            id: 'l2',
                            title: '5 cent residential plot',
                            priceInr: 3250000,
                            localityName: 'Sreekaryam',
                            priceVerdict: PriceVerdict.fair,
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  SxVisualSearchCard(
                    state: const VisualSearchState(
                      status: VisualSearchStatus.ready,
                      matchedCategoryHint: 'Scooters',
                    ),
                    locale: locale,
                    onPickImage: () {},
                    onClear: () {},
                  ),
                  const SizedBox(height: 12),
                  SxVoiceSearchButton(
                    localeTag: VoiceSearchLocaleTag.fromLocale(locale),
                    onTap: () => voiceTapped = true,
                    onToggleLocale: () => toggledLocale = true,
                  ),
                ],
              ),
              locale: locale,
              brightness: brightness,
            ),
          );
          await tester.pumpAndSettle();
          expect(tester.takeException(), isNull);

          await tester.tap(find.byKey(const ValueKey<String>('voice_search_trigger_button')));
          await tester.tap(find.byKey(const ValueKey<String>('voice_search_locale_toggle')));
          expect(voiceTapped, isTrue);
          expect(toggledLocale, isTrue);
        }
      }
    });
  });

  group('P2-APP-03 Listing widgets', () {
    testWidgets('IQR bar + Why sheet, collapsible timeline, non-dismissible RiskSignal, and Q&A render',
        (tester) async {
      const band = FairPriceBand(
        bandMinInr: 55000,
        bandMaxInr: 68000,
        medianInr: 61000,
        comparableCount: 14,
        deltaPct: -6.5,
        radiusKm: 5,
        windowDays: 90,
        verdict: PriceVerdict.good,
        explanation: 'Based on 14 similar listings near Kazhakkoottam.',
      );
      final events = <PriceHistoryEvent>[
        PriceHistoryEvent(
          id: 'e1',
          kind: PriceHistoryEventKind.listed,
          priceInr: 68000,
          occurredAt: DateTime.utc(2026, 11, 1),
        ),
        PriceHistoryEvent(
          id: 'e2',
          kind: PriceHistoryEventKind.priceDrop,
          priceInr: 62000,
          previousPriceInr: 68000,
          occurredAt: DateTime.utc(2026, 11, 15),
        ),
      ];
      const signal = ListingRiskSignal(
        code: 'ADVANCE_PAYMENT_RISK',
        severity: RiskSignalSeverity.critical,
        titleEn: 'Never send advance payments',
        titleMl: 'മുൻകൂർ പണം അയക്കരുത്',
        bodyEn: 'Inspect the item in person before transferring money.',
        bodyMl: 'പണം അയക്കുന്നതിന് മുമ്പ് നേരിട്ട് പരിശോധിക്കുക.',
      );
      final qa = <ListingQaItem>[
        ListingQaItem(
          id: 'q1',
          question: 'Is RC transfer included?',
          askerName: 'Arun',
          askedAt: DateTime.utc(2026, 12, 1),
          answer: 'Yes, original RC and insurance are valid.',
          answeredByOwner: true,
        ),
      ];

      for (final locale in const <Locale>[Locale('en'), Locale('ml')]) {
        for (final brightness in Brightness.values) {
          var askAiTapped = false;
          await tester.pumpWidget(
            _wrap(
              Column(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  SxFairPriceIqrBar(
                    listingPriceInr: 62000,
                    band: band,
                    locale: locale,
                  ),
                  const SizedBox(height: 12),
                  SxRiskSignalBanner(
                    signal: signal,
                    locale: locale,
                    onReportTap: () {},
                  ),
                  const SizedBox(height: 12),
                  SxPriceHistoryTimeline(
                    key: ValueKey<String>(
                      'timeline_${locale.languageCode}_${brightness.name}',
                    ),
                    events: events,
                    locale: locale,
                  ),
                  const SizedBox(height: 12),
                  SxPublicQaThread(
                    items: qa,
                    locale: locale,
                    onAskQuestion: () {},
                    onAskAi: () => askAiTapped = true,
                  ),
                ],
              ),
              locale: locale,
              brightness: brightness,
            ),
          );
          await tester.pumpAndSettle();
          expect(tester.takeException(), isNull);

          // Risk signal is non-dismissible (no close icon button inside banner)
          expect(
            find.descendant(
              of: find.byKey(const ValueKey<String>('risk_signal_ADVANCE_PAYMENT_RISK')),
              matching: find.byIcon(Icons.close_rounded),
            ),
            findsNothing,
          );

          // Expand price history
          await tester.tap(find.byKey(const ValueKey<String>('price_history_toggle')));
          await tester.pumpAndSettle();
          expect(
            find.text(locale.languageCode == 'ml' ? 'വില കുറച്ചു' : 'Price dropped'),
            findsOneWidget,
          );

          // Tap Ask AI chip
          await tester.tap(find.byKey(const ValueKey<String>('qa_ask_ai_chip')));
          expect(askAiTapped, isTrue);

          // Open Why? sheet and dismiss it
          await tester.tap(find.byKey(const ValueKey<String>('fair_price_why_button')));
          await tester.pumpAndSettle();
          expect(
            find.text(
              locale.languageCode == 'ml'
                  ? 'വില വിലയിരുത്തൽ എങ്ങനെ?'
                  : 'How this price is estimated',
            ),
            findsOneWidget,
          );
          Navigator.of(tester.element(find.byType(SxFairPriceWhySheet))).pop();
          await tester.pumpAndSettle();
        }
      }
    });
  });
}
