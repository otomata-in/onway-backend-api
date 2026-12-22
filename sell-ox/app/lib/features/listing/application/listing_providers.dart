import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/features/listing/data/listing_repository.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';

/// Tracks which listing IDs have already fired `POST /v1/listings/:id/view`
/// during the current app session (`1x/session`).
class ListingViewTracker {
  ListingViewTracker(this._repository);

  final ListingRepository _repository;
  final Set<String> _viewedIds = <String>{};

  bool hasTracked(String listingId) => _viewedIds.contains(listingId);

  Future<bool> trackOnce(
    String listingId, {
    required bool isOwner,
    required bool isActive,
  }) async {
    if (isOwner || !isActive || listingId.trim().isEmpty) {
      return false;
    }
    if (!_viewedIds.add(listingId)) {
      return false;
    }
    await _repository.trackView(listingId);
    return true;
  }
}

final listingViewTrackerProvider = Provider<ListingViewTracker>((ref) {
  return ListingViewTracker(ref.watch(listingRepositoryProvider));
});

/// Fetches listing detail for UUID or `publicCode` (`SX-*`).
final listingDetailProvider =
    FutureProvider.autoDispose.family<ListingDetailModel, String>(
  (ref, id) async {
    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);
    return ref.watch(listingRepositoryProvider).fetchDetail(
          id,
          cancelToken: cancelToken,
        );
  },
);

/// Fetches similar listings rail for a listing ID.
final listingSimilarProvider =
    FutureProvider.autoDispose.family<List<SimilarListingItem>, String>(
  (ref, id) async {
    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);
    return ref.watch(listingRepositoryProvider).fetchSimilar(
          id,
          cancelToken: cancelToken,
        );
  },
);
