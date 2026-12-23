import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/upload/presigned_upload_manager.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/realtime/realtime_controller.dart';
import 'package:sellox/core/realtime/socket_service.dart';
import 'package:sellox/features/deals/data/deals_repository.dart';
import 'package:sellox/features/deals/domain/deals_models.dart';
import 'package:uuid/uuid.dart';

/// Immutable state for `/deals/:conversationId` (`09 §3.3`).
@immutable
class ChatThreadState {
  const ChatThreadState({
    required this.conversationId,
    this.conversation,
    this.messages = const <ChatMessage>[],
    this.nextCursor,
    this.hasMore = false,
    this.isLoading = false,
    this.isLoadingMore = false,
    this.isUploadingImage = false,
    this.isCounterpartTyping = false,
    this.isReconnecting = false,
    this.errorMessage,
  });

  final String conversationId;
  final ConversationSummary? conversation;

  /// Ordered oldest -> newest for simple reconciliation; rendered reversed in UI.
  final List<ChatMessage> messages;
  final String? nextCursor;
  final bool hasMore;
  final bool isLoading;
  final bool isLoadingMore;
  final bool isUploadingImage;
  final bool isCounterpartTyping;
  final bool isReconnecting;
  final String? errorMessage;

  bool get isBlocked =>
      conversation?.status == ConversationStatus.blocked ||
      conversation?.isBlockedByMe == true;

  /// Returns the latest server-confirmed message ID for reconnect `?after=` backfill.
  String? get lastConfirmedMessageId {
    for (var i = messages.length - 1; i >= 0; i--) {
      final msg = messages[i];
      if (!msg.isOptimistic && !msg.isFailed && msg.id.isNotEmpty) {
        return msg.id;
      }
    }
    return null;
  }

  ChatThreadState copyWith({
    ConversationSummary? conversation,
    List<ChatMessage>? messages,
    String? nextCursor,
    bool clearCursor = false,
    bool? hasMore,
    bool? isLoading,
    bool? isLoadingMore,
    bool? isUploadingImage,
    bool? isCounterpartTyping,
    bool? isReconnecting,
    String? errorMessage,
    bool clearError = false,
  }) {
    return ChatThreadState(
      conversationId: conversationId,
      conversation: conversation ?? this.conversation,
      messages: messages ?? this.messages,
      nextCursor: clearCursor ? null : (nextCursor ?? this.nextCursor),
      hasMore: hasMore ?? this.hasMore,
      isLoading: isLoading ?? this.isLoading,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
      isUploadingImage: isUploadingImage ?? this.isUploadingImage,
      isCounterpartTyping: isCounterpartTyping ?? this.isCounterpartTyping,
      isReconnecting: isReconnecting ?? this.isReconnecting,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}

/// Realtime chat thread controller with optimistic send, typing indicator,
/// `message:read` receipts, and `?after=` reconnect backfill (`P1-APP-16`).
class ChatThreadController extends StateNotifier<ChatThreadState> {
  ChatThreadController({
    required String conversationId,
    required DealsRepository repository,
    required SocketService socketService,
    required String currentUserId,
    PresignedUploadManager? uploadManager,
    void Function(String?)? onActiveConversationChanged,
    Uuid? uuid,
  })  : _repository = repository,
        _socketService = socketService,
        _currentUserId = currentUserId,
        _uploadManager = uploadManager,
        _onActiveConversationChanged = onActiveConversationChanged,
        _uuid = uuid ?? const Uuid(),
        super(ChatThreadState(conversationId: conversationId)) {
    _eventSub = _socketService.events.listen(_handleSocketEvent);
    _connSub = _socketService.connectionStateChanges.listen(_handleConnState);
    _socketService.joinConversation(conversationId);
    _onActiveConversationChanged?.call(conversationId);
  }

  final DealsRepository _repository;
  final SocketService _socketService;
  final String _currentUserId;
  final PresignedUploadManager? _uploadManager;
  final void Function(String?)? _onActiveConversationChanged;
  final Uuid _uuid;

  StreamSubscription<SocketEventEnvelope>? _eventSub;
  StreamSubscription<SocketConnectionState>? _connSub;
  Timer? _typingStopTimer;
  Timer? _counterpartTypingClearTimer;
  bool _sawDisconnect = false;
  bool _disposed = false;

  Future<void> loadInitial() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final results = await Future.wait<Object>(<Future<Object>>[
        _repository.fetchConversation(state.conversationId),
        _repository.fetchMessages(conversationId: state.conversationId),
      ]);
      if (_disposed) return;

      final conv = results[0] as ConversationSummary;
      final page = results[1] as MessagesPage;
      final ordered = _sortAndDedupe(page.items);

      state = state.copyWith(
        conversation: conv,
        messages: ordered,
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
        isLoading: false,
      );

      final lastId = state.lastConfirmedMessageId;
      if (lastId != null) {
        unawaited(_markRead(lastId));
      }
    } on DioException catch (err) {
      if (_disposed) return;
      final failure = AppFailure.fromDioException(err);
      state = state.copyWith(
        isLoading: false,
        errorMessage: failure.message,
      );
    }
  }

  Future<void> loadOlderMessages() async {
    if (!state.hasMore || state.isLoadingMore || state.nextCursor == null) {
      return;
    }
    state = state.copyWith(isLoadingMore: true);
    try {
      final page = await _repository.fetchMessages(
        conversationId: state.conversationId,
        cursor: state.nextCursor,
      );
      if (_disposed) return;
      state = state.copyWith(
        messages: _sortAndDedupe(<ChatMessage>[...page.items, ...state.messages]),
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
        isLoadingMore: false,
      );
    } on Object {
      if (!_disposed) {
        state = state.copyWith(isLoadingMore: false);
      }
    }
  }

  /// Reconnect catch-up using `?after={lastConfirmedMessageId}` (`09 §3.4`).
  Future<void> backfillAfterReconnect() async {
    final afterId = state.lastConfirmedMessageId;
    if (afterId == null || afterId.isEmpty) return;
    try {
      final page = await _repository.fetchMessages(
        conversationId: state.conversationId,
        after: afterId,
        limit: 50,
      );
      if (_disposed || page.items.isEmpty) return;
      state = state.copyWith(
        messages: _sortAndDedupe(<ChatMessage>[...state.messages, ...page.items]),
      );
      final latestId = state.lastConfirmedMessageId;
      if (latestId != null && latestId != afterId) {
        unawaited(_markRead(latestId));
      }
    } on Object {
      // Non-fatal: next reconnect retries.
    }
  }

  /// Emits throttled `typing: true` and auto-stops after `5s` inactivity.
  void onComposerChanged(String text) {
    final hasText = text.trim().isNotEmpty;
    _typingStopTimer?.cancel();
    if (!hasText) {
      _socketService.emitTyping(
        conversationId: state.conversationId,
        isTyping: false,
      );
      return;
    }
    _socketService.emitTyping(
      conversationId: state.conversationId,
      isTyping: true,
    );
    _typingStopTimer = Timer(const Duration(seconds: 5), () {
      if (!_disposed) {
        _socketService.emitTyping(
          conversationId: state.conversationId,
          isTyping: false,
        );
      }
    });
  }

  /// Sends optimistic `TEXT` message (`clientTempId` + `Idempotency-Key`).
  Future<void> sendTextMessage(String rawBody) async {
    final body = rawBody.trim();
    if (body.isEmpty || state.isBlocked) return;

    _typingStopTimer?.cancel();
    _socketService.emitTyping(
      conversationId: state.conversationId,
      isTyping: false,
    );

    final clientTempId = 'tmp_${_uuid.v4()}';
    final idempotencyKey = _uuid.v4();
    final optimistic = ChatMessage(
      id: clientTempId,
      conversationId: state.conversationId,
      senderId: _currentUserId,
      type: MessageType.text,
      body: body,
      clientTempId: clientTempId,
      idempotencyKey: idempotencyKey,
      deliveryStatus: MessageDeliveryStatus.sending,
      createdAt: DateTime.now().toUtc(),
    );
    state = state.copyWith(
      messages: _sortAndDedupe(<ChatMessage>[...state.messages, optimistic]),
      clearError: true,
    );

    await _dispatchMessage(optimistic);
  }

  /// Uploads an image via `PresignedUploadManager` (`purpose: 'CHAT'`) and sends `IMAGE`.
  Future<void> sendImageMessage({
    required Uint8List bytes,
    required String fileName,
    required String mimeType,
  }) async {
    if (state.isBlocked) return;
    final manager = _uploadManager;
    if (manager == null) {
      state = state.copyWith(errorMessage: 'Upload service unavailable.');
      return;
    }

    final clientTempId = 'tmp_${_uuid.v4()}';
    final idempotencyKey = _uuid.v4();
    state = state.copyWith(isUploadingImage: true, clearError: true);

    try {
      final result = await manager.enqueue(
        UploadTaskRequest(
          localAssetId: clientTempId,
          fileName: fileName,
          mimeType: mimeType,
          bytes: bytes,
          purpose: 'CHAT',
          idempotencyKey: idempotencyKey,
        ),
      );
      if (result.stage != MediaUploadStage.processing || result.mediaId == null) {
        state = state.copyWith(
          isUploadingImage: false,
          errorMessage: result.failure?.message ?? 'Image upload failed.',
        );
        return;
      }

      final optimistic = ChatMessage(
        id: clientTempId,
        conversationId: state.conversationId,
        senderId: _currentUserId,
        type: MessageType.image,
        mediaId: result.mediaId,
        clientTempId: clientTempId,
        idempotencyKey: idempotencyKey,
        deliveryStatus: MessageDeliveryStatus.sending,
        createdAt: DateTime.now().toUtc(),
      );
      state = state.copyWith(
        isUploadingImage: false,
        messages: _sortAndDedupe(<ChatMessage>[...state.messages, optimistic]),
      );
      await _dispatchMessage(optimistic);
    } on Object catch (err) {
      if (!_disposed) {
        state = state.copyWith(
          isUploadingImage: false,
          errorMessage: err.toString(),
        );
      }
    }
  }

  /// Retries a failed optimistic send preserving its exact `Idempotency-Key`.
  Future<void> retryFailedMessage(String clientTempId) async {
    final target = state.messages
        .where((m) => m.clientTempId == clientTempId && m.isFailed)
        .firstOrNull;
    if (target == null) return;

    final updated = state.messages.map((m) {
      if (m.clientTempId == clientTempId) {
        return m.copyWith(deliveryStatus: MessageDeliveryStatus.sending);
      }
      return m;
    }).toList(growable: false);
    state = state.copyWith(messages: updated);
    await _dispatchMessage(target);
  }

  Future<void> _dispatchMessage(ChatMessage optimistic) async {
    try {
      final confirmed = await _repository.sendMessage(
        conversationId: state.conversationId,
        type: optimistic.type,
        body: optimistic.body,
        mediaId: optimistic.mediaId,
        clientTempId: optimistic.clientTempId ?? optimistic.id,
        idempotencyKey: optimistic.idempotencyKey ?? _uuid.v4(),
      );
      if (_disposed) return;
      _reconcileConfirmedMessage(confirmed);
    } on DioException catch (err) {
      if (_disposed) return;
      final failure = AppFailure.fromDioException(err);
      final updated = state.messages.map((m) {
        if (m.clientTempId == optimistic.clientTempId) {
          return m.copyWith(deliveryStatus: MessageDeliveryStatus.failed);
        }
        return m;
      }).toList(growable: false);
      state = state.copyWith(messages: updated, errorMessage: failure.message);
    }
  }

  void _reconcileConfirmedMessage(ChatMessage confirmed) {
    final list = List<ChatMessage>.of(state.messages);
    final matchIdx = list.indexWhere(
      (m) =>
          (confirmed.clientTempId != null &&
              confirmed.clientTempId!.isNotEmpty &&
              m.clientTempId == confirmed.clientTempId) ||
          (confirmed.id.isNotEmpty && m.id == confirmed.id),
    );
    if (matchIdx >= 0) {
      list[matchIdx] = confirmed.copyWith(
        deliveryStatus: confirmed.isRead
            ? MessageDeliveryStatus.read
            : MessageDeliveryStatus.sent,
      );
    } else {
      list.add(confirmed);
    }
    state = state.copyWith(messages: _sortAndDedupe(list));
  }

  Future<void> _markRead(String lastReadMessageId) async {
    _socketService.emitReadAck(
      conversationId: state.conversationId,
      lastReadMessageId: lastReadMessageId,
    );
    try {
      await _repository.markRead(
        conversationId: state.conversationId,
        lastReadMessageId: lastReadMessageId,
      );
    } on Object {
      // Non-fatal: server will re-sync on next open.
    }
  }

  Future<bool> archiveThread({required bool archived}) async {
    try {
      await _repository.setArchived(
        conversationId: state.conversationId,
        archived: archived,
      );
      if (state.conversation != null) {
        state = state.copyWith(
          conversation: state.conversation!.copyWith(
            status: archived
                ? ConversationStatus.archived
                : ConversationStatus.open,
          ),
        );
      }
      return true;
    } on Object {
      return false;
    }
  }

  Future<bool> blockCounterparty() async {
    final counterpartyId = state.conversation?.counterparty.id;
    if (counterpartyId == null || counterpartyId.isEmpty) return false;
    try {
      await _repository.blockUser(counterpartyId);
      state = state.copyWith(
        conversation: state.conversation!.copyWith(
          status: ConversationStatus.blocked,
          isBlockedByMe: true,
        ),
      );
      return true;
    } on Object {
      return false;
    }
  }

  Future<bool> reportCounterparty({
    required ReportReason reason,
    String? details,
    String targetType = 'CONVERSATION',
    String? targetId,
  }) async {
    try {
      await _repository.submitReport(
        targetType: targetType,
        targetId: targetId ?? state.conversationId,
        reason: reason,
        details: details,
      );
      return true;
    } on Object {
      return false;
    }
  }

  Future<bool> markListingSold() async {
    final listingId = state.conversation?.listing.id;
    if (listingId == null || listingId.isEmpty) return false;
    try {
      await _repository.markListingSold(
        listingId: listingId,
        buyerConversationId: state.conversationId,
      );
      state = state.copyWith(
        conversation: state.conversation!.copyWith(
          dealStage: DealStage.completed,
          listing: state.conversation!.listing.copyWith(
            status: ListingStatus.sold,
          ),
        ),
      );
      return true;
    } on Object {
      return false;
    }
  }

  void _handleConnState(SocketConnectionState conn) {
    if (_disposed) return;
    if (conn == SocketConnectionState.reconnecting ||
        conn == SocketConnectionState.disconnected) {
      _sawDisconnect = true;
      state = state.copyWith(isReconnecting: true);
    } else if (conn == SocketConnectionState.connected) {
      state = state.copyWith(isReconnecting: false);
      if (_sawDisconnect) {
        _sawDisconnect = false;
        _socketService.joinConversation(state.conversationId);
        unawaited(backfillAfterReconnect());
      }
    }
  }

  void _handleSocketEvent(SocketEventEnvelope envelope) {
    if (_disposed) return;
    final payload = envelope.payload;
    final convId = payload['conversationId']?.toString();
    if (convId != state.conversationId) return;

    switch (envelope.event) {
      case SocketEvents.messageNew:
        final rawMsg = payload['message'];
        if (rawMsg is Map<Object?, Object?>) {
          final incoming = ChatMessage.fromJson(Map<String, Object?>.from(rawMsg));
          _reconcileConfirmedMessage(incoming);
          if (incoming.senderId != _currentUserId && incoming.id.isNotEmpty) {
            unawaited(_markRead(incoming.id));
          }
        }

      case SocketEvents.messageAck:
        final clientTempId = payload['clientTempId']?.toString();
        final serverId = (payload['messageId'] ?? payload['id'])?.toString();
        if (clientTempId != null && serverId != null) {
          final next = state.messages.map((m) {
            if (m.clientTempId == clientTempId) {
              return m.copyWith(
                id: serverId,
                deliveryStatus: MessageDeliveryStatus.sent,
              );
            }
            return m;
          }).toList(growable: false);
          state = state.copyWith(messages: next);
        }

      case SocketEvents.messageRead:
        final readerId = payload['userId']?.toString();
        if (readerId == _currentUserId) return;
        final readAt = envelope.receivedAtUtc;
        final next = state.messages.map((m) {
          if (m.senderId == _currentUserId && !m.isRead && !m.isFailed) {
            return m.copyWith(
              deliveryStatus: MessageDeliveryStatus.read,
              readAt: readAt,
            );
          }
          return m;
        }).toList(growable: false);
        state = state.copyWith(messages: next);

      case SocketEvents.typing:
        final typerId = payload['userId']?.toString();
        if (typerId == _currentUserId) return;
        final isTyping = payload['isTyping'] == true;
        _counterpartTypingClearTimer?.cancel();
        state = state.copyWith(isCounterpartTyping: isTyping);
        if (isTyping) {
          _counterpartTypingClearTimer = Timer(const Duration(seconds: 6), () {
            if (!_disposed) {
              state = state.copyWith(isCounterpartTyping: false);
            }
          });
        }

      case SocketEvents.conversationUpdated:
        if (state.conversation == null) return;
        final stage = DealStage.fromJson(payload['dealStage']);
        final st = ConversationStatus.fromJson(payload['status']);
        state = state.copyWith(
          conversation: state.conversation!.copyWith(
            dealStage: stage.isUnknown ? state.conversation!.dealStage : stage,
            status: st.isUnknown ? state.conversation!.status : st,
          ),
        );

      default:
        break;
    }
  }

  static List<ChatMessage> _sortAndDedupe(List<ChatMessage> raw) {
    final byKey = <String, ChatMessage>{};
    for (final msg in raw) {
      final key = (msg.clientTempId != null && msg.clientTempId!.isNotEmpty)
          ? 'tmp:${msg.clientTempId}'
          : 'id:${msg.id}';
      // If a confirmed message shares an id with another entry, prefer confirmed.
      final existing = byKey[key];
      if (existing == null || existing.isOptimistic) {
        byKey[key] = msg;
      }
    }
    final sorted = byKey.values.toList()
      ..sort((a, b) => a.createdAt.compareTo(b.createdAt));
    return List<ChatMessage>.unmodifiable(sorted);
  }

  @override
  void dispose() {
    _disposed = true;
    _typingStopTimer?.cancel();
    _counterpartTypingClearTimer?.cancel();
    unawaited(_eventSub?.cancel());
    unawaited(_connSub?.cancel());
    _socketService.emitTyping(
      conversationId: state.conversationId,
      isTyping: false,
    );
    _socketService.leaveConversation(state.conversationId);
    _onActiveConversationChanged?.call(null);
    super.dispose();
  }
}

final chatThreadControllerProvider = StateNotifierProvider.autoDispose
    .family<ChatThreadController, ChatThreadState, String>(
  (ref, conversationId) {
    final userId = ref.watch(authStateProvider).userOrNull?.id ?? '';
    return ChatThreadController(
      conversationId: conversationId,
      repository: ref.watch(dealsRepositoryProvider),
      socketService: ref.watch(socketServiceProvider),
      currentUserId: userId,
      uploadManager: ref.watch(presignedUploadManagerProvider),
      onActiveConversationChanged: (id) {
        Future<void>.microtask(() {
          try {
            ref.read(activeConversationIdProvider.notifier).state = id;
          } on Object {
            // Container may already be disposed during autoDispose teardown.
          }
        });
      },
    );
  },
);
