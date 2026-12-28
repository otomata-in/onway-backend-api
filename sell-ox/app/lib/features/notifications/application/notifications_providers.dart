import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/realtime/realtime_controller.dart';
import 'package:sellox/core/realtime/socket_service.dart';
import 'package:sellox/features/notifications/data/notifications_repository.dart';
import 'package:sellox/features/notifications/domain/notification_models.dart';

/// Live unread notification badge count synced with `/rt` `notification:new`.
class UnreadNotificationCountNotifier extends Notifier<int> {
  StreamSubscription<SocketEventEnvelope>? _sub;

  @override
  int build() {
    final socket = ref.watch(socketServiceProvider);
    _sub?.cancel();
    _sub = socket.events.listen((envelope) {
      if (envelope.event == SocketEvents.notificationNew) {
        final rawCount = envelope.payload['unreadNotifications'] ??
            envelope.payload['unreadCount'];
        if (rawCount is num) {
          state = rawCount.toInt().clamp(0, 9999);
        } else {
          state = (state + 1).clamp(0, 9999);
        }
      }
    });
    ref.onDispose(() {
      _sub?.cancel();
      _sub = null;
    });
    return 0;
  }

  void setCount(int count) {
    state = count < 0 ? 0 : count;
  }

  void increment() {
    state = (state + 1).clamp(0, 9999);
  }

  void decrement() {
    if (state > 0) {
      state = state - 1;
    }
  }

  void reset() {
    state = 0;
  }

  Future<void> refreshFromServer() async {
    try {
      final count = await ref.read(notificationsRepositoryProvider).fetchUnreadCount();
      state = count < 0 ? 0 : count;
    } on Object {
      // Retain last known count on transient network failure.
    }
  }
}

final unreadNotificationCountProvider =
    NotifierProvider<UnreadNotificationCountNotifier, int>(
  UnreadNotificationCountNotifier.new,
);

/// Toggle showing only unread notifications.
final notificationsUnreadOnlyProvider =
    StateProvider.autoDispose<bool>((ref) => false);

/// Cursor-paginated notifications inbox synced with live `notification:new` events.
class NotificationsController
    extends AutoDisposeAsyncNotifier<NotificationsPage> {
  StreamSubscription<SocketEventEnvelope>? _sub;

  @override
  Future<NotificationsPage> build() async {
    final unreadOnly = ref.watch(notificationsUnreadOnlyProvider);
    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);

    final socket = ref.watch(socketServiceProvider);
    unawaited(_sub?.cancel());
    _sub = socket.events.listen(_handleRealtimeEvent);
    ref.onDispose(() {
      _sub?.cancel();
      _sub = null;
    });

    final page = await ref.watch(notificationsRepositoryProvider).fetchNotifications(
          unreadOnly: unreadOnly,
          cancelToken: cancelToken,
        );
    unawaited(
      ref.read(unreadNotificationCountProvider.notifier).refreshFromServer(),
    );
    return page;
  }

  void _handleRealtimeEvent(SocketEventEnvelope envelope) {
    if (envelope.event != SocketEvents.notificationNew) return;
    final rawNotif = envelope.payload['notification'];
    if (rawNotif is! Map<Object?, Object?>) return;

    final incoming = AppNotificationItem.fromJson(Map<String, Object?>.from(rawNotif));
    if (incoming.id.isEmpty) return;

    final current = state.valueOrNull;
    if (current == null) return;
    if (current.items.any((e) => e.id == incoming.id)) return;

    state = AsyncData<NotificationsPage>(
      NotificationsPage(
        items: <AppNotificationItem>[incoming, ...current.items],
        nextCursor: current.nextCursor,
        hasMore: current.hasMore,
      ),
    );
  }

  Future<void> loadMore() async {
    final current = state.valueOrNull;
    if (current == null || !current.hasMore || current.nextCursor == null) {
      return;
    }
    final unreadOnly = ref.read(notificationsUnreadOnlyProvider);
    final nextPage =
        await ref.read(notificationsRepositoryProvider).fetchNotifications(
              unreadOnly: unreadOnly,
              cursor: current.nextCursor,
            );
    final existingIds = current.items.map((e) => e.id).toSet();
    final deduped = nextPage.items
        .where((e) => !existingIds.contains(e.id))
        .toList(growable: false);

    state = AsyncData<NotificationsPage>(
      NotificationsPage(
        items: <AppNotificationItem>[...current.items, ...deduped],
        nextCursor: nextPage.nextCursor,
        hasMore: nextPage.hasMore,
      ),
    );
  }

  Future<void> markAsRead(AppNotificationItem item) async {
    if (item.isRead) return;
    final current = state.valueOrNull;
    if (current != null) {
      state = AsyncData<NotificationsPage>(
        NotificationsPage(
          items: current.items
              .map((e) => e.id == item.id ? e.copyWith(isRead: true) : e)
              .toList(growable: false),
          nextCursor: current.nextCursor,
          hasMore: current.hasMore,
        ),
      );
      ref.read(unreadNotificationCountProvider.notifier).decrement();
    }

    try {
      await ref.read(notificationsRepositoryProvider).markRead(<String>[item.id]);
    } on Object {
      // Keep UI responsive; next refresh reconciles exact server state.
    }
  }

  Future<bool> deleteNotification(AppNotificationItem item) async {
    final previous = state.valueOrNull;
    final previousCount = ref.read(unreadNotificationCountProvider);
    if (previous != null) {
      state = AsyncData<NotificationsPage>(
        NotificationsPage(
          items: previous.items
              .where((e) => e.id != item.id)
              .toList(growable: false),
          nextCursor: previous.nextCursor,
          hasMore: previous.hasMore,
        ),
      );
      if (!item.isRead) {
        ref.read(unreadNotificationCountProvider.notifier).decrement();
      }
    }

    try {
      await ref.read(notificationsRepositoryProvider).deleteNotification(item.id);
      return true;
    } on Object {
      if (previous != null) {
        state = AsyncData<NotificationsPage>(previous);
        ref.read(unreadNotificationCountProvider.notifier).setCount(previousCount);
      }
      return false;
    }
  }

  Future<bool> markAllRead() async {
    final previous = state.valueOrNull;
    final previousCount = ref.read(unreadNotificationCountProvider);
    if (previous != null) {
      state = AsyncData<NotificationsPage>(
        NotificationsPage(
          items: previous.items
              .map((e) => e.copyWith(isRead: true))
              .toList(growable: false),
          nextCursor: previous.nextCursor,
          hasMore: previous.hasMore,
        ),
      );
      ref.read(unreadNotificationCountProvider.notifier).reset();
    }

    try {
      await ref.read(notificationsRepositoryProvider).markAllRead();
      return true;
    } on Object {
      if (previous != null) {
        state = AsyncData<NotificationsPage>(previous);
        ref.read(unreadNotificationCountProvider.notifier).setCount(previousCount);
      }
      return false;
    }
  }
}

final notificationsControllerProvider =
    AsyncNotifierProvider.autoDispose<NotificationsController, NotificationsPage>(
  NotificationsController.new,
);
