import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:sellox/core/config/app_env.dart';
import 'package:socket_io_client/socket_io_client.dart' as io_client;

/// Canonical Socket.IO `/rt` event names (`00 §9`, `07 §9.1`).
abstract final class SocketEvents {
  // Server -> Client
  static const String messageNew = 'message:new';
  static const String messageRead = 'message:read';
  static const String messageAck = 'message:ack';
  static const String typing = 'typing';
  static const String offerUpdated = 'offer:updated';
  static const String visitUpdated = 'visit:updated';
  static const String conversationUpdated = 'conversation:updated';
  static const String notificationNew = 'notification:new';
  static const String agentActionNew = 'agent_action:new';
  static const String agentActionUpdated = 'agent_action:updated';
  static const String listingStatusChanged = 'listing:status_changed';

  // Client -> Server
  static const String authRefresh = 'auth:refresh';
  static const String conversationJoin = 'conversation:join';
  static const String conversationLeave = 'conversation:leave';
  static const String readAck = 'read:ack';
  static const String presencePing = 'presence:ping';

  /// All server -> client events subscribed by [SocketService].
  static const List<String> serverSubscribedEvents = <String>[
    messageNew,
    messageRead,
    messageAck,
    typing,
    offerUpdated,
    visitUpdated,
    conversationUpdated,
    notificationNew,
    agentActionNew,
    agentActionUpdated,
    listingStatusChanged,
  ];
}

/// Connection lifecycle state exposed by [SocketService].
enum SocketConnectionState {
  disconnected,
  connecting,
  connected,
  reconnecting,
}

/// Normalized event envelope emitted on [SocketService.events].
@immutable
class SocketEventEnvelope {
  const SocketEventEnvelope({
    required this.event,
    required this.payload,
    required this.receivedAtUtc,
  });

  final String event;
  final Map<String, Object?> payload;
  final DateTime receivedAtUtc;
}

/// Injectable low-level socket client contract isolating `socket_io_client` for tests.
abstract interface class SocketClientAdapter {
  void setAuth(Map<String, dynamic> auth);

  void on(String event, void Function(dynamic data) handler);

  void onConnect(void Function(dynamic data) handler);

  void onDisconnect(void Function(dynamic data) handler);

  void onConnectError(void Function(dynamic data) handler);

  void onReconnectAttempt(void Function(dynamic data) handler);

  void emit(String event, [dynamic data]);

  void connect();

  void disconnect();

  void dispose();
}

/// Production [SocketClientAdapter] backed by `package:socket_io_client`.
class IoSocketClientAdapter implements SocketClientAdapter {
  IoSocketClientAdapter(this._socket);

  final io_client.Socket _socket;

  @override
  void setAuth(Map<String, dynamic> auth) {
    _socket.auth = auth;
  }

  @override
  void on(String event, void Function(dynamic data) handler) {
    _socket.on(event, handler);
  }

  @override
  void onConnect(void Function(dynamic data) handler) {
    _socket.onConnect(handler);
  }

  @override
  void onDisconnect(void Function(dynamic data) handler) {
    _socket.onDisconnect(handler);
  }

  @override
  void onConnectError(void Function(dynamic data) handler) {
    _socket.onConnectError(handler);
  }

  @override
  void onReconnectAttempt(void Function(dynamic data) handler) {
    _socket.onReconnectAttempt(handler);
  }

  @override
  void emit(String event, [dynamic data]) {
    _socket.emit(event, data);
  }

  @override
  void connect() {
    _socket.connect();
  }

  @override
  void disconnect() {
    _socket.disconnect();
  }

  @override
  void dispose() {
    _socket.dispose();
  }
}

/// Factory creating a [SocketClientAdapter] connected to the `/rt` namespace.
typedef SocketClientFactory = SocketClientAdapter Function(
  String namespaceUrl,
  String accessToken,
);

/// Default production [SocketClientFactory] using `socket_io_client`.
SocketClientAdapter defaultSocketClientFactory(
  String namespaceUrl,
  String accessToken,
) {
  final socket = io_client.io(
    namespaceUrl,
    io_client.OptionBuilder()
        .setTransports(<String>['websocket', 'polling'])
        .disableAutoConnect()
        .enableReconnection()
        .setReconnectionDelay(1500)
        .setReconnectionDelayMax(15000)
        .setAuth(<String, dynamic>{'token': accessToken})
        .build(),
  );
  return IoSocketClientAdapter(socket);
}

/// Callback invoked when the `/rt` socket reconnects after a drop (`07 §9.1`).
typedef ReconnectCatchUpCallback = FutureOr<void> Function(
  Set<String> joinedConversationIds,
);

/// Wrapper around Socket.IO `/rt` namespace (`00 §9`, `07 §9.1`).
///
/// All domain writes (messages, offers, visits) go over REST; `/rt` handles
/// server fan-out, ephemeral typing indicators, read acks, and presence pings.
class SocketService {
  SocketService({
    String? rtBaseUrl,
    SocketClientFactory? clientFactory,
    this.typingThrottleDuration = const Duration(milliseconds: 1500),
    this.presencePingInterval = const Duration(seconds: 60),
    DateTime Function()? clock,
  })  : _namespaceUrl = normalizeRtNamespaceUrl(rtBaseUrl ?? AppEnv.rtBaseUrl),
        _clientFactory = clientFactory ?? defaultSocketClientFactory,
        _clock = clock ?? (() => DateTime.now().toUtc());

  /// Normalizes base host URL to `<origin>/rt` without duplicating `/rt`.
  static String normalizeRtNamespaceUrl(String rawBaseUrl) {
    var trimmed = rawBaseUrl.trim();
    while (trimmed.endsWith('/')) {
      trimmed = trimmed.substring(0, trimmed.length - 1);
    }
    if (trimmed.endsWith('/v1')) {
      trimmed = trimmed.substring(0, trimmed.length - 3);
    }
    if (trimmed.endsWith('/rt')) {
      return trimmed;
    }
    return '$trimmed/rt';
  }

  final String _namespaceUrl;
  final SocketClientFactory _clientFactory;
  final Duration typingThrottleDuration;
  final Duration presencePingInterval;
  final DateTime Function() _clock;

  final StreamController<SocketEventEnvelope> _eventController =
      StreamController<SocketEventEnvelope>.broadcast();
  final StreamController<SocketConnectionState> _stateController =
      StreamController<SocketConnectionState>.broadcast();

  final Set<String> _joinedRooms = <String>{};
  final Map<String, DateTime> _lastTypingSentAt = <String, DateTime>{};

  SocketClientAdapter? _client;
  SocketConnectionState _state = SocketConnectionState.disconnected;
  String? _currentAccessToken;
  bool _hasConnectedOnce = false;
  bool _disposed = false;
  Timer? _presenceTimer;
  ReconnectCatchUpCallback? _onReconnectCatchUp;

  String get namespaceUrl => _namespaceUrl;
  SocketConnectionState get state => _state;
  bool get isConnected => _state == SocketConnectionState.connected;
  Set<String> get joinedConversationIds =>
      Set<String>.unmodifiable(_joinedRooms);

  Stream<SocketEventEnvelope> get events => _eventController.stream;
  Stream<SocketConnectionState> get connectionStateChanges =>
      _stateController.stream;

  /// Registers the catch-up sync callback invoked after a reconnect (`07 §9.1`).
  void setOnReconnectCatchUp(ReconnectCatchUpCallback? callback) {
    _onReconnectCatchUp = callback;
  }

  /// Opens the `/rt` socket using [accessToken].
  void connect({required String accessToken}) {
    if (_disposed || accessToken.trim().isEmpty) {
      return;
    }
    _currentAccessToken = accessToken;

    if (_client != null) {
      _client!.setAuth(<String, dynamic>{'token': accessToken});
      if (_state == SocketConnectionState.connected ||
          _state == SocketConnectionState.connecting) {
        return;
      }
      _setState(SocketConnectionState.connecting);
      _client!.connect();
      return;
    }

    final client = _clientFactory(_namespaceUrl, accessToken);
    _client = client;
    _bindClientListeners(client);
    _setState(SocketConnectionState.connecting);
    client.connect();
  }

  /// Updates the live socket's JWT without tearing down the connection (`04 §4.2`).
  void refreshAuthToken(String newAccessToken) {
    if (_disposed || newAccessToken.trim().isEmpty) {
      return;
    }
    _currentAccessToken = newAccessToken;
    final client = _client;
    if (client == null) {
      return;
    }
    client.setAuth(<String, dynamic>{'token': newAccessToken});
    if (_state == SocketConnectionState.connected) {
      client.emit(SocketEvents.authRefresh, <String, Object?>{
        'token': newAccessToken,
      });
    }
  }

  /// Alias matching `07 §9.1` wording.
  void emitAuthRefresh(String newAccessToken) => refreshAuthToken(newAccessToken);

  /// Joins `conversation:{conversationId}` and tracks it for auto re-join on reconnect.
  void joinConversation(String conversationId) {
    final trimmed = conversationId.trim();
    if (trimmed.isEmpty) {
      return;
    }
    _joinedRooms.add(trimmed);
    if (_state == SocketConnectionState.connected) {
      _client?.emit(SocketEvents.conversationJoin, <String, Object?>{
        'conversationId': trimmed,
      });
    }
  }

  /// Leaves `conversation:{conversationId}`.
  void leaveConversation(String conversationId) {
    final trimmed = conversationId.trim();
    if (trimmed.isEmpty) {
      return;
    }
    _joinedRooms.remove(trimmed);
    if (_state == SocketConnectionState.connected) {
      _client?.emit(SocketEvents.conversationLeave, <String, Object?>{
        'conversationId': trimmed,
      });
    }
  }

  /// Emits a throttled `typing` indicator (`isTyping: true` is throttled per
  /// conversation by [typingThrottleDuration]; `isTyping: false` sends immediately).
  void emitTyping({
    required String conversationId,
    required bool isTyping,
  }) {
    final trimmed = conversationId.trim();
    if (trimmed.isEmpty || _state != SocketConnectionState.connected) {
      return;
    }

    if (isTyping) {
      final now = _clock();
      final last = _lastTypingSentAt[trimmed];
      if (last != null && now.difference(last) < typingThrottleDuration) {
        return;
      }
      _lastTypingSentAt[trimmed] = now;
    } else {
      _lastTypingSentAt.remove(trimmed);
    }

    _client?.emit(SocketEvents.typing, <String, Object?>{
      'conversationId': trimmed,
      'isTyping': isTyping,
    });
  }

  /// Emits `read:ack` for a conversation thread.
  void emitReadAck({
    required String conversationId,
    required String lastReadMessageId,
  }) {
    if (_state != SocketConnectionState.connected) {
      return;
    }
    final conv = conversationId.trim();
    final msg = lastReadMessageId.trim();
    if (conv.isEmpty || msg.isEmpty) {
      return;
    }
    _client?.emit(SocketEvents.readAck, <String, Object?>{
      'conversationId': conv,
      'lastReadMessageId': msg,
    });
  }

  /// Emits an immediate `presence:ping` heartbeat.
  void emitPresencePing() {
    if (_state != SocketConnectionState.connected) {
      return;
    }
    _client?.emit(SocketEvents.presencePing, <String, Object?>{
      'ts': _clock().toIso8601String(),
    });
  }

  /// Disconnects `/rt`, cancels presence pings, and clears tracked rooms.
  void disconnect({bool clearRooms = true}) {
    _stopPresenceTimer();
    if (clearRooms) {
      _joinedRooms.clear();
    }
    _lastTypingSentAt.clear();
    _hasConnectedOnce = false;
    _currentAccessToken = null;
    final client = _client;
    if (client != null) {
      client.disconnect();
    }
    _setState(SocketConnectionState.disconnected);
  }

  void _bindClientListeners(SocketClientAdapter client) {
    client.onConnect((_) {
      final isReconnect = _hasConnectedOnce;
      _hasConnectedOnce = true;
      _setState(SocketConnectionState.connected);
      _startPresenceTimer();

      // Re-join any active conversation rooms.
      for (final roomId in _joinedRooms) {
        client.emit(SocketEvents.conversationJoin, <String, Object?>{
          'conversationId': roomId,
        });
      }

      if (isReconnect) {
        final callback = _onReconnectCatchUp;
        if (callback != null) {
          unawaited(Future<void>.sync(
            () => callback(Set<String>.unmodifiable(_joinedRooms)),
          ));
        }
      }
    });

    client.onDisconnect((_) {
      _stopPresenceTimer();
      if (_currentAccessToken != null) {
        _setState(SocketConnectionState.reconnecting);
      } else {
        _setState(SocketConnectionState.disconnected);
      }
    });

    client.onReconnectAttempt((_) {
      _setState(SocketConnectionState.reconnecting);
    });

    client.onConnectError((_) {
      _stopPresenceTimer();
      _setState(
        _currentAccessToken != null
            ? SocketConnectionState.reconnecting
            : SocketConnectionState.disconnected,
      );
    });

    for (final eventName in SocketEvents.serverSubscribedEvents) {
      client.on(eventName, (dynamic data) {
        if (_disposed || _eventController.isClosed) {
          return;
        }
        final mapPayload = data is Map
            ? Map<String, Object?>.from(data)
            : <String, Object?>{'value': data};
        _eventController.add(
          SocketEventEnvelope(
            event: eventName,
            payload: mapPayload,
            receivedAtUtc: _clock(),
          ),
        );
      });
    }
  }

  void _startPresenceTimer() {
    _stopPresenceTimer();
    if (presencePingInterval <= Duration.zero) {
      return;
    }
    _presenceTimer = Timer.periodic(presencePingInterval, (_) {
      emitPresencePing();
    });
  }

  void _stopPresenceTimer() {
    _presenceTimer?.cancel();
    _presenceTimer = null;
  }

  void _setState(SocketConnectionState next) {
    if (_state == next) {
      return;
    }
    _state = next;
    if (!_disposed && !_stateController.isClosed) {
      _stateController.add(next);
    }
  }

  void dispose() {
    if (_disposed) {
      return;
    }
    _disposed = true;
    _stopPresenceTimer();
    _client?.dispose();
    _client = null;
    _joinedRooms.clear();
    _lastTypingSentAt.clear();
    unawaited(_eventController.close());
    unawaited(_stateController.close());
  }
}
