import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';

/// Cached snapshot of an Explore viewport for offline resilience (`08 §5.5`).
@immutable
class ExploreViewportCacheSnapshot {
  const ExploreViewportCacheSnapshot({
    required this.viewport,
    required this.listings,
    required this.savedAtUtc,
  });

  final MapViewportResponse viewport;
  final List<ListingCardDto> listings;
  final DateTime savedAtUtc;

  Map<String, Object?> toJson() => <String, Object?>{
        'viewport': viewport.toJson(),
        'listings': listings.map((e) => e.toJson()).toList(growable: false),
        'savedAtUtc': savedAtUtc.toUtc().toIso8601String(),
      };

  static ExploreViewportCacheSnapshot? fromJson(Object? raw) {
    if (raw is! Map<Object?, Object?>) {
      return null;
    }
    final map = Map<String, Object?>.from(raw);
    final viewportRaw = map['viewport'];
    final listingsRaw = map['listings'];
    final savedRaw = map['savedAtUtc']?.toString();
    if (viewportRaw is! Map<Object?, Object?>) {
      return null;
    }
    try {
      final viewport = MapViewportResponse.fromJson(
        Map<String, dynamic>.from(viewportRaw),
      );
      final listings = listingsRaw is List<Object?>
          ? listingsRaw
              .whereType<Map<Object?, Object?>>()
              .map(
                (item) => ListingCardDto.fromJson(
                  Map<String, dynamic>.from(item),
                ),
              )
              .toList(growable: false)
          : const <ListingCardDto>[];
      final savedAt =
          (savedRaw != null ? DateTime.tryParse(savedRaw) : null)?.toUtc() ??
              DateTime.now().toUtc();
      return ExploreViewportCacheSnapshot(
        viewport: viewport,
        listings: listings,
        savedAtUtc: savedAt,
      );
    } on Object {
      return null;
    }
  }
}

/// Abstract repository contract for `features/explore/` (`07 §2.1`).
abstract interface class ExploreRepository {
  Future<MapViewportResponse> fetchViewport({
    required DiscoveryFilterState filter,
    required GeoBoundsDto bounds,
    required int zoom,
    String? since,
    CancelToken? cancelToken,
  });

  Future<List<ListingCardDto>> fetchCarouselListings({
    required DiscoveryFilterState filter,
    required GeoBoundsDto bounds,
    int limit = 20,
    CancelToken? cancelToken,
  });

  Future<ExploreViewportCacheSnapshot?> readCachedViewport(String modeKey);

  Future<void> writeCachedViewport(
    String modeKey,
    ExploreViewportCacheSnapshot snapshot,
  );
}
