import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';

/// Repository for listing detail, similar rail, view tracking, watch, chat & reports.
class ListingRepository {
  const ListingRepository(this._dio);

  final Dio _dio;

  Future<ListingDetailModel> fetchDetail(
    String id, {
    CancelToken? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.listing(id),
      cancelToken: cancelToken,
    );
    final map = _unwrapMap(response.data);
    return ListingDetailModel.fromJson(map);
  }

  Future<List<SimilarListingItem>> fetchSimilar(
    String id, {
    int limit = 10,
    CancelToken? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.listingSimilar(id),
      queryParameters: <String, Object?>{'limit': limit},
      cancelToken: cancelToken,
    );
    final raw = response.data;
    Object? listObj = raw;
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      listObj = map['data'] ?? map['items'];
    }
    if (listObj is List<Object?>) {
      return listObj
          .whereType<Map<Object?, Object?>>()
          .map((e) => SimilarListingItem.fromJson(Map<String, Object?>.from(e)))
          .toList(growable: false);
    }
    return const <SimilarListingItem>[];
  }

  Future<void> trackView(String id) async {
    try {
      await _dio.post<Object?>(Endpoints.listingView(id));
    } on Object {
      // Fire-and-forget view telemetry; never interrupt reading experience.
    }
  }

  Future<void> toggleWatch(String id, {required bool watch}) async {
    if (watch) {
      await _dio.put<Object?>(Endpoints.watchlistItem(id));
    } else {
      await _dio.delete<Object?>(Endpoints.watchlistItem(id));
    }
  }

  Future<String> createOrGetConversation(String listingId) async {
    final response = await _dio.post<Object?>(
      Endpoints.conversations,
      data: <String, Object?>{'listingId': listingId},
    );
    final map = _unwrapMap(response.data);
    final id = (map['conversationId'] ?? map['id'] ?? '').toString();
    if (id.isEmpty) {
      throw const FormatException('Missing conversationId in response.');
    }
    return id;
  }

  Future<void> submitReport({
    required String targetType,
    required String targetId,
    required String reason,
    String? details,
  }) async {
    await _dio.post<Object?>(
      Endpoints.reports,
      data: <String, Object?>{
        'targetType': targetType,
        'targetId': targetId,
        'reason': reason,
        if (details != null && details.trim().isNotEmpty) 'details': details.trim(),
      },
    );
  }

  Future<void> blockSeller(String sellerId) async {
    await _dio.post<Object?>(Endpoints.userBlock(sellerId));
  }

  Map<String, Object?> _unwrapMap(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      final data = map['data'];
      if (data is Map<Object?, Object?>) {
        return Map<String, Object?>.from(data);
      }
      return map;
    }
    throw const FormatException('Unexpected JSON object payload.');
  }
}

final listingRepositoryProvider = Provider<ListingRepository>((ref) {
  return ListingRepository(ref.watch(apiDioProvider));
});
