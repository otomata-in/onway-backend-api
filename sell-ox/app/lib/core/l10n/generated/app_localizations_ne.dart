// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Nepali (`ne`).
class AppLocalizationsNe extends AppLocalizations {
  AppLocalizationsNe([String locale = 'ne']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'नक्सामा आधारित स्थानीय बजार';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'खोज्नुहोस्';

  @override
  String get navBrowse => 'हेर्नुहोस्';

  @override
  String get navSell => 'बेच्नुहोस्';

  @override
  String get navDeals => 'कारोबार';

  @override
  String get navMe => 'म';

  @override
  String get modeAll => 'सबै सामग्री';

  @override
  String get modeRealEstate => 'घरजग्गा';

  @override
  String get modeMotors => 'सवारी साधन';

  @override
  String get modeGadgets => 'मोबाइल र ग्याजेट';

  @override
  String get modeAppliances => 'घरायसी उपकरण';

  @override
  String get modeFurniture => 'फर्निचर र घर';

  @override
  String get modeFashion => 'फेसन र जीवनशैली';

  @override
  String get modeHobbies => 'शौक, किताब र खेलकुद';

  @override
  String get modePets => 'पाल्तु जनावर र सामग्री';

  @override
  String get modeCommercial => 'व्यावसायिक र औद्योगिक';

  @override
  String get modeFree => 'निःशुल्क र उपहार';

  @override
  String get actionRetry => 'पुनः प्रयास';

  @override
  String get actionCancel => 'रद्द';

  @override
  String get actionConfirm => 'पुष्टि';

  @override
  String get actionSave => 'सेभ';

  @override
  String get actionApply => 'लागू गर्नुहोस्';

  @override
  String get actionReset => 'रिसेट';

  @override
  String get actionClose => 'बन्द';

  @override
  String get actionBack => 'पछाडि';

  @override
  String get actionNext => 'अर्को';

  @override
  String get actionContinue => 'जारी राख्नुहोस्';

  @override
  String get actionSearch => 'खोज्नुहोस्';

  @override
  String get actionFilter => 'फिल्टर';

  @override
  String get actionSort => 'क्रमबद्ध';

  @override
  String get actionShare => 'सेयर';

  @override
  String get actionReport => 'रिपोर्ट';

  @override
  String get actionApprove => 'स्वीकृत';

  @override
  String get actionReject => 'अस्वीकृत';

  @override
  String get actionListView => 'सूची दृश्य';

  @override
  String get actionMapView => 'नक्सा दृश्य';

  @override
  String get searchPlaceholder =>
      '\'activa kazhakootam\' वा \'വീട് കഴക്കൂട്ടം\' खोज्नुहोस्';

  @override
  String get searchThisArea => 'यो क्षेत्रमा खोज्नुहोस्';

  @override
  String get verdictGreatDeal => 'उत्तम सौदा';

  @override
  String get verdictFairPrice => 'उचित मूल्य';

  @override
  String get verdictAboveMarket => 'बजारभन्दा बढी';

  @override
  String get verdictOverpriced => 'धेरै महँगो';

  @override
  String get verdictUnknown => 'अनुमान छैन';

  @override
  String get badgePromoted => 'प्रमोशन';

  @override
  String get badgeVerified => 'प्रमाणित';

  @override
  String get badgeTakenInApp => 'Sell-Ox मा खिचिएको फोटो';

  @override
  String get badgeNegotiable => 'मोलमोलाइ योग्य';

  @override
  String get priceFree => 'निःशुल्क';

  @override
  String get pricePerMonthSuffix => '/महिना';

  @override
  String get pricePerCentSuffix => '/cent';

  @override
  String get pricePerSqftSuffix => '/sqft';

  @override
  String get pricePerAcreSuffix => '/acre';

  @override
  String distanceMeters(int meters) {
    return '$meters मि.';
  }

  @override
  String distanceKilometers(String km) {
    return '$km KM';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km KM दायरा';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'अनुमानित क्षेत्र (~$meters मि.)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'दृश्यमा $count विज्ञापनहरू',
      one: 'दृश्यमा 1 विज्ञापन',
      zero: 'दृश्यमा कुनै विज्ञापन छैन',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'अहिले भर्खरै';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes मि. अघि';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours घण्टा अघि';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days दिन अघि';
  }

  @override
  String get statusOfflineBanner =>
      'तपाईं अफलाइन हुनुहुन्छ। सेभ गरिएका विज्ञापनहरू देखाइँदैछ।';

  @override
  String get errorGeneric => 'केही गल्ती भयो। कृपया फेरि प्रयास गर्नुहोस्।';

  @override
  String get errorNetwork => 'जडान गर्न सकिएन। इन्टरनेट जडान जाँच गर्नुहोस्।';

  @override
  String get errorUnauthorized => 'जारी राख्न कृपया साइन इन गर्नुहोस्।';

  @override
  String get errorNotFound => 'अनुरोध गरिएको सामग्री फेला परेन।';

  @override
  String get errorRateLimited => 'धेरै अनुरोधहरू भए। कृपया एकछिन पर्खनुहोस्।';

  @override
  String get splashContinueOffline => 'अफलाइन जारी राख्नुहोस्';

  @override
  String get splashContinueAsGuest => 'अतिथिको रूपमा जारी';

  @override
  String get splashTakingLonger => 'जडान हुन सामान्यभन्दा बढी समय लाग्दैछ';

  @override
  String get forceUpdateTitle => 'अपडेट आवश्यक छ';

  @override
  String get forceUpdateBody =>
      'सुरक्षित रूपमा बजार प्रयोग गर्न Sell-Ox को नयाँ संस्करण आवश्यक छ।';

  @override
  String get forceUpdateButton => 'एप अपडेट';

  @override
  String get suspendedTitle => 'खाता निलम्बित';

  @override
  String get suspendedBody =>
      'तपाईंको खाता अस्थायी रूपमा निलम्बित गरिएको छ। यदि यो गल्ती हो जस्तो लाग्छ भने हाम्रो गुनासो अधिकारीलाई सम्पर्क गर्नुहोस्।';

  @override
  String get suspendedContactGrievance => 'गुनासो अधिकारीसँग सम्पर्क';

  @override
  String get suspendedBackToGuest => 'अतिथिको रूपमा हेर्नुहोस्';

  @override
  String get onboardingSkip => 'छोड्नुहोस्';

  @override
  String get onboardingLanguageTitle => 'आफ्नो भाषा छान्नुहोस्';

  @override
  String get onboardingLanguageSubtitle =>
      'तपाईं यसलाई सेटिङमा जहिले पनि परिवर्तन गर्न सक्नुहुन्छ।';

  @override
  String get onboardingLocationTitle => 'नजिकैका विज्ञापनहरू खोज्नुहोस्';

  @override
  String get onboardingLocationSubtitle =>
      'एप चलाउँदा मात्र लोकेसन प्रयोग गरी 5–15 KM भित्रका विज्ञापन देखाइन्छ। ब्याकग्राउन्डमा कहिल्यै ट्र्याक हुँदैन।';

  @override
  String get onboardingAllowLocation => 'लोकेसन अनुमति दिनुहोस्';

  @override
  String get onboardingUseDefaultArea => 'पूर्वनिर्धारित शहर (बेंगलुरु)';

  @override
  String get onboardingLocalitySearchHint =>
      'शहर वा क्षेत्र खोज्नुहोस् (जस्तै: बेंगलुरु, कोची)';

  @override
  String get onboardingLocationDenied =>
      'लोकेसन अनुमति प्राप्त भएन। तलबाट आफ्नो शहर छान्नुहोस् वा पूर्वनिर्धारित क्षेत्रसँग जारी राख्नुहोस्।';

  @override
  String get onboardingLocationOpenSettings => 'एप सेटिङ खोल्नुहोस्';

  @override
  String get onboardingLocationOffline =>
      'अफलाइन — केरलाका प्रमुख क्षेत्र देखाइँदैछ';

  @override
  String get onboardingLocationEmpty =>
      'मिल्दो क्षेत्र फेला परेन। \'बेंगलुरु\', \'मुम्बई\', वा \'कोची\' प्रयास गर्नुहोस्।';

  @override
  String get onboardingModesTitle => 'आज के खोजिरहनुभएको छ?';

  @override
  String get onboardingModesSubtitle =>
      'आफ्नो होम स्क्रिन अनुकूलन गर्न एक वा बढी वर्ग छान्नुहोस्।';

  @override
  String get onboardingAiTitle => 'आफ्नो AI सहायक जोड्नुहोस्';

  @override
  String get onboardingAiSubtitle =>
      'MCP मार्फत Claude, Gemini, ChatGPT, वा Cursor बाट विज्ञापन खोज्नुहोस्, मूल्य तुलना गर्नुहोस् र अलर्ट पाउनुहोस्।';

  @override
  String get onboardingSignInConnectAi => 'साइन इन र AI जोड्नुहोस्';

  @override
  String get onboardingStartExploring => 'खोज्न सुरु गर्नुहोस्';

  @override
  String get authSignInTitle => 'Sell-Ox मा साइन इन';

  @override
  String get authSignInSubtitle =>
      'जारी राख्न आफ्नो फोन नम्बर वा Google बाट प्रमाणित गर्नुहोस्।';

  @override
  String get authReasonDeals =>
      'आफ्नो नम्बर नदिई सुरक्षित कुराकानी गर्न साइन इन गर्नुहोस्।';

  @override
  String get authReasonSell =>
      'विज्ञापन पोस्ट गर्न आफ्नो नम्बर प्रमाणित गर्नुहोस्।';

  @override
  String get authReasonDefault =>
      'सामग्री सेभ गर्न, च्याट गर्न र प्रस्ताव राख्न साइन इन गर्नुहोस्।';

  @override
  String get authMobileNumberLabel => 'मोबाइल नम्बर';

  @override
  String get authMobileNumberHint => '10 अंकको मोबाइल नम्बर';

  @override
  String get authMobileNumberInvalid => 'मान्य मोबाइल नम्बर राख्नुहोस्।';

  @override
  String get authSendOtp => '6 अंकको OTP पठाउनुहोस्';

  @override
  String get authSendingOtp => 'कोड पठाउँदैछ...';

  @override
  String get authOr => 'वा';

  @override
  String get authContinueWithGoogle => 'Google बाट जारी राख्नुहोस्';

  @override
  String get authGoogleUnavailable => 'यो संस्करणमा Google साइन-इन उपलब्ध छैन।';

  @override
  String get authDpdpNotice =>
      'जारी राखेर तपाईं Sell-Ox का सर्त र गोपनीयता नीतिमा (DPDP ऐन अनुरूप) सहमत हुनुहुन्छ।';

  @override
  String get authOtpTitle => 'आफ्नो नम्बर प्रमाणित गर्नुहोस्';

  @override
  String authOtpSentTo(String phone) {
    return '$phone मा पठाइएको 6 अंकको कोड राख्नुहोस्';
  }

  @override
  String get authOtpVerifyButton => 'प्रमाणित र जारी';

  @override
  String get authOtpVerifying => 'प्रमाणित हुँदैछ...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds से. मा OTP पुनः पठाउनुहोस्';
  }

  @override
  String get authOtpResendButton => 'OTP पुनः पठाउनुहोस्';

  @override
  String authOtpExpiresIn(String time) {
    return 'कोडको म्याद $time मा सकिन्छ';
  }

  @override
  String get authOtpExpired => 'OTP को म्याद सकियो। कृपया नयाँ कोड माग्नुहोस्।';

  @override
  String get authOtpInvalid => 'गलत कोड। कृपया फेरि प्रयास गर्नुहोस्।';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'गलत कोड। $remaining प्रयास बाँकी छन्।';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'धेरै OTP प्रयास भए। $seconds से. पछि प्रयास गर्नुहोस् वा Google प्रयोग गर्नुहोस्।';
  }

  @override
  String get authUseGoogleInstead =>
      'यसको सट्टा Google साइन-इन प्रयोग गर्नुहोस्';

  @override
  String get authNoInternet =>
      'इन्टरनेट जडान छैन। साइन इन गर्न जडान गर्नुहोस्।';

  @override
  String get placeholderComingSoon => 'यस चरणमा छिट्टै आउँदैछ।';

  @override
  String get navExploreSemantic => 'खोज नक्सा ट्याब';

  @override
  String get navBrowseSemantic => 'ब्राउज सूची ट्याब';

  @override
  String get navSellSemantic => 'विज्ञापन बनाउनुहोस् (बेच्नुहोस्)';

  @override
  String get navDealsSemantic => 'कारोबार ट्याब';

  @override
  String get navMeSemantic => 'मेरो प्रोफाइल ट्याब';

  @override
  String get actionEdit => 'सम्पादन';

  @override
  String get actionDelete => 'मेटाउनुहोस्';

  @override
  String get actionViewAll => 'सबै हेर्नुहोस्';

  @override
  String get actionChat => 'च्याट';

  @override
  String get actionMakeOffer => 'प्रस्ताव राख्नुहोस्';

  @override
  String get actionClear => 'हटाउनुहोस्';

  @override
  String get actionDone => 'सकियो';

  @override
  String get actionCopy => 'कपी';

  @override
  String get actionCopied => 'कपी भयो';

  @override
  String get actionSignIn => 'साइन इन';

  @override
  String get actionSignOut => 'साइन आउट';

  @override
  String get statusLoading => 'लोड हुँदैछ...';

  @override
  String get statusEmpty => 'अहिले देखाउन केही छैन';

  @override
  String get statusOfflineShort => 'अफलाइन';

  @override
  String get statusDraft => 'ड्राफ्ट';

  @override
  String get statusSold => 'बिक्री भयो';

  @override
  String get statusReserved => 'आरक्षित';

  @override
  String get statusExpired => 'म्याद सकियो';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count नपढिएका सन्देशहरू',
      one: '1 नपढिएको सन्देश',
      zero: 'नपढिएको सन्देश छैन',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count बाँकी स्वीकृतिहरू',
      one: '1 बाँकी स्वीकृति',
      zero: 'बाँकी स्वीकृति छैन',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count फोटोहरू',
      one: '1 फोटो',
      zero: 'कुनै फोटो छैन',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI कार्य स्वीकृति';

  @override
  String get agentActionsSubtitle =>
      'तपाईंको जडित AI सहायकले अनुरोध गरेका कार्यहरू जाँच र स्वीकृत गर्नुहोस्।';

  @override
  String get assistantTitle => 'Sell-Ox सहायक';

  @override
  String get assistantSubtitle =>
      'विज्ञापन खोज्न, मूल्य तुलना गर्न वा अलर्ट सेट गर्न English वा मलयालममा सोध्नुहोस्।';

  @override
  String get searchImageTitle => 'भिजुअल खोज';

  @override
  String get searchImageSubtitle =>
      'नजिकैका मिल्दा विज्ञापन खोज्न फोटो खिच्नुहोस् वा छान्नुहोस्।';

  @override
  String get sellVerifyPhonePrompt =>
      'विज्ञापन पोस्ट गर्नुअघि आफ्नो फोन नम्बर प्रमाणित गर्नुहोस्।';

  @override
  String get offerTitle => 'प्रस्तावहरू';

  @override
  String get offerSendTitle => 'प्रस्ताव राख्नुहोस्';

  @override
  String get offerCounterTitle => 'प्रति-प्रस्ताव';

  @override
  String get offerAmountLabel => 'प्रस्ताव रकम (₹)';

  @override
  String get offerAmountHint => 'आफ्नो प्रस्ताव मूल्य राख्नुहोस्';

  @override
  String get offerAmountInvalid => 'मान्य प्रस्ताव रकम राख्नुहोस्।';

  @override
  String get offerMessageHint => 'विक्रेताका लागि वैकल्पिक सन्देश';

  @override
  String get offerSubmitButton => 'प्रस्ताव पठाउनुहोस्';

  @override
  String get offerCounterButton => 'प्रति-प्रस्ताव';

  @override
  String get offerAcceptButton => 'स्वीकार गर्नुहोस्';

  @override
  String get offerRejectButton => 'अस्वीकार गर्नुहोस्';

  @override
  String get offerWithdrawButton => 'फिर्ता लिनुहोस्';

  @override
  String get offerStatusPending => 'बाँकी';

  @override
  String get offerStatusAccepted => 'स्वीकृत';

  @override
  String get offerStatusRejected => 'अस्वीकृत';

  @override
  String get offerStatusCountered => 'प्रति-प्रस्ताव गरियो';

  @override
  String get offerStatusWithdrawn => 'फिर्ता लिइयो';

  @override
  String get offerStatusExpired => 'म्याद सकियो';

  @override
  String offerExpiresIn(String time) {
    return 'प्रस्तावको म्याद $time मा सकिन्छ';
  }

  @override
  String get offerSentConfirmation => 'विक्रेतालाई प्रस्ताव पठाइयो।';

  @override
  String get offerAcceptedConfirmation =>
      'प्रस्ताव स्वीकार गरियो। च्याटमा सुरक्षित रूपमा भेटघाट तय गर्नुहोस्।';

  @override
  String get offerEmptyState => 'अहिलेसम्म कुनै प्रस्ताव छैन।';

  @override
  String get fairPriceTitle => 'उचित मूल्य अनुमान';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'सामान्य दायरा: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'बजार मध्यक: $median';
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
      other: '$count तुलनात्मक विज्ञापनहरूमा आधारित',
      one: '1 तुलनात्मक विज्ञापनमा आधारित',
      zero: 'तुलनात्मक विज्ञापन छैन',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'विश्वसनीय अनुमानका लागि नजिकै पर्याप्त डेटा छैन।';

  @override
  String get fairPriceDisclaimer =>
      'अनुमानहरू नजिकैका हालसालका मिल्दा विज्ञापनमा आधारित छन् र अवस्थाअनुसार फरक पर्न सक्छन्।';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'बजार मध्यकभन्दा $percent% कम';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'बजार मध्यकभन्दा $percent% बढी';
  }

  @override
  String get assistantInputHint => 'English वा मलयालममा जे पनि सोध्नुहोस्...';

  @override
  String get assistantSendSemantic => 'सहायकलाई सन्देश पठाउनुहोस्';

  @override
  String get assistantThinking => 'सोच्दैछ...';

  @override
  String get assistantClearChat => 'च्याट हटाउनुहोस्';

  @override
  String get assistantError =>
      'सहायकले अहिले जवाफ दिन सकेन। कृपया फेरि प्रयास गर्नुहोस्।';

  @override
  String get assistantWelcome =>
      'नमस्ते! म नजिकैका विज्ञापन खोज्न, उचित मूल्य जाँच्न वा अलर्ट सेट गर्न सक्छु।';

  @override
  String get assistantSuggestionNearby => 'नजिकै स्कुटर खोज्नुहोस्';

  @override
  String get assistantSuggestionFairPrice => 'के यो मूल्य उचित छ?';

  @override
  String get assistantSuggestionAlert => 'मूल्य घटेपछि अलर्ट दिनुहोस्';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count मिल्दा विज्ञापनहरू फेला परे',
      one: '1 मिल्दो विज्ञापन फेला पर्यो',
      zero: 'कुनै मिल्दो विज्ञापन फेला परेन',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'स्वीकृतिको प्रतीक्षामा';

  @override
  String get agentActionStatusApproved => 'स्वीकृत';

  @override
  String get agentActionStatusRejected => 'अस्वीकृत';

  @override
  String get agentActionStatusExpired => 'म्याद सकियो';

  @override
  String get agentActionStatusExecuted => 'सम्पन्न';

  @override
  String get agentActionConfirmApprove => 'के यो AI कार्य स्वीकृत गर्ने?';

  @override
  String get agentActionConfirmReject => 'के यो AI कार्य अस्वीकृत गर्ने?';

  @override
  String get agentActionEmpty =>
      'तपाईंको स्वीकृतिको प्रतीक्षामा कुनै AI कार्य छैन।';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName द्वारा अनुरोधित';
  }

  @override
  String agentActionExpiresIn(String time) {
    return 'म्याद $time मा सकिन्छ';
  }

  @override
  String get agentActionHitlNotice =>
      'जडित AI सहायकहरूबाट हुने लेखन कार्यका लागि सधैं तपाईंको स्वीकृति आवश्यक हुन्छ।';

  @override
  String get boostTitle => 'विज्ञापन बुस्ट';

  @override
  String get boostSubtitle =>
      'प्रमोशनको माध्यमबाट नजिकैका धेरै खरिदकर्तामाझ पुग्नुहोस्।';

  @override
  String get boostPlan3Days => '3-दिने बुस्ट';

  @override
  String get boostPlan7Days => '7-दिने बुस्ट';

  @override
  String get boostPlanTop7Days => 'शीर्ष स्थान (7 दिन)';

  @override
  String get boostCheckoutCta => 'भुक्तानीमा जानुहोस्';

  @override
  String get boostActiveLabel => 'बुस्ट सक्रिय';

  @override
  String boostExpiresOn(String date) {
    return 'बुस्ट $date मा सकिन्छ';
  }

  @override
  String get boostFairnessCapNote =>
      'निष्पक्षता सीमा: प्रति पृष्ठ अधिकतम 2 प्रमोटेड विज्ञापन।';

  @override
  String get nudgePriceDropTitle => 'सुझावित मूल्य कटौती';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'नजिकैका धेरै खरिदकर्ता आकर्षित गर्न मूल्य $suggestedPrice मा झार्नुहोस्।';
  }

  @override
  String get nudgePriceDropApply => 'मूल्य लागू';

  @override
  String get nudgePriceDropDismiss => 'हटाउनुहोस्';

  @override
  String get scamShieldTitle => 'ठगी सुरक्षा चेतावनी';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox मा सुरक्षित रहनुहोस्। सामान नहेरी पहिले नै भुक्तानी वा OTP कहिल्यै सेयर नगर्नुहोस्।';

  @override
  String get scamShieldOffPlatformPayment =>
      'एप बाहिर वा शंकास्पद लिंकमार्फत भुक्तानी गर्ने अनुरोधप्रति सावधान रहनुहोस्।';

  @override
  String get scamShieldOtpWarning =>
      'आफ्नो OTP, UPI PIN वा बैंक विवरण कसैसँग कहिल्यै सेयर नगर्नुहोस्।';

  @override
  String get scamShieldAdvanceWarning =>
      'अप्रमाणित सामानका लागि अग्रिम रकम वा कुरियर शुल्क नपठाउनुहोस्।';

  @override
  String get scamShieldReportButton => 'शंकास्पद गतिविधि रिपोर्ट';

  @override
  String get scamShieldSafetyTipsButton => 'सुरक्षा सुझाव';

  @override
  String get scamShieldDismissButton => 'बुझें';

  @override
  String get quietHoursTitle => 'शान्त समय';

  @override
  String get quietHoursSubtitle =>
      'तपाईं आराम गर्दा गैर-जरुरी सूचनाहरू म्युट गर्नुहोस्।';

  @override
  String get quietHoursToggleLabel => 'शान्त समय चालु गर्नुहोस्';

  @override
  String get quietHoursStartLabel => 'सुरु हुने समय';

  @override
  String get quietHoursEndLabel => 'सकिने समय';

  @override
  String quietHoursActiveHint(String time) {
    return '$time सम्म सूचनाहरू म्युट छन्';
  }

  @override
  String get quietHoursSaved => 'शान्त समय अद्यावधिक भयो।';

  @override
  String get lowDataModeTitle => 'कम-डेटा मोड';

  @override
  String get lowDataModeSubtitle =>
      'ढिलो इन्टरनेटमा मोबाइल डेटा खपत घटाउनुहोस्।';

  @override
  String get lowDataModeToggleLabel => 'कम-डेटा मोड चालु गर्नुहोस्';

  @override
  String get lowDataModeDescription =>
      'कम रिजोलुसनका फोटो लोड गर्छ, भिडियो अटोप्ले रोक्छ र नक्सा लामो समय सेभ गर्छ।';

  @override
  String get oauthClientsTitle => 'जडित AI सहायकहरू';

  @override
  String get oauthClientsSubtitle =>
      'तपाईंको Sell-Ox खातामा जडित बाह्य एपहरू व्यवस्थापन गर्नुहोस्।';

  @override
  String get oauthClientsEmpty => 'अहिलेसम्म कुनै AI सहायक जडान भएको छैन।';

  @override
  String get oauthClientDisconnect => 'विच्छेद';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName लाई विच्छेद गर्ने? यसले तुरुन्तै तपाईंको खाताको पहुँच गुमाउनेछ।';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'अन्तिम प्रयोग $time';
  }

  @override
  String get oauthScopeWriteBadge => 'लेखन पहुँच';

  @override
  String get oauthScopeListingsWrite => 'विज्ञापन ड्राफ्ट र सम्पादन';

  @override
  String get oauthScopeOffersWrite => 'प्रस्ताव तयार पार्ने';

  @override
  String get oauthScopeAlertsWrite => 'अलर्ट व्यवस्थापन';

  @override
  String get videoTitle => 'छोटो भिडियो';

  @override
  String get videoAddButton => 'छोटो भिडियो थप्नुहोस्';

  @override
  String get videoRecordButton => 'भिडियो रेकर्ड';

  @override
  String get videoPickButton => 'ग्यालरीबाट छान्नुहोस्';

  @override
  String videoDurationLimitHint(int seconds) {
    return '$seconds से. सम्मको छोटो भिडियो';
  }

  @override
  String get videoUploading => 'भिडियो अपलोड हुँदैछ...';

  @override
  String get videoProcessing => 'भिडियो प्रशोधन हुँदैछ...';

  @override
  String get videoReady => 'भिडियो तयार छ';

  @override
  String get videoRemoveButton => 'भिडियो हटाउनुहोस्';

  @override
  String get videoPlaySemantic => 'भिडियो चलाउनुहोस्';

  @override
  String get videoPauseSemantic => 'भिडियो रोक्नुहोस्';

  @override
  String get videoMuteSemantic => 'भिडियो म्युट';

  @override
  String get videoUnmuteSemantic => 'भिडियो अनम्युट';

  @override
  String videoErrorTooLong(int seconds) {
    return 'भिडियो $seconds सेकेन्ड वा सोभन्दा छोटो हुनुपर्छ।';
  }

  @override
  String get videoErrorUploadFailed =>
      'भिडियो अपलोड असफल भयो। कृपया फेरि प्रयास गर्नुहोस्।';

  @override
  String get languagePickerTitle => 'भाषा छान्नुहोस्';

  @override
  String get languageSearchHint => 'भाषा खोज्नुहोस्';

  @override
  String get languageBetaBadge => 'Beta';

  @override
  String get languageListingNote =>
      'विज्ञापनहरू English मा लेखिएका हुन्छन्। वर्ग र लेबल तपाईंको भाषाअनुसार देखिन्छन्।';

  @override
  String get languageComingSoonHeader => 'छिट्टै आउँदैछ';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language छिट्टै आउँदैछ — अहिलेलाई $fallback देखाइँदैछ।';
  }

  @override
  String get agentActionsAppBarTitle => 'एजेन्ट कार्य इनबक्स';

  @override
  String get agentActionsAll => 'सबै';

  @override
  String get agentActionsPending => 'बाँकी';

  @override
  String get agentActionsApproved => 'स्वीकृत';

  @override
  String get agentActionsRejected => 'अस्वीकृत';

  @override
  String get agentActionsExpired => 'म्याद सकियो';

  @override
  String get agentActionsEmptyState =>
      'अहिले स्वीकृतिका लागि कुनै एजेन्ट कार्य बाँकी छैन।';

  @override
  String get agentActionsApprove => 'स्वीकृत गर्नुहोस्';

  @override
  String get agentActionsEditAndApprove => 'सम्पादन र स्वीकृत';

  @override
  String get agentActionsReject => 'अस्वीकृत गर्नुहोस्';

  @override
  String get agentActionsCancel => 'रद्द गर्नुहोस्';

  @override
  String get agentActionsRefresh => 'रिफ्रेस';

  @override
  String get agentActionsDismiss => 'बन्द गर्नुहोस्';

  @override
  String get agentActionsStaleBannerTitle =>
      'कार्यको अवस्था बदलियो (409 द्वन्द्व)';

  @override
  String get agentActionsEditDialogTitle =>
      'स्वीकृत गर्नुअघि समीक्षा र सम्पादन गर्नुहोस्';

  @override
  String get agentActionsProposedChanges => 'प्रस्तावित परिवर्तनहरू';

  @override
  String get agentActionsInvalidAmount =>
      'कृपया मान्य सकारात्मक INR रकम हाल्नुहोस्';

  @override
  String get agentActionsBefore => 'पहिले';

  @override
  String get agentActionsAfter => 'पछि';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count बाँकी';
  }

  @override
  String get agentActionsCountdownExpired => 'म्याद सकियो';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hoursघ $minutesमि बाँकी';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutesमि $secondsसे बाँकी';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$secondsसे बाँकी';
  }

  @override
  String get aiConnectAppBarTitle => 'तपाईंको AI जोड्नुहोस् (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT वा Cursor भित्र Sell-Ox प्रयोग गर्नुहोस्';

  @override
  String get aiConnectHeroSubhead =>
      'आफ्नो AI लाई Technopark नजिकका प्लटहरू सोध्नुहोस्, बाइकहरू तुलना गर्नुहोस्, वा वास्तविक समयमा उचित मूल्य जाँच गर्नुहोस्।';

  @override
  String get aiConnectTryAskingTitle => 'आफ्नो AI लाई सोधेर हेर्नुहोस्';

  @override
  String get aiConnectCopiedToast => 'क्लिपबोर्डमा कपी भयो';

  @override
  String get aiConnectServerOnline => 'सर्भर अनलाइन';

  @override
  String get aiConnectServerOffline => 'सर्भर अफलाइन';

  @override
  String get aiConnectCopyUrl => 'URL कपी गर्नुहोस्';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'आज $used / $limit कल ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'दैनिक 05:30 AM IST मा रिसेट हुन्छ';

  @override
  String get aiConnectShowOnceTitle =>
      'यो टोकन अहिले नै कपी गर्नुहोस् — यो फेरि देखाइने छैन';

  @override
  String get aiConnectShowOnceBody =>
      'तपाईंको सुरक्षाको लागि, Sell-Ox ले एकतर्फी SHA-256 ह्यास मात्र भण्डारण गर्छ।';

  @override
  String get aiConnectCopyToken => 'टोकन कपी गर्नुहोस्';

  @override
  String get aiConnectDismiss => 'बन्द गर्नुहोस्';

  @override
  String get aiConnectConfigSnippetsTitle =>
      '1-ट्याप क्लाइन्ट कन्फिग स्निपेटहरू';

  @override
  String get aiConnectCopyConfig => 'कन्फिग कपी गर्नुहोस्';

  @override
  String get aiConnectPatSectionTitle => 'व्यक्तिगत पहुँच टोकनहरू (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT बनाउनुहोस्';

  @override
  String get aiConnectNoTokensYet =>
      'अहिलेसम्म कुनै टोकन छैन। आफ्नो AI क्लाइन्ट जोड्न रिड-ओन्ली PAT बनाउनुहोस्।';

  @override
  String get aiConnectRevoke => 'रद्द गर्नुहोस्';

  @override
  String get aiConnectRevokeAllTitle => 'सबै AI पहुँच रद्द गर्नुहोस्';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'हरेक AI क्लाइन्टमा रहेका सबै सक्रिय PAT टोकनहरू तुरुन्तै अमान्य गर्नुहोस्।';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'सबै AI टोकनहरू रद्द गर्ने?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'जोडिएका हरेक AI क्लाइन्टले तुरुन्तै पहुँच गुमाउनेछन् (401 UNAUTHORIZED)।';

  @override
  String get aiConnectCancel => 'रद्द';

  @override
  String get aiConnectConfirm => 'पुष्टि गर्नुहोस्';

  @override
  String get aiConnectAuditTitle => 'MCP अडिट लग';

  @override
  String get aiConnectAuditEmpty =>
      'अहिलेसम्म कुनै AI टुल गतिविधि छैन — माथिको कन्फिग कपी गर्नुहोस् र आफ्नो AI लाई Sell-Ox बारे सोध्नुहोस्!';

  @override
  String get aiConnectLoadMore => 'थप लोड गर्नुहोस्';

  @override
  String get aiConnectCreatePatTitle => 'व्यक्तिगत पहुँच टोकन बनाउनुहोस्';

  @override
  String get aiConnectTokenLabel => 'टोकन लेबल';

  @override
  String get aiConnectTokenLabelHint => 'जस्तै: Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'स्कोपहरू (Phase 1 रिड-ओन्ली)';

  @override
  String get aiConnectPhase2Badge => 'Phase 2';

  @override
  String get aiConnectExpiryLabel => 'म्याद';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days दिन';
  }

  @override
  String get aiConnectAllTools => 'सबै';

  @override
  String get aiConnectNeverUsed => 'कहिल्यै प्रयोग नभएको';

  @override
  String get aiConnectRefresh => 'रिफ्रेस';

  @override
  String get aiConnectConnectedOauthTitle => 'जोडिएका OAuth 2.1 क्लाइन्टहरू';

  @override
  String get aiConnectScopeListingsReadLabel => 'लिस्टिङहरू पढ्नुहोस्';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'सार्वजनिक लिस्टिङहरू खोज्नुहोस्, ब्राउज गर्नुहोस्, तुलना गर्नुहोस् र जाँच गर्नुहोस्।';

  @override
  String get aiConnectScopeMarketReadLabel => 'बजार तथ्याङ्क पढ्नुहोस्';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'उचित मूल्य दायरा, स्थानीय मध्यमान र मूल्य प्रवृत्तिहरू।';

  @override
  String get aiConnectScopeAccountReadLabel => 'मेरो खाता पढ्नुहोस्';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'तपाईंका सेभ गरिएका वस्तु, अलर्ट र लिस्टिङ सारांश हेर्नुहोस्।';

  @override
  String get aiConnectScopeListingsWriteLabel => 'लिस्टिङहरू लेख्नुहोस्';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'लिस्टिङ ड्राफ्ट, अपडेट, प्रकाशित वा बिक्री भएको चिन्ह लगाउनुहोस् (HITL स्वीकृति)।';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'अलर्ट व्यवस्थापन गर्नुहोस्';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'सेभ गरिएका खोज र वाचलिस्ट वस्तुहरू बनाउनुहोस् वा रोक्नुहोस्।';

  @override
  String get aiConnectScopeOffersWriteLabel => 'प्रस्ताव पठाउनुहोस्';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'तपाईंको स्पष्ट स्वीकृतिपछि मात्र प्रस्तावहरू पेश गर्नुहोस्।';

  @override
  String get aiConnectStarterPlotsTitle => 'उत्तम मूल्यका प्लटहरू';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam को 5 km भित्र ₹60 लाख मुनिका उत्तम मूल्यका आवासीय प्लटहरू खोज्नुहोस् र प्रति cent मूल्य तुलना गर्नुहोस्।';

  @override
  String get aiConnectStarterScooterTitle => 'स्कुटर मूल्य जाँच';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram मा ₹55,000 मुनिका Honda Activa लिस्टिङहरू तुलना गर्नुहोस् र राम्रा डिलहरू देखाउनुहोस्।';

  @override
  String get aiConnectStarterLaptopTitle => 'नजिकका ल्यापटप डिलहरू';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom वा Kowdiar नजिक ₹45,000 मुनिका 16 GB RAM भएका प्रमाणित ल्यापटपहरूको सूची दिनुहोस्।';

  @override
  String get aiConnectOauthEmpty =>
      'अहिलेसम्म कुनै जोडिएको OAuth 2.1 क्लाइन्ट छैन।';

  @override
  String get aiConnectOauthDisconnect => 'विच्छेद गर्नुहोस्';

  @override
  String get aiConnectOauthWriteNotice =>
      'राइट स्कोपहरूका लागि तपाईंको स्पष्ट HITL स्वीकृति आवश्यक हुन्छ।';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'सधैं सोध्नुहोस् (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'हरेक राइट टुल कलले तपाईंको समीक्षाको लागि विचाराधीन HITL प्रस्ताव बनाउँछ।';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'कम जोखिमका कार्य अनुमति (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING र ASK_QUESTION स्वतः स्वीकृत हुन्छन्; उच्च प्रभावका राइटहरूमा अझै स्वीकृति आवश्यक पर्छ।';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'राइट अनुमति नदिनुहोस् (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'यो MCP क्लाइन्टबाट आउने सबै राइट/परिवर्तन टुल कलहरू रोक्छ (रिड-ओन्ली पहुँच)।';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName को लागि MCP स्वीकृति नीति';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP स्वीकृति नीति';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'चेतावनी (NEVER_ALLOW): $clientName बाट आउने सबै राइट र परिवर्तन टुल कलहरू HITL प्रस्ताव लाममा नराखी तुरुन्तै अस्वीकार गरिनेछन्।';
  }

  @override
  String get alertsTitle => 'सेभ गरिएका खोज र अलर्टहरू';

  @override
  String get alertsSettingsTooltip => 'अलर्ट प्राथमिकताहरू';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit मध्ये $used अलर्ट प्रयोग गरिएका';
  }

  @override
  String get alertsQuotaReached =>
      'अलर्ट सीमा पुग्यो — प्रयोग नभएको खोज हटाउनुहोस् वा अपग्रेड गर्नुहोस्';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km दायरा';
  }

  @override
  String get alertsPolygonBadge => 'कोरिएको क्षेत्र';

  @override
  String alertsNewMatches(int count) {
    return '$count नयाँ';
  }

  @override
  String get alertsPausedLabel => 'रोकिएको';

  @override
  String get alertsFrequencyInstant => 'तुरुन्तै';

  @override
  String get alertsFrequencyDaily => 'दैनिक';

  @override
  String get alertsFrequencyWeekly => 'साप्ताहिक';

  @override
  String get alertsFrequencyOff => 'बन्द';

  @override
  String get alertsFrequencyUnknown => 'अज्ञात';

  @override
  String get alertsFrequencyInstantDesc =>
      'मिल्ने विज्ञापन आउनासाथ सूचित गरिनेछ।';

  @override
  String get alertsFrequencyDailyDesc => 'हरेक दिन एक संक्षिप्त सारांश।';

  @override
  String get alertsFrequencyWeeklyDesc => 'हरेक हप्ता एक संक्षिप्त सारांश।';

  @override
  String get alertsFrequencyOffDesc => 'रोकिएको — कुनै सूचना पठाइने छैन।';

  @override
  String get alertsViewMatches => 'नतिजा हेर्नुहोस्';

  @override
  String get alertsShowOnMap => 'नक्सा';

  @override
  String get alertsRename => 'नाम बदल्नुहोस्';

  @override
  String get alertsRenameTitle => 'अलर्टको नाम बदल्नुहोस्';

  @override
  String get alertsNameFieldLabel => 'अलर्टको नाम';

  @override
  String get alertsDelete => 'हटाउनुहोस्';

  @override
  String get alertsDeleteTitle => 'सेभ गरिएको खोज हटाउने हो?';

  @override
  String get alertsDeleteMessage => 'यस खोजको लागि अलर्ट आउन बन्द हुनेछ।';

  @override
  String get alertsSave => 'सेभ गर्नुहोस्';

  @override
  String get alertsCancel => 'रद्द गर्नुहोस्';

  @override
  String get alertsEmptyTitle => 'कुनै सेभ गरिएको खोज अलर्ट छैन';

  @override
  String get alertsEmptySubtitle =>
      'तुरुन्त अलर्ट पाउन Explore वा Browse मा फिल्टर गरी सेभ खोजमा थिच्नुहोस्।';

  @override
  String get alertsExploreMap => 'नक्सा हेर्नुहोस्';

  @override
  String get alertsLoadError => 'सेभ गरिएका खोजहरू लोड गर्न सकिएन';

  @override
  String get alertsUpdateError => 'अलर्ट अपडेट गर्न सकिएन';

  @override
  String get alertsRetry => 'फेरि प्रयास गर्नुहोस्';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'बहुभुज क्षेत्र पूर्वावलोकन ($count बिन्दुहरू)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'क्षेत्र पूर्वावलोकन';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI सहायक';

  @override
  String get assistantComposerHint =>
      'लिस्टिङ, उचित मूल्य वा अफरबारे सोध्नुहोस्...';

  @override
  String get assistantSend => 'पठाउनुहोस्';

  @override
  String get assistantStop => 'रोक्नुहोस्';

  @override
  String get assistantAskAiTitle => 'AI लाई सोध्नुहोस्';

  @override
  String get assistantAskAiSubtitle =>
      'तपाईंको सक्रिय मोड, स्थान र भाषा बुझेर जवाफ दिन्छ।';

  @override
  String get assistantListingContextPrefix => 'लिस्टिङ:';

  @override
  String get assistantClearScope => 'हटाउनुहोस्';

  @override
  String get assistantApprovalRequired => 'स्वीकृति आवश्यक';

  @override
  String get assistantApprove => 'स्वीकृत गर्नुहोस्';

  @override
  String get assistantReject => 'अस्वीकृत गर्नुहोस्';

  @override
  String get assistantApproved => 'स्वीकृत भयो';

  @override
  String get assistantRejected => 'अस्वीकृत भयो';

  @override
  String get assistantToolRunning => 'चल्दैछ...';

  @override
  String get assistantToolDone => 'सम्पन्न';

  @override
  String get assistantToolFailed => 'असफल';

  @override
  String get assistantViewListing => 'हेर्नुहोस्';

  @override
  String get assistantRetry => 'पुनः प्रयास गर्नुहोस्';

  @override
  String get assistantStreaming => 'सोच्दैछ...';

  @override
  String get assistantSendOfferLabel => 'अफर पठाउनुहोस्';

  @override
  String get assistantAskSellerLabel => 'विक्रेतालाई प्रश्न सोध्नुहोस्';

  @override
  String get assistantDefaultFairDealsLabel => 'नजिकका उचित डिलहरू';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'मलाई अहिले नजिकैका उत्कृष्ट डिल लिस्टिङहरू देखाउनुहोस्।';

  @override
  String get assistantDefaultCompareLabel => 'शीर्ष विकल्प तुलना';

  @override
  String get assistantDefaultComparePrompt =>
      'मूल्य र उपयोगिताको आधारमा यस मोडका शीर्ष 3 लिस्टिङ तुलना गर्नुहोस्।';

  @override
  String get assistantDefaultDraftOfferLabel => 'अफर तयार पार्नुहोस्';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'मलाई मन परेको लिस्टिङको लागि उचित अफर तयार गर्न मद्दत गर्नुहोस्।';

  @override
  String get browseFilters => 'फिल्टरहरू';

  @override
  String get browseSort => 'क्रमबद्ध गर्नुहोस्';

  @override
  String get browseMapView => 'नक्सा';

  @override
  String get browseResetAll => 'सबै रिसेट गर्नुहोस्';

  @override
  String get browseAllCategories => 'सबै';

  @override
  String get browseGridTooltip => 'ग्रिड दृश्य';

  @override
  String get browseListTooltip => 'सूची दृश्य';

  @override
  String get browseEmptyTitle => 'यी फिल्टरहरूसँग मिल्ने नतिजा भेटिएन';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'अहिले $radiusKm km भित्र कुनै सूची भेटिएन।';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'अहिले $areaLabel मा कुनै सूची भेटिएन।';
  }

  @override
  String get browseAllIndiaLabel => 'सम्पूर्ण भारत';

  @override
  String get browseWidenRadius => 'क्षेत्र विस्तार गर्नुहोस्';

  @override
  String get browseClearFilters => 'फिल्टर हटाउनुहोस्';

  @override
  String get browseRetry => 'फेरि प्रयास गर्नुहोस्';

  @override
  String get browseRetryLoadMore => 'थप लोड गर्न फेरि प्रयास गर्नुहोस्';

  @override
  String get browseEndOfFeed => 'तपाईंले मिल्ने सबै सूचीहरू हेरिसक्नुभयो';

  @override
  String get browseOfflineBanner => 'अफलाइन — क्यास गरिएका सूचीहरू देखाइँदै';

  @override
  String get browseErrorLoading => 'अहिले सूचीहरू लोड गर्न सकिएन';

  @override
  String get browseSelectCategoryHint =>
      'गतिशील फिल्टरहरूको लागि उप-श्रेणी छान्नुहोस्';

  @override
  String browseResultsCount(int count) {
    return '$count नतिजा';
  }

  @override
  String get browseSortNewest => 'सबैभन्दा नयाँ';

  @override
  String get browseSortNearest => 'सबैभन्दा नजिकको';

  @override
  String get browseSortPriceAsc => 'मूल्य: कम देखि बढी';

  @override
  String get browseSortPriceDesc => 'मूल्य: बढी देखि कम';

  @override
  String get browseSortRelevance => 'सान्दर्भिकता';

  @override
  String get browseSortBestValue => 'उत्कृष्ट मूल्य';

  @override
  String get browseSortMostSaved => 'धेरै सेभ गरिएको';

  @override
  String get browseSortSubtitleBestValue =>
      'उचित मूल्य, दूरी र विश्वासको सन्तुलनमा आधारित';

  @override
  String get browseSortSubtitleNewest => 'भर्खरै पोस्ट गरिएका पहिले';

  @override
  String get browseSortSubtitleNearest => 'सबैभन्दा नजिकका सूचीहरू पहिले';

  @override
  String get browseSortSubtitlePriceAsc => 'सबैभन्दा कम मूल्य पहिले';

  @override
  String get browseSortSubtitlePriceDesc => 'सबैभन्दा बढी मूल्य पहिले';

  @override
  String get browseSortSubtitleRelevance => 'किशब्दसँग सबैभन्दा मिल्ने पहिले';

  @override
  String get browseSortSubtitleMostSaved => 'खरिदकर्ताहरूले धेरै सेभ गरेका';

  @override
  String get browseRailRecentlyViewed => 'हालसालै हेरिएका';

  @override
  String get browseRailBecauseYouSaved => 'तपाईंले सेभ गर्नुभएका आधारमा';

  @override
  String get browseReset => 'रिसेट';

  @override
  String get browseDistanceAndArea => 'दूरी र क्षेत्र';

  @override
  String get browseOffAnyArea => 'बन्द (कुनै पनि क्षेत्र)';

  @override
  String get browseListingType => 'सूचीको प्रकार';

  @override
  String get browseListingTypeSale => 'बिक्री';

  @override
  String get browseListingTypeRent => 'भाडामा';

  @override
  String get browseListingTypeFree => 'निःशुल्क';

  @override
  String get browseCondition => 'अवस्था';

  @override
  String get browseByCategory => 'श्रेणी अनुसार हेर्नुहोस्';

  @override
  String get browsePickSubCategoryHint =>
      'थप विशिष्ट फिल्टरहरूको लागि उप-श्रेणी छान्नुहोस्';

  @override
  String get browseApplyFilters => 'फिल्टर लागू गर्नुहोस्';

  @override
  String get browseDistance => 'दूरी';

  @override
  String compareTitleWithCount(int count) {
    return 'तुलना ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'मापदण्ड';

  @override
  String get compareDiffOnlyLabel => 'फरकहरू मात्र हाइलाइट गर्नुहोस्';

  @override
  String get compareCrossModeWarning =>
      'फरक मोडका वस्तुहरू तुलना गरिँदैछ — साझा मूल्य, दूरी र विश्वासका मापदण्डहरू देखाइएको छ।';

  @override
  String get compareMaxFourToast =>
      'एकैपटक अधिकतम 4 वस्तु मात्र तुलना गर्न सकिन्छ';

  @override
  String get compareCrossModeToast => 'फरक मोडबाट वस्तु थपियो';

  @override
  String get compareCopyAiPrompt => 'AI प्रम्प्ट कपी गर्नुहोस्';

  @override
  String get comparePromptCopied => 'Claude / ChatGPT का लागि प्रम्प्ट कपी भयो';

  @override
  String get compareClearTray => 'हटाउनुहोस्';

  @override
  String get compareEmptyTitle =>
      'सँगै राखेर तुलना गर्न 2 देखि 4 लिस्टिङ छान्नुहोस्';

  @override
  String get compareEmptySubtitle =>
      'यहाँ थप्न कुनै पनि लिस्टिङको तुलना आइकनमा ट्याप गर्नुहोस्।';

  @override
  String get compareBrowseListings => 'लिस्टिङ हेर्नुहोस्';

  @override
  String get compareRetry => 'पुनः प्रयास गर्नुहोस्';

  @override
  String get compareLoadError => 'तुलना तालिका लोड गर्न सकिएन';

  @override
  String get compareRowPrice => 'मूल्य';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'दूरी';

  @override
  String get compareRowCondition => 'अवस्था';

  @override
  String get compareRowLocality => 'क्षेत्र';

  @override
  String get compareRowSeller => 'विक्रेता';

  @override
  String get compareRowVerdict => 'उचित मूल्य';

  @override
  String get compareBestBadge => 'सर्वोत्तम';

  @override
  String get compareSoldBadge => 'बिक्री भयो';

  @override
  String get dealsTitle => 'सौदाहरू';

  @override
  String get dealsRoleAll => 'सबै';

  @override
  String get dealsRoleBuying => 'खरिद';

  @override
  String get dealsRoleSelling => 'बिक्री';

  @override
  String get dealsStatusOpen => 'खुला';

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
      other: '$count विचाराधीन AI स्वीकृतिहरू',
      one: '1 विचाराधीन AI स्वीकृति',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'समीक्षा';

  @override
  String get dealsEmptyAllTitle => 'अहिलेसम्म कुनै कुराकानी छैन';

  @override
  String get dealsEmptyAllSubtitle =>
      'किन्न वा बेच्न नजिकैको कुनै पनि सूचीबाट च्याट सुरु गर्नुहोस्।';

  @override
  String get dealsEmptyBuying => 'अहिलेसम्म कुनै खरिद च्याट छैन';

  @override
  String get dealsEmptySelling => 'अहिलेसम्म कुनै बिक्री च्याट छैन';

  @override
  String get dealsEmptyArchived => 'कुनै संग्रहित च्याट छैन';

  @override
  String get dealsExploreNearby => 'नजिकै खोज्नुहोस्';

  @override
  String get dealsArchivedToast => 'कुराकानी संग्रहित गरियो';

  @override
  String get dealsUndo => 'पूर्ववत';

  @override
  String get dealsArchive => 'च्याट संग्रह गर्नुहोस्';

  @override
  String get dealsBlockUser => 'प्रयोगकर्ता ब्लक गर्नुहोस्';

  @override
  String get dealsReport => 'रिपोर्ट गर्नुहोस्';

  @override
  String get dealsMarkSold => 'बिक्री भयो चिन्ह लगाउनुहोस्';

  @override
  String get dealsBlockedBanner =>
      'तपाईं अब यस कुराकानीमा सन्देश पठाउन सक्नुहुन्न।';

  @override
  String get dealsBlockConfirmTitle => 'यो प्रयोगकर्तालाई ब्लक गर्ने?';

  @override
  String get dealsReportSubmitted => 'रिपोर्ट पठाइयो। धन्यवाद।';

  @override
  String get dealsCancel => 'रद्द गर्नुहोस्';

  @override
  String get dealsConfirm => 'पुष्टि गर्नुहोस्';

  @override
  String get dealsSubmit => 'पेश गर्नुहोस्';

  @override
  String get dealsRetry => 'पुनः प्रयास गर्नुहोस्';

  @override
  String get dealsTapToRetry => 'पुनः प्रयास गर्न ट्याप गर्नुहोस्';

  @override
  String get dealsTypeMessageHint => 'सन्देश लेख्नुहोस्...';

  @override
  String get dealsTypingLabel => 'लेख्दै...';

  @override
  String get dealsPhotoLabel => 'फोटो';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox मा सुरक्षित रूपमा कुराकानी सुरु गर्नुहोस्';

  @override
  String get dealsScamWarningDefault =>
      'सुरक्षा चेतावनी: कहिल्यै अग्रिम भुक्तानी नगर्नुहोस् र OTP वा भुक्तानी QR साझा नगर्नुहोस्।';

  @override
  String get dealsLoadError => 'कुराकानीहरू लोड गर्न सकिएन';

  @override
  String get dealsReconnecting => 'लाइभ च्याट पुनः जोडिँदैछ...';

  @override
  String get dealsQuickReplySeller1 => 'हो, अझै उपलब्ध छ!';

  @override
  String get dealsQuickReplySeller2 => 'तपाईं कहिले निरीक्षण गर्न चाहनुहुन्छ?';

  @override
  String get dealsQuickReplySeller3 => 'थोरै मोलमोलाइ गर्न सकिन्छ';

  @override
  String get dealsQuickReplySeller4 => 'नजिकैको सार्वजनिक स्थानमा भेट्न सकिन्छ';

  @override
  String get dealsQuickReplyBuyer1 => 'के यो अझै उपलब्ध छ?';

  @override
  String get dealsQuickReplyBuyer2 => 'तपाईंको उत्तम मूल्य कति हो?';

  @override
  String get dealsQuickReplyBuyer3 => 'के हामी आज भेट्न सक्छौं?';

  @override
  String get dealsQuickReplyBuyer4 => 'के तपाईं थप फोटोहरू पठाउन सक्नुहुन्छ?';

  @override
  String get dealsAiApprovals => 'AI स्वीकृतिहरू';

  @override
  String get dealsFocusAddedToast => 'मुख्य फोकस सौदामा सारियो';

  @override
  String get dealsFocusRemovedToast => 'मुख्य फोकस सौदाबाट हटाइयो';

  @override
  String get dealsOutOfFocusAddedToast => 'फोकस बाहिरका सौदामा सारियो';

  @override
  String get dealsOutOfFocusRemovedToast => 'सबै कुराकानीमा पुनर्स्थापित गरियो';

  @override
  String get dealsAllConversations => 'सबै कुराकानीहरू';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'मुख्य फोकस सौदाहरू ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'मुख्य फोकस सौदाहरू · यहाँ पिन गर्न कुनै च्याटमा ☆ ट्याप गर्नुहोस्';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'फोकस बाहिरका सौदाहरू ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'मास्क गरिएको रिले कल ब्रिज तयार छ ($scheme: रिले)';
  }

  @override
  String get dealsOfferAmountLabel => 'प्रस्ताव रकम (INR)';

  @override
  String get dealsOfferNoteLabel => 'साटफेर वा पिकअप नोट (ऐच्छिक)';

  @override
  String get dealsNoSafeMeetSpots =>
      'यस स्थानका लागि अहिलेसम्म सुरक्षित भेट्ने ठाउँ फेला परेन।';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI मार्फत तपाईंको स्थान नजिकै सुरक्षित भेट्ने ठाउँ खोजिँदैछ...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'सूची क्षेत्र नजिकै सुझाव: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'तपाईं नजिकै सुझाव: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'भेटघाट नोटहरू (ऐच्छिक)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot भेट प्रस्ताव गर्नुहोस्';

  @override
  String get dealsIdVerified => 'पहिचान प्रमाणित';

  @override
  String get dealsVerifiedDealer => 'प्रमाणित डिलर';

  @override
  String get dealsPhoneVerified => 'फोन प्रमाणित';

  @override
  String get dealsMakeOffer => 'प्रस्ताव राख्नुहोस्';

  @override
  String get dealsScheduleVisit => 'भेट तय गर्नुहोस्';

  @override
  String get dealsStageToggle => 'सौदा चरण';

  @override
  String get dealsIcsCopied =>
      'क्यालेन्डर निमन्त्रणा (.ics) क्लिपबोर्डमा प्रतिलिपि गरियो';

  @override
  String get dealsSafetySummaryCopied =>
      'साझा गर्न सुरक्षा यात्रा सारांश प्रतिलिपि गरियो';

  @override
  String get dealsOfferAccepted => 'स्वीकृत';

  @override
  String get dealsOfferDeclined => 'अस्वीकृत';

  @override
  String get dealsOfferWithdrawn => 'फिर्ता लिइयो';

  @override
  String get dealsOfferExpired => 'म्याद सकियो';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours घण्टा $minutes मिनेटमा म्याद सकिन्छ';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes मिनेटमा म्याद सकिन्छ';
  }

  @override
  String get dealsScamBannerTitle =>
      'सुरक्षित रहनुहोस् — अग्रिम भुक्तानी नगर्नुहोस्';

  @override
  String get dealsScamBannerBody =>
      'कहिल्यै UPI अग्रिम नपठाउनुहोस्, पैसा प्राप्त गर्न भुक्तानी QR स्क्यान नगर्नुहोस्, वा OTP कोड साझा नगर्नुहोस्।';

  @override
  String get dealsSpotPoliceAid => 'प्रहरी सहायता चौकी';

  @override
  String get dealsSpotMetro => 'मेट्रो स्टेशन';

  @override
  String get dealsSpotMall => 'सपिङ मल';

  @override
  String get dealsSpotTechparkGate => 'टेकपार्क गेट';

  @override
  String get dealsSpotFuelStation => 'पेट्रोल पम्प';

  @override
  String get dealsSpotPublicLandmark => 'सार्वजनिक स्थल';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters मि';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km km';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox सुरक्षा यात्रा सारांश\n• वस्तु: $listingTitle\n• भेट्ने व्यक्ति: $counterpartyName\n• समय: $formattedIst\n• स्थान: $location$spotTag\n• स्थिति: $status\nसुरक्षा स्मरण: सार्वजनिक/CCTV क्षेत्रमा भेट्नुहोस्। कहिल्यै UPI अग्रिम भुक्तानी नगर्नुहोस् र OTP साझा नगर्नुहोस्।';
  }

  @override
  String get dealsTimelineInquiry => 'सोधपुछ';

  @override
  String get dealsTimelineNegotiating => 'मोलमोलाइ';

  @override
  String get dealsTimelineVisitScheduled => 'भेट तय भयो';

  @override
  String get dealsTimelineAgreed => 'सहमति भयो';

  @override
  String get dealsTimelineCompleted => 'सम्पन्न';

  @override
  String get dealsChatOnly => 'च्याट मात्र';

  @override
  String get dealsMaskedCall => 'मास्क कल';

  @override
  String get dealsCallsDisabledSemantics =>
      'कलहरू असक्षम छन् — च्याट मात्र मोड';

  @override
  String get dealsMaskedCallSemantics => 'गोपनीयता सुरक्षित मास्क कल गर्नुहोस्';

  @override
  String get dealsSafetyWarningLabel => 'सुरक्षा चेतावनी';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'सौदा प्रगति चरण: $stage';
  }

  @override
  String get dealsTimelineTitle => 'सौदा समयरेखा';

  @override
  String get dealsCancelled => 'रद्द गरियो';

  @override
  String get dealsOfferDraft => 'प्रस्ताव मस्यौदा';

  @override
  String get dealsOfferYours => 'तपाईंको प्रस्ताव';

  @override
  String get dealsOfferReceived => 'प्राप्त प्रस्ताव';

  @override
  String get dealsOfferSend => 'प्रस्ताव पठाउनुहोस्';

  @override
  String get dealsOfferAccept => 'स्वीकार';

  @override
  String get dealsOfferCounter => 'काउन्टर';

  @override
  String get dealsOfferDecline => 'अस्वीकार';

  @override
  String get dealsOfferWithdraw => 'फिर्ता लिनुहोस्';

  @override
  String get dealsVisitConfirmed => 'पुष्टि भयो';

  @override
  String get dealsVisitNoShow => 'अनुपस्थित';

  @override
  String get dealsVisitCompleted => 'सम्पन्न';

  @override
  String get dealsVisitRescheduled => 'पुनः तय गरियो';

  @override
  String get dealsVisitProposed => 'प्रस्तावित';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'चयनित SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'पुष्टि पछि वास्तविक ठेगाना देखिनेछ';

  @override
  String get dealsPrivacyHidden =>
      'भेट पुष्टि नभएसम्म वास्तविक ठेगाना गोप्य रहनेछ';

  @override
  String get dealsVisitScheduleLabel => 'भेट तालिका';

  @override
  String get dealsVisitScheduledTitle => 'निर्धारित भेट';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'कारण: $reason';
  }

  @override
  String get dealsVisitConfirm => 'भेट पुष्टि गर्नुहोस्';

  @override
  String get dealsVisitReschedule => 'पुनः तय गर्नुहोस्';

  @override
  String get dealsVisitAddToCalendar => 'क्यालेन्डरमा थप्नुहोस् (.ics)';

  @override
  String get dealsVisitShareSafety => 'सुरक्षा यात्रा साझा गर्नुहोस्';

  @override
  String get exploreListView => 'सूची दृश्य';

  @override
  String get exploreSearchThisArea => 'यो क्षेत्र खोज्नुहोस्';

  @override
  String get exploreMoreFilters => 'थप';

  @override
  String get exploreAllSubCategories => 'सबै';

  @override
  String get exploreMyLocation => 'मेरो स्थान';

  @override
  String get exploreRadiusTitle => 'खोज दूरी र क्षेत्र';

  @override
  String get exploreApplyRadius => 'लागू गर्नुहोस्';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'सम्पूर्ण भारत';

  @override
  String get exploreStateScopeLabel => 'राज्य';

  @override
  String get exploreSelectStateHint => 'राज्य छान्नुहोस्';

  @override
  String get exploreHideBannerTooltip => 'लुकाउनुहोस्';

  @override
  String get exploreSearchAllIndia => 'सम्पूर्ण भारत खोज्नुहोस्';

  @override
  String exploreWidenToKm(int km) {
    return '$km km सम्म फैलाउनुहोस्';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'अफलाइन — क्यास गरिएको क्षेत्र देखाइँदै';

  @override
  String get exploreEmptyTitle => 'अहिले यस क्षेत्रमा कुनै लिस्टिङ छैन';

  @override
  String get exploreClearFilters => 'फिल्टर हटाउनुहोस्';

  @override
  String exploreListingsInView(int count) {
    return 'दृश्यमा $count लिस्टिङ';
  }

  @override
  String get exploreExactPlotBoundary => 'प्लटको सटीक सीमा';

  @override
  String get exploreApproximatePrivacyRing => 'अनुमानित स्थान';

  @override
  String get exploreRetry => 'पुनः प्रयास';

  @override
  String get exploreErrorLoadingMap => 'अहिले नक्सा परिणाम अपडेट गर्न सकिएन';

  @override
  String get exploreTechnoparkFallbackHint => 'Technopark क्षेत्र देखाइँदै';

  @override
  String get explorePriceVerdictGood => 'राम्रो मूल्य';

  @override
  String get explorePriceVerdictFair => 'उचित मूल्य';

  @override
  String get explorePriceVerdictHigh => 'महँगो मूल्य';

  @override
  String get explorePriceVerdictUnknown => 'अनुमान छैन';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'आफ्नो स्थानमा केन्द्रित गर्न डिभाइसको लोकेसन (GPS) अन गर्नुहोस्।';

  @override
  String get exploreGpsPermissionBlocked =>
      'तपाईं नजिकका लिस्टिङ देखाउन लोकेसन अनुमति दिनुहोस्।';

  @override
  String get exploreGpsAcquireFailed => 'अहिले GPS स्थान प्राप्त गर्न सकिएन।';

  @override
  String get exploreSettings => 'सेटिङहरू';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'यस स्थानका लागि अहिलेसम्म SafeMeetSpot फेला पार्न सकिएन।';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI सँग तपाईंको स्थान नजिक SafeMeetSpot खोजिँदै...';

  @override
  String get exploreLassoAreaApplied => 'खोजमा कस्टम पोलिगन क्षेत्र लागू भयो';

  @override
  String get exploreClusterFree => 'निःशुल्क';

  @override
  String get exploreDistance => 'दूरी';

  @override
  String get exploreHeatmap => 'हिटम्याप';

  @override
  String get exploreDrawArea => 'क्षेत्र कोर्नुहोस्';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI सोध्नुहोस्';

  @override
  String get exploreZoomToPlot => 'प्लटमा जुम';

  @override
  String get exploreZoomToAd => 'विज्ञापनमा जुम';

  @override
  String get exploreZoomBack => 'पछाडि जुम';

  @override
  String get exploreZoomInBannerTitle =>
      'यस फराकिलो क्षेत्रमा धेरै विज्ञापन छन्';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount मध्ये $shownCount लिस्टिङ देखाइँदै। सबै विज्ञापन सटीक रूपमा हेर्न जुम इन गर्नुहोस्।';
  }

  @override
  String get exploreDismiss => 'बन्द गर्नुहोस्';

  @override
  String get exploreZoomIn => 'जुम इन';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'सबै हेर्नुहोस् ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'मूल्य हिटम्याप';

  @override
  String get exploreHeatmapLow => 'कम';

  @override
  String get exploreHeatmapHigh => 'उच्च';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'गोपनीयताका लागि $suppressedCount क्षेत्र लुकाइएका (< $threshold तुलना)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return '$threshold+ तुलना भएका सेलहरूका लागि मात्र देखाइन्छ';
  }

  @override
  String get exploreHeatmapHideOverlay => 'ओभरले लुकाउनुहोस्';

  @override
  String get exploreHeatmapShowOverlay => 'ओभरले देखाउनुहोस्';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'क्षेत्र छानियो ($count बिन्दु)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'नक्सामा क्षेत्र कोर्नुहोस् ($count बिन्दु)';
  }

  @override
  String get exploreLassoUndo => 'अनडु';

  @override
  String get exploreLassoCloseShape => 'आकार बन्द गर्नुहोस्';

  @override
  String get exploreLassoClear => 'सफा गर्नुहोस्';

  @override
  String get exploreLassoSaveArea => 'यो क्षेत्र सेभ गर्नुहोस्';

  @override
  String get exploreSafeMeetSpotSemantics => 'SafeMeetSpot छान्नुहोस्';

  @override
  String get exploreSafeMeetSpotHeader => 'तपाईं नजिकका SafeMeetSpot हरू';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV वा सुरक्षा भएको राम्रो उज्यालो सार्वजनिक स्थान छान्नुहोस्।';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'यो फिल्टरसँग मिल्ने कुनै SafeMeetSpot छैन।';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'बन्द (नक्सा क्षेत्र)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox मा खिचिएको';

  @override
  String get listingNegotiable => 'मोलमोलाई हुने';

  @override
  String get listingOpenToExchange => 'साटासाट गर्न सकिने';

  @override
  String get listingSoldBanner =>
      'यो वस्तु बिक्री भइसकेको छ। तल मिल्दोजुल्दो सूचीहरू हेर्नुहोस्।';

  @override
  String get listingReservedBanner => 'यो सूची हाल सुरक्षित (रिजर्भ) छ।';

  @override
  String get listingUnavailableTitle => 'यो सूची अब उपलब्ध छैन';

  @override
  String get listingBrowseNearby => 'नजिकै खोज्नुहोस्';

  @override
  String get listingRetry => 'फेरि प्रयास गर्नुहोस्';

  @override
  String get listingApproxLocationCaption =>
      'अनुमानित क्षेत्र — विक्रेताको सुरक्षाका लागि सटीक ठेगाना लुकाइएको छ';

  @override
  String get listingPlotBoundaryCaption => 'जग्गाको सिमाना रेखा';

  @override
  String get listingSpecificationsTitle => 'विवरणहरू';

  @override
  String get listingDescriptionTitle => 'विस्तृत विवरण';

  @override
  String get listingSimilarListingsTitle => 'मिल्दोजुल्दो सूचीहरू';

  @override
  String get listingSellerCardTitle => 'विक्रेता';

  @override
  String get listingViewProfile => 'प्रोफाइल हेर्नुहोस्';

  @override
  String get listingChatWithSeller => 'विक्रेतासँग च्याट गर्नुहोस्';

  @override
  String get listingSave => 'सेभ गर्नुहोस्';

  @override
  String get listingSaved => 'सेभ भयो';

  @override
  String get listingReport => 'रिपोर्ट गर्नुहोस्';

  @override
  String get listingReportSubmitted => 'रिपोर्ट पठाइयो। धन्यवाद।';

  @override
  String get listingCancel => 'रद्द गर्नुहोस्';

  @override
  String get listingSubmit => 'पेश गर्नुहोस्';

  @override
  String get listingDetailsOptional => 'थप विवरण (ऐच्छिक)';

  @override
  String get listingAreaConverterTitle => 'क्षेत्रफल र एकाइ दर';

  @override
  String get listingEmiEstimatorTitle => 'अनुमानित EMI क्याल्कुलेटर';

  @override
  String get listingEmiMonthlyLabel => 'मासिक EMI';

  @override
  String get listingDownPaymentLabel => 'डाउन पेमेन्ट';

  @override
  String get listingInterestRateLabel => 'ब्याजदर';

  @override
  String get listingTenureLabel => 'अवधि';

  @override
  String get listingGadgetCalloutsTitle => 'मुख्य विशेषताहरू';

  @override
  String get listingBatteryHealth => 'ब्याट्री स्वास्थ्य';

  @override
  String get listingBillAvailable => 'मूल बिल';

  @override
  String get listingBoxAvailable => 'मूल बक्स';

  @override
  String get listingWarrantyLabel => 'वारेन्टी';

  @override
  String get listingPickupSizeLabel => 'पिकअप आकार';

  @override
  String get listingReasonScam => 'ठगी / धोखाधडी';

  @override
  String get listingReasonMisleading => 'भ्रामक विवरण';

  @override
  String get listingReasonOffensive => 'आपत्तिजनक सामग्री';

  @override
  String get listingReasonOther => 'अन्य';

  @override
  String get listingAskQuestionTitle => 'सार्वजनिक प्रश्न सोध्नुहोस्';

  @override
  String get listingAskQuestionHint =>
      'जस्तै: के मूल बिल वा सर्भिस इतिहास उपलब्ध छ?';

  @override
  String get listingPostQuestion => 'प्रश्न पोस्ट गर्नुहोस्';

  @override
  String get listingYou => 'तपाईं';

  @override
  String get listingReasonProhibitedItem => 'निषेधित वस्तु';

  @override
  String get listingReasonWrongCategory => 'गलत श्रेणी';

  @override
  String get listingReasonDuplicate => 'दोहोरिएको विज्ञापन';

  @override
  String get listingReasonAlreadySold => 'पहिले नै बिक्री भइसकेको';

  @override
  String get listingReportSheetSubtitle =>
      'कारण छान्नुहोस्। रिपोर्ट गरिएका विज्ञापनहरू तपाईंको फिडबाट तुरुन्तै लुकाइनेछन्।';

  @override
  String get listingReportSubmitError =>
      'अहिले रिपोर्ट पेश गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।';

  @override
  String get listingReportSubmittedTitle => 'रिपोर्ट पेश गरियो';

  @override
  String get listingReportSubmittedHiddenBody =>
      'रिपोर्ट पेश गरियो — यो विज्ञापन तपाईंको फिडबाट लुकाइएको छ।';

  @override
  String get listingReportQuarantinedBody =>
      'सुरक्षा समीक्षाका लागि यो विज्ञापन अस्थायी रूपमा स्थगित गरिएको छ।';

  @override
  String get listingBlockSellerError => 'अहिले विक्रेतालाई ब्लक गर्न सकिएन।';

  @override
  String get listingBlockSeller => 'विक्रेतालाई ब्लक गर्नुहोस्';

  @override
  String get listingDone => 'सम्पन्न';

  @override
  String get listingSellerBlockedSnackbar =>
      'विक्रेतालाई ब्लक गरियो। अब तपाईंले उनका विज्ञापनहरू देख्नुहुने छैन।';

  @override
  String get listingFallbackBandExplanation =>
      'नजिकैका मिल्दोजुल्दो सूचीहरूका आधारमा अनुमानित।';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'कुल मूल्य: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'कुल मूल्य: $qty का लागि $exactTotal';
  }

  @override
  String get listingAskAi => 'AI लाई सोध्नुहोस्';

  @override
  String listingSellerSoldCount(int count) {
    return '$count बिक्री भयो';
  }

  @override
  String get listingPhoneVerified => 'फोन प्रमाणित';

  @override
  String get listingEmailVerified => 'इमेल प्रमाणित';

  @override
  String get listingIdVerified => 'परिचयपत्र प्रमाणित';

  @override
  String get listingVerifiedDealer => 'प्रमाणित डिलर';

  @override
  String get listingVerified => 'प्रमाणित';

  @override
  String get listingFairPriceWhy => 'किन?';

  @override
  String get listingFairPriceWhyTitle => 'यो मूल्य कसरी अनुमान गरिन्छ';

  @override
  String listingFairPriceComparables(int count) {
    return '$count मिल्दोजुल्दो सूची';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km दायरा';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'पछिल्ला $days दिन';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'मध्यमान: $median';
  }

  @override
  String get listingGotIt => 'बुझें';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'मूल्य इतिहास ($count)';
  }

  @override
  String get listingPriceEventListed => 'सूचीकृत';

  @override
  String get listingPriceEventDropped => 'मूल्य घट्यो';

  @override
  String get listingPriceEventRaised => 'मूल्य बढ्यो';

  @override
  String get listingPriceEventRelisted => 'पुनः सूचीकृत';

  @override
  String get listingPriceEventStatusUpdated => 'स्थिति अद्यावधिक भयो';

  @override
  String listingQaTitle(int count) {
    return 'सार्वजनिक प्रश्नोत्तर ($count)';
  }

  @override
  String get listingQaEmpty =>
      'अहिलेसम्म कुनै प्रश्न छैन। विक्रेतालाई सार्वजनिक प्रश्न सोध्नुहोस्।';

  @override
  String get listingQaOwnerBadge => 'मालिक';

  @override
  String get listingQaAskButton => 'प्रश्न सोध्नुहोस्';

  @override
  String get listingInspectedBadge => 'निरीक्षण गरिएको';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score जाँचबुझ उत्तीर्ण';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'साझेदार: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'निरीक्षण रिपोर्ट हेर्नुहोस्';

  @override
  String get meHubTitle => 'म';

  @override
  String get meGuestTitle => 'Sell-Ox मा स्वागत छ';

  @override
  String get meGuestSubtitle =>
      'विज्ञापन पोस्ट गर्न, मूल्य घटबढ ट्र्याक गर्न र सुरक्षित रूपमा च्याट गर्न साइन इन गर्नुहोस्।';

  @override
  String get meSignInCta => 'साइन इन / खाता खोल्नुहोस्';

  @override
  String get meEditProfile => 'सम्पादन';

  @override
  String get meEditProfileTitle => 'प्रोफाइल सम्पादन';

  @override
  String get meDisplayNameLabel => 'प्रदर्शन नाम';

  @override
  String get meSave => 'सेभ गर्नुहोस्';

  @override
  String get meCancel => 'रद्द गर्नुहोस्';

  @override
  String get meViewPublicProfile => 'खरिदकर्ताले देख्ने जस्तो हेर्नुहोस्';

  @override
  String get mePhoneVerified => 'फोन';

  @override
  String get meEmailVerified => 'इमेल';

  @override
  String get meIdVerified => 'पहिचान प्रमाणित';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge =>
      'विज्ञापन प्रकाशित गर्न मोबाइल नम्बर प्रमाणित गर्नुहोस्';

  @override
  String get meStatActive => 'सक्रिय';

  @override
  String get meStatSold => 'बिक्री भएको';

  @override
  String get meStatRating => 'रेटिङ';

  @override
  String get meStatAvgReply => 'औसत जवाफ';

  @override
  String get meStatViews => 'हेराइ';

  @override
  String get meStatChats => 'च्याट';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit मध्ये $used सक्रिय विज्ञापन प्रयोग भयो';
  }

  @override
  String get meQuotaFull =>
      'सक्रिय सीमा पुग्यो — वस्तु बिक्री भयो भनी चिन्ह लगाउनुहोस् वा अपग्रेड गर्नुहोस्';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP अनलाइन · $pats PATs · आज $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude वा Gemini जोड्न ट्याप गर्नुहोस्';

  @override
  String mePendingActions(int count) {
    return '$count स्वीकृतिको प्रतीक्षामा';
  }

  @override
  String get meTileListings => 'मेरा विज्ञापनहरू';

  @override
  String get meTileReferrals => 'रेफर र निःशुल्क बुस्ट';

  @override
  String get meTileSaved => 'सेभ गरिएका';

  @override
  String get meTileAlerts => 'अलर्टहरू';

  @override
  String get meTileAi => 'तपाईंको AI जोड्नुहोस्';

  @override
  String get meTileVerification => 'प्रमाणीकरण';

  @override
  String get meTileNotifications => 'सूचनाहरू';

  @override
  String get meTileSettings => 'सेटिङ्स';

  @override
  String get meTileAssistant => 'AI सहायक';

  @override
  String get meTileAgentApprovals => 'एजेन्ट कार्य स्वीकृतिहरू';

  @override
  String get meReferralBannerTitle =>
      'रेफर गर्नुहोस् र निःशुल्क विज्ञापन बुस्ट पाउनुहोस्';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'मासिक सीमा: $monthlyLimit विज्ञापन (+5 प्रति साथी) · $boostCredits निःशुल्क 5-दिने बुस्ट';
  }

  @override
  String get meMyListingsTitle => 'मेरा विज्ञापनहरू';

  @override
  String get meNewListing => 'नयाँ विज्ञापन';

  @override
  String get meRetry => 'पुनः प्रयास गर्नुहोस्';

  @override
  String get meLoadError => 'विज्ञापनहरू लोड गर्न सकिएन';

  @override
  String get meActionFailed => 'कार्य असफल भयो। कृपया पुनः प्रयास गर्नुहोस्।';

  @override
  String get meStatusActive => 'सक्रिय';

  @override
  String get meStatusDraft => 'ड्राफ्ट';

  @override
  String get meStatusPendingReview => 'समीक्षाको प्रतीक्षामा';

  @override
  String get meStatusPaused => 'रोकिएको';

  @override
  String get meStatusReserved => 'आरक्षित';

  @override
  String get meStatusSold => 'बिक्री भएको';

  @override
  String get meStatusExpired => 'म्याद सकिएको';

  @override
  String get meStatusRemoved => 'हटाइएको';

  @override
  String get meStatusRejected => 'अस्वीकृत';

  @override
  String get meStatusUnknown => 'अज्ञात';

  @override
  String get meEmptyActive => 'अहिले कुनै सक्रिय विज्ञापन छैन';

  @override
  String get meEmptyDraft => 'कुनै ड्राफ्ट सेभ गरिएको छैन';

  @override
  String get meEmptyPendingReview => 'समीक्षामा केही छैन';

  @override
  String get meEmptyPaused => 'कुनै रोकिएको विज्ञापन छैन';

  @override
  String get meEmptyReserved => 'कुनै आरक्षित विज्ञापन छैन';

  @override
  String get meEmptySold =>
      'तपाईंले बिक्री भयो चिन्ह लगाउनुभएका वस्तुहरू यहाँ देखिन्छन्';

  @override
  String get meEmptyExpired => 'कुनै म्याद सकिएको विज्ञापन छैन';

  @override
  String get meEmptyDefault => 'कुनै विज्ञापन भेटिएन';

  @override
  String meExpiresInDays(int days) {
    return '$days दिनमा म्याद सकिन्छ';
  }

  @override
  String get meActionEdit => 'सम्पादन';

  @override
  String get meActionPublish => 'प्रकाशित गर्नुहोस्';

  @override
  String get meActionPause => 'रोक्नुहोस्';

  @override
  String get meActionResume => 'पुनः सुरु गर्नुहोस्';

  @override
  String get meActionReserve => 'आरक्षित गर्नुहोस्';

  @override
  String get meActionMarkSold => 'बिक्री भयो चिन्ह लगाउनुहोस्';

  @override
  String get meActionRenew => 'नवीकरण गर्नुहोस्';

  @override
  String get meActionRelist => 'पुनः सूचीबद्ध गर्नुहोस्';

  @override
  String get meActionReleaseReservation => 'आरक्षण हटाउनुहोस्';

  @override
  String get meActionDuplicate => 'प्रतिलिपि बनाउनुहोस्';

  @override
  String get meActionDelete => 'मेटाउनुहोस्';

  @override
  String get meActionBoost => 'बुस्ट';

  @override
  String get meMarkSoldTitle => 'विज्ञापन बिक्री भयो चिन्ह लगाउनुहोस्';

  @override
  String get meSoldOutsideOption => 'Sell-Ox बाहिर बिक्री भयो';

  @override
  String get meSoldPriceLabel => 'बिक्री मूल्य (₹, ऐच्छिक)';

  @override
  String get meConfirmMarkSold => 'बिक्री पुष्टि गर्नुहोस्';

  @override
  String get meDeleteTitle => 'यो विज्ञापन मेटाउने?';

  @override
  String get meDeleteMessage => 'यो विज्ञापन खोज र नक्साबाट हटाइनेछ।';

  @override
  String get meBatchDraftsButton => 'ब्याच ड्राफ्टहरू';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title को लागि $days-दिने निःशुल्क रेफरल बुस्ट सक्रिय भयो!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'सशुल्क बुस्ट चेकआउट छिट्टै आउँदैछ — निःशुल्क बुस्ट पाउन साथीहरूलाई निम्तो दिनुहोस्।';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count डिलर ड्राफ्टहरू सिर्जना गरिए';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'रेफरल कोड $code कपी गरियो!';
  }

  @override
  String get meReferralCodeInvalid =>
      'मान्य रेफरल कोड प्रविष्ट गर्नुहोस् (जस्तै: SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'रेफरल कोड सफलतापूर्वक लागू भयो!';

  @override
  String get meReferralCodeApplyError => 'रेफरल कोड लागू गर्न सकिएन।';

  @override
  String get meReferralLoadError => 'रेफरल पुरस्कारहरू लोड गर्न सकिएन';

  @override
  String get meReferralMilestonesTitle => '3-चरणीय पुरस्कार माइलस्टोनहरू';

  @override
  String get meReferralRecentTitle => 'हालका रेफरलहरू';

  @override
  String get meReferralHeroTitle =>
      'साथीहरूलाई निम्तो दिनुहोस् र निःशुल्क बुस्ट पाउनुहोस्';

  @override
  String get meReferralHeroSubtitle =>
      'जब तपाईंका साथीहरू Sell-Ox मा सामेल भई आफ्नो फोन प्रमाणित गर्छन्, तपाईंले प्रत्येक साथीबाट +5 विज्ञापन/महिना (अधिकतम 255 सम्म) र प्रत्येक तेस्रो साथीमा 3 निःशुल्क 5-दिने बुस्ट पाउनुहुन्छ!';

  @override
  String get meReferralYourCodeLabel => 'तपाईंको रेफरल कोड';

  @override
  String get meReferralCopyCode => 'कोड कपी गर्नुहोस्';

  @override
  String get meReferralShareInviteLink => 'निमन्त्रणा लिङ्क सेयर गर्नुहोस्';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp मार्फत सेयर गर्नुहोस्';

  @override
  String get meReferralLiveRewardsTitle => 'तपाईंका लाइभ पुरस्कारहरू';

  @override
  String get meReferralMonthlyAdLimitLabel => 'मासिक विज्ञापन सीमा';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / महिना';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '+$bonus/महिना बोनस $expiry सम्म सक्रिय';
  }

  @override
  String get meReferralBaseLimitSubtitle =>
      '5 विज्ञापन / महिना + प्रत्येक साथी 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'निःशुल्क $days-दिने बुस्ट क्रेडिटहरू';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count उपलब्ध';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return 'कुल $total अनलक मध्ये';
  }

  @override
  String get meReferralVerifiedLabel => 'प्रमाणित रेफरलहरू';

  @override
  String meReferralJoinedCount(int count) {
    return '$count सामेल भए';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count फोन प्रमाणीकरणको प्रतीक्षामा';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'फोन प्रमाणित साथीहरू';

  @override
  String get meReferralClaimTitle => 'साथीको रेफरल कोड दाबी गर्नुहोस्';

  @override
  String get meReferralClaimSubtitle =>
      'साथीले पठाउनुभएको SX-XXXXXX निमन्त्रणा कोड प्रविष्ट गर्नुहोस्।';

  @override
  String get meReferralCodeFieldLabel => 'रेफरल कोड';

  @override
  String get meReferralApplyCode => 'कोड लागू गर्नुहोस्';

  @override
  String meReferralReferredWith(String code) {
    return 'यस कोडबाट रेफर गरियो: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'अनलक भयो ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'प्रगतिमा ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'लक गरिएको';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'चरण $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry सम्म सक्रिय';
  }

  @override
  String get meReferralStatusVerified => 'प्रमाणित';

  @override
  String get meReferralStatusPendingPhone => 'फोन प्रतीक्षामा';

  @override
  String get meBoostPlan3d => '3-दिने बुस्ट';

  @override
  String get meBoostPlan7d => '7-दिने बुस्ट';

  @override
  String get meBoostPlanTop7d => 'शीर्ष स्थान (7 दिन)';

  @override
  String get meComingSoon => 'छिट्टै आउँदैछ';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'प्रचारित विज्ञापनहरू प्रति पृष्ठ <= $maxPerPage मा सीमित छन्।';
  }

  @override
  String get mePromoted => 'प्रचारित';

  @override
  String get meBoostListing => 'विज्ञापन बुस्ट गर्नुहोस्';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'सशुल्क बुस्ट चेकआउट · छिट्टै आउँदैछ';

  @override
  String mePriceDropTitle(String amount) {
    return 'थप खरिदकर्तामा पुग्न मूल्य $amount ले घटाउनुहोस्';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'सुझाव: $suggested • $watchers नियाल्नेहरूलाई सूचना पठाइन्छ।';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'सुझाव गरिएको मूल्य: $suggested';
  }

  @override
  String get mePriceDropApply => 'मूल्य घटाउनु लागू गर्नुहोस्';

  @override
  String get mePriceDropDismiss => 'खारेज गर्नुहोस्';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-दिने निःशुल्क रेफरल बुस्ट';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'साथीहरूलाई रेफर गरी 5 निःशुल्क 5-दिने विज्ञापन बुस्ट अनलक गर्नुहोस्!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'निःशुल्क · 1 बुस्ट क्रेडिट प्रयोग हुन्छ · $available बाँकी';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'तपाईंको विज्ञापनले $days पूरा दिनको लागि सुनौलो प्रचारित ब्याज र ब्राउज तथा खोजमा शीर्ष स्थान पाउनेछ।';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-दिने निःशुल्क बुस्ट सक्रिय गर्नुहोस्';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'शीर्ष स्थानीय दृश्यता सहित 5 निःशुल्क 5-दिने प्रचारित बुस्ट अनलक गर्न 3 प्रमाणित साथीहरूलाई रेफर गर्नुहोस्।';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 साथी रेफर भए';
  }

  @override
  String get meReferralBoostShareNow => 'अहिले निमन्त्रणा लिङ्क सेयर गर्नुहोस्';

  @override
  String get meReferralBoostViewMilestones => 'रेफरल माइलस्टोनहरू हेर्नुहोस्';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'सशुल्क बुस्ट योजनाहरू (3-दिन / 7-दिन / शीर्ष स्थान)';

  @override
  String get meBatchQueueSemantics => 'डिलर ब्याच ड्राफ्ट समीक्षा सूची';

  @override
  String get meBatchQueueTitle => 'ब्याच ड्राफ्ट सूची';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'ब्याच आयात प्रति पटक <= $max ड्राफ्टमा सीमित छ ($total लोड भए)। जारी राख्न $excess हटाउनुहोस्।';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count छानियो';
  }

  @override
  String get meBatchQueueClearSelection => 'छनोट हटाउनुहोस्';

  @override
  String get meBatchQueueSelectAll => 'सबै मान्य छान्नुहोस्';

  @override
  String meBatchQueueMore(int count) {
    return 'सूचीमा थप +$count ड्राफ्टहरू';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count ड्राफ्टहरू सिर्जना गर्नुहोस्';
  }

  @override
  String get meFunnelWindow7d => '7 दिन';

  @override
  String get meFunnelWindow30d => '30 दिन';

  @override
  String get meFunnelWindow90d => '90 दिन';

  @override
  String get meFunnelStageViews => 'हेराइ';

  @override
  String get meFunnelStageSaves => 'सेभ';

  @override
  String get meFunnelStageChats => 'च्याट';

  @override
  String get meFunnelStageOffers => 'अफर';

  @override
  String get meFunnelStageDeals => 'सम्झौता';

  @override
  String get meFunnelSemantics => 'विक्रेता फनेल विश्लेषण';

  @override
  String get meFunnelTitle => 'विक्रेता फनेल';

  @override
  String get notifTitle => 'सूचनाहरू';

  @override
  String get notifMarkAllRead => 'सबै पढेको मान्नुहोस्';

  @override
  String get notifFilterAll => 'सबै';

  @override
  String get notifFilterUnread => 'नपढेका मात्र';

  @override
  String get notifEmptyTitle => 'तपाईंले सबै सूचना हेरिसक्नुभयो!';

  @override
  String get notifEmptySubtitle =>
      'सुरक्षित खोज, अफर र च्याटका अलर्टहरू यहाँ देखिनेछन्।';

  @override
  String get notifLoadError => 'सूचनाहरू रिफ्रेस गर्न सकिएन';

  @override
  String get notifMarkAllError => 'सूचनाहरू पढेको भनी चिन्ह लगाउन सकिएन';

  @override
  String get notifRetry => 'पुनः प्रयास गर्नुहोस्';

  @override
  String get notifActionOpenChat => 'च्याट खोल्नुहोस्';

  @override
  String get notifActionViewOffer => 'अफर हेर्नुहोस्';

  @override
  String get notifActionViewVisit => 'भेट हेर्नुहोस्';

  @override
  String get notifActionReviewAction => 'कार्य समीक्षा गर्नुहोस्';

  @override
  String get notifActionViewListing => 'लिस्टिङ हेर्नुहोस्';

  @override
  String get notifActionViewAlerts => 'अलर्टहरू हेर्नुहोस्';

  @override
  String get notifActionViewReview => 'समीक्षा हेर्नुहोस्';

  @override
  String get notifActionSecuritySettings => 'सुरक्षा सेटिङहरू';

  @override
  String get notifActionViewDetails => 'विवरण हेर्नुहोस्';

  @override
  String savedTitle(int count) {
    return 'सुरक्षित ($count)';
  }

  @override
  String get savedCompareToggle => 'तुलना';

  @override
  String get savedAlertsTooltip => 'अलर्टहरू';

  @override
  String get savedToggleLayoutTooltip => 'लेआउट बदल्नुहोस्';

  @override
  String get savedCompareBanner =>
      'सँगै राखेर तुलना गर्न 2–4 लिस्टिङ छान्नुहोस्';

  @override
  String savedCompareCta(int count) {
    return 'तुलना ($count)';
  }

  @override
  String get savedCompareMaxToast => 'अधिकतम 4 लिस्टिङ तुलना गर्न सकिन्छ';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'सुरक्षित गरेदेखि -$formattedDrop घट्यो (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'पहिले $formatted';
  }

  @override
  String get savedStatusSold => 'बिक्री भयो';

  @override
  String get savedStatusExpired => 'म्याद सकियो';

  @override
  String get savedStatusRemoved => 'हटाइयो';

  @override
  String get savedFindSimilar => 'यस्तै खोज्नुहोस्';

  @override
  String get savedRemove => 'हटाउनुहोस्';

  @override
  String get savedRemovedToast => 'सुरक्षित सूचीबाट हटाइयो';

  @override
  String get savedUndo => 'पूर्ववत् गर्नुहोस्';

  @override
  String get savedUnwatchError => 'सुरक्षित वस्तु अद्यावधिक गर्न सकिएन';

  @override
  String get savedEmptyTitle => 'अहिलेसम्म कुनै सुरक्षित वस्तु छैन';

  @override
  String get savedEmptySubtitle =>
      'मूल्य घटेको ट्र्याक गर्न कुनै पनि लिस्टिङको हार्टमा ट्याप गर्नुहोस्।';

  @override
  String get savedExploreNearby => 'नजिकै खोज्नुहोस्';

  @override
  String get savedLoadError => 'सुरक्षित वस्तुहरू लोड गर्न सकिएन';

  @override
  String get savedRetry => 'पुनः प्रयास गर्नुहोस्';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'मूल्य $original बाट $amount ($pct%) ले घट्यो';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'अनुकूल क्षेत्र ($count बिन्दु)';
  }

  @override
  String get savedCustomArea => 'अनुकूल क्षेत्र';

  @override
  String get searchHint =>
      '\"बेङ्गलुरुमा 45k मुनिका iPhone 14\" प्रयास गर्नुहोस्';

  @override
  String get searchRecentSearches => 'हालैका खोजहरू';

  @override
  String get searchClearAll => 'सबै हटाउनुहोस्';

  @override
  String get searchNearbyLocalities => 'नजिकका क्षेत्रहरू';

  @override
  String get searchTryExamples => 'Manglish र मलयालम प्रयास गर्नुहोस्';

  @override
  String get searchViewOnMap => 'नक्सामा हेर्नुहोस्';

  @override
  String get searchOpenInBrowse => 'ब्राउजमा खोल्नुहोस्';

  @override
  String get searchParsedFiltersLabel => 'बुझिएका फिल्टरहरू';

  @override
  String get searchParseFallbackNotice =>
      'स्मार्ट बुझाइ उपलब्ध छैन — मुख्य शब्दका नतिजाहरू देखाइँदै छ';

  @override
  String get searchEditPriceTitle => 'अधिकतम मूल्य सम्पादन';

  @override
  String get searchApply => 'लागू गर्नुहोस्';

  @override
  String get searchRemoveLimit => 'सीमा हटाउनुहोस्';

  @override
  String get searchCancel => 'रद्द गर्नुहोस्';

  @override
  String get searchNoResultsTitle => 'मिल्ने विज्ञापनहरू भेटिएनन्';

  @override
  String get searchNoResultsSubtitle =>
      'एउटा फिल्टर हटाएर वा खोज शब्दहरू फराकिलो पारेर प्रयास गर्नुहोस्।';

  @override
  String get searchErrorLoading => 'खोज नतिजाहरू लोड गर्न सकिएन';

  @override
  String get searchRetry => 'फेरि प्रयास गर्नुहोस्';

  @override
  String searchResultsCount(int count) {
    return '$count नतिजाहरू';
  }

  @override
  String get searchAreaSuggestion1 => 'बेङ्गलुरु';

  @override
  String get searchAreaSuggestion2 => 'मुम्बई';

  @override
  String get searchAreaSuggestion3 => 'दिल्ली NCR';

  @override
  String get searchAreaSuggestion4 => 'हैदराबाद';

  @override
  String get searchAreaSuggestion5 => 'कोची';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'आवाज खोज ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'किबोर्ड माइकबाट बोल्नुहोस् वा छिटो वाक्यांशमा थिच्नुहोस्...';

  @override
  String get searchVoiceSample1 => 'बेङ्गलुरुमा 60k मुनिको Activa';

  @override
  String get searchVoiceSample2 => 'मुम्बईमा 45k मुनिको iPhone 14';

  @override
  String get searchVoiceSample3 => 'कोचीमा भाडाको 2 BHK';

  @override
  String get searchActionLabel => 'खोज्नुहोस्';

  @override
  String get searchPhotoSearchChip => 'फोटो खोज';

  @override
  String get searchVisualAppBarTitle => 'तस्वीरबाट खोज';

  @override
  String get searchVisualOfflineBanner =>
      'तस्वीर खोज सेवा उपलब्ध छैन — अनलाइन भएपछि फेरि प्रयास गर्नुहोस्।';

  @override
  String get searchVisualTakePhoto => 'फोटो खिच्नुहोस्';

  @override
  String get searchVisualFromGallery => 'ग्यालरीबाट';

  @override
  String get searchVisualTrySamples => 'नमुना तस्वीर खोज प्रयास गर्नुहोस्';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'मिल्दा तस्वीरहरू ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% मिलान';
  }

  @override
  String get searchVisualEmptyTitle => 'नजिकै मिल्ने विज्ञापनहरू भेटिएनन्';

  @override
  String get searchVisualEmptySubtitle =>
      'अर्को कोणबाट प्रयास गर्नुहोस् वा नजिकका सबै श्रेणीहरू हेर्नुहोस्।';

  @override
  String get searchVisualBrowseNearby => 'नजिकै ब्राउज गर्नुहोस्';

  @override
  String get searchPhotoCardTitle => 'फोटोबाट खोज्नुहोस्';

  @override
  String get searchPhotoIdleSubtitle =>
      'नजिकै उस्तै वस्तुहरू खोज्न फोटो छान्नुहोस्';

  @override
  String get searchPhotoPickingSubtitle => 'फोटो छान्ने विन्डो खुल्दै छ...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'तस्वीर विश्लेषण हुँदै छ...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'मिलेको श्रेणी: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'फोटो मिलानको लागि तयार छ';

  @override
  String get searchPhotoErrorSubtitle =>
      'फोटो विश्लेषण गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।';

  @override
  String get searchPhotoClearTooltip => 'फोटो हटाउनुहोस्';

  @override
  String get searchPhotoChooseButton => 'फोटो छान्नुहोस्';

  @override
  String get searchVoiceListening => 'सुन्दै छ...';

  @override
  String get searchVoiceSwitchLanguage => 'आवाज भाषा बदल्नुहोस्';

  @override
  String get sellTitle => 'सामान बेच्नुहोस्';

  @override
  String sellEditTitle(String code) {
    return '$code सम्पादन गर्नुहोस्';
  }

  @override
  String get sellStepPhotos => 'फोटोहरू';

  @override
  String get sellStepSpecs => 'विवरण';

  @override
  String get sellStepLocation => 'स्थान';

  @override
  String get sellStepPrice => 'मूल्य';

  @override
  String get sellStepReview => 'समीक्षा';

  @override
  String get sellPhoneGateTitle => 'पहिले आफ्नो फोन प्रमाणित गर्नुहोस्';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox लाई सुरक्षित राख्न, विज्ञापन बनाउनुअघि फोन OTP प्रमाणीकरण आवश्यक छ।';

  @override
  String get sellVerifyNow => 'अहिले फोन प्रमाणित गर्नुहोस्';

  @override
  String get sellPickModeTitle => 'श्रेणी मोड छान्नुहोस्';

  @override
  String get sellPickCategoryTitle => 'श्रेणी छान्नुहोस्';

  @override
  String get sellAddFromCamera => 'क्यामेरा';

  @override
  String get sellAddFromGallery => 'ग्यालेरी';

  @override
  String get sellCoverBadge => 'कभर';

  @override
  String get sellInAppBadge => 'एपभित्र';

  @override
  String get sellProcessingBadge => 'प्रशोधन हुँदैछ...';

  @override
  String get sellFailedBadge => 'असफल';

  @override
  String get sellWaitingForCategory => 'तपाईंले श्रेणी छानेपछि अपलोड हुनेछ';

  @override
  String get sellWaitingToUpload => 'अपलोडको प्रतीक्षामा';

  @override
  String get sellRetryUpload => 'पुनः अपलोड गर्नुहोस्';

  @override
  String get sellPhotosInProgress =>
      'तपाईंका फोटोहरू अझै तयार हुँदैछन्। तयार भएपछि प्रकाशित गर्न सक्नुहुन्छ।';

  @override
  String get sellPhotoHint =>
      'कम्तीमा 1 फोटो थप्नुहोस् (अधिकतम 15)। कभर फोटो मिलाउन टायलहरू तान्नुहोस्।';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'सक्रिय विज्ञापनको अन्तिम फोटो मेटाउन सकिँदैन।';

  @override
  String get sellListingTypeLabel => 'विज्ञापनको प्रकार';

  @override
  String get sellTypeSale => 'बिक्री';

  @override
  String get sellTypeRent => 'भाडा';

  @override
  String get sellTypeGiveaway => 'निःशुल्क उपहार';

  @override
  String get sellConditionLabel => 'अवस्था';

  @override
  String get sellTitleLabel => 'शीर्षक *';

  @override
  String get sellTitleHint => 'जस्तै: Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'विवरण';

  @override
  String get sellDescriptionHint =>
      'मुख्य विवरण, उमेर, र कुनै खराबी भए उल्लेख गर्नुहोस्।';

  @override
  String get sellLocalitySearchHint => 'भारतभर क्षेत्र खोज्नुहोस्';

  @override
  String get sellUseGps => 'GPS प्रयोग गर्नुहोस्';

  @override
  String get sellOutsideServiceArea =>
      'कृपया भारतभित्रको मान्य स्थान छान्नुहोस्। तपाईं अझै ड्राफ्टको रूपमा सेभ गर्न सक्नुहुन्छ।';

  @override
  String get sellPrivacyLabel => 'स्थान गोपनीयता';

  @override
  String get sellPrecisionApproximate => 'अनुमानित (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'सिफारिस गरिएको। सटीक पिनलाई 250–600m ले अस्पष्ट बनाउँछ र जग्गाको सिमाना लुकाउँछ।';

  @override
  String get sellPrecisionExact => 'सटीक स्थान';

  @override
  String get sellPrecisionExactWarning =>
      'चेतावनी: तपाईंको सटीक पिन र जग्गाको सिमाना सार्वजनिक रूपमा देखिनेछ।';

  @override
  String get sellBoundaryTitle => 'जग्गाको सिमाना चित्रक';

  @override
  String get sellBoundaryHint =>
      'जग्गाको सिमाना कोर्न नक्सामा कुनाहरूमा ट्याप गर्नुहोस् (कम्तीमा 3 बिन्दु)।';

  @override
  String get sellBoundarySelfIntersectError =>
      'सिमानाका रेखाहरू एकअर्कालाई काट्न सक्दैनन्।';

  @override
  String get sellBoundaryApproxWarning =>
      'स्थान सटीकता सटीक नराखेसम्म जग्गाको सिमाना सार्वजनिक रूपमा लुकाइन्छ।';

  @override
  String get sellUndo => 'पूर्ववत गर्नुहोस्';

  @override
  String get sellClear => 'हटाउनुहोस्';

  @override
  String get sellApplyArea => 'विज्ञापनमा क्षेत्रफल लागू गर्नुहोस्';

  @override
  String get sellPriceLabel => 'मूल्य (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'सामानको मूल्य (₹ INR)';

  @override
  String get sellItemPriceHelper => 'सामानको पूरा मूल्य';

  @override
  String get sellMonthlyRentLabel => 'मासिक भाडा (₹ / महिना)';

  @override
  String get sellTotalPlotPriceLabel => 'कुल घडेरीको मूल्य (₹)';

  @override
  String get sellTotalLotPriceLabel => 'कुल लटको मूल्य (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'कुल सम्पत्तिको मूल्य (₹)';

  @override
  String get sellTotalPriceSegment => 'कुल मूल्य';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'प्रति $unitTitle मूल्य (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'जग्गाको क्षेत्रफल';

  @override
  String get sellLotQuantityInlineLabel => 'लट परिमाण';

  @override
  String get sellUnitInlineLabel => 'एकाइ';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'कोरिएको जग्गाको क्षेत्रफल प्रयोग गर्नुहोस् ($centsText cents)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'कुल विज्ञापन मूल्य गणना गर्न माथि $unitPlural मा जग्गाको क्षेत्रफल प्रविष्ट गर्नुहोस्।';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'कुल विज्ञापन मूल्य गणना गर्न माथि लट परिमाण (2+) प्रविष्ट गर्नुहोस्।';

  @override
  String get sellPerUnitRateHeading => 'प्रति-एकाइ दर';

  @override
  String get sellTotalListingPriceHeading => 'कुल मूल्य';

  @override
  String get sellFreeGiveawayNote =>
      'निःशुल्क उपहारका विज्ञापनहरू ₹0 (निःशुल्क) मा लक गरिएका हुन्छन्।';

  @override
  String get sellMissingZeroWarning =>
      'यो मूल्य समान विज्ञापनहरूको तुलनामा धेरै कम देखिन्छ। के एउटा शून्य छुट्यो?';

  @override
  String get sellNegotiableLabel => 'मूल्य मोलतोल योग्य';

  @override
  String get sellExchangeLabel => 'साटासाटको लागि खुला';

  @override
  String get sellReviewTitle => 'प्रकाशित गर्न तयार हुनुहुन्छ?';

  @override
  String get sellCheckPhotos => 'कम्तीमा 1 तयार फोटो';

  @override
  String get sellCheckCategory => 'श्रेणी छानियो';

  @override
  String get sellCheckTitle => 'शीर्षक (5+ अक्षरहरू)';

  @override
  String get sellCheckPrice => 'मान्य पूर्णांक INR मूल्य';

  @override
  String get sellCheckArea => 'मान्य स्थान पिन';

  @override
  String get sellCheckBoundary => 'मान्य सिमाना बहुभुज';

  @override
  String get sellOfflineSavedHint =>
      'ड्राफ्ट स्थानीय रूपमा सेभ गरियो — अनलाइन हुँदा सिंक हुनेछ।';

  @override
  String get sellConnectToPublish => 'प्रकाशित गर्न इन्टरनेटमा जडान गर्नुहोस्';

  @override
  String get sellBack => 'पछाडि';

  @override
  String get sellNext => 'अर्को';

  @override
  String get sellSaveDraft => 'ड्राफ्ट सेभ गर्नुहोस्';

  @override
  String get sellPublish => 'विज्ञापन प्रकाशित गर्नुहोस्';

  @override
  String get sellSaveChanges => 'परिवर्तनहरू सेभ गर्नुहोस्';

  @override
  String get sellDiscardDraft => 'ड्राफ्ट त्याग्नुहोस्';

  @override
  String get sellSaveAndExit => 'ड्राफ्ट सेभ गरी बाहिरिनुहोस्';

  @override
  String get sellExitConfirmTitle => 'बाहिरिनुअघि आफ्नो ड्राफ्ट सेभ गर्ने?';

  @override
  String get sellPublishedTitle => 'विज्ञापन लाइभ भयो!';

  @override
  String get sellPendingReviewTitle => 'विज्ञापन समीक्षाको लागि पठाइयो';

  @override
  String get sellDone => 'सकियो';

  @override
  String get sellVideoErrAlreadyAttached =>
      'प्रत्येक विज्ञापनमा 1 मात्र छोटो भिडियो संलग्न गर्न सकिन्छ।';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'असमर्थित ढाँचा। MP4, MOV, वा WebM प्रयोग गर्नुहोस्।';

  @override
  String get sellVideoErrUnsupportedMime =>
      'असमर्थित MIME प्रकार। MP4, MOV, वा WebM प्रयोग गर्नुहोस्।';

  @override
  String get sellVideoErrInvalidDuration =>
      'भिडियोको अवधि 0 सेकेन्डभन्दा बढी हुनुपर्छ।';

  @override
  String get sellVideoErrTooLong =>
      'भिडियो 30 सेकेन्ड वा सोभन्दा छोटो हुनुपर्छ। लामा भिडियोका लागि YouTube लिङ्क टाँस्नुहोस्।';

  @override
  String get sellVideoErrInvalidSize => 'भिडियो फाइल खाली देखिन्छ।';

  @override
  String get sellVideoErrRawTooLarge =>
      'मूल भिडियो 200 MB वा सोभन्दा सानो हुनुपर्छ। ठूला भिडियोका लागि YouTube लिङ्क प्रयोग गर्नुहोस्।';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'कम्प्रेस गरिएको भिडियो अझै 50 MB भन्दा ठूलो छ। कृपया छोट्याउनुहोस् वा YouTube लिङ्क प्रयोग गर्नुहोस्।';

  @override
  String get sellVideoErrPickerUnavailable =>
      'यस उपकरणमा भिडियो छनोटकर्ता उपलब्ध छैन।';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'सुन्दैछ... रोक्न ट्याप गर्नुहोस्';

  @override
  String get sellVoiceDictate => 'विवरण बोलेर लेख्नुहोस्';

  @override
  String get sellHintNoPhotosTitle => 'कम्तीमा 1 फोटो थप्नुहोस्';

  @override
  String get sellHintNoPhotosBody =>
      'प्रकाशित गर्नुअघि विज्ञापनहरूमा स्पष्ट कभर फोटो आवश्यक पर्छ।';

  @override
  String get sellHintFewPhotosTitle =>
      'छिटो जवाफको लागि थप कोणबाट फोटो थप्नुहोस्';

  @override
  String get sellHintFewPhotosBody =>
      '3+ फोटो भएका विज्ञापनहरूमा सामान्यतया धेरै क्रेता च्याटहरू आउँछन्।';

  @override
  String get sellHintShortDescTitle => 'आफ्नो विवरण विस्तार गर्नुहोस्';

  @override
  String get sellHintShortDescBody =>
      'उमेर, अवस्था, र संलग्न सामानहरू उल्लेख गर्नुहोस् वा आवाज इनपुट प्रयोग गर्नुहोस्।';

  @override
  String get sellHintPriceMissingZeroTitle => 'मूल्य असामान्य रूपमा कम देखिन्छ';

  @override
  String get sellHintPriceMissingZeroBody =>
      'समान स्थानीय विज्ञापनहरूको तुलनामा शून्य छुटेको छ कि छैन दोहोर्‍याएर जाँच गर्नुहोस्।';

  @override
  String get sellHintPriceAboveMarketTitle => 'सामान्य स्थानीय मूल्यभन्दा माथि';

  @override
  String get sellHintPriceAboveMarketBody =>
      'प्रतिस्पर्धी मूल्य निर्धारण गर्नुहोस् वा मूल्यलाई मोलतोल योग्य भनी चिन्ह लगाउनुहोस्।';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'आवाज विवरण ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'किबोर्ड माइक प्रयोग गर्नुहोस् वा बोलेका मुख्य बुँदाहरू टाइप गर्नुहोस्...';

  @override
  String get sellVoiceSheetAppend => 'विवरणमा थप्नुहोस्';

  @override
  String get sellGpsUnavailable =>
      'लाइभ GPS पढ्न सकिएन — कृपया स्थान अनुमति/GPS जाँच गर्नुहोस्।';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'यो $currentLabel को सट्टा $suggestedLabel जस्तो देखिन्छ।';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel मा बदल्नुहोस्';
  }

  @override
  String get sellModeConflictKeep => 'हालकै राख्नुहोस्';

  @override
  String get sellEnglishOnlyMessage =>
      'कृपया विज्ञापनको विवरण English मा लेख्नुहोस्। क्रेताहरूले तिनीहरूलाई आफ्नै भाषा सेटिङमा स्वतः देख्छन्।';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'स्वतः गणना गरिएको: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle => 'गोपनीयता स्थान सार (3 km सम्म)';

  @override
  String get sellPrivacyShiftBody =>
      'सार्वजनिक पिनलाई नजिकैको क्षेत्रमा 3 km सम्म सारेर आफ्नो सटीक घर लुकाउनुहोस्। तपाईंको वास्तविक स्थान कहिल्यै सेभ वा क्रेतालाई देखाइँदैन।';

  @override
  String get sellPrivacyRadiusStandard => 'मानक (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km भित्र';

  @override
  String get sellPrivacyRadius3Km => '3 km भित्र';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'अधिकतम त्रिज्या: $maxKm km · हालको सार: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI फोटो ड्राफ्ट';

  @override
  String get sellAiDraftCta => 'AI बाट स्वतः भर्नुहोस्';

  @override
  String get sellAiDraftApplyAll => 'सबै लागू गर्नुहोस्';

  @override
  String get sellAiDraftPromptLabel =>
      'AI को लागि छिटो विवरण थप्नुहोस् (ऐच्छिक)';

  @override
  String get sellAiDraftPromptHint =>
      'जस्तै: 10 cent घडेरी 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI ले तपाईंका फोटो र टिपोटहरूबाट श्रेणी, शीर्षक, विवरण, मूल्य र विशेषताहरू भर्छ।';

  @override
  String get sellAiDraftSubmitting => 'AI विश्लेषणको लागि फोटोहरू पठाइँदैछ...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'फोटोहरू विश्लेषण हुँदैछन्... (पोल $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'म्यानुअल रूपमा जारी राख्नुहोस्';

  @override
  String get sellAiDraftContinueManuallyShort => 'म्यानुअल जारी';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'प्रकाशित विज्ञापनहरूमा श्रेणी लक गरिएको हुन्छ। $suggestedLabel मा पोस्ट गर्न नयाँ विज्ञापन बनाउनुहोस्।';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return '$currentLabel को सट्टा $suggestedLabel जस्तो देखिन्छ। स्वतः बदल्न \"सबै लागू गर्नुहोस्\" ट्याप गर्नुहोस्।';
  }

  @override
  String get sellAiDraftRegenerate => 'पुनः बनाउनुहोस्';

  @override
  String get sellAiDraftTimeout =>
      'AI स्वतः-भराइको समय सकियो। विवरण म्यानुअल रूपमा भर्नुहोस् वा पुनः प्रयास गर्नुहोस्।';

  @override
  String get sellAiDraftFailed =>
      'AI स्वतः-भराइ असफल भयो। म्यानुअल रूपमा जारी राख्नुहोस् वा पुनः प्रयास गर्नुहोस्।';

  @override
  String get sellAiDraftRetry => 'पुनः प्रयास गर्नुहोस्';

  @override
  String get sellHintsBannerTitle => 'प्रकाशित गर्नुअघि';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cents · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'घडेरी मिलाउनुहोस्';

  @override
  String get sellVideoExternalUrlInvalid =>
      'मान्य YouTube, Instagram Reel, वा Facebook भिडियो लिङ्क प्रविष्ट गर्नुहोस्';

  @override
  String get sellVideoTitle => 'छोटो भिडियो (ऐच्छिक)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · स्वतः-कम्प्रेस <= 30 MB (अधिकतम 50 MB)';

  @override
  String get sellVideoCancel => 'रद्द गर्नुहोस्';

  @override
  String get sellVideoAttach => 'संलग्न गर्नुहोस्';

  @override
  String get sellVideoRemoveTooltip => 'भिडियो हटाउनुहोस्';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'छिटो अपलोडको लागि भिडियो अनुकूलन हुँदैछ… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'वा YouTube / Instagram / Facebook लिङ्क';

  @override
  String get sellVideoExternalUrlHelper =>
      'जुनसुकै अवधिको भिडियो अनुमति छ (ऐच्छिक)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel देखि सदस्य';
  }

  @override
  String get sellerActiveTab => 'सक्रिय विज्ञापनहरू';

  @override
  String get sellerSoldTab => 'बिक्री भएका';

  @override
  String get sellerSoldCountLabel => 'बिक्री भएका';

  @override
  String get sellerRatingLabel => 'रेटिङ';

  @override
  String get sellerReportSeller => 'विक्रेता रिपोर्ट गर्नुहोस्';

  @override
  String get sellerBlockSeller => 'विक्रेता ब्लक गर्नुहोस्';

  @override
  String get sellerUnblockSeller => 'अन्ब्लक गर्नुहोस्';

  @override
  String get sellerBlockedBanner => 'तपाईंले यो विक्रेतालाई ब्लक गर्नुभएको छ।';

  @override
  String get sellerReportSubmitted => 'रिपोर्ट पठाइयो। धन्यवाद।';

  @override
  String get sellerUnavailableTitle => 'यो विक्रेता प्रोफाइल उपलब्ध छैन';

  @override
  String get sellerNoActiveListings =>
      'अहिले यस विक्रेताका कुनै सक्रिय विज्ञापन छैनन्।';

  @override
  String get sellerNoSoldListings => 'अहिलेसम्म कुनै विज्ञापन बिक्री भएको छैन।';

  @override
  String get sellerLoadMore => 'थप लोड गर्नुहोस्';

  @override
  String get sellerRetry => 'फेरि प्रयास गर्नुहोस्';

  @override
  String get sellerCancel => 'रद्द गर्नुहोस्';

  @override
  String get sellerConfirm => 'पुष्टि गर्नुहोस्';

  @override
  String get sellerBlockConfirmBody =>
      'अब तपाईंले यस विक्रेताका विज्ञापनहरू देख्नुहुने छैन।';

  @override
  String get sellerPhoneVerified => 'फोन प्रमाणित';

  @override
  String get sellerEmailVerified => 'इमेल प्रमाणित';

  @override
  String get sellerIdVerified => 'परिचय प्रमाणित';

  @override
  String get sellerRepliesWhenAvailable => 'समय मिल्दा जवाफ दिन्छन्';

  @override
  String get sellerRepliesIn30Min => 'सामान्यतया ~30 मिनेटमा जवाफ दिन्छन्';

  @override
  String get sellerRepliesWithin2Hrs => 'सामान्यतया 2 घण्टाभित्र जवाफ दिन्छन्';

  @override
  String get sellerRepliesWithinDay => 'सामान्यतया एक दिनभित्र जवाफ दिन्छन्';

  @override
  String get sellerDealerGstVerified => 'प्रमाणित डिलर (GST)';

  @override
  String get sellerReviewsTab => 'समीक्षाहरू';

  @override
  String get sellerReviewsUnavailable => 'अहिलेसम्म कुनै प्रमाणित समीक्षा छैन।';

  @override
  String get sellerNoVerifiedDealReviews =>
      'अहिलेसम्म कुनै प्रमाणित डिल समीक्षा छैन।';

  @override
  String get sellerReviewTagPunctual => 'समयनिष्ठ';

  @override
  String get sellerReviewTagFairPrice => 'उचित मूल्य';

  @override
  String get sellerReviewTagItemAsDescribed => 'भनिए जस्तै';

  @override
  String get sellerReviewTagResponsive => 'छिटो जवाफ';

  @override
  String get sellerReviewTagPolite => 'विनम्र';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14 दिन समीक्षा अवधि • 48 घण्टा एकल सम्पादन';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName को लागि प्रमाणित समीक्षा लेख्नुहोस्';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName सँगको डिल मूल्याङ्कन गर्नुहोस्';
  }

  @override
  String get sellerReviewCommentHint => 'डिल अनुभव साझा गर्नुहोस् (ऐच्छिक)';

  @override
  String get sellerReviewWindowClosed =>
      '14-दिने समीक्षा पठाउने अवधि समाप्त भएको छ।';

  @override
  String get sellerReviewSaveSingleEdit => 'एकल सम्पादन सेभ गर्नुहोस्';

  @override
  String get sellerReviewSubmitVerified => 'प्रमाणित समीक्षा पठाउनुहोस्';

  @override
  String get sellerReviewEditedBadge => 'सम्पादित (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 घण्टा एकल सम्पादन खुला';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 दिन प्रमाणित डिल';

  @override
  String get sellerReviewVerifiedDealBadge => 'प्रमाणित डिल';

  @override
  String get sellerReviewEditOnceButton => 'एकपटक सम्पादन (48h)';

  @override
  String get settingsAppBarTitle => 'सेटिङहरू';

  @override
  String get settingsSectionLanguage => 'भाषा र क्षेत्र';

  @override
  String get settingsSectionAppearance => 'रूप र डेटा';

  @override
  String get settingsThemeTitle => 'थिम';

  @override
  String get settingsThemeSystem => 'सिस्टम';

  @override
  String get settingsThemeLight => 'हल्का';

  @override
  String get settingsThemeDark => 'गाढा';

  @override
  String get settingsNightMapTitle => 'रात्रि नक्सा मोड';

  @override
  String get settingsNightMapAuto => 'स्वत: (बेलुका 6–बिहान 6 IST)';

  @override
  String get settingsNightMapDark => 'सधैँ गाढा';

  @override
  String get settingsNightMapMatch => 'एप अनुसार';

  @override
  String get settingsLowDataTitle => 'कम-डेटा मोड';

  @override
  String get settingsLowDataSubtitle =>
      'साना 320px तस्बिरहरू प्रयोग गर्नुहोस् र प्रिफेच बन्द गर्नुहोस्';

  @override
  String get settingsSectionPrivacy => 'गोपनीयता र सुरक्षा';

  @override
  String get settingsLocationPrecisionTitle => 'डिफल्ट स्थान शुद्धता';

  @override
  String get settingsPrecisionApprox => 'अनुमानित (250–600m · सिफारिस गरिएको)';

  @override
  String get settingsPrecisionExact => 'सटीक पिन';

  @override
  String get settingsShowPhoneTitle => 'स्वीकृत डिलहरूमा फोन नम्बर देखाउनुहोस्';

  @override
  String get settingsBlockedUsersTitle => 'ब्लक गरिएका प्रयोगकर्ताहरू';

  @override
  String get settingsNoBlockedUsers => 'कुनै प्रयोगकर्ता ब्लक गरिएको छैन।';

  @override
  String get settingsUnblock => 'अनब्लक गर्नुहोस्';

  @override
  String get settingsSectionNotifications => 'सूचनाहरू र शान्त समय';

  @override
  String get settingsNotifNewMatch => 'नयाँ सेभ गरिएका खोज म्याचहरू';

  @override
  String get settingsNotifPriceDrop => 'मूल्य गिरावट';

  @override
  String get settingsNotifMessages => 'च्याट सन्देशहरू';

  @override
  String get settingsNotifOffers => 'अफर र भेटघाटहरू';

  @override
  String get settingsNotifMarketing => 'सुझाव र अपडेटहरू';

  @override
  String get settingsQuietHoursTitle => 'शान्त समय (22:00–07:00 IST · चरण 2)';

  @override
  String get settingsSectionLegal => 'कानुनी र गुनासो अधिकारी';

  @override
  String get settingsProhibitedTitle => 'निषेधित वस्तु नीति';

  @override
  String get settingsGrievanceTitle => 'गुनासो अधिकारी (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'कानुनी र नीति हेर्नुहोस्';

  @override
  String get settingsSectionAccount => 'तपाईंको डेटा र खाता';

  @override
  String get settingsExportDataTitle => 'मेरो डेटा निर्यात गर्नुहोस् (DPDP)';

  @override
  String get settingsExportQueued =>
      'डेटा निर्यातको अनुरोध गरियो (24 घण्टाभित्र तयार हुनेछ)।';

  @override
  String get settingsExportReady => 'तपाईंको डेटा निर्यात तयार छ।';

  @override
  String get settingsLogoutTitle => 'लग आउट';

  @override
  String get settingsLogoutAllDevices => 'सबै डिभाइसबाट साइन आउट गर्नुहोस्';

  @override
  String get settingsDeleteAccountTitle => 'खाता मेटाउनुहोस्';

  @override
  String get settingsDeleteAccountWarning =>
      'स्थायी रूपमा मेटाउने पुष्टि गर्न ठूला अक्षरमा DELETE टाइप गर्नुहोस्। यो फिर्ता गर्न सकिँदैन।';

  @override
  String get settingsCancel => 'रद्द गर्नुहोस्';

  @override
  String get settingsConfirmDelete => 'स्थायी रूपमा मेटाउनुहोस्';

  @override
  String get settingsActiveDealConflictTitle => 'सक्रिय डिल चलिरहेको छ';

  @override
  String get settingsSectionSupportAbout => 'सहायता र बारेमा';

  @override
  String get settingsShareAppTitle => 'Sell-Ox सेयर गर्नुहोस्';

  @override
  String get settingsShareAppSubtitle =>
      'साथीभाइ र छिमेकीहरूलाई यो एप सिफारिस गर्नुहोस्';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox सेयर गर्नुहोस्';

  @override
  String get settingsShareButtonLabel => 'सेयर गर्नुहोस्';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox हेर्नुहोस् — केरलाका लागि नक्सा-प्रधान स्थानीय बजार! नजिकै सुरक्षित रूपमा किन्नुहोस् र बेच्नुहोस्: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play मा हामीलाई रेट गर्नुहोस्';

  @override
  String get settingsRateAppSubtitle =>
      'छोटो रिभ्यु दिएर Sell-Ox लाई साथ दिनुहोस्';

  @override
  String get settingsHelpFaqTitle => 'सहायता र FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'सामान्य प्रश्नहरू र छिटो उत्तरहरू';

  @override
  String get settingsHelpFooterPrompt => 'अझै सहायता चाहिन्छ?';

  @override
  String get settingsHelpFooterButton =>
      'अझै सहायता चाहिन्छ? प्रतिक्रिया पठाउनुहोस्';

  @override
  String get settingsHelpGrievanceLabel => 'गुनासो अधिकारी';

  @override
  String get settingsSendFeedbackTitle => 'प्रतिक्रिया पठाउनुहोस्';

  @override
  String get settingsSendFeedbackSubtitle =>
      'बग, सुझाव वा प्रशंसा हाम्रो टिमसँग साझा गर्नुहोस्';

  @override
  String get settingsFeedbackCategoryLabel => 'श्रेणी';

  @override
  String get settingsFeedbackCategoryBug => 'बग';

  @override
  String get settingsFeedbackCategoryIdea => 'सुझाव';

  @override
  String get settingsFeedbackCategoryPraise => 'प्रशंसा';

  @override
  String get settingsFeedbackCategoryOther => 'अन्य';

  @override
  String get settingsFeedbackRatingLabel => 'रेटिङ (ऐच्छिक)';

  @override
  String get settingsFeedbackMessageHint =>
      'आफ्नो विचार लेख्नुहोस् (कम्तीमा 3 अक्षर)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'कृपया कम्तीमा 3 अक्षर लेख्नुहोस्।';

  @override
  String get settingsFeedbackSubmit => 'प्रतिक्रिया पठाउनुहोस्';

  @override
  String get settingsFeedbackSuccessTitle =>
      'धन्यवाद! प्रतिक्रिया प्राप्त भयो।';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox लाई अझ राम्रो बनाउन हाम्रो टिमले यसको समीक्षा गर्नेछ।';

  @override
  String get settingsFeedbackError =>
      'प्रतिक्रिया पठाउन सकिएन। कृपया फेरि प्रयास गर्नुहोस्।';

  @override
  String get settingsFeedbackRateButton =>
      'Google Play मा हामीलाई रेट गर्नुहोस्';

  @override
  String get settingsFeedbackDone => 'सकियो';

  @override
  String get settingsConfirmExitTitle => 'बाहिर निस्कनुअघि पुष्टि गर्नुहोस्';

  @override
  String get settingsConfirmExitSubtitle =>
      'ब्याक थिच्दा पुष्टि संवाद देखाउनुहोस्';

  @override
  String get settingsAppVersionTitle => 'एप संस्करण';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox बाट बाहिर निस्कने?';

  @override
  String get settingsExitDialogBody =>
      'के तपाईं एपबाट बाहिर निस्कन चाहनुहुन्छ?';

  @override
  String get settingsExitDialogDontAskAgain => 'फेरि नसोध्नुहोस्';

  @override
  String get settingsExitDialogConfirm => 'बाहिर निस्कनुहोस्';

  @override
  String get settingsMoreLanguages => 'थप भाषाहरू';

  @override
  String get settingsFaq1Q => '1. नक्सा पिन र गोपनीयता अफसेट कसरी काम गर्छ?';

  @override
  String get settingsFaq1A =>
      'डिफल्ट रूपमा, लिस्टिङहरूमा अनुमानित स्थान अफसेट (250–600m) प्रयोग हुन्छ ताकि तपाईंको घरको सटीक ठेगाना गोप्य रहोस्। तपाईं यो डिफल्ट सेटिङहरू → गोपनीयता र सुरक्षा वा प्रत्येक लिस्टिङमा बदल्न सक्नुहुन्छ।';

  @override
  String get settingsFaq2Q =>
      '2. AI फोटो ड्राफ्टबाट विज्ञापन कसरी पोस्ट गर्ने?';

  @override
  String get settingsFaq2A =>
      'बेच्नुहोस् ट्याबमा ट्याप गर्नुहोस्, आफ्नो वस्तुको फोटो खिच्नुहोस् वा अपलोड गर्नुहोस्, र AI ड्राफ्टमा ट्याप गर्नुहोस्। Sell-Ox ले शीर्षक, श्रेणी, विवरण र मूल्य अनुमान सुझाव दिन्छ, जुन तपाईंले प्रकाशित गर्नुअघि जाँच्न सक्नुहुन्छ।';

  @override
  String get settingsFaq3Q =>
      '3. च्याट, अफर वा SafeMeetSpot भेटघाट कसरी तय गर्ने?';

  @override
  String get settingsFaq3A =>
      'कुनै पनि लिस्टिङ खोलेर च्याटमा ट्याप गर्नुहोस्। संवादभित्रै तपाईं संरचित मूल्य अफर पठाउन वा नजिकैको SafeMeetSpot सार्वजनिक स्थानमा भेटघाट तय गर्न सक्नुहुन्छ।';

  @override
  String get settingsFaq4Q =>
      '4. मेरो खाता कसरी प्रमाणित गर्ने (फोन / DigiLocker / डिलर)?';

  @override
  String get settingsFaq4A =>
      'म → प्रमाणीकरणमा जानुहोस्। विज्ञापन पोस्ट गर्नुअघि फोन प्रमाणीकरण अनिवार्य छ। तपाईं ऐच्छिक रूपमा DigiLocker मार्फत आफ्नो पहिचान प्रमाणित गर्न वा डिलर ब्याजका लागि कागजात पेश गर्न सक्नुहुन्छ।';

  @override
  String get settingsFaq5Q =>
      '5. प्रयोगकर्ता वा लिस्टिङ कसरी रिपोर्ट वा ब्लक गर्ने?';

  @override
  String get settingsFaq5A =>
      'लिस्टिङ वा च्याट थ्रेड मेनु (⋮) खोलेर रिपोर्ट वा ब्लक छान्नुहोस्। तपाईं जुनसुकै बेला सेटिङहरू → गोपनीयता र सुरक्षा → ब्लक गरिएका प्रयोगकर्ताहरूमा गएर हेर्न र अनब्लक गर्न सक्नुहुन्छ।';

  @override
  String get settingsFaq6Q =>
      '6. रेफरल क्रेडिट प्रयोग गरेर लिस्टिङ कसरी बुस्ट गर्ने?';

  @override
  String get settingsFaq6A =>
      'म → रेफर र नि:शुल्क बुस्टबाट आफ्नो आमन्त्रण कोड सेयर गर्नुहोस्। साथीहरू जोडिएर प्रमाणित भएपछि, नक्सा र फिडमा उच्च दृश्यताका लागि आफ्नो लिस्टिङ बुस्ट गर्न प्रयोग गर्न मिल्ने क्रेडिट प्राप्त गर्नुहुनेछ।';

  @override
  String get settingsFaq7Q => '7. मेरो खाता र डेटा कसरी निर्यात वा मेटाउने?';

  @override
  String get settingsFaq7A =>
      'सेटिङहरू → तपाईंको डेटा र खातामा जानुहोस्। तपाईं DPDP डेटा निर्यात अनुरोध गर्न वा DELETE टाइप गरेर आफ्नो खाता स्थायी रूपमा मेटाउन सक्नुहुन्छ (कुनै सक्रिय डिल बाँकी नभएपछि उपलब्ध)।';

  @override
  String get settingsFaq8Q => '8. एपको भाषा कसरी बदल्ने?';

  @override
  String get settingsFaq8A =>
      'English र मलयालम बीच तुरुन्तै बदल्न सेटिङहरू → भाषा र क्षेत्र खोल्नुहोस्। थप भारतीय भाषाहरू छिट्टै आउँदैछन्।';

  @override
  String get settingsFaq9Q =>
      '9. ब्रोकर र डिलरहरूका लागि के-के सुविधाहरू उपलब्ध छन्?';

  @override
  String get settingsFaq9A =>
      'प्रमाणित डिलरहरूले उच्च सक्रिय लिस्टिङ कोटा, मेरा लिस्टिङहरूबाट ब्याच ड्राफ्ट अपलोड, प्रोफाइलमा डिलर ब्याज, र संरचित इन्भेन्टरी व्यवस्थापन उपकरणहरू प्राप्त गर्छन्।';

  @override
  String get settingsFaq10Q => '10. गुनासो अधिकारीलाई कसरी सम्पर्क गर्ने?';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 अनुसार, तपाईं सिधै हाम्रा गुनासो अधिकारीलाई $email मा इमेल गर्न सक्नुहुन्छ। हामी 24 घण्टाभित्र प्राप्तिको जानकारी दिन्छौँ र 15 दिनभित्र समाधान गर्छौँ।';
  }

  @override
  String get settingsQuietHoursIstTitle => 'शान्त समय (IST)';

  @override
  String get settingsQuietHoursDisabled => 'बन्द छ';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'सुरु: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'अन्त्य: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode सूचनाहरूले सधैँ शान्त समयलाई बाइपास गर्छन्।';
  }

  @override
  String get settingsLowDataModeTileTitle => 'कम-डेटा मोड';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'मोबाइल डेटा बचाउन साना thumb_320 तस्बिर पूर्वावलोकनहरू प्रयोग गर्नुहोस्।';

  @override
  String get shellExitDialogTitle => 'Sell-Ox बाट बाहिर निस्कने?';

  @override
  String get shellExitDialogBody => 'के तपाईं एपबाट बाहिर निस्कन चाहनुहुन्छ?';

  @override
  String get shellExitDialogDontAsk => 'फेरि नसोध्नुहोस्';

  @override
  String get shellExitDialogCancel => 'रद्द गर्नुहोस्';

  @override
  String get shellExitDialogConfirm => 'बाहिर निस्कनुहोस्';

  @override
  String get shellExitBackAgainHint => 'बाहिर निस्कन फेरि पछाडि थिच्नुहोस्';

  @override
  String get shellModePickerTitle => 'बजार मोड छान्नुहोस्';

  @override
  String get shellComingSoon => 'छिट्टै आउँदैछ';

  @override
  String get shellComingSoonTag => 'छिट्टै आउँदैछ';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, पूर्वनिर्धारित दायरा $km कि.मी.';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, छिट्टै आउँदैछ';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'हालको मोड: $modeLabel। श्रेणी मोड बदल्न ट्याप गर्नुहोस्';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI सहायक';

  @override
  String get shellNotificationsLabel => 'सूचनाहरू';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'सूचनाहरू, $count नपढिएका';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label ट्याब';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label ट्याब, $count नपढिएका सन्देशहरू';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label ट्याब, प्रमाणीकरण वा कार्य बाँकी छ';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'सूची सिर्जना गर्नुहोस् ($label)';
  }

  @override
  String get shellFiltersTitle => 'फिल्टरहरू';

  @override
  String get shellFiltersReset => 'रिसेट गर्नुहोस्';

  @override
  String shellFiltersShowCount(int count) {
    return '$count सूची देखाउनुहोस्';
  }

  @override
  String get shellFiltersApply => 'फिल्टर लागू गर्नुहोस्';

  @override
  String get shellFiltersEmpty => 'यस श्रेणीका लागि थप फिल्टरहरू छैनन्।';

  @override
  String get shellPlotAreaLabel => 'जग्गाको क्षेत्रफल';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'हो · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'उत्कृष्ट';

  @override
  String get shellFairPriceGreat => 'उत्कृष्ट सौदा';

  @override
  String get shellFairPriceFairCompact => 'उचित';

  @override
  String get shellFairPriceFair => 'उचित मूल्य';

  @override
  String get shellFairPriceHighCompact => 'महँगो';

  @override
  String get shellFairPriceHigh => 'अलि महँगो';

  @override
  String get shellFairPriceOverpriced => 'अत्यधिक महँगो';

  @override
  String get shellFairPriceUnknownCompact => 'अनुमान छैन';

  @override
  String get shellFairPriceUnknown => 'अनुमान उपलब्ध छैन';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'उचित मूल्य निर्णय: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'अपडेट आवश्यक छ';

  @override
  String get shellForceUpdateBody =>
      'एप प्रयोग जारी राख्न कृपया Google Play मा Sell-Ox लाई नवीनतम संस्करणमा अपडेट गर्नुहोस्।';

  @override
  String get shellForceUpdateButton => 'Google Play मा अपडेट गर्नुहोस्';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'नवीनतम संस्करण: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'जम्मा $price';
  }

  @override
  String get shellWatchlistRemove => 'वाचलिस्टबाट हटाउनुहोस्';

  @override
  String get shellWatchlistAdd => 'वाचलिस्टमा सुरक्षित गर्नुहोस्';

  @override
  String get shellListingReserved => 'आरक्षित';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age अघि अपडेट गरिएको';
  }

  @override
  String get shellPricePinWithBoundary => 'जग्गाको सिमाना सहित';

  @override
  String get shellPricePinPromoted => 'प्रवर्द्धित';

  @override
  String get shellSafetyReport => 'रिपोर्ट गर्नुहोस्';

  @override
  String get shellSafetyDismissTooltip => 'चेतावनी हटाउनुहोस्';

  @override
  String get shellSafetyPrefixInfo => 'सुरक्षा सुझाव';

  @override
  String get shellSafetyPrefixWarning => 'सुरक्षा सावधानी';

  @override
  String get shellSafetyPrefixDanger => 'सुरक्षा चेतावनी';

  @override
  String get shellSelectOptionPlaceholder => 'विकल्प छान्नुहोस्';

  @override
  String get shellSelectDatePlaceholder => 'मिति छान्नुहोस्';

  @override
  String get shellAiSuggestedBadge => 'AI सिफारिस';

  @override
  String get shellSearchEllipsisHint => 'खोज्नुहोस्...';

  @override
  String get shellReferralPrompt => 'रेफरल कोड छ?';

  @override
  String get shellReferralCodeLabel => 'रेफरल कोड';

  @override
  String get verificationAppBarTitle => 'प्रमाणीकरण र विश्वास';

  @override
  String get verificationRequiredForSellBanner =>
      'सूची प्रकाशित गर्न र च्याट सुरु गर्न एकपटक आफ्नो मोबाइल नम्बर प्रमाणित गर्नुहोस्।';

  @override
  String get verificationTrustScoreTitle => 'विश्वास स्कोर';

  @override
  String get verificationUnlockedTitle => 'अनलक गरिएका सुविधाहरू';

  @override
  String get verificationUnlockedPhone =>
      '20 सूची प्रकाशित गर्नुहोस् · च्याट सुरु गर्नुहोस् · पढ्न-मात्र PAT बनाउनुहोस्';

  @override
  String get verificationUnlockedBasic =>
      'सामग्री हेर्नुहोस् र सुरक्षित गर्नुहोस् (बेच्न र च्याट गर्न फोन प्रमाणित गर्नुहोस्)';

  @override
  String get verificationPhoneTitle => 'मोबाइल नम्बर';

  @override
  String get verificationPhoneSubtitle =>
      'बेच्न र सन्देश पठाउन आवश्यक छ (Google प्रयोगकर्ताका लागि OTP लिङ्क)';

  @override
  String get verificationVerifyPhoneCta => 'फोन प्रमाणित गर्नुहोस्';

  @override
  String get verificationEmailTitle => 'इमेल ठेगाना';

  @override
  String get verificationEmailSubtitle =>
      '+5 विश्वास स्कोर र खाता पुन: प्राप्ति';

  @override
  String get verificationVerifyEmailCta => 'OTP मार्फत इमेल प्रमाणित गर्नुहोस्';

  @override
  String get verificationGovtIdTitle => 'सरकारी परिचयपत्र (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / राहदानी (+20 विश्वास स्कोर)। मूल परिचयपत्र कहिल्यै भण्डारण गरिँदैन।';

  @override
  String get verificationDealerGstTitle => 'डिलर GST';

  @override
  String get verificationDealerGstSubtitle =>
      'Pro स्टोरफ्रन्ट ब्याज र 200 सक्रिय सूची सीमा';

  @override
  String get verificationPhase3ComingSoon => 'चरण 3 मा आउँदैछ';

  @override
  String get verificationStatusVerified => 'प्रमाणित';

  @override
  String get verificationStatusPending => 'बाँकी';

  @override
  String get verificationStatusRejected => 'अस्वीकृत';

  @override
  String get verificationStatusUnverified => 'अप्रमाणित';

  @override
  String get verificationSendOtp => 'OTP पठाउनुहोस्';

  @override
  String get verificationVerifyOtp => 'कोड प्रमाणित गर्नुहोस्';

  @override
  String get verificationOtpHint => '6-अङ्कको OTP';

  @override
  String verificationResendIn(int sec) {
    return '$sec सेकेन्डमा पुन: पठाउनुहोस्';
  }

  @override
  String get verificationResend => 'OTP पुन: पठाउनुहोस्';

  @override
  String get verificationEmailVerifiedSuccess =>
      'इमेल सफलतापूर्वक प्रमाणित भयो!';

  @override
  String get verificationPhoneVerifiedSuccess => 'फोन नम्बर प्रमाणित भयो!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count प्रयास बाँकी';
  }

  @override
  String get verificationKycStartError =>
      'KYC प्रमाणीकरण सुरु गर्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।';

  @override
  String get verificationKycBrowserError =>
      'प्रमाणीकरण ब्राउजर खोल्न सकिएन। कृपया फेरि प्रयास गर्नुहोस्।';

  @override
  String get verificationManualReviewSubmitted =>
      'प्रमाणीकरण अनुरोध पठाइयो — समीक्षाधीन छ। स्वीकृत भएपछि तपाईंलाई सूचित गरिनेछ।';

  @override
  String get verificationDealerSubmitted =>
      'डिलर प्रमाणीकरण पठाइयो — समीक्षाधीन छ।';

  @override
  String get verificationDealerResubmit => 'पुन: पठाउनुहोस्';

  @override
  String get verificationDealerVerifyCta => 'डिलरको रूपमा प्रमाणित गर्नुहोस्';

  @override
  String get verificationRetry => 'फेरि प्रयास गर्नुहोस्';

  @override
  String get verificationChangeEmail => 'इमेल बदल्नुहोस्';

  @override
  String get verificationChangeNumber => 'नम्बर बदल्नुहोस्';

  @override
  String get verificationDealerSheetTitle => 'डिलर GST / RERA प्रमाणीकरण';

  @override
  String get verificationDealerSheetSubtitle =>
      'Pro स्टोरफ्रन्ट ब्याज र उच्च सूची सीमा अनलक गर्न आफ्नो व्यवसायको विवरण पठाउनुहोस्।';

  @override
  String get verificationDealerBusinessNameLabel => 'व्यवसायको नाम *';

  @override
  String get verificationDealerBusinessNameHint => 'जस्तै Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (ऐच्छिक)';

  @override
  String get verificationDealerGstinHelper =>
      '15-अक्षरको GSTIN ढाँचा (जस्तै 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA दर्ता ID (ऐच्छिक)';

  @override
  String get verificationDealerSubmitting => 'पठाउँदै...';

  @override
  String get verificationDealerSubmitCta => 'प्रमाणीकरणका लागि पठाउनुहोस्';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'सवारी चालक अनुमतिपत्र';

  @override
  String get verificationDocPassport => 'राहदानी';

  @override
  String get verificationIdVerifiedBadge => 'परिचयपत्र प्रमाणित';

  @override
  String get verificationGovtIdSemantic => 'सरकारी परिचयपत्र KYC प्रमाणीकरण';

  @override
  String get verificationGovtIdCardTitle => 'सरकारी परिचयपत्र KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox ले मूल Aadhaar वा PAN नम्बर कहिल्यै सङ्कलन वा भण्डारण गर्दैन। प्रमाणीकरण बाह्य टोकनाइज्ड KYC सत्र मार्फत गरिन्छ।';

  @override
  String get verificationMaskedIdLabel => 'मास्क गरिएको परिचयपत्र';

  @override
  String get verificationTokenRefLabel => 'टोकन सन्दर्भ';

  @override
  String get verificationResumeKycSession =>
      'टोकनाइज्ड KYC सत्र पुन: सुरु गर्नुहोस्';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc मार्फत प्रमाणित गर्नुहोस्';
  }
}
