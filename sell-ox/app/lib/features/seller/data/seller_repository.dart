import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/seller/domain/seller_models.dart';

/// Repository for public seller profile, paginated listings, report & block.
class SellerRepository {
  const SellerRepository(this._dio);

  final Dio _dio;

  Future<SellerPublicProfile> fetchProfile(
    String sellerId, {
    CancelToken? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.user(sellerId),
      cancelToken: cancelToken,
    );
    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      final data = map['data'];
      if (data is Map<Object?, Object?>) {
        return SellerPublicProfile.fromJson(Map<String, Object?>.from(data));
      }
      return SellerPublicProfile.fromJson(map);
    }
    throw const FormatException('Unexpected /v1/users/:id response payload.');
  }

  Future<SellerListingsPage> fetchListings(
    String sellerId, {
    String status = 'ACTIVE',
    String? cursor,
    int limit = 20,
    CancelToken? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.userListings(sellerId),
      queryParameters: <String, Object?>{
        'status': status,
        'limit': limit,
        if (cursor != null && cursor.isNotEmpty) 'cursor': cursor,
      },
      cancelToken: cancelToken,
    );

    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      final dataList = map['data'] ?? map['items'];
      final items = dataList is List<Object?>
          ? dataList
              .whereType<Map<Object?, Object?>>()
              .map((e) => SellerListingItem.fromJson(Map<String, Object?>.from(e)))
              .toList(growable: false)
          : const <SellerListingItem>[];
      final meta = map['meta'];
      String? nextCursor;
      bool hasMore = false;
      if (meta is Map<Object?, Object?>) {
        nextCursor = meta['nextCursor']?.toString();
        hasMore = meta['hasMore'] == true;
      }
      return SellerListingsPage(
        items: items,
        nextCursor: nextCursor,
        hasMore: hasMore,
      );
    }
    return const SellerListingsPage(items: <SellerListingItem>[]);
  }

  Future<void> reportSeller({
    required String sellerId,
    required String reason,
    String? details,
  }) async {
    await _dio.post<Object?>(
      Endpoints.reports,
      data: <String, Object?>{
        'targetType': 'USER',
        'targetId': sellerId,
        'reason': reason,
        if (details != null && details.trim().isNotEmpty) 'details': details.trim(),
      },
    );
  }

  Future<void> blockSeller(String sellerId) async {
    await _dio.post<Object?>(Endpoints.userBlock(sellerId));
  }

  Future<void> unblockSeller(String sellerId) async {
    await _dio.delete<Object?>(Endpoints.userBlock(sellerId));
  }
}

final sellerRepositoryProvider = Provider<SellerRepository>((ref) {
  return SellerRepository(ref.watch(apiDioProvider));
});
