import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/features/ai_connect/presentation/widgets/ai_connect_p2_widgets.dart';
import 'package:sellox/features/alerts/presentation/widgets/alerts_p2_widgets.dart';
import 'package:sellox/features/me/presentation/widgets/me_p2_widgets.dart';
import 'package:sellox/features/saved/domain/saved_models.dart';
import 'package:sellox/features/saved/presentation/widgets/saved_p2_widgets.dart';
import 'package:sellox/features/settings/presentation/widgets/settings_p2_widgets.dart';

Widget _wrap(Widget child) {
  return MaterialApp(
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    home: Scaffold(
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: child,
      ),
    ),
  );
}

void main() {
  group('P2-APP-08: Saved & Alerts helpers/widgets', () {
    testWidgets('SavedPriceDropBadge & SavedPolygonAreaChip render cleanly',
        (tester) async {
      const delta = PriceDropDelta(
        dropInr: 1500,
        dropPct: 15,
        priceAtWatchInr: 10000,
      );
      expect(
        SavedPriceDropBadgeHelper.formatLabel(delta),
        '▼ ₹1,500 (-15%)',
      );

      var tapped = false;
      await tester.pumpWidget(
        _wrap(
          Column(
            children: <Widget>[
              const SavedPriceDropBadge(delta: delta),
              SavedPolygonAreaChip(
                vertexCount: 5,
                onTap: () => tapped = true,
              ),
            ],
          ),
        ),
      );

      expect(find.text('▼ ₹1,500 (-15%)'), findsOneWidget);
      expect(find.text('Custom area (5 pts)'), findsOneWidget);

      await tester.tap(find.text('Custom area (5 pts)'));
      expect(tapped, isTrue);
    });

    testWidgets('AlertFrequencyP2Helper exposes WEEKLY & PolygonAlertThumbnail',
        (tester) async {
      expect(
        AlertFrequencyP2Helper.phase2AlertFrequencies,
        contains(AlertFrequency.weekly),
      );
      expect(
        AlertFrequencyP2Helper.isPhase2Option(AlertFrequency.weekly),
        isTrue,
      );
      expect(
        AlertFrequencyP2Helper.labelFor(AlertFrequency.weekly, lookupAppLocalizations(const Locale('en'))),
        'Weekly',
      );
      expect(
        AlertFrequencyP2Helper.labelFor(
          AlertFrequency.weekly,
          lookupAppLocalizations(const Locale('ml')),
        ),
        'ആഴ്ചതോറും',
      );

      await tester.pumpWidget(
        _wrap(
          PolygonAlertThumbnail.fromGeoJsonRing(
            const <List<double>>[
              <double>[76.88, 8.55],
              <double>[76.92, 8.56],
              <double>[76.91, 8.52],
              <double>[76.87, 8.53],
            ],
            label: 'Technopark',
          ),
        ),
      );

      expect(find.text('Technopark'), findsOneWidget);
    });
  });

  group('P2-APP-08: Settings quiet hours & Low-Data toggle', () {
    test('QuietHoursIstConfig evaluates overnight 22:30–07:00 IST window', () {
      const cfg = QuietHoursIstConfig();
      expect(cfg.isOvernight, isTrue);
      expect(cfg.formatRangeIst(), '22:30–07:00 IST');
      expect(cfg.containsIstTime(23, 0), isTrue);
      expect(cfg.containsIstTime(22, 30), isTrue);
      expect(cfg.containsIstTime(6, 59), isTrue);
      expect(cfg.containsIstTime(7, 0), isFalse);
      expect(cfg.containsIstTime(14, 0), isFalse);
      expect(cfg.copyWith(enabled: false).containsIstTime(23, 0), isFalse);
    });

    testWidgets(
        'QuietHoursPickerTile shows SAFETY_ALERT bypass notice and toggles',
        (tester) async {
      var latest = const QuietHoursIstConfig();
      await tester.pumpWidget(
        _wrap(
          StatefulBuilder(
            builder: (context, setState) {
              return QuietHoursPickerTile(
                value: latest,
                onChanged: (next) => setState(() => latest = next),
              );
            },
          ),
        ),
      );

      expect(find.text('22:30–07:00 IST'), findsOneWidget);
      expect(
        find.textContaining('SAFETY_ALERT'),
        findsOneWidget,
      );
      expect(find.text('Start: 22:30'), findsOneWidget);
      expect(find.text('End: 07:00'), findsOneWidget);

      await tester.tap(find.byType(Switch));
      await tester.pumpAndSettle();

      expect(latest.enabled, isFalse);
      expect(find.text('Disabled'), findsOneWidget);
      // Safety bypass callout remains visible even when quiet hours disabled.
      expect(find.textContaining('SAFETY_ALERT'), findsOneWidget);
    });

    testWidgets('LowDataModeToggleTile mentions thumb_320 and toggles value',
        (tester) async {
      var enabled = false;
      await tester.pumpWidget(
        _wrap(
          StatefulBuilder(
            builder: (context, setState) {
              return LowDataModeToggleTile(
                value: enabled,
                onChanged: (next) => setState(() => enabled = next),
              );
            },
          ),
        ),
      );

      expect(find.text('Low-Data mode'), findsOneWidget);
      expect(find.textContaining('thumb_320'), findsOneWidget);

      await tester.tap(find.byType(Switch));
      await tester.pumpAndSettle();
      expect(enabled, isTrue);
    });
  });

  group('P2-APP-09: AI Connect OAuth 2.1 clients & write-scope badges', () {
    testWidgets('renders write-scope badges and fires Disconnect callback',
        (tester) async {
      String? disconnectedId;
      final clients = <ConnectedOauthClientDto>[
        ConnectedOauthClientDto(
          clientId: 'client-claude-1',
          clientName: 'Claude Desktop',
          redirectOrigin: 'https://claude.ai',
          connectedAt: DateTime.utc(2026, 12, 1),
          scopes: const <String>[
            'listings:read',
            'listings:write',
            'offers:write',
            'alerts:write',
          ],
        ),
      ];

      expect(OauthWriteScopeBadge.isPhase2WriteScope('listings:write'), isTrue);
      expect(OauthWriteScopeBadge.isPhase2WriteScope('offers:write'), isTrue);
      expect(OauthWriteScopeBadge.isPhase2WriteScope('alerts:write'), isTrue);
      expect(OauthWriteScopeBadge.isPhase2WriteScope('listings:read'), isFalse);

      await tester.pumpWidget(
        _wrap(
          ConnectedOauthClientsList(
            clients: clients,
            onDisconnect: (id) => disconnectedId = id,
          ),
        ),
      );

      expect(find.text('Claude Desktop'), findsOneWidget);
      expect(find.text('listings:read'), findsOneWidget);
      expect(find.text('listings:write'), findsOneWidget);
      expect(find.text('offers:write'), findsOneWidget);
      expect(find.text('alerts:write'), findsOneWidget);
      expect(find.textContaining('HITL'), findsOneWidget);

      await tester.tap(find.text('Disconnect'));
      expect(disconnectedId, 'client-claude-1');
    });
  });

  group('P2-APP-09: Me Boost plan sheet, Promoted badge & price-drop nudge',
      () {
    testWidgets('BoostPlanPickerSheet lists BOOST_3D, BOOST_7D, TOP_7D',
        (tester) async {
      BoostPlanOption? selected;
      await tester.pumpWidget(
        _wrap(
          BoostPlanPickerSheet(
            listingTitle: 'Honda Activa 6G 2022',
            onConfirm: (plan) => selected = plan,
          ),
        ),
      );

      expect(find.text('Promoted'), findsOneWidget);
      expect(find.textContaining('<= 2 per page'), findsOneWidget);
      expect(find.textContaining('BOOST_3D'), findsOneWidget);
      expect(find.textContaining('BOOST_7D'), findsOneWidget);
      expect(find.textContaining('TOP_7D'), findsOneWidget);
      expect(find.text('₹349'), findsOneWidget);

      await tester.tap(find.textContaining('TOP_7D'));
      await tester.pumpAndSettle();

      // Paid boost checkout CTA is intentionally disabled ("Coming soon").
      final checkoutButton = tester.widget<FilledButton>(
        find.byType(FilledButton),
      );
      expect(checkoutButton.onPressed, isNull);
      expect(find.text('Paid Boost Checkout · Coming soon'), findsOneWidget);
      expect(selected, isNull);
    });

    testWidgets('SellerPriceDropNudgeCard formats INR and fires Apply/Dismiss',
        (tester) async {
      var applied = false;
      var dismissed = false;
      await tester.pumpWidget(
        _wrap(
          SellerPriceDropNudgeCard(
            currentPriceInr: 50000,
            suggestedPriceInr: 45000,
            watchersCount: 6,
            onApply: () => applied = true,
            onDismiss: () => dismissed = true,
          ),
        ),
      );

      expect(find.textContaining('₹5,000'), findsOneWidget);
      expect(find.textContaining('₹45,000'), findsOneWidget);
      expect(find.textContaining('6 watchers'), findsOneWidget);

      await tester.tap(find.text('Apply price drop'));
      await tester.tap(find.text('Dismiss'));
      expect(applied, isTrue);
      expect(dismissed, isTrue);
    });
  });
}
