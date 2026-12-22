/// Bilingual (`en` / `ml`) helper strings for `features/settings/` (`/me/settings`).
///
/// W5 `P1-APP-21` consolidates these into ARB bundles.
class SettingsStrings {
  const SettingsStrings._(this.isMl);

  factory SettingsStrings.of(bool isMl) => SettingsStrings._(isMl);

  final bool isMl;

  String get appBarTitle => isMl ? 'ക്രമീകരണങ്ങൾ' : 'Settings';

  String get sectionLanguage => isMl ? 'ഭാഷയും പ്രദേശവും' : 'Language & Region';
  String get sectionAppearance => isMl ? 'രൂപകൽപ്പനയും ഡാറ്റയും' : 'Appearance & Data';
  String get themeTitle => isMl ? 'തീം' : 'Theme';
  String get themeSystem => isMl ? 'സിസ്റ്റം' : 'System';
  String get themeLight => isMl ? 'ലൈറ്റ്' : 'Light';
  String get themeDark => isMl ? 'ഡാർക്ക്' : 'Dark';

  String get nightMapTitle => isMl ? 'നൈറ്റ് മാപ്പ് മോഡ്' : 'Night Map Mode';
  String get nightMapAuto => isMl ? 'ഓട്ടോ (6 PM–6 AM IST)' : 'Auto (6 PM–6 AM IST)';
  String get nightMapDark => isMl ? 'എപ്പോഴും ഡാർക്ക്' : 'Always Dark';
  String get nightMapMatch => isMl ? 'ആപ്പ് തീം അനുസരിച്ച്' : 'Match App';

  String get lowDataTitle => isMl ? 'ലോ-ഡാറ്റ മോഡ്' : 'Low-Data Mode';
  String get lowDataSubtitle => isMl
      ? '320px ചെറിയ ചിത്രങ്ങൾ മാത്രം ഉപയോഗിക്കുക'
      : 'Use compact 320px images and disable prefetching';

  String get sectionPrivacy => isMl ? 'സ്വകാര്യതയും സുരക്ഷയും' : 'Privacy & Safety';
  String get locationPrecisionTitle =>
      isMl ? 'ഡിഫോൾട്ട് ലൊക്കേഷൻ കൃത്യത' : 'Default Location Precision';
  String get precisionApprox =>
      isMl ? 'ഏകദേശം (250–600m · ശുപാർശ)' : 'Approximate (250–600m · Recommended)';
  String get precisionExact => isMl ? 'കൃത്യമായ സ്ഥലം' : 'Exact pin';
  String get showPhoneTitle => isMl
      ? 'ഡീൽ അംഗീകരിച്ചാൽ ഫോൺ കാണിക്കുക'
      : 'Show phone on approved deals';
  String get blockedUsersTitle => isMl ? 'ബ്ലോക്ക് ചെയ്ത ഉപയോക്താക്കൾ' : 'Blocked Users';
  String get noBlockedUsers =>
      isMl ? 'ആരെയും ബ്ലോക്ക് ചെയ്തിട്ടില്ല.' : 'No blocked users.';
  String get unblock => isMl ? 'അൺബ്ലോക്ക്' : 'Unblock';

  String get sectionNotifications =>
      isMl ? 'നോട്ടിഫിക്കേഷനുകൾ' : 'Notifications & Quiet Hours';
  String get notifNewMatch => isMl ? 'പുതിയ തിരയൽ മാച്ചുകൾ' : 'New saved search matches';
  String get notifPriceDrop => isMl ? 'വില കുറയുമ്പോൾ' : 'Price drops';
  String get notifMessages => isMl ? 'ചാറ്റ് സന്ദേശങ്ങൾ' : 'Chat messages';
  String get notifOffers => isMl ? 'ഓഫറുകളും സന്ദർശനങ്ങളും' : 'Offers & visits';
  String get notifMarketing => isMl ? 'ടിപ്പുകളും അപ്‌ഡേറ്റുകളും' : 'Tips & updates';
  String get quietHoursTitle => isMl
      ? 'നിശബ്ദ സമയം (22:00–07:00 IST · ഘട്ടം 2)'
      : 'Quiet Hours (22:00–07:00 IST · Phase 2)';

  String get sectionLegal =>
      isMl ? 'നിയമപരമായ വിവരങ്ങളും ഗ്രീവൻസും' : 'Legal & Grievance Officer';
  String get prohibitedTitle =>
      isMl ? 'നിരോധിച്ച വസ്തുക്കളുടെ നയം' : 'Prohibited Items Policy';
  String get grievanceTitle =>
      isMl ? 'ഗ്രീവൻസ് ഓഫീസർ (IT Rules 2021)' : 'Grievance Officer (IT Rules 2021)';
  String get viewLegalDetails => isMl ? 'വിവരങ്ങൾ കാണുക' : 'View Legal & Policy';

  String get sectionAccount => isMl ? 'നിങ്ങളുടെ ഡാറ്റയും അക്കൗണ്ടും' : 'Your Data & Account';
  String get exportDataTitle =>
      isMl ? 'എന്റെ ഡാറ്റ എക്സ്പോർട്ട് ചെയ്യുക (DPDP)' : 'Export My Data (DPDP)';
  String get exportQueued => isMl
      ? 'ഡാറ്റ എക്സ്പോർട്ട് അഭ്യർത്ഥിച്ചു (24 മണിക്കൂറിനുള്ളിൽ തയ്യാറാകും).'
      : 'Data export requested (ready within 24 hours).';
  String get exportReady =>
      isMl ? 'ഡാറ്റ എക്സ്പോർട്ട് തയ്യാറാണ്.' : 'Your data export is ready.';
  String get logoutTitle => isMl ? 'ലോഗ് ഔട്ട്' : 'Log Out';
  String get logoutAllDevices =>
      isMl ? 'എല്ലാ ഉപകരണങ്ങളിൽ നിന്നും ലോഗ് ഔട്ട് ചെയ്യുക' : 'Sign out from all devices';
  String get deleteAccountTitle => isMl ? 'അക്കൗണ്ട് ഇല്ലാതാക്കുക' : 'Delete Account';
  String get deleteAccountWarning => isMl
      ? 'സ്ഥിരീകരിക്കാൻ വലിയക്ഷരത്തിൽ DELETE എന്ന് ടൈപ്പ് ചെയ്യുക. ഈ പ്രക്രിയ തിരിച്ചെടുക്കാൻ കഴിയില്ല.'
      : 'Type DELETE in uppercase to confirm permanent erasure. This cannot be undone.';
  String get deletePhraseHint => 'DELETE';
  String get cancel => isMl ? 'റദ്ദാക്കുക' : 'Cancel';
  String get confirmDelete => isMl ? 'സ്ഥിരമായി ഇല്ലാതാക്കുക' : 'Permanently Delete';
  String get activeDealConflictTitle =>
      isMl ? 'സജീവ ഡീലുകൾ ഉണ്ട്' : 'Active deal in progress';
}
