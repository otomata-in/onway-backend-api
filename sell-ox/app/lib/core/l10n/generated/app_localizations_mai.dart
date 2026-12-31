// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Maithili (`mai`).
class AppLocalizationsMai extends AppLocalizations {
  AppLocalizationsMai([String locale = 'mai']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'हाइपरलोकल नक्सा-प्रथम बाजार';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'खोजू';

  @override
  String get navBrowse => 'देखू';

  @override
  String get navSell => 'बेचू';

  @override
  String get navDeals => 'सौदा';

  @override
  String get navMe => 'हम';

  @override
  String get modeAll => 'सभ वस्तु';

  @override
  String get modeRealEstate => 'जमीन-मकान';

  @override
  String get modeMotors => 'वाहन';

  @override
  String get modeGadgets => 'मोबाइल आ गैजेट';

  @override
  String get modeAppliances => 'घरेलू उपकरण';

  @override
  String get modeFurniture => 'फर्नीचर आ घर';

  @override
  String get modeFashion => 'फैशन आ जीवनशैली';

  @override
  String get modeHobbies => 'शौक, किताब आ खेल';

  @override
  String get modePets => 'पालतू आ सामान';

  @override
  String get modeCommercial => 'व्यावसायिक आ औद्योगिक';

  @override
  String get modeFree => 'मुफ्त आ उपहार';

  @override
  String get actionRetry => 'फेर सँ';

  @override
  String get actionCancel => 'रद्द करू';

  @override
  String get actionConfirm => 'पुष्टि करू';

  @override
  String get actionSave => 'सहेजू';

  @override
  String get actionApply => 'लागू करू';

  @override
  String get actionReset => 'सभ रीसेट';

  @override
  String get actionClose => 'बन्न करू';

  @override
  String get actionBack => 'पाछू';

  @override
  String get actionNext => 'आगाँ';

  @override
  String get actionContinue => 'आगाँ बढ़ू';

  @override
  String get actionSearch => 'खोजू';

  @override
  String get actionFilter => 'फिल्टर';

  @override
  String get actionSort => 'क्रम';

  @override
  String get actionShare => 'साझा करू';

  @override
  String get actionReport => 'रिपोर्ट';

  @override
  String get actionApprove => 'मंजूर करू';

  @override
  String get actionReject => 'अस्वीकार करू';

  @override
  String get actionListView => 'सूची दृश्य';

  @override
  String get actionMapView => 'नक्सा दृश्य';

  @override
  String get searchPlaceholder =>
      'खोजू \'activa kazhakootam\' वा \'വീട് കഴക്കൂട്ടം\'';

  @override
  String get searchThisArea => 'ई क्षेत्र खोजू';

  @override
  String get verdictGreatDeal => 'बढ़िया सौदा';

  @override
  String get verdictFairPrice => 'उचित दाम';

  @override
  String get verdictAboveMarket => 'बाजार सँ बेसी';

  @override
  String get verdictOverpriced => 'अधिक महँग';

  @override
  String get verdictUnknown => 'कोनो अनुमान नहि';

  @override
  String get badgePromoted => 'प्रचारित';

  @override
  String get badgeVerified => 'सत्यापित';

  @override
  String get badgeTakenInApp => 'Sell-Ox मे लेल फोटो';

  @override
  String get badgeNegotiable => 'मोलभाव योग्य';

  @override
  String get priceFree => 'मुफ्त';

  @override
  String get pricePerMonthSuffix => '/माह';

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
    return '$km km दायरा';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'अनुमानित क्षेत्र (~$meters m)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'दृश्य मे $count लिस्टिंग',
      one: 'दृश्य मे 1 लिस्टिंग',
      zero: 'दृश्य मे कोनो लिस्टिंग नहि',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'एखनहि';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes मि. पहिने';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours घं. पहिने';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days दिन पहिने';
  }

  @override
  String get statusOfflineBanner =>
      'अहाँ ऑफलाइन छी। सहेजल लिस्टिंग देखाओल जा रहल अछि।';

  @override
  String get errorGeneric => 'किछु गड़बड़ भऽ गेल। कृपया फेर सँ प्रयास करू।';

  @override
  String get errorNetwork => 'जोड़ब संभव नहि भेल। अपन इंटरनेट कनेक्शन जाँचू।';

  @override
  String get errorUnauthorized => 'आगाँ बढ़बाक लेल कृपया साइन इन करू।';

  @override
  String get errorNotFound => 'मांगल गेल वस्तु नहि भेटल।';

  @override
  String get errorRateLimited =>
      'बहुत बेसी अनुरोध। कृपया किछु क्षण प्रतीक्षा करू।';

  @override
  String get splashContinueOffline => 'ऑफलाइन चलू';

  @override
  String get splashContinueAsGuest => 'अतिथि जकाँ चलू';

  @override
  String get splashTakingLonger => 'जोड़य मे सामान्य सँ बेसी समय लागि रहल अछि';

  @override
  String get forceUpdateTitle => 'अपडेट जरूरी अछि';

  @override
  String get forceUpdateBody =>
      'बाजार केँ सुरक्षित रूप सँ उपयोग करबाक लेल Sell-Ox क नव संस्करण जरूरी अछि।';

  @override
  String get forceUpdateButton => 'ऐप अपडेट';

  @override
  String get suspendedTitle => 'खाता निलंबित अछि';

  @override
  String get suspendedBody =>
      'अहाँक खाता अस्थायी रूप सँ निलंबित कएल गेल अछि। जँ अहाँकेँ लगैत अछि जे ई भूल अछि, तँ हमर शिकायत अधिकारी सँ संपर्क करू।';

  @override
  String get suspendedContactGrievance => 'शिकायत अधिकारी सँ संपर्क';

  @override
  String get suspendedBackToGuest => 'अतिथि जकाँ देखू';

  @override
  String get onboardingSkip => 'छोड़ू';

  @override
  String get onboardingLanguageTitle => 'अपन भाषा चुनू';

  @override
  String get onboardingLanguageSubtitle =>
      'अहाँ एकरा सेटिंग्स मे कखनहुँ बदलि सकैत छी।';

  @override
  String get onboardingLocationTitle => 'अपन लगक लिस्टिंग खोजू';

  @override
  String get onboardingLocationSubtitle =>
      'केवल ऐप खुलल रहला पर लोकेशन सँ अहाँक आस-पास 5–15 km केर लिस्टिंग देखैत अछि। पृष्ठभूमि मे कखनहुँ ट्रैक नहि होइत अछि।';

  @override
  String get onboardingAllowLocation => 'लोकेशन अनुमति';

  @override
  String get onboardingUseDefaultArea => 'डिफ़ॉल्ट शहर चुनू (Bengaluru)';

  @override
  String get onboardingLocalitySearchHint =>
      'शहर वा क्षेत्र खोजू (जकाँ Bengaluru, Kochi)';

  @override
  String get onboardingLocationDenied =>
      'लोकेशन अनुमति नहि भेटल। नीचाँ अपन शहर चुनू वा डिफ़ॉल्ट क्षेत्रक संग आगाँ बढ़ू।';

  @override
  String get onboardingLocationOpenSettings => 'ऐप सेटिंग्स खोलू';

  @override
  String get onboardingLocationOffline =>
      'ऑफलाइन — केरल केर त्वरित क्षेत्र देखाओल जा रहल अछि';

  @override
  String get onboardingLocationEmpty =>
      'कोनो मेल खाइत क्षेत्र नहि भेटल। \'Bengaluru\', \'Mumbai\' वा \'Kochi\' लिखू।';

  @override
  String get onboardingModesTitle => 'आइ अहाँ की खोजि रहल छी?';

  @override
  String get onboardingModesSubtitle =>
      'अपन होम स्क्रीन व्यक्तिगत बनबै लेल एक वा बेसी श्रेणी चुनू।';

  @override
  String get onboardingAiTitle => 'अपन AI सहायक जोड़ू';

  @override
  String get onboardingAiSubtitle =>
      'MCP केर माध्यम सँ Claude, Gemini, ChatGPT वा Cursor सँ लिस्टिंग खोजू, दामक तुलना करू आ अलर्ट पाबू।';

  @override
  String get onboardingSignInConnectAi => 'साइन इन आ AI जोड़ू';

  @override
  String get onboardingStartExploring => 'खोज शुरू करू';

  @override
  String get authSignInTitle => 'Sell-Ox मे साइन इन करू';

  @override
  String get authSignInSubtitle =>
      'आगाँ बढ़बाक लेल अपन फोन नंबर वा Google सँ सत्यापित करू।';

  @override
  String get authReasonDeals =>
      'अपन नंबर साझा कएने बिना सुरक्षित चैट करबाक लेल साइन इन करू।';

  @override
  String get authReasonSell =>
      'लिस्टिंग पोस्ट करबाक लेल अपन नंबर सत्यापित करू।';

  @override
  String get authReasonDefault =>
      'वस्तु सहेजबाक, चैट करबाक आ ऑफर देबाक लेल साइन इन करू।';

  @override
  String get authMobileNumberLabel => 'मोबाइल नंबर';

  @override
  String get authMobileNumberHint => '10 अंक केर मोबाइल नंबर';

  @override
  String get authMobileNumberInvalid => 'मान्य मोबाइल नंबर दर्ज करू।';

  @override
  String get authSendOtp => '6-अंक OTP पठाउ';

  @override
  String get authSendingOtp => 'कोड पठाओल जा रहल...';

  @override
  String get authOr => 'वा';

  @override
  String get authContinueWithGoogle => 'Google सँ आगाँ बढ़ू';

  @override
  String get authGoogleUnavailable =>
      'ई बिल्ड मे Google साइन-इन कॉन्फ़िगर नहि अछि।';

  @override
  String get authDpdpNotice =>
      'आगाँ बढ़ि कऽ, अहाँ Sell-Ox केर शर्त आ गोपनीयता नीति (DPDP कानून अनुरूप) सँ सहमत छी।';

  @override
  String get authOtpTitle => 'अपन नंबर सत्यापित करू';

  @override
  String authOtpSentTo(String phone) {
    return '$phone पर पठाओल गेल 6-अंक कोड दर्ज करू';
  }

  @override
  String get authOtpVerifyButton => 'सत्यापित करू आ चलू';

  @override
  String get authOtpVerifying => 'सत्यापन भऽ रहल...';

  @override
  String authOtpResendIn(int seconds) {
    return '${seconds}s मे फेर OTP पठाउ';
  }

  @override
  String get authOtpResendButton => 'OTP फेर पठाउ';

  @override
  String authOtpExpiresIn(String time) {
    return 'कोड $time मे समाप्त होएत';
  }

  @override
  String get authOtpExpired => 'OTP समाप्त भऽ गेल। कृपया नव कोड माँगू।';

  @override
  String get authOtpInvalid => 'गलत कोड। कृपया फेर सँ प्रयास करू।';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'गलत कोड। $remaining प्रयास शेष अछि।';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'बहुत बेसी OTP प्रयास। ${seconds}s बाद फेर प्रयास करू वा Google केर उपयोग करू।';
  }

  @override
  String get authUseGoogleInstead => 'एकरा बदला Google साइन-इन करू';

  @override
  String get authNoInternet =>
      'इंटरनेट कनेक्शन नहि अछि। साइन इन करबाक लेल जोड़ू।';

  @override
  String get placeholderComingSoon => 'ई चरण मे जल्दिए आबि रहल अछि।';

  @override
  String get navExploreSemantic => 'खोज नक्सा टैब';

  @override
  String get navBrowseSemantic => 'सूची देखू टैब';

  @override
  String get navSellSemantic => 'लिस्टिंग बनाउ (बेचू)';

  @override
  String get navDealsSemantic => 'सौदा टैब';

  @override
  String get navMeSemantic => 'हम प्रोफ़ाइल टैब';

  @override
  String get actionEdit => 'संपादित करू';

  @override
  String get actionDelete => 'हटाउ';

  @override
  String get actionViewAll => 'सभ देखू';

  @override
  String get actionChat => 'चैट';

  @override
  String get actionMakeOffer => 'ऑफर दिअ';

  @override
  String get actionClear => 'साफ करू';

  @override
  String get actionDone => 'भऽ गेल';

  @override
  String get actionCopy => 'कॉपी करू';

  @override
  String get actionCopied => 'कॉपी भेल';

  @override
  String get actionSignIn => 'साइन इन';

  @override
  String get actionSignOut => 'साइन आउट';

  @override
  String get statusLoading => 'लोड भऽ रहल...';

  @override
  String get statusEmpty => 'एखन देखाबय लेल किछु नहि अछि';

  @override
  String get statusOfflineShort => 'ऑफलाइन';

  @override
  String get statusDraft => 'ड्राफ्ट';

  @override
  String get statusSold => 'बिकि गेल';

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
      zero: 'कोनो अपठित संदेश नहि',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count लंबित मंजूरी',
      one: '1 लंबित मंजूरी',
      zero: 'कोनो लंबित मंजूरी नहि',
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
      zero: 'कोनो फोटो नहि',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI कार्य मंजूरी';

  @override
  String get agentActionsSubtitle =>
      'अहाँक जुड़ल AI सहायक द्वारा मांगल कार्य सभक समीक्षा आ मंजूरी दिअ।';

  @override
  String get assistantTitle => 'Sell-Ox सहायक';

  @override
  String get assistantSubtitle =>
      'लिस्टिंग खोजबाक, दामक तुलना करबाक वा अलर्ट सेट करबाक लेल अंग्रेजी वा मलयालम मे पूछू।';

  @override
  String get searchImageTitle => 'फोटो सँ खोज';

  @override
  String get searchImageSubtitle =>
      'लगक समान लिस्टिंग खोजबाक लेल फोटो खीचू वा चुनू।';

  @override
  String get sellVerifyPhonePrompt =>
      'लिस्टिंग पोस्ट करबा सँ पहिने अपन फोन नंबर सत्यापित करू।';

  @override
  String get offerTitle => 'ऑफर सभ';

  @override
  String get offerSendTitle => 'एकटा ऑफर दिअ';

  @override
  String get offerCounterTitle => 'काउंटर ऑफर';

  @override
  String get offerAmountLabel => 'ऑफर राशि (₹)';

  @override
  String get offerAmountHint => 'अपन ऑफर दाम दर्ज करू';

  @override
  String get offerAmountInvalid => 'मान्य ऑफर राशि दर्ज करू।';

  @override
  String get offerMessageHint => 'विक्रेता लेल वैकल्पिक संदेश';

  @override
  String get offerSubmitButton => 'ऑफर पठाउ';

  @override
  String get offerCounterButton => 'काउंटर';

  @override
  String get offerAcceptButton => 'ऑफर स्वीकार करू';

  @override
  String get offerRejectButton => 'ऑफर अस्वीकार करू';

  @override
  String get offerWithdrawButton => 'ऑफर वापस लिअ';

  @override
  String get offerStatusPending => 'लंबित';

  @override
  String get offerStatusAccepted => 'स्वीकृत';

  @override
  String get offerStatusRejected => 'अस्वीकृत';

  @override
  String get offerStatusCountered => 'काउंटर भेल';

  @override
  String get offerStatusWithdrawn => 'वापस लेल';

  @override
  String get offerStatusExpired => 'समाप्त';

  @override
  String offerExpiresIn(String time) {
    return 'ऑफर $time मे समाप्त होएत';
  }

  @override
  String get offerSentConfirmation => 'विक्रेता केँ ऑफर पठाओल गेल।';

  @override
  String get offerAcceptedConfirmation =>
      'ऑफर स्वीकार भेल। चैट मे सुरक्षित रूप सँ लेनदेन तय करू।';

  @override
  String get offerEmptyState => 'एखन कोनो ऑफर नहि अछि।';

  @override
  String get fairPriceTitle => 'उचित दाम अनुमान';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'सामान्य सीमा: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'बाजार मध्यिका: $median';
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
      other: '$count तुलनीय लिस्टिंग पर आधारित',
      one: '1 तुलनीय लिस्टिंग पर आधारित',
      zero: 'कोनो तुलनीय लिस्टिंग नहि',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'सटीक अनुमानक लेल लग मे पर्याप्त डेटा नहि अछि।';

  @override
  String get fairPriceDisclaimer =>
      'अनुमान लगक हालिया समान लिस्टिंग पर आधारित अछि आ स्थितिक अनुसार बदलि सकैत अछि।';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'बाजार मध्यिका सँ $percent% कम';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'बाजार मध्यिका सँ $percent% बेसी';
  }

  @override
  String get assistantInputHint => 'अंग्रेजी वा मलयालम मे किछु पूछू...';

  @override
  String get assistantSendSemantic => 'सहायक केँ संदेश पठाउ';

  @override
  String get assistantThinking => 'सोचि रहल...';

  @override
  String get assistantClearChat => 'चैट साफ करू';

  @override
  String get assistantError =>
      'सहायक एखन जवाब नहि दऽ सकल। कृपया फेर सँ प्रयास करू।';

  @override
  String get assistantWelcome =>
      'नमस्कार! हम लगक लिस्टिंग खोजि सकैत छी, उचित दाम जाँचि सकैत छी, वा अहाँ लेल अलर्ट सेट कऽ सकैत छी।';

  @override
  String get assistantSuggestionNearby => 'लग मे स्कूटर खोजू';

  @override
  String get assistantSuggestionFairPrice => 'की ई दाम उचित अछि?';

  @override
  String get assistantSuggestionAlert => 'दाम घटला पर अलर्ट दिअ';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count मेल खाइत लिस्टिंग भेटल',
      one: '1 मेल खाइत लिस्टिंग भेटल',
      zero: 'कोनो मेल खाइत लिस्टिंग नहि भेटल',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'मंजूरीक प्रतीक्षा';

  @override
  String get agentActionStatusApproved => 'मंजूर';

  @override
  String get agentActionStatusRejected => 'अस्वीकृत';

  @override
  String get agentActionStatusExpired => 'समाप्त';

  @override
  String get agentActionStatusExecuted => 'पूरा भेल';

  @override
  String get agentActionConfirmApprove => 'की ई AI कार्य मंजूर करू?';

  @override
  String get agentActionConfirmReject => 'की ई AI कार्य अस्वीकार करू?';

  @override
  String get agentActionEmpty =>
      'अहाँक मंजूरीक लेल कोनो AI कार्य प्रतीक्षारत नहि अछि।';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName द्वारा अनुरोधित';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time मे समाप्त होएत';
  }

  @override
  String get agentActionHitlNotice =>
      'जुड़ल AI सहायक सँ आएल लिखबाक कार्य लेल सदा अहाँक व्यक्तिगत मंजूरी जरूरी अछि।';

  @override
  String get boostTitle => 'लिस्टिंग बूस्ट करू';

  @override
  String get boostSubtitle => 'प्रचारित स्थानक संग लगक बेसी खरीदार धरि पहुँचू।';

  @override
  String get boostPlan3Days => '3-दिन बूस्ट';

  @override
  String get boostPlan7Days => '7-दिन बूस्ट';

  @override
  String get boostPlanTop7Days => 'शीर्ष स्थान (7 दिन)';

  @override
  String get boostCheckoutCta => 'भुगतान दिश बढ़ू';

  @override
  String get boostActiveLabel => 'बूस्ट सक्रिय अछि';

  @override
  String boostExpiresOn(String date) {
    return 'बूस्ट $date केँ समाप्त होएत';
  }

  @override
  String get boostFairnessCapNote =>
      'निष्पक्षता सीमा: प्रति पृष्ठ अधिकतम 2 प्रचारित लिस्टिंग।';

  @override
  String get nudgePriceDropTitle => 'दाम कम करबाक सुझाव';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'लगक बेसी खरीदार आकर्षित करबाक लेल अपन दाम घटा कऽ $suggestedPrice करू।';
  }

  @override
  String get nudgePriceDropApply => 'दाम लागू करू';

  @override
  String get nudgePriceDropDismiss => 'हटाउ';

  @override
  String get scamShieldTitle => 'ठगी सुरक्षा चेतावनी';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox पर सुरक्षित रहू। वस्तु देखबा सँ पहिने कखनहुँ अग्रिम भुगतान नहि करू वा OTP साझा नहि करू।';

  @override
  String get scamShieldOffPlatformPayment =>
      'ऐप सँ बाहर वा संदिग्ध लिंक केर माध्यम सँ भुगतान करबाक अनुरोध सँ सावधान रहू।';

  @override
  String get scamShieldOtpWarning =>
      'अपन OTP, UPI PIN वा बैंक विवरण ककरो संग कखनहुँ साझा नहि करू।';

  @override
  String get scamShieldAdvanceWarning =>
      'असत्यापित वस्तु लेल अग्रिम जमा वा कूरियर शुल्क पठेबा सँ बचू।';

  @override
  String get scamShieldReportButton => 'संदिग्ध गतिविधि रिपोर्ट करू';

  @override
  String get scamShieldSafetyTipsButton => 'सुरक्षा टिप्स';

  @override
  String get scamShieldDismissButton => 'बुझि गेलहुँ';

  @override
  String get quietHoursTitle => 'शान्त समय';

  @override
  String get quietHoursSubtitle => 'विराम केर समय गैर-जरूरी सूचना सभ मूक राखू।';

  @override
  String get quietHoursToggleLabel => 'शान्त समय चालू करू';

  @override
  String get quietHoursStartLabel => 'शुरू समय';

  @override
  String get quietHoursEndLabel => 'समाप्ति समय';

  @override
  String quietHoursActiveHint(String time) {
    return '$time धरि सूचना सभ मूक अछि';
  }

  @override
  String get quietHoursSaved => 'शान्त समय अपडेट भेल।';

  @override
  String get lowDataModeTitle => 'कम-डेटा मोड';

  @override
  String get lowDataModeSubtitle => 'धीम कनेक्शन पर मोबाइल डेटा खर्च कम करू।';

  @override
  String get lowDataModeToggleLabel => 'कम-डेटा मोड चालू करू';

  @override
  String get lowDataModeDescription =>
      'कम रिज़ॉल्यूशन फोटो लोड करैत अछि, वीडियो ऑटोप्ले बन्न करैत अछि आ नक्सा टाइल बेसी समय सहेजैत अछि।';

  @override
  String get oauthClientsTitle => 'जुड़ल AI सहायक';

  @override
  String get oauthClientsSubtitle =>
      'अपन Sell-Ox खाता सँ जुड़ल बाहरी ऐप सभक प्रबंधन करू।';

  @override
  String get oauthClientsEmpty => 'एखन कोनो AI सहायक जुड़ल नहि अछि।';

  @override
  String get oauthClientDisconnect => 'डिसकनेक्ट करू';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return 'की $clientName केँ डिसकनेक्ट करू? एकरा तुरंत अहाँक खाता सँ पहुँच समाप्त भऽ जाएत।';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'अन्तिम उपयोग $time';
  }

  @override
  String get oauthScopeWriteBadge => 'लिखबाक पहुँच';

  @override
  String get oauthScopeListingsWrite => 'लिस्टिंग बनाउ आ संपादित करू';

  @override
  String get oauthScopeOffersWrite => 'ऑफर तैयार करू';

  @override
  String get oauthScopeAlertsWrite => 'अलर्ट प्रबंधन करू';

  @override
  String get videoTitle => 'छोट वीडियो';

  @override
  String get videoAddButton => 'छोट वीडियो जोड़ू';

  @override
  String get videoRecordButton => 'वीडियो रिकॉर्ड करू';

  @override
  String get videoPickButton => 'गैलरी सँ चुनू';

  @override
  String videoDurationLimitHint(int seconds) {
    return '${seconds}s धरि छोट वीडियो';
  }

  @override
  String get videoUploading => 'वीडियो अपलोड भऽ रहल...';

  @override
  String get videoProcessing => 'वीडियो प्रोसेस भऽ रहल...';

  @override
  String get videoReady => 'वीडियो तैयार अछि';

  @override
  String get videoRemoveButton => 'वीडियो हटाउ';

  @override
  String get videoPlaySemantic => 'वीडियो चलाउ';

  @override
  String get videoPauseSemantic => 'वीडियो रोकू';

  @override
  String get videoMuteSemantic => 'वीडियो मूक करू';

  @override
  String get videoUnmuteSemantic => 'वीडियो आवाज चालू करू';

  @override
  String videoErrorTooLong(int seconds) {
    return 'वीडियो $seconds सेकंड वा ओहि सँ छोट होयबाक चाही।';
  }

  @override
  String get videoErrorUploadFailed =>
      'वीडियो अपलोड असफल भेल। कृपया फेर सँ प्रयास करू।';

  @override
  String get languagePickerTitle => 'भाषा चुनू';

  @override
  String get languageSearchHint => 'भाषा खोजू';

  @override
  String get languageBetaBadge => 'बेटा';

  @override
  String get languageListingNote =>
      'लिस्टिंग अंग्रेजी मे लिखल अछि। श्रेणी आ लेबल अहाँक भाषा केर अनुसार रहैत अछि।';

  @override
  String get languageComingSoonHeader => 'जल्दिए आबि रहल अछि';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language जल्दिए आबि रहल अछि — एखन $fallback देखाओल जा रहल अछि।';
  }

  @override
  String get agentActionsAppBarTitle => 'एजेंट एक्शन इनबॉक्स';

  @override
  String get agentActionsAll => 'सभ';

  @override
  String get agentActionsPending => 'लंबित';

  @override
  String get agentActionsApproved => 'मंजूर';

  @override
  String get agentActionsRejected => 'अस्वीकृत';

  @override
  String get agentActionsExpired => 'समाप्त';

  @override
  String get agentActionsEmptyState =>
      'अखन मंजूरी लेल कोनो एजेंट कार्य लंबित नहि अछि।';

  @override
  String get agentActionsApprove => 'मंजूर करू';

  @override
  String get agentActionsEditAndApprove => 'संपादित आ मंजूर';

  @override
  String get agentActionsReject => 'अस्वीकार करू';

  @override
  String get agentActionsCancel => 'रद्द करू';

  @override
  String get agentActionsRefresh => 'रिफ्रेश करू';

  @override
  String get agentActionsDismiss => 'हटाउ';

  @override
  String get agentActionsStaleBannerTitle =>
      'कार्यक स्थिति बदलि गेल अछि (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle => 'मंजूरी सँ पहिने देखू आ बदलू';

  @override
  String get agentActionsProposedChanges => 'प्रस्तावित बदलाव';

  @override
  String get agentActionsInvalidAmount => 'सही आ सकारात्मक INR राशि लिखू';

  @override
  String get agentActionsBefore => 'पहिने';

  @override
  String get agentActionsAfter => 'बाद मे';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count लंबित';
  }

  @override
  String get agentActionsCountdownExpired => 'समाप्त';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '${hours}h ${minutes}m बाचल';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '${minutes}m ${seconds}s बाचल';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '${seconds}s बाचल';
  }

  @override
  String get aiConnectAppBarTitle => 'अपन AI जोड़ू (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT या Cursor मे Sell-Ox उपयोग करू';

  @override
  String get aiConnectHeroSubhead =>
      'Technopark नजदीक प्लॉट, बाइक तुलना, आ उचित दाम रियल टाइम मे अपन AI सँ पूछू।';

  @override
  String get aiConnectTryAskingTitle => 'अपन AI सँ पूछि देखू';

  @override
  String get aiConnectCopiedToast => 'क्लिपबोर्ड मे कॉपी भेल';

  @override
  String get aiConnectServerOnline => 'सर्वर ऑनलाइन';

  @override
  String get aiConnectServerOffline => 'सर्वर ऑफलाइन';

  @override
  String get aiConnectCopyUrl => 'URL कॉपी करू';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'आइ $used / $limit कॉल ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'रोज भोर 05:30 AM IST मे रीसेट होइत अछि';

  @override
  String get aiConnectShowOnceTitle => 'ई टोकन एखन कॉपी करू — फेर नहि देखाओत';

  @override
  String get aiConnectShowOnceBody =>
      'अहाँक सुरक्षा लेल, Sell-Ox खाली एकतरफा SHA-256 हैश राखैत अछि।';

  @override
  String get aiConnectCopyToken => 'टोकन कॉपी करू';

  @override
  String get aiConnectDismiss => 'हटाउ';

  @override
  String get aiConnectConfigSnippetsTitle => '1-टैप क्लाइंट कॉन्फ़िग स्निपेट';

  @override
  String get aiConnectCopyConfig => 'कॉन्फ़िग कॉपी';

  @override
  String get aiConnectPatSectionTitle => 'पर्सनल एक्सेस टोकन (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT बनाउ';

  @override
  String get aiConnectNoTokensYet =>
      'एखन कोनो टोकन नहि अछि। अपन AI क्लाइंट जोड़बा लेल रीड-ओनली PAT बनाउ।';

  @override
  String get aiConnectRevoke => 'रद्द करू';

  @override
  String get aiConnectRevokeAllTitle => 'सभ AI एक्सेस रद्द करू';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'हर AI क्लाइंट पर सक्रिय सभ PAT टोकन तुरंत रद्द करू।';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'सभ AI टोकन रद्द करब?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'जुड़ल हर AI क्लाइंटक एक्सेस तुरंत बंद भ जाएत (401 UNAUTHORIZED)।';

  @override
  String get aiConnectCancel => 'रद्द करू';

  @override
  String get aiConnectConfirm => 'पुष्टि करू';

  @override
  String get aiConnectAuditTitle => 'MCP ऑडिट लॉग';

  @override
  String get aiConnectAuditEmpty =>
      'एखन कोनो AI गतिविधि नहि — उपर सँ कॉन्फ़िग कॉपी करू आ AI सँ Sell-Ox बारे मे पूछू!';

  @override
  String get aiConnectLoadMore => 'आरो लोड करू';

  @override
  String get aiConnectCreatePatTitle => 'पर्सनल एक्सेस टोकन बनाउ';

  @override
  String get aiConnectTokenLabel => 'टोकन लेबल';

  @override
  String get aiConnectTokenLabelHint => 'जेना Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'स्कोप (फेज 1 रीड-ओनली)';

  @override
  String get aiConnectPhase2Badge => 'फेज 2';

  @override
  String get aiConnectExpiryLabel => 'वैधता';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days दिन';
  }

  @override
  String get aiConnectAllTools => 'सभ';

  @override
  String get aiConnectNeverUsed => 'कखनहु उपयोग नहि';

  @override
  String get aiConnectRefresh => 'रिफ्रेश';

  @override
  String get aiConnectConnectedOauthTitle => 'जुड़ल OAuth 2.1 क्लाइंट';

  @override
  String get aiConnectScopeListingsReadLabel => 'लिस्टिंग पढ़ू';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'पब्लिक लिस्टिंग खोजू, देखू, तुलना करू आ जांचू।';

  @override
  String get aiConnectScopeMarketReadLabel => 'मार्केट आंकड़ा पढ़ू';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'उचित दाम सीमा, इलाकाक औसत आ दाम ट्रेंड।';

  @override
  String get aiConnectScopeAccountReadLabel => 'हमर खाता पढ़ू';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'अपन सेव कएल आइटम, अलर्ट आ लिस्टिंग सारांश देखू।';

  @override
  String get aiConnectScopeListingsWriteLabel => 'लिस्टिंग लिखू';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'लिस्टिंग ड्राफ्ट, अपडेट, पब्लिश या बिकल चिन्हित करू (HITL मंजूरी)।';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'अलर्ट संभालू';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'सेव खोज आ वॉचलिस्ट आइटम बनाउ या रोकू।';

  @override
  String get aiConnectScopeOffersWriteLabel => 'ऑफर पठाउ';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'अहाँक स्पष्ट मंजूरी बाद ऑफर प्रस्ताव पठाउ।';

  @override
  String get aiConnectStarterPlotsTitle => 'बढ़िया दाम प्लॉट';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam सँ 5 km भीतर ₹60 लाख सँ कमक बढ़िया आवासीय प्लॉट खोजू आ प्रति cent दाम तुलना करू।';

  @override
  String get aiConnectStarterScooterTitle => 'स्कूटर दाम जांच';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram मे ₹55,000 सँ कमक Honda Activa लिस्टिंग तुलना करू आ बढ़िया डील बताउ।';

  @override
  String get aiConnectStarterLaptopTitle => 'नजदीकी लैपटॉप डील';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom या Kowdiar नजदीक ₹45,000 सँ कम आ 16 GB RAM वाला सत्यापित लैपटॉप देखाउ।';

  @override
  String get aiConnectOauthEmpty => 'एखन कोनो OAuth 2.1 क्लाइंट जुड़ल नहि अछि।';

  @override
  String get aiConnectOauthDisconnect => 'अलग करू';

  @override
  String get aiConnectOauthWriteNotice =>
      'राइट स्कोप लेल अहाँक स्पष्ट HITL मंजूरी चाही।';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'सदा पूछू (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'हर राइट टूल कॉल अहाँक जांच लेल पेंडिंग HITL प्रस्ताव बनाबैत अछि।';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'कम जोखिम वाला अनुमति (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING आ ASK_QUESTION अपनहि मंजूर होइत अछि; पैघ बदलाव लेल मंजूरी चाही।';

  @override
  String get aiConnectRuleNeverAllowTitle => 'राइट कहियो नहि (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'एहि MCP क्लाइंट सँ सभ राइट/बदलाव टूल कॉल रोकैत अछि (रीड-ओनली एक्सेस)।';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName लेल MCP मंजूरी नीति';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP मंजूरी नीति';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'चेतावनी (NEVER_ALLOW): $clientName सँ सभ राइट आ बदलाव टूल कॉल बिना HITL प्रस्ताव बनौने तुरंत अस्वीकार भ जाएत।';
  }

  @override
  String get alertsTitle => 'सेव कएल खोज आ अलर्ट';

  @override
  String get alertsSettingsTooltip => 'अलर्ट प्राथमिकता';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit मे सँ $used अलर्ट उपयोग भेल';
  }

  @override
  String get alertsQuotaReached =>
      'अलर्ट सीमा पूरि गेल — कोनो पुरान खोज हटाउ वा अपग्रेड करू';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km दायरा';
  }

  @override
  String get alertsPolygonBadge => 'बनायल इलाका';

  @override
  String alertsNewMatches(int count) {
    return '$count नव';
  }

  @override
  String get alertsPausedLabel => 'रोकल';

  @override
  String get alertsFrequencyInstant => 'तुरंत';

  @override
  String get alertsFrequencyDaily => 'रोजाना';

  @override
  String get alertsFrequencyWeekly => 'साप्ताहिक';

  @override
  String get alertsFrequencyOff => 'बन्द';

  @override
  String get alertsFrequencyUnknown => 'अज्ञात';

  @override
  String get alertsFrequencyInstantDesc => 'मिलान भेटिते तुरंत सूचना देल जायत।';

  @override
  String get alertsFrequencyDailyDesc => 'हर दिन एकटा सारांश सूचना।';

  @override
  String get alertsFrequencyWeeklyDesc => 'हर सप्ताह एकटा सारांश सूचना।';

  @override
  String get alertsFrequencyOffDesc => 'रोकल — कोनो सूचना नहि पठाओल जायत।';

  @override
  String get alertsViewMatches => 'मिलान देखू';

  @override
  String get alertsShowOnMap => 'नक्शा';

  @override
  String get alertsRename => 'नाम बदलू';

  @override
  String get alertsRenameTitle => 'अलर्टक नाम बदलू';

  @override
  String get alertsNameFieldLabel => 'अलर्टक नाम';

  @override
  String get alertsDelete => 'हटाउ';

  @override
  String get alertsDeleteTitle => 'सेव कएल खोज हटाबी?';

  @override
  String get alertsDeleteMessage => 'एहि खोज लेल अलर्ट आब नहि भेटत।';

  @override
  String get alertsSave => 'सेव करू';

  @override
  String get alertsCancel => 'रद्द करू';

  @override
  String get alertsEmptyTitle => 'कोनो सेव कएल खोज अलर्ट नहि';

  @override
  String get alertsEmptySubtitle =>
      'एक्सप्लोर वा ब्राउज़ मे फिल्टर करू आ तुरंत अलर्ट लेल खोज सेव करू पर टैप करू।';

  @override
  String get alertsExploreMap => 'नक्शा देखू';

  @override
  String get alertsLoadError => 'सेव कएल खोज लोड नहि भ सकल';

  @override
  String get alertsUpdateError => 'अलर्ट अपडेट नहि भ सकल';

  @override
  String get alertsRetry => 'फेर सँ कोशिश करू';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'बहुभुज इलाका पूर्वावलोकन ($count कोण)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'इलाका पूर्वावलोकन';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI सहायक';

  @override
  String get assistantComposerHint =>
      'लिस्टिंग, उचित दाम वा ऑफरक बारे मे पुछू...';

  @override
  String get assistantSend => 'भेजू';

  @override
  String get assistantStop => 'रोकू';

  @override
  String get assistantAskAiTitle => 'AI सँ पुछू';

  @override
  String get assistantAskAiSubtitle =>
      'अहाँक सक्रिय मोड, स्थान आ भाषा सँ अवगत अछि।';

  @override
  String get assistantListingContextPrefix => 'लिस्टिंग:';

  @override
  String get assistantClearScope => 'साफ करू';

  @override
  String get assistantApprovalRequired => 'मंजूरी चाही';

  @override
  String get assistantApprove => 'मंजूर करू';

  @override
  String get assistantReject => 'अस्वीकार करू';

  @override
  String get assistantApproved => 'मंजूर भेल';

  @override
  String get assistantRejected => 'अस्वीकार भेल';

  @override
  String get assistantToolRunning => 'चलि रहल अछि...';

  @override
  String get assistantToolDone => 'पूरा भेल';

  @override
  String get assistantToolFailed => 'विफल भेल';

  @override
  String get assistantViewListing => 'देखू';

  @override
  String get assistantRetry => 'फेर सँ कोशिश';

  @override
  String get assistantStreaming => 'सोचि रहल अछि...';

  @override
  String get assistantSendOfferLabel => 'ऑफर भेजू';

  @override
  String get assistantAskSellerLabel => 'विक्रेता सँ पुछू';

  @override
  String get assistantDefaultFairDealsLabel => 'लगमे नीक सौदा';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'अखन हमरा लग बढ़िया दाम वाला लिस्टिंग देखाउ।';

  @override
  String get assistantDefaultCompareLabel => 'शीर्ष विकल्पक तुलना';

  @override
  String get assistantDefaultComparePrompt =>
      'एहि मोड मे दाम आ मूल्यक आधार पर शीर्ष 3 लिस्टिंगक तुलना करू।';

  @override
  String get assistantDefaultDraftOfferLabel => 'ऑफर तैयार करू';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'हमरा पसंद आएल लिस्टिंग लेल एक उचित ऑफर बनाबए मे मदद करू।';

  @override
  String get browseFilters => 'फिल्टर';

  @override
  String get browseSort => 'क्रम';

  @override
  String get browseMapView => 'नक्शा';

  @override
  String get browseResetAll => 'सभ रीसेट करू';

  @override
  String get browseAllCategories => 'सभ';

  @override
  String get browseGridTooltip => 'ग्रिड दृश्य';

  @override
  String get browseListTooltip => 'सूची दृश्य';

  @override
  String get browseEmptyTitle => 'एहि फिल्टर लेल कोनो मिलान नहि';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'अखन $radiusKm km के भीतर कोनो विज्ञापन नहि भेटल।';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'अखन $areaLabel मे कोनो विज्ञापन नहि भेटल।';
  }

  @override
  String get browseAllIndiaLabel => 'संपूर्ण भारत';

  @override
  String get browseWidenRadius => 'इलाका बढ़ाउ';

  @override
  String get browseClearFilters => 'फिल्टर हटाउ';

  @override
  String get browseRetry => 'फेर सँ कोशिश करू';

  @override
  String get browseRetryLoadMore => 'आओर लोड करू';

  @override
  String get browseEndOfFeed => 'अहाँ सभ मिलैत विज्ञापन देखि लेलहुँ';

  @override
  String get browseOfflineBanner =>
      'ऑफलाइन — सेव कएल विज्ञापन देखायल जा रहल अछि';

  @override
  String get browseErrorLoading => 'अखन विज्ञापन लोड नहि भ सकल';

  @override
  String get browseSelectCategoryHint => 'खास फिल्टर लेल एक उप-श्रेणी चुनू';

  @override
  String browseResultsCount(int count) {
    return '$count परिणाम';
  }

  @override
  String get browseSortNewest => 'सभसँ नव';

  @override
  String get browseSortNearest => 'सभसँ नजदीक';

  @override
  String get browseSortPriceAsc => 'दाम: कम सँ बेसी';

  @override
  String get browseSortPriceDesc => 'दाम: बेसी सँ कम';

  @override
  String get browseSortRelevance => 'प्रासंगिकता';

  @override
  String get browseSortBestValue => 'बढ़िया दाम';

  @override
  String get browseSortMostSaved => 'सभसँ बेसी सेव';

  @override
  String get browseSortSubtitleBestValue =>
      'सही दाम, दूरी आ भरोसा के हिसाब सँ संतुलित';

  @override
  String get browseSortSubtitleNewest => 'सभसँ हाल मे पोस्ट कएल पहिने';

  @override
  String get browseSortSubtitleNearest => 'सभसँ नजदीकक विज्ञापन पहिने';

  @override
  String get browseSortSubtitlePriceAsc => 'सभसँ कम दाम पहिने';

  @override
  String get browseSortSubtitlePriceDesc => 'सभसँ बेसी दाम पहिने';

  @override
  String get browseSortSubtitleRelevance => 'सभसँ बढ़िया कीवर्ड मिलान पहिने';

  @override
  String get browseSortSubtitleMostSaved => 'खरीददार द्वारा सभसँ बेसी सेव कएल';

  @override
  String get browseRailRecentlyViewed => 'हाल मे देखल गेल';

  @override
  String get browseRailBecauseYouSaved => 'अहाँ जे सेव कएलहुँ';

  @override
  String get browseReset => 'रीसेट करू';

  @override
  String get browseDistanceAndArea => 'दूरी आ इलाका';

  @override
  String get browseOffAnyArea => 'बन्द (कोनो इलाका)';

  @override
  String get browseListingType => 'विज्ञापनक प्रकार';

  @override
  String get browseListingTypeSale => 'बिक्री';

  @override
  String get browseListingTypeRent => 'भाड़ा';

  @override
  String get browseListingTypeFree => 'मुफ्त';

  @override
  String get browseCondition => 'अवस्था';

  @override
  String get browseByCategory => 'श्रेणी अनुसार देखू';

  @override
  String get browsePickSubCategoryHint => 'आओर खास फिल्टर लेल उप-श्रेणी चुनू';

  @override
  String get browseApplyFilters => 'फिल्टर लागू करू';

  @override
  String get browseDistance => 'दूरी';

  @override
  String compareTitleWithCount(int count) {
    return 'तुलना ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'मापदंड';

  @override
  String get compareDiffOnlyLabel => 'केवल अंतर देखाउ';

  @override
  String get compareCrossModeWarning =>
      'अलग-अलग मोड केर वस्तु सबहक तुलना — साझा दाम, दूरी आ विश्वास मापदंड देखाएल जा रहल अछि।';

  @override
  String get compareMaxFourToast =>
      'एक बेर मे अधिकतम 4 वस्तु केर तुलना कएल जा सकैत अछि';

  @override
  String get compareCrossModeToast => 'अलग मोड सँ वस्तु जोड़ल गेल';

  @override
  String get compareCopyAiPrompt => 'AI प्रॉम्प्ट कॉपी';

  @override
  String get comparePromptCopied => 'Claude / ChatGPT लेल प्रॉम्प्ट कॉपी भेल';

  @override
  String get compareClearTray => 'साफ करू';

  @override
  String get compareEmptyTitle => 'तुलना लेल 2 सँ 4 लिस्टिंग चुनू';

  @override
  String get compareEmptySubtitle =>
      'एतय जोड़बा लेल कोनो लिस्टिंगक तुलना आइकन पर टैप करू।';

  @override
  String get compareBrowseListings => 'लिस्टिंग देखू';

  @override
  String get compareRetry => 'फेर सँ कोशिश';

  @override
  String get compareLoadError => 'तुलना तालिका लोड नहि भ\' सकल';

  @override
  String get compareRowPrice => 'दाम';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'दूरी';

  @override
  String get compareRowCondition => 'स्थिति';

  @override
  String get compareRowLocality => 'इलाका';

  @override
  String get compareRowSeller => 'विक्रेता';

  @override
  String get compareRowVerdict => 'उचित दाम';

  @override
  String get compareBestBadge => 'सर्वोत्तम';

  @override
  String get compareSoldBadge => 'बिकाएल';

  @override
  String get dealsTitle => 'सौदा';

  @override
  String get dealsRoleAll => 'सभ';

  @override
  String get dealsRoleBuying => 'खरीद';

  @override
  String get dealsRoleSelling => 'बिक्री';

  @override
  String get dealsStatusOpen => 'खुलल';

  @override
  String get dealsStatusArchived => 'संग्रहित';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'फ़िल्टर: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count लंबित AI स्वीकृति',
      one: '1 लंबित AI स्वीकृति',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'समीक्षा करू';

  @override
  String get dealsEmptyAllTitle => 'एखन धरि कोनो बातचीत नहि अछि';

  @override
  String get dealsEmptyAllSubtitle =>
      'कीनए या बेचए लेल लगक कोनो लिस्टिंग सँ बातचीत शुरू करू।';

  @override
  String get dealsEmptyBuying => 'एखन धरि खरीद केर कोनो बातचीत नहि';

  @override
  String get dealsEmptySelling => 'एखन धरि बिक्री केर कोनो बातचीत नहि';

  @override
  String get dealsEmptyArchived => 'कोनो संग्रहित बातचीत नहि अछि';

  @override
  String get dealsExploreNearby => 'लग मे देखू';

  @override
  String get dealsArchivedToast => 'बातचीत संग्रहित भेल';

  @override
  String get dealsUndo => 'वापस';

  @override
  String get dealsArchive => 'चैट संग्रहित करू';

  @override
  String get dealsBlockUser => 'यूजर ब्लॉक करू';

  @override
  String get dealsReport => 'रिपोर्ट करू';

  @override
  String get dealsMarkSold => 'बिकल चिह्नित करू';

  @override
  String get dealsBlockedBanner =>
      'अहाँ आब एहि बातचीत मे संदेश नहि पठा सकैत छी।';

  @override
  String get dealsBlockConfirmTitle => 'की ई यूजर केँ ब्लॉक करू?';

  @override
  String get dealsReportSubmitted => 'रिपोर्ट जमा भेल। धन्यवाद।';

  @override
  String get dealsCancel => 'रद्द करू';

  @override
  String get dealsConfirm => 'पक्का करू';

  @override
  String get dealsSubmit => 'जमा करू';

  @override
  String get dealsRetry => 'फेर सँ कोशिश';

  @override
  String get dealsTapToRetry => 'फेर सँ कोशिश लेल दबाउ';

  @override
  String get dealsTypeMessageHint => 'संदेश लिखू...';

  @override
  String get dealsTypingLabel => 'लिखि रहल छथि...';

  @override
  String get dealsPhotoLabel => 'फोटो';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox मे सुरक्षित रूप सँ बातचीत शुरू करू';

  @override
  String get dealsScamWarningDefault =>
      'सुरक्षा चेतावनी: कहियो अग्रिम भुगतान नहि करू आ OTP या भुगतान QR साझा नहि करू।';

  @override
  String get dealsLoadError => 'बातचीत लोड नहि भेल';

  @override
  String get dealsReconnecting => 'लाइव चैट फेर सँ जुड़ि रहल अछि...';

  @override
  String get dealsQuickReplySeller1 => 'हँ, एखनहु उपलब्ध अछि!';

  @override
  String get dealsQuickReplySeller2 => 'अहाँ कखन जाँच करए चाहैत छी?';

  @override
  String get dealsQuickReplySeller3 => 'दाम किछु कम भऽ सकैत अछि';

  @override
  String get dealsQuickReplySeller4 => 'लगक सार्वजनिक जगह पर भेटि सकैत छी';

  @override
  String get dealsQuickReplyBuyer1 => 'की ई एखनहु उपलब्ध अछि?';

  @override
  String get dealsQuickReplyBuyer2 => 'अहाँक सबसँ नीक दाम की अछि?';

  @override
  String get dealsQuickReplyBuyer3 => 'की हमरा लोकनि आइ भेटि सकैत छी?';

  @override
  String get dealsQuickReplyBuyer4 => 'की अहाँ आओर फोटो साझा कऽ सकैत छी?';

  @override
  String get dealsAiApprovals => 'AI स्वीकृति';

  @override
  String get dealsFocusAddedToast => 'मुख्य फोकस सौदा मे राखल गेल';

  @override
  String get dealsFocusRemovedToast => 'मुख्य फोकस सौदा सँ हटाओल गेल';

  @override
  String get dealsOutOfFocusAddedToast => 'कम फोकस सौदा मे राखल गेल';

  @override
  String get dealsOutOfFocusRemovedToast => 'सभ बातचीत मे वापस राखल गेल';

  @override
  String get dealsAllConversations => 'सभ बातचीत';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'मुख्य फोकस सौदा ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'मुख्य फोकस सौदा · एतय पिन करए लेल कोनो चैट पर ☆ दबाउ';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'कम फोकस सौदा ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'मास्क रिले कॉल ब्रिज तैयार अछि ($scheme: relay)';
  }

  @override
  String get dealsOfferAmountLabel => 'प्रस्ताव राशि (INR)';

  @override
  String get dealsOfferNoteLabel => 'बदला या पिकअप नोट (वैकल्पिक)';

  @override
  String get dealsNoSafeMeetSpots =>
      'एहि स्थान लेल एखन धरि कोनो सुरक्षित भेट स्थल नहि भेटल।';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI सँ अहाँक स्थानक लग सुरक्षित भेट स्थल खोजल जा रहल अछि...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'लिस्टिंग क्षेत्रक लग सुझायल: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'अहाँक लग सुझायल: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'भेट संबंधी नोट (वैकल्पिक)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot भेटक प्रस्ताव करू';

  @override
  String get dealsIdVerified => 'ID सत्यापित';

  @override
  String get dealsVerifiedDealer => 'सत्यापित डीलर';

  @override
  String get dealsPhoneVerified => 'फोन सत्यापित';

  @override
  String get dealsMakeOffer => 'प्रस्ताव करू';

  @override
  String get dealsScheduleVisit => 'भेट तय करू';

  @override
  String get dealsStageToggle => 'सौदा चरण';

  @override
  String get dealsIcsCopied => 'कैलेंडर आमंत्रण (.ics) क्लिपबोर्ड पर कॉपी भेल';

  @override
  String get dealsSafetySummaryCopied =>
      'साझा करए लेल सुरक्षा यात्रा सारांश कॉपी भेल';

  @override
  String get dealsOfferAccepted => 'स्वीकृत';

  @override
  String get dealsOfferDeclined => 'अस्वीकृत';

  @override
  String get dealsOfferWithdrawn => 'वापस लेल गेल';

  @override
  String get dealsOfferExpired => 'समय समाप्त';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours घं $minutes मि मे समाप्त';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes मि मे समाप्त';
  }

  @override
  String get dealsScamBannerTitle =>
      'सुरक्षित रहू — कहियो अग्रिम भुगतान नहि करू';

  @override
  String get dealsScamBannerBody =>
      'कहियो UPI अग्रिम नहि पठाउ, पैसा लेल भुगतान QR स्कैन नहि करू, या OTP कोड साझा नहि करू।';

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
    return '$meters m';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km km';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox सुरक्षा यात्रा सारांश\n• वस्तु: $listingTitle\n• भेट किनका सँ: $counterpartyName\n• समय: $formattedIst\n• स्थान: $location$spotTag\n• स्थिति: $status\nसुरक्षा स्मरण: सार्वजनिक/CCTV क्षेत्र मे भेटू। कहियो UPI अग्रिम नहि करू या OTP साझा नहि करू।';
  }

  @override
  String get dealsTimelineInquiry => 'पूछताछ';

  @override
  String get dealsTimelineNegotiating => 'मोलभाव';

  @override
  String get dealsTimelineVisitScheduled => 'भेट तय';

  @override
  String get dealsTimelineAgreed => 'सहमति';

  @override
  String get dealsTimelineCompleted => 'पूर्ण';

  @override
  String get dealsChatOnly => 'मात्र चैट';

  @override
  String get dealsMaskedCall => 'मास्क कॉल';

  @override
  String get dealsCallsDisabledSemantics => 'कॉल बंद अछि — मात्र चैट मोड';

  @override
  String get dealsMaskedCallSemantics => 'गोपनीयता-सुरक्षित मास्क कॉल करू';

  @override
  String get dealsSafetyWarningLabel => 'सुरक्षा चेतावनी';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'सौदा प्रगति चरण: $stage';
  }

  @override
  String get dealsTimelineTitle => 'सौदा समयरेखा';

  @override
  String get dealsCancelled => 'रद्द';

  @override
  String get dealsOfferDraft => 'मसौदा प्रस्ताव';

  @override
  String get dealsOfferYours => 'अहाँक प्रस्ताव';

  @override
  String get dealsOfferReceived => 'प्राप्त प्रस्ताव';

  @override
  String get dealsOfferSend => 'प्रस्ताव पठाउ';

  @override
  String get dealsOfferAccept => 'स्वीकार करू';

  @override
  String get dealsOfferCounter => 'जवाबी प्रस्ताव';

  @override
  String get dealsOfferDecline => 'अस्वीकार';

  @override
  String get dealsOfferWithdraw => 'वापस लिअ';

  @override
  String get dealsVisitConfirmed => 'पुष्ट';

  @override
  String get dealsVisitNoShow => 'नहि अयलाह';

  @override
  String get dealsVisitCompleted => 'पूर्ण';

  @override
  String get dealsVisitRescheduled => 'फेर सँ तय';

  @override
  String get dealsVisitProposed => 'प्रस्तावित';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'चुनल SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'पुष्टि भेलक बाद सटीक पता देखाओल जाएत';

  @override
  String get dealsPrivacyHidden => 'भेट पुष्ट नहि होबए धरि सटीक पता लुकाओल रहत';

  @override
  String get dealsVisitScheduleLabel => 'भेट कार्यक्रम';

  @override
  String get dealsVisitScheduledTitle => 'तय भेट';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'कारण: $reason';
  }

  @override
  String get dealsVisitConfirm => 'भेट पक्का करू';

  @override
  String get dealsVisitReschedule => 'फेर सँ तय करू';

  @override
  String get dealsVisitAddToCalendar => 'कैलेंडर मे जोड़ू (.ics)';

  @override
  String get dealsVisitShareSafety => 'सुरक्षा यात्रा साझा करू';

  @override
  String get exploreListView => 'लिस्ट व्यू';

  @override
  String get exploreSearchThisArea => 'एहि इलाका मे खोजू';

  @override
  String get exploreMoreFilters => 'आरो';

  @override
  String get exploreAllSubCategories => 'सभ';

  @override
  String get exploreMyLocation => 'हमर लोकेशन';

  @override
  String get exploreRadiusTitle => 'खोज दूरी आ इलाका';

  @override
  String get exploreApplyRadius => 'लागू करू';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'संपूर्ण भारत';

  @override
  String get exploreStateScopeLabel => 'राज्य';

  @override
  String get exploreSelectStateHint => 'राज्य चुनू';

  @override
  String get exploreHideBannerTooltip => 'नुकाउ';

  @override
  String get exploreSearchAllIndia => 'संपूर्ण भारत खोजू';

  @override
  String exploreWidenToKm(int km) {
    return '$km km धरि बढ़ाउ';
  }

  @override
  String get exploreOfflineCachedBanner => 'ऑफलाइन — सेव कएल इलाका देखबैत अछि';

  @override
  String get exploreEmptyTitle => 'एहि इलाका मे एखन कोनो लिस्टिंग नहि अछि';

  @override
  String get exploreClearFilters => 'फ़िल्टर हटाउ';

  @override
  String exploreListingsInView(int count) {
    return 'दृश्य मे $count लिस्टिंग';
  }

  @override
  String get exploreExactPlotBoundary => 'प्लॉट केर ठीक सीमा';

  @override
  String get exploreApproximatePrivacyRing => 'अनुमानित लोकेशन';

  @override
  String get exploreRetry => 'फेर सँ कोशिश करू';

  @override
  String get exploreErrorLoadingMap => 'एखन मैप परिणाम अपडेट नहि भ सकल';

  @override
  String get exploreTechnoparkFallbackHint => 'Technopark इलाका देखबैत अछि';

  @override
  String get explorePriceVerdictGood => 'बढ़िया दाम';

  @override
  String get explorePriceVerdictFair => 'उचित दाम';

  @override
  String get explorePriceVerdictHigh => 'बेसी दाम';

  @override
  String get explorePriceVerdictUnknown => 'कोनो अनुमान नहि';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'अपन जगह पर आबबा लेल डिवाइस लोकेशन (GPS) चालू करू।';

  @override
  String get exploreGpsPermissionBlocked =>
      'नजदीकी लिस्टिंग देखबा लेल लोकेशन अनुमति दिअ।';

  @override
  String get exploreGpsAcquireFailed => 'एखन GPS सिग्नल नहि भेट सकल।';

  @override
  String get exploreSettings => 'सेटिंग्स';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'एहि जगह लेल एखन कोनो सुरक्षित भेंट ठाउँ नहि भेटल।';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI सँ अहाँक नजदीक सुरक्षित भेंट ठाउँ खोजि रहल अछि...';

  @override
  String get exploreLassoAreaApplied => 'कस्टम पॉलीगॉन इलाका खोज पर लागू भेल';

  @override
  String get exploreClusterFree => 'फ्री';

  @override
  String get exploreDistance => 'दूरी';

  @override
  String get exploreHeatmap => 'हीटमैप';

  @override
  String get exploreDrawArea => 'इलाका बनाउ';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI सँ पूछू';

  @override
  String get exploreZoomToPlot => 'प्लॉट पर ज़ूम';

  @override
  String get exploreZoomToAd => 'विज्ञापन पर ज़ूम';

  @override
  String get exploreZoomBack => 'पाछाँ ज़ूम';

  @override
  String get exploreZoomInBannerTitle => 'एहि पैघ इलाका मे बहुत विज्ञापन अछि';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount मे सँ $shownCount लिस्टिंग देखाओल जा रहल अछि। सभ विज्ञापन ठीक सँ देखबा लेल ज़ूम इन करू।';
  }

  @override
  String get exploreDismiss => 'हटाउ';

  @override
  String get exploreZoomIn => 'ज़ूम इन';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'सभ देखू ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'दाम हीटमैप';

  @override
  String get exploreHeatmapLow => 'कम';

  @override
  String get exploreHeatmapHigh => 'बेसी';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'गोपनीयता लेल $suppressedCount इलाका नुकाओल ($threshold सँ कम तुलना)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'खाली $threshold+ तुलना वाला सेल देखबैत अछि';
  }

  @override
  String get exploreHeatmapHideOverlay => 'ओवरले नुकाउ';

  @override
  String get exploreHeatmapShowOverlay => 'ओवरले देखाउ';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'इलाका चुनल गेल ($count बिंदु)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'मैप पर इलाका बनाउ ($count बिंदु)';
  }

  @override
  String get exploreLassoUndo => 'पाछाँ करू';

  @override
  String get exploreLassoCloseShape => 'आकृति बंद करू';

  @override
  String get exploreLassoClear => 'साफ करू';

  @override
  String get exploreLassoSaveArea => 'ई इलाका सेव करू';

  @override
  String get exploreSafeMeetSpotSemantics => 'एकटा SafeMeetSpot चुनू';

  @override
  String get exploreSafeMeetSpotHeader => 'अहाँक नजदीकी SafeMeetSpot';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV या सुरक्षा वाला बढ़िया रोशनी केर सार्वजनिक ठाउँ चुनू।';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'एहि फ़िल्टर सँ कोनो SafeMeetSpot नहि मिलल।';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'बंद (मैप इलाका)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox मे लेल गेल';

  @override
  String get listingNegotiable => 'मोलभाव संभव';

  @override
  String get listingOpenToExchange => 'बदला लेल तैयार';

  @override
  String get listingSoldBanner =>
      'ई सामान बिका गेल अछि। नीचाँ एहि जकाँ लिस्टिंग देखू।';

  @override
  String get listingReservedBanner => 'ई लिस्टिंग अखन आरक्षित अछि।';

  @override
  String get listingUnavailableTitle => 'ई लिस्टिंग आब उपलब्ध नहि अछि';

  @override
  String get listingBrowseNearby => 'लगपास खोजू';

  @override
  String get listingRetry => 'फेर प्रयास करू';

  @override
  String get listingApproxLocationCaption =>
      'अनुमानित क्षेत्र — विक्रेताक सुरक्षा लेल सटीक पता नुकाएल अछि';

  @override
  String get listingPlotBoundaryCaption => 'प्लॉट सीमाक रेखा';

  @override
  String get listingSpecificationsTitle => 'विशेषतासभ';

  @override
  String get listingDescriptionTitle => 'विवरण';

  @override
  String get listingSimilarListingsTitle => 'एहि जकाँ लिस्टिंग';

  @override
  String get listingSellerCardTitle => 'विक्रेता';

  @override
  String get listingViewProfile => 'प्रोफाइल देखू';

  @override
  String get listingChatWithSeller => 'विक्रेता सँ चैट करू';

  @override
  String get listingSave => 'सहेजू';

  @override
  String get listingSaved => 'सहेजल';

  @override
  String get listingReport => 'लिस्टिंग रिपोर्ट करू';

  @override
  String get listingReportSubmitted => 'रिपोर्ट जमा भेल। धन्यवाद।';

  @override
  String get listingCancel => 'रद्द करू';

  @override
  String get listingSubmit => 'जमा करू';

  @override
  String get listingDetailsOptional => 'अतिरिक्त विवरण (वैकल्पिक)';

  @override
  String get listingAreaConverterTitle => 'क्षेत्रफल आ इकाई दर';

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
  String get listingGadgetCalloutsTitle => 'मुख्य विशेषताक झलक';

  @override
  String get listingBatteryHealth => 'बैटरी स्थिति';

  @override
  String get listingBillAvailable => 'मूल बिल';

  @override
  String get listingBoxAvailable => 'मूल बॉक्स';

  @override
  String get listingWarrantyLabel => 'वारंटी';

  @override
  String get listingPickupSizeLabel => 'पिकअप आकार';

  @override
  String get listingReasonScam => 'ठगी / धोखाधड़ी';

  @override
  String get listingReasonMisleading => 'भ्रामक विवरण';

  @override
  String get listingReasonOffensive => 'आपत्तिजनक सामग्री';

  @override
  String get listingReasonOther => 'दोसर';

  @override
  String get listingAskQuestionTitle => 'सार्वजनिक प्रश्न पुछू';

  @override
  String get listingAskQuestionHint =>
      'जकाँ, की मूल बिल वा सर्विस इतिहास उपलब्ध अछि?';

  @override
  String get listingPostQuestion => 'प्रश्न पोस्ट करू';

  @override
  String get listingYou => 'अहाँ';

  @override
  String get listingReasonProhibitedItem => 'प्रतिबंधित सामान';

  @override
  String get listingReasonWrongCategory => 'गलत श्रेणी';

  @override
  String get listingReasonDuplicate => 'दोहरा विज्ञापन';

  @override
  String get listingReasonAlreadySold => 'पहिने बिका गेल';

  @override
  String get listingReportSheetSubtitle =>
      'एक कारण चुनू। रिपोर्ट कएल विज्ञापन तुरंत अहाँक फीड सँ नुका जाएत।';

  @override
  String get listingReportSubmitError =>
      'अखन रिपोर्ट जमा नहि भ सकल। कृपया फेर सँ प्रयास करू।';

  @override
  String get listingReportSubmittedTitle => 'रिपोर्ट जमा भेल';

  @override
  String get listingReportSubmittedHiddenBody =>
      'रिपोर्ट जमा भेल — ई विज्ञापन अहाँक फीड सँ नुका देल गेल अछि।';

  @override
  String get listingReportQuarantinedBody =>
      'सुरक्षा समीक्षा लेल ई विज्ञापन अस्थायी रूप सँ रोकल गेल अछि।';

  @override
  String get listingBlockSellerError =>
      'अखन विक्रेता केँ ब्लॉक नहि कएल जा सकल।';

  @override
  String get listingBlockSeller => 'विक्रेता ब्लॉक करू';

  @override
  String get listingDone => 'भ गेल';

  @override
  String get listingSellerBlockedSnackbar =>
      'विक्रेता ब्लॉक कएल गेल। आब अहाँकेँ ओकर विज्ञापन नहि देखाएत।';

  @override
  String get listingFallbackBandExplanation =>
      'लगपासक समान लिस्टिंगक आधार पर अनुमानित।';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'कुल कीमत: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'कुल कीमत: $qty लेल $exactTotal';
  }

  @override
  String get listingAskAi => 'AI सँ पुछू';

  @override
  String listingSellerSoldCount(int count) {
    return '$count बिकल';
  }

  @override
  String get listingPhoneVerified => 'फोन सत्यापित';

  @override
  String get listingEmailVerified => 'ईमेल सत्यापित';

  @override
  String get listingIdVerified => 'ID सत्यापित';

  @override
  String get listingVerifiedDealer => 'सत्यापित डीलर';

  @override
  String get listingVerified => 'सत्यापित';

  @override
  String get listingFairPriceWhy => 'किएक?';

  @override
  String get listingFairPriceWhyTitle => 'ई कीमत कोना अनुमानित भेल';

  @override
  String listingFairPriceComparables(int count) {
    return '$count समान लिस्टिंग';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km दायरा';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'पछिला $days दिन';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'मध्यक: $median';
  }

  @override
  String get listingGotIt => 'बुझि गेलहुँ';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'कीमतक इतिहास ($count)';
  }

  @override
  String get listingPriceEventListed => 'लिस्ट कएल';

  @override
  String get listingPriceEventDropped => 'कीमत घटल';

  @override
  String get listingPriceEventRaised => 'कीमत बढ़ल';

  @override
  String get listingPriceEventRelisted => 'फेर लिस्ट कएल';

  @override
  String get listingPriceEventStatusUpdated => 'स्थिति अद्यतन भेल';

  @override
  String listingQaTitle(int count) {
    return 'सार्वजनिक प्रश्न-उत्तर ($count)';
  }

  @override
  String get listingQaEmpty =>
      'अखन धरि कोनो प्रश्न नहि अछि। विक्रेता सँ सार्वजनिक प्रश्न पुछू।';

  @override
  String get listingQaOwnerBadge => 'मालिक';

  @override
  String get listingQaAskButton => 'प्रश्न पुछू';

  @override
  String get listingInspectedBadge => 'निरीक्षित';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score जाँच पास भेल';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'साझेदार: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'निरीक्षण रिपोर्ट देखू';

  @override
  String get meHubTitle => 'हम';

  @override
  String get meGuestTitle => 'Sell-Ox मे स्वागत अछि';

  @override
  String get meGuestSubtitle =>
      'लिस्टिंग देबय, दाम घटल देखबय आ सुरक्षित गप करबय लेल साइन इन करू।';

  @override
  String get meSignInCta => 'साइन इन / खाता बनाउ';

  @override
  String get meEditProfile => 'संपादन';

  @override
  String get meEditProfileTitle => 'प्रोफाइल संपादन';

  @override
  String get meDisplayNameLabel => 'देखायवला नाम';

  @override
  String get meSave => 'सहेजू';

  @override
  String get meCancel => 'रद्द करू';

  @override
  String get meViewPublicProfile => 'खरीदार जेकाँ देखू';

  @override
  String get mePhoneVerified => 'फोन';

  @override
  String get meEmailVerified => 'ईमेल';

  @override
  String get meIdVerified => 'पहचान सत्यापित';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge =>
      'लिस्टिंग प्रकाशित करय लेल मोबाइल नंबर सत्यापित करू';

  @override
  String get meStatActive => 'सक्रिय';

  @override
  String get meStatSold => 'बिकायल';

  @override
  String get meStatRating => 'रेटिंग';

  @override
  String get meStatAvgReply => 'औसत उत्तर';

  @override
  String get meStatViews => 'देखल गेल';

  @override
  String get meStatChats => 'चैट';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit मे सँ $used सक्रिय लिस्टिंग उपयोग भेल';
  }

  @override
  String get meQuotaFull =>
      'सक्रिय सीमा पूरा भेल — कोनो सामान बिकायल चिह्नित करू वा अपग्रेड करू';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP ऑनलाइन · $pats PATs · आइ $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude वा Gemini जोड़य लेल टैप करू';

  @override
  String mePendingActions(int count) {
    return '$count अनुमोदन बाँकी';
  }

  @override
  String get meTileListings => 'हमर लिस्टिंग';

  @override
  String get meTileReferrals => 'रेफर आ मुफ्त बूस्ट';

  @override
  String get meTileSaved => 'सहेजल';

  @override
  String get meTileAlerts => 'अलर्ट';

  @override
  String get meTileAi => 'अपन AI जोड़ू';

  @override
  String get meTileVerification => 'सत्यापन';

  @override
  String get meTileNotifications => 'सूचना';

  @override
  String get meTileSettings => 'सेटिंग';

  @override
  String get meTileAssistant => 'AI सहायक';

  @override
  String get meTileAgentApprovals => 'एजेंट कार्य अनुमोदन';

  @override
  String get meReferralBannerTitle => 'रेफर करू आ मुफ्त विज्ञापन बूस्ट खोलू';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'मासिक सीमा: $monthlyLimit विज्ञापन (+5 प्रति मित्र) · $boostCredits मुफ्त 5-दिन बूस्ट';
  }

  @override
  String get meMyListingsTitle => 'हमर लिस्टिंग';

  @override
  String get meNewListing => 'नव लिस्टिंग';

  @override
  String get meRetry => 'फेर सँ कोशिश करू';

  @override
  String get meLoadError => 'लिस्टिंग लोड नहि भ सकल';

  @override
  String get meActionFailed => 'कार्य असफल भेल। कृपया फेर सँ कोशिश करू।';

  @override
  String get meStatusActive => 'सक्रिय';

  @override
  String get meStatusDraft => 'ड्राफ्ट';

  @override
  String get meStatusPendingReview => 'समीक्षा बाँकी';

  @override
  String get meStatusPaused => 'रोकल';

  @override
  String get meStatusReserved => 'आरक्षित';

  @override
  String get meStatusSold => 'बिकायल';

  @override
  String get meStatusExpired => 'समाप्त';

  @override
  String get meStatusRemoved => 'हटाएल गेल';

  @override
  String get meStatusRejected => 'अस्वीकृत';

  @override
  String get meStatusUnknown => 'अज्ञात';

  @override
  String get meEmptyActive => 'एखन कोनो सक्रिय लिस्टिंग नहि अछि';

  @override
  String get meEmptyDraft => 'कोनो ड्राफ्ट सहेजल नहि अछि';

  @override
  String get meEmptyPendingReview => 'समीक्षा मे किछु नहि अछि';

  @override
  String get meEmptyPaused => 'कोनो रोकल लिस्टिंग नहि अछि';

  @override
  String get meEmptyReserved => 'कोनो आरक्षित लिस्टिंग नहि अछि';

  @override
  String get meEmptySold => 'बिकायल चिह्नित सामान एतय देखाय देत';

  @override
  String get meEmptyExpired => 'कोनो समाप्त लिस्टिंग नहि अछि';

  @override
  String get meEmptyDefault => 'कोनो लिस्टिंग नहि भेटल';

  @override
  String meExpiresInDays(int days) {
    return '$days दिन मे समाप्त';
  }

  @override
  String get meActionEdit => 'संपादन';

  @override
  String get meActionPublish => 'प्रकाशित करू';

  @override
  String get meActionPause => 'रोकू';

  @override
  String get meActionResume => 'फेर शुरू करू';

  @override
  String get meActionReserve => 'आरक्षित करू';

  @override
  String get meActionMarkSold => 'बिकायल चिह्नित';

  @override
  String get meActionRenew => 'नवीनीकरण करू';

  @override
  String get meActionRelist => 'फेर सँ सूची करू';

  @override
  String get meActionReleaseReservation => 'आरक्षण छोड़ू';

  @override
  String get meActionDuplicate => 'प्रतिलिपि बनाउ';

  @override
  String get meActionDelete => 'मेटाउ';

  @override
  String get meActionBoost => 'बूस्ट';

  @override
  String get meMarkSoldTitle => 'लिस्टिंग बिकायल चिह्नित करू';

  @override
  String get meSoldOutsideOption => 'Sell-Ox सँ बाहर बिकायल';

  @override
  String get meSoldPriceLabel => 'बिक्री दाम (₹, वैकल्पिक)';

  @override
  String get meConfirmMarkSold => 'बिकायल पक्का करू';

  @override
  String get meDeleteTitle => 'ई लिस्टिंग मेटाउ?';

  @override
  String get meDeleteMessage => 'ई लिस्टिंग खोज आ नक्शा सँ हटा देल जाएत।';

  @override
  String get meBatchDraftsButton => 'बैच ड्राफ्ट';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title लेल $days-दिनक मुफ्त रेफरल बूस्ट सक्रिय भेल!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'भुगतान वाला बूस्ट चेकआउट जल्द आबि रहल अछि — मुफ्त बूस्ट लेल मित्र केँ आमंत्रित करू।';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count डीलर ड्राफ्ट बनल';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'रेफरल कोड $code कॉपी भेल!';
  }

  @override
  String get meReferralCodeInvalid => 'सही रेफरल कोड डालू (जँका SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'रेफरल कोड सफलतापूर्वक लागू भेल!';

  @override
  String get meReferralCodeApplyError => 'रेफरल कोड लागू नहि भ सकल।';

  @override
  String get meReferralLoadError => 'रेफरल पुरस्कार लोड नहि भ सकल';

  @override
  String get meReferralMilestonesTitle => '3-चरण पुरस्कार माइलस्टोन';

  @override
  String get meReferralRecentTitle => 'हालक रेफरल';

  @override
  String get meReferralHeroTitle => 'मित्र केँ आमंत्रित करू आ मुफ्त बूस्ट पाबू';

  @override
  String get meReferralHeroSubtitle =>
      'जखन अहाँक मित्र Sell-Ox सँ जुड़ि फोन सत्यापित करैत छथि, अहाँ केँ प्रति मित्र +5 विज्ञापन/माह (255 तक) आ हर 3सर मित्र पर 3 मुफ्त 5-दिनक बूस्ट भेटैत अछि!';

  @override
  String get meReferralYourCodeLabel => 'अहाँक रेफरल कोड';

  @override
  String get meReferralCopyCode => 'कोड कॉपी करू';

  @override
  String get meReferralShareInviteLink => 'आमंत्रण लिंक साझा करू';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp सँ साझा करू';

  @override
  String get meReferralLiveRewardsTitle => 'अहाँक लाइव पुरस्कार';

  @override
  String get meReferralMonthlyAdLimitLabel => 'मासिक विज्ञापन सीमा';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / माह';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '+$bonus/माह बोनस $expiry तक सक्रिय';
  }

  @override
  String get meReferralBaseLimitSubtitle => '5 विज्ञापन / माह + 5 प्रति मित्र';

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
    return 'कुल $total अनलॉक मे सँ';
  }

  @override
  String get meReferralVerifiedLabel => 'सत्यापित रेफरल';

  @override
  String meReferralJoinedCount(int count) {
    return '$count जुड़ल';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count फोन सत्यापन बाँकी';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'फोन-सत्यापित मित्र';

  @override
  String get meReferralClaimTitle => 'मित्रक रेफरल कोड लगाउ';

  @override
  String get meReferralClaimSubtitle =>
      'अपन मित्रक देल SX-XXXXXX आमंत्रण कोड डालू।';

  @override
  String get meReferralCodeFieldLabel => 'रेफरल कोड';

  @override
  String get meReferralApplyCode => 'कोड लागू करू';

  @override
  String meReferralReferredWith(String code) {
    return 'रेफरल कोड सँ जुड़ल: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'अनलॉक ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'प्रगति मे ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'बंद';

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
  String get meReferralStatusPendingPhone => 'फोन बाँकी';

  @override
  String get meBoostPlan3d => '3-दिन बूस्ट';

  @override
  String get meBoostPlan7d => '7-दिन बूस्ट';

  @override
  String get meBoostPlanTop7d => 'शीर्ष स्थान (7 दिन)';

  @override
  String get meComingSoon => 'जल्द आबि रहल अछि';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'प्रचारित लिस्टिंग प्रति पेज <= $maxPerPage तक सीमित अछि।';
  }

  @override
  String get mePromoted => 'प्रचारित';

  @override
  String get meBoostListing => 'लिस्टिंग बूस्ट करू';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'भुगतान बूस्ट चेकआउट · जल्द आबि रहल अछि';

  @override
  String mePriceDropTitle(String amount) {
    return 'बेसी खरीदार तक पहुँचय लेल दाम $amount घटाउ';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'सुझावल दाम: $suggested • $watchers देखयवला केँ सूचना देत।';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'सुझावल दाम: $suggested';
  }

  @override
  String get mePriceDropApply => 'दाम घटाउ';

  @override
  String get mePriceDropDismiss => 'हटाउ';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-दिन मुफ्त रेफरल बूस्ट';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'मित्र केँ रेफर कए 5 मुफ्त 5-दिनक विज्ञापन बूस्ट खोलू!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'मुफ्त · 1 बूस्ट क्रेडिट उपयोग · $available बाँकी';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'अहाँक विज्ञापन केँ पूरा $days दिन तक ब्राउज़ आ खोज मे सुनहरा प्रचारित बैज आ शीर्ष स्थान भेटत।';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-दिन मुफ्त बूस्ट सक्रिय करू';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'शीर्ष स्थानीय दृश्यता संग 5 मुफ्त 5-दिनक प्रचारित बूस्ट खोलय लेल 3 सत्यापित मित्र केँ रेफर करू।';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 मित्र रेफर भेल';
  }

  @override
  String get meReferralBoostShareNow => 'आमंत्रण लिंक एखन साझा करू';

  @override
  String get meReferralBoostViewMilestones => 'रेफरल माइलस्टोन देखू';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'भुगतान बूस्ट योजना (3-दिन / 7-दिन / शीर्ष स्थान)';

  @override
  String get meBatchQueueSemantics => 'डीलर बैच ड्राफ्ट समीक्षा कतार';

  @override
  String get meBatchQueueTitle => 'बैच ड्राफ्ट कतार';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'बैच आयात प्रति जमा <= $max ड्राफ्ट तक सीमित अछि ($total लोड भेल)। आगू बढ़य लेल $excess हटाउ।';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count चुनल गेल';
  }

  @override
  String get meBatchQueueClearSelection => 'चयन साफ करू';

  @override
  String get meBatchQueueSelectAll => 'सभ मान्य चुनू';

  @override
  String meBatchQueueMore(int count) {
    return 'कतार मे +$count आर ड्राफ्ट';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count ड्राफ्ट बनाउ';
  }

  @override
  String get meFunnelWindow7d => '7 दिन';

  @override
  String get meFunnelWindow30d => '30 दिन';

  @override
  String get meFunnelWindow90d => '90 दिन';

  @override
  String get meFunnelStageViews => 'देखल गेल';

  @override
  String get meFunnelStageSaves => 'सहेजल';

  @override
  String get meFunnelStageChats => 'चैट';

  @override
  String get meFunnelStageOffers => 'ऑफर';

  @override
  String get meFunnelStageDeals => 'सौदा';

  @override
  String get meFunnelSemantics => 'विक्रेता फनल विश्लेषण';

  @override
  String get meFunnelTitle => 'विक्रेता फनल';

  @override
  String get notifTitle => 'सूचनासभ';

  @override
  String get notifMarkAllRead => 'सभ पढ़ल चिन्हित करू';

  @override
  String get notifFilterAll => 'सभ';

  @override
  String get notifFilterUnread => 'केवल अपठित';

  @override
  String get notifEmptyTitle => 'अहाँ सभ किछु देख चुकल छी!';

  @override
  String get notifEmptySubtitle => 'सहेजल खोज, ऑफर आ चैट लेल अलर्ट एतय देखाएत।';

  @override
  String get notifLoadError => 'सूचनासभ रिफ्रेश नहि भ सकल';

  @override
  String get notifMarkAllError => 'सूचनासभ पढ़ल चिन्हित नहि भ सकल';

  @override
  String get notifRetry => 'फेर प्रयास करू';

  @override
  String get notifActionOpenChat => 'चैट खोलू';

  @override
  String get notifActionViewOffer => 'ऑफर देखू';

  @override
  String get notifActionViewVisit => 'विजिट देखू';

  @override
  String get notifActionReviewAction => 'कार्रवाई देखू';

  @override
  String get notifActionViewListing => 'लिस्टिंग देखू';

  @override
  String get notifActionViewAlerts => 'अलर्ट देखू';

  @override
  String get notifActionViewReview => 'समीक्षा देखू';

  @override
  String get notifActionSecuritySettings => 'सुरक्षा सेटिंग्स';

  @override
  String get notifActionViewDetails => 'विवरण देखू';

  @override
  String savedTitle(int count) {
    return 'सहेजल ($count)';
  }

  @override
  String get savedCompareToggle => 'तुलना';

  @override
  String get savedAlertsTooltip => 'अलर्ट';

  @override
  String get savedToggleLayoutTooltip => 'लेआउट बदलू';

  @override
  String get savedCompareBanner => 'तुलना लेल 2–4 लिस्टिंग चुनू';

  @override
  String savedCompareCta(int count) {
    return 'तुलना ($count)';
  }

  @override
  String get savedCompareMaxToast => 'अधिकतम 4 लिस्टिंग केर तुलना भ\' सकैत अछि';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'सहेजबाक बाद -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'पहिने $formatted';
  }

  @override
  String get savedStatusSold => 'बिकाएल';

  @override
  String get savedStatusExpired => 'समाप्त';

  @override
  String get savedStatusRemoved => 'हटाएल गेल';

  @override
  String get savedFindSimilar => 'एकहि सन खोजू';

  @override
  String get savedRemove => 'हटाउ';

  @override
  String get savedRemovedToast => 'सहेजल सूची सँ हटाएल गेल';

  @override
  String get savedUndo => 'फेर आनि दिअ';

  @override
  String get savedUnwatchError => 'सहेजल वस्तु अपडेट नहि भ\' सकल';

  @override
  String get savedEmptyTitle => 'अखन कोनो वस्तु सहेजल नहि अछि';

  @override
  String get savedEmptySubtitle =>
      'दाम घटब देखबा लेल कोनो लिस्टिंगक दिल आइकन पर टैप करू।';

  @override
  String get savedExploreNearby => 'लगमे खोजू';

  @override
  String get savedLoadError => 'सहेजल वस्तु लोड नहि भ\' सकल';

  @override
  String get savedRetry => 'फेर सँ कोशिश';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'दाम $amount ($pct%) घटल, पहिने $original छल';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'मनपसंद क्षेत्र ($count बिंदु)';
  }

  @override
  String get savedCustomArea => 'मनपसंद क्षेत्र';

  @override
  String get searchHint => 'कोशिश करू \"बेंगलुरु मे 45k सँ कम iPhone 14\"';

  @override
  String get searchRecentSearches => 'हालक खोज';

  @override
  String get searchClearAll => 'सभ साफ करू';

  @override
  String get searchNearbyLocalities => 'आसपासक इलाका';

  @override
  String get searchTryExamples => 'मंगलिश आ मलयालम मे कोशिश करू';

  @override
  String get searchViewOnMap => 'नक्शा पर देखू';

  @override
  String get searchOpenInBrowse => 'ब्राउज़ मे खोलू';

  @override
  String get searchParsedFiltersLabel => 'बुझल गेल फिल्टर';

  @override
  String get searchParseFallbackNotice =>
      'स्मार्ट पार्स उपलब्ध नहि — कीवर्ड मिलान देखायल जा रहल अछि';

  @override
  String get searchEditPriceTitle => 'अधिकतम दाम बदलू';

  @override
  String get searchApply => 'लागू करू';

  @override
  String get searchRemoveLimit => 'सीमा हटाउ';

  @override
  String get searchCancel => 'रद्द करू';

  @override
  String get searchNoResultsTitle => 'कोनो मिलैत विज्ञापन नहि भेटल';

  @override
  String get searchNoResultsSubtitle =>
      'कोनो फिल्टर हटाउ वा अपन खोज शब्द आओर व्यापक करू।';

  @override
  String get searchErrorLoading => 'खोज परिणाम लोड नहि भ सकल';

  @override
  String get searchRetry => 'फेर सँ कोशिश करू';

  @override
  String searchResultsCount(int count) {
    return '$count परिणाम';
  }

  @override
  String get searchAreaSuggestion1 => 'बेंगलुरु';

  @override
  String get searchAreaSuggestion2 => 'मुंबई';

  @override
  String get searchAreaSuggestion3 => 'दिल्ली एनसीआर';

  @override
  String get searchAreaSuggestion4 => 'हैदराबाद';

  @override
  String get searchAreaSuggestion5 => 'कोच्चि';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'आवाज़ सँ खोज ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'कीबोर्ड माइक सँ बोलू वा झटपट वाक्य पर टैप करू...';

  @override
  String get searchVoiceSample1 => 'बेंगलुरु मे 60k सँ कम Activa';

  @override
  String get searchVoiceSample2 => 'मुंबई मे 45k सँ कम iPhone 14';

  @override
  String get searchVoiceSample3 => 'कोच्चि मे भाड़ा लेल 2 BHK';

  @override
  String get searchActionLabel => 'खोजू';

  @override
  String get searchPhotoSearchChip => 'फोटो सँ खोज';

  @override
  String get searchVisualAppBarTitle => 'फोटो सँ खोज';

  @override
  String get searchVisualOfflineBanner =>
      'फोटो खोज सेवा उपलब्ध नहि — ऑनलाइन भेला पर फेर कोशिश करू।';

  @override
  String get searchVisualTakePhoto => 'फोटो खीचू';

  @override
  String get searchVisualFromGallery => 'गैलरी सँ';

  @override
  String get searchVisualTrySamples => 'नमूना फोटो खोज देखू';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'फोटो मिलान ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% मिलान';
  }

  @override
  String get searchVisualEmptyTitle => 'आसपास कोनो मिलैत विज्ञापन नहि भेटल';

  @override
  String get searchVisualEmptySubtitle =>
      'दोसर कोण सँ फोटो लेब वा आसपासक सभ श्रेणी देखू।';

  @override
  String get searchVisualBrowseNearby => 'आसपास देखू';

  @override
  String get searchPhotoCardTitle => 'फोटो सँ खोजू';

  @override
  String get searchPhotoIdleSubtitle =>
      'आसपास एहि जकाँ सामान खोजबा लेल फोटो चुनू';

  @override
  String get searchPhotoPickingSubtitle => 'फोटो पिकर खुलि रहल अछि...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'फोटो जाँचल जा रहल अछि...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'भेटल श्रेणी: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'फोटो मिलान लेल तैयार अछि';

  @override
  String get searchPhotoErrorSubtitle =>
      'फोटो जाँच नहि भ सकल। कृपया फेर सँ कोशिश करू।';

  @override
  String get searchPhotoClearTooltip => 'फोटो हटाउ';

  @override
  String get searchPhotoChooseButton => 'फोटो चुनू';

  @override
  String get searchVoiceListening => 'सुनि रहल छी...';

  @override
  String get searchVoiceSwitchLanguage => 'आवाज़ भाषा बदलू';

  @override
  String get sellTitle => 'सामान बेचू';

  @override
  String sellEditTitle(String code) {
    return '$code संपादित करू';
  }

  @override
  String get sellStepPhotos => 'फोटो';

  @override
  String get sellStepSpecs => 'विवरण';

  @override
  String get sellStepLocation => 'स्थान';

  @override
  String get sellStepPrice => 'दाम';

  @override
  String get sellStepReview => 'समीक्षा';

  @override
  String get sellPhoneGateTitle => 'पहिने अपन फोन सत्यापित करू';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox केँ सुरक्षित रखबाक लेल लिस्टिंग बनाबय सँ पहिने फोन OTP सत्यापन जरूरी अछि।';

  @override
  String get sellVerifyNow => 'एखने फोन सत्यापित करू';

  @override
  String get sellPickModeTitle => 'श्रेणी मोड चुनू';

  @override
  String get sellPickCategoryTitle => 'श्रेणी चुनू';

  @override
  String get sellAddFromCamera => 'कैमरा';

  @override
  String get sellAddFromGallery => 'गैलरी';

  @override
  String get sellCoverBadge => 'कवर';

  @override
  String get sellInAppBadge => 'ऐप मे';

  @override
  String get sellProcessingBadge => 'प्रक्रिया मे...';

  @override
  String get sellFailedBadge => 'विफल';

  @override
  String get sellWaitingForCategory => 'श्रेणी चुनलाक बाद अपलोड होयत';

  @override
  String get sellWaitingToUpload => 'अपलोडक प्रतीक्षा मे';

  @override
  String get sellRetryUpload => 'फेर अपलोड करू';

  @override
  String get sellPhotosInProgress =>
      'अहाँक फोटो एखन तैयार कएल जा रहल अछि। तैयार भेलाक बाद प्रकाशित कऽ सकैत छी।';

  @override
  String get sellPhotoHint =>
      'कम सँ कम 1 फोटो जोड़ू (अधिकतम 15)। कवर फोटो बदलब लेल टाइल खींचू।';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'सक्रिय लिस्टिंगक अंतिम फोटो हटाएल नहि जा सकैत अछि।';

  @override
  String get sellListingTypeLabel => 'लिस्टिंग प्रकार';

  @override
  String get sellTypeSale => 'बिक्री';

  @override
  String get sellTypeRent => 'भाड़ा';

  @override
  String get sellTypeGiveaway => 'मुफ्त दान';

  @override
  String get sellConditionLabel => 'स्थिति';

  @override
  String get sellTitleLabel => 'शीर्षक *';

  @override
  String get sellTitleHint => 'जेना Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'विवरण';

  @override
  String get sellDescriptionHint => 'मुख्य जानकारी, पुरानपन आ कोनो खराबी लिखू।';

  @override
  String get sellLocalitySearchHint => 'भारत भरि मे इलाका खोजू';

  @override
  String get sellUseGps => 'GPS उपयोग करू';

  @override
  String get sellOutsideServiceArea =>
      'कृपया भारत केर भीतर कोनो मान्य स्थान चुनू। अहाँ एकरा ड्राफ्टक रूप मे सहेजि सकैत छी।';

  @override
  String get sellPrivacyLabel => 'स्थान गोपनीयता';

  @override
  String get sellPrecisionApproximate => 'अनुमानित (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'अनुशंसित। सही पिन केँ 250–600m दूर देखाबैत अछि आ प्लॉट सीमा नुका दैत अछि।';

  @override
  String get sellPrecisionExact => 'सटीक स्थान';

  @override
  String get sellPrecisionExactWarning =>
      'चेतावनी: अहाँक सटीक पिन आ प्लॉट सीमा सार्वजनिक रूप सँ देखायल जायत।';

  @override
  String get sellBoundaryTitle => 'प्लॉट सीमा आरेख';

  @override
  String get sellBoundaryHint =>
      'प्लॉट केर सीमा बनेबाक लेल नक्शा पर कोन सब पर टैप करू (कम सँ कम 3 बिंदु)।';

  @override
  String get sellBoundarySelfIntersectError =>
      'सीमा रेखा एक-दोसर केँ नहि काटि सकैत अछि।';

  @override
  String get sellBoundaryApproxWarning =>
      'जँ स्थान सटीकता \'सटीक\' नहि अछि तँ प्लॉट सीमा सार्वजनिक रूप सँ नुकाएल रहत।';

  @override
  String get sellUndo => 'पूर्ववत करू';

  @override
  String get sellClear => 'साफ करू';

  @override
  String get sellApplyArea => 'लिस्टिंग मे क्षेत्रफल लागू करू';

  @override
  String get sellPriceLabel => 'दाम (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'सामानक दाम (₹ INR)';

  @override
  String get sellItemPriceHelper => 'सामानक पूरा दाम';

  @override
  String get sellMonthlyRentLabel => 'मासिक भाड़ा (₹ / माह)';

  @override
  String get sellTotalPlotPriceLabel => 'कुल प्लॉट दाम (₹)';

  @override
  String get sellTotalLotPriceLabel => 'कुल लॉट दाम (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'कुल संपत्ति दाम (₹)';

  @override
  String get sellTotalPriceSegment => 'कुल दाम';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'प्रति $unitTitle दाम (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'प्लॉट क्षेत्रफल';

  @override
  String get sellLotQuantityInlineLabel => 'लॉट मात्रा';

  @override
  String get sellUnitInlineLabel => 'इकाई';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'आलेखित प्लॉट क्षेत्रफल लागू करू ($centsText cents)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'कुल लिस्टिंग दामक गणना लेल ऊपर $unitPlural मे प्लॉट क्षेत्रफल दर्ज करू।';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'कुल लिस्टिंग दामक गणना लेल ऊपर लॉट मात्रा (2+) दर्ज करू।';

  @override
  String get sellPerUnitRateHeading => 'प्रति-इकाई दर';

  @override
  String get sellTotalListingPriceHeading => 'कुल दाम';

  @override
  String get sellFreeGiveawayNote =>
      'मुफ्त दान लिस्टिंग ₹0 (मुफ्त) पर लॉक अछि।';

  @override
  String get sellMissingZeroWarning =>
      'ई दाम समान लिस्टिंग सँ बहुत कम लगैत अछि। कि एक शून्य छुटि गेल?';

  @override
  String get sellNegotiableLabel => 'दाम पर बात संभव';

  @override
  String get sellExchangeLabel => 'अदला-बदली लेल तैयार';

  @override
  String get sellReviewTitle => 'प्रकाशित करबाक लेल तैयार?';

  @override
  String get sellCheckPhotos => 'कम सँ कम 1 तैयार फोटो';

  @override
  String get sellCheckCategory => 'श्रेणी चुनल गेल';

  @override
  String get sellCheckTitle => 'शीर्षक (5+ अक्षर)';

  @override
  String get sellCheckPrice => 'मान्य पूर्णांक INR दाम';

  @override
  String get sellCheckArea => 'मान्य स्थान पिन';

  @override
  String get sellCheckBoundary => 'मान्य सीमा बहुभुज';

  @override
  String get sellOfflineSavedHint =>
      'ड्राफ्ट स्थानीय रूप सँ सहेजल गेल — ऑनलाइन भेला पर सिंक होयत।';

  @override
  String get sellConnectToPublish => 'प्रकाशित करबाक लेल इंटरनेट सँ जुड़ू';

  @override
  String get sellBack => 'पाछाँ';

  @override
  String get sellNext => 'आगाँ';

  @override
  String get sellSaveDraft => 'ड्राफ्ट सहेजू';

  @override
  String get sellPublish => 'लिस्टिंग प्रकाशित करू';

  @override
  String get sellSaveChanges => 'बदलाव सहेजू';

  @override
  String get sellDiscardDraft => 'ड्राफ्ट हटाउ';

  @override
  String get sellSaveAndExit => 'ड्राफ्ट सहेजि बाहर जाउ';

  @override
  String get sellExitConfirmTitle => 'बहरि सँ पहिने अपन ड्राफ्ट सहेजब?';

  @override
  String get sellPublishedTitle => 'लिस्टिंग लाइव अछि!';

  @override
  String get sellPendingReviewTitle => 'लिस्टिंग समीक्षा लेल पठाएल गेल';

  @override
  String get sellDone => 'भेल';

  @override
  String get sellVideoErrAlreadyAttached =>
      'प्रति लिस्टिंग केवल 1 छोट वीडियो जोड़ल जा सकैत अछि।';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'असमर्थित प्रारूप। MP4, MOV वा WebM उपयोग करू।';

  @override
  String get sellVideoErrUnsupportedMime =>
      'असमर्थित MIME प्रकार। MP4, MOV वा WebM उपयोग करू।';

  @override
  String get sellVideoErrInvalidDuration =>
      'वीडियो अवधि 0 सेकंड सँ बेसी होयबाक चाही।';

  @override
  String get sellVideoErrTooLong =>
      'वीडियो 30 सेकंड वा कमक होयबाक चाही। पैघ वीडियो लेल YouTube लिंक दियौ।';

  @override
  String get sellVideoErrInvalidSize => 'वीडियो फाइल खाली लगैत अछि।';

  @override
  String get sellVideoErrRawTooLarge =>
      'मूल वीडियो 200 MB वा कमक होयबाक चाही। पैघ वीडियो लेल YouTube लिंक उपयोग करू।';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'संपीड़ित वीडियो एखनो 50 MB सँ बेसी अछि। कृपया छोट करू वा YouTube लिंक दियौ।';

  @override
  String get sellVideoErrPickerUnavailable =>
      'एहि उपकरण पर वीडियो पिकर उपलब्ध नहि अछि।';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'सुनि रहल अछि... रोकबाक लेल टैप करू';

  @override
  String get sellVoiceDictate => 'बोलि कऽ विवरण लिखू';

  @override
  String get sellHintNoPhotosTitle => 'कम सँ कम 1 फोटो जोड़ू';

  @override
  String get sellHintNoPhotosBody =>
      'प्रकाशित करबा सँ पहिने लिस्टिंग मे साफ कवर फोटो चाही।';

  @override
  String get sellHintFewPhotosTitle => 'शीघ्र उत्तर लेल आओर कोण सँ फोटो जोड़ू';

  @override
  String get sellHintFewPhotosBody =>
      '3+ फोटो वाला लिस्टिंग मे सामान्यतः बेसी खरीदार चैट आबैत अछि।';

  @override
  String get sellHintShortDescTitle => 'अपन विवरण आओर विस्तार सँ लिखू';

  @override
  String get sellHintShortDescBody =>
      'पुरानपन, स्थिति आ शामिल सामान लिखू वा आवाज इनपुट उपयोग करू।';

  @override
  String get sellHintPriceMissingZeroTitle => 'दाम असामान्य रूप सँ कम लगैत अछि';

  @override
  String get sellHintPriceMissingZeroBody =>
      'समान स्थानीय लिस्टिंग सँ तुलना कऽ जाँच करू कि कोनो शून्य तँ नहि छुटल।';

  @override
  String get sellHintPriceAboveMarketTitle => 'सामान्य स्थानीय दाम सँ बेसी';

  @override
  String get sellHintPriceAboveMarketBody =>
      'प्रतिस्पर्धी दाम राखू वा दाम केँ बात-चीत योग्य चिह्नित करू।';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'आवाज विवरण ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'कीबोर्ड माइक उपयोग करू वा मुख्य बात लिखू...';

  @override
  String get sellVoiceSheetAppend => 'विवरण मे जोड़ू';

  @override
  String get sellGpsUnavailable =>
      'लाइव GPS पढ़ल नहि जा सकल — कृपया स्थान अनुमति/GPS जाँच करू।';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'ई $currentLabel केर बदला $suggestedLabel लगैत अछि।';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel मे बदलू';
  }

  @override
  String get sellModeConflictKeep => 'वर्तमान राखू';

  @override
  String get sellEnglishOnlyMessage =>
      'कृपया लिस्टिंग विवरण English मे लिखू। खरीदार एकरा स्वतः अपन भाषा मे देखताह।';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'स्वतः गणनीय: $formatted sq.ft';
  }

  @override
  String get sellPrivacyShiftTitle => 'गोपनीयता स्थान बदलाव (3 km तक)';

  @override
  String get sellPrivacyShiftBody =>
      'सार्वजनिक पिन केँ लगक क्षेत्र मे 3 km तक खिसका कऽ अपन सटीक घर नुकाउ। अहाँक असली स्थान कहियो सहेजल वा देखाएल नहि जाइत अछि।';

  @override
  String get sellPrivacyRadiusStandard => 'मानक (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km भीतर';

  @override
  String get sellPrivacyRadius3Km => '3 km भीतर';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'अधिकतम त्रिज्या: $maxKm km · वर्तमान बदलाव: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI फोटो ड्राफ्ट';

  @override
  String get sellAiDraftCta => 'AI सँ स्वतः भरू';

  @override
  String get sellAiDraftApplyAll => 'सभ लागू करू';

  @override
  String get sellAiDraftPromptLabel =>
      'AI लेल संक्षिप्त जानकारी जोड़ू (वैकल्पिक)';

  @override
  String get sellAiDraftPromptHint =>
      'जेना 10 cent plot 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI अहाँक फोटो आ नोट सँ श्रेणी, शीर्षक, विवरण, दाम आ विवरण भरैत अछि।';

  @override
  String get sellAiDraftSubmitting =>
      'AI विश्लेषण लेल फोटो पठाएल जा रहल अछि...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'फोटो विश्लेषण भऽ रहल अछि... (प्रयास $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'अपनहि आगाँ बढ़ू';

  @override
  String get sellAiDraftContinueManuallyShort => 'अपनहि बढ़ू';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'प्रकाशित लिस्टिंग मे श्रेणी लॉक अछि। $suggestedLabel मे पोस्ट करबाक लेल नव लिस्टिंग बनाउ।';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return 'ई $currentLabel केर बदला $suggestedLabel लगैत अछि। स्वतः बदलब लेल \"सभ लागू करू\" पर टैप करू।';
  }

  @override
  String get sellAiDraftRegenerate => 'फेर बनाउ';

  @override
  String get sellAiDraftTimeout =>
      'AI स्वतः भरण मे समय समाप्त भेल। अपनहि भरू वा फेर प्रयास करू।';

  @override
  String get sellAiDraftFailed =>
      'AI स्वतः भरण विफल भेल। अपनहि आगाँ बढ़ू वा फेर प्रयास करू।';

  @override
  String get sellAiDraftRetry => 'फेर प्रयास करू';

  @override
  String get sellHintsBannerTitle => 'प्रकाशित करबा सँ पहिने';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cents · $sqft sq ft';
  }

  @override
  String get sellBoundaryFitPlot => 'प्लॉट फिट करू';

  @override
  String get sellVideoExternalUrlInvalid =>
      'मान्य YouTube, Instagram Reel वा Facebook वीडियो लिंक दर्ज करू';

  @override
  String get sellVideoTitle => 'छोट वीडियो (वैकल्पिक)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · स्वतः संपीड़ित <= 30 MB (अधिकतम 50 MB)';

  @override
  String get sellVideoCancel => 'रद्द करू';

  @override
  String get sellVideoAttach => 'जोड़ू';

  @override
  String get sellVideoRemoveTooltip => 'वीडियो हटाउ';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'तेज अपलोड लेल वीडियो अनुकूलित भऽ रहल अछि… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'वा YouTube / Instagram / Facebook लिंक';

  @override
  String get sellVideoExternalUrlHelper =>
      'कोनो अवधि केर वीडियो मान्य (वैकल्पिक)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel सँ सदस्य';
  }

  @override
  String get sellerActiveTab => 'सक्रिय लिस्टिंग';

  @override
  String get sellerSoldTab => 'बिकाएल';

  @override
  String get sellerSoldCountLabel => 'बिकाएल';

  @override
  String get sellerRatingLabel => 'रेटिंग';

  @override
  String get sellerReportSeller => 'रिपोर्ट करू';

  @override
  String get sellerBlockSeller => 'ब्लॉक करू';

  @override
  String get sellerUnblockSeller => 'अनब्लॉक करू';

  @override
  String get sellerBlockedBanner => 'अहाँ ई विक्रेता केँ ब्लॉक कएलहुँ अछि।';

  @override
  String get sellerReportSubmitted => 'रिपोर्ट भेजल गेल। धन्यवाद।';

  @override
  String get sellerUnavailableTitle => 'ई विक्रेता प्रोफाइल उपलब्ध नहि अछि';

  @override
  String get sellerNoActiveListings =>
      'अखन एहि विक्रेताक कोनो सक्रिय लिस्टिंग नहि अछि।';

  @override
  String get sellerNoSoldListings => 'अखन धरि कोनो बिकाएल लिस्टिंग नहि अछि।';

  @override
  String get sellerLoadMore => 'आओर देखू';

  @override
  String get sellerRetry => 'फेर सँ कोशिश करू';

  @override
  String get sellerCancel => 'रद्द करू';

  @override
  String get sellerConfirm => 'पुष्टि करू';

  @override
  String get sellerBlockConfirmBody =>
      'अहाँ केँ आब एहि विक्रेताक लिस्टिंग नहि देखाएत।';

  @override
  String get sellerPhoneVerified => 'फोन सत्यापित';

  @override
  String get sellerEmailVerified => 'ईमेल सत्यापित';

  @override
  String get sellerIdVerified => 'ID सत्यापित';

  @override
  String get sellerRepliesWhenAvailable => 'उपलब्ध हेबाक पर उत्तर दैत छथि';

  @override
  String get sellerRepliesIn30Min => 'सामान्यतः ~30 मिनट मे उत्तर दैत छथि';

  @override
  String get sellerRepliesWithin2Hrs => 'सामान्यतः 2 घंटाक भीतर उत्तर दैत छथि';

  @override
  String get sellerRepliesWithinDay => 'सामान्यतः एक दिनक भीतर उत्तर दैत छथि';

  @override
  String get sellerDealerGstVerified => 'सत्यापित डीलर (GST)';

  @override
  String get sellerReviewsTab => 'समीक्षा';

  @override
  String get sellerReviewsUnavailable =>
      'अखन धरि कोनो सत्यापित समीक्षा नहि अछि।';

  @override
  String get sellerNoVerifiedDealReviews =>
      'अखन धरि कोनो सत्यापित सौदा समीक्षा नहि अछि।';

  @override
  String get sellerReviewTagPunctual => 'समयनिष्ठ';

  @override
  String get sellerReviewTagFairPrice => 'उचित दाम';

  @override
  String get sellerReviewTagItemAsDescribed => 'जेहन कहल, तेहने';

  @override
  String get sellerReviewTagResponsive => 'तुरंत उत्तर';

  @override
  String get sellerReviewTagPolite => 'विनम्र';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14d जमा अवधि • 48h एक बेर संपादन';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName लेल सत्यापित समीक्षा लिखू';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName संग अपन सौदाक रेटिंग दिअ';
  }

  @override
  String get sellerReviewCommentHint => 'सौदाक अनुभव साझा करू (वैकल्पिक)';

  @override
  String get sellerReviewWindowClosed =>
      'समीक्षा जमा करबाक 14-दिनक अवधि समाप्त भ\' गेल अछि।';

  @override
  String get sellerReviewSaveSingleEdit => 'संपादन सहेजू';

  @override
  String get sellerReviewSubmitVerified => 'सत्यापित समीक्षा भेजू';

  @override
  String get sellerReviewEditedBadge => 'संपादित (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48h एक-संपादन खुलल';

  @override
  String get sellerReviewVerifiedWindowBadge => '14d सत्यापित सौदा';

  @override
  String get sellerReviewVerifiedDealBadge => 'सत्यापित सौदा';

  @override
  String get sellerReviewEditOnceButton => 'एक बेर बदलू (48h)';

  @override
  String get settingsAppBarTitle => 'सेटिंग्स';

  @override
  String get settingsSectionLanguage => 'भाषा आ क्षेत्र';

  @override
  String get settingsSectionAppearance => 'दिखावट आ डेटा';

  @override
  String get settingsThemeTitle => 'थीम';

  @override
  String get settingsThemeSystem => 'सिस्टम';

  @override
  String get settingsThemeLight => 'हल्का';

  @override
  String get settingsThemeDark => 'गाढ़';

  @override
  String get settingsNightMapTitle => 'रातिक नक्शा मोड';

  @override
  String get settingsNightMapAuto => 'ऑटो (6 PM–6 AM IST)';

  @override
  String get settingsNightMapDark => 'सदिखन गाढ़';

  @override
  String get settingsNightMapMatch => 'ऐप जकाँ';

  @override
  String get settingsLowDataTitle => 'कम-डेटा मोड';

  @override
  String get settingsLowDataSubtitle =>
      'छोट 320px छवि उपयोग करू आ प्रीफेचिंग बंद करू';

  @override
  String get settingsSectionPrivacy => 'गोपनीयता आ सुरक्षा';

  @override
  String get settingsLocationPrecisionTitle => 'डिफ़ॉल्ट स्थान सटीकता';

  @override
  String get settingsPrecisionApprox => 'अनुमानित (250–600m · अनुशंसित)';

  @override
  String get settingsPrecisionExact => 'ठीक पिन';

  @override
  String get settingsShowPhoneTitle => 'स्वीकृत सौदा पर फ़ोन देखाउ';

  @override
  String get settingsBlockedUsersTitle => 'ब्लॉक कएल उपयोगकर्ता';

  @override
  String get settingsNoBlockedUsers => 'कोनो ब्लॉक कएल उपयोगकर्ता नहि अछि।';

  @override
  String get settingsUnblock => 'अनब्लॉक करू';

  @override
  String get settingsSectionNotifications => 'सूचना आ शांत समय';

  @override
  String get settingsNotifNewMatch => 'सहेजल खोजक नव मिलान';

  @override
  String get settingsNotifPriceDrop => 'दाम मे कमी';

  @override
  String get settingsNotifMessages => 'चैट संदेश';

  @override
  String get settingsNotifOffers => 'ऑफ़र आ भेंट';

  @override
  String get settingsNotifMarketing => 'सुझाव आ अपडेट';

  @override
  String get settingsQuietHoursTitle => 'शांत समय (22:00–07:00 IST · चरण 2)';

  @override
  String get settingsSectionLegal => 'कानूनी आ शिकायत अधिकारी';

  @override
  String get settingsProhibitedTitle => 'निषिद्ध वस्तु नीति';

  @override
  String get settingsGrievanceTitle => 'शिकायत अधिकारी (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'कानूनी आ नीति देखू';

  @override
  String get settingsSectionAccount => 'अहाँक डेटा आ खाता';

  @override
  String get settingsExportDataTitle => 'हमर डेटा निर्यात करू (DPDP)';

  @override
  String get settingsExportQueued =>
      'डेटा निर्यात अनुरोध कएल गेल (24 घंटा मे तैयार)।';

  @override
  String get settingsExportReady => 'अहाँक डेटा निर्यात तैयार अछि।';

  @override
  String get settingsLogoutTitle => 'लॉग आउट';

  @override
  String get settingsLogoutAllDevices => 'सभ डिवाइस सँ साइन आउट करू';

  @override
  String get settingsDeleteAccountTitle => 'खाता मेटाउ';

  @override
  String get settingsDeleteAccountWarning =>
      'स्थायी रूप सँ मेटाबक पुष्टि लेल बड़का अक्षर मे DELETE लिखू। एकरा उलटल नहि जा सकैत।';

  @override
  String get settingsCancel => 'रद्द करू';

  @override
  String get settingsConfirmDelete => 'स्थायी रूप सँ मेटाउ';

  @override
  String get settingsActiveDealConflictTitle => 'सक्रिय सौदा चलि रहल अछि';

  @override
  String get settingsSectionSupportAbout => 'सहायता आ परिचय';

  @override
  String get settingsShareAppTitle => 'Sell-Ox साझा करू';

  @override
  String get settingsShareAppSubtitle => 'मित्र आ पड़ोसी केँ ई ऐप सुझाउ';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox साझा करू';

  @override
  String get settingsShareButtonLabel => 'साझा करू';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox देखू — केरलक लेल नक्शा-आधारित स्थानीय बाज़ार! लगपास सुरक्षित रूप सँ कीनू आ बेचू: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play पर रेटिंग दिअ';

  @override
  String get settingsRateAppSubtitle => 'छोट समीक्षा सँ Sell-Ox केँ सहयोग करू';

  @override
  String get settingsHelpFaqTitle => 'सहायता आ FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'सामान्य प्रश्न आ झटपट उत्तर';

  @override
  String get settingsHelpFooterPrompt => 'की अहाँकेँ आओरो सहायता चाही?';

  @override
  String get settingsHelpFooterButton => 'आओरो सहायता चाही? प्रतिक्रिया पठाउ';

  @override
  String get settingsHelpGrievanceLabel => 'शिकायत अधिकारी';

  @override
  String get settingsSendFeedbackTitle => 'प्रतिक्रिया पठाउ';

  @override
  String get settingsSendFeedbackSubtitle =>
      'हमर टीम सँ बग, विचार वा प्रशंसा साझा करू';

  @override
  String get settingsFeedbackCategoryLabel => 'श्रेणी';

  @override
  String get settingsFeedbackCategoryBug => 'बग';

  @override
  String get settingsFeedbackCategoryIdea => 'विचार';

  @override
  String get settingsFeedbackCategoryPraise => 'प्रशंसा';

  @override
  String get settingsFeedbackCategoryOther => 'आन';

  @override
  String get settingsFeedbackRatingLabel => 'रेटिंग (वैकल्पिक)';

  @override
  String get settingsFeedbackMessageHint =>
      'अपना विचार बताउ (कम सँ कम 3 अक्षर)...';

  @override
  String get settingsFeedbackMessageTooShort => 'कृपया कम सँ कम 3 अक्षर लिखू।';

  @override
  String get settingsFeedbackSubmit => 'प्रतिक्रिया पठाउ';

  @override
  String get settingsFeedbackSuccessTitle => 'धन्यवाद! प्रतिक्रिया भेट गेल।';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox केँ बेहतर बनबैक लेल हमर टीम एकर समीक्षा करत।';

  @override
  String get settingsFeedbackError =>
      'प्रतिक्रिया नहि पठा सकल। कृपया फेर सँ प्रयास करू।';

  @override
  String get settingsFeedbackRateButton => 'Google Play पर रेटिंग दिअ';

  @override
  String get settingsFeedbackDone => 'भेल';

  @override
  String get settingsConfirmExitTitle => 'बाहर निकलए सँ पहिने पुष्टि करू';

  @override
  String get settingsConfirmExitSubtitle => 'बैक दबाबए पर पुष्टि संवाद देखाउ';

  @override
  String get settingsAppVersionTitle => 'ऐप संस्करण';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox सँ बाहर जाइ?';

  @override
  String get settingsExitDialogBody => 'की अहाँ ऐप सँ बाहर जाइ चाहैत छी?';

  @override
  String get settingsExitDialogDontAskAgain => 'फेर सँ नहि पुछू';

  @override
  String get settingsExitDialogConfirm => 'बाहर जाउ';

  @override
  String get settingsMoreLanguages => 'आओरो भाषा';

  @override
  String get settingsFaq1Q =>
      '1. नक्शा पिन आ गोपनीयता ऑफ़सेट कोना काज करैत अछि?';

  @override
  String get settingsFaq1A =>
      'डिफ़ॉल्ट रूप सँ, विज्ञापन अनुमानित स्थान ऑफ़सेट (250–600m) केर उपयोग करैत अछि जाहि सँ अहाँक घरक ठीक पता गोपनीय रहय। अहाँ एकरा सेटिंग्स → गोपनीयता आ सुरक्षा वा प्रत्येक विज्ञापन मे बदलि सकैत छी।';

  @override
  String get settingsFaq2Q =>
      '2. AI फ़ोटो ड्राफ़्ट सँ विज्ञापन कोना पोस्ट करी?';

  @override
  String get settingsFaq2A =>
      'बेचू टैब पर टैप करू, अपना सामानक फ़ोटो लिअ वा अपलोड करू, आ AI ड्राफ़्ट पर टैप करू। Sell-Ox शीर्षक, श्रेणी, विवरण आ अनुमानित दाम सुझाओत, जकरा प्रकाशित करए सँ पहिने अहाँ देखि सकैत छी।';

  @override
  String get settingsFaq3Q =>
      '3. चैट कोना करी, ऑफ़र कोना दी, वा SafeMeetSpot भेंट कोना तय करी?';

  @override
  String get settingsFaq3A =>
      'कोनो विज्ञापन खोलू आ चैट पर टैप करू। बातचीतक भीतर अहाँ दामक ऑफ़र पठा सकैत छी वा लगपासक SafeMeetSpot सार्वजनिक स्थान पर भेंट तय कए सकैत छी।';

  @override
  String get settingsFaq4Q =>
      '4. अपन खाता कोना सत्यापित करी (फ़ोन / DigiLocker / डीलर)?';

  @override
  String get settingsFaq4A =>
      'हम → सत्यापन पर जाउ। विज्ञापन पोस्ट करए सँ पहिने फ़ोन सत्यापन जरूरी अछि। अहाँ DigiLocker सँ पहचान सत्यापित कए सकैत छी वा डीलर बैज लेल दस्तावेज़ जमा कए सकैत छी।';

  @override
  String get settingsFaq5Q =>
      '5. कोनो उपयोगकर्ता वा विज्ञापन केँ रिपोर्ट वा ब्लॉक कोना करी?';

  @override
  String get settingsFaq5A =>
      'विज्ञापन वा चैट मेनू (⋮) खोलू आ रिपोर्ट वा ब्लॉक चुनू। अहाँ सेटिंग्स → गोपनीयता आ सुरक्षा → ब्लॉक कएल उपयोगकर्ता मे कखनहुँ देख आ अनब्लॉक कए सकैत छी।';

  @override
  String get settingsFaq6Q =>
      '6. रेफ़रल क्रेडिट सँ विज्ञापन केँ बूस्ट कोना करी?';

  @override
  String get settingsFaq6A =>
      'हम → रेफ़र आ मुफ़्त बूस्ट सँ अपन आमंत्रण कोड साझा करू। जखन मित्र जुड़ि केँ सत्यापन करताह, अहाँकेँ क्रेडिट भेटत जाहि सँ नक्शा आ फ़ीड मे विज्ञापन ऊपर देखाबए लेल बूस्ट कए सकैत छी।';

  @override
  String get settingsFaq7Q => '7. अपन खाता आ डेटा निर्यात वा मेटाउ कोना?';

  @override
  String get settingsFaq7A =>
      'सेटिंग्स → अहाँक डेटा आ खाता मे जाउ। अहाँ DPDP डेटा निर्यात केर अनुरोध कए सकैत छी वा DELETE लिखि केँ खाता स्थायी रूप सँ मेटा सकैत छी (जखन कोनो सक्रिय सौदा नहि बचय)।';

  @override
  String get settingsFaq8Q => '8. ऐप केर भाषा कोना बदली?';

  @override
  String get settingsFaq8A =>
      'अंग्रेजी आ मलयालम केर बीच तुरंत बदलए लेल सेटिंग्स → भाषा आ क्षेत्र खोलू। आओरो भारतीय भाषा जल्दिए आबि रहल अछि।';

  @override
  String get settingsFaq9Q => '9. ब्रोकर आ डीलरक लेल कोन सुविधा उपलब्ध अछि?';

  @override
  String get settingsFaq9A =>
      'सत्यापित डीलर केँ बेसी सक्रिय विज्ञापन सीमा, हमर विज्ञापन सँ बैच ड्राफ़्ट अपलोड, प्रोफ़ाइल पर डीलर बैज आ इन्वेंटरी प्रबंधन सुविधा भेटैत अछि।';

  @override
  String get settingsFaq10Q => '10. शिकायत अधिकारी सँ संपर्क कोना करी?';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 केर अंतर्गत अहाँ हमर शिकायत अधिकारी केँ सीधे $email पर ईमेल कए सकैत छी। हम 24 घंटा मे पावती देब आ 15 दिन मे समाधान करब।';
  }

  @override
  String get settingsQuietHoursIstTitle => 'शांत समय (IST)';

  @override
  String get settingsQuietHoursDisabled => 'बंद अछि';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'शुरू: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'समाप्त: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode सूचना सदिखन शांत समय सँ बाहर रहैत अछि।';
  }

  @override
  String get settingsLowDataModeTileTitle => 'कम-डेटा मोड';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'मोबाइल डेटा बचाबए लेल छोट thumb_320 छवि झलक उपयोग करू।';

  @override
  String get shellExitDialogTitle => 'Sell-Ox सँ बाहर जाइ?';

  @override
  String get shellExitDialogBody => 'की अहाँ एप सँ बाहर जाए चाहैत छी?';

  @override
  String get shellExitDialogDontAsk => 'फेर सँ नहि पुछू';

  @override
  String get shellExitDialogCancel => 'रद्द करू';

  @override
  String get shellExitDialogConfirm => 'बाहर जाउ';

  @override
  String get shellExitBackAgainHint => 'बाहर जाए लेल फेर सँ पाछू दबाउ';

  @override
  String get shellModePickerTitle => 'मार्केटप्लेस मोड चुनू';

  @override
  String get shellComingSoon => 'जल्दी आबि रहल अछि';

  @override
  String get shellComingSoonTag => 'जल्दी';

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
    return '$title, जल्दी आबि रहल अछि';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'वर्तमान मोड: $modeLabel। श्रेणी मोड बदलबा लेल टैप करू';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI सहायक';

  @override
  String get shellNotificationsLabel => 'सूचना सभ';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'सूचना सभ, $count अपठित';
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
    return '$label टैब, सत्यापन वा कार्रवाई बाकी अछि';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'लिस्टिंग बनाउ ($label)';
  }

  @override
  String get shellFiltersTitle => 'फ़िल्टर';

  @override
  String get shellFiltersReset => 'रीसेट';

  @override
  String shellFiltersShowCount(int count) {
    return '$count लिस्टिंग देखाउ';
  }

  @override
  String get shellFiltersApply => 'फ़िल्टर लागू करू';

  @override
  String get shellFiltersEmpty =>
      'एहि श्रेणी लेल कोनो अतिरिक्त फ़िल्टर नहि अछि।';

  @override
  String get shellPlotAreaLabel => 'प्लॉट क्षेत्रफल';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'हँ · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'बढ़िया';

  @override
  String get shellFairPriceGreat => 'बढ़िया सौदा';

  @override
  String get shellFairPriceFairCompact => 'उचित';

  @override
  String get shellFairPriceFair => 'उचित दाम';

  @override
  String get shellFairPriceHighCompact => 'महग';

  @override
  String get shellFairPriceHigh => 'किछु महग';

  @override
  String get shellFairPriceOverpriced => 'अधिक दाम';

  @override
  String get shellFairPriceUnknownCompact => 'अनुमान नहि';

  @override
  String get shellFairPriceUnknown => 'कोनो अनुमान नहि';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'उचित दाम निर्णय: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'अपडेट आवश्यक अछि';

  @override
  String get shellForceUpdateBody =>
      'एप केँ जारी रखबा लेल कृपया Google Play सँ Sell-Ox केँ नव संस्करण मे अपडेट करू।';

  @override
  String get shellForceUpdateButton => 'Google Play पर अपडेट करू';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'नव संस्करण: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'कुल $price';
  }

  @override
  String get shellWatchlistRemove => 'वॉचलिस्ट सँ हटाउ';

  @override
  String get shellWatchlistAdd => 'वॉचलिस्ट मे सहेजू';

  @override
  String get shellListingReserved => 'आरक्षित';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age पहिने अपडेट भेल';
  }

  @override
  String get shellPricePinWithBoundary => 'प्लॉट सीमाक संग';

  @override
  String get shellPricePinPromoted => 'प्रचारित';

  @override
  String get shellSafetyReport => 'रिपोर्ट करू';

  @override
  String get shellSafetyDismissTooltip => 'चेतावनी हटाउ';

  @override
  String get shellSafetyPrefixInfo => 'सुरक्षा टिप';

  @override
  String get shellSafetyPrefixWarning => 'सुरक्षा सावधानी';

  @override
  String get shellSafetyPrefixDanger => 'सुरक्षा चेतावनी';

  @override
  String get shellSelectOptionPlaceholder => 'विकल्प चुनू';

  @override
  String get shellSelectDatePlaceholder => 'तिथि चुनू';

  @override
  String get shellAiSuggestedBadge => 'AI सुझाओल';

  @override
  String get shellSearchEllipsisHint => 'खोजू...';

  @override
  String get shellReferralPrompt => 'की अहाँक लग रेफरल कोड अछि?';

  @override
  String get shellReferralCodeLabel => 'रेफरल कोड';

  @override
  String get verificationAppBarTitle => 'सत्यापन आ विश्वास';

  @override
  String get verificationRequiredForSellBanner =>
      'लिस्टिंग प्रकाशित करबा आ चैट शुरू करबा लेल अपन मोबाइल नंबर एक बेर सत्यापित करू।';

  @override
  String get verificationTrustScoreTitle => 'विश्वास स्कोर';

  @override
  String get verificationUnlockedTitle => 'खुलल सुविधा सभ';

  @override
  String get verificationUnlockedPhone =>
      '20 लिस्टिंग प्रकाशित करू · चैट शुरू करू · रीड-ओनली PAT बनाउ';

  @override
  String get verificationUnlockedBasic =>
      'आइटम देखू आ सहेजू (बेचबा आ चैट लेल फोन सत्यापित करू)';

  @override
  String get verificationPhoneTitle => 'मोबाइल नंबर';

  @override
  String get verificationPhoneSubtitle =>
      'बेचबा आ संदेश लेल आवश्यक (Google उपयोगकर्ता लेल OTP लिंक)';

  @override
  String get verificationVerifyPhoneCta => 'फोन सत्यापित करू';

  @override
  String get verificationEmailTitle => 'ईमेल पता';

  @override
  String get verificationEmailSubtitle => '+5 विश्वास स्कोर आ खाता रिकवरी';

  @override
  String get verificationVerifyEmailCta => 'OTP सँ ईमेल सत्यापित करू';

  @override
  String get verificationGovtIdTitle => 'सरकारी पहचान पत्र (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / पासपोर्ट (+20 विश्वास स्कोर)। मूल पहचान संख्या कहियो जमा नहि होइत अछि।';

  @override
  String get verificationDealerGstTitle => 'डीलर GST';

  @override
  String get verificationDealerGstSubtitle =>
      'प्रो स्टोरफ्रंट बैज आ 200 सक्रिय लिस्टिंग सीमा';

  @override
  String get verificationPhase3ComingSoon => 'चरण 3 मे आबि रहल अछि';

  @override
  String get verificationStatusVerified => 'सत्यापित';

  @override
  String get verificationStatusPending => 'बाकी';

  @override
  String get verificationStatusRejected => 'अस्वीकृत';

  @override
  String get verificationStatusUnverified => 'असत्यापित';

  @override
  String get verificationSendOtp => 'OTP भेजू';

  @override
  String get verificationVerifyOtp => 'कोड सत्यापित करू';

  @override
  String get verificationOtpHint => '6-अंकक OTP';

  @override
  String verificationResendIn(int sec) {
    return '${sec}s मे फेर सँ भेजू';
  }

  @override
  String get verificationResend => 'OTP फेर भेजू';

  @override
  String get verificationEmailVerifiedSuccess =>
      'ईमेल सफलतापूर्वक सत्यापित भेल!';

  @override
  String get verificationPhoneVerifiedSuccess => 'फोन नंबर सत्यापित भेल!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count प्रयास बाकी अछि';
  }

  @override
  String get verificationKycStartError =>
      'KYC सत्यापन शुरू नहि भ सकल। कृपया फेर सँ प्रयास करू।';

  @override
  String get verificationKycBrowserError =>
      'सत्यापन ब्राउज़र नहि खुलि सकल। कृपया फेर सँ प्रयास करू।';

  @override
  String get verificationManualReviewSubmitted =>
      'सत्यापन अनुरोध जमा भेल — समीक्षाधीन अछि। स्वीकृत भेला पर सूचना देल जायत।';

  @override
  String get verificationDealerSubmitted =>
      'डीलर सत्यापन जमा भेल — समीक्षाधीन अछि।';

  @override
  String get verificationDealerResubmit => 'फेर सँ भेजू';

  @override
  String get verificationDealerVerifyCta => 'डीलर सत्यापन करू';

  @override
  String get verificationRetry => 'फेर प्रयास करू';

  @override
  String get verificationChangeEmail => 'ईमेल बदलू';

  @override
  String get verificationChangeNumber => 'नंबर बदलू';

  @override
  String get verificationDealerSheetTitle => 'डीलर GST / RERA सत्यापन';

  @override
  String get verificationDealerSheetSubtitle =>
      'प्रो स्टोरफ्रंट बैज आ अधिक लिस्टिंग सीमा लेल अपन व्यवसायिक विवरण जमा करू।';

  @override
  String get verificationDealerBusinessNameLabel => 'व्यवसाय नाम *';

  @override
  String get verificationDealerBusinessNameHint => 'जेना Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (ऐच्छिक)';

  @override
  String get verificationDealerGstinHelper =>
      '15-अक्षरक GSTIN प्रारूप (जेना 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA पंजीकरण ID (ऐच्छिक)';

  @override
  String get verificationDealerSubmitting => 'जमा भ रहल अछि...';

  @override
  String get verificationDealerSubmitCta => 'सत्यापन लेल जमा करू';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ड्राइविंग लाइसेंस';

  @override
  String get verificationDocPassport => 'पासपोर्ट';

  @override
  String get verificationIdVerifiedBadge => 'ID सत्यापित';

  @override
  String get verificationGovtIdSemantic => 'सरकारी पहचान पत्र KYC सत्यापन';

  @override
  String get verificationGovtIdCardTitle => 'सरकारी पहचान पत्र KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox कहियो मूल आधार वा PAN नंबर नहि लैत आ जमा नहि करैत अछि। सत्यापन बाहरी टोकनयुक्त KYC सत्र द्वारा होइत अछि।';

  @override
  String get verificationMaskedIdLabel => 'मास्क कएल ID';

  @override
  String get verificationTokenRefLabel => 'टोकन संदर्भ';

  @override
  String get verificationResumeKycSession => 'टोकनयुक्त KYC सत्र फेर शुरू करू';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc सँ सत्यापित करू';
  }
}
