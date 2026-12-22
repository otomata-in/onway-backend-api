/// Bilingual (`en` / `ml`) helper strings for `features/seller/` (`/seller/:id`).
///
/// W5 `P1-APP-21` consolidates these into ARB bundles.
class SellerStrings {
  const SellerStrings._(this.isMl);

  factory SellerStrings.of(bool isMl) => SellerStrings._(isMl);

  final bool isMl;

  String memberSince(String dateLabel) =>
      isMl ? '$dateLabel മുതൽ അംഗം' : 'Member since $dateLabel';
  String get activeTab => isMl ? 'സജീവ പരസ്യങ്ങൾ' : 'Active Listings';
  String get soldTab => isMl ? 'വിറ്റവ' : 'Sold';
  String get soldCountLabel => isMl ? 'വിറ്റവ' : 'Sold';
  String get ratingLabel => isMl ? 'റേറ്റിംഗ്' : 'Rating';
  String get reportSeller => isMl ? 'റിപ്പോർട്ട് ചെയ്യുക' : 'Report Seller';
  String get blockSeller => isMl ? 'ബ്ലോക്ക് ചെയ്യുക' : 'Block Seller';
  String get unblockSeller => isMl ? 'അൺബ്ലോക്ക് ചെയ്യുക' : 'Unblock Seller';
  String get blockedBanner => isMl
      ? 'ഈ വിൽപ്പനക്കാരനെ നിങ്ങൾ ബ്ലോക്ക് ചെയ്തിരിക്കുന്നു.'
      : 'You blocked this seller.';
  String get reportSubmitted =>
      isMl ? 'റിപ്പോർട്ട് സമർപ്പിച്ചു' : 'Report submitted. Thank you.';
  String get unavailableTitle =>
      isMl ? 'ഈ പ്രൊഫൈൽ ലഭ്യമല്ല' : 'This seller profile is unavailable';
  String get noActiveListings => isMl
      ? 'ഈ വിൽപ്പനക്കാരന് ഇപ്പോൾ സജീവ പരസ്യങ്ങളൊന്നുമില്ല.'
      : 'No active listings from this seller right now.';
  String get noSoldListings =>
      isMl ? 'വിറ്റ പരസ്യങ്ങളൊന്നുമില്ല.' : 'No sold listings yet.';
  String get loadMore => isMl ? 'കൂടുതൽ കാണുക' : 'Load more';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';
  String get cancel => isMl ? 'റദ്ദാക്കുക' : 'Cancel';
  String get confirm => isMl ? 'സ്ഥിരീകരിക്കുക' : 'Confirm';
  String get blockConfirmBody => isMl
      ? 'ഇവരുടെ പരസ്യങ്ങൾ നിങ്ങൾക്ക് കാണാൻ കഴിയില്ല.'
      : 'You will no longer see listings from this seller.';
  String get phoneVerified => isMl ? 'ഫോൺ സ്ഥിരീകരിച്ചു' : 'Phone Verified';
  String get emailVerified => isMl ? 'ഇമെയിൽ സ്ഥിരീകരിച്ചു' : 'Email Verified';
  String get idVerified => isMl ? 'ID സ്ഥിരീകരിച്ചു' : 'ID Verified';
}
