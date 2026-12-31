// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Sanskrit (`sa`).
class AppLocalizationsSa extends AppLocalizations {
  AppLocalizationsSa([String locale = 'sa']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'स्थानीयं मानचित्र-प्रधानं विपणनस्थलम्';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'अन्वेषणम्';

  @override
  String get navBrowse => 'पश्यतु';

  @override
  String get navSell => 'विक्रयः';

  @override
  String get navDeals => 'व्यवहाराः';

  @override
  String get navMe => 'अहम्';

  @override
  String get modeAll => 'सर्वाणि वस्तूनि';

  @override
  String get modeRealEstate => 'स्थिरसम्पत्तिः';

  @override
  String get modeMotors => 'वाहनानि';

  @override
  String get modeGadgets => 'मोबैल-उपकरणानि च';

  @override
  String get modeAppliances => 'गृह-उपकरणानि';

  @override
  String get modeFurniture => 'गृहसज्जा उपस्करश्च';

  @override
  String get modeFashion => 'फैशन-जीवनशैली च';

  @override
  String get modeHobbies => 'अभिरुचयः, पुस्तकानि क्रीडाश्च';

  @override
  String get modePets => 'पालितपशवः सामग्री च';

  @override
  String get modeCommercial => 'वाणिज्यिकम् औद्योगिकं च';

  @override
  String get modeFree => 'निःशुल्कं दानं च';

  @override
  String get actionRetry => 'पुनः प्रयतताम्';

  @override
  String get actionCancel => 'निरस्तम्';

  @override
  String get actionConfirm => 'पुष्टीकरोतु';

  @override
  String get actionSave => 'रक्षतु';

  @override
  String get actionApply => 'प्रयुञ्ज्यात्';

  @override
  String get actionReset => 'सर्वं पुनःस्थापयतु';

  @override
  String get actionClose => 'पिदधातु';

  @override
  String get actionBack => 'पृष्ठतः';

  @override
  String get actionNext => 'अग्रिमम्';

  @override
  String get actionContinue => 'अग्रे गच्छतु';

  @override
  String get actionSearch => 'अन्विष्यताम्';

  @override
  String get actionFilter => 'फिल्टर्स्';

  @override
  String get actionSort => 'क्रमः';

  @override
  String get actionShare => 'विभजतु';

  @override
  String get actionReport => 'सूचयतु';

  @override
  String get actionApprove => 'अनुमोदयतु';

  @override
  String get actionReject => 'अस्वीकरोतु';

  @override
  String get actionListView => 'सूची-दर्शनम्';

  @override
  String get actionMapView => 'मानचित्र-दर्शनम्';

  @override
  String get searchPlaceholder =>
      '\'activa kazhakootam\' अथवा \'വീട് കഴക്കൂട്ടം\' अन्विष्यताम्';

  @override
  String get searchThisArea => 'अस्मिन् क्षेत्रे अन्विष्यताम्';

  @override
  String get verdictGreatDeal => 'उत्तमः सौदः';

  @override
  String get verdictFairPrice => 'उचितं मूल्यम्';

  @override
  String get verdictAboveMarket => 'विपण्यमूल्यात् अधिकम्';

  @override
  String get verdictOverpriced => 'अत्यधिकं मूल्यम्';

  @override
  String get verdictUnknown => 'अनुमानं नास्ति';

  @override
  String get badgePromoted => 'प्रचारितम्';

  @override
  String get badgeVerified => 'सत्यापितम्';

  @override
  String get badgeTakenInApp => 'Sell-Ox मध्ये गृहीतं चित्रम्';

  @override
  String get badgeNegotiable => 'वार्तायोग्यम्';

  @override
  String get priceFree => 'निःशुल्कम्';

  @override
  String get pricePerMonthSuffix => '/मासः';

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
    return '$km km परिधिः';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'अनुमानितं क्षेत्रम् (~$meters m)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'दृश्ये $count विज्ञापनाः सन्ति',
      one: 'दृश्ये 1 विज्ञापनः अस्ति',
      zero: 'दृश्ये कोऽपि विज्ञापनः नास्ति',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'अधुना एव';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes मि. पूर्वम्';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours घ. पूर्वम्';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days दि. पूर्वम्';
  }

  @override
  String get statusOfflineBanner =>
      'भवान् ऑफ़लाइन् अस्ति। रक्षिताः विज्ञापनाः दर्श्यन्ते।';

  @override
  String get errorGeneric => 'किञ्चित् दोषः अभवत्। कृपया पुनः प्रयतताम्।';

  @override
  String get errorNetwork =>
      'संयोजनं कर्तुं न शक्यते। कृपया स्वस्य इण्टरनेट् संयोजनं परीक्षताम्।';

  @override
  String get errorUnauthorized => 'अग्रे गन्तुं कृपया साइन्-इन् करोतु।';

  @override
  String get errorNotFound => 'अपेक्षिता वस्तु न लब्धा।';

  @override
  String get errorRateLimited =>
      'अत्यधिकाः अनुरोधाः। कृपया क्षणम् प्रतीक्षताम्।';

  @override
  String get splashContinueOffline => 'ऑफ़लाइन् अग्रे गच्छतु';

  @override
  String get splashContinueAsGuest => 'अतिथिरूपेण अग्रे गच्छतु';

  @override
  String get splashTakingLonger => 'संयोजने सामान्यतः अधिकः समयः लगति';

  @override
  String get forceUpdateTitle => 'अपडेट् आवश्यकम्';

  @override
  String get forceUpdateBody =>
      'विपणनस्थलस्य सुरक्षितोपयोगाय Sell-Ox इत्यस्य नूतनं संस्करणम् आवश्यकम् अस्ति।';

  @override
  String get forceUpdateButton => 'ऐप् अपडेट् करोतु';

  @override
  String get suspendedTitle => 'खातं निलम्बितम्';

  @override
  String get suspendedBody =>
      'भवतः खातं अस्थायीरूपेण निलम्बितम् अस्ति। यदि एतत् त्रुटिः अस्ति इति मन्यते, तर्हि अस्माकं शिकायत-अधिकारिणं सम्पर्कयतु।';

  @override
  String get suspendedContactGrievance => 'शिकायत-अधिकारिणं सम्पर्कयतु';

  @override
  String get suspendedBackToGuest => 'अतिथिरूपेण पश्यतु';

  @override
  String get onboardingSkip => 'त्यजतु';

  @override
  String get onboardingLanguageTitle => 'स्वभाषां चिनोतु';

  @override
  String get onboardingLanguageSubtitle =>
      'एतत् कदापि सेटिङ्ग्स् मध्ये परिवर्तयितुं शक्यते।';

  @override
  String get onboardingLocationTitle => 'स्वसमीपे विज्ञापनानि अन्विष्यताम्';

  @override
  String get onboardingLocationSubtitle =>
      'केवलम् अग्रभूमौ (foreground) स्थानं भवतः परितः 5–15 km अन्तः विज्ञापनानि दर्शयति। पृष्ठभूमौ कदापि अनुसरणं न क्रियते।';

  @override
  String get onboardingAllowLocation => 'स्थानम् अनुमन्यताम्';

  @override
  String get onboardingUseDefaultArea =>
      'डिफॉल्ट् नगरं प्रयुञ्ज्यात् (बेंगलुरु)';

  @override
  String get onboardingLocalitySearchHint =>
      'नगरं वा क्षेत्रम् अन्विष्यताम् (यथा बेंगलुरु, कोच्चि)';

  @override
  String get onboardingLocationDenied =>
      'स्थानस्य अनुमतिः न दत्ता। अधः स्वनगरं चिनोतु वा डिफॉल्ट् क्षेत्रेण सह अग्रे गच्छतु।';

  @override
  String get onboardingLocationOpenSettings => 'ऐप् सेटिङ्ग्स् उद्घाटयतु';

  @override
  String get onboardingLocationOffline =>
      'ऑफ़लाइन् — केरलस्य शीघ्र-क्षेत्राणि दर्श्यन्ते';

  @override
  String get onboardingLocationEmpty =>
      'समानं क्षेत्रं न लब्धम्। \'बेंगलुरु\', \'मुम्बई\', वा \'कोच्चि\' प्रयतताम्।';

  @override
  String get onboardingModesTitle => 'अद्य भवान् किम् अन्विषति?';

  @override
  String get onboardingModesSubtitle =>
      'स्वगृहपटलम् अनुकूलीकर्तुं एकां वा अधिकाः श्रेणीः चिनोतु।';

  @override
  String get onboardingAiTitle => 'स्वस्य AI सहायकं संयोजयतु';

  @override
  String get onboardingAiSubtitle =>
      'MCP द्वारा Claude, Gemini, ChatGPT, वा Cursor तः विज्ञापनानि अन्विष्यताम्, मूल्यानि तुलयतु, अलर्ट् च प्राप्नोतु।';

  @override
  String get onboardingSignInConnectAi => 'साइन्-इन् कृत्वा AI संयोजयतु';

  @override
  String get onboardingStartExploring => 'अन्वेषणम् आरभताम्';

  @override
  String get authSignInTitle => 'Sell-Ox मध्ये साइन्-इन् करोतु';

  @override
  String get authSignInSubtitle =>
      'अग्रे गन्तुं स्वदूरभाषसङ्ख्यया वा Google द्वारेण सत्यापयतु।';

  @override
  String get authReasonDeals =>
      'स्वसङ्ख्याम् असहभागितां कृत्वा सुरक्षिततया संवादं कर्तुं साइन्-इन् करोतु।';

  @override
  String get authReasonSell => 'विज्ञापनानि प्रकाशयितुं स्वसङ्ख्यां सत्यापयतु।';

  @override
  String get authReasonDefault =>
      'वस्तूनि रक्षितुं, संवादं कर्तुं, प्रस्तावान् दातुं च साइन्-इन् करोतु।';

  @override
  String get authMobileNumberLabel => 'मोबैल-सङ्ख्या';

  @override
  String get authMobileNumberHint => '10-अङ्कीया मोबैल-सङ्ख्या';

  @override
  String get authMobileNumberInvalid => 'वैधां मोबैल-सङ्ख्यां प्रविशतु।';

  @override
  String get authSendOtp => '6-अङ्कीयं OTP प्रेषयतु';

  @override
  String get authSendingOtp => 'कोड् प्रेष्यते...';

  @override
  String get authOr => 'अथवा';

  @override
  String get authContinueWithGoogle => 'Google सह अग्रे गच्छतु';

  @override
  String get authGoogleUnavailable =>
      'अस्मिन् बिल्ड् मध्ये Google साइन्-इन् विन्यस्तं नास्ति।';

  @override
  String get authDpdpNotice =>
      'अग्रे गमनेन भवान् Sell-Ox नियमैः गोपनीयतानीत्या च सहमतः भवति (DPDP अधिनियम-अनुपालनम्)।';

  @override
  String get authOtpTitle => 'स्वसङ्ख्यां सत्यापयतु';

  @override
  String authOtpSentTo(String phone) {
    return '$phone इत्यत्र प्रेषितं 6-अङ्कीयं कोड् प्रविशतु';
  }

  @override
  String get authOtpVerifyButton => 'सत्यापयतु अग्रे च गच्छतु';

  @override
  String get authOtpVerifying => 'सत्याप्यते...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds से. अनन्तरं OTP पुनः प्रेषयतु';
  }

  @override
  String get authOtpResendButton => 'OTP पुनः प्रेषयतु';

  @override
  String authOtpExpiresIn(String time) {
    return 'कोड् $time मध्ये समाप्तं भविष्यति';
  }

  @override
  String get authOtpExpired => 'OTP समाप्तम्। कृपया नूतनं कोड् याचताम्।';

  @override
  String get authOtpInvalid => 'अशुद्धं कोड्। कृपया पुनः प्रयतताम्।';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'अशुद्धं कोड्। $remaining प्रयासाः अवशिष्टाः।';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'अत्यधिकाः OTP प्रयासाः। $seconds से. अनन्तरं पुनः प्रयतताम् वा Google प्रयुञ्ज्यात्।';
  }

  @override
  String get authUseGoogleInstead => 'तत्स्थाने Google साइन्-इन् प्रयुञ्ज्यात्';

  @override
  String get authNoInternet =>
      'इण्टरनेट् संयोजनं नास्ति। साइन्-इन् कर्तुं संयोजयतु।';

  @override
  String get placeholderComingSoon => 'अस्मिन् चरणे शीघ्रम् आगमिष्यति।';

  @override
  String get navExploreSemantic => 'अन्वेषण मानचित्र टैब्';

  @override
  String get navBrowseSemantic => 'सूची टैब् पश्यतु';

  @override
  String get navSellSemantic => 'विज्ञापनं रचयतु (विक्रयः)';

  @override
  String get navDealsSemantic => 'व्यवहाराः टैब्';

  @override
  String get navMeSemantic => 'मम प्रोफाइल् टैब्';

  @override
  String get actionEdit => 'सम्पादयतु';

  @override
  String get actionDelete => 'निवारयतु';

  @override
  String get actionViewAll => 'सर्वं पश्यतु';

  @override
  String get actionChat => 'संवादः';

  @override
  String get actionMakeOffer => 'प्रस्तावः';

  @override
  String get actionClear => 'स्वच्छीकरोतु';

  @override
  String get actionDone => 'सम्पन्नम्';

  @override
  String get actionCopy => 'प्रतिलिपिम्';

  @override
  String get actionCopied => 'प्रतिलिखितम्';

  @override
  String get actionSignIn => 'साइन्-इन्';

  @override
  String get actionSignOut => 'साइन्-आउट्';

  @override
  String get statusLoading => 'लोड् भवति...';

  @override
  String get statusEmpty => 'अद्यापि किमपि दर्शयितुं नास्ति';

  @override
  String get statusOfflineShort => 'ऑफ़लाइन्';

  @override
  String get statusDraft => 'प्रारूपम्';

  @override
  String get statusSold => 'विक्रीतम्';

  @override
  String get statusReserved => 'आरक्षितम्';

  @override
  String get statusExpired => 'समाप्तम्';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count अपठिताः सन्देशाः',
      one: '1 अपठितः सन्देशः',
      zero: 'कोऽपि अपठितः सन्देशः नास्ति',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count लम्बिताः अनुमोदनाः',
      one: '1 लम्बितः अनुमोदनः',
      zero: 'कोऽपि लम्बितः अनुमोदनः नास्ति',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count चित्राणि',
      one: '1 चित्रम्',
      zero: 'चित्राणि न सन्ति',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI कार्य-अनुमोदनानि';

  @override
  String get agentActionsSubtitle =>
      'संयोजितेन AI सहायकेन याचितानि कार्याणि समीक्षताम् अनुमोदयतु च।';

  @override
  String get assistantTitle => 'Sell-Ox सहायकः';

  @override
  String get assistantSubtitle =>
      'विज्ञापनानि अन्वेष्टुं, मूल्यानि तुलयितुं, अलर्ट् च स्थापयितुम् आङ्ग्लभाषायां वा मलयालभाषायां पृच्छतु।';

  @override
  String get searchImageTitle => 'दृश्य-अन्वेषणम्';

  @override
  String get searchImageSubtitle =>
      'समीपे समानानि विज्ञापनानि अन्वेष्टुं चित्रं गृह्णातु वा चिनोतु।';

  @override
  String get sellVerifyPhonePrompt =>
      'विज्ञापनं प्रकाशयितुं पूर्वं स्वदूरभाषसङ्ख्यां सत्यापयतु।';

  @override
  String get offerTitle => 'प्रस्तावाः';

  @override
  String get offerSendTitle => 'प्रस्तावं करोतु';

  @override
  String get offerCounterTitle => 'प्रति-प्रस्तावः';

  @override
  String get offerAmountLabel => 'प्रस्ताव-राशिः (₹)';

  @override
  String get offerAmountHint => 'स्वप्रस्तावमूल्यं प्रविशतु';

  @override
  String get offerAmountInvalid => 'वैधं प्रस्ताव-राशिं प्रविशतु।';

  @override
  String get offerMessageHint => 'विक्रेत्रे वैकल्पिकः सन्देशः';

  @override
  String get offerSubmitButton => 'प्रस्तावं प्रेषयतु';

  @override
  String get offerCounterButton => 'प्रति-प्रस्तावः';

  @override
  String get offerAcceptButton => 'प्रस्तावं स्वीकरोतु';

  @override
  String get offerRejectButton => 'प्रस्तावं प्रत्याख्यातु';

  @override
  String get offerWithdrawButton => 'प्रस्तावं प्रत्याहरतु';

  @override
  String get offerStatusPending => 'लम्बितम्';

  @override
  String get offerStatusAccepted => 'स्वीकृतम्';

  @override
  String get offerStatusRejected => 'अस्वीकृतम्';

  @override
  String get offerStatusCountered => 'प्रति-प्रस्तावितम्';

  @override
  String get offerStatusWithdrawn => 'प्रत्याहृतम्';

  @override
  String get offerStatusExpired => 'समाप्तम्';

  @override
  String offerExpiresIn(String time) {
    return 'प्रस्तावः $time मध्ये समाप्तः भविष्यति';
  }

  @override
  String get offerSentConfirmation => 'प्रस्तावः विक्रेत्रे प्रेषितः।';

  @override
  String get offerAcceptedConfirmation =>
      'प्रस्तावः स्वीकृतः। संवादे सुरक्षिततया ग्रहणस्य समन्वयं करोतु।';

  @override
  String get offerEmptyState => 'अद्यापि कोऽपि प्रस्तावः नास्ति।';

  @override
  String get fairPriceTitle => 'उचित-मूल्य-अनुमानम्';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'सामान्यः परिसरः: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'विपण्य-मध्यमानम्: $median';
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
      other: '$count तुलनीय-विज्ञापनानि आधारितम्',
      one: '1 तुलनीय-विज्ञापनम् आधारितम्',
      zero: 'कोऽपि तुलनीयः विज्ञापनः नास्ति',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'विश्वसनीय-अनुमानाय समीपे पर्याप्तः डेटा नास्ति।';

  @override
  String get fairPriceDisclaimer =>
      'अनुमानं समीपस्थेषु नवीन-समान-विज्ञापनेषु आधारितम् अस्ति, स्थित्यनुसारं च भिन्नं भवितुम् अर्हति।';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'विपण्य-मध्यमानात् $percent% न्यूनम्';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'विपण्य-मध्यमानात् $percent% अधिकम्';
  }

  @override
  String get assistantInputHint =>
      'आङ्ग्लभाषायां वा मलयालभाषायां किमपि पृच्छतु...';

  @override
  String get assistantSendSemantic => 'सहायकाय सन्देशं प्रेषयतु';

  @override
  String get assistantThinking => 'चिन्त्यते...';

  @override
  String get assistantClearChat => 'संवादं स्वच्छीकरोतु';

  @override
  String get assistantError =>
      'सहायकः अधुना उत्तरं दातुं न शक्तवान्। कृपया पुनः प्रयतताम्।';

  @override
  String get assistantWelcome =>
      'नमस्कारः! अहं भवतः कृते समीपस्थानि विज्ञापनानि अन्वेष्टुं, उचितमूल्यं परीक्षितुं, अलर्ट् च स्थापयितुं शक्नोमि।';

  @override
  String get assistantSuggestionNearby => 'समीपे स्कूटर्स् अन्विष्यताम्';

  @override
  String get assistantSuggestionFairPrice => 'किम् एतत् मूल्यम् उचितम् अस्ति?';

  @override
  String get assistantSuggestionAlert => 'मूल्यं न्यूनं चेत् मां सूचयतु';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count समानाः विज्ञापनाः लब्धाः',
      one: '1 समानः विज्ञापनः लब्धः',
      zero: 'कोऽपि समानः विज्ञापनः न लब्धः',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'अनुमोदनं प्रतीक्षते';

  @override
  String get agentActionStatusApproved => 'अनुमोदितम्';

  @override
  String get agentActionStatusRejected => 'अस्वीकृतम्';

  @override
  String get agentActionStatusExpired => 'समाप्तम्';

  @override
  String get agentActionStatusExecuted => 'सम्पन्नम्';

  @override
  String get agentActionConfirmApprove => 'किम् एतत् AI कार्यम् अनुमोद्यताम्?';

  @override
  String get agentActionConfirmReject => 'किम् एतत् AI कार्यम् अस्वीक्रियताम्?';

  @override
  String get agentActionEmpty => 'भवतः अनुमोदनाय कोऽपि AI कार्यः न लम्बितः।';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName द्वारेण याचितम्';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time मध्ये समाप्तं भविष्यति';
  }

  @override
  String get agentActionHitlNotice =>
      'संयोजितानां AI सहायकानां लेखन-कार्येभ्यः सर्वदा भवतः प्रत्यक्षम् अनुमोदनम् आवश्यकम्।';

  @override
  String get boostTitle => 'विज्ञापनं बूस्ट् करोतु';

  @override
  String get boostSubtitle =>
      'प्रचारित-स्थानेन समीपे अधिकान् क्रेतॄन् प्राप्नोतु।';

  @override
  String get boostPlan3Days => '3-दिवस बूस्ट्';

  @override
  String get boostPlan7Days => '7-दिवस बूस्ट्';

  @override
  String get boostPlanTop7Days => 'शीर्षस्थानम् (7 दिवसाः)';

  @override
  String get boostCheckoutCta => 'भुगतानाय अग्रे गच्छतु';

  @override
  String get boostActiveLabel => 'बूस्ट् सक्रियम्';

  @override
  String boostExpiresOn(String date) {
    return 'बूस्ट् $date दिनांकं समाप्यते';
  }

  @override
  String get boostFairnessCapNote =>
      'निष्पक्षता-सीमा: प्रतिपृष्ठम् अधिकतमं 2 प्रचारितानि विज्ञापनानि।';

  @override
  String get nudgePriceDropTitle => 'मूल्य-न्यूनीकरण-सूचनम्';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'अधिकान् समीपस्थान् क्रेतॄन् आक्रष्टुं स्वमूल्यं $suggestedPrice पर्यन्तं न्यूनं करोतु।';
  }

  @override
  String get nudgePriceDropApply => 'मूल्यं प्रयुञ्ज्यात्';

  @override
  String get nudgePriceDropDismiss => 'अपेक्षितम्';

  @override
  String get scamShieldTitle => 'छल-सुरक्षा चेतावनी';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox मध्ये सुरक्षितः तिष्ठतु। वस्तुं दृष्ट्वा पूर्वं कदापि अग्रिमं भुगतानि मा करोतु OTP वा मा विभजतु।';

  @override
  String get scamShieldOffPlatformPayment =>
      'ऐप्-बहिः अथवा सन्दिग्ध-लिङ्क् द्वारा भुगतानाय अनुरोधेभ्यः सावधानः भवतु।';

  @override
  String get scamShieldOtpWarning =>
      'कस्मैचिदपि स्वस्य OTP, UPI PIN, वा बैङ्क्-विवरणानि कदापि मा विभजतु।';

  @override
  String get scamShieldAdvanceWarning =>
      'असत्यापित-वस्तुभ्यः अग्रिम-निक्षेपं वा कूरियर्-शुल्कं प्रेषयितुं परिहरतु।';

  @override
  String get scamShieldReportButton => 'सन्दिग्ध-गतिविधिं सूचयतु';

  @override
  String get scamShieldSafetyTipsButton => 'सुरक्षा-सूचनाः';

  @override
  String get scamShieldDismissButton => 'अवगतम्';

  @override
  String get quietHoursTitle => 'शान्त-समयः';

  @override
  String get quietHoursSubtitle => 'विश्रामसमये अनावश्यक-सूचनाः मूकं करोतु।';

  @override
  String get quietHoursToggleLabel => 'शान्त-समयं सक्रियं करोतु';

  @override
  String get quietHoursStartLabel => 'आरम्भ-समयः';

  @override
  String get quietHoursEndLabel => 'समाप्ति-समयः';

  @override
  String quietHoursActiveHint(String time) {
    return '$time पर्यन्तं सूचनाः मूकाः सन्ति';
  }

  @override
  String get quietHoursSaved => 'शान्त-समयः अपडेट् कृतः।';

  @override
  String get lowDataModeTitle => 'न्यून-डेटा मोड्';

  @override
  String get lowDataModeSubtitle =>
      'मन्द-संयोजनेषु मोबैल-डेटा उपयोगं न्यूनं करोतु।';

  @override
  String get lowDataModeToggleLabel => 'न्यून-डेटा मोडं सक्रियं करोतु';

  @override
  String get lowDataModeDescription =>
      'न्यून-रिज़ॉल्यूशन् चित्राणि लोड् करोति, वीडियो ऑटोप्ले निष्क्रियं करोति, मानचित्र-टाइल्स् अधिककालं रक्षति च।';

  @override
  String get oauthClientsTitle => 'संयोजिताः AI सहायकाः';

  @override
  String get oauthClientsSubtitle =>
      'स्वस्य Sell-Ox खातेन सह संयोजितानि बाह्य-ऐप्स् प्रबन्धयतु।';

  @override
  String get oauthClientsEmpty => 'अद्यापि कोऽपि AI सहायकः संयोजितः नास्ति।';

  @override
  String get oauthClientDisconnect => 'वियोजयतु';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return 'किं $clientName वियोज्यताम्? तस्य भवतः खाते प्रवेशः तत्क्षणं समाप्तः भविष्यति।';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'अन्तिमः उपयोगः $time';
  }

  @override
  String get oauthScopeWriteBadge => 'लेखन-अधिकारः';

  @override
  String get oauthScopeListingsWrite => 'विज्ञापनानां प्रारूपं सम्पादनं च';

  @override
  String get oauthScopeOffersWrite => 'प्रस्तावान् सज्जीकरोतु';

  @override
  String get oauthScopeAlertsWrite => 'अलर्ट् प्रबन्धयतु';

  @override
  String get videoTitle => 'लघु-वीडियो';

  @override
  String get videoAddButton => 'लघु-वीडियो योजयतु';

  @override
  String get videoRecordButton => 'वीडियो रिकॉर्ड् करोतु';

  @override
  String get videoPickButton => 'गैलरीतः चिनोतु';

  @override
  String videoDurationLimitHint(int seconds) {
    return '$seconds से. पर्यन्तं लघु-वीडियो';
  }

  @override
  String get videoUploading => 'वीडियो अपलोड् भवति...';

  @override
  String get videoProcessing => 'वीडियो प्रसंस्क्रियते...';

  @override
  String get videoReady => 'वीडियो सज्जम्';

  @override
  String get videoRemoveButton => 'वीडियो अपनयतु';

  @override
  String get videoPlaySemantic => 'वीडियो चालयतु';

  @override
  String get videoPauseSemantic => 'वीडियो स्थगयतु';

  @override
  String get videoMuteSemantic => 'वीडियो मूकं करोतु';

  @override
  String get videoUnmuteSemantic => 'वीडियो ध्वनिं करोतु';

  @override
  String videoErrorTooLong(int seconds) {
    return 'वीडियो $seconds से. वा तस्मात् न्यूनं भवेत्।';
  }

  @override
  String get videoErrorUploadFailed =>
      'वीडियो अपलोड् विफलम्। कृपया पुनः प्रयतताम्।';

  @override
  String get languagePickerTitle => 'भाषां चिनोतु';

  @override
  String get languageSearchHint => 'भाषाम् अन्विष्यताम्';

  @override
  String get languageBetaBadge => 'बीटा';

  @override
  String get languageListingNote =>
      'विज्ञापनानि आङ्ग्लभाषायां लिखितानि सन्ति। श्रेण्यः लेबल् च भवतः भाषाम् अनुसरन्ति।';

  @override
  String get languageComingSoonHeader => 'शीघ्रम् आगमिष्यति';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language शीघ्रम् आगमिष्यति — अधुना $fallback दर्श्यते।';
  }

  @override
  String get agentActionsAppBarTitle => 'एजेण्ट् क्रिया-पेटी';

  @override
  String get agentActionsAll => 'सर्वे';

  @override
  String get agentActionsPending => 'प्रतीक्षारतानि';

  @override
  String get agentActionsApproved => 'अनुमोदितानि';

  @override
  String get agentActionsRejected => 'अस्वीकृतानि';

  @override
  String get agentActionsExpired => 'समाप्तानि';

  @override
  String get agentActionsEmptyState =>
      'अधुना अनुमोदनार्थं कापि एजेण्ट्-क्रिया नास्ति।';

  @override
  String get agentActionsApprove => 'अनुमोदयतु';

  @override
  String get agentActionsEditAndApprove => 'सम्पाद्य अनुमोदयतु';

  @override
  String get agentActionsReject => 'अस्वीकरोतु';

  @override
  String get agentActionsCancel => 'निरस्यतु';

  @override
  String get agentActionsRefresh => 'नवीकरोतु';

  @override
  String get agentActionsDismiss => 'निवारयतु';

  @override
  String get agentActionsStaleBannerTitle =>
      'क्रियायाः स्थितिः परिवर्तिता (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'अनुमोदनात् पूर्वं निरीक्ष्यतां सम्पाद्यतां च';

  @override
  String get agentActionsProposedChanges => 'प्रस्तावितानि परिवर्तनानि';

  @override
  String get agentActionsInvalidAmount => 'वैधं धनात्मकं INR मूल्यं प्रविशतु';

  @override
  String get agentActionsBefore => 'पूर्वम्';

  @override
  String get agentActionsAfter => 'पश्चात्';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count प्रतीक्षारतानि';
  }

  @override
  String get agentActionsCountdownExpired => 'समाप्तम्';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hours घं $minutes मि शेषाणि';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutes मि $seconds से शेषाणि';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$seconds से शेषाणि';
  }

  @override
  String get aiConnectAppBarTitle => 'स्वकीयम् AI योजयतु (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT अथवा Cursor मध्ये Sell-Ox उपयुज्यताम्';

  @override
  String get aiConnectHeroSubhead =>
      'Technopark समीपस्थभूखंडान् विषये AI पृच्छतु, द्विचक्रिकाः तुलयतु, वा सम्यग्मूल्यं तत्काले पश्यतु।';

  @override
  String get aiConnectTryAskingTitle => 'स्वकीयम् AI प्रष्टुं प्रयतताम्';

  @override
  String get aiConnectCopiedToast => 'क्लिप्बोर्डमध्ये प्रतिलिखितम्';

  @override
  String get aiConnectServerOnline => 'सर्वरः सज्जः';

  @override
  String get aiConnectServerOffline => 'सर्वरः असज्जः';

  @override
  String get aiConnectCopyUrl => 'URL प्रतिलिखतु';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'अद्य $used / $limit आह्वानानि ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'प्रतिदिनं 05:30 AM IST समये पुनः आरभ्यते';

  @override
  String get aiConnectShowOnceTitle =>
      'इदं टोकनं इदानीमेव प्रतिलिखतु — पुनः न दृश्यते';

  @override
  String get aiConnectShowOnceBody =>
      'भवतः सुरक्षायै Sell-Ox केवलम् एकदिशं SHA-256 हैश सङ्गृह्णाति।';

  @override
  String get aiConnectCopyToken => 'टोकनं प्रतिलिखतु';

  @override
  String get aiConnectDismiss => 'निराकरोतु';

  @override
  String get aiConnectConfigSnippetsTitle => '1-टैप् क्लायन्ट् विन्यास-अंशाः';

  @override
  String get aiConnectCopyConfig => 'विन्यासं प्रतिलिखतु';

  @override
  String get aiConnectPatSectionTitle => 'व्यक्तिगत-प्रवेश-टोकनानि (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT जनयतु';

  @override
  String get aiConnectNoTokensYet =>
      'अद्यापि टोकनानि न सन्ति। स्वकीयम् AI क्लायन्ट् योजयितुं केवलं पठनाय PAT जनयतु।';

  @override
  String get aiConnectRevoke => 'निरस्यतु';

  @override
  String get aiConnectRevokeAllTitle => 'सर्वम् AI प्रवेशं निरस्यतु';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'सर्वेषु AI क्लायन्ट् मध्ये सक्रिय-PAT टोकनानि तत्काले अमान्यानि करोतु।';

  @override
  String get aiConnectRevokeAllConfirmTitle =>
      'सर्वाणि AI टोकनानि निरस्यानि किम्?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'प्रत्येकं योजितम् AI क्लायन्ट् तत्काले प्रवेशं त्यक्ष्यति (401 UNAUTHORIZED)।';

  @override
  String get aiConnectCancel => 'रद्दं करोतु';

  @override
  String get aiConnectConfirm => 'निश्चिनोतु';

  @override
  String get aiConnectAuditTitle => 'MCP अंकेक्षण-लेख्यम्';

  @override
  String get aiConnectAuditEmpty =>
      'अद्यापि कापि AI उपकरण-क्रिया नास्ति — उपरि विन्यासः प्रतिलिख्य Sell-Ox विषये AI पृच्छतु!';

  @override
  String get aiConnectLoadMore => 'अधिकं दर्शयतु';

  @override
  String get aiConnectCreatePatTitle => 'व्यक्तिगत-प्रवेश-टोकनं रचयतु';

  @override
  String get aiConnectTokenLabel => 'टोकन-नाम';

  @override
  String get aiConnectTokenLabelHint => 'उदा. Claude Desktop गृहम्';

  @override
  String get aiConnectScopesLabel => 'परिधयः (प्रथमचरणं केवलं पठनाय)';

  @override
  String get aiConnectPhase2Badge => 'द्वितीयचरणम्';

  @override
  String get aiConnectExpiryLabel => 'अवधि-समाप्तिः';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days दिनानि';
  }

  @override
  String get aiConnectAllTools => 'सर्वाणि';

  @override
  String get aiConnectNeverUsed => 'कदापि न प्रयुक्तम्';

  @override
  String get aiConnectRefresh => 'पुनः लोड् करोतु';

  @override
  String get aiConnectConnectedOauthTitle => 'योजितानि OAuth 2.1 क्लायन्ट्';

  @override
  String get aiConnectScopeListingsReadLabel => 'सूचीः पठतु';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'सार्वजनिक-सूचीः अन्विष्यतु, अवलोकयतु, तुलयतु, परीक्षतु च।';

  @override
  String get aiConnectScopeMarketReadLabel => 'आपण-तथ्यानि पठतु';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'सम्यग्मूल्य-सीमाः, स्थानीय-मध्यमानि, मूल्य-प्रवृत्तयः च।';

  @override
  String get aiConnectScopeAccountReadLabel => 'मम खातं पठतु';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'स्वकीयानि रक्षितानि वस्तूनि, सूचनाः, सूची-सारांशान् च पश्यतु।';

  @override
  String get aiConnectScopeListingsWriteLabel => 'सूचीः लिखतु';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'सूचीः प्रारूपयतु, अद्यतनीकरोतु, प्रकाशयतु, वा विक्रीताः इति चिह्नितं करोतु (HITL अनुमोदनम्)।';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'सूचनाः प्रबन्धयतु';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'रक्षितानि अन्वेषणानि अवलोकन-सूची-वस्तूनि च रचयतु वा स्थगयतु।';

  @override
  String get aiConnectScopeOffersWriteLabel => 'प्रस्तावान् प्रेषयतु';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'भवतः स्पष्ट-अनुमोदनस्य पश्चात् प्रस्तावान् ददातु।';

  @override
  String get aiConnectStarterPlotsTitle => 'सर्वोत्तम-मूल्य-भूखंडाः';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'टेक्नोपार्क् कळक्कूट्टम् इत्यस्मात् 5 KM मध्ये ₹60 लक्षतः न्यूनानि सर्वोत्तम-मूल्य-निवास-भूखंडानि अन्विष्य प्रति cent मूल्यं तुलयतु।';

  @override
  String get aiConnectStarterScooterTitle => 'स्कूटर् मूल्य-परीक्षा';

  @override
  String get aiConnectStarterScooterPrompt =>
      'तिरुवनन्तपुरे ₹55,000 तः न्यूनाः Honda Activa सूचीः तुलयित्वा उत्तम-विक्रयान् दर्शयतु।';

  @override
  String get aiConnectStarterLaptopTitle => 'समीपे लैपटॉप् सौदाः';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'पट्टम् अथवा कौडियार् समीपे 16 GB RAM सह ₹45,000 तः न्यूनाः सत्यापिताः लैपटॉप् सूचयतु।';

  @override
  String get aiConnectOauthEmpty =>
      'अद्यापि कोऽपि योजितः OAuth 2.1 क्लायन्ट् नास्ति।';

  @override
  String get aiConnectOauthDisconnect => 'वियोजयतु';

  @override
  String get aiConnectOauthWriteNotice =>
      'लेखन-परिधिभ्यः भवतः स्पष्टम् HITL अनुमोदनम् आवश्यकम्।';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'सर्वदा पृच्छतु (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'प्रत्येकं लेखन-उपकरण-आह्वानं भवतः समीक्षायै लम्बितम् HITL प्रस्तावं रचयति।';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'न्यून-जोखिम-क्रियाः अनुमन्यताम् (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING एवं ASK_QUESTION स्वतः अनुमोदयति; उच्च-प्रभाव-लेखनेभ्यः तथापि अनुमोदनम् आवश्यकम्।';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'लेखनं कदापि न अनुमन्यताम् (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'अस्मात् MCP क्लायन्ट् तः सर्वाणि लेखन/परिवर्तन-आह्वानानि अवरुणद्धि (केवलं पठन-प्रवेशः)।';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName कृते MCP अनुमोदन-नीतिः';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP अनुमोदन-नीतिः';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'चेतावनी (NEVER_ALLOW): $clientName तः सर्वाणि लेखन-परिवर्तन-उपकरण-आह्वानानि HITL प्रस्तावान् विना तत्काले अस्वीकृतानि भविष्यन्ति।';
  }

  @override
  String get alertsTitle => 'रक्षितसन्धानम् एवं सूचनाः';

  @override
  String get alertsSettingsTooltip => 'सूचना-विकल्पाः';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit मध्ये $used सूचनाः उपयुक्ताः';
  }

  @override
  String get alertsQuotaReached =>
      'सूचनासीमा पूर्णा — अप्रयुक्तं सन्धानं लोपयतु अथवा उन्नतीकरोतु';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km परिधिः';
  }

  @override
  String get alertsPolygonBadge => 'रेखितं क्षेत्रम्';

  @override
  String alertsNewMatches(int count) {
    return '$count नूतनानि';
  }

  @override
  String get alertsPausedLabel => 'विरामितम्';

  @override
  String get alertsFrequencyInstant => 'तत्क्षणम्';

  @override
  String get alertsFrequencyDaily => 'दैनिकम्';

  @override
  String get alertsFrequencyWeekly => 'साप्ताहिकम्';

  @override
  String get alertsFrequencyOff => 'बन्दम्';

  @override
  String get alertsFrequencyUnknown => 'अज्ञातम्';

  @override
  String get alertsFrequencyInstantDesc => 'समानवस्तुप्राप्तौ तत्क्षणं सूचयतु।';

  @override
  String get alertsFrequencyDailyDesc => 'प्रतिदिनम् एकः सारांशः।';

  @override
  String get alertsFrequencyWeeklyDesc => 'प्रतिसप्ताहम् एकः सारांशः।';

  @override
  String get alertsFrequencyOffDesc => 'विरामितम् — कापि सूचना न प्रेष्यते।';

  @override
  String get alertsViewMatches => 'समानवस्तूनि पश्यतु';

  @override
  String get alertsShowOnMap => 'मानचित्रम्';

  @override
  String get alertsRename => 'नाम परिवर्तयतु';

  @override
  String get alertsRenameTitle => 'सूचनायाः नाम परिवर्तयतु';

  @override
  String get alertsNameFieldLabel => 'सूचनानाम';

  @override
  String get alertsDelete => 'लोपयतु';

  @override
  String get alertsDeleteTitle => 'रक्षितसन्धानं लोपयितव्यम् वा?';

  @override
  String get alertsDeleteMessage =>
      'अस्य सन्धानस्य सूचनाः पुनः न प्राप्स्यन्ते।';

  @override
  String get alertsSave => 'रक्षतु';

  @override
  String get alertsCancel => 'निरस्यतु';

  @override
  String get alertsEmptyTitle => 'कापि रक्षितसन्धानसूचना नास्ति';

  @override
  String get alertsEmptySubtitle =>
      'अन्वेषणम् अथवा अवलोकने छन्नं कृत्वा तत्क्षणसूचनार्थं \'सन्धानं रक्षतु\' इति नुदतु।';

  @override
  String get alertsExploreMap => 'मानचित्रम् अन्विष्यतु';

  @override
  String get alertsLoadError => 'रक्षितसन्धानानि प्राप्तुं न शक्यन्ते';

  @override
  String get alertsUpdateError => 'सूचनाम् अद्यतनं कर्तुं न शक्यते';

  @override
  String get alertsRetry => 'पुनः प्रयतताम्';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'बहुभुजक्षेत्रपूर्वदृश्यम् ($count कोणाः)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'क्षेत्रपूर्वदृश्यम्';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI सहायकः';

  @override
  String get assistantComposerHint =>
      'सूच्यः, उचितमूल्यम्, अथवा प्रस्तावविषये पृच्छतु...';

  @override
  String get assistantSend => 'प्रेषयतु';

  @override
  String get assistantStop => 'स्थगयतु';

  @override
  String get assistantAskAiTitle => 'AI पृच्छतु';

  @override
  String get assistantAskAiSubtitle =>
      'भवतः सक्रियविधिं, स्थानं, भाषां च जानाति।';

  @override
  String get assistantListingContextPrefix => 'सूची:';

  @override
  String get assistantClearScope => 'स्वच्छीकरोतु';

  @override
  String get assistantApprovalRequired => 'अनुमोदनम् आवश्यकम्';

  @override
  String get assistantApprove => 'अनुमोदयतु';

  @override
  String get assistantReject => 'अस्वीकरोतु';

  @override
  String get assistantApproved => 'अनुमोदितम्';

  @override
  String get assistantRejected => 'अस्वीकृतम्';

  @override
  String get assistantToolRunning => 'प्रचलति...';

  @override
  String get assistantToolDone => 'सम्पन्नम्';

  @override
  String get assistantToolFailed => 'विफलम्';

  @override
  String get assistantViewListing => 'पश्यतु';

  @override
  String get assistantRetry => 'पुनः प्रयतताम्';

  @override
  String get assistantStreaming => 'चिन्तयति...';

  @override
  String get assistantSendOfferLabel => 'प्रस्तावं प्रेषयतु';

  @override
  String get assistantAskSellerLabel => 'विक्रेतारं प्रश्नं पृच्छतु';

  @override
  String get assistantDefaultFairDealsLabel => 'समीपे उचितव्यवहाराः';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'मम समीपे इदानीम् उत्तमव्यवहारसूच्यः दर्शयतु।';

  @override
  String get assistantDefaultCompareLabel => 'उत्तमविकल्पान् तुलयतु';

  @override
  String get assistantDefaultComparePrompt =>
      'अस्मिन् विधौ प्रमुखानि 3 वस्तूनि मूल्येन गुणेन च तुलयतु।';

  @override
  String get assistantDefaultDraftOfferLabel => 'प्रस्तावं रचयतु';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'मया इष्टायै सूच्यै उचितं प्रस्तावं सज्जीकर्तुं साहाय्यं करोतु।';

  @override
  String get browseFilters => 'छाननानि';

  @override
  String get browseSort => 'क्रमः';

  @override
  String get browseMapView => 'मानचित्रम्';

  @override
  String get browseResetAll => 'सर्वं पुनः स्थापयतु';

  @override
  String get browseAllCategories => 'सर्वे';

  @override
  String get browseGridTooltip => 'जालक-दृश्यम्';

  @override
  String get browseListTooltip => 'सूची-दृश्यम्';

  @override
  String get browseEmptyTitle => 'एतेभ्यः छाननेभ्यः कोऽपि मेलः नास्ति';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'सम्प्रति $radiusKm KM मध्ये कापि सूची न लब्धा।';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'सम्प्रति $areaLabel मध्ये कापि सूची न लब्धा।';
  }

  @override
  String get browseAllIndiaLabel => 'सर्वं भारतम्';

  @override
  String get browseWidenRadius => 'क्षेत्रं विस्तारयतु';

  @override
  String get browseClearFilters => 'छाननानि स्वच्छं करोतु';

  @override
  String get browseRetry => 'पुनः प्रयतताम्';

  @override
  String get browseRetryLoadMore => 'अधिकं लोड् कर्तुं पुनः प्रयतताम्';

  @override
  String get browseEndOfFeed => 'भवता सर्वाः मेलिताः सूचीः दृष्टाः';

  @override
  String get browseOfflineBanner => 'ऑफ्लैन् — सङ्गृहीताः सूचीः दृश्यन्ते';

  @override
  String get browseErrorLoading => 'सम्प्रति सूचीः लोड् कर्तुं न शक्यते';

  @override
  String get browseSelectCategoryHint => 'अतिरिक्त-छाननेभ्यः उप-वर्गं चिनोतु';

  @override
  String browseResultsCount(int count) {
    return '$count परिणामः';
  }

  @override
  String get browseSortNewest => 'नवीनतमम्';

  @override
  String get browseSortNearest => 'निकटतमम्';

  @override
  String get browseSortPriceAsc => 'मूल्यम्: न्यूनात् अधिकम्';

  @override
  String get browseSortPriceDesc => 'मूल्यम्: अधिकात् न्यूनम्';

  @override
  String get browseSortRelevance => 'प्रासङ्गिकता';

  @override
  String get browseSortBestValue => 'सर्वोत्तमं मूल्यम्';

  @override
  String get browseSortMostSaved => 'सर्वाधिकं रक्षितम्';

  @override
  String get browseSortSubtitleBestValue =>
      'सम्यग्मूल्य-निर्णयेन, दूरेण, विश्वासेन च सन्तुलितम्';

  @override
  String get browseSortSubtitleNewest => 'नूतनतमं प्रकाशितं प्रथमम्';

  @override
  String get browseSortSubtitleNearest => 'निकटतमाः सूचीः प्रथमाः';

  @override
  String get browseSortSubtitlePriceAsc => 'न्यूनतमं मूल्यं प्रथमम्';

  @override
  String get browseSortSubtitlePriceDesc => 'अधिकतमं मूल्यं प्रथमम्';

  @override
  String get browseSortSubtitleRelevance => 'सर्वोत्तमः शब्द-मेलः प्रथमम्';

  @override
  String get browseSortSubtitleMostSaved => 'क्रेतृभिः सर्वाधिकं रक्षितम्';

  @override
  String get browseRailRecentlyViewed => 'सद्यः दृष्टम्';

  @override
  String get browseRailBecauseYouSaved => 'यतः भवता रक्षितम्';

  @override
  String get browseReset => 'पुनः स्थापयतु';

  @override
  String get browseDistanceAndArea => 'दूरं क्षेत्रं च';

  @override
  String get browseOffAnyArea => 'बन्दम् (कोऽपि प्रदेशः)';

  @override
  String get browseListingType => 'सूची-प्रकारः';

  @override
  String get browseListingTypeSale => 'विक्रयः';

  @override
  String get browseListingTypeRent => 'भाटकम्';

  @override
  String get browseListingTypeFree => 'निःशुल्कम्';

  @override
  String get browseCondition => 'स्थितिः';

  @override
  String get browseByCategory => 'वर्गेण अन्वेषणम्';

  @override
  String get browsePickSubCategoryHint =>
      'अधिक-विशिष्ट-छाननेभ्यः उप-वर्गं चिनोतु';

  @override
  String get browseApplyFilters => 'छाननानि प्रयुञ्जीताम्';

  @override
  String get browseDistance => 'दूरम्';

  @override
  String compareTitleWithCount(int count) {
    return 'तुलना ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'मापदण्डः';

  @override
  String get compareDiffOnlyLabel => 'केवलं भेदान् दर्शयतु';

  @override
  String get compareCrossModeWarning =>
      'भिन्न-प्रकारेषु वस्तूनां तुलना क्रियते — समानं मूल्यं, दूरी, विश्वसनीयता-मापदण्डाः च दर्श्यन्ते।';

  @override
  String get compareMaxFourToast =>
      'एकस्मिन् समये अधिकतमं 4 वस्तूनां तुलना शक्या';

  @override
  String get compareCrossModeToast => 'भिन्न-प्रकारात् वस्तु योजितम्';

  @override
  String get compareCopyAiPrompt => 'AI प्रॉम्प्ट् प्रतिलिप्यताम्';

  @override
  String get comparePromptCopied =>
      'Claude / ChatGPT कृते प्रॉम्प्ट् प्रतिलिपितः';

  @override
  String get compareClearTray => 'रिक्तीकरोतु';

  @override
  String get compareEmptyTitle => 'पार्श्वतः तुलनायै 2 तः 4 विज्ञापनानि चिनुत';

  @override
  String get compareEmptySubtitle =>
      'अत्र योजयितुं कस्मिन्नपि विज्ञापने तुलना-चिह्नं स्पृशतु।';

  @override
  String get compareBrowseListings => 'विज्ञापनानि पश्यन्तु';

  @override
  String get compareRetry => 'पुनः प्रयतन्ताम्';

  @override
  String get compareLoadError => 'तुलना-सारणीं आनेतुं न शक्यते';

  @override
  String get compareRowPrice => 'मूल्यम्';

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
  String get compareRowLocality => 'स्थानम्';

  @override
  String get compareRowSeller => 'विक्रेता';

  @override
  String get compareRowVerdict => 'उचितमूल्यम्';

  @override
  String get compareBestBadge => 'सर्वोत्तमम्';

  @override
  String get compareSoldBadge => 'विक्रीतम्';

  @override
  String get dealsTitle => 'व्यवहाराः';

  @override
  String get dealsRoleAll => 'सर्वे';

  @override
  String get dealsRoleBuying => 'क्रयणम्';

  @override
  String get dealsRoleSelling => 'विक्रयणम्';

  @override
  String get dealsStatusOpen => 'सक्रियम्';

  @override
  String get dealsStatusArchived => 'संगृहीतम्';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'चयनम्: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count प्रतीक्षितानि AI अनुमोदनानि',
      one: '1 प्रतीक्षितः AI अनुमोदनः',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'समीक्षा';

  @override
  String get dealsEmptyAllTitle => 'अद्यापि कोऽपि संवादः नास्ति';

  @override
  String get dealsEmptyAllSubtitle =>
      'क्रयणाय वा विक्रयणाय कस्मात् अपि समीपस्थ-सूचनायाः संवादं प्रारभत।';

  @override
  String get dealsEmptyBuying => 'अद्यापि क्रयण-संवादाः न सन्ति';

  @override
  String get dealsEmptySelling => 'अद्यापि विक्रयण-संवादाः न सन्ति';

  @override
  String get dealsEmptyArchived => 'संगृहीताः संवादाः न सन्ति';

  @override
  String get dealsExploreNearby => 'समीपे अन्विष्यताम्';

  @override
  String get dealsArchivedToast => 'संवादः संगृहीतः';

  @override
  String get dealsUndo => 'पूर्ववत्';

  @override
  String get dealsArchive => 'संवादं संग्रहयतु';

  @override
  String get dealsBlockUser => 'उपयोक्तारं अवरुध्यतु';

  @override
  String get dealsReport => 'सूचयतु';

  @override
  String get dealsMarkSold => 'विक्रीतम् इति चिह्नयतु';

  @override
  String get dealsBlockedBanner =>
      'अस्मिन् संवादे भवान् पुनः सन्देशं प्रेषयितुं न शक्नोति।';

  @override
  String get dealsBlockConfirmTitle => 'किम् अयं उपयोक्ता अवरोधनीयः?';

  @override
  String get dealsReportSubmitted => 'सूचना प्रेषिता। धन्यवादः।';

  @override
  String get dealsCancel => 'निरस्यतु';

  @override
  String get dealsConfirm => 'पुष्टयतु';

  @override
  String get dealsSubmit => 'प्रेषयतु';

  @override
  String get dealsRetry => 'पुनः प्रयतताम्';

  @override
  String get dealsTapToRetry => 'पुनः प्रयत्नाय स्पृशतु';

  @override
  String get dealsTypeMessageHint => 'सन्देशं लिखतु...';

  @override
  String get dealsTypingLabel => 'लिखति...';

  @override
  String get dealsPhotoLabel => 'चित्रम्';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox मध्ये सुरक्षिततया संवादं प्रारभत';

  @override
  String get dealsScamWarningDefault =>
      'सुरक्षा-सूचना: कदापि अग्रिमधनं मा ददातु अथवा OTP/देयक-QR मा विभजतु।';

  @override
  String get dealsLoadError => 'संवादाः लोड् कर्तुं न अशक्यन्त';

  @override
  String get dealsReconnecting => 'प्रत्यक्ष-संवादः पुनः संयोज्यते...';

  @override
  String get dealsQuickReplySeller1 => 'आम्, इदम् अद्यापि उपलब्धम् अस्ति!';

  @override
  String get dealsQuickReplySeller2 => 'भवान् कदा निरीक्षितुम् इच्छति?';

  @override
  String get dealsQuickReplySeller3 => 'किञ्चित् मोलभावः सम्भवः';

  @override
  String get dealsQuickReplySeller4 =>
      'समीपस्थे सार्वजनिक-स्थाने मिलितुं शक्नुमः';

  @override
  String get dealsQuickReplyBuyer1 => 'किम् इदम् अद्यापि उपलब्धम् अस्ति?';

  @override
  String get dealsQuickReplyBuyer2 => 'भवतः उत्तमं मूल्यं किम् अस्ति?';

  @override
  String get dealsQuickReplyBuyer3 => 'किं वयम् अद्य मिलितुं शक्नुमः?';

  @override
  String get dealsQuickReplyBuyer4 =>
      'किं भवान् अधिकानि चित्राणि प्रेषयितुं शक्नोति?';

  @override
  String get dealsAiApprovals => 'AI अनुमोदनानि';

  @override
  String get dealsFocusAddedToast => 'मुख्य-ध्यान-व्यवहारेषु नीतः';

  @override
  String get dealsFocusRemovedToast => 'मुख्य-ध्यान-व्यवहारेभ्यः निष्कासितः';

  @override
  String get dealsOutOfFocusAddedToast => 'ध्यानात् बहिः व्यवहारेषु नीतः';

  @override
  String get dealsOutOfFocusRemovedToast => 'सर्वेषु संवादेषु पुनः स्थापितः';

  @override
  String get dealsAllConversations => 'सर्वे संवादाः';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'मुख्य-ध्यान-व्यवहाराः ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'मुख्य-ध्यान-व्यवहाराः · अत्र स्थापयितुं ☆ स्पृशतु';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'ध्यानात् बहिः व्यवहाराः ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'गोप्यः रिले-दूरवाणी-सेतुः सज्जः ($scheme: relay)';
  }

  @override
  String get dealsOfferAmountLabel => 'प्रस्तावराशिः (INR)';

  @override
  String get dealsOfferNoteLabel => 'विनिमय- वा संग्रहण-टिप्पणी (ऐच्छिकी)';

  @override
  String get dealsNoSafeMeetSpots =>
      'अस्य स्थानस्य कृते सुरक्षित-मिलन-स्थानानि अद्यापि न लब्धानि।';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI द्वारा भवतः समीपे सुरक्षित-मिलन-स्थानानि अन्विष्यन्ते...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'सूचना-क्षेत्रस्य समीपे सूचितम्: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'भवतः समीपे सूचितम्: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'मिलन-टिप्पणी (ऐच्छिकी)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot सन्दर्शनं प्रस्तावयतु';

  @override
  String get dealsIdVerified => 'परिचयः सत्यापितः';

  @override
  String get dealsVerifiedDealer => 'सत्यापितः विक्रेता';

  @override
  String get dealsPhoneVerified => 'दूरवाणी सत्यापिता';

  @override
  String get dealsMakeOffer => 'प्रस्तावं करोतु';

  @override
  String get dealsScheduleVisit => 'सन्दर्शनं नियोजयतु';

  @override
  String get dealsStageToggle => 'व्यवहार-चरणम्';

  @override
  String get dealsIcsCopied =>
      'पञ्चाङ्ग-आह्वानम् (.ics) क्लिपबोर्डे प्रतिलिखितम्';

  @override
  String get dealsSafetySummaryCopied =>
      'सुरक्षा-यात्रा-सारांशः साझीकरणायाः प्रतिलिखितः';

  @override
  String get dealsOfferAccepted => 'स्वीकृतः';

  @override
  String get dealsOfferDeclined => 'अस्वीकृतः';

  @override
  String get dealsOfferWithdrawn => 'प्रत्याहृतः';

  @override
  String get dealsOfferExpired => 'कालबाधितः';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours घं. $minutes मि. मध्ये समाप्तः';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes मि. मध्ये समाप्तः';
  }

  @override
  String get dealsScamBannerTitle =>
      'सुरक्षिताः तिष्ठन्तु — कदापि अग्रिमधनं मा ददतु';

  @override
  String get dealsScamBannerBody =>
      'कदापि UPI अग्रिमधनं मा प्रेषयतु, धनप्राप्त्यर्थं देयक-QR मा स्कैन् करोतु, OTP कूटान् मा विभजतु।';

  @override
  String get dealsSpotPoliceAid => 'आरक्षि-सहायता-स्थानम्';

  @override
  String get dealsSpotMetro => 'मेट्रो-स्थानकम्';

  @override
  String get dealsSpotMall => 'वाणिज्य-संकुलम्';

  @override
  String get dealsSpotTechparkGate => 'टेक्पार्क-द्वारम्';

  @override
  String get dealsSpotFuelStation => 'ईन्धन-केन्द्रम्';

  @override
  String get dealsSpotPublicLandmark => 'सार्वजनिक-स्थलम्';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters मी.';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km km';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox सुरक्षा-यात्रा-सारांशः\n• वस्तु: $listingTitle\n• मिलनम्: $counterpartyName\n• समयः: $formattedIst\n• स्थानम्: $location$spotTag\n• स्थितिः: $status\nसुरक्षा-स्मरणम्: सार्वजनिक/CCTV क्षेत्रेषु मिलन्तु। कदापि UPI अग्रिमधनं मा ददतु अथवा OTP मा विभजतु।';
  }

  @override
  String get dealsTimelineInquiry => 'पृच्छा';

  @override
  String get dealsTimelineNegotiating => 'वार्तालापः';

  @override
  String get dealsTimelineVisitScheduled => 'सन्दर्शनं नियोजितम्';

  @override
  String get dealsTimelineAgreed => 'सहमतम्';

  @override
  String get dealsTimelineCompleted => 'पूर्णम्';

  @override
  String get dealsChatOnly => 'केवलं संवादः';

  @override
  String get dealsMaskedCall => 'गोप्य-दूरवाणी';

  @override
  String get dealsCallsDisabledSemantics =>
      'दूरवाणी निषेधिता — केवलं संवाद-विधिः';

  @override
  String get dealsMaskedCallSemantics => 'गोपनीयता-सुरक्षितां दूरवाणीं करोतु';

  @override
  String get dealsSafetyWarningLabel => 'सुरक्षा-सूचना';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'व्यवहार-प्रगति-चरणम्: $stage';
  }

  @override
  String get dealsTimelineTitle => 'व्यवहार-समयरेखा';

  @override
  String get dealsCancelled => 'निरस्तम्';

  @override
  String get dealsOfferDraft => 'प्रारूप-प्रस्तावः';

  @override
  String get dealsOfferYours => 'भवतः प्रस्तावः';

  @override
  String get dealsOfferReceived => 'प्राप्तः प्रस्तावः';

  @override
  String get dealsOfferSend => 'प्रस्तावं प्रेषयतु';

  @override
  String get dealsOfferAccept => 'स्वीकरोतु';

  @override
  String get dealsOfferCounter => 'प्रतिप्रस्तावः';

  @override
  String get dealsOfferDecline => 'अस्वीकरोतु';

  @override
  String get dealsOfferWithdraw => 'प्रत्याहरतु';

  @override
  String get dealsVisitConfirmed => 'पुष्टितम्';

  @override
  String get dealsVisitNoShow => 'अनुपस्थितः';

  @override
  String get dealsVisitCompleted => 'पूर्णम्';

  @override
  String get dealsVisitRescheduled => 'पुनर्नियोजितम्';

  @override
  String get dealsVisitProposed => 'प्रस्तावितम्';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'चयनितं SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'पुष्टीकरणानन्तरं सटीकसङ्केतः दृश्यते';

  @override
  String get dealsPrivacyHidden =>
      'सन्दर्शनस्य पुष्टीकरणपर्यन्तं सटीकसङ्केतः गुप्तः अस्ति';

  @override
  String get dealsVisitScheduleLabel => 'सन्दर्शन-समयसारिणी';

  @override
  String get dealsVisitScheduledTitle => 'नियोजितं सन्दर्शनम्';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'कारणम्: $reason';
  }

  @override
  String get dealsVisitConfirm => 'सन्दर्शनं पुष्टयतु';

  @override
  String get dealsVisitReschedule => 'पुनर्नियोजयतु';

  @override
  String get dealsVisitAddToCalendar => 'पञ्चाङ्गे योजयतु (.ics)';

  @override
  String get dealsVisitShareSafety => 'सुरक्षा-यात्रां विभजतु';

  @override
  String get exploreListView => 'सूची-दृश्यम्';

  @override
  String get exploreSearchThisArea => 'अस्मिन् क्षेत्रे अन्विष्यताम्';

  @override
  String get exploreMoreFilters => 'अधिकम्';

  @override
  String get exploreAllSubCategories => 'सर्वम्';

  @override
  String get exploreMyLocation => 'मम स्थानम्';

  @override
  String get exploreRadiusTitle => 'अन्वेषण-दूरत्वं क्षेत्रं च';

  @override
  String get exploreApplyRadius => 'प्रयुज्यताम्';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'समग्र-भारतम्';

  @override
  String get exploreStateScopeLabel => 'राज्यम्';

  @override
  String get exploreSelectStateHint => 'राज्यं चिनुत';

  @override
  String get exploreHideBannerTooltip => 'गोप्यताम्';

  @override
  String get exploreSearchAllIndia => 'समग्र-भारते अन्विष्यताम्';

  @override
  String exploreWidenToKm(int km) {
    return '$km km यावत् विस्तार्यताम्';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'अन्तर्जालरहितम् — संरक्षितं क्षेत्रं प्रदर्श्यते';

  @override
  String get exploreEmptyTitle =>
      'अधुना अस्मिन् क्षेत्रे कोऽपि विज्ञापनः नास्ति';

  @override
  String get exploreClearFilters => 'नियमान् निष्कासयतु';

  @override
  String exploreListingsInView(int count) {
    return 'दृश्ये $count विज्ञापनानि';
  }

  @override
  String get exploreExactPlotBoundary => 'भूखण्डस्य यथार्थ-सीमा';

  @override
  String get exploreApproximatePrivacyRing => 'अनुमानितं स्थानम्';

  @override
  String get exploreRetry => 'पुनः प्रयतताम्';

  @override
  String get exploreErrorLoadingMap =>
      'अधुना मानचित्र-परिणामाः अद्यतनीकर्तुं न शक्ताः';

  @override
  String get exploreTechnoparkFallbackHint =>
      'टेक्नोपार्क् क्षेत्रं प्रदर्श्यते';

  @override
  String get explorePriceVerdictGood => 'उत्तमं मूल्यम्';

  @override
  String get explorePriceVerdictFair => 'समुचितं मूल्यम्';

  @override
  String get explorePriceVerdictHigh => 'उच्चं मूल्यम्';

  @override
  String get explorePriceVerdictUnknown => 'अनुमानं नास्ति';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'भवतः स्थानं केन्द्रितुं यन्त्रस्य GPS सेवां चालयतु।';

  @override
  String get exploreGpsPermissionBlocked =>
      'समीपस्थानि विज्ञापनानि दर्शयितुं स्थान-अनुमतिं ददातु।';

  @override
  String get exploreGpsAcquireFailed => 'अधुना GPS स्थानं प्राप्तुं न शक्यते।';

  @override
  String get exploreSettings => 'विन्यासः';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'अस्य स्थानस्य कृते SafeMeetSpot अधुना न लब्धम्।';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI द्वारा भवतः समीपे SafeMeetSpot अन्विष्यते...';

  @override
  String get exploreLassoAreaApplied =>
      'इष्टं बहुभुज-क्षेत्रम् अन्वेषणे प्रयुक्तम्';

  @override
  String get exploreClusterFree => 'निःशुल्कम्';

  @override
  String get exploreDistance => 'दूरत्वम्';

  @override
  String get exploreHeatmap => 'मूल्य-तापत्रम्';

  @override
  String get exploreDrawArea => 'क्षेत्रं लिखतु';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI पृच्छतु';

  @override
  String get exploreZoomToPlot => 'भूखण्डं विस्तारयतु';

  @override
  String get exploreZoomToAd => 'विज्ञापनं विस्तारयतु';

  @override
  String get exploreZoomBack => 'पुनः संकोचयतु';

  @override
  String get exploreZoomInBannerTitle =>
      'अस्मिन् विशाले क्षेत्रे अत्यधिकानि विज्ञापनानि सन्ति';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount मध्ये $shownCount विज्ञापनानि प्रदर्श्यन्ते। सर्वाणि स्पष्टं द्रष्टुं समीपं नयतु।';
  }

  @override
  String get exploreDismiss => 'तिरस्करोतु';

  @override
  String get exploreZoomIn => 'समीपं नयतु';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'सर्वं पश्यतु ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'मूल्य-तापत्रम्';

  @override
  String get exploreHeatmapLow => 'न्यूनम्';

  @override
  String get exploreHeatmapHigh => 'उच्चम्';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'गोपनीयतायै $suppressedCount क्षेत्राणि गोपितानि (< $threshold तुलनाः)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return '$threshold+ तुलनायुक्त-क्षेत्रेभ्यः एव प्रदर्श्यते';
  }

  @override
  String get exploreHeatmapHideOverlay => 'आवरणं गोपयतु';

  @override
  String get exploreHeatmapShowOverlay => 'आवरणं दर्शयतु';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'क्षेत्रं चितम् ($count बिन्दवः)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'मानचित्रे क्षेत्रं लिखतु ($count बिन्दवः)';
  }

  @override
  String get exploreLassoUndo => 'पूर्ववत्';

  @override
  String get exploreLassoCloseShape => 'आकृतिं बध्नातु';

  @override
  String get exploreLassoClear => 'मार्जयतु';

  @override
  String get exploreLassoSaveArea => 'इदं क्षेत्रं रक्षतु';

  @override
  String get exploreSafeMeetSpotSemantics => 'SafeMeetSpot चिनुत';

  @override
  String get exploreSafeMeetSpotHeader => 'भवतः समीपे SafeMeetSpot';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV अथवा सुरक्षा-युक्तं सुप्रकाशितं सार्वजनिकं स्थानं चिनुत।';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'अनेन नियमेन सह कोऽपि SafeMeetSpot न मिलति।';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'निष्क्रियम् (मानचित्र-क्षेत्रम्)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox मध्ये गृहीतम्';

  @override
  String get listingNegotiable => 'मोलभावः शक्यः';

  @override
  String get listingOpenToExchange => 'विनिमयाय सज्जः';

  @override
  String get listingSoldBanner =>
      'एतद् वस्तु विक्रीतम्। अधः समानानि विज्ञापनानि पश्यन्तु।';

  @override
  String get listingReservedBanner => 'एतद् विज्ञापनं संप्रति आरक्षितम् अस्ति।';

  @override
  String get listingUnavailableTitle => 'एतद् विज्ञापनम् अधुना उपलब्धं नास्ति';

  @override
  String get listingBrowseNearby => 'समीपस्थं अन्विषन्तु';

  @override
  String get listingRetry => 'पुनः प्रयतन्ताम्';

  @override
  String get listingApproxLocationCaption =>
      'अनुमानितं क्षेत्रम् — विक्रेतुः सुरक्षायै सटीकं स्थानं गोपितम्';

  @override
  String get listingPlotBoundaryCaption => 'भूखण्डस्य सीमा';

  @override
  String get listingSpecificationsTitle => 'विशेषताः';

  @override
  String get listingDescriptionTitle => 'विवरणम्';

  @override
  String get listingSimilarListingsTitle => 'समानानि विज्ञापनानि';

  @override
  String get listingSellerCardTitle => 'विक्रेता';

  @override
  String get listingViewProfile => 'प्रोफ़ाइल् पश्यन्तु';

  @override
  String get listingChatWithSeller => 'विक्रेत्रा सह संवादः';

  @override
  String get listingSave => 'रक्षतु';

  @override
  String get listingSaved => 'रक्षितम्';

  @override
  String get listingReport => 'विज्ञापनस्य आक्षेपः';

  @override
  String get listingReportSubmitted => 'आक्षेपः प्रेषितः। धन्यवादः।';

  @override
  String get listingCancel => 'निरस्यतु';

  @override
  String get listingSubmit => 'प्रेषयतु';

  @override
  String get listingDetailsOptional => 'अतिरिक्तं विवरणम् (ऐच्छिकम्)';

  @override
  String get listingAreaConverterTitle => 'क्षेत्रफलं तथा एककमूल्यम्';

  @override
  String get listingEmiEstimatorTitle => 'अनुमानितः EMI गणकः';

  @override
  String get listingEmiMonthlyLabel => 'मासिकः EMI';

  @override
  String get listingDownPaymentLabel => 'प्रारम्भिकं भुगतानम्';

  @override
  String get listingInterestRateLabel => 'व्याजदरः';

  @override
  String get listingTenureLabel => 'अवधिः';

  @override
  String get listingGadgetCalloutsTitle => 'मुख्यविशेषताः';

  @override
  String get listingBatteryHealth => 'बैटरी स्वास्थ्यम्';

  @override
  String get listingBillAvailable => 'मूलबिलम्';

  @override
  String get listingBoxAvailable => 'मूलपेटिका';

  @override
  String get listingWarrantyLabel => 'वारंटी';

  @override
  String get listingPickupSizeLabel => 'पिकअप आकारः';

  @override
  String get listingReasonScam => 'कपटः / वञ्चना';

  @override
  String get listingReasonMisleading => 'भ्रामकं विवरणम्';

  @override
  String get listingReasonOffensive => 'अपमानजनकः विषयः';

  @override
  String get listingReasonOther => 'अन्यत्';

  @override
  String get listingAskQuestionTitle => 'सार्वजनिकं प्रश्नं पृच्छतु';

  @override
  String get listingAskQuestionHint =>
      'यथा: किं मूलबिलम् अथवा सेवा-इतिहासः उपलब्धः अस्ति?';

  @override
  String get listingPostQuestion => 'प्रश्नं प्रेषयतु';

  @override
  String get listingYou => 'भवन्तः';

  @override
  String get listingReasonProhibitedItem => 'निषिद्धं वस्तु';

  @override
  String get listingReasonWrongCategory => 'अशुद्धः वर्गः';

  @override
  String get listingReasonDuplicate => 'द्वितीयकं विज्ञापनम्';

  @override
  String get listingReasonAlreadySold => 'पूर्वमेव विक्रीतम्';

  @override
  String get listingReportSheetSubtitle =>
      'कारणं चिनुत। आक्षिप्तानि विज्ञापनानि तत्क्षणं भवतः सूचीतः गोप्यन्ते।';

  @override
  String get listingReportSubmitError =>
      'अधुना आक्षेपं प्रेषयितुं न शक्यते। कृपया पुनः प्रयतन्ताम्।';

  @override
  String get listingReportSubmittedTitle => 'आक्षेपः प्रेषितः';

  @override
  String get listingReportSubmittedHiddenBody =>
      'आक्षेपः प्रेषितः — एतद् विज्ञापनं भवतः सूचीतः गोपितम् अस्ति।';

  @override
  String get listingReportQuarantinedBody =>
      'एतद् विज्ञापनं सुरक्षा-परीक्षणाय अस्थायिरूपेण स्थगितम् अस्ति।';

  @override
  String get listingBlockSellerError => 'अधुना विक्रेतारं अवरोद्धुं न शक्यते।';

  @override
  String get listingBlockSeller => 'विक्रेतारम् अवरोधयतु';

  @override
  String get listingDone => 'सम्पन्नम्';

  @override
  String get listingSellerBlockedSnackbar =>
      'विक्रेता अवरुद्धः। अधुना तस्य विज्ञापनानि न दृश्यन्ते।';

  @override
  String get listingFallbackBandExplanation =>
      'समीपस्थेभ्यः समानेभ्यः विज्ञापनेभ्यः अनुमानितम्।';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'कुलमूल्यम्: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'कुलमूल्यम्: $qty कृते $exactTotal';
  }

  @override
  String get listingAskAi => 'AI पृच्छतु';

  @override
  String listingSellerSoldCount(int count) {
    return '$count विक्रीतानि';
  }

  @override
  String get listingPhoneVerified => 'दूरवाणी सत्यापिता';

  @override
  String get listingEmailVerified => 'ईमेल् सत्यापितम्';

  @override
  String get listingIdVerified => 'परिचयपत्रं सत्यापितम्';

  @override
  String get listingVerifiedDealer => 'सत्यापितः व्यापारी';

  @override
  String get listingVerified => 'सत्यापितम्';

  @override
  String get listingFairPriceWhy => 'किमर्थम्?';

  @override
  String get listingFairPriceWhyTitle => 'एतद् मूल्यं कथम् अनुमान्यते';

  @override
  String listingFairPriceComparables(int count) {
    return '$count तुलनायोग्यानि';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km परिधिः';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'गतेषु $days दिनेषु';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'मध्यममूल्यम्: $median';
  }

  @override
  String get listingGotIt => 'ज्ञातम्';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'मूल्य-इतिहासः ($count)';
  }

  @override
  String get listingPriceEventListed => 'सूचीबद्धम्';

  @override
  String get listingPriceEventDropped => 'मूल्यं न्यूनम् अभवत्';

  @override
  String get listingPriceEventRaised => 'मूल्यं वर्धितम्';

  @override
  String get listingPriceEventRelisted => 'पुनः सूचीबद्धम्';

  @override
  String get listingPriceEventStatusUpdated => 'स्थितिः अद्यतनीकृता';

  @override
  String listingQaTitle(int count) {
    return 'सार्वजनिकप्रश्नोत्तराणि ($count)';
  }

  @override
  String get listingQaEmpty =>
      'अद्यापि कोऽपि प्रश्नः नास्ति। विक्रेतारं सार्वजनिकं प्रश्नं पृच्छतु।';

  @override
  String get listingQaOwnerBadge => 'स्वामी';

  @override
  String get listingQaAskButton => 'प्रश्नं पृच्छतु';

  @override
  String get listingInspectedBadge => 'परीक्षितम्';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score परीक्षणबिन्दवः उत्तीर्णाः';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'सहभागी: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'परीक्षण-प्रतिवेदनं पश्यन्तु';

  @override
  String get meHubTitle => 'अहम्';

  @override
  String get meGuestTitle => 'Sell-Ox मध्ये स्वागतम्';

  @override
  String get meGuestSubtitle =>
      'सूचीः प्रकाशयितुं, मूल्यन्यूनतां द्रष्टुं, सुरक्षितं च संवदितुं प्रवेशं कुरुत।';

  @override
  String get meSignInCta => 'प्रवेशः / खातं रचयत';

  @override
  String get meEditProfile => 'सम्पादयतु';

  @override
  String get meEditProfileTitle => 'परिचयं सम्पादयतु';

  @override
  String get meDisplayNameLabel => 'प्रदर्शननाम';

  @override
  String get meSave => 'रक्षतु';

  @override
  String get meCancel => 'रद्दं करोतु';

  @override
  String get meViewPublicProfile => 'क्रेतृदृष्ट्या पश्यतु';

  @override
  String get mePhoneVerified => 'दूरवाणी';

  @override
  String get meEmailVerified => 'ईमेल';

  @override
  String get meIdVerified => 'परिचयः सत्यापितः';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge =>
      'सूचीः प्रकाशयितुं चलदूरवाणीसङ्ख्यां सत्यापयतु';

  @override
  String get meStatActive => 'सक्रियम्';

  @override
  String get meStatSold => 'विक्रीतम्';

  @override
  String get meStatRating => 'मूल्याङ्कनम्';

  @override
  String get meStatAvgReply => 'औसत उत्तरम्';

  @override
  String get meStatViews => 'दर्शनानि';

  @override
  String get meStatChats => 'संवादाः';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit सक्रियसूचीभ्यः $used उपयुक्ताः';
  }

  @override
  String get meQuotaFull =>
      'सक्रियसीमा पूर्णा — किञ्चित् विक्रीतं चिह्नयतु अथवा उन्नयतु';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP ऑनलाइन · $pats PATs · अद्य $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude अथवा Gemini संयोजयितुं स्पृशतु';

  @override
  String mePendingActions(int count) {
    return '$count अनुमोदनार्थं लम्बितम्';
  }

  @override
  String get meTileListings => 'मम सूच्यः';

  @override
  String get meTileReferrals => 'निर्देशः निःशुल्कः बूस्ट् च';

  @override
  String get meTileSaved => 'रक्षितम्';

  @override
  String get meTileAlerts => 'सूचनाः';

  @override
  String get meTileAi => 'स्वकीयम् AI संयोजयतु';

  @override
  String get meTileVerification => 'सत्यापनम्';

  @override
  String get meTileNotifications => 'अधिसूचनाः';

  @override
  String get meTileSettings => 'विन्यासाः';

  @override
  String get meTileAssistant => 'AI सहायकः';

  @override
  String get meTileAgentApprovals => 'एजेण्ट् कार्य-अनुमोदनानि';

  @override
  String get meReferralBannerTitle =>
      'मित्रं निर्दिशतु निःशुल्कं विज्ञापन-बूस्ट् च प्राप्नोतु';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'मासिकसीमा: $monthlyLimit विज्ञापनानि (+5 प्रतिमित्रम्) · $boostCredits निःशुल्कं 5-दिवसीय-बूस्ट्';
  }

  @override
  String get meMyListingsTitle => 'मम सूच्यः';

  @override
  String get meNewListing => 'नवीना सूची';

  @override
  String get meRetry => 'पुनः प्रयततु';

  @override
  String get meLoadError => 'सूच्यः आनेतुं न शक्यन्ते';

  @override
  String get meActionFailed => 'कार्यं विफलम्। कृपया पुनः प्रयततु।';

  @override
  String get meStatusActive => 'सक्रियम्';

  @override
  String get meStatusDraft => 'प्रारूपम्';

  @override
  String get meStatusPendingReview => 'समीक्षाधीनम्';

  @override
  String get meStatusPaused => 'स्थगितम्';

  @override
  String get meStatusReserved => 'आरक्षितम्';

  @override
  String get meStatusSold => 'विक्रीतम्';

  @override
  String get meStatusExpired => 'समाप्तम्';

  @override
  String get meStatusRemoved => 'निष्कासितम्';

  @override
  String get meStatusRejected => 'अस्वीकृतम्';

  @override
  String get meStatusUnknown => 'अज्ञातम्';

  @override
  String get meEmptyActive => 'अद्यापि कापि सक्रियसूची नास्ति';

  @override
  String get meEmptyDraft => 'किमपि प्रारूपं न रक्षितम्';

  @override
  String get meEmptyPendingReview => 'समीक्षाधीनं किमपि नास्ति';

  @override
  String get meEmptyPaused => 'स्थगिताः सूच्यः न सन्ति';

  @override
  String get meEmptyReserved => 'आरक्षिताः सूच्यः न सन्ति';

  @override
  String get meEmptySold => 'विक्रीतत्वेन चिह्नितानि वस्तूनि अत्र दृश्यन्ते';

  @override
  String get meEmptyExpired => 'समाप्ताः सूच्यः न सन्ति';

  @override
  String get meEmptyDefault => 'कापि सूची न लब्धा';

  @override
  String meExpiresInDays(int days) {
    return '$days दिनेषु समाप्यते';
  }

  @override
  String get meActionEdit => 'सम्पादयतु';

  @override
  String get meActionPublish => 'प्रकाशयतु';

  @override
  String get meActionPause => 'स्थगयतु';

  @override
  String get meActionResume => 'पुनः आरभतु';

  @override
  String get meActionReserve => 'आरक्षतु';

  @override
  String get meActionMarkSold => 'विक्रीतं चिह्नयतु';

  @override
  String get meActionRenew => 'नवीकरोतु';

  @override
  String get meActionRelist => 'पुनः सूचयतु';

  @override
  String get meActionReleaseReservation => 'आरक्षणं मुञ्चतु';

  @override
  String get meActionDuplicate => 'प्रतिलिपिं करोतु';

  @override
  String get meActionDelete => 'विलोपयतु';

  @override
  String get meActionBoost => 'बूस्ट्';

  @override
  String get meMarkSoldTitle => 'सूचीं विक्रीतत्वेन चिह्नयतु';

  @override
  String get meSoldOutsideOption => 'Sell-Ox बहिः विक्रीतम्';

  @override
  String get meSoldPriceLabel => 'विक्रयमूल्यम् (₹, ऐच्छिकम्)';

  @override
  String get meConfirmMarkSold => 'विक्रीतं पुष्टयतु';

  @override
  String get meDeleteTitle => 'इमां सूचीं विलोपयतु?';

  @override
  String get meDeleteMessage =>
      'इयं सूची अन्वेषणात् मानचित्रात् च निष्कास्यते।';

  @override
  String get meBatchDraftsButton => 'समूह-प्रारूपाणि';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title कृते $days-दिवसीयं निःशुल्कं निर्देश-बूस्ट् सक्रियम्!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'सशुल्कं बूस्ट् भुगतानं शीघ्रम् आगच्छति — निःशुल्कं बूस्ट् प्राप्तुं मित्राणि आमन्त्रयतु।';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count विक्रेतृ-प्रारूपाणि रचितानि';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'निर्देश-सङ्केतः $code प्रतिलिपितः!';
  }

  @override
  String get meReferralCodeInvalid =>
      'मान्यं निर्देश-सङ्केतं प्रविशतु (उदा. SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'निर्देश-सङ्केतः सफलतापूर्वकं प्रयुक्तः!';

  @override
  String get meReferralCodeApplyError => 'निर्देश-सङ्केतं प्रयोक्तुं न शक्यते।';

  @override
  String get meReferralLoadError => 'निर्देश-पुरस्कारान् आनेतुं न शक्यन्ते';

  @override
  String get meReferralMilestonesTitle => '3-चरणीयानि पुरस्कार-लक्ष्याणि';

  @override
  String get meReferralRecentTitle => 'नूतनाः निर्देशाः';

  @override
  String get meReferralHeroTitle =>
      'मित्राणि आमन्त्रयतु निःशुल्कं बूस्ट् च प्राप्नोतु';

  @override
  String get meReferralHeroSubtitle =>
      'यदा भवतः मित्राणि Sell-Ox मध्ये सम्मिल्य स्वदूरवाणीं सत्यापयन्ति, तदा प्रतिमित्रं +5 विज्ञापनानि/मासं (255 पर्यन्तं) प्रति तृतीयं मित्रं च 3 निःशुल्कं 5-दिवसीय-बूस्ट् प्राप्नोति!';

  @override
  String get meReferralYourCodeLabel => 'भवतः निर्देश-सङ्केतः';

  @override
  String get meReferralCopyCode => 'सङ्केतं प्रतिलिपतु';

  @override
  String get meReferralShareInviteLink => 'आमन्त्रण-लिङ्कं विभजतु';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp द्वारा विभजतु';

  @override
  String get meReferralLiveRewardsTitle => 'भवतः प्रत्यक्षाः पुरस्काराः';

  @override
  String get meReferralMonthlyAdLimitLabel => 'मासिक-विज्ञापन-सीमा';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / मासः';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '$expiry पर्यन्तं +$bonus/मासं बोनस् सक्रियम्';
  }

  @override
  String get meReferralBaseLimitSubtitle =>
      '5 विज्ञापनानि / मासः + प्रतिमित्रं 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'निःशुल्काः $days-दिवसीय-बूस्ट् क्रेडिट्';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count उपलब्धम्';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return '$total मध्ये प्राप्ताः';
  }

  @override
  String get meReferralVerifiedLabel => 'सत्यापिताः निर्देशाः';

  @override
  String meReferralJoinedCount(int count) {
    return '$count सम्मिलिताः';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count दूरवाणीसत्यापनार्थं लम्बितानि';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'दूरवाणी-सत्यापितानि मित्राणि';

  @override
  String get meReferralClaimTitle => 'मित्रस्य निर्देश-सङ्केतं दावयतु';

  @override
  String get meReferralClaimSubtitle =>
      'मित्रेण दत्तं SX-XXXXXX आमन्त्रण-सङ्केतं प्रविशतु।';

  @override
  String get meReferralCodeFieldLabel => 'निर्देश-सङ्केतः';

  @override
  String get meReferralApplyCode => 'सङ्केतं प्रयोक्तुम्';

  @override
  String meReferralReferredWith(String code) {
    return 'सङ्केतेन निर्दिष्टम्: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'उद्घाटितम् ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'प्रगतिशीलम् ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'अवरुद्धम्';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'चरणम् $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry पर्यन्तं सक्रियम्';
  }

  @override
  String get meReferralStatusVerified => 'सत्यापितम्';

  @override
  String get meReferralStatusPendingPhone => 'दूरवाणी लम्बिता';

  @override
  String get meBoostPlan3d => '3-दिवसीय-बूस्ट्';

  @override
  String get meBoostPlan7d => '7-दिवसीय-बूस्ट्';

  @override
  String get meBoostPlanTop7d => 'शीर्षस्थानम् (7 दिवसाः)';

  @override
  String get meComingSoon => 'शीघ्रम् आगच्छति';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'प्रचारिताः सूच्यः प्रतिपृष्ठं <= $maxPerPage इति सीमिताः सन्ति।';
  }

  @override
  String get mePromoted => 'प्रचारितम्';

  @override
  String get meBoostListing => 'सूचीं बूस्ट् करोतु';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'सशुल्कं बूस्ट् भुगतानम् · शीघ्रम् आगच्छति';

  @override
  String mePriceDropTitle(String amount) {
    return 'अधिकान् क्रेतॄन् प्राप्तुं मूल्यं $amount न्यूनं करोतु';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'परामृष्टम्: $suggested • $watchers दर्शकान् सूचयति।';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'परामृष्टमूल्यम्: $suggested';
  }

  @override
  String get mePriceDropApply => 'मूल्यन्यूनतां प्रयोक्तुम्';

  @override
  String get mePriceDropDismiss => 'निरस्यतु';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-दिवसीयं निःशुल्कं निर्देश-बूस्ट्';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'मित्राणि निर्दिश्य 5 निःशुल्कं 5-दिवसीय-विज्ञापन-बूस्ट् प्राप्नोतु!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'निःशुल्कम् · 1 बूस्ट् क्रेडिट् उपयुज्यते · $available अवशिष्टम्';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'भवतः विज्ञापनं $days पूर्णदिवसान् यावत् अन्वेषणे अवलोकने च सुवर्ण-प्रचारित-चिह्नं शीर्षस्थानं च प्राप्नोति।';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-दिवसीयं निःशुल्कं बूस्ट् सक्रियं करोतु';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'शीर्षस्थानीयदृश्यतायाः सह 5 निःशुल्कं 5-दिवसीय-प्रचारित-बूस्ट् प्राप्तुं 3 सत्यापितानि मित्राणि निर्दिशतु।';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 मित्राणि निर्दिष्टानि';
  }

  @override
  String get meReferralBoostShareNow => 'आमन्त्रण-लिङ्कम् अधुना विभजतु';

  @override
  String get meReferralBoostViewMilestones => 'निर्देश-लक्ष्याणि पश्यतु';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'सशुल्काः बूस्ट् योजनाः (3-दिवस / 7-दिवस / शीर्षस्थानम्)';

  @override
  String get meBatchQueueSemantics => 'विक्रेतृ-समूह-प्रारूप-समीक्षा-पङ्क्तिः';

  @override
  String get meBatchQueueTitle => 'समूह-प्रारूप-पङ्क्तिः';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'समूह-आयातः प्रति प्रस्तुतिं <= $max प्रारूपेषु सीमितः अस्ति ($total गृहीतानि)। अग्रे गन्तुं $excess निष्कासयतु।';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count चयनितम्';
  }

  @override
  String get meBatchQueueClearSelection => 'चयनं स्पष्टं करोतु';

  @override
  String get meBatchQueueSelectAll => 'सर्वाणि मान्यानि चिनोतु';

  @override
  String meBatchQueueMore(int count) {
    return '+$count अधिकानि प्रारूपाणि पङ्क्तौ सन्ति';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count प्रारूपाणि रचयतु';
  }

  @override
  String get meFunnelWindow7d => '7d';

  @override
  String get meFunnelWindow30d => '30d';

  @override
  String get meFunnelWindow90d => '90d';

  @override
  String get meFunnelStageViews => 'दर्शनानि';

  @override
  String get meFunnelStageSaves => 'रक्षितानि';

  @override
  String get meFunnelStageChats => 'संवादाः';

  @override
  String get meFunnelStageOffers => 'प्रस्तावाः';

  @override
  String get meFunnelStageDeals => 'व्यवहाराः';

  @override
  String get meFunnelSemantics => 'विक्रेतृ-फनेल-विश्लेषणम्';

  @override
  String get meFunnelTitle => 'विक्रेतृ-फनेल';

  @override
  String get notifTitle => 'सूचनाः';

  @override
  String get notifMarkAllRead => 'सर्वाः पठिताः इति चिह्नयतु';

  @override
  String get notifFilterAll => 'सर्वाः';

  @override
  String get notifFilterUnread => 'केवलं अपठिताः';

  @override
  String get notifEmptyTitle => 'सर्वाः सूचनाः पठिताः!';

  @override
  String get notifEmptySubtitle =>
      'सुरक्षित-अन्वेषणस्य, प्रस्तावानाम्, संवादानां च सूचनाः अत्र दृश्यन्ते।';

  @override
  String get notifLoadError => 'सूचनाः अद्यतनीकर्तुं न अशक्यन्त';

  @override
  String get notifMarkAllError => 'सूचनाः पठिताः इति चिह्नयितुं न अशक्यत';

  @override
  String get notifRetry => 'पुनः प्रयतताम्';

  @override
  String get notifActionOpenChat => 'संवादम् उद्घाटयतु';

  @override
  String get notifActionViewOffer => 'प्रस्तावं पश्यतु';

  @override
  String get notifActionViewVisit => 'सन्दर्शनं पश्यतु';

  @override
  String get notifActionReviewAction => 'कार्यं समीक्षतु';

  @override
  String get notifActionViewListing => 'सूचनां पश्यतु';

  @override
  String get notifActionViewAlerts => 'चेतावनीः पश्यतु';

  @override
  String get notifActionViewReview => 'समीक्षां पश्यतु';

  @override
  String get notifActionSecuritySettings => 'सुरक्षा-व्यवस्थाः';

  @override
  String get notifActionViewDetails => 'विवरणं पश्यतु';

  @override
  String savedTitle(int count) {
    return 'रक्षितानि ($count)';
  }

  @override
  String get savedCompareToggle => 'तुलना';

  @override
  String get savedAlertsTooltip => 'सूचनाः';

  @override
  String get savedToggleLayoutTooltip => 'विन्यासं परिवर्तयतु';

  @override
  String get savedCompareBanner =>
      'पार्श्वे तुलनां कर्तुं 2–4 विज्ञापनानि चिनोतु';

  @override
  String savedCompareCta(int count) {
    return 'तुलना ($count)';
  }

  @override
  String get savedCompareMaxToast => 'अधिकतमं 4 विज्ञापनानां तुलना शक्यते';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'रक्षणात् -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'पूर्वं $formatted';
  }

  @override
  String get savedStatusSold => 'विक्रीतम्';

  @override
  String get savedStatusExpired => 'कालातीतम्';

  @override
  String get savedStatusRemoved => 'अपाकृतम्';

  @override
  String get savedFindSimilar => 'सदृशम् अन्विष्यतु';

  @override
  String get savedRemove => 'अपसारयतु';

  @override
  String get savedRemovedToast => 'रक्षितेभ्यः अपसारितम्';

  @override
  String get savedUndo => 'पूर्ववत् करोतु';

  @override
  String get savedUnwatchError => 'रक्षितं वस्तु अद्यतनं कर्तुं न शक्यते';

  @override
  String get savedEmptyTitle => 'अद्यापि किमपि रक्षितं वस्तु नास्ति';

  @override
  String get savedEmptySubtitle =>
      'मूल्य-पतनं ज्ञातुं कस्मिन्नपि विज्ञापने हृदयं स्पृशतु।';

  @override
  String get savedExploreNearby => 'समीपे अन्विष्यतु';

  @override
  String get savedLoadError => 'रक्षितानि वस्तूनि लोड् कर्तुं न शक्यते';

  @override
  String get savedRetry => 'पुनः प्रयततु';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'मूल्यं $amount ($pct%) न्यूनं जातम्, पूर्वमूल्यं $original आसीत्';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'इष्ट-क्षेत्रम् ($count बिन्दवः)';
  }

  @override
  String get savedCustomArea => 'इष्ट-क्षेत्रम्';

  @override
  String get searchHint =>
      'प्रयतताम् \"बेङ्गळूरुनगरे 45k न्यूनमूल्येन iPhone 14\"';

  @override
  String get searchRecentSearches => 'नूतन-अन्वेषणानि';

  @override
  String get searchClearAll => 'सर्वं मार्जयतु';

  @override
  String get searchNearbyLocalities => 'समीपस्थ-क्षेत्राणि';

  @override
  String get searchTryExamples => 'मङ्ग्लिश् मलयाळं च प्रयतताम्';

  @override
  String get searchViewOnMap => 'मानचित्रे पश्यतु';

  @override
  String get searchOpenInBrowse => 'अन्वेषणे उद्घाटयतु';

  @override
  String get searchParsedFiltersLabel => 'विश्लेषित-शोधकाः';

  @override
  String get searchParseFallbackNotice =>
      'स्मार्ट्-विश्लेषणम् अनुपलब्धम् — शब्द-सदृशानि दर्श्यन्ते';

  @override
  String get searchEditPriceTitle => 'अधिकतमं मूल्यं सम्पादयतु';

  @override
  String get searchApply => 'प्रयुज्यताम्';

  @override
  String get searchRemoveLimit => 'सीमाम् अपाकुरुत';

  @override
  String get searchCancel => 'निरस्तं करोतु';

  @override
  String get searchNoResultsTitle => 'कापि सदृश-सूची न लब्धा';

  @override
  String get searchNoResultsSubtitle =>
      'शोधक-चिह्नम् अपाकर्तुं वा अन्वेषण-शब्दान् विस्तारयितुं प्रयतताम्।';

  @override
  String get searchErrorLoading => 'अन्वेषण-फलानि लोड् कर्तुं न शक्यते';

  @override
  String get searchRetry => 'पुनः प्रयतताम्';

  @override
  String searchResultsCount(int count) {
    return '$count फलानि';
  }

  @override
  String get searchAreaSuggestion1 => 'बेङ्गळूरु';

  @override
  String get searchAreaSuggestion2 => 'मुम्बई';

  @override
  String get searchAreaSuggestion3 => 'दिल्ली NCR';

  @override
  String get searchAreaSuggestion4 => 'हैदराबाद्';

  @override
  String get searchAreaSuggestion5 => 'कोच्चि';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'स्वर-अन्वेषणम् ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'कीबोर्ड्-मैक् उपयुज्य वदतु अथवा शीघ्र-वाक्यं स्पृशतु...';

  @override
  String get searchVoiceSample1 => 'बेङ्गळूरुनगरे 60k न्यूनमूल्येन Activa';

  @override
  String get searchVoiceSample2 => 'मुम्बईनगरे 45k न्यूनमूल्येन iPhone 14';

  @override
  String get searchVoiceSample3 => 'कोच्चिनगरे 2 BHK भाटकम्';

  @override
  String get searchActionLabel => 'अन्विषतु';

  @override
  String get searchPhotoSearchChip => 'चित्र-अन्वेषणम्';

  @override
  String get searchVisualAppBarTitle => 'दृश्य-चित्र-अन्वेषणम्';

  @override
  String get searchVisualOfflineBanner =>
      'चित्र-अन्वेषण-सेवा अनुपलब्धा — ऑनलाइन सति पुनः प्रयतताम्।';

  @override
  String get searchVisualTakePhoto => 'चित्रं गृह्णातु';

  @override
  String get searchVisualFromGallery => 'चित्रसङ्ग्रहात्';

  @override
  String get searchVisualTrySamples => 'उदाहरण-दृश्य-प्रश्नान् प्रयतताम्';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'दृश्य-साम्यानि ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% साम्यम्';
  }

  @override
  String get searchVisualEmptyTitle => 'समीपे कापि सदृश-सूची न लब्धा';

  @override
  String get searchVisualEmptySubtitle =>
      'अन्यं कोणं प्रयतताम् अथवा सर्वान् समीपस्थ-वर्गान् पश्यतु।';

  @override
  String get searchVisualBrowseNearby => 'समीपे पश्यतु';

  @override
  String get searchPhotoCardTitle => 'चित्रेण अन्विषतु';

  @override
  String get searchPhotoIdleSubtitle =>
      'समीपे सदृश-वस्तूनि अन्वेष्टुं चित्रं चिनुत';

  @override
  String get searchPhotoPickingSubtitle => 'चित्र-चयनकम् उद्घाट्यते...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'चित्रं विश्लेष्यते...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'सदृश-वर्गः: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'चित्रं साम्याय सज्जम्';

  @override
  String get searchPhotoErrorSubtitle =>
      'चित्रं विश्लेषितुं न शक्तम्। कृपया पुनः प्रयतताम्।';

  @override
  String get searchPhotoClearTooltip => 'चित्रं मार्जयतु';

  @override
  String get searchPhotoChooseButton => 'चित्रं चिनुत';

  @override
  String get searchVoiceListening => 'श्रूयते...';

  @override
  String get searchVoiceSwitchLanguage => 'स्वर-भाषां परिवर्तयतु';

  @override
  String get sellTitle => 'वस्तु विक्रीणीत';

  @override
  String sellEditTitle(String code) {
    return '$code सम्पादयत';
  }

  @override
  String get sellStepPhotos => 'चित्राणि';

  @override
  String get sellStepSpecs => 'विशेषताः';

  @override
  String get sellStepLocation => 'स्थानम्';

  @override
  String get sellStepPrice => 'मूल्यम्';

  @override
  String get sellStepReview => 'समीक्षा';

  @override
  String get sellPhoneGateTitle => 'प्रथमं दूरवाणीं सत्यापयत';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox सुरक्षितं कर्तुं विज्ञापनं निर्मातुं पूर्वं दूरवाणी OTP सत्यापनम् आवश्यकम्।';

  @override
  String get sellVerifyNow => 'अधुना दूरवाणीं सत्यापयत';

  @override
  String get sellPickModeTitle => 'वर्ग-प्रकारं चिनुत';

  @override
  String get sellPickCategoryTitle => 'वर्गं चिनुत';

  @override
  String get sellAddFromCamera => 'कैमरा';

  @override
  String get sellAddFromGallery => 'गैलरी';

  @override
  String get sellCoverBadge => 'मुख्यम्';

  @override
  String get sellInAppBadge => 'ऐप-मध्ये';

  @override
  String get sellProcessingBadge => 'प्रक्रियायां वर्तते...';

  @override
  String get sellFailedBadge => 'विफलम्';

  @override
  String get sellWaitingForCategory => 'वर्ग-चयनानन्तरम् अपलोड् भविष्यति';

  @override
  String get sellWaitingToUpload => 'अपलोड् कर्तुं प्रतीक्षते';

  @override
  String get sellRetryUpload => 'पुनः अपलोड् कुरुत';

  @override
  String get sellPhotosInProgress =>
      'भवतः चित्राणि अद्यापि सज्जीक्रियन्ते। सज्जानि भूत्वा प्रकाशयितुं शक्नुथ।';

  @override
  String get sellPhotoHint =>
      'न्यूनतमं 1 चित्रं योजयत (अधिकतमं 15)। मुख्य-चित्रस्य क्रमं परिवर्तयितुं कर्षयत।';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'सक्रिय-विज्ञापनस्य अन्तिमं चित्रं विलोपयितुं न शक्यते।';

  @override
  String get sellListingTypeLabel => 'विज्ञापन-प्रकारः';

  @override
  String get sellTypeSale => 'विक्रयः';

  @override
  String get sellTypeRent => 'भाटकम्';

  @override
  String get sellTypeGiveaway => 'निःशुल्क-दानम्';

  @override
  String get sellConditionLabel => 'अवस्था';

  @override
  String get sellTitleLabel => 'शीर्षकम् *';

  @override
  String get sellTitleHint => 'उदा. Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'विवरणम्';

  @override
  String get sellDescriptionHint =>
      'मुख्य-विवरणं, आयुः, कानिचित् दोषानि च लिखत।';

  @override
  String get sellLocalitySearchHint => 'भारतवर्षे क्षेत्रम् अन्विष्यत';

  @override
  String get sellUseGps => 'GPS प्रयुज्यताम्';

  @override
  String get sellOutsideServiceArea =>
      'कृपया भारतवर्षे मान्यं स्थानं चिनुत। तथापि प्रारूपरूपेण रक्षितुं शक्नुथ।';

  @override
  String get sellPrivacyLabel => 'स्थान-गोपनीयता';

  @override
  String get sellPrecisionApproximate => 'अनुमानितम् (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'अनुशंसितम्। सटीकं पिन 250–600m पर्यन्तं अस्पष्टं करोति तथा भूखण्ड-सीमां गोपयति।';

  @override
  String get sellPrecisionExact => 'सटीकं स्थानम्';

  @override
  String get sellPrecisionExactWarning =>
      'सावधानम्: भवतः सटीकं पिन तथा भूखण्ड-सीमा सार्वजनिकरूपेण दृश्येते।';

  @override
  String get sellBoundaryTitle => 'भूखण्ड-सीमा रेखकः';

  @override
  String get sellBoundaryHint =>
      'भूखण्डं रेखांकितुं मानचित्रे कोणान् स्पृशत (न्यूनतमं 3 बिन्दवः)।';

  @override
  String get sellBoundarySelfIntersectError =>
      'सीमा-रेखाः परस्परं न छेदितुं शक्नुवन्ति।';

  @override
  String get sellBoundaryApproxWarning =>
      'यावत् स्थान-सटीकता \'सटीकम्\' इति न निर्धारिता, तावत् भूखण्ड-सीमाः सार्वजनिकरूपेण गोपिताः तिष्ठन्ति।';

  @override
  String get sellUndo => 'पूर्ववत्';

  @override
  String get sellClear => 'निर्मलम्';

  @override
  String get sellApplyArea => 'क्षेत्रफलं विज्ञापने योजयत';

  @override
  String get sellPriceLabel => 'मूल्यम् (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'वस्तु-मूल्यम् (₹ INR)';

  @override
  String get sellItemPriceHelper => 'वस्तुनः पूर्णं मूल्यम्';

  @override
  String get sellMonthlyRentLabel => 'मासिकं भाटकम् (₹ / मासम्)';

  @override
  String get sellTotalPlotPriceLabel => 'कुल-भूखण्ड-मूल्यम् (₹)';

  @override
  String get sellTotalLotPriceLabel => 'कुल-समूह-मूल्यम् (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'कुल-सम्पत्ति-मूल्यम् (₹)';

  @override
  String get sellTotalPriceSegment => 'कुल-मूल्यम्';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'प्रति-$unitTitle मूल्यम् (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'भूखण्ड-क्षेत्रफलम्';

  @override
  String get sellLotQuantityInlineLabel => 'समूह-संख्या';

  @override
  String get sellUnitInlineLabel => 'एककम्';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'रेखितं भूखण्ड-क्षेत्रफलं प्रयुज्यताम् ($centsText cent)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'कुल-विज्ञापन-मूल्यं गणयितुं उपरि $unitPlural मध्ये भूखण्ड-क्षेत्रफलं प्रविशत।';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'कुल-विज्ञापन-मूल्यं गणयितुं उपरि समूह-संख्यां (2+) प्रविशत।';

  @override
  String get sellPerUnitRateHeading => 'प्रति-एकक दरः';

  @override
  String get sellTotalListingPriceHeading => 'कुल-मूल्यम्';

  @override
  String get sellFreeGiveawayNote =>
      'निःशुल्क-दान-विज्ञापनानि ₹0 (निःशुल्कम्) इत्यत्र बद्धानि सन्ति।';

  @override
  String get sellMissingZeroWarning =>
      'एतत् मूल्यं समान-विज्ञापनेभ्यः बहु न्यूनं दृश्यते। किं शून्यं विस्मृतम्?';

  @override
  String get sellNegotiableLabel => 'मूल्यं संवाद्यम्';

  @override
  String get sellExchangeLabel => 'विनिमयाय सज्जः';

  @override
  String get sellReviewTitle => 'प्रकाशयितुं सज्जाः किम्?';

  @override
  String get sellCheckPhotos => 'न्यूनतमं 1 सज्जं चित्रम्';

  @override
  String get sellCheckCategory => 'वर्गः चयनितः';

  @override
  String get sellCheckTitle => 'शीर्षकम् (5+ अक्षराणि)';

  @override
  String get sellCheckPrice => 'मान्यं पूर्णांक INR मूल्यम्';

  @override
  String get sellCheckArea => 'मान्यं स्थान-पिन';

  @override
  String get sellCheckBoundary => 'मान्यः सीमा-बहुभुजः';

  @override
  String get sellOfflineSavedHint =>
      'प्रारूपं स्थानीयरूपेण रक्षितम् — ऑनलाइन भूत्वा समन्वयं भविष्यति।';

  @override
  String get sellConnectToPublish => 'प्रकाशयितुम् इन्टरनेट्-संयोगं कुरुत';

  @override
  String get sellBack => 'पृष्ठतः';

  @override
  String get sellNext => 'अग्रिमम्';

  @override
  String get sellSaveDraft => 'प्रारूपं रक्षत';

  @override
  String get sellPublish => 'विज्ञापनं प्रकाशयत';

  @override
  String get sellSaveChanges => 'परिवर्तनानि रक्षत';

  @override
  String get sellDiscardDraft => 'प्रारूपं त्यजत';

  @override
  String get sellSaveAndExit => 'प्रारूपं रक्षित्वा निर्गच्छत';

  @override
  String get sellExitConfirmTitle =>
      'निर्गमनात् पूर्वं प्रारूपं रक्षणीयं किम्?';

  @override
  String get sellPublishedTitle => 'विज्ञापनं प्रकाशितम्!';

  @override
  String get sellPendingReviewTitle => 'विज्ञापनं समीक्षायै प्रेषितम्';

  @override
  String get sellDone => 'सम्पन्नम्';

  @override
  String get sellVideoErrAlreadyAttached =>
      'प्रति-विज्ञापनं केवलं 1 लघु-वीडियो योजयितुं शक्यते।';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'असमर्थितं प्रारूपम्। MP4, MOV, अथवा WebM प्रयुज्यताम्।';

  @override
  String get sellVideoErrUnsupportedMime =>
      'असमर्थितः MIME प्रकारः। MP4, MOV, अथवा WebM प्रयुज्यताम्।';

  @override
  String get sellVideoErrInvalidDuration =>
      'वीडियो-अवधिः 0 सेकेण्ड् इत्यस्मात् अधिका भवेत्।';

  @override
  String get sellVideoErrTooLong =>
      'वीडियो 30 सेकेण्ड् अथवा न्यूनं भवेत्। दीर्घ-वीडियो कृते YouTube लिंकं योजयत।';

  @override
  String get sellVideoErrInvalidSize => 'वीडियो-सञ्चिका रिक्ता दृश्यते।';

  @override
  String get sellVideoErrRawTooLarge =>
      'मूल-वीडियो 200 MB अथवा न्यूनं भवेत्। बृहत्-वीडियो कृते YouTube लिंकं प्रयुज्यताम्।';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'संकुचितं वीडियो अद्यापि 50 MB इत्यस्मात् अधिकम् अस्ति। कृपया संक्षिपत अथवा YouTube लिंकं प्रयुज्यताम्।';

  @override
  String get sellVideoErrPickerUnavailable =>
      'अस्मिन् यन्त्रे वीडियो-चयनकर्ता अनुपलब्धः।';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'शृणोति... स्थगयितुं स्पृशत';

  @override
  String get sellVoiceDictate => 'विवरणं वदत';

  @override
  String get sellHintNoPhotosTitle => 'न्यूनतमं 1 चित्रं योजयत';

  @override
  String get sellHintNoPhotosBody =>
      'प्रकाशनात् पूर्वं विज्ञापने स्पष्टं मुख्य-चित्रम् आवश्यकम्।';

  @override
  String get sellHintFewPhotosTitle =>
      'शीघ्र-प्रतिक्रियायै अधिकानि चित्राणि योजयत';

  @override
  String get sellHintFewPhotosBody =>
      '3+ चित्रयुक्तैः विज्ञापनैः सामान्यतः अधिकं क्रेतृ-संवादः प्राप्यते।';

  @override
  String get sellHintShortDescTitle => 'विवरणं विस्तारयत';

  @override
  String get sellHintShortDescBody =>
      'आयुः, अवस्थां, सहितानि उपकरणानि च लिखत अथवा ध्वनि-निवेशं प्रयुज्यताम्।';

  @override
  String get sellHintPriceMissingZeroTitle =>
      'मूल्यम् असामान्यरूपेण न्यूनं दृश्यते';

  @override
  String get sellHintPriceMissingZeroBody =>
      'समान-स्थानीय-विज्ञापनैः सह तुलयित्वा परीक्ष्यतां किं शून्यं न्यूनम् अस्ति।';

  @override
  String get sellHintPriceAboveMarketTitle => 'सामान्य-स्थानीय-मूल्यात् अधिकम्';

  @override
  String get sellHintPriceAboveMarketBody =>
      'प्रतिस्पर्धी मूल्यं विचारयत अथवा मूल्यं संवाद्यं इति चिह्नितं कुरुत।';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'ध्वनि-विवरणम् ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'कीबोर्ड-माइक् प्रयुज्यताम् अथवा उक्तं मुख्य-विवरणं टङ्कयत...';

  @override
  String get sellVoiceSheetAppend => 'विवरणे योजयत';

  @override
  String get sellGpsUnavailable =>
      'जीवन्तं GPS पठितुं न शक्यते — कृपया स्थान-अनुमतिं/GPS परीक्ष्यताम्।';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'एतत् $currentLabel इत्यस्य स्थाने $suggestedLabel इव दृश्यते।';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel इत्यत्र परिवर्तयत';
  }

  @override
  String get sellModeConflictKeep => 'वर्तमानं स्थापयत';

  @override
  String get sellEnglishOnlyMessage =>
      'कृपया विज्ञापन-विवरणम् आङ्ग्लभाषायां लिखत। क्रेतारः स्वभाषा-निर्धारणेषु स्वतः पश्यन्ति।';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'स्वयं-गणितम्: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle =>
      'गोपनीय-स्थान-स्थानान्तरणम् (3 km पर्यन्तम्)';

  @override
  String get sellPrivacyShiftBody =>
      'सार्वजनिक-पिन समीपस्थे क्षेत्रे 3 km पर्यन्तं स्थानान्तरयित्वा स्वसटीक-गृहं गोपयत। भवतः वास्तविकं स्थानं कदापि न रक्ष्यते न च क्रेतृभ्यः दर्श्यते।';

  @override
  String get sellPrivacyRadiusStandard => 'मानकम् (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km मध्ये';

  @override
  String get sellPrivacyRadius3Km => '3 km मध्ये';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'अधिकतम-परिधिः: $maxKm km · वर्तमान-स्थानान्तरणम्: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI चित्र-प्रारूपम्';

  @override
  String get sellAiDraftCta => 'AI द्वारा स्वतः पूरयत';

  @override
  String get sellAiDraftApplyAll => 'सर्वं प्रयुज्यताम्';

  @override
  String get sellAiDraftPromptLabel =>
      'AI कृते संक्षिप्त-विवरणं योजयत (वैकल्पिकम्)';

  @override
  String get sellAiDraftPromptHint =>
      'उदा. 10 cent भूखण्डः 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI भवतः चित्रेभ्यः टिप्पणेभ्यः च वर्गं, शीर्षकं, विवरणं, मूल्यं, विशेषताश्च पूरयति।';

  @override
  String get sellAiDraftSubmitting => 'AI विश्लेषणाय चित्राणि प्रेष्यन्ते...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'चित्राणि विश्लेष्यन्ते... (पृच्छा $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'हस्तेन अनुवर्तताम्';

  @override
  String get sellAiDraftContinueManuallyShort => 'हस्तेन अनुवर्तताम्';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'प्रकाशित-विज्ञापनेषु वर्गः बद्धः अस्ति। $suggestedLabel मध्ये प्रकाशयितुं नूतनं विज्ञापनं निर्मात।';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return '$currentLabel इत्यस्य स्थाने $suggestedLabel इव दृश्यते। स्वतः परिवर्तयितुं \"सर्वं प्रयुज्यताम्\" स्पृशत।';
  }

  @override
  String get sellAiDraftRegenerate => 'पुनः जनयत';

  @override
  String get sellAiDraftTimeout =>
      'AI स्वतः पूरणस्य समयः समाप्तः। हस्तेन विवरणं पूरयत अथवा पुनः प्रयत्नं कुरुत।';

  @override
  String get sellAiDraftFailed =>
      'AI स्वतः पूरणं विफलम्। हस्तेन अनुवर्तताम् अथवा पुनः प्रयत्नं कुरुत।';

  @override
  String get sellAiDraftRetry => 'पुनः प्रयत्नः';

  @override
  String get sellHintsBannerTitle => 'प्रकाशनात् पूर्वम्';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cent · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'भूखण्डं समायोजयत';

  @override
  String get sellVideoExternalUrlInvalid =>
      'मान्यं YouTube, Instagram Reel, अथवा Facebook वीडियो-लिंकं प्रविशत';

  @override
  String get sellVideoTitle => 'लघु-वीडियो (वैकल्पिकम्)';

  @override
  String get sellVideoSubtitle =>
      '<= 30 से. · स्वतः संकुचितम् <= 30 MB (अधिकतमं 50 MB)';

  @override
  String get sellVideoCancel => 'निरस्तम्';

  @override
  String get sellVideoAttach => 'संलग्नं कुरुत';

  @override
  String get sellVideoRemoveTooltip => 'वीडियो अपाकुरुत';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'शीघ्र-अपलोड् कृते वीडियो अनुकूल्यते… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'अथवा YouTube / Instagram / Facebook लिंकम्';

  @override
  String get sellVideoExternalUrlHelper =>
      'कापि वीडियो-अवधिः अनुमता (वैकल्पिकम्)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel तः सदस्यः';
  }

  @override
  String get sellerActiveTab => 'सक्रियसूच्यः';

  @override
  String get sellerSoldTab => 'विक्रीतानि';

  @override
  String get sellerSoldCountLabel => 'विक्रीतानि';

  @override
  String get sellerRatingLabel => 'मूल्याङ्कनम्';

  @override
  String get sellerReportSeller => 'विक्रेतारं सूचयतु';

  @override
  String get sellerBlockSeller => 'विक्रेतारम् अवरुणद्धु';

  @override
  String get sellerUnblockSeller => 'अवरोधं निष्कासयतु';

  @override
  String get sellerBlockedBanner => 'भवता अयं विक्रेता अवरुद्धः।';

  @override
  String get sellerReportSubmitted => 'निवेदनं प्रेषितम्। धन्यवादः।';

  @override
  String get sellerUnavailableTitle => 'अयं विक्रेतुः परिचयः अनुपलब्धः';

  @override
  String get sellerNoActiveListings =>
      'इदानीम् अस्य विक्रेतुः कापि सक्रियसूची नास्ति।';

  @override
  String get sellerNoSoldListings => 'अद्यावधि कापि विक्रीतसूची नास्ति।';

  @override
  String get sellerLoadMore => 'अधिकं पश्यतु';

  @override
  String get sellerRetry => 'पुनः प्रयतताम्';

  @override
  String get sellerCancel => 'निरस्यतु';

  @override
  String get sellerConfirm => 'पुष्टीकरोतु';

  @override
  String get sellerBlockConfirmBody =>
      'भवान् अस्य विक्रेतुः सूच्यः पुनः न द्रक्ष्यति।';

  @override
  String get sellerPhoneVerified => 'दूरवाणी सत्यापिता';

  @override
  String get sellerEmailVerified => 'ईमेल सत्यापितम्';

  @override
  String get sellerIdVerified => 'परिचयपत्रं सत्यापितम्';

  @override
  String get sellerRepliesWhenAvailable => 'उपलब्धे सति उत्तरति';

  @override
  String get sellerRepliesIn30Min => 'सामान्यतः ~30 निमेषेभ्यः उत्तरति';

  @override
  String get sellerRepliesWithin2Hrs => 'सामान्यतः 2 होरयोः अन्ते उत्तरति';

  @override
  String get sellerRepliesWithinDay => 'सामान्यतः एकस्मिन् दिने उत्तरति';

  @override
  String get sellerDealerGstVerified => 'सत्यापितः विक्रेता (GST)';

  @override
  String get sellerReviewsTab => 'समीक्षाः';

  @override
  String get sellerReviewsUnavailable =>
      'अद्यावधि कापि सत्यापिता समीक्षा नास्ति।';

  @override
  String get sellerNoVerifiedDealReviews =>
      'अद्यावधि कापि सत्यापिता व्यवहारसमीक्षा नास्ति।';

  @override
  String get sellerReviewTagPunctual => 'समयनिष्ठः';

  @override
  String get sellerReviewTagFairPrice => 'उचितमूल्यम्';

  @override
  String get sellerReviewTagItemAsDescribed => 'वर्णनानुसारम्';

  @override
  String get sellerReviewTagResponsive => 'शीघ्रोत्तरदायी';

  @override
  String get sellerReviewTagPolite => 'विनम्रः';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14-दिन प्रेषणावधिः • 48-होरा एकसंशोधनम्';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName कृते सत्यापितां समीक्षां लिखतु';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName सह व्यवहारं मूल्याङ्कयतु';
  }

  @override
  String get sellerReviewCommentHint => 'व्यवहारानुभवं लिखतु (ऐच्छिकम्)';

  @override
  String get sellerReviewWindowClosed =>
      '14-दिनानां समीक्षाप्रेषणावधिः समाप्ता।';

  @override
  String get sellerReviewSaveSingleEdit => 'एकं संशोधनं रक्षतु';

  @override
  String get sellerReviewSubmitVerified => 'सत्यापितां समीक्षां प्रेषयतु';

  @override
  String get sellerReviewEditedBadge => 'संशोधितम् (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48-होरा एकसंशोधनं मुक्तम्';

  @override
  String get sellerReviewVerifiedWindowBadge => '14-दिन सत्यापितव्यवहारः';

  @override
  String get sellerReviewVerifiedDealBadge => 'सत्यापितव्यवहारः';

  @override
  String get sellerReviewEditOnceButton => 'एकवारं संशोधयतु (48h)';

  @override
  String get settingsAppBarTitle => 'व्यवस्थाः';

  @override
  String get settingsSectionLanguage => 'भाषा क्षेत्रं च';

  @override
  String get settingsSectionAppearance => 'रूपं दत्तांशः च';

  @override
  String get settingsThemeTitle => 'थीम्';

  @override
  String get settingsThemeSystem => 'सिस्टम्';

  @override
  String get settingsThemeLight => 'प्रकाशः';

  @override
  String get settingsThemeDark => 'अन्धकारः';

  @override
  String get settingsNightMapTitle => 'रात्रि-मानचित्र-विधिः';

  @override
  String get settingsNightMapAuto => 'स्वतः (6 PM–6 AM IST)';

  @override
  String get settingsNightMapDark => 'सर्वदा अन्धकारः';

  @override
  String get settingsNightMapMatch => 'अप्-अनुरूपम्';

  @override
  String get settingsLowDataTitle => 'अल्प-दत्तांश-विधिः';

  @override
  String get settingsLowDataSubtitle =>
      'लघु 320px चित्राणि उपयुज्य पूर्व-सङ्ग्रहणं निवारयतु';

  @override
  String get settingsSectionPrivacy => 'गोपनीयता सुरक्षा च';

  @override
  String get settingsLocationPrecisionTitle => 'मूल-स्थान-सूक्ष्मता';

  @override
  String get settingsPrecisionApprox => 'अनुमानितम् (250–600m · अनुशंसितम्)';

  @override
  String get settingsPrecisionExact => 'सटीकं पिन';

  @override
  String get settingsShowPhoneTitle => 'स्वीकृत-सौदेषु दूरवाणीं दर्शयतु';

  @override
  String get settingsBlockedUsersTitle => 'अवरुद्धाः उपयोक्तारः';

  @override
  String get settingsNoBlockedUsers => 'कोऽपि अवरुद्धः उपयोक्ता नास्ति।';

  @override
  String get settingsUnblock => 'अवरोधं त्यजतु';

  @override
  String get settingsSectionNotifications => 'सूचनाः शान्त-समयः च';

  @override
  String get settingsNotifNewMatch => 'नूतन-रक्षित-अन्वेषण-मेलनानि';

  @override
  String get settingsNotifPriceDrop => 'मूल्य-पतनम्';

  @override
  String get settingsNotifMessages => 'संवाद-सन्देशाः';

  @override
  String get settingsNotifOffers => 'प्रस्तावाः भ्रमणानि च';

  @override
  String get settingsNotifMarketing => 'उपदेशाः अद्यतनानि च';

  @override
  String get settingsQuietHoursTitle => 'शान्त-समयः (22:00–07:00 IST · चरणः 2)';

  @override
  String get settingsSectionLegal => 'विधिः शिकायत-अधिकारी च';

  @override
  String get settingsProhibitedTitle => 'निषिद्ध-वस्तु-नीतिः';

  @override
  String get settingsGrievanceTitle => 'शिकायत-अधिकारी (IT नियमाः 2021)';

  @override
  String get settingsViewLegalDetails => 'विधिं नीतिं च पश्यतु';

  @override
  String get settingsSectionAccount => 'भवतः दत्तांशः खाता च';

  @override
  String get settingsExportDataTitle => 'मम दत्तांशं निर्यातयतु (DPDP)';

  @override
  String get settingsExportQueued =>
      'दत्तांश-निर्यातः प्रार्थितः (24 होरासु सज्जम्)।';

  @override
  String get settingsExportReady => 'भवतः दत्तांश-निर्यातः सज्जः अस्ति।';

  @override
  String get settingsLogoutTitle => 'लॉग् आउट्';

  @override
  String get settingsLogoutAllDevices => 'सर्वेभ्यः उपकरणेभ्यः लॉग् आउट् करोतु';

  @override
  String get settingsDeleteAccountTitle => 'खातां विलोपयतु';

  @override
  String get settingsDeleteAccountWarning =>
      'स्थायी-विलोपनाय बृहत्-अक्षरेषु DELETE लिखतु। इदं प्रत्यावर्तयितुं न शक्यते।';

  @override
  String get settingsCancel => 'निरस्यतु';

  @override
  String get settingsConfirmDelete => 'स्थायिरूपेण विलोपयतु';

  @override
  String get settingsActiveDealConflictTitle => 'सक्रियः सौदः प्रचलति';

  @override
  String get settingsSectionSupportAbout => 'सहायता परिचयः च';

  @override
  String get settingsShareAppTitle => 'Sell-Ox वितरतु';

  @override
  String get settingsShareAppSubtitle =>
      'मित्रेभ्यः प्रतिवेशिभ्यः च एतम् अप् अनुशंसतु';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox वितरतु';

  @override
  String get settingsShareButtonLabel => 'वितरतु';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox पश्यतु — केरलस्य मानचित्र-प्रथमः स्थानीयः आपणः! समीपे सुरक्षितं क्रीणातु विक्रीणीत च: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play मध्ये मूल्याङ्कनं करोतु';

  @override
  String get settingsRateAppSubtitle => 'शीघ्र-समीक्षया Sell-Ox समर्थयतु';

  @override
  String get settingsHelpFaqTitle => 'सहायता FAQ च';

  @override
  String get settingsHelpFaqSubtitle => 'सामान्य-प्रश्नाः शीघ्रोत्तराणि च';

  @override
  String get settingsHelpFooterPrompt => 'अद्यापि सहायता आवश्यकी वा?';

  @override
  String get settingsHelpFooterButton =>
      'अद्यापि सहायता आवश्यकी वा? प्रतिक्रियां प्रेषयतु';

  @override
  String get settingsHelpGrievanceLabel => 'शिकायत-अधिकारी';

  @override
  String get settingsSendFeedbackTitle => 'प्रतिक्रियां प्रेषयतु';

  @override
  String get settingsSendFeedbackSubtitle =>
      'अस्माकं दलेन सह दोषाः, विचाराः, प्रशंसां वा वितरतु';

  @override
  String get settingsFeedbackCategoryLabel => 'वर्गः';

  @override
  String get settingsFeedbackCategoryBug => 'दोषः';

  @override
  String get settingsFeedbackCategoryIdea => 'विचारः';

  @override
  String get settingsFeedbackCategoryPraise => 'प्रशंसा';

  @override
  String get settingsFeedbackCategoryOther => 'अन्यत्';

  @override
  String get settingsFeedbackRatingLabel => 'मूल्याङ्कनम् (ऐच्छिकम्)';

  @override
  String get settingsFeedbackMessageHint =>
      'भवतः विचारान् कथयतु (न्यूनतमं 3 अक्षराणि)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'कृपया न्यूनतमं 3 अक्षराणि लिखतु।';

  @override
  String get settingsFeedbackSubmit => 'प्रतिक्रियां प्रेषयतु';

  @override
  String get settingsFeedbackSuccessTitle => 'धन्यवादाः! प्रतिक्रिया प्राप्ता।';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox उत्तमं कर्तुं अस्माकं दलं एनां समीक्षिष्यति।';

  @override
  String get settingsFeedbackError =>
      'प्रतिक्रियां प्रेषयितुं न शक्यते। कृपया पुनः प्रयततु।';

  @override
  String get settingsFeedbackRateButton =>
      'Google Play मध्ये मूल्याङ्कनं करोतु';

  @override
  String get settingsFeedbackDone => 'सम्पन्नम्';

  @override
  String get settingsConfirmExitTitle => 'निर्गमनात् पूर्वं पुष्टिं करोतु';

  @override
  String get settingsConfirmExitSubtitle =>
      'पृष्ठं गच्छन् पुष्टि-संवादं दर्शयतु';

  @override
  String get settingsAppVersionTitle => 'अप्-संस्करणम्';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox तः निर्गच्छतु वा?';

  @override
  String get settingsExitDialogBody => 'किं भवान् अपात् निर्गन्तुम् इच्छति?';

  @override
  String get settingsExitDialogDontAskAgain => 'पुनः न पृच्छतु';

  @override
  String get settingsExitDialogConfirm => 'निर्गच्छतु';

  @override
  String get settingsMoreLanguages => 'अधिकाः भाषाः';

  @override
  String get settingsFaq1Q =>
      '1. मानचित्र-पिनानि गोपनीयता-दूरत्वं च कथं कार्यं कुर्वन्ति?';

  @override
  String get settingsFaq1A =>
      'मूलतः विज्ञापनस्य अनुमानितं स्थानम् (250–600m) दर्श्यते, येन भवतः सटीकः गृह-सङ्केतः गोप्यः तिष्ठति। भवान् इदं व्यवस्थाः → गोपनीयता सुरक्षा च मध्ये अथवा प्रत्येकस्मिन् विज्ञापने परिवर्तयितुं शक्नोति।';

  @override
  String get settingsFaq2Q =>
      '2. AI चित्र-प्रारूपेण विज्ञापनं कथं प्रकाशयितुं शक्यते?';

  @override
  String get settingsFaq2A =>
      'विक्रय-टैब् स्पृशतु, स्व-वस्तुनः चित्राणि गृह्णातु अथवा अपलोड् करोतु, तथा AI प्रारूपं स्पृशतु। Sell-Ox शीर्षकं, वर्गं, विवरणं, मूल्य-अनुमानं च सूचयिष्यति, यत् प्रकाशनात् पूर्वं भवान् समीक्षितुं शक्नोति।';

  @override
  String get settingsFaq3Q =>
      '3. संवादं कर्तुं, प्रस्तावं दातुं, अथवा SafeMeetSpot भ्रमणं निर्धारयितुं कथं शक्यते?';

  @override
  String get settingsFaq3A =>
      'किमपि विज्ञापनम् उद्घाट्य संवादः स्पृशतु। संवादस्य अन्तः भवान् व्यवस्थितं मूल्य-प्रस्तावं प्रेषयितुं वा समीपस्थे SafeMeetSpot सार्वजनिक-स्थाने भ्रमणं निर्धारयितुं शक्नोति।';

  @override
  String get settingsFaq4Q =>
      '4. मम खातां कथं सत्यापयितुं शक्यते (दूरवाणी / DigiLocker / विक्रेता)?';

  @override
  String get settingsFaq4A =>
      'अहम् → सत्यापनम् गच्छतु। विज्ञापन-प्रकाशनात् पूर्वं दूरवाणी-सत्यापनम् आवश्यकम्। भवान् ऐच्छिकतया DigiLocker द्वारा स्व-परिचयं सत्यापयितुं वा विक्रेता-बैज् कृते प्रपत्राणि प्रेषयितुं शक्नोति।';

  @override
  String get settingsFaq5Q =>
      '5. उपयोक्तारं वा विज्ञापनं कथं सूचयितुं वा अवरोद्धुं शक्यते?';

  @override
  String get settingsFaq5A =>
      'विज्ञापनस्य वा संवादस्य सूचीं (⋮) उद्घाट्य सूचयतु अथवा अवरोधयतु इति चिनोतु। भवान् कदापि व्यवस्थाः → गोपनीयता सुरक्षा च → अवरुद्धाः उपयोक्तारः मध्ये उपयोक्तॄन् द्रष्टुं अवरोधं त्यक्तुं च शक्नोति।';

  @override
  String get settingsFaq6Q =>
      '6. रेफरल्-क्रेडिट् द्वारा विज्ञापनं कथं प्रवर्धयितुं शक्यते?';

  @override
  String get settingsFaq6A =>
      'अहम् → रेफर् निःशुल्क-प्रवर्धनं च तः स्व-आमंत्रण-सङ्केतं वितरतु। यदा मित्राणि संयुज्य सत्यापयन्ति, तदा भवान् मानचित्र-फीड्-दृश्यतायै विज्ञापन-प्रवर्धनाय क्रेडिट् अर्जयति।';

  @override
  String get settingsFaq7Q =>
      '7. मम खातां दत्तांशं च कथं निर्यातयितुं वा विलोपयितुं शक्यते?';

  @override
  String get settingsFaq7A =>
      'व्यवस्थाः → भवतः दत्तांशः खाता च गच्छतु। भवान् DPDP दत्तांश-निर्यातं प्रार्थयितुं अथवा सक्रिय-सौदेभ्यः परं DELETE लिखित्वा खातां स्थायिरूपेण विलोपयितुं शक्नोति।';

  @override
  String get settingsFaq8Q => '8. अप्-भाषां कथं परिवर्तयितुं शक्यते?';

  @override
  String get settingsFaq8A =>
      'आंग्ल-मलयालम-भाषाणां मध्ये शीघ्रं परिवर्तयितुं व्यवस्थाः → भाषा क्षेत्रं च उद्घाटयतु। अधिकाः भारतीयाः भाषाः शीघ्रम् आगमिष्यन्ति।';

  @override
  String get settingsFaq9Q =>
      '9. दलालेभ्यः विक्रेतृभ्यः च काः सुविधाः उपलब्धाः सन्ति?';

  @override
  String get settingsFaq9A =>
      'सत्यापिताः विक्रेतारः उच्चतर-सक्रिय-विज्ञापन-सीमां, मम विज्ञापनानि तः समूह-प्रारूप-अपलोड्, स्व-प्रोफाइल-मध्ये विक्रेता-बैज्, तथा व्यवस्थित-सूची-प्रबन्धन-उपकरणानि प्राप्नुवन्ति।';

  @override
  String get settingsFaq10Q => '10. शिकायत-अधिकारिणा सह कथं सम्पर्कं करणीयम्?';

  @override
  String settingsFaq10A(String email) {
    return 'IT नियमाः 2021 अन्तर्गतं भवान् अस्माकं शिकायत-अधिकारिणं साक्षात् $email मध्ये ईमेल् कर्तुं शक्नोति। वयं 24 होरासु स्वीकरिष्यामः तथा 15 दिनेषु निवारयिष्यामः।';
  }

  @override
  String get settingsQuietHoursIstTitle => 'शान्त-समयः (IST)';

  @override
  String get settingsQuietHoursDisabled => 'निष्क्रियम्';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'आरम्भः: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'समाप्तिः: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode सूचनाः सर्वदा शान्त-समयं लङ्घयन्ति।';
  }

  @override
  String get settingsLowDataModeTileTitle => 'अल्प-दत्तांश-विधिः';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'मोबाइल्-दत्तांशं रक्षितुं लघु thumb_320 चित्र-पूर्वावलोकनम् उपयुज्यताम्।';

  @override
  String get shellExitDialogTitle => 'Sell-Ox त्यजतु?';

  @override
  String get shellExitDialogBody =>
      'किं भवान् अनुप्रयोगात् बहिर्गन्तुम् इच्छति?';

  @override
  String get shellExitDialogDontAsk => 'पुनः मा पृच्छतु';

  @override
  String get shellExitDialogCancel => 'निरस्यताम्';

  @override
  String get shellExitDialogConfirm => 'बहिर्गच्छतु';

  @override
  String get shellExitBackAgainHint => 'बहिर्गन्तुं पुनः प्रतिनिवर्तताम्';

  @override
  String get shellModePickerTitle => 'विपणन-प्रकारं चिनुत';

  @override
  String get shellComingSoon => 'शीघ्रम् आगच्छति';

  @override
  String get shellComingSoonTag => 'शीघ्रम्';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, पूर्वनिर्धारितं दूरत्वम् $km km';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, शीघ्रम् आगच्छति';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'वर्तमान-प्रकारः: $modeLabel। वर्गं परिवर्तयितुं स्पृशतु';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI सहायकः';

  @override
  String get shellNotificationsLabel => 'सूचनाः';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'सूचनाः, $count अपठिताः';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label पटलम्';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label पटलम्, $count अपठिताः सन्देशाः';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label पटलम्, सत्यापनम् अथवा कार्यम् अवशिष्टम्';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'विज्ञापनं रचयतु ($label)';
  }

  @override
  String get shellFiltersTitle => 'नियमाः';

  @override
  String get shellFiltersReset => 'पुनः स्थापयतु';

  @override
  String shellFiltersShowCount(int count) {
    return '$count विज्ञापनानि दर्शयतु';
  }

  @override
  String get shellFiltersApply => 'नियमान् प्रयुज्यताम्';

  @override
  String get shellFiltersEmpty => 'अस्य वर्गस्य कृते अतिरिक्त-नियमाः न सन्ति।';

  @override
  String get shellPlotAreaLabel => 'भूखण्ड-क्षेत्रफलम्';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'आम् · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'उत्तमम्';

  @override
  String get shellFairPriceGreat => 'उत्तमं सौदाम्';

  @override
  String get shellFairPriceFairCompact => 'समुचितम्';

  @override
  String get shellFairPriceFair => 'समुचितं मूल्यम्';

  @override
  String get shellFairPriceHighCompact => 'उच्चम्';

  @override
  String get shellFairPriceHigh => 'किञ्चित् उच्चम्';

  @override
  String get shellFairPriceOverpriced => 'अतिमूल्यितम्';

  @override
  String get shellFairPriceUnknownCompact => 'अनुमानं नास्ति';

  @override
  String get shellFairPriceUnknown => 'अनुमानं नास्ति';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'समुचित-मूल्य-निर्णयः: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'अद्यतनीकरणम् आवश्यकम्';

  @override
  String get shellForceUpdateBody =>
      'अनुप्रयोगस्य उपयोगं निरन्तरं कर्तुं कृपया Google Play मध्ये Sell-Ox नूतनतमे संस्करणे अद्यतनीकरोतु।';

  @override
  String get shellForceUpdateButton => 'Google Play मध्ये अद्यतनीकरोतु';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'नूतनतमं संस्करणम्: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'कुलम् $price';
  }

  @override
  String get shellWatchlistRemove => 'निरीक्षण-सूचीतः निष्कासयतु';

  @override
  String get shellWatchlistAdd => 'निरीक्षण-सूच्यां रक्षतु';

  @override
  String get shellListingReserved => 'आरक्षितम्';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age पूर्वम् अद्यतनीकृतम्';
  }

  @override
  String get shellPricePinWithBoundary => 'भूखण्ड-सीमा सहितम्';

  @override
  String get shellPricePinPromoted => 'प्रचारितम्';

  @override
  String get shellSafetyReport => 'सूचयतु';

  @override
  String get shellSafetyDismissTooltip => 'सचेतनतां तिरस्करोतु';

  @override
  String get shellSafetyPrefixInfo => 'सुरक्षा-सूचना';

  @override
  String get shellSafetyPrefixWarning => 'सुरक्षा-सावधानता';

  @override
  String get shellSafetyPrefixDanger => 'सुरक्षा-चेतावनी';

  @override
  String get shellSelectOptionPlaceholder => 'विकल्पं चिनुत';

  @override
  String get shellSelectDatePlaceholder => 'दिनाङ्कं चिनुत';

  @override
  String get shellAiSuggestedBadge => 'AI सूचितम्';

  @override
  String get shellSearchEllipsisHint => 'अन्विष्यताम्...';

  @override
  String get shellReferralPrompt => 'किं भवतः पार्श्वे संदर्भ-कूटम् अस्ति?';

  @override
  String get shellReferralCodeLabel => 'संदर्भ-कूटम्';

  @override
  String get verificationAppBarTitle => 'प्रमाणीकरणं विश्वासश्च';

  @override
  String get verificationRequiredForSellBanner =>
      'सूचीः प्रकाशयितुं संवादं च आरब्धुं स्वदूरवाणीसङ्ख्यां सकृत् प्रमाणयतु।';

  @override
  String get verificationTrustScoreTitle => 'विश्वास-अङ्कः';

  @override
  String get verificationUnlockedTitle => 'उन्मुक्ताः अधिकाराः';

  @override
  String get verificationUnlockedPhone =>
      '20 सूचीः प्रकाशयतु · संवादम् आरभत · केवलं-पठनीय PAT निर्मातु';

  @override
  String get verificationUnlockedBasic =>
      'वस्तूनि पश्यतु रक्षतु च (विक्रयणाय संवादाय च दूरवाणीं प्रमाणयतु)';

  @override
  String get verificationPhoneTitle => 'दूरवाणीसङ्ख्या';

  @override
  String get verificationPhoneSubtitle =>
      'विक्रयणाय सन्देशाय च आवश्यकम् (गूगल-उपयोक्तृभ्यः OTP लिङ्क्)';

  @override
  String get verificationVerifyPhoneCta => 'दूरवाणीं प्रमाणयतु';

  @override
  String get verificationEmailTitle => 'ईमेल-सङ्केतः';

  @override
  String get verificationEmailSubtitle =>
      '+5 विश्वास-अङ्कः खाता-पुनर्प्राप्तिश्च';

  @override
  String get verificationVerifyEmailCta => 'OTP द्वारा ईमेल प्रमाणयतु';

  @override
  String get verificationGovtIdTitle => 'सर्वकारीयं परिचयपत्रम् (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / पारपत्रम् (+20 विश्वास-अङ्कः)। मूल-परिचयपत्राणि कदापि न रक्ष्यन्ते।';

  @override
  String get verificationDealerGstTitle => 'विक्रेतृ GST';

  @override
  String get verificationDealerGstSubtitle =>
      'प्रो-आपण-चिह्नम् तथा 200 सक्रिय-सूची-सीमा';

  @override
  String get verificationPhase3ComingSoon => 'तृतीय-चरणे आगमिष्यति';

  @override
  String get verificationStatusVerified => 'प्रमाणितम्';

  @override
  String get verificationStatusPending => 'लम्बितम्';

  @override
  String get verificationStatusRejected => 'अस्वीकृतम्';

  @override
  String get verificationStatusUnverified => 'अप्रमाणितम्';

  @override
  String get verificationSendOtp => 'OTP प्रेषयतु';

  @override
  String get verificationVerifyOtp => 'सङ्केतं प्रमाणयतु';

  @override
  String get verificationOtpHint => '6-अङ्कीयं OTP';

  @override
  String verificationResendIn(int sec) {
    return '${sec}s अनन्तरं पुनः प्रेषयतु';
  }

  @override
  String get verificationResend => 'OTP पुनः प्रेषयतु';

  @override
  String get verificationEmailVerifiedSuccess => 'ईमेल सफलतया प्रमाणितम्!';

  @override
  String get verificationPhoneVerifiedSuccess => 'दूरवाणीसङ्ख्या प्रमाणिता!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count प्रयासाः अवशिष्टाः';
  }

  @override
  String get verificationKycStartError =>
      'KYC प्रमाणीकरणम् आरब्धुं न शक्तम्। कृपया पुनः प्रयतताम्।';

  @override
  String get verificationKycBrowserError =>
      'प्रमाणीकरण-ब्राउजर् उद्घाटयितुं न शक्तम्। कृपया पुनः प्रयतताम्।';

  @override
  String get verificationManualReviewSubmitted =>
      'प्रमाणीकरण-निवेदनं प्रेषितम् — समीक्षायां अस्ति। अनुमोदनानन्तरं सूच्यते।';

  @override
  String get verificationDealerSubmitted =>
      'विक्रेतृ-प्रमाणीकरणं प्रेषितम् — समीक्षायां अस्ति।';

  @override
  String get verificationDealerResubmit => 'पुनः प्रेषयतु';

  @override
  String get verificationDealerVerifyCta => 'विक्रेतारूपेण प्रमाणयतु';

  @override
  String get verificationRetry => 'पुनः प्रयतताम्';

  @override
  String get verificationChangeEmail => 'ईमेल परिवर्तयतु';

  @override
  String get verificationChangeNumber => 'सङ्ख्यां परिवर्तयतु';

  @override
  String get verificationDealerSheetTitle => 'विक्रेतृ GST / RERA प्रमाणीकरणम्';

  @override
  String get verificationDealerSheetSubtitle =>
      'प्रो-आपण-चिह्नं उच्चतर-सूची-सीमां च उन्मोक्तुं स्वव्यापार-विवरणं प्रेषयतु।';

  @override
  String get verificationDealerBusinessNameLabel => 'व्यापारनाम *';

  @override
  String get verificationDealerBusinessNameHint =>
      'उदा. कोच्चि मोटर्स् प्रा. लि.';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (ऐच्छिकम्)';

  @override
  String get verificationDealerGstinHelper =>
      '15-अक्षर GSTIN प्रारूपम् (उदा. 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA पञ्जीकरण-सङ्ख्या (ऐच्छिकम्)';

  @override
  String get verificationDealerSubmitting => 'प्रेष्यते...';

  @override
  String get verificationDealerSubmitCta => 'प्रमाणीकरणाय प्रेषयतु';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'चालन-अनुज्ञापत्रम्';

  @override
  String get verificationDocPassport => 'पारपत्रम्';

  @override
  String get verificationIdVerifiedBadge => 'परिचयपत्रं प्रमाणितम्';

  @override
  String get verificationGovtIdSemantic =>
      'सर्वकारीयं परिचयपत्रं KYC प्रमाणीकरणम्';

  @override
  String get verificationGovtIdCardTitle => 'सर्वकारीयं परिचयपत्रं KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox मूल-आधार अथवा PAN सङ्ख्याः कदापि न सङ्गृह्णाति न वा रक्षति। प्रमाणीकरणं बाह्य-टोकनीकृत KYC सत्रेण चलति।';

  @override
  String get verificationMaskedIdLabel => 'आच्छादितं परिचयपत्रम्';

  @override
  String get verificationTokenRefLabel => 'टोकन्-सन्दर्भः';

  @override
  String get verificationResumeKycSession => 'टोकनीकृतं KYC सत्रं पुनः आरभत';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc द्वारा प्रमाणयतु';
  }
}
