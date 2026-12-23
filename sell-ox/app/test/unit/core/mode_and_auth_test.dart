import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/models/token_pair.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/auth/token_vault.dart';
import 'package:sellox/core/config/app_env.dart';
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/category_schema_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/core/theme/mode_theme_provider.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/widgets/mode_selector_sheet.dart';
import 'package:sellox/core/widgets/mode_top_bar.dart';
import 'package:sellox/core/widgets/sx_bottom_nav.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:shared_preferences/shared_preferences.dart';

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
  Map<String, Object?> body, {
  Map<String, List<String>> headers = const <String, List<String>>{},
}) {
  return ResponseBody.fromString(
    jsonEncode(body),
    statusCode,
    headers: <String, List<String>>{
      Headers.contentTypeHeader: <String>[Headers.jsonContentType],
      ...headers,
    },
  );
}

ResponseBody _emptyResponse(
  int statusCode, {
  Map<String, List<String>> headers = const <String, List<String>>{},
}) {
  return ResponseBody.fromString(
    '',
    statusCode,
    headers: headers,
  );
}

/// Reactive shell test harness wiring `lightModeThemeProvider`, `localeProvider`,
/// `ModeTopBar`, `SxOfflineBanner`, and `SxBottomNav` with an optional
/// `TextScaler.linear(textScale)` override.
class _ShellChromeTestHarness extends ConsumerStatefulWidget {
  const _ShellChromeTestHarness({
    this.textScale = 1.0,
    this.dealsUnreadCount = 4,
    this.pendingAgentActionsCount = 1,
    this.showOfflineBanner = false,
  });

  final double textScale;
  final int dealsUnreadCount;
  final int pendingAgentActionsCount;
  final bool showOfflineBanner;

  @override
  ConsumerState<_ShellChromeTestHarness> createState() =>
      _ShellChromeTestHarnessState();
}

class _ShellChromeTestHarnessState
    extends ConsumerState<_ShellChromeTestHarness> {
  int _tabIndex = 0;

  @override
  Widget build(BuildContext context) {
    final locale = ref.watch(localeProvider);
    final lightTheme = ref.watch(lightModeThemeProvider);
    final darkTheme = ref.watch(darkModeThemeProvider);

    return MaterialApp(
      debugShowCheckedModeBanner: false,
      locale: locale,
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      theme: lightTheme,
      darkTheme: darkTheme,
      themeAnimationDuration: sellOxModeThemeAnimationDuration,
      builder: (ctx, child) {
        final mq = MediaQuery.of(ctx);
        return MediaQuery(
          data: mq.copyWith(textScaler: TextScaler.linear(widget.textScale)),
          child: child!,
        );
      },
      home: Builder(
        builder: (innerCtx) {
          final ext = SellOxModeThemeExtension.of(innerCtx);
          return Scaffold(
            backgroundColor: ext.canvas,
            appBar: const ModeTopBar(unreadNotificationsCount: 3),
            body: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: <Widget>[
                if (widget.showOfflineBanner)
                  SxOfflineBanner(
                    isOffline: true,
                    cachedAt: DateTime.utc(2026, 12, 22, 10, 0),
                    now: DateTime.utc(2026, 12, 22, 10, 12),
                    onRetry: () {},
                  ),
                Expanded(
                  child: Center(
                    child: Container(
                      key: const ValueKey<String>('active_theme_probe'),
                      color: ext.primary,
                      padding: const EdgeInsets.all(12),
                      child: Text(
                        'mode:${ext.modeKey} tab:$_tabIndex',
                        style: ext.typography.body.copyWith(
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
            bottomNavigationBar: SxBottomNav(
              currentIndex: _tabIndex,
              dealsUnreadCount: widget.dealsUnreadCount,
              pendingAgentActionsCount: widget.pendingAgentActionsCount,
              showMeVerificationDot: true,
              onTap: (nextIndex) {
                setState(() {
                  _tabIndex = nextIndex;
                });
              },
            ),
          );
        },
      ),
    );
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('P0-APP-05: ModeCatalog Bootstrap, SWR ETag & CategorySchema', () {
    test(
      'modes_bootstrap.json hydrates all 6 MVP modes & 36 categories, and synchronous read completes instantly',
      () async {
        final diskCache = DiskJsonCache.inMemory();
        final container = ProviderContainer(
          overrides: <Override>[
            diskJsonCacheProvider.overrideWithValue(diskCache),
            modeConfigAutoRevalidateProvider.overrideWithValue(false),
          ],
        );
        addTearDown(container.dispose);

        final stopwatch = Stopwatch()..start();
        final initialCatalog = container.read(modeConfigProvider);
        stopwatch.stop();

        // Allow minor Dart VM cold-start jitter in CI/headless test runs.
        expect(stopwatch.elapsedMilliseconds, lessThanOrEqualTo(50));
        expect(initialCatalog.enabledModes, hasLength(6));
        expect(initialCatalog.categories, hasLength(36));

        // Verify direct asset seed hydration from assets/seed/modes_bootstrap.json
        final assetCatalog = await container
            .read(modeConfigProvider.notifier)
            .hydrateFromCacheOrSeed();

        expect(assetCatalog.source, ModeCatalogSource.assetSeed);
        expect(
          assetCatalog.modes.map((m) => m.key).toList(),
          equals(<String>[
            'all',
            'real_estate',
            'motors',
            'gadgets',
            'appliances',
            'furniture',
          ]),
        );
        expect(assetCatalog.categories, hasLength(36));
        expect(assetCatalog.categoriesForMode('all'), hasLength(36));
        expect(assetCatalog.categoriesForMode('real_estate'), hasLength(6));
        expect(assetCatalog.categoriesForMode('motors'), hasLength(6));
        expect(assetCatalog.categoriesForMode('gadgets'), hasLength(8));
        expect(assetCatalog.categoriesForMode('appliances'), hasLength(8));
        expect(assetCatalog.categoriesForMode('furniture'), hasLength(8));
        expect(assetCatalog.comingSoonModes, hasLength(5));

        final realEstate = assetCatalog.modeFor(SellOxModeKey.realEstate);
        expect(realEstate.themePrimary, '#059669');
        expect(realEstate.defaultRadiusKm, 10);
        expect(realEstate.names.en, 'Real Estate');
        expect(realEstate.names.ml, 'റിയൽ എസ്റ്റേറ്റ്');
      },
    );

    test(
      'ModeConfigNotifier SWR caches ETag on 200 and sends If-None-Match handling 304 Not Modified',
      () async {
        var return304 = false;
        final diskCache = DiskJsonCache.inMemory();

        final adapter = _FakeHttpClientAdapter((options) async {
          if (options.path == Endpoints.modes) {
            if (return304) {
              expect(options.headers['If-None-Match'], 'W/"modes-etag-v1"');
              return _emptyResponse(
                304,
                headers: <String, List<String>>{
                  'etag': <String>['W/"modes-etag-v1"'],
                },
              );
            }
            return _jsonResponse(
              200,
              <String, Object?>{
                'data': SellOxModeKey.mvpModes
                    .map(ModeDefinition.fromModeKey)
                    .map((m) => m.toJson())
                    .toList(),
              },
              headers: <String, List<String>>{
                'etag': <String>['W/"modes-etag-v1"'],
              },
            );
          }

          if (options.path == Endpoints.categories) {
            if (return304) {
              expect(options.headers['If-None-Match'], 'W/"cats-etag-v1"');
              return _emptyResponse(
                304,
                headers: <String, List<String>>{
                  'etag': <String>['W/"cats-etag-v1"'],
                },
              );
            }
            final seed = await ModeCatalog.loadFromSeedAsset();
            return _jsonResponse(
              200,
              <String, Object?>{
                'data': seed.categories.map((c) => c.toJson()).toList(),
              },
              headers: <String, List<String>>{
                'etag': <String>['W/"cats-etag-v1"'],
              },
            );
          }

          return _emptyResponse(404);
        });

        final dio = createApiDio(
          baseUrl: 'http://localhost:4100/v1',
          tokenStore: InMemoryTokenStoreDelegate(),
          resolveLanguageCode: () => 'en',
          httpClientAdapter: adapter,
        );
        addTearDown(dio.close);

        final container = ProviderContainer(
          overrides: <Override>[
            diskJsonCacheProvider.overrideWithValue(diskCache),
            apiDioProvider.overrideWithValue(dio),
            modeConfigAutoRevalidateProvider.overrideWithValue(false),
          ],
        );
        addTearDown(container.dispose);

        await container
            .read(modeConfigProvider.notifier)
            .hydrateFromCacheOrSeed();
        final after200 =
            await container.read(modeConfigProvider.notifier).revalidate();

        expect(after200.source, ModeCatalogSource.network);
        expect(after200.modesEtag, 'W/"modes-etag-v1"');
        expect(after200.categoriesEtag, 'W/"cats-etag-v1"');

        // Second SWR cycle receives 304 Not Modified and preserves catalog
        return304 = true;
        final beforeValidatedAt = after200.lastValidatedAt;
        await Future<void>.delayed(const Duration(milliseconds: 5));
        final after304 =
            await container.read(modeConfigProvider.notifier).revalidate();

        expect(after304.modes, hasLength(6));
        expect(after304.categories, hasLength(36));
        expect(
          after304.lastValidatedAt.isAfter(beforeValidatedAt) ||
              after304.lastValidatedAt.isAtSameMomentAs(beforeValidatedAt),
          isTrue,
        );

        // Cold-start container loads directly from DiskJsonCache with saved ETags
        final coldContainer = ProviderContainer(
          overrides: <Override>[
            diskJsonCacheProvider.overrideWithValue(diskCache),
            apiDioProvider.overrideWithValue(dio),
            modeConfigAutoRevalidateProvider.overrideWithValue(false),
          ],
        );
        addTearDown(coldContainer.dispose);

        final fromDisk = await coldContainer
            .read(modeConfigProvider.notifier)
            .hydrateFromCacheOrSeed();
        expect(fromDisk.source, ModeCatalogSource.diskCache);
        expect(fromDisk.modesEtag, 'W/"modes-etag-v1"');
        expect(fromDisk.categories, hasLength(36));
      },
    );

    test(
      'categorySchemaProvider caches GET /v1/categories/:key/schema with ETag & 304 revalidation',
      () async {
        var schemaCallCount = 0;
        final diskCache = DiskJsonCache.inMemory();

        final adapter = _FakeHttpClientAdapter((options) async {
          if (options.path == Endpoints.categorySchema('motors.bike')) {
            schemaCallCount++;
            if (options.headers['If-None-Match'] == 'W/"bike-schema-v1"') {
              return _emptyResponse(
                304,
                headers: <String, List<String>>{
                  'etag': <String>['W/"bike-schema-v1"'],
                },
              );
            }
            return _jsonResponse(
              200,
              <String, Object?>{
                'data': <String, Object?>{
                  'categoryKey': 'motors.bike',
                  'modeKey': 'motors',
                  'schemaVersion': 1,
                  'name': <String, Object?>{
                    'en': 'Motorcycles & Bikes',
                    'ml': 'ബൈക്കുകൾ',
                  },
                  'allowedListingTypes': <String>['SALE'],
                  'requiresCondition': true,
                  'supportsBoundary': false,
                  'fairPriceModelKey': 'motors.bike',
                  'fields': <Map<String, Object?>>[
                    <String, Object?>{
                      'key': 'km_driven',
                      'type': 'integer',
                      'label': <String, Object?>{
                        'en': 'KM Driven',
                        'ml': 'ഓടിയ ദൂരം',
                      },
                      'requiredForPublish': true,
                      'uiHint': <String, Object?>{
                        'widget': 'number',
                        'group': 'usage',
                      },
                    },
                  ],
                  'facets': <Object?>[],
                  'cardSlots': <Object?>[],
                  'detailSections': <Object?>[],
                  'sellSteps': <Object?>[],
                  'mapPinTemplate': <String, Object?>{
                    'iconKey': 'two_wheeler',
                    'showBoundary': false,
                  },
                },
              },
              headers: <String, List<String>>{
                'etag': <String>['W/"bike-schema-v1"'],
              },
            );
          }
          return _emptyResponse(404);
        });

        final dio = createApiDio(
          baseUrl: 'http://localhost:4100/v1',
          tokenStore: InMemoryTokenStoreDelegate(),
          resolveLanguageCode: () => 'en',
          httpClientAdapter: adapter,
        );
        addTearDown(dio.close);

        final container = ProviderContainer(
          overrides: <Override>[
            diskJsonCacheProvider.overrideWithValue(diskCache),
            apiDioProvider.overrideWithValue(dio),
            modeConfigAutoRevalidateProvider.overrideWithValue(false),
          ],
        );
        addTearDown(container.dispose);

        final schema =
            await container.read(categorySchemaProvider('motors.bike').future);
        expect(schema.categoryKey, 'motors.bike');
        expect(schema.fieldByKey('km_driven')?.requiredForPublish, isTrue);
        expect(schemaCallCount, 1);

        final revalidated = await container
            .read(categorySchemaProvider('motors.bike').notifier)
            .revalidate();
        expect(revalidated.categoryKey, 'motors.bike');
        expect(schemaCallCount, 2);
      },
    );
  });

  group('P0-APP-05: ActiveModeNotifier Persistence & Epoch Isolation', () {
    test(
      'persists active MVP mode in SharedPreferences, increments modeSwitchEpoch, and leaves independent draft state untouched',
      () async {
        SharedPreferences.setMockInitialValues(<String, Object>{});
        final prefs = await SharedPreferences.getInstance();

        // Simulate an independent Sell draft provider that must NOT reset on mode switch
        final sellDraftTitleProvider =
            StateProvider.family<String, String>((ref, draftId) {
          return '2022 Royal Enfield Classic ($draftId)';
        });

        // Simulate an Explore filter provider scoped to modeSwitchEpochProvider
        var exploreFilterResets = 0;
        final exploreScopedRadiusProvider = Provider<int>((ref) {
          ref.watch(modeSwitchEpochProvider);
          final mode = ref.watch(activeModeProvider);
          exploreFilterResets++;
          return mode.defaultRadiusKm;
        });

        final container = ProviderContainer(
          overrides: <Override>[
            prefsProvider.overrideWithValue(prefs),
            modeConfigAutoRevalidateProvider.overrideWithValue(false),
          ],
        );
        addTearDown(container.dispose);

        expect(container.read(activeModeProvider), SellOxModeKey.all);
        expect(container.read(modeSwitchEpochProvider), 0);
        expect(container.read(exploreScopedRadiusProvider), 5);
        expect(exploreFilterResets, 1);

        // Mutate a local sell draft
        container.read(sellDraftTitleProvider('draft-1').notifier).state =
            'Edited Plot in Kazhakkoottam';

        // Switch to real_estate -> persists + increments epoch
        final changed = await container
            .read(activeModeProvider.notifier)
            .selectMode(SellOxModeKey.realEstate);
        expect(changed, isTrue);
        expect(container.read(activeModeProvider), SellOxModeKey.realEstate);
        expect(container.read(modeSwitchEpochProvider), 1);
        expect(
          container.read(activeModeProvider.notifier).modeSwitchEpoch,
          1,
        );
        expect(prefs.getString(SellOxPrefKeys.activeMode), 'real_estate');
        expect(container.read(exploreScopedRadiusProvider), 10);
        expect(exploreFilterResets, 2);

        // Re-selecting same mode is a no-op (does not bump epoch)
        final duplicateChange = await container
            .read(activeModeProvider.notifier)
            .selectMode(SellOxModeKey.realEstate);
        expect(duplicateChange, isFalse);
        expect(container.read(modeSwitchEpochProvider), 1);

        // Selecting disabled Phase 3 mode is rejected without bumping epoch
        final phase3Change = await container
            .read(activeModeProvider.notifier)
            .selectMode(SellOxModeKey.pets);
        expect(phase3Change, isFalse);
        expect(container.read(activeModeProvider), SellOxModeKey.realEstate);
        expect(container.read(modeSwitchEpochProvider), 1);

        // Independent Sell draft remains completely untouched
        expect(
          container.read(sellDraftTitleProvider('draft-1')),
          'Edited Plot in Kazhakkoottam',
        );

        // New container restores 'real_estate' synchronously from SharedPreferences
        final restarted = ProviderContainer(
          overrides: <Override>[
            prefsProvider.overrideWithValue(prefs),
            modeConfigAutoRevalidateProvider.overrideWithValue(false),
          ],
        );
        addTearDown(restarted.dispose);
        expect(restarted.read(activeModeProvider), SellOxModeKey.realEstate);
      },
    );
  });

  group('P0-APP-05: TokenVault, AuthStateNotifier & BootstrapConfig', () {
    test(
      'TokenVault persists (accessToken, refreshToken, userId) atomically and AuthStateNotifier handles restore, refresh failure wipe, and logout',
      () async {
        final secureStore = InMemorySecureKeyValueStore();
        final diskCache = DiskJsonCache.inMemory();
        var shouldFailRefresh = false;
        var logoutCallCount = 0;

        final adapter = _FakeHttpClientAdapter((options) async {
          if (options.path == Endpoints.me) {
            final authHeader = options.headers['Authorization']?.toString();
            if (authHeader == 'Bearer valid_access_1' ||
                authHeader == 'Bearer rotated_access_2') {
              return _jsonResponse(200, <String, Object?>{
                'data': <String, Object?>{
                  'id': 'user-uuid-42',
                  'displayName': 'Anjali Nair',
                  'language': 'ml',
                  'role': 'USER',
                  'status': 'ACTIVE',
                  'verifications': <Map<String, Object?>>[
                    <String, Object?>{
                      'type': 'PHONE',
                      'status': 'VERIFIED',
                    },
                    <String, Object?>{
                      'type': 'EMAIL',
                      'status': 'PENDING',
                    },
                  ],
                  'quotas': <String, Object?>{
                    'activeListingsUsed': 3,
                    'activeListingsLimit': 20,
                    'savedSearchesUsed': 2,
                    'savedSearchesLimit': 25,
                  },
                },
              });
            }
            return _jsonResponse(401, <String, Object?>{
              'error': <String, Object?>{
                'code': 'TOKEN_EXPIRED',
                'message': 'Access token expired',
              },
            });
          }

          if (options.path == Endpoints.authRefresh) {
            if (shouldFailRefresh) {
              return _jsonResponse(401, <String, Object?>{
                'error': <String, Object?>{
                  'code': 'UNAUTHORIZED',
                  'message': 'Refresh token revoked',
                },
              });
            }
            return _jsonResponse(200, <String, Object?>{
              'data': <String, Object?>{
                'accessToken': 'rotated_access_2',
                'refreshToken': 'rotated_refresh_2',
              },
            });
          }

          if (options.path == Endpoints.authLogout) {
            logoutCallCount++;
            return _jsonResponse(200, <String, Object?>{
              'data': <String, Object?>{'loggedOut': true},
            });
          }

          if (options.path == Endpoints.metaVersion) {
            return _jsonResponse(200, <String, Object?>{
              'data': <String, Object?>{
                'forceUpdate': false,
                'map': <String, Object?>{
                  'tileUrl': 'https://tiles.onwaymarket.in/light/{z}/{x}/{y}.png',
                  'darkTileUrl':
                      'https://tiles.onwaymarket.in/dark/{z}/{x}/{y}.png',
                  'attribution': '© OpenStreetMap contributors',
                  'defaultCenter': <String, Object?>{
                    'lat': 8.5581,
                    'lng': 76.8816,
                  },
                },
                'features': <String, Object?>{
                  'aiListingDraft': true,
                },
              },
            });
          }

          return _emptyResponse(404);
        });

        ProviderContainer buildContainer() {
          return ProviderContainer(
            overrides: <Override>[
              secureKeyValueStoreProvider.overrideWithValue(secureStore),
              tokenVaultStoreDelegateOverride,
              diskJsonCacheProvider.overrideWithValue(diskCache),
              modeConfigAutoRevalidateProvider.overrideWithValue(false),
              apiDioProvider.overrideWith((ref) {
                final dio = createApiDio(
                  baseUrl: 'http://localhost:4100/v1',
                  tokenStore: ref.watch(tokenStoreDelegateProvider),
                  resolveLanguageCode: () =>
                      ref.read(localeProvider).languageCode,
                  httpClientAdapter: adapter,
                );
                ref.onDispose(dio.close);
                return dio;
              }),
            ],
          );
        }

        // 1. Cold start with empty vault -> AuthGuest
        final container1 = buildContainer();
        addTearDown(container1.dispose);

        expect(container1.read(authStateProvider), const AuthBootstrapping());
        final guestRestored =
            await container1.read(authStateProvider.notifier).restoreSession();
        expect(guestRestored, const AuthGuest());

        // Verify BootstrapConfig fetch & AppEnv fallback
        final bootConfig =
            await container1.read(bootstrapConfigProvider.future);
        expect(
          bootConfig.mapTileUrl,
          'https://tiles.onwaymarket.in/light/{z}/{x}/{y}.png',
        );
        expect(bootConfig.defaultLat, 8.5581);
        expect(bootConfig.defaultLng, 76.8816);
        expect(bootConfig.isFeatureEnabled('aiListingDraft'), isTrue);
        expect(BootstrapConfig.fallback().mapTileUrl, AppEnv.mapTileUrl);

        // 2. Sign in -> persists atomic session in TokenVault
        const signedInUser = AuthUserSummary(
          id: 'user-uuid-42',
          displayName: 'Anjali Nair',
          phoneVerified: true,
        );
        await container1
            .read(authStateProvider.notifier)
            .setAuthenticatedSession(
              tokens: const AuthTokens(
                accessToken: 'expired_access_0',
                refreshToken: 'valid_refresh_1',
              ),
              user: signedInUser,
            );

        expect(container1.read(isAuthenticatedProvider), isTrue);
        expect(
          await container1.read(tokenVaultProvider).readUserId(),
          'user-uuid-42',
        );

        // 3. Simulated cold restart with expired access token -> rotates token via
        // QueuedTokenRefreshInterceptor & restores profile from GET /v1/me
        final container2 = buildContainer();
        addTearDown(container2.dispose);

        final restored =
            await container2.read(authStateProvider.notifier).restoreSession();
        expect(restored, isA<AuthAuthenticated>());
        final authed = restored as AuthAuthenticated;
        expect(authed.user.id, 'user-uuid-42');
        expect(authed.user.phoneVerified, isTrue);
        expect(authed.user.emailVerified, isFalse);
        expect(authed.user.preferredLang, 'ml');
        expect(authed.user.quotas.activeListingsUsed, 3);
        expect(
          await container2.read(tokenVaultProvider).readAccessToken(),
          'rotated_access_2',
        );

        // 4. Refresh rejection (401) -> wipes TokenVault & transitions to AuthGuest
        shouldFailRefresh = true;
        await container2.read(tokenVaultProvider).saveTokens(
              const AuthTokens(
                accessToken: 'stale_access_99',
                refreshToken: 'revoked_refresh_99',
              ),
            );
        final afterExpired =
            await container2.read(authStateProvider.notifier).refreshProfile();
        expect(afterExpired, isNull);
        expect(
          container2.read(authStateProvider),
          const AuthGuest(expiredReason: SessionExpiredReason.refreshRejected),
        );
        expect(
          await container2.read(tokenVaultProvider).readAccessToken(),
          isNull,
        );
        expect(
          await container2.read(tokenVaultProvider).readRefreshToken(),
          isNull,
        );

        // 5. Re-authenticate then explicit logout() -> calls POST /v1/auth/logout & wipes vault
        await container2
            .read(authStateProvider.notifier)
            .setAuthenticatedSession(
              tokens: const AuthTokens(
                accessToken: 'valid_access_1',
                refreshToken: 'valid_refresh_logout',
              ),
              user: signedInUser,
            );
        await container2.read(authStateProvider.notifier).logout();
        expect(logoutCallCount, 1);
        expect(container2.read(authStateProvider), const AuthGuest());
        expect(secureStore.snapshot, isEmpty);
      },
    );
  });

  group('P0-APP-05: Shell Chrome Widgets (Mode Switching, en/ml & 2.0x Scale)',
      () {
    testWidgets(
      'tapping ModeTopBar opens ModeSelectorSheet; tapping real_estate switches active mode & morphs theme color to #059669',
      (tester) async {
        SharedPreferences.setMockInitialValues(<String, Object>{});
        final prefs = await SharedPreferences.getInstance();

        final container = ProviderContainer(
          overrides: <Override>[
            prefsProvider.overrideWithValue(prefs),
            diskJsonCacheProvider.overrideWithValue(DiskJsonCache.inMemory()),
            modeConfigAutoRevalidateProvider.overrideWithValue(false),
          ],
        );
        addTearDown(container.dispose);

        await tester.pumpWidget(
          UncontrolledProviderScope(
            container: container,
            child: const _ShellChromeTestHarness(),
          ),
        );
        await tester.pumpAndSettle();

        // Initial mode is 'all' (#4F46E5)
        expect(container.read(activeModeProvider), SellOxModeKey.all);
        expect(find.text('All Items'), findsOneWidget);

        final initialProbe = tester.widget<Container>(
          find.byKey(const ValueKey<String>('active_theme_probe')),
        );
        expect(initialProbe.color, const Color(0xFF4F46E5));

        // Verify >= 48x48dp touch targets on ModeTopBar & SxBottomNav
        final pillSize = tester.getSize(find.byKey(ModeTopBar.modePillKey));
        expect(pillSize.width, greaterThanOrEqualTo(48));
        expect(pillSize.height, greaterThanOrEqualTo(48));

        for (var i = 0; i < 5; i++) {
          final tabSize = tester.getSize(find.byKey(SxBottomNav.tabKeyFor(i)));
          expect(tabSize.width, greaterThanOrEqualTo(48));
          expect(tabSize.height, greaterThanOrEqualTo(48));
        }

        // Tap ModeTopBar pill to open ModeSelectorSheet
        await tester.tap(find.byKey(ModeTopBar.modePillKey));
        await tester.pumpAndSettle();

        expect(find.text('Choose Marketplace Mode'), findsOneWidget);
        expect(find.text('Coming Soon'), findsOneWidget);
        expect(
          find.byKey(ModeSelectorSheet.activeCheckKeyFor('all')),
          findsOneWidget,
        );

        // Tap 'real_estate' tile
        await tester.tap(
          find.byKey(ModeSelectorSheet.tileKeyFor('real_estate')),
        );
        await tester.pumpAndSettle();

        // Active mode switched to realEstate & theme primary morphed to #059669
        expect(container.read(activeModeProvider), SellOxModeKey.realEstate);
        expect(find.text('Real Estate'), findsOneWidget);

        final morphedTheme = container
            .read(lightModeThemeProvider)
            .extension<SellOxModeThemeExtension>()!;
        expect(morphedTheme.primary, const Color(0xFF059669));
        expect(morphedTheme.ctaBg, const Color(0xFF047857));

        final morphedProbe = tester.widget<Container>(
          find.byKey(const ValueKey<String>('active_theme_probe')),
        );
        expect(morphedProbe.color, const Color(0xFF059669));
      },
    );

    for (final langCode in <String>['en', 'ml']) {
      testWidgets(
        'renders ModeTopBar, ModeSelectorSheet, SxBottomNav, and SxOfflineBanner in "$langCode" at 2.0x text scale with zero overflow',
        (tester) async {
          // Use a compact 360x800 mobile viewport to stress-test 2.0x text scaling
          tester.view.physicalSize = const Size(360, 800);
          tester.view.devicePixelRatio = 1.0;
          addTearDown(() {
            tester.view.resetPhysicalSize();
            tester.view.resetDevicePixelRatio();
          });

          SharedPreferences.setMockInitialValues(<String, Object>{
            SellOxPrefKeys.activeMode: 'gadgets',
          });
          final prefs = await SharedPreferences.getInstance();

          final container = ProviderContainer(
            overrides: <Override>[
              prefsProvider.overrideWithValue(prefs),
              diskJsonCacheProvider.overrideWithValue(DiskJsonCache.inMemory()),
              modeConfigAutoRevalidateProvider.overrideWithValue(false),
              initialLocaleProvider.overrideWithValue(Locale(langCode)),
            ],
          );
          addTearDown(container.dispose);

          await tester.pumpWidget(
            UncontrolledProviderScope(
              container: container,
              child: const _ShellChromeTestHarness(
                textScale: 2.0,
                dealsUnreadCount: 12,
                pendingAgentActionsCount: 2,
                showOfflineBanner: true,
              ),
            ),
          );
          await tester.pumpAndSettle();
          expect(tester.takeException(), isNull);

          // Verify localized shell labels
          if (langCode == 'ml') {
            expect(find.text('മൊബൈൽ & ഗാഡ്ജറ്റുകൾ'), findsOneWidget);
            expect(find.text('മാപ്പ്'), findsOneWidget);
            expect(find.text('വിൽക്കുക'), findsOneWidget);
          } else {
            expect(find.text('Mobiles & Gadgets'), findsOneWidget);
            expect(find.text('Explore'), findsOneWidget);
            expect(find.text('Sell'), findsOneWidget);
          }

          // Open ModeSelectorSheet at 2.0x text scale and verify zero overflow
          await tester.tap(find.byKey(ModeTopBar.modePillKey));
          await tester.pumpAndSettle();
          expect(tester.takeException(), isNull);

          expect(
            find.text(
              langCode == 'ml'
                  ? 'വിപണി വിഭാഗം തിരഞ്ഞെടുക്കുക'
                  : 'Choose Marketplace Mode',
            ),
            findsOneWidget,
          );
          expect(
            find.byKey(ModeSelectorSheet.tileKeyFor('real_estate')),
            findsOneWidget,
          );

          // Select real_estate in 2.0x mode and verify morph & zero overflow
          await tester.tap(
            find.byKey(ModeSelectorSheet.tileKeyFor('real_estate')),
          );
          await tester.pumpAndSettle();
          expect(tester.takeException(), isNull);
          expect(container.read(activeModeProvider), SellOxModeKey.realEstate);
        },
      );
    }
  });
}
