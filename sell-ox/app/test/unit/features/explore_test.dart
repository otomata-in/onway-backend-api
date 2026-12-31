import 'package:dio/dio.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/explore/application/explore_map_controller.dart';
import 'package:sellox/features/explore/data/explore_repository.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';
import 'package:sellox/features/explore/domain/explore_models.dart';
import 'package:sellox/features/explore/explore_routes.dart';
import 'package:sellox/features/explore/presentation/widgets/sx_map_peek_carousel.dart';
import 'package:sellox/features/explore/presentation/widgets/sx_radius_selector_sheet.dart';

const GeoBoundsDto _kSampleBounds = GeoBoundsDto(
  minLat: 8.51,
  minLng: 76.84,
  maxLat: 8.60,
  maxLng: 76.92,
);

ListingCardDto _sampleCard({
  String id = 'lst_1',
  String title = '2021 Honda Activa 6G',
  int priceInr = 58000,
  double lat = 8.5581,
  double lng = 76.8816,
}) {
  return ListingCardDto(
    id: id,
    publicCode: 'SX-${id.toUpperCase()}',
    title: title,
    modeKey: ModeKey.motors,
    categoryKey: 'motors.scooter',
    listingType: ListingType.sale,
    status: ListingStatus.active,
    condition: ItemCondition.good,
    price: PriceDisplay(
      amountInr: priceInr,
      formatted: '₹$priceInr',
      shortFormatted: '₹58k',
      negotiable: true,
      listingType: ListingType.sale,
    ),
    publicPoint: GeoPoint(lat: lat, lng: lng),
    locationPrecision: LocationPrecision.approximate,
    localityName: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    hasBoundary: false,
    isPromoted: false,
    openToExchange: false,
    mediaCount: 1,
    fairPriceVerdict: PriceVerdict.good,
    cardSpecs: const <ListingCardSpecDto>[
      ListingCardSpecDto(
        key: 'year',
        label: 'Year',
        valueText: '2021',
      ),
    ],
    seller: const ListingSellerSummaryDto(
      id: 'usr_1',
      displayName: 'Arun K',
      verifications: <VerificationType>[VerificationType.phone],
    ),
  );
}

MapPinDto _samplePin({
  String id = 'lst_1',
  ModeKey modeKey = ModeKey.motors,
  bool hasBoundary = false,
  LocationPrecision precision = LocationPrecision.approximate,
  GeoPolygon? boundary,
  bool isPromoted = false,
}) {
  return MapPinDto(
    listingId: id,
    publicCode: 'SX-$id',
    modeKey: modeKey,
    categoryKey: modeKey == ModeKey.realEstate
        ? 'real_estate.land'
        : 'motors.scooter',
    listingType: ListingType.sale,
    priceInr: modeKey == ModeKey.realEstate ? 4500000 : 58000,
    shortPrice: modeKey == ModeKey.realEstate ? '₹45 L' : '₹58k',
    priceVerdict: PriceVerdict.good,
    publicLocation: const GeoPoint(lat: 8.5581, lng: 76.8816),
    locationPrecision: precision,
    hasBoundary: hasBoundary,
    boundary: boundary,
    isPromoted: isPromoted,
  );
}

class _FakeExploreRepository implements ExploreRepository {
  MapViewportResponse? nextViewport;
  List<ListingCardDto> nextListings = <ListingCardDto>[];
  ExploreViewportCacheSnapshot? cached;
  bool shouldThrow = false;
  int viewportCallCount = 0;
  final List<CancelToken?> receivedTokens = <CancelToken?>[];

  @override
  Future<MapViewportResponse> fetchViewport({
    required DiscoveryFilterState filter,
    required GeoBoundsDto bounds,
    required int zoom,
    String? since,
    CancelToken? cancelToken,
  }) async {
    viewportCallCount++;
    receivedTokens.add(cancelToken);
    if (shouldThrow) {
      throw DioException(
        requestOptions: RequestOptions(path: '/v1/map/listings'),
        type: DioExceptionType.connectionError,
        message: 'offline',
      );
    }
    return nextViewport ??
        MapViewportResponse(
          clusters: const <MapClusterDto>[],
          pins: <MapPinDto>[_samplePin()],
          mode: ModeKey.all,
          totalInViewport: 1,
          zoom: zoom,
        );
  }

  @override
  Future<List<ListingCardDto>> fetchCarouselListings({
    required DiscoveryFilterState filter,
    required GeoBoundsDto bounds,
    int limit = 20,
    CancelToken? cancelToken,
  }) async {
    if (shouldThrow) {
      throw DioException(
        requestOptions: RequestOptions(path: '/v1/search'),
        type: DioExceptionType.connectionError,
        message: 'offline',
      );
    }
    return nextListings;
  }

  @override
  Future<ExploreViewportCacheSnapshot?> readCachedViewport(
    String modeKey,
  ) async {
    return cached;
  }

  @override
  Future<void> writeCachedViewport(
    String modeKey,
    ExploreViewportCacheSnapshot snapshot,
  ) async {
    cached = snapshot;
  }
}

void main() {
  test('exploreRoutes exports canonical /explore route', () {
    expect(exploreRoutes.map((r) => r.path), contains(RoutePaths.explore));
  });

  test('DiscoveryFilterState resetForMode preserves center & clears facets', () {
    const initial = DiscoveryFilterState(
      mode: SellOxModeKey.realEstate,
      categoryKey: 'real_estate.land',
      priceMin: 1000000,
      priceMax: 5000000,
      attributes: <String, Object?>{'attr.facing': 'east'},
      center: LatLng(8.5241, 76.9366),
      localityName: 'Pattom',
      radiusKm: 10,
    );

    expect(initial.activeFilterCount, 3);

    final next = initial.resetForMode(SellOxModeKey.motors);
    expect(next.mode, SellOxModeKey.motors);
    expect(next.categoryKey, isNull);
    expect(next.priceMin, isNull);
    expect(next.priceMax, isNull);
    expect(next.attributes, isEmpty);
    expect(next.center, const LatLng(8.5241, 76.9366));
    expect(next.localityName, 'Pattom');
    expect(next.radiusKm, SellOxModeKey.motors.defaultRadiusKm);
  });

  test('ExploreMapController enforces 1.5s auto-search debounce & loop guards',
      () async {
    final fakeRepo = _FakeExploreRepository()
      ..nextListings = <ListingCardDto>[
        _sampleCard(id: 'lst_1'),
        _sampleCard(id: 'lst_2', title: 'TVS Jupiter'),
      ];

    final container = ProviderContainer(
      overrides: [exploreRepositoryProvider.overrideWithValue(fakeRepo)],
    );
    addTearDown(container.dispose);

    final controller = container.read(exploreMapControllerProvider.notifier);
    await controller.fetchViewport(bounds: _kSampleBounds, zoom: 14);
    expect(container.read(exploreMapControllerProvider).listings.length, 2);
    expect(fakeRepo.viewportCallCount, 1);

    // Pin tap sets programmatic scroll guard; carousel echo is suppressed.
    controller.selectFromPin('lst_2');
    expect(
      container.read(exploreMapControllerProvider).isProgrammaticScroll,
      isTrue,
    );
    expect(controller.selectFromCarouselIndex(0), isFalse);
    controller.clearProgrammaticScrollGuard();

    // Carousel swipe sets programmatic move guard; camera move end suppresses pill.
    expect(controller.selectFromCarouselIndex(0), isTrue);
    expect(
      container.read(exploreMapControllerProvider).isProgrammaticMove,
      isTrue,
    );
    controller.onCameraMoveEnd(bounds: _kSampleBounds, zoom: 14);
    expect(
      container.read(exploreMapControllerProvider).showSearchThisArea,
      isFalse,
    );

    // Real user pan shows "Search this area" pill immediately and auto-searches
    // after the 1.5s idle debounce.
    controller.onCameraMoveEnd(bounds: _kSampleBounds, zoom: 14);
    expect(
      container.read(exploreMapControllerProvider).showSearchThisArea,
      isTrue,
    );
    await Future<void>.delayed(const Duration(milliseconds: 1600));
    expect(fakeRepo.viewportCallCount, 2);
    expect(
      container.read(exploreMapControllerProvider).showSearchThisArea,
      isFalse,
    );
  });

  test('visibleExactBoundaryPins renders real_estate EXACT polygons only at z>=14',
      () {
    const polygon = GeoPolygon(
      type: GeoPolygonType.polygon,
      coordinates: <List<List<double>>>[
        <List<double>>[
          <double>[76.88, 8.55],
          <double>[76.89, 8.55],
          <double>[76.89, 8.56],
          <double>[76.88, 8.55],
        ],
      ],
    );
    final exactPlot = _samplePin(
      id: 'exact_1',
      modeKey: ModeKey.realEstate,
      hasBoundary: true,
      precision: LocationPrecision.exact,
      boundary: polygon,
    );
    final approxPlot = _samplePin(
      id: 'approx_1',
      modeKey: ModeKey.realEstate,
      hasBoundary: true,
      precision: LocationPrecision.approximate,
      boundary: polygon,
    );

    final lowZoom = ExploreMapState(
      zoom: 13,
      pins: <MapPinDto>[exactPlot, approxPlot],
    );
    expect(lowZoom.visibleExactBoundaryPins, isEmpty);

    final highZoom = ExploreMapState(
      zoom: 14,
      pins: <MapPinDto>[exactPlot, approxPlot],
    );
    expect(
      highZoom.visibleExactBoundaryPins.map((p) => p.listingId),
      <String>['exact_1'],
    );
  });

  test('ExploreMapController falls back to offline cached area on failure',
      () async {
    final fakeRepo = _FakeExploreRepository()
      ..shouldThrow = true
      ..cached = ExploreViewportCacheSnapshot(
        viewport: MapViewportResponse(
          clusters: const <MapClusterDto>[],
          pins: <MapPinDto>[_samplePin(id: 'cached_1')],
          mode: ModeKey.all,
          totalInViewport: 1,
          zoom: 14,
        ),
        listings: <ListingCardDto>[_sampleCard(id: 'cached_1')],
        savedAtUtc: DateTime.utc(2026, 12, 22, 10, 0),
      );

    final container = ProviderContainer(
      overrides: [exploreRepositoryProvider.overrideWithValue(fakeRepo)],
    );
    addTearDown(container.dispose);

    await container
        .read(exploreMapControllerProvider.notifier)
        .fetchViewport(bounds: _kSampleBounds, zoom: 14);

    final state = container.read(exploreMapControllerProvider);
    expect(state.isOfflineCache, isTrue);
    expect(state.pins.map((p) => p.listingId), <String>['cached_1']);
  });

  testWidgets('SxRadiusSelectorSheet applies preset radius', (tester) async {
    int? applied;
    final themeExt = SellOxModeThemeExtension.resolve(
      modeKey: 'all',
      brightness: Brightness.light,
      locale: const Locale('en'),
    );

    await tester.pumpWidget(
      MaterialApp(
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
        theme: ThemeData(extensions: <ThemeExtension<dynamic>>[themeExt]),
        home: Scaffold(
          body: SxRadiusSelectorSheet(
            initialRadiusKm: 5,
            onApply: (val) => applied = val,
          ),
        ),
      ),
    );

    await tester.tap(find.text('25 km'));
    await tester.pump();
    await tester.tap(find.text('Apply · 25 km'));
    await tester.pump();
    expect(applied, 25);
  });

  testWidgets('SxMapPeekCarousel & SxClusterMarker render cleanly',
      (tester) async {
    final themeExt = SellOxModeThemeExtension.resolve(
      modeKey: 'all',
      brightness: Brightness.light,
      locale: const Locale('en'),
    );
    final controller = PageController(viewportFraction: 0.86);
    addTearDown(controller.dispose);
    var clusterTapped = false;

    await tester.pumpWidget(
      MaterialApp(
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
        theme: ThemeData(extensions: <ThemeExtension<dynamic>>[themeExt]),
        home: Scaffold(
          body: Column(
            children: <Widget>[
              SxClusterMarker(
                count: 14,
                minPriceLabel: '₹4.2 L',
                onTap: () => clusterTapped = true,
              ),
              SxMapPeekCarousel(
                pageController: controller,
                listings: <ListingCardDto>[_sampleCard(id: 'lst_1')],
                selectedListingId: 'lst_1',
                isProgrammaticScroll: false,
                onPageChanged: (_) {},
                onCardTap: (_) {},
              ),
            ],
          ),
        ),
      ),
    );

    expect(find.text('14'), findsOneWidget);
    expect(find.text('₹4.2 L'), findsOneWidget);
    await tester.tap(find.text('14'));
    expect(clusterTapped, isTrue);
  });
}
