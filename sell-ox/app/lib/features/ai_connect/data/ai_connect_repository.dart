import 'package:dio/dio.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/models/api_envelope.dart';
import 'package:sellox/features/ai_connect/domain/ai_connect_models.dart';

/// Paginated audit activity slice returned by `GET /v1/me/mcp-activity`.
class McpActivityPage {
  const McpActivityPage({
    required this.items,
    this.nextCursor,
    this.hasMore = false,
  });

  final List<McpAuditLogDto> items;
  final String? nextCursor;
  final bool hasMore;
}

/// Abstract repository contract for `/me/ai` (`09 §9.5`).
abstract interface class AiConnectRepository {
  Future<McpStatusDto> fetchStatus();

  Future<List<ApiTokenMetaDto>> fetchTokens();

  Future<MintedPatDto> createPat({
    required String name,
    required List<String> scopes,
    required int expiresInDays,
    bool writesEnabled = false,
  });

  Future<void> revokePat(String tokenId);

  Future<int> revokeAllPats({required List<String> fallbackActiveTokenIds});

  Future<McpActivityPage> fetchActivity({
    String? tool,
    String? cursor,
    int limit = 20,
  });
}

/// Concrete Dio implementation hitting canonical `/v1/me/*` MCP routes.
class DioAiConnectRepository implements AiConnectRepository {
  const DioAiConnectRepository(this._dio);

  final Dio _dio;

  @override
  Future<McpStatusDto> fetchStatus() async {
    try {
      final response = await _dio.get<Object?>(Endpoints.meMcpStatus);
      final map = _asMap(response.data);
      return McpStatusDto.fromJson(map);
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<List<ApiTokenMetaDto>> fetchTokens() async {
    try {
      final response = await _dio.get<Object?>(Endpoints.meApiTokens);
      final list = _extractList(response.data);
      return list.map(ApiTokenMetaDto.fromJson).toList(growable: false);
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<MintedPatDto> createPat({
    required String name,
    required List<String> scopes,
    required int expiresInDays,
    bool writesEnabled = false,
  }) async {
    final trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 60) {
      throw const ValidationFailure(
        message: 'Token label must be between 2 and 60 characters.',
      );
    }
    if (scopes.isEmpty) {
      throw const ValidationFailure(
        message: 'Select at least one read scope.',
      );
    }
    if (!writesEnabled) {
      final disallowed =
          scopes.where((s) => !McpScopeDefinition.isAllowedInPhase1(s)).toList();
      if (disallowed.isNotEmpty) {
        throw PermissionFailure(
          errorCode: ApiErrorCode.insufficientScope,
          message:
              'Phase 1 tokens are read-only. Disallowed scopes: ${disallowed.join(', ')}',
        );
      }
    }

    try {
      final response = await _dio.post<Object?>(
        Endpoints.meApiTokens,
        data: <String, Object?>{
          'name': trimmedName,
          'scopes': scopes,
          'expiresInDays': expiresInDays.clamp(7, 365),
        },
      );
      return MintedPatDto.fromJson(_asMap(response.data));
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<void> revokePat(String tokenId) async {
    try {
      await _dio.delete<Object?>(Endpoints.meApiToken(tokenId));
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<int> revokeAllPats({
    required List<String> fallbackActiveTokenIds,
  }) async {
    try {
      final response = await _dio.post<Object?>(Endpoints.meApiTokensRevokeAll);
      final map = _asMap(response.data);
      final data = map['data'] is Map<Object?, Object?>
          ? Map<String, Object?>.from(map['data']! as Map<Object?, Object?>)
          : map;
      final count = data['revokedCount'];
      if (count is num) return count.toInt();
      return fallbackActiveTokenIds.length;
    } on DioException catch (e) {
      final failure = AppFailure.fromDioException(e);
      // Graceful fallback when backend only exposes per-token DELETE.
      if (failure is NotFoundFailure || failure.statusCode == 405) {
        var revoked = 0;
        for (final id in fallbackActiveTokenIds) {
          await revokePat(id);
          revoked++;
        }
        return revoked;
      }
      throw failure;
    }
  }

  @override
  Future<McpActivityPage> fetchActivity({
    String? tool,
    String? cursor,
    int limit = 20,
  }) async {
    try {
      final response = await _dio.get<Object?>(
        Endpoints.meMcpActivity,
        queryParameters: <String, Object?>{
          'limit': limit,
          if (tool != null && tool.trim().isNotEmpty) 'tool': tool.trim(),
          if (cursor != null && cursor.trim().isNotEmpty)
            'cursor': cursor.trim(),
        },
      );
      final root = _asMap(response.data);
      final items = _extractList(root)
          .map(McpAuditLogDto.fromJson)
          .toList(growable: false);
      final rawMeta = root['meta'];
      final meta = rawMeta is Map<Object?, Object?>
          ? PaginationMeta.fromJson(Map<String, Object?>.from(rawMeta))
          : null;
      return McpActivityPage(
        items: items,
        nextCursor: meta?.nextCursor,
        hasMore: meta?.hasMore ?? false,
      );
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  static Map<String, Object?> _asMap(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      return Map<String, Object?>.from(raw);
    }
    return const <String, Object?>{};
  }

  static List<Map<String, Object?>> _extractList(Object? raw) {
    if (raw is List<Object?>) {
      return raw
          .whereType<Map<Object?, Object?>>()
          .map(Map<String, Object?>.from)
          .toList(growable: false);
    }
    if (raw is Map<Object?, Object?>) {
      final data = raw['data'];
      if (data is List<Object?>) {
        return data
            .whereType<Map<Object?, Object?>>()
            .map(Map<String, Object?>.from)
            .toList(growable: false);
      }
      if (data is Map<Object?, Object?>) {
        final items = data['items'] ?? data['tokens'] ?? data['logs'];
        if (items is List<Object?>) {
          return items
              .whereType<Map<Object?, Object?>>()
              .map(Map<String, Object?>.from)
              .toList(growable: false);
        }
      }
    }
    return const <Map<String, Object?>>[];
  }
}
