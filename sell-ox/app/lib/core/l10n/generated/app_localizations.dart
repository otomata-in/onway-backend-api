import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_ml.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'generated/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
      : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
    delegate,
    GlobalMaterialLocalizations.delegate,
    GlobalCupertinoLocalizations.delegate,
    GlobalWidgetsLocalizations.delegate,
  ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('ml')
  ];

  /// Canonical brand display name
  ///
  /// In en, this message translates to:
  /// **'Sell-Ox'**
  String get appTitle;

  /// Short brand tagline
  ///
  /// In en, this message translates to:
  /// **'Hyperlocal map-first marketplace'**
  String get appTagline;

  /// No description provided for @languageEnglish.
  ///
  /// In en, this message translates to:
  /// **'English'**
  String get languageEnglish;

  /// No description provided for @languageMalayalam.
  ///
  /// In en, this message translates to:
  /// **'മലയാളം'**
  String get languageMalayalam;

  /// No description provided for @navExplore.
  ///
  /// In en, this message translates to:
  /// **'Explore'**
  String get navExplore;

  /// No description provided for @navBrowse.
  ///
  /// In en, this message translates to:
  /// **'Browse'**
  String get navBrowse;

  /// No description provided for @navSell.
  ///
  /// In en, this message translates to:
  /// **'Sell'**
  String get navSell;

  /// No description provided for @navDeals.
  ///
  /// In en, this message translates to:
  /// **'Deals'**
  String get navDeals;

  /// No description provided for @navMe.
  ///
  /// In en, this message translates to:
  /// **'Me'**
  String get navMe;

  /// No description provided for @modeAll.
  ///
  /// In en, this message translates to:
  /// **'All Items'**
  String get modeAll;

  /// No description provided for @modeRealEstate.
  ///
  /// In en, this message translates to:
  /// **'Real Estate'**
  String get modeRealEstate;

  /// No description provided for @modeMotors.
  ///
  /// In en, this message translates to:
  /// **'Motors'**
  String get modeMotors;

  /// No description provided for @modeGadgets.
  ///
  /// In en, this message translates to:
  /// **'Mobiles & Gadgets'**
  String get modeGadgets;

  /// No description provided for @modeAppliances.
  ///
  /// In en, this message translates to:
  /// **'Home Appliances'**
  String get modeAppliances;

  /// No description provided for @modeFurniture.
  ///
  /// In en, this message translates to:
  /// **'Furniture & Home'**
  String get modeFurniture;

  /// No description provided for @modeFashion.
  ///
  /// In en, this message translates to:
  /// **'Fashion & Lifestyle'**
  String get modeFashion;

  /// No description provided for @modeHobbies.
  ///
  /// In en, this message translates to:
  /// **'Hobbies, Books & Sports'**
  String get modeHobbies;

  /// No description provided for @modePets.
  ///
  /// In en, this message translates to:
  /// **'Pets & Supplies'**
  String get modePets;

  /// No description provided for @modeCommercial.
  ///
  /// In en, this message translates to:
  /// **'Commercial & Industrial'**
  String get modeCommercial;

  /// No description provided for @modeFree.
  ///
  /// In en, this message translates to:
  /// **'Free & Giveaway'**
  String get modeFree;

  /// No description provided for @actionRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get actionRetry;

  /// No description provided for @actionCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get actionCancel;

  /// No description provided for @actionConfirm.
  ///
  /// In en, this message translates to:
  /// **'Confirm'**
  String get actionConfirm;

  /// No description provided for @actionSave.
  ///
  /// In en, this message translates to:
  /// **'Save'**
  String get actionSave;

  /// No description provided for @actionApply.
  ///
  /// In en, this message translates to:
  /// **'Apply'**
  String get actionApply;

  /// No description provided for @actionReset.
  ///
  /// In en, this message translates to:
  /// **'Reset All'**
  String get actionReset;

  /// No description provided for @actionClose.
  ///
  /// In en, this message translates to:
  /// **'Close'**
  String get actionClose;

  /// No description provided for @actionBack.
  ///
  /// In en, this message translates to:
  /// **'Back'**
  String get actionBack;

  /// No description provided for @actionNext.
  ///
  /// In en, this message translates to:
  /// **'Next'**
  String get actionNext;

  /// No description provided for @actionContinue.
  ///
  /// In en, this message translates to:
  /// **'Continue'**
  String get actionContinue;

  /// No description provided for @actionSearch.
  ///
  /// In en, this message translates to:
  /// **'Search'**
  String get actionSearch;

  /// No description provided for @actionFilter.
  ///
  /// In en, this message translates to:
  /// **'Filters'**
  String get actionFilter;

  /// No description provided for @actionSort.
  ///
  /// In en, this message translates to:
  /// **'Sort'**
  String get actionSort;

  /// No description provided for @actionShare.
  ///
  /// In en, this message translates to:
  /// **'Share'**
  String get actionShare;

  /// No description provided for @actionReport.
  ///
  /// In en, this message translates to:
  /// **'Report'**
  String get actionReport;

  /// No description provided for @actionApprove.
  ///
  /// In en, this message translates to:
  /// **'Approve'**
  String get actionApprove;

  /// No description provided for @actionReject.
  ///
  /// In en, this message translates to:
  /// **'Reject'**
  String get actionReject;

  /// No description provided for @actionListView.
  ///
  /// In en, this message translates to:
  /// **'List View'**
  String get actionListView;

  /// No description provided for @actionMapView.
  ///
  /// In en, this message translates to:
  /// **'Map View'**
  String get actionMapView;

  /// No description provided for @searchPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Search \'activa kazhakootam\' or \'വീട് കഴക്കൂട്ടം\''**
  String get searchPlaceholder;

  /// No description provided for @searchThisArea.
  ///
  /// In en, this message translates to:
  /// **'Search this area'**
  String get searchThisArea;

  /// No description provided for @verdictGreatDeal.
  ///
  /// In en, this message translates to:
  /// **'Great Deal'**
  String get verdictGreatDeal;

  /// No description provided for @verdictFairPrice.
  ///
  /// In en, this message translates to:
  /// **'Fair Price'**
  String get verdictFairPrice;

  /// No description provided for @verdictAboveMarket.
  ///
  /// In en, this message translates to:
  /// **'Above Market'**
  String get verdictAboveMarket;

  /// No description provided for @verdictOverpriced.
  ///
  /// In en, this message translates to:
  /// **'Overpriced'**
  String get verdictOverpriced;

  /// No description provided for @verdictUnknown.
  ///
  /// In en, this message translates to:
  /// **'No Estimate'**
  String get verdictUnknown;

  /// No description provided for @badgePromoted.
  ///
  /// In en, this message translates to:
  /// **'Promoted'**
  String get badgePromoted;

  /// No description provided for @badgeVerified.
  ///
  /// In en, this message translates to:
  /// **'Verified'**
  String get badgeVerified;

  /// No description provided for @badgeTakenInApp.
  ///
  /// In en, this message translates to:
  /// **'Photo taken in Sell-Ox'**
  String get badgeTakenInApp;

  /// No description provided for @badgeNegotiable.
  ///
  /// In en, this message translates to:
  /// **'Negotiable'**
  String get badgeNegotiable;

  /// No description provided for @priceFree.
  ///
  /// In en, this message translates to:
  /// **'Free'**
  String get priceFree;

  /// No description provided for @pricePerMonthSuffix.
  ///
  /// In en, this message translates to:
  /// **'/mo'**
  String get pricePerMonthSuffix;

  /// No description provided for @pricePerCentSuffix.
  ///
  /// In en, this message translates to:
  /// **'/cent'**
  String get pricePerCentSuffix;

  /// No description provided for @pricePerSqftSuffix.
  ///
  /// In en, this message translates to:
  /// **'/sqft'**
  String get pricePerSqftSuffix;

  /// No description provided for @pricePerAcreSuffix.
  ///
  /// In en, this message translates to:
  /// **'/acre'**
  String get pricePerAcreSuffix;

  /// No description provided for @distanceMeters.
  ///
  /// In en, this message translates to:
  /// **'{meters} m'**
  String distanceMeters(int meters);

  /// No description provided for @distanceKilometers.
  ///
  /// In en, this message translates to:
  /// **'{km} km'**
  String distanceKilometers(String km);

  /// No description provided for @radiusKilometersLabel.
  ///
  /// In en, this message translates to:
  /// **'{km} km radius'**
  String radiusKilometersLabel(int km);

  /// No description provided for @approximateAreaHint.
  ///
  /// In en, this message translates to:
  /// **'Approximate area (~{meters} m)'**
  String approximateAreaHint(int meters);

  /// No description provided for @listingsInViewCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =0{No listings in view} =1{1 listing in view} other{{count} listings in view}}'**
  String listingsInViewCount(int count);

  /// No description provided for @timeJustNow.
  ///
  /// In en, this message translates to:
  /// **'Just now'**
  String get timeJustNow;

  /// No description provided for @timeMinutesAgo.
  ///
  /// In en, this message translates to:
  /// **'{minutes}m ago'**
  String timeMinutesAgo(int minutes);

  /// No description provided for @timeHoursAgo.
  ///
  /// In en, this message translates to:
  /// **'{hours}h ago'**
  String timeHoursAgo(int hours);

  /// No description provided for @timeDaysAgo.
  ///
  /// In en, this message translates to:
  /// **'{days}d ago'**
  String timeDaysAgo(int days);

  /// No description provided for @statusOfflineBanner.
  ///
  /// In en, this message translates to:
  /// **'You are offline. Showing cached listings.'**
  String get statusOfflineBanner;

  /// No description provided for @errorGeneric.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong. Please try again.'**
  String get errorGeneric;

  /// No description provided for @errorNetwork.
  ///
  /// In en, this message translates to:
  /// **'Unable to connect. Check your internet connection.'**
  String get errorNetwork;

  /// No description provided for @errorUnauthorized.
  ///
  /// In en, this message translates to:
  /// **'Please sign in to continue.'**
  String get errorUnauthorized;

  /// No description provided for @errorNotFound.
  ///
  /// In en, this message translates to:
  /// **'The requested item could not be found.'**
  String get errorNotFound;

  /// No description provided for @errorRateLimited.
  ///
  /// In en, this message translates to:
  /// **'Too many requests. Please wait a moment.'**
  String get errorRateLimited;

  /// No description provided for @splashContinueOffline.
  ///
  /// In en, this message translates to:
  /// **'Continue Offline'**
  String get splashContinueOffline;

  /// No description provided for @splashContinueAsGuest.
  ///
  /// In en, this message translates to:
  /// **'Continue as Guest'**
  String get splashContinueAsGuest;

  /// No description provided for @splashTakingLonger.
  ///
  /// In en, this message translates to:
  /// **'Taking longer than usual to connect'**
  String get splashTakingLonger;

  /// No description provided for @forceUpdateTitle.
  ///
  /// In en, this message translates to:
  /// **'Update required'**
  String get forceUpdateTitle;

  /// No description provided for @forceUpdateBody.
  ///
  /// In en, this message translates to:
  /// **'A newer version of Sell-Ox is required to keep using the marketplace safely.'**
  String get forceUpdateBody;

  /// No description provided for @forceUpdateButton.
  ///
  /// In en, this message translates to:
  /// **'Update App'**
  String get forceUpdateButton;

  /// No description provided for @suspendedTitle.
  ///
  /// In en, this message translates to:
  /// **'Account suspended'**
  String get suspendedTitle;

  /// No description provided for @suspendedBody.
  ///
  /// In en, this message translates to:
  /// **'Your account has been temporarily suspended. Contact our Grievance Officer if you believe this is a mistake.'**
  String get suspendedBody;

  /// No description provided for @suspendedContactGrievance.
  ///
  /// In en, this message translates to:
  /// **'Contact Grievance Officer'**
  String get suspendedContactGrievance;

  /// No description provided for @suspendedBackToGuest.
  ///
  /// In en, this message translates to:
  /// **'Browse as Guest'**
  String get suspendedBackToGuest;

  /// No description provided for @onboardingSkip.
  ///
  /// In en, this message translates to:
  /// **'Skip'**
  String get onboardingSkip;

  /// No description provided for @onboardingLanguageTitle.
  ///
  /// In en, this message translates to:
  /// **'Choose your language'**
  String get onboardingLanguageTitle;

  /// No description provided for @onboardingLanguageSubtitle.
  ///
  /// In en, this message translates to:
  /// **'You can change this anytime in Settings.'**
  String get onboardingLanguageSubtitle;

  /// No description provided for @onboardingLocationTitle.
  ///
  /// In en, this message translates to:
  /// **'Find listings near you'**
  String get onboardingLocationTitle;

  /// No description provided for @onboardingLocationSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Foreground-only location shows listings within 5–15 km around you. Never tracked in the background.'**
  String get onboardingLocationSubtitle;

  /// No description provided for @onboardingAllowLocation.
  ///
  /// In en, this message translates to:
  /// **'Allow Location'**
  String get onboardingAllowLocation;

  /// No description provided for @onboardingUseDefaultArea.
  ///
  /// In en, this message translates to:
  /// **'Use Technopark (Default Area)'**
  String get onboardingUseDefaultArea;

  /// No description provided for @onboardingLocalitySearchHint.
  ///
  /// In en, this message translates to:
  /// **'Search area (e.g. Kazhakkoottam)'**
  String get onboardingLocalitySearchHint;

  /// No description provided for @onboardingLocationDenied.
  ///
  /// In en, this message translates to:
  /// **'Location permission not granted. Pick your neighbourhood below or explore Technopark.'**
  String get onboardingLocationDenied;

  /// No description provided for @onboardingLocationOpenSettings.
  ///
  /// In en, this message translates to:
  /// **'Open App Settings'**
  String get onboardingLocationOpenSettings;

  /// No description provided for @onboardingLocationOffline.
  ///
  /// In en, this message translates to:
  /// **'Offline — quick Kerala areas shown'**
  String get onboardingLocationOffline;

  /// No description provided for @onboardingLocationEmpty.
  ///
  /// In en, this message translates to:
  /// **'No matching area found. Try \'Kazhakkoottam\' or use Technopark default.'**
  String get onboardingLocationEmpty;

  /// No description provided for @onboardingModesTitle.
  ///
  /// In en, this message translates to:
  /// **'What are you looking for today?'**
  String get onboardingModesTitle;

  /// No description provided for @onboardingModesSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Pick one or more categories to personalize your home screen.'**
  String get onboardingModesSubtitle;

  /// No description provided for @onboardingAiTitle.
  ///
  /// In en, this message translates to:
  /// **'Connect your AI assistant'**
  String get onboardingAiTitle;

  /// No description provided for @onboardingAiSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Search listings, compare prices, and get alerts from Claude, Gemini, ChatGPT, or Cursor via MCP.'**
  String get onboardingAiSubtitle;

  /// No description provided for @onboardingSignInConnectAi.
  ///
  /// In en, this message translates to:
  /// **'Sign in & Connect AI'**
  String get onboardingSignInConnectAi;

  /// No description provided for @onboardingStartExploring.
  ///
  /// In en, this message translates to:
  /// **'Start Exploring'**
  String get onboardingStartExploring;

  /// No description provided for @authSignInTitle.
  ///
  /// In en, this message translates to:
  /// **'Sign in to Sell-Ox'**
  String get authSignInTitle;

  /// No description provided for @authSignInSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Verify with your phone number or Google to continue.'**
  String get authSignInSubtitle;

  /// No description provided for @authReasonDeals.
  ///
  /// In en, this message translates to:
  /// **'Sign in to chat safely without sharing your number.'**
  String get authReasonDeals;

  /// No description provided for @authReasonSell.
  ///
  /// In en, this message translates to:
  /// **'Verify your number to post listings.'**
  String get authReasonSell;

  /// No description provided for @authReasonDefault.
  ///
  /// In en, this message translates to:
  /// **'Sign in to save items, chat, and make offers.'**
  String get authReasonDefault;

  /// No description provided for @authMobileNumberLabel.
  ///
  /// In en, this message translates to:
  /// **'Mobile number'**
  String get authMobileNumberLabel;

  /// No description provided for @authMobileNumberHint.
  ///
  /// In en, this message translates to:
  /// **'10-digit mobile number'**
  String get authMobileNumberHint;

  /// No description provided for @authMobileNumberInvalid.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid mobile number.'**
  String get authMobileNumberInvalid;

  /// No description provided for @authSendOtp.
  ///
  /// In en, this message translates to:
  /// **'Send 6-Digit OTP'**
  String get authSendOtp;

  /// No description provided for @authSendingOtp.
  ///
  /// In en, this message translates to:
  /// **'Sending code...'**
  String get authSendingOtp;

  /// No description provided for @authOr.
  ///
  /// In en, this message translates to:
  /// **'OR'**
  String get authOr;

  /// No description provided for @authContinueWithGoogle.
  ///
  /// In en, this message translates to:
  /// **'Continue with Google'**
  String get authContinueWithGoogle;

  /// No description provided for @authGoogleUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Google Sign-In is not configured on this build.'**
  String get authGoogleUnavailable;

  /// No description provided for @authDpdpNotice.
  ///
  /// In en, this message translates to:
  /// **'By continuing, you agree to Sell-Ox Terms & Privacy Policy (DPDP Act compliant).'**
  String get authDpdpNotice;

  /// No description provided for @authOtpTitle.
  ///
  /// In en, this message translates to:
  /// **'Verify your number'**
  String get authOtpTitle;

  /// No description provided for @authOtpSentTo.
  ///
  /// In en, this message translates to:
  /// **'Enter the 6-digit code sent to {phone}'**
  String authOtpSentTo(String phone);

  /// No description provided for @authOtpVerifyButton.
  ///
  /// In en, this message translates to:
  /// **'Verify & Continue'**
  String get authOtpVerifyButton;

  /// No description provided for @authOtpVerifying.
  ///
  /// In en, this message translates to:
  /// **'Verifying...'**
  String get authOtpVerifying;

  /// No description provided for @authOtpResendIn.
  ///
  /// In en, this message translates to:
  /// **'Resend OTP in {seconds}s'**
  String authOtpResendIn(int seconds);

  /// No description provided for @authOtpResendButton.
  ///
  /// In en, this message translates to:
  /// **'Resend OTP'**
  String get authOtpResendButton;

  /// No description provided for @authOtpExpiresIn.
  ///
  /// In en, this message translates to:
  /// **'Code expires in {time}'**
  String authOtpExpiresIn(String time);

  /// No description provided for @authOtpExpired.
  ///
  /// In en, this message translates to:
  /// **'OTP expired. Please request a new code.'**
  String get authOtpExpired;

  /// No description provided for @authOtpInvalid.
  ///
  /// In en, this message translates to:
  /// **'Incorrect code. Please try again.'**
  String get authOtpInvalid;

  /// No description provided for @authOtpInvalidAttempts.
  ///
  /// In en, this message translates to:
  /// **'Incorrect code. {remaining} attempts left.'**
  String authOtpInvalidAttempts(int remaining);

  /// No description provided for @authOtpTooManyAttempts.
  ///
  /// In en, this message translates to:
  /// **'Too many OTP attempts. Try again in {seconds}s or use Google.'**
  String authOtpTooManyAttempts(int seconds);

  /// No description provided for @authUseGoogleInstead.
  ///
  /// In en, this message translates to:
  /// **'Use Google Sign-In instead'**
  String get authUseGoogleInstead;

  /// No description provided for @authNoInternet.
  ///
  /// In en, this message translates to:
  /// **'No internet connection. Connect to sign in.'**
  String get authNoInternet;

  /// No description provided for @placeholderComingSoon.
  ///
  /// In en, this message translates to:
  /// **'Coming soon in this phase.'**
  String get placeholderComingSoon;

  /// No description provided for @navExploreSemantic.
  ///
  /// In en, this message translates to:
  /// **'Explore map tab'**
  String get navExploreSemantic;

  /// No description provided for @navBrowseSemantic.
  ///
  /// In en, this message translates to:
  /// **'Browse list tab'**
  String get navBrowseSemantic;

  /// No description provided for @navSellSemantic.
  ///
  /// In en, this message translates to:
  /// **'Create listing (Sell)'**
  String get navSellSemantic;

  /// No description provided for @navDealsSemantic.
  ///
  /// In en, this message translates to:
  /// **'Deals tab'**
  String get navDealsSemantic;

  /// No description provided for @navMeSemantic.
  ///
  /// In en, this message translates to:
  /// **'Me profile tab'**
  String get navMeSemantic;

  /// No description provided for @actionEdit.
  ///
  /// In en, this message translates to:
  /// **'Edit'**
  String get actionEdit;

  /// No description provided for @actionDelete.
  ///
  /// In en, this message translates to:
  /// **'Delete'**
  String get actionDelete;

  /// No description provided for @actionViewAll.
  ///
  /// In en, this message translates to:
  /// **'View all'**
  String get actionViewAll;

  /// No description provided for @actionChat.
  ///
  /// In en, this message translates to:
  /// **'Chat'**
  String get actionChat;

  /// No description provided for @actionMakeOffer.
  ///
  /// In en, this message translates to:
  /// **'Make Offer'**
  String get actionMakeOffer;

  /// No description provided for @actionClear.
  ///
  /// In en, this message translates to:
  /// **'Clear'**
  String get actionClear;

  /// No description provided for @actionDone.
  ///
  /// In en, this message translates to:
  /// **'Done'**
  String get actionDone;

  /// No description provided for @actionCopy.
  ///
  /// In en, this message translates to:
  /// **'Copy'**
  String get actionCopy;

  /// No description provided for @actionCopied.
  ///
  /// In en, this message translates to:
  /// **'Copied'**
  String get actionCopied;

  /// No description provided for @actionSignIn.
  ///
  /// In en, this message translates to:
  /// **'Sign in'**
  String get actionSignIn;

  /// No description provided for @actionSignOut.
  ///
  /// In en, this message translates to:
  /// **'Sign out'**
  String get actionSignOut;

  /// No description provided for @statusLoading.
  ///
  /// In en, this message translates to:
  /// **'Loading...'**
  String get statusLoading;

  /// No description provided for @statusEmpty.
  ///
  /// In en, this message translates to:
  /// **'Nothing to show yet'**
  String get statusEmpty;

  /// No description provided for @statusOfflineShort.
  ///
  /// In en, this message translates to:
  /// **'Offline'**
  String get statusOfflineShort;

  /// No description provided for @statusDraft.
  ///
  /// In en, this message translates to:
  /// **'Draft'**
  String get statusDraft;

  /// No description provided for @statusSold.
  ///
  /// In en, this message translates to:
  /// **'Sold'**
  String get statusSold;

  /// No description provided for @statusReserved.
  ///
  /// In en, this message translates to:
  /// **'Reserved'**
  String get statusReserved;

  /// No description provided for @statusExpired.
  ///
  /// In en, this message translates to:
  /// **'Expired'**
  String get statusExpired;

  /// No description provided for @dealsUnreadCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =0{No unread messages} =1{1 unread message} other{{count} unread messages}}'**
  String dealsUnreadCount(int count);

  /// No description provided for @pendingActionsCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =0{No pending approvals} =1{1 pending approval} other{{count} pending approvals}}'**
  String pendingActionsCount(int count);

  /// No description provided for @photosCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =0{No photos} =1{1 photo} other{{count} photos}}'**
  String photosCount(int count);

  /// No description provided for @agentActionsTitle.
  ///
  /// In en, this message translates to:
  /// **'AI Action Approvals'**
  String get agentActionsTitle;

  /// No description provided for @agentActionsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Review and approve actions requested by your connected AI assistant.'**
  String get agentActionsSubtitle;

  /// No description provided for @assistantTitle.
  ///
  /// In en, this message translates to:
  /// **'Sell-Ox Assistant'**
  String get assistantTitle;

  /// No description provided for @assistantSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Ask in English or Malayalam to find listings, compare prices, or set alerts.'**
  String get assistantSubtitle;

  /// No description provided for @searchImageTitle.
  ///
  /// In en, this message translates to:
  /// **'Visual Search'**
  String get searchImageTitle;

  /// No description provided for @searchImageSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Take or pick a photo to find similar listings nearby.'**
  String get searchImageSubtitle;

  /// No description provided for @sellVerifyPhonePrompt.
  ///
  /// In en, this message translates to:
  /// **'Verify your phone number before posting a listing.'**
  String get sellVerifyPhonePrompt;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'ml'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'ml':
      return AppLocalizationsMl();
  }

  throw FlutterError(
      'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
      'an issue with the localizations generation tool. Please file an issue '
      'on GitHub with a reproducible sample app and the gen-l10n configuration '
      'that was used.');
}
