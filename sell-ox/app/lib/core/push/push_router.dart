import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/router/app_router.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/notifications/application/notifications_providers.dart';
import 'package:sellox/features/notifications/data/notifications_repository.dart';

/// Root [ScaffoldMessengerState] key attached to `MaterialApp.router` so
/// foreground push banners can render from anywhere in the app.
final GlobalKey<ScaffoldMessengerState> rootScaffoldMessengerKey =
    GlobalKey<ScaffoldMessengerState>(debugLabel: 'sellox_root_messenger');

/// Importance tier for logical Android notification channels (`04 §6`, `07 §9.2`).
enum NotificationChannelImportance {
  defaultImportance,
  high,
  max,
}

/// Bilingual metadata definition for one logical Android notification channel.
@immutable
class NotificationChannelDefinition {
  const NotificationChannelDefinition({
    required this.id,
    required this.nameEn,
    required this.nameMl,
    required this.descriptionEn,
    required this.descriptionMl,
    required this.importance,
  });

  final String id;
  final String nameEn;
  final String nameMl;
  final String descriptionEn;
  final String descriptionMl;
  final NotificationChannelImportance importance;
}

/// Canonical 6 Android notification channels (`04 §6`, `07 §9.2`).
abstract final class NotificationChannels {
  static const String messagesId = 'messages';
  static const String dealsId = 'deals';
  static const String alertsId = 'alerts';
  static const String agentActionsId = 'agent_actions';
  static const String safetyId = 'safety';
  static const String accountId = 'account';

  static const List<NotificationChannelDefinition> all =
      <NotificationChannelDefinition>[
    NotificationChannelDefinition(
      id: messagesId,
      nameEn: 'Messages',
      nameMl: 'സന്ദേശങ്ങൾ',
      descriptionEn: 'New buyer and seller chat messages.',
      descriptionMl: 'വാങ്ങുന്നവരുടെയും വിൽക്കുന്നവരുടെയും പുതിയ ചാറ്റ് സന്ദേശങ്ങൾ.',
      importance: NotificationChannelImportance.high,
    ),
    NotificationChannelDefinition(
      id: dealsId,
      nameEn: 'Deals & Offers',
      nameMl: 'ഡീലുകളും ഓഫറുകളും',
      descriptionEn: 'Price offers, counter-offers, and visit updates.',
      descriptionMl: 'വില ഓഫറുകൾ, കൗണ്ടർ-ഓഫറുകൾ, സന്ദർശന അപ്‌ഡേറ്റുകൾ.',
      importance: NotificationChannelImportance.high,
    ),
    NotificationChannelDefinition(
      id: alertsId,
      nameEn: 'Saved Search Alerts',
      nameMl: 'സേവ് ചെയ്ത തിരയൽ അലേർട്ടുകൾ',
      descriptionEn: 'New listings matching your saved searches and price drops.',
      descriptionMl: 'നിങ്ങൾ സേവ് ചെയ്ത തിരയലുകൾക്ക് അനുയോജ്യമായ പുതിയ ലിസ്റ്റിംഗുകൾ.',
      importance: NotificationChannelImportance.defaultImportance,
    ),
    NotificationChannelDefinition(
      id: agentActionsId,
      nameEn: 'AI Assistant Approvals',
      nameMl: 'AI അസിസ്റ്റന്റ് അനുമതികൾ',
      descriptionEn: 'Pending AI assistant actions awaiting your approval.',
      descriptionMl: 'നിങ്ങളുടെ അനുമതിക്കായി കാത്തിരിക്കുന്ന AI അസിസ്റ്റന്റ് നടപടികൾ.',
      importance: NotificationChannelImportance.high,
    ),
    NotificationChannelDefinition(
      id: safetyId,
      nameEn: 'Safety & Moderation',
      nameMl: 'സുരക്ഷയും മോഡറേഷനും',
      descriptionEn: 'Important listing moderation and account safety alerts.',
      descriptionMl: 'പ്രധാന ലിസ്റ്റിംഗ് മോഡറേഷനും അക്കൗണ്ട് സുരക്ഷാ അലേർട്ടുകളും.',
      importance: NotificationChannelImportance.max,
    ),
    NotificationChannelDefinition(
      id: accountId,
      nameEn: 'Account Updates',
      nameMl: 'അക്കൗണ്ട് അപ്‌ഡേറ്റുകൾ',
      descriptionEn: 'Verification, login, and general account notices.',
      descriptionMl: 'വെരിഫിക്കേഷൻ, ലോഗിൻ, പൊതു അക്കൗണ്ട് അറിയിപ്പുകൾ.',
      importance: NotificationChannelImportance.defaultImportance,
    ),
  ];

  static final Map<String, NotificationChannelDefinition> byId =
      <String, NotificationChannelDefinition>{
    for (final channel in all) channel.id: channel,
  };

  /// Resolves a channel ID safely, falling back to `account` for unknown IDs.
  static NotificationChannelDefinition resolve(String? rawId) {
    final normalized = rawId?.trim().toLowerCase();
    if (normalized != null && byId.containsKey(normalized)) {
      return byId[normalized]!;
    }
    return byId[accountId]!;
  }
}

/// Normalized FCM notification payload independent of `firebase_messaging` runtime types.
@immutable
class PushMessagePayload {
  const PushMessagePayload({
    this.messageId,
    this.notificationId,
    this.title,
    this.body,
    this.deepLink,
    this.conversationId,
    this.channelId,
    this.data = const <String, Object?>{},
  });

  /// Parses an FCM `RemoteMessage.data` map into a normalized [PushMessagePayload].
  factory PushMessagePayload.fromMap(
    Map<String, Object?> data, {
    String? messageId,
    String? title,
    String? body,
  }) {
    final rawNotifId =
        data['notificationId']?.toString() ?? data['id']?.toString();
    final rawDeepLink =
        data['deepLink']?.toString() ?? data['link']?.toString();
    final rawConvId = data['conversationId']?.toString();
    final rawChannel =
        data['channelId']?.toString() ?? data['channel']?.toString();

    return PushMessagePayload(
      messageId: messageId,
      notificationId: (rawNotifId != null && rawNotifId.trim().isNotEmpty)
          ? rawNotifId.trim()
          : null,
      title: title ?? data['title']?.toString(),
      body: body ?? data['body']?.toString(),
      deepLink: (rawDeepLink != null && rawDeepLink.trim().isNotEmpty)
          ? rawDeepLink
          : null,
      conversationId: (rawConvId != null && rawConvId.trim().isNotEmpty)
          ? rawConvId.trim()
          : null,
      channelId: rawChannel,
      data: Map<String, Object?>.unmodifiable(data),
    );
  }

  final String? messageId;
  final String? notificationId;
  final String? title;
  final String? body;
  final String? deepLink;
  final String? conversationId;
  final String? channelId;
  final Map<String, Object?> data;

  NotificationChannelDefinition get resolvedChannel =>
      NotificationChannels.resolve(channelId);
}

/// Decision returned by [PushRouter] for foreground, background, and cold-start taps.
@immutable
sealed class PushRouteAction {
  const PushRouteAction();
}

/// Navigate directly to the canonical GoRouter path.
final class PushNavigate extends PushRouteAction {
  const PushNavigate(this.routerPath);

  final String routerPath;
}

/// Suppress foreground visual banner because the matching chat thread is already open.
final class PushSuppressForeground extends PushRouteAction {
  const PushSuppressForeground(this.conversationId);

  final String conversationId;
}

/// Display a foreground banner/toast whose tap routes to [routerPath].
final class PushShowForegroundBanner extends PushRouteAction {
  const PushShowForegroundBanner({
    required this.payload,
    required this.channel,
    required this.routerPath,
  });

  final PushMessagePayload payload;
  final NotificationChannelDefinition channel;
  final String routerPath;
}

/// Store the cold-start target in `pendingDeepLinkProvider` until `/splash` completes.
final class PushStorePendingColdStart extends PushRouteAction {
  const PushStorePendingColdStart(this.routerPath);

  final String routerPath;
}

/// Unified FCM push channel registry and deep-link router (`07 §9.2`).
class PushRouter {
  PushRouter({
    void Function(String routerPath)? onNavigate,
    void Function(String routerPath)? onStoreColdStartLink,
    void Function(String notificationId)? onMarkRead,
    void Function(
      PushMessagePayload payload,
      NotificationChannelDefinition channel,
      String routerPath,
    )? onShowBanner,
  })  : _onNavigate = onNavigate,
        _onStoreColdStartLink = onStoreColdStartLink,
        _onMarkRead = onMarkRead,
        _onShowBanner = onShowBanner;

  final void Function(String routerPath)? _onNavigate;
  final void Function(String routerPath)? _onStoreColdStartLink;
  final void Function(String notificationId)? _onMarkRead;
  final void Function(
    PushMessagePayload payload,
    NotificationChannelDefinition channel,
    String routerPath,
  )? _onShowBanner;

  List<NotificationChannelDefinition> get channels => NotificationChannels.all;

  /// Resolves a push payload's target route through [DeepLinkNormalizer].
  ///
  /// Falls back to `/deals/:conversationId` when `deepLink` is absent and
  /// `conversationId` is present, and safely to `/explore` otherwise.
  String resolveRouterPath(PushMessagePayload payload) {
    final rawLink = payload.deepLink;
    if (rawLink != null && rawLink.trim().isNotEmpty) {
      return DeepLinkNormalizer.normalize(rawLink);
    }
    final convId = payload.conversationId;
    if (convId != null && convId.isNotEmpty) {
      return RoutePaths.dealThread(convId);
    }
    return RoutePaths.explore;
  }

  /// Handles foreground `FirebaseMessaging.onMessage`.
  ///
  /// Suppresses the visual banner if the user is already inside the matching
  /// `/deals/:conversationId` screen (Socket.IO updates the thread live).
  PushRouteAction handleForegroundMessage(
    PushMessagePayload payload, {
    String? activeConversationId,
  }) {
    final convId = payload.conversationId;
    if (convId != null &&
        convId.isNotEmpty &&
        activeConversationId != null &&
        activeConversationId == convId) {
      return PushSuppressForeground(convId);
    }

    final targetPath = resolveRouterPath(payload);
    final channel = payload.resolvedChannel;
    _onShowBanner?.call(payload, channel, targetPath);
    return PushShowForegroundBanner(
      payload: payload,
      channel: channel,
      routerPath: targetPath,
    );
  }

  /// Handles background notification tap (`FirebaseMessaging.onMessageOpenedApp`).
  PushRouteAction handleBackgroundTap(PushMessagePayload payload) {
    final notifId = payload.notificationId;
    if (notifId != null && notifId.isNotEmpty) {
      _onMarkRead?.call(notifId);
    }
    final targetPath = resolveRouterPath(payload);
    _onNavigate?.call(targetPath);
    return PushNavigate(targetPath);
  }

  /// Handles terminated cold-start notification (`FirebaseMessaging.getInitialMessage`).
  PushRouteAction handleColdStartMessage(PushMessagePayload payload) {
    final notifId = payload.notificationId;
    if (notifId != null && notifId.isNotEmpty) {
      _onMarkRead?.call(notifId);
    }
    final targetPath = resolveRouterPath(payload);
    _onStoreColdStartLink?.call(targetPath);
    return PushStorePendingColdStart(targetPath);
  }
}

/// Canonical [PushRouter] provider wired to `appRouterProvider`,
/// `pendingDeepLinkProvider`, `notificationsRepositoryProvider`,
/// `unreadNotificationCountProvider`, and [rootScaffoldMessengerKey].
final pushRouterProvider = Provider<PushRouter>((ref) {
  void markRead(String notificationId) {
    ref.read(unreadNotificationCountProvider.notifier).decrement();
    unawaited(
      ref
          .read(notificationsRepositoryProvider)
          .markRead(<String>[notificationId])
          .catchError((Object _) {}),
    );
  }

  void navigate(String path) {
    if (path.isEmpty) return;
    ref.read(appRouterProvider).push(path);
  }

  return PushRouter(
    onNavigate: navigate,
    onStoreColdStartLink: (path) {
      ref.read(pendingDeepLinkProvider.notifier).captureRaw(path);
    },
    onMarkRead: markRead,
    onShowBanner: (payload, channel, routerPath) {
      final messenger = rootScaffoldMessengerKey.currentState;
      if (messenger == null) return;
      final title = payload.title?.trim();
      final body = payload.body?.trim();
      final hasTitle = title != null && title.isNotEmpty;
      final hasBody = body != null && body.isNotEmpty;
      if (!hasTitle && !hasBody) return;

      messenger
        ..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(
            behavior: SnackBarBehavior.floating,
            duration: const Duration(seconds: 4),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                if (hasTitle)
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                if (hasBody)
                  Text(
                    body,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
              ],
            ),
            action: SnackBarAction(
              label: 'Open',
              onPressed: () {
                final notifId = payload.notificationId;
                if (notifId != null && notifId.isNotEmpty) {
                  markRead(notifId);
                }
                navigate(routerPath);
              },
            ),
          ),
        );
    },
  );
});
