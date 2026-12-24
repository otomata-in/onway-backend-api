import 'dart:ui' show Locale;

import 'package:flutter/foundation.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart' show PricePerUnitDisplay;
import 'package:sellox/core/utils/unit_pricing.dart';

/// Canonical seller inventory filter tabs shown on `/me/listings` (`09 §6`).
const List<ListingStatus> sellerInventoryTabs = <ListingStatus>[
  ListingStatus.active,
  ListingStatus.draft,
  ListingStatus.pendingReview,
  ListingStatus.paused,
  ListingStatus.reserved,
  ListingStatus.sold,
  ListingStatus.expired,
];

/// Aggregate seller/buyer KPI stats from `GET /v1/me/stats` (`09 §5.5`, `§6.5`).
@immutable
class MeStats {
  const MeStats({
    this.activeCount = 0,
    this.draftCount = 0,
    this.pendingReviewCount = 0,
    this.pausedCount = 0,
    this.reservedCount = 0,
    this.soldCount = 0,
    this.expiredCount = 0,
    this.totalViews = 0,
    this.totalSaves = 0,
    this.totalChats = 0,
    this.avgResponseTimeMinutes,
    this.ratingAvg,
    this.reviewsCount = 0,
  });

  factory MeStats.fromJson(Map<String, Object?> rawJson) {
    final json = _unwrapDataMap(rawJson);
    return MeStats(
      activeCount: _readInt(json['activeCount'] ?? json['activeListings']),
      draftCount: _readInt(json['draftCount']),
      pendingReviewCount: _readInt(json['pendingReviewCount']),
      pausedCount: _readInt(json['pausedCount']),
      reservedCount: _readInt(json['reservedCount']),
      soldCount: _readInt(json['soldCount'] ?? json['soldListings']),
      expiredCount: _readInt(json['expiredCount']),
      totalViews: _readInt(json['totalViews'] ?? json['views30d']),
      totalSaves: _readInt(json['totalSaves'] ?? json['saves30d']),
      totalChats: _readInt(json['totalChats'] ?? json['chats30d']),
      avgResponseTimeMinutes: _readNullableInt(json['avgResponseTimeMinutes']),
      ratingAvg: _readNullableDouble(json['ratingAvg']),
      reviewsCount: _readInt(json['reviewsCount']),
    );
  }

  final int activeCount;
  final int draftCount;
  final int pendingReviewCount;
  final int pausedCount;
  final int reservedCount;
  final int soldCount;
  final int expiredCount;
  final int totalViews;
  final int totalSaves;
  final int totalChats;
  final int? avgResponseTimeMinutes;
  final double? ratingAvg;
  final int reviewsCount;

  MeStats copyWith({
    int? activeCount,
    int? draftCount,
    int? pendingReviewCount,
    int? pausedCount,
    int? reservedCount,
    int? soldCount,
    int? expiredCount,
    int? totalViews,
    int? totalSaves,
    int? totalChats,
    int? avgResponseTimeMinutes,
    double? ratingAvg,
    int? reviewsCount,
  }) {
    return MeStats(
      activeCount: activeCount ?? this.activeCount,
      draftCount: draftCount ?? this.draftCount,
      pendingReviewCount: pendingReviewCount ?? this.pendingReviewCount,
      pausedCount: pausedCount ?? this.pausedCount,
      reservedCount: reservedCount ?? this.reservedCount,
      soldCount: soldCount ?? this.soldCount,
      expiredCount: expiredCount ?? this.expiredCount,
      totalViews: totalViews ?? this.totalViews,
      totalSaves: totalSaves ?? this.totalSaves,
      totalChats: totalChats ?? this.totalChats,
      avgResponseTimeMinutes:
          avgResponseTimeMinutes ?? this.avgResponseTimeMinutes,
      ratingAvg: ratingAvg ?? this.ratingAvg,
      reviewsCount: reviewsCount ?? this.reviewsCount,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
        'activeCount': activeCount,
        'draftCount': draftCount,
        'pendingReviewCount': pendingReviewCount,
        'pausedCount': pausedCount,
        'reservedCount': reservedCount,
        'soldCount': soldCount,
        'expiredCount': expiredCount,
        'totalViews': totalViews,
        'totalSaves': totalSaves,
        'totalChats': totalChats,
        if (avgResponseTimeMinutes != null)
          'avgResponseTimeMinutes': avgResponseTimeMinutes,
        if (ratingAvg != null) 'ratingAvg': ratingAvg,
        'reviewsCount': reviewsCount,
      };
}

/// Lightweight MCP connection status from `GET /v1/me/mcp-status` (`09 §5.5`).
@immutable
class MeMcpStatus {
  const MeMcpStatus({
    this.activePatCount = 0,
    this.connectedOauthClientsCount = 0,
    this.dailyUsed = 0,
    this.dailyLimit = 600,
    this.pendingAgentActions = 0,
  });

  factory MeMcpStatus.fromJson(Map<String, Object?> rawJson) {
    final json = _unwrapDataMap(rawJson);
    final quotaRaw = json['quota'];
    final quotaMap = quotaRaw is Map<Object?, Object?>
        ? Map<String, Object?>.from(quotaRaw)
        : const <String, Object?>{};
    return MeMcpStatus(
      activePatCount: _readInt(json['activePatCount'] ?? json['patCount']),
      connectedOauthClientsCount: _readInt(json['connectedOauthClientsCount']),
      dailyUsed: _readInt(quotaMap['dailyUsed'] ?? json['dailyUsed']),
      dailyLimit: _readInt(
        quotaMap['dailyLimit'] ?? json['dailyLimit'],
        fallback: 600,
      ),
      pendingAgentActions: _readInt(json['pendingAgentActions']),
    );
  }

  final int activePatCount;
  final int connectedOauthClientsCount;
  final int dailyUsed;
  final int dailyLimit;
  final int pendingAgentActions;

  bool get isConnected => activePatCount > 0 || connectedOauthClientsCount > 0;

  Map<String, Object?> toJson() => <String, Object?>{
        'activePatCount': activePatCount,
        'connectedOauthClientsCount': connectedOauthClientsCount,
        'quota': <String, Object?>{
          'dailyUsed': dailyUsed,
          'dailyLimit': dailyLimit,
        },
        'pendingAgentActions': pendingAgentActions,
      };
}

/// Unread notification/action counters from `GET /v1/notifications/unread-count`.
@immutable
class MeUnreadSummary {
  const MeUnreadSummary({
    this.unreadMessages = 0,
    this.unreadNotifications = 0,
    this.pendingAgentActions = 0,
    this.savedCount = 0,
    this.savedSearchesCount = 0,
  });

  factory MeUnreadSummary.fromJson(Map<String, Object?> rawJson) {
    final json = _unwrapDataMap(rawJson);
    return MeUnreadSummary(
      unreadMessages: _readInt(json['unreadMessages']),
      unreadNotifications:
          _readInt(json['unreadNotifications'] ?? json['unreadCount']),
      pendingAgentActions: _readInt(json['pendingAgentActions']),
      savedCount: _readInt(json['savedCount']),
      savedSearchesCount: _readInt(json['savedSearchesCount']),
    );
  }

  final int unreadMessages;
  final int unreadNotifications;
  final int pendingAgentActions;
  final int savedCount;
  final int savedSearchesCount;
}

/// Seller inventory row returned by `GET /v1/me/listings` (`09 §6`).
@immutable
class SellerListingItem {
  const SellerListingItem({
    required this.id,
    required this.title,
    required this.priceInr,
    required this.status,
    required this.modeKey,
    this.categoryKey,
    this.listingType = ListingType.sale,
    this.publicCode,
    this.description = '',
    this.version = 1,
    this.localityName = '',
    this.thumbnailUrl,
    this.blurHash,
    this.viewsCount = 0,
    this.savesCount = 0,
    this.chatsCount = 0,
    this.pendingOffersCount = 0,
    this.expiresAt,
    this.publishedAt,
    this.rejectionReason,
    this.isPromoted = false,
    this.negotiable = true,
    this.openToExchange = false,
    this.condition,
    this.attributes = const <String, Object?>{},
    this.lat,
    this.lng,
    this.locationPrecision = 'APPROXIMATE',
    this.pricePerUnit,
  });

  factory SellerListingItem.fromJson(Map<String, Object?> json) {
    final priceRaw = json['price'];
    final priceMap = priceRaw is Map<Object?, Object?>
        ? Map<String, Object?>.from(priceRaw)
        : null;
    final priceInr = _readInt(
      priceMap?['amountInr'] ?? json['priceInr'] ?? json['amountInr'],
    );
    final rawListingType =
        (priceMap?['listingType'] ?? json['listingType'])?.toString() ?? 'SALE';
    PricePerUnitDisplay? parsedPricePerUnit;
    final rawPpu = priceMap?['pricePerUnit'];
    if (rawPpu is Map<Object?, Object?> &&
        rawPpu['value'] is num &&
        rawPpu['unit'] != null &&
        rawPpu['formatted'] != null) {
      parsedPricePerUnit = PricePerUnitDisplay.fromJson(
        Map<String, dynamic>.from(rawPpu),
      );
    }

    String? thumbnailUrl = json['thumbnailUrl']?.toString();
    String? blurHash = json['blurHash']?.toString();
    final thumbRaw = json['thumbnail'];
    if (thumbRaw is Map<Object?, Object?>) {
      final thumbMap = Map<String, Object?>.from(thumbRaw);
      blurHash ??= thumbMap['blurHash']?.toString();
      final variantsRaw = thumbMap['variants'];
      if (variantsRaw is Map<Object?, Object?>) {
        final variants = Map<String, Object?>.from(variantsRaw);
        thumbnailUrl ??=
            variants['thumb320']?.toString() ?? variants['card720']?.toString();
      }
      thumbnailUrl ??= thumbMap['url']?.toString();
    }

    final statsRaw = json['stats'];
    final statsMap = statsRaw is Map<Object?, Object?>
        ? Map<String, Object?>.from(statsRaw)
        : const <String, Object?>{};

    final locationRaw = json['publicLocation'] ?? json['location'];
    final locationMap = locationRaw is Map<Object?, Object?>
        ? Map<String, Object?>.from(locationRaw)
        : null;

    final attrsRaw = json['attributes'];
    final attrsMap = attrsRaw is Map<Object?, Object?>
        ? Map<String, Object?>.from(attrsRaw)
        : const <String, Object?>{};

    return SellerListingItem(
      id: (json['id']?.toString() ?? '').trim(),
      publicCode: json['publicCode']?.toString(),
      modeKey: (json['modeKey']?.toString() ?? 'all').trim(),
      categoryKey: json['categoryKey']?.toString(),
      listingType: ListingType.fromJson(rawListingType),
      title: (json['title']?.toString() ?? '').trim(),
      description: json['description']?.toString() ?? '',
      priceInr: priceInr,
      status: ListingStatus.fromJson(json['status']),
      version: _readInt(json['version'], fallback: 1),
      localityName: (json['localityName']?.toString() ?? '').trim(),
      thumbnailUrl: thumbnailUrl,
      blurHash: blurHash,
      viewsCount: _readInt(json['viewsCount'] ?? statsMap['viewsCount'] ?? statsMap['views']),
      savesCount: _readInt(json['savesCount'] ?? statsMap['savesCount'] ?? statsMap['saves']),
      chatsCount: _readInt(json['chatsCount'] ?? statsMap['chatsCount'] ?? statsMap['chats']),
      pendingOffersCount: _readInt(
        json['pendingOffersCount'] ?? statsMap['pendingOffersCount'],
      ),
      expiresAt: _tryParseDate(json['expiresAt']),
      publishedAt: _tryParseDate(json['publishedAt']),
      rejectionReason: json['rejectionReason']?.toString(),
      isPromoted: json['isPromoted'] == true,
      negotiable: priceMap?['negotiable'] == null
          ? (json['negotiable'] != false)
          : (priceMap!['negotiable'] == true),
      openToExchange: json['openToExchange'] == true,
      condition: json['condition']?.toString(),
      attributes: attrsMap,
      lat: _readNullableDouble(locationMap?['lat'] ?? json['lat']),
      lng: _readNullableDouble(locationMap?['lng'] ?? json['lng']),
      locationPrecision:
          (json['locationPrecision']?.toString() ?? 'APPROXIMATE').toUpperCase(),
      pricePerUnit: parsedPricePerUnit,
    );
  }

  final String id;
  final String? publicCode;
  final String modeKey;
  final String? categoryKey;
  final ListingType listingType;
  final String title;
  final String description;
  final int priceInr;
  final ListingStatus status;
  final int version;
  final String localityName;
  final String? thumbnailUrl;
  final String? blurHash;
  final int viewsCount;
  final int savesCount;
  final int chatsCount;
  final int pendingOffersCount;
  final DateTime? expiresAt;
  final DateTime? publishedAt;
  final String? rejectionReason;
  final bool isPromoted;
  final bool negotiable;
  final bool openToExchange;
  final String? condition;
  final Map<String, Object?> attributes;
  final double? lat;
  final double? lng;
  final String locationPrecision;
  final PricePerUnitDisplay? pricePerUnit;

  ResolvedUnitPrice? resolveUnitPricing({Locale locale = const Locale('en')}) {
    return UnitPricingResolver.resolve(
      categoryKey: categoryKey ?? '',
      listingType: listingType.wireValue,
      priceInr: priceInr,
      attributes: attributes,
      serverPricePerUnit: pricePerUnit,
      locale: locale,
    );
  }

  /// Returns whole days remaining until expiry, or `null` if no expiry is set.
  int? daysUntilExpiry({DateTime? now}) {
    final exp = expiresAt;
    if (exp == null) {
      return null;
    }
    final ref = (now ?? DateTime.now()).toUtc();
    return exp.toUtc().difference(ref).inDays;
  }

  bool isExpiringSoon({DateTime? now, int thresholdDays = 3}) {
    if (status != ListingStatus.active) {
      return false;
    }
    final days = daysUntilExpiry(now: now);
    return days != null && days >= 0 && days <= thresholdDays;
  }

  bool get canEdit =>
      status != ListingStatus.sold && status != ListingStatus.removed;

  bool get canPublish => status == ListingStatus.draft;

  bool get canPause => status == ListingStatus.active;

  bool get canResume => status == ListingStatus.paused;

  bool get canReleaseReservation => status == ListingStatus.reserved;

  bool get canRelist =>
      status == ListingStatus.sold || status == ListingStatus.expired;

  bool get canReserve => status == ListingStatus.active;

  bool get canMarkSold =>
      status == ListingStatus.active || status == ListingStatus.reserved;

  bool canRenew({DateTime? now}) {
    if (status == ListingStatus.expired) {
      return true;
    }
    if (status == ListingStatus.active) {
      final days = daysUntilExpiry(now: now);
      return days != null && days <= 7;
    }
    return false;
  }

  bool get canDelete =>
      status != ListingStatus.sold && status != ListingStatus.removed;

  SellerListingItem copyWith({
    ListingStatus? status,
    int? version,
    int? priceInr,
    DateTime? expiresAt,
    String? title,
  }) {
    return SellerListingItem(
      id: id,
      publicCode: publicCode,
      modeKey: modeKey,
      categoryKey: categoryKey,
      listingType: listingType,
      title: title ?? this.title,
      description: description,
      priceInr: priceInr ?? this.priceInr,
      status: status ?? this.status,
      version: version ?? this.version,
      localityName: localityName,
      thumbnailUrl: thumbnailUrl,
      blurHash: blurHash,
      viewsCount: viewsCount,
      savesCount: savesCount,
      chatsCount: chatsCount,
      pendingOffersCount: pendingOffersCount,
      expiresAt: expiresAt ?? this.expiresAt,
      publishedAt: publishedAt,
      rejectionReason: rejectionReason,
      isPromoted: isPromoted,
      negotiable: negotiable,
      openToExchange: openToExchange,
      condition: condition,
      attributes: attributes,
      lat: lat,
      lng: lng,
      locationPrecision: locationPrecision,
      pricePerUnit: pricePerUnit,
    );
  }
}

/// Conversation option shown inside the `Mark Sold` buyer selector sheet.
@immutable
class SellerListingConversationOption {
  const SellerListingConversationOption({
    required this.conversationId,
    required this.buyerName,
    this.lastMessagePreview,
  });

  factory SellerListingConversationOption.fromJson(Map<String, Object?> json) {
    final counterpartRaw = json['counterpart'] ?? json['buyer'];
    final counterpart = counterpartRaw is Map<Object?, Object?>
        ? Map<String, Object?>.from(counterpartRaw)
        : null;
    final lastMsgRaw = json['lastMessage'];
    final lastMsg = lastMsgRaw is Map<Object?, Object?>
        ? Map<String, Object?>.from(lastMsgRaw)
        : null;
    return SellerListingConversationOption(
      conversationId: (json['id']?.toString() ?? '').trim(),
      buyerName: (counterpart?['displayName']?.toString() ??
              json['buyerName']?.toString() ??
              'Buyer')
          .trim(),
      lastMessagePreview: lastMsg?['body']?.toString(),
    );
  }

  final String conversationId;
  final String buyerName;
  final String? lastMessagePreview;
}

/// Cursor-paginated seller inventory response.
@immutable
class MeListingsPage {
  const MeListingsPage({
    required this.items,
    this.nextCursor,
    this.hasMore = false,
  });

  final List<SellerListingItem> items;
  final String? nextCursor;
  final bool hasMore;
}

Map<String, Object?> _unwrapDataMap(Map<String, Object?> rawJson) {
  final data = rawJson['data'];
  if (data is Map<Object?, Object?>) {
    return Map<String, Object?>.from(data);
  }
  return rawJson;
}

int _readInt(Object? raw, {int fallback = 0}) {
  if (raw is num) {
    return raw.toInt();
  }
  if (raw is String) {
    return int.tryParse(raw.trim()) ?? fallback;
  }
  return fallback;
}

int? _readNullableInt(Object? raw) {
  if (raw == null) {
    return null;
  }
  if (raw is num) {
    return raw.toInt();
  }
  if (raw is String) {
    return int.tryParse(raw.trim());
  }
  return null;
}

double? _readNullableDouble(Object? raw) {
  if (raw == null) {
    return null;
  }
  if (raw is num) {
    return raw.toDouble();
  }
  if (raw is String) {
    return double.tryParse(raw.trim());
  }
  return null;
}

DateTime? _tryParseDate(Object? raw) {
  if (raw == null) {
    return null;
  }
  if (raw is DateTime) {
    return raw.toUtc();
  }
  final parsed = DateTime.tryParse(raw.toString());
  return parsed?.toUtc();
}
