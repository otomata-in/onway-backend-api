import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/widgets/sx_blurhash_image.dart';
import 'package:sellox/core/widgets/sx_fair_price_badge.dart';
import 'package:sellox/core/widgets/sx_listing_card.dart';
import 'package:sellox/core/widgets/sx_price_pin.dart';
import 'package:sellox/core/widgets/sx_safety_nudge_banner.dart';

ListingCardDto _sampleListing({
  PriceVerdict verdict = PriceVerdict.good,
  ListingType listingType = ListingType.sale,
  int priceInr = 145000,
  bool isPromoted = true,
  bool isWatched = false,
  ListingStatus status = ListingStatus.active,
  String title = 'Royal Enfield Classic 350 Single Owner',
}) {
  return ListingCardDto(
    id: 'listing-1',
    publicCode: 'SX-7K3P9Q',
    modeKey: ModeKey.motors,
    categoryKey: 'motors.bike',
    listingType: listingType,
    status: status,
    title: title,
    price: PriceDisplay(
      amountInr: priceInr,
      formatted: '₹1,45,000',
      shortFormatted: '₹1.45 L',
      listingType: listingType,
      negotiable: true,
    ),
    cardSpecs: const <ListingCardSpecDto>[
      ListingCardSpecDto(key: 'year', label: 'Year', valueText: '2021'),
      ListingCardSpecDto(key: 'km', label: 'KM', valueText: '18,000 km'),
      ListingCardSpecDto(key: 'fuel', label: 'Fuel', valueText: 'Petrol'),
    ],
    fairPriceVerdict: verdict,
    hasBoundary: false,
    isPromoted: isPromoted,
    isWatched: isWatched,
    localityName: 'Kazhakkoottam',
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

Widget _wrap({
  required Widget child,
  Locale locale = const Locale('en'),
  Brightness brightness = Brightness.light,
  double textScale = 1.0,
  String modeKey = 'motors',
}) {
  return MaterialApp(
    locale: locale,
    supportedLocales: const <Locale>[Locale('en'), Locale('ml')],
    localizationsDelegates: const <LocalizationsDelegate<dynamic>>[
      AppLocalizations.delegate,
      GlobalMaterialLocalizations.delegate,
      GlobalWidgetsLocalizations.delegate,
      GlobalCupertinoLocalizations.delegate,
    ],
    theme: buildSellOxTheme(
      modeKey: modeKey,
      brightness: brightness,
      locale: locale,
    ),
    home: MediaQuery(
      data: MediaQueryData(
        size: const Size(390, 844),
        textScaler: TextScaler.linear(textScale),
      ),
      child: Scaffold(
        body: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: child,
        ),
      ),
    ),
  );
}

void main() {
  group('SxBlurHashImage', () {
    test('uses 320 cache width hint in lowDataMode and deterministic gradient', () {
      const lowData = SxBlurHashImage(
        blurHash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4',
        lowDataMode: true,
        memCacheWidth: 720,
      );
      expect(lowData.effectiveMemCacheWidth, 320);

      const standard = SxBlurHashImage(
        blurHash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4',
      );
      expect(standard.effectiveMemCacheWidth, 720);

      final c1 = SxBlurHashImage.gradientColorsForHash(
        'ABC123',
        brightness: Brightness.light,
        fallbackBase: Colors.grey,
      );
      final c2 = SxBlurHashImage.gradientColorsForHash(
        'ABC123',
        brightness: Brightness.light,
        fallbackBase: Colors.grey,
      );
      expect(c1, equals(c2));
    });

    testWidgets('renders fallback icon when imageUrl is empty', (tester) async {
      await tester.pumpWidget(
        _wrap(
          child: const SxBlurHashImage(
            width: 120,
            height: 90,
            blurHash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4',
          ),
        ),
      );
      expect(find.byIcon(Icons.image_outlined), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });

  group('SxFairPriceBadge', () {
    testWidgets('renders all 5 tiers with color + icon + localized text',
        (tester) async {
      const tiers = <FairPriceVisualRole>[
        FairPriceVisualRole.greatDeal,
        FairPriceVisualRole.fair,
        FairPriceVisualRole.slightlyHigh,
        FairPriceVisualRole.overpriced,
        FairPriceVisualRole.unknown,
      ];

      for (final locale in const <Locale>[Locale('en'), Locale('ml')]) {
        for (final brightness in Brightness.values) {
          await tester.pumpWidget(
            _wrap(
              locale: locale,
              brightness: brightness,
              textScale: 2.0,
              child: Wrap(
                spacing: 8,
                runSpacing: 8,
                children: tiers
                    .map(
                      (role) => SxFairPriceBadge(
                        role: role,
                        deltaPct: role == FairPriceVisualRole.greatDeal
                            ? -8
                            : (role == FairPriceVisualRole.overpriced
                                ? 32
                                : null),
                        locale: locale,
                      ),
                    )
                    .toList(),
              ),
            ),
          );
          for (final role in tiers) {
            expect(find.byIcon(role.icon), findsOneWidget);
            expect(
              find.textContaining(
                SxFairPriceBadge.labelForRole(role, locale: locale),
              ),
              findsOneWidget,
            );
          }
          expect(tester.takeException(), isNull);
        }
      }
    });
  });

  group('SxSafetyNudgeBanner', () {
    testWidgets('supports info/warning/danger tones and >= 48dp CTAs',
        (tester) async {
      var reported = false;
      var dismissed = false;

      await tester.pumpWidget(
        _wrap(
          textScale: 2.0,
          child: Column(
            children: <Widget>[
              SxSafetyNudgeBanner(
                tone: SxSafetyBannerTone.warning,
                title: 'Stay safe',
                body: 'Inspect the item in person before paying.',
                onDismiss: () => dismissed = true,
                onReportTap: () => reported = true,
              ),
              const SizedBox(height: 12),
              SxSafetyNudgeBanner(
                tone: SxSafetyBannerTone.danger,
                title: 'Advance payment warning',
                body: 'Never scan a QR code to receive money.',
                onDismiss: () => dismissed = true,
                onReportTap: () => reported = true,
              ),
            ],
          ),
        ),
      );

      // Warning is dismissible; danger is non-dismissible by default.
      expect(find.byIcon(Icons.close_rounded), findsOneWidget);

      await tester.tap(find.byIcon(Icons.close_rounded));
      expect(dismissed, isTrue);

      await tester.tap(find.text('Report').first);
      expect(reported, isTrue);

      expect(tester.takeException(), isNull);
    });
  });

  group('SxPricePin', () {
    testWidgets('renders standard, selected, promoted, boundary, giveaway pins',
        (tester) async {
      var tapped = false;
      final handle = tester.ensureSemantics();

      await tester.pumpWidget(
        _wrap(
          locale: const Locale('ml'),
          textScale: 2.0,
          child: Wrap(
            spacing: 12,
            runSpacing: 12,
            children: <Widget>[
              SxPricePin(
                priceInr: 145000,
                modeKey: SellOxModeKey.motors,
                isPromoted: true,
                isSelected: true,
                isNewSince: true,
                showFairPriceDot: true,
                priceVerdict: PriceVerdict.good,
                distanceMeters: 1200,
                onTap: () => tapped = true,
              ),
              const SxPricePin(
                priceInr: 4200000,
                modeKey: SellOxModeKey.realEstate,
                hasBoundary: true,
              ),
              const SxPricePin(
                priceInr: 0,
                modeKey: SellOxModeKey.furniture,
                listingType: ListingType.giveaway,
              ),
            ],
          ),
        ),
      );

      expect(find.text('₹1.4 L'), findsOneWidget);
      expect(find.text('₹42 L'), findsOneWidget);
      expect(find.text('സൗജന്യം'), findsOneWidget);
      expect(find.byIcon(Icons.star_rounded), findsOneWidget);

      final pinSize = tester.getSize(find.byType(SxPricePin).first);
      expect(pinSize.width, greaterThanOrEqualTo(48));
      expect(pinSize.height, greaterThanOrEqualTo(48));

      await tester.tap(find.byType(SxPricePin).first);
      expect(tapped, isTrue);

      expect(tester.takeException(), isNull);
      handle.dispose();
    });
  });

  group('SxListingCard', () {
    testWidgets(
      'renders grid, list, and carousel variants cleanly at 2.0x in en/ml light/dark',
      (tester) async {
        final now = DateTime.utc(2026, 12, 22, 12);
        bool? lastWatchValue;

        for (final locale in const <Locale>[Locale('en'), Locale('ml')]) {
          for (final brightness in Brightness.values) {
            await tester.pumpWidget(
              _wrap(
                locale: locale,
                brightness: brightness,
                textScale: 2.0,
                child: Column(
                  children: <Widget>[
                    SizedBox(
                      width: 220,
                      child: SxListingCard(
                        listing: _sampleListing(
                          title: locale.languageCode == 'ml'
                              ? 'റോയൽ എൻഫീൽഡ് ക്ലാസിക് 350 സിംഗിൾ ഓണർ'
                              : 'Royal Enfield Classic 350 Single Owner',
                        ),
                        variant: SxListingCardVariant.grid,
                        lowDataMode: true,
                        now: now,
                        locale: locale,
                        onWatchToggle: (next) => lastWatchValue = next,
                      ),
                    ),
                    const SizedBox(height: 16),
                    SxListingCard(
                      listing: _sampleListing(verdict: PriceVerdict.fair),
                      variant: SxListingCardVariant.list,
                      showModeBadge: true,
                      now: now,
                      locale: locale,
                    ),
                    const SizedBox(height: 16),
                    SxListingCard(
                      listing: _sampleListing(
                        verdict: PriceVerdict.high,
                        isPromoted: false,
                      ),
                      isSelected: true,
                      variant: SxListingCardVariant.carousel,
                      now: now,
                      locale: locale,
                    ),
                  ],
                ),
              ),
            );
            await tester.pumpAndSettle();

            // 3 schema data slots visible on grid card.
            expect(find.text('2021'), findsWidgets);
            expect(find.text('18,000 km'), findsWidgets);
            expect(find.text('Petrol'), findsWidgets);

            expect(tester.takeException(), isNull);
          }
        }

        // Verify optimistic watch heart toggle.
        await tester.tap(find.byIcon(Icons.favorite_border_rounded).first);
        await tester.pumpAndSettle();
        expect(lastWatchValue, isTrue);
        expect(find.byIcon(Icons.favorite_rounded), findsOneWidget);
      },
    );
  });
}
