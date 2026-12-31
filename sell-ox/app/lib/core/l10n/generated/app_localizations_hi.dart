// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Hindi (`hi`).
class AppLocalizationsHi extends AppLocalizations {
  AppLocalizationsHi([String locale = 'hi']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'हाइपरलोकल मैप-फ़र्स्ट मार्केटप्लेस';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'खोजें';

  @override
  String get navBrowse => 'ब्राउज़';

  @override
  String get navSell => 'बेचें';

  @override
  String get navDeals => 'डील्स';

  @override
  String get navMe => 'मैं';

  @override
  String get modeAll => 'सभी आइटम';

  @override
  String get modeRealEstate => 'रियल एस्टेट';

  @override
  String get modeMotors => 'वाहन';

  @override
  String get modeGadgets => 'मोबाइल और गैजेट्स';

  @override
  String get modeAppliances => 'घरेलू उपकरण';

  @override
  String get modeFurniture => 'फ़र्नीचर और घर';

  @override
  String get modeFashion => 'फ़ैशन और लाइफस्टाइल';

  @override
  String get modeHobbies => 'शौक, किताबें और खेल';

  @override
  String get modePets => 'पालतू पशु और सामान';

  @override
  String get modeCommercial => 'वाणिज्यिक और औद्योगिक';

  @override
  String get modeFree => 'मुफ़्त और गिवअवे';

  @override
  String get actionRetry => 'पुनः प्रयास करें';

  @override
  String get actionCancel => 'रद्द करें';

  @override
  String get actionConfirm => 'पुष्टि करें';

  @override
  String get actionSave => 'सहेजें';

  @override
  String get actionApply => 'लागू करें';

  @override
  String get actionReset => 'सब रीसेट करें';

  @override
  String get actionClose => 'बंद करें';

  @override
  String get actionBack => 'पीछे';

  @override
  String get actionNext => 'आगे';

  @override
  String get actionContinue => 'जारी रखें';

  @override
  String get actionSearch => 'खोजें';

  @override
  String get actionFilter => 'फ़िल्टर';

  @override
  String get actionSort => 'क्रमबद्ध करें';

  @override
  String get actionShare => 'शेयर करें';

  @override
  String get actionReport => 'रिपोर्ट करें';

  @override
  String get actionApprove => 'स्वीकृत करें';

  @override
  String get actionReject => 'अस्वीकृत करें';

  @override
  String get actionListView => 'सूची दृश्य';

  @override
  String get actionMapView => 'मैप दृश्य';

  @override
  String get searchPlaceholder =>
      '\'activa kazhakootam\' या \'വീട് കഴക്കൂട്ടം\' खोजें';

  @override
  String get searchThisArea => 'इस क्षेत्र में खोजें';

  @override
  String get verdictGreatDeal => 'शानदार डील';

  @override
  String get verdictFairPrice => 'उचित दाम';

  @override
  String get verdictAboveMarket => 'बाज़ार से अधिक';

  @override
  String get verdictOverpriced => 'ज़्यादा महंगा';

  @override
  String get verdictUnknown => 'कोई अनुमान नहीं';

  @override
  String get badgePromoted => 'प्रमोटेड';

  @override
  String get badgeVerified => 'सत्यापित';

  @override
  String get badgeTakenInApp => 'Sell-Ox में ली गई फ़ोटो';

  @override
  String get badgeNegotiable => 'मोलभाव संभव';

  @override
  String get priceFree => 'मुफ़्त';

  @override
  String get pricePerMonthSuffix => '/माह';

  @override
  String get pricePerCentSuffix => '/सेंट';

  @override
  String get pricePerSqftSuffix => '/वर्ग फ़ुट';

  @override
  String get pricePerAcreSuffix => '/एकड़';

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
    return 'अनुमानित क्षेत्र (~$meters मीटर)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'दृश्य में $count लिस्टिंग',
      one: 'दृश्य में 1 लिस्टिंग',
      zero: 'दृश्य में कोई लिस्टिंग नहीं',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'अभी';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes मि पहले';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours घंटे पहले';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days दिन पहले';
  }

  @override
  String get statusOfflineBanner =>
      'आप ऑफ़लाइन हैं। सहेजी गई लिस्टिंग दिखाई जा रही हैं।';

  @override
  String get errorGeneric => 'कुछ गलत हो गया। कृपया फिर से प्रयास करें।';

  @override
  String get errorNetwork =>
      'कनेक्ट नहीं हो पा रहा है। अपना इंटरनेट कनेक्शन जांचें।';

  @override
  String get errorUnauthorized => 'जारी रखने के लिए कृपया साइन इन करें।';

  @override
  String get errorNotFound => 'मांगा गया आइटम नहीं मिल सका।';

  @override
  String get errorRateLimited =>
      'बहुत अधिक अनुरोध। कृपया थोड़ी देर प्रतीक्षा करें।';

  @override
  String get splashContinueOffline => 'ऑफ़लाइन जारी रखें';

  @override
  String get splashContinueAsGuest => 'अतिथि के रूप में जारी रखें';

  @override
  String get splashTakingLonger =>
      'कनेक्ट होने में सामान्य से अधिक समय लग रहा है';

  @override
  String get forceUpdateTitle => 'अपडेट आवश्यक है';

  @override
  String get forceUpdateBody =>
      'मार्केटप्लेस का सुरक्षित उपयोग जारी रखने के लिए Sell-Ox का नया संस्करण आवश्यक है।';

  @override
  String get forceUpdateButton => 'ऐप अपडेट करें';

  @override
  String get suspendedTitle => 'खाता निलंबित';

  @override
  String get suspendedBody =>
      'आपका खाता अस्थायी रूप से निलंबित कर दिया गया है। यदि आपको लगता है कि यह एक गलती है, तो हमारे शिकायत अधिकारी से संपर्क करें।';

  @override
  String get suspendedContactGrievance => 'शिकायत अधिकारी से संपर्क करें';

  @override
  String get suspendedBackToGuest => 'अतिथि के रूप में ब्राउज़ करें';

  @override
  String get onboardingSkip => 'छोड़ें';

  @override
  String get onboardingLanguageTitle => 'अपनी भाषा चुनें';

  @override
  String get onboardingLanguageSubtitle =>
      'आप इसे कभी भी सेटिंग्स में बदल सकते हैं।';

  @override
  String get onboardingLocationTitle => 'अपने पास की लिस्टिंग खोजें';

  @override
  String get onboardingLocationSubtitle =>
      'फ़ोरग्राउंड लोकेशन केवल आपके आसपास 5–15 km की लिस्टिंग दिखाती है। बैकग्राउंड में कभी ट्रैक नहीं होती।';

  @override
  String get onboardingAllowLocation => 'लोकेशन की अनुमति दें';

  @override
  String get onboardingUseDefaultArea => 'डिफ़ॉल्ट शहर (बेंगलुरु) चुनें';

  @override
  String get onboardingLocalitySearchHint =>
      'शहर या क्षेत्र खोजें (जैसे बेंगलुरु, कोच्चि)';

  @override
  String get onboardingLocationDenied =>
      'लोकेशन अनुमति नहीं मिली। नीचे अपना शहर चुनें या डिफ़ॉल्ट क्षेत्र से जारी रखें।';

  @override
  String get onboardingLocationOpenSettings => 'ऐप सेटिंग्स खोलें';

  @override
  String get onboardingLocationOffline =>
      'ऑफ़लाइन — केरल के प्रमुख क्षेत्र दिखाए जा रहे हैं';

  @override
  String get onboardingLocationEmpty =>
      'कोई मेल खाने वाला क्षेत्र नहीं मिला। \'बेंगलुरु\', \'मुंबई\' या \'कोच्चि\' खोजें।';

  @override
  String get onboardingModesTitle => 'आज आप क्या खोज रहे हैं?';

  @override
  String get onboardingModesSubtitle =>
      'अपनी होम स्क्रीन को वैयक्तिकृत करने के लिए एक या अधिक श्रेणियाँ चुनें।';

  @override
  String get onboardingAiTitle => 'अपना AI सहायक कनेक्ट करें';

  @override
  String get onboardingAiSubtitle =>
      'MCP के ज़रिए Claude, Gemini, ChatGPT या Cursor से लिस्टिंग खोजें, दाम तुलना करें और अलर्ट पाएँ।';

  @override
  String get onboardingSignInConnectAi => 'साइन इन करें और AI जोड़ें';

  @override
  String get onboardingStartExploring => 'खोजना शुरू करें';

  @override
  String get authSignInTitle => 'Sell-Ox में साइन इन करें';

  @override
  String get authSignInSubtitle =>
      'जारी रखने के लिए अपने फ़ोन नंबर या Google से सत्यापित करें।';

  @override
  String get authReasonDeals =>
      'अपना नंबर साझा किए बिना सुरक्षित चैट करने के लिए साइन इन करें।';

  @override
  String get authReasonSell =>
      'लिस्टिंग पोस्ट करने के लिए अपना नंबर सत्यापित करें।';

  @override
  String get authReasonDefault =>
      'आइटम सहेजने, चैट करने और ऑफ़र देने के लिए साइन इन करें।';

  @override
  String get authMobileNumberLabel => 'मोबाइल नंबर';

  @override
  String get authMobileNumberHint => '10-अंकों का मोबाइल नंबर';

  @override
  String get authMobileNumberInvalid => 'सही मोबाइल नंबर दर्ज करें।';

  @override
  String get authSendOtp => '6-अंकों का OTP भेजें';

  @override
  String get authSendingOtp => 'कोड भेजा जा रहा है...';

  @override
  String get authOr => 'या';

  @override
  String get authContinueWithGoogle => 'Google के साथ जारी रखें';

  @override
  String get authGoogleUnavailable =>
      'इस बिल्ड में Google साइन-इन कॉन्फ़िगर नहीं है।';

  @override
  String get authDpdpNotice =>
      'जारी रखकर आप Sell-Ox की शर्तों और गोपनीयता नीति (DPDP अधिनियम अनुरूप) से सहमत होते हैं।';

  @override
  String get authOtpTitle => 'अपना नंबर सत्यापित करें';

  @override
  String authOtpSentTo(String phone) {
    return '$phone पर भेजा गया 6-अंकों का कोड दर्ज करें';
  }

  @override
  String get authOtpVerifyButton => 'सत्यापित करें और जारी रखें';

  @override
  String get authOtpVerifying => 'सत्यापन हो रहा है...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds सेकंड में OTP फिर से भेजें';
  }

  @override
  String get authOtpResendButton => 'OTP फिर से भेजें';

  @override
  String authOtpExpiresIn(String time) {
    return 'कोड $time में समाप्त होगा';
  }

  @override
  String get authOtpExpired => 'OTP समाप्त हो गया। कृपया नया कोड मांगें।';

  @override
  String get authOtpInvalid => 'गलत कोड। कृपया फिर से प्रयास करें।';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'गलत कोड। $remaining प्रयास शेष हैं।';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'OTP के बहुत अधिक प्रयास। $seconds सेकंड बाद फिर प्रयास करें या Google का उपयोग करें।';
  }

  @override
  String get authUseGoogleInstead => 'इसके बजाय Google साइन-इन का उपयोग करें';

  @override
  String get authNoInternet =>
      'इंटरनेट कनेक्शन नहीं है। साइन इन करने के लिए कनेक्ट करें।';

  @override
  String get placeholderComingSoon => 'इस फ़ेज़ में जल्द आ रहा है।';

  @override
  String get navExploreSemantic => 'खोजें मैप टैब';

  @override
  String get navBrowseSemantic => 'ब्राउज़ सूची टैब';

  @override
  String get navSellSemantic => 'लिस्टिंग बनाएँ (बेचें)';

  @override
  String get navDealsSemantic => 'डील्स टैब';

  @override
  String get navMeSemantic => 'मैं प्रोफ़ाइल टैब';

  @override
  String get actionEdit => 'संपादित करें';

  @override
  String get actionDelete => 'हटाएँ';

  @override
  String get actionViewAll => 'सभी देखें';

  @override
  String get actionChat => 'चैट';

  @override
  String get actionMakeOffer => 'ऑफ़र दें';

  @override
  String get actionClear => 'साफ़ करें';

  @override
  String get actionDone => 'पूर्ण';

  @override
  String get actionCopy => 'कॉपी करें';

  @override
  String get actionCopied => 'कॉपी किया गया';

  @override
  String get actionSignIn => 'साइन इन करें';

  @override
  String get actionSignOut => 'साइन आउट करें';

  @override
  String get statusLoading => 'लोड हो रहा है...';

  @override
  String get statusEmpty => 'अभी दिखाने के लिए कुछ नहीं है';

  @override
  String get statusOfflineShort => 'ऑफ़लाइन';

  @override
  String get statusDraft => 'ड्राफ़्ट';

  @override
  String get statusSold => 'बिक गया';

  @override
  String get statusReserved => 'आरक्षित';

  @override
  String get statusExpired => 'समाप्त';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count अपठित संदेश',
      one: '1 अपठित संदेश',
      zero: 'कोई अपठित संदेश नहीं',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count लंबित स्वीकृतियाँ',
      one: '1 लंबित स्वीकृति',
      zero: 'कोई लंबित स्वीकृति नहीं',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count फ़ोटो',
      one: '1 फ़ोटो',
      zero: 'कोई फ़ोटो नहीं',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI एक्शन स्वीकृतियाँ';

  @override
  String get agentActionsSubtitle =>
      'अपने कनेक्टेड AI सहायक द्वारा माँगे गए एक्शन की समीक्षा और स्वीकृति दें।';

  @override
  String get assistantTitle => 'Sell-Ox सहायक';

  @override
  String get assistantSubtitle =>
      'लिस्टिंग खोजने, दाम तुलना करने या अलर्ट लगाने के लिए अंग्रेज़ी या मलयालम में पूछें।';

  @override
  String get searchImageTitle => 'विज़ुअल खोज';

  @override
  String get searchImageSubtitle =>
      'पास में समान लिस्टिंग खोजने के लिए फ़ोटो लें या चुनें।';

  @override
  String get sellVerifyPhonePrompt =>
      'लिस्टिंग पोस्ट करने से पहले अपना फ़ोन नंबर सत्यापित करें।';

  @override
  String get offerTitle => 'ऑफ़र';

  @override
  String get offerSendTitle => 'ऑफ़र दें';

  @override
  String get offerCounterTitle => 'काउंटर ऑफ़र';

  @override
  String get offerAmountLabel => 'ऑफ़र राशि (₹)';

  @override
  String get offerAmountHint => 'अपनी ऑफ़र कीमत दर्ज करें';

  @override
  String get offerAmountInvalid => 'एक मान्य ऑफ़र राशि दर्ज करें।';

  @override
  String get offerMessageHint => 'विक्रेता के लिए वैकल्पिक संदेश';

  @override
  String get offerSubmitButton => 'ऑफ़र भेजें';

  @override
  String get offerCounterButton => 'काउंटर';

  @override
  String get offerAcceptButton => 'ऑफ़र स्वीकार करें';

  @override
  String get offerRejectButton => 'ऑफ़र अस्वीकार करें';

  @override
  String get offerWithdrawButton => 'ऑफ़र वापस लें';

  @override
  String get offerStatusPending => 'लंबित';

  @override
  String get offerStatusAccepted => 'स्वीकृत';

  @override
  String get offerStatusRejected => 'अस्वीकृत';

  @override
  String get offerStatusCountered => 'काउंटर किया गया';

  @override
  String get offerStatusWithdrawn => 'वापस लिया गया';

  @override
  String get offerStatusExpired => 'समाप्त';

  @override
  String offerExpiresIn(String time) {
    return 'ऑफ़र $time में समाप्त होगा';
  }

  @override
  String get offerSentConfirmation => 'विक्रेता को ऑफ़र भेजा गया।';

  @override
  String get offerAcceptedConfirmation =>
      'ऑफ़र स्वीकार हुआ। चैट में सुरक्षित पिकअप तय करें।';

  @override
  String get offerEmptyState => 'अभी कोई ऑफ़र नहीं।';

  @override
  String get fairPriceTitle => 'उचित दाम अनुमान';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'सामान्य सीमा: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'बाज़ार औसत: $median';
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
      other: '$count समान लिस्टिंग पर आधारित',
      one: '1 समान लिस्टिंग पर आधारित',
      zero: 'कोई समान लिस्टिंग नहीं',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'विश्वसनीय अनुमान के लिए पास का पर्याप्त डेटा नहीं है।';

  @override
  String get fairPriceDisclaimer =>
      'अनुमान पास की हालिया समान लिस्टिंग पर आधारित हैं और स्थिति के अनुसार बदल सकते हैं।';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'बाज़ार औसत से $percent% कम';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'बाज़ार औसत से $percent% अधिक';
  }

  @override
  String get assistantInputHint => 'अंग्रेज़ी या मलयालम में कुछ भी पूछें...';

  @override
  String get assistantSendSemantic => 'सहायक को संदेश भेजें';

  @override
  String get assistantThinking => 'सोच रहा है...';

  @override
  String get assistantClearChat => 'चैट साफ़ करें';

  @override
  String get assistantError =>
      'सहायक अभी जवाब नहीं दे सका। कृपया पुनः प्रयास करें।';

  @override
  String get assistantWelcome =>
      'नमस्ते! मैं आपके लिए पास की लिस्टिंग खोज सकता हूँ, उचित दाम जांच सकता हूँ या अलर्ट लगा सकता हूँ।';

  @override
  String get assistantSuggestionNearby => 'पास में स्कूटर खोजें';

  @override
  String get assistantSuggestionFairPrice => 'क्या यह कीमत उचित है?';

  @override
  String get assistantSuggestionAlert => 'कीमत गिरने पर मुझे अलर्ट करें';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count मेल खाने वाली लिस्टिंग मिलीं',
      one: '1 मेल खाने वाली लिस्टिंग मिली',
      zero: 'कोई मेल खाने वाली लिस्टिंग नहीं मिली',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'स्वीकृति की प्रतीक्षा में';

  @override
  String get agentActionStatusApproved => 'स्वीकृत';

  @override
  String get agentActionStatusRejected => 'अस्वीकृत';

  @override
  String get agentActionStatusExpired => 'समाप्त';

  @override
  String get agentActionStatusExecuted => 'पूर्ण';

  @override
  String get agentActionConfirmApprove => 'क्या इस AI एक्शन को स्वीकृत करें?';

  @override
  String get agentActionConfirmReject => 'क्या इस AI एक्शन को अस्वीकृत करें?';

  @override
  String get agentActionEmpty =>
      'आपकी स्वीकृति के लिए कोई AI एक्शन लंबित नहीं है।';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName द्वारा अनुरोधित';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time में समाप्त होगा';
  }

  @override
  String get agentActionHitlNotice =>
      'कनेक्टेड AI सहायकों के राइट एक्शन के लिए हमेशा आपकी मैनुअल स्वीकृति आवश्यक है।';

  @override
  String get boostTitle => 'लिस्टिंग बूस्ट करें';

  @override
  String get boostSubtitle =>
      'प्रमोटेड प्लेसमेंट के साथ पास के अधिक खरीदारों तक पहुँचें।';

  @override
  String get boostPlan3Days => '3-दिन बूस्ट';

  @override
  String get boostPlan7Days => '7-दिन बूस्ट';

  @override
  String get boostPlanTop7Days => 'टॉप स्लॉट (7 दिन)';

  @override
  String get boostCheckoutCta => 'भुगतान के लिए जारी रखें';

  @override
  String get boostActiveLabel => 'बूस्ट सक्रिय';

  @override
  String boostExpiresOn(String date) {
    return 'बूस्ट $date को समाप्त होगा';
  }

  @override
  String get boostFairnessCapNote =>
      'निष्पक्षता सीमा: प्रति पृष्ठ अधिकतम 2 प्रमोटेड लिस्टिंग।';

  @override
  String get nudgePriceDropTitle => 'सुझाई गई कीमत में कमी';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'अधिक पास के खरीदारों को आकर्षित करने के लिए अपनी कीमत $suggestedPrice करें।';
  }

  @override
  String get nudgePriceDropApply => 'कीमत लागू करें';

  @override
  String get nudgePriceDropDismiss => 'हटाएँ';

  @override
  String get scamShieldTitle => 'स्कैम शील्ड चेतावनी';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox पर सुरक्षित रहें। आइटम देखे बिना कभी अग्रिम भुगतान या OTP साझा न करें।';

  @override
  String get scamShieldOffPlatformPayment =>
      'ऐप के बाहर या संदिग्ध लिंक से भुगतान के अनुरोधों से सावधान रहें।';

  @override
  String get scamShieldOtpWarning =>
      'अपना OTP, UPI पिन या बैंक विवरण किसी से कभी साझा न करें।';

  @override
  String get scamShieldAdvanceWarning =>
      'असत्यापित आइटम के लिए अग्रिम राशि या कूरियर शुल्क भेजने से बचें।';

  @override
  String get scamShieldReportButton => 'संदिग्ध गतिविधि रिपोर्ट करें';

  @override
  String get scamShieldSafetyTipsButton => 'सुरक्षा सुझाव';

  @override
  String get scamShieldDismissButton => 'समझ गया';

  @override
  String get quietHoursTitle => 'शांत समय (Quiet Hours)';

  @override
  String get quietHoursSubtitle =>
      'जब आप आराम करें तो गैर-ज़रूरी सूचनाएँ म्यूट रखें।';

  @override
  String get quietHoursToggleLabel => 'शांत समय चालू करें';

  @override
  String get quietHoursStartLabel => 'प्रारंभ समय';

  @override
  String get quietHoursEndLabel => 'समाप्ति समय';

  @override
  String quietHoursActiveHint(String time) {
    return '$time तक सूचनाएँ म्यूट हैं';
  }

  @override
  String get quietHoursSaved => 'शांत समय अपडेट किया गया।';

  @override
  String get lowDataModeTitle => 'लो-डेटा मोड';

  @override
  String get lowDataModeSubtitle =>
      'धीमे कनेक्शन पर मोबाइल डेटा उपयोग कम करें।';

  @override
  String get lowDataModeToggleLabel => 'लो-डेटा मोड चालू करें';

  @override
  String get lowDataModeDescription =>
      'कम रिज़ॉल्यूशन की फ़ोटो लोड करता है, वीडियो ऑटोप्ले बंद करता है और मैप टाइल्स अधिक समय तक कैश करता है।';

  @override
  String get oauthClientsTitle => 'कनेक्टेड AI सहायक';

  @override
  String get oauthClientsSubtitle =>
      'अपने Sell-Ox खाते से जुड़े बाहरी ऐप्स प्रबंधित करें।';

  @override
  String get oauthClientsEmpty => 'अभी कोई AI सहायक कनेक्ट नहीं है।';

  @override
  String get oauthClientDisconnect => 'डिस्कनेक्ट करें';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName को डिस्कनेक्ट करें? यह तुरंत आपके खाते का एक्सेस खो देगा।';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'पिछली बार $time पर उपयोग';
  }

  @override
  String get oauthScopeWriteBadge => 'राइट एक्सेस';

  @override
  String get oauthScopeListingsWrite => 'लिस्टिंग ड्राफ़्ट और संपादन';

  @override
  String get oauthScopeOffersWrite => 'ऑफ़र तैयार करें';

  @override
  String get oauthScopeAlertsWrite => 'अलर्ट प्रबंधित करें';

  @override
  String get videoTitle => 'शॉर्ट वीडियो';

  @override
  String get videoAddButton => 'शॉर्ट वीडियो जोड़ें';

  @override
  String get videoRecordButton => 'वीडियो रिकॉर्ड करें';

  @override
  String get videoPickButton => 'गैलरी से चुनें';

  @override
  String videoDurationLimitHint(int seconds) {
    return '$seconds सेकंड तक का शॉर्ट वीडियो';
  }

  @override
  String get videoUploading => 'वीडियो अपलोड हो रहा है...';

  @override
  String get videoProcessing => 'वीडियो प्रोसेस हो रहा है...';

  @override
  String get videoReady => 'वीडियो तैयार है';

  @override
  String get videoRemoveButton => 'वीडियो हटाएँ';

  @override
  String get videoPlaySemantic => 'वीडियो चलाएँ';

  @override
  String get videoPauseSemantic => 'वीडियो रोकें';

  @override
  String get videoMuteSemantic => 'वीडियो म्यूट करें';

  @override
  String get videoUnmuteSemantic => 'वीडियो अनम्यूट करें';

  @override
  String videoErrorTooLong(int seconds) {
    return 'वीडियो $seconds सेकंड या उससे छोटा होना चाहिए।';
  }

  @override
  String get videoErrorUploadFailed =>
      'वीडियो अपलोड विफल रहा। कृपया पुनः प्रयास करें।';

  @override
  String get languagePickerTitle => 'भाषा चुनें';

  @override
  String get languageSearchHint => 'भाषा खोजें';

  @override
  String get languageBetaBadge => 'बीटा';

  @override
  String get languageListingNote =>
      'लिस्टिंग अंग्रेज़ी में लिखी जाती हैं। श्रेणियाँ और लेबल आपकी भाषा में दिखते हैं।';

  @override
  String get languageComingSoonHeader => 'जल्द आ रहा है';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language जल्द आ रहा है — अभी $fallback दिखाया जा रहा है।';
  }

  @override
  String get agentActionsAppBarTitle => 'एजेंट एक्शन इनबॉक्स';

  @override
  String get agentActionsAll => 'सभी';

  @override
  String get agentActionsPending => 'लंबित';

  @override
  String get agentActionsApproved => 'स्वीकृत';

  @override
  String get agentActionsRejected => 'अस्वीकृत';

  @override
  String get agentActionsExpired => 'समाप्त';

  @override
  String get agentActionsEmptyState =>
      'अभी स्वीकृति के लिए कोई एजेंट एक्शन लंबित नहीं है।';

  @override
  String get agentActionsApprove => 'स्वीकृत करें';

  @override
  String get agentActionsEditAndApprove => 'संपादित कर स्वीकृत करें';

  @override
  String get agentActionsReject => 'अस्वीकृत करें';

  @override
  String get agentActionsCancel => 'रद्द करें';

  @override
  String get agentActionsRefresh => 'रिफ़्रेश करें';

  @override
  String get agentActionsDismiss => 'हटाएँ';

  @override
  String get agentActionsStaleBannerTitle =>
      'एक्शन की स्थिति बदल गई (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'स्वीकृति से पहले समीक्षा और संपादन करें';

  @override
  String get agentActionsProposedChanges => 'प्रस्तावित बदलाव';

  @override
  String get agentActionsInvalidAmount =>
      'एक मान्य सकारात्मक INR राशि दर्ज करें';

  @override
  String get agentActionsBefore => 'पहले';

  @override
  String get agentActionsAfter => 'बाद में';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count लंबित';
  }

  @override
  String get agentActionsCountdownExpired => 'समाप्त';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hours घंटे $minutes मि शेष';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutes मि $seconds से शेष';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$seconds से शेष';
  }

  @override
  String get aiConnectAppBarTitle => 'अपना AI कनेक्ट करें (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT या Cursor में Sell-Ox का उपयोग करें';

  @override
  String get aiConnectHeroSubhead =>
      'अपने AI से Technopark के पास प्लॉट पूछें, बाइक की तुलना करें, या रीयल टाइम में उचित दाम जांचें।';

  @override
  String get aiConnectTryAskingTitle => 'अपने AI से यह पूछकर देखें';

  @override
  String get aiConnectCopiedToast => 'क्लिपबोर्ड पर कॉपी किया गया';

  @override
  String get aiConnectServerOnline => 'सर्वर ऑनलाइन';

  @override
  String get aiConnectServerOffline => 'सर्वर ऑफ़लाइन';

  @override
  String get aiConnectCopyUrl => 'URL कॉपी करें';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'आज $used / $limit कॉल ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'रोज़ सुबह 05:30 IST पर रीसेट होता है';

  @override
  String get aiConnectShowOnceTitle =>
      'इस टोकन को अभी कॉपी करें — यह दोबारा नहीं दिखाया जाएगा';

  @override
  String get aiConnectShowOnceBody =>
      'आपकी सुरक्षा के लिए, Sell-Ox केवल वन-वे SHA-256 हैश सहेजता है।';

  @override
  String get aiConnectCopyToken => 'टोकन कॉपी करें';

  @override
  String get aiConnectDismiss => 'हटाएँ';

  @override
  String get aiConnectConfigSnippetsTitle => '1-टैप क्लाइंट कॉन्फ़िग स्निपेट';

  @override
  String get aiConnectCopyConfig => 'कॉन्फ़िग कॉपी करें';

  @override
  String get aiConnectPatSectionTitle => 'पर्सनल एक्सेस टोकन (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT बनाएँ';

  @override
  String get aiConnectNoTokensYet =>
      'अभी कोई टोकन नहीं है। अपने AI क्लाइंट को जोड़ने के लिए रीड-ओनली PAT बनाएँ।';

  @override
  String get aiConnectRevoke => 'रद्द करें';

  @override
  String get aiConnectRevokeAllTitle => 'सभी AI एक्सेस रद्द करें';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'हर AI क्लाइंट के सभी सक्रिय PAT टोकन तुरंत अमान्य करें।';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'सभी AI टोकन रद्द करें?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'हर कनेक्टेड AI क्लाइंट का एक्सेस तुरंत समाप्त हो जाएगा (401 UNAUTHORIZED)।';

  @override
  String get aiConnectCancel => 'रद्द करें';

  @override
  String get aiConnectConfirm => 'पुष्टि करें';

  @override
  String get aiConnectAuditTitle => 'MCP ऑडिट लॉग';

  @override
  String get aiConnectAuditEmpty =>
      'अभी कोई AI टूल गतिविधि नहीं — ऊपर से कॉन्फ़िग कॉपी करें और अपने AI से Sell-Ox के बारे में पूछें!';

  @override
  String get aiConnectLoadMore => 'और लोड करें';

  @override
  String get aiConnectCreatePatTitle => 'पर्सनल एक्सेस टोकन बनाएँ';

  @override
  String get aiConnectTokenLabel => 'टोकन लेबल';

  @override
  String get aiConnectTokenLabelHint => 'जैसे Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'स्कोप (फ़ेज़ 1 रीड-ओनली)';

  @override
  String get aiConnectPhase2Badge => 'फ़ेज़ 2';

  @override
  String get aiConnectExpiryLabel => 'समाप्ति';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days दिन';
  }

  @override
  String get aiConnectAllTools => 'सभी';

  @override
  String get aiConnectNeverUsed => 'कभी उपयोग नहीं हुआ';

  @override
  String get aiConnectRefresh => 'रिफ़्रेश करें';

  @override
  String get aiConnectConnectedOauthTitle => 'कनेक्टेड OAuth 2.1 क्लाइंट';

  @override
  String get aiConnectScopeListingsReadLabel => 'लिस्टिंग पढ़ें';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'सार्वजनिक लिस्टिंग खोजें, ब्राउज़ करें, तुलना करें और देखें।';

  @override
  String get aiConnectScopeMarketReadLabel => 'बाज़ार आँकड़े पढ़ें';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'उचित दाम बैंड, क्षेत्र के औसत और मूल्य रुझान।';

  @override
  String get aiConnectScopeAccountReadLabel => 'मेरा खाता पढ़ें';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'अपने सहेजे गए आइटम, अलर्ट और लिस्टिंग सारांश देखें।';

  @override
  String get aiConnectScopeListingsWriteLabel => 'लिस्टिंग लिखें';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'लिस्टिंग ड्राफ़्ट, अपडेट, प्रकाशित या बिका हुआ चिह्नित करें (HITL स्वीकृति)।';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'अलर्ट प्रबंधित करें';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'सहेजी गई खोज और वॉचलिस्ट आइटम बनाएँ या रोकें।';

  @override
  String get aiConnectScopeOffersWriteLabel => 'ऑफ़र भेजें';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'आपकी स्पष्ट स्वीकृति के बाद ऑफ़र का प्रस्ताव रखें।';

  @override
  String get aiConnectStarterPlotsTitle => 'सर्वोत्तम मूल्य वाले प्लॉट';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam के 5 km के भीतर ₹60 लाख से कम के सर्वोत्तम आवासीय प्लॉट खोजें और प्रति cent कीमत की तुलना करें।';

  @override
  String get aiConnectStarterScooterTitle => 'स्कूटर मूल्य जांच';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram में ₹55,000 से कम की Honda Activa लिस्टिंग की तुलना करें और शानदार डील बताएँ।';

  @override
  String get aiConnectStarterLaptopTitle => 'पास के लैपटॉप डील';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom या Kowdiar के पास ₹45,000 से कम के 16 GB RAM वाले सत्यापित लैपटॉप दिखाएँ।';

  @override
  String get aiConnectOauthEmpty =>
      'अभी कोई कनेक्टेड OAuth 2.1 क्लाइंट नहीं है।';

  @override
  String get aiConnectOauthDisconnect => 'डिस्कनेक्ट करें';

  @override
  String get aiConnectOauthWriteNotice =>
      'राइट स्कोप के लिए आपकी स्पष्ट HITL स्वीकृति आवश्यक है।';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'हमेशा पूछें (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'हर राइट टूल कॉल आपकी समीक्षा के लिए एक लंबित HITL प्रस्ताव बनाता है।';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'कम-जोखिम वाले एक्शन की अनुमति दें (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING और ASK_QUESTION को अपने-आप स्वीकृत करता है; उच्च-प्रभाव वाले बदलावों के लिए स्वीकृति ज़रूरी है।';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'कभी बदलाव की अनुमति न दें (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'इस MCP क्लाइंट से सभी राइट/बदलाव टूल कॉल रोकता है (रीड-ओनली एक्सेस)।';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName के लिए MCP स्वीकृति नीति';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP स्वीकृति नीति';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'चेतावनी (NEVER_ALLOW): $clientName के सभी राइट और बदलाव टूल कॉल बिना HITL प्रस्ताव बनाए तुरंत अस्वीकार कर दिए जाएँगे।';
  }

  @override
  String get alertsTitle => 'सहेजी गई खोज और अलर्ट';

  @override
  String get alertsSettingsTooltip => 'अलर्ट प्राथमिकताएँ';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit में से $used अलर्ट उपयोग हुए';
  }

  @override
  String get alertsQuotaReached =>
      'अलर्ट सीमा पूरी हो गई — कोई अनुपयोगी खोज हटाएँ या अपग्रेड करें';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km दायरा';
  }

  @override
  String get alertsPolygonBadge => 'खींचा गया क्षेत्र';

  @override
  String alertsNewMatches(int count) {
    return '$count नए';
  }

  @override
  String get alertsPausedLabel => 'रुका हुआ';

  @override
  String get alertsFrequencyInstant => 'तुरंत';

  @override
  String get alertsFrequencyDaily => 'दैनिक';

  @override
  String get alertsFrequencyWeekly => 'साप्ताहिक';

  @override
  String get alertsFrequencyOff => 'बंद';

  @override
  String get alertsFrequencyUnknown => 'अज्ञात';

  @override
  String get alertsFrequencyInstantDesc => 'मैच मिलते ही तुरंत सूचित करें।';

  @override
  String get alertsFrequencyDailyDesc => 'हर दिन एक सारांश।';

  @override
  String get alertsFrequencyWeeklyDesc => 'हर सप्ताह एक सारांश।';

  @override
  String get alertsFrequencyOffDesc => 'रुका हुआ — कोई सूचना नहीं भेजी जाएगी।';

  @override
  String get alertsViewMatches => 'मैच देखें';

  @override
  String get alertsShowOnMap => 'मैप';

  @override
  String get alertsRename => 'नाम बदलें';

  @override
  String get alertsRenameTitle => 'अलर्ट का नाम बदलें';

  @override
  String get alertsNameFieldLabel => 'अलर्ट का नाम';

  @override
  String get alertsDelete => 'हटाएँ';

  @override
  String get alertsDeleteTitle => 'सहेजी गई खोज हटाएँ?';

  @override
  String get alertsDeleteMessage => 'आपको इस खोज के अलर्ट मिलना बंद हो जाएँगे।';

  @override
  String get alertsSave => 'सहेजें';

  @override
  String get alertsCancel => 'रद्द करें';

  @override
  String get alertsEmptyTitle => 'कोई सहेजी गई खोज अलर्ट नहीं';

  @override
  String get alertsEmptySubtitle =>
      'तुरंत अलर्ट पाने के लिए खोजें या ब्राउज़ में फ़िल्टर लगाकर \'खोज सहेजें\' पर टैप करें।';

  @override
  String get alertsExploreMap => 'मैप देखें';

  @override
  String get alertsLoadError => 'सहेजी गई खोज लोड नहीं हो सकीं';

  @override
  String get alertsUpdateError => 'अलर्ट अपडेट नहीं हो सका';

  @override
  String get alertsRetry => 'पुनः प्रयास करें';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'बहुभुज क्षेत्र पूर्वावलोकन ($count बिंदु)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'क्षेत्र पूर्वावलोकन';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI सहायक';

  @override
  String get assistantComposerHint =>
      'लिस्टिंग, उचित दाम या ऑफ़र के बारे में पूछें...';

  @override
  String get assistantSend => 'भेजें';

  @override
  String get assistantStop => 'रोकें';

  @override
  String get assistantAskAiTitle => 'AI से पूछें';

  @override
  String get assistantAskAiSubtitle =>
      'आपकी सक्रिय श्रेणी, स्थान और भाषा के अनुसार।';

  @override
  String get assistantListingContextPrefix => 'लिस्टिंग:';

  @override
  String get assistantClearScope => 'हटाएँ';

  @override
  String get assistantApprovalRequired => 'स्वीकृति आवश्यक';

  @override
  String get assistantApprove => 'स्वीकृत करें';

  @override
  String get assistantReject => 'अस्वीकृत करें';

  @override
  String get assistantApproved => 'स्वीकृत';

  @override
  String get assistantRejected => 'अस्वीकृत';

  @override
  String get assistantToolRunning => 'चल रहा है...';

  @override
  String get assistantToolDone => 'पूर्ण';

  @override
  String get assistantToolFailed => 'विफल';

  @override
  String get assistantViewListing => 'देखें';

  @override
  String get assistantRetry => 'पुनः प्रयास करें';

  @override
  String get assistantStreaming => 'सोच रहा है...';

  @override
  String get assistantSendOfferLabel => 'ऑफ़र भेजें';

  @override
  String get assistantAskSellerLabel => 'विक्रेता से सवाल पूछें';

  @override
  String get assistantDefaultFairDealsLabel => 'पास की उचित डील';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'मेरे पास अभी शानदार डील वाली लिस्टिंग दिखाएँ।';

  @override
  String get assistantDefaultCompareLabel => 'शीर्ष विकल्पों की तुलना करें';

  @override
  String get assistantDefaultComparePrompt =>
      'इस श्रेणी की शीर्ष 3 लिस्टिंग की कीमत और मूल्य के आधार पर तुलना करें।';

  @override
  String get assistantDefaultDraftOfferLabel => 'ऑफ़र तैयार करें';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'मेरी पसंदीदा लिस्टिंग के लिए एक उचित ऑफ़र तैयार करने में मदद करें।';

  @override
  String get browseFilters => 'फ़िल्टर';

  @override
  String get browseSort => 'क्रमबद्ध';

  @override
  String get browseMapView => 'मैप';

  @override
  String get browseResetAll => 'सब रीसेट करें';

  @override
  String get browseAllCategories => 'सभी';

  @override
  String get browseGridTooltip => 'ग्रिड दृश्य';

  @override
  String get browseListTooltip => 'सूची दृश्य';

  @override
  String get browseEmptyTitle => 'इन फ़िल्टरों के लिए कोई परिणाम नहीं';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'अभी $radiusKm km के भीतर कोई लिस्टिंग नहीं मिली।';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'अभी $areaLabel में कोई लिस्टिंग नहीं मिली।';
  }

  @override
  String get browseAllIndiaLabel => 'पूरा भारत';

  @override
  String get browseWidenRadius => 'क्षेत्र बढ़ाएँ';

  @override
  String get browseClearFilters => 'फ़िल्टर हटाएँ';

  @override
  String get browseRetry => 'पुनः प्रयास करें';

  @override
  String get browseRetryLoadMore => 'और लोड करने का पुनः प्रयास करें';

  @override
  String get browseEndOfFeed => 'आपने सभी मैचिंग लिस्टिंग देख ली हैं';

  @override
  String get browseOfflineBanner =>
      'ऑफ़लाइन — कैश की गई लिस्टिंग दिखाई जा रही हैं';

  @override
  String get browseErrorLoading => 'अभी लिस्टिंग लोड नहीं हो सकीं';

  @override
  String get browseSelectCategoryHint =>
      'अतिरिक्त फ़िल्टर के लिए उप-श्रेणी चुनें';

  @override
  String browseResultsCount(int count) {
    return '$count परिणाम';
  }

  @override
  String get browseSortNewest => 'नवीनतम';

  @override
  String get browseSortNearest => 'निकटतम';

  @override
  String get browseSortPriceAsc => 'कीमत: कम से अधिक';

  @override
  String get browseSortPriceDesc => 'कीमत: अधिक से कम';

  @override
  String get browseSortRelevance => 'प्रासंगिकता';

  @override
  String get browseSortBestValue => 'सर्वोत्तम मूल्य';

  @override
  String get browseSortMostSaved => 'सबसे अधिक सहेजे गए';

  @override
  String get browseSortSubtitleBestValue => 'उचित दाम, दूरी और भरोसे का संतुलन';

  @override
  String get browseSortSubtitleNewest => 'सबसे पहले हाल ही में पोस्ट की गई';

  @override
  String get browseSortSubtitleNearest => 'सबसे पहले निकटतम लिस्टिंग';

  @override
  String get browseSortSubtitlePriceAsc => 'सबसे पहले सबसे कम कीमत';

  @override
  String get browseSortSubtitlePriceDesc => 'सबसे पहले सबसे अधिक कीमत';

  @override
  String get browseSortSubtitleRelevance => 'सबसे अच्छा कीवर्ड मैच पहले';

  @override
  String get browseSortSubtitleMostSaved =>
      'खरीदारों द्वारा सबसे अधिक सहेजे गए';

  @override
  String get browseRailRecentlyViewed => 'हाल ही में देखे गए';

  @override
  String get browseRailBecauseYouSaved => 'क्योंकि आपने सहेजा';

  @override
  String get browseReset => 'रीसेट';

  @override
  String get browseDistanceAndArea => 'दूरी और क्षेत्र';

  @override
  String get browseOffAnyArea => 'बंद (कोई भी क्षेत्र)';

  @override
  String get browseListingType => 'लिस्टिंग प्रकार';

  @override
  String get browseListingTypeSale => 'बिक्री';

  @override
  String get browseListingTypeRent => 'किराया';

  @override
  String get browseListingTypeFree => 'मुफ़्त';

  @override
  String get browseCondition => 'स्थिति';

  @override
  String get browseByCategory => 'श्रेणी के अनुसार ब्राउज़ करें';

  @override
  String get browsePickSubCategoryHint =>
      'अधिक सटीक फ़िल्टर के लिए उप-श्रेणी चुनें';

  @override
  String get browseApplyFilters => 'फ़िल्टर लागू करें';

  @override
  String get browseDistance => 'दूरी';

  @override
  String compareTitleWithCount(int count) {
    return 'तुलना ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'मापदंड';

  @override
  String get compareDiffOnlyLabel => 'केवल अंतर हाइलाइट करें';

  @override
  String get compareCrossModeWarning =>
      'अलग-अलग श्रेणियों के आइटम की तुलना — साझा कीमत, दूरी और भरोसे के मापदंड दिखाए जा रहे हैं।';

  @override
  String get compareMaxFourToast =>
      'एक साथ अधिकतम 4 आइटम की तुलना की जा सकती है';

  @override
  String get compareCrossModeToast => 'एक अलग श्रेणी से आइटम जोड़ा गया';

  @override
  String get compareCopyAiPrompt => 'AI प्रॉम्प्ट कॉपी करें';

  @override
  String get comparePromptCopied =>
      'Claude / ChatGPT के लिए प्रॉम्प्ट कॉपी हुआ';

  @override
  String get compareClearTray => 'साफ़ करें';

  @override
  String get compareEmptyTitle =>
      'साथ-साथ तुलना करने के लिए 2 से 4 लिस्टिंग चुनें';

  @override
  String get compareEmptySubtitle =>
      'यहाँ जोड़ने के लिए किसी भी लिस्टिंग पर तुलना आइकन दबाएँ।';

  @override
  String get compareBrowseListings => 'लिस्टिंग ब्राउज़ करें';

  @override
  String get compareRetry => 'पुनः प्रयास करें';

  @override
  String get compareLoadError => 'तुलना तालिका लोड नहीं हो सकी';

  @override
  String get compareRowPrice => 'कीमत';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / KM';

  @override
  String get compareRowDistance => 'दूरी';

  @override
  String get compareRowCondition => 'स्थिति';

  @override
  String get compareRowLocality => 'क्षेत्र';

  @override
  String get compareRowSeller => 'विक्रेता';

  @override
  String get compareRowVerdict => 'उचित दाम';

  @override
  String get compareBestBadge => 'सर्वश्रेष्ठ';

  @override
  String get compareSoldBadge => 'बिक गया';

  @override
  String get dealsTitle => 'डील्स';

  @override
  String get dealsRoleAll => 'सभी';

  @override
  String get dealsRoleBuying => 'खरीदना';

  @override
  String get dealsRoleSelling => 'बेचना';

  @override
  String get dealsStatusOpen => 'खुला';

  @override
  String get dealsStatusArchived => 'आर्काइव';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'फ़िल्टर: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count लंबित AI स्वीकृतियाँ',
      one: '1 लंबित AI स्वीकृति',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'समीक्षा करें';

  @override
  String get dealsEmptyAllTitle => 'अभी कोई बातचीत नहीं';

  @override
  String get dealsEmptyAllSubtitle =>
      'खरीदने या बेचने के लिए किसी भी पास की लिस्टिंग से चैट शुरू करें।';

  @override
  String get dealsEmptyBuying => 'अभी कोई खरीदारी चैट नहीं';

  @override
  String get dealsEmptySelling => 'अभी कोई बिक्री चैट नहीं';

  @override
  String get dealsEmptyArchived => 'कोई आर्काइव चैट नहीं';

  @override
  String get dealsExploreNearby => 'पास में खोजें';

  @override
  String get dealsArchivedToast => 'बातचीत आर्काइव की गई';

  @override
  String get dealsUndo => 'पूर्ववत करें';

  @override
  String get dealsArchive => 'चैट आर्काइव करें';

  @override
  String get dealsBlockUser => 'उपयोगकर्ता ब्लॉक करें';

  @override
  String get dealsReport => 'रिपोर्ट करें';

  @override
  String get dealsMarkSold => 'बिका हुआ चिह्नित करें';

  @override
  String get dealsBlockedBanner => 'आप अब इस बातचीत में संदेश नहीं भेज सकते।';

  @override
  String get dealsBlockConfirmTitle => 'क्या इस उपयोगकर्ता को ब्लॉक करें?';

  @override
  String get dealsReportSubmitted => 'रिपोर्ट सबमिट की गई। धन्यवाद।';

  @override
  String get dealsCancel => 'रद्द करें';

  @override
  String get dealsConfirm => 'पुष्टि करें';

  @override
  String get dealsSubmit => 'सबमिट करें';

  @override
  String get dealsRetry => 'पुनः प्रयास करें';

  @override
  String get dealsTapToRetry => 'फिर से प्रयास करने के लिए टैप करें';

  @override
  String get dealsTypeMessageHint => 'संदेश लिखें...';

  @override
  String get dealsTypingLabel => 'टाइप कर रहा है...';

  @override
  String get dealsPhotoLabel => 'फ़ोटो';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox में सुरक्षित रूप से बातचीत शुरू करें';

  @override
  String get dealsScamWarningDefault =>
      'सुरक्षा चेतावनी: कभी भी अग्रिम भुगतान न करें या OTP/पेमेंट QR साझा न करें।';

  @override
  String get dealsLoadError => 'बातचीत लोड नहीं हो सकी';

  @override
  String get dealsReconnecting => 'लाइव चैट फिर से जुड़ रही है...';

  @override
  String get dealsQuickReplySeller1 => 'हाँ, अभी उपलब्ध है!';

  @override
  String get dealsQuickReplySeller2 => 'आप कब निरीक्षण करना चाहेंगे?';

  @override
  String get dealsQuickReplySeller3 => 'थोड़ा मोलभाव संभव है';

  @override
  String get dealsQuickReplySeller4 => 'पास के सार्वजनिक स्थान पर मिल सकते हैं';

  @override
  String get dealsQuickReplyBuyer1 => 'क्या यह अभी उपलब्ध है?';

  @override
  String get dealsQuickReplyBuyer2 => 'आपका सबसे अच्छा दाम क्या है?';

  @override
  String get dealsQuickReplyBuyer3 => 'क्या हम आज मिल सकते हैं?';

  @override
  String get dealsQuickReplyBuyer4 => 'क्या आप और फ़ोटो साझा कर सकते हैं?';

  @override
  String get dealsAiApprovals => 'AI स्वीकृतियाँ';

  @override
  String get dealsFocusAddedToast => 'मुख्य फ़ोकस डील्स में ले जाया गया';

  @override
  String get dealsFocusRemovedToast => 'मुख्य फ़ोकस डील्स से हटाया गया';

  @override
  String get dealsOutOfFocusAddedToast => 'आउट-ऑफ़-फ़ोकस डील्स में ले जाया गया';

  @override
  String get dealsOutOfFocusRemovedToast => 'सभी बातचीत में वापस लाया गया';

  @override
  String get dealsAllConversations => 'सभी बातचीत';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'मुख्य फ़ोकस डील्स ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'मुख्य फ़ोकस डील्स · पिन करने के लिए किसी भी चैट पर ☆ दबाएँ';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'आउट-ऑफ़-फ़ोकस डील्स ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'मास्क्ड रिले कॉल ब्रिज तैयार ($scheme: रिले)';
  }

  @override
  String get dealsOfferAmountLabel => 'ऑफ़र राशि (INR)';

  @override
  String get dealsOfferNoteLabel => 'एक्सचेंज या पिकअप नोट (वैकल्पिक)';

  @override
  String get dealsNoSafeMeetSpots =>
      'इस स्थान के लिए अभी SafeMeetSpot नहीं मिल सके।';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI के साथ आपके पास सुरक्षित मिलने के स्थान खोजे जा रहे हैं...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'लिस्टिंग क्षेत्र के पास सुझाया गया: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'आपके पास सुझाया गया: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'मुलाकात के नोट्स (वैकल्पिक)';

  @override
  String get dealsProposeSafeMeetVisit =>
      'SafeMeetSpot विज़िट का प्रस्ताव रखें';

  @override
  String get dealsIdVerified => 'आईडी सत्यापित';

  @override
  String get dealsVerifiedDealer => 'सत्यापित डीलर';

  @override
  String get dealsPhoneVerified => 'फ़ोन सत्यापित';

  @override
  String get dealsMakeOffer => 'ऑफ़र दें';

  @override
  String get dealsScheduleVisit => 'विज़िट तय करें';

  @override
  String get dealsStageToggle => 'डील चरण';

  @override
  String get dealsIcsCopied => 'कैलेंडर आमंत्रण (.ics) क्लिपबोर्ड पर कॉपी हुआ';

  @override
  String get dealsSafetySummaryCopied =>
      'साझा करने के लिए सुरक्षा यात्रा सारांश कॉपी हुआ';

  @override
  String get dealsOfferAccepted => 'स्वीकृत';

  @override
  String get dealsOfferDeclined => 'अस्वीकृत';

  @override
  String get dealsOfferWithdrawn => 'वापस लिया गया';

  @override
  String get dealsOfferExpired => 'समाप्त';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours घंटे $minutes मि में समाप्त';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes मि में समाप्त';
  }

  @override
  String get dealsScamBannerTitle => 'सुरक्षित रहें — कभी अग्रिम भुगतान न करें';

  @override
  String get dealsScamBannerBody =>
      'पैसे प्राप्त करने के लिए कभी भी UPI अग्रिम न भेजें, पेमेंट QR स्कैन न करें या OTP कोड साझा न करें।';

  @override
  String get dealsSpotPoliceAid => 'पुलिस सहायता केंद्र';

  @override
  String get dealsSpotMetro => 'मेट्रो स्टेशन';

  @override
  String get dealsSpotMall => 'शॉपिंग मॉल';

  @override
  String get dealsSpotTechparkGate => 'टेकपार्क गेट';

  @override
  String get dealsSpotFuelStation => 'पेट्रोल पंप';

  @override
  String get dealsSpotPublicLandmark => 'सार्वजनिक स्थल';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters मीटर';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km km';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox सुरक्षा यात्रा सारांश\n• आइटम: $listingTitle\n• किससे मिलना है: $counterpartyName\n• समय: $formattedIst\n• स्थान: $location$spotTag\n• स्थिति: $status\nसुरक्षा रिमाइंडर: सार्वजनिक/CCTV क्षेत्र में मिलें। कभी भी UPI अग्रिम या OTP साझा न करें।';
  }

  @override
  String get dealsTimelineInquiry => 'पूछताछ';

  @override
  String get dealsTimelineNegotiating => 'बातचीत';

  @override
  String get dealsTimelineVisitScheduled => 'विज़िट तय';

  @override
  String get dealsTimelineAgreed => 'सहमत';

  @override
  String get dealsTimelineCompleted => 'पूर्ण';

  @override
  String get dealsChatOnly => 'केवल चैट';

  @override
  String get dealsMaskedCall => 'मास्क्ड कॉल';

  @override
  String get dealsCallsDisabledSemantics => 'कॉल अक्षम — केवल चैट मोड';

  @override
  String get dealsMaskedCallSemantics => 'गोपनीयता-सुरक्षित मास्क्ड कॉल करें';

  @override
  String get dealsSafetyWarningLabel => 'सुरक्षा चेतावनी';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'डील प्रगति चरण: $stage';
  }

  @override
  String get dealsTimelineTitle => 'डील टाइमलाइन';

  @override
  String get dealsCancelled => 'रद्द किया गया';

  @override
  String get dealsOfferDraft => 'ड्राफ़्ट ऑफ़र';

  @override
  String get dealsOfferYours => 'आपका ऑफ़र';

  @override
  String get dealsOfferReceived => 'प्राप्त ऑफ़र';

  @override
  String get dealsOfferSend => 'ऑफ़र भेजें';

  @override
  String get dealsOfferAccept => 'स्वीकार करें';

  @override
  String get dealsOfferCounter => 'काउंटर';

  @override
  String get dealsOfferDecline => 'अस्वीकार करें';

  @override
  String get dealsOfferWithdraw => 'वापस लें';

  @override
  String get dealsVisitConfirmed => 'पुष्ट';

  @override
  String get dealsVisitNoShow => 'अनुपस्थित';

  @override
  String get dealsVisitCompleted => 'पूर्ण';

  @override
  String get dealsVisitRescheduled => 'पुनर्निर्धारित';

  @override
  String get dealsVisitProposed => 'प्रस्तावित';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'चुना गया SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'पुष्टि के बाद सटीक पता दिखाया जाएगा';

  @override
  String get dealsPrivacyHidden =>
      'विज़िट की पुष्टि होने तक सटीक पता छिपा रहता है';

  @override
  String get dealsVisitScheduleLabel => 'विज़िट शेड्यूल';

  @override
  String get dealsVisitScheduledTitle => 'निर्धारित विज़िट';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'कारण: $reason';
  }

  @override
  String get dealsVisitConfirm => 'विज़िट की पुष्टि करें';

  @override
  String get dealsVisitReschedule => 'पुनर्निर्धारित करें';

  @override
  String get dealsVisitAddToCalendar => 'कैलेंडर में जोड़ें (.ics)';

  @override
  String get dealsVisitShareSafety => 'सुरक्षा यात्रा साझा करें';

  @override
  String get exploreListView => 'सूची दृश्य';

  @override
  String get exploreSearchThisArea => 'इस क्षेत्र में खोजें';

  @override
  String get exploreMoreFilters => 'और';

  @override
  String get exploreAllSubCategories => 'सभी';

  @override
  String get exploreMyLocation => 'मेरा स्थान';

  @override
  String get exploreRadiusTitle => 'खोज की दूरी और क्षेत्र';

  @override
  String get exploreApplyRadius => 'लागू करें';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'पूरा भारत';

  @override
  String get exploreStateScopeLabel => 'राज्य';

  @override
  String get exploreSelectStateHint => 'राज्य चुनें';

  @override
  String get exploreHideBannerTooltip => 'छिपाएँ';

  @override
  String get exploreSearchAllIndia => 'पूरे भारत में खोजें';

  @override
  String exploreWidenToKm(int km) {
    return '$km km तक बढ़ाएँ';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'ऑफ़लाइन — कैश किया गया क्षेत्र दिखाया जा रहा है';

  @override
  String get exploreEmptyTitle => 'अभी इस क्षेत्र में कोई लिस्टिंग नहीं है';

  @override
  String get exploreClearFilters => 'फ़िल्टर हटाएँ';

  @override
  String exploreListingsInView(int count) {
    return 'दृश्य में $count लिस्टिंग';
  }

  @override
  String get exploreExactPlotBoundary => 'सटीक प्लॉट सीमा';

  @override
  String get exploreApproximatePrivacyRing => 'अनुमानित स्थान';

  @override
  String get exploreRetry => 'पुनः प्रयास करें';

  @override
  String get exploreErrorLoadingMap => 'अभी मैप परिणाम अपडेट नहीं हो सके';

  @override
  String get exploreTechnoparkFallbackHint =>
      'Technopark क्षेत्र दिखाया जा रहा है';

  @override
  String get explorePriceVerdictGood => 'अच्छा दाम';

  @override
  String get explorePriceVerdictFair => 'उचित दाम';

  @override
  String get explorePriceVerdictHigh => 'अधिक दाम';

  @override
  String get explorePriceVerdictUnknown => 'कोई अनुमान नहीं';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'अपनी स्थिति पर केंद्रित करने के लिए डिवाइस लोकेशन (GPS) चालू करें।';

  @override
  String get exploreGpsPermissionBlocked =>
      'अपने पास की लिस्टिंग देखने के लिए लोकेशन अनुमति दें।';

  @override
  String get exploreGpsAcquireFailed => 'अभी GPS स्थान प्राप्त नहीं हो सका।';

  @override
  String get exploreSettings => 'सेटिंग्स';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'इस स्थान के लिए अभी SafeMeetSpot नहीं मिल सके।';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI के साथ आपके पास सुरक्षित मिलने के स्थान खोजे जा रहे हैं...';

  @override
  String get exploreLassoAreaApplied => 'खोज में कस्टम क्षेत्र लागू किया गया';

  @override
  String get exploreClusterFree => 'मुफ़्त';

  @override
  String get exploreDistance => 'दूरी';

  @override
  String get exploreHeatmap => 'हीटमैप';

  @override
  String get exploreDrawArea => 'क्षेत्र बनाएँ';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI से पूछें';

  @override
  String get exploreZoomToPlot => 'प्लॉट पर ज़ूम करें';

  @override
  String get exploreZoomToAd => 'विज्ञापन पर ज़ूम करें';

  @override
  String get exploreZoomBack => 'वापस ज़ूम करें';

  @override
  String get exploreZoomInBannerTitle =>
      'इस बड़े क्षेत्र में बहुत अधिक विज्ञापन हैं';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount में से $shownCount लिस्टिंग दिखाई जा रही हैं। सभी को सटीक देखने के लिए ज़ूम इन करें।';
  }

  @override
  String get exploreDismiss => 'हटाएँ';

  @override
  String get exploreZoomIn => 'ज़ूम इन करें';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'सभी देखें ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'मूल्य हीटमैप';

  @override
  String get exploreHeatmapLow => 'कम';

  @override
  String get exploreHeatmapHigh => 'अधिक';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'गोपनीयता के लिए $suppressedCount क्षेत्र छिपाए गए (< $threshold तुलना)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'केवल $threshold+ तुलना वाले सेल के लिए दिखाया गया';
  }

  @override
  String get exploreHeatmapHideOverlay => 'ओवरले छिपाएँ';

  @override
  String get exploreHeatmapShowOverlay => 'ओवरले दिखाएँ';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'क्षेत्र चुना गया ($count बिंदु)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'मैप पर क्षेत्र बनाएँ ($count बिंदु)';
  }

  @override
  String get exploreLassoUndo => 'पूर्ववत करें';

  @override
  String get exploreLassoCloseShape => 'आकार बंद करें';

  @override
  String get exploreLassoClear => 'साफ़ करें';

  @override
  String get exploreLassoSaveArea => 'यह क्षेत्र सहेजें';

  @override
  String get exploreSafeMeetSpotSemantics => 'एक SafeMeetSpot चुनें';

  @override
  String get exploreSafeMeetSpotHeader => 'आपके पास SafeMeetSpots';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV या सुरक्षा वाले अच्छी रोशनी वाले सार्वजनिक स्थान चुनें।';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'इस फ़िल्टर से कोई SafeMeetSpot मेल नहीं खाता।';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'बंद (मैप क्षेत्र)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox में ली गई';

  @override
  String get listingNegotiable => 'मोलभाव संभव';

  @override
  String get listingOpenToExchange => 'एक्सचेंज स्वीकार्य';

  @override
  String get listingSoldBanner =>
      'यह आइटम बिक चुका है। नीचे समान लिस्टिंग देखें।';

  @override
  String get listingReservedBanner => 'यह लिस्टिंग अभी आरक्षित है।';

  @override
  String get listingUnavailableTitle => 'यह लिस्टिंग अब उपलब्ध नहीं है';

  @override
  String get listingBrowseNearby => 'पास में ब्राउज़ करें';

  @override
  String get listingRetry => 'पुनः प्रयास करें';

  @override
  String get listingApproxLocationCaption =>
      'अनुमानित क्षेत्र — विक्रेता की सुरक्षा के लिए सटीक पता छिपा है';

  @override
  String get listingPlotBoundaryCaption => 'प्लॉट सीमा रूपरेखा';

  @override
  String get listingSpecificationsTitle => 'विनिर्देश';

  @override
  String get listingDescriptionTitle => 'विवरण';

  @override
  String get listingSimilarListingsTitle => 'समान लिस्टिंग';

  @override
  String get listingSellerCardTitle => 'विक्रेता';

  @override
  String get listingViewProfile => 'प्रोफ़ाइल देखें';

  @override
  String get listingChatWithSeller => 'विक्रेता से चैट करें';

  @override
  String get listingSave => 'सहेजें';

  @override
  String get listingSaved => 'सहेजा गया';

  @override
  String get listingReport => 'लिस्टिंग रिपोर्ट करें';

  @override
  String get listingReportSubmitted => 'रिपोर्ट सबमिट की गई। धन्यवाद।';

  @override
  String get listingCancel => 'रद्द करें';

  @override
  String get listingSubmit => 'सबमिट करें';

  @override
  String get listingDetailsOptional => 'अतिरिक्त विवरण (वैकल्पिक)';

  @override
  String get listingAreaConverterTitle => 'क्षेत्र और इकाई दर';

  @override
  String get listingEmiEstimatorTitle => 'अनुमानित EMI कैलकुलेटर';

  @override
  String get listingEmiMonthlyLabel => 'मासिक EMI';

  @override
  String get listingDownPaymentLabel => 'डाउन पेमेंट';

  @override
  String get listingInterestRateLabel => 'ब्याज दर';

  @override
  String get listingTenureLabel => 'अवधि';

  @override
  String get listingGadgetCalloutsTitle => 'मुख्य विशेषताएँ';

  @override
  String get listingBatteryHealth => 'बैटरी स्वास्थ्य';

  @override
  String get listingBillAvailable => 'मूल बिल';

  @override
  String get listingBoxAvailable => 'मूल बॉक्स';

  @override
  String get listingWarrantyLabel => 'वारंटी';

  @override
  String get listingPickupSizeLabel => 'पिकअप आकार';

  @override
  String get listingReasonScam => 'धोखाधड़ी / फ़र्ज़ीवाड़ा';

  @override
  String get listingReasonMisleading => 'भ्रामक जानकारी';

  @override
  String get listingReasonOffensive => 'आपत्तिजनक सामग्री';

  @override
  String get listingReasonOther => 'अन्य';

  @override
  String get listingAskQuestionTitle => 'सार्वजनिक सवाल पूछें';

  @override
  String get listingAskQuestionHint =>
      'जैसे, क्या मूल बिल या सर्विस हिस्ट्री उपलब्ध है?';

  @override
  String get listingPostQuestion => 'सवाल पोस्ट करें';

  @override
  String get listingYou => 'आप';

  @override
  String get listingReasonProhibitedItem => 'प्रतिबंधित वस्तु';

  @override
  String get listingReasonWrongCategory => 'गलत श्रेणी';

  @override
  String get listingReasonDuplicate => 'डुप्लिकेट विज्ञापन';

  @override
  String get listingReasonAlreadySold => 'पहले ही बिक चुका है';

  @override
  String get listingReportSheetSubtitle =>
      'एक कारण चुनें। रिपोर्ट किए गए विज्ञापन तुरंत आपकी फ़ीड से छिपा दिए जाते हैं।';

  @override
  String get listingReportSubmitError =>
      'अभी रिपोर्ट सबमिट नहीं हो सकी। कृपया पुनः प्रयास करें।';

  @override
  String get listingReportSubmittedTitle => 'रिपोर्ट सबमिट की गई';

  @override
  String get listingReportSubmittedHiddenBody =>
      'रिपोर्ट सबमिट की गई — यह विज्ञापन आपकी फ़ीड से छिपा दिया गया है।';

  @override
  String get listingReportQuarantinedBody =>
      'सुरक्षा समीक्षा के लिए यह विज्ञापन अस्थायी रूप से निलंबित कर दिया गया है।';

  @override
  String get listingBlockSellerError =>
      'अभी विक्रेता को ब्लॉक नहीं किया जा सका।';

  @override
  String get listingBlockSeller => 'विक्रेता को ब्लॉक करें';

  @override
  String get listingDone => 'पूर्ण';

  @override
  String get listingSellerBlockedSnackbar =>
      'विक्रेता ब्लॉक किया गया। अब आपको उनके विज्ञापन नहीं दिखेंगे।';

  @override
  String get listingFallbackBandExplanation =>
      'पास की समान लिस्टिंग से अनुमानित।';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'कुल कीमत: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return '$qty के लिए कुल कीमत: $exactTotal';
  }

  @override
  String get listingAskAi => 'AI से पूछें';

  @override
  String listingSellerSoldCount(int count) {
    return '$count बिके';
  }

  @override
  String get listingPhoneVerified => 'फ़ोन सत्यापित';

  @override
  String get listingEmailVerified => 'ईमेल सत्यापित';

  @override
  String get listingIdVerified => 'आईडी सत्यापित';

  @override
  String get listingVerifiedDealer => 'सत्यापित डीलर';

  @override
  String get listingVerified => 'सत्यापित';

  @override
  String get listingFairPriceWhy => 'क्यों?';

  @override
  String get listingFairPriceWhyTitle => 'इस कीमत का अनुमान कैसे लगाया जाता है';

  @override
  String listingFairPriceComparables(int count) {
    return '$count समान आइटम';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km दायरा';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'पिछले $days दिन';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'औसत: $median';
  }

  @override
  String get listingGotIt => 'समझ गया';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'मूल्य इतिहास ($count)';
  }

  @override
  String get listingPriceEventListed => 'लिस्ट किया गया';

  @override
  String get listingPriceEventDropped => 'कीमत घटी';

  @override
  String get listingPriceEventRaised => 'कीमत बढ़ी';

  @override
  String get listingPriceEventRelisted => 'फिर से लिस्ट किया गया';

  @override
  String get listingPriceEventStatusUpdated => 'स्थिति अपडेट की गई';

  @override
  String listingQaTitle(int count) {
    return 'सार्वजनिक प्रश्नोत्तर ($count)';
  }

  @override
  String get listingQaEmpty =>
      'अभी कोई सवाल नहीं। विक्रेता से सार्वजनिक सवाल पूछें।';

  @override
  String get listingQaOwnerBadge => 'मालिक';

  @override
  String get listingQaAskButton => 'सवाल पूछें';

  @override
  String get listingInspectedBadge => 'निरीक्षित';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score चेकपॉइंट पास';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'पार्टनर: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'निरीक्षण रिपोर्ट देखें';

  @override
  String get meHubTitle => 'मैं';

  @override
  String get meGuestTitle => 'Sell-Ox में आपका स्वागत है';

  @override
  String get meGuestSubtitle =>
      'लिस्टिंग पोस्ट करने, कीमत में गिरावट ट्रैक करने और सुरक्षित चैट करने के लिए साइन इन करें।';

  @override
  String get meSignInCta => 'साइन इन करें / खाता बनाएँ';

  @override
  String get meEditProfile => 'संपादित करें';

  @override
  String get meEditProfileTitle => 'प्रोफ़ाइल संपादित करें';

  @override
  String get meDisplayNameLabel => 'प्रदर्शित नाम';

  @override
  String get meSave => 'सहेजें';

  @override
  String get meCancel => 'रद्द करें';

  @override
  String get meViewPublicProfile => 'खरीदारों जैसा दृश्य देखें';

  @override
  String get mePhoneVerified => 'फ़ोन';

  @override
  String get meEmailVerified => 'ईमेल';

  @override
  String get meIdVerified => 'आईडी सत्यापित';

  @override
  String get meProBadge => 'प्रो';

  @override
  String get meVerifyPhoneNudge =>
      'लिस्टिंग प्रकाशित करने के लिए मोबाइल नंबर सत्यापित करें';

  @override
  String get meStatActive => 'सक्रिय';

  @override
  String get meStatSold => 'बिक गए';

  @override
  String get meStatRating => 'रेटिंग';

  @override
  String get meStatAvgReply => 'औसत उत्तर';

  @override
  String get meStatViews => 'व्यूज़';

  @override
  String get meStatChats => 'चैट्स';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit में से $used सक्रिय लिस्टिंग उपयोग हुईं';
  }

  @override
  String get meQuotaFull =>
      'सक्रिय सीमा पूरी हुई — किसी आइटम को बिका चिह्नित करें या अपग्रेड करें';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP ऑनलाइन · $pats PAT · आज $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude या Gemini जोड़ने के लिए टैप करें';

  @override
  String mePendingActions(int count) {
    return '$count स्वीकृति लंबित';
  }

  @override
  String get meTileListings => 'मेरी लिस्टिंग';

  @override
  String get meTileReferrals => 'रेफ़र करें और मुफ़्त बूस्ट';

  @override
  String get meTileSaved => 'सहेजे गए';

  @override
  String get meTileAlerts => 'अलर्ट';

  @override
  String get meTileAi => 'अपना AI जोड़ें';

  @override
  String get meTileVerification => 'सत्यापन';

  @override
  String get meTileNotifications => 'सूचनाएँ';

  @override
  String get meTileSettings => 'सेटिंग्स';

  @override
  String get meTileAssistant => 'AI सहायक';

  @override
  String get meTileAgentApprovals => 'एजेंट एक्शन स्वीकृतियाँ';

  @override
  String get meReferralBannerTitle =>
      'रेफ़र करें और मुफ़्त विज्ञापन बूस्ट पाएँ';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'मासिक सीमा: $monthlyLimit विज्ञापन (+5 प्रति मित्र) · $boostCredits मुफ़्त 5-दिन बूस्ट';
  }

  @override
  String get meMyListingsTitle => 'मेरी लिस्टिंग';

  @override
  String get meNewListing => 'नई लिस्टिंग';

  @override
  String get meRetry => 'पुनः प्रयास करें';

  @override
  String get meLoadError => 'लिस्टिंग लोड नहीं हो सकीं';

  @override
  String get meActionFailed => 'कार्रवाई विफल। कृपया पुनः प्रयास करें।';

  @override
  String get meStatusActive => 'सक्रिय';

  @override
  String get meStatusDraft => 'ड्राफ़्ट';

  @override
  String get meStatusPendingReview => 'समीक्षाधीन';

  @override
  String get meStatusPaused => 'रुका हुआ';

  @override
  String get meStatusReserved => 'आरक्षित';

  @override
  String get meStatusSold => 'बिक गया';

  @override
  String get meStatusExpired => 'समाप्त';

  @override
  String get meStatusRemoved => 'हटाया गया';

  @override
  String get meStatusRejected => 'अस्वीकृत';

  @override
  String get meStatusUnknown => 'अज्ञात';

  @override
  String get meEmptyActive => 'अभी कोई सक्रिय लिस्टिंग नहीं';

  @override
  String get meEmptyDraft => 'कोई ड्राफ़्ट सहेजा नहीं गया';

  @override
  String get meEmptyPendingReview => 'समीक्षा के लिए कुछ नहीं';

  @override
  String get meEmptyPaused => 'कोई रुकी हुई लिस्टिंग नहीं';

  @override
  String get meEmptyReserved => 'कोई आरक्षित लिस्टिंग नहीं';

  @override
  String get meEmptySold => 'आपके द्वारा बिके चिह्नित आइटम यहाँ दिखेंगे';

  @override
  String get meEmptyExpired => 'कोई समाप्त लिस्टिंग नहीं';

  @override
  String get meEmptyDefault => 'कोई लिस्टिंग नहीं मिली';

  @override
  String meExpiresInDays(int days) {
    return '$days दिन में समाप्त';
  }

  @override
  String get meActionEdit => 'संपादित करें';

  @override
  String get meActionPublish => 'प्रकाशित करें';

  @override
  String get meActionPause => 'रोकें';

  @override
  String get meActionResume => 'फिर से शुरू करें';

  @override
  String get meActionReserve => 'आरक्षित करें';

  @override
  String get meActionMarkSold => 'बिका चिह्नित करें';

  @override
  String get meActionRenew => 'नवीनीकरण करें';

  @override
  String get meActionRelist => 'फिर से लिस्ट करें';

  @override
  String get meActionReleaseReservation => 'आरक्षण हटाएँ';

  @override
  String get meActionDuplicate => 'डुप्लिकेट बनाएँ';

  @override
  String get meActionDelete => 'हटाएँ';

  @override
  String get meActionBoost => 'बूस्ट करें';

  @override
  String get meMarkSoldTitle => 'लिस्टिंग को बिका हुआ चिह्नित करें';

  @override
  String get meSoldOutsideOption => 'Sell-Ox के बाहर बिका';

  @override
  String get meSoldPriceLabel => 'बिक्री मूल्य (₹, वैकल्पिक)';

  @override
  String get meConfirmMarkSold => 'बिका हुआ पुष्टि करें';

  @override
  String get meDeleteTitle => 'क्या यह लिस्टिंग हटाएँ?';

  @override
  String get meDeleteMessage => 'यह लिस्टिंग खोज और मैप से हटा दी जाएगी।';

  @override
  String get meBatchDraftsButton => 'बैच ड्राफ़्ट';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title के लिए $days-दिन का मुफ़्त रेफ़रल बूस्ट सक्रिय हुआ!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'पेड बूस्ट चेकआउट जल्द आ रहा है — मुफ़्त बूस्ट पाने के लिए दोस्तों को आमंत्रित करें।';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count डीलर ड्राफ़्ट बनाए गए';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'रेफ़रल कोड $code कॉपी हुआ!';
  }

  @override
  String get meReferralCodeInvalid =>
      'एक मान्य रेफ़रल कोड दर्ज करें (जैसे SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'रेफ़रल कोड सफलतापूर्वक लागू हुआ!';

  @override
  String get meReferralCodeApplyError => 'रेफ़रल कोड लागू नहीं हो सका।';

  @override
  String get meReferralLoadError => 'रेफ़रल पुरस्कार लोड नहीं हो सके';

  @override
  String get meReferralMilestonesTitle => '3-चरण पुरस्कार माइलस्टोन';

  @override
  String get meReferralRecentTitle => 'हालिया रेफ़रल';

  @override
  String get meReferralHeroTitle =>
      'दोस्तों को आमंत्रित करें और मुफ़्त बूस्ट पाएँ';

  @override
  String get meReferralHeroSubtitle =>
      'जब आपके दोस्त Sell-Ox से जुड़ते हैं और अपना फ़ोन सत्यापित करते हैं, तो आपको हर दोस्त के लिए +5 विज्ञापन/माह (255 तक) और हर तीसरे दोस्त पर 3 मुफ़्त 5-दिन बूस्ट मिलते हैं!';

  @override
  String get meReferralYourCodeLabel => 'आपका रेफ़रल कोड';

  @override
  String get meReferralCopyCode => 'कोड कॉपी करें';

  @override
  String get meReferralShareInviteLink => 'आमंत्रण लिंक साझा करें';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp से साझा करें';

  @override
  String get meReferralLiveRewardsTitle => 'आपके लाइव पुरस्कार';

  @override
  String get meReferralMonthlyAdLimitLabel => 'मासिक विज्ञापन सीमा';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / माह';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '$expiry तक +$bonus/माह बोनस सक्रिय';
  }

  @override
  String get meReferralBaseLimitSubtitle => '5 विज्ञापन / माह + 5 प्रति मित्र';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'मुफ़्त $days-दिन बूस्ट क्रेडिट';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count उपलब्ध';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return 'अनलॉक किए गए $total में से';
  }

  @override
  String get meReferralVerifiedLabel => 'सत्यापित रेफ़रल';

  @override
  String meReferralJoinedCount(int count) {
    return '$count जुड़े';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count फ़ोन सत्यापन लंबित';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'फ़ोन-सत्यापित मित्र';

  @override
  String get meReferralClaimTitle => 'किसी मित्र का रेफ़रल कोड क्लेम करें';

  @override
  String get meReferralClaimSubtitle =>
      'अपने मित्र द्वारा साझा किया गया SX-XXXXXX आमंत्रण कोड दर्ज करें।';

  @override
  String get meReferralCodeFieldLabel => 'रेफ़रल कोड';

  @override
  String get meReferralApplyCode => 'कोड लागू करें';

  @override
  String meReferralReferredWith(String code) {
    return 'रेफ़रल कोड से आए: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'अनलॉक ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'प्रगति पर ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'लॉक';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'चरण $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry तक सक्रिय';
  }

  @override
  String get meReferralStatusVerified => 'सत्यापित';

  @override
  String get meReferralStatusPendingPhone => 'फ़ोन लंबित';

  @override
  String get meBoostPlan3d => '3-दिन बूस्ट';

  @override
  String get meBoostPlan7d => '7-दिन बूस्ट';

  @override
  String get meBoostPlanTop7d => 'टॉप स्लॉट (7 दिन)';

  @override
  String get meComingSoon => 'जल्द आ रहा है';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'प्रमोटेड लिस्टिंग प्रति पृष्ठ <= $maxPerPage तक सीमित हैं।';
  }

  @override
  String get mePromoted => 'प्रमोटेड';

  @override
  String get meBoostListing => 'लिस्टिंग बूस्ट करें';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'पेड बूस्ट चेकआउट · जल्द आ रहा है';

  @override
  String mePriceDropTitle(String amount) {
    return 'अधिक खरीदारों तक पहुँचने के लिए कीमत $amount घटाएँ';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'सुझाया गया: $suggested • $watchers देखने वालों को सूचित किया जाएगा।';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'सुझाई गई कीमत: $suggested';
  }

  @override
  String get mePriceDropApply => 'कीमत कम करें';

  @override
  String get mePriceDropDismiss => 'हटाएँ';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-दिन मुफ़्त रेफ़रल बूस्ट';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'दोस्तों को रेफ़र करके 5 मुफ़्त 5-दिन विज्ञापन बूस्ट अनलॉक करें!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'मुफ़्त · 1 बूस्ट क्रेडिट उपयोग · $available शेष';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'आपके विज्ञापन को $days पूरे दिनों के लिए गोल्ड प्रमोटेड बैज और ब्राउज़ व खोज में शीर्ष स्थान मिलता है।';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-दिन मुफ़्त बूस्ट सक्रिय करें';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'शीर्ष स्थानीय दृश्यता वाले 5 मुफ़्त 5-दिन प्रमोटेड बूस्ट अनलॉक करने के लिए 3 सत्यापित मित्रों को रेफ़र करें।';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 मित्र रेफ़र किए गए';
  }

  @override
  String get meReferralBoostShareNow => 'अभी आमंत्रण लिंक साझा करें';

  @override
  String get meReferralBoostViewMilestones => 'रेफ़रल माइलस्टोन देखें';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'पेड बूस्ट प्लान (3-दिन / 7-दिन / टॉप स्लॉट)';

  @override
  String get meBatchQueueSemantics => 'डीलर बैच ड्राफ़्ट समीक्षा कतार';

  @override
  String get meBatchQueueTitle => 'बैच ड्राफ़्ट कतार';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'बैच इम्पोर्ट प्रति सबमिशन <= $max ड्राफ़्ट तक सीमित है ($total लोड किए गए)। जारी रखने के लिए $excess हटाएँ।';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count चयनित';
  }

  @override
  String get meBatchQueueClearSelection => 'चयन साफ़ करें';

  @override
  String get meBatchQueueSelectAll => 'सभी मान्य चुनें';

  @override
  String meBatchQueueMore(int count) {
    return 'कतार में +$count और ड्राफ़्ट';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count ड्राफ़्ट बनाएँ';
  }

  @override
  String get meFunnelWindow7d => '7 दिन';

  @override
  String get meFunnelWindow30d => '30 दिन';

  @override
  String get meFunnelWindow90d => '90 दिन';

  @override
  String get meFunnelStageViews => 'व्यूज़';

  @override
  String get meFunnelStageSaves => 'सेव्स';

  @override
  String get meFunnelStageChats => 'चैट्स';

  @override
  String get meFunnelStageOffers => 'ऑफ़र';

  @override
  String get meFunnelStageDeals => 'डील्स';

  @override
  String get meFunnelSemantics => 'विक्रेता फ़नल विश्लेषण';

  @override
  String get meFunnelTitle => 'विक्रेता फ़नल';

  @override
  String get notifTitle => 'सूचनाएँ';

  @override
  String get notifMarkAllRead => 'सभी पढ़े गए चिह्नित करें';

  @override
  String get notifFilterAll => 'सभी';

  @override
  String get notifFilterUnread => 'केवल अपठित';

  @override
  String get notifEmptyTitle => 'आप सब पढ़ चुके हैं!';

  @override
  String get notifEmptySubtitle =>
      'सहेजी गई खोज, ऑफ़र और चैट के अलर्ट यहाँ दिखते हैं।';

  @override
  String get notifLoadError => 'सूचनाएँ रिफ़्रेश नहीं हो सकीं';

  @override
  String get notifMarkAllError => 'सूचनाएँ पढ़े गए चिह्नित नहीं हो सकीं';

  @override
  String get notifRetry => 'पुनः प्रयास करें';

  @override
  String get notifActionOpenChat => 'चैट खोलें';

  @override
  String get notifActionViewOffer => 'ऑफ़र देखें';

  @override
  String get notifActionViewVisit => 'विज़िट देखें';

  @override
  String get notifActionReviewAction => 'एक्शन की समीक्षा करें';

  @override
  String get notifActionViewListing => 'लिस्टिंग देखें';

  @override
  String get notifActionViewAlerts => 'अलर्ट देखें';

  @override
  String get notifActionViewReview => 'समीक्षा देखें';

  @override
  String get notifActionSecuritySettings => 'सुरक्षा सेटिंग्स';

  @override
  String get notifActionViewDetails => 'विवरण देखें';

  @override
  String savedTitle(int count) {
    return 'सहेजे गए ($count)';
  }

  @override
  String get savedCompareToggle => 'तुलना';

  @override
  String get savedAlertsTooltip => 'अलर्ट';

  @override
  String get savedToggleLayoutTooltip => 'लेआउट बदलें';

  @override
  String get savedCompareBanner => 'साथ-साथ तुलना के लिए 2–4 लिस्टिंग चुनें';

  @override
  String savedCompareCta(int count) {
    return 'तुलना ($count)';
  }

  @override
  String get savedCompareMaxToast => 'अधिकतम 4 लिस्टिंग की तुलना की जा सकती है';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'सहेजने के बाद -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'पहले $formatted';
  }

  @override
  String get savedStatusSold => 'बिक गया';

  @override
  String get savedStatusExpired => 'समाप्त';

  @override
  String get savedStatusRemoved => 'हटाया गया';

  @override
  String get savedFindSimilar => 'समान खोजें';

  @override
  String get savedRemove => 'हटाएँ';

  @override
  String get savedRemovedToast => 'सहेजे गए से हटाया गया';

  @override
  String get savedUndo => 'पूर्ववत करें';

  @override
  String get savedUnwatchError => 'सहेजा गया आइटम अपडेट नहीं हो सका';

  @override
  String get savedEmptyTitle => 'अभी कोई सहेजा गया आइटम नहीं';

  @override
  String get savedEmptySubtitle =>
      'कीमत गिरने पर सूचना पाने के लिए किसी भी लिस्टिंग पर दिल के आइकन पर टैप करें।';

  @override
  String get savedExploreNearby => 'पास में खोजें';

  @override
  String get savedLoadError => 'सहेजे गए आइटम लोड नहीं हो सके';

  @override
  String get savedRetry => 'पुनः प्रयास करें';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'कीमत $amount ($pct%) घटी, पहले $original थी';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'कस्टम क्षेत्र ($count बिंदु)';
  }

  @override
  String get savedCustomArea => 'कस्टम क्षेत्र';

  @override
  String get searchHint => '\"बेंगलुरु में 45k से कम iPhone 14\" खोजें';

  @override
  String get searchRecentSearches => 'हाल की खोज';

  @override
  String get searchClearAll => 'सभी साफ़ करें';

  @override
  String get searchNearbyLocalities => 'पास के क्षेत्र';

  @override
  String get searchTryExamples => 'Manglish और मलयालम आज़माएँ';

  @override
  String get searchViewOnMap => 'मैप पर देखें';

  @override
  String get searchOpenInBrowse => 'ब्राउज़ में खोलें';

  @override
  String get searchParsedFiltersLabel => 'समझे गए फ़िल्टर';

  @override
  String get searchParseFallbackNotice =>
      'स्मार्ट पार्स उपलब्ध नहीं — कीवर्ड मैच दिखाए जा रहे हैं';

  @override
  String get searchEditPriceTitle => 'अधिकतम कीमत संपादित करें';

  @override
  String get searchApply => 'लागू करें';

  @override
  String get searchRemoveLimit => 'सीमा हटाएँ';

  @override
  String get searchCancel => 'रद्द करें';

  @override
  String get searchNoResultsTitle => 'कोई मेल खाने वाली लिस्टिंग नहीं मिली';

  @override
  String get searchNoResultsSubtitle =>
      'कोई फ़िल्टर हटाएँ या अपनी खोज के शब्द व्यापक करें।';

  @override
  String get searchErrorLoading => 'खोज परिणाम लोड नहीं हो सके';

  @override
  String get searchRetry => 'पुनः प्रयास करें';

  @override
  String searchResultsCount(int count) {
    return '$count परिणाम';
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
    return 'वॉइस खोज ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'कीबोर्ड माइक से बोलें या त्वरित वाक्यांश चुनें...';

  @override
  String get searchVoiceSample1 => 'Activa under 60k in Bengaluru';

  @override
  String get searchVoiceSample2 => 'iPhone 14 under 45k Mumbai';

  @override
  String get searchVoiceSample3 => '2 BHK rent in Kochi';

  @override
  String get searchActionLabel => 'खोजें';

  @override
  String get searchPhotoSearchChip => 'फ़ोटो खोज';

  @override
  String get searchVisualAppBarTitle => 'विज़ुअल इमेज खोज';

  @override
  String get searchVisualOfflineBanner =>
      'इमेज खोज सेवा उपलब्ध नहीं — ऑनलाइन होने पर पुनः प्रयास करें।';

  @override
  String get searchVisualTakePhoto => 'फ़ोटो लें';

  @override
  String get searchVisualFromGallery => 'गैलरी से';

  @override
  String get searchVisualTrySamples => 'नमूना विज़ुअल खोज आज़माएँ';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'विज़ुअल मैच ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% मैच';
  }

  @override
  String get searchVisualEmptyTitle =>
      'पास में कोई मेल खाने वाली लिस्टिंग नहीं मिली';

  @override
  String get searchVisualEmptySubtitle =>
      'दूसरा एंगल आज़माएँ या पास की सभी श्रेणियाँ ब्राउज़ करें।';

  @override
  String get searchVisualBrowseNearby => 'पास में ब्राउज़ करें';

  @override
  String get searchPhotoCardTitle => 'फ़ोटो से खोजें';

  @override
  String get searchPhotoIdleSubtitle =>
      'पास में समान आइटम खोजने के लिए फ़ोटो चुनें';

  @override
  String get searchPhotoPickingSubtitle => 'फ़ोटो पिकर खुल रहा है...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'इमेज का विश्लेषण हो रहा है...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'मेल खाती श्रेणी: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'फ़ोटो मिलान के लिए तैयार है';

  @override
  String get searchPhotoErrorSubtitle =>
      'फ़ोटो का विश्लेषण नहीं हो सका। कृपया पुनः प्रयास करें।';

  @override
  String get searchPhotoClearTooltip => 'फ़ोटो हटाएँ';

  @override
  String get searchPhotoChooseButton => 'फ़ोटो चुनें';

  @override
  String get searchVoiceListening => 'सुन रहा हूँ...';

  @override
  String get searchVoiceSwitchLanguage => 'वॉइस भाषा बदलें';

  @override
  String get sellTitle => 'आइटम बेचें';

  @override
  String sellEditTitle(String code) {
    return '$code संपादित करें';
  }

  @override
  String get sellStepPhotos => 'फ़ोटो';

  @override
  String get sellStepSpecs => 'विवरण';

  @override
  String get sellStepLocation => 'स्थान';

  @override
  String get sellStepPrice => 'कीमत';

  @override
  String get sellStepReview => 'समीक्षा';

  @override
  String get sellPhoneGateTitle => 'पहले अपना फ़ोन सत्यापित करें';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox को सुरक्षित रखने के लिए लिस्टिंग बनाने से पहले फ़ोन OTP सत्यापन आवश्यक है।';

  @override
  String get sellVerifyNow => 'अभी फ़ोन सत्यापित करें';

  @override
  String get sellPickModeTitle => 'श्रेणी मोड चुनें';

  @override
  String get sellPickCategoryTitle => 'श्रेणी चुनें';

  @override
  String get sellAddFromCamera => 'कैमरा';

  @override
  String get sellAddFromGallery => 'गैलरी';

  @override
  String get sellCoverBadge => 'कवर';

  @override
  String get sellInAppBadge => 'इन-ऐप';

  @override
  String get sellProcessingBadge => 'प्रोसेसिंग...';

  @override
  String get sellFailedBadge => 'विफल';

  @override
  String get sellWaitingForCategory => 'श्रेणी चुनने के बाद अपलोड होगा';

  @override
  String get sellWaitingToUpload => 'अपलोड की प्रतीक्षा में';

  @override
  String get sellRetryUpload => 'अपलोड पुनः प्रयास करें';

  @override
  String get sellPhotosInProgress =>
      'आपकी फ़ोटो अभी तैयार हो रही हैं। तैयार होते ही आप प्रकाशित कर सकते हैं।';

  @override
  String get sellPhotoHint =>
      'कम से कम 1 फ़ोटो जोड़ें (अधिकतम 15)। कवर फ़ोटो का क्रम बदलने के लिए टाइल खींचें।';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'सक्रिय लिस्टिंग की अंतिम फ़ोटो हटाई नहीं जा सकती।';

  @override
  String get sellListingTypeLabel => 'लिस्टिंग प्रकार';

  @override
  String get sellTypeSale => 'बिक्री';

  @override
  String get sellTypeRent => 'किराया';

  @override
  String get sellTypeGiveaway => 'गिवअवे';

  @override
  String get sellConditionLabel => 'स्थिति';

  @override
  String get sellTitleLabel => 'शीर्षक *';

  @override
  String get sellTitleHint => 'जैसे Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'विवरण';

  @override
  String get sellDescriptionHint =>
      'मुख्य विवरण, आयु और किसी भी कमी का उल्लेख करें।';

  @override
  String get sellLocalitySearchHint => 'पूरे भारत में क्षेत्र खोजें';

  @override
  String get sellUseGps => 'GPS का उपयोग करें';

  @override
  String get sellOutsideServiceArea =>
      'कृपया भारत के भीतर कोई मान्य स्थान चुनें। आप इसे ड्राफ़्ट के रूप में सहेज सकते हैं।';

  @override
  String get sellPrivacyLabel => 'स्थान गोपनीयता';

  @override
  String get sellPrecisionApproximate => 'अनुमानित (250–600 मीटर)';

  @override
  String get sellPrecisionApproximateDesc =>
      'सुझाया गया। सटीक पिन को 250–600 मीटर तक धुंधला करता है और प्लॉट सीमा छिपाता है।';

  @override
  String get sellPrecisionExact => 'सटीक स्थान';

  @override
  String get sellPrecisionExactWarning =>
      'चेतावनी: आपका सटीक पिन और प्लॉट सीमा सार्वजनिक रूप से दिखाई देंगी।';

  @override
  String get sellBoundaryTitle => 'प्लॉट सीमा ड्रॉअर';

  @override
  String get sellBoundaryHint =>
      'प्लॉट की रूपरेखा बनाने के लिए मैप पर कोनों को टैप करें (न्यूनतम 3 बिंदु)।';

  @override
  String get sellBoundarySelfIntersectError =>
      'सीमा रेखाएँ एक-दूसरे को काट नहीं सकतीं।';

  @override
  String get sellBoundaryApproxWarning =>
      'जब तक स्थान सटीकता \'सटीक\' पर सेट न हो, प्लॉट सीमा सार्वजनिक रूप से छिपी रहती है।';

  @override
  String get sellUndo => 'पूर्ववत करें';

  @override
  String get sellClear => 'साफ़ करें';

  @override
  String get sellApplyArea => 'लिस्टिंग में क्षेत्रफल लागू करें';

  @override
  String get sellPriceLabel => 'कीमत (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'आइटम की कीमत (₹ INR)';

  @override
  String get sellItemPriceHelper => 'आइटम की पूरी कीमत';

  @override
  String get sellMonthlyRentLabel => 'मासिक किराया (₹ / माह)';

  @override
  String get sellTotalPlotPriceLabel => 'कुल प्लॉट कीमत (₹)';

  @override
  String get sellTotalLotPriceLabel => 'कुल लॉट कीमत (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'कुल प्रॉपर्टी कीमत (₹)';

  @override
  String get sellTotalPriceSegment => 'कुल कीमत';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'प्रति $unitTitle कीमत (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'प्लॉट क्षेत्रफल';

  @override
  String get sellLotQuantityInlineLabel => 'लॉट मात्रा';

  @override
  String get sellUnitInlineLabel => 'इकाई';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'खींचे गए प्लॉट क्षेत्रफल का उपयोग करें ($centsText cent)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'कुल लिस्टिंग कीमत की गणना के लिए ऊपर $unitPlural में प्लॉट क्षेत्रफल दर्ज करें।';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'कुल लिस्टिंग कीमत की गणना के लिए ऊपर लॉट मात्रा (2+) दर्ज करें।';

  @override
  String get sellPerUnitRateHeading => 'प्रति-इकाई दर';

  @override
  String get sellTotalListingPriceHeading => 'कुल कीमत';

  @override
  String get sellFreeGiveawayNote =>
      'गिवअवे लिस्टिंग ₹0 (मुफ़्त) पर लॉक होती हैं।';

  @override
  String get sellMissingZeroWarning =>
      'यह कीमत समान लिस्टिंग से काफ़ी कम लग रही है। क्या कोई शून्य छूट गया?';

  @override
  String get sellNegotiableLabel => 'कीमत में मोलभाव संभव';

  @override
  String get sellExchangeLabel => 'एक्सचेंज के लिए खुला';

  @override
  String get sellReviewTitle => 'प्रकाशित करने के लिए तैयार?';

  @override
  String get sellCheckPhotos => 'कम से कम 1 तैयार फ़ोटो';

  @override
  String get sellCheckCategory => 'श्रेणी चयनित';

  @override
  String get sellCheckTitle => 'शीर्षक (5+ अक्षर)';

  @override
  String get sellCheckPrice => 'मान्य पूर्णांक INR कीमत';

  @override
  String get sellCheckArea => 'मान्य स्थान पिन';

  @override
  String get sellCheckBoundary => 'मान्य सीमा बहुभुज';

  @override
  String get sellOfflineSavedHint =>
      'ड्राफ़्ट स्थानीय रूप से सहेजा गया — ऑनलाइन होने पर सिंक होगा।';

  @override
  String get sellConnectToPublish => 'प्रकाशित करने के लिए इंटरनेट से जुड़ें';

  @override
  String get sellBack => 'पीछे';

  @override
  String get sellNext => 'आगे';

  @override
  String get sellSaveDraft => 'ड्राफ़्ट सहेजें';

  @override
  String get sellPublish => 'लिस्टिंग प्रकाशित करें';

  @override
  String get sellSaveChanges => 'बदलाव सहेजें';

  @override
  String get sellDiscardDraft => 'ड्राफ़्ट छोड़ें';

  @override
  String get sellSaveAndExit => 'ड्राफ़्ट सहेजें और बाहर निकलें';

  @override
  String get sellExitConfirmTitle => 'जाने से पहले अपना ड्राफ़्ट सहेजें?';

  @override
  String get sellPublishedTitle => 'लिस्टिंग लाइव हो गई है!';

  @override
  String get sellPendingReviewTitle => 'लिस्टिंग समीक्षा के लिए सबमिट की गई';

  @override
  String get sellDone => 'पूर्ण';

  @override
  String get sellVideoErrAlreadyAttached =>
      'प्रति लिस्टिंग केवल 1 शॉर्ट वीडियो जोड़ा जा सकता है।';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'असमर्थित प्रारूप। MP4, MOV या WebM का उपयोग करें।';

  @override
  String get sellVideoErrUnsupportedMime =>
      'असमर्थित MIME प्रकार। MP4, MOV या WebM का उपयोग करें।';

  @override
  String get sellVideoErrInvalidDuration =>
      'वीडियो की अवधि 0 सेकंड से अधिक होनी चाहिए।';

  @override
  String get sellVideoErrTooLong =>
      'वीडियो 30 सेकंड या उससे छोटा होना चाहिए। लंबे वीडियो के लिए YouTube लिंक पेस्ट करें।';

  @override
  String get sellVideoErrInvalidSize => 'वीडियो फ़ाइल खाली प्रतीत होती है।';

  @override
  String get sellVideoErrRawTooLarge =>
      'मूल वीडियो 200 MB या उससे छोटा होना चाहिए। बड़े वीडियो के लिए YouTube लिंक का उपयोग करें।';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'संपीड़ित वीडियो अभी भी 50 MB से बड़ा है। कृपया इसे ट्रिम करें या YouTube लिंक उपयोग करें।';

  @override
  String get sellVideoErrPickerUnavailable =>
      'इस डिवाइस पर वीडियो पिकर उपलब्ध नहीं है।';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'सुन रहा हूँ... रोकने के लिए टैप करें';

  @override
  String get sellVoiceDictate => 'विवरण बोलकर लिखें';

  @override
  String get sellHintNoPhotosTitle => 'कम से कम 1 फ़ोटो जोड़ें';

  @override
  String get sellHintNoPhotosBody =>
      'प्रकाशित करने से पहले स्पष्ट कवर फ़ोटो आवश्यक है।';

  @override
  String get sellHintFewPhotosTitle => 'तेज़ जवाबों के लिए और एंगल जोड़ें';

  @override
  String get sellHintFewPhotosBody =>
      '3+ फ़ोटो वाली लिस्टिंग को आमतौर पर अधिक खरीदार चैट मिलती हैं।';

  @override
  String get sellHintShortDescTitle => 'अपना विवरण विस्तार से लिखें';

  @override
  String get sellHintShortDescBody =>
      'आयु, स्थिति और साथ मिलने वाले सामान का उल्लेख करें या वॉइस इनपुट का उपयोग करें।';

  @override
  String get sellHintPriceMissingZeroTitle =>
      'कीमत असामान्य रूप से कम दिख रही है';

  @override
  String get sellHintPriceMissingZeroBody =>
      'समान स्थानीय लिस्टिंग की तुलना में दोबारा जांच लें कि कोई शून्य छूटा तो नहीं है।';

  @override
  String get sellHintPriceAboveMarketTitle => 'सामान्य स्थानीय कीमत से अधिक';

  @override
  String get sellHintPriceAboveMarketBody =>
      'प्रतिस्पर्धी कीमत रखें या कीमत को मोलभाव संभव चिह्नित करें।';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'वॉइस विवरण ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'कीबोर्ड माइक का उपयोग करें या मुख्य बातें लिखें...';

  @override
  String get sellVoiceSheetAppend => 'विवरण में जोड़ें';

  @override
  String get sellGpsUnavailable =>
      'लाइव GPS पढ़ा नहीं जा सका — कृपया लोकेशन अनुमति/GPS जांचें।';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'यह $currentLabel के बजाय $suggestedLabel जैसा लग रहा है।';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel पर स्विच करें';
  }

  @override
  String get sellModeConflictKeep => 'वर्तमान रखें';

  @override
  String get sellEnglishOnlyMessage =>
      'कृपया लिस्टिंग का विवरण अंग्रेज़ी में लिखें। खरीदार इसे स्वतः अपनी भाषा सेटिंग में देखेंगे।';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'स्वतः गणना: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle => 'गोपनीयता स्थान शिफ़्ट (3 km तक)';

  @override
  String get sellPrivacyShiftBody =>
      'सार्वजनिक पिन को पास के क्षेत्र में 3 km तक खिसकाकर अपना सटीक घर छिपाएँ। आपका वास्तविक स्थान कभी सहेजा या दिखाया नहीं जाता।';

  @override
  String get sellPrivacyRadiusStandard => 'मानक (250–600 मीटर)';

  @override
  String get sellPrivacyRadius1Km => '1 km के भीतर';

  @override
  String get sellPrivacyRadius3Km => '3 km के भीतर';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'अधिकतम दायरा: $maxKm km · वर्तमान शिफ़्ट: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI फ़ोटो ड्राफ़्ट';

  @override
  String get sellAiDraftCta => 'AI से ऑटो-फ़िल करें';

  @override
  String get sellAiDraftApplyAll => 'सभी लागू करें';

  @override
  String get sellAiDraftPromptLabel =>
      'AI के लिए त्वरित विवरण जोड़ें (वैकल्पिक)';

  @override
  String get sellAiDraftPromptHint =>
      'जैसे 10 cent प्लॉट 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI आपकी फ़ोटो और नोट्स से श्रेणी, शीर्षक, विवरण, कीमत और विनिर्देश भरता है।';

  @override
  String get sellAiDraftSubmitting =>
      'AI विश्लेषण के लिए फ़ोटो सबमिट की जा रही हैं...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'फ़ोटो का विश्लेषण हो रहा है... (प्रयास $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'मैनुअल रूप से जारी रखें';

  @override
  String get sellAiDraftContinueManuallyShort => 'मैनुअल जारी रखें';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'प्रकाशित लिस्टिंग पर श्रेणी लॉक है। $suggestedLabel में पोस्ट करने के लिए नई लिस्टिंग बनाएँ।';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return 'यह $currentLabel के बजाय $suggestedLabel जैसा लग रहा है। अपने-आप स्विच करने के लिए \"सभी लागू करें\" पर टैप करें।';
  }

  @override
  String get sellAiDraftRegenerate => 'फिर से बनाएँ';

  @override
  String get sellAiDraftTimeout =>
      'AI ऑटो-फ़िल का समय समाप्त हो गया। विवरण मैनुअल भरें या पुनः प्रयास करें।';

  @override
  String get sellAiDraftFailed =>
      'AI ऑटो-फ़िल विफल रहा। मैनुअल जारी रखें या पुनः प्रयास करें।';

  @override
  String get sellAiDraftRetry => 'पुनः प्रयास करें';

  @override
  String get sellHintsBannerTitle => 'प्रकाशित करने से पहले';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cent · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'प्लॉट फ़िट करें';

  @override
  String get sellVideoExternalUrlInvalid =>
      'एक मान्य YouTube, Instagram Reel या Facebook वीडियो लिंक दर्ज करें';

  @override
  String get sellVideoTitle => 'शॉर्ट वीडियो (वैकल्पिक)';

  @override
  String get sellVideoSubtitle =>
      '<= 30 से · स्वतः संपीड़ित <= 30 MB (अधिकतम 50 MB)';

  @override
  String get sellVideoCancel => 'रद्द करें';

  @override
  String get sellVideoAttach => 'संलग्न करें';

  @override
  String get sellVideoRemoveTooltip => 'वीडियो हटाएँ';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'तेज़ अपलोड के लिए वीडियो अनुकूलित हो रहा है… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'या YouTube / Instagram / Facebook लिंक';

  @override
  String get sellVideoExternalUrlHelper =>
      'किसी भी लंबाई का वीडियो अनुमत (वैकल्पिक)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel से सदस्य';
  }

  @override
  String get sellerActiveTab => 'सक्रिय लिस्टिंग';

  @override
  String get sellerSoldTab => 'बिक गए';

  @override
  String get sellerSoldCountLabel => 'बिक गए';

  @override
  String get sellerRatingLabel => 'रेटिंग';

  @override
  String get sellerReportSeller => 'विक्रेता रिपोर्ट करें';

  @override
  String get sellerBlockSeller => 'विक्रेता ब्लॉक करें';

  @override
  String get sellerUnblockSeller => 'विक्रेता अनब्लॉक करें';

  @override
  String get sellerBlockedBanner => 'आपने इस विक्रेता को ब्लॉक किया है।';

  @override
  String get sellerReportSubmitted => 'रिपोर्ट सबमिट की गई। धन्यवाद।';

  @override
  String get sellerUnavailableTitle => 'यह विक्रेता प्रोफ़ाइल उपलब्ध नहीं है';

  @override
  String get sellerNoActiveListings =>
      'इस विक्रेता की अभी कोई सक्रिय लिस्टिंग नहीं है।';

  @override
  String get sellerNoSoldListings => 'अभी कोई बिकी हुई लिस्टिंग नहीं है।';

  @override
  String get sellerLoadMore => 'और लोड करें';

  @override
  String get sellerRetry => 'पुनः प्रयास करें';

  @override
  String get sellerCancel => 'रद्द करें';

  @override
  String get sellerConfirm => 'पुष्टि करें';

  @override
  String get sellerBlockConfirmBody =>
      'आपको अब इस विक्रेता की लिस्टिंग नहीं दिखेंगी।';

  @override
  String get sellerPhoneVerified => 'फ़ोन सत्यापित';

  @override
  String get sellerEmailVerified => 'ईमेल सत्यापित';

  @override
  String get sellerIdVerified => 'आईडी सत्यापित';

  @override
  String get sellerRepliesWhenAvailable => 'उपलब्ध होने पर जवाब देते हैं';

  @override
  String get sellerRepliesIn30Min => 'आमतौर पर ~30 मिनट में जवाब देते हैं';

  @override
  String get sellerRepliesWithin2Hrs => 'आमतौर पर 2 घंटे में जवाब देते हैं';

  @override
  String get sellerRepliesWithinDay => 'आमतौर पर एक दिन में जवाब देते हैं';

  @override
  String get sellerDealerGstVerified => 'सत्यापित डीलर (GST)';

  @override
  String get sellerReviewsTab => 'समीक्षाएँ';

  @override
  String get sellerReviewsUnavailable => 'अभी कोई सत्यापित समीक्षा नहीं है।';

  @override
  String get sellerNoVerifiedDealReviews =>
      'अभी कोई सत्यापित डील समीक्षा नहीं है।';

  @override
  String get sellerReviewTagPunctual => 'समय के पाबंद';

  @override
  String get sellerReviewTagFairPrice => 'उचित दाम';

  @override
  String get sellerReviewTagItemAsDescribed => 'वर्णन के अनुसार';

  @override
  String get sellerReviewTagResponsive => 'त्वरित जवाब';

  @override
  String get sellerReviewTagPolite => 'विनम्र';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14 दिन जमा करने की अवधि • 48 घंटे एक बार संपादन';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName के लिए सत्यापित समीक्षा लिखें';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName के साथ अपनी डील को रेट करें';
  }

  @override
  String get sellerReviewCommentHint => 'डील का अनुभव साझा करें (वैकल्पिक)';

  @override
  String get sellerReviewWindowClosed =>
      '14 दिन की समीक्षा अवधि समाप्त हो गई है।';

  @override
  String get sellerReviewSaveSingleEdit => 'एकमात्र संपादन सहेजें';

  @override
  String get sellerReviewSubmitVerified => 'सत्यापित समीक्षा सबमिट करें';

  @override
  String get sellerReviewEditedBadge => 'संपादित (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 घंटे एक बार संपादन खुला';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 दिन सत्यापित डील';

  @override
  String get sellerReviewVerifiedDealBadge => 'सत्यापित डील';

  @override
  String get sellerReviewEditOnceButton => 'एक बार संपादित करें (48 घंटे)';

  @override
  String get settingsAppBarTitle => 'सेटिंग्स';

  @override
  String get settingsSectionLanguage => 'भाषा और क्षेत्र';

  @override
  String get settingsSectionAppearance => 'दिखावट और डेटा';

  @override
  String get settingsThemeTitle => 'थीम';

  @override
  String get settingsThemeSystem => 'सिस्टम';

  @override
  String get settingsThemeLight => 'लाइट';

  @override
  String get settingsThemeDark => 'डार्क';

  @override
  String get settingsNightMapTitle => 'नाइट मैप मोड';

  @override
  String get settingsNightMapAuto => 'ऑटो (शाम 6–सुबह 6 IST)';

  @override
  String get settingsNightMapDark => 'हमेशा डार्क';

  @override
  String get settingsNightMapMatch => 'ऐप के अनुसार';

  @override
  String get settingsLowDataTitle => 'लो-डेटा मोड';

  @override
  String get settingsLowDataSubtitle =>
      'कम आकार की 320px छवियाँ उपयोग करें और प्रीफ़ेचिंग बंद करें';

  @override
  String get settingsSectionPrivacy => 'गोपनीयता और सुरक्षा';

  @override
  String get settingsLocationPrecisionTitle => 'डिफ़ॉल्ट स्थान सटीकता';

  @override
  String get settingsPrecisionApprox => 'अनुमानित (250–600 मीटर · सुझाया गया)';

  @override
  String get settingsPrecisionExact => 'सटीक पिन';

  @override
  String get settingsShowPhoneTitle => 'स्वीकृत डील पर फ़ोन नंबर दिखाएँ';

  @override
  String get settingsBlockedUsersTitle => 'ब्लॉक किए गए उपयोगकर्ता';

  @override
  String get settingsNoBlockedUsers => 'कोई ब्लॉक किया गया उपयोगकर्ता नहीं।';

  @override
  String get settingsUnblock => 'अनब्लॉक करें';

  @override
  String get settingsSectionNotifications => 'सूचनाएँ और शांत समय';

  @override
  String get settingsNotifNewMatch => 'नई सहेजी गई खोज मैच';

  @override
  String get settingsNotifPriceDrop => 'कीमत में गिरावट';

  @override
  String get settingsNotifMessages => 'चैट संदेश';

  @override
  String get settingsNotifOffers => 'ऑफ़र और विज़िट';

  @override
  String get settingsNotifMarketing => 'सुझाव और अपडेट';

  @override
  String get settingsQuietHoursTitle => 'शांत समय (22:00–07:00 IST · फ़ेज़ 2)';

  @override
  String get settingsSectionLegal => 'कानूनी और शिकायत अधिकारी';

  @override
  String get settingsProhibitedTitle => 'प्रतिबंधित वस्तु नीति';

  @override
  String get settingsGrievanceTitle => 'शिकायत अधिकारी (IT नियम 2021)';

  @override
  String get settingsViewLegalDetails => 'कानूनी और नीति विवरण देखें';

  @override
  String get settingsSectionAccount => 'आपका डेटा और खाता';

  @override
  String get settingsExportDataTitle => 'मेरा डेटा निर्यात करें (DPDP)';

  @override
  String get settingsExportQueued =>
      'डेटा निर्यात अनुरोधित (24 घंटे में तैयार)।';

  @override
  String get settingsExportReady => 'आपका डेटा निर्यात तैयार है।';

  @override
  String get settingsLogoutTitle => 'लॉग आउट';

  @override
  String get settingsLogoutAllDevices => 'सभी डिवाइस से साइन आउट करें';

  @override
  String get settingsDeleteAccountTitle => 'खाता हटाएँ';

  @override
  String get settingsDeleteAccountWarning =>
      'स्थायी विलोपन की पुष्टि के लिए बड़े अक्षरों में DELETE लिखें। इसे पूर्ववत नहीं किया जा सकता।';

  @override
  String get settingsCancel => 'रद्द करें';

  @override
  String get settingsConfirmDelete => 'स्थायी रूप से हटाएँ';

  @override
  String get settingsActiveDealConflictTitle => 'सक्रिय डील चल रही है';

  @override
  String get settingsSectionSupportAbout => 'सहायता और परिचय';

  @override
  String get settingsShareAppTitle => 'Sell-Ox साझा करें';

  @override
  String get settingsShareAppSubtitle =>
      'दोस्तों और पड़ोसियों को ऐप की सिफारिश करें';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox साझा करें';

  @override
  String get settingsShareButtonLabel => 'साझा करें';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox देखें — केरल का मैप-फ़र्स्ट हाइपरलोकल मार्केटप्लेस! पास में सुरक्षित खरीदें और बेचें: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play पर हमें रेट करें';

  @override
  String get settingsRateAppSubtitle =>
      'एक छोटी समीक्षा से Sell-Ox का समर्थन करें';

  @override
  String get settingsHelpFaqTitle => 'सहायता और FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'सामान्य प्रश्न और त्वरित उत्तर';

  @override
  String get settingsHelpFooterPrompt => 'क्या अभी भी मदद चाहिए?';

  @override
  String get settingsHelpFooterButton => 'अभी भी मदद चाहिए? फ़ीडबैक भेजें';

  @override
  String get settingsHelpGrievanceLabel => 'शिकायत अधिकारी';

  @override
  String get settingsSendFeedbackTitle => 'फ़ीडबैक भेजें';

  @override
  String get settingsSendFeedbackSubtitle =>
      'हमारी टीम के साथ बग, विचार या प्रशंसा साझा करें';

  @override
  String get settingsFeedbackCategoryLabel => 'श्रेणी';

  @override
  String get settingsFeedbackCategoryBug => 'बग';

  @override
  String get settingsFeedbackCategoryIdea => 'विचार';

  @override
  String get settingsFeedbackCategoryPraise => 'प्रशंसा';

  @override
  String get settingsFeedbackCategoryOther => 'अन्य';

  @override
  String get settingsFeedbackRatingLabel => 'रेटिंग (वैकल्पिक)';

  @override
  String get settingsFeedbackMessageHint =>
      'हमें बताएं आप क्या सोचते हैं (न्यूनतम 3 अक्षर)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'कृपया कम से कम 3 अक्षर दर्ज करें।';

  @override
  String get settingsFeedbackSubmit => 'फ़ीडबैक सबमिट करें';

  @override
  String get settingsFeedbackSuccessTitle => 'धन्यवाद! फ़ीडबैक प्राप्त हुआ।';

  @override
  String get settingsFeedbackSuccessBody =>
      'हमारी टीम Sell-Ox को बेहतर बनाने के लिए इसकी समीक्षा करेगी।';

  @override
  String get settingsFeedbackError =>
      'फ़ीडबैक भेजा नहीं जा सका। कृपया पुनः प्रयास करें।';

  @override
  String get settingsFeedbackRateButton => 'Google Play पर हमें रेट करें';

  @override
  String get settingsFeedbackDone => 'पूर्ण';

  @override
  String get settingsConfirmExitTitle => 'बाहर निकलने से पहले पुष्टि करें';

  @override
  String get settingsConfirmExitSubtitle =>
      'बैक दबाने पर पुष्टिकरण संवाद दिखाएँ';

  @override
  String get settingsAppVersionTitle => 'ऐप संस्करण';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox से बाहर निकलें?';

  @override
  String get settingsExitDialogBody => 'क्या आप ऐप से बाहर निकलना चाहते हैं?';

  @override
  String get settingsExitDialogDontAskAgain => 'दोबारा न पूछें';

  @override
  String get settingsExitDialogConfirm => 'बाहर निकलें';

  @override
  String get settingsMoreLanguages => 'अधिक भाषाएँ';

  @override
  String get settingsFaq1Q =>
      '1. मैप पिन और गोपनीयता ऑफ़सेट कैसे काम करते हैं?';

  @override
  String get settingsFaq1A =>
      'डिफ़ॉल्ट रूप से, लिस्टिंग अनुमानित स्थान ऑफ़सेट (250–600 मीटर) का उपयोग करती हैं ताकि आपका सटीक घर का पता निजी रहे। आप इसे सेटिंग्स → गोपनीयता और सुरक्षा या प्रति लिस्टिंग बदल सकते हैं।';

  @override
  String get settingsFaq2Q =>
      '2. AI फ़ोटो ड्राफ़्ट से विज्ञापन कैसे पोस्ट करें?';

  @override
  String get settingsFaq2A =>
      'बेचें टैब पर टैप करें, अपने आइटम की फ़ोटो लें या अपलोड करें, और AI ड्राफ़्ट पर टैप करें। Sell-Ox शीर्षक, श्रेणी, विवरण और कीमत का अनुमान सुझाता है जिसकी आप प्रकाशन से पहले समीक्षा कर सकते हैं।';

  @override
  String get settingsFaq3Q =>
      '3. मैं चैट, ऑफ़र या SafeMeetSpot विज़िट कैसे तय करूँ?';

  @override
  String get settingsFaq3A =>
      'कोई भी लिस्टिंग खोलें और चैट पर टैप करें। बातचीत के अंदर आप एक संरचित कीमत ऑफ़र भेज सकते हैं या पास के SafeMeetSpot सार्वजनिक स्थान पर विज़िट तय कर सकते हैं।';

  @override
  String get settingsFaq4Q =>
      '4. मैं अपना खाता (फ़ोन / DigiLocker / डीलर) कैसे सत्यापित करूँ?';

  @override
  String get settingsFaq4A =>
      'मैं → सत्यापन पर जाएँ। विज्ञापन पोस्ट करने से पहले फ़ोन सत्यापन आवश्यक है। आप वैकल्पिक रूप से DigiLocker द्वारा अपनी पहचान सत्यापित कर सकते हैं या डीलर बैज के लिए दस्तावेज़ जमा कर सकते हैं।';

  @override
  String get settingsFaq5Q =>
      '5. मैं किसी उपयोगकर्ता या लिस्टिंग की रिपोर्ट या ब्लॉक कैसे करूँ?';

  @override
  String get settingsFaq5A =>
      'लिस्टिंग या चैट थ्रेड मेनू (⋮) खोलें और रिपोर्ट या ब्लॉक चुनें। आप सेटिंग्स → गोपनीयता और सुरक्षा → ब्लॉक किए गए उपयोगकर्ता में जाकर कभी भी उपयोगकर्ताओं को देख और अनब्लॉक कर सकते हैं।';

  @override
  String get settingsFaq6Q =>
      '6. मैं रेफ़रल क्रेडिट से लिस्टिंग कैसे बूस्ट करूँ?';

  @override
  String get settingsFaq6A =>
      'मैं → रेफ़र करें और मुफ़्त बूस्ट से अपना आमंत्रण कोड साझा करें। जब दोस्त जुड़ते और सत्यापित होते हैं, तो आपको अधिक मैप और फ़ीड दृश्यता के लिए बूस्ट करने हेतु क्रेडिट मिलते हैं।';

  @override
  String get settingsFaq7Q => '7. मैं अपना खाता और डेटा कैसे निर्यात या हटाऊँ?';

  @override
  String get settingsFaq7A =>
      'सेटिंग्स → आपका डेटा और खाता पर जाएँ। आप DPDP डेटा निर्यात का अनुरोध कर सकते हैं या DELETE टाइप करके अपना खाता स्थायी रूप से हटा सकते हैं (सक्रिय डील न होने पर उपलब्ध)।';

  @override
  String get settingsFaq8Q => '8. मैं ऐप की भाषा कैसे बदलूँ?';

  @override
  String get settingsFaq8A =>
      'अंग्रेज़ी और मलयालम के बीच तुरंत स्विच करने के लिए सेटिंग्स → भाषा और क्षेत्र खोलें। अधिक भारतीय भाषाएँ जल्द आ रही हैं।';

  @override
  String get settingsFaq9Q =>
      '9. ब्रोकर और डीलरों के लिए कौन सी सुविधाएँ उपलब्ध हैं?';

  @override
  String get settingsFaq9A =>
      'सत्यापित डीलरों को अधिक सक्रिय लिस्टिंग कोटा, मेरी लिस्टिंग से बैच ड्राफ़्ट अपलोड, उनकी प्रोफ़ाइल पर डीलर बैज और संरचित इन्वेंटरी प्रबंधन टूल मिलते हैं।';

  @override
  String get settingsFaq10Q => '10. मैं शिकायत अधिकारी से कैसे संपर्क करूँ?';

  @override
  String settingsFaq10A(String email) {
    return 'IT नियम 2021 के तहत, आप हमारे शिकायत अधिकारी को सीधे $email पर ईमेल कर सकते हैं। हम 24 घंटे के भीतर पावती देते हैं और 15 दिनों के भीतर समाधान करते हैं।';
  }

  @override
  String get settingsQuietHoursIstTitle => 'शांत समय (IST)';

  @override
  String get settingsQuietHoursDisabled => 'अक्षम';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'प्रारंभ: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'समाप्ति: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode सूचनाएँ हमेशा शांत समय को दरकिनार करती हैं।';
  }

  @override
  String get settingsLowDataModeTileTitle => 'लो-डेटा मोड';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'मोबाइल डेटा बचाने के लिए कॉम्पैक्ट thumb_320 छवि पूर्वावलोकन का उपयोग करें।';

  @override
  String get shellExitDialogTitle => 'Sell-Ox से बाहर निकलें?';

  @override
  String get shellExitDialogBody => 'क्या आप ऐप से बाहर निकलना चाहते हैं?';

  @override
  String get shellExitDialogDontAsk => 'दोबारा न पूछें';

  @override
  String get shellExitDialogCancel => 'रद्द करें';

  @override
  String get shellExitDialogConfirm => 'बाहर निकलें';

  @override
  String get shellExitBackAgainHint => 'बाहर निकलने के लिए फिर से बैक दबाएँ';

  @override
  String get shellModePickerTitle => 'मार्केटप्लेस मोड चुनें';

  @override
  String get shellComingSoon => 'जल्द आ रहा है';

  @override
  String get shellComingSoonTag => 'जल्द आ रहा है';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, डिफ़ॉल्ट दायरा $km किलोमीटर';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, जल्द आ रहा है';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'वर्तमान मोड: $modeLabel। श्रेणी बदलने के लिए टैप करें';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI सहायक';

  @override
  String get shellNotificationsLabel => 'सूचनाएँ';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'सूचनाएँ, $count अपठित';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label टैब';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label टैब, $count अपठित संदेश';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label टैब, सत्यापन या कार्रवाई लंबित';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'लिस्टिंग बनाएँ ($label)';
  }

  @override
  String get shellFiltersTitle => 'फ़िल्टर';

  @override
  String get shellFiltersReset => 'रीसेट';

  @override
  String shellFiltersShowCount(int count) {
    return '$count लिस्टिंग दिखाएँ';
  }

  @override
  String get shellFiltersApply => 'फ़िल्टर लागू करें';

  @override
  String get shellFiltersEmpty =>
      'इस श्रेणी के लिए कोई अतिरिक्त फ़िल्टर नहीं है।';

  @override
  String get shellPlotAreaLabel => 'प्लॉट क्षेत्रफल';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'हाँ · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'शानदार';

  @override
  String get shellFairPriceGreat => 'शानदार डील';

  @override
  String get shellFairPriceFairCompact => 'उचित';

  @override
  String get shellFairPriceFair => 'उचित दाम';

  @override
  String get shellFairPriceHighCompact => 'अधिक';

  @override
  String get shellFairPriceHigh => 'थोड़ा अधिक';

  @override
  String get shellFairPriceOverpriced => 'ज़्यादा महंगा';

  @override
  String get shellFairPriceUnknownCompact => 'कोई अनुमान नहीं';

  @override
  String get shellFairPriceUnknown => 'कोई अनुमान नहीं';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'उचित दाम निर्णय: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'अपडेट आवश्यक है';

  @override
  String get shellForceUpdateBody =>
      'ऐप का उपयोग जारी रखने के लिए कृपया Google Play पर Sell-Ox को नवीनतम संस्करण में अपडेट करें।';

  @override
  String get shellForceUpdateButton => 'Google Play पर अपडेट करें';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'नवीनतम संस्करण: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'कुल $price';
  }

  @override
  String get shellWatchlistRemove => 'वॉचलिस्ट से हटाएँ';

  @override
  String get shellWatchlistAdd => 'वॉचलिस्ट में सहेजें';

  @override
  String get shellListingReserved => 'आरक्षित';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age पहले अपडेट किया गया';
  }

  @override
  String get shellPricePinWithBoundary => 'प्लॉट सीमा सहित';

  @override
  String get shellPricePinPromoted => 'प्रमोटेड';

  @override
  String get shellSafetyReport => 'रिपोर्ट करें';

  @override
  String get shellSafetyDismissTooltip => 'चेतावनी हटाएँ';

  @override
  String get shellSafetyPrefixInfo => 'सुरक्षा सुझाव';

  @override
  String get shellSafetyPrefixWarning => 'सुरक्षा सावधानी';

  @override
  String get shellSafetyPrefixDanger => 'सुरक्षा चेतावनी';

  @override
  String get shellSelectOptionPlaceholder => 'विकल्प चुनें';

  @override
  String get shellSelectDatePlaceholder => 'तारीख चुनें';

  @override
  String get shellAiSuggestedBadge => 'AI द्वारा सुझाया गया';

  @override
  String get shellSearchEllipsisHint => 'खोजें...';

  @override
  String get shellReferralPrompt => 'क्या आपके पास रेफ़रल कोड है?';

  @override
  String get shellReferralCodeLabel => 'रेफ़रल कोड';

  @override
  String get verificationAppBarTitle => 'सत्यापन और भरोसा';

  @override
  String get verificationRequiredForSellBanner =>
      'लिस्टिंग प्रकाशित करने और चैट शुरू करने के लिए अपना मोबाइल नंबर एक बार सत्यापित करें।';

  @override
  String get verificationTrustScoreTitle => 'ट्रस्ट स्कोर';

  @override
  String get verificationUnlockedTitle => 'अनलॉक की गई सुविधाएँ';

  @override
  String get verificationUnlockedPhone =>
      '20 लिस्टिंग प्रकाशित करें · चैट शुरू करें · रीड-ओनली PAT बनाएँ';

  @override
  String get verificationUnlockedBasic =>
      'आइटम ब्राउज़ और सहेजें (बेचने और चैट करने के लिए फ़ोन सत्यापित करें)';

  @override
  String get verificationPhoneTitle => 'मोबाइल नंबर';

  @override
  String get verificationPhoneSubtitle =>
      'बेचने और संदेश भेजने के लिए आवश्यक (Google उपयोगकर्ताओं के लिए OTP लिंक)';

  @override
  String get verificationVerifyPhoneCta => 'फ़ोन सत्यापित करें';

  @override
  String get verificationEmailTitle => 'ईमेल पता';

  @override
  String get verificationEmailSubtitle => '+5 ट्रस्ट स्कोर और खाता रिकवरी';

  @override
  String get verificationVerifyEmailCta => 'OTP द्वारा ईमेल सत्यापित करें';

  @override
  String get verificationGovtIdTitle => 'सरकारी आईडी (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / पासपोर्ट (+20 ट्रस्ट स्कोर)। मूल आईडी कभी सहेजी नहीं जाती।';

  @override
  String get verificationDealerGstTitle => 'डीलर GST';

  @override
  String get verificationDealerGstSubtitle =>
      'प्रो स्टोरफ्रंट बैज और 200 सक्रिय लिस्टिंग सीमा';

  @override
  String get verificationPhase3ComingSoon => 'फ़ेज़ 3 में आ रहा है';

  @override
  String get verificationStatusVerified => 'सत्यापित';

  @override
  String get verificationStatusPending => 'लंबित';

  @override
  String get verificationStatusRejected => 'अस्वीकृत';

  @override
  String get verificationStatusUnverified => 'सत्यापित नहीं';

  @override
  String get verificationSendOtp => 'OTP भेजें';

  @override
  String get verificationVerifyOtp => 'कोड सत्यापित करें';

  @override
  String get verificationOtpHint => '6-अंकों का OTP';

  @override
  String verificationResendIn(int sec) {
    return '$sec सेकंड में फिर भेजें';
  }

  @override
  String get verificationResend => 'OTP फिर से भेजें';

  @override
  String get verificationEmailVerifiedSuccess =>
      'ईमेल सफलतापूर्वक सत्यापित हुआ!';

  @override
  String get verificationPhoneVerifiedSuccess => 'फ़ोन नंबर सत्यापित हुआ!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count प्रयास शेष हैं';
  }

  @override
  String get verificationKycStartError =>
      'KYC सत्यापन शुरू नहीं हो सका। कृपया पुनः प्रयास करें।';

  @override
  String get verificationKycBrowserError =>
      'सत्यापन ब्राउज़र नहीं खुल सका। कृपया पुनः प्रयास करें।';

  @override
  String get verificationManualReviewSubmitted =>
      'सत्यापन अनुरोध सबमिट किया गया — समीक्षाधीन। स्वीकृत होने पर आपको सूचित किया जाएगा।';

  @override
  String get verificationDealerSubmitted =>
      'डीलर सत्यापन सबमिट किया गया — समीक्षाधीन।';

  @override
  String get verificationDealerResubmit => 'फिर से सबमिट करें';

  @override
  String get verificationDealerVerifyCta => 'डीलर के रूप में सत्यापित करें';

  @override
  String get verificationRetry => 'पुनः प्रयास करें';

  @override
  String get verificationChangeEmail => 'ईमेल बदलें';

  @override
  String get verificationChangeNumber => 'नंबर बदलें';

  @override
  String get verificationDealerSheetTitle => 'डीलर GST / RERA सत्यापन';

  @override
  String get verificationDealerSheetSubtitle =>
      'प्रो स्टोरफ्रंट बैज और उच्च लिस्टिंग सीमा अनलॉक करने के लिए अपना व्यावसायिक विवरण सबमिट करें।';

  @override
  String get verificationDealerBusinessNameLabel => 'व्यवसाय का नाम *';

  @override
  String get verificationDealerBusinessNameHint => 'जैसे Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (वैकल्पिक)';

  @override
  String get verificationDealerGstinHelper =>
      '15-अक्षरों का GSTIN प्रारूप (जैसे 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA पंजीकरण आईडी (वैकल्पिक)';

  @override
  String get verificationDealerSubmitting => 'सबमिट हो रहा है...';

  @override
  String get verificationDealerSubmitCta => 'सत्यापन के लिए सबमिट करें';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ड्राइविंग लाइसेंस';

  @override
  String get verificationDocPassport => 'पासपोर्ट';

  @override
  String get verificationIdVerifiedBadge => 'आईडी सत्यापित';

  @override
  String get verificationGovtIdSemantic => 'सरकारी आईडी KYC सत्यापन';

  @override
  String get verificationGovtIdCardTitle => 'सरकारी आईडी KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox कभी भी मूल आधार या PAN नंबर एकत्र या संग्रहीत नहीं करता है। सत्यापन एक बाहरी टोकनयुक्त KYC सत्र के माध्यम से होता है।';

  @override
  String get verificationMaskedIdLabel => 'मास्क की गई आईडी';

  @override
  String get verificationTokenRefLabel => 'टोकन संदर्भ';

  @override
  String get verificationResumeKycSession =>
      'टोकनयुक्त KYC सत्र फिर से शुरू करें';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc द्वारा सत्यापित करें';
  }
}
