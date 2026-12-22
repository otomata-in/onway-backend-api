/// Canonical API response envelopes (`{ data, meta }` and `{ error }`) and
/// cursor pagination metadata (`00 §8`, `04 §1.4–1.5`).
class PaginationMeta {
  const PaginationMeta({
    this.cursor,
    this.nextCursor,
    this.hasMore = false,
    this.totalApprox,
    this.requestId,
  });

  factory PaginationMeta.fromJson(Map<String, Object?> json) {
    final rawTotal = json['totalApprox'];
    return PaginationMeta(
      cursor: json['cursor'] as String?,
      nextCursor: json['nextCursor'] as String?,
      hasMore: json['hasMore'] == true,
      totalApprox: rawTotal is num ? rawTotal.toInt() : null,
      requestId: json['requestId'] as String?,
    );
  }

  final String? cursor;
  final String? nextCursor;
  final bool hasMore;
  final int? totalApprox;
  final String? requestId;

  Map<String, Object?> toJson() {
    return <String, Object?>{
      if (cursor != null) 'cursor': cursor,
      'nextCursor': nextCursor,
      'hasMore': hasMore,
      if (totalApprox != null) 'totalApprox': totalApprox,
      if (requestId != null) 'requestId': requestId,
    };
  }
}

/// Generic `{ data, meta }` success wrapper (`00 §8`).
class ApiEnvelope<T> {
  const ApiEnvelope({
    required this.data,
    this.meta,
  });

  factory ApiEnvelope.fromJson(
    Map<String, Object?> json,
    T Function(Object? rawData) fromData,
  ) {
    final rawMeta = json['meta'];
    return ApiEnvelope<T>(
      data: fromData(json['data']),
      meta: rawMeta is Map<String, Object?>
          ? PaginationMeta.fromJson(rawMeta)
          : (rawMeta is Map
              ? PaginationMeta.fromJson(Map<String, Object?>.from(rawMeta))
              : null),
    );
  }

  /// Parses a cursor-paginated `{ data: [...], meta: {...} }` list response.
  static ApiEnvelope<List<E>> listFromJson<E>(
    Map<String, Object?> json,
    E Function(Map<String, Object?> item) fromItem,
  ) {
    return ApiEnvelope.fromJson(json, (rawData) {
      if (rawData is! List<Object?>) {
        return <E>[];
      }
      return rawData
          .whereType<Map<Object?, Object?>>()
          .map((entry) => fromItem(Map<String, Object?>.from(entry)))
          .toList(growable: false);
    });
  }

  final T data;
  final PaginationMeta? meta;
}

/// Structured field-level issue inside `error.details[]` (`04 §1.5`).
class ApiErrorDetail {
  const ApiErrorDetail({
    this.field,
    this.issue,
    this.message,
    this.raw,
  });

  factory ApiErrorDetail.fromObject(Object? rawValue) {
    if (rawValue is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(rawValue);
      final fieldVal = map['field'] ?? map['path'];
      final fieldStr = fieldVal is List
          ? fieldVal.map((e) => e.toString()).join('.')
          : fieldVal?.toString();
      return ApiErrorDetail(
        field: fieldStr,
        issue: (map['issue'] ?? map['code'])?.toString(),
        message: map['message']?.toString(),
        raw: map,
      );
    }
    if (rawValue is String) {
      return ApiErrorDetail(message: rawValue, raw: rawValue);
    }
    return ApiErrorDetail(raw: rawValue);
  }

  final String? field;
  final String? issue;
  final String? message;
  final Object? raw;
}

/// Parsed error body from `{ "error": { "code", "message", "localizedMessage", "details", "requestId" } }`.
class ApiErrorPayload {
  const ApiErrorPayload({
    required this.code,
    required this.message,
    this.localizedMessage,
    this.details = const <ApiErrorDetail>[],
    this.rawDetails,
    this.requestId,
  });

  /// Tolerantly extracts an [ApiErrorPayload] from any decoded Dio response data.
  static ApiErrorPayload? tryParse(Object? responseData) {
    if (responseData is! Map<Object?, Object?>) {
      return null;
    }
    final root = Map<String, Object?>.from(responseData);
    final rawError = root['error'];
    final Map<String, Object?> errorMap;
    if (rawError is Map<Object?, Object?>) {
      errorMap = Map<String, Object?>.from(rawError);
    } else if (root['code'] is String && root['message'] is String) {
      errorMap = root;
    } else {
      return null;
    }

    final code = (errorMap['code']?.toString() ?? '').trim();
    if (code.isEmpty) {
      return null;
    }
    final message = (errorMap['message']?.toString() ?? code).trim();
    final localized = errorMap['localizedMessage']?.toString();
    final requestId = (errorMap['requestId'] ?? root['requestId'])?.toString();
    final rawDetails = errorMap['details'];

    final parsedDetails = <ApiErrorDetail>[];
    if (rawDetails is List<Object?>) {
      for (final item in rawDetails) {
        parsedDetails.add(ApiErrorDetail.fromObject(item));
      }
    } else if (rawDetails != null) {
      parsedDetails.add(ApiErrorDetail.fromObject(rawDetails));
    }

    return ApiErrorPayload(
      code: code,
      message: message,
      localizedMessage:
          (localized != null && localized.trim().isNotEmpty) ? localized.trim() : null,
      details: List<ApiErrorDetail>.unmodifiable(parsedDetails),
      rawDetails: rawDetails,
      requestId:
          (requestId != null && requestId.trim().isNotEmpty) ? requestId.trim() : null,
    );
  }

  final String code;
  final String message;
  final String? localizedMessage;
  final List<ApiErrorDetail> details;
  final Object? rawDetails;
  final String? requestId;
}

