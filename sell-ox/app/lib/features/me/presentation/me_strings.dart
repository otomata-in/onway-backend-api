import 'package:sellox/core/api/generated/enums.dart';

/// Bilingual (`en` / `ml`) helper strings for `features/me/` (`P1-APP-17`).
///
/// Consolidated into ARB bundles by W5 `P1-APP-21`.
class MeStrings {
  const MeStrings._(this.isMl);

  factory MeStrings.of(bool isMl) => MeStrings._(isMl);

  final bool isMl;

  // Hub (/me)
  String get hubTitle => isMl ? 'എന്റെ അക്കൗണ്ട്' : 'Me';
  String get guestTitle =>
      isMl ? 'Sell-Ox-ലേക്ക് സ്വാഗതം' : 'Welcome to Sell-Ox';
  String get guestSubtitle => isMl
      ? 'പരസ്യങ്ങൾ നൽകാനും വിലക്കുറവ് അറിയാനും സുരക്ഷിതമായി ചാറ്റ് ചെയ്യാനും സൈൻ ഇൻ ചെയ്യുക.'
      : 'Sign in to post listings, track price drops, and chat safely.';
  String get signInCta =>
      isMl ? 'സൈൻ ഇൻ / അക്കൗണ്ട് തുടങ്ങുക' : 'Sign in / Create Account';
  String get editProfile => isMl ? 'എഡിറ്റ്' : 'Edit';
  String get editProfileTitle =>
      isMl ? 'പ്രൊഫൈൽ അപ്ഡേറ്റ് ചെയ്യുക' : 'Edit Profile';
  String get displayNameLabel => isMl ? 'പേര്' : 'Display Name';
  String get save => isMl ? 'സേവ് ചെയ്യുക' : 'Save';
  String get cancel => isMl ? 'റദ്ദാക്കുക' : 'Cancel';
  String get viewPublicProfile =>
      isMl ? 'വാങ്ങുന്നവർ കാണുന്നതുപോലെ കാണുക' : 'View as buyers see';

  String get phoneVerified => isMl ? 'ഫോൺ' : 'Phone';
  String get emailVerified => isMl ? 'ഇമെയിൽ' : 'Email';
  String get idVerified => isMl ? 'ഐഡി സ്ഥിരീകരിച്ചു' : 'ID Verified';
  String get proBadge => isMl ? 'പ്രോ' : 'Pro';
  String get verifyPhoneNudge => isMl
      ? 'പരസ്യങ്ങൾ പ്രസിദ്ധീകരിക്കാൻ മൊബൈൽ നമ്പർ സ്ഥിരീകരിക്കുക'
      : 'Verify mobile number to publish listings';

  String get statActive => isMl ? 'സജീവം' : 'Active';
  String get statSold => isMl ? 'വിറ്റവ' : 'Sold';
  String get statRating => isMl ? 'റേറ്റിംഗ്' : 'Rating';
  String get statAvgReply => isMl ? 'മറുപടി' : 'Avg Reply';
  String get statViews => isMl ? 'കാഴ്ചകൾ' : 'Views';
  String get statChats => isMl ? 'ചാറ്റുകൾ' : 'Chats';

  String quotaLabel(int used, int limit) => isMl
      ? '$limit-ൽ $used സജീവ പരസ്യങ്ങൾ ഉപയോഗിച്ചു'
      : '$used of $limit active listings used';
  String get quotaFull => isMl
      ? 'സജീവ പരിധി എത്തി — ഒന്ന് വിറ്റതായി രേഖപ്പെടുത്തുക'
      : 'Active limit reached — mark an item sold or upgrade';

  String mcpConnected(int pats, int used, int limit) => isMl
      ? 'MCP സജീവം · $pats PAT · ഇന്ന് $used/$limit'
      : 'MCP Online · $pats PATs · $used/$limit today';
  String get mcpDisconnected => isMl
      ? 'Claude അല്ലെങ്കിൽ Gemini ബന്ധിപ്പിക്കാൻ ടാപ്പ് ചെയ്യുക'
      : 'Tap to connect Claude or Gemini';
  String pendingActions(int count) => isMl
      ? '$count അനുമതി കാത്തിരിക്കുന്നു'
      : '$count pending approval';

  // Quick-grid tiles
  String get tileListings => isMl ? 'എന്റെ പരസ്യങ്ങൾ' : 'My Listings';
  String get tileReferrals =>
      isMl ? 'റഫറൽ & സൗജന്യ ബൂസ്റ്റുകൾ' : 'Refer & Free Boosts';
  String get tileSaved => isMl ? 'സേവ് ചെയ്തവ' : 'Saved';
  String get tileAlerts => isMl ? 'അലേർട്ടുകൾ' : 'Alerts';
  String get tileAi => isMl ? 'AI ബന്ധിപ്പിക്കുക' : 'Connect Your AI';
  String get tileVerification => isMl ? 'സ്ഥിരീകരണം' : 'Verification';
  String get tileNotifications => isMl ? 'അറിയിപ്പുകൾ' : 'Notifications';
  String get tileSettings => isMl ? 'ക്രമീകരണങ്ങൾ' : 'Settings';

  // Referral Hero Banner on /me
  String get referralBannerTitle => isMl
      ? 'സുഹൃത്തുക്കളെ ക്ഷണിക്കൂ, സൗജന്യ പരസ്യ ബൂസ്റ്റുകൾ നേടൂ'
      : 'Refer & Unlock Free Ad Boosts';
  String referralBannerSubtitle(int monthlyLimit, int boostCredits) => isMl
      ? 'പ്രതിമാസ പരിധി: $monthlyLimit പരസ്യങ്ങൾ (ഓരോ സുഹൃത്തിനും +5) · $boostCredits സൗജന്യ 5-ദിവസ ബൂസ്റ്റുകൾ'
      : 'Monthly limit: $monthlyLimit ads (+5 per friend) · $boostCredits free 5-day boosts';

  // My Listings (/me/listings)
  String get myListingsTitle => isMl ? 'എന്റെ പരസ്യങ്ങൾ' : 'My Listings';
  String get newListing => isMl ? 'പുതിയ പരസ്യം' : 'New Listing';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';
  String get loadError => isMl
      ? 'പരസ്യങ്ങൾ ലോഡ് ചെയ്യാനായില്ല'
      : 'Could not load listings';
  String get actionFailed =>
      isMl ? 'പ്രവർത്തനം പൂർത്തിയാക്കാനായില്ല' : 'Action failed. Please retry.';

  String statusLabel(ListingStatus status) => switch (status) {
        ListingStatus.active => isMl ? 'സജീവം' : 'Active',
        ListingStatus.draft => isMl ? 'ഡ്രാഫ്റ്റ്' : 'Draft',
        ListingStatus.pendingReview => isMl ? 'പരിശോധനയിൽ' : 'Pending Review',
        ListingStatus.paused => isMl ? 'താൽക്കാലികമായി നിർത്തി' : 'Paused',
        ListingStatus.reserved => isMl ? 'റിസർവ് ചെയ്തു' : 'Reserved',
        ListingStatus.sold => isMl ? 'വിറ്റു' : 'Sold',
        ListingStatus.expired => isMl ? 'കാലഹരണപ്പെട്ടു' : 'Expired',
        ListingStatus.removed => isMl ? 'നീക്കം ചെയ്തു' : 'Removed',
        ListingStatus.rejected => isMl ? 'നിരസിച്ചു' : 'Rejected',
        ListingStatus.unknown => isMl ? 'അറിയാത്തത്' : 'Unknown',
      };

  String emptyTabTitle(ListingStatus status) => switch (status) {
        ListingStatus.active =>
          isMl ? 'സജീവ പരസ്യങ്ങളൊന്നുമില്ല' : 'No active listings yet',
        ListingStatus.draft =>
          isMl ? 'ഡ്രാഫ്റ്റുകളൊന്നുമില്ല' : 'No drafts saved',
        ListingStatus.pendingReview =>
          isMl ? 'പരിശോധനയിലുള്ളവയൊന്നുമില്ല' : 'Nothing under review',
        ListingStatus.paused =>
          isMl ? 'നിർത്തിവെച്ചവയൊന്നുമില്ല' : 'No paused listings',
        ListingStatus.reserved =>
          isMl ? 'റിസർവ് ചെയ്തവയൊന്നുമില്ല' : 'No reserved listings',
        ListingStatus.sold =>
          isMl ? 'വിറ്റ ഇനങ്ങൾ ഇവിടെ കാണാം' : 'Items you mark sold appear here',
        ListingStatus.expired =>
          isMl ? 'കാലഹരണപ്പെട്ടവയൊന്നുമില്ല' : 'No expired listings',
        _ => isMl ? 'പരസ്യങ്ങളൊന്നുമില്ല' : 'No listings found',
      };

  String expiresInDays(int days) => isMl
      ? '$days ദിവസത്തിനുള്ളിൽ കാലഹരണപ്പെടും'
      : 'Expires in ${days}d';

  // Quick actions
  String get actionEdit => isMl ? 'എഡിറ്റ്' : 'Edit';
  String get actionPublish => isMl ? 'പ്രസിദ്ധീകരിക്കുക' : 'Publish';
  String get actionPause => isMl ? 'നിർത്തുക' : 'Pause';
  String get actionResume => isMl ? 'തുടരുക' : 'Resume';
  String get actionReserve => isMl ? 'റിസർവ് ചെയ്യുക' : 'Reserve';
  String get actionMarkSold => isMl ? 'വിറ്റതായി രേഖപ്പെടുത്തുക' : 'Mark Sold';
  String get actionRenew => isMl ? 'പുതുക്കുക' : 'Renew';
  String get actionRelist => isMl ? 'വീണ്ടും ലിസ്റ്റ് ചെയ്യുക' : 'Relist';
  String get actionReleaseReservation =>
      isMl ? 'റിസർവേഷൻ ഒഴിവാക്കുക' : 'Release reservation';
  String get actionDuplicate => isMl ? 'പകർപ്പെടുക്കുക' : 'Duplicate';
  String get actionDelete => isMl ? 'ഇല്ലാതാക്കുക' : 'Delete';

  // Mark Sold sheet
  String get markSoldTitle =>
      isMl ? 'വിറ്റതായി രേഖപ്പെടുത്തുക' : 'Mark Listing as Sold';
  String get soldOutsideOption =>
      isMl ? 'Sell-Ox-ന് പുറത്ത് വിറ്റു' : 'Sold outside Sell-Ox';
  String get soldPriceLabel =>
      isMl ? 'വിറ്റ വില (₹, നിർബന്ധമല്ല)' : 'Sold price (₹, optional)';
  String get confirmMarkSold => isMl ? 'സ്ഥിരീകരിക്കുക' : 'Confirm Sold';

  // Delete dialog
  String get deleteTitle =>
      isMl ? 'പരസ്യം ഇല്ലാതാക്കണോ?' : 'Delete this listing?';
  String get deleteMessage => isMl
      ? 'ഇത് വാങ്ങുന്നവർക്ക് കാണാൻ കഴിയില്ല.'
      : 'This listing will be removed from search and map.';
}
