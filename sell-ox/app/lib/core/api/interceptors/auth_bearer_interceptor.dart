import 'package:dio/dio.dart';
import 'package:sellox/core/api/models/token_pair.dart';

/// Interceptor #3: Attaches `Authorization: Bearer <accessToken>` from
/// [TokenStoreDelegate] unless `options.extra['skipAuth'] == true` (`00 §8`, `07 §5.2`).
class AuthBearerInterceptor extends Interceptor {
  AuthBearerInterceptor({
    required TokenStoreDelegate tokenStore,
  }) : _tokenStore = tokenStore;

  final TokenStoreDelegate _tokenStore;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (options.extra['skipAuth'] == true) {
      options.headers.remove('Authorization');
      options.headers.remove('authorization');
      handler.next(options);
      return;
    }

    final overrideToken = options.extra['overrideAccessToken'];
    final String? token;
    if (overrideToken is String && overrideToken.trim().isNotEmpty) {
      token = overrideToken.trim();
    } else {
      final stored = await _tokenStore.readAccessToken();
      token = (stored != null && stored.trim().isNotEmpty) ? stored.trim() : null;
    }

    if (token != null) {
      options.headers['Authorization'] = 'Bearer $token';
      options.extra['_sentAccessToken'] = token;
    }

    handler.next(options);
  }
}

