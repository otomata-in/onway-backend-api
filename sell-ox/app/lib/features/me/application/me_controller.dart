import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/generated/enums.dart'
    hide SellerAnalyticsWindow;
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/features/me/data/me_repository.dart';
import 'package:sellox/features/me/domain/me_models.dart';
import 'package:sellox/features/me/domain/referral_models.dart';
import 'package:sellox/features/me/me_p3_exports.dart';

/// Combined state for the `/me` profile hub (`09 §5`).
@immutable
class MeDashboardState {
  const MeDashboardState({
    this.profile,
    this.stats = const MeStats(),
    this.mcpStatus = const MeMcpStatus(),
    this.unread = const MeUnreadSummary(),
    this.isOffline = false,
    this.cachedAt,
  });

  final AuthUserSummary? profile;
  final MeStats stats;
  final MeMcpStatus mcpStatus;
  final MeUnreadSummary unread;
  final bool isOffline;
  final DateTime? cachedAt;

  MeDashboardState copyWith({
    AuthUserSummary? profile,
    MeStats? stats,
    MeMcpStatus? mcpStatus,
    MeUnreadSummary? unread,
    bool? isOffline,
    DateTime? cachedAt,
  }) {
    return MeDashboardState(
      profile: profile ?? this.profile,
      stats: stats ?? this.stats,
      mcpStatus: mcpStatus ?? this.mcpStatus,
      unread: unread ?? this.unread,
      isOffline: isOffline ?? this.isOffline,
      cachedAt: cachedAt ?? this.cachedAt,
    );
  }
}

/// Loads and refreshes profile, trust stats, MCP status, and unread badges for `/me`.
class MeDashboardController extends AsyncNotifier<MeDashboardState> {
  @override
  Future<MeDashboardState> build() async {
    final authState = ref.watch(authStateProvider);
    if (!authState.isAuthenticated) {
      return const MeDashboardState();
    }

    final repo = ref.watch(meRepositoryProvider);
    final cachedProfile = await repo.readCachedProfile();
    final cachedStats = await repo.readCachedStats();

    try {
      final profile = await repo.fetchProfile();
      final results = await Future.wait<Object>(<Future<Object>>[
        repo.fetchStats().catchError((_) => cachedStats?.$1 ?? const MeStats()),
        repo.fetchMcpStatus().catchError((_) => const MeMcpStatus()),
        repo.fetchUnreadCounts().catchError((_) => const MeUnreadSummary()),
      ]);
      return MeDashboardState(
        profile: profile,
        stats: results[0] as MeStats,
        mcpStatus: results[1] as MeMcpStatus,
        unread: results[2] as MeUnreadSummary,
      );
    } on DioException catch (err) {
      final failure = AppFailure.fromDioException(err);
      if (failure is NetworkFailure &&
          (cachedProfile != null || authState.userOrNull != null)) {
        return MeDashboardState(
          profile: cachedProfile ?? authState.userOrNull,
          stats: cachedStats?.$1 ?? const MeStats(),
          isOffline: true,
          cachedAt: cachedStats?.$2,
        );
      }
      rethrow;
    }
  }

  Future<void> refresh() async {
    final prev = state.valueOrNull;
    state = const AsyncLoading<MeDashboardState>().copyWithPrevious(state);
    try {
      final next = await build();
      state = AsyncData<MeDashboardState>(next);
    } on Object catch (err, st) {
      if (prev != null) {
        state = AsyncData<MeDashboardState>(prev.copyWith(isOffline: true));
      } else {
        state = AsyncError<MeDashboardState>(err, st);
      }
    }
  }

  Future<AuthUserSummary> updateDisplayName(String displayName) async {
    final repo = ref.read(meRepositoryProvider);
    final updated = await repo.updateProfile(displayName: displayName);
    final current = state.valueOrNull;
    if (current != null) {
      state = AsyncData<MeDashboardState>(current.copyWith(profile: updated));
    }
    return updated;
  }
}

final meDashboardProvider =
    AsyncNotifierProvider<MeDashboardController, MeDashboardState>(
  MeDashboardController.new,
);

/// Currently selected inventory tab on `/me/listings`.
final myListingsStatusTabProvider = StateProvider<ListingStatus>(
  (ref) => ListingStatus.active,
);

/// State for one status tab of `/me/listings`.
@immutable
class MyListingsState {
  const MyListingsState({
    required this.status,
    required this.items,
    this.nextCursor,
    this.hasMore = false,
    this.isLoadingMore = false,
    this.busyListingId,
  });

  final ListingStatus status;
  final List<SellerListingItem> items;
  final String? nextCursor;
  final bool hasMore;
  final bool isLoadingMore;
  final String? busyListingId;

  MyListingsState copyWith({
    List<SellerListingItem>? items,
    String? nextCursor,
    bool? hasMore,
    bool? isLoadingMore,
    Object? busyListingId = _unset,
  }) {
    return MyListingsState(
      status: status,
      items: items ?? this.items,
      nextCursor: nextCursor ?? this.nextCursor,
      hasMore: hasMore ?? this.hasMore,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
      busyListingId: identical(busyListingId, _unset)
          ? this.busyListingId
          : busyListingId as String?,
    );
  }
}

const Object _unset = Object();

/// Manages seller inventory listings and optimistic lifecycle actions for `/me/listings`.
class MyListingsController
    extends FamilyAsyncNotifier<MyListingsState, ListingStatus> {
  @override
  Future<MyListingsState> build(ListingStatus arg) async {
    final repo = ref.watch(meRepositoryProvider);
    final page = await repo.fetchMyListings(status: arg);
    return MyListingsState(
      status: arg,
      items: page.items,
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    );
  }

  Future<void> refresh() async {
    state = const AsyncLoading<MyListingsState>().copyWithPrevious(state);
    state = await AsyncValue.guard(() => build(arg));
  }

  Future<void> loadMore() async {
    final current = state.valueOrNull;
    if (current == null ||
        !current.hasMore ||
        current.isLoadingMore ||
        current.nextCursor == null) {
      return;
    }
    state = AsyncData<MyListingsState>(current.copyWith(isLoadingMore: true));
    try {
      final repo = ref.read(meRepositoryProvider);
      final page = await repo.fetchMyListings(
        status: arg,
        cursor: current.nextCursor,
      );
      state = AsyncData<MyListingsState>(
        current.copyWith(
          items: <SellerListingItem>[...current.items, ...page.items],
          nextCursor: page.nextCursor,
          hasMore: page.hasMore,
          isLoadingMore: false,
        ),
      );
    } on Object {
      state = AsyncData<MyListingsState>(current.copyWith(isLoadingMore: false));
      rethrow;
    }
  }

  Future<void> publish(String id) async {
    await _runTransition(
      id,
      () => ref.read(meRepositoryProvider).publishListing(id),
    );
  }

  Future<void> pause(String id) async {
    await _runTransition(
      id,
      () => ref.read(meRepositoryProvider).pauseListing(id),
    );
  }

  Future<void> resume(String id) async {
    await _runTransition(
      id,
      () => ref.read(meRepositoryProvider).resumeListing(id),
    );
  }

  Future<void> releaseReservation(String id) async {
    await _runTransition(
      id,
      () => ref.read(meRepositoryProvider).releaseReservation(id),
    );
  }

  Future<void> reserve(String id, {int hours = 24}) async {
    await _runTransition(
      id,
      () => ref.read(meRepositoryProvider).reserveListing(id, hours: hours),
    );
  }

  Future<void> markSold(
    String id, {
    String? buyerConversationId,
    int? soldPriceInr,
  }) async {
    await _runTransition(
      id,
      () => ref.read(meRepositoryProvider).markSold(
            id,
            buyerConversationId: buyerConversationId,
            soldPriceInr: soldPriceInr,
          ),
    );
  }

  Future<void> renew(String id) async {
    await _runTransition(
      id,
      () => ref.read(meRepositoryProvider).renewListing(id),
    );
  }

  Future<SellerListingItem> duplicate(SellerListingItem source) async {
    final repo = ref.read(meRepositoryProvider);
    final created = await repo.duplicateListing(source);
    ref.invalidate(myListingsControllerProvider(ListingStatus.draft));
    ref.invalidate(meDashboardProvider);
    return created;
  }

  Future<void> deleteListing(String id) async {
    final current = state.valueOrNull;
    if (current == null) {
      return;
    }
    state = AsyncData<MyListingsState>(current.copyWith(busyListingId: id));
    try {
      await ref.read(meRepositoryProvider).deleteListing(id);
      final remaining =
          current.items.where((item) => item.id != id).toList(growable: false);
      state = AsyncData<MyListingsState>(
        current.copyWith(items: remaining, busyListingId: null),
      );
      ref.invalidate(meDashboardProvider);
    } on Object {
      state = AsyncData<MyListingsState>(current.copyWith(busyListingId: null));
      rethrow;
    }
  }

  Future<void> _runTransition(
    String id,
    Future<SellerListingItem> Function() action,
  ) async {
    final current = state.valueOrNull;
    if (current == null) {
      return;
    }
    state = AsyncData<MyListingsState>(current.copyWith(busyListingId: id));
    try {
      final updated = await action();
      final nextItems = updated.status == arg
          ? current.items
              .map((item) => item.id == id ? updated : item)
              .toList(growable: false)
          : current.items.where((item) => item.id != id).toList(growable: false);
      state = AsyncData<MyListingsState>(
        current.copyWith(items: nextItems, busyListingId: null),
      );
      if (updated.status != arg) {
        ref.invalidate(myListingsControllerProvider(updated.status));
      }
      ref.invalidate(meDashboardProvider);
    } on Object {
      state = AsyncData<MyListingsState>(current.copyWith(busyListingId: null));
      rethrow;
    }
  }
}

final myListingsControllerProvider = AsyncNotifierProvider.family<
    MyListingsController, MyListingsState, ListingStatus>(
  MyListingsController.new,
);

/// Buyer conversations selector for the `Mark Sold` sheet.
final listingConversationsForSoldProvider = FutureProvider.family<
    List<SellerListingConversationOption>, String>((ref, listingId) {
  return ref.watch(meRepositoryProvider).fetchConversationsForListing(listingId);
});

/// Selected lookback window (`7d` / `30d` / `90d`) on `/me` funnel analytics card.
final sellerAnalyticsWindowProvider = StateProvider<SellerAnalyticsWindow>(
  (ref) => SellerAnalyticsWindow.w30d,
);

/// Fetches fallback-safe seller funnel analytics for `/me` (`P3-APP-02`).
final sellerFunnelAnalyticsProvider =
    FutureProvider.autoDispose<SellerFunnelAnalyticsData>((ref) async {
  final window = ref.watch(sellerAnalyticsWindowProvider);
  final fallbackStats =
      ref.watch(meDashboardProvider).valueOrNull?.stats ?? const MeStats();
  return ref.watch(meRepositoryProvider).fetchFunnelAnalytics(
        window: window,
        fallbackStats: fallbackStats,
      );
});

/// Loads and refreshes `GET /v1/me/referrals` for `/me`, `/me/referrals`, and
/// `ReferralBoostSheet` on `/me/listings`.
class MeReferralsController extends AsyncNotifier<MeReferralSummary> {
  @override
  Future<MeReferralSummary> build() async {
    final authState = ref.watch(authStateProvider);
    if (!authState.isAuthenticated) {
      return MeReferralSummary.empty();
    }
    final user = authState.userOrNull;
    try {
      return await ref.watch(meRepositoryProvider).fetchReferrals();
    } on Object {
      // Resilient fallback derived from `GET /v1/me` quotas if offline/mocked.
      return MeReferralSummary.empty(
        monthlyAdsLimit: user?.quotas.monthlyListingsLimit ??
            user?.quotas.activeListingsLimit ??
            20,
        boostCreditsAvailable:
            user?.quotas.referralBoostCreditsAvailable ?? 0,
        boostCreditsTotal: user?.quotas.referralBoostCreditsTotal ?? 0,
      );
    }
  }

  Future<void> refresh() async {
    state = const AsyncLoading<MeReferralSummary>().copyWithPrevious(state);
    state = await AsyncValue.guard(build);
  }

  Future<ReferralClaimResult> claimCode(String code) async {
    final res = await ref.read(meRepositoryProvider).claimReferralCode(code);
    await refresh();
    ref.invalidate(meDashboardProvider);
    return res;
  }

  Future<ReferralBoostRedeemResult> redeemBoost({
    required String listingId,
  }) async {
    final res = await ref.read(meRepositoryProvider).redeemReferralBoost(
          listingId: listingId,
        );
    await refresh();
    ref.invalidate(meDashboardProvider);
    ref.invalidate(myListingsControllerProvider(ListingStatus.active));
    return res;
  }
}

final meReferralsProvider =
    AsyncNotifierProvider<MeReferralsController, MeReferralSummary>(
  MeReferralsController.new,
);
