import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/sell/domain/sell_models.dart';

/// Repository for Sell Wizard REST endpoints (`/v1/listings`, `/v1/media`, `/v1/localities/search`).
class SellRepository {
  const SellRepository(this._dio);

  final Dio _dio;

  Future<Map<String, Object?>> createDraft({
    required Map<String, Object?> payload,
    required String idempotencyKey,
  }) async {
    final response = await _dio.post<Object?>(
      Endpoints.listings,
      data: payload,
      options: Options(
        extra: <String, Object?>{'idempotencyKey': idempotencyKey},
      ),
    );
    return _unwrapMap(response.data);
  }

  Future<Map<String, Object?>> fetchListing(String listingId) async {
    final response = await _dio.get<Object?>(Endpoints.listing(listingId));
    return _unwrapMap(response.data);
  }

  Future<Map<String, Object?>> updateDraft({
    required String listingId,
    required Map<String, Object?> patch,
  }) async {
    final response = await _dio.patch<Object?>(
      Endpoints.listing(listingId),
      data: patch,
    );
    return _unwrapMap(response.data);
  }

  Future<void> deleteListing(String listingId) async {
    await _dio.delete<Object?>(Endpoints.listing(listingId));
  }

  Future<Map<String, Object?>> publishListing({
    required String listingId,
    required String idempotencyKey,
  }) async {
    final response = await _dio.post<Object?>(
      Endpoints.listingPublish(listingId),
      // The API validates a JSON object here and rejects an empty body.
      data: const <String, Object?>{},
      options: Options(
        extra: <String, Object?>{'idempotencyKey': idempotencyKey},
      ),
    );
    return _unwrapMap(response.data);
  }

  Future<void> reorderMedia({
    required String listingId,
    required List<String> mediaIds,
  }) async {
    await _dio.patch<Object?>(
      Endpoints.listingMediaOrder(listingId),
      data: <String, Object?>{'mediaIds': mediaIds},
    );
  }

  Future<void> deleteMedia(String mediaId) async {
    await _dio.delete<Object?>(Endpoints.media(mediaId));
  }

  Future<List<LocalitySuggestion>> searchLocalities({
    required String query,
    double? lat,
    double? lng,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.localitiesSearch,
      queryParameters: <String, Object?>{
        'q': query,
        if (lat != null) 'lat': lat,
        if (lng != null) 'lng': lng,
      },
    );
    final raw = response.data;
    final list =
        raw is Map<Object?, Object?> ? (raw['data'] ?? raw['items']) : raw;
    if (list is List<Object?>) {
      return list
          .whereType<Map<Object?, Object?>>()
          .map((e) => LocalitySuggestion.fromJson(Map<String, Object?>.from(e)))
          .toList(growable: false);
    }
    return const <LocalitySuggestion>[];
  }

  static Map<String, Object?> _unwrapMap(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      final data = map['data'];
      if (data is Map<Object?, Object?>) {
        return Map<String, Object?>.from(data);
      }
      return map;
    }
    return const <String, Object?>{};
  }
}

final sellRepositoryProvider = Provider<SellRepository>((ref) {
  return SellRepository(ref.watch(apiDioProvider));
});
