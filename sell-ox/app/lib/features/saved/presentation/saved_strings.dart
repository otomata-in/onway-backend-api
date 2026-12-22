/// Bilingual (`en` / `ml`) helper strings for `features/saved/` (`P1-APP-18`).
///
/// Consolidated into ARB bundles by W5 `P1-APP-21`.
class SavedStrings {
  const SavedStrings._(this.isMl);

  factory SavedStrings.of(bool isMl) => SavedStrings._(isMl);

  final bool isMl;

  String title(int count) => isMl
      ? 'സേവ് ചെയ്തവ ($count)'
      : 'Saved ($count)';
  String get compareToggle => isMl ? 'താരതമ്യം' : 'Compare';
  String get alertsTooltip => isMl ? 'അലേർട്ടുകൾ' : 'Alerts';
  String get toggleLayoutTooltip => isMl ? 'ലേഔട്ട് മാറ്റുക' : 'Toggle layout';
  String get compareBanner => isMl
      ? 'താരതമ്യം ചെയ്യാൻ 2–4 പരസ്യങ്ങൾ തിരഞ്ഞെടുക്കുക'
      : 'Pick 2–4 listings to compare side by side';
  String compareCta(int count) =>
      isMl ? 'താരതമ്യം ($count)' : 'Compare ($count)';
  String get compareMaxToast => isMl
      ? 'പരമാവധി 4 പരസ്യങ്ങൾ മാത്രമേ താരതമ്യം ചെയ്യാനാകൂ'
      : 'Max 4 listings can be compared';

  String priceDropSinceSaved(String formattedDrop, int pct) => isMl
      ? 'സേവ് ചെയ്തതിന് ശേഷം -$formattedDrop (-$pct%)'
      : '-$formattedDrop since saved (-$pct%)';
  String wasPrice(String formatted) => isMl ? 'മുമ്പ് $formatted' : 'Was $formatted';

  String get statusSold => isMl ? 'വിറ്റു' : 'SOLD';
  String get statusExpired => isMl ? 'കാലഹരണപ്പെട്ടു' : 'EXPIRED';
  String get statusRemoved => isMl ? 'ലഭ്യമല്ല' : 'REMOVED';
  String get findSimilar => isMl ? 'സമാനമായവ കാണുക' : 'Find Similar';
  String get remove => isMl ? 'നീക്കം ചെയ്യുക' : 'Remove';

  String get removedToast =>
      isMl ? 'സേവ് ചെയ്തവയിൽ നിന്ന് നീക്കം ചെയ്തു' : 'Removed from Saved';
  String get undo => isMl ? 'പഴയപടിയാക്കുക' : 'Undo';
  String get unwatchError =>
      isMl ? 'നീക്കം ചെയ്യാനായില്ല' : 'Could not update saved item';

  String get emptyTitle =>
      isMl ? 'സേവ് ചെയ്ത പരസ്യങ്ങളൊന്നുമില്ല' : 'No saved items yet';
  String get emptySubtitle => isMl
      ? 'വിലക്കുറവ് അറിയാൻ ഏതെങ്കിലും പരസ്യത്തിലെ ഹാർട്ട് ടാപ്പ് ചെയ്യുക.'
      : 'Tap the heart on any listing to track price drops.';
  String get exploreNearby => isMl ? 'അടുത്തുള്ളവ കാണുക' : 'Explore Nearby';
  String get loadError =>
      isMl ? 'സേവ് ചെയ്തവ ലോഡ് ചെയ്യാനായില്ല' : 'Could not load saved items';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';
}
