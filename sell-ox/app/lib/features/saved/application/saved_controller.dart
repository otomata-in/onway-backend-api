import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/features/saved/data/saved_repository.dart';
import 'package:sellox/features/saved/domain/saved_models.dart';

const String _layoutPrefKey = 'saved_layout_mode';
const int maxCompareSelection = 4;

/// Grid vs List layout toggle for `/me/saved` (`09 §7.3`).
final watchlistLayoutProvider = StateProvider<SavedLayoutMode>((ref) {
  try {
    final prefs = ref.read(prefsProvider);
    final raw = prefs.getString(_layoutPrefKey);
    return raw == 'list' ? SavedLayoutMode.list : SavedLayoutMode.grid;
  } on UnimplementedError {
    return SavedLayoutMode.grid;
  }
});

/// Whether Compare multi-select mode is active on `/me/saved`.
final savedCompareModeProvider = StateProvider<bool>((ref) => false);

/// Holds up to 4 selected listing IDs for the Compare shortcut (`09 §7.4`).
class SavedCompareSelectionNotifier extends Notifier<List<String>> {
  @override
  List<String> build() => const <String>[];

  /// Returns `false` if rejected because max 4 items are already selected.
  bool toggle(String listingId) {
    if (state.contains(listingId)) {
      state = state.where((id) => id != listingId).toList(growable: false);
      return true;
    }
    if (state.length >= maxCompareSelection) {
      return false;
    }
    state = <String>[...state, listingId];
    return true;
  }

  void clear() {
    state = const <String>[];
  }
}

final savedCompareSelectionProvider =
    NotifierProvider<SavedCompareSelectionNotifier, List<String>>(
  SavedCompareSelectionNotifier.new,
);

/// State snapshot for `/me/saved` watchlist.
@immutable
class WatchlistState {
  const WatchlistState({
    required this.items,
    this.nextCursor,
    this.hasMore = false,
    this.isOffline = false,
    this.cachedAt,
    this.isLoadingMore = false,
  });

  final List<WatchlistEntry> items;
  final String? nextCursor;
  final bool hasMore;
  final bool isOffline;
  final DateTime? cachedAt;
  final bool isLoadingMore;

  WatchlistState copyWith({
    List<WatchlistEntry>? items,
    String? nextCursor,
    bool? hasMore,
    bool? isOffline,
    DateTime? cachedAt,
    bool? isLoadingMore,
  }) {
    return WatchlistState(
      items: items ?? this.items,
      nextCursor: nextCursor ?? this.nextCursor,
      hasMore: hasMore ?? this.hasMore,
      isOffline: isOffline ?? this.isOffline,
      cachedAt: cachedAt ?? this.cachedAt,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
    );
  }
}

/// Manages cursor-paginated watchlist, offline disk cache fallback, and
/// optimistic unwatch with undo support (`09 §7`).
class WatchlistController extends AsyncNotifier<WatchlistState> {
  @override
  Future<WatchlistState> build() async {
    final repo = ref.watch(savedRepositoryProvider);
    final cached = await repo.readCached();
    try {
      final page = await repo.fetchWatchlist();
      return WatchlistState(
        items: page.items,
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
      );
    } on DioException catch (err) {
      final failure = AppFailure.fromDioException(err);
      if (failure is NetworkFailure && cached != null) {
        return WatchlistState(
          items: cached.$1,
          isOffline: true,
          cachedAt: cached.$2,
        );
      }
      rethrow;
    }
  }

  Future<void> refresh() async {
    final prev = state.valueOrNull;
    state = const AsyncLoading<WatchlistState>().copyWithPrevious(state);
    try {
      final next = await build();
      state = AsyncData<WatchlistState>(next);
    } on Object catch (err, st) {
      if (prev != null) {
        state = AsyncData<WatchlistState>(prev.copyWith(isOffline: true));
      } else {
        state = AsyncError<WatchlistState>(err, st);
      }
    }
  }

  /// Optimistically removes [listingId] from the watchlist and returns the
  /// removed entry + original index so the caller can restore it on Undo.
  Future<(WatchlistEntry, int)?> unwatch(String listingId) async {
    final current = state.valueOrNull;
    if (current == null) {
      return null;
    }
    final index = current.items.indexWhere((e) => e.listingId == listingId);
    if (index < 0) {
      return null;
    }
    final removed = current.items[index];
    final nextItems = <WatchlistEntry>[
      ...current.items.sublist(0, index),
      ...current.items.sublist(index + 1),
    ];
    state = AsyncData<WatchlistState>(current.copyWith(items: nextItems));

    final repo = ref.read(savedRepositoryProvider);
    try {
      await repo.unwatchListing(listingId);
      await repo.persistSnapshot(nextItems);
      return (removed, index);
    } on Object {
      // Roll back on failure.
      state = AsyncData<WatchlistState>(current);
      rethrow;
    }
  }

  /// Restores a previously unwatched item via `PUT /v1/watchlist/:listingId`.
  Future<void> restore(WatchlistEntry entry, {int index = 0}) async {
    final current = state.valueOrNull;
    if (current == null) {
      return;
    }
    final clampedIndex = index.clamp(0, current.items.length);
    final nextItems = <WatchlistEntry>[
      ...current.items.sublist(0, clampedIndex),
      entry,
      ...current.items.sublist(clampedIndex),
    ];
    state = AsyncData<WatchlistState>(current.copyWith(items: nextItems));

    final repo = ref.read(savedRepositoryProvider);
    try {
      await repo.watchListing(entry.listingId);
      await repo.persistSnapshot(nextItems);
    } on Object {
      state = AsyncData<WatchlistState>(current);
      rethrow;
    }
  }
}

final watchlistControllerProvider =
    AsyncNotifierProvider<WatchlistController, WatchlistState>(
  WatchlistController.new,
);
