// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Kashmiri (`ks`).
class AppLocalizationsKs extends AppLocalizations {
  AppLocalizationsKs([String locale = 'ks']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'مقٲمی نقشہٕ پٮ۪ٹھ مبنی بازار';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'تلاش';

  @override
  String get navBrowse => 'وُچھو';

  @override
  String get navSell => 'کِنو';

  @override
  String get navDeals => 'سودٕ';

  @override
  String get navMe => 'بہٕ';

  @override
  String get modeAll => 'سٲری چیٖز';

  @override
  String get modeRealEstate => 'جائیداد';

  @override
  String get modeMotors => 'گاڑؠ';

  @override
  String get modeGadgets => 'موبائل تہٕ گیجٹ';

  @override
  String get modeAppliances => 'گھرٕچ مشینہٕ';

  @override
  String get modeFurniture => 'فرنیچر تہٕ گھر';

  @override
  String get modeFashion => 'فیشن تہٕ طرزِ زندگی';

  @override
  String get modeHobbies => 'شوق، کتابہٕ تہٕ کھؠل';

  @override
  String get modePets => 'پالتو جانور تہٕ سامان';

  @override
  String get modeCommercial => 'تجارتی تہٕ صنعتی';

  @override
  String get modeFree => 'مُفت تہٕ عطیہ';

  @override
  String get actionRetry => 'دوبارٕ کوشش';

  @override
  String get actionCancel => 'منسوخ';

  @override
  String get actionConfirm => 'تصدیق';

  @override
  String get actionSave => 'محفوظ';

  @override
  String get actionApply => 'لاگو کریو';

  @override
  String get actionReset => 'سٲری ری سیٹ';

  @override
  String get actionClose => 'بند';

  @override
  String get actionBack => 'پتھ';

  @override
  String get actionNext => 'برونٛہہ';

  @override
  String get actionContinue => 'جٲری تھٲویو';

  @override
  String get actionSearch => 'تلاش';

  @override
  String get actionFilter => 'فلٹر';

  @override
  String get actionSort => 'ترتیب';

  @override
  String get actionShare => 'شیئر کریو';

  @override
  String get actionReport => 'رپورٹ';

  @override
  String get actionApprove => 'منظور';

  @override
  String get actionReject => 'رد';

  @override
  String get actionListView => 'فہرست منظر';

  @override
  String get actionMapView => 'نقشہٕ منظر';

  @override
  String get searchPlaceholder =>
      '\'activa kazhakootam\' یا \'വീട് കഴക്കൂട്ടം\' تلاش کریو';

  @override
  String get searchThisArea => 'یَتھ علاقَس منٛز تلاش';

  @override
  String get verdictGreatDeal => 'بہترین سودٕ';

  @override
  String get verdictFairPrice => 'مناسب قیمت';

  @override
  String get verdictAboveMarket => 'بازار کھۄتہٕ زیٛادٕ';

  @override
  String get verdictOverpriced => 'واریاہ مہنگہٕ';

  @override
  String get verdictUnknown => 'اندازٕ چھُنہٕ';

  @override
  String get badgePromoted => 'پروموٹ شُدٕ';

  @override
  String get badgeVerified => 'تصدیق شُدٕ';

  @override
  String get badgeTakenInApp => 'Sell-Ox منٛز تُلمُت فوٹو';

  @override
  String get badgeNegotiable => 'بھاو تاو ممکن';

  @override
  String get priceFree => 'مُفت';

  @override
  String get pricePerMonthSuffix => '/رؠتھ';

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
    return '$km km دائرٕ';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'تقریباً علاقہٕ (~$meters m)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count فہرستہٕ منظرَس منٛز',
      one: '1 فہرست منظرَس منٛز',
      zero: 'یَتھ منظرَس منٛز کانہہ فہرست چھَنہٕ',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'وۄنۍ';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes منٹ برونٛہہ';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours گٲنٹہٕ برونٛہہ';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days دۄہ برونٛہہ';
  }

  @override
  String get statusOfflineBanner =>
      'تُہۍ چھِو آف لائن۔ محفوظ فہرستہٕ چھِ ہاوُن۔';

  @override
  String get errorGeneric => 'کانہہ غلطی گٔی۔ مہربٲنی کٔرِتھ دوبارٕ کوشش کریو۔';

  @override
  String get errorNetwork => 'رابطہٕ گوٚو نہٕ۔ پنُن انٹرنیٹ چیک کریو۔';

  @override
  String get errorUnauthorized => 'جٲری تھاونہٕ خٲطرٕ سائن ان کریو۔';

  @override
  String get errorNotFound => 'منگُن آمُت چیٖز لۆب نہٕ۔';

  @override
  String get errorRateLimited =>
      'واریاہ درخواستہٕ۔ مہربٲنی کٔرِتھ ژۄپہٕ کٔرِتھ پرٲریو۔';

  @override
  String get splashContinueOffline => 'آف لائن جٲری تھٲویو';

  @override
  String get splashContinueAsGuest => 'مہمان کس طوری جٲری تھٲویو';

  @override
  String get splashTakingLonger =>
      'رابطہٕ کَرنَس منٛز معمول کھۄتہٕ زیٛادٕ وقت لگَن';

  @override
  String get forceUpdateTitle => 'اپ ڈیٹ چھُ ضروری';

  @override
  String get forceUpdateBody =>
      'بازار محفوظ طریقی سۭتۍ استعمال کرنہٕ خٲطرٕ Sell-Ox ہُنٛد نوٚو ورژن ضروری چھُ۔';

  @override
  String get forceUpdateButton => 'ایپ اپ ڈیٹ کریو';

  @override
  String get suspendedTitle => 'اکاؤنٹ معطل';

  @override
  String get suspendedBody =>
      'تُہُنٛد اکاؤنٹ چھُ عارضی طوری معطل۔ اگر تُہۍ یہِ غلطی سمجھان چھِو، تیٚلہِ کریو سٲنۍ گرایونس آفیسر سۭتۍ رابطہٕ۔';

  @override
  String get suspendedContactGrievance => 'گرایونس آفیسر سۭتۍ رابطہٕ';

  @override
  String get suspendedBackToGuest => 'مہمان کس طوری وُچھو';

  @override
  String get onboardingSkip => 'ترٲویو';

  @override
  String get onboardingLanguageTitle => 'پنٕنۍ زبان ژٲریو';

  @override
  String get onboardingLanguageSubtitle =>
      'تُہۍ ہؠکِو یہِ سیٹنگن منٛز کُنہِ تہِ وقت بدلٲوِتھ۔';

  @override
  String get onboardingLocationTitle => 'پننس نزیٖک فہرستہٕ لٲبِو';

  @override
  String get onboardingLocationSubtitle =>
      'صرف فرنٛٹ مقام چھُ تُہنٛزِ نزیٖک 5–15 km منٛز فہرستہٕ ہاوان۔ پس منظرَس منٛز چھُنہٕ کُنہِ تہِ وقت ٹریک یِوان کَرنہٕ۔';

  @override
  String get onboardingAllowLocation => 'مقامٕچ اجازت دِیو';

  @override
  String get onboardingUseDefaultArea => 'ڈیفالٹ شہر استعمال کریو (Bengaluru)';

  @override
  String get onboardingLocalitySearchHint =>
      'شہر یا علاقہٕ تلاش کریو (مثال: Bengaluru, Kochi)';

  @override
  String get onboardingLocationDenied =>
      'مقامٕچ اجازت مِلؠو نہٕ۔ بۄنہٕ پنُن شہر ژٲریو یا ڈیفالٹ علاقہٕ سۭتۍ جٲری تھٲویو۔';

  @override
  String get onboardingLocationOpenSettings => 'ایپ سیٹنگ کھولیو';

  @override
  String get onboardingLocationOffline =>
      'آف لائن — Kerala ہٕکۍ جلدی علاقہٕ ہاونہٕ آیہِ';

  @override
  String get onboardingLocationEmpty =>
      'کانہہ مِلان علاقہٕ لۆب نہٕ۔ \'Bengaluru\'، \'Mumbai\'، یا \'Kochi\' کوشش کریو۔';

  @override
  String get onboardingModesTitle => 'اَز کیاہ تلاش کَران چھِو؟';

  @override
  String get onboardingModesSubtitle =>
      'پنُن ہوم سکرین سجاونہٕ خٲطرٕ اکھ یا زیٛادٕ زمرٕ ژٲریو۔';

  @override
  String get onboardingAiTitle => 'پنُن AI اسسٹنٹ جوڑیو';

  @override
  String get onboardingAiSubtitle =>
      'MCP ذٔریعہٕ Claude، Gemini، ChatGPT، یا Cursor پٮ۪ٹھ فہرستہٕ تلاش کریو، قیمتن ہُنٛد موازنہٕ کریو، تہٕ الرٹ حاصل کریو۔';

  @override
  String get onboardingSignInConnectAi => 'سائن ان کٔرِتھ AI جوڑیو';

  @override
  String get onboardingStartExploring => 'تلاش شروع کریو';

  @override
  String get authSignInTitle => 'Sell-Ox منٛز سائن ان کریو';

  @override
  String get authSignInSubtitle =>
      'جٲری تھاونہٕ خٲطرٕ پننہِ فون نمبر یا Google سۭتۍ تصدیق کریو۔';

  @override
  String get authReasonDeals =>
      'پنُن نمبر شیئر کرنہٕ بغیر محفوظ چیٹ کرنہٕ خٲطرٕ سائن ان کریو۔';

  @override
  String get authReasonSell => 'فہرستہٕ پوسٹ کرنہٕ خٲطرٕ پنُن نمبر تصدیق کریو۔';

  @override
  String get authReasonDefault =>
      'چیٖز محفوظ کرنہٕ، چیٹ کرنہٕ، تہٕ آفر دینہٕ خٲطرٕ سائن ان کریو۔';

  @override
  String get authMobileNumberLabel => 'موبائل نمبر';

  @override
  String get authMobileNumberHint => '10 ہندسن ہُنٛد موبائل نمبر';

  @override
  String get authMobileNumberInvalid => 'صحیح موبائل نمبر درج کریو۔';

  @override
  String get authSendOtp => '6 ہندسن ہُنٛد OTP سوزِو';

  @override
  String get authSendingOtp => 'کوڈ سوزان...';

  @override
  String get authOr => 'یا';

  @override
  String get authContinueWithGoogle => 'Google سۭتۍ جٲری تھٲویو';

  @override
  String get authGoogleUnavailable =>
      'یَتھ بلڈَس منٛز Google Sign-In سیٹ چھُنہٕ۔';

  @override
  String get authDpdpNotice =>
      'جٲری تھاونہٕ سۭتۍ چھِو تُہۍ Sell-Ox شرائط تہٕ رازداری پالیسی (DPDP ایکٹ مطابق) مَنان۔';

  @override
  String get authOtpTitle => 'پنُن نمبر تصدیق کریو';

  @override
  String authOtpSentTo(String phone) {
    return '$phone پٮ۪ٹھ سوزنہٕ آمُت 6 ہندسن ہُنٛد کوڈ درج کریو';
  }

  @override
  String get authOtpVerifyButton => 'تصدیق کٔرِتھ جٲری تھٲویو';

  @override
  String get authOtpVerifying => 'تصدیق کَران...';

  @override
  String authOtpResendIn(int seconds) {
    return '${seconds}s منٛز OTP دوبارٕ سوزِو';
  }

  @override
  String get authOtpResendButton => 'OTP دوبارٕ سوزِو';

  @override
  String authOtpExpiresIn(String time) {
    return 'کوڈ چھُ $time منٛز ختم یِوان';
  }

  @override
  String get authOtpExpired => 'OTP ختم گوٚو۔ مہربٲنی کٔرِتھ نوٚو کوڈ منگیو۔';

  @override
  String get authOtpInvalid => 'غلط کوڈ۔ مہربٲنی کٔرِتھ دوبارٕ کوشش کریو۔';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'غلط کوڈ۔ $remaining کوششہٕ باقی۔';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'واریاہ OTP کوششہٕ گٔی۔ ${seconds}s پتہٕ دوبارٕ کوشش کریو یا Google استعمال کریو۔';
  }

  @override
  String get authUseGoogleInstead => 'یَتھ بدلہٕ Google Sign-In استعمال کریو';

  @override
  String get authNoInternet =>
      'انٹرنیٹ کنکشن چھُنہٕ۔ سائن ان کرنہٕ خٲطرٕ کنیکٹ کریو۔';

  @override
  String get placeholderComingSoon => 'یَتھ مرحلَس منٛز جلد یِوان۔';

  @override
  String get navExploreSemantic => 'تلاش نقشہٕ ٹیب';

  @override
  String get navBrowseSemantic => 'فہرست وُچھنُک ٹیب';

  @override
  String get navSellSemantic => 'فہرست بنٲویو (کِنو)';

  @override
  String get navDealsSemantic => 'سودٕ ٹیب';

  @override
  String get navMeSemantic => 'مے پروفائل ٹیب';

  @override
  String get actionEdit => 'ترمیم';

  @override
  String get actionDelete => 'مِٹٲویو';

  @override
  String get actionViewAll => 'سٲری وُچھو';

  @override
  String get actionChat => 'چیٹ';

  @override
  String get actionMakeOffer => 'آفر دِیو';

  @override
  String get actionClear => 'صاف';

  @override
  String get actionDone => 'مکمل';

  @override
  String get actionCopy => 'کاپی';

  @override
  String get actionCopied => 'کاپی گوٚو';

  @override
  String get actionSignIn => 'سائن ان';

  @override
  String get actionSignOut => 'سائن آؤٹ';

  @override
  String get statusLoading => 'لوڈ کَران...';

  @override
  String get statusEmpty => 'وُنہِ ہاونہٕ خٲطرٕ کانہہ چیٖز چھُنہٕ';

  @override
  String get statusOfflineShort => 'آف لائن';

  @override
  String get statusDraft => 'ڈرافٹ';

  @override
  String get statusSold => 'کِنموٚت';

  @override
  String get statusReserved => 'محفوظ شُدٕ';

  @override
  String get statusExpired => 'ختم شُدٕ';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count نہ پرٛیو پیغام',
      one: '1 نہ پرٛیو پیغام',
      zero: 'کانہہ نہ پرٛیو پیغام چھُنہٕ',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count باقی منظورِیہٕ',
      one: '1 باقی منظوری',
      zero: 'کانہہ باقی منظوری چھَنہٕ',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count فوٹو',
      one: '1 فوٹو',
      zero: 'کانہہ فوٹو چھُنہٕ',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI کارروائی منظورِیہٕ';

  @override
  String get agentActionsSubtitle =>
      'تُہنٛدِ کنیکٹ شُدٕ AI اسسٹنٹ طرفہٕ منگنہٕ آمژٕ کارروائیہٕ وُچھو تہٕ منظور کریو۔';

  @override
  String get assistantTitle => 'Sell-Ox اسسٹنٹ';

  @override
  String get assistantSubtitle =>
      'فہرستہٕ لبنہٕ، قیمتن ہُنٛد موازنہٕ کرنہٕ، یا الرٹ سیٹ کرنہٕ خٲطرٕ انگریزی یا ملیالم منٛز پرژھو۔';

  @override
  String get searchImageTitle => 'تصویری تلاش';

  @override
  String get searchImageSubtitle =>
      'نزیٖک مِلان فہرستہٕ لبنہٕ خٲطرٕ فوٹو تُلو یا ژٲریو۔';

  @override
  String get sellVerifyPhonePrompt =>
      'فہرست پوسٹ کرنہٕ برونٛہہ پنُن فون نمبر تصدیق کریو۔';

  @override
  String get offerTitle => 'آفر';

  @override
  String get offerSendTitle => 'آفر دِیو';

  @override
  String get offerCounterTitle => 'کاؤنٹر آفر';

  @override
  String get offerAmountLabel => 'آفر رقم (₹)';

  @override
  String get offerAmountHint => 'پنُن آفر قیمت درج کریو';

  @override
  String get offerAmountInvalid => 'صحیح آفر رقم درج کریو۔';

  @override
  String get offerMessageHint => 'کِنن وٲلِس خٲطرٕ اختیاری پیغام';

  @override
  String get offerSubmitButton => 'آفر سوزِو';

  @override
  String get offerCounterButton => 'کاؤنٹر';

  @override
  String get offerAcceptButton => 'آفر منظور کریو';

  @override
  String get offerRejectButton => 'آفر رد کریو';

  @override
  String get offerWithdrawButton => 'آفر واپس تُلو';

  @override
  String get offerStatusPending => 'باقی';

  @override
  String get offerStatusAccepted => 'منظور';

  @override
  String get offerStatusRejected => 'رد';

  @override
  String get offerStatusCountered => 'کاؤنٹر شُدٕ';

  @override
  String get offerStatusWithdrawn => 'واپس تُلمُت';

  @override
  String get offerStatusExpired => 'ختم شُدٕ';

  @override
  String offerExpiresIn(String time) {
    return 'آفر چھُ $time منٛز ختم یِوان';
  }

  @override
  String get offerSentConfirmation => 'آفر کِنن وٲلِس سوزنہٕ آو۔';

  @override
  String get offerAcceptedConfirmation =>
      'آفر منظور گوٚو۔ چیٹ منٛز محفوظ طریقی سۭتۍ سامان نِیونُک انتظام کریو۔';

  @override
  String get offerEmptyState => 'وُنہِ کانہہ آفر چھُنہٕ۔';

  @override
  String get fairPriceTitle => 'مناسب قیمت اندازٕ';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'عام حد: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'بازار وسطی قیمت: $median';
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
      other: '$count مِلان فہرستن پٮ۪ٹھ مبنی',
      one: '1 مِلان فہرستہٕ پٮ۪ٹھ مبنی',
      zero: 'کانہہ مِلان فہرست چھَنہٕ',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'صحیح اندازٕ خٲطرٕ نزیٖک کٲفی ڈیٹا چھُنہٕ۔';

  @override
  String get fairPriceDisclaimer =>
      'اندازٕ چھِ نزیٖک حالیہ مِلان فہرستن پٮ۪ٹھ مبنی تہٕ حالت مطابق بدلِتھ ہؠکَن۔';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'بازار وسطی قیمت کھۄتہٕ $percent% کم';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'بازار وسطی قیمت کھۄتہٕ $percent% زیٛادٕ';
  }

  @override
  String get assistantInputHint => 'انگریزی یا ملیالم منٛز کانہہ تہِ پرژھو...';

  @override
  String get assistantSendSemantic => 'اسسٹنٹَس پیغام سوزِو';

  @override
  String get assistantThinking => 'سوچان...';

  @override
  String get assistantClearChat => 'چیٹ صاف کریو';

  @override
  String get assistantError =>
      'اسسٹنٹ وۄنۍ جواب دِتھ ہیٚوک نہٕ۔ مہربٲنی کٔرِتھ دوبارٕ کوشش کریو۔';

  @override
  String get assistantWelcome =>
      'آداب! بہٕ ہؠکہٕ تُہنٛدِ خٲطرٕ نزیٖک فہرستہٕ تلاش کٔرِتھ، مناسب قیمت چیک کٔرِتھ، یا الرٹ سیٹ کٔرِتھ۔';

  @override
  String get assistantSuggestionNearby => 'نزیٖک سکوٹر لٲبِو';

  @override
  String get assistantSuggestionFairPrice => 'کیاہ یہِ قیمت مناسب چھُ؟';

  @override
  String get assistantSuggestionAlert => 'قیمت کم گژھنہٕ پٮ۪ٹھ الرٹ دِیو';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count مِلان فہرستہٕ لَبہِ',
      one: '1 مِلان فہرست لَبہِ',
      zero: 'کانہہ مِلان فہرست لَبہِ نہٕ',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'منظوری ہُنٛد انتظار';

  @override
  String get agentActionStatusApproved => 'منظور';

  @override
  String get agentActionStatusRejected => 'رد';

  @override
  String get agentActionStatusExpired => 'ختم شُدٕ';

  @override
  String get agentActionStatusExecuted => 'مکمل';

  @override
  String get agentActionConfirmApprove => 'یہِ AI کارروائی منظور کٔرو؟';

  @override
  String get agentActionConfirmReject => 'یہِ AI کارروائی رد کٔرو؟';

  @override
  String get agentActionEmpty =>
      'تُہنٛزِ منظوری ہُنٛد انتظار کَرن واجنہِ کانہہ AI کارروائی چھَنہٕ۔';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName طرفہٕ درخواست';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time منٛز ختم';
  }

  @override
  String get agentActionHitlNotice =>
      'کنیکٹ شُدٕ AI اسسٹنٹن طرفہٕ لؠکھن واجنہِ کارروائیہٕ ہمیشہٕ تُہنٛزِ دستی منظوری ہُنٛد تقاضا چھِ کران۔';

  @override
  String get boostTitle => 'فہرست بوسٹ کریو';

  @override
  String get boostSubtitle =>
      'پروموٹ شُدٕ جگہ سۭتۍ نزیٖک زیٛادٕ خریدارن تام واتو۔';

  @override
  String get boostPlan3Days => '3 دۄہ بوسٹ';

  @override
  String get boostPlan7Days => '7 دۄہ بوسٹ';

  @override
  String get boostPlanTop7Days => 'ٹاپ جگہ (7 دۄہ)';

  @override
  String get boostCheckoutCta => 'ادائیگی تام جٲری تھٲویو';

  @override
  String get boostActiveLabel => 'بوسٹ فعال';

  @override
  String boostExpiresOn(String date) {
    return 'بوسٹ $date ختم گژھہِ';
  }

  @override
  String get boostFairnessCapNote =>
      'انصاف حد: ہر صفحَس پٮ۪ٹھ زیٛادٕ کھۄتہٕ زیٛادٕ 2 پروموٹ شُدٕ فہرستہٕ۔';

  @override
  String get nudgePriceDropTitle => 'تجویز شُدٕ قیمت کم';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'نزیٖک زیٛادٕ خریدار آکرش کرنہٕ خٲطرٕ پنُن قیمت $suggestedPrice تام کم کریو۔';
  }

  @override
  String get nudgePriceDropApply => 'قیمت لاگو کریو';

  @override
  String get nudgePriceDropDismiss => 'رد کریو';

  @override
  String get scamShieldTitle => 'دھوکہٕ حفاظتی وارننگ';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox پٮ۪ٹھ محفوظ روزیو۔ چیٖز وُچھنہٕ برونٛہہ کُنہِ تہِ وقت پیشگی ادائیگی مَہ کریو یا OTP شیئر مَہ کریو۔';

  @override
  String get scamShieldOffPlatformPayment =>
      'ایپ نیبر یا مشکوک لنک ذٔریعہٕ ادائیگی کَرَن ہٕنٛدٮ۪ن درخواستن پٮ۪ٹھ ہوشیار روزیو۔';

  @override
  String get scamShieldOtpWarning =>
      'پنُن OTP، UPI پن، یا بینک تفصیل کُنہِ تہِ وقت کٲنسہِ سۭتۍ شیئر مَہ کریو۔';

  @override
  String get scamShieldAdvanceWarning =>
      'غیر تصدیق شُدٕ چیٖزن خٲطرٕ پیشگی رقم یا کوریئر فیس سوزنہٕ نش پرہیز کریو۔';

  @override
  String get scamShieldReportButton => 'مشکوک سرگرمی رپورٹ کریو';

  @override
  String get scamShieldSafetyTipsButton => 'حفاظتی مشورٕ';

  @override
  String get scamShieldDismissButton => 'سَمجھوٚم';

  @override
  String get quietHoursTitle => 'خاموش وقت';

  @override
  String get quietHoursSubtitle =>
      'آرام کرنہٕ وِزِ غیر ضروری نوٹیفکیشن بند تھٲویو۔';

  @override
  String get quietHoursToggleLabel => 'خاموش وقت فعال کریو';

  @override
  String get quietHoursStartLabel => 'شروع وقت';

  @override
  String get quietHoursEndLabel => 'ختم وقت';

  @override
  String quietHoursActiveHint(String time) {
    return 'نوٹیفکیشن $time تام بند چھِ';
  }

  @override
  String get quietHoursSaved => 'خاموش وقت اپ ڈیٹ گوٚو۔';

  @override
  String get lowDataModeTitle => 'کم ڈیٹا موڈ';

  @override
  String get lowDataModeSubtitle =>
      'سست کنکشنن پٮ۪ٹھ موبائل ڈیٹا استعمال کم کریو۔';

  @override
  String get lowDataModeToggleLabel => 'کم ڈیٹا موڈ فعال کریو';

  @override
  String get lowDataModeDescription =>
      'کم ریزولوشن فوٹو لوڈ کران، ویڈیو آٹو پلے بند کران، تہٕ نقشہٕ ٹائلہٕ زیٛادٕ وقت محفوظ تھاوان۔';

  @override
  String get oauthClientsTitle => 'کنیکٹ شُدٕ AI اسسٹنٹ';

  @override
  String get oauthClientsSubtitle =>
      'تُہنٛدِ Sell-Ox اکاؤنٹَس سۭتۍ کنیکٹ شُدٕ بیرونی ایپ سنبھالیو۔';

  @override
  String get oauthClientsEmpty => 'وُنہِ کانہہ AI اسسٹنٹ کنیکٹ چھُنہٕ۔';

  @override
  String get oauthClientDisconnect => 'ڈس کنیکٹ';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName ڈس کنیکٹ کٔرو؟ یَتھ گژھہِ فورن تُہنٛدِ اکاؤنٹ تام رسٲئی ختم۔';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'آخری استعمال $time';
  }

  @override
  String get oauthScopeWriteBadge => 'لؠکھنٕچ رسٲئی';

  @override
  String get oauthScopeListingsWrite => 'فہرستہٕ ڈرافٹ تہٕ ترمیم';

  @override
  String get oauthScopeOffersWrite => 'آفر تیار کریو';

  @override
  String get oauthScopeAlertsWrite => 'الرٹ سنبھالیو';

  @override
  String get videoTitle => 'مختصر ویڈیو';

  @override
  String get videoAddButton => 'مختصر ویڈیو شٲمل کریو';

  @override
  String get videoRecordButton => 'ویڈیو ریکارڈ کریو';

  @override
  String get videoPickButton => 'گیلری منٛز ژٲریو';

  @override
  String videoDurationLimitHint(int seconds) {
    return '${seconds}s تام مختصر ویڈیو';
  }

  @override
  String get videoUploading => 'ویڈیو اپ لوڈ کَران...';

  @override
  String get videoProcessing => 'ویڈیو پروسیس کَران...';

  @override
  String get videoReady => 'ویڈیو تیار';

  @override
  String get videoRemoveButton => 'ویڈیو ہٹٲویو';

  @override
  String get videoPlaySemantic => 'ویڈیو چَلٲویو';

  @override
  String get videoPauseSemantic => 'ویڈیو روکِو';

  @override
  String get videoMuteSemantic => 'ویڈیو آواز بند';

  @override
  String get videoUnmuteSemantic => 'ویڈیو آواز چالو';

  @override
  String videoErrorTooLong(int seconds) {
    return 'ویڈیو $seconds سیکنڈ یا تَمہِ کھۄتہٕ کم گژھہِ آسُن۔';
  }

  @override
  String get videoErrorUploadFailed =>
      'ویڈیو اپ لوڈ ناکام گوٚو۔ مہربٲنی کٔرِتھ دوبارٕ کوشش کریو۔';

  @override
  String get languagePickerTitle => 'زبان ژٲریو';

  @override
  String get languageSearchHint => 'زبان تلاش کریو';

  @override
  String get languageBetaBadge => 'بیٹا';

  @override
  String get languageListingNote =>
      'فہرستہٕ چھِ انگریزی منٛز لؠکھنہٕ یِوان۔ زمرٕ تہٕ لیبل چھِ تُہنٛزِ زبان مطابق۔';

  @override
  String get languageComingSoonHeader => 'جلد یِوان';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language چھُ جلد یِوان — وُنہِ چھُ $fallback ہاونہٕ یِوان۔';
  }

  @override
  String get agentActionsAppBarTitle => 'ایجنٹ ایکشَن اِن باکس';

  @override
  String get agentActionsAll => 'سٲرۍ';

  @override
  String get agentActionsPending => 'زیرِ التَوا';

  @override
  String get agentActionsApproved => 'مَنظوٗر شُدہ';

  @override
  String get agentActionsRejected => 'رَد شُدہ';

  @override
  String get agentActionsExpired => 'مُدَتھ خَتِم';

  @override
  String get agentActionsEmptyState =>
      'وۆنۍ مَنظوٗری خٲطِرٕ کُنہِ ایجنٹ ایکشَن باقِی چھُنہٕ۔';

  @override
  String get agentActionsApprove => 'مَنظوٗر کَرَو';

  @override
  String get agentActionsEditAndApprove => 'تَبدیلی تہٕ مَنظوٗری';

  @override
  String get agentActionsReject => 'رَد کَرَو';

  @override
  String get agentActionsCancel => 'مَنسوٗخ';

  @override
  String get agentActionsRefresh => 'ریفریش کَرَو';

  @override
  String get agentActionsDismiss => 'خَتِم کَرَو';

  @override
  String get agentActionsStaleBannerTitle =>
      'ایکشَن حالَتھ بَدلیٚیی (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'مَنظوٗری برونٛہہ جاچَو تہٕ تَبدیلی کَرَو';

  @override
  String get agentActionsProposedChanges => 'تَجویٖز شُدہ تَبدیلیاں';

  @override
  String get agentActionsInvalidAmount =>
      'مُثبَت تہٕ دُرُست INR رَقَم دَرج کَرَو';

  @override
  String get agentActionsBefore => 'برونٛہہ';

  @override
  String get agentActionsAfter => 'پَتہٕ';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count زیرِ التَوا';
  }

  @override
  String get agentActionsCountdownExpired => 'مُدَتھ خَتِم';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '${hours}h ${minutes}m باقِی';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '${minutes}m ${seconds}s باقِی';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '${seconds}s باقِی';
  }

  @override
  String get aiConnectAppBarTitle => 'پَنُن AI کَرَو کَنیکٹ (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude، Gemini، ChatGPT یا Cursor مَنٛز کَرَو Sell-Ox اِستِمال';

  @override
  String get aiConnectHeroSubhead =>
      'پَننِس AI یَس پَرژھَو Technopark نَزدیٖک پَلاٹَن مُتَلِق، بائِیکَن کَرَو مُقابَلہٕ، یا وَقَتھ پیٹھہٕ مُناسِب قیمَتھ وُچھَو۔';

  @override
  String get aiConnectTryAskingTitle => 'پَننِس AI یَس پَرژھِتھ وُچھَو';

  @override
  String get aiConnectCopiedToast => 'کَلِپ بورڈَس پیٹھہٕ کاپی گۆو';

  @override
  String get aiConnectServerOnline => 'سَرور آن لائِن چھُ';

  @override
  String get aiConnectServerOffline => 'سَرور آف لائِن چھُ';

  @override
  String get aiConnectCopyUrl => 'URL کَرَو کاپی';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'اَز $used / $limit کالَہ ($tier)';
  }

  @override
  String get aiConnectResetsAtIst =>
      'پَرؠتھ دۄہ 05:30 AM IST پیٹھہٕ چھُ ری سیٹ گَژھان';

  @override
  String get aiConnectShowOnceTitle =>
      'یِہ ٹوکَن کَرَو وۆنۍ کاپی — یِہ یِیہِ نہٕ بیٚیہِ ہاوُن';

  @override
  String get aiConnectShowOnceBody =>
      'تُہنٛدِ حِفاظَتھ خٲطِرٕ چھُ Sell-Ox صِرِف یَک طَرفہٕ SHA-256 ہیش مَحفوٗظ تھاوان۔';

  @override
  String get aiConnectCopyToken => 'ٹوکَن کَرَو کاپی';

  @override
  String get aiConnectDismiss => 'خَتِم کَرَو';

  @override
  String get aiConnectConfigSnippetsTitle => '1-ٹیپ کَلائنٹ کانفِگ سِنِپیٹ';

  @override
  String get aiConnectCopyConfig => 'کانفِگ کَرَو کاپی';

  @override
  String get aiConnectPatSectionTitle => 'پَرسنَل ایکسیس ٹوکَن (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT بَناوَو';

  @override
  String get aiConnectNoTokensYet =>
      'وُنۍ کُنہِ ٹوکَن چھُنہٕ۔ پَنُن AI کَلائنٹ کَنیکٹ کَرنہٕ خٲطِرٕ بَناوَو صِرِف پَڑنہٕ والُک PAT۔';

  @override
  String get aiConnectRevoke => 'مَنسوٗخ کَرَو';

  @override
  String get aiConnectRevokeAllTitle => 'سٲرۍ AI رَسٲیی کَرَو مَنسوٗخ';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'پَرؠتھ AI کَلائنٹَس مَنٛز سٲرۍ چالوٗ PAT ٹوکَن فَوراً کَرَو بَنٛد۔';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'سٲرۍ AI ٹوکَن کَرَو مَنسوٗخ؟';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'پَرؠتھ کَنیکٹ شُدہ AI کَلائنٹ رٲوِ فَوراً رَسٲیی (401 UNAUTHORIZED)۔';

  @override
  String get aiConnectCancel => 'مَنسوٗخ';

  @override
  String get aiConnectConfirm => 'تَصدیٖق کَرَو';

  @override
  String get aiConnectAuditTitle => 'MCP آڈِٹ لاگ';

  @override
  String get aiConnectAuditEmpty =>
      'وُنۍ کُنہِ AI ٹوٗل سَرگرَمی چھَنہٕ — ہؠوَر کانفِگ کاپی کَرَو تہٕ پَننِس AI یَس Sell-Ox مُتَلِق پَرژھَو!';

  @override
  String get aiConnectLoadMore => 'بیٚیہِ لوڈ کَرَو';

  @override
  String get aiConnectCreatePatTitle => 'پَرسنَل ایکسیس ٹوکَن بَناوَو';

  @override
  String get aiConnectTokenLabel => 'ٹوکَن لیبَل';

  @override
  String get aiConnectTokenLabelHint => 'مِثال: Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'سکوپ (فیز 1 صِرِف پَڑنہٕ خٲطِرٕ)';

  @override
  String get aiConnectPhase2Badge => 'فیز 2';

  @override
  String get aiConnectExpiryLabel => 'مُدَتھ';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days دۄہ';
  }

  @override
  String get aiConnectAllTools => 'سٲرۍ';

  @override
  String get aiConnectNeverUsed => 'زانہِ اِستِمال گۆو نہٕ';

  @override
  String get aiConnectRefresh => 'ریفریش کَرَو';

  @override
  String get aiConnectConnectedOauthTitle => 'کَنیکٹ شُدہ OAuth 2.1 کَلائنٹ';

  @override
  String get aiConnectScopeListingsReadLabel => 'لِسٹِنٛگ پَڑَو';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'عَوامِی لِسٹِنٛگ ژھاڑَو، وُچھَو، مُقابَلہٕ کَرَو تہٕ جاچَو۔';

  @override
  String get aiConnectScopeMarketReadLabel => 'مارکیٹ اَعداد تہٕ شُمار پَڑَو';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'مُناسِب قیمَتھ، عَلاقٲیی اَوسط تہٕ قیمَتھ رُجحان۔';

  @override
  String get aiConnectScopeAccountReadLabel => 'میون اَکاؤنٹ پَڑَو';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'پَنٕنۍ مَحفوٗظ چِیز، الرٹ تہٕ لِسٹِنٛگ خُلاصَہ وُچھَو۔';

  @override
  String get aiConnectScopeListingsWriteLabel => 'لِسٹِنٛگ لیکھَو';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'لِسٹِنٛگ ڈرافٹ کَرَو، اَپڈیٹ کَرَو، شایَع کَرَو یا بِکیٚنِتھ نِشان دِیو (HITL مَنظوٗری)۔';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'الرٹ سَنبھالَو';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'مَحفوٗظ ژھاڑ تہٕ واچ لِسٹ چِیز بَناوَو یا رُکاوَو۔';

  @override
  String get aiConnectScopeOffersWriteLabel => 'آفَر سوزَو';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'تُہنٛز صاف مَنظوٗری پَتہٕ آفَر پِیش کَرَو۔';

  @override
  String get aiConnectStarterPlotsTitle => 'بِہتَرین قیمَتھ پَلاٹ';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam پیٹھہٕ 5 km اَنٛدَر ₹60 لَکھ کھۄتہٕ کَم مَنٛز بِہتَرین رِہٲیِشی پَلاٹ ژھاڑَو تہٕ فی cent قیمَتھ مُقابَلہٕ کَرَو۔';

  @override
  String get aiConnectStarterScooterTitle => 'سکوٹَر قیمَتھ جاچ';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram مَنٛز ₹55,000 کھۄتہٕ کَم Honda Activa لِسٹِنٛگ مُقابَلہٕ کَرَو تہٕ جَان سَودٕ ہاوَو۔';

  @override
  String get aiConnectStarterLaptopTitle => 'نَزدیٖک لیپ ٹاپ سَودٕ';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom یا Kowdiar نَزدیٖک ₹45,000 کھۄتہٕ کَم 16 GB RAM والۍ تَصدیٖق شُدہ لیپ ٹاپ ہاوَو۔';

  @override
  String get aiConnectOauthEmpty =>
      'وُنۍ کُنہِ کَنیکٹ شُدہ OAuth 2.1 کَلائنٹ چھُنہٕ۔';

  @override
  String get aiConnectOauthDisconnect => 'ڈِسکَنیکٹ کَرَو';

  @override
  String get aiConnectOauthWriteNotice =>
      'لیکھنہٕ والِس سکوپَس خٲطِرٕ چھِ تُہنٛز صاف HITL مَنظوٗری ضَروٗری۔';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'ہَمیشہٕ پَرژھَو (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'پَرؠتھ رائِٹ ٹوٗل کال چھُ تُہنٛزِ جاچ خٲطِرٕ زیرِ التَوا HITL تَجویٖز بَناوان۔';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'کَم خَطرہٕ کامَن دِیو اِجازَتھ (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING تہٕ ASK_QUESTION چھِ پاَنٲی مَنظوٗر گَژھان؛ بَڑَن رائِٹَن خٲطِرٕ چھِ وُنۍ مَنظوٗری ضَروٗری۔';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'رائِٹَن زانہِ دِیو نہٕ اِجازَتھ (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'یَتھ MCP کَلائنٹ پیٹھہٕ سٲرۍ رائِٹ/تَبدیلی ٹوٗل کال چھُ بَنٛد کَران (صِرِف پَڑنہٕ رَسٲیی)۔';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName خٲطِرٕ MCP مَنظوٗری پالیسی';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP مَنظوٗری پالیسی';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'خَبَردار (NEVER_ALLOW): $clientName پیٹھہٕ سٲرۍ رائِٹ تہٕ تَبدیلی ٹوٗل کال یِن HITL تَجویٖز قَطار مَنٛز تھَونہٕ وَرای فَوراً رَد کَرنہٕ۔';
  }

  @override
  String get alertsTitle => 'محفوظ تلاش تہٕ الرٹ';

  @override
  String get alertsSettingsTooltip => 'الرٹ ترجیحات';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit منٛز $used الرٹ اِستِعمال شُدہ';
  }

  @override
  String get alertsQuotaReached =>
      'الرٹ حد پُوٗرٕ گٔی — اِستِعمال نہٕ سپدن وٲل تلاش ڈلیٹ کٔرِو یا اپ گریڈ کٔرِو';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius KM دایرہ';
  }

  @override
  String get alertsPolygonBadge => 'بَناومُت علاقہ';

  @override
  String alertsNewMatches(int count) {
    return '$count نٔوؠ';
  }

  @override
  String get alertsPausedLabel => 'رُکومُت';

  @override
  String get alertsFrequencyInstant => 'فوری';

  @override
  String get alertsFrequencyDaily => 'روزانہ';

  @override
  String get alertsFrequencyWeekly => 'ہفتہٕ وار';

  @override
  String get alertsFrequencyOff => 'بند';

  @override
  String get alertsFrequencyUnknown => 'نامعلوٗم';

  @override
  String get alertsFrequencyInstantDesc =>
      'میچ ظٲہر گژھنَس پؠٹھ فوری اِطلاع دِیِو۔';

  @override
  String get alertsFrequencyDailyDesc => 'ہر دۄہ اَکھ خلاصہ ڈائجسٹ۔';

  @override
  String get alertsFrequencyWeeklyDesc => 'ہر ہفتہ اَکھ خلاصہ ڈائجسٹ۔';

  @override
  String get alertsFrequencyOffDesc =>
      'رُکومُت — کنہہ اِطلاع چھُنہٕ یِوان سۆزنہٕ۔';

  @override
  String get alertsViewMatches => 'میچ وُچِھو';

  @override
  String get alertsShowOnMap => 'نقشہ';

  @override
  String get alertsRename => 'ناو بدلٲوِو';

  @override
  String get alertsRenameTitle => 'الرٹُک ناو بدلٲوِو';

  @override
  String get alertsNameFieldLabel => 'الرٹ ناو';

  @override
  String get alertsDelete => 'ڈلیٹ کٔرِو';

  @override
  String get alertsDeleteTitle => 'محفوظ تلاش ڈلیٹ کٔرِو؟';

  @override
  String get alertsDeleteMessage =>
      'توٚہِہ مِلِہ نہٕ بییہِ یَتھ تلاش خٲطرٕ الرٹ۔';

  @override
  String get alertsSave => 'محفوظ کٔرِو';

  @override
  String get alertsCancel => 'منسوخ کٔرِو';

  @override
  String get alertsEmptyTitle => 'کنہہ محفوظ تلاش الرٹ چھُنہٕ';

  @override
  String get alertsEmptySubtitle =>
      'Explore یا Browse منٛز فلٹر کٔرِو تہٕ فوری الرٹ حٲصل کرنہٕ خٲطرٕ Save Search ٹَیپ کٔرِو۔';

  @override
  String get alertsExploreMap => 'نقشہ وُچِھو';

  @override
  String get alertsLoadError => 'محفوظ تلاش لوڈ ہؠکِہ نہٕ کٔرِتھ';

  @override
  String get alertsUpdateError => 'الرٹ اپ ڈیٹ ہؠکِہ نہٕ کٔرِتھ';

  @override
  String get alertsRetry => 'دُبارٕ کوشش کٔرِو';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'پولیگون علاقہٕ پیش منظر ($count کۄنؠ)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'علاقہٕ پیش منظر';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI اَسِسٹنٹ';

  @override
  String get assistantComposerHint =>
      'لِسٹِنٛگ، مُناسِب قیمَتھ، یا آفَرَن مُتَلِق پَرژھَو...';

  @override
  String get assistantSend => 'سوزَو';

  @override
  String get assistantStop => 'رُکاوَو';

  @override
  String get assistantAskAiTitle => 'AI پَرژھَو';

  @override
  String get assistantAskAiSubtitle =>
      'تُہنٛدِ چالوٗ موڈ، جاے تہٕ زَبانہِ سۭتۍ واقِف۔';

  @override
  String get assistantListingContextPrefix => 'لِسٹِنٛگ:';

  @override
  String get assistantClearScope => 'صاف کَرَو';

  @override
  String get assistantApprovalRequired => 'مَنظوٗری ضَروٗری چھِ';

  @override
  String get assistantApprove => 'مَنظوٗر کَرَو';

  @override
  String get assistantReject => 'رَد کَرَو';

  @override
  String get assistantApproved => 'مَنظوٗر گۆو';

  @override
  String get assistantRejected => 'رَد گۆو';

  @override
  String get assistantToolRunning => 'چَلان چھُ...';

  @override
  String get assistantToolDone => 'مُکَمَل گۆو';

  @override
  String get assistantToolFailed => 'ناکام گۆو';

  @override
  String get assistantViewListing => 'وُچھَو';

  @override
  String get assistantRetry => 'بیٚیہِ کوشِش کَرَو';

  @override
  String get assistantStreaming => 'سوچان چھُ...';

  @override
  String get assistantSendOfferLabel => 'آفَر سوزَو';

  @override
  String get assistantAskSellerLabel => 'بیچَن والِس سَوال پَرژھَو';

  @override
  String get assistantDefaultFairDealsLabel => 'نَزدیٖک مُناسِب سَودٕ';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'میٛہٕ نَزدیٖک وۆنۍ جَان سَودٕ والۍ لِسٹِنٛگ ہاوَو۔';

  @override
  String get assistantDefaultCompareLabel => 'بِہتَرین اِختیار مُقابَلہٕ کَرَو';

  @override
  String get assistantDefaultComparePrompt =>
      'یَتھ موڈَس مَنٛز قیمَتھ تہٕ قَدَر حِسابَہٕ سۭتۍ چوٹی ہِنٛز 3 لِسٹِنٛگ مُقابَلہٕ کَرَو۔';

  @override
  String get assistantDefaultDraftOfferLabel => 'آفَر ڈرافٹ کَرَو';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'میٛہٕ پَسَنٛد آمتِس لِسٹِنٛگ خٲطِرٕ مُناسِب آفَر تَیار کَرنَس مَنٛز مَدَتھ کَرَو۔';

  @override
  String get browseFilters => 'فلٹر';

  @override
  String get browseSort => 'ترتیب';

  @override
  String get browseMapView => 'نقشہٕ';

  @override
  String get browseResetAll => 'سٲری ریسیٹ کَرِو';

  @override
  String get browseAllCategories => 'سٲری';

  @override
  String get browseGridTooltip => 'گرِڈ وِیو';

  @override
  String get browseListTooltip => 'فہرِست وِیو';

  @override
  String get browseEmptyTitle => 'یِمَن فلٹرَن خٲطرٕ کانہہ مِلاو چھُنہٕ';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'ؤنۍ لٔب نہٕ $radiusKm km اندَر کانہہ اِشتہار۔';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'ؤنۍ لٔب نہٕ $areaLabel منز کانہہ اِشتہار۔';
  }

  @override
  String get browseAllIndiaLabel => 'سٲری ہِندوستان';

  @override
  String get browseWidenRadius => 'علاقہٕ بڑٲوِو';

  @override
  String get browseClearFilters => 'فلٹر صاف کَرِو';

  @override
  String get browseRetry => 'بییہِ کۆشِش کَرِو';

  @override
  String get browseRetryLoadMore => 'مزید لوڈ کرنٕچ بییہِ کۆشِش کَرِو';

  @override
  String get browseEndOfFeed => 'تُہہِ وُچھۍ سٲری مِلاوان اِشتہار';

  @override
  String get browseOfflineBanner => 'آف لائن — محفوظ اِشتہار چھُ وُچھناوان';

  @override
  String get browseErrorLoading => 'ؤنۍ ہیک نہٕ اِشتہار لوڈ کٔرِتھ';

  @override
  String get browseSelectCategoryHint =>
      'ڈائنیمِک سکیما فلٹرَن خٲطرٕ اکھ ذیلی زُمرہٕ ژٲرِو';

  @override
  String browseResultsCount(int count) {
    return '$count نٔتیجہٕ';
  }

  @override
  String get browseSortNewest => 'ساروٕے کھوتہٕ نوٚو';

  @override
  String get browseSortNearest => 'ساروٕے کھوتہٕ نزدیٖک';

  @override
  String get browseSortPriceAsc => 'قیمَت: کم پؠٹھٕ زیٛادٕ';

  @override
  String get browseSortPriceDesc => 'قیمَت: زیٛادٕ پؠٹھٕ کم';

  @override
  String get browseSortRelevance => 'مُناسبَت';

  @override
  String get browseSortBestValue => 'بہترین قیمَت';

  @override
  String get browseSortMostSaved => 'ساروٕے کھوتہٕ زیٛادٕ محفوظ';

  @override
  String get browseSortSubtitleBestValue =>
      'مُناسب قیمَت، فٲصلہٕ تہٕ اعتمادَس مُطابق متوازن';

  @override
  String get browseSortSubtitleNewest => 'ساروٕے کھوتہٕ نوٚو پوسٹ گۆڈٕ';

  @override
  String get browseSortSubtitleNearest => 'ساروٕے کھوتہٕ نزدیٖک اِشتہار گۆڈٕ';

  @override
  String get browseSortSubtitlePriceAsc => 'ساروٕے کھوتہٕ کم قیمَت گۆڈٕ';

  @override
  String get browseSortSubtitlePriceDesc => 'ساروٕے کھوتہٕ زیٛادٕ قیمَت گۆڈٕ';

  @override
  String get browseSortSubtitleRelevance => 'بہترین لفظ مِلاو گۆڈٕ';

  @override
  String get browseSortSubtitleMostSaved =>
      'خریدارو ساروٕے کھوتہٕ زیٛادٕ محفوظ کٔرِتھ';

  @override
  String get browseRailRecentlyViewed => 'حالے وُچھمٕتۍ';

  @override
  String get browseRailBecauseYouSaved => 'تِکیٛازِ تُہہِ کوٚر محفوظ';

  @override
  String get browseReset => 'ریسیٹ';

  @override
  String get browseDistanceAndArea => 'فٲصلہٕ تہٕ علاقہٕ';

  @override
  String get browseOffAnyArea => 'بند (کانہہ علاقہٕ)';

  @override
  String get browseListingType => 'اِشتہارُک قسم';

  @override
  String get browseListingTypeSale => 'کٕنُن';

  @override
  String get browseListingTypeRent => 'کرایہٕ';

  @override
  String get browseListingTypeFree => 'مُفت';

  @override
  String get browseCondition => 'حالت';

  @override
  String get browseByCategory => 'زُمرہٕ مُطابق وُچھِو';

  @override
  String get browsePickSubCategoryHint =>
      'مزید خاص فلٹرَن خٲطرٕ اکھ ذیلی زُمرہٕ ژٲرِو';

  @override
  String get browseApplyFilters => 'فلٹر لاگو کَرِو';

  @override
  String get browseDistance => 'فٲصلہٕ';

  @override
  String compareTitleWithCount(int count) {
    return 'مُقابَلہٕ ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'میعار';

  @override
  String get compareDiffOnlyLabel => 'صِرِف فرق نُمایاں کٔرِو';

  @override
  String get compareCrossModeWarning =>
      'مُختلف موڈَن ہِنٛدِ چیٖزَن ہُنٛد مُقابَلہٕ — مُشتَرَک قیمَتھ، دُوٗری تہٕ بھروسہٕ میعار چھِ ہاونہٕ یِوان۔';

  @override
  String get compareMaxFourToast =>
      'اکِہ وۄقْتَس منز زِیادٕ کھۄتہٕ زِیادٕ 4 چیٖزَن ہُنٛد مُقابَلہٕ ہؠکو کٔرِتھ';

  @override
  String get compareCrossModeToast => 'بِیِہ موڈُک چیٖز شٲمِل کرنہٕ آو';

  @override
  String get compareCopyAiPrompt => 'AI پرامپٹ کاپی کٔرِو';

  @override
  String get comparePromptCopied => 'پرامپٹ Claude / ChatGPT خٲطرٕ کاپی گۆو';

  @override
  String get compareClearTray => 'صاف کٔرِو';

  @override
  String get compareEmptyTitle =>
      'اَکہِ ساتہٕ مُقابَلہٕ خٲطرٕ 2 پؠٹھہٕ 4 لسٹِنٛگہٕ ژٲرِو';

  @override
  String get compareEmptySubtitle =>
      'یہِ اتِہ شٲمِل کرنہٕ خٲطرٕ کُنہِ تہِ لسٹِنٛگس پؠٹھ مُقابَلہٕ آئیکن دَبٲوِو۔';

  @override
  String get compareBrowseListings => 'لسٹِنٛگہٕ وُچھِو';

  @override
  String get compareRetry => 'دوبارٕ کوٗشِش کٔرِو';

  @override
  String get compareLoadError => 'مُقابَلہٕ میٹرِکس لوڈ ہیوٚک نہٕ کرِتھ';

  @override
  String get compareRowPrice => 'قیمَتھ';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'دُوٗری';

  @override
  String get compareRowCondition => 'حالَت';

  @override
  String get compareRowLocality => 'مُقام / علاقہٕ';

  @override
  String get compareRowSeller => 'وِکنَوول';

  @override
  String get compareRowVerdict => 'مُناسِب قیمَتھ';

  @override
  String get compareBestBadge => 'بہتَرین';

  @override
  String get compareSoldBadge => 'وِکِتھ';

  @override
  String get dealsTitle => 'سودٕ';

  @override
  String get dealsRoleAll => 'سٲری';

  @override
  String get dealsRoleBuying => 'ہیوٗن';

  @override
  String get dealsRoleSelling => 'کٔنُن';

  @override
  String get dealsStatusOpen => 'کھُل';

  @override
  String get dealsStatusArchived => 'محفوظ شُدہ';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'فلٹر: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count زیر التوا AI منظوٗریہٕ',
      one: '1 زیر التوا AI منظوٗری',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'جائزٕ';

  @override
  String get dealsEmptyAllTitle => 'وُنہِ کانٛہہ گَتھ باتھ چھَنہٕ';

  @override
  String get dealsEmptyAllSubtitle =>
      'ہیوٗن یا کٔنُن خٲطرٕ نزدیکی لسٹنگہِ منٛز گَتھ باتھ شُروع کٔرِو۔';

  @override
  String get dealsEmptyBuying => 'وُنہِ ہیوٗنک کانٛہہ چیٹ چھُنہٕ';

  @override
  String get dealsEmptySelling => 'وُنہِ کٔنُنک کانٛہہ چیٹ چھُنہٕ';

  @override
  String get dealsEmptyArchived => 'کانٛہہ محفوظ شُدہ چیٹ چھُنہٕ';

  @override
  String get dealsExploreNearby => 'نزدیک وُچھِو';

  @override
  String get dealsArchivedToast => 'گَتھ باتھ آیہِ محفوظ کرنہٕ';

  @override
  String get dealsUndo => 'واپَس کٔرِو';

  @override
  String get dealsArchive => 'چیٹ محفوظ کٔرِو';

  @override
  String get dealsBlockUser => 'صارف بلاک کٔرِو';

  @override
  String get dealsReport => 'رپورٹ';

  @override
  String get dealsMarkSold => 'کٔنِتھ نشان لٲگِو';

  @override
  String get dealsBlockedBanner =>
      'تُہۍ ہیٚکِو نہٕ وۆنۍ یَتھ گَتھ باتھہِ منٛز پٲغام سوزِتھ۔';

  @override
  String get dealsBlockConfirmTitle => 'یِم صارف بلاک کٔرو؟';

  @override
  String get dealsReportSubmitted => 'رپورٹ آیہِ جمع کرنہٕ۔ شُکریہ۔';

  @override
  String get dealsCancel => 'منسوخ';

  @override
  String get dealsConfirm => 'تصدیق';

  @override
  String get dealsSubmit => 'جمع کٔرِو';

  @override
  String get dealsRetry => 'دُبارٕ کوشِش';

  @override
  String get dealsTapToRetry => 'دُبارٕ کوشِش خٲطرٕ ٹؠپ کٔرِو';

  @override
  String get dealsTypeMessageHint => 'پٲغام لؠکھِو...';

  @override
  String get dealsTypingLabel => 'لؠکھان...';

  @override
  String get dealsPhotoLabel => 'فوٹو';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox منٛز محفوٗظ طریقَس سۭتۍ گَتھ باتھ شُروع کٔرِو';

  @override
  String get dealsScamWarningDefault =>
      'حفاظتی ہُشیٲری: کُنہِ تہِ پیشگی رقم مَہ دِیِو یا OTP/ادٲیِگی QR مَہ بٲگرو۔';

  @override
  String get dealsLoadError => 'گَتھ باتھ لوڈ سپُد نہٕ';

  @override
  String get dealsReconnecting => 'لائیو چیٹ دُبارٕ جوڑان...';

  @override
  String get dealsQuickReplySeller1 => 'آہن، وُنہِ تہِ دستياب چھُ!';

  @override
  String get dealsQuickReplySeller2 => 'تُہۍ کَر چھا معائنہ کرُن یژھان؟';

  @override
  String get dealsQuickReplySeller3 => 'تھوڑا کم بیٚش ہؠکہِ گژھِتھ';

  @override
  String get dealsQuickReplySeller4 => 'نزدیکی عوٲمی جاے منٛز مِلِتھ ہؠکو';

  @override
  String get dealsQuickReplyBuyer1 => 'کیا یہِ وُنہِ تہِ دستياب چھُ؟';

  @override
  String get dealsQuickReplyBuyer2 => 'تُہنٛد بیٚہتر قۭمتھ کیا چھُ؟';

  @override
  String get dealsQuickReplyBuyer3 => 'کیا أسۍ اَز مِلِتھ ہؠکو؟';

  @override
  String get dealsQuickReplyBuyer4 => 'کیا تُہۍ مزید فوٹو سوزِتھ ہؠکِو؟';

  @override
  String get dealsAiApprovals => 'AI منظوٗریہٕ';

  @override
  String get dealsFocusAddedToast => 'بُنیٲدی توجہ سودَن منٛز منتقل کرنہٕ آو';

  @override
  String get dealsFocusRemovedToast => 'بُنیٲدی توجہ سودَن منٛز کَڈنہٕ آو';

  @override
  String get dealsOutOfFocusAddedToast =>
      'توجہ نیٚبَر سودَن منٛز منتقل کرنہٕ آو';

  @override
  String get dealsOutOfFocusRemovedToast =>
      'سارنی گَتھ باتھَن منٛز بحال کرنہٕ آو';

  @override
  String get dealsAllConversations => 'سٲری گَتھ باتھہٕ';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'بُنیٲدی توجہ سودٕ ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'بُنیٲدی توجہ سودٕ · ییتِس پن کرنہٕ خٲطرٕ کُنہِ تہِ چیٹس پیٚٹھ ☆ ٹؠپ کٔرِو';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'توجہ نیٚبَر سودٕ ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'مخفی ریلے کال بریج تیار چھُ ($scheme: relay)';
  }

  @override
  String get dealsOfferAmountLabel => 'پیشکش رقم (INR)';

  @override
  String get dealsOfferNoteLabel => 'تبادلہ یا پِک اَپ نوٹ (اختیٲری)';

  @override
  String get dealsNoSafeMeetSpots =>
      'یَتھ مقام خٲطرٕ وُنہِ کانٛہہ محفوٗظ مِلنُک جاے لبنہٕ نہٕ آو۔';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI سۭتۍ تُہنٛزِ مقام نزدیک محفوٗظ مِلنُک جاے ژھانڈان...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'لسٹنگ علاقَس نزدیک تجویز شُدہ: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'تُہنٛزِ نزدیک تجویز شُدہ: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'مُلاقاتُک نوٹ (اختیٲری)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot مُلاقات تجویز کٔرِو';

  @override
  String get dealsIdVerified => 'شناخت تصدیق شُدہ';

  @override
  String get dealsVerifiedDealer => 'تصدیق شُدہ ڈیلر';

  @override
  String get dealsPhoneVerified => 'فون تصدیق شُدہ';

  @override
  String get dealsMakeOffer => 'پیشکش کٔرِو';

  @override
  String get dealsScheduleVisit => 'مُلاقات طے کٔرِو';

  @override
  String get dealsStageToggle => 'سودُک مرحلہ';

  @override
  String get dealsIcsCopied =>
      'کیلنڈر دعوت (.ics) کلپ بورڈس پیٚٹھ کاپی کرنہٕ آیہِ';

  @override
  String get dealsSafetySummaryCopied =>
      'حفاظتی سفرُک خلاصہ بٲگرنہٕ خٲطرٕ کاپی کرنہٕ آو';

  @override
  String get dealsOfferAccepted => 'قبوٗل کرنہٕ آو';

  @override
  String get dealsOfferDeclined => 'رد کرنہٕ آو';

  @override
  String get dealsOfferWithdrawn => 'واپَس ہیوٗنہٕ آو';

  @override
  String get dealsOfferExpired => 'مُدت ختم';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours گَنٹہٕ $minutes مِنٹ منٛز ختم';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes مِنٹ منٛز ختم';
  }

  @override
  String get dealsScamBannerTitle =>
      'محفوٗظ روزِو — زانٛہہ تہِ پیشگی رقم مَہ دِیِو';

  @override
  String get dealsScamBannerBody =>
      'زانٛہہ تہِ UPI پیشگی مَہ سوزِو، پونٛسہٕ حٲصل کرنہٕ خٲطرٕ ادٲیِگی QR مَہ سکین کٔرِو، یا OTP کوڈ مَہ بٲگرو۔';

  @override
  String get dealsSpotPoliceAid => 'پُولیس مدد چوکی';

  @override
  String get dealsSpotMetro => 'میٹرو سٹیشن';

  @override
  String get dealsSpotMall => 'شاپنگ مال';

  @override
  String get dealsSpotTechparkGate => 'ٹیک پارک گیٹ';

  @override
  String get dealsSpotFuelStation => 'پیٹرول پمپ';

  @override
  String get dealsSpotPublicLandmark => 'عوٲمی نشان';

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
    return 'Sell-Ox حفاظتی سفرُک خلاصہ\n• چیٖز: $listingTitle\n• مُلاقات سۭتۍ: $counterpartyName\n• وَقتھ: $formattedIst\n• مقام: $location$spotTag\n• حالت: $status\nحفاظتی یاددہٲنی: عوٲمی/CCTV علاقَن منٛز مِلِو۔ زانٛہہ تہِ UPI پیشگی مَہ دِیِو یا OTP مَہ بٲگرو۔';
  }

  @override
  String get dealsTimelineInquiry => 'پُوچھ تاچھ';

  @override
  String get dealsTimelineNegotiating => 'باتھ چیت';

  @override
  String get dealsTimelineVisitScheduled => 'مُلاقات طے';

  @override
  String get dealsTimelineAgreed => 'رضامند';

  @override
  String get dealsTimelineCompleted => 'مُکمل';

  @override
  String get dealsChatOnly => 'صِرِف چیٹ';

  @override
  String get dealsMaskedCall => 'مخفی کال';

  @override
  String get dealsCallsDisabledSemantics => 'کال بند چھِ — صِرِف چیٹ موڈ';

  @override
  String get dealsMaskedCallSemantics => 'رازدٲری سان محفوظ مخفی کال کٔرِو';

  @override
  String get dealsSafetyWarningLabel => 'حفاظتی ہُشیٲری';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'سود ترقی مرحلہ: $stage';
  }

  @override
  String get dealsTimelineTitle => 'سودُک ٹائم لائن';

  @override
  String get dealsCancelled => 'منسوخ';

  @override
  String get dealsOfferDraft => 'مسودٕ پیشکش';

  @override
  String get dealsOfferYours => 'تُہنٛز پیشکش';

  @override
  String get dealsOfferReceived => 'حاصل شُدہ پیشکش';

  @override
  String get dealsOfferSend => 'پیشکش سوزِو';

  @override
  String get dealsOfferAccept => 'قبوٗل';

  @override
  String get dealsOfferCounter => 'جوابی پیشکش';

  @override
  String get dealsOfferDecline => 'رد';

  @override
  String get dealsOfferWithdraw => 'واپَس';

  @override
  String get dealsVisitConfirmed => 'تصدیق شُدہ';

  @override
  String get dealsVisitNoShow => 'حٲضر نہٕ';

  @override
  String get dealsVisitCompleted => 'مُکمل';

  @override
  String get dealsVisitRescheduled => 'دُبارٕ طے';

  @override
  String get dealsVisitProposed => 'تجویز شُدہ';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'منتخب SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'تصدیق پتہٕ صحیح پتہ ظٲہر گَژھِ';

  @override
  String get dealsPrivacyHidden =>
      'مُلاقات تصدیق گژھنَس تام صحیح پتہ چھُپاوِتھ چھُ';

  @override
  String get dealsVisitScheduleLabel => 'مُلاقاتُک پروگرام';

  @override
  String get dealsVisitScheduledTitle => 'طے شُدہ مُلاقات';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'وجہ: $reason';
  }

  @override
  String get dealsVisitConfirm => 'مُلاقات تصدیق کٔرِو';

  @override
  String get dealsVisitReschedule => 'دُبارٕ طے کٔرِو';

  @override
  String get dealsVisitAddToCalendar => 'کیلنڈرَس منٛز شٲمل کٔرِو (.ics)';

  @override
  String get dealsVisitShareSafety => 'حفاظتی سفر بٲگرو';

  @override
  String get exploreListView => 'فہرِست وِیو';

  @override
  String get exploreSearchThisArea => 'یِتھ علاقس منز ژھانڈِو';

  @override
  String get exploreMoreFilters => 'مزید';

  @override
  String get exploreAllSubCategories => 'سٲری';

  @override
  String get exploreMyLocation => 'میٛۆن جاے';

  @override
  String get exploreRadiusTitle => 'ژھانڈنُک فٲصلہٕ تہٕ علاقہٕ';

  @override
  String get exploreApplyRadius => 'لاگو کَرِو';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'سٲری ہِندوستان';

  @override
  String get exploreStateScopeLabel => 'رِیاست';

  @override
  String get exploreSelectStateHint => 'رِیاست ژٲرِو';

  @override
  String get exploreHideBannerTooltip => 'کھٹِو';

  @override
  String get exploreSearchAllIndia => 'پورٕ ہِندوستانس منز ژھانڈِو';

  @override
  String exploreWidenToKm(int km) {
    return '$km km تام بڑٲوِو';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'آف لائن — محفوظ علاقہٕ چھُ وُچھناوان';

  @override
  String get exploreEmptyTitle => 'ؤنۍ یِتھ علاقس منز کانہہ اِشتہار چھُنہٕ';

  @override
  String get exploreClearFilters => 'فلٹر صاف کَرِو';

  @override
  String exploreListingsInView(int count) {
    return '$count اِشتہار وُچھنس منز';
  }

  @override
  String get exploreExactPlotBoundary => 'ٹھیک پلاٹ حد';

  @override
  String get exploreApproximatePrivacyRing => 'تقریبی جاے';

  @override
  String get exploreRetry => 'بییہِ کۆشِش کَرِو';

  @override
  String get exploreErrorLoadingMap =>
      'نقشہٕ نٔتیجہٕ ہیکو نہٕ ؤنۍ اپڈیٹ کٔرِتھ';

  @override
  String get exploreTechnoparkFallbackHint => 'Technopark علاقہٕ چھُ وُچھناوان';

  @override
  String get explorePriceVerdictGood => 'رُت قیمَت';

  @override
  String get explorePriceVerdictFair => 'مُناسب قیمَت';

  @override
  String get explorePriceVerdictHigh => 'زیٛادٕ قیمَت';

  @override
  String get explorePriceVerdictUnknown => 'کانہہ اَندازٕ چھُنہٕ';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'پَنٕنہِ جاے پیٹھ مرکز کرنہٕ خٲطرٕ ڈِوایس لوکیشن (GPS) آن کَرِو۔';

  @override
  String get exploreGpsPermissionBlocked =>
      'تُہندِس نزدیٖک اِشتہار وُچھناونہٕ خٲطرٕ لوکیشن اِجازت دِیِو۔';

  @override
  String get exploreGpsAcquireFailed => 'ؤنۍ ہیک نہٕ GPS جاے لٔبِتھ۔';

  @override
  String get exploreSettings => 'سیٹِنگز';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'ؤنۍ تام ہیک نہٕ یِتھ جاے خٲطرٕ محفوٗظ مِلنُک جاے لٔبِتھ۔';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI سٟتۍ تُہنزِ جاے نزدیٖک محفوٗظ مِلنُک جاے ژھانڈان...';

  @override
  String get exploreLassoAreaApplied =>
      'ژھانڈنہٕ خٲطرٕ خاص پولیگن علاقہٕ لاگو گوٚو';

  @override
  String get exploreClusterFree => 'مُفت';

  @override
  String get exploreDistance => 'فٲصلہٕ';

  @override
  String get exploreHeatmap => 'ہیٹ میپ';

  @override
  String get exploreDrawArea => 'علاقہٕ بَنٲوِو';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI پُژھِو';

  @override
  String get exploreZoomToPlot => 'پلاٹس تام زوٗم کَرِو';

  @override
  String get exploreZoomToAd => 'اِشتہارَس تام زوٗم کَرِو';

  @override
  String get exploreZoomBack => 'واپس زوٗم کَرِو';

  @override
  String get exploreZoomInBannerTitle =>
      'یِتھ بٔڈِس علاقس منز چھِ واریاہ اِشتہار';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount منزٕ $shownCount اِشتہار چھِ وُچھناوان۔ سٲری اِشتہار صَحیٖح وُچھنہٕ خٲطرٕ زوٗم اِن کَرِو۔';
  }

  @override
  String get exploreDismiss => 'بند کَرِو';

  @override
  String get exploreZoomIn => 'زوٗم اِن';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'سٲری وُچھِو ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'قیمَت ہیٹ میپ';

  @override
  String get exploreHeatmapLow => 'کم';

  @override
  String get exploreHeatmapHigh => 'زیٛادٕ';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'رازداری خٲطرٕ $suppressedCount علاقہٕ کھٔٹِتھ (< $threshold مُقابلہٕ)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'صِرِف تِمَن خانن خٲطرٕ وُچھناوان یِمَن $threshold+ مُقابلہٕ چھِ';
  }

  @override
  String get exploreHeatmapHideOverlay => 'اوورلے کھٹِو';

  @override
  String get exploreHeatmapShowOverlay => 'اوورلے وُچھنٲوِو';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'علاقہٕ ژٲرُن گوٚو ($count نُقطہٕ)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'نقشَس پیٹھ علاقہٕ بَنٲوِو ($count نُقطہٕ)';
  }

  @override
  String get exploreLassoUndo => 'واپس';

  @override
  String get exploreLassoCloseShape => 'شکل بند کَرِو';

  @override
  String get exploreLassoClear => 'صاف کَرِو';

  @override
  String get exploreLassoSaveArea => 'یِہ علاقہٕ محفوظ کَرِو';

  @override
  String get exploreSafeMeetSpotSemantics => 'اکھ SafeMeetSpot ژٲرِو';

  @override
  String get exploreSafeMeetSpotHeader => 'تُہندِس نزدیٖک SafeMeetSpots';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV یا حِفاظتی عملہٕ سٟتۍ گاش دٔر عوامی جاے ژٲرِو۔';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'یِتھ فلٹرس سٟتۍ کانہہ SafeMeetSpot مِلاوان چھُنہٕ۔';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'بند (نقشہٕ علاقہٕ)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox منز تُلِمُت';

  @override
  String get listingNegotiable => 'مُول بھاو قابل';

  @override
  String get listingOpenToExchange => 'بدلاونہٕ خٲطرٕ تَیار';

  @override
  String get listingSoldBanner =>
      'یہِ چیٖز چھُ وِکِتھ گۆمُت۔ بۄنہٕ کَن وُچھِو اِتھی ہِشِہ لسٹِنٛگہٕ۔';

  @override
  String get listingReservedBanner =>
      'یہِ لسٹِنٛگ چھےٚ وَنِکینَس محفوٗظ کرنہٕ آمٕژ۔';

  @override
  String get listingUnavailableTitle => 'یہِ لسٹِنٛگ چھےٚ نہٕ وۄنۍ دستِیاب';

  @override
  String get listingBrowseNearby => 'نَزدیکھ وُچھِو';

  @override
  String get listingRetry => 'دوبارٕ کوٗشِش کٔرِو';

  @override
  String get listingApproxLocationCaption =>
      'انٛدازٕ جٲیِہ — وِکنَکِس ہٕنٛزِ حفاظت خٲطرٕ صٔحیٖح پَتہٕ چھُپاونہٕ آمُت';

  @override
  String get listingPlotBoundaryCaption => 'پلاٹٕچ حد بٔنٛدی';

  @override
  String get listingSpecificationsTitle => 'تفصیٖلات';

  @override
  String get listingDescriptionTitle => 'بیان';

  @override
  String get listingSimilarListingsTitle => 'اِتھی ہِشِہ لسٹِنٛگہٕ';

  @override
  String get listingSellerCardTitle => 'وِکنَوول';

  @override
  String get listingViewProfile => 'پروفائل وُچھِو';

  @override
  String get listingChatWithSeller => 'وِکنَوٲلِس سۭتۍ کتھ کٔرِو';

  @override
  String get listingSave => 'محفوٗظ کٔرِو';

  @override
  String get listingSaved => 'محفوٗظ شُدہ';

  @override
  String get listingReport => 'لسٹِنٛگ رِپورٹ کٔرِو';

  @override
  String get listingReportSubmitted => 'رِپورٹ دَرج گۆو۔ شُکرِیہ۔';

  @override
  String get listingCancel => 'منسوٗخ کٔرِو';

  @override
  String get listingSubmit => 'جمع کٔرِو';

  @override
  String get listingDetailsOptional => 'اضٲفی تفصیٖل (اختِیاری)';

  @override
  String get listingAreaConverterTitle => 'رقبہٕ تہٕ یونِٹ ریٹ';

  @override
  String get listingEmiEstimatorTitle => 'انٛدازٕ EMI کیلکولیٹَر';

  @override
  String get listingEmiMonthlyLabel => 'ماہوار EMI';

  @override
  String get listingDownPaymentLabel => 'ڈاوُن پیمینٹ';

  @override
  String get listingInterestRateLabel => 'سُودٕچ شرح';

  @override
  String get listingTenureLabel => 'مُدت';

  @override
  String get listingGadgetCalloutsTitle => 'اہَم خاصِیَتھ';

  @override
  String get listingBatteryHealth => 'بیٹری صِحَت';

  @override
  String get listingBillAvailable => 'اصلی بِل';

  @override
  String get listingBoxAvailable => 'اصلی ڈبہٕ';

  @override
  String get listingWarrantyLabel => 'وارَنٹی';

  @override
  String get listingPickupSizeLabel => 'تُلنُک سائِز';

  @override
  String get listingReasonScam => 'دھوکہٕ / فراڈ';

  @override
  String get listingReasonMisleading => 'غلط یا گُمراہ کُن تفصیٖل';

  @override
  String get listingReasonOffensive => 'ناشائستہ مواد';

  @override
  String get listingReasonOther => 'بیاکھ';

  @override
  String get listingAskQuestionTitle => 'عوٲمی سُوال پِرِژھِو';

  @override
  String get listingAskQuestionHint =>
      'مثلاً، کیا اصلی بِل یا سَروِس ہِسٹری چھےٚ دستِیاب؟';

  @override
  String get listingPostQuestion => 'سُوال پوسٹ کٔرِو';

  @override
  String get listingYou => 'تُہۍ';

  @override
  String get listingReasonProhibitedItem => 'ممنوعہ چیٖز';

  @override
  String get listingReasonWrongCategory => 'غلط زُمرہٕ';

  @override
  String get listingReasonDuplicate => 'ڈُوپلی کیٹ اِشتِہار';

  @override
  String get listingReasonAlreadySold => 'گوڈٕنِے وِکِتھ گۆمُت';

  @override
  String get listingReportSheetSubtitle =>
      'اکھ وجہ ژٲرِو۔ رِپورٹ کٔرِمٕتۍ اِشتہارات گژھَن تُہِنٛدِ فیڈہٕ پؠٹھہٕ فوراً چھُپنہٕ۔';

  @override
  String get listingReportSubmitError =>
      'وۄنۍ رِپورٹ جمع ہیوٚک نہٕ کرِتھ۔ مہربٲنی کٔرِتھ دوبارٕ کوٗشِش کٔرِو۔';

  @override
  String get listingReportSubmittedTitle => 'رِپورٹ دَرج گۆو';

  @override
  String get listingReportSubmittedHiddenBody =>
      'رِپورٹ دَرج گۆو — یہِ اِشتِہار آو تُہِنٛدِ فیڈہٕ پؠٹھہٕ چھُپاونہٕ۔';

  @override
  String get listingReportQuarantinedBody =>
      'یہِ اِشتِہار آو حفاظتی جائِزہٕ خٲطرٕ عارضی طور معطَل کرنہٕ۔';

  @override
  String get listingBlockSellerError => 'وۄنۍ وِکنَوول بلاک ہیوٚک نہٕ کرِتھ۔';

  @override
  String get listingBlockSeller => 'وِکنَوول بلاک کٔرِو';

  @override
  String get listingDone => 'مُکَمَّل';

  @override
  String get listingSellerBlockedSnackbar =>
      'وِکنَوول بلاک گۆو۔ تُہۍ وُچھِو نہٕ وۄنۍ تِہنٛدۍ اِشتہارات۔';

  @override
  String get listingFallbackBandExplanation =>
      'نَزدیکی اِتھی ہِشِہ لسٹِنٛگہٕ مُطابق انٛدازٕ۔';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'کُل قیمَتھ: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'کُل قیمَتھ: $qty خٲطرٕ $exactTotal';
  }

  @override
  String get listingAskAi => 'AI سۭتۍ پِرِژھِو';

  @override
  String listingSellerSoldCount(int count) {
    return '$count وِکِتھ';
  }

  @override
  String get listingPhoneVerified => 'فون تصدیق شُدہ';

  @override
  String get listingEmailVerified => 'ای میل تصدیق شُدہ';

  @override
  String get listingIdVerified => 'ID تصدیق شُدہ';

  @override
  String get listingVerifiedDealer => 'تصدیق شُدہ ڈیلَر';

  @override
  String get listingVerified => 'تصدیق شُدہ';

  @override
  String get listingFairPriceWhy => 'کِیازی؟';

  @override
  String get listingFairPriceWhyTitle =>
      'یہِ قیمَتھ کِتھ کٔنۍ چھُ انٛدازٕ لَگاونہٕ یِوان';

  @override
  String listingFairPriceComparables(int count) {
    return '$count مِشابہٕ';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km دٲیرِ';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'پٔتِم $days دۄہ';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'درمِیانی: $median';
  }

  @override
  String get listingGotIt => 'سمجھ آو';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'قیمَتھ تاریخ ($count)';
  }

  @override
  String get listingPriceEventListed => 'درج کٔرِمٕژ';

  @override
  String get listingPriceEventDropped => 'قیمَتھ کَم گٔیہِ';

  @override
  String get listingPriceEventRaised => 'قیمَتھ وُٹھِتھ گٔیہِ';

  @override
  String get listingPriceEventRelisted => 'دوبارٕ درج کٔرِمٕژ';

  @override
  String get listingPriceEventStatusUpdated => 'حالَت اَپڈیٹ گٔیہِ';

  @override
  String listingQaTitle(int count) {
    return 'عوٲمی سُوال جواب ($count)';
  }

  @override
  String get listingQaEmpty =>
      'وۄنۍ تام کانٛہہ سُوال چھُنہٕ۔ وِکنَوٲلِس اکھ عوٲمی سُوال پِرِژھِو۔';

  @override
  String get listingQaOwnerBadge => 'مالِک';

  @override
  String get listingQaAskButton => 'اکھ سُوال پِرِژھِو';

  @override
  String get listingInspectedBadge => 'جانٛچ شُدہ';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score چیک پوائنٹ پاس گٔیہِ';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'پارٹنَر: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'جانٛچ رِپورٹ وُچھِو';

  @override
  String get meHubTitle => 'بہٕ';

  @override
  String get meGuestTitle => 'Sell-Ox مَنٛز خوش آمدید';

  @override
  String get meGuestSubtitle =>
      'اشتِہار پوسٹ کرنہٕ، قٲمت کم گژھنُک خیال تھونہٕ، تہٕ محفوظ چیٹ کرنہٕ خٲطرٕ ساین اِن کٔرِو۔';

  @override
  String get meSignInCta => 'ساین اِن / کھاتہٕ بَنٲوِو';

  @override
  String get meEditProfile => 'ترمیم';

  @override
  String get meEditProfileTitle => 'پروفایل ترمیم کٔرِو';

  @override
  String get meDisplayNameLabel => 'ظٲہِر گژھن وول ناو';

  @override
  String get meSave => 'محفوظ کٔرِو';

  @override
  String get meCancel => 'منسوخ کٔرِو';

  @override
  String get meViewPublicProfile => 'خرید دارَن ہِندِ نظرِ وُچھِو';

  @override
  String get mePhoneVerified => 'فون';

  @override
  String get meEmailVerified => 'ای میل';

  @override
  String get meIdVerified => 'آئی ڈی تصدیق شُدہ';

  @override
  String get meProBadge => 'پرو';

  @override
  String get meVerifyPhoneNudge =>
      'اشتِہار شائع کرنہٕ خٲطرٕ موبایل نمبر تصدیق کٔرِو';

  @override
  String get meStatActive => 'فَعال';

  @override
  String get meStatSold => 'فروخت';

  @override
  String get meStatRating => 'ریٹِنگ';

  @override
  String get meStatAvgReply => 'اوسط جواب';

  @override
  String get meStatViews => 'ویوٗز';

  @override
  String get meStatChats => 'چیٹ';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit مَنٛز $used فَعال اشتِہار اِستعمال';
  }

  @override
  String get meQuotaFull =>
      'فَعال اشتِہارَن ہٕنٛز حَد پٲر — کانٛہہ چیز فروخت کٔرِو یا اپ گریڈ کٔرِو';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP آن لاین · $pats PATs · اَز $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude یا Gemini جوڑنہٕ خٲطرٕ ٹیپ کٔرِو';

  @override
  String mePendingActions(int count) {
    return '$count منظوٗری خٲطرٕ بٲقی';
  }

  @override
  String get meTileListings => 'میٲنؠ اشتِہار';

  @override
  String get meTileReferrals => 'حوالہٕ دِیِو تہٕ مُفت بوسٹ';

  @override
  String get meTileSaved => 'محفوظ شُدہ';

  @override
  String get meTileAlerts => 'اطلاعات';

  @override
  String get meTileAi => 'پنُن AI جوڑِو';

  @override
  String get meTileVerification => 'تصدیق';

  @override
  String get meTileNotifications => 'نوٹِفِکیشنہٕ';

  @override
  String get meTileSettings => 'سیٹِنگہٕ';

  @override
  String get meTileAssistant => 'AI مُعاون';

  @override
  String get meTileAgentApprovals => 'ایجنٹ عمل منظوٗریاں';

  @override
  String get meReferralBannerTitle =>
      'حوالہٕ دِیِو تہٕ مُفت اشتِہار بوسٹ کھوٗلِو';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'ماہانہ حَد: $monthlyLimit اشتِہار (+5 پرٛؠتھ دوستس) · $boostCredits مُفت 5-دوہ بوسٹ';
  }

  @override
  String get meMyListingsTitle => 'میٲنؠ اشتِہار';

  @override
  String get meNewListing => 'نٔو اشتِہار';

  @override
  String get meRetry => 'دوبارہ کوشِش';

  @override
  String get meLoadError => 'اشتِہار لوڈ نہٕ گٔیہِ';

  @override
  String get meActionFailed =>
      'عمل ناکام گوو۔ مہربٲنی کٔرِتھ دوبارہ کوشِش کٔرِو۔';

  @override
  String get meStatusActive => 'فَعال';

  @override
  String get meStatusDraft => 'مسودہٕ';

  @override
  String get meStatusPendingReview => 'جایزہٕ بٲقی';

  @override
  String get meStatusPaused => 'روکِتھ';

  @override
  String get meStatusReserved => 'محفوظ';

  @override
  String get meStatusSold => 'فروخت شُدہ';

  @override
  String get meStatusExpired => 'مدت ختم';

  @override
  String get meStatusRemoved => 'ہٹٲوِتھ';

  @override
  String get meStatusRejected => 'مُسترد';

  @override
  String get meStatusUnknown => 'نامعلوٗم';

  @override
  String get meEmptyActive => 'ونہِ تہِ کانٛہہ فَعال اشتِہار چھُنہٕ';

  @override
  String get meEmptyDraft => 'کانٛہہ مسودہٕ محفوظ چھُنہٕ';

  @override
  String get meEmptyPendingReview => 'جایزَس تحت کیٚنٛہہ چھُنہٕ';

  @override
  String get meEmptyPaused => 'کانٛہہ روکِتھ اشتِہار چھُنہٕ';

  @override
  String get meEmptyReserved => 'کانٛہہ محفوظ اشتِہار چھُنہٕ';

  @override
  String get meEmptySold =>
      'تُہۍ یِم چیز فروخت نشان زد کٔرِو سُہ یِیَن ییٚتہِ نظر';

  @override
  String get meEmptyExpired => 'کانٛہہ مدت ختم اشتِہار چھُنہٕ';

  @override
  String get meEmptyDefault => 'کانٛہہ اشتِہار نہٕ میوٗل';

  @override
  String meExpiresInDays(int days) {
    return '$days دۄہَن مَنٛز ختم';
  }

  @override
  String get meActionEdit => 'ترمیم';

  @override
  String get meActionPublish => 'شائع کٔرِو';

  @override
  String get meActionPause => 'روکِو';

  @override
  String get meActionResume => 'بَحال کٔرِو';

  @override
  String get meActionReserve => 'محفوظ کٔرِو';

  @override
  String get meActionMarkSold => 'فروخت نشان کٔرِو';

  @override
  String get meActionRenew => 'نٔو کٔرِو';

  @override
  String get meActionRelist => 'دوبارہ شائع';

  @override
  String get meActionReleaseReservation => 'بُکِنگ خٲلی کٔرِو';

  @override
  String get meActionDuplicate => 'نقل بَنٲوِو';

  @override
  String get meActionDelete => 'مِٹٲوِو';

  @override
  String get meActionBoost => 'بوسٹ';

  @override
  String get meMarkSoldTitle => 'اشتِہار فروخت نشان زد کٔرِو';

  @override
  String get meSoldOutsideOption => 'Sell-Ox نیٚبَر فروخت';

  @override
  String get meSoldPriceLabel => 'فروخت قٲمت (₹، اختیٲری)';

  @override
  String get meConfirmMarkSold => 'فروخت تصدیق کٔرِو';

  @override
  String get meDeleteTitle => 'یِہ اشتِہار مِٹٲوِو؟';

  @override
  String get meDeleteMessage =>
      'یِہ اشتِہار یِیہِ تلاش تہٕ نقشہٕ پؠٹھہٕ ہٹاونہٕ۔';

  @override
  String get meBatchDraftsButton => 'بیچ مسودے';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title خٲطرٕ $days-دوہ مُفت حوالہٕ بوسٹ شُروٗع گوو!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'ادایِگی والہٕ بوسٹ جلد یِیہِ — مُفت بوسٹ کھوٗلنہٕ خٲطرٕ دوستَن دعوت دِیِو۔';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count ڈیلر مسودے بنٲومٕتؠ';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'حوالہٕ کوڈ $code کاپی گوو!';
  }

  @override
  String get meReferralCodeInvalid =>
      'صحیح حوالہٕ کوڈ درج کٔرِو (مثلاً SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'حوالہٕ کوڈ کامیٲبی سان لاگو گوو!';

  @override
  String get meReferralCodeApplyError => 'حوالہٕ کوڈ لاگو نہٕ گوو۔';

  @override
  String get meReferralLoadError => 'حوالہٕ انعام لوڈ نہٕ گٔیہِ';

  @override
  String get meReferralMilestonesTitle => '3-مرحلَن ہٕنٛدؠ انعامی ہدف';

  @override
  String get meReferralRecentTitle => 'حٲلِیہ حوالہٕ';

  @override
  String get meReferralHeroTitle => 'دوستَن دعوت دِیِو تہٕ مُفت بوسٹ کھوٗلِو';

  @override
  String get meReferralHeroSubtitle =>
      'ییلہِ تُہٕندؠ دوست Sell-Ox مَنٛز شٲمِل گٔژھِتھ پنُن فون تصدیق کرَن، تُہۍ مِلَن پرٛؠتھ دوستس +5 اشتِہار/ریٚتھ (255 تام) تہٕ پرٛؠتھ ترٛیِمس دوستس 3 مُفت 5-دوہ بوسٹ!';

  @override
  String get meReferralYourCodeLabel => 'تُہُنٛد حوالہٕ کوڈ';

  @override
  String get meReferralCopyCode => 'کوڈ کاپی کٔرِو';

  @override
  String get meReferralShareInviteLink => 'دعوتی لِنک شیئر کٔرِو';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp ذٔریعہٕ شیئر کٔرِو';

  @override
  String get meReferralLiveRewardsTitle => 'تُہٕندؠ لایِو انعام';

  @override
  String get meReferralMonthlyAdLimitLabel => 'ماہانہ اشتِہار حَد';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / ریٚتھ';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '+$bonus/ریٚتھ بونس $expiry تام فَعال';
  }

  @override
  String get meReferralBaseLimitSubtitle =>
      '5 اشتِہار / ریٚتھ + پرٛؠتھ دوستس 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'مُفت $days-دوہ بوسٹ کریڈٹ';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count دستِیاب';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return '$total مَنٛز کھوٗلمٕتؠ';
  }

  @override
  String get meReferralVerifiedLabel => 'تصدیق شُدہ حوالہٕ';

  @override
  String meReferralJoinedCount(int count) {
    return '$count شٲمِل گٔیہِ';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count فون تصدیق خٲطرٕ بٲقی';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'فون تصدیق شُدہ دوست';

  @override
  String get meReferralClaimTitle => 'دوستُن حوالہٕ کوڈ لاگو کٔرِو';

  @override
  String get meReferralClaimSubtitle =>
      'پننِس دوستَن ہُنٛد دِنہٕ آمُت SX-XXXXXX دعوتی کوڈ درج کٔرِو۔';

  @override
  String get meReferralCodeFieldLabel => 'حوالہٕ کوڈ';

  @override
  String get meReferralApplyCode => 'کوڈ لاگو کٔرِو';

  @override
  String meReferralReferredWith(String code) {
    return 'کوڈ سٟتؠ حوالہٕ: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'کھوٗلمُت ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'جٲری ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'بَنٛد';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'مرحلہٕ $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry تام فَعال';
  }

  @override
  String get meReferralStatusVerified => 'تصدیق شُدہ';

  @override
  String get meReferralStatusPendingPhone => 'فون بٲقی';

  @override
  String get meBoostPlan3d => '3-دوہ بوسٹ';

  @override
  String get meBoostPlan7d => '7-دوہ بوسٹ';

  @override
  String get meBoostPlanTop7d => 'اوّل مقام (7 دۄہ)';

  @override
  String get meComingSoon => 'جلد یِیہِ';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'پروموٹ کٔرِتھ اشتِہار پرٛؠتھ صفحَس پؠٹھ <= $maxPerPage تام محدود چھِ۔';
  }

  @override
  String get mePromoted => 'پروموٹ شُدہ';

  @override
  String get meBoostListing => 'اشتِہار بوسٹ کٔرِو';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'ادایِگی والا بوسٹ چیک آوٹ · جلد یِیہِ';

  @override
  String mePriceDropTitle(String amount) {
    return 'زیٛادٕ خرید دارَن تام واتنہٕ خٲطرٕ قٲمت $amount کم کٔرِو';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'تجویز: $suggested • $watchers نظر تھون والؠن اِطلاع یِیہِ دِنہٕ۔';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'تجویز شُدہ قٲمت: $suggested';
  }

  @override
  String get mePriceDropApply => 'قٲمت کم کٔرِو';

  @override
  String get mePriceDropDismiss => 'ہٹٲوِو';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-دوہ مُفت حوالہٕ بوسٹ';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'دوستَن حوالہٕ دِتھ 5 مُفت 5-دوہ اشتِہار بوسٹ کھوٗلِو!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'مُفت · 1 بوسٹ کریڈٹ استعمال · $available بٲقی';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'تُہٕنٛدِس اشتِہارَس مِلہِ $days پوٗرٕ دۄہَن خٲطرٕ سونُہ پروموٹ بیج تہٕ براوز تہٕ تلاش مَنٛز اوّل مقام۔';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-دوہ مُفت بوسٹ شُروٗع کٔرِو';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'مقٲمی اوّل مقام سٟتؠ 5 مُفت 5-دوہ پروموٹ بوسٹ کھوٗلنہٕ خٲطرٕ 3 تصدیق شُدہ دوستَن حوالہٕ دِیِو۔';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 دوست حوالہٕ دِتؠ';
  }

  @override
  String get meReferralBoostShareNow => 'وۄنؠ دعوتی لِنک شیئر کٔرِو';

  @override
  String get meReferralBoostViewMilestones => 'حوالہٕ ہدف وُچھِو';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'ادایِگی والہٕ بوسٹ پلان (3-دوہ / 7-دوہ / اوّل مقام)';

  @override
  String get meBatchQueueSemantics => 'ڈیلر بیچ مسودہٕ جایزہٕ قطار';

  @override
  String get meBatchQueueTitle => 'بیچ مسودہٕ قطار';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'بیچ اِمپورٹ پرٛؠتھ جمع کرنَس پؠٹھ <= $max مسودَن تام محدود چھُ ($total لوڈ گٔیہِ)۔ جٲری تھونہٕ خٲطرٕ $excess ہٹٲوِو۔';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count مُنتخب';
  }

  @override
  String get meBatchQueueClearSelection => 'اِنتخاب صاف کٔرِو';

  @override
  String get meBatchQueueSelectAll => 'سٲری صحیح مُنتخب کٔرِو';

  @override
  String meBatchQueueMore(int count) {
    return 'قطارَس مَنٛز +$count مزید مسودے';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count مسودے بَنٲوِو';
  }

  @override
  String get meFunnelWindow7d => '7 دۄہ';

  @override
  String get meFunnelWindow30d => '30 دۄہ';

  @override
  String get meFunnelWindow90d => '90 دۄہ';

  @override
  String get meFunnelStageViews => 'ویوٗز';

  @override
  String get meFunnelStageSaves => 'محفوظ';

  @override
  String get meFunnelStageChats => 'چیٹ';

  @override
  String get meFunnelStageOffers => 'پیشکشہٕ';

  @override
  String get meFunnelStageDeals => 'سودے';

  @override
  String get meFunnelSemantics => 'وِکن وٲلِس فنل تَجزِیہٕ';

  @override
  String get meFunnelTitle => 'وِکن وٲلِس فنل';

  @override
  String get notifTitle => 'اطلاعات';

  @override
  String get notifMarkAllRead => 'سٲری پٔرِتھ نشان';

  @override
  String get notifFilterAll => 'سٲری';

  @override
  String get notifFilterUnread => 'صِرِف نہ پٔرِتھ';

  @override
  String get notifEmptyTitle => 'تُہۍ چھِو سٲری اپڈیٹ وُچھِتھ!';

  @override
  String get notifEmptySubtitle =>
      'محفوظ تلاشَن، پیشکشَن، تہٕ چیٹَن ہِنٛد الرٹ یِہَن ییتہِ۔';

  @override
  String get notifLoadError => 'اطلاعات ریفریش گَژھَن مَنٛز مسئلہ';

  @override
  String get notifMarkAllError => 'اطلاعات پٔرِتھ نشان کَرنَس مَنٛز مسئلہ';

  @override
  String get notifRetry => 'دُبارٕ کوشِش';

  @override
  String get notifActionOpenChat => 'چیٹ کھوٗلِو';

  @override
  String get notifActionViewOffer => 'پیشکش وُچھِو';

  @override
  String get notifActionViewVisit => 'ملاقات وُچھِو';

  @override
  String get notifActionReviewAction => 'کارروٲیی وُچھِو';

  @override
  String get notifActionViewListing => 'لسٹنگ وُچھِو';

  @override
  String get notifActionViewAlerts => 'الرٹ وُچھِو';

  @override
  String get notifActionViewReview => 'جائزٕ وُچھِو';

  @override
  String get notifActionSecuritySettings => 'حفاظتی سیٹنگ';

  @override
  String get notifActionViewDetails => 'تفصیل وُچھِو';

  @override
  String savedTitle(int count) {
    return 'محفوظ ($count)';
  }

  @override
  String get savedCompareToggle => 'مقابلہ';

  @override
  String get savedAlertsTooltip => 'الرٹ';

  @override
  String get savedToggleLayoutTooltip => 'لے آؤٹ بدلیٚیو';

  @override
  String get savedCompareBanner =>
      'دُویو تام 4 لسٹنگ اؠک ساتھی مقابلہ کَرَن خٲطرٕ ژٲریو';

  @override
  String savedCompareCta(int count) {
    return 'مقابلہ ($count)';
  }

  @override
  String get savedCompareMaxToast =>
      'زیادٕ پٔت زیادٕ 4 لسٹنگ چھُ مقابلہ کَرِتھ ہٮ۪کَن';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return '-$formattedDrop محفوظ کَرنہٕ پؠٹھ (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'پٔتم قیمت $formatted';
  }

  @override
  String get savedStatusSold => 'فروخت شُد';

  @override
  String get savedStatusExpired => 'مُدت ختٕم';

  @override
  String get savedStatusRemoved => 'ہٹٲوُن آمُت';

  @override
  String get savedFindSimilar => 'ہوٕیو لبِو';

  @override
  String get savedRemove => 'ہٹٲوِو';

  @override
  String get savedRemovedToast => 'محفوظ منٛز ہٹٲوُن آمُت';

  @override
  String get savedUndo => 'واپس';

  @override
  String get savedUnwatchError => 'محفوظ چیز اپڈیٹ کَرَن مَنٛز مسئلہ';

  @override
  String get savedEmptyTitle => 'تٔہٕنز کُنہِ محفوظ چیز چھُنہٕ';

  @override
  String get savedEmptySubtitle =>
      'قیمت کم گَژھنَس پؠٹھ نظر تھٲونہٕ خٲطرٕ کُنہِ تہِ لسٹنگَس پؠٹھ دِل دبٲوِو۔';

  @override
  String get savedExploreNearby => 'نزدیٖک لبِو';

  @override
  String get savedLoadError => 'محفوظ چیز لوڈ گَژھَن مَنٛز مسئلہ';

  @override
  String get savedRetry => 'دُبارٕ کوشِش';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'قیمت $amount ($pct%) کم گٔے، $original پؠٹھ';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'مخصوص علاقہ ($count نُقطہ)';
  }

  @override
  String get savedCustomArea => 'مخصوص علاقہ';

  @override
  String get searchHint => 'کوشش کرِو \"بنگلورُس منٛز 45k کَم iPhone 14\"';

  @override
  String get searchRecentSearches => 'حالیہ تلاش';

  @override
  String get searchClearAll => 'سٲری صاف کرِو';

  @override
  String get searchNearbyLocalities => 'نزدیکی علاقہٕ';

  @override
  String get searchTryExamples => 'Manglish تہٕ Malayalam کٔرِو کوشش';

  @override
  String get searchViewOnMap => 'نقشَس پؠٹھ وُچھِو';

  @override
  String get searchOpenInBrowse => 'براؤزَس منٛز کھۆلِو';

  @override
  String get searchParsedFiltersLabel => 'پَرس کَرِمٕتؠ فلٹر';

  @override
  String get searchParseFallbackNotice =>
      'سمارٹ پَرس دستیاب چھُنہٕ — لفظ مِلنہٕ وٲلؠ نتیجہٕ چھِ ہٲونہٕ یِوان';

  @override
  String get searchEditPriceTitle => 'زیادٕ کھۆتہٕ زیادٕ قیمَت بدلٲوِو';

  @override
  String get searchApply => 'لاگُو کرِو';

  @override
  String get searchRemoveLimit => 'حد ہٹٲوِو';

  @override
  String get searchCancel => 'منسوخ';

  @override
  String get searchNoResultsTitle => 'کُنہِ مِلنہٕ وٲل لسٹنگ مِلیٚہ نہٕ';

  @override
  String get searchNoResultsSubtitle =>
      'کُنہِ فلٹر چِپ ہٹاوان یا پنٕنؠ تلاش لفظ وسیع کران کوشش کرِو۔';

  @override
  String get searchErrorLoading => 'تلاش نتیجہٕ لوڈ گۆو نہٕ';

  @override
  String get searchRetry => 'دوبارٕ کوشش کرِو';

  @override
  String searchResultsCount(int count) {
    return '$count نتیجہٕ';
  }

  @override
  String get searchAreaSuggestion1 => 'بنگلورو';

  @override
  String get searchAreaSuggestion2 => 'ممبئی';

  @override
  String get searchAreaSuggestion3 => 'دہلی NCR';

  @override
  String get searchAreaSuggestion4 => 'حیدرآباد';

  @override
  String get searchAreaSuggestion5 => 'کوچی';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'آواز تلاش ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'کی بورڈ مائیک سۭتؠ ونِو یا کُنہِ تیز جملَس پؠٹھ ٹَیپ کرِو...';

  @override
  String get searchVoiceSample1 => 'بنگلورُس منٛز 60k کَم Activa';

  @override
  String get searchVoiceSample2 => 'ممبئی 45k کَم iPhone 14';

  @override
  String get searchVoiceSample3 => 'کوچی منٛز 2 BHK کرایَس پؠٹھ';

  @override
  String get searchActionLabel => 'ژھانٛڈِو';

  @override
  String get searchPhotoSearchChip => 'فوٹو تلاش';

  @override
  String get searchVisualAppBarTitle => 'بصری تصویر تلاش';

  @override
  String get searchVisualOfflineBanner =>
      'تصویر تلاش سروس دستیاب چھُنہٕ — آن لائن آسنَس پؠٹھ دوبارٕ کوشش کرِو۔';

  @override
  String get searchVisualTakePhoto => 'فوٹو تُلِو';

  @override
  String get searchVisualFromGallery => 'گیلری منٛز';

  @override
  String get searchVisualTrySamples => 'نمونہٕ بصری تلاشَن کٔرِو کوشش';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'بصری مِلنہٕ ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% مِلنہٕ';
  }

  @override
  String get searchVisualEmptyTitle =>
      'نزدیک کُنہِ مِلنہٕ وٲل لسٹنگ مِلیٚہ نہٕ';

  @override
  String get searchVisualEmptySubtitle =>
      'دۆیِم رُخ کوشش کرِو یا نزدیک سٲری زمرٕ وُچھِو۔';

  @override
  String get searchVisualBrowseNearby => 'نزدیک وُچھِو';

  @override
  String get searchPhotoCardTitle => 'فوٹو سۭتؠ ژھانٛڈِو';

  @override
  String get searchPhotoIdleSubtitle =>
      'نزدیک یکساں چیز ژھانٛڈنہٕ خٲطرٕ فوٹو ژٲرِو';

  @override
  String get searchPhotoPickingSubtitle => 'فوٹو پکر کھُلان چھُ...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'تصویرٕچ جانچ گژھان چھےٚ...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'مِلنہٕ وول زمرٕ: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'فوٹو مِلنہٕ خٲطرٕ تیار چھُ';

  @override
  String get searchPhotoErrorSubtitle =>
      'فوٹوٕچ جانچ گٔیہِ نہٕ۔ مہربٲنی کٔرِتھ دوبارٕ کوشش کرِو۔';

  @override
  String get searchPhotoClearTooltip => 'فوٹو صاف کرِو';

  @override
  String get searchPhotoChooseButton => 'فوٹو ژٲرِو';

  @override
  String get searchVoiceListening => 'بۆزان چھُ...';

  @override
  String get searchVoiceSwitchLanguage => 'آواز زبان بدلٲوِو';

  @override
  String get sellTitle => 'چیٖز کٕنِو';

  @override
  String sellEditTitle(String code) {
    return '$code کٔرِو اؠڈِٹ';
  }

  @override
  String get sellStepPhotos => 'تصویٖر';

  @override
  String get sellStepSpecs => 'تفصیٖلات';

  @override
  String get sellStepLocation => 'مقام';

  @override
  String get sellStepPrice => 'قٟمَت';

  @override
  String get sellStepReview => 'جائزٕ';

  @override
  String get sellPhoneGateTitle => 'گۄڈٕ کٔرِو پنُن فون تصدیٖق';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox محفوظ تھاوَنہٕ خٲطرٕ، لِسٹنگ بناوَنہٕ برونٛہہ چھُ فون OTP تصدیٖق ضٔروٗری۔';

  @override
  String get sellVerifyNow => 'وۄنؠ کٔرِو فون تصدیٖق';

  @override
  String get sellPickModeTitle => 'قٕسٕم موڈ ژٲرِو';

  @override
  String get sellPickCategoryTitle => 'قٕسٕم ژٲرِو';

  @override
  String get sellAddFromCamera => 'کیمرا';

  @override
  String get sellAddFromGallery => 'گیلری';

  @override
  String get sellCoverBadge => 'کَور';

  @override
  String get sellInAppBadge => 'ایپَس منٛز';

  @override
  String get sellProcessingBadge => 'کاروٲیی جٲری...';

  @override
  String get sellFailedBadge => 'ناکام';

  @override
  String get sellWaitingForCategory => 'قٕسٕم ژارَنہٕ پَتہٕ گَژھہِ اپلوڈ';

  @override
  String get sellWaitingToUpload => 'اپلوڈُک انتظار';

  @override
  String get sellRetryUpload => 'بیٚیہِ کٔرِو اپلوڈ';

  @override
  String get sellPhotosInProgress =>
      'تُہٕنٛزٕ تصویٖر چھِ وُنہِ تیار گَژھان۔ ییلہِ تیار گَژھن، تُہؠ ہؠکِو شایَع کٔرِتھ۔';

  @override
  String get sellPhotoHint =>
      'کم از کم 1 تصویٖر شٲمِل کٔرِو (زیادٕ کھوتہٕ زیادٕ 15)۔ کَور تصویٖر بَدلاوَنہٕ خٲطرٕ ٹائل کھؠنچِو۔';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'چَلَن وٲلِس لِسٹنگٕچ ٲخری تصویٖر ہؠکِو نہٕ ہَٹٲوِتھ۔';

  @override
  String get sellListingTypeLabel => 'لِسٹنگُک قٕسٕم';

  @override
  String get sellTypeSale => 'کٕنُن';

  @override
  String get sellTypeRent => 'کِرایہِ';

  @override
  String get sellTypeGiveaway => 'مُفُت';

  @override
  String get sellConditionLabel => 'حالت';

  @override
  String get sellTitleLabel => 'عُنوان *';

  @override
  String get sellTitleHint => 'مثلاً Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'تفصیٖل';

  @override
  String get sellDescriptionHint =>
      'خاص تفصیٖل، عُمُر تہٕ کانٛہہ خَرٲبی شٲمِل کٔرِو۔';

  @override
  String get sellLocalitySearchHint => 'سٲرِس ہندوستانَس منٛز عِلاقہٕ ژھاڑِو';

  @override
  String get sellUseGps => 'GPS استعمال کٔرِو';

  @override
  String get sellOutsideServiceArea =>
      'مہرَبٲنی کٔرِتھ ہندوستانَس منٛز درست مقام ژٲرِو۔ تُہؠ ہؠکِو وُنہِ تہِ ڈرافٹَس منٛز محفوظ کٔرِتھ۔';

  @override
  String get sellPrivacyLabel => 'مقامٕچ رازداری';

  @override
  String get sellPrecisionApproximate => 'تَقریٖباً (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'تَجویٖز کَرُن۔ اصلی پِن 250–600m دُور تھٲوِتھ چھُ پلاٹٕچ حد چُھپاوان۔';

  @override
  String get sellPrecisionExact => 'درست مقام';

  @override
  String get sellPrecisionExactWarning =>
      'خَبَردار: تُہُنٛد اصلی پِن تہٕ پلاٹٕچ حد یِیہِ عوامَس نظر۔';

  @override
  String get sellBoundaryTitle => 'پلاٹ حد بناوَن وول';

  @override
  String get sellBoundaryHint =>
      'پلاٹٕچ حد بناوَنہٕ خٲطرٕ نقشَس پؠٹھ کُنَن پؠٹھ ٹیپ کٔرِو (کم از کم 3 کُن)۔';

  @override
  String get sellBoundarySelfIntersectError =>
      'حدٕچ لَکیٖرٕ ہؠکَن نہٕ اَکھ اَکِس کَٹِتھ۔';

  @override
  String get sellBoundaryApproxWarning =>
      'پلاٹٕچ حد چھِ عوامہٕ نش چُھپٲوِتھ آسان یوٚتام مقام درست نہٕ تھاوُن یِیہِ۔';

  @override
  String get sellUndo => 'واپَس';

  @override
  String get sellClear => 'صاف';

  @override
  String get sellApplyArea => 'عِلاقہٕ لِسٹنگَس لاگو کٔرِو';

  @override
  String get sellPriceLabel => 'قٟمَت (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'چیٖزٕچ قٟمَت (₹ INR)';

  @override
  String get sellItemPriceHelper => 'چیٖزٕچ پوٗرٕ قٟمَت';

  @override
  String get sellMonthlyRentLabel => 'ماہانَہ کِرایہِ (₹ / ریتھ)';

  @override
  String get sellTotalPlotPriceLabel => 'کُل پلاٹ قٟمَت (₹)';

  @override
  String get sellTotalLotPriceLabel => 'کُل لاٹ قٟمَت (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'کُل جائیداد قٟمَت (₹)';

  @override
  String get sellTotalPriceSegment => 'کُل قٟمَت';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'قٟمَت فی $unitTitle (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'پلاٹُک رَقبہٕ';

  @override
  String get sellLotQuantityInlineLabel => 'لاٹٕچ تعداد';

  @override
  String get sellUnitInlineLabel => 'یوٗنِٹ';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'بنٲوِتھ پلاٹ رَقبہٕ استعمال کٔرِو ($centsText cent)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'کُل لِسٹنگ قٟمَت حساب کَرَنہٕ خٲطرٕ ہؠورِ $unitPlural منٛز پلاٹُک رَقبہٕ دَرج کٔرِو۔';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'کُل لِسٹنگ قٟمَت حساب کَرَنہٕ خٲطرٕ ہؠورِ لاٹٕچ تعداد (2+) دَرج کٔرِو۔';

  @override
  String get sellPerUnitRateHeading => 'فی یوٗنِٹ نرخ';

  @override
  String get sellTotalListingPriceHeading => 'کُل قٟمَت';

  @override
  String get sellFreeGiveawayNote =>
      'مُفُت لِسٹنگ چھِ ₹0 (مُفُت) پؠٹھ لاک آستان۔';

  @override
  String get sellMissingZeroWarning =>
      'یہِ قٟمَت چھُ یِتھین باقٕے لِسٹنگن کھوتہٕ واریاہ کم باسان۔ کیا تُہؠ رۄو اَکھ صفر؟';

  @override
  String get sellNegotiableLabel => 'قٟمَت منٛز گُنجایش';

  @override
  String get sellExchangeLabel => 'بَدلَنہٕ خٲطرٕ تیار';

  @override
  String get sellReviewTitle => 'شایَع کَرَنہٕ خٲطرٕ تیار؟';

  @override
  String get sellCheckPhotos => 'کم از کم 1 تیار تصویٖر';

  @override
  String get sellCheckCategory => 'قٕسٕم ژٲرِتھ';

  @override
  String get sellCheckTitle => 'عُنوان (5+ حَرُف)';

  @override
  String get sellCheckPrice => 'درست پوٗرٕ INR قٟمَت';

  @override
  String get sellCheckArea => 'درست مقام پِن';

  @override
  String get sellCheckBoundary => 'درست حد پولیگان';

  @override
  String get sellOfflineSavedHint =>
      'ڈرافٹ مقامی طور محفوظ گۆو — آن لائن گَژھنہٕ پَتہٕ گَژھہِ سِنٛک۔';

  @override
  String get sellConnectToPublish =>
      'شایَع کَرَنہٕ خٲطرٕ اِنٹَرنیٹَس سۭتؠ جُڑِو';

  @override
  String get sellBack => 'واپَس';

  @override
  String get sellNext => 'برونٛہہ';

  @override
  String get sellSaveDraft => 'ڈرافٹ محفوظ کٔرِو';

  @override
  String get sellPublish => 'لِسٹنگ شایَع کٔرِو';

  @override
  String get sellSaveChanges => 'تَبدیٖلی محفوظ کٔرِو';

  @override
  String get sellDiscardDraft => 'ڈرافٹ ہَٹٲوِو';

  @override
  String get sellSaveAndExit => 'محفوظ کٔرِو تہٕ نیبر نیرِو';

  @override
  String get sellExitConfirmTitle => 'نیرَنہٕ برونٛہہ ڈرافٹ محفوظ کٔرِو؟';

  @override
  String get sellPublishedTitle => 'لِسٹنگ چھُ لائیو!';

  @override
  String get sellPendingReviewTitle =>
      'لِسٹنگ چھُ جائزہٕ خٲطرٕ جمع کَرنہٕ آمُت';

  @override
  String get sellDone => 'مُکَمَل';

  @override
  String get sellVideoErrAlreadyAttached =>
      'ہر لِسٹنگَس سۭتؠ ہؠکِو صرف 1 چھوٹ ویڈیو شٲمِل کٔرِتھ۔';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'غیر معاون فارمیٹ۔ MP4، MOV، یا WebM استعمال کٔرِو۔';

  @override
  String get sellVideoErrUnsupportedMime =>
      'غیر معاون MIME قٕسٕم۔ MP4، MOV، یا WebM استعمال کٔرِو۔';

  @override
  String get sellVideoErrInvalidDuration =>
      'ویڈیوُک وَقٕت 0 سیکنڈ کھوتہٕ زیادٕ گَژھِ آسُن۔';

  @override
  String get sellVideoErrTooLong =>
      'ویڈیو گَژھِ 30 سیکنڈ یا تَتھ کھوتہٕ کم آسُن۔ زیوٗٹھ ویڈیو خٲطرٕ YouTube لنک پیسٹ کٔرِو۔';

  @override
  String get sellVideoErrInvalidSize => 'ویڈیو فائل چھِ خٲلی باسان۔';

  @override
  String get sellVideoErrRawTooLarge =>
      'اصلی ویڈیو گَژھِ 200 MB یا لۄکُٹ آسُن۔ بٔڑِ ویڈیو خٲطرٕ YouTube لنک استعمال کٔرِو۔';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'کمپریس کۆرمُت ویڈیو چھُ وُنہِ تہِ 50 MB کھوتہٕ زیادٕ۔ مہرَبٲنی کٔرِتھ یہِ کَٹِو یا YouTube لنک استعمال کٔرِو۔';

  @override
  String get sellVideoErrPickerUnavailable =>
      'یَتھ ڈیوائسَس پؠٹھ چھُ نہٕ ویڈیو پِکَر دستیاب۔';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'بۆوزان چھُ... رُکاوَنہٕ خٲطرٕ ٹیپ کٔرِو';

  @override
  String get sellVoiceDictate => 'آوازٕ سۭتؠ تفصیٖل لِکھِو';

  @override
  String get sellHintNoPhotosTitle => 'کم از کم 1 تصویٖر شٲمِل کٔرِو';

  @override
  String get sellHintNoPhotosBody =>
      'شایَع کَرَنہٕ برونٛہہ چھِ لِسٹنگَس اَکھ صاف کَور تصویٖر ضٔروٗری۔';

  @override
  String get sellHintFewPhotosTitle =>
      'جلدی جواب خٲطرٕ مَزیٖد زاویَن ہِنٛز تصویٖر شٲمِل کٔرِو';

  @override
  String get sellHintFewPhotosBody =>
      '3+ تصویٖرَن وٲلؠ لِسٹنگن چھِ عام طور زیادٕ مولِنؠ چیٹ مِلان۔';

  @override
  String get sellHintShortDescTitle => 'پنُن تفصیٖل بڑاوِو';

  @override
  String get sellHintShortDescBody =>
      'عُمُر، حالت تہٕ شٲمِل چیٖز ؤنِو یا آواز اِنپُٹ استعمال کٔرِو۔';

  @override
  String get sellHintPriceMissingZeroTitle => 'قٟمَت چھُ غیر معمولی کم باسان';

  @override
  String get sellHintPriceMissingZeroBody =>
      'مقامی لِسٹنگن سۭتؠ مقابلہٕ کٔرِتھ بیٚیہِ وُچھِو زِ کیا کانٛہہ صفر چھُ رۆومُت۔';

  @override
  String get sellHintPriceAboveMarketTitle => 'عام مقامی قٟمَت کھوتہٕ زیادٕ';

  @override
  String get sellHintPriceAboveMarketBody =>
      'مناسب قٟمَت تھاوِو یا قٟمَت منٛز گُنجایش نشان زد کٔرِو۔';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'آواز تفصیٖل ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'کی بورڈ مائیک استعمال کٔرِو یا وۆنُن خاص نُکتہٕ ٹائپ کٔرِو...';

  @override
  String get sellVoiceSheetAppend => 'تفصیٖلَس منٛز شٲمِل کٔرِو';

  @override
  String get sellGpsUnavailable =>
      'لائیو GPS پرُن گوٚو نہٕ — مہرَبٲنی کٔرِتھ مقام اِجازَت/GPS جانٛچِو۔';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'یہِ چھُ $currentLabel بَدلہٕ $suggestedLabel باسان۔';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel پؠٹھ گَژھِو';
  }

  @override
  String get sellModeConflictKeep => 'موجودٕ تھٲوِو';

  @override
  String get sellEnglishOnlyMessage =>
      'مہرَبٲنی کٔرِتھ لِسٹنگ تفصیٖل English منٛز لِکھِو۔ مولِنؠ وُچھَن یہِ پَنٕنہِ زبانہِ منٛز خودکار طریقَس سۭتؠ۔';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'خودکار حساب: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle => 'رازداری مقام بَدلاو (3 km تام)';

  @override
  String get sellPrivacyShiftBody =>
      'عوامی پِن 3 km تام نزدیکی عِلاقَس منٛز بَدلٲوِتھ پنُن اصلی گَر چُھپٲوِو۔ تُہُنٛد اصلی مقام چھُ نہٕ زانٛہہ محفوظ یِوان کَرنہٕ یا مولِنیَن ہاوَنہٕ یِوان۔';

  @override
  String get sellPrivacyRadiusStandard => 'معیاری (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km منٛز';

  @override
  String get sellPrivacyRadius3Km => '3 km منٛز';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'زیادٕ کھوتہٕ زیادٕ دائرہٕ: $maxKm km · موجودٕ بَدلاو: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI تصویٖر ڈرافٹ';

  @override
  String get sellAiDraftCta => 'AI سۭتؠ خودکار بھَرِو';

  @override
  String get sellAiDraftApplyAll => 'سٲری لاگو کٔرِو';

  @override
  String get sellAiDraftPromptLabel =>
      'AI خٲطرٕ جلدی تفصیٖل شٲمِل کٔرِو (اختیاری)';

  @override
  String get sellAiDraftPromptHint =>
      'مثلاً 10 cent پلاٹ 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI چھُ تُہٕنٛزِ تصویٖرَن تہٕ نوٹن پؠٹھ قٕسٕم، عُنوان، تفصیٖل، قٟمَت تہٕ تفصیٖلات بھَران۔';

  @override
  String get sellAiDraftSubmitting =>
      'AI تَجزِیہٕ خٲطرٕ تصویٖر جمع کَرنہٕ یِوان...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'تصویٖرَن ہُنٛد تَجزِیہٕ جٲری... (کوشِش $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'دستی جٲری تھٲوِو';

  @override
  String get sellAiDraftContinueManuallyShort => 'دستی جٲری تھٲوِو';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'شایَع کٔرِتھ لِسٹنگَن پؠٹھ چھُ قٕسٕم لاک آستان۔ $suggestedLabel منٛز پوسٹ کَرَنہٕ خٲطرٕ نَو لِسٹنگ بنٲوِو۔';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return '$currentLabel بَدلہٕ $suggestedLabel باسان چھُ۔ خودکار بَدلاوَنہٕ خٲطرٕ \"سٲری لاگو کٔرِو\" پؠٹھ ٹیپ کٔرِو۔';
  }

  @override
  String get sellAiDraftRegenerate => 'بیٚیہِ بنٲوِو';

  @override
  String get sellAiDraftTimeout =>
      'AI خودکار بھَرَنُک وَقٕت مُکَمَل گوٚو۔ تفصیٖل دستی بھَرِو یا بیٚیہِ کوشش کٔرِو۔';

  @override
  String get sellAiDraftFailed =>
      'AI خودکار بھَرُن گوٚو ناکام۔ دستی جٲری تھٲوِو یا بیٚیہِ کوشش کٔرِو۔';

  @override
  String get sellAiDraftRetry => 'بیٚیہِ کوشش';

  @override
  String get sellHintsBannerTitle => 'شایَع کَرَنہٕ برونٛہہ';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cent · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'پلاٹ فِٹ کٔرِو';

  @override
  String get sellVideoExternalUrlInvalid =>
      'درست YouTube، Instagram Reel، یا Facebook ویڈیو لنک دَرج کٔرِو';

  @override
  String get sellVideoTitle => 'چھوٹ ویڈیو (اختیاری)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · خودکار کمپریس <= 30 MB (زیادٕ کھوتہٕ زیادٕ 50 MB)';

  @override
  String get sellVideoCancel => 'منسوخ';

  @override
  String get sellVideoAttach => 'شٲمِل کٔرِو';

  @override
  String get sellVideoRemoveTooltip => 'ویڈیو ہَٹٲوِو';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'تیز اپلوڈ خٲطرٕ ویڈیو بہتر بنٲوِتھ… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'یا YouTube / Instagram / Facebook لنک';

  @override
  String get sellVideoExternalUrlHelper =>
      'کانٛہہ تہِ لمبٲیی ہُنٛد ویڈیو چھُ جائز (اختیاری)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel پؠٹھٕ ممبر';
  }

  @override
  String get sellerActiveTab => 'فعال لسٹنگ';

  @override
  String get sellerSoldTab => 'کنٕتؠ';

  @override
  String get sellerSoldCountLabel => 'کنٕتؠ';

  @override
  String get sellerRatingLabel => 'ریٹنگ';

  @override
  String get sellerReportSeller => 'کنَن وٲلِس خِلاف رپورٹ کٔرِو';

  @override
  String get sellerBlockSeller => 'کنَن وۆل بلاک کٔرِو';

  @override
  String get sellerUnblockSeller => 'کنَن وۆل اَن بلاک کٔرِو';

  @override
  String get sellerBlockedBanner => 'توٚہِہ کوٚر یُس کنَن وۆل بلاک۔';

  @override
  String get sellerReportSubmitted => 'رپورٹ جمع گٔی۔ شُکریہ۔';

  @override
  String get sellerUnavailableTitle => 'یہِ کنَن وٲلِس پروفائل دٔستیاب چھُنہٕ';

  @override
  String get sellerNoActiveListings =>
      'وۄنؠ چھُنہٕ یَتھ کنَن وٲلِس کنہہ فعال لسٹنگ۔';

  @override
  String get sellerNoSoldListings => 'وۄنؠ تام چھُنہٕ کنہہ کٔنمٕژ لسٹنگ۔';

  @override
  String get sellerLoadMore => 'بییہِ لوڈ کٔرِو';

  @override
  String get sellerRetry => 'دُبارٕ کوشش کٔرِو';

  @override
  String get sellerCancel => 'منسوخ کٔرِو';

  @override
  String get sellerConfirm => 'تصدیق کٔرِو';

  @override
  String get sellerBlockConfirmBody =>
      'توٚہِہ وُچھِو نہٕ بییہِ یَتھ کنَن وٲلِس لسٹنگ۔';

  @override
  String get sellerPhoneVerified => 'فون تصدیق شُدہ';

  @override
  String get sellerEmailVerified => 'ای میل تصدیق شُدہ';

  @override
  String get sellerIdVerified => 'شناخت تصدیق شُدہ';

  @override
  String get sellerRepliesWhenAvailable => 'دٔستیاب آسنَس پؠٹھ جواب دِوان';

  @override
  String get sellerRepliesIn30Min => 'عام طور ~30 منٹَن منٛز جواب دِوان';

  @override
  String get sellerRepliesWithin2Hrs => 'عام طور 2 گھنٹَن اندر جواب دِوان';

  @override
  String get sellerRepliesWithinDay => 'عام طور دۄہَس اندر جواب دِوان';

  @override
  String get sellerDealerGstVerified => 'تصدیق شُدہ ڈیلر (GST)';

  @override
  String get sellerReviewsTab => 'ریویو';

  @override
  String get sellerReviewsUnavailable =>
      'وۄنؠ تام چھُنہٕ کنہہ تصدیق شُدہ ریویو۔';

  @override
  String get sellerNoVerifiedDealReviews =>
      'وۄنؠ تام چھُنہٕ کنہہ تصدیق شُدہ ڈیل ریویو۔';

  @override
  String get sellerReviewTagPunctual => 'وقتُک پابند';

  @override
  String get sellerReviewTagFairPrice => 'مُناسب قٲمت';

  @override
  String get sellerReviewTagItemAsDescribed => 'وَننہٕ مطٲبق';

  @override
  String get sellerReviewTagResponsive => 'جلدی جواب دِن وۆل';

  @override
  String get sellerReviewTagPolite => 'نرم مزاج';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14 دۄہ جمع وقت • 48 گھنٹہٕ اَکھ ترمیم';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName خٲطرٕ تصدیق شُدہ ریویو لیکھِو';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName سۭتؠ پننہِ ڈیلَس ریٹنگ دِیِو';
  }

  @override
  String get sellerReviewCommentHint => 'ڈیلُک تجربہ بانٹِو (اِختیاری)';

  @override
  String get sellerReviewWindowClosed =>
      'ریویو جمع کرنُک 14 دۄہن ہُنٛد وقت گوٚو ختم۔';

  @override
  String get sellerReviewSaveSingleEdit => 'اَکھ ترمیم محفوظ کٔرِو';

  @override
  String get sellerReviewSubmitVerified => 'تصدیق شُدہ ریویو جمع کٔرِو';

  @override
  String get sellerReviewEditedBadge => 'ترمیم شُدہ (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 گھنٹہٕ اَکھ ترمیم کُھلی';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 دۄہ تصدیق شُدہ ڈیل';

  @override
  String get sellerReviewVerifiedDealBadge => 'تصدیق شُدہ ڈیل';

  @override
  String get sellerReviewEditOnceButton => 'اَکھ لَٹہِ ترمیم کٔرِو (48 گھنٹہٕ)';

  @override
  String get settingsAppBarTitle => 'سیٹِنگز';

  @override
  String get settingsSectionLanguage => 'زَبان تہٕ علاقہٕ';

  @override
  String get settingsSectionAppearance => 'شَکٕل تہٕ ڈیٹا';

  @override
  String get settingsThemeTitle => 'تھیم';

  @override
  String get settingsThemeSystem => 'سِسٹَم';

  @override
  String get settingsThemeLight => 'روشن';

  @override
  String get settingsThemeDark => 'اَنہِ گَٹہٕ';

  @override
  String get settingsNightMapTitle => 'راتھ نَقشہٕ موڈ';

  @override
  String get settingsNightMapAuto => 'آٹو (6 PM–6 AM IST)';

  @override
  String get settingsNightMapDark => 'ہمیشہٕ اَنہِ گَٹہٕ';

  @override
  String get settingsNightMapMatch => 'ایپ سۭتۍ مَلو';

  @override
  String get settingsLowDataTitle => 'کَم ڈیٹا موڈ';

  @override
  String get settingsLowDataSubtitle =>
      'لۄکٕٹ 320px تَصویر اِستعمال کٔرِو تہٕ پریفَچِنگ بَند کٔرِو';

  @override
  String get settingsSectionPrivacy => 'رازدارۍ تہٕ حِفاظَتھ';

  @override
  String get settingsLocationPrecisionTitle => 'ڈیفالٹ جاے درستی';

  @override
  String get settingsPrecisionApprox =>
      'تَقریباً (250–600m · تَجویز کَرنہٕ آمُت)';

  @override
  String get settingsPrecisionExact => 'صَحیح پِن';

  @override
  String get settingsShowPhoneTitle =>
      'مَنظور شُدہ سۆدَن پؠٹھ فون نَمبَر ہٲوِو';

  @override
  String get settingsBlockedUsersTitle => 'بلاک کَرنہٕ آمٕتۍ صارفین';

  @override
  String get settingsNoBlockedUsers => 'کُنہِ بلاک کَرنہٕ آمُت صارف چھُ نہٕ۔';

  @override
  String get settingsUnblock => 'اَن بلاک';

  @override
  String get settingsSectionNotifications => 'اِطلاعات تہٕ خاموش وَقٕت';

  @override
  String get settingsNotifNewMatch => 'محفوظ ژھاڑَس سۭتۍ نٔوۍ مَلو';

  @override
  String get settingsNotifPriceDrop => 'قٲمَتَن مَنٛز کَمۍ';

  @override
  String get settingsNotifMessages => 'چیٹ پَیغام';

  @override
  String get settingsNotifOffers => 'آفَر تہٕ دورٕ';

  @override
  String get settingsNotifMarketing => 'مَشورٕ تہٕ اَپڈیٹ';

  @override
  String get settingsQuietHoursTitle =>
      'خاموش وَقٕت (22:00–07:00 IST · مَرحَلہٕ 2)';

  @override
  String get settingsSectionLegal => 'قانوٗنی تہٕ شِکایَتھ اَفسَر';

  @override
  String get settingsProhibitedTitle => 'مَمنوٗع چیزَن ہِنٛز پالِسی';

  @override
  String get settingsGrievanceTitle => 'شِکایَتھ اَفسَر (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'قانوٗنی تہٕ پالِسی وُچھِو';

  @override
  String get settingsSectionAccount => 'تُہُنٛد ڈیٹا تہٕ اکاؤنٹ';

  @override
  String get settingsExportDataTitle => 'میٛون ڈیٹا ایکسپورٹ کٔرِو (DPDP)';

  @override
  String get settingsExportQueued =>
      'ڈیٹا ایکسپورٹ ہِنٛز دَرخواست گٔیہِ (24 گَنٛٹَن مَنٛز تَیار)۔';

  @override
  String get settingsExportReady => 'تُہُنٛد ڈیٹا ایکسپورٹ چھُ تَیار۔';

  @override
  String get settingsLogoutTitle => 'لاگ آؤٹ';

  @override
  String get settingsLogoutAllDevices => 'سارِنی ڈیوائسَن پؠٹھ سائن آؤٹ کٔرِو';

  @override
  String get settingsDeleteAccountTitle => 'اکاؤنٹ ڈِلیٹ کٔرِو';

  @override
  String get settingsDeleteAccountWarning =>
      'ہمیشہٕ مِٹاوَنٕچ تَصدیق خٲطرٕ بَڈؠ اَچھَرَن مَنٛز DELETE لیکھِو۔ یہِ ہٮ۪کِو نہٕ واپَس کٔرِتھ۔';

  @override
  String get settingsCancel => 'مَنسوٗخ';

  @override
  String get settingsConfirmDelete => 'ہمیشہٕ ڈِلیٹ کٔرِو';

  @override
  String get settingsActiveDealConflictTitle => 'اَکھ فعال سۆد چھُ جاری';

  @override
  String get settingsSectionSupportAbout => 'مَدَتھ تہٕ مُتعلِق';

  @override
  String get settingsShareAppTitle => 'Sell-Ox شیئر کٔرِو';

  @override
  String get settingsShareAppSubtitle =>
      'یہِ ایپ دوستَن تہٕ ہَمسایَن تَجویز کٔرِو';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox شیئر کٔرِو';

  @override
  String get settingsShareButtonLabel => 'شیئر';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox وُچھِو — کیرَلا خٲطرٕ نَقشَس پؠٹھ مَبنی مَقامی مارکیٹ پلیس! نَزدیک حِفاظَتھ سۭتۍ خریدو تہٕ کٔنِو: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play پؠٹھ اَسہِ ریٹ کٔرِو';

  @override
  String get settingsRateAppSubtitle =>
      'اَکہِ لۄکٔٹ رِویو سۭتۍ Sell-Ox ہِنٛز مَدَتھ کٔرِو';

  @override
  String get settingsHelpFaqTitle => 'مَدَتھ تہٕ FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'عام سَوال تہٕ جَلدی جَواب';

  @override
  String get settingsHelpFooterPrompt => 'وُنہِ تہِ چھَوا مَدَتھ ضَرورَتھ؟';

  @override
  String get settingsHelpFooterButton =>
      'وُنہِ تہِ چھَوا مَدَتھ ضَرورَتھ؟ راے سوزِو';

  @override
  String get settingsHelpGrievanceLabel => 'شِکایَتھ اَفسَر';

  @override
  String get settingsSendFeedbackTitle => 'راے سوزِو';

  @override
  String get settingsSendFeedbackSubtitle =>
      'سانہِ ٹیم سۭتۍ بَگ، خَیال یا تَعرِیف شیئر کٔرِو';

  @override
  String get settingsFeedbackCategoryLabel => 'زُمرہٕ';

  @override
  String get settingsFeedbackCategoryBug => 'بَگ';

  @override
  String get settingsFeedbackCategoryIdea => 'خَیال';

  @override
  String get settingsFeedbackCategoryPraise => 'تَعرِیف';

  @override
  String get settingsFeedbackCategoryOther => 'باقی';

  @override
  String get settingsFeedbackRatingLabel => 'ریٹِنگ (اختیاری)';

  @override
  String get settingsFeedbackMessageHint =>
      'پَنُن خَیال لیکھِو (کَم از کَم 3 حَرف)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'مہربٲنی کٔرِتھ کَم از کَم 3 حَرف دَرج کٔرِو۔';

  @override
  String get settingsFeedbackSubmit => 'راے جَمع کٔرِو';

  @override
  String get settingsFeedbackSuccessTitle => 'شُکریہ! راے مِل۔';

  @override
  String get settingsFeedbackSuccessBody =>
      'سٲنۍ ٹیم کَرِ Sell-Ox بہتر بَناوَنہٕ خٲطرٕ اَتھ پؠٹھ غَور۔';

  @override
  String get settingsFeedbackError =>
      'راے سوزَنہٕ مَنٛز ناکٲمۍ۔ مہربٲنی کٔرِتھ دُبارٕ کُوشِش کٔرِو۔';

  @override
  String get settingsFeedbackRateButton => 'Google Play پؠٹھ اَسہِ ریٹ کٔرِو';

  @override
  String get settingsFeedbackDone => 'مُکَمَل';

  @override
  String get settingsConfirmExitTitle => 'نیرَنہٕ برونٛہہ تَصدیق کٔرِو';

  @override
  String get settingsConfirmExitSubtitle =>
      'واپَس بَٹَن دَباوَن وَقٕت تَصدیق ڈائیلاگ ہٲوِو';

  @override
  String get settingsAppVersionTitle => 'ایپ وَرجَن';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox مَنٛز نیرِو؟';

  @override
  String get settingsExitDialogBody =>
      'کیٛاہ تُہۍ چھِو ایپ مَنٛز نیرُن یَژھان؟';

  @override
  String get settingsExitDialogDontAskAgain => 'بیٚیہِ مَہ پُژھِو';

  @override
  String get settingsExitDialogConfirm => 'نیرِو';

  @override
  String get settingsMoreLanguages => 'مَزید زَبانہٕ';

  @override
  String get settingsFaq1Q =>
      '1. نَقشہٕ پِن تہٕ رازدارۍ آفسیٹ کِتھ پٲٹھۍ چھِ کٲم کَران؟';

  @override
  String get settingsFaq1A =>
      'ڈیفالٹ طَورَس پؠٹھ، اِشتِہارَن مَنٛز تَقریباً جاے آفسیٹ (250–600m) اِستعمال چھُ گَژھان تاکہِ تُہُنٛد صَحیح گَرٕ پَتہٕ رازدار روزِ۔ تُہۍ ہٮ۪کِو یہِ سیٹِنگز ← رازدارۍ تہٕ حِفاظَتھ مَنٛز یا ہَر اِشتِہار خٲطرٕ بَدلِتھ۔';

  @override
  String get settingsFaq2Q =>
      '2. AI فوٹو ڈرافٹ سۭتۍ کِتھ پٲٹھۍ کَرٕ اِشتِہار پوسٹ؟';

  @override
  String get settingsFaq2A =>
      'کٔنَن (Sell) ٹیب دَبٲوِو، پَننہِ چیزٕچ تَصویر تَلِو یا اَپلوڈ کٔرِو، تہٕ AI Draft دَبٲوِو۔ Sell-Ox چھُ عُنوان، زُمرہٕ، وَضاحَتھ تہٕ قٲمَتھ اَندازٕ تَجویز کَران، یُس تُہۍ شائع کَرَنہٕ برونٛہہ وُچھِتھ ہٮ۪کِو۔';

  @override
  String get settingsFaq3Q =>
      '3. چیٹ، آفَر یا SafeMeetSpot دورٕ کِتھ پٲٹھۍ کَرٕ؟';

  @override
  String get settingsFaq3A =>
      'کُنہِ تہِ اِشتِہار کھۄلِو تہٕ چیٹ دَبٲوِو۔ گُفتگوٗ مَنٛز تُہۍ ہٮ۪کِو قٲمَتھ آفَر سوزِتھ یا نَزدیک SafeMeetSpot عَوٲمی جاے پؠٹھ دورٕ طے کٔرِتھ۔';

  @override
  String get settingsFaq4Q =>
      '4. پَنُن اکاؤنٹ (فون / DigiLocker / ڈیلَر) کِتھ پٲٹھۍ کَرٕ تَصدیق؟';

  @override
  String get settingsFaq4A =>
      'بٕہ (Me) ← تَصدیق پؠٹھ گَژھِو۔ اِشتِہار پوسٹ کَرَنہٕ برونٛہہ فون تَصدیق چھَ ضَروری۔ تُہۍ ہٮ۪کِو اِختیاری طَور DigiLocker ذَریعہٕ شَناخت تَصدیق کٔرِتھ یا ڈیلَر بیج خٲطرٕ دَستاوِیز جَمع کٔرِتھ۔';

  @override
  String get settingsFaq5Q =>
      '5. کُنہِ صارف یا اِشتِہارَس رِپورٹ یا بلاک کِتھ پٲٹھۍ کَرٕ؟';

  @override
  String get settingsFaq5A =>
      'اِشتِہار یا چیٹ مینیو (⋮) کھۄلِو تہٕ رِپورٹ یا بلاک ژٲرِو۔ تُہۍ ہٮ۪کِو سیٹِنگز ← رازدارۍ تہٕ حِفاظَتھ ← بلاک کَرنہٕ آمٕتۍ صارفین مَنٛز صارفین وُچھِتھ تہٕ اَن بلاک کٔرِتھ۔';

  @override
  String get settingsFaq6Q =>
      '6. ریفرل کریڈِٹ سۭتۍ اِشتِہار کِتھ پٲٹھۍ بوسٹ کَرٕ؟';

  @override
  String get settingsFaq6A =>
      'بٕہ (Me) ← ریفر تہٕ مُفت بوسٹ مَنٛز پَنُن دَعوت کوڈ شیئر کٔرِو۔ ییلہِ دوست شٲمِل گٔژھِتھ تَصدیق کَرَن، تُہۍ کریڈِٹ کَمٲیِو یِم اِشتِہار بوسٹ کٔرِتھ نَقشَس تہٕ فیڈَس پؠٹھ زِیادٕ دِکھاوَنہٕ خٲطرٕ اِستعمال گَژھَن۔';

  @override
  String get settingsFaq7Q =>
      '7. پَنُن اکاؤنٹ تہٕ ڈیٹا ایکسپورٹ یا ڈِلیٹ کِتھ پٲٹھۍ کَرٕ؟';

  @override
  String get settingsFaq7A =>
      'سیٹِنگز ← تُہُنٛد ڈیٹا تہٕ اکاؤنٹ پؠٹھ گَژھِو۔ تُہۍ ہٮ۪کِو DPDP ڈیٹا ایکسپورٹ ہِنٛز دَرخواست کٔرِتھ یا DELETE لیکھِتھ پَنُن اکاؤنٹ ہمیشہٕ ڈِلیٹ کٔرِتھ (فَقَط ییلہِ کُنہِ فعال سۆد نہٕ باقی روزِ)۔';

  @override
  String get settingsFaq8Q => '8. ایپٕچ زَبان کِتھ پٲٹھۍ بَدلَوں؟';

  @override
  String get settingsFaq8A =>
      'سیٹِنگز ← زَبان تہٕ علاقہٕ کھۄلِو تہٕ فَوراً اَنٛگریزی تہٕ مَلیالَم دَرمیان بَدلِو۔ مَزید ہِندوستانی زَبانہٕ چھِ جَلد یِوان۔';

  @override
  String get settingsFaq9Q =>
      '9. بروکَرَن تہٕ ڈیلَرَن خٲطرٕ کِم فیچَر چھِ دَستیاب؟';

  @override
  String get settingsFaq9A =>
      'تَصدیق شُدہ ڈیلَرَن چھُ زِیادٕ فعال اِشتِہارَن ہُنٛد کوٹہٕ، میٛانی اِشتِہارَن مَنٛز بیچ ڈرافٹ اَپلوڈ، پروفائلَس پؠٹھ ڈیلَر بیج، تہٕ اِنوَینٹری مَنیجمینٛٹ ٹوٗل مِلان۔';

  @override
  String get settingsFaq10Q =>
      '10. شِکایَتھ اَفسَرَس سۭتۍ کِتھ پٲٹھۍ رٲبطہٕ کَرٕ؟';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 مُطابِق، تُہۍ ہٮ۪کِو سانِس شِکایَتھ اَفسَرَس سۭتۍ سِدھا $email پؠٹھ ای میل کٔرِتھ رٲبطہٕ کٔرِتھ۔ اَسہِ چھِ 24 گَنٛٹَن مَنٛز تَصدیق کَران تہٕ 15 دۄہَن مَنٛز حَل کَران۔';
  }

  @override
  String get settingsQuietHoursIstTitle => 'خاموش وَقٕت (IST)';

  @override
  String get settingsQuietHoursDisabled => 'بَند';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'شُروع: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'خَتَم: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode اِطلاعات چھِ ہمیشہٕ خاموش وَقٕت پار کٔرِتھ یِوان۔';
  }

  @override
  String get settingsLowDataModeTileTitle => 'کَم ڈیٹا موڈ';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'موبائل ڈیٹا بَچاوَنہٕ خٲطرٕ لۄکٕٹ thumb_320 تَصویر پِریویو اِستعمال کٔرِو۔';

  @override
  String get shellExitDialogTitle => 'Sell-Ox بند کرِو؟';

  @override
  String get shellExitDialogBody => 'کیٛاہ تُہؠ چھیٚو اَیپ بند کرُن یژھان؟';

  @override
  String get shellExitDialogDontAsk => 'دوبارٕ مَہ پرِژھِو';

  @override
  String get shellExitDialogCancel => 'منسوخ';

  @override
  String get shellExitDialogConfirm => 'بند کرِو';

  @override
  String get shellExitBackAgainHint => 'نیرنہٕ خٲطرٕ دَبٲوِو دوبارٕ واپس';

  @override
  String get shellModePickerTitle => 'بازار موڈ ژٲرِو';

  @override
  String get shellComingSoon => 'جلدی یِیِہ';

  @override
  String get shellComingSoonTag => 'جلدی یِیِہ';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title، $description، ڈفالٹ دائرٕ $km کلومیٹر';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title، جلدی یِیِہ';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'موجودٕ موڈ: $modeLabel۔ زمرٕ موڈ بدلاونہٕ خٲطرٕ ٹَیپ کرِو';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI مُدَدگار';

  @override
  String get shellNotificationsLabel => 'اِطلاع';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'اِطلاع، $count نہ پَرِتھ';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label ٹَیب';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label ٹَیب، $count نہ پَرِتھ پیغام';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label ٹَیب، تصدیق یا کارروٲیی بٲقی';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'لسٹنگ بنٲوِو ($label)';
  }

  @override
  String get shellFiltersTitle => 'فلٹر';

  @override
  String get shellFiltersReset => 'دوبارٕ سیٹ کرِو';

  @override
  String shellFiltersShowCount(int count) {
    return '$count لسٹنگ ہٲوِو';
  }

  @override
  String get shellFiltersApply => 'فلٹر لگٲوِو';

  @override
  String get shellFiltersEmpty => 'یَتھ زمرَس خٲطرٕ کُنہِ مزید فلٹر چھُنہٕ۔';

  @override
  String get shellPlotAreaLabel => 'پلاٹ رقبہٕ';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'آ · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'بہترین';

  @override
  String get shellFairPriceGreat => 'بہترین سودا';

  @override
  String get shellFairPriceFairCompact => 'مناسب';

  @override
  String get shellFairPriceFair => 'مناسب قیمَت';

  @override
  String get shellFairPriceHighCompact => 'زیادٕ';

  @override
  String get shellFairPriceHigh => 'کینٛژھ زیادٕ';

  @override
  String get shellFairPriceOverpriced => 'واریاہ زیادٕ قیمَت';

  @override
  String get shellFairPriceUnknownCompact => 'تخمینہٕ نَہ';

  @override
  String get shellFairPriceUnknown => 'کُنہِ تخمینہٕ چھُنہٕ';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'مناسب قیمَت راے: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'اپڈیٹ چھُ ضروری';

  @override
  String get shellForceUpdateBody =>
      'اَیپ جٲری تھاونہٕ خٲطرٕ مہربٲنی کٔرِتھ Google Play پؠٹھ Sell-Ox نَوِ وَرجنَس تام اپڈیٹ کرِو۔';

  @override
  String get shellForceUpdateButton => 'Google Play پؠٹھ اپڈیٹ کرِو';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'نَو وَرجن: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'کُل $price';
  }

  @override
  String get shellWatchlistRemove => 'واچ لسٹہٕ منٛز ہٹٲوِو';

  @override
  String get shellWatchlistAdd => 'واچ لسٹَس منٛز محفوظ کرِو';

  @override
  String get shellListingReserved => 'محفوظ';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age اپڈیٹ کۆرمُت';
  }

  @override
  String get shellPricePinWithBoundary => 'پلاٹ حد سۭتؠ';

  @override
  String get shellPricePinPromoted => 'پروموٹ کۆرمُت';

  @override
  String get shellSafetyReport => 'رپورٹ';

  @override
  String get shellSafetyDismissTooltip => 'خبرداری ہٹٲوِو';

  @override
  String get shellSafetyPrefixInfo => 'حفاظتی مشورٕ';

  @override
  String get shellSafetyPrefixWarning => 'حفاظتی احتیاط';

  @override
  String get shellSafetyPrefixDanger => 'حفاظتی خبرداری';

  @override
  String get shellSelectOptionPlaceholder => 'آپشن ژٲرِو';

  @override
  String get shellSelectDatePlaceholder => 'تٲریخ ژٲرِو';

  @override
  String get shellAiSuggestedBadge => 'AI تجویز';

  @override
  String get shellSearchEllipsisHint => 'ژھانٛڈِو...';

  @override
  String get shellReferralPrompt => 'کیٛاہ تُہؠ نِش ریفرل کوڈ چھُ؟';

  @override
  String get shellReferralCodeLabel => 'ریفرل کوڈ';

  @override
  String get verificationAppBarTitle => 'تصدیق تہٕ بھروسہ';

  @override
  String get verificationRequiredForSellBanner =>
      'لسٹنگ شایع کرنہٕ تہٕ چیٹ شروٗع کرنہٕ خٲطرٕ پنُن موبائل نمبر اَکھ لَٹہِ تصدیق کٔرِو۔';

  @override
  String get verificationTrustScoreTitle => 'بھروسہ سکور';

  @override
  String get verificationUnlockedTitle => 'کُھلَمٕتؠ اِختیارات';

  @override
  String get verificationUnlockedPhone =>
      '20 لسٹنگ شایع کٔرِو · چیٹ شروٗع کٔرِو · صرف پرنٕکؠ PAT بَنٲوِو';

  @override
  String get verificationUnlockedBasic =>
      'چیز وُچِھو تہٕ محفوظ کٔرِو (کنٕنہٕ تہٕ چیٹ خٲطرٕ فون تصدیق کٔرِو)';

  @override
  String get verificationPhoneTitle => 'موبائل نمبر';

  @override
  String get verificationPhoneSubtitle =>
      'کنٕنہٕ تہٕ میسج کرنہٕ خٲطرٕ ضروٗری (Google صارفین خٲطرٕ OTP لنک)';

  @override
  String get verificationVerifyPhoneCta => 'فون تصدیق کٔرِو';

  @override
  String get verificationEmailTitle => 'ای میل پَتہ';

  @override
  String get verificationEmailSubtitle => '+5 بھروسہ سکور تہٕ اکاؤنٹ بحالی';

  @override
  String get verificationVerifyEmailCta => 'OTP ذٔریعہٕ ای میل تصدیق کٔرِو';

  @override
  String get verificationGovtIdTitle => 'سَرکٲری شناختی کارڈ (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / ڈرائیونگ لائسنس / پاسپورٹ (+20 بھروسہ سکور)۔ اصلی آئی ڈی زانہہ تہِ محفوظ چھُنہٕ یِوان تھوٚونہٕ۔';

  @override
  String get verificationDealerGstTitle => 'ڈیلر GST';

  @override
  String get verificationDealerGstSubtitle =>
      'پرو سٹورفرنٹ بیج تہٕ 200 فعال لسٹنگ حد';

  @override
  String get verificationPhase3ComingSoon => 'مرحلہ 3 منٛز یِوان';

  @override
  String get verificationStatusVerified => 'تصدیق شُدہ';

  @override
  String get verificationStatusPending => 'زیرِ اِلتوا';

  @override
  String get verificationStatusRejected => 'رد شُدہ';

  @override
  String get verificationStatusUnverified => 'تصدیق شُدہ نہٕ';

  @override
  String get verificationSendOtp => 'OTP سۆزِو';

  @override
  String get verificationVerifyOtp => 'کوڈ تصدیق کٔرِو';

  @override
  String get verificationOtpHint => '6 ہندسَن ہُنٛد OTP';

  @override
  String verificationResendIn(int sec) {
    return '$sec سیکنڈَن منٛز دُبارٕ سۆزِو';
  }

  @override
  String get verificationResend => 'OTP دُبارٕ سۆزِو';

  @override
  String get verificationEmailVerifiedSuccess =>
      'ای میل کامیٲبی سان تصدیق گٔی!';

  @override
  String get verificationPhoneVerifiedSuccess => 'فون نمبر تصدیق گوٚو!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count کوششہٕ باقی چھِ';
  }

  @override
  String get verificationKycStartError =>
      'KYC تصدیق شروٗع ہؠکہٕ نہٕ کٔرِتھ۔ مہربانی کٔرِتھ دُبارٕ کوشش کٔرِو۔';

  @override
  String get verificationKycBrowserError =>
      'تصدیقی براؤزر کُھولنہٕ آو نہٕ۔ مہربانی کٔرِتھ دُبارٕ کوشش کٔرِو۔';

  @override
  String get verificationManualReviewSubmitted =>
      'تصدیقٕچ درخواست جمع کٔرِو — جائزہ چھُ جٲری۔ منظور گژھنَس پؠٹھ یِیہِ توٚہِہ اِطلاع دِنہٕ۔';

  @override
  String get verificationDealerSubmitted =>
      'ڈیلر تصدیق جمع گٔی — جائزہ چھُ جٲری۔';

  @override
  String get verificationDealerResubmit => 'دُبارٕ جمع کٔرِو';

  @override
  String get verificationDealerVerifyCta => 'ڈیلر پٲٹھؠ تصدیق کٔرِو';

  @override
  String get verificationRetry => 'دُبارٕ کوشش کٔرِو';

  @override
  String get verificationChangeEmail => 'ای میل بدلٲوِو';

  @override
  String get verificationChangeNumber => 'نمبر بدلٲوِو';

  @override
  String get verificationDealerSheetTitle => 'ڈیلر GST / RERA تصدیق';

  @override
  String get verificationDealerSheetSubtitle =>
      'پرو سٹورفرنٹ بیج تہٕ زیٛادٕ لسٹنگ حد کھوٗلنہٕ خٲطرٕ پنٕنؠ کاروباری تفصیل جمع کٔرِو۔';

  @override
  String get verificationDealerBusinessNameLabel => 'کاروبارُک ناو *';

  @override
  String get verificationDealerBusinessNameHint => 'مثلاً Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (اِختیاری)';

  @override
  String get verificationDealerGstinHelper =>
      '15 حروفَن ہُنٛد GSTIN فارمیٹ (مثلاً 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA رجسٹریشن آئی ڈی (اِختیاری)';

  @override
  String get verificationDealerSubmitting => 'جمع کران...';

  @override
  String get verificationDealerSubmitCta => 'تصدیق خٲطرٕ جمع کٔرِو';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ڈرائیونگ لائسنس';

  @override
  String get verificationDocPassport => 'پاسپورٹ';

  @override
  String get verificationIdVerifiedBadge => 'شناخت تصدیق شُدہ';

  @override
  String get verificationGovtIdSemantic => 'سَرکٲری شناختی کارڈ KYC تصدیق';

  @override
  String get verificationGovtIdCardTitle => 'سَرکٲری شناختی کارڈ KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox زانہہ تہِ اصلی Aadhaar یا PAN نمبر جمع یا محفوظ چھُنہٕ کران۔ تصدیق چھِ بیرونی ٹوکنائزڈ KYC سیشن ذٔریعہٕ گژھان۔';

  @override
  String get verificationMaskedIdLabel => 'لُکومُت آئی ڈی';

  @override
  String get verificationTokenRefLabel => 'ٹوکن حوالہ';

  @override
  String get verificationResumeKycSession => 'ٹوکنائزڈ KYC سیشن جٲری تھٲوِو';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc ذٔریعہٕ تصدیق کٔرِو';
  }
}
