import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter/widgets.dart';
import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/push/push_router.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/notifications/data/notifications_repository.dart';
import 'package:sellox/features/notifications/domain/notification_models.dart';

class _StubAdapter implements HttpClientAdapter {
  _StubAdapter(this.handler);

  final Future<ResponseBody> Function(RequestOptions options) handler;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) =>
      handler(options);

  @override
  void close({bool force = false}) {}
}

ResponseBody _jsonResponse(Object payload, {int statusCode = 200}) {
  return ResponseBody.fromString(
    jsonEncode(payload),
    statusCode,
    headers: <String, List<String>>{
      Headers.contentTypeHeader: <String>['application/json'],
    },
  );
}

void main() {
  group('NotificationsRepository', () {
    test('fetchUnreadCount parses data.unreadNotifications first', () async {
      final dio = Dio(BaseOptions(baseUrl: 'https://api.onwaymarket.in'));
      dio.httpClientAdapter = _StubAdapter((options) async {
        expect(options.path, '/v1/notifications/unread-count');
        return _jsonResponse(<String, Object?>{
          'data': <String, Object?>{
            'unreadNotifications': 7,
            'unreadCount': 2,
            'count': 1,
          },
        });
      });

      final repo = NotificationsRepository(dio);
      final count = await repo.fetchUnreadCount();
      expect(count, 7);
    });

    test('fetchUnreadCount falls back to unreadCount and count', () async {
      final dio = Dio(BaseOptions(baseUrl: 'https://api.onwaymarket.in'));
      dio.httpClientAdapter = _StubAdapter((_) async {
        return _jsonResponse(<String, Object?>{
          'data': <String, Object?>{'unreadCount': 4},
        });
      });

      final repo = NotificationsRepository(dio);
      expect(await repo.fetchUnreadCount(), 4);
    });

    test('deleteNotification sends DELETE /v1/notifications/:id', () async {
      String? method;
      String? path;
      final dio = Dio(BaseOptions(baseUrl: 'https://api.onwaymarket.in'));
      dio.httpClientAdapter = _StubAdapter((options) async {
        method = options.method;
        path = options.path;
        return _jsonResponse(<String, Object?>{'ok': true});
      });

      final repo = NotificationsRepository(dio);
      await repo.deleteNotification('notif-123');
      expect(method, 'DELETE');
      expect(path, '/v1/notifications/notif-123');
    });
  });

  group('DeepLinkNormalizer & RoutePaths aliases', () {
    test('rewrites backend & push link aliases to canonical GoRouter paths', () {
      expect(DeepLinkNormalizer.normalize('/conversations/c1'), '/deals/c1');
      expect(DeepLinkNormalizer.normalize('/chat/c2'), '/deals/c2');
      expect(DeepLinkNormalizer.normalize('/chats/c3'), '/deals/c3');
      expect(DeepLinkNormalizer.normalize('/listings/L-99'), '/listing/L-99');
      expect(
        DeepLinkNormalizer.normalize('/actions/act-1'),
        RoutePaths.agentActionsInbox,
      );
      expect(
        DeepLinkNormalizer.normalize('/agent-actions/act-2'),
        RoutePaths.agentActionsInbox,
      );
      expect(
        DeepLinkNormalizer.normalize('/deals/agent-actions'),
        RoutePaths.agentActionsInbox,
      );
      expect(
        DeepLinkNormalizer.normalize('sellox://conversations/c1'),
        '/deals/c1',
      );
      expect(
        DeepLinkNormalizer.normalize('https://onwaymarket.in/listings/L-42'),
        '/listing/L-42',
      );
    });
  });

  group('AppNotificationItem parsing & resolveTargetRoute', () {
    test('fromJson parses entityType, entityId, and data', () {
      final item = AppNotificationItem.fromJson(<String, Object?>{
        'id': 'n-1',
        'type': 'OFFER_RECEIVED',
        'title': 'New offer',
        'body': 'Buyer offered ₹45,000',
        'entityType': 'conversation',
        'entityId': 'conv-77',
        'data': <String, Object?>{'amountPaise': 4500000},
        'isRead': false,
        'createdAt': '2026-12-28T10:00:00.000Z',
      });

      expect(item.entityType, 'conversation');
      expect(item.entityId, 'conv-77');
      expect(item.data?['amountPaise'], 4500000);
      expect(item.resolveTargetRoute(), '/deals/conv-77');
      expect(item.actionLabel(lookupAppLocalizations(const Locale('en'))), 'View offer');
    });

    test('resolves all 18 NotificationType values cleanly and never self-pushes /notifications', () {
      final all18 = <NotificationType>[
        NotificationType.newMatch,
        NotificationType.priceDrop,
        NotificationType.newMessage,
        NotificationType.offerReceived,
        NotificationType.offerUpdated,
        NotificationType.visitRequested,
        NotificationType.visitUpdated,
        NotificationType.visitReminder,
        NotificationType.listingExpiring,
        NotificationType.listingExpired,
        NotificationType.listingApproved,
        NotificationType.listingRejected,
        NotificationType.listingSoldWatched,
        NotificationType.agentActionPending,
        NotificationType.agentActionResult,
        NotificationType.reviewReceived,
        NotificationType.safetyAlert,
        NotificationType.system,
      ];

      expect(all18.length, 18);

      final expectedWithEntity = <NotificationType, String?>{
        NotificationType.newMatch: '/listing/ent-1',
        NotificationType.priceDrop: '/listing/ent-1',
        NotificationType.newMessage: '/deals/ent-1',
        NotificationType.offerReceived: '/deals/ent-1',
        NotificationType.offerUpdated: '/deals/ent-1',
        NotificationType.visitRequested: '/deals/ent-1',
        NotificationType.visitUpdated: '/deals/ent-1',
        NotificationType.visitReminder: '/deals/ent-1',
        NotificationType.listingExpiring: '/listing/ent-1',
        NotificationType.listingExpired: '/listing/ent-1',
        NotificationType.listingApproved: '/listing/ent-1',
        NotificationType.listingRejected: '/listing/ent-1',
        NotificationType.listingSoldWatched: '/listing/ent-1',
        NotificationType.agentActionPending: RoutePaths.agentActionsInbox,
        NotificationType.agentActionResult: RoutePaths.agentActionsInbox,
        NotificationType.reviewReceived: '/seller/ent-1',
        NotificationType.safetyAlert: RoutePaths.meSettings,
        NotificationType.system: null,
      };

      final expectedWithoutEntity = <NotificationType, String?>{
        NotificationType.newMatch: RoutePaths.meAlerts,
        NotificationType.priceDrop: RoutePaths.meSaved,
        NotificationType.newMessage: RoutePaths.deals,
        NotificationType.offerReceived: RoutePaths.deals,
        NotificationType.offerUpdated: RoutePaths.deals,
        NotificationType.visitRequested: RoutePaths.deals,
        NotificationType.visitUpdated: RoutePaths.deals,
        NotificationType.visitReminder: RoutePaths.deals,
        NotificationType.listingExpiring: RoutePaths.meListings,
        NotificationType.listingExpired: RoutePaths.meListings,
        NotificationType.listingApproved: RoutePaths.meListings,
        NotificationType.listingRejected: RoutePaths.meListings,
        NotificationType.listingSoldWatched: RoutePaths.meSaved,
        NotificationType.agentActionPending: RoutePaths.agentActionsInbox,
        NotificationType.agentActionResult: RoutePaths.agentActionsInbox,
        NotificationType.reviewReceived: RoutePaths.me,
        NotificationType.safetyAlert: RoutePaths.meSettings,
        NotificationType.system: null,
      };

      for (final type in all18) {
        final withEntity = AppNotificationItem(
          id: 'id-${type.wireValue}',
          type: type,
          title: 'Title',
          body: 'Body',
          entityId: 'ent-1',
          createdAt: DateTime.utc(2026, 12, 28),
        );
        final targetWithEntity = withEntity.resolveTargetRoute();
        expect(targetWithEntity, expectedWithEntity[type], reason: '${type.wireValue} with entityId');
        expect(targetWithEntity, isNot(RoutePaths.notifications));

        final withoutEntity = AppNotificationItem(
          id: 'id-no-ent-${type.wireValue}',
          type: type,
          title: 'Title',
          body: 'Body',
          createdAt: DateTime.utc(2026, 12, 28),
        );
        final targetWithoutEntity = withoutEntity.resolveTargetRoute();
        expect(targetWithoutEntity, expectedWithoutEntity[type], reason: '${type.wireValue} without entityId');
        expect(targetWithoutEntity, isNot(RoutePaths.notifications));

        // Even if a broken deepLink points to /notifications, never self-push /notifications.
        final selfPushAttempt = AppNotificationItem(
          id: 'id-self-${type.wireValue}',
          type: type,
          title: 'Title',
          body: 'Body',
          deepLink: '/notifications',
          createdAt: DateTime.utc(2026, 12, 28),
        );
        expect(
          selfPushAttempt.resolveTargetRoute(),
          isNot(RoutePaths.notifications),
        );
      }
    });

    test('SYSTEM notification routes by entityType when available, else null', () {
      final listingSystem = AppNotificationItem(
        id: 'sys-1',
        type: NotificationType.system,
        title: 'Listing notice',
        body: 'Updated',
        entityType: 'listing',
        entityId: 'L-5',
        createdAt: DateTime.utc(2026, 12, 28),
      );
      expect(listingSystem.resolveTargetRoute(), '/listing/L-5');

      final convSystem = AppNotificationItem(
        id: 'sys-2',
        type: NotificationType.system,
        title: 'Chat notice',
        body: 'Updated',
        entityType: 'conversation',
        entityId: 'C-5',
        createdAt: DateTime.utc(2026, 12, 28),
      );
      expect(convSystem.resolveTargetRoute(), '/deals/C-5');

      final referralSystem = AppNotificationItem(
        id: 'sys-3',
        type: NotificationType.system,
        title: 'Referral reward',
        body: 'Boost unlocked',
        entityType: 'referral',
        createdAt: DateTime.utc(2026, 12, 28),
      );
      expect(referralSystem.resolveTargetRoute(), RoutePaths.meReferrals);

      final plainSystem = AppNotificationItem(
        id: 'sys-4',
        type: NotificationType.system,
        title: 'Maintenance',
        body: 'Completed',
        createdAt: DateTime.utc(2026, 12, 28),
      );
      expect(plainSystem.resolveTargetRoute(), isNull);
      expect(plainSystem.actionLabel(lookupAppLocalizations(const Locale('en'))), isNull);
    });

    test('valid deepLink takes precedence and invalid deepLink falls back to type+entityId', () {
      final validDeepLink = AppNotificationItem(
        id: 'dl-1',
        type: NotificationType.newMessage,
        title: 'Hi',
        body: 'Message',
        deepLink: 'sellox://conversations/c-deep',
        entityId: 'c-fallback',
        createdAt: DateTime.utc(2026, 12, 28),
      );
      expect(validDeepLink.resolveTargetRoute(), '/deals/c-deep');

      final invalidDeepLink = AppNotificationItem(
        id: 'dl-2',
        type: NotificationType.priceDrop,
        title: 'Price dropped',
        body: 'Now cheaper',
        deepLink: '/unknown-route/xyz',
        entityId: 'L-77',
        createdAt: DateTime.utc(2026, 12, 28),
      );
      expect(invalidDeepLink.resolveTargetRoute(), '/listing/L-77');

      final explicitExplore = AppNotificationItem(
        id: 'dl-3',
        type: NotificationType.system,
        title: 'Explore',
        body: 'See nearby',
        deepLink: '/explore',
        createdAt: DateTime.utc(2026, 12, 28),
      );
      expect(explicitExplore.resolveTargetRoute(), RoutePaths.explore);
    });
  });

  group('PushRouter & PushMessagePayload', () {
    test('parses notificationId and invokes onMarkRead + onNavigate on background tap', () {
      String? navigated;
      String? markedRead;
      final router = PushRouter(
        onNavigate: (path) => navigated = path,
        onMarkRead: (id) => markedRead = id,
      );

      final payload = PushMessagePayload.fromMap(<String, Object?>{
        'notificationId': 'notif-99',
        'deepLink': 'sellox://conversations/conv-88',
        'title': 'New chat',
        'body': 'Is this still available?',
      });

      expect(payload.notificationId, 'notif-99');
      final action = router.handleBackgroundTap(payload);
      expect(action, isA<PushNavigate>());
      expect((action as PushNavigate).routerPath, '/deals/conv-88');
      expect(navigated, '/deals/conv-88');
      expect(markedRead, 'notif-99');
    });

    test('stores cold-start link and marks read', () {
      String? stored;
      String? markedRead;
      final router = PushRouter(
        onStoreColdStartLink: (path) => stored = path,
        onMarkRead: (id) => markedRead = id,
      );

      final payload = PushMessagePayload.fromMap(<String, Object?>{
        'notificationId': 'notif-100',
        'deepLink': '/listings/L-55',
      });

      final action = router.handleColdStartMessage(payload);
      expect(action, isA<PushStorePendingColdStart>());
      expect(stored, '/listing/L-55');
      expect(markedRead, 'notif-100');
    });
  });
}
