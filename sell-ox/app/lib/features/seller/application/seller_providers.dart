import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/features/seller/data/seller_repository.dart';
import 'package:sellox/features/seller/domain/seller_models.dart';
import 'package:sellox/features/seller/seller_p3_exports.dart';

/// Fetches the public seller profile for [sellerId].
final sellerProfileProvider =
    FutureProvider.autoDispose.family<SellerPublicProfile, String>(
  (ref, sellerId) async {
    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);
    return ref.watch(sellerRepositoryProvider).fetchProfile(
          sellerId,
          cancelToken: cancelToken,
        );
  },
);

/// Query key for paginated seller listings.
typedef SellerListingsQuery = ({String sellerId, String status});

/// Cursor-paginated seller listings controller.
class SellerListingsNotifier
    extends AutoDisposeFamilyAsyncNotifier<SellerListingsPage, SellerListingsQuery> {
  @override
  Future<SellerListingsPage> build(SellerListingsQuery arg) async {
    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);
    return ref.watch(sellerRepositoryProvider).fetchListings(
          arg.sellerId,
          status: arg.status,
          cancelToken: cancelToken,
        );
  }

  Future<void> loadMore() async {
    final current = state.valueOrNull;
    if (current == null || !current.hasMore || current.nextCursor == null) {
      return;
    }
    final nextPage = await ref.read(sellerRepositoryProvider).fetchListings(
          arg.sellerId,
          status: arg.status,
          cursor: current.nextCursor,
        );
    state = AsyncData<SellerListingsPage>(
      SellerListingsPage(
        items: <SellerListingItem>[...current.items, ...nextPage.items],
        nextCursor: nextPage.nextCursor,
        hasMore: nextPage.hasMore,
      ),
    );
  }
}

final sellerListingsProvider = AsyncNotifierProvider.autoDispose
    .family<SellerListingsNotifier, SellerListingsPage, SellerListingsQuery>(
  SellerListingsNotifier.new,
);

/// Fetches verified post-deal reviews for [sellerId] (`P3-APP-02`).
final sellerReviewsProvider =
    FutureProvider.autoDispose.family<List<VerifiedDealReviewDto>, String>(
  (ref, sellerId) async {
    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);
    return ref.watch(sellerRepositoryProvider).fetchReviews(
          sellerId,
          cancelToken: cancelToken,
        );
  },
);
