import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_as.dart';
import 'app_localizations_bn.dart';
import 'app_localizations_brx.dart';
import 'app_localizations_doi.dart';
import 'app_localizations_en.dart';
import 'app_localizations_gu.dart';
import 'app_localizations_hi.dart';
import 'app_localizations_kn.dart';
import 'app_localizations_kok.dart';
import 'app_localizations_ks.dart';
import 'app_localizations_mai.dart';
import 'app_localizations_ml.dart';
import 'app_localizations_mni.dart';
import 'app_localizations_mr.dart';
import 'app_localizations_ne.dart';
import 'app_localizations_or.dart';
import 'app_localizations_pa.dart';
import 'app_localizations_sa.dart';
import 'app_localizations_sat.dart';
import 'app_localizations_sd.dart';
import 'app_localizations_ta.dart';
import 'app_localizations_te.dart';
import 'app_localizations_ur.dart';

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
    Locale('as'),
    Locale('bn'),
    Locale('brx'),
    Locale('doi'),
    Locale('en'),
    Locale('gu'),
    Locale('hi'),
    Locale('kn'),
    Locale('kok'),
    Locale('ks'),
    Locale('mai'),
    Locale('ml'),
    Locale('mni'),
    Locale('mr'),
    Locale('ne'),
    Locale('or'),
    Locale('pa'),
    Locale('sa'),
    Locale('sat'),
    Locale('sd'),
    Locale('ta'),
    Locale('te'),
    Locale('ur')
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
  /// **'Use Default City (Bengaluru)'**
  String get onboardingUseDefaultArea;

  /// No description provided for @onboardingLocalitySearchHint.
  ///
  /// In en, this message translates to:
  /// **'Search city or area (e.g. Bengaluru, Kochi)'**
  String get onboardingLocalitySearchHint;

  /// No description provided for @onboardingLocationDenied.
  ///
  /// In en, this message translates to:
  /// **'Location permission not granted. Pick your city below or continue with default area.'**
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
  /// **'No matching area found. Try \'Bengaluru\', \'Mumbai\', or \'Kochi\'.'**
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

  /// No description provided for @offerTitle.
  ///
  /// In en, this message translates to:
  /// **'Offers'**
  String get offerTitle;

  /// No description provided for @offerSendTitle.
  ///
  /// In en, this message translates to:
  /// **'Make an Offer'**
  String get offerSendTitle;

  /// No description provided for @offerCounterTitle.
  ///
  /// In en, this message translates to:
  /// **'Counter Offer'**
  String get offerCounterTitle;

  /// No description provided for @offerAmountLabel.
  ///
  /// In en, this message translates to:
  /// **'Offer amount (₹)'**
  String get offerAmountLabel;

  /// No description provided for @offerAmountHint.
  ///
  /// In en, this message translates to:
  /// **'Enter your offer price'**
  String get offerAmountHint;

  /// No description provided for @offerAmountInvalid.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid offer amount.'**
  String get offerAmountInvalid;

  /// No description provided for @offerMessageHint.
  ///
  /// In en, this message translates to:
  /// **'Optional note for the seller'**
  String get offerMessageHint;

  /// No description provided for @offerSubmitButton.
  ///
  /// In en, this message translates to:
  /// **'Send Offer'**
  String get offerSubmitButton;

  /// No description provided for @offerCounterButton.
  ///
  /// In en, this message translates to:
  /// **'Counter'**
  String get offerCounterButton;

  /// No description provided for @offerAcceptButton.
  ///
  /// In en, this message translates to:
  /// **'Accept Offer'**
  String get offerAcceptButton;

  /// No description provided for @offerRejectButton.
  ///
  /// In en, this message translates to:
  /// **'Decline Offer'**
  String get offerRejectButton;

  /// No description provided for @offerWithdrawButton.
  ///
  /// In en, this message translates to:
  /// **'Withdraw Offer'**
  String get offerWithdrawButton;

  /// No description provided for @offerStatusPending.
  ///
  /// In en, this message translates to:
  /// **'Pending'**
  String get offerStatusPending;

  /// No description provided for @offerStatusAccepted.
  ///
  /// In en, this message translates to:
  /// **'Accepted'**
  String get offerStatusAccepted;

  /// No description provided for @offerStatusRejected.
  ///
  /// In en, this message translates to:
  /// **'Declined'**
  String get offerStatusRejected;

  /// No description provided for @offerStatusCountered.
  ///
  /// In en, this message translates to:
  /// **'Countered'**
  String get offerStatusCountered;

  /// No description provided for @offerStatusWithdrawn.
  ///
  /// In en, this message translates to:
  /// **'Withdrawn'**
  String get offerStatusWithdrawn;

  /// No description provided for @offerStatusExpired.
  ///
  /// In en, this message translates to:
  /// **'Expired'**
  String get offerStatusExpired;

  /// No description provided for @offerExpiresIn.
  ///
  /// In en, this message translates to:
  /// **'Offer expires in {time}'**
  String offerExpiresIn(String time);

  /// No description provided for @offerSentConfirmation.
  ///
  /// In en, this message translates to:
  /// **'Offer sent to the seller.'**
  String get offerSentConfirmation;

  /// No description provided for @offerAcceptedConfirmation.
  ///
  /// In en, this message translates to:
  /// **'Offer accepted. Coordinate pickup safely in chat.'**
  String get offerAcceptedConfirmation;

  /// No description provided for @offerEmptyState.
  ///
  /// In en, this message translates to:
  /// **'No offers yet.'**
  String get offerEmptyState;

  /// No description provided for @fairPriceTitle.
  ///
  /// In en, this message translates to:
  /// **'Fair-Price Estimate'**
  String get fairPriceTitle;

  /// No description provided for @fairPriceRangeLabel.
  ///
  /// In en, this message translates to:
  /// **'Typical range: {low} – {high}'**
  String fairPriceRangeLabel(String low, String high);

  /// No description provided for @fairPriceMedianLabel.
  ///
  /// In en, this message translates to:
  /// **'Market median: {median}'**
  String fairPriceMedianLabel(String median);

  /// No description provided for @fairPriceIqrLabel.
  ///
  /// In en, this message translates to:
  /// **'IQR (P25–P75): {p25} – {p75}'**
  String fairPriceIqrLabel(String p25, String p75);

  /// No description provided for @fairPriceComparableCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =0{No comparable listings} =1{Based on 1 comparable listing} other{Based on {count} comparable listings}}'**
  String fairPriceComparableCount(int count);

  /// No description provided for @fairPriceInsufficientData.
  ///
  /// In en, this message translates to:
  /// **'Not enough nearby data for a reliable estimate.'**
  String get fairPriceInsufficientData;

  /// No description provided for @fairPriceDisclaimer.
  ///
  /// In en, this message translates to:
  /// **'Estimates are based on recent similar listings nearby and may vary by condition.'**
  String get fairPriceDisclaimer;

  /// No description provided for @fairPriceBelowMedianPercent.
  ///
  /// In en, this message translates to:
  /// **'{percent}% below market median'**
  String fairPriceBelowMedianPercent(int percent);

  /// No description provided for @fairPriceAboveMedianPercent.
  ///
  /// In en, this message translates to:
  /// **'{percent}% above market median'**
  String fairPriceAboveMedianPercent(int percent);

  /// No description provided for @assistantInputHint.
  ///
  /// In en, this message translates to:
  /// **'Ask anything in English or Malayalam...'**
  String get assistantInputHint;

  /// No description provided for @assistantSendSemantic.
  ///
  /// In en, this message translates to:
  /// **'Send message to assistant'**
  String get assistantSendSemantic;

  /// No description provided for @assistantThinking.
  ///
  /// In en, this message translates to:
  /// **'Thinking...'**
  String get assistantThinking;

  /// No description provided for @assistantClearChat.
  ///
  /// In en, this message translates to:
  /// **'Clear chat'**
  String get assistantClearChat;

  /// No description provided for @assistantError.
  ///
  /// In en, this message translates to:
  /// **'Assistant could not respond right now. Please try again.'**
  String get assistantError;

  /// No description provided for @assistantWelcome.
  ///
  /// In en, this message translates to:
  /// **'Hi! I can search nearby listings, check fair prices, or set alerts for you.'**
  String get assistantWelcome;

  /// No description provided for @assistantSuggestionNearby.
  ///
  /// In en, this message translates to:
  /// **'Find scooters nearby'**
  String get assistantSuggestionNearby;

  /// No description provided for @assistantSuggestionFairPrice.
  ///
  /// In en, this message translates to:
  /// **'Is this price fair?'**
  String get assistantSuggestionFairPrice;

  /// No description provided for @assistantSuggestionAlert.
  ///
  /// In en, this message translates to:
  /// **'Alert me when prices drop'**
  String get assistantSuggestionAlert;

  /// No description provided for @assistantResultsCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =0{No matching listings found} =1{Found 1 matching listing} other{Found {count} matching listings}}'**
  String assistantResultsCount(int count);

  /// No description provided for @agentActionStatusPending.
  ///
  /// In en, this message translates to:
  /// **'Awaiting approval'**
  String get agentActionStatusPending;

  /// No description provided for @agentActionStatusApproved.
  ///
  /// In en, this message translates to:
  /// **'Approved'**
  String get agentActionStatusApproved;

  /// No description provided for @agentActionStatusRejected.
  ///
  /// In en, this message translates to:
  /// **'Rejected'**
  String get agentActionStatusRejected;

  /// No description provided for @agentActionStatusExpired.
  ///
  /// In en, this message translates to:
  /// **'Expired'**
  String get agentActionStatusExpired;

  /// No description provided for @agentActionStatusExecuted.
  ///
  /// In en, this message translates to:
  /// **'Completed'**
  String get agentActionStatusExecuted;

  /// No description provided for @agentActionConfirmApprove.
  ///
  /// In en, this message translates to:
  /// **'Approve this AI action?'**
  String get agentActionConfirmApprove;

  /// No description provided for @agentActionConfirmReject.
  ///
  /// In en, this message translates to:
  /// **'Reject this AI action?'**
  String get agentActionConfirmReject;

  /// No description provided for @agentActionEmpty.
  ///
  /// In en, this message translates to:
  /// **'No AI actions waiting for your approval.'**
  String get agentActionEmpty;

  /// No description provided for @agentActionRequestedBy.
  ///
  /// In en, this message translates to:
  /// **'Requested by {clientName}'**
  String agentActionRequestedBy(String clientName);

  /// No description provided for @agentActionExpiresIn.
  ///
  /// In en, this message translates to:
  /// **'Expires in {time}'**
  String agentActionExpiresIn(String time);

  /// No description provided for @agentActionHitlNotice.
  ///
  /// In en, this message translates to:
  /// **'Write actions from connected AI assistants always require your manual approval.'**
  String get agentActionHitlNotice;

  /// No description provided for @boostTitle.
  ///
  /// In en, this message translates to:
  /// **'Boost Listing'**
  String get boostTitle;

  /// No description provided for @boostSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Reach more buyers nearby with promoted placement.'**
  String get boostSubtitle;

  /// No description provided for @boostPlan3Days.
  ///
  /// In en, this message translates to:
  /// **'3-Day Boost'**
  String get boostPlan3Days;

  /// No description provided for @boostPlan7Days.
  ///
  /// In en, this message translates to:
  /// **'7-Day Boost'**
  String get boostPlan7Days;

  /// No description provided for @boostPlanTop7Days.
  ///
  /// In en, this message translates to:
  /// **'Top Slot (7 Days)'**
  String get boostPlanTop7Days;

  /// No description provided for @boostCheckoutCta.
  ///
  /// In en, this message translates to:
  /// **'Continue to Payment'**
  String get boostCheckoutCta;

  /// No description provided for @boostActiveLabel.
  ///
  /// In en, this message translates to:
  /// **'Boost active'**
  String get boostActiveLabel;

  /// No description provided for @boostExpiresOn.
  ///
  /// In en, this message translates to:
  /// **'Boost ends {date}'**
  String boostExpiresOn(String date);

  /// No description provided for @boostFairnessCapNote.
  ///
  /// In en, this message translates to:
  /// **'Fairness cap: at most 2 promoted listings per page.'**
  String get boostFairnessCapNote;

  /// No description provided for @nudgePriceDropTitle.
  ///
  /// In en, this message translates to:
  /// **'Suggested Price Drop'**
  String get nudgePriceDropTitle;

  /// No description provided for @nudgePriceDropBody.
  ///
  /// In en, this message translates to:
  /// **'Lower your price to {suggestedPrice} to attract more nearby buyers.'**
  String nudgePriceDropBody(String suggestedPrice);

  /// No description provided for @nudgePriceDropApply.
  ///
  /// In en, this message translates to:
  /// **'Apply Price'**
  String get nudgePriceDropApply;

  /// No description provided for @nudgePriceDropDismiss.
  ///
  /// In en, this message translates to:
  /// **'Dismiss'**
  String get nudgePriceDropDismiss;

  /// No description provided for @scamShieldTitle.
  ///
  /// In en, this message translates to:
  /// **'Scam Shield Warning'**
  String get scamShieldTitle;

  /// No description provided for @scamShieldBannerBody.
  ///
  /// In en, this message translates to:
  /// **'Stay safe on Sell-Ox. Never pay in advance or share OTPs before seeing the item.'**
  String get scamShieldBannerBody;

  /// No description provided for @scamShieldOffPlatformPayment.
  ///
  /// In en, this message translates to:
  /// **'Be cautious of requests to pay outside the app or via suspicious links.'**
  String get scamShieldOffPlatformPayment;

  /// No description provided for @scamShieldOtpWarning.
  ///
  /// In en, this message translates to:
  /// **'Never share your OTP, UPI PIN, or bank details with anyone.'**
  String get scamShieldOtpWarning;

  /// No description provided for @scamShieldAdvanceWarning.
  ///
  /// In en, this message translates to:
  /// **'Avoid sending advance deposits or courier fees for unverified items.'**
  String get scamShieldAdvanceWarning;

  /// No description provided for @scamShieldReportButton.
  ///
  /// In en, this message translates to:
  /// **'Report Suspicious Activity'**
  String get scamShieldReportButton;

  /// No description provided for @scamShieldSafetyTipsButton.
  ///
  /// In en, this message translates to:
  /// **'Safety Tips'**
  String get scamShieldSafetyTipsButton;

  /// No description provided for @scamShieldDismissButton.
  ///
  /// In en, this message translates to:
  /// **'Got it'**
  String get scamShieldDismissButton;

  /// No description provided for @quietHoursTitle.
  ///
  /// In en, this message translates to:
  /// **'Quiet Hours'**
  String get quietHoursTitle;

  /// No description provided for @quietHoursSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Mute non-urgent notifications while you rest.'**
  String get quietHoursSubtitle;

  /// No description provided for @quietHoursToggleLabel.
  ///
  /// In en, this message translates to:
  /// **'Enable Quiet Hours'**
  String get quietHoursToggleLabel;

  /// No description provided for @quietHoursStartLabel.
  ///
  /// In en, this message translates to:
  /// **'Start time'**
  String get quietHoursStartLabel;

  /// No description provided for @quietHoursEndLabel.
  ///
  /// In en, this message translates to:
  /// **'End time'**
  String get quietHoursEndLabel;

  /// No description provided for @quietHoursActiveHint.
  ///
  /// In en, this message translates to:
  /// **'Notifications are muted until {time}'**
  String quietHoursActiveHint(String time);

  /// No description provided for @quietHoursSaved.
  ///
  /// In en, this message translates to:
  /// **'Quiet Hours updated.'**
  String get quietHoursSaved;

  /// No description provided for @lowDataModeTitle.
  ///
  /// In en, this message translates to:
  /// **'Low-Data Mode'**
  String get lowDataModeTitle;

  /// No description provided for @lowDataModeSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Reduce mobile data usage on slower connections.'**
  String get lowDataModeSubtitle;

  /// No description provided for @lowDataModeToggleLabel.
  ///
  /// In en, this message translates to:
  /// **'Enable Low-Data Mode'**
  String get lowDataModeToggleLabel;

  /// No description provided for @lowDataModeDescription.
  ///
  /// In en, this message translates to:
  /// **'Loads lower-resolution photos, disables video autoplay, and caches map tiles longer.'**
  String get lowDataModeDescription;

  /// No description provided for @oauthClientsTitle.
  ///
  /// In en, this message translates to:
  /// **'Connected AI Assistants'**
  String get oauthClientsTitle;

  /// No description provided for @oauthClientsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Manage external apps connected to your Sell-Ox account.'**
  String get oauthClientsSubtitle;

  /// No description provided for @oauthClientsEmpty.
  ///
  /// In en, this message translates to:
  /// **'No AI assistants connected yet.'**
  String get oauthClientsEmpty;

  /// No description provided for @oauthClientDisconnect.
  ///
  /// In en, this message translates to:
  /// **'Disconnect'**
  String get oauthClientDisconnect;

  /// No description provided for @oauthClientDisconnectConfirm.
  ///
  /// In en, this message translates to:
  /// **'Disconnect {clientName}? It will immediately lose access to your account.'**
  String oauthClientDisconnectConfirm(String clientName);

  /// No description provided for @oauthClientLastUsed.
  ///
  /// In en, this message translates to:
  /// **'Last used {time}'**
  String oauthClientLastUsed(String time);

  /// No description provided for @oauthScopeWriteBadge.
  ///
  /// In en, this message translates to:
  /// **'Write access'**
  String get oauthScopeWriteBadge;

  /// No description provided for @oauthScopeListingsWrite.
  ///
  /// In en, this message translates to:
  /// **'Draft & edit listings'**
  String get oauthScopeListingsWrite;

  /// No description provided for @oauthScopeOffersWrite.
  ///
  /// In en, this message translates to:
  /// **'Prepare offers'**
  String get oauthScopeOffersWrite;

  /// No description provided for @oauthScopeAlertsWrite.
  ///
  /// In en, this message translates to:
  /// **'Manage alerts'**
  String get oauthScopeAlertsWrite;

  /// No description provided for @videoTitle.
  ///
  /// In en, this message translates to:
  /// **'Short Video'**
  String get videoTitle;

  /// No description provided for @videoAddButton.
  ///
  /// In en, this message translates to:
  /// **'Add Short Video'**
  String get videoAddButton;

  /// No description provided for @videoRecordButton.
  ///
  /// In en, this message translates to:
  /// **'Record Video'**
  String get videoRecordButton;

  /// No description provided for @videoPickButton.
  ///
  /// In en, this message translates to:
  /// **'Choose from Gallery'**
  String get videoPickButton;

  /// No description provided for @videoDurationLimitHint.
  ///
  /// In en, this message translates to:
  /// **'Up to {seconds}s short video'**
  String videoDurationLimitHint(int seconds);

  /// No description provided for @videoUploading.
  ///
  /// In en, this message translates to:
  /// **'Uploading video...'**
  String get videoUploading;

  /// No description provided for @videoProcessing.
  ///
  /// In en, this message translates to:
  /// **'Processing video...'**
  String get videoProcessing;

  /// No description provided for @videoReady.
  ///
  /// In en, this message translates to:
  /// **'Video ready'**
  String get videoReady;

  /// No description provided for @videoRemoveButton.
  ///
  /// In en, this message translates to:
  /// **'Remove Video'**
  String get videoRemoveButton;

  /// No description provided for @videoPlaySemantic.
  ///
  /// In en, this message translates to:
  /// **'Play video'**
  String get videoPlaySemantic;

  /// No description provided for @videoPauseSemantic.
  ///
  /// In en, this message translates to:
  /// **'Pause video'**
  String get videoPauseSemantic;

  /// No description provided for @videoMuteSemantic.
  ///
  /// In en, this message translates to:
  /// **'Mute video'**
  String get videoMuteSemantic;

  /// No description provided for @videoUnmuteSemantic.
  ///
  /// In en, this message translates to:
  /// **'Unmute video'**
  String get videoUnmuteSemantic;

  /// No description provided for @videoErrorTooLong.
  ///
  /// In en, this message translates to:
  /// **'Video must be {seconds} seconds or shorter.'**
  String videoErrorTooLong(int seconds);

  /// No description provided for @videoErrorUploadFailed.
  ///
  /// In en, this message translates to:
  /// **'Video upload failed. Please try again.'**
  String get videoErrorUploadFailed;

  /// No description provided for @languagePickerTitle.
  ///
  /// In en, this message translates to:
  /// **'Choose language'**
  String get languagePickerTitle;

  /// No description provided for @languageSearchHint.
  ///
  /// In en, this message translates to:
  /// **'Search language'**
  String get languageSearchHint;

  /// No description provided for @languageBetaBadge.
  ///
  /// In en, this message translates to:
  /// **'Beta'**
  String get languageBetaBadge;

  /// No description provided for @languageListingNote.
  ///
  /// In en, this message translates to:
  /// **'Listings are written in English. Categories and labels follow your language.'**
  String get languageListingNote;

  /// No description provided for @languageComingSoonHeader.
  ///
  /// In en, this message translates to:
  /// **'Coming soon'**
  String get languageComingSoonHeader;

  /// One-time snackbar shown when a previously saved hidden language falls back on startup.
  ///
  /// In en, this message translates to:
  /// **'{language} is coming soon — showing {fallback} for now.'**
  String languageFallbackNotice(String language, String fallback);

  /// No description provided for @agentActionsAppBarTitle.
  ///
  /// In en, this message translates to:
  /// **'Agent Action Inbox'**
  String get agentActionsAppBarTitle;

  /// No description provided for @agentActionsAll.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get agentActionsAll;

  /// No description provided for @agentActionsPending.
  ///
  /// In en, this message translates to:
  /// **'Pending'**
  String get agentActionsPending;

  /// No description provided for @agentActionsApproved.
  ///
  /// In en, this message translates to:
  /// **'Approved'**
  String get agentActionsApproved;

  /// No description provided for @agentActionsRejected.
  ///
  /// In en, this message translates to:
  /// **'Rejected'**
  String get agentActionsRejected;

  /// No description provided for @agentActionsExpired.
  ///
  /// In en, this message translates to:
  /// **'Expired'**
  String get agentActionsExpired;

  /// No description provided for @agentActionsEmptyState.
  ///
  /// In en, this message translates to:
  /// **'No agent actions awaiting approval right now.'**
  String get agentActionsEmptyState;

  /// No description provided for @agentActionsApprove.
  ///
  /// In en, this message translates to:
  /// **'Approve'**
  String get agentActionsApprove;

  /// No description provided for @agentActionsEditAndApprove.
  ///
  /// In en, this message translates to:
  /// **'Edit & Approve'**
  String get agentActionsEditAndApprove;

  /// No description provided for @agentActionsReject.
  ///
  /// In en, this message translates to:
  /// **'Reject'**
  String get agentActionsReject;

  /// No description provided for @agentActionsCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get agentActionsCancel;

  /// No description provided for @agentActionsRefresh.
  ///
  /// In en, this message translates to:
  /// **'Refresh'**
  String get agentActionsRefresh;

  /// No description provided for @agentActionsDismiss.
  ///
  /// In en, this message translates to:
  /// **'Dismiss'**
  String get agentActionsDismiss;

  /// No description provided for @agentActionsStaleBannerTitle.
  ///
  /// In en, this message translates to:
  /// **'Action state changed (409 Conflict)'**
  String get agentActionsStaleBannerTitle;

  /// No description provided for @agentActionsEditDialogTitle.
  ///
  /// In en, this message translates to:
  /// **'Review & edit before approving'**
  String get agentActionsEditDialogTitle;

  /// No description provided for @agentActionsProposedChanges.
  ///
  /// In en, this message translates to:
  /// **'Proposed changes'**
  String get agentActionsProposedChanges;

  /// No description provided for @agentActionsInvalidAmount.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid positive INR amount'**
  String get agentActionsInvalidAmount;

  /// No description provided for @agentActionsBefore.
  ///
  /// In en, this message translates to:
  /// **'Before'**
  String get agentActionsBefore;

  /// No description provided for @agentActionsAfter.
  ///
  /// In en, this message translates to:
  /// **'After'**
  String get agentActionsAfter;

  /// No description provided for @agentActionsPendingBadge.
  ///
  /// In en, this message translates to:
  /// **'{count} pending'**
  String agentActionsPendingBadge(int count);

  /// No description provided for @agentActionsCountdownExpired.
  ///
  /// In en, this message translates to:
  /// **'Expired'**
  String get agentActionsCountdownExpired;

  /// No description provided for @agentActionsCountdownHoursMinutes.
  ///
  /// In en, this message translates to:
  /// **'{hours}h {minutes}m left'**
  String agentActionsCountdownHoursMinutes(int hours, int minutes);

  /// No description provided for @agentActionsCountdownMinutesSeconds.
  ///
  /// In en, this message translates to:
  /// **'{minutes}m {seconds}s left'**
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds);

  /// No description provided for @agentActionsCountdownSeconds.
  ///
  /// In en, this message translates to:
  /// **'{seconds}s left'**
  String agentActionsCountdownSeconds(int seconds);

  /// No description provided for @aiConnectAppBarTitle.
  ///
  /// In en, this message translates to:
  /// **'Connect Your AI (MCP)'**
  String get aiConnectAppBarTitle;

  /// No description provided for @aiConnectHeroHeadline.
  ///
  /// In en, this message translates to:
  /// **'Use Sell-Ox inside Claude, Gemini, ChatGPT or Cursor'**
  String get aiConnectHeroHeadline;

  /// No description provided for @aiConnectHeroSubhead.
  ///
  /// In en, this message translates to:
  /// **'Ask your AI about plots near Technopark, compare bikes, or check fair prices in real time.'**
  String get aiConnectHeroSubhead;

  /// No description provided for @aiConnectTryAskingTitle.
  ///
  /// In en, this message translates to:
  /// **'Try asking your AI'**
  String get aiConnectTryAskingTitle;

  /// No description provided for @aiConnectCopiedToast.
  ///
  /// In en, this message translates to:
  /// **'Copied to clipboard'**
  String get aiConnectCopiedToast;

  /// No description provided for @aiConnectServerOnline.
  ///
  /// In en, this message translates to:
  /// **'Server Online'**
  String get aiConnectServerOnline;

  /// No description provided for @aiConnectServerOffline.
  ///
  /// In en, this message translates to:
  /// **'Server Offline'**
  String get aiConnectServerOffline;

  /// No description provided for @aiConnectCopyUrl.
  ///
  /// In en, this message translates to:
  /// **'Copy URL'**
  String get aiConnectCopyUrl;

  /// No description provided for @aiConnectDailyCalls.
  ///
  /// In en, this message translates to:
  /// **'{used} / {limit} calls today ({tier})'**
  String aiConnectDailyCalls(int used, int limit, String tier);

  /// No description provided for @aiConnectResetsAtIst.
  ///
  /// In en, this message translates to:
  /// **'Resets daily at 05:30 AM IST'**
  String get aiConnectResetsAtIst;

  /// No description provided for @aiConnectShowOnceTitle.
  ///
  /// In en, this message translates to:
  /// **'Copy this token now — it won\'t be shown again'**
  String get aiConnectShowOnceTitle;

  /// No description provided for @aiConnectShowOnceBody.
  ///
  /// In en, this message translates to:
  /// **'For your security, Sell-Ox stores only a one-way SHA-256 hash.'**
  String get aiConnectShowOnceBody;

  /// No description provided for @aiConnectCopyToken.
  ///
  /// In en, this message translates to:
  /// **'Copy Token'**
  String get aiConnectCopyToken;

  /// No description provided for @aiConnectDismiss.
  ///
  /// In en, this message translates to:
  /// **'Dismiss'**
  String get aiConnectDismiss;

  /// No description provided for @aiConnectConfigSnippetsTitle.
  ///
  /// In en, this message translates to:
  /// **'1-Tap Client Config Snippets'**
  String get aiConnectConfigSnippetsTitle;

  /// No description provided for @aiConnectCopyConfig.
  ///
  /// In en, this message translates to:
  /// **'Copy Config'**
  String get aiConnectCopyConfig;

  /// No description provided for @aiConnectPatSectionTitle.
  ///
  /// In en, this message translates to:
  /// **'Personal Access Tokens (PAT)'**
  String get aiConnectPatSectionTitle;

  /// No description provided for @aiConnectGeneratePat.
  ///
  /// In en, this message translates to:
  /// **'Generate PAT'**
  String get aiConnectGeneratePat;

  /// No description provided for @aiConnectNoTokensYet.
  ///
  /// In en, this message translates to:
  /// **'No tokens yet. Generate a read-only PAT to connect your AI client.'**
  String get aiConnectNoTokensYet;

  /// No description provided for @aiConnectRevoke.
  ///
  /// In en, this message translates to:
  /// **'Revoke'**
  String get aiConnectRevoke;

  /// No description provided for @aiConnectRevokeAllTitle.
  ///
  /// In en, this message translates to:
  /// **'Revoke All AI Access'**
  String get aiConnectRevokeAllTitle;

  /// No description provided for @aiConnectRevokeAllSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Immediately invalidate all active PAT tokens across every AI client.'**
  String get aiConnectRevokeAllSubtitle;

  /// No description provided for @aiConnectRevokeAllConfirmTitle.
  ///
  /// In en, this message translates to:
  /// **'Revoke ALL AI tokens?'**
  String get aiConnectRevokeAllConfirmTitle;

  /// No description provided for @aiConnectRevokeAllConfirmBody.
  ///
  /// In en, this message translates to:
  /// **'Every connected AI client will immediately lose access (401 UNAUTHORIZED).'**
  String get aiConnectRevokeAllConfirmBody;

  /// No description provided for @aiConnectCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get aiConnectCancel;

  /// No description provided for @aiConnectConfirm.
  ///
  /// In en, this message translates to:
  /// **'Confirm'**
  String get aiConnectConfirm;

  /// No description provided for @aiConnectAuditTitle.
  ///
  /// In en, this message translates to:
  /// **'MCP Audit Log'**
  String get aiConnectAuditTitle;

  /// No description provided for @aiConnectAuditEmpty.
  ///
  /// In en, this message translates to:
  /// **'No AI tool activity yet — copy a config above and ask your AI about Sell-Ox!'**
  String get aiConnectAuditEmpty;

  /// No description provided for @aiConnectLoadMore.
  ///
  /// In en, this message translates to:
  /// **'Load more'**
  String get aiConnectLoadMore;

  /// No description provided for @aiConnectCreatePatTitle.
  ///
  /// In en, this message translates to:
  /// **'Create Personal Access Token'**
  String get aiConnectCreatePatTitle;

  /// No description provided for @aiConnectTokenLabel.
  ///
  /// In en, this message translates to:
  /// **'Token label'**
  String get aiConnectTokenLabel;

  /// No description provided for @aiConnectTokenLabelHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. Claude Desktop Home'**
  String get aiConnectTokenLabelHint;

  /// No description provided for @aiConnectScopesLabel.
  ///
  /// In en, this message translates to:
  /// **'Scopes (Phase 1 read-only)'**
  String get aiConnectScopesLabel;

  /// No description provided for @aiConnectPhase2Badge.
  ///
  /// In en, this message translates to:
  /// **'Phase 2'**
  String get aiConnectPhase2Badge;

  /// No description provided for @aiConnectExpiryLabel.
  ///
  /// In en, this message translates to:
  /// **'Expiry'**
  String get aiConnectExpiryLabel;

  /// No description provided for @aiConnectDaysLabel.
  ///
  /// In en, this message translates to:
  /// **'{days} days'**
  String aiConnectDaysLabel(int days);

  /// No description provided for @aiConnectAllTools.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get aiConnectAllTools;

  /// No description provided for @aiConnectNeverUsed.
  ///
  /// In en, this message translates to:
  /// **'Never used'**
  String get aiConnectNeverUsed;

  /// No description provided for @aiConnectRefresh.
  ///
  /// In en, this message translates to:
  /// **'Refresh'**
  String get aiConnectRefresh;

  /// No description provided for @aiConnectConnectedOauthTitle.
  ///
  /// In en, this message translates to:
  /// **'Connected OAuth 2.1 Clients'**
  String get aiConnectConnectedOauthTitle;

  /// No description provided for @aiConnectScopeListingsReadLabel.
  ///
  /// In en, this message translates to:
  /// **'Read Listings'**
  String get aiConnectScopeListingsReadLabel;

  /// No description provided for @aiConnectScopeListingsReadDesc.
  ///
  /// In en, this message translates to:
  /// **'Search, browse, compare, and inspect public listings.'**
  String get aiConnectScopeListingsReadDesc;

  /// No description provided for @aiConnectScopeMarketReadLabel.
  ///
  /// In en, this message translates to:
  /// **'Read Market Stats'**
  String get aiConnectScopeMarketReadLabel;

  /// No description provided for @aiConnectScopeMarketReadDesc.
  ///
  /// In en, this message translates to:
  /// **'Fair-price bands, locality medians, and price trends.'**
  String get aiConnectScopeMarketReadDesc;

  /// No description provided for @aiConnectScopeAccountReadLabel.
  ///
  /// In en, this message translates to:
  /// **'Read My Account'**
  String get aiConnectScopeAccountReadLabel;

  /// No description provided for @aiConnectScopeAccountReadDesc.
  ///
  /// In en, this message translates to:
  /// **'View your own saved items, alerts, and listing summaries.'**
  String get aiConnectScopeAccountReadDesc;

  /// No description provided for @aiConnectScopeListingsWriteLabel.
  ///
  /// In en, this message translates to:
  /// **'Write Listings'**
  String get aiConnectScopeListingsWriteLabel;

  /// No description provided for @aiConnectScopeListingsWriteDesc.
  ///
  /// In en, this message translates to:
  /// **'Draft, update, publish, or mark listings sold (HITL approval).'**
  String get aiConnectScopeListingsWriteDesc;

  /// No description provided for @aiConnectScopeAlertsWriteLabel.
  ///
  /// In en, this message translates to:
  /// **'Manage Alerts'**
  String get aiConnectScopeAlertsWriteLabel;

  /// No description provided for @aiConnectScopeAlertsWriteDesc.
  ///
  /// In en, this message translates to:
  /// **'Create or pause saved searches and watchlist items.'**
  String get aiConnectScopeAlertsWriteDesc;

  /// No description provided for @aiConnectScopeOffersWriteLabel.
  ///
  /// In en, this message translates to:
  /// **'Send Offers'**
  String get aiConnectScopeOffersWriteLabel;

  /// No description provided for @aiConnectScopeOffersWriteDesc.
  ///
  /// In en, this message translates to:
  /// **'Propose offers after your explicit approval.'**
  String get aiConnectScopeOffersWriteDesc;

  /// No description provided for @aiConnectStarterPlotsTitle.
  ///
  /// In en, this message translates to:
  /// **'Best-value plots'**
  String get aiConnectStarterPlotsTitle;

  /// No description provided for @aiConnectStarterPlotsPrompt.
  ///
  /// In en, this message translates to:
  /// **'Find best-value residential plots within 5 km of Technopark Kazhakkoottam under ₹60 Lakhs and compare price per cent.'**
  String get aiConnectStarterPlotsPrompt;

  /// No description provided for @aiConnectStarterScooterTitle.
  ///
  /// In en, this message translates to:
  /// **'Scooter price check'**
  String get aiConnectStarterScooterTitle;

  /// No description provided for @aiConnectStarterScooterPrompt.
  ///
  /// In en, this message translates to:
  /// **'Compare Honda Activa listings in Thiruvananthapuram under ₹55,000 and highlight any great deals.'**
  String get aiConnectStarterScooterPrompt;

  /// No description provided for @aiConnectStarterLaptopTitle.
  ///
  /// In en, this message translates to:
  /// **'Laptop deals nearby'**
  String get aiConnectStarterLaptopTitle;

  /// No description provided for @aiConnectStarterLaptopPrompt.
  ///
  /// In en, this message translates to:
  /// **'List verified laptops with 16 GB RAM under ₹45,000 near Pattom or Kowdiar.'**
  String get aiConnectStarterLaptopPrompt;

  /// No description provided for @aiConnectOauthEmpty.
  ///
  /// In en, this message translates to:
  /// **'No connected OAuth 2.1 clients yet.'**
  String get aiConnectOauthEmpty;

  /// No description provided for @aiConnectOauthDisconnect.
  ///
  /// In en, this message translates to:
  /// **'Disconnect'**
  String get aiConnectOauthDisconnect;

  /// No description provided for @aiConnectOauthWriteNotice.
  ///
  /// In en, this message translates to:
  /// **'Write scopes require your explicit HITL approval.'**
  String get aiConnectOauthWriteNotice;

  /// No description provided for @aiConnectRuleAlwaysAskTitle.
  ///
  /// In en, this message translates to:
  /// **'Always ask (ALWAYS_ASK)'**
  String get aiConnectRuleAlwaysAskTitle;

  /// No description provided for @aiConnectRuleAlwaysAskDesc.
  ///
  /// In en, this message translates to:
  /// **'Every write tool call creates a pending HITL proposal for your review.'**
  String get aiConnectRuleAlwaysAskDesc;

  /// No description provided for @aiConnectRuleAllowLowRiskTitle.
  ///
  /// In en, this message translates to:
  /// **'Allow low-risk actions (ALLOW_LOW_RISK)'**
  String get aiConnectRuleAllowLowRiskTitle;

  /// No description provided for @aiConnectRuleAllowLowRiskDesc.
  ///
  /// In en, this message translates to:
  /// **'Auto-approves RENEW_LISTING & ASK_QUESTION; high-impact writes still require approval.'**
  String get aiConnectRuleAllowLowRiskDesc;

  /// No description provided for @aiConnectRuleNeverAllowTitle.
  ///
  /// In en, this message translates to:
  /// **'Never allow writes (NEVER_ALLOW)'**
  String get aiConnectRuleNeverAllowTitle;

  /// No description provided for @aiConnectRuleNeverAllowDesc.
  ///
  /// In en, this message translates to:
  /// **'Blocks all write/mutation tool calls from this MCP client (read-only access).'**
  String get aiConnectRuleNeverAllowDesc;

  /// No description provided for @aiConnectPolicySemanticLabel.
  ///
  /// In en, this message translates to:
  /// **'MCP approval policy for {clientName}'**
  String aiConnectPolicySemanticLabel(String clientName);

  /// No description provided for @aiConnectPolicyHeader.
  ///
  /// In en, this message translates to:
  /// **'{clientName} — MCP approval policy'**
  String aiConnectPolicyHeader(String clientName);

  /// No description provided for @aiConnectPolicyNeverAllowWarning.
  ///
  /// In en, this message translates to:
  /// **'Warning (NEVER_ALLOW): All write and mutation tool calls from {clientName} will be rejected immediately without queuing HITL proposals.'**
  String aiConnectPolicyNeverAllowWarning(String clientName);

  /// No description provided for @alertsTitle.
  ///
  /// In en, this message translates to:
  /// **'Saved Searches & Alerts'**
  String get alertsTitle;

  /// No description provided for @alertsSettingsTooltip.
  ///
  /// In en, this message translates to:
  /// **'Alert preferences'**
  String get alertsSettingsTooltip;

  /// No description provided for @alertsQuotaLabel.
  ///
  /// In en, this message translates to:
  /// **'{used} of {limit} alerts used'**
  String alertsQuotaLabel(int used, int limit);

  /// No description provided for @alertsQuotaReached.
  ///
  /// In en, this message translates to:
  /// **'Alert limit reached — delete an unused search or upgrade'**
  String get alertsQuotaReached;

  /// No description provided for @alertsRadiusBadge.
  ///
  /// In en, this message translates to:
  /// **'{radius} km radius'**
  String alertsRadiusBadge(String radius);

  /// No description provided for @alertsPolygonBadge.
  ///
  /// In en, this message translates to:
  /// **'Drawn area'**
  String get alertsPolygonBadge;

  /// No description provided for @alertsNewMatches.
  ///
  /// In en, this message translates to:
  /// **'{count} new'**
  String alertsNewMatches(int count);

  /// No description provided for @alertsPausedLabel.
  ///
  /// In en, this message translates to:
  /// **'Paused'**
  String get alertsPausedLabel;

  /// No description provided for @alertsFrequencyInstant.
  ///
  /// In en, this message translates to:
  /// **'Instant'**
  String get alertsFrequencyInstant;

  /// No description provided for @alertsFrequencyDaily.
  ///
  /// In en, this message translates to:
  /// **'Daily'**
  String get alertsFrequencyDaily;

  /// No description provided for @alertsFrequencyWeekly.
  ///
  /// In en, this message translates to:
  /// **'Weekly'**
  String get alertsFrequencyWeekly;

  /// No description provided for @alertsFrequencyOff.
  ///
  /// In en, this message translates to:
  /// **'Off'**
  String get alertsFrequencyOff;

  /// No description provided for @alertsFrequencyUnknown.
  ///
  /// In en, this message translates to:
  /// **'Unknown'**
  String get alertsFrequencyUnknown;

  /// No description provided for @alertsFrequencyInstantDesc.
  ///
  /// In en, this message translates to:
  /// **'Notify as soon as matches appear.'**
  String get alertsFrequencyInstantDesc;

  /// No description provided for @alertsFrequencyDailyDesc.
  ///
  /// In en, this message translates to:
  /// **'One summary digest each day.'**
  String get alertsFrequencyDailyDesc;

  /// No description provided for @alertsFrequencyWeeklyDesc.
  ///
  /// In en, this message translates to:
  /// **'One summary digest each week.'**
  String get alertsFrequencyWeeklyDesc;

  /// No description provided for @alertsFrequencyOffDesc.
  ///
  /// In en, this message translates to:
  /// **'Paused — no notifications sent.'**
  String get alertsFrequencyOffDesc;

  /// No description provided for @alertsViewMatches.
  ///
  /// In en, this message translates to:
  /// **'View Matches'**
  String get alertsViewMatches;

  /// No description provided for @alertsShowOnMap.
  ///
  /// In en, this message translates to:
  /// **'Map'**
  String get alertsShowOnMap;

  /// No description provided for @alertsRename.
  ///
  /// In en, this message translates to:
  /// **'Rename'**
  String get alertsRename;

  /// No description provided for @alertsRenameTitle.
  ///
  /// In en, this message translates to:
  /// **'Rename Alert'**
  String get alertsRenameTitle;

  /// No description provided for @alertsNameFieldLabel.
  ///
  /// In en, this message translates to:
  /// **'Alert name'**
  String get alertsNameFieldLabel;

  /// No description provided for @alertsDelete.
  ///
  /// In en, this message translates to:
  /// **'Delete'**
  String get alertsDelete;

  /// No description provided for @alertsDeleteTitle.
  ///
  /// In en, this message translates to:
  /// **'Delete saved search?'**
  String get alertsDeleteTitle;

  /// No description provided for @alertsDeleteMessage.
  ///
  /// In en, this message translates to:
  /// **'You will stop receiving alerts for this search.'**
  String get alertsDeleteMessage;

  /// No description provided for @alertsSave.
  ///
  /// In en, this message translates to:
  /// **'Save'**
  String get alertsSave;

  /// No description provided for @alertsCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get alertsCancel;

  /// No description provided for @alertsEmptyTitle.
  ///
  /// In en, this message translates to:
  /// **'No saved search alerts'**
  String get alertsEmptyTitle;

  /// No description provided for @alertsEmptySubtitle.
  ///
  /// In en, this message translates to:
  /// **'Filter in Explore or Browse and tap Save Search to get instant alerts.'**
  String get alertsEmptySubtitle;

  /// No description provided for @alertsExploreMap.
  ///
  /// In en, this message translates to:
  /// **'Explore Map'**
  String get alertsExploreMap;

  /// No description provided for @alertsLoadError.
  ///
  /// In en, this message translates to:
  /// **'Could not load saved searches'**
  String get alertsLoadError;

  /// No description provided for @alertsUpdateError.
  ///
  /// In en, this message translates to:
  /// **'Could not update alert'**
  String get alertsUpdateError;

  /// No description provided for @alertsRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get alertsRetry;

  /// No description provided for @alertsPolygonPreviewSemanticWithCount.
  ///
  /// In en, this message translates to:
  /// **'Polygon area preview ({count} vertices)'**
  String alertsPolygonPreviewSemanticWithCount(int count);

  /// No description provided for @alertsPolygonPreviewSemantic.
  ///
  /// In en, this message translates to:
  /// **'Area preview'**
  String get alertsPolygonPreviewSemantic;

  /// No description provided for @assistantAppBarTitle.
  ///
  /// In en, this message translates to:
  /// **'Sell-Ox AI Assistant'**
  String get assistantAppBarTitle;

  /// No description provided for @assistantComposerHint.
  ///
  /// In en, this message translates to:
  /// **'Ask about listings, fair prices, or offers...'**
  String get assistantComposerHint;

  /// No description provided for @assistantSend.
  ///
  /// In en, this message translates to:
  /// **'Send'**
  String get assistantSend;

  /// No description provided for @assistantStop.
  ///
  /// In en, this message translates to:
  /// **'Stop'**
  String get assistantStop;

  /// No description provided for @assistantAskAiTitle.
  ///
  /// In en, this message translates to:
  /// **'Ask AI'**
  String get assistantAskAiTitle;

  /// No description provided for @assistantAskAiSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Aware of your active mode, location, and language.'**
  String get assistantAskAiSubtitle;

  /// No description provided for @assistantListingContextPrefix.
  ///
  /// In en, this message translates to:
  /// **'Listing:'**
  String get assistantListingContextPrefix;

  /// No description provided for @assistantClearScope.
  ///
  /// In en, this message translates to:
  /// **'Clear'**
  String get assistantClearScope;

  /// No description provided for @assistantApprovalRequired.
  ///
  /// In en, this message translates to:
  /// **'Approval required'**
  String get assistantApprovalRequired;

  /// No description provided for @assistantApprove.
  ///
  /// In en, this message translates to:
  /// **'Approve'**
  String get assistantApprove;

  /// No description provided for @assistantReject.
  ///
  /// In en, this message translates to:
  /// **'Reject'**
  String get assistantReject;

  /// No description provided for @assistantApproved.
  ///
  /// In en, this message translates to:
  /// **'Approved'**
  String get assistantApproved;

  /// No description provided for @assistantRejected.
  ///
  /// In en, this message translates to:
  /// **'Rejected'**
  String get assistantRejected;

  /// No description provided for @assistantToolRunning.
  ///
  /// In en, this message translates to:
  /// **'Running...'**
  String get assistantToolRunning;

  /// No description provided for @assistantToolDone.
  ///
  /// In en, this message translates to:
  /// **'Done'**
  String get assistantToolDone;

  /// No description provided for @assistantToolFailed.
  ///
  /// In en, this message translates to:
  /// **'Failed'**
  String get assistantToolFailed;

  /// No description provided for @assistantViewListing.
  ///
  /// In en, this message translates to:
  /// **'View'**
  String get assistantViewListing;

  /// No description provided for @assistantRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get assistantRetry;

  /// No description provided for @assistantStreaming.
  ///
  /// In en, this message translates to:
  /// **'Thinking...'**
  String get assistantStreaming;

  /// No description provided for @assistantSendOfferLabel.
  ///
  /// In en, this message translates to:
  /// **'Send offer'**
  String get assistantSendOfferLabel;

  /// No description provided for @assistantAskSellerLabel.
  ///
  /// In en, this message translates to:
  /// **'Ask seller question'**
  String get assistantAskSellerLabel;

  /// No description provided for @assistantDefaultFairDealsLabel.
  ///
  /// In en, this message translates to:
  /// **'Fair deals nearby'**
  String get assistantDefaultFairDealsLabel;

  /// No description provided for @assistantDefaultFairDealsPrompt.
  ///
  /// In en, this message translates to:
  /// **'Show me great-deal listings near me right now.'**
  String get assistantDefaultFairDealsPrompt;

  /// No description provided for @assistantDefaultCompareLabel.
  ///
  /// In en, this message translates to:
  /// **'Compare top options'**
  String get assistantDefaultCompareLabel;

  /// No description provided for @assistantDefaultComparePrompt.
  ///
  /// In en, this message translates to:
  /// **'Compare the top 3 listings in this mode by price and value.'**
  String get assistantDefaultComparePrompt;

  /// No description provided for @assistantDefaultDraftOfferLabel.
  ///
  /// In en, this message translates to:
  /// **'Draft an offer'**
  String get assistantDefaultDraftOfferLabel;

  /// No description provided for @assistantDefaultDraftOfferPrompt.
  ///
  /// In en, this message translates to:
  /// **'Help me prepare a fair offer for a listing I like.'**
  String get assistantDefaultDraftOfferPrompt;

  /// No description provided for @browseFilters.
  ///
  /// In en, this message translates to:
  /// **'Filters'**
  String get browseFilters;

  /// No description provided for @browseSort.
  ///
  /// In en, this message translates to:
  /// **'Sort'**
  String get browseSort;

  /// No description provided for @browseMapView.
  ///
  /// In en, this message translates to:
  /// **'Map'**
  String get browseMapView;

  /// No description provided for @browseResetAll.
  ///
  /// In en, this message translates to:
  /// **'Reset all'**
  String get browseResetAll;

  /// No description provided for @browseAllCategories.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get browseAllCategories;

  /// No description provided for @browseGridTooltip.
  ///
  /// In en, this message translates to:
  /// **'Grid view'**
  String get browseGridTooltip;

  /// No description provided for @browseListTooltip.
  ///
  /// In en, this message translates to:
  /// **'List view'**
  String get browseListTooltip;

  /// No description provided for @browseEmptyTitle.
  ///
  /// In en, this message translates to:
  /// **'No matches for these filters'**
  String get browseEmptyTitle;

  /// No description provided for @browseEmptySubtitle.
  ///
  /// In en, this message translates to:
  /// **'No listings found within {radiusKm} km right now.'**
  String browseEmptySubtitle(int radiusKm);

  /// No description provided for @browseEmptySubtitleForArea.
  ///
  /// In en, this message translates to:
  /// **'No listings found in {areaLabel} right now.'**
  String browseEmptySubtitleForArea(String areaLabel);

  /// No description provided for @browseAllIndiaLabel.
  ///
  /// In en, this message translates to:
  /// **'All India'**
  String get browseAllIndiaLabel;

  /// No description provided for @browseWidenRadius.
  ///
  /// In en, this message translates to:
  /// **'Widen area'**
  String get browseWidenRadius;

  /// No description provided for @browseClearFilters.
  ///
  /// In en, this message translates to:
  /// **'Clear filters'**
  String get browseClearFilters;

  /// No description provided for @browseRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get browseRetry;

  /// No description provided for @browseRetryLoadMore.
  ///
  /// In en, this message translates to:
  /// **'Retry loading more'**
  String get browseRetryLoadMore;

  /// No description provided for @browseEndOfFeed.
  ///
  /// In en, this message translates to:
  /// **'You have seen all matching listings'**
  String get browseEndOfFeed;

  /// No description provided for @browseOfflineBanner.
  ///
  /// In en, this message translates to:
  /// **'Offline — showing cached listings'**
  String get browseOfflineBanner;

  /// No description provided for @browseErrorLoading.
  ///
  /// In en, this message translates to:
  /// **'Could not load listings right now'**
  String get browseErrorLoading;

  /// No description provided for @browseSelectCategoryHint.
  ///
  /// In en, this message translates to:
  /// **'Pick a sub-category for dynamic schema filters'**
  String get browseSelectCategoryHint;

  /// No description provided for @browseResultsCount.
  ///
  /// In en, this message translates to:
  /// **'{count} results'**
  String browseResultsCount(int count);

  /// No description provided for @browseSortNewest.
  ///
  /// In en, this message translates to:
  /// **'Newest'**
  String get browseSortNewest;

  /// No description provided for @browseSortNearest.
  ///
  /// In en, this message translates to:
  /// **'Nearest'**
  String get browseSortNearest;

  /// No description provided for @browseSortPriceAsc.
  ///
  /// In en, this message translates to:
  /// **'Price: Low to High'**
  String get browseSortPriceAsc;

  /// No description provided for @browseSortPriceDesc.
  ///
  /// In en, this message translates to:
  /// **'Price: High to Low'**
  String get browseSortPriceDesc;

  /// No description provided for @browseSortRelevance.
  ///
  /// In en, this message translates to:
  /// **'Relevance'**
  String get browseSortRelevance;

  /// No description provided for @browseSortBestValue.
  ///
  /// In en, this message translates to:
  /// **'Best Value'**
  String get browseSortBestValue;

  /// No description provided for @browseSortMostSaved.
  ///
  /// In en, this message translates to:
  /// **'Most Saved'**
  String get browseSortMostSaved;

  /// No description provided for @browseSortSubtitleBestValue.
  ///
  /// In en, this message translates to:
  /// **'Balanced by fair-price verdict, distance, and trust'**
  String get browseSortSubtitleBestValue;

  /// No description provided for @browseSortSubtitleNewest.
  ///
  /// In en, this message translates to:
  /// **'Most recently posted first'**
  String get browseSortSubtitleNewest;

  /// No description provided for @browseSortSubtitleNearest.
  ///
  /// In en, this message translates to:
  /// **'Closest listings first'**
  String get browseSortSubtitleNearest;

  /// No description provided for @browseSortSubtitlePriceAsc.
  ///
  /// In en, this message translates to:
  /// **'Lowest price first'**
  String get browseSortSubtitlePriceAsc;

  /// No description provided for @browseSortSubtitlePriceDesc.
  ///
  /// In en, this message translates to:
  /// **'Highest price first'**
  String get browseSortSubtitlePriceDesc;

  /// No description provided for @browseSortSubtitleRelevance.
  ///
  /// In en, this message translates to:
  /// **'Best keyword match first'**
  String get browseSortSubtitleRelevance;

  /// No description provided for @browseSortSubtitleMostSaved.
  ///
  /// In en, this message translates to:
  /// **'Most saved by buyers'**
  String get browseSortSubtitleMostSaved;

  /// No description provided for @browseRailRecentlyViewed.
  ///
  /// In en, this message translates to:
  /// **'Recently viewed'**
  String get browseRailRecentlyViewed;

  /// No description provided for @browseRailBecauseYouSaved.
  ///
  /// In en, this message translates to:
  /// **'Because you saved'**
  String get browseRailBecauseYouSaved;

  /// No description provided for @browseReset.
  ///
  /// In en, this message translates to:
  /// **'Reset'**
  String get browseReset;

  /// No description provided for @browseDistanceAndArea.
  ///
  /// In en, this message translates to:
  /// **'Distance & Area'**
  String get browseDistanceAndArea;

  /// No description provided for @browseOffAnyArea.
  ///
  /// In en, this message translates to:
  /// **'Off (Any area)'**
  String get browseOffAnyArea;

  /// No description provided for @browseListingType.
  ///
  /// In en, this message translates to:
  /// **'Listing type'**
  String get browseListingType;

  /// No description provided for @browseListingTypeSale.
  ///
  /// In en, this message translates to:
  /// **'Sale'**
  String get browseListingTypeSale;

  /// No description provided for @browseListingTypeRent.
  ///
  /// In en, this message translates to:
  /// **'Rent'**
  String get browseListingTypeRent;

  /// No description provided for @browseListingTypeFree.
  ///
  /// In en, this message translates to:
  /// **'Free'**
  String get browseListingTypeFree;

  /// No description provided for @browseCondition.
  ///
  /// In en, this message translates to:
  /// **'Condition'**
  String get browseCondition;

  /// No description provided for @browseByCategory.
  ///
  /// In en, this message translates to:
  /// **'Browse by category'**
  String get browseByCategory;

  /// No description provided for @browsePickSubCategoryHint.
  ///
  /// In en, this message translates to:
  /// **'Pick a sub-category for more specific filters'**
  String get browsePickSubCategoryHint;

  /// No description provided for @browseApplyFilters.
  ///
  /// In en, this message translates to:
  /// **'Apply filters'**
  String get browseApplyFilters;

  /// No description provided for @browseDistance.
  ///
  /// In en, this message translates to:
  /// **'Distance'**
  String get browseDistance;

  /// No description provided for @compareTitleWithCount.
  ///
  /// In en, this message translates to:
  /// **'Compare ({count} / 4)'**
  String compareTitleWithCount(int count);

  /// No description provided for @compareMetricHeader.
  ///
  /// In en, this message translates to:
  /// **'Metric'**
  String get compareMetricHeader;

  /// No description provided for @compareDiffOnlyLabel.
  ///
  /// In en, this message translates to:
  /// **'Highlight differences only'**
  String get compareDiffOnlyLabel;

  /// No description provided for @compareCrossModeWarning.
  ///
  /// In en, this message translates to:
  /// **'Comparing items across different modes — showing shared price, distance & trust metrics.'**
  String get compareCrossModeWarning;

  /// No description provided for @compareMaxFourToast.
  ///
  /// In en, this message translates to:
  /// **'Maximum 4 items can be compared at once'**
  String get compareMaxFourToast;

  /// No description provided for @compareCrossModeToast.
  ///
  /// In en, this message translates to:
  /// **'Added item from a different mode'**
  String get compareCrossModeToast;

  /// No description provided for @compareCopyAiPrompt.
  ///
  /// In en, this message translates to:
  /// **'Copy AI Prompt'**
  String get compareCopyAiPrompt;

  /// No description provided for @comparePromptCopied.
  ///
  /// In en, this message translates to:
  /// **'Prompt copied for Claude / ChatGPT'**
  String get comparePromptCopied;

  /// No description provided for @compareClearTray.
  ///
  /// In en, this message translates to:
  /// **'Clear'**
  String get compareClearTray;

  /// No description provided for @compareEmptyTitle.
  ///
  /// In en, this message translates to:
  /// **'Select 2 to 4 listings to compare side by side'**
  String get compareEmptyTitle;

  /// No description provided for @compareEmptySubtitle.
  ///
  /// In en, this message translates to:
  /// **'Tap the compare icon on any listing to add it here.'**
  String get compareEmptySubtitle;

  /// No description provided for @compareBrowseListings.
  ///
  /// In en, this message translates to:
  /// **'Browse Listings'**
  String get compareBrowseListings;

  /// No description provided for @compareRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get compareRetry;

  /// No description provided for @compareLoadError.
  ///
  /// In en, this message translates to:
  /// **'Could not load comparison matrix'**
  String get compareLoadError;

  /// No description provided for @compareRowPrice.
  ///
  /// In en, this message translates to:
  /// **'Price'**
  String get compareRowPrice;

  /// No description provided for @compareRowPricePerCent.
  ///
  /// In en, this message translates to:
  /// **'₹ / cent'**
  String get compareRowPricePerCent;

  /// No description provided for @compareRowPricePerSqft.
  ///
  /// In en, this message translates to:
  /// **'₹ / sqft'**
  String get compareRowPricePerSqft;

  /// No description provided for @compareRowPricePerKm.
  ///
  /// In en, this message translates to:
  /// **'₹ / km'**
  String get compareRowPricePerKm;

  /// No description provided for @compareRowDistance.
  ///
  /// In en, this message translates to:
  /// **'Distance'**
  String get compareRowDistance;

  /// No description provided for @compareRowCondition.
  ///
  /// In en, this message translates to:
  /// **'Condition'**
  String get compareRowCondition;

  /// No description provided for @compareRowLocality.
  ///
  /// In en, this message translates to:
  /// **'Locality'**
  String get compareRowLocality;

  /// No description provided for @compareRowSeller.
  ///
  /// In en, this message translates to:
  /// **'Seller'**
  String get compareRowSeller;

  /// No description provided for @compareRowVerdict.
  ///
  /// In en, this message translates to:
  /// **'Fair Price'**
  String get compareRowVerdict;

  /// No description provided for @compareBestBadge.
  ///
  /// In en, this message translates to:
  /// **'Best'**
  String get compareBestBadge;

  /// No description provided for @compareSoldBadge.
  ///
  /// In en, this message translates to:
  /// **'Sold'**
  String get compareSoldBadge;

  /// No description provided for @dealsTitle.
  ///
  /// In en, this message translates to:
  /// **'Deals'**
  String get dealsTitle;

  /// No description provided for @dealsRoleAll.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get dealsRoleAll;

  /// No description provided for @dealsRoleBuying.
  ///
  /// In en, this message translates to:
  /// **'Buying'**
  String get dealsRoleBuying;

  /// No description provided for @dealsRoleSelling.
  ///
  /// In en, this message translates to:
  /// **'Selling'**
  String get dealsRoleSelling;

  /// No description provided for @dealsStatusOpen.
  ///
  /// In en, this message translates to:
  /// **'Open'**
  String get dealsStatusOpen;

  /// No description provided for @dealsStatusArchived.
  ///
  /// In en, this message translates to:
  /// **'Archived'**
  String get dealsStatusArchived;

  /// No description provided for @dealsFilterByMode.
  ///
  /// In en, this message translates to:
  /// **'Filter: {modeLabel}'**
  String dealsFilterByMode(String modeLabel);

  /// No description provided for @dealsPendingAgentBanner.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 pending AI approval} other{{count} pending AI approvals}}'**
  String dealsPendingAgentBanner(int count);

  /// No description provided for @dealsReview.
  ///
  /// In en, this message translates to:
  /// **'Review'**
  String get dealsReview;

  /// No description provided for @dealsEmptyAllTitle.
  ///
  /// In en, this message translates to:
  /// **'No conversations yet'**
  String get dealsEmptyAllTitle;

  /// No description provided for @dealsEmptyAllSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Start a chat from any nearby listing to buy or sell.'**
  String get dealsEmptyAllSubtitle;

  /// No description provided for @dealsEmptyBuying.
  ///
  /// In en, this message translates to:
  /// **'No buying chats yet'**
  String get dealsEmptyBuying;

  /// No description provided for @dealsEmptySelling.
  ///
  /// In en, this message translates to:
  /// **'No selling chats yet'**
  String get dealsEmptySelling;

  /// No description provided for @dealsEmptyArchived.
  ///
  /// In en, this message translates to:
  /// **'No archived chats'**
  String get dealsEmptyArchived;

  /// No description provided for @dealsExploreNearby.
  ///
  /// In en, this message translates to:
  /// **'Explore Nearby'**
  String get dealsExploreNearby;

  /// No description provided for @dealsArchivedToast.
  ///
  /// In en, this message translates to:
  /// **'Conversation archived'**
  String get dealsArchivedToast;

  /// No description provided for @dealsUndo.
  ///
  /// In en, this message translates to:
  /// **'Undo'**
  String get dealsUndo;

  /// No description provided for @dealsArchive.
  ///
  /// In en, this message translates to:
  /// **'Archive chat'**
  String get dealsArchive;

  /// No description provided for @dealsBlockUser.
  ///
  /// In en, this message translates to:
  /// **'Block user'**
  String get dealsBlockUser;

  /// No description provided for @dealsReport.
  ///
  /// In en, this message translates to:
  /// **'Report'**
  String get dealsReport;

  /// No description provided for @dealsMarkSold.
  ///
  /// In en, this message translates to:
  /// **'Mark Sold'**
  String get dealsMarkSold;

  /// No description provided for @dealsBlockedBanner.
  ///
  /// In en, this message translates to:
  /// **'You can no longer message in this conversation.'**
  String get dealsBlockedBanner;

  /// No description provided for @dealsBlockConfirmTitle.
  ///
  /// In en, this message translates to:
  /// **'Block this user?'**
  String get dealsBlockConfirmTitle;

  /// No description provided for @dealsReportSubmitted.
  ///
  /// In en, this message translates to:
  /// **'Report submitted. Thank you.'**
  String get dealsReportSubmitted;

  /// No description provided for @dealsCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get dealsCancel;

  /// No description provided for @dealsConfirm.
  ///
  /// In en, this message translates to:
  /// **'Confirm'**
  String get dealsConfirm;

  /// No description provided for @dealsSubmit.
  ///
  /// In en, this message translates to:
  /// **'Submit'**
  String get dealsSubmit;

  /// No description provided for @dealsRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get dealsRetry;

  /// No description provided for @dealsTapToRetry.
  ///
  /// In en, this message translates to:
  /// **'Tap to retry'**
  String get dealsTapToRetry;

  /// No description provided for @dealsTypeMessageHint.
  ///
  /// In en, this message translates to:
  /// **'Type a message...'**
  String get dealsTypeMessageHint;

  /// No description provided for @dealsTypingLabel.
  ///
  /// In en, this message translates to:
  /// **'typing...'**
  String get dealsTypingLabel;

  /// No description provided for @dealsPhotoLabel.
  ///
  /// In en, this message translates to:
  /// **'Photo'**
  String get dealsPhotoLabel;

  /// No description provided for @dealsStartSafelyPrompt.
  ///
  /// In en, this message translates to:
  /// **'Start the conversation safely in Sell-Ox'**
  String get dealsStartSafelyPrompt;

  /// No description provided for @dealsScamWarningDefault.
  ///
  /// In en, this message translates to:
  /// **'Safety warning: never pay an advance or share OTPs/payment QRs.'**
  String get dealsScamWarningDefault;

  /// No description provided for @dealsLoadError.
  ///
  /// In en, this message translates to:
  /// **'Could not load conversations'**
  String get dealsLoadError;

  /// No description provided for @dealsReconnecting.
  ///
  /// In en, this message translates to:
  /// **'Reconnecting live chat...'**
  String get dealsReconnecting;

  /// No description provided for @dealsQuickReplySeller1.
  ///
  /// In en, this message translates to:
  /// **'Yes, still available!'**
  String get dealsQuickReplySeller1;

  /// No description provided for @dealsQuickReplySeller2.
  ///
  /// In en, this message translates to:
  /// **'When would you like to inspect?'**
  String get dealsQuickReplySeller2;

  /// No description provided for @dealsQuickReplySeller3.
  ///
  /// In en, this message translates to:
  /// **'Slightly negotiable'**
  String get dealsQuickReplySeller3;

  /// No description provided for @dealsQuickReplySeller4.
  ///
  /// In en, this message translates to:
  /// **'Can meet at a public spot nearby'**
  String get dealsQuickReplySeller4;

  /// No description provided for @dealsQuickReplyBuyer1.
  ///
  /// In en, this message translates to:
  /// **'Is this still available?'**
  String get dealsQuickReplyBuyer1;

  /// No description provided for @dealsQuickReplyBuyer2.
  ///
  /// In en, this message translates to:
  /// **'What is your best price?'**
  String get dealsQuickReplyBuyer2;

  /// No description provided for @dealsQuickReplyBuyer3.
  ///
  /// In en, this message translates to:
  /// **'Can we meet today?'**
  String get dealsQuickReplyBuyer3;

  /// No description provided for @dealsQuickReplyBuyer4.
  ///
  /// In en, this message translates to:
  /// **'Can you share more photos?'**
  String get dealsQuickReplyBuyer4;

  /// No description provided for @dealsAiApprovals.
  ///
  /// In en, this message translates to:
  /// **'AI Approvals'**
  String get dealsAiApprovals;

  /// No description provided for @dealsFocusAddedToast.
  ///
  /// In en, this message translates to:
  /// **'Moved to Main Focus Deals'**
  String get dealsFocusAddedToast;

  /// No description provided for @dealsFocusRemovedToast.
  ///
  /// In en, this message translates to:
  /// **'Removed from Main Focus Deals'**
  String get dealsFocusRemovedToast;

  /// No description provided for @dealsOutOfFocusAddedToast.
  ///
  /// In en, this message translates to:
  /// **'Moved to Out-of-Focus Deals'**
  String get dealsOutOfFocusAddedToast;

  /// No description provided for @dealsOutOfFocusRemovedToast.
  ///
  /// In en, this message translates to:
  /// **'Restored to All Conversations'**
  String get dealsOutOfFocusRemovedToast;

  /// No description provided for @dealsAllConversations.
  ///
  /// In en, this message translates to:
  /// **'All Conversations'**
  String get dealsAllConversations;

  /// No description provided for @dealsMainFocusHeaderCount.
  ///
  /// In en, this message translates to:
  /// **'Main Focus Deals ({count})'**
  String dealsMainFocusHeaderCount(int count);

  /// No description provided for @dealsMainFocusHeaderEmpty.
  ///
  /// In en, this message translates to:
  /// **'Main Focus Deals · Tap ☆ on any chat to pin here'**
  String get dealsMainFocusHeaderEmpty;

  /// No description provided for @dealsOutOfFocusHeaderCount.
  ///
  /// In en, this message translates to:
  /// **'Out-of-Focus Deals ({count})'**
  String dealsOutOfFocusHeaderCount(int count);

  /// No description provided for @dealsMaskedCallReady.
  ///
  /// In en, this message translates to:
  /// **'Masked relay call bridge ready ({scheme}: relay)'**
  String dealsMaskedCallReady(String scheme);

  /// No description provided for @dealsOfferAmountLabel.
  ///
  /// In en, this message translates to:
  /// **'Offer amount (INR)'**
  String get dealsOfferAmountLabel;

  /// No description provided for @dealsOfferNoteLabel.
  ///
  /// In en, this message translates to:
  /// **'Exchange or pickup note (optional)'**
  String get dealsOfferNoteLabel;

  /// No description provided for @dealsNoSafeMeetSpots.
  ///
  /// In en, this message translates to:
  /// **'Could not find safe meet spots for this location yet.'**
  String get dealsNoSafeMeetSpots;

  /// No description provided for @dealsFindingSafeMeetSpots.
  ///
  /// In en, this message translates to:
  /// **'Finding safe meet spots near your location with AI...'**
  String get dealsFindingSafeMeetSpots;

  /// No description provided for @dealsSuggestedNearListing.
  ///
  /// In en, this message translates to:
  /// **'Suggested near listing area: {locality}'**
  String dealsSuggestedNearListing(String locality);

  /// No description provided for @dealsSuggestedNearYou.
  ///
  /// In en, this message translates to:
  /// **'Suggested near you: {locality}'**
  String dealsSuggestedNearYou(String locality);

  /// No description provided for @dealsMeetingNotesLabel.
  ///
  /// In en, this message translates to:
  /// **'Meeting notes (optional)'**
  String get dealsMeetingNotesLabel;

  /// No description provided for @dealsProposeSafeMeetVisit.
  ///
  /// In en, this message translates to:
  /// **'Propose SafeMeetSpot visit'**
  String get dealsProposeSafeMeetVisit;

  /// No description provided for @dealsIdVerified.
  ///
  /// In en, this message translates to:
  /// **'ID Verified'**
  String get dealsIdVerified;

  /// No description provided for @dealsVerifiedDealer.
  ///
  /// In en, this message translates to:
  /// **'Verified Dealer'**
  String get dealsVerifiedDealer;

  /// No description provided for @dealsPhoneVerified.
  ///
  /// In en, this message translates to:
  /// **'Phone Verified'**
  String get dealsPhoneVerified;

  /// No description provided for @dealsMakeOffer.
  ///
  /// In en, this message translates to:
  /// **'Make Offer'**
  String get dealsMakeOffer;

  /// No description provided for @dealsScheduleVisit.
  ///
  /// In en, this message translates to:
  /// **'Schedule Visit'**
  String get dealsScheduleVisit;

  /// No description provided for @dealsStageToggle.
  ///
  /// In en, this message translates to:
  /// **'Deal stage'**
  String get dealsStageToggle;

  /// No description provided for @dealsIcsCopied.
  ///
  /// In en, this message translates to:
  /// **'Calendar invite (.ics) copied to clipboard'**
  String get dealsIcsCopied;

  /// No description provided for @dealsSafetySummaryCopied.
  ///
  /// In en, this message translates to:
  /// **'Safety trip summary copied to share'**
  String get dealsSafetySummaryCopied;

  /// No description provided for @dealsOfferAccepted.
  ///
  /// In en, this message translates to:
  /// **'Accepted'**
  String get dealsOfferAccepted;

  /// No description provided for @dealsOfferDeclined.
  ///
  /// In en, this message translates to:
  /// **'Declined'**
  String get dealsOfferDeclined;

  /// No description provided for @dealsOfferWithdrawn.
  ///
  /// In en, this message translates to:
  /// **'Withdrawn'**
  String get dealsOfferWithdrawn;

  /// No description provided for @dealsOfferExpired.
  ///
  /// In en, this message translates to:
  /// **'Expired'**
  String get dealsOfferExpired;

  /// No description provided for @dealsOfferExpiresInHm.
  ///
  /// In en, this message translates to:
  /// **'Expires in {hours}h {minutes}m'**
  String dealsOfferExpiresInHm(int hours, int minutes);

  /// No description provided for @dealsOfferExpiresInM.
  ///
  /// In en, this message translates to:
  /// **'Expires in {minutes}m'**
  String dealsOfferExpiresInM(int minutes);

  /// No description provided for @dealsScamBannerTitle.
  ///
  /// In en, this message translates to:
  /// **'Stay safe — never pay in advance'**
  String get dealsScamBannerTitle;

  /// No description provided for @dealsScamBannerBody.
  ///
  /// In en, this message translates to:
  /// **'Never send UPI advances, scan payment QRs to receive money, or share OTP codes.'**
  String get dealsScamBannerBody;

  /// No description provided for @dealsSpotPoliceAid.
  ///
  /// In en, this message translates to:
  /// **'Police Aid Post'**
  String get dealsSpotPoliceAid;

  /// No description provided for @dealsSpotMetro.
  ///
  /// In en, this message translates to:
  /// **'Metro Station'**
  String get dealsSpotMetro;

  /// No description provided for @dealsSpotMall.
  ///
  /// In en, this message translates to:
  /// **'Shopping Mall'**
  String get dealsSpotMall;

  /// No description provided for @dealsSpotTechparkGate.
  ///
  /// In en, this message translates to:
  /// **'Techpark Gate'**
  String get dealsSpotTechparkGate;

  /// No description provided for @dealsSpotFuelStation.
  ///
  /// In en, this message translates to:
  /// **'Fuel Station'**
  String get dealsSpotFuelStation;

  /// No description provided for @dealsSpotPublicLandmark.
  ///
  /// In en, this message translates to:
  /// **'Public Landmark'**
  String get dealsSpotPublicLandmark;

  /// No description provided for @dealsDistanceMeters.
  ///
  /// In en, this message translates to:
  /// **'{meters} m'**
  String dealsDistanceMeters(int meters);

  /// No description provided for @dealsDistanceKm.
  ///
  /// In en, this message translates to:
  /// **'{km} km'**
  String dealsDistanceKm(String km);

  /// No description provided for @dealsSafetyTripSummary.
  ///
  /// In en, this message translates to:
  /// **'Sell-Ox Safety Trip Summary\n• Item: {listingTitle}\n• Meeting with: {counterpartyName}\n• Time: {formattedIst}\n• Location: {location}{spotTag}\n• Status: {status}\nSafety reminder: Meet in public/CCTV areas. Never pay UPI advances or share OTPs.'**
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status);

  /// No description provided for @dealsTimelineInquiry.
  ///
  /// In en, this message translates to:
  /// **'Inquiry'**
  String get dealsTimelineInquiry;

  /// No description provided for @dealsTimelineNegotiating.
  ///
  /// In en, this message translates to:
  /// **'Negotiating'**
  String get dealsTimelineNegotiating;

  /// No description provided for @dealsTimelineVisitScheduled.
  ///
  /// In en, this message translates to:
  /// **'Visit Scheduled'**
  String get dealsTimelineVisitScheduled;

  /// No description provided for @dealsTimelineAgreed.
  ///
  /// In en, this message translates to:
  /// **'Agreed'**
  String get dealsTimelineAgreed;

  /// No description provided for @dealsTimelineCompleted.
  ///
  /// In en, this message translates to:
  /// **'Completed'**
  String get dealsTimelineCompleted;

  /// No description provided for @dealsChatOnly.
  ///
  /// In en, this message translates to:
  /// **'Chat only'**
  String get dealsChatOnly;

  /// No description provided for @dealsMaskedCall.
  ///
  /// In en, this message translates to:
  /// **'Masked Call'**
  String get dealsMaskedCall;

  /// No description provided for @dealsCallsDisabledSemantics.
  ///
  /// In en, this message translates to:
  /// **'Calls disabled — chat only mode'**
  String get dealsCallsDisabledSemantics;

  /// No description provided for @dealsMaskedCallSemantics.
  ///
  /// In en, this message translates to:
  /// **'Place a privacy-protected masked call'**
  String get dealsMaskedCallSemantics;

  /// No description provided for @dealsSafetyWarningLabel.
  ///
  /// In en, this message translates to:
  /// **'Safety warning'**
  String get dealsSafetyWarningLabel;

  /// No description provided for @dealsProgressStageSemantics.
  ///
  /// In en, this message translates to:
  /// **'Deal progress stage: {stage}'**
  String dealsProgressStageSemantics(String stage);

  /// No description provided for @dealsTimelineTitle.
  ///
  /// In en, this message translates to:
  /// **'Deal timeline'**
  String get dealsTimelineTitle;

  /// No description provided for @dealsCancelled.
  ///
  /// In en, this message translates to:
  /// **'Cancelled'**
  String get dealsCancelled;

  /// No description provided for @dealsOfferDraft.
  ///
  /// In en, this message translates to:
  /// **'Draft Offer'**
  String get dealsOfferDraft;

  /// No description provided for @dealsOfferYours.
  ///
  /// In en, this message translates to:
  /// **'Your Offer'**
  String get dealsOfferYours;

  /// No description provided for @dealsOfferReceived.
  ///
  /// In en, this message translates to:
  /// **'Received Offer'**
  String get dealsOfferReceived;

  /// No description provided for @dealsOfferSend.
  ///
  /// In en, this message translates to:
  /// **'Send Offer'**
  String get dealsOfferSend;

  /// No description provided for @dealsOfferAccept.
  ///
  /// In en, this message translates to:
  /// **'Accept'**
  String get dealsOfferAccept;

  /// No description provided for @dealsOfferCounter.
  ///
  /// In en, this message translates to:
  /// **'Counter'**
  String get dealsOfferCounter;

  /// No description provided for @dealsOfferDecline.
  ///
  /// In en, this message translates to:
  /// **'Decline'**
  String get dealsOfferDecline;

  /// No description provided for @dealsOfferWithdraw.
  ///
  /// In en, this message translates to:
  /// **'Withdraw'**
  String get dealsOfferWithdraw;

  /// No description provided for @dealsVisitConfirmed.
  ///
  /// In en, this message translates to:
  /// **'Confirmed'**
  String get dealsVisitConfirmed;

  /// No description provided for @dealsVisitNoShow.
  ///
  /// In en, this message translates to:
  /// **'No-show'**
  String get dealsVisitNoShow;

  /// No description provided for @dealsVisitCompleted.
  ///
  /// In en, this message translates to:
  /// **'Completed'**
  String get dealsVisitCompleted;

  /// No description provided for @dealsVisitRescheduled.
  ///
  /// In en, this message translates to:
  /// **'Rescheduled'**
  String get dealsVisitRescheduled;

  /// No description provided for @dealsVisitProposed.
  ///
  /// In en, this message translates to:
  /// **'Proposed'**
  String get dealsVisitProposed;

  /// No description provided for @dealsPrivacySafeMeetSpot.
  ///
  /// In en, this message translates to:
  /// **'Curated SafeMeetSpot ({spotType})'**
  String dealsPrivacySafeMeetSpot(String spotType);

  /// No description provided for @dealsPrivacyRevealed.
  ///
  /// In en, this message translates to:
  /// **'Exact address revealed after confirmation'**
  String get dealsPrivacyRevealed;

  /// No description provided for @dealsPrivacyHidden.
  ///
  /// In en, this message translates to:
  /// **'Exact address hidden until visit is CONFIRMED'**
  String get dealsPrivacyHidden;

  /// No description provided for @dealsVisitScheduleLabel.
  ///
  /// In en, this message translates to:
  /// **'Visit schedule'**
  String get dealsVisitScheduleLabel;

  /// No description provided for @dealsVisitScheduledTitle.
  ///
  /// In en, this message translates to:
  /// **'Scheduled visit'**
  String get dealsVisitScheduledTitle;

  /// No description provided for @dealsVisitCancelReason.
  ///
  /// In en, this message translates to:
  /// **'Reason: {reason}'**
  String dealsVisitCancelReason(String reason);

  /// No description provided for @dealsVisitConfirm.
  ///
  /// In en, this message translates to:
  /// **'Confirm visit'**
  String get dealsVisitConfirm;

  /// No description provided for @dealsVisitReschedule.
  ///
  /// In en, this message translates to:
  /// **'Reschedule'**
  String get dealsVisitReschedule;

  /// No description provided for @dealsVisitAddToCalendar.
  ///
  /// In en, this message translates to:
  /// **'Add to calendar (.ics)'**
  String get dealsVisitAddToCalendar;

  /// No description provided for @dealsVisitShareSafety.
  ///
  /// In en, this message translates to:
  /// **'Share safety trip'**
  String get dealsVisitShareSafety;

  /// No description provided for @exploreListView.
  ///
  /// In en, this message translates to:
  /// **'List View'**
  String get exploreListView;

  /// No description provided for @exploreSearchThisArea.
  ///
  /// In en, this message translates to:
  /// **'Search this area'**
  String get exploreSearchThisArea;

  /// No description provided for @exploreMoreFilters.
  ///
  /// In en, this message translates to:
  /// **'More'**
  String get exploreMoreFilters;

  /// No description provided for @exploreAllSubCategories.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get exploreAllSubCategories;

  /// No description provided for @exploreMyLocation.
  ///
  /// In en, this message translates to:
  /// **'My location'**
  String get exploreMyLocation;

  /// No description provided for @exploreRadiusTitle.
  ///
  /// In en, this message translates to:
  /// **'Search distance & area'**
  String get exploreRadiusTitle;

  /// No description provided for @exploreApplyRadius.
  ///
  /// In en, this message translates to:
  /// **'Apply'**
  String get exploreApplyRadius;

  /// No description provided for @exploreRadiusKm.
  ///
  /// In en, this message translates to:
  /// **'{km} km'**
  String exploreRadiusKm(int km);

  /// No description provided for @exploreAllIndiaLabel.
  ///
  /// In en, this message translates to:
  /// **'All India'**
  String get exploreAllIndiaLabel;

  /// No description provided for @exploreStateScopeLabel.
  ///
  /// In en, this message translates to:
  /// **'State'**
  String get exploreStateScopeLabel;

  /// No description provided for @exploreSelectStateHint.
  ///
  /// In en, this message translates to:
  /// **'Select state'**
  String get exploreSelectStateHint;

  /// No description provided for @exploreHideBannerTooltip.
  ///
  /// In en, this message translates to:
  /// **'Hide'**
  String get exploreHideBannerTooltip;

  /// No description provided for @exploreSearchAllIndia.
  ///
  /// In en, this message translates to:
  /// **'Search All India'**
  String get exploreSearchAllIndia;

  /// No description provided for @exploreWidenToKm.
  ///
  /// In en, this message translates to:
  /// **'Widen to {km} km'**
  String exploreWidenToKm(int km);

  /// No description provided for @exploreOfflineCachedBanner.
  ///
  /// In en, this message translates to:
  /// **'Offline — showing cached area'**
  String get exploreOfflineCachedBanner;

  /// No description provided for @exploreEmptyTitle.
  ///
  /// In en, this message translates to:
  /// **'No listings in this area right now'**
  String get exploreEmptyTitle;

  /// No description provided for @exploreClearFilters.
  ///
  /// In en, this message translates to:
  /// **'Clear filters'**
  String get exploreClearFilters;

  /// No description provided for @exploreListingsInView.
  ///
  /// In en, this message translates to:
  /// **'{count} listings in view'**
  String exploreListingsInView(int count);

  /// No description provided for @exploreExactPlotBoundary.
  ///
  /// In en, this message translates to:
  /// **'Exact plot boundary'**
  String get exploreExactPlotBoundary;

  /// No description provided for @exploreApproximatePrivacyRing.
  ///
  /// In en, this message translates to:
  /// **'Approximate location'**
  String get exploreApproximatePrivacyRing;

  /// No description provided for @exploreRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get exploreRetry;

  /// No description provided for @exploreErrorLoadingMap.
  ///
  /// In en, this message translates to:
  /// **'Could not update map results right now'**
  String get exploreErrorLoadingMap;

  /// No description provided for @exploreTechnoparkFallbackHint.
  ///
  /// In en, this message translates to:
  /// **'Showing Technopark area'**
  String get exploreTechnoparkFallbackHint;

  /// No description provided for @explorePriceVerdictGood.
  ///
  /// In en, this message translates to:
  /// **'Good price'**
  String get explorePriceVerdictGood;

  /// No description provided for @explorePriceVerdictFair.
  ///
  /// In en, this message translates to:
  /// **'Fair price'**
  String get explorePriceVerdictFair;

  /// No description provided for @explorePriceVerdictHigh.
  ///
  /// In en, this message translates to:
  /// **'High price'**
  String get explorePriceVerdictHigh;

  /// No description provided for @explorePriceVerdictUnknown.
  ///
  /// In en, this message translates to:
  /// **'No estimate'**
  String get explorePriceVerdictUnknown;

  /// No description provided for @exploreHeatmapUnitPerCent.
  ///
  /// In en, this message translates to:
  /// **'₹/cent'**
  String get exploreHeatmapUnitPerCent;

  /// No description provided for @exploreHeatmapUnitPerSqft.
  ///
  /// In en, this message translates to:
  /// **'₹/sqft'**
  String get exploreHeatmapUnitPerSqft;

  /// No description provided for @exploreGpsServiceDisabled.
  ///
  /// In en, this message translates to:
  /// **'Turn on device Location (GPS) to center on your position.'**
  String get exploreGpsServiceDisabled;

  /// No description provided for @exploreGpsPermissionBlocked.
  ///
  /// In en, this message translates to:
  /// **'Allow Location permission to show listings near you.'**
  String get exploreGpsPermissionBlocked;

  /// No description provided for @exploreGpsAcquireFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not acquire GPS fix right now.'**
  String get exploreGpsAcquireFailed;

  /// No description provided for @exploreSettings.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get exploreSettings;

  /// No description provided for @exploreSafeMeetSpotsEmpty.
  ///
  /// In en, this message translates to:
  /// **'Could not find safe meet spots for this location yet.'**
  String get exploreSafeMeetSpotsEmpty;

  /// No description provided for @exploreSafeMeetSpotsLoading.
  ///
  /// In en, this message translates to:
  /// **'Finding safe meet spots near your location with AI...'**
  String get exploreSafeMeetSpotsLoading;

  /// No description provided for @exploreLassoAreaApplied.
  ///
  /// In en, this message translates to:
  /// **'Custom polygon area applied to search'**
  String get exploreLassoAreaApplied;

  /// No description provided for @exploreClusterFree.
  ///
  /// In en, this message translates to:
  /// **'Free'**
  String get exploreClusterFree;

  /// No description provided for @exploreDistance.
  ///
  /// In en, this message translates to:
  /// **'Distance'**
  String get exploreDistance;

  /// No description provided for @exploreHeatmap.
  ///
  /// In en, this message translates to:
  /// **'Heatmap'**
  String get exploreHeatmap;

  /// No description provided for @exploreDrawArea.
  ///
  /// In en, this message translates to:
  /// **'Draw area'**
  String get exploreDrawArea;

  /// No description provided for @exploreSafeMeetSpot.
  ///
  /// In en, this message translates to:
  /// **'SafeMeetSpot'**
  String get exploreSafeMeetSpot;

  /// No description provided for @exploreAskAi.
  ///
  /// In en, this message translates to:
  /// **'Ask AI'**
  String get exploreAskAi;

  /// No description provided for @exploreZoomToPlot.
  ///
  /// In en, this message translates to:
  /// **'Zoom to Plot'**
  String get exploreZoomToPlot;

  /// No description provided for @exploreZoomToAd.
  ///
  /// In en, this message translates to:
  /// **'Zoom to Ad'**
  String get exploreZoomToAd;

  /// No description provided for @exploreZoomBack.
  ///
  /// In en, this message translates to:
  /// **'Zoom Back'**
  String get exploreZoomBack;

  /// No description provided for @exploreZoomInBannerTitle.
  ///
  /// In en, this message translates to:
  /// **'Too many ads in this wide area'**
  String get exploreZoomInBannerTitle;

  /// No description provided for @exploreZoomInBannerSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Showing {shownCount} of {totalCount} listings. Zoom in to see all ads accurately.'**
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount);

  /// No description provided for @exploreDismiss.
  ///
  /// In en, this message translates to:
  /// **'Dismiss'**
  String get exploreDismiss;

  /// No description provided for @exploreZoomIn.
  ///
  /// In en, this message translates to:
  /// **'Zoom in'**
  String get exploreZoomIn;

  /// No description provided for @exploreViewAllInList.
  ///
  /// In en, this message translates to:
  /// **'View all ({totalCount})'**
  String exploreViewAllInList(int totalCount);

  /// No description provided for @exploreHeatmapTitle.
  ///
  /// In en, this message translates to:
  /// **'Price heatmap'**
  String get exploreHeatmapTitle;

  /// No description provided for @exploreHeatmapLow.
  ///
  /// In en, this message translates to:
  /// **'Low'**
  String get exploreHeatmapLow;

  /// No description provided for @exploreHeatmapHigh.
  ///
  /// In en, this message translates to:
  /// **'High'**
  String get exploreHeatmapHigh;

  /// No description provided for @exploreHeatmapSuppressed.
  ///
  /// In en, this message translates to:
  /// **'{suppressedCount} areas hidden for privacy (< {threshold} comps)'**
  String exploreHeatmapSuppressed(int suppressedCount, int threshold);

  /// No description provided for @exploreHeatmapThresholdNote.
  ///
  /// In en, this message translates to:
  /// **'Shown only for cells with {threshold}+ comps'**
  String exploreHeatmapThresholdNote(int threshold);

  /// No description provided for @exploreHeatmapHideOverlay.
  ///
  /// In en, this message translates to:
  /// **'Hide overlay'**
  String get exploreHeatmapHideOverlay;

  /// No description provided for @exploreHeatmapShowOverlay.
  ///
  /// In en, this message translates to:
  /// **'Show overlay'**
  String get exploreHeatmapShowOverlay;

  /// No description provided for @exploreLassoStatusClosed.
  ///
  /// In en, this message translates to:
  /// **'Area selected ({count} points)'**
  String exploreLassoStatusClosed(int count);

  /// No description provided for @exploreLassoStatusDrawing.
  ///
  /// In en, this message translates to:
  /// **'Draw area on map ({count} points)'**
  String exploreLassoStatusDrawing(int count);

  /// No description provided for @exploreLassoUndo.
  ///
  /// In en, this message translates to:
  /// **'Undo'**
  String get exploreLassoUndo;

  /// No description provided for @exploreLassoCloseShape.
  ///
  /// In en, this message translates to:
  /// **'Close shape'**
  String get exploreLassoCloseShape;

  /// No description provided for @exploreLassoClear.
  ///
  /// In en, this message translates to:
  /// **'Clear'**
  String get exploreLassoClear;

  /// No description provided for @exploreLassoSaveArea.
  ///
  /// In en, this message translates to:
  /// **'Save this area'**
  String get exploreLassoSaveArea;

  /// No description provided for @exploreSafeMeetSpotSemantics.
  ///
  /// In en, this message translates to:
  /// **'Choose a SafeMeetSpot'**
  String get exploreSafeMeetSpotSemantics;

  /// No description provided for @exploreSafeMeetSpotHeader.
  ///
  /// In en, this message translates to:
  /// **'SafeMeetSpots near you'**
  String get exploreSafeMeetSpotHeader;

  /// No description provided for @exploreSafeMeetSpotSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Pick a well-lit public pin with CCTV or security presence.'**
  String get exploreSafeMeetSpotSubtitle;

  /// No description provided for @exploreSafeMeetSpotFilterEmpty.
  ///
  /// In en, this message translates to:
  /// **'No SafeMeetSpots match this filter.'**
  String get exploreSafeMeetSpotFilterEmpty;

  /// No description provided for @exploreSafeMeetSpot24Hours.
  ///
  /// In en, this message translates to:
  /// **'24×7'**
  String get exploreSafeMeetSpot24Hours;

  /// No description provided for @exploreOffMapArea.
  ///
  /// In en, this message translates to:
  /// **'Off (Map area)'**
  String get exploreOffMapArea;

  /// No description provided for @listingTakenInAppBadge.
  ///
  /// In en, this message translates to:
  /// **'Taken in Sell-Ox'**
  String get listingTakenInAppBadge;

  /// No description provided for @listingNegotiable.
  ///
  /// In en, this message translates to:
  /// **'Negotiable'**
  String get listingNegotiable;

  /// No description provided for @listingOpenToExchange.
  ///
  /// In en, this message translates to:
  /// **'Open to Exchange'**
  String get listingOpenToExchange;

  /// No description provided for @listingSoldBanner.
  ///
  /// In en, this message translates to:
  /// **'This item has been sold. Check similar listings below.'**
  String get listingSoldBanner;

  /// No description provided for @listingReservedBanner.
  ///
  /// In en, this message translates to:
  /// **'This listing is currently reserved.'**
  String get listingReservedBanner;

  /// No description provided for @listingUnavailableTitle.
  ///
  /// In en, this message translates to:
  /// **'This listing is no longer available'**
  String get listingUnavailableTitle;

  /// No description provided for @listingBrowseNearby.
  ///
  /// In en, this message translates to:
  /// **'Browse Nearby'**
  String get listingBrowseNearby;

  /// No description provided for @listingRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get listingRetry;

  /// No description provided for @listingApproxLocationCaption.
  ///
  /// In en, this message translates to:
  /// **'Approximate area — exact address hidden for seller safety'**
  String get listingApproxLocationCaption;

  /// No description provided for @listingPlotBoundaryCaption.
  ///
  /// In en, this message translates to:
  /// **'Plot boundary outline'**
  String get listingPlotBoundaryCaption;

  /// No description provided for @listingSpecificationsTitle.
  ///
  /// In en, this message translates to:
  /// **'Specifications'**
  String get listingSpecificationsTitle;

  /// No description provided for @listingDescriptionTitle.
  ///
  /// In en, this message translates to:
  /// **'Description'**
  String get listingDescriptionTitle;

  /// No description provided for @listingSimilarListingsTitle.
  ///
  /// In en, this message translates to:
  /// **'Similar Listings'**
  String get listingSimilarListingsTitle;

  /// No description provided for @listingSellerCardTitle.
  ///
  /// In en, this message translates to:
  /// **'Seller'**
  String get listingSellerCardTitle;

  /// No description provided for @listingViewProfile.
  ///
  /// In en, this message translates to:
  /// **'View Profile'**
  String get listingViewProfile;

  /// No description provided for @listingChatWithSeller.
  ///
  /// In en, this message translates to:
  /// **'Chat with Seller'**
  String get listingChatWithSeller;

  /// No description provided for @listingSave.
  ///
  /// In en, this message translates to:
  /// **'Save'**
  String get listingSave;

  /// No description provided for @listingSaved.
  ///
  /// In en, this message translates to:
  /// **'Saved'**
  String get listingSaved;

  /// No description provided for @listingReport.
  ///
  /// In en, this message translates to:
  /// **'Report Listing'**
  String get listingReport;

  /// No description provided for @listingReportSubmitted.
  ///
  /// In en, this message translates to:
  /// **'Report submitted. Thank you.'**
  String get listingReportSubmitted;

  /// No description provided for @listingCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get listingCancel;

  /// No description provided for @listingSubmit.
  ///
  /// In en, this message translates to:
  /// **'Submit'**
  String get listingSubmit;

  /// No description provided for @listingDetailsOptional.
  ///
  /// In en, this message translates to:
  /// **'Additional details (optional)'**
  String get listingDetailsOptional;

  /// No description provided for @listingAreaConverterTitle.
  ///
  /// In en, this message translates to:
  /// **'Area & Unit Rate'**
  String get listingAreaConverterTitle;

  /// No description provided for @listingEmiEstimatorTitle.
  ///
  /// In en, this message translates to:
  /// **'Estimated EMI Calculator'**
  String get listingEmiEstimatorTitle;

  /// No description provided for @listingEmiMonthlyLabel.
  ///
  /// In en, this message translates to:
  /// **'Monthly EMI'**
  String get listingEmiMonthlyLabel;

  /// No description provided for @listingDownPaymentLabel.
  ///
  /// In en, this message translates to:
  /// **'Down payment'**
  String get listingDownPaymentLabel;

  /// No description provided for @listingInterestRateLabel.
  ///
  /// In en, this message translates to:
  /// **'Interest rate'**
  String get listingInterestRateLabel;

  /// No description provided for @listingTenureLabel.
  ///
  /// In en, this message translates to:
  /// **'Tenure'**
  String get listingTenureLabel;

  /// No description provided for @listingGadgetCalloutsTitle.
  ///
  /// In en, this message translates to:
  /// **'Key Spec Highlights'**
  String get listingGadgetCalloutsTitle;

  /// No description provided for @listingBatteryHealth.
  ///
  /// In en, this message translates to:
  /// **'Battery Health'**
  String get listingBatteryHealth;

  /// No description provided for @listingBillAvailable.
  ///
  /// In en, this message translates to:
  /// **'Original Bill'**
  String get listingBillAvailable;

  /// No description provided for @listingBoxAvailable.
  ///
  /// In en, this message translates to:
  /// **'Original Box'**
  String get listingBoxAvailable;

  /// No description provided for @listingWarrantyLabel.
  ///
  /// In en, this message translates to:
  /// **'Warranty'**
  String get listingWarrantyLabel;

  /// No description provided for @listingPickupSizeLabel.
  ///
  /// In en, this message translates to:
  /// **'Pickup Size'**
  String get listingPickupSizeLabel;

  /// No description provided for @listingReasonScam.
  ///
  /// In en, this message translates to:
  /// **'Scam / Fraud'**
  String get listingReasonScam;

  /// No description provided for @listingReasonMisleading.
  ///
  /// In en, this message translates to:
  /// **'Misleading details'**
  String get listingReasonMisleading;

  /// No description provided for @listingReasonOffensive.
  ///
  /// In en, this message translates to:
  /// **'Offensive content'**
  String get listingReasonOffensive;

  /// No description provided for @listingReasonOther.
  ///
  /// In en, this message translates to:
  /// **'Other'**
  String get listingReasonOther;

  /// No description provided for @listingAskQuestionTitle.
  ///
  /// In en, this message translates to:
  /// **'Ask a public question'**
  String get listingAskQuestionTitle;

  /// No description provided for @listingAskQuestionHint.
  ///
  /// In en, this message translates to:
  /// **'e.g., Is original bill or service history available?'**
  String get listingAskQuestionHint;

  /// No description provided for @listingPostQuestion.
  ///
  /// In en, this message translates to:
  /// **'Post question'**
  String get listingPostQuestion;

  /// No description provided for @listingYou.
  ///
  /// In en, this message translates to:
  /// **'You'**
  String get listingYou;

  /// No description provided for @listingReasonProhibitedItem.
  ///
  /// In en, this message translates to:
  /// **'Prohibited item'**
  String get listingReasonProhibitedItem;

  /// No description provided for @listingReasonWrongCategory.
  ///
  /// In en, this message translates to:
  /// **'Wrong category'**
  String get listingReasonWrongCategory;

  /// No description provided for @listingReasonDuplicate.
  ///
  /// In en, this message translates to:
  /// **'Duplicate ad'**
  String get listingReasonDuplicate;

  /// No description provided for @listingReasonAlreadySold.
  ///
  /// In en, this message translates to:
  /// **'Already sold'**
  String get listingReasonAlreadySold;

  /// No description provided for @listingReportSheetSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Select a reason. Reported ads are immediately hidden from your feed.'**
  String get listingReportSheetSubtitle;

  /// No description provided for @listingReportSubmitError.
  ///
  /// In en, this message translates to:
  /// **'Could not submit report right now. Please try again.'**
  String get listingReportSubmitError;

  /// No description provided for @listingReportSubmittedTitle.
  ///
  /// In en, this message translates to:
  /// **'Report submitted'**
  String get listingReportSubmittedTitle;

  /// No description provided for @listingReportSubmittedHiddenBody.
  ///
  /// In en, this message translates to:
  /// **'Report submitted — this ad has been hidden from your feed.'**
  String get listingReportSubmittedHiddenBody;

  /// No description provided for @listingReportQuarantinedBody.
  ///
  /// In en, this message translates to:
  /// **'This ad has been temporarily suspended for safety review.'**
  String get listingReportQuarantinedBody;

  /// No description provided for @listingBlockSellerError.
  ///
  /// In en, this message translates to:
  /// **'Could not block seller right now.'**
  String get listingBlockSellerError;

  /// No description provided for @listingBlockSeller.
  ///
  /// In en, this message translates to:
  /// **'Block Seller'**
  String get listingBlockSeller;

  /// No description provided for @listingDone.
  ///
  /// In en, this message translates to:
  /// **'Done'**
  String get listingDone;

  /// No description provided for @listingSellerBlockedSnackbar.
  ///
  /// In en, this message translates to:
  /// **'Seller blocked. You will no longer see their ads.'**
  String get listingSellerBlockedSnackbar;

  /// No description provided for @listingFallbackBandExplanation.
  ///
  /// In en, this message translates to:
  /// **'Estimated from comparable nearby listings.'**
  String get listingFallbackBandExplanation;

  /// No description provided for @listingTotalPrice.
  ///
  /// In en, this message translates to:
  /// **'Total Price: {exactTotal}'**
  String listingTotalPrice(String exactTotal);

  /// No description provided for @listingTotalPriceForQty.
  ///
  /// In en, this message translates to:
  /// **'Total Price: {exactTotal} for {qty}'**
  String listingTotalPriceForQty(String exactTotal, String qty);

  /// No description provided for @listingAskAi.
  ///
  /// In en, this message translates to:
  /// **'Ask AI'**
  String get listingAskAi;

  /// No description provided for @listingSellerSoldCount.
  ///
  /// In en, this message translates to:
  /// **'{count} sold'**
  String listingSellerSoldCount(int count);

  /// No description provided for @listingPhoneVerified.
  ///
  /// In en, this message translates to:
  /// **'Phone Verified'**
  String get listingPhoneVerified;

  /// No description provided for @listingEmailVerified.
  ///
  /// In en, this message translates to:
  /// **'Email Verified'**
  String get listingEmailVerified;

  /// No description provided for @listingIdVerified.
  ///
  /// In en, this message translates to:
  /// **'ID Verified'**
  String get listingIdVerified;

  /// No description provided for @listingVerifiedDealer.
  ///
  /// In en, this message translates to:
  /// **'Verified Dealer'**
  String get listingVerifiedDealer;

  /// No description provided for @listingVerified.
  ///
  /// In en, this message translates to:
  /// **'Verified'**
  String get listingVerified;

  /// No description provided for @listingFairPriceWhy.
  ///
  /// In en, this message translates to:
  /// **'Why?'**
  String get listingFairPriceWhy;

  /// No description provided for @listingFairPriceWhyTitle.
  ///
  /// In en, this message translates to:
  /// **'How this price is estimated'**
  String get listingFairPriceWhyTitle;

  /// No description provided for @listingFairPriceComparables.
  ///
  /// In en, this message translates to:
  /// **'{count} comparables'**
  String listingFairPriceComparables(int count);

  /// No description provided for @listingFairPriceRadius.
  ///
  /// In en, this message translates to:
  /// **'{radiusKm} km radius'**
  String listingFairPriceRadius(String radiusKm);

  /// No description provided for @listingFairPriceWindow.
  ///
  /// In en, this message translates to:
  /// **'Last {days} days'**
  String listingFairPriceWindow(int days);

  /// No description provided for @listingFairPriceMedian.
  ///
  /// In en, this message translates to:
  /// **'Median: {median}'**
  String listingFairPriceMedian(String median);

  /// No description provided for @listingGotIt.
  ///
  /// In en, this message translates to:
  /// **'Got it'**
  String get listingGotIt;

  /// No description provided for @listingPriceHistoryTitle.
  ///
  /// In en, this message translates to:
  /// **'Price history ({count})'**
  String listingPriceHistoryTitle(int count);

  /// No description provided for @listingPriceEventListed.
  ///
  /// In en, this message translates to:
  /// **'Listed'**
  String get listingPriceEventListed;

  /// No description provided for @listingPriceEventDropped.
  ///
  /// In en, this message translates to:
  /// **'Price dropped'**
  String get listingPriceEventDropped;

  /// No description provided for @listingPriceEventRaised.
  ///
  /// In en, this message translates to:
  /// **'Price raised'**
  String get listingPriceEventRaised;

  /// No description provided for @listingPriceEventRelisted.
  ///
  /// In en, this message translates to:
  /// **'Relisted'**
  String get listingPriceEventRelisted;

  /// No description provided for @listingPriceEventStatusUpdated.
  ///
  /// In en, this message translates to:
  /// **'Status updated'**
  String get listingPriceEventStatusUpdated;

  /// No description provided for @listingQaTitle.
  ///
  /// In en, this message translates to:
  /// **'Public Q&A ({count})'**
  String listingQaTitle(int count);

  /// No description provided for @listingQaEmpty.
  ///
  /// In en, this message translates to:
  /// **'No questions yet. Ask the seller a public question.'**
  String get listingQaEmpty;

  /// No description provided for @listingQaOwnerBadge.
  ///
  /// In en, this message translates to:
  /// **'Owner'**
  String get listingQaOwnerBadge;

  /// No description provided for @listingQaAskButton.
  ///
  /// In en, this message translates to:
  /// **'Ask a question'**
  String get listingQaAskButton;

  /// No description provided for @listingInspectedBadge.
  ///
  /// In en, this message translates to:
  /// **'Inspected'**
  String get listingInspectedBadge;

  /// No description provided for @listingInspectedScorePassed.
  ///
  /// In en, this message translates to:
  /// **'{score} checkpoints passed'**
  String listingInspectedScorePassed(String score);

  /// No description provided for @listingInspectedPartnerDate.
  ///
  /// In en, this message translates to:
  /// **'Partner: {partnerName} • {date}'**
  String listingInspectedPartnerDate(String partnerName, String date);

  /// No description provided for @listingViewInspectionReport.
  ///
  /// In en, this message translates to:
  /// **'View inspection report'**
  String get listingViewInspectionReport;

  /// No description provided for @meHubTitle.
  ///
  /// In en, this message translates to:
  /// **'Me'**
  String get meHubTitle;

  /// No description provided for @meGuestTitle.
  ///
  /// In en, this message translates to:
  /// **'Welcome to Sell-Ox'**
  String get meGuestTitle;

  /// No description provided for @meGuestSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Sign in to post listings, track price drops, and chat safely.'**
  String get meGuestSubtitle;

  /// No description provided for @meSignInCta.
  ///
  /// In en, this message translates to:
  /// **'Sign in / Create Account'**
  String get meSignInCta;

  /// No description provided for @meEditProfile.
  ///
  /// In en, this message translates to:
  /// **'Edit'**
  String get meEditProfile;

  /// No description provided for @meEditProfileTitle.
  ///
  /// In en, this message translates to:
  /// **'Edit Profile'**
  String get meEditProfileTitle;

  /// No description provided for @meDisplayNameLabel.
  ///
  /// In en, this message translates to:
  /// **'Display Name'**
  String get meDisplayNameLabel;

  /// No description provided for @meSave.
  ///
  /// In en, this message translates to:
  /// **'Save'**
  String get meSave;

  /// No description provided for @meCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get meCancel;

  /// No description provided for @meViewPublicProfile.
  ///
  /// In en, this message translates to:
  /// **'View as buyers see'**
  String get meViewPublicProfile;

  /// No description provided for @mePhoneVerified.
  ///
  /// In en, this message translates to:
  /// **'Phone'**
  String get mePhoneVerified;

  /// No description provided for @meEmailVerified.
  ///
  /// In en, this message translates to:
  /// **'Email'**
  String get meEmailVerified;

  /// No description provided for @meIdVerified.
  ///
  /// In en, this message translates to:
  /// **'ID Verified'**
  String get meIdVerified;

  /// No description provided for @meProBadge.
  ///
  /// In en, this message translates to:
  /// **'Pro'**
  String get meProBadge;

  /// No description provided for @meVerifyPhoneNudge.
  ///
  /// In en, this message translates to:
  /// **'Verify mobile number to publish listings'**
  String get meVerifyPhoneNudge;

  /// No description provided for @meStatActive.
  ///
  /// In en, this message translates to:
  /// **'Active'**
  String get meStatActive;

  /// No description provided for @meStatSold.
  ///
  /// In en, this message translates to:
  /// **'Sold'**
  String get meStatSold;

  /// No description provided for @meStatRating.
  ///
  /// In en, this message translates to:
  /// **'Rating'**
  String get meStatRating;

  /// No description provided for @meStatAvgReply.
  ///
  /// In en, this message translates to:
  /// **'Avg Reply'**
  String get meStatAvgReply;

  /// No description provided for @meStatViews.
  ///
  /// In en, this message translates to:
  /// **'Views'**
  String get meStatViews;

  /// No description provided for @meStatChats.
  ///
  /// In en, this message translates to:
  /// **'Chats'**
  String get meStatChats;

  /// No description provided for @meQuotaLabel.
  ///
  /// In en, this message translates to:
  /// **'{used} of {limit} active listings used'**
  String meQuotaLabel(int used, int limit);

  /// No description provided for @meQuotaFull.
  ///
  /// In en, this message translates to:
  /// **'Active limit reached — mark an item sold or upgrade'**
  String get meQuotaFull;

  /// No description provided for @meMcpConnected.
  ///
  /// In en, this message translates to:
  /// **'MCP Online · {pats} PATs · {used}/{limit} today'**
  String meMcpConnected(int pats, int used, int limit);

  /// No description provided for @meMcpDisconnected.
  ///
  /// In en, this message translates to:
  /// **'Tap to connect Claude or Gemini'**
  String get meMcpDisconnected;

  /// No description provided for @mePendingActions.
  ///
  /// In en, this message translates to:
  /// **'{count} pending approval'**
  String mePendingActions(int count);

  /// No description provided for @meTileListings.
  ///
  /// In en, this message translates to:
  /// **'My Listings'**
  String get meTileListings;

  /// No description provided for @meTileReferrals.
  ///
  /// In en, this message translates to:
  /// **'Refer & Free Boosts'**
  String get meTileReferrals;

  /// No description provided for @meTileSaved.
  ///
  /// In en, this message translates to:
  /// **'Saved'**
  String get meTileSaved;

  /// No description provided for @meTileAlerts.
  ///
  /// In en, this message translates to:
  /// **'Alerts'**
  String get meTileAlerts;

  /// No description provided for @meTileAi.
  ///
  /// In en, this message translates to:
  /// **'Connect Your AI'**
  String get meTileAi;

  /// No description provided for @meTileVerification.
  ///
  /// In en, this message translates to:
  /// **'Verification'**
  String get meTileVerification;

  /// No description provided for @meTileNotifications.
  ///
  /// In en, this message translates to:
  /// **'Notifications'**
  String get meTileNotifications;

  /// No description provided for @meTileSettings.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get meTileSettings;

  /// No description provided for @meTileAssistant.
  ///
  /// In en, this message translates to:
  /// **'AI Assistant'**
  String get meTileAssistant;

  /// No description provided for @meTileAgentApprovals.
  ///
  /// In en, this message translates to:
  /// **'Agent Action Approvals'**
  String get meTileAgentApprovals;

  /// No description provided for @meReferralBannerTitle.
  ///
  /// In en, this message translates to:
  /// **'Refer & Unlock Free Ad Boosts'**
  String get meReferralBannerTitle;

  /// No description provided for @meReferralBannerSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Monthly limit: {monthlyLimit} ads (+5 per friend) · {boostCredits} free 5-day boosts'**
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits);

  /// No description provided for @meMyListingsTitle.
  ///
  /// In en, this message translates to:
  /// **'My Listings'**
  String get meMyListingsTitle;

  /// No description provided for @meNewListing.
  ///
  /// In en, this message translates to:
  /// **'New Listing'**
  String get meNewListing;

  /// No description provided for @meRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get meRetry;

  /// No description provided for @meLoadError.
  ///
  /// In en, this message translates to:
  /// **'Could not load listings'**
  String get meLoadError;

  /// No description provided for @meActionFailed.
  ///
  /// In en, this message translates to:
  /// **'Action failed. Please retry.'**
  String get meActionFailed;

  /// No description provided for @meStatusActive.
  ///
  /// In en, this message translates to:
  /// **'Active'**
  String get meStatusActive;

  /// No description provided for @meStatusDraft.
  ///
  /// In en, this message translates to:
  /// **'Draft'**
  String get meStatusDraft;

  /// No description provided for @meStatusPendingReview.
  ///
  /// In en, this message translates to:
  /// **'Pending Review'**
  String get meStatusPendingReview;

  /// No description provided for @meStatusPaused.
  ///
  /// In en, this message translates to:
  /// **'Paused'**
  String get meStatusPaused;

  /// No description provided for @meStatusReserved.
  ///
  /// In en, this message translates to:
  /// **'Reserved'**
  String get meStatusReserved;

  /// No description provided for @meStatusSold.
  ///
  /// In en, this message translates to:
  /// **'Sold'**
  String get meStatusSold;

  /// No description provided for @meStatusExpired.
  ///
  /// In en, this message translates to:
  /// **'Expired'**
  String get meStatusExpired;

  /// No description provided for @meStatusRemoved.
  ///
  /// In en, this message translates to:
  /// **'Removed'**
  String get meStatusRemoved;

  /// No description provided for @meStatusRejected.
  ///
  /// In en, this message translates to:
  /// **'Rejected'**
  String get meStatusRejected;

  /// No description provided for @meStatusUnknown.
  ///
  /// In en, this message translates to:
  /// **'Unknown'**
  String get meStatusUnknown;

  /// No description provided for @meEmptyActive.
  ///
  /// In en, this message translates to:
  /// **'No active listings yet'**
  String get meEmptyActive;

  /// No description provided for @meEmptyDraft.
  ///
  /// In en, this message translates to:
  /// **'No drafts saved'**
  String get meEmptyDraft;

  /// No description provided for @meEmptyPendingReview.
  ///
  /// In en, this message translates to:
  /// **'Nothing under review'**
  String get meEmptyPendingReview;

  /// No description provided for @meEmptyPaused.
  ///
  /// In en, this message translates to:
  /// **'No paused listings'**
  String get meEmptyPaused;

  /// No description provided for @meEmptyReserved.
  ///
  /// In en, this message translates to:
  /// **'No reserved listings'**
  String get meEmptyReserved;

  /// No description provided for @meEmptySold.
  ///
  /// In en, this message translates to:
  /// **'Items you mark sold appear here'**
  String get meEmptySold;

  /// No description provided for @meEmptyExpired.
  ///
  /// In en, this message translates to:
  /// **'No expired listings'**
  String get meEmptyExpired;

  /// No description provided for @meEmptyDefault.
  ///
  /// In en, this message translates to:
  /// **'No listings found'**
  String get meEmptyDefault;

  /// No description provided for @meExpiresInDays.
  ///
  /// In en, this message translates to:
  /// **'Expires in {days}d'**
  String meExpiresInDays(int days);

  /// No description provided for @meActionEdit.
  ///
  /// In en, this message translates to:
  /// **'Edit'**
  String get meActionEdit;

  /// No description provided for @meActionPublish.
  ///
  /// In en, this message translates to:
  /// **'Publish'**
  String get meActionPublish;

  /// No description provided for @meActionPause.
  ///
  /// In en, this message translates to:
  /// **'Pause'**
  String get meActionPause;

  /// No description provided for @meActionResume.
  ///
  /// In en, this message translates to:
  /// **'Resume'**
  String get meActionResume;

  /// No description provided for @meActionReserve.
  ///
  /// In en, this message translates to:
  /// **'Reserve'**
  String get meActionReserve;

  /// No description provided for @meActionMarkSold.
  ///
  /// In en, this message translates to:
  /// **'Mark Sold'**
  String get meActionMarkSold;

  /// No description provided for @meActionRenew.
  ///
  /// In en, this message translates to:
  /// **'Renew'**
  String get meActionRenew;

  /// No description provided for @meActionRelist.
  ///
  /// In en, this message translates to:
  /// **'Relist'**
  String get meActionRelist;

  /// No description provided for @meActionReleaseReservation.
  ///
  /// In en, this message translates to:
  /// **'Release reservation'**
  String get meActionReleaseReservation;

  /// No description provided for @meActionDuplicate.
  ///
  /// In en, this message translates to:
  /// **'Duplicate'**
  String get meActionDuplicate;

  /// No description provided for @meActionDelete.
  ///
  /// In en, this message translates to:
  /// **'Delete'**
  String get meActionDelete;

  /// No description provided for @meActionBoost.
  ///
  /// In en, this message translates to:
  /// **'Boost'**
  String get meActionBoost;

  /// No description provided for @meMarkSoldTitle.
  ///
  /// In en, this message translates to:
  /// **'Mark Listing as Sold'**
  String get meMarkSoldTitle;

  /// No description provided for @meSoldOutsideOption.
  ///
  /// In en, this message translates to:
  /// **'Sold outside Sell-Ox'**
  String get meSoldOutsideOption;

  /// No description provided for @meSoldPriceLabel.
  ///
  /// In en, this message translates to:
  /// **'Sold price (₹, optional)'**
  String get meSoldPriceLabel;

  /// No description provided for @meConfirmMarkSold.
  ///
  /// In en, this message translates to:
  /// **'Confirm Sold'**
  String get meConfirmMarkSold;

  /// No description provided for @meDeleteTitle.
  ///
  /// In en, this message translates to:
  /// **'Delete this listing?'**
  String get meDeleteTitle;

  /// No description provided for @meDeleteMessage.
  ///
  /// In en, this message translates to:
  /// **'This listing will be removed from search and map.'**
  String get meDeleteMessage;

  /// No description provided for @meBatchDraftsButton.
  ///
  /// In en, this message translates to:
  /// **'Batch Drafts'**
  String get meBatchDraftsButton;

  /// No description provided for @meReferralBoostActivated.
  ///
  /// In en, this message translates to:
  /// **'🎉 {days}-Day Free Referral Boost activated for {title}!'**
  String meReferralBoostActivated(int days, String title);

  /// No description provided for @mePaidBoostComingSoon.
  ///
  /// In en, this message translates to:
  /// **'Paid boost checkout is coming soon — invite friends to unlock free boosts.'**
  String get mePaidBoostComingSoon;

  /// No description provided for @meBatchDraftsCreated.
  ///
  /// In en, this message translates to:
  /// **'Created {count} dealer drafts'**
  String meBatchDraftsCreated(int count);

  /// No description provided for @meReferralCodeCopied.
  ///
  /// In en, this message translates to:
  /// **'Referral code {code} copied!'**
  String meReferralCodeCopied(String code);

  /// No description provided for @meReferralCodeInvalid.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid referral code (e.g. SX-ABC123)'**
  String get meReferralCodeInvalid;

  /// No description provided for @meReferralCodeApplied.
  ///
  /// In en, this message translates to:
  /// **'Referral code applied successfully!'**
  String get meReferralCodeApplied;

  /// No description provided for @meReferralCodeApplyError.
  ///
  /// In en, this message translates to:
  /// **'Could not apply referral code.'**
  String get meReferralCodeApplyError;

  /// No description provided for @meReferralLoadError.
  ///
  /// In en, this message translates to:
  /// **'Could not load referral rewards'**
  String get meReferralLoadError;

  /// No description provided for @meReferralMilestonesTitle.
  ///
  /// In en, this message translates to:
  /// **'3-Step Reward Milestones'**
  String get meReferralMilestonesTitle;

  /// No description provided for @meReferralRecentTitle.
  ///
  /// In en, this message translates to:
  /// **'Recent Referrals'**
  String get meReferralRecentTitle;

  /// No description provided for @meReferralHeroTitle.
  ///
  /// In en, this message translates to:
  /// **'Invite Friends & Unlock Free Boosts'**
  String get meReferralHeroTitle;

  /// No description provided for @meReferralHeroSubtitle.
  ///
  /// In en, this message translates to:
  /// **'When your friends join Sell-Ox and verify their phone, you get +5 ads/month for each friend (up to 255) and 3 free 5-day boosts for every 3rd friend!'**
  String get meReferralHeroSubtitle;

  /// No description provided for @meReferralYourCodeLabel.
  ///
  /// In en, this message translates to:
  /// **'YOUR REFERRAL CODE'**
  String get meReferralYourCodeLabel;

  /// No description provided for @meReferralCopyCode.
  ///
  /// In en, this message translates to:
  /// **'Copy Code'**
  String get meReferralCopyCode;

  /// No description provided for @meReferralShareInviteLink.
  ///
  /// In en, this message translates to:
  /// **'Share Invite Link'**
  String get meReferralShareInviteLink;

  /// No description provided for @meReferralShareWhatsApp.
  ///
  /// In en, this message translates to:
  /// **'Share via WhatsApp'**
  String get meReferralShareWhatsApp;

  /// No description provided for @meReferralLiveRewardsTitle.
  ///
  /// In en, this message translates to:
  /// **'Your Live Rewards'**
  String get meReferralLiveRewardsTitle;

  /// No description provided for @meReferralMonthlyAdLimitLabel.
  ///
  /// In en, this message translates to:
  /// **'Monthly Ad Limit'**
  String get meReferralMonthlyAdLimitLabel;

  /// No description provided for @meReferralMonthlyAdLimitValue.
  ///
  /// In en, this message translates to:
  /// **'{limit} / month'**
  String meReferralMonthlyAdLimitValue(int limit);

  /// No description provided for @meReferralBonusActiveUntil.
  ///
  /// In en, this message translates to:
  /// **'+{bonus}/mo bonus active until {expiry}'**
  String meReferralBonusActiveUntil(int bonus, String expiry);

  /// No description provided for @meReferralBaseLimitSubtitle.
  ///
  /// In en, this message translates to:
  /// **'5 ads / month + 5 per friend'**
  String get meReferralBaseLimitSubtitle;

  /// No description provided for @meReferralFreeBoostCreditsLabel.
  ///
  /// In en, this message translates to:
  /// **'Free {days}-Day Boost Credits'**
  String meReferralFreeBoostCreditsLabel(int days);

  /// No description provided for @meReferralBoostCreditsAvailable.
  ///
  /// In en, this message translates to:
  /// **'{count} available'**
  String meReferralBoostCreditsAvailable(int count);

  /// No description provided for @meReferralBoostCreditsTotal.
  ///
  /// In en, this message translates to:
  /// **'Out of {total} unlocked'**
  String meReferralBoostCreditsTotal(int total);

  /// No description provided for @meReferralVerifiedLabel.
  ///
  /// In en, this message translates to:
  /// **'Verified Referrals'**
  String get meReferralVerifiedLabel;

  /// No description provided for @meReferralJoinedCount.
  ///
  /// In en, this message translates to:
  /// **'{count} joined'**
  String meReferralJoinedCount(int count);

  /// No description provided for @meReferralPendingVerification.
  ///
  /// In en, this message translates to:
  /// **'+{count} pending phone verification'**
  String meReferralPendingVerification(int count);

  /// No description provided for @meReferralPhoneVerifiedFriends.
  ///
  /// In en, this message translates to:
  /// **'Phone-verified friends'**
  String get meReferralPhoneVerifiedFriends;

  /// No description provided for @meReferralClaimTitle.
  ///
  /// In en, this message translates to:
  /// **'Claim a Friend\'s Referral Code'**
  String get meReferralClaimTitle;

  /// No description provided for @meReferralClaimSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Enter the SX-XXXXXX invite code shared by your friend.'**
  String get meReferralClaimSubtitle;

  /// No description provided for @meReferralCodeFieldLabel.
  ///
  /// In en, this message translates to:
  /// **'Referral Code'**
  String get meReferralCodeFieldLabel;

  /// No description provided for @meReferralApplyCode.
  ///
  /// In en, this message translates to:
  /// **'Apply Code'**
  String get meReferralApplyCode;

  /// No description provided for @meReferralReferredWith.
  ///
  /// In en, this message translates to:
  /// **'Referred with code: {code}'**
  String meReferralReferredWith(String code);

  /// No description provided for @meReferralMilestoneUnlocked.
  ///
  /// In en, this message translates to:
  /// **'Unlocked ✓'**
  String get meReferralMilestoneUnlocked;

  /// No description provided for @meReferralMilestoneInProgress.
  ///
  /// In en, this message translates to:
  /// **'In Progress ({current}/{requiredCount})'**
  String meReferralMilestoneInProgress(int current, int requiredCount);

  /// No description provided for @meReferralMilestoneLocked.
  ///
  /// In en, this message translates to:
  /// **'Locked'**
  String get meReferralMilestoneLocked;

  /// No description provided for @meReferralMilestoneStep.
  ///
  /// In en, this message translates to:
  /// **'Step {tier}'**
  String meReferralMilestoneStep(int tier);

  /// No description provided for @meReferralActiveUntil.
  ///
  /// In en, this message translates to:
  /// **'Active until {expiry}'**
  String meReferralActiveUntil(String expiry);

  /// No description provided for @meReferralStatusVerified.
  ///
  /// In en, this message translates to:
  /// **'Verified'**
  String get meReferralStatusVerified;

  /// No description provided for @meReferralStatusPendingPhone.
  ///
  /// In en, this message translates to:
  /// **'Pending Phone'**
  String get meReferralStatusPendingPhone;

  /// No description provided for @meBoostPlan3d.
  ///
  /// In en, this message translates to:
  /// **'3-Day Boost'**
  String get meBoostPlan3d;

  /// No description provided for @meBoostPlan7d.
  ///
  /// In en, this message translates to:
  /// **'7-Day Boost'**
  String get meBoostPlan7d;

  /// No description provided for @meBoostPlanTop7d.
  ///
  /// In en, this message translates to:
  /// **'Top Slot (7 Days)'**
  String get meBoostPlanTop7d;

  /// No description provided for @meComingSoon.
  ///
  /// In en, this message translates to:
  /// **'Coming soon'**
  String get meComingSoon;

  /// No description provided for @mePromotedPageCapNotice.
  ///
  /// In en, this message translates to:
  /// **'Promoted listings are capped at <= {maxPerPage} per page.'**
  String mePromotedPageCapNotice(int maxPerPage);

  /// No description provided for @mePromoted.
  ///
  /// In en, this message translates to:
  /// **'Promoted'**
  String get mePromoted;

  /// No description provided for @meBoostListing.
  ///
  /// In en, this message translates to:
  /// **'Boost listing'**
  String get meBoostListing;

  /// No description provided for @mePaidBoostCheckoutComingSoon.
  ///
  /// In en, this message translates to:
  /// **'Paid Boost Checkout · Coming soon'**
  String get mePaidBoostCheckoutComingSoon;

  /// No description provided for @mePriceDropTitle.
  ///
  /// In en, this message translates to:
  /// **'Lower price by {amount} to reach more buyers'**
  String mePriceDropTitle(String amount);

  /// No description provided for @mePriceDropSuggestedWithWatchers.
  ///
  /// In en, this message translates to:
  /// **'Suggested: {suggested} • Notifies {watchers} watchers.'**
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers);

  /// No description provided for @mePriceDropSuggested.
  ///
  /// In en, this message translates to:
  /// **'Suggested price: {suggested}'**
  String mePriceDropSuggested(String suggested);

  /// No description provided for @mePriceDropApply.
  ///
  /// In en, this message translates to:
  /// **'Apply price drop'**
  String get mePriceDropApply;

  /// No description provided for @mePriceDropDismiss.
  ///
  /// In en, this message translates to:
  /// **'Dismiss'**
  String get mePriceDropDismiss;

  /// No description provided for @meReferralBoostTitle.
  ///
  /// In en, this message translates to:
  /// **'{days}-Day Free Referral Boost'**
  String meReferralBoostTitle(int days);

  /// No description provided for @meReferralBoostUnlockTitle.
  ///
  /// In en, this message translates to:
  /// **'Unlock 5 Free 5-Day Ad Boosts by Referring Friends!'**
  String get meReferralBoostUnlockTitle;

  /// No description provided for @meReferralBoostFreeCreditSummary.
  ///
  /// In en, this message translates to:
  /// **'FREE · Uses 1 Boost Credit · {available} left'**
  String meReferralBoostFreeCreditSummary(int available);

  /// No description provided for @meReferralBoostFreeCreditDesc.
  ///
  /// In en, this message translates to:
  /// **'Your ad gets the gold Promoted badge & top placement in browse and search for {days} full days.'**
  String meReferralBoostFreeCreditDesc(int days);

  /// No description provided for @meReferralBoostActivate.
  ///
  /// In en, this message translates to:
  /// **'Activate {days}-Day Free Boost'**
  String meReferralBoostActivate(int days);

  /// No description provided for @meReferralBoostNoCreditsDesc.
  ///
  /// In en, this message translates to:
  /// **'Refer 3 verified friends to unlock 5 free 5-day Promoted boosts with top local visibility.'**
  String get meReferralBoostNoCreditsDesc;

  /// No description provided for @meReferralBoostProgress.
  ///
  /// In en, this message translates to:
  /// **'{count} / 3 friends referred'**
  String meReferralBoostProgress(int count);

  /// No description provided for @meReferralBoostShareNow.
  ///
  /// In en, this message translates to:
  /// **'Share Invite Link Now'**
  String get meReferralBoostShareNow;

  /// No description provided for @meReferralBoostViewMilestones.
  ///
  /// In en, this message translates to:
  /// **'View Referral Milestones'**
  String get meReferralBoostViewMilestones;

  /// No description provided for @meReferralBoostPaidPlansLabel.
  ///
  /// In en, this message translates to:
  /// **'Paid boost plans (3-day / 7-day / Top Slot)'**
  String get meReferralBoostPaidPlansLabel;

  /// No description provided for @meBatchQueueSemantics.
  ///
  /// In en, this message translates to:
  /// **'Dealer batch draft review queue'**
  String get meBatchQueueSemantics;

  /// No description provided for @meBatchQueueTitle.
  ///
  /// In en, this message translates to:
  /// **'Batch draft queue'**
  String get meBatchQueueTitle;

  /// No description provided for @meBatchQueueOverCap.
  ///
  /// In en, this message translates to:
  /// **'Batch import is capped at <= {max} drafts per submission ({total} loaded). Remove {excess} to continue.'**
  String meBatchQueueOverCap(int max, int total, int excess);

  /// No description provided for @meBatchQueueSelected.
  ///
  /// In en, this message translates to:
  /// **'{count} selected'**
  String meBatchQueueSelected(int count);

  /// No description provided for @meBatchQueueClearSelection.
  ///
  /// In en, this message translates to:
  /// **'Clear selection'**
  String get meBatchQueueClearSelection;

  /// No description provided for @meBatchQueueSelectAll.
  ///
  /// In en, this message translates to:
  /// **'Select all valid'**
  String get meBatchQueueSelectAll;

  /// No description provided for @meBatchQueueMore.
  ///
  /// In en, this message translates to:
  /// **'+{count} more drafts in queue'**
  String meBatchQueueMore(int count);

  /// No description provided for @meBatchQueueCreate.
  ///
  /// In en, this message translates to:
  /// **'Create {count} drafts'**
  String meBatchQueueCreate(int count);

  /// No description provided for @meFunnelWindow7d.
  ///
  /// In en, this message translates to:
  /// **'7d'**
  String get meFunnelWindow7d;

  /// No description provided for @meFunnelWindow30d.
  ///
  /// In en, this message translates to:
  /// **'30d'**
  String get meFunnelWindow30d;

  /// No description provided for @meFunnelWindow90d.
  ///
  /// In en, this message translates to:
  /// **'90d'**
  String get meFunnelWindow90d;

  /// No description provided for @meFunnelStageViews.
  ///
  /// In en, this message translates to:
  /// **'Views'**
  String get meFunnelStageViews;

  /// No description provided for @meFunnelStageSaves.
  ///
  /// In en, this message translates to:
  /// **'Saves'**
  String get meFunnelStageSaves;

  /// No description provided for @meFunnelStageChats.
  ///
  /// In en, this message translates to:
  /// **'Chats'**
  String get meFunnelStageChats;

  /// No description provided for @meFunnelStageOffers.
  ///
  /// In en, this message translates to:
  /// **'Offers'**
  String get meFunnelStageOffers;

  /// No description provided for @meFunnelStageDeals.
  ///
  /// In en, this message translates to:
  /// **'Deals'**
  String get meFunnelStageDeals;

  /// No description provided for @meFunnelSemantics.
  ///
  /// In en, this message translates to:
  /// **'Seller funnel analytics'**
  String get meFunnelSemantics;

  /// No description provided for @meFunnelTitle.
  ///
  /// In en, this message translates to:
  /// **'Seller funnel'**
  String get meFunnelTitle;

  /// No description provided for @notifTitle.
  ///
  /// In en, this message translates to:
  /// **'Notifications'**
  String get notifTitle;

  /// No description provided for @notifMarkAllRead.
  ///
  /// In en, this message translates to:
  /// **'Mark all read'**
  String get notifMarkAllRead;

  /// No description provided for @notifFilterAll.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get notifFilterAll;

  /// No description provided for @notifFilterUnread.
  ///
  /// In en, this message translates to:
  /// **'Unread only'**
  String get notifFilterUnread;

  /// No description provided for @notifEmptyTitle.
  ///
  /// In en, this message translates to:
  /// **'You are all caught up!'**
  String get notifEmptyTitle;

  /// No description provided for @notifEmptySubtitle.
  ///
  /// In en, this message translates to:
  /// **'Alerts for saved searches, offers, and chats appear here.'**
  String get notifEmptySubtitle;

  /// No description provided for @notifLoadError.
  ///
  /// In en, this message translates to:
  /// **'Could not refresh notifications'**
  String get notifLoadError;

  /// No description provided for @notifMarkAllError.
  ///
  /// In en, this message translates to:
  /// **'Could not mark notifications as read'**
  String get notifMarkAllError;

  /// No description provided for @notifRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get notifRetry;

  /// No description provided for @notifActionOpenChat.
  ///
  /// In en, this message translates to:
  /// **'Open chat'**
  String get notifActionOpenChat;

  /// No description provided for @notifActionViewOffer.
  ///
  /// In en, this message translates to:
  /// **'View offer'**
  String get notifActionViewOffer;

  /// No description provided for @notifActionViewVisit.
  ///
  /// In en, this message translates to:
  /// **'View visit'**
  String get notifActionViewVisit;

  /// No description provided for @notifActionReviewAction.
  ///
  /// In en, this message translates to:
  /// **'Review action'**
  String get notifActionReviewAction;

  /// No description provided for @notifActionViewListing.
  ///
  /// In en, this message translates to:
  /// **'View listing'**
  String get notifActionViewListing;

  /// No description provided for @notifActionViewAlerts.
  ///
  /// In en, this message translates to:
  /// **'View alerts'**
  String get notifActionViewAlerts;

  /// No description provided for @notifActionViewReview.
  ///
  /// In en, this message translates to:
  /// **'View review'**
  String get notifActionViewReview;

  /// No description provided for @notifActionSecuritySettings.
  ///
  /// In en, this message translates to:
  /// **'Security settings'**
  String get notifActionSecuritySettings;

  /// No description provided for @notifActionViewDetails.
  ///
  /// In en, this message translates to:
  /// **'View details'**
  String get notifActionViewDetails;

  /// No description provided for @savedTitle.
  ///
  /// In en, this message translates to:
  /// **'Saved ({count})'**
  String savedTitle(int count);

  /// No description provided for @savedCompareToggle.
  ///
  /// In en, this message translates to:
  /// **'Compare'**
  String get savedCompareToggle;

  /// No description provided for @savedAlertsTooltip.
  ///
  /// In en, this message translates to:
  /// **'Alerts'**
  String get savedAlertsTooltip;

  /// No description provided for @savedToggleLayoutTooltip.
  ///
  /// In en, this message translates to:
  /// **'Toggle layout'**
  String get savedToggleLayoutTooltip;

  /// No description provided for @savedCompareBanner.
  ///
  /// In en, this message translates to:
  /// **'Pick 2–4 listings to compare side by side'**
  String get savedCompareBanner;

  /// No description provided for @savedCompareCta.
  ///
  /// In en, this message translates to:
  /// **'Compare ({count})'**
  String savedCompareCta(int count);

  /// No description provided for @savedCompareMaxToast.
  ///
  /// In en, this message translates to:
  /// **'Max 4 listings can be compared'**
  String get savedCompareMaxToast;

  /// No description provided for @savedPriceDropSinceSaved.
  ///
  /// In en, this message translates to:
  /// **'-{formattedDrop} since saved (-{pct}%)'**
  String savedPriceDropSinceSaved(String formattedDrop, int pct);

  /// No description provided for @savedWasPrice.
  ///
  /// In en, this message translates to:
  /// **'Was {formatted}'**
  String savedWasPrice(String formatted);

  /// No description provided for @savedStatusSold.
  ///
  /// In en, this message translates to:
  /// **'SOLD'**
  String get savedStatusSold;

  /// No description provided for @savedStatusExpired.
  ///
  /// In en, this message translates to:
  /// **'EXPIRED'**
  String get savedStatusExpired;

  /// No description provided for @savedStatusRemoved.
  ///
  /// In en, this message translates to:
  /// **'REMOVED'**
  String get savedStatusRemoved;

  /// No description provided for @savedFindSimilar.
  ///
  /// In en, this message translates to:
  /// **'Find Similar'**
  String get savedFindSimilar;

  /// No description provided for @savedRemove.
  ///
  /// In en, this message translates to:
  /// **'Remove'**
  String get savedRemove;

  /// No description provided for @savedRemovedToast.
  ///
  /// In en, this message translates to:
  /// **'Removed from Saved'**
  String get savedRemovedToast;

  /// No description provided for @savedUndo.
  ///
  /// In en, this message translates to:
  /// **'Undo'**
  String get savedUndo;

  /// No description provided for @savedUnwatchError.
  ///
  /// In en, this message translates to:
  /// **'Could not update saved item'**
  String get savedUnwatchError;

  /// No description provided for @savedEmptyTitle.
  ///
  /// In en, this message translates to:
  /// **'No saved items yet'**
  String get savedEmptyTitle;

  /// No description provided for @savedEmptySubtitle.
  ///
  /// In en, this message translates to:
  /// **'Tap the heart on any listing to track price drops.'**
  String get savedEmptySubtitle;

  /// No description provided for @savedExploreNearby.
  ///
  /// In en, this message translates to:
  /// **'Explore Nearby'**
  String get savedExploreNearby;

  /// No description provided for @savedLoadError.
  ///
  /// In en, this message translates to:
  /// **'Could not load saved items'**
  String get savedLoadError;

  /// No description provided for @savedRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get savedRetry;

  /// No description provided for @savedPriceDropSemantic.
  ///
  /// In en, this message translates to:
  /// **'Price dropped by {amount} ({pct}%), down from {original}'**
  String savedPriceDropSemantic(String amount, int pct, String original);

  /// No description provided for @savedCustomAreaWithCount.
  ///
  /// In en, this message translates to:
  /// **'Custom area ({count} pts)'**
  String savedCustomAreaWithCount(int count);

  /// No description provided for @savedCustomArea.
  ///
  /// In en, this message translates to:
  /// **'Custom area'**
  String get savedCustomArea;

  /// No description provided for @searchHint.
  ///
  /// In en, this message translates to:
  /// **'Try \"iPhone 14 under 45k in Bengaluru\"'**
  String get searchHint;

  /// No description provided for @searchRecentSearches.
  ///
  /// In en, this message translates to:
  /// **'Recent searches'**
  String get searchRecentSearches;

  /// No description provided for @searchClearAll.
  ///
  /// In en, this message translates to:
  /// **'Clear all'**
  String get searchClearAll;

  /// No description provided for @searchNearbyLocalities.
  ///
  /// In en, this message translates to:
  /// **'Nearby areas'**
  String get searchNearbyLocalities;

  /// No description provided for @searchTryExamples.
  ///
  /// In en, this message translates to:
  /// **'Try Manglish & Malayalam'**
  String get searchTryExamples;

  /// No description provided for @searchViewOnMap.
  ///
  /// In en, this message translates to:
  /// **'View on Map'**
  String get searchViewOnMap;

  /// No description provided for @searchOpenInBrowse.
  ///
  /// In en, this message translates to:
  /// **'Open in Browse'**
  String get searchOpenInBrowse;

  /// No description provided for @searchParsedFiltersLabel.
  ///
  /// In en, this message translates to:
  /// **'Parsed filters'**
  String get searchParsedFiltersLabel;

  /// No description provided for @searchParseFallbackNotice.
  ///
  /// In en, this message translates to:
  /// **'Smart parse unavailable — showing keyword matches'**
  String get searchParseFallbackNotice;

  /// No description provided for @searchEditPriceTitle.
  ///
  /// In en, this message translates to:
  /// **'Edit max price'**
  String get searchEditPriceTitle;

  /// No description provided for @searchApply.
  ///
  /// In en, this message translates to:
  /// **'Apply'**
  String get searchApply;

  /// No description provided for @searchRemoveLimit.
  ///
  /// In en, this message translates to:
  /// **'Remove limit'**
  String get searchRemoveLimit;

  /// No description provided for @searchCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get searchCancel;

  /// No description provided for @searchNoResultsTitle.
  ///
  /// In en, this message translates to:
  /// **'No matching listings found'**
  String get searchNoResultsTitle;

  /// No description provided for @searchNoResultsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Try removing a filter chip or broadening your search terms.'**
  String get searchNoResultsSubtitle;

  /// No description provided for @searchErrorLoading.
  ///
  /// In en, this message translates to:
  /// **'Could not load search results'**
  String get searchErrorLoading;

  /// No description provided for @searchRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get searchRetry;

  /// No description provided for @searchResultsCount.
  ///
  /// In en, this message translates to:
  /// **'{count} results'**
  String searchResultsCount(int count);

  /// No description provided for @searchAreaSuggestion1.
  ///
  /// In en, this message translates to:
  /// **'Bengaluru'**
  String get searchAreaSuggestion1;

  /// No description provided for @searchAreaSuggestion2.
  ///
  /// In en, this message translates to:
  /// **'Mumbai'**
  String get searchAreaSuggestion2;

  /// No description provided for @searchAreaSuggestion3.
  ///
  /// In en, this message translates to:
  /// **'Delhi NCR'**
  String get searchAreaSuggestion3;

  /// No description provided for @searchAreaSuggestion4.
  ///
  /// In en, this message translates to:
  /// **'Hyderabad'**
  String get searchAreaSuggestion4;

  /// No description provided for @searchAreaSuggestion5.
  ///
  /// In en, this message translates to:
  /// **'Kochi'**
  String get searchAreaSuggestion5;

  /// No description provided for @searchVoiceSearchTitle.
  ///
  /// In en, this message translates to:
  /// **'Voice search ({localeTag})'**
  String searchVoiceSearchTitle(String localeTag);

  /// No description provided for @searchVoiceHint.
  ///
  /// In en, this message translates to:
  /// **'Speak using keyboard mic or tap a quick phrase...'**
  String get searchVoiceHint;

  /// No description provided for @searchVoiceSample1.
  ///
  /// In en, this message translates to:
  /// **'Activa under 60k in Bengaluru'**
  String get searchVoiceSample1;

  /// No description provided for @searchVoiceSample2.
  ///
  /// In en, this message translates to:
  /// **'iPhone 14 under 45k Mumbai'**
  String get searchVoiceSample2;

  /// No description provided for @searchVoiceSample3.
  ///
  /// In en, this message translates to:
  /// **'2 BHK rent in Kochi'**
  String get searchVoiceSample3;

  /// No description provided for @searchActionLabel.
  ///
  /// In en, this message translates to:
  /// **'Search'**
  String get searchActionLabel;

  /// No description provided for @searchPhotoSearchChip.
  ///
  /// In en, this message translates to:
  /// **'Photo search'**
  String get searchPhotoSearchChip;

  /// No description provided for @searchVisualAppBarTitle.
  ///
  /// In en, this message translates to:
  /// **'Visual Image Search'**
  String get searchVisualAppBarTitle;

  /// No description provided for @searchVisualOfflineBanner.
  ///
  /// In en, this message translates to:
  /// **'Image search service unavailable — retry when online.'**
  String get searchVisualOfflineBanner;

  /// No description provided for @searchVisualTakePhoto.
  ///
  /// In en, this message translates to:
  /// **'Take photo'**
  String get searchVisualTakePhoto;

  /// No description provided for @searchVisualFromGallery.
  ///
  /// In en, this message translates to:
  /// **'From gallery'**
  String get searchVisualFromGallery;

  /// No description provided for @searchVisualTrySamples.
  ///
  /// In en, this message translates to:
  /// **'Try sample visual queries'**
  String get searchVisualTrySamples;

  /// No description provided for @searchVisualMatchesTitle.
  ///
  /// In en, this message translates to:
  /// **'Visual matches ({count})'**
  String searchVisualMatchesTitle(int count);

  /// No description provided for @searchVisualSimilarityBadge.
  ///
  /// In en, this message translates to:
  /// **'{percent}% match'**
  String searchVisualSimilarityBadge(int percent);

  /// No description provided for @searchVisualEmptyTitle.
  ///
  /// In en, this message translates to:
  /// **'No matching listings found nearby'**
  String get searchVisualEmptyTitle;

  /// No description provided for @searchVisualEmptySubtitle.
  ///
  /// In en, this message translates to:
  /// **'Try another angle or browse all nearby categories.'**
  String get searchVisualEmptySubtitle;

  /// No description provided for @searchVisualBrowseNearby.
  ///
  /// In en, this message translates to:
  /// **'Browse nearby'**
  String get searchVisualBrowseNearby;

  /// No description provided for @searchPhotoCardTitle.
  ///
  /// In en, this message translates to:
  /// **'Search by photo'**
  String get searchPhotoCardTitle;

  /// No description provided for @searchPhotoIdleSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Pick a photo to find similar items nearby'**
  String get searchPhotoIdleSubtitle;

  /// No description provided for @searchPhotoPickingSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Opening photo picker...'**
  String get searchPhotoPickingSubtitle;

  /// No description provided for @searchPhotoAnalyzingSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Analyzing image...'**
  String get searchPhotoAnalyzingSubtitle;

  /// No description provided for @searchPhotoMatchedCategory.
  ///
  /// In en, this message translates to:
  /// **'Matched category: {category}'**
  String searchPhotoMatchedCategory(String category);

  /// No description provided for @searchPhotoReadySubtitle.
  ///
  /// In en, this message translates to:
  /// **'Photo ready for matching'**
  String get searchPhotoReadySubtitle;

  /// No description provided for @searchPhotoErrorSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Could not analyze photo. Please try again.'**
  String get searchPhotoErrorSubtitle;

  /// No description provided for @searchPhotoClearTooltip.
  ///
  /// In en, this message translates to:
  /// **'Clear photo'**
  String get searchPhotoClearTooltip;

  /// No description provided for @searchPhotoChooseButton.
  ///
  /// In en, this message translates to:
  /// **'Choose photo'**
  String get searchPhotoChooseButton;

  /// No description provided for @searchVoiceListening.
  ///
  /// In en, this message translates to:
  /// **'Listening...'**
  String get searchVoiceListening;

  /// No description provided for @searchVoiceSwitchLanguage.
  ///
  /// In en, this message translates to:
  /// **'Switch voice language'**
  String get searchVoiceSwitchLanguage;

  /// No description provided for @sellTitle.
  ///
  /// In en, this message translates to:
  /// **'Sell an Item'**
  String get sellTitle;

  /// No description provided for @sellEditTitle.
  ///
  /// In en, this message translates to:
  /// **'Edit {code}'**
  String sellEditTitle(String code);

  /// No description provided for @sellStepPhotos.
  ///
  /// In en, this message translates to:
  /// **'Photos'**
  String get sellStepPhotos;

  /// No description provided for @sellStepSpecs.
  ///
  /// In en, this message translates to:
  /// **'Specs'**
  String get sellStepSpecs;

  /// No description provided for @sellStepLocation.
  ///
  /// In en, this message translates to:
  /// **'Location'**
  String get sellStepLocation;

  /// No description provided for @sellStepPrice.
  ///
  /// In en, this message translates to:
  /// **'Price'**
  String get sellStepPrice;

  /// No description provided for @sellStepReview.
  ///
  /// In en, this message translates to:
  /// **'Review'**
  String get sellStepReview;

  /// No description provided for @sellPhoneGateTitle.
  ///
  /// In en, this message translates to:
  /// **'Verify your phone first'**
  String get sellPhoneGateTitle;

  /// No description provided for @sellPhoneGateSubtitle.
  ///
  /// In en, this message translates to:
  /// **'To keep Sell-Ox safe, phone OTP verification is required before creating a listing.'**
  String get sellPhoneGateSubtitle;

  /// No description provided for @sellVerifyNow.
  ///
  /// In en, this message translates to:
  /// **'Verify phone now'**
  String get sellVerifyNow;

  /// No description provided for @sellPickModeTitle.
  ///
  /// In en, this message translates to:
  /// **'Choose a category mode'**
  String get sellPickModeTitle;

  /// No description provided for @sellPickCategoryTitle.
  ///
  /// In en, this message translates to:
  /// **'Select category'**
  String get sellPickCategoryTitle;

  /// No description provided for @sellAddFromCamera.
  ///
  /// In en, this message translates to:
  /// **'Camera'**
  String get sellAddFromCamera;

  /// No description provided for @sellAddFromGallery.
  ///
  /// In en, this message translates to:
  /// **'Gallery'**
  String get sellAddFromGallery;

  /// No description provided for @sellCoverBadge.
  ///
  /// In en, this message translates to:
  /// **'Cover'**
  String get sellCoverBadge;

  /// No description provided for @sellInAppBadge.
  ///
  /// In en, this message translates to:
  /// **'In-app'**
  String get sellInAppBadge;

  /// No description provided for @sellProcessingBadge.
  ///
  /// In en, this message translates to:
  /// **'Processing...'**
  String get sellProcessingBadge;

  /// No description provided for @sellFailedBadge.
  ///
  /// In en, this message translates to:
  /// **'Failed'**
  String get sellFailedBadge;

  /// No description provided for @sellWaitingForCategory.
  ///
  /// In en, this message translates to:
  /// **'Uploads after you choose a category'**
  String get sellWaitingForCategory;

  /// No description provided for @sellWaitingToUpload.
  ///
  /// In en, this message translates to:
  /// **'Waiting to upload'**
  String get sellWaitingToUpload;

  /// No description provided for @sellRetryUpload.
  ///
  /// In en, this message translates to:
  /// **'Retry upload'**
  String get sellRetryUpload;

  /// No description provided for @sellPhotosInProgress.
  ///
  /// In en, this message translates to:
  /// **'Your photos are still being prepared. You can publish once they are ready.'**
  String get sellPhotosInProgress;

  /// No description provided for @sellPhotoHint.
  ///
  /// In en, this message translates to:
  /// **'Add at least 1 photo (max 15). Drag tiles to reorder cover photo.'**
  String get sellPhotoHint;

  /// No description provided for @sellCannotDeleteLastActivePhoto.
  ///
  /// In en, this message translates to:
  /// **'Cannot delete the final photo of an active listing.'**
  String get sellCannotDeleteLastActivePhoto;

  /// No description provided for @sellListingTypeLabel.
  ///
  /// In en, this message translates to:
  /// **'Listing type'**
  String get sellListingTypeLabel;

  /// No description provided for @sellTypeSale.
  ///
  /// In en, this message translates to:
  /// **'Sale'**
  String get sellTypeSale;

  /// No description provided for @sellTypeRent.
  ///
  /// In en, this message translates to:
  /// **'Rent'**
  String get sellTypeRent;

  /// No description provided for @sellTypeGiveaway.
  ///
  /// In en, this message translates to:
  /// **'Giveaway'**
  String get sellTypeGiveaway;

  /// No description provided for @sellConditionLabel.
  ///
  /// In en, this message translates to:
  /// **'Condition'**
  String get sellConditionLabel;

  /// No description provided for @sellTitleLabel.
  ///
  /// In en, this message translates to:
  /// **'Title *'**
  String get sellTitleLabel;

  /// No description provided for @sellTitleHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. Honda Activa 6G 2022'**
  String get sellTitleHint;

  /// No description provided for @sellDescriptionLabel.
  ///
  /// In en, this message translates to:
  /// **'Description'**
  String get sellDescriptionLabel;

  /// No description provided for @sellDescriptionHint.
  ///
  /// In en, this message translates to:
  /// **'Include key details, age, and any defects.'**
  String get sellDescriptionHint;

  /// No description provided for @sellLocalitySearchHint.
  ///
  /// In en, this message translates to:
  /// **'Search locality across India'**
  String get sellLocalitySearchHint;

  /// No description provided for @sellUseGps.
  ///
  /// In en, this message translates to:
  /// **'Use GPS'**
  String get sellUseGps;

  /// No description provided for @sellOutsideServiceArea.
  ///
  /// In en, this message translates to:
  /// **'Please select a valid location within India. You can still save as draft.'**
  String get sellOutsideServiceArea;

  /// No description provided for @sellPrivacyLabel.
  ///
  /// In en, this message translates to:
  /// **'Location privacy'**
  String get sellPrivacyLabel;

  /// No description provided for @sellPrecisionApproximate.
  ///
  /// In en, this message translates to:
  /// **'Approximate (250–600m)'**
  String get sellPrecisionApproximate;

  /// No description provided for @sellPrecisionApproximateDesc.
  ///
  /// In en, this message translates to:
  /// **'Recommended. Fuzzes exact pin by 250–600m and hides plot boundary.'**
  String get sellPrecisionApproximateDesc;

  /// No description provided for @sellPrecisionExact.
  ///
  /// In en, this message translates to:
  /// **'Exact location'**
  String get sellPrecisionExact;

  /// No description provided for @sellPrecisionExactWarning.
  ///
  /// In en, this message translates to:
  /// **'Warning: your exact pin and plot boundary will be visible publicly.'**
  String get sellPrecisionExactWarning;

  /// No description provided for @sellBoundaryTitle.
  ///
  /// In en, this message translates to:
  /// **'Plot boundary drawer'**
  String get sellBoundaryTitle;

  /// No description provided for @sellBoundaryHint.
  ///
  /// In en, this message translates to:
  /// **'Tap corners on the map to outline the plot (min 3 vertices).'**
  String get sellBoundaryHint;

  /// No description provided for @sellBoundarySelfIntersectError.
  ///
  /// In en, this message translates to:
  /// **'Boundary lines cannot cross each other.'**
  String get sellBoundarySelfIntersectError;

  /// No description provided for @sellBoundaryApproxWarning.
  ///
  /// In en, this message translates to:
  /// **'Plot boundaries are hidden publicly unless location precision is set to Exact.'**
  String get sellBoundaryApproxWarning;

  /// No description provided for @sellUndo.
  ///
  /// In en, this message translates to:
  /// **'Undo'**
  String get sellUndo;

  /// No description provided for @sellClear.
  ///
  /// In en, this message translates to:
  /// **'Clear'**
  String get sellClear;

  /// No description provided for @sellApplyArea.
  ///
  /// In en, this message translates to:
  /// **'Apply area to listing'**
  String get sellApplyArea;

  /// No description provided for @sellPriceLabel.
  ///
  /// In en, this message translates to:
  /// **'Price (₹ INR) *'**
  String get sellPriceLabel;

  /// No description provided for @sellItemPriceLabel.
  ///
  /// In en, this message translates to:
  /// **'Item Price (₹ INR)'**
  String get sellItemPriceLabel;

  /// No description provided for @sellItemPriceHelper.
  ///
  /// In en, this message translates to:
  /// **'Full price for the item'**
  String get sellItemPriceHelper;

  /// No description provided for @sellMonthlyRentLabel.
  ///
  /// In en, this message translates to:
  /// **'Monthly Rent (₹ / month)'**
  String get sellMonthlyRentLabel;

  /// No description provided for @sellTotalPlotPriceLabel.
  ///
  /// In en, this message translates to:
  /// **'Total Plot Price (₹)'**
  String get sellTotalPlotPriceLabel;

  /// No description provided for @sellTotalLotPriceLabel.
  ///
  /// In en, this message translates to:
  /// **'Total Lot Price (₹)'**
  String get sellTotalLotPriceLabel;

  /// No description provided for @sellTotalPropertyPriceLabel.
  ///
  /// In en, this message translates to:
  /// **'Total Property Price (₹)'**
  String get sellTotalPropertyPriceLabel;

  /// No description provided for @sellTotalPriceSegment.
  ///
  /// In en, this message translates to:
  /// **'Total Price'**
  String get sellTotalPriceSegment;

  /// No description provided for @sellPricePerUnitLabel.
  ///
  /// In en, this message translates to:
  /// **'Price per {unitTitle} (₹)'**
  String sellPricePerUnitLabel(String unitTitle);

  /// No description provided for @sellPlotAreaInlineLabel.
  ///
  /// In en, this message translates to:
  /// **'Plot Area'**
  String get sellPlotAreaInlineLabel;

  /// No description provided for @sellLotQuantityInlineLabel.
  ///
  /// In en, this message translates to:
  /// **'Lot Quantity'**
  String get sellLotQuantityInlineLabel;

  /// No description provided for @sellUnitInlineLabel.
  ///
  /// In en, this message translates to:
  /// **'Unit'**
  String get sellUnitInlineLabel;

  /// No description provided for @sellUseDrawnPlotAreaChip.
  ///
  /// In en, this message translates to:
  /// **'Use drawn plot area ({centsText} cents)'**
  String sellUseDrawnPlotAreaChip(String centsText);

  /// No description provided for @sellEnterPlotAreaPrompt.
  ///
  /// In en, this message translates to:
  /// **'Enter plot area in {unitPlural} above to calculate total listing price.'**
  String sellEnterPlotAreaPrompt(String unitPlural);

  /// No description provided for @sellEnterLotQtyPrompt.
  ///
  /// In en, this message translates to:
  /// **'Enter lot quantity (2+) above to calculate total listing price.'**
  String get sellEnterLotQtyPrompt;

  /// No description provided for @sellPerUnitRateHeading.
  ///
  /// In en, this message translates to:
  /// **'Per-Unit Rate'**
  String get sellPerUnitRateHeading;

  /// No description provided for @sellTotalListingPriceHeading.
  ///
  /// In en, this message translates to:
  /// **'Total Price'**
  String get sellTotalListingPriceHeading;

  /// No description provided for @sellFreeGiveawayNote.
  ///
  /// In en, this message translates to:
  /// **'Giveaway listings are locked to ₹0 (Free).'**
  String get sellFreeGiveawayNote;

  /// No description provided for @sellMissingZeroWarning.
  ///
  /// In en, this message translates to:
  /// **'This price looks much lower than similar listings. Did you miss a zero?'**
  String get sellMissingZeroWarning;

  /// No description provided for @sellNegotiableLabel.
  ///
  /// In en, this message translates to:
  /// **'Price negotiable'**
  String get sellNegotiableLabel;

  /// No description provided for @sellExchangeLabel.
  ///
  /// In en, this message translates to:
  /// **'Open to exchange'**
  String get sellExchangeLabel;

  /// No description provided for @sellReviewTitle.
  ///
  /// In en, this message translates to:
  /// **'Ready to publish?'**
  String get sellReviewTitle;

  /// No description provided for @sellCheckPhotos.
  ///
  /// In en, this message translates to:
  /// **'At least 1 ready photo'**
  String get sellCheckPhotos;

  /// No description provided for @sellCheckCategory.
  ///
  /// In en, this message translates to:
  /// **'Category selected'**
  String get sellCheckCategory;

  /// No description provided for @sellCheckTitle.
  ///
  /// In en, this message translates to:
  /// **'Title (5+ characters)'**
  String get sellCheckTitle;

  /// No description provided for @sellCheckPrice.
  ///
  /// In en, this message translates to:
  /// **'Valid integer INR price'**
  String get sellCheckPrice;

  /// No description provided for @sellCheckArea.
  ///
  /// In en, this message translates to:
  /// **'Valid location pin'**
  String get sellCheckArea;

  /// No description provided for @sellCheckBoundary.
  ///
  /// In en, this message translates to:
  /// **'Valid boundary polygon'**
  String get sellCheckBoundary;

  /// No description provided for @sellOfflineSavedHint.
  ///
  /// In en, this message translates to:
  /// **'Draft saved locally — will sync when online.'**
  String get sellOfflineSavedHint;

  /// No description provided for @sellConnectToPublish.
  ///
  /// In en, this message translates to:
  /// **'Connect to internet to publish'**
  String get sellConnectToPublish;

  /// No description provided for @sellBack.
  ///
  /// In en, this message translates to:
  /// **'Back'**
  String get sellBack;

  /// No description provided for @sellNext.
  ///
  /// In en, this message translates to:
  /// **'Next'**
  String get sellNext;

  /// No description provided for @sellSaveDraft.
  ///
  /// In en, this message translates to:
  /// **'Save Draft'**
  String get sellSaveDraft;

  /// No description provided for @sellPublish.
  ///
  /// In en, this message translates to:
  /// **'Publish Listing'**
  String get sellPublish;

  /// No description provided for @sellSaveChanges.
  ///
  /// In en, this message translates to:
  /// **'Save Changes'**
  String get sellSaveChanges;

  /// No description provided for @sellDiscardDraft.
  ///
  /// In en, this message translates to:
  /// **'Discard Draft'**
  String get sellDiscardDraft;

  /// No description provided for @sellSaveAndExit.
  ///
  /// In en, this message translates to:
  /// **'Save Draft & Exit'**
  String get sellSaveAndExit;

  /// No description provided for @sellExitConfirmTitle.
  ///
  /// In en, this message translates to:
  /// **'Save your draft before leaving?'**
  String get sellExitConfirmTitle;

  /// No description provided for @sellPublishedTitle.
  ///
  /// In en, this message translates to:
  /// **'Listing is live!'**
  String get sellPublishedTitle;

  /// No description provided for @sellPendingReviewTitle.
  ///
  /// In en, this message translates to:
  /// **'Listing submitted for review'**
  String get sellPendingReviewTitle;

  /// No description provided for @sellDone.
  ///
  /// In en, this message translates to:
  /// **'Done'**
  String get sellDone;

  /// No description provided for @sellVideoErrAlreadyAttached.
  ///
  /// In en, this message translates to:
  /// **'Only 1 short video can be attached per listing.'**
  String get sellVideoErrAlreadyAttached;

  /// No description provided for @sellVideoErrUnsupportedFormat.
  ///
  /// In en, this message translates to:
  /// **'Unsupported format. Use MP4, MOV, or WebM.'**
  String get sellVideoErrUnsupportedFormat;

  /// No description provided for @sellVideoErrUnsupportedMime.
  ///
  /// In en, this message translates to:
  /// **'Unsupported MIME type. Use MP4, MOV, or WebM.'**
  String get sellVideoErrUnsupportedMime;

  /// No description provided for @sellVideoErrInvalidDuration.
  ///
  /// In en, this message translates to:
  /// **'Video duration must be greater than 0 seconds.'**
  String get sellVideoErrInvalidDuration;

  /// No description provided for @sellVideoErrTooLong.
  ///
  /// In en, this message translates to:
  /// **'Video must be 30 seconds or shorter. Paste a YouTube link for longer walkthroughs.'**
  String get sellVideoErrTooLong;

  /// No description provided for @sellVideoErrInvalidSize.
  ///
  /// In en, this message translates to:
  /// **'Video file appears to be empty.'**
  String get sellVideoErrInvalidSize;

  /// No description provided for @sellVideoErrRawTooLarge.
  ///
  /// In en, this message translates to:
  /// **'Raw video must be 200 MB or smaller. Use a YouTube link for larger videos.'**
  String get sellVideoErrRawTooLarge;

  /// No description provided for @sellVideoErrCompressedTooLarge.
  ///
  /// In en, this message translates to:
  /// **'Compressed video is still over 50 MB. Please trim it or use a YouTube link.'**
  String get sellVideoErrCompressedTooLarge;

  /// No description provided for @sellVideoErrPickerUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Video picker is unavailable on this device.'**
  String get sellVideoErrPickerUnavailable;

  /// No description provided for @sellVoiceLangEn.
  ///
  /// In en, this message translates to:
  /// **'English'**
  String get sellVoiceLangEn;

  /// No description provided for @sellVoiceLangMl.
  ///
  /// In en, this message translates to:
  /// **'മലയാളം'**
  String get sellVoiceLangMl;

  /// No description provided for @sellVoiceListening.
  ///
  /// In en, this message translates to:
  /// **'Listening... Tap to stop'**
  String get sellVoiceListening;

  /// No description provided for @sellVoiceDictate.
  ///
  /// In en, this message translates to:
  /// **'Dictate description'**
  String get sellVoiceDictate;

  /// No description provided for @sellHintNoPhotosTitle.
  ///
  /// In en, this message translates to:
  /// **'Add at least 1 photo'**
  String get sellHintNoPhotosTitle;

  /// No description provided for @sellHintNoPhotosBody.
  ///
  /// In en, this message translates to:
  /// **'Listings require a clear cover photo before publishing.'**
  String get sellHintNoPhotosBody;

  /// No description provided for @sellHintFewPhotosTitle.
  ///
  /// In en, this message translates to:
  /// **'Add more angles for faster replies'**
  String get sellHintFewPhotosTitle;

  /// No description provided for @sellHintFewPhotosBody.
  ///
  /// In en, this message translates to:
  /// **'Listings with 3+ photos typically receive more buyer chats.'**
  String get sellHintFewPhotosBody;

  /// No description provided for @sellHintShortDescTitle.
  ///
  /// In en, this message translates to:
  /// **'Expand your description'**
  String get sellHintShortDescTitle;

  /// No description provided for @sellHintShortDescBody.
  ///
  /// In en, this message translates to:
  /// **'Mention age, condition, and included accessories or use voice input.'**
  String get sellHintShortDescBody;

  /// No description provided for @sellHintPriceMissingZeroTitle.
  ///
  /// In en, this message translates to:
  /// **'Price looks unusually low'**
  String get sellHintPriceMissingZeroTitle;

  /// No description provided for @sellHintPriceMissingZeroBody.
  ///
  /// In en, this message translates to:
  /// **'Double-check whether a zero is missing compared to similar local listings.'**
  String get sellHintPriceMissingZeroBody;

  /// No description provided for @sellHintPriceAboveMarketTitle.
  ///
  /// In en, this message translates to:
  /// **'Above typical local price'**
  String get sellHintPriceAboveMarketTitle;

  /// No description provided for @sellHintPriceAboveMarketBody.
  ///
  /// In en, this message translates to:
  /// **'Consider competitive pricing or mark the price as negotiable.'**
  String get sellHintPriceAboveMarketBody;

  /// No description provided for @sellVoiceSheetTitle.
  ///
  /// In en, this message translates to:
  /// **'Voice description ({localeId})'**
  String sellVoiceSheetTitle(String localeId);

  /// No description provided for @sellVoiceSheetHint.
  ///
  /// In en, this message translates to:
  /// **'Use keyboard mic or type spoken highlights...'**
  String get sellVoiceSheetHint;

  /// No description provided for @sellVoiceSheetAppend.
  ///
  /// In en, this message translates to:
  /// **'Append to description'**
  String get sellVoiceSheetAppend;

  /// No description provided for @sellGpsUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Could not read live GPS — please check Location permission/GPS.'**
  String get sellGpsUnavailable;

  /// No description provided for @sellModeConflictMessage.
  ///
  /// In en, this message translates to:
  /// **'This looks like {suggestedLabel} instead of {currentLabel}.'**
  String sellModeConflictMessage(String suggestedLabel, String currentLabel);

  /// No description provided for @sellModeConflictSwitch.
  ///
  /// In en, this message translates to:
  /// **'Switch to {suggestedLabel}'**
  String sellModeConflictSwitch(String suggestedLabel);

  /// No description provided for @sellModeConflictKeep.
  ///
  /// In en, this message translates to:
  /// **'Keep current'**
  String get sellModeConflictKeep;

  /// No description provided for @sellEnglishOnlyMessage.
  ///
  /// In en, this message translates to:
  /// **'Please write listing details in English. Buyers see them in their own language settings automatically.'**
  String get sellEnglishOnlyMessage;

  /// No description provided for @sellAutoCalculatedSqft.
  ///
  /// In en, this message translates to:
  /// **'Auto-calculated: {formatted} sq.ft'**
  String sellAutoCalculatedSqft(String formatted);

  /// No description provided for @sellPrivacyShiftTitle.
  ///
  /// In en, this message translates to:
  /// **'Privacy location shift (up to 3 km)'**
  String get sellPrivacyShiftTitle;

  /// No description provided for @sellPrivacyShiftBody.
  ///
  /// In en, this message translates to:
  /// **'Hide your exact home by shifting the public pin up to 3 km to a nearby area. Your true anchor is never saved or shown to buyers.'**
  String get sellPrivacyShiftBody;

  /// No description provided for @sellPrivacyRadiusStandard.
  ///
  /// In en, this message translates to:
  /// **'Standard (250–600m)'**
  String get sellPrivacyRadiusStandard;

  /// No description provided for @sellPrivacyRadius1Km.
  ///
  /// In en, this message translates to:
  /// **'Within 1 km'**
  String get sellPrivacyRadius1Km;

  /// No description provided for @sellPrivacyRadius3Km.
  ///
  /// In en, this message translates to:
  /// **'Within 3 km'**
  String get sellPrivacyRadius3Km;

  /// No description provided for @sellPrivacyShiftStatus.
  ///
  /// In en, this message translates to:
  /// **'Max radius: {maxKm} km · Current shift: {offsetKm} km'**
  String sellPrivacyShiftStatus(String maxKm, String offsetKm);

  /// No description provided for @sellAiDraftTitle.
  ///
  /// In en, this message translates to:
  /// **'AI Photo Draft'**
  String get sellAiDraftTitle;

  /// No description provided for @sellAiDraftCta.
  ///
  /// In en, this message translates to:
  /// **'Auto-fill with AI'**
  String get sellAiDraftCta;

  /// No description provided for @sellAiDraftApplyAll.
  ///
  /// In en, this message translates to:
  /// **'Apply all'**
  String get sellAiDraftApplyAll;

  /// No description provided for @sellAiDraftPromptLabel.
  ///
  /// In en, this message translates to:
  /// **'Add quick details for AI (optional)'**
  String get sellAiDraftPromptLabel;

  /// No description provided for @sellAiDraftPromptHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. 10 cent plot 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k'**
  String get sellAiDraftPromptHint;

  /// No description provided for @sellAiDraftIdleBody.
  ///
  /// In en, this message translates to:
  /// **'AI fills category, title, description, price & specs from your photos and notes.'**
  String get sellAiDraftIdleBody;

  /// No description provided for @sellAiDraftSubmitting.
  ///
  /// In en, this message translates to:
  /// **'Submitting photos for AI analysis...'**
  String get sellAiDraftSubmitting;

  /// No description provided for @sellAiDraftPolling.
  ///
  /// In en, this message translates to:
  /// **'Analyzing photos... (poll {attempts})'**
  String sellAiDraftPolling(int attempts);

  /// No description provided for @sellAiDraftContinueManually.
  ///
  /// In en, this message translates to:
  /// **'Continue manually'**
  String get sellAiDraftContinueManually;

  /// No description provided for @sellAiDraftContinueManuallyShort.
  ///
  /// In en, this message translates to:
  /// **'Continue manually'**
  String get sellAiDraftContinueManuallyShort;

  /// No description provided for @sellAiDraftModeLockedWarning.
  ///
  /// In en, this message translates to:
  /// **'Category is locked on published listings. Create a new listing to post in {suggestedLabel}.'**
  String sellAiDraftModeLockedWarning(String suggestedLabel);

  /// No description provided for @sellAiDraftModeMismatchWarning.
  ///
  /// In en, this message translates to:
  /// **'Looks like {suggestedLabel} instead of {currentLabel}. Tap \"Apply all\" to switch automatically.'**
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel);

  /// No description provided for @sellAiDraftRegenerate.
  ///
  /// In en, this message translates to:
  /// **'Regenerate'**
  String get sellAiDraftRegenerate;

  /// No description provided for @sellAiDraftTimeout.
  ///
  /// In en, this message translates to:
  /// **'AI auto-fill timed out. Fill in details manually or retry.'**
  String get sellAiDraftTimeout;

  /// No description provided for @sellAiDraftFailed.
  ///
  /// In en, this message translates to:
  /// **'AI auto-fill failed. Continue manually or retry.'**
  String get sellAiDraftFailed;

  /// No description provided for @sellAiDraftRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get sellAiDraftRetry;

  /// No description provided for @sellHintsBannerTitle.
  ///
  /// In en, this message translates to:
  /// **'Before you publish'**
  String get sellHintsBannerTitle;

  /// No description provided for @sellBoundaryAreaLabel.
  ///
  /// In en, this message translates to:
  /// **'{cents} cents · {sqft} sq ft'**
  String sellBoundaryAreaLabel(String cents, int sqft);

  /// No description provided for @sellBoundaryFitPlot.
  ///
  /// In en, this message translates to:
  /// **'Fit plot'**
  String get sellBoundaryFitPlot;

  /// No description provided for @sellVideoExternalUrlInvalid.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid YouTube, Instagram Reel, or Facebook video link'**
  String get sellVideoExternalUrlInvalid;

  /// No description provided for @sellVideoTitle.
  ///
  /// In en, this message translates to:
  /// **'Short video (optional)'**
  String get sellVideoTitle;

  /// No description provided for @sellVideoSubtitle.
  ///
  /// In en, this message translates to:
  /// **'<= 30s · auto-compressed <= 30 MB (max 50 MB)'**
  String get sellVideoSubtitle;

  /// No description provided for @sellVideoCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get sellVideoCancel;

  /// No description provided for @sellVideoAttach.
  ///
  /// In en, this message translates to:
  /// **'Attach'**
  String get sellVideoAttach;

  /// No description provided for @sellVideoRemoveTooltip.
  ///
  /// In en, this message translates to:
  /// **'Remove video'**
  String get sellVideoRemoveTooltip;

  /// No description provided for @sellVideoOptimizing.
  ///
  /// In en, this message translates to:
  /// **'Optimizing video for faster upload… {percent}% ({tier})'**
  String sellVideoOptimizing(int percent, String tier);

  /// No description provided for @sellVideoExternalUrlLabel.
  ///
  /// In en, this message translates to:
  /// **'Or YouTube / Instagram / Facebook link'**
  String get sellVideoExternalUrlLabel;

  /// No description provided for @sellVideoExternalUrlHelper.
  ///
  /// In en, this message translates to:
  /// **'Any video length allowed (optional)'**
  String get sellVideoExternalUrlHelper;

  /// No description provided for @sellerMemberSince.
  ///
  /// In en, this message translates to:
  /// **'Member since {dateLabel}'**
  String sellerMemberSince(String dateLabel);

  /// No description provided for @sellerActiveTab.
  ///
  /// In en, this message translates to:
  /// **'Active Listings'**
  String get sellerActiveTab;

  /// No description provided for @sellerSoldTab.
  ///
  /// In en, this message translates to:
  /// **'Sold'**
  String get sellerSoldTab;

  /// No description provided for @sellerSoldCountLabel.
  ///
  /// In en, this message translates to:
  /// **'Sold'**
  String get sellerSoldCountLabel;

  /// No description provided for @sellerRatingLabel.
  ///
  /// In en, this message translates to:
  /// **'Rating'**
  String get sellerRatingLabel;

  /// No description provided for @sellerReportSeller.
  ///
  /// In en, this message translates to:
  /// **'Report Seller'**
  String get sellerReportSeller;

  /// No description provided for @sellerBlockSeller.
  ///
  /// In en, this message translates to:
  /// **'Block Seller'**
  String get sellerBlockSeller;

  /// No description provided for @sellerUnblockSeller.
  ///
  /// In en, this message translates to:
  /// **'Unblock Seller'**
  String get sellerUnblockSeller;

  /// No description provided for @sellerBlockedBanner.
  ///
  /// In en, this message translates to:
  /// **'You blocked this seller.'**
  String get sellerBlockedBanner;

  /// No description provided for @sellerReportSubmitted.
  ///
  /// In en, this message translates to:
  /// **'Report submitted. Thank you.'**
  String get sellerReportSubmitted;

  /// No description provided for @sellerUnavailableTitle.
  ///
  /// In en, this message translates to:
  /// **'This seller profile is unavailable'**
  String get sellerUnavailableTitle;

  /// No description provided for @sellerNoActiveListings.
  ///
  /// In en, this message translates to:
  /// **'No active listings from this seller right now.'**
  String get sellerNoActiveListings;

  /// No description provided for @sellerNoSoldListings.
  ///
  /// In en, this message translates to:
  /// **'No sold listings yet.'**
  String get sellerNoSoldListings;

  /// No description provided for @sellerLoadMore.
  ///
  /// In en, this message translates to:
  /// **'Load more'**
  String get sellerLoadMore;

  /// No description provided for @sellerRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get sellerRetry;

  /// No description provided for @sellerCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get sellerCancel;

  /// No description provided for @sellerConfirm.
  ///
  /// In en, this message translates to:
  /// **'Confirm'**
  String get sellerConfirm;

  /// No description provided for @sellerBlockConfirmBody.
  ///
  /// In en, this message translates to:
  /// **'You will no longer see listings from this seller.'**
  String get sellerBlockConfirmBody;

  /// No description provided for @sellerPhoneVerified.
  ///
  /// In en, this message translates to:
  /// **'Phone Verified'**
  String get sellerPhoneVerified;

  /// No description provided for @sellerEmailVerified.
  ///
  /// In en, this message translates to:
  /// **'Email Verified'**
  String get sellerEmailVerified;

  /// No description provided for @sellerIdVerified.
  ///
  /// In en, this message translates to:
  /// **'ID Verified'**
  String get sellerIdVerified;

  /// No description provided for @sellerRepliesWhenAvailable.
  ///
  /// In en, this message translates to:
  /// **'Replies when available'**
  String get sellerRepliesWhenAvailable;

  /// No description provided for @sellerRepliesIn30Min.
  ///
  /// In en, this message translates to:
  /// **'Usually replies in ~30 min'**
  String get sellerRepliesIn30Min;

  /// No description provided for @sellerRepliesWithin2Hrs.
  ///
  /// In en, this message translates to:
  /// **'Usually replies within 2 hrs'**
  String get sellerRepliesWithin2Hrs;

  /// No description provided for @sellerRepliesWithinDay.
  ///
  /// In en, this message translates to:
  /// **'Usually replies within a day'**
  String get sellerRepliesWithinDay;

  /// No description provided for @sellerDealerGstVerified.
  ///
  /// In en, this message translates to:
  /// **'Verified Dealer (GST)'**
  String get sellerDealerGstVerified;

  /// No description provided for @sellerReviewsTab.
  ///
  /// In en, this message translates to:
  /// **'Reviews'**
  String get sellerReviewsTab;

  /// No description provided for @sellerReviewsUnavailable.
  ///
  /// In en, this message translates to:
  /// **'No verified reviews yet.'**
  String get sellerReviewsUnavailable;

  /// No description provided for @sellerNoVerifiedDealReviews.
  ///
  /// In en, this message translates to:
  /// **'No verified deal reviews yet.'**
  String get sellerNoVerifiedDealReviews;

  /// No description provided for @sellerReviewTagPunctual.
  ///
  /// In en, this message translates to:
  /// **'Punctual'**
  String get sellerReviewTagPunctual;

  /// No description provided for @sellerReviewTagFairPrice.
  ///
  /// In en, this message translates to:
  /// **'Fair price'**
  String get sellerReviewTagFairPrice;

  /// No description provided for @sellerReviewTagItemAsDescribed.
  ///
  /// In en, this message translates to:
  /// **'As described'**
  String get sellerReviewTagItemAsDescribed;

  /// No description provided for @sellerReviewTagResponsive.
  ///
  /// In en, this message translates to:
  /// **'Responsive'**
  String get sellerReviewTagResponsive;

  /// No description provided for @sellerReviewTagPolite.
  ///
  /// In en, this message translates to:
  /// **'Polite'**
  String get sellerReviewTagPolite;

  /// No description provided for @sellerReviewPolicyWindowBadge.
  ///
  /// In en, this message translates to:
  /// **'14d submit window • 48h single-edit'**
  String get sellerReviewPolicyWindowBadge;

  /// No description provided for @sellerReviewComposerSemanticsLabel.
  ///
  /// In en, this message translates to:
  /// **'Write verified review for {counterpartyName}'**
  String sellerReviewComposerSemanticsLabel(String counterpartyName);

  /// No description provided for @sellerReviewRateDealTitle.
  ///
  /// In en, this message translates to:
  /// **'Rate your deal with {counterpartyName}'**
  String sellerReviewRateDealTitle(String counterpartyName);

  /// No description provided for @sellerReviewCommentHint.
  ///
  /// In en, this message translates to:
  /// **'Share deal experience (optional)'**
  String get sellerReviewCommentHint;

  /// No description provided for @sellerReviewWindowClosed.
  ///
  /// In en, this message translates to:
  /// **'The 14-day review submission window has closed.'**
  String get sellerReviewWindowClosed;

  /// No description provided for @sellerReviewSaveSingleEdit.
  ///
  /// In en, this message translates to:
  /// **'Save single edit'**
  String get sellerReviewSaveSingleEdit;

  /// No description provided for @sellerReviewSubmitVerified.
  ///
  /// In en, this message translates to:
  /// **'Submit verified review'**
  String get sellerReviewSubmitVerified;

  /// No description provided for @sellerReviewEditedBadge.
  ///
  /// In en, this message translates to:
  /// **'Edited (1/1)'**
  String get sellerReviewEditedBadge;

  /// No description provided for @sellerReviewEditOpenBadge.
  ///
  /// In en, this message translates to:
  /// **'48h single-edit open'**
  String get sellerReviewEditOpenBadge;

  /// No description provided for @sellerReviewVerifiedWindowBadge.
  ///
  /// In en, this message translates to:
  /// **'14d verified deal'**
  String get sellerReviewVerifiedWindowBadge;

  /// No description provided for @sellerReviewVerifiedDealBadge.
  ///
  /// In en, this message translates to:
  /// **'Verified Deal'**
  String get sellerReviewVerifiedDealBadge;

  /// No description provided for @sellerReviewEditOnceButton.
  ///
  /// In en, this message translates to:
  /// **'Edit once (48h)'**
  String get sellerReviewEditOnceButton;

  /// No description provided for @settingsAppBarTitle.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get settingsAppBarTitle;

  /// No description provided for @settingsSectionLanguage.
  ///
  /// In en, this message translates to:
  /// **'Language & Region'**
  String get settingsSectionLanguage;

  /// No description provided for @settingsSectionAppearance.
  ///
  /// In en, this message translates to:
  /// **'Appearance & Data'**
  String get settingsSectionAppearance;

  /// No description provided for @settingsThemeTitle.
  ///
  /// In en, this message translates to:
  /// **'Theme'**
  String get settingsThemeTitle;

  /// No description provided for @settingsThemeSystem.
  ///
  /// In en, this message translates to:
  /// **'System'**
  String get settingsThemeSystem;

  /// No description provided for @settingsThemeLight.
  ///
  /// In en, this message translates to:
  /// **'Light'**
  String get settingsThemeLight;

  /// No description provided for @settingsThemeDark.
  ///
  /// In en, this message translates to:
  /// **'Dark'**
  String get settingsThemeDark;

  /// No description provided for @settingsNightMapTitle.
  ///
  /// In en, this message translates to:
  /// **'Night Map Mode'**
  String get settingsNightMapTitle;

  /// No description provided for @settingsNightMapAuto.
  ///
  /// In en, this message translates to:
  /// **'Auto (6 PM–6 AM IST)'**
  String get settingsNightMapAuto;

  /// No description provided for @settingsNightMapDark.
  ///
  /// In en, this message translates to:
  /// **'Always Dark'**
  String get settingsNightMapDark;

  /// No description provided for @settingsNightMapMatch.
  ///
  /// In en, this message translates to:
  /// **'Match App'**
  String get settingsNightMapMatch;

  /// No description provided for @settingsLowDataTitle.
  ///
  /// In en, this message translates to:
  /// **'Low-Data Mode'**
  String get settingsLowDataTitle;

  /// No description provided for @settingsLowDataSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Use compact 320px images and disable prefetching'**
  String get settingsLowDataSubtitle;

  /// No description provided for @settingsSectionPrivacy.
  ///
  /// In en, this message translates to:
  /// **'Privacy & Safety'**
  String get settingsSectionPrivacy;

  /// No description provided for @settingsLocationPrecisionTitle.
  ///
  /// In en, this message translates to:
  /// **'Default Location Precision'**
  String get settingsLocationPrecisionTitle;

  /// No description provided for @settingsPrecisionApprox.
  ///
  /// In en, this message translates to:
  /// **'Approximate (250–600m · Recommended)'**
  String get settingsPrecisionApprox;

  /// No description provided for @settingsPrecisionExact.
  ///
  /// In en, this message translates to:
  /// **'Exact pin'**
  String get settingsPrecisionExact;

  /// No description provided for @settingsShowPhoneTitle.
  ///
  /// In en, this message translates to:
  /// **'Show phone on approved deals'**
  String get settingsShowPhoneTitle;

  /// No description provided for @settingsBlockedUsersTitle.
  ///
  /// In en, this message translates to:
  /// **'Blocked Users'**
  String get settingsBlockedUsersTitle;

  /// No description provided for @settingsNoBlockedUsers.
  ///
  /// In en, this message translates to:
  /// **'No blocked users.'**
  String get settingsNoBlockedUsers;

  /// No description provided for @settingsUnblock.
  ///
  /// In en, this message translates to:
  /// **'Unblock'**
  String get settingsUnblock;

  /// No description provided for @settingsSectionNotifications.
  ///
  /// In en, this message translates to:
  /// **'Notifications & Quiet Hours'**
  String get settingsSectionNotifications;

  /// No description provided for @settingsNotifNewMatch.
  ///
  /// In en, this message translates to:
  /// **'New saved search matches'**
  String get settingsNotifNewMatch;

  /// No description provided for @settingsNotifPriceDrop.
  ///
  /// In en, this message translates to:
  /// **'Price drops'**
  String get settingsNotifPriceDrop;

  /// No description provided for @settingsNotifMessages.
  ///
  /// In en, this message translates to:
  /// **'Chat messages'**
  String get settingsNotifMessages;

  /// No description provided for @settingsNotifOffers.
  ///
  /// In en, this message translates to:
  /// **'Offers & visits'**
  String get settingsNotifOffers;

  /// No description provided for @settingsNotifMarketing.
  ///
  /// In en, this message translates to:
  /// **'Tips & updates'**
  String get settingsNotifMarketing;

  /// No description provided for @settingsQuietHoursTitle.
  ///
  /// In en, this message translates to:
  /// **'Quiet Hours (22:00–07:00 IST · Phase 2)'**
  String get settingsQuietHoursTitle;

  /// No description provided for @settingsSectionLegal.
  ///
  /// In en, this message translates to:
  /// **'Legal & Grievance Officer'**
  String get settingsSectionLegal;

  /// No description provided for @settingsProhibitedTitle.
  ///
  /// In en, this message translates to:
  /// **'Prohibited Items Policy'**
  String get settingsProhibitedTitle;

  /// No description provided for @settingsGrievanceTitle.
  ///
  /// In en, this message translates to:
  /// **'Grievance Officer (IT Rules 2021)'**
  String get settingsGrievanceTitle;

  /// No description provided for @settingsViewLegalDetails.
  ///
  /// In en, this message translates to:
  /// **'View Legal & Policy'**
  String get settingsViewLegalDetails;

  /// No description provided for @settingsSectionAccount.
  ///
  /// In en, this message translates to:
  /// **'Your Data & Account'**
  String get settingsSectionAccount;

  /// No description provided for @settingsExportDataTitle.
  ///
  /// In en, this message translates to:
  /// **'Export My Data (DPDP)'**
  String get settingsExportDataTitle;

  /// No description provided for @settingsExportQueued.
  ///
  /// In en, this message translates to:
  /// **'Data export requested (ready within 24 hours).'**
  String get settingsExportQueued;

  /// No description provided for @settingsExportReady.
  ///
  /// In en, this message translates to:
  /// **'Your data export is ready.'**
  String get settingsExportReady;

  /// No description provided for @settingsLogoutTitle.
  ///
  /// In en, this message translates to:
  /// **'Log Out'**
  String get settingsLogoutTitle;

  /// No description provided for @settingsLogoutAllDevices.
  ///
  /// In en, this message translates to:
  /// **'Sign out from all devices'**
  String get settingsLogoutAllDevices;

  /// No description provided for @settingsDeleteAccountTitle.
  ///
  /// In en, this message translates to:
  /// **'Delete Account'**
  String get settingsDeleteAccountTitle;

  /// No description provided for @settingsDeleteAccountWarning.
  ///
  /// In en, this message translates to:
  /// **'Type DELETE in uppercase to confirm permanent erasure. This cannot be undone.'**
  String get settingsDeleteAccountWarning;

  /// No description provided for @settingsCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get settingsCancel;

  /// No description provided for @settingsConfirmDelete.
  ///
  /// In en, this message translates to:
  /// **'Permanently Delete'**
  String get settingsConfirmDelete;

  /// No description provided for @settingsActiveDealConflictTitle.
  ///
  /// In en, this message translates to:
  /// **'Active deal in progress'**
  String get settingsActiveDealConflictTitle;

  /// No description provided for @settingsSectionSupportAbout.
  ///
  /// In en, this message translates to:
  /// **'Support & About'**
  String get settingsSectionSupportAbout;

  /// No description provided for @settingsShareAppTitle.
  ///
  /// In en, this message translates to:
  /// **'Share Sell-Ox'**
  String get settingsShareAppTitle;

  /// No description provided for @settingsShareAppSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Recommend the app to friends & neighbors'**
  String get settingsShareAppSubtitle;

  /// No description provided for @settingsShareSheetTitle.
  ///
  /// In en, this message translates to:
  /// **'Share Sell-Ox'**
  String get settingsShareSheetTitle;

  /// No description provided for @settingsShareButtonLabel.
  ///
  /// In en, this message translates to:
  /// **'Share'**
  String get settingsShareButtonLabel;

  /// No description provided for @settingsShareMessageTemplate.
  ///
  /// In en, this message translates to:
  /// **'Check out Sell-Ox — a map-first hyperlocal marketplace for Kerala! Buy & sell safely nearby: {link}'**
  String settingsShareMessageTemplate(String link);

  /// No description provided for @settingsRateAppTitle.
  ///
  /// In en, this message translates to:
  /// **'Rate us on Google Play'**
  String get settingsRateAppTitle;

  /// No description provided for @settingsRateAppSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Support Sell-Ox with a quick review'**
  String get settingsRateAppSubtitle;

  /// No description provided for @settingsHelpFaqTitle.
  ///
  /// In en, this message translates to:
  /// **'Help & FAQ'**
  String get settingsHelpFaqTitle;

  /// No description provided for @settingsHelpFaqSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Common questions and quick answers'**
  String get settingsHelpFaqSubtitle;

  /// No description provided for @settingsHelpFooterPrompt.
  ///
  /// In en, this message translates to:
  /// **'Still need help?'**
  String get settingsHelpFooterPrompt;

  /// No description provided for @settingsHelpFooterButton.
  ///
  /// In en, this message translates to:
  /// **'Still need help? Send Feedback'**
  String get settingsHelpFooterButton;

  /// No description provided for @settingsHelpGrievanceLabel.
  ///
  /// In en, this message translates to:
  /// **'Grievance Officer'**
  String get settingsHelpGrievanceLabel;

  /// No description provided for @settingsSendFeedbackTitle.
  ///
  /// In en, this message translates to:
  /// **'Send Feedback'**
  String get settingsSendFeedbackTitle;

  /// No description provided for @settingsSendFeedbackSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Share bugs, ideas, or praise with our team'**
  String get settingsSendFeedbackSubtitle;

  /// No description provided for @settingsFeedbackCategoryLabel.
  ///
  /// In en, this message translates to:
  /// **'Category'**
  String get settingsFeedbackCategoryLabel;

  /// No description provided for @settingsFeedbackCategoryBug.
  ///
  /// In en, this message translates to:
  /// **'Bug'**
  String get settingsFeedbackCategoryBug;

  /// No description provided for @settingsFeedbackCategoryIdea.
  ///
  /// In en, this message translates to:
  /// **'Idea'**
  String get settingsFeedbackCategoryIdea;

  /// No description provided for @settingsFeedbackCategoryPraise.
  ///
  /// In en, this message translates to:
  /// **'Praise'**
  String get settingsFeedbackCategoryPraise;

  /// No description provided for @settingsFeedbackCategoryOther.
  ///
  /// In en, this message translates to:
  /// **'Other'**
  String get settingsFeedbackCategoryOther;

  /// No description provided for @settingsFeedbackRatingLabel.
  ///
  /// In en, this message translates to:
  /// **'Rating (optional)'**
  String get settingsFeedbackRatingLabel;

  /// No description provided for @settingsFeedbackMessageHint.
  ///
  /// In en, this message translates to:
  /// **'Tell us what you think (min 3 characters)...'**
  String get settingsFeedbackMessageHint;

  /// No description provided for @settingsFeedbackMessageTooShort.
  ///
  /// In en, this message translates to:
  /// **'Please enter at least 3 characters.'**
  String get settingsFeedbackMessageTooShort;

  /// No description provided for @settingsFeedbackSubmit.
  ///
  /// In en, this message translates to:
  /// **'Submit Feedback'**
  String get settingsFeedbackSubmit;

  /// No description provided for @settingsFeedbackSuccessTitle.
  ///
  /// In en, this message translates to:
  /// **'Thanks! Feedback received.'**
  String get settingsFeedbackSuccessTitle;

  /// No description provided for @settingsFeedbackSuccessBody.
  ///
  /// In en, this message translates to:
  /// **'Our team will review it to make Sell-Ox better.'**
  String get settingsFeedbackSuccessBody;

  /// No description provided for @settingsFeedbackError.
  ///
  /// In en, this message translates to:
  /// **'Could not send feedback. Please try again.'**
  String get settingsFeedbackError;

  /// No description provided for @settingsFeedbackRateButton.
  ///
  /// In en, this message translates to:
  /// **'Rate us on Google Play'**
  String get settingsFeedbackRateButton;

  /// No description provided for @settingsFeedbackDone.
  ///
  /// In en, this message translates to:
  /// **'Done'**
  String get settingsFeedbackDone;

  /// No description provided for @settingsConfirmExitTitle.
  ///
  /// In en, this message translates to:
  /// **'Confirm before exiting'**
  String get settingsConfirmExitTitle;

  /// No description provided for @settingsConfirmExitSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Show confirmation dialog when pressing back'**
  String get settingsConfirmExitSubtitle;

  /// No description provided for @settingsAppVersionTitle.
  ///
  /// In en, this message translates to:
  /// **'App version'**
  String get settingsAppVersionTitle;

  /// No description provided for @settingsExitDialogTitle.
  ///
  /// In en, this message translates to:
  /// **'Exit Sell-Ox?'**
  String get settingsExitDialogTitle;

  /// No description provided for @settingsExitDialogBody.
  ///
  /// In en, this message translates to:
  /// **'Do you want to exit the app?'**
  String get settingsExitDialogBody;

  /// No description provided for @settingsExitDialogDontAskAgain.
  ///
  /// In en, this message translates to:
  /// **'Don\'t ask again'**
  String get settingsExitDialogDontAskAgain;

  /// No description provided for @settingsExitDialogConfirm.
  ///
  /// In en, this message translates to:
  /// **'Exit'**
  String get settingsExitDialogConfirm;

  /// No description provided for @settingsMoreLanguages.
  ///
  /// In en, this message translates to:
  /// **'More languages'**
  String get settingsMoreLanguages;

  /// No description provided for @settingsFaq1Q.
  ///
  /// In en, this message translates to:
  /// **'1. How do map pins and privacy offset work?'**
  String get settingsFaq1Q;

  /// No description provided for @settingsFaq1A.
  ///
  /// In en, this message translates to:
  /// **'By default, listings use an approximate location offset (250–600m) so your exact home address stays private. You can adjust this default in Settings → Privacy & Safety or per listing.'**
  String get settingsFaq1A;

  /// No description provided for @settingsFaq2Q.
  ///
  /// In en, this message translates to:
  /// **'2. How do I post an ad with AI photo draft?'**
  String get settingsFaq2Q;

  /// No description provided for @settingsFaq2A.
  ///
  /// In en, this message translates to:
  /// **'Tap the Sell tab, take or upload photos of your item, and tap AI Draft. Sell-Ox suggests a title, category, description, and price estimate which you can review before publishing.'**
  String get settingsFaq2A;

  /// No description provided for @settingsFaq3Q.
  ///
  /// In en, this message translates to:
  /// **'3. How do I chat, make an offer, or schedule a SafeMeetSpot visit?'**
  String get settingsFaq3Q;

  /// No description provided for @settingsFaq3A.
  ///
  /// In en, this message translates to:
  /// **'Open any listing and tap Chat. Inside the conversation you can send a structured price offer or schedule a visit at a nearby SafeMeetSpot public landmark.'**
  String get settingsFaq3A;

  /// No description provided for @settingsFaq4Q.
  ///
  /// In en, this message translates to:
  /// **'4. How do I verify my account (Phone / DigiLocker / Dealer)?'**
  String get settingsFaq4Q;

  /// No description provided for @settingsFaq4A.
  ///
  /// In en, this message translates to:
  /// **'Go to Me → Verification. Phone verification is required before posting ads. You can optionally verify your identity via DigiLocker or submit documents for a Dealer badge.'**
  String get settingsFaq4A;

  /// No description provided for @settingsFaq5Q.
  ///
  /// In en, this message translates to:
  /// **'5. How do I report or block a user or listing?'**
  String get settingsFaq5Q;

  /// No description provided for @settingsFaq5A.
  ///
  /// In en, this message translates to:
  /// **'Open the listing or chat thread menu (⋮) and choose Report or Block. You can view and unblock users anytime in Settings → Privacy & Safety → Blocked Users.'**
  String get settingsFaq5A;

  /// No description provided for @settingsFaq6Q.
  ///
  /// In en, this message translates to:
  /// **'6. How do I boost a listing with referral credits?'**
  String get settingsFaq6Q;

  /// No description provided for @settingsFaq6A.
  ///
  /// In en, this message translates to:
  /// **'Share your invite code from Me → Refer & Free Boosts. When friends join and verify, you earn credits redeemable to boost your listings for higher map and feed visibility.'**
  String get settingsFaq6A;

  /// No description provided for @settingsFaq7Q.
  ///
  /// In en, this message translates to:
  /// **'7. How do I export or delete my account and data?'**
  String get settingsFaq7Q;

  /// No description provided for @settingsFaq7A.
  ///
  /// In en, this message translates to:
  /// **'Visit Settings → Your Data & Account. You can request a DPDP data export or permanently delete your account by typing DELETE (available once no active deals remain).'**
  String get settingsFaq7A;

  /// No description provided for @settingsFaq8Q.
  ///
  /// In en, this message translates to:
  /// **'8. How do I switch the app language?'**
  String get settingsFaq8Q;

  /// No description provided for @settingsFaq8A.
  ///
  /// In en, this message translates to:
  /// **'Open Settings → Language & Region to switch instantly between English and Malayalam. More Indian languages are coming soon.'**
  String get settingsFaq8A;

  /// No description provided for @settingsFaq9Q.
  ///
  /// In en, this message translates to:
  /// **'9. What features are available for brokers and dealers?'**
  String get settingsFaq9Q;

  /// No description provided for @settingsFaq9A.
  ///
  /// In en, this message translates to:
  /// **'Verified dealers get higher active listing quotas, batch draft uploads from My Listings, a Dealer badge on their profile, and structured inventory management tools.'**
  String get settingsFaq9A;

  /// No description provided for @settingsFaq10Q.
  ///
  /// In en, this message translates to:
  /// **'10. How do I contact the Grievance Officer?'**
  String get settingsFaq10Q;

  /// No description provided for @settingsFaq10A.
  ///
  /// In en, this message translates to:
  /// **'Under IT Rules 2021, you can email our Grievance Officer directly at {email}. We acknowledge within 24 hours and resolve within 15 days.'**
  String settingsFaq10A(String email);

  /// No description provided for @settingsQuietHoursIstTitle.
  ///
  /// In en, this message translates to:
  /// **'Quiet hours (IST)'**
  String get settingsQuietHoursIstTitle;

  /// No description provided for @settingsQuietHoursDisabled.
  ///
  /// In en, this message translates to:
  /// **'Disabled'**
  String get settingsQuietHoursDisabled;

  /// No description provided for @settingsQuietHoursStartLabel.
  ///
  /// In en, this message translates to:
  /// **'Start: {time}'**
  String settingsQuietHoursStartLabel(String time);

  /// No description provided for @settingsQuietHoursEndLabel.
  ///
  /// In en, this message translates to:
  /// **'End: {time}'**
  String settingsQuietHoursEndLabel(String time);

  /// No description provided for @settingsQuietHoursBypassNotice.
  ///
  /// In en, this message translates to:
  /// **'{alertCode} notifications always bypass quiet hours.'**
  String settingsQuietHoursBypassNotice(String alertCode);

  /// No description provided for @settingsLowDataModeTileTitle.
  ///
  /// In en, this message translates to:
  /// **'Low-Data mode'**
  String get settingsLowDataModeTileTitle;

  /// No description provided for @settingsLowDataModeTileSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Use compact thumb_320 image previews to save mobile data.'**
  String get settingsLowDataModeTileSubtitle;

  /// No description provided for @shellExitDialogTitle.
  ///
  /// In en, this message translates to:
  /// **'Exit Sell-Ox?'**
  String get shellExitDialogTitle;

  /// No description provided for @shellExitDialogBody.
  ///
  /// In en, this message translates to:
  /// **'Do you want to exit the app?'**
  String get shellExitDialogBody;

  /// No description provided for @shellExitDialogDontAsk.
  ///
  /// In en, this message translates to:
  /// **'Don\'t ask again'**
  String get shellExitDialogDontAsk;

  /// No description provided for @shellExitDialogCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get shellExitDialogCancel;

  /// No description provided for @shellExitDialogConfirm.
  ///
  /// In en, this message translates to:
  /// **'Exit'**
  String get shellExitDialogConfirm;

  /// No description provided for @shellExitBackAgainHint.
  ///
  /// In en, this message translates to:
  /// **'Press back again to exit'**
  String get shellExitBackAgainHint;

  /// No description provided for @shellModePickerTitle.
  ///
  /// In en, this message translates to:
  /// **'Choose Marketplace Mode'**
  String get shellModePickerTitle;

  /// No description provided for @shellComingSoon.
  ///
  /// In en, this message translates to:
  /// **'Coming Soon'**
  String get shellComingSoon;

  /// No description provided for @shellComingSoonTag.
  ///
  /// In en, this message translates to:
  /// **'Coming soon'**
  String get shellComingSoonTag;

  /// No description provided for @shellRadiusKmShort.
  ///
  /// In en, this message translates to:
  /// **'{km} km'**
  String shellRadiusKmShort(int km);

  /// No description provided for @shellModeTileSemantics.
  ///
  /// In en, this message translates to:
  /// **'{title}, {description}, default radius {km} kilometres'**
  String shellModeTileSemantics(String title, String description, int km);

  /// No description provided for @shellModeTileComingSoonSemantics.
  ///
  /// In en, this message translates to:
  /// **'{title}, coming soon'**
  String shellModeTileComingSoonSemantics(String title);

  /// No description provided for @shellCurrentModeSemantics.
  ///
  /// In en, this message translates to:
  /// **'Current mode: {modeLabel}. Tap to switch category mode'**
  String shellCurrentModeSemantics(String modeLabel);

  /// No description provided for @shellAiAssistantLabel.
  ///
  /// In en, this message translates to:
  /// **'Sell-Ox AI Assistant'**
  String get shellAiAssistantLabel;

  /// No description provided for @shellNotificationsLabel.
  ///
  /// In en, this message translates to:
  /// **'Notifications'**
  String get shellNotificationsLabel;

  /// No description provided for @shellNotificationsUnreadSemantics.
  ///
  /// In en, this message translates to:
  /// **'Notifications, {count} unread'**
  String shellNotificationsUnreadSemantics(int count);

  /// No description provided for @shellNavTabSemantics.
  ///
  /// In en, this message translates to:
  /// **'{label} tab'**
  String shellNavTabSemantics(String label);

  /// No description provided for @shellNavDealsUnreadSemantics.
  ///
  /// In en, this message translates to:
  /// **'{label} tab, {count} unread messages'**
  String shellNavDealsUnreadSemantics(String label, int count);

  /// No description provided for @shellNavMePendingSemantics.
  ///
  /// In en, this message translates to:
  /// **'{label} tab, pending verification or action'**
  String shellNavMePendingSemantics(String label);

  /// No description provided for @shellNavSellSemantics.
  ///
  /// In en, this message translates to:
  /// **'Create listing ({label})'**
  String shellNavSellSemantics(String label);

  /// No description provided for @shellFiltersTitle.
  ///
  /// In en, this message translates to:
  /// **'Filters'**
  String get shellFiltersTitle;

  /// No description provided for @shellFiltersReset.
  ///
  /// In en, this message translates to:
  /// **'Reset'**
  String get shellFiltersReset;

  /// No description provided for @shellFiltersShowCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{Show 1 Listing} other{Show {count} Listings}}'**
  String shellFiltersShowCount(int count);

  /// No description provided for @shellFiltersApply.
  ///
  /// In en, this message translates to:
  /// **'Apply Filters'**
  String get shellFiltersApply;

  /// No description provided for @shellFiltersEmpty.
  ///
  /// In en, this message translates to:
  /// **'No additional filters for this category.'**
  String get shellFiltersEmpty;

  /// No description provided for @shellPlotAreaLabel.
  ///
  /// In en, this message translates to:
  /// **'Plot Area'**
  String get shellPlotAreaLabel;

  /// No description provided for @shellUnitCentsSuffix.
  ///
  /// In en, this message translates to:
  /// **' (cents)'**
  String get shellUnitCentsSuffix;

  /// No description provided for @shellFilterYesPrefix.
  ///
  /// In en, this message translates to:
  /// **'Yes · {label}'**
  String shellFilterYesPrefix(String label);

  /// No description provided for @shellFairPriceGreatCompact.
  ///
  /// In en, this message translates to:
  /// **'Great'**
  String get shellFairPriceGreatCompact;

  /// No description provided for @shellFairPriceGreat.
  ///
  /// In en, this message translates to:
  /// **'Great Deal'**
  String get shellFairPriceGreat;

  /// No description provided for @shellFairPriceFairCompact.
  ///
  /// In en, this message translates to:
  /// **'Fair'**
  String get shellFairPriceFairCompact;

  /// No description provided for @shellFairPriceFair.
  ///
  /// In en, this message translates to:
  /// **'Fair Price'**
  String get shellFairPriceFair;

  /// No description provided for @shellFairPriceHighCompact.
  ///
  /// In en, this message translates to:
  /// **'High'**
  String get shellFairPriceHighCompact;

  /// No description provided for @shellFairPriceHigh.
  ///
  /// In en, this message translates to:
  /// **'Slightly High'**
  String get shellFairPriceHigh;

  /// No description provided for @shellFairPriceOverpriced.
  ///
  /// In en, this message translates to:
  /// **'Overpriced'**
  String get shellFairPriceOverpriced;

  /// No description provided for @shellFairPriceUnknownCompact.
  ///
  /// In en, this message translates to:
  /// **'No est.'**
  String get shellFairPriceUnknownCompact;

  /// No description provided for @shellFairPriceUnknown.
  ///
  /// In en, this message translates to:
  /// **'No Estimate'**
  String get shellFairPriceUnknown;

  /// No description provided for @shellFairPriceSemantic.
  ///
  /// In en, this message translates to:
  /// **'Fair price verdict: {verdict}'**
  String shellFairPriceSemantic(String verdict);

  /// No description provided for @shellForceUpdateTitle.
  ///
  /// In en, this message translates to:
  /// **'Update Required'**
  String get shellForceUpdateTitle;

  /// No description provided for @shellForceUpdateBody.
  ///
  /// In en, this message translates to:
  /// **'Please update Sell-Ox to the latest version on Google Play to continue using the app.'**
  String get shellForceUpdateBody;

  /// No description provided for @shellForceUpdateButton.
  ///
  /// In en, this message translates to:
  /// **'Update on Google Play'**
  String get shellForceUpdateButton;

  /// No description provided for @shellForceUpdateLatestVersion.
  ///
  /// In en, this message translates to:
  /// **'Latest version: {version}'**
  String shellForceUpdateLatestVersion(String version);

  /// No description provided for @shellListingTotalPrice.
  ///
  /// In en, this message translates to:
  /// **'Total {price}'**
  String shellListingTotalPrice(String price);

  /// No description provided for @shellWatchlistRemove.
  ///
  /// In en, this message translates to:
  /// **'Remove from watchlist'**
  String get shellWatchlistRemove;

  /// No description provided for @shellWatchlistAdd.
  ///
  /// In en, this message translates to:
  /// **'Save to watchlist'**
  String get shellWatchlistAdd;

  /// No description provided for @shellListingReserved.
  ///
  /// In en, this message translates to:
  /// **'Reserved'**
  String get shellListingReserved;

  /// No description provided for @shellOfflineUpdatedAge.
  ///
  /// In en, this message translates to:
  /// **'Updated {age}'**
  String shellOfflineUpdatedAge(String age);

  /// No description provided for @shellPricePinWithBoundary.
  ///
  /// In en, this message translates to:
  /// **'with plot boundary'**
  String get shellPricePinWithBoundary;

  /// No description provided for @shellPricePinPromoted.
  ///
  /// In en, this message translates to:
  /// **'promoted'**
  String get shellPricePinPromoted;

  /// No description provided for @shellSafetyReport.
  ///
  /// In en, this message translates to:
  /// **'Report'**
  String get shellSafetyReport;

  /// No description provided for @shellSafetyDismissTooltip.
  ///
  /// In en, this message translates to:
  /// **'Dismiss warning'**
  String get shellSafetyDismissTooltip;

  /// No description provided for @shellSafetyPrefixInfo.
  ///
  /// In en, this message translates to:
  /// **'Safety tip'**
  String get shellSafetyPrefixInfo;

  /// No description provided for @shellSafetyPrefixWarning.
  ///
  /// In en, this message translates to:
  /// **'Safety caution'**
  String get shellSafetyPrefixWarning;

  /// No description provided for @shellSafetyPrefixDanger.
  ///
  /// In en, this message translates to:
  /// **'Safety warning'**
  String get shellSafetyPrefixDanger;

  /// No description provided for @shellSelectOptionPlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Select option'**
  String get shellSelectOptionPlaceholder;

  /// No description provided for @shellSelectDatePlaceholder.
  ///
  /// In en, this message translates to:
  /// **'Select date'**
  String get shellSelectDatePlaceholder;

  /// No description provided for @shellAiSuggestedBadge.
  ///
  /// In en, this message translates to:
  /// **'AI suggested'**
  String get shellAiSuggestedBadge;

  /// No description provided for @shellSearchEllipsisHint.
  ///
  /// In en, this message translates to:
  /// **'Search...'**
  String get shellSearchEllipsisHint;

  /// No description provided for @shellReferralPrompt.
  ///
  /// In en, this message translates to:
  /// **'Have a referral code?'**
  String get shellReferralPrompt;

  /// No description provided for @shellReferralCodeLabel.
  ///
  /// In en, this message translates to:
  /// **'Referral Code'**
  String get shellReferralCodeLabel;

  /// No description provided for @verificationAppBarTitle.
  ///
  /// In en, this message translates to:
  /// **'Verification & Trust'**
  String get verificationAppBarTitle;

  /// No description provided for @verificationRequiredForSellBanner.
  ///
  /// In en, this message translates to:
  /// **'Verify your mobile number once to publish listings and start chats.'**
  String get verificationRequiredForSellBanner;

  /// No description provided for @verificationTrustScoreTitle.
  ///
  /// In en, this message translates to:
  /// **'Trust Score'**
  String get verificationTrustScoreTitle;

  /// No description provided for @verificationUnlockedTitle.
  ///
  /// In en, this message translates to:
  /// **'Unlocked Privileges'**
  String get verificationUnlockedTitle;

  /// No description provided for @verificationUnlockedPhone.
  ///
  /// In en, this message translates to:
  /// **'Publish 20 listings · Start chats · Mint read-only PATs'**
  String get verificationUnlockedPhone;

  /// No description provided for @verificationUnlockedBasic.
  ///
  /// In en, this message translates to:
  /// **'Browse & save items (verify phone to sell & chat)'**
  String get verificationUnlockedBasic;

  /// No description provided for @verificationPhoneTitle.
  ///
  /// In en, this message translates to:
  /// **'Mobile Number'**
  String get verificationPhoneTitle;

  /// No description provided for @verificationPhoneSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Required for selling & messaging (OTP link for Google users)'**
  String get verificationPhoneSubtitle;

  /// No description provided for @verificationVerifyPhoneCta.
  ///
  /// In en, this message translates to:
  /// **'Verify Phone'**
  String get verificationVerifyPhoneCta;

  /// No description provided for @verificationEmailTitle.
  ///
  /// In en, this message translates to:
  /// **'Email Address'**
  String get verificationEmailTitle;

  /// No description provided for @verificationEmailSubtitle.
  ///
  /// In en, this message translates to:
  /// **'+5 trust score & account recovery'**
  String get verificationEmailSubtitle;

  /// No description provided for @verificationVerifyEmailCta.
  ///
  /// In en, this message translates to:
  /// **'Verify Email via OTP'**
  String get verificationVerifyEmailCta;

  /// No description provided for @verificationGovtIdTitle.
  ///
  /// In en, this message translates to:
  /// **'Government ID (KYC)'**
  String get verificationGovtIdTitle;

  /// No description provided for @verificationGovtIdSubtitle.
  ///
  /// In en, this message translates to:
  /// **'DigiLocker / DL / Passport (+20 trust score). Raw IDs are never stored.'**
  String get verificationGovtIdSubtitle;

  /// No description provided for @verificationDealerGstTitle.
  ///
  /// In en, this message translates to:
  /// **'Dealer GST'**
  String get verificationDealerGstTitle;

  /// No description provided for @verificationDealerGstSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Pro storefront badge & 200 active listing limit'**
  String get verificationDealerGstSubtitle;

  /// No description provided for @verificationPhase3ComingSoon.
  ///
  /// In en, this message translates to:
  /// **'Coming in Phase 3'**
  String get verificationPhase3ComingSoon;

  /// No description provided for @verificationStatusVerified.
  ///
  /// In en, this message translates to:
  /// **'Verified'**
  String get verificationStatusVerified;

  /// No description provided for @verificationStatusPending.
  ///
  /// In en, this message translates to:
  /// **'Pending'**
  String get verificationStatusPending;

  /// No description provided for @verificationStatusRejected.
  ///
  /// In en, this message translates to:
  /// **'Rejected'**
  String get verificationStatusRejected;

  /// No description provided for @verificationStatusUnverified.
  ///
  /// In en, this message translates to:
  /// **'Not verified'**
  String get verificationStatusUnverified;

  /// No description provided for @verificationSendOtp.
  ///
  /// In en, this message translates to:
  /// **'Send OTP'**
  String get verificationSendOtp;

  /// No description provided for @verificationVerifyOtp.
  ///
  /// In en, this message translates to:
  /// **'Verify Code'**
  String get verificationVerifyOtp;

  /// No description provided for @verificationOtpHint.
  ///
  /// In en, this message translates to:
  /// **'6-digit OTP'**
  String get verificationOtpHint;

  /// No description provided for @verificationResendIn.
  ///
  /// In en, this message translates to:
  /// **'Resend in {sec}s'**
  String verificationResendIn(int sec);

  /// No description provided for @verificationResend.
  ///
  /// In en, this message translates to:
  /// **'Resend OTP'**
  String get verificationResend;

  /// No description provided for @verificationEmailVerifiedSuccess.
  ///
  /// In en, this message translates to:
  /// **'Email verified successfully!'**
  String get verificationEmailVerifiedSuccess;

  /// No description provided for @verificationPhoneVerifiedSuccess.
  ///
  /// In en, this message translates to:
  /// **'Phone number verified!'**
  String get verificationPhoneVerifiedSuccess;

  /// No description provided for @verificationRemainingAttempts.
  ///
  /// In en, this message translates to:
  /// **'{count} attempts remaining'**
  String verificationRemainingAttempts(int count);

  /// No description provided for @verificationKycStartError.
  ///
  /// In en, this message translates to:
  /// **'Could not start KYC verification. Please try again.'**
  String get verificationKycStartError;

  /// No description provided for @verificationKycBrowserError.
  ///
  /// In en, this message translates to:
  /// **'Unable to open verification browser. Please try again.'**
  String get verificationKycBrowserError;

  /// No description provided for @verificationManualReviewSubmitted.
  ///
  /// In en, this message translates to:
  /// **'Verification request submitted — under review. You\'ll be notified once approved.'**
  String get verificationManualReviewSubmitted;

  /// No description provided for @verificationDealerSubmitted.
  ///
  /// In en, this message translates to:
  /// **'Dealer verification submitted — under review.'**
  String get verificationDealerSubmitted;

  /// No description provided for @verificationDealerResubmit.
  ///
  /// In en, this message translates to:
  /// **'Resubmit'**
  String get verificationDealerResubmit;

  /// No description provided for @verificationDealerVerifyCta.
  ///
  /// In en, this message translates to:
  /// **'Verify as Dealer'**
  String get verificationDealerVerifyCta;

  /// No description provided for @verificationRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get verificationRetry;

  /// No description provided for @verificationChangeEmail.
  ///
  /// In en, this message translates to:
  /// **'Change email'**
  String get verificationChangeEmail;

  /// No description provided for @verificationChangeNumber.
  ///
  /// In en, this message translates to:
  /// **'Change number'**
  String get verificationChangeNumber;

  /// No description provided for @verificationDealerSheetTitle.
  ///
  /// In en, this message translates to:
  /// **'Dealer GST / RERA Verification'**
  String get verificationDealerSheetTitle;

  /// No description provided for @verificationDealerSheetSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Submit your business details to unlock the Pro storefront badge and higher listing limits.'**
  String get verificationDealerSheetSubtitle;

  /// No description provided for @verificationDealerBusinessNameLabel.
  ///
  /// In en, this message translates to:
  /// **'Business Name *'**
  String get verificationDealerBusinessNameLabel;

  /// No description provided for @verificationDealerBusinessNameHint.
  ///
  /// In en, this message translates to:
  /// **'e.g. Kochi Motors Pvt Ltd'**
  String get verificationDealerBusinessNameHint;

  /// No description provided for @verificationDealerGstinLabel.
  ///
  /// In en, this message translates to:
  /// **'GSTIN (Optional)'**
  String get verificationDealerGstinLabel;

  /// No description provided for @verificationDealerGstinHelper.
  ///
  /// In en, this message translates to:
  /// **'15-character GSTIN format (e.g. 22AAAAA0000A1Z5)'**
  String get verificationDealerGstinHelper;

  /// No description provided for @verificationDealerReraLabel.
  ///
  /// In en, this message translates to:
  /// **'RERA Registration ID (Optional)'**
  String get verificationDealerReraLabel;

  /// No description provided for @verificationDealerSubmitting.
  ///
  /// In en, this message translates to:
  /// **'Submitting...'**
  String get verificationDealerSubmitting;

  /// No description provided for @verificationDealerSubmitCta.
  ///
  /// In en, this message translates to:
  /// **'Submit for Verification'**
  String get verificationDealerSubmitCta;

  /// No description provided for @verificationDocDigilocker.
  ///
  /// In en, this message translates to:
  /// **'DigiLocker'**
  String get verificationDocDigilocker;

  /// No description provided for @verificationDocDrivingLicense.
  ///
  /// In en, this message translates to:
  /// **'Driving License'**
  String get verificationDocDrivingLicense;

  /// No description provided for @verificationDocPassport.
  ///
  /// In en, this message translates to:
  /// **'Passport'**
  String get verificationDocPassport;

  /// No description provided for @verificationIdVerifiedBadge.
  ///
  /// In en, this message translates to:
  /// **'ID Verified'**
  String get verificationIdVerifiedBadge;

  /// No description provided for @verificationGovtIdSemantic.
  ///
  /// In en, this message translates to:
  /// **'Government ID KYC Verification'**
  String get verificationGovtIdSemantic;

  /// No description provided for @verificationGovtIdCardTitle.
  ///
  /// In en, this message translates to:
  /// **'Government ID KYC'**
  String get verificationGovtIdCardTitle;

  /// No description provided for @verificationGovtIdCardPrivacy.
  ///
  /// In en, this message translates to:
  /// **'Sell-Ox never collects or stores raw Aadhaar or PAN numbers. Verification runs via an external tokenized KYC session.'**
  String get verificationGovtIdCardPrivacy;

  /// No description provided for @verificationMaskedIdLabel.
  ///
  /// In en, this message translates to:
  /// **'Masked ID'**
  String get verificationMaskedIdLabel;

  /// No description provided for @verificationTokenRefLabel.
  ///
  /// In en, this message translates to:
  /// **'Token ref'**
  String get verificationTokenRefLabel;

  /// No description provided for @verificationResumeKycSession.
  ///
  /// In en, this message translates to:
  /// **'Resume tokenized KYC session'**
  String get verificationResumeKycSession;

  /// No description provided for @verificationVerifyViaDoc.
  ///
  /// In en, this message translates to:
  /// **'Verify via {doc}'**
  String verificationVerifyViaDoc(String doc);
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) => <String>[
        'as',
        'bn',
        'brx',
        'doi',
        'en',
        'gu',
        'hi',
        'kn',
        'kok',
        'ks',
        'mai',
        'ml',
        'mni',
        'mr',
        'ne',
        'or',
        'pa',
        'sa',
        'sat',
        'sd',
        'ta',
        'te',
        'ur'
      ].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'as':
      return AppLocalizationsAs();
    case 'bn':
      return AppLocalizationsBn();
    case 'brx':
      return AppLocalizationsBrx();
    case 'doi':
      return AppLocalizationsDoi();
    case 'en':
      return AppLocalizationsEn();
    case 'gu':
      return AppLocalizationsGu();
    case 'hi':
      return AppLocalizationsHi();
    case 'kn':
      return AppLocalizationsKn();
    case 'kok':
      return AppLocalizationsKok();
    case 'ks':
      return AppLocalizationsKs();
    case 'mai':
      return AppLocalizationsMai();
    case 'ml':
      return AppLocalizationsMl();
    case 'mni':
      return AppLocalizationsMni();
    case 'mr':
      return AppLocalizationsMr();
    case 'ne':
      return AppLocalizationsNe();
    case 'or':
      return AppLocalizationsOr();
    case 'pa':
      return AppLocalizationsPa();
    case 'sa':
      return AppLocalizationsSa();
    case 'sat':
      return AppLocalizationsSat();
    case 'sd':
      return AppLocalizationsSd();
    case 'ta':
      return AppLocalizationsTa();
    case 'te':
      return AppLocalizationsTe();
    case 'ur':
      return AppLocalizationsUr();
  }

  throw FlutterError(
      'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
      'an issue with the localizations generation tool. Please file an issue '
      'on GitHub with a reproducible sample app and the gen-l10n configuration '
      'that was used.');
}
