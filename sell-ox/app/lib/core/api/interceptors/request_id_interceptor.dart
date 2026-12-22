import 'package:dio/dio.dart';
import 'package:uuid/uuid.dart';

/// Interceptor #1: Attaches a unique `X-Request-Id` (`req_<uuidV4>`) to every
/// outgoing API request, preserving the existing ID across retries (`00 §8`, `07 §5.2`).
class RequestIdInterceptor extends Interceptor {
  RequestIdInterceptor({
    String Function()? generateId,
  }) : _generateId = generateId ?? _defaultGenerateId;

  static const Uuid _uuid = Uuid();

  static String _defaultGenerateId() => 'req_${_uuid.v4()}';

  final String Function() _generateId;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    final existingHeader = _findExistingHeader(options.headers);
    final existingExtra = options.extra['requestId'];

    final String requestId;
    if (existingHeader != null && existingHeader.isNotEmpty) {
      requestId = existingHeader;
    } else if (existingExtra is String && existingExtra.isNotEmpty) {
      requestId = existingExtra;
    } else {
      requestId = _generateId();
    }

    options.extra['requestId'] = requestId;
    options.headers['X-Request-Id'] = requestId;
    handler.next(options);
  }

  static String? _findExistingHeader(Map<String, Object?> headers) {
    for (final entry in headers.entries) {
      if (entry.key.toLowerCase() == 'x-request-id') {
        final value = entry.value?.toString().trim();
        if (value != null && value.isNotEmpty) {
          return value;
        }
      }
    }
    return null;
  }
}

