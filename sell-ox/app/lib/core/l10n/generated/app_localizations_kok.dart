// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Konkani (`kok`).
class AppLocalizationsKok extends AppLocalizations {
  AppLocalizationsKok([String locale = 'kok']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'नकाशा-प्रधान स्थानिक बाजारपेठ';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'सोद';

  @override
  String get navBrowse => 'पळयात';

  @override
  String get navSell => 'विक्री';

  @override
  String get navDeals => 'वेव्हार';

  @override
  String get navMe => 'हांव';

  @override
  String get modeAll => 'सगळ्यो वस्तू';

  @override
  String get modeRealEstate => 'रिअल इस्टेट';

  @override
  String get modeMotors => 'मोटारी';

  @override
  String get modeGadgets => 'मोबायल आनी गॅजेट्स';

  @override
  String get modeAppliances => 'घरगुती उपकरणां';

  @override
  String get modeFurniture => 'फर्निचर आनी घर';

  @override
  String get modeFashion => 'फॅशन आनी जीवनशैली';

  @override
  String get modeHobbies => 'छंद, पुस्तकां आनी खेळ';

  @override
  String get modePets => 'पाळिल्लीं जनावरां';

  @override
  String get modeCommercial => 'व्यावसायिक आनी औद्योगिक';

  @override
  String get modeFree => 'फुकट आनी दान';

  @override
  String get actionRetry => 'परतून यत्न करात';

  @override
  String get actionCancel => 'रद्द करात';

  @override
  String get actionConfirm => 'निश्चित करात';

  @override
  String get actionSave => 'जतन करात';

  @override
  String get actionApply => 'लागू करात';

  @override
  String get actionReset => 'सगळें रीसेट करात';

  @override
  String get actionClose => 'बंद करात';

  @override
  String get actionBack => 'फाटीं';

  @override
  String get actionNext => 'फुडें';

  @override
  String get actionContinue => 'फुडें वचात';

  @override
  String get actionSearch => 'सोदात';

  @override
  String get actionFilter => 'फिल्टर';

  @override
  String get actionSort => 'क्रम';

  @override
  String get actionShare => 'वांटात';

  @override
  String get actionReport => 'तक्रार करात';

  @override
  String get actionApprove => 'मंजूर करात';

  @override
  String get actionReject => 'नकार दिवचो';

  @override
  String get actionListView => 'वळेरी दृश्य';

  @override
  String get actionMapView => 'नकाशा दृश्य';

  @override
  String get searchPlaceholder =>
      '\'activa kazhakootam\' वा \'വീട് കഴക്കൂട്ടം\' सोदात';

  @override
  String get searchThisArea => 'ह्या वाठारांत सोदात';

  @override
  String get verdictGreatDeal => 'बरो वेव्हार';

  @override
  String get verdictFairPrice => 'योग्य मोल';

  @override
  String get verdictAboveMarket => 'बाजारा परस चड';

  @override
  String get verdictOverpriced => 'खूब महाग';

  @override
  String get verdictUnknown => 'अंदाज ना';

  @override
  String get badgePromoted => 'प्रमोटेड';

  @override
  String get badgeVerified => 'तपासिल्लें';

  @override
  String get badgeTakenInApp => 'Sell-Ox त काढिल्लो फोटो';

  @override
  String get badgeNegotiable => 'चर्चा करपाक मेळटा';

  @override
  String get priceFree => 'फुकट';

  @override
  String get pricePerMonthSuffix => '/म्हयनो';

  @override
  String get pricePerCentSuffix => '/cent';

  @override
  String get pricePerSqftSuffix => '/sqft';

  @override
  String get pricePerAcreSuffix => '/acre';

  @override
  String distanceMeters(int meters) {
    return '$meters मी.';
  }

  @override
  String distanceKilometers(String km) {
    return '$km कि.मी.';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km कि.मी. वाठार';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'अंदाजे वाठार (~$meters मी.)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count जाहिराती पळोवपाक मेळटात',
      one: '1 जाहिरात पळोवपाक मेळटा',
      zero: 'पळोवपाक जाहिराती नात',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'आतां';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes मि. आदीं';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours व. आदीं';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days दि. आदीं';
  }

  @override
  String get statusOfflineBanner =>
      'तुमी ऑफलाइन आसात. साठयल्ल्यो जाहिराती दाखयतात.';

  @override
  String get errorGeneric => 'किदें तरी चुकलें. उपकार करून परतून यत्न करात.';

  @override
  String get errorNetwork => 'जोडणी करपाक जमली ना. तुमचें इंटरनेट तपासात.';

  @override
  String get errorUnauthorized => 'फुडें वचपाक उपकार करून साइन इन करात.';

  @override
  String get errorNotFound => 'तुमी सोदिल्ली वस्त मेळ्ळी ना.';

  @override
  String get errorRateLimited =>
      'खूब विनंत्यो जाल्यात. उपकार करून थोडो वेळ रावात.';

  @override
  String get splashContinueOffline => 'ऑफलाइन फुडें वचात';

  @override
  String get splashContinueAsGuest => 'सोयरे म्हणून फुडें वचात';

  @override
  String get splashTakingLonger => 'जोडपाक नेहमी परस चड वेळ लागता';

  @override
  String get forceUpdateTitle => 'अपडेट गरजेचें';

  @override
  String get forceUpdateBody =>
      'बाजारपेठ सुरक्षितपणान वापरपाक Sell-Ox ची नवी आवृत्ती गरजेची आसा.';

  @override
  String get forceUpdateButton => 'अ‍ॅप अपडेट करात';

  @override
  String get suspendedTitle => 'खातें निलंबीत केलें';

  @override
  String get suspendedBody =>
      'तुमचें खातें तात्पुरतें निलंबीत केलां. ही चूक दिसल्यार आमच्या तक्रार अधिकाऱ्या कडेन संपर्क साधात.';

  @override
  String get suspendedContactGrievance => 'तक्रार अधिकाऱ्या कडेन संपर्क करात';

  @override
  String get suspendedBackToGuest => 'सोयरे म्हणून पळयात';

  @override
  String get onboardingSkip => 'वगळात';

  @override
  String get onboardingLanguageTitle => 'तुमची भास निवडात';

  @override
  String get onboardingLanguageSubtitle =>
      'तुमी हें सेटिंग्सांत केन्नाय बदलूंक शकतात.';

  @override
  String get onboardingLocationTitle => 'तुमच्या लागींच्यो जाहिराती सोदात';

  @override
  String get onboardingLocationSubtitle =>
      'फक्त अ‍ॅप उगडें आसतनाच तुमचे भोंवतणी 5–15 कि.मी. भितरल्यो जाहिराती दाखयता. पार्श्वभुंयेचेर केन्नाच ट्रॅक करिना.';

  @override
  String get onboardingAllowLocation => 'स्थान परवानगी दियात';

  @override
  String get onboardingUseDefaultArea => 'मूळ शार वापरात (बेंगळुरू)';

  @override
  String get onboardingLocalitySearchHint =>
      'शार वा वाठार सोदात (देखीक: बेंगळुरू, कोची)';

  @override
  String get onboardingLocationDenied =>
      'स्थान परवानगी दिली ना. सकयल तुमचें शार निवडात वा मूळ वाठारा वांगडा फुडें वचात.';

  @override
  String get onboardingLocationOpenSettings => 'अ‍ॅप सेटिंग्ज उगडात';

  @override
  String get onboardingLocationOffline =>
      'ऑफलाइन — केरळचे झटपट वाठार दाखयल्यात';

  @override
  String get onboardingLocationEmpty =>
      'जुळपी वाठार मेळ्ळो ना. \'बेंगळुरू\', \'मुंबई\', वा \'कोची\' करून पळयात.';

  @override
  String get onboardingModesTitle => 'आयज तुमी कितें सोदतात?';

  @override
  String get onboardingModesSubtitle =>
      'तुमची होम स्क्रीन वैयक्तिक करपाक एक वा चड वर्ग निवडात.';

  @override
  String get onboardingAiTitle => 'तुमचो AI सहाय्यक जोडात';

  @override
  String get onboardingAiSubtitle =>
      'MCP वरवीं Claude, Gemini, ChatGPT, वा Cursor कडून जाहिराती सोदात, मोलां तुळनात आनी अलर्ट मेळयात.';

  @override
  String get onboardingSignInConnectAi => 'साइन इन करून AI जोडात';

  @override
  String get onboardingStartExploring => 'सोद सुरू करात';

  @override
  String get authSignInTitle => 'Sell-Ox त साइन इन करात';

  @override
  String get authSignInSubtitle =>
      'फुडें वचपाक तुमचो फोन नंबर वा Google न तपासात.';

  @override
  String get authReasonDeals =>
      'तुमचो नंबर वांटिनासतना सुरक्षितपणान गप्पा मारपाक साइन इन करात.';

  @override
  String get authReasonSell => 'जाहिरात घालपाक तुमचो नंबर तपासात.';

  @override
  String get authReasonDefault =>
      'वस्तू जतन करपाक, गप्पा मारपाक आनी ऑफर्स दिवपाक साइन इन करात.';

  @override
  String get authMobileNumberLabel => 'मोबायल नंबर';

  @override
  String get authMobileNumberHint => '10 अंकी मोबायल नंबर';

  @override
  String get authMobileNumberInvalid => 'वैध मोबायल नंबर घालात.';

  @override
  String get authSendOtp => '6-अंकी OTP धाडात';

  @override
  String get authSendingOtp => 'कोड धाडटा...';

  @override
  String get authOr => 'वा';

  @override
  String get authContinueWithGoogle => 'Google न फुडें वचात';

  @override
  String get authGoogleUnavailable =>
      'ह्या बिल्डांत Google Sign-In कॉन्फिगर केल्लें ना.';

  @override
  String get authDpdpNotice =>
      'फुडें वचून, तुमी Sell-Ox अटी आनी गोपनीयता धोरणाक मान्यता दितात (DPDP कायद्याक धरून).';

  @override
  String get authOtpTitle => 'तुमचो नंबर तपासात';

  @override
  String authOtpSentTo(String phone) {
    return '$phone चेर धाडिल्लो 6-अंकी कोड घालात';
  }

  @override
  String get authOtpVerifyButton => 'तपासात आनी फुडें वचात';

  @override
  String get authOtpVerifying => 'तपासता...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds सेकंदांनी OTP परतून धाडात';
  }

  @override
  String get authOtpResendButton => 'OTP परतून धाडात';

  @override
  String authOtpExpiresIn(String time) {
    return 'कोड $time त सोंपता';
  }

  @override
  String get authOtpExpired => 'OTP सोंपलो. उपकार करून नवो कोड मागात.';

  @override
  String get authOtpInvalid => 'चुकीचो कोड. उपकार करून परतून यत्न करात.';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'चुकीचो कोड. $remaining यत्न उरल्यात.';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'खूब OTP यत्न जाले. $seconds सेकंदांनी परतून यत्न करात वा Google वापरात.';
  }

  @override
  String get authUseGoogleInstead => 'ताचे सुवातेर Google Sign-In वापरात';

  @override
  String get authNoInternet => 'इंटरनेट जोडणी ना. साइन इन करपाक जोडात.';

  @override
  String get placeholderComingSoon => 'ह्या टप्प्यांत रोखडेंच येता.';

  @override
  String get navExploreSemantic => 'नकाशा सोद टॅब';

  @override
  String get navBrowseSemantic => 'वळेरी पळयात टॅब';

  @override
  String get navSellSemantic => 'जाहिरात तयार करात (विक्री)';

  @override
  String get navDealsSemantic => 'वेव्हार टॅब';

  @override
  String get navMeSemantic => 'म्हजो प्रोफायल टॅब';

  @override
  String get actionEdit => 'बदल करात';

  @override
  String get actionDelete => 'काडून उडयात';

  @override
  String get actionViewAll => 'सगळें पळयात';

  @override
  String get actionChat => 'गप्पा';

  @override
  String get actionMakeOffer => 'ऑफर दियात';

  @override
  String get actionClear => 'साफ करात';

  @override
  String get actionDone => 'जालें';

  @override
  String get actionCopy => 'कॉपी करात';

  @override
  String get actionCopied => 'कॉपी जालें';

  @override
  String get actionSignIn => 'साइन इन करात';

  @override
  String get actionSignOut => 'साइन आउट करात';

  @override
  String get statusLoading => 'लोड जाता...';

  @override
  String get statusEmpty => 'अजून दाखोवपाक कांयच ना';

  @override
  String get statusOfflineShort => 'ऑफलाइन';

  @override
  String get statusDraft => 'मसुदो';

  @override
  String get statusSold => 'विकली';

  @override
  String get statusReserved => 'राखून दवरल्या';

  @override
  String get statusExpired => 'सोंपलें';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count न वाचिल्ले संदेश',
      one: '1 न वाचिल्लो संदेश',
      zero: 'नवा संदेश ना',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count प्रलंबित मंजुरी',
      one: '1 प्रलंबित मंजुरी',
      zero: 'प्रलंबित मंजुरी ना',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count फोटो',
      one: '1 फोटो',
      zero: 'फोटो नात',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI कृती मंजुरी';

  @override
  String get agentActionsSubtitle =>
      'तुमच्या जोडिल्ल्या AI सहाय्यकान मागिल्ल्यो कृती तपासात आनी मंजूर करात.';

  @override
  String get assistantTitle => 'Sell-Ox सहाय्यक';

  @override
  String get assistantSubtitle =>
      'जाहिराती सोदपाक, मोलां तुळूंक वा अलर्ट दवरपाक इंग्लीश वा मल्याळमांत विचारात.';

  @override
  String get searchImageTitle => 'फोटो सोद';

  @override
  String get searchImageSubtitle =>
      'लागींच्यो सारक्यो जाहिराती सोदपाक फोटो काडात वा निवडात.';

  @override
  String get sellVerifyPhonePrompt =>
      'जाहिरात घालचे आदीं तुमचो फोन नंबर तपासात.';

  @override
  String get offerTitle => 'ऑफर्स';

  @override
  String get offerSendTitle => 'ऑफर दियात';

  @override
  String get offerCounterTitle => 'काउंटर ऑफर';

  @override
  String get offerAmountLabel => 'ऑफर रक्कम (₹)';

  @override
  String get offerAmountHint => 'तुमचें ऑफर मोल घालात';

  @override
  String get offerAmountInvalid => 'वैध ऑफर रक्कम घालात.';

  @override
  String get offerMessageHint => 'विक्रेत्या खातीर पर्यायी नोट';

  @override
  String get offerSubmitButton => 'ऑफर धाडात';

  @override
  String get offerCounterButton => 'काउंटर';

  @override
  String get offerAcceptButton => 'ऑफर मान्य करात';

  @override
  String get offerRejectButton => 'ऑफर नकारात';

  @override
  String get offerWithdrawButton => 'ऑफर फाटीं घेयात';

  @override
  String get offerStatusPending => 'प्रलंबित';

  @override
  String get offerStatusAccepted => 'मान्य जालें';

  @override
  String get offerStatusRejected => 'नकार दिलो';

  @override
  String get offerStatusCountered => 'काउंटर केलें';

  @override
  String get offerStatusWithdrawn => 'फाटीं घेतलें';

  @override
  String get offerStatusExpired => 'सोंपलें';

  @override
  String offerExpiresIn(String time) {
    return 'ऑफर $time त सोंपता';
  }

  @override
  String get offerSentConfirmation => 'विक्रेत्याक ऑफर धाडली.';

  @override
  String get offerAcceptedConfirmation =>
      'ऑफर मान्य जाली. चॅटांत सुरक्षितपणान घेवपाची वेळ थारायात.';

  @override
  String get offerEmptyState => 'अजून ऑफर्स नात.';

  @override
  String get fairPriceTitle => 'योग्य मोलाचो अंदाज';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'सामान्य श्रेणी: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'बाजार मध्यांक: $median';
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
      other: '$count तुळेसारक्या जाहिरातींचेर आदारित',
      one: '1 तुळेसारक्या जाहिरातीचेर आदारित',
      zero: 'तुळेसारक्यो जाहिराती नात',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'विश्वसनीय अंदाजा खातीर लागींचो पुरेसो डेटा ना.';

  @override
  String get fairPriceDisclaimer =>
      'अंदाज लागींच्या अलीकडच्या सारक्या जाहिरातींचेर आदारित आसात आनी स्थितीप्रमाण बदलूंक शकतात.';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'बाजार मध्यांका परस $percent% कमी';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'बाजार मध्यांका परस $percent% चड';
  }

  @override
  String get assistantInputHint => 'इंग्लीश वा मल्याळमांत कितेंय विचारात...';

  @override
  String get assistantSendSemantic => 'सहाय्यकाक संदेश धाडात';

  @override
  String get assistantThinking => 'विचार करता...';

  @override
  String get assistantClearChat => 'चॅट साफ करात';

  @override
  String get assistantError =>
      'सहाय्यक आतां जाप दिवपाक शकलो ना. उपकार करून परतून यत्न करात.';

  @override
  String get assistantWelcome =>
      'हाय! हांव लागींच्यो जाहिराती सोदूंक, योग्य मोलां तपासूंक वा अलर्ट दवरूंक शकतां.';

  @override
  String get assistantSuggestionNearby => 'लागींचे स्कूटर्स सोदात';

  @override
  String get assistantSuggestionFairPrice => 'हें मोल योग्य आसा काय?';

  @override
  String get assistantSuggestionAlert => 'मोलां उणीं जाल्यार म्हाका सांगात';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count जुळपी जाहिराती मेळ्ळ्यो',
      one: '1 जुळपी जाहिरात मेळ्ळी',
      zero: 'जुळपी जाहिराती मेळ्ळ्यो नात',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'मंजुरीची वाट पळयता';

  @override
  String get agentActionStatusApproved => 'मंजूर जालें';

  @override
  String get agentActionStatusRejected => 'नकार दिलो';

  @override
  String get agentActionStatusExpired => 'सोंपलें';

  @override
  String get agentActionStatusExecuted => 'पूर्ण जालें';

  @override
  String get agentActionConfirmApprove => 'ही AI कृती मंजूर करची?';

  @override
  String get agentActionConfirmReject => 'ही AI कृती नकारची?';

  @override
  String get agentActionEmpty =>
      'तुमचे मंजुरी खातीर खंयचीच AI कृती उरिल्ली ना.';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName कडून विनंती';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time त सोंपता';
  }

  @override
  String get agentActionHitlNotice =>
      'जोडिल्ल्या AI सहाय्यकांकडून येवपी बदल कृतींक सदांच तुमची प्रत्यक्ष मंजुरी गरजेची आसता.';

  @override
  String get boostTitle => 'जाहिरात बूस्ट करात';

  @override
  String get boostSubtitle =>
      'प्रमोटेड सुवाते वरवीं लागींच्या चड खरेदीदारां मेरेन पावात.';

  @override
  String get boostPlan3Days => '3-दिसांचो बूस्ट';

  @override
  String get boostPlan7Days => '7-दिसांचो बूस्ट';

  @override
  String get boostPlanTop7Days => 'टॉप स्लॉट (7 दीस)';

  @override
  String get boostCheckoutCta => 'पयशां खातीर फुडें वचात';

  @override
  String get boostActiveLabel => 'बूस्ट सक्रिय';

  @override
  String boostExpiresOn(String date) {
    return 'बूस्ट $date चेर सोंपता';
  }

  @override
  String get boostFairnessCapNote =>
      'न्याय्य मर्यादा: दर पानाचेर जास्तीत जास्त 2 प्रमोटेड जाहिराती.';

  @override
  String get nudgePriceDropTitle => 'सुचयल्ली मोल कपात';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'लागींच्या चड खरेदीदारांक आकर्शीत करपाक तुमचें मोल $suggestedPrice चेर देंवयात.';
  }

  @override
  String get nudgePriceDropApply => 'मोल लागू करात';

  @override
  String get nudgePriceDropDismiss => 'काडून उडयात';

  @override
  String get scamShieldTitle => 'फसवणूक कवच शिटकावणी';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox चेर सुरक्षित रावात. वस्त पळयचे आदीं केन्नाच आगाऊ पयशे दिवं नाकात वा OTP वांटू नाकात.';

  @override
  String get scamShieldOffPlatformPayment =>
      'अ‍ॅपा भायर वा संशयित लिंकां वरवीं पयशे दिवपाच्या विनंत्यां पासून सावध रावात.';

  @override
  String get scamShieldOtpWarning =>
      'तुमचो OTP, UPI PIN, वा बँक तपशील केन्नाच कोणाक वांटू नाकात.';

  @override
  String get scamShieldAdvanceWarning =>
      'तपासणी नाशिल्ल्या वस्तूं खातीर आगाऊ रक्कम वा कुरियर शुल्क धाडूंक नाकात.';

  @override
  String get scamShieldReportButton => 'संशयित कृतीची तक्रार करात';

  @override
  String get scamShieldSafetyTipsButton => 'सुरक्षा सुचवण्यो';

  @override
  String get scamShieldDismissButton => 'समजलें';

  @override
  String get quietHoursTitle => 'शांत वेळ';

  @override
  String get quietHoursSubtitle =>
      'तुमी विसव घेतातना तातडीच्यो न्हय अश्यो अधिसूचना मूक करात.';

  @override
  String get quietHoursToggleLabel => 'शांत वेळ सुरू करात';

  @override
  String get quietHoursStartLabel => 'सुरू जावपाची वेळ';

  @override
  String get quietHoursEndLabel => 'सोंपपाची वेळ';

  @override
  String quietHoursActiveHint(String time) {
    return '$time मेरेन अधिसूचना मूक केल्यात';
  }

  @override
  String get quietHoursSaved => 'शांत वेळ अपडेट केली.';

  @override
  String get lowDataModeTitle => 'कमी-डेटा मोड';

  @override
  String get lowDataModeSubtitle =>
      'ल्हव जोडणींचेर मोबायल डेटाचो वापर उणो करात.';

  @override
  String get lowDataModeToggleLabel => 'कमी-डेटा मोड सुरू करात';

  @override
  String get lowDataModeDescription =>
      'कमी-रिझोल्युशनाचे फोटो लोड करता, व्हिडिओ ऑटोप्ले बंद करता आनी नकाशा टायल्स चड वेळ साठवन दवरता.';

  @override
  String get oauthClientsTitle => 'जोडिल्ले AI सहाय्यक';

  @override
  String get oauthClientsSubtitle =>
      'तुमच्या Sell-Ox खात्याक जोडिल्लीं भायलीं अ‍ॅप्स व्यवस्थापीत करात.';

  @override
  String get oauthClientsEmpty => 'अजून खंयचेच AI सहाय्यक जोडिल्ले नात.';

  @override
  String get oauthClientDisconnect => 'डिसकनेक्ट करात';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName डिसकनेक्ट करचें? ताका रोखडोच तुमच्या खात्याचो प्रवेश वतलो.';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'निमणो वापर $time';
  }

  @override
  String get oauthScopeWriteBadge => 'बरपाचो प्रवेश';

  @override
  String get oauthScopeListingsWrite => 'जाहिराती तयार आनी बदल करात';

  @override
  String get oauthScopeOffersWrite => 'ऑफर्स तयार करात';

  @override
  String get oauthScopeAlertsWrite => 'अलर्ट व्यवस्थापीत करात';

  @override
  String get videoTitle => 'ल्हान व्हिडिओ';

  @override
  String get videoAddButton => 'ल्हान व्हिडिओ जोडात';

  @override
  String get videoRecordButton => 'व्हिडिओ रेकॉर्ड करात';

  @override
  String get videoPickButton => 'गॅलरींतल्यान निवडात';

  @override
  String videoDurationLimitHint(int seconds) {
    return '$seconds सेकंदां मेरेनचो ल्हान व्हिडिओ';
  }

  @override
  String get videoUploading => 'व्हिडिओ अपलोड जाता...';

  @override
  String get videoProcessing => 'व्हिडिओ प्रक्रिया जाता...';

  @override
  String get videoReady => 'व्हिडिओ तयार';

  @override
  String get videoRemoveButton => 'व्हिडिओ काडात';

  @override
  String get videoPlaySemantic => 'व्हिडिओ चलायात';

  @override
  String get videoPauseSemantic => 'व्हिडिओ थांबयात';

  @override
  String get videoMuteSemantic => 'व्हिडिओ मूक करात';

  @override
  String get videoUnmuteSemantic => 'व्हिडिओ आवाज सुरू करात';

  @override
  String videoErrorTooLong(int seconds) {
    return 'व्हिडिओ $seconds सेकंद वा ताचे परस ल्हान आसूंक जाय.';
  }

  @override
  String get videoErrorUploadFailed =>
      'व्हिडिओ अपलोड जालो ना. उपकार करून परतून यत्न करात.';

  @override
  String get languagePickerTitle => 'भास निवडात';

  @override
  String get languageSearchHint => 'भास सोदात';

  @override
  String get languageBetaBadge => 'बेटा';

  @override
  String get languageListingNote =>
      'जाहिराती इंग्लीशींत बरयल्ल्यो आसात. वर्ग आनी लेबलां तुमचे भाशे प्रमाण दिसतात.';

  @override
  String get languageComingSoonHeader => 'रोखडेंच येता';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language रोखडेंच येता — सद्या $fallback दाखयतात.';
  }

  @override
  String get agentActionsAppBarTitle => 'एजंट कृती इनबॉक्स';

  @override
  String get agentActionsAll => 'सगळे';

  @override
  String get agentActionsPending => 'प्रलंबित';

  @override
  String get agentActionsApproved => 'मंजूर';

  @override
  String get agentActionsRejected => 'न्हयकारलें';

  @override
  String get agentActionsExpired => 'मुदत सोंपली';

  @override
  String get agentActionsEmptyState =>
      'सद्या मान्यतायेखातीर कसलीच एजंट कृती प्रलंबित ना.';

  @override
  String get agentActionsApprove => 'मंजूर करात';

  @override
  String get agentActionsEditAndApprove => 'संपादन करून मंजूर';

  @override
  String get agentActionsReject => 'न्हयकारात';

  @override
  String get agentActionsCancel => 'रद्द करात';

  @override
  String get agentActionsRefresh => 'ताजें करात';

  @override
  String get agentActionsDismiss => 'बंद करात';

  @override
  String get agentActionsStaleBannerTitle =>
      'कृतीची स्थिती बदल्ली (409 संघर्श)';

  @override
  String get agentActionsEditDialogTitle =>
      'मंजूर करचे आदीं नियाळ आनी संपादन करात';

  @override
  String get agentActionsProposedChanges => 'प्रस्तावित बदल';

  @override
  String get agentActionsInvalidAmount => 'योग्य सकारात्मक ₹ रक्कम घालात';

  @override
  String get agentActionsBefore => 'आदीं';

  @override
  String get agentActionsAfter => 'उपरांत';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count प्रलंबित';
  }

  @override
  String get agentActionsCountdownExpired => 'मुदत सोंपली';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hours ता $minutes मि उरल्यात';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutes मि $seconds से उरल्यात';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$seconds से उरल्यात';
  }

  @override
  String get aiConnectAppBarTitle => 'तुमचें AI जोडात (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT वा Cursor भितर Sell-Ox वापरात';

  @override
  String get aiConnectHeroSubhead =>
      'तुमच्या AI कडेन Technopark लागसारच्या प्लॉटांविशीं विचारात, बाईकांची तुलना करात, वा रिअल टाईमांत योग्य मोल तपासात.';

  @override
  String get aiConnectTryAskingTitle => 'तुमच्या AI कडेन विचारून पळयात';

  @override
  String get aiConnectCopiedToast => 'क्लिपबोर्डार कॉपी जालें';

  @override
  String get aiConnectServerOnline => 'सर्व्हर ऑनलाईन';

  @override
  String get aiConnectServerOffline => 'सर्व्हर ऑफलाईन';

  @override
  String get aiConnectCopyUrl => 'URL कॉपी करात';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return '$used / $limit आयचे कॉल्स ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'दर दिसा सकाळीं 05:30 IST क रिसेट जाता';

  @override
  String get aiConnectShowOnceTitle =>
      'हें टोकन आतांच कॉपी करात — तें परत दिसचें ना';

  @override
  String get aiConnectShowOnceBody =>
      'तुमचे सुरक्षे खातीर, Sell-Ox फक्त एक-मार्गी SHA-256 हॅश साठयता.';

  @override
  String get aiConnectCopyToken => 'टोकन कॉपी करात';

  @override
  String get aiConnectDismiss => 'बंद करात';

  @override
  String get aiConnectConfigSnippetsTitle => '1-टॅप क्लायंट कॉन्फिग स्निपेट्स';

  @override
  String get aiConnectCopyConfig => 'कॉन्फिग कॉपी';

  @override
  String get aiConnectPatSectionTitle => 'पर्सनल अॅक्सेस टोकन्स (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT तयार करात';

  @override
  String get aiConnectNoTokensYet =>
      'अजून टोकनां नात. तुमच्या AI क्लायंटाक जोडपाक रीड-ओन्ली PAT तयार करात.';

  @override
  String get aiConnectRevoke => 'रद्द करात';

  @override
  String get aiConnectRevokeAllTitle => 'सगळो AI अॅक्सेस रद्द करात';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'दर एका AI क्लायंटाचे सगळे सक्रिय PAT टोकन्स ताकतिकेन रद्द करात.';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'सगळीं AI टोकनां रद्द करचीं?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'दर एका जोडिल्ल्या AI क्लायंटाचो अॅक्सेस ताकतिकेन बंद जातलो (401 UNAUTHORIZED).';

  @override
  String get aiConnectCancel => 'रद्द करात';

  @override
  String get aiConnectConfirm => 'निश्चित करात';

  @override
  String get aiConnectAuditTitle => 'MCP ऑडिट लॉग';

  @override
  String get aiConnectAuditEmpty =>
      'अजून AI टूल हालचाल ना — वयलें कॉन्फिग कॉपी करात आनी तुमच्या AI कडेन Sell-Ox विशीं विचारात!';

  @override
  String get aiConnectLoadMore => 'आनीक लोड करात';

  @override
  String get aiConnectCreatePatTitle => 'पर्सनल अॅक्सेस टोकन तयार करात';

  @override
  String get aiConnectTokenLabel => 'टोकन नांव';

  @override
  String get aiConnectTokenLabelHint => 'देखीक: Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'स्कोप्स (टप्पो 1 रीड-ओन्ली)';

  @override
  String get aiConnectPhase2Badge => 'टप्पो 2';

  @override
  String get aiConnectExpiryLabel => 'मुदत';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days दीस';
  }

  @override
  String get aiConnectAllTools => 'सगळें';

  @override
  String get aiConnectNeverUsed => 'केन्नाच वापरूं ना';

  @override
  String get aiConnectRefresh => 'रिफ्रेश';

  @override
  String get aiConnectConnectedOauthTitle => 'जोडिल्ले OAuth 2.1 क्लायंट्स';

  @override
  String get aiConnectScopeListingsReadLabel => 'लिस्टिंग्ज वाचात';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'सार्वजनिक लिस्टिंग्ज सोदात, ब्राउज करात, तुलना करात आनी पळयात.';

  @override
  String get aiConnectScopeMarketReadLabel => 'बाजार आकडेवारी वाचात';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'योग्य-मोल पट्टे, स्थानिक मध्यमान आनी मोल कल.';

  @override
  String get aiConnectScopeAccountReadLabel => 'म्हजें खातें वाचात';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'तुमच्यो साठयल्ल्यो वस्तू, अलर्ट्स आनी लिस्टिंग सारांश पळयात.';

  @override
  String get aiConnectScopeListingsWriteLabel => 'लिस्टिंग्ज बरोवात';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'लिस्टिंग्ज मसुदो तयार करात, अपडेट करात, उजवाडाक हाडात वा विकिल्ली म्हूण खूण करात (HITL मंजुरी).';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'अलर्ट्स वेवस्थापन';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'साठयल्ले सोद आनी वॉचलिस्ट वस्तू तयार करात वा थांबयात.';

  @override
  String get aiConnectScopeOffersWriteLabel => 'ऑफर्स धाडात';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'तुमचे स्पष्ट मंजुरी उपरांत ऑफर्स सुचयात.';

  @override
  String get aiConnectStarterPlotsTitle => 'उत्तम मोलाचे प्लॉट्स';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam च्या 5 km भितर ₹60 लाखा सकयल उत्तम मोलाचे निवासी प्लॉट्स सोदात आनी दर cent मोलाची तुलना करात.';

  @override
  String get aiConnectStarterScooterTitle => 'स्कूटर मोल तपासणी';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram तल्या ₹55,000 सकयल Honda Activa लिस्टिंग्जांची तुलना करात आनी बरे सौदे दाखयात.';

  @override
  String get aiConnectStarterLaptopTitle => 'लागसारचे लॅपटॉप सौदे';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom वा Kowdiar लागसार ₹45,000 सकयल 16 GB RAM आशिल्ले तपासिल्ले लॅपटॉप दाखयात.';

  @override
  String get aiConnectOauthEmpty =>
      'अजून कोणतेच OAuth 2.1 क्लायंट्स जोडूंक नात.';

  @override
  String get aiConnectOauthDisconnect => 'डिस्कनेक्ट';

  @override
  String get aiConnectOauthWriteNotice =>
      'रायट स्कोपां खातीर तुमची स्पष्ट HITL मंजुरी गरजेची.';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'सदांच विचारात (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'दर एका रायट टूल कॉला खातीर तुमचे तपासणेक प्रलंबित HITL प्रस्ताव तयार जाता.';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'कमी-धोक्याच्यो कृती मान्य करात (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING आनी ASK_QUESTION आपोआप मंजूर जाता; व्हड परिणामांच्या बदलांक अजून मंजुरी गरजेची.';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'बदल केन्नाच मान्य नाकात (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'ह्या MCP क्लायंटाकडल्यान येवपी सगळे रायट/बदल टूल कॉल्स आडायता (रीड-ओन्ली अॅक्सेस).';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName खातीर MCP मंजुरी धोरण';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP मंजुरी धोरण';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'शिटकावणी (NEVER_ALLOW): $clientName कडल्यान येवपी सगळे रायट आनी बदल टूल कॉल्स HITL प्रस्ताव रांगेत दवरनासतना ताकतिकेन न्हयकारले वतले.';
  }

  @override
  String get alertsTitle => 'साठयल्ले सोद आनी अलर्ट्स';

  @override
  String get alertsSettingsTooltip => 'अलर्ट प्राधान्यां';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit मदले $used अलर्ट्स वापरल्यात';
  }

  @override
  String get alertsQuotaReached =>
      'अलर्ट मर्यादा पुरी जाली — न वापरिल्लो सोद काडून उडयात वा अपग्रेड करात';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km त्रिज्या';
  }

  @override
  String get alertsPolygonBadge => 'आंखिल्लो वाठार';

  @override
  String alertsNewMatches(int count) {
    return '$count नवे';
  }

  @override
  String get alertsPausedLabel => 'थांबयलां';

  @override
  String get alertsFrequencyInstant => 'ताकतिकेन';

  @override
  String get alertsFrequencyDaily => 'दिसाळें';

  @override
  String get alertsFrequencyWeekly => 'सप्तकी';

  @override
  String get alertsFrequencyOff => 'बंद';

  @override
  String get alertsFrequencyUnknown => 'अज्ञात';

  @override
  String get alertsFrequencyInstantDesc =>
      'मेळपी वस्तू दिसनाफुडें सुचना दियात.';

  @override
  String get alertsFrequencyDailyDesc => 'दर दिसा एक सारांश.';

  @override
  String get alertsFrequencyWeeklyDesc => 'दर सप्तकाक एक सारांश.';

  @override
  String get alertsFrequencyOffDesc => 'थांबयलां — कसलीच सुचना धाडची ना.';

  @override
  String get alertsViewMatches => 'मॅच पळयात';

  @override
  String get alertsShowOnMap => 'नकासो';

  @override
  String get alertsRename => 'नांव बदलात';

  @override
  String get alertsRenameTitle => 'अलर्टाचें नांव बदलात';

  @override
  String get alertsNameFieldLabel => 'अलर्ट नांव';

  @override
  String get alertsDelete => 'काडून उडयात';

  @override
  String get alertsDeleteTitle => 'साठयल्लो सोद काडून उडोवचो?';

  @override
  String get alertsDeleteMessage =>
      'ह्या सोदा खातीर तुमकां अलर्ट्स येवप बंद जातलें.';

  @override
  String get alertsSave => 'साठयात';

  @override
  String get alertsCancel => 'रद्द करात';

  @override
  String get alertsEmptyTitle => 'साठयल्ले सोद अलर्ट्स नात';

  @override
  String get alertsEmptySubtitle =>
      'ताकतिकेन अलर्ट्स मेळोवपाक एक्सप्लोर वा ब्राउजांत फिल्टर करात आनी सोद साठयात चेर टॅप करात.';

  @override
  String get alertsExploreMap => 'नकासो एक्सप्लोर करात';

  @override
  String get alertsLoadError => 'साठयल्ले सोद लोड करूंक शकलें ना';

  @override
  String get alertsUpdateError => 'अलर्ट अपडेट करूंक शकलें ना';

  @override
  String get alertsRetry => 'परत यत्न करात';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'बहुकोनी वाठार पूर्वदृश्य ($count कोनशे)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'वाठार पूर्वदृश्य';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI सहाय्यक';

  @override
  String get assistantComposerHint =>
      'जाहिराती, योग्य मोल वा प्रस्तावांविशीं विचारात...';

  @override
  String get assistantSend => 'धाडात';

  @override
  String get assistantStop => 'थांबायात';

  @override
  String get assistantAskAiTitle => 'AI क विचारात';

  @override
  String get assistantAskAiSubtitle =>
      'तुमचो सक्रिय मोड, थळ आनी भाशेची जाणीव आसा.';

  @override
  String get assistantListingContextPrefix => 'जाहिरात:';

  @override
  String get assistantClearScope => 'साफ करात';

  @override
  String get assistantApprovalRequired => 'मान्यताय जाय';

  @override
  String get assistantApprove => 'मंजूर करात';

  @override
  String get assistantReject => 'न्हयकारात';

  @override
  String get assistantApproved => 'मंजूर जालें';

  @override
  String get assistantRejected => 'न्हयकारलें';

  @override
  String get assistantToolRunning => 'चालू आसा...';

  @override
  String get assistantToolDone => 'जालें';

  @override
  String get assistantToolFailed => 'अपेशी जालें';

  @override
  String get assistantViewListing => 'पळयात';

  @override
  String get assistantRetry => 'परतून यत्न';

  @override
  String get assistantStreaming => 'विचार चलता...';

  @override
  String get assistantSendOfferLabel => 'प्रस्ताव धाडात';

  @override
  String get assistantAskSellerLabel => 'विकपीक प्रस्न विचारात';

  @override
  String get assistantDefaultFairDealsLabel => 'लागींचे योग्य वेव्हार';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'म्हजे लागींच्यो सद्याच्यो बऱ्या मोलाच्यो जाहिराती दाखयात.';

  @override
  String get assistantDefaultCompareLabel => 'मुखेल पर्यायांची तुळा';

  @override
  String get assistantDefaultComparePrompt =>
      'ह्या मोडांतल्या मुखेल 3 जाहिरातींची मोल आनी मुल्याप्रमाण तुळा करात.';

  @override
  String get assistantDefaultDraftOfferLabel => 'प्रस्ताव तयार करात';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'म्हाका आवडिल्ले जाहिरातीखातीर योग्य प्रस्ताव तयार करपाक मदत करात.';

  @override
  String get browseFilters => 'फिल्टर';

  @override
  String get browseSort => 'क्रम';

  @override
  String get browseMapView => 'नकासो';

  @override
  String get browseResetAll => 'सगळें मुळार';

  @override
  String get browseAllCategories => 'सगळे';

  @override
  String get browseGridTooltip => 'ग्रिड दृश्य';

  @override
  String get browseListTooltip => 'वळेरी दृश्य';

  @override
  String get browseEmptyTitle => 'ह्या फिल्टरांक जुळपी कांयच मेळ्ळें ना';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'सद्या $radiusKm km भितर खंयचीच जायरात मेळ्ळी ना.';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'सद्या $areaLabel मदें खंयचीच जायरात मेळ्ळी ना.';
  }

  @override
  String get browseAllIndiaLabel => 'सगळो भारत';

  @override
  String get browseWidenRadius => 'वाठार वाडयात';

  @override
  String get browseClearFilters => 'फिल्टर काडात';

  @override
  String get browseRetry => 'परतून यत्न करात';

  @override
  String get browseRetryLoadMore => 'आनीक लोड करपाचो यत्न करात';

  @override
  String get browseEndOfFeed => 'तुमी सगळ्यो जुळपी जायराती पळयल्यात';

  @override
  String get browseOfflineBanner => 'ऑफलायन — साठयिल्ल्यो जायराती दाखयतात';

  @override
  String get browseErrorLoading => 'सद्या जायराती लोड करूंक जाल्यो नात';

  @override
  String get browseSelectCategoryHint => 'खास फिल्टरां खातीर उप-वर्ग निवडात';

  @override
  String browseResultsCount(int count) {
    return '$count निकाल';
  }

  @override
  String get browseSortNewest => 'नवीन';

  @override
  String get browseSortNearest => 'लागींचे';

  @override
  String get browseSortPriceAsc => 'मोल: उणें ते चड';

  @override
  String get browseSortPriceDesc => 'मोल: चड ते उणें';

  @override
  String get browseSortRelevance => 'सुसंगतताय';

  @override
  String get browseSortBestValue => 'बरें मोल';

  @override
  String get browseSortMostSaved => 'चड जतन केल्लें';

  @override
  String get browseSortSubtitleBestValue =>
      'योग्य मोल, अंतर आनी विस्वासाचो समतोल';

  @override
  String get browseSortSubtitleNewest => 'सद्याच पोस्ट केल्लें पयलीं';

  @override
  String get browseSortSubtitleNearest => 'लागींच्यो जायराती पयलीं';

  @override
  String get browseSortSubtitlePriceAsc => 'उण्या मोलाचें पयलीं';

  @override
  String get browseSortSubtitlePriceDesc => 'चड मोलाचें पयलीं';

  @override
  String get browseSortSubtitleRelevance => 'कीवर्ड बरोबर जुळपी पयलीं';

  @override
  String get browseSortSubtitleMostSaved => 'खरेदीदारांनी चड जतन केल्लें';

  @override
  String get browseRailRecentlyViewed => 'हालींच पळयिल्लें';

  @override
  String get browseRailBecauseYouSaved => 'तुमी जतन केल्ल्या कारणान';

  @override
  String get browseReset => 'मुळार';

  @override
  String get browseDistanceAndArea => 'अंतर आनी वाठार';

  @override
  String get browseOffAnyArea => 'बंद (खंयचोय वाठार)';

  @override
  String get browseListingType => 'जायरातीचो प्रकार';

  @override
  String get browseListingTypeSale => 'विक्री';

  @override
  String get browseListingTypeRent => 'भाडें';

  @override
  String get browseListingTypeFree => 'फुकट';

  @override
  String get browseCondition => 'स्थिती';

  @override
  String get browseByCategory => 'वर्गा प्रमाण पळयात';

  @override
  String get browsePickSubCategoryHint =>
      'आनीक खास फिल्टरां खातीर उप-वर्ग निवडात';

  @override
  String get browseApplyFilters => 'फिल्टर लागू करात';

  @override
  String get browseDistance => 'अंतर';

  @override
  String compareTitleWithCount(int count) {
    return 'तुलना ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'मापदंड';

  @override
  String get compareDiffOnlyLabel => 'फकत फरक ठळक करात';

  @override
  String get compareCrossModeWarning =>
      'वेगळ्या मोडांतल्या वस्तूंची तुलना करता — समान दर, अंतर आनी विश्वसनीयता मापदंड दाखयता.';

  @override
  String get compareMaxFourToast =>
      'एका वेळार चडांत चड 4 वस्तूंची तुलना करूं येता';

  @override
  String get compareCrossModeToast => 'वेगळ्या मोडांतली वस्त जोडली';

  @override
  String get compareCopyAiPrompt => 'AI प्रॉम्प्ट कॉपी करात';

  @override
  String get comparePromptCopied =>
      'Claude / ChatGPT खातीर प्रॉम्प्ट कॉपी जालो';

  @override
  String get compareClearTray => 'पुसात';

  @override
  String get compareEmptyTitle =>
      'शेजारा शेजारा तुलना करपाक 2 ते 4 जाहिराती निवडात';

  @override
  String get compareEmptySubtitle =>
      'हांगा जोडपाक खंयच्याय जाहिरातीचेर तुलना चिन्हाचेर टॅप करात.';

  @override
  String get compareBrowseListings => 'जाहिराती पळयात';

  @override
  String get compareRetry => 'परत प्रयत्न करात';

  @override
  String get compareLoadError => 'तुलना तक्तो लोड करपाक जमलो ना';

  @override
  String get compareRowPrice => 'दर';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'अंतर';

  @override
  String get compareRowCondition => 'स्थिती';

  @override
  String get compareRowLocality => 'वाठार';

  @override
  String get compareRowSeller => 'विक्रेतो';

  @override
  String get compareRowVerdict => 'योग्य दर';

  @override
  String get compareBestBadge => 'सर्वोत्तम';

  @override
  String get compareSoldBadge => 'विकली';

  @override
  String get dealsTitle => 'व्यवहार';

  @override
  String get dealsRoleAll => 'सगळे';

  @override
  String get dealsRoleBuying => 'विकत घेवप';

  @override
  String get dealsRoleSelling => 'विकप';

  @override
  String get dealsStatusOpen => 'उगते';

  @override
  String get dealsStatusArchived => 'संग्रहीत';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'फिल्टर: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count प्रलंबित AI मंजुऱ्यो',
      one: '1 प्रलंबित AI मंजुरी',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'तपासात';

  @override
  String get dealsEmptyAllTitle => 'अजून खंयचींच संभाषणां नात';

  @override
  String get dealsEmptyAllSubtitle =>
      'विकत घेवपाक वा विकपाक लागींच्या खंयच्याय जाहिरातींतल्यान चॅट सुरू करात.';

  @override
  String get dealsEmptyBuying => 'अजून विकत घेवपाचीं चॅट्स नात';

  @override
  String get dealsEmptySelling => 'अजून विकपाचीं चॅट्स नात';

  @override
  String get dealsEmptyArchived => 'संग्रहीत चॅट्स नात';

  @override
  String get dealsExploreNearby => 'लागींचें सोदात';

  @override
  String get dealsArchivedToast => 'संभाषण संग्रहीत केलें';

  @override
  String get dealsUndo => 'परत घेयात';

  @override
  String get dealsArchive => 'चॅट संग्रहीत करात';

  @override
  String get dealsBlockUser => 'वापरपी ब्लॉक करात';

  @override
  String get dealsReport => 'तक्रार करात';

  @override
  String get dealsMarkSold => 'विकले म्हूण नोंद करात';

  @override
  String get dealsBlockedBanner =>
      'तुमी ह्या संभाषणांत आतां संदेश धाडूंक शकनात.';

  @override
  String get dealsBlockConfirmTitle => 'ह्या वापरप्याक ब्लॉक करचो?';

  @override
  String get dealsReportSubmitted => 'तक्रार सादर जाली. देव बरें करूं.';

  @override
  String get dealsCancel => 'रद्द करात';

  @override
  String get dealsConfirm => 'निश्चित करात';

  @override
  String get dealsSubmit => 'सादर करात';

  @override
  String get dealsRetry => 'परत यत्न करात';

  @override
  String get dealsTapToRetry => 'परत यत्न करपाक टॅप करात';

  @override
  String get dealsTypeMessageHint => 'संदेश बरयात...';

  @override
  String get dealsTypingLabel => 'बरयता...';

  @override
  String get dealsPhotoLabel => 'फोटो';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox त सुरक्षीतपणान संभाषण सुरू करात';

  @override
  String get dealsScamWarningDefault =>
      'सुरक्षा शिटकावणी: केन्नाच आगावू पयशे दिवं नाकात वा OTP/पेमेंट QR शेअर करूं नाकात.';

  @override
  String get dealsLoadError => 'संभाषणां लोड करूंक जमले ना';

  @override
  String get dealsReconnecting => 'लायव्ह चॅट परत जोडटा...';

  @override
  String get dealsQuickReplySeller1 => 'हय, अजून उपलब्ध आसा!';

  @override
  String get dealsQuickReplySeller2 => 'तुमकां केन्ना तपासणी करूंक आवडटलें?';

  @override
  String get dealsQuickReplySeller3 => 'मात्सो दर कमी जातलो';

  @override
  String get dealsQuickReplySeller4 => 'लागींच्या सार्वजनिक जाग्यार मेळूं येता';

  @override
  String get dealsQuickReplyBuyer1 => 'हें अजून उपलब्ध आसा काय?';

  @override
  String get dealsQuickReplyBuyer2 => 'तुमचें निमाणें मोल कितें?';

  @override
  String get dealsQuickReplyBuyer3 => 'आमी आयज मेळूं येता काय?';

  @override
  String get dealsQuickReplyBuyer4 => 'तुमी आनीक फोटो शेअर करूंक शकतात काय?';

  @override
  String get dealsAiApprovals => 'AI मंजुऱ्यो';

  @override
  String get dealsFocusAddedToast => 'मुख्य लक्ष व्यवहारांत हालयलें';

  @override
  String get dealsFocusRemovedToast => 'मुख्य लक्ष व्यवहारांतल्यान काडलें';

  @override
  String get dealsOutOfFocusAddedToast => 'लक्षाभायर व्यवहारांत हालयलें';

  @override
  String get dealsOutOfFocusRemovedToast => 'सगळ्या संभाषणांनी परत हाडलें';

  @override
  String get dealsAllConversations => 'सगळीं संभाषणां';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'मुख्य लक्ष व्यवहार ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'मुख्य लक्ष व्यवहार · हांगा पिन करपाक खंयच्याय चॅटाचेर ☆ टॅप करात';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'लक्षाभायर व्यवहार ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'मास्क्ड रिले कॉल ब्रिज तयार ($scheme: रिले)';
  }

  @override
  String get dealsOfferAmountLabel => 'ऑफर रक्कम (₹)';

  @override
  String get dealsOfferNoteLabel => 'बदलाप वा पिकअप टीप (ऐच्छिक)';

  @override
  String get dealsNoSafeMeetSpots =>
      'ह्या सुवातीखातीर अजून सुरक्षीत मेळपाचे जागे मेळूंक नात.';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI च्या आदारान तुमच्या लागींचे सुरक्षीत मेळपाचे जागे सोदता...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'जाहिरात परिसरा लागीं सुचयिल्ले: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'तुमच्या लागीं सुचयिल्ले: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'भेटीची टीप (ऐच्छिक)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot भेट सुचयात';

  @override
  String get dealsIdVerified => 'ओळखपत्र पडताळलेले';

  @override
  String get dealsVerifiedDealer => 'पडताळलेले डीलर';

  @override
  String get dealsPhoneVerified => 'फोन पडताळलेले';

  @override
  String get dealsMakeOffer => 'ऑफर दियात';

  @override
  String get dealsScheduleVisit => 'भेट थारायात';

  @override
  String get dealsStageToggle => 'व्यवहार टप्पो';

  @override
  String get dealsIcsCopied => 'कॅलेंडर आमंत्रण (.ics) क्लिपबोर्डार कॉपी केलें';

  @override
  String get dealsSafetySummaryCopied =>
      'शेअर करपाक सुरक्षा प्रवास सारांश कॉपी केलो';

  @override
  String get dealsOfferAccepted => 'मानली';

  @override
  String get dealsOfferDeclined => 'नकारली';

  @override
  String get dealsOfferWithdrawn => 'परत घेतली';

  @override
  String get dealsOfferExpired => 'मुदत सोंपली';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours व. $minutes मि. सोंपतलें';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes मि. सोंपतलें';
  }

  @override
  String get dealsScamBannerTitle =>
      'सुरक्षीत रावात — केन्नाच आगावू पयशे दिवं नाकात';

  @override
  String get dealsScamBannerBody =>
      'केन्नाच UPI आगावू पयशे धाडूंक नाकात, पयशे घेवपाक पेमेंट QR स्कॅन करूं नाकात, वा OTP कोड शेअर करूं नाकात.';

  @override
  String get dealsSpotPoliceAid => 'पोलीस मदत केंद्र';

  @override
  String get dealsSpotMetro => 'मेट्रो स्टेशन';

  @override
  String get dealsSpotMall => 'शॉपिंग मॉल';

  @override
  String get dealsSpotTechparkGate => 'टेकपार्क गेट';

  @override
  String get dealsSpotFuelStation => 'पेट्रोल पंप';

  @override
  String get dealsSpotPublicLandmark => 'सार्वजनिक खूण';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters मी';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km KM';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox सुरक्षा प्रवास सारांश\n• वस्त: $listingTitle\n• भेट कोणाकडेन: $counterpartyName\n• वेळ: $formattedIst\n• सुवात: $location$spotTag\n• स्थिती: $status\nसुरक्षा याद: सार्वजनिक/CCTV वाठारांतच मेळात. केन्नाच UPI आगावू पयशे दिवं नाकात वा OTP शेअर करूं नाकात.';
  }

  @override
  String get dealsTimelineInquiry => 'चौकशी';

  @override
  String get dealsTimelineNegotiating => 'वाटाघाटी';

  @override
  String get dealsTimelineVisitScheduled => 'भेट थारायली';

  @override
  String get dealsTimelineAgreed => 'मानून घेतलें';

  @override
  String get dealsTimelineCompleted => 'पूर्ण';

  @override
  String get dealsChatOnly => 'फक्त चॅट';

  @override
  String get dealsMaskedCall => 'मास्क्ड कॉल';

  @override
  String get dealsCallsDisabledSemantics => 'कॉल्स बंद — फक्त चॅट मोड';

  @override
  String get dealsMaskedCallSemantics => 'गोपनीयता-सुरक्षीत मास्क्ड कॉल करात';

  @override
  String get dealsSafetyWarningLabel => 'सुरक्षा शिटकावणी';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'व्यवहार प्रगती टप्पो: $stage';
  }

  @override
  String get dealsTimelineTitle => 'व्यवहार वेळापत्रक';

  @override
  String get dealsCancelled => 'रद्द केलें';

  @override
  String get dealsOfferDraft => 'मसुदा ऑफर';

  @override
  String get dealsOfferYours => 'तुमची ऑफर';

  @override
  String get dealsOfferReceived => 'मेळिल्ली ऑफर';

  @override
  String get dealsOfferSend => 'ऑफर धाडात';

  @override
  String get dealsOfferAccept => 'मानून घेयात';

  @override
  String get dealsOfferCounter => 'प्रतिऑफर';

  @override
  String get dealsOfferDecline => 'नकारात';

  @override
  String get dealsOfferWithdraw => 'परत घेयात';

  @override
  String get dealsVisitConfirmed => 'निश्चित';

  @override
  String get dealsVisitNoShow => 'आले नात';

  @override
  String get dealsVisitCompleted => 'पूर्ण';

  @override
  String get dealsVisitRescheduled => 'वेळ बदल्ली';

  @override
  String get dealsVisitProposed => 'सुचयिल्ली';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'निवडिल्लें SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'निश्चित केल्या उपरांत अचूक पत्तो दिसतलो';

  @override
  String get dealsPrivacyHidden =>
      'भेट निश्चित जायमेरेन अचूक पत्तो लिपिल्लो आसतलो';

  @override
  String get dealsVisitScheduleLabel => 'भेट वेळापत्रक';

  @override
  String get dealsVisitScheduledTitle => 'थारायिल्ली भेट';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'कारण: $reason';
  }

  @override
  String get dealsVisitConfirm => 'भेट निश्चित करात';

  @override
  String get dealsVisitReschedule => 'वेळ बदलात';

  @override
  String get dealsVisitAddToCalendar => 'कॅलेंडरांत जोडात (.ics)';

  @override
  String get dealsVisitShareSafety => 'सुरक्षा प्रवास शेअर करात';

  @override
  String get exploreListView => 'वळेरी दृश्य';

  @override
  String get exploreSearchThisArea => 'हो वाठार सोदात';

  @override
  String get exploreMoreFilters => 'चड';

  @override
  String get exploreAllSubCategories => 'सगळे';

  @override
  String get exploreMyLocation => 'म्हजें ठिकाण';

  @override
  String get exploreRadiusTitle => 'सोद अंतर आनी वाठार';

  @override
  String get exploreApplyRadius => 'लागू करात';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'सगळो भारत';

  @override
  String get exploreStateScopeLabel => 'राज्य';

  @override
  String get exploreSelectStateHint => 'राज्य निवडात';

  @override
  String get exploreHideBannerTooltip => 'लिपयात';

  @override
  String get exploreSearchAllIndia => 'सगळ्या भारतांत सोदात';

  @override
  String exploreWidenToKm(int km) {
    return '$km km मेरेन वाडयात';
  }

  @override
  String get exploreOfflineCachedBanner => 'ऑफलाइन — कॅश केल्लो वाठार दाखयता';

  @override
  String get exploreEmptyTitle => 'सध्या ह्या वाठारांत जाहिराती नात';

  @override
  String get exploreClearFilters => 'फिल्टर काडात';

  @override
  String exploreListingsInView(int count) {
    return 'दिसपी $count जाहिराती';
  }

  @override
  String get exploreExactPlotBoundary => 'प्लॉटची नेमकी शीम';

  @override
  String get exploreApproximatePrivacyRing => 'अंदाजे ठिकाण';

  @override
  String get exploreRetry => 'परत प्रयत्न करात';

  @override
  String get exploreErrorLoadingMap => 'सध्या नकाशा निकाल अपडेट करपाक जमले ना';

  @override
  String get exploreTechnoparkFallbackHint => 'Technopark वाठार दाखयता';

  @override
  String get explorePriceVerdictGood => 'बरो दर';

  @override
  String get explorePriceVerdictFair => 'योग्य दर';

  @override
  String get explorePriceVerdictHigh => 'चड दर';

  @override
  String get explorePriceVerdictUnknown => 'अंदाज ना';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'तुमच्या ठिकाणार केंद्रित करपाक डिव्हायसाचें लोकेशन (GPS) चालू करात.';

  @override
  String get exploreGpsPermissionBlocked =>
      'तुमच्या लागींच्यो जाहिराती दाखोवपाक लोकेशन परवानगी दियात.';

  @override
  String get exploreGpsAcquireFailed => 'सध्या GPS लोकेशन मेळोवपाक जमले ना.';

  @override
  String get exploreSettings => 'सेटिंग्ज';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'ह्या ठिकाणा खातीर अजून सुरक्षित भेट जागें मेळूंक नात.';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI च्या मदतीन तुमच्या लागीं सुरक्षित भेट जागें सोदता...';

  @override
  String get exploreLassoAreaApplied => 'सोदाक कस्टम बहुभुज वाठार लागू केलो';

  @override
  String get exploreClusterFree => 'फुकट';

  @override
  String get exploreDistance => 'अंतर';

  @override
  String get exploreHeatmap => 'हीटमॅप';

  @override
  String get exploreDrawArea => 'वाठार काडात';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI क विचारात';

  @override
  String get exploreZoomToPlot => 'प्लॉटार झूम करात';

  @override
  String get exploreZoomToAd => 'जाहिरातीर झूम करात';

  @override
  String get exploreZoomBack => 'परत झूम आउट';

  @override
  String get exploreZoomInBannerTitle => 'ह्या व्हड वाठारांत खूब जाहिराती आसात';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount मदल्यो $shownCount जाहिराती दाखयता. सगळ्यो जाहिराती नेमक्यो पळोवपाक झूम इन करात.';
  }

  @override
  String get exploreDismiss => 'बंद करात';

  @override
  String get exploreZoomIn => 'झूम इन';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'सगळ्यो पळयात ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'दर हीटमॅप';

  @override
  String get exploreHeatmapLow => 'कमी';

  @override
  String get exploreHeatmapHigh => 'चड';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'गोपनीयते खातीर $suppressedCount वाठार लिपयल्यात (< $threshold तुलना)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'फकत $threshold+ तुलना आशिल्ल्या वाठारां खातीर दाखयता';
  }

  @override
  String get exploreHeatmapHideOverlay => 'ओव्हरले लिपयात';

  @override
  String get exploreHeatmapShowOverlay => 'ओव्हरले दाखयात';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'वाठार निवडलो ($count बिंदू)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'नकाशाचेर वाठार काडात ($count बिंदू)';
  }

  @override
  String get exploreLassoUndo => 'मागीर वचात';

  @override
  String get exploreLassoCloseShape => 'आकार बंद करात';

  @override
  String get exploreLassoClear => 'पुसात';

  @override
  String get exploreLassoSaveArea => 'हो वाठार सेव करात';

  @override
  String get exploreSafeMeetSpotSemantics => 'SafeMeetSpot निवडात';

  @override
  String get exploreSafeMeetSpotHeader => 'तुमच्या लागींचे SafeMeetSpots';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV वा सुरक्षा आशिल्लो उजवाडाचो सार्वजनिक जागो निवडात.';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'ह्या फिल्टराक कोणतेच SafeMeetSpots जुळनात.';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'बंद (नकाशा वाठार)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox वरवीं काडिल्लो';

  @override
  String get listingNegotiable => 'उलोवपाक येता';

  @override
  String get listingOpenToExchange => 'अदलाबदल करूंक तयार';

  @override
  String get listingSoldBanner => 'ही वस्त विकल्या. सकयल सारक्यो यादी पळयात.';

  @override
  String get listingReservedBanner => 'ही यादी सद्या राखीव दवरल्या.';

  @override
  String get listingUnavailableTitle => 'ही यादी आतां उपलब्ध ना';

  @override
  String get listingBrowseNearby => 'लागींच्यांत सोदात';

  @override
  String get listingRetry => 'परत यत्न करात';

  @override
  String get listingApproxLocationCaption =>
      'अंदाजी वाठार — विकपी सुरक्षेखातीर अचूक पत्तो लिपयला';

  @override
  String get listingPlotBoundaryCaption => 'जमनीची शीम रेश';

  @override
  String get listingSpecificationsTitle => 'खास वैशिश्ट्यां';

  @override
  String get listingDescriptionTitle => 'विवरण';

  @override
  String get listingSimilarListingsTitle => 'सारक्यो यादी';

  @override
  String get listingSellerCardTitle => 'विकपी';

  @override
  String get listingViewProfile => 'प्रोफायल पळयात';

  @override
  String get listingChatWithSeller => 'विकप्याकडेन गजाल करात';

  @override
  String get listingSave => 'जतन करात';

  @override
  String get listingSaved => 'जतन केलें';

  @override
  String get listingReport => 'यादीची कागाळ करात';

  @override
  String get listingReportSubmitted => 'कागाळ नोंद जाली. देव बरें करूं.';

  @override
  String get listingCancel => 'रद्द करात';

  @override
  String get listingSubmit => 'धाडात';

  @override
  String get listingDetailsOptional => 'अधिक माहिती (ऐच्छिक)';

  @override
  String get listingAreaConverterTitle => 'क्षेत्रफळ आनी एकक दर';

  @override
  String get listingEmiEstimatorTitle => 'अंदाजी EMI गणकयंत्र';

  @override
  String get listingEmiMonthlyLabel => 'म्हयन्याचो EMI';

  @override
  String get listingDownPaymentLabel => 'डाउन पेमेंट';

  @override
  String get listingInterestRateLabel => 'व्याज दर';

  @override
  String get listingTenureLabel => 'कालावधी';

  @override
  String get listingGadgetCalloutsTitle => 'मुख्य वैशिश्ट्यां';

  @override
  String get listingBatteryHealth => 'बॅटरी स्थिती';

  @override
  String get listingBillAvailable => 'मूळ बिल';

  @override
  String get listingBoxAvailable => 'मूळ बॉक्स';

  @override
  String get listingWarrantyLabel => 'वॉरंटी';

  @override
  String get listingPickupSizeLabel => 'पिकअप आकार';

  @override
  String get listingReasonScam => 'फसवणूक';

  @override
  String get listingReasonMisleading => 'चुकीची माहिती';

  @override
  String get listingReasonOffensive => 'आक्षेपार्ह मजकूर';

  @override
  String get listingReasonOther => 'हेर';

  @override
  String get listingAskQuestionTitle => 'सार्वजनिक प्रस्न विचारात';

  @override
  String get listingAskQuestionHint =>
      'देखीक: मूळ बिल वा सर्व्हिस इतिहास आसा काय?';

  @override
  String get listingPostQuestion => 'प्रस्न पोस्ट करात';

  @override
  String get listingYou => 'तुमी';

  @override
  String get listingReasonProhibitedItem => 'बंदी आशिल्ली वस्त';

  @override
  String get listingReasonWrongCategory => 'चुकीचो वर्ग';

  @override
  String get listingReasonDuplicate => 'दुय्यम जाहिरात';

  @override
  String get listingReasonAlreadySold => 'पयलींच विकल्या';

  @override
  String get listingReportSheetSubtitle =>
      'एक कारण निवडात. कागाळ केल्ल्यो जाहिराती तुमच्या फीडांतल्यान रोखड्योच लिपयतात.';

  @override
  String get listingReportSubmitError =>
      'सद्या कागाळ नोंद करूंक जमूंक ना. उपकार करून परत यत्न करात.';

  @override
  String get listingReportSubmittedTitle => 'कागाळ नोंद जाली';

  @override
  String get listingReportSubmittedHiddenBody =>
      'कागाळ नोंद जाली — ही जाहिरात तुमच्या फीडांतल्यान लिपयल्या.';

  @override
  String get listingReportQuarantinedBody =>
      'सुरक्षा तपासणेखातीर ही जाहिरात तात्पुरती बंद दवरल्या.';

  @override
  String get listingBlockSellerError => 'सद्या विकप्याक ब्लॉक करूंक जमूंक ना.';

  @override
  String get listingBlockSeller => 'विकप्याक ब्लॉक करात';

  @override
  String get listingDone => 'जालें';

  @override
  String get listingSellerBlockedSnackbar =>
      'विकप्याक ब्लॉक केलो. तांच्यो जाहिराती तुमकां आतां दिसच्यो नात.';

  @override
  String get listingFallbackBandExplanation =>
      'लागींच्या सारक्या यादींवरवीं अंदाज काडला.';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'एकूण मोल: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'एकूण मोल: $qty खातीर $exactTotal';
  }

  @override
  String get listingAskAi => 'AI क विचारात';

  @override
  String listingSellerSoldCount(int count) {
    return '$count विकले';
  }

  @override
  String get listingPhoneVerified => 'फोन प्रमाणित';

  @override
  String get listingEmailVerified => 'ईमेल प्रमाणित';

  @override
  String get listingIdVerified => 'ID प्रमाणित';

  @override
  String get listingVerifiedDealer => 'प्रमाणित डीलर';

  @override
  String get listingVerified => 'प्रमाणित';

  @override
  String get listingFairPriceWhy => 'कित्याक?';

  @override
  String get listingFairPriceWhyTitle => 'ह्या मोलाचो अंदाज कसो काडटात';

  @override
  String listingFairPriceComparables(int count) {
    return '$count तुळनात्मक';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km त्रिज्या';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'निमाणे $days दीस';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'मध्यांक: $median';
  }

  @override
  String get listingGotIt => 'समजलें';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'मोलाचो इतिहास ($count)';
  }

  @override
  String get listingPriceEventListed => 'यादींत घातलें';

  @override
  String get listingPriceEventDropped => 'मोल देंवलें';

  @override
  String get listingPriceEventRaised => 'मोल वाडलें';

  @override
  String get listingPriceEventRelisted => 'परत यादींत घातलें';

  @override
  String get listingPriceEventStatusUpdated => 'स्थिती अद्ययावत केली';

  @override
  String listingQaTitle(int count) {
    return 'सार्वजनिक प्रस्न-जाप ($count)';
  }

  @override
  String get listingQaEmpty =>
      'अजून प्रस्न नात. विकप्याक सार्वजनिक प्रस्न विचारात.';

  @override
  String get listingQaOwnerBadge => 'मालक';

  @override
  String get listingQaAskButton => 'प्रस्न विचारात';

  @override
  String get listingInspectedBadge => 'तपासल्लें';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score तपासणी मुद्दे उत्तीर्ण';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'भागीदार: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'तपासणी अहवाल पळयात';

  @override
  String get meHubTitle => 'हांव';

  @override
  String get meGuestTitle => 'Sell-Ox चेर येवकार';

  @override
  String get meGuestSubtitle =>
      'जाहिराती घालपाक, मोल देंवप पळोवपाक आनी सुरक्षीत चॅट करपाक सायन इन करात.';

  @override
  String get meSignInCta => 'सायन इन / खातें तयार करात';

  @override
  String get meEditProfile => 'बदलात';

  @override
  String get meEditProfileTitle => 'प्रोफायल बदलात';

  @override
  String get meDisplayNameLabel => 'दिसपी नांव';

  @override
  String get meSave => 'जतन करात';

  @override
  String get meCancel => 'रद्द करात';

  @override
  String get meViewPublicProfile => 'खरेदीदारांक दिसता तशें पळयात';

  @override
  String get mePhoneVerified => 'फोन';

  @override
  String get meEmailVerified => 'ईमेल';

  @override
  String get meIdVerified => 'वळख पटायल्या';

  @override
  String get meProBadge => 'प्रो';

  @override
  String get meVerifyPhoneNudge =>
      'जाहिराती उजवाडावपाक मोबायल नंबर पडताळून पळयात';

  @override
  String get meStatActive => 'सक्रिय';

  @override
  String get meStatSold => 'विकल्या';

  @override
  String get meStatRating => 'रेटिंग';

  @override
  String get meStatAvgReply => 'सरासरी जाप';

  @override
  String get meStatViews => 'पळोवण्यो';

  @override
  String get meStatChats => 'चॅट्स';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit मदल्यो $used सक्रिय जाहिराती वापरल्यात';
  }

  @override
  String get meQuotaFull =>
      'सक्रिय मर्यादा जाली — एक वस्त विकली म्हणून खूण करात वा अपग्रेड करात';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP ऑनलायन · $pats PATs · आयज $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude वा Gemini जोडपाक टॅप करात';

  @override
  String mePendingActions(int count) {
    return '$count मान्यतायेची वाट पळयतात';
  }

  @override
  String get meTileListings => 'म्हज्यो जाहिराती';

  @override
  String get meTileReferrals => 'रेफर करात आनी फुकट बूस्ट';

  @override
  String get meTileSaved => 'जतन केल्ल्यो';

  @override
  String get meTileAlerts => 'सूचना';

  @override
  String get meTileAi => 'तुमचें AI जोडात';

  @override
  String get meTileVerification => 'पडताळणी';

  @override
  String get meTileNotifications => 'नोटीफिकेशन';

  @override
  String get meTileSettings => 'सेटिंग्ज';

  @override
  String get meTileAssistant => 'AI सहाय्यक';

  @override
  String get meTileAgentApprovals => 'एजंट कृती मान्यतायो';

  @override
  String get meReferralBannerTitle => 'रेफर करात आनी फुकट जाहिरात बूस्ट मेळयात';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'म्हयन्याची मर्यादा: $monthlyLimit जाहिराती (दरेक मित्राक +5) · $boostCredits फुकट 5-दीस बूस्ट';
  }

  @override
  String get meMyListingsTitle => 'म्हज्यो जाहिराती';

  @override
  String get meNewListing => 'नवी जाहिरात';

  @override
  String get meRetry => 'परतून यत्न करात';

  @override
  String get meLoadError => 'जाहिराती लोड करपाक जमलें ना';

  @override
  String get meActionFailed => 'कृती अपेशी जाली. उपकार करून परतून यत्न करात.';

  @override
  String get meStatusActive => 'सक्रिय';

  @override
  String get meStatusDraft => 'मसुदो';

  @override
  String get meStatusPendingReview => 'पडताळणी प्रलंबित';

  @override
  String get meStatusPaused => 'थांबयल्या';

  @override
  String get meStatusReserved => 'राखीव';

  @override
  String get meStatusSold => 'विकल्या';

  @override
  String get meStatusExpired => 'मुदत सोंपल्या';

  @override
  String get meStatusRemoved => 'काडून उडयल्या';

  @override
  String get meStatusRejected => 'नकारल्या';

  @override
  String get meStatusUnknown => 'अज्ञात';

  @override
  String get meEmptyActive => 'अजून सक्रिय जाहिराती नात';

  @override
  String get meEmptyDraft => 'कसलेच मसुदे जतन केल्ले नात';

  @override
  String get meEmptyPendingReview => 'पडताळणी खाला कांयच ना';

  @override
  String get meEmptyPaused => 'थांबयल्ल्यो जाहिराती नात';

  @override
  String get meEmptyReserved => 'राखीव जाहिराती नात';

  @override
  String get meEmptySold =>
      'तुमी विकली म्हणून खूण केल्ल्यो वस्तू हांगा दिसतल्यो';

  @override
  String get meEmptyExpired => 'मुदत सोंपिल्ल्यो जाहिराती नात';

  @override
  String get meEmptyDefault => 'जाहिराती मेळ्ळ्यो नात';

  @override
  String meExpiresInDays(int days) {
    return '$days दिसांनी मुदत सोंपता';
  }

  @override
  String get meActionEdit => 'बदलात';

  @override
  String get meActionPublish => 'उजवाडायात';

  @override
  String get meActionPause => 'थांबयात';

  @override
  String get meActionResume => 'परतून सुरू';

  @override
  String get meActionReserve => 'राखीव करात';

  @override
  String get meActionMarkSold => 'विकली करात';

  @override
  String get meActionRenew => 'नवीन करात';

  @override
  String get meActionRelist => 'परतून घालात';

  @override
  String get meActionReleaseReservation => 'राखीवपण काडात';

  @override
  String get meActionDuplicate => 'प्रत करात';

  @override
  String get meActionDelete => 'काडात';

  @override
  String get meActionBoost => 'बूस्ट';

  @override
  String get meMarkSoldTitle => 'जाहिरात विकली म्हणून खूण करात';

  @override
  String get meSoldOutsideOption => 'Sell-Ox भायर विकल्या';

  @override
  String get meSoldPriceLabel => 'विक्री मोल (₹, पर्यायी)';

  @override
  String get meConfirmMarkSold => 'विकली निश्चित करात';

  @override
  String get meDeleteTitle => 'ही जाहिरात काडून उडोवची?';

  @override
  String get meDeleteMessage => 'ही जाहिरात सोद आनी नकाशांतल्यान काडून उडयतले.';

  @override
  String get meBatchDraftsButton => 'बॅच मसुदे';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title खातीर $days-दिसांचो फुकट रेफरल बूस्ट सुरू जालो!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'पैसे दिवन बूस्ट चेकआऊट बेगीन येता — फुकट बूस्ट मेळोवपाक मित्रांक आमंत्रित करात.';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count डीलर मसुदे तयार केले';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'रेफरल कोड $code कॉपी जालो!';
  }

  @override
  String get meReferralCodeInvalid => 'वैध रेफरल कोड घालात (देखीक SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'रेफरल कोड यशस्वीपणान लागलो!';

  @override
  String get meReferralCodeApplyError => 'रेफरल कोड लावपाक जमलें ना.';

  @override
  String get meReferralLoadError => 'रेफरल इनामां लोड करपाक जमलें ना';

  @override
  String get meReferralMilestonesTitle => '3-पांवड्यांची इनाम मर्यादा';

  @override
  String get meReferralRecentTitle => 'हालींचे रेफरल';

  @override
  String get meReferralHeroTitle =>
      'मित्रांक आमंत्रित करात आनी फुकट बूस्ट मेळयात';

  @override
  String get meReferralHeroSubtitle =>
      'जेन्ना तुमचे मित्र Sell-Ox चेर येतात आनी तांचो फोन पडताळून पळयतात, तेन्ना तुमकां दरेक मित्रा फाटल्यान +5 जाहिराती/म्हयनो (255 मेरेन) आनी दरेक 3ऱ्या मित्रा फाटल्यान 3 फुकट 5-दीस बूस्ट मेळटात!';

  @override
  String get meReferralYourCodeLabel => 'तुमचो रेफरल कोड';

  @override
  String get meReferralCopyCode => 'कोड कॉपी';

  @override
  String get meReferralShareInviteLink => 'आमंत्रण लिंक वांटात';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp वरवीं वांटात';

  @override
  String get meReferralLiveRewardsTitle => 'तुमचीं थेट इनामां';

  @override
  String get meReferralMonthlyAdLimitLabel => 'म्हयन्याची जाहिरात मर्यादा';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / म्हयनो';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '$expiry मेरेन +$bonus/म्हयनो बोनस सक्रिय';
  }

  @override
  String get meReferralBaseLimitSubtitle =>
      '5 जाहिराती / म्हयनो + दरेक मित्राक 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'फुकट $days-दीस बूस्ट क्रेडिट';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count उपलब्ध';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return 'उगडिल्ल्या $total मधले';
  }

  @override
  String get meReferralVerifiedLabel => 'पडताळणी केल्ले रेफरल';

  @override
  String meReferralJoinedCount(int count) {
    return '$count सामील जाले';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count फोन पडताळणी प्रलंबित';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'फोन पडताळणी केल्ले मित्र';

  @override
  String get meReferralClaimTitle => 'मित्राचो रेफरल कोड वापरात';

  @override
  String get meReferralClaimSubtitle =>
      'तुमच्या मित्रान वांटिल्लो SX-XXXXXX आमंत्रण कोड घालात.';

  @override
  String get meReferralCodeFieldLabel => 'रेफरल कोड';

  @override
  String get meReferralApplyCode => 'कोड लायात';

  @override
  String meReferralReferredWith(String code) {
    return 'ह्या कोडान रेफर केलें: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'उगडलें ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'चलू आसा ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'लॉक आसा';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'पांवडो $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry मेरेन सक्रिय';
  }

  @override
  String get meReferralStatusVerified => 'पडताळला';

  @override
  String get meReferralStatusPendingPhone => 'फोन प्रलंबित';

  @override
  String get meBoostPlan3d => '3-दीस बूस्ट';

  @override
  String get meBoostPlan7d => '7-दीस बूस्ट';

  @override
  String get meBoostPlanTop7d => 'मुखेल जागो (7 दीस)';

  @override
  String get meComingSoon => 'बेगीन येता';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'प्रचारित जाहिराती दरेक पानाचेर <= $maxPerPage मेरेन मर्यादीत आसात.';
  }

  @override
  String get mePromoted => 'प्रचारित';

  @override
  String get meBoostListing => 'जाहिरात बूस्ट';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'पैसे दिवन बूस्ट चेकआऊट · बेगीन येता';

  @override
  String mePriceDropTitle(String amount) {
    return 'चड खरेदीदारां मेरेन पावपाक मोल $amount न कमी करात';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'सुचोवणी: $suggested • $watchers पळोवप्यांक कळयता.';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'सुचयल्लें मोल: $suggested';
  }

  @override
  String get mePriceDropApply => 'मोल कमी करात';

  @override
  String get mePriceDropDismiss => 'काडून उडयात';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-दीस फुकट रेफरल बूस्ट';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'मित्रांक रेफर करून 5 फुकट 5-दीस जाहिरात बूस्ट मेळयात!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'फुकट · 1 बूस्ट क्रेडिट वापरता · $available उरले';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'तुमचे जाहिरातीक $days पुराय दीस भांगराचो प्रचारित बॅज आनी ब्राउझ आनी सोदांत मुखेल जागो मेळटा.';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-दीस फुकट बूस्ट सुरू करात';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'मुखेल स्थानिक दिसण्या सह 5 फुकट 5-दीस प्रचारित बूस्ट उगडपाक 3 पडताळणी केल्ल्या मित्रांक रेफर करात.';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 मित्रांक रेफर केलें';
  }

  @override
  String get meReferralBoostShareNow => 'आमंत्रण लिंक आतांच वांटात';

  @override
  String get meReferralBoostViewMilestones => 'रेफरल मर्यादा पळयात';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'पैसे दिवन बूस्ट योजना (3-दीस / 7-दीस / मुखेल जागो)';

  @override
  String get meBatchQueueSemantics => 'डीलर बॅच मसुदो पडताळणी रांग';

  @override
  String get meBatchQueueTitle => 'बॅच मसुदो रांग';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'बॅच आयात दरेक सादरीकरणाक <= $max मसुद्यां मेरेन मर्यादीत आसा ($total लोड जाले). मुखार वचपाक $excess काडात.';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count निवडले';
  }

  @override
  String get meBatchQueueClearSelection => 'निवड पुसात';

  @override
  String get meBatchQueueSelectAll => 'सगळे वैध निवडात';

  @override
  String meBatchQueueMore(int count) {
    return 'रांगेंत आनीक +$count मसुदे';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count मसुदे तयार करात';
  }

  @override
  String get meFunnelWindow7d => '7दी';

  @override
  String get meFunnelWindow30d => '30दी';

  @override
  String get meFunnelWindow90d => '90दी';

  @override
  String get meFunnelStageViews => 'पळोवण्यो';

  @override
  String get meFunnelStageSaves => 'जतन';

  @override
  String get meFunnelStageChats => 'चॅट्स';

  @override
  String get meFunnelStageOffers => 'ऑफर्स';

  @override
  String get meFunnelStageDeals => 'सौदे';

  @override
  String get meFunnelSemantics => 'विकपी फनेल विश्लेषण';

  @override
  String get meFunnelTitle => 'विकपी फनेल';

  @override
  String get notifTitle => 'कळोवण्यो';

  @override
  String get notifMarkAllRead => 'सगळ्यो वाचिल्ल्यो म्हूण खूण करात';

  @override
  String get notifFilterAll => 'सगळ्यो';

  @override
  String get notifFilterUnread => 'फक्त न वाचिल्ल्यो';

  @override
  String get notifEmptyTitle => 'सगळें अद्ययावत आसा!';

  @override
  String get notifEmptySubtitle =>
      'जतन केल्ले सोद, प्रस्तावां आनी गजालींच्यो कळोवण्यो हांगा दिसतल्यो.';

  @override
  String get notifLoadError => 'कळोवण्यो परत लोड करूंक जमूंक ना';

  @override
  String get notifMarkAllError =>
      'कळोवण्यो वाचिल्ल्यो म्हूण खूण करूंक जमूंक ना';

  @override
  String get notifRetry => 'परत यत्न करात';

  @override
  String get notifActionOpenChat => 'गजाल उगडात';

  @override
  String get notifActionViewOffer => 'प्रस्ताव पळयात';

  @override
  String get notifActionViewVisit => 'भेट पळयात';

  @override
  String get notifActionReviewAction => 'कृती तपासात';

  @override
  String get notifActionViewListing => 'यादी पळयात';

  @override
  String get notifActionViewAlerts => 'कळोवण्यो पळयात';

  @override
  String get notifActionViewReview => 'पुनरावलोकन पळयात';

  @override
  String get notifActionSecuritySettings => 'सुरक्षा सेटिंग्ज';

  @override
  String get notifActionViewDetails => 'तपशील पळयात';

  @override
  String savedTitle(int count) {
    return 'सेव केल्लें ($count)';
  }

  @override
  String get savedCompareToggle => 'तुलना';

  @override
  String get savedAlertsTooltip => 'अलर्ट';

  @override
  String get savedToggleLayoutTooltip => 'लेआउट बदलात';

  @override
  String get savedCompareBanner =>
      'शेजारा शेजारा तुलना करपाक 2–4 जाहिराती निवडात';

  @override
  String savedCompareCta(int count) {
    return 'तुलना ($count)';
  }

  @override
  String get savedCompareMaxToast => 'चडांत चड 4 जाहिरातींची तुलना करूं येता';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'सेव केल्या सावन -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'पयलीं $formatted';
  }

  @override
  String get savedStatusSold => 'विकली';

  @override
  String get savedStatusExpired => 'मुदत सोंपली';

  @override
  String get savedStatusRemoved => 'काडली';

  @override
  String get savedFindSimilar => 'सारक्यो सोदात';

  @override
  String get savedRemove => 'काडात';

  @override
  String get savedRemovedToast => 'सेव केल्ल्यांतल्यान काडलें';

  @override
  String get savedUndo => 'परत घ्या';

  @override
  String get savedUnwatchError => 'सेव केल्ली वस्त अपडेट करपाक जमले ना';

  @override
  String get savedEmptyTitle => 'अजून कोणतीच वस्त सेव करूंक ना';

  @override
  String get savedEmptySubtitle =>
      'दर देंवप ट्रॅक करपाक खंयच्याय जाहिरातीचेर काळजाचेर टॅप करात.';

  @override
  String get savedExploreNearby => 'लागींचें सोदात';

  @override
  String get savedLoadError => 'सेव केल्ल्यो वस्तू लोड करपाक जमल्यो ना';

  @override
  String get savedRetry => 'परत प्रयत्न करात';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'दर $original वरून $amount ($pct%) न देंवला';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'कस्टम वाठार ($count बिंदू)';
  }

  @override
  String get savedCustomArea => 'कस्टम वाठार';

  @override
  String get searchHint => '\"बेंगळुरूंत 45k सकयल iPhone 14\" सोदून पळयात';

  @override
  String get searchRecentSearches => 'आदले सोद';

  @override
  String get searchClearAll => 'सगळें काडात';

  @override
  String get searchNearbyLocalities => 'लागींचे वाठार';

  @override
  String get searchTryExamples => 'मंग्लिश आनी मल्याळम वापरून पळयात';

  @override
  String get searchViewOnMap => 'नकाशाचेर पळयात';

  @override
  String get searchOpenInBrowse => 'ब्राउजांत उगडात';

  @override
  String get searchParsedFiltersLabel => 'समजिल्ले फिल्टर';

  @override
  String get searchParseFallbackNotice =>
      'स्मार्ट सोद उपलब्ध ना — कीवर्ड मेळ दाखयतात';

  @override
  String get searchEditPriceTitle => 'कमाल मोल बदलात';

  @override
  String get searchApply => 'लागू करात';

  @override
  String get searchRemoveLimit => 'मर्यादा काडात';

  @override
  String get searchCancel => 'रद्द करात';

  @override
  String get searchNoResultsTitle => 'जुळपी जायराती मेळ्ळ्यो नात';

  @override
  String get searchNoResultsSubtitle =>
      'फिल्टर चिप काडून किंवा सोद शब्द सोपे करून पळयात.';

  @override
  String get searchErrorLoading => 'सोद निकाल लोड करूंक जाले नात';

  @override
  String get searchRetry => 'परतून यत्न करात';

  @override
  String searchResultsCount(int count) {
    return '$count निकाल';
  }

  @override
  String get searchAreaSuggestion1 => 'बेंगळुरू';

  @override
  String get searchAreaSuggestion2 => 'मुंबय';

  @override
  String get searchAreaSuggestion3 => 'दिल्ली NCR';

  @override
  String get searchAreaSuggestion4 => 'हैदराबाद';

  @override
  String get searchAreaSuggestion5 => 'कोची';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'आवाज सोद ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'कीबोर्ड मायक वापरून उलयात किंवा एक वाक्य निवडात...';

  @override
  String get searchVoiceSample1 => 'बेंगळुरूंत 60k सकयल Activa';

  @override
  String get searchVoiceSample2 => 'मुंबयंत 45k सकयल iPhone 14';

  @override
  String get searchVoiceSample3 => 'कोचींत 2 BHK भाड्यान';

  @override
  String get searchActionLabel => 'सोदात';

  @override
  String get searchPhotoSearchChip => 'फोटो सोद';

  @override
  String get searchVisualAppBarTitle => 'चित्रा वरवीं सोद';

  @override
  String get searchVisualOfflineBanner =>
      'फोटो सोद सेवा उपलब्ध ना — ऑनलायन जाल्यार परतून यत्न करात.';

  @override
  String get searchVisualTakePhoto => 'फोटो काडात';

  @override
  String get searchVisualFromGallery => 'गॅलरींतल्यान';

  @override
  String get searchVisualTrySamples => 'नमूनो फोटो सोद करून पळयात';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'जुळपी फोटो ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% जुळटा';
  }

  @override
  String get searchVisualEmptyTitle => 'लागीं जुळपी जायराती मेळ्ळ्यो नात';

  @override
  String get searchVisualEmptySubtitle =>
      'दुसरो कोन करून पळयात किंवा लागींचे सगळे वर्ग पळयात.';

  @override
  String get searchVisualBrowseNearby => 'लागींचें पळयात';

  @override
  String get searchPhotoCardTitle => 'फोटो वरवीं सोदात';

  @override
  String get searchPhotoIdleSubtitle =>
      'लागींच्यो सारक्यो वस्तू सोदपाक फोटो निवडात';

  @override
  String get searchPhotoPickingSubtitle => 'फोटो निवडक उगडटा...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'फोटो तपासता...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'जुळिल्लो वर्ग: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'जुळोवपाक फोटो तयार आसा';

  @override
  String get searchPhotoErrorSubtitle =>
      'फोटो तपासूंक जालो ना. उपकार करून परतून यत्न करात.';

  @override
  String get searchPhotoClearTooltip => 'फोटो काडात';

  @override
  String get searchPhotoChooseButton => 'फोटो निवडात';

  @override
  String get searchVoiceListening => 'आयकता...';

  @override
  String get searchVoiceSwitchLanguage => 'आवाज भास बदलात';

  @override
  String get sellTitle => 'वस्त विकप';

  @override
  String sellEditTitle(String code) {
    return '$code संपादित करात';
  }

  @override
  String get sellStepPhotos => 'फोटो';

  @override
  String get sellStepSpecs => 'तपशील';

  @override
  String get sellStepLocation => 'ठिकाण';

  @override
  String get sellStepPrice => 'मोल';

  @override
  String get sellStepReview => 'तपासणी';

  @override
  String get sellPhoneGateTitle => 'पयलीं तुमचो फोन पडताळात';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox सुरक्षित दवरपाक, लिस्टिंग तयार करचे पयलीं फोन OTP पडताळणी गरजेची आसा.';

  @override
  String get sellVerifyNow => 'आतां फोन पडताळात';

  @override
  String get sellPickModeTitle => 'वर्ग प्रकार निवडात';

  @override
  String get sellPickCategoryTitle => 'वर्ग निवडात';

  @override
  String get sellAddFromCamera => 'कॅमेरा';

  @override
  String get sellAddFromGallery => 'गॅलरी';

  @override
  String get sellCoverBadge => 'कव्हर';

  @override
  String get sellInAppBadge => 'अॅपांत';

  @override
  String get sellProcessingBadge => 'प्रक्रिया सुरू...';

  @override
  String get sellFailedBadge => 'अपयशी';

  @override
  String get sellWaitingForCategory => 'वर्ग निवडल्या उपरांत अपलोड जातले';

  @override
  String get sellWaitingToUpload => 'अपलोडाची वाट पळयता';

  @override
  String get sellRetryUpload => 'परत अपलोड करात';

  @override
  String get sellPhotosInProgress =>
      'तुमचे फोटो अजून तयार जातात. तयार जातकच तुमी उजवाडाक हाडूंक शकतात.';

  @override
  String get sellPhotoHint =>
      'कमीत कमी 1 फोटो जोडात (कमाल 15). कव्हर फोटो बदलपाक टायल्स ड्रॅग करात.';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'सक्रिय लिस्टिंगचो निमणो फोटो काडून उडोवंक येना.';

  @override
  String get sellListingTypeLabel => 'लिस्टिंग प्रकार';

  @override
  String get sellTypeSale => 'विक्री';

  @override
  String get sellTypeRent => 'भाडें';

  @override
  String get sellTypeGiveaway => 'फुकट दान';

  @override
  String get sellConditionLabel => 'अवस्था';

  @override
  String get sellTitleLabel => 'मथाळो *';

  @override
  String get sellTitleHint => 'देखीक Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'वर्णन';

  @override
  String get sellDescriptionHint => 'मुख्य तपशील, वय आनी कोणतेय दोश बरयात.';

  @override
  String get sellLocalitySearchHint => 'भारतांतलो परिसर सोदात';

  @override
  String get sellUseGps => 'GPS वापरात';

  @override
  String get sellOutsideServiceArea =>
      'कृपया भारतांतलें वैध ठिकाण निवडात. तुमी अजूनय मसुदो म्हणून साठोवंक शकतात.';

  @override
  String get sellPrivacyLabel => 'ठिकाण गोपनीयता';

  @override
  String get sellPrecisionApproximate => 'अंदाजे (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'शिफारस केल्लें. खरो पिन 250–600m न अस्पष्ट करता आनी प्लॉटची शीम लिपयता.';

  @override
  String get sellPrecisionExact => 'नेमकें ठिकाण';

  @override
  String get sellPrecisionExactWarning =>
      'शिटकावणी: तुमचो खरो पिन आनी प्लॉटची शीम सार्वजनिकपणान दिसतली.';

  @override
  String get sellBoundaryTitle => 'प्लॉट शीम काडपाचें साधन';

  @override
  String get sellBoundaryHint =>
      'प्लॉट आंखेपाक नकाशाचेर कोनशेर टॅप करात (कमीत कमी 3 बिंदू).';

  @override
  String get sellBoundarySelfIntersectError =>
      'शिमेच्यो वळी एकमेकांक छेदूंक शकनात.';

  @override
  String get sellBoundaryApproxWarning =>
      'ठिकाणाची अचूकता \'नेमकें\' दवरल्या बगर प्लॉटच्यो शिमो सार्वजनिकपणान लिपिल्ल्यो उरतात.';

  @override
  String get sellUndo => 'परत करात';

  @override
  String get sellClear => 'निखळ करात';

  @override
  String get sellApplyArea => 'लिस्टिंगक क्षेत्रफळ लावात';

  @override
  String get sellPriceLabel => 'मोल (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'वस्तूचें मोल (₹ INR)';

  @override
  String get sellItemPriceHelper => 'वस्तूचें पूर्ण मोल';

  @override
  String get sellMonthlyRentLabel => 'म्हन्याचें भाडें (₹ / म्हयनो)';

  @override
  String get sellTotalPlotPriceLabel => 'एकूण प्लॉट मोल (₹)';

  @override
  String get sellTotalLotPriceLabel => 'एकूण लॉट मोल (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'एकूण मालमत्तेचें मोल (₹)';

  @override
  String get sellTotalPriceSegment => 'एकूण मोल';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'दर $unitTitle मोल (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'प्लॉट क्षेत्रफळ';

  @override
  String get sellLotQuantityInlineLabel => 'लॉट प्रमाण';

  @override
  String get sellUnitInlineLabel => 'एकक';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'काडिल्लें प्लॉट क्षेत्रफळ वापरात ($centsText cents)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'एकूण लिस्टिंग मोल मेजपाक वयर $unitPlural मदीं प्लॉट क्षेत्रफळ बरयात.';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'एकूण लिस्टिंग मोल मेजपाक वयर लॉट प्रमाण (2+) बरयात.';

  @override
  String get sellPerUnitRateHeading => 'दर-एकक दर';

  @override
  String get sellTotalListingPriceHeading => 'एकूण मोल';

  @override
  String get sellFreeGiveawayNote =>
      'फुकट दानाचीं लिस्टिंगां ₹0 (फुकट) चेर लॉक आसतात.';

  @override
  String get sellMissingZeroWarning =>
      'हें मोल तत्सम लिस्टिंगां परस खूब उणें दिसता. तुमचो एक शून्य सुटलो काय?';

  @override
  String get sellNegotiableLabel => 'मोल उलोवणीय';

  @override
  String get sellExchangeLabel => 'बदलाक तयार';

  @override
  String get sellReviewTitle => 'उजवाडाक हाडपाक तयार?';

  @override
  String get sellCheckPhotos => 'कमीत कमी 1 तयार फोटो';

  @override
  String get sellCheckCategory => 'वर्ग निवडला';

  @override
  String get sellCheckTitle => 'मथाळो (5+ अक्षरां)';

  @override
  String get sellCheckPrice => 'वैध पूर्णांक INR मोल';

  @override
  String get sellCheckArea => 'वैध ठिकाण पिन';

  @override
  String get sellCheckBoundary => 'वैध शीम बहुकोन';

  @override
  String get sellOfflineSavedHint =>
      'मसुदो थळाव्या स्तराचेर साठयला — ऑनलायन येतकच सिंक जातलो.';

  @override
  String get sellConnectToPublish => 'उजवाडाक हाडपाक इंटरनेटाक जोडात';

  @override
  String get sellBack => 'फाटीं';

  @override
  String get sellNext => 'फुडें';

  @override
  String get sellSaveDraft => 'मसुदो साठयात';

  @override
  String get sellPublish => 'उजवाडाक हाडात';

  @override
  String get sellSaveChanges => 'बदल साठयात';

  @override
  String get sellDiscardDraft => 'मसुदो काडून उडयात';

  @override
  String get sellSaveAndExit => 'मसुदो साठोवन भायर सरात';

  @override
  String get sellExitConfirmTitle => 'भायर सरचे पयलीं मसुदो साठोवचो?';

  @override
  String get sellPublishedTitle => 'लिस्टिंग लायव्ह आसा!';

  @override
  String get sellPendingReviewTitle => 'लिस्टिंग तपासणी खातीर धाडलां';

  @override
  String get sellDone => 'जालें';

  @override
  String get sellVideoErrAlreadyAttached =>
      'एका लिस्टिंगक फक्त 1 ल्हान व्हिडिओ जोडूंक येता.';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'असमर्थित फॉरमॅट. MP4, MOV किंवा WebM वापरात.';

  @override
  String get sellVideoErrUnsupportedMime =>
      'असमर्थित MIME प्रकार. MP4, MOV किंवा WebM वापरात.';

  @override
  String get sellVideoErrInvalidDuration =>
      'व्हिडिओचो वेळ 0 सेकंदां परस चड आसूंक जाय.';

  @override
  String get sellVideoErrTooLong =>
      'व्हिडिओ 30 सेकंद किंवा ताचे परस ल्हान आसूंक जाय. लांब व्हिडिओ खातीर YouTube लिंक पेस्ट करात.';

  @override
  String get sellVideoErrInvalidSize => 'व्हिडिओ फायल रिकामी दिसता.';

  @override
  String get sellVideoErrRawTooLarge =>
      'मूळ व्हिडिओ 200 MB किंवा ताचे परस ल्हान आसूंक जाय. व्हड व्हिडिओ खातीर YouTube लिंक वापरात.';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'संकुचित व्हिडिओ अजूनय 50 MB वयर आसा. कृपया ट्रिम करात किंवा YouTube लिंक वापरात.';

  @override
  String get sellVideoErrPickerUnavailable =>
      'ह्या उपकरणार व्हिडिओ पिकर उपलब्ध ना.';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'आयकाता... थांबपाक टॅप करात';

  @override
  String get sellVoiceDictate => 'बोलून वर्णन करात';

  @override
  String get sellHintNoPhotosTitle => 'कमीत कमी 1 फोटो जोडात';

  @override
  String get sellHintNoPhotosBody =>
      'उजवाडाक हाडचे पयलीं लिस्टिंगाक स्पष्ट कव्हर फोटो गरजेचो आसा.';

  @override
  String get sellHintFewPhotosTitle => 'वेगीं जाप मेळपाक चड कोन जोडात';

  @override
  String get sellHintFewPhotosBody =>
      '3+ फोटो आशिल्ल्या लिस्टिंगांक साधारणपणान चड खरेदीदारांचे चॅट मेळटात.';

  @override
  String get sellHintShortDescTitle => 'तुमचें वर्णन वाडयात';

  @override
  String get sellHintShortDescBody =>
      'वय, अवस्था आनी सोबतच्या वस्तूंचो उल्लेख करात किंवा आवाज इनपुट वापरात.';

  @override
  String get sellHintPriceMissingZeroTitle => 'मोल असामान्यपणान उणें दिसता';

  @override
  String get sellHintPriceMissingZeroBody =>
      'तत्सम थळाव्या लिस्टिंगांच्या तुलनेन शून्य सुटलो काय तें परत तपासात.';

  @override
  String get sellHintPriceAboveMarketTitle => 'सामान्य थळाव्या मोला परस चड';

  @override
  String get sellHintPriceAboveMarketBody =>
      'स्पर्धात्मक मोल दवरपाचो विचार करात किंवा मोल उलोवणीय म्हणून खूण करात.';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'आवाज वर्णन ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'कीबोर्ड मायक वापरात किंवा उलिल्ले मुद्दे बरयात...';

  @override
  String get sellVoiceSheetAppend => 'वर्णनांत जोडात';

  @override
  String get sellGpsUnavailable =>
      'लायव्ह GPS वाचूंक येना — कृपया ठिकाण परवानगी/GPS तपासात.';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'हें $currentLabel बदला $suggestedLabel कशें दिसता.';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel चेर वचात';
  }

  @override
  String get sellModeConflictKeep => 'सध्याचें दवरात';

  @override
  String get sellEnglishOnlyMessage =>
      'कृपया लिस्टिंग तपशील इंग्लीशींत बरयात. खरेदीदारांक ते आपोआप तांच्या भास सेटिंगांत दिसतात.';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'आपोआप मेजिल्लें: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle => 'गोपनीय ठिकाण स्थलांतर (3 km मेरेन)';

  @override
  String get sellPrivacyShiftBody =>
      'सार्वजनिक पिन 3 km मेरेन लागसारच्या परिसरांत हलवून तुमचें नेमकें घर लिपयात. तुमचो खरो पिन केन्नाय साठयना किंवा खरेदीदारांक दाखयना.';

  @override
  String get sellPrivacyRadiusStandard => 'प्रमाण (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km भितर';

  @override
  String get sellPrivacyRadius3Km => '3 km भितर';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'कमाल त्रिज्या: $maxKm km · सध्याचें अंतर: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI फोटो मसुदो';

  @override
  String get sellAiDraftCta => 'AI न आपोआप भरात';

  @override
  String get sellAiDraftApplyAll => 'सगळें लावात';

  @override
  String get sellAiDraftPromptLabel => 'AI खातीर झटपट तपशील जोडात (ऐच्छिक)';

  @override
  String get sellAiDraftPromptHint =>
      'देखीक 10 cent प्लॉट 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'तुमचे फोटो आनी नोट्सांवरून AI वर्ग, मथाळो, वर्णन, मोल आनी तपशील भरता.';

  @override
  String get sellAiDraftSubmitting => 'AI विश्लेषणा खातीर फोटो धाडटा...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'फोटोंचें विश्लेषण सुरू... (प्रयत्न $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'हातान फुडें वचात';

  @override
  String get sellAiDraftContinueManuallyShort => 'हातान फुडें वचात';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'उजवाडाक आयिल्ल्या लिस्टिंगांवर वर्ग लॉक आसा. $suggestedLabel मदीं पोस्ट करपाक नवें लिस्टिंग तयार करात.';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return '$currentLabel बदला $suggestedLabel कशें दिसता. आपोआप बदलपाक \"सगळें लावात\" टॅप करात.';
  }

  @override
  String get sellAiDraftRegenerate => 'परत तयार करात';

  @override
  String get sellAiDraftTimeout =>
      'AI आपोआप भरपाचो वेळ सोंपलो. तपशील हातान भरात किंवा परत प्रयत्न करात.';

  @override
  String get sellAiDraftFailed =>
      'AI आपोआप भरप अपयशी. हातान फुडें वचात किंवा परत प्रयत्न करात.';

  @override
  String get sellAiDraftRetry => 'परत प्रयत्न करात';

  @override
  String get sellHintsBannerTitle => 'उजवाडाक हाडचे पयलीं';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cents · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'प्लॉट बसयात';

  @override
  String get sellVideoExternalUrlInvalid =>
      'वैध YouTube, Instagram Reel किंवा Facebook व्हिडिओ लिंक बरयात';

  @override
  String get sellVideoTitle => 'ल्हान व्हिडिओ (ऐच्छिक)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · आपोआप संकुचित <= 30 MB (कमाल 50 MB)';

  @override
  String get sellVideoCancel => 'रद्द करात';

  @override
  String get sellVideoAttach => 'जोडात';

  @override
  String get sellVideoRemoveTooltip => 'व्हिडिओ काडून उडयात';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'वेगीं अपलोडा खातीर व्हिडिओ अनुकूल करता… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'किंवा YouTube / Instagram / Facebook लिंक';

  @override
  String get sellVideoExternalUrlHelper => 'कितलोय लांब व्हिडिओ चालता (ऐच्छिक)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel सावन सभासद';
  }

  @override
  String get sellerActiveTab => 'सक्रिय जाहिराती';

  @override
  String get sellerSoldTab => 'विकल्लें';

  @override
  String get sellerSoldCountLabel => 'विकल्लें';

  @override
  String get sellerRatingLabel => 'मानांकन';

  @override
  String get sellerReportSeller => 'विकपीची कागाळ';

  @override
  String get sellerBlockSeller => 'विकपीक ब्लॉक करात';

  @override
  String get sellerUnblockSeller => 'अनब्लॉक करात';

  @override
  String get sellerBlockedBanner => 'तुमी ह्या विकपीक ब्लॉक केला.';

  @override
  String get sellerReportSubmitted => 'कागाळ सादर जाली. देव बरें करूं.';

  @override
  String get sellerUnavailableTitle => 'हें विकपी प्रोफायल उपलब्ध ना';

  @override
  String get sellerNoActiveListings =>
      'सद्या ह्या विकपीच्यो कसल्योच सक्रिय जाहिराती नात.';

  @override
  String get sellerNoSoldListings => 'अजून विकिल्ल्यो जाहिराती नात.';

  @override
  String get sellerLoadMore => 'आनीक दाखयात';

  @override
  String get sellerRetry => 'परतून यत्न';

  @override
  String get sellerCancel => 'रद्द करात';

  @override
  String get sellerConfirm => 'खात्री करात';

  @override
  String get sellerBlockConfirmBody =>
      'तुमकां फुडें ह्या विकपीच्यो जाहिराती दिसच्यो नात.';

  @override
  String get sellerPhoneVerified => 'फोन पडताळला';

  @override
  String get sellerEmailVerified => 'ईमेल पडताळला';

  @override
  String get sellerIdVerified => 'ओळखपत्र पडताळलां';

  @override
  String get sellerRepliesWhenAvailable => 'उपलब्ध आसतना जाप दिता';

  @override
  String get sellerRepliesIn30Min => 'सादारण ~30 मिंटांनी जाप दिता';

  @override
  String get sellerRepliesWithin2Hrs => 'सादारण 2 वरां भितर जाप दिता';

  @override
  String get sellerRepliesWithinDay => 'सादारण एका दिसा भितर जाप दिता';

  @override
  String get sellerDealerGstVerified => 'पडताळणी केल्लो विक्रेतो (GST)';

  @override
  String get sellerReviewsTab => 'नियाळ';

  @override
  String get sellerReviewsUnavailable => 'अजून पडताळलेले नियाळ नात.';

  @override
  String get sellerNoVerifiedDealReviews =>
      'अजून पडताळलेल्या वेव्हाराचे नियाळ नात.';

  @override
  String get sellerReviewTagPunctual => 'वेळेवर';

  @override
  String get sellerReviewTagFairPrice => 'योग्य मोल';

  @override
  String get sellerReviewTagItemAsDescribed => 'वर्णनाप्रमाण';

  @override
  String get sellerReviewTagResponsive => 'वेगान जाप दिवपी';

  @override
  String get sellerReviewTagPolite => 'नम्र';

  @override
  String get sellerReviewPolicyWindowBadge =>
      'सादर करपाची 14 दिस मुदत • 48 वरांत एकदां संपादन';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName खातीर पडताळलेलो नियाळ बरयात';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName वांगडच्या तुमच्या वेव्हाराक मानांकन दियात';
  }

  @override
  String get sellerReviewCommentHint => 'वेव्हाराचो अणभव सांगात (पर्यायी)';

  @override
  String get sellerReviewWindowClosed =>
      'नियाळ सादर करपाची 14 दिसांची मुदत सोंपली.';

  @override
  String get sellerReviewSaveSingleEdit => 'संपादन जतनाय करात';

  @override
  String get sellerReviewSubmitVerified => 'पडताळलेलो नियाळ सादर करात';

  @override
  String get sellerReviewEditedBadge => 'संपादित (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 वरांत एकदां संपादन उगडें';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 दिस पडताळलेलो वेव्हार';

  @override
  String get sellerReviewVerifiedDealBadge => 'पडताळलेलो वेव्हार';

  @override
  String get sellerReviewEditOnceButton => 'एकदां संपादन (48 वरां)';

  @override
  String get settingsAppBarTitle => 'सेटिंग्ज';

  @override
  String get settingsSectionLanguage => 'भास आनी प्रदेश';

  @override
  String get settingsSectionAppearance => 'दिखपाचें आनी डेटा';

  @override
  String get settingsThemeTitle => 'थीम';

  @override
  String get settingsThemeSystem => 'सिस्टम';

  @override
  String get settingsThemeLight => 'उजवाड';

  @override
  String get settingsThemeDark => 'काळख';

  @override
  String get settingsNightMapTitle => 'रातीचो नकाशो मोड';

  @override
  String get settingsNightMapAuto => 'स्वयं (6 PM–6 AM IST)';

  @override
  String get settingsNightMapDark => 'सदांच काळो';

  @override
  String get settingsNightMapMatch => 'अॅपा प्रमाणें';

  @override
  String get settingsLowDataTitle => 'कमी-डेटा मोड';

  @override
  String get settingsLowDataSubtitle =>
      'ल्हान 320px चित्रां वापरात आनी प्रीफेचिंग बंद दवरात';

  @override
  String get settingsSectionPrivacy => 'गुप्तताय आनी सुरक्षा';

  @override
  String get settingsLocationPrecisionTitle => 'मूळ ठिकाण अचूकताय';

  @override
  String get settingsPrecisionApprox => 'अंदाजी (250–600m · शिफारस केल्लें)';

  @override
  String get settingsPrecisionExact => 'अचूक पिन';

  @override
  String get settingsShowPhoneTitle => 'मंजूर व्यवहारांनी फोन दाखयात';

  @override
  String get settingsBlockedUsersTitle => 'ब्लॉक केल्ले वापरपी';

  @override
  String get settingsNoBlockedUsers => 'कोणूच ब्लॉक केल्लो वापरपी ना.';

  @override
  String get settingsUnblock => 'अनब्लॉक करात';

  @override
  String get settingsSectionNotifications => 'सुचोवण्यो आनी शांत वेळ';

  @override
  String get settingsNotifNewMatch => 'नव्यो जतन सोद जुळवण्यो';

  @override
  String get settingsNotifPriceDrop => 'दर उणे जाले';

  @override
  String get settingsNotifMessages => 'चॅट संदेश';

  @override
  String get settingsNotifOffers => 'ऑफर आनी भेटी';

  @override
  String get settingsNotifMarketing => 'टिप्स आनी अद्यतन';

  @override
  String get settingsQuietHoursTitle => 'शांत वेळ (22:00–07:00 IST · टप्पो 2)';

  @override
  String get settingsSectionLegal => 'कायदेशीर आनी तक्रार अधिकारी';

  @override
  String get settingsProhibitedTitle => 'मनाय केल्ल्या वस्तूंचें धोरण';

  @override
  String get settingsGrievanceTitle => 'तक्रार अधिकारी (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'कायदेशीर आनी धोरण पळयात';

  @override
  String get settingsSectionAccount => 'तुमचो डेटा आनी खातें';

  @override
  String get settingsExportDataTitle => 'म्हजो डेटा निर्यात करात (DPDP)';

  @override
  String get settingsExportQueued =>
      'डेटा निर्याताची विनंती केल्या (24 वरां भितर तयार जातलो).';

  @override
  String get settingsExportReady => 'तुमचो डेटा निर्यात तयार आसा.';

  @override
  String get settingsLogoutTitle => 'लॉग आउट';

  @override
  String get settingsLogoutAllDevices => 'सगळ्या उपकरणांतल्यान सायन आउट करात';

  @override
  String get settingsDeleteAccountTitle => 'खातें काडून उडयात';

  @override
  String get settingsDeleteAccountWarning =>
      'कायमचें काडून उडोवपाची खात्री करपाक व्हड अक्षरांनी DELETE बरयात. हें परत करपाक येना.';

  @override
  String get settingsCancel => 'रद्द';

  @override
  String get settingsConfirmDelete => 'कायमचें काडात';

  @override
  String get settingsActiveDealConflictTitle => 'सक्रिय व्यवहार सुरू आसा';

  @override
  String get settingsSectionSupportAbout => 'मदत आनी आमचेविशीं';

  @override
  String get settingsShareAppTitle => 'Sell-Ox शेअर करात';

  @override
  String get settingsShareAppSubtitle => 'इश्ट आनी शेजाऱ्यांक हें अॅप सुचयात';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox शेअर करात';

  @override
  String get settingsShareButtonLabel => 'शेअर';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox पळयात — केरळा खातीर नकाशो-आदारित हायपरलोकल बाजारपेठ! लागसर सुरक्षितपणान घेयात आनी विकात: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play चेर आमकां रेटिंग दियात';

  @override
  String get settingsRateAppSubtitle =>
      'ल्हानश्या रिव्ह्यू वांगडा Sell-Ox क आधार दियात';

  @override
  String get settingsHelpFaqTitle => 'मदत आनी FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'सामान्य प्रस्न आनी त्वरित जापो';

  @override
  String get settingsHelpFooterPrompt => 'आनीक मदत जाय?';

  @override
  String get settingsHelpFooterButton => 'आनीक मदत जाय? अभिप्राय धाडात';

  @override
  String get settingsHelpGrievanceLabel => 'तक्रार अधिकारी';

  @override
  String get settingsSendFeedbackTitle => 'अभिप्राय धाडात';

  @override
  String get settingsSendFeedbackSubtitle =>
      'आमच्या पंगडाक बग, कल्पना वा तोखणाय कळयात';

  @override
  String get settingsFeedbackCategoryLabel => 'वर्ग';

  @override
  String get settingsFeedbackCategoryBug => 'बग';

  @override
  String get settingsFeedbackCategoryIdea => 'कल्पना';

  @override
  String get settingsFeedbackCategoryPraise => 'तोखणाय';

  @override
  String get settingsFeedbackCategoryOther => 'हेर';

  @override
  String get settingsFeedbackRatingLabel => 'रेटिंग (पर्यायी)';

  @override
  String get settingsFeedbackMessageHint =>
      'तुमकां कितें दिसता तें सांगात (कमीत कमी 3 अक्षरां)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'कृपा करून कमीत कमी 3 अक्षरां बरयात.';

  @override
  String get settingsFeedbackSubmit => 'अभिप्राय धाडात';

  @override
  String get settingsFeedbackSuccessTitle => 'देव बरें करूं! अभिप्राय मेळ्ळो.';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox अधिक बरें करपाक आमचो पंगड हो अभिप्राय तपासतलो.';

  @override
  String get settingsFeedbackError =>
      'अभिप्राय धाडपाक जमलो ना. कृपा करून परत यत्न करात.';

  @override
  String get settingsFeedbackRateButton => 'Google Play चेर आमकां रेटिंग दियात';

  @override
  String get settingsFeedbackDone => 'जालें';

  @override
  String get settingsConfirmExitTitle => 'भैर सरचे पयलीं खात्री करात';

  @override
  String get settingsConfirmExitSubtitle =>
      'फाटीं बटनाचेर दाबतना खात्री संवाद दाखयात';

  @override
  String get settingsAppVersionTitle => 'अॅप आवृत्ती';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox बंद करूं?';

  @override
  String get settingsExitDialogBody => 'तुमकां अॅप बंद करपाचें आसा?';

  @override
  String get settingsExitDialogDontAskAgain => 'परत विचारूं नाकात';

  @override
  String get settingsExitDialogConfirm => 'भैर सरात';

  @override
  String get settingsMoreLanguages => 'आनीक भासो';

  @override
  String get settingsFaq1Q => '1. नकाशो पिन आनी गुप्तताय अंतर कशें काम करता?';

  @override
  String get settingsFaq1A =>
      'मूळपणान, तुमचो अचूक घराचो पत्तो गुप्त दवरपाक जाहिराती अंदाजी ठिकाण अंतर (250–600m) वापरतात. तुमी सेटिंग्ज → गुप्तताय आनी सुरक्षा मदें वा दरेक जाहिराती प्रमाणें हें बदलूंक शकतात.';

  @override
  String get settingsFaq2Q => '2. AI फोटो मसुद्यान जाहिरात कशी घालूं?';

  @override
  String get settingsFaq2A =>
      'विकप टॅब दाबात, तुमच्या वस्तूचे फोटो काडात वा अपलोड करात, आनी AI मसुदो दाबात. Sell-Ox तुमकां मथळो, वर्ग, वर्णन आनी दराचो अंदाज सुचयता, जो तुमी प्रसिद्ध करचे पयलीं तपासूंक शकतात.';

  @override
  String get settingsFaq3Q =>
      '3. चॅट कशें करूं, ऑफर कशी दियां, वा SafeMeetSpot भेट कशी थारावूं?';

  @override
  String get settingsFaq3A =>
      'खंयचीय जाहिरात उगडात आनी चॅट दाबात. संभाषणा भितर तुमी दराची ऑफर धाडूंक शकतात वा लागसरच्या SafeMeetSpot सार्वजनिक जाग्यार भेट थारावूंक शकतात.';

  @override
  String get settingsFaq4Q =>
      '4. म्हजें खातें (फोन / DigiLocker / डीलर) कशें प्रमाणित करूं?';

  @override
  String get settingsFaq4A =>
      'हांव → प्रमाणीकरण मदें वचात. जाहिराती घालचे पयलीं फोन प्रमाणीकरण गरजेचें आसा. तुमी DigiLocker वरवीं तुमची वळख प्रमाणित करूंक शकतात वा डीलर बॅजा खातीर कागदपत्रां सादर करूंक शकतात.';

  @override
  String get settingsFaq5Q =>
      '5. वापरपी वा जाहिरातीची तक्रार वा ब्लॉक कशी करूं?';

  @override
  String get settingsFaq5A =>
      'जाहिरात वा चॅट मेनू (⋮) उगडात आनी तक्रार वा ब्लॉक निवडात. तुमी सेटिंग्ज → गुप्तताय आनी सुरक्षा → ब्लॉक केल्ले वापरपी मदें केन्नाय वापरप्यांक पळोवंक आनी अनब्लॉक करूंक शकतात.';

  @override
  String get settingsFaq6Q => '6. रेफरल क्रेडिटांनी जाहिरात कशी बूस्ट करूं?';

  @override
  String get settingsFaq6A =>
      'हांव → रेफर आनी फुकट बूस्ट मदें तुमचो आमंत्रण कोड शेअर करात. जेन्ना इश्ट जोडतात आनी प्रमाणित करतात, तेन्ना तुमकां नकाशा आनी फीडाचेर चड दिसपाक जाहिराती बूस्ट करपा खातीर क्रेडिटां मेळटात.';

  @override
  String get settingsFaq7Q =>
      '7. म्हजें खातें आनी डेटा कसो निर्यात वा काडून उडोवूं?';

  @override
  String get settingsFaq7A =>
      'सेटिंग्ज → तुमचो डेटा आनी खातें मदें वचात. तुमी DPDP डेटा निर्याताची विनंती करूंक शकतात वा DELETE बरोवन तुमचें खातें कायमचें काडून उडोवूंक शकतात (खंयचोय सक्रिय व्यवहार नाशिल्ल्यार उपलब्ध).';

  @override
  String get settingsFaq8Q => '8. अॅपाची भास कशी बदलूं?';

  @override
  String get settingsFaq8A =>
      'इंग्लीश आनी मल्याळम मदीं रोखडेंच बदलपाक सेटिंग्ज → भास आनी प्रदेश उगडात. आनीक भारतीय भासो बेगीनच येतात.';

  @override
  String get settingsFaq9Q =>
      '9. ब्रोकर आनी डीलरां खातीर खंयचीं वैशिश्ट्यां उपलब्ध आसात?';

  @override
  String get settingsFaq9A =>
      'प्रमाणित डीलरांक चड सक्रिय जाहिरात मर्यादा, म्हज्यो जाहिराती मदें बॅच मसुदो अपलोड, तांच्या प्रोफायलाचेर डीलर बॅज, आनी व्यवस्थित साठा व्यवस्थापन साधनां मेळटात.';

  @override
  String get settingsFaq10Q => '10. तक्रार अधिकाऱ्या कडेन संपर्क कसो करूं?';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 खाला, तुमी आमच्या तक्रार अधिकाऱ्याक थेट $email चेर ईमेल करूंक शकतात. आमी 24 वरां भितर पावती दितात आनी 15 दिसां भितर निवाडो करतात.';
  }

  @override
  String get settingsQuietHoursIstTitle => 'शांत वेळ (IST)';

  @override
  String get settingsQuietHoursDisabled => 'बंद';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'सुरवात: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'शेवट: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode सुचोवण्यो सदांच शांत वेळ ओलांडटात.';
  }

  @override
  String get settingsLowDataModeTileTitle => 'कमी-डेटा मोड';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'मोबायल डेटा वाटोवपाक ल्हान thumb_320 चित्र पूर्वावलोकनां वापरात.';

  @override
  String get shellExitDialogTitle => 'Sell-Ox बंद करचें?';

  @override
  String get shellExitDialogBody => 'तुमकां अॅप बंद करपाचें आसा?';

  @override
  String get shellExitDialogDontAsk => 'परत विचारूं नाका';

  @override
  String get shellExitDialogCancel => 'रद्द करात';

  @override
  String get shellExitDialogConfirm => 'बंद करात';

  @override
  String get shellExitBackAgainHint => 'बंद करपाक परत फाटीं दाबात';

  @override
  String get shellModePickerTitle => 'मार्केटप्लेस मोड निवडात';

  @override
  String get shellComingSoon => 'रोखडेंच येता';

  @override
  String get shellComingSoonTag => 'रोखडेंच येता';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, मूळ अंतर $km किलोमीटर';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, रोखडेंच येता';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'सद्याचो मोड: $modeLabel. श्रेणी मोड बदलपाक टॅप करात';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI सहाय्यक';

  @override
  String get shellNotificationsLabel => 'सूचना';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'सूचना, $count वाचूक नाशिल्ल्यो';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label टॅब';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label टॅब, $count वाचूक नाशिल्ले संदेश';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label टॅब, प्रलंबित सत्यापन वा कृती';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'यादी तयार करात ($label)';
  }

  @override
  String get shellFiltersTitle => 'फिल्टर्स';

  @override
  String get shellFiltersReset => 'रिसेट करात';

  @override
  String shellFiltersShowCount(int count) {
    return '$count याद्यो दाखयात';
  }

  @override
  String get shellFiltersApply => 'फिल्टर्स लागात';

  @override
  String get shellFiltersEmpty => 'ह्या श्रेणी खातीर हेर फिल्टर्स नात.';

  @override
  String get shellPlotAreaLabel => 'प्लॉट क्षेत्रफळ';

  @override
  String get shellUnitCentsSuffix => ' (cents)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'हय · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'बरी';

  @override
  String get shellFairPriceGreat => 'उत्तम सौदो';

  @override
  String get shellFairPriceFairCompact => 'योग्य';

  @override
  String get shellFairPriceFair => 'योग्य मोल';

  @override
  String get shellFairPriceHighCompact => 'अधिक';

  @override
  String get shellFairPriceHigh => 'थोडें अधिक';

  @override
  String get shellFairPriceOverpriced => 'चड म्हाग';

  @override
  String get shellFairPriceUnknownCompact => 'अंदाज ना';

  @override
  String get shellFairPriceUnknown => 'अंदाज ना';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'योग्य मोल निर्णय: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'अपडेट गरजेचें';

  @override
  String get shellForceUpdateBody =>
      'अॅप वापरप चालू दवरपाक कृपा करून Google Play चेर Sell-Ox ताजें वर्जन अपडेट करात.';

  @override
  String get shellForceUpdateButton => 'Google Play चेर अपडेट करात';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'ताजें वर्जन: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'एकूण $price';
  }

  @override
  String get shellWatchlistRemove => 'वॉचलिस्टावेल्यान काडात';

  @override
  String get shellWatchlistAdd => 'वॉचलिस्टांत जतन करात';

  @override
  String get shellListingReserved => 'राखीव';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age अपडेट केल्लें';
  }

  @override
  String get shellPricePinWithBoundary => 'प्लॉट सीमे सयत';

  @override
  String get shellPricePinPromoted => 'प्रमोट केल्लें';

  @override
  String get shellSafetyReport => 'तक्रार करात';

  @override
  String get shellSafetyDismissTooltip => 'ताकीद बंद करात';

  @override
  String get shellSafetyPrefixInfo => 'सुरक्षा टीप';

  @override
  String get shellSafetyPrefixWarning => 'सुरक्षा सावधगिरी';

  @override
  String get shellSafetyPrefixDanger => 'सुरक्षा ताकीद';

  @override
  String get shellSelectOptionPlaceholder => 'पर्याय निवडात';

  @override
  String get shellSelectDatePlaceholder => 'तारीख निवडात';

  @override
  String get shellAiSuggestedBadge => 'AI न सुचयल्लें';

  @override
  String get shellSearchEllipsisHint => 'सोदात...';

  @override
  String get shellReferralPrompt => 'तुमचे कडेन रेफरल कोड आसा?';

  @override
  String get shellReferralCodeLabel => 'रेफरल कोड';

  @override
  String get verificationAppBarTitle => 'सत्यापन आनी विश्वास';

  @override
  String get verificationRequiredForSellBanner =>
      'याद्यो उजवाडावपाक आनी गप्पा सुरू करपाक एकदां तुमचो मोबाईल नंबर सत्यापित करात.';

  @override
  String get verificationTrustScoreTitle => 'विश्वास गुण';

  @override
  String get verificationUnlockedTitle => 'मेळिल्ले अधिकार';

  @override
  String get verificationUnlockedPhone =>
      '20 याद्यो उजवाडायात · गप्पा सुरू करात · रीड-ओन्ली PAT तयार करात';

  @override
  String get verificationUnlockedBasic =>
      'वस्तू पळयात आनी जतन करात (विकपाक आनी गप्पांक फोन सत्यापित करात)';

  @override
  String get verificationPhoneTitle => 'मोबाईल नंबर';

  @override
  String get verificationPhoneSubtitle =>
      'विक्री आनी संदेशां खातीर गरजेचें (Google वापरप्यां खातीर OTP लिंक)';

  @override
  String get verificationVerifyPhoneCta => 'फोन सत्यापित करात';

  @override
  String get verificationEmailTitle => 'ईमेल पत्ता';

  @override
  String get verificationEmailSubtitle => '+5 विश्वास गुण आनी खातें परत मेळोवप';

  @override
  String get verificationVerifyEmailCta => 'OTP वरवीं ईमेल सत्यापित करात';

  @override
  String get verificationGovtIdTitle => 'सरकारी वळखपत्र (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / पासपोर्ट (+20 विश्वास गुण). मूळ वळखपत्रां केन्नाच साठयनात.';

  @override
  String get verificationDealerGstTitle => 'डीलर GST';

  @override
  String get verificationDealerGstSubtitle =>
      'प्रो स्टोअरफ्रंट बॅज आनी 200 सक्रिय याद्यांची मर्यादा';

  @override
  String get verificationPhase3ComingSoon => 'टप्पो 3 त येता';

  @override
  String get verificationStatusVerified => 'सत्यापित';

  @override
  String get verificationStatusPending => 'प्रलंबित';

  @override
  String get verificationStatusRejected => 'नकारिल्लें';

  @override
  String get verificationStatusUnverified => 'सत्यापित ना';

  @override
  String get verificationSendOtp => 'OTP धाडात';

  @override
  String get verificationVerifyOtp => 'कोड सत्यापित करात';

  @override
  String get verificationOtpHint => '6 अंकी OTP';

  @override
  String verificationResendIn(int sec) {
    return '${sec}s त परत धाडात';
  }

  @override
  String get verificationResend => 'OTP परत धाडात';

  @override
  String get verificationEmailVerifiedSuccess =>
      'ईमेल यशस्वीपणान सत्यापित जालो!';

  @override
  String get verificationPhoneVerifiedSuccess => 'फोन नंबर सत्यापित जालो!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count यत्न उरल्यात';
  }

  @override
  String get verificationKycStartError =>
      'KYC सत्यापन सुरू करूंक जालें ना. कृपा करून परत यत्न करात.';

  @override
  String get verificationKycBrowserError =>
      'सत्यापन ब्राउझर उगडूंक जालें ना. कृपा करून परत यत्न करात.';

  @override
  String get verificationManualReviewSubmitted =>
      'सत्यापन विनंती सादर जाली — तपासणी चालू आसा. मंजूर जाले उपरांत तुमकां कळयतले.';

  @override
  String get verificationDealerSubmitted =>
      'डीलर सत्यापन सादर जालें — तपासणी चालू आसा.';

  @override
  String get verificationDealerResubmit => 'परत सादर करात';

  @override
  String get verificationDealerVerifyCta => 'डीलर म्हणून सत्यापित करात';

  @override
  String get verificationRetry => 'परत यत्न करात';

  @override
  String get verificationChangeEmail => 'ईमेल बदलात';

  @override
  String get verificationChangeNumber => 'नंबर बदलात';

  @override
  String get verificationDealerSheetTitle => 'डीलर GST / RERA सत्यापन';

  @override
  String get verificationDealerSheetSubtitle =>
      'प्रो स्टोअरफ्रंट बॅज आनी चड यादी मर्यादा उगडपाक तुमचे वेपाराचे तपशील सादर करात.';

  @override
  String get verificationDealerBusinessNameLabel => 'वेपाराचें नांव *';

  @override
  String get verificationDealerBusinessNameHint => 'उदा. Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (पर्यायी)';

  @override
  String get verificationDealerGstinHelper =>
      '15 वर्णांचो GSTIN नमुनो (उदा. 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA नोंदणी ID (पर्यायी)';

  @override
  String get verificationDealerSubmitting => 'सादर करता...';

  @override
  String get verificationDealerSubmitCta => 'सत्यापना खातीर सादर करात';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ड्रायव्हिंग लायसन्स';

  @override
  String get verificationDocPassport => 'पासपोर्ट';

  @override
  String get verificationIdVerifiedBadge => 'वळखपत्र सत्यापित';

  @override
  String get verificationGovtIdSemantic => 'सरकारी वळखपत्र KYC सत्यापन';

  @override
  String get verificationGovtIdCardTitle => 'सरकारी वळखपत्र KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox केन्नाच मूळ आधार वा PAN नंबर एकठांय वा साठयना. सत्यापन भायल्या टोकनयुक्त KYC सत्रा वरवीं जाता.';

  @override
  String get verificationMaskedIdLabel => 'झाकिल्लें वळखपत्र';

  @override
  String get verificationTokenRefLabel => 'टोकन संदर्भ';

  @override
  String get verificationResumeKycSession => 'टोकनयुक्त KYC सत्र परत सुरू करात';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc वरवीं सत्यापित करात';
  }
}
