import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/notifications/domain/notification_models.dart';

/// Repository for `/v1/notifications` endpoints (`P1-APP-14`).
class NotificationsRepository {
  const NotificationsRepository(this._dio);

  final Dio _dio;

  Future<NotificationsPage> fetchNotifications({
    bool unreadOnly = false,
    int limit = 20,
    String? cursor,
    CancelToken? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.notifications,
      queryParameters: <String, Object?>{
        'unreadOnly': unreadOnly,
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
                (e) => AppNotificationItem.fromJson(Map<String, Object?>.from(e)),
              )
              .toList(growable: false)
          : const <AppNotificationItem>[];
      final meta = map['meta'];
      String? nextCursor;
      bool hasMore = false;
      if (meta is Map<Object?, Object?>) {
        nextCursor = meta['nextCursor']?.toString();
        hasMore = meta['hasMore'] == true;
      }
      return NotificationsPage(
        items: items,
        nextCursor: nextCursor,
        hasMore: hasMore,
      );
    }
    return const NotificationsPage(items: <AppNotificationItem>[]);
  }

  Future<int> fetchUnreadCount({CancelToken? cancelToken}) async {
    final response = await _dio.get<Object?>(
      Endpoints.notificationsUnreadCount,
      cancelToken: cancelToken,
    );
    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      final data = map['data'];
      if (data is Map<Object?, Object?>) {
        return (data['unreadNotifications'] as num?)?.toInt() ??
            (data['unreadCount'] as num?)?.toInt() ??
            (data['count'] as num?)?.toInt() ??
            0;
      }
      return (map['unreadNotifications'] as num?)?.toInt() ??
          (map['unreadCount'] as num?)?.toInt() ??
          (map['count'] as num?)?.toInt() ??
          0;
    }
    return 0;
  }

  Future<void> markRead(List<String> ids) async {
    if (ids.isEmpty) return;
    await _dio.post<Object?>(
      Endpoints.notificationsRead,
      data: <String, Object?>{'notificationIds': ids},
    );
  }

  Future<void> markAllRead() async {
    await _dio.post<Object?>(
      Endpoints.notificationsRead,
      data: <String, Object?>{'all': true},
    );
  }

  Future<void> deleteNotification(String id) async {
    if (id.trim().isEmpty) return;
    await _dio.delete<Object?>(
      '${Endpoints.notifications}/${Uri.encodeComponent(id)}',
    );
  }
}

final notificationsRepositoryProvider = Provider<NotificationsRepository>((ref) {
  return NotificationsRepository(ref.watch(apiDioProvider));
});
