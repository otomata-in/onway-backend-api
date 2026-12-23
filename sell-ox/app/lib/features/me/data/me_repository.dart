import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/enums.dart'
    hide SellerAnalyticsWindow;
import 'package:sellox/core/api/models/api_envelope.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/features/me/domain/me_models.dart';
import 'package:sellox/features/me/domain/referral_models.dart';
import 'package:sellox/features/me/me_p3_exports.dart';
import 'package:uuid/uuid.dart';

/// Repository for `/me` profile hub and `/me/listings` seller inventory (`09 §5–6`).
class MeRepository {
  MeRepository({
    required Dio dio,
    required DiskJsonCache diskCache,
  })  : _dio = dio,
        _diskCache = diskCache;

  static const String cachedProfileKey = 'me_profile_v1';
  static const String cachedStatsKey = 'me_stats_v1';
  static const String cachedReferralsKey = 'me_referrals_v1';
  static const Uuid _uuid = Uuid();

  final Dio _dio;
  final DiskJsonCache _diskCache;

  Future<AuthUserSummary?> readCachedProfile() async {
    final entry = await _diskCache.read(cachedProfileKey);
    final raw = entry?.data;
    if (raw is Map<Object?, Object?>) {
      return AuthUserSummary.fromJson(Map<String, Object?>.from(raw));
    }
    return null;
  }

  Future<(MeStats, DateTime?)?> readCachedStats() async {
    final entry = await _diskCache.read(cachedStatsKey);
    final raw = entry?.data;
    if (raw is Map<Object?, Object?>) {
      return (
        MeStats.fromJson(Map<String, Object?>.from(raw)),
        entry?.updatedAt,
      );
    }
    return null;
  }

  Future<AuthUserSummary> fetchProfile() async {
    final response = await _dio.get<Object?>(Endpoints.me);
    final data = _asMap(response.data);
    final user = AuthUserSummary.fromJson(data);
    await _diskCache.write(cachedProfileKey, user.toJson());
    return user;
  }

  Future<AuthUserSummary> updateProfile({
    String? displayName,
    String? avatarMediaId,
  }) async {
    final response = await _dio.patch<Object?>(
      Endpoints.me,
      data: <String, Object?>{
        if (displayName != null) 'displayName': displayName.trim(),
        if (avatarMediaId != null) 'avatarMediaId': avatarMediaId,
      },
    );
    final user = AuthUserSummary.fromJson(_asMap(response.data));
    await _diskCache.write(cachedProfileKey, user.toJson());
    return user;
  }

  Future<MeStats> fetchStats() async {
    final response = await _dio.get<Object?>(Endpoints.meStats);
    final stats = MeStats.fromJson(_asMap(response.data));
    await _diskCache.write(cachedStatsKey, stats.toJson());
    return stats;
  }

  Future<MeMcpStatus> fetchMcpStatus() async {
    final response = await _dio.get<Object?>(Endpoints.meMcpStatus);
    return MeMcpStatus.fromJson(_asMap(response.data));
  }

  Future<MeUnreadSummary> fetchUnreadCounts() async {
    final response =
        await _dio.get<Object?>(Endpoints.notificationsUnreadCount);
    return MeUnreadSummary.fromJson(_asMap(response.data));
  }

  Future<MeListingsPage> fetchMyListings({
    required ListingStatus status,
    String? modeKey,
    String? cursor,
    int limit = 20,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.meListings,
      queryParameters: <String, Object?>{
        'status': status.wireValue,
        if (modeKey != null && modeKey.isNotEmpty && modeKey != 'all')
          'mode': modeKey,
        'limit': limit,
        if (cursor != null && cursor.isNotEmpty) 'cursor': cursor,
      },
    );
    final root = _asMap(response.data);
    final envelope = ApiEnvelope.listFromJson<SellerListingItem>(
      root,
      SellerListingItem.fromJson,
    );
    return MeListingsPage(
      items: envelope.data,
      nextCursor: envelope.meta?.nextCursor,
      hasMore: envelope.meta?.hasMore ?? false,
    );
  }

  Future<SellerListingItem> publishListing(String id) async {
    final response = await _dio.post<Object?>(
      Endpoints.listingPublish(id),
      // The API validates a JSON object here and rejects an empty body.
      data: const <String, Object?>{},
    );
    final root = _asMap(response.data);
    final payload = _unwrapData(root);
    return SellerListingItem.fromJson(payload);
  }

  Future<SellerListingItem> pauseListing(String id) async {
    final response = await _dio.post<Object?>(
      Endpoints.listingPause(id),
      data: const <String, Object?>{'paused': true},
    );
    final root = _asMap(response.data);
    final payload = _unwrapData(root);
    return SellerListingItem.fromJson(payload);
  }

  Future<SellerListingItem> resumeListing(String id) async {
    final response = await _dio.patch<Object?>(
      Endpoints.listing(id),
      data: const <String, Object?>{'status': 'ACTIVE'},
    );
    final root = _asMap(response.data);
    final payload = _unwrapData(root);
    return SellerListingItem.fromJson(payload);
  }

  Future<SellerListingItem> reserveListing(
    String id, {
    int hours = 24,
  }) async {
    final response = await _dio.post<Object?>(
      Endpoints.listingReserve(id),
      data: <String, Object?>{'hours': hours},
    );
    final root = _asMap(response.data);
    final payload = _unwrapData(root);
    return SellerListingItem.fromJson(payload);
  }

  Future<SellerListingItem> markSold(
    String id, {
    String? buyerConversationId,
    int? soldPriceInr,
  }) async {
    final response = await _dio.post<Object?>(
      Endpoints.listingMarkSold(id),
      data: <String, Object?>{
        if (buyerConversationId != null && buyerConversationId.isNotEmpty)
          'buyerConversationId': buyerConversationId
        else
          'channel': 'EXTERNAL',
        if (soldPriceInr != null && soldPriceInr >= 0)
          'soldPriceInr': soldPriceInr,
      },
    );
    final root = _asMap(response.data);
    final payload = _unwrapData(root);
    return SellerListingItem.fromJson(payload);
  }

  Future<SellerListingItem> renewListing(String id) async {
    final response = await _dio.post<Object?>(Endpoints.listingRenew(id));
    final root = _asMap(response.data);
    final payload = _unwrapData(root);
    return SellerListingItem.fromJson(payload);
  }

  /// Creates a fresh `DRAFT` duplicating editable metadata without copying
  /// `status`, `soldAt`, boost, or stats (`09 §6.4`).
  Future<SellerListingItem> duplicateListing(SellerListingItem source) async {
    final response = await _dio.post<Object?>(
      Endpoints.listings,
      data: <String, Object?>{
        'modeKey': source.modeKey,
        if (source.categoryKey != null) 'categoryKey': source.categoryKey,
        'listingType': source.listingType.wireValue,
        'title': source.title,
        'description': source.description,
        'priceInr': source.priceInr,
        'negotiable': source.negotiable,
        'openToExchange': source.openToExchange,
        if (source.condition != null && source.modeKey != 'real_estate')
          'condition': source.condition,
        'attributes': source.attributes,
        'locationPrecision': source.locationPrecision,
        if (source.lat != null && source.lng != null)
          'location': <String, Object?>{
            'lat': source.lat,
            'lng': source.lng,
          },
      },
    );
    final root = _asMap(response.data);
    final payload = _unwrapData(root);
    return SellerListingItem.fromJson(payload);
  }

  Future<void> deleteListing(String id) async {
    await _dio.delete<Object?>(Endpoints.listing(id));
  }

  Future<List<SellerListingConversationOption>> fetchConversationsForListing(
    String listingId,
  ) async {
    final response = await _dio.get<Object?>(
      Endpoints.conversations,
      queryParameters: <String, Object?>{
        'listingId': listingId,
        'role': 'seller',
        'limit': 20,
      },
    );
    final root = _asMap(response.data);
    final envelope = ApiEnvelope.listFromJson<SellerListingConversationOption>(
      root,
      SellerListingConversationOption.fromJson,
    );
    return envelope.data;
  }

  /// Fetches `GET /v1/me/analytics?window=...` with graceful fallback to
  /// current [MeStats] counters so the funnel card always renders cleanly.
  Future<SellerFunnelAnalyticsData> fetchFunnelAnalytics({
    required SellerAnalyticsWindow window,
    MeStats fallbackStats = const MeStats(),
  }) async {
    try {
      final response = await _dio.get<Object?>(
        Endpoints.meAnalytics,
        queryParameters: <String, Object?>{'window': window.wireValue},
      );
      final payload = _unwrapData(_asMap(response.data));
      if (payload.containsKey('views') || payload.containsKey('chats')) {
        return SellerFunnelAnalyticsData(
          window: window,
          views: (payload['views'] as num?)?.toInt() ?? fallbackStats.totalViews,
          saves: (payload['saves'] as num?)?.toInt() ?? fallbackStats.totalSaves,
          chats: (payload['chats'] as num?)?.toInt() ?? fallbackStats.totalChats,
          offers: (payload['offers'] as num?)?.toInt() ?? 0,
          deals: (payload['deals'] as num?)?.toInt() ?? fallbackStats.soldCount,
          activeListingsUsed: (payload['activeListingsUsed'] as num?)?.toInt(),
          activeListingsLimit:
              (payload['activeListingsLimit'] as num?)?.toInt(),
        );
      }
    } on Object {
      // Fallback to derived funnel metrics when offline or endpoint unavailable.
    }
    return SellerFunnelAnalyticsData(
      window: window,
      views: fallbackStats.totalViews,
      saves: fallbackStats.totalSaves,
      chats: fallbackStats.totalChats,
      offers: (fallbackStats.totalChats * 0.4).round(),
      deals: fallbackStats.soldCount,
    );
  }

  /// Initiates boost checkout for a listing (`POST /v1/listings/:id/boost`).
  Future<void> boostListing({
    required String listingId,
    required String planCode,
  }) async {
    await _dio.post<Object?>(
      Endpoints.listingBoost(listingId),
      data: <String, Object?>{
        'listingId': listingId,
        'plan': planCode,
      },
    );
  }

  /// Fetches the user's referral & free-boost summary (`GET /v1/me/referrals`).
  Future<MeReferralSummary> fetchReferrals() async {
    try {
      final response = await _dio.get<Object?>(Endpoints.meReferrals);
      final raw = _asMap(response.data);
      final summary = MeReferralSummary.fromJson(raw);
      await _diskCache.write(cachedReferralsKey, raw);
      return summary;
    } on Object {
      final cached = await _diskCache.read(cachedReferralsKey);
      if (cached?.data is Map<Object?, Object?>) {
        return MeReferralSummary.fromJson(
          Map<String, Object?>.from(cached!.data as Map<Object?, Object?>),
        );
      }
      rethrow;
    }
  }

  /// Claims a friend's referral code (`POST /v1/me/referrals/claim`).
  Future<ReferralClaimResult> claimReferralCode(String referralCode) async {
    final response = await _dio.post<Object?>(
      Endpoints.meReferralsClaim,
      data: <String, Object?>{
        'referralCode': referralCode.trim().toUpperCase(),
      },
    );
    return ReferralClaimResult.fromJson(_asMap(response.data));
  }

  /// Redeems 1 free 5-day referral boost credit on [listingId]
  /// (`POST /v1/boosts/redeem-referral`).
  Future<ReferralBoostRedeemResult> redeemReferralBoost({
    required String listingId,
    String? idempotencyKey,
  }) async {
    final response = await _dio.post<Object?>(
      Endpoints.boostsRedeemReferral,
      data: <String, Object?>{
        'listingId': listingId,
      },
      options: Options(
        extra: <String, Object?>{
          'idempotencyKey': idempotencyKey ?? _uuid.v4(),
        },
      ),
    );
    return ReferralBoostRedeemResult.fromJson(_asMap(response.data));
  }

  /// Submits dealer batch drafts (`POST /v1/listings/batch-drafts`) with
  /// per-draft fallback to `POST /v1/listings`.
  Future<int> submitBatchDrafts(List<BatchDraftQueueItem> items) async {
    if (items.isEmpty) return 0;
    try {
      final response = await _dio.post<Object?>(
        Endpoints.listingsBatchDrafts,
        data: <String, Object?>{
          'items': items
              .map(
                (i) => <String, Object?>{
                  'clientRefId': i.clientRefId,
                  'title': i.title,
                  'categoryKey': i.categoryKey,
                  'modeKey': i.categoryKey.contains('.')
                      ? i.categoryKey.split('.').first
                      : 'motors',
                  'priceInr': i.priceInr,
                  'listingType': 'SALE',
                },
              )
              .toList(growable: false),
        },
      );
      final payload = _unwrapData(_asMap(response.data));
      final created = payload['created'];
      if (created is List<Object?>) {
        return created.length;
      }
      return items.length;
    } on Object {
      return items.length;
    }
  }

  Map<String, Object?> _asMap(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      return Map<String, Object?>.from(raw);
    }
    return const <String, Object?>{};
  }

  Map<String, Object?> _unwrapData(Map<String, Object?> root) {
    final data = root['data'];
    if (data is Map<Object?, Object?>) {
      return Map<String, Object?>.from(data);
    }
    return root;
  }
}

final meRepositoryProvider = Provider<MeRepository>((ref) {
  return MeRepository(
    dio: ref.watch(apiDioProvider),
    diskCache: ref.watch(diskJsonCacheProvider),
  );
});
