import 'package:dio/dio.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/browse/application/browse_controller.dart';
import 'package:sellox/features/browse/browse_routes.dart';
import 'package:sellox/features/browse/data/browse_repository.dart';
import 'package:sellox/features/browse/domain/browse_models.dart';
import 'package:sellox/features/browse/presentation/screens/browse_feed_screen.dart';
import 'package:sellox/features/explore/application/discovery_filter_provider.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';
import 'package:shared_preferences/shared_preferences.dart';

ListingCardDto _card(String id, {int price = 45000}) {
  return ListingCardDto(
    id: id,
    publicCode: 'SX-$id',
    title: 'Listing $id',
    modeKey: ModeKey.gadgets,
    categoryKey: 'gadgets.mobile',
    listingType: ListingType.sale,
    status: ListingStatus.active,
    condition: ItemCondition.likeNew,
    price: PriceDisplay(
      amountInr: price,
      formatted: '₹$price',
      shortFormatted: '₹45k',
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
      displayName: 'Meera S',
      verifications: <VerificationType>[VerificationType.phone],
    ),
  );
}

class _FakeBrowseRepository implements BrowseRepository {
  final List<String?> cursors = <String?>[];
  final List<DiscoveryFilterState> filters = <DiscoveryFilterState>[];
  List<ListingCardDto> page1 = <ListingCardDto>[];
  List<ListingCardDto> page2 = <ListingCardDto>[];
  String? nextCursor;
  bool hasMore = false;
  List<ListingCardDto> cached = <ListingCardDto>[];

  @override
  Future<BrowsePageResult<ListingCardDto>> fetchListings({
    required DiscoveryFilterState filter,
    String? cursor,
    int limit = 20,
    CancelToken? cancelToken,
  }) async {
    cursors.add(cursor);
    filters.add(filter);
    if (cursor == 'cursor_2') {
      return BrowsePageResult<ListingCardDto>(
        items: page2,
        nextCursor: null,
        hasMore: false,
        totalApprox: page1.length + page2.length,
      );
    }
    return BrowsePageResult<ListingCardDto>(
      items: page1,
      nextCursor: nextCursor,
      hasMore: hasMore,
      totalApprox: page1.length + page2.length,
    );
  }

  @override
  Future<List<ListingCardDto>> readCachedFeed(String modeKey) async => cached;

  @override
  Future<void> writeCachedFeed(
    String modeKey,
    List<ListingCardDto> items,
  ) async {
    cached = items;
  }
}

void main() {
  test('browseRoutes exports canonical /browse route', () {
    expect(browseRoutes.map((r) => r.path), contains(RoutePaths.browse));
  });

  test('BrowseFeedController paginates, deduplicates, and toggles layout',
      () async {
    SharedPreferences.setMockInitialValues(<String, Object>{});
    final prefs = await SharedPreferences.getInstance();
    final repo = _FakeBrowseRepository()
      ..page1 = <ListingCardDto>[_card('a'), _card('b')]
      ..page2 = <ListingCardDto>[_card('b'), _card('c')]
      ..nextCursor = 'cursor_2'
      ..hasMore = true;

    final container = ProviderContainer(
      overrides: [
        prefsProvider.overrideWithValue(prefs),
        browseRepositoryProvider.overrideWithValue(repo),
      ],
    );
    addTearDown(container.dispose);

    final controller = container.read(browseFeedControllerProvider.notifier);
    await controller.refresh();
    expect(
      container.read(browseFeedControllerProvider).items.map((e) => e.id),
      <String>['a', 'b'],
    );

    await controller.loadMore();
    expect(
      container.read(browseFeedControllerProvider).items.map((e) => e.id),
      <String>['a', 'b', 'c'],
    );
    expect(container.read(browseFeedControllerProvider).hasMore, isFalse);

    await controller.toggleLayout();
    expect(
      container.read(browseFeedControllerProvider).layoutMode,
      BrowseLayoutMode.list,
    );
    expect(prefs.getString('sellox.browse_layout'), 'list');
  });

  test('BrowseFeedController reacts to shared discoveryFilterProvider changes',
      () async {
    final repo = _FakeBrowseRepository()..page1 = <ListingCardDto>[_card('x')];
    final container = ProviderContainer(
      overrides: [browseRepositoryProvider.overrideWithValue(repo)],
    );
    addTearDown(container.dispose);

    await container.read(browseFeedControllerProvider.notifier).refresh();
    expect(repo.filters.length, 1);

    container.read(browseFeedControllerProvider.notifier).setSort(
          SortOrder.priceAsc,
        );
    await Future<void>.delayed(Duration.zero);
    expect(repo.filters.last.sort, SortOrder.priceAsc);

    container.read(discoveryFilterProvider.notifier).widenRadius(targetKm: 25);
    await Future<void>.delayed(Duration.zero);
    expect(repo.filters.last.radiusKm, 25);
  });

  testWidgets('BrowseFeedScreen shows Widen radius & Clear filters on 0 results',
      (tester) async {
    final repo = _FakeBrowseRepository()..page1 = <ListingCardDto>[];
    final themeExt = SellOxModeThemeExtension.resolve(
      modeKey: 'all',
      brightness: Brightness.light,
      locale: const Locale('en'),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [browseRepositoryProvider.overrideWithValue(repo)],
        child: MaterialApp(
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
          theme: ThemeData(extensions: <ThemeExtension<dynamic>>[themeExt]),
          home: const BrowseFeedScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Widen radius'), findsOneWidget);
    expect(find.text('Clear filters'), findsOneWidget);
  });
}
