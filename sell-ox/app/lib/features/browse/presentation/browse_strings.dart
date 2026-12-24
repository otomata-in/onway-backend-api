import 'package:flutter/widgets.dart';
import 'package:sellox/core/api/generated/enums.dart';

/// Bilingual (`en` / `ml`) UI copy for `features/browse/` (`P1-APP-09`).
class BrowseStrings {
  const BrowseStrings({required this.isMl});

  factory BrowseStrings.of(BuildContext context) {
    return BrowseStrings(
      isMl: Localizations.localeOf(context).languageCode == 'ml',
    );
  }

  factory BrowseStrings.forLocale(Locale locale) {
    return BrowseStrings(isMl: locale.languageCode == 'ml');
  }

  final bool isMl;

  String get filters => isMl ? 'ഫിൽട്ടറുകൾ' : 'Filters';
  String get sort => isMl ? 'ക്രമം' : 'Sort';
  String get mapView => isMl ? 'മാപ്പ്' : 'Map';
  String get resetAll => isMl ? 'എല്ലാം മാറ്റുക' : 'Reset all';
  String get allCategories => isMl ? 'എല്ലാം' : 'All';
  String get gridTooltip => isMl ? 'ഗ്രിഡ് കാഴ്ച' : 'Grid view';
  String get listTooltip => isMl ? 'ലിസ്റ്റ് കാഴ്ച' : 'List view';
  String get emptyTitle => isMl
      ? 'ഈ ഫിൽട്ടറുകൾക്ക് യോജിക്കുന്ന പരസ്യങ്ങളൊന്നുമില്ല'
      : 'No matches for these filters';
  String emptySubtitle(int radiusKm) => isMl
      ? '$radiusKm കി.മീ ചുറ്റളവിൽ ഇപ്പോൾ പരസ്യങ്ങളില്ല.'
      : 'No listings found within $radiusKm km right now.';
  String emptySubtitleForArea(String areaLabel) => isMl
      ? '$areaLabel പരിധിയിൽ ഇപ്പോൾ പരസ്യങ്ങളില്ല.'
      : 'No listings found in $areaLabel right now.';
  String get allIndiaLabel => isMl ? 'ഇന്ത്യ മുഴുവൻ' : 'All India';
  String get widenRadius => isMl ? 'ദൂരം കൂട്ടുക' : 'Widen area';
  String get clearFilters =>
      isMl ? 'ഫിൽട്ടറുകൾ മാറ്റുക' : 'Clear filters';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';
  String get retryLoadMore =>
      isMl ? 'കൂടുതൽ ലോഡ് ചെയ്യാൻ ശ്രമിക്കുക' : 'Retry loading more';
  String get endOfFeed => isMl
      ? 'ഇവിടെയുള്ള എല്ലാ പരസ്യങ്ങളും കണ്ടു'
      : 'You have seen all matching listings';
  String get offlineBanner => isMl
      ? 'ഓഫ്‌ലൈൻ — സേവ് ചെയ്ത പരസ്യങ്ങൾ കാണിക്കുന്നു'
      : 'Offline — showing cached listings';
  String get errorLoading => isMl
      ? 'പരസ്യങ്ങൾ ലോഡ് ചെയ്യാനായില്ല'
      : 'Could not load listings right now';
  String get selectCategoryHint => isMl
      ? 'വിശദ ഫിൽട്ടറുകൾക്കായി ഒരു വിഭാഗം തിരഞ്ഞെടുക്കുക'
      : 'Pick a sub-category for dynamic schema filters';
  String resultsCount(int count) =>
      isMl ? '$count ഫലങ്ങൾ' : '$count results';

  String sortLabel(SortOrder order) {
    return switch (order) {
      SortOrder.newest => isMl ? 'ഏറ്റവും പുതിയത്' : 'Newest',
      SortOrder.nearest => isMl ? 'അടുത്തുള്ളത്' : 'Nearest',
      SortOrder.priceAsc =>
        isMl ? 'വില: കുറവ് → കൂടുതൽ' : 'Price: Low to High',
      SortOrder.priceDesc =>
        isMl ? 'വില: കൂടുതൽ → കുറവ്' : 'Price: High to Low',
      SortOrder.relevance => isMl ? 'ഏറ്റവും പ്രസക്തം' : 'Relevance',
      SortOrder.bestValue => isMl ? 'മികച്ച മൂല്യം' : 'Best Value',
      SortOrder.mostSaved => isMl ? 'കൂടുതൽ സേവ് ചെയ്തവ' : 'Most Saved',
      SortOrder.unknown => isMl ? 'അടുത്തുള്ളത്' : 'Nearest',
    };
  }
}
