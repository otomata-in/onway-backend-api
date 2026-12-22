import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/widgets/mode_top_bar.dart';
import 'package:sellox/core/widgets/sx_bottom_nav.dart';
import 'package:sellox/core/widgets/sx_fair_price_badge.dart';
import 'package:sellox/core/widgets/sx_listing_card.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/core/widgets/sx_price_pin.dart';
import 'package:sellox/core/widgets/sx_safety_nudge_banner.dart';

typedef _Variant = ({
  String name,
  Locale locale,
  Brightness brightness,
});

const List<_Variant> _kFourVariants = <_Variant>[
  (name: 'en-light', locale: Locale('en'), brightness: Brightness.light),
  (name: 'en-dark', locale: Locale('en'), brightness: Brightness.dark),
  (name: 'ml-light', locale: Locale('ml'), brightness: Brightness.light),
  (name: 'ml-dark', locale: Locale('ml'), brightness: Brightness.dark),
];

ListingCardDto _sampleListing(Locale locale) {
  final isMl = locale.languageCode == 'ml';
  return ListingCardDto(
    id: 'a11y-listing-1',
    publicCode: 'SX-A11Y01',
    modeKey: ModeKey.motors,
    categoryKey: 'motors.bike',
    listingType: ListingType.sale,
    status: ListingStatus.active,
    title: isMl
        ? 'റോയൽ എൻഫീൽഡ് ക്ലാസിക് 350 സിംഗിൾ ഓണർ'
        : 'Royal Enfield Classic 350 Single Owner',
    price: const PriceDisplay(
      amountInr: 145000,
      formatted: '₹1,45,000',
      shortFormatted: '₹1.45 L',
      listingType: ListingType.sale,
      negotiable: true,
    ),
    cardSpecs: isMl
        ? const <ListingCardSpecDto>[
            ListingCardSpecDto(key: 'year', label: 'വർഷം', valueText: '2021'),
            ListingCardSpecDto(key: 'km', label: 'കി.മീ', valueText: '18,000 km'),
            ListingCardSpecDto(key: 'fuel', label: 'ഇന്ധനം', valueText: 'പെട്രോൾ'),
          ]
        : const <ListingCardSpecDto>[
            ListingCardSpecDto(key: 'year', label: 'Year', valueText: '2021'),
            ListingCardSpecDto(key: 'km', label: 'KM', valueText: '18,000 km'),
            ListingCardSpecDto(key: 'fuel', label: 'Fuel', valueText: 'Petrol'),
          ],
    fairPriceVerdict: PriceVerdict.good,
    hasBoundary: false,
    isPromoted: true,
    isWatched: false,
    localityName: isMl ? 'കഴക്കൂട്ടം' : 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    locationPrecision: LocationPrecision.approximate,
    mediaCount: 4,
    openToExchange: false,
    publicPoint: const GeoPoint(lat: 8.568, lng: 76.873),
    distanceMeters: 1240,
    publishedAt: '2026-12-22T10:00:00.000Z',
    seller: const ListingSellerSummaryDto(
      id: 'seller-1',
      displayName: 'Arun Kumar',
      ratingAvg: 4.8,
      verifications: <VerificationType>[VerificationType.phone],
    ),
    thumbnail: const ListingMediaDto(
      id: 'media-1',
      sortOrder: 0,
      status: MediaStatus.ready,
      takenInApp: true,
      type: MediaKind.image,
      blurHash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4',
      variants: MediaVariants(),
    ),
  );
}

Future<void> _pumpVariant(
  WidgetTester tester, {
  required _Variant variant,
  required Widget child,
  double textScale = 2.0,
  String modeKey = 'motors',
}) async {
  tester.view.physicalSize = const Size(390, 844);
  tester.view.devicePixelRatio = 1.0;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);

  final baseTheme = buildSellOxTheme(
    modeKey: modeKey,
    brightness: variant.brightness,
    locale: variant.locale,
  );
  final theme = variant.brightness == Brightness.dark
      ? baseTheme.copyWith(scaffoldBackgroundColor: SellOxColors.canvasDark)
      : baseTheme;

  await tester.pumpWidget(
    ProviderScope(
      child: MaterialApp(
        locale: variant.locale,
        supportedLocales: const <Locale>[Locale('en'), Locale('ml')],
        localizationsDelegates: const <LocalizationsDelegate<dynamic>>[
          AppLocalizations.delegate,
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        theme: theme,
        home: MediaQuery(
          data: MediaQueryData(
            size: const Size(390, 844),
            textScaler: TextScaler.linear(textScale),
          ),
          child: Scaffold(
            backgroundColor: variant.brightness == Brightness.dark
                ? SellOxColors.canvasDark
                : null,
            body: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: child,
            ),
          ),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void _expectNoFlutterErrors(WidgetTester tester) {
  expect(tester.takeException(), isNull);
}

void _collectLabels(SemanticsNode node, List<String> out) {
  if (node.label.trim().isNotEmpty) {
    out.add(node.label.trim());
  }
  node.visitChildren((SemanticsNode child) {
    _collectLabels(child, out);
    return true;
  });
}

void _expectNonEmptySemantics(WidgetTester tester) {
  final root = tester.getSemantics(find.byType(Scaffold));
  final labels = <String>[];
  _collectLabels(root, labels);
  expect(labels, isNotEmpty);
}

Future<void> _withSemantics(
  WidgetTester tester,
  Future<void> Function() body,
) async {
  final handle = tester.ensureSemantics();
  try {
    await body();
  } finally {
    handle.dispose();
  }
}

void main() {
  group('P1-QA-07: 4-variant (en/ml x light/dark #0B1120) @ 2.0x text scale', () {
    for (final variant in _kFourVariants) {
      testWidgets(
        'SxListingCard (${variant.name}, 2.0x): 0 overflow, 48dp watch target, semantics',
        (tester) => _withSemantics(tester, () async {
          final listing = _sampleListing(variant.locale);
          await _pumpVariant(
            tester,
            variant: variant,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: <Widget>[
                SxListingCard(
                  listing: listing,
                  variant: SxListingCardVariant.list,
                  locale: variant.locale,
                  onTap: () {},
                  onWatchToggle: (_) {},
                ),
                const SizedBox(height: 16),
                SxListingCard(
                  listing: listing,
                  variant: SxListingCardVariant.carousel,
                  locale: variant.locale,
                  onTap: () {},
                  onWatchToggle: (_) {},
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: 240,
                  child: SxListingCard(
                    listing: listing,
                    variant: SxListingCardVariant.grid,
                    locale: variant.locale,
                    onTap: () {},
                    onWatchToggle: (_) {},
                  ),
                ),
              ],
            ),
          );

          _expectNoFlutterErrors(tester);
          _expectNonEmptySemantics(tester);
          await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        }),
      );

      testWidgets(
        'SxPricePin (${variant.name}, 2.0x): 0 overflow, 48dp target, semantics',
        (tester) => _withSemantics(tester, () async {
          await _pumpVariant(
            tester,
            variant: variant,
            child: Wrap(
              spacing: 12,
              runSpacing: 12,
              children: <Widget>[
                SxPricePin(
                  priceInr: 145000,
                  modeKey: SellOxModeKey.motors,
                  priceVerdict: PriceVerdict.good,
                  showFairPriceDot: true,
                  isPromoted: true,
                  distanceMeters: 1200,
                  locale: variant.locale,
                  onTap: () {},
                ),
                SxPricePin(
                  priceInr: 4500000,
                  modeKey: SellOxModeKey.realEstate,
                  hasBoundary: true,
                  isSelected: true,
                  locale: variant.locale,
                  onTap: () {},
                ),
                SxPricePin(
                  priceInr: 0,
                  modeKey: SellOxModeKey.furniture,
                  listingType: ListingType.giveaway,
                  locale: variant.locale,
                  onTap: () {},
                ),
              ],
            ),
          );

          _expectNoFlutterErrors(tester);
          _expectNonEmptySemantics(tester);
          await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        }),
      );

      testWidgets(
        'SxSafetyNudgeBanner (${variant.name}, 2.0x): 0 overflow, 48dp actions, semantics',
        (tester) => _withSemantics(tester, () async {
          final isMl = variant.locale.languageCode == 'ml';

          await _pumpVariant(
            tester,
            variant: variant,
            child: Column(
              children: <Widget>[
                SxSafetyNudgeBanner(
                  tone: SxSafetyBannerTone.info,
                  title: isMl ? 'പൊതുസ്ഥലത്ത് കാണുക' : 'Meet in a public place',
                  body: isMl
                      ? 'സാധനം നേരിട്ട് പരിശോധിച്ച് മാത്രം പണം നൽകുക.'
                      : 'Inspect the item in person before paying.',
                  onDismiss: () {},
                  locale: variant.locale,
                ),
                const SizedBox(height: 12),
                SxSafetyNudgeBanner(
                  tone: SxSafetyBannerTone.danger,
                  title: isMl
                      ? 'മുൻകൂർ പണം അയക്കരുത്'
                      : 'Do not send advance payment',
                  body: isMl
                      ? 'QR കോഡ് സ്കാൻ ചെയ്താൽ പണം ലഭിക്കില്ല.'
                      : 'Scanning a QR code sends money; it never receives money.',
                  onReportTap: () {},
                  locale: variant.locale,
                ),
              ],
            ),
          );

          _expectNoFlutterErrors(tester);
          _expectNonEmptySemantics(tester);
          await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        }),
      );

      testWidgets(
        'SxFairPriceBadge (${variant.name}, 2.0x): 0 overflow, semantics',
        (tester) => _withSemantics(tester, () async {
          await _pumpVariant(
            tester,
            variant: variant,
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: <Widget>[
                SxFairPriceBadge.fromVerdict(
                  PriceVerdict.good,
                  deltaPct: -12,
                  locale: variant.locale,
                ),
                SxFairPriceBadge.fromVerdict(
                  PriceVerdict.fair,
                  locale: variant.locale,
                ),
                SxFairPriceBadge.fromVerdict(
                  PriceVerdict.high,
                  deltaPct: 18,
                  locale: variant.locale,
                ),
                SxFairPriceBadge.fromVerdict(
                  PriceVerdict.unknown,
                  locale: variant.locale,
                ),
              ],
            ),
          );

          _expectNoFlutterErrors(tester);
          _expectNonEmptySemantics(tester);
        }),
      );

      testWidgets(
        'ModeTopBar (${variant.name}, 2.0x): 0 overflow, 48dp targets, semantics',
        (tester) => _withSemantics(tester, () async {
          await _pumpVariant(
            tester,
            variant: variant,
            child: ModeTopBar(
              unreadNotificationsCount: 5,
              onModeTap: () {},
              onSearchTap: () {},
              onAssistantTap: () {},
              onNotificationsTap: () {},
            ),
          );

          _expectNoFlutterErrors(tester);
          _expectNonEmptySemantics(tester);
          await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        }),
      );

      testWidgets(
        'SxBottomNav (${variant.name}, 2.0x): 0 overflow, 48dp targets, semantics',
        (tester) => _withSemantics(tester, () async {
          await _pumpVariant(
            tester,
            variant: variant,
            child: SxBottomNav(
              currentIndex: SxBottomNav.exploreIndex,
              dealsUnreadCount: 3,
              showMeVerificationDot: true,
              onTap: (_) {},
            ),
          );

          _expectNoFlutterErrors(tester);
          _expectNonEmptySemantics(tester);
          await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        }),
      );

      testWidgets(
        'SxOfflineBanner (${variant.name}, 2.0x): 0 overflow, 48dp retry target, semantics',
        (tester) => _withSemantics(tester, () async {
          await _pumpVariant(
            tester,
            variant: variant,
            child: SxOfflineBanner(
              isOffline: true,
              cachedAt: DateTime.utc(2026, 12, 22, 11, 30),
              now: DateTime.utc(2026, 12, 22, 12, 0),
              onRetry: () {},
            ),
          );

          _expectNoFlutterErrors(tester);
          _expectNonEmptySemantics(tester);
          await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        }),
      );
    }
  });
}
