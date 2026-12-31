import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/realtime/socket_service.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/features/deals/application/chat_thread_controller.dart';
import 'package:sellox/features/deals/application/deals_inbox_controller.dart';
import 'package:sellox/features/deals/data/deals_repository.dart';
import 'package:sellox/features/deals/deals_routes.dart';
import 'package:sellox/features/deals/domain/deals_models.dart';
import 'package:sellox/features/deals/presentation/deals_strings.dart';

class _MockDealsRepository extends Mock implements DealsRepository {}

class _FakeSocketAdapter implements SocketClientAdapter {
  void Function(dynamic)? onConnectCb;
  void Function(dynamic)? onDisconnectCb;
  final Map<String, void Function(dynamic)> handlers =
      <String, void Function(dynamic)>{};
  final List<(String, dynamic)> emitted = <(String, dynamic)>[];

  @override
  void setAuth(Map<String, dynamic> auth) {}

  @override
  void on(String event, void Function(dynamic data) handler) {
    handlers[event] = handler;
  }

  @override
  void onConnect(void Function(dynamic data) handler) => onConnectCb = handler;

  @override
  void onDisconnect(void Function(dynamic data) handler) =>
      onDisconnectCb = handler;

  @override
  void onConnectError(void Function(dynamic data) handler) {}

  @override
  void onReconnectAttempt(void Function(dynamic data) handler) {}

  @override
  void emit(String event, [dynamic data]) => emitted.add((event, data));

  @override
  void connect() {
    onConnectCb?.call(null);
  }

  @override
  void disconnect() {
    onDisconnectCb?.call(null);
  }

  @override
  void dispose() {}

  void emitFromServer(String event, Map<String, Object?> payload) {
    handlers[event]?.call(payload);
  }
}

void main() {
  late _MockDealsRepository repo;
  late DiskJsonCache cache;
  late _FakeSocketAdapter adapter;
  late SocketService socket;

  setUpAll(() {
    registerFallbackValue(MessageType.text);
    registerFallbackValue(ReportReason.scam);
    registerFallbackValue(DealsRoleFilter.all);
    registerFallbackValue(DealsInboxStatusFilter.open);
  });

  setUp(() {
    repo = _MockDealsRepository();
    cache = DiskJsonCache.inMemory(namespace: 'deals_test');
    adapter = _FakeSocketAdapter();
    socket = SocketService(
      rtBaseUrl: 'http://localhost:4100',
      clientFactory: (_, __) => adapter,
      typingThrottleDuration: Duration.zero,
      presencePingInterval: Duration.zero,
    );
    socket.connect(accessToken: 'test-token');
  });

  tearDown(() {
    socket.dispose();
  });

  ConversationSummary sampleConv(String id, {String title = 'Activa 6G'}) {
    return ConversationSummary(
      id: id,
      buyerId: 'buyer_1',
      sellerId: 'seller_1',
      listing: DealListingSummary(
        id: 'lst_$id',
        title: title,
        priceInr: 52000,
      ),
      counterparty: const DealCounterparty(id: 'seller_1', displayName: 'Arjun'),
      lastMessagePreview: 'Hi',
      unreadCount: 0,
    );
  }

  group('dealsRoutes & DealsStrings', () {
    test('exports canonical /deals and /deals/:conversationId routes', () {
      final paths = dealsRoutes.map((r) => r.path).toList();
      expect(paths, containsAll(<String>['/deals', '/deals/:conversationId']));
    });

    test('provides localized en/ml quick replies for buyer and seller', () {
      expect(DealsStrings.of(lookupAppLocalizations(const Locale('en'))).quickReplies(isSeller: false), isNotEmpty);
      expect(DealsStrings.of(lookupAppLocalizations(const Locale('ml'))).quickReplies(isSeller: true), isNotEmpty);
      expect(DealsStrings.of(lookupAppLocalizations(const Locale('ml'))).roleBuying, 'വാങ്ങൽ');
    });
  });

  group('DealsInboxController', () {
    test('reorders thread to index 0 and increments unread on /rt message:new', () async {
      when(
        () => repo.fetchConversations(
          role: any(named: 'role'),
          status: any(named: 'status'),
          modeKey: any(named: 'modeKey'),
          limit: any(named: 'limit'),
          cursor: any(named: 'cursor'),
        ),
      ).thenAnswer(
        (_) async => ConversationsPage(
          items: <ConversationSummary>[sampleConv('c1'), sampleConv('c2')],
        ),
      );
      when(() => repo.fetchUnreadCounters()).thenAnswer(
        (_) async => const DealsUnreadSummary(
          unreadMessages: 0,
          pendingAgentActions: 1,
          unreadNotifications: 2,
        ),
      );

      final ctrl = DealsInboxController(
        repository: repo,
        cache: cache,
        socketService: socket,
        currentUserIdReader: () => 'buyer_1',
        activeConversationIdReader: () => null,
      );
      await ctrl.loadInitial();
      expect(ctrl.state.items.map((c) => c.id).toList(), <String>['c1', 'c2']);
      expect(ctrl.state.unread.pendingAgentActions, 1);

      adapter.emitFromServer(SocketEvents.messageNew, <String, Object?>{
        'conversationId': 'c2',
        'message': <String, Object?>{
          'id': 'm99',
          'senderId': 'seller_1',
          'type': 'TEXT',
          'body': 'Still available!',
        },
      });
      await Future<void>.delayed(Duration.zero);

      expect(ctrl.state.items.first.id, 'c2');
      expect(ctrl.state.items.first.lastMessagePreview, 'Still available!');
      expect(ctrl.state.items.first.unreadCount, 1);
      ctrl.dispose();
    });

    test('archives conversation optimistically and updates list', () async {
      when(
        () => repo.fetchConversations(
          role: any(named: 'role'),
          status: any(named: 'status'),
          modeKey: any(named: 'modeKey'),
          limit: any(named: 'limit'),
          cursor: any(named: 'cursor'),
        ),
      ).thenAnswer(
        (_) async => ConversationsPage(items: <ConversationSummary>[sampleConv('c1')]),
      );
      when(() => repo.fetchUnreadCounters())
          .thenAnswer((_) async => const DealsUnreadSummary());
      when(
        () => repo.setArchived(conversationId: 'c1', archived: true),
      ).thenAnswer((_) async {});

      final ctrl = DealsInboxController(
        repository: repo,
        cache: cache,
        socketService: socket,
        currentUserIdReader: () => 'buyer_1',
        activeConversationIdReader: () => null,
      );
      await ctrl.loadInitial();
      final ok = await ctrl.archiveConversation('c1', archived: true);
      expect(ok, isTrue);
      expect(ctrl.state.items, isEmpty);
      ctrl.dispose();
    });
  });

  group('ChatThreadController', () {
    test('optimistic TEXT send reconciles without duplicates and promotes read receipts', () async {
      when(() => repo.fetchConversation('c1'))
          .thenAnswer((_) async => sampleConv('c1'));
      when(
        () => repo.fetchMessages(
          conversationId: 'c1',
          limit: any(named: 'limit'),
          cursor: any(named: 'cursor'),
          after: any(named: 'after'),
        ),
      ).thenAnswer((_) async => const MessagesPage(items: <ChatMessage>[]));

      String? capturedTempId;
      when(
        () => repo.sendMessage(
          conversationId: 'c1',
          type: MessageType.text,
          clientTempId: any(named: 'clientTempId'),
          idempotencyKey: any(named: 'idempotencyKey'),
          body: any(named: 'body'),
          mediaId: any(named: 'mediaId'),
        ),
      ).thenAnswer((inv) async {
        capturedTempId = inv.namedArguments[#clientTempId] as String?;
        return ChatMessage(
          id: 'srv_m1',
          conversationId: 'c1',
          senderId: 'buyer_1',
          type: MessageType.text,
          body: 'Is this available?',
          clientTempId: capturedTempId,
          deliveryStatus: MessageDeliveryStatus.sent,
          createdAt: DateTime.utc(2026, 12, 22, 10, 0),
        );
      });

      final ctrl = ChatThreadController(
        conversationId: 'c1',
        repository: repo,
        socketService: socket,
        currentUserId: 'buyer_1',
      );
      await ctrl.loadInitial();
      await ctrl.sendTextMessage('Is this available?');

      expect(ctrl.state.messages.length, 1);
      expect(ctrl.state.messages.single.id, 'srv_m1');
      expect(ctrl.state.messages.single.deliveryStatus, MessageDeliveryStatus.sent);

      // Simulate counterpart reading the message over /rt
      adapter.emitFromServer(SocketEvents.messageRead, <String, Object?>{
        'conversationId': 'c1',
        'userId': 'seller_1',
        'lastReadMessageId': 'srv_m1',
      });
      await Future<void>.delayed(Duration.zero);
      expect(ctrl.state.messages.single.deliveryStatus, MessageDeliveryStatus.read);
      ctrl.dispose();
    });

    test('reconnect triggers ?after= backfill cleanly', () async {
      when(() => repo.fetchConversation('c1'))
          .thenAnswer((_) async => sampleConv('c1'));
      when(
        () => repo.fetchMessages(
          conversationId: 'c1',
          limit: any(named: 'limit'),
          cursor: any(named: 'cursor'),
          after: null,
        ),
      ).thenAnswer(
        (_) async => MessagesPage(
          items: <ChatMessage>[
            ChatMessage(
              id: 'm1',
              conversationId: 'c1',
              senderId: 'seller_1',
              type: MessageType.text,
              body: 'Hello',
              createdAt: DateTime.utc(2026, 12, 22, 10, 0),
            ),
          ],
        ),
      );
      when(
        () => repo.markRead(
          conversationId: 'c1',
          lastReadMessageId: any(named: 'lastReadMessageId'),
        ),
      ).thenAnswer((_) async {});
      when(
        () => repo.fetchMessages(
          conversationId: 'c1',
          limit: any(named: 'limit'),
          cursor: any(named: 'cursor'),
          after: 'm1',
        ),
      ).thenAnswer(
        (_) async => MessagesPage(
          items: <ChatMessage>[
            ChatMessage(
              id: 'm2',
              conversationId: 'c1',
              senderId: 'seller_1',
              type: MessageType.text,
              body: 'Missed while offline',
              createdAt: DateTime.utc(2026, 12, 22, 10, 5),
            ),
          ],
        ),
      );

      final ctrl = ChatThreadController(
        conversationId: 'c1',
        repository: repo,
        socketService: socket,
        currentUserId: 'buyer_1',
      );
      await ctrl.loadInitial();
      expect(ctrl.state.messages.length, 1);

      // Simulate disconnect + reconnect
      adapter.onDisconnectCb?.call(null);
      await Future<void>.delayed(Duration.zero);
      adapter.onConnectCb?.call(null);
      await Future<void>.delayed(const Duration(milliseconds: 20));

      expect(ctrl.state.messages.map((m) => m.id).toList(), <String>['m1', 'm2']);
      ctrl.dispose();
    });

    test('blockCounterparty locks thread and emits typing events', () async {
      when(() => repo.fetchConversation('c1'))
          .thenAnswer((_) async => sampleConv('c1'));
      when(
        () => repo.fetchMessages(
          conversationId: 'c1',
          limit: any(named: 'limit'),
          cursor: any(named: 'cursor'),
          after: any(named: 'after'),
        ),
      ).thenAnswer((_) async => const MessagesPage(items: <ChatMessage>[]));
      when(() => repo.blockUser('seller_1')).thenAnswer((_) async {});

      final ctrl = ChatThreadController(
        conversationId: 'c1',
        repository: repo,
        socketService: socket,
        currentUserId: 'buyer_1',
      );
      await ctrl.loadInitial();

      ctrl.onComposerChanged('Hello');
      expect(
        adapter.emitted.any((e) => e.$1 == SocketEvents.typing),
        isTrue,
      );

      final blocked = await ctrl.blockCounterparty();
      expect(blocked, isTrue);
      expect(ctrl.state.isBlocked, isTrue);
      ctrl.dispose();
    });
  });
}

