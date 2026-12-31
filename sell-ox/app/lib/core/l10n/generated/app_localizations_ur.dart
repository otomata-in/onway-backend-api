// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Urdu (`ur`).
class AppLocalizationsUr extends AppLocalizations {
  AppLocalizationsUr([String locale = 'ur']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'ہائپر لوکل نقشے پر مبنی مارکیٹ پلیس';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'تلاش';

  @override
  String get navBrowse => 'براؤز';

  @override
  String get navSell => 'بیچیں';

  @override
  String get navDeals => 'ڈیلز';

  @override
  String get navMe => 'میں';

  @override
  String get modeAll => 'تمام اشیاء';

  @override
  String get modeRealEstate => 'رئیل اسٹیٹ';

  @override
  String get modeMotors => 'گاڑیاں';

  @override
  String get modeGadgets => 'موبائل اور گیجٹس';

  @override
  String get modeAppliances => 'گھریلو آلات';

  @override
  String get modeFurniture => 'فرنیچر اور گھر';

  @override
  String get modeFashion => 'فیشن اور لائف اسٹائل';

  @override
  String get modeHobbies => 'مشاغل، کتابیں اور کھیل';

  @override
  String get modePets => 'پالتو جانور اور سامان';

  @override
  String get modeCommercial => 'تجارتی اور صنعتی';

  @override
  String get modeFree => 'مفت';

  @override
  String get actionRetry => 'دوبارہ کوشش کریں';

  @override
  String get actionCancel => 'منسوخ';

  @override
  String get actionConfirm => 'تصدیق کریں';

  @override
  String get actionSave => 'محفوظ کریں';

  @override
  String get actionApply => 'لاگو کریں';

  @override
  String get actionReset => 'سب ری سیٹ';

  @override
  String get actionClose => 'بند کریں';

  @override
  String get actionBack => 'واپس';

  @override
  String get actionNext => 'اگلا';

  @override
  String get actionContinue => 'جاری رکھیں';

  @override
  String get actionSearch => 'تلاش کریں';

  @override
  String get actionFilter => 'فلٹرز';

  @override
  String get actionSort => 'ترتیب دیں';

  @override
  String get actionShare => 'شیئر کریں';

  @override
  String get actionReport => 'رپورٹ کریں';

  @override
  String get actionApprove => 'منظور کریں';

  @override
  String get actionReject => 'مسترد کریں';

  @override
  String get actionListView => 'فہرست منظر';

  @override
  String get actionMapView => 'نقشہ منظر';

  @override
  String get searchPlaceholder =>
      '\'activa kazhakootam\' یا \'വീട് കഴക്കൂട്ടം\' تلاش کریں';

  @override
  String get searchThisArea => 'اس علاقے میں تلاش کریں';

  @override
  String get verdictGreatDeal => 'شاندار ڈیل';

  @override
  String get verdictFairPrice => 'مناسب قیمت';

  @override
  String get verdictAboveMarket => 'مارکیٹ سے زیادہ';

  @override
  String get verdictOverpriced => 'بہت مہنگا';

  @override
  String get verdictUnknown => 'کوئی اندازہ نہیں';

  @override
  String get badgePromoted => 'پروموٹڈ';

  @override
  String get badgeVerified => 'تصدیق شدہ';

  @override
  String get badgeTakenInApp => 'Sell-Ox میں لی گئی تصویر';

  @override
  String get badgeNegotiable => 'قابلِ گفت و شنید';

  @override
  String get priceFree => 'مفت';

  @override
  String get pricePerMonthSuffix => '/ماہ';

  @override
  String get pricePerCentSuffix => '/سینٹ';

  @override
  String get pricePerSqftSuffix => '/مربع فٹ';

  @override
  String get pricePerAcreSuffix => '/ایکڑ';

  @override
  String distanceMeters(int meters) {
    return '$meters میٹر';
  }

  @override
  String distanceKilometers(String km) {
    return '$km کلومیٹر';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km کلومیٹر دائرہ';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'تقریبی علاقہ (~$meters میٹر)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'منظر میں $count لسٹنگز',
      one: 'منظر میں 1 لسٹنگ',
      zero: 'منظر میں کوئی لسٹنگ نہیں',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'ابھی ابھی';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes منٹ پہلے';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours گھنٹے پہلے';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days دن پہلے';
  }

  @override
  String get statusOfflineBanner =>
      'آپ آف لائن ہیں۔ محفوظ شدہ لسٹنگز دکھائی جا رہی ہیں۔';

  @override
  String get errorGeneric => 'کچھ غلط ہو گیا۔ براہِ کرم دوبارہ کوشش کریں۔';

  @override
  String get errorNetwork =>
      'رابطہ قائم نہیں ہو سکا۔ اپنا انٹرنیٹ کنکشن چیک کریں۔';

  @override
  String get errorUnauthorized => 'جاری رکھنے کے لیے براہِ کرم سائن ان کریں۔';

  @override
  String get errorNotFound => 'مطلوبہ آئٹم نہیں مل سکا۔';

  @override
  String get errorRateLimited =>
      'بہت زیادہ درخواستیں۔ براہِ کرم کچھ لمحے انتظار کریں۔';

  @override
  String get splashContinueOffline => 'آف لائن جاری رکھیں';

  @override
  String get splashContinueAsGuest => 'مہمان کے طور پر جاری رکھیں';

  @override
  String get splashTakingLonger =>
      'رابطہ قائم ہونے میں معمول سے زیادہ وقت لگ رہا ہے';

  @override
  String get forceUpdateTitle => 'اپ ڈیٹ ضروری ہے';

  @override
  String get forceUpdateBody =>
      'مارکیٹ پلیس کو محفوظ طریقے سے استعمال کرتے رہنے کے لیے Sell-Ox کا نیا ورژن ضروری ہے۔';

  @override
  String get forceUpdateButton => 'ایپ اپ ڈیٹ کریں';

  @override
  String get suspendedTitle => 'اکاؤنٹ معطل ہے';

  @override
  String get suspendedBody =>
      'آپ کا اکاؤنٹ عارضی طور پر معطل کر دیا گیا ہے۔ اگر آپ کو لگتا ہے کہ یہ غلطی ہے تو ہمارے شکایت افسر سے رابطہ کریں۔';

  @override
  String get suspendedContactGrievance => 'شکایت افسر سے رابطہ کریں';

  @override
  String get suspendedBackToGuest => 'مہمان کے طور پر براؤز کریں';

  @override
  String get onboardingSkip => 'چھوڑیں';

  @override
  String get onboardingLanguageTitle => 'اپنی زبان منتخب کریں';

  @override
  String get onboardingLanguageSubtitle =>
      'آپ اسے کسی بھی وقت ترتیبات میں تبدیل کر سکتے ہیں۔';

  @override
  String get onboardingLocationTitle => 'اپنے قریب لسٹنگز تلاش کریں';

  @override
  String get onboardingLocationSubtitle =>
      'صرف پیش منظر کی لوکیشن آپ کے گرد 5–15 کلومیٹر کے اندر کی لسٹنگز دکھاتی ہے۔ پس منظر میں کبھی ٹریک نہیں کیا جاتا۔';

  @override
  String get onboardingAllowLocation => 'لوکیشن کی اجازت دیں';

  @override
  String get onboardingUseDefaultArea => 'ڈیفالٹ شہر استعمال کریں (بنگلورو)';

  @override
  String get onboardingLocalitySearchHint =>
      'شہر یا علاقہ تلاش کریں (مثلاً بنگلورو، کوچی)';

  @override
  String get onboardingLocationDenied =>
      'لوکیشن کی اجازت نہیں ملی۔ نیچے اپنا شہر منتخب کریں یا ڈیفالٹ علاقے کے ساتھ جاری رکھیں۔';

  @override
  String get onboardingLocationOpenSettings => 'ایپ ترتیبات کھولیں';

  @override
  String get onboardingLocationOffline =>
      'آف لائن — کیرلا کے قریبی علاقے دکھائے گئے ہیں';

  @override
  String get onboardingLocationEmpty =>
      'کوئی مماثل علاقہ نہیں ملا۔ \'Bengaluru\'، \'Mumbai\' یا \'Kochi\' آزمائیں۔';

  @override
  String get onboardingModesTitle => 'آج آپ کیا تلاش کر رہے ہیں؟';

  @override
  String get onboardingModesSubtitle =>
      'اپنی ہوم اسکرین کو ذاتی بنانے کے لیے ایک یا زیادہ زمرے منتخب کریں۔';

  @override
  String get onboardingAiTitle => 'اپنا AI اسسٹنٹ جوڑیں';

  @override
  String get onboardingAiSubtitle =>
      'MCP کے ذریعے Claude، Gemini، ChatGPT یا Cursor سے لسٹنگز تلاش کریں، قیمتوں کا موازنہ کریں اور الرٹس حاصل کریں۔';

  @override
  String get onboardingSignInConnectAi => 'سائن ان کریں اور AI جوڑیں';

  @override
  String get onboardingStartExploring => 'تلاش شروع کریں';

  @override
  String get authSignInTitle => 'Sell-Ox میں سائن ان کریں';

  @override
  String get authSignInSubtitle =>
      'جاری رکھنے کے لیے اپنے فون نمبر یا Google سے تصدیق کریں۔';

  @override
  String get authReasonDeals =>
      'اپنا نمبر شیئر کیے بغیر محفوظ طریقے سے چیٹ کرنے کے لیے سائن ان کریں۔';

  @override
  String get authReasonSell =>
      'لسٹنگز پوسٹ کرنے کے لیے اپنے نمبر کی تصدیق کریں۔';

  @override
  String get authReasonDefault =>
      'اشیاء محفوظ کرنے، چیٹ کرنے اور آفرز دینے کے لیے سائن ان کریں۔';

  @override
  String get authMobileNumberLabel => 'موبائل نمبر';

  @override
  String get authMobileNumberHint => '10 ہندسوں کا موبائل نمبر';

  @override
  String get authMobileNumberInvalid => 'درست موبائل نمبر درج کریں۔';

  @override
  String get authSendOtp => '6 ہندسوں کا OTP بھیجیں';

  @override
  String get authSendingOtp => 'کوڈ بھیجا جا رہا ہے...';

  @override
  String get authOr => 'یا';

  @override
  String get authContinueWithGoogle => 'Google کے ساتھ جاری رکھیں';

  @override
  String get authGoogleUnavailable =>
      'اس بلڈ پر Google سائن ان ترتیب نہیں دیا گیا ہے۔';

  @override
  String get authDpdpNotice =>
      'جاری رکھ کر، آپ Sell-Ox کی شرائط اور رازداری کی پالیسی (DPDP ایکٹ کے مطابق) سے اتفاق کرتے ہیں۔';

  @override
  String get authOtpTitle => 'اپنے نمبر کی تصدیق کریں';

  @override
  String authOtpSentTo(String phone) {
    return '$phone پر بھیجا گیا 6 ہندسوں کا کوڈ درج کریں';
  }

  @override
  String get authOtpVerifyButton => 'تصدیق کریں اور جاری رکھیں';

  @override
  String get authOtpVerifying => 'تصدیق ہو رہی ہے...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds سیکنڈ میں OTP دوبارہ بھیجیں';
  }

  @override
  String get authOtpResendButton => 'OTP دوبارہ بھیجیں';

  @override
  String authOtpExpiresIn(String time) {
    return 'کوڈ $time میں ختم ہو جائے گا';
  }

  @override
  String get authOtpExpired => 'OTP ختم ہو گیا ہے۔ براہِ کرم نیا کوڈ طلب کریں۔';

  @override
  String get authOtpInvalid => 'غلط کوڈ۔ براہِ کرم دوبارہ کوشش کریں۔';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'غلط کوڈ۔ $remaining کوششیں باقی ہیں۔';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'OTP کی بہت زیادہ کوششیں۔ $seconds سیکنڈ بعد دوبارہ کوشش کریں یا Google استعمال کریں۔';
  }

  @override
  String get authUseGoogleInstead => 'اس کے بجائے Google سائن ان استعمال کریں';

  @override
  String get authNoInternet =>
      'انٹرنیٹ کنکشن نہیں ہے۔ سائن ان کرنے کے لیے کنیکٹ کریں۔';

  @override
  String get placeholderComingSoon => 'اس مرحلے میں جلد آ رہا ہے۔';

  @override
  String get navExploreSemantic => 'تلاش نقشہ ٹیب';

  @override
  String get navBrowseSemantic => 'براؤز فہرست ٹیب';

  @override
  String get navSellSemantic => 'لسٹنگ بنائیں (بیچیں)';

  @override
  String get navDealsSemantic => 'ڈیلز ٹیب';

  @override
  String get navMeSemantic => 'میں پروفائل ٹیب';

  @override
  String get actionEdit => 'ترمیم کریں';

  @override
  String get actionDelete => 'حذف کریں';

  @override
  String get actionViewAll => 'سب دیکھیں';

  @override
  String get actionChat => 'چیٹ';

  @override
  String get actionMakeOffer => 'آفر دیں';

  @override
  String get actionClear => 'صاف کریں';

  @override
  String get actionDone => 'مکمل';

  @override
  String get actionCopy => 'کاپی کریں';

  @override
  String get actionCopied => 'کاپی ہو گیا';

  @override
  String get actionSignIn => 'سائن ان کریں';

  @override
  String get actionSignOut => 'سائن آؤٹ کریں';

  @override
  String get statusLoading => 'لوڈ ہو رہا ہے...';

  @override
  String get statusEmpty => 'ابھی دکھانے کے لیے کچھ نہیں';

  @override
  String get statusOfflineShort => 'آف لائن';

  @override
  String get statusDraft => 'ڈرافٹ';

  @override
  String get statusSold => 'فروخت ہو گیا';

  @override
  String get statusReserved => 'محفوظ شدہ';

  @override
  String get statusExpired => 'میعاد ختم';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count غیر پڑھے ہوئے پیغامات',
      one: '1 غیر پڑھا ہوا پیغام',
      zero: 'کوئی غیر پڑھا ہوا پیغام نہیں',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count زیرِ التوا منظوریاں',
      one: '1 زیرِ التوا منظوری',
      zero: 'کوئی زیرِ التوا منظوری نہیں',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count تصاویر',
      one: '1 تصویر',
      zero: 'کوئی تصویر نہیں',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI ایکشن منظوریاں';

  @override
  String get agentActionsSubtitle =>
      'اپنے منسلک AI اسسٹنٹ کی جانب سے درخواست کردہ کارروائیوں کا جائزہ لیں اور منظور کریں۔';

  @override
  String get assistantTitle => 'Sell-Ox اسسٹنٹ';

  @override
  String get assistantSubtitle =>
      'لسٹنگز تلاش کرنے، قیمتوں کا موازنہ کرنے یا الرٹس لگانے کے لیے انگریزی یا ملیالم میں پوچھیں۔';

  @override
  String get searchImageTitle => 'بصری تلاش';

  @override
  String get searchImageSubtitle =>
      'قریب کی ملتی جلتی لسٹنگز تلاش کرنے کے لیے تصویر لیں یا منتخب کریں۔';

  @override
  String get sellVerifyPhonePrompt =>
      'لسٹنگ پوسٹ کرنے سے پہلے اپنے فون نمبر کی تصدیق کریں۔';

  @override
  String get offerTitle => 'آفرز';

  @override
  String get offerSendTitle => 'آفر دیں';

  @override
  String get offerCounterTitle => 'جوابی آفر';

  @override
  String get offerAmountLabel => 'آفر کی رقم (₹)';

  @override
  String get offerAmountHint => 'اپنی آفر کی قیمت درج کریں';

  @override
  String get offerAmountInvalid => 'درست آفر کی رقم درج کریں۔';

  @override
  String get offerMessageHint => 'فروخت کنندہ کے لیے اختیاری نوٹ';

  @override
  String get offerSubmitButton => 'آفر بھیجیں';

  @override
  String get offerCounterButton => 'جوابی آفر';

  @override
  String get offerAcceptButton => 'آفر قبول کریں';

  @override
  String get offerRejectButton => 'آفر مسترد کریں';

  @override
  String get offerWithdrawButton => 'آفر واپس لیں';

  @override
  String get offerStatusPending => 'زیرِ التوا';

  @override
  String get offerStatusAccepted => 'قبول شدہ';

  @override
  String get offerStatusRejected => 'مسترد شدہ';

  @override
  String get offerStatusCountered => 'جوابی آفر دی گئی';

  @override
  String get offerStatusWithdrawn => 'واپس لی گئی';

  @override
  String get offerStatusExpired => 'میعاد ختم';

  @override
  String offerExpiresIn(String time) {
    return 'آفر $time میں ختم ہو جائے گی';
  }

  @override
  String get offerSentConfirmation => 'آفر فروخت کنندہ کو بھیج دی گئی ہے۔';

  @override
  String get offerAcceptedConfirmation =>
      'آفر قبول ہو گئی۔ چیٹ میں محفوظ طریقے سے پک اپ طے کریں۔';

  @override
  String get offerEmptyState => 'ابھی کوئی آفر نہیں ہے۔';

  @override
  String get fairPriceTitle => 'مناسب قیمت کا اندازہ';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'عام حد: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'مارکیٹ کی درمیانی قیمت: $median';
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
      other: '$count مماثل لسٹنگز پر مبنی',
      one: '1 مماثل لسٹنگ پر مبنی',
      zero: 'کوئی مماثل لسٹنگ نہیں',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'قابلِ اعتماد اندازے کے لیے قریب کا ڈیٹا کافی نہیں ہے۔';

  @override
  String get fairPriceDisclaimer =>
      'اندازے قریب کی حالیہ ملتی جلتی لسٹنگز پر مبنی ہیں اور حالت کے مطابق مختلف ہو سکتے ہیں۔';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'مارکیٹ کی درمیانی قیمت سے $percent% کم';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'مارکیٹ کی درمیانی قیمت سے $percent% زیادہ';
  }

  @override
  String get assistantInputHint => 'انگریزی یا ملیالم میں کچھ بھی پوچھیں...';

  @override
  String get assistantSendSemantic => 'اسسٹنٹ کو پیغام بھیجیں';

  @override
  String get assistantThinking => 'سوچ رہا ہے...';

  @override
  String get assistantClearChat => 'چیٹ صاف کریں';

  @override
  String get assistantError =>
      'اسسٹنٹ اس وقت جواب نہیں دے سکا۔ براہِ کرم دوبارہ کوشش کریں۔';

  @override
  String get assistantWelcome =>
      'سلام! میں آپ کے لیے قریب کی لسٹنگز تلاش کر سکتا ہوں، مناسب قیمتیں چیک کر سکتا ہوں، یا الرٹس لگا سکتا ہوں۔';

  @override
  String get assistantSuggestionNearby => 'قریب کے اسکوٹرز تلاش کریں';

  @override
  String get assistantSuggestionFairPrice => 'کیا یہ قیمت مناسب ہے؟';

  @override
  String get assistantSuggestionAlert => 'قیمتیں کم ہونے پر مجھے الرٹ کریں';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count مماثل لسٹنگز ملیں',
      one: '1 مماثل لسٹنگ ملی',
      zero: 'کوئی مماثل لسٹنگ نہیں ملی',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'منظوری کا انتظار ہے';

  @override
  String get agentActionStatusApproved => 'منظور شدہ';

  @override
  String get agentActionStatusRejected => 'مسترد شدہ';

  @override
  String get agentActionStatusExpired => 'میعاد ختم';

  @override
  String get agentActionStatusExecuted => 'مکمل';

  @override
  String get agentActionConfirmApprove => 'اس AI ایکشن کو منظور کریں؟';

  @override
  String get agentActionConfirmReject => 'اس AI ایکشن کو مسترد کریں؟';

  @override
  String get agentActionEmpty =>
      'آپ کی منظوری کے لیے کوئی AI ایکشن باقی نہیں ہے۔';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName کی جانب سے درخواست کی گئی';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time میں ختم ہو جائے گا';
  }

  @override
  String get agentActionHitlNotice =>
      'منسلک AI اسسٹنٹس کی لکھنے کی کارروائیوں کے لیے ہمیشہ آپ کی دستی منظوری ضروری ہوتی ہے۔';

  @override
  String get boostTitle => 'لسٹنگ بوسٹ کریں';

  @override
  String get boostSubtitle =>
      'پروموٹڈ پوزیشن کے ساتھ قریب کے مزید خریداروں تک پہنچیں۔';

  @override
  String get boostPlan3Days => '3 دن کا بوسٹ';

  @override
  String get boostPlan7Days => '7 دن کا بوسٹ';

  @override
  String get boostPlanTop7Days => 'ٹاپ سلاٹ (7 دن)';

  @override
  String get boostCheckoutCta => 'ادائیگی کے لیے جاری رکھیں';

  @override
  String get boostActiveLabel => 'بوسٹ فعال ہے';

  @override
  String boostExpiresOn(String date) {
    return 'بوسٹ $date کو ختم ہوگا';
  }

  @override
  String get boostFairnessCapNote =>
      'انصاف کی حد: فی صفحہ زیادہ سے زیادہ 2 پروموٹڈ لسٹنگز۔';

  @override
  String get nudgePriceDropTitle => 'تجویز کردہ قیمت میں کمی';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'قریب کے مزید خریداروں کو راغب کرنے کے لیے اپنی قیمت $suggestedPrice تک کم کریں۔';
  }

  @override
  String get nudgePriceDropApply => 'قیمت لاگو کریں';

  @override
  String get nudgePriceDropDismiss => 'رد کریں';

  @override
  String get scamShieldTitle => 'اسکیم شیلڈ انتباہ';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox پر محفوظ رہیں۔ آئٹم دیکھنے سے پہلے کبھی پیشگی ادائیگی نہ کریں اور نہ ہی OTP شیئر کریں۔';

  @override
  String get scamShieldOffPlatformPayment =>
      'ایپ سے باہر یا مشکوک لنکس کے ذریعے ادائیگی کی درخواستوں سے ہوشیار رہیں۔';

  @override
  String get scamShieldOtpWarning =>
      'اپنا OTP، UPI PIN یا بینک کی تفصیلات کبھی کسی کے ساتھ شیئر نہ کریں۔';

  @override
  String get scamShieldAdvanceWarning =>
      'غیر تصدیق شدہ اشیاء کے لیے پیشگی ڈپازٹ یا کوریئر فیس بھیجنے سے گریز کریں۔';

  @override
  String get scamShieldReportButton => 'مشکوک سرگرمی رپورٹ کریں';

  @override
  String get scamShieldSafetyTipsButton => 'حفاظتی نکات';

  @override
  String get scamShieldDismissButton => 'سمجھ گیا';

  @override
  String get quietHoursTitle => 'خاموش اوقات';

  @override
  String get quietHoursSubtitle =>
      'جب آپ آرام کر رہے ہوں تو غیر ضروری اطلاعات کو خاموش رکھیں۔';

  @override
  String get quietHoursToggleLabel => 'خاموش اوقات فعال کریں';

  @override
  String get quietHoursStartLabel => 'شروع ہونے کا وقت';

  @override
  String get quietHoursEndLabel => 'ختم ہونے کا وقت';

  @override
  String quietHoursActiveHint(String time) {
    return 'اطلاعات $time تک خاموش رہیں گی';
  }

  @override
  String get quietHoursSaved => 'خاموش اوقات اپ ڈیٹ ہو گئے۔';

  @override
  String get lowDataModeTitle => 'لو ڈیٹا موڈ';

  @override
  String get lowDataModeSubtitle =>
      'سست کنکشنز پر موبائل ڈیٹا کا استعمال کم کریں۔';

  @override
  String get lowDataModeToggleLabel => 'لو ڈیٹا موڈ فعال کریں';

  @override
  String get lowDataModeDescription =>
      'کم ریزولوشن کی تصاویر لوڈ کرتا ہے، ویڈیو آٹو پلے بند کرتا ہے اور نقشے کے ٹائلز زیادہ دیر تک محفوظ رکھتا ہے۔';

  @override
  String get oauthClientsTitle => 'منسلک AI اسسٹنٹس';

  @override
  String get oauthClientsSubtitle =>
      'اپنے Sell-Ox اکاؤنٹ سے منسلک بیرونی ایپس کا انتظام کریں۔';

  @override
  String get oauthClientsEmpty => 'ابھی تک کوئی AI اسسٹنٹ منسلک نہیں ہے۔';

  @override
  String get oauthClientDisconnect => 'منقطع کریں';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName کو منقطع کریں؟ یہ فوراً آپ کے اکاؤنٹ تک رسائی کھو دے گا۔';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'آخری بار استعمال: $time';
  }

  @override
  String get oauthScopeWriteBadge => 'لکھنے کی رسائی';

  @override
  String get oauthScopeListingsWrite => 'لسٹنگز کا ڈرافٹ اور ترمیم';

  @override
  String get oauthScopeOffersWrite => 'آفرز تیار کریں';

  @override
  String get oauthScopeAlertsWrite => 'الرٹس کا انتظام کریں';

  @override
  String get videoTitle => 'مختصر ویڈیو';

  @override
  String get videoAddButton => 'مختصر ویڈیو شامل کریں';

  @override
  String get videoRecordButton => 'ویڈیو ریکارڈ کریں';

  @override
  String get videoPickButton => 'گیلری سے منتخب کریں';

  @override
  String videoDurationLimitHint(int seconds) {
    return '$seconds سیکنڈ تک کی مختصر ویڈیو';
  }

  @override
  String get videoUploading => 'ویڈیو اپ لوڈ ہو رہی ہے...';

  @override
  String get videoProcessing => 'ویڈیو پروسیس ہو رہی ہے...';

  @override
  String get videoReady => 'ویڈیو تیار ہے';

  @override
  String get videoRemoveButton => 'ویڈیو ہٹائیں';

  @override
  String get videoPlaySemantic => 'ویڈیو چلائیں';

  @override
  String get videoPauseSemantic => 'ویڈیو روکیں';

  @override
  String get videoMuteSemantic => 'ویڈیو خاموش کریں';

  @override
  String get videoUnmuteSemantic => 'ویڈیو کی آواز آن کریں';

  @override
  String videoErrorTooLong(int seconds) {
    return 'ویڈیو $seconds سیکنڈ یا اس سے کم ہونی چاہیے۔';
  }

  @override
  String get videoErrorUploadFailed =>
      'ویڈیو اپ لوڈ ناکام رہی۔ براہِ کرم دوبارہ کوشش کریں۔';

  @override
  String get languagePickerTitle => 'زبان منتخب کریں';

  @override
  String get languageSearchHint => 'زبان تلاش کریں';

  @override
  String get languageBetaBadge => 'بیٹا';

  @override
  String get languageListingNote =>
      'لسٹنگز انگریزی میں لکھی جاتی ہیں۔ زمرے اور لیبل آپ کی زبان میں نظر آتے ہیں۔';

  @override
  String get languageComingSoonHeader => 'جلد آ رہا ہے';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language جلد آ رہی ہے — فی الحال $fallback دکھائی جا رہی ہے۔';
  }

  @override
  String get agentActionsAppBarTitle => 'ایجنٹ ایکشن ان باکس';

  @override
  String get agentActionsAll => 'تمام';

  @override
  String get agentActionsPending => 'زیر التوا';

  @override
  String get agentActionsApproved => 'منظور شدہ';

  @override
  String get agentActionsRejected => 'مسترد شدہ';

  @override
  String get agentActionsExpired => 'میعاد ختم';

  @override
  String get agentActionsEmptyState =>
      'اس وقت منظوری کے منتظر کوئی ایجنٹ اقدامات نہیں ہیں۔';

  @override
  String get agentActionsApprove => 'منظور کریں';

  @override
  String get agentActionsEditAndApprove => 'ترمیم اور منظور کریں';

  @override
  String get agentActionsReject => 'مسترد کریں';

  @override
  String get agentActionsCancel => 'منسوخ کریں';

  @override
  String get agentActionsRefresh => 'ریفریش کریں';

  @override
  String get agentActionsDismiss => 'ہٹائیں';

  @override
  String get agentActionsStaleBannerTitle =>
      'کارروائی کی حالت بدل گئی (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'منظور کرنے سے پہلے جائزہ اور ترمیم کریں';

  @override
  String get agentActionsProposedChanges => 'تجویز کردہ تبدیلیاں';

  @override
  String get agentActionsInvalidAmount => 'ایک درست مثبت INR رقم درج کریں';

  @override
  String get agentActionsBefore => 'پہلے';

  @override
  String get agentActionsAfter => 'بعد میں';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count زیر التوا';
  }

  @override
  String get agentActionsCountdownExpired => 'میعاد ختم';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hours گھنٹے $minutes منٹ باقی';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutes منٹ $seconds سیکنڈ باقی';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$seconds سیکنڈ باقی';
  }

  @override
  String get aiConnectAppBarTitle => 'اپنا AI جوڑیں (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude، Gemini، ChatGPT یا Cursor میں Sell-Ox استعمال کریں';

  @override
  String get aiConnectHeroSubhead =>
      'اپنے AI سے Technopark کے قریب پلاٹس کے بارے میں پوچھیں، بائیکس کا موازنہ کریں یا ریئل ٹائم میں مناسب قیمتیں جانیں۔';

  @override
  String get aiConnectTryAskingTitle => 'اپنے AI سے پوچھ کر دیکھیں';

  @override
  String get aiConnectCopiedToast => 'کلپ بورڈ پر کاپی ہو گیا';

  @override
  String get aiConnectServerOnline => 'سرور آن لائن';

  @override
  String get aiConnectServerOffline => 'سرور آف لائن';

  @override
  String get aiConnectCopyUrl => 'URL کاپی کریں';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'آج $used / $limit کالز ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'روزانہ صبح 05:30 IST پر ری سیٹ ہوتا ہے';

  @override
  String get aiConnectShowOnceTitle =>
      'یہ ٹوکن ابھی کاپی کر لیں — یہ دوبارہ نہیں دکھایا جائے گا';

  @override
  String get aiConnectShowOnceBody =>
      'آپ کی سیکیورٹی کے لیے Sell-Ox صرف ایک طرفہ SHA-256 ہیش محفوظ کرتا ہے۔';

  @override
  String get aiConnectCopyToken => 'ٹوکن کاپی کریں';

  @override
  String get aiConnectDismiss => 'ہٹائیں';

  @override
  String get aiConnectConfigSnippetsTitle => '1-ٹیپ کلائنٹ کنفیگ اسنیپٹس';

  @override
  String get aiConnectCopyConfig => 'کنفیگ کاپی کریں';

  @override
  String get aiConnectPatSectionTitle => 'پرسنل ایکسیس ٹوکنز (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT بنائیں';

  @override
  String get aiConnectNoTokensYet =>
      'ابھی کوئی ٹوکن نہیں ہے۔ اپنا AI کلائنٹ جوڑنے کے لیے ریڈ اونلی PAT بنائیں۔';

  @override
  String get aiConnectRevoke => 'منسوخ کریں';

  @override
  String get aiConnectRevokeAllTitle => 'تمام AI رسائی منسوخ کریں';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'ہر AI کلائنٹ پر موجود تمام فعال PAT ٹوکنز فوراً غیر مؤثر کریں۔';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'تمام AI ٹوکنز منسوخ کریں؟';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'ہر منسلک AI کلائنٹ کی رسائی فوراً ختم ہو جائے گی (401 UNAUTHORIZED)۔';

  @override
  String get aiConnectCancel => 'منسوخ کریں';

  @override
  String get aiConnectConfirm => 'تصدیق کریں';

  @override
  String get aiConnectAuditTitle => 'MCP آڈٹ لاگ';

  @override
  String get aiConnectAuditEmpty =>
      'ابھی AI ٹول کی کوئی سرگرمی نہیں ہے — اوپر سے کنفیگ کاپی کریں اور اپنے AI سے Sell-Ox کے بارے میں پوچھیں!';

  @override
  String get aiConnectLoadMore => 'مزید لوڈ کریں';

  @override
  String get aiConnectCreatePatTitle => 'پرسنل ایکسیس ٹوکن بنائیں';

  @override
  String get aiConnectTokenLabel => 'ٹوکن کا نام';

  @override
  String get aiConnectTokenLabelHint => 'مثلاً Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'اسکوپس (فیز 1 ریڈ اونلی)';

  @override
  String get aiConnectPhase2Badge => 'فیز 2';

  @override
  String get aiConnectExpiryLabel => 'میعاد ختم ہونے کی مدت';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days دن';
  }

  @override
  String get aiConnectAllTools => 'تمام';

  @override
  String get aiConnectNeverUsed => 'کبھی استعمال نہیں ہوا';

  @override
  String get aiConnectRefresh => 'ریفریش کریں';

  @override
  String get aiConnectConnectedOauthTitle => 'منسلک OAuth 2.1 کلائنٹس';

  @override
  String get aiConnectScopeListingsReadLabel => 'لسٹنگز پڑھیں';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'عوامی لسٹنگز تلاش کریں، براؤز کریں، موازنہ کریں اور دیکھیں۔';

  @override
  String get aiConnectScopeMarketReadLabel => 'مارکیٹ کے اعداد و شمار پڑھیں';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'مناسب قیمت کے بینڈز، علاقے کی اوسط قیمتیں اور قیمتوں کے رجحانات۔';

  @override
  String get aiConnectScopeAccountReadLabel => 'میرا اکاؤنٹ پڑھیں';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'اپنی محفوظ کردہ اشیاء، الرٹس اور لسٹنگ کا خلاصہ دیکھیں۔';

  @override
  String get aiConnectScopeListingsWriteLabel => 'لسٹنگز میں ترمیم کریں';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'لسٹنگز کا مسودہ بنائیں، اپ ڈیٹ کریں، شائع کریں یا فروخت شدہ نشان زد کریں (HITL منظوری)۔';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'الرٹس منظم کریں';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'محفوظ کردہ تلاشیں اور واچ لسٹ آئٹمز بنائیں یا روکیں۔';

  @override
  String get aiConnectScopeOffersWriteLabel => 'آفرز بھیجیں';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'آپ کی واضح منظوری کے بعد آفرز تجویز کریں۔';

  @override
  String get aiConnectStarterPlotsTitle => 'بہترین قیمت والے پلاٹس';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam سے 5 km کے اندر ₹60 لاکھ سے کم رہائشی بہترین پلاٹس تلاش کریں اور فی cent قیمت کا موازنہ کریں۔';

  @override
  String get aiConnectStarterScooterTitle => 'اسکوٹر کی قیمت چیک کریں';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram میں ₹55,000 سے کم Honda Activa لسٹنگز کا موازنہ کریں اور بہترین ڈیلز نمایاں کریں۔';

  @override
  String get aiConnectStarterLaptopTitle => 'قریبی لیپ ٹاپ ڈیلز';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom یا Kowdiar کے قریب ₹45,000 سے کم 16 GB RAM والے تصدیق شدہ لیپ ٹاپس کی فہرست دکھائیں۔';

  @override
  String get aiConnectOauthEmpty => 'ابھی کوئی منسلک OAuth 2.1 کلائنٹ نہیں ہے۔';

  @override
  String get aiConnectOauthDisconnect => 'منقطع کریں';

  @override
  String get aiConnectOauthWriteNotice =>
      'لکھنے (write) کے اسکوپس کے لیے آپ کی واضح HITL منظوری درکار ہے۔';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'ہمیشہ پوچھیں (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'ہر لکھنے والا ٹول کال آپ کے جائزے کے لیے زیر التوا HITL تجویز بناتا ہے۔';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'کم خطرے والے اقدامات کی اجازت دیں (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING اور ASK_QUESTION خودکار طور پر منظور ہو جاتے ہیں؛ بڑے اثرات والی تبدیلیوں کے لیے پھر بھی منظوری درکار ہے۔';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'لکھنے کی کبھی اجازت نہ دیں (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'اس MCP کلائنٹ سے تمام لکھنے/تبدیلی والے ٹول کالز بلاک کرتا ہے (صرف پڑھنے کی رسائی)۔';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName کے لیے MCP منظوری پالیسی';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP منظوری پالیسی';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'انتباہ (NEVER_ALLOW): $clientName سے آنے والے تمام لکھنے اور تبدیلی کے ٹول کالز HITL تجاویز میں قطار لگائے بغیر فوراً مسترد کر دیے جائیں گے۔';
  }

  @override
  String get alertsTitle => 'محفوظ شدہ تلاشیں اور الرٹس';

  @override
  String get alertsSettingsTooltip => 'الرٹ کی ترجیحات';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit میں سے $used الرٹس استعمال ہو چکے ہیں';
  }

  @override
  String get alertsQuotaReached =>
      'الرٹ کی حد پوری ہو گئی — کوئی غیر استعمال شدہ تلاش حذف کریں یا اپ گریڈ کریں';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius کلومیٹر دائرہ';
  }

  @override
  String get alertsPolygonBadge => 'مقررہ علاقہ';

  @override
  String alertsNewMatches(int count) {
    return '$count نئے';
  }

  @override
  String get alertsPausedLabel => 'روکا ہوا';

  @override
  String get alertsFrequencyInstant => 'فوری';

  @override
  String get alertsFrequencyDaily => 'روزانہ';

  @override
  String get alertsFrequencyWeekly => 'ہفتہ وار';

  @override
  String get alertsFrequencyOff => 'بند';

  @override
  String get alertsFrequencyUnknown => 'نامعلوم';

  @override
  String get alertsFrequencyInstantDesc => 'مماثل اشتہار آتے ہی اطلاع دیں۔';

  @override
  String get alertsFrequencyDailyDesc => 'ہر روز ایک خلاصہ۔';

  @override
  String get alertsFrequencyWeeklyDesc => 'ہر ہفتے ایک خلاصہ۔';

  @override
  String get alertsFrequencyOffDesc => 'روکا ہوا — کوئی اطلاع نہیں بھیجی جاتی۔';

  @override
  String get alertsViewMatches => 'نتائج دیکھیں';

  @override
  String get alertsShowOnMap => 'نقشہ';

  @override
  String get alertsRename => 'نام بدلیں';

  @override
  String get alertsRenameTitle => 'الرٹ کا نام بدلیں';

  @override
  String get alertsNameFieldLabel => 'الرٹ کا نام';

  @override
  String get alertsDelete => 'حذف کریں';

  @override
  String get alertsDeleteTitle => 'محفوظ شدہ تلاش حذف کریں؟';

  @override
  String get alertsDeleteMessage =>
      'آپ کو اس تلاش کے لیے الرٹس ملنا بند ہو جائیں گے۔';

  @override
  String get alertsSave => 'محفوظ کریں';

  @override
  String get alertsCancel => 'منسوخ کریں';

  @override
  String get alertsEmptyTitle => 'کوئی محفوظ شدہ تلاش الرٹ نہیں ہے';

  @override
  String get alertsEmptySubtitle =>
      'فوری الرٹس حاصل کرنے کے لیے دریافت یا براؤز میں فلٹر لگائیں اور تلاش محفوظ کریں پر ٹیپ کریں۔';

  @override
  String get alertsExploreMap => 'نقشہ دیکھیں';

  @override
  String get alertsLoadError => 'محفوظ شدہ تلاشیں لوڈ نہیں ہو سکیں';

  @override
  String get alertsUpdateError => 'الرٹ اپ ڈیٹ نہیں ہو سکا';

  @override
  String get alertsRetry => 'دوبارہ کوشش کریں';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'پولیگون علاقے کا پیش نظارہ ($count نکات)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'علاقے کا پیش نظارہ';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI اسسٹنٹ';

  @override
  String get assistantComposerHint =>
      'لسٹنگز، مناسب قیمتوں یا آفرز کے بارے میں پوچھیں...';

  @override
  String get assistantSend => 'بھیجیں';

  @override
  String get assistantStop => 'روکیں';

  @override
  String get assistantAskAiTitle => 'AI سے پوچھیں';

  @override
  String get assistantAskAiSubtitle =>
      'آپ کے فعال موڈ، لوکیشن اور زبان سے باخبر۔';

  @override
  String get assistantListingContextPrefix => 'لسٹنگ:';

  @override
  String get assistantClearScope => 'صاف کریں';

  @override
  String get assistantApprovalRequired => 'منظوری درکار ہے';

  @override
  String get assistantApprove => 'منظور کریں';

  @override
  String get assistantReject => 'مسترد کریں';

  @override
  String get assistantApproved => 'منظور شدہ';

  @override
  String get assistantRejected => 'مسترد شدہ';

  @override
  String get assistantToolRunning => 'جاری ہے...';

  @override
  String get assistantToolDone => 'مکمل';

  @override
  String get assistantToolFailed => 'ناکام';

  @override
  String get assistantViewListing => 'دیکھیں';

  @override
  String get assistantRetry => 'دوبارہ کوشش کریں';

  @override
  String get assistantStreaming => 'سوچ رہا ہے...';

  @override
  String get assistantSendOfferLabel => 'آفر بھیجیں';

  @override
  String get assistantAskSellerLabel => 'فروخت کنندہ سے سوال پوچھیں';

  @override
  String get assistantDefaultFairDealsLabel => 'قریبی مناسب ڈیلز';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'مجھے ابھی میرے قریب بہترین ڈیل والی لسٹنگز دکھائیں۔';

  @override
  String get assistantDefaultCompareLabel => 'بہترین آپشنز کا موازنہ کریں';

  @override
  String get assistantDefaultComparePrompt =>
      'قیمت اور قدر کے لحاظ سے اس موڈ میں سرفہرست 3 لسٹنگز کا موازنہ کریں۔';

  @override
  String get assistantDefaultDraftOfferLabel => 'آفر کا مسودہ بنائیں';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'مجھے اپنی پسند کی لسٹنگ کے لیے ایک مناسب آفر تیار کرنے میں مدد کریں۔';

  @override
  String get browseFilters => 'فلٹرز';

  @override
  String get browseSort => 'ترتیب';

  @override
  String get browseMapView => 'نقشہ';

  @override
  String get browseResetAll => 'سب ری سیٹ کریں';

  @override
  String get browseAllCategories => 'سب';

  @override
  String get browseGridTooltip => 'گرڈ ویو';

  @override
  String get browseListTooltip => 'لسٹ ویو';

  @override
  String get browseEmptyTitle => 'ان فلٹرز کے مطابق کوئی نتیجہ نہیں ملا';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'اس وقت $radiusKm km کے اندر کوئی لسٹنگ نہیں ملی۔';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'اس وقت $areaLabel میں کوئی لسٹنگ نہیں ملی۔';
  }

  @override
  String get browseAllIndiaLabel => 'پورا بھارت';

  @override
  String get browseWidenRadius => 'علاقہ بڑھائیں';

  @override
  String get browseClearFilters => 'فلٹرز صاف کریں';

  @override
  String get browseRetry => 'دوبارہ کوشش کریں';

  @override
  String get browseRetryLoadMore => 'مزید لوڈ کرنے کی دوبارہ کوشش کریں';

  @override
  String get browseEndOfFeed => 'آپ نے تمام متعلقہ لسٹنگز دیکھ لی ہیں';

  @override
  String get browseOfflineBanner =>
      'آف لائن — محفوظ شدہ لسٹنگز دکھائی جا رہی ہیں';

  @override
  String get browseErrorLoading => 'اس وقت لسٹنگز لوڈ نہیں ہو سکیں';

  @override
  String get browseSelectCategoryHint =>
      'مزید خاص فلٹرز کے لیے ذیلی کیٹیگری منتخب کریں';

  @override
  String browseResultsCount(int count) {
    return '$count نتائج';
  }

  @override
  String get browseSortNewest => 'تازہ ترین';

  @override
  String get browseSortNearest => 'قریب ترین';

  @override
  String get browseSortPriceAsc => 'قیمت: کم سے زیادہ';

  @override
  String get browseSortPriceDesc => 'قیمت: زیادہ سے کم';

  @override
  String get browseSortRelevance => 'مطابقت';

  @override
  String get browseSortBestValue => 'بہترین قدر';

  @override
  String get browseSortMostSaved => 'سب سے زیادہ محفوظ شدہ';

  @override
  String get browseSortSubtitleBestValue =>
      'مناسب قیمت، فاصلے اور اعتماد کے لحاظ سے متوازن';

  @override
  String get browseSortSubtitleNewest =>
      'سب سے پہلے حال ہی میں پوسٹ کی گئی لسٹنگز';

  @override
  String get browseSortSubtitleNearest => 'سب سے پہلے قریب ترین لسٹنگز';

  @override
  String get browseSortSubtitlePriceAsc => 'سب سے پہلے کم قیمت والی لسٹنگز';

  @override
  String get browseSortSubtitlePriceDesc => 'سب سے پہلے زیادہ قیمت والی لسٹنگز';

  @override
  String get browseSortSubtitleRelevance =>
      'سب سے پہلے بہترین مطلوبہ الفاظ والی لسٹنگز';

  @override
  String get browseSortSubtitleMostSaved =>
      'خریداروں کی جانب سے سب سے زیادہ محفوظ شدہ';

  @override
  String get browseRailRecentlyViewed => 'حال ہی میں دیکھے گئے';

  @override
  String get browseRailBecauseYouSaved => 'آپ کے محفوظ کردہ کی بنیاد پر';

  @override
  String get browseReset => 'ری سیٹ';

  @override
  String get browseDistanceAndArea => 'فاصلہ اور علاقہ';

  @override
  String get browseOffAnyArea => 'بند (کوئی بھی علاقہ)';

  @override
  String get browseListingType => 'لسٹنگ کی قسم';

  @override
  String get browseListingTypeSale => 'فروخت';

  @override
  String get browseListingTypeRent => 'کرایہ';

  @override
  String get browseListingTypeFree => 'مفت';

  @override
  String get browseCondition => 'حالت';

  @override
  String get browseByCategory => 'کیٹیگری کے لحاظ سے براؤز کریں';

  @override
  String get browsePickSubCategoryHint =>
      'مزید مخصوص فلٹرز کے لیے ذیلی کیٹیگری منتخب کریں';

  @override
  String get browseApplyFilters => 'فلٹرز لاگو کریں';

  @override
  String get browseDistance => 'فاصلہ';

  @override
  String compareTitleWithCount(int count) {
    return 'موازنہ ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'معیار';

  @override
  String get compareDiffOnlyLabel => 'صرف فرق نمایاں کریں';

  @override
  String get compareCrossModeWarning =>
      'مختلف موڈز کی اشیاء کا موازنہ ہو رہا ہے — مشترکہ قیمت، فاصلہ اور اعتماد کے معیارات دکھائے جا رہے ہیں۔';

  @override
  String get compareMaxFourToast =>
      'ایک وقت میں زیادہ سے زیادہ 4 اشیاء کا موازنہ کیا جا سکتا ہے';

  @override
  String get compareCrossModeToast => 'مختلف موڈ سے چیز شامل کی گئی';

  @override
  String get compareCopyAiPrompt => 'AI پرامپٹ کاپی کریں';

  @override
  String get comparePromptCopied =>
      'Claude / ChatGPT کے لیے پرامپٹ کاپی ہو گیا';

  @override
  String get compareClearTray => 'صاف کریں';

  @override
  String get compareEmptyTitle =>
      'آمنے سامنے موازنے کے لیے 2 سے 4 لسٹنگز منتخب کریں';

  @override
  String get compareEmptySubtitle =>
      'یہاں شامل کرنے کے لیے کسی بھی لسٹنگ پر موازنے کے آئیکن کو ٹیپ کریں۔';

  @override
  String get compareBrowseListings => 'لسٹنگز دیکھیں';

  @override
  String get compareRetry => 'دوبارہ کوشش کریں';

  @override
  String get compareLoadError => 'موازنے کا جدول لوڈ نہیں ہو سکا';

  @override
  String get compareRowPrice => 'قیمت';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'فاصلہ';

  @override
  String get compareRowCondition => 'حالت';

  @override
  String get compareRowLocality => 'علاقہ';

  @override
  String get compareRowSeller => 'بیچنے والا';

  @override
  String get compareRowVerdict => 'مناسب قیمت';

  @override
  String get compareBestBadge => 'بہترین';

  @override
  String get compareSoldBadge => 'فروخت شدہ';

  @override
  String get dealsTitle => 'ڈیلز';

  @override
  String get dealsRoleAll => 'سب';

  @override
  String get dealsRoleBuying => 'خریداری';

  @override
  String get dealsRoleSelling => 'فروخت';

  @override
  String get dealsStatusOpen => 'کھلی';

  @override
  String get dealsStatusArchived => 'محفوظ شدہ';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'فلٹر: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count زیر التوا AI منظوریاں',
      one: '1 زیر التوا AI منظوری',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'جائزہ لیں';

  @override
  String get dealsEmptyAllTitle => 'ابھی کوئی گفتگو نہیں';

  @override
  String get dealsEmptyAllSubtitle =>
      'خریدنے یا بیچنے کے لیے کسی بھی قریبی لسٹنگ سے چیٹ شروع کریں۔';

  @override
  String get dealsEmptyBuying => 'ابھی خریداری کی کوئی چیٹ نہیں';

  @override
  String get dealsEmptySelling => 'ابھی فروخت کی کوئی چیٹ نہیں';

  @override
  String get dealsEmptyArchived => 'کوئی محفوظ شدہ چیٹ نہیں';

  @override
  String get dealsExploreNearby => 'قریبی دیکھیں';

  @override
  String get dealsArchivedToast => 'گفتگو محفوظ کر دی گئی';

  @override
  String get dealsUndo => 'واپس لیں';

  @override
  String get dealsArchive => 'چیٹ محفوظ کریں';

  @override
  String get dealsBlockUser => 'صارف کو بلاک کریں';

  @override
  String get dealsReport => 'رپورٹ کریں';

  @override
  String get dealsMarkSold => 'فروخت شدہ نشان زد کریں';

  @override
  String get dealsBlockedBanner => 'اب آپ اس گفتگو میں پیغام نہیں بھیج سکتے۔';

  @override
  String get dealsBlockConfirmTitle => 'کیا اس صارف کو بلاک کریں؟';

  @override
  String get dealsReportSubmitted => 'رپورٹ جمع کر دی گئی۔ شکریہ۔';

  @override
  String get dealsCancel => 'منسوخ کریں';

  @override
  String get dealsConfirm => 'تصدیق کریں';

  @override
  String get dealsSubmit => 'جمع کرائیں';

  @override
  String get dealsRetry => 'دوبارہ کوشش کریں';

  @override
  String get dealsTapToRetry => 'دوبارہ کوشش کے لیے ٹیپ کریں';

  @override
  String get dealsTypeMessageHint => 'پیغام لکھیں...';

  @override
  String get dealsTypingLabel => 'لکھ رہے ہیں...';

  @override
  String get dealsPhotoLabel => 'تصویر';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox پر محفوظ طریقے سے گفتگو شروع کریں';

  @override
  String get dealsScamWarningDefault =>
      'حفاظتی انتباہ: کبھی پیشگی رقم نہ دیں اور OTP یا ادائیگی کے QR شیئر نہ کریں۔';

  @override
  String get dealsLoadError => 'گفتگو لوڈ نہیں ہو سکی';

  @override
  String get dealsReconnecting => 'لائیو چیٹ دوبارہ جوڑی جا رہی ہے...';

  @override
  String get dealsQuickReplySeller1 => 'جی، ابھی دستیاب ہے!';

  @override
  String get dealsQuickReplySeller2 => 'آپ کب معائنہ کرنا چاہیں گے؟';

  @override
  String get dealsQuickReplySeller3 => 'تھوڑی بات چیت ہو سکتی ہے';

  @override
  String get dealsQuickReplySeller4 => 'قریبی عوامی مقام پر ملاقات ہو سکتی ہے';

  @override
  String get dealsQuickReplyBuyer1 => 'کیا یہ ابھی دستیاب ہے؟';

  @override
  String get dealsQuickReplyBuyer2 => 'آپ کی آخری قیمت کیا ہے؟';

  @override
  String get dealsQuickReplyBuyer3 => 'کیا ہم آج مل سکتے ہیں؟';

  @override
  String get dealsQuickReplyBuyer4 => 'کیا آپ مزید تصاویر شیئر کر سکتے ہیں؟';

  @override
  String get dealsAiApprovals => 'AI منظوریاں';

  @override
  String get dealsFocusAddedToast => 'اہم ڈیلز میں منتقل کر دیا گیا';

  @override
  String get dealsFocusRemovedToast => 'اہم ڈیلز سے ہٹا دیا گیا';

  @override
  String get dealsOutOfFocusAddedToast =>
      'کم توجہ والی ڈیلز میں منتقل کر دیا گیا';

  @override
  String get dealsOutOfFocusRemovedToast => 'تمام گفتگو میں واپس لایا گیا';

  @override
  String get dealsAllConversations => 'تمام گفتگو';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'اہم ڈیلز ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'اہم ڈیلز · یہاں پن کرنے کے لیے کسی بھی چیٹ پر ☆ ٹیپ کریں';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'کم توجہ والی ڈیلز ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'محفوظ ریلے کال تیار ہے ($scheme: ریلے)';
  }

  @override
  String get dealsOfferAmountLabel => 'پیشکش کی رقم (INR)';

  @override
  String get dealsOfferNoteLabel => 'تبادلے یا پک اپ کا نوٹ (اختیاری)';

  @override
  String get dealsNoSafeMeetSpots =>
      'اس مقام کے لیے ابھی محفوظ ملاقات کی جگہیں نہیں مل سکیں۔';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI کے ساتھ آپ کے مقام کے قریب محفوظ ملاقات کی جگہیں تلاش کی جا رہی ہیں...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'لسٹنگ کے علاقے کے قریب تجویز کردہ: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'آپ کے قریب تجویز کردہ: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'ملاقات کے نوٹس (اختیاری)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot ملاقات تجویز کریں';

  @override
  String get dealsIdVerified => 'شناخت تصدیق شدہ';

  @override
  String get dealsVerifiedDealer => 'تصدیق شدہ ڈیلر';

  @override
  String get dealsPhoneVerified => 'فون تصدیق شدہ';

  @override
  String get dealsMakeOffer => 'پیشکش کریں';

  @override
  String get dealsScheduleVisit => 'ملاقات طے کریں';

  @override
  String get dealsStageToggle => 'ڈیل کا مرحلہ';

  @override
  String get dealsIcsCopied => 'کیلنڈر دعوت (.ics) کلپ بورڈ پر کاپی ہو گئی';

  @override
  String get dealsSafetySummaryCopied =>
      'حفاظتی سفر کا خلاصہ شیئر کرنے کے لیے کاپی ہو گیا';

  @override
  String get dealsOfferAccepted => 'قبول شدہ';

  @override
  String get dealsOfferDeclined => 'مسترد شدہ';

  @override
  String get dealsOfferWithdrawn => 'واپس لی گئی';

  @override
  String get dealsOfferExpired => 'ختم شدہ';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours گھنٹے $minutes منٹ میں ختم';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes منٹ میں ختم';
  }

  @override
  String get dealsScamBannerTitle => 'محفوظ رہیں — کبھی پیشگی ادائیگی نہ کریں';

  @override
  String get dealsScamBannerBody =>
      'کبھی UPI پیشگی نہ بھیجیں، رقم وصول کرنے کے لیے ادائیگی کا QR اسکین نہ کریں، اور OTP کوڈ شیئر نہ کریں۔';

  @override
  String get dealsSpotPoliceAid => 'پولیس امدادی چوکی';

  @override
  String get dealsSpotMetro => 'میٹرو اسٹیشن';

  @override
  String get dealsSpotMall => 'شاپنگ مال';

  @override
  String get dealsSpotTechparkGate => 'ٹیک پارک گیٹ';

  @override
  String get dealsSpotFuelStation => 'پیٹرول پمپ';

  @override
  String get dealsSpotPublicLandmark => 'عوامی مقام';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters میٹر';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km km';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox حفاظتی سفر کا خلاصہ\n• چیز: $listingTitle\n• ملاقات: $counterpartyName\n• وقت: $formattedIst\n• مقام: $location$spotTag\n• حیثیت: $status\nحفاظتی یاد دہانی: عوامی/CCTV جگہوں پر ملیں۔ کبھی UPI پیشگی نہ دیں اور نہ OTP شیئر کریں۔';
  }

  @override
  String get dealsTimelineInquiry => 'معلومات';

  @override
  String get dealsTimelineNegotiating => 'بات چیت';

  @override
  String get dealsTimelineVisitScheduled => 'ملاقات طے';

  @override
  String get dealsTimelineAgreed => 'طے شدہ';

  @override
  String get dealsTimelineCompleted => 'مکمل';

  @override
  String get dealsChatOnly => 'صرف چیٹ';

  @override
  String get dealsMaskedCall => 'محفوظ کال';

  @override
  String get dealsCallsDisabledSemantics => 'کالز بند ہیں — صرف چیٹ موڈ';

  @override
  String get dealsMaskedCallSemantics => 'رازداری سے محفوظ کال کریں';

  @override
  String get dealsSafetyWarningLabel => 'حفاظتی انتباہ';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'ڈیل کی پیش رفت کا مرحلہ: $stage';
  }

  @override
  String get dealsTimelineTitle => 'ڈیل ٹائم لائن';

  @override
  String get dealsCancelled => 'منسوخ شدہ';

  @override
  String get dealsOfferDraft => 'مسودہ پیشکش';

  @override
  String get dealsOfferYours => 'آپ کی پیشکش';

  @override
  String get dealsOfferReceived => 'موصول شدہ پیشکش';

  @override
  String get dealsOfferSend => 'پیشکش بھیجیں';

  @override
  String get dealsOfferAccept => 'قبول کریں';

  @override
  String get dealsOfferCounter => 'جوابی پیشکش';

  @override
  String get dealsOfferDecline => 'مسترد کریں';

  @override
  String get dealsOfferWithdraw => 'واپس لیں';

  @override
  String get dealsVisitConfirmed => 'تصدیق شدہ';

  @override
  String get dealsVisitNoShow => 'حاضر نہیں ہوئے';

  @override
  String get dealsVisitCompleted => 'مکمل';

  @override
  String get dealsVisitRescheduled => 'دوبارہ طے شدہ';

  @override
  String get dealsVisitProposed => 'تجویز کردہ';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'منتخب SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'تصدیق کے بعد مکمل پتہ ظاہر کیا جاتا ہے';

  @override
  String get dealsPrivacyHidden => 'ملاقات کی تصدیق تک مکمل پتہ چھپا رہتا ہے';

  @override
  String get dealsVisitScheduleLabel => 'ملاقات کا شیڈول';

  @override
  String get dealsVisitScheduledTitle => 'طے شدہ ملاقات';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'وجہ: $reason';
  }

  @override
  String get dealsVisitConfirm => 'ملاقات کی تصدیق کریں';

  @override
  String get dealsVisitReschedule => 'وقت تبدیل کریں';

  @override
  String get dealsVisitAddToCalendar => 'کیلنڈر میں شامل کریں (.ics)';

  @override
  String get dealsVisitShareSafety => 'حفاظتی سفر شیئر کریں';

  @override
  String get exploreListView => 'لسٹ ویو';

  @override
  String get exploreSearchThisArea => 'اس علاقے میں تلاش کریں';

  @override
  String get exploreMoreFilters => 'مزید';

  @override
  String get exploreAllSubCategories => 'سب';

  @override
  String get exploreMyLocation => 'میرا مقام';

  @override
  String get exploreRadiusTitle => 'تلاش کا فاصلہ اور علاقہ';

  @override
  String get exploreApplyRadius => 'لاگو کریں';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'پورا بھارت';

  @override
  String get exploreStateScopeLabel => 'ریاست';

  @override
  String get exploreSelectStateHint => 'ریاست منتخب کریں';

  @override
  String get exploreHideBannerTooltip => 'چھپائیں';

  @override
  String get exploreSearchAllIndia => 'پورے بھارت میں تلاش کریں';

  @override
  String exploreWidenToKm(int km) {
    return '$km km تک وسعت دیں';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'آف لائن — محفوظ شدہ علاقہ دکھایا جا رہا ہے';

  @override
  String get exploreEmptyTitle => 'اس وقت اس علاقے میں کوئی اشتہار نہیں ہے';

  @override
  String get exploreClearFilters => 'فلٹرز صاف کریں';

  @override
  String exploreListingsInView(int count) {
    return 'اس منظر میں $count اشتہارات';
  }

  @override
  String get exploreExactPlotBoundary => 'پلاٹ کی درست حد';

  @override
  String get exploreApproximatePrivacyRing => 'تقریبی مقام';

  @override
  String get exploreRetry => 'دوبارہ کوشش کریں';

  @override
  String get exploreErrorLoadingMap => 'اس وقت نقشے کے نتائج اپڈیٹ نہیں ہو سکے';

  @override
  String get exploreTechnoparkFallbackHint =>
      'ٹیکنوپارک کا علاقہ دکھایا جا رہا ہے';

  @override
  String get explorePriceVerdictGood => 'اچھی قیمت';

  @override
  String get explorePriceVerdictFair => 'مناسب قیمت';

  @override
  String get explorePriceVerdictHigh => 'زیادہ قیمت';

  @override
  String get explorePriceVerdictUnknown => 'کوئی اندازہ نہیں';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'اپنے مقام پر مرکز کرنے کے لیے آلے کا لوکیشن (GPS) آن کریں۔';

  @override
  String get exploreGpsPermissionBlocked =>
      'اپنے قریب اشتہارات دیکھنے کے لیے لوکیشن کی اجازت دیں۔';

  @override
  String get exploreGpsAcquireFailed => 'اس وقت GPS سگنل حاصل نہیں ہو سکا۔';

  @override
  String get exploreSettings => 'سیٹنگز';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'ابھی اس مقام کے لیے محفوظ ملاقات کی جگہیں نہیں مل سکیں۔';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI کی مدد سے آپ کے مقام کے قریب محفوظ ملاقات کی جگہیں تلاش کی جا رہی ہیں...';

  @override
  String get exploreLassoAreaApplied =>
      'تلاش میں حسبِ ضرورت منتخب علاقہ لاگو کر دیا گیا';

  @override
  String get exploreClusterFree => 'مفت';

  @override
  String get exploreDistance => 'فاصلہ';

  @override
  String get exploreHeatmap => 'ہیٹ میپ';

  @override
  String get exploreDrawArea => 'علاقہ بنائیں';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI سے پوچھیں';

  @override
  String get exploreZoomToPlot => 'پلاٹ پر زوم کریں';

  @override
  String get exploreZoomToAd => 'اشتہار پر زوم کریں';

  @override
  String get exploreZoomBack => 'واپس زوم آؤٹ کریں';

  @override
  String get exploreZoomInBannerTitle =>
      'اس وسیع علاقے میں بہت زیادہ اشتہارات ہیں';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount میں سے $shownCount اشتہارات دکھائے جا رہے ہیں۔ تمام اشتہارات درست طریقے سے دیکھنے کے لیے زوم ان کریں۔';
  }

  @override
  String get exploreDismiss => 'بند کریں';

  @override
  String get exploreZoomIn => 'زوم ان کریں';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'سب دیکھیں ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'قیمتوں کا ہیٹ میپ';

  @override
  String get exploreHeatmapLow => 'کم';

  @override
  String get exploreHeatmapHigh => 'زیادہ';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'رازداری کے لیے $suppressedCount علاقے چھپائے گئے (< $threshold تقابلی اشتہارات)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'صرف ان حصوں کے لیے دکھایا گیا ہے جہاں $threshold+ تقابلی اشتہارات ہیں';
  }

  @override
  String get exploreHeatmapHideOverlay => 'اوورلے چھپائیں';

  @override
  String get exploreHeatmapShowOverlay => 'اوورلے دکھائیں';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'علاقہ منتخب کر لیا گیا ($count نکات)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'نقشے پر علاقہ بنائیں ($count نکات)';
  }

  @override
  String get exploreLassoUndo => 'واپس کریں';

  @override
  String get exploreLassoCloseShape => 'شکل بند کریں';

  @override
  String get exploreLassoClear => 'صاف کریں';

  @override
  String get exploreLassoSaveArea => 'یہ علاقہ محفوظ کریں';

  @override
  String get exploreSafeMeetSpotSemantics => 'ایک SafeMeetSpot منتخب کریں';

  @override
  String get exploreSafeMeetSpotHeader => 'آپ کے قریب SafeMeetSpots';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV یا سکیورٹی کی موجودگی والا روشن عوامی مقام منتخب کریں۔';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'اس فلٹر سے کوئی SafeMeetSpot مطابقت نہیں رکھتا۔';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'بند (نقشے کا علاقہ)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox میں لی گئی';

  @override
  String get listingNegotiable => 'قابلِ بات چیت';

  @override
  String get listingOpenToExchange => 'تبادلے کے لیے تیار';

  @override
  String get listingSoldBanner =>
      'یہ چیز فروخت ہو چکی ہے۔ نیچے ملتی جلتی لسٹنگز دیکھیں۔';

  @override
  String get listingReservedBanner => 'یہ لسٹنگ فی الحال محفوظ (ریزرو) ہے۔';

  @override
  String get listingUnavailableTitle => 'یہ لسٹنگ اب دستیاب نہیں ہے';

  @override
  String get listingBrowseNearby => 'قریب کی لسٹنگز دیکھیں';

  @override
  String get listingRetry => 'دوبارہ کوشش کریں';

  @override
  String get listingApproxLocationCaption =>
      'تقریبی علاقہ — بیچنے والے کی حفاظت کے لیے درست پتہ پوشیدہ ہے';

  @override
  String get listingPlotBoundaryCaption => 'پلاٹ کی حدود کا خاکہ';

  @override
  String get listingSpecificationsTitle => 'تفصیلات';

  @override
  String get listingDescriptionTitle => 'وضاحت';

  @override
  String get listingSimilarListingsTitle => 'ملتی جلتی لسٹنگز';

  @override
  String get listingSellerCardTitle => 'بیچنے والا';

  @override
  String get listingViewProfile => 'پروفائل دیکھیں';

  @override
  String get listingChatWithSeller => 'بیچنے والے سے چیٹ کریں';

  @override
  String get listingSave => 'محفوظ کریں';

  @override
  String get listingSaved => 'محفوظ شدہ';

  @override
  String get listingReport => 'لسٹنگ رپورٹ کریں';

  @override
  String get listingReportSubmitted => 'رپورٹ جمع ہو گئی۔ شکریہ۔';

  @override
  String get listingCancel => 'منسوخ کریں';

  @override
  String get listingSubmit => 'جمع کریں';

  @override
  String get listingDetailsOptional => 'اضافی تفصیلات (اختیاری)';

  @override
  String get listingAreaConverterTitle => 'رقبہ اور فی اکائی قیمت';

  @override
  String get listingEmiEstimatorTitle => 'تخمینی EMI کیلکولیٹر';

  @override
  String get listingEmiMonthlyLabel => 'ماہانہ EMI';

  @override
  String get listingDownPaymentLabel => 'ڈاؤن پیمنٹ';

  @override
  String get listingInterestRateLabel => 'شرح سود';

  @override
  String get listingTenureLabel => 'مدت';

  @override
  String get listingGadgetCalloutsTitle => 'اہم خصوصیات';

  @override
  String get listingBatteryHealth => 'بیٹری کی صحت';

  @override
  String get listingBillAvailable => 'اصل بل';

  @override
  String get listingBoxAvailable => 'اصل ڈبہ';

  @override
  String get listingWarrantyLabel => 'وارنٹی';

  @override
  String get listingPickupSizeLabel => 'پک اپ سائز';

  @override
  String get listingReasonScam => 'دھوکہ دہی / فراڈ';

  @override
  String get listingReasonMisleading => 'گمراہ کن تفصیلات';

  @override
  String get listingReasonOffensive => 'قابلِ اعتراض مواد';

  @override
  String get listingReasonOther => 'دیگر';

  @override
  String get listingAskQuestionTitle => 'عوامی سوال پوچھیں';

  @override
  String get listingAskQuestionHint =>
      'مثلاً: کیا اصل بل یا سروس ہسٹری دستیاب ہے؟';

  @override
  String get listingPostQuestion => 'سوال پوسٹ کریں';

  @override
  String get listingYou => 'آپ';

  @override
  String get listingReasonProhibitedItem => 'ممنوعہ چیز';

  @override
  String get listingReasonWrongCategory => 'غلط زمرہ';

  @override
  String get listingReasonDuplicate => 'ڈپلیکیٹ اشتہار';

  @override
  String get listingReasonAlreadySold => 'پہلے ہی فروخت شدہ';

  @override
  String get listingReportSheetSubtitle =>
      'کوئی وجہ منتخب کریں۔ رپورٹ شدہ اشتہارات فوراً آپ کی فیڈ سے چھپ جاتے ہیں۔';

  @override
  String get listingReportSubmitError =>
      'ابھی رپورٹ جمع نہیں ہو سکی۔ براہِ کرم دوبارہ کوشش کریں۔';

  @override
  String get listingReportSubmittedTitle => 'رپورٹ جمع ہو گئی';

  @override
  String get listingReportSubmittedHiddenBody =>
      'رپورٹ جمع ہو گئی — یہ اشتہار آپ کی فیڈ سے چھپا دیا گیا ہے۔';

  @override
  String get listingReportQuarantinedBody =>
      'حفاظتی جائزے کے لیے یہ اشتہار عارضی طور پر معطل کر دیا گیا ہے۔';

  @override
  String get listingBlockSellerError =>
      'ابھی بیچنے والے کو بلاک نہیں کیا جا سکا۔';

  @override
  String get listingBlockSeller => 'بیچنے والے کو بلاک کریں';

  @override
  String get listingDone => 'ہو گیا';

  @override
  String get listingSellerBlockedSnackbar =>
      'بیچنے والے کو بلاک کر دیا گیا۔ اب آپ کو ان کے اشتہارات نظر نہیں آئیں گے۔';

  @override
  String get listingFallbackBandExplanation =>
      'قریب کی ملتی جلتی لسٹنگز سے اندازہ لگایا گیا۔';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'کل قیمت: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'کل قیمت: $qty کے لیے $exactTotal';
  }

  @override
  String get listingAskAi => 'AI سے پوچھیں';

  @override
  String listingSellerSoldCount(int count) {
    return '$count فروخت';
  }

  @override
  String get listingPhoneVerified => 'فون تصدیق شدہ';

  @override
  String get listingEmailVerified => 'ای میل تصدیق شدہ';

  @override
  String get listingIdVerified => 'شناخت تصدیق شدہ';

  @override
  String get listingVerifiedDealer => 'تصدیق شدہ ڈیلر';

  @override
  String get listingVerified => 'تصدیق شدہ';

  @override
  String get listingFairPriceWhy => 'کیوں؟';

  @override
  String get listingFairPriceWhyTitle => 'اس قیمت کا اندازہ کیسے لگایا جاتا ہے';

  @override
  String listingFairPriceComparables(int count) {
    return '$count ملتی جلتی لسٹنگز';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km دائرہ';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'پچھلے $days دن';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'درمیانی قیمت: $median';
  }

  @override
  String get listingGotIt => 'سمجھ گیا';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'قیمت کی تاریخ ($count)';
  }

  @override
  String get listingPriceEventListed => 'لسٹ کیا گیا';

  @override
  String get listingPriceEventDropped => 'قیمت کم ہوئی';

  @override
  String get listingPriceEventRaised => 'قیمت بڑھی';

  @override
  String get listingPriceEventRelisted => 'دوبارہ لسٹ کیا گیا';

  @override
  String get listingPriceEventStatusUpdated => 'اسٹیٹس اپ ڈیٹ ہوا';

  @override
  String listingQaTitle(int count) {
    return 'عوامی سوال و جواب ($count)';
  }

  @override
  String get listingQaEmpty =>
      'ابھی کوئی سوال نہیں ہے۔ بیچنے والے سے عوامی سوال پوچھیں۔';

  @override
  String get listingQaOwnerBadge => 'مالک';

  @override
  String get listingQaAskButton => 'سوال پوچھیں';

  @override
  String get listingInspectedBadge => 'معائنہ شدہ';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score چیک پوائنٹس پاس ہوئے';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'پارٹنر: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'معائنہ رپورٹ دیکھیں';

  @override
  String get meHubTitle => 'میں';

  @override
  String get meGuestTitle => 'Sell-Ox میں خوش آمدید';

  @override
  String get meGuestSubtitle =>
      'اشتہارات پوسٹ کرنے، قیمت میں کمی پر نظر رکھنے اور محفوظ چیٹ کے لیے سائن ان کریں۔';

  @override
  String get meSignInCta => 'سائن ان کریں / اکاؤنٹ بنائیں';

  @override
  String get meEditProfile => 'ترمیم کریں';

  @override
  String get meEditProfileTitle => 'پروفائل میں ترمیم کریں';

  @override
  String get meDisplayNameLabel => 'دکھایا جانے والا نام';

  @override
  String get meSave => 'محفوظ کریں';

  @override
  String get meCancel => 'منسوخ کریں';

  @override
  String get meViewPublicProfile => 'خریداروں کی نظر سے دیکھیں';

  @override
  String get mePhoneVerified => 'فون';

  @override
  String get meEmailVerified => 'ای میل';

  @override
  String get meIdVerified => 'شناخت تصدیق شدہ';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge =>
      'اشتہارات شائع کرنے کے لیے موبائل نمبر کی تصدیق کریں';

  @override
  String get meStatActive => 'فعال';

  @override
  String get meStatSold => 'فروخت شدہ';

  @override
  String get meStatRating => 'ریٹنگ';

  @override
  String get meStatAvgReply => 'اوسط جواب';

  @override
  String get meStatViews => 'مناظر';

  @override
  String get meStatChats => 'چیٹس';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit میں سے $used فعال اشتہارات استعمال ہوئے';
  }

  @override
  String get meQuotaFull =>
      'فعال اشتہارات کی حد پوری ہو گئی — کسی چیز کو فروخت شدہ نشان زد کریں یا اپ گریڈ کریں';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP آن لائن · $pats PATs · آج $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude یا Gemini کو جوڑنے کے لیے ٹیپ کریں';

  @override
  String mePendingActions(int count) {
    return '$count منظوری کے منتظر';
  }

  @override
  String get meTileListings => 'میرے اشتہارات';

  @override
  String get meTileReferrals => 'ریفر کریں اور مفت بوسٹ حاصل کریں';

  @override
  String get meTileSaved => 'محفوظ شدہ';

  @override
  String get meTileAlerts => 'الرٹس';

  @override
  String get meTileAi => 'اپنا AI جوڑیں';

  @override
  String get meTileVerification => 'تصدیق';

  @override
  String get meTileNotifications => 'اطلاعات';

  @override
  String get meTileSettings => 'ترتیبات';

  @override
  String get meTileAssistant => 'AI اسسٹنٹ';

  @override
  String get meTileAgentApprovals => 'ایجنٹ ایکشن کی منظوریاں';

  @override
  String get meReferralBannerTitle => 'ریفر کریں اور مفت اشتہار بوسٹ حاصل کریں';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'ماہانہ حد: $monthlyLimit اشتہارات (فی دوست +5) · $boostCredits مفت 5 روزہ بوسٹ';
  }

  @override
  String get meMyListingsTitle => 'میرے اشتہارات';

  @override
  String get meNewListing => 'نیا اشتہار';

  @override
  String get meRetry => 'دوبارہ کوشش کریں';

  @override
  String get meLoadError => 'اشتہارات لوڈ نہیں ہو سکے';

  @override
  String get meActionFailed => 'عمل ناکام ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔';

  @override
  String get meStatusActive => 'فعال';

  @override
  String get meStatusDraft => 'ڈرافٹ';

  @override
  String get meStatusPendingReview => 'جائزے کے منتظر';

  @override
  String get meStatusPaused => 'موخر';

  @override
  String get meStatusReserved => 'محفوظ کردہ';

  @override
  String get meStatusSold => 'فروخت شدہ';

  @override
  String get meStatusExpired => 'میعاد ختم';

  @override
  String get meStatusRemoved => 'ہٹا دیا گیا';

  @override
  String get meStatusRejected => 'مسترد شدہ';

  @override
  String get meStatusUnknown => 'نامعلوم';

  @override
  String get meEmptyActive => 'ابھی کوئی فعال اشتہار نہیں';

  @override
  String get meEmptyDraft => 'کوئی ڈرافٹ محفوظ نہیں';

  @override
  String get meEmptyPendingReview => 'جائزے میں کچھ نہیں ہے';

  @override
  String get meEmptyPaused => 'کوئی موخر اشتہار نہیں';

  @override
  String get meEmptyReserved => 'کوئی محفوظ کردہ اشتہار نہیں';

  @override
  String get meEmptySold =>
      'جو چیزیں آپ فروخت شدہ نشان زد کرتے ہیں وہ یہاں نظر آتی ہیں';

  @override
  String get meEmptyExpired => 'کوئی میعاد ختم اشتہار نہیں';

  @override
  String get meEmptyDefault => 'کوئی اشتہار نہیں ملا';

  @override
  String meExpiresInDays(int days) {
    return '$days دن میں میعاد ختم ہو گی';
  }

  @override
  String get meActionEdit => 'ترمیم کریں';

  @override
  String get meActionPublish => 'شائع کریں';

  @override
  String get meActionPause => 'روکیں';

  @override
  String get meActionResume => 'دوبارہ شروع کریں';

  @override
  String get meActionReserve => 'ریزرو کریں';

  @override
  String get meActionMarkSold => 'فروخت شدہ نشان زد کریں';

  @override
  String get meActionRenew => 'تجدید کریں';

  @override
  String get meActionRelist => 'دوبارہ فہرست کریں';

  @override
  String get meActionReleaseReservation => 'ریزرویشن ختم کریں';

  @override
  String get meActionDuplicate => 'نقل بنائیں';

  @override
  String get meActionDelete => 'حذف کریں';

  @override
  String get meActionBoost => 'بوسٹ کریں';

  @override
  String get meMarkSoldTitle => 'اشتہار کو فروخت شدہ نشان زد کریں';

  @override
  String get meSoldOutsideOption => 'Sell-Ox کے باہر فروخت ہوا';

  @override
  String get meSoldPriceLabel => 'فروخت کی قیمت (₹، اختیاری)';

  @override
  String get meConfirmMarkSold => 'فروخت کی تصدیق کریں';

  @override
  String get meDeleteTitle => 'کیا یہ اشتہار حذف کریں؟';

  @override
  String get meDeleteMessage => 'یہ اشتہار تلاش اور نقشے سے ہٹا دیا جائے گا۔';

  @override
  String get meBatchDraftsButton => 'بیچ ڈرافٹس';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title کے لیے $days دن کا مفت ریفرل بوسٹ فعال ہو گیا!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'ادا شدہ بوسٹ چیک آؤٹ جلد آ رہا ہے — مفت بوسٹ حاصل کرنے کے لیے دوستوں کو مدعو کریں۔';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count ڈیلر ڈرافٹس بنائے گئے';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'ریفرل کوڈ $code کاپی ہو گیا!';
  }

  @override
  String get meReferralCodeInvalid =>
      'درست ریفرل کوڈ درج کریں (مثلاً SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'ریفرل کوڈ کامیابی سے لاگو ہو گیا!';

  @override
  String get meReferralCodeApplyError => 'ریفرل کوڈ لاگو نہیں ہو سکا۔';

  @override
  String get meReferralLoadError => 'ریفرل انعامات لوڈ نہیں ہو سکے';

  @override
  String get meReferralMilestonesTitle => '3 مراحل پر مشتمل انعامی ہدف';

  @override
  String get meReferralRecentTitle => 'حالیہ ریفرلز';

  @override
  String get meReferralHeroTitle =>
      'دوستوں کو مدعو کریں اور مفت بوسٹ حاصل کریں';

  @override
  String get meReferralHeroSubtitle =>
      'جب آپ کے دوست Sell-Ox میں شامل ہو کر اپنے فون کی تصدیق کریں گے، تو آپ کو فی دوست +5 اشتہارات/ماہ (255 تک) اور ہر تیسرے دوست پر 3 مفت 5 روزہ بوسٹ ملیں گے!';

  @override
  String get meReferralYourCodeLabel => 'آپ کا ریفرل کوڈ';

  @override
  String get meReferralCopyCode => 'کوڈ کاپی کریں';

  @override
  String get meReferralShareInviteLink => 'دعوتی لنک شیئر کریں';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp پر شیئر کریں';

  @override
  String get meReferralLiveRewardsTitle => 'آپ کے لائیو انعامات';

  @override
  String get meReferralMonthlyAdLimitLabel => 'ماہانہ اشتہار کی حد';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / ماہ';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '+$bonus/ماہ بونس $expiry تک فعال';
  }

  @override
  String get meReferralBaseLimitSubtitle => '5 اشتہارات / ماہ + فی دوست 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'مفت $days روزہ بوسٹ کریڈٹس';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count دستیاب';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return 'کل $total میں سے';
  }

  @override
  String get meReferralVerifiedLabel => 'تصدیق شدہ ریفرلز';

  @override
  String meReferralJoinedCount(int count) {
    return '$count شامل ہوئے';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count فون تصدیق کے منتظر';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'فون سے تصدیق شدہ دوست';

  @override
  String get meReferralClaimTitle => 'دوست کا ریفرل کوڈ استعمال کریں';

  @override
  String get meReferralClaimSubtitle =>
      'اپنے دوست کی طرف سے بھیجا گیا SX-XXXXXX دعوتی کوڈ درج کریں۔';

  @override
  String get meReferralCodeFieldLabel => 'ریفرل کوڈ';

  @override
  String get meReferralApplyCode => 'کوڈ لاگو کریں';

  @override
  String meReferralReferredWith(String code) {
    return 'اس کوڈ سے ریفر کیا گیا: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'کھل گیا ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'جاری ہے ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'بند ہے';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'مرحلہ $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry تک فعال';
  }

  @override
  String get meReferralStatusVerified => 'تصدیق شدہ';

  @override
  String get meReferralStatusPendingPhone => 'فون تصدیق باقی';

  @override
  String get meBoostPlan3d => '3 دن کا بوسٹ';

  @override
  String get meBoostPlan7d => '7 دن کا بوسٹ';

  @override
  String get meBoostPlanTop7d => 'ٹاپ سلاٹ (7 دن)';

  @override
  String get meComingSoon => 'جلد آ رہا ہے';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'پروموٹ شدہ اشتہارات فی صفحہ زیادہ سے زیادہ <= $maxPerPage تک محدود ہیں۔';
  }

  @override
  String get mePromoted => 'پروموٹ شدہ';

  @override
  String get meBoostListing => 'اشتہار بوسٹ کریں';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'ادا شدہ بوسٹ چیک آؤٹ · جلد آ رہا ہے';

  @override
  String mePriceDropTitle(String amount) {
    return 'مزید خریداروں تک پہنچنے کے لیے قیمت $amount کم کریں';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'تجویز کردہ: $suggested • $watchers واچرز کو اطلاع دیتا ہے۔';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'تجویز کردہ قیمت: $suggested';
  }

  @override
  String get mePriceDropApply => 'قیمت میں کمی لاگو کریں';

  @override
  String get mePriceDropDismiss => 'رد کریں';

  @override
  String meReferralBoostTitle(int days) {
    return '$days دن کا مفت ریفرل بوسٹ';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'دوستوں کو ریفر کر کے 5 مفت 5 روزہ اشتہار بوسٹ حاصل کریں!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'مفت · 1 بوسٹ کریڈٹ استعمال ہوتا ہے · $available باقی';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'آپ کے اشتہار کو پورے $days دن کے لیے سنہری پروموٹ شدہ بیج اور براؤز اور تلاش میں سب سے اوپر مقام ملتا ہے۔';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days دن کا مفت بوسٹ فعال کریں';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'مقامی سطح پر سب سے زیادہ نمائش کے ساتھ 5 مفت 5 روزہ پروموٹ شدہ بوسٹ حاصل کرنے کے لیے 3 تصدیق شدہ دوستوں کو ریفر کریں۔';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 دوست ریفر کیے گئے';
  }

  @override
  String get meReferralBoostShareNow => 'دعوتی لنک ابھی شیئر کریں';

  @override
  String get meReferralBoostViewMilestones => 'ریفرل مراحل دیکھیں';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'ادا شدہ بوسٹ پلانز (3 دن / 7 دن / ٹاپ سلاٹ)';

  @override
  String get meBatchQueueSemantics => 'ڈیلر بیچ ڈرافٹ جائزہ قطار';

  @override
  String get meBatchQueueTitle => 'بیچ ڈرافٹ قطار';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'بیچ امپورٹ فی جمع کرانے پر زیادہ سے زیادہ <= $max ڈرافٹس تک محدود ہے ($total لوڈ کیے گئے)۔ جاری رکھنے کے لیے $excess ہٹا دیں۔';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count منتخب';
  }

  @override
  String get meBatchQueueClearSelection => 'انتخاب صاف کریں';

  @override
  String get meBatchQueueSelectAll => 'تمام درست منتخب کریں';

  @override
  String meBatchQueueMore(int count) {
    return 'قطار میں +$count مزید ڈرافٹس';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count ڈرافٹس بنائیں';
  }

  @override
  String get meFunnelWindow7d => '7 دن';

  @override
  String get meFunnelWindow30d => '30 دن';

  @override
  String get meFunnelWindow90d => '90 دن';

  @override
  String get meFunnelStageViews => 'مناظر';

  @override
  String get meFunnelStageSaves => 'محفوظ شدہ';

  @override
  String get meFunnelStageChats => 'چیٹس';

  @override
  String get meFunnelStageOffers => 'پیشکشیں';

  @override
  String get meFunnelStageDeals => 'سودے';

  @override
  String get meFunnelSemantics => 'فروخت کنندہ فنل تجزیہ';

  @override
  String get meFunnelTitle => 'فروخت کنندہ فنل';

  @override
  String get notifTitle => 'اطلاعات';

  @override
  String get notifMarkAllRead => 'سب پڑھے ہوئے نشان زد کریں';

  @override
  String get notifFilterAll => 'سب';

  @override
  String get notifFilterUnread => 'صرف نہ پڑھے ہوئے';

  @override
  String get notifEmptyTitle => 'آپ نے تمام اطلاعات دیکھ لی ہیں!';

  @override
  String get notifEmptySubtitle =>
      'محفوظ شدہ تلاشوں، پیشکشوں اور چیٹس کے الرٹس یہاں نظر آتے ہیں۔';

  @override
  String get notifLoadError => 'اطلاعات تازہ نہیں ہو سکیں';

  @override
  String get notifMarkAllError => 'اطلاعات کو پڑھا ہوا نشان زد نہیں کیا جا سکا';

  @override
  String get notifRetry => 'دوبارہ کوشش کریں';

  @override
  String get notifActionOpenChat => 'چیٹ کھولیں';

  @override
  String get notifActionViewOffer => 'پیشکش دیکھیں';

  @override
  String get notifActionViewVisit => 'ملاقات دیکھیں';

  @override
  String get notifActionReviewAction => 'کارروائی کا جائزہ لیں';

  @override
  String get notifActionViewListing => 'اشتہار دیکھیں';

  @override
  String get notifActionViewAlerts => 'الرٹس دیکھیں';

  @override
  String get notifActionViewReview => 'جائزہ دیکھیں';

  @override
  String get notifActionSecuritySettings => 'سیکیورٹی سیٹنگز';

  @override
  String get notifActionViewDetails => 'تفصیلات دیکھیں';

  @override
  String savedTitle(int count) {
    return 'محفوظ شدہ ($count)';
  }

  @override
  String get savedCompareToggle => 'موازنہ';

  @override
  String get savedAlertsTooltip => 'الرٹس';

  @override
  String get savedToggleLayoutTooltip => 'لے آؤٹ بدلیں';

  @override
  String get savedCompareBanner =>
      'آمنے سامنے موازنے کے لیے 2–4 لسٹنگز منتخب کریں';

  @override
  String savedCompareCta(int count) {
    return 'موازنہ ($count)';
  }

  @override
  String get savedCompareMaxToast =>
      'زیادہ سے زیادہ 4 لسٹنگز کا موازنہ کیا جا سکتا ہے';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'محفوظ کرنے کے بعد -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'پہلے $formatted';
  }

  @override
  String get savedStatusSold => 'فروخت شدہ';

  @override
  String get savedStatusExpired => 'مدت ختم';

  @override
  String get savedStatusRemoved => 'ہٹا دیا گیا';

  @override
  String get savedFindSimilar => 'ملتی جلتی دیکھیں';

  @override
  String get savedRemove => 'ہٹائیں';

  @override
  String get savedRemovedToast => 'محفوظ شدہ سے ہٹا دیا گیا';

  @override
  String get savedUndo => 'واپس لائیں';

  @override
  String get savedUnwatchError => 'محفوظ شدہ آئٹم اپ ڈیٹ نہیں ہو سکا';

  @override
  String get savedEmptyTitle => 'ابھی کوئی محفوظ شدہ آئٹم نہیں ہے';

  @override
  String get savedEmptySubtitle =>
      'قیمت میں کمی ٹریک کرنے کے لیے کسی بھی لسٹنگ پر دل کو ٹیپ کریں۔';

  @override
  String get savedExploreNearby => 'قریب کی لسٹنگز دیکھیں';

  @override
  String get savedLoadError => 'محفوظ شدہ آئٹمز لوڈ نہیں ہو سکے';

  @override
  String get savedRetry => 'دوبارہ کوشش کریں';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'قیمت $original سے کم ہو کر $amount ($pct%) گر گئی';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'مخصوص علاقہ ($count پوائنٹس)';
  }

  @override
  String get savedCustomArea => 'مخصوص علاقہ';

  @override
  String get searchHint => '\"بنگلورو میں 45k سے کم iPhone 14\" آزمائیں';

  @override
  String get searchRecentSearches => 'حالیہ تلاشیں';

  @override
  String get searchClearAll => 'سب صاف کریں';

  @override
  String get searchNearbyLocalities => 'قریبی علاقے';

  @override
  String get searchTryExamples => 'منگلش اور ملیالم آزمائیں';

  @override
  String get searchViewOnMap => 'نقشے پر دیکھیں';

  @override
  String get searchOpenInBrowse => 'براؤز میں کھولیں';

  @override
  String get searchParsedFiltersLabel => 'سمجھے گئے فلٹرز';

  @override
  String get searchParseFallbackNotice =>
      'اسمارٹ تجزیہ دستیاب نہیں — کلیدی الفاظ کے نتائج دکھائے جا رہے ہیں';

  @override
  String get searchEditPriceTitle => 'زیادہ سے زیادہ قیمت تبدیل کریں';

  @override
  String get searchApply => 'لاگو کریں';

  @override
  String get searchRemoveLimit => 'حد ہٹائیں';

  @override
  String get searchCancel => 'منسوخ کریں';

  @override
  String get searchNoResultsTitle => 'کوئی ملتا جلتا اشتہار نہیں ملا';

  @override
  String get searchNoResultsSubtitle =>
      'کوئی فلٹر چپ ہٹانے یا تلاش کے الفاظ وسیع کرنے کی کوشش کریں۔';

  @override
  String get searchErrorLoading => 'تلاش کے نتائج لوڈ نہیں ہو سکے';

  @override
  String get searchRetry => 'دوبارہ کوشش کریں';

  @override
  String searchResultsCount(int count) {
    return '$count نتائج';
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
    return 'صوتی تلاش ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'کی بورڈ مائیک سے بولیں یا کسی فوری جملے پر ٹیپ کریں...';

  @override
  String get searchVoiceSample1 => 'بنگلورو میں 60k سے کم Activa';

  @override
  String get searchVoiceSample2 => 'ممبئی میں 45k سے کم iPhone 14';

  @override
  String get searchVoiceSample3 => 'کوچی میں 2 BHK کرایہ';

  @override
  String get searchActionLabel => 'تلاش کریں';

  @override
  String get searchPhotoSearchChip => 'تصویر سے تلاش';

  @override
  String get searchVisualAppBarTitle => 'تصویری تلاش';

  @override
  String get searchVisualOfflineBanner =>
      'تصویری تلاش کی سروس دستیاب نہیں — آن لائن ہونے پر دوبارہ کوشش کریں۔';

  @override
  String get searchVisualTakePhoto => 'تصویر کھینچیں';

  @override
  String get searchVisualFromGallery => 'گیلری سے';

  @override
  String get searchVisualTrySamples => 'نمونہ تصویری تلاشیں آزمائیں';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'تصویری مماثلتیں ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% مماثلت';
  }

  @override
  String get searchVisualEmptyTitle =>
      'قریب میں کوئی ملتا جلتا اشتہار نہیں ملا';

  @override
  String get searchVisualEmptySubtitle =>
      'کوئی اور زاویہ آزمائیں یا قریب کے تمام زمرے دیکھیں۔';

  @override
  String get searchVisualBrowseNearby => 'قریب میں دیکھیں';

  @override
  String get searchPhotoCardTitle => 'تصویر سے تلاش کریں';

  @override
  String get searchPhotoIdleSubtitle =>
      'قریب میں ملتی جلتی اشیاء تلاش کرنے کے لیے تصویر منتخب کریں';

  @override
  String get searchPhotoPickingSubtitle => 'فوٹو پکر کھل رہا ہے...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'تصویر کا تجزیہ کیا جا رہا ہے...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'ملتا ہوا زمرہ: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'تصویر ملاپ کے لیے تیار ہے';

  @override
  String get searchPhotoErrorSubtitle =>
      'تصویر کا تجزیہ نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں۔';

  @override
  String get searchPhotoClearTooltip => 'تصویر ہٹائیں';

  @override
  String get searchPhotoChooseButton => 'تصویر منتخب کریں';

  @override
  String get searchVoiceListening => 'سنا جا رہا ہے...';

  @override
  String get searchVoiceSwitchLanguage => 'آواز کی زبان تبدیل کریں';

  @override
  String get sellTitle => 'چیز فروخت کریں';

  @override
  String sellEditTitle(String code) {
    return '$code میں ترمیم کریں';
  }

  @override
  String get sellStepPhotos => 'تصاویر';

  @override
  String get sellStepSpecs => 'تفصیلات';

  @override
  String get sellStepLocation => 'مقام';

  @override
  String get sellStepPrice => 'قیمت';

  @override
  String get sellStepReview => 'جائزہ';

  @override
  String get sellPhoneGateTitle => 'پہلے اپنا فون نمبر تصدیق کریں';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox کو محفوظ رکھنے کے لیے، لسٹنگ بنانے سے پہلے فون OTP کی تصدیق ضروری ہے۔';

  @override
  String get sellVerifyNow => 'ابھی فون تصدیق کریں';

  @override
  String get sellPickModeTitle => 'زمرے کا انداز منتخب کریں';

  @override
  String get sellPickCategoryTitle => 'زمرہ منتخب کریں';

  @override
  String get sellAddFromCamera => 'کیمرہ';

  @override
  String get sellAddFromGallery => 'گیلری';

  @override
  String get sellCoverBadge => 'کور';

  @override
  String get sellInAppBadge => 'ایپ میں';

  @override
  String get sellProcessingBadge => 'پروسیس ہو رہا ہے...';

  @override
  String get sellFailedBadge => 'ناکام';

  @override
  String get sellWaitingForCategory => 'زمرہ منتخب کرنے کے بعد اپلوڈ ہوگی';

  @override
  String get sellWaitingToUpload => 'اپلوڈ کا انتظار ہے';

  @override
  String get sellRetryUpload => 'دوبارہ اپلوڈ کریں';

  @override
  String get sellPhotosInProgress =>
      'آپ کی تصاویر ابھی تیار ہو رہی ہیں۔ تیار ہونے کے بعد آپ شائع کر سکتے ہیں۔';

  @override
  String get sellPhotoHint =>
      'کم از کم 1 تصویر شامل کریں (زیادہ سے زیادہ 15)۔ کور تصویر کا ترتیب بدلنے کے لیے ٹائلز گھسیٹیں۔';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'فعال لسٹنگ کی آخری تصویر حذف نہیں کی جا سکتی۔';

  @override
  String get sellListingTypeLabel => 'لسٹنگ کی قسم';

  @override
  String get sellTypeSale => 'فروخت';

  @override
  String get sellTypeRent => 'کرایہ';

  @override
  String get sellTypeGiveaway => 'مفت دیں';

  @override
  String get sellConditionLabel => 'حالت';

  @override
  String get sellTitleLabel => 'عنوان *';

  @override
  String get sellTitleHint => 'مثلاً Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'تفصیل';

  @override
  String get sellDescriptionHint =>
      'اہم تفصیلات، استعمال کی مدت، اور کوئی خرابی شامل کریں۔';

  @override
  String get sellLocalitySearchHint => 'بھارت بھر میں علاقہ تلاش کریں';

  @override
  String get sellUseGps => 'GPS استعمال کریں';

  @override
  String get sellOutsideServiceArea =>
      'براہ کرم بھارت کے اندر درست مقام منتخب کریں۔ آپ اسے ڈرافٹ کے طور پر محفوظ کر سکتے ہیں۔';

  @override
  String get sellPrivacyLabel => 'مقام کی رازداری';

  @override
  String get sellPrecisionApproximate => 'تقریبی (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'تجویز کردہ۔ درست پن کو 250–600m تک دھندلا کرتا ہے اور پلاٹ کی حد چھپاتا ہے۔';

  @override
  String get sellPrecisionExact => 'درست مقام';

  @override
  String get sellPrecisionExactWarning =>
      'انتباہ: آپ کا درست پن اور پلاٹ کی حد عوامی طور پر نظر آئے گی۔';

  @override
  String get sellBoundaryTitle => 'پلاٹ کی حد بنائیں';

  @override
  String get sellBoundaryHint =>
      'پلاٹ کی حد بنانے کے لیے نقشے پر کونوں پر ٹیپ کریں (کم از کم 3 کونے)۔';

  @override
  String get sellBoundarySelfIntersectError =>
      'حد کی لکیریں ایک دوسرے کو کاٹ نہیں سکتیں۔';

  @override
  String get sellBoundaryApproxWarning =>
      'جب تک مقام کی درستگی \"درست\" پر سیٹ نہ ہو، پلاٹ کی حدیں عوامی طور پر چھپی رہتی ہیں۔';

  @override
  String get sellUndo => 'واپس';

  @override
  String get sellClear => 'صاف کریں';

  @override
  String get sellApplyArea => 'رقبہ لسٹنگ پر لاگو کریں';

  @override
  String get sellPriceLabel => 'قیمت (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'چیز کی قیمت (₹ INR)';

  @override
  String get sellItemPriceHelper => 'چیز کی مکمل قیمت';

  @override
  String get sellMonthlyRentLabel => 'ماہانہ کرایہ (₹ / ماہ)';

  @override
  String get sellTotalPlotPriceLabel => 'پلاٹ کی کل قیمت (₹)';

  @override
  String get sellTotalLotPriceLabel => 'لاٹ کی کل قیمت (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'جائیداد کی کل قیمت (₹)';

  @override
  String get sellTotalPriceSegment => 'کل قیمت';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'فی $unitTitle قیمت (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'پلاٹ کا رقبہ';

  @override
  String get sellLotQuantityInlineLabel => 'لاٹ کی مقدار';

  @override
  String get sellUnitInlineLabel => 'اکائی';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'بنائے گئے پلاٹ کا رقبہ استعمال کریں ($centsText cent)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'کل لسٹنگ قیمت معلوم کرنے کے لیے اوپر $unitPlural میں پلاٹ کا رقبہ درج کریں۔';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'کل لسٹنگ قیمت معلوم کرنے کے لیے اوپر لاٹ کی مقدار (2+) درج کریں۔';

  @override
  String get sellPerUnitRateHeading => 'فی اکائی ریٹ';

  @override
  String get sellTotalListingPriceHeading => 'کل قیمت';

  @override
  String get sellFreeGiveawayNote => 'مفت لسٹنگ کی قیمت ₹0 (مفت) پر مقرر ہے۔';

  @override
  String get sellMissingZeroWarning =>
      'یہ قیمت ملتی جلتی لسٹنگز سے کافی کم لگ رہی ہے۔ کیا آپ سے صفر چھوٹ گیا؟';

  @override
  String get sellNegotiableLabel => 'قیمت میں بات چیت ہو سکتی ہے';

  @override
  String get sellExchangeLabel => 'تبادلے کے لیے تیار';

  @override
  String get sellReviewTitle => 'شائع کرنے کے لیے تیار ہیں؟';

  @override
  String get sellCheckPhotos => 'کم از کم 1 تیار تصویر';

  @override
  String get sellCheckCategory => 'زمرہ منتخب کیا گیا';

  @override
  String get sellCheckTitle => 'عنوان (5+ حروف)';

  @override
  String get sellCheckPrice => 'درست مکمل عدد INR قیمت';

  @override
  String get sellCheckArea => 'درست مقام پن';

  @override
  String get sellCheckBoundary => 'درست حد پولیگون';

  @override
  String get sellOfflineSavedHint =>
      'ڈرافٹ مقامی طور پر محفوظ ہوا — آن لائن ہونے پر سنک ہو جائے گا۔';

  @override
  String get sellConnectToPublish => 'شائع کرنے کے لیے انٹرنیٹ سے جڑیں';

  @override
  String get sellBack => 'واپس';

  @override
  String get sellNext => 'آگے';

  @override
  String get sellSaveDraft => 'ڈرافٹ محفوظ کریں';

  @override
  String get sellPublish => 'لسٹنگ شائع کریں';

  @override
  String get sellSaveChanges => 'تبدیلیاں محفوظ کریں';

  @override
  String get sellDiscardDraft => 'ڈرافٹ حذف کریں';

  @override
  String get sellSaveAndExit => 'ڈرافٹ محفوظ کر کے باہر نکلیں';

  @override
  String get sellExitConfirmTitle => 'جانے سے پہلے اپنا ڈرافٹ محفوظ کریں؟';

  @override
  String get sellPublishedTitle => 'لسٹنگ لائیو ہے!';

  @override
  String get sellPendingReviewTitle => 'لسٹنگ جائزے کے لیے جمع ہو گئی';

  @override
  String get sellDone => 'مکمل';

  @override
  String get sellVideoErrAlreadyAttached =>
      'ہر لسٹنگ کے ساتھ صرف 1 مختصر ویڈیو منسلک کی جا سکتی ہے۔';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'غیر معاون فارمیٹ۔ MP4، MOV، یا WebM استعمال کریں۔';

  @override
  String get sellVideoErrUnsupportedMime =>
      'غیر معاون MIME قسم۔ MP4، MOV، یا WebM استعمال کریں۔';

  @override
  String get sellVideoErrInvalidDuration =>
      'ویڈیو کا دورانیہ 0 سیکنڈ سے زیادہ ہونا چاہیے۔';

  @override
  String get sellVideoErrTooLong =>
      'ویڈیو 30 سیکنڈ یا اس سے کم ہونی چاہیے۔ لمبی ویڈیو کے لیے YouTube لنک پیسٹ کریں۔';

  @override
  String get sellVideoErrInvalidSize => 'ویڈیو فائل خالی معلوم ہوتی ہے۔';

  @override
  String get sellVideoErrRawTooLarge =>
      'اصل ویڈیو 200 MB یا اس سے کم ہونی چاہیے۔ بڑی ویڈیوز کے لیے YouTube لنک استعمال کریں۔';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'کمپریس شدہ ویڈیو ابھی بھی 50 MB سے بڑی ہے۔ براہ کرم اسے تراشیں یا YouTube لنک استعمال کریں۔';

  @override
  String get sellVideoErrPickerUnavailable =>
      'اس ڈیوائس پر ویڈیو پکر دستیاب نہیں ہے۔';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'سن رہے ہیں... روکنے کے لیے ٹیپ کریں';

  @override
  String get sellVoiceDictate => 'بول کر تفصیل لکھیں';

  @override
  String get sellHintNoPhotosTitle => 'کم از کم 1 تصویر شامل کریں';

  @override
  String get sellHintNoPhotosBody =>
      'شائع کرنے سے پہلے لسٹنگ کے لیے واضح کور تصویر ضروری ہے۔';

  @override
  String get sellHintFewPhotosTitle => 'جلد جوابات کے لیے مزید زاویے شامل کریں';

  @override
  String get sellHintFewPhotosBody =>
      '3+ تصاویر والی لسٹنگز پر عام طور پر زیادہ خریدار چیٹس ملتی ہیں۔';

  @override
  String get sellHintShortDescTitle => 'اپنی تفصیل کو مزید بڑھائیں';

  @override
  String get sellHintShortDescBody =>
      'استعمال کی مدت، حالت اور شامل لوازمات لکھیں یا وائس ان پٹ استعمال کریں۔';

  @override
  String get sellHintPriceMissingZeroTitle =>
      'قیمت غیر معمولی طور پر کم لگ رہی ہے';

  @override
  String get sellHintPriceMissingZeroBody =>
      'ملتی جلتی مقامی لسٹنگز کے مقابلے میں دیکھیں کہ کہیں صفر تو نہیں چھوٹ گیا۔';

  @override
  String get sellHintPriceAboveMarketTitle => 'عام مقامی قیمت سے زیادہ';

  @override
  String get sellHintPriceAboveMarketBody =>
      'مناسب قیمت رکھنے یا قیمت کو قابل بات چیت نشان زد کرنے پر غور کریں۔';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'آواز سے تفصیل ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'کی بورڈ مائیک استعمال کریں یا اہم نکات لکھیں...';

  @override
  String get sellVoiceSheetAppend => 'تفصیل میں شامل کریں';

  @override
  String get sellGpsUnavailable =>
      'لائیو GPS نہیں مل سکا — براہ کرم لوکیشن اجازت/GPS چیک کریں۔';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'یہ $currentLabel کے بجائے $suggestedLabel لگ رہا ہے۔';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel پر منتقل ہوں';
  }

  @override
  String get sellModeConflictKeep => 'موجودہ برقرار رکھیں';

  @override
  String get sellEnglishOnlyMessage =>
      'براہ کرم لسٹنگ کی تفصیلات انگریزی میں لکھیں۔ خریدار انہیں خودبخود اپنی زبان کی ترتیبات میں دیکھیں گے۔';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'خودکار حساب: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle => 'رازداری مقام کی تبدیلی (3 km تک)';

  @override
  String get sellPrivacyShiftBody =>
      'عوامی پن کو قریبی علاقے میں 3 km تک منتقل کر کے اپنا اصل گھر چھپائیں۔ آپ کا اصل مقام کبھی محفوظ نہیں ہوتا اور نہ ہی خریداروں کو دکھایا جاتا ہے۔';

  @override
  String get sellPrivacyRadiusStandard => 'معیاری (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km کے اندر';

  @override
  String get sellPrivacyRadius3Km => '3 km کے اندر';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'زیادہ سے زیادہ دائرہ: $maxKm km · موجودہ تبدیلی: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI فوٹو ڈرافٹ';

  @override
  String get sellAiDraftCta => 'AI سے خودکار بھریں';

  @override
  String get sellAiDraftApplyAll => 'سب لاگو کریں';

  @override
  String get sellAiDraftPromptLabel =>
      'AI کے لیے مختصر تفصیلات شامل کریں (اختیاری)';

  @override
  String get sellAiDraftPromptHint =>
      'مثلاً 10 cent پلاٹ 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI آپ کی تصاویر اور نوٹس سے زمرہ، عنوان، تفصیل، قیمت اور خصوصیات بھر دیتا ہے۔';

  @override
  String get sellAiDraftSubmitting =>
      'AI تجزیے کے لیے تصاویر جمع کی جا رہی ہیں...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'تصاویر کا تجزیہ ہو رہا ہے... (کوشش $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'دستی طور پر جاری رکھیں';

  @override
  String get sellAiDraftContinueManuallyShort => 'دستی طور پر جاری رکھیں';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'شائع شدہ لسٹنگز پر زمرہ لاک ہوتا ہے۔ $suggestedLabel میں پوسٹ کرنے کے لیے نئی لسٹنگ بنائیں۔';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return '$currentLabel کے بجائے $suggestedLabel لگ رہا ہے۔ خودکار تبدیلی کے لیے \"سب لاگو کریں\" پر ٹیپ کریں۔';
  }

  @override
  String get sellAiDraftRegenerate => 'دوبارہ بنائیں';

  @override
  String get sellAiDraftTimeout =>
      'AI خودکار بھرنے کا وقت ختم ہو گیا۔ تفصیلات دستی طور پر بھریں یا دوبارہ کوشش کریں۔';

  @override
  String get sellAiDraftFailed =>
      'AI خودکار بھرنا ناکام رہا۔ دستی طور پر جاری رکھیں یا دوبارہ کوشش کریں۔';

  @override
  String get sellAiDraftRetry => 'دوبارہ کوشش کریں';

  @override
  String get sellHintsBannerTitle => 'شائع کرنے سے پہلے';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cent · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'پلاٹ فٹ کریں';

  @override
  String get sellVideoExternalUrlInvalid =>
      'درست YouTube، Instagram Reel، یا Facebook ویڈیو لنک درج کریں';

  @override
  String get sellVideoTitle => 'مختصر ویڈیو (اختیاری)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · خودکار کمپریس <= 30 MB (زیادہ سے زیادہ 50 MB)';

  @override
  String get sellVideoCancel => 'منسوخ کریں';

  @override
  String get sellVideoAttach => 'منسلک کریں';

  @override
  String get sellVideoRemoveTooltip => 'ویڈیو ہٹائیں';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'تیز اپلوڈ کے لیے ویڈیو بہتر ہو رہی ہے… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'یا YouTube / Instagram / Facebook لنک';

  @override
  String get sellVideoExternalUrlHelper =>
      'کسی بھی لمبائی کی ویڈیو کی اجازت ہے (اختیاری)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel سے رکن';
  }

  @override
  String get sellerActiveTab => 'فعال اشتہارات';

  @override
  String get sellerSoldTab => 'فروخت شدہ';

  @override
  String get sellerSoldCountLabel => 'فروخت شدہ';

  @override
  String get sellerRatingLabel => 'ریٹنگ';

  @override
  String get sellerReportSeller => 'فروخت کنندہ کی شکایت کریں';

  @override
  String get sellerBlockSeller => 'فروخت کنندہ کو بلاک کریں';

  @override
  String get sellerUnblockSeller => 'فروخت کنندہ کو ان بلاک کریں';

  @override
  String get sellerBlockedBanner => 'آپ نے اس فروخت کنندہ کو بلاک کر رکھا ہے۔';

  @override
  String get sellerReportSubmitted => 'شکایت جمع ہو گئی۔ شکریہ۔';

  @override
  String get sellerUnavailableTitle =>
      'اس فروخت کنندہ کا پروفائل دستیاب نہیں ہے';

  @override
  String get sellerNoActiveListings =>
      'اس وقت اس فروخت کنندہ کے کوئی فعال اشتہارات نہیں ہیں۔';

  @override
  String get sellerNoSoldListings =>
      'ابھی تک کوئی فروخت شدہ اشتہارات نہیں ہیں۔';

  @override
  String get sellerLoadMore => 'مزید لوڈ کریں';

  @override
  String get sellerRetry => 'دوبارہ کوشش کریں';

  @override
  String get sellerCancel => 'منسوخ کریں';

  @override
  String get sellerConfirm => 'تصدیق کریں';

  @override
  String get sellerBlockConfirmBody =>
      'آپ کو اب اس فروخت کنندہ کے اشتہارات نظر نہیں آئیں گے۔';

  @override
  String get sellerPhoneVerified => 'فون تصدیق شدہ';

  @override
  String get sellerEmailVerified => 'ای میل تصدیق شدہ';

  @override
  String get sellerIdVerified => 'شناخت تصدیق شدہ';

  @override
  String get sellerRepliesWhenAvailable => 'دستیاب ہونے پر جواب دیتے ہیں';

  @override
  String get sellerRepliesIn30Min => 'عام طور پر ~30 منٹ میں جواب دیتے ہیں';

  @override
  String get sellerRepliesWithin2Hrs =>
      'عام طور پر 2 گھنٹے کے اندر جواب دیتے ہیں';

  @override
  String get sellerRepliesWithinDay =>
      'عام طور پر ایک دن کے اندر جواب دیتے ہیں';

  @override
  String get sellerDealerGstVerified => 'تصدیق شدہ ڈیلر (GST)';

  @override
  String get sellerReviewsTab => 'جائزے';

  @override
  String get sellerReviewsUnavailable =>
      'ابھی تک کوئی تصدیق شدہ جائزے نہیں ہیں۔';

  @override
  String get sellerNoVerifiedDealReviews =>
      'ابھی تک کوئی تصدیق شدہ ڈیل جائزے نہیں ہیں۔';

  @override
  String get sellerReviewTagPunctual => 'وقت کا پابند';

  @override
  String get sellerReviewTagFairPrice => 'مناسب قیمت';

  @override
  String get sellerReviewTagItemAsDescribed => 'تفصیل کے مطابق';

  @override
  String get sellerReviewTagResponsive => 'جلد جواب دینے والا';

  @override
  String get sellerReviewTagPolite => 'شائستہ';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14 دن جمع کرانے کی مدت • 48 گھنٹے ایک بار ترمیم';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName کے لیے تصدیق شدہ جائزہ لکھیں';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName کے ساتھ اپنی ڈیل کی ریٹنگ دیں';
  }

  @override
  String get sellerReviewCommentHint => 'ڈیل کا تجربہ شیئر کریں (اختیاری)';

  @override
  String get sellerReviewWindowClosed =>
      'جائزہ جمع کرانے کی 14 دن کی مدت ختم ہو چکی ہے۔';

  @override
  String get sellerReviewSaveSingleEdit => 'واحد ترمیم محفوظ کریں';

  @override
  String get sellerReviewSubmitVerified => 'تصدیق شدہ جائزہ جمع کریں';

  @override
  String get sellerReviewEditedBadge => 'ترمیم شدہ (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 گھنٹے واحد ترمیم کھلی ہے';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 دن کی تصدیق شدہ ڈیل';

  @override
  String get sellerReviewVerifiedDealBadge => 'تصدیق شدہ ڈیل';

  @override
  String get sellerReviewEditOnceButton => 'ایک بار ترمیم کریں (48 گھنٹے)';

  @override
  String get settingsAppBarTitle => 'سیٹنگز';

  @override
  String get settingsSectionLanguage => 'زبان اور علاقہ';

  @override
  String get settingsSectionAppearance => 'ظاہری شکل اور ڈیٹا';

  @override
  String get settingsThemeTitle => 'تھیم';

  @override
  String get settingsThemeSystem => 'سسٹم';

  @override
  String get settingsThemeLight => 'لائٹ';

  @override
  String get settingsThemeDark => 'ڈارک';

  @override
  String get settingsNightMapTitle => 'نائٹ میپ موڈ';

  @override
  String get settingsNightMapAuto => 'خودکار (شام 6 تا صبح 6 IST)';

  @override
  String get settingsNightMapDark => 'ہمیشہ ڈارک';

  @override
  String get settingsNightMapMatch => 'ایپ کے مطابق';

  @override
  String get settingsLowDataTitle => 'لو ڈیٹا موڈ';

  @override
  String get settingsLowDataSubtitle =>
      'کمپیکٹ 320px تصاویر استعمال کریں اور پری فیچنگ بند کریں';

  @override
  String get settingsSectionPrivacy => 'پرائیویسی اور حفاظت';

  @override
  String get settingsLocationPrecisionTitle => 'ڈیفالٹ مقام کی درستگی';

  @override
  String get settingsPrecisionApprox => 'تخمینی (250–600m · تجویز کردہ)';

  @override
  String get settingsPrecisionExact => 'عین مقام (پن)';

  @override
  String get settingsShowPhoneTitle => 'منظور شدہ سودوں پر فون نمبر دکھائیں';

  @override
  String get settingsBlockedUsersTitle => 'بلاک شدہ صارفین';

  @override
  String get settingsNoBlockedUsers => 'کوئی بلاک شدہ صارف نہیں ہے۔';

  @override
  String get settingsUnblock => 'ان بلاک کریں';

  @override
  String get settingsSectionNotifications => 'اطلاعات اور خاموش اوقات';

  @override
  String get settingsNotifNewMatch => 'نئی محفوظ شدہ تلاش کے مماثل نتائج';

  @override
  String get settingsNotifPriceDrop => 'قیمت میں کمی';

  @override
  String get settingsNotifMessages => 'چیٹ پیغامات';

  @override
  String get settingsNotifOffers => 'پیشکشیں اور ملاقاتیں';

  @override
  String get settingsNotifMarketing => 'تجاویز اور اپ ڈیٹس';

  @override
  String get settingsQuietHoursTitle =>
      'خاموش اوقات (22:00–07:00 IST · مرحلہ 2)';

  @override
  String get settingsSectionLegal => 'قانونی اور شکایات افسر';

  @override
  String get settingsProhibitedTitle => 'ممنوعہ اشیاء کی پالیسی';

  @override
  String get settingsGrievanceTitle => 'شکایات افسر (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'قانونی معلومات اور پالیسی دیکھیں';

  @override
  String get settingsSectionAccount => 'آپ کا ڈیٹا اور اکاؤنٹ';

  @override
  String get settingsExportDataTitle => 'میرا ڈیٹا برآمد کریں (DPDP)';

  @override
  String get settingsExportQueued =>
      'ڈیٹا برآمد کرنے کی درخواست موصول ہو گئی (24 گھنٹوں میں تیار ہو جائے گا)۔';

  @override
  String get settingsExportReady => 'آپ کا ڈیٹا برآمد تیار ہے۔';

  @override
  String get settingsLogoutTitle => 'لاگ آؤٹ';

  @override
  String get settingsLogoutAllDevices => 'تمام آلات سے سائن آؤٹ کریں';

  @override
  String get settingsDeleteAccountTitle => 'اکاؤنٹ حذف کریں';

  @override
  String get settingsDeleteAccountWarning =>
      'مستقل طور پر حذف کرنے کی تصدیق کے لیے بڑے حروف میں DELETE لکھیں۔ یہ عمل واپس نہیں ہو سکتا۔';

  @override
  String get settingsCancel => 'منسوخ کریں';

  @override
  String get settingsConfirmDelete => 'مستقل طور پر حذف کریں';

  @override
  String get settingsActiveDealConflictTitle => 'فعال سودا جاری ہے';

  @override
  String get settingsSectionSupportAbout => 'مدد اور ایپ کے بارے میں';

  @override
  String get settingsShareAppTitle => 'Sell-Ox شیئر کریں';

  @override
  String get settingsShareAppSubtitle => 'دوستوں اور پڑوسیوں کو ایپ تجویز کریں';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox شیئر کریں';

  @override
  String get settingsShareButtonLabel => 'شیئر کریں';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox آزمائیں — کیرالا کے لیے نقشے پر مبنی مقامی مارکیٹ پلیس! آس پاس محفوظ طریقے سے خریدیں اور بیچیں: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play پر ریٹنگ دیں';

  @override
  String get settingsRateAppSubtitle =>
      'ایک مختصر جائزے کے ساتھ Sell-Ox کی حوصلہ افزائی کریں';

  @override
  String get settingsHelpFaqTitle => 'مدد اور FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'عام سوالات اور فوری جوابات';

  @override
  String get settingsHelpFooterPrompt => 'اب بھی مدد درکار ہے؟';

  @override
  String get settingsHelpFooterButton => 'اب بھی مدد درکار ہے؟ رائے بھیجیں';

  @override
  String get settingsHelpGrievanceLabel => 'شکایات افسر';

  @override
  String get settingsSendFeedbackTitle => 'رائے بھیجیں';

  @override
  String get settingsSendFeedbackSubtitle =>
      'ہماری ٹیم کے ساتھ بگز، تجاویز یا تعریف شیئر کریں';

  @override
  String get settingsFeedbackCategoryLabel => 'زمرہ';

  @override
  String get settingsFeedbackCategoryBug => 'بگ';

  @override
  String get settingsFeedbackCategoryIdea => 'تجویز';

  @override
  String get settingsFeedbackCategoryPraise => 'تعریف';

  @override
  String get settingsFeedbackCategoryOther => 'دیگر';

  @override
  String get settingsFeedbackRatingLabel => 'ریٹنگ (اختیاری)';

  @override
  String get settingsFeedbackMessageHint =>
      'ہمیں بتائیں کہ آپ کیا سوچتے ہیں (کم از کم 3 حروف)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'براہ کرم کم از کم 3 حروف درج کریں۔';

  @override
  String get settingsFeedbackSubmit => 'رائے جمع کریں';

  @override
  String get settingsFeedbackSuccessTitle => 'شکریہ! آپ کی رائے موصول ہو گئی۔';

  @override
  String get settingsFeedbackSuccessBody =>
      'ہماری ٹیم Sell-Ox کو بہتر بنانے کے لیے اس کا جائزہ لے گی۔';

  @override
  String get settingsFeedbackError =>
      'رائے نہیں بھیجی جا سکی۔ براہ کرم دوبارہ کوشش کریں۔';

  @override
  String get settingsFeedbackRateButton => 'Google Play پر ریٹنگ دیں';

  @override
  String get settingsFeedbackDone => 'مکمل';

  @override
  String get settingsConfirmExitTitle => 'باہر نکلنے سے پہلے تصدیق کریں';

  @override
  String get settingsConfirmExitSubtitle =>
      'بیک دبانے پر تصدیقی ڈائیلاگ دکھائیں';

  @override
  String get settingsAppVersionTitle => 'ایپ ورژن';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox سے باہر نکلیں؟';

  @override
  String get settingsExitDialogBody => 'کیا آپ ایپ سے باہر نکلنا چاہتے ہیں؟';

  @override
  String get settingsExitDialogDontAskAgain => 'دوبارہ نہ پوچھیں';

  @override
  String get settingsExitDialogConfirm => 'باہر نکلیں';

  @override
  String get settingsMoreLanguages => 'مزید زبانیں';

  @override
  String get settingsFaq1Q =>
      '1. میپ پن اور پرائیویسی آفسیٹ کیسے کام کرتے ہیں؟';

  @override
  String get settingsFaq1A =>
      'ڈیفالٹ طور پر، اشتہارات میں تخمینی مقام (250–600m) دکھایا جاتا ہے تاکہ آپ کے گھر کا صحیح پتہ خفیہ رہے۔ آپ اسے سیٹنگز ← پرائیویسی اور حفاظت میں یا ہر اشتہار کے لیے الگ تبدیل کر سکتے ہیں۔';

  @override
  String get settingsFaq2Q =>
      '2. میں AI فوٹو ڈرافٹ کے ساتھ اشتہار کیسے پوسٹ کروں؟';

  @override
  String get settingsFaq2A =>
      'بیچیں ٹیب پر ٹیپ کریں، اپنی چیز کی تصاویر لیں یا اپ لوڈ کریں، اور AI ڈرافٹ پر ٹیپ کریں۔ Sell-Ox ایک عنوان، زمرہ، تفصیل اور تخمینی قیمت تجویز کرے گا جس کا آپ شائع کرنے سے پہلے جائزہ لے سکتے ہیں۔';

  @override
  String get settingsFaq3Q =>
      '3. میں چیٹ کیسے کروں، پیشکش کیسے دوں یا SafeMeetSpot ملاقات کیسے طے کروں؟';

  @override
  String get settingsFaq3A =>
      'کوئی بھی اشتہار کھولیں اور چیٹ پر ٹیپ کریں۔ گفتگو کے اندر آپ باقاعدہ قیمت کی پیشکش بھیج سکتے ہیں یا کسی قریبی SafeMeetSpot عوامی مقام پر ملاقات کا وقت طے کر سکتے ہیں۔';

  @override
  String get settingsFaq4Q =>
      '4. میں اپنے اکاؤنٹ کی تصدیق کیسے کروں (فون / DigiLocker / ڈیلر)؟';

  @override
  String get settingsFaq4A =>
      'میرا صفحہ ← تصدیق پر جائیں۔ اشتہار پوسٹ کرنے سے پہلے فون کی تصدیق ضروری ہے۔ آپ اختیاری طور پر DigiLocker کے ذریعے اپنی شناخت کی تصدیق کر سکتے ہیں یا ڈیلر بیج کے لیے دستاویزات جمع کر سکتے ہیں۔';

  @override
  String get settingsFaq5Q =>
      '5. میں کسی صارف یا اشتہار کی رپورٹ یا بلاک کیسے کروں؟';

  @override
  String get settingsFaq5A =>
      'اشتہار یا چیٹ مینو (⋮) کھولیں اور رپورٹ یا بلاک منتخب کریں۔ آپ کسی بھی وقت سیٹنگز ← پرائیویسی اور حفاظت ← بلاک شدہ صارفین میں جا کر صارفین کو دیکھ اور ان بلاک کر سکتے ہیں۔';

  @override
  String get settingsFaq6Q =>
      '6. میں ریفرل کریڈٹس سے اشتہار کو بوسٹ کیسے کروں؟';

  @override
  String get settingsFaq6A =>
      'میرا صفحہ ← ریفر کریں اور مفت بوسٹس سے اپنا دعوت نامہ کوڈ شیئر کریں۔ جب دوست شامل ہو کر تصدیق کر لیتے ہیں، تو آپ کو کریڈٹس ملتے ہیں جن سے آپ نقشے اور فیڈ پر بہتر نمائش کے لیے اپنے اشتہارات بوسٹ کر سکتے ہیں۔';

  @override
  String get settingsFaq7Q =>
      '7. میں اپنا اکاؤنٹ اور ڈیٹا کیسے برآمد یا حذف کروں؟';

  @override
  String get settingsFaq7A =>
      'سیٹنگز ← آپ کا ڈیٹا اور اکاؤنٹ پر جائیں۔ آپ DPDP ڈیٹا برآمد کی درخواست کر سکتے ہیں یا DELETE لکھ کر اپنا اکاؤنٹ مستقل طور پر حذف کر سکتے ہیں (جب کوئی فعال سودا باقی نہ ہو)۔';

  @override
  String get settingsFaq8Q => '8. میں ایپ کی زبان کیسے تبدیل کروں؟';

  @override
  String get settingsFaq8A =>
      'انگریزی اور ملیالم کے درمیان فوراً زبان تبدیل کرنے کے لیے سیٹنگز ← زبان اور علاقہ کھولیں۔ مزید ہندوستانی زبانیں جلد آ رہی ہیں۔';

  @override
  String get settingsFaq9Q =>
      '9. بروکرز اور ڈیلرز کے لیے کون سی خصوصیات دستیاب ہیں؟';

  @override
  String get settingsFaq9A =>
      'تصدیق شدہ ڈیلرز کو زیادہ فعال اشتہار کوٹہ، میرے اشتہارات سے بیچ ڈرافٹ اپ لوڈ، پروفائل پر ڈیلر بیج، اور انوینٹری مینجمنٹ کے منظم ٹولز ملتے ہیں۔';

  @override
  String get settingsFaq10Q => '10. میں شکایات افسر سے کیسے رابطہ کروں؟';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 کے تحت، آپ ہمارے شکایات افسر کو براہ راست $email پر ای میل کر سکتے ہیں۔ ہم 24 گھنٹوں کے اندر رسید دیتے ہیں اور 15 دنوں کے اندر مسئلہ حل کرتے ہیں۔';
  }

  @override
  String get settingsQuietHoursIstTitle => 'خاموش اوقات (IST)';

  @override
  String get settingsQuietHoursDisabled => 'غیر فعال';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'آغاز: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'اختتام: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode اطلاعات ہمیشہ خاموش اوقات سے مستثنیٰ ہوتی ہیں۔';
  }

  @override
  String get settingsLowDataModeTileTitle => 'لو ڈیٹا موڈ';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'موبائل ڈیٹا بچانے کے لیے کمپیکٹ thumb_320 تصویری جھلکیاں استعمال کریں۔';

  @override
  String get shellExitDialogTitle => 'Sell-Ox بند کریں؟';

  @override
  String get shellExitDialogBody => 'کیا آپ ایپ بند کرنا چاہتے ہیں؟';

  @override
  String get shellExitDialogDontAsk => 'دوبارہ نہ پوچھیں';

  @override
  String get shellExitDialogCancel => 'منسوخ کریں';

  @override
  String get shellExitDialogConfirm => 'بند کریں';

  @override
  String get shellExitBackAgainHint => 'بند کرنے کے لیے دوبارہ بیک دبائیں';

  @override
  String get shellModePickerTitle => 'مارکیٹ پلیس موڈ منتخب کریں';

  @override
  String get shellComingSoon => 'جلد آ رہا ہے';

  @override
  String get shellComingSoonTag => 'جلد آ رہا ہے';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title، $description، ڈیفالٹ دائرہ $km کلومیٹر';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title، جلد آ رہا ہے';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'موجودہ موڈ: $modeLabel۔ کیٹیگری موڈ تبدیل کرنے کے لیے ٹیپ کریں';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI اسسٹنٹ';

  @override
  String get shellNotificationsLabel => 'اطلاعات';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'اطلاعات، $count غیر پڑھی ہوئی';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label ٹیب';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label ٹیب، $count غیر پڑھے ہوئے پیغامات';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label ٹیب، تصدیق یا کارروائی زیرِ التوا ہے';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'لسٹنگ بنائیں ($label)';
  }

  @override
  String get shellFiltersTitle => 'فلٹرز';

  @override
  String get shellFiltersReset => 'ری سیٹ';

  @override
  String shellFiltersShowCount(int count) {
    return '$count لسٹنگز دکھائیں';
  }

  @override
  String get shellFiltersApply => 'فلٹرز لاگو کریں';

  @override
  String get shellFiltersEmpty =>
      'اس کیٹیگری کے لیے کوئی اضافی فلٹرز نہیں ہیں۔';

  @override
  String get shellPlotAreaLabel => 'پلاٹ کا رقبہ';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'ہاں · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'بہترین';

  @override
  String get shellFairPriceGreat => 'بہترین ڈیل';

  @override
  String get shellFairPriceFairCompact => 'مناسب';

  @override
  String get shellFairPriceFair => 'مناسب قیمت';

  @override
  String get shellFairPriceHighCompact => 'زیادہ';

  @override
  String get shellFairPriceHigh => 'تھوڑی زیادہ';

  @override
  String get shellFairPriceOverpriced => 'بہت زیادہ قیمت';

  @override
  String get shellFairPriceUnknownCompact => 'کوئی تخمینہ نہیں';

  @override
  String get shellFairPriceUnknown => 'کوئی تخمینہ دستیاب نہیں';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'مناسب قیمت کا اندازہ: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'اپ ڈیٹ ضروری ہے';

  @override
  String get shellForceUpdateBody =>
      'ایپ کا استعمال جاری رکھنے کے لیے براہِ کرم Google Play پر Sell-Ox کو تازہ ترین ورژن میں اپ ڈیٹ کریں۔';

  @override
  String get shellForceUpdateButton => 'Google Play پر اپ ڈیٹ کریں';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'تازہ ترین ورژن: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'کل $price';
  }

  @override
  String get shellWatchlistRemove => 'واچ لسٹ سے ہٹائیں';

  @override
  String get shellWatchlistAdd => 'واچ لسٹ میں محفوظ کریں';

  @override
  String get shellListingReserved => 'محفوظ شدہ';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age پہلے اپ ڈیٹ کیا گیا';
  }

  @override
  String get shellPricePinWithBoundary => 'پلاٹ کی حدود کے ساتھ';

  @override
  String get shellPricePinPromoted => 'پروموٹ شدہ';

  @override
  String get shellSafetyReport => 'رپورٹ کریں';

  @override
  String get shellSafetyDismissTooltip => 'انتباہ بند کریں';

  @override
  String get shellSafetyPrefixInfo => 'حفاظتی مشورہ';

  @override
  String get shellSafetyPrefixWarning => 'حفاظتی احتیاط';

  @override
  String get shellSafetyPrefixDanger => 'حفاظتی انتباہ';

  @override
  String get shellSelectOptionPlaceholder => 'آپشن منتخب کریں';

  @override
  String get shellSelectDatePlaceholder => 'تاریخ منتخب کریں';

  @override
  String get shellAiSuggestedBadge => 'AI کی تجویز';

  @override
  String get shellSearchEllipsisHint => 'تلاش کریں...';

  @override
  String get shellReferralPrompt => 'کیا آپ کے پاس ریفرل کوڈ ہے؟';

  @override
  String get shellReferralCodeLabel => 'ریفرل کوڈ';

  @override
  String get verificationAppBarTitle => 'تصدیق اور اعتماد';

  @override
  String get verificationRequiredForSellBanner =>
      'اشتہارات شائع کرنے اور چیٹ شروع کرنے کے لیے ایک بار اپنا موبائل نمبر تصدیق کریں۔';

  @override
  String get verificationTrustScoreTitle => 'اعتماد کا اسکور';

  @override
  String get verificationUnlockedTitle => 'دستیاب سہولیات';

  @override
  String get verificationUnlockedPhone =>
      '20 اشتہارات شائع کریں · چیٹ شروع کریں · صرف پڑھنے کے قابل PATs بنائیں';

  @override
  String get verificationUnlockedBasic =>
      'اشیاء دیکھیں اور محفوظ کریں (فروخت اور چیٹ کے لیے فون تصدیق کریں)';

  @override
  String get verificationPhoneTitle => 'موبائل نمبر';

  @override
  String get verificationPhoneSubtitle =>
      'فروخت اور پیغام رسانی کے لیے ضروری (Google صارفین کے لیے OTP لنک)';

  @override
  String get verificationVerifyPhoneCta => 'فون تصدیق کریں';

  @override
  String get verificationEmailTitle => 'ای میل پتہ';

  @override
  String get verificationEmailSubtitle => '+5 اعتماد اسکور اور اکاؤنٹ کی بحالی';

  @override
  String get verificationVerifyEmailCta => 'OTP کے ذریعے ای میل تصدیق کریں';

  @override
  String get verificationGovtIdTitle => 'سرکاری شناختی کارڈ (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / پاسپورٹ (+20 اعتماد اسکور)۔ اصل شناختی کارڈ نمبر کبھی محفوظ نہیں کیے جاتے۔';

  @override
  String get verificationDealerGstTitle => 'ڈیلر GST';

  @override
  String get verificationDealerGstSubtitle =>
      'Pro اسٹور فرنٹ بیج اور 200 فعال اشتہارات کی حد';

  @override
  String get verificationPhase3ComingSoon => 'مرحلہ 3 میں آ رہا ہے';

  @override
  String get verificationStatusVerified => 'تصدیق شدہ';

  @override
  String get verificationStatusPending => 'زیرِ التواء';

  @override
  String get verificationStatusRejected => 'مسترد';

  @override
  String get verificationStatusUnverified => 'غیر تصدیق شدہ';

  @override
  String get verificationSendOtp => 'OTP بھیجیں';

  @override
  String get verificationVerifyOtp => 'کوڈ کی تصدیق کریں';

  @override
  String get verificationOtpHint => '6 ہندسوں کا OTP';

  @override
  String verificationResendIn(int sec) {
    return '$sec سیکنڈ میں دوبارہ بھیجیں';
  }

  @override
  String get verificationResend => 'OTP دوبارہ بھیجیں';

  @override
  String get verificationEmailVerifiedSuccess =>
      'ای میل کی تصدیق کامیابی سے ہو گئی!';

  @override
  String get verificationPhoneVerifiedSuccess => 'فون نمبر کی تصدیق ہو گئی!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count کوششیں باقی ہیں';
  }

  @override
  String get verificationKycStartError =>
      'KYC کی تصدیق شروع نہیں ہو سکی۔ براہ کرم دوبارہ کوشش کریں۔';

  @override
  String get verificationKycBrowserError =>
      'تصدیقی براؤزر نہیں کھل سکا۔ براہ کرم دوبارہ کوشش کریں۔';

  @override
  String get verificationManualReviewSubmitted =>
      'تصدیق کی درخواست جمع ہو گئی — زیرِ جائزہ ہے۔ منظوری کے بعد آپ کو مطلع کر دیا جائے گا۔';

  @override
  String get verificationDealerSubmitted =>
      'ڈیلر تصدیق جمع ہو گئی — زیرِ جائزہ ہے۔';

  @override
  String get verificationDealerResubmit => 'دوبارہ جمع کریں';

  @override
  String get verificationDealerVerifyCta => 'بطور ڈیلر تصدیق کریں';

  @override
  String get verificationRetry => 'دوبارہ کوشش کریں';

  @override
  String get verificationChangeEmail => 'ای میل تبدیل کریں';

  @override
  String get verificationChangeNumber => 'نمبر تبدیل کریں';

  @override
  String get verificationDealerSheetTitle => 'ڈیلر GST / RERA تصدیق';

  @override
  String get verificationDealerSheetSubtitle =>
      'Pro اسٹور فرنٹ بیج اور زیادہ اشتہارات کی حد حاصل کرنے کے لیے اپنے کاروبار کی تفصیلات جمع کریں۔';

  @override
  String get verificationDealerBusinessNameLabel => 'کاروبار کا نام *';

  @override
  String get verificationDealerBusinessNameHint => 'مثلاً Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (اختیاری)';

  @override
  String get verificationDealerGstinHelper =>
      '15 حروف کا GSTIN فارمیٹ (مثلاً 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA رجسٹریشن ID (اختیاری)';

  @override
  String get verificationDealerSubmitting => 'جمع ہو رہا ہے...';

  @override
  String get verificationDealerSubmitCta => 'تصدیق کے لیے جمع کریں';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ڈرائیونگ لائسنس';

  @override
  String get verificationDocPassport => 'پاسپورٹ';

  @override
  String get verificationIdVerifiedBadge => 'شناخت تصدیق شدہ';

  @override
  String get verificationGovtIdSemantic => 'سرکاری شناختی کارڈ KYC تصدیق';

  @override
  String get verificationGovtIdCardTitle => 'سرکاری شناختی کارڈ KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox کبھی بھی اصل Aadhaar یا PAN نمبر اکٹھا یا محفوظ نہیں کرتا۔ تصدیق ایک بیرونی ٹوکنائزڈ KYC سیشن کے ذریعے ہوتی ہے۔';

  @override
  String get verificationMaskedIdLabel => 'مخفی ID';

  @override
  String get verificationTokenRefLabel => 'ٹوکن حوالہ';

  @override
  String get verificationResumeKycSession =>
      'ٹوکنائزڈ KYC سیشن دوبارہ شروع کریں';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc کے ذریعے تصدیق کریں';
  }
}
