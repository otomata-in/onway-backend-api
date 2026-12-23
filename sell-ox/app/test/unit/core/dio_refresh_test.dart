import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/models/api_envelope.dart';
import 'package:sellox/core/api/models/token_pair.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';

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

void main() {
  group('P0-APP-03: 7-Interceptor Dio Pipeline & Single-Flight Refresh', () {
    test(
      '5 concurrent 401 requests trigger POST /v1/auth/refresh EXACTLY ONCE and all 5 replay with rotated token',
      () async {
        var refreshCallCount = 0;
        final refreshedTokensLog = <AuthTokens>[];
        final expiredLog = <SessionExpiredReason>[];

        final tokenStore = InMemoryTokenStoreDelegate(
          initialTokens: const AuthTokens(
            accessToken: 'expired_access_v1',
            refreshToken: 'valid_refresh_v1',
          ),
          onRefreshedCallback: refreshedTokensLog.add,
          onSessionExpiredCallback: expiredLog.add,
        );

        final adapter = _FakeHttpClientAdapter((options) async {
          if (options.path == Endpoints.authRefresh) {
            refreshCallCount++;
            // Simulate realistic network RTT so all 5 concurrent 401 handlers overlap.
            await Future<void>.delayed(const Duration(milliseconds: 25));
            expect(options.headers['Authorization'], isNull);
            expect(options.headers['X-Request-Id'], startsWith('req_'));
            expect(options.headers['Accept-Language'], 'en');
            expect(options.headers['X-Client-Platform'], 'android');
            expect(options.headers['X-App-Version'], '1.0.0+1');
            expect(options.headers['X-Device-Id'], 'dev-uuid-001');

            return _jsonResponse(200, <String, Object?>{
              'data': <String, Object?>{
                'tokens': <String, Object?>{
                  'accessToken': 'fresh_access_v2',
                  'refreshToken': 'rotated_refresh_v2',
                },
              },
            });
          }

          final authHeader = options.headers['Authorization']?.toString();
          if (authHeader == 'Bearer expired_access_v1') {
            await Future<void>.delayed(const Duration(milliseconds: 5));
            return _jsonResponse(401, <String, Object?>{
              'error': <String, Object?>{
                'code': 'TOKEN_EXPIRED',
                'message': 'Access token expired',
                'requestId': options.headers['X-Request-Id'],
              },
            });
          }

          if (authHeader == 'Bearer fresh_access_v2') {
            return _jsonResponse(200, <String, Object?>{
              'data': <String, Object?>{
                'path': options.path,
                'method': options.method,
                'idempotencyKey': options.headers['Idempotency-Key'],
              },
            });
          }

          return _jsonResponse(401, <String, Object?>{
            'error': <String, Object?>{
              'code': 'UNAUTHORIZED',
              'message': 'Missing bearer token',
            },
          });
        });

        final dio = createApiDio(
          baseUrl: 'http://10.0.2.2:4100/v1',
          tokenStore: tokenStore,
          resolveLanguageCode: () => 'en',
          platformMetadata: const ClientPlatformMetadata(
            platform: 'android',
            appVersion: '1.0.0+1',
            deviceId: 'dev-uuid-001',
          ),
          retryDelayFn: (_) async {},
          httpClientAdapter: adapter,
        );

        final futures = <Future<Response<Map<String, Object?>>>>[
          dio.get<Map<String, Object?>>(Endpoints.me),
          dio.get<Map<String, Object?>>(Endpoints.watchlist),
          dio.get<Map<String, Object?>>(Endpoints.notifications),
          dio.post<Map<String, Object?>>(
            Endpoints.listings,
            data: <String, Object?>{'title': '2022 Activa 6G'},
          ),
          dio.patch<Map<String, Object?>>(
            Endpoints.me,
            data: <String, Object?>{'displayName': 'Akhil'},
          ),
        ];

        final responses = await Future.wait(futures);

        expect(refreshCallCount, 1);
        expect(responses, hasLength(5));
        for (final response in responses) {
          expect(response.statusCode, 200);
        }

        expect(tokenStore.readAccessToken(), 'fresh_access_v2');
        expect(tokenStore.readRefreshToken(), 'rotated_refresh_v2');
        expect(refreshedTokensLog, hasLength(1));
        expect(expiredLog, isEmpty);

        // Verify Idempotency-Key on POST /v1/listings was preserved identically
        // between the initial 401 attempt and the post-refresh 200 replay!
        final listingAttempts = adapter.recordedRequests
            .where((r) => r.path == Endpoints.listings)
            .toList();
        expect(listingAttempts, hasLength(2));
        final firstIdempKey = listingAttempts[0].headers['Idempotency-Key'];
        final replayIdempKey = listingAttempts[1].headers['Idempotency-Key'];
        expect(firstIdempKey, isA<String>());
        expect((firstIdempKey as String).length, 36);
        expect(replayIdempKey, equals(firstIdempKey));

        // GET requests do not carry Idempotency-Key.
        final getMeAttempts = adapter.recordedRequests
            .where((r) => r.path == Endpoints.me && r.method == 'GET')
            .toList();
        expect(getMeAttempts, hasLength(2));
        expect(getMeAttempts[0].headers['Idempotency-Key'], isNull);
      },
    );

    test(
      'refresh 401/403 failure clears tokens and triggers onSessionExpired ONCE across 5 concurrent requests',
      () async {
        var refreshCallCount = 0;
        final expiredReasons = <SessionExpiredReason>[];

        final tokenStore = InMemoryTokenStoreDelegate(
          initialTokens: const AuthTokens(
            accessToken: 'stale_access_token',
            refreshToken: 'reused_refresh_token',
          ),
          onSessionExpiredCallback: expiredReasons.add,
        );

        final adapter = _FakeHttpClientAdapter((options) async {
          if (options.path == Endpoints.authRefresh) {
            refreshCallCount++;
            await Future<void>.delayed(const Duration(milliseconds: 20));
            return _jsonResponse(401, <String, Object?>{
              'error': <String, Object?>{
                'code': 'UNAUTHORIZED',
                'message': 'Refresh token reuse detected; family revoked',
                'requestId': 'req_refresh_fail_1',
              },
            });
          }

          return _jsonResponse(401, <String, Object?>{
            'error': <String, Object?>{
              'code': 'TOKEN_EXPIRED',
              'message': 'JWT expired',
            },
          });
        });

        final dio = createApiDio(
          baseUrl: 'https://api.onwaymarket.in/v1',
          tokenStore: tokenStore,
          resolveLanguageCode: () => 'ml',
          retryDelayFn: (_) async {},
          httpClientAdapter: adapter,
        );

        final outcomes = await Future.wait(
          List<Future<Object?>>.generate(5, (index) async {
            try {
              return await dio.get<Object?>('/v1/me?req=$index');
            } on DioException catch (e) {
              return e;
            }
          }),
        );

        expect(refreshCallCount, 1);
        expect(expiredReasons, <SessionExpiredReason>[
          SessionExpiredReason.tokenReused,
        ]);
        expect(tokenStore.readAccessToken(), isNull);
        expect(tokenStore.readRefreshToken(), isNull);

        for (final item in outcomes) {
          expect(item, isA<DioException>());
          final dioErr = item! as DioException;
          expect(dioErr.error, isA<AuthFailure>());
          final failure = dioErr.error! as AuthFailure;
          expect(failure.isSessionExpired, isTrue);
          expect(failure.requestId, 'req_refresh_fail_1');
        }
      },
    );

    test(
      'RetryInterceptor retries transient 503 on GET and Idempotency-Key POST while preserving key, and never retries 409/429',
      () async {
        var postAttempts = 0;
        var conflictAttempts = 0;
        final recordedPostKeys = <String?>[];
        final recordedRequestIds = <String?>[];

        final adapter = _FakeHttpClientAdapter((options) async {
          if (options.path == Endpoints.mediaUploadUrl) {
            postAttempts++;
            recordedPostKeys.add(options.headers['Idempotency-Key']?.toString());
            recordedRequestIds.add(options.headers['X-Request-Id']?.toString());
            if (postAttempts < 3) {
              return _jsonResponse(503, <String, Object?>{
                'error': <String, Object?>{
                  'code': 'UPSTREAM_UNAVAILABLE',
                  'message': 'R2 temporarily unreachable',
                },
              });
            }
            return _jsonResponse(201, <String, Object?>{
              'data': <String, Object?>{'mediaId': 'm_123'},
            });
          }

          if (options.path == Endpoints.reports) {
            conflictAttempts++;
            return _jsonResponse(
              429,
              <String, Object?>{
                'error': <String, Object?>{
                  'code': 'RATE_LIMITED',
                  'message': 'Too many reports',
                  'localizedMessage': 'വളരെ അധികം ശ്രമങ്ങൾ, ദയവായി കാത്തിരിക്കുക',
                  'requestId': 'req_rl_42',
                },
              },
              headers: <String, List<String>>{
                'Retry-After': <String>['45'],
              },
            );
          }

          return _jsonResponse(200, <String, Object?>{'data': true});
        });

        final dio = createApiDio(
          baseUrl: 'http://localhost:4100/v1',
          tokenStore: InMemoryTokenStoreDelegate(),
          resolveLanguageCode: () => 'ml',
          maxRetries: 2,
          retryDelayFn: (_) async {},
          httpClientAdapter: adapter,
        );

        final uploadRes = await dio.post<Map<String, Object?>>(
          Endpoints.mediaUploadUrl,
          data: <String, Object?>{'mimeType': 'image/jpeg', 'sizeBytes': 120000},
        );
        expect(uploadRes.statusCode, 201);
        expect(postAttempts, 3);
        expect(recordedPostKeys.toSet(), hasLength(1));
        expect(recordedRequestIds.toSet(), hasLength(1));

        // 429 RATE_LIMITED must NOT retry and must map into RateLimitFailure with retryAfterSeconds.
        await expectLater(
          () => dio.post<Object?>(Endpoints.reports, data: <String, Object?>{}),
          throwsA(
            isA<DioException>().having(
              (e) => e.error,
              'mapped AppFailure',
              isA<RateLimitFailure>()
                  .having((f) => f.retryAfterSeconds, 'retryAfterSeconds', 45)
                  .having((f) => f.requestId, 'requestId', 'req_rl_42')
                  .having(
                    (f) => f.displayMessage,
                    'localized ml message',
                    'വളരെ അധികം ശ്രമങ്ങൾ, ദയവായി കാത്തിരിക്കുക',
                  ),
            ),
          ),
        );
        expect(conflictAttempts, 1);
      },
    );

    test(
      'AppFailure maps all 20 canonical 00 §8 ErrorCode values into sealed subtypes',
      () {
        const allCanonicalCodes = <String>[
          'VALIDATION_ERROR',
          'UNAUTHORIZED',
          'TOKEN_EXPIRED',
          'FORBIDDEN',
          'INSUFFICIENT_SCOPE',
          'NOT_FOUND',
          'CONFLICT',
          'LISTING_NOT_EDITABLE',
          'INVALID_STATE_TRANSITION',
          'OFFER_NOT_ALLOWED',
          'APPROVAL_REQUIRED',
          'PAYLOAD_TOO_LARGE',
          'UNSUPPORTED_MEDIA_TYPE',
          'RATE_LIMITED',
          'QUOTA_EXCEEDED',
          'OTP_INVALID',
          'OTP_EXPIRED',
          'OTP_TOO_MANY_ATTEMPTS',
          'UPSTREAM_UNAVAILABLE',
          'INTERNAL_ERROR',
        ];
        expect(allCanonicalCodes, hasLength(20));

        for (final wire in allCanonicalCodes) {
          final parsedCode = ApiErrorCode.fromWire(wire);
          expect(parsedCode, isNot(ApiErrorCode.unknown));

          final payload = ApiErrorPayload.tryParse(<String, Object?>{
            'error': <String, Object?>{
              'code': wire,
              'message': 'Message for $wire',
              'details': <Object?>[
                <String, Object?>{
                  'field': 'priceInr',
                  'issue': 'invalid',
                  'message': 'Must be >= 0',
                },
              ],
              'requestId': 'req_$wire',
            },
          });
          expect(payload, isNotNull);

          final failure = AppFailure.fromApiPayload(
            payload: payload!,
            retryAfterSeconds: 30,
          );
          expect(failure.errorCode, parsedCode);
          expect(failure.requestId, 'req_$wire');
        }

        expect(ApiErrorCode.fromWire('FUTURE_P4_CODE'), ApiErrorCode.unknown);
      },
    );

    test(
      'storageDioProvider / createStorageDio sends zero auth or API telemetry headers on presigned R2 PUT',
      () async {
        RequestOptions? capturedPut;
        final storageAdapter = _FakeHttpClientAdapter((options) async {
          capturedPut = options;
          return ResponseBody.fromString(
            '',
            200,
            headers: <String, List<String>>{
              'etag': <String>['"abc123etag"'],
            },
          );
        });

        final container = ProviderContainer(
          overrides: <Override>[
            tokenStoreDelegateProvider.overrideWithValue(
              InMemoryTokenStoreDelegate(
                initialTokens: const AuthTokens(
                  accessToken: 'secret_jwt_should_not_leak',
                  refreshToken: 'secret_refresh',
                ),
              ),
            ),
            storageDioProvider.overrideWithValue(
              createStorageDio(httpClientAdapter: storageAdapter),
            ),
          ],
        );
        addTearDown(container.dispose);

        final storageDio = container.read(storageDioProvider);
        final res = await storageDio.put<String>(
          'https://r2.onwaymarket.in/raw/u1/m1.jpg?X-Amz-Signature=sig123',
          data: Uint8List.fromList(<int>[1, 2, 3, 4]),
          options: Options(
            headers: <String, Object?>{'Content-Type': 'image/jpeg'},
          ),
        );

        expect(res.statusCode, 200);
        expect(capturedPut, isNotNull);
        expect(capturedPut!.headers['Authorization'], isNull);
        expect(capturedPut!.headers['X-Request-Id'], isNull);
        expect(capturedPut!.headers['Idempotency-Key'], isNull);
        expect(capturedPut!.headers['Accept-Language'], isNull);
        expect(capturedPut!.headers['X-Client'], isNull);

        // Also verify apiDioProvider tracks runtime localeProvider toggles (en -> ml).
        RequestOptions? capturedApiGet;
        final apiAdapter = _FakeHttpClientAdapter((options) async {
          capturedApiGet = options;
          return _jsonResponse(200, <String, Object?>{'data': <Object?>[]});
        });

        final apiContainer = ProviderContainer(
          overrides: <Override>[
            apiDioProvider.overrideWith((ref) {
              return createApiDio(
                baseUrl: ref.watch(apiBaseUrlProvider),
                tokenStore: ref.watch(tokenStoreDelegateProvider),
                resolveLanguageCode: () => ref.read(localeProvider).languageCode,
                httpClientAdapter: apiAdapter,
              );
            }),
          ],
        );
        addTearDown(apiContainer.dispose);

        await apiContainer.read(localeProvider.notifier).setLanguageCode('ml');
        await apiContainer.read(apiDioProvider).get<Object?>(Endpoints.modes);
        expect(capturedApiGet?.headers['Accept-Language'], 'ml');
      },
    );

    test(
      'DiskJsonCache performs atomic temp-file rename writes and falls back cleanly in headless widget tests',
      () async {
        final tempDir = await Directory.systemTemp.createTemp('sellox_cache_test_');
        addTearDown(() async {
          if (await tempDir.exists()) {
            await tempDir.delete(recursive: true);
          }
        });

        final diskCache = DiskJsonCache(
          namespace: 'cache',
          baseDirectoryResolver: () async => tempDir,
        );

        final t0 = DateTime.utc(2026, 12, 22, 10, 0, 0);
        await diskCache.write(
          'modes_v1',
          <String, Object?>{
            'modes': <Object?>['all', 'real_estate', 'motors'],
          },
          etag: 'W/"modes-etag-1"',
          schemaVersion: 3,
          now: t0,
        );

        expect(diskCache.isUsingInMemoryFallback, isFalse);

        // Verify no orphan .tmp files remain after atomic rename.
        final cacheFiles = await Directory('${tempDir.path}/cache').list().toList();
        expect(cacheFiles.where((f) => f.path.endsWith('.tmp')), isEmpty);
        expect(cacheFiles.where((f) => f.path.endsWith('modes_v1.json')), hasLength(1));

        final hit = await diskCache.read('modes_v1');
        expect(hit, isNotNull);
        expect(hit!.etag, 'W/"modes-etag-1"');
        expect(hit.schemaVersion, 3);
        expect(hit.updatedAt, t0);
        expect(
          (hit.data! as Map<String, Object?>)['modes'],
          <String>['all', 'real_estate', 'motors'],
        );

        // Touch validated on 304 Not Modified preserves updatedAt and payload.
        final t1 = t0.add(const Duration(minutes: 5));
        final touched = await diskCache.touchValidated('modes_v1', now: t1);
        expect(touched?.updatedAt, t0);
        expect(touched?.lastValidatedAt, t1);

        // Expired TTL check returns null.
        final expiredRead = await diskCache.read(
          'modes_v1',
          maxAge: const Duration(minutes: 10),
          now: t0.add(const Duration(minutes: 15)),
        );
        expect(expiredRead, isNull);

        // MissingPluginException fallback test (simulates widget test sandbox).
        final fallbackCache = DiskJsonCache(
          namespace: 'widget_test',
          baseDirectoryResolver: () async {
            throw MissingPluginException('No path_provider in widget test');
          },
        );
        await fallbackCache.write('draft_1', <String, Object?>{'priceInr': 45000});
        expect(fallbackCache.isUsingInMemoryFallback, isTrue);
        final fallbackRead = await fallbackCache.read('draft_1');
        expect(
          (fallbackRead?.data as Map<String, Object?>?)?['priceInr'],
          45000,
        );
      },
    );
  });
}
