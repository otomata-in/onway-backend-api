import 'dart:async';
import 'dart:math' as math;

import 'package:dio/dio.dart';

/// Interceptor #7: Bounded exponential backoff with jitter ONLY on idempotent
/// `GET`/`HEAD` requests or mutating requests carrying an `Idempotency-Key`
/// when hitting transient network timeouts/connection resets or HTTP `502`/`503`/`504`
/// (`07 §5.2`).
///
/// Never retries cancelled requests (`CancelToken`) or `400`/`401`/`403`/`404`/`409`/`429`/`500`.
class RetryInterceptor extends Interceptor {
  RetryInterceptor({
    required Dio dio,
    this.maxRetries = 2,
    this.baseDelay = const Duration(milliseconds: 400),
    this.maxDelay = const Duration(milliseconds: 2400),
    math.Random? random,
    Future<void> Function(Duration duration)? delayFn,
  })  : _dio = dio,
        _random = random ?? math.Random(),
        _delayFn = delayFn ?? Future<void>.delayed;

  static const Set<int> _retryableStatusCodes = <int>{502, 503, 504};

  final Dio _dio;
  final int maxRetries;
  final Duration baseDelay;
  final Duration maxDelay;
  final math.Random _random;
  final Future<void> Function(Duration duration) _delayFn;

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final initialOptions = err.requestOptions;
    if (maxRetries <= 0 ||
        initialOptions.extra['skipRetry'] == true ||
        initialOptions.extra['_managedByOuterRetry'] == true ||
        !_canRetry(err)) {
      handler.next(err);
      return;
    }

    var currentErr = err;
    for (var attempt = 1; attempt <= maxRetries; attempt++) {
      final backoff = _computeBackoff(attempt);
      await _delayFn(backoff);

      if (initialOptions.cancelToken?.isCancelled == true) {
        handler.next(currentErr);
        return;
      }

      final retryExtra = Map<String, Object?>.from(initialOptions.extra)
        ..['retryAttempt'] = attempt
        ..['_managedByOuterRetry'] = true;

      final retryOptions = initialOptions.copyWith(
        headers: Map<String, Object?>.from(initialOptions.headers),
        extra: retryExtra,
      );

      try {
        final response = await _dio.fetch<dynamic>(retryOptions);
        handler.resolve(response);
        return;
      } on DioException catch (nextErr) {
        currentErr = nextErr;
        if (attempt >= maxRetries || !_canRetry(currentErr)) {
          handler.next(currentErr);
          return;
        }
      }
    }

    handler.next(currentErr);
  }

  bool _canRetry(DioException err) {
    final options = err.requestOptions;
    if (err.type == DioExceptionType.cancel ||
        options.cancelToken?.isCancelled == true) {
      return false;
    }

    if (!_isIdempotentOrKeyed(options)) {
      return false;
    }

    switch (err.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
      case DioExceptionType.connectionError:
        return true;
      case DioExceptionType.badResponse:
        final statusCode = err.response?.statusCode;
        return statusCode != null && _retryableStatusCodes.contains(statusCode);
      default:
        return false;
    }
  }

  static bool _isIdempotentOrKeyed(RequestOptions options) {
    final method = options.method.trim().toUpperCase();
    if (method == 'GET' || method == 'HEAD') {
      return true;
    }
    for (final entry in options.headers.entries) {
      if (entry.key.toLowerCase() == 'idempotency-key') {
        final val = entry.value?.toString().trim();
        if (val != null && val.isNotEmpty) {
          return true;
        }
      }
    }
    final extraKey = options.extra['idempotencyKey'];
    return extraKey is String && extraKey.trim().isNotEmpty;
  }

  Duration _computeBackoff(int attempt) {
    // Exponential multiplier (1x, 3x, 9x -> 400ms, 1200ms per 07 §5.2) with ±20% jitter.
    final multiplier = math.pow(3, attempt - 1).toDouble();
    final rawMs = baseDelay.inMilliseconds * multiplier;
    final jitterFactor = 0.8 + (_random.nextDouble() * 0.4);
    final clampedMs = (rawMs * jitterFactor)
        .round()
        .clamp(0, maxDelay.inMilliseconds);
    return Duration(milliseconds: clampedMs);
  }
}
