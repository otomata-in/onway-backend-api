import 'package:dio/dio.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/models/api_envelope.dart';
import 'package:sellox/features/agent_actions/domain/agent_actions_models.dart';

/// Repository contract for the HITL Agent Action Inbox (`/v1/agent-actions`).
abstract interface class AgentActionsRepository {
  Future<AgentActionListPage> fetchActions({
    AgentActionStatus? status,
    String? cursor,
    int limit = 20,
  });

  Future<AgentActionDto> approveAction({
    required String actionId,
    required String payloadDigest,
    int? amountInr,
    int? priceInr,
    String? note,
  });

  Future<AgentActionDto> rejectAction({
    required String actionId,
    String? reason,
  });
}

/// Concrete Dio implementation hitting `/v1/agent-actions*`.
class DioAgentActionsRepository implements AgentActionsRepository {
  const DioAgentActionsRepository(this._dio);

  final Dio _dio;

  @override
  Future<AgentActionListPage> fetchActions({
    AgentActionStatus? status,
    String? cursor,
    int limit = 20,
  }) async {
    try {
      final response = await _dio.get<Object?>(
        Endpoints.agentActions,
        queryParameters: <String, Object?>{
          'limit': limit,
          if (status != null) 'status': status.wireValue,
          if (cursor != null && cursor.trim().isNotEmpty)
            'cursor': cursor.trim(),
        },
      );

      final root = _unwrapMap(response.data);
      final rawItems = root['items'] ?? root['data'];
      final items = rawItems is List<Object?>
          ? rawItems
              .whereType<Map<Object?, Object?>>()
              .map((m) => AgentActionDto.fromJson(Map<String, Object?>.from(m)))
              .toList(growable: false)
          : const <AgentActionDto>[];

      final rawPending = root['pendingCount'];
      final pendingCount = rawPending is num
          ? rawPending.toInt()
          : items.where((a) => a.isPending).length;

      final rawPagination = root['pagination'] ?? root['meta'];
      final meta = rawPagination is Map<Object?, Object?>
          ? PaginationMeta.fromJson(Map<String, Object?>.from(rawPagination))
          : null;

      return AgentActionListPage(
        items: items,
        pendingCount: pendingCount,
        nextCursor: meta?.nextCursor,
        hasMore: meta?.hasMore ?? false,
      );
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<AgentActionDto> approveAction({
    required String actionId,
    required String payloadDigest,
    int? amountInr,
    int? priceInr,
    String? note,
  }) async {
    try {
      final response = await _dio.post<Object?>(
        Endpoints.agentActionApprove(actionId),
        data: <String, Object?>{
          'payloadDigest': payloadDigest,
          if (amountInr != null) 'amountInr': amountInr,
          if (priceInr != null) 'priceInr': priceInr,
          if (note != null && note.trim().isNotEmpty) 'note': note.trim(),
        },
      );
      final root = _unwrapMap(response.data);
      final actionMap = root['action'] is Map<Object?, Object?>
          ? Map<String, Object?>.from(root['action']! as Map<Object?, Object?>)
          : root;
      return AgentActionDto.fromJson(actionMap);
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<AgentActionDto> rejectAction({
    required String actionId,
    String? reason,
  }) async {
    try {
      final response = await _dio.post<Object?>(
        Endpoints.agentActionReject(actionId),
        data: <String, Object?>{
          if (reason != null && reason.trim().isNotEmpty)
            'reason': reason.trim(),
        },
      );
      final root = _unwrapMap(response.data);
      final actionMap = root['action'] is Map<Object?, Object?>
          ? Map<String, Object?>.from(root['action']! as Map<Object?, Object?>)
          : root;
      return AgentActionDto.fromJson(actionMap);
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  static Map<String, Object?> _unwrapMap(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      final data = map['data'];
      if (data is Map<Object?, Object?>) {
        return Map<String, Object?>.from(data);
      }
      return map;
    }
    return const <String, Object?>{};
  }
}
