import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized helper strings for `features/saved/` (`P1-APP-18`).
class SavedStrings {
  const SavedStrings._(this._l);

  factory SavedStrings.of(AppLocalizations l) => SavedStrings._(l);

  final AppLocalizations _l;

  String title(int count) => _l.savedTitle(count);
  String get compareToggle => _l.savedCompareToggle;
  String get alertsTooltip => _l.savedAlertsTooltip;
  String get toggleLayoutTooltip => _l.savedToggleLayoutTooltip;
  String get compareBanner => _l.savedCompareBanner;
  String compareCta(int count) => _l.savedCompareCta(count);
  String get compareMaxToast => _l.savedCompareMaxToast;

  String priceDropSinceSaved(String formattedDrop, int pct) =>
      _l.savedPriceDropSinceSaved(formattedDrop, pct);
  String wasPrice(String formatted) => _l.savedWasPrice(formatted);

  String get statusSold => _l.savedStatusSold;
  String get statusExpired => _l.savedStatusExpired;
  String get statusRemoved => _l.savedStatusRemoved;
  String get findSimilar => _l.savedFindSimilar;
  String get remove => _l.savedRemove;

  String get removedToast => _l.savedRemovedToast;
  String get undo => _l.savedUndo;
  String get unwatchError => _l.savedUnwatchError;

  String get emptyTitle => _l.savedEmptyTitle;
  String get emptySubtitle => _l.savedEmptySubtitle;
  String get exploreNearby => _l.savedExploreNearby;
  String get loadError => _l.savedLoadError;
  String get retry => _l.savedRetry;
}
