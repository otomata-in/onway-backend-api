// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'Hyperlocal map-first marketplace';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'Explore';

  @override
  String get navBrowse => 'Browse';

  @override
  String get navSell => 'Sell';

  @override
  String get navDeals => 'Deals';

  @override
  String get navMe => 'Me';

  @override
  String get modeAll => 'All Items';

  @override
  String get modeRealEstate => 'Real Estate';

  @override
  String get modeMotors => 'Motors';

  @override
  String get modeGadgets => 'Mobiles & Gadgets';

  @override
  String get modeAppliances => 'Home Appliances';

  @override
  String get modeFurniture => 'Furniture & Home';

  @override
  String get modeFashion => 'Fashion & Lifestyle';

  @override
  String get modeHobbies => 'Hobbies, Books & Sports';

  @override
  String get modePets => 'Pets & Supplies';

  @override
  String get modeCommercial => 'Commercial & Industrial';

  @override
  String get modeFree => 'Free & Giveaway';

  @override
  String get actionRetry => 'Retry';

  @override
  String get actionCancel => 'Cancel';

  @override
  String get actionConfirm => 'Confirm';

  @override
  String get actionSave => 'Save';

  @override
  String get actionApply => 'Apply';

  @override
  String get actionReset => 'Reset All';

  @override
  String get actionClose => 'Close';

  @override
  String get actionBack => 'Back';

  @override
  String get actionNext => 'Next';

  @override
  String get actionContinue => 'Continue';

  @override
  String get actionSearch => 'Search';

  @override
  String get actionFilter => 'Filters';

  @override
  String get actionSort => 'Sort';

  @override
  String get actionShare => 'Share';

  @override
  String get actionReport => 'Report';

  @override
  String get actionApprove => 'Approve';

  @override
  String get actionReject => 'Reject';

  @override
  String get actionListView => 'List View';

  @override
  String get actionMapView => 'Map View';

  @override
  String get searchPlaceholder =>
      'Search \'activa kazhakootam\' or \'വീട് കഴക്കൂട്ടം\'';

  @override
  String get searchThisArea => 'Search this area';

  @override
  String get verdictGreatDeal => 'Great Deal';

  @override
  String get verdictFairPrice => 'Fair Price';

  @override
  String get verdictAboveMarket => 'Above Market';

  @override
  String get verdictOverpriced => 'Overpriced';

  @override
  String get verdictUnknown => 'No Estimate';

  @override
  String get badgePromoted => 'Promoted';

  @override
  String get badgeVerified => 'Verified';

  @override
  String get badgeTakenInApp => 'Photo taken in Sell-Ox';

  @override
  String get badgeNegotiable => 'Negotiable';

  @override
  String get priceFree => 'Free';

  @override
  String get pricePerMonthSuffix => '/mo';

  @override
  String get pricePerCentSuffix => '/cent';

  @override
  String get pricePerSqftSuffix => '/sqft';

  @override
  String get pricePerAcreSuffix => '/acre';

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
  String get onboardingUseDefaultArea => 'Use Technopark (Default Area)';

  @override
  String get onboardingLocalitySearchHint => 'Search area (e.g. Kazhakkoottam)';

  @override
  String get onboardingLocationDenied =>
      'Location permission not granted. Pick your neighbourhood below or explore Technopark.';

  @override
  String get onboardingLocationOpenSettings => 'Open App Settings';

  @override
  String get onboardingLocationOffline => 'Offline — quick Kerala areas shown';

  @override
  String get onboardingLocationEmpty =>
      'No matching area found. Try \'Kazhakkoottam\' or use Technopark default.';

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
}
