// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Sindhi (`sd`).
class AppLocalizationsSd extends AppLocalizations {
  AppLocalizationsSd([String locale = 'sd']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'مقامي نقشو-پهرين مارڪيٽ پليس';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'ڳولھيو';

  @override
  String get navBrowse => 'ڏسو';

  @override
  String get navSell => 'وڪڻو';

  @override
  String get navDeals => 'سودا';

  @override
  String get navMe => 'مان';

  @override
  String get modeAll => 'سڀ شيون';

  @override
  String get modeRealEstate => 'ملڪيت ۽ زمين';

  @override
  String get modeMotors => 'گاڏيون';

  @override
  String get modeGadgets => 'موبائل ۽ گيجٽس';

  @override
  String get modeAppliances => 'گھريلو سامان';

  @override
  String get modeFurniture => 'فرنيچر ۽ گھر';

  @override
  String get modeFashion => 'فيشن ۽ لائيف اسٽائيل';

  @override
  String get modeHobbies => 'شوق، ڪتاب ۽ راندون';

  @override
  String get modePets => 'پالتو جانور ۽ سامان';

  @override
  String get modeCommercial => 'ڪاروباري ۽ صنعتي';

  @override
  String get modeFree => 'مفت شيون';

  @override
  String get actionRetry => 'وري ڪوشش ڪريو';

  @override
  String get actionCancel => 'رد ڪريو';

  @override
  String get actionConfirm => 'پڪ ڪريو';

  @override
  String get actionSave => 'محفوظ ڪريو';

  @override
  String get actionApply => 'لاڳو ڪريو';

  @override
  String get actionReset => 'سڀ ريسيٽ ڪريو';

  @override
  String get actionClose => 'بند ڪريو';

  @override
  String get actionBack => 'واپس';

  @override
  String get actionNext => 'اڳتي';

  @override
  String get actionContinue => 'جاري رکو';

  @override
  String get actionSearch => 'ڳولھا';

  @override
  String get actionFilter => 'فلٽر';

  @override
  String get actionSort => 'ترتيب';

  @override
  String get actionShare => 'شيئر ڪريو';

  @override
  String get actionReport => 'رپورٽ ڪريو';

  @override
  String get actionApprove => 'منظور ڪريو';

  @override
  String get actionReject => 'رد ڪريو';

  @override
  String get actionListView => 'لسٽ ڏسڻي';

  @override
  String get actionMapView => 'نقشو ڏسڻي';

  @override
  String get searchPlaceholder =>
      'ڳولھيو \'activa kazhakootam\' يا \'വീട് കഴക്കൂട്ടം\'';

  @override
  String get searchThisArea => 'ھي علائقو ڳولھيو';

  @override
  String get verdictGreatDeal => 'بهترين سودو';

  @override
  String get verdictFairPrice => 'مناسب قيمت';

  @override
  String get verdictAboveMarket => 'مارڪيٽ کان مٿي';

  @override
  String get verdictOverpriced => 'وڌيڪ قيمت';

  @override
  String get verdictUnknown => 'اندازو ناهي';

  @override
  String get badgePromoted => 'پرموٽ ڪيل';

  @override
  String get badgeVerified => 'تصديق ٿيل';

  @override
  String get badgeTakenInApp => 'Sell-Ox ۾ ورتل فوٽو';

  @override
  String get badgeNegotiable => 'ڳالھ ٻولھ جوڳي';

  @override
  String get priceFree => 'مفت';

  @override
  String get pricePerMonthSuffix => '/مهينو';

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
    return '$km km دائرو';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'تقريباً علائقو (~$meters m)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'نظر ۾ $count اشتهار آهن',
      one: 'نظر ۾ 1 اشتهار آهي',
      zero: 'نظر ۾ ڪو اشتهار ناهي',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'هاڻي ئي';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes منٽ اڳ';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours ڪلاڪ اڳ';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days ڏينھن اڳ';
  }

  @override
  String get statusOfflineBanner =>
      'توهان آف لائن آهيو. محفوظ ٿيل اشتهار ڏيکاريا پيا وڃن.';

  @override
  String get errorGeneric => 'ڪجھ غلط ٿي ويو. مھرباني ڪري وري ڪوشش ڪريو.';

  @override
  String get errorNetwork => 'رابطو نه ٿي سگھيو. پنھنجو انٽرنيٽ ڪنيڪشن چڪاسيو.';

  @override
  String get errorUnauthorized => 'اڳتي وڌڻ لاءِ مھرباني ڪري سائن ان ڪريو.';

  @override
  String get errorNotFound => 'گھربل شيءِ نه ملي سگھي.';

  @override
  String get errorRateLimited =>
      'گھڻيون درخواستون. مھرباني ڪري ٿوري دير انتظار ڪريو.';

  @override
  String get splashContinueOffline => 'آف لائن جاري رکو';

  @override
  String get splashContinueAsGuest => 'مھمان طور جاري رکو';

  @override
  String get splashTakingLonger =>
      'رابطو ٿيڻ ۾ معمول کان وڌيڪ وقت لڳي رھيو آھي';

  @override
  String get forceUpdateTitle => 'اپ ڊيٽ ضروري آهي';

  @override
  String get forceUpdateBody =>
      'مارڪيٽ پليس محفوظ طريقي سان استعمال ڪرڻ لاءِ Sell-Ox جو نئون ورجن ضروري آهي.';

  @override
  String get forceUpdateButton => 'ايپ اپ ڊيٽ ڪريو';

  @override
  String get suspendedTitle => 'اڪائونٽ معطل ڪيو ويو آهي';

  @override
  String get suspendedBody =>
      'توهان جو اڪائونٽ عارضي طور تي معطل ڪيو ويو آهي. جيڪڏهن توهان کي لڳي ٿو ته هي غلطي آهي ته اسان جي شڪايت آفيسر سان رابطو ڪريو.';

  @override
  String get suspendedContactGrievance => 'شڪايت آفيسر سان رابطو ڪريو';

  @override
  String get suspendedBackToGuest => 'مھمان طور ڏسو';

  @override
  String get onboardingSkip => 'ڇڏي ڏيو';

  @override
  String get onboardingLanguageTitle => 'پنھنجي ٻولي چونڊيو';

  @override
  String get onboardingLanguageSubtitle =>
      'توهان ھي ڪنھن به وقت سيٽنگس ۾ تبديل ڪري سگھو ٿا.';

  @override
  String get onboardingLocationTitle => 'پنھنجي ويجھو اشتهار ڳولھيو';

  @override
  String get onboardingLocationSubtitle =>
      'صرف ايپ کولڻ وقت جڳھ توهان جي چوڌاري 5–15 km اندر اشتهار ڏيکاري ٿي. پٺيان ڪڏهن به ٽريڪ نه ڪئي ويندي.';

  @override
  String get onboardingAllowLocation => 'جڳھ جي اجازت ڏيو';

  @override
  String get onboardingUseDefaultArea => 'ڊفالٽ شھر استعمال ڪريو (Bengaluru)';

  @override
  String get onboardingLocalitySearchHint =>
      'شھر يا علائقو ڳولھيو (مثال: Bengaluru, Kochi)';

  @override
  String get onboardingLocationDenied =>
      'جڳھ جي اجازت نه ملي. ھيٺان پنھنجو شھر چونڊيو يا ڊفالٽ علائقي سان جاري رکو.';

  @override
  String get onboardingLocationOpenSettings => 'ايپ سيٽنگس کوليو';

  @override
  String get onboardingLocationOffline =>
      'آف لائن — ڪيرالا جا تڪڙا علائقا ڏيکاريا ويا آهن';

  @override
  String get onboardingLocationEmpty =>
      'ڪو به ملندڙ علائقو نه مليو. \'Bengaluru\'، \'Mumbai\'، يا \'Kochi\' آزمايو.';

  @override
  String get onboardingModesTitle => 'توهان اڄ ڇا ڳولھي رھيا آھيو؟';

  @override
  String get onboardingModesSubtitle =>
      'پنھنجي ھوم اسڪرين کي پنھنجي مرضي مطابق بڻائڻ لاءِ ھڪ يا وڌيڪ زمرا چونڊيو.';

  @override
  String get onboardingAiTitle => 'پنھنجو AI اسسٽنٽ ڳنڍيو';

  @override
  String get onboardingAiSubtitle =>
      'MCP ذريعي Claude، Gemini، ChatGPT، يا Cursor مان اشتهار ڳولھيو، قيمتون ڀيٽيو، ۽ الرٽس حاصل ڪريو.';

  @override
  String get onboardingSignInConnectAi => 'سائن ان ڪريو ۽ AI ڳنڍيو';

  @override
  String get onboardingStartExploring => 'ڳولھا شروع ڪريو';

  @override
  String get authSignInTitle => 'Sell-Ox ۾ سائن ان ڪريو';

  @override
  String get authSignInSubtitle =>
      'اڳتي وڌڻ لاءِ پنھنجي فون نمبر يا Google سان تصديق ڪريو.';

  @override
  String get authReasonDeals =>
      'پنھنجو نمبر شيئر ڪرڻ کان سواءِ محفوظ طريقي سان چيٽ ڪرڻ لاءِ سائن ان ڪريو.';

  @override
  String get authReasonSell => 'اشتهار پوسٽ ڪرڻ لاءِ پنھنجو نمبر تصديق ڪريو.';

  @override
  String get authReasonDefault =>
      'شيون محفوظ ڪرڻ، چيٽ ڪرڻ ۽ آفرون ڏيڻ لاءِ سائن ان ڪريو.';

  @override
  String get authMobileNumberLabel => 'موبائل نمبر';

  @override
  String get authMobileNumberHint => '10 انگن وارو موبائل نمبر';

  @override
  String get authMobileNumberInvalid => 'صحيح موبائل نمبر داخل ڪريو.';

  @override
  String get authSendOtp => '6 انگن وارو OTP موڪليو';

  @override
  String get authSendingOtp => 'ڪوڊ موڪليو پيو وڃي...';

  @override
  String get authOr => 'يا';

  @override
  String get authContinueWithGoogle => 'Google سان جاري رکو';

  @override
  String get authGoogleUnavailable =>
      'ھن بلڊ تي Google Sign-In ترتيب ڏنل ناهي.';

  @override
  String get authDpdpNotice =>
      'جاري رکڻ سان، توهان Sell-Ox جي شرطن ۽ رازداري پاليسي (DPDP ايڪٽ مطابق) سان متفق آهيو.';

  @override
  String get authOtpTitle => 'پنھنجو نمبر تصديق ڪريو';

  @override
  String authOtpSentTo(String phone) {
    return '$phone تي موڪليل 6 انگن وارو ڪوڊ داخل ڪريو';
  }

  @override
  String get authOtpVerifyButton => 'تصديق ڪريو ۽ جاري رکو';

  @override
  String get authOtpVerifying => 'تصديق ٿي رھي آھي...';

  @override
  String authOtpResendIn(int seconds) {
    return '${seconds}s ۾ OTP وري موڪليو';
  }

  @override
  String get authOtpResendButton => 'OTP وري موڪليو';

  @override
  String authOtpExpiresIn(String time) {
    return 'ڪوڊ $time ۾ ختم ٿي ويندو';
  }

  @override
  String get authOtpExpired =>
      'OTP ختم ٿي ويو آهي. مھرباني ڪري نئون ڪوڊ گھرايو.';

  @override
  String get authOtpInvalid => 'غلط ڪوڊ. مھرباني ڪري وري ڪوشش ڪريو.';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'غلط ڪوڊ. $remaining ڪوششون باقي آهن.';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'OTP جون گھڻيون ڪوششون. ${seconds}s ۾ وري ڪوشش ڪريو يا Google استعمال ڪريو.';
  }

  @override
  String get authUseGoogleInstead => 'ان جي بدران Google Sign-In استعمال ڪريو';

  @override
  String get authNoInternet =>
      'انٽرنيٽ ڪنيڪشن ناهي. سائن ان ڪرڻ لاءِ انٽرنيٽ سان ڳنڍيو.';

  @override
  String get placeholderComingSoon => 'ھن مرحلي ۾ جلد اچي رھيو آھي.';

  @override
  String get navExploreSemantic => 'نقشي وارو ڳولھا ٽيب';

  @override
  String get navBrowseSemantic => 'لسٽ ڏسڻ وارو ٽيب';

  @override
  String get navSellSemantic => 'اشتهار ٺاهيو (وڪڻو)';

  @override
  String get navDealsSemantic => 'سودن وارو ٽيب';

  @override
  String get navMeSemantic => 'منھنجو پروفائل ٽيب';

  @override
  String get actionEdit => 'ترميم ڪريو';

  @override
  String get actionDelete => 'ختم ڪريو';

  @override
  String get actionViewAll => 'سڀ ڏسو';

  @override
  String get actionChat => 'چيٽ';

  @override
  String get actionMakeOffer => 'آفر ڏيو';

  @override
  String get actionClear => 'صاف ڪريو';

  @override
  String get actionDone => 'ٿي ويو';

  @override
  String get actionCopy => 'ڪاپي ڪريو';

  @override
  String get actionCopied => 'ڪاپي ٿي ويو';

  @override
  String get actionSignIn => 'سائن ان';

  @override
  String get actionSignOut => 'سائن آئوٽ';

  @override
  String get statusLoading => 'لوڊ ٿي رھيو آھي...';

  @override
  String get statusEmpty => 'اڃا ڏيکارڻ لاءِ ڪجھ به ناهي';

  @override
  String get statusOfflineShort => 'آف لائن';

  @override
  String get statusDraft => 'ڊرافٽ';

  @override
  String get statusSold => 'وڪامي ويو';

  @override
  String get statusReserved => 'محفوظ ٿيل';

  @override
  String get statusExpired => 'ختم ٿيل';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count نه پڙھيل پيغام',
      one: '1 نه پڙھيل پيغام',
      zero: 'ڪو نه پڙھيل پيغام ناهي',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count منظورين جو انتظار آهي',
      one: '1 منظوري التوا ۾ آهي',
      zero: 'ڪا منظوري التوا ۾ ناهي',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count فوٽو',
      one: '1 فوٽو',
      zero: 'ڪو فوٽو ناهي',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI ايڪشن جون منظورين جو جائزو';

  @override
  String get agentActionsSubtitle =>
      'پنھنجي ڳنڍيل AI اسسٽنٽ پاران گھربل ڪمن جو جائزو وٺو ۽ منظور ڪريو.';

  @override
  String get assistantTitle => 'Sell-Ox اسسٽنٽ';

  @override
  String get assistantSubtitle =>
      'اشتهار ڳولھڻ، قيمتون ڀيٽڻ، يا الرٽس سيٽ ڪرڻ لاءِ English يا Malayalam ۾ پڇو.';

  @override
  String get searchImageTitle => 'فوٽو سان ڳولھا';

  @override
  String get searchImageSubtitle =>
      'ويجھو ھڪجھڙا اشتهار ڳولھڻ لاءِ فوٽو ڪڍو يا چونڊيو.';

  @override
  String get sellVerifyPhonePrompt =>
      'اشتهار پوسٽ ڪرڻ کان اڳ پنھنجو فون نمبر تصديق ڪريو.';

  @override
  String get offerTitle => 'آفرون';

  @override
  String get offerSendTitle => 'آفر ڏيو';

  @override
  String get offerCounterTitle => 'جوابي آفر';

  @override
  String get offerAmountLabel => 'آفر جي رقم (₹)';

  @override
  String get offerAmountHint => 'پنھنجي آفر جي قيمت داخل ڪريو';

  @override
  String get offerAmountInvalid => 'صحيح آفر جي رقم داخل ڪريو.';

  @override
  String get offerMessageHint => 'وڪڻندڙ لاءِ اختياري پيغام';

  @override
  String get offerSubmitButton => 'آفر موڪليو';

  @override
  String get offerCounterButton => 'جوابي آفر';

  @override
  String get offerAcceptButton => 'آفر قبول ڪريو';

  @override
  String get offerRejectButton => 'آفر رد ڪريو';

  @override
  String get offerWithdrawButton => 'آفر واپس وٺو';

  @override
  String get offerStatusPending => 'التوا ۾';

  @override
  String get offerStatusAccepted => 'قبول ٿيل';

  @override
  String get offerStatusRejected => 'رد ٿيل';

  @override
  String get offerStatusCountered => 'جوابي آفر ڏني وئي';

  @override
  String get offerStatusWithdrawn => 'واپس ورتل';

  @override
  String get offerStatusExpired => 'ختم ٿيل';

  @override
  String offerExpiresIn(String time) {
    return 'آفر $time ۾ ختم ٿي ويندي';
  }

  @override
  String get offerSentConfirmation => 'آفر وڪڻندڙ ڏانھن موڪلي وئي آهي.';

  @override
  String get offerAcceptedConfirmation =>
      'آفر قبول ٿي وئي. چيٽ ۾ محفوظ طريقي سان سامان کڻڻ جو طئي ڪريو.';

  @override
  String get offerEmptyState => 'اڃا ڪا آفر ناهي.';

  @override
  String get fairPriceTitle => 'مناسب قيمت جو اندازو';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'عام حد: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'مارڪيٽ جي وچ واري قيمت: $median';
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
      other: '$count ملندڙ اشتهارن جي بنياد تي',
      one: '1 ملندڙ اشتهار جي بنياد تي',
      zero: 'ڀيٽ لاءِ ڪي اشتهار نه آهن',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'ڀروسيمند اندازي لاءِ ويجھو ڪافي ڊيٽا ناهي.';

  @override
  String get fairPriceDisclaimer =>
      'اندازا ويجھو تازن ملندڙ اشتهارن تي ٻڌل آهن ۽ حالت موجب تبديل ٿي سگھن ٿا.';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'مارڪيٽ جي وچ واري قيمت کان $percent% گھٽ';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'مارڪيٽ جي وچ واري قيمت کان $percent% وڌيڪ';
  }

  @override
  String get assistantInputHint => 'English يا Malayalam ۾ ڪجھ به پڇو...';

  @override
  String get assistantSendSemantic => 'اسسٽنٽ ڏانھن پيغام موڪليو';

  @override
  String get assistantThinking => 'سوچي رھيو آھي...';

  @override
  String get assistantClearChat => 'چيٽ صاف ڪريو';

  @override
  String get assistantError =>
      'اسسٽنٽ ھن وقت جواب نه ڏئي سگھيو. مھرباني ڪري وري ڪوشش ڪريو.';

  @override
  String get assistantWelcome =>
      'سلام! مان توهان لاءِ ويجھو اشتهار ڳولھي، مناسب قيمتون چڪاسي، يا الرٽس سيٽ ڪري سگھان ٿو.';

  @override
  String get assistantSuggestionNearby => 'ويجھو اسڪوٽر ڳولھيو';

  @override
  String get assistantSuggestionFairPrice => 'ڇا ھيءَ قيمت مناسب آهي؟';

  @override
  String get assistantSuggestionAlert =>
      'جڏهن قيمتون گھٽجن ته مون کي الرٽ ڪريو';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count ملندڙ اشتهار مليا',
      one: '1 ملندڙ اشتهار مليو',
      zero: 'ڪو ملندڙ اشتهار نه مليو',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'منظوري جو انتظار';

  @override
  String get agentActionStatusApproved => 'منظور ٿيل';

  @override
  String get agentActionStatusRejected => 'رد ٿيل';

  @override
  String get agentActionStatusExpired => 'ختم ٿيل';

  @override
  String get agentActionStatusExecuted => 'مڪمل ٿيل';

  @override
  String get agentActionConfirmApprove => 'ڇا ھن AI عمل کي منظور ڪجي؟';

  @override
  String get agentActionConfirmReject => 'ڇا ھن AI عمل کي رد ڪجي؟';

  @override
  String get agentActionEmpty =>
      'توهان جي منظوري لاءِ ڪو AI عمل انتظار ۾ ناهي.';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName پاران درخواست ڪيل';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time ۾ ختم ٿيندو';
  }

  @override
  String get agentActionHitlNotice =>
      'ڳنڍيل AI اسسٽنٽن جي تبديلي وارن عملن لاءِ ھميشہ توهان جي دستي منظوري ضروري آهي.';

  @override
  String get boostTitle => 'اشتهار کي بوسٽ ڪريو';

  @override
  String get boostSubtitle =>
      'پرموٽ ڪيل جاءِ سان ويجھو وڌيڪ خريدارن تائين پھچو.';

  @override
  String get boostPlan3Days => '3-ڏينھن جو بوسٽ';

  @override
  String get boostPlan7Days => '7-ڏينھن جو بوسٽ';

  @override
  String get boostPlanTop7Days => 'مٿيون سلاٽ (7 ڏينھن)';

  @override
  String get boostCheckoutCta => 'ادائگي ڏانھن اڳتي وڌو';

  @override
  String get boostActiveLabel => 'بوسٽ فعال آهي';

  @override
  String boostExpiresOn(String date) {
    return 'بوسٽ $date تي ختم ٿيندو';
  }

  @override
  String get boostFairnessCapNote =>
      'انصاف جي حد: هر صفحي تي وڌ ۾ وڌ 2 پرموٽ ڪيل اشتهار.';

  @override
  String get nudgePriceDropTitle => 'تجويز ڪيل قيمت ۾ گھٽتائي';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'ويجھو وڌيڪ خريدارن کي راغب ڪرڻ لاءِ پنھنجي قيمت گھٽائي $suggestedPrice ڪريو.';
  }

  @override
  String get nudgePriceDropApply => 'قيمت لاڳو ڪريو';

  @override
  String get nudgePriceDropDismiss => 'رد ڪريو';

  @override
  String get scamShieldTitle => 'فراڊ کان بچاءُ جي خبرداري';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox تي محفوظ رهو. شيءِ ڏسڻ کان اڳ ڪڏهن به اڳواٽ رقم نه ڏيو ۽ نه OTP شيئر ڪريو.';

  @override
  String get scamShieldOffPlatformPayment =>
      'ايپ کان ٻاهر يا شڪي لنڪس ذريعي ادائگي جي درخواستن کان محتاط رهو.';

  @override
  String get scamShieldOtpWarning =>
      'پنھنجو OTP، UPI PIN، يا بينڪ جون تفصيلون ڪنھن سان به شيئر نه ڪريو.';

  @override
  String get scamShieldAdvanceWarning =>
      'غير تصديق ٿيل شين لاءِ اڳواٽ رقم يا ڪوريئر فيس موڪلڻ کان پاسو ڪريو.';

  @override
  String get scamShieldReportButton => 'شڪي سرگرمي رپورٽ ڪريو';

  @override
  String get scamShieldSafetyTipsButton => 'حفاظتي مشورا';

  @override
  String get scamShieldDismissButton => 'سمجھي ويس';

  @override
  String get quietHoursTitle => 'خاموش ڪلاڪ';

  @override
  String get quietHoursSubtitle => 'آرام وقت غير ضروري نوٽيفڪيشنز بند رکو.';

  @override
  String get quietHoursToggleLabel => 'خاموش ڪلاڪ فعال ڪريو';

  @override
  String get quietHoursStartLabel => 'شروع جو وقت';

  @override
  String get quietHoursEndLabel => 'ختم ٿيڻ جو وقت';

  @override
  String quietHoursActiveHint(String time) {
    return 'نوٽيفڪيشنز $time تائين بند آهن';
  }

  @override
  String get quietHoursSaved => 'خاموش ڪلاڪ اپ ڊيٽ ٿي ويا.';

  @override
  String get lowDataModeTitle => 'گھٽ ڊيٽا موڊ';

  @override
  String get lowDataModeSubtitle =>
      'سست انٽرنيٽ تي موبائل ڊيٽا جو استعمال گھٽايو.';

  @override
  String get lowDataModeToggleLabel => 'گھٽ ڊيٽا موڊ فعال ڪريو';

  @override
  String get lowDataModeDescription =>
      'گھٽ ريزوليوشن وارا فوٽو لوڊ ڪري ٿو، وڊيو آٽو پلي بند ڪري ٿو، ۽ نقشي جا ٽائلس وڌيڪ دير تائين محفوظ رکي ٿو.';

  @override
  String get oauthClientsTitle => 'ڳنڍيل AI اسسٽنٽس';

  @override
  String get oauthClientsSubtitle =>
      'پنھنجي Sell-Ox اڪائونٽ سان ڳنڍيل ٻاهرين ايپس جو انتظام ڪريو.';

  @override
  String get oauthClientsEmpty => 'اڃا ڪو AI اسسٽنٽ ڳنڍيل ناهي.';

  @override
  String get oauthClientDisconnect => 'ڌار ڪريو';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return 'ڇا $clientName کي ڌار ڪجي؟ اهو فوراً توهان جي اڪائونٽ تائين رسائي وڃائي ڇڏيندو.';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'آخري استعمال $time';
  }

  @override
  String get oauthScopeWriteBadge => 'لکڻ جي رسائي';

  @override
  String get oauthScopeListingsWrite => 'اشتهار ڊرافٽ ۽ ترميم ڪريو';

  @override
  String get oauthScopeOffersWrite => 'آفرون تيار ڪريو';

  @override
  String get oauthScopeAlertsWrite => 'الرٽس منظم ڪريو';

  @override
  String get videoTitle => 'مختصر وڊيو';

  @override
  String get videoAddButton => 'مختصر وڊيو شامل ڪريو';

  @override
  String get videoRecordButton => 'وڊيو رڪارڊ ڪريو';

  @override
  String get videoPickButton => 'گيلري مان چونڊيو';

  @override
  String videoDurationLimitHint(int seconds) {
    return 'وڌ ۾ وڌ ${seconds}s مختصر وڊيو';
  }

  @override
  String get videoUploading => 'وڊيو اپ لوڊ ٿي رھي آھي...';

  @override
  String get videoProcessing => 'وڊيو پروسيس ٿي رھي آھي...';

  @override
  String get videoReady => 'وڊيو تيار آهي';

  @override
  String get videoRemoveButton => 'وڊيو هٽايو';

  @override
  String get videoPlaySemantic => 'وڊيو هلايو';

  @override
  String get videoPauseSemantic => 'وڊيو روڪيو';

  @override
  String get videoMuteSemantic => 'وڊيو آواز بند ڪريو';

  @override
  String get videoUnmuteSemantic => 'وڊيو آواز کولو';

  @override
  String videoErrorTooLong(int seconds) {
    return 'وڊيو $seconds سيڪنڊن يا ان کان گھٽ هجڻ گھرجي.';
  }

  @override
  String get videoErrorUploadFailed =>
      'وڊيو اپ لوڊ نه ٿي سگھي. مھرباني ڪري وري ڪوشش ڪريو.';

  @override
  String get languagePickerTitle => 'ٻولي چونڊيو';

  @override
  String get languageSearchHint => 'ٻولي ڳولھيو';

  @override
  String get languageBetaBadge => 'Beta';

  @override
  String get languageListingNote =>
      'اشتهار English ۾ لکيل آهن. زمرا ۽ ليبل توهان جي ٻولي موجب هوندا.';

  @override
  String get languageComingSoonHeader => 'جلد اچي رھيو آھي';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language جلد اچي رھيو آھي — في الحال $fallback ڏيکاريو پيو وڃي.';
  }

  @override
  String get agentActionsAppBarTitle => 'ايجنٽ ايڪشن انباڪس';

  @override
  String get agentActionsAll => 'سڀ';

  @override
  String get agentActionsPending => 'زير التوا';

  @override
  String get agentActionsApproved => 'منظور ٿيل';

  @override
  String get agentActionsRejected => 'رد ٿيل';

  @override
  String get agentActionsExpired => 'مدت ختم';

  @override
  String get agentActionsEmptyState =>
      'هن وقت منظوري جي انتظار ۾ ڪو به ايجنٽ ايڪشن ناهي.';

  @override
  String get agentActionsApprove => 'منظور ڪريو';

  @override
  String get agentActionsEditAndApprove => 'تبديل ۽ منظور ڪريو';

  @override
  String get agentActionsReject => 'رد ڪريو';

  @override
  String get agentActionsCancel => 'منسوخ ڪريو';

  @override
  String get agentActionsRefresh => 'ريفريش ڪريو';

  @override
  String get agentActionsDismiss => 'بند ڪريو';

  @override
  String get agentActionsStaleBannerTitle =>
      'ايڪشن جي حالت تبديل ٿي وئي (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'منظوري کان اڳ جائزو وٺو ۽ تبديل ڪريو';

  @override
  String get agentActionsProposedChanges => 'تجويز ڪيل تبديليون';

  @override
  String get agentActionsInvalidAmount => 'صحيح مثبت INR رقم داخل ڪريو';

  @override
  String get agentActionsBefore => 'اڳ';

  @override
  String get agentActionsAfter => 'پوءِ';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count زير التوا';
  }

  @override
  String get agentActionsCountdownExpired => 'مدت ختم';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '${hours}h ${minutes}m باقي';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '${minutes}m ${seconds}s باقي';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '${seconds}s باقي';
  }

  @override
  String get aiConnectAppBarTitle => 'پنھنجي AI سان ڳنڍيو (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude، Gemini، ChatGPT يا Cursor ۾ Sell-Ox استعمال ڪريو';

  @override
  String get aiConnectHeroSubhead =>
      'پنھنجي AI کان Technopark جي ويجھو پلاٽن بابت پڇو، بائيڪن جو مقابلو ڪريو، يا اصل وقت ۾ مناسب قيمتون چيڪ ڪريو.';

  @override
  String get aiConnectTryAskingTitle => 'پنھنجي AI کان پڇڻ جي ڪوشش ڪريو';

  @override
  String get aiConnectCopiedToast => 'ڪلپ بورڊ تي ڪاپي ٿي ويو';

  @override
  String get aiConnectServerOnline => 'سرور آن لائن آھي';

  @override
  String get aiConnectServerOffline => 'سرور آف لائن آھي';

  @override
  String get aiConnectCopyUrl => 'URL ڪاپي ڪريو';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'اڄ $used / $limit ڪالز ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'روزانو صبح 05:30 IST تي ري سيٽ ٿئي ٿو';

  @override
  String get aiConnectShowOnceTitle =>
      'ھي ٽوڪن ھاڻي ڪاپي ڪريو — ھي ٻيھر نه ڏيکاريو ويندو';

  @override
  String get aiConnectShowOnceBody =>
      'توهان جي حفاظت لاءِ، Sell-Ox صرف هڪ طرفو SHA-256 ھيش محفوظ ڪري ٿو.';

  @override
  String get aiConnectCopyToken => 'ٽوڪن ڪاپي ڪريو';

  @override
  String get aiConnectDismiss => 'رد ڪريو';

  @override
  String get aiConnectConfigSnippetsTitle => '1-ٽيپ ڪلائنٽ ڪانفگ سنيپٽس';

  @override
  String get aiConnectCopyConfig => 'ڪانفگ ڪاپي ڪريو';

  @override
  String get aiConnectPatSectionTitle => 'پرسنل ايڪسيس ٽوڪنز (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT ٺاھيو';

  @override
  String get aiConnectNoTokensYet =>
      'اڃا تائين ڪو ٽوڪن ناھي. پنھنجي AI ڪلائنٽ سان ڳنڍڻ لاءِ صرف پڙھڻ وارو PAT ٺاھيو.';

  @override
  String get aiConnectRevoke => 'منسوخ ڪريو';

  @override
  String get aiConnectRevokeAllTitle => 'سڀ AI رسائي منسوخ ڪريو';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'سڀني AI ڪلائنٽس تان سڀ فعال PAT ٽوڪنز فوري طور باطل ڪريو.';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'سڀ AI ٽوڪنز منسوخ ڪريو؟';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'هر ڳنڍيل AI ڪلائنٽ فوري طور رسائي وڃائي ويهندو (401 UNAUTHORIZED).';

  @override
  String get aiConnectCancel => 'منسوخ';

  @override
  String get aiConnectConfirm => 'تصديق ڪريو';

  @override
  String get aiConnectAuditTitle => 'MCP آڊٽ لاگ';

  @override
  String get aiConnectAuditEmpty =>
      'اڃا تائين ڪا AI ٽول سرگرمي ناھي — مٿان کان ڪانفگ ڪاپي ڪريو ۽ پنھنجي AI کان Sell-Ox بابت پڇو!';

  @override
  String get aiConnectLoadMore => 'وڌيڪ لوڊ ڪريو';

  @override
  String get aiConnectCreatePatTitle => 'پرسنل ايڪسيس ٽوڪن ٺاھيو';

  @override
  String get aiConnectTokenLabel => 'ٽوڪن ليبل';

  @override
  String get aiConnectTokenLabelHint => 'مثال: Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'اسڪوپس (Phase 1 صرف پڙھڻ)';

  @override
  String get aiConnectPhase2Badge => 'Phase 2';

  @override
  String get aiConnectExpiryLabel => 'مدت ختم ٿيڻ';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days ڏينھن';
  }

  @override
  String get aiConnectAllTools => 'سڀ';

  @override
  String get aiConnectNeverUsed => 'ڪڏھن استعمال نه ٿيو';

  @override
  String get aiConnectRefresh => 'ريفريش ڪريو';

  @override
  String get aiConnectConnectedOauthTitle => 'ڳنڍيل OAuth 2.1 ڪلائنٽس';

  @override
  String get aiConnectScopeListingsReadLabel => 'لسٽنگس پڙھو';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'عوامي لسٽنگس ڳوليو، براؤز ڪريو، مقابلو ڪريو ۽ جاچيو.';

  @override
  String get aiConnectScopeMarketReadLabel => 'مارڪيٽ انگ اکر پڙھو';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'مناسب قيمت جا بينڊ، علائقائي اوسط ۽ قيمت جا رجحان.';

  @override
  String get aiConnectScopeAccountReadLabel => 'منھنجو اڪائونٽ پڙھو';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'پنھنجيون محفوظ ڪيل شيون، الرٽس ۽ لسٽنگ خلاصا ڏسو.';

  @override
  String get aiConnectScopeListingsWriteLabel => 'لسٽنگس لکو';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'لسٽنگس جو مسودو ٺاھيو، اپڊيٽ ڪريو، شايع ڪريو يا وڪرو ٿيل نشان لڳايو (HITL منظوري).';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'الرٽس منظم ڪريو';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'محفوظ ڪيل ڳولاون ۽ واچ لسٽ جون شيون ٺاھيو يا روڪيو.';

  @override
  String get aiConnectScopeOffersWriteLabel => 'آفرون موڪليو';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'توهان جي واضح منظوري کان پوءِ آفرون پيش ڪريو.';

  @override
  String get aiConnectStarterPlotsTitle => 'بھترين قيمت وارا پلاٽ';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam کان 5 km اندر ₹60 لک کان گهٽ قيمت وارا بھترين رھائشي پلاٽ ڳوليو ۽ في cent قيمت جو مقابلو ڪريو.';

  @override
  String get aiConnectStarterScooterTitle => 'اسڪوٽر جي قيمت جي جاچ';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram ۾ ₹55,000 کان گهٽ Honda Activa لسٽنگس جو مقابلو ڪريو ۽ بھترين ڊيلز ڏيکاريو.';

  @override
  String get aiConnectStarterLaptopTitle => 'ويجھو ليپ ٽاپ ڊيلز';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom يا Kowdiar جي ويجھو ₹45,000 کان گهٽ 16 GB RAM وارن تصديق ٿيل ليپ ٽاپن جي لسٽ ڏيو.';

  @override
  String get aiConnectOauthEmpty => 'اڃا تائين ڪو OAuth 2.1 ڪلائنٽ ڳنڍيل ناھي.';

  @override
  String get aiConnectOauthDisconnect => 'الڳ ڪريو';

  @override
  String get aiConnectOauthWriteNotice =>
      'لکڻ واريون اسڪوپس لاءِ توهان جي واضح HITL منظوري ضروري آھي.';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'ھميشه پڇو (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'ھر لکڻ واري ٽول ڪال توهان جي نظرثاني لاءِ هڪ زيرِ التواء HITL تجويز ٺاھي ٿي.';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'گھٽ خطري وارن عملن جي اجازت ڏيو (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING ۽ ASK_QUESTION پاڻمرادو منظور ٿين ٿا؛ وڏي اثر وارن لکڻين لاءِ اڃا به منظوري ضروري آھي.';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'لکڻ جي ڪڏھن اجازت نه ڏيو (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'ھن MCP ڪلائنٽ تان سڀ لکڻ يا تبديلي واريون ٽول ڪالز روڪي ٿو (صرف پڙھڻ جي رسائي).';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName لاءِ MCP منظوري پاليسي';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP منظوري پاليسي';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'خبردار (NEVER_ALLOW): $clientName تان سڀ لکڻ ۽ تبديلي واريون ٽول ڪالز بغير HITL تجويزون قطار ۾ رکي فوري طور رد ڪيون وينديون.';
  }

  @override
  String get alertsTitle => 'محفوظ ڳولا ۽ الرٽس';

  @override
  String get alertsSettingsTooltip => 'الرٽ ترجيحون';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit مان $used الرٽس استعمال ٿيل';
  }

  @override
  String get alertsQuotaReached =>
      'الرٽ جي حد پوري ٿي وئي — ڪا غير استعمال ٿيل ڳولا هٽايو يا اپگريڊ ڪريو';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km دائرو';
  }

  @override
  String get alertsPolygonBadge => 'ٺاهيل علائقو';

  @override
  String alertsNewMatches(int count) {
    return '$count نوان';
  }

  @override
  String get alertsPausedLabel => 'روڪيل';

  @override
  String get alertsFrequencyInstant => 'فوري';

  @override
  String get alertsFrequencyDaily => 'روزانو';

  @override
  String get alertsFrequencyWeekly => 'هفتيوار';

  @override
  String get alertsFrequencyOff => 'بند';

  @override
  String get alertsFrequencyUnknown => 'اڻڄاتل';

  @override
  String get alertsFrequencyInstantDesc => 'نوان نتيجا ايندي ئي اطلاع ڏيو.';

  @override
  String get alertsFrequencyDailyDesc => 'هر روز هڪ خلاصو.';

  @override
  String get alertsFrequencyWeeklyDesc => 'هر هفتي هڪ خلاصو.';

  @override
  String get alertsFrequencyOffDesc => 'روڪيل — ڪو به اطلاع نه موڪليو ويندو.';

  @override
  String get alertsViewMatches => 'نتيجا ڏسو';

  @override
  String get alertsShowOnMap => 'نقشو';

  @override
  String get alertsRename => 'نالو بدلايو';

  @override
  String get alertsRenameTitle => 'الرٽ جو نالو بدلايو';

  @override
  String get alertsNameFieldLabel => 'الرٽ جو نالو';

  @override
  String get alertsDelete => 'هٽايو';

  @override
  String get alertsDeleteTitle => 'محفوظ ڳولا هٽايو؟';

  @override
  String get alertsDeleteMessage =>
      'توهان کي هن ڳولا لاءِ الرٽس ملڻ بند ٿي ويندا.';

  @override
  String get alertsSave => 'محفوظ ڪريو';

  @override
  String get alertsCancel => 'منسوخ ڪريو';

  @override
  String get alertsEmptyTitle => 'ڪي به محفوظ ڳولا الرٽس ناهن';

  @override
  String get alertsEmptySubtitle =>
      'ڳولا يا برائوز ۾ فلٽر لڳايو ۽ فوري الرٽس لاءِ محفوظ ڳولا تي ٽيپ ڪريو.';

  @override
  String get alertsExploreMap => 'نقشو ڏسو';

  @override
  String get alertsLoadError => 'محفوظ ڳولا لوڊ نه ٿي سگهي';

  @override
  String get alertsUpdateError => 'الرٽ اپڊيٽ نه ٿي سگهيو';

  @override
  String get alertsRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'گهڻ-ڪنڊي علائقي جو ڏيک ($count ڪنڊون)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'علائقي جو ڏيک';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI اسسٽنٽ';

  @override
  String get assistantComposerHint =>
      'اشتهارن، مناسب قيمتن، يا آفرن بابت پڇو...';

  @override
  String get assistantSend => 'موڪليو';

  @override
  String get assistantStop => 'روڪيو';

  @override
  String get assistantAskAiTitle => 'AI کان پڇو';

  @override
  String get assistantAskAiSubtitle =>
      'توهان جي فعال موڊ، جڳهه، ۽ ٻولي کان واقف.';

  @override
  String get assistantListingContextPrefix => 'اشتهار:';

  @override
  String get assistantClearScope => 'صاف ڪريو';

  @override
  String get assistantApprovalRequired => 'منظوري گهربل آهي';

  @override
  String get assistantApprove => 'منظور ڪريو';

  @override
  String get assistantReject => 'رد ڪريو';

  @override
  String get assistantApproved => 'منظور ٿيل';

  @override
  String get assistantRejected => 'رد ٿيل';

  @override
  String get assistantToolRunning => 'هلي رهيو آهي...';

  @override
  String get assistantToolDone => 'مڪمل';

  @override
  String get assistantToolFailed => 'ناڪام';

  @override
  String get assistantViewListing => 'ڏسو';

  @override
  String get assistantRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String get assistantStreaming => 'سوچي رهيو آهي...';

  @override
  String get assistantSendOfferLabel => 'آفر موڪليو';

  @override
  String get assistantAskSellerLabel => 'وڪرو ڪندڙ کان سوال پڇو';

  @override
  String get assistantDefaultFairDealsLabel => 'ويجهو مناسب ڊيلز';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'مون کي هن وقت منهنجي ويجهو بهترين ڊيل وارا اشتهار ڏيکاريو.';

  @override
  String get assistantDefaultCompareLabel => 'بهترين اختيارن جو مقابلو ڪريو';

  @override
  String get assistantDefaultComparePrompt =>
      'قيمت ۽ قدر جي لحاظ کان هن موڊ ۾ مٿين 3 اشتهارن جو مقابلو ڪريو.';

  @override
  String get assistantDefaultDraftOfferLabel => 'آفر جو مسودو ٺاهيو';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'مون کي پسند آيل اشتهار لاءِ مناسب آفر تيار ڪرڻ ۾ مدد ڪريو.';

  @override
  String get browseFilters => 'فلٽر';

  @override
  String get browseSort => 'ترتيب';

  @override
  String get browseMapView => 'نقشو';

  @override
  String get browseResetAll => 'سڀ ٻيهر سيٽ ڪريو';

  @override
  String get browseAllCategories => 'سڀ';

  @override
  String get browseGridTooltip => 'گرڊ ڏيک';

  @override
  String get browseListTooltip => 'لسٽ ڏيک';

  @override
  String get browseEmptyTitle => 'انهن فلٽرن لاءِ ڪي به نتيجا نه مليا';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'هينئر $radiusKm km اندر ڪي به لسٽنگون نه مليون.';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'هينئر $areaLabel ۾ ڪي به لسٽنگون نه مليون.';
  }

  @override
  String get browseAllIndiaLabel => 'سڄو هندستان';

  @override
  String get browseWidenRadius => 'علائقو وڌايو';

  @override
  String get browseClearFilters => 'فلٽر صاف ڪريو';

  @override
  String get browseRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String get browseRetryLoadMore => 'وڌيڪ لوڊ ڪرڻ جي ٻيهر ڪوشش ڪريو';

  @override
  String get browseEndOfFeed => 'توهان سڀ ملندڙ لسٽنگون ڏسي ورتيون آهن';

  @override
  String get browseOfflineBanner =>
      'آف لائن — محفوظ ڪيل لسٽنگون ڏيکاري رهيا آهيون';

  @override
  String get browseErrorLoading => 'هينئر لسٽنگون لوڊ نه ٿي سگهيون';

  @override
  String get browseSelectCategoryHint =>
      'ڊائنامڪ اسڪيما فلٽرن لاءِ ذيلي زمرو چونڊيو';

  @override
  String browseResultsCount(int count) {
    return '$count نتيجا';
  }

  @override
  String get browseSortNewest => 'نئون ترين';

  @override
  String get browseSortNearest => 'ويجهو ترين';

  @override
  String get browseSortPriceAsc => 'قيمت: گهٽ کان وڌيڪ';

  @override
  String get browseSortPriceDesc => 'قيمت: وڌيڪ کان گهٽ';

  @override
  String get browseSortRelevance => 'مطابقت';

  @override
  String get browseSortBestValue => 'بهترين قدر';

  @override
  String get browseSortMostSaved => 'سڀ کان وڌيڪ محفوظ ڪيل';

  @override
  String get browseSortSubtitleBestValue =>
      'مناسب قيمت، فاصلي ۽ ڀروسي جي بنياد تي متوازن';

  @override
  String get browseSortSubtitleNewest => 'سڀ کان پهرين تازيون لسٽنگون';

  @override
  String get browseSortSubtitleNearest => 'سڀ کان پهرين ويجهيون لسٽنگون';

  @override
  String get browseSortSubtitlePriceAsc => 'سڀ کان پهرين گهٽ قيمت';

  @override
  String get browseSortSubtitlePriceDesc => 'سڀ کان پهرين وڌيڪ قيمت';

  @override
  String get browseSortSubtitleRelevance => 'سڀ کان پهرين بهترين لفظي مطابقت';

  @override
  String get browseSortSubtitleMostSaved =>
      'خريدارن پاران سڀ کان وڌيڪ محفوظ ڪيل';

  @override
  String get browseRailRecentlyViewed => 'تازو ڏٺل';

  @override
  String get browseRailBecauseYouSaved => 'ڇاڪاڻ ته توهان محفوظ ڪيو';

  @override
  String get browseReset => 'ٻيهر سيٽ ڪريو';

  @override
  String get browseDistanceAndArea => 'فاصلو ۽ علائقو';

  @override
  String get browseOffAnyArea => 'بند (ڪو به علائقو)';

  @override
  String get browseListingType => 'لسٽنگ جو قسم';

  @override
  String get browseListingTypeSale => 'وڪرو';

  @override
  String get browseListingTypeRent => 'ڪرائي تي';

  @override
  String get browseListingTypeFree => 'مفت';

  @override
  String get browseCondition => 'حالت';

  @override
  String get browseByCategory => 'زمري موجب ڏسو';

  @override
  String get browsePickSubCategoryHint =>
      'وڌيڪ خاص فلٽرن لاءِ ذيلي زمرو چونڊيو';

  @override
  String get browseApplyFilters => 'فلٽر لاڳو ڪريو';

  @override
  String get browseDistance => 'فاصلو';

  @override
  String compareTitleWithCount(int count) {
    return 'مقابلو ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'ماپ';

  @override
  String get compareDiffOnlyLabel => 'صرف فرق نمايان ڪريو';

  @override
  String get compareCrossModeWarning =>
      'مختلف موڊز جي شين جو مقابلو ٿي رهيو آهي — گڏيل قيمت، فاصلو ۽ ڀروسي جا ماپ ڏيکاري رهيا آهيون.';

  @override
  String get compareMaxFourToast =>
      'هڪ وقت ۾ وڌ ۾ وڌ 4 شين جو مقابلو ڪري سگهجي ٿو';

  @override
  String get compareCrossModeToast => 'مختلف موڊ مان شيءِ شامل ڪئي وئي';

  @override
  String get compareCopyAiPrompt => 'AI پرامپٽ ڪاپي ڪريو';

  @override
  String get comparePromptCopied => 'Claude / ChatGPT لاءِ پرامپٽ ڪاپي ٿي ويو';

  @override
  String get compareClearTray => 'صاف ڪريو';

  @override
  String get compareEmptyTitle =>
      'آمهون سامهون مقابلي لاءِ 2 کان 4 لسٽنگون چونڊيو';

  @override
  String get compareEmptySubtitle =>
      'ڪنهن به لسٽنگ کي هتي شامل ڪرڻ لاءِ مقابلي واري آئڪن تي ٽيپ ڪريو.';

  @override
  String get compareBrowseListings => 'لسٽنگون ڏسو';

  @override
  String get compareRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String get compareLoadError => 'مقابلي جو جدول لوڊ نه ٿي سگهيو';

  @override
  String get compareRowPrice => 'قيمت';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'فاصلو';

  @override
  String get compareRowCondition => 'حالت';

  @override
  String get compareRowLocality => 'علائقو';

  @override
  String get compareRowSeller => 'وڪرو ڪندڙ';

  @override
  String get compareRowVerdict => 'مناسب قيمت';

  @override
  String get compareBestBadge => 'بهترين';

  @override
  String get compareSoldBadge => 'وڪامي ويو';

  @override
  String get dealsTitle => 'سودا';

  @override
  String get dealsRoleAll => 'سڀ';

  @override
  String get dealsRoleBuying => 'خريد';

  @override
  String get dealsRoleSelling => 'وڪرو';

  @override
  String get dealsStatusOpen => 'کليل';

  @override
  String get dealsStatusArchived => 'آرڪائيو ٿيل';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'فلٽر: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count التوا ۾ AI منظوريون',
      one: '1 التوا ۾ AI منظوري',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'جائزو وٺو';

  @override
  String get dealsEmptyAllTitle => 'اڃا تائين ڪابه ڳالهه ٻولهه ناهي';

  @override
  String get dealsEmptyAllSubtitle =>
      'خريد يا وڪري لاءِ ويجهي ڪنهن به لسٽنگ مان چيٽ شروع ڪريو.';

  @override
  String get dealsEmptyBuying => 'اڃا تائين خريد جي ڪابه چيٽ ناهي';

  @override
  String get dealsEmptySelling => 'اڃا تائين وڪري جي ڪابه چيٽ ناهي';

  @override
  String get dealsEmptyArchived => 'آرڪائيو ٿيل ڪابه چيٽ ناهي';

  @override
  String get dealsExploreNearby => 'ويجهو ڳوليو';

  @override
  String get dealsArchivedToast => 'ڳالهه ٻولهه آرڪائيو ڪئي وئي';

  @override
  String get dealsUndo => 'واپس آڻيو';

  @override
  String get dealsArchive => 'چيٽ آرڪائيو ڪريو';

  @override
  String get dealsBlockUser => 'يوزر بلاڪ ڪريو';

  @override
  String get dealsReport => 'رپورٽ ڪريو';

  @override
  String get dealsMarkSold => 'وڪامجي ويو';

  @override
  String get dealsBlockedBanner =>
      'توهان هاڻي هن ڳالهه ٻولهه ۾ پيغام نٿا موڪلي سگهو.';

  @override
  String get dealsBlockConfirmTitle => 'ڇا هن يوزر کي بلاڪ ڪجي؟';

  @override
  String get dealsReportSubmitted => 'رپورٽ جمع ٿي وئي. مهرباني.';

  @override
  String get dealsCancel => 'رد ڪريو';

  @override
  String get dealsConfirm => 'تصديق ڪريو';

  @override
  String get dealsSubmit => 'جمع ڪرايو';

  @override
  String get dealsRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String get dealsTapToRetry => 'ٻيهر ڪوشش لاءِ ٽيپ ڪريو';

  @override
  String get dealsTypeMessageHint => 'پيغام لکو...';

  @override
  String get dealsTypingLabel => 'لکي رهيو آهي...';

  @override
  String get dealsPhotoLabel => 'تصوير';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox ۾ محفوظ طريقي سان ڳالهه ٻولهه شروع ڪريو';

  @override
  String get dealsScamWarningDefault =>
      'حفاظتي خبردار: ڪڏهن به اڳواٽ رقم نه ڏيو ۽ نه OTPs يا ادائيگي جا QR شيئر ڪريو.';

  @override
  String get dealsLoadError => 'ڳالهه ٻولهه لوڊ نه ٿي سگهي';

  @override
  String get dealsReconnecting => 'لائيو چيٽ ٻيهر ڳنڍجي رهي آهي...';

  @override
  String get dealsQuickReplySeller1 => 'ها، اڃا موجود آهي!';

  @override
  String get dealsQuickReplySeller2 => 'توهان ڪڏهن معائنو ڪرڻ چاهيندا؟';

  @override
  String get dealsQuickReplySeller3 => 'قيمت ۾ ٿوري گهٽتائي ممڪن آهي';

  @override
  String get dealsQuickReplySeller4 => 'ويجهي عوامي هنڌ تي ملي سگهون ٿا';

  @override
  String get dealsQuickReplyBuyer1 => 'ڇا هي اڃا موجود آهي؟';

  @override
  String get dealsQuickReplyBuyer2 => 'توهان جي آخري قيمت ڇا آهي؟';

  @override
  String get dealsQuickReplyBuyer3 => 'ڇا اسان اڄ ملي سگهون ٿا؟';

  @override
  String get dealsQuickReplyBuyer4 => 'ڇا توهان وڌيڪ تصويرون موڪلي سگهو ٿا؟';

  @override
  String get dealsAiApprovals => 'AI منظوريون';

  @override
  String get dealsFocusAddedToast => 'مکيه فوڪس سودن ۾ منتقل ڪيو ويو';

  @override
  String get dealsFocusRemovedToast => 'مکيه فوڪس سودن مان هٽايو ويو';

  @override
  String get dealsOutOfFocusAddedToast => 'غير فوڪس سودن ۾ منتقل ڪيو ويو';

  @override
  String get dealsOutOfFocusRemovedToast => 'سڀني ڳالهه ٻولهن ۾ بحال ڪيو ويو';

  @override
  String get dealsAllConversations => 'سڀ ڳالهه ٻولهيون';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'مکيه فوڪس سودا ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'مکيه فوڪس سودا · هتي پن ڪرڻ لاءِ ڪنهن به چيٽ تي ☆ ٽيپ ڪريو';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'غير فوڪس سودا ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'لڪيل ريلي ڪال برج تيار آهي ($scheme: ريلي)';
  }

  @override
  String get dealsOfferAmountLabel => 'آفر جي رقم (INR)';

  @override
  String get dealsOfferNoteLabel => 'بدلي يا پڪ اپ نوٽ (اختياري)';

  @override
  String get dealsNoSafeMeetSpots =>
      'هن هنڌ لاءِ اڃا تائين محفوظ ملاقات جا هنڌ نه ملي سگهيا.';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI سان توهان جي هنڌ ويجهو محفوظ ملاقات جا هنڌ ڳولجي رهيا آهن...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'لسٽنگ جي علائقي ويجهو تجويز ڪيل: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'توهان جي ويجهو تجويز ڪيل: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'ملاقات جا نوٽ (اختياري)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot ملاقات جي تجويز ڏيو';

  @override
  String get dealsIdVerified => 'سڃاڻپ تصديق ٿيل';

  @override
  String get dealsVerifiedDealer => 'تصديق ٿيل ڊيلر';

  @override
  String get dealsPhoneVerified => 'فون تصديق ٿيل';

  @override
  String get dealsMakeOffer => 'آفر ڏيو';

  @override
  String get dealsScheduleVisit => 'ملاقات طئي ڪريو';

  @override
  String get dealsStageToggle => 'سودي جو مرحلو';

  @override
  String get dealsIcsCopied => 'ڪئلينڊر دعوت (.ics) ڪلپ بورڊ تي ڪاپي ٿي وئي';

  @override
  String get dealsSafetySummaryCopied =>
      'حفاظتي سفر جو خلاصو شيئر ڪرڻ لاءِ ڪاپي ٿيو';

  @override
  String get dealsOfferAccepted => 'قبول ٿيل';

  @override
  String get dealsOfferDeclined => 'رد ٿيل';

  @override
  String get dealsOfferWithdrawn => 'واپس ورتل';

  @override
  String get dealsOfferExpired => 'مدت ختم';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '${hours}h ${minutes}m ۾ ختم ٿيندي';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '${minutes}m ۾ ختم ٿيندي';
  }

  @override
  String get dealsScamBannerTitle => 'محفوظ رهو — ڪڏهن به اڳواٽ رقم نه ڏيو';

  @override
  String get dealsScamBannerBody =>
      'پئسا وصول ڪرڻ لاءِ ڪڏهن به UPI اڳواٽ رقم نه موڪليو، ادائيگي جا QR اسڪين نه ڪريو، ۽ نه OTP ڪوڊ شيئر ڪريو.';

  @override
  String get dealsSpotPoliceAid => 'پوليس مددگار چوڪي';

  @override
  String get dealsSpotMetro => 'ميٽرو اسٽيشن';

  @override
  String get dealsSpotMall => 'شاپنگ مال';

  @override
  String get dealsSpotTechparkGate => 'ٽيڪ پارڪ گيٽ';

  @override
  String get dealsSpotFuelStation => 'پيٽرول پمپ';

  @override
  String get dealsSpotPublicLandmark => 'عوامي نشاني';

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
    return 'Sell-Ox حفاظتي سفر جو خلاصو\n• شيءِ: $listingTitle\n• ملاقات: $counterpartyName\n• وقت: $formattedIst\n• هنڌ: $location$spotTag\n• حالت: $status\nحفاظتي ياددهاني: عوامي يا CCTV وارن هنڌن تي ملو. ڪڏهن به UPI اڳواٽ رقم نه ڏيو يا OTP شيئر نه ڪريو.';
  }

  @override
  String get dealsTimelineInquiry => 'پڇا ڳاڇا';

  @override
  String get dealsTimelineNegotiating => 'ڳالهه ٻولهه جاري';

  @override
  String get dealsTimelineVisitScheduled => 'ملاقات طئي ٿيل';

  @override
  String get dealsTimelineAgreed => 'راضي';

  @override
  String get dealsTimelineCompleted => 'مڪمل';

  @override
  String get dealsChatOnly => 'صرف چيٽ';

  @override
  String get dealsMaskedCall => 'لڪيل ڪال';

  @override
  String get dealsCallsDisabledSemantics => 'ڪالون بند آهن — صرف چيٽ موڊ';

  @override
  String get dealsMaskedCallSemantics => 'رازداري محفوظ لڪيل ڪال ڪريو';

  @override
  String get dealsSafetyWarningLabel => 'حفاظتي خبردار';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'سودي جي اڳڀرائي جو مرحلو: $stage';
  }

  @override
  String get dealsTimelineTitle => 'سودي جي ٽائم لائين';

  @override
  String get dealsCancelled => 'رد ڪيو ويو';

  @override
  String get dealsOfferDraft => 'ڊرافٽ آفر';

  @override
  String get dealsOfferYours => 'توهان جي آفر';

  @override
  String get dealsOfferReceived => 'مليل آفر';

  @override
  String get dealsOfferSend => 'آفر موڪليو';

  @override
  String get dealsOfferAccept => 'قبول ڪريو';

  @override
  String get dealsOfferCounter => 'جوابي آفر';

  @override
  String get dealsOfferDecline => 'رد ڪريو';

  @override
  String get dealsOfferWithdraw => 'واپس وٺو';

  @override
  String get dealsVisitConfirmed => 'تصديق ٿيل';

  @override
  String get dealsVisitNoShow => 'غير حاضر';

  @override
  String get dealsVisitCompleted => 'مڪمل';

  @override
  String get dealsVisitRescheduled => 'ٻيهر طئي ٿيل';

  @override
  String get dealsVisitProposed => 'تجويز ڪيل';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'چونڊيل SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'تصديق کانپوءِ درست پتو ظاهر ٿيندو';

  @override
  String get dealsPrivacyHidden => 'ملاقات جي تصديق تائين درست پتو لڪيل رهندو';

  @override
  String get dealsVisitScheduleLabel => 'ملاقات جو شيڊول';

  @override
  String get dealsVisitScheduledTitle => 'طئي ٿيل ملاقات';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'سبب: $reason';
  }

  @override
  String get dealsVisitConfirm => 'ملاقات جي تصديق ڪريو';

  @override
  String get dealsVisitReschedule => 'وقت بدلايو';

  @override
  String get dealsVisitAddToCalendar => 'ڪئلينڊر ۾ شامل ڪريو (.ics)';

  @override
  String get dealsVisitShareSafety => 'حفاظتي سفر شيئر ڪريو';

  @override
  String get exploreListView => 'فهرست ڏسو';

  @override
  String get exploreSearchThisArea => 'هن علائقي ۾ ڳولهيو';

  @override
  String get exploreMoreFilters => 'وڌيڪ';

  @override
  String get exploreAllSubCategories => 'سڀ';

  @override
  String get exploreMyLocation => 'منهنجو هنڌ';

  @override
  String get exploreRadiusTitle => 'ڳولا جو فاصلو ۽ علائقو';

  @override
  String get exploreApplyRadius => 'لاڳو ڪريو';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'سڄو ڀارت';

  @override
  String get exploreStateScopeLabel => 'رياست';

  @override
  String get exploreSelectStateHint => 'رياست چونڊيو';

  @override
  String get exploreHideBannerTooltip => 'لڪايو';

  @override
  String get exploreSearchAllIndia => 'سڄي ڀارت ۾ ڳولهيو';

  @override
  String exploreWidenToKm(int km) {
    return '$km km تائين وڌايو';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'آف لائن — محفوظ ڪيل علائقو ڏيکاري رهيا آهيون';

  @override
  String get exploreEmptyTitle => 'هن وقت هن علائقي ۾ ڪا به لسٽنگ ناهي';

  @override
  String get exploreClearFilters => 'فلٽر صاف ڪريو';

  @override
  String exploreListingsInView(int count) {
    return '$count لسٽنگون نظر اچي رهيون آهن';
  }

  @override
  String get exploreExactPlotBoundary => 'پلاٽ جي صحيح حد';

  @override
  String get exploreApproximatePrivacyRing => 'تقريبي هنڌ';

  @override
  String get exploreRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String get exploreErrorLoadingMap => 'هن وقت نقشي جا نتيجا اپڊيٽ نه ٿي سگهيا';

  @override
  String get exploreTechnoparkFallbackHint =>
      'ٽيڪنوپارڪ علائقو ڏيکاري رهيا آهيون';

  @override
  String get explorePriceVerdictGood => 'سٺي قيمت';

  @override
  String get explorePriceVerdictFair => 'مناسب قيمت';

  @override
  String get explorePriceVerdictHigh => 'گهڻي قيمت';

  @override
  String get explorePriceVerdictUnknown => 'ڪو اندازو ناهي';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'پنهنجي هنڌ تي مرڪوز ڪرڻ لاءِ ڊوائيس جي لوڪيشن (GPS) آن ڪريو.';

  @override
  String get exploreGpsPermissionBlocked =>
      'پنهنجي ويجهو لسٽنگون ڏيکارڻ لاءِ لوڪيشن جي اجازت ڏيو.';

  @override
  String get exploreGpsAcquireFailed => 'هن وقت GPS لوڪيشن نه ملي سگهي.';

  @override
  String get exploreSettings => 'سيٽنگون';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'هن هنڌ لاءِ اڃا محفوظ ملاقات جا هنڌ نه ملي سگهيا.';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI سان توهان جي هنڌ ويجهو محفوظ ملاقات جا هنڌ ڳولي رهيا آهيون...';

  @override
  String get exploreLassoAreaApplied => 'ڳولا تي مخصوص علائقو لاڳو ڪيو ويو';

  @override
  String get exploreClusterFree => 'مفت';

  @override
  String get exploreDistance => 'فاصلو';

  @override
  String get exploreHeatmap => 'هيٽ ميپ';

  @override
  String get exploreDrawArea => 'علائقو ٺاهيو';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI کان پڇو';

  @override
  String get exploreZoomToPlot => 'پلاٽ تي زوم ڪريو';

  @override
  String get exploreZoomToAd => 'اشتهار تي زوم ڪريو';

  @override
  String get exploreZoomBack => 'واپس زوم آئوٽ ڪريو';

  @override
  String get exploreZoomInBannerTitle => 'هن وڏي علائقي ۾ تمام گهڻا اشتهار آهن';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount مان $shownCount لسٽنگون ڏيکاري رهيا آهيون. سڀ اشتهار صحيح نموني ڏسڻ لاءِ زوم ان ڪريو.';
  }

  @override
  String get exploreDismiss => 'بند ڪريو';

  @override
  String get exploreZoomIn => 'زوم ان ڪريو';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'سڀ ڏسو ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'قيمتن جو هيٽ ميپ';

  @override
  String get exploreHeatmapLow => 'گهٽ';

  @override
  String get exploreHeatmapHigh => 'وڌيڪ';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'پرائيويسي لاءِ $suppressedCount علائقا لڪايا ويا (< $threshold ڀيٽون)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'رڳو $threshold+ ڀيٽن وارن سيلز لاءِ ڏيکاريل';
  }

  @override
  String get exploreHeatmapHideOverlay => 'اوورلي لڪايو';

  @override
  String get exploreHeatmapShowOverlay => 'اوورلي ڏيکاريو';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'علائقو چونڊيو ويو ($count نقطا)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'نقشي تي علائقو ٺاهيو ($count نقطا)';
  }

  @override
  String get exploreLassoUndo => 'اڳوڻو عمل واپس';

  @override
  String get exploreLassoCloseShape => 'شڪل بند ڪريو';

  @override
  String get exploreLassoClear => 'صاف ڪريو';

  @override
  String get exploreLassoSaveArea => 'هي علائقو محفوظ ڪريو';

  @override
  String get exploreSafeMeetSpotSemantics => 'هڪ SafeMeetSpot چونڊيو';

  @override
  String get exploreSafeMeetSpotHeader => 'توهان جي ويجهو SafeMeetSpots';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV يا سيڪيورٽي موجودگي وارو سٺي روشني وارو عوامي هنڌ چونڊيو.';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'هن فلٽر سان ڪو به SafeMeetSpot نٿو ملي.';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'بند (نقشي جو علائقو)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox تي ورتل';

  @override
  String get listingNegotiable => 'ڳالھ ٻولھ جوڳو';

  @override
  String get listingOpenToExchange => 'مٽاسٽا لاءِ تيار';

  @override
  String get listingSoldBanner =>
      'هي شيءِ وڪجي وئي آهي. هيٺ ساڳيون فهرستون ڏسو.';

  @override
  String get listingReservedBanner =>
      'هي فهرست هن وقت محفوظ (رزرو) ڪئي وئي آهي.';

  @override
  String get listingUnavailableTitle => 'هي فهرست هاڻي دستياب ناهي';

  @override
  String get listingBrowseNearby => 'ويجھو ڏسو';

  @override
  String get listingRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String get listingApproxLocationCaption =>
      'اندازي مطابق علائقو — وڪرو ڪندڙ جي حفاظت لاءِ صحيح پتو لڪايل آهي';

  @override
  String get listingPlotBoundaryCaption => 'پلاٽ جي حد جو نقشو';

  @override
  String get listingSpecificationsTitle => 'تفصيل ۽ خاصيتون';

  @override
  String get listingDescriptionTitle => 'وضاحت';

  @override
  String get listingSimilarListingsTitle => 'ساڳيون فهرستون';

  @override
  String get listingSellerCardTitle => 'وڪرو ڪندڙ';

  @override
  String get listingViewProfile => 'پروفائيل ڏسو';

  @override
  String get listingChatWithSeller => 'وڪرو ڪندڙ سان چيٽ ڪريو';

  @override
  String get listingSave => 'محفوظ ڪريو';

  @override
  String get listingSaved => 'محفوظ ٿيل';

  @override
  String get listingReport => 'رپورٽ ڪريو';

  @override
  String get listingReportSubmitted => 'رپورٽ جمع ٿي وئي. مهرباني.';

  @override
  String get listingCancel => 'منسوخ ڪريو';

  @override
  String get listingSubmit => 'جمع ڪريو';

  @override
  String get listingDetailsOptional => 'اضافي تفصيل (اختياري)';

  @override
  String get listingAreaConverterTitle => 'ايراضي ۽ يونٽ ريٽ';

  @override
  String get listingEmiEstimatorTitle => 'اندازي EMI ڪيلڪيوليٽر';

  @override
  String get listingEmiMonthlyLabel => 'ماهوار EMI';

  @override
  String get listingDownPaymentLabel => 'ڊائون پيمينٽ';

  @override
  String get listingInterestRateLabel => 'وياج جي شرح';

  @override
  String get listingTenureLabel => 'مدو';

  @override
  String get listingGadgetCalloutsTitle => 'اهم خاصيتون';

  @override
  String get listingBatteryHealth => 'بيٽري جي صحت';

  @override
  String get listingBillAvailable => 'اصل بل';

  @override
  String get listingBoxAvailable => 'اصل دٻو';

  @override
  String get listingWarrantyLabel => 'وارنٽي';

  @override
  String get listingPickupSizeLabel => 'پڪ اپ سائيز';

  @override
  String get listingReasonScam => 'دوکو / فراڊ';

  @override
  String get listingReasonMisleading => 'گمراھ ڪندڙ تفصيل';

  @override
  String get listingReasonOffensive => 'قابلِ اعتراض مواد';

  @override
  String get listingReasonOther => 'ٻيو';

  @override
  String get listingAskQuestionTitle => 'عوامي سوال پڇو';

  @override
  String get listingAskQuestionHint =>
      'مثال طور، ڇا اصل بل يا سروس هسٽري دستياب آهي؟';

  @override
  String get listingPostQuestion => 'سوال پوسٽ ڪريو';

  @override
  String get listingYou => 'توهان';

  @override
  String get listingReasonProhibitedItem => 'ممنوع شيءِ';

  @override
  String get listingReasonWrongCategory => 'غلط ڪيٽيگري';

  @override
  String get listingReasonDuplicate => 'ڊپليڪيٽ اشتهار';

  @override
  String get listingReasonAlreadySold => 'اڳ ۾ ئي وڪجي ويو';

  @override
  String get listingReportSheetSubtitle =>
      'سبب چونڊيو. رپورٽ ڪيل اشتهار فوري طور توهان جي فيڊ مان لڪايا ويندا آهن.';

  @override
  String get listingReportSubmitError =>
      'هن وقت رپورٽ جمع نه ٿي سگهي. مهرباني ڪري ٻيهر ڪوشش ڪريو.';

  @override
  String get listingReportSubmittedTitle => 'رپورٽ جمع ٿي وئي';

  @override
  String get listingReportSubmittedHiddenBody =>
      'رپورٽ جمع ٿي وئي — هي اشتهار توهان جي فيڊ مان لڪايو ويو آهي.';

  @override
  String get listingReportQuarantinedBody =>
      'حفاظتي جائزو وٺڻ لاءِ هي اشتهار عارضي طور معطل ڪيو ويو آهي.';

  @override
  String get listingBlockSellerError =>
      'هن وقت وڪرو ڪندڙ کي بلاڪ نه ٿو ڪري سگهجي.';

  @override
  String get listingBlockSeller => 'وڪرو ڪندڙ کي بلاڪ ڪريو';

  @override
  String get listingDone => 'مڪمل';

  @override
  String get listingSellerBlockedSnackbar =>
      'وڪرو ڪندڙ بلاڪ ٿي ويو. توهان کي هاڻي سندن اشتهار نظر نه ايندا.';

  @override
  String get listingFallbackBandExplanation =>
      'ويجھي ساڳين فهرستن مان اندازو لڳايل.';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'ڪل قيمت: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'ڪل قيمت: $qty لاءِ $exactTotal';
  }

  @override
  String get listingAskAi => 'AI کان پڇو';

  @override
  String listingSellerSoldCount(int count) {
    return '$count وڪجي ويا';
  }

  @override
  String get listingPhoneVerified => 'فون تصديق ٿيل';

  @override
  String get listingEmailVerified => 'اي ميل تصديق ٿيل';

  @override
  String get listingIdVerified => 'سڃاڻپ تصديق ٿيل';

  @override
  String get listingVerifiedDealer => 'تصديق ٿيل ڊيلر';

  @override
  String get listingVerified => 'تصديق ٿيل';

  @override
  String get listingFairPriceWhy => 'ڇو؟';

  @override
  String get listingFairPriceWhyTitle => 'هي قيمت ڪيئن اندازي سان ٺاهي وئي آهي';

  @override
  String listingFairPriceComparables(int count) {
    return '$count ساڳيون فهرستون';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km دائرو';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'گذريل $days ڏينهن';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'وچين قيمت: $median';
  }

  @override
  String get listingGotIt => 'سمجھي ويس';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'قيمت جي تاريخ ($count)';
  }

  @override
  String get listingPriceEventListed => 'فهرست ڪيل';

  @override
  String get listingPriceEventDropped => 'قيمت گھٽي';

  @override
  String get listingPriceEventRaised => 'قيمت وڌي';

  @override
  String get listingPriceEventRelisted => 'ٻيهر فهرست ڪيل';

  @override
  String get listingPriceEventStatusUpdated => 'حالت اپڊيٽ ٿي';

  @override
  String listingQaTitle(int count) {
    return 'عوامي سوال جواب ($count)';
  }

  @override
  String get listingQaEmpty =>
      'اڃا تائين ڪو سوال ناهي. وڪرو ڪندڙ کان عوامي سوال پڇو.';

  @override
  String get listingQaOwnerBadge => 'مالڪ';

  @override
  String get listingQaAskButton => 'سوال پڇو';

  @override
  String get listingInspectedBadge => 'چڪاس ٿيل';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score چيڪ پوائنٽس پاس';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'پارٽنر: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'چڪاس جي رپورٽ ڏسو';

  @override
  String get meHubTitle => 'آئون';

  @override
  String get meGuestTitle => 'Sell-Ox ۾ ڀلي ڪري آيا';

  @override
  String get meGuestSubtitle =>
      'اشتهار پوسٽ ڪرڻ، قيمت جي گهٽتائي ٽريڪ ڪرڻ ۽ محفوظ چيٽ لاءِ سائن ان ڪريو.';

  @override
  String get meSignInCta => 'سائن ان / اڪائونٽ ٺاهيو';

  @override
  String get meEditProfile => 'سنواريو';

  @override
  String get meEditProfileTitle => 'پروفائل سنواريو';

  @override
  String get meDisplayNameLabel => 'ظاهر ٿيندڙ نالو';

  @override
  String get meSave => 'محفوظ ڪريو';

  @override
  String get meCancel => 'رد ڪريو';

  @override
  String get meViewPublicProfile => 'خريدارن وانگر ڏسو';

  @override
  String get mePhoneVerified => 'فون';

  @override
  String get meEmailVerified => 'اي ميل';

  @override
  String get meIdVerified => 'سڃاڻپ تصديق ٿيل';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge =>
      'اشتهار شايع ڪرڻ لاءِ موبائيل نمبر جي تصديق ڪريو';

  @override
  String get meStatActive => 'فعال';

  @override
  String get meStatSold => 'وڪامي ويا';

  @override
  String get meStatRating => 'ريٽنگ';

  @override
  String get meStatAvgReply => 'سراسري جواب';

  @override
  String get meStatViews => 'نظارا';

  @override
  String get meStatChats => 'چيٽون';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit مان $used فعال اشتهار استعمال ٿيا';
  }

  @override
  String get meQuotaFull =>
      'فعال حد پوري ٿي وئي — ڪا شئي وڪامي ويل نشان لڳايو يا اپگريڊ ڪريو';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP آن لائن · $pats PATs · اڄ $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude يا Gemini سان ڳنڍڻ لاءِ ٽيپ ڪريو';

  @override
  String mePendingActions(int count) {
    return '$count منظوري لاءِ التوا ۾';
  }

  @override
  String get meTileListings => 'منهنجا اشتهار';

  @override
  String get meTileReferrals => 'ريفر ڪريو ۽ مفت بوسٽ';

  @override
  String get meTileSaved => 'محفوظ ڪيل';

  @override
  String get meTileAlerts => 'الرٽس';

  @override
  String get meTileAi => 'پنهنجي AI سان ڳنڍيو';

  @override
  String get meTileVerification => 'تصديق';

  @override
  String get meTileNotifications => 'نوٽيفڪيشنون';

  @override
  String get meTileSettings => 'سيٽنگون';

  @override
  String get meTileAssistant => 'AI اسسٽنٽ';

  @override
  String get meTileAgentApprovals => 'ايجنٽ عمل جي منظوريون';

  @override
  String get meReferralBannerTitle => 'ريفر ڪريو ۽ مفت اشتهار بوسٽ کوليو';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'مهيني جي حد: $monthlyLimit اشتهار (+5 في دوست) · $boostCredits مفت 5-ڏينهن جا بوسٽ';
  }

  @override
  String get meMyListingsTitle => 'منهنجا اشتهار';

  @override
  String get meNewListing => 'نئون اشتهار';

  @override
  String get meRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String get meLoadError => 'اشتهار لوڊ نه ٿي سگهيا';

  @override
  String get meActionFailed => 'عمل ناڪام ٿيو. مهرباني ڪري ٻيهر ڪوشش ڪريو.';

  @override
  String get meStatusActive => 'فعال';

  @override
  String get meStatusDraft => 'ڊرافٽ';

  @override
  String get meStatusPendingReview => 'جائزي هيٺ';

  @override
  String get meStatusPaused => 'روڪيل';

  @override
  String get meStatusReserved => 'بُڪ ٿيل';

  @override
  String get meStatusSold => 'وڪامي ويو';

  @override
  String get meStatusExpired => 'مدت ختم';

  @override
  String get meStatusRemoved => 'هٽايل';

  @override
  String get meStatusRejected => 'رد ٿيل';

  @override
  String get meStatusUnknown => 'اڻڄاتل';

  @override
  String get meEmptyActive => 'اڃا تائين ڪو فعال اشتهار ناهي';

  @override
  String get meEmptyDraft => 'ڪو ڊرافٽ محفوظ ناهي';

  @override
  String get meEmptyPendingReview => 'جائزي هيٺ ڪجهه به ناهي';

  @override
  String get meEmptyPaused => 'ڪو روڪيل اشتهار ناهي';

  @override
  String get meEmptyReserved => 'ڪو بُڪ ٿيل اشتهار ناهي';

  @override
  String get meEmptySold => 'وڪامي ويل نشان لڳايل شيون هتي ظاهر ٿينديون';

  @override
  String get meEmptyExpired => 'مدت ختم ٿيل ڪو اشتهار ناهي';

  @override
  String get meEmptyDefault => 'ڪو اشتهار نه مليو';

  @override
  String meExpiresInDays(int days) {
    return '$days ڏينهن ۾ ختم ٿيندو';
  }

  @override
  String get meActionEdit => 'سنواريو';

  @override
  String get meActionPublish => 'شايع ڪريو';

  @override
  String get meActionPause => 'روڪيو';

  @override
  String get meActionResume => 'ٻيهر شروع ڪريو';

  @override
  String get meActionReserve => 'بُڪ ڪريو';

  @override
  String get meActionMarkSold => 'وڪامي ويو';

  @override
  String get meActionRenew => 'تجديد ڪريو';

  @override
  String get meActionRelist => 'ٻيهر لِسٽ ڪريو';

  @override
  String get meActionReleaseReservation => 'بڪنگ ختم ڪريو';

  @override
  String get meActionDuplicate => 'نقل ٺاهيو';

  @override
  String get meActionDelete => 'ڊاهي ڇڏيو';

  @override
  String get meActionBoost => 'بوسٽ';

  @override
  String get meMarkSoldTitle => 'اشتهار کي وڪامي ويو نشان لڳايو';

  @override
  String get meSoldOutsideOption => 'Sell-Ox کان ٻاهر وڪاميو';

  @override
  String get meSoldPriceLabel => 'وڪري جي قيمت (₹، اختياري)';

  @override
  String get meConfirmMarkSold => 'وڪامڻ جي تصديق ڪريو';

  @override
  String get meDeleteTitle => 'هي اشتهار ڊاهي ڇڏيون؟';

  @override
  String get meDeleteMessage => 'هي اشتهار ڳولا ۽ نقشي تان هٽايو ويندو.';

  @override
  String get meBatchDraftsButton => 'بيچ ڊرافٽس';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title لاءِ $days-ڏينهن جو مفت ريفرل بوسٽ فعال ٿي ويو!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'ادائيگي وارو بوسٽ چيڪ آئوٽ جلد اچي رهيو آهي — مفت بوسٽ کولڻ لاءِ دوستن کي دعوت ڏيو.';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count ڊيلر ڊرافٽس ٺاهيا ويا';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'ريفرل ڪوڊ $code ڪاپي ٿي ويو!';
  }

  @override
  String get meReferralCodeInvalid =>
      'صحيح ريفرل ڪوڊ داخل ڪريو (مثال: SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'ريفرل ڪوڊ ڪاميابي سان لاڳو ٿي ويو!';

  @override
  String get meReferralCodeApplyError => 'ريفرل ڪوڊ لاڳو نه ٿي سگهيو.';

  @override
  String get meReferralLoadError => 'ريفرل انعام لوڊ نه ٿي سگهيا';

  @override
  String get meReferralMilestonesTitle => '3-مرحلا انعامي سنگ ميل';

  @override
  String get meReferralRecentTitle => 'تازا ريفرلز';

  @override
  String get meReferralHeroTitle => 'دوستن کي دعوت ڏيو ۽ مفت بوسٽ کوليو';

  @override
  String get meReferralHeroSubtitle =>
      'جڏهن توهان جا دوست Sell-Ox ۾ شامل ٿيندا ۽ پنهنجو فون تصديق ڪندا، ته توهان کي هر دوست تي +5 اشتهار/مهينو (وڌ ۾ وڌ 255) ۽ هر ٽئين دوست تي 3 مفت 5-ڏينهن جا بوسٽ ملندا!';

  @override
  String get meReferralYourCodeLabel => 'توهان جو ريفرل ڪوڊ';

  @override
  String get meReferralCopyCode => 'ڪوڊ ڪاپي ڪريو';

  @override
  String get meReferralShareInviteLink => 'دعوتي لنڪ شيئر ڪريو';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp ذريعي شيئر ڪريو';

  @override
  String get meReferralLiveRewardsTitle => 'توهان جا لائيو انعام';

  @override
  String get meReferralMonthlyAdLimitLabel => 'مهيني اشتهار جي حد';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / مهينو';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '+$bonus/مهينو بونس $expiry تائين فعال';
  }

  @override
  String get meReferralBaseLimitSubtitle => '5 اشتهار / مهينو + 5 في دوست';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'مفت $days-ڏينهن جا بوسٽ ڪريڊٽ';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count دستياب';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return 'کوليل $total مان';
  }

  @override
  String get meReferralVerifiedLabel => 'تصديق ٿيل ريفرلز';

  @override
  String meReferralJoinedCount(int count) {
    return '$count شامل ٿيا';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count فون تصديق لاءِ التوا ۾';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'فون تصديق ٿيل دوست';

  @override
  String get meReferralClaimTitle => 'دوست جو ريفرل ڪوڊ حاصل ڪريو';

  @override
  String get meReferralClaimSubtitle =>
      'پنهنجي دوست پاران شيئر ڪيل SX-XXXXXX دعوتي ڪوڊ داخل ڪريو.';

  @override
  String get meReferralCodeFieldLabel => 'ريفرل ڪوڊ';

  @override
  String get meReferralApplyCode => 'ڪوڊ لاڳو ڪريو';

  @override
  String meReferralReferredWith(String code) {
    return 'هن ڪوڊ سان ريفر ڪيو ويو: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'کلي ويو ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'جاري آهي ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'بند آهي';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'مرحلو $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry تائين فعال';
  }

  @override
  String get meReferralStatusVerified => 'تصديق ٿيل';

  @override
  String get meReferralStatusPendingPhone => 'فون التوا ۾';

  @override
  String get meBoostPlan3d => '3-ڏينهن جو بوسٽ';

  @override
  String get meBoostPlan7d => '7-ڏينهن جو بوسٽ';

  @override
  String get meBoostPlanTop7d => 'مٿين جڳهه (7 ڏينهن)';

  @override
  String get meComingSoon => 'جلد اچي رهيو آهي';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'پروموٽ ٿيل اشتهار في صفحي <= $maxPerPage تائين محدود آهن.';
  }

  @override
  String get mePromoted => 'پروموٽ ٿيل';

  @override
  String get meBoostListing => 'اشتهار بوسٽ ڪريو';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'ادائيگي وارو بوسٽ چيڪ آئوٽ · جلد اچي رهيو آهي';

  @override
  String mePriceDropTitle(String amount) {
    return 'وڌيڪ خريدارن تائين پهچڻ لاءِ قيمت $amount گهٽايو';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'تجويز ڪيل: $suggested • $watchers ڏسندڙن کي اطلاع ڏنو ويندو.';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'تجويز ڪيل قيمت: $suggested';
  }

  @override
  String get mePriceDropApply => 'قيمت گهٽتائي لاڳو ڪريو';

  @override
  String get mePriceDropDismiss => 'ختم ڪريو';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-ڏينهن جو مفت ريفرل بوسٽ';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'دوستن کي ريفر ڪري 5 مفت 5-ڏينهن جا اشتهار بوسٽ کوليو!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'مفت · 1 بوسٽ ڪريڊٽ استعمال ٿيندو · $available باقي';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'توهان جي اشتهار کي سونهري پروموٽ ٿيل بيج ۽ $days پورا ڏينهن برائوز ۽ ڳولا ۾ مٿين جڳهه ملندي.';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-ڏينهن جو مفت بوسٽ فعال ڪريو';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'مقامي طور مٿين نمائش سان 5 مفت 5-ڏينهن جا پروموٽ ٿيل بوسٽ کولڻ لاءِ 3 تصديق ٿيل دوستن کي ريفر ڪريو.';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 دوست ريفر ڪيا ويا';
  }

  @override
  String get meReferralBoostShareNow => 'هاڻي دعوتي لنڪ شيئر ڪريو';

  @override
  String get meReferralBoostViewMilestones => 'ريفرل سنگ ميل ڏسو';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'ادائيگي وارا بوسٽ پلان (3-ڏينهن / 7-ڏينهن / مٿين جڳهه)';

  @override
  String get meBatchQueueSemantics => 'ڊيلر بيچ ڊرافٽ جائزي جي قطار';

  @override
  String get meBatchQueueTitle => 'بيچ ڊرافٽ قطار';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'بيچ امپورٽ في جمع ڪرائڻ <= $max ڊرافٽس تائين محدود آهي ($total لوڊ ٿيل). جاري رکڻ لاءِ $excess هٽايو.';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count چونڊيل';
  }

  @override
  String get meBatchQueueClearSelection => 'چونڊ صاف ڪريو';

  @override
  String get meBatchQueueSelectAll => 'سڀ صحيح چونڊيو';

  @override
  String meBatchQueueMore(int count) {
    return 'قطار ۾ +$count وڌيڪ ڊرافٽس';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count ڊرافٽس ٺاهيو';
  }

  @override
  String get meFunnelWindow7d => '7d';

  @override
  String get meFunnelWindow30d => '30d';

  @override
  String get meFunnelWindow90d => '90d';

  @override
  String get meFunnelStageViews => 'نظارا';

  @override
  String get meFunnelStageSaves => 'محفوظ ڪيل';

  @override
  String get meFunnelStageChats => 'چيٽون';

  @override
  String get meFunnelStageOffers => 'آفرون';

  @override
  String get meFunnelStageDeals => 'ڊيلون';

  @override
  String get meFunnelSemantics => 'وڪرو ڪندڙ فنل تجزيا';

  @override
  String get meFunnelTitle => 'وڪرو ڪندڙ فنل';

  @override
  String get notifTitle => 'اطلاع';

  @override
  String get notifMarkAllRead => 'سڀ پڙهيل نشان لڳايو';

  @override
  String get notifFilterAll => 'سڀ';

  @override
  String get notifFilterUnread => 'صرف نه پڙهيل';

  @override
  String get notifEmptyTitle => 'توهان سڀ اطلاع ڏسي ورتا آهن!';

  @override
  String get notifEmptySubtitle =>
      'محفوظ ڳولا، آفرن ۽ چيٽن جا الرٽ هتي نظر اچن ٿا.';

  @override
  String get notifLoadError => 'اطلاع تازا نه ٿي سگهيا';

  @override
  String get notifMarkAllError => 'اطلاع پڙهيل طور نشان نه ٿي سگهيا';

  @override
  String get notifRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String get notifActionOpenChat => 'چيٽ کوليو';

  @override
  String get notifActionViewOffer => 'آفر ڏسو';

  @override
  String get notifActionViewVisit => 'ملاقات ڏسو';

  @override
  String get notifActionReviewAction => 'ڪارروائي جو جائزو وٺو';

  @override
  String get notifActionViewListing => 'فهرست ڏسو';

  @override
  String get notifActionViewAlerts => 'الرٽ ڏسو';

  @override
  String get notifActionViewReview => 'جائزو ڏسو';

  @override
  String get notifActionSecuritySettings => 'سيڪيورٽي سيٽنگون';

  @override
  String get notifActionViewDetails => 'تفصيل ڏسو';

  @override
  String savedTitle(int count) {
    return 'محفوظ ٿيل ($count)';
  }

  @override
  String get savedCompareToggle => 'ڀيٽ ڪريو';

  @override
  String get savedAlertsTooltip => 'الرٽ';

  @override
  String get savedToggleLayoutTooltip => 'لي آئوٽ بدلايو';

  @override
  String get savedCompareBanner => 'هڪٻئي سان ڀيٽ ڪرڻ لاءِ 2–4 فهرستون چونڊيو';

  @override
  String savedCompareCta(int count) {
    return 'ڀيٽ ($count)';
  }

  @override
  String get savedCompareMaxToast => 'وڌ ۾ وڌ 4 فهرستن جي ڀيٽ ڪري سگهجي ٿي';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'محفوظ ڪرڻ کان پوءِ -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'اڳ ۾ $formatted هئي';
  }

  @override
  String get savedStatusSold => 'وڪجي ويو';

  @override
  String get savedStatusExpired => 'مدت ختم';

  @override
  String get savedStatusRemoved => 'هٽايو ويو';

  @override
  String get savedFindSimilar => 'ساڳيون ڳوليو';

  @override
  String get savedRemove => 'هٽايو';

  @override
  String get savedRemovedToast => 'محفوظ ٿيلن مان هٽايو ويو';

  @override
  String get savedUndo => 'واپس آڻيو';

  @override
  String get savedUnwatchError => 'محفوظ ٿيل شيءِ اپڊيٽ نه ٿي سگهي';

  @override
  String get savedEmptyTitle => 'اڃا تائين ڪا محفوظ ٿيل شيءِ ناهي';

  @override
  String get savedEmptySubtitle =>
      'قيمت گھٽجڻ جا الرٽ حاصل ڪرڻ لاءِ ڪنهن به فهرست تي دل جي نشان تي ٽيپ ڪريو.';

  @override
  String get savedExploreNearby => 'ويجھو ڳوليو';

  @override
  String get savedLoadError => 'محفوظ ٿيل شيون لوڊ نه ٿي سگهيون';

  @override
  String get savedRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'قيمت $amount ($pct%) گھٽجي وئي، اڳ ۾ $original هئي';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'مخصوص علائقو ($count پوائنٽس)';
  }

  @override
  String get savedCustomArea => 'مخصوص علائقو';

  @override
  String get searchHint => 'ڪوشش ڪريو \"iPhone 14 under 45k in Bengaluru\"';

  @override
  String get searchRecentSearches => 'تازيون ڳولائون';

  @override
  String get searchClearAll => 'سڀ صاف ڪريو';

  @override
  String get searchNearbyLocalities => 'ويجهڙائي جا علائقا';

  @override
  String get searchTryExamples => 'Manglish ۽ Malayalam آزمايو';

  @override
  String get searchViewOnMap => 'نقشي تي ڏسو';

  @override
  String get searchOpenInBrowse => 'برائوز ۾ کوليو';

  @override
  String get searchParsedFiltersLabel => 'سمجهيل فلٽر';

  @override
  String get searchParseFallbackNotice =>
      'سمارٽ پارس دستياب ناهي — لفظي مطابقت جا نتيجا ڏيکاري رهيا آهيون';

  @override
  String get searchEditPriceTitle => 'وڌ ۾ وڌ قيمت تبديل ڪريو';

  @override
  String get searchApply => 'لاڳو ڪريو';

  @override
  String get searchRemoveLimit => 'حد هٽايو';

  @override
  String get searchCancel => 'رد ڪريو';

  @override
  String get searchNoResultsTitle => 'ڪي به ملندڙ لسٽنگون نه مليون';

  @override
  String get searchNoResultsSubtitle =>
      'ڪو فلٽر چپ هٽائي يا ڳولا جا لفظ وسيع ڪري ڏسو.';

  @override
  String get searchErrorLoading => 'ڳولا جا نتيجا لوڊ نه ٿي سگهيا';

  @override
  String get searchRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String searchResultsCount(int count) {
    return '$count نتيجا';
  }

  @override
  String get searchAreaSuggestion1 => 'بينگلورو';

  @override
  String get searchAreaSuggestion2 => 'ممبئي';

  @override
  String get searchAreaSuggestion3 => 'دهلي NCR';

  @override
  String get searchAreaSuggestion4 => 'حيدرآباد';

  @override
  String get searchAreaSuggestion5 => 'ڪوچي';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'آواز ذريعي ڳولا ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'ڪيبورڊ مائڪ ذريعي ڳالهايو يا جلدي جملي تي ٽيپ ڪريو...';

  @override
  String get searchVoiceSample1 => 'Activa under 60k in Bengaluru';

  @override
  String get searchVoiceSample2 => 'iPhone 14 under 45k Mumbai';

  @override
  String get searchVoiceSample3 => '2 BHK rent in Kochi';

  @override
  String get searchActionLabel => 'ڳولا';

  @override
  String get searchPhotoSearchChip => 'فوٽو ڳولا';

  @override
  String get searchVisualAppBarTitle => 'تصويري ڳولا';

  @override
  String get searchVisualOfflineBanner =>
      'تصويري ڳولا جي سهولت دستياب ناهي — آن لائن ٿيڻ تي ٻيهر ڪوشش ڪريو.';

  @override
  String get searchVisualTakePhoto => 'فوٽو وٺو';

  @override
  String get searchVisualFromGallery => 'گيلري مان';

  @override
  String get searchVisualTrySamples => 'نموني جون تصويري ڳولائون آزمايو';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'تصويري مطابقت ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% مطابقت';
  }

  @override
  String get searchVisualEmptyTitle => 'ويجهو ڪي به ملندڙ لسٽنگون نه مليون';

  @override
  String get searchVisualEmptySubtitle =>
      'ٻئي زاويي کان ڪوشش ڪريو يا ويجها سڀ زمرا ڏسو.';

  @override
  String get searchVisualBrowseNearby => 'ويجهو ڏسو';

  @override
  String get searchPhotoCardTitle => 'فوٽو ذريعي ڳوليو';

  @override
  String get searchPhotoIdleSubtitle =>
      'ويجهڙائي ۾ ساڳيون شيون ڳولڻ لاءِ فوٽو چونڊيو';

  @override
  String get searchPhotoPickingSubtitle => 'فوٽو پڪر کلي رهيو آهي...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'تصوير جو تجزيو ٿي رهيو آهي...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'ملندڙ زمرو: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'فوٽو مطابقت لاءِ تيار آهي';

  @override
  String get searchPhotoErrorSubtitle =>
      'فوٽو جو تجزيو نه ٿي سگهيو. مهرباني ڪري ٻيهر ڪوشش ڪريو.';

  @override
  String get searchPhotoClearTooltip => 'فوٽو صاف ڪريو';

  @override
  String get searchPhotoChooseButton => 'فوٽو چونڊيو';

  @override
  String get searchVoiceListening => 'ٻڌي رهيا آهيون...';

  @override
  String get searchVoiceSwitchLanguage => 'آواز جي ٻولي بدلايو';

  @override
  String get sellTitle => 'ڪا شيءِ وڪڻو';

  @override
  String sellEditTitle(String code) {
    return '$code ۾ ترميم ڪريو';
  }

  @override
  String get sellStepPhotos => 'تصويرون';

  @override
  String get sellStepSpecs => 'تفصيل';

  @override
  String get sellStepLocation => 'هنڌ';

  @override
  String get sellStepPrice => 'قيمت';

  @override
  String get sellStepReview => 'جائزو';

  @override
  String get sellPhoneGateTitle => 'پهريان پنهنجي فون جي تصديق ڪريو';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox کي محفوظ رکڻ لاءِ لسٽنگ ٺاهڻ کان اڳ فون OTP تصديق ضروري آهي.';

  @override
  String get sellVerifyNow => 'هاڻي فون جي تصديق ڪريو';

  @override
  String get sellPickModeTitle => 'ڪيٽيگري موڊ چونڊيو';

  @override
  String get sellPickCategoryTitle => 'ڪيٽيگري چونڊيو';

  @override
  String get sellAddFromCamera => 'ڪئميرا';

  @override
  String get sellAddFromGallery => 'گيلري';

  @override
  String get sellCoverBadge => 'ڪور';

  @override
  String get sellInAppBadge => 'ائپ ۾';

  @override
  String get sellProcessingBadge => 'تيار ٿي رهيو آهي...';

  @override
  String get sellFailedBadge => 'ناڪام';

  @override
  String get sellWaitingForCategory => 'ڪيٽيگري چونڊڻ کان پوءِ اپلوڊ ٿيندي';

  @override
  String get sellWaitingToUpload => 'اپلوڊ جو انتظار';

  @override
  String get sellRetryUpload => 'ٻيهر اپلوڊ ڪريو';

  @override
  String get sellPhotosInProgress =>
      'توهان جون تصويرون اڃا تيار ٿي رهيون آهن. تيار ٿيڻ کان پوءِ توهان شايع ڪري سگهو ٿا.';

  @override
  String get sellPhotoHint =>
      'گهٽ ۾ گهٽ 1 تصوير شامل ڪريو (وڌ ۾ وڌ 15). ڪور تصوير جي ترتيب بدلائڻ لاءِ ٽائلن کي ڇڪيو.';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'فعال لسٽنگ جي آخري تصوير ڊليٽ نٿي ڪري سگهجي.';

  @override
  String get sellListingTypeLabel => 'لسٽنگ جو قسم';

  @override
  String get sellTypeSale => 'وڪرو';

  @override
  String get sellTypeRent => 'ڪرائي تي';

  @override
  String get sellTypeGiveaway => 'مفت ڏيڻ';

  @override
  String get sellConditionLabel => 'حالت';

  @override
  String get sellTitleLabel => 'عنوان *';

  @override
  String get sellTitleHint => 'مثال: Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'وضاحت';

  @override
  String get sellDescriptionHint => 'اهم تفصيل، عمر، ۽ ڪا به خامي شامل ڪريو.';

  @override
  String get sellLocalitySearchHint => 'سڄي ڀارت ۾ علائقو ڳوليو';

  @override
  String get sellUseGps => 'GPS استعمال ڪريو';

  @override
  String get sellOutsideServiceArea =>
      'مهرباني ڪري ڀارت اندر هڪ درست هنڌ چونڊيو. توهان ان کي اڃا به ڊرافٽ طور محفوظ ڪري سگهو ٿا.';

  @override
  String get sellPrivacyLabel => 'هنڌ جي رازداري';

  @override
  String get sellPrecisionApproximate => 'اندازاً (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'سفارش ڪيل. اصل پن کي 250–600m تائين ڌنڌلو ڪري ٿو ۽ پلاٽ جي حد لڪائي ٿو.';

  @override
  String get sellPrecisionExact => 'اصل هنڌ';

  @override
  String get sellPrecisionExactWarning =>
      'خبردار: توهان جو اصل پن ۽ پلاٽ جي حد عوامي طور نظر ايندا.';

  @override
  String get sellBoundaryTitle => 'پلاٽ جي حد ٺاهيندڙ';

  @override
  String get sellBoundaryHint =>
      'پلاٽ جو خاکو ٺاهڻ لاءِ نقشي تي ڪنڊن تي ٽيپ ڪريو (گهٽ ۾ گهٽ 3 نقطا).';

  @override
  String get sellBoundarySelfIntersectError =>
      'حد جون لڪيرون هڪٻئي کي نه ڪٽي سگهن.';

  @override
  String get sellBoundaryApproxWarning =>
      'پلاٽ جون حدون عوامي طور لڪل رهنديون جيستائين هنڌ جي درستگي اصل نه رکجي.';

  @override
  String get sellUndo => 'واپس';

  @override
  String get sellClear => 'صاف ڪريو';

  @override
  String get sellApplyArea => 'ايراضي لسٽنگ تي لاڳو ڪريو';

  @override
  String get sellPriceLabel => 'قيمت (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'شيءِ جي قيمت (₹ INR)';

  @override
  String get sellItemPriceHelper => 'شيءِ جي مڪمل قيمت';

  @override
  String get sellMonthlyRentLabel => 'مهوار ڪرايو (₹ / مهينو)';

  @override
  String get sellTotalPlotPriceLabel => 'پلاٽ جي ڪل قيمت (₹)';

  @override
  String get sellTotalLotPriceLabel => 'لاٽ جي ڪل قيمت (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'ملڪيت جي ڪل قيمت (₹)';

  @override
  String get sellTotalPriceSegment => 'ڪل قيمت';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'في $unitTitle قيمت (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'پلاٽ جي ايراضي';

  @override
  String get sellLotQuantityInlineLabel => 'لاٽ جو مقدار';

  @override
  String get sellUnitInlineLabel => 'ايڪو';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'ٺاهيل پلاٽ جي ايراضي استعمال ڪريو ($centsText cents)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'لسٽنگ جي ڪل قيمت جو حساب لڳائڻ لاءِ مٿي $unitPlural ۾ پلاٽ جي ايراضي داخل ڪريو.';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'لسٽنگ جي ڪل قيمت جو حساب لڳائڻ لاءِ مٿي لاٽ جو مقدار (2+) داخل ڪريو.';

  @override
  String get sellPerUnitRateHeading => 'في ايڪو نرخ';

  @override
  String get sellTotalListingPriceHeading => 'ڪل قيمت';

  @override
  String get sellFreeGiveawayNote =>
      'مفت ڏيڻ واريون لسٽنگون ₹0 (مفت) تي مقرر آهن.';

  @override
  String get sellMissingZeroWarning =>
      'هي قيمت هڪجهڙين لسٽنگن کان گهڻي گهٽ لڳي ٿي. ڇا توهان کان ڪو ٻڙو رهجي ويو آهي؟';

  @override
  String get sellNegotiableLabel => 'قيمت ۾ گهٽ وڌ ٿي سگهي ٿي';

  @override
  String get sellExchangeLabel => 'مٽاسٽا لاءِ تيار';

  @override
  String get sellReviewTitle => 'شايع ڪرڻ لاءِ تيار؟';

  @override
  String get sellCheckPhotos => 'گهٽ ۾ گهٽ 1 تيار تصوير';

  @override
  String get sellCheckCategory => 'ڪيٽيگري چونڊيل آهي';

  @override
  String get sellCheckTitle => 'عنوان (5+ اکر)';

  @override
  String get sellCheckPrice => 'درست INR قيمت';

  @override
  String get sellCheckArea => 'درست هنڌ جو پن';

  @override
  String get sellCheckBoundary => 'درست حد جو گھڻ-ڪنڊو';

  @override
  String get sellOfflineSavedHint =>
      'ڊرافٽ مقامي طور محفوظ ٿي ويو — آن لائين ٿيڻ تي هم آهنگ ٿيندو.';

  @override
  String get sellConnectToPublish => 'شايع ڪرڻ لاءِ انٽرنيٽ سان ڳنڍيو';

  @override
  String get sellBack => 'پوئتي';

  @override
  String get sellNext => 'اڳيون';

  @override
  String get sellSaveDraft => 'ڊرافٽ محفوظ ڪريو';

  @override
  String get sellPublish => 'لسٽنگ شايع ڪريو';

  @override
  String get sellSaveChanges => 'تبديليون محفوظ ڪريو';

  @override
  String get sellDiscardDraft => 'ڊرافٽ رد ڪريو';

  @override
  String get sellSaveAndExit => 'ڊرافٽ محفوظ ڪري ٻاهر نڪرو';

  @override
  String get sellExitConfirmTitle =>
      'ڇا ٻاهر نڪرڻ کان اڳ پنهنجو ڊرافٽ محفوظ ڪرڻ چاهيو ٿا؟';

  @override
  String get sellPublishedTitle => 'لسٽنگ لائيو آهي!';

  @override
  String get sellPendingReviewTitle => 'لسٽنگ جائزي لاءِ جمع ٿي وئي آهي';

  @override
  String get sellDone => 'مڪمل';

  @override
  String get sellVideoErrAlreadyAttached =>
      'هر لسٽنگ سان رڳو 1 مختصر وڊيو ڳنڍي سگهجي ٿي.';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'غير حمايت يافته فارميٽ. MP4، MOV، يا WebM استعمال ڪريو.';

  @override
  String get sellVideoErrUnsupportedMime =>
      'غير حمايت يافته MIME قسم. MP4، MOV، يا WebM استعمال ڪريو.';

  @override
  String get sellVideoErrInvalidDuration =>
      'وڊيو جو عرصو 0 سيڪنڊن کان وڌيڪ هجڻ گهرجي.';

  @override
  String get sellVideoErrTooLong =>
      'وڊيو 30 سيڪنڊ يا ان کان گهٽ هجڻ گهرجي. ڊگهي وڊيو لاءِ YouTube لنڪ پيسٽ ڪريو.';

  @override
  String get sellVideoErrInvalidSize => 'وڊيو فائل خالي لڳي ٿي.';

  @override
  String get sellVideoErrRawTooLarge =>
      'اصل وڊيو 200 MB يا ان کان ننڍي هجڻ گهرجي. وڏين وڊيوز لاءِ YouTube لنڪ استعمال ڪريو.';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'ڪمپريس ڪيل وڊيو اڃا به 50 MB کان وڏي آهي. مهرباني ڪري ان کي مختصر ڪريو يا YouTube لنڪ استعمال ڪريو.';

  @override
  String get sellVideoErrPickerUnavailable =>
      'هن ڊوائيس تي وڊيو پڪر دستياب ناهي.';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'ٻڌي رهيو آهي... روڪڻ لاءِ ٽيپ ڪريو';

  @override
  String get sellVoiceDictate => 'وضاحت ڳالهائي لکو';

  @override
  String get sellHintNoPhotosTitle => 'گهٽ ۾ گهٽ 1 تصوير شامل ڪريو';

  @override
  String get sellHintNoPhotosBody =>
      'شايع ڪرڻ کان اڳ لسٽنگن لاءِ هڪ صاف ڪور تصوير ضروري آهي.';

  @override
  String get sellHintFewPhotosTitle => 'تيز جوابن لاءِ وڌيڪ زاويا شامل ڪريو';

  @override
  String get sellHintFewPhotosBody =>
      '3+ تصويرن وارين لسٽنگن کي عام طور تي وڌيڪ خريدار چيٽس ملن ٿيون.';

  @override
  String get sellHintShortDescTitle => 'پنهنجي وضاحت وڌايو';

  @override
  String get sellHintShortDescBody =>
      'عمر، حالت، ۽ شامل شيون ڄاڻايو يا آواز انپٽ استعمال ڪريو.';

  @override
  String get sellHintPriceMissingZeroTitle => 'قيمت غير معمولي طور گهٽ لڳي ٿي';

  @override
  String get sellHintPriceMissingZeroBody =>
      'هڪجهڙين مقامي لسٽنگن جي ڀيٽ ۾ چڪاس ڪريو ته ڪو ٻڙو ته ناهي رهجي ويو.';

  @override
  String get sellHintPriceAboveMarketTitle => 'عام مقامي قيمت کان مٿي';

  @override
  String get sellHintPriceAboveMarketBody =>
      'مقابلي واري قيمت تي غور ڪريو يا قيمت کي گهٽ وڌ ٿي سگهڻ جوڳو نشان لڳايو.';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'آواز جي وضاحت ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'ڪيبورڊ مائيڪ استعمال ڪريو يا ڳالهايل اهم ڳالهيون لکو...';

  @override
  String get sellVoiceSheetAppend => 'وضاحت ۾ شامل ڪريو';

  @override
  String get sellGpsUnavailable =>
      'لائيو GPS نه پڙهي سگهيو — مهرباني ڪري لوڪيشن پرميشن/GPS چڪاس ڪريو.';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'هي $currentLabel جي بدران $suggestedLabel لڳي ٿو.';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel تي تبديل ڪريو';
  }

  @override
  String get sellModeConflictKeep => 'موجوده برقرار رکو';

  @override
  String get sellEnglishOnlyMessage =>
      'مهرباني ڪري لسٽنگ جا تفصيل English ۾ لکو. خريدار انهن کي پاڻمرادو پنهنجي ٻولي جي سيٽنگ ۾ ڏسندا.';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'پاڻمرادو حساب: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle => 'هنڌ جي رازداري لاءِ تبديلي (3 km تائين)';

  @override
  String get sellPrivacyShiftBody =>
      'عوامي پن کي 3 km تائين ويجهي علائقي ڏانهن منتقل ڪري پنهنجو اصل گهر لڪايو. توهان جو اصل هنڌ ڪڏهن به محفوظ نٿو ٿئي ۽ نه خريدارن کي ڏيکاريو وڃي ٿو.';

  @override
  String get sellPrivacyRadiusStandard => 'معياري (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km اندر';

  @override
  String get sellPrivacyRadius3Km => '3 km اندر';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'وڌ ۾ وڌ گھيرو: $maxKm km · موجوده تبديلي: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI تصويري ڊرافٽ';

  @override
  String get sellAiDraftCta => 'AI سان ڀريو';

  @override
  String get sellAiDraftApplyAll => 'سڀ لاڳو ڪريو';

  @override
  String get sellAiDraftPromptLabel =>
      'AI لاءِ مختصر تفصيل شامل ڪريو (اختياري)';

  @override
  String get sellAiDraftPromptHint =>
      'مثال: 10 cent پلاٽ 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI توهان جي تصويرن ۽ نوٽن مان ڪيٽيگري، عنوان، وضاحت، قيمت ۽ تفصيل ڀري ٿو.';

  @override
  String get sellAiDraftSubmitting =>
      'AI تجزيي لاءِ تصويرون جمع ٿي رهيون آهن...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'تصويرن جو تجزيو ٿي رهيو آهي... (چڪاس $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'هٿ سان جاري رکو';

  @override
  String get sellAiDraftContinueManuallyShort => 'هٿ سان جاري رکو';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'شايع ٿيل لسٽنگن تي ڪيٽيگري بند آهي. $suggestedLabel ۾ پوسٽ ڪرڻ لاءِ نئين لسٽنگ ٺاهيو.';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return 'هي $currentLabel جي بدران $suggestedLabel لڳي ٿو. پاڻمرادو تبديل ڪرڻ لاءِ \"سڀ لاڳو ڪريو\" تي ٽيپ ڪريو.';
  }

  @override
  String get sellAiDraftRegenerate => 'ٻيهر ٺاهيو';

  @override
  String get sellAiDraftTimeout =>
      'AI آٽو-فل جو وقت ختم ٿي ويو. تفصيل هٿ سان ڀريو يا ٻيهر ڪوشش ڪريو.';

  @override
  String get sellAiDraftFailed =>
      'AI آٽو-فل ناڪام ٿي ويو. هٿ سان جاري رکو يا ٻيهر ڪوشش ڪريو.';

  @override
  String get sellAiDraftRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String get sellHintsBannerTitle => 'شايع ڪرڻ کان اڳ';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cents · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'پلاٽ فٽ ڪريو';

  @override
  String get sellVideoExternalUrlInvalid =>
      'درست YouTube، Instagram Reel، يا Facebook وڊيو لنڪ داخل ڪريو';

  @override
  String get sellVideoTitle => 'مختصر وڊيو (اختياري)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · پاڻمرادو ڪمپريس <= 30 MB (وڌ ۾ وڌ 50 MB)';

  @override
  String get sellVideoCancel => 'رد ڪريو';

  @override
  String get sellVideoAttach => 'ڳنڍيو';

  @override
  String get sellVideoRemoveTooltip => 'وڊيو هٽايو';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'تيز اپلوڊ لاءِ وڊيو بهتر ٿي رهي آهي… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'يا YouTube / Instagram / Facebook لنڪ';

  @override
  String get sellVideoExternalUrlHelper =>
      'وڊيو جي ڪا به ڊيگهه هلندي (اختياري)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel کان ميمبر';
  }

  @override
  String get sellerActiveTab => 'فعال اشتهار';

  @override
  String get sellerSoldTab => 'وڪاميل';

  @override
  String get sellerSoldCountLabel => 'وڪاميل';

  @override
  String get sellerRatingLabel => 'ريٽنگ';

  @override
  String get sellerReportSeller => 'وڪرو ڪندڙ جي شڪايت ڪريو';

  @override
  String get sellerBlockSeller => 'وڪرو ڪندڙ کي بلاڪ ڪريو';

  @override
  String get sellerUnblockSeller => 'وڪرو ڪندڙ کي ان بلاڪ ڪريو';

  @override
  String get sellerBlockedBanner => 'توهان هن وڪرو ڪندڙ کي بلاڪ ڪيو آهي.';

  @override
  String get sellerReportSubmitted => 'شڪايت جمع ٿي وئي. مهرباني.';

  @override
  String get sellerUnavailableTitle => 'هي وڪرو ڪندڙ پروفائل دستياب ناهي';

  @override
  String get sellerNoActiveListings =>
      'هن وقت هن وڪرو ڪندڙ جا ڪي به فعال اشتهار ناهن.';

  @override
  String get sellerNoSoldListings => 'اڃا تائين ڪو به وڪاميل اشتهار ناهي.';

  @override
  String get sellerLoadMore => 'وڌيڪ ڏسو';

  @override
  String get sellerRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String get sellerCancel => 'منسوخ ڪريو';

  @override
  String get sellerConfirm => 'تصديق ڪريو';

  @override
  String get sellerBlockConfirmBody =>
      'توهان کي هن وڪرو ڪندڙ جا اشتهار وري نظر نه ايندا.';

  @override
  String get sellerPhoneVerified => 'فون تصديق ٿيل';

  @override
  String get sellerEmailVerified => 'اي ميل تصديق ٿيل';

  @override
  String get sellerIdVerified => 'سڃاڻپ تصديق ٿيل';

  @override
  String get sellerRepliesWhenAvailable => 'دستياب هجڻ تي جواب ڏئي ٿو';

  @override
  String get sellerRepliesIn30Min => 'عام طور ~30 منٽن ۾ جواب ڏئي ٿو';

  @override
  String get sellerRepliesWithin2Hrs => 'عام طور 2 ڪلاڪن اندر جواب ڏئي ٿو';

  @override
  String get sellerRepliesWithinDay => 'عام طور هڪ ڏينهن اندر جواب ڏئي ٿو';

  @override
  String get sellerDealerGstVerified => 'تصديق ٿيل ڊيلر (GST)';

  @override
  String get sellerReviewsTab => 'تبصرا';

  @override
  String get sellerReviewsUnavailable =>
      'اڃا تائين ڪي به تصديق ٿيل تبصرا ناهن.';

  @override
  String get sellerNoVerifiedDealReviews =>
      'اڃا تائين ڪنهن تصديق ٿيل ڊيل جا تبصرا ناهن.';

  @override
  String get sellerReviewTagPunctual => 'وقت جو پابند';

  @override
  String get sellerReviewTagFairPrice => 'مناسب قيمت';

  @override
  String get sellerReviewTagItemAsDescribed => 'بيان مطابق';

  @override
  String get sellerReviewTagResponsive => 'جلد جواب ڏيندڙ';

  @override
  String get sellerReviewTagPolite => 'شائسته';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14 ڏينهن جمع ڪرڻ جو وقت • 48 ڪلاڪن ۾ هڪ تبديلي';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName لاءِ تصديق ٿيل تبصرو لکو';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName سان پنهنجي ڊيل جي ريٽنگ ڪريو';
  }

  @override
  String get sellerReviewCommentHint => 'ڊيل جو تجربو شيئر ڪريو (اختياري)';

  @override
  String get sellerReviewWindowClosed =>
      'تبصرو جمع ڪرائڻ جي 14 ڏينهن جي مدت ختم ٿي چڪي آهي.';

  @override
  String get sellerReviewSaveSingleEdit => 'هڪ تبديلي محفوظ ڪريو';

  @override
  String get sellerReviewSubmitVerified => 'تصديق ٿيل تبصرو جمع ڪرايو';

  @override
  String get sellerReviewEditedBadge => 'تبديل ٿيل (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 ڪلاڪ هڪ تبديلي کليل';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 ڏينهن تصديق ٿيل ڊيل';

  @override
  String get sellerReviewVerifiedDealBadge => 'تصديق ٿيل ڊيل';

  @override
  String get sellerReviewEditOnceButton => 'هڪ ڀيرو تبديل ڪريو (48h)';

  @override
  String get settingsAppBarTitle => 'سيٽنگس';

  @override
  String get settingsSectionLanguage => 'ٻولي ۽ علائقو';

  @override
  String get settingsSectionAppearance => 'ڏيک ۽ ڊيٽا';

  @override
  String get settingsThemeTitle => 'ٿيم';

  @override
  String get settingsThemeSystem => 'سسٽم';

  @override
  String get settingsThemeLight => 'روشن';

  @override
  String get settingsThemeDark => 'اونداهي';

  @override
  String get settingsNightMapTitle => 'رات جو نقشو موڊ';

  @override
  String get settingsNightMapAuto => 'پاڻمرادو (شام 6 کان صبح 6 IST)';

  @override
  String get settingsNightMapDark => 'هميشه اونداهو';

  @override
  String get settingsNightMapMatch => 'ايپ سان ملايو';

  @override
  String get settingsLowDataTitle => 'گهٽ ڊيٽا موڊ';

  @override
  String get settingsLowDataSubtitle =>
      'ننڍيون 320px تصويرون استعمال ڪريو ۽ اڳواٽ لوڊنگ بند رکو';

  @override
  String get settingsSectionPrivacy => 'رازداري ۽ حفاظت';

  @override
  String get settingsLocationPrecisionTitle => 'اصل جڳھ جي درستگي';

  @override
  String get settingsPrecisionApprox => 'اندازاً (250–600m · سفارش ٿيل)';

  @override
  String get settingsPrecisionExact => 'بلڪل درست پن';

  @override
  String get settingsShowPhoneTitle => 'منظور ٿيل ڊيلز تي فون نمبر ڏيکاريو';

  @override
  String get settingsBlockedUsersTitle => 'بلاڪ ڪيل صارف';

  @override
  String get settingsNoBlockedUsers => 'ڪو به بلاڪ ڪيل صارف ناهي.';

  @override
  String get settingsUnblock => 'ان بلاڪ ڪريو';

  @override
  String get settingsSectionNotifications => 'نوٽيفڪيشنز ۽ خاموش وقت';

  @override
  String get settingsNotifNewMatch => 'محفوظ ڪيل ڳولا جا نوان نتيجا';

  @override
  String get settingsNotifPriceDrop => 'قيمتن ۾ گهٽتائي';

  @override
  String get settingsNotifMessages => 'چيٽ پيغام';

  @override
  String get settingsNotifOffers => 'آڇون ۽ ملاقاتون';

  @override
  String get settingsNotifMarketing => 'صلاحون ۽ تازه ڪاريون';

  @override
  String get settingsQuietHoursTitle => 'خاموش وقت (22:00–07:00 IST · مرحلو 2)';

  @override
  String get settingsSectionLegal => 'قانوني ۽ شڪايت آفيسر';

  @override
  String get settingsProhibitedTitle => 'ممنوعه شين جي پاليسي';

  @override
  String get settingsGrievanceTitle => 'شڪايت آفيسر (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'قانوني معلومات ۽ پاليسي ڏسو';

  @override
  String get settingsSectionAccount => 'توهان جو ڊيٽا ۽ اڪائونٽ';

  @override
  String get settingsExportDataTitle => 'منهنجو ڊيٽا ايڪسپورٽ ڪريو (DPDP)';

  @override
  String get settingsExportQueued =>
      'ڊيٽا ايڪسپورٽ جي درخواست موڪلي وئي (24 ڪلاڪن ۾ تيار ٿي ويندي).';

  @override
  String get settingsExportReady => 'توهان جو ڊيٽا ايڪسپورٽ تيار آهي.';

  @override
  String get settingsLogoutTitle => 'لاگ آئوٽ';

  @override
  String get settingsLogoutAllDevices => 'سڀني ڊوائيسز تان سائن آئوٽ ڪريو';

  @override
  String get settingsDeleteAccountTitle => 'اڪائونٽ ڊليٽ ڪريو';

  @override
  String get settingsDeleteAccountWarning =>
      'مستقل طور ڊاهڻ جي تصديق لاءِ وڏن اکرن ۾ DELETE لکو. اهو واپس نه ٿي سگهندو.';

  @override
  String get settingsCancel => 'رد ڪريو';

  @override
  String get settingsConfirmDelete => 'مستقل طور ڊليٽ ڪريو';

  @override
  String get settingsActiveDealConflictTitle => 'هڪ فعال ڊيل هلندڙ آهي';

  @override
  String get settingsSectionSupportAbout => 'مدد ۽ بابت';

  @override
  String get settingsShareAppTitle => 'Sell-Ox شيئر ڪريو';

  @override
  String get settingsShareAppSubtitle =>
      'دوستن ۽ پاڙيسرين کي هي ايپ تجويز ڪريو';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox شيئر ڪريو';

  @override
  String get settingsShareButtonLabel => 'شيئر';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox ڏسو — ڪيرالا لاءِ نقشي تي ٻڌل مقامي مارڪيٽ! ويجهو محفوظ خريد ۽ وڪرو ڪريو: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play تي اسان کي ريٽ ڪريو';

  @override
  String get settingsRateAppSubtitle => 'مختصر جائزي سان Sell-Ox جي مدد ڪريو';

  @override
  String get settingsHelpFaqTitle => 'مدد ۽ FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'عام سوال ۽ تڪڙا جواب';

  @override
  String get settingsHelpFooterPrompt => 'ڇا اڃا مدد گهرجي؟';

  @override
  String get settingsHelpFooterButton => 'اڃا مدد گهرجي؟ راءِ موڪليو';

  @override
  String get settingsHelpGrievanceLabel => 'شڪايت آفيسر';

  @override
  String get settingsSendFeedbackTitle => 'راءِ موڪليو';

  @override
  String get settingsSendFeedbackSubtitle =>
      'بگز، خيال يا ساراهه اسان جي ٽيم سان شيئر ڪريو';

  @override
  String get settingsFeedbackCategoryLabel => 'قسم';

  @override
  String get settingsFeedbackCategoryBug => 'بگ';

  @override
  String get settingsFeedbackCategoryIdea => 'خيال';

  @override
  String get settingsFeedbackCategoryPraise => 'ساراهه';

  @override
  String get settingsFeedbackCategoryOther => 'ٻيو';

  @override
  String get settingsFeedbackRatingLabel => 'ريٽنگ (اختياري)';

  @override
  String get settingsFeedbackMessageHint =>
      'اسان کي ٻڌايو ته توهان ڇا سوچيو ٿا (گهٽ ۾ گهٽ 3 اکر)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'مهرباني ڪري گهٽ ۾ گهٽ 3 اکر داخل ڪريو.';

  @override
  String get settingsFeedbackSubmit => 'راءِ جمع ڪرايو';

  @override
  String get settingsFeedbackSuccessTitle => 'مهرباني! راءِ ملي وئي.';

  @override
  String get settingsFeedbackSuccessBody =>
      'اسان جي ٽيم Sell-Ox کي بهتر بڻائڻ لاءِ ان جو جائزو وٺندي.';

  @override
  String get settingsFeedbackError =>
      'راءِ موڪلي نه سگهجي. مهرباني ڪري ٻيهر ڪوشش ڪريو.';

  @override
  String get settingsFeedbackRateButton => 'Google Play تي ريٽ ڪريو';

  @override
  String get settingsFeedbackDone => 'مڪمل';

  @override
  String get settingsConfirmExitTitle => 'ٻاهر نڪرڻ کان اڳ تصديق ڪريو';

  @override
  String get settingsConfirmExitSubtitle =>
      'واپس بٽڻ دٻائڻ تي تصديق جو ڊائلاگ ڏيکاريو';

  @override
  String get settingsAppVersionTitle => 'ايپ جو ورزن';

  @override
  String get settingsExitDialogTitle => 'ڇا Sell-Ox مان ٻاهر نڪرو؟';

  @override
  String get settingsExitDialogBody => 'ڇا توهان ايپ مان ٻاهر نڪرڻ چاهيو ٿا؟';

  @override
  String get settingsExitDialogDontAskAgain => 'ٻيهر نه پڇو';

  @override
  String get settingsExitDialogConfirm => 'ٻاهر نڪرو';

  @override
  String get settingsMoreLanguages => 'وڌيڪ ٻوليون';

  @override
  String get settingsFaq1Q => '1. نقشي جا پن ۽ رازداري فاصلو ڪيئن ڪم ڪن ٿا؟';

  @override
  String get settingsFaq1A =>
      'اصل سيٽنگ موجب، لسٽنگز ۾ اندازي واري جڳھ (250–600m) استعمال ٿئي ٿي ته جيئن توهان جو درست گهر جو پتو راز ۾ رهي. توهان هي سيٽنگ سيٽنگس → رازداري ۽ حفاظت ۾ يا هر لسٽنگ لاءِ تبديل ڪري سگهو ٿا.';

  @override
  String get settingsFaq2Q =>
      '2. مان AI فوٽو ڊرافٽ سان اشتهار ڪيئن پوسٽ ڪريان؟';

  @override
  String get settingsFaq2A =>
      'وڪرو ٽيب تي ٽيپ ڪريو، پنهنجي شيءِ جون تصويرون ڪڍو يا اپ لوڊ ڪريو، ۽ AI ڊرافٽ تي ٽيپ ڪريو. Sell-Ox هڪ عنوان، قسم، تفصيل ۽ قيمت جو اندازو تجويز ڪندو، جنهن کي توهان شايع ڪرڻ کان اڳ ڏسي سگهو ٿا.';

  @override
  String get settingsFaq3Q =>
      '3. مان چيٽ ڪيئن ڪريان، آڇ ڪيئن ڏيان يا SafeMeetSpot ملاقات ڪيئن مقرر ڪريان؟';

  @override
  String get settingsFaq3A =>
      'ڪنهن به لسٽنگ کي کوليو ۽ چيٽ تي ٽيپ ڪريو. گفتگو اندر توهان قيمت جي منظم آڇ موڪلي سگهو ٿا يا ويجهي SafeMeetSpot عوامي جڳھ تي ملاقات مقرر ڪري سگهو ٿا.';

  @override
  String get settingsFaq4Q =>
      '4. مان پنهنجو اڪائونٽ (فون / DigiLocker / ڊيلر) ڪيئن تصديق ڪريان؟';

  @override
  String get settingsFaq4A =>
      'مان → تصديق ڏانهن وڃو. اشتهار پوسٽ ڪرڻ کان اڳ فون جي تصديق ضروري آهي. توهان اختياري طور DigiLocker ذريعي پنهنجي سڃاڻپ جي تصديق ڪري سگهو ٿا يا ڊيلر بيج لاءِ دستاويز جمع ڪرائي سگهو ٿا.';

  @override
  String get settingsFaq5Q =>
      '5. مان ڪنهن صارف يا لسٽنگ جي رپورٽ يا بلاڪ ڪيئن ڪريان؟';

  @override
  String get settingsFaq5A =>
      'لسٽنگ يا چيٽ مينيو (⋮) کوليو ۽ رپورٽ يا بلاڪ چونڊيو. توهان ڪنهن به وقت سيٽنگس → رازداري ۽ حفاظت → بلاڪ ڪيل صارف ۾ بلاڪ ڪيل صارفن کي ڏسي ۽ ان بلاڪ ڪري سگهو ٿا.';

  @override
  String get settingsFaq6Q =>
      '6. مان ريفيرل ڪريڊٽس سان لسٽنگ کي بوسٽ ڪيئن ڪريان؟';

  @override
  String get settingsFaq6A =>
      'مان → ريفير ۽ مفت بوسٽ مان پنهنجو دعوت نامو ڪوڊ شيئر ڪريو. جڏهن دوست شامل ٿيندا ۽ تصديق ڪندا، ته توهان کي ڪريڊٽس ملندا جن سان نقشي ۽ فيڊ ۾ توهان جي لسٽنگز وڌيڪ نظر اينديون.';

  @override
  String get settingsFaq7Q =>
      '7. مان پنهنجو اڪائونٽ ۽ ڊيٽا ڪيئن ايڪسپورٽ يا ڊليٽ ڪريان؟';

  @override
  String get settingsFaq7A =>
      'سيٽنگس → توهان جو ڊيٽا ۽ اڪائونٽ تي وڃو. توهان DPDP ڊيٽا ايڪسپورٽ جي درخواست ڪري سگهو ٿا يا DELETE لکي پنهنجو اڪائونٽ مستقل طور ڊليٽ ڪري سگهو ٿا (فعال ڊيلز ختم ٿيڻ کان پوءِ دستياب).';

  @override
  String get settingsFaq8Q => '8. مان ايپ جي ٻولي ڪيئن تبديل ڪريان؟';

  @override
  String get settingsFaq8A =>
      'English ۽ مليالم جي وچ ۾ فوري تبديلي لاءِ سيٽنگس → ٻولي ۽ علائقو کوليو. وڌيڪ هندستاني ٻوليون جلد اچي رهيون آهن.';

  @override
  String get settingsFaq9Q =>
      '9. بروڪرن ۽ ڊيلرن لاءِ ڪهڙيون سهولتون دستياب آهن؟';

  @override
  String get settingsFaq9A =>
      'تصديق ٿيل ڊيلرن کي وڌيڪ فعال لسٽنگ ڪوٽا، منهنجون لسٽنگز مان گڏيل ڊرافٽ اپ لوڊ، پروفائيل تي ڊيلر بيج، ۽ منظم انوينٽري سنڀال جا اوزار ملن ٿا.';

  @override
  String get settingsFaq10Q => '10. مان شڪايت آفيسر سان ڪيئن رابطو ڪريان؟';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 موجب، توهان سڌو اسان جي شڪايت آفيسر کي $email تي اي ميل ڪري سگهو ٿا. اسان 24 ڪلاڪن اندر رسيد ڏيون ٿا ۽ 15 ڏينهن اندر مسئلو حل ڪريون ٿا.';
  }

  @override
  String get settingsQuietHoursIstTitle => 'خاموش وقت (IST)';

  @override
  String get settingsQuietHoursDisabled => 'بند ٿيل';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'شروعات: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'ختم: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode نوٽيفڪيشنز هميشه خاموش وقت کي نظرانداز ڪن ٿيون.';
  }

  @override
  String get settingsLowDataModeTileTitle => 'گهٽ ڊيٽا موڊ';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'موبائل ڊيٽا بچائڻ لاءِ ننڍيون thumb_320 تصويري جھلڪيون استعمال ڪريو.';

  @override
  String get shellExitDialogTitle => 'Sell-Ox مان ٻاھر نڪرو؟';

  @override
  String get shellExitDialogBody => 'ڇا توهان ايپ مان ٻاھر نڪرڻ چاھيو ٿا؟';

  @override
  String get shellExitDialogDontAsk => 'ٻيھر نه پڇو';

  @override
  String get shellExitDialogCancel => 'منسوخ';

  @override
  String get shellExitDialogConfirm => 'ٻاھر نڪرو';

  @override
  String get shellExitBackAgainHint => 'ٻاھر نڪرڻ لاءِ ٻيھر پوئتي دٻايو';

  @override
  String get shellModePickerTitle => 'مارڪيٽ پليس موڊ چونڊيو';

  @override
  String get shellComingSoon => 'جلد اچي رھيو آھي';

  @override
  String get shellComingSoonTag => 'جلد';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title، $description، ڊفالٽ دائرو $km ڪلوميٽر';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title، جلد اچي رھيو آھي';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'موجوده موڊ: $modeLabel. ڪيٽيگري موڊ بدلائڻ لاءِ ٽيپ ڪريو';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI اسسٽنٽ';

  @override
  String get shellNotificationsLabel => 'اطلاع';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'اطلاع، $count اڻ پڙھيل';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label ٽيب';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label ٽيب، $count اڻ پڙھيل پيغام';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label ٽيب، تصديق يا عمل باقي';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'لسٽنگ ٺاھيو ($label)';
  }

  @override
  String get shellFiltersTitle => 'فلٽرز';

  @override
  String get shellFiltersReset => 'ري سيٽ';

  @override
  String shellFiltersShowCount(int count) {
    return '$count لسٽنگس ڏيکاريو';
  }

  @override
  String get shellFiltersApply => 'فلٽرز لاڳو ڪريو';

  @override
  String get shellFiltersEmpty => 'ھن ڪيٽيگري لاءِ وڌيڪ فلٽرز ناھن.';

  @override
  String get shellPlotAreaLabel => 'پلاٽ جو علائقو';

  @override
  String get shellUnitCentsSuffix => ' (cents)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'ها · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'بھترين';

  @override
  String get shellFairPriceGreat => 'بھترين ڊيل';

  @override
  String get shellFairPriceFairCompact => 'مناسب';

  @override
  String get shellFairPriceFair => 'مناسب قيمت';

  @override
  String get shellFairPriceHighCompact => 'وڌيڪ';

  @override
  String get shellFairPriceHigh => 'ٿورو وڌيڪ';

  @override
  String get shellFairPriceOverpriced => 'تمام مھانگو';

  @override
  String get shellFairPriceUnknownCompact => 'اندازو ناھي';

  @override
  String get shellFairPriceUnknown => 'ڪو اندازو ناھي';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'مناسب قيمت جو فيصلو: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'اپڊيٽ ضروري آھي';

  @override
  String get shellForceUpdateBody =>
      'ايپ استعمال جاري رکڻ لاءِ مھرباني ڪري Google Play تان Sell-Ox کي جديد ورزن تي اپڊيٽ ڪريو.';

  @override
  String get shellForceUpdateButton => 'Google Play تي اپڊيٽ ڪريو';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'جديد ورزن: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'ڪل $price';
  }

  @override
  String get shellWatchlistRemove => 'واچ لسٽ مان ھٽايو';

  @override
  String get shellWatchlistAdd => 'واچ لسٽ ۾ محفوظ ڪريو';

  @override
  String get shellListingReserved => 'محفوظ ٿيل';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age اڳ اپڊيٽ ٿيو';
  }

  @override
  String get shellPricePinWithBoundary => 'پلاٽ جي حد سميت';

  @override
  String get shellPricePinPromoted => 'پروموٽ ڪيل';

  @override
  String get shellSafetyReport => 'رپورٽ ڪريو';

  @override
  String get shellSafetyDismissTooltip => 'خبرداري بند ڪريو';

  @override
  String get shellSafetyPrefixInfo => 'حفاظتي صلاح';

  @override
  String get shellSafetyPrefixWarning => 'حفاظتي احتياط';

  @override
  String get shellSafetyPrefixDanger => 'حفاظتي خبرداري';

  @override
  String get shellSelectOptionPlaceholder => 'آپشن چونڊيو';

  @override
  String get shellSelectDatePlaceholder => 'تاريخ چونڊيو';

  @override
  String get shellAiSuggestedBadge => 'AI پاران تجويز ڪيل';

  @override
  String get shellSearchEllipsisHint => 'ڳوليو...';

  @override
  String get shellReferralPrompt => 'ڇا توهان وٽ ريفرل ڪوڊ آھي؟';

  @override
  String get shellReferralCodeLabel => 'ريفرل ڪوڊ';

  @override
  String get verificationAppBarTitle => 'تصديق ۽ اعتماد';

  @override
  String get verificationRequiredForSellBanner =>
      'لسٽنگون شايع ڪرڻ ۽ چيٽ شروع ڪرڻ لاءِ پنهنجي موبائل نمبر جي هڪ ڀيرو تصديق ڪريو.';

  @override
  String get verificationTrustScoreTitle => 'اعتماد جو اسڪور';

  @override
  String get verificationUnlockedTitle => 'کليل سهولتون';

  @override
  String get verificationUnlockedPhone =>
      '20 لسٽنگون شايع ڪريو · چيٽ شروع ڪريو · ريڊ-اونلي PAT ٺاهيو';

  @override
  String get verificationUnlockedBasic =>
      'شيون ڏسو ۽ محفوظ ڪريو (وڪڻڻ ۽ چيٽ لاءِ فون جي تصديق ڪريو)';

  @override
  String get verificationPhoneTitle => 'موبائل نمبر';

  @override
  String get verificationPhoneSubtitle =>
      'وڪڻڻ ۽ پيغام موڪلڻ لاءِ ضروري (Google واهپيدارن لاءِ OTP لنڪ)';

  @override
  String get verificationVerifyPhoneCta => 'فون جي تصديق';

  @override
  String get verificationEmailTitle => 'اي ميل پتو';

  @override
  String get verificationEmailSubtitle => '+5 اعتماد جو اسڪور ۽ اڪائونٽ بحالي';

  @override
  String get verificationVerifyEmailCta => 'OTP ذريعي اي ميل تصديق';

  @override
  String get verificationGovtIdTitle => 'سرڪاري سڃاڻپ (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / پاسپورٽ (+20 اعتماد جو اسڪور). اصل IDs ڪڏهن به محفوظ ناهن ڪيا ويندا.';

  @override
  String get verificationDealerGstTitle => 'ڊيلر GST';

  @override
  String get verificationDealerGstSubtitle =>
      'پرو اسٽور فرنٽ بيج ۽ 200 فعال لسٽنگن جي حد';

  @override
  String get verificationPhase3ComingSoon => 'فيز 3 ۾ اچي رهيو آهي';

  @override
  String get verificationStatusVerified => 'تصديق ٿيل';

  @override
  String get verificationStatusPending => 'التوا ۾';

  @override
  String get verificationStatusRejected => 'رد ٿيل';

  @override
  String get verificationStatusUnverified => 'تصديق نه ٿيل';

  @override
  String get verificationSendOtp => 'OTP موڪليو';

  @override
  String get verificationVerifyOtp => 'ڪوڊ جي تصديق ڪريو';

  @override
  String get verificationOtpHint => '6 انگن جو OTP';

  @override
  String verificationResendIn(int sec) {
    return '$sec سيڪنڊن ۾ ٻيهر موڪليو';
  }

  @override
  String get verificationResend => 'OTP ٻيهر موڪليو';

  @override
  String get verificationEmailVerifiedSuccess =>
      'اي ميل جي تصديق ڪاميابيءَ سان ٿي وئي!';

  @override
  String get verificationPhoneVerifiedSuccess => 'فون نمبر جي تصديق ٿي وئي!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count ڪوششون باقي آهن';
  }

  @override
  String get verificationKycStartError =>
      'KYC تصديق شروع نه ٿي سگهي. مهرباني ڪري ٻيهر ڪوشش ڪريو.';

  @override
  String get verificationKycBrowserError =>
      'تصديق جو برائوزر نه کلي سگهيو. مهرباني ڪري ٻيهر ڪوشش ڪريو.';

  @override
  String get verificationManualReviewSubmitted =>
      'تصديق جي درخواست جمع ٿي وئي — جائزي هيٺ آهي. منظوري ملڻ تي توهان کي اطلاع ڏنو ويندو.';

  @override
  String get verificationDealerSubmitted =>
      'ڊيلر تصديق جمع ٿي وئي — جائزي هيٺ آهي.';

  @override
  String get verificationDealerResubmit => 'ٻيهر جمع ڪريو';

  @override
  String get verificationDealerVerifyCta => 'ڊيلر طور تصديق ڪريو';

  @override
  String get verificationRetry => 'ٻيهر ڪوشش ڪريو';

  @override
  String get verificationChangeEmail => 'اي ميل تبديل ڪريو';

  @override
  String get verificationChangeNumber => 'نمبر تبديل ڪريو';

  @override
  String get verificationDealerSheetTitle => 'ڊيلر GST / RERA تصديق';

  @override
  String get verificationDealerSheetSubtitle =>
      'پرو اسٽور فرنٽ بيج ۽ وڌيڪ لسٽنگ حدون کولڻ لاءِ پنهنجي ڪاروبار جا تفصيل جمع ڪريو.';

  @override
  String get verificationDealerBusinessNameLabel => 'ڪاروبار جو نالو *';

  @override
  String get verificationDealerBusinessNameHint => 'مثلاً Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (اختياري)';

  @override
  String get verificationDealerGstinHelper =>
      '15 اکرن جو GSTIN فارميٽ (مثلاً 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA رجسٽريشن ID (اختياري)';

  @override
  String get verificationDealerSubmitting => 'جمع ٿي رهيو آهي...';

  @override
  String get verificationDealerSubmitCta => 'تصديق لاءِ جمع ڪريو';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ڊرائيونگ لائسنس';

  @override
  String get verificationDocPassport => 'پاسپورٽ';

  @override
  String get verificationIdVerifiedBadge => 'ID تصديق ٿيل';

  @override
  String get verificationGovtIdSemantic => 'سرڪاري سڃاڻپ KYC تصديق';

  @override
  String get verificationGovtIdCardTitle => 'سرڪاري سڃاڻپ KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox ڪڏهن به اصل Aadhaar يا PAN نمبر گڏ يا محفوظ نٿو ڪري. تصديق هڪ خارجي ٽوڪنائزڊ KYC سيشن ذريعي ٿيندي آهي.';

  @override
  String get verificationMaskedIdLabel => 'لڪايل ID';

  @override
  String get verificationTokenRefLabel => 'ٽوڪن ريفرنس';

  @override
  String get verificationResumeKycSession => 'ٽوڪنائزڊ KYC سيشن ٻيهر شروع ڪريو';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc ذريعي تصديق ڪريو';
  }
}
