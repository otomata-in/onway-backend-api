import 'package:sellox/core/api/generated/enums.dart';

/// Bilingual (`en` / `ml`) helper strings for `features/alerts/` (`P1-APP-19`).
///
/// Consolidated into ARB bundles by W5 `P1-APP-21`.
class AlertsStrings {
  const AlertsStrings._(this.isMl);

  factory AlertsStrings.of(bool isMl) => AlertsStrings._(isMl);

  final bool isMl;

  String get title => isMl ? 'സേവ് ചെയ്ത തിരയലുകൾ' : 'Saved Searches & Alerts';
  String get settingsTooltip =>
      isMl ? 'അറിയിപ്പ് ക്രമീകരണങ്ങൾ' : 'Alert preferences';

  String quotaLabel(int used, int limit) => isMl
      ? '$limit-ൽ $used അലേർട്ടുകൾ ഉപയോഗിച്ചു'
      : '$used of $limit alerts used';
  String get quotaReached => isMl
      ? 'അലേർട്ട് പരിധി എത്തി — ഉപയോഗിക്കാത്ത ഒന്ന് നീക്കം ചെയ്യുക'
      : 'Alert limit reached — delete an unused search or upgrade';

  String radiusBadge(double radiusKm) {
    final text = radiusKm == radiusKm.roundToDouble()
        ? '${radiusKm.round()}'
        : radiusKm.toStringAsFixed(1);
    return isMl ? '$text കി.മീ പരിധി' : '$text km radius';
  }

  String get polygonBadge => isMl ? 'തിരഞ്ഞെടുത്ത പ്രദേശം' : 'Drawn area';
  String newMatches(int count) => isMl ? '$count പുതിയവ' : '$count new';
  String get pausedLabel => isMl ? 'നിർത്തിവെച്ചു' : 'Paused';

  String frequencyLabel(AlertFrequency freq) => switch (freq) {
        AlertFrequency.instant => isMl ? 'ഉടൻ' : 'Instant',
        AlertFrequency.daily => isMl ? 'ദിവസേന' : 'Daily',
        AlertFrequency.weekly => isMl ? 'ആഴ്ചതോറും' : 'Weekly',
        AlertFrequency.off => isMl ? 'ഓഫ്' : 'Off',
        AlertFrequency.unknown => isMl ? 'ഓഫ്' : 'Off',
      };

  String get viewMatches => isMl ? 'ഫലങ്ങൾ കാണുക' : 'View Matches';
  String get showOnMap => isMl ? 'മാപ്പിൽ കാണുക' : 'Map';
  String get rename => isMl ? 'പേര് മാറ്റുക' : 'Rename';
  String get renameTitle => isMl ? 'അലേർട്ടിന്റെ പേര് മാറ്റുക' : 'Rename Alert';
  String get nameFieldLabel => isMl ? 'പേര്' : 'Alert name';
  String get delete => isMl ? 'ഇല്ലാതാക്കുക' : 'Delete';
  String get deleteTitle =>
      isMl ? 'സേവ് ചെയ്ത തിരയൽ ഇല്ലാതാക്കണോ?' : 'Delete saved search?';
  String get deleteMessage => isMl
      ? 'ഇതിനുള്ള പുതിയ അലേർട്ടുകൾ നിർത്തും.'
      : 'You will stop receiving alerts for this search.';
  String get save => isMl ? 'സേവ് ചെയ്യുക' : 'Save';
  String get cancel => isMl ? 'റദ്ദാക്കുക' : 'Cancel';

  String get emptyTitle =>
      isMl ? 'സേവ് ചെയ്ത അലേർട്ടുകളൊന്നുമില്ല' : 'No saved search alerts';
  String get emptySubtitle => isMl
      ? 'മാപ്പിൽ പ്രദേശം തിരഞ്ഞെടുത്ത് പുതിയ പരസ്യങ്ങൾക്കായി അലേർട്ടുകൾ നേടുക.'
      : 'Filter in Explore or Browse and tap Save Search to get instant alerts.';
  String get exploreMap => isMl ? 'മാപ്പ് കാണുക' : 'Explore Map';
  String get loadError =>
      isMl ? 'അലേർട്ടുകൾ ലോഡ് ചെയ്യാനായില്ല' : 'Could not load saved searches';
  String get updateError =>
      isMl ? 'അലേർട്ട് അപ്‌ഡേറ്റ് ചെയ്യാനായില്ല' : 'Could not update alert';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';
}
