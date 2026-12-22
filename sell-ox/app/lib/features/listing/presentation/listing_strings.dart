/// Bilingual (`en` / `ml`) helper strings for `features/listing/` (`/listing/:id`).
///
/// W5 `P1-APP-21` consolidates these into ARB bundles.
class ListingStrings {
  const ListingStrings._(this.isMl);

  factory ListingStrings.of(bool isMl) => ListingStrings._(isMl);

  final bool isMl;

  String get takenInAppBadge =>
      isMl ? 'Sell-Ox-ൽ എടുത്ത ചിത്രം' : 'Taken in Sell-Ox';
  String get negotiable => isMl ? 'ചർച്ച ചെയ്യാം' : 'Negotiable';
  String get openToExchange => isMl ? 'കൈമാറ്റത്തിന് തയ്യാറാണ്' : 'Open to Exchange';
  String get soldBanner => isMl
      ? 'ഈ ഇനം വിറ്റുപോയി. സമാനമായ പരസ്യങ്ങൾ താഴെ കാണുക.'
      : 'This item has been sold. Check similar listings below.';
  String get reservedBanner =>
      isMl ? 'ഈ ഇനം റിസർവ് ചെയ്തിരിക്കുകയാണ്.' : 'This listing is currently reserved.';
  String get unavailableTitle =>
      isMl ? 'ഈ പരസ്യം ഇപ്പോൾ ലഭ്യമല്ല' : 'This listing is no longer available';
  String get browseNearby => isMl ? 'സമീപമുള്ളവ കാണുക' : 'Browse Nearby';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';

  String get approxLocationCaption => isMl
      ? 'സുരക്ഷയ്ക്കായി ഏകദേശ സ്ഥലം മാത്രം കാണിക്കുന്നു'
      : 'Approximate area — exact address hidden for seller safety';
  String get plotBoundaryCaption =>
      isMl ? 'സ്ഥലത്തിന്റെ അതിരുകൾ' : 'Plot boundary outline';
  String get specificationsTitle => isMl ? 'വിവരങ്ങൾ' : 'Specifications';
  String get descriptionTitle => isMl ? 'വിവരണം' : 'Description';
  String get similarListingsTitle =>
      isMl ? 'സമാനമായ പരസ്യങ്ങൾ' : 'Similar Listings';
  String get sellerCardTitle => isMl ? 'വിൽപ്പനക്കാരൻ' : 'Seller';
  String get viewProfile => isMl ? 'പ്രൊഫൈൽ കാണുക' : 'View Profile';
  String get chatWithSeller =>
      isMl ? 'വിൽപ്പനക്കാരനുമായി ചാറ്റ് ചെയ്യുക' : 'Chat with Seller';
  String get save => isMl ? 'സേവ് ചെയ്യുക' : 'Save';
  String get saved => isMl ? 'സേവ് ചെയ്തു' : 'Saved';
  String get report => isMl ? 'റിപ്പോർട്ട് ചെയ്യുക' : 'Report Listing';
  String get reportSubmitted =>
      isMl ? 'റിപ്പോർട്ട് സമർപ്പിച്ചു' : 'Report submitted. Thank you.';
  String get cancel => isMl ? 'റദ്ദാക്കുക' : 'Cancel';
  String get submit => isMl ? 'സമർപ്പിക്കുക' : 'Submit';
  String get detailsOptional =>
      isMl ? 'കൂടുതൽ വിവരങ്ങൾ (ഐച്ഛികം)' : 'Additional details (optional)';

  // Mode-specific blocks
  String get areaConverterTitle =>
      isMl ? 'സ്ഥല അളവ് കണക്കാക്കൽ' : 'Area & Unit Rate';
  String get emiEstimatorTitle =>
      isMl ? 'EMI കണക്കാക്കൽ (ഏകദേശം)' : 'Estimated EMI Calculator';
  String get emiMonthlyLabel => isMl ? 'മാസ EMI' : 'Monthly EMI';
  String get downPaymentLabel => isMl ? 'ഡൗൺ പേയ്മെന്റ്' : 'Down payment';
  String get interestRateLabel => isMl ? 'പലിശ നിരക്ക്' : 'Interest rate';
  String get tenureLabel => isMl ? 'കാലാവധി' : 'Tenure';
  String get gadgetCalloutsTitle =>
      isMl ? 'പ്രധാന പരിശോധനാ വിവരങ്ങൾ' : 'Key Spec Highlights';
  String get batteryHealth => isMl ? 'ബാറ്ററി ആരോഗ്യം' : 'Battery Health';
  String get billAvailable => isMl ? 'ബിൽ ലഭ്യമാണ്' : 'Original Bill';
  String get boxAvailable => isMl ? 'ബോക്സ് ലഭ്യമാണ്' : 'Original Box';
  String get warrantyLabel => isMl ? 'വാറണ്ടി' : 'Warranty';
  String get pickupSizeLabel => isMl ? 'പിക്കപ്പ് സൈസ്' : 'Pickup Size';

  String get reasonScam => isMl ? 'തട്ടിപ്പ് സംശയം' : 'Scam / Fraud';
  String get reasonMisleading => isMl ? 'തെറ്റിദ്ധരിപ്പിക്കുന്ന വിവരം' : 'Misleading details';
  String get reasonOffensive => isMl ? 'അനുചിതമായ ഉള്ളടക്കം' : 'Offensive content';
  String get reasonOther => isMl ? 'മറ്റുള്ളവ' : 'Other';
}
