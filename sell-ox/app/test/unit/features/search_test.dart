import 'package:dio/dio.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/search/application/search_controller.dart';
import 'package:sellox/features/search/data/search_repository.dart';
import 'package:sellox/features/search/domain/search_models.dart';
import 'package:sellox/features/search/presentation/screens/search_screen.dart';
import 'package:sellox/features/search/search_routes.dart';

ListingCardDto _searchCard(String id) {
  return ListingCardDto(
    id: id,
    publicCode: 'SX-$id',
    title: 'Honda Activa 6G 2020',
    modeKey: ModeKey.motors,
    categoryKey: 'motors.scooter',
    listingType: ListingType.sale,
    status: ListingStatus.active,
    condition: ItemCondition.good,
    price: const PriceDisplay(
      amountInr: 52000,
      formatted: '₹52,000',
      shortFormatted: '₹52k',
      negotiable: true,
      listingType: ListingType.sale,
    ),
    publicPoint: const GeoPoint(lat: 8.5581, lng: 76.8816),
    locationPrecision: LocationPrecision.approximate,
    localityName: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    hasBoundary: false,
    isPromoted: false,
    openToExchange: false,
    mediaCount: 1,
    fairPriceVerdict: PriceVerdict.good,
    cardSpecs: const <ListingCardSpecDto>[],
    seller: const ListingSellerSummaryDto(
      id: 'usr_1',
      displayName: 'Vishnu R',
      verifications: <VerificationType>[VerificationType.phone],
    ),
  );
}

class _FakeSearchRepository implements SearchRepository {
  int parseCalls = 0;
  int searchCalls = 0;
  bool failParse = false;
  Map<String, Object?>? lastSearchParams;

  @override
  Future<List<LocalityDto>> searchLocalities({
    required String query,
    int limit = 6,
    Object? cancelToken,
  }) async {
    return <LocalityDto>[
      const LocalityDto(
        id: 'loc_1',
        name: 'Kazhakkoottam',
        names: LocalizedText(en: 'Kazhakkoottam', ml: 'കഴക്കൂട്ടം'),
        district: 'Thiruvananthapuram',
        state: 'Kerala',
        center: GeoPoint(lat: 8.568, lng: 76.873),
        defaultRadiusKm: 5,
        activeListingsCount: 248,
      ),
    ];
  }

  @override
  Future<NlSearchParseResponse> parseNaturalLanguage({
    required String query,
    ModeKey? modeHint,
    double? lat,
    double? lng,
    Object? cancelToken,
  }) async {
    parseCalls++;
    if (failParse) {
      throw DioException(
        requestOptions: RequestOptions(path: '/v1/search/parse'),
        message: '503 unavailable',
      );
    }
    return const NlSearchParseResponse(
      confidence: 0.92,
      parserSource: NlParserSource.rules,
      parsed: NlParsedFiltersDto(
        mode: ModeKey.motors,
        category: 'motors.scooter',
        priceMax: 55000,
        location: NlParsedLocationDto(
          lat: 8.5581,
          lng: 76.8816,
          name: 'Technopark',
          radiusKm: 10,
        ),
        attributes: <String, dynamic>{'brand': 'Honda'},
        remainingTextQuery: 'Activa',
      ),
      chips: <ParsedSearchChip>[
        ParsedSearchChip(
          key: 'category',
          kind: ParsedSearchChipKind.category,
          label: 'Scooters',
          value: 'motors.scooter',
        ),
        ParsedSearchChip(
          key: 'priceMax',
          kind: ParsedSearchChipKind.price,
          label: 'Under ₹55,000',
          value: 55000,
        ),
        ParsedSearchChip(
          key: 'locality',
          kind: ParsedSearchChipKind.locality,
          label: 'Near Technopark',
          value: 'Technopark',
        ),
      ],
    );
  }

  @override
  Future<SearchResultsPage> searchListings({
    required Map<String, Object?> queryParameters,
    Object? cancelToken,
  }) async {
    searchCalls++;
    lastSearchParams = queryParameters;
    return SearchResultsPage(
      items: <ListingCardDto>[_searchCard('act_1')],
      hasMore: false,
      totalApprox: 1,
    );
  }
}

void main() {
  test('searchRoutes exports canonical /search route', () {
    expect(searchRoutes.map((r) => r.path), contains(RoutePaths.search));
  });

  test('submitQuery parses NL chips, removeChip re-queries without re-parsing',
      () async {
    final repo = _FakeSearchRepository();
    final container = ProviderContainer(
      overrides: [searchRepositoryProvider.overrideWithValue(repo)],
    );
    addTearDown(container.dispose);

    final controller = container.read(searchControllerProvider.notifier);
    await controller.submitQuery('Activa under 55k near Technopark');

    expect(repo.parseCalls, 1);
    expect(repo.searchCalls, 1);
    expect(repo.lastSearchParams?['category'], 'motors.scooter');
    expect(repo.lastSearchParams?['priceMax'], 55000);
    expect(repo.lastSearchParams?['attr.brand'], 'Honda');

    final stateAfterSubmit = container.read(searchControllerProvider);
    expect(stateAfterSubmit.chips.length, 3);
    expect(stateAfterSubmit.recentSearches,
        contains('Activa under 55k near Technopark'));

    // Remove priceMax chip -> re-runs GET /v1/search without re-calling parse.
    final priceChip = stateAfterSubmit.chips.firstWhere(
      (c) => c.kind == ParsedSearchChipKind.price && c.key == 'priceMax',
    );
    await controller.removeChip(priceChip);
    expect(repo.parseCalls, 1);
    expect(repo.searchCalls, 2);
    expect(repo.lastSearchParams?.containsKey('priceMax'), isFalse);

    // Edit priceMax chip inline.
    await controller.editPriceMax(60000);
    expect(repo.lastSearchParams?['priceMax'], 60000);
  });

  test('submitQuery gracefully falls back to raw keyword search when parse fails',
      () async {
    final repo = _FakeSearchRepository()..failParse = true;
    final container = ProviderContainer(
      overrides: [searchRepositoryProvider.overrideWithValue(repo)],
    );
    addTearDown(container.dispose);

    await container
        .read(searchControllerProvider.notifier)
        .submitQuery('iPhone 13');

    final state = container.read(searchControllerProvider);
    expect(state.usedParseFallback, isTrue);
    expect(repo.searchCalls, 1);
    expect(repo.lastSearchParams?['q'], 'iPhone 13');
    expect(state.results.length, 1);
  });

  test('onQueryChanged debounces locality autocomplete', () async {
    final repo = _FakeSearchRepository();
    final container = ProviderContainer(
      overrides: [searchRepositoryProvider.overrideWithValue(repo)],
    );
    addTearDown(container.dispose);

    container.read(searchControllerProvider.notifier).onQueryChanged('kazhak');
    await Future<void>.delayed(const Duration(milliseconds: 300));

    final state = container.read(searchControllerProvider);
    expect(state.localitySuggestions.length, 1);
    expect(state.localitySuggestions.first.name, 'Kazhakkoottam');
  });

  testWidgets('SearchScreen renders Manglish/Malayalam examples before typing',
      (tester) async {
    final repo = _FakeSearchRepository();
    final themeExt = SellOxModeThemeExtension.resolve(
      modeKey: 'all',
      brightness: Brightness.light,
      locale: const Locale('en'),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [searchRepositoryProvider.overrideWithValue(repo)],
        child: MaterialApp(
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
          theme: ThemeData(extensions: <ThemeExtension<dynamic>>[themeExt]),
          home: const SearchScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Try Manglish & Malayalam'), findsOneWidget);
    expect(find.text('5 cent plot under 40L in Kochi'), findsOneWidget);
  });
}
