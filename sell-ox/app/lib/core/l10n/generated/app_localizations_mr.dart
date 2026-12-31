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
  String get appTagline => 'हायपरलोकल नकाशा-आधारित मार्केटप्लेस';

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
      '\'activa kazhakootam\' किंवा \'घर पुणे\' शोधा';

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
    return '$meters मी.';
  }

  @override
  String distanceKilometers(String km) {
    return '$km किमी';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km किमी परिघ';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'अंदाजे भाग (~$meters मी.)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'या दृश्यात $count लिस्टिंग आहेत',
      one: 'या दृश्यात 1 लिस्टिंग आहे',
      zero: 'या दृश्यात कोणतीही लिस्टिंग नाही',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'आत्ताच';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes मि. पूर्वी';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours ता. पूर्वी';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days दि. पूर्वी';
  }

  @override
  String get statusOfflineBanner =>
      'तुम्ही ऑफलाइन आहात. जतन केलेल्या लिस्टिंग दाखवत आहोत.';

  @override
  String get errorGeneric => 'काहीतरी चूक झाली. कृपया पुन्हा प्रयत्न करा.';

  @override
  String get errorNetwork =>
      'कनेक्ट करता आले नाही. तुमचे इंटरनेट कनेक्शन तपासा.';

  @override
  String get errorUnauthorized => 'सुरू ठेवण्यासाठी कृपया साइन इन करा.';

  @override
  String get errorNotFound => 'मागितलेली वस्तू सापडली नाही.';

  @override
  String get errorRateLimited =>
      'खूप जास्त विनंत्या आल्या आहेत. कृपया थोडा वेळ थांबा.';

  @override
  String get splashContinueOffline => 'ऑफलाइन सुरू ठेवा';

  @override
  String get splashContinueAsGuest => 'अतिथी म्हणून सुरू ठेवा';

  @override
  String get splashTakingLonger =>
      'कनेक्ट होण्यासाठी नेहमीपेक्षा जास्त वेळ लागत आहे';

  @override
  String get forceUpdateTitle => 'अपडेट आवश्यक आहे';

  @override
  String get forceUpdateBody =>
      'मार्केटप्लेस सुरक्षितपणे वापरत राहण्यासाठी Sell-Ox ची नवीन आवृत्ती आवश्यक आहे.';

  @override
  String get forceUpdateButton => 'अ‍ॅप अपडेट करा';

  @override
  String get suspendedTitle => 'खाते निलंबित केले आहे';

  @override
  String get suspendedBody =>
      'तुमचे खाते तात्पुरते निलंबित केले आहे. ही चूक असल्याचे वाटत असल्यास आमच्या तक्रार अधिकाऱ्याशी संपर्क साधा.';

  @override
  String get suspendedContactGrievance => 'तक्रार अधिकाऱ्याशी संपर्क साधा';

  @override
  String get suspendedBackToGuest => 'अतिथी म्हणून ब्राउझ करा';

  @override
  String get onboardingSkip => 'वगळा';

  @override
  String get onboardingLanguageTitle => 'तुमची भाषा निवडा';

  @override
  String get onboardingLanguageSubtitle =>
      'तुम्ही हे सेटिंग्जमध्ये कधीही बदलू शकता.';

  @override
  String get onboardingLocationTitle => 'तुमच्या जवळच्या लिस्टिंग शोधा';

  @override
  String get onboardingLocationSubtitle =>
      'फक्त अ‍ॅप वापरतानाचे लोकेशन तुमच्याभोवती 5–15 किमी मधील लिस्टिंग दाखवते. पार्श्वभूमीत कधीही ट्रॅक केले जात नाही.';

  @override
  String get onboardingAllowLocation => 'लोकेशनला परवानगी द्या';

  @override
  String get onboardingUseDefaultArea => 'डीफॉल्ट शहर वापरा (बेंगळुरू)';

  @override
  String get onboardingLocalitySearchHint =>
      'शहर किंवा परिसर शोधा (उदा. पुणे, मुंबई, कोची)';

  @override
  String get onboardingLocationDenied =>
      'लोकेशनची परवानगी दिली नाही. खाली तुमचे शहर निवडा किंवा डीफॉल्ट भागासह सुरू ठेवा.';

  @override
  String get onboardingLocationOpenSettings => 'अ‍ॅप सेटिंग्ज उघडा';

  @override
  String get onboardingLocationOffline =>
      'ऑफलाइन — केरळमधील जलद भाग दाखवले आहेत';

  @override
  String get onboardingLocationEmpty =>
      'जुळणारा परिसर सापडला नाही. \'Bengaluru\', \'Mumbai\', किंवा \'Kochi\' वापरून पहा.';

  @override
  String get onboardingModesTitle => 'आज तुम्ही काय शोधत आहात?';

  @override
  String get onboardingModesSubtitle =>
      'तुमची होम स्क्रीन वैयक्तिकृत करण्यासाठी एक किंवा अधिक श्रेणी निवडा.';

  @override
  String get onboardingAiTitle => 'तुमचा AI सहाय्यक जोडा';

  @override
  String get onboardingAiSubtitle =>
      'MCP द्वारे Claude, Gemini, ChatGPT, किंवा Cursor वरून लिस्टिंग शोधा, किमतींची तुलना करा आणि अलर्ट मिळवा.';

  @override
  String get onboardingSignInConnectAi => 'साइन इन करा आणि AI जोडा';

  @override
  String get onboardingStartExploring => 'शोधायला सुरुवात करा';

  @override
  String get authSignInTitle => 'Sell-Ox मध्ये साइन इन करा';

  @override
  String get authSignInSubtitle =>
      'सुरू ठेवण्यासाठी तुमचा फोन नंबर किंवा Google वापरून पडताळणी करा.';

  @override
  String get authReasonDeals =>
      'तुमचा नंबर शेअर न करता सुरक्षितपणे चॅट करण्यासाठी साइन इन करा.';

  @override
  String get authReasonSell =>
      'लिस्टिंग पोस्ट करण्यासाठी तुमचा नंबर सत्यापित करा.';

  @override
  String get authReasonDefault =>
      'वस्तू जतन करण्यासाठी, चॅट करण्यासाठी आणि ऑफर देण्यासाठी साइन इन करा.';

  @override
  String get authMobileNumberLabel => 'मोबाइल नंबर';

  @override
  String get authMobileNumberHint => '10 अंकी मोबाइल नंबर';

  @override
  String get authMobileNumberInvalid => 'वैध मोबाइल नंबर टाका.';

  @override
  String get authSendOtp => '6-अंकी OTP पाठवा';

  @override
  String get authSendingOtp => 'कोड पाठवत आहे...';

  @override
  String get authOr => 'किंवा';

  @override
  String get authContinueWithGoogle => 'Google सह सुरू ठेवा';

  @override
  String get authGoogleUnavailable =>
      'या बिल्डवर Google साइन-इन कॉन्फिगर केलेले नाही.';

  @override
  String get authDpdpNotice =>
      'सुरू ठेवून, तुम्ही Sell-Ox च्या अटी आणि गोपनीयता धोरणास (DPDP कायद्याशी सुसंगत) सहमत होता.';

  @override
  String get authOtpTitle => 'तुमचा नंबर सत्यापित करा';

  @override
  String authOtpSentTo(String phone) {
    return '$phone वर पाठवलेला 6-अंकी कोड टाका';
  }

  @override
  String get authOtpVerifyButton => 'सत्यापित करा आणि सुरू ठेवा';

  @override
  String get authOtpVerifying => 'पडताळणी सुरू आहे...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds सेकंदात OTP पुन्हा पाठवा';
  }

  @override
  String get authOtpResendButton => 'OTP पुन्हा पाठवा';

  @override
  String authOtpExpiresIn(String time) {
    return 'कोडची मुदत $time मध्ये संपेल';
  }

  @override
  String get authOtpExpired =>
      'OTP ची मुदत संपली आहे. कृपया नवीन कोडची विनंती करा.';

  @override
  String get authOtpInvalid => 'चुकीचा कोड. कृपया पुन्हा प्रयत्न करा.';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'चुकीचा कोड. $remaining प्रयत्न शिल्लक आहेत.';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'खूप जास्त OTP प्रयत्न झाले. $seconds सेकंदात पुन्हा प्रयत्न करा किंवा Google वापरा.';
  }

  @override
  String get authUseGoogleInstead => 'त्याऐवजी Google साइन-इन वापरा';

  @override
  String get authNoInternet =>
      'इंटरनेट कनेक्शन नाही. साइन इन करण्यासाठी कनेक्ट करा.';

  @override
  String get placeholderComingSoon => 'या टप्प्यात लवकरच येत आहे.';

  @override
  String get navExploreSemantic => 'शोध नकाशा टॅब';

  @override
  String get navBrowseSemantic => 'ब्राउझ यादी टॅब';

  @override
  String get navSellSemantic => 'लिस्टिंग तयार करा (विका)';

  @override
  String get navDealsSemantic => 'डील्स टॅब';

  @override
  String get navMeSemantic => 'मी प्रोफाइल टॅब';

  @override
  String get actionEdit => 'संपादित करा';

  @override
  String get actionDelete => 'हटवा';

  @override
  String get actionViewAll => 'सर्व पहा';

  @override
  String get actionChat => 'चॅट';

  @override
  String get actionMakeOffer => 'ऑफर द्या';

  @override
  String get actionClear => 'साफ करा';

  @override
  String get actionDone => 'पूर्ण';

  @override
  String get actionCopy => 'कॉपी करा';

  @override
  String get actionCopied => 'कॉपी केले';

  @override
  String get actionSignIn => 'साइन इन करा';

  @override
  String get actionSignOut => 'साइन आउट करा';

  @override
  String get statusLoading => 'लोड होत आहे...';

  @override
  String get statusEmpty => 'अद्याप दाखवण्यासारखे काही नाही';

  @override
  String get statusOfflineShort => 'ऑफलाइन';

  @override
  String get statusDraft => 'मसुदा';

  @override
  String get statusSold => 'विकली गेली';

  @override
  String get statusReserved => 'राखीव';

  @override
  String get statusExpired => 'मुदत संपली';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count न वाचलेले संदेश',
      one: '1 न वाचलेला संदेश',
      zero: 'कोणतेही न वाचलेले संदेश नाहीत',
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
      zero: 'कोणत्याही प्रलंबित मंजुरी नाहीत',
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
      zero: 'फोटो नाहीत',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI कृती मंजुरी';

  @override
  String get agentActionsSubtitle =>
      'तुमच्या जोडलेल्या AI सहाय्यकाने मागितलेल्या कृतींचे पुनरावलोकन करा आणि मंजूर करा.';

  @override
  String get assistantTitle => 'Sell-Ox सहाय्यक';

  @override
  String get assistantSubtitle =>
      'लिस्टिंग शोधण्यासाठी, किमतींची तुलना करण्यासाठी किंवा अलर्ट सेट करण्यासाठी इंग्रजी किंवा मल्याळममध्ये विचारा.';

  @override
  String get searchImageTitle => 'दृश्य शोध';

  @override
  String get searchImageSubtitle =>
      'जवळच्या तत्सम लिस्टिंग शोधण्यासाठी फोटो काढा किंवा निवडा.';

  @override
  String get sellVerifyPhonePrompt =>
      'लिस्टिंग पोस्ट करण्यापूर्वी तुमचा फोन नंबर सत्यापित करा.';

  @override
  String get offerTitle => 'ऑफर';

  @override
  String get offerSendTitle => 'ऑफर द्या';

  @override
  String get offerCounterTitle => 'काउंटर ऑफर';

  @override
  String get offerAmountLabel => 'ऑफर रक्कम (₹)';

  @override
  String get offerAmountHint => 'तुमची ऑफर किंमत टाका';

  @override
  String get offerAmountInvalid => 'वैध ऑफर रक्कम टाका.';

  @override
  String get offerMessageHint => 'विक्रेत्यासाठी ऐच्छिक टीप';

  @override
  String get offerSubmitButton => 'ऑफर पाठवा';

  @override
  String get offerCounterButton => 'काउंटर करा';

  @override
  String get offerAcceptButton => 'ऑफर स्वीकारा';

  @override
  String get offerRejectButton => 'ऑफर नाकारा';

  @override
  String get offerWithdrawButton => 'ऑफर मागे घ्या';

  @override
  String get offerStatusPending => 'प्रलंबित';

  @override
  String get offerStatusAccepted => 'स्वीकारली';

  @override
  String get offerStatusRejected => 'नाकारली';

  @override
  String get offerStatusCountered => 'काउंटर केली';

  @override
  String get offerStatusWithdrawn => 'मागे घेतली';

  @override
  String get offerStatusExpired => 'मुदत संपली';

  @override
  String offerExpiresIn(String time) {
    return 'ऑफरची मुदत $time मध्ये संपेल';
  }

  @override
  String get offerSentConfirmation => 'विक्रेत्याला ऑफर पाठवली आहे.';

  @override
  String get offerAcceptedConfirmation =>
      'ऑफर स्वीकारली. चॅटमध्ये सुरक्षितपणे पिकअप ठरवा.';

  @override
  String get offerEmptyState => 'अद्याप कोणतीही ऑफर नाही.';

  @override
  String get fairPriceTitle => 'योग्य-किंमत अंदाज';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'सामान्य श्रेणी: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'बाजार मध्यमान: $median';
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
      other: '$count तुलनात्मक लिस्टिंगवर आधारित',
      one: '1 तुलनात्मक लिस्टिंगवर आधारित',
      zero: 'कोणत्याही तुलनात्मक लिस्टिंग नाहीत',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'विश्वसनीय अंदाजासाठी जवळचा पुरेसा डेटा नाही.';

  @override
  String get fairPriceDisclaimer =>
      'अंदाज जवळच्या अलीकडील तत्सम लिस्टिंगवर आधारित आहेत आणि स्थितीनुसार बदलू शकतात.';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'बाजार मध्यमानापेक्षा $percent% कमी';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'बाजार मध्यमानापेक्षा $percent% जास्त';
  }

  @override
  String get assistantInputHint =>
      'इंग्रजी किंवा मल्याळममध्ये काहीही विचारा...';

  @override
  String get assistantSendSemantic => 'सहाय्यकाला संदेश पाठवा';

  @override
  String get assistantThinking => 'विचार करत आहे...';

  @override
  String get assistantClearChat => 'चॅट साफ करा';

  @override
  String get assistantError =>
      'सहाय्यक आत्ता प्रतिसाद देऊ शकला नाही. कृपया पुन्हा प्रयत्न करा.';

  @override
  String get assistantWelcome =>
      'नमस्कार! मी तुमच्यासाठी जवळच्या लिस्टिंग शोधू शकतो, योग्य किमती तपासू शकतो किंवा अलर्ट सेट करू शकतो.';

  @override
  String get assistantSuggestionNearby => 'जवळच्या स्कूटर शोधा';

  @override
  String get assistantSuggestionFairPrice => 'ही किंमत योग्य आहे का?';

  @override
  String get assistantSuggestionAlert => 'किमती कमी झाल्यावर अलर्ट करा';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count जुळणाऱ्या लिस्टिंग सापडल्या',
      one: '1 जुळणारी लिस्टिंग सापडली',
      zero: 'कोणतीही जुळणारी लिस्टिंग सापडली नाही',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'मंजुरीच्या प्रतीक्षेत';

  @override
  String get agentActionStatusApproved => 'मंजूर';

  @override
  String get agentActionStatusRejected => 'नाकारले';

  @override
  String get agentActionStatusExpired => 'मुदत संपली';

  @override
  String get agentActionStatusExecuted => 'पूर्ण';

  @override
  String get agentActionConfirmApprove => 'ही AI कृती मंजूर करायची का?';

  @override
  String get agentActionConfirmReject => 'ही AI कृती नाकारायची का?';

  @override
  String get agentActionEmpty =>
      'तुमच्या मंजुरीच्या प्रतीक्षेत कोणतीही AI कृती नाही.';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName ने विनंती केली';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time मध्ये मुदत संपेल';
  }

  @override
  String get agentActionHitlNotice =>
      'जोडलेल्या AI सहाय्यकांकडून होणाऱ्या बदल कृतींना नेहमी तुमची मॅन्युअल मंजुरी आवश्यक असते.';

  @override
  String get boostTitle => 'लिस्टिंग बूस्ट करा';

  @override
  String get boostSubtitle =>
      'प्रमोटेड प्लेसमेंटसह जवळच्या अधिक खरेदीदारांपर्यंत पोहोचा.';

  @override
  String get boostPlan3Days => '3-दिवसांचा बूस्ट';

  @override
  String get boostPlan7Days => '7-दिवसांचा बूस्ट';

  @override
  String get boostPlanTop7Days => 'टॉप स्लॉट (7 दिवस)';

  @override
  String get boostCheckoutCta => 'पेमेंटकडे पुढे जा';

  @override
  String get boostActiveLabel => 'बूस्ट सक्रिय';

  @override
  String boostExpiresOn(String date) {
    return 'बूस्ट $date ला संपेल';
  }

  @override
  String get boostFairnessCapNote =>
      'निष्पक्षता मर्यादा: प्रति पृष्ठ जास्तीत जास्त 2 प्रमोटेड लिस्टिंग.';

  @override
  String get nudgePriceDropTitle => 'सुचवलेली किंमत कपात';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'जवळच्या अधिक खरेदीदारांना आकर्षित करण्यासाठी तुमची किंमत $suggestedPrice पर्यंत कमी करा.';
  }

  @override
  String get nudgePriceDropApply => 'किंमत लागू करा';

  @override
  String get nudgePriceDropDismiss => 'रद्द करा';

  @override
  String get scamShieldTitle => 'फसवणूक सुरक्षा चेतावणी';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox वर सुरक्षित रहा. वस्तू पाहण्यापूर्वी कधीही आगाऊ पैसे देऊ नका किंवा OTP शेअर करू नका.';

  @override
  String get scamShieldOffPlatformPayment =>
      'अ‍ॅपच्या बाहेर किंवा संशयास्पद लिंकद्वारे पैसे देण्याच्या विनंत्यांपासून सावध रहा.';

  @override
  String get scamShieldOtpWarning =>
      'तुमचा OTP, UPI पिन किंवा बँक तपशील कधीही कोणाशीही शेअर करू नका.';

  @override
  String get scamShieldAdvanceWarning =>
      'असत्यापित वस्तूंसाठी आगाऊ रक्कम किंवा कुरिअर शुल्क पाठवणे टाळा.';

  @override
  String get scamShieldReportButton => 'संशयास्पद हालचालीची तक्रार करा';

  @override
  String get scamShieldSafetyTipsButton => 'सुरक्षा टिप्स';

  @override
  String get scamShieldDismissButton => 'समजले';

  @override
  String get quietHoursTitle => 'शांत वेळ';

  @override
  String get quietHoursSubtitle =>
      'तुम्ही विश्रांती घेत असताना अनावश्यक सूचना म्यूट करा.';

  @override
  String get quietHoursToggleLabel => 'शांत वेळ सुरू करा';

  @override
  String get quietHoursStartLabel => 'सुरू होण्याची वेळ';

  @override
  String get quietHoursEndLabel => 'संपण्याची वेळ';

  @override
  String quietHoursActiveHint(String time) {
    return '$time पर्यंत सूचना म्यूट केल्या आहेत';
  }

  @override
  String get quietHoursSaved => 'शांत वेळ अपडेट केली.';

  @override
  String get lowDataModeTitle => 'कमी-डेटा मोड';

  @override
  String get lowDataModeSubtitle => 'मंद कनेक्शनवर मोबाइल डेटा वापर कमी करा.';

  @override
  String get lowDataModeToggleLabel => 'कमी-डेटा मोड सुरू करा';

  @override
  String get lowDataModeDescription =>
      'कमी-रिझोल्यूशनचे फोटो लोड करते, व्हिडिओ ऑटोप्ले बंद करते आणि नकाशा टाइल्स जास्त वेळ कॅश करते.';

  @override
  String get oauthClientsTitle => 'जोडलेले AI सहाय्यक';

  @override
  String get oauthClientsSubtitle =>
      'तुमच्या Sell-Ox खात्याशी जोडलेली बाह्य अ‍ॅप्स व्यवस्थापित करा.';

  @override
  String get oauthClientsEmpty => 'अद्याप कोणतेही AI सहाय्यक जोडलेले नाहीत.';

  @override
  String get oauthClientDisconnect => 'डिस्कनेक्ट करा';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName डिस्कनेक्ट करायचे का? त्याला तुमच्या खात्याचा अ‍ॅक्सेस तात्काळ गमवावा लागेल.';
  }

  @override
  String oauthClientLastUsed(String time) {
    return '$time शेवटचा वापर';
  }

  @override
  String get oauthScopeWriteBadge => 'बदल अ‍ॅक्सेस';

  @override
  String get oauthScopeListingsWrite =>
      'लिस्टिंगचा मसुदा तयार करा आणि संपादित करा';

  @override
  String get oauthScopeOffersWrite => 'ऑफर तयार करा';

  @override
  String get oauthScopeAlertsWrite => 'अलर्ट व्यवस्थापित करा';

  @override
  String get videoTitle => 'छोटा व्हिडिओ';

  @override
  String get videoAddButton => 'छोटा व्हिडिओ जोडा';

  @override
  String get videoRecordButton => 'व्हिडिओ रेकॉर्ड करा';

  @override
  String get videoPickButton => 'गॅलरीतून निवडा';

  @override
  String videoDurationLimitHint(int seconds) {
    return '$seconds सेकंदांपर्यंतचा छोटा व्हिडिओ';
  }

  @override
  String get videoUploading => 'व्हिडिओ अपलोड होत आहे...';

  @override
  String get videoProcessing => 'व्हिडिओवर प्रक्रिया सुरू आहे...';

  @override
  String get videoReady => 'व्हिडिओ तयार आहे';

  @override
  String get videoRemoveButton => 'व्हिडिओ काढा';

  @override
  String get videoPlaySemantic => 'व्हिडिओ प्ले करा';

  @override
  String get videoPauseSemantic => 'व्हिडिओ थांबवा';

  @override
  String get videoMuteSemantic => 'व्हिडिओ म्यूट करा';

  @override
  String get videoUnmuteSemantic => 'व्हिडिओ अनम्यूट करा';

  @override
  String videoErrorTooLong(int seconds) {
    return 'व्हिडिओ $seconds सेकंद किंवा त्यापेक्षा लहान असावा.';
  }

  @override
  String get videoErrorUploadFailed =>
      'व्हिडिओ अपलोड अयशस्वी झाले. कृपया पुन्हा प्रयत्न करा.';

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
  String get languageComingSoonHeader => 'लवकरच येत आहे';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language लवकरच येत आहे — सध्या $fallback दाखवत आहोत.';
  }

  @override
  String get agentActionsAppBarTitle => 'एजंट कृती इनबॉक्स';

  @override
  String get agentActionsAll => 'सर्व';

  @override
  String get agentActionsPending => 'प्रलंबित';

  @override
  String get agentActionsApproved => 'मंजूर';

  @override
  String get agentActionsRejected => 'नाकारले';

  @override
  String get agentActionsExpired => 'मुदत संपली';

  @override
  String get agentActionsEmptyState =>
      'सध्या मंजुरीसाठी कोणत्याही एजंट कृती प्रलंबित नाहीत.';

  @override
  String get agentActionsApprove => 'मंजूर करा';

  @override
  String get agentActionsEditAndApprove => 'संपादित करून मंजूर करा';

  @override
  String get agentActionsReject => 'नाकारा';

  @override
  String get agentActionsCancel => 'रद्द करा';

  @override
  String get agentActionsRefresh => 'रिफ्रेश करा';

  @override
  String get agentActionsDismiss => 'बंद करा';

  @override
  String get agentActionsStaleBannerTitle =>
      'कृतीची स्थिती बदलली (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'मंजूर करण्यापूर्वी तपासा आणि संपादित करा';

  @override
  String get agentActionsProposedChanges => 'प्रस्तावित बदल';

  @override
  String get agentActionsInvalidAmount => 'योग्य धन INR रक्कम प्रविष्ट करा';

  @override
  String get agentActionsBefore => 'आधी';

  @override
  String get agentActionsAfter => 'नंतर';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count प्रलंबित';
  }

  @override
  String get agentActionsCountdownExpired => 'मुदत संपली';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hours ता $minutes मि बाकी';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutes मि $seconds से बाकी';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$seconds से बाकी';
  }

  @override
  String get aiConnectAppBarTitle => 'तुमचे AI जोडा (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT किंवा Cursor मध्ये Sell-Ox वापरा';

  @override
  String get aiConnectHeroSubhead =>
      'Technopark जवळचे प्लॉट शोधा, बाइक्सची तुलना करा किंवा रिअल टाइममध्ये योग्य किंमत तपासा.';

  @override
  String get aiConnectTryAskingTitle => 'तुमच्या AI ला हे विचारून पहा';

  @override
  String get aiConnectCopiedToast => 'क्लिपबोर्डवर कॉपी केले';

  @override
  String get aiConnectServerOnline => 'सर्व्हर ऑनलाइन';

  @override
  String get aiConnectServerOffline => 'सर्व्हर ऑफलाइन';

  @override
  String get aiConnectCopyUrl => 'URL कॉपी करा';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'आज $used / $limit कॉल्स ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'दररोज सकाळी 05:30 AM IST ला रीसेट होते';

  @override
  String get aiConnectShowOnceTitle =>
      'हा टोकन आताच कॉपी करा — तो पुन्हा दाखवला जाणार नाही';

  @override
  String get aiConnectShowOnceBody =>
      'तुमच्या सुरक्षेसाठी Sell-Ox फक्त वन-वे SHA-256 हॅश साठवते.';

  @override
  String get aiConnectCopyToken => 'टोकन कॉपी करा';

  @override
  String get aiConnectDismiss => 'बंद करा';

  @override
  String get aiConnectConfigSnippetsTitle => '1-टॅप क्लायंट कॉन्फिग स्निपेट्स';

  @override
  String get aiConnectCopyConfig => 'कॉन्फिग कॉपी करा';

  @override
  String get aiConnectPatSectionTitle => 'पर्सनल अ‍ॅक्सेस टोकन्स (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT तयार करा';

  @override
  String get aiConnectNoTokensYet =>
      'अद्याप टोकन नाही. तुमचा AI क्लायंट जोडण्यासाठी रीड-ओन्ली PAT तयार करा.';

  @override
  String get aiConnectRevoke => 'रद्द करा';

  @override
  String get aiConnectRevokeAllTitle => 'सर्व AI अ‍ॅक्सेस रद्द करा';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'सर्व AI क्लायंट्सवरील सर्व सक्रिय PAT टोकन्स ताबडतोब अवैध करा.';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'सर्व AI टोकन्स रद्द करायचे का?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'प्रत्येक जोडलेल्या AI क्लायंटचा अ‍ॅक्सेस ताबडतोब बंद होईल (401 UNAUTHORIZED).';

  @override
  String get aiConnectCancel => 'रद्द करा';

  @override
  String get aiConnectConfirm => 'निश्चित करा';

  @override
  String get aiConnectAuditTitle => 'MCP ऑडिट लॉग';

  @override
  String get aiConnectAuditEmpty =>
      'अद्याप कोणतीही AI टूल अ‍ॅक्टिव्हिटी नाही — वरील कॉन्फिग कॉपी करा आणि तुमच्या AI ला Sell-Ox बद्दल विचारा!';

  @override
  String get aiConnectLoadMore => 'अधिक पहा';

  @override
  String get aiConnectCreatePatTitle => 'पर्सनल अ‍ॅक्सेस टोकन तयार करा';

  @override
  String get aiConnectTokenLabel => 'टोकन लेबल';

  @override
  String get aiConnectTokenLabelHint => 'उदा. Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'स्कोप्स (फेज 1 रीड-ओन्ली)';

  @override
  String get aiConnectPhase2Badge => 'फेज 2';

  @override
  String get aiConnectExpiryLabel => 'मुदत';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days दिवस';
  }

  @override
  String get aiConnectAllTools => 'सर्व';

  @override
  String get aiConnectNeverUsed => 'कधीही वापरलेले नाही';

  @override
  String get aiConnectRefresh => 'रिफ्रेश करा';

  @override
  String get aiConnectConnectedOauthTitle => 'जोडलेले OAuth 2.1 क्लायंट्स';

  @override
  String get aiConnectScopeListingsReadLabel => 'जाहिराती वाचा';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'सार्वजनिक जाहिराती शोधा, ब्राउझ करा, तुलना करा आणि पहा.';

  @override
  String get aiConnectScopeMarketReadLabel => 'मार्केट आकडेवारी वाचा';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'योग्य किंमत श्रेणी, परिसरातील सरासरी आणि किमतींचे कल.';

  @override
  String get aiConnectScopeAccountReadLabel => 'माझे खाते वाचा';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'तुमच्या जतन केलेल्या वस्तू, अलर्ट्स आणि जाहिरातींचा सारांश पहा.';

  @override
  String get aiConnectScopeListingsWriteLabel => 'जाहिराती लिहा';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'जाहिराती ड्राफ्ट करा, अपडेट करा, प्रकाशित करा किंवा विकल्या गेल्या म्हणून चिन्हांकित करा (HITL मंजुरी).';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'अलर्ट्स व्यवस्थापित करा';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'जतन केलेले शोध आणि वॉचलिस्ट आयटम तयार करा किंवा थांबवा.';

  @override
  String get aiConnectScopeOffersWriteLabel => 'ऑफर्स पाठवा';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'तुमच्या स्पष्ट मंजुरीनंतर ऑफर्स सुचवा.';

  @override
  String get aiConnectStarterPlotsTitle => 'सर्वोत्तम मूल्याचे प्लॉट';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam च्या 5 KM परिसरात ₹60 लाखांखालील सर्वोत्तम निवासी प्लॉट शोधा आणि प्रति cent किमतीची तुलना करा.';

  @override
  String get aiConnectStarterScooterTitle => 'स्कूटर किंमत तपासणी';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram मध्ये ₹55,000 खालील Honda Activa जाहिरातींची तुलना करा आणि चांगल्या डील्स दाखवा.';

  @override
  String get aiConnectStarterLaptopTitle => 'जवळपासच्या लॅपटॉप डील्स';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom किंवा Kowdiar जवळ ₹45,000 खालील 16 GB RAM असलेले पडताळणीकृत लॅपटॉप सुचवा.';

  @override
  String get aiConnectOauthEmpty =>
      'अद्याप कोणतेही OAuth 2.1 क्लायंट्स जोडलेले नाहीत.';

  @override
  String get aiConnectOauthDisconnect => 'डिस्कनेक्ट करा';

  @override
  String get aiConnectOauthWriteNotice =>
      'राईट स्कोप्ससाठी तुमची स्पष्ट HITL मंजुरी आवश्यक आहे.';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'नेहमी विचारा (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'प्रत्येक राईट टूल कॉल तुमच्या पुनरावलोकनासाठी प्रलंबित HITL प्रस्ताव तयार करतो.';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'कमी-जोखमीच्या कृतींना परवानगी द्या (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING आणि ASK_QUESTION ला आपोआप मंजुरी मिळते; मोठ्या बदलांसाठी मंजुरी आवश्यक आहे.';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'बदलांना कधीही परवानगी देऊ नका (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'या MCP क्लायंटकडून येणारे सर्व राईट/म्यूटेशन टूल कॉल्स ब्लॉक करते (रीड-ओन्ली अ‍ॅक्सेस).';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName साठी MCP मंजुरी धोरण';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP मंजुरी धोरण';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'इशारा (NEVER_ALLOW): $clientName कडून येणारे सर्व राईट आणि म्यूटेशन टूल कॉल्स HITL प्रस्ताव तयार न करता ताबडतोब नाकारले जातील.';
  }

  @override
  String get alertsTitle => 'जतन केलेले शोध आणि अलर्ट';

  @override
  String get alertsSettingsTooltip => 'अलर्ट प्राधान्ये';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit पैकी $used अलर्ट वापरले';
  }

  @override
  String get alertsQuotaReached =>
      'अलर्टची मर्यादा पूर्ण झाली — न वापरलेला शोध हटवा किंवा अपग्रेड करा';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km परिसर';
  }

  @override
  String get alertsPolygonBadge => 'रेखाटलेले क्षेत्र';

  @override
  String alertsNewMatches(int count) {
    return '$count नवीन';
  }

  @override
  String get alertsPausedLabel => 'थांबवलेले';

  @override
  String get alertsFrequencyInstant => 'त्वरित';

  @override
  String get alertsFrequencyDaily => 'दररोज';

  @override
  String get alertsFrequencyWeekly => 'साप्ताहिक';

  @override
  String get alertsFrequencyOff => 'बंद';

  @override
  String get alertsFrequencyUnknown => 'अज्ञात';

  @override
  String get alertsFrequencyInstantDesc => 'जुळणारी जाहिरात येताच सूचना द्या.';

  @override
  String get alertsFrequencyDailyDesc => 'दररोज एक सारांश सूचना.';

  @override
  String get alertsFrequencyWeeklyDesc => 'दर आठवड्याला एक सारांश सूचना.';

  @override
  String get alertsFrequencyOffDesc =>
      'थांबवलेले — कोणतीही सूचना पाठवली जात नाही.';

  @override
  String get alertsViewMatches => 'जुळणाऱ्या जाहिराती पहा';

  @override
  String get alertsShowOnMap => 'नकाशा';

  @override
  String get alertsRename => 'नाव बदला';

  @override
  String get alertsRenameTitle => 'अलर्टचे नाव बदला';

  @override
  String get alertsNameFieldLabel => 'अलर्टचे नाव';

  @override
  String get alertsDelete => 'हटवा';

  @override
  String get alertsDeleteTitle => 'जतन केलेला शोध हटवायचा का?';

  @override
  String get alertsDeleteMessage =>
      'या शोधासाठी तुम्हाला अलर्ट मिळणे बंद होईल.';

  @override
  String get alertsSave => 'जतन करा';

  @override
  String get alertsCancel => 'रद्द करा';

  @override
  String get alertsEmptyTitle => 'कोणतेही जतन केलेले शोध अलर्ट नाहीत';

  @override
  String get alertsEmptySubtitle =>
      'त्वरित अलर्ट मिळवण्यासाठी शोधा किंवा ब्राउझमध्ये फिल्टर करा आणि \'शोध जतन करा\' वर टॅप करा.';

  @override
  String get alertsExploreMap => 'नकाशावर शोधा';

  @override
  String get alertsLoadError => 'जतन केलेले शोध लोड करता आले नाहीत';

  @override
  String get alertsUpdateError => 'अलर्ट अपडेट करता आला नाही';

  @override
  String get alertsRetry => 'पुन्हा प्रयत्न करा';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'बहुभुज क्षेत्र पूर्वदृश्य ($count बिंदू)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'क्षेत्र पूर्वदृश्य';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI सहाय्यक';

  @override
  String get assistantComposerHint =>
      'जाहिराती, योग्य किंमत किंवा ऑफरबद्दल विचारा...';

  @override
  String get assistantSend => 'पाठवा';

  @override
  String get assistantStop => 'थांबवा';

  @override
  String get assistantAskAiTitle => 'AI ला विचारा';

  @override
  String get assistantAskAiSubtitle =>
      'तुमचा सक्रिय मोड, स्थान आणि भाषेची जाणीव असलेले.';

  @override
  String get assistantListingContextPrefix => 'जाहिरात:';

  @override
  String get assistantClearScope => 'साफ करा';

  @override
  String get assistantApprovalRequired => 'मंजुरी आवश्यक';

  @override
  String get assistantApprove => 'मंजूर करा';

  @override
  String get assistantReject => 'नाकारा';

  @override
  String get assistantApproved => 'मंजूर झाले';

  @override
  String get assistantRejected => 'नाकारले';

  @override
  String get assistantToolRunning => 'सुरू आहे...';

  @override
  String get assistantToolDone => 'पूर्ण';

  @override
  String get assistantToolFailed => 'अयशस्वी';

  @override
  String get assistantViewListing => 'पहा';

  @override
  String get assistantRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get assistantStreaming => 'विचार करत आहे...';

  @override
  String get assistantSendOfferLabel => 'ऑफर पाठवा';

  @override
  String get assistantAskSellerLabel => 'विक्रेत्याला प्रश्न विचारा';

  @override
  String get assistantDefaultFairDealsLabel => 'जवळचे चांगले सौदे';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'सध्या माझ्या जवळच्या उत्तम सौद्यांच्या जाहिराती दाखवा.';

  @override
  String get assistantDefaultCompareLabel => 'सर्वोत्तम पर्यायांची तुलना';

  @override
  String get assistantDefaultComparePrompt =>
      'किंमत आणि मूल्याच्या आधारे या मोडमधील टॉप 3 जाहिरातींची तुलना करा.';

  @override
  String get assistantDefaultDraftOfferLabel => 'ऑफरचा मसुदा तयार करा';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'मला आवडलेल्या जाहिरातीसाठी योग्य ऑफर तयार करण्यात मदत करा.';

  @override
  String get browseFilters => 'फिल्टर';

  @override
  String get browseSort => 'क्रमवारी';

  @override
  String get browseMapView => 'नकाशा';

  @override
  String get browseResetAll => 'सर्व रीसेट करा';

  @override
  String get browseAllCategories => 'सर्व';

  @override
  String get browseGridTooltip => 'ग्रिड दृश्य';

  @override
  String get browseListTooltip => 'यादी दृश्य';

  @override
  String get browseEmptyTitle => 'या फिल्टरसाठी जाहिराती नाहीत';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'सध्या $radiusKm km परिसरात कोणत्याही जाहिराती नाहीत.';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'सध्या $areaLabel परिसरात कोणत्याही जाहिराती नाहीत.';
  }

  @override
  String get browseAllIndiaLabel => 'संपूर्ण भारत';

  @override
  String get browseWidenRadius => 'परिसर वाढवा';

  @override
  String get browseClearFilters => 'फिल्टर काढा';

  @override
  String get browseRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get browseRetryLoadMore => 'आणखी लोड करण्याचा पुन्हा प्रयत्न करा';

  @override
  String get browseEndOfFeed => 'तुम्ही सर्व जुळणाऱ्या जाहिराती पाहिल्या आहेत';

  @override
  String get browseOfflineBanner => 'ऑफलाइन — जतन केलेल्या जाहिराती दाखवत आहोत';

  @override
  String get browseErrorLoading => 'सध्या जाहिराती लोड करता आल्या नाहीत';

  @override
  String get browseSelectCategoryHint => 'विशिष्ट फिल्टरसाठी उप-श्रेणी निवडा';

  @override
  String browseResultsCount(int count) {
    return '$count निकाल';
  }

  @override
  String get browseSortNewest => 'नवीनतम';

  @override
  String get browseSortNearest => 'सर्वात जवळचे';

  @override
  String get browseSortPriceAsc => 'किंमत: कमी ते जास्त';

  @override
  String get browseSortPriceDesc => 'किंमत: जास्त ते कमी';

  @override
  String get browseSortRelevance => 'संबंधितता';

  @override
  String get browseSortBestValue => 'सर्वोत्तम मूल्य';

  @override
  String get browseSortMostSaved => 'सर्वाधिक जतन केलेले';

  @override
  String get browseSortSubtitleBestValue =>
      'योग्य किंमत, अंतर आणि विश्वासावर आधारित';

  @override
  String get browseSortSubtitleNewest => 'सर्वात अलीकडे पोस्ट केलेल्या आधी';

  @override
  String get browseSortSubtitleNearest => 'सर्वात जवळच्या जाहिराती आधी';

  @override
  String get browseSortSubtitlePriceAsc => 'सर्वात कमी किमतीच्या आधी';

  @override
  String get browseSortSubtitlePriceDesc => 'सर्वात जास्त किमतीच्या आधी';

  @override
  String get browseSortSubtitleRelevance => 'कीवर्डशी सर्वोत्तम जुळणाऱ्या आधी';

  @override
  String get browseSortSubtitleMostSaved =>
      'खरेदीदारांनी सर्वाधिक जतन केलेल्या';

  @override
  String get browseRailRecentlyViewed => 'अलीकडे पाहिलेल्या';

  @override
  String get browseRailBecauseYouSaved => 'तुम्ही जतन केलेल्यांनुसार';

  @override
  String get browseReset => 'रीसेट';

  @override
  String get browseDistanceAndArea => 'अंतर आणि परिसर';

  @override
  String get browseOffAnyArea => 'बंद (कोणताही परिसर)';

  @override
  String get browseListingType => 'जाहिरातीचा प्रकार';

  @override
  String get browseListingTypeSale => 'विक्री';

  @override
  String get browseListingTypeRent => 'भाड्याने';

  @override
  String get browseListingTypeFree => 'मोफत';

  @override
  String get browseCondition => 'स्थिती';

  @override
  String get browseByCategory => 'श्रेणीनुसार पहा';

  @override
  String get browsePickSubCategoryHint =>
      'अधिक अचूक फिल्टरसाठी उप-श्रेणी निवडा';

  @override
  String get browseApplyFilters => 'फिल्टर लागू करा';

  @override
  String get browseDistance => 'अंतर';

  @override
  String compareTitleWithCount(int count) {
    return 'तुलना ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'मापदंड';

  @override
  String get compareDiffOnlyLabel => 'फक्त फरक हायलाइट करा';

  @override
  String get compareCrossModeWarning =>
      'वेगवेगळ्या मोडमधील वस्तूंची तुलना होत आहे — समान किंमत, अंतर आणि विश्वास मापदंड दाखवत आहोत.';

  @override
  String get compareMaxFourToast =>
      'एका वेळी जास्तीत जास्त 4 वस्तूंची तुलना करता येते';

  @override
  String get compareCrossModeToast => 'वेगळ्या मोडमधील वस्तू जोडली';

  @override
  String get compareCopyAiPrompt => 'AI प्रॉम्प्ट कॉपी करा';

  @override
  String get comparePromptCopied => 'Claude / ChatGPT साठी प्रॉम्प्ट कॉपी केला';

  @override
  String get compareClearTray => 'साफ करा';

  @override
  String get compareEmptyTitle =>
      'शेजारी-शेजारी तुलना करण्यासाठी 2 ते 4 जाहिराती निवडा';

  @override
  String get compareEmptySubtitle =>
      'कोणतीही जाहिरात येथे जोडण्यासाठी तुलना आयकॉनवर टॅप करा.';

  @override
  String get compareBrowseListings => 'जाहिराती ब्राउझ करा';

  @override
  String get compareRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get compareLoadError => 'तुलना तक्ता लोड करता आला नाही';

  @override
  String get compareRowPrice => 'किंमत';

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
  String get compareRowLocality => 'परिसर';

  @override
  String get compareRowSeller => 'विक्रेता';

  @override
  String get compareRowVerdict => 'योग्य किंमत';

  @override
  String get compareBestBadge => 'सर्वोत्तम';

  @override
  String get compareSoldBadge => 'विकली गेली';

  @override
  String get dealsTitle => 'व्यवहार';

  @override
  String get dealsRoleAll => 'सर्व';

  @override
  String get dealsRoleBuying => 'खरेदी';

  @override
  String get dealsRoleSelling => 'विक्री';

  @override
  String get dealsStatusOpen => 'सुरू';

  @override
  String get dealsStatusArchived => 'संग्रहित';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'फिल्टर: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count AI मंजुऱ्या प्रलंबित',
      one: '1 AI मंजुरी प्रलंबित',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'तपासा';

  @override
  String get dealsEmptyAllTitle => 'अद्याप कोणतेही संभाषण नाही';

  @override
  String get dealsEmptyAllSubtitle =>
      'खरेदी किंवा विक्रीसाठी जवळच्या कोणत्याही जाहिरातीवरून चॅट सुरू करा.';

  @override
  String get dealsEmptyBuying => 'अद्याप खरेदीचे चॅट नाहीत';

  @override
  String get dealsEmptySelling => 'अद्याप विक्रीचे चॅट नाहीत';

  @override
  String get dealsEmptyArchived => 'संग्रहित चॅट नाहीत';

  @override
  String get dealsExploreNearby => 'जवळचे पहा';

  @override
  String get dealsArchivedToast => 'संभाषण संग्रहित केले';

  @override
  String get dealsUndo => 'मागे घ्या';

  @override
  String get dealsArchive => 'चॅट संग्रहित करा';

  @override
  String get dealsBlockUser => 'वापरकर्त्यास ब्लॉक करा';

  @override
  String get dealsReport => 'तक्रार करा';

  @override
  String get dealsMarkSold => 'विक्री पूर्ण';

  @override
  String get dealsBlockedBanner => 'आपण या संभाषणात आता संदेश पाठवू शकत नाही.';

  @override
  String get dealsBlockConfirmTitle => 'या वापरकर्त्यास ब्लॉक करायचे का?';

  @override
  String get dealsReportSubmitted => 'तक्रार नोंदवली गेली. धन्यवाद.';

  @override
  String get dealsCancel => 'रद्द करा';

  @override
  String get dealsConfirm => 'निश्चित करा';

  @override
  String get dealsSubmit => 'पाठवा';

  @override
  String get dealsRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get dealsTapToRetry => 'पुन्हा प्रयत्न करण्यासाठी टॅप करा';

  @override
  String get dealsTypeMessageHint => 'संदेश लिहा...';

  @override
  String get dealsTypingLabel => 'टाइप करत आहे...';

  @override
  String get dealsPhotoLabel => 'फोटो';

  @override
  String get dealsStartSafelyPrompt => 'Sell-Ox वर सुरक्षितपणे संभाषण सुरू करा';

  @override
  String get dealsScamWarningDefault =>
      'सुरक्षा सूचना: कधीही आगाऊ रक्कम देऊ नका किंवा OTP/पेमेंट QR शेअर करू नका.';

  @override
  String get dealsLoadError => 'संभाषणे लोड करता आली नाहीत';

  @override
  String get dealsReconnecting => 'लाइव्ह चॅट पुन्हा जोडत आहे...';

  @override
  String get dealsQuickReplySeller1 => 'होय, अजून उपलब्ध आहे!';

  @override
  String get dealsQuickReplySeller2 => 'आपल्याला केव्हा तपासायचे आहे?';

  @override
  String get dealsQuickReplySeller3 => 'थोडी तडजोड शक्य आहे';

  @override
  String get dealsQuickReplySeller4 => 'जवळच्या सार्वजनिक ठिकाणी भेटू शकतो';

  @override
  String get dealsQuickReplyBuyer1 => 'हे अजून उपलब्ध आहे का?';

  @override
  String get dealsQuickReplyBuyer2 => 'आपली सर्वोत्तम किंमत काय आहे?';

  @override
  String get dealsQuickReplyBuyer3 => 'आपण आज भेटू शकतो का?';

  @override
  String get dealsQuickReplyBuyer4 => 'आपण अधिक फोटो पाठवू शकाल का?';

  @override
  String get dealsAiApprovals => 'AI मंजुऱ्या';

  @override
  String get dealsFocusAddedToast => 'मुख्य फोकस व्यवहारांमध्ये हलवले';

  @override
  String get dealsFocusRemovedToast => 'मुख्य फोकस व्यवहारांमधून काढले';

  @override
  String get dealsOutOfFocusAddedToast =>
      'कमी प्राधान्याच्या व्यवहारांमध्ये हलवले';

  @override
  String get dealsOutOfFocusRemovedToast => 'सर्व संभाषणांमध्ये परत आणले';

  @override
  String get dealsAllConversations => 'सर्व संभाषणे';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'मुख्य फोकस व्यवहार ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'मुख्य फोकस व्यवहार · येथे पिन करण्यासाठी कोणत्याही चॅटवरील ☆ वर टॅप करा';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'कमी प्राधान्याचे व्यवहार ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'मास्क्ड रिले कॉल ब्रिज तयार आहे ($scheme: relay)';
  }

  @override
  String get dealsOfferAmountLabel => 'ऑफर रक्कम (INR)';

  @override
  String get dealsOfferNoteLabel => 'देवाणघेवाण किंवा पिकअप टीप (ऐच्छिक)';

  @override
  String get dealsNoSafeMeetSpots =>
      'या ठिकाणासाठी अद्याप सुरक्षित भेटण्याची ठिकाणे सापडली नाहीत.';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI च्या मदतीने आपल्याजवळील सुरक्षित भेटण्याची ठिकाणे शोधत आहे...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'जाहिरातीच्या परिसरातील सूचना: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'आपल्याजवळील सूचना: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'भेटीबाबतच्या टिपा (ऐच्छिक)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot भेट सुचवा';

  @override
  String get dealsIdVerified => 'ओळखपत्र पडताळलेले';

  @override
  String get dealsVerifiedDealer => 'पडताळलेले डीलर';

  @override
  String get dealsPhoneVerified => 'फोन पडताळलेला';

  @override
  String get dealsMakeOffer => 'ऑफर द्या';

  @override
  String get dealsScheduleVisit => 'भेट ठरवा';

  @override
  String get dealsStageToggle => 'व्यवहाराचा टप्पा';

  @override
  String get dealsIcsCopied => 'कॅलेंडर आमंत्रण (.ics) क्लिपबोर्डवर कॉपी केले';

  @override
  String get dealsSafetySummaryCopied =>
      'शेअर करण्यासाठी सुरक्षा प्रवास सारांश कॉपी केला';

  @override
  String get dealsOfferAccepted => 'स्वीकारली';

  @override
  String get dealsOfferDeclined => 'नाकारली';

  @override
  String get dealsOfferWithdrawn => 'मागे घेतली';

  @override
  String get dealsOfferExpired => 'मुदत संपली';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours तास $minutes मिनिटांत संपेल';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes मिनिटांत संपेल';
  }

  @override
  String get dealsScamBannerTitle => 'सावधान राहा — कधीही आगाऊ रक्कम देऊ नका';

  @override
  String get dealsScamBannerBody =>
      'कधीही UPI वर आगाऊ पैसे पाठवू नका, पैसे मिळवण्यासाठी पेमेंट QR स्कॅन करू नका किंवा OTP शेअर करू नका.';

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
    return '$meters m';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km km';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox सुरक्षा प्रवास सारांश\n• वस्तू: $listingTitle\n• भेट कोणाशी: $counterpartyName\n• वेळ: $formattedIst\n• ठिकाण: $location$spotTag\n• स्थिती: $status\nसुरक्षा सूचना: सार्वजनिक/CCTV असलेल्या ठिकाणीच भेटा. कधीही UPI आगाऊ रक्कम देऊ नका किंवा OTP शेअर करू नका.';
  }

  @override
  String get dealsTimelineInquiry => 'चौकशी';

  @override
  String get dealsTimelineNegotiating => 'वाटाघाटी';

  @override
  String get dealsTimelineVisitScheduled => 'भेट ठरली';

  @override
  String get dealsTimelineAgreed => 'निश्चित';

  @override
  String get dealsTimelineCompleted => 'पूर्ण';

  @override
  String get dealsChatOnly => 'फक्त चॅट';

  @override
  String get dealsMaskedCall => 'मास्क्ड कॉल';

  @override
  String get dealsCallsDisabledSemantics => 'कॉल बंद आहेत — फक्त चॅट मोड';

  @override
  String get dealsMaskedCallSemantics => 'गोपनीयता-संरक्षित मास्क्ड कॉल करा';

  @override
  String get dealsSafetyWarningLabel => 'सुरक्षा सूचना';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'व्यवहाराच्या प्रगतीचा टप्पा: $stage';
  }

  @override
  String get dealsTimelineTitle => 'व्यवहाराचा कालक्रम';

  @override
  String get dealsCancelled => 'रद्द';

  @override
  String get dealsOfferDraft => 'मसुदा ऑफर';

  @override
  String get dealsOfferYours => 'आपली ऑफर';

  @override
  String get dealsOfferReceived => 'मिळालेली ऑफर';

  @override
  String get dealsOfferSend => 'ऑफर पाठवा';

  @override
  String get dealsOfferAccept => 'स्वीकारा';

  @override
  String get dealsOfferCounter => 'प्रति-ऑफर';

  @override
  String get dealsOfferDecline => 'नाकारा';

  @override
  String get dealsOfferWithdraw => 'मागे घ्या';

  @override
  String get dealsVisitConfirmed => 'निश्चित';

  @override
  String get dealsVisitNoShow => 'गैरहजर';

  @override
  String get dealsVisitCompleted => 'पूर्ण';

  @override
  String get dealsVisitRescheduled => 'वेळ बदलली';

  @override
  String get dealsVisitProposed => 'प्रस्तावित';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'निवडक SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'निश्चित झाल्यानंतर नेमका पत्ता दिसेल';

  @override
  String get dealsPrivacyHidden =>
      'भेट निश्चित होईपर्यंत नेमका पत्ता लपवलेला राहील';

  @override
  String get dealsVisitScheduleLabel => 'भेटीचे वेळापत्रक';

  @override
  String get dealsVisitScheduledTitle => 'ठरलेली भेट';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'कारण: $reason';
  }

  @override
  String get dealsVisitConfirm => 'भेट निश्चित करा';

  @override
  String get dealsVisitReschedule => 'वेळ बदला';

  @override
  String get dealsVisitAddToCalendar => 'कॅलेंडरमध्ये जोडा (.ics)';

  @override
  String get dealsVisitShareSafety => 'सुरक्षा प्रवास शेअर करा';

  @override
  String get exploreListView => 'यादी दृश्य';

  @override
  String get exploreSearchThisArea => 'या परिसरात शोधा';

  @override
  String get exploreMoreFilters => 'अधिक';

  @override
  String get exploreAllSubCategories => 'सर्व';

  @override
  String get exploreMyLocation => 'माझे स्थान';

  @override
  String get exploreRadiusTitle => 'शोध अंतर आणि परिसर';

  @override
  String get exploreApplyRadius => 'लागू करा';

  @override
  String exploreRadiusKm(int km) {
    return '$km KM';
  }

  @override
  String get exploreAllIndiaLabel => 'संपूर्ण भारत';

  @override
  String get exploreStateScopeLabel => 'राज्य';

  @override
  String get exploreSelectStateHint => 'राज्य निवडा';

  @override
  String get exploreHideBannerTooltip => 'लपवा';

  @override
  String get exploreSearchAllIndia => 'संपूर्ण भारतात शोधा';

  @override
  String exploreWidenToKm(int km) {
    return '$km KM पर्यंत वाढवा';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'ऑफलाइन — कॅश केलेला परिसर दाखवत आहे';

  @override
  String get exploreEmptyTitle => 'या परिसरात सध्या कोणतीही जाहिरात नाही';

  @override
  String get exploreClearFilters => 'फिल्टर काढा';

  @override
  String exploreListingsInView(int count) {
    return 'दृश्यात $count जाहिराती';
  }

  @override
  String get exploreExactPlotBoundary => 'अचूक प्लॉट सीमा';

  @override
  String get exploreApproximatePrivacyRing => 'अंदाजे स्थान';

  @override
  String get exploreRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get exploreErrorLoadingMap =>
      'सध्या नकाशाचे निकाल अपडेट करता आले नाहीत';

  @override
  String get exploreTechnoparkFallbackHint => 'Technopark परिसर दाखवत आहे';

  @override
  String get explorePriceVerdictGood => 'चांगली किंमत';

  @override
  String get explorePriceVerdictFair => 'योग्य किंमत';

  @override
  String get explorePriceVerdictHigh => 'जास्त किंमत';

  @override
  String get explorePriceVerdictUnknown => 'अंदाज नाही';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'तुमच्या स्थानावर केंद्रित करण्यासाठी डिव्हाइसचे लोकेशन (GPS) सुरू करा.';

  @override
  String get exploreGpsPermissionBlocked =>
      'तुमच्या जवळच्या जाहिराती पाहण्यासाठी लोकेशन परवानगी द्या.';

  @override
  String get exploreGpsAcquireFailed => 'सध्या GPS सिग्नल मिळू शकला नाही.';

  @override
  String get exploreSettings => 'सेटिंग्ज';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'या स्थानासाठी अद्याप SafeMeetSpot सापडले नाहीत.';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI च्या मदतीने तुमच्या जवळचे SafeMeetSpot शोधत आहोत...';

  @override
  String get exploreLassoAreaApplied => 'शोधासाठी निवडलेला भाग लागू केला आहे';

  @override
  String get exploreClusterFree => 'मोफत';

  @override
  String get exploreDistance => 'अंतर';

  @override
  String get exploreHeatmap => 'हीटमॅप';

  @override
  String get exploreDrawArea => 'भाग काढा';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI ला विचारा';

  @override
  String get exploreZoomToPlot => 'प्लॉटवर झूम करा';

  @override
  String get exploreZoomToAd => 'जाहिरातीवर झूम करा';

  @override
  String get exploreZoomBack => 'मागे झूम करा';

  @override
  String get exploreZoomInBannerTitle => 'या मोठ्या परिसरात खूप जाहिराती आहेत';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount पैकी $shownCount जाहिराती दाखवत आहे. सर्व जाहिराती अचूक पाहण्यासाठी झूम इन करा.';
  }

  @override
  String get exploreDismiss => 'बंद करा';

  @override
  String get exploreZoomIn => 'झूम इन';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'सर्व पहा ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'किंमत हीटमॅप';

  @override
  String get exploreHeatmapLow => 'कमी';

  @override
  String get exploreHeatmapHigh => 'जास्त';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'गोपनीयतेसाठी $suppressedCount परिसर लपवले आहेत (< $threshold तुलना)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'फक्त $threshold+ तुलना असलेल्या भागांसाठी दाखवले';
  }

  @override
  String get exploreHeatmapHideOverlay => 'ओव्हरले लपवा';

  @override
  String get exploreHeatmapShowOverlay => 'ओव्हरले दाखवा';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'परिसर निवडला ($count बिंदू)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'नकाशावर परिसर काढा ($count बिंदू)';
  }

  @override
  String get exploreLassoUndo => 'मागे घ्या';

  @override
  String get exploreLassoCloseShape => 'आकार पूर्ण करा';

  @override
  String get exploreLassoClear => 'साफ करा';

  @override
  String get exploreLassoSaveArea => 'हा परिसर जतन करा';

  @override
  String get exploreSafeMeetSpotSemantics => 'SafeMeetSpot निवडा';

  @override
  String get exploreSafeMeetSpotHeader => 'तुमच्या जवळचे SafeMeetSpot';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV किंवा सुरक्षा व्यवस्था असलेले, चांगला प्रकाश असलेले सार्वजनिक ठिकाण निवडा.';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'या फिल्टरनुसार कोणतेही SafeMeetSpot आढळले नाहीत.';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'बंद (नकाशा परिसर)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox मध्ये घेतलेले';

  @override
  String get listingNegotiable => 'वाटाघाटी शक्य';

  @override
  String get listingOpenToExchange => 'अदलाबदल शक्य';

  @override
  String get listingSoldBanner =>
      'ही वस्तू विकली गेली आहे. खालील सारख्या जाहिराती पहा.';

  @override
  String get listingReservedBanner => 'ही जाहिरात सध्या आरक्षित आहे.';

  @override
  String get listingUnavailableTitle => 'ही जाहिरात आता उपलब्ध नाही';

  @override
  String get listingBrowseNearby => 'जवळपास पहा';

  @override
  String get listingRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get listingApproxLocationCaption =>
      'अंदाजे क्षेत्र — विक्रेत्याच्या सुरक्षेसाठी अचूक पत्ता लपवला आहे';

  @override
  String get listingPlotBoundaryCaption => 'प्लॉटची सीमा रेषा';

  @override
  String get listingSpecificationsTitle => 'तपशील';

  @override
  String get listingDescriptionTitle => 'वर्णन';

  @override
  String get listingSimilarListingsTitle => 'सारख्या जाहिराती';

  @override
  String get listingSellerCardTitle => 'विक्रेता';

  @override
  String get listingViewProfile => 'प्रोफाइल पहा';

  @override
  String get listingChatWithSeller => 'विक्रेत्याशी चॅट करा';

  @override
  String get listingSave => 'जतन करा';

  @override
  String get listingSaved => 'जतन केले';

  @override
  String get listingReport => 'तक्रार करा';

  @override
  String get listingReportSubmitted => 'तक्रार सबमिट केली. धन्यवाद.';

  @override
  String get listingCancel => 'रद्द करा';

  @override
  String get listingSubmit => 'सबमिट करा';

  @override
  String get listingDetailsOptional => 'अधिक तपशील (ऐच्छिक)';

  @override
  String get listingAreaConverterTitle => 'क्षेत्रफळ आणि एकक दर';

  @override
  String get listingEmiEstimatorTitle => 'अंदाजित EMI कॅल्क्युलेटर';

  @override
  String get listingEmiMonthlyLabel => 'मासिक EMI';

  @override
  String get listingDownPaymentLabel => 'डाउन पेमेंट';

  @override
  String get listingInterestRateLabel => 'व्याज दर';

  @override
  String get listingTenureLabel => 'कालावधी';

  @override
  String get listingGadgetCalloutsTitle => 'प्रमुख वैशिष्ट्ये';

  @override
  String get listingBatteryHealth => 'बॅटरी आरोग्य';

  @override
  String get listingBillAvailable => 'मूळ बिल';

  @override
  String get listingBoxAvailable => 'मूळ बॉक्स';

  @override
  String get listingWarrantyLabel => 'वॉरंटी';

  @override
  String get listingPickupSizeLabel => 'पिकअप आकार';

  @override
  String get listingReasonScam => 'फसवणूक / घोटाळा';

  @override
  String get listingReasonMisleading => 'दिशाभूल करणारी माहिती';

  @override
  String get listingReasonOffensive => 'आक्षेपार्ह मजकूर';

  @override
  String get listingReasonOther => 'इतर';

  @override
  String get listingAskQuestionTitle => 'सार्वजनिक प्रश्न विचारा';

  @override
  String get listingAskQuestionHint =>
      'उदा. मूळ बिल किंवा सर्व्हिस इतिहास उपलब्ध आहे का?';

  @override
  String get listingPostQuestion => 'प्रश्न पोस्ट करा';

  @override
  String get listingYou => 'तुम्ही';

  @override
  String get listingReasonProhibitedItem => 'प्रतिबंधित वस्तू';

  @override
  String get listingReasonWrongCategory => 'चुकीची श्रेणी';

  @override
  String get listingReasonDuplicate => 'दुहेरी जाहिरात';

  @override
  String get listingReasonAlreadySold => 'आधीच विकली गेली';

  @override
  String get listingReportSheetSubtitle =>
      'कारण निवडा. तक्रार केलेल्या जाहिराती तुमच्या फीडमधून लगेच लपवल्या जातात.';

  @override
  String get listingReportSubmitError =>
      'सध्या तक्रार सबमिट करता आली नाही. कृपया पुन्हा प्रयत्न करा.';

  @override
  String get listingReportSubmittedTitle => 'तक्रार सबमिट केली';

  @override
  String get listingReportSubmittedHiddenBody =>
      'तक्रार सबमिट केली — ही जाहिरात तुमच्या फीडमधून लपवली आहे.';

  @override
  String get listingReportQuarantinedBody =>
      'सुरक्षा तपासणीसाठी ही जाहिरात तात्पुरती स्थगित केली आहे.';

  @override
  String get listingBlockSellerError =>
      'सध्या विक्रेत्याला ब्लॉक करता आले नाही.';

  @override
  String get listingBlockSeller => 'विक्रेत्याला ब्लॉक करा';

  @override
  String get listingDone => 'पूर्ण';

  @override
  String get listingSellerBlockedSnackbar =>
      'विक्रेत्याला ब्लॉक केले. त्यांच्या जाहिराती आता दिसणार नाहीत.';

  @override
  String get listingFallbackBandExplanation =>
      'जवळपासच्या सारख्या जाहिरातींवरून अंदाजित.';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'एकूण किंमत: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return '$qty साठी एकूण किंमत: $exactTotal';
  }

  @override
  String get listingAskAi => 'AI ला विचारा';

  @override
  String listingSellerSoldCount(int count) {
    return '$count विकले';
  }

  @override
  String get listingPhoneVerified => 'फोन पडताळलेला';

  @override
  String get listingEmailVerified => 'ईमेल पडताळलेला';

  @override
  String get listingIdVerified => 'ओळखपत्र पडताळलेले';

  @override
  String get listingVerifiedDealer => 'पडताळलेले डीलर';

  @override
  String get listingVerified => 'पडताळलेले';

  @override
  String get listingFairPriceWhy => 'का?';

  @override
  String get listingFairPriceWhyTitle => 'ही किंमत कशी मोजली जाते';

  @override
  String listingFairPriceComparables(int count) {
    return '$count तुलनात्मक जाहिराती';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km त्रिज्या';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'मागील $days दिवस';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'मध्यक: $median';
  }

  @override
  String get listingGotIt => 'समजले';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'किंमत इतिहास ($count)';
  }

  @override
  String get listingPriceEventListed => 'जाहिरात टाकली';

  @override
  String get listingPriceEventDropped => 'किंमत कमी झाली';

  @override
  String get listingPriceEventRaised => 'किंमत वाढली';

  @override
  String get listingPriceEventRelisted => 'पुन्हा जाहिरात टाकली';

  @override
  String get listingPriceEventStatusUpdated => 'स्थिती अपडेट झाली';

  @override
  String listingQaTitle(int count) {
    return 'सार्वजनिक प्रश्नोत्तरे ($count)';
  }

  @override
  String get listingQaEmpty =>
      'अजून कोणतेही प्रश्न नाहीत. विक्रेत्याला सार्वजनिक प्रश्न विचारा.';

  @override
  String get listingQaOwnerBadge => 'मालक';

  @override
  String get listingQaAskButton => 'प्रश्न विचारा';

  @override
  String get listingInspectedBadge => 'तपासलेले';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score तपासण्या उत्तीर्ण';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'भागीदार: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'तपासणी अहवाल पहा';

  @override
  String get meHubTitle => 'मी';

  @override
  String get meGuestTitle => 'Sell-Ox वर तुमचे स्वागत आहे';

  @override
  String get meGuestSubtitle =>
      'जाहिराती पोस्ट करण्यासाठी, किमतीतील घट पाहण्यासाठी आणि सुरक्षित चॅटसाठी साइन इन करा.';

  @override
  String get meSignInCta => 'साइन इन / खाते तयार करा';

  @override
  String get meEditProfile => 'संपादित करा';

  @override
  String get meEditProfileTitle => 'प्रोफाइल संपादित करा';

  @override
  String get meDisplayNameLabel => 'दिसणारे नाव';

  @override
  String get meSave => 'जतन करा';

  @override
  String get meCancel => 'रद्द करा';

  @override
  String get meViewPublicProfile => 'खरेदीदारांना कसे दिसते ते पहा';

  @override
  String get mePhoneVerified => 'फोन';

  @override
  String get meEmailVerified => 'ईमेल';

  @override
  String get meIdVerified => 'ओळख सत्यापित';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge =>
      'जाहिराती प्रकाशित करण्यासाठी मोबाइल नंबर सत्यापित करा';

  @override
  String get meStatActive => 'सक्रिय';

  @override
  String get meStatSold => 'विकले';

  @override
  String get meStatRating => 'रेटिंग';

  @override
  String get meStatAvgReply => 'सरासरी प्रतिसाद';

  @override
  String get meStatViews => 'पाहिले';

  @override
  String get meStatChats => 'चॅट';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit पैकी $used सक्रिय जाहिराती वापरल्या';
  }

  @override
  String get meQuotaFull =>
      'सक्रिय मर्यादा पूर्ण झाली — एखादी वस्तू विकली म्हणून नोंदवा किंवा अपग्रेड करा';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP ऑनलाइन · $pats PATs · आज $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude किंवा Gemini जोडण्यासाठी टॅप करा';

  @override
  String mePendingActions(int count) {
    return '$count मंजुरी प्रलंबित';
  }

  @override
  String get meTileListings => 'माझ्या जाहिराती';

  @override
  String get meTileReferrals => 'रेफर करा आणि मोफत बूस्ट';

  @override
  String get meTileSaved => 'जतन केलेले';

  @override
  String get meTileAlerts => 'सूचना';

  @override
  String get meTileAi => 'तुमचा AI जोडा';

  @override
  String get meTileVerification => 'सत्यापन';

  @override
  String get meTileNotifications => 'नोटिफिकेशन्स';

  @override
  String get meTileSettings => 'सेटिंग्ज';

  @override
  String get meTileAssistant => 'AI सहाय्यक';

  @override
  String get meTileAgentApprovals => 'एजंट कृती मंजुरी';

  @override
  String get meReferralBannerTitle => 'रेफर करा आणि मोफत जाहिरात बूस्ट मिळवा';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'मासिक मर्यादा: $monthlyLimit जाहिराती (प्रत्येक मित्रासाठी +5) · $boostCredits मोफत 5-दिवसांचे बूस्ट';
  }

  @override
  String get meMyListingsTitle => 'माझ्या जाहिराती';

  @override
  String get meNewListing => 'नवीन जाहिरात';

  @override
  String get meRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get meLoadError => 'जाहिराती लोड करता आल्या नाहीत';

  @override
  String get meActionFailed => 'कृती अयशस्वी झाली. कृपया पुन्हा प्रयत्न करा.';

  @override
  String get meStatusActive => 'सक्रिय';

  @override
  String get meStatusDraft => 'मसुदा';

  @override
  String get meStatusPendingReview => 'पुनरावलोकन प्रलंबित';

  @override
  String get meStatusPaused => 'थांबवलेले';

  @override
  String get meStatusReserved => 'राखीव';

  @override
  String get meStatusSold => 'विकले';

  @override
  String get meStatusExpired => 'कालबाह्य';

  @override
  String get meStatusRemoved => 'काढून टाकले';

  @override
  String get meStatusRejected => 'नाकारले';

  @override
  String get meStatusUnknown => 'अज्ञात';

  @override
  String get meEmptyActive => 'अद्याप कोणत्याही सक्रिय जाहिराती नाहीत';

  @override
  String get meEmptyDraft => 'कोणतेही मसुदे जतन केलेले नाहीत';

  @override
  String get meEmptyPendingReview => 'पुनरावलोकनासाठी काहीही नाही';

  @override
  String get meEmptyPaused => 'कोणत्याही थांबवलेल्या जाहिराती नाहीत';

  @override
  String get meEmptyReserved => 'कोणत्याही राखीव जाहिराती नाहीत';

  @override
  String get meEmptySold =>
      'तुम्ही विकलेल्या म्हणून नोंदवलेल्या वस्तू येथे दिसतील';

  @override
  String get meEmptyExpired => 'कोणत्याही कालबाह्य जाहिराती नाहीत';

  @override
  String get meEmptyDefault => 'कोणत्याही जाहिराती आढळल्या नाहीत';

  @override
  String meExpiresInDays(int days) {
    return '$days दिवसांत कालबाह्य';
  }

  @override
  String get meActionEdit => 'संपादित करा';

  @override
  String get meActionPublish => 'प्रकाशित करा';

  @override
  String get meActionPause => 'थांबवा';

  @override
  String get meActionResume => 'पुन्हा सुरू करा';

  @override
  String get meActionReserve => 'राखीव ठेवा';

  @override
  String get meActionMarkSold => 'विकले म्हणून नोंदवा';

  @override
  String get meActionRenew => 'नूतनीकरण करा';

  @override
  String get meActionRelist => 'पुन्हा पोस्ट करा';

  @override
  String get meActionReleaseReservation => 'आरक्षण रद्द करा';

  @override
  String get meActionDuplicate => 'प्रत बनवा';

  @override
  String get meActionDelete => 'हटवा';

  @override
  String get meActionBoost => 'बूस्ट करा';

  @override
  String get meMarkSoldTitle => 'जाहिरात विकली म्हणून नोंदवा';

  @override
  String get meSoldOutsideOption => 'Sell-Ox च्या बाहेर विकले';

  @override
  String get meSoldPriceLabel => 'विक्रीची किंमत (₹, ऐच्छिक)';

  @override
  String get meConfirmMarkSold => 'विक्री निश्चित करा';

  @override
  String get meDeleteTitle => 'ही जाहिरात हटवायची का?';

  @override
  String get meDeleteMessage =>
      'ही जाहिरात शोध आणि नकाशावरून काढून टाकली जाईल.';

  @override
  String get meBatchDraftsButton => 'बॅच मसुदे';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title साठी $days-दिवसांचा मोफत रेफरल बूस्ट सक्रिय झाला!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'पेड बूस्ट चेकआउट लवकरच येत आहे — मोफत बूस्ट मिळवण्यासाठी मित्रांना आमंत्रित करा.';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count डीलर मसुदे तयार झाले';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'रेफरल कोड $code कॉपी केला!';
  }

  @override
  String get meReferralCodeInvalid =>
      'वैध रेफरल कोड प्रविष्ट करा (उदा. SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'रेफरल कोड यशस्वीपणे लागू झाला!';

  @override
  String get meReferralCodeApplyError => 'रेफरल कोड लागू करता आला नाही.';

  @override
  String get meReferralLoadError => 'रेफरल बक्षिसे लोड करता आली नाहीत';

  @override
  String get meReferralMilestonesTitle => '3-टप्प्यातील बक्षीस टप्पे';

  @override
  String get meReferralRecentTitle => 'अलीकडील रेफरल्स';

  @override
  String get meReferralHeroTitle =>
      'मित्रांना आमंत्रित करा आणि मोफत बूस्ट मिळवा';

  @override
  String get meReferralHeroSubtitle =>
      'जेव्हा तुमचे मित्र Sell-Ox वर सामील होतात आणि त्यांचा फोन सत्यापित करतात, तेव्हा तुम्हाला प्रत्येक मित्रासाठी दरमहा +5 जाहिराती (कमाल 255) आणि प्रत्येक तिसऱ्या मित्रासाठी 3 मोफत 5-दिवसांचे बूस्ट मिळतात!';

  @override
  String get meReferralYourCodeLabel => 'तुमचा रेफरल कोड';

  @override
  String get meReferralCopyCode => 'कोड कॉपी करा';

  @override
  String get meReferralShareInviteLink => 'आमंत्रण लिंक शेअर करा';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp वर शेअर करा';

  @override
  String get meReferralLiveRewardsTitle => 'तुमची सक्रिय बक्षिसे';

  @override
  String get meReferralMonthlyAdLimitLabel => 'मासिक जाहिरात मर्यादा';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / महिना';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '+$bonus/महिना बोनस $expiry पर्यंत सक्रिय';
  }

  @override
  String get meReferralBaseLimitSubtitle =>
      '5 जाहिराती / महिना + प्रत्येक मित्रासाठी 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'मोफत $days-दिवसांचे बूस्ट क्रेडिट्स';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count उपलब्ध';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return '$total पैकी अनलॉक';
  }

  @override
  String get meReferralVerifiedLabel => 'सत्यापित रेफरल्स';

  @override
  String meReferralJoinedCount(int count) {
    return '$count सामील झाले';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count फोन सत्यापन प्रलंबित';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'फोन सत्यापित मित्र';

  @override
  String get meReferralClaimTitle => 'मित्राचा रेफरल कोड वापरा';

  @override
  String get meReferralClaimSubtitle =>
      'तुमच्या मित्राने शेअर केलेला SX-XXXXXX आमंत्रण कोड प्रविष्ट करा.';

  @override
  String get meReferralCodeFieldLabel => 'रेफरल कोड';

  @override
  String get meReferralApplyCode => 'कोड लागू करा';

  @override
  String meReferralReferredWith(String code) {
    return 'या कोडने रेफर केले: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'अनलॉक ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'सुरू आहे ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'बंद';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'टप्पा $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry पर्यंत सक्रिय';
  }

  @override
  String get meReferralStatusVerified => 'सत्यापित';

  @override
  String get meReferralStatusPendingPhone => 'फोन प्रलंबित';

  @override
  String get meBoostPlan3d => '3-दिवसांचा बूस्ट';

  @override
  String get meBoostPlan7d => '7-दिवसांचा बूस्ट';

  @override
  String get meBoostPlanTop7d => 'टॉप स्लॉट (7 दिवस)';

  @override
  String get meComingSoon => 'लवकरच येत आहे';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'प्रचारित जाहिराती प्रति पृष्ठ <= $maxPerPage पर्यंत मर्यादित आहेत.';
  }

  @override
  String get mePromoted => 'प्रचारित';

  @override
  String get meBoostListing => 'जाहिरात बूस्ट करा';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'पेड बूस्ट चेकआउट · लवकरच येत आहे';

  @override
  String mePriceDropTitle(String amount) {
    return 'अधिक खरेदीदारांपर्यंत पोहोचण्यासाठी किंमत $amount ने कमी करा';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'सुचवलेली किंमत: $suggested • $watchers पाहणाऱ्यांना सूचना जाईल.';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'सुचवलेली किंमत: $suggested';
  }

  @override
  String get mePriceDropApply => 'किंमत घट लागू करा';

  @override
  String get mePriceDropDismiss => 'दुर्लक्ष करा';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-दिवसांचा मोफत रेफरल बूस्ट';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'मित्रांना रेफर करून 5 मोफत 5-दिवसांचे जाहिरात बूस्ट मिळवा!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'मोफत · 1 बूस्ट क्रेडिट वापरते · $available शिल्लक';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'तुमच्या जाहिरातीला $days पूर्ण दिवसांसाठी सोनेरी प्रचारित बॅज आणि ब्राउझ व शोधामध्ये सर्वोच्च स्थान मिळते.';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-दिवसांचा मोफत बूस्ट सक्रिय करा';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'सर्वोच्च स्थानिक दृश्यमानतेसह 5 मोफत 5-दिवसांचे प्रचारित बूस्ट मिळवण्यासाठी 3 सत्यापित मित्रांना रेफर करा.';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 मित्र रेफर केले';
  }

  @override
  String get meReferralBoostShareNow => 'आत्ताच आमंत्रण लिंक शेअर करा';

  @override
  String get meReferralBoostViewMilestones => 'रेफरल टप्पे पहा';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'पेड बूस्ट प्लॅन्स (3-दिवस / 7-दिवस / टॉप स्लॉट)';

  @override
  String get meBatchQueueSemantics => 'डीलर बॅच मसुदा पुनरावलोकन रांग';

  @override
  String get meBatchQueueTitle => 'बॅच मसुदा रांग';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'बॅच आयात प्रति सबमिशन <= $max मसुद्यांपर्यंत मर्यादित आहे ($total लोड केले). पुढे जाण्यासाठी $excess काढून टाका.';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count निवडले';
  }

  @override
  String get meBatchQueueClearSelection => 'निवड साफ करा';

  @override
  String get meBatchQueueSelectAll => 'सर्व वैध निवडा';

  @override
  String meBatchQueueMore(int count) {
    return 'रांगेत आणखी +$count मसुदे';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count मसुदे तयार करा';
  }

  @override
  String get meFunnelWindow7d => '7 दिवस';

  @override
  String get meFunnelWindow30d => '30 दिवस';

  @override
  String get meFunnelWindow90d => '90 दिवस';

  @override
  String get meFunnelStageViews => 'पाहिले';

  @override
  String get meFunnelStageSaves => 'जतन केलेले';

  @override
  String get meFunnelStageChats => 'चॅट';

  @override
  String get meFunnelStageOffers => 'ऑफर्स';

  @override
  String get meFunnelStageDeals => 'सौदे';

  @override
  String get meFunnelSemantics => 'विक्रेता फनेल विश्लेषण';

  @override
  String get meFunnelTitle => 'विक्रेता फनेल';

  @override
  String get notifTitle => 'सूचना';

  @override
  String get notifMarkAllRead => 'सर्व वाचलेल्या करा';

  @override
  String get notifFilterAll => 'सर्व';

  @override
  String get notifFilterUnread => 'फक्त न वाचलेल्या';

  @override
  String get notifEmptyTitle => 'सर्व सूचना पाहिल्या गेल्या!';

  @override
  String get notifEmptySubtitle =>
      'जतन केलेले शोध, ऑफर्स आणि चॅट्सचे अलर्ट्स येथे दिसतील.';

  @override
  String get notifLoadError => 'सूचना रिफ्रेश करता आल्या नाहीत';

  @override
  String get notifMarkAllError =>
      'सूचना वाचलेल्या म्हणून चिन्हांकित करता आल्या नाहीत';

  @override
  String get notifRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get notifActionOpenChat => 'चॅट उघडा';

  @override
  String get notifActionViewOffer => 'ऑफर पहा';

  @override
  String get notifActionViewVisit => 'भेट पहा';

  @override
  String get notifActionReviewAction => 'कृती तपासा';

  @override
  String get notifActionViewListing => 'जाहिरात पहा';

  @override
  String get notifActionViewAlerts => 'अलर्ट्स पहा';

  @override
  String get notifActionViewReview => 'पुनरावलोकन पहा';

  @override
  String get notifActionSecuritySettings => 'सुरक्षा सेटिंग्ज';

  @override
  String get notifActionViewDetails => 'तपशील पहा';

  @override
  String savedTitle(int count) {
    return 'जतन केलेले ($count)';
  }

  @override
  String get savedCompareToggle => 'तुलना';

  @override
  String get savedAlertsTooltip => 'अलर्ट';

  @override
  String get savedToggleLayoutTooltip => 'मांडणी बदला';

  @override
  String get savedCompareBanner =>
      'शेजारी-शेजारी तुलना करण्यासाठी 2–4 जाहिराती निवडा';

  @override
  String savedCompareCta(int count) {
    return 'तुलना ($count)';
  }

  @override
  String get savedCompareMaxToast =>
      'जास्तीत जास्त 4 जाहिरातींची तुलना करता येते';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'जतन केल्यापासून -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'पूर्वीची किंमत $formatted';
  }

  @override
  String get savedStatusSold => 'विकली गेली';

  @override
  String get savedStatusExpired => 'मुदत संपली';

  @override
  String get savedStatusRemoved => 'काढून टाकले';

  @override
  String get savedFindSimilar => 'यासारखे शोधा';

  @override
  String get savedRemove => 'काढा';

  @override
  String get savedRemovedToast => 'जतन केलेल्यांमधून काढले';

  @override
  String get savedUndo => 'पूर्ववत करा';

  @override
  String get savedUnwatchError => 'जतन केलेली वस्तू अपडेट करता आली नाही';

  @override
  String get savedEmptyTitle => 'अजून काहीही जतन केलेले नाही';

  @override
  String get savedEmptySubtitle =>
      'किमतीतील घट ट्रॅक करण्यासाठी कोणत्याही जाहिरातीवरील हार्ट आयकॉनवर टॅप करा.';

  @override
  String get savedExploreNearby => 'जवळपास शोधा';

  @override
  String get savedLoadError => 'जतन केलेल्या वस्तू लोड करता आल्या नाहीत';

  @override
  String get savedRetry => 'पुन्हा प्रयत्न करा';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'किंमत $original वरून $amount ($pct%) ने कमी झाली';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'सानुकूल क्षेत्र ($count बिंदू)';
  }

  @override
  String get savedCustomArea => 'सानुकूल क्षेत्र';

  @override
  String get searchHint => '\"बेंगळुरूमध्ये 45k अंतर्गत iPhone 14\" शोधा';

  @override
  String get searchRecentSearches => 'अलीकडील शोध';

  @override
  String get searchClearAll => 'सर्व साफ करा';

  @override
  String get searchNearbyLocalities => 'जवळचे परिसर';

  @override
  String get searchTryExamples => 'मंग्लिश आणि मल्याळम वापरून पहा';

  @override
  String get searchViewOnMap => 'नकाशावर पहा';

  @override
  String get searchOpenInBrowse => 'ब्राउझमध्ये उघडा';

  @override
  String get searchParsedFiltersLabel => 'ओळखलेले फिल्टर';

  @override
  String get searchParseFallbackNotice =>
      'स्मार्ट शोध उपलब्ध नाही — कीवर्ड जुळण्या दाखवत आहोत';

  @override
  String get searchEditPriceTitle => 'कमाल किंमत बदला';

  @override
  String get searchApply => 'लागू करा';

  @override
  String get searchRemoveLimit => 'मर्यादा काढा';

  @override
  String get searchCancel => 'रद्द करा';

  @override
  String get searchNoResultsTitle => 'जुळणाऱ्या जाहिराती आढळल्या नाहीत';

  @override
  String get searchNoResultsSubtitle =>
      'एखादा फिल्टर काढून किंवा शोध शब्द बदलून पुन्हा प्रयत्न करा.';

  @override
  String get searchErrorLoading => 'शोध निकाल लोड करता आले नाहीत';

  @override
  String get searchRetry => 'पुन्हा प्रयत्न करा';

  @override
  String searchResultsCount(int count) {
    return '$count निकाल';
  }

  @override
  String get searchAreaSuggestion1 => 'बेंगळुरू';

  @override
  String get searchAreaSuggestion2 => 'मुंबई';

  @override
  String get searchAreaSuggestion3 => 'दिल्ली NCR';

  @override
  String get searchAreaSuggestion4 => 'हैदराबाद';

  @override
  String get searchAreaSuggestion5 => 'कोची';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'व्हॉइस शोध ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'कीबोर्ड माइकने बोला किंवा एखादा जलद शब्द निवडा...';

  @override
  String get searchVoiceSample1 => 'बेंगळुरूमध्ये 60k अंतर्गत Activa';

  @override
  String get searchVoiceSample2 => 'मुंबईत 45k अंतर्गत iPhone 14';

  @override
  String get searchVoiceSample3 => 'कोचीमध्ये 2 BHK भाड्याने';

  @override
  String get searchActionLabel => 'शोधा';

  @override
  String get searchPhotoSearchChip => 'फोटो शोध';

  @override
  String get searchVisualAppBarTitle => 'फोटोद्वारे शोध';

  @override
  String get searchVisualOfflineBanner =>
      'फोटो शोध सेवा उपलब्ध नाही — ऑनलाइन झाल्यावर पुन्हा प्रयत्न करा.';

  @override
  String get searchVisualTakePhoto => 'फोटो काढा';

  @override
  String get searchVisualFromGallery => 'गॅलरीतून निवडा';

  @override
  String get searchVisualTrySamples => 'नमुना फोटो शोध वापरून पहा';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'जुळणारे फोटो ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% जुळते';
  }

  @override
  String get searchVisualEmptyTitle =>
      'जवळपास जुळणाऱ्या जाहिराती आढळल्या नाहीत';

  @override
  String get searchVisualEmptySubtitle =>
      'दुसऱ्या कोनातून फोटो काढा किंवा जवळच्या सर्व श्रेण्या पहा.';

  @override
  String get searchVisualBrowseNearby => 'जवळपास पहा';

  @override
  String get searchPhotoCardTitle => 'फोटोने शोधा';

  @override
  String get searchPhotoIdleSubtitle =>
      'जवळपास सारख्या वस्तू शोधण्यासाठी फोटो निवडा';

  @override
  String get searchPhotoPickingSubtitle => 'फोटो निवड उघडत आहे...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'फोटो तपासत आहे...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'जुळणारी श्रेणी: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'जुळणीसाठी फोटो तयार आहे';

  @override
  String get searchPhotoErrorSubtitle =>
      'फोटो तपासता आला नाही. कृपया पुन्हा प्रयत्न करा.';

  @override
  String get searchPhotoClearTooltip => 'फोटो काढा';

  @override
  String get searchPhotoChooseButton => 'फोटो निवडा';

  @override
  String get searchVoiceListening => 'ऐकत आहे...';

  @override
  String get searchVoiceSwitchLanguage => 'व्हॉइस भाषा बदला';

  @override
  String get sellTitle => 'वस्तू विका';

  @override
  String sellEditTitle(String code) {
    return '$code संपादित करा';
  }

  @override
  String get sellStepPhotos => 'फोटो';

  @override
  String get sellStepSpecs => 'तपशील';

  @override
  String get sellStepLocation => 'ठिकाण';

  @override
  String get sellStepPrice => 'किंमत';

  @override
  String get sellStepReview => 'पुनरावलोकन';

  @override
  String get sellPhoneGateTitle => 'आधी तुमचा फोन पडताळा';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox सुरक्षित ठेवण्यासाठी, जाहिरात तयार करण्यापूर्वी फोन OTP पडताळणी आवश्यक आहे.';

  @override
  String get sellVerifyNow => 'आत्ताच फोन पडताळा';

  @override
  String get sellPickModeTitle => 'श्रेणी प्रकार निवडा';

  @override
  String get sellPickCategoryTitle => 'श्रेणी निवडा';

  @override
  String get sellAddFromCamera => 'कॅमेरा';

  @override
  String get sellAddFromGallery => 'गॅलरी';

  @override
  String get sellCoverBadge => 'कव्हर';

  @override
  String get sellInAppBadge => 'अॅपमध्ये';

  @override
  String get sellProcessingBadge => 'प्रक्रिया सुरू...';

  @override
  String get sellFailedBadge => 'अयशस्वी';

  @override
  String get sellWaitingForCategory => 'श्रेणी निवडल्यावर अपलोड होईल';

  @override
  String get sellWaitingToUpload => 'अपलोडची प्रतीक्षा';

  @override
  String get sellRetryUpload => 'पुन्हा अपलोड करा';

  @override
  String get sellPhotosInProgress =>
      'तुमचे फोटो अजून तयार होत आहेत. ते तयार झाल्यावर तुम्ही प्रकाशित करू शकता.';

  @override
  String get sellPhotoHint =>
      'किमान 1 फोटो जोडा (कमाल 15). कव्हर फोटो बदलण्यासाठी टाइल्स ड्रॅग करा.';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'सक्रिय जाहिरातीचा शेवटचा फोटो हटवता येत नाही.';

  @override
  String get sellListingTypeLabel => 'जाहिरात प्रकार';

  @override
  String get sellTypeSale => 'विक्री';

  @override
  String get sellTypeRent => 'भाड्याने';

  @override
  String get sellTypeGiveaway => 'मोफत द्या';

  @override
  String get sellConditionLabel => 'स्थिती';

  @override
  String get sellTitleLabel => 'शीर्षक *';

  @override
  String get sellTitleHint => 'उदा. Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'वर्णन';

  @override
  String get sellDescriptionHint =>
      'महत्त्वाचे तपशील, वय आणि काही दोष असल्यास लिहा.';

  @override
  String get sellLocalitySearchHint => 'संपूर्ण भारतात परिसर शोधा';

  @override
  String get sellUseGps => 'GPS वापरा';

  @override
  String get sellOutsideServiceArea =>
      'कृपया भारतातील वैध ठिकाण निवडा. तुम्ही मसुदा म्हणून जतन करू शकता.';

  @override
  String get sellPrivacyLabel => 'ठिकाण गोपनीयता';

  @override
  String get sellPrecisionApproximate => 'अंदाजे (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'शिफारस केलेले. अचूक पिन 250–600m ने अस्पष्ट करते आणि प्लॉटची सीमा लपवते.';

  @override
  String get sellPrecisionExact => 'अचूक ठिकाण';

  @override
  String get sellPrecisionExactWarning =>
      'सावधान: तुमचा अचूक पिन आणि प्लॉटची सीमा सर्वांना दिसेल.';

  @override
  String get sellBoundaryTitle => 'प्लॉट सीमा आरेखन';

  @override
  String get sellBoundaryHint =>
      'प्लॉटची रूपरेषा काढण्यासाठी नकाशावर कोपऱ्यांवर टॅप करा (किमान 3 बिंदू).';

  @override
  String get sellBoundarySelfIntersectError =>
      'सीमेच्या रेषा एकमेकींना ओलांडू शकत नाहीत.';

  @override
  String get sellBoundaryApproxWarning =>
      'ठिकाण अचूकता \'अचूक\' वर सेट नसल्यास प्लॉटच्या सीमा सर्वांपासून लपवल्या जातात.';

  @override
  String get sellUndo => 'मागे घ्या';

  @override
  String get sellClear => 'साफ करा';

  @override
  String get sellApplyArea => 'क्षेत्र जाहिरातीला लागू करा';

  @override
  String get sellPriceLabel => 'किंमत (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'वस्तूची किंमत (₹ INR)';

  @override
  String get sellItemPriceHelper => 'वस्तूची पूर्ण किंमत';

  @override
  String get sellMonthlyRentLabel => 'मासिक भाडे (₹ / महिना)';

  @override
  String get sellTotalPlotPriceLabel => 'एकूण प्लॉट किंमत (₹)';

  @override
  String get sellTotalLotPriceLabel => 'एकूण लॉट किंमत (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'एकूण मालमत्ता किंमत (₹)';

  @override
  String get sellTotalPriceSegment => 'एकूण किंमत';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'प्रति $unitTitle किंमत (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'प्लॉट क्षेत्रफळ';

  @override
  String get sellLotQuantityInlineLabel => 'लॉट संख्या';

  @override
  String get sellUnitInlineLabel => 'एकक';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'काढलेले प्लॉट क्षेत्रफळ वापरा ($centsText cents)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'एकूण जाहिरात किंमत मोजण्यासाठी वर $unitPlural मध्ये प्लॉट क्षेत्रफळ टाका.';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'एकूण जाहिरात किंमत मोजण्यासाठी वर लॉट संख्या (2+) टाका.';

  @override
  String get sellPerUnitRateHeading => 'प्रति-एकक दर';

  @override
  String get sellTotalListingPriceHeading => 'एकूण किंमत';

  @override
  String get sellFreeGiveawayNote =>
      'मोफत जाहिराती ₹0 (मोफत) वर लॉक केलेल्या असतात.';

  @override
  String get sellMissingZeroWarning =>
      'ही किंमत इतर तत्सम जाहिरातींपेक्षा खूपच कमी वाटते. शून्य चुकले आहे का?';

  @override
  String get sellNegotiableLabel => 'किंमतीत तडजोड शक्य';

  @override
  String get sellExchangeLabel => 'बदलायची तयारी';

  @override
  String get sellReviewTitle => 'प्रकाशित करण्यास तयार आहात?';

  @override
  String get sellCheckPhotos => 'किमान 1 तयार फोटो';

  @override
  String get sellCheckCategory => 'श्रेणी निवडली आहे';

  @override
  String get sellCheckTitle => 'शीर्षक (5+ अक्षरे)';

  @override
  String get sellCheckPrice => 'वैध पूर्णांक INR किंमत';

  @override
  String get sellCheckArea => 'वैध ठिकाण पिन';

  @override
  String get sellCheckBoundary => 'वैध सीमा बहुभुज';

  @override
  String get sellOfflineSavedHint =>
      'मसुदा डिव्हाइसवर जतन झाला — ऑनलाइन आल्यावर सिंक होईल.';

  @override
  String get sellConnectToPublish => 'प्रकाशित करण्यासाठी इंटरनेटशी कनेक्ट करा';

  @override
  String get sellBack => 'मागे';

  @override
  String get sellNext => 'पुढे';

  @override
  String get sellSaveDraft => 'मसुदा जतन करा';

  @override
  String get sellPublish => 'जाहिरात प्रकाशित करा';

  @override
  String get sellSaveChanges => 'बदल जतन करा';

  @override
  String get sellDiscardDraft => 'मसुदा टाकून द्या';

  @override
  String get sellSaveAndExit => 'मसुदा जतन करा आणि बाहेर पडा';

  @override
  String get sellExitConfirmTitle =>
      'बाहेर पडण्यापूर्वी तुमचा मसुदा जतन करायचा का?';

  @override
  String get sellPublishedTitle => 'जाहिरात लाइव्ह झाली!';

  @override
  String get sellPendingReviewTitle => 'जाहिरात पुनरावलोकनासाठी पाठवली';

  @override
  String get sellDone => 'पूर्ण';

  @override
  String get sellVideoErrAlreadyAttached =>
      'प्रत्येक जाहिरातीला फक्त 1 लहान व्हिडिओ जोडता येतो.';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'असमर्थित फॉरमॅट. MP4, MOV किंवा WebM वापरा.';

  @override
  String get sellVideoErrUnsupportedMime =>
      'असमर्थित MIME प्रकार. MP4, MOV किंवा WebM वापरा.';

  @override
  String get sellVideoErrInvalidDuration =>
      'व्हिडिओचा कालावधी 0 सेकंदांपेक्षा जास्त असावा.';

  @override
  String get sellVideoErrTooLong =>
      'व्हिडिओ 30 सेकंद किंवा त्यापेक्षा लहान असावा. मोठ्या व्हिडिओसाठी YouTube लिंक पेस्ट करा.';

  @override
  String get sellVideoErrInvalidSize => 'व्हिडिओ फाइल रिकामी दिसत आहे.';

  @override
  String get sellVideoErrRawTooLarge =>
      'मूळ व्हिडिओ 200 MB किंवा त्यापेक्षा लहान असावा. मोठ्या व्हिडिओसाठी YouTube लिंक वापरा.';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'कंप्रेस केलेला व्हिडिओ अजूनही 50 MB पेक्षा मोठा आहे. कृपया ट्रिम करा किंवा YouTube लिंक वापरा.';

  @override
  String get sellVideoErrPickerUnavailable =>
      'या डिव्हाइसवर व्हिडिओ पिकर उपलब्ध नाही.';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'ऐकत आहे... थांबवण्यासाठी टॅप करा';

  @override
  String get sellVoiceDictate => 'आवाजाने वर्णन बोला';

  @override
  String get sellHintNoPhotosTitle => 'किमान 1 फोटो जोडा';

  @override
  String get sellHintNoPhotosBody =>
      'प्रकाशित करण्यापूर्वी जाहिरातीसाठी स्पष्ट कव्हर फोटो आवश्यक आहे.';

  @override
  String get sellHintFewPhotosTitle =>
      'लवकर प्रतिसादासाठी अधिक अँगलचे फोटो जोडा';

  @override
  String get sellHintFewPhotosBody =>
      '3+ फोटो असलेल्या जाहिरातींना सहसा जास्त खरेदीदार संपर्क करतात.';

  @override
  String get sellHintShortDescTitle => 'तुमचे वर्णन थोडे वाढवा';

  @override
  String get sellHintShortDescBody =>
      'वय, स्थिती आणि सोबतच्या अॅक्सेसरीज सांगा किंवा व्हॉइस इनपुट वापरा.';

  @override
  String get sellHintPriceMissingZeroTitle => 'किंमत नेहमीपेक्षा खूप कमी दिसते';

  @override
  String get sellHintPriceMissingZeroBody =>
      'जवळपासच्या तत्सम जाहिरातींशी तुलना करून शून्य चुकले आहे का ते तपासा.';

  @override
  String get sellHintPriceAboveMarketTitle =>
      'सामान्य स्थानिक किंमतीपेक्षा जास्त';

  @override
  String get sellHintPriceAboveMarketBody =>
      'स्पर्धात्मक किंमत ठेवा किंवा किंमत तडजोड योग्य म्हणून चिन्हांकित करा.';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'आवाज वर्णन ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'कीबोर्ड माइक वापरा किंवा मुख्य मुद्दे टाइप करा...';

  @override
  String get sellVoiceSheetAppend => 'वर्णनात जोडा';

  @override
  String get sellGpsUnavailable =>
      'लाइव्ह GPS वाचता आले नाही — कृपया Location परवानगी/GPS तपासा.';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'हे $currentLabel ऐवजी $suggestedLabel वाटत आहे.';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel वर बदला';
  }

  @override
  String get sellModeConflictKeep => 'सध्याचेच ठेवा';

  @override
  String get sellEnglishOnlyMessage =>
      'कृपया जाहिरातीचे तपशील इंग्रजीत लिहा. खरेदीदारांना ते आपोआप त्यांच्या भाषेत दिसतील.';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'स्वयंचलित गणना: $formatted sq.ft';
  }

  @override
  String get sellPrivacyShiftTitle => 'गोपनीयता ठिकाण बदल (3 km पर्यंत)';

  @override
  String get sellPrivacyShiftBody =>
      'सार्वजनिक पिन जवळच्या परिसरात 3 km पर्यंत हलवून तुमचे अचूक घर लपवा. तुमचे मूळ ठिकाण कधीही जतन किंवा खरेदीदारांना दाखवले जात नाही.';

  @override
  String get sellPrivacyRadiusStandard => 'मानक (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km च्या आत';

  @override
  String get sellPrivacyRadius3Km => '3 km च्या आत';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'कमाल त्रिज्या: $maxKm km · सध्याचा बदल: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI फोटो मसुदा';

  @override
  String get sellAiDraftCta => 'AI ने आपोआप भरा';

  @override
  String get sellAiDraftApplyAll => 'सर्व लागू करा';

  @override
  String get sellAiDraftPromptLabel => 'AI साठी थोडक्यात तपशील जोडा (ऐच्छिक)';

  @override
  String get sellAiDraftPromptHint =>
      'उदा. 10 cent प्लॉट 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI तुमच्या फोटो आणि नोंदींवरून श्रेणी, शीर्षक, वर्णन, किंमत आणि तपशील भरते.';

  @override
  String get sellAiDraftSubmitting => 'AI विश्लेषणासाठी फोटो पाठवत आहे...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'फोटोचे विश्लेषण सुरू... (प्रयत्न $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'स्वतः भरणे सुरू ठेवा';

  @override
  String get sellAiDraftContinueManuallyShort => 'स्वतः भरा';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'प्रकाशित जाहिरातींवर श्रेणी लॉक असते. $suggestedLabel मध्ये पोस्ट करण्यासाठी नवीन जाहिरात तयार करा.';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return 'हे $currentLabel ऐवजी $suggestedLabel वाटत आहे. आपोआप बदलण्यासाठी \"सर्व लागू करा\" वर टॅप करा.';
  }

  @override
  String get sellAiDraftRegenerate => 'पुन्हा तयार करा';

  @override
  String get sellAiDraftTimeout =>
      'AI स्वयंचलित भरण्याची वेळ संपली. तपशील स्वतः भरा किंवा पुन्हा प्रयत्न करा.';

  @override
  String get sellAiDraftFailed =>
      'AI स्वयंचलित भरणे अयशस्वी झाले. स्वतः पुढे जा किंवा पुन्हा प्रयत्न करा.';

  @override
  String get sellAiDraftRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get sellHintsBannerTitle => 'प्रकाशित करण्यापूर्वी';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cents · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'प्लॉट फिट करा';

  @override
  String get sellVideoExternalUrlInvalid =>
      'वैध YouTube, Instagram Reel किंवा Facebook व्हिडिओ लिंक टाका';

  @override
  String get sellVideoTitle => 'लहान व्हिडिओ (ऐच्छिक)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · आपोआप कंप्रेस <= 30 MB (कमाल 50 MB)';

  @override
  String get sellVideoCancel => 'रद्द करा';

  @override
  String get sellVideoAttach => 'जोडा';

  @override
  String get sellVideoRemoveTooltip => 'व्हिडिओ काढा';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'जलद अपलोडसाठी व्हिडिओ ऑप्टिमाइझ करत आहे… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'किंवा YouTube / Instagram / Facebook लिंक';

  @override
  String get sellVideoExternalUrlHelper =>
      'कितीही लांबीचा व्हिडिओ चालेल (ऐच्छिक)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel पासून सदस्य';
  }

  @override
  String get sellerActiveTab => 'सक्रिय जाहिराती';

  @override
  String get sellerSoldTab => 'विकलेले';

  @override
  String get sellerSoldCountLabel => 'विकलेले';

  @override
  String get sellerRatingLabel => 'रेटिंग';

  @override
  String get sellerReportSeller => 'विक्रेत्याची तक्रार करा';

  @override
  String get sellerBlockSeller => 'विक्रेत्याला ब्लॉक करा';

  @override
  String get sellerUnblockSeller => 'अनब्लॉक करा';

  @override
  String get sellerBlockedBanner => 'तुम्ही या विक्रेत्याला ब्लॉक केले आहे.';

  @override
  String get sellerReportSubmitted => 'तक्रार नोंदवली गेली. धन्यवाद.';

  @override
  String get sellerUnavailableTitle => 'हे विक्रेता प्रोफाइल उपलब्ध नाही';

  @override
  String get sellerNoActiveListings =>
      'या विक्रेत्याच्या सध्या कोणत्याही सक्रिय जाहिराती नाहीत.';

  @override
  String get sellerNoSoldListings => 'अद्याप कोणतीही विकलेली जाहिरात नाही.';

  @override
  String get sellerLoadMore => 'आणखी पहा';

  @override
  String get sellerRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get sellerCancel => 'रद्द करा';

  @override
  String get sellerConfirm => 'निश्चित करा';

  @override
  String get sellerBlockConfirmBody =>
      'तुम्हाला या विक्रेत्याच्या जाहिराती यापुढे दिसणार नाहीत.';

  @override
  String get sellerPhoneVerified => 'फोन सत्यापित';

  @override
  String get sellerEmailVerified => 'ईमेल सत्यापित';

  @override
  String get sellerIdVerified => 'ओळखपत्र सत्यापित';

  @override
  String get sellerRepliesWhenAvailable => 'उपलब्ध असल्यावर उत्तर देतात';

  @override
  String get sellerRepliesIn30Min => 'साधारणपणे ~30 मिनिटांत उत्तर देतात';

  @override
  String get sellerRepliesWithin2Hrs => 'साधारणपणे 2 तासांत उत्तर देतात';

  @override
  String get sellerRepliesWithinDay => 'साधारणपणे एका दिवसात उत्तर देतात';

  @override
  String get sellerDealerGstVerified => 'सत्यापित डीलर (GST)';

  @override
  String get sellerReviewsTab => 'पुनरावलोकने';

  @override
  String get sellerReviewsUnavailable =>
      'अद्याप कोणतीही सत्यापित पुनरावलोकने नाहीत.';

  @override
  String get sellerNoVerifiedDealReviews =>
      'अद्याप कोणतीही सत्यापित व्यवहार पुनरावलोकने नाहीत.';

  @override
  String get sellerReviewTagPunctual => 'वेळेवर';

  @override
  String get sellerReviewTagFairPrice => 'योग्य किंमत';

  @override
  String get sellerReviewTagItemAsDescribed => 'वर्णनानुसार';

  @override
  String get sellerReviewTagResponsive => 'तत्पर प्रतिसाद';

  @override
  String get sellerReviewTagPolite => 'विनम्र';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14 दिवस मुदत • 48 तासांत एकदा बदल';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName साठी सत्यापित पुनरावलोकन लिहा';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName सोबतच्या व्यवहाराला रेटिंग द्या';
  }

  @override
  String get sellerReviewCommentHint => 'व्यवहाराचा अनुभव लिहा (पर्यायी)';

  @override
  String get sellerReviewWindowClosed =>
      '14 दिवसांची पुनरावलोकन देण्याची मुदत संपली आहे.';

  @override
  String get sellerReviewSaveSingleEdit => 'बदल जतन करा';

  @override
  String get sellerReviewSubmitVerified => 'सत्यापित पुनरावलोकन सबमिट करा';

  @override
  String get sellerReviewEditedBadge => 'बदललेले (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 तासांत एकदा बदल उपलब्ध';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 दिवस सत्यापित व्यवहार';

  @override
  String get sellerReviewVerifiedDealBadge => 'सत्यापित व्यवहार';

  @override
  String get sellerReviewEditOnceButton => 'एकदा बदला (48 तास)';

  @override
  String get settingsAppBarTitle => 'सेटिंग्ज';

  @override
  String get settingsSectionLanguage => 'भाषा आणि प्रदेश';

  @override
  String get settingsSectionAppearance => 'दिसणे आणि डेटा';

  @override
  String get settingsThemeTitle => 'थीम';

  @override
  String get settingsThemeSystem => 'सिस्टम';

  @override
  String get settingsThemeLight => 'लाइट';

  @override
  String get settingsThemeDark => 'डार्क';

  @override
  String get settingsNightMapTitle => 'रात्रीचा नकाशा मोड';

  @override
  String get settingsNightMapAuto => 'ऑटो (संध्या. 6–सका. 6 IST)';

  @override
  String get settingsNightMapDark => 'नेहमी डार्क';

  @override
  String get settingsNightMapMatch => 'अॅपप्रमाणे';

  @override
  String get settingsLowDataTitle => 'कमी डेटा मोड';

  @override
  String get settingsLowDataSubtitle =>
      'लहान 320px इमेज वापरा आणि प्रीफेचिंग बंद करा';

  @override
  String get settingsSectionPrivacy => 'गोपनीयता आणि सुरक्षितता';

  @override
  String get settingsLocationPrecisionTitle => 'डिफॉल्ट लोकेशन अचूकता';

  @override
  String get settingsPrecisionApprox => 'अंदाजे (250–600m · शिफारस केलेले)';

  @override
  String get settingsPrecisionExact => 'अचूक पिन';

  @override
  String get settingsShowPhoneTitle => 'मंजूर डीलवर फोन नंबर दाखवा';

  @override
  String get settingsBlockedUsersTitle => 'ब्लॉक केलेले युझर्स';

  @override
  String get settingsNoBlockedUsers => 'कोणतेही ब्लॉक केलेले युझर्स नाहीत.';

  @override
  String get settingsUnblock => 'अनब्लॉक करा';

  @override
  String get settingsSectionNotifications => 'सूचना आणि शांत तास';

  @override
  String get settingsNotifNewMatch =>
      'जतन केलेल्या शोधाशी जुळणाऱ्या नवीन जाहिराती';

  @override
  String get settingsNotifPriceDrop => 'किमतीत घट';

  @override
  String get settingsNotifMessages => 'चॅट मेसेज';

  @override
  String get settingsNotifOffers => 'ऑफर आणि भेटी';

  @override
  String get settingsNotifMarketing => 'टिप्स आणि अपडेट्स';

  @override
  String get settingsQuietHoursTitle => 'शांत तास (22:00–07:00 IST · टप्पा 2)';

  @override
  String get settingsSectionLegal => 'कायदेशीर आणि तक्रार निवारण अधिकारी';

  @override
  String get settingsProhibitedTitle => 'प्रतिबंधित वस्तूंचे धोरण';

  @override
  String get settingsGrievanceTitle => 'तक्रार निवारण अधिकारी (IT नियम 2021)';

  @override
  String get settingsViewLegalDetails => 'कायदेशीर माहिती आणि धोरण पहा';

  @override
  String get settingsSectionAccount => 'तुमचा डेटा आणि खाते';

  @override
  String get settingsExportDataTitle => 'माझा डेटा एक्सपोर्ट करा (DPDP)';

  @override
  String get settingsExportQueued =>
      'डेटा एक्सपोर्टची विनंती झाली आहे (24 तासांत तयार होईल).';

  @override
  String get settingsExportReady => 'तुमचा डेटा एक्सपोर्ट तयार आहे.';

  @override
  String get settingsLogoutTitle => 'लॉग आउट करा';

  @override
  String get settingsLogoutAllDevices => 'सर्व डिव्हाइसेसवरून साइन आउट करा';

  @override
  String get settingsDeleteAccountTitle => 'खाते हटवा';

  @override
  String get settingsDeleteAccountWarning =>
      'कायमचे हटवण्याची खात्री करण्यासाठी मोठ्या अक्षरांत DELETE टाइप करा. हे पूर्ववत करता येत नाही.';

  @override
  String get settingsCancel => 'रद्द करा';

  @override
  String get settingsConfirmDelete => 'कायमचे हटवा';

  @override
  String get settingsActiveDealConflictTitle => 'सक्रिय डील सुरू आहे';

  @override
  String get settingsSectionSupportAbout => 'मदत आणि माहिती';

  @override
  String get settingsShareAppTitle => 'Sell-Ox शेअर करा';

  @override
  String get settingsShareAppSubtitle => 'मित्र आणि शेजाऱ्यांना अॅप सुचवा';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox शेअर करा';

  @override
  String get settingsShareButtonLabel => 'शेअर करा';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox वापरून पहा — केरळसाठी नकाशा-आधारित स्थानिक मार्केटप्लेस! जवळपास सुरक्षितपणे खरेदी आणि विक्री करा: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play वर रेट करा';

  @override
  String get settingsRateAppSubtitle =>
      'छोट्या रिव्ह्यूने Sell-Ox ला पाठिंबा द्या';

  @override
  String get settingsHelpFaqTitle => 'मदत आणि FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'सामान्य प्रश्न आणि झटपट उत्तरे';

  @override
  String get settingsHelpFooterPrompt => 'अजूनही मदत हवी आहे का?';

  @override
  String get settingsHelpFooterButton => 'अजूनही मदत हवी? अभिप्राय पाठवा';

  @override
  String get settingsHelpGrievanceLabel => 'तक्रार निवारण अधिकारी';

  @override
  String get settingsSendFeedbackTitle => 'अभिप्राय पाठवा';

  @override
  String get settingsSendFeedbackSubtitle =>
      'आमच्या टीमसोबत बग, कल्पना किंवा कौतुक शेअर करा';

  @override
  String get settingsFeedbackCategoryLabel => 'श्रेणी';

  @override
  String get settingsFeedbackCategoryBug => 'बग';

  @override
  String get settingsFeedbackCategoryIdea => 'कल्पना';

  @override
  String get settingsFeedbackCategoryPraise => 'कौतुक';

  @override
  String get settingsFeedbackCategoryOther => 'इतर';

  @override
  String get settingsFeedbackRatingLabel => 'रेटिंग (ऐच्छिक)';

  @override
  String get settingsFeedbackMessageHint =>
      'तुमचे मत सांगा (किमान 3 अक्षरे)...';

  @override
  String get settingsFeedbackMessageTooShort => 'कृपया किमान 3 अक्षरे लिहा.';

  @override
  String get settingsFeedbackSubmit => 'अभिप्राय पाठवा';

  @override
  String get settingsFeedbackSuccessTitle => 'धन्यवाद! अभिप्राय मिळाला.';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox अधिक चांगले करण्यासाठी आमची टीम त्याचा आढावा घेईल.';

  @override
  String get settingsFeedbackError =>
      'अभिप्राय पाठवता आला नाही. कृपया पुन्हा प्रयत्न करा.';

  @override
  String get settingsFeedbackRateButton => 'Google Play वर रेट करा';

  @override
  String get settingsFeedbackDone => 'पूर्ण झाले';

  @override
  String get settingsConfirmExitTitle => 'बाहेर पडण्यापूर्वी खात्री करा';

  @override
  String get settingsConfirmExitSubtitle =>
      'मागे (बॅक) दाबल्यावर खात्रीचा संवाद दाखवा';

  @override
  String get settingsAppVersionTitle => 'अॅप आवृत्ती';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox मधून बाहेर पडायचे का?';

  @override
  String get settingsExitDialogBody => 'तुम्हाला अॅपमधून बाहेर पडायचे आहे का?';

  @override
  String get settingsExitDialogDontAskAgain => 'पुन्हा विचारू नका';

  @override
  String get settingsExitDialogConfirm => 'बाहेर पडा';

  @override
  String get settingsMoreLanguages => 'अधिक भाषा';

  @override
  String get settingsFaq1Q => '1. नकाशा पिन आणि गोपनीयता ऑफसेट कसे काम करतात?';

  @override
  String get settingsFaq1A =>
      'डिफॉल्टनुसार, जाहिरातींमध्ये अंदाजे लोकेशन (250–600m) वापरले जाते जेणेकरून तुमच्या घराचा अचूक पत्ता खाजगी राहील. तुम्ही हे सेटिंग्ज → गोपनीयता आणि सुरक्षितता मध्ये किंवा प्रत्येक जाहिरातीसाठी बदलू शकता.';

  @override
  String get settingsFaq2Q => '2. AI फोटो ड्राफ्टसह जाहिरात कशी पोस्ट करावी?';

  @override
  String get settingsFaq2A =>
      'विक्री टॅबवर टॅप करा, तुमच्या वस्तूचे फोटो घ्या किंवा अपलोड करा आणि AI ड्राफ्टवर टॅप करा. Sell-Ox शीर्षक, श्रेणी, वर्णन आणि अंदाजे किंमत सुचवते; प्रकाशित करण्यापूर्वी तुम्ही ते तपासू शकता.';

  @override
  String get settingsFaq3Q =>
      '3. चॅट कसे करावे, ऑफर कशी द्यावी किंवा SafeMeetSpot भेट कशी ठरवावी?';

  @override
  String get settingsFaq3A =>
      'कोणतीही जाहिरात उघडा आणि चॅटवर टॅप करा. संभाषणामध्ये तुम्ही किमतीची ऑफर पाठवू शकता किंवा जवळच्या SafeMeetSpot सार्वजनिक ठिकाणी भेट ठरवू शकता.';

  @override
  String get settingsFaq4Q =>
      '4. माझे खाते कसे पडताळावे (फोन / DigiLocker / डीलर)?';

  @override
  String get settingsFaq4A =>
      'मी → पडताळणी वर जा. जाहिरात पोस्ट करण्यापूर्वी फोन पडताळणी आवश्यक आहे. ऐच्छिकपणे तुम्ही DigiLocker द्वारे ओळख पडताळू शकता किंवा डीलर बॅजसाठी कागदपत्रे सादर करू शकता.';

  @override
  String get settingsFaq5Q =>
      '5. युझर किंवा जाहिरातीची तक्रार कशी करावी किंवा ब्लॉक कसे करावे?';

  @override
  String get settingsFaq5A =>
      'जाहिरात किंवा चॅट मेनू (⋮) उघडा आणि तक्रार करा किंवा ब्लॉक करा निवडा. तुम्ही सेटिंग्ज → गोपनीयता आणि सुरक्षितता → ब्लॉक केलेले युझर्स मध्ये जाऊन कधीही अनब्लॉक करू शकता.';

  @override
  String get settingsFaq6Q => '6. रेफरल क्रेडिट्सने जाहिरात बूस्ट कशी करावी?';

  @override
  String get settingsFaq6A =>
      'मी → रेफर करा आणि मोफत बूस्ट मधून तुमचा आमंत्रण कोड शेअर करा. मित्र सामील होऊन पडताळणी करतात तेव्हा तुम्हाला क्रेडिट्स मिळतात, ज्याने तुम्ही नकाशा व फीडवर जाहिरात बूस्ट करू शकता.';

  @override
  String get settingsFaq7Q =>
      '7. माझे खाते आणि डेटा कसा एक्सपोर्ट किंवा हटवावा?';

  @override
  String get settingsFaq7A =>
      'सेटिंग्ज → तुमचा डेटा आणि खाते वर जा. तुम्ही DPDP डेटा एक्सपोर्टची विनंती करू शकता किंवा DELETE टाइप करून खाते कायमचे हटवू शकता (सक्रिय डील नसतानाच उपलब्ध).';

  @override
  String get settingsFaq8Q => '8. अॅपची भाषा कशी बदलावी?';

  @override
  String get settingsFaq8A =>
      'इंग्रजी आणि मल्याळममध्ये लगेच बदलण्यासाठी सेटिंग्ज → भाषा आणि प्रदेश उघडा. अधिक भारतीय भाषा लवकरच येत आहेत.';

  @override
  String get settingsFaq9Q =>
      '9. ब्रोकर आणि डीलरसाठी कोणती वैशिष्ट्ये उपलब्ध आहेत?';

  @override
  String get settingsFaq9A =>
      'पडताळलेल्या डीलर्सना जास्त सक्रिय जाहिरात मर्यादा, माझ्या जाहिरातींमधून बॅच ड्राफ्ट अपलोड, प्रोफाइलवर डीलर बॅज आणि इन्व्हेंटरी व्यवस्थापन टूल्स मिळतात.';

  @override
  String get settingsFaq10Q =>
      '10. तक्रार निवारण अधिकाऱ्यांशी संपर्क कसा साधावा?';

  @override
  String settingsFaq10A(String email) {
    return 'IT नियम 2021 नुसार, तुम्ही आमच्या तक्रार निवारण अधिकाऱ्यांना थेट $email वर ईमेल करू शकता. आम्ही 24 तासांत पोचपावती देतो आणि 15 दिवसांत निवारण करतो.';
  }

  @override
  String get settingsQuietHoursIstTitle => 'शांत तास (IST)';

  @override
  String get settingsQuietHoursDisabled => 'बंद';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'सुरू: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'समाप्त: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode सूचना नेहमी शांत तास डावलून येतात.';
  }

  @override
  String get settingsLowDataModeTileTitle => 'कमी डेटा मोड';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'मोबाइल डेटा वाचवण्यासाठी लहान thumb_320 इमेज प्रीव्ह्यू वापरा.';

  @override
  String get shellExitDialogTitle => 'Sell-Ox बंद करायचे का?';

  @override
  String get shellExitDialogBody => 'तुम्हाला अॅप बंद करायचे आहे का?';

  @override
  String get shellExitDialogDontAsk => 'पुन्हा विचारू नका';

  @override
  String get shellExitDialogCancel => 'रद्द करा';

  @override
  String get shellExitDialogConfirm => 'बंद करा';

  @override
  String get shellExitBackAgainHint => 'बंद करण्यासाठी पुन्हा मागे दाबा';

  @override
  String get shellModePickerTitle => 'मार्केटप्लेस मोड निवडा';

  @override
  String get shellComingSoon => 'लवकरच येत आहे';

  @override
  String get shellComingSoonTag => 'लवकरच येत आहे';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, डीफॉल्ट अंतर $km km';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, लवकरच येत आहे';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'सध्याचा मोड: $modeLabel. श्रेणी मोड बदलण्यासाठी टॅप करा';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI असिस्टंट';

  @override
  String get shellNotificationsLabel => 'सूचना';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'सूचना, $count न वाचलेल्या';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label टॅब';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label टॅब, $count न वाचलेले मेसेज';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label टॅब, प्रलंबित पडताळणी किंवा कृती';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'जाहिरात तयार करा ($label)';
  }

  @override
  String get shellFiltersTitle => 'फिल्टर्स';

  @override
  String get shellFiltersReset => 'रीसेट';

  @override
  String shellFiltersShowCount(int count) {
    return '$count जाहिराती दाखवा';
  }

  @override
  String get shellFiltersApply => 'फिल्टर लागू करा';

  @override
  String get shellFiltersEmpty => 'या श्रेणीसाठी अतिरिक्त फिल्टर्स नाहीत.';

  @override
  String get shellPlotAreaLabel => 'प्लॉट क्षेत्रफळ';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'होय · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'उत्तम';

  @override
  String get shellFairPriceGreat => 'उत्तम डील';

  @override
  String get shellFairPriceFairCompact => 'योग्य';

  @override
  String get shellFairPriceFair => 'योग्य किंमत';

  @override
  String get shellFairPriceHighCompact => 'जास्त';

  @override
  String get shellFairPriceHigh => 'थोडी जास्त';

  @override
  String get shellFairPriceOverpriced => 'अतिजास्त किंमत';

  @override
  String get shellFairPriceUnknownCompact => 'अंदाज नाही';

  @override
  String get shellFairPriceUnknown => 'अंदाज उपलब्ध नाही';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'योग्य किंमत निष्कर्ष: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'अपडेट आवश्यक';

  @override
  String get shellForceUpdateBody =>
      'अॅप वापरणे सुरू ठेवण्यासाठी कृपया Google Play वरून Sell-Ox नवीनतम आवृत्तीवर अपडेट करा.';

  @override
  String get shellForceUpdateButton => 'Google Play वर अपडेट करा';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'नवीनतम आवृत्ती: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'एकूण $price';
  }

  @override
  String get shellWatchlistRemove => 'वॉचलिस्टमधून काढा';

  @override
  String get shellWatchlistAdd => 'वॉचलिस्टमध्ये जतन करा';

  @override
  String get shellListingReserved => 'राखीव';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age पूर्वी अपडेट केले';
  }

  @override
  String get shellPricePinWithBoundary => 'प्लॉट सीमेसह';

  @override
  String get shellPricePinPromoted => 'प्रमोशन केलेले';

  @override
  String get shellSafetyReport => 'तक्रार करा';

  @override
  String get shellSafetyDismissTooltip => 'इशारा बंद करा';

  @override
  String get shellSafetyPrefixInfo => 'सुरक्षा टीप';

  @override
  String get shellSafetyPrefixWarning => 'सुरक्षा सावधानता';

  @override
  String get shellSafetyPrefixDanger => 'सुरक्षा इशारा';

  @override
  String get shellSelectOptionPlaceholder => 'पर्याय निवडा';

  @override
  String get shellSelectDatePlaceholder => 'तारीख निवडा';

  @override
  String get shellAiSuggestedBadge => 'AI ने सुचवलेले';

  @override
  String get shellSearchEllipsisHint => 'शोधा...';

  @override
  String get shellReferralPrompt => 'रेफरल कोड आहे का?';

  @override
  String get shellReferralCodeLabel => 'रेफरल कोड';

  @override
  String get verificationAppBarTitle => 'पडताळणी आणि विश्वास';

  @override
  String get verificationRequiredForSellBanner =>
      'जाहिराती प्रकाशित करण्यासाठी आणि चॅट सुरू करण्यासाठी तुमचा मोबाईल नंबर एकदाच सत्यापित करा.';

  @override
  String get verificationTrustScoreTitle => 'विश्वास गुण';

  @override
  String get verificationUnlockedTitle => 'अनलॉक केलेल्या सुविधा';

  @override
  String get verificationUnlockedPhone =>
      '20 जाहिराती प्रकाशित करा · चॅट सुरू करा · रीड-ओन्ली PAT तयार करा';

  @override
  String get verificationUnlockedBasic =>
      'जाहिराती पहा आणि जतन करा (विक्री आणि चॅटसाठी फोन सत्यापित करा)';

  @override
  String get verificationPhoneTitle => 'मोबाईल नंबर';

  @override
  String get verificationPhoneSubtitle =>
      'विक्री आणि मेसेजसाठी आवश्यक (Google वापरकर्त्यांसाठी OTP लिंक)';

  @override
  String get verificationVerifyPhoneCta => 'फोन सत्यापित करा';

  @override
  String get verificationEmailTitle => 'ईमेल पत्ता';

  @override
  String get verificationEmailSubtitle =>
      '+5 विश्वास गुण आणि खाते पुनर्प्राप्ती';

  @override
  String get verificationVerifyEmailCta => 'OTP द्वारे ईमेल सत्यापित करा';

  @override
  String get verificationGovtIdTitle => 'शासकीय ओळखपत्र (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / पासपोर्ट (+20 विश्वास गुण). मूळ ओळखपत्र कधीही साठवले जात नाही.';

  @override
  String get verificationDealerGstTitle => 'डीलर GST';

  @override
  String get verificationDealerGstSubtitle =>
      'प्रो स्टोअरफ्रंट बॅज आणि 200 सक्रिय जाहिरातींची मर्यादा';

  @override
  String get verificationPhase3ComingSoon => 'फेज 3 मध्ये येत आहे';

  @override
  String get verificationStatusVerified => 'सत्यापित';

  @override
  String get verificationStatusPending => 'प्रलंबित';

  @override
  String get verificationStatusRejected => 'नाकारले';

  @override
  String get verificationStatusUnverified => 'असत्यापित';

  @override
  String get verificationSendOtp => 'OTP पाठवा';

  @override
  String get verificationVerifyOtp => 'कोड सत्यापित करा';

  @override
  String get verificationOtpHint => '6-अंकी OTP';

  @override
  String verificationResendIn(int sec) {
    return '$sec सेकंदांत पुन्हा पाठवा';
  }

  @override
  String get verificationResend => 'OTP पुन्हा पाठवा';

  @override
  String get verificationEmailVerifiedSuccess =>
      'ईमेल यशस्वीरित्या सत्यापित झाले!';

  @override
  String get verificationPhoneVerifiedSuccess => 'फोन नंबर सत्यापित झाला!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count प्रयत्न शिल्लक';
  }

  @override
  String get verificationKycStartError =>
      'KYC पडताळणी सुरू करता आली नाही. कृपया पुन्हा प्रयत्न करा.';

  @override
  String get verificationKycBrowserError =>
      'पडताळणी ब्राउझर उघडता आला नाही. कृपया पुन्हा प्रयत्न करा.';

  @override
  String get verificationManualReviewSubmitted =>
      'पडताळणी विनंती सादर केली — पुनरावलोकनाधीन आहे. मंजुरी मिळाल्यावर तुम्हाला कळवले जाईल.';

  @override
  String get verificationDealerSubmitted =>
      'डीलर पडताळणी सादर केली — पुनरावलोकनाधीन आहे.';

  @override
  String get verificationDealerResubmit => 'पुन्हा सादर करा';

  @override
  String get verificationDealerVerifyCta => 'डीलर म्हणून सत्यापित करा';

  @override
  String get verificationRetry => 'पुन्हा प्रयत्न करा';

  @override
  String get verificationChangeEmail => 'ईमेल बदला';

  @override
  String get verificationChangeNumber => 'नंबर बदला';

  @override
  String get verificationDealerSheetTitle => 'डीलर GST / RERA पडताळणी';

  @override
  String get verificationDealerSheetSubtitle =>
      'प्रो स्टोअरफ्रंट बॅज आणि अधिक जाहिरातींची मर्यादा अनलॉक करण्यासाठी तुमचा व्यावसायिक तपशील सादर करा.';

  @override
  String get verificationDealerBusinessNameLabel => 'व्यवसायाचे नाव *';

  @override
  String get verificationDealerBusinessNameHint => 'उदा. Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (ऐच्छिक)';

  @override
  String get verificationDealerGstinHelper =>
      '15-अक्षरी GSTIN स्वरूप (उदा. 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA नोंदणी क्रमांक (ऐच्छिक)';

  @override
  String get verificationDealerSubmitting => 'सादर करत आहे...';

  @override
  String get verificationDealerSubmitCta => 'पडताळणीसाठी सादर करा';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ड्रायव्हिंग लायसन्स';

  @override
  String get verificationDocPassport => 'पासपोर्ट';

  @override
  String get verificationIdVerifiedBadge => 'ओळखपत्र सत्यापित';

  @override
  String get verificationGovtIdSemantic => 'शासकीय ओळखपत्र KYC पडताळणी';

  @override
  String get verificationGovtIdCardTitle => 'शासकीय ओळखपत्र KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox कधीही मूळ आधार किंवा PAN क्रमांक गोळा किंवा साठवत नाही. पडताळणी बाह्य टोकनाइज्ड KYC सत्राद्वारे केली जाते.';

  @override
  String get verificationMaskedIdLabel => 'मास्क केलेले ओळखपत्र';

  @override
  String get verificationTokenRefLabel => 'टोकन संदर्भ';

  @override
  String get verificationResumeKycSession =>
      'टोकनाइज्ड KYC सत्र पुन्हा सुरू करा';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc द्वारे सत्यापित करा';
  }
}
