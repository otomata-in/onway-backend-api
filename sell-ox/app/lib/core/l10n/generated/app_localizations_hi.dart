// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Hindi (`hi`).
class AppLocalizationsHi extends AppLocalizations {
  AppLocalizationsHi([String locale = 'hi']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'Hyperlocal map-first marketplace';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'खोजें';

  @override
  String get navBrowse => 'ब्राउज़';

  @override
  String get navSell => 'बेचें';

  @override
  String get navDeals => 'डील्स';

  @override
  String get navMe => 'मैं';

  @override
  String get modeAll => 'सभी आइटम';

  @override
  String get modeRealEstate => 'रियल एस्टेट';

  @override
  String get modeMotors => 'वाहन';

  @override
  String get modeGadgets => 'मोबाइल और गैजेट्स';

  @override
  String get modeAppliances => 'घरेलू उपकरण';

  @override
  String get modeFurniture => 'फ़र्नीचर और घर';

  @override
  String get modeFashion => 'फ़ैशन और लाइफस्टाइल';

  @override
  String get modeHobbies => 'शौक, किताबें और खेल';

  @override
  String get modePets => 'पालतू पशु और सामान';

  @override
  String get modeCommercial => 'वाणिज्यिक और औद्योगिक';

  @override
  String get modeFree => 'मुफ़्त और गिवअवे';

  @override
  String get actionRetry => 'पुनः प्रयास करें';

  @override
  String get actionCancel => 'रद्द करें';

  @override
  String get actionConfirm => 'पुष्टि करें';

  @override
  String get actionSave => 'सहेजें';

  @override
  String get actionApply => 'लागू करें';

  @override
  String get actionReset => 'सब रीसेट करें';

  @override
  String get actionClose => 'बंद करें';

  @override
  String get actionBack => 'पीछे';

  @override
  String get actionNext => 'आगे';

  @override
  String get actionContinue => 'जारी रखें';

  @override
  String get actionSearch => 'खोजें';

  @override
  String get actionFilter => 'फ़िल्टर';

  @override
  String get actionSort => 'क्रमबद्ध करें';

  @override
  String get actionShare => 'शेयर करें';

  @override
  String get actionReport => 'रिपोर्ट करें';

  @override
  String get actionApprove => 'स्वीकृत करें';

  @override
  String get actionReject => 'अस्वीकृत करें';

  @override
  String get actionListView => 'सूची दृश्य';

  @override
  String get actionMapView => 'मैप दृश्य';

  @override
  String get searchPlaceholder =>
      'Search \'activa kazhakootam\' or \'വീട് കഴക്കൂട്ടം\'';

  @override
  String get searchThisArea => 'इस क्षेत्र में खोजें';

  @override
  String get verdictGreatDeal => 'शानदार डील';

  @override
  String get verdictFairPrice => 'उचित दाम';

  @override
  String get verdictAboveMarket => 'बाज़ार से अधिक';

  @override
  String get verdictOverpriced => 'ज़्यादा महंगा';

  @override
  String get verdictUnknown => 'कोई अनुमान नहीं';

  @override
  String get badgePromoted => 'प्रमोटेड';

  @override
  String get badgeVerified => 'सत्यापित';

  @override
  String get badgeTakenInApp => 'Sell-Ox में ली गई फ़ोटो';

  @override
  String get badgeNegotiable => 'मोलभाव संभव';

  @override
  String get priceFree => 'मुफ़्त';

  @override
  String get pricePerMonthSuffix => '/माह';

  @override
  String get pricePerCentSuffix => '/सेंट';

  @override
  String get pricePerSqftSuffix => '/वर्ग फ़ुट';

  @override
  String get pricePerAcreSuffix => '/एकड़';

  @override
  String distanceMeters(int meters) {
    return '$meters m';
  }

  @override
  String distanceKilometers(String km) {
    return '$km km';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km km radius';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'Approximate area (~$meters m)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count listings in view',
      one: '1 listing in view',
      zero: 'No listings in view',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'Just now';

  @override
  String timeMinutesAgo(int minutes) {
    return '${minutes}m ago';
  }

  @override
  String timeHoursAgo(int hours) {
    return '${hours}h ago';
  }

  @override
  String timeDaysAgo(int days) {
    return '${days}d ago';
  }

  @override
  String get statusOfflineBanner =>
      'आप ऑफ़लाइन हैं। सहेजी गई लिस्टिंग दिखाई जा रही हैं।';

  @override
  String get errorGeneric => 'कुछ गलत हो गया। कृपया फिर से प्रयास करें।';

  @override
  String get errorNetwork =>
      'कनेक्ट नहीं हो पा रहा है। अपना इंटरनेट कनेक्शन जांचें।';

  @override
  String get errorUnauthorized => 'जारी रखने के लिए कृपया साइन इन करें।';

  @override
  String get errorNotFound => 'मांगा गया आइटम नहीं मिल सका।';

  @override
  String get errorRateLimited =>
      'बहुत अधिक अनुरोध। कृपया थोड़ी देर प्रतीक्षा करें।';

  @override
  String get splashContinueOffline => 'Continue Offline';

  @override
  String get splashContinueAsGuest => 'Continue as Guest';

  @override
  String get splashTakingLonger => 'Taking longer than usual to connect';

  @override
  String get forceUpdateTitle => 'Update required';

  @override
  String get forceUpdateBody =>
      'A newer version of Sell-Ox is required to keep using the marketplace safely.';

  @override
  String get forceUpdateButton => 'Update App';

  @override
  String get suspendedTitle => 'Account suspended';

  @override
  String get suspendedBody =>
      'Your account has been temporarily suspended. Contact our Grievance Officer if you believe this is a mistake.';

  @override
  String get suspendedContactGrievance => 'Contact Grievance Officer';

  @override
  String get suspendedBackToGuest => 'Browse as Guest';

  @override
  String get onboardingSkip => 'Skip';

  @override
  String get onboardingLanguageTitle => 'Choose your language';

  @override
  String get onboardingLanguageSubtitle =>
      'You can change this anytime in Settings.';

  @override
  String get onboardingLocationTitle => 'Find listings near you';

  @override
  String get onboardingLocationSubtitle =>
      'Foreground-only location shows listings within 5–15 km around you. Never tracked in the background.';

  @override
  String get onboardingAllowLocation => 'Allow Location';

  @override
  String get onboardingUseDefaultArea => 'Use Default City (Bengaluru)';

  @override
  String get onboardingLocalitySearchHint =>
      'Search city or area (e.g. Bengaluru, Kochi)';

  @override
  String get onboardingLocationDenied =>
      'Location permission not granted. Pick your city below or continue with default area.';

  @override
  String get onboardingLocationOpenSettings => 'Open App Settings';

  @override
  String get onboardingLocationOffline => 'Offline — quick Kerala areas shown';

  @override
  String get onboardingLocationEmpty =>
      'No matching area found. Try \'Bengaluru\', \'Mumbai\', or \'Kochi\'.';

  @override
  String get onboardingModesTitle => 'What are you looking for today?';

  @override
  String get onboardingModesSubtitle =>
      'Pick one or more categories to personalize your home screen.';

  @override
  String get onboardingAiTitle => 'Connect your AI assistant';

  @override
  String get onboardingAiSubtitle =>
      'Search listings, compare prices, and get alerts from Claude, Gemini, ChatGPT, or Cursor via MCP.';

  @override
  String get onboardingSignInConnectAi => 'Sign in & Connect AI';

  @override
  String get onboardingStartExploring => 'Start Exploring';

  @override
  String get authSignInTitle => 'Sell-Ox में साइन इन करें';

  @override
  String get authSignInSubtitle =>
      'जारी रखने के लिए अपने फ़ोन नंबर या Google से सत्यापित करें।';

  @override
  String get authReasonDeals =>
      'अपना नंबर साझा किए बिना सुरक्षित चैट करने के लिए साइन इन करें।';

  @override
  String get authReasonSell =>
      'लिस्टिंग पोस्ट करने के लिए अपना नंबर सत्यापित करें।';

  @override
  String get authReasonDefault =>
      'आइटम सहेजने, चैट करने और ऑफ़र देने के लिए साइन इन करें।';

  @override
  String get authMobileNumberLabel => 'मोबाइल नंबर';

  @override
  String get authMobileNumberHint => '10-अंकों का मोबाइल नंबर';

  @override
  String get authMobileNumberInvalid => 'सही मोबाइल नंबर दर्ज करें।';

  @override
  String get authSendOtp => '6-अंकों का OTP भेजें';

  @override
  String get authSendingOtp => 'कोड भेजा जा रहा है...';

  @override
  String get authOr => 'या';

  @override
  String get authContinueWithGoogle => 'Google के साथ जारी रखें';

  @override
  String get authGoogleUnavailable =>
      'इस बिल्ड में Google साइन-इन कॉन्फ़िगर नहीं है।';

  @override
  String get authDpdpNotice =>
      'जारी रखकर आप Sell-Ox की शर्तों और गोपनीयता नीति (DPDP अधिनियम अनुरूप) से सहमत होते हैं।';

  @override
  String get authOtpTitle => 'अपना नंबर सत्यापित करें';

  @override
  String authOtpSentTo(String phone) {
    return '$phone पर भेजा गया 6-अंकों का कोड दर्ज करें';
  }

  @override
  String get authOtpVerifyButton => 'सत्यापित करें और जारी रखें';

  @override
  String get authOtpVerifying => 'सत्यापन हो रहा है...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds सेकंड में OTP फिर से भेजें';
  }

  @override
  String get authOtpResendButton => 'OTP फिर से भेजें';

  @override
  String authOtpExpiresIn(String time) {
    return 'कोड $time में समाप्त होगा';
  }

  @override
  String get authOtpExpired => 'OTP समाप्त हो गया। कृपया नया कोड मांगें।';

  @override
  String get authOtpInvalid => 'गलत कोड। कृपया फिर से प्रयास करें।';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'गलत कोड। $remaining प्रयास शेष हैं।';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'OTP के बहुत अधिक प्रयास। $seconds सेकंड बाद फिर प्रयास करें या Google का उपयोग करें।';
  }

  @override
  String get authUseGoogleInstead => 'इसके बजाय Google साइन-इन का उपयोग करें';

  @override
  String get authNoInternet =>
      'इंटरनेट कनेक्शन नहीं है। साइन इन करने के लिए कनेक्ट करें।';

  @override
  String get placeholderComingSoon => 'Coming soon in this phase.';

  @override
  String get navExploreSemantic => 'Explore map tab';

  @override
  String get navBrowseSemantic => 'Browse list tab';

  @override
  String get navSellSemantic => 'Create listing (Sell)';

  @override
  String get navDealsSemantic => 'Deals tab';

  @override
  String get navMeSemantic => 'Me profile tab';

  @override
  String get actionEdit => 'Edit';

  @override
  String get actionDelete => 'Delete';

  @override
  String get actionViewAll => 'View all';

  @override
  String get actionChat => 'Chat';

  @override
  String get actionMakeOffer => 'Make Offer';

  @override
  String get actionClear => 'Clear';

  @override
  String get actionDone => 'Done';

  @override
  String get actionCopy => 'Copy';

  @override
  String get actionCopied => 'Copied';

  @override
  String get actionSignIn => 'Sign in';

  @override
  String get actionSignOut => 'Sign out';

  @override
  String get statusLoading => 'लोड हो रहा है...';

  @override
  String get statusEmpty => 'अभी दिखाने के लिए कुछ नहीं है';

  @override
  String get statusOfflineShort => 'ऑफ़लाइन';

  @override
  String get statusDraft => 'ड्राफ़्ट';

  @override
  String get statusSold => 'बिक गया';

  @override
  String get statusReserved => 'आरक्षित';

  @override
  String get statusExpired => 'समाप्त';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count unread messages',
      one: '1 unread message',
      zero: 'No unread messages',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count pending approvals',
      one: '1 pending approval',
      zero: 'No pending approvals',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count photos',
      one: '1 photo',
      zero: 'No photos',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI Action Approvals';

  @override
  String get agentActionsSubtitle =>
      'Review and approve actions requested by your connected AI assistant.';

  @override
  String get assistantTitle => 'Sell-Ox Assistant';

  @override
  String get assistantSubtitle =>
      'Ask in English or Malayalam to find listings, compare prices, or set alerts.';

  @override
  String get searchImageTitle => 'Visual Search';

  @override
  String get searchImageSubtitle =>
      'Take or pick a photo to find similar listings nearby.';

  @override
  String get sellVerifyPhonePrompt =>
      'Verify your phone number before posting a listing.';

  @override
  String get offerTitle => 'Offers';

  @override
  String get offerSendTitle => 'Make an Offer';

  @override
  String get offerCounterTitle => 'Counter Offer';

  @override
  String get offerAmountLabel => 'Offer amount (₹)';

  @override
  String get offerAmountHint => 'Enter your offer price';

  @override
  String get offerAmountInvalid => 'Enter a valid offer amount.';

  @override
  String get offerMessageHint => 'Optional note for the seller';

  @override
  String get offerSubmitButton => 'Send Offer';

  @override
  String get offerCounterButton => 'Counter';

  @override
  String get offerAcceptButton => 'Accept Offer';

  @override
  String get offerRejectButton => 'Decline Offer';

  @override
  String get offerWithdrawButton => 'Withdraw Offer';

  @override
  String get offerStatusPending => 'Pending';

  @override
  String get offerStatusAccepted => 'Accepted';

  @override
  String get offerStatusRejected => 'Declined';

  @override
  String get offerStatusCountered => 'Countered';

  @override
  String get offerStatusWithdrawn => 'Withdrawn';

  @override
  String get offerStatusExpired => 'Expired';

  @override
  String offerExpiresIn(String time) {
    return 'Offer expires in $time';
  }

  @override
  String get offerSentConfirmation => 'Offer sent to the seller.';

  @override
  String get offerAcceptedConfirmation =>
      'Offer accepted. Coordinate pickup safely in chat.';

  @override
  String get offerEmptyState => 'No offers yet.';

  @override
  String get fairPriceTitle => 'Fair-Price Estimate';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'Typical range: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'Market median: $median';
  }

  @override
  String fairPriceIqrLabel(String p25, String p75) {
    return 'IQR (P25–P75): $p25 – $p75';
  }

  @override
  String fairPriceComparableCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Based on $count comparable listings',
      one: 'Based on 1 comparable listing',
      zero: 'No comparable listings',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'Not enough nearby data for a reliable estimate.';

  @override
  String get fairPriceDisclaimer =>
      'Estimates are based on recent similar listings nearby and may vary by condition.';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return '$percent% below market median';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return '$percent% above market median';
  }

  @override
  String get assistantInputHint => 'Ask anything in English or Malayalam...';

  @override
  String get assistantSendSemantic => 'Send message to assistant';

  @override
  String get assistantThinking => 'Thinking...';

  @override
  String get assistantClearChat => 'Clear chat';

  @override
  String get assistantError =>
      'Assistant could not respond right now. Please try again.';

  @override
  String get assistantWelcome =>
      'Hi! I can search nearby listings, check fair prices, or set alerts for you.';

  @override
  String get assistantSuggestionNearby => 'Find scooters nearby';

  @override
  String get assistantSuggestionFairPrice => 'Is this price fair?';

  @override
  String get assistantSuggestionAlert => 'Alert me when prices drop';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'Found $count matching listings',
      one: 'Found 1 matching listing',
      zero: 'No matching listings found',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'Awaiting approval';

  @override
  String get agentActionStatusApproved => 'Approved';

  @override
  String get agentActionStatusRejected => 'Rejected';

  @override
  String get agentActionStatusExpired => 'Expired';

  @override
  String get agentActionStatusExecuted => 'Completed';

  @override
  String get agentActionConfirmApprove => 'Approve this AI action?';

  @override
  String get agentActionConfirmReject => 'Reject this AI action?';

  @override
  String get agentActionEmpty => 'No AI actions waiting for your approval.';

  @override
  String agentActionRequestedBy(String clientName) {
    return 'Requested by $clientName';
  }

  @override
  String agentActionExpiresIn(String time) {
    return 'Expires in $time';
  }

  @override
  String get agentActionHitlNotice =>
      'Write actions from connected AI assistants always require your manual approval.';

  @override
  String get boostTitle => 'Boost Listing';

  @override
  String get boostSubtitle =>
      'Reach more buyers nearby with promoted placement.';

  @override
  String get boostPlan3Days => '3-Day Boost';

  @override
  String get boostPlan7Days => '7-Day Boost';

  @override
  String get boostPlanTop7Days => 'Top Slot (7 Days)';

  @override
  String get boostCheckoutCta => 'Continue to Payment';

  @override
  String get boostActiveLabel => 'Boost active';

  @override
  String boostExpiresOn(String date) {
    return 'Boost ends $date';
  }

  @override
  String get boostFairnessCapNote =>
      'Fairness cap: at most 2 promoted listings per page.';

  @override
  String get nudgePriceDropTitle => 'Suggested Price Drop';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'Lower your price to $suggestedPrice to attract more nearby buyers.';
  }

  @override
  String get nudgePriceDropApply => 'Apply Price';

  @override
  String get nudgePriceDropDismiss => 'Dismiss';

  @override
  String get scamShieldTitle => 'Scam Shield Warning';

  @override
  String get scamShieldBannerBody =>
      'Stay safe on Sell-Ox. Never pay in advance or share OTPs before seeing the item.';

  @override
  String get scamShieldOffPlatformPayment =>
      'Be cautious of requests to pay outside the app or via suspicious links.';

  @override
  String get scamShieldOtpWarning =>
      'Never share your OTP, UPI PIN, or bank details with anyone.';

  @override
  String get scamShieldAdvanceWarning =>
      'Avoid sending advance deposits or courier fees for unverified items.';

  @override
  String get scamShieldReportButton => 'Report Suspicious Activity';

  @override
  String get scamShieldSafetyTipsButton => 'Safety Tips';

  @override
  String get scamShieldDismissButton => 'Got it';

  @override
  String get quietHoursTitle => 'Quiet Hours';

  @override
  String get quietHoursSubtitle =>
      'Mute non-urgent notifications while you rest.';

  @override
  String get quietHoursToggleLabel => 'Enable Quiet Hours';

  @override
  String get quietHoursStartLabel => 'Start time';

  @override
  String get quietHoursEndLabel => 'End time';

  @override
  String quietHoursActiveHint(String time) {
    return 'Notifications are muted until $time';
  }

  @override
  String get quietHoursSaved => 'Quiet Hours updated.';

  @override
  String get lowDataModeTitle => 'Low-Data Mode';

  @override
  String get lowDataModeSubtitle =>
      'Reduce mobile data usage on slower connections.';

  @override
  String get lowDataModeToggleLabel => 'Enable Low-Data Mode';

  @override
  String get lowDataModeDescription =>
      'Loads lower-resolution photos, disables video autoplay, and caches map tiles longer.';

  @override
  String get oauthClientsTitle => 'Connected AI Assistants';

  @override
  String get oauthClientsSubtitle =>
      'Manage external apps connected to your Sell-Ox account.';

  @override
  String get oauthClientsEmpty => 'No AI assistants connected yet.';

  @override
  String get oauthClientDisconnect => 'Disconnect';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return 'Disconnect $clientName? It will immediately lose access to your account.';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'Last used $time';
  }

  @override
  String get oauthScopeWriteBadge => 'Write access';

  @override
  String get oauthScopeListingsWrite => 'Draft & edit listings';

  @override
  String get oauthScopeOffersWrite => 'Prepare offers';

  @override
  String get oauthScopeAlertsWrite => 'Manage alerts';

  @override
  String get videoTitle => 'Short Video';

  @override
  String get videoAddButton => 'Add Short Video';

  @override
  String get videoRecordButton => 'Record Video';

  @override
  String get videoPickButton => 'Choose from Gallery';

  @override
  String videoDurationLimitHint(int seconds) {
    return 'Up to ${seconds}s short video';
  }

  @override
  String get videoUploading => 'Uploading video...';

  @override
  String get videoProcessing => 'Processing video...';

  @override
  String get videoReady => 'Video ready';

  @override
  String get videoRemoveButton => 'Remove Video';

  @override
  String get videoPlaySemantic => 'Play video';

  @override
  String get videoPauseSemantic => 'Pause video';

  @override
  String get videoMuteSemantic => 'Mute video';

  @override
  String get videoUnmuteSemantic => 'Unmute video';

  @override
  String videoErrorTooLong(int seconds) {
    return 'Video must be $seconds seconds or shorter.';
  }

  @override
  String get videoErrorUploadFailed => 'Video upload failed. Please try again.';

  @override
  String get languagePickerTitle => 'भाषा चुनें';

  @override
  String get languageSearchHint => 'भाषा खोजें';

  @override
  String get languageBetaBadge => 'बीटा';

  @override
  String get languageListingNote =>
      'लिस्टिंग अंग्रेज़ी में लिखी जाती हैं। श्रेणियाँ और लेबल आपकी भाषा में दिखते हैं।';

  @override
  String get languageComingSoonHeader => 'Coming soon';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language is coming soon — showing $fallback for now.';
  }
}
