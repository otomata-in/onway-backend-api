/// Bilingual (`en` / `ml`) helper strings for `features/verification/` (`/me/verification`).
///
/// W5 `P1-APP-21` consolidates these into ARB bundles.
class VerificationStrings {
  const VerificationStrings._(this.isMl);

  factory VerificationStrings.of(bool isMl) => VerificationStrings._(isMl);

  final bool isMl;

  String get appBarTitle =>
      isMl ? 'വെരിഫിക്കേഷൻ & ട്രസ്റ്റ്' : 'Verification & Trust';
  String get requiredForSellBanner => isMl
      ? 'ലിസ്റ്റിംഗുകൾ പ്രസിദ്ധീകരിക്കാനും ചാറ്റ് തുടങ്ങാനും ഒറ്റത്തവണ മൊബൈൽ നമ്പർ സ്ഥിരീകരിക്കുക.'
      : 'Verify your mobile number once to publish listings and start chats.';
  String get trustScoreTitle => isMl ? 'ട്രസ്റ്റ് സ്കോർ' : 'Trust Score';
  String trustScoreValue(int score) => '$score / 100';
  String get unlockedTitle =>
      isMl ? 'ലഭ്യമായ സൗകര്യങ്ങൾ' : 'Unlocked Privileges';
  String get unlockedPhone => isMl
      ? '20 ലിസ്റ്റിംഗുകൾ · ചാറ്റുകൾ · Read-only MCP PAT'
      : 'Publish 20 listings · Start chats · Mint read-only PATs';
  String get unlockedBasic => isMl
      ? 'പരസ്യങ്ങൾ കാണാം · സേവ് ചെയ്യാം (വില്പനയ്ക്ക് ഫോൺ സ്ഥിരീകരിക്കുക)'
      : 'Browse & save items (verify phone to sell & chat)';

  String get phoneTitle => isMl ? 'മൊബൈൽ നമ്പർ' : 'Mobile Number';
  String get phoneSubtitle => isMl
      ? 'Google വഴി സൈൻ-ഇൻ ചെയ്ത അക്കൗണ്ടുകൾക്ക് OTP ലിങ്കിംഗ്'
      : 'Required for selling & messaging (OTP link for Google users)';
  String get verifyPhoneCta =>
      isMl ? 'ഫോൺ സ്ഥിരീകരിക്കുക' : 'Verify Phone';

  String get emailTitle => isMl ? 'ഇമെയിൽ വിലാസം' : 'Email Address';
  String get emailSubtitle =>
      isMl ? '+5 ട്രസ്റ്റ് സ്കോർ & റിക്കവറി' : '+5 trust score & account recovery';
  String get verifyEmailCta =>
      isMl ? 'OTP വഴി സ്ഥിരീകരിക്കുക' : 'Verify Email via OTP';

  String get govtIdTitle => isMl ? 'സർക്കാർ തിരിച്ചറിയൽ രേഖ' : 'Government ID (KYC)';
  String get govtIdSubtitle => isMl
      ? 'DigiLocker / DL / പാസ്‌പോർട്ട് (+20 ട്രസ്റ്റ് സ്കോർ). അസംസ്കൃത രേഖകൾ സൂക്ഷിക്കില്ല.'
      : 'DigiLocker / DL / Passport (+20 trust score). Raw IDs are never stored.';

  String get dealerGstTitle => isMl ? 'ഡീലർ GST' : 'Dealer GST';
  String get dealerGstSubtitle => isMl
      ? 'Pro സ്റ്റോർഫ്രണ്ട് & 200 ലിസ്റ്റിംഗ് പരിധി'
      : 'Pro storefront badge & 200 active listing limit';

  String get phase3ComingSoon =>
      isMl ? 'ഘട്ടം 3-ൽ വരുന്നു' : 'Coming in Phase 3';
  String get statusVerified => isMl ? 'സ്ഥിരീകരിച്ചു' : 'Verified';
  String get statusPending => isMl ? 'പുരോഗമിക്കുന്നു' : 'Pending';
  String get statusRejected => isMl ? 'നിരസിച്ചു' : 'Rejected';
  String get statusUnverified => isMl ? 'സ്ഥിരീകരിച്ചിട്ടില്ല' : 'Not verified';

  String get sendOtp => isMl ? 'OTP അയയ്ക്കുക' : 'Send OTP';
  String get verifyOtp => isMl ? 'സ്ഥിരീകരിക്കുക' : 'Verify Code';
  String get otpHint => isMl ? '6-അക്ക OTP' : '6-digit OTP';
  String get phoneHint => '+919876543210';
  String get emailHint => 'name@example.com';
  String resendIn(int sec) => isMl ? '${sec}s-ൽ വീണ്ടും അയയ്ക്കാം' : 'Resend in ${sec}s';
  String get resend => isMl ? 'OTP വീണ്ടും അയയ്ക്കുക' : 'Resend OTP';
  String get emailVerifiedSuccess =>
      isMl ? 'ഇമെയിൽ വിജയകരമായി സ്ഥിരീകരിച്ചു!' : 'Email verified successfully!';
  String get phoneVerifiedSuccess =>
      isMl ? 'മൊബൈൽ നമ്പർ വിജയകരമായി സ്ഥിരീകരിച്ചു!' : 'Phone number verified!';
  String remainingAttempts(int n) =>
      isMl ? '$n ശ്രമങ്ങൾ ബാക്കിയുണ്ട്' : '$n attempts remaining';
}
