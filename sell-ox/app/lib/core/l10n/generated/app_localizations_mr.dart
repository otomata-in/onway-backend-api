// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Marathi (`mr`).
class AppLocalizationsMr extends AppLocalizations {
  AppLocalizationsMr([String locale = 'mr']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'Hyperlocal map-first marketplace';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'शोधा';

  @override
  String get navBrowse => 'ब्राउझ';

  @override
  String get navSell => 'विका';

  @override
  String get navDeals => 'डील्स';

  @override
  String get navMe => 'मी';

  @override
  String get modeAll => 'सर्व वस्तू';

  @override
  String get modeRealEstate => 'रिअल इस्टेट';

  @override
  String get modeMotors => 'वाहने';

  @override
  String get modeGadgets => 'मोबाइल आणि गॅझेट्स';

  @override
  String get modeAppliances => 'घरगुती उपकरणे';

  @override
  String get modeFurniture => 'फर्निचर आणि घर';

  @override
  String get modeFashion => 'फॅशन आणि लाइफस्टाइल';

  @override
  String get modeHobbies => 'छंद, पुस्तके आणि खेळ';

  @override
  String get modePets => 'पाळीव प्राणी आणि साहित्य';

  @override
  String get modeCommercial => 'व्यावसायिक आणि औद्योगिक';

  @override
  String get modeFree => 'मोफत';

  @override
  String get actionRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get actionCancel => 'रद्द करा';

  @override
  String get actionConfirm => 'निश्चित करा';

  @override
  String get actionSave => 'जतन करा';

  @override
  String get actionApply => 'लागू करा';

  @override
  String get actionReset => 'सर्व रीसेट करा';

  @override
  String get actionClose => 'बंद करा';

  @override
  String get actionBack => 'मागे';

  @override
  String get actionNext => 'पुढे';

  @override
  String get actionContinue => 'सुरू ठेवा';

  @override
  String get actionSearch => 'शोधा';

  @override
  String get actionFilter => 'फिल्टर';

  @override
  String get actionSort => 'क्रमवारी';

  @override
  String get actionShare => 'शेअर करा';

  @override
  String get actionReport => 'तक्रार करा';

  @override
  String get actionApprove => 'मंजूर करा';

  @override
  String get actionReject => 'नाकारा';

  @override
  String get actionListView => 'यादी दृश्य';

  @override
  String get actionMapView => 'नकाशा दृश्य';

  @override
  String get searchPlaceholder =>
      'Search \'activa kazhakootam\' or \'വീട് കഴക്കൂട്ടം\'';

  @override
  String get searchThisArea => 'या भागात शोधा';

  @override
  String get verdictGreatDeal => 'उत्तम डील';

  @override
  String get verdictFairPrice => 'योग्य किंमत';

  @override
  String get verdictAboveMarket => 'बाजारापेक्षा जास्त';

  @override
  String get verdictOverpriced => 'खूप महाग';

  @override
  String get verdictUnknown => 'अंदाज नाही';

  @override
  String get badgePromoted => 'प्रमोटेड';

  @override
  String get badgeVerified => 'सत्यापित';

  @override
  String get badgeTakenInApp => 'Sell-Ox मध्ये घेतलेला फोटो';

  @override
  String get badgeNegotiable => 'किंमत कमी-जास्त होऊ शकते';

  @override
  String get priceFree => 'मोफत';

  @override
  String get pricePerMonthSuffix => '/महिना';

  @override
  String get pricePerCentSuffix => '/सेंट';

  @override
  String get pricePerSqftSuffix => '/चौ.फूट';

  @override
  String get pricePerAcreSuffix => '/एकर';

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
  String get statusOfflineBanner => 'You are offline. Showing cached listings.';

  @override
  String get errorGeneric => 'Something went wrong. Please try again.';

  @override
  String get errorNetwork =>
      'Unable to connect. Check your internet connection.';

  @override
  String get errorUnauthorized => 'Please sign in to continue.';

  @override
  String get errorNotFound => 'The requested item could not be found.';

  @override
  String get errorRateLimited => 'Too many requests. Please wait a moment.';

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
  String get authSignInTitle => 'Sign in to Sell-Ox';

  @override
  String get authSignInSubtitle =>
      'Verify with your phone number or Google to continue.';

  @override
  String get authReasonDeals =>
      'Sign in to chat safely without sharing your number.';

  @override
  String get authReasonSell => 'Verify your number to post listings.';

  @override
  String get authReasonDefault =>
      'Sign in to save items, chat, and make offers.';

  @override
  String get authMobileNumberLabel => 'Mobile number';

  @override
  String get authMobileNumberHint => '10-digit mobile number';

  @override
  String get authMobileNumberInvalid => 'Enter a valid mobile number.';

  @override
  String get authSendOtp => 'Send 6-Digit OTP';

  @override
  String get authSendingOtp => 'Sending code...';

  @override
  String get authOr => 'OR';

  @override
  String get authContinueWithGoogle => 'Continue with Google';

  @override
  String get authGoogleUnavailable =>
      'Google Sign-In is not configured on this build.';

  @override
  String get authDpdpNotice =>
      'By continuing, you agree to Sell-Ox Terms & Privacy Policy (DPDP Act compliant).';

  @override
  String get authOtpTitle => 'Verify your number';

  @override
  String authOtpSentTo(String phone) {
    return 'Enter the 6-digit code sent to $phone';
  }

  @override
  String get authOtpVerifyButton => 'Verify & Continue';

  @override
  String get authOtpVerifying => 'Verifying...';

  @override
  String authOtpResendIn(int seconds) {
    return 'Resend OTP in ${seconds}s';
  }

  @override
  String get authOtpResendButton => 'Resend OTP';

  @override
  String authOtpExpiresIn(String time) {
    return 'Code expires in $time';
  }

  @override
  String get authOtpExpired => 'OTP expired. Please request a new code.';

  @override
  String get authOtpInvalid => 'Incorrect code. Please try again.';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'Incorrect code. $remaining attempts left.';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'Too many OTP attempts. Try again in ${seconds}s or use Google.';
  }

  @override
  String get authUseGoogleInstead => 'Use Google Sign-In instead';

  @override
  String get authNoInternet => 'No internet connection. Connect to sign in.';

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
  String get statusLoading => 'Loading...';

  @override
  String get statusEmpty => 'Nothing to show yet';

  @override
  String get statusOfflineShort => 'Offline';

  @override
  String get statusDraft => 'Draft';

  @override
  String get statusSold => 'Sold';

  @override
  String get statusReserved => 'Reserved';

  @override
  String get statusExpired => 'Expired';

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
  String get languagePickerTitle => 'भाषा निवडा';

  @override
  String get languageSearchHint => 'भाषा शोधा';

  @override
  String get languageBetaBadge => 'बीटा';

  @override
  String get languageListingNote =>
      'लिस्टिंग इंग्रजीमध्ये लिहिल्या जातात. श्रेणी आणि लेबले तुमच्या भाषेत दिसतात.';

  @override
  String get languageComingSoonHeader => 'Coming soon';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language is coming soon — showing $fallback for now.';
  }
}
