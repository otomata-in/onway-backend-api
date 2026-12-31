import 'package:flutter/widgets.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized UI copy for `features/explore/` backed by ARB resources.
class ExploreStrings {
  const ExploreStrings(this._l);

  factory ExploreStrings.of(AppLocalizations l) => ExploreStrings(l);

  factory ExploreStrings.forLocale(Locale locale) {
    return ExploreStrings(lookupAppLocalizations(locale));
  }

  final AppLocalizations _l;

  String get listView => _l.exploreListView;
  String get searchThisArea => _l.exploreSearchThisArea;
  String get moreFilters => _l.exploreMoreFilters;
  String get allSubCategories => _l.exploreAllSubCategories;
  String get myLocation => _l.exploreMyLocation;
  String get radiusTitle => _l.exploreRadiusTitle;
  String get applyRadius => _l.exploreApplyRadius;
  String radiusKm(int km) => _l.exploreRadiusKm(km);
  String get allIndiaLabel => _l.exploreAllIndiaLabel;
  String get stateScopeLabel => _l.exploreStateScopeLabel;
  String get selectStateHint => _l.exploreSelectStateHint;
  String get hideBannerTooltip => _l.exploreHideBannerTooltip;
  String widenButtonLabel(
    int currentKm, {
    required bool isState,
    required bool isAllIndia,
  }) {
    if (isAllIndia) return allIndiaLabel;
    if (isState) return _l.exploreSearchAllIndia;
    if (currentKm < 25) return _l.exploreWidenToKm(25);
    if (currentKm < 50) return _l.exploreWidenToKm(50);
    if (currentKm < 100) return _l.exploreWidenToKm(100);
    if (currentKm < 200) return _l.exploreWidenToKm(200);
    return _l.exploreSearchAllIndia;
  }

  String get offlineCachedBanner => _l.exploreOfflineCachedBanner;
  String get emptyTitle => _l.exploreEmptyTitle;
  String get widenTo25Km => _l.exploreWidenToKm(25);
  String get clearFilters => _l.exploreClearFilters;
  String listingsInView(int count) => _l.exploreListingsInView(count);
  String get exactPlotBoundary => _l.exploreExactPlotBoundary;
  String get approximatePrivacyRing => _l.exploreApproximatePrivacyRing;
  String get retry => _l.exploreRetry;
  String get errorLoadingMap => _l.exploreErrorLoadingMap;
  String get technoparkFallbackHint => _l.exploreTechnoparkFallbackHint;

  String get priceVerdictGood => _l.explorePriceVerdictGood;
  String get priceVerdictFair => _l.explorePriceVerdictFair;
  String get priceVerdictHigh => _l.explorePriceVerdictHigh;
  String get priceVerdictUnknown => _l.explorePriceVerdictUnknown;
  String get heatmapUnitPerCent => _l.exploreHeatmapUnitPerCent;
  String get heatmapUnitPerSqft => _l.exploreHeatmapUnitPerSqft;

  String get gpsServiceDisabled => _l.exploreGpsServiceDisabled;
  String get gpsPermissionBlocked => _l.exploreGpsPermissionBlocked;
  String get gpsAcquireFailed => _l.exploreGpsAcquireFailed;
  String get settings => _l.exploreSettings;
  String get safeMeetSpotsEmpty => _l.exploreSafeMeetSpotsEmpty;
  String get safeMeetSpotsLoading => _l.exploreSafeMeetSpotsLoading;
  String get lassoAreaApplied => _l.exploreLassoAreaApplied;
  String get clusterFree => _l.exploreClusterFree;
  String get distance => _l.exploreDistance;
  String get heatmap => _l.exploreHeatmap;
  String get drawArea => _l.exploreDrawArea;
  String get safeMeetSpot => _l.exploreSafeMeetSpot;
  String get askAi => _l.exploreAskAi;
  String get zoomToPlot => _l.exploreZoomToPlot;
  String get zoomToAd => _l.exploreZoomToAd;
  String get zoomBack => _l.exploreZoomBack;
  String get zoomInBannerTitle => _l.exploreZoomInBannerTitle;
  String zoomInBannerSubtitle(int shownCount, int totalCount) =>
      _l.exploreZoomInBannerSubtitle(shownCount, totalCount);
  String get dismiss => _l.exploreDismiss;
  String get zoomIn => _l.exploreZoomIn;
  String viewAllInList(int totalCount) => _l.exploreViewAllInList(totalCount);

  String get heatmapTitle => _l.exploreHeatmapTitle;
  String get heatmapLow => _l.exploreHeatmapLow;
  String get heatmapHigh => _l.exploreHeatmapHigh;
  String heatmapSuppressed(int suppressedCount, int threshold) =>
      _l.exploreHeatmapSuppressed(suppressedCount, threshold);
  String heatmapThresholdNote(int threshold) =>
      _l.exploreHeatmapThresholdNote(threshold);
  String get heatmapHideOverlay => _l.exploreHeatmapHideOverlay;
  String get heatmapShowOverlay => _l.exploreHeatmapShowOverlay;
  String lassoStatusClosed(int count) => _l.exploreLassoStatusClosed(count);
  String lassoStatusDrawing(int count) => _l.exploreLassoStatusDrawing(count);
  String get lassoUndo => _l.exploreLassoUndo;
  String get lassoCloseShape => _l.exploreLassoCloseShape;
  String get lassoClear => _l.exploreLassoClear;
  String get lassoSaveArea => _l.exploreLassoSaveArea;

  String get safeMeetSpotSemantics => _l.exploreSafeMeetSpotSemantics;
  String get safeMeetSpotHeader => _l.exploreSafeMeetSpotHeader;
  String get safeMeetSpotSubtitle => _l.exploreSafeMeetSpotSubtitle;
  String get safeMeetSpotFilterEmpty => _l.exploreSafeMeetSpotFilterEmpty;
  String get safeMeetSpot24Hours => _l.exploreSafeMeetSpot24Hours;

  String get offMapArea => _l.exploreOffMapArea;
}
