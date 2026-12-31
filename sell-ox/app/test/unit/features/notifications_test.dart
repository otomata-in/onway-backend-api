import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/features/notifications/domain/notification_models.dart';
import 'package:sellox/features/notifications/presentation/notifications_strings.dart';

void main() {
  group('AppNotificationItem', () {
    test('normalizes sellox:// deep links via DeepLinkNormalizer', () {
      final match = AppNotificationItem.fromJson(<String, Object?>{
        'id': 'n1',
        'type': 'NEW_MATCH',
        'title': 'New plot nearby',
        'body': '10 cent plot in Kazhakkoottam',
        'deepLink': 'sellox://listing/SX-7K3P9Q',
        'isRead': false,
        'createdAt': '2026-12-22T10:00:00.000Z',
      });

      expect(match.type, NotificationType.newMatch);
      expect(match.isRead, isFalse);
      expect(match.resolveTargetRoute(), '/listing/SX-7K3P9Q');
    });

    test('blocks open-redirect deep links safely', () {
      final evil = AppNotificationItem.fromJson(<String, Object?>{
        'id': 'n2',
        'type': 'SYSTEM',
        'title': 'Alert',
        'body': 'Test',
        'deepLink': 'https://evil.example.com/phish',
        'createdAt': '2026-12-22T10:00:00.000Z',
      });

      expect(evil.resolveTargetRoute(), '/explore');
    });

    test('falls back deterministically by NotificationType when deepLink missing', () {
      final expiry = AppNotificationItem.fromJson(<String, Object?>{
        'id': 'n3',
        'type': 'LISTING_EXPIRING',
        'title': 'Expiring soon',
        'body': 'Renew your ad',
        'createdAt': '2026-12-22T10:00:00.000Z',
      });
      expect(expiry.resolveTargetRoute(), '/me/listings');

      final agent = AppNotificationItem.fromJson(<String, Object?>{
        'id': 'n4',
        'type': 'AGENT_ACTION_PENDING',
        'title': 'Approval needed',
        'body': 'Review AI offer',
        'createdAt': '2026-12-22T10:00:00.000Z',
      });
      expect(agent.resolveTargetRoute(), '/inbox/agent-actions');
    });

    test('computes unreadInPage accurately', () {
      final page = NotificationsPage(
        items: <AppNotificationItem>[
          AppNotificationItem.fromJson(<String, Object?>{
            'id': '1',
            'type': 'SYSTEM',
            'title': 'A',
            'body': 'B',
            'isRead': false,
            'createdAt': '2026-12-22T10:00:00.000Z',
          }),
          AppNotificationItem.fromJson(<String, Object?>{
            'id': '2',
            'type': 'SYSTEM',
            'title': 'C',
            'body': 'D',
            'isRead': true,
            'createdAt': '2026-12-22T09:00:00.000Z',
          }),
        ],
      );
      expect(page.unreadInPage, 1);
      expect(NotificationsStrings.of(lookupAppLocalizations(const Locale('en'))).markAllRead, 'Mark all read');
      expect(NotificationsStrings.of(lookupAppLocalizations(const Locale('ml'))).title, 'അറിയിപ്പുകൾ');
    });
  });
}
