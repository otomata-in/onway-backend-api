import 'package:flutter/widgets.dart';

/// Bilingual (`en` / `ml`) UI copy & Manglish/Malayalam search examples
/// for `features/search/` (`P1-APP-10`, `08 §7`).
class SearchStrings {
  const SearchStrings({required this.isMl});

  factory SearchStrings.of(BuildContext context) {
    return SearchStrings(
      isMl: Localizations.localeOf(context).languageCode == 'ml',
    );
  }

  factory SearchStrings.forLocale(Locale locale) {
    return SearchStrings(isMl: locale.languageCode == 'ml');
  }

  final bool isMl;

  String get hint => isMl
      ? 'കഴക്കൂട്ടം 5 സെന്റ്, Activa 55k...'
      : 'Try "Activa under 55k near Technopark"';
  String get recentSearches => isMl ? 'സമീപകാല തിരയലുകൾ' : 'Recent searches';
  String get clearAll => isMl ? 'എല്ലാം മായ്ക്കുക' : 'Clear all';
  String get nearbyLocalities =>
      isMl ? 'സമീപ സ്ഥലങ്ങൾ' : 'Nearby areas';
  String get tryExamples =>
      isMl ? 'മംഗ്ലീഷ് / മലയാളം ഉദാഹരണങ്ങൾ' : 'Try Manglish & Malayalam';
  String get viewOnMap => isMl ? 'മാപ്പിൽ കാണുക' : 'View on Map';
  String get openInBrowse => isMl ? 'ലിസ്റ്റിൽ കാണുക' : 'Open in Browse';
  String get parsedFiltersLabel =>
      isMl ? 'തിരിച്ചറിഞ്ഞ ഫിൽട്ടറുകൾ' : 'Parsed filters';
  String get parseFallbackNotice => isMl
      ? 'സ്മാർട്ട് തിരയൽ താൽക്കാലികമായി ലഭ്യമല്ല — നേരിട്ട് തിരയുന്നു'
      : 'Smart parse unavailable — showing keyword matches';
  String get editPriceTitle => isMl ? 'പരമാവധി വില മാറ്റുക' : 'Edit max price';
  String get apply => isMl ? 'പ്രയോഗിക്കുക' : 'Apply';
  String get removeLimit => isMl ? 'പരിധി ഒഴിവാക്കുക' : 'Remove limit';
  String get cancel => isMl ? 'റദ്ദാക്കുക' : 'Cancel';
  String get noResultsTitle =>
      isMl ? 'ഫലങ്ങളൊന്നും കണ്ടെത്താനായില്ല' : 'No matching listings found';
  String get noResultsSubtitle => isMl
      ? 'മറ്റൊരു വാക്ക് അല്ലെങ്കിൽ ഫിൽട്ടർ ഒഴിവാക്കി ശ്രമിക്കുക.'
      : 'Try removing a filter chip or broadening your search terms.';
  String get errorLoading => isMl
      ? 'തിരയൽ ഫലങ്ങൾ ലോഡ് ചെയ്യാനായില്ല'
      : 'Could not load search results';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';
  String resultsCount(int count) =>
      isMl ? '$count ഫലങ്ങൾ' : '$count results';

  /// Curated Manglish/Malayalam/English starter queries (`08 §7.2`, `§7.4`).
  List<String> get exampleQueries => const <String>[
        '2019+ Activa under 55k near Technopark',
        'Kazhakkoottam 5 cent plot 40L thazhe',
        '2BHK flat Pattom rent',
        'വാഷിംഗ് മെഷീൻ',
        'iPhone 13 under 35k',
      ];

  /// Nearby Thiruvananthapuram quick locality chips before typing (`01 §3`).
  List<String> get nearbyAreaSuggestions => isMl
      ? const <String>[
          'കഴക്കൂട്ടം',
          'ടെക്നോപാർക്ക്',
          'ശ്രീകാര്യം',
          'പട്ടം',
          'കുളത്തൂർ',
        ]
      : const <String>[
          'Kazhakkoottam',
          'Technopark',
          'Sreekaryam',
          'Pattom',
          'Kulathoor',
        ];
}
