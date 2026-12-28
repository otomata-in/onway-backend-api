import 'dart:async';

import 'package:dio/dio.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/push/push_router.dart';
import 'package:sellox/core/realtime/realtime_controller.dart';
import 'package:sellox/features/notifications/application/notifications_providers.dart';

/// Manages Firebase Cloud Messaging (FCM) initialization, permission request,
/// push token registration (`POST /v1/me/devices`), and foreground/background/
/// cold-start push routing via [PushRouter].
///
/// All Firebase calls are safely wrapped in `try/catch` so unit tests and
/// devices without Google Play Services never crash.
class FcmService {
  FcmService(this._ref);

  final Ref _ref;

  bool _initialized = false;
  bool _initializing = false;
  bool _disposed = false;
  String? _lastRegisteredToken;

  StreamSubscription<String>? _tokenRefreshSub;
  StreamSubscription<RemoteMessage>? _onMessageSub;
  StreamSubscription<RemoteMessage>? _onMessageOpenedAppSub;

  bool get isInitialized => _initialized;

  /// Initializes Firebase + FCM listeners and registers the current device token.
  /// Safe to call multiple times (idempotent once initialized, re-syncs token if
  /// already initialized).
  Future<void> initialize() async {
    if (_disposed || _initializing) return;
    if (_initialized) {
      await _syncCurrentTokenSafely();
      return;
    }

    _initializing = true;
    try {
      if (Firebase.apps.isEmpty) {
        await Firebase.initializeApp();
      }

      final messaging = FirebaseMessaging.instance;

      await messaging.requestPermission(
        alert: true,
        badge: true,
        sound: true,
      );

      final token = await messaging.getToken();
      if (token != null && token.trim().isNotEmpty) {
        await _registerDeviceToken(token.trim());
      }

      await _tokenRefreshSub?.cancel();
      _tokenRefreshSub = messaging.onTokenRefresh.listen(
        (String refreshedToken) {
          if (_disposed || refreshedToken.trim().isEmpty) return;
          unawaited(_registerDeviceToken(refreshedToken.trim()));
        },
        onError: (Object _) {},
      );

      await _onMessageSub?.cancel();
      _onMessageSub = FirebaseMessaging.onMessage.listen(
        _handleForegroundRemoteMessage,
        onError: (Object _) {},
      );

      await _onMessageOpenedAppSub?.cancel();
      _onMessageOpenedAppSub = FirebaseMessaging.onMessageOpenedApp.listen(
        _handleBackgroundOpenedRemoteMessage,
        onError: (Object _) {},
      );

      final initialMessage = await messaging.getInitialMessage();
      if (initialMessage != null && !_disposed) {
        _handleColdStartRemoteMessage(initialMessage);
      }

      _initialized = true;
    } on Object {
      // Gracefully degrade on unit tests, desktop, or devices without GMS.
    } finally {
      _initializing = false;
    }
  }

  Future<void> _syncCurrentTokenSafely() async {
    try {
      final token = await FirebaseMessaging.instance.getToken();
      if (token != null && token.trim().isNotEmpty) {
        await _registerDeviceToken(token.trim());
      }
    } on Object {
      // Best-effort token re-sync.
    }
  }

  Future<void> _registerDeviceToken(String pushToken) async {
    if (_disposed || pushToken.length < 20) return;
    if (_lastRegisteredToken == pushToken) return;

    try {
      final dio = _ref.read(apiDioProvider);
      final meta = _ref.read(clientPlatformMetadataProvider);
      final locale = _ref.read(localeProvider);
      final platform = _resolveBackendPlatform(meta.platform);
      final deviceId = (meta.deviceId != null && meta.deviceId!.trim().length >= 4)
          ? meta.deviceId!.trim()
          : 'sellox-${meta.platform}-device';

      await dio.post<Object?>(
        Endpoints.meDevices,
        data: <String, Object?>{
          'deviceId': deviceId,
          'pushToken': pushToken,
          'platform': platform,
          'appVersion': meta.appVersion.isNotEmpty ? meta.appVersion : '1.0.0',
          'locale': locale.languageCode == 'ml' ? 'ml' : 'en',
        },
        options: Options(
          sendTimeout: const Duration(seconds: 10),
          receiveTimeout: const Duration(seconds: 10),
        ),
      );
      _lastRegisteredToken = pushToken;
    } on Object {
      // Best-effort registration; retried on next login or token refresh.
    }
  }

  static String _resolveBackendPlatform(String rawPlatform) {
    switch (rawPlatform.trim().toLowerCase()) {
      case 'ios':
        return 'IOS';
      case 'web':
        return 'WEB';
      case 'android':
      default:
        return 'ANDROID';
    }
  }

  void _handleForegroundRemoteMessage(RemoteMessage message) {
    if (_disposed) return;
    final payload = _toPayload(message);
    _ref.read(unreadNotificationCountProvider.notifier).increment();
    final activeConvId = _ref.read(activeConversationIdProvider);
    _ref.read(pushRouterProvider).handleForegroundMessage(
          payload,
          activeConversationId: activeConvId,
        );
  }

  void _handleBackgroundOpenedRemoteMessage(RemoteMessage message) {
    if (_disposed) return;
    final payload = _toPayload(message);
    _ref.read(pushRouterProvider).handleBackgroundTap(payload);
  }

  void _handleColdStartRemoteMessage(RemoteMessage message) {
    if (_disposed) return;
    final payload = _toPayload(message);
    _ref.read(pushRouterProvider).handleColdStartMessage(payload);
  }

  static PushMessagePayload _toPayload(RemoteMessage message) {
    final normalizedData = <String, Object?>{
      for (final entry in message.data.entries) entry.key: entry.value,
    };
    return PushMessagePayload.fromMap(
      normalizedData,
      messageId: message.messageId,
      title: message.notification?.title,
      body: message.notification?.body,
    );
  }

  /// Resets cached registration state on sign-out so the next account registers cleanly.
  void onSignedOut() {
    _lastRegisteredToken = null;
  }

  @visibleForTesting
  void dispose() {
    if (_disposed) return;
    _disposed = true;
    unawaited(_tokenRefreshSub?.cancel());
    unawaited(_onMessageSub?.cancel());
    unawaited(_onMessageOpenedAppSub?.cancel());
    _tokenRefreshSub = null;
    _onMessageSub = null;
    _onMessageOpenedAppSub = null;
  }
}

final fcmServiceProvider = Provider<FcmService>((ref) {
  final service = FcmService(ref);
  ref.onDispose(service.dispose);
  return service;
});
