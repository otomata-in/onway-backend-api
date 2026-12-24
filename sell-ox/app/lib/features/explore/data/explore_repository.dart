import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';
import 'package:sellox/features/explore/domain/explore_models.dart';

/// Concrete [ExploreRepository] backed by `apiDioProvider` and [DiskJsonCache].
class ExploreRepositoryImpl implements ExploreRepository {
  ExploreRepositoryImpl({
    required Dio dio,
    required DiskJsonCache cache,
  })  : _dio = dio,
        _cache = cache;

  final Dio _dio;
  final DiskJsonCache _cache;

  static const Duration cacheTtl = Duration(hours: 24);

  static String cacheKeyForMode(String modeKey) =>
      'last_explore_viewport_$modeKey';

  @override
  Future<MapViewportResponse> fetchViewport({
    required DiscoveryFilterState filter,
    required GeoBoundsDto bounds,
    required int zoom,
    String? since,
    CancelToken? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.mapListings,
      queryParameters: filter.toMapQueryParams(
        viewportBounds: bounds,
        zoom: zoom,
        since: since,
      ),
      cancelToken: cancelToken,
    );

    final payload = _unwrapData(response.data);
    return MapViewportResponse.fromJson(payload);
  }

  @override
  Future<List<ListingCardDto>> fetchCarouselListings({
    required DiscoveryFilterState filter,
    required GeoBoundsDto bounds,
    int limit = 20,
    CancelToken? cancelToken,
  }) async {
    final isAllIndia = filter.geoScope == GeoScope.allIndia;
    final effectiveFilter = isAllIndia ? filter : filter.copyWith(bbox: bounds);
    final response = await _dio.get<Object?>(
      Endpoints.search,
      queryParameters: effectiveFilter.toSearchQueryParams(
        limit: limit,
        useBbox: !isAllIndia,
      ),
      cancelToken: cancelToken,
    );

    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      final dataList = raw['data'];
      if (dataList is List<Object?>) {
        return dataList
            .whereType<Map<Object?, Object?>>()
            .map(
              (item) => ListingCardDto.fromJson(
                Map<String, dynamic>.from(item),
              ),
            )
            .toList(growable: false);
      }
    }
    return const <ListingCardDto>[];
  }

  @override
  Future<ExploreViewportCacheSnapshot?> readCachedViewport(
    String modeKey,
  ) async {
    final entry = await _cache.read(
      cacheKeyForMode(modeKey),
      maxAge: cacheTtl,
    );
    if (entry == null) {
      return null;
    }
    return ExploreViewportCacheSnapshot.fromJson(entry.data);
  }

  @override
  Future<void> writeCachedViewport(
    String modeKey,
    ExploreViewportCacheSnapshot snapshot,
  ) async {
    await _cache.write(
      cacheKeyForMode(modeKey),
      snapshot.toJson(),
      now: snapshot.savedAtUtc,
    );
  }

  Map<String, dynamic> _unwrapData(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      final data = raw['data'];
      if (data is Map<Object?, Object?>) {
        return Map<String, dynamic>.from(data);
      }
      return Map<String, dynamic>.from(raw);
    }
    throw const FormatException('Invalid map viewport response envelope.');
  }
}

/// Overridable [ExploreRepository] provider.
final exploreRepositoryProvider = Provider<ExploreRepository>((ref) {
  return ExploreRepositoryImpl(
    dio: ref.watch(apiDioProvider),
    cache: ref.watch(diskJsonCacheProvider),
  );
});
