import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/seller/domain/seller_models.dart';
import 'package:sellox/features/seller/seller_p3_exports.dart';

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

  /// Fetches verified post-deal reviews (`GET /v1/users/:id/reviews`) with
  /// graceful fallback when offline or unpopulated.
  Future<List<VerifiedDealReviewDto>> fetchReviews(
    String sellerId, {
    CancelToken? cancelToken,
  }) async {
    try {
      final response = await _dio.get<Object?>(
        Endpoints.userReviews(sellerId),
        cancelToken: cancelToken,
      );
      final raw = response.data;
      Object? listObj = raw;
      if (raw is Map<Object?, Object?>) {
        final map = Map<String, Object?>.from(raw);
        final data = map['data'];
        if (data is List<Object?>) {
          listObj = data;
        } else if (data is Map<Object?, Object?>) {
          listObj = data['items'] ?? data['reviews'];
        } else {
          listObj = map['items'] ?? map['reviews'];
        }
      }
      if (listObj is List<Object?>) {
        return listObj
            .whereType<Map<Object?, Object?>>()
            .map((item) {
              final m = Map<String, Object?>.from(item);
              final reviewer = m['reviewer'];
              var reviewerName =
                  (m['reviewerDisplayName'] ?? 'Verified Buyer').toString();
              if (reviewer is Map<Object?, Object?> &&
                  reviewer['displayName'] != null) {
                reviewerName = reviewer['displayName'].toString();
              }
              final rawRating = ((m['rating'] as num?)?.toInt() ?? 5).clamp(1, 5);
              final rawTags = m['tags'];
              final tags = <DealReviewTag>[];
              if (rawTags is List<Object?>) {
                for (final t in rawTags) {
                  final code = t?.toString().toUpperCase();
                  for (final candidate in DealReviewTag.values) {
                    if (candidate.wireValue == code) {
                      tags.add(candidate);
                    }
                  }
                }
              }
              return VerifiedDealReviewDto(
                id: (m['id'] ?? 'rev').toString(),
                conversationId: (m['conversationId'] ?? 'conv').toString(),
                reviewerDisplayName: reviewerName,
                listingTitle: m['listingTitle']?.toString(),
                rating: rawRating,
                comment: m['comment']?.toString(),
                tags: tags,
                editCount: (m['editCount'] as num?)?.toInt() ?? 0,
                createdAt: DateTime.tryParse(
                      (m['createdAt'] ?? '').toString(),
                    ) ??
                    DateTime.now().toUtc(),
              );
            })
            .toList(growable: false);
      }
    } on Object {
      // Return empty list gracefully when offline.
    }
    return const <VerifiedDealReviewDto>[];
  }
}

final sellerRepositoryProvider = Provider<SellerRepository>((ref) {
  return SellerRepository(ref.watch(apiDioProvider));
});
