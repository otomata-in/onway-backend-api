import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/features/browse/data/browse_repository.dart';
import 'package:sellox/features/browse/domain/browse_models.dart';
import 'package:sellox/features/explore/application/discovery_filter_provider.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';
import 'package:shared_preferences/shared_preferences.dart';

const Object _kUnset = Object();

const String _kBrowseLayoutPrefKey = 'sellox.browse_layout';

/// Immutable UI state for `BrowseFeedScreen` (`08 §6`).
@immutable
class BrowseFeedState {
  const BrowseFeedState({
    this.items = const <ListingCardDto>[],
    this.layoutMode = BrowseLayoutMode.grid,
    this.isLoading = false,
    this.isLoadingMore = false,
    this.isOfflineCache = false,
    this.hasMore = false,
    this.nextCursor,
    this.totalApprox,
    this.errorMessage,
    this.paginationError,
  });

  final List<ListingCardDto> items;
  final BrowseLayoutMode layoutMode;
  final bool isLoading;
  final bool isLoadingMore;
  final bool isOfflineCache;
  final bool hasMore;
  final String? nextCursor;
  final int? totalApprox;
  final String? errorMessage;
  final String? paginationError;

  BrowseFeedState copyWith({
    List<ListingCardDto>? items,
    BrowseLayoutMode? layoutMode,
    bool? isLoading,
    bool? isLoadingMore,
    bool? isOfflineCache,
    bool? hasMore,
    Object? nextCursor = _kUnset,
    Object? totalApprox = _kUnset,
    Object? errorMessage = _kUnset,
    Object? paginationError = _kUnset,
  }) {
    return BrowseFeedState(
      items: items ?? this.items,
      layoutMode: layoutMode ?? this.layoutMode,
      isLoading: isLoading ?? this.isLoading,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
      isOfflineCache: isOfflineCache ?? this.isOfflineCache,
      hasMore: hasMore ?? this.hasMore,
      nextCursor: identical(nextCursor, _kUnset)
          ? this.nextCursor
          : nextCursor as String?,
      totalApprox: identical(totalApprox, _kUnset)
          ? this.totalApprox
          : totalApprox as int?,
      errorMessage: identical(errorMessage, _kUnset)
          ? this.errorMessage
          : errorMessage as String?,
      paginationError: identical(paginationError, _kUnset)
          ? this.paginationError
          : paginationError as String?,
    );
  }
}

/// Manages Browse catalog pagination, grid/list layout toggle, sort changes,
/// and seamless synchronization with shared [discoveryFilterProvider] (`08 §6`).
class BrowseFeedController extends Notifier<BrowseFeedState> {
  CancelToken? _activeCancelToken;
  int _queryGeneration = 0;
  bool _disposed = false;

  @override
  BrowseFeedState build() {
    _disposed = false;
    final initialLayout = _readPersistedLayout();

    ref.listen<DiscoveryFilterState>(discoveryFilterProvider, (prev, next) {
      if (prev == null) {
        return;
      }
      final changed = prev.mode != next.mode ||
          prev.categoryKey != next.categoryKey ||
          prev.listingType != next.listingType ||
          prev.priceMin != next.priceMin ||
          prev.priceMax != next.priceMax ||
          prev.radiusKm != next.radiusKm ||
          prev.geoScope != next.geoScope ||
          prev.selectedState != next.selectedState ||
          prev.sort != next.sort ||
          prev.query != next.query ||
          prev.center != next.center ||
          prev.conditions != next.conditions ||
          !mapEquals(prev.attributes, next.attributes);
      if (changed) {
        unawaited(refresh());
      }
    });

    ref.onDispose(() {
      _disposed = true;
      _cancelInFlight();
    });

    return BrowseFeedState(layoutMode: initialLayout);
  }

  BrowseLayoutMode _readPersistedLayout() {
    final prefs = _tryReadPrefs();
    final raw = prefs?.getString(_kBrowseLayoutPrefKey);
    return raw == 'list' ? BrowseLayoutMode.list : BrowseLayoutMode.grid;
  }

  SharedPreferences? _tryReadPrefs() {
    try {
      return ref.read(prefsProvider);
    } on UnimplementedError {
      return null;
    }
  }

  /// Toggles between 2-column grid and list layout and persists preference.
  Future<void> toggleLayout() async {
    final next = state.layoutMode == BrowseLayoutMode.grid
        ? BrowseLayoutMode.list
        : BrowseLayoutMode.grid;
    state = state.copyWith(layoutMode: next);
    final prefs = _tryReadPrefs();
    if (prefs != null) {
      await prefs.setString(
        _kBrowseLayoutPrefKey,
        next == BrowseLayoutMode.list ? 'list' : 'grid',
      );
    }
  }

  /// Updates sort order via shared [discoveryFilterProvider] (which triggers refresh).
  void setSort(SortOrder sort) {
    ref.read(discoveryFilterProvider.notifier).setSort(sort);
  }

  /// Resets cursor and fetches page 1 from `GET /v1/search`.
  Future<void> refresh() async {
    _cancelInFlight();
    final token = CancelToken();
    _activeCancelToken = token;
    final generation = ++_queryGeneration;

    final filter = ref.read(discoveryFilterProvider);
    final repo = ref.read(browseRepositoryProvider);

    state = state.copyWith(
      isLoading: true,
      isLoadingMore: false,
      errorMessage: null,
      paginationError: null,
    );

    try {
      final page = await repo.fetchListings(
        filter: filter,
        cursor: null,
        limit: 20,
        cancelToken: token,
      );
      if (_disposed || generation != _queryGeneration || token.isCancelled) {
        return;
      }

      state = state.copyWith(
        items: List<ListingCardDto>.unmodifiable(page.items),
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
        totalApprox: page.totalApprox ?? page.items.length,
        isLoading: false,
        isOfflineCache: false,
        errorMessage: null,
        paginationError: null,
      );

      unawaited(repo.writeCachedFeed(filter.mode.wireKey, page.items));
    } on DioException catch (e) {
      if (e.type == DioExceptionType.cancel || generation != _queryGeneration) {
        return;
      }
      await _handleRefreshFailure(repo, filter.mode.wireKey, e.message);
    } on Object catch (e) {
      if (generation != _queryGeneration) {
        return;
      }
      await _handleRefreshFailure(repo, filter.mode.wireKey, e.toString());
    }
  }

  Future<void> _handleRefreshFailure(
    BrowseRepository repo,
    String modeKey,
    String? message,
  ) async {
    final cached = await repo.readCachedFeed(modeKey);
    if (_disposed) {
      return;
    }
    if (cached.isNotEmpty) {
      state = state.copyWith(
        items: List<ListingCardDto>.unmodifiable(cached),
        isLoading: false,
        isOfflineCache: true,
        hasMore: false,
        nextCursor: null,
        errorMessage: null,
      );
      return;
    }
    state = state.copyWith(
      isLoading: false,
      errorMessage: message ?? 'Network error',
    );
  }

  /// Appends the next cursor-paginated page, deduplicating by listing ID and
  /// protecting against stale cursor races via [_queryGeneration] (`08 §6.7`).
  Future<void> loadMore() async {
    if (state.isLoading || state.isLoadingMore || !state.hasMore) {
      return;
    }
    final cursor = state.nextCursor;
    if (cursor == null || cursor.isEmpty) {
      return;
    }

    final token = CancelToken();
    _activeCancelToken = token;
    final generation = _queryGeneration;
    final filter = ref.read(discoveryFilterProvider);
    final repo = ref.read(browseRepositoryProvider);

    state = state.copyWith(isLoadingMore: true, paginationError: null);

    try {
      final page = await repo.fetchListings(
        filter: filter,
        cursor: cursor,
        limit: 20,
        cancelToken: token,
      );
      if (_disposed || generation != _queryGeneration || token.isCancelled) {
        return;
      }

      final seenIds = <String>{for (final item in state.items) item.id};
      final merged = List<ListingCardDto>.of(state.items);
      for (final item in page.items) {
        if (seenIds.add(item.id)) {
          merged.add(item);
        }
      }

      state = state.copyWith(
        items: List<ListingCardDto>.unmodifiable(merged),
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
        totalApprox: page.totalApprox ?? state.totalApprox,
        isLoadingMore: false,
        paginationError: null,
      );
    } on DioException catch (e) {
      if (e.type == DioExceptionType.cancel || generation != _queryGeneration) {
        return;
      }
      state = state.copyWith(
        isLoadingMore: false,
        paginationError: e.message ?? 'Pagination failed',
      );
    } on Object catch (e) {
      if (generation != _queryGeneration) {
        return;
      }
      state = state.copyWith(
        isLoadingMore: false,
        paginationError: e.toString(),
      );
    }
  }

  /// Number of listings that would match with [attributes] applied, for the
  /// filter sheet's live count. Returns `null` when it cannot be determined.
  Future<int?> countForAttributes(Map<String, Object?> attributes) async {
    try {
      final page = await ref.read(browseRepositoryProvider).fetchListings(
            filter: ref
                .read(discoveryFilterProvider)
                .copyWith(attributes: attributes),
            limit: 50,
          );
      // Browse queries report the page size as `totalApprox`, so it is only a
      // real total when everything fits on the page or it exceeds the page.
      final total = page.totalApprox ?? page.items.length;
      return page.hasMore && total <= page.items.length ? null : total;
    } on Object {
      return null;
    }
  }

  /// Widens the shared discovery radius to 25 km (or 50 km if already >= 25 km).
  void widenRadius() {
    ref.read(discoveryFilterProvider.notifier).widenRadius(targetKm: 25);
  }

  /// Clears all non-geo facet filters via shared [discoveryFilterProvider].
  void clearFilters() {
    ref.read(discoveryFilterProvider.notifier).clearFacets();
  }

  void _cancelInFlight() {
    final token = _activeCancelToken;
    if (token != null && !token.isCancelled) {
      token.cancel('superseded');
    }
    _activeCancelToken = null;
  }
}

/// Canonical Riverpod provider for `BrowseFeedScreen`.
final browseFeedControllerProvider =
    NotifierProvider<BrowseFeedController, BrowseFeedState>(
  BrowseFeedController.new,
);
