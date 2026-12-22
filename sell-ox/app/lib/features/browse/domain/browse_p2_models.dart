import 'package:flutter/widgets.dart';
import 'package:sellox/core/api/generated/enums.dart';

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
    final isMl = locale.languageCode == 'ml';
    return switch (order) {
      SortOrder.bestValue => isMl
          ? 'ന്യായവില, അടുപ്പം, വിശ്വാസം എന്നിവ അടിസ്ഥാനമാക്കി'
          : 'Balanced by fair-price verdict, distance, and trust',
      SortOrder.newest =>
        isMl ? 'ഏറ്റവും പുതിയ പരസ്യങ്ങൾ ആദ്യം' : 'Most recently posted first',
      SortOrder.nearest =>
        isMl ? 'നിങ്ങൾക്ക് അടുത്തുള്ളവ ആദ്യം' : 'Closest listings first',
      SortOrder.priceAsc =>
        isMl ? 'കുറഞ്ഞ വില ആദ്യം' : 'Lowest price first',
      SortOrder.priceDesc =>
        isMl ? 'കൂടിയ വില ആദ്യം' : 'Highest price first',
      SortOrder.relevance =>
        isMl ? 'തിരയലിന് ഏറ്റവും അനുയോജ്യമായവ' : 'Best keyword match first',
      SortOrder.mostSaved =>
        isMl ? 'കൂടുതൽ പേർ സേവ് ചെയ്തവ' : 'Most saved by buyers',
      SortOrder.unknown =>
        isMl ? 'നിങ്ങൾക്ക് അടുത്തുള്ളവ ആദ്യം' : 'Closest listings first',
    };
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
    final isMl = locale.languageCode == 'ml';
    return switch (kind) {
      DiscoveryRailKind.recentlyViewed =>
        isMl ? 'സമീപകാലത്ത് കണ്ടവ' : 'Recently viewed',
      DiscoveryRailKind.becauseYouSaved =>
        isMl ? 'നിങ്ങൾ സേവ് ചെയ്തവയുടെ അടിസ്ഥാനത്തിൽ' : 'Because you saved',
    };
  }
}
