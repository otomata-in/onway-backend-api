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

  @override
  String get agentActionsAppBarTitle => 'ഏജന്റ് ആക്ഷൻ ഇൻബോക്സ്';

  @override
  String get agentActionsAll => 'എല്ലാം';

  @override
  String get agentActionsPending => 'ശേഷിക്കുന്നവ';

  @override
  String get agentActionsApproved => 'അംഗീകരിച്ചവ';

  @override
  String get agentActionsRejected => 'നിരസിച്ചവ';

  @override
  String get agentActionsExpired => 'കാലാവധി കഴിഞ്ഞവ';

  @override
  String get agentActionsEmptyState =>
      'ഇപ്പോൾ തീർപ്പാക്കാനുള്ള ഏജന്റ് ആക്ഷനുകൾ ഇല്ല.';

  @override
  String get agentActionsApprove => 'അംഗീകരിക്കുക';

  @override
  String get agentActionsEditAndApprove => 'തിരുത്തി അംഗീകരിക്കുക';

  @override
  String get agentActionsReject => 'നിരസിക്കുക';

  @override
  String get agentActionsCancel => 'റദ്ദാക്കുക';

  @override
  String get agentActionsRefresh => 'പുതുക്കുക';

  @override
  String get agentActionsDismiss => 'അടയ്ക്കുക';

  @override
  String get agentActionsStaleBannerTitle =>
      'വിവരങ്ങൾ മാറിയിട്ടുണ്ട് (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'അംഗീകരിക്കുന്നതിന് മുമ്പ് തുക തിരുത്തുക';

  @override
  String get agentActionsProposedChanges => 'നിർദ്ദേശിച്ച മാറ്റങ്ങൾ';

  @override
  String get agentActionsInvalidAmount => 'സാധുവായ തുക നൽകുക';

  @override
  String get agentActionsBefore => 'മുമ്പ്';

  @override
  String get agentActionsAfter => 'ശേഷം';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count ശേഷിക്കുന്നു';
  }

  @override
  String get agentActionsCountdownExpired => 'കാലാവധി കഴിഞ്ഞു';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hoursമ $minutesമി ബാക്കി';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutesമി $secondsസെ ബാക്കി';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$secondsസെ ബാക്കി';
  }

  @override
  String get aiConnectAppBarTitle => 'AI കണക്റ്റ് (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT അല്ലെങ്കിൽ Cursor-ൽ Sell-Ox ഉപയോഗിക്കൂ';

  @override
  String get aiConnectHeroSubhead =>
      'കഴക്കൂട്ടം ടെക്നോപാർക്ക് സമീപത്തെ പ്ലോട്ടുകൾ, സ്കൂട്ടർ വില താരതമ്യം, മികച്ച ഡീലുകൾ എന്നിവ AI-യോട് ചോദിക്കൂ.';

  @override
  String get aiConnectTryAskingTitle => 'നിങ്ങളുടെ AI-യോട് ചോദിച്ചു നോക്കൂ';

  @override
  String get aiConnectCopiedToast => 'കോപ്പി ചെയ്തു';

  @override
  String get aiConnectServerOnline => 'സെർവർ ഓൺലൈൻ';

  @override
  String get aiConnectServerOffline => 'ഓഫ്‌ലൈൻ';

  @override
  String get aiConnectCopyUrl => 'URL കോപ്പി';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'ഇന്ന് $used / $limit കോളുകൾ ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'പുതുക്കുന്നത്: 05:30 AM IST';

  @override
  String get aiConnectShowOnceTitle =>
      'ഈ ടോക്കൺ ഇപ്പോൾ കോപ്പി ചെയ്യുക — ഇത് വീണ്ടും കാണിക്കില്ല';

  @override
  String get aiConnectShowOnceBody =>
      'സുരക്ഷയ്ക്കാ‍യി Sell-Ox ഈ ടോക്കണിന്റെ ഹാഷ് മാത്രമേ സൂക്ഷിക്കുന്നുള്ളൂ.';

  @override
  String get aiConnectCopyToken => 'ടോക്കൺ കോപ്പി';

  @override
  String get aiConnectDismiss => 'അടയ്ക്കുക';

  @override
  String get aiConnectConfigSnippetsTitle => '1-ടാപ്പ് കോൺഫിഗ് സ്നിപ്പറ്റുകൾ';

  @override
  String get aiConnectCopyConfig => 'കോൺഫിഗ് കോപ്പി';

  @override
  String get aiConnectPatSectionTitle => 'പേഴ്സണൽ ആക്സസ് ടോക്കണുകൾ (PAT)';

  @override
  String get aiConnectGeneratePat => 'പുതിയ PAT സൃഷ്ടിക്കുക';

  @override
  String get aiConnectNoTokensYet =>
      'ഇതുവരെ PAT ടോക്കണുകൾ ഇല്ല. നിങ്ങളുടെ AI കണക്റ്റ് ചെയ്യാൻ ഒരെണ്ണം സൃഷ്ടിക്കുക.';

  @override
  String get aiConnectRevoke => 'റദ്ദാക്കുക';

  @override
  String get aiConnectRevokeAllTitle => 'എല്ലാ AI ആക്സസും റദ്ദാക്കുക';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'സജീവമായ എല്ലാ PAT ടോക്കണുകളും ഉടൻ നിർത്തലാക്കും.';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'എല്ലാ ടോക്കണുകളും റദ്ദാക്കണോ?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'നിങ്ങളുടെ കണക്റ്റ് ചെയ്ത AI ക്ലയന്റുകൾക്ക് ഉടൻ 401 UNAUTHORIZED ലഭിക്കും.';

  @override
  String get aiConnectCancel => 'റദ്ദാക്കുക';

  @override
  String get aiConnectConfirm => 'സ്ഥിരീകരിക്കുക';

  @override
  String get aiConnectAuditTitle => 'MCP ആക്റ്റിവിറ്റി ലോഗ്';

  @override
  String get aiConnectAuditEmpty => 'ഇതുവരെ AI ആക്റ്റിവിറ്റി ഇല്ല.';

  @override
  String get aiConnectLoadMore => 'കൂടുതൽ കാണിക്കുക';

  @override
  String get aiConnectCreatePatTitle => 'പുതിയ PAT സൃഷ്ടിക്കുക';

  @override
  String get aiConnectTokenLabel => 'ടോക്കൺ പേര്';

  @override
  String get aiConnectTokenLabelHint => 'ഉദാ: Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'അനുമതികൾ (Phase 1 റീഡ്-ഓൺലി)';

  @override
  String get aiConnectPhase2Badge => 'ഘട്ടം 2';

  @override
  String get aiConnectExpiryLabel => 'കാലാവധി';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days ദിവസം';
  }

  @override
  String get aiConnectAllTools => 'എല്ലാം';

  @override
  String get aiConnectNeverUsed => 'ഇതുവരെ ഉപയോഗിച്ചില്ല';

  @override
  String get aiConnectRefresh => 'പുതുക്കുക';

  @override
  String get aiConnectConnectedOauthTitle => 'കണക്റ്റ് ചെയ്ത OAuth 2.1 ആപ്പുകൾ';

  @override
  String get aiConnectScopeListingsReadLabel => 'ലിസ്റ്റിംഗുകൾ വായിക്കുക';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'പൊതു ലിസ്റ്റിംഗുകൾ തിരയാനും താരതമ്യം ചെയ്യാനും.';

  @override
  String get aiConnectScopeMarketReadLabel => 'വിപണി വിവരങ്ങൾ വായിക്കുക';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'ന്യായവില വിവരങ്ങളും പ്രാദേശിക നിരക്കുകളും.';

  @override
  String get aiConnectScopeAccountReadLabel => 'എന്റെ അക്കൗണ്ട് വായിക്കുക';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'സേവ് ചെയ്തവയും അലേർട്ടുകളും സ്വന്തം ലിസ്റ്റിംഗുകളും.';

  @override
  String get aiConnectScopeListingsWriteLabel => 'ലിസ്റ്റിംഗുകൾ മാറ്റുക';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'ഡ്രാഫ്റ്റ് തയ്യാറാക്കുക, അപ്ഡേറ്റ് ചെയ്യുക (അനുമതി ആവശ്യം).';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'അലേർട്ടുകൾ നിയന്ത്രിക്കുക';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'സേവ് ചെയ്ത തിരയലുകളും വാച്ച്ലിസ്റ്റും നിയന്ത്രിക്കുക.';

  @override
  String get aiConnectScopeOffersWriteLabel => 'ഓഫറുകൾ അയയ്ക്കുക';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'നിങ്ങളുടെ അനുമതിയോടെ ഓഫറുകൾ അയയ്ക്കുക.';

  @override
  String get aiConnectStarterPlotsTitle => 'മികച്ച വിലയുള്ള പ്ലോട്ടുകൾ';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'കഴക്കൂട്ടം ടെക്നോപാർക്കിന് 5 കി.മീ ചുറ്റളവിൽ ₹60 ലക്ഷത്തിൽ താഴെയുള്ള മികച്ച പ്ലോട്ടുകൾ കണ്ടെത്തി സെന്റ് നിരക്ക് താരതമ്യം ചെയ്യുക.';

  @override
  String get aiConnectStarterScooterTitle => 'സ്കൂട്ടർ വില പരിശോധന';

  @override
  String get aiConnectStarterScooterPrompt =>
      'തിരുവനന്തപുരത്ത് ₹55,000-ൽ താഴെയുള്ള Honda Activa ലിസ്റ്റിംഗുകൾ താരതമ്യം ചെയ്ത് മികച്ച ഡീലുകൾ കാണിക്കുക.';

  @override
  String get aiConnectStarterLaptopTitle => 'അടുത്തുള്ള ലാപ്ടോപ്പ് ഡീലുകൾ';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'പട്ടം, കവടിയാർ ഭാഗങ്ങളിൽ ₹45,000-ൽ താഴെയുള്ള 16 GB RAM ലാപ്ടോപ്പുകൾ കാണിക്കുക.';

  @override
  String get aiConnectOauthEmpty =>
      'OAuth 2.1 ആപ്പുകൾ ഒന്നും കണക്റ്റ് ചെയ്തിട്ടില്ല.';

  @override
  String get aiConnectOauthDisconnect => 'വിച്ഛേദിക്കുക';

  @override
  String get aiConnectOauthWriteNotice =>
      'എല്ലാ റൈറ്റ് ആക്ഷനുകൾക്കും നിങ്ങളുടെ HITL അനുമതി ആവശ്യമാണ്.';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'എപ്പോഴും ചോദിക്കുക (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'എല്ലാ AI റൈറ്റ് ആക്ഷനുകൾക്കും നിങ്ങളുടെ HITL അനുമതി ആവശ്യമാണ്.';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'കുറഞ്ഞ റിസ്ക് അനുവദിക്കുക (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING, ASK_QUESTION എന്നിവ മാത്രം സ്വയം പ്രവർത്തിക്കും; ബാക്കിയുള്ളവയ്ക്ക് അനുമതി വേണം.';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'ഒരിക്കലും അനുവദിക്കരുത് (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'ഈ MCP ക്ലയന്റിൽ നിന്നുള്ള എല്ലാ റൈറ്റ് ടൂളുകളും ഉടൻ തടയും.';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName MCP അനുമതി നയം';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP അനുമതി നയം';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'മുന്നറിയിപ്പ് (NEVER_ALLOW): $clientName-ൽ നിന്നുള്ള എല്ലാ റൈറ്റ് / മാറ്റ അഭ്യർത്ഥനകളും HITL ക്യൂവിലേക്ക് പോകാതെ ഉടനടി നിരസിക്കപ്പെടും.';
  }

  @override
  String get alertsTitle => 'സേവ് ചെയ്ത തിരയലുകൾ';

  @override
  String get alertsSettingsTooltip => 'അറിയിപ്പ് ക്രമീകരണങ്ങൾ';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit-ൽ $used അലേർട്ടുകൾ ഉപയോഗിച്ചു';
  }

  @override
  String get alertsQuotaReached =>
      'അലേർട്ട് പരിധി എത്തി — ഉപയോഗിക്കാത്ത ഒന്ന് നീക്കം ചെയ്യുക';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius കി.മീ പരിധി';
  }

  @override
  String get alertsPolygonBadge => 'തിരഞ്ഞെടുത്ത പ്രദേശം';

  @override
  String alertsNewMatches(int count) {
    return '$count പുതിയവ';
  }

  @override
  String get alertsPausedLabel => 'നിർത്തിവെച്ചു';

  @override
  String get alertsFrequencyInstant => 'ഉടൻ';

  @override
  String get alertsFrequencyDaily => 'ദിവസേന';

  @override
  String get alertsFrequencyWeekly => 'ആഴ്ചതോറും';

  @override
  String get alertsFrequencyOff => 'ഓഫ്';

  @override
  String get alertsFrequencyUnknown => 'അജ്ഞാതം';

  @override
  String get alertsFrequencyInstantDesc =>
      'പുതിയ മാച്ചുകൾ വരുമ്പോൾ ഉടൻ അറിയിപ്പ്.';

  @override
  String get alertsFrequencyDailyDesc => 'ദിവസവും ഒരു സംഗ്രഹ അറിയിപ്പ്.';

  @override
  String get alertsFrequencyWeeklyDesc => 'ആഴ്ചയിൽ ഒരിക്കൽ സംഗ്രഹ അറിയിപ്പ്.';

  @override
  String get alertsFrequencyOffDesc => 'ഈ അലേർട്ട് താൽക്കാലികമായി നിർത്തി.';

  @override
  String get alertsViewMatches => 'ഫലങ്ങൾ കാണുക';

  @override
  String get alertsShowOnMap => 'മാപ്പിൽ കാണുക';

  @override
  String get alertsRename => 'പേര് മാറ്റുക';

  @override
  String get alertsRenameTitle => 'അലേർട്ടിന്റെ പേര് മാറ്റുക';

  @override
  String get alertsNameFieldLabel => 'പേര്';

  @override
  String get alertsDelete => 'ഇല്ലാതാക്കുക';

  @override
  String get alertsDeleteTitle => 'സേവ് ചെയ്ത തിരയൽ ഇല്ലാതാക്കണോ?';

  @override
  String get alertsDeleteMessage => 'ഇതിനുള്ള പുതിയ അലേർട്ടുകൾ നിർത്തും.';

  @override
  String get alertsSave => 'സേവ് ചെയ്യുക';

  @override
  String get alertsCancel => 'റദ്ദാക്കുക';

  @override
  String get alertsEmptyTitle => 'സേവ് ചെയ്ത അലേർട്ടുകളൊന്നുമില്ല';

  @override
  String get alertsEmptySubtitle =>
      'മാപ്പിൽ പ്രദേശം തിരഞ്ഞെടുത്ത് പുതിയ പരസ്യങ്ങൾക്കായി അലേർട്ടുകൾ നേടുക.';

  @override
  String get alertsExploreMap => 'മാപ്പ് കാണുക';

  @override
  String get alertsLoadError => 'അലേർട്ടുകൾ ലോഡ് ചെയ്യാനായില്ല';

  @override
  String get alertsUpdateError => 'അലേർട്ട് അപ്‌ഡേറ്റ് ചെയ്യാനായില്ല';

  @override
  String get alertsRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'തിരഞ്ഞെടുത്ത പ്രദേശത്തിന്റെ രൂപരേഖ ($count പോയിന്റുകൾ)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'പ്രദേശത്തിന്റെ രൂപരേഖ';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI സഹായി';

  @override
  String get assistantComposerHint => 'ലിസ്റ്റിംഗുകളോ വിലകളോ ചോദിക്കുക...';

  @override
  String get assistantSend => 'അയയ്ക്കുക';

  @override
  String get assistantStop => 'നിർത്തുക';

  @override
  String get assistantAskAiTitle => 'AI-യോട് ചോദിക്കൂ';

  @override
  String get assistantAskAiSubtitle =>
      'നിങ്ങളുടെ മോഡ്, സ്ഥലം, ഭാഷ എന്നിവ അനുസരിച്ച് മികച്ച ഉത്തരങ്ങൾ.';

  @override
  String get assistantListingContextPrefix => 'ലിസ്റ്റിംഗ്:';

  @override
  String get assistantClearScope => 'നീക്കുക';

  @override
  String get assistantApprovalRequired => 'സ്ഥിരീകരണം ആവശ്യമാണ്';

  @override
  String get assistantApprove => 'അംഗീകരിക്കുക';

  @override
  String get assistantReject => 'നിരസിക്കുക';

  @override
  String get assistantApproved => 'അംഗീകരിച്ചു';

  @override
  String get assistantRejected => 'നിരസിച്ചു';

  @override
  String get assistantToolRunning => 'പ്രവർത്തിക്കുന്നു...';

  @override
  String get assistantToolDone => 'പൂർത്തിയായി';

  @override
  String get assistantToolFailed => 'പരാജയപ്പെട്ടു';

  @override
  String get assistantViewListing => 'കാണുക';

  @override
  String get assistantRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get assistantStreaming => 'ചിന്തിക്കുന്നു...';

  @override
  String get assistantSendOfferLabel => 'ഓഫർ അയയ്ക്കുക';

  @override
  String get assistantAskSellerLabel => 'വിൽപ്പനക്കാരനോട് ചോദിക്കുക';

  @override
  String get assistantDefaultFairDealsLabel => 'അടുത്തുള്ള മികച്ച ഡീലുകൾ';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'എന്റെ അടുത്തുള്ള മികച്ച വിലയുള്ള ലിസ്റ്റിംഗുകൾ കാണിക്കുക.';

  @override
  String get assistantDefaultCompareLabel => 'മികച്ചവ താരതമ്യം ചെയ്യുക';

  @override
  String get assistantDefaultComparePrompt =>
      'ഈ വിഭാഗത്തിലെ മികച്ച 3 ലിസ്റ്റിംഗുകൾ വിലയും മൂല്യവും നോക്കി താരതമ്യം ചെയ്യുക.';

  @override
  String get assistantDefaultDraftOfferLabel => 'ഓഫർ തയ്യാറാക്കുക';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'എനിക്ക് ഇഷ്ടപ്പെട്ട ലിസ്റ്റിംഗിന് ന്യായമായ ഓഫർ തയ്യാറാക്കാൻ സഹായിക്കുക.';

  @override
  String get browseFilters => 'ഫിൽട്ടറുകൾ';

  @override
  String get browseSort => 'ക്രമം';

  @override
  String get browseMapView => 'മാപ്പ്';

  @override
  String get browseResetAll => 'എല്ലാം മാറ്റുക';

  @override
  String get browseAllCategories => 'എല്ലാം';

  @override
  String get browseGridTooltip => 'ഗ്രിഡ് കാഴ്ച';

  @override
  String get browseListTooltip => 'ലിസ്റ്റ് കാഴ്ച';

  @override
  String get browseEmptyTitle =>
      'ഈ ഫിൽട്ടറുകൾക്ക് യോജിക്കുന്ന പരസ്യങ്ങളൊന്നുമില്ല';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return '$radiusKm കി.മീ ചുറ്റളവിൽ ഇപ്പോൾ പരസ്യങ്ങളില്ല.';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return '$areaLabel പരിധിയിൽ ഇപ്പോൾ പരസ്യങ്ങളില്ല.';
  }

  @override
  String get browseAllIndiaLabel => 'ഇന്ത്യ മുഴുവൻ';

  @override
  String get browseWidenRadius => 'ദൂരം കൂട്ടുക';

  @override
  String get browseClearFilters => 'ഫിൽട്ടറുകൾ മാറ്റുക';

  @override
  String get browseRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get browseRetryLoadMore => 'കൂടുതൽ ലോഡ് ചെയ്യാൻ ശ്രമിക്കുക';

  @override
  String get browseEndOfFeed => 'ഇവിടെയുള്ള എല്ലാ പരസ്യങ്ങളും കണ്ടു';

  @override
  String get browseOfflineBanner =>
      'ഓഫ്‌ലൈൻ — സേവ് ചെയ്ത പരസ്യങ്ങൾ കാണിക്കുന്നു';

  @override
  String get browseErrorLoading => 'പരസ്യങ്ങൾ ലോഡ് ചെയ്യാനായില്ല';

  @override
  String get browseSelectCategoryHint =>
      'വിശദ ഫിൽട്ടറുകൾക്കായി ഒരു വിഭാഗം തിരഞ്ഞെടുക്കുക';

  @override
  String browseResultsCount(int count) {
    return '$count ഫലങ്ങൾ';
  }

  @override
  String get browseSortNewest => 'ഏറ്റവും പുതിയത്';

  @override
  String get browseSortNearest => 'അടുത്തുള്ളത്';

  @override
  String get browseSortPriceAsc => 'വില: കുറവ് → കൂടുതൽ';

  @override
  String get browseSortPriceDesc => 'വില: കൂടുതൽ → കുറവ്';

  @override
  String get browseSortRelevance => 'ഏറ്റവും പ്രസക്തം';

  @override
  String get browseSortBestValue => 'മികച്ച മൂല്യം';

  @override
  String get browseSortMostSaved => 'കൂടുതൽ സേവ് ചെയ്തവ';

  @override
  String get browseSortSubtitleBestValue =>
      'ന്യായവില, അടുപ്പം, വിശ്വാസം എന്നിവ അടിസ്ഥാനമാക്കി';

  @override
  String get browseSortSubtitleNewest => 'ഏറ്റവും പുതിയ പരസ്യങ്ങൾ ആദ്യം';

  @override
  String get browseSortSubtitleNearest => 'നിങ്ങൾക്ക് അടുത്തുള്ളവ ആദ്യം';

  @override
  String get browseSortSubtitlePriceAsc => 'കുറഞ്ഞ വില ആദ്യം';

  @override
  String get browseSortSubtitlePriceDesc => 'കൂടിയ വില ആദ്യം';

  @override
  String get browseSortSubtitleRelevance => 'തിരയലിന് ഏറ്റവും അനുയോജ്യമായവ';

  @override
  String get browseSortSubtitleMostSaved => 'കൂടുതൽ പേർ സേവ് ചെയ്തവ';

  @override
  String get browseRailRecentlyViewed => 'സമീപകാലത്ത് കണ്ടവ';

  @override
  String get browseRailBecauseYouSaved =>
      'നിങ്ങൾ സേവ് ചെയ്തവയുടെ അടിസ്ഥാനത്തിൽ';

  @override
  String get browseReset => 'എല്ലാം മാറ്റുക';

  @override
  String get browseDistanceAndArea => 'ദൂരം / പ്രദേശം';

  @override
  String get browseOffAnyArea => 'ഓഫ് (എല്ലാ പ്രദേശവും)';

  @override
  String get browseListingType => 'ലിസ്റ്റിംഗ് തരം';

  @override
  String get browseListingTypeSale => 'വിൽപ്പന';

  @override
  String get browseListingTypeRent => 'വാടക';

  @override
  String get browseListingTypeFree => 'സൗജന്യം';

  @override
  String get browseCondition => 'അവസ്ഥ';

  @override
  String get browseByCategory =>
      'കൂടുതൽ ഫിൽട്ടറുകൾക്കായി ഒരു വിഭാഗം തിരഞ്ഞെടുക്കുക';

  @override
  String get browsePickSubCategoryHint =>
      'കൂടുതൽ ഫിൽട്ടറുകൾക്കായി ഒരു ഉപവിഭാഗം തിരഞ്ഞെടുക്കുക';

  @override
  String get browseApplyFilters => 'ഫിൽട്ടറുകൾ പ്രയോഗിക്കുക';

  @override
  String get browseDistance => 'ദൂരം';

  @override
  String compareTitleWithCount(int count) {
    return 'താരതമ്യം ചെയ്യുക ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'വിവരങ്ങൾ';

  @override
  String get compareDiffOnlyLabel => 'വ്യത്യാസങ്ങൾ മാത്രം കാണിക്കുക';

  @override
  String get compareCrossModeWarning =>
      'വ്യത്യസ്ത വിഭാഗങ്ങളിലെ പരസ്യങ്ങളാണ് താരതമ്യം ചെയ്യുന്നത് — പൊതുവായ വിവരങ്ങൾ കാണിക്കുന്നു.';

  @override
  String get compareMaxFourToast =>
      'ഒരേ സമയം പരമാവധി 4 പരസ്യങ്ങൾ മാത്രം താരതമ്യം ചെയ്യാം';

  @override
  String get compareCrossModeToast => 'മറ്റൊരു വിഭാഗത്തിലെ പരസ്യം ചേർത്തു';

  @override
  String get compareCopyAiPrompt => 'AI പ്രോംപ്റ്റ് പകർത്തുക';

  @override
  String get comparePromptCopied =>
      'AI പ്രോംപ്റ്റ് ക്ലിപ്പ്ബോർഡിലേക്ക് പകർത്തി';

  @override
  String get compareClearTray => 'എല്ലാം നീക്കം ചെയ്യുക';

  @override
  String get compareEmptyTitle =>
      'താരതമ്യം ചെയ്യാൻ 2 മുതൽ 4 പരസ്യങ്ങൾ തിരഞ്ഞെടുക്കുക';

  @override
  String get compareEmptySubtitle =>
      'ഏതെങ്കിലും പരസ്യത്തിൽ താരതമ്യ ഐക്കൺ അമർത്തി ചേർക്കുക.';

  @override
  String get compareBrowseListings => 'പരസ്യങ്ങൾ കാണുക';

  @override
  String get compareRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get compareLoadError => 'താരതമ്യ വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല';

  @override
  String get compareRowPrice => 'വില';

  @override
  String get compareRowPricePerCent => 'വില / സെന്റ്';

  @override
  String get compareRowPricePerSqft => 'വില / ച.അടി';

  @override
  String get compareRowPricePerKm => 'വില / കി.മീ';

  @override
  String get compareRowDistance => 'ദൂരം';

  @override
  String get compareRowCondition => 'നില';

  @override
  String get compareRowLocality => 'സ്ഥലം';

  @override
  String get compareRowSeller => 'വിൽപ്പനക്കാരൻ';

  @override
  String get compareRowVerdict => 'വില നിലവാരം';

  @override
  String get compareBestBadge => 'മികച്ചത്';

  @override
  String get compareSoldBadge => 'വിറ്റുപോയി';

  @override
  String get dealsTitle => 'ഇടപാടുകൾ';

  @override
  String get dealsRoleAll => 'എല്ലാം';

  @override
  String get dealsRoleBuying => 'വാങ്ങൽ';

  @override
  String get dealsRoleSelling => 'വിൽപ്പന';

  @override
  String get dealsStatusOpen => 'തുറന്നവ';

  @override
  String get dealsStatusArchived => 'ആർക്കൈവ്';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'ഫിൽട്ടർ: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    return '$count AI പ്രവർത്തനങ്ങൾ നിങ്ങളുടെ അനുമതിക്കായി കാത്തിരിക്കുന്നു';
  }

  @override
  String get dealsReview => 'പരിശോധിക്കുക';

  @override
  String get dealsEmptyAllTitle => 'ഇതുവരെ ചാറ്റുകളില്ല';

  @override
  String get dealsEmptyAllSubtitle =>
      'സമീപത്തുള്ള പരസ്യങ്ങളിൽ ചാറ്റ് ആരംഭിക്കുക.';

  @override
  String get dealsEmptyBuying => 'വാങ്ങൽ ചാറ്റുകളൊന്നുമില്ല';

  @override
  String get dealsEmptySelling => 'വിൽപ്പന ചാറ്റുകളൊന്നുമില്ല';

  @override
  String get dealsEmptyArchived => 'ആർക്കൈവ് ചെയ്ത ചാറ്റുകളില്ല';

  @override
  String get dealsExploreNearby => 'സമീപത്ത് തിരയുക';

  @override
  String get dealsArchivedToast => 'ചാറ്റ് ആർക്കൈവ് ചെയ്തു';

  @override
  String get dealsUndo => 'പഴയതുപോലെ';

  @override
  String get dealsArchive => 'ആർക്കൈവ് ചെയ്യുക';

  @override
  String get dealsBlockUser => 'ഉപയോക്താവിനെ ബ്ലോക്ക് ചെയ്യുക';

  @override
  String get dealsReport => 'റിപ്പോർട്ട് ചെയ്യുക';

  @override
  String get dealsMarkSold => 'വിറ്റതായി അടയാളപ്പെടുത്തുക';

  @override
  String get dealsBlockedBanner => 'ഈ ചാറ്റിൽ ഇനി സന്ദേശമയയ്ക്കാനാവില്ല.';

  @override
  String get dealsBlockConfirmTitle => 'ഈ ഉപയോക്താവിനെ ബ്ലോക്ക് ചെയ്യണോ?';

  @override
  String get dealsReportSubmitted => 'റിപ്പോർട്ട് അയച്ചു. നന്ദി.';

  @override
  String get dealsCancel => 'റദ്ദാക്കുക';

  @override
  String get dealsConfirm => 'സ്ഥിരീകരിക്കുക';

  @override
  String get dealsSubmit => 'സമർപ്പിക്കുക';

  @override
  String get dealsRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get dealsTapToRetry => 'വീണ്ടും അയയ്ക്കാൻ ടാപ്പ് ചെയ്യുക';

  @override
  String get dealsTypeMessageHint => 'സന്ദേശം എഴുതുക...';

  @override
  String get dealsTypingLabel => 'ടൈപ്പ് ചെയ്യുന്നു...';

  @override
  String get dealsPhotoLabel => 'ഫോട്ടോ';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox-ൽ സുരക്ഷിതമായി സംഭാഷണം ആരംഭിക്കുക';

  @override
  String get dealsScamWarningDefault =>
      'മുന്നറിയിപ്പ്: മുൻകൂർ പണം നൽകുകയോ OTP/QR പങ്കിടുകയോ ചെയ്യരുത്.';

  @override
  String get dealsLoadError => 'വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല';

  @override
  String get dealsReconnecting => 'ലൈവ് ചാറ്റ് വീണ്ടും കണക്റ്റ് ചെയ്യുന്നു...';

  @override
  String get dealsQuickReplySeller1 => 'അതെ, ലഭ്യമാണ്!';

  @override
  String get dealsQuickReplySeller2 => 'എപ്പോൾ കാണാൻ വരാം?';

  @override
  String get dealsQuickReplySeller3 => 'വില അല്പം കുറയ്ക്കാം';

  @override
  String get dealsQuickReplySeller4 => 'അടുത്തുള്ള പൊതു സ്ഥലത്ത് കാണാം';

  @override
  String get dealsQuickReplyBuyer1 => 'ഇത് ഇപ്പോഴും ലഭ്യമാണോ?';

  @override
  String get dealsQuickReplyBuyer2 => 'അവസാന വില എത്രയാണ്?';

  @override
  String get dealsQuickReplyBuyer3 => 'ഇന്ന് നേരിൽ കാണാൻ പറ്റുമോ?';

  @override
  String get dealsQuickReplyBuyer4 => 'കൂടുതൽ ഫോട്ടോകൾ അയയ്ക്കാമോ?';

  @override
  String get dealsAiApprovals => 'AI അനുമതികൾ';

  @override
  String get dealsFocusAddedToast => 'പ്രധാന ഫോക്കസ് ഡീലുകളിലേക്ക് മാറ്റി';

  @override
  String get dealsFocusRemovedToast => 'ഫോക്കസ് ഡീലുകളിൽ നിന്ന് നീക്കം ചെയ്തു';

  @override
  String get dealsOutOfFocusAddedToast =>
      'ഔട്ട് ഓഫ് ഫോക്കസ് ഡീലുകളിലേക്ക് മാറ്റി';

  @override
  String get dealsOutOfFocusRemovedToast =>
      'സാധാരണ ചാറ്റുകളിലേക്ക് തിരികെ മാറ്റി';

  @override
  String get dealsAllConversations => 'എല്ലാ ചാറ്റുകളും';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'പ്രധാന ഫോക്കസ് ഡീലുകൾ ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'പ്രധാന ഫോക്കസ് ഡീലുകൾ · ⭐ അമർത്തി ഇവിടെ പിൻ ചെയ്യൂ';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'ഔട്ട് ഓഫ് ഫോക്കസ് ഡീലുകൾ ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'സ്വകാര്യത സംരക്ഷിച്ച റിലേ കോൾ തയ്യാറായി ($scheme: relay)';
  }

  @override
  String get dealsOfferAmountLabel => 'നിങ്ങളുടെ ഓഫർ വില';

  @override
  String get dealsOfferNoteLabel => 'എക്സ്ചേഞ്ച് / കുറിപ്പ് (ഐച്ഛികം)';

  @override
  String get dealsNoSafeMeetSpots =>
      'ഈ പ്രദേശത്ത് സുരക്ഷിത മീറ്റ് സ്പോട്ടുകൾ കണ്ടെത്താനായില്ല.';

  @override
  String get dealsFindingSafeMeetSpots =>
      'നിങ്ങളുടെ സ്ഥലത്തിനടുത്തുള്ള സുരക്ഷിത മീറ്റ് സ്പോട്ടുകൾ AI കണ്ടെത്തുന്നു...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'പരസ്യ പ്രദേശത്തിനടുത്ത്: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'നിങ്ങളുടെ സ്ഥലത്തിനടുത്ത്: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'സന്ദർശന കുറിപ്പ് (ഐച്ഛികം)';

  @override
  String get dealsProposeSafeMeetVisit => 'സന്ദർശനം നിർദ്ദേശിക്കുക';

  @override
  String get dealsIdVerified => 'ഐഡി സ്ഥിരീകരിച്ചു';

  @override
  String get dealsVerifiedDealer => 'വേരിഫൈഡ് ഡീലർ';

  @override
  String get dealsPhoneVerified => 'ഫോൺ സ്ഥിരീകരിച്ചു';

  @override
  String get dealsMakeOffer => 'ഓഫർ നൽകുക';

  @override
  String get dealsScheduleVisit => 'സന്ദർശനം';

  @override
  String get dealsStageToggle => 'ഡീൽ ഘട്ടം';

  @override
  String get dealsIcsCopied => 'കലണ്ടർ (.ics) ക്ലിപ്പ്ബോർഡിലേക്ക് പകർത്തി';

  @override
  String get dealsSafetySummaryCopied => 'സുരക്ഷാ യാത്രാ വിവരങ്ങൾ പകർത്തി';

  @override
  String get dealsOfferAccepted => 'സ്വീകരിച്ചു';

  @override
  String get dealsOfferDeclined => 'നിരസിച്ചു';

  @override
  String get dealsOfferWithdrawn => 'പിൻവലിച്ചു';

  @override
  String get dealsOfferExpired => 'കാലഹരണപ്പെട്ടു';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '${hours}h ${minutes}m ബാക്കി';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '${minutes}m ബാക്കി';
  }

  @override
  String get dealsScamBannerTitle => 'സുരക്ഷിതരായിരിക്കുക — മുൻകൂർ പണം നൽകരുത്';

  @override
  String get dealsScamBannerBody =>
      'മുൻകൂർ UPI പണം അയയ്ക്കുകയോ, പണം ലഭിക്കാൻ QR സ്കാൻ ചെയ്യുകയോ, OTP പങ്കിടുകയോ ചെയ്യരുത്.';

  @override
  String get dealsSpotPoliceAid => 'പോലീസ് എയ്ഡ്';

  @override
  String get dealsSpotMetro => 'മെട്രോ സ്റ്റേഷൻ';

  @override
  String get dealsSpotMall => 'ഷോപ്പിംഗ് മാൾ';

  @override
  String get dealsSpotTechparkGate => 'ടെക്പാർക്ക് ഗേറ്റ്';

  @override
  String get dealsSpotFuelStation => 'ഫ്യുവൽ സ്റ്റേഷൻ';

  @override
  String get dealsSpotPublicLandmark => 'പൊതു സ്ഥലം';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters മീ';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km കി.മീ';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox സുരക്ഷാ യാത്രാ വിവരങ്ങൾ\n• ഇനം: $listingTitle\n• വ്യക്തി: $counterpartyName\n• സമയം: $formattedIst\n• സ്ഥലം: $location$spotTag\n• നില: $status\nസുരക്ഷാ ഓർമ്മപ്പെടുത്തൽ: മുൻകൂർ UPI പണം നൽകരുത്, OTP പങ്കിടരുത്.';
  }

  @override
  String get dealsTimelineInquiry => 'അന്വേഷണം';

  @override
  String get dealsTimelineNegotiating => 'വിലപേശൽ';

  @override
  String get dealsTimelineVisitScheduled => 'സന്ദർശനം';

  @override
  String get dealsTimelineAgreed => 'ധാരണയായി';

  @override
  String get dealsTimelineCompleted => 'പൂർത്തിയായി';

  @override
  String get dealsChatOnly => 'ചാറ്റ് മാത്രം';

  @override
  String get dealsMaskedCall => 'സുരക്ഷിത കോൾ';

  @override
  String get dealsCallsDisabledSemantics => 'കോൾ ഓഫാണ് — ചാറ്റ് മാത്രം';

  @override
  String get dealsMaskedCallSemantics =>
      'നമ്പർ മറച്ചുവെച്ച് സുരക്ഷിത കോൾ ചെയ്യുക';

  @override
  String get dealsSafetyWarningLabel => 'സുരക്ഷാ മുന്നറിയിപ്പ്';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'ഡീൽ ഘട്ടം: $stage';
  }

  @override
  String get dealsTimelineTitle => 'ഡീൽ പുരോഗതി';

  @override
  String get dealsCancelled => 'റദ്ദാക്കി';

  @override
  String get dealsOfferDraft => 'പുതിയ ഓഫർ';

  @override
  String get dealsOfferYours => 'നിങ്ങളുടെ ഓഫർ';

  @override
  String get dealsOfferReceived => 'ലഭിച്ച ഓഫർ';

  @override
  String get dealsOfferSend => 'ഓഫർ അയയ്ക്കുക';

  @override
  String get dealsOfferAccept => 'സ്വീകരിക്കുക';

  @override
  String get dealsOfferCounter => 'പുതിയ വില';

  @override
  String get dealsOfferDecline => 'നിരസിക്കുക';

  @override
  String get dealsOfferWithdraw => 'പിൻവലിക്കുക';

  @override
  String get dealsVisitConfirmed => 'സ്ഥിരീകരിച്ചു';

  @override
  String get dealsVisitNoShow => 'എത്തിയില്ല';

  @override
  String get dealsVisitCompleted => 'പൂർത്തിയായി';

  @override
  String get dealsVisitRescheduled => 'സമയം മാറ്റി';

  @override
  String get dealsVisitProposed => 'നിർദ്ദേശിച്ചു';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'പൊതു സുരക്ഷാ മീറ്റ് സ്പോട്ട് ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed =>
      'സന്ദർശനം സ്ഥിരീകരിച്ചതിനാൽ കൃത്യമായ വിലാസം കാണിക്കുന്നു';

  @override
  String get dealsPrivacyHidden =>
      'സ്ഥിരീകരിക്കുന്നതുവരെ കൃത്യമായ വിലാസം മറച്ചിരിക്കുന്നു';

  @override
  String get dealsVisitScheduleLabel => 'സന്ദർശന ഷെഡ്യൂൾ';

  @override
  String get dealsVisitScheduledTitle => 'സന്ദർശനം നിശ്ചയിക്കുക';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'കാരണം: $reason';
  }

  @override
  String get dealsVisitConfirm => 'സ്ഥിരീകരിക്കുക';

  @override
  String get dealsVisitReschedule => 'സമയം മാറ്റുക';

  @override
  String get dealsVisitAddToCalendar => 'കലണ്ടറിൽ ചേർക്കുക (.ics)';

  @override
  String get dealsVisitShareSafety => 'സുരക്ഷാ വിവരങ്ങൾ പങ്കിടുക';

  @override
  String get exploreListView => 'ലിസ്റ്റ്';

  @override
  String get exploreSearchThisArea => 'ഈ പ്രദേശത്ത് തിരയുക';

  @override
  String get exploreMoreFilters => 'കൂടുതൽ';

  @override
  String get exploreAllSubCategories => 'എല്ലാം';

  @override
  String get exploreMyLocation => 'എന്റെ സ്ഥാനം';

  @override
  String get exploreRadiusTitle => 'തിരയൽ ദൂരം / പ്രദേശം';

  @override
  String get exploreApplyRadius => 'പ്രയോഗിക്കുക';

  @override
  String exploreRadiusKm(int km) {
    return '$km കി.മീ';
  }

  @override
  String get exploreAllIndiaLabel => 'ഇന്ത്യ മുഴുവൻ';

  @override
  String get exploreStateScopeLabel => 'സംസ്ഥാനം';

  @override
  String get exploreSelectStateHint => 'സംസ്ഥാനം തിരഞ്ഞെടുക്കുക';

  @override
  String get exploreHideBannerTooltip => 'മറയ്ക്കുക';

  @override
  String get exploreSearchAllIndia => 'ഇന്ത്യ മുഴുവൻ കാണുക';

  @override
  String exploreWidenToKm(int km) {
    return '$km കി.മീ ആക്കുക';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'ഓഫ്‌ലൈൻ — സേവ് ചെയ്ത പ്രദേശം കാണിക്കുന്നു';

  @override
  String get exploreEmptyTitle => 'ഈ പ്രദേശത്ത് ഇപ്പോൾ പരസ്യങ്ങളൊന്നുമില്ല';

  @override
  String get exploreClearFilters => 'ഫിൽട്ടറുകൾ മാറ്റുക';

  @override
  String exploreListingsInView(int count) {
    return 'ഈ ഭാഗത്ത് $count പരസ്യങ്ങൾ';
  }

  @override
  String get exploreExactPlotBoundary => 'കൃത്യമായ അതിർത്തി';

  @override
  String get exploreApproximatePrivacyRing => 'ഏകദേശ സ്ഥാനം';

  @override
  String get exploreRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get exploreErrorLoadingMap => 'മാപ്പ് വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല';

  @override
  String get exploreTechnoparkFallbackHint => 'ടെക്നോപാർക്ക് ഭാഗം കാണിക്കുന്നു';

  @override
  String get explorePriceVerdictGood => 'മികച്ച വില';

  @override
  String get explorePriceVerdictFair => 'ന്യായവില';

  @override
  String get explorePriceVerdictHigh => 'കൂടിയ വില';

  @override
  String get explorePriceVerdictUnknown => 'കണക്കാക്കിയില്ല';

  @override
  String get exploreHeatmapUnitPerCent => '₹/സെന്റ്';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/ച.അടി';

  @override
  String get exploreGpsServiceDisabled => 'ഫോണിലെ ലൊക്കേഷൻ (GPS) ഓൺ ചെയ്യുക.';

  @override
  String get exploreGpsPermissionBlocked => 'Sell-Ox-ന് ലൊക്കേഷൻ അനുമതി നൽകുക.';

  @override
  String get exploreGpsAcquireFailed => 'നിലവിലെ GPS സ്ഥാനം ലഭ്യമായില്ല.';

  @override
  String get exploreSettings => 'സെറ്റിംഗ്സ്';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'ഈ പ്രദേശത്ത് സുരക്ഷിത മീറ്റ് സ്പോട്ടുകൾ കണ്ടെത്താനായില്ല.';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'നിങ്ങളുടെ സ്ഥലത്തിനടുത്തുള്ള സുരക്ഷിത മീറ്റ് സ്പോട്ടുകൾ AI കണ്ടെത്തുന്നു...';

  @override
  String get exploreLassoAreaApplied =>
      'തിരഞ്ഞെടുത്ത പ്രദേശത്തിനുള്ളിൽ തിരയുന്നു';

  @override
  String get exploreClusterFree => 'സൗജന്യം';

  @override
  String get exploreDistance => 'ദൂരം';

  @override
  String get exploreHeatmap => 'ഹീറ്റ്മാപ്പ്';

  @override
  String get exploreDrawArea => 'പ്രദേശം വരയ്ക്കുക';

  @override
  String get exploreSafeMeetSpot => 'സുരക്ഷിത സ്പോട്ട്';

  @override
  String get exploreAskAi => 'AI-യോട് ചോദിക്കുക';

  @override
  String get exploreZoomToPlot => 'പ്ലോട്ട് സൂം';

  @override
  String get exploreZoomToAd => 'സൂം ചെയ്യുക';

  @override
  String get exploreZoomBack => 'തിരികെ സൂം';

  @override
  String get exploreZoomInBannerTitle =>
      'ഈ വലിയ പ്രദേശത്ത് കൂടുതൽ പരസ്യങ്ങളുണ്ട്';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount പരസ്യങ്ങളിൽ $shownCount എണ്ണം കാണിക്കുന്നു. എല്ലാം കാണാൻ സൂം ഇൻ ചെയ്യുക.';
  }

  @override
  String get exploreDismiss => 'അടയ്ക്കുക';

  @override
  String get exploreZoomIn => 'സൂം ഇൻ ചെയ്യുക';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'ലിസ്റ്റിൽ കാണുക ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'വില ഹീറ്റ്മാപ്പ്';

  @override
  String get exploreHeatmapLow => 'കുറവ്';

  @override
  String get exploreHeatmapHigh => 'കൂടുതൽ';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return '$suppressedCount ഭാഗങ്ങൾ സ്വകാര്യതയ്ക്കായി മറച്ചു (< $threshold)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'കുറഞ്ഞത് $threshold പരസ്യങ്ങളുള്ള ഭാഗങ്ങൾ മാത്രം';
  }

  @override
  String get exploreHeatmapHideOverlay => 'ഹീറ്റ്മാപ്പ് മറയ്ക്കുക';

  @override
  String get exploreHeatmapShowOverlay => 'ഹീറ്റ്മാപ്പ് കാണിക്കുക';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'പ്രദേശം തിരഞ്ഞെടുത്തു ($count പോയിന്റുകൾ)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'മാപ്പിൽ വരയ്ക്കുക ($count പോയിന്റുകൾ)';
  }

  @override
  String get exploreLassoUndo => 'പിൻവലിക്കുക';

  @override
  String get exploreLassoCloseShape => 'പൂർത്തിയാക്കുക';

  @override
  String get exploreLassoClear => 'മായ്ക്കുക';

  @override
  String get exploreLassoSaveArea => 'ഈ പ്രദേശം സേവ് ചെയ്യുക';

  @override
  String get exploreSafeMeetSpotSemantics =>
      'സുരക്ഷിത മീറ്റ് സ്പോട്ട് തിരഞ്ഞെടുക്കുക';

  @override
  String get exploreSafeMeetSpotHeader => 'സുരക്ഷിത മീറ്റ് സ്പോട്ടുകൾ';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV നിരീക്ഷണമുള്ള പൊതു സ്ഥലങ്ങളിൽ കൂടിക്കാഴ്ച നടത്തുക.';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'ഈ വിഭാഗത്തിൽ മീറ്റ് സ്പോട്ടുകൾ ലഭ്യമല്ല.';

  @override
  String get exploreSafeMeetSpot24Hours => '24 മണിക്കൂർ';

  @override
  String get exploreOffMapArea => 'ഓഫ് (മാപ്പ്)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox-ൽ എടുത്ത ചിത്രം';

  @override
  String get listingNegotiable => 'ചർച്ച ചെയ്യാം';

  @override
  String get listingOpenToExchange => 'കൈമാറ്റത്തിന് തയ്യാറാണ്';

  @override
  String get listingSoldBanner =>
      'ഈ ഇനം വിറ്റുപോയി. സമാനമായ പരസ്യങ്ങൾ താഴെ കാണുക.';

  @override
  String get listingReservedBanner => 'ഈ ഇനം റിസർവ് ചെയ്തിരിക്കുകയാണ്.';

  @override
  String get listingUnavailableTitle => 'ഈ പരസ്യം ഇപ്പോൾ ലഭ്യമല്ല';

  @override
  String get listingBrowseNearby => 'സമീപമുള്ളവ കാണുക';

  @override
  String get listingRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get listingApproxLocationCaption =>
      'സുരക്ഷയ്ക്കായി ഏകദേശ സ്ഥലം മാത്രം കാണിക്കുന്നു';

  @override
  String get listingPlotBoundaryCaption => 'സ്ഥലത്തിന്റെ അതിരുകൾ';

  @override
  String get listingSpecificationsTitle => 'വിവരങ്ങൾ';

  @override
  String get listingDescriptionTitle => 'വിവരണം';

  @override
  String get listingSimilarListingsTitle => 'സമാനമായ പരസ്യങ്ങൾ';

  @override
  String get listingSellerCardTitle => 'വിൽപ്പനക്കാരൻ';

  @override
  String get listingViewProfile => 'പ്രൊഫൈൽ കാണുക';

  @override
  String get listingChatWithSeller => 'വിൽപ്പനക്കാരനുമായി ചാറ്റ് ചെയ്യുക';

  @override
  String get listingSave => 'സേവ് ചെയ്യുക';

  @override
  String get listingSaved => 'സേവ് ചെയ്തു';

  @override
  String get listingReport => 'റിപ്പോർട്ട് ചെയ്യുക';

  @override
  String get listingReportSubmitted => 'റിപ്പോർട്ട് സമർപ്പിച്ചു';

  @override
  String get listingCancel => 'റദ്ദാക്കുക';

  @override
  String get listingSubmit => 'സമർപ്പിക്കുക';

  @override
  String get listingDetailsOptional => 'കൂടുതൽ വിവരങ്ങൾ (ഐച്ഛികം)';

  @override
  String get listingAreaConverterTitle => 'സ്ഥല അളവ് കണക്കാക്കൽ';

  @override
  String get listingEmiEstimatorTitle => 'EMI കണക്കാക്കൽ (ഏകദേശം)';

  @override
  String get listingEmiMonthlyLabel => 'മാസ EMI';

  @override
  String get listingDownPaymentLabel => 'ഡൗൺ പേയ്മെന്റ്';

  @override
  String get listingInterestRateLabel => 'പലിശ നിരക്ക്';

  @override
  String get listingTenureLabel => 'കാലാവധി';

  @override
  String get listingGadgetCalloutsTitle => 'പ്രധാന പരിശോധനാ വിവരങ്ങൾ';

  @override
  String get listingBatteryHealth => 'ബാറ്ററി ആരോഗ്യം';

  @override
  String get listingBillAvailable => 'ബിൽ ലഭ്യമാണ്';

  @override
  String get listingBoxAvailable => 'ബോക്സ് ലഭ്യമാണ്';

  @override
  String get listingWarrantyLabel => 'വാറണ്ടി';

  @override
  String get listingPickupSizeLabel => 'പിക്കപ്പ് സൈസ്';

  @override
  String get listingReasonScam => 'തട്ടിപ്പ് സംശയം';

  @override
  String get listingReasonMisleading => 'തെറ്റിദ്ധരിപ്പിക്കുന്ന വിവരം';

  @override
  String get listingReasonOffensive => 'അനുചിതമായ ഉള്ളടക്കം';

  @override
  String get listingReasonOther => 'മറ്റുള്ളവ';

  @override
  String get listingAskQuestionTitle => 'ഒരു ചോദ്യം ചോദിക്കുക';

  @override
  String get listingAskQuestionHint => 'ഉദാ: വാറന്റിയോ ബില്ലോ ലഭ്യമാണോ?';

  @override
  String get listingPostQuestion => 'അയയ്ക്കുക';

  @override
  String get listingYou => 'നിങ്ങൾ';

  @override
  String get listingReasonProhibitedItem => 'നിരോധിത ഇനം';

  @override
  String get listingReasonWrongCategory => 'തെറ്റായ വിഭാഗം';

  @override
  String get listingReasonDuplicate => 'ആവർത്തിച്ച പരസ്യം';

  @override
  String get listingReasonAlreadySold => 'ഇതിനകം വിറ്റുപോയി';

  @override
  String get listingReportSheetSubtitle =>
      'റിപ്പോർട്ട് ചെയ്താൽ ഈ പരസ്യം നിങ്ങളുടെ ഫീഡിൽ നിന്ന് മറയ്ക്കും.';

  @override
  String get listingReportSubmitError =>
      'റിപ്പോർട്ട് സമർപ്പിക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക.';

  @override
  String get listingReportSubmittedTitle => 'റിപ്പോർട്ട് സമർപ്പിച്ചു';

  @override
  String get listingReportSubmittedHiddenBody =>
      'റിപ്പോർട്ട് സമർപ്പിച്ചു — ഈ പരസ്യം നിങ്ങളുടെ ഫീഡിൽ നിന്ന് മറച്ചിരിക്കുന്നു.';

  @override
  String get listingReportQuarantinedBody =>
      'സുരക്ഷാ പരിശോധനയ്ക്കായി ഈ പരസ്യം താൽക്കാലികമായി സസ്പെൻഡ് ചെയ്തിരിക്കുന്നു.';

  @override
  String get listingBlockSellerError =>
      'വിൽപ്പനക്കാരനെ ബ്ലോക്ക് ചെയ്യാനായില്ല.';

  @override
  String get listingBlockSeller => 'വിൽപ്പനക്കാരനെ ബ്ലോക്ക് ചെയ്യുക';

  @override
  String get listingDone => 'ശരി';

  @override
  String get listingSellerBlockedSnackbar => 'വിൽപ്പനക്കാരനെ ബ്ലോക്ക് ചെയ്തു.';

  @override
  String get listingFallbackBandExplanation =>
      'സമീപത്തുള്ള സമാന പരസ്യങ്ങളെ അടിസ്ഥാനമാക്കി.';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'ആകെ വില: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'ആകെ വില: $exactTotal ($qty)';
  }

  @override
  String get listingAskAi => 'AI-യോട് ചോദിക്കുക';

  @override
  String listingSellerSoldCount(int count) {
    return '$count വിറ്റു';
  }

  @override
  String get listingPhoneVerified => 'ഫോൺ സ്ഥിരീകരിച്ചു';

  @override
  String get listingEmailVerified => 'ഇമെയിൽ സ്ഥിരീകരിച്ചു';

  @override
  String get listingIdVerified => 'ഐഡി സ്ഥിരീകരിച്ചു';

  @override
  String get listingVerifiedDealer => 'വേരിഫൈഡ് ഡീലർ';

  @override
  String get listingVerified => 'സ്ഥിരീകരിച്ചു';

  @override
  String get listingFairPriceWhy => 'എന്തുകൊണ്ട്?';

  @override
  String get listingFairPriceWhyTitle => 'വില വിലയിരുത്തൽ എങ്ങനെ?';

  @override
  String listingFairPriceComparables(int count) {
    return '$count സമാന പരസ്യങ്ങൾ';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm കി.മീ ചുറ്റളവ്';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'കഴിഞ്ഞ $days ദിവസം';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'മധ്യവില: $median';
  }

  @override
  String get listingGotIt => 'മനസ്സിലായി';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'വില ചരിത്രം ($count)';
  }

  @override
  String get listingPriceEventListed => 'പരസ്യം ചെയ്തു';

  @override
  String get listingPriceEventDropped => 'വില കുറച്ചു';

  @override
  String get listingPriceEventRaised => 'വില കൂട്ടി';

  @override
  String get listingPriceEventRelisted => 'വീണ്ടും പോസ്റ്റ് ചെയ്തു';

  @override
  String get listingPriceEventStatusUpdated => 'നില മാറ്റി';

  @override
  String listingQaTitle(int count) {
    return 'ചോദ്യോത്തരങ്ങൾ ($count)';
  }

  @override
  String get listingQaEmpty => 'ഇതുവരെ ചോദ്യങ്ങളൊന്നുമില്ല. ആദ്യം ചോദിക്കുക.';

  @override
  String get listingQaOwnerBadge => 'ഉടമ';

  @override
  String get listingQaAskButton => 'ഒരു ചോദ്യം ചോദിക്കുക';

  @override
  String get listingInspectedBadge => 'പരിശോധിച്ചത്';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score പരിശോധനകൾ വിജയിച്ചു';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'പങ്കാളി: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'പരിശോധനാ റിപ്പോർട്ട് കാണുക';

  @override
  String get meHubTitle => 'എന്റെ അക്കൗണ്ട്';

  @override
  String get meGuestTitle => 'Sell-Ox-ലേക്ക് സ്വാഗതം';

  @override
  String get meGuestSubtitle =>
      'പരസ്യങ്ങൾ നൽകാനും വിലക്കുറവ് അറിയാനും സുരക്ഷിതമായി ചാറ്റ് ചെയ്യാനും സൈൻ ഇൻ ചെയ്യുക.';

  @override
  String get meSignInCta => 'സൈൻ ഇൻ / അക്കൗണ്ട് തുടങ്ങുക';

  @override
  String get meEditProfile => 'എഡിറ്റ്';

  @override
  String get meEditProfileTitle => 'പ്രൊഫൈൽ അപ്ഡേറ്റ് ചെയ്യുക';

  @override
  String get meDisplayNameLabel => 'പേര്';

  @override
  String get meSave => 'സേവ് ചെയ്യുക';

  @override
  String get meCancel => 'റദ്ദാക്കുക';

  @override
  String get meViewPublicProfile => 'വാങ്ങുന്നവർ കാണുന്നതുപോലെ കാണുക';

  @override
  String get mePhoneVerified => 'ഫോൺ';

  @override
  String get meEmailVerified => 'ഇമെയിൽ';

  @override
  String get meIdVerified => 'ഐഡി സ്ഥിരീകരിച്ചു';

  @override
  String get meProBadge => 'പ്രോ';

  @override
  String get meVerifyPhoneNudge =>
      'പരസ്യങ്ങൾ പ്രസിദ്ധീകരിക്കാൻ മൊബൈൽ നമ്പർ സ്ഥിരീകരിക്കുക';

  @override
  String get meStatActive => 'സജീവം';

  @override
  String get meStatSold => 'വിറ്റവ';

  @override
  String get meStatRating => 'റേറ്റിംഗ്';

  @override
  String get meStatAvgReply => 'മറുപടി';

  @override
  String get meStatViews => 'കാഴ്ചകൾ';

  @override
  String get meStatChats => 'ചാറ്റുകൾ';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit-ൽ $used സജീവ പരസ്യങ്ങൾ ഉപയോഗിച്ചു';
  }

  @override
  String get meQuotaFull => 'സജീവ പരിധി എത്തി — ഒന്ന് വിറ്റതായി രേഖപ്പെടുത്തുക';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP സജീവം · $pats PAT · ഇന്ന് $used/$limit';
  }

  @override
  String get meMcpDisconnected =>
      'Claude അല്ലെങ്കിൽ Gemini ബന്ധിപ്പിക്കാൻ ടാപ്പ് ചെയ്യുക';

  @override
  String mePendingActions(int count) {
    return '$count അനുമതി കാത്തിരിക്കുന്നു';
  }

  @override
  String get meTileListings => 'എന്റെ പരസ്യങ്ങൾ';

  @override
  String get meTileReferrals => 'റഫറൽ & സൗജന്യ ബൂസ്റ്റുകൾ';

  @override
  String get meTileSaved => 'സേവ് ചെയ്തവ';

  @override
  String get meTileAlerts => 'അലേർട്ടുകൾ';

  @override
  String get meTileAi => 'AI ബന്ധിപ്പിക്കുക';

  @override
  String get meTileVerification => 'സ്ഥിരീകരണം';

  @override
  String get meTileNotifications => 'അറിയിപ്പുകൾ';

  @override
  String get meTileSettings => 'ക്രമീകരണങ്ങൾ';

  @override
  String get meTileAssistant => 'AI സഹായി';

  @override
  String get meTileAgentApprovals => 'AI അനുമതികൾ';

  @override
  String get meReferralBannerTitle =>
      'സുഹൃത്തുക്കളെ ക്ഷണിക്കൂ, സൗജന്യ പരസ്യ ബൂസ്റ്റുകൾ നേടൂ';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'പ്രതിമാസ പരിധി: $monthlyLimit പരസ്യങ്ങൾ (ഓരോ സുഹൃത്തിനും +5) · $boostCredits സൗജന്യ 5-ദിവസ ബൂസ്റ്റുകൾ';
  }

  @override
  String get meMyListingsTitle => 'എന്റെ പരസ്യങ്ങൾ';

  @override
  String get meNewListing => 'പുതിയ പരസ്യം';

  @override
  String get meRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get meLoadError => 'പരസ്യങ്ങൾ ലോഡ് ചെയ്യാനായില്ല';

  @override
  String get meActionFailed => 'പ്രവർത്തനം പൂർത്തിയാക്കാനായില്ല';

  @override
  String get meStatusActive => 'സജീവം';

  @override
  String get meStatusDraft => 'ഡ്രാഫ്റ്റ്';

  @override
  String get meStatusPendingReview => 'പരിശോധനയിൽ';

  @override
  String get meStatusPaused => 'താൽക്കാലികമായി നിർത്തി';

  @override
  String get meStatusReserved => 'റിസർവ് ചെയ്തു';

  @override
  String get meStatusSold => 'വിറ്റു';

  @override
  String get meStatusExpired => 'കാലഹരണപ്പെട്ടു';

  @override
  String get meStatusRemoved => 'നീക്കം ചെയ്തു';

  @override
  String get meStatusRejected => 'നിരസിച്ചു';

  @override
  String get meStatusUnknown => 'അറിയാത്തത്';

  @override
  String get meEmptyActive => 'സജീവ പരസ്യങ്ങളൊന്നുമില്ല';

  @override
  String get meEmptyDraft => 'ഡ്രാഫ്റ്റുകളൊന്നുമില്ല';

  @override
  String get meEmptyPendingReview => 'പരിശോധനയിലുള്ളവയൊന്നുമില്ല';

  @override
  String get meEmptyPaused => 'നിർത്തിവെച്ചവയൊന്നുമില്ല';

  @override
  String get meEmptyReserved => 'റിസർവ് ചെയ്തവയൊന്നുമില്ല';

  @override
  String get meEmptySold => 'വിറ്റ ഇനങ്ങൾ ഇവിടെ കാണാം';

  @override
  String get meEmptyExpired => 'കാലഹരണപ്പെട്ടവയൊന്നുമില്ല';

  @override
  String get meEmptyDefault => 'പരസ്യങ്ങളൊന്നുമില്ല';

  @override
  String meExpiresInDays(int days) {
    return '$days ദിവസത്തിനുള്ളിൽ കാലഹരണപ്പെടും';
  }

  @override
  String get meActionEdit => 'എഡിറ്റ്';

  @override
  String get meActionPublish => 'പ്രസിദ്ധീകരിക്കുക';

  @override
  String get meActionPause => 'നിർത്തുക';

  @override
  String get meActionResume => 'തുടരുക';

  @override
  String get meActionReserve => 'റിസർവ് ചെയ്യുക';

  @override
  String get meActionMarkSold => 'വിറ്റതായി രേഖപ്പെടുത്തുക';

  @override
  String get meActionRenew => 'പുതുക്കുക';

  @override
  String get meActionRelist => 'വീണ്ടും ലിസ്റ്റ് ചെയ്യുക';

  @override
  String get meActionReleaseReservation => 'റിസർവേഷൻ ഒഴിവാക്കുക';

  @override
  String get meActionDuplicate => 'പകർപ്പെടുക്കുക';

  @override
  String get meActionDelete => 'ഇല്ലാതാക്കുക';

  @override
  String get meActionBoost => 'ബൂസ്റ്റ്';

  @override
  String get meMarkSoldTitle => 'വിറ്റതായി രേഖപ്പെടുത്തുക';

  @override
  String get meSoldOutsideOption => 'Sell-Ox-ന് പുറത്ത് വിറ്റു';

  @override
  String get meSoldPriceLabel => 'വിറ്റ വില (₹, നിർബന്ധമല്ല)';

  @override
  String get meConfirmMarkSold => 'സ്ഥിരീകരിക്കുക';

  @override
  String get meDeleteTitle => 'പരസ്യം ഇല്ലാതാക്കണോ?';

  @override
  String get meDeleteMessage => 'ഇത് വാങ്ങുന്നവർക്ക് കാണാൻ കഴിയില്ല.';

  @override
  String get meBatchDraftsButton => 'ബാച്ച് ഡ്രാഫ്റ്റുകൾ';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title ഇപ്പോൾ $days ദിവസത്തേക്ക് സൗജന്യമായി Promoted ആയി!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'പണമടച്ച ബൂസ്റ്റുകൾ ഉടൻ വരുന്നു — തൽക്കാലം സൗജന്യ റഫറൽ ബൂസ്റ്റ് ഉപയോഗിക്കൂ.';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count ഡ്രാഫ്റ്റുകൾ ക്യൂവിലേക്ക് ചേർത്തു';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'റഫറൽ കോഡ് $code പകർത്തി!';
  }

  @override
  String get meReferralCodeInvalid =>
      'സാധുവായ റഫറൽ കോഡ് നൽകുക (ഉദാ. SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'റഫറൽ കോഡ് വിജയകരമായി ചേർത്തു!';

  @override
  String get meReferralCodeApplyError => 'റഫറൽ കോഡ് ചേർക്കാനായില്ല';

  @override
  String get meReferralLoadError => 'റഫറൽ വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല';

  @override
  String get meReferralMilestonesTitle => '3-ഘട്ട റഫറൽ നേട്ടങ്ങൾ';

  @override
  String get meReferralRecentTitle => 'അടുത്തിടെ ചേർന്ന സുഹൃത്തുക്കൾ';

  @override
  String get meReferralHeroTitle =>
      'സുഹൃത്തുക്കളെ ക്ഷണിക്കൂ, സൗജന്യ ബൂസ്റ്റുകൾ നേടൂ';

  @override
  String get meReferralHeroSubtitle =>
      'സുഹൃത്തുക്കൾ ഫോൺ നമ്പർ സ്ഥിരീകരിച്ച് Sell-Ox-ൽ ചേരുമ്പോൾ നിങ്ങൾക്ക് മാസം 60 പരസ്യങ്ങൾ വരെയും 5 സൗജന്യ 5-ദിവസത്തെ Promoted ബൂസ്റ്റുകളും ലഭിക്കും!';

  @override
  String get meReferralYourCodeLabel => 'നിങ്ങളുടെ റഫറൽ കോഡ്';

  @override
  String get meReferralCopyCode => 'കോഡ് പകർത്തുക';

  @override
  String get meReferralShareInviteLink => 'ക്ഷണ ലിങ്ക് പങ്കിടുക';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp വഴി പങ്കിടുക';

  @override
  String get meReferralLiveRewardsTitle => 'നിങ്ങളുടെ റിവാർഡ് സംഗ്രഹം';

  @override
  String get meReferralMonthlyAdLimitLabel => 'പ്രതിമാസ പരസ്യ പരിധി';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / മാസം';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '+$bonus/മാസം ബോണസ് $expiry വരെ സജീവം';
  }

  @override
  String get meReferralBaseLimitSubtitle => '5 പരസ്യങ്ങൾ / മാസം + സുഹൃത്തിന് 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'സൗജന്യ $days-ദിവസ ബൂസ്റ്റുകൾ';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count ലഭ്യമാണ്';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return 'ആകെ നേടിയത്: $total';
  }

  @override
  String get meReferralVerifiedLabel => 'സ്ഥിരീകരിച്ച റഫറലുകൾ';

  @override
  String meReferralJoinedCount(int count) {
    return '$count ചേർന്നു';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count ഫോൺ സ്ഥിരീകരണം ബാക്കി';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'ഫോൺ സ്ഥിരീകരിച്ച സുഹൃത്തുക്കൾ';

  @override
  String get meReferralClaimTitle => 'സുഹൃത്തിന്റെ റഫറൽ കോഡ് ഉണ്ടോ?';

  @override
  String get meReferralClaimSubtitle =>
      'നിങ്ങളെ ക്ഷണിച്ച സുഹൃത്തിന്റെ SX-XXXXXX കോഡ് ഇവിടെ നൽകുക.';

  @override
  String get meReferralCodeFieldLabel => 'റഫറൽ കോഡ്';

  @override
  String get meReferralApplyCode => 'കോഡ് പ്രയോഗിക്കുക';

  @override
  String meReferralReferredWith(String code) {
    return 'റഫറൽ കോഡ് ഉപയോഗിച്ചു: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'അൺലോക്ക് ചെയ്തു ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'പുരോഗതിയിൽ ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'ലോക്ക് ചെയ്തിരിക്കുന്നു';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'ഘട്ടം $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return 'കാലാവധി: $expiry വരെ';
  }

  @override
  String get meReferralStatusVerified => 'സ്ഥിരീകരിച്ചു';

  @override
  String get meReferralStatusPendingPhone => 'ഫോൺ ബാക്കി';

  @override
  String get meBoostPlan3d => '3 ദിവസത്തെ ബൂസ്റ്റ്';

  @override
  String get meBoostPlan7d => '7 ദിവസത്തെ ബൂസ്റ്റ്';

  @override
  String get meBoostPlanTop7d => 'ടോപ്പ് സ്ലോട്ട് (7 ദിവസം)';

  @override
  String get meComingSoon => 'ഉടൻ വരുന്നു';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'ഓരോ പേജിലും പരമാവധി <= $maxPerPage പ്രമോട്ട് ചെയ്ത ലിസ്റ്റിംഗുകൾ മാത്രം.';
  }

  @override
  String get mePromoted => 'പ്രമോട്ട്';

  @override
  String get meBoostListing => 'ലിസ്റ്റിംഗ് ബൂസ്റ്റ് ചെയ്യുക';

  @override
  String get mePaidBoostCheckoutComingSoon => 'പണമടച്ച ബൂസ്റ്റ് · ഉടൻ വരുന്നു';

  @override
  String mePriceDropTitle(String amount) {
    return 'വില $amount കുറച്ചാൽ കൂടുതൽ വാങ്ങുന്നവർ എത്തും';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'നിർദേശിച്ച വില: $suggested • $watchers വാച്ചർമാർക്ക് അറിയിപ്പ് ലഭിക്കും.';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'നിർദേശിച്ച വില: $suggested';
  }

  @override
  String get mePriceDropApply => 'വില അപ്ഡേറ്റ് ചെയ്യുക';

  @override
  String get mePriceDropDismiss => 'വേണ്ട';

  @override
  String meReferralBoostTitle(int days) {
    return '$days ദിവസത്തെ സൗജന്യ റഫറൽ ബൂസ്റ്റ്';
  }

  @override
  String get meReferralBoostUnlockTitle => 'സൗജന്യ പരസ്യ ബൂസ്റ്റുകൾ നേടൂ!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'സൗജന്യം · 1 ബൂസ്റ്റ് ക്രെഡിറ്റ് ഉപയോഗിക്കുന്നു · $available ബാക്കി';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'നിങ്ങളുടെ പരസ്യത്തിന് $days മുഴുവൻ ദിവസത്തേക്ക് ഗോൾഡ് Promoted ബാഡ്ജും തിരച്ചിലിൽ മുൻഗണനയും ലഭിക്കും.';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days ദിവസത്തെ സൗജന്യ ബൂസ്റ്റ് സജീവമാക്കുക';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      '3 സുഹൃത്തുക്കളെ Sell-Ox-ലേക്ക് ക്ഷണിക്കൂ — 5 ദിവസത്തെ 5 സൗജന്യ Promoted ബൂസ്റ്റുകൾ നേടൂ!';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 സുഹൃത്തുക്കൾ ചേർന്നു';
  }

  @override
  String get meReferralBoostShareNow => 'ഇപ്പോൾ ക്ഷണ ലിങ്ക് പങ്കിടുക';

  @override
  String get meReferralBoostViewMilestones => 'റഫറൽ നേട്ടങ്ങൾ കാണുക';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'പണമടച്ച ബൂസ്റ്റ് പ്ലാനുകൾ (3/7 ദിവസം)';

  @override
  String get meBatchQueueSemantics => 'ഡീലർ ബാച്ച് ഡ്രാഫ്റ്റ് ക്യൂ';

  @override
  String get meBatchQueueTitle => 'ബാച്ച് ഡ്രാഫ്റ്റ് ക്യൂ';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'ഒരു ബാച്ചിൽ പരമാവധി <= $max ഡ്രാഫ്റ്റുകൾ മാത്രമേ അനുവദിക്കൂ ($total നൽകിയിരിക്കുന്നു). തുടരാൻ $excess എണ്ണം നീക്കം ചെയ്യുക.';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count എണ്ണം തിരഞ്ഞെടുത്തു';
  }

  @override
  String get meBatchQueueClearSelection => 'എല്ലാം ഒഴിവാക്കുക';

  @override
  String get meBatchQueueSelectAll => 'എല്ലാം തിരഞ്ഞെടുക്കുക';

  @override
  String meBatchQueueMore(int count) {
    return '+$count ഡ്രാഫ്റ്റുകൾ കൂടി ക്യൂവിലുണ്ട്';
  }

  @override
  String meBatchQueueCreate(int count) {
    return 'ഡ്രാഫ്റ്റുകൾ സൃഷ്ടിക്കുക ($count)';
  }

  @override
  String get meFunnelWindow7d => '7 ദിവസം';

  @override
  String get meFunnelWindow30d => '30 ദിവസം';

  @override
  String get meFunnelWindow90d => '90 ദിവസം';

  @override
  String get meFunnelStageViews => 'കാഴ്ചകൾ (Views)';

  @override
  String get meFunnelStageSaves => 'സേവുകൾ (Saves)';

  @override
  String get meFunnelStageChats => 'ചാറ്റുകൾ (Chats)';

  @override
  String get meFunnelStageOffers => 'ഓഫറുകൾ (Offers)';

  @override
  String get meFunnelStageDeals => 'ഡീലുകൾ (Deals)';

  @override
  String get meFunnelSemantics => 'സെല്ലർ ഫണൽ അനലിറ്റിക്സ്';

  @override
  String get meFunnelTitle => 'സെല്ലർ ഫണൽ അനലിറ്റിക്സ്';

  @override
  String get notifTitle => 'അറിയിപ്പുകൾ';

  @override
  String get notifMarkAllRead => 'എല്ലാം വായിച്ചതായി അടയാളപ്പെടുത്തുക';

  @override
  String get notifFilterAll => 'എല്ലാം';

  @override
  String get notifFilterUnread => 'വായിക്കാത്തവ';

  @override
  String get notifEmptyTitle => 'പുതിയ അറിയിപ്പുകളൊന്നുമില്ല!';

  @override
  String get notifEmptySubtitle =>
      'സേവ് ചെയ്ത തിരയലുകളും ചാറ്റുകളും ഓഫറുകളും ഇവിടെ കാണാം.';

  @override
  String get notifLoadError => 'അറിയിപ്പുകൾ ലോഡ് ചെയ്യാനായില്ല';

  @override
  String get notifMarkAllError => 'അറിയിപ്പുകൾ അപ്‌ഡേറ്റ് ചെയ്യാനായില്ല';

  @override
  String get notifRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get notifActionOpenChat => 'ചാറ്റ് തുറക്കുക';

  @override
  String get notifActionViewOffer => 'ഓഫർ കാണുക';

  @override
  String get notifActionViewVisit => 'സന്ദർശനം കാണുക';

  @override
  String get notifActionReviewAction => 'നടപടി പരിശോധിക്കുക';

  @override
  String get notifActionViewListing => 'ലിസ്റ്റിംഗ് കാണുക';

  @override
  String get notifActionViewAlerts => 'അലേർട്ടുകൾ കാണുക';

  @override
  String get notifActionViewReview => 'റിവ്യൂ കാണുക';

  @override
  String get notifActionSecuritySettings => 'സുരക്ഷാ ക്രമീകരണങ്ങൾ';

  @override
  String get notifActionViewDetails => 'വിശദാംശങ്ങൾ കാണുക';

  @override
  String savedTitle(int count) {
    return 'സേവ് ചെയ്തവ ($count)';
  }

  @override
  String get savedCompareToggle => 'താരതമ്യം';

  @override
  String get savedAlertsTooltip => 'അലേർട്ടുകൾ';

  @override
  String get savedToggleLayoutTooltip => 'ലേഔട്ട് മാറ്റുക';

  @override
  String get savedCompareBanner =>
      'താരതമ്യം ചെയ്യാൻ 2–4 പരസ്യങ്ങൾ തിരഞ്ഞെടുക്കുക';

  @override
  String savedCompareCta(int count) {
    return 'താരതമ്യം ($count)';
  }

  @override
  String get savedCompareMaxToast =>
      'പരമാവധി 4 പരസ്യങ്ങൾ മാത്രമേ താരതമ്യം ചെയ്യാനാകൂ';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'സേവ് ചെയ്തതിന് ശേഷം -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'മുമ്പ് $formatted';
  }

  @override
  String get savedStatusSold => 'വിറ്റു';

  @override
  String get savedStatusExpired => 'കാലഹരണപ്പെട്ടു';

  @override
  String get savedStatusRemoved => 'ലഭ്യമല്ല';

  @override
  String get savedFindSimilar => 'സമാനമായവ കാണുക';

  @override
  String get savedRemove => 'നീക്കം ചെയ്യുക';

  @override
  String get savedRemovedToast => 'സേവ് ചെയ്തവയിൽ നിന്ന് നീക്കം ചെയ്തു';

  @override
  String get savedUndo => 'പഴയപടിയാക്കുക';

  @override
  String get savedUnwatchError => 'നീക്കം ചെയ്യാനായില്ല';

  @override
  String get savedEmptyTitle => 'സേവ് ചെയ്ത പരസ്യങ്ങളൊന്നുമില്ല';

  @override
  String get savedEmptySubtitle =>
      'വിലക്കുറവ് അറിയാൻ ഏതെങ്കിലും പരസ്യത്തിലെ ഹാർട്ട് ടാപ്പ് ചെയ്യുക.';

  @override
  String get savedExploreNearby => 'അടുത്തുള്ളവ കാണുക';

  @override
  String get savedLoadError => 'സേവ് ചെയ്തവ ലോഡ് ചെയ്യാനായില്ല';

  @override
  String get savedRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'വില കുറഞ്ഞു: $amount ($pct%), മുമ്പ് $original';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'പ്രദേശം ($count പോയിന്റ്)';
  }

  @override
  String get savedCustomArea => 'തിരഞ്ഞെടുത്ത പ്രദേശം';

  @override
  String get searchHint => 'കൊച്ചി 5 സെന്റ്, Activa 55k...';

  @override
  String get searchRecentSearches => 'സമീപകാല തിരയലുകൾ';

  @override
  String get searchClearAll => 'എല്ലാം മായ്ക്കുക';

  @override
  String get searchNearbyLocalities => 'സമീപ സ്ഥലങ്ങൾ';

  @override
  String get searchTryExamples => 'മംഗ്ലീഷ് / മലയാളം ഉദാഹരണങ്ങൾ';

  @override
  String get searchViewOnMap => 'മാപ്പിൽ കാണുക';

  @override
  String get searchOpenInBrowse => 'ലിസ്റ്റിൽ കാണുക';

  @override
  String get searchParsedFiltersLabel => 'തിരിച്ചറിഞ്ഞ ഫിൽട്ടറുകൾ';

  @override
  String get searchParseFallbackNotice =>
      'സ്മാർട്ട് തിരയൽ താൽക്കാലികമായി ലഭ്യമല്ല — നേരിട്ട് തിരയുന്നു';

  @override
  String get searchEditPriceTitle => 'പരമാവധി വില മാറ്റുക';

  @override
  String get searchApply => 'പ്രയോഗിക്കുക';

  @override
  String get searchRemoveLimit => 'പരിധി ഒഴിവാക്കുക';

  @override
  String get searchCancel => 'റദ്ദാക്കുക';

  @override
  String get searchNoResultsTitle => 'ഫലങ്ങളൊന്നും കണ്ടെത്താനായില്ല';

  @override
  String get searchNoResultsSubtitle =>
      'മറ്റൊരു വാക്ക് അല്ലെങ്കിൽ ഫിൽട്ടർ ഒഴിവാക്കി ശ്രമിക്കുക.';

  @override
  String get searchErrorLoading => 'തിരയൽ ഫലങ്ങൾ ലോഡ് ചെയ്യാനായില്ല';

  @override
  String get searchRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String searchResultsCount(int count) {
    return '$count ഫലങ്ങൾ';
  }

  @override
  String get searchAreaSuggestion1 => 'കൊച്ചി';

  @override
  String get searchAreaSuggestion2 => 'ബെംഗളൂരു';

  @override
  String get searchAreaSuggestion3 => 'മുംബൈ';

  @override
  String get searchAreaSuggestion4 => 'ഹൈദരാബാദ്';

  @override
  String get searchAreaSuggestion5 => 'ഡൽഹി';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'ശബ്ദ തിരയൽ ($localeTag)';
  }

  @override
  String get searchVoiceHint => 'കീബോർഡ് മൈക്ക് ഉപയോഗിച്ച് സംസാരിക്കുക...';

  @override
  String get searchVoiceSample1 => 'കൊച്ചി സ്കൂട്ടർ';

  @override
  String get searchVoiceSample2 => 'വാഷിംഗ് മെഷീൻ';

  @override
  String get searchVoiceSample3 => '10 സെന്റ് സ്ഥലം';

  @override
  String get searchActionLabel => 'തിരയുക';

  @override
  String get searchPhotoSearchChip => 'ഫോട്ടോ തിരയൽ';

  @override
  String get searchVisualAppBarTitle => 'ചിത്രം ഉപയോഗിച്ച് തിരയുക';

  @override
  String get searchVisualOfflineBanner =>
      'ഓഫ്‌ലൈൻ ആണ് — കണക്ഷൻ വരുമ്പോൾ വീണ്ടും ശ്രമിക്കുക.';

  @override
  String get searchVisualTakePhoto => 'ക്യാമറ ഉപയോഗിക്കുക';

  @override
  String get searchVisualFromGallery => 'ഗാലറിയിൽ നിന്ന്';

  @override
  String get searchVisualTrySamples => 'സാമ്പിൾ വിഷ്വൽ തിരയലുകൾ പരീക്ഷിക്കുക';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'സമാനമായ പരസ്യങ്ങൾ ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% സാമ്യം';
  }

  @override
  String get searchVisualEmptyTitle => 'സമാനമായ പരസ്യങ്ങളൊന്നും കണ്ടെത്തിയില്ല';

  @override
  String get searchVisualEmptySubtitle =>
      'മറ്റൊരു ഫോട്ടോ തിരഞ്ഞെടുക്കുകയോ ടെക്സ്റ്റ് തിരയൽ ഉപയോഗിക്കുകയോ ചെയ്യുക.';

  @override
  String get searchVisualBrowseNearby => 'പരസ്യങ്ങൾ കാണുക';

  @override
  String get searchPhotoCardTitle => 'ചിത്രം ഉപയോഗിച്ച് തിരയുക';

  @override
  String get searchPhotoIdleSubtitle =>
      'സമാനമായ സാധനങ്ങൾ കണ്ടെത്താൻ ഒരു ഫോട്ടോ തിരഞ്ഞെടുക്കുക';

  @override
  String get searchPhotoPickingSubtitle => 'ഫോട്ടോ തിരഞ്ഞെടുക്കുന്നു...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'ചിത്രം വിശകലനം ചെയ്യുന്നു...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'കണ്ടെത്തിയ വിഭാഗം: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'ചിത്രം തയ്യാർ';

  @override
  String get searchPhotoErrorSubtitle =>
      'ചിത്രം പരിശോധിക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക.';

  @override
  String get searchPhotoClearTooltip => 'മായ്ക്കുക';

  @override
  String get searchPhotoChooseButton => 'ഫോട്ടോ തിരഞ്ഞെടുക്കുക';

  @override
  String get searchVoiceListening => 'ശബ്ദം കേൾക്കുന്നു';

  @override
  String get searchVoiceSwitchLanguage => 'ഭാഷ മാറ്റുക';

  @override
  String get sellTitle => 'പരസ്യം നൽകുക';

  @override
  String sellEditTitle(String code) {
    return 'തിരുത്തുക $code';
  }

  @override
  String get sellStepPhotos => 'ഫോട്ടോകൾ';

  @override
  String get sellStepSpecs => 'വിവരങ്ങൾ';

  @override
  String get sellStepLocation => 'സ്ഥലം';

  @override
  String get sellStepPrice => 'വില';

  @override
  String get sellStepReview => 'പരിശോധന';

  @override
  String get sellPhoneGateTitle => 'ഫോൺ നമ്പർ സ്ഥിരീകരിക്കുക';

  @override
  String get sellPhoneGateSubtitle =>
      'സുരക്ഷിത വിൽപ്പനയ്ക്ക് പരസ്യം പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പ് ഫോൺ OTP സ്ഥിരീകരണം ആവശ്യമാണ്.';

  @override
  String get sellVerifyNow => 'ഇപ്പോൾ സ്ഥിരീകരിക്കുക';

  @override
  String get sellPickModeTitle => 'വിഭാഗം തിരഞ്ഞെടുക്കുക';

  @override
  String get sellPickCategoryTitle => 'ഉപവിഭാഗം തിരഞ്ഞെടുക്കുക';

  @override
  String get sellAddFromCamera => 'ക്യാമറ';

  @override
  String get sellAddFromGallery => 'ഗാലറി';

  @override
  String get sellCoverBadge => 'കവർ';

  @override
  String get sellInAppBadge => 'ആപ്പ് ക്യാമറ';

  @override
  String get sellProcessingBadge => 'പ്രോസസ്സിംഗ്...';

  @override
  String get sellFailedBadge => 'പരാജയപ്പെട്ടു';

  @override
  String get sellWaitingForCategory => 'വിഭാഗം തിരഞ്ഞെടുത്താൽ അപ്‌ലോഡ് ചെയ്യും';

  @override
  String get sellWaitingToUpload => 'അപ്‌ലോഡിനായി കാത്തിരിക്കുന്നു';

  @override
  String get sellRetryUpload => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get sellPhotosInProgress =>
      'ഫോട്ടോകൾ തയ്യാറാകുന്നു. തയ്യാറായാൽ പ്രസിദ്ധീകരിക്കാം.';

  @override
  String get sellPhotoHint =>
      'കുറഞ്ഞത് 1 ഫോട്ടോ ചേർക്കുക (പരമാവധി 15). ക്രമം മാറ്റാൻ വലിച്ചിടുക.';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'സജീവമായ പരസ്യത്തിലെ അവസാന ഫോട്ടോ നീക്കം ചെയ്യാനാവില്ല.';

  @override
  String get sellListingTypeLabel => 'പരസ്യത്തിന്റെ തരം';

  @override
  String get sellTypeSale => 'വിൽപ്പന';

  @override
  String get sellTypeRent => 'വാടക';

  @override
  String get sellTypeGiveaway => 'സൗജന്യം';

  @override
  String get sellConditionLabel => 'നിലവാരം';

  @override
  String get sellTitleLabel => 'തലക്കെട്ട് *';

  @override
  String get sellTitleHint => 'ഉദാ: Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'വിവരണം';

  @override
  String get sellDescriptionHint =>
      'പ്രധാന സവിശേഷതകൾ, പഴക്കം, കേടുപാടുകൾ എന്നിവ എഴുതുക.';

  @override
  String get sellLocalitySearchHint =>
      'സ്ഥലം തിരയുക (ഉദാ: തൃശ്ശൂർ, കൊച്ചി, ബെംഗളൂരു)';

  @override
  String get sellUseGps => 'GPS ഉപയോഗിക്കുക';

  @override
  String get sellOutsideServiceArea =>
      'Sell-Ox ഇന്ത്യയിലുടനീളം ലഭ്യമാണ്. ഇന്ത്യയ്ക്കുള്ളിലെ സാധുവായ സ്ഥാനം തിരഞ്ഞെടുക്കുക.';

  @override
  String get sellPrivacyLabel => 'ലൊക്കേഷൻ സ്വകാര്യത';

  @override
  String get sellPrecisionApproximate => 'ഏകദേശം (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'ശുപാർശ ചെയ്യുന്നത്. കൃത്യമായ പിൻ പൊതുജനങ്ങളിൽ നിന്ന് മറയ്ക്കും.';

  @override
  String get sellPrecisionExact => 'കൃത്യമായ സ്ഥലം';

  @override
  String get sellPrecisionExactWarning =>
      'മുന്നറിയിപ്പ്: കൃത്യമായ കോർഡിനേറ്റുകളും പ്ലോട്ട് അതിരും എല്ലാവർക്കും കാണാനാകും.';

  @override
  String get sellBoundaryTitle => 'പ്ലോട്ട് അതിര് വരയ്ക്കുക';

  @override
  String get sellBoundaryHint =>
      'ഭൂപടത്തിൽ മൂലകൾ ടാപ്പ് ചെയ്ത് അതിര് അടയാളപ്പെടുത്തുക (കുറഞ്ഞത് 3 പോയിന്റുകൾ).';

  @override
  String get sellBoundarySelfIntersectError =>
      'അതിര് വരകൾ പരസ്പരം മുറിച്ചുകടക്കരുത്.';

  @override
  String get sellBoundaryApproxWarning =>
      'ലൊക്കേഷൻ കൃത്യത \"കൃത്യമായ സ്ഥലം\" ആക്കിയാൽ മാത്രമേ അതിര് പൊതുവായി കാണിക്കൂ.';

  @override
  String get sellUndo => 'പഴയതുപോലെ';

  @override
  String get sellClear => 'മായ്ക്കുക';

  @override
  String get sellApplyArea => 'വിസ്തീർണ്ണം ചേർക്കുക';

  @override
  String get sellPriceLabel => 'വില (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'ഇനത്തിന്റെ വില (₹)';

  @override
  String get sellItemPriceHelper => 'ഇനത്തിന്റെ മുഴുവൻ വില';

  @override
  String get sellMonthlyRentLabel => 'മാസ വാടക (₹ / മാസം)';

  @override
  String get sellTotalPlotPriceLabel => 'മൊത്തം പ്ലോട്ട് വില (₹)';

  @override
  String get sellTotalLotPriceLabel => 'മൊത്തം ലോട്ട് വില (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'മൊത്തം വസ്തുവിന്റെ വില (₹)';

  @override
  String get sellTotalPriceSegment => 'ആകെ വില';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'ഒരു $unitTitle വില (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'പ്ലോട്ട് വിസ്തീർണ്ണം';

  @override
  String get sellLotQuantityInlineLabel => 'ലോട്ട് അളവ് / എണ്ണം';

  @override
  String get sellUnitInlineLabel => 'യൂണിറ്റ്';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'വരച്ച പ്ലോട്ട് വിസ്തീർണ്ണം ഉപയോഗിക്കുക ($centsText സെന്റ്)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'ആകെ വില കണക്കാക്കാൻ മുകളിൽ പ്ലോട്ട് വിസ്തീർണ്ണം ($unitPlural) നൽകുക.';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'ആകെ വില കണക്കാക്കാൻ മുകളിൽ അളവ് നൽകുക (2+).';

  @override
  String get sellPerUnitRateHeading => 'യൂണിറ്റ് നിരക്ക്';

  @override
  String get sellTotalListingPriceHeading => 'ആകെ വില';

  @override
  String get sellFreeGiveawayNote =>
      'സൗജന്യ പരസ്യത്തിന്റെ വില ₹0 ആയി ലോക്ക് ചെയ്തിരിക്കുന്നു.';

  @override
  String get sellMissingZeroWarning =>
      'ഈ വില ശരാശരിയേക്കാൾ വളരെ കുറവാണ്. ഒരു പൂജ്യം വിട്ടുപോയോ എന്ന് പരിശോധിക്കുക.';

  @override
  String get sellNegotiableLabel => 'വിലയിൽ മാറ്റം വരുത്താം';

  @override
  String get sellExchangeLabel => 'എക്സ്ചേഞ്ചിന് തയ്യാർ';

  @override
  String get sellReviewTitle => 'പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പ് പരിശോധിക്കുക';

  @override
  String get sellCheckPhotos => 'കുറഞ്ഞത് 1 ഫോട്ടോ';

  @override
  String get sellCheckCategory => 'വിഭാഗം തിരഞ്ഞെടുത്തു';

  @override
  String get sellCheckTitle => 'തലക്കെട്ട് (5+ അക്ഷരങ്ങൾ)';

  @override
  String get sellCheckPrice => 'സാധുവായ വില';

  @override
  String get sellCheckArea => 'സ്ഥലം തിരഞ്ഞെടുത്തു';

  @override
  String get sellCheckBoundary => 'സാധുവായ അതിര് (മുറിച്ചുകടക്കുന്നില്ല)';

  @override
  String get sellOfflineSavedHint =>
      'ഡ്രാഫ്റ്റ് ഫോണിൽ സേവ് ചെയ്തു — ഓൺലൈനിൽ സിങ്ക് ചെയ്യും.';

  @override
  String get sellConnectToPublish =>
      'പ്രസിദ്ധീകരിക്കാൻ ഇന്റർനെറ്റിലേക്ക് കണക്റ്റ് ചെയ്യുക';

  @override
  String get sellBack => 'തിരികെ';

  @override
  String get sellNext => 'അടുത്തത്';

  @override
  String get sellSaveDraft => 'ഡ്രാഫ്റ്റ് സേവ് ചെയ്യുക';

  @override
  String get sellPublish => 'പ്രസിദ്ധീകരിക്കുക';

  @override
  String get sellSaveChanges => 'മാറ്റങ്ങൾ സേവ് ചെയ്യുക';

  @override
  String get sellDiscardDraft => 'ഡ്രാഫ്റ്റ് ഉപേക്ഷിക്കുക';

  @override
  String get sellSaveAndExit => 'സേവ് ചെയ്ത് പുറത്തിറങ്ങുക';

  @override
  String get sellExitConfirmTitle => 'ഡ്രാഫ്റ്റ് സേവ് ചെയ്യണോ?';

  @override
  String get sellPublishedTitle => 'പരസ്യം സജീവമായി!';

  @override
  String get sellPendingReviewTitle => 'പരസ്യം പരിശോധനയിലാണ്';

  @override
  String get sellDone => 'പൂർത്തിയായി';

  @override
  String get sellVideoErrAlreadyAttached =>
      'ഒരു പരസ്യത്തിൽ 1 ചെറിയ വീഡിയോ മാത്രമേ ചേർക്കാനാകൂ.';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'ഈ ഫോർമാറ്റ് അനുവദനീയമല്ല. MP4, MOV, അല്ലെങ്കിൽ WebM ഉപയോഗിക്കുക.';

  @override
  String get sellVideoErrUnsupportedMime =>
      'ഈ വീഡിയോ തരം അനുവദനീയമല്ല. MP4, MOV, അല്ലെങ്കിൽ WebM ഉപയോഗിക്കുക.';

  @override
  String get sellVideoErrInvalidDuration =>
      'വീഡിയോ ദൈർഘ്യം 0 സെക്കൻഡിൽ കൂടുതലായിരിക്കണം.';

  @override
  String get sellVideoErrTooLong =>
      'വീഡിയോയ്ക്ക് 30 സെക്കൻഡ് അല്ലെങ്കിൽ അതിൽ കുറവായിരിക്കണം. വലിയ വീഡിയോകൾക്ക് YouTube ലിങ്ക് ചേർക്കുക.';

  @override
  String get sellVideoErrInvalidSize => 'വീഡിയോ ഫയൽ ശൂന്യമാണ്.';

  @override
  String get sellVideoErrRawTooLarge =>
      'വീഡിയോ ഫയൽ 200 MB-ൽ താഴെയായിരിക്കണം. വലിയ വീഡിയോകൾക്ക് YouTube ലിങ്ക് ഉപയോഗിക്കുക.';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'കംപ്രസ് ചെയ്ത വീഡിയോ 50 MB-ൽ കൂടുതലാണ്. ചെറുതാക്കുക അല്ലെങ്കിൽ YouTube ലിങ്ക് ഉപയോഗിക്കുക.';

  @override
  String get sellVideoErrPickerUnavailable =>
      'ഈ ഉപകരണത്തിൽ വീഡിയോ തിരഞ്ഞെടുക്കാനാവില്ല.';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'കേൾക്കുന്നു... നിർത്താൻ ടാപ്പ് ചെയ്യുക';

  @override
  String get sellVoiceDictate => 'ശബ്ദം വഴി വിവരണം';

  @override
  String get sellHintNoPhotosTitle => 'കുറഞ്ഞത് 1 ഫോട്ടോ ചേർക്കുക';

  @override
  String get sellHintNoPhotosBody =>
      'പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പ് വ്യക്തമായ കവർ ഫോട്ടോ ആവശ്യമാണ്.';

  @override
  String get sellHintFewPhotosTitle =>
      'വേഗത്തിലുള്ള മറുപടിക്ക് കൂടുതൽ ഫോട്ടോകൾ ചേർക്കുക';

  @override
  String get sellHintFewPhotosBody =>
      '3-ൽ കൂടുതൽ ഫോട്ടോയുള്ള പരസ്യങ്ങൾക്ക് കൂടുതൽ അന്വേഷണങ്ങൾ ലഭിക്കാറുണ്ട്.';

  @override
  String get sellHintShortDescTitle => 'വിവരണം അല്പം കൂടി വിശദമാക്കുക';

  @override
  String get sellHintShortDescBody =>
      'പഴക്കം, നിലവാരം, ഉൾപ്പെടുത്തിയ സാധനങ്ങൾ എന്നിവ ശബ്ദം വഴിയോ ടൈപ്പ് ചെയ്തോ ചേർക്കുക.';

  @override
  String get sellHintPriceMissingZeroTitle => 'വില സാധാരണയേക്കാൾ വളരെ കുറവാണ്';

  @override
  String get sellHintPriceMissingZeroBody =>
      'സമീപത്തുള്ള സമാന പരസ്യങ്ങളുമായി താരതമ്യം ചെയ്ത് പൂജ്യം വിട്ടുപോയോ എന്ന് പരിശോധിക്കുക.';

  @override
  String get sellHintPriceAboveMarketTitle =>
      'സമീപത്തുള്ള ശരാശരി വിലയേക്കാൾ കൂടുതലാണ്';

  @override
  String get sellHintPriceAboveMarketBody =>
      'വില മത്സരാധിഷ്ഠിതമാക്കുകയോ ചർച്ച ചെയ്യാവുന്നതായി അടയാളപ്പെടുത്തുകയോ ചെയ്യുക.';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'ശബ്ദം വഴി വിവരണം ($localeId)';
  }

  @override
  String get sellVoiceSheetHint => 'കീബോർഡ് മൈക്ക് ഉപയോഗിച്ച് വിവരണം പറയുക...';

  @override
  String get sellVoiceSheetAppend => 'വിവരണത്തിൽ ചേർക്കുക';

  @override
  String get sellGpsUnavailable =>
      'GPS സ്ഥാനം ലഭ്യമായില്ല — ഫോണിലെ ലൊക്കേഷൻ അനുമതി പരിശോധിക്കുക.';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'ഇത് $currentLabel അല്ല, $suggestedLabel വിഭാഗത്തിലാണെന്ന് തോന്നുന്നു.';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel-ലേക്ക് മാറുക';
  }

  @override
  String get sellModeConflictKeep => 'വേണ്ട';

  @override
  String get sellEnglishOnlyMessage =>
      'ലിസ്റ്റിംഗ് വിവരങ്ങൾ ഇംഗ്ലീഷിൽ എഴുതുക. വാങ്ങുന്നവർക്ക് അവരുടെ ഭാഷാ ക്രമീകരണത്തിൽ കാണാം.';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'ഓട്ടോ കണക്കുകൂട്ടൽ: $formatted sq.ft';
  }

  @override
  String get sellPrivacyShiftTitle =>
      'സ്വകാര്യതയ്ക്കായി ലൊക്കേഷൻ മാറ്റുക (3 കി.മീ വരെ)';

  @override
  String get sellPrivacyShiftBody =>
      'വീടിന്റെ കൃത്യമായ വിലാസം മറയ്ക്കാൻ അടുത്തുള്ള പൊതു സ്ഥലത്തേക്ക് (3 കി.മീ വരെ) പിൻ മാറ്റാം.';

  @override
  String get sellPrivacyRadiusStandard => 'സാധാരണം (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 കി.മീ വരെ';

  @override
  String get sellPrivacyRadius3Km => '3 കി.മീ വരെ';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'പരമാവധി പരിധി: $maxKm കി.മീ · നിലവിലെ മാറ്റം: $offsetKm കി.മീ';
  }

  @override
  String get sellAiDraftTitle => 'AI ഫോട്ടോ ഡ്രാഫ്റ്റ്';

  @override
  String get sellAiDraftCta => 'AI ഉപയോഗിച്ച് പൂരിപ്പിക്കുക';

  @override
  String get sellAiDraftApplyAll => 'എല്ലാം ചേർക്കുക';

  @override
  String get sellAiDraftPromptLabel => 'കൂടുതൽ വിവരങ്ങൾ നൽകുക (ഐച്ഛികം)';

  @override
  String get sellAiDraftPromptHint =>
      'ഉദാ: 10 സെന്റ് പ്ലോട്ട് 2 ലക്ഷം/സെന്റ് · iPhone 14 Pro Max 256GB ₹35000';

  @override
  String get sellAiDraftIdleBody =>
      'ഫോട്ടോകളിൽ നിന്നും നിങ്ങളുടെ കുറിപ്പിൽ നിന്നും വിഭാഗം, തലക്കെട്ട്, വിവരണം, വില, സ്പെക്സ് എന്നിവ AI പൂരിപ്പിക്കും.';

  @override
  String get sellAiDraftSubmitting => 'ഫോട്ടോകൾ വിശകലനം ചെയ്യുന്നു...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'നിർദ്ദേശങ്ങൾ തയ്യാറാക്കുന്നു... ($attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'സ്വയം എഴുതി തുടരുക';

  @override
  String get sellAiDraftContinueManuallyShort => 'സ്വയം പൂരിപ്പിക്കുക';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'ഈ പരസ്യത്തിന്റെ വിഭാഗം മാറ്റാനാകില്ല. $suggestedLabel-ൽ പുതിയ പരസ്യം സൃഷ്ടിക്കുക.';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return 'ഇത് $currentLabel അല്ല, $suggestedLabel ആണെന്ന് തോന്നുന്നു. മാറാൻ \"എല്ലാം ചേർക്കുക\" അമർത്തുക.';
  }

  @override
  String get sellAiDraftRegenerate => 'വീണ്ടും തയ്യാറാക്കുക';

  @override
  String get sellAiDraftTimeout =>
      'AI സമയം കഴിഞ്ഞു. നിങ്ങൾക്ക് വിവരങ്ങൾ സ്വയം പൂരിപ്പിക്കാം.';

  @override
  String get sellAiDraftFailed =>
      'AI ഇപ്പോൾ ലഭ്യമല്ല. ദയവായി സ്വയം പൂരിപ്പിക്കുക.';

  @override
  String get sellAiDraftRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get sellHintsBannerTitle =>
      'പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പുള്ള നിർദ്ദേശങ്ങൾ';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents സെന്റ് · $sqft ച.അടി';
  }

  @override
  String get sellBoundaryFitPlot => 'അതിരിലേക്ക്';

  @override
  String get sellVideoExternalUrlInvalid =>
      'ശരിയായ YouTube, Instagram Reel, അല്ലെങ്കിൽ Facebook വീഡിയോ ലിങ്ക് നൽകുക';

  @override
  String get sellVideoTitle => 'ചെറിയ വീഡിയോ (ഐച്ഛികം)';

  @override
  String get sellVideoSubtitle =>
      '<= 30 സെക്കൻഡ് · ഓട്ടോ കംപ്രസ് <= 30 MB (പരമാവധി 50 MB)';

  @override
  String get sellVideoCancel => 'റദ്ദാക്കുക';

  @override
  String get sellVideoAttach => 'ചേർക്കുക';

  @override
  String get sellVideoRemoveTooltip => 'വീഡിയോ നീക്കം ചെയ്യുക';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'വീഡിയോ ഒപ്റ്റിമൈസ് ചെയ്യുന്നു… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'അല്ലെങ്കിൽ YouTube / Instagram / Facebook ലിങ്ക്';

  @override
  String get sellVideoExternalUrlHelper =>
      'ഏത് ദൈർഘ്യമുള്ള വീഡിയോയും അനുവദനീയം (ഐച്ഛികം)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel മുതൽ അംഗം';
  }

  @override
  String get sellerActiveTab => 'സജീവ പരസ്യങ്ങൾ';

  @override
  String get sellerSoldTab => 'വിറ്റവ';

  @override
  String get sellerSoldCountLabel => 'വിറ്റവ';

  @override
  String get sellerRatingLabel => 'റേറ്റിംഗ്';

  @override
  String get sellerReportSeller => 'റിപ്പോർട്ട് ചെയ്യുക';

  @override
  String get sellerBlockSeller => 'ബ്ലോക്ക് ചെയ്യുക';

  @override
  String get sellerUnblockSeller => 'അൺബ്ലോക്ക് ചെയ്യുക';

  @override
  String get sellerBlockedBanner =>
      'ഈ വിൽപ്പനക്കാരനെ നിങ്ങൾ ബ്ലോക്ക് ചെയ്തിരിക്കുന്നു.';

  @override
  String get sellerReportSubmitted => 'റിപ്പോർട്ട് സമർപ്പിച്ചു';

  @override
  String get sellerUnavailableTitle => 'ഈ പ്രൊഫൈൽ ലഭ്യമല്ല';

  @override
  String get sellerNoActiveListings =>
      'ഈ വിൽപ്പനക്കാരന് ഇപ്പോൾ സജീവ പരസ്യങ്ങളൊന്നുമില്ല.';

  @override
  String get sellerNoSoldListings => 'വിറ്റ പരസ്യങ്ങളൊന്നുമില്ല.';

  @override
  String get sellerLoadMore => 'കൂടുതൽ കാണുക';

  @override
  String get sellerRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get sellerCancel => 'റദ്ദാക്കുക';

  @override
  String get sellerConfirm => 'സ്ഥിരീകരിക്കുക';

  @override
  String get sellerBlockConfirmBody =>
      'ഇവരുടെ പരസ്യങ്ങൾ നിങ്ങൾക്ക് കാണാൻ കഴിയില്ല.';

  @override
  String get sellerPhoneVerified => 'ഫോൺ സ്ഥിരീകരിച്ചു';

  @override
  String get sellerEmailVerified => 'ഇമെയിൽ സ്ഥിരീകരിച്ചു';

  @override
  String get sellerIdVerified => 'ID സ്ഥിരീകരിച്ചു';

  @override
  String get sellerRepliesWhenAvailable => 'വേഗത്തിൽ മറുപടി നൽകും';

  @override
  String get sellerRepliesIn30Min => 'സാധാരണ 30 മിനിറ്റിൽ മറുപടി';

  @override
  String get sellerRepliesWithin2Hrs => 'സാധാരണ 2 മണിക്കൂറിനുള്ളിൽ';

  @override
  String get sellerRepliesWithinDay => 'സാധാരണ ഒരു ദിവസത്തിനുള്ളിൽ';

  @override
  String get sellerDealerGstVerified => 'വേരിഫൈഡ് ഡീലർ (GST)';

  @override
  String get sellerReviewsTab => 'റിവ്യൂകൾ';

  @override
  String get sellerReviewsUnavailable => 'റിവ്യൂകൾ ലഭ്യമല്ല';

  @override
  String get sellerNoVerifiedDealReviews =>
      'ഇതുവരെ വെരിഫൈഡ് ഡീൽ റിവ്യൂകൾ ഇല്ല.';

  @override
  String get sellerReviewTagPunctual => 'സമയനിഷ്ഠ';

  @override
  String get sellerReviewTagFairPrice => 'ന്യായമായ വില';

  @override
  String get sellerReviewTagItemAsDescribed => 'വിവരിച്ചതുപോലെ';

  @override
  String get sellerReviewTagResponsive => 'വേഗത്തിലുള്ള മറുപടി';

  @override
  String get sellerReviewTagPolite => 'മാന്യമായ പെരുമാറ്റം';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14 ദിവസത്തിനുള്ളിൽ സമർപ്പിക്കാം • 48 മണിക്കൂറിനുള്ളിൽ 1 തവണ തിരുത്താം';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName എന്നയാൾക്ക് റിവ്യൂ നൽകുക';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName — ഡീൽ റിവ്യൂ';
  }

  @override
  String get sellerReviewCommentHint => 'അനുഭവം പങ്കിടുക (ഐച്ഛികം)';

  @override
  String get sellerReviewWindowClosed => '14 ദിവസത്തെ റിവ്യൂ സമയം അവസാനിച്ചു.';

  @override
  String get sellerReviewSaveSingleEdit => 'റിവ്യൂ അപ്ഡേറ്റ് ചെയ്യുക';

  @override
  String get sellerReviewSubmitVerified => 'റിവ്യൂ സമർപ്പിക്കുക';

  @override
  String get sellerReviewEditedBadge => 'തിരുത്തിയത് (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48h ഒറ്റത്തവണ തിരുത്തൽ ലഭ്യം';

  @override
  String get sellerReviewVerifiedWindowBadge => '14d വെരിഫൈഡ് ഡീൽ';

  @override
  String get sellerReviewVerifiedDealBadge => 'വെരിഫൈഡ് ഡീൽ';

  @override
  String get sellerReviewEditOnceButton => 'തിരുത്തുക (48h)';

  @override
  String get settingsAppBarTitle => 'ക്രമീകരണങ്ങൾ';

  @override
  String get settingsSectionLanguage => 'ഭാഷയും പ്രദേശവും';

  @override
  String get settingsSectionAppearance => 'രൂപകൽപ്പനയും ഡാറ്റയും';

  @override
  String get settingsThemeTitle => 'തീം';

  @override
  String get settingsThemeSystem => 'സിസ്റ്റം';

  @override
  String get settingsThemeLight => 'ലൈറ്റ്';

  @override
  String get settingsThemeDark => 'ഡാർക്ക്';

  @override
  String get settingsNightMapTitle => 'നൈറ്റ് മാപ്പ് മോഡ്';

  @override
  String get settingsNightMapAuto => 'ഓട്ടോ (6 PM–6 AM IST)';

  @override
  String get settingsNightMapDark => 'എപ്പോഴും ഡാർക്ക്';

  @override
  String get settingsNightMapMatch => 'ആപ്പ് തീം അനുസരിച്ച്';

  @override
  String get settingsLowDataTitle => 'ലോ-ഡാറ്റ മോഡ്';

  @override
  String get settingsLowDataSubtitle =>
      '320px ചെറിയ ചിത്രങ്ങൾ മാത്രം ഉപയോഗിക്കുക';

  @override
  String get settingsSectionPrivacy => 'സ്വകാര്യതയും സുരക്ഷയും';

  @override
  String get settingsLocationPrecisionTitle => 'ഡിഫോൾട്ട് ലൊക്കേഷൻ കൃത്യത';

  @override
  String get settingsPrecisionApprox => 'ഏകദേശം (250–600m · ശുപാർശ)';

  @override
  String get settingsPrecisionExact => 'കൃത്യമായ സ്ഥലം';

  @override
  String get settingsShowPhoneTitle => 'ഡീൽ അംഗീകരിച്ചാൽ ഫോൺ കാണിക്കുക';

  @override
  String get settingsBlockedUsersTitle => 'ബ്ലോക്ക് ചെയ്ത ഉപയോക്താക്കൾ';

  @override
  String get settingsNoBlockedUsers => 'ആരെയും ബ്ലോക്ക് ചെയ്തിട്ടില്ല.';

  @override
  String get settingsUnblock => 'അൺബ്ലോക്ക്';

  @override
  String get settingsSectionNotifications => 'നോട്ടിഫിക്കേഷനുകൾ';

  @override
  String get settingsNotifNewMatch => 'പുതിയ തിരയൽ മാച്ചുകൾ';

  @override
  String get settingsNotifPriceDrop => 'വില കുറയുമ്പോൾ';

  @override
  String get settingsNotifMessages => 'ചാറ്റ് സന്ദേശങ്ങൾ';

  @override
  String get settingsNotifOffers => 'ഓഫറുകളും സന്ദർശനങ്ങളും';

  @override
  String get settingsNotifMarketing => 'ടിപ്പുകളും അപ്‌ഡേറ്റുകളും';

  @override
  String get settingsQuietHoursTitle =>
      'നിശബ്ദ സമയം (22:00–07:00 IST · ഘട്ടം 2)';

  @override
  String get settingsSectionLegal => 'നിയമപരമായ വിവരങ്ങളും ഗ്രീവൻസും';

  @override
  String get settingsProhibitedTitle => 'നിരോധിച്ച വസ്തുക്കളുടെ നയം';

  @override
  String get settingsGrievanceTitle => 'ഗ്രീവൻസ് ഓഫീസർ (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'വിവരങ്ങൾ കാണുക';

  @override
  String get settingsSectionAccount => 'നിങ്ങളുടെ ഡാറ്റയും അക്കൗണ്ടും';

  @override
  String get settingsExportDataTitle =>
      'എന്റെ ഡാറ്റ എക്സ്പോർട്ട് ചെയ്യുക (DPDP)';

  @override
  String get settingsExportQueued =>
      'ഡാറ്റ എക്സ്പോർട്ട് അഭ്യർത്ഥിച്ചു (24 മണിക്കൂറിനുള്ളിൽ തയ്യാറാകും).';

  @override
  String get settingsExportReady => 'ഡാറ്റ എക്സ്പോർട്ട് തയ്യാറാണ്.';

  @override
  String get settingsLogoutTitle => 'ലോഗ് ഔട്ട്';

  @override
  String get settingsLogoutAllDevices =>
      'എല്ലാ ഉപകരണങ്ങളിൽ നിന്നും ലോഗ് ഔട്ട് ചെയ്യുക';

  @override
  String get settingsDeleteAccountTitle => 'അക്കൗണ്ട് ഇല്ലാതാക്കുക';

  @override
  String get settingsDeleteAccountWarning =>
      'സ്ഥിരീകരിക്കാൻ വലിയക്ഷരത്തിൽ DELETE എന്ന് ടൈപ്പ് ചെയ്യുക. ഈ പ്രക്രിയ തിരിച്ചെടുക്കാൻ കഴിയില്ല.';

  @override
  String get settingsCancel => 'റദ്ദാക്കുക';

  @override
  String get settingsConfirmDelete => 'സ്ഥിരമായി ഇല്ലാതാക്കുക';

  @override
  String get settingsActiveDealConflictTitle => 'സജീവ ഡീലുകൾ ഉണ്ട്';

  @override
  String get settingsSectionSupportAbout => 'സഹായവും വിവരങ്ങളും';

  @override
  String get settingsShareAppTitle => 'Sell-Ox പങ്കിടുക';

  @override
  String get settingsShareAppSubtitle =>
      'സുഹൃത്തുക്കൾക്ക് ആപ്പ് ശുപാർശ ചെയ്യുക';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox പങ്കിടുക';

  @override
  String get settingsShareButtonLabel => 'പങ്കിടുക';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'ഞാൻ Sell-Ox ഉപയോഗിക്കുന്നു — കേരളത്തിലെ മാപ്പ്-ഫസ്റ്റ് ലോക്കൽ മാർക്കറ്റ്പ്ലേസ്! ഇവിടെ നിന്ന് ഡൗൺലോഡ് ചെയ്യൂ: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play-യിൽ റേറ്റ് ചെയ്യുക';

  @override
  String get settingsRateAppSubtitle => 'നിങ്ങളുടെ അനുഭവം പങ്കിടൂ';

  @override
  String get settingsHelpFaqTitle => 'സഹായവും FAQ-ഉം';

  @override
  String get settingsHelpFaqSubtitle =>
      'പതിവായി ചോദിക്കുന്ന ചോദ്യങ്ങളും ഉത്തരങ്ങളും';

  @override
  String get settingsHelpFooterPrompt => 'ഇനിയും സഹായം വേണോ?';

  @override
  String get settingsHelpFooterButton =>
      'ഇനിയും സഹായം വേണോ? ഫീഡ്‌ബാക്ക് അയക്കുക';

  @override
  String get settingsHelpGrievanceLabel => 'ഗ്രീവൻസ് ഓഫീസർ';

  @override
  String get settingsSendFeedbackTitle => 'ഫീഡ്‌ബാക്ക് അയക്കുക';

  @override
  String get settingsSendFeedbackSubtitle =>
      'പിഴവുകൾ, നിർദ്ദേശങ്ങൾ, അഭിപ്രായങ്ങൾ എന്നിവ അറിയിക്കൂ';

  @override
  String get settingsFeedbackCategoryLabel => 'വിഭാഗം';

  @override
  String get settingsFeedbackCategoryBug => 'പിഴവ് (Bug)';

  @override
  String get settingsFeedbackCategoryIdea => 'നിർദ്ദേശം (Idea)';

  @override
  String get settingsFeedbackCategoryPraise => 'അഭിനന്ദനം (Praise)';

  @override
  String get settingsFeedbackCategoryOther => 'മറ്റുള്ളവ';

  @override
  String get settingsFeedbackRatingLabel => 'റേറ്റിംഗ് (ഓപ്ഷണൽ)';

  @override
  String get settingsFeedbackMessageHint =>
      'നിങ്ങളുടെ ഫീഡ്‌ബാക്ക് വിശദമായി എഴുതൂ...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'ദയവായി കുറഞ്ഞത് 3 അക്ഷരങ്ങളെങ്കിലും എഴുതുക.';

  @override
  String get settingsFeedbackSubmit => 'അയക്കുക';

  @override
  String get settingsFeedbackSuccessTitle => 'നന്ദി! ഫീഡ്‌ബാക്ക് ലഭിച്ചു.';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox മെച്ചപ്പെടുത്താൻ ഞങ്ങളുടെ ടീം ഇത് പരിശോധിക്കും.';

  @override
  String get settingsFeedbackError =>
      'ഫീഡ്‌ബാക്ക് അയക്കാനായില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.';

  @override
  String get settingsFeedbackRateButton => 'Google Play-യിൽ റേറ്റ് ചെയ്യുക';

  @override
  String get settingsFeedbackDone => 'ശരി';

  @override
  String get settingsConfirmExitTitle =>
      'പുറത്തുകടക്കുന്നതിന് മുമ്പ് സ്ഥിരീകരിക്കുക';

  @override
  String get settingsConfirmExitSubtitle =>
      'ബാക്ക് അമർത്തുമ്പോൾ സ്ഥിരീകരണ ഡയലോഗ് കാണിക്കുക';

  @override
  String get settingsAppVersionTitle => 'ആപ്പ് പതിപ്പ്';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox-ൽ നിന്ന് പുറത്തുകടക്കണോ?';

  @override
  String get settingsExitDialogBody =>
      'നിങ്ങൾക്ക് ആപ്പിൽ നിന്ന് പുറത്തുകടക്കണോ?';

  @override
  String get settingsExitDialogDontAskAgain => 'വീണ്ടും ചോദിക്കരുത്';

  @override
  String get settingsExitDialogConfirm => 'പുറത്തുകടക്കുക';

  @override
  String get settingsMoreLanguages => 'കൂടുതൽ ഭാഷകൾ';

  @override
  String get settingsFaq1Q =>
      '1. മാപ്പ് പിന്നുകളും സ്വകാര്യത ഓഫ്‌സെറ്റും എങ്ങനെയാണ് പ്രവർത്തിക്കുന്നത്?';

  @override
  String get settingsFaq1A =>
      'നിങ്ങളുടെ കൃത്യമായ വിലാസം രഹസ്യമായി സൂക്ഷിക്കാൻ ഡിഫോൾട്ടായി ഏകദേശ ലൊക്കേഷൻ (250–600m ഓഫ്‌സെറ്റ്) ഉപയോഗിക്കുന്നു. ക്രമീകരണങ്ങൾ → സ്വകാര്യതയും സുരക്ഷയും എന്നതിലോ ഓരോ പരസ്യത്തിലോ ഇത് മാറ്റാം.';

  @override
  String get settingsFaq2Q =>
      '2. AI ഫോട്ടോ ഡ്രാഫ്റ്റ് ഉപയോഗിച്ച് പരസ്യം എങ്ങനെ പോസ്റ്റ് ചെയ്യാം?';

  @override
  String get settingsFaq2A =>
      'Sell ടാബിൽ അമർത്തി ഫോട്ടോകൾ ചേർത്ത ശേഷം AI Draft തിരഞ്ഞെടുക്കുക. Sell-Ox തലക്കെട്ട്, വിഭാഗം, വിവരണം, ഏകദേശ വില എന്നിവ നിർദ്ദേശിക്കും; പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പ് നിങ്ങൾക്ക് അവ മാറ്റാം.';

  @override
  String get settingsFaq3Q =>
      '3. ചാറ്റ് ചെയ്യാനും ഓഫർ നൽകാനും SafeMeetSpot സന്ദർശനം നിശ്ചയിക്കാനും എങ്ങനെ?';

  @override
  String get settingsFaq3A =>
      'ഏത് പരസ്യവും തുറന്ന് Chat അമർത്തുക. ചാറ്റിനുള്ളിൽ നിന്ന് വില ഓഫർ അയക്കാനും അടുത്തുള്ള SafeMeetSpot പൊതുസ്ഥലത്ത് സന്ദർശനം നിശ്ചയിക്കാനും കഴിയും.';

  @override
  String get settingsFaq4Q =>
      '4. അക്കൗണ്ട് എങ്ങനെ വെരിഫൈ ചെയ്യാം (ഫോൺ / DigiLocker / ഡീലർ)?';

  @override
  String get settingsFaq4A =>
      'Me → Verification എന്നതിൽ പോകുക. പരസ്യം ഇടാൻ ഫോൺ വെരിഫിക്കേഷൻ നിർബന്ധമാണ്. വേണമെങ്കിൽ DigiLocker വഴിയോ ഡീലർ രേഖകൾ സമർപ്പിച്ചോ വെരിഫൈ ചെയ്യാം.';

  @override
  String get settingsFaq5Q =>
      '5. ഒരു ഉപയോക്താവിനെയോ പരസ്യത്തെയോ എങ്ങനെ റിപ്പോർട്ട് അല്ലെങ്കിൽ ബ്ലോക്ക് ചെയ്യാം?';

  @override
  String get settingsFaq5A =>
      'പരസ്യത്തിന്റെയോ ചാറ്റിന്റെയോ മെനു (⋮) തുറന്ന് Report അല്ലെങ്കിൽ Block തിരഞ്ഞെടുക്കുക. ക്രമീകരണങ്ങൾ → ബ്ലോക്ക് ചെയ്ത ഉപയോക്താക്കൾ എന്നതിൽ നിന്ന് എപ്പോൾ വേണമെങ്കിലും അൺബ്ലോക്ക് ചെയ്യാം.';

  @override
  String get settingsFaq6Q =>
      '6. റഫറൽ ക്രെഡിറ്റുകൾ ഉപയോഗിച്ച് പരസ്യം എങ്ങനെ ബൂസ്റ്റ് ചെയ്യാം?';

  @override
  String get settingsFaq6A =>
      'Me → Refer & Free Boosts എന്നതിൽ നിന്ന് നിങ്ങളുടെ റഫറൽ കോഡ് പങ്കിടുക. സുഹൃത്തുക്കൾ ചേർന്ന് വെരിഫൈ ചെയ്യുമ്പോൾ ലഭിക്കുന്ന ക്രെഡിറ്റുകൾ ഉപയോഗിച്ച് പരസ്യം ബൂസ്റ്റ് ചെയ്യാം.';

  @override
  String get settingsFaq7Q =>
      '7. അക്കൗണ്ടും ഡാറ്റയും എങ്ങനെ എക്സ്പോർട്ട് അല്ലെങ്കിൽ ഇല്ലാതാക്കാം?';

  @override
  String get settingsFaq7A =>
      'ക്രമീകരണങ്ങൾ → നിങ്ങളുടെ ഡാറ്റയും അക്കൗണ്ടും എന്നതിൽ പോകുക. അവിടെ നിന്ന് ഡാറ്റ എക്സ്പോർട്ട് അഭ്യർത്ഥിക്കാനോ DELETE എന്ന് ടൈപ്പ് ചെയ്ത് അക്കൗണ്ട് സ്ഥിരമായി ഇല്ലാതാക്കാനോ കഴിയും.';

  @override
  String get settingsFaq8Q => '8. ആപ്പിന്റെ ഭാഷ എങ്ങനെ മാറ്റാം?';

  @override
  String get settingsFaq8A =>
      'ക്രമീകരണങ്ങൾ → ഭാഷയും പ്രദേശവും എന്നതിൽ ഇംഗ്ലീഷും മലയാളവും തമ്മിൽ മാറ്റാം. കൂടുതൽ ഇന്ത്യൻ ഭാഷകൾ ഉടൻ ലഭ്യമാകും.';

  @override
  String get settingsFaq9Q =>
      '9. ബ്രോക്കർമാർക്കും ഡീലർമാർക്കും ലഭ്യമായ സവിശേഷതകൾ എന്തെല്ലാം?';

  @override
  String get settingsFaq9A =>
      'വെരിഫൈഡ് ഡീലർമാർക്ക് കൂടുതൽ സജീവ പരസ്യ പരിധി, ബാച്ച് ഡ്രാഫ്റ്റ് അപ്‌ലോഡ്, ഡീലർ ബാഡ്ജ്, ഇൻവെന്ററി മാനേജ്മെന്റ് എന്നിവ ലഭിക്കും.';

  @override
  String get settingsFaq10Q => '10. ഗ്രീവൻസ് ഓഫീസറെ എങ്ങനെ ബന്ധപ്പെടാം?';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 പ്രകാരം നിങ്ങൾക്ക് $email എന്ന ഇമെയിലിൽ ഗ്രീവൻസ് ഓഫീസറെ ബന്ധപ്പെടാം. 24 മണിക്കൂറിനുള്ളിൽ മറുപടിയും 15 ദിവസത്തിനുള്ളിൽ പരിഹാരവും ലഭിക്കും.';
  }

  @override
  String get settingsQuietHoursIstTitle => 'നിശ്ശബ്ദ സമയം (IST)';

  @override
  String get settingsQuietHoursDisabled => 'ഓഫ്';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'തുടക്കം: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'അവസാനം: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode സുരക്ഷാ മുന്നറിയിപ്പുകൾ എപ്പോഴും നിശ്ശബ്ദ സമയം മറികടന്ന് എത്തും.';
  }

  @override
  String get settingsLowDataModeTileTitle => 'ലോ-ഡാറ്റ മോഡ്';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'ഡാറ്റ ലാഭിക്കാൻ ചെറിയ thumb_320 ചിത്രങ്ങൾ മാത്രം ലോഡ് ചെയ്യുക.';

  @override
  String get shellExitDialogTitle => 'Sell-Ox-ൽ നിന്ന് പുറത്തുകടക്കണോ?';

  @override
  String get shellExitDialogBody => 'നിങ്ങൾക്ക് ആപ്പിൽ നിന്ന് പുറത്തുകടക്കണോ?';

  @override
  String get shellExitDialogDontAsk => 'വീണ്ടും ചോദിക്കരുത്';

  @override
  String get shellExitDialogCancel => 'റദ്ദാക്കുക';

  @override
  String get shellExitDialogConfirm => 'പുറത്തുകടക്കുക';

  @override
  String get shellExitBackAgainHint => 'പുറത്തുകടക്കാൻ വീണ്ടും ബാക്ക് അമർത്തുക';

  @override
  String get shellModePickerTitle => 'വിപണി വിഭാഗം തിരഞ്ഞെടുക്കുക';

  @override
  String get shellComingSoon => 'ഉടൻ വരുന്നു';

  @override
  String get shellComingSoonTag => 'ഉടൻ വരുന്നു';

  @override
  String shellRadiusKmShort(int km) {
    return '$km കി.മീ';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, സാധാരണ പരിധി $km കിലോമീറ്റർ';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, ഉടൻ വരുന്നു';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'നിലവിലെ വിഭാഗം: $modeLabel. വിഭാഗം മാറ്റാൻ ടാപ്പ് ചെയ്യുക';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI സഹായി';

  @override
  String get shellNotificationsLabel => 'അറിയിപ്പുകൾ';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'അറിയിപ്പുകൾ, $count വായിക്കാത്തവ';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label ടാബ്';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label ടാബ്, $count വായിക്കാത്ത സന്ദേശങ്ങൾ';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label ടാബ്, ശ്രദ്ധിക്കേണ്ട നടപടി ഉണ്ട്';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'പുതിയ പരസ്യം ചേർക്കുക ($label)';
  }

  @override
  String get shellFiltersTitle => 'ഫിൽട്ടറുകൾ';

  @override
  String get shellFiltersReset => 'പുനഃസജ്ജമാക്കുക';

  @override
  String shellFiltersShowCount(int count) {
    return '$count പരസ്യങ്ങൾ കാണിക്കുക';
  }

  @override
  String get shellFiltersApply => 'ഫിൽട്ടറുകൾ പ്രയോഗിക്കുക';

  @override
  String get shellFiltersEmpty => 'ഈ വിഭാഗത്തിന് അധിക ഫിൽട്ടറുകളില്ല.';

  @override
  String get shellPlotAreaLabel => 'പ്ലോട്ട് വിസ്തീർണ്ണം';

  @override
  String get shellUnitCentsSuffix => ' (സെന്റ്)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'അതെ · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'മികച്ച വില';

  @override
  String get shellFairPriceGreat => 'മികച്ച ഡീൽ';

  @override
  String get shellFairPriceFairCompact => 'ന്യായവില';

  @override
  String get shellFairPriceFair => 'ന്യായമായ വില';

  @override
  String get shellFairPriceHighCompact => 'അൽപ്പം കൂടുതൽ';

  @override
  String get shellFairPriceHigh => 'വിപണിയേക്കാൾ കൂടുതൽ';

  @override
  String get shellFairPriceOverpriced => 'അമിതവില';

  @override
  String get shellFairPriceUnknownCompact => 'കണക്കാക്കിയില്ല';

  @override
  String get shellFairPriceUnknown => 'വില വിവരം ലഭ്യമല്ല';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'വില വിലയിരുത്തൽ: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'അപ്‌ഡേറ്റ് ആവശ്യമാണ്';

  @override
  String get shellForceUpdateBody =>
      'Sell-Ox സുരക്ഷിതമായി തുടർന്നും ഉപയോഗിക്കാൻ Google Play-യിൽ നിന്ന് ഏറ്റവും പുതിയ പതിപ്പിലേക്ക് അപ്‌ഡേറ്റ് ചെയ്യുക.';

  @override
  String get shellForceUpdateButton => 'Google Play-യിൽ അപ്‌ഡേറ്റ് ചെയ്യുക';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'പുതിയ പതിപ്പ്: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'ആകെ $price';
  }

  @override
  String get shellWatchlistRemove => 'സേവ് ചെയ്തത് നീക്കം ചെയ്യുക';

  @override
  String get shellWatchlistAdd => 'സേവ് ചെയ്യുക';

  @override
  String get shellListingReserved => 'റിസർവ് ചെയ്തു';

  @override
  String shellOfflineUpdatedAge(String age) {
    return 'പുതുക്കിയത്: $age';
  }

  @override
  String get shellPricePinWithBoundary => 'അതിർത്തി സഹിതം';

  @override
  String get shellPricePinPromoted => 'പ്രൊമോട്ട് ചെയ്തത്';

  @override
  String get shellSafetyReport => 'റിപ്പോർട്ട് ചെയ്യുക';

  @override
  String get shellSafetyDismissTooltip => 'മുന്നറിയിപ്പ് അടയ്ക്കുക';

  @override
  String get shellSafetyPrefixInfo => 'സുരക്ഷാ നിർദ്ദേശം';

  @override
  String get shellSafetyPrefixWarning => 'ജാഗ്രതാ മുന്നറിയിപ്പ്';

  @override
  String get shellSafetyPrefixDanger => 'സുരക്ഷാ മുന്നറിയിപ്പ്';

  @override
  String get shellSelectOptionPlaceholder => 'തിരഞ്ഞെടുക്കുക';

  @override
  String get shellSelectDatePlaceholder => 'തീയതി തിരഞ്ഞെടുക്കുക';

  @override
  String get shellAiSuggestedBadge => 'AI നിർദ്ദേശം';

  @override
  String get shellSearchEllipsisHint => 'തിരയുക...';

  @override
  String get shellReferralPrompt => 'റഫറൽ കോഡ് ഉണ്ടോ?';

  @override
  String get shellReferralCodeLabel => 'റഫറൽ കോഡ്';

  @override
  String get verificationAppBarTitle => 'വെരിഫിക്കേഷൻ & ട്രസ്റ്റ്';

  @override
  String get verificationRequiredForSellBanner =>
      'ലിസ്റ്റിംഗുകൾ പ്രസിദ്ധീകരിക്കാനും ചാറ്റ് തുടങ്ങാനും ഒറ്റത്തവണ മൊബൈൽ നമ്പർ സ്ഥിരീകരിക്കുക.';

  @override
  String get verificationTrustScoreTitle => 'ട്രസ്റ്റ് സ്കോർ';

  @override
  String get verificationUnlockedTitle => 'ലഭ്യമായ സൗകര്യങ്ങൾ';

  @override
  String get verificationUnlockedPhone =>
      '20 ലിസ്റ്റിംഗുകൾ · ചാറ്റുകൾ · Read-only MCP PAT';

  @override
  String get verificationUnlockedBasic =>
      'പരസ്യങ്ങൾ കാണാം · സേവ് ചെയ്യാം (വില്പനയ്ക്ക് ഫോൺ സ്ഥിരീകരിക്കുക)';

  @override
  String get verificationPhoneTitle => 'മൊബൈൽ നമ്പർ';

  @override
  String get verificationPhoneSubtitle =>
      'Google വഴി സൈൻ-ഇൻ ചെയ്ത അക്കൗണ്ടുകൾക്ക് OTP ലിങ്കിംഗ്';

  @override
  String get verificationVerifyPhoneCta => 'ഫോൺ സ്ഥിരീകരിക്കുക';

  @override
  String get verificationEmailTitle => 'ഇമെയിൽ വിലാസം';

  @override
  String get verificationEmailSubtitle => '+5 ട്രസ്റ്റ് സ്കോർ & റിക്കവറി';

  @override
  String get verificationVerifyEmailCta => 'OTP വഴി സ്ഥിരീകരിക്കുക';

  @override
  String get verificationGovtIdTitle => 'സർക്കാർ തിരിച്ചറിയൽ രേഖ';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / പാസ്‌പോർട്ട് (+20 ട്രസ്റ്റ് സ്കോർ). അസംസ്കൃത രേഖകൾ സൂക്ഷിക്കില്ല.';

  @override
  String get verificationDealerGstTitle => 'ഡീലർ GST';

  @override
  String get verificationDealerGstSubtitle =>
      'Pro സ്റ്റോർഫ്രണ്ട് & 200 ലിസ്റ്റിംഗ് പരിധി';

  @override
  String get verificationPhase3ComingSoon => 'ഘട്ടം 3-ൽ വരുന്നു';

  @override
  String get verificationStatusVerified => 'സ്ഥിരീകരിച്ചു';

  @override
  String get verificationStatusPending => 'പുരോഗമിക്കുന്നു';

  @override
  String get verificationStatusRejected => 'നിരസിച്ചു';

  @override
  String get verificationStatusUnverified => 'സ്ഥിരീകരിച്ചിട്ടില്ല';

  @override
  String get verificationSendOtp => 'OTP അയയ്ക്കുക';

  @override
  String get verificationVerifyOtp => 'സ്ഥിരീകരിക്കുക';

  @override
  String get verificationOtpHint => '6-അക്ക OTP';

  @override
  String verificationResendIn(int sec) {
    return '${sec}s-ൽ വീണ്ടും അയയ്ക്കാം';
  }

  @override
  String get verificationResend => 'OTP വീണ്ടും അയയ്ക്കുക';

  @override
  String get verificationEmailVerifiedSuccess =>
      'ഇമെയിൽ വിജയകരമായി സ്ഥിരീകരിച്ചു!';

  @override
  String get verificationPhoneVerifiedSuccess =>
      'മൊബൈൽ നമ്പർ വിജയകരമായി സ്ഥിരീകരിച്ചു!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count ശ്രമങ്ങൾ ബാക്കിയുണ്ട്';
  }

  @override
  String get verificationKycStartError =>
      'KYC സെഷൻ ആരംഭിക്കാനായില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.';

  @override
  String get verificationKycBrowserError =>
      'ബ്രൗസർ തുറക്കാനായില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.';

  @override
  String get verificationManualReviewSubmitted =>
      'പരിശോധനാ അഭ്യർത്ഥന സമർപ്പിച്ചു — അവലോകനത്തിലാണ്. അംഗീകരിച്ചാലുടൻ അറിയിക്കും.';

  @override
  String get verificationDealerSubmitted =>
      'ഡീലർ പരിശോധനാ അഭ്യർത്ഥന സമർപ്പിച്ചു — അവലോകനത്തിലാണ്.';

  @override
  String get verificationDealerResubmit => 'വീണ്ടും സമർപ്പിക്കുക';

  @override
  String get verificationDealerVerifyCta => 'ഡീലറായി സ്ഥിരീകരിക്കുക';

  @override
  String get verificationRetry => 'വീണ്ടും ശ്രമിക്കുക';

  @override
  String get verificationChangeEmail => 'ഇമെയിൽ മാറ്റുക';

  @override
  String get verificationChangeNumber => 'നമ്പർ മാറ്റുക';

  @override
  String get verificationDealerSheetTitle => 'ഡീലർ GST / RERA പരിശോധന';

  @override
  String get verificationDealerSheetSubtitle =>
      'പ്രോ സ്റ്റോർഫ്രണ്ട് ബാഡ്ജും ഉയർന്ന ലിസ്റ്റിംഗ് പരിധിയും ലഭിക്കാൻ ബിസിനസ്സ് വിവരങ്ങൾ നൽകുക.';

  @override
  String get verificationDealerBusinessNameLabel => 'ബിസിനസ്സിന്റെ പേര് *';

  @override
  String get verificationDealerBusinessNameHint =>
      'ഉദാ. കൊച്ചി മോട്ടോഴ്സ് പ്രൈവറ്റ് ലിമിറ്റഡ്';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (ഐച്ഛികം)';

  @override
  String get verificationDealerGstinHelper => '15-അക്ഷര GSTIN നമ്പർ';

  @override
  String get verificationDealerReraLabel => 'RERA രജിസ്ട്രേഷൻ ID (ഐച്ഛികം)';

  @override
  String get verificationDealerSubmitting => 'സമർപ്പിക്കുന്നു...';

  @override
  String get verificationDealerSubmitCta => 'പരിശോധനയ്ക്കായി സമർപ്പിക്കുക';

  @override
  String get verificationDocDigilocker => 'ഡിജിലോക്കർ';

  @override
  String get verificationDocDrivingLicense => 'ഡ്രൈവിംഗ് ലൈസൻസ്';

  @override
  String get verificationDocPassport => 'പാസ്പോർട്ട്';

  @override
  String get verificationIdVerifiedBadge => 'ID പരിശോധിച്ചു';

  @override
  String get verificationGovtIdSemantic => 'സർക്കാർ തിരിച്ചറിയൽ പരിശോധന';

  @override
  String get verificationGovtIdCardTitle => 'സർക്കാർ ID പരിശോധന (KYC)';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox ഒരിക്കലും നിങ്ങളുടെ ആധാർ / പാൻ നമ്പറുകൾ ശേഖരിക്കുകയോ സൂക്ഷിക്കുകയോ ചെയ്യുന്നില്ല. ടോക്കണൈസ് ചെയ്ത സെഷൻ വഴി മാത്രമാണ് പരിശോധന.';

  @override
  String get verificationMaskedIdLabel => 'മാസ്ക് ചെയ്ത ID';

  @override
  String get verificationTokenRefLabel => 'ടോക്കൺ റഫറൻസ്';

  @override
  String get verificationResumeKycSession => 'KYC സെഷൻ തുടരുക';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc വഴി പരിശോധിക്കുക';
  }
}
