import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/api/interceptors/idempotency_key_interceptor.dart';
import 'package:sellox/core/api/models/token_pair.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/features/compare/application/compare_tray_provider.dart';
import 'package:sellox/features/compare/domain/compare_models.dart';
import 'package:sellox/features/explore/application/discovery_filter_provider.dart';
import 'package:sellox/features/sell/application/sell_draft_controller.dart';
import 'package:sellox/features/sell/data/sell_repository.dart';

class _MockSellRepository extends Mock implements SellRepository {}

typedef _MockResponder = Future<ResponseBody> Function(RequestOptions options);

class _FakeHttpClientAdapter implements HttpClientAdapter {
  _FakeHttpClientAdapter(this._responder);

  final _MockResponder _responder;
  final List<RequestOptions> recordedRequests = <RequestOptions>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    recordedRequests.add(options);
    return _responder(options);
  }

  @override
  void close({bool force = false}) {}
}

ResponseBody _jsonResponse(
  int statusCode,
  Map<String, Object?> body,
) {
  return ResponseBody.fromString(
    jsonEncode(body),
    statusCode,
    headers: <String, List<String>>{
      Headers.contentTypeHeader: <String>[Headers.jsonContentType],
    },
  );
}

CompareTrayItem _compareItem(
  String id, {
  String modeKey = 'motors',
  int priceInr = 120000,
}) {
  return CompareTrayItem(
    id: id,
    modeKey: modeKey,
    title: 'Listing $id',
    priceInr: priceInr,
  );
}

void main() {
  group('P1-QA-06: Mode switch isolation (J-03)', () {
    test(
      'switching activeModeProvider resets mode-scoped facets, preserves center/locality/polygon, and keeps SellDraftController intact',
      () async {
        final mockRepo = _MockSellRepository();
        final draftCache = DiskJsonCache.inMemory(namespace: 'p1_qa_06_drafts');
        final metaCache = DiskJsonCache.inMemory(namespace: 'p1_qa_06_meta');

        final container = ProviderContainer(
          overrides: <Override>[
            sellRepositoryProvider.overrideWithValue(mockRepo),
            draftDiskJsonCacheProvider.overrideWithValue(draftCache),
            diskJsonCacheProvider.overrideWithValue(metaCache),
            modeConfigAutoRevalidateProvider.overrideWithValue(false),
          ],
        );
        addTearDown(container.dispose);

        // Start in real_estate and apply mode-scoped facets + geo center/locality.
        final switchedToRe = await container
            .read(activeModeProvider.notifier)
            .selectMode(SellOxModeKey.realEstate);
        expect(switchedToRe, isTrue);
        expect(container.read(modeSwitchEpochProvider), 1);

        const customCenter = LatLng(8.5625, 76.8791);
        final filters = container.read(discoveryFilterProvider.notifier);
        filters.setCenter(customCenter, localityName: 'Kazhakkoottam');
        filters.setCategory('real_estate.land');
        filters.setListingType(ListingType.sale);
        filters.setPriceRange(min: 2000000, max: 5000000);
        filters.setAttributes(<String, Object?>{
          'area_cents': <String, Object?>{'min': 5, 'max': 10},
        });
        filters.setQuery('corner plot');

        final beforeSwitch = container.read(discoveryFilterProvider);
        expect(beforeSwitch.mode, SellOxModeKey.realEstate);
        expect(beforeSwitch.categoryKey, 'real_estate.land');
        expect(beforeSwitch.hasFacetFilters, isTrue);

        // Open an active sell draft keyed by draftId (J-03).
        const draftId = 'draft-j03-001';
        final draftNotifier =
            container.read(sellDraftControllerProvider(draftId).notifier);
        draftNotifier.selectMode('motors');
        draftNotifier.selectCategory('motors.bike');
        draftNotifier.setTitle('Honda Activa 6G 2022');
        draftNotifier.setDescription(
          'Single owner, Technopark area, service history ready.',
        );
        draftNotifier.setPriceInr(68000);
        draftNotifier.setAttribute('year', 2022);
        draftNotifier.setAttribute('km_driven', 9500);

        // Switch global mode to gadgets while the draft is open.
        final switchedToGadgets = await container
            .read(activeModeProvider.notifier)
            .selectMode(SellOxModeKey.gadgets);
        expect(switchedToGadgets, isTrue);
        expect(container.read(modeSwitchEpochProvider), 2);

        // Discovery filters reset mode-scoped facets but preserve center/locality.
        final afterSwitch = container.read(discoveryFilterProvider);
        expect(afterSwitch.mode, SellOxModeKey.gadgets);
        expect(afterSwitch.radiusKm, SellOxModeKey.gadgets.defaultRadiusKm);
        expect(afterSwitch.categoryKey, isNull);
        expect(afterSwitch.listingType, isNull);
        expect(afterSwitch.priceMin, isNull);
        expect(afterSwitch.priceMax, isNull);
        expect(afterSwitch.attributes, isEmpty);
        expect(afterSwitch.query, isNull);
        expect(afterSwitch.center, customCenter);
        expect(afterSwitch.localityName, 'Kazhakkoottam');

        // SellDraftController remains completely intact across mode switches.
        final draftState = container.read(sellDraftControllerProvider(draftId));
        expect(draftState.modeKey, 'motors');
        expect(draftState.categoryKey, 'motors.bike');
        expect(draftState.title, 'Honda Activa 6G 2022');
        expect(draftState.priceInr, 68000);
        expect(draftState.attributes['year'], 2022);
        expect(draftState.attributes['km_driven'], 9500);

        // Verify 400ms debounced draft persistence writes to DiskJsonCache.
        await Future<void>.delayed(const Duration(milliseconds: 480));
        final persisted = await draftCache.read(
          SellDraftController.cacheKeyFor(draftId),
        );
        expect(persisted, isNotNull);
        final persistedMap = Map<String, Object?>.from(
          persisted!.data as Map<Object?, Object?>,
        );
        expect(persistedMap['title'], 'Honda Activa 6G 2022');
        expect(persistedMap['modeKey'], 'motors');
      },
    );

    test(
      'preserves custom polygon and custom radiusKm across mode switches',
      () async {
        final container = ProviderContainer();
        addTearDown(container.dispose);

        const customPolygon = GeoPolygon(
          type: GeoPolygonType.polygon,
          coordinates: <List<List<double>>>[
            <List<double>>[
              <double>[76.87, 8.55],
              <double>[76.87, 8.56],
              <double>[76.88, 8.56],
              <double>[76.87, 8.55],
            ],
          ],
        );

        final filters = container.read(discoveryFilterProvider.notifier);
        filters.setPolygon(customPolygon);
        filters.setRadiusKm(18);
        filters.setCategory('motors.car');

        await container
            .read(activeModeProvider.notifier)
            .selectMode(SellOxModeKey.furniture);

        final next = container.read(discoveryFilterProvider);
        expect(next.mode, SellOxModeKey.furniture);
        expect(next.categoryKey, isNull);
        expect(next.polygon, isNotNull);
        expect(next.radiusKm, 18);
      },
    );
  });

  group('P1-QA-06: Compare tray limits (max 4)', () {
    test('enforces max 4 items, duplicate guard, cross-mode warning, and deep-link normalization', () {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final tray = container.read(compareTrayProvider.notifier);

      expect(tray.addItem(_compareItem('l-1', modeKey: 'motors')),
          CompareTrayAddOutcome.added);
      expect(tray.addItem(_compareItem('l-1', modeKey: 'motors')),
          CompareTrayAddOutcome.alreadyInTray);
      expect(tray.addItem(_compareItem('l-2', modeKey: 'motors')),
          CompareTrayAddOutcome.added);
      expect(tray.addItem(_compareItem('l-3', modeKey: 'gadgets')),
          CompareTrayAddOutcome.addedCrossModeWarning);
      expect(tray.addItem(_compareItem('l-4', modeKey: 'motors')),
          CompareTrayAddOutcome.added);

      // 5th distinct item MUST be rejected at max 4.
      expect(tray.addItem(_compareItem('l-5', modeKey: 'motors')),
          CompareTrayAddOutcome.limitReached);

      final state = container.read(compareTrayProvider);
      expect(state.count, kMaxCompareItems);
      expect(state.isFull, isTrue);
      expect(state.canCompare, isTrue);
      expect(state.hasCrossModeItems, isTrue);
      expect(state.ids, <String>['l-1', 'l-2', 'l-3', 'l-4']);

      // Deep-link normalization trims, deduplicates, and caps at 4.
      expect(
        tray.normalizeDeepLinkIds(' a , b , a , c , d , e , '),
        <String>['a', 'b', 'c', 'd'],
      );

      tray.removeById('l-2');
      expect(container.read(compareTrayProvider).count, 3);
      expect(container.read(compareTrayProvider).isFull, isFalse);

      tray.clear();
      expect(container.read(compareTrayProvider).count, 0);
      expect(container.read(compareTrayProvider).canCompare, isFalse);
    });
  });

  group('P1-QA-06: Idempotency-Key preservation across retries & refresh', () {
    test('IdempotencyKeyInterceptor attaches UUID v4 on mutating methods and skips GET', () {
      final generated = <String>['idem-key-1', 'idem-key-2'];
      var cursor = 0;
      final interceptor = IdempotencyKeyInterceptor(
        generateKey: () => generated[cursor++],
      );

      // GET is skipped.
      final getOptions = RequestOptions(path: '/v1/search', method: 'GET');
      interceptor.onRequest(getOptions, RequestInterceptorHandler());
      expect(getOptions.headers['Idempotency-Key'], isNull);

      // POST receives generated key.
      final postOptions = RequestOptions(path: '/v1/listings', method: 'POST');
      interceptor.onRequest(postOptions, RequestInterceptorHandler());
      expect(postOptions.headers['Idempotency-Key'], 'idem-key-1');
      expect(postOptions.extra['idempotencyKey'], 'idem-key-1');

      // Re-running on same request preserves existing key verbatim.
      interceptor.onRequest(postOptions, RequestInterceptorHandler());
      expect(postOptions.headers['Idempotency-Key'], 'idem-key-1');

      // Caller-provided key is preserved verbatim.
      final customOptions = RequestOptions(
        path: '/v1/listings',
        method: 'POST',
        headers: <String, Object?>{'Idempotency-Key': 'caller-fixed-key'},
      );
      interceptor.onRequest(customOptions, RequestInterceptorHandler());
      expect(customOptions.headers['Idempotency-Key'], 'caller-fixed-key');

      // Explicit skipIdempotencyKey bypasses header injection.
      final skippedOptions = RequestOptions(
        path: '/v1/auth/logout',
        method: 'POST',
        extra: <String, Object?>{'skipIdempotencyKey': true},
      );
      interceptor.onRequest(skippedOptions, RequestInterceptorHandler());
      expect(skippedOptions.headers['Idempotency-Key'], isNull);
    });

    test('preserves the exact Idempotency-Key across 401 token refresh replay', () async {
      final capturedKeys = <String?>[];
      var listingAttempts = 0;

      final tokenStore = InMemoryTokenStoreDelegate(
        initialTokens: const AuthTokens(
          accessToken: 'expired_access',
          refreshToken: 'valid_refresh',
        ),
      );

      final adapter = _FakeHttpClientAdapter((options) async {
        if (options.path == Endpoints.authRefresh) {
          return _jsonResponse(200, <String, Object?>{
            'data': <String, Object?>{
              'tokens': <String, Object?>{
                'accessToken': 'fresh_access',
                'refreshToken': 'fresh_refresh',
              },
            },
          });
        }

        if (options.path == '/v1/listings' && options.method == 'POST') {
          listingAttempts++;
          capturedKeys.add(options.headers['Idempotency-Key']?.toString());
          if (listingAttempts == 1) {
            return _jsonResponse(401, <String, Object?>{
              'error': <String, Object?>{
                'code': 'TOKEN_EXPIRED',
                'message': 'Expired',
                'requestId': 'req_1',
              },
            });
          }
          return _jsonResponse(201, <String, Object?>{
            'data': <String, Object?>{'id': 'lst-new-1'},
          });
        }

        return _jsonResponse(404, <String, Object?>{
          'error': <String, Object?>{
            'code': 'NOT_FOUND',
            'message': 'Unknown path',
          },
        });
      });

      final container = ProviderContainer(
        overrides: <Override>[
          tokenStoreDelegateProvider.overrideWithValue(tokenStore),
        ],
      );
      addTearDown(container.dispose);

      final dio = container.read(apiDioProvider);
      dio.httpClientAdapter = adapter;
      final response = await dio.post<Map<String, Object?>>(
        '/v1/listings',
        data: <String, Object?>{'title': 'Test Bike'},
      );

      expect(response.statusCode, 201);
      expect(listingAttempts, 2);
      expect(capturedKeys.length, 2);
      expect(capturedKeys.first, isNotNull);
      expect(capturedKeys.first, isNotEmpty);
      expect(capturedKeys[1], capturedKeys[0]);
    });
  });

  group('P1-QA-06: DeepLinkNormalizer cold-start routes', () {
    test('normalizes sellox:// and https://onwaymarket.in cold-start links', () {
      expect(
        DeepLinkNormalizer.normalize('sellox://listing/SX-7K3P9Q'),
        '/listing/SX-7K3P9Q',
      );
      expect(
        DeepLinkNormalizer.normalize(
          'https://onwaymarket.in/listing/SX-7K3P9Q?ref=share',
        ),
        '/listing/SX-7K3P9Q?ref=share',
      );
      expect(
        DeepLinkNormalizer.normalize('https://www.onwaymarket.in/explore'),
        RoutePaths.explore,
      );
      expect(
        DeepLinkNormalizer.normalize('sellox://deals/agent-actions'),
        '/inbox/agent-actions',
      );
      expect(
        DeepLinkNormalizer.normalize('sellox://browse?mode=motors'),
        '/browse?mode=motors',
      );
    });

    test('blocks open-redirect payloads and strips unsafe ?from= targets', () {
      expect(
        DeepLinkNormalizer.normalize('//evil.com/phish'),
        RoutePaths.explore,
      );
      expect(
        DeepLinkNormalizer.normalize('https://evil.com/listing/SX-1'),
        RoutePaths.explore,
      );
      expect(
        DeepLinkNormalizer.normalize('javascript:alert(1)'),
        RoutePaths.explore,
      );
      expect(
        DeepLinkNormalizer.sanitizeInternalRedirect('//evil.com'),
        isNull,
      );
      expect(
        DeepLinkNormalizer.sanitizeInternalRedirect('/%2f/evil.com'),
        isNull,
      );
      expect(
        DeepLinkNormalizer.sanitizeInternalRedirect('/login'),
        isNull,
      );
      expect(
        DeepLinkNormalizer.normalize('sellox://login?from=//evil.com'),
        RoutePaths.login,
      );
      expect(
        DeepLinkNormalizer.normalize('sellox://login?from=/saved'),
        RoutePaths.login,
      );
      expect(
        DeepLinkNormalizer.normalize('sellox://login?from=/me/saved'),
        '/login?from=%2Fme%2Fsaved',
      );
    });

    test('pendingDeepLinkProvider captures and consumes cold-start route once', () {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      expect(container.read(pendingDeepLinkProvider), isNull);

      container
          .read(pendingDeepLinkProvider.notifier)
          .captureUri(Uri.parse('sellox://listing/SX-9Z1A2B'));
      expect(
        container.read(pendingDeepLinkProvider),
        '/listing/SX-9Z1A2B',
      );

      final consumed =
          container.read(pendingDeepLinkProvider.notifier).consume();
      expect(consumed, '/listing/SX-9Z1A2B');
      expect(container.read(pendingDeepLinkProvider), isNull);
    });
  });
}
