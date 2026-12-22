import 'dart:async';

import 'package:dio/dio.dart';

/// Interceptor #2: Injects `Accept-Language: en|ml`, `X-Client`,
/// `X-Client-Platform`, `X-App-Version`, and `X-Device-Id` (`00 §8`, `04 §1.3`, `07 §5.2`).
class LocaleAndPlatformInterceptor extends Interceptor {
  LocaleAndPlatformInterceptor({
    required String Function() resolveLanguageCode,
    required String Function() resolvePlatform,
    String appVersion = '1.0.0+1',
    FutureOr<String?> Function()? resolveDeviceId,
  })  : _resolveLanguageCode = resolveLanguageCode,
        _resolvePlatform = resolvePlatform,
        _appVersion = appVersion,
        _semver = appVersion.split('+').first,
        _resolveDeviceId = resolveDeviceId;

  final String Function() _resolveLanguageCode;
  final String Function() _resolvePlatform;
  final String _appVersion;
  final String _semver;
  final FutureOr<String?> Function()? _resolveDeviceId;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    final rawLang = _resolveLanguageCode().trim().toLowerCase();
    final lang = (rawLang == 'ml' || rawLang.startsWith('ml_') || rawLang.startsWith('ml-'))
        ? 'ml'
        : 'en';

    options.headers['Accept-Language'] = lang;
    options.headers['X-Client'] = 'sellox-app/$_semver';
    options.headers['X-Client-Platform'] = _resolvePlatform();
    options.headers['X-App-Version'] = _appVersion;

    final deviceIdResolver = _resolveDeviceId;
    if (deviceIdResolver != null) {
      final deviceId = await deviceIdResolver();
      if (deviceId != null && deviceId.trim().isNotEmpty) {
        options.headers['X-Device-Id'] = deviceId.trim();
      }
    }

    handler.next(options);
  }
}

