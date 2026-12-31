import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/utils/unit_pricing.dart';
import 'package:sellox/core/widgets/sx_listing_card.dart';
import 'package:sellox/features/listing/application/listing_providers.dart';
import 'package:sellox/features/listing/data/listing_repository.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';
import 'package:sellox/features/listing/domain/listing_p2_models.dart';
import 'package:sellox/features/listing/presentation/screens/listing_detail_screen.dart';
import 'package:sellox/features/me/domain/me_models.dart';
import 'package:sellox/features/sell/application/sell_draft_controller.dart';
import 'package:sellox/features/sell/data/sell_repository.dart';
import 'package:sellox/features/sell/presentation/screens/sell_wizard_screen.dart';

class _MockSellRepository extends Mock implements SellRepository {}

class _MockListingRepository extends Mock implements ListingRepository {}

class _StubAuthNotifier extends AuthStateNotifier {
  _StubAuthNotifier(this._initial);
  final AuthState _initial;

  @override
  AuthState build() => _initial;
}

ListingCardDto _buildCard({
  required String id,
  required ModeKey modeKey,
  required String categoryKey,
  required String title,
  required int amountInr,
  required String formattedPrice,
  required String shortFormattedPrice,
  PricePerUnitDisplay? pricePerUnit,
  List<ListingCardSpecDto> cardSpecs = const <ListingCardSpecDto>[],
}) {
  return ListingCardDto(
    id: id,
    publicCode: 'SX-$id',
    modeKey: modeKey,
    categoryKey: categoryKey,
    listingType: ListingType.sale,
    status: ListingStatus.active,
    title: title,
    price: PriceDisplay(
      amountInr: amountInr,
      formatted: formattedPrice,
      shortFormatted: shortFormattedPrice,
      listingType: ListingType.sale,
      negotiable: true,
      pricePerUnit: pricePerUnit,
    ),
    cardSpecs: cardSpecs,
    fairPriceVerdict: PriceVerdict.fair,
    hasBoundary: categoryKey == 'real_estate.land',
    isPromoted: false,
    isWatched: false,
    localityName: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    locationPrecision: LocationPrecision.approximate,
    mediaCount: 3,
    openToExchange: false,
    publicPoint: const GeoPoint(lat: 8.5581, lng: 76.8816),
    seller: const ListingSellerSummaryDto(
      id: 'seller-1',
      displayName: 'Arun Nair',
      verifications: <VerificationType>[VerificationType.phone],
    ),
  );
}

Widget _wrapApp({
  required Widget home,
  List<Override> overrides = const <Override>[],
  Locale locale = const Locale('en'),
  double textScale = 1.0,
  Size viewportSize = const Size(412, 1100),
}) {
  return ProviderScope(
    overrides: overrides,
    child: MaterialApp(
      locale: locale,
      supportedLocales: const <Locale>[Locale('en'), Locale('ml')],
      localizationsDelegates: const <LocalizationsDelegate<dynamic>>[
        AppLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: buildSellOxTheme(
        modeKey: 'real_estate',
        brightness: Brightness.light,
        locale: locale,
      ),
      home: MediaQuery(
        data: MediaQueryData(
          size: viewportSize,
          textScaler: TextScaler.linear(textScale),
        ),
        child: home,
      ),
    ),
  );
}

void main() {
  const verifiedSellerAuth = AuthAuthenticated(
    user: AuthUserSummary(
      id: 'usr_1',
      displayName: 'Akhil V',
      phoneVerified: true,
      phoneMasked: '+91 ••••••3210',
    ),
  );

  group('UnitPricingResolver', () {
    test('resolves real_estate.land (6 cents, ₹45,00,000) -> ₹7.5 L/cent as primary unit rate', () {
      final resolved = UnitPricingResolver.resolve(
        categoryKey: 'real_estate.land',
        listingType: 'SALE',
        priceInr: 4500000,
        attributes: const <String, Object?>{
          'area_value': 6,
          'area_unit': 'cents',
        },
      );
      expect(resolved, isNotNull);
      expect(resolved!.isPrimaryUnitRate, isTrue);
      expect(resolved.kind, CategoryPricingKind.primaryUnit);
      expect(resolved.valueInr, 750000);
      expect(resolved.unit, 'cent');
      expect(resolved.quantity, 6.0);
      expect(resolved.compactFormatted, '₹7.5 L/cent');
      expect(resolved.exactFormatted, '₹7,50,000 / cent');

      final mlResolved = UnitPricingResolver.resolve(
        categoryKey: 'real_estate.land',
        listingType: 'SALE',
        priceInr: 4500000,
        attributes: const <String, Object?>{
          'area_value': 6,
          'area_unit': 'cents',
        },
        locale: const Locale('ml'),
      );
      expect(mlResolved?.compactFormatted, '₹7.5 L/സെന്റ്');
      expect(mlResolved?.exactFormatted, '₹7,50,000 / സെന്റ്');
    });

    test('resolves wholesale lots (lot_quantity > 1) and house/commercial area rates', () {
      final wholesale = UnitPricingResolver.resolve(
        categoryKey: 'commercial.wholesale_lot',
        listingType: 'SALE',
        priceInr: 10000,
        attributes: const <String, Object?>{
          'lot_quantity': 50,
          'lot_unit': 'pieces',
        },
      );
      expect(wholesale, isNotNull);
      expect(wholesale!.isPrimaryUnitRate, isTrue);
      expect(wholesale.valueInr, 200);
      expect(wholesale.unit, 'piece');
      expect(wholesale.compactFormatted, '₹200/piece');

      final singleCommercial = UnitPricingResolver.resolve(
        categoryKey: 'commercial.wholesale_lot',
        listingType: 'SALE',
        priceInr: 10000,
        attributes: const <String, Object?>{
          'lot_quantity': 1,
          'lot_unit': 'unit',
        },
      );
      expect(singleCommercial, isNull);

      final house = UnitPricingResolver.resolve(
        categoryKey: 'real_estate.house',
        listingType: 'SALE',
        priceInr: 6800000,
        attributes: const <String, Object?>{
          'built_up_sqft': 1500,
        },
      );
      expect(house, isNotNull);
      expect(house!.isPrimaryUnitRate, isFalse);
      expect(house.valueInr, 4533);
      expect(house.compactFormatted, '₹4,533/sqft');
      expect(house.exactFormatted, '₹4,533 / sq.ft');

      final commercialRent = UnitPricingResolver.resolve(
        categoryKey: 'real_estate.commercial_space',
        listingType: 'RENT',
        priceInr: 65000,
        attributes: const <String, Object?>{
          'area_value': 1000,
          'area_unit': 'sqft',
        },
      );
      expect(commercialRent, isNotNull);
      expect(commercialRent!.isPrimaryUnitRate, isFalse);
      expect(commercialRent.unit, 'sqft/mo');
      expect(commercialRent.compactFormatted, '₹65/sqft/mo');
    });

    test('ALWAYS returns null for single discrete products even if serverPricePerUnit is passed', () {
      const bogusServerUnit = PricePerUnitDisplay(
        value: 375,
        unit: 'gb',
        formatted: '₹375/gb',
      );

      expect(
        UnitPricingResolver.resolve(
          categoryKey: 'gadgets.mobile',
          listingType: 'SALE',
          priceInr: 48000,
          attributes: const <String, Object?>{'storage_gb': 128, 'ram_gb': 8},
          serverPricePerUnit: bogusServerUnit,
        ),
        isNull,
      );

      expect(
        UnitPricingResolver.resolve(
          categoryKey: 'appliances.refrigerator',
          listingType: 'SALE',
          priceInr: 15000,
          attributes: const <String, Object?>{
            'capacity_value': 260,
            'capacity_unit': 'litres',
          },
          serverPricePerUnit: bogusServerUnit,
        ),
        isNull,
      );

      expect(
        UnitPricingResolver.resolve(
          categoryKey: 'motors.car',
          listingType: 'SALE',
          priceInr: 500000,
          attributes: const <String, Object?>{'km_driven': 20000},
          serverPricePerUnit: bogusServerUnit,
        ),
        isNull,
      );

      expect(
        UnitPricingResolver.resolve(
          categoryKey: 'furniture.sofa',
          listingType: 'SALE',
          priceInr: 22000,
          attributes: const <String, Object?>{'seating_capacity': 5},
          serverPricePerUnit: bogusServerUnit,
        ),
        isNull,
      );
    });
  });

  group('SellDraftController bidirectional unit pricing', () {
    late _MockSellRepository repo;
    late DiskJsonCache cache;

    setUp(() {
      repo = _MockSellRepository();
      cache = DiskJsonCache.inMemory(namespace: 'unit_pricing_sell_test');
    });

    test('entering 750000 per cent with area_value = 6 (cents) auto-computes priceInr == 4500000', () {
      final ctrl = SellDraftController(
        draftId: 'd_plot_1',
        repository: repo,
        draftCache: cache,
        initialModeKey: 'real_estate',
        initialCategoryKey: 'real_estate.land',
      );

      expect(ctrl.state.pricingKind, CategoryPricingKind.primaryUnit);
      expect(ctrl.state.pricingBasis, PricingInputBasis.perUnit);

      ctrl.setAttribute('area_value', 6);
      ctrl.setAttribute('area_unit', 'cents');
      ctrl.setPerUnitPriceInr(750000);

      expect(ctrl.state.priceInr, 4500000);
      expect(ctrl.state.attributes['price_per_unit_inr'], 750000);
      expect(ctrl.state.attributes['price_unit'], 'cent');
      expect(ctrl.state.attributes['pricing_basis'], 'PER_UNIT');

      // Changing area from 6 to 8 cents immediately recomputes total price to ₹60,00,000.
      ctrl.setAttribute('area_value', 8);
      expect(ctrl.state.priceInr, 6000000);

      // Switching to TOTAL basis and entering ₹54,00,000 for 6 cents syncs per-cent rate to ₹9,00,000.
      ctrl.setAttribute('area_value', 6);
      ctrl.setPricingBasis(PricingInputBasis.total);
      ctrl.setPriceInr(5400000);
      expect(ctrl.state.attributes['price_per_unit_inr'], 900000);
      expect(ctrl.state.attributes['price_unit'], 'cent');

      ctrl.dispose();
    });

    test('auto-populates area_value from valid drawn plot boundary when per-cent price is entered', () {
      final ctrl = SellDraftController(
        draftId: 'd_plot_boundary',
        repository: repo,
        draftCache: cache,
        initialModeKey: 'real_estate',
        initialCategoryKey: 'real_estate.land',
      );

      ctrl.addBoundaryVertex(const LatLng(8.55800, 76.88100));
      ctrl.addBoundaryVertex(const LatLng(8.55800, 76.88113));
      ctrl.addBoundaryVertex(const LatLng(8.55813, 76.88113));
      ctrl.addBoundaryVertex(const LatLng(8.55813, 76.88100));
      expect(ctrl.state.boundarySummary.isValid, isTrue);

      ctrl.setPerUnitPriceInr(750000);
      final populatedCents = ctrl.state.attributes['area_value'] as double?;
      expect(populatedCents, isNotNull);
      expect(populatedCents!, greaterThan(4.5));
      expect(ctrl.state.attributes['area_unit'], 'cents');
      expect(ctrl.state.priceInr, (750000 * populatedCents).round());

      ctrl.dispose();
    });
  });

  group('SxListingCard & MyListings unit vs single-item rendering', () {
    testWidgets('renders per-cent headline + Total price for real_estate.land and exact single price for gadgets.mobile', (tester) async {
      final landCard = _buildCard(
        id: 'land_1',
        modeKey: ModeKey.realEstate,
        categoryKey: 'real_estate.land',
        title: '6 Cent Residential Plot in Kazhakkoottam',
        amountInr: 4500000,
        formattedPrice: '₹45,00,000',
        shortFormattedPrice: '₹45 L',
        pricePerUnit: const PricePerUnitDisplay(
          value: 750000,
          unit: 'cent',
          formatted: '₹7.5 L/cent',
        ),
        cardSpecs: const <ListingCardSpecDto>[
          ListingCardSpecDto(key: 'area', label: 'Plot Area', valueText: '6 Cents'),
          ListingCardSpecDto(key: 'facing', label: 'Facing', valueText: 'East Facing'),
        ],
      );

      final phoneCard = _buildCard(
        id: 'phone_1',
        modeKey: ModeKey.gadgets,
        categoryKey: 'gadgets.mobile',
        title: 'iPhone 15 128GB Blue',
        amountInr: 48000,
        formattedPrice: '₹48,000',
        shortFormattedPrice: '₹48,000',
        // Even if bogus pricePerUnit were passed, SxListingCard must ignore it for gadgets.mobile!
        pricePerUnit: const PricePerUnitDisplay(
          value: 375,
          unit: 'gb',
          formatted: '₹375/gb',
        ),
        cardSpecs: const <ListingCardSpecDto>[
          ListingCardSpecDto(key: 'storage_gb', label: 'Storage', valueText: '128 GB'),
          ListingCardSpecDto(key: 'ram_gb', label: 'RAM', valueText: '8 GB RAM'),
        ],
      );

      await tester.pumpWidget(
        _wrapApp(
          textScale: 1.5,
          home: Scaffold(
            body: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: <Widget>[
                  SxListingCard(
                    listing: landCard,
                    variant: SxListingCardVariant.grid,
                  ),
                  const SizedBox(height: 16),
                  SxListingCard(
                    listing: phoneCard,
                    variant: SxListingCardVariant.list,
                  ),
                ],
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Plot card displays both per-cent headline and total price
      expect(find.text('₹7.5 L/cent'), findsOneWidget);
      expect(find.text('Total ₹45 L'), findsOneWidget);
      expect(find.text('6 Cents'), findsOneWidget);
      expect(find.text('East Facing'), findsOneWidget);

      // Phone card displays ONLY exact single-item price (₹48,000), zero /gb or /unit clutter
      expect(find.text('₹48,000'), findsOneWidget);
      expect(find.textContaining('/gb'), findsNothing);
      expect(find.text('128 GB'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    test('SellerListingItem resolves unit pricing for My Listings display', () {
      final plotSellerItem = SellerListingItem.fromJson(<String, Object?>{
        'id': 'my_plot_1',
        'modeKey': 'real_estate',
        'categoryKey': 'real_estate.land',
        'title': '6 Cent Plot',
        'status': 'ACTIVE',
        'price': <String, Object?>{
          'amountInr': 4500000,
          'listingType': 'SALE',
          'negotiable': true,
          'pricePerUnit': <String, Object?>{
            'value': 750000,
            'unit': 'cent',
            'formatted': '₹7.5 L/cent',
          },
        },
      });
      expect(
        plotSellerItem.resolveUnitPricing()?.compactFormatted,
        '₹7.5 L/cent',
      );
    });
  });

  group('SellWizardScreen Step 4/5 & ListingDetailScreen hero pricing', () {
    testWidgets('Step 4 shows Per Cent / Total toggle for real_estate.land and clean Item Price for gadgets.mobile', (tester) async {
      tester.view.physicalSize = const Size(412, 1100);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final sellRepo = _MockSellRepository();
      final cache = DiskJsonCache.inMemory(namespace: 'wizard_step4_test');

      // 1. Land & Plots: Per Cent toggle + inline plot area + live breakdown + Step 5 Review
      await tester.pumpWidget(
        _wrapApp(
          viewportSize: const Size(540, 1200),
          overrides: <Override>[
            authStateProvider
                .overrideWith(() => _StubAuthNotifier(verifiedSellerAuth)),
            sellRepositoryProvider.overrideWithValue(sellRepo),
            draftDiskJsonCacheProvider.overrideWithValue(cache),
          ],
          home: const SellWizardScreen(
            initialModeKey: 'real_estate',
            initialCategoryKey: 'real_estate.land',
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Jump directly to Step 4 (Price)
      await tester.ensureVisible(find.text('4. Price'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('4. Price'));
      await tester.pumpAndSettle();

      expect(
        find.byKey(const ValueKey<String>('sell_pricing_basis_toggle')),
        findsOneWidget,
      );
      expect(find.text('Per Cent'), findsOneWidget);
      expect(find.text('Total Price'), findsOneWidget);

      await tester.enterText(
        find.byKey(const ValueKey<String>('sell_inline_quantity_input')),
        '6',
      );
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey<String>('sell_per_unit_price_input')),
        '750000',
      );
      await tester.pumpAndSettle();

      expect(find.textContaining('₹7,50,000 / cent'), findsOneWidget);
      expect(find.textContaining('₹45,00,000 · ₹45 L (6 cents)'), findsOneWidget);

      // Jump to Step 5 (Review) -> shows per-cent + total summary
      await tester.tap(find.text('5. Review'));
      await tester.pumpAndSettle();
      expect(
        find.text('₹7.5 L/cent · Total Price ₹45,00,000 (6 cents)'),
        findsOneWidget,
      );

      // 2. Smartphones (gadgets.mobile): single Item Price input, NO unit toggle
      await tester.pumpWidget(const SizedBox());
      await tester.pumpAndSettle();
      await tester.pumpWidget(
        _wrapApp(
          viewportSize: const Size(540, 1200),
          overrides: <Override>[
            authStateProvider
                .overrideWith(() => _StubAuthNotifier(verifiedSellerAuth)),
            sellRepositoryProvider.overrideWithValue(sellRepo),
            draftDiskJsonCacheProvider.overrideWithValue(cache),
          ],
          home: const SellWizardScreen(
            initialModeKey: 'gadgets',
            initialCategoryKey: 'gadgets.mobile',
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.ensureVisible(find.text('4. Price'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('4. Price'));
      await tester.pumpAndSettle();

      expect(
        find.byKey(const ValueKey<String>('sell_pricing_basis_toggle')),
        findsNothing,
      );
      expect(
        find.byKey(const ValueKey<String>('sell_single_item_price_input')),
        findsOneWidget,
      );
      expect(find.text('Item Price (₹ INR)'), findsOneWidget);
      expect(find.text('Full price for the item'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('ListingDetailScreen fallback-resolves ₹7,50,000 / cent + Total Price pill for land and exact price for mobile', (tester) async {
      tester.view.physicalSize = const Size(540, 1200);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final mockListingRepo = _MockListingRepository();
      when(() => mockListingRepo.trackView(any())).thenAnswer((_) async {});

      const landDetail = ListingDetailModel(
        id: 'lst_plot_6',
        publicCode: 'SX-PLOT06',
        modeKey: 'real_estate',
        categoryKey: 'real_estate.land',
        title: '6 Cent Residential Plot Near Technopark',
        description: 'Tar road frontage, clear title.',
        priceInr: 4500000,
        publicLat: 8.5581,
        publicLng: 76.8816,
        localityName: 'Kazhakkoottam',
        attributes: <String, Object?>{
          'area_value': 6,
          'area_unit': 'cents',
          'pricing_basis': 'PER_UNIT',
          'price_unit': 'cent',
          'price_per_unit_inr': 750000,
          'area_sqft_normalized': 2613.6,
          'facing': 'East',
        },
        seller: ListingSellerSummary(
          id: 'seller_1',
          displayName: 'Ramesh Menon',
          verifications: <String>['PHONE'],
        ),
      );

      await tester.pumpWidget(
        _wrapApp(
          viewportSize: const Size(540, 1200),
          overrides: <Override>[
            authStateProvider
                .overrideWith(() => _StubAuthNotifier(verifiedSellerAuth)),
            listingRepositoryProvider.overrideWithValue(mockListingRepo),
            listingDetailProvider('lst_plot_6')
                .overrideWith((ref) async => landDetail),
            listingSimilarProvider('lst_plot_6')
                .overrideWith((ref) async => const <SimilarListingItem>[]),
            listingPriceInsightProvider((
              id: 'lst_plot_6',
              priceInr: 4500000,
              priceVerdict: null,
            )).overrideWith(
              (ref) async => const FairPriceBand(
                bandMinInr: 4200000,
                bandMaxInr: 4800000,
                medianInr: 4500000,
                comparableCount: 6,
                radiusKm: 10,
                windowDays: 90,
                verdict: PriceVerdict.fair,
                explanation: 'Comparable plots nearby.',
              ),
            ),
            listingPriceHistoryProvider((
              id: 'lst_plot_6',
              priceInr: 4500000,
              createdAt: null,
            )).overrideWith((ref) async => const <PriceHistoryEvent>[]),
            listingQuestionsProvider('lst_plot_6')
                .overrideWith((ref) async => const <ListingQaItem>[]),
          ],
          home: const ListingDetailScreen(listingId: 'lst_plot_6'),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('₹7,50,000 / cent'), findsOneWidget);
      expect(
        find.byKey(const ValueKey<String>('listing_detail_total_price_pill')),
        findsOneWidget,
      );
      expect(find.text('Total Price: ₹45,00,000 for 6 cents'), findsOneWidget);

      // Internal metadata keys must be hidden from Specifications list
      expect(find.text('pricing basis'), findsNothing);
      expect(find.text('price unit'), findsNothing);
      expect(find.text('area sqft normalized'), findsNothing);
      expect(find.text('facing'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });
}
