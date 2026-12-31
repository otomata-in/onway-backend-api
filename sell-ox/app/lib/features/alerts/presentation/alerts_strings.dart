import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized helper strings for `features/alerts/` (`P1-APP-19`).
class AlertsStrings {
  const AlertsStrings._(this._l);

  factory AlertsStrings.of(AppLocalizations l) => AlertsStrings._(l);

  final AppLocalizations _l;

  String get title => _l.alertsTitle;
  String get settingsTooltip => _l.alertsSettingsTooltip;

  String quotaLabel(int used, int limit) => _l.alertsQuotaLabel(used, limit);
  String get quotaReached => _l.alertsQuotaReached;

  String radiusBadge(double radiusKm) {
    final text = radiusKm == radiusKm.roundToDouble()
        ? '${radiusKm.round()}'
        : radiusKm.toStringAsFixed(1);
    return _l.alertsRadiusBadge(text);
  }

  String get polygonBadge => _l.alertsPolygonBadge;
  String newMatches(int count) => _l.alertsNewMatches(count);
  String get pausedLabel => _l.alertsPausedLabel;

  String frequencyLabel(AlertFrequency freq) => switch (freq) {
        AlertFrequency.instant => _l.alertsFrequencyInstant,
        AlertFrequency.daily => _l.alertsFrequencyDaily,
        AlertFrequency.weekly => _l.alertsFrequencyWeekly,
        AlertFrequency.off => _l.alertsFrequencyOff,
        AlertFrequency.unknown => _l.alertsFrequencyOff,
      };

  String get viewMatches => _l.alertsViewMatches;
  String get showOnMap => _l.alertsShowOnMap;
  String get rename => _l.alertsRename;
  String get renameTitle => _l.alertsRenameTitle;
  String get nameFieldLabel => _l.alertsNameFieldLabel;
  String get delete => _l.alertsDelete;
  String get deleteTitle => _l.alertsDeleteTitle;
  String get deleteMessage => _l.alertsDeleteMessage;
  String get save => _l.alertsSave;
  String get cancel => _l.alertsCancel;

  String get emptyTitle => _l.alertsEmptyTitle;
  String get emptySubtitle => _l.alertsEmptySubtitle;
  String get exploreMap => _l.alertsExploreMap;
  String get loadError => _l.alertsLoadError;
  String get updateError => _l.alertsUpdateError;
  String get retry => _l.alertsRetry;
}
