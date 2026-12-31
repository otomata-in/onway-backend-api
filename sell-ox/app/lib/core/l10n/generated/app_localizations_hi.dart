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

  @override
  String get agentActionsAppBarTitle => 'Agent Action Inbox';

  @override
  String get agentActionsAll => 'All';

  @override
  String get agentActionsPending => 'Pending';

  @override
  String get agentActionsApproved => 'Approved';

  @override
  String get agentActionsRejected => 'Rejected';

  @override
  String get agentActionsExpired => 'Expired';

  @override
  String get agentActionsEmptyState =>
      'No agent actions awaiting approval right now.';

  @override
  String get agentActionsApprove => 'Approve';

  @override
  String get agentActionsEditAndApprove => 'Edit & Approve';

  @override
  String get agentActionsReject => 'Reject';

  @override
  String get agentActionsCancel => 'Cancel';

  @override
  String get agentActionsRefresh => 'Refresh';

  @override
  String get agentActionsDismiss => 'Dismiss';

  @override
  String get agentActionsStaleBannerTitle =>
      'Action state changed (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle => 'Review & edit before approving';

  @override
  String get agentActionsProposedChanges => 'Proposed changes';

  @override
  String get agentActionsInvalidAmount => 'Enter a valid positive INR amount';

  @override
  String get agentActionsBefore => 'Before';

  @override
  String get agentActionsAfter => 'After';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count pending';
  }

  @override
  String get agentActionsCountdownExpired => 'Expired';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '${hours}h ${minutes}m left';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '${minutes}m ${seconds}s left';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '${seconds}s left';
  }

  @override
  String get aiConnectAppBarTitle => 'Connect Your AI (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Use Sell-Ox inside Claude, Gemini, ChatGPT or Cursor';

  @override
  String get aiConnectHeroSubhead =>
      'Ask your AI about plots near Technopark, compare bikes, or check fair prices in real time.';

  @override
  String get aiConnectTryAskingTitle => 'Try asking your AI';

  @override
  String get aiConnectCopiedToast => 'Copied to clipboard';

  @override
  String get aiConnectServerOnline => 'Server Online';

  @override
  String get aiConnectServerOffline => 'Server Offline';

  @override
  String get aiConnectCopyUrl => 'Copy URL';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return '$used / $limit calls today ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'Resets daily at 05:30 AM IST';

  @override
  String get aiConnectShowOnceTitle =>
      'Copy this token now — it won\'t be shown again';

  @override
  String get aiConnectShowOnceBody =>
      'For your security, Sell-Ox stores only a one-way SHA-256 hash.';

  @override
  String get aiConnectCopyToken => 'Copy Token';

  @override
  String get aiConnectDismiss => 'Dismiss';

  @override
  String get aiConnectConfigSnippetsTitle => '1-Tap Client Config Snippets';

  @override
  String get aiConnectCopyConfig => 'Copy Config';

  @override
  String get aiConnectPatSectionTitle => 'Personal Access Tokens (PAT)';

  @override
  String get aiConnectGeneratePat => 'Generate PAT';

  @override
  String get aiConnectNoTokensYet =>
      'No tokens yet. Generate a read-only PAT to connect your AI client.';

  @override
  String get aiConnectRevoke => 'Revoke';

  @override
  String get aiConnectRevokeAllTitle => 'Revoke All AI Access';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'Immediately invalidate all active PAT tokens across every AI client.';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'Revoke ALL AI tokens?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'Every connected AI client will immediately lose access (401 UNAUTHORIZED).';

  @override
  String get aiConnectCancel => 'Cancel';

  @override
  String get aiConnectConfirm => 'Confirm';

  @override
  String get aiConnectAuditTitle => 'MCP Audit Log';

  @override
  String get aiConnectAuditEmpty =>
      'No AI tool activity yet — copy a config above and ask your AI about Sell-Ox!';

  @override
  String get aiConnectLoadMore => 'Load more';

  @override
  String get aiConnectCreatePatTitle => 'Create Personal Access Token';

  @override
  String get aiConnectTokenLabel => 'Token label';

  @override
  String get aiConnectTokenLabelHint => 'e.g. Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'Scopes (Phase 1 read-only)';

  @override
  String get aiConnectPhase2Badge => 'Phase 2';

  @override
  String get aiConnectExpiryLabel => 'Expiry';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days days';
  }

  @override
  String get aiConnectAllTools => 'All';

  @override
  String get aiConnectNeverUsed => 'Never used';

  @override
  String get aiConnectRefresh => 'Refresh';

  @override
  String get aiConnectConnectedOauthTitle => 'Connected OAuth 2.1 Clients';

  @override
  String get aiConnectScopeListingsReadLabel => 'Read Listings';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'Search, browse, compare, and inspect public listings.';

  @override
  String get aiConnectScopeMarketReadLabel => 'Read Market Stats';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'Fair-price bands, locality medians, and price trends.';

  @override
  String get aiConnectScopeAccountReadLabel => 'Read My Account';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'View your own saved items, alerts, and listing summaries.';

  @override
  String get aiConnectScopeListingsWriteLabel => 'Write Listings';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'Draft, update, publish, or mark listings sold (HITL approval).';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'Manage Alerts';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'Create or pause saved searches and watchlist items.';

  @override
  String get aiConnectScopeOffersWriteLabel => 'Send Offers';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'Propose offers after your explicit approval.';

  @override
  String get aiConnectStarterPlotsTitle => 'Best-value plots';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Find best-value residential plots within 5 km of Technopark Kazhakkoottam under ₹60 Lakhs and compare price per cent.';

  @override
  String get aiConnectStarterScooterTitle => 'Scooter price check';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Compare Honda Activa listings in Thiruvananthapuram under ₹55,000 and highlight any great deals.';

  @override
  String get aiConnectStarterLaptopTitle => 'Laptop deals nearby';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'List verified laptops with 16 GB RAM under ₹45,000 near Pattom or Kowdiar.';

  @override
  String get aiConnectOauthEmpty => 'No connected OAuth 2.1 clients yet.';

  @override
  String get aiConnectOauthDisconnect => 'Disconnect';

  @override
  String get aiConnectOauthWriteNotice =>
      'Write scopes require your explicit HITL approval.';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'Always ask (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'Every write tool call creates a pending HITL proposal for your review.';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'Allow low-risk actions (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'Auto-approves RENEW_LISTING & ASK_QUESTION; high-impact writes still require approval.';

  @override
  String get aiConnectRuleNeverAllowTitle => 'Never allow writes (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'Blocks all write/mutation tool calls from this MCP client (read-only access).';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return 'MCP approval policy for $clientName';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP approval policy';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'Warning (NEVER_ALLOW): All write and mutation tool calls from $clientName will be rejected immediately without queuing HITL proposals.';
  }

  @override
  String get alertsTitle => 'Saved Searches & Alerts';

  @override
  String get alertsSettingsTooltip => 'Alert preferences';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$used of $limit alerts used';
  }

  @override
  String get alertsQuotaReached =>
      'Alert limit reached — delete an unused search or upgrade';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km radius';
  }

  @override
  String get alertsPolygonBadge => 'Drawn area';

  @override
  String alertsNewMatches(int count) {
    return '$count new';
  }

  @override
  String get alertsPausedLabel => 'Paused';

  @override
  String get alertsFrequencyInstant => 'Instant';

  @override
  String get alertsFrequencyDaily => 'Daily';

  @override
  String get alertsFrequencyWeekly => 'Weekly';

  @override
  String get alertsFrequencyOff => 'Off';

  @override
  String get alertsFrequencyUnknown => 'Unknown';

  @override
  String get alertsFrequencyInstantDesc => 'Notify as soon as matches appear.';

  @override
  String get alertsFrequencyDailyDesc => 'One summary digest each day.';

  @override
  String get alertsFrequencyWeeklyDesc => 'One summary digest each week.';

  @override
  String get alertsFrequencyOffDesc => 'Paused — no notifications sent.';

  @override
  String get alertsViewMatches => 'View Matches';

  @override
  String get alertsShowOnMap => 'Map';

  @override
  String get alertsRename => 'Rename';

  @override
  String get alertsRenameTitle => 'Rename Alert';

  @override
  String get alertsNameFieldLabel => 'Alert name';

  @override
  String get alertsDelete => 'Delete';

  @override
  String get alertsDeleteTitle => 'Delete saved search?';

  @override
  String get alertsDeleteMessage =>
      'You will stop receiving alerts for this search.';

  @override
  String get alertsSave => 'Save';

  @override
  String get alertsCancel => 'Cancel';

  @override
  String get alertsEmptyTitle => 'No saved search alerts';

  @override
  String get alertsEmptySubtitle =>
      'Filter in Explore or Browse and tap Save Search to get instant alerts.';

  @override
  String get alertsExploreMap => 'Explore Map';

  @override
  String get alertsLoadError => 'Could not load saved searches';

  @override
  String get alertsUpdateError => 'Could not update alert';

  @override
  String get alertsRetry => 'Retry';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'Polygon area preview ($count vertices)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'Area preview';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI Assistant';

  @override
  String get assistantComposerHint =>
      'Ask about listings, fair prices, or offers...';

  @override
  String get assistantSend => 'Send';

  @override
  String get assistantStop => 'Stop';

  @override
  String get assistantAskAiTitle => 'Ask AI';

  @override
  String get assistantAskAiSubtitle =>
      'Aware of your active mode, location, and language.';

  @override
  String get assistantListingContextPrefix => 'Listing:';

  @override
  String get assistantClearScope => 'Clear';

  @override
  String get assistantApprovalRequired => 'Approval required';

  @override
  String get assistantApprove => 'Approve';

  @override
  String get assistantReject => 'Reject';

  @override
  String get assistantApproved => 'Approved';

  @override
  String get assistantRejected => 'Rejected';

  @override
  String get assistantToolRunning => 'Running...';

  @override
  String get assistantToolDone => 'Done';

  @override
  String get assistantToolFailed => 'Failed';

  @override
  String get assistantViewListing => 'View';

  @override
  String get assistantRetry => 'Retry';

  @override
  String get assistantStreaming => 'Thinking...';

  @override
  String get assistantSendOfferLabel => 'Send offer';

  @override
  String get assistantAskSellerLabel => 'Ask seller question';

  @override
  String get assistantDefaultFairDealsLabel => 'Fair deals nearby';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'Show me great-deal listings near me right now.';

  @override
  String get assistantDefaultCompareLabel => 'Compare top options';

  @override
  String get assistantDefaultComparePrompt =>
      'Compare the top 3 listings in this mode by price and value.';

  @override
  String get assistantDefaultDraftOfferLabel => 'Draft an offer';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'Help me prepare a fair offer for a listing I like.';

  @override
  String get browseFilters => 'Filters';

  @override
  String get browseSort => 'Sort';

  @override
  String get browseMapView => 'Map';

  @override
  String get browseResetAll => 'Reset all';

  @override
  String get browseAllCategories => 'All';

  @override
  String get browseGridTooltip => 'Grid view';

  @override
  String get browseListTooltip => 'List view';

  @override
  String get browseEmptyTitle => 'No matches for these filters';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'No listings found within $radiusKm km right now.';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'No listings found in $areaLabel right now.';
  }

  @override
  String get browseAllIndiaLabel => 'All India';

  @override
  String get browseWidenRadius => 'Widen area';

  @override
  String get browseClearFilters => 'Clear filters';

  @override
  String get browseRetry => 'Retry';

  @override
  String get browseRetryLoadMore => 'Retry loading more';

  @override
  String get browseEndOfFeed => 'You have seen all matching listings';

  @override
  String get browseOfflineBanner => 'Offline — showing cached listings';

  @override
  String get browseErrorLoading => 'Could not load listings right now';

  @override
  String get browseSelectCategoryHint =>
      'Pick a sub-category for dynamic schema filters';

  @override
  String browseResultsCount(int count) {
    return '$count results';
  }

  @override
  String get browseSortNewest => 'Newest';

  @override
  String get browseSortNearest => 'Nearest';

  @override
  String get browseSortPriceAsc => 'Price: Low to High';

  @override
  String get browseSortPriceDesc => 'Price: High to Low';

  @override
  String get browseSortRelevance => 'Relevance';

  @override
  String get browseSortBestValue => 'Best Value';

  @override
  String get browseSortMostSaved => 'Most Saved';

  @override
  String get browseSortSubtitleBestValue =>
      'Balanced by fair-price verdict, distance, and trust';

  @override
  String get browseSortSubtitleNewest => 'Most recently posted first';

  @override
  String get browseSortSubtitleNearest => 'Closest listings first';

  @override
  String get browseSortSubtitlePriceAsc => 'Lowest price first';

  @override
  String get browseSortSubtitlePriceDesc => 'Highest price first';

  @override
  String get browseSortSubtitleRelevance => 'Best keyword match first';

  @override
  String get browseSortSubtitleMostSaved => 'Most saved by buyers';

  @override
  String get browseRailRecentlyViewed => 'Recently viewed';

  @override
  String get browseRailBecauseYouSaved => 'Because you saved';

  @override
  String get browseReset => 'Reset';

  @override
  String get browseDistanceAndArea => 'Distance & Area';

  @override
  String get browseOffAnyArea => 'Off (Any area)';

  @override
  String get browseListingType => 'Listing type';

  @override
  String get browseListingTypeSale => 'Sale';

  @override
  String get browseListingTypeRent => 'Rent';

  @override
  String get browseListingTypeFree => 'Free';

  @override
  String get browseCondition => 'Condition';

  @override
  String get browseByCategory => 'Browse by category';

  @override
  String get browsePickSubCategoryHint =>
      'Pick a sub-category for more specific filters';

  @override
  String get browseApplyFilters => 'Apply filters';

  @override
  String get browseDistance => 'Distance';

  @override
  String compareTitleWithCount(int count) {
    return 'Compare ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'Metric';

  @override
  String get compareDiffOnlyLabel => 'Highlight differences only';

  @override
  String get compareCrossModeWarning =>
      'Comparing items across different modes — showing shared price, distance & trust metrics.';

  @override
  String get compareMaxFourToast => 'Maximum 4 items can be compared at once';

  @override
  String get compareCrossModeToast => 'Added item from a different mode';

  @override
  String get compareCopyAiPrompt => 'Copy AI Prompt';

  @override
  String get comparePromptCopied => 'Prompt copied for Claude / ChatGPT';

  @override
  String get compareClearTray => 'Clear';

  @override
  String get compareEmptyTitle =>
      'Select 2 to 4 listings to compare side by side';

  @override
  String get compareEmptySubtitle =>
      'Tap the compare icon on any listing to add it here.';

  @override
  String get compareBrowseListings => 'Browse Listings';

  @override
  String get compareRetry => 'Retry';

  @override
  String get compareLoadError => 'Could not load comparison matrix';

  @override
  String get compareRowPrice => 'Price';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'Distance';

  @override
  String get compareRowCondition => 'Condition';

  @override
  String get compareRowLocality => 'Locality';

  @override
  String get compareRowSeller => 'Seller';

  @override
  String get compareRowVerdict => 'Fair Price';

  @override
  String get compareBestBadge => 'Best';

  @override
  String get compareSoldBadge => 'Sold';

  @override
  String get dealsTitle => 'Deals';

  @override
  String get dealsRoleAll => 'All';

  @override
  String get dealsRoleBuying => 'Buying';

  @override
  String get dealsRoleSelling => 'Selling';

  @override
  String get dealsStatusOpen => 'Open';

  @override
  String get dealsStatusArchived => 'Archived';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'Filter: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count pending AI approvals',
      one: '1 pending AI approval',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'Review';

  @override
  String get dealsEmptyAllTitle => 'No conversations yet';

  @override
  String get dealsEmptyAllSubtitle =>
      'Start a chat from any nearby listing to buy or sell.';

  @override
  String get dealsEmptyBuying => 'No buying chats yet';

  @override
  String get dealsEmptySelling => 'No selling chats yet';

  @override
  String get dealsEmptyArchived => 'No archived chats';

  @override
  String get dealsExploreNearby => 'Explore Nearby';

  @override
  String get dealsArchivedToast => 'Conversation archived';

  @override
  String get dealsUndo => 'Undo';

  @override
  String get dealsArchive => 'Archive chat';

  @override
  String get dealsBlockUser => 'Block user';

  @override
  String get dealsReport => 'Report';

  @override
  String get dealsMarkSold => 'Mark Sold';

  @override
  String get dealsBlockedBanner =>
      'You can no longer message in this conversation.';

  @override
  String get dealsBlockConfirmTitle => 'Block this user?';

  @override
  String get dealsReportSubmitted => 'Report submitted. Thank you.';

  @override
  String get dealsCancel => 'Cancel';

  @override
  String get dealsConfirm => 'Confirm';

  @override
  String get dealsSubmit => 'Submit';

  @override
  String get dealsRetry => 'Retry';

  @override
  String get dealsTapToRetry => 'Tap to retry';

  @override
  String get dealsTypeMessageHint => 'Type a message...';

  @override
  String get dealsTypingLabel => 'typing...';

  @override
  String get dealsPhotoLabel => 'Photo';

  @override
  String get dealsStartSafelyPrompt =>
      'Start the conversation safely in Sell-Ox';

  @override
  String get dealsScamWarningDefault =>
      'Safety warning: never pay an advance or share OTPs/payment QRs.';

  @override
  String get dealsLoadError => 'Could not load conversations';

  @override
  String get dealsReconnecting => 'Reconnecting live chat...';

  @override
  String get dealsQuickReplySeller1 => 'Yes, still available!';

  @override
  String get dealsQuickReplySeller2 => 'When would you like to inspect?';

  @override
  String get dealsQuickReplySeller3 => 'Slightly negotiable';

  @override
  String get dealsQuickReplySeller4 => 'Can meet at a public spot nearby';

  @override
  String get dealsQuickReplyBuyer1 => 'Is this still available?';

  @override
  String get dealsQuickReplyBuyer2 => 'What is your best price?';

  @override
  String get dealsQuickReplyBuyer3 => 'Can we meet today?';

  @override
  String get dealsQuickReplyBuyer4 => 'Can you share more photos?';

  @override
  String get dealsAiApprovals => 'AI Approvals';

  @override
  String get dealsFocusAddedToast => 'Moved to Main Focus Deals';

  @override
  String get dealsFocusRemovedToast => 'Removed from Main Focus Deals';

  @override
  String get dealsOutOfFocusAddedToast => 'Moved to Out-of-Focus Deals';

  @override
  String get dealsOutOfFocusRemovedToast => 'Restored to All Conversations';

  @override
  String get dealsAllConversations => 'All Conversations';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'Main Focus Deals ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'Main Focus Deals · Tap ☆ on any chat to pin here';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'Out-of-Focus Deals ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'Masked relay call bridge ready ($scheme: relay)';
  }

  @override
  String get dealsOfferAmountLabel => 'Offer amount (INR)';

  @override
  String get dealsOfferNoteLabel => 'Exchange or pickup note (optional)';

  @override
  String get dealsNoSafeMeetSpots =>
      'Could not find safe meet spots for this location yet.';

  @override
  String get dealsFindingSafeMeetSpots =>
      'Finding safe meet spots near your location with AI...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'Suggested near listing area: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'Suggested near you: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'Meeting notes (optional)';

  @override
  String get dealsProposeSafeMeetVisit => 'Propose SafeMeetSpot visit';

  @override
  String get dealsIdVerified => 'ID Verified';

  @override
  String get dealsVerifiedDealer => 'Verified Dealer';

  @override
  String get dealsPhoneVerified => 'Phone Verified';

  @override
  String get dealsMakeOffer => 'Make Offer';

  @override
  String get dealsScheduleVisit => 'Schedule Visit';

  @override
  String get dealsStageToggle => 'Deal stage';

  @override
  String get dealsIcsCopied => 'Calendar invite (.ics) copied to clipboard';

  @override
  String get dealsSafetySummaryCopied => 'Safety trip summary copied to share';

  @override
  String get dealsOfferAccepted => 'Accepted';

  @override
  String get dealsOfferDeclined => 'Declined';

  @override
  String get dealsOfferWithdrawn => 'Withdrawn';

  @override
  String get dealsOfferExpired => 'Expired';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return 'Expires in ${hours}h ${minutes}m';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return 'Expires in ${minutes}m';
  }

  @override
  String get dealsScamBannerTitle => 'Stay safe — never pay in advance';

  @override
  String get dealsScamBannerBody =>
      'Never send UPI advances, scan payment QRs to receive money, or share OTP codes.';

  @override
  String get dealsSpotPoliceAid => 'Police Aid Post';

  @override
  String get dealsSpotMetro => 'Metro Station';

  @override
  String get dealsSpotMall => 'Shopping Mall';

  @override
  String get dealsSpotTechparkGate => 'Techpark Gate';

  @override
  String get dealsSpotFuelStation => 'Fuel Station';

  @override
  String get dealsSpotPublicLandmark => 'Public Landmark';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters m';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km km';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox Safety Trip Summary\n• Item: $listingTitle\n• Meeting with: $counterpartyName\n• Time: $formattedIst\n• Location: $location$spotTag\n• Status: $status\nSafety reminder: Meet in public/CCTV areas. Never pay UPI advances or share OTPs.';
  }

  @override
  String get dealsTimelineInquiry => 'Inquiry';

  @override
  String get dealsTimelineNegotiating => 'Negotiating';

  @override
  String get dealsTimelineVisitScheduled => 'Visit Scheduled';

  @override
  String get dealsTimelineAgreed => 'Agreed';

  @override
  String get dealsTimelineCompleted => 'Completed';

  @override
  String get dealsChatOnly => 'Chat only';

  @override
  String get dealsMaskedCall => 'Masked Call';

  @override
  String get dealsCallsDisabledSemantics => 'Calls disabled — chat only mode';

  @override
  String get dealsMaskedCallSemantics =>
      'Place a privacy-protected masked call';

  @override
  String get dealsSafetyWarningLabel => 'Safety warning';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'Deal progress stage: $stage';
  }

  @override
  String get dealsTimelineTitle => 'Deal timeline';

  @override
  String get dealsCancelled => 'Cancelled';

  @override
  String get dealsOfferDraft => 'Draft Offer';

  @override
  String get dealsOfferYours => 'Your Offer';

  @override
  String get dealsOfferReceived => 'Received Offer';

  @override
  String get dealsOfferSend => 'Send Offer';

  @override
  String get dealsOfferAccept => 'Accept';

  @override
  String get dealsOfferCounter => 'Counter';

  @override
  String get dealsOfferDecline => 'Decline';

  @override
  String get dealsOfferWithdraw => 'Withdraw';

  @override
  String get dealsVisitConfirmed => 'Confirmed';

  @override
  String get dealsVisitNoShow => 'No-show';

  @override
  String get dealsVisitCompleted => 'Completed';

  @override
  String get dealsVisitRescheduled => 'Rescheduled';

  @override
  String get dealsVisitProposed => 'Proposed';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'Curated SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed =>
      'Exact address revealed after confirmation';

  @override
  String get dealsPrivacyHidden =>
      'Exact address hidden until visit is CONFIRMED';

  @override
  String get dealsVisitScheduleLabel => 'Visit schedule';

  @override
  String get dealsVisitScheduledTitle => 'Scheduled visit';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'Reason: $reason';
  }

  @override
  String get dealsVisitConfirm => 'Confirm visit';

  @override
  String get dealsVisitReschedule => 'Reschedule';

  @override
  String get dealsVisitAddToCalendar => 'Add to calendar (.ics)';

  @override
  String get dealsVisitShareSafety => 'Share safety trip';

  @override
  String get exploreListView => 'List View';

  @override
  String get exploreSearchThisArea => 'Search this area';

  @override
  String get exploreMoreFilters => 'More';

  @override
  String get exploreAllSubCategories => 'All';

  @override
  String get exploreMyLocation => 'My location';

  @override
  String get exploreRadiusTitle => 'Search distance & area';

  @override
  String get exploreApplyRadius => 'Apply';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'All India';

  @override
  String get exploreStateScopeLabel => 'State';

  @override
  String get exploreSelectStateHint => 'Select state';

  @override
  String get exploreHideBannerTooltip => 'Hide';

  @override
  String get exploreSearchAllIndia => 'Search All India';

  @override
  String exploreWidenToKm(int km) {
    return 'Widen to $km km';
  }

  @override
  String get exploreOfflineCachedBanner => 'Offline — showing cached area';

  @override
  String get exploreEmptyTitle => 'No listings in this area right now';

  @override
  String get exploreClearFilters => 'Clear filters';

  @override
  String exploreListingsInView(int count) {
    return '$count listings in view';
  }

  @override
  String get exploreExactPlotBoundary => 'Exact plot boundary';

  @override
  String get exploreApproximatePrivacyRing => 'Approximate location';

  @override
  String get exploreRetry => 'Retry';

  @override
  String get exploreErrorLoadingMap => 'Could not update map results right now';

  @override
  String get exploreTechnoparkFallbackHint => 'Showing Technopark area';

  @override
  String get explorePriceVerdictGood => 'Good price';

  @override
  String get explorePriceVerdictFair => 'Fair price';

  @override
  String get explorePriceVerdictHigh => 'High price';

  @override
  String get explorePriceVerdictUnknown => 'No estimate';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'Turn on device Location (GPS) to center on your position.';

  @override
  String get exploreGpsPermissionBlocked =>
      'Allow Location permission to show listings near you.';

  @override
  String get exploreGpsAcquireFailed => 'Could not acquire GPS fix right now.';

  @override
  String get exploreSettings => 'Settings';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'Could not find safe meet spots for this location yet.';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'Finding safe meet spots near your location with AI...';

  @override
  String get exploreLassoAreaApplied => 'Custom polygon area applied to search';

  @override
  String get exploreClusterFree => 'Free';

  @override
  String get exploreDistance => 'Distance';

  @override
  String get exploreHeatmap => 'Heatmap';

  @override
  String get exploreDrawArea => 'Draw area';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'Ask AI';

  @override
  String get exploreZoomToPlot => 'Zoom to Plot';

  @override
  String get exploreZoomToAd => 'Zoom to Ad';

  @override
  String get exploreZoomBack => 'Zoom Back';

  @override
  String get exploreZoomInBannerTitle => 'Too many ads in this wide area';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return 'Showing $shownCount of $totalCount listings. Zoom in to see all ads accurately.';
  }

  @override
  String get exploreDismiss => 'Dismiss';

  @override
  String get exploreZoomIn => 'Zoom in';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'View all ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'Price heatmap';

  @override
  String get exploreHeatmapLow => 'Low';

  @override
  String get exploreHeatmapHigh => 'High';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return '$suppressedCount areas hidden for privacy (< $threshold comps)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'Shown only for cells with $threshold+ comps';
  }

  @override
  String get exploreHeatmapHideOverlay => 'Hide overlay';

  @override
  String get exploreHeatmapShowOverlay => 'Show overlay';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'Area selected ($count points)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'Draw area on map ($count points)';
  }

  @override
  String get exploreLassoUndo => 'Undo';

  @override
  String get exploreLassoCloseShape => 'Close shape';

  @override
  String get exploreLassoClear => 'Clear';

  @override
  String get exploreLassoSaveArea => 'Save this area';

  @override
  String get exploreSafeMeetSpotSemantics => 'Choose a SafeMeetSpot';

  @override
  String get exploreSafeMeetSpotHeader => 'SafeMeetSpots near you';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'Pick a well-lit public pin with CCTV or security presence.';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'No SafeMeetSpots match this filter.';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'Off (Map area)';

  @override
  String get listingTakenInAppBadge => 'Taken in Sell-Ox';

  @override
  String get listingNegotiable => 'Negotiable';

  @override
  String get listingOpenToExchange => 'Open to Exchange';

  @override
  String get listingSoldBanner =>
      'This item has been sold. Check similar listings below.';

  @override
  String get listingReservedBanner => 'This listing is currently reserved.';

  @override
  String get listingUnavailableTitle => 'This listing is no longer available';

  @override
  String get listingBrowseNearby => 'Browse Nearby';

  @override
  String get listingRetry => 'Retry';

  @override
  String get listingApproxLocationCaption =>
      'Approximate area — exact address hidden for seller safety';

  @override
  String get listingPlotBoundaryCaption => 'Plot boundary outline';

  @override
  String get listingSpecificationsTitle => 'Specifications';

  @override
  String get listingDescriptionTitle => 'Description';

  @override
  String get listingSimilarListingsTitle => 'Similar Listings';

  @override
  String get listingSellerCardTitle => 'Seller';

  @override
  String get listingViewProfile => 'View Profile';

  @override
  String get listingChatWithSeller => 'Chat with Seller';

  @override
  String get listingSave => 'Save';

  @override
  String get listingSaved => 'Saved';

  @override
  String get listingReport => 'Report Listing';

  @override
  String get listingReportSubmitted => 'Report submitted. Thank you.';

  @override
  String get listingCancel => 'Cancel';

  @override
  String get listingSubmit => 'Submit';

  @override
  String get listingDetailsOptional => 'Additional details (optional)';

  @override
  String get listingAreaConverterTitle => 'Area & Unit Rate';

  @override
  String get listingEmiEstimatorTitle => 'Estimated EMI Calculator';

  @override
  String get listingEmiMonthlyLabel => 'Monthly EMI';

  @override
  String get listingDownPaymentLabel => 'Down payment';

  @override
  String get listingInterestRateLabel => 'Interest rate';

  @override
  String get listingTenureLabel => 'Tenure';

  @override
  String get listingGadgetCalloutsTitle => 'Key Spec Highlights';

  @override
  String get listingBatteryHealth => 'Battery Health';

  @override
  String get listingBillAvailable => 'Original Bill';

  @override
  String get listingBoxAvailable => 'Original Box';

  @override
  String get listingWarrantyLabel => 'Warranty';

  @override
  String get listingPickupSizeLabel => 'Pickup Size';

  @override
  String get listingReasonScam => 'Scam / Fraud';

  @override
  String get listingReasonMisleading => 'Misleading details';

  @override
  String get listingReasonOffensive => 'Offensive content';

  @override
  String get listingReasonOther => 'Other';

  @override
  String get listingAskQuestionTitle => 'Ask a public question';

  @override
  String get listingAskQuestionHint =>
      'e.g., Is original bill or service history available?';

  @override
  String get listingPostQuestion => 'Post question';

  @override
  String get listingYou => 'You';

  @override
  String get listingReasonProhibitedItem => 'Prohibited item';

  @override
  String get listingReasonWrongCategory => 'Wrong category';

  @override
  String get listingReasonDuplicate => 'Duplicate ad';

  @override
  String get listingReasonAlreadySold => 'Already sold';

  @override
  String get listingReportSheetSubtitle =>
      'Select a reason. Reported ads are immediately hidden from your feed.';

  @override
  String get listingReportSubmitError =>
      'Could not submit report right now. Please try again.';

  @override
  String get listingReportSubmittedTitle => 'Report submitted';

  @override
  String get listingReportSubmittedHiddenBody =>
      'Report submitted — this ad has been hidden from your feed.';

  @override
  String get listingReportQuarantinedBody =>
      'This ad has been temporarily suspended for safety review.';

  @override
  String get listingBlockSellerError => 'Could not block seller right now.';

  @override
  String get listingBlockSeller => 'Block Seller';

  @override
  String get listingDone => 'Done';

  @override
  String get listingSellerBlockedSnackbar =>
      'Seller blocked. You will no longer see their ads.';

  @override
  String get listingFallbackBandExplanation =>
      'Estimated from comparable nearby listings.';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'Total Price: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'Total Price: $exactTotal for $qty';
  }

  @override
  String get listingAskAi => 'Ask AI';

  @override
  String listingSellerSoldCount(int count) {
    return '$count sold';
  }

  @override
  String get listingPhoneVerified => 'Phone Verified';

  @override
  String get listingEmailVerified => 'Email Verified';

  @override
  String get listingIdVerified => 'ID Verified';

  @override
  String get listingVerifiedDealer => 'Verified Dealer';

  @override
  String get listingVerified => 'Verified';

  @override
  String get listingFairPriceWhy => 'Why?';

  @override
  String get listingFairPriceWhyTitle => 'How this price is estimated';

  @override
  String listingFairPriceComparables(int count) {
    return '$count comparables';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km radius';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'Last $days days';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'Median: $median';
  }

  @override
  String get listingGotIt => 'Got it';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'Price history ($count)';
  }

  @override
  String get listingPriceEventListed => 'Listed';

  @override
  String get listingPriceEventDropped => 'Price dropped';

  @override
  String get listingPriceEventRaised => 'Price raised';

  @override
  String get listingPriceEventRelisted => 'Relisted';

  @override
  String get listingPriceEventStatusUpdated => 'Status updated';

  @override
  String listingQaTitle(int count) {
    return 'Public Q&A ($count)';
  }

  @override
  String get listingQaEmpty =>
      'No questions yet. Ask the seller a public question.';

  @override
  String get listingQaOwnerBadge => 'Owner';

  @override
  String get listingQaAskButton => 'Ask a question';

  @override
  String get listingInspectedBadge => 'Inspected';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score checkpoints passed';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'Partner: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'View inspection report';

  @override
  String get meHubTitle => 'Me';

  @override
  String get meGuestTitle => 'Welcome to Sell-Ox';

  @override
  String get meGuestSubtitle =>
      'Sign in to post listings, track price drops, and chat safely.';

  @override
  String get meSignInCta => 'Sign in / Create Account';

  @override
  String get meEditProfile => 'Edit';

  @override
  String get meEditProfileTitle => 'Edit Profile';

  @override
  String get meDisplayNameLabel => 'Display Name';

  @override
  String get meSave => 'Save';

  @override
  String get meCancel => 'Cancel';

  @override
  String get meViewPublicProfile => 'View as buyers see';

  @override
  String get mePhoneVerified => 'Phone';

  @override
  String get meEmailVerified => 'Email';

  @override
  String get meIdVerified => 'ID Verified';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge => 'Verify mobile number to publish listings';

  @override
  String get meStatActive => 'Active';

  @override
  String get meStatSold => 'Sold';

  @override
  String get meStatRating => 'Rating';

  @override
  String get meStatAvgReply => 'Avg Reply';

  @override
  String get meStatViews => 'Views';

  @override
  String get meStatChats => 'Chats';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$used of $limit active listings used';
  }

  @override
  String get meQuotaFull =>
      'Active limit reached — mark an item sold or upgrade';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP Online · $pats PATs · $used/$limit today';
  }

  @override
  String get meMcpDisconnected => 'Tap to connect Claude or Gemini';

  @override
  String mePendingActions(int count) {
    return '$count pending approval';
  }

  @override
  String get meTileListings => 'My Listings';

  @override
  String get meTileReferrals => 'Refer & Free Boosts';

  @override
  String get meTileSaved => 'Saved';

  @override
  String get meTileAlerts => 'Alerts';

  @override
  String get meTileAi => 'Connect Your AI';

  @override
  String get meTileVerification => 'Verification';

  @override
  String get meTileNotifications => 'Notifications';

  @override
  String get meTileSettings => 'Settings';

  @override
  String get meTileAssistant => 'AI Assistant';

  @override
  String get meTileAgentApprovals => 'Agent Action Approvals';

  @override
  String get meReferralBannerTitle => 'Refer & Unlock Free Ad Boosts';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'Monthly limit: $monthlyLimit ads (+5 per friend) · $boostCredits free 5-day boosts';
  }

  @override
  String get meMyListingsTitle => 'My Listings';

  @override
  String get meNewListing => 'New Listing';

  @override
  String get meRetry => 'Retry';

  @override
  String get meLoadError => 'Could not load listings';

  @override
  String get meActionFailed => 'Action failed. Please retry.';

  @override
  String get meStatusActive => 'Active';

  @override
  String get meStatusDraft => 'Draft';

  @override
  String get meStatusPendingReview => 'Pending Review';

  @override
  String get meStatusPaused => 'Paused';

  @override
  String get meStatusReserved => 'Reserved';

  @override
  String get meStatusSold => 'Sold';

  @override
  String get meStatusExpired => 'Expired';

  @override
  String get meStatusRemoved => 'Removed';

  @override
  String get meStatusRejected => 'Rejected';

  @override
  String get meStatusUnknown => 'Unknown';

  @override
  String get meEmptyActive => 'No active listings yet';

  @override
  String get meEmptyDraft => 'No drafts saved';

  @override
  String get meEmptyPendingReview => 'Nothing under review';

  @override
  String get meEmptyPaused => 'No paused listings';

  @override
  String get meEmptyReserved => 'No reserved listings';

  @override
  String get meEmptySold => 'Items you mark sold appear here';

  @override
  String get meEmptyExpired => 'No expired listings';

  @override
  String get meEmptyDefault => 'No listings found';

  @override
  String meExpiresInDays(int days) {
    return 'Expires in ${days}d';
  }

  @override
  String get meActionEdit => 'Edit';

  @override
  String get meActionPublish => 'Publish';

  @override
  String get meActionPause => 'Pause';

  @override
  String get meActionResume => 'Resume';

  @override
  String get meActionReserve => 'Reserve';

  @override
  String get meActionMarkSold => 'Mark Sold';

  @override
  String get meActionRenew => 'Renew';

  @override
  String get meActionRelist => 'Relist';

  @override
  String get meActionReleaseReservation => 'Release reservation';

  @override
  String get meActionDuplicate => 'Duplicate';

  @override
  String get meActionDelete => 'Delete';

  @override
  String get meActionBoost => 'Boost';

  @override
  String get meMarkSoldTitle => 'Mark Listing as Sold';

  @override
  String get meSoldOutsideOption => 'Sold outside Sell-Ox';

  @override
  String get meSoldPriceLabel => 'Sold price (₹, optional)';

  @override
  String get meConfirmMarkSold => 'Confirm Sold';

  @override
  String get meDeleteTitle => 'Delete this listing?';

  @override
  String get meDeleteMessage =>
      'This listing will be removed from search and map.';

  @override
  String get meBatchDraftsButton => 'Batch Drafts';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $days-Day Free Referral Boost activated for $title!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'Paid boost checkout is coming soon — invite friends to unlock free boosts.';

  @override
  String meBatchDraftsCreated(int count) {
    return 'Created $count dealer drafts';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'Referral code $code copied!';
  }

  @override
  String get meReferralCodeInvalid =>
      'Enter a valid referral code (e.g. SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'Referral code applied successfully!';

  @override
  String get meReferralCodeApplyError => 'Could not apply referral code.';

  @override
  String get meReferralLoadError => 'Could not load referral rewards';

  @override
  String get meReferralMilestonesTitle => '3-Step Reward Milestones';

  @override
  String get meReferralRecentTitle => 'Recent Referrals';

  @override
  String get meReferralHeroTitle => 'Invite Friends & Unlock Free Boosts';

  @override
  String get meReferralHeroSubtitle =>
      'When your friends join Sell-Ox and verify their phone, you get +5 ads/month for each friend (up to 255) and 3 free 5-day boosts for every 3rd friend!';

  @override
  String get meReferralYourCodeLabel => 'YOUR REFERRAL CODE';

  @override
  String get meReferralCopyCode => 'Copy Code';

  @override
  String get meReferralShareInviteLink => 'Share Invite Link';

  @override
  String get meReferralShareWhatsApp => 'Share via WhatsApp';

  @override
  String get meReferralLiveRewardsTitle => 'Your Live Rewards';

  @override
  String get meReferralMonthlyAdLimitLabel => 'Monthly Ad Limit';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / month';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '+$bonus/mo bonus active until $expiry';
  }

  @override
  String get meReferralBaseLimitSubtitle => '5 ads / month + 5 per friend';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'Free $days-Day Boost Credits';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count available';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return 'Out of $total unlocked';
  }

  @override
  String get meReferralVerifiedLabel => 'Verified Referrals';

  @override
  String meReferralJoinedCount(int count) {
    return '$count joined';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count pending phone verification';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'Phone-verified friends';

  @override
  String get meReferralClaimTitle => 'Claim a Friend\'s Referral Code';

  @override
  String get meReferralClaimSubtitle =>
      'Enter the SX-XXXXXX invite code shared by your friend.';

  @override
  String get meReferralCodeFieldLabel => 'Referral Code';

  @override
  String get meReferralApplyCode => 'Apply Code';

  @override
  String meReferralReferredWith(String code) {
    return 'Referred with code: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'Unlocked ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'In Progress ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'Locked';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'Step $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return 'Active until $expiry';
  }

  @override
  String get meReferralStatusVerified => 'Verified';

  @override
  String get meReferralStatusPendingPhone => 'Pending Phone';

  @override
  String get meBoostPlan3d => '3-Day Boost';

  @override
  String get meBoostPlan7d => '7-Day Boost';

  @override
  String get meBoostPlanTop7d => 'Top Slot (7 Days)';

  @override
  String get meComingSoon => 'Coming soon';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'Promoted listings are capped at <= $maxPerPage per page.';
  }

  @override
  String get mePromoted => 'Promoted';

  @override
  String get meBoostListing => 'Boost listing';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'Paid Boost Checkout · Coming soon';

  @override
  String mePriceDropTitle(String amount) {
    return 'Lower price by $amount to reach more buyers';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'Suggested: $suggested • Notifies $watchers watchers.';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'Suggested price: $suggested';
  }

  @override
  String get mePriceDropApply => 'Apply price drop';

  @override
  String get mePriceDropDismiss => 'Dismiss';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-Day Free Referral Boost';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'Unlock 5 Free 5-Day Ad Boosts by Referring Friends!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'FREE · Uses 1 Boost Credit · $available left';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'Your ad gets the gold Promoted badge & top placement in browse and search for $days full days.';
  }

  @override
  String meReferralBoostActivate(int days) {
    return 'Activate $days-Day Free Boost';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'Refer 3 verified friends to unlock 5 free 5-day Promoted boosts with top local visibility.';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 friends referred';
  }

  @override
  String get meReferralBoostShareNow => 'Share Invite Link Now';

  @override
  String get meReferralBoostViewMilestones => 'View Referral Milestones';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'Paid boost plans (3-day / 7-day / Top Slot)';

  @override
  String get meBatchQueueSemantics => 'Dealer batch draft review queue';

  @override
  String get meBatchQueueTitle => 'Batch draft queue';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'Batch import is capped at <= $max drafts per submission ($total loaded). Remove $excess to continue.';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count selected';
  }

  @override
  String get meBatchQueueClearSelection => 'Clear selection';

  @override
  String get meBatchQueueSelectAll => 'Select all valid';

  @override
  String meBatchQueueMore(int count) {
    return '+$count more drafts in queue';
  }

  @override
  String meBatchQueueCreate(int count) {
    return 'Create $count drafts';
  }

  @override
  String get meFunnelWindow7d => '7d';

  @override
  String get meFunnelWindow30d => '30d';

  @override
  String get meFunnelWindow90d => '90d';

  @override
  String get meFunnelStageViews => 'Views';

  @override
  String get meFunnelStageSaves => 'Saves';

  @override
  String get meFunnelStageChats => 'Chats';

  @override
  String get meFunnelStageOffers => 'Offers';

  @override
  String get meFunnelStageDeals => 'Deals';

  @override
  String get meFunnelSemantics => 'Seller funnel analytics';

  @override
  String get meFunnelTitle => 'Seller funnel';

  @override
  String get notifTitle => 'Notifications';

  @override
  String get notifMarkAllRead => 'Mark all read';

  @override
  String get notifFilterAll => 'All';

  @override
  String get notifFilterUnread => 'Unread only';

  @override
  String get notifEmptyTitle => 'You are all caught up!';

  @override
  String get notifEmptySubtitle =>
      'Alerts for saved searches, offers, and chats appear here.';

  @override
  String get notifLoadError => 'Could not refresh notifications';

  @override
  String get notifMarkAllError => 'Could not mark notifications as read';

  @override
  String get notifRetry => 'Retry';

  @override
  String get notifActionOpenChat => 'Open chat';

  @override
  String get notifActionViewOffer => 'View offer';

  @override
  String get notifActionViewVisit => 'View visit';

  @override
  String get notifActionReviewAction => 'Review action';

  @override
  String get notifActionViewListing => 'View listing';

  @override
  String get notifActionViewAlerts => 'View alerts';

  @override
  String get notifActionViewReview => 'View review';

  @override
  String get notifActionSecuritySettings => 'Security settings';

  @override
  String get notifActionViewDetails => 'View details';

  @override
  String savedTitle(int count) {
    return 'Saved ($count)';
  }

  @override
  String get savedCompareToggle => 'Compare';

  @override
  String get savedAlertsTooltip => 'Alerts';

  @override
  String get savedToggleLayoutTooltip => 'Toggle layout';

  @override
  String get savedCompareBanner => 'Pick 2–4 listings to compare side by side';

  @override
  String savedCompareCta(int count) {
    return 'Compare ($count)';
  }

  @override
  String get savedCompareMaxToast => 'Max 4 listings can be compared';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return '-$formattedDrop since saved (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'Was $formatted';
  }

  @override
  String get savedStatusSold => 'SOLD';

  @override
  String get savedStatusExpired => 'EXPIRED';

  @override
  String get savedStatusRemoved => 'REMOVED';

  @override
  String get savedFindSimilar => 'Find Similar';

  @override
  String get savedRemove => 'Remove';

  @override
  String get savedRemovedToast => 'Removed from Saved';

  @override
  String get savedUndo => 'Undo';

  @override
  String get savedUnwatchError => 'Could not update saved item';

  @override
  String get savedEmptyTitle => 'No saved items yet';

  @override
  String get savedEmptySubtitle =>
      'Tap the heart on any listing to track price drops.';

  @override
  String get savedExploreNearby => 'Explore Nearby';

  @override
  String get savedLoadError => 'Could not load saved items';

  @override
  String get savedRetry => 'Retry';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'Price dropped by $amount ($pct%), down from $original';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'Custom area ($count pts)';
  }

  @override
  String get savedCustomArea => 'Custom area';

  @override
  String get searchHint => 'Try \"iPhone 14 under 45k in Bengaluru\"';

  @override
  String get searchRecentSearches => 'Recent searches';

  @override
  String get searchClearAll => 'Clear all';

  @override
  String get searchNearbyLocalities => 'Nearby areas';

  @override
  String get searchTryExamples => 'Try Manglish & Malayalam';

  @override
  String get searchViewOnMap => 'View on Map';

  @override
  String get searchOpenInBrowse => 'Open in Browse';

  @override
  String get searchParsedFiltersLabel => 'Parsed filters';

  @override
  String get searchParseFallbackNotice =>
      'Smart parse unavailable — showing keyword matches';

  @override
  String get searchEditPriceTitle => 'Edit max price';

  @override
  String get searchApply => 'Apply';

  @override
  String get searchRemoveLimit => 'Remove limit';

  @override
  String get searchCancel => 'Cancel';

  @override
  String get searchNoResultsTitle => 'No matching listings found';

  @override
  String get searchNoResultsSubtitle =>
      'Try removing a filter chip or broadening your search terms.';

  @override
  String get searchErrorLoading => 'Could not load search results';

  @override
  String get searchRetry => 'Retry';

  @override
  String searchResultsCount(int count) {
    return '$count results';
  }

  @override
  String get searchAreaSuggestion1 => 'Bengaluru';

  @override
  String get searchAreaSuggestion2 => 'Mumbai';

  @override
  String get searchAreaSuggestion3 => 'Delhi NCR';

  @override
  String get searchAreaSuggestion4 => 'Hyderabad';

  @override
  String get searchAreaSuggestion5 => 'Kochi';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'Voice search ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'Speak using keyboard mic or tap a quick phrase...';

  @override
  String get searchVoiceSample1 => 'Activa under 60k in Bengaluru';

  @override
  String get searchVoiceSample2 => 'iPhone 14 under 45k Mumbai';

  @override
  String get searchVoiceSample3 => '2 BHK rent in Kochi';

  @override
  String get searchActionLabel => 'Search';

  @override
  String get searchPhotoSearchChip => 'Photo search';

  @override
  String get searchVisualAppBarTitle => 'Visual Image Search';

  @override
  String get searchVisualOfflineBanner =>
      'Image search service unavailable — retry when online.';

  @override
  String get searchVisualTakePhoto => 'Take photo';

  @override
  String get searchVisualFromGallery => 'From gallery';

  @override
  String get searchVisualTrySamples => 'Try sample visual queries';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'Visual matches ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% match';
  }

  @override
  String get searchVisualEmptyTitle => 'No matching listings found nearby';

  @override
  String get searchVisualEmptySubtitle =>
      'Try another angle or browse all nearby categories.';

  @override
  String get searchVisualBrowseNearby => 'Browse nearby';

  @override
  String get searchPhotoCardTitle => 'Search by photo';

  @override
  String get searchPhotoIdleSubtitle =>
      'Pick a photo to find similar items nearby';

  @override
  String get searchPhotoPickingSubtitle => 'Opening photo picker...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'Analyzing image...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'Matched category: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'Photo ready for matching';

  @override
  String get searchPhotoErrorSubtitle =>
      'Could not analyze photo. Please try again.';

  @override
  String get searchPhotoClearTooltip => 'Clear photo';

  @override
  String get searchPhotoChooseButton => 'Choose photo';

  @override
  String get searchVoiceListening => 'Listening...';

  @override
  String get searchVoiceSwitchLanguage => 'Switch voice language';

  @override
  String get sellTitle => 'Sell an Item';

  @override
  String sellEditTitle(String code) {
    return 'Edit $code';
  }

  @override
  String get sellStepPhotos => 'Photos';

  @override
  String get sellStepSpecs => 'Specs';

  @override
  String get sellStepLocation => 'Location';

  @override
  String get sellStepPrice => 'Price';

  @override
  String get sellStepReview => 'Review';

  @override
  String get sellPhoneGateTitle => 'Verify your phone first';

  @override
  String get sellPhoneGateSubtitle =>
      'To keep Sell-Ox safe, phone OTP verification is required before creating a listing.';

  @override
  String get sellVerifyNow => 'Verify phone now';

  @override
  String get sellPickModeTitle => 'Choose a category mode';

  @override
  String get sellPickCategoryTitle => 'Select category';

  @override
  String get sellAddFromCamera => 'Camera';

  @override
  String get sellAddFromGallery => 'Gallery';

  @override
  String get sellCoverBadge => 'Cover';

  @override
  String get sellInAppBadge => 'In-app';

  @override
  String get sellProcessingBadge => 'Processing...';

  @override
  String get sellFailedBadge => 'Failed';

  @override
  String get sellWaitingForCategory => 'Uploads after you choose a category';

  @override
  String get sellWaitingToUpload => 'Waiting to upload';

  @override
  String get sellRetryUpload => 'Retry upload';

  @override
  String get sellPhotosInProgress =>
      'Your photos are still being prepared. You can publish once they are ready.';

  @override
  String get sellPhotoHint =>
      'Add at least 1 photo (max 15). Drag tiles to reorder cover photo.';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'Cannot delete the final photo of an active listing.';

  @override
  String get sellListingTypeLabel => 'Listing type';

  @override
  String get sellTypeSale => 'Sale';

  @override
  String get sellTypeRent => 'Rent';

  @override
  String get sellTypeGiveaway => 'Giveaway';

  @override
  String get sellConditionLabel => 'Condition';

  @override
  String get sellTitleLabel => 'Title *';

  @override
  String get sellTitleHint => 'e.g. Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'Description';

  @override
  String get sellDescriptionHint =>
      'Include key details, age, and any defects.';

  @override
  String get sellLocalitySearchHint => 'Search locality across India';

  @override
  String get sellUseGps => 'Use GPS';

  @override
  String get sellOutsideServiceArea =>
      'Please select a valid location within India. You can still save as draft.';

  @override
  String get sellPrivacyLabel => 'Location privacy';

  @override
  String get sellPrecisionApproximate => 'Approximate (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'Recommended. Fuzzes exact pin by 250–600m and hides plot boundary.';

  @override
  String get sellPrecisionExact => 'Exact location';

  @override
  String get sellPrecisionExactWarning =>
      'Warning: your exact pin and plot boundary will be visible publicly.';

  @override
  String get sellBoundaryTitle => 'Plot boundary drawer';

  @override
  String get sellBoundaryHint =>
      'Tap corners on the map to outline the plot (min 3 vertices).';

  @override
  String get sellBoundarySelfIntersectError =>
      'Boundary lines cannot cross each other.';

  @override
  String get sellBoundaryApproxWarning =>
      'Plot boundaries are hidden publicly unless location precision is set to Exact.';

  @override
  String get sellUndo => 'Undo';

  @override
  String get sellClear => 'Clear';

  @override
  String get sellApplyArea => 'Apply area to listing';

  @override
  String get sellPriceLabel => 'Price (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'Item Price (₹ INR)';

  @override
  String get sellItemPriceHelper => 'Full price for the item';

  @override
  String get sellMonthlyRentLabel => 'Monthly Rent (₹ / month)';

  @override
  String get sellTotalPlotPriceLabel => 'Total Plot Price (₹)';

  @override
  String get sellTotalLotPriceLabel => 'Total Lot Price (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'Total Property Price (₹)';

  @override
  String get sellTotalPriceSegment => 'Total Price';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'Price per $unitTitle (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'Plot Area';

  @override
  String get sellLotQuantityInlineLabel => 'Lot Quantity';

  @override
  String get sellUnitInlineLabel => 'Unit';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'Use drawn plot area ($centsText cents)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'Enter plot area in $unitPlural above to calculate total listing price.';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'Enter lot quantity (2+) above to calculate total listing price.';

  @override
  String get sellPerUnitRateHeading => 'Per-Unit Rate';

  @override
  String get sellTotalListingPriceHeading => 'Total Price';

  @override
  String get sellFreeGiveawayNote =>
      'Giveaway listings are locked to ₹0 (Free).';

  @override
  String get sellMissingZeroWarning =>
      'This price looks much lower than similar listings. Did you miss a zero?';

  @override
  String get sellNegotiableLabel => 'Price negotiable';

  @override
  String get sellExchangeLabel => 'Open to exchange';

  @override
  String get sellReviewTitle => 'Ready to publish?';

  @override
  String get sellCheckPhotos => 'At least 1 ready photo';

  @override
  String get sellCheckCategory => 'Category selected';

  @override
  String get sellCheckTitle => 'Title (5+ characters)';

  @override
  String get sellCheckPrice => 'Valid integer INR price';

  @override
  String get sellCheckArea => 'Valid location pin';

  @override
  String get sellCheckBoundary => 'Valid boundary polygon';

  @override
  String get sellOfflineSavedHint =>
      'Draft saved locally — will sync when online.';

  @override
  String get sellConnectToPublish => 'Connect to internet to publish';

  @override
  String get sellBack => 'Back';

  @override
  String get sellNext => 'Next';

  @override
  String get sellSaveDraft => 'Save Draft';

  @override
  String get sellPublish => 'Publish Listing';

  @override
  String get sellSaveChanges => 'Save Changes';

  @override
  String get sellDiscardDraft => 'Discard Draft';

  @override
  String get sellSaveAndExit => 'Save Draft & Exit';

  @override
  String get sellExitConfirmTitle => 'Save your draft before leaving?';

  @override
  String get sellPublishedTitle => 'Listing is live!';

  @override
  String get sellPendingReviewTitle => 'Listing submitted for review';

  @override
  String get sellDone => 'Done';

  @override
  String get sellVideoErrAlreadyAttached =>
      'Only 1 short video can be attached per listing.';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'Unsupported format. Use MP4, MOV, or WebM.';

  @override
  String get sellVideoErrUnsupportedMime =>
      'Unsupported MIME type. Use MP4, MOV, or WebM.';

  @override
  String get sellVideoErrInvalidDuration =>
      'Video duration must be greater than 0 seconds.';

  @override
  String get sellVideoErrTooLong =>
      'Video must be 30 seconds or shorter. Paste a YouTube link for longer walkthroughs.';

  @override
  String get sellVideoErrInvalidSize => 'Video file appears to be empty.';

  @override
  String get sellVideoErrRawTooLarge =>
      'Raw video must be 200 MB or smaller. Use a YouTube link for larger videos.';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'Compressed video is still over 50 MB. Please trim it or use a YouTube link.';

  @override
  String get sellVideoErrPickerUnavailable =>
      'Video picker is unavailable on this device.';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'Listening... Tap to stop';

  @override
  String get sellVoiceDictate => 'Dictate description';

  @override
  String get sellHintNoPhotosTitle => 'Add at least 1 photo';

  @override
  String get sellHintNoPhotosBody =>
      'Listings require a clear cover photo before publishing.';

  @override
  String get sellHintFewPhotosTitle => 'Add more angles for faster replies';

  @override
  String get sellHintFewPhotosBody =>
      'Listings with 3+ photos typically receive more buyer chats.';

  @override
  String get sellHintShortDescTitle => 'Expand your description';

  @override
  String get sellHintShortDescBody =>
      'Mention age, condition, and included accessories or use voice input.';

  @override
  String get sellHintPriceMissingZeroTitle => 'Price looks unusually low';

  @override
  String get sellHintPriceMissingZeroBody =>
      'Double-check whether a zero is missing compared to similar local listings.';

  @override
  String get sellHintPriceAboveMarketTitle => 'Above typical local price';

  @override
  String get sellHintPriceAboveMarketBody =>
      'Consider competitive pricing or mark the price as negotiable.';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'Voice description ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'Use keyboard mic or type spoken highlights...';

  @override
  String get sellVoiceSheetAppend => 'Append to description';

  @override
  String get sellGpsUnavailable =>
      'Could not read live GPS — please check Location permission/GPS.';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'This looks like $suggestedLabel instead of $currentLabel.';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return 'Switch to $suggestedLabel';
  }

  @override
  String get sellModeConflictKeep => 'Keep current';

  @override
  String get sellEnglishOnlyMessage =>
      'Please write listing details in English. Buyers see them in their own language settings automatically.';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'Auto-calculated: $formatted sq.ft';
  }

  @override
  String get sellPrivacyShiftTitle => 'Privacy location shift (up to 3 km)';

  @override
  String get sellPrivacyShiftBody =>
      'Hide your exact home by shifting the public pin up to 3 km to a nearby area. Your true anchor is never saved or shown to buyers.';

  @override
  String get sellPrivacyRadiusStandard => 'Standard (250–600m)';

  @override
  String get sellPrivacyRadius1Km => 'Within 1 km';

  @override
  String get sellPrivacyRadius3Km => 'Within 3 km';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'Max radius: $maxKm km · Current shift: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI Photo Draft';

  @override
  String get sellAiDraftCta => 'Auto-fill with AI';

  @override
  String get sellAiDraftApplyAll => 'Apply all';

  @override
  String get sellAiDraftPromptLabel => 'Add quick details for AI (optional)';

  @override
  String get sellAiDraftPromptHint =>
      'e.g. 10 cent plot 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI fills category, title, description, price & specs from your photos and notes.';

  @override
  String get sellAiDraftSubmitting => 'Submitting photos for AI analysis...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'Analyzing photos... (poll $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'Continue manually';

  @override
  String get sellAiDraftContinueManuallyShort => 'Continue manually';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'Category is locked on published listings. Create a new listing to post in $suggestedLabel.';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return 'Looks like $suggestedLabel instead of $currentLabel. Tap \"Apply all\" to switch automatically.';
  }

  @override
  String get sellAiDraftRegenerate => 'Regenerate';

  @override
  String get sellAiDraftTimeout =>
      'AI auto-fill timed out. Fill in details manually or retry.';

  @override
  String get sellAiDraftFailed =>
      'AI auto-fill failed. Continue manually or retry.';

  @override
  String get sellAiDraftRetry => 'Retry';

  @override
  String get sellHintsBannerTitle => 'Before you publish';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cents · $sqft sq ft';
  }

  @override
  String get sellBoundaryFitPlot => 'Fit plot';

  @override
  String get sellVideoExternalUrlInvalid =>
      'Enter a valid YouTube, Instagram Reel, or Facebook video link';

  @override
  String get sellVideoTitle => 'Short video (optional)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · auto-compressed <= 30 MB (max 50 MB)';

  @override
  String get sellVideoCancel => 'Cancel';

  @override
  String get sellVideoAttach => 'Attach';

  @override
  String get sellVideoRemoveTooltip => 'Remove video';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'Optimizing video for faster upload… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'Or YouTube / Instagram / Facebook link';

  @override
  String get sellVideoExternalUrlHelper =>
      'Any video length allowed (optional)';

  @override
  String sellerMemberSince(String dateLabel) {
    return 'Member since $dateLabel';
  }

  @override
  String get sellerActiveTab => 'Active Listings';

  @override
  String get sellerSoldTab => 'Sold';

  @override
  String get sellerSoldCountLabel => 'Sold';

  @override
  String get sellerRatingLabel => 'Rating';

  @override
  String get sellerReportSeller => 'Report Seller';

  @override
  String get sellerBlockSeller => 'Block Seller';

  @override
  String get sellerUnblockSeller => 'Unblock Seller';

  @override
  String get sellerBlockedBanner => 'You blocked this seller.';

  @override
  String get sellerReportSubmitted => 'Report submitted. Thank you.';

  @override
  String get sellerUnavailableTitle => 'This seller profile is unavailable';

  @override
  String get sellerNoActiveListings =>
      'No active listings from this seller right now.';

  @override
  String get sellerNoSoldListings => 'No sold listings yet.';

  @override
  String get sellerLoadMore => 'Load more';

  @override
  String get sellerRetry => 'Retry';

  @override
  String get sellerCancel => 'Cancel';

  @override
  String get sellerConfirm => 'Confirm';

  @override
  String get sellerBlockConfirmBody =>
      'You will no longer see listings from this seller.';

  @override
  String get sellerPhoneVerified => 'Phone Verified';

  @override
  String get sellerEmailVerified => 'Email Verified';

  @override
  String get sellerIdVerified => 'ID Verified';

  @override
  String get sellerRepliesWhenAvailable => 'Replies when available';

  @override
  String get sellerRepliesIn30Min => 'Usually replies in ~30 min';

  @override
  String get sellerRepliesWithin2Hrs => 'Usually replies within 2 hrs';

  @override
  String get sellerRepliesWithinDay => 'Usually replies within a day';

  @override
  String get sellerDealerGstVerified => 'Verified Dealer (GST)';

  @override
  String get sellerReviewsTab => 'Reviews';

  @override
  String get sellerReviewsUnavailable => 'No verified reviews yet.';

  @override
  String get sellerNoVerifiedDealReviews => 'No verified deal reviews yet.';

  @override
  String get sellerReviewTagPunctual => 'Punctual';

  @override
  String get sellerReviewTagFairPrice => 'Fair price';

  @override
  String get sellerReviewTagItemAsDescribed => 'As described';

  @override
  String get sellerReviewTagResponsive => 'Responsive';

  @override
  String get sellerReviewTagPolite => 'Polite';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14d submit window • 48h single-edit';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return 'Write verified review for $counterpartyName';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return 'Rate your deal with $counterpartyName';
  }

  @override
  String get sellerReviewCommentHint => 'Share deal experience (optional)';

  @override
  String get sellerReviewWindowClosed =>
      'The 14-day review submission window has closed.';

  @override
  String get sellerReviewSaveSingleEdit => 'Save single edit';

  @override
  String get sellerReviewSubmitVerified => 'Submit verified review';

  @override
  String get sellerReviewEditedBadge => 'Edited (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48h single-edit open';

  @override
  String get sellerReviewVerifiedWindowBadge => '14d verified deal';

  @override
  String get sellerReviewVerifiedDealBadge => 'Verified Deal';

  @override
  String get sellerReviewEditOnceButton => 'Edit once (48h)';

  @override
  String get settingsAppBarTitle => 'Settings';

  @override
  String get settingsSectionLanguage => 'Language & Region';

  @override
  String get settingsSectionAppearance => 'Appearance & Data';

  @override
  String get settingsThemeTitle => 'Theme';

  @override
  String get settingsThemeSystem => 'System';

  @override
  String get settingsThemeLight => 'Light';

  @override
  String get settingsThemeDark => 'Dark';

  @override
  String get settingsNightMapTitle => 'Night Map Mode';

  @override
  String get settingsNightMapAuto => 'Auto (6 PM–6 AM IST)';

  @override
  String get settingsNightMapDark => 'Always Dark';

  @override
  String get settingsNightMapMatch => 'Match App';

  @override
  String get settingsLowDataTitle => 'Low-Data Mode';

  @override
  String get settingsLowDataSubtitle =>
      'Use compact 320px images and disable prefetching';

  @override
  String get settingsSectionPrivacy => 'Privacy & Safety';

  @override
  String get settingsLocationPrecisionTitle => 'Default Location Precision';

  @override
  String get settingsPrecisionApprox => 'Approximate (250–600m · Recommended)';

  @override
  String get settingsPrecisionExact => 'Exact pin';

  @override
  String get settingsShowPhoneTitle => 'Show phone on approved deals';

  @override
  String get settingsBlockedUsersTitle => 'Blocked Users';

  @override
  String get settingsNoBlockedUsers => 'No blocked users.';

  @override
  String get settingsUnblock => 'Unblock';

  @override
  String get settingsSectionNotifications => 'Notifications & Quiet Hours';

  @override
  String get settingsNotifNewMatch => 'New saved search matches';

  @override
  String get settingsNotifPriceDrop => 'Price drops';

  @override
  String get settingsNotifMessages => 'Chat messages';

  @override
  String get settingsNotifOffers => 'Offers & visits';

  @override
  String get settingsNotifMarketing => 'Tips & updates';

  @override
  String get settingsQuietHoursTitle =>
      'Quiet Hours (22:00–07:00 IST · Phase 2)';

  @override
  String get settingsSectionLegal => 'Legal & Grievance Officer';

  @override
  String get settingsProhibitedTitle => 'Prohibited Items Policy';

  @override
  String get settingsGrievanceTitle => 'Grievance Officer (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'View Legal & Policy';

  @override
  String get settingsSectionAccount => 'Your Data & Account';

  @override
  String get settingsExportDataTitle => 'Export My Data (DPDP)';

  @override
  String get settingsExportQueued =>
      'Data export requested (ready within 24 hours).';

  @override
  String get settingsExportReady => 'Your data export is ready.';

  @override
  String get settingsLogoutTitle => 'Log Out';

  @override
  String get settingsLogoutAllDevices => 'Sign out from all devices';

  @override
  String get settingsDeleteAccountTitle => 'Delete Account';

  @override
  String get settingsDeleteAccountWarning =>
      'Type DELETE in uppercase to confirm permanent erasure. This cannot be undone.';

  @override
  String get settingsCancel => 'Cancel';

  @override
  String get settingsConfirmDelete => 'Permanently Delete';

  @override
  String get settingsActiveDealConflictTitle => 'Active deal in progress';

  @override
  String get settingsSectionSupportAbout => 'Support & About';

  @override
  String get settingsShareAppTitle => 'Share Sell-Ox';

  @override
  String get settingsShareAppSubtitle =>
      'Recommend the app to friends & neighbors';

  @override
  String get settingsShareSheetTitle => 'Share Sell-Ox';

  @override
  String get settingsShareButtonLabel => 'Share';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Check out Sell-Ox — a map-first hyperlocal marketplace for Kerala! Buy & sell safely nearby: $link';
  }

  @override
  String get settingsRateAppTitle => 'Rate us on Google Play';

  @override
  String get settingsRateAppSubtitle => 'Support Sell-Ox with a quick review';

  @override
  String get settingsHelpFaqTitle => 'Help & FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'Common questions and quick answers';

  @override
  String get settingsHelpFooterPrompt => 'Still need help?';

  @override
  String get settingsHelpFooterButton => 'Still need help? Send Feedback';

  @override
  String get settingsHelpGrievanceLabel => 'Grievance Officer';

  @override
  String get settingsSendFeedbackTitle => 'Send Feedback';

  @override
  String get settingsSendFeedbackSubtitle =>
      'Share bugs, ideas, or praise with our team';

  @override
  String get settingsFeedbackCategoryLabel => 'Category';

  @override
  String get settingsFeedbackCategoryBug => 'Bug';

  @override
  String get settingsFeedbackCategoryIdea => 'Idea';

  @override
  String get settingsFeedbackCategoryPraise => 'Praise';

  @override
  String get settingsFeedbackCategoryOther => 'Other';

  @override
  String get settingsFeedbackRatingLabel => 'Rating (optional)';

  @override
  String get settingsFeedbackMessageHint =>
      'Tell us what you think (min 3 characters)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'Please enter at least 3 characters.';

  @override
  String get settingsFeedbackSubmit => 'Submit Feedback';

  @override
  String get settingsFeedbackSuccessTitle => 'Thanks! Feedback received.';

  @override
  String get settingsFeedbackSuccessBody =>
      'Our team will review it to make Sell-Ox better.';

  @override
  String get settingsFeedbackError =>
      'Could not send feedback. Please try again.';

  @override
  String get settingsFeedbackRateButton => 'Rate us on Google Play';

  @override
  String get settingsFeedbackDone => 'Done';

  @override
  String get settingsConfirmExitTitle => 'Confirm before exiting';

  @override
  String get settingsConfirmExitSubtitle =>
      'Show confirmation dialog when pressing back';

  @override
  String get settingsAppVersionTitle => 'App version';

  @override
  String get settingsExitDialogTitle => 'Exit Sell-Ox?';

  @override
  String get settingsExitDialogBody => 'Do you want to exit the app?';

  @override
  String get settingsExitDialogDontAskAgain => 'Don\'t ask again';

  @override
  String get settingsExitDialogConfirm => 'Exit';

  @override
  String get settingsMoreLanguages => 'More languages';

  @override
  String get settingsFaq1Q => '1. How do map pins and privacy offset work?';

  @override
  String get settingsFaq1A =>
      'By default, listings use an approximate location offset (250–600m) so your exact home address stays private. You can adjust this default in Settings → Privacy & Safety or per listing.';

  @override
  String get settingsFaq2Q => '2. How do I post an ad with AI photo draft?';

  @override
  String get settingsFaq2A =>
      'Tap the Sell tab, take or upload photos of your item, and tap AI Draft. Sell-Ox suggests a title, category, description, and price estimate which you can review before publishing.';

  @override
  String get settingsFaq3Q =>
      '3. How do I chat, make an offer, or schedule a SafeMeetSpot visit?';

  @override
  String get settingsFaq3A =>
      'Open any listing and tap Chat. Inside the conversation you can send a structured price offer or schedule a visit at a nearby SafeMeetSpot public landmark.';

  @override
  String get settingsFaq4Q =>
      '4. How do I verify my account (Phone / DigiLocker / Dealer)?';

  @override
  String get settingsFaq4A =>
      'Go to Me → Verification. Phone verification is required before posting ads. You can optionally verify your identity via DigiLocker or submit documents for a Dealer badge.';

  @override
  String get settingsFaq5Q => '5. How do I report or block a user or listing?';

  @override
  String get settingsFaq5A =>
      'Open the listing or chat thread menu (⋮) and choose Report or Block. You can view and unblock users anytime in Settings → Privacy & Safety → Blocked Users.';

  @override
  String get settingsFaq6Q =>
      '6. How do I boost a listing with referral credits?';

  @override
  String get settingsFaq6A =>
      'Share your invite code from Me → Refer & Free Boosts. When friends join and verify, you earn credits redeemable to boost your listings for higher map and feed visibility.';

  @override
  String get settingsFaq7Q =>
      '7. How do I export or delete my account and data?';

  @override
  String get settingsFaq7A =>
      'Visit Settings → Your Data & Account. You can request a DPDP data export or permanently delete your account by typing DELETE (available once no active deals remain).';

  @override
  String get settingsFaq8Q => '8. How do I switch the app language?';

  @override
  String get settingsFaq8A =>
      'Open Settings → Language & Region to switch instantly between English and Malayalam. More Indian languages are coming soon.';

  @override
  String get settingsFaq9Q =>
      '9. What features are available for brokers and dealers?';

  @override
  String get settingsFaq9A =>
      'Verified dealers get higher active listing quotas, batch draft uploads from My Listings, a Dealer badge on their profile, and structured inventory management tools.';

  @override
  String get settingsFaq10Q => '10. How do I contact the Grievance Officer?';

  @override
  String settingsFaq10A(String email) {
    return 'Under IT Rules 2021, you can email our Grievance Officer directly at $email. We acknowledge within 24 hours and resolve within 15 days.';
  }

  @override
  String get settingsQuietHoursIstTitle => 'Quiet hours (IST)';

  @override
  String get settingsQuietHoursDisabled => 'Disabled';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'Start: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'End: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode notifications always bypass quiet hours.';
  }

  @override
  String get settingsLowDataModeTileTitle => 'Low-Data mode';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'Use compact thumb_320 image previews to save mobile data.';

  @override
  String get shellExitDialogTitle => 'Exit Sell-Ox?';

  @override
  String get shellExitDialogBody => 'Do you want to exit the app?';

  @override
  String get shellExitDialogDontAsk => 'Don\'t ask again';

  @override
  String get shellExitDialogCancel => 'Cancel';

  @override
  String get shellExitDialogConfirm => 'Exit';

  @override
  String get shellExitBackAgainHint => 'Press back again to exit';

  @override
  String get shellModePickerTitle => 'Choose Marketplace Mode';

  @override
  String get shellComingSoon => 'Coming Soon';

  @override
  String get shellComingSoonTag => 'Coming soon';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, default radius $km kilometres';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, coming soon';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'Current mode: $modeLabel. Tap to switch category mode';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI Assistant';

  @override
  String get shellNotificationsLabel => 'Notifications';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'Notifications, $count unread';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label tab';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label tab, $count unread messages';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label tab, pending verification or action';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'Create listing ($label)';
  }

  @override
  String get shellFiltersTitle => 'Filters';

  @override
  String get shellFiltersReset => 'Reset';

  @override
  String shellFiltersShowCount(int count) {
    return 'Show $count Listings';
  }

  @override
  String get shellFiltersApply => 'Apply Filters';

  @override
  String get shellFiltersEmpty => 'No additional filters for this category.';

  @override
  String get shellPlotAreaLabel => 'Plot Area';

  @override
  String get shellUnitCentsSuffix => ' (cents)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'Yes · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'Great';

  @override
  String get shellFairPriceGreat => 'Great Deal';

  @override
  String get shellFairPriceFairCompact => 'Fair';

  @override
  String get shellFairPriceFair => 'Fair Price';

  @override
  String get shellFairPriceHighCompact => 'High';

  @override
  String get shellFairPriceHigh => 'Slightly High';

  @override
  String get shellFairPriceOverpriced => 'Overpriced';

  @override
  String get shellFairPriceUnknownCompact => 'No est.';

  @override
  String get shellFairPriceUnknown => 'No Estimate';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'Fair price verdict: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'Update Required';

  @override
  String get shellForceUpdateBody =>
      'Please update Sell-Ox to the latest version on Google Play to continue using the app.';

  @override
  String get shellForceUpdateButton => 'Update on Google Play';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'Latest version: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'Total $price';
  }

  @override
  String get shellWatchlistRemove => 'Remove from watchlist';

  @override
  String get shellWatchlistAdd => 'Save to watchlist';

  @override
  String get shellListingReserved => 'Reserved';

  @override
  String shellOfflineUpdatedAge(String age) {
    return 'Updated $age';
  }

  @override
  String get shellPricePinWithBoundary => 'with plot boundary';

  @override
  String get shellPricePinPromoted => 'promoted';

  @override
  String get shellSafetyReport => 'Report';

  @override
  String get shellSafetyDismissTooltip => 'Dismiss warning';

  @override
  String get shellSafetyPrefixInfo => 'Safety tip';

  @override
  String get shellSafetyPrefixWarning => 'Safety caution';

  @override
  String get shellSafetyPrefixDanger => 'Safety warning';

  @override
  String get shellSelectOptionPlaceholder => 'Select option';

  @override
  String get shellSelectDatePlaceholder => 'Select date';

  @override
  String get shellAiSuggestedBadge => 'AI suggested';

  @override
  String get shellSearchEllipsisHint => 'Search...';

  @override
  String get shellReferralPrompt => 'Have a referral code?';

  @override
  String get shellReferralCodeLabel => 'Referral Code';

  @override
  String get verificationAppBarTitle => 'Verification & Trust';

  @override
  String get verificationRequiredForSellBanner =>
      'Verify your mobile number once to publish listings and start chats.';

  @override
  String get verificationTrustScoreTitle => 'Trust Score';

  @override
  String get verificationUnlockedTitle => 'Unlocked Privileges';

  @override
  String get verificationUnlockedPhone =>
      'Publish 20 listings · Start chats · Mint read-only PATs';

  @override
  String get verificationUnlockedBasic =>
      'Browse & save items (verify phone to sell & chat)';

  @override
  String get verificationPhoneTitle => 'Mobile Number';

  @override
  String get verificationPhoneSubtitle =>
      'Required for selling & messaging (OTP link for Google users)';

  @override
  String get verificationVerifyPhoneCta => 'Verify Phone';

  @override
  String get verificationEmailTitle => 'Email Address';

  @override
  String get verificationEmailSubtitle => '+5 trust score & account recovery';

  @override
  String get verificationVerifyEmailCta => 'Verify Email via OTP';

  @override
  String get verificationGovtIdTitle => 'Government ID (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / Passport (+20 trust score). Raw IDs are never stored.';

  @override
  String get verificationDealerGstTitle => 'Dealer GST';

  @override
  String get verificationDealerGstSubtitle =>
      'Pro storefront badge & 200 active listing limit';

  @override
  String get verificationPhase3ComingSoon => 'Coming in Phase 3';

  @override
  String get verificationStatusVerified => 'Verified';

  @override
  String get verificationStatusPending => 'Pending';

  @override
  String get verificationStatusRejected => 'Rejected';

  @override
  String get verificationStatusUnverified => 'Not verified';

  @override
  String get verificationSendOtp => 'Send OTP';

  @override
  String get verificationVerifyOtp => 'Verify Code';

  @override
  String get verificationOtpHint => '6-digit OTP';

  @override
  String verificationResendIn(int sec) {
    return 'Resend in ${sec}s';
  }

  @override
  String get verificationResend => 'Resend OTP';

  @override
  String get verificationEmailVerifiedSuccess => 'Email verified successfully!';

  @override
  String get verificationPhoneVerifiedSuccess => 'Phone number verified!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count attempts remaining';
  }

  @override
  String get verificationKycStartError =>
      'Could not start KYC verification. Please try again.';

  @override
  String get verificationKycBrowserError =>
      'Unable to open verification browser. Please try again.';

  @override
  String get verificationManualReviewSubmitted =>
      'Verification request submitted — under review. You\'ll be notified once approved.';

  @override
  String get verificationDealerSubmitted =>
      'Dealer verification submitted — under review.';

  @override
  String get verificationDealerResubmit => 'Resubmit';

  @override
  String get verificationDealerVerifyCta => 'Verify as Dealer';

  @override
  String get verificationRetry => 'Retry';

  @override
  String get verificationChangeEmail => 'Change email';

  @override
  String get verificationChangeNumber => 'Change number';

  @override
  String get verificationDealerSheetTitle => 'Dealer GST / RERA Verification';

  @override
  String get verificationDealerSheetSubtitle =>
      'Submit your business details to unlock the Pro storefront badge and higher listing limits.';

  @override
  String get verificationDealerBusinessNameLabel => 'Business Name *';

  @override
  String get verificationDealerBusinessNameHint => 'e.g. Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (Optional)';

  @override
  String get verificationDealerGstinHelper =>
      '15-character GSTIN format (e.g. 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA Registration ID (Optional)';

  @override
  String get verificationDealerSubmitting => 'Submitting...';

  @override
  String get verificationDealerSubmitCta => 'Submit for Verification';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'Driving License';

  @override
  String get verificationDocPassport => 'Passport';

  @override
  String get verificationIdVerifiedBadge => 'ID Verified';

  @override
  String get verificationGovtIdSemantic => 'Government ID KYC Verification';

  @override
  String get verificationGovtIdCardTitle => 'Government ID KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox never collects or stores raw Aadhaar or PAN numbers. Verification runs via an external tokenized KYC session.';

  @override
  String get verificationMaskedIdLabel => 'Masked ID';

  @override
  String get verificationTokenRefLabel => 'Token ref';

  @override
  String get verificationResumeKycSession => 'Resume tokenized KYC session';

  @override
  String verificationVerifyViaDoc(String doc) {
    return 'Verify via $doc';
  }
}
