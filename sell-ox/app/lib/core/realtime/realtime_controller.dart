import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/auth/token_vault.dart';
import 'package:sellox/core/realtime/socket_service.dart';

/// Tracks the currently open `/deals/:conversationId` thread ID, if any.
final activeConversationIdProvider = StateProvider<String?>((ref) => null);

/// Overridable [SocketClientFactory] provider for unit tests.
final socketClientFactoryProvider = Provider<SocketClientFactory>((ref) {
  return defaultSocketClientFactory;
});

/// Canonical singleton [SocketService] provider bound to `/rt`.
final socketServiceProvider = Provider<SocketService>((ref) {
  final factory = ref.watch(socketClientFactoryProvider);
  final service = SocketService(clientFactory: factory);
  ref.onDispose(service.dispose);
  return service;
});

/// Binds [SocketService] lifecycle strictly to [AuthAuthenticated] and app
/// foreground/background transitions (`07 §9.1`).
///
/// - Connects `/rt` only when `authState is AuthAuthenticated` and app is active.
/// - Immediately disconnects on sign-out, guest state, or account suspension.
/// - Disconnects after [backgroundDisconnectDelay] (default `30s`) while paused.
/// - Forwards rotated JWT tokens from [TokenVault] via `auth:refresh`.
class RealtimeController {
  RealtimeController({
    required SocketService socketService,
    required TokenVault tokenVault,
    this.backgroundDisconnectDelay = const Duration(seconds: 30),
  })  : _socketService = socketService,
        _tokenVault = tokenVault {
    _unsubscribeTokenRefresh =
        _tokenVault.addOnTokenRefreshedListener((tokens) {
      if (_isAuthenticated) {
        _socketService.refreshAuthToken(tokens.accessToken);
      }
    });
  }

  final SocketService _socketService;
  final TokenVault _tokenVault;
  final Duration backgroundDisconnectDelay;

  VoidCallback? _unsubscribeTokenRefresh;
  Timer? _backgroundDisconnectTimer;
  bool _isAuthenticated = false;
  bool _isInBackground = false;
  bool _disposed = false;

  bool get isAuthenticated => _isAuthenticated;
  bool get isInBackground => _isInBackground;
  SocketConnectionState get connectionState => _socketService.state;

  /// Reacts to [authStateProvider] transitions.
  Future<void> onAuthStateChanged(AuthState authState) async {
    if (_disposed) {
      return;
    }
    if (authState is AuthAuthenticated) {
      _isAuthenticated = true;
      if (!_isInBackground) {
        await _connectWithStoredToken();
      }
      return;
    }

    _isAuthenticated = false;
    _cancelBackgroundTimer();
    _socketService.disconnect(clearRooms: true);
  }

  /// Reacts to [AppLifecycleState] changes from `WidgetsBindingObserver`.
  Future<void> onAppLifecycleStateChanged(AppLifecycleState lifecycle) async {
    if (_disposed) {
      return;
    }

    switch (lifecycle) {
      case AppLifecycleState.resumed:
      case AppLifecycleState.inactive:
        _isInBackground = false;
        _cancelBackgroundTimer();
        if (_isAuthenticated) {
          await _connectWithStoredToken();
        }
      case AppLifecycleState.paused:
      case AppLifecycleState.detached:
      case AppLifecycleState.hidden:
        _isInBackground = true;
        _scheduleBackgroundDisconnect();
    }
  }

  /// Keeps the active chat thread joined while connected.
  void onActiveConversationChanged(String? previousId, String? nextId) {
    if (previousId != null && previousId.isNotEmpty && previousId != nextId) {
      _socketService.leaveConversation(previousId);
    }
    if (nextId != null && nextId.isNotEmpty) {
      _socketService.joinConversation(nextId);
    }
  }

  Future<void> _connectWithStoredToken() async {
    final token = await _tokenVault.readAccessToken();
    if (_disposed || !_isAuthenticated || _isInBackground) {
      return;
    }
    if (token == null || token.trim().isEmpty) {
      _socketService.disconnect(clearRooms: true);
      return;
    }
    _socketService.connect(accessToken: token);
  }

  void _scheduleBackgroundDisconnect() {
    _cancelBackgroundTimer();
    if (backgroundDisconnectDelay <= Duration.zero) {
      _socketService.disconnect(clearRooms: false);
      return;
    }
    _backgroundDisconnectTimer = Timer(backgroundDisconnectDelay, () {
      if (!_disposed && _isInBackground) {
        _socketService.disconnect(clearRooms: false);
      }
    });
  }

  void _cancelBackgroundTimer() {
    _backgroundDisconnectTimer?.cancel();
    _backgroundDisconnectTimer = null;
  }

  void dispose() {
    if (_disposed) {
      return;
    }
    _disposed = true;
    _cancelBackgroundTimer();
    _unsubscribeTokenRefresh?.call();
    _unsubscribeTokenRefresh = null;
    _socketService.disconnect(clearRooms: true);
  }
}

/// Keep-alive Riverpod controller wiring [SocketService], [TokenVault],
/// [authStateProvider], and [activeConversationIdProvider] (`07 §9.1`).
final realtimeControllerProvider = Provider<RealtimeController>((ref) {
  final socketService = ref.watch(socketServiceProvider);
  final tokenVault = ref.watch(tokenVaultProvider);

  final controller = RealtimeController(
    socketService: socketService,
    tokenVault: tokenVault,
  );

  unawaited(controller.onAuthStateChanged(ref.read(authStateProvider)));

  ref.listen<AuthState>(authStateProvider, (_, next) {
    unawaited(controller.onAuthStateChanged(next));
  });

  ref.listen<String?>(activeConversationIdProvider, (prev, next) {
    controller.onActiveConversationChanged(prev, next);
  });

  ref.onDispose(controller.dispose);
  return controller;
});
