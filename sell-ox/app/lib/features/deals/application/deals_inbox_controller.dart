import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/realtime/realtime_controller.dart';
import 'package:sellox/core/realtime/socket_service.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/features/deals/data/deals_repository.dart';
import 'package:sellox/features/deals/domain/deals_models.dart';

/// Immutable state backing `/deals` inbox (`09 §2.3`).
@immutable
class DealsInboxState {
  const DealsInboxState({
    this.items = const <ConversationSummary>[],
    this.role = DealsRoleFilter.all,
    this.status = DealsInboxStatusFilter.open,
    this.scopedModeKey,
    this.nextCursor,
    this.hasMore = false,
    this.isLoading = false,
    this.isLoadingMore = false,
    this.isOffline = false,
    this.errorMessage,
    this.unread = const DealsUnreadSummary(),
  });

  final List<ConversationSummary> items;
  final DealsRoleFilter role;
  final DealsInboxStatusFilter status;

  /// Optional opt-in mode scope filter (default `null` / OFF per `07 §3.2`).
  final String? scopedModeKey;
  final String? nextCursor;
  final bool hasMore;
  final bool isLoading;
  final bool isLoadingMore;
  final bool isOffline;
  final String? errorMessage;
  final DealsUnreadSummary unread;

  int get totalUnreadMessages =>
      items.fold<int>(0, (sum, c) => sum + c.unreadCount);

  DealsInboxState copyWith({
    List<ConversationSummary>? items,
    DealsRoleFilter? role,
    DealsInboxStatusFilter? status,
    String? scopedModeKey,
    bool clearModeScope = false,
    String? nextCursor,
    bool clearCursor = false,
    bool? hasMore,
    bool? isLoading,
    bool? isLoadingMore,
    bool? isOffline,
    String? errorMessage,
    bool clearError = false,
    DealsUnreadSummary? unread,
  }) {
    return DealsInboxState(
      items: items ?? this.items,
      role: role ?? this.role,
      status: status ?? this.status,
      scopedModeKey:
          clearModeScope ? null : (scopedModeKey ?? this.scopedModeKey),
      nextCursor: clearCursor ? null : (nextCursor ?? this.nextCursor),
      hasMore: hasMore ?? this.hasMore,
      isLoading: isLoading ?? this.isLoading,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
      isOffline: isOffline ?? this.isOffline,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      unread: unread ?? this.unread,
    );
  }
}

/// Controller for `/deals` inbox with SWR disk cache + `/rt` live updates (`P1-APP-16`).
class DealsInboxController extends StateNotifier<DealsInboxState> {
  DealsInboxController({
    required DealsRepository repository,
    required DiskJsonCache cache,
    required SocketService socketService,
    required String? Function() currentUserIdReader,
    required String? Function() activeConversationIdReader,
    DealsRoleFilter initialRole = DealsRoleFilter.all,
  })  : _repository = repository,
        _cache = cache,
        _socketService = socketService,
        _currentUserIdReader = currentUserIdReader,
        _activeConversationIdReader = activeConversationIdReader,
        super(DealsInboxState(role: initialRole)) {
    _socketSub = _socketService.events.listen(_handleSocketEvent);
  }

  static const String cacheKey = 'conversations_v1';

  final DealsRepository _repository;
  final DiskJsonCache _cache;
  final SocketService _socketService;
  final String? Function() _currentUserIdReader;
  final String? Function() _activeConversationIdReader;

  StreamSubscription<SocketEventEnvelope>? _socketSub;
  bool _disposed = false;

  Future<void> loadInitial() async {
    state = state.copyWith(isLoading: true, clearError: true);

    // 1. SWR cache hydration
    final cached = await _cache.read(cacheKey);
    final rawList = cached?.data;
    if (rawList is List<Object?> && state.items.isEmpty) {
      final restored = rawList
          .whereType<Map<Object?, Object?>>()
          .map(
            (e) => ConversationSummary.fromJson(Map<String, Object?>.from(e)),
          )
          .toList(growable: false);
      if (restored.isNotEmpty) {
        state = state.copyWith(items: restored, isLoading: false);
      }
    }

    // 2. Refresh from REST
    await refresh();
  }

  Future<void> refresh() async {
    state = state.copyWith(clearError: true);
    try {
      final results = await Future.wait<Object>(<Future<Object>>[
        _repository.fetchConversations(
          role: state.role,
          status: state.status,
          modeKey: state.scopedModeKey,
        ),
        _repository.fetchUnreadCounters(),
      ]);

      final page = results[0] as ConversationsPage;
      final unread = results[1] as DealsUnreadSummary;

      if (_disposed) return;
      state = state.copyWith(
        items: page.items,
        nextCursor: page.nextCursor,
        clearCursor: page.nextCursor == null,
        hasMore: page.hasMore,
        isLoading: false,
        isOffline: false,
        unread: unread,
      );

      if (state.role == DealsRoleFilter.all &&
          state.status == DealsInboxStatusFilter.open &&
          state.scopedModeKey == null) {
        await _cache.write(
          cacheKey,
          page.items.map((e) => e.toJson()).toList(growable: false),
        );
      }
    } on DioException catch (err) {
      if (_disposed) return;
      final failure = AppFailure.fromDioException(err);
      state = state.copyWith(
        isLoading: false,
        isOffline: failure is NetworkFailure,
        errorMessage: state.items.isEmpty ? failure.message : null,
      );
    }
  }

  Future<void> loadMore() async {
    if (!state.hasMore || state.isLoadingMore || state.nextCursor == null) {
      return;
    }
    state = state.copyWith(isLoadingMore: true);
    try {
      final page = await _repository.fetchConversations(
        role: state.role,
        status: state.status,
        modeKey: state.scopedModeKey,
        cursor: state.nextCursor,
      );
      if (_disposed) return;
      final existingIds = state.items.map((e) => e.id).toSet();
      final merged = <ConversationSummary>[
        ...state.items,
        for (final item in page.items)
          if (!existingIds.contains(item.id)) item,
      ];
      state = state.copyWith(
        items: List<ConversationSummary>.unmodifiable(merged),
        nextCursor: page.nextCursor,
        clearCursor: page.nextCursor == null,
        hasMore: page.hasMore,
        isLoadingMore: false,
      );
    } on Object {
      if (!_disposed) {
        state = state.copyWith(isLoadingMore: false);
      }
    }
  }

  Future<void> setRoleFilter(DealsRoleFilter role) async {
    if (state.role == role) return;
    state = state.copyWith(role: role, isLoading: true, clearCursor: true);
    await refresh();
  }

  Future<void> setStatusFilter(DealsInboxStatusFilter status) async {
    if (state.status == status) return;
    state = state.copyWith(status: status, isLoading: true, clearCursor: true);
    await refresh();
  }

  Future<void> toggleModeScope(String activeModeKey) async {
    if (activeModeKey == 'all' || state.scopedModeKey == activeModeKey) {
      state = state.copyWith(clearModeScope: true, isLoading: true);
    } else {
      state = state.copyWith(scopedModeKey: activeModeKey, isLoading: true);
    }
    await refresh();
  }

  Future<bool> archiveConversation(
    String conversationId, {
    required bool archived,
  }) async {
    final prevItems = state.items;
    final shouldRemoveFromView =
        (archived && state.status == DealsInboxStatusFilter.open) ||
        (!archived && state.status == DealsInboxStatusFilter.archived);
    if (shouldRemoveFromView) {
      state = state.copyWith(
        items: prevItems
            .where((c) => c.id != conversationId)
            .toList(growable: false),
      );
    }
    try {
      await _repository.setArchived(
        conversationId: conversationId,
        archived: archived,
      );
      return true;
    } on Object {
      state = state.copyWith(items: prevItems);
      return false;
    }
  }

  void _handleSocketEvent(SocketEventEnvelope envelope) {
    if (_disposed) return;
    final payload = envelope.payload;

    switch (envelope.event) {
      case SocketEvents.messageNew:
        final convId = payload['conversationId']?.toString();
        final rawMsg = payload['message'];
        if (convId == null || convId.isEmpty) return;
        final senderId = rawMsg is Map ? rawMsg['senderId']?.toString() : null;
        final body = rawMsg is Map ? rawMsg['body']?.toString() : null;
        final type = rawMsg is Map ? rawMsg['type']?.toString() : null;
        final preview = body ?? (type == 'IMAGE' ? 'Photo' : null);
        final isOwnMessage =
            senderId != null && senderId == _currentUserIdReader();
        final isThreadOpen = convId == _activeConversationIdReader();

        final idx = state.items.indexWhere((c) => c.id == convId);
        if (idx >= 0) {
          final existing = state.items[idx];
          final updated = existing.copyWith(
            lastMessagePreview: preview ?? existing.lastMessagePreview,
            lastMessageAt: envelope.receivedAtUtc,
            unreadCount: (isOwnMessage || isThreadOpen)
                ? existing.unreadCount
                : existing.unreadCount + 1,
            status: ConversationStatus.open,
          );
          final reordered = <ConversationSummary>[
            updated,
            for (var i = 0; i < state.items.length; i++)
              if (i != idx) state.items[i],
          ];
          state = state.copyWith(
            items: List<ConversationSummary>.unmodifiable(reordered),
          );
        } else {
          unawaited(_fetchAndPrependConversation(convId));
        }

      case SocketEvents.conversationUpdated:
        final convId =
            (payload['conversationId'] ?? payload['id'])?.toString();
        if (convId == null || convId.isEmpty) return;
        final stage = DealStage.fromJson(payload['dealStage']);
        final st = ConversationStatus.fromJson(payload['status']);
        final next = state.items.map((c) {
          if (c.id != convId) return c;
          return c.copyWith(
            dealStage: stage.isUnknown ? c.dealStage : stage,
            status: st.isUnknown ? c.status : st,
          );
        }).toList(growable: false);
        state = state.copyWith(items: List<ConversationSummary>.unmodifiable(next));

      case SocketEvents.listingStatusChanged:
        final listingId = payload['listingId']?.toString();
        final nextStatus = ListingStatus.fromJson(payload['status']);
        if (listingId == null || nextStatus.isUnknown) return;
        final next = state.items.map((c) {
          if (c.listing.id != listingId) return c;
          return c.copyWith(listing: c.listing.copyWith(status: nextStatus));
        }).toList(growable: false);
        state = state.copyWith(items: List<ConversationSummary>.unmodifiable(next));

      case SocketEvents.agentActionNew:
        state = state.copyWith(
          unread: state.unread.copyWith(
            pendingAgentActions: state.unread.pendingAgentActions + 1,
          ),
        );

      case SocketEvents.agentActionUpdated:
        final status = payload['status']?.toString().toUpperCase();
        if (status != 'PENDING' && state.unread.pendingAgentActions > 0) {
          state = state.copyWith(
            unread: state.unread.copyWith(
              pendingAgentActions: state.unread.pendingAgentActions - 1,
            ),
          );
        }

      default:
        break;
    }
  }

  Future<void> _fetchAndPrependConversation(String conversationId) async {
    try {
      final fetched = await _repository.fetchConversation(conversationId);
      if (_disposed) return;
      final existing = state.items.where((c) => c.id != fetched.id).toList();
      state = state.copyWith(
        items: List<ConversationSummary>.unmodifiable(<ConversationSummary>[
          fetched,
          ...existing,
        ]),
      );
    } on Object {
      // Ignore transient hydration error.
    }
  }

  @override
  void dispose() {
    _disposed = true;
    unawaited(_socketSub?.cancel());
    super.dispose();
  }
}

final dealsInboxControllerProvider =
    StateNotifierProvider<DealsInboxController, DealsInboxState>((ref) {
  return DealsInboxController(
    repository: ref.watch(dealsRepositoryProvider),
    cache: ref.watch(diskJsonCacheProvider),
    socketService: ref.watch(socketServiceProvider),
    currentUserIdReader: () => ref.read(authStateProvider).userOrNull?.id,
    activeConversationIdReader: () => ref.read(activeConversationIdProvider),
  );
});

