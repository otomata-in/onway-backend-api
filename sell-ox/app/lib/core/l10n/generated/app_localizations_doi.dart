// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Dogri (`doi`).
class AppLocalizationsDoi extends AppLocalizations {
  AppLocalizationsDoi([String locale = 'doi']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'हाइपरलोकल नक्शा-पैह्ल मार्केटप्लेस';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'खोजो';

  @override
  String get navBrowse => 'ब्राउज़ करो';

  @override
  String get navSell => 'बेचो';

  @override
  String get navDeals => 'सौदे';

  @override
  String get navMe => 'मैं';

  @override
  String get modeAll => 'सारे समान';

  @override
  String get modeRealEstate => 'जमीन-जायदाद';

  @override
  String get modeMotors => 'मोटरां';

  @override
  String get modeGadgets => 'मोबाइल ते गैजेट';

  @override
  String get modeAppliances => 'घर दे उपकरण';

  @override
  String get modeFurniture => 'फर्नीचर ते घर';

  @override
  String get modeFashion => 'फैशन ते जीवनशैली';

  @override
  String get modeHobbies => 'शौक, किताबां ते खेडां';

  @override
  String get modePets => 'पालतू जानवर ते समान';

  @override
  String get modeCommercial => 'व्यापारिक ते औद्योगिक';

  @override
  String get modeFree => 'मुफ्त ते देन-आह्ला';

  @override
  String get actionRetry => 'दोबारा कोशश';

  @override
  String get actionCancel => 'रद्द करो';

  @override
  String get actionConfirm => 'पक्का करो';

  @override
  String get actionSave => 'सेव करो';

  @override
  String get actionApply => 'लागू करो';

  @override
  String get actionReset => 'सब्भ रीसैट करो';

  @override
  String get actionClose => 'बंद करो';

  @override
  String get actionBack => 'पिच्छै';

  @override
  String get actionNext => 'अग्गै';

  @override
  String get actionContinue => 'जारी रक्खो';

  @override
  String get actionSearch => 'खोजो';

  @override
  String get actionFilter => 'फिल्टर';

  @override
  String get actionSort => 'क्रमबद्ध';

  @override
  String get actionShare => 'सांझा करो';

  @override
  String get actionReport => 'रिपोर्ट करो';

  @override
  String get actionApprove => 'मंजूर करो';

  @override
  String get actionReject => 'नामंजूर करो';

  @override
  String get actionListView => 'लिस्ट व्यू';

  @override
  String get actionMapView => 'नक्शा व्यू';

  @override
  String get searchPlaceholder =>
      '\'activa kazhakootam\' जां \'വീട് കഴക്കൂട്ടം\' खोजो';

  @override
  String get searchThisArea => 'इस इलाके च खोजो';

  @override
  String get verdictGreatDeal => 'बढ़िया सौदा';

  @override
  String get verdictFairPrice => 'ठीक कीमत';

  @override
  String get verdictAboveMarket => 'बजार कोला मते';

  @override
  String get verdictOverpriced => 'मते मैह्ंगा';

  @override
  String get verdictUnknown => 'कोई अंदाजा नेईं';

  @override
  String get badgePromoted => 'प्रमोटेड';

  @override
  String get badgeVerified => 'तसदीकशुदा';

  @override
  String get badgeTakenInApp => 'फोटो Sell-Ox च खिच्ची ऐ';

  @override
  String get badgeNegotiable => 'मुल्ल-भाव संभव';

  @override
  String get priceFree => 'मुफ्त';

  @override
  String get pricePerMonthSuffix => '/म्हीना';

  @override
  String get pricePerCentSuffix => '/cent';

  @override
  String get pricePerSqftSuffix => '/sqft';

  @override
  String get pricePerAcreSuffix => '/acre';

  @override
  String distanceMeters(int meters) {
    return '$meters मीटर';
  }

  @override
  String distanceKilometers(String km) {
    return '$km km';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km km दायरा';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'अंदाजन इलाका (~$meters मीटर)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count लिस्टिंगां दिखदियां न',
      one: '1 लिस्टिंग दिखदी ऐ',
      zero: 'इत्थै कोई लिस्टिंग नेईं ऐ',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'हुनें ई';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes मिं पैह्लें';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours घं पैह्लें';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days दिन पैह्लें';
  }

  @override
  String get statusOfflineBanner =>
      'तुस ऑफलाइन ओ। सेव कीती लिस्टिंगां दखाई जा करदियां न।';

  @override
  String get errorGeneric =>
      'किश गड़बड़ होई गेई ऐ। कृपा करियै दोबारा कोशश करो।';

  @override
  String get errorNetwork =>
      'जुड़ने च दिक्कत आई ऐ। अपना इंटरनेट कनैक्शन जांचो।';

  @override
  String get errorUnauthorized => 'जारी रक्खने आस्तै साइन इन करो।';

  @override
  String get errorNotFound => 'तुं\'दे मगदे समान लब्भ नेईं सकया।';

  @override
  String get errorRateLimited =>
      'मते सारियां विनतियां। कृपा करियै थोह्ड़ा इंतजार करो।';

  @override
  String get splashContinueOffline => 'ऑफलाइन जारी रक्खो';

  @override
  String get splashContinueAsGuest => 'महिमान बन्नियै चलो';

  @override
  String get splashTakingLonger => 'जुड़ने च आम कोला मता समां लग्गा करदा ऐ';

  @override
  String get forceUpdateTitle => 'अपडेट दी लोड़ ऐ';

  @override
  String get forceUpdateBody =>
      'मार्केटप्लेस गी सुरक्षित तरीकें कन्नै बरतने आस्तै Sell-Ox दा नमां वर्जन जरूरी ऐ।';

  @override
  String get forceUpdateButton => 'ऐप अपडेट करो';

  @override
  String get suspendedTitle => 'अकाउंट मुअत्तल';

  @override
  String get suspendedBody =>
      'तुं\'दा अकाउंट अस्थायी तौर पर मुअत्तल करी दित्ता गेआ ऐ। जे तुसें गी लगदा ऐ जे एह् गलती ऐ तां साढ़े शिकायत अधिकारी कन्नै संपर्क करो।';

  @override
  String get suspendedContactGrievance => 'शिकायत अधिकारी कन्नै संपर्क करो';

  @override
  String get suspendedBackToGuest => 'महिमान बन्नियै दिक्खो';

  @override
  String get onboardingSkip => 'छड्डो';

  @override
  String get onboardingLanguageTitle => 'अपनी भाशा चुनो';

  @override
  String get onboardingLanguageSubtitle =>
      'तुस इसगी कदें बी सैटिंगां च बदली सकदे ओ।';

  @override
  String get onboardingLocationTitle => 'नेड़े दियां लिस्टिंगां लब्भो';

  @override
  String get onboardingLocationSubtitle =>
      'सिर्फ सामने रहने पर लोकेशन तुं\'दे आसपास 5–15 km दे अंदर लिस्टिंगां दखांदी ऐ। बैकग्राउंड च कदें ट्रैक नेईं हुंदी।';

  @override
  String get onboardingAllowLocation => 'लोकेशन दी इजाजत देओ';

  @override
  String get onboardingUseDefaultArea => 'डिफॉल्ट शैह्र बरतो (बेंगलुरु)';

  @override
  String get onboardingLocalitySearchHint =>
      'शैह्र जां इलाका खोजो (जिमें बेंगलुरु, कोच्चि)';

  @override
  String get onboardingLocationDenied =>
      'लोकेशन दी इजाजत नेईं मिली। थल्लै अपना शैह्र चुनो जां डिफॉल्ट इलाके कन्नै जारी रक्खो।';

  @override
  String get onboardingLocationOpenSettings => 'ऐप सैटिंगां खोलो';

  @override
  String get onboardingLocationOffline =>
      'ऑफलाइन — केरल दे फटाफट इलाके दखाए गे न';

  @override
  String get onboardingLocationEmpty =>
      'कोई मिलदा इलाका नेईं लब्भा। \'Bengaluru\', \'Mumbai\', जां \'Kochi\' आजमाओ।';

  @override
  String get onboardingModesTitle => 'अज्ज तुस केह् तुप्पै करदे ओ?';

  @override
  String get onboardingModesSubtitle =>
      'अपनी होम स्क्रीन गी अपने हिसाब कन्नै बनाने आस्तै इक जां मतियां श्रेणियां चुनो।';

  @override
  String get onboardingAiTitle => 'अपना AI असिस्टेंट जोड़ो';

  @override
  String get onboardingAiSubtitle =>
      'MCP दे जरिये Claude, Gemini, ChatGPT, जां Cursor कोला लिस्टिंगां खोजो, कीमतां दी तुलना करो ते अलर्ट पाओ।';

  @override
  String get onboardingSignInConnectAi => 'साइन इन ते AI जोड़ो';

  @override
  String get onboardingStartExploring => 'खोजना शुरू करो';

  @override
  String get authSignInTitle => 'Sell-Ox च साइन इन करो';

  @override
  String get authSignInSubtitle =>
      'जारी रक्खने आस्तै अपने फोन नंबर जां Google कन्नै तसदीक करो।';

  @override
  String get authReasonDeals =>
      'अपना नंबर सांझा कीते बगैर सुरक्षित चैट करने आस्तै साइन इन करो।';

  @override
  String get authReasonSell => 'लिस्टिंगां पाने आस्तै अपना नंबर तसदीक करो।';

  @override
  String get authReasonDefault =>
      'समान सेव करने, चैट करने ते ऑफर देने आस्तै साइन इन करो।';

  @override
  String get authMobileNumberLabel => 'मोबाइल नंबर';

  @override
  String get authMobileNumberHint => '10 अंकें दा मोबाइल नंबर';

  @override
  String get authMobileNumberInvalid => 'इक सही मोबाइल नंबर दर्ज करो।';

  @override
  String get authSendOtp => '6-अंकें दा OTP भेजो';

  @override
  String get authSendingOtp => 'कोड भेज्या जा करदा ऐ...';

  @override
  String get authOr => 'जां';

  @override
  String get authContinueWithGoogle => 'Google कन्नै जारी रक्खो';

  @override
  String get authGoogleUnavailable => 'इस बिल्ड पर Google साइन-इन सैट नेईं ऐ।';

  @override
  String get authDpdpNotice =>
      'जारी रक्खने पर तुस Sell-Ox दियां शर्तां ते गोपनीयता नीति (DPDP एक्ट मुताबिक) गी मंजूर करदे ओ।';

  @override
  String get authOtpTitle => 'अपना नंबर तसदीक करो';

  @override
  String authOtpSentTo(String phone) {
    return '$phone पर भेज्या गेआ 6-अंकें दा कोड दर्ज करो';
  }

  @override
  String get authOtpVerifyButton => 'तसदीक करो ते अग्गै वधो';

  @override
  String get authOtpVerifying => 'तसदीक होआ करदी ऐ...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds सेकेंड च OTP दोबारा भेजो';
  }

  @override
  String get authOtpResendButton => 'OTP दोबारा भेजो';

  @override
  String authOtpExpiresIn(String time) {
    return 'कोड $time च खत्म होई जाग';
  }

  @override
  String get authOtpExpired =>
      'OTP दी म्याद मुक्की गेई ऐ। कृपा करियै नमां कोड मंगो।';

  @override
  String get authOtpInvalid => 'गलत कोड। कृपा करियै दोबारा कोशश करो।';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'गलत कोड। $remaining कोशशां बाकी न।';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'OTP दियां मतियां कोशशां होई गेइयां। $seconds सेकेंड च दोबारा कोशश करो जां Google बरतो।';
  }

  @override
  String get authUseGoogleInstead => 'इसदे बजाए Google साइन-इन बरतो';

  @override
  String get authNoInternet =>
      'इंटरनेट कनैक्शन नेईं ऐ। साइन इन करने आस्तै जुड़ो।';

  @override
  String get placeholderComingSoon => 'इस चरण च छेती औआ करदा ऐ।';

  @override
  String get navExploreSemantic => 'खोजो नक्शा टैब';

  @override
  String get navBrowseSemantic => 'ब्राउज़ लिस्ट टैब';

  @override
  String get navSellSemantic => 'लिस्टिंग बनाओ (बेचो)';

  @override
  String get navDealsSemantic => 'सौदे टैब';

  @override
  String get navMeSemantic => 'मैं प्रोफाइल टैब';

  @override
  String get actionEdit => 'संपादित करो';

  @override
  String get actionDelete => 'मटाओ';

  @override
  String get actionViewAll => 'सब्भ दिक्खो';

  @override
  String get actionChat => 'चैट करो';

  @override
  String get actionMakeOffer => 'ऑफर देओ';

  @override
  String get actionClear => 'साफ करो';

  @override
  String get actionDone => 'होई गेआ';

  @override
  String get actionCopy => 'कॉपी करो';

  @override
  String get actionCopied => 'कॉपी होई गेआ';

  @override
  String get actionSignIn => 'साइन इन';

  @override
  String get actionSignOut => 'साइन आउट';

  @override
  String get statusLoading => 'लोड होआ करदा ऐ...';

  @override
  String get statusEmpty => 'दखाने आस्तै हूनें किश नेईं ऐ';

  @override
  String get statusOfflineShort => 'ऑफलाइन';

  @override
  String get statusDraft => 'ड्राफ्ट';

  @override
  String get statusSold => 'बिकी गेआ';

  @override
  String get statusReserved => 'राखवां';

  @override
  String get statusExpired => 'म्याद मुक्की';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count अनपढ़े सुनेहे',
      one: '1 अनपढ़ेआ सुनेहा',
      zero: 'कोई अनपढ़ेआ सुनेहा नेईं',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count बकाया मंजूरियां',
      one: '1 बकाया मंजूरी',
      zero: 'कोई बकाया मंजूरी नेईं',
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
      zero: 'कोई फोटो नेईं',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI कार्रवाई मंजूरियां';

  @override
  String get agentActionsSubtitle =>
      'तुं\'दे जुड़े AI असिस्टेंट पास्सेआ मंगी गेई कार्रवाईयां दी समीक्षा ते मंजूरी करो।';

  @override
  String get assistantTitle => 'Sell-Ox असिस्टेंट';

  @override
  String get assistantSubtitle =>
      'लिस्टिंगां लब्भने, कीमतां दी तुलना करने जां अलर्ट लाने आस्तै अंग्रेजी जां मलयालम च पुच्छो।';

  @override
  String get searchImageTitle => 'फोटो खोज';

  @override
  String get searchImageSubtitle =>
      'नेड़े दियां मिलदियां-जुलदियां लिस्टिंगां लब्भने आस्तै फोटो खिच्चो जां चुनो।';

  @override
  String get sellVerifyPhonePrompt =>
      'लिस्टिंग पाने कोला पैह्लें अपना फोन नंबर तसदीक करो।';

  @override
  String get offerTitle => 'ऑफर';

  @override
  String get offerSendTitle => 'ऑफर देओ';

  @override
  String get offerCounterTitle => 'काउंटर ऑफर';

  @override
  String get offerAmountLabel => 'ऑफर रकम (₹)';

  @override
  String get offerAmountHint => 'अपनी ऑफर कीमत दर्ज करो';

  @override
  String get offerAmountInvalid => 'सही ऑफर रकम दर्ज करो।';

  @override
  String get offerMessageHint => 'बेचने आह्ले आस्तै ऐच्छिक टिप्पणी';

  @override
  String get offerSubmitButton => 'ऑफर भेजो';

  @override
  String get offerCounterButton => 'काउंटर';

  @override
  String get offerAcceptButton => 'ऑफर मंजूर करो';

  @override
  String get offerRejectButton => 'ऑफर ठुकराओ';

  @override
  String get offerWithdrawButton => 'ऑफर वापस लैओ';

  @override
  String get offerStatusPending => 'बकाया';

  @override
  String get offerStatusAccepted => 'मंजूर';

  @override
  String get offerStatusRejected => 'ठुकराया';

  @override
  String get offerStatusCountered => 'काउंटर कीता';

  @override
  String get offerStatusWithdrawn => 'वापस लैता';

  @override
  String get offerStatusExpired => 'म्याद मुक्की';

  @override
  String offerExpiresIn(String time) {
    return 'ऑफर $time च खत्म होई जाग';
  }

  @override
  String get offerSentConfirmation => 'बेचने आह्ले गी ऑफर भेजी दित्ता गेआ ऐ।';

  @override
  String get offerAcceptedConfirmation =>
      'ऑफर मंजूर होई गेआ। चैट च सुरक्षित तरीकें कन्नै पिकअप तय करो।';

  @override
  String get offerEmptyState => 'हूनें तकर कोई ऑफर नेईं ऐ।';

  @override
  String get fairPriceTitle => 'ठीक कीमत दा अंदाजा';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'आम रेंज: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'बजार मध्यांक: $median';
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
      other: 'तुलना आह्लियां $count लिस्टिंगां पर आधारित',
      one: 'तुलना आह्ली 1 लिस्टिंग पर आधारित',
      zero: 'तुलना आह्ली कोई लिस्टिंग नेईं',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'भरोसेमंद अंदाजे आस्तै नेड़े दा काफी डेटा नेईं ऐ।';

  @override
  String get fairPriceDisclaimer =>
      'अंदाजे नेड़े दियां हालिया मिलदियां-जुलदियां लिस्टिंगां पर आधारित न ते हालत मुताबिक वक्ख होई सकदे न।';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'बजार मध्यांक कोला $percent% घट्ट';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'बजार मध्यांक कोला $percent% मता';
  }

  @override
  String get assistantInputHint => 'अंग्रेजी जां मलयालम च किश बी पुच्छो...';

  @override
  String get assistantSendSemantic => 'असिस्टेंट गी सुनेहा भेजो';

  @override
  String get assistantThinking => 'सोच्चा करदा ऐ...';

  @override
  String get assistantClearChat => 'चैट साफ करो';

  @override
  String get assistantError =>
      'असिस्टेंट हुन जवाब नेईं देई सकया। कृपा करियै दोबारा कोशश करो।';

  @override
  String get assistantWelcome =>
      'नमस्ते! मैं तुं\'दे आस्तै नेड़े दियां लिस्टिंगां खोज सकदा आं, ठीक कीमत जांची सकदा आं, जां अलर्ट लाई सकदा आं।';

  @override
  String get assistantSuggestionNearby => 'नेड़े स्कूटर लब्भो';

  @override
  String get assistantSuggestionFairPrice => 'क्या एह् कीमत ठीक ऐ?';

  @override
  String get assistantSuggestionAlert => 'कीमत घट्ट होने पर अलर्ट करो';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count मिलदियां लिस्टिंगां लब्भियां',
      one: '1 मिलदी लिस्टिंग लब्भी',
      zero: 'कोई मिलदी लिस्टिंग नेईं लब्भी',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'मंजूरी दा इंतजार';

  @override
  String get agentActionStatusApproved => 'मंजूर';

  @override
  String get agentActionStatusRejected => 'नामंजूर';

  @override
  String get agentActionStatusExpired => 'म्याद मुक्की';

  @override
  String get agentActionStatusExecuted => 'पूरा होई गेआ';

  @override
  String get agentActionConfirmApprove => 'क्या एह् AI कार्रवाई मंजूर करनी ऐ?';

  @override
  String get agentActionConfirmReject => 'क्या एह् AI कार्रवाई नामंजूर करनी ऐ?';

  @override
  String get agentActionEmpty =>
      'तुं\'दी मंजूरी आस्तै कोई AI कार्रवाई बकाया नेईं ऐ।';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName पास्सेआ मंगी गेई';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time च खत्म होई जाग';
  }

  @override
  String get agentActionHitlNotice =>
      'जुड़े AI असिस्टेंटां पास्सेआ लिखने आह्लियां कार्रवाईयां आस्तै हमेशा तुं\'दी खुद दी मंजूरी जरूरी ऐ।';

  @override
  String get boostTitle => 'लिस्टिंग बूस्ट करो';

  @override
  String get boostSubtitle =>
      'प्रमोटेड जगह कन्नै नेड़े दे मते खरीदने आह्लें तकर पुज्जो।';

  @override
  String get boostPlan3Days => '3-दिन बूस्ट';

  @override
  String get boostPlan7Days => '7-दिन बूस्ट';

  @override
  String get boostPlanTop7Days => 'टॉप स्लॉट (7 दिन)';

  @override
  String get boostCheckoutCta => 'भुगतान आस्तै अग्गै वधो';

  @override
  String get boostActiveLabel => 'बूस्ट चालू ऐ';

  @override
  String boostExpiresOn(String date) {
    return 'बूस्ट $date गी मुक्कग';
  }

  @override
  String get boostFairnessCapNote =>
      'बराबरी दी सीमा: हर पेज पर मते कोला मतियां 2 प्रमोटेड लिस्टिंगां।';

  @override
  String get nudgePriceDropTitle => 'कीमत घट्ट करने दा सुझाव';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'नेड़े दे मते खरीदने आह्लें गी खिच्चने आस्तै अपनी कीमत $suggestedPrice तकर घट्ट करो।';
  }

  @override
  String get nudgePriceDropApply => 'कीमत लागू करो';

  @override
  String get nudgePriceDropDismiss => 'हटाओ';

  @override
  String get scamShieldTitle => 'ठगी शील्ड चेतावनी';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox पर सुरक्षित रवो। समान दिक्खने कोला पैह्लें कदें बी एडवांस पैसा नेईं देओ जां OTP सांझा नेईं करो।';

  @override
  String get scamShieldOffPlatformPayment =>
      'ऐप दे बाह्र जां शक्की लिंकें जरिये भुगतान करने दियां विनतियां कोला सचेत रवो।';

  @override
  String get scamShieldOtpWarning =>
      'अपना OTP, UPI PIN, जां बैंक ब्यौरा कदें बी किसे कन्नै सांझा नेईं करो।';

  @override
  String get scamShieldAdvanceWarning =>
      'गैर-तसदीकशुदा समानें आस्तै एडवांस जमा जां कूरियर फीस भेजने कोला बचो।';

  @override
  String get scamShieldReportButton => 'शक्की गतिविधि दी रिपोर्ट करो';

  @override
  String get scamShieldSafetyTipsButton => 'सुरक्षा टिप्स';

  @override
  String get scamShieldDismissButton => 'समझी गेआ';

  @override
  String get quietHoursTitle => 'शांत समें';

  @override
  String get quietHoursSubtitle =>
      'जदूं तुस आराम करदे ओ तां गैर-जरूरी सूचनां बंद रक्खो।';

  @override
  String get quietHoursToggleLabel => 'शांत समें चालू करो';

  @override
  String get quietHoursStartLabel => 'शुरू होने दा समां';

  @override
  String get quietHoursEndLabel => 'खत्म होने दा समां';

  @override
  String quietHoursActiveHint(String time) {
    return '$time तकर सूचनां बंद रौंह्गियां';
  }

  @override
  String get quietHoursSaved => 'शांत समें अपडेट होई गे।';

  @override
  String get lowDataModeTitle => 'घट्ट-डेटा मोड';

  @override
  String get lowDataModeSubtitle =>
      'धीमे कनैक्शन पर मोबाइल डेटा दी बरतो घट्ट करो।';

  @override
  String get lowDataModeToggleLabel => 'घट्ट-डेटा मोड चालू करो';

  @override
  String get lowDataModeDescription =>
      'घट्ट रेजोल्यूशन आह्लियां फोटो लोड करदा ऐ, वीडियो ऑटोप्ले बंद करदा ऐ ते नक्शे दियां टाइलां मता समां कैश करदा ऐ।';

  @override
  String get oauthClientsTitle => 'जुड़े AI असिस्टेंट';

  @override
  String get oauthClientsSubtitle =>
      'अपने Sell-Ox अकाउंट कन्नै जुड़े बाह्री ऐपें दा प्रबंधन करो।';

  @override
  String get oauthClientsEmpty => 'हूनें तकर कोई AI असिस्टेंट नेईं जुड़ेआ ऐ।';

  @override
  String get oauthClientDisconnect => 'डिस्कनैक्ट करो';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return 'क्या $clientName गी डिस्कनैक्ट करना ऐ? इसदी तुं\'दे अकाउंट तकर पुज्ज फौरन खत्म होई जाग।';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'आखरी बार $time गी बरतेआ गेआ';
  }

  @override
  String get oauthScopeWriteBadge => 'लिखने दी पुज्ज';

  @override
  String get oauthScopeListingsWrite => 'लिस्टिंगां ड्राफ्ट ते संपादित करो';

  @override
  String get oauthScopeOffersWrite => 'ऑफर तैयार करो';

  @override
  String get oauthScopeAlertsWrite => 'अलर्ट प्रबंधित करो';

  @override
  String get videoTitle => 'छोटी वीडियो';

  @override
  String get videoAddButton => 'छोटी वीडियो जोड़ो';

  @override
  String get videoRecordButton => 'वीडियो रिकॉर्ड करो';

  @override
  String get videoPickButton => 'गैलरी चों चुनो';

  @override
  String videoDurationLimitHint(int seconds) {
    return '$seconds सेकेंड तकर दी छोटी वीडियो';
  }

  @override
  String get videoUploading => 'वीडियो अपलोड होआ करदी ऐ...';

  @override
  String get videoProcessing => 'वीडियो प्रोसेस होआ करदी ऐ...';

  @override
  String get videoReady => 'वीडियो तैयार ऐ';

  @override
  String get videoRemoveButton => 'वीडियो हटाओ';

  @override
  String get videoPlaySemantic => 'वीडियो चलाओ';

  @override
  String get videoPauseSemantic => 'वीडियो रोको';

  @override
  String get videoMuteSemantic => 'वीडियो म्यूट करो';

  @override
  String get videoUnmuteSemantic => 'वीडियो अनम्यूट करो';

  @override
  String videoErrorTooLong(int seconds) {
    return 'वीडियो $seconds सेकेंड जां इस कोला छोटी होनी चाहिदी ऐ।';
  }

  @override
  String get videoErrorUploadFailed =>
      'वीडियो अपलोड नेईं होई सकी। कृपा करियै दोबारा कोशश करो।';

  @override
  String get languagePickerTitle => 'भाशा चुनो';

  @override
  String get languageSearchHint => 'भाशा खोजो';

  @override
  String get languageBetaBadge => 'बीटा';

  @override
  String get languageListingNote =>
      'लिस्टिंगां अंग्रेजी च लिखियां जंदियां न। श्रेणियां ते लेबल तुं\'दी भाशा मुताबिक रौंह्दे न।';

  @override
  String get languageComingSoonHeader => 'छेती औआ करदा ऐ';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language छेती औआ करदी ऐ — फिलहाल $fallback दखाई जा करदी ऐ।';
  }

  @override
  String get agentActionsAppBarTitle => 'एजेंट एक्शन इनबाक्स';

  @override
  String get agentActionsAll => 'सारे';

  @override
  String get agentActionsPending => 'बाकी';

  @override
  String get agentActionsApproved => 'मंजूर';

  @override
  String get agentActionsRejected => 'रद्द';

  @override
  String get agentActionsExpired => 'मियाद मुक्की';

  @override
  String get agentActionsEmptyState =>
      'हुन मंजूरी दा इंतजार करदा कोई एजेंट एक्शन नेईं ऐ।';

  @override
  String get agentActionsApprove => 'मंजूर करो';

  @override
  String get agentActionsEditAndApprove => 'एडिट ते मंजूर';

  @override
  String get agentActionsReject => 'रद्द करो';

  @override
  String get agentActionsCancel => 'रद्द करो';

  @override
  String get agentActionsRefresh => 'ताजा करो';

  @override
  String get agentActionsDismiss => 'बंद करो';

  @override
  String get agentActionsStaleBannerTitle =>
      'एक्शन दी हालत बदली गेई ऐ (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'मंजूर करने कोला पैह्ले जांचो ते एडिट करो';

  @override
  String get agentActionsProposedChanges => 'प्रस्तावित बदलाव';

  @override
  String get agentActionsInvalidAmount => 'सही पाज़िटिव INR रकम भरो';

  @override
  String get agentActionsBefore => 'पैह्ले';

  @override
  String get agentActionsAfter => 'बाद च';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count बाकी';
  }

  @override
  String get agentActionsCountdownExpired => 'मियाद मुक्की';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '${hours}h ${minutes}m बाकी';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '${minutes}m ${seconds}s बाकी';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '${seconds}s बाकी';
  }

  @override
  String get aiConnectAppBarTitle => 'अपना AI जोड़ो (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT जां Cursor दे अंदर Sell-Ox दा इस्तेमाल करो';

  @override
  String get aiConnectHeroSubhead =>
      'अपने AI कोला Technopark दे नेड़े प्लाटें बारे पुच्छो, बाइकां दी तुलना करो, जां असली बेले च सही कीमत चैक करो।';

  @override
  String get aiConnectTryAskingTitle => 'अपने AI कोला पुच्छी दिक्खो';

  @override
  String get aiConnectCopiedToast => 'क्लिपबोर्ड पर कापी होई गेआ';

  @override
  String get aiConnectServerOnline => 'सर्वर आनलाइन ऐ';

  @override
  String get aiConnectServerOffline => 'सर्वर आफलाइन ऐ';

  @override
  String get aiConnectCopyUrl => 'URL कापी करो';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return '$used / $limit अज्ज दी कालां ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'रोज़ सबेरे 05:30 IST पर रीसैट हुंदा ऐ';

  @override
  String get aiConnectShowOnceTitle =>
      'इस टोकन गी हुन कापी करो — एह् दोबारा नेईं दस्सेआ जाह्ग';

  @override
  String get aiConnectShowOnceBody =>
      'तुं\'दी सुरक्षा आस्तै, Sell-Ox सिर्फ़ इक-तरफा SHA-256 हैश सेव करदा ऐ।';

  @override
  String get aiConnectCopyToken => 'टोकन कापी करो';

  @override
  String get aiConnectDismiss => 'बंद करो';

  @override
  String get aiConnectConfigSnippetsTitle => '1-टैप क्लाइंट कान्फिग स्निपेट';

  @override
  String get aiConnectCopyConfig => 'कान्फिग कापी करो';

  @override
  String get aiConnectPatSectionTitle => 'पर्सनल एक्सेस टोकन (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT बनाओ';

  @override
  String get aiConnectNoTokensYet =>
      'अजे कोई टोकन नेईं ऐ। अपना AI क्लाइंट जोड़ने आस्तै इक सिर्फ़-पढ़ने आह्ला PAT बनाओ।';

  @override
  String get aiConnectRevoke => 'रद्द करो';

  @override
  String get aiConnectRevokeAllTitle => 'सारी AI पहुंच रद्द करो';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'हर AI क्लाइंट दे सारे चाल्ली PAT टोकन फौरन अमान्य करो।';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'सारे AI टोकन रद्द करने न?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'हर जुड़े दा AI क्लाइंट फौरन पहुंच खो देग (401 UNAUTHORIZED)।';

  @override
  String get aiConnectCancel => 'रद्द करो';

  @override
  String get aiConnectConfirm => 'पक्का करो';

  @override
  String get aiConnectAuditTitle => 'MCP आडिट लाग';

  @override
  String get aiConnectAuditEmpty =>
      'अजे कोई AI टूल गतिविधि नेईं ऐ — उप्पर दित्ता कान्फिग कापी करो ते अपने AI कोला Sell-Ox बारे पुच्छो!';

  @override
  String get aiConnectLoadMore => 'होर लोड करो';

  @override
  String get aiConnectCreatePatTitle => 'पर्सनल एक्सेस टोकन बनाओ';

  @override
  String get aiConnectTokenLabel => 'टोकन लेबल';

  @override
  String get aiConnectTokenLabelHint => 'मसलन Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'स्कोप (फेज़ 1 सिर्फ़-पढ़ने आस्तै)';

  @override
  String get aiConnectPhase2Badge => 'फेज़ 2';

  @override
  String get aiConnectExpiryLabel => 'मियाद';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days दिन';
  }

  @override
  String get aiConnectAllTools => 'सारे';

  @override
  String get aiConnectNeverUsed => 'कदे इस्तेमाल नेईं होआ';

  @override
  String get aiConnectRefresh => 'ताजा करो';

  @override
  String get aiConnectConnectedOauthTitle => 'जुड़े दे OAuth 2.1 क्लाइंट';

  @override
  String get aiConnectScopeListingsReadLabel => 'लिस्टिंगां पढ़ो';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'सार्वजनिक लिस्टिंगां तोलो, दिक्खो, तुलना करो ते जांचो।';

  @override
  String get aiConnectScopeMarketReadLabel => 'बजार आंकड़े पढ़ो';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'सही कीमत दायरे, इलाके दे औसत ते कीमत दे रुझान।';

  @override
  String get aiConnectScopeAccountReadLabel => 'मेरा अकाउंट पढ़ो';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'अपनी सेव कीतियां चीजां, अलर्ट ते लिस्टिंग सारांश दिक्खो।';

  @override
  String get aiConnectScopeListingsWriteLabel => 'लिस्टिंगां लिखो';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'लिस्टिंगां दा ड्राफ्ट बनाओ, अपडेट करो, प्रकाशित करो जां बिकी दी निशानदेही करो (HITL मंजूरी)।';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'अलर्ट संभालो';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'सेव कीतियां खोजां ते वाचलिस्ट आइटम बनाओ जां रोको।';

  @override
  String get aiConnectScopeOffersWriteLabel => 'आफर भेजो';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'तुं\'दी साफ मंजूरी दे बाद आफर दा प्रस्ताव रक्खो।';

  @override
  String get aiConnectStarterPlotsTitle => 'बढ़िया कीमत दे प्लाट';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam दे 5 km दे अंदर ₹60 लक्ख कोला घट्ट कीमत आह्ले बढ़िया रिहायशी प्लाट लब्भो ते प्रति cent कीमत दी तुलना करो।';

  @override
  String get aiConnectStarterScooterTitle => 'स्कूटर कीमत जांच';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram च ₹55,000 कोला घट्ट कीमत दे Honda Activa लिस्टिंगें दी तुलना करो ते बढ़िया डीलां दस्सो।';

  @override
  String get aiConnectStarterLaptopTitle => 'नेड़े लैपटाप डील';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom जां Kowdiar दे नेड़े ₹45,000 कोला घट्ट कीमत ते 16 GB RAM आह्ले वेरिफाइड लैपटाप दस्सो।';

  @override
  String get aiConnectOauthEmpty => 'अजे कोई OAuth 2.1 क्लाइंट जुड़दा नेईं ऐ।';

  @override
  String get aiConnectOauthDisconnect => 'अलग करो';

  @override
  String get aiConnectOauthWriteNotice =>
      'लिखने दे स्कोप आस्तै तुं\'दी साफ HITL मंजूरी जरूरी ऐ।';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'हमेसा पुच्छो (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'हर लिखने आह्ली टूल काल तुं\'दी जांच आस्तै इक बाकी HITL प्रस्ताव बनांदी ऐ।';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'घट्ट-जोखम काम मंजूर करो (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING ते ASK_QUESTION अपने-आप मंजूर हुंदे न; बड्डे बदलावें आस्तै अजे बी मंजूरी जरूरी ऐ।';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'लिखने दी कदे इजाज़त नेईं (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'इस MCP क्लाइंट कोला सारियां लिखने/बदलाव आह्लियां टूल कालां रोकदा ऐ (सिर्फ़-पढ़ने दी पहुंच)।';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName आस्तै MCP मंजूरी नीति';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP मंजूरी नीति';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'चेतावनी (NEVER_ALLOW): $clientName कोला आउने आह्लियां सारियां लिखने ते बदलाव आह्लियां टूल कालां बगैर HITL प्रस्ताव कतार च पाए फौरन रद्द कर दित्तियां जाङन।';
  }

  @override
  String get alertsTitle => 'सेव कीतियां खोजां ते अलर्ट';

  @override
  String get alertsSettingsTooltip => 'अलर्ट पसंदां';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit चों $used अलर्ट वर्ते गे';
  }

  @override
  String get alertsQuotaReached =>
      'अलर्ट दी सीमा पूरी होई गेई — कोई अनवर्ती खोज मटाओ जां अपग्रेड करो';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km दा दायरा';
  }

  @override
  String get alertsPolygonBadge => 'खेंचे दा इलाका';

  @override
  String alertsNewMatches(int count) {
    return '$count नवे';
  }

  @override
  String get alertsPausedLabel => 'रोके दा';

  @override
  String get alertsFrequencyInstant => 'तुरंत';

  @override
  String get alertsFrequencyDaily => 'रोज़ाना';

  @override
  String get alertsFrequencyWeekly => 'हफ्ते च इक बार';

  @override
  String get alertsFrequencyOff => 'बंद';

  @override
  String get alertsFrequencyUnknown => 'अज्ञात';

  @override
  String get alertsFrequencyInstantDesc => 'मिलान होंदे गै सूचना भेजो।';

  @override
  String get alertsFrequencyDailyDesc => 'हर दिन इक सारांश।';

  @override
  String get alertsFrequencyWeeklyDesc => 'हर हफ्ते इक सारांश।';

  @override
  String get alertsFrequencyOffDesc => 'रोके दा — कोई सूचना नेईं भेजी जाग।';

  @override
  String get alertsViewMatches => 'मिलान दिक्खो';

  @override
  String get alertsShowOnMap => 'नक्शा';

  @override
  String get alertsRename => 'नां बदलो';

  @override
  String get alertsRenameTitle => 'अलर्ट दा नां बदलो';

  @override
  String get alertsNameFieldLabel => 'अलर्ट दा नां';

  @override
  String get alertsDelete => 'मटाओ';

  @override
  String get alertsDeleteTitle => 'सेव कीती खोज मटाओ?';

  @override
  String get alertsDeleteMessage => 'इस खोज आस्तै अलर्ट मिलने बंद होई जाङन।';

  @override
  String get alertsSave => 'सेव करो';

  @override
  String get alertsCancel => 'रद्द करो';

  @override
  String get alertsEmptyTitle => 'कोई सेव खोज अलर्ट नेईं';

  @override
  String get alertsEmptySubtitle =>
      'तुरंत अलर्ट पाने आस्तै एक्सप्लोर जां ब्राउज च फिल्टर करो ते खोज सेव करो पर टैप करो।';

  @override
  String get alertsExploreMap => 'नक्शा दिक्खो';

  @override
  String get alertsLoadError => 'सेव कीतियां खोजां लोड नेईं होई सकियां';

  @override
  String get alertsUpdateError => 'अलर्ट अपडेट नेईं होई सकेआ';

  @override
  String get alertsRetry => 'दोबारा कोशश करो';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'बहुभुज इलाके दा प्रिव्यू ($count कोने)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'इलाके दा प्रिव्यू';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI सहायक';

  @override
  String get assistantComposerHint =>
      'लिस्टिंगां, सही कीमत जां आफर बारे पुच्छो...';

  @override
  String get assistantSend => 'भेजो';

  @override
  String get assistantStop => 'रोको';

  @override
  String get assistantAskAiTitle => 'AI कोला पुच्छो';

  @override
  String get assistantAskAiSubtitle =>
      'तुं\'दे चाल्ली मोड, थाह्र ते भाशा दी जाणकारी रक्खदा ऐ।';

  @override
  String get assistantListingContextPrefix => 'लिस्टिंग:';

  @override
  String get assistantClearScope => 'साफ़ करो';

  @override
  String get assistantApprovalRequired => 'मंजूरी जरूरी ऐ';

  @override
  String get assistantApprove => 'मंजूर करो';

  @override
  String get assistantReject => 'रद्द करो';

  @override
  String get assistantApproved => 'मंजूर होई गेआ';

  @override
  String get assistantRejected => 'रद्द होई गेआ';

  @override
  String get assistantToolRunning => 'चल्ला दा ऐ...';

  @override
  String get assistantToolDone => 'होई गेआ';

  @override
  String get assistantToolFailed => 'नाकाम होआ';

  @override
  String get assistantViewListing => 'दिक्खो';

  @override
  String get assistantRetry => 'दोबारा कोशश करो';

  @override
  String get assistantStreaming => 'सोचा दा ऐ...';

  @override
  String get assistantSendOfferLabel => 'आफर भेजो';

  @override
  String get assistantAskSellerLabel => 'बेचने आह्ले कोला सवाल पुच्छो';

  @override
  String get assistantDefaultFairDealsLabel => 'नेड़े बढ़िया डील';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'हुन मेरे नेड़े बढ़िया-डील आह्लियां लिस्टिंगां दस्सो।';

  @override
  String get assistantDefaultCompareLabel => 'वधिया विकल्पां दी तुलना';

  @override
  String get assistantDefaultComparePrompt =>
      'इस मोड च कीमत ते मूल्य दे हसाबै कन्नै शीर्ष 3 लिस्टिंगें दी तुलना करो।';

  @override
  String get assistantDefaultDraftOfferLabel => 'आफर दा ड्राफ्ट बनाओ';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'जेह्ड़ी लिस्टिंग मिगी पसंद ऐ, उस आस्तै सही आफर तैयार करने च मेरी मदद करो।';

  @override
  String get browseFilters => 'फिल्टर';

  @override
  String get browseSort => 'क्रमबद्ध';

  @override
  String get browseMapView => 'नक्शा';

  @override
  String get browseResetAll => 'सब्भ रीसेट करो';

  @override
  String get browseAllCategories => 'सारे';

  @override
  String get browseGridTooltip => 'ग्रिड दृश्य';

  @override
  String get browseListTooltip => 'लिस्ट दृश्य';

  @override
  String get browseEmptyTitle => 'इन्हैं फिल्टरां आस्तै कोई मिलान नेईं';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'हुन $radiusKm km दे अंदर कोई लिस्टिंग नेईं लब्भी।';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'हुन $areaLabel च कोई लिस्टिंग नेईं लब्भी।';
  }

  @override
  String get browseAllIndiaLabel => 'सारा भारत';

  @override
  String get browseWidenRadius => 'दायरा बधाओ';

  @override
  String get browseClearFilters => 'फिल्टर साफ करो';

  @override
  String get browseRetry => 'दोबारा कोशश करो';

  @override
  String get browseRetryLoadMore => 'होर लोड करने आस्तै दोबारा कोशश करो';

  @override
  String get browseEndOfFeed => 'तुस सारी मिलदियां लिस्टिंगां दिक्खी लइयां न';

  @override
  String get browseOfflineBanner =>
      'ऑफलाइन — सेव कीतियां लिस्टिंगां दिखाइयां जा करदियां न';

  @override
  String get browseErrorLoading => 'हुन लिस्टिंगां लोड नेईं होई सकियां';

  @override
  String get browseSelectCategoryHint => 'खास फिल्टरां आस्तै उप-श्रेणी चुनो';

  @override
  String browseResultsCount(int count) {
    return '$count नतीजे';
  }

  @override
  String get browseSortNewest => 'सब्भनें कोला नवां';

  @override
  String get browseSortNearest => 'सब्भनें कोला नेड़े';

  @override
  String get browseSortPriceAsc => 'मुल्ल: घट्ट कोला ज़्यादा';

  @override
  String get browseSortPriceDesc => 'मुल्ल: ज़्यादा कोला घट्ट';

  @override
  String get browseSortRelevance => 'प्रासंगिकता';

  @override
  String get browseSortBestValue => 'बढ़िया मुल्ल';

  @override
  String get browseSortMostSaved => 'सब्भनें कोला ज़्यादा सेव';

  @override
  String get browseSortSubtitleBestValue =>
      'सही मुल्ल, दूरी ते भरोसे दे हिसाब कन्नै संतुलित';

  @override
  String get browseSortSubtitleNewest => 'सब्भनें कोला हालिया पोस्ट पैहलें';

  @override
  String get browseSortSubtitleNearest =>
      'सब्भनें कोला नेड़े दी लिस्टिंगां पैहलें';

  @override
  String get browseSortSubtitlePriceAsc => 'सब्भनें कोला घट्ट मुल्ल पैहलें';

  @override
  String get browseSortSubtitlePriceDesc => 'सब्भनें कोला ज़्यादा मुल्ल पैहलें';

  @override
  String get browseSortSubtitleRelevance =>
      'सब्भनें कोला बढ़िया शब्द मिलान पैहलें';

  @override
  String get browseSortSubtitleMostSaved =>
      'खरीदने आह्लें आस्तै सब्भनें कोला ज़्यादा सेव कीतियां';

  @override
  String get browseRailRecentlyViewed => 'हालिया दिक्खियां';

  @override
  String get browseRailBecauseYouSaved => 'क्योंकि तुस सेव कीता';

  @override
  String get browseReset => 'रीसेट करो';

  @override
  String get browseDistanceAndArea => 'दूरी ते इलाका';

  @override
  String get browseOffAnyArea => 'बंद (कोई बी इलाका)';

  @override
  String get browseListingType => 'लिस्टिंग दी किस्म';

  @override
  String get browseListingTypeSale => 'बिक्री';

  @override
  String get browseListingTypeRent => 'किराया';

  @override
  String get browseListingTypeFree => 'मुफ्त';

  @override
  String get browseCondition => 'हालत';

  @override
  String get browseByCategory => 'श्रेणी दे हिसाब कन्नै दिक्खो';

  @override
  String get browsePickSubCategoryHint =>
      'होर खास फिल्टरां आस्तै उप-श्रेणी चुनो';

  @override
  String get browseApplyFilters => 'फिल्टर लागू करो';

  @override
  String get browseDistance => 'दूरी';

  @override
  String compareTitleWithCount(int count) {
    return 'तुलना ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'पैमाना';

  @override
  String get compareDiffOnlyLabel => 'सिरफ फर्क दस्सो';

  @override
  String get compareCrossModeWarning =>
      'वक्ख-वक्ख मोड दी चीज़ां दी तुलना होआ करदी ऐ — सांझी कीमत, दूरी ते भरोसे दे पैमाने दस्से जा करदे न।';

  @override
  String get compareMaxFourToast =>
      'इक बारी च बद्ध कोला बद्ध 4 चीज़ां दी तुलना होई सकदी ऐ';

  @override
  String get compareCrossModeToast => 'वक्ख मोड दी चीज़ जोड़ी गेदी ऐ';

  @override
  String get compareCopyAiPrompt => 'AI प्रॉम्प्ट कॉपी करो';

  @override
  String get comparePromptCopied =>
      'Claude / ChatGPT आस्तै प्रॉम्प्ट कॉपी होई गेआ';

  @override
  String get compareClearTray => 'साफ करो';

  @override
  String get compareEmptyTitle =>
      'साथ-साथ तुलना आस्तै 2 कोला 4 लिस्टिंगां चुनो';

  @override
  String get compareEmptySubtitle =>
      'इत्थै जोड़ने आस्तै किसी बी लिस्टिंग पर तुलना आइकन दबाओ।';

  @override
  String get compareBrowseListings => 'लिस्टिंगां दिक्खो';

  @override
  String get compareRetry => 'दोबारा कोशश करो';

  @override
  String get compareLoadError => 'तुलना चार्ट लोड नेईं होई सकया';

  @override
  String get compareRowPrice => 'कीमत';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'दूरी';

  @override
  String get compareRowCondition => 'हालत';

  @override
  String get compareRowLocality => 'इलाका';

  @override
  String get compareRowSeller => 'बेचने आह्ला';

  @override
  String get compareRowVerdict => 'वाजिब कीमत';

  @override
  String get compareBestBadge => 'सब कोला बढ़िया';

  @override
  String get compareSoldBadge => 'विकी गेदी';

  @override
  String get dealsTitle => 'सौदे';

  @override
  String get dealsRoleAll => 'सारे';

  @override
  String get dealsRoleBuying => 'खरीदना';

  @override
  String get dealsRoleSelling => 'बेचना';

  @override
  String get dealsStatusOpen => 'खुल्ले';

  @override
  String get dealsStatusArchived => 'आर्काइव कीते';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'फिल्टर: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count AI मंजूरियां बाकी',
      one: '1 AI मंजूरी बाकी',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'समीक्षा';

  @override
  String get dealsEmptyAllTitle => 'अजें कोई गल्लबात नेईं ऐ';

  @override
  String get dealsEmptyAllSubtitle =>
      'खरीदने जां बेचने आस्तै नेड़े दी कुसै बी लिस्टिंग कोला चैट शुरू करो।';

  @override
  String get dealsEmptyBuying => 'अजें खरीददी कोई चैट नेईं';

  @override
  String get dealsEmptySelling => 'अजें बेचने दी कोई चैट नेईं';

  @override
  String get dealsEmptyArchived => 'कोई आर्काइव चैट नेईं';

  @override
  String get dealsExploreNearby => 'नेड़े दिक्खो';

  @override
  String get dealsArchivedToast => 'गल्लबात आर्काइव कीती गेई';

  @override
  String get dealsUndo => 'वापस करो';

  @override
  String get dealsArchive => 'चैट आर्काइव करो';

  @override
  String get dealsBlockUser => 'यूज़र ब्लॉक करो';

  @override
  String get dealsReport => 'रिपोर्ट करो';

  @override
  String get dealsMarkSold => 'बिक गया दस्सो';

  @override
  String get dealsBlockedBanner =>
      'तुस इस गल्लबात च हुन सुनेहा नेईं भेजी सकदे।';

  @override
  String get dealsBlockConfirmTitle => 'इस यूज़र गी ब्लॉक करचै?';

  @override
  String get dealsReportSubmitted => 'रिपोर्ट जमा होई गेई। शुक्रिया।';

  @override
  String get dealsCancel => 'रद्द करो';

  @override
  String get dealsConfirm => 'पक्का करो';

  @override
  String get dealsSubmit => 'भेजो';

  @override
  String get dealsRetry => 'दोबारा कोशश करो';

  @override
  String get dealsTapToRetry => 'दोबारा कोशश लेई टैप करो';

  @override
  String get dealsTypeMessageHint => 'सुनेहा लिखो...';

  @override
  String get dealsTypingLabel => 'लिखी रा ऐ...';

  @override
  String get dealsPhotoLabel => 'फोटो';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox च सुरक्षित तरीके कन्नै गल्लबात शुरू करो';

  @override
  String get dealsScamWarningDefault =>
      'सुरक्षा चेतावनी: कदें बी पेशगी पैसे नेईं देओ ते न गै OTP/पेमेंट QR सांझे करो।';

  @override
  String get dealsLoadError => 'गल्लबात लोड नेईं होई सकी';

  @override
  String get dealsReconnecting => 'लाइव चैट दोबारा जुड़ी रा ऐ...';

  @override
  String get dealsQuickReplySeller1 => 'हां, अजें उपलब्ध ऐ!';

  @override
  String get dealsQuickReplySeller2 => 'तुस कदूं दिक्खना चाहोगे?';

  @override
  String get dealsQuickReplySeller3 => 'थोड़ा-बहुत भाव होई सकदा ऐ';

  @override
  String get dealsQuickReplySeller4 =>
      'नेड़े कुसै सार्वजनिक थाह्‌र मिल सकदे आं';

  @override
  String get dealsQuickReplyBuyer1 => 'क्या एह् अजें उपलब्ध ऐ?';

  @override
  String get dealsQuickReplyBuyer2 => 'तुं\'दा सबसे चंगा मुल्ल क्या ऐ?';

  @override
  String get dealsQuickReplyBuyer3 => 'क्या अज्ज मिल सकदे आं?';

  @override
  String get dealsQuickReplyBuyer4 => 'क्या तुस होर फोटो भेजी सकदे ओ?';

  @override
  String get dealsAiApprovals => 'AI मंजूरियां';

  @override
  String get dealsFocusAddedToast => 'मुक्ख फोकस सौदें च भेजेआ गेआ';

  @override
  String get dealsFocusRemovedToast => 'मुक्ख फोकस सौदें कोला हटाया गेआ';

  @override
  String get dealsOutOfFocusAddedToast => 'फोकस कोला बाहर सौदें च भेजेआ गेआ';

  @override
  String get dealsOutOfFocusRemovedToast => 'सारी गल्लबात च वापस रक्खेआ गेआ';

  @override
  String get dealsAllConversations => 'सारी गल्लबात';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'मुक्ख फोकस सौदे ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'मुक्ख फोकस सौदे · इत्थै पिन करने आस्तै कुसै बी चैट पर ☆ टैप करो';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'फोकस कोला बाहर सौदे ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'मास्क्ड रिले कॉल ब्रिज तैयार ऐ ($scheme: रिले)';
  }

  @override
  String get dealsOfferAmountLabel => 'ऑफर रकम (INR)';

  @override
  String get dealsOfferNoteLabel => 'अदला-बदली जां पिकअप नोट (ऐच्छिक)';

  @override
  String get dealsNoSafeMeetSpots =>
      'इस थाह्‌र आस्तै अजें कोई सुरक्षित मिलन थाह्‌र नेईं लब्भा।';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI कन्नै तुं\'दी थाह्‌र नेड़े सुरक्षित मिलन थाह्‌र लब्भी रे आं...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'लिस्टिंग इलाके नेड़े सुझायेआ गेआ: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'तुं\'दे नेड़े सुझायेआ गेआ: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'मिलन दे नोट (ऐच्छिक)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot मिलन दा सुझाव देओ';

  @override
  String get dealsIdVerified => 'ID सत्यापित';

  @override
  String get dealsVerifiedDealer => 'सत्यापित डीलर';

  @override
  String get dealsPhoneVerified => 'फोन सत्यापित';

  @override
  String get dealsMakeOffer => 'ऑफर करो';

  @override
  String get dealsScheduleVisit => 'मिलन तय करो';

  @override
  String get dealsStageToggle => 'सौदे दा पड़ाव';

  @override
  String get dealsIcsCopied =>
      'कैलेंडर निमंत्रण (.ics) क्लिपबोर्ड पर कॉपी होई गेआ';

  @override
  String get dealsSafetySummaryCopied =>
      'सांझा करने आस्तै सुरक्षा यात्रा सारांश कॉपी होई गेआ';

  @override
  String get dealsOfferAccepted => 'मंजूर कीता';

  @override
  String get dealsOfferDeclined => 'नामंजूर कीता';

  @override
  String get dealsOfferWithdrawn => 'वापस लित्ता';

  @override
  String get dealsOfferExpired => 'मियाद मुक्की गेई';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours घंटे $minutes मिनट च मुक्कग';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes मिनट च मुक्कग';
  }

  @override
  String get dealsScamBannerTitle =>
      'सुरक्षित रौह्ओ — कदें पेशगी भुगतान नेईं करो';

  @override
  String get dealsScamBannerBody =>
      'कदें बी UPI पेशगी नेईं भेजो, पैसे लैने आस्तै पेमेंट QR स्कैन नेईं करो, ते न OTP कोड सांझे करो।';

  @override
  String get dealsSpotPoliceAid => 'पुलिस सहायता चौकी';

  @override
  String get dealsSpotMetro => 'मेट्रो स्टेशन';

  @override
  String get dealsSpotMall => 'शॉपिंग मॉल';

  @override
  String get dealsSpotTechparkGate => 'टेकपार्क गेट';

  @override
  String get dealsSpotFuelStation => 'पैट्रोल पंप';

  @override
  String get dealsSpotPublicLandmark => 'सार्वजनिक थाह्‌र';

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
    return 'Sell-Ox सुरक्षा यात्रा सारांश\n• चीज: $listingTitle\n• मिलन: $counterpartyName कन्नै\n• टैम: $formattedIst\n• थाह्‌र: $location$spotTag\n• स्थिति: $status\nसुरक्षा याद: सार्वजनिक/CCTV इलाके च मिलो। कदें बी UPI पेशगी नेईं देओ जां OTP सांझे नेईं करो।';
  }

  @override
  String get dealsTimelineInquiry => 'पूछताछ';

  @override
  String get dealsTimelineNegotiating => 'मोल-भाव';

  @override
  String get dealsTimelineVisitScheduled => 'मिलन तय होई गेआ';

  @override
  String get dealsTimelineAgreed => 'सहमति होई';

  @override
  String get dealsTimelineCompleted => 'पूरा होई गेआ';

  @override
  String get dealsChatOnly => 'सिर्फ चैट';

  @override
  String get dealsMaskedCall => 'मास्क्ड कॉल';

  @override
  String get dealsCallsDisabledSemantics => 'कॉल बंद न — सिर्फ चैट मोड';

  @override
  String get dealsMaskedCallSemantics => 'निजता-सुरक्षित मास्क्ड कॉल करो';

  @override
  String get dealsSafetyWarningLabel => 'सुरक्षा चेतावनी';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'सौदे दी प्रगति पड़ाव: $stage';
  }

  @override
  String get dealsTimelineTitle => 'सौदे दी समयरेखा';

  @override
  String get dealsCancelled => 'रद्द कीता';

  @override
  String get dealsOfferDraft => 'ऑफर ड्राफ्ट';

  @override
  String get dealsOfferYours => 'तुं\'दा ऑफर';

  @override
  String get dealsOfferReceived => 'मिलेआ ऑफर';

  @override
  String get dealsOfferSend => 'ऑफर भेजो';

  @override
  String get dealsOfferAccept => 'मंजूर करो';

  @override
  String get dealsOfferCounter => 'काउंटर ऑफर';

  @override
  String get dealsOfferDecline => 'नामंजूर करो';

  @override
  String get dealsOfferWithdraw => 'वापस लैओ';

  @override
  String get dealsVisitConfirmed => 'पक्का होया';

  @override
  String get dealsVisitNoShow => 'नेईं आए';

  @override
  String get dealsVisitCompleted => 'पूरा होया';

  @override
  String get dealsVisitRescheduled => 'दोबारा तय होया';

  @override
  String get dealsVisitProposed => 'प्रस्तावित';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'चुन्या गेआ SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'पक्का होने पर सही पता दस्सेआ जाग';

  @override
  String get dealsPrivacyHidden => 'मिलन पक्का होने तगर सही पता लुकेआ रौह्ग';

  @override
  String get dealsVisitScheduleLabel => 'मिलन दा समय';

  @override
  String get dealsVisitScheduledTitle => 'तय कीता मिलन';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'वजह: $reason';
  }

  @override
  String get dealsVisitConfirm => 'मिलन पक्का करो';

  @override
  String get dealsVisitReschedule => 'दोबारा तय करो';

  @override
  String get dealsVisitAddToCalendar => 'कैलेंडर च जोड़ो (.ics)';

  @override
  String get dealsVisitShareSafety => 'सुरक्षा यात्रा सांझा करो';

  @override
  String get exploreListView => 'लिस्ट व्यू';

  @override
  String get exploreSearchThisArea => 'इस इलाके च खोजो';

  @override
  String get exploreMoreFilters => 'होर';

  @override
  String get exploreAllSubCategories => 'सब्भ';

  @override
  String get exploreMyLocation => 'मेरी थाह्र';

  @override
  String get exploreRadiusTitle => 'खोज दूरी ते इलाका';

  @override
  String get exploreApplyRadius => 'लागू करो';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'सारा भारत';

  @override
  String get exploreStateScopeLabel => 'राज्य';

  @override
  String get exploreSelectStateHint => 'राज्य चुनो';

  @override
  String get exploreHideBannerTooltip => 'लकोओ';

  @override
  String get exploreSearchAllIndia => 'सारे भारत च खोजो';

  @override
  String exploreWidenToKm(int km) {
    return '$km km तगर वधाओ';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'ऑफलाइन — सेव कीता इलाका दस्सेया जा करदा ऐ';

  @override
  String get exploreEmptyTitle => 'हुन इस इलाके च कोई लिस्टिंग नेईं ऐ';

  @override
  String get exploreClearFilters => 'फिल्टर हटाओ';

  @override
  String exploreListingsInView(int count) {
    return '$count लिस्टिंगां न';
  }

  @override
  String get exploreExactPlotBoundary => 'सही प्लाट सीमा';

  @override
  String get exploreApproximatePrivacyRing => 'अंदाजन थाह्र';

  @override
  String get exploreRetry => 'दोबारा कोशश';

  @override
  String get exploreErrorLoadingMap => 'हुन नक्शे दे नतीजे अपडेट नेईं होई सके';

  @override
  String get exploreTechnoparkFallbackHint =>
      'Technopark इलाका दस्सेया जा करदा ऐ';

  @override
  String get explorePriceVerdictGood => 'चंगी कीमत';

  @override
  String get explorePriceVerdictFair => 'ठीक कीमत';

  @override
  String get explorePriceVerdictHigh => 'ज्यादा कीमत';

  @override
  String get explorePriceVerdictUnknown => 'कोई अंदाजा नेईं';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'अपनी थाह्र पर केंद्रित करने आस्तै डिवाइस दी लोकेशन (GPS) चालू करो।';

  @override
  String get exploreGpsPermissionBlocked =>
      'तुं\'दे नेड़े लिस्टिंगां दस्सने आस्तै लोकेशन दी इजाजत देओ।';

  @override
  String get exploreGpsAcquireFailed => 'हुन GPS लोकेशन नेईं मिल सकी।';

  @override
  String get exploreSettings => 'सैटिंगां';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'इस थाह्र आस्तै अजें कोई सुरक्षित मिलन दी थाह्र नेईं मिली ऐ।';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI कन्नै तुं\'दी थाह्र नेड़े सुरक्षित मिलन दी थाह्र खोजेआ जा करदा ऐ...';

  @override
  String get exploreLassoAreaApplied => 'खोज पर चुनया गेदा इलाका लागू होआ';

  @override
  String get exploreClusterFree => 'मुफ्त';

  @override
  String get exploreDistance => 'दूरी';

  @override
  String get exploreHeatmap => 'हीटमैप';

  @override
  String get exploreDrawArea => 'इलाका बनाओ';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI कोला पुच्छो';

  @override
  String get exploreZoomToPlot => 'प्लाट पर ज़ूम';

  @override
  String get exploreZoomToAd => 'इश्तिहार पर ज़ूम';

  @override
  String get exploreZoomBack => 'वापस ज़ूम';

  @override
  String get exploreZoomInBannerTitle => 'इस बड़े इलाके च बहुत सारे इश्तिहार न';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount चों $shownCount लिस्टिंगां दस्सियां जा करदियां न। सारे इश्तिहार ठीक कन्नै दिक्खने आस्तै ज़ूम इन करो।';
  }

  @override
  String get exploreDismiss => 'बंद करो';

  @override
  String get exploreZoomIn => 'ज़ूम इन';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'सारे दिक्खो ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'कीमत हीटमैप';

  @override
  String get exploreHeatmapLow => 'घट्ट';

  @override
  String get exploreHeatmapHigh => 'ज्यादा';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'निजता आस्तै $suppressedCount इलाके लकोए गे (< $threshold तुलनावां)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'सिर्फ $threshold+ तुलनावां आह्ले खान्यां आस्तै दस्सेया गेदा';
  }

  @override
  String get exploreHeatmapHideOverlay => 'ओवरले लकोओ';

  @override
  String get exploreHeatmapShowOverlay => 'ओवरले दस्सो';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'इलाका चुनया गेदा ($count बिंदु)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'नक्शे पर इलाका बनाओ ($count बिंदु)';
  }

  @override
  String get exploreLassoUndo => 'वापस करो';

  @override
  String get exploreLassoCloseShape => 'आकृति बंद करो';

  @override
  String get exploreLassoClear => 'साफ करो';

  @override
  String get exploreLassoSaveArea => 'एह् इलाका सेव करो';

  @override
  String get exploreSafeMeetSpotSemantics => 'कोई SafeMeetSpot चुनो';

  @override
  String get exploreSafeMeetSpotHeader => 'तुं\'दे नेड़े SafeMeetSpot';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV जां सुरक्षा आह्ली रोशनी आह्ली सार्वजनिक थाह्र चुनो।';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'इस फिल्टर कन्नै कोई SafeMeetSpot मेल नेईं खांदा।';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'बंद (नक्शा इलाका)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox च खिच्ची गेदी';

  @override
  String get listingNegotiable => 'गल्लबात होई सकदी';

  @override
  String get listingOpenToExchange => 'बदली आस्तै तैयार';

  @override
  String get listingSoldBanner =>
      'एह् चीज़ विकी गेदी ऐ। हेठां इस जनेह् होर लिस्टिंगां दिक्खो।';

  @override
  String get listingReservedBanner =>
      'एह् लिस्टिंग इस बेल्लै राखी रक्खी गेदी ऐ।';

  @override
  String get listingUnavailableTitle => 'एह् लिस्टिंग हुन उपलब्ध नेईं ऐ';

  @override
  String get listingBrowseNearby => 'नेड़े दिक्खो';

  @override
  String get listingRetry => 'दोबारा कोशश करो';

  @override
  String get listingApproxLocationCaption =>
      'अंदाजिया थाह्‌र — बेचने आह्ले दी सुरक्षा आस्तै सही पता छुपाया गेदा ऐ';

  @override
  String get listingPlotBoundaryCaption => 'प्लाट दी हद दी लकीर';

  @override
  String get listingSpecificationsTitle => 'खासियतां';

  @override
  String get listingDescriptionTitle => 'ब्यौरा';

  @override
  String get listingSimilarListingsTitle => 'इस जनेह् होर लिस्टिंगां';

  @override
  String get listingSellerCardTitle => 'बेचने आह्ला';

  @override
  String get listingViewProfile => 'प्रोफाइल दिक्खो';

  @override
  String get listingChatWithSeller => 'बेचने आह्ले कन्नै गल्ल करो';

  @override
  String get listingSave => 'सेव करो';

  @override
  String get listingSaved => 'सेव होई गेदा';

  @override
  String get listingReport => 'लिस्टिंग दी शिकायत करो';

  @override
  String get listingReportSubmitted =>
      'शिकायत दर्ज होई गेदी। तुं\'दा शुक्रिया।';

  @override
  String get listingCancel => 'रद्द करो';

  @override
  String get listingSubmit => 'भेजो';

  @override
  String get listingDetailsOptional => 'होर जानकारी (ऐच्छिक)';

  @override
  String get listingAreaConverterTitle => 'रकबा ते इकाई दर';

  @override
  String get listingEmiEstimatorTitle => 'अंदाजिया EMI कैलकुलेटर';

  @override
  String get listingEmiMonthlyLabel => 'म्हीने दी EMI';

  @override
  String get listingDownPaymentLabel => 'डाउन पेमेंट';

  @override
  String get listingInterestRateLabel => 'ब्याज दर';

  @override
  String get listingTenureLabel => 'मियाद';

  @override
  String get listingGadgetCalloutsTitle => 'खास खूबियां';

  @override
  String get listingBatteryHealth => 'बैटरी सेहत';

  @override
  String get listingBillAvailable => 'असली बिल';

  @override
  String get listingBoxAvailable => 'असली डिब्बा';

  @override
  String get listingWarrantyLabel => 'वारंटी';

  @override
  String get listingPickupSizeLabel => 'पिकअप आकार';

  @override
  String get listingReasonScam => 'धोखाधड़ी / ठग्गी';

  @override
  String get listingReasonMisleading => 'गुमराह करने आह्ली जानकारी';

  @override
  String get listingReasonOffensive => 'गलत सामग्री';

  @override
  String get listingReasonOther => 'होर';

  @override
  String get listingAskQuestionTitle => 'आम सवाल पुच्छो';

  @override
  String get listingAskQuestionHint =>
      'जियां, की असली बिल जां सर्विस रिकॉर्ड उपलब्ध ऐ?';

  @override
  String get listingPostQuestion => 'सवाल पोस्ट करो';

  @override
  String get listingYou => 'तुस';

  @override
  String get listingReasonProhibitedItem => 'मना कीती गेदी चीज़';

  @override
  String get listingReasonWrongCategory => 'गलत श्रेणी';

  @override
  String get listingReasonDuplicate => 'डुप्लिकेट इश्तेहार';

  @override
  String get listingReasonAlreadySold => 'पैह्लें गै विकी गेदी';

  @override
  String get listingReportSheetSubtitle =>
      'इक कारण चुनो। शिकायत कीते गेदे इश्तेहार तुं\'दी फीड कोला फौरन लुकाए जांगन।';

  @override
  String get listingReportSubmitError =>
      'इस बेल्लै शिकायत दर्ज नेईं होई सकी। मेहरबानी करियै दोबारा कोशश करो।';

  @override
  String get listingReportSubmittedTitle => 'शिकायत दर्ज होई गेदी';

  @override
  String get listingReportSubmittedHiddenBody =>
      'शिकायत दर्ज होई गेदी — एह् इश्तेहार तुं\'दी फीड कोला लुकाई दित्ता गेदा ऐ।';

  @override
  String get listingReportQuarantinedBody =>
      'सुरक्षा जांच आस्तै एह् इश्तेहार कुछ बेल्लै लई रोकया गेदा ऐ।';

  @override
  String get listingBlockSellerError =>
      'इस बेल्लै बेचने आह्ले गी ब्लॉक नेईं कीता जाई सकदा।';

  @override
  String get listingBlockSeller => 'बेचने आह्ले गी ब्लॉक करो';

  @override
  String get listingDone => 'होई गेआ';

  @override
  String get listingSellerBlockedSnackbar =>
      'बेचने आह्ला ब्लॉक होई गेदा। हुन तुसेंगी ओह्दे इश्तेहार नेईं दिखंगन।';

  @override
  String get listingFallbackBandExplanation =>
      'नेड़े दी मिलदी-जुलदी लिस्टिंगां दे आधार पर अंदाजा लाया गेदा ऐ।';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'कुल कीमत: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return '$qty आस्तै कुल कीमत: $exactTotal';
  }

  @override
  String get listingAskAi => 'AI कोला पुच्छो';

  @override
  String listingSellerSoldCount(int count) {
    return '$count बिकियां';
  }

  @override
  String get listingPhoneVerified => 'फोन तस्दीकशुदा';

  @override
  String get listingEmailVerified => 'ईमेल तस्दीकशुदा';

  @override
  String get listingIdVerified => 'ID तस्दीकशुदा';

  @override
  String get listingVerifiedDealer => 'तस्दीकशुदा डीलर';

  @override
  String get listingVerified => 'तस्दीकशुदा';

  @override
  String get listingFairPriceWhy => 'क्यों?';

  @override
  String get listingFairPriceWhyTitle =>
      'इस कीमत दा अंदाजा कि\'यां लाया गेदा ऐ';

  @override
  String listingFairPriceComparables(int count) {
    return '$count मिलदी-जुलदी लिस्टिंगां';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km दायरा';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'पिच्छले $days दिन';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'बीचली कीमत: $median';
  }

  @override
  String get listingGotIt => 'समझ गेआ';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'कीमत दा इतिहास ($count)';
  }

  @override
  String get listingPriceEventListed => 'लिस्ट कीती गेदी';

  @override
  String get listingPriceEventDropped => 'कीमत घट्ट होई';

  @override
  String get listingPriceEventRaised => 'कीमत बधी';

  @override
  String get listingPriceEventRelisted => 'दोबारा लिस्ट कीती गेदी';

  @override
  String get listingPriceEventStatusUpdated => 'हालत अपडेट होई';

  @override
  String listingQaTitle(int count) {
    return 'आम सवाल-जवाब ($count)';
  }

  @override
  String get listingQaEmpty =>
      'अजें कोई सवाल नेईं ऐ। बेचने आह्ले कोला आम सवाल पुच्छो।';

  @override
  String get listingQaOwnerBadge => 'मालक';

  @override
  String get listingQaAskButton => 'सवाल पुच्छो';

  @override
  String get listingInspectedBadge => 'जांची गेदी';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score जांच बिंदु पास';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'साझेदार: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'जांच रिपोर्ट दिक्खो';

  @override
  String get meHubTitle => 'मैं';

  @override
  String get meGuestTitle => 'Sell-Ox च तुं\'दा स्वागत ऐ';

  @override
  String get meGuestSubtitle =>
      'लिस्टिंग पाने, कीमत घटने पर नज़र रक्खने ते सुरक्षित गल्लबात करने आस्तै साइन इन करो।';

  @override
  String get meSignInCta => 'साइन इन / अकाउंट बनाओ';

  @override
  String get meEditProfile => 'संपादित करो';

  @override
  String get meEditProfileTitle => 'प्रोफाइल संपादित करो';

  @override
  String get meDisplayNameLabel => 'दस्सन आह्ला नां';

  @override
  String get meSave => 'सेव करो';

  @override
  String get meCancel => 'रद्द करो';

  @override
  String get meViewPublicProfile => 'खरीदने आह्लें आंगर दिक्खो';

  @override
  String get mePhoneVerified => 'फोन';

  @override
  String get meEmailVerified => 'ईमेल';

  @override
  String get meIdVerified => 'पहचान सत्यापित';

  @override
  String get meProBadge => 'प्रो';

  @override
  String get meVerifyPhoneNudge =>
      'लिस्टिंग प्रकाशित करने आस्तै मोबाइल नंबर सत्यापित करो';

  @override
  String get meStatActive => 'सक्रिय';

  @override
  String get meStatSold => 'बिकिया';

  @override
  String get meStatRating => 'रेटिंग';

  @override
  String get meStatAvgReply => 'औसत जवाब';

  @override
  String get meStatViews => 'व्यूज';

  @override
  String get meStatChats => 'चैटां';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit चूं $used सक्रिय लिस्टिंगां इस्तेमाल होइयां';
  }

  @override
  String get meQuotaFull =>
      'सक्रिय सीमा पुज्जी गेई — किसी चीज़ गी बिकिया दस्सो जां अपग्रेड करो';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP ऑनलाइन · $pats PATs · अज्ज $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude जां Gemini जोड़ने आस्तै टैप करो';

  @override
  String mePendingActions(int count) {
    return '$count मंजूरी बाक़ी';
  }

  @override
  String get meTileListings => 'मेरियां लिस्टिंगां';

  @override
  String get meTileReferrals => 'रेफर ते मुफ्त बूस्ट';

  @override
  String get meTileSaved => 'सेव कीते दे';

  @override
  String get meTileAlerts => 'अलर्ट';

  @override
  String get meTileAi => 'अपना AI जोड़ो';

  @override
  String get meTileVerification => 'सत्यापन';

  @override
  String get meTileNotifications => 'सूचनां';

  @override
  String get meTileSettings => 'सैटिंगां';

  @override
  String get meTileAssistant => 'AI सहायक';

  @override
  String get meTileAgentApprovals => 'एजेंट एक्शन मंजूरियां';

  @override
  String get meReferralBannerTitle => 'रेफर करो ते मुफ्त ऐड बूस्ट खोलो';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'महीने दी सीमा: $monthlyLimit ऐड (+5 हर दोस्त पर) · $boostCredits मुफ्त 5-दिन बूस्ट';
  }

  @override
  String get meMyListingsTitle => 'मेरियां लिस्टिंगां';

  @override
  String get meNewListing => 'नमीं लिस्टिंग';

  @override
  String get meRetry => 'दोबारा कोशश करो';

  @override
  String get meLoadError => 'लिस्टिंगां लोड नेईं होइयां';

  @override
  String get meActionFailed =>
      'कारवाई नाकाम रेही। किरपा करियै दोबारा कोशश करो।';

  @override
  String get meStatusActive => 'सक्रिय';

  @override
  String get meStatusDraft => 'ड्राफ्ट';

  @override
  String get meStatusPendingReview => 'समीक्षा बाक़ी';

  @override
  String get meStatusPaused => 'रोकिया दा';

  @override
  String get meStatusReserved => 'राखवां';

  @override
  String get meStatusSold => 'बिकिया';

  @override
  String get meStatusExpired => 'मियाद मुक्की';

  @override
  String get meStatusRemoved => 'हटाया गेआ';

  @override
  String get meStatusRejected => 'रद्द कीता';

  @override
  String get meStatusUnknown => 'अनजान';

  @override
  String get meEmptyActive => 'हाली तगर कोई सक्रिय लिस्टिंग नेईं ऐ';

  @override
  String get meEmptyDraft => 'कोई ड्राफ्ट सेव नेईं ऐ';

  @override
  String get meEmptyPendingReview => 'समीक्षा च कुछ नेईं ऐ';

  @override
  String get meEmptyPaused => 'कोई रोकी दी लिस्टिंग नेईं ऐ';

  @override
  String get meEmptyReserved => 'कोई राखवीं लिस्टिंग नेईं ऐ';

  @override
  String get meEmptySold => 'बिकियां चीज़ां इत्थै दिखदियां न';

  @override
  String get meEmptyExpired => 'मियाद मुक्की दी कोई लिस्टिंग नेईं ऐ';

  @override
  String get meEmptyDefault => 'कोई लिस्टिंग नेईं लब्भी';

  @override
  String meExpiresInDays(int days) {
    return '$days दिनें च मियाद मुक्कग';
  }

  @override
  String get meActionEdit => 'संपादित करो';

  @override
  String get meActionPublish => 'प्रकाशित करो';

  @override
  String get meActionPause => 'रोको';

  @override
  String get meActionResume => 'फेर शुरू करो';

  @override
  String get meActionReserve => 'राखवां रक्खो';

  @override
  String get meActionMarkSold => 'बिकिया दस्सो';

  @override
  String get meActionRenew => 'नवां करो';

  @override
  String get meActionRelist => 'दोबारा पाओ';

  @override
  String get meActionReleaseReservation => 'राखवां हटाओ';

  @override
  String get meActionDuplicate => 'नकल बनाओ';

  @override
  String get meActionDelete => 'मटाओ';

  @override
  String get meActionBoost => 'बूस्ट';

  @override
  String get meMarkSoldTitle => 'लिस्टिंग गी बिकिया दस्सो';

  @override
  String get meSoldOutsideOption => 'Sell-Ox कोला बाहर बिकिया';

  @override
  String get meSoldPriceLabel => 'बिक्री दी कीमत (₹, वैकल्पिक)';

  @override
  String get meConfirmMarkSold => 'बिकिया पक्का करो';

  @override
  String get meDeleteTitle => 'एह् लिस्टिंग मटानी ऐ?';

  @override
  String get meDeleteMessage =>
      'एह् लिस्टिंग सर्च ते मैप कोला हटाई दित्ती जाग।';

  @override
  String get meBatchDraftsButton => 'बैच ड्राफ्ट';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title आस्तै $days-दिन दा मुफ्त रेफरल बूस्ट चालू होई गेआ!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'पेड बूस्ट चेकआउट तौले औने आह्ला ऐ — मुफ्त बूस्ट खोलने आस्तै दोस्तें गी सद्दा दो।';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count डीलर ड्राफ्ट बनाए गे';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'रेफरल कोड $code कॉपी होई गेआ!';
  }

  @override
  String get meReferralCodeInvalid => 'सही रेफरल कोड पाओ (जिवें SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'रेफरल कोड कामयाबी कन्नै लागू होई गेआ!';

  @override
  String get meReferralCodeApplyError => 'रेफरल कोड लागू नेईं होआ।';

  @override
  String get meReferralLoadError => 'रेफरल इनाम लोड नेईं होए';

  @override
  String get meReferralMilestonesTitle => '3-चरण इनाम पड़ाव';

  @override
  String get meReferralRecentTitle => 'हाल ही दे रेफरल';

  @override
  String get meReferralHeroTitle => 'दोस्तें गी सद्दा दो ते मुफ्त बूस्ट खोलो';

  @override
  String get meReferralHeroSubtitle =>
      'जदूं तुं\'दे दोस्त Sell-Ox च जुड़दे न ते अपना फोन सत्यापित करदे न, तां तुसेंगी हर दोस्त पर +5 ऐड/महीना (255 तगर) ते हर 3जे दोस्त पर 3 मुफ्त 5-दिन दे बूस्ट मिलदे न!';

  @override
  String get meReferralYourCodeLabel => 'तुं\'दा रेफरल कोड';

  @override
  String get meReferralCopyCode => 'कोड कॉपी करो';

  @override
  String get meReferralShareInviteLink => 'सद्दा लिंक शेयर करो';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp पर शेयर करो';

  @override
  String get meReferralLiveRewardsTitle => 'तुं\'दे लाइव इनाम';

  @override
  String get meReferralMonthlyAdLimitLabel => 'महीने दी ऐड सीमा';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / महीना';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '+$bonus/महीना बोनस $expiry तगर सक्रिय';
  }

  @override
  String get meReferralBaseLimitSubtitle => '5 ऐड / महीना + 5 हर दोस्त पर';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'मुफ्त $days-दिन बूस्ट क्रेडिट';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count उपलब्ध';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return '$total खुले चूं';
  }

  @override
  String get meReferralVerifiedLabel => 'सत्यापित रेफरल';

  @override
  String meReferralJoinedCount(int count) {
    return '$count जुड़े';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count फोन सत्यापन बाक़ी';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'फोन-सत्यापित दोस्त';

  @override
  String get meReferralClaimTitle => 'दोस्त दा रेफरल कोड लागू करो';

  @override
  String get meReferralClaimSubtitle =>
      'अपने दोस्त द्वारा शेयर कीता SX-XXXXXX सद्दा कोड पाओ।';

  @override
  String get meReferralCodeFieldLabel => 'रेफरल कोड';

  @override
  String get meReferralApplyCode => 'कोड लागू करो';

  @override
  String meReferralReferredWith(String code) {
    return 'कोड कन्नै रेफर कीता: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'खुलिया ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'चलदा ऐ ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'बंद ऐ';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'चरण $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry तगर सक्रिय';
  }

  @override
  String get meReferralStatusVerified => 'सत्यापित';

  @override
  String get meReferralStatusPendingPhone => 'फोन बाक़ी';

  @override
  String get meBoostPlan3d => '3-दिन बूस्ट';

  @override
  String get meBoostPlan7d => '7-दिन बूस्ट';

  @override
  String get meBoostPlanTop7d => 'टॉप स्लॉट (7 दिन)';

  @override
  String get meComingSoon => 'तौले औने आह्ला ऐ';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'प्रमोट कीतियां लिस्टिंगां हर पन्ने पर <= $maxPerPage तगर सीमित न।';
  }

  @override
  String get mePromoted => 'प्रमोट कीता';

  @override
  String get meBoostListing => 'लिस्टिंग बूस्ट करो';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'पेड बूस्ट चेकआउट · तौले औने आह्ला ऐ';

  @override
  String mePriceDropTitle(String amount) {
    return 'होर खरीदने आह्लें तगर पुज्जने आस्तै कीमत $amount घट्टा करो';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'सुझाव: $suggested • $watchers दिक्खने आह्लें गी सूचना भेजग।';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'सुझाई दी कीमत: $suggested';
  }

  @override
  String get mePriceDropApply => 'कीमत घटाओ';

  @override
  String get mePriceDropDismiss => 'हटाओ';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-दिन दा मुफ्त रेफरल बूस्ट';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'दोस्तें गी रेफर करियै 5 मुफ्त 5-दिन दे ऐड बूस्ट खोलो!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'मुफ्त · 1 बूस्ट क्रेडिट लगग · $available बचे';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'तुं\'दे ऐड गी पूरे $days दिनें आस्तै सुनहरी प्रमोट कीता बैज ते ब्राउज़ ते सर्च च सब्तूं उप्पर थाह्र मिलदी ऐ।';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-दिन मुफ्त बूस्ट चालू करो';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'सब्तूं उप्पर लोकल दिखने कन्नै 5 मुफ्त 5-दिन दे प्रमोट कीते बूस्ट खोलने आस्तै 3 सत्यापित दोस्तें गी रेफर करो।';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 दोस्त रेफर कीते';
  }

  @override
  String get meReferralBoostShareNow => 'हुन सद्दा लिंक शेयर करो';

  @override
  String get meReferralBoostViewMilestones => 'रेफरल पड़ाव दिक्खो';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'पेड बूस्ट प्लान (3-दिन / 7-दिन / टॉप स्लॉट)';

  @override
  String get meBatchQueueSemantics => 'डीलर बैच ड्राफ्ट समीक्षा कतार';

  @override
  String get meBatchQueueTitle => 'बैच ड्राफ्ट कतार';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'बैच इम्पोर्ट हर सबमिशन च <= $max ड्राफ्टां तगर सीमित ऐ ($total लोड होए)। जारी रक्खने आस्तै $excess हटाओ।';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count चुने गे';
  }

  @override
  String get meBatchQueueClearSelection => 'चयन हटाओ';

  @override
  String get meBatchQueueSelectAll => 'सारे सही चुनो';

  @override
  String meBatchQueueMore(int count) {
    return 'कतार च +$count होर ड्राफ्ट';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count ड्राफ्ट बनाओ';
  }

  @override
  String get meFunnelWindow7d => '7 दि.';

  @override
  String get meFunnelWindow30d => '30 दि.';

  @override
  String get meFunnelWindow90d => '90 दि.';

  @override
  String get meFunnelStageViews => 'व्यूज';

  @override
  String get meFunnelStageSaves => 'सेव';

  @override
  String get meFunnelStageChats => 'चैटां';

  @override
  String get meFunnelStageOffers => 'ऑफर';

  @override
  String get meFunnelStageDeals => 'सौदे';

  @override
  String get meFunnelSemantics => 'बेचने आह्ले दा फनल विश्लेषण';

  @override
  String get meFunnelTitle => 'बेचने आह्ले दा फनल';

  @override
  String get notifTitle => 'सूचनां';

  @override
  String get notifMarkAllRead => 'सारे पढ़े करो';

  @override
  String get notifFilterAll => 'सब्भ';

  @override
  String get notifFilterUnread => 'सिर्फ अनपढ़े';

  @override
  String get notifEmptyTitle => 'सब्भ अपडेट पढ़े जा चुके न!';

  @override
  String get notifEmptySubtitle =>
      'सेव कीती खोजां, ऑफरां ते चैट दे अलर्ट इत्थै दिखदे न।';

  @override
  String get notifLoadError => 'सूचनां ताज़ा नेईं होई सकियां';

  @override
  String get notifMarkAllError => 'सूचनां पर पढ़े दा निशान नेईं लग्गी सकेआ';

  @override
  String get notifRetry => 'दोबारा कोशश करो';

  @override
  String get notifActionOpenChat => 'चैट खोलो';

  @override
  String get notifActionViewOffer => 'ऑफर दिक्खो';

  @override
  String get notifActionViewVisit => 'मुलाकात दिक्खो';

  @override
  String get notifActionReviewAction => 'कार्रवाई दिक्खो';

  @override
  String get notifActionViewListing => 'लिस्टिंग दिक्खो';

  @override
  String get notifActionViewAlerts => 'अलर्ट दिक्खो';

  @override
  String get notifActionViewReview => 'रिव्यू दिक्खो';

  @override
  String get notifActionSecuritySettings => 'सुरक्षा सैटिंगां';

  @override
  String get notifActionViewDetails => 'वेरवा दिक्खो';

  @override
  String savedTitle(int count) {
    return 'सेव कीतियां गेदियां ($count)';
  }

  @override
  String get savedCompareToggle => 'तुलना';

  @override
  String get savedAlertsTooltip => 'अलर्ट';

  @override
  String get savedToggleLayoutTooltip => 'लेआउट बदलो';

  @override
  String get savedCompareBanner => 'साथ-साथ तुलना आस्तै 2–4 लिस्टिंगां चुनो';

  @override
  String savedCompareCta(int count) {
    return 'तुलना ($count)';
  }

  @override
  String get savedCompareMaxToast =>
      'बद्ध कोला बद्ध 4 लिस्टिंगां दी तुलना होई सकदी ऐ';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'सेव करने कोला -$formattedDrop घट्ट (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'पैह्लें $formatted ही';
  }

  @override
  String get savedStatusSold => 'विकी गेदी';

  @override
  String get savedStatusExpired => 'मियाद मुक्की गेदी';

  @override
  String get savedStatusRemoved => 'हटाई गेदी';

  @override
  String get savedFindSimilar => 'इस जनेह् लब्भो';

  @override
  String get savedRemove => 'हटाओ';

  @override
  String get savedRemovedToast => 'सेव लिस्ट कोला हटाई दित्ती गेदी';

  @override
  String get savedUndo => 'वापस लैओ';

  @override
  String get savedUnwatchError => 'सेव कीती गेदी चीज़ अपडेट नेईं होई सकी';

  @override
  String get savedEmptyTitle => 'अजें कोई सेव चीज़ नेईं ऐ';

  @override
  String get savedEmptySubtitle =>
      'कीमत च गिरावट पर नज़र रक्खने आस्तै किसी बी लिस्टिंग दे दिल आइकन गी दबाओ।';

  @override
  String get savedExploreNearby => 'नेड़े दिक्खो';

  @override
  String get savedLoadError => 'सेव चीज़ां लोड नेईं होई सकियां';

  @override
  String get savedRetry => 'दोबारा कोशश करो';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'कीमत $original कोला $amount ($pct%) घट्ट होई गेदी ऐ';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'अपना चुनेदा इलाका ($count बिंदु)';
  }

  @override
  String get savedCustomArea => 'अपना चुनेदा इलाका';

  @override
  String get searchHint => 'कोशश करो \"बेंगलुरु च 45k कोला घट्ट iPhone 14\"';

  @override
  String get searchRecentSearches => 'हाले दी खोजां';

  @override
  String get searchClearAll => 'सब्भ साफ करो';

  @override
  String get searchNearbyLocalities => 'नेड़े दे इलाके';

  @override
  String get searchTryExamples => 'मंगलिश ते मलयालम च कोशश करो';

  @override
  String get searchViewOnMap => 'नक्शे पर दिक्खो';

  @override
  String get searchOpenInBrowse => 'ब्राउज़ च खोलो';

  @override
  String get searchParsedFiltersLabel => 'समझे गेदे फिल्टर';

  @override
  String get searchParseFallbackNotice =>
      'स्मार्ट खोज उपलब्ध नेईं ऐ — शब्द मेल दस्से जा करदे न';

  @override
  String get searchEditPriceTitle => 'ज्यादा से ज्यादा कीमत बदलो';

  @override
  String get searchApply => 'लागू करो';

  @override
  String get searchRemoveLimit => 'सीमा हटाओ';

  @override
  String get searchCancel => 'रद्द करो';

  @override
  String get searchNoResultsTitle => 'कोई मेल खांदी लिस्टिंग नेईं मिली';

  @override
  String get searchNoResultsSubtitle =>
      'कोई फिल्टर हटाने जां अपनी खोज गी होर फैलाने दी कोशश करो।';

  @override
  String get searchErrorLoading => 'खोज दे नतीजे लोड नेईं होई सके';

  @override
  String get searchRetry => 'दोबारा कोशश';

  @override
  String searchResultsCount(int count) {
    return '$count नतीजे';
  }

  @override
  String get searchAreaSuggestion1 => 'बेंगलुरु';

  @override
  String get searchAreaSuggestion2 => 'मुंबई';

  @override
  String get searchAreaSuggestion3 => 'दिल्ली NCR';

  @override
  String get searchAreaSuggestion4 => 'हैदराबाद';

  @override
  String get searchAreaSuggestion5 => 'कोच्चि';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'बोल कर खोजो ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'कीबोर्ड माइक कन्नै बोलो जां कोई छोटा वाक्य चुनो...';

  @override
  String get searchVoiceSample1 => 'बेंगलुरु च 60k कोला घट्ट Activa';

  @override
  String get searchVoiceSample2 => 'मुंबई च 45k कोला घट्ट iPhone 14';

  @override
  String get searchVoiceSample3 => 'कोच्चि च 2 BHK किराए पर';

  @override
  String get searchActionLabel => 'खोजो';

  @override
  String get searchPhotoSearchChip => 'फोटो खोज';

  @override
  String get searchVisualAppBarTitle => 'फोटो कन्नै खोज';

  @override
  String get searchVisualOfflineBanner =>
      'फोटो खोज सेवा उपलब्ध नेईं ऐ — ऑनलाइन होन पर दोबारा कोशश करो।';

  @override
  String get searchVisualTakePhoto => 'फोटो खिच्चो';

  @override
  String get searchVisualFromGallery => 'गैलरी चों';

  @override
  String get searchVisualTrySamples => 'नमूना फोटो खोजां आज़माओ';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'फोटो मेल ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% मेल';
  }

  @override
  String get searchVisualEmptyTitle => 'नेड़े कोई मेल खांदी लिस्टिंग नेईं मिली';

  @override
  String get searchVisualEmptySubtitle =>
      'दुए कोण कोला कोशश करो जां नेड़े दी सब्भ श्रेणियां दिक्खो।';

  @override
  String get searchVisualBrowseNearby => 'नेड़े दिक्खो';

  @override
  String get searchPhotoCardTitle => 'फोटो कन्नै खोजो';

  @override
  String get searchPhotoIdleSubtitle =>
      'नेड़े इसी जिहियां चीजां लब्भने आस्तै फोटो चुनो';

  @override
  String get searchPhotoPickingSubtitle =>
      'फोटो चुनने आह्ला खोलेआ जा करदा ऐ...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'फोटो दी जांच होआ करदी ऐ...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'मिलदी श्रेणी: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'मिलान आस्तै फोटो तैयार ऐ';

  @override
  String get searchPhotoErrorSubtitle =>
      'फोटो दी जांच नेईं होई सकी। मेह्रबानी करियै दोबारा कोशश करो।';

  @override
  String get searchPhotoClearTooltip => 'फोटो हटाओ';

  @override
  String get searchPhotoChooseButton => 'फोटो चुनो';

  @override
  String get searchVoiceListening => 'सुनेआ जा करदा ऐ...';

  @override
  String get searchVoiceSwitchLanguage => 'आवाज़ दी भाशा बदलो';

  @override
  String get sellTitle => 'कोई चीज बेचो';

  @override
  String sellEditTitle(String code) {
    return '$code एडिट करो';
  }

  @override
  String get sellStepPhotos => 'फोटुएं';

  @override
  String get sellStepSpecs => 'खासियतां';

  @override
  String get sellStepLocation => 'जगह';

  @override
  String get sellStepPrice => 'कीमत';

  @override
  String get sellStepReview => 'जांचो';

  @override
  String get sellPhoneGateTitle => 'पैह्लें अपना फोन सत्यापित करो';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox गी सुरक्षित रक्खने आस्तै, लिस्टिंग बनाने कोला पैह्लें फोन OTP सत्यापन जरूरी ऐ।';

  @override
  String get sellVerifyNow => 'हुनै फोन सत्यापित करो';

  @override
  String get sellPickModeTitle => 'कैटेगरी मोड चुनो';

  @override
  String get sellPickCategoryTitle => 'कैटेगरी चुनो';

  @override
  String get sellAddFromCamera => 'कैमरा';

  @override
  String get sellAddFromGallery => 'गैलरी';

  @override
  String get sellCoverBadge => 'कवर';

  @override
  String get sellInAppBadge => 'ऐप च';

  @override
  String get sellProcessingBadge => 'प्रोसेसिंग...';

  @override
  String get sellFailedBadge => 'फेल होया';

  @override
  String get sellWaitingForCategory => 'कैटेगरी चुनने दे बाद अपलोड होग';

  @override
  String get sellWaitingToUpload => 'अपलोड होने दा इंतजार ऐ';

  @override
  String get sellRetryUpload => 'दोबारा अपलोड करो';

  @override
  String get sellPhotosInProgress =>
      'तुं\'दी फोटुएं अजें तैयार होआ करदियां न। तैयार होने पर तुस पब्लिश करी सकदे ओ।';

  @override
  String get sellPhotoHint =>
      'घट्ट से घट्ट 1 फोटो जोड़ो (बद्ध कोला बद्ध 15)। कवर फोटो बदलने आस्तै टाइलां गी खीचो।';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'चलदी लिस्टिंग दी आखिरी फोटो मटाई नेईं जा सकदी।';

  @override
  String get sellListingTypeLabel => 'लिस्टिंग दी किस्म';

  @override
  String get sellTypeSale => 'बिक्री';

  @override
  String get sellTypeRent => 'किराया';

  @override
  String get sellTypeGiveaway => 'मुफ्त';

  @override
  String get sellConditionLabel => 'हालत';

  @override
  String get sellTitleLabel => 'सिरनावां *';

  @override
  String get sellTitleHint => 'जि\'यां Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'विवरण';

  @override
  String get sellDescriptionHint => 'जरूरी जानकारी, उमर ते कोई खराबी दस्सो।';

  @override
  String get sellLocalitySearchHint => 'सारे भारत च इलाका तुप्पो';

  @override
  String get sellUseGps => 'GPS बरतो';

  @override
  String get sellOutsideServiceArea =>
      'किरपा करियै भारत दे अंदर सही जगह चुनो। तुस अजें बी ड्राफ्ट दे तौर पर सेव करी सकदे ओ।';

  @override
  String get sellPrivacyLabel => 'जगह दी गोपनीयता';

  @override
  String get sellPrecisionApproximate => 'अंदाजन (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'सुझाई गेदी। असली पिन गी 250–600m धुंधला करदी ऐ ते प्लाट दी हद छुपांदी ऐ।';

  @override
  String get sellPrecisionExact => 'बिल्कुल सही जगह';

  @override
  String get sellPrecisionExactWarning =>
      'चेतावनी: तुं\'दा असली पिन ते प्लाट दी हद सार्वजनिक तौर पर दिखग।';

  @override
  String get sellBoundaryTitle => 'प्लाट दी हद बनाओ';

  @override
  String get sellBoundaryHint =>
      'प्लाट दी हद बनाने आस्तै नक्शे दे कोनें पर टैप करो (घट्ट से घट्ट 3 बिंदु)।';

  @override
  String get sellBoundarySelfIntersectError =>
      'हद दियां लकीरां इक-दूजे गी कट्ट नेईं सकदियां।';

  @override
  String get sellBoundaryApproxWarning =>
      'जदूं तक्कर जगह दी सटीकता \'सही\' सेट नेईं ऐ, प्लाट दियां हदां सार्वजनिक तौर पर छुपियां रौह्गियां।';

  @override
  String get sellUndo => 'पीछे जाओ';

  @override
  String get sellClear => 'साफ करो';

  @override
  String get sellApplyArea => 'एरिया लिस्टिंग पर लाओ';

  @override
  String get sellPriceLabel => 'कीमत (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'चीज दी कीमत (₹ INR)';

  @override
  String get sellItemPriceHelper => 'चीज दी पूरी कीमत';

  @override
  String get sellMonthlyRentLabel => 'मासिक किराया (₹ / महीना)';

  @override
  String get sellTotalPlotPriceLabel => 'कुल प्लाट कीमत (₹)';

  @override
  String get sellTotalLotPriceLabel => 'कुल लॉट कीमत (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'कुल जायदाद कीमत (₹)';

  @override
  String get sellTotalPriceSegment => 'कुल कीमत';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'हर $unitTitle दी कीमत (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'प्लाट एरिया';

  @override
  String get sellLotQuantityInlineLabel => 'लॉट गिनती';

  @override
  String get sellUnitInlineLabel => 'इकाई';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'बनाए गेदे प्लाट एरिया बरतो ($centsText cents)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'कुल लिस्टिंग कीमत गिणने आस्तै उप्पर $unitPlural च प्लाट एरिया पाओ।';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'कुल लिस्टिंग कीमत गिणने आस्तै उप्पर लॉट गिनती (2+) पाओ।';

  @override
  String get sellPerUnitRateHeading => 'फी-इकाई रेट';

  @override
  String get sellTotalListingPriceHeading => 'कुल कीमत';

  @override
  String get sellFreeGiveawayNote => 'मुफ्त लिस्टिंगां ₹0 (मुफ्त) पर लॉक न।';

  @override
  String get sellMissingZeroWarning =>
      'एह् कीमत इक जेहियां लिस्टिंगां कोला बड़ी घट्ट लगदी ऐ। क्या कोई जीरो छुट्टी गेआ?';

  @override
  String get sellNegotiableLabel => 'कीमत पर गल्ल होई सकदी ऐ';

  @override
  String get sellExchangeLabel => 'बदले आस्तै तैयार';

  @override
  String get sellReviewTitle => 'पब्लिश करने आस्तै तैयार?';

  @override
  String get sellCheckPhotos => 'घट्ट से घट्ट 1 तैयार फोटो';

  @override
  String get sellCheckCategory => 'कैटेगरी चुनी गेदी ऐ';

  @override
  String get sellCheckTitle => 'सिरनावां (5+ अक्षर)';

  @override
  String get sellCheckPrice => 'सही पूर्णांक INR कीमत';

  @override
  String get sellCheckArea => 'सही जगह पिन';

  @override
  String get sellCheckBoundary => 'सही हद बहुभुज';

  @override
  String get sellOfflineSavedHint =>
      'ड्राफ्ट स्थानीय तौर पर सेव होया — ऑनलाइन होने पर सिंक होग।';

  @override
  String get sellConnectToPublish => 'पब्लिश करने आस्तै इंटरनेट कन्नै जुड़ो';

  @override
  String get sellBack => 'पीछे';

  @override
  String get sellNext => 'अगै';

  @override
  String get sellSaveDraft => 'ड्राफ्ट सेव करो';

  @override
  String get sellPublish => 'लिस्टिंग पब्लिश करो';

  @override
  String get sellSaveChanges => 'बदलाव सेव करो';

  @override
  String get sellDiscardDraft => 'ड्राफ्ट मटाओ';

  @override
  String get sellSaveAndExit => 'ड्राफ्ट सेव करियै निकलो';

  @override
  String get sellExitConfirmTitle =>
      'जान कोला पैह्लें अपना ड्राफ्ट सेव करना ऐ?';

  @override
  String get sellPublishedTitle => 'लिस्टिंग लाइव ऐ!';

  @override
  String get sellPendingReviewTitle => 'लिस्टिंग जांच आस्तै भेजी गेदी ऐ';

  @override
  String get sellDone => 'होई गेआ';

  @override
  String get sellVideoErrAlreadyAttached =>
      'हर लिस्टिंग कन्नै सिर्फ 1 छोटा वीडियो जुड़ सकदा ऐ।';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'बे-सहारा फॉर्मेट। MP4, MOV, जां WebM बरतो।';

  @override
  String get sellVideoErrUnsupportedMime =>
      'बे-सहारा MIME किस्म। MP4, MOV, जां WebM बरतो।';

  @override
  String get sellVideoErrInvalidDuration =>
      'वीडियो दी लंबाई 0 सेकंड कोला बद्ध होनी चाहिदी।';

  @override
  String get sellVideoErrTooLong =>
      'वीडियो 30 सेकंड जां ओह्दे कोला छोटा होना चाहिदा। लंबे वीडियो आस्तै YouTube लिंक चिपकाओ।';

  @override
  String get sellVideoErrInvalidSize => 'वीडियो फाइल खाली लगदी ऐ।';

  @override
  String get sellVideoErrRawTooLarge =>
      'असली वीडियो 200 MB जां ओह्दे कोला छोटा होना चाहिदा। बड्डे वीडियो आस्तै YouTube लिंक बरतो।';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'कंप्रेस कीता वीडियो अजें बी 50 MB कोला बड्डा ऐ। किरपा करियै छोटा करो जां YouTube लिंक बरतो।';

  @override
  String get sellVideoErrPickerUnavailable =>
      'इस डिवाइस पर वीडियो पिकर मौजूद नेईं ऐ।';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'सुना करदा ऐ... रोकने आस्तै टैप करो';

  @override
  String get sellVoiceDictate => 'बोलियै विवरण लिखो';

  @override
  String get sellHintNoPhotosTitle => 'घट्ट से घट्ट 1 फोटो जोड़ो';

  @override
  String get sellHintNoPhotosBody =>
      'पब्लिश करने कोला पैह्लें लिस्टिंगां आस्तै साफ कवर फोटो जरूरी ऐ।';

  @override
  String get sellHintFewPhotosTitle => 'तेज जवाबां आस्तै होर एंगल जोड़ो';

  @override
  String get sellHintFewPhotosBody =>
      '3+ फोटुएं आह्लियां लिस्टिंगां गी आम तौर पर बद्ध खरीदने आह्लें दे चैट मिलदे न।';

  @override
  String get sellHintShortDescTitle => 'अपना विवरण बधाओ';

  @override
  String get sellHintShortDescBody =>
      'उमर, हालत ते नाल मिलदे सामान दस्सो जां बोलियै लिखो।';

  @override
  String get sellHintPriceMissingZeroTitle => 'कीमत असाधारण तौर पर घट्ट लगदी ऐ';

  @override
  String get sellHintPriceMissingZeroBody =>
      'इक जेहियां स्थानीय लिस्टिंगां दे मुकाबले दोबारा जांचो कि कोई जीरो तां नेईं छुट्टी गेआ।';

  @override
  String get sellHintPriceAboveMarketTitle => 'आम स्थानीय कीमत कोला बद्ध';

  @override
  String get sellHintPriceAboveMarketBody =>
      'सही कीमत रक्खो जां कीमत पर गल्ल होने आह्ली चुनो।';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'आवाज विवरण ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'कीबोर्ड माइक बरतो जां बोलियै खास गल्लां लिखो...';

  @override
  String get sellVoiceSheetAppend => 'विवरण च जोड़ो';

  @override
  String get sellGpsUnavailable =>
      'लाइव GPS पढ़या नेईं जा सकया — किरपा करियै जगह दी इजाजत/GPS जांचो।';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'एह् $currentLabel दे बजाय $suggestedLabel लगदा ऐ।';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel पर बदलो';
  }

  @override
  String get sellModeConflictKeep => 'हुन आह्ला रक्खो';

  @override
  String get sellEnglishOnlyMessage =>
      'किरपा करियै लिस्टिंग दी जानकारी अंग्रेजी च लिखो। खरीदने आह्लें गी ओह् अपने आप अपनी भाषा सैटिंगां च दिखग।';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'अपने आप गिण्या: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle => 'गोपनीयता जगह बदलाव (3 km तक्कर)';

  @override
  String get sellPrivacyShiftBody =>
      'सार्वजनिक पिन गी नेड़े दे इलाके च 3 km तक्कर सरकाइयै अपना असली घर छुपाओ। तुं\'दी असली जगह कदें सेव नेईं कीती जांदी ते न गै खरीदने आह्लें गी दस्सी जांदी ऐ।';

  @override
  String get sellPrivacyRadiusStandard => 'स्टैंडर्ड (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km दे अंदर';

  @override
  String get sellPrivacyRadius3Km => '3 km दे अंदर';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'बद्ध कोला बद्ध घेरा: $maxKm km · हुन दा बदलाव: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI फोटो ड्राफ्ट';

  @override
  String get sellAiDraftCta => 'AI कन्नै अपने आप भरो';

  @override
  String get sellAiDraftApplyAll => 'सब्भ लागू करो';

  @override
  String get sellAiDraftPromptLabel => 'AI आस्तै झटपट जानकारी जोड़ो (वैकल्पिक)';

  @override
  String get sellAiDraftPromptHint =>
      'जि\'यां 10 cent प्लाट 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI तुं\'दी फोटुएं ते नोटां कोला कैटेगरी, सिरनावां, विवरण, कीमत ते खासियतां भरदा ऐ।';

  @override
  String get sellAiDraftSubmitting =>
      'AI विश्लेषण आस्तै फोटुएं भेजी जा करदियां न...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'फोटुएं दी जांच होआ करदी ऐ... (पोल $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'अपने आप जारी रक्खो';

  @override
  String get sellAiDraftContinueManuallyShort => 'अपने आप जारी रक्खो';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'पब्लिश लिस्टिंगां पर कैटेगरी लॉक ऐ। $suggestedLabel च पोस्ट करने आस्तै नमीं लिस्टिंग बनाओ।';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return '$currentLabel दे बजाय $suggestedLabel लगदा ऐ। अपने आप बदलने आस्तै \"सब्भ लागू करो\" पर टैप करो।';
  }

  @override
  String get sellAiDraftRegenerate => 'दोबारा बनाओ';

  @override
  String get sellAiDraftTimeout =>
      'AI अपने आप भरने दा समय खत्म होई गेआ। जानकारी अपने आप भरो जां दोबारा कोशश करो।';

  @override
  String get sellAiDraftFailed =>
      'AI अपने आप भरना फेल होया। अपने आप जारी रक्खो जां दोबारा कोशश करो।';

  @override
  String get sellAiDraftRetry => 'दोबारा कोशश करो';

  @override
  String get sellHintsBannerTitle => 'पब्लिश करने कोला पैह्लें';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cent · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'प्लाट फिट करो';

  @override
  String get sellVideoExternalUrlInvalid =>
      'सही YouTube, Instagram Reel, जां Facebook वीडियो लिंक पाओ';

  @override
  String get sellVideoTitle => 'छोटा वीडियो (वैकल्पिक)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · अपने आप कंप्रेस <= 30 MB (बद्ध कोला बद्ध 50 MB)';

  @override
  String get sellVideoCancel => 'रद्द करो';

  @override
  String get sellVideoAttach => 'जोड़ो';

  @override
  String get sellVideoRemoveTooltip => 'वीडियो हटाओ';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'तेज अपलोड आस्तै वीडियो ठीक कीता जा करदा ऐ… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'जां YouTube / Instagram / Facebook लिंक';

  @override
  String get sellVideoExternalUrlHelper =>
      'कोई बी वीडियो लंबाई मंजूर ऐ (वैकल्पिक)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel कोला मैंबर';
  }

  @override
  String get sellerActiveTab => 'सक्रिय लिस्टिंगां';

  @override
  String get sellerSoldTab => 'विकी गेइयां';

  @override
  String get sellerSoldCountLabel => 'विकियां';

  @override
  String get sellerRatingLabel => 'रेटिंग';

  @override
  String get sellerReportSeller => 'रिपोर्ट करो';

  @override
  String get sellerBlockSeller => 'ब्लाक करो';

  @override
  String get sellerUnblockSeller => 'अनब्लाक करो';

  @override
  String get sellerBlockedBanner => 'तुसें इस बेचने आह्ले गी ब्लाक कीता ऐ।';

  @override
  String get sellerReportSubmitted => 'रिपोर्ट भेजी गेई। धन्यवाद।';

  @override
  String get sellerUnavailableTitle =>
      'इस बेचने आह्ले दी प्रोफाइल उपलब्ध नेईं ऐ';

  @override
  String get sellerNoActiveListings =>
      'इस बेचने आह्ले कोला हुन कोई सक्रिय लिस्टिंग नेईं ऐ।';

  @override
  String get sellerNoSoldListings => 'अजें कोई विकी लिस्टिंग नेईं ऐ।';

  @override
  String get sellerLoadMore => 'होर लोड करो';

  @override
  String get sellerRetry => 'दोबारा कोशश';

  @override
  String get sellerCancel => 'रद्द करो';

  @override
  String get sellerConfirm => 'पक्का करो';

  @override
  String get sellerBlockConfirmBody =>
      'तुसेंगी हुन इस बेचने आह्ले दियां लिस्टिंगां नेईं दिक्खनियां।';

  @override
  String get sellerPhoneVerified => 'फोन तस्दीकशुदा';

  @override
  String get sellerEmailVerified => 'ईमेल तस्दीकशुदा';

  @override
  String get sellerIdVerified => 'ID तस्दीकशुदा';

  @override
  String get sellerRepliesWhenAvailable => 'वेह्ल मिलने पर जवाब दिंदा ऐ';

  @override
  String get sellerRepliesIn30Min => 'आमतौर पर ~30 मिनट च जवाब दिंदा ऐ';

  @override
  String get sellerRepliesWithin2Hrs => 'आमतौर पर 2 घंटे अंदर जवाब दिंदा ऐ';

  @override
  String get sellerRepliesWithinDay => 'आमतौर पर इक दिन अंदर जवाब दिंदा ऐ';

  @override
  String get sellerDealerGstVerified => 'तस्दीकशुदा डीलर (GST)';

  @override
  String get sellerReviewsTab => 'समीक्षां';

  @override
  String get sellerReviewsUnavailable => 'अजें कोई तस्दीकशुदा समीक्षा नेईं ऐ।';

  @override
  String get sellerNoVerifiedDealReviews =>
      'अजें कोई तस्दीकशुदा सौदा समीक्षा नेईं ऐ।';

  @override
  String get sellerReviewTagPunctual => 'समे दा पाबंद';

  @override
  String get sellerReviewTagFairPrice => 'वाजिब मुल्ल';

  @override
  String get sellerReviewTagItemAsDescribed => 'दस्से मुजब';

  @override
  String get sellerReviewTagResponsive => 'तुरंत जवाब';

  @override
  String get sellerReviewTagPolite => 'नर्म सुभाऽ';

  @override
  String get sellerReviewPolicyWindowBadge => '14 दिन समय • 48 घंटे इक एडिट';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName आस्तै तस्दीकशुदा समीक्षा लिखो';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName कन्नै सौदे गी रेट करो';
  }

  @override
  String get sellerReviewCommentHint =>
      'सौदे दा तजुर्बा सांझा करो (ज़रूरी नेईं)';

  @override
  String get sellerReviewWindowClosed =>
      'समीक्षा भेजने दा 14 दिन दा समय मुक्की गेआ ऐ।';

  @override
  String get sellerReviewSaveSingleEdit => 'इक एडिट सेव करो';

  @override
  String get sellerReviewSubmitVerified => 'तस्दीकशुदा समीक्षा भेजो';

  @override
  String get sellerReviewEditedBadge => 'एडिट होया (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 घंटे इक एडिट खुला';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 दिन तस्दीक सौदा';

  @override
  String get sellerReviewVerifiedDealBadge => 'तस्दीक सौदा';

  @override
  String get sellerReviewEditOnceButton => 'इक बारी एडिट (48h)';

  @override
  String get settingsAppBarTitle => 'सैटिंगां';

  @override
  String get settingsSectionLanguage => 'भाशा ते इलाका';

  @override
  String get settingsSectionAppearance => 'दिखावट ते डेटा';

  @override
  String get settingsThemeTitle => 'थीम';

  @override
  String get settingsThemeSystem => 'सिस्टम';

  @override
  String get settingsThemeLight => 'चिट्टा';

  @override
  String get settingsThemeDark => 'न्ह्यारा';

  @override
  String get settingsNightMapTitle => 'रात दा नक्शा मोड';

  @override
  String get settingsNightMapAuto => 'ऑटो (शाम 6–सवेर 6 IST)';

  @override
  String get settingsNightMapDark => 'हमेशां न्ह्यारा';

  @override
  String get settingsNightMapMatch => 'ऐप दे मुताबिक';

  @override
  String get settingsLowDataTitle => 'घट्ट डेटा मोड';

  @override
  String get settingsLowDataSubtitle =>
      'निक्की 320px तस्वीरां बरतो ते प्रीफ़ैचिंग बंद रक्खो';

  @override
  String get settingsSectionPrivacy => 'निजता ते सुरक्षा';

  @override
  String get settingsLocationPrecisionTitle => 'डिफ़ॉल्ट थाह्र सटीकता';

  @override
  String get settingsPrecisionApprox => 'अंदाजिया (250–600m · सुझाये दा)';

  @override
  String get settingsPrecisionExact => 'ठीक पिन';

  @override
  String get settingsShowPhoneTitle => 'मंजूर सौदे पर फोन दस्सो';

  @override
  String get settingsBlockedUsersTitle => 'ब्लॉक कीते यूज़र';

  @override
  String get settingsNoBlockedUsers => 'कोई ब्लॉक यूज़र नेईं ऐ।';

  @override
  String get settingsUnblock => 'अनब्लॉक करो';

  @override
  String get settingsSectionNotifications => 'सूचनां ते शांत समें';

  @override
  String get settingsNotifNewMatch => 'सेव कीती खोज दे नमें मेल';

  @override
  String get settingsNotifPriceDrop => 'कीमत च गिरावट';

  @override
  String get settingsNotifMessages => 'चैट सुनेहे';

  @override
  String get settingsNotifOffers => 'ऑफर ते मुलाकातां';

  @override
  String get settingsNotifMarketing => 'सुझाअ ते अपडेट';

  @override
  String get settingsQuietHoursTitle => 'शांत समें (22:00–07:00 IST · चरण 2)';

  @override
  String get settingsSectionLegal => 'कानूनी ते शिकायत अधिकारी';

  @override
  String get settingsProhibitedTitle => 'मना कीती चीज़ां दी नीति';

  @override
  String get settingsGrievanceTitle => 'शिकायत अधिकारी (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'कानूनी ते नीति दिक्खो';

  @override
  String get settingsSectionAccount => 'तुं\'दा डेटा ते अकाउंट';

  @override
  String get settingsExportDataTitle => 'मेरा डेटा एक्सपोर्ट करो (DPDP)';

  @override
  String get settingsExportQueued =>
      'डेटा एक्सपोर्ट दी अर्ज़ी मिल गेई (24 घंटें च तैयार होग)।';

  @override
  String get settingsExportReady => 'तुं\'दा डेटा एक्सपोर्ट तैयार ऐ।';

  @override
  String get settingsLogoutTitle => 'लॉग आउट करो';

  @override
  String get settingsLogoutAllDevices => 'सारे डिवाइसें कोला साइन आउट करो';

  @override
  String get settingsDeleteAccountTitle => 'अकाउंट मटाओ';

  @override
  String get settingsDeleteAccountWarning =>
      'हमेशां आस्तै मटाने गी पक्का करने लई वड्डे अक्खरें च DELETE लिखो। एह् वापस नेईं होई सकदा।';

  @override
  String get settingsCancel => 'रद्द करो';

  @override
  String get settingsConfirmDelete => 'हमेशां आस्तै मटाओ';

  @override
  String get settingsActiveDealConflictTitle => 'इक सक्रिय सौदा चल्दा ऐ';

  @override
  String get settingsSectionSupportAbout => 'सहायता ते बारे च';

  @override
  String get settingsShareAppTitle => 'Sell-Ox शेयर करो';

  @override
  String get settingsShareAppSubtitle =>
      'दोस्तें ते पड़ोसियें गी ऐप दी सलाह देओ';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox शेयर करो';

  @override
  String get settingsShareButtonLabel => 'शेयर करो';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox दिक्खो — केरल आस्तै नक्शे पर आधारित नेड़ला मार्केटप्लेस! नेड़े सुरक्षित खरीदो ते बेचो: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play पर रेटिंग देओ';

  @override
  String get settingsRateAppSubtitle => 'छोटे रिव्यू कन्नै Sell-Ox दी मदद करो';

  @override
  String get settingsHelpFaqTitle => 'मदद ते FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'आम सुआल ते झटपट जवाब';

  @override
  String get settingsHelpFooterPrompt => 'अज्जै बी मदद चाहिदी ऐ?';

  @override
  String get settingsHelpFooterButton => 'अज्जै बी मदद चाहिदी? फीडबैक भेजो';

  @override
  String get settingsHelpGrievanceLabel => 'शिकायत अधिकारी';

  @override
  String get settingsSendFeedbackTitle => 'फीडबैक भेजो';

  @override
  String get settingsSendFeedbackSubtitle =>
      'साढ़ी टीम कन्नै बग, विचार जां तारीफ शेयर करो';

  @override
  String get settingsFeedbackCategoryLabel => 'वर्ग';

  @override
  String get settingsFeedbackCategoryBug => 'बग';

  @override
  String get settingsFeedbackCategoryIdea => 'विचार';

  @override
  String get settingsFeedbackCategoryPraise => 'तारीफ';

  @override
  String get settingsFeedbackCategoryOther => 'होर';

  @override
  String get settingsFeedbackRatingLabel => 'रेटिंग (वैकल्पिक)';

  @override
  String get settingsFeedbackMessageHint =>
      'दस्सो तुस क्या सोचदे ओ (घट्टो-घट्ट 3 अक्खर)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'किरपा करियै घट्टो-घट्ट 3 अक्खर लिखो।';

  @override
  String get settingsFeedbackSubmit => 'फीडबैक जमा करो';

  @override
  String get settingsFeedbackSuccessTitle => 'धन्नवाद! फीडबैक मिली गेआ।';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox गी होर बेहतर बनाने आस्तै साढ़ी टीम एह्दे पर गौर करग।';

  @override
  String get settingsFeedbackError =>
      'फीडबैक नेईं भेज होया। किरपा करियै दोबारा कोशश करो।';

  @override
  String get settingsFeedbackRateButton => 'Google Play पर रेटिंग देओ';

  @override
  String get settingsFeedbackDone => 'होई गेआ';

  @override
  String get settingsConfirmExitTitle => 'बाह्र जाने कोला पैह्लें पक्का करो';

  @override
  String get settingsConfirmExitSubtitle =>
      'बैक दबाने पर पक्का करने दा डायलॉग दस्सो';

  @override
  String get settingsAppVersionTitle => 'ऐप वर्जन';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox कोला बाह्र जाना?';

  @override
  String get settingsExitDialogBody => 'क्या तुस ऐप बंद करना चाहंदे ओ?';

  @override
  String get settingsExitDialogDontAskAgain => 'दोबारा न पुच्छो';

  @override
  String get settingsExitDialogConfirm => 'बाह्र जाओ';

  @override
  String get settingsMoreLanguages => 'होर भाशां';

  @override
  String get settingsFaq1Q =>
      '1. नक्शे दे पिन ते निजता ऑफसेट कि\'यां कम्म करदे न?';

  @override
  String get settingsFaq1A =>
      'डिफ़ॉल्ट रूप च, लिस्टिंगां अंदाजिया थाह्र ऑफसेट (250–600m) बरतदियां न तां जे तुं\'दा ठीक घर दा पता निजी रवै। तुस एह् डिफ़ॉल्ट सैटिंगां → निजता ते सुरक्षा च जां हर लिस्टिंग आस्तै बदली सकदे ओ।';

  @override
  String get settingsFaq2Q =>
      '2. AI फोटो ड्राफ्ट कन्नै इश्तिहार कि\'यां पावां?';

  @override
  String get settingsFaq2A =>
      'बेचो टैब दबाओ, अपनी चीज़ दी तस्वीरां खींचो जां अपलोड करो, ते AI Draft दबाओ। Sell-Ox इक सिरलेख, वर्ग, वेरवा ते कीमत दा अंदाजा सुझौग जेह्ड़ा तुस पब्लिश करने कोला पैह्लें दिक्खी सकदे ओ।';

  @override
  String get settingsFaq3Q =>
      '3. चैट कि\'यां करां, ऑफर कि\'यां भेज़ां, जां SafeMeetSpot मुलाकात कि\'यां तय करां?';

  @override
  String get settingsFaq3A =>
      'कुसै बी लिस्टिंग गी खोलो ते चैट दबाओ। गल्लबात च तुस तय कीमत दा ऑफर भेजी सकदे ओ जां नेड़े दे SafeMeetSpot सार्वजनिक थाह्र पर मुलाकात तय करी सकदे ओ।';

  @override
  String get settingsFaq4Q =>
      '4. अपना अकाउंट (फोन / DigiLocker / डीलर) कि\'यां वेरिफाई करां?';

  @override
  String get settingsFaq4A =>
      'मैं → वेरिफिकेशन पर जाओ। इश्तिहार पाने कोला पैह्लें फोन वेरिफिकेशन जरूरी ऐ। तुस चाहो तां DigiLocker राहीं अपनी पछाण वेरिफाई करी सकदे ओ जां डीलर बैज आस्तै कागज़ात जमा करी सकदे ओ।';

  @override
  String get settingsFaq5Q =>
      '5. कुसै यूज़र जां लिस्टिंग दी रिपोर्ट जां ब्लॉक कि\'यां करां?';

  @override
  String get settingsFaq5A =>
      'लिस्टिंग जां चैट थ्रेड मेन्यू (⋮) खोलो ते रिपोर्ट जां ब्लॉक चुनो। तुस कदें बी सैटिंगां → निजता ते सुरक्षा → ब्लॉक कीते यूज़र च जाइयै यूज़रें गी दिक्खी ते अनब्लॉक करी सकदे ओ।';

  @override
  String get settingsFaq6Q =>
      '6. रेफरल क्रेडिट कन्नै लिस्टिंग कि\'यां बूस्ट करां?';

  @override
  String get settingsFaq6A =>
      'मैं → रेफर ते मुफ्त बूस्ट कोला अपना इनवाइट कोड शेयर करो। जदूं दोस्त जुड़दे ते वेरिफाई होंदे न, तां तुं\'गी क्रेडिट मिलदे न जिंदे कन्नै तुस नक्शे ते फीड पर वध दिखाई देने आस्तै लिस्टिंग बूस्ट करी सकदे ओ।';

  @override
  String get settingsFaq7Q =>
      '7. अपना अकाउंट ते डेटा कि\'यां एक्सपोर्ट जां मटावां?';

  @override
  String get settingsFaq7A =>
      'सैटिंगां → तुं\'दा डेटा ते अकाउंट पर जाओ। तुस DPDP डेटा एक्सपोर्ट दी मांग करी सकदे ओ जां DELETE लिखियै अपना अकाउंट हमेशां आस्तै मटाई सकदे ओ (जदूं कोई सक्रिय सौदा बाकी न रवै)।';

  @override
  String get settingsFaq8Q => '8. ऐप दी भाशा कि\'यां बदलां?';

  @override
  String get settingsFaq8A =>
      'अंग्रेजी ते मलयालम च झटपट बदलने आस्तै सैटिंगां → भाशा ते इलाका खोलो। होर भारतीय भाशां छेती आ\'रियां न।';

  @override
  String get settingsFaq9Q =>
      '9. ब्रोकरें ते डीलरें आस्तै केह्ड़ियां सुविधां मौजूद न?';

  @override
  String get settingsFaq9A =>
      'वेरिफाई डीलरें गी वध सक्रिय लिस्टिंग कोटा, मेरी लिस्टिंगां कोला बैच ड्राफ्ट अपलोड, प्रोफाइल पर डीलर बैज, ते व्यवस्थित इन्वेंटरी प्रबंधन टूल मिलदे न।';

  @override
  String get settingsFaq10Q => '10. शिकायत अधिकारी कन्नै संपर्क कि\'यां करां?';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 दे तैह्त, तुस सीधे साढ़े शिकायत अधिकारी गी $email पर ईमेल करी सकदे ओ। अस 24 घंटें च जवाब दिन्ने आं ते 15 दिनें च समाधान करने आं।';
  }

  @override
  String get settingsQuietHoursIstTitle => 'शांत समें (IST)';

  @override
  String get settingsQuietHoursDisabled => 'बंद ऐ';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'शुरू: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'खत्म: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode सूचनां हमेशां शांत समें गी छड्डी दिंदियां न।';
  }

  @override
  String get settingsLowDataModeTileTitle => 'घट्ट डेटा मोड';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'मोबाइल डेटा बचाने आस्तै निक्के thumb_320 तस्वीर प्रीव्यू बरतो।';

  @override
  String get shellExitDialogTitle => 'Sell-Ox बंद करो?';

  @override
  String get shellExitDialogBody => 'क्या तुस ऐप बंद करना चाहंदे ओ?';

  @override
  String get shellExitDialogDontAsk => 'दोबारा न पुच्छो';

  @override
  String get shellExitDialogCancel => 'रद्द करो';

  @override
  String get shellExitDialogConfirm => 'बंद करो';

  @override
  String get shellExitBackAgainHint => 'बंद करने आस्तै दोबारा बैक दबाओ';

  @override
  String get shellModePickerTitle => 'मार्केटप्लेस मोड चुनो';

  @override
  String get shellComingSoon => 'जल्दी आंदा ऐ';

  @override
  String get shellComingSoonTag => 'जल्दी आंदा ऐ';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, डिफॉल्ट दायरा $km किलोमीटर';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, जल्दी आंदा ऐ';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'मौजूदा मोड: $modeLabel। श्रेणी मोड बदलने आस्तै टैप करो';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI सहायक';

  @override
  String get shellNotificationsLabel => 'सूचनां';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'सूचनां, $count अनपढ़ियां';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label टैब';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label टैब, $count अनपढ़े सुनेहे';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label टैब, सत्यापन जां कार्रवाई बाकी ऐ';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'लिस्टिंग बनाओ ($label)';
  }

  @override
  String get shellFiltersTitle => 'फिल्टर';

  @override
  String get shellFiltersReset => 'रीसेट करो';

  @override
  String shellFiltersShowCount(int count) {
    return '$count लिस्टिंगां दस्सो';
  }

  @override
  String get shellFiltersApply => 'फिल्टर लागू करो';

  @override
  String get shellFiltersEmpty => 'इस श्रेणी आस्तै होर कोई फिल्टर नेईं ऐ।';

  @override
  String get shellPlotAreaLabel => 'प्लॉट दा क्षेत्रफल';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'हां · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'बढ़िया';

  @override
  String get shellFairPriceGreat => 'बढ़िया सौदा';

  @override
  String get shellFairPriceFairCompact => 'ठीक';

  @override
  String get shellFairPriceFair => 'सही मुल्ल';

  @override
  String get shellFairPriceHighCompact => 'ज़्यादा';

  @override
  String get shellFairPriceHigh => 'थोड़ा ज़्यादा';

  @override
  String get shellFairPriceOverpriced => 'महंगा';

  @override
  String get shellFairPriceUnknownCompact => 'अंदाजा नेईं';

  @override
  String get shellFairPriceUnknown => 'कोई अंदाजा नेईं';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'सही मुल्ल दा फैसला: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'अपडेट जरूरी ऐ';

  @override
  String get shellForceUpdateBody =>
      'ऐप जारी रक्खने आस्तै कृपा करी Google Play पर Sell-Ox गी नवीनतम वर्जन पर अपडेट करो।';

  @override
  String get shellForceUpdateButton => 'Google Play पर अपडेट करो';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'नवीनतम वर्जन: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'कुल $price';
  }

  @override
  String get shellWatchlistRemove => 'वॉचलिस्ट कोला हटाओ';

  @override
  String get shellWatchlistAdd => 'वॉचलिस्ट च सेव करो';

  @override
  String get shellListingReserved => 'आरक्षित';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age अपडेट कीता';
  }

  @override
  String get shellPricePinWithBoundary => 'प्लॉट सीमा कन्नै';

  @override
  String get shellPricePinPromoted => 'प्रमोटेड';

  @override
  String get shellSafetyReport => 'रिपोर्ट करो';

  @override
  String get shellSafetyDismissTooltip => 'चेतावनी हटाओ';

  @override
  String get shellSafetyPrefixInfo => 'सुरक्षा सलाह';

  @override
  String get shellSafetyPrefixWarning => 'सुरक्षा सावधानी';

  @override
  String get shellSafetyPrefixDanger => 'सुरक्षा चेतावनी';

  @override
  String get shellSelectOptionPlaceholder => 'विकल्प चुनो';

  @override
  String get shellSelectDatePlaceholder => 'तारीख चुनो';

  @override
  String get shellAiSuggestedBadge => 'AI सुझाव';

  @override
  String get shellSearchEllipsisHint => 'खोजो...';

  @override
  String get shellReferralPrompt => 'रेफरल कोड ऐ?';

  @override
  String get shellReferralCodeLabel => 'रेफरल कोड';

  @override
  String get verificationAppBarTitle => 'तस्दीक ते भरोसा';

  @override
  String get verificationRequiredForSellBanner =>
      'लिस्टिंग पब्लिश करने ते चैट शुरू करने आस्तै अपना मोबाइल नंबर इक बारी तस्दीक करो।';

  @override
  String get verificationTrustScoreTitle => 'भरोसा स्कोर';

  @override
  String get verificationUnlockedTitle => 'खुलदे अधिकार';

  @override
  String get verificationUnlockedPhone =>
      '20 लिस्टिंगां पब्लिश करो · चैट शुरू करो · रीड-ओनली PAT बनाओ';

  @override
  String get verificationUnlockedBasic =>
      'चीजां दिक्खो ते सेव करो (बेचने ते चैट आस्तै फोन तस्दीक करो)';

  @override
  String get verificationPhoneTitle => 'मोबाइल नंबर';

  @override
  String get verificationPhoneSubtitle =>
      'बेचने ते सुनेहे भेजने आस्तै जरूरी (Google यूजर्स आस्तै OTP लिंक)';

  @override
  String get verificationVerifyPhoneCta => 'फोन तस्दीक करो';

  @override
  String get verificationEmailTitle => 'ईमेल पता';

  @override
  String get verificationEmailSubtitle => '+5 भरोसा स्कोर ते अकाउंट रिकवरी';

  @override
  String get verificationVerifyEmailCta => 'OTP कन्नै ईमेल तस्दीक करो';

  @override
  String get verificationGovtIdTitle => 'सरकारी ID (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / पासपोर्ट (+20 भरोसा स्कोर)। असली ID कदें सेव नेईं कीती जंदी।';

  @override
  String get verificationDealerGstTitle => 'डीलर GST';

  @override
  String get verificationDealerGstSubtitle =>
      'प्रो स्टोरफ्रंट बैज ते 200 सक्रिय लिस्टिंगां दी सीमा';

  @override
  String get verificationPhase3ComingSoon => 'फेज 3 च औग';

  @override
  String get verificationStatusVerified => 'तस्दीक होई';

  @override
  String get verificationStatusPending => 'बाकी ऐ';

  @override
  String get verificationStatusRejected => 'नामंजूर';

  @override
  String get verificationStatusUnverified => 'तस्दीक नेईं होई';

  @override
  String get verificationSendOtp => 'OTP भेजो';

  @override
  String get verificationVerifyOtp => 'कोड तस्दीक करो';

  @override
  String get verificationOtpHint => '6 अंकें दा OTP';

  @override
  String verificationResendIn(int sec) {
    return '${sec}s च दोबारा भेजो';
  }

  @override
  String get verificationResend => 'OTP दोबारा भेजो';

  @override
  String get verificationEmailVerifiedSuccess =>
      'ईमेल कामयाबी कन्नै तस्दीक होई गेई!';

  @override
  String get verificationPhoneVerifiedSuccess => 'फोन नंबर तस्दीक होई गेआ!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count कोशशां बाकी न';
  }

  @override
  String get verificationKycStartError =>
      'KYC तस्दीक शुरू नेईं होई सकी। मेहरबानी करियै दोबारा कोशश करो।';

  @override
  String get verificationKycBrowserError =>
      'तस्दीक ब्राउजर नेईं खुल्ली सकेआ। मेहरबानी करियै दोबारा कोशश करो।';

  @override
  String get verificationManualReviewSubmitted =>
      'तस्दीक अर्जी भेजी गेई — जांच अधीन ऐ। मंजूर होने पर तुसेंगी दस्सेआ जाग।';

  @override
  String get verificationDealerSubmitted =>
      'डीलर तस्दीक भेजी गेई — जांच अधीन ऐ।';

  @override
  String get verificationDealerResubmit => 'दोबारा भेजो';

  @override
  String get verificationDealerVerifyCta => 'डीलर दे तौर पर तस्दीक करो';

  @override
  String get verificationRetry => 'दोबारा कोशश करो';

  @override
  String get verificationChangeEmail => 'ईमेल बदलो';

  @override
  String get verificationChangeNumber => 'नंबर बदलो';

  @override
  String get verificationDealerSheetTitle => 'डीलर GST / RERA तस्दीक';

  @override
  String get verificationDealerSheetSubtitle =>
      'प्रो स्टोरफ्रंट बैज ते बद्ध लिस्टिंग सीमा खोलने आस्तै अपने कारोबार दी जानकारी भेजो।';

  @override
  String get verificationDealerBusinessNameLabel => 'कारोबार दा नां *';

  @override
  String get verificationDealerBusinessNameHint =>
      'जि\'यां Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (ज़रूरी नेईं)';

  @override
  String get verificationDealerGstinHelper =>
      '15 अक्षरें दा GSTIN फॉर्मेट (जि\'यां 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA रजिस्ट्रेशन ID (ज़रूरी नेईं)';

  @override
  String get verificationDealerSubmitting => 'भेजेआ जा दा ऐ...';

  @override
  String get verificationDealerSubmitCta => 'तस्दीक आस्तै भेजो';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ड्राइविंग लाइसेंस';

  @override
  String get verificationDocPassport => 'पासपोर्ट';

  @override
  String get verificationIdVerifiedBadge => 'ID तस्दीकशुदा';

  @override
  String get verificationGovtIdSemantic => 'सरकारी ID KYC तस्दीक';

  @override
  String get verificationGovtIdCardTitle => 'सरकारी ID KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox कदें बी असली आधार जां PAN नंबर इकट्ठा जां सेव नेईं करदा। तस्दीक बाहरी टोकनाइज्ड KYC सेशन राहीं हुंदी ऐ।';

  @override
  String get verificationMaskedIdLabel => 'ढकी ID';

  @override
  String get verificationTokenRefLabel => 'टोकन रेफरेंस';

  @override
  String get verificationResumeKycSession => 'टोकनाइज्ड KYC सेशन जारी रक्खो';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc राहीं तस्दीक करो';
  }
}
