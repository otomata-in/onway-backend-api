/// Pure Dart domain models for the **Agent Action Inbox**
/// (`/inbox/agent-actions`, `P2-APP-07`, `packages/contracts/src/dto/agentActions.ts`).
///
/// Strictly free of `flutter/material.dart`, `Dio`, and `data/` imports.
library;

/// Canonical HITL action lifecycle status.
enum AgentActionStatus {
  pending('PENDING'),
  approved('APPROVED'),
  rejected('REJECTED'),
  executed('EXECUTED'),
  expired('EXPIRED'),
  failed('FAILED');

  const AgentActionStatus(this.wireValue);
  final String wireValue;

  static AgentActionStatus fromWire(String? raw) {
    return switch (raw?.trim().toUpperCase()) {
      'APPROVED' => AgentActionStatus.approved,
      'REJECTED' => AgentActionStatus.rejected,
      'EXECUTED' => AgentActionStatus.executed,
      'EXPIRED' => AgentActionStatus.expired,
      'FAILED' => AgentActionStatus.failed,
      _ => AgentActionStatus.pending,
    };
  }
}

/// A single before/after diff row derived from an action's proposed payload.
class AgentActionDiffRow {
  const AgentActionDiffRow({
    required this.field,
    this.beforeValue,
    required this.afterValue,
  });

  final String field;
  final String? beforeValue;
  final String afterValue;
}

/// Canonical Agent Action Inbox item matching `AgentActionDtoSchema`.
class AgentActionDto {
  const AgentActionDto({
    required this.id,
    required this.userId,
    required this.kind,
    required this.status,
    required this.summary,
    required this.payload,
    required this.payloadDigest,
    required this.expiresAt,
    required this.createdAt,
    required this.updatedAt,
    this.clientName,
    this.tokenId,
    this.targetListingId,
    this.targetConversationId,
    this.resultSummary,
    this.errorMessage,
    this.decidedAt,
    this.executedAt,
  });

  factory AgentActionDto.fromJson(Map<String, Object?> json) {
    final rawPayload = json['payload'];
    final payload = rawPayload is Map<Object?, Object?>
        ? Map<String, Object?>.from(rawPayload)
        : const <String, Object?>{};

    final createdAt = _parseDate(json['createdAt']) ?? DateTime.now().toUtc();
    final expiresAt = _parseDate(json['expiresAt']) ??
        createdAt.add(const Duration(hours: 24));

    return AgentActionDto(
      id: (json['id']?.toString() ?? '').trim(),
      userId: (json['userId']?.toString() ?? '').trim(),
      kind: (json['kind']?.toString() ?? 'unknown').trim(),
      status: AgentActionStatus.fromWire(json['status']?.toString()),
      clientName: json['clientName']?.toString(),
      tokenId: json['tokenId']?.toString(),
      targetListingId: json['targetListingId']?.toString(),
      targetConversationId: json['targetConversationId']?.toString(),
      summary: (json['summary']?.toString() ?? '').trim(),
      payload: payload,
      payloadDigest: (json['payloadDigest']?.toString() ?? '').trim(),
      resultSummary: json['resultSummary']?.toString(),
      errorMessage: json['errorMessage']?.toString(),
      expiresAt: expiresAt,
      decidedAt: _parseDate(json['decidedAt']),
      executedAt: _parseDate(json['executedAt']),
      createdAt: createdAt,
      updatedAt: _parseDate(json['updatedAt']) ?? createdAt,
    );
  }

  final String id;
  final String userId;
  final String kind;
  final AgentActionStatus status;
  final String? clientName;
  final String? tokenId;
  final String? targetListingId;
  final String? targetConversationId;
  final String summary;
  final Map<String, Object?> payload;
  final String payloadDigest;
  final String? resultSummary;
  final String? errorMessage;
  final DateTime expiresAt;
  final DateTime? decidedAt;
  final DateTime? executedAt;
  final DateTime createdAt;
  final DateTime updatedAt;

  bool get isPending => status == AgentActionStatus.pending;

  bool isExpiredAt(DateTime nowUtc) =>
      expiresAt.toUtc().isBefore(nowUtc.toUtc()) ||
      status == AgentActionStatus.expired;

  Duration remainingAt(DateTime nowUtc) {
    final diff = expiresAt.toUtc().difference(nowUtc.toUtc());
    return diff.isNegative ? Duration.zero : diff;
  }

  String get shortDigest => payloadDigest.length <= 12
      ? payloadDigest
      : '${payloadDigest.substring(0, 8)}...${payloadDigest.substring(payloadDigest.length - 4)}';

  /// Returns `'amountInr'` or `'priceInr'` if the payload carries an editable
  /// integer INR field, otherwise `null`.
  String? get editableInrField {
    final afterMap = payload['after'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(payload['after']! as Map<Object?, Object?>)
        : payload;
    if (afterMap.containsKey('amountInr')) return 'amountInr';
    if (afterMap.containsKey('priceInr')) return 'priceInr';
    return null;
  }

  /// Current integer INR value for [editableInrField], if any.
  int? get editableInrValue {
    final field = editableInrField;
    if (field == null) return null;
    final afterMap = payload['after'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(payload['after']! as Map<Object?, Object?>)
        : payload;
    final raw = afterMap[field];
    if (raw is num) return raw.toInt();
    if (raw is String) return int.tryParse(raw.trim());
    return null;
  }

  /// Extracts readable diff rows from either `{ before, after }` or flat payload maps.
  List<AgentActionDiffRow> get diffRows {
    final rawBefore = payload['before'];
    final rawAfter = payload['after'];

    if (rawAfter is Map<Object?, Object?>) {
      final beforeMap = rawBefore is Map<Object?, Object?>
          ? Map<String, Object?>.from(rawBefore)
          : const <String, Object?>{};
      final afterMap = Map<String, Object?>.from(rawAfter);
      final keys = <String>{...beforeMap.keys, ...afterMap.keys}.toList()
        ..sort();
      return keys.map((key) {
        final b = beforeMap.containsKey(key) ? _stringify(beforeMap[key]) : null;
        final a = _stringify(afterMap[key]);
        return AgentActionDiffRow(field: key, beforeValue: b, afterValue: a);
      }).toList(growable: false);
    }

    return payload.entries
        .map(
          (e) => AgentActionDiffRow(
            field: e.key,
            beforeValue: null,
            afterValue: _stringify(e.value),
          ),
        )
        .toList(growable: false);
  }

  AgentActionDto copyWith({
    AgentActionStatus? status,
    Map<String, Object?>? payload,
    Object? resultSummary = _sentinel,
    Object? errorMessage = _sentinel,
    Object? decidedAt = _sentinel,
  }) {
    return AgentActionDto(
      id: id,
      userId: userId,
      kind: kind,
      status: status ?? this.status,
      clientName: clientName,
      tokenId: tokenId,
      targetListingId: targetListingId,
      targetConversationId: targetConversationId,
      summary: summary,
      payload: payload ?? this.payload,
      payloadDigest: payloadDigest,
      resultSummary: identical(resultSummary, _sentinel)
          ? this.resultSummary
          : resultSummary as String?,
      errorMessage: identical(errorMessage, _sentinel)
          ? this.errorMessage
          : errorMessage as String?,
      expiresAt: expiresAt,
      decidedAt: identical(decidedAt, _sentinel)
          ? this.decidedAt
          : decidedAt as DateTime?,
      executedAt: executedAt,
      createdAt: createdAt,
      updatedAt: updatedAt,
    );
  }
}

/// Paginated response for `GET /v1/agent-actions`.
class AgentActionListPage {
  const AgentActionListPage({
    required this.items,
    required this.pendingCount,
    this.nextCursor,
    this.hasMore = false,
  });

  final List<AgentActionDto> items;
  final int pendingCount;
  final String? nextCursor;
  final bool hasMore;
}

/// Formatting helper for the `24h` action expiry countdown.
abstract final class AgentActionCountdownFormatter {
  static String format(Duration remaining, {bool isMl = false}) {
    if (remaining <= Duration.zero) {
      return isMl ? 'കാലാവധി കഴിഞ്ഞു' : 'Expired';
    }
    final totalSeconds = remaining.inSeconds;
    final hours = totalSeconds ~/ 3600;
    final minutes = (totalSeconds % 3600) ~/ 60;
    final seconds = totalSeconds % 60;

    if (hours > 0) {
      return isMl
          ? '$hoursമ $minutesമി ബാക്കി'
          : '${hours}h ${minutes}m left';
    }
    if (minutes > 0) {
      return isMl
          ? '$minutesമി ${seconds.toString().padLeft(2, '0')}സെ ബാക്കി'
          : '${minutes}m ${seconds.toString().padLeft(2, '0')}s left';
    }
    return isMl ? '$secondsസെ ബാക്കി' : '${seconds}s left';
  }

  /// Returns `true` when remaining time is under 1 hour (amber warning).
  static bool isUrgent(Duration remaining) =>
      remaining > Duration.zero && remaining < const Duration(hours: 1);
}

/// Immutable state for `AgentActionsController`.
class AgentActionsState {
  const AgentActionsState({
    this.isLoading = false,
    this.isSubmitting = false,
    this.items = const <AgentActionDto>[],
    this.pendingCount = 0,
    this.nextCursor,
    this.hasMore = false,
    this.selectedStatus,
    this.staleConflictActionId,
    this.staleConflictMessage,
    this.errorMessage,
    this.statusMessage,
  });

  final bool isLoading;
  final bool isSubmitting;
  final List<AgentActionDto> items;
  final int pendingCount;
  final String? nextCursor;
  final bool hasMore;
  final AgentActionStatus? selectedStatus;

  /// Populated when backend rejects approve with HTTP `409` (stale state /
  /// SHA-256 `payloadDigest` mismatch).
  final String? staleConflictActionId;
  final String? staleConflictMessage;

  final String? errorMessage;
  final String? statusMessage;

  bool get hasStaleConflict =>
      staleConflictMessage != null && staleConflictMessage!.trim().isNotEmpty;

  AgentActionsState copyWith({
    bool? isLoading,
    bool? isSubmitting,
    List<AgentActionDto>? items,
    int? pendingCount,
    Object? nextCursor = _sentinel,
    bool? hasMore,
    Object? selectedStatus = _sentinel,
    Object? staleConflictActionId = _sentinel,
    Object? staleConflictMessage = _sentinel,
    Object? errorMessage = _sentinel,
    Object? statusMessage = _sentinel,
  }) {
    return AgentActionsState(
      isLoading: isLoading ?? this.isLoading,
      isSubmitting: isSubmitting ?? this.isSubmitting,
      items: items ?? this.items,
      pendingCount: pendingCount ?? this.pendingCount,
      nextCursor: identical(nextCursor, _sentinel)
          ? this.nextCursor
          : nextCursor as String?,
      hasMore: hasMore ?? this.hasMore,
      selectedStatus: identical(selectedStatus, _sentinel)
          ? this.selectedStatus
          : selectedStatus as AgentActionStatus?,
      staleConflictActionId: identical(staleConflictActionId, _sentinel)
          ? this.staleConflictActionId
          : staleConflictActionId as String?,
      staleConflictMessage: identical(staleConflictMessage, _sentinel)
          ? this.staleConflictMessage
          : staleConflictMessage as String?,
      errorMessage: identical(errorMessage, _sentinel)
          ? this.errorMessage
          : errorMessage as String?,
      statusMessage: identical(statusMessage, _sentinel)
          ? this.statusMessage
          : statusMessage as String?,
    );
  }
}

const Object _sentinel = Object();

DateTime? _parseDate(Object? raw) {
  if (raw is DateTime) return raw.toUtc();
  if (raw is String && raw.trim().isNotEmpty) {
    return DateTime.tryParse(raw.trim())?.toUtc();
  }
  return null;
}

String _stringify(Object? value) {
  if (value == null) return '—';
  if (value is String) return value;
  return value.toString();
}
