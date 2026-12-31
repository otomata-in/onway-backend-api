import 'package:flutter/widgets.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/features/browse/presentation/browse_strings.dart';

/// Helper metadata for Phase 2 Browse sorting including `best_value` (`P2-APP-02`).
abstract final class BrowseSortHelper {
  static const List<SortOrder> supportedSorts = <SortOrder>[
    SortOrder.bestValue,
    SortOrder.newest,
    SortOrder.nearest,
    SortOrder.priceAsc,
    SortOrder.priceDesc,
    SortOrder.relevance,
  ];

  static bool isBestValue(SortOrder order) => order == SortOrder.bestValue;

  static SortOrder fromWire(String? raw) {
    if (raw == 'best_value') {
      return SortOrder.bestValue;
    }
    return SortOrder.fromJson(raw);
  }

  static String subtitleFor(SortOrder order, {required Locale locale}) {
    return BrowseStrings.forLocale(locale).sortSubtitle(order);
  }
}

/// Discovery rail kind rendered on Browse (`P2-APP-02`).
enum DiscoveryRailKind {
  recentlyViewed,
  becauseYouSaved,
}

/// Lightweight listing card item for horizontal discovery rails.
@immutable
class DiscoveryRailItem {
  const DiscoveryRailItem({
    required this.id,
    required this.title,
    required this.priceInr,
    this.localityName,
    this.priceVerdict = PriceVerdict.unknown,
    this.reasonLabel,
  });

  final String id;
  final String title;
  final int priceInr;
  final String? localityName;
  final PriceVerdict priceVerdict;
  final String? reasonLabel;
}

/// Grouped horizontal discovery rail model (`Recently viewed` / `Because you saved`).
@immutable
class DiscoveryRailSection {
  const DiscoveryRailSection({
    required this.kind,
    required this.items,
    this.titleOverride,
  });

  final DiscoveryRailKind kind;
  final List<DiscoveryRailItem> items;
  final String? titleOverride;

  String titleForLocale(Locale locale) {
    if (titleOverride != null && titleOverride!.isNotEmpty) {
      return titleOverride!;
    }
    final strings = BrowseStrings.forLocale(locale);
    return switch (kind) {
      DiscoveryRailKind.recentlyViewed => strings.railRecentlyViewed,
      DiscoveryRailKind.becauseYouSaved => strings.railBecauseYouSaved,
    };
  }
}
