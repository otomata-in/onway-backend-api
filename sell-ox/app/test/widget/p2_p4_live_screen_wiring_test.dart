import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/generated/enums.dart'
    hide
        DealReviewTag,
        GovtIdDocumentType,
        McpClientApprovalRule,
        SafeMeetSpotType,
        SellerAnalyticsWindow;
import 'package:sellox/core/api/generated/models.dart'
    hide McpStatusDto, SafeMeetSpotDto;
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/realtime/realtime_controller.dart';
import 'package:sellox/core/realtime/socket_service.dart';
import 'package:sellox/core/router/app_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/ai_connect/ai_connect_p3_exports.dart';
import 'package:sellox/features/ai_connect/application/ai_connect_controller.dart';
import 'package:sellox/features/ai_connect/data/ai_connect_repository.dart';
import 'package:sellox/features/ai_connect/domain/ai_connect_models.dart';
import 'package:sellox/features/ai_connect/presentation/screens/connect_ai_screen.dart';
import 'package:sellox/features/ai_connect/presentation/widgets/ai_connect_p2_widgets.dart';
import 'package:sellox/features/alerts/application/alerts_controller.dart';
import 'package:sellox/features/alerts/domain/alerts_models.dart';
import 'package:sellox/features/alerts/presentation/screens/alerts_screen.dart';
import 'package:sellox/features/deals/application/ai_safe_meet_service.dart';
import 'package:sellox/features/deals/data/deals_repository.dart';
import 'package:sellox/features/deals/deals_p2_exports.dart';
import 'package:sellox/features/deals/deals_p3_exports.dart';
import 'package:sellox/features/deals/domain/deals_models.dart';
import 'package:sellox/features/deals/presentation/screens/chat_thread_screen.dart';
import 'package:sellox/features/deals/presentation/screens/deals_inbox_screen.dart';
import 'package:sellox/features/explore/application/explore_map_controller.dart';
import 'package:sellox/features/explore/data/explore_repository.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';
import 'package:sellox/features/explore/domain/explore_models.dart';
import 'package:sellox/features/explore/explore_p3_exports.dart';
import 'package:sellox/features/explore/presentation/screens/explore_map_screen.dart';
import 'package:sellox/features/explore/presentation/widgets/p2_explore_overlays.dart';
import 'package:sellox/features/explore/presentation/widgets/sx_map_peek_carousel.dart';
import 'package:sellox/features/listing/application/listing_providers.dart';
import 'package:sellox/features/listing/data/listing_repository.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';
import 'package:sellox/features/listing/domain/listing_p2_models.dart';
import 'package:sellox/features/listing/listing_p3_exports.dart';
import 'package:sellox/features/listing/presentation/screens/listing_detail_screen.dart';
import 'package:sellox/features/listing/presentation/widgets/p2_listing_widgets.dart';
import 'package:sellox/features/me/application/me_controller.dart';
import 'package:sellox/features/me/data/me_repository.dart';
import 'package:sellox/features/me/domain/me_models.dart';
import 'package:sellox/features/me/me_p3_exports.dart';
import 'package:sellox/features/me/presentation/screens/me_dashboard_screen.dart';
import 'package:sellox/features/me/presentation/screens/my_listings_screen.dart';
import 'package:sellox/features/me/presentation/widgets/me_p2_widgets.dart';
import 'package:sellox/features/onboarding/application/onboarding_controller.dart';
import 'package:sellox/features/search/data/search_repository.dart';
import 'package:sellox/features/search/domain/search_models.dart';
import 'package:sellox/features/search/presentation/screens/search_screen.dart';
import 'package:sellox/features/search/presentation/screens/visual_image_search_screen.dart';
import 'package:sellox/features/search/presentation/widgets/p2_search_inputs.dart';
import 'package:sellox/features/sell/data/sell_repository.dart';
import 'package:sellox/features/sell/presentation/screens/sell_wizard_screen.dart';
import 'package:sellox/features/sell/sell_p2_exports.dart';
import 'package:sellox/features/seller/application/seller_providers.dart';
import 'package:sellox/features/seller/domain/seller_models.dart' as seller;
import 'package:sellox/features/seller/presentation/screens/public_seller_screen.dart';
import 'package:sellox/features/seller/seller_p3_exports.dart';
import 'package:sellox/features/settings/application/settings_controller.dart';
import 'package:sellox/features/settings/data/settings_repository.dart';
import 'package:sellox/features/settings/domain/settings_models.dart';
import 'package:sellox/features/settings/presentation/screens/settings_screen.dart';
import 'package:sellox/features/settings/presentation/widgets/settings_p2_widgets.dart';
import 'package:sellox/features/verification/application/verification_controller.dart';
import 'package:sellox/features/verification/data/verification_repository.dart';
import 'package:sellox/features/verification/domain/verification_models.dart';
import 'package:sellox/features/verification/presentation/screens/verification_screen.dart';
import 'package:sellox/features/verification/verification_p3_exports.dart';

class _StubAuthNotifier extends AuthStateNotifier {
  _StubAuthNotifier(this._initial);
  final AuthState _initial;

  @override
  AuthState build() => _initial;
}

class _StubOnboardingNotifier extends OnboardingCompletedNotifier {
  @override
  bool build() => true;
}

class _StubBootstrapNotifier extends BootstrapConfigNotifier {
  @override
  Future<BootstrapConfig> build() async => BootstrapConfig.fallback();
}

class _StubConnectedByoAiConfigNotifier extends ByoAiConfigNotifier {
  @override
  Future<ByoAiConfig> build() async => const ByoAiConfig(
        enabled: true,
        hasApiKey: true,
        apiKeyLast4: 'test',
      );
}

class _FakeAiSafeMeetService implements AiSafeMeetService {
  @override
  Future<List<SafeMeetSpotDto>> fetchSpots({
    required LatLng center,
    String? localityHint,
    int radiusKm = 15,
  }) async {
    return const <SafeMeetSpotDto>[
      SafeMeetSpotDto(
        id: 'spot_technopark_gate',
        nameEn: 'Technopark Main Gate',
        nameMl: 'ടെക്നോപാർക്ക് മെയിൻ ഗേറ്റ്',
        spotType: SafeMeetSpotType.techparkGate,
        address: 'Kazhakkoottam, Thiruvananthapuram',
        lat: 8.5581,
        lng: 76.8816,
        distanceMeters: 450,
        hasCctv: true,
        is24Hours: true,
      ),
    ];
  }
}

class _StubAlertsController extends AlertsController {
  _StubAlertsController(this._state);
  final AlertsState _state;

  @override
  Future<AlertsState> build() async => _state;

  @override
  Future<void> updateFrequency(String id, AlertFrequency next) async {
    final curr = state.valueOrNull ?? _state;
    state = AsyncData<AlertsState>(
      curr.copyWith(
        items: curr.items
            .map((a) => a.id == id ? a.copyWith(alertFrequency: next) : a)
            .toList(growable: false),
      ),
    );
  }
}

class _StubMeDashboardController extends MeDashboardController {
  _StubMeDashboardController(this._state);
  final MeDashboardState _state;

  @override
  Future<MeDashboardState> build() async => _state;
}

class _StubMyListingsController extends MyListingsController {
  _StubMyListingsController(this._items);
  final List<SellerListingItem> _items;

  @override
  Future<MyListingsState> build(ListingStatus arg) async {
    return MyListingsState(status: arg, items: _items);
  }
}

class _FakeVisualSearchDataSource implements VisualImageSearchDataSource {
  @override
  Future<List<VisualSearchMatchItem>> searchByImage({
    required String imageBase64,
    required String mimeType,
    String? modeKey,
    String? fallbackKeyword,
  }) async {
    return <VisualSearchMatchItem>[
      VisualSearchMatchItem(
        listing: _sampleCardDto('vis_1', 'Honda Activa 6G Visual Match'),
        similarity: 0.94,
      ),
    ];
  }
}

class _FakeSearchRepository implements SearchRepository {
  @override
  Future<List<LocalityDto>> searchLocalities({
    required String query,
    int limit = 6,
    Object? cancelToken,
  }) async =>
      const <LocalityDto>[];

  @override
  Future<NlSearchParseResponse> parseNaturalLanguage({
    required String query,
    ModeKey? modeHint,
    double? lat,
    double? lng,
    Object? cancelToken,
  }) async {
    throw UnimplementedError();
  }

  @override
  Future<SearchResultsPage> searchListings({
    required Map<String, Object?> queryParameters,
    Object? cancelToken,
  }) async {
    return SearchResultsPage(
      items: <ListingCardDto>[_sampleCardDto('srch_1', 'Honda Activa 6G')],
      hasMore: false,
      totalApprox: 1,
    );
  }
}

class _FakeExploreRepository implements ExploreRepository {
  @override
  Future<MapViewportResponse> fetchViewport({
    required DiscoveryFilterState filter,
    required GeoBoundsDto bounds,
    required int zoom,
    String? since,
    dynamic cancelToken,
  }) async {
    return MapViewportResponse(
      clusters: const <MapClusterDto>[],
      pins: const <MapPinDto>[],
      mode: ModeKey.all,
      totalInViewport: 0,
      zoom: zoom,
    );
  }

  @override
  Future<List<ListingCardDto>> fetchCarouselListings({
    required DiscoveryFilterState filter,
    required GeoBoundsDto bounds,
    int limit = 20,
    dynamic cancelToken,
  }) async =>
      const <ListingCardDto>[];

  @override
  Future<ExploreViewportCacheSnapshot?> readCachedViewport(
    String modeKey,
  ) async =>
      null;

  @override
  Future<void> writeCachedViewport(
    String modeKey,
    ExploreViewportCacheSnapshot snapshot,
  ) async {}
}

class _FakeExploreRepositoryWithListings extends _FakeExploreRepository {
  @override
  Future<List<ListingCardDto>> fetchCarouselListings({
    required DiscoveryFilterState filter,
    required GeoBoundsDto bounds,
    int limit = 20,
    dynamic cancelToken,
  }) async =>
      <ListingCardDto>[
        _sampleCardDto('zoom_1', 'Honda Activa'),
        _sampleCardDto('zoom_2', 'TVS Jupiter'),
      ];
}

class _MockListingRepository extends Mock implements ListingRepository {}

class _MockSellRepository extends Mock implements SellRepository {}

class _MockDealsRepository extends Mock implements DealsRepository {}

class _MockMeRepository extends Mock implements MeRepository {}

class _FakeSocketAdapter implements SocketClientAdapter {
  @override
  void setAuth(Map<String, dynamic> auth) {}
  @override
  void on(String event, void Function(dynamic data) handler) {}
  @override
  void onConnect(void Function(dynamic data) handler) {}
  @override
  void onDisconnect(void Function(dynamic data) handler) {}
  @override
  void onConnectError(void Function(dynamic data) handler) {}
  @override
  void onReconnectAttempt(void Function(dynamic data) handler) {}
  @override
  void emit(String event, [dynamic data]) {}
  @override
  void connect() {}
  @override
  void disconnect() {}
  @override
  void dispose() {}
}

class _FakeAiConnectRepo implements AiConnectRepository {
  @override
  Future<McpStatusDto> fetchStatus() async => const McpStatusDto(
        endpointUrl: 'https://mcp.onwaymarket.in/mcp',
        dailyCallsUsed: 4,
        dailyCallsLimit: 600,
      );

  @override
  Future<List<ApiTokenMetaDto>> fetchTokens() async => const <ApiTokenMetaDto>[];

  @override
  Future<MintedPatDto> createPat({
    required String name,
    required List<String> scopes,
    required int expiresInDays,
    bool writesEnabled = false,
  }) async =>
      throw UnimplementedError();

  @override
  Future<void> revokePat(String tokenId) async {}

  @override
  Future<int> revokeAllPats({
    required List<String> fallbackActiveTokenIds,
  }) async =>
      0;

  @override
  Future<McpActivityPage> fetchActivity({
    String? tool,
    String? cursor,
    int limit = 20,
  }) async =>
      const McpActivityPage(items: <McpAuditLogDto>[]);
}

class _FakeVerificationRepo implements VerificationRepository {
  @override
  Future<List<VerificationEntry>> fetchVerifications() async =>
      const <VerificationEntry>[
        VerificationEntry(
          kind: VerificationKind.phone,
          status: VerificationItemStatus.verified,
          maskedValue: '+91******3210',
        ),
        VerificationEntry(
          kind: VerificationKind.email,
          status: VerificationItemStatus.unverified,
        ),
        VerificationEntry(
          kind: VerificationKind.govtId,
          status: VerificationItemStatus.verified,
          maskedValue: 'XXXX-XXXX-4210',
        ),
        VerificationEntry(
          kind: VerificationKind.dealerGst,
          status: VerificationItemStatus.unverified,
        ),
      ];

  @override
  Future<VerificationOtpChallenge> requestPhoneLinkOtp({
    required String phoneE164,
  }) async =>
      throw UnimplementedError();

  @override
  Future<void> verifyPhoneLinkOtp({
    required String challengeId,
    required String code,
  }) async {}

  @override
  Future<VerificationOtpChallenge> requestEmailOtp({
    required String email,
  }) async =>
      throw UnimplementedError();

  @override
  Future<void> verifyEmailOtp({
    required String challengeId,
    required String code,
  }) async {}
}

class _FakeSettingsRepo implements SettingsRepository {
  @override
  Future<void> patchMe({
    String? language,
    Map<String, Object?>? preferences,
  }) async {}

  @override
  Future<void> syncDeviceLocale({required String locale}) async {}

  @override
  Future<List<BlockedUserDto>> fetchBlockedUsers() async =>
      const <BlockedUserDto>[];

  @override
  Future<void> unblockUser(String userId) async {}

  @override
  Future<DataExportResult> requestDataExport() async =>
      const DataExportResult(status: 'QUEUED');

  @override
  Future<void> deleteAccount({required String confirmText}) async {}

  @override
  Future<LegalInfoDto> fetchLegalInfo() async => LegalInfoDto.defaults;
}

ListingCardDto _sampleCardDto(String id, String title) {
  return ListingCardDto(
    id: id,
    publicCode: 'SX-$id',
    title: title,
    modeKey: ModeKey.motors,
    categoryKey: 'motors.scooter',
    listingType: ListingType.sale,
    status: ListingStatus.active,
    condition: ItemCondition.good,
    price: const PriceDisplay(
      amountInr: 58000,
      formatted: '₹58,000',
      shortFormatted: '₹58k',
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
      displayName: 'Arun K',
      verifications: <VerificationType>[VerificationType.phone],
    ),
  );
}

Widget _buildTestHarness({
  required Widget home,
  List<Override> overrides = const <Override>[],
  double textScale = 1.0,
}) {
  return ProviderScope(
    key: UniqueKey(),
    overrides: overrides,
    child: MaterialApp(
      locale: const Locale('en'),
      supportedLocales: const <Locale>[Locale('en'), Locale('ml')],
      localizationsDelegates: const <LocalizationsDelegate<dynamic>>[
        AppLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: buildSellOxTheme(
        modeKey: 'motors',
        brightness: Brightness.light,
      ),
      home: MediaQuery(
        data: MediaQueryData(
          size: const Size(412, 915),
          textScaler: TextScaler.linear(textScale),
        ),
        child: home,
      ),
    ),
  );
}

void main() {
  setUpAll(() {
    registerFallbackValue(DealsRoleFilter.all);
    registerFallbackValue(DealsInboxStatusFilter.open);
    registerFallbackValue(SellerAnalyticsWindow.w30d);
    registerFallbackValue(const MeStats());
  });

  const authedUser = AuthAuthenticated(
    user: AuthUserSummary(
      id: 'usr_test_1',
      displayName: 'Akhil V',
      phoneVerified: true,
      phoneMasked: '+91 ••••••3210',
    ),
  );

  group('Phase 2–4 live mobile screen & route wiring', () {
    testWidgets(
      '/search -> /search/image navigates via GoRouter to VisualImageSearchScreen and executes sample visual query',
      (tester) async {
        tester.view.physicalSize = const Size(412, 915);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        final container = ProviderContainer(
          overrides: <Override>[
            authStateProvider.overrideWith(() => _StubAuthNotifier(authedUser)),
            onboardingCompletedProvider
                .overrideWith(_StubOnboardingNotifier.new),
            bootstrapProvider.overrideWith(_StubBootstrapNotifier.new),
            exploreRepositoryProvider.overrideWithValue(_FakeExploreRepository()),
            searchRepositoryProvider.overrideWithValue(_FakeSearchRepository()),
            visualImageSearchDataSourceProvider
                .overrideWithValue(_FakeVisualSearchDataSource()),
          ],
        );
        addTearDown(container.dispose);

        final router = container.read(appRouterProvider);

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: MaterialApp.router(
              routerConfig: router,
              supportedLocales: AppLocalizations.supportedLocales,
              localizationsDelegates: AppLocalizations.localizationsDelegates,
              theme: buildSellOxTheme(
                modeKey: 'motors',
                brightness: Brightness.light,
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        router.go(RoutePaths.search);
        await tester.pumpAndSettle();

        expect(find.byType(SearchScreen), findsOneWidget);
        expect(find.byType(SxVoiceSearchButton), findsOneWidget);
        expect(find.byType(SxVisualSearchCard), findsOneWidget);

        await tester.tap(
          find.byKey(const ValueKey<String>('search_open_visual_chip')),
        );
        await tester.pumpAndSettle();

        expect(find.byType(VisualImageSearchScreen), findsOneWidget);
        expect(find.text('Coming soon'), findsNothing);

        await tester.tap(
          find.byKey(const ValueKey<String>('visual_sample_scooter')),
        );
        await tester.pumpAndSettle();

        expect(find.text('Honda Activa 6G Visual Match'), findsOneWidget);
        expect(find.text('94% match'), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'Explore zoom pills sit clear of the listing card and List View, and are tappable',
      (tester) async {
        tester.view.physicalSize = const Size(412, 915);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        // Real glyph widths matter here; the default test font is far too wide.
        final fonts = FontLoader('PlusJakartaSans')
          ..addFont(
            rootBundle.load('assets/fonts/PlusJakartaSans-SemiBold.ttf'),
          );
        await tester.runAsync(fonts.load);

        await tester.pumpWidget(
          _buildTestHarness(
            overrides: <Override>[
              exploreRepositoryProvider
                  .overrideWithValue(_FakeExploreRepositoryWithListings()),
              bootstrapProvider.overrideWith(_StubBootstrapNotifier.new),
            ],
            home: const ExploreMapScreen(),
          ),
        );
        await tester.pumpAndSettle();

        // No GPS in tests: load the viewport directly instead of via bootstrap.
        await ProviderScope.containerOf(
          tester.element(find.byType(ExploreMapScreen)),
        ).read(exploreMapControllerProvider.notifier).fetchViewport(
              bounds: const GeoBoundsDto(
                minLat: 8.5,
                minLng: 76.8,
                maxLat: 8.6,
                maxLng: 76.9,
              ),
              zoom: 14,
            );
        await tester.pumpAndSettle();

        final carousel = find.byType(SxMapPeekCarousel);
        final listView =
            find.byKey(const ValueKey<String>('explore_list_view_button'));
        final zoomTo =
            find.byKey(const ValueKey<String>('explore_zoom_to_ad_pill'));
        final zoomBack =
            find.byKey(const ValueKey<String>('explore_zoom_back_pill'));

        void expectClear(Finder pill) {
          final rect = tester.getRect(pill);
          expect(rect.overlaps(tester.getRect(carousel)), isFalse);
          expect(rect.overlaps(tester.getRect(listView)), isFalse);
          expect(pill.hitTestable(), findsOneWidget);
        }

        await tester.drag(carousel, const Offset(-380, 0));
        await tester.pumpAndSettle();
        expectClear(zoomTo);
        expect(zoomBack, findsNothing);

        await tester.tap(zoomTo);
        await tester.pumpAndSettle();
        expectClear(zoomTo);
        expectClear(zoomBack);

        await tester.tap(zoomBack);
        await tester.pumpAndSettle();
        expect(zoomBack, findsNothing);
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'ExploreMapScreen mounts Ask AI button and toggles Heatmap, Lasso, and SafeMeetSpot sheet',
      (tester) async {
        tester.view.physicalSize = const Size(412, 915);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        await tester.pumpWidget(
          _buildTestHarness(
            overrides: <Override>[
              exploreRepositoryProvider
                  .overrideWithValue(_FakeExploreRepository()),
              bootstrapProvider.overrideWith(_StubBootstrapNotifier.new),
              byoAiConfigProvider
                  .overrideWith(_StubConnectedByoAiConfigNotifier.new),
              aiSafeMeetServiceProvider
                  .overrideWithValue(_FakeAiSafeMeetService()),
            ],
            home: const ExploreMapScreen(),
          ),
        );
        await tester.pumpAndSettle();

        expect(
          find.byKey(const ValueKey<String>('explore_ask_ai_fab')),
          findsOneWidget,
        );

        final heatmapChip =
            find.byKey(const ValueKey<String>('explore_heatmap_chip'));
        await tester.ensureVisible(heatmapChip);
        await tester.pumpAndSettle();
        await tester.tap(heatmapChip);
        await tester.pumpAndSettle();
        expect(find.byType(SxHeatmapLegendCard), findsOneWidget);

        final lassoChip =
            find.byKey(const ValueKey<String>('explore_lasso_chip'));
        await tester.ensureVisible(lassoChip);
        await tester.pumpAndSettle();
        await tester.tap(lassoChip);
        await tester.pumpAndSettle();
        expect(find.byType(SxLassoActionBar), findsOneWidget);

        final safeSpotChip =
            find.byKey(const ValueKey<String>('explore_safe_meet_spots_chip'));
        await tester.ensureVisible(safeSpotChip);
        await tester.pumpAndSettle();
        await tester.tap(safeSpotChip);
        await tester.pumpAndSettle();
        expect(find.byType(SxSafeMeetSpotPicker), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'ListingDetailScreen mounts Ask AI chip, SxPartnerInspectedBadge, SxFairPriceIqrBar, SxPriceHistoryTimeline, and SxPublicQaThread',
      (tester) async {
        tester.view.physicalSize = const Size(540, 1200);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        final mockRepo = _MockListingRepository();
        when(() => mockRepo.trackView(any())).thenAnswer((_) async {});

        const detail = ListingDetailModel(
          id: 'lst_live_1',
          publicCode: 'SX-LIVE01',
          modeKey: 'motors',
          categoryKey: 'motors.scooter',
          title: '2023 Honda Activa 6G Smart',
          description: 'Single owner scooter near Technopark.',
          priceInr: 68000,
          publicLat: 8.5581,
          publicLng: 76.8816,
          localityName: 'Kazhakkoottam',
          seller: ListingSellerSummary(
            id: 'seller_9',
            displayName: 'Meera Nair',
            verifications: <String>['PHONE', 'GOVT_ID'],
          ),
        );

        await tester.pumpWidget(
          _buildTestHarness(
            overrides: <Override>[
              authStateProvider
                  .overrideWith(() => _StubAuthNotifier(authedUser)),
              listingRepositoryProvider.overrideWithValue(mockRepo),
              listingDetailProvider('lst_live_1')
                  .overrideWith((ref) async => detail),
              listingInspectionProvider('lst_live_1').overrideWith(
                (ref) async => PartnerInspectionSummary(
                  partnerName: 'AutoCheck Kerala',
                  inspectedAt: DateTime.utc(2026, 12, 20),
                ),
              ),
              listingSimilarProvider('lst_live_1')
                  .overrideWith((ref) async => const <SimilarListingItem>[]),
              listingPriceInsightProvider((
                id: 'lst_live_1',
                priceInr: 68000,
                priceVerdict: null,
              )).overrideWith(
                (ref) async => const FairPriceBand(
                  bandMinInr: 62000,
                  bandMaxInr: 72000,
                  medianInr: 67000,
                  comparableCount: 12,
                  radiusKm: 10,
                  windowDays: 90,
                  verdict: PriceVerdict.good,
                  explanation: 'Based on 12 local scooters.',
                ),
              ),
              listingPriceHistoryProvider((
                id: 'lst_live_1',
                priceInr: 68000,
                createdAt: null,
              )).overrideWith(
                (ref) async => <PriceHistoryEvent>[
                  PriceHistoryEvent(
                    id: 'h1',
                    kind: PriceHistoryEventKind.listed,
                    priceInr: 68000,
                    occurredAt: DateTime.utc(2026, 12, 20),
                  ),
                ],
              ),
              listingQuestionsProvider('lst_live_1').overrideWith(
                (ref) async => <ListingQaItem>[
                  ListingQaItem(
                    id: 'q1',
                    question: 'Is insurance active?',
                    askerName: 'Rahul',
                    askedAt: DateTime.utc(2026, 12, 21),
                  ),
                ],
              ),
            ],
            home: const ListingDetailScreen(listingId: 'lst_live_1'),
          ),
        );
        await tester.pumpAndSettle();

        expect(
          find.byKey(const ValueKey<String>('listing_detail_ask_ai_chip')),
          findsOneWidget,
        );
        expect(find.byType(SxPartnerInspectedBadge), findsOneWidget);
        expect(find.byType(SxFairPriceIqrBar), findsOneWidget);
        expect(find.byType(SxPriceHistoryTimeline), findsOneWidget);

        final detailListScrollable = find.descendant(
          of: find.byType(ListView),
          matching: find.byType(Scrollable),
        );
        await tester.scrollUntilVisible(
          find.byType(SxPublicQaThread),
          250,
          scrollable: detailListScrollable.first,
        );
        expect(find.byType(SxPublicQaThread), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'SellWizardScreen mounts AiDraftCard, ShortVideoSlot, VoiceDescriptionButton, and PrePublishHintsBanner',
      (tester) async {
        tester.view.physicalSize = const Size(412, 1100);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        final sellRepo = _MockSellRepository();
        final cache = DiskJsonCache.inMemory(namespace: 'p2_p4_sell_wiring');

        await tester.pumpWidget(
          _buildTestHarness(
            overrides: <Override>[
              authStateProvider
                  .overrideWith(() => _StubAuthNotifier(authedUser)),
              sellRepositoryProvider.overrideWithValue(sellRepo),
              draftDiskJsonCacheProvider.overrideWithValue(cache),
            ],
            home: const SellWizardScreen(initialModeKey: 'motors'),
          ),
        );
        await tester.pumpAndSettle();

        // Step 1: Photos -> AiDraftCard + ShortVideoSlot
        expect(find.byType(AiDraftCard), findsOneWidget);
        expect(find.text('Auto-fill with AI'), findsOneWidget);
        expect(find.byType(ShortVideoSlot), findsOneWidget);

        // Step 2: Details -> VoiceDescriptionButton
        await tester.tap(find.text('Next'));
        await tester.pumpAndSettle();
        expect(find.byType(VoiceDescriptionButton), findsOneWidget);

        // Advance through Steps 3 & 4 to Step 5: Review -> PrePublishHintsBanner
        await tester.tap(find.text('Next'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Next'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Next'));
        await tester.pumpAndSettle();
        expect(find.byType(PrePublishHintsBanner), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'DealsInboxScreen & ChatThreadScreen mount AI Approvals, SxDealStageTimeline, Offer/Visit sheets, MaskedCallButton, and SxChatScamBanner',
      (tester) async {
        tester.view.physicalSize = const Size(412, 915);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        registerFallbackValue(DealsRoleFilter.all);
        registerFallbackValue(DealsInboxStatusFilter.open);

        final dealsRepo = _MockDealsRepository();
        final socket = SocketService(
          rtBaseUrl: 'http://localhost:4100',
          clientFactory: (_, __) => _FakeSocketAdapter(),
          typingThrottleDuration: Duration.zero,
          presencePingInterval: Duration.zero,
        );
        addTearDown(socket.dispose);

        when(
          () => dealsRepo.fetchConversations(
            role: any(named: 'role'),
            status: any(named: 'status'),
            modeKey: any(named: 'modeKey'),
            limit: any(named: 'limit'),
            cursor: any(named: 'cursor'),
          ),
        ).thenAnswer(
          (_) async => const ConversationsPage(items: <ConversationSummary>[]),
        );
        when(() => dealsRepo.fetchUnreadCounters()).thenAnswer(
          (_) async => const DealsUnreadSummary(pendingAgentActions: 2),
        );
        when(() => dealsRepo.fetchConversation('conv_1')).thenAnswer(
          (_) async => const ConversationSummary(
            id: 'conv_1',
            buyerId: 'usr_test_1',
            sellerId: 'seller_2',
            dealStage: DealStage.negotiating,
            listing: DealListingSummary(
              id: 'lst_1',
              title: 'Royal Enfield Classic 350',
              priceInr: 145000,
            ),
            counterparty: DealCounterparty(
              id: 'seller_2',
              displayName: 'Arjun Menon',
            ),
          ),
        );
        when(
          () => dealsRepo.fetchMessages(
            conversationId: 'conv_1',
            limit: any(named: 'limit'),
            cursor: any(named: 'cursor'),
            after: any(named: 'after'),
          ),
        ).thenAnswer(
          (_) async => MessagesPage(
            items: <ChatMessage>[
              ChatMessage(
                id: 'sys_1',
                conversationId: 'conv_1',
                senderId: 'system',
                type: MessageType.system,
                body: 'Never send UPI advance payments or scan QR codes.',
                riskWarnings: const <String>['ADVANCE_PAYMENT_RISK'],
                createdAt: DateTime.utc(2026, 12, 22, 10, 0),
              ),
            ],
          ),
        );
        when(
          () => dealsRepo.markRead(
            conversationId: 'conv_1',
            lastReadMessageId: any(named: 'lastReadMessageId'),
          ),
        ).thenAnswer((_) async {});

        final dealsCache = DiskJsonCache.inMemory(namespace: 'p2_p4_deals');

        // 1. DealsInboxScreen AppBar AI Approvals action
        await tester.pumpWidget(
          _buildTestHarness(
            overrides: <Override>[
              authStateProvider
                  .overrideWith(() => _StubAuthNotifier(authedUser)),
              dealsRepositoryProvider.overrideWithValue(dealsRepo),
              socketServiceProvider.overrideWithValue(socket),
              diskJsonCacheProvider.overrideWithValue(dealsCache),
            ],
            home: const DealsInboxScreen(),
          ),
        );
        await tester.pumpAndSettle();
        expect(
          find.byKey(
            const ValueKey<String>('deals_appbar_ai_approvals_button'),
          ),
          findsOneWidget,
        );

        // 2. ChatThreadScreen deal workspace widgets
        final stubDio = Dio()
          ..interceptors.add(
            InterceptorsWrapper(
              onRequest: (options, handler) {
                if (options.path.contains('/listings/')) {
                  handler.resolve(
                    Response<Object?>(
                      requestOptions: options,
                      statusCode: 200,
                      data: const <String, Object?>{
                        'data': <String, Object?>{
                          'publicPoint': <String, Object?>{
                            'lat': 8.5581,
                            'lng': 76.8816,
                          },
                          'localityName': 'Kazhakkoottam',
                          'district': 'Thiruvananthapuram',
                        },
                      },
                    ),
                  );
                  return;
                }
                handler.resolve(
                  Response<Object?>(
                    requestOptions: options,
                    statusCode: 200,
                    data: const <String, Object?>{'data': <String, Object?>{}},
                  ),
                );
              },
            ),
          );

        await tester.pumpWidget(
          _buildTestHarness(
            overrides: <Override>[
              authStateProvider
                  .overrideWith(() => _StubAuthNotifier(authedUser)),
              apiDioProvider.overrideWithValue(stubDio),
              dealsRepositoryProvider.overrideWithValue(dealsRepo),
              socketServiceProvider.overrideWithValue(socket),
              diskJsonCacheProvider.overrideWithValue(dealsCache),
              byoAiConfigProvider
                  .overrideWith(_StubConnectedByoAiConfigNotifier.new),
              aiSafeMeetServiceProvider
                  .overrideWithValue(_FakeAiSafeMeetService()),
            ],
            home: const ChatThreadScreen(conversationId: 'conv_1'),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.byType(MaskedCallButton), findsOneWidget);
        expect(find.byType(SxChatScamBanner), findsOneWidget);

        // Expand collapsible DealStage timeline
        await tester.tap(
          find.byKey(const ValueKey<String>('chat_deal_timeline_toggle')),
        );
        await tester.pumpAndSettle();
        expect(find.byType(SxDealStageTimeline), findsOneWidget);

        // Open Make Offer sheet -> SxOfferCard
        await tester.tap(
          find.byKey(const ValueKey<String>('chat_make_offer_button')),
        );
        await tester.pumpAndSettle();
        expect(find.byType(SxOfferCard), findsOneWidget);
        Navigator.of(tester.element(find.byType(SxOfferCard))).pop();
        await tester.pumpAndSettle();

        // Open Schedule Visit sheet -> SxSafeMeetSpotPicker & propose -> SxVisitScheduleCard
        await tester.tap(
          find.byKey(const ValueKey<String>('chat_schedule_visit_button')),
        );
        await tester.pumpAndSettle();
        final proposeBtn =
            find.byKey(const ValueKey<String>('visit_propose_submit_btn'));
        await tester.ensureVisible(proposeBtn);
        await tester.pumpAndSettle();
        await tester.tap(proposeBtn);
        await tester.pumpAndSettle();
        expect(find.byType(SxVisitScheduleCard), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'MeDashboardScreen & MyListingsScreen mount AI tiles, SxSellerFunnelAnalyticsCard, Boost sheet, and Batch Drafts sheet',
      (tester) async {
        tester.view.physicalSize = const Size(412, 1200);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        final meRepo = _MockMeRepository();
        when(
          () => meRepo.fetchFunnelAnalytics(
            window: any(named: 'window'),
            fallbackStats: any(named: 'fallbackStats'),
          ),
        ).thenAnswer(
          (_) async => const SellerFunnelAnalyticsData(
            window: SellerAnalyticsWindow.w30d,
            views: 320,
            saves: 48,
            chats: 19,
            offers: 7,
            deals: 3,
          ),
        );

        await tester.pumpWidget(
          _buildTestHarness(
            overrides: <Override>[
              authStateProvider
                  .overrideWith(() => _StubAuthNotifier(authedUser)),
              meRepositoryProvider.overrideWithValue(meRepo),
              meDashboardProvider.overrideWith(
                () => _StubMeDashboardController(
                  MeDashboardState(
                    profile: authedUser.user,
                    stats: const MeStats(
                      activeCount: 1,
                      soldCount: 3,
                      totalViews: 320,
                      totalChats: 19,
                    ),
                  ),
                ),
              ),
              sellerFunnelAnalyticsProvider.overrideWith(
                (ref) async => const SellerFunnelAnalyticsData(
                  window: SellerAnalyticsWindow.w30d,
                  views: 320,
                  saves: 48,
                  chats: 19,
                  offers: 7,
                  deals: 3,
                ),
              ),
            ],
            home: const MeDashboardScreen(),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.byType(SxSellerFunnelAnalyticsCard), findsOneWidget);
        await tester.scrollUntilVisible(
          find.byKey(const ValueKey<String>('me_tile_assistant')),
          250,
        );
        expect(
          find.byKey(const ValueKey<String>('me_tile_assistant')),
          findsOneWidget,
        );
        expect(
          find.byKey(const ValueKey<String>('me_tile_agent_approvals')),
          findsOneWidget,
        );

        // MyListingsScreen -> BoostPlanPickerSheet & SxDealerBatchDraftQueue
        const activeItem = SellerListingItem(
          id: 'my_lst_1',
          publicCode: 'SX-MY01',
          modeKey: 'motors',
          categoryKey: 'motors.scooter',
          title: 'Honda Activa 6G 2022',
          priceInr: 62000,
          status: ListingStatus.active,
        );

        await tester.pumpWidget(
          _buildTestHarness(
            overrides: <Override>[
              authStateProvider
                  .overrideWith(() => _StubAuthNotifier(authedUser)),
              meRepositoryProvider.overrideWithValue(meRepo),
              meDashboardProvider.overrideWith(
                () => _StubMeDashboardController(
                  MeDashboardState(profile: authedUser.user),
                ),
              ),
              myListingsControllerProvider.overrideWith(
                () => _StubMyListingsController(
                  const <SellerListingItem>[activeItem],
                ),
              ),
            ],
            home: const MyListingsScreen(),
          ),
        );
        await tester.pumpAndSettle();

        await tester.tap(
          find.byKey(const ValueKey<String>('boost_listing_my_lst_1')),
        );
        await tester.pumpAndSettle();
        expect(find.byType(ReferralBoostSheet), findsOneWidget);
        Navigator.of(tester.element(find.byType(ReferralBoostSheet))).pop();
        await tester.pumpAndSettle();

        await tester.tap(
          find.byKey(const ValueKey<String>('my_listings_batch_drafts_button')),
        );
        await tester.pumpAndSettle();
        expect(find.byType(SxDealerBatchDraftQueue), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'ConnectAi, Verification, PublicSeller, Settings & Alerts screens mount Phase 2–3 widgets cleanly at 2.0x text scale',
      (tester) async {
        tester.view.physicalSize = const Size(430, 1400);
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        // 1. ConnectAiScreen
        await tester.pumpWidget(
          _buildTestHarness(
            textScale: 2.0,
            overrides: <Override>[
              aiConnectRepositoryProvider
                  .overrideWithValue(_FakeAiConnectRepo()),
            ],
            home: const ConnectAiScreen(),
          ),
        );
        await tester.pumpAndSettle();
        final connectListScrollable = find.descendant(
          of: find.byType(ListView),
          matching: find.byType(Scrollable),
        );
        await tester.scrollUntilVisible(
          find.byType(ConnectedOauthClientsList),
          300,
          scrollable: connectListScrollable.first,
        );
        expect(find.byType(ConnectedOauthClientsList), findsOneWidget);
        await tester.scrollUntilVisible(
          find.byType(SxMcpApprovalPolicySelector),
          300,
          scrollable: connectListScrollable.first,
        );
        expect(find.byType(SxMcpApprovalPolicySelector), findsOneWidget);
        expect(tester.takeException(), isNull);

        // 2. VerificationScreen
        await tester.pumpWidget(
          _buildTestHarness(
            textScale: 2.0,
            overrides: <Override>[
              verificationRepositoryProvider
                  .overrideWithValue(_FakeVerificationRepo()),
            ],
            home: const VerificationScreen(),
          ),
        );
        await tester.pumpAndSettle();
        expect(find.byType(SxIdVerifiedShieldBadge), findsWidgets);
        await tester.scrollUntilVisible(
          find.byType(SxGovtIdKycSessionCard),
          300,
        );
        expect(find.byType(SxGovtIdKycSessionCard), findsOneWidget);
        expect(tester.takeException(), isNull);

        // 3. PublicSellerScreen verified reviews tab
        await tester.pumpWidget(
          _buildTestHarness(
            overrides: <Override>[
              authStateProvider
                  .overrideWith(() => _StubAuthNotifier(authedUser)),
              sellerProfileProvider('seller_99').overrideWith(
                (ref) async => const seller.SellerPublicProfile(
                  id: 'seller_99',
                  displayName: 'Meera Nair',
                  ratingAvg: 4.9,
                  ratingCount: 1,
                  soldCount: 5,
                  activeListingsCount: 1,
                ),
              ),
              sellerReviewsProvider('seller_99').overrideWith(
                (ref) async => <VerifiedDealReviewDto>[
                  VerifiedDealReviewDto(
                    id: 'rev_99',
                    conversationId: 'conv_99',
                    reviewerDisplayName: 'Vishnu K',
                    rating: 5,
                    comment: 'Met at Technopark SafeMeetSpot, exact condition.',
                    tags: const <DealReviewTag>[DealReviewTag.punctual],
                    createdAt: DateTime.utc(2026, 12, 22),
                  ),
                ],
              ),
            ],
            home: const PublicSellerScreen(sellerId: 'seller_99'),
          ),
        );
        await tester.pumpAndSettle();
        final reviewsTab =
            find.byKey(const ValueKey<String>('seller_reviews_tab'));
        await tester.ensureVisible(reviewsTab);
        await tester.pumpAndSettle();
        await tester.tap(reviewsTab);
        await tester.pumpAndSettle();
        expect(find.byType(SxVerifiedReviewCard), findsOneWidget);
        expect(tester.takeException(), isNull);

        // 4. SettingsScreen
        await tester.pumpWidget(
          _buildTestHarness(
            textScale: 2.0,
            overrides: <Override>[
              authStateProvider
                  .overrideWith(() => _StubAuthNotifier(authedUser)),
              settingsRepositoryProvider.overrideWithValue(_FakeSettingsRepo()),
            ],
            home: const SettingsScreen(),
          ),
        );
        await tester.pumpAndSettle();
        await tester.scrollUntilVisible(
          find.byType(LowDataModeToggleTile),
          300,
        );
        expect(find.byType(LowDataModeToggleTile), findsOneWidget);
        await tester.scrollUntilVisible(
          find.byType(QuietHoursPickerTile),
          300,
        );
        expect(find.byType(QuietHoursPickerTile), findsOneWidget);
        expect(tester.takeException(), isNull);

        // 5. AlertsScreen WEEKLY frequency
        final sampleAlert = SavedSearchAlert(
          id: 'al_1',
          name: 'Technopark Scooters',
          modeKey: 'motors',
          hasPolygon: true,
          alertFrequency: AlertFrequency.daily,
          createdAt: DateTime.utc(2026, 12, 20),
        );
        await tester.pumpWidget(
          _buildTestHarness(
            textScale: 2.0,
            overrides: <Override>[
              alertsControllerProvider.overrideWith(
                () => _StubAlertsController(
                  AlertsState(items: <SavedSearchAlert>[sampleAlert]),
                ),
              ),
            ],
            home: const AlertsScreen(),
          ),
        );
        await tester.pumpAndSettle();
        final weeklyChip =
            find.byKey(const ValueKey<String>('alert_freq_al_1_WEEKLY'));
        expect(weeklyChip, findsOneWidget);
        await tester.tap(weeklyChip);
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);
      },
    );
  });
}
