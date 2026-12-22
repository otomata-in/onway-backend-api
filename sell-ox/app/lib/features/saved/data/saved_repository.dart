import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/models/api_envelope.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/features/saved/domain/saved_models.dart';

/// Repository for `/me/saved` watchlist with offline disk cache fallback (`09 §7.5`).
class SavedRepository {
  SavedRepository({
    required Dio dio,
    required DiskJsonCache diskCache,
  })  : _dio = dio,
        _diskCache = diskCache;

  static const String cacheKey = 'watchlist_v1';

  final Dio _dio;
  final DiskJsonCache _diskCache;

  Future<(List<WatchlistEntry>, DateTime?)?> readCached() async {
    final entry = await _diskCache.read(cacheKey);
    final raw = entry?.data;
    if (raw is! List<Object?>) {
      return null;
    }
    final items = raw
        .whereType<Map<Object?, Object?>>()
        .map((item) => WatchlistEntry.fromJson(Map<String, Object?>.from(item)))
        .toList(growable: false);
    return (items, entry?.updatedAt);
  }

  Future<WatchlistPage> fetchWatchlist({
    String? cursor,
    int limit = 20,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.watchlist,
      queryParameters: <String, Object?>{
        'limit': limit,
        if (cursor != null && cursor.isNotEmpty) 'cursor': cursor,
      },
    );
    final root = response.data is Map<Object?, Object?>
        ? Map<String, Object?>.from(response.data! as Map<Object?, Object?>)
        : const <String, Object?>{};
    final envelope = ApiEnvelope.listFromJson<WatchlistEntry>(
      root,
      WatchlistEntry.fromJson,
    );
    if (cursor == null || cursor.isEmpty) {
      await _diskCache.write(
        cacheKey,
        envelope.data.map((e) => e.toJson()).toList(growable: false),
      );
    }
    return WatchlistPage(
      items: envelope.data,
      nextCursor: envelope.meta?.nextCursor,
      hasMore: envelope.meta?.hasMore ?? false,
    );
  }

  Future<void> watchListing(String listingId) async {
    await _dio.put<Object?>(Endpoints.watchlistItem(listingId));
  }

  Future<void> unwatchListing(String listingId) async {
    await _dio.delete<Object?>(Endpoints.watchlistItem(listingId));
  }

  Future<void> persistSnapshot(List<WatchlistEntry> items) async {
    await _diskCache.write(
      cacheKey,
      items.map((e) => e.toJson()).toList(growable: false),
    );
  }
}

final savedRepositoryProvider = Provider<SavedRepository>((ref) {
  return SavedRepository(
    dio: ref.watch(apiDioProvider),
    diskCache: ref.watch(diskJsonCacheProvider),
  );
});
