import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/features/listing/data/listing_repository.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';
import 'package:sellox/features/listing/domain/listing_p2_models.dart';
import 'package:sellox/features/listing/domain/partner_inspection.dart';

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

/// Partner inspection badge for a listing; null when it was not inspected.
final listingInspectionProvider =
    FutureProvider.autoDispose.family<PartnerInspectionSummary?, String>(
  (ref, id) async {
    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);
    return ref.watch(listingRepositoryProvider).fetchInspection(
          id,
          cancelToken: cancelToken,
        );
  },
);

typedef ListingInsightQuery = ({
  String id,
  int priceInr,
  String? priceVerdict,
});

/// Fetches fair-price IQR band for a listing with fallback safety (`P2-APP-03`).
final listingPriceInsightProvider =
    FutureProvider.autoDispose.family<FairPriceBand, ListingInsightQuery>(
  (ref, query) async {
    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);
    return ref.watch(listingRepositoryProvider).fetchPriceInsight(
          query.id,
          fallbackPriceInr: query.priceInr,
          fallbackVerdict: query.priceVerdict,
          cancelToken: cancelToken,
        );
  },
);

typedef ListingHistoryQuery = ({
  String id,
  int priceInr,
  DateTime? createdAt,
});

/// Fetches price/relist history timeline events (`P2-APP-03`).
final listingPriceHistoryProvider = FutureProvider.autoDispose
    .family<List<PriceHistoryEvent>, ListingHistoryQuery>(
  (ref, query) async {
    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);
    return ref.watch(listingRepositoryProvider).fetchPriceHistory(
          query.id,
          fallbackPriceInr: query.priceInr,
          fallbackCreatedAt: query.createdAt,
          cancelToken: cancelToken,
        );
  },
);

/// Fetches public Q&A thread items for a listing (`P2-APP-03`).
final listingQuestionsProvider =
    FutureProvider.autoDispose.family<List<ListingQaItem>, String>(
  (ref, id) async {
    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);
    return ref.watch(listingRepositoryProvider).fetchQuestions(
          id,
          cancelToken: cancelToken,
        );
  },
);
