import 'package:dio/dio.dart';
import 'package:sellox/core/api/app_failure.dart';

/// Interceptor #6: Maps canonical `{ error: { code, message, localizedMessage, details, requestId } }`
/// payloads, `Retry-After` / `RateLimit-Reset` headers, and transport errors
/// into a sealed [AppFailure] attached to `DioException.error` (`00 §8`, `04 §1.5`, `07 §5.2`).
class ApiErrorMapperInterceptor extends Interceptor {
  const ApiErrorMapperInterceptor();

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    if (err.error is AppFailure) {
      handler.next(err);
      return;
    }
    final mappedFailure = AppFailure.fromDioException(err);
    handler.next(err.copyWith(error: mappedFailure));
  }
}

