import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/models/api_envelope.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/features/alerts/domain/alerts_models.dart';

/// Repository for `/me/alerts` saved searches and dynamic quota (`09 §8.5`).
class AlertsRepository {
  AlertsRepository({
    required Dio dio,
    required DiskJsonCache diskCache,
  })  : _dio = dio,
        _diskCache = diskCache;

  static const String cacheKey = 'saved_searches_v1';

  final Dio _dio;
  final DiskJsonCache _diskCache;

  Future<(List<SavedSearchAlert>, DateTime?)?> readCached() async {
    final entry = await _diskCache.read(cacheKey);
    final raw = entry?.data;
    if (raw is! List<Object?>) {
      return null;
    }
    final items = raw
        .whereType<Map<Object?, Object?>>()
        .map((e) => SavedSearchAlert.fromJson(Map<String, Object?>.from(e)))
        .toList(growable: false);
    return (items, entry?.updatedAt);
  }

  Future<List<SavedSearchAlert>> fetchSavedSearches() async {
    final response = await _dio.get<Object?>(Endpoints.savedSearches);
    final root = _asMap(response.data);
    final envelope = ApiEnvelope.listFromJson<SavedSearchAlert>(
      root,
      SavedSearchAlert.fromJson,
    );
    await _diskCache.write(
      cacheKey,
      envelope.data.map((e) => e.toJson()).toList(growable: false),
    );
    return envelope.data;
  }

  Future<AlertQuota> fetchQuota() async {
    final response = await _dio.get<Object?>(Endpoints.me);
    return AlertQuota.fromMeJson(_asMap(response.data));
  }

  Future<SavedSearchAlert> updateSavedSearch(
    String id, {
    String? name,
    AlertFrequency? alertFrequency,
    bool? isPaused,
  }) async {
    final response = await _dio.patch<Object?>(
      Endpoints.savedSearch(id),
      data: <String, Object?>{
        if (name != null) 'name': name.trim(),
        if (alertFrequency != null) 'alertFrequency': alertFrequency.wireValue,
        if (isPaused != null) 'isPaused': isPaused,
      },
    );
    final root = _asMap(response.data);
    final dataRaw = root['data'];
    final payload = dataRaw is Map<Object?, Object?>
        ? Map<String, Object?>.from(dataRaw)
        : root;
    return SavedSearchAlert.fromJson(payload);
  }

  Future<void> deleteSavedSearch(String id) async {
    await _dio.delete<Object?>(Endpoints.savedSearch(id));
  }

  Future<void> persistSnapshot(List<SavedSearchAlert> items) async {
    await _diskCache.write(
      cacheKey,
      items.map((e) => e.toJson()).toList(growable: false),
    );
  }

  Map<String, Object?> _asMap(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      return Map<String, Object?>.from(raw);
    }
    return const <String, Object?>{};
  }
}

final alertsRepositoryProvider = Provider<AlertsRepository>((ref) {
  return AlertsRepository(
    dio: ref.watch(apiDioProvider),
    diskCache: ref.watch(diskJsonCacheProvider),
  );
});
