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
  String get radiusTitle => isMl ? 'തിരയൽ ദൂരം / പ്രദേശം' : 'Search distance & area';
  String get applyRadius => isMl ? 'പ്രയോഗിക്കുക' : 'Apply';
  String radiusKm(int km) => isMl ? '$km കി.മീ' : '$km km';
  String get allIndiaLabel => isMl ? 'ഇന്ത്യ മുഴുവൻ' : 'All India';
  String get stateScopeLabel => isMl ? 'സംസ്ഥാനം' : 'State';
  String get selectStateHint => isMl ? 'സംസ്ഥാനം തിരഞ്ഞെടുക്കുക' : 'Select state';
  String get hideBannerTooltip => isMl ? 'മറയ്ക്കുക' : 'Hide';
  String widenButtonLabel(int currentKm, {required bool isState, required bool isAllIndia}) {
    if (isAllIndia) return allIndiaLabel;
    if (isState) return isMl ? 'ഇന്ത്യ മുഴുവൻ കാണുക' : 'Search All India';
    if (currentKm < 25) return isMl ? '25 കി.മീ ആക്കുക' : 'Widen to 25 km';
    if (currentKm < 50) return isMl ? '50 കി.മീ ആക്കുക' : 'Widen to 50 km';
    if (currentKm < 100) return isMl ? '100 കി.മീ ആക്കുക' : 'Widen to 100 km';
    if (currentKm < 200) return isMl ? '200 കി.മീ ആക്കുക' : 'Widen to 200 km';
    return isMl ? 'ഇന്ത്യ മുഴുവൻ കാണുക' : 'Search All India';
  }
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
