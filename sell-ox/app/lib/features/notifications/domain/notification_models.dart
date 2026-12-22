import 'package:flutter/foundation.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';

/// One in-app notification row (`GET /v1/notifications`).
@immutable
class AppNotificationItem {
  const AppNotificationItem({
    required this.id,
    required this.type,
    required this.title,
    required this.body,
    required this.createdAt,
    this.deepLink,
    this.isRead = false,
  });

  final String id;
  final NotificationType? type;
  final String title;
  final String body;
  final String? deepLink;
  final bool isRead;
  final DateTime createdAt;

  AppNotificationItem copyWith({bool? isRead}) {
    return AppNotificationItem(
      id: id,
      type: type,
      title: title,
      body: body,
      deepLink: deepLink,
      isRead: isRead ?? this.isRead,
      createdAt: createdAt,
    );
  }

  /// Resolves the canonical `GoRouter` target path for this notification.
  String resolveTargetRoute() {
    final link = deepLink?.trim();
    if (link != null && link.isNotEmpty) {
      return DeepLinkNormalizer.normalize(link);
    }

    switch (type) {
      case NotificationType.listingExpiring:
      case NotificationType.listingExpired:
        return RoutePaths.meListings;
      case NotificationType.agentActionPending:
      case NotificationType.agentActionResult:
        return RoutePaths.agentActionsInbox;
      case NotificationType.newMessage:
      case NotificationType.offerReceived:
      case NotificationType.offerUpdated:
      case NotificationType.visitRequested:
      case NotificationType.visitUpdated:
      case NotificationType.visitReminder:
        return RoutePaths.deals;
      default:
        return RoutePaths.notifications;
    }
  }

  static NotificationType? _parseType(Object? raw) {
    final value = raw?.toString().trim();
    if (value == null || value.isEmpty) return null;
    for (final candidate in NotificationType.values) {
      if (candidate.wireValue == value ||
          candidate.name.toUpperCase() == value.toUpperCase()) {
        return candidate;
      }
    }
    return null;
  }

  factory AppNotificationItem.fromJson(Map<String, Object?> json) {
    final createdRaw = (json['createdAt'] ?? json['sentAt'])?.toString();
    return AppNotificationItem(
      id: (json['id'] ?? '').toString(),
      type: _parseType(json['type']),
      title: (json['title'] ?? '').toString(),
      body: (json['body'] ?? '').toString(),
      deepLink: json['deepLink']?.toString(),
      isRead: json['isRead'] == true || json['readAt'] != null,
      createdAt: (createdRaw != null ? DateTime.tryParse(createdRaw) : null) ??
          DateTime.now().toUtc(),
    );
  }
}

/// Cursor-paginated page of notifications.
@immutable
class NotificationsPage {
  const NotificationsPage({
    required this.items,
    this.nextCursor,
    this.hasMore = false,
  });

  final List<AppNotificationItem> items;
  final String? nextCursor;
  final bool hasMore;

  int get unreadInPage => items.where((e) => !e.isRead).length;
}
