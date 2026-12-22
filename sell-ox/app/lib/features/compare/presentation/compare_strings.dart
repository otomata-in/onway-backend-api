/// Bilingual (`en` / `ml`) helper strings for `features/compare/` (`/compare`).
///
/// W5 `P1-APP-21` consolidates these into ARB bundles.
class CompareStrings {
  const CompareStrings._(this.isMl);

  factory CompareStrings.of(bool isMl) => CompareStrings._(isMl);

  final bool isMl;

  String titleWithCount(int count) =>
      isMl ? 'താരതമ്യം ചെയ്യുക ($count / 4)' : 'Compare ($count / 4)';

  String get metricHeader => isMl ? 'വിവരങ്ങൾ' : 'Metric';
  String get diffOnlyLabel =>
      isMl ? 'വ്യത്യാസങ്ങൾ മാത്രം കാണിക്കുക' : 'Highlight differences only';
  String get crossModeWarning => isMl
      ? 'വ്യത്യസ്ത വിഭാഗങ്ങളിലെ പരസ്യങ്ങളാണ് താരതമ്യം ചെയ്യുന്നത് — പൊതുവായ വിവരങ്ങൾ കാണിക്കുന്നു.'
      : 'Comparing items across different modes — showing shared price, distance & trust metrics.';
  String get maxFourToast => isMl
      ? 'ഒരേ സമയം പരമാവധി 4 പരസ്യങ്ങൾ മാത്രം താരതമ്യം ചെയ്യാം'
      : 'Maximum 4 items can be compared at once';
  String get crossModeToast => isMl
      ? 'മറ്റൊരു വിഭാഗത്തിലെ പരസ്യം ചേർത്തു'
      : 'Added item from a different mode';
  String get copyAiPrompt => isMl ? 'AI പ്രോംപ്റ്റ് പകർത്തുക' : 'Copy AI Prompt';
  String get promptCopied => isMl
      ? 'AI പ്രോംപ്റ്റ് ക്ലിപ്പ്ബോർഡിലേക്ക് പകർത്തി'
      : 'Prompt copied for Claude / ChatGPT';
  String get clearTray => isMl ? 'എല്ലാം നീക്കം ചെയ്യുക' : 'Clear';
  String get emptyTitle => isMl
      ? 'താരതമ്യം ചെയ്യാൻ 2 മുതൽ 4 പരസ്യങ്ങൾ തിരഞ്ഞെടുക്കുക'
      : 'Select 2 to 4 listings to compare side by side';
  String get emptySubtitle => isMl
      ? 'ഏതെങ്കിലും പരസ്യത്തിൽ താരതമ്യ ഐക്കൺ അമർത്തി ചേർക്കുക.'
      : 'Tap the compare icon on any listing to add it here.';
  String get browseListings => isMl ? 'പരസ്യങ്ങൾ കാണുക' : 'Browse Listings';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';
  String get loadError => isMl
      ? 'താരതമ്യ വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല'
      : 'Could not load comparison matrix';

  String get rowPrice => isMl ? 'വില' : 'Price';
  String get rowPricePerCent => isMl ? 'വില / സെന്റ്' : '₹ / cent';
  String get rowPricePerSqft => isMl ? 'വില / ച.അടി' : '₹ / sqft';
  String get rowPricePerKm => isMl ? 'വില / കി.മീ' : '₹ / km';
  String get rowDistance => isMl ? 'ദൂരം' : 'Distance';
  String get rowCondition => isMl ? 'നില' : 'Condition';
  String get rowLocality => isMl ? 'സ്ഥലം' : 'Locality';
  String get rowSeller => isMl ? 'വിൽപ്പനക്കാരൻ' : 'Seller';
  String get rowVerdict => isMl ? 'വില നിലവാരം' : 'Fair Price';
  String get bestBadge => isMl ? 'മികച്ചത്' : 'Best';
  String get soldBadge => isMl ? 'വിറ്റുപോയി' : 'Sold';
}
