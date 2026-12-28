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
    this.entityType,
    this.entityId,
    this.data,
    this.isRead = false,
  });

  final String id;
  final NotificationType? type;
  final String title;
  final String body;
  final String? deepLink;
  final String? entityType;
  final String? entityId;
  final Map<String, dynamic>? data;
  final bool isRead;
  final DateTime createdAt;

  AppNotificationItem copyWith({
    bool? isRead,
    String? deepLink,
    String? entityType,
    String? entityId,
    Map<String, dynamic>? data,
  }) {
    return AppNotificationItem(
      id: id,
      type: type,
      title: title,
      body: body,
      deepLink: deepLink ?? this.deepLink,
      entityType: entityType ?? this.entityType,
      entityId: entityId ?? this.entityId,
      data: data ?? this.data,
      isRead: isRead ?? this.isRead,
      createdAt: createdAt,
    );
  }

  /// Resolves the canonical `GoRouter` target path for this notification,
  /// or `null` when the notification is purely informational and should not
  /// navigate (never self-pushes `/notifications`).
  String? resolveTargetRoute() {
    final link = deepLink?.trim();
    if (link != null && link.isNotEmpty) {
      final normalized = DeepLinkNormalizer.normalize(link);
      if (normalized != RoutePaths.notifications &&
          (normalized != RoutePaths.explore || _isExplicitExploreLink(link))) {
        return normalized;
      }
    }

    final resolvedEntityId = _effectiveEntityId();

    switch (type) {
      case NotificationType.newMessage:
      case NotificationType.offerReceived:
      case NotificationType.offerUpdated:
      case NotificationType.visitRequested:
      case NotificationType.visitUpdated:
      case NotificationType.visitReminder:
        return resolvedEntityId != null
            ? RoutePaths.dealThread(resolvedEntityId)
            : RoutePaths.deals;

      case NotificationType.agentActionPending:
      case NotificationType.agentActionResult:
        return RoutePaths.agentActionsInbox;

      case NotificationType.listingExpiring:
      case NotificationType.listingExpired:
      case NotificationType.listingApproved:
      case NotificationType.listingRejected:
        return resolvedEntityId != null
            ? RoutePaths.listingDetail(resolvedEntityId)
            : RoutePaths.meListings;

      case NotificationType.newMatch:
        return resolvedEntityId != null
            ? RoutePaths.listingDetail(resolvedEntityId)
            : RoutePaths.meAlerts;

      case NotificationType.priceDrop:
      case NotificationType.listingSoldWatched:
        return resolvedEntityId != null
            ? RoutePaths.listingDetail(resolvedEntityId)
            : RoutePaths.meSaved;

      case NotificationType.reviewReceived:
        return resolvedEntityId != null
            ? RoutePaths.sellerProfile(resolvedEntityId)
            : RoutePaths.me;

      case NotificationType.safetyAlert:
        return RoutePaths.meSettings;

      case NotificationType.system:
      case NotificationType.unknown:
      case null:
        return _resolveByEntityType(entityType, resolvedEntityId);
    }
  }

  /// Concise bilingual continuity CTA label for tappable notification cards,
  /// or `null` when the notification has no navigation target.
  String? actionLabel(bool isMl) {
    final target = resolveTargetRoute();
    if (target == null || target.isEmpty || target == RoutePaths.notifications) {
      return null;
    }

    switch (type) {
      case NotificationType.newMessage:
        return isMl ? 'ചാറ്റ് തുറക്കുക' : 'Open chat';
      case NotificationType.offerReceived:
      case NotificationType.offerUpdated:
        return isMl ? 'ഓഫർ കാണുക' : 'View offer';
      case NotificationType.visitRequested:
      case NotificationType.visitUpdated:
      case NotificationType.visitReminder:
        return isMl ? 'സന്ദർശനം കാണുക' : 'View visit';
      case NotificationType.agentActionPending:
      case NotificationType.agentActionResult:
        return isMl ? 'നടപടി പരിശോധിക്കുക' : 'Review action';
      case NotificationType.listingExpiring:
      case NotificationType.listingExpired:
      case NotificationType.listingApproved:
      case NotificationType.listingRejected:
      case NotificationType.priceDrop:
      case NotificationType.listingSoldWatched:
        return isMl ? 'ലിസ്റ്റിംഗ് കാണുക' : 'View listing';
      case NotificationType.newMatch:
        return target == RoutePaths.meAlerts
            ? (isMl ? 'അലേർട്ടുകൾ കാണുക' : 'View alerts')
            : (isMl ? 'ലിസ്റ്റിംഗ് കാണുക' : 'View listing');
      case NotificationType.reviewReceived:
        return isMl ? 'റിവ്യൂ കാണുക' : 'View review';
      case NotificationType.safetyAlert:
        return isMl ? 'സുരക്ഷാ ക്രമീകരണങ്ങൾ' : 'Security settings';
      case NotificationType.system:
      case NotificationType.unknown:
      case null:
        return isMl ? 'വിശദാംശങ്ങൾ കാണുക' : 'View details';
    }
  }

  String? _effectiveEntityId() {
    final direct = entityId?.trim();
    if (direct != null && direct.isNotEmpty) {
      return direct;
    }
    final payload = data;
    if (payload == null) return null;
    for (final key in const <String>[
      'entityId',
      'conversationId',
      'listingId',
      'sellerId',
    ]) {
      final value = payload[key]?.toString().trim();
      if (value != null && value.isNotEmpty) {
        return value;
      }
    }
    return null;
  }

  static String? _resolveByEntityType(String? rawType, String? entityId) {
    final normalizedType = rawType?.trim().toLowerCase();
    if (normalizedType == null || normalizedType.isEmpty) {
      return null;
    }
    switch (normalizedType) {
      case 'listing':
        return entityId != null
            ? RoutePaths.listingDetail(entityId)
            : RoutePaths.meListings;
      case 'conversation':
      case 'chat':
      case 'deal':
        return entityId != null
            ? RoutePaths.dealThread(entityId)
            : RoutePaths.deals;
      case 'referral':
      case 'referrals':
        return RoutePaths.meReferrals;
      case 'agent_action':
      case 'agentaction':
        return RoutePaths.agentActionsInbox;
      case 'saved_search':
      case 'alert':
        return RoutePaths.meAlerts;
      case 'seller':
      case 'user':
        return entityId != null
            ? RoutePaths.sellerProfile(entityId)
            : RoutePaths.me;
      default:
        return null;
    }
  }

  static bool _isExplicitExploreLink(String rawLink) {
    final lower = rawLink.trim().toLowerCase();
    if (lower == RoutePaths.explore || lower == '${RoutePaths.explore}/') {
      return true;
    }
    final uri = Uri.tryParse(lower);
    if (uri == null) return false;
    if (uri.scheme == DeepLinkNormalizer.customScheme && uri.host == 'explore') {
      return true;
    }
    final cleanPath = uri.path.replaceAll(RegExp(r'/+$'), '');
    return cleanPath == RoutePaths.explore;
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
    final rawEntityType = json['entityType']?.toString().trim();
    final rawEntityId = json['entityId']?.toString().trim();
    final rawData = json['data'];
    Map<String, dynamic>? parsedData;
    if (rawData is Map<Object?, Object?>) {
      parsedData = Map<String, dynamic>.from(rawData);
    }

    return AppNotificationItem(
      id: (json['id'] ?? '').toString(),
      type: _parseType(json['type']),
      title: (json['title'] ?? '').toString(),
      body: (json['body'] ?? '').toString(),
      deepLink: json['deepLink']?.toString(),
      entityType:
          (rawEntityType != null && rawEntityType.isNotEmpty) ? rawEntityType : null,
      entityId:
          (rawEntityId != null && rawEntityId.isNotEmpty) ? rawEntityId : null,
      data: parsedData,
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
