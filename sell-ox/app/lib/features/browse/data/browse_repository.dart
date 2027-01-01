import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/features/browse/domain/browse_models.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';

/// Abstract repository contract for `features/browse/` (`07 §2.1`).
abstract interface class BrowseRepository {
  Future<BrowsePageResult<ListingCardDto>> fetchListings({
    required DiscoveryFilterState filter,
    String? cursor,
    int limit = 20,
    CancelToken? cancelToken,
  });

  /// Latest listings saved by the signed-in user (`GET /v1/watchlist`).
  Future<List<ListingCardDto>> fetchSavedListings();

  Future<List<ListingCardDto>> readCachedFeed(String modeKey);

  Future<void> writeCachedFeed(String modeKey, List<ListingCardDto> items);
}

/// Concrete [BrowseRepository] backed by `apiDioProvider` and [DiskJsonCache].
class BrowseRepositoryImpl implements BrowseRepository {
  BrowseRepositoryImpl({
    required Dio dio,
    required DiskJsonCache cache,
  })  : _dio = dio,
        _cache = cache;

  final Dio _dio;
  final DiskJsonCache _cache;

  static const Duration cacheTtl = Duration(hours: 24);

  static String cacheKeyForMode(String modeKey) => 'last_browse_feed_$modeKey';

  @override
  Future<BrowsePageResult<ListingCardDto>> fetchListings({
    required DiscoveryFilterState filter,
    String? cursor,
    int limit = 20,
    CancelToken? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.search,
      queryParameters: filter.toSearchQueryParams(
        limit: limit,
        cursor: cursor,
      ),
      cancelToken: cancelToken,
    );

    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      final parsed = SearchListingsResponse.fromJson(
        Map<String, dynamic>.from(raw),
      );
      return BrowsePageResult<ListingCardDto>(
        items: parsed.data,
        nextCursor: parsed.meta.nextCursor,
        hasMore: parsed.meta.hasMore,
        totalApprox: parsed.meta.totalApprox,
      );
    }
    throw const FormatException('Invalid browse search response envelope.');
  }

  @override
  Future<List<ListingCardDto>> fetchSavedListings() async {
    final response = await _dio.get<Object?>(
      Endpoints.watchlist,
      queryParameters: <String, Object?>{'limit': 20},
    );
    final raw = response.data;
    final data = raw is Map<Object?, Object?> ? raw['data'] : null;
    if (data is! List<Object?>) {
      throw const FormatException('Invalid watchlist response envelope.');
    }
    return data
        .whereType<Map<Object?, Object?>>()
        .map(
          (e) => WatchlistItemDto.fromJson(Map<String, dynamic>.from(e)).listing,
        )
        .toList(growable: false);
  }

  @override
  Future<List<ListingCardDto>> readCachedFeed(String modeKey) async {
    final entry = await _cache.read(
      cacheKeyForMode(modeKey),
      maxAge: cacheTtl,
    );
    final raw = entry?.data;
    if (raw is! List<Object?>) {
      return const <ListingCardDto>[];
    }
    try {
      return raw
          .whereType<Map<Object?, Object?>>()
          .map(
            (e) => ListingCardDto.fromJson(Map<String, dynamic>.from(e)),
          )
          .toList(growable: false);
    } on Object {
      return const <ListingCardDto>[];
    }
  }

  @override
  Future<void> writeCachedFeed(
    String modeKey,
    List<ListingCardDto> items,
  ) async {
    await _cache.write(
      cacheKeyForMode(modeKey),
      items.map((e) => e.toJson()).toList(growable: false),
    );
  }
}

/// Overridable [BrowseRepository] provider.
final browseRepositoryProvider = Provider<BrowseRepository>((ref) {
  return BrowseRepositoryImpl(
    dio: ref.watch(apiDioProvider),
    cache: ref.watch(diskJsonCacheProvider),
  );
});
