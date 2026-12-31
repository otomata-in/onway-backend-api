import 'package:flutter/widgets.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized UI copy for `features/browse/` backed by ARB resources.
class BrowseStrings {
  const BrowseStrings(this._l);

  factory BrowseStrings.of(AppLocalizations l) => BrowseStrings(l);

  factory BrowseStrings.forLocale(Locale locale) {
    return BrowseStrings(lookupAppLocalizations(locale));
  }

  final AppLocalizations _l;

  String get filters => _l.browseFilters;
  String get sort => _l.browseSort;
  String get mapView => _l.browseMapView;
  String get resetAll => _l.browseResetAll;
  String get allCategories => _l.browseAllCategories;
  String get gridTooltip => _l.browseGridTooltip;
  String get listTooltip => _l.browseListTooltip;
  String get emptyTitle => _l.browseEmptyTitle;
  String emptySubtitle(int radiusKm) => _l.browseEmptySubtitle(radiusKm);
  String emptySubtitleForArea(String areaLabel) =>
      _l.browseEmptySubtitleForArea(areaLabel);
  String get allIndiaLabel => _l.browseAllIndiaLabel;
  String get widenRadius => _l.browseWidenRadius;
  String get clearFilters => _l.browseClearFilters;
  String get retry => _l.browseRetry;
  String get retryLoadMore => _l.browseRetryLoadMore;
  String get endOfFeed => _l.browseEndOfFeed;
  String get offlineBanner => _l.browseOfflineBanner;
  String get errorLoading => _l.browseErrorLoading;
  String get selectCategoryHint => _l.browseSelectCategoryHint;
  String resultsCount(int count) => _l.browseResultsCount(count);

  String sortLabel(SortOrder order) {
    return switch (order) {
      SortOrder.newest => _l.browseSortNewest,
      SortOrder.nearest => _l.browseSortNearest,
      SortOrder.priceAsc => _l.browseSortPriceAsc,
      SortOrder.priceDesc => _l.browseSortPriceDesc,
      SortOrder.relevance => _l.browseSortRelevance,
      SortOrder.bestValue => _l.browseSortBestValue,
      SortOrder.mostSaved => _l.browseSortMostSaved,
      SortOrder.unknown => _l.browseSortNearest,
    };
  }

  String sortSubtitle(SortOrder order) {
    return switch (order) {
      SortOrder.bestValue => _l.browseSortSubtitleBestValue,
      SortOrder.newest => _l.browseSortSubtitleNewest,
      SortOrder.nearest => _l.browseSortSubtitleNearest,
      SortOrder.priceAsc => _l.browseSortSubtitlePriceAsc,
      SortOrder.priceDesc => _l.browseSortSubtitlePriceDesc,
      SortOrder.relevance => _l.browseSortSubtitleRelevance,
      SortOrder.mostSaved => _l.browseSortSubtitleMostSaved,
      SortOrder.unknown => _l.browseSortSubtitleNearest,
    };
  }

  String get railRecentlyViewed => _l.browseRailRecentlyViewed;
  String get railBecauseYouSaved => _l.browseRailBecauseYouSaved;

  String get reset => _l.browseReset;
  String get distanceAndArea => _l.browseDistanceAndArea;
  String get offAnyArea => _l.browseOffAnyArea;
  String get listingType => _l.browseListingType;
  String get listingTypeSale => _l.browseListingTypeSale;
  String get listingTypeRent => _l.browseListingTypeRent;
  String get listingTypeFree => _l.browseListingTypeFree;
  String get condition => _l.browseCondition;
  String get browseByCategory => _l.browseByCategory;
  String get pickSubCategoryHint => _l.browsePickSubCategoryHint;
  String get applyFilters => _l.browseApplyFilters;
  String get distance => _l.browseDistance;
}
