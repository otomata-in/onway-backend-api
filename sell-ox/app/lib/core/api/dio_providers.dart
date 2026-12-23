import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/interceptors/api_error_mapper_interceptor.dart';
import 'package:sellox/core/api/interceptors/auth_bearer_interceptor.dart';
import 'package:sellox/core/api/interceptors/idempotency_key_interceptor.dart';
import 'package:sellox/core/api/interceptors/locale_and_platform_interceptor.dart';
import 'package:sellox/core/api/interceptors/queued_token_refresh_interceptor.dart';
import 'package:sellox/core/api/interceptors/request_id_interceptor.dart';
import 'package:sellox/core/api/interceptors/retry_interceptor.dart';
import 'package:sellox/core/api/models/token_pair.dart';
import 'package:sellox/core/config/app_env.dart';
import 'package:sellox/core/l10n/locale_provider.dart';

/// Client runtime metadata injected into `LocaleAndPlatformInterceptor` (`04 §1.3`).
class ClientPlatformMetadata {
  const ClientPlatformMetadata({
    required this.platform,
    this.appVersion = '1.0.0+1',
    this.deviceId,
  });

  factory ClientPlatformMetadata.detectDefault() {
    if (kIsWeb) {
      return const ClientPlatformMetadata(platform: 'web');
    }
    final platformName = switch (defaultTargetPlatform) {
      TargetPlatform.android => 'android',
      TargetPlatform.iOS => 'ios',
      TargetPlatform.macOS => 'macos',
      TargetPlatform.linux => 'linux',
      TargetPlatform.windows => 'windows',
      TargetPlatform.fuchsia => 'android',
    };
    return ClientPlatformMetadata(platform: platformName);
  }

  final String platform;
  final String appVersion;
  final String? deviceId;
}

/// Overridable platform/version/device metadata provider.
final clientPlatformMetadataProvider = Provider<ClientPlatformMetadata>((ref) {
  return ClientPlatformMetadata.detectDefault();
});

/// Overridable [TokenStoreDelegate] hook (`W2` `TokenVault` overrides this in
/// `ProviderScope` / `auth_state_provider.dart`).
final tokenStoreDelegateProvider = Provider<TokenStoreDelegate>((ref) {
  return InMemoryTokenStoreDelegate();
});

/// Origin-normalized API base URL (e.g. `http://10.0.2.2:4100` or `https://api.onwaymarket.in`)
/// so both `/health`, `/readyz`, and `/v1/*` routes resolve cleanly (`00 §7`, `00 §13`).
final apiBaseUrlProvider = Provider<String>((ref) {
  return Endpoints.normalizeBaseUrl(AppEnv.apiBaseUrl);
});

/// Assembles the canonical 7-interceptor Sell-Ox API [Dio] client in exact
/// registration order (`07 §5.2`):
/// 1. [RequestIdInterceptor]
/// 2. [LocaleAndPlatformInterceptor]
/// 3. [AuthBearerInterceptor]
/// 4. [QueuedTokenRefreshInterceptor]
/// 5. [IdempotencyKeyInterceptor]
/// 6. [ApiErrorMapperInterceptor]
/// 7. [RetryInterceptor]
Dio createApiDio({
  required String baseUrl,
  required TokenStoreDelegate tokenStore,
  required String Function() resolveLanguageCode,
  ClientPlatformMetadata? platformMetadata,
  FutureOr<String?> Function()? resolveDeviceId,
  int maxRetries = 2,
  Duration retryBaseDelay = const Duration(milliseconds: 400),
  Future<void> Function(Duration duration)? retryDelayFn,
  HttpClientAdapter? httpClientAdapter,
}) {
  final meta = platformMetadata ?? ClientPlatformMetadata.detectDefault();
  final dio = Dio(
    BaseOptions(
      baseUrl: Endpoints.normalizeBaseUrl(baseUrl),
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 20),
      sendTimeout: const Duration(seconds: 30),
      contentType: 'application/json; charset=utf-8',
      responseType: ResponseType.json,
      headers: <String, Object?>{
        Headers.acceptHeader: 'application/json',
      },
    ),
  );

  if (httpClientAdapter != null) {
    dio.httpClientAdapter = httpClientAdapter;
  }

  dio.interceptors.addAll(<Interceptor>[
    RequestIdInterceptor(),
    LocaleAndPlatformInterceptor(
      resolveLanguageCode: resolveLanguageCode,
      resolvePlatform: () => meta.platform,
      appVersion: meta.appVersion,
      resolveDeviceId: resolveDeviceId ?? () => meta.deviceId,
    ),
    AuthBearerInterceptor(tokenStore: tokenStore),
    QueuedTokenRefreshInterceptor(dio: dio, tokenStore: tokenStore),
    IdempotencyKeyInterceptor(),
    const ApiErrorMapperInterceptor(),
    RetryInterceptor(
      dio: dio,
      maxRetries: maxRetries,
      baseDelay: retryBaseDelay,
      delayFn: retryDelayFn,
    ),
  ]);

  return dio;
}

/// Assembles a bare [Dio] client dedicated exclusively to direct S3 / R2 / MinIO
/// presigned `PUT` uploads (`00 D-07`, `07 §5.1`).
///
/// Carries **zero** `Authorization`, `X-Request-Id`, `Accept-Language`, or
/// `Idempotency-Key` interceptors so AWS SigV4 signatures and R2 CORS preflights
/// are never polluted.
Dio createStorageDio({
  HttpClientAdapter? httpClientAdapter,
}) {
  final dio = Dio(
    BaseOptions(
      connectTimeout: const Duration(seconds: 15),
      sendTimeout: const Duration(seconds: 120),
      receiveTimeout: const Duration(seconds: 30),
      responseType: ResponseType.plain,
    ),
  );
  dio.interceptors.clear();
  if (httpClientAdapter != null) {
    dio.httpClientAdapter = httpClientAdapter;
  }
  return dio;
}

/// Keep-alive primary `/v1/*` REST API [Dio] provider (`07 §5.1–5.2`).
final apiDioProvider = Provider<Dio>((ref) {
  final baseUrl = ref.watch(apiBaseUrlProvider);
  final tokenStore = ref.watch(tokenStoreDelegateProvider);
  final platformMeta = ref.watch(clientPlatformMetadataProvider);

  final dio = createApiDio(
    baseUrl: baseUrl,
    tokenStore: tokenStore,
    resolveLanguageCode: () => ref.read(localeProvider).languageCode,
    platformMetadata: platformMeta,
  );

  ref.onDispose(dio.close);
  return dio;
});

/// Keep-alive bare [Dio] provider for direct R2/MinIO presigned `PUT` uploads (`07 §5.1`).
final storageDioProvider = Provider<Dio>((ref) {
  final dio = createStorageDio();
  ref.onDispose(dio.close);
  return dio;
});

