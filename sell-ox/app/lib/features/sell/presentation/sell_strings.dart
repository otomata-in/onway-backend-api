/// Bilingual (`en` / `ml`) helper strings for `features/sell/` (`P1-APP-15`).
///
/// W5 `P1-APP-21` consolidates these into ARB bundles.
class SellStrings {
  const SellStrings._(this.isMl);

  factory SellStrings.of(bool isMl) => SellStrings._(isMl);

  final bool isMl;

  String get title => isMl ? 'പരസ്യം നൽകുക' : 'Sell an Item';
  String editTitle(String code) => isMl ? 'തിരുത്തുക $code' : 'Edit $code';

  // Step names
  List<String> get stepLabels => isMl
      ? const <String>['ഫോട്ടോകൾ', 'വിവരങ്ങൾ', 'സ്ഥലം', 'വില', 'പരിശോധന']
      : const <String>['Photos', 'Specs', 'Location', 'Price', 'Review'];

  // Phone verification gate
  String get phoneGateTitle =>
      isMl ? 'ഫോൺ നമ്പർ സ്ഥിരീകരിക്കുക' : 'Verify your phone first';
  String get phoneGateSubtitle => isMl
      ? 'സുരക്ഷിത വിൽപ്പനയ്ക്ക് പരസ്യം പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പ് ഫോൺ OTP സ്ഥിരീകരണം ആവശ്യമാണ്.'
      : 'To keep Sell-Ox safe, phone OTP verification is required before creating a listing.';
  String get verifyNow => isMl ? 'ഇപ്പോൾ സ്ഥിരീകരിക്കുക' : 'Verify phone now';

  // Mode picker
  String get pickModeTitle => isMl ? 'വിഭാഗം തിരഞ്ഞെടുക്കുക' : 'Choose a category mode';
  String get pickCategoryTitle => isMl ? 'ഉപവിഭാഗം തിരഞ്ഞെടുക്കുക' : 'Select category';

  // Photos step
  String get addFromCamera => isMl ? 'ക്യാമറ' : 'Camera';
  String get addFromGallery => isMl ? 'ഗാലറി' : 'Gallery';
  String get coverBadge => isMl ? 'കവർ' : 'Cover';
  String get inAppBadge => isMl ? 'ആപ്പ് ക്യാമറ' : 'In-app';
  String get processingBadge => isMl ? 'പ്രോസസ്സിംഗ്...' : 'Processing...';
  String get failedBadge => isMl ? 'പരാജയപ്പെട്ടു' : 'Failed';
  String get waitingForCategory => isMl
      ? 'വിഭാഗം തിരഞ്ഞെടുത്താൽ അപ്‌ലോഡ് ചെയ്യും'
      : 'Uploads after you choose a category';
  String get waitingToUpload =>
      isMl ? 'അപ്‌ലോഡിനായി കാത്തിരിക്കുന്നു' : 'Waiting to upload';
  String get retryUpload => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry upload';
  String get photosInProgress => isMl
      ? 'ഫോട്ടോകൾ തയ്യാറാകുന്നു. തയ്യാറായാൽ പ്രസിദ്ധീകരിക്കാം.'
      : 'Your photos are still being prepared. You can publish once they are ready.';
  String get photoHint => isMl
      ? 'കുറഞ്ഞത് 1 ഫോട്ടോ ചേർക്കുക (പരമാവധി 15). ക്രമം മാറ്റാൻ വലിച്ചിടുക.'
      : 'Add at least 1 photo (max 15). Drag tiles to reorder cover photo.';
  String get cannotDeleteLastActivePhoto => isMl
      ? 'സജീവമായ പരസ്യത്തിലെ അവസാന ഫോട്ടോ നീക്കം ചെയ്യാനാവില്ല.'
      : 'Cannot delete the final photo of an active listing.';

  // Specs step
  String get listingTypeLabel => isMl ? 'പരസ്യത്തിന്റെ തരം' : 'Listing type';
  String get typeSale => isMl ? 'വിൽപ്പന' : 'Sale';
  String get typeRent => isMl ? 'വാടക' : 'Rent';
  String get typeGiveaway => isMl ? 'സൗജന്യം' : 'Giveaway';
  String get conditionLabel => isMl ? 'നിലവാരം' : 'Condition';
  String get titleLabel => isMl ? 'തലക്കെട്ട് *' : 'Title *';
  String get titleHint => isMl ? 'ഉദാ: Honda Activa 6G 2022' : 'e.g. Honda Activa 6G 2022';
  String get descriptionLabel => isMl ? 'വിവരണം' : 'Description';
  String get descriptionHint => isMl
      ? 'പ്രധാന സവിശേഷതകൾ, പഴക്കം, കേടുപാടുകൾ എന്നിവ എഴുതുക.'
      : 'Include key details, age, and any defects.';

  // Location & Boundary step
  String get localitySearchHint =>
      isMl ? 'സ്ഥലം തിരയുക (ഉദാ: തൃശ്ശൂർ, കൊച്ചി, ബെംഗളൂരു)' : 'Search locality across India';
  String get useGps => isMl ? 'GPS ഉപയോഗിക്കുക' : 'Use GPS';
  String get outsideServiceArea => isMl
      ? 'Sell-Ox ഇന്ത്യയിലുടനീളം ലഭ്യമാണ്. ഇന്ത്യയ്ക്കുള്ളിലെ സാധുവായ സ്ഥാനം തിരഞ്ഞെടുക്കുക.'
      : 'Please select a valid location within India. You can still save as draft.';
  String get privacyLabel => isMl ? 'ലൊക്കേഷൻ സ്വകാര്യത' : 'Location privacy';
  String get precisionApproximate => isMl ? 'ഏകദേശം (250–600m)' : 'Approximate (250–600m)';
  String get precisionApproximateDesc => isMl
      ? 'ശുപാർശ ചെയ്യുന്നത്. കൃത്യമായ പിൻ പൊതുജനങ്ങളിൽ നിന്ന് മറയ്ക്കും.'
      : 'Recommended. Fuzzes exact pin by 250–600m and hides plot boundary.';
  String get precisionExact => isMl ? 'കൃത്യമായ സ്ഥലം' : 'Exact location';
  String get precisionExactWarning => isMl
      ? 'മുന്നറിയിപ്പ്: കൃത്യമായ കോർഡിനേറ്റുകളും പ്ലോട്ട് അതിരും എല്ലാവർക്കും കാണാനാകും.'
      : 'Warning: your exact pin and plot boundary will be visible publicly.';
  String get boundaryTitle => isMl ? 'പ്ലോട്ട് അതിര് വരയ്ക്കുക' : 'Plot boundary drawer';
  String get boundaryHint => isMl
      ? 'ഭൂപടത്തിൽ മൂലകൾ ടാപ്പ് ചെയ്ത് അതിര് അടയാളപ്പെടുത്തുക (കുറഞ്ഞത് 3 പോയിന്റുകൾ).'
      : 'Tap corners on the map to outline the plot (min 3 vertices).';
  String get boundarySelfIntersectError => isMl
      ? 'അതിര് വരകൾ പരസ്പരം മുറിച്ചുകടക്കരുത്.'
      : 'Boundary lines cannot cross each other.';
  String get boundaryApproxWarning => isMl
      ? 'ലൊക്കേഷൻ കൃത്യത "കൃത്യമായ സ്ഥലം" ആക്കിയാൽ മാത്രമേ അതിര് പൊതുവായി കാണിക്കൂ.'
      : 'Plot boundaries are hidden publicly unless location precision is set to Exact.';
  String get undo => isMl ? 'പഴയതുപോലെ' : 'Undo';
  String get clear => isMl ? 'മായ്ക്കുക' : 'Clear';
  String get applyArea => isMl ? 'വിസ്തീർണ്ണം ചേർക്കുക' : 'Apply area to listing';

  // Price step
  String get priceLabel => isMl ? 'വില (₹ INR) *' : 'Price (₹ INR) *';
  String get itemPriceLabel =>
      isMl ? 'ഇനത്തിന്റെ വില (₹)' : 'Item Price (₹ INR)';
  String get itemPriceHelper =>
      isMl ? 'ഇനത്തിന്റെ മുഴുവൻ വില' : 'Full price for the item';
  String get monthlyRentLabel =>
      isMl ? 'മാസ വാടക (₹ / മാസം)' : 'Monthly Rent (₹ / month)';
  String get totalPlotPriceLabel =>
      isMl ? 'മൊത്തം പ്ലോട്ട് വില (₹)' : 'Total Plot Price (₹)';
  String get totalLotPriceLabel =>
      isMl ? 'മൊത്തം ലോട്ട് വില (₹)' : 'Total Lot Price (₹)';
  String get totalPropertyPriceLabel =>
      isMl ? 'മൊത്തം വസ്തുവിന്റെ വില (₹)' : 'Total Property Price (₹)';
  String get totalPriceSegment => isMl ? 'ആകെ വില' : 'Total Price';
  String pricePerUnitLabel(String unitTitle) =>
      isMl ? 'ഒരു $unitTitle വില (₹)' : 'Price per $unitTitle (₹)';
  String get plotAreaInlineLabel =>
      isMl ? 'പ്ലോട്ട് വിസ്തീർണ്ണം' : 'Plot Area';
  String get lotQuantityInlineLabel =>
      isMl ? 'ലോട്ട് അളവ് / എണ്ണം' : 'Lot Quantity';
  String get unitInlineLabel => isMl ? 'യൂണിറ്റ്' : 'Unit';
  String useDrawnPlotAreaChip(String centsText) => isMl
      ? 'വരച്ച പ്ലോട്ട് വിസ്തീർണ്ണം ഉപയോഗിക്കുക ($centsText സെന്റ്)'
      : 'Use drawn plot area ($centsText cents)';
  String enterPlotAreaPrompt(String unitPlural) => isMl
      ? 'ആകെ വില കണക്കാക്കാൻ മുകളിൽ പ്ലോട്ട് വിസ്തീർണ്ണം നൽകുക.'
      : 'Enter plot area in $unitPlural above to calculate total listing price.';
  String get enterLotQtyPrompt => isMl
      ? 'ആകെ വില കണക്കാക്കാൻ മുകളിൽ അളവ് നൽകുക (2+).'
      : 'Enter lot quantity (2+) above to calculate total listing price.';
  String get perUnitRateHeading =>
      isMl ? 'യൂണിറ്റ് നിരക്ക്' : 'Per-Unit Rate';
  String get totalListingPriceHeading =>
      isMl ? 'ആകെ വില' : 'Total Price';
  String get freeGiveawayNote => isMl
      ? 'സൗജന്യ പരസ്യത്തിന്റെ വില ₹0 ആയി ലോക്ക് ചെയ്തിരിക്കുന്നു.'
      : 'Giveaway listings are locked to ₹0 (Free).';
  String get missingZeroWarning => isMl
      ? 'ഈ വില ശരാശരിയേക്കാൾ വളരെ കുറവാണ്. ഒരു പൂജ്യം വിട്ടുപോയോ എന്ന് പരിശോധിക്കുക.'
      : 'This price looks much lower than similar listings. Did you miss a zero?';
  String get negotiableLabel => isMl ? 'വിലയിൽ മാറ്റം വരുത്താം' : 'Price negotiable';
  String get exchangeLabel => isMl ? 'എക്സ്ചേഞ്ചിന് തയ്യാർ' : 'Open to exchange';

  // Review step
  String get reviewTitle => isMl ? 'പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പ് പരിശോധിക്കുക' : 'Ready to publish?';
  String get checkPhotos => isMl ? 'കുറഞ്ഞത് 1 ഫോട്ടോ' : 'At least 1 ready photo';
  String get checkCategory => isMl ? 'വിഭാഗം തിരഞ്ഞെടുത്തു' : 'Category selected';
  String get checkTitle => isMl ? 'തലക്കെട്ട് (5+ അക്ഷരങ്ങൾ)' : 'Title (5+ characters)';
  String get checkPrice => isMl ? 'സാധുവായ വില' : 'Valid integer INR price';
  String get checkArea => isMl ? 'സ്ഥലം തിരഞ്ഞെടുത്തു' : 'Valid location pin';
  String get checkBoundary => isMl ? 'സാധുവായ അതിര് (മുറിച്ചുകടക്കുന്നില്ല)' : 'Valid boundary polygon';
  String get offlineSavedHint => isMl
      ? 'ഡ്രാഫ്റ്റ് ഫോണിൽ സേവ് ചെയ്തു — ഓൺലൈനിൽ സിങ്ക് ചെയ്യും.'
      : 'Draft saved locally — will sync when online.';
  String get connectToPublish =>
      isMl ? 'പ്രസിദ്ധീകരിക്കാൻ ഇന്റർനെറ്റിലേക്ക് കണക്റ്റ് ചെയ്യുക' : 'Connect to internet to publish';

  // Actions
  String get back => isMl ? 'തിരികെ' : 'Back';
  String get next => isMl ? 'അടുത്തത്' : 'Next';
  String get saveDraft => isMl ? 'ഡ്രാഫ്റ്റ് സേവ് ചെയ്യുക' : 'Save Draft';
  String get publish => isMl ? 'പ്രസിദ്ധീകരിക്കുക' : 'Publish Listing';
  String get saveChanges => isMl ? 'മാറ്റങ്ങൾ സേവ് ചെയ്യുക' : 'Save Changes';
  String get discardDraft => isMl ? 'ഡ്രാഫ്റ്റ് ഉപേക്ഷിക്കുക' : 'Discard Draft';
  String get saveAndExit => isMl ? 'സേവ് ചെയ്ത് പുറത്തിറങ്ങുക' : 'Save Draft & Exit';
  String get exitConfirmTitle =>
      isMl ? 'ഡ്രാഫ്റ്റ് സേവ് ചെയ്യണോ?' : 'Save your draft before leaving?';

  // Celebration
  String get publishedTitle => isMl ? 'പരസ്യം സജീവമായി!' : 'Listing is live!';
  String get pendingReviewTitle =>
      isMl ? 'പരസ്യം പരിശോധനയിലാണ്' : 'Listing submitted for review';
  String get done => isMl ? 'പൂർത്തിയായി' : 'Done';
}

