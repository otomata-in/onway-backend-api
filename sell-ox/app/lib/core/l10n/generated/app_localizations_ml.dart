// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Malayalam (`ml`).
class AppLocalizationsMl extends AppLocalizations {
  AppLocalizationsMl([String locale = 'ml']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'നിങ്ങളുടെ തൊട്ടടുത്തുള്ള മാപ്പ് അധിഷ്ഠിത വിപണി';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'മാപ്പ്';

  @override
  String get navBrowse => 'ലിസ്റ്റ്';

  @override
  String get navSell => 'വിൽക്കുക';

  @override
  String get navDeals => 'ഡീലുകൾ';

  @override
  String get navMe => 'ഞാൻ';

  @override
  String get modeAll => 'എല്ലാം';

  @override
  String get modeRealEstate => 'റിയൽ എസ്റ്റേറ്റ്';

  @override
  String get modeMotors => 'വാഹനങ്ങൾ';

  @override
  String get modeGadgets => 'മൊബൈൽ & ഗാഡ്ജറ്റുകൾ';

  @override
  String get modeAppliances => 'ഗൃഹോപകരണങ്ങൾ';

  @override
  String get modeFurniture => 'ഫർണിച്ചർ';

  @override
  String get modeFashion => 'ഫാഷൻ';

  @override
  String get modeHobbies => 'ഹോബികൾ';

  @override
  String get modePets => 'വളർത്തുമൃഗങ്ങൾ';

  @override
  String get modeCommercial => 'വ്യാവസായികം';

  @override
  String get modeFree => 'സൗജന്യം';

  @override
  String get actionRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get actionCancel => 'റദ്ദാക്കുക';

  @override
  String get actionConfirm => 'സ്ഥിരീകരിക്കുക';

  @override
  String get actionSave => 'സേവ് ചെയ്യുക';

  @override
  String get actionApply => 'പ്രയോഗിക്കുക';

  @override
  String get actionReset => 'പുനഃക്രമീകരിക്കുക';

  @override
  String get actionClose => 'അടയ്ക്കുക';

  @override
  String get actionBack => 'പിന്നിലേക്ക്';

  @override
  String get actionNext => 'അടുത്തത്';

  @override
  String get actionContinue => 'തുടരുക';

  @override
  String get actionSearch => 'തിരയുക';

  @override
  String get actionFilter => 'ഫിൽട്ടറുകൾ';

  @override
  String get actionSort => 'ക്രമീകരിക്കുക';

  @override
  String get actionShare => 'പങ്കിടുക';

  @override
  String get actionReport => 'റിപ്പോർട്ട് ചെയ്യുക';

  @override
  String get actionApprove => 'അംഗീകരിക്കുക';

  @override
  String get actionReject => 'നിരസിക്കുക';

  @override
  String get actionListView => 'ലിസ്റ്റ് വ്യൂ';

  @override
  String get actionMapView => 'മാപ്പ് വ്യൂ';

  @override
  String get searchPlaceholder =>
      '\'iPhone കൊച്ചി\' അല്ലെങ്കിൽ \'വീട് ബെംഗളൂരു\' എന്ന് തിരയുക';

  @override
  String get searchThisArea => 'ഈ പ്രദേശത്ത് തിരയുക';

  @override
  String get verdictGreatDeal => 'മികച്ച വില';

  @override
  String get verdictFairPrice => 'ന്യായമായ വില';

  @override
  String get verdictAboveMarket => 'വിപണിയേക്കാൾ കൂടുതൽ';

  @override
  String get verdictOverpriced => 'വളരെ ഉയർന്ന വില';

  @override
  String get verdictUnknown => 'വില കണക്കാക്കാനായില്ല';

  @override
  String get badgePromoted => 'പ്രൊമോട്ട് ചെയ്തത്';

  @override
  String get badgeVerified => 'പരിശോധിച്ചത്';

  @override
  String get badgeTakenInApp => 'Sell-Ox-ൽ എടുത്ത ചിത്രം';

  @override
  String get badgeNegotiable => 'വില കുറയ്ക്കാം';

  @override
  String get priceFree => 'സൗജന്യം';

  @override
  String get pricePerMonthSuffix => '/മാസം';

  @override
  String get pricePerCentSuffix => '/സെന്റ്';

  @override
  String get pricePerSqftSuffix => '/ച.അടി';

  @override
  String get pricePerAcreSuffix => '/ഏക്കർ';

  @override
  String distanceMeters(int meters) {
    return '$meters മീ';
  }

  @override
  String distanceKilometers(String km) {
    return '$km കി.മീ';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km കി.മീ പരിധി';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'ഏകദേശ പ്രദേശം (~$meters മീ)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count ലിസ്റ്റിംഗുകൾ കാണുന്നു',
      one: '1 ലിസ്റ്റിംഗ് കാണുന്നു',
      zero: 'ലിസ്റ്റിംഗുകൾ ഒന്നും ഇല്ല',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'ഇപ്പോൾ';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes മിനിറ്റ് മുമ്പ്';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours മണിക്കൂർ മുമ്പ്';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days ദിവസം മുമ്പ്';
  }

  @override
  String get statusOfflineBanner =>
      'നിങ്ങൾ ഓഫ്‌ലൈനിലാണ്. സേവ് ചെയ്ത വിവരങ്ങൾ കാണിക്കുന്നു.';

  @override
  String get errorGeneric =>
      'എന്തോ പിശക് സംഭവിച്ചു. ദയവായി വീണ്ടും ശ്രമിക്കുക.';

  @override
  String get errorNetwork =>
      'കണക്റ്റ് ചെയ്യാനായില്ല. ഇന്റർനെറ്റ് കണക്ഷൻ പരിശോധിക്കുക.';

  @override
  String get errorUnauthorized => 'തുടരാൻ ദയവായി സൈൻ ഇൻ ചെയ്യുക.';

  @override
  String get errorNotFound => 'ആവശ്യപ്പെട്ട വിവരം കണ്ടെത്താനായില്ല.';

  @override
  String get errorRateLimited =>
      'കൂടുതൽ തവണ ശ്രമിച്ചു. അല്പസമയം കഴിഞ്ഞ് ശ്രമിക്കുക.';

  @override
  String get splashContinueOffline => 'ഓഫ്‌ലൈനായി തുടരുക';

  @override
  String get splashContinueAsGuest => 'അതിഥിയായി തുടരുക';

  @override
  String get splashTakingLonger =>
      'കണക്റ്റ് ചെയ്യാൻ പതിവിലും കൂടുതൽ സമയമെടുക്കുന്നു';

  @override
  String get forceUpdateTitle => 'അപ്ഡേറ്റ് ആവശ്യമാണ്';

  @override
  String get forceUpdateBody =>
      'Sell-Ox സുരക്ഷിതമായി തുടർന്നും ഉപയോഗിക്കാൻ പുതിയ പതിപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക.';

  @override
  String get forceUpdateButton => 'ആപ്പ് അപ്ഡേറ്റ് ചെയ്യുക';

  @override
  String get suspendedTitle =>
      'അക്കൗണ്ട് താൽക്കാലികമായി നിർത്തിവച്ചിരിക്കുന്നു';

  @override
  String get suspendedBody =>
      'നിങ്ങളുടെ അക്കൗണ്ട് താൽക്കാലികമായി നിർത്തിവച്ചിരിക്കുന്നു. ഇത് തെറ്റാണെങ്കിൽ ഗ്രീവൻസ് ഓഫീസറെ ബന്ധപ്പെടുക.';

  @override
  String get suspendedContactGrievance => 'ഗ്രീവൻസ് ഓഫീസറെ ബന്ധപ്പെടുക';

  @override
  String get suspendedBackToGuest => 'അതിഥിയായി കാണുക';

  @override
  String get onboardingSkip => 'ഒഴിവാക്കുക';

  @override
  String get onboardingLanguageTitle => 'നിങ്ങളുടെ ഭാഷ തിരഞ്ഞെടുക്കുക';

  @override
  String get onboardingLanguageSubtitle =>
      'സെറ്റിംഗ്സിൽ ഇത് എപ്പോൾ വേണമെങ്കിലും മാറ്റാം.';

  @override
  String get onboardingLocationTitle => 'നിങ്ങളുടെ സമീപമുള്ള പരസ്യങ്ങൾ കാണുക';

  @override
  String get onboardingLocationSubtitle =>
      'നിങ്ങൾ ആപ്പ് ഉപയോഗിക്കുമ്പോൾ മാത്രം 5–15 കി.മീ ചുറ്റളവിലുള്ള പരസ്യങ്ങൾ കാണിക്കും.';

  @override
  String get onboardingAllowLocation => 'ലൊക്കേഷൻ അനുവദിക്കുക';

  @override
  String get onboardingUseDefaultArea =>
      'പ്രധാന നഗരം തിരഞ്ഞെടുക്കുക (ബെംഗളൂരു)';

  @override
  String get onboardingLocalitySearchHint =>
      'നഗരം അല്ലെങ്കിൽ സ്ഥലം തിരയുക (ഉദാ: കൊച്ചി, ബെംഗളൂരു)';

  @override
  String get onboardingLocationDenied =>
      'ലൊക്കേഷൻ അനുമതി നൽകിയിട്ടില്ല. താഴെ നഗരം തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ തുടരുക.';

  @override
  String get onboardingLocationOpenSettings => 'ആപ്പ് സെറ്റിംഗ്സ് തുറക്കുക';

  @override
  String get onboardingLocationOffline =>
      'ഓഫ്‌ലൈൻ — പ്രധാന സ്ഥലങ്ങൾ കാണിക്കുന്നു';

  @override
  String get onboardingLocationEmpty =>
      'ഈ സ്ഥലം കണ്ടെത്താനായില്ല. \'ബെംഗളൂരു\', \'മുംബൈ\', അല്ലെങ്കിൽ \'കൊച്ചി\' തിരയുക.';

  @override
  String get onboardingModesTitle => 'ഇന്ന് നിങ്ങൾ എന്താണ് തിരയുന്നത്?';

  @override
  String get onboardingModesSubtitle =>
      'നിങ്ങളുടെ ഹോം സ്ക്രീൻ ക്രമീകരിക്കാൻ ഒന്നോ അതിലധികമോ വിഭാഗങ്ങൾ തിരഞ്ഞെടുക്കുക.';

  @override
  String get onboardingAiTitle => 'നിങ്ങളുടെ AI അസിസ്റ്റന്റിനെ ബന്ധിപ്പിക്കുക';

  @override
  String get onboardingAiSubtitle =>
      'MCP വഴി Claude, Gemini, ChatGPT, Cursor എന്നിവയിൽ നിന്ന് പരസ്യങ്ങൾ തിരയുക.';

  @override
  String get onboardingSignInConnectAi => 'സൈൻ ഇൻ ചെയ്ത് AI ബന്ധിപ്പിക്കുക';

  @override
  String get onboardingStartExploring => 'പരസ്യങ്ങൾ കണ്ടുതുടങ്ങുക';

  @override
  String get authSignInTitle => 'Sell-Ox-ലേക്ക് സൈൻ ഇൻ ചെയ്യുക';

  @override
  String get authSignInSubtitle =>
      'തുടരാൻ ഫോൺ നമ്പർ അല്ലെങ്കിൽ Google ഉപയോഗിച്ച് സ്ഥിരീകരിക്കുക.';

  @override
  String get authReasonDeals =>
      'നമ്പർ പങ്കിടാതെ സുരക്ഷിതമായി ചാറ്റ് ചെയ്യാൻ സൈൻ ഇൻ ചെയ്യുക.';

  @override
  String get authReasonSell => 'പരസ്യം ഇടാൻ നിങ്ങളുടെ നമ്പർ സ്ഥിരീകരിക്കുക.';

  @override
  String get authReasonDefault =>
      'പരസ്യങ്ങൾ സേവ് ചെയ്യാനും ചാറ്റ് ചെയ്യാനും സൈൻ ഇൻ ചെയ്യുക.';

  @override
  String get authMobileNumberLabel => 'മൊബൈൽ നമ്പർ';

  @override
  String get authMobileNumberHint => '10 അക്ക മൊബൈൽ നമ്പർ';

  @override
  String get authMobileNumberInvalid => 'ശരിയായ മൊബൈൽ നമ്പർ നൽകുക.';

  @override
  String get authSendOtp => '6 അക്ക OTP അയയ്ക്കുക';

  @override
  String get authSendingOtp => 'കോഡ് അയയ്ക്കുന്നു...';

  @override
  String get authOr => 'അല്ലെങ്കിൽ';

  @override
  String get authContinueWithGoogle => 'Google ഉപയോഗിച്ച് തുടരുക';

  @override
  String get authGoogleUnavailable =>
      'ഈ ബിൽഡിൽ Google Sign-In ക്രമീകരിച്ചിട്ടില്ല.';

  @override
  String get authDpdpNotice =>
      'തുടരുന്നതിലൂടെ Sell-Ox നിബന്ധനകളും സ്വകാര്യതാ നയവും നിങ്ങൾ അംഗീകരിക്കുന്നു.';

  @override
  String get authOtpTitle => 'നമ്പർ സ്ഥിരീകരിക്കുക';

  @override
  String authOtpSentTo(String phone) {
    return '$phone-ലേക്ക് അയച്ച 6 അക്ക കോഡ് നൽകുക';
  }

  @override
  String get authOtpVerifyButton => 'സ്ഥിരീകരിച്ച് തുടരുക';

  @override
  String get authOtpVerifying => 'സ്ഥിരീകരിക്കുന്നു...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds സെക്കൻഡിനു ശേഷം വീണ്ടും അയയ്ക്കാം';
  }

  @override
  String get authOtpResendButton => 'OTP വീണ്ടും അയയ്ക്കുക';

  @override
  String authOtpExpiresIn(String time) {
    return 'കോഡ് $time-ൽ കാലഹരണപ്പെടും';
  }

  @override
  String get authOtpExpired => 'OTP കാലഹരണപ്പെട്ടു. പുതിയ കോഡ് ആവശ്യപ്പെടുക.';

  @override
  String get authOtpInvalid => 'തെറ്റായ കോഡ്. വീണ്ടും ശ്രമിക്കുക.';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'തെറ്റായ കോഡ്. $remaining ശ്രമങ്ങൾ ബാക്കി.';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'OTP ശ്രമങ്ങൾ പരിധി കവിഞ്ഞു. $seconds സെക്കൻഡിന് ശേഷം ശ്രമിക്കുക അല്ലെങ്കിൽ Google ഉപയോഗിക്കുക.';
  }

  @override
  String get authUseGoogleInstead => 'പകരം Google Sign-In ഉപയോഗിക്കുക';

  @override
  String get authNoInternet =>
      'ഇന്റർനെറ്റ് ഇല്ല. സൈൻ ഇൻ ചെയ്യാൻ കണക്റ്റ് ചെയ്യുക.';

  @override
  String get placeholderComingSoon => 'ഈ ഘട്ടത്തിൽ ഉടൻ വരുന്നു.';

  @override
  String get navExploreSemantic => 'മാപ്പ് ടാബ്';

  @override
  String get navBrowseSemantic => 'ലിസ്റ്റ് ടാബ്';

  @override
  String get navSellSemantic => 'പുതിയ പരസ്യം ചേർക്കുക (വിൽക്കുക)';

  @override
  String get navDealsSemantic => 'ഡീലുകൾ ടാബ്';

  @override
  String get navMeSemantic => 'ഞാൻ പ്രൊഫൈൽ ടാബ്';

  @override
  String get actionEdit => 'തിരുത്തുക';

  @override
  String get actionDelete => 'നീക്കം ചെയ്യുക';

  @override
  String get actionViewAll => 'എല്ലാം കാണുക';

  @override
  String get actionChat => 'ചാറ്റ്';

  @override
  String get actionMakeOffer => 'ഓഫർ നൽകുക';

  @override
  String get actionClear => 'മായ്ക്കുക';

  @override
  String get actionDone => 'പൂർത്തിയായി';

  @override
  String get actionCopy => 'പകർത്തുക';

  @override
  String get actionCopied => 'പകർത്തി';

  @override
  String get actionSignIn => 'സൈൻ ഇൻ';

  @override
  String get actionSignOut => 'സൈൻ ഔട്ട്';

  @override
  String get statusLoading => 'ലോഡ് ചെയ്യുന്നു...';

  @override
  String get statusEmpty => 'ഇതുവരെ ഒന്നുമില്ല';

  @override
  String get statusOfflineShort => 'ഓഫ്‌ലൈൻ';

  @override
  String get statusDraft => 'ഡ്രാഫ്റ്റ്';

  @override
  String get statusSold => 'വിറ്റു';

  @override
  String get statusReserved => 'റിസർവ് ചെയ്തത്';

  @override
  String get statusExpired => 'കാലാവധി കഴിഞ്ഞു';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count വായിക്കാത്ത സന്ദേശങ്ങൾ',
      one: '1 വായിക്കാത്ത സന്ദേശം',
      zero: 'വായിക്കാത്ത സന്ദേശങ്ങളില്ല',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count അനുമതികൾ കാത്തിരിക്കുന്നു',
      one: '1 അനുമതി കാത്തിരിക്കുന്നു',
      zero: 'അനുമതികൾ ഒന്നുമില്ല',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count ചിത്രങ്ങൾ',
      one: '1 ചിത്രം',
      zero: 'ചിത്രങ്ങളില്ല',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI നടപടി അനുമതികൾ';

  @override
  String get agentActionsSubtitle =>
      'നിങ്ങൾ ബന്ധിപ്പിച്ച AI അസിസ്റ്റന്റ് ആവശ്യപ്പെട്ട നടപടികൾ പരിശോധിച്ച് അംഗീകരിക്കുക.';

  @override
  String get assistantTitle => 'Sell-Ox അസിസ്റ്റന്റ്';

  @override
  String get assistantSubtitle =>
      'പരസ്യങ്ങൾ കണ്ടെത്താനും വില താരതമ്യം ചെയ്യാനും ഇംഗ്ലീഷിലോ മലയാളത്തിലോ ചോദിക്കാം.';

  @override
  String get searchImageTitle => 'ചിത്രം വഴി തിരയുക';

  @override
  String get searchImageSubtitle =>
      'സമീപമുള്ള സമാനമായ പരസ്യങ്ങൾ കണ്ടെത്താൻ ഒരു ഫോട്ടോ എടുക്കുകയോ തിരഞ്ഞെടുക്കുകയോ ചെയ്യുക.';

  @override
  String get sellVerifyPhonePrompt =>
      'പരസ്യം ഇടുന്നതിനു മുമ്പ് നിങ്ങളുടെ ഫോൺ നമ്പർ സ്ഥിരീകരിക്കുക.';

  @override
  String get offerTitle => 'ഓഫറുകൾ';

  @override
  String get offerSendTitle => 'ഓഫർ നൽകുക';

  @override
  String get offerCounterTitle => 'പുതിയ ഓഫർ നൽകുക';

  @override
  String get offerAmountLabel => 'ഓഫർ തുക (₹)';

  @override
  String get offerAmountHint => 'നിങ്ങളുടെ ഓഫർ വില നൽകുക';

  @override
  String get offerAmountInvalid => 'ശരിയായ ഓഫർ തുക നൽകുക.';

  @override
  String get offerMessageHint => 'വിൽപ്പനക്കാരനുള്ള കുറിപ്പ് (നിർബന്ധമില്ല)';

  @override
  String get offerSubmitButton => 'ഓഫർ അയയ്ക്കുക';

  @override
  String get offerCounterButton => 'തിരിച്ച് ഓഫർ';

  @override
  String get offerAcceptButton => 'ഓഫർ സ്വീകരിക്കുക';

  @override
  String get offerRejectButton => 'ഓഫർ നിരസിക്കുക';

  @override
  String get offerWithdrawButton => 'ഓഫർ പിൻവലിക്കുക';

  @override
  String get offerStatusPending => 'കാത്തിരിക്കുന്നു';

  @override
  String get offerStatusAccepted => 'സ്വീകരിച്ചു';

  @override
  String get offerStatusRejected => 'നിരസിച്ചു';

  @override
  String get offerStatusCountered => 'പുതിയ ഓഫർ';

  @override
  String get offerStatusWithdrawn => 'പിൻവലിച്ചു';

  @override
  String get offerStatusExpired => 'കാലാവധി കഴിഞ്ഞു';

  @override
  String offerExpiresIn(String time) {
    return 'ഓഫർ $time-ൽ കാലഹരണപ്പെടും';
  }

  @override
  String get offerSentConfirmation => 'വിൽപ്പനക്കാരന് ഓഫർ അയച്ചു.';

  @override
  String get offerAcceptedConfirmation =>
      'ഓഫർ സ്വീകരിച്ചു. ചാറ്റിലൂടെ സുരക്ഷിതമായി വിവരങ്ങൾ കൈമാറുക.';

  @override
  String get offerEmptyState => 'ഇതുവരെ ഓഫറുകൾ ഒന്നുമില്ല.';

  @override
  String get fairPriceTitle => 'ന്യായവില കണക്കാക്കൽ';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'സാധാരണ വിലപരിധി: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'വിപണി ശരാശരി: $median';
  }

  @override
  String fairPriceIqrLabel(String p25, String p75) {
    return 'വിലപരിധി IQR (P25–P75): $p25 – $p75';
  }

  @override
  String fairPriceComparableCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count സമാന പരസ്യങ്ങളുടെ അടിസ്ഥാനത്തിൽ',
      one: '1 സമാന പരസ്യത്തിന്റെ അടിസ്ഥാനത്തിൽ',
      zero: 'സമാനമായ പരസ്യങ്ങൾ ഇല്ല',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'കൃത്യമായ വില കണക്കാക്കാൻ മതിയായ സമീപ വിവരങ്ങൾ ലഭ്യമല്ല.';

  @override
  String get fairPriceDisclaimer =>
      'സമീപത്തുള്ള സമാന പരസ്യങ്ങളെ അടിസ്ഥാനമാക്കിയുള്ള ഏകദേശ വിലയാണ് ഇത്.';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'വിപണി വിലയേക്കാൾ $percent% കുറവ്';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'വിപണി വിലയേക്കാൾ $percent% കൂടുതൽ';
  }

  @override
  String get assistantInputHint => 'ഇംഗ്ലീഷിലോ മലയാളത്തിലോ എന്തും ചോദിക്കാം...';

  @override
  String get assistantSendSemantic => 'അസിസ്റ്റന്റിന് സന്ദേശം അയയ്ക്കുക';

  @override
  String get assistantThinking => 'ആലോചിക്കുന്നു...';

  @override
  String get assistantClearChat => 'ചാറ്റ് മായ്ക്കുക';

  @override
  String get assistantError =>
      'അസിസ്റ്റന്റിന് ഇപ്പോൾ മറുപടി നൽകാനായില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.';

  @override
  String get assistantWelcome =>
      'നമസ്കാരം! സമീപമുള്ള പരസ്യങ്ങൾ കണ്ടെത്താനും ന്യായവില പരിശോധിക്കാനും അലർട്ടുകൾ സെറ്റ് ചെയ്യാനും ഞാൻ സഹായിക്കാം.';

  @override
  String get assistantSuggestionNearby =>
      'കഴക്കൂട്ടത്തിനടുത്തുള്ള സ്കൂട്ടറുകൾ കാണിക്കുക';

  @override
  String get assistantSuggestionFairPrice => 'ഈ വില ന്യായമാണോ?';

  @override
  String get assistantSuggestionAlert => 'വില കുറയുമ്പോൾ എന്നെ അറിയിക്കുക';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count ചേരുന്ന പരസ്യങ്ങൾ കണ്ടെത്തി',
      one: '1 ചേരുന്ന പരസ്യം കണ്ടെത്തി',
      zero: 'ചേരുന്ന പരസ്യങ്ങൾ കണ്ടെത്തിയില്ല',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'അനുമതി കാത്തിരിക്കുന്നു';

  @override
  String get agentActionStatusApproved => 'അംഗീകരിച്ചു';

  @override
  String get agentActionStatusRejected => 'നിരസിച്ചു';

  @override
  String get agentActionStatusExpired => 'കാലാവധി കഴിഞ്ഞു';

  @override
  String get agentActionStatusExecuted => 'പൂർത്തിയായി';

  @override
  String get agentActionConfirmApprove => 'ഈ AI നടപടി അംഗീകരിക്കണോ?';

  @override
  String get agentActionConfirmReject => 'ഈ AI നടപടി നിരസിക്കണോ?';

  @override
  String get agentActionEmpty =>
      'അനുമതി കാത്തിരിക്കുന്ന AI നടപടികൾ ഒന്നുമില്ല.';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName ആവശ്യപ്പെട്ടത്';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time-ൽ കാലഹരണപ്പെടും';
  }

  @override
  String get agentActionHitlNotice =>
      'ബന്ധിപ്പിച്ച AI അസിസ്റ്റന്റുകൾ ആവശ്യപ്പെടുന്ന മാറ്റങ്ങൾക്ക് എപ്പോഴും നിങ്ങളുടെ അനുമതി ആവശ്യമാണ്.';

  @override
  String get boostTitle => 'പരസ്യം ബൂസ്റ്റ് ചെയ്യുക';

  @override
  String get boostSubtitle =>
      'പ്രൊമോട്ട് ചെയ്ത സ്ഥലത്തിലൂടെ സമീപമുള്ള കൂടുതൽ വാങ്ങുന്നവരിൽ എത്തുക.';

  @override
  String get boostPlan3Days => '3 ദിവസത്തെ ബൂസ്റ്റ്';

  @override
  String get boostPlan7Days => '7 ദിവസത്തെ ബൂസ്റ്റ്';

  @override
  String get boostPlanTop7Days => 'ടോപ്പ് സ്ലോട്ട് (7 ദിവസം)';

  @override
  String get boostCheckoutCta => 'പേയ്‌മെന്റിലേക്ക് തുടരുക';

  @override
  String get boostActiveLabel => 'ബൂസ്റ്റ് സജീവമാണ്';

  @override
  String boostExpiresOn(String date) {
    return 'ബൂസ്റ്റ് അവസാനിക്കുന്നത് $date';
  }

  @override
  String get boostFairnessCapNote =>
      'നീതിപൂർവകമായ പരിധി: ഒരു പേജിൽ പരമാവധി 2 പ്രൊമോട്ട് ചെയ്ത പരസ്യങ്ങൾ മാത്രം.';

  @override
  String get nudgePriceDropTitle => 'വില കുറയ്ക്കാനുള്ള നിർദേശം';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'കൂടുതൽ വാങ്ങുന്നവരെ ആകർഷിക്കാൻ വില $suggestedPrice ആക്കി കുറയ്ക്കുക.';
  }

  @override
  String get nudgePriceDropApply => 'വില പ്രയോഗിക്കുക';

  @override
  String get nudgePriceDropDismiss => 'ഒഴിവാക്കുക';

  @override
  String get scamShieldTitle => 'സ്കാം ഷീൽഡ് മുന്നറിയിപ്പ്';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox-ൽ സുരക്ഷിതമായിരിക്കുക. സാധനം കാണാതെ മുൻകൂർ പണം നൽകുകയോ OTP പങ്കിടുകയോ ചെയ്യരുത്.';

  @override
  String get scamShieldOffPlatformPayment =>
      'ആപ്പിന് പുറത്ത് പണം അയയ്ക്കാനും സംശയാസ്പദമായ ലിങ്കുകളിൽ ക്ലിക്ക് ചെയ്യാനും ആവശ്യപ്പെട്ടാൽ ജാഗ്രത പാലിക്കുക.';

  @override
  String get scamShieldOtpWarning =>
      'നിങ്ങളുടെ OTP, UPI PIN, ബാങ്ക് വിവരങ്ങൾ എന്നിവ ആരോടും പങ്കിടരുത്.';

  @override
  String get scamShieldAdvanceWarning =>
      'സ്ഥിരീകരിക്കാത്ത പരസ്യങ്ങൾക്ക് അഡ്വാൻസ് തുകയോ കൊറിയർ ചാർജോ നൽകരുത്.';

  @override
  String get scamShieldReportButton =>
      'സംശയാസ്പദമായ പ്രവർത്തനം റിപ്പോർട്ട് ചെയ്യുക';

  @override
  String get scamShieldSafetyTipsButton => 'സുരക്ഷാ നിർദേശങ്ങൾ';

  @override
  String get scamShieldDismissButton => 'മനസ്സിലായി';

  @override
  String get quietHoursTitle => 'ശാന്ത സമയം';

  @override
  String get quietHoursSubtitle =>
      'വിശ്രമിക്കുമ്പോൾ അടിയന്തരമല്ലാത്ത നോട്ടിഫിക്കേഷനുകൾ നിശബ്ദമാക്കുക.';

  @override
  String get quietHoursToggleLabel => 'ശാന്ത സമയം ഓൺ ചെയ്യുക';

  @override
  String get quietHoursStartLabel => 'തുടങ്ങുന്ന സമയം';

  @override
  String get quietHoursEndLabel => 'അവസാനിക്കുന്ന സമയം';

  @override
  String quietHoursActiveHint(String time) {
    return '$time വരെ നോട്ടിഫിക്കേഷനുകൾ നിശബ്ദമാണ്';
  }

  @override
  String get quietHoursSaved => 'ശാന്ത സമയം അപ്ഡേറ്റ് ചെയ്തു.';

  @override
  String get lowDataModeTitle => 'ലോ-ഡേറ്റ മോഡ്';

  @override
  String get lowDataModeSubtitle =>
      'വേഗത കുറഞ്ഞ ഇന്റർനെറ്റിൽ ഡേറ്റ ഉപയോഗം കുറയ്ക്കുക.';

  @override
  String get lowDataModeToggleLabel => 'ലോ-ഡേറ്റ മോഡ് ഓൺ ചെയ്യുക';

  @override
  String get lowDataModeDescription =>
      'ചെറിയ ചിത്രങ്ങൾ ലോഡ് ചെയ്യുകയും വീഡിയോ ഓട്ടോപ്ലേ നിർത്തുകയും മാപ്പ് കൂടുതൽ നേരം സേവ് ചെയ്യുകയും ചെയ്യും.';

  @override
  String get oauthClientsTitle => 'ബന്ധിപ്പിച്ച AI അസിസ്റ്റന്റുകൾ';

  @override
  String get oauthClientsSubtitle =>
      'നിങ്ങളുടെ Sell-Ox അക്കൗണ്ടുമായി ബന്ധിപ്പിച്ച ആപ്പുകൾ നിയന്ത്രിക്കുക.';

  @override
  String get oauthClientsEmpty =>
      'ഇതുവരെ AI അസിസ്റ്റന്റുകൾ ഒന്നും ബന്ധിപ്പിച്ചിട്ടില്ല.';

  @override
  String get oauthClientDisconnect => 'വിച്ഛേദിക്കുക';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName വിച്ഛേദിക്കണോ? നിങ്ങളുടെ അക്കൗണ്ടിലേക്കുള്ള ആക്‌സസ് ഉടൻ നഷ്ടമാകും.';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'അവസാനം ഉപയോഗിച്ചത് $time';
  }

  @override
  String get oauthScopeWriteBadge => 'എഴുതാൻ അനുമതി';

  @override
  String get oauthScopeListingsWrite =>
      'പരസ്യങ്ങൾ തയ്യാറാക്കുകയും തിരുത്തുകയും ചെയ്യുക';

  @override
  String get oauthScopeOffersWrite => 'ഓഫറുകൾ തയ്യാറാക്കുക';

  @override
  String get oauthScopeAlertsWrite => 'അലർട്ടുകൾ നിയന്ത്രിക്കുക';

  @override
  String get videoTitle => 'ഹ്രസ്വ വീഡിയോ';

  @override
  String get videoAddButton => 'ഹ്രസ്വ വീഡിയോ ചേർക്കുക';

  @override
  String get videoRecordButton => 'വീഡിയോ റെക്കോർഡ് ചെയ്യുക';

  @override
  String get videoPickButton => 'ഗാലറിയിൽ നിന്ന് തിരഞ്ഞെടുക്കുക';

  @override
  String videoDurationLimitHint(int seconds) {
    return 'പരമാവധി $seconds സെക്കൻഡ് വീഡിയോ';
  }

  @override
  String get videoUploading => 'വീഡിയോ അപ്‌ലോഡ് ചെയ്യുന്നു...';

  @override
  String get videoProcessing => 'വീഡിയോ പ്രോസസ്സ് ചെയ്യുന്നു...';

  @override
  String get videoReady => 'വീഡിയോ തയ്യാറായി';

  @override
  String get videoRemoveButton => 'വീഡിയോ നീക്കം ചെയ്യുക';

  @override
  String get videoPlaySemantic => 'വീഡിയോ പ്ലേ ചെയ്യുക';

  @override
  String get videoPauseSemantic => 'വീഡിയോ താൽക്കാലികമായി നിർത്തുക';

  @override
  String get videoMuteSemantic => 'ശബ്ദം നിർത്തുക';

  @override
  String get videoUnmuteSemantic => 'ശബ്ദം ഓൺ ചെയ്യുക';

  @override
  String videoErrorTooLong(int seconds) {
    return 'വീഡിയോ $seconds സെക്കൻഡോ അതിൽ കുറവോ ആയിരിക്കണം.';
  }

  @override
  String get videoErrorUploadFailed =>
      'വീഡിയോ അപ്‌ലോഡ് പരാജയപ്പെട്ടു. ദയവായി വീണ്ടും ശ്രമിക്കുക.';

  @override
  String get languagePickerTitle => 'ഭാഷ തിരഞ്ഞെടുക്കുക';

  @override
  String get languageSearchHint => 'ഭാഷ തിരയുക';

  @override
  String get languageBetaBadge => 'ബീറ്റ';

  @override
  String get languageListingNote =>
      'ലിസ്റ്റിംഗുകൾ ഇംഗ്ലീഷിലാണ് എഴുതുന്നത്. വിഭാഗങ്ങളും ലേബലുകളും നിങ്ങളുടെ ഭാഷയിൽ കാണാം.';

  @override
  String get languageComingSoonHeader => 'ഉടൻ വരുന്നു';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language ഉടൻ ലഭ്യമാകും — തൽക്കാലം $fallback കാണിക്കുന്നു.';
  }
}
