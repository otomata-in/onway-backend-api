import 'package:dio/dio.dart';
import 'package:sellox/core/api/models/api_envelope.dart';

/// All 20 canonical Sell-Ox wire `ErrorCode` identifiers from `00 §8` (`04 §1.5`),
/// plus [unknown] for forward-compatible handling of future server error codes.
enum ApiErrorCode {
  validationError('VALIDATION_ERROR'),
  unauthorized('UNAUTHORIZED'),
  tokenExpired('TOKEN_EXPIRED'),
  forbidden('FORBIDDEN'),
  insufficientScope('INSUFFICIENT_SCOPE'),
  notFound('NOT_FOUND'),
  conflict('CONFLICT'),
  listingNotEditable('LISTING_NOT_EDITABLE'),
  invalidStateTransition('INVALID_STATE_TRANSITION'),
  offerNotAllowed('OFFER_NOT_ALLOWED'),
  approvalRequired('APPROVAL_REQUIRED'),
  payloadTooLarge('PAYLOAD_TOO_LARGE'),
  unsupportedMediaType('UNSUPPORTED_MEDIA_TYPE'),
  rateLimited('RATE_LIMITED'),
  quotaExceeded('QUOTA_EXCEEDED'),
  otpInvalid('OTP_INVALID'),
  otpExpired('OTP_EXPIRED'),
  otpTooManyAttempts('OTP_TOO_MANY_ATTEMPTS'),
  upstreamUnavailable('UPSTREAM_UNAVAILABLE'),
  internalError('INTERNAL_ERROR'),
  unknown('UNKNOWN');

  const ApiErrorCode(this.wireCode);

  final String wireCode;

  static ApiErrorCode fromWire(String? rawCode) {
    if (rawCode == null || rawCode.isEmpty) {
      return ApiErrorCode.unknown;
    }
    final normalized = rawCode.trim();
    for (final candidate in ApiErrorCode.values) {
      if (candidate.wireCode == normalized) {
        return candidate;
      }
    }
    return ApiErrorCode.unknown;
  }
}

/// Sealed client failure hierarchy covering all 20 canonical `00 §8` error codes
/// plus transport-level offline, timeout, and cancellation failures (`07 §5.2`).
sealed class AppFailure implements Exception {
  const AppFailure({
    required this.message,
    this.localizedMessage,
    this.errorCode,
    this.rawCode,
    this.statusCode,
    this.requestId,
    this.retryAfterSeconds,
    this.details = const <ApiErrorDetail>[],
  });

  /// Maps a parsed [ApiErrorPayload] + HTTP metadata into the exact typed
  /// [AppFailure] subtype.
  factory AppFailure.fromApiPayload({
    required ApiErrorPayload payload,
    int? statusCode,
    int? retryAfterSeconds,
    String? headerRequestId,
  }) {
    final code = ApiErrorCode.fromWire(payload.code);
    final reqId = payload.requestId ?? headerRequestId;
    return switch (code) {
      ApiErrorCode.validationError => ValidationFailure(
          message: payload.message,
          localizedMessage: payload.localizedMessage,
          statusCode: statusCode ?? 400,
          requestId: reqId,
          details: payload.details,
        ),
      ApiErrorCode.otpInvalid ||
      ApiErrorCode.otpExpired ||
      ApiErrorCode.otpTooManyAttempts =>
        OtpFailure(
          errorCode: code,
          message: payload.message,
          localizedMessage: payload.localizedMessage,
          statusCode:
              statusCode ?? (code == ApiErrorCode.otpTooManyAttempts ? 429 : 400),
          requestId: reqId,
          retryAfterSeconds: retryAfterSeconds,
          details: payload.details,
        ),
      ApiErrorCode.unauthorized || ApiErrorCode.tokenExpired => AuthFailure(
          errorCode: code,
          message: payload.message,
          localizedMessage: payload.localizedMessage,
          statusCode: statusCode ?? 401,
          requestId: reqId,
          details: payload.details,
        ),
      ApiErrorCode.forbidden ||
      ApiErrorCode.insufficientScope =>
        PermissionFailure(
          errorCode: code,
          message: payload.message,
          localizedMessage: payload.localizedMessage,
          statusCode: statusCode ?? 403,
          requestId: reqId,
          details: payload.details,
        ),
      ApiErrorCode.notFound => NotFoundFailure(
          message: payload.message,
          localizedMessage: payload.localizedMessage,
          statusCode: statusCode ?? 404,
          requestId: reqId,
          details: payload.details,
        ),
      ApiErrorCode.conflict ||
      ApiErrorCode.listingNotEditable ||
      ApiErrorCode.invalidStateTransition ||
      ApiErrorCode.offerNotAllowed =>
        ConflictFailure(
          errorCode: code,
          message: payload.message,
          localizedMessage: payload.localizedMessage,
          statusCode: statusCode ?? 409,
          requestId: reqId,
          details: payload.details,
        ),
      ApiErrorCode.approvalRequired => ApprovalRequiredFailure(
          message: payload.message,
          localizedMessage: payload.localizedMessage,
          statusCode: statusCode ?? 202,
          requestId: reqId,
          details: payload.details,
        ),
      ApiErrorCode.payloadTooLarge ||
      ApiErrorCode.unsupportedMediaType =>
        PayloadMediaFailure(
          errorCode: code,
          message: payload.message,
          localizedMessage: payload.localizedMessage,
          statusCode:
              statusCode ?? (code == ApiErrorCode.payloadTooLarge ? 413 : 415),
          requestId: reqId,
          details: payload.details,
        ),
      ApiErrorCode.rateLimited ||
      ApiErrorCode.quotaExceeded =>
        RateLimitFailure(
          errorCode: code,
          message: payload.message,
          localizedMessage: payload.localizedMessage,
          statusCode: statusCode ?? 429,
          requestId: reqId,
          retryAfterSeconds: retryAfterSeconds,
          details: payload.details,
        ),
      ApiErrorCode.upstreamUnavailable ||
      ApiErrorCode.internalError =>
        ServerFailure(
          errorCode: code,
          rawCode: payload.code,
          message: payload.message,
          localizedMessage: payload.localizedMessage,
          statusCode: statusCode ??
              (code == ApiErrorCode.upstreamUnavailable ? 503 : 500),
          requestId: reqId,
          retryAfterSeconds: retryAfterSeconds,
          details: payload.details,
        ),
      ApiErrorCode.unknown => _fromHttpStatusFallback(
          statusCode: statusCode,
          rawCode: payload.code,
          message: payload.message,
          localizedMessage: payload.localizedMessage,
          requestId: reqId,
          retryAfterSeconds: retryAfterSeconds,
          details: payload.details,
        ),
    };
  }

  /// Extracts or constructs a typed [AppFailure] from any [DioException].
  factory AppFailure.fromDioException(DioException exception) {
    final existing = exception.error;
    if (existing is AppFailure) {
      return existing;
    }

    final response = exception.response;
    final headerRequestId = _extractRequestId(exception);
    final retryAfter = _extractRetryAfterSeconds(response?.headers);

    if (exception.type == DioExceptionType.cancel) {
      return CancelledFailure(requestId: headerRequestId);
    }

    if (exception.type == DioExceptionType.connectionTimeout ||
        exception.type == DioExceptionType.sendTimeout ||
        exception.type == DioExceptionType.receiveTimeout) {
      return TimeoutFailure(
        message: exception.message ?? 'Request timed out.',
        requestId: headerRequestId,
      );
    }

    if (response != null) {
      final parsed = ApiErrorPayload.tryParse(response.data);
      if (parsed != null) {
        return AppFailure.fromApiPayload(
          payload: parsed,
          statusCode: response.statusCode,
          retryAfterSeconds: retryAfter,
          headerRequestId: headerRequestId,
        );
      }
      return _fromHttpStatusFallback(
        statusCode: response.statusCode,
        message: exception.message ??
            'HTTP ${response.statusCode ?? 'error'} response received.',
        requestId: headerRequestId,
        retryAfterSeconds: retryAfter,
      );
    }

    if (exception.type == DioExceptionType.connectionError ||
        exception.type == DioExceptionType.unknown) {
      return NetworkFailure(
        message: exception.message ?? 'Unable to reach Sell-Ox servers.',
        isOffline: exception.type == DioExceptionType.connectionError,
        requestId: headerRequestId,
      );
    }

    return ServerFailure(
      errorCode: ApiErrorCode.unknown,
      message: exception.message ?? 'Unexpected request error.',
      requestId: headerRequestId,
    );
  }

  static AppFailure _fromHttpStatusFallback({
    required String message,
    int? statusCode,
    String? rawCode,
    String? localizedMessage,
    String? requestId,
    int? retryAfterSeconds,
    List<ApiErrorDetail> details = const <ApiErrorDetail>[],
  }) {
    return switch (statusCode) {
      400 => ValidationFailure(
          message: message,
          localizedMessage: localizedMessage,
          rawCode: rawCode,
          statusCode: 400,
          requestId: requestId,
          details: details,
        ),
      401 => AuthFailure(
          errorCode: ApiErrorCode.unauthorized,
          rawCode: rawCode,
          message: message,
          localizedMessage: localizedMessage,
          statusCode: 401,
          requestId: requestId,
          details: details,
        ),
      403 => PermissionFailure(
          errorCode: ApiErrorCode.forbidden,
          rawCode: rawCode,
          message: message,
          localizedMessage: localizedMessage,
          statusCode: 403,
          requestId: requestId,
          details: details,
        ),
      404 => NotFoundFailure(
          message: message,
          localizedMessage: localizedMessage,
          rawCode: rawCode,
          statusCode: 404,
          requestId: requestId,
          details: details,
        ),
      409 => ConflictFailure(
          errorCode: ApiErrorCode.conflict,
          rawCode: rawCode,
          message: message,
          localizedMessage: localizedMessage,
          statusCode: 409,
          requestId: requestId,
          details: details,
        ),
      413 => PayloadMediaFailure(
          errorCode: ApiErrorCode.payloadTooLarge,
          rawCode: rawCode,
          message: message,
          localizedMessage: localizedMessage,
          statusCode: 413,
          requestId: requestId,
          details: details,
        ),
      415 => PayloadMediaFailure(
          errorCode: ApiErrorCode.unsupportedMediaType,
          rawCode: rawCode,
          message: message,
          localizedMessage: localizedMessage,
          statusCode: 415,
          requestId: requestId,
          details: details,
        ),
      429 => RateLimitFailure(
          errorCode: ApiErrorCode.rateLimited,
          rawCode: rawCode,
          message: message,
          localizedMessage: localizedMessage,
          statusCode: 429,
          requestId: requestId,
          retryAfterSeconds: retryAfterSeconds,
          details: details,
        ),
      503 => ServerFailure(
          errorCode: ApiErrorCode.upstreamUnavailable,
          rawCode: rawCode,
          message: message,
          localizedMessage: localizedMessage,
          statusCode: 503,
          requestId: requestId,
          retryAfterSeconds: retryAfterSeconds,
          details: details,
        ),
      _ => ServerFailure(
          errorCode: statusCode == 500
              ? ApiErrorCode.internalError
              : ApiErrorCode.unknown,
          rawCode: rawCode,
          message: message,
          localizedMessage: localizedMessage,
          statusCode: statusCode,
          requestId: requestId,
          retryAfterSeconds: retryAfterSeconds,
          details: details,
        ),
    };
  }

  static String? _extractRequestId(DioException exception) {
    final respHeader = exception.response?.headers.value('x-request-id');
    if (respHeader != null && respHeader.trim().isNotEmpty) {
      return respHeader.trim();
    }
    final reqExtra = exception.requestOptions.extra['requestId'];
    if (reqExtra is String && reqExtra.isNotEmpty) {
      return reqExtra;
    }
    final reqHeader = exception.requestOptions.headers['X-Request-Id'] ??
        exception.requestOptions.headers['x-request-id'];
    if (reqHeader is String && reqHeader.isNotEmpty) {
      return reqHeader;
    }
    return null;
  }

  static int? _extractRetryAfterSeconds(Headers? headers) {
    if (headers == null) {
      return null;
    }
    final retryAfterRaw = headers.value('retry-after');
    if (retryAfterRaw != null) {
      final parsedInt = int.tryParse(retryAfterRaw.trim());
      if (parsedInt != null && parsedInt >= 0) {
        return parsedInt;
      }
    }
    final rateLimitResetRaw = headers.value('ratelimit-reset');
    if (rateLimitResetRaw != null) {
      final parsedReset = int.tryParse(rateLimitResetRaw.trim());
      if (parsedReset != null && parsedReset >= 0) {
        return parsedReset;
      }
    }
    return null;
  }

  final String message;
  final String? localizedMessage;
  final ApiErrorCode? errorCode;
  final String? rawCode;
  final int? statusCode;
  final String? requestId;
  final int? retryAfterSeconds;
  final List<ApiErrorDetail> details;

  /// Returns [localizedMessage] when present (`en`/`ml`), falling back to [message].
  String get displayMessage =>
      (localizedMessage != null && localizedMessage!.isNotEmpty)
          ? localizedMessage!
          : message;

  /// Canonical wire error code string (e.g. `'TOKEN_EXPIRED'`).
  String? get wireErrorCode => rawCode ?? errorCode?.wireCode;

  bool get isRetryable => false;

  @override
  String toString() {
    final codeLabel = wireErrorCode ?? 'TRANSPORT';
    return '$runtimeType(code: $codeLabel, status: $statusCode, requestId: $requestId, message: $message)';
  }
}

/// `400 VALIDATION_ERROR` with field-level schema validation issues.
final class ValidationFailure extends AppFailure {
  const ValidationFailure({
    required super.message,
    super.localizedMessage,
    super.rawCode = 'VALIDATION_ERROR',
    super.statusCode = 400,
    super.requestId,
    super.details,
  }) : super(errorCode: ApiErrorCode.validationError);

  /// Maps `details[].field` -> localized/field error copy for form bindings.
  Map<String, String> get fieldErrors {
    final map = <String, String>{};
    for (final issue in details) {
      final key = issue.field;
      final msg = issue.message;
      if (key != null && key.isNotEmpty && msg != null && msg.isNotEmpty) {
        map.putIfAbsent(key, () => msg);
      }
    }
    return map;
  }
}

/// `400 OTP_INVALID` | `400 OTP_EXPIRED` | `429 OTP_TOO_MANY_ATTEMPTS`.
final class OtpFailure extends AppFailure {
  const OtpFailure({
    required ApiErrorCode super.errorCode,
    required super.message,
    super.localizedMessage,
    super.rawCode,
    super.statusCode,
    super.requestId,
    super.retryAfterSeconds,
    super.details,
  });

  bool get isExpired => errorCode == ApiErrorCode.otpExpired;
  bool get isTooManyAttempts => errorCode == ApiErrorCode.otpTooManyAttempts;
}

/// `401 UNAUTHORIZED` | `401 TOKEN_EXPIRED` or forced logout after refresh failure.
final class AuthFailure extends AppFailure {
  const AuthFailure({
    required ApiErrorCode super.errorCode,
    required super.message,
    super.localizedMessage,
    super.rawCode,
    super.statusCode = 401,
    super.requestId,
    super.details,
    this.isSessionExpired = false,
  });

  factory AuthFailure.sessionExpired({
    String message = 'Your session has expired. Please sign in again.',
    String? localizedMessage,
    String? requestId,
    int statusCode = 401,
  }) {
    return AuthFailure(
      errorCode: ApiErrorCode.unauthorized,
      message: message,
      localizedMessage: localizedMessage,
      statusCode: statusCode,
      requestId: requestId,
      isSessionExpired: true,
    );
  }

  final bool isSessionExpired;
}

/// `403 FORBIDDEN` | `403 INSUFFICIENT_SCOPE`.
final class PermissionFailure extends AppFailure {
  const PermissionFailure({
    required ApiErrorCode super.errorCode,
    required super.message,
    super.localizedMessage,
    super.rawCode,
    super.statusCode = 403,
    super.requestId,
    super.details,
  });

  bool get isInsufficientScope => errorCode == ApiErrorCode.insufficientScope;
}

/// `404 NOT_FOUND`.
final class NotFoundFailure extends AppFailure {
  const NotFoundFailure({
    required super.message,
    super.localizedMessage,
    super.rawCode = 'NOT_FOUND',
    super.statusCode = 404,
    super.requestId,
    super.details,
  }) : super(errorCode: ApiErrorCode.notFound);
}

/// `409 CONFLICT` | `LISTING_NOT_EDITABLE` | `INVALID_STATE_TRANSITION` | `OFFER_NOT_ALLOWED`.
final class ConflictFailure extends AppFailure {
  const ConflictFailure({
    required ApiErrorCode super.errorCode,
    required super.message,
    super.localizedMessage,
    super.rawCode,
    super.statusCode = 409,
    super.requestId,
    super.details,
  });
}

/// `202 APPROVAL_REQUIRED` (HITL MCP / AI assistant action queued in Agent Action Inbox).
final class ApprovalRequiredFailure extends AppFailure {
  const ApprovalRequiredFailure({
    required super.message,
    super.localizedMessage,
    super.statusCode = 202,
    super.requestId,
    super.details,
  }) : super(
          errorCode: ApiErrorCode.approvalRequired,
          rawCode: 'APPROVAL_REQUIRED',
        );
}

/// `413 PAYLOAD_TOO_LARGE` | `415 UNSUPPORTED_MEDIA_TYPE`.
final class PayloadMediaFailure extends AppFailure {
  const PayloadMediaFailure({
    required ApiErrorCode super.errorCode,
    required super.message,
    super.localizedMessage,
    super.rawCode,
    super.statusCode,
    super.requestId,
    super.details,
  });

  bool get isTooLarge => errorCode == ApiErrorCode.payloadTooLarge;
}

/// `429 RATE_LIMITED` | `429 QUOTA_EXCEEDED` carrying [retryAfterSeconds].
final class RateLimitFailure extends AppFailure {
  const RateLimitFailure({
    required ApiErrorCode super.errorCode,
    required super.message,
    super.localizedMessage,
    super.rawCode,
    super.statusCode = 429,
    super.requestId,
    super.retryAfterSeconds,
    super.details,
  });

  bool get isQuotaExceeded => errorCode == ApiErrorCode.quotaExceeded;
}

/// `500 INTERNAL_ERROR` | `503 UPSTREAM_UNAVAILABLE` | unexpected 5xx response.
final class ServerFailure extends AppFailure {
  const ServerFailure({
    required ApiErrorCode super.errorCode,
    required super.message,
    super.localizedMessage,
    super.rawCode,
    super.statusCode = 500,
    super.requestId,
    super.retryAfterSeconds,
    super.details,
  });

  @override
  bool get isRetryable =>
      errorCode == ApiErrorCode.upstreamUnavailable ||
      statusCode == 502 ||
      statusCode == 503 ||
      statusCode == 504;
}

/// Offline / DNS / socket transport failure where no HTTP response arrived.
final class NetworkFailure extends AppFailure {
  const NetworkFailure({
    required super.message,
    super.localizedMessage,
    super.requestId,
    this.isOffline = true,
  });

  final bool isOffline;

  @override
  bool get isRetryable => true;
}

/// Connect, send, or receive timeout failure.
final class TimeoutFailure extends AppFailure {
  const TimeoutFailure({
    required super.message,
    super.localizedMessage,
    super.requestId,
  });

  @override
  bool get isRetryable => true;
}

/// Request explicitly aborted via `CancelToken` (e.g. superseded map pan).
final class CancelledFailure extends AppFailure {
  const CancelledFailure({
    super.message = 'Request cancelled.',
    super.requestId,
  });
}
