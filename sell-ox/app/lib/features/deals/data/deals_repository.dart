import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/features/deals/domain/deals_models.dart';

/// Repository for `/v1/conversations`, `/v1/users/:id/block`, `/v1/reports`, and
/// `/v1/notifications/unread-count` (`P1-APP-16`).
class DealsRepository {
  const DealsRepository(this._dio);

  final Dio _dio;

  Future<ConversationsPage> fetchConversations({
    DealsRoleFilter role = DealsRoleFilter.all,
    DealsInboxStatusFilter status = DealsInboxStatusFilter.open,
    String? modeKey,
    int limit = 20,
    String? cursor,
    CancelToken? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.conversations,
      queryParameters: <String, Object?>{
        'role': role.wireValue,
        'status': status.wireValue,
        if (modeKey != null && modeKey.isNotEmpty && modeKey != 'all')
          'mode': modeKey,
        'limit': limit,
        if (cursor != null && cursor.isNotEmpty) 'cursor': cursor,
      },
      cancelToken: cancelToken,
    );

    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      final dataList = map['data'] ?? map['items'];
      final items = dataList is List<Object?>
          ? dataList
              .whereType<Map<Object?, Object?>>()
              .map(
                (e) => ConversationSummary.fromJson(Map<String, Object?>.from(e)),
              )
              .toList(growable: false)
          : const <ConversationSummary>[];
      final meta = map['meta'];
      String? nextCursor;
      bool hasMore = false;
      if (meta is Map<Object?, Object?>) {
        nextCursor = meta['nextCursor']?.toString();
        hasMore = meta['hasMore'] == true;
      }
      return ConversationsPage(
        items: items,
        nextCursor: nextCursor,
        hasMore: hasMore,
      );
    }
    return const ConversationsPage(items: <ConversationSummary>[]);
  }

  Future<ConversationSummary> fetchConversation(String conversationId) async {
    final response = await _dio.get<Object?>(
      Endpoints.conversation(conversationId),
    );
    return ConversationSummary.fromJson(_unwrapMap(response.data));
  }

  Future<MessagesPage> fetchMessages({
    required String conversationId,
    int limit = 30,
    String? cursor,
    String? after,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.conversationMessages(conversationId),
      queryParameters: <String, Object?>{
        'limit': limit,
        if (cursor != null && cursor.isNotEmpty) 'cursor': cursor,
        if (after != null && after.isNotEmpty) 'after': after,
      },
    );
    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      final dataList = map['data'] ?? map['items'];
      final items = dataList is List<Object?>
          ? dataList
              .whereType<Map<Object?, Object?>>()
              .map((e) => ChatMessage.fromJson(Map<String, Object?>.from(e)))
              .toList(growable: false)
          : const <ChatMessage>[];
      final meta = map['meta'];
      String? nextCursor;
      bool hasMore = false;
      if (meta is Map<Object?, Object?>) {
        nextCursor = meta['nextCursor']?.toString();
        hasMore = meta['hasMore'] == true;
      }
      return MessagesPage(
        items: items,
        nextCursor: nextCursor,
        hasMore: hasMore,
      );
    }
    return const MessagesPage(items: <ChatMessage>[]);
  }

  Future<ChatMessage> sendMessage({
    required String conversationId,
    required MessageType type,
    required String clientTempId,
    required String idempotencyKey,
    String? body,
    String? mediaId,
  }) async {
    final response = await _dio.post<Object?>(
      Endpoints.conversationMessages(conversationId),
      data: <String, Object?>{
        'type': type.wireValue,
        'clientTempId': clientTempId,
        if (body != null) 'body': body,
        if (mediaId != null) 'mediaId': mediaId,
      },
      options: Options(
        extra: <String, Object?>{'idempotencyKey': idempotencyKey},
      ),
    );
    return ChatMessage.fromJson(_unwrapMap(response.data));
  }

  Future<void> markRead({
    required String conversationId,
    required String lastReadMessageId,
  }) async {
    await _dio.post<Object?>(
      Endpoints.conversationRead(conversationId),
      data: <String, Object?>{'lastReadMessageId': lastReadMessageId},
    );
  }

  Future<void> setArchived({
    required String conversationId,
    required bool archived,
  }) async {
    await _dio.post<Object?>(
      Endpoints.conversationArchive(conversationId),
      data: <String, Object?>{'archived': archived},
    );
  }

  Future<DealsUnreadSummary> fetchUnreadCounters() async {
    final response = await _dio.get<Object?>(
      Endpoints.notificationsUnreadCount,
    );
    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      return DealsUnreadSummary.fromJson(Map<String, Object?>.from(raw));
    }
    return const DealsUnreadSummary();
  }

  Future<void> blockUser(String userId) async {
    await _dio.post<Object?>(Endpoints.userBlock(userId));
  }

  Future<void> submitReport({
    required String targetType,
    required String targetId,
    required ReportReason reason,
    String? details,
  }) async {
    await _dio.post<Object?>(
      Endpoints.reports,
      data: <String, Object?>{
        'targetType': targetType,
        'targetId': targetId,
        'reason': reason.wireValue,
        if (details != null && details.trim().isNotEmpty)
          'details': details.trim(),
      },
    );
  }

  Future<void> markListingSold({
    required String listingId,
    required String buyerConversationId,
  }) async {
    await _dio.post<Object?>(
      Endpoints.listingMarkSold(listingId),
      data: <String, Object?>{'buyerConversationId': buyerConversationId},
    );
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

final dealsRepositoryProvider = Provider<DealsRepository>((ref) {
  return DealsRepository(ref.watch(apiDioProvider));
});

