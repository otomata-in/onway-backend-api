import 'package:flutter/widgets.dart';

/// Bilingual (`en` / `ml`) UI copy for `features/explore/` (`P1-APP-08`).
class ExploreStrings {
  const ExploreStrings({required this.isMl});

  factory ExploreStrings.of(BuildContext context) {
    return ExploreStrings(
      isMl: Localizations.localeOf(context).languageCode == 'ml',
    );
  }

  factory ExploreStrings.forLocale(Locale locale) {
    return ExploreStrings(isMl: locale.languageCode == 'ml');
  }

  final bool isMl;

  String get listView => isMl ? 'ലിസ്റ്റ്' : 'List View';
  String get searchThisArea =>
      isMl ? 'ഈ പ്രദേശത്ത് തിരയുക' : 'Search this area';
  String get moreFilters => isMl ? 'കൂടുതൽ' : 'More';
  String get allSubCategories => isMl ? 'എല്ലാം' : 'All';
  String get myLocation => isMl ? 'എന്റെ സ്ഥാനം' : 'My location';
  String get radiusTitle => isMl ? 'തിരയൽ ദൂരം' : 'Search radius';
  String get applyRadius => isMl ? 'പ്രയോഗിക്കുക' : 'Apply';
  String radiusKm(int km) => isMl ? '$km കി.മീ' : '$km km';
  String get offlineCachedBanner => isMl
      ? 'ഓഫ്‌ലൈൻ — സേവ് ചെയ്ത പ്രദേശം കാണിക്കുന്നു'
      : 'Offline — showing cached area';
  String get emptyTitle => isMl
      ? 'ഈ പ്രദേശത്ത് ഇപ്പോൾ പരസ്യങ്ങളൊന്നുമില്ല'
      : 'No listings in this area right now';
  String get widenTo25Km =>
      isMl ? '25 കി.മീ ആക്കുക' : 'Widen to 25 km';
  String get clearFilters =>
      isMl ? 'ഫിൽട്ടറുകൾ മാറ്റുക' : 'Clear filters';
  String listingsInView(int count) =>
      isMl ? 'ഈ ഭാഗത്ത് $count പരസ്യങ്ങൾ' : '$count listings in view';
  String get exactPlotBoundary =>
      isMl ? 'കൃത്യമായ അതിർത്തി' : 'Exact plot boundary';
  String get approximatePrivacyRing =>
      isMl ? 'ഏകദേശ സ്ഥാനം' : 'Approximate location';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';
  String get errorLoadingMap => isMl
      ? 'മാപ്പ് വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല'
      : 'Could not update map results right now';
  String get technoparkFallbackHint => isMl
      ? 'ടെക്നോപാർക്ക് ഭാഗം കാണിക്കുന്നു'
      : 'Showing Technopark area';
}
