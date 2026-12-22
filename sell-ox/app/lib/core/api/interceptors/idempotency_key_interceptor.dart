import 'package:dio/dio.dart';
import 'package:uuid/uuid.dart';

/// Interceptor #5: Attaches an `Idempotency-Key` UUID v4 header on mutating
/// HTTP methods (`POST`, `PATCH`, `PUT`, `DELETE`) and preserves any existing
/// key verbatim across 401 refresh replays and transient retries (`00 §8`, `04 §1.3`, `07 §5.2`).
class IdempotencyKeyInterceptor extends Interceptor {
  IdempotencyKeyInterceptor({
    String Function()? generateKey,
  }) : _generateKey = generateKey ?? _uuid.v4;

  static const Uuid _uuid = Uuid();
  static const Set<String> _mutatingMethods = <String>{
    'POST',
    'PATCH',
    'PUT',
    'DELETE',
  };

  final String Function() _generateKey;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    if (options.extra['skipIdempotencyKey'] == true) {
      handler.next(options);
      return;
    }

    final method = options.method.trim().toUpperCase();
    if (!_mutatingMethods.contains(method)) {
      handler.next(options);
      return;
    }

    final existingHeader = _findExistingHeader(options.headers);
    final existingExtra = options.extra['idempotencyKey'];

    final String idempotencyKey;
    if (existingHeader != null && existingHeader.isNotEmpty) {
      idempotencyKey = existingHeader;
    } else if (existingExtra is String && existingExtra.trim().isNotEmpty) {
      idempotencyKey = existingExtra.trim();
    } else {
      idempotencyKey = _generateKey();
    }

    options.extra['idempotencyKey'] = idempotencyKey;
    options.headers['Idempotency-Key'] = idempotencyKey;
    handler.next(options);
  }

  static String? _findExistingHeader(Map<String, Object?> headers) {
    for (final entry in headers.entries) {
      if (entry.key.toLowerCase() == 'idempotency-key') {
        final value = entry.value?.toString().trim();
        if (value != null && value.isNotEmpty) {
          return value;
        }
      }
    }
    return null;
  }
}

