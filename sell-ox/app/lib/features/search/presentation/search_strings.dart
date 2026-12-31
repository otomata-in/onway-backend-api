import 'package:flutter/widgets.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized UI copy & Manglish/Malayalam search examples for `features/search/`
/// backed by ARB resources.
class SearchStrings {
  const SearchStrings(this._l);

  factory SearchStrings.of(AppLocalizations l) => SearchStrings(l);

  factory SearchStrings.forLocale(Locale locale) {
    return SearchStrings(lookupAppLocalizations(locale));
  }

  final AppLocalizations _l;

  String get hint => _l.searchHint;
  String get recentSearches => _l.searchRecentSearches;
  String get clearAll => _l.searchClearAll;
  String get nearbyLocalities => _l.searchNearbyLocalities;
  String get tryExamples => _l.searchTryExamples;
  String get viewOnMap => _l.searchViewOnMap;
  String get openInBrowse => _l.searchOpenInBrowse;
  String get parsedFiltersLabel => _l.searchParsedFiltersLabel;
  String get parseFallbackNotice => _l.searchParseFallbackNotice;
  String get editPriceTitle => _l.searchEditPriceTitle;
  String get apply => _l.searchApply;
  String get removeLimit => _l.searchRemoveLimit;
  String get cancel => _l.searchCancel;
  String get noResultsTitle => _l.searchNoResultsTitle;
  String get noResultsSubtitle => _l.searchNoResultsSubtitle;
  String get errorLoading => _l.searchErrorLoading;
  String get retry => _l.searchRetry;
  String resultsCount(int count) => _l.searchResultsCount(count);

  /// Curated pan-India starter queries (`08 §7.2`, `§7.4`).
  List<String> get exampleQueries => const <String>[
        '2019+ Activa under 55k in Bengaluru',
        '5 cent plot under 40L in Kochi',
        '2BHK flat rent in Hyderabad',
        'iPhone 14 under 45k in Mumbai',
        'Royal Enfield Classic 350 Delhi',
      ];

  /// Quick Indian metro area chips before typing.
  List<String> get nearbyAreaSuggestions => <String>[
        _l.searchAreaSuggestion1,
        _l.searchAreaSuggestion2,
        _l.searchAreaSuggestion3,
        _l.searchAreaSuggestion4,
        _l.searchAreaSuggestion5,
      ];

  String voiceSearchTitle(String localeTag) => _l.searchVoiceSearchTitle(localeTag);
  String get voiceHint => _l.searchVoiceHint;
  List<String> get voiceSamples => <String>[
        _l.searchVoiceSample1,
        _l.searchVoiceSample2,
        _l.searchVoiceSample3,
      ];
  String get searchActionLabel => _l.searchActionLabel;
  String get photoSearchChip => _l.searchPhotoSearchChip;

  String get visualAppBarTitle => _l.searchVisualAppBarTitle;
  String get visualOfflineBanner => _l.searchVisualOfflineBanner;
  String get visualTakePhoto => _l.searchVisualTakePhoto;
  String get visualFromGallery => _l.searchVisualFromGallery;
  String get visualTrySamples => _l.searchVisualTrySamples;
  String visualMatchesTitle(int count) => _l.searchVisualMatchesTitle(count);
  String visualSimilarityBadge(int percent) => _l.searchVisualSimilarityBadge(percent);
  String get visualEmptyTitle => _l.searchVisualEmptyTitle;
  String get visualEmptySubtitle => _l.searchVisualEmptySubtitle;
  String get visualBrowseNearby => _l.searchVisualBrowseNearby;

  String get photoCardTitle => _l.searchPhotoCardTitle;
  String get photoIdleSubtitle => _l.searchPhotoIdleSubtitle;
  String get photoPickingSubtitle => _l.searchPhotoPickingSubtitle;
  String get photoAnalyzingSubtitle => _l.searchPhotoAnalyzingSubtitle;
  String photoMatchedCategory(String category) =>
      _l.searchPhotoMatchedCategory(category);
  String get photoReadySubtitle => _l.searchPhotoReadySubtitle;
  String get photoErrorSubtitle => _l.searchPhotoErrorSubtitle;
  String get photoClearTooltip => _l.searchPhotoClearTooltip;
  String get photoChooseButton => _l.searchPhotoChooseButton;
  String get voiceListening => _l.searchVoiceListening;
  String get voiceSwitchLanguage => _l.searchVoiceSwitchLanguage;
}
