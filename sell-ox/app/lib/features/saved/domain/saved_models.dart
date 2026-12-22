import 'package:flutter/foundation.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';

/// Display mode toggle for `/me/saved` (`09 §7.3`).
enum SavedLayoutMode {
  grid,
  list,
}

/// Computed price-drop delta since the item was added to watchlist (`09 §7.4`).
@immutable
class PriceDropDelta {
  const PriceDropDelta({
    required this.dropInr,
    required this.dropPct,
    required this.priceAtWatchInr,
  });

  final int dropInr;
  final int dropPct;
  final int priceAtWatchInr;
}

/// Immutable watchlist item model wrapping `WatchlistItemDto` fields (`09 §7`).
@immutable
class WatchlistEntry {
  const WatchlistEntry({
    required this.listingId,
    required this.listing,
    required this.priceAtWatchInr,
    required this.currentPriceInr,
    required this.watchedAt,
    this.notifyOnPriceDrop = true,
  });

  factory WatchlistEntry.fromDto(WatchlistItemDto dto) {
    return WatchlistEntry(
      listingId: dto.listingId,
      listing: dto.listing,
      priceAtWatchInr: dto.priceAtWatchInr,
      currentPriceInr: dto.currentPriceInr,
      watchedAt: DateTime.tryParse(dto.watchedAt)?.toUtc() ??
          DateTime.fromMillisecondsSinceEpoch(0, isUtc: true),
      notifyOnPriceDrop: dto.notifyOnPriceDrop,
    );
  }

  factory WatchlistEntry.fromJson(Map<String, Object?> json) {
    final dto = WatchlistItemDto.fromJson(Map<String, dynamic>.from(json));
    return WatchlistEntry.fromDto(dto);
  }

  final String listingId;
  final ListingCardDto listing;
  final int priceAtWatchInr;
  final int currentPriceInr;
  final DateTime watchedAt;
  final bool notifyOnPriceDrop;

  bool get isSold => listing.status == ListingStatus.sold;
  bool get isExpired => listing.status == ListingStatus.expired;
  bool get isRemoved => listing.status == ListingStatus.removed;
  bool get isUnavailable => isSold || isExpired || isRemoved;

  /// Returns a [PriceDropDelta] strictly when the listing is active,
  /// `priceAtWatchInr > 0` (guarding giveaway zero denominator), and
  /// `currentPriceInr < priceAtWatchInr` (`09 §7.7`).
  PriceDropDelta? get priceDropDelta {
    if (isUnavailable) {
      return null;
    }
    if (priceAtWatchInr <= 0 || currentPriceInr >= priceAtWatchInr) {
      return null;
    }
    final drop = priceAtWatchInr - currentPriceInr;
    final pct = ((drop / priceAtWatchInr) * 100).round();
    return PriceDropDelta(
      dropInr: drop,
      dropPct: pct,
      priceAtWatchInr: priceAtWatchInr,
    );
  }

  /// Serializes to wire JSON for `DiskJsonCache` offline fallback.
  Map<String, Object?> toJson() {
    final drop = priceDropDelta;
    return <String, Object?>{
      'listingId': listingId,
      'listing': listing.toJson(),
      'priceAtWatchInr': priceAtWatchInr,
      'currentPriceInr': currentPriceInr,
      'priceDropInr': drop?.dropInr ?? 0,
      'priceDropPct': (drop?.dropPct ?? 0).toDouble(),
      'watchedAt': watchedAt.toUtc().toIso8601String(),
      'notifyOnPriceDrop': notifyOnPriceDrop,
    };
  }

  /// Builds a `/browse` URI for `"Find Similar"` on sold/expired items (`09 §7.4`).
  Uri buildFindSimilarUri() {
    final query = <String, String>{
      'mode': listing.modeKey.wireValue,
      if (listing.categoryKey.isNotEmpty) 'category': listing.categoryKey,
      if (currentPriceInr > 0)
        'priceMax': ((currentPriceInr * 1.2).round()).toString(),
    };
    return Uri(path: '/browse', queryParameters: query);
  }
}

/// Cursor-paginated watchlist page.
@immutable
class WatchlistPage {
  const WatchlistPage({
    required this.items,
    this.nextCursor,
    this.hasMore = false,
  });

  final List<WatchlistEntry> items;
  final String? nextCursor;
  final bool hasMore;
}
