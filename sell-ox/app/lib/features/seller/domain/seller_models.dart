import 'package:flutter/foundation.dart';

/// Public seller profile model (`GET /v1/users/:id`).
///
/// Security invariant (`00 D-26`, `04 §2.8`): NEVER includes raw `phone`,
/// `email`, or home coordinates.
@immutable
class SellerPublicProfile {
  const SellerPublicProfile({
    required this.id,
    required this.displayName,
    this.avatarUrl,
    this.localityName,
    this.memberSince,
    this.verifications = const <String>[],
    this.ratingAvg,
    this.ratingCount = 0,
    this.soldCount = 0,
    this.activeListingsCount = 0,
    this.responseTimeMinutes,
    this.lastActiveBand,
    this.isBlockedByMe = false,
    this.isProSeller = false,
  });

  final String id;
  final String displayName;
  final String? avatarUrl;
  final String? localityName;
  final DateTime? memberSince;
  final List<String> verifications;
  final double? ratingAvg;
  final int ratingCount;
  final int soldCount;
  final int activeListingsCount;
  final int? responseTimeMinutes;
  final String? lastActiveBand;
  final bool isBlockedByMe;
  final bool isProSeller;

  /// Human-readable response-time band without exposing internal telemetry.
  String responseTimeBandLabel({bool isMl = false}) {
    final mins = responseTimeMinutes;
    if (mins == null || mins <= 0) {
      return isMl ? 'വേഗത്തിൽ മറുപടി നൽകും' : 'Replies when available';
    }
    if (mins <= 30) {
      return isMl ? 'സാധാരണ 30 മിനിറ്റിൽ മറുപടി' : 'Usually replies in ~30 min';
    }
    if (mins <= 120) {
      return isMl ? 'സാധാരണ 2 മണിക്കൂറിനുള്ളിൽ' : 'Usually replies within 2 hrs';
    }
    return isMl ? 'സാധാരണ ഒരു ദിവസത്തിനുള്ളിൽ' : 'Usually replies within a day';
  }

  SellerPublicProfile copyWith({bool? isBlockedByMe}) {
    return SellerPublicProfile(
      id: id,
      displayName: displayName,
      avatarUrl: avatarUrl,
      localityName: localityName,
      memberSince: memberSince,
      verifications: verifications,
      ratingAvg: ratingAvg,
      ratingCount: ratingCount,
      soldCount: soldCount,
      activeListingsCount: activeListingsCount,
      responseTimeMinutes: responseTimeMinutes,
      lastActiveBand: lastActiveBand,
      isBlockedByMe: isBlockedByMe ?? this.isBlockedByMe,
      isProSeller: isProSeller,
    );
  }

  /// Parses strictly allowlisted public fields (deliberately drops any stray
  /// `phone` / `email` keys if ever returned).
  factory SellerPublicProfile.fromJson(Map<String, Object?> json) {
    final rawVerif = json['verifications'];
    final verifs = <String>[];
    if (rawVerif is List<Object?>) {
      for (final v in rawVerif) {
        if (v != null) verifs.add(v.toString());
      }
    }
    final memberRaw = json['memberSince']?.toString();
    return SellerPublicProfile(
      id: (json['id'] ?? '').toString(),
      displayName: (json['displayName'] ?? 'Seller').toString(),
      avatarUrl: json['avatarUrl']?.toString(),
      localityName: json['localityName']?.toString(),
      memberSince: memberRaw != null ? DateTime.tryParse(memberRaw) : null,
      verifications: verifs,
      ratingAvg: (json['ratingAvg'] as num?)?.toDouble(),
      ratingCount: (json['ratingCount'] as num?)?.toInt() ?? 0,
      soldCount: (json['soldCount'] as num?)?.toInt() ?? 0,
      activeListingsCount:
          ((json['activeListingsCount'] ?? json['activeListingCount']) as num?)
                  ?.toInt() ??
              0,
      responseTimeMinutes: (json['responseTimeMinutes'] as num?)?.toInt(),
      lastActiveBand: json['lastActiveBand']?.toString(),
      isBlockedByMe: json['isBlockedByMe'] == true,
      isProSeller: json['isProSeller'] == true,
    );
  }
}

/// Lightweight listing card item displayed on `/seller/:id`.
@immutable
class SellerListingItem {
  const SellerListingItem({
    required this.id,
    required this.title,
    required this.priceInr,
    this.listingType = 'SALE',
    this.status = 'ACTIVE',
    this.localityName,
    this.modeKey = 'all',
  });

  final String id;
  final String title;
  final int priceInr;
  final String listingType;
  final String status;
  final String? localityName;
  final String modeKey;

  factory SellerListingItem.fromJson(Map<String, Object?> json) {
    final priceObj = json['price'];
    int amount = (json['priceInr'] as num?)?.toInt() ?? 0;
    String lType = (json['listingType'] ?? 'SALE').toString();
    if (priceObj is Map<Object?, Object?>) {
      amount = (priceObj['amountInr'] as num?)?.toInt() ?? amount;
      lType = (priceObj['listingType'] ?? lType).toString();
    }
    return SellerListingItem(
      id: (json['id'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      priceInr: amount,
      listingType: lType,
      status: (json['status'] ?? 'ACTIVE').toString(),
      localityName: json['localityName']?.toString(),
      modeKey: (json['modeKey'] ?? 'all').toString(),
    );
  }
}

/// Cursor-paginated page of seller listings.
@immutable
class SellerListingsPage {
  const SellerListingsPage({
    required this.items,
    this.nextCursor,
    this.hasMore = false,
  });

  final List<SellerListingItem> items;
  final String? nextCursor;
  final bool hasMore;
}
