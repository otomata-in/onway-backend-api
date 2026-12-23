import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/models/token_pair.dart';
import 'package:sellox/core/api/upload/presigned_upload_manager.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/token_vault.dart';
import 'package:sellox/core/realtime/push_router.dart';
import 'package:sellox/core/realtime/realtime_controller.dart';
import 'package:sellox/core/realtime/socket_service.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';

class _EmittedEvent {
  const _EmittedEvent(this.event, this.data);
  final String event;
  final dynamic data;
}

class _FakeSocketClientAdapter implements SocketClientAdapter {
  _FakeSocketClientAdapter(this.namespaceUrl, this.initialToken)
      : lastAuth = <String, dynamic>{'token': initialToken};

  final String namespaceUrl;
  final String initialToken;
  Map<String, dynamic> lastAuth;

  final Map<String, List<void Function(dynamic)>> handlers =
      <String, List<void Function(dynamic)>>{};
  final List<_EmittedEvent> emitted = <_EmittedEvent>[];

  void Function(dynamic)? _onConnect;
  void Function(dynamic)? _onDisconnect;
  void Function(dynamic)? _onConnectError;
  void Function(dynamic)? _onReconnectAttempt;

  int connectCalls = 0;
  int disconnectCalls = 0;
  int disposeCalls = 0;

  @override
  void setAuth(Map<String, dynamic> auth) {
    lastAuth = Map<String, dynamic>.from(auth);
  }

  @override
  void on(String event, void Function(dynamic data) handler) {
    handlers.putIfAbsent(event, () => <void Function(dynamic)>[]).add(handler);
  }

  @override
  void onConnect(void Function(dynamic data) handler) {
    _onConnect = handler;
  }

  @override
  void onDisconnect(void Function(dynamic data) handler) {
    _onDisconnect = handler;
  }

  @override
  void onConnectError(void Function(dynamic data) handler) {
    _onConnectError = handler;
  }

  @override
  void onReconnectAttempt(void Function(dynamic data) handler) {
    _onReconnectAttempt = handler;
  }

  @override
  void emit(String event, [dynamic data]) {
    emitted.add(_EmittedEvent(event, data));
  }

  @override
  void connect() {
    connectCalls++;
  }

  @override
  void disconnect() {
    disconnectCalls++;
  }

  @override
  void dispose() {
    disposeCalls++;
  }

  void simulateConnect() => _onConnect?.call(null);
  void simulateDisconnect() => _onDisconnect?.call('transport close');
  void simulateConnectError() => _onConnectError?.call('timeout');
  void simulateReconnectAttempt() => _onReconnectAttempt?.call(1);
  void simulateServerEvent(String event, dynamic data) {
    for (final fn in handlers[event] ?? const <void Function(dynamic)>[]) {
      fn(data);
    }
  }
}

class _StubHttpClientAdapter implements HttpClientAdapter {
  _StubHttpClientAdapter(this.handler);

  final Future<ResponseBody> Function(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) handler;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) {
    return handler(options, requestStream, cancelFuture);
  }

  @override
  void close({bool force = false}) {}
}

ResponseBody _jsonResponse(Map<String, Object?> body, int statusCode) {
  return ResponseBody.fromString(
    jsonEncode(body),
    statusCode,
    headers: <String, List<String>>{
      Headers.contentTypeHeader: <String>['application/json'],
    },
  );
}

void main() {
  group('SocketService', () {
    test('normalizes /rt namespace URL cleanly', () {
      expect(
        SocketService.normalizeRtNamespaceUrl('http://localhost:4100/v1/'),
        'http://localhost:4100/rt',
      );
      expect(
        SocketService.normalizeRtNamespaceUrl('https://api.onwaymarket.in/rt'),
        'https://api.onwaymarket.in/rt',
      );
      expect(
        SocketService.normalizeRtNamespaceUrl('https://api.onwaymarket.in'),
        'https://api.onwaymarket.in/rt',
      );
    });

    test('handles auth:refresh, rooms, throttled typing, read:ack & reconnect catch-up', () async {
      late _FakeSocketClientAdapter fake;
      var now = DateTime.utc(2026, 12, 22, 12, 0, 0);
      final caughtUpRooms = <Set<String>>[];

      final service = SocketService(
        rtBaseUrl: 'http://localhost:4100',
        typingThrottleDuration: const Duration(milliseconds: 1500),
        presencePingInterval: Duration.zero,
        clock: () => now,
        clientFactory: (url, token) {
          fake = _FakeSocketClientAdapter(url, token);
          return fake;
        },
      );
      service.setOnReconnectCatchUp((rooms) {
        caughtUpRooms.add(rooms);
      });

      service.connect(accessToken: 'jwt-1');
      expect(fake.namespaceUrl, 'http://localhost:4100/rt');
      expect(service.state, SocketConnectionState.connecting);

      fake.simulateConnect();
      expect(service.isConnected, isTrue);

      // auth:refresh
      service.refreshAuthToken('jwt-2');
      expect(fake.lastAuth['token'], 'jwt-2');
      expect(
        fake.emitted.where((e) => e.event == SocketEvents.authRefresh).single.data,
        <String, Object?>{'token': 'jwt-2'},
      );

      // join / leave
      service.joinConversation('conv-1');
      expect(service.joinedConversationIds, <String>{'conv-1'});
      expect(fake.emitted.last.event, SocketEvents.conversationJoin);

      // Throttled typing
      service.emitTyping(conversationId: 'conv-1', isTyping: true);
      now = now.add(const Duration(milliseconds: 500));
      service.emitTyping(conversationId: 'conv-1', isTyping: true); // throttled
      now = now.add(const Duration(milliseconds: 1200));
      service.emitTyping(conversationId: 'conv-1', isTyping: true); // allowed
      service.emitTyping(conversationId: 'conv-1', isTyping: false); // immediate

      final typingEvents =
          fake.emitted.where((e) => e.event == SocketEvents.typing).toList();
      expect(typingEvents.length, 3);
      expect((typingEvents[2].data as Map)['isTyping'], isFalse);

      // read:ack & presence:ping
      service.emitReadAck(conversationId: 'conv-1', lastReadMessageId: 'msg-9');
      service.emitPresencePing();
      expect(
        fake.emitted.where((e) => e.event == SocketEvents.readAck).length,
        1,
      );
      expect(
        fake.emitted.where((e) => e.event == SocketEvents.presencePing).length,
        1,
      );

      // Reconnect re-joins rooms & triggers catch-up hook.
      fake.simulateDisconnect();
      expect(service.state, SocketConnectionState.reconnecting);
      fake.emitted.clear();
      fake.simulateConnect();
      expect(
        fake.emitted
            .where((e) => e.event == SocketEvents.conversationJoin)
            .single
            .data,
        <String, Object?>{'conversationId': 'conv-1'},
      );
      expect(caughtUpRooms, <Set<String>>[
        <String>{'conv-1'},
      ]);

      // Incoming event broadcast
      final receivedFuture = service.events.first;
      fake.simulateServerEvent(SocketEvents.messageNew, <String, Object?>{
        'conversationId': 'conv-1',
        'message': <String, Object?>{'id': 'msg-10'},
      });
      final received = await receivedFuture;
      expect(received.event, SocketEvents.messageNew);
      expect(received.payload['conversationId'], 'conv-1');

      service.leaveConversation('conv-1');
      expect(service.joinedConversationIds, isEmpty);
      service.dispose();
    });
  });

  group('RealtimeController', () {
    test('binds SocketService strictly to AuthAuthenticated and handles background timeout', () async {
      _FakeSocketClientAdapter? fake;
      final vault = TokenVault(storage: InMemorySecureKeyValueStore());
      await vault.saveSession(
        tokens: const AuthTokens(accessToken: 'tok-a', refreshToken: 'ref-a'),
        userId: 'user-1',
      );

      final socketService = SocketService(
        presencePingInterval: Duration.zero,
        clientFactory: (url, token) {
          fake = _FakeSocketClientAdapter(url, token);
          return fake!;
        },
      );
      final controller = RealtimeController(
        socketService: socketService,
        tokenVault: vault,
        backgroundDisconnectDelay: const Duration(milliseconds: 50),
      );

      // Guest -> never connects.
      await controller.onAuthStateChanged(const AuthGuest());
      expect(fake, isNull);

      // Authenticated -> connects with TokenVault token.
      await controller.onAuthStateChanged(
        const AuthAuthenticated(
          user: AuthUserSummary(id: 'user-1', displayName: 'Asha'),
        ),
      );
      expect(fake, isNotNull);
      expect(fake!.connectCalls, 1);
      fake!.simulateConnect();

      // Token rotation -> emits auth:refresh.
      await vault.onTokenRefreshed(
        const AuthTokens(accessToken: 'tok-b', refreshToken: 'ref-b'),
      );
      expect(
        fake!.emitted.where((e) => e.event == SocketEvents.authRefresh).single.data,
        <String, Object?>{'token': 'tok-b'},
      );

      // Background pause triggers disconnect after delay.
      await controller.onAppLifecycleStateChanged(AppLifecycleState.paused);
      await Future<void>.delayed(const Duration(milliseconds: 80));
      expect(fake!.disconnectCalls, greaterThanOrEqualTo(1));

      // Sign-out clears rooms & disconnects.
      controller.onActiveConversationChanged(null, 'conv-9');
      await controller.onAuthStateChanged(const AuthGuest());
      expect(socketService.joinedConversationIds, isEmpty);

      controller.dispose();
      socketService.dispose();
    });
  });

  group('PushRouter', () {
    test('registers 6 bilingual canonical Android channels', () {
      expect(NotificationChannels.all.length, 6);
      expect(
        NotificationChannels.all.map((c) => c.id).toList(),
        <String>[
          'messages',
          'deals',
          'alerts',
          'agent_actions',
          'safety',
          'account',
        ],
      );
      for (final ch in NotificationChannels.all) {
        expect(ch.nameEn, isNotEmpty);
        expect(ch.nameMl, isNotEmpty);
        expect(ch.descriptionEn, isNotEmpty);
        expect(ch.descriptionMl, isNotEmpty);
      }
      expect(NotificationChannels.resolve('unknown').id, 'account');
    });

    test('suppresses foreground banner when active thread matches and routes taps via DeepLinkNormalizer', () {
      final navigated = <String>[];
      final banners = <String>[];
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final router = PushRouter(
        onNavigate: navigated.add,
        onShowBanner: (_, __, path) => banners.add(path),
        onStoreColdStartLink: (path) =>
            container.read(pendingDeepLinkProvider.notifier).captureRaw(path),
      );

      final msgPayload = PushMessagePayload.fromMap(
        const <String, Object?>{
          'channelId': 'messages',
          'conversationId': 'conv-42',
          'deepLink': 'sellox://deals/conv-42',
        },
        title: 'New message',
        body: 'Is it still available?',
      );

      // Foreground in same thread -> suppressed.
      final suppressed = router.handleForegroundMessage(
        msgPayload,
        activeConversationId: 'conv-42',
      );
      expect(suppressed, isA<PushSuppressForeground>());
      expect(banners, isEmpty);

      // Foreground in different thread -> shows banner.
      final shown = router.handleForegroundMessage(
        msgPayload,
        activeConversationId: 'conv-99',
      );
      expect(shown, isA<PushShowForegroundBanner>());
      expect((shown as PushShowForegroundBanner).routerPath, '/deals/conv-42');
      expect(banners, <String>['/deals/conv-42']);

      // Background tap with malicious external link -> falls back to /explore.
      final badTap = router.handleBackgroundTap(
        PushMessagePayload.fromMap(
          const <String, Object?>{'deepLink': 'https://evil.example/phish'},
        ),
      );
      expect((badTap as PushNavigate).routerPath, '/explore');

      // Cold start stores normalized path in pendingDeepLinkProvider.
      final cold = router.handleColdStartMessage(
        PushMessagePayload.fromMap(
          const <String, Object?>{
            'deepLink': 'sellox://inbox/agent-actions',
            'channelId': 'agent_actions',
          },
        ),
      );
      expect((cold as PushStorePendingColdStart).routerPath, '/inbox/agent-actions');
      expect(
        container.read(pendingDeepLinkProvider.notifier).consume(),
        '/inbox/agent-actions',
      );
    });
  });

  group('PresignedUploadManager', () {
    test('rejects image/svg+xml and oversized >15 MiB payloads before network', () async {
      final apiDio = createApiDio(
        baseUrl: 'http://localhost:4100',
        tokenStore: InMemoryTokenStoreDelegate(),
        resolveLanguageCode: () => 'en',
        httpClientAdapter: _StubHttpClientAdapter(
          (_, __, ___) async => _jsonResponse(<String, Object?>{}, 500),
        ),
      );
      final storageDio = createStorageDio(
        httpClientAdapter: _StubHttpClientAdapter(
          (_, __, ___) async => ResponseBody.fromString('', 500),
        ),
      );
      final manager = PresignedUploadManager(apiDio: apiDio, storageDio: storageDio);

      final svgResult = await manager.enqueue(
        UploadTaskRequest(
          localAssetId: 'svg-1',
          fileName: 'xss.svg',
          mimeType: 'image/svg+xml',
          bytes: Uint8List.fromList(<int>[1, 2, 3]),
        ),
      );
      expect(svgResult.stage, MediaUploadStage.failed);
      expect(svgResult.failure?.errorCode, ApiErrorCode.unsupportedMediaType);

      final bigResult = await manager.enqueue(
        UploadTaskRequest(
          localAssetId: 'big-1',
          fileName: 'huge.jpg',
          mimeType: 'image/jpeg',
          bytes: Uint8List(kMaxMediaUploadBytes + 1),
        ),
      );
      expect(bigResult.stage, MediaUploadStage.failed);
      expect(bigResult.failure?.errorCode, ApiErrorCode.payloadTooLarge);
      manager.dispose();
    });

    test('enforces concurrency-2, strips auth headers on PUT, retries transient 503 & re-presigns near expiry', () async {
      final now = DateTime.utc(2026, 12, 22, 12, 0, 0);
      var presignCount = 0;
      var completeCount = 0;
      var firstAssetPutAttempts = 0;
      final storageAuthHeadersSeen = <Object?>[];

      final apiDio = createApiDio(
        baseUrl: 'http://localhost:4100',
        tokenStore: InMemoryTokenStoreDelegate(
          initialTokens: const AuthTokens(
            accessToken: 'secret-jwt',
            refreshToken: 'secret-ref',
          ),
        ),
        resolveLanguageCode: () => 'en',
        httpClientAdapter: _StubHttpClientAdapter((options, _, __) async {
          if (options.path.endsWith('/upload-url')) {
            presignCount++;
            final idx = presignCount;
            // First presign expires in 15s (inside 20s safety margin) to exercise re-presign on retry.
            final ttl = idx == 1 ? const Duration(seconds: 15) : const Duration(seconds: 300);
            return _jsonResponse(<String, Object?>{
              'data': <String, Object?>{
                'mediaId': 'media-$idx',
                'uploadUrl': 'https://r2.onwaymarket.in/upload/$idx',
                'requiredHeaders': <String, Object?>{
                  'Content-Type': 'image/jpeg',
                  'Authorization': 'should-be-stripped',
                },
                'expiresAt': now.add(ttl).toIso8601String(),
              },
            }, 201);
          }
          if (options.path.endsWith('/complete')) {
            completeCount++;
            return _jsonResponse(<String, Object?>{
              'data': <String, Object?>{'id': 'media-x', 'status': 'PROCESSING'},
            }, 202);
          }
          return _jsonResponse(<String, Object?>{}, 404);
        }),
      );

      final storageDio = createStorageDio(
        httpClientAdapter: _StubHttpClientAdapter((options, stream, __) async {
          if (stream != null) {
            await stream.drain<void>();
          }
          storageAuthHeadersSeen.add(options.headers['Authorization']);
          storageAuthHeadersSeen.add(options.headers['authorization']);
          await Future<void>.delayed(const Duration(milliseconds: 20));

          if (options.path.endsWith('/upload/1')) {
            firstAssetPutAttempts++;
            if (firstAssetPutAttempts == 1) {
              return ResponseBody.fromString('Service Unavailable', 503);
            }
          }

          return ResponseBody.fromString(
            '',
            200,
            headers: <String, List<String>>{
              'etag': <String>['"etag-ok"'],
            },
          );
        }),
      );

      final manager = PresignedUploadManager(
        apiDio: apiDio,
        storageDio: storageDio,
        maxConcurrency: 2,
        delayFn: (_) async {},
        clock: () => now,
      );

      final futures = List<Future<MediaUploadState>>.generate(
        5,
        (i) => manager.enqueue(
          UploadTaskRequest(
            localAssetId: 'img-$i',
            fileName: 'photo_$i.jpg',
            mimeType: 'image/jpeg',
            bytes: Uint8List.fromList(<int>[1, 2, 3, i]),
          ),
        ),
      );

      final results = await Future.wait(futures);

      expect(manager.peakActiveCount, 2);
      expect(results.every((r) => r.stage == MediaUploadStage.processing), isTrue);
      expect(storageAuthHeadersSeen.every((h) => h == null), isTrue);
      expect(firstAssetPutAttempts, 1); // Retry happened after re-presign!
      expect(presignCount, 6); // 5 initial + 1 re-presign for expired URL on retry
      expect(completeCount, 5);

      manager.dispose();
    });
  });
}
