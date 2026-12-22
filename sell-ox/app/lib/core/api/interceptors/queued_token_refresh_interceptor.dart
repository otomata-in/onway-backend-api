import 'dart:async';

import 'package:dio/dio.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/models/api_envelope.dart';
import 'package:sellox/core/api/models/token_pair.dart';

sealed class _RefreshOutcome {
  const _RefreshOutcome();
}

final class _RefreshSucceeded extends _RefreshOutcome {
  const _RefreshSucceeded(this.newAccessToken);
  final String newAccessToken;
}

final class _RefreshSessionExpired extends _RefreshOutcome {
  const _RefreshSessionExpired(this.failure);
  final AuthFailure failure;
}

final class _RefreshNotApplicable extends _RefreshOutcome {
  const _RefreshNotApplicable([this.cause]);
  final DioException? cause;
}

/// Interceptor #4: Single-flight `Completer` mutex on HTTP `401`
/// (`UNAUTHORIZED` / `TOKEN_EXPIRED`) (`00 D-20`, `07 §5.2`).
///
/// Concurrent requests failing with `401` serialize behind a single
/// `POST /v1/auth/refresh` call and replay in parallel with the rotated access
/// token. If refresh returns `401` or `403`, tokens are cleared and
/// [TokenStoreDelegate.onSessionExpired] fires **at most once**.
class QueuedTokenRefreshInterceptor extends Interceptor {
  QueuedTokenRefreshInterceptor({
    required Dio dio,
    required TokenStoreDelegate tokenStore,
  })  : _dio = dio,
        _tokenStore = tokenStore;

  final Dio _dio;
  final TokenStoreDelegate _tokenStore;

  Completer<_RefreshOutcome>? _refreshCompleter;
  String? _lastExpiredAccessToken;
  AuthFailure? _lastExpiredFailure;

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    if (!_shouldAttemptRefresh(err)) {
      handler.next(err);
      return;
    }

    final sentToken = _extractSentBearerToken(err.requestOptions);
    final outcome = await _acquireOrJoinRefresh(
      sentAccessToken: sentToken,
      triggerRequestId: err.requestOptions.extra['requestId']?.toString(),
    );

    switch (outcome) {
      case _RefreshSucceeded(:final newAccessToken):
        try {
          final replayOptions = _buildReplayOptions(
            err.requestOptions,
            newAccessToken,
          );
          final response = await _dio.fetch<dynamic>(replayOptions);
          handler.resolve(response);
        } on DioException catch (replayErr) {
          handler.next(replayErr);
        }
      case _RefreshSessionExpired(:final failure):
        handler.next(err.copyWith(error: failure));
      case _RefreshNotApplicable(:final cause):
        handler.next(cause ?? err);
    }
  }

  /// Acquires or joins the single-flight [Completer] synchronously BEFORE the
  /// first `await` so concurrent microtasks never race into two refreshes.
  Future<_RefreshOutcome> _acquireOrJoinRefresh({
    required String? sentAccessToken,
    required String? triggerRequestId,
  }) async {
    final existing = _refreshCompleter;
    if (existing != null) {
      return existing.future;
    }

    final completer = Completer<_RefreshOutcome>();
    _refreshCompleter = completer;
    try {
      final result = await _executeSingleFlightRefresh(
        sentAccessToken: sentAccessToken,
        triggerRequestId: triggerRequestId,
      );
      completer.complete(result);
      return result;
    } catch (unexpected) {
      final fallback = _RefreshNotApplicable(
        unexpected is DioException ? unexpected : null,
      );
      if (!completer.isCompleted) {
        completer.complete(fallback);
      }
      return fallback;
    } finally {
      _refreshCompleter = null;
    }
  }

  bool _shouldAttemptRefresh(DioException err) {
    if (err.type == DioExceptionType.cancel ||
        err.requestOptions.cancelToken?.isCancelled == true) {
      return false;
    }
    if (err.response?.statusCode != 401) {
      return false;
    }
    final extra = err.requestOptions.extra;
    if (extra['skipRefresh'] == true ||
        extra['skipAuth'] == true ||
        extra['isRetryAfterRefresh'] == true) {
      return false;
    }
    if (_isAuthLifecycleEndpoint(err.requestOptions.path)) {
      return false;
    }

    final payload = ApiErrorPayload.tryParse(err.response?.data);
    if (payload != null) {
      final code = ApiErrorCode.fromWire(payload.code);
      if (code != ApiErrorCode.unauthorized &&
          code != ApiErrorCode.tokenExpired &&
          code != ApiErrorCode.unknown) {
        return false;
      }
    }
    return true;
  }

  static bool _isAuthLifecycleEndpoint(String rawPath) {
    final path = Uri.tryParse(rawPath)?.path ?? rawPath;
    return path.endsWith('/auth/refresh') ||
        path.endsWith('/auth/otp/request') ||
        path.endsWith('/auth/otp/verify') ||
        path.endsWith('/auth/google') ||
        path.endsWith('/auth/logout');
  }

  static String? _extractSentBearerToken(RequestOptions options) {
    final tracked = options.extra['_sentAccessToken'];
    if (tracked is String && tracked.isNotEmpty) {
      return tracked;
    }
    for (final entry in options.headers.entries) {
      if (entry.key.toLowerCase() == 'authorization') {
        final raw = entry.value?.toString().trim() ?? '';
        if (raw.toLowerCase().startsWith('bearer ')) {
          final extracted = raw.substring(7).trim();
          if (extracted.isNotEmpty) {
            return extracted;
          }
        }
      }
    }
    return null;
  }

  Future<_RefreshOutcome> _executeSingleFlightRefresh({
    required String? sentAccessToken,
    required String? triggerRequestId,
  }) async {
    // 1. If a preceding refresh already rotated the token while this request
    //    was in-flight, reuse the newer token immediately without refreshing again.
    final latestAccess = await _tokenStore.readAccessToken();
    if (latestAccess != null &&
        latestAccess.trim().isNotEmpty &&
        sentAccessToken != null &&
        latestAccess.trim() != sentAccessToken) {
      return _RefreshSucceeded(latestAccess.trim());
    }

    // 2. If a preceding refresh already declared this exact access token's
    //    session expired, do not fire refresh or onSessionExpired a second time.
    if (sentAccessToken != null &&
        sentAccessToken == _lastExpiredAccessToken &&
        _lastExpiredFailure != null) {
      return _RefreshSessionExpired(_lastExpiredFailure!);
    }

    final refreshToken = await _tokenStore.readRefreshToken();
    if (refreshToken == null || refreshToken.trim().isEmpty) {
      if (sentAccessToken != null && sentAccessToken.isNotEmpty) {
        final failure = AuthFailure.sessionExpired(requestId: triggerRequestId);
        _lastExpiredAccessToken = sentAccessToken;
        _lastExpiredFailure = failure;
        await _tokenStore.clearTokens();
        await _tokenStore.onSessionExpired(
          SessionExpiredReason.missingRefreshToken,
        );
        return _RefreshSessionExpired(failure);
      }
      return const _RefreshNotApplicable();
    }

    try {
      final response = await _dio.post<Object?>(
        Endpoints.authRefresh,
        data: <String, Object?>{'refreshToken': refreshToken.trim()},
        options: Options(
          extra: <String, Object?>{
            'skipAuth': true,
            'skipRefresh': true,
            'skipIdempotencyKey': true,
            'skipRetry': true,
          },
        ),
      );

      final rawBody = response.data;
      if (rawBody is! Map<Object?, Object?>) {
        throw DioException(
          requestOptions: response.requestOptions,
          response: response,
          message: 'Malformed /v1/auth/refresh response payload.',
        );
      }

      final newTokens = AuthTokens.fromJson(Map<String, Object?>.from(rawBody));
      _lastExpiredAccessToken = null;
      _lastExpiredFailure = null;
      await _tokenStore.saveTokens(newTokens);
      await _tokenStore.onTokenRefreshed(newTokens);
      return _RefreshSucceeded(newTokens.accessToken);
    } on DioException catch (refreshErr) {
      final status = refreshErr.response?.statusCode;
      if (status == 401 || status == 403) {
        final parsed = ApiErrorPayload.tryParse(refreshErr.response?.data);
        final reason = _classifyExpiredReason(status, parsed);
        final failure = AuthFailure.sessionExpired(
          message: parsed?.message ??
              'Your session has expired. Please sign in again.',
          localizedMessage: parsed?.localizedMessage,
          requestId: parsed?.requestId ?? triggerRequestId,
          statusCode: status ?? 401,
        );

        _lastExpiredAccessToken = sentAccessToken;
        _lastExpiredFailure = failure;
        await _tokenStore.clearTokens();
        await _tokenStore.onSessionExpired(reason);
        return _RefreshSessionExpired(failure);
      }

      // Transient network/5xx failure on refresh: preserve tokens and surface error.
      return _RefreshNotApplicable(refreshErr);
    }
  }

  static SessionExpiredReason _classifyExpiredReason(
    int? statusCode,
    ApiErrorPayload? payload,
  ) {
    if (statusCode == 403) {
      return SessionExpiredReason.accountSuspended;
    }
    final combined = '${payload?.code ?? ''} ${payload?.message ?? ''}'.toUpperCase();
    if (combined.contains('REUSE') || combined.contains('REVOKED')) {
      return SessionExpiredReason.tokenReused;
    }
    return SessionExpiredReason.refreshRejected;
  }

  static RequestOptions _buildReplayOptions(
    RequestOptions original,
    String newAccessToken,
  ) {
    final clonedHeaders = Map<String, Object?>.from(original.headers)
      ..removeWhere((key, _) => key.toLowerCase() == 'authorization');
    clonedHeaders['Authorization'] = 'Bearer $newAccessToken';

    final clonedExtra = Map<String, Object?>.from(original.extra);
    clonedExtra['overrideAccessToken'] = newAccessToken;
    clonedExtra['isRetryAfterRefresh'] = true;

    return original.copyWith(
      headers: clonedHeaders,
      extra: clonedExtra,
    );
  }
}
