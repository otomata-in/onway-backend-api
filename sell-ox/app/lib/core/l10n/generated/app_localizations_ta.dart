// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Tamil (`ta`).
class AppLocalizationsTa extends AppLocalizations {
  AppLocalizationsTa([String locale = 'ta']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'உள்ளூர் வரைபட அடிப்படையிலான சந்தை';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'ஆராய்க';

  @override
  String get navBrowse => 'உலாவு';

  @override
  String get navSell => 'விற்க';

  @override
  String get navDeals => 'டீல்கள்';

  @override
  String get navMe => 'நான்';

  @override
  String get modeAll => 'அனைத்தும்';

  @override
  String get modeRealEstate => 'ரியல் எஸ்டேட்';

  @override
  String get modeMotors => 'வாகனங்கள்';

  @override
  String get modeGadgets => 'மொபைல் & கேட்ஜெட்கள்';

  @override
  String get modeAppliances => 'வீட்டு உபயோகப் பொருட்கள்';

  @override
  String get modeFurniture => 'பர்னிச்சர் & வீடு';

  @override
  String get modeFashion => 'ஃபேஷன் & வாழ்வியல்';

  @override
  String get modeHobbies => 'பொழுதுபோக்கு, புத்தகங்கள் & விளையாட்டு';

  @override
  String get modePets => 'செல்லப்பிராணிகள் & பொருட்கள்';

  @override
  String get modeCommercial => 'வணிகம் & தொழில்துறை';

  @override
  String get modeFree => 'இலவசம்';

  @override
  String get actionRetry => 'மீண்டும் முயல்க';

  @override
  String get actionCancel => 'ரத்து செய்';

  @override
  String get actionConfirm => 'உறுதி செய்';

  @override
  String get actionSave => 'சேமி';

  @override
  String get actionApply => 'பயன்படுத்து';

  @override
  String get actionReset => 'அனைத்தையும் மீட்டமை';

  @override
  String get actionClose => 'மூடு';

  @override
  String get actionBack => 'பின்செல்';

  @override
  String get actionNext => 'அடுத்து';

  @override
  String get actionContinue => 'தொடர்க';

  @override
  String get actionSearch => 'தேடு';

  @override
  String get actionFilter => 'வடிகட்டி';

  @override
  String get actionSort => 'வரிசைப்படுத்து';

  @override
  String get actionShare => 'பகிர்';

  @override
  String get actionReport => 'புகார் அளி';

  @override
  String get actionApprove => 'ஏற்பு';

  @override
  String get actionReject => 'நிராகரி';

  @override
  String get actionListView => 'பட்டியல் காட்சி';

  @override
  String get actionMapView => 'வரைபடக் காட்சி';

  @override
  String get searchPlaceholder =>
      '\'activa chennai\' அல்லது \'வீடு சென்னை\' எனத் தேடுங்கள்';

  @override
  String get searchThisArea => 'இந்தப் பகுதியில் தேடு';

  @override
  String get verdictGreatDeal => 'சிறந்த டீல்';

  @override
  String get verdictFairPrice => 'நியாயமான விலை';

  @override
  String get verdictAboveMarket => 'சந்தையை விட அதிகம்';

  @override
  String get verdictOverpriced => 'அதிக விலை';

  @override
  String get verdictUnknown => 'மதிப்பீடு இல்லை';

  @override
  String get badgePromoted => 'விளம்பரம்';

  @override
  String get badgeVerified => 'சரிபார்க்கப்பட்டது';

  @override
  String get badgeTakenInApp => 'Sell-Ox-இல் எடுத்த புகைப்படம்';

  @override
  String get badgeNegotiable => 'பேச்சுவார்த்தை உண்டு';

  @override
  String get priceFree => 'இலவசம்';

  @override
  String get pricePerMonthSuffix => '/மாதம்';

  @override
  String get pricePerCentSuffix => '/சென்ட்';

  @override
  String get pricePerSqftSuffix => '/ச.அடி';

  @override
  String get pricePerAcreSuffix => '/ஏக்கர்';

  @override
  String distanceMeters(int meters) {
    return '$meters மீ';
  }

  @override
  String distanceKilometers(String km) {
    return '$km கி.மீ';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km கி.மீ சுற்றளவு';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'தோராயமான பகுதி (~$meters மீ)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'பார்வையில் $count பட்டியல்கள்',
      one: 'பார்வையில் 1 பட்டியல்',
      zero: 'பார்வையில் பட்டியல்கள் இல்லை',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'இப்போதுதான்';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes நிமி. முன்';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours மணி முன்';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days நா. முன்';
  }

  @override
  String get statusOfflineBanner =>
      'நீங்கள் ஆஃப்லைனில் உள்ளீர்கள். சேமிக்கப்பட்ட பட்டியல்கள் காட்டப்படுகின்றன.';

  @override
  String get errorGeneric => 'ஏதோ தவறு நேர்ந்துவிட்டது. மீண்டும் முயலவும்.';

  @override
  String get errorNetwork =>
      'இணைக்க முடியவில்லை. உங்கள் இணைய இணைப்பைச் சரிபார்க்கவும்.';

  @override
  String get errorUnauthorized => 'தொடர உள்நுழையவும்.';

  @override
  String get errorNotFound => 'கோரிய பொருளைக் காண முடியவில்லை.';

  @override
  String get errorRateLimited =>
      'மிக அதிக கோரிக்கைகள். சிறிது நேரம் காத்திருக்கவும்.';

  @override
  String get splashContinueOffline => 'ஆஃப்லைனில் தொடர்க';

  @override
  String get splashContinueAsGuest => 'விருந்தினராகத் தொடர்க';

  @override
  String get splashTakingLonger => 'இணைக்க வழக்கத்தை விட அதிக நேரம் ஆகிறது';

  @override
  String get forceUpdateTitle => 'புதுப்பிப்பு தேவை';

  @override
  String get forceUpdateBody =>
      'சந்தையைப் பாதுகாப்பாகத் தொடர்ந்து பயன்படுத்த Sell-Ox-இன் புதிய பதிப்பு தேவை.';

  @override
  String get forceUpdateButton => 'செயலியைப் புதுப்பி';

  @override
  String get suspendedTitle => 'கணக்கு இடைநிறுத்தப்பட்டுள்ளது';

  @override
  String get suspendedBody =>
      'உங்கள் கணக்கு தற்காலிகமாக இடைநிறுத்தப்பட்டுள்ளது. இது தவறு எனக் கருதினால் எங்கள் குறைதீர்ப்பு அதிகாரியைத் தொடர்பு கொள்ளவும்.';

  @override
  String get suspendedContactGrievance =>
      'குறைதீர்ப்பு அதிகாரியைத் தொடர்புகொள்';

  @override
  String get suspendedBackToGuest => 'விருந்தினராக உலாவு';

  @override
  String get onboardingSkip => 'தவிர்';

  @override
  String get onboardingLanguageTitle => 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்';

  @override
  String get onboardingLanguageSubtitle =>
      'இதை எப்போது வேண்டுமானாலும் அமைப்புகளில் மாற்றலாம்.';

  @override
  String get onboardingLocationTitle =>
      'உங்களுக்கு அருகிலுள்ள பட்டியல்களைக் கண்டறியுங்கள்';

  @override
  String get onboardingLocationSubtitle =>
      'செயலியைப் பயன்படுத்தும்போது மட்டும் 5–15 கி.மீ சுற்றளவில் உள்ள பட்டியல்கள் காட்டப்படும். பின்னணியில் ஒருபோதும் கண்காணிக்கப்படாது.';

  @override
  String get onboardingAllowLocation => 'இருப்பிடத்தை அனுமதி';

  @override
  String get onboardingUseDefaultArea =>
      'இயல்புநிலை நகரத்தைப் பயன்படுத்து (பெங்களூரு)';

  @override
  String get onboardingLocalitySearchHint =>
      'நகரம் அல்லது பகுதியைத் தேடு (எ.கா. பெங்களூரு, கொச்சி)';

  @override
  String get onboardingLocationDenied =>
      'இருப்பிட அனுமதி வழங்கப்படவில்லை. கீழே உங்கள் நகரத்தைத் தேர்ந்தெடுக்கவும் அல்லது இயல்புநிலைப் பகுதியுடன் தொடரவும்.';

  @override
  String get onboardingLocationOpenSettings => 'செயலி அமைப்புகளைத் திற';

  @override
  String get onboardingLocationOffline =>
      'ஆஃப்லைன் — விரைவான கேரளப் பகுதிகள் காட்டப்படுகின்றன';

  @override
  String get onboardingLocationEmpty =>
      'பொருந்தும் பகுதி இல்லை. \'பெங்களூரு\', \'மும்பை\', அல்லது \'கொச்சி\' என முயற்சிக்கவும்.';

  @override
  String get onboardingModesTitle => 'இன்று நீங்கள் என்ன தேடுகிறீர்கள்?';

  @override
  String get onboardingModesSubtitle =>
      'உங்கள் முகப்புத் திரையைத் தனிப்பயனாக்க ஒன்று அல்லது அதற்கு மேற்பட்ட வகைகளைத் தேர்ந்தெடுக்கவும்.';

  @override
  String get onboardingAiTitle => 'உங்கள் AI உதவியாளரை இணைக்கவும்';

  @override
  String get onboardingAiSubtitle =>
      'MCP வழியாக Claude, Gemini, ChatGPT, அல்லது Cursor மூலம் பட்டியல்களைத் தேடலாம், விலைகளை ஒப்பிடலாம், எச்சரிக்கைகளைப் பெறலாம்.';

  @override
  String get onboardingSignInConnectAi => 'உள்நுழைந்து AI இணை';

  @override
  String get onboardingStartExploring => 'ஆராயத் தொடங்கு';

  @override
  String get authSignInTitle => 'Sell-Ox-இல் உள்நுழைக';

  @override
  String get authSignInSubtitle =>
      'தொடர உங்கள் தொலைபேசி எண் அல்லது Google மூலம் சரிபார்க்கவும்.';

  @override
  String get authReasonDeals =>
      'உங்கள் எண்ணைப் பகிராமல் பாதுகாப்பாக உரையாட உள்நுழைக.';

  @override
  String get authReasonSell =>
      'பட்டியல்களை இடுகையிட உங்கள் எண்ணைச் சரிபார்க்கவும்.';

  @override
  String get authReasonDefault =>
      'பொருட்களைச் சேமிக்கவும், உரையாடவும், விலை கூறவும் உள்நுழைக.';

  @override
  String get authMobileNumberLabel => 'கைபேசி எண்';

  @override
  String get authMobileNumberHint => '10 இலக்க கைபேசி எண்';

  @override
  String get authMobileNumberInvalid =>
      'செல்லுபடியாகும் கைபேசி எண்ணை உள்ளிடவும்.';

  @override
  String get authSendOtp => '6 இலக்க OTP அனுப்பு';

  @override
  String get authSendingOtp => 'குறியீடு அனுப்பப்படுகிறது...';

  @override
  String get authOr => 'அல்லது';

  @override
  String get authContinueWithGoogle => 'Google உடன் தொடர்க';

  @override
  String get authGoogleUnavailable =>
      'இந்தப் பதிப்பில் Google உள்நுழைவு அமைக்கப்படவில்லை.';

  @override
  String get authDpdpNotice =>
      'தொடர்வதன் மூலம் Sell-Ox விதிமுறைகள் & தனியுரிமைக் கொள்கைக்கு (DPDP சட்டம் இணக்கமானது) ஒப்புக்கொள்கிறீர்கள்.';

  @override
  String get authOtpTitle => 'உங்கள் எண்ணைச் சரிபார்க்கவும்';

  @override
  String authOtpSentTo(String phone) {
    return '$phone எண்ணுக்கு அனுப்பப்பட்ட 6 இலக்கக் குறியீட்டை உள்ளிடவும்';
  }

  @override
  String get authOtpVerifyButton => 'சரிபார்த்துத் தொடர்க';

  @override
  String get authOtpVerifying => 'சரிபார்க்கப்படுகிறது...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds விநாடியில் OTP மீண்டும் அனுப்பு';
  }

  @override
  String get authOtpResendButton => 'OTP மீண்டும் அனுப்பு';

  @override
  String authOtpExpiresIn(String time) {
    return 'குறியீடு $time-இல் காலாவதியாகும்';
  }

  @override
  String get authOtpExpired =>
      'OTP காலாவதியாகிவிட்டது. புதிய குறியீட்டைக் கோரவும்.';

  @override
  String get authOtpInvalid => 'தவறான குறியீடு. மீண்டும் முயலவும்.';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'தவறான குறியீடு. இன்னும் $remaining முயற்சிகள் உள்ளன.';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'மிக அதிக OTP முயற்சிகள். $seconds விநாடியில் மீண்டும் முயலவும் அல்லது Google பயன்படுத்தவும்.';
  }

  @override
  String get authUseGoogleInstead =>
      'அதற்குப் பதிலாக Google உள்நுழைவைப் பயன்படுத்து';

  @override
  String get authNoInternet =>
      'இணைய இணைப்பு இல்லை. உள்நுழைய இணையத்துடன் இணைக்கவும்.';

  @override
  String get placeholderComingSoon => 'இந்தக் கட்டத்தில் விரைவில் வரும்.';

  @override
  String get navExploreSemantic => 'ஆராய்க வரைபடத் தாவல்';

  @override
  String get navBrowseSemantic => 'உலாவு பட்டியல் தாவல்';

  @override
  String get navSellSemantic => 'பட்டியல் உருவாக்கு (விற்க)';

  @override
  String get navDealsSemantic => 'டீல்கள் தாவல்';

  @override
  String get navMeSemantic => 'நான் சுயவிவரத் தாவல்';

  @override
  String get actionEdit => 'திருத்து';

  @override
  String get actionDelete => 'நீக்கு';

  @override
  String get actionViewAll => 'அனைத்தையும் பார்';

  @override
  String get actionChat => 'உரையாடு';

  @override
  String get actionMakeOffer => 'விலை கூறு';

  @override
  String get actionClear => 'அழி';

  @override
  String get actionDone => 'முடிந்தது';

  @override
  String get actionCopy => 'நகலெடு';

  @override
  String get actionCopied => 'நகலெடுக்கப்பட்டது';

  @override
  String get actionSignIn => 'உள்நுழைக';

  @override
  String get actionSignOut => 'வெளியேறு';

  @override
  String get statusLoading => 'ஏற்றப்படுகிறது...';

  @override
  String get statusEmpty => 'இன்னும் காட்ட எதுவும் இல்லை';

  @override
  String get statusOfflineShort => 'ஆஃப்லைன்';

  @override
  String get statusDraft => 'வரைவு';

  @override
  String get statusSold => 'விற்றது';

  @override
  String get statusReserved => 'ஒதுக்கப்பட்டது';

  @override
  String get statusExpired => 'காலாவதியானது';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count படிக்காத செய்திகள்',
      one: '1 படிக்காத செய்தி',
      zero: 'படிக்காத செய்திகள் இல்லை',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count ஒப்புதல்கள் நிலுவையில்',
      one: '1 ஒப்புதல் நிலுவையில்',
      zero: 'நிலுவையில் ஒப்புதல்கள் இல்லை',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count புகைப்படங்கள்',
      one: '1 புகைப்படம்',
      zero: 'புகைப்படங்கள் இல்லை',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI செயல் ஒப்புதல்கள்';

  @override
  String get agentActionsSubtitle =>
      'உங்கள் இணைக்கப்பட்ட AI உதவியாளர் கோரிய செயல்களை மதிப்பாய்வு செய்து ஒப்புதல் அளிக்கவும்.';

  @override
  String get assistantTitle => 'Sell-Ox உதவியாளர்';

  @override
  String get assistantSubtitle =>
      'பட்டியல்களைக் கண்டறிய, விலைகளை ஒப்பிட அல்லது எச்சரிக்கைகளை அமைக்க ஆங்கிலம் அல்லது மலையாளத்தில் கேளுங்கள்.';

  @override
  String get searchImageTitle => 'காட்சித் தேடல்';

  @override
  String get searchImageSubtitle =>
      'அருகிலுள்ள ஒத்த பட்டியல்களைக் கண்டறிய புகைப்படம் எடுக்கவும் அல்லது தேர்ந்தெடுக்கவும்.';

  @override
  String get sellVerifyPhonePrompt =>
      'பட்டியலை இடுகையிடும் முன் உங்கள் தொலைபேசி எண்ணைச் சரிபார்க்கவும்.';

  @override
  String get offerTitle => 'விலைச் சலுகைகள்';

  @override
  String get offerSendTitle => 'விலை கூறுங்கள்';

  @override
  String get offerCounterTitle => 'மாற்று விலைச் சலுகை';

  @override
  String get offerAmountLabel => 'சலுகைத் தொகை (₹)';

  @override
  String get offerAmountHint => 'உங்கள் சலுகை விலையை உள்ளிடவும்';

  @override
  String get offerAmountInvalid => 'செல்லுபடியாகும் சலுகைத் தொகையை உள்ளிடவும்.';

  @override
  String get offerMessageHint => 'விற்பனையாளருக்கு விருப்பக் குறிப்பு';

  @override
  String get offerSubmitButton => 'சலுகை அனுப்பு';

  @override
  String get offerCounterButton => 'மாற்று விலை';

  @override
  String get offerAcceptButton => 'சலுகையை ஏற்றுக்கொள்';

  @override
  String get offerRejectButton => 'சலுகையை நிராகரி';

  @override
  String get offerWithdrawButton => 'சலுகையைத் திரும்பப் பெறு';

  @override
  String get offerStatusPending => 'நிலுவையில்';

  @override
  String get offerStatusAccepted => 'ஏற்றுக்கொள்ளப்பட்டது';

  @override
  String get offerStatusRejected => 'நிராகரிக்கப்பட்டது';

  @override
  String get offerStatusCountered => 'மாற்று விலை வழங்கப்பட்டது';

  @override
  String get offerStatusWithdrawn => 'திரும்பப் பெறப்பட்டது';

  @override
  String get offerStatusExpired => 'காலாவதியானது';

  @override
  String offerExpiresIn(String time) {
    return 'சலுகை $time-இல் காலாவதியாகும்';
  }

  @override
  String get offerSentConfirmation => 'சலுகை விற்பனையாளருக்கு அனுப்பப்பட்டது.';

  @override
  String get offerAcceptedConfirmation =>
      'சலுகை ஏற்றுக்கொள்ளப்பட்டது. உரையாடலில் பாதுகாப்பாக நேரில் சந்திப்பதைத் திட்டமிடுங்கள்.';

  @override
  String get offerEmptyState => 'இன்னும் சலுகைகள் இல்லை.';

  @override
  String get fairPriceTitle => 'நியாய விலை மதிப்பீடு';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'வழக்கமான வரம்பு: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'சந்தை நடுவிலை: $median';
  }

  @override
  String fairPriceIqrLabel(String p25, String p75) {
    return 'IQR வரம்பு (P25–P75): $p25 – $p75';
  }

  @override
  String fairPriceComparableCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count ஒப்பிடக்கூடிய பட்டியல்களின் அடிப்படையில்',
      one: '1 ஒப்பிடக்கூடிய பட்டியலின் அடிப்படையில்',
      zero: 'ஒப்பிடக்கூடிய பட்டியல்கள் இல்லை',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'நம்பகமான மதிப்பீட்டிற்கு அருகிலுள்ள தரவு போதுமானதாக இல்லை.';

  @override
  String get fairPriceDisclaimer =>
      'மதிப்பீடுகள் அருகிலுள்ள சமீபத்திய ஒத்த பட்டியல்களை அடிப்படையாகக் கொண்டவை; பொருளின் நிலையைப் பொறுத்து மாறுபடலாம்.';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'சந்தை நடுவிலையை விட $percent% குறைவு';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'சந்தை நடுவிலையை விட $percent% அதிகம்';
  }

  @override
  String get assistantInputHint =>
      'ஆங்கிலம் அல்லது மலையாளத்தில் எதையும் கேளுங்கள்...';

  @override
  String get assistantSendSemantic => 'உதவியாளருக்குச் செய்தி அனுப்பு';

  @override
  String get assistantThinking => 'யோசிக்கிறது...';

  @override
  String get assistantClearChat => 'உரையாடலை அழி';

  @override
  String get assistantError =>
      'உதவியாளரால் இப்போது பதிலளிக்க முடியவில்லை. மீண்டும் முயலவும்.';

  @override
  String get assistantWelcome =>
      'வணக்கம்! அருகிலுள்ள பட்டியல்களைத் தேடவும், நியாய விலைகளைச் சரிபார்க்கவும், எச்சரிக்கைகளை அமைக்கவும் என்னால் உதவ முடியும்.';

  @override
  String get assistantSuggestionNearby => 'அருகிலுள்ள ஸ்கூட்டர்களைக் கண்டறி';

  @override
  String get assistantSuggestionFairPrice => 'இந்த விலை நியாயமானதா?';

  @override
  String get assistantSuggestionAlert => 'விலை குறையும்போது எச்சரி';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count பொருந்தும் பட்டியல்கள் கிடைத்தன',
      one: '1 பொருந்தும் பட்டியல் கிடைத்தது',
      zero: 'பொருந்தும் பட்டியல்கள் இல்லை',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'ஒப்புதலுக்காகக் காத்திருக்கிறது';

  @override
  String get agentActionStatusApproved => 'ஒப்புதல் அளிக்கப்பட்டது';

  @override
  String get agentActionStatusRejected => 'நிராகரிக்கப்பட்டது';

  @override
  String get agentActionStatusExpired => 'காலாவதியானது';

  @override
  String get agentActionStatusExecuted => 'முடிந்தது';

  @override
  String get agentActionConfirmApprove =>
      'இந்த AI செயலுக்கு ஒப்புதல் அளிக்கவா?';

  @override
  String get agentActionConfirmReject => 'இந்த AI செயலை நிராகரிக்கவா?';

  @override
  String get agentActionEmpty =>
      'உங்கள் ஒப்புதலுக்காகக் காத்திருக்கும் AI செயல்கள் இல்லை.';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName கோரியது';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time-இல் காலாவதியாகும்';
  }

  @override
  String get agentActionHitlNotice =>
      'இணைக்கப்பட்ட AI உதவியாளர்களின் மாற்றச் செயல்களுக்கு எப்போதும் உங்கள் நேரடி ஒப்புதல் தேவை.';

  @override
  String get boostTitle => 'பட்டியலை விளம்பரப்படுத்து';

  @override
  String get boostSubtitle =>
      'முன்னுரிமை இடத்தின் மூலம் அருகிலுள்ள அதிக வாங்குபவர்களைச் சென்றடையுங்கள்.';

  @override
  String get boostPlan3Days => '3-நாள் பூஸ்ட்';

  @override
  String get boostPlan7Days => '7-நாள் பூஸ்ட்';

  @override
  String get boostPlanTop7Days => 'முதல் இடம் (7 நாட்கள்)';

  @override
  String get boostCheckoutCta => 'கட்டணம் செலுத்தத் தொடர்க';

  @override
  String get boostActiveLabel => 'பூஸ்ட் செயல்பாட்டில்';

  @override
  String boostExpiresOn(String date) {
    return 'பூஸ்ட் $date அன்று முடியும்';
  }

  @override
  String get boostFairnessCapNote =>
      'நியாய வரம்பு: ஒரு பக்கத்திற்கு அதிகபட்சம் 2 விளம்பரப் பட்டியல்கள்.';

  @override
  String get nudgePriceDropTitle => 'பரிந்துரைக்கப்பட்ட விலை குறைப்பு';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'அருகிலுள்ள அதிக வாங்குபவர்களை ஈர்க்க உங்கள் விலையை $suggestedPrice ஆகக் குறைக்கவும்.';
  }

  @override
  String get nudgePriceDropApply => 'விலையைப் பயன்படுத்து';

  @override
  String get nudgePriceDropDismiss => 'நிராகரி';

  @override
  String get scamShieldTitle => 'மோசடி பாதுகாப்பு எச்சரிக்கை';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox-இல் பாதுகாப்பாக இருங்கள். பொருளைப் பார்க்கும் முன் முன்பணம் செலுத்தவோ OTP பகிரவோ வேண்டாம்.';

  @override
  String get scamShieldOffPlatformPayment =>
      'செயலிக்கு வெளியே அல்லது சந்தேகத்திற்கிடமான இணைப்புகள் வழியாகப் பணம் செலுத்தக் கோருவதில் எச்சரிக்கையாக இருங்கள்.';

  @override
  String get scamShieldOtpWarning =>
      'உங்கள் OTP, UPI PIN அல்லது வங்கி விவரங்களை யாரிடமும் பகிர வேண்டாம்.';

  @override
  String get scamShieldAdvanceWarning =>
      'சரிபார்க்கப்படாத பொருட்களுக்கு முன்பணம் அல்லது கூரியர் கட்டணம் அனுப்புவதைத் தவிர்க்கவும்.';

  @override
  String get scamShieldReportButton => 'சந்தேகத்திற்குரிய செயலைப் புகாரளி';

  @override
  String get scamShieldSafetyTipsButton => 'பாதுகாப்புக் குறிப்புகள்';

  @override
  String get scamShieldDismissButton => 'புரிந்தது';

  @override
  String get quietHoursTitle => 'அமைதி நேரம்';

  @override
  String get quietHoursSubtitle =>
      'நீங்கள் ஓய்வெடுக்கும்போது அவசரமற்ற அறிவிப்புகளை மௌனமாக்குங்கள்.';

  @override
  String get quietHoursToggleLabel => 'அமைதி நேரத்தை இயக்கு';

  @override
  String get quietHoursStartLabel => 'தொடக்க நேரம்';

  @override
  String get quietHoursEndLabel => 'முடிவு நேரம்';

  @override
  String quietHoursActiveHint(String time) {
    return '$time வரை அறிவிப்புகள் மௌனமாக்கப்பட்டுள்ளன';
  }

  @override
  String get quietHoursSaved => 'அமைதி நேரம் புதுப்பிக்கப்பட்டது.';

  @override
  String get lowDataModeTitle => 'குறைந்த தரவுப் பயன்முறை';

  @override
  String get lowDataModeSubtitle =>
      'மெதுவான இணைப்புகளில் மொபைல் தரவுப் பயன்பாட்டைக் குறைக்கவும்.';

  @override
  String get lowDataModeToggleLabel => 'குறைந்த தரவுப் பயன்முறையை இயக்கு';

  @override
  String get lowDataModeDescription =>
      'குறைந்த தெளிவுள்ள புகைப்படங்களை ஏற்றும், வீடியோ தானியங்கி இயக்கத்தை முடக்கும், வரைபடங்களை நீண்ட நேரம் சேமிக்கும்.';

  @override
  String get oauthClientsTitle => 'இணைக்கப்பட்ட AI உதவியாளர்கள்';

  @override
  String get oauthClientsSubtitle =>
      'உங்கள் Sell-Ox கணக்குடன் இணைக்கப்பட்ட வெளிப்புறச் செயலிகளை நிர்வகிக்கவும்.';

  @override
  String get oauthClientsEmpty =>
      'இன்னும் AI உதவியாளர்கள் எதுவும் இணைக்கப்படவில்லை.';

  @override
  String get oauthClientDisconnect => 'துண்டி';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName-ஐ துண்டிக்கவா? இது உடனடியாக உங்கள் கணக்கிற்கான அணுகலை இழக்கும்.';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'கடைசியாகப் பயன்படுத்தியது $time';
  }

  @override
  String get oauthScopeWriteBadge => 'எழுத்து அணுகல்';

  @override
  String get oauthScopeListingsWrite => 'பட்டியல்களை வரைந்து திருத்து';

  @override
  String get oauthScopeOffersWrite => 'சலுகைகளைத் தயாரி';

  @override
  String get oauthScopeAlertsWrite => 'எச்சரிக்கைகளை நிர்வகி';

  @override
  String get videoTitle => 'குறு வீடியோ';

  @override
  String get videoAddButton => 'குறு வீடியோ சேர்';

  @override
  String get videoRecordButton => 'வீடியோ பதிவு செய்';

  @override
  String get videoPickButton => 'கேலரியிலிருந்து தேர்ந்தெடு';

  @override
  String videoDurationLimitHint(int seconds) {
    return '$seconds விநாடி வரை குறு வீடியோ';
  }

  @override
  String get videoUploading => 'வீடியோ பதிவேற்றப்படுகிறது...';

  @override
  String get videoProcessing => 'வீடியோ செயலாக்கப்படுகிறது...';

  @override
  String get videoReady => 'வீடியோ தயார்';

  @override
  String get videoRemoveButton => 'வீடியோவை நீக்கு';

  @override
  String get videoPlaySemantic => 'வீடியோ இயக்கு';

  @override
  String get videoPauseSemantic => 'வீடியோ இடைநிறுத்து';

  @override
  String get videoMuteSemantic => 'வீடியோ ஒலியை நிறுத்து';

  @override
  String get videoUnmuteSemantic => 'வீடியோ ஒலியை இயக்கு';

  @override
  String videoErrorTooLong(int seconds) {
    return 'வீடியோ $seconds விநாடிகள் அல்லது அதற்குக் குறைவாக இருக்க வேண்டும்.';
  }

  @override
  String get videoErrorUploadFailed =>
      'வீடியோ பதிவேற்றம் தோல்வியடைந்தது. மீண்டும் முயலவும்.';

  @override
  String get languagePickerTitle => 'மொழியைத் தேர்ந்தெடுக்கவும்';

  @override
  String get languageSearchHint => 'மொழியைத் தேடு';

  @override
  String get languageBetaBadge => 'பீட்டா';

  @override
  String get languageListingNote =>
      'பட்டியல்கள் ஆங்கிலத்தில் எழுதப்படுகின்றன. வகைகளும் லேபிள்களும் உங்கள் மொழியில் தோன்றும்.';

  @override
  String get languageComingSoonHeader => 'விரைவில் வரும்';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language விரைவில் வரும் — இப்போது $fallback காட்டப்படுகிறது.';
  }

  @override
  String get agentActionsAppBarTitle => 'முகவர் செயல் இன்பாக்ஸ்';

  @override
  String get agentActionsAll => 'அனைத்தும்';

  @override
  String get agentActionsPending => 'நிலுவையில்';

  @override
  String get agentActionsApproved => 'ஒப்புதல்';

  @override
  String get agentActionsRejected => 'நிராகரிப்பு';

  @override
  String get agentActionsExpired => 'காலாவதி';

  @override
  String get agentActionsEmptyState =>
      'தற்போது ஒப்புதலுக்காகக் காத்திருக்கும் முகவர் செயல்கள் எதுவும் இல்லை.';

  @override
  String get agentActionsApprove => 'ஒப்புதல் அளி';

  @override
  String get agentActionsEditAndApprove => 'திருத்தி ஒப்புதல் அளி';

  @override
  String get agentActionsReject => 'நிராகரி';

  @override
  String get agentActionsCancel => 'ரத்துசெய்';

  @override
  String get agentActionsRefresh => 'புதுப்பி';

  @override
  String get agentActionsDismiss => 'மூடு';

  @override
  String get agentActionsStaleBannerTitle =>
      'செயல் நிலை மாறிவிட்டது (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'ஒப்புதல் அளிக்கும் முன் மதிப்பாய்வு செய்து திருத்தவும்';

  @override
  String get agentActionsProposedChanges => 'பரிந்துரைக்கப்பட்ட மாற்றங்கள்';

  @override
  String get agentActionsInvalidAmount =>
      'சரியான நேர்மறை INR தொகையை உள்ளிடவும்';

  @override
  String get agentActionsBefore => 'முன்பு';

  @override
  String get agentActionsAfter => 'பின்பு';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count நிலுவையில்';
  }

  @override
  String get agentActionsCountdownExpired => 'காலாவதி';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hoursம $minutesநி மீதம்';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutesநி $secondsவி மீதம்';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$secondsவி மீதம்';
  }

  @override
  String get aiConnectAppBarTitle => 'உங்கள் AI-ஐ இணைக்கவும் (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT அல்லது Cursor-இல் Sell-Ox-ஐப் பயன்படுத்தவும்';

  @override
  String get aiConnectHeroSubhead =>
      'Technopark அருகிலுள்ள மனைகளைப் பற்றி உங்கள் AI-இடம் கேளுங்கள், பைக்குகளை ஒப்பிடுங்கள் அல்லது நியாயமான விலைகளை உடனுக்குடன் சரிபாருங்கள்.';

  @override
  String get aiConnectTryAskingTitle => 'உங்கள் AI-இடம் கேட்டுப் பாருங்கள்';

  @override
  String get aiConnectCopiedToast => 'கிளிப்போர்டில் நகலெடுக்கப்பட்டது';

  @override
  String get aiConnectServerOnline => 'சர்வர் ஆன்லைனில்';

  @override
  String get aiConnectServerOffline => 'சர்வர் ஆஃப்லைனில்';

  @override
  String get aiConnectCopyUrl => 'URL நகலெடு';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'இன்று $used / $limit அழைப்புகள் ($tier)';
  }

  @override
  String get aiConnectResetsAtIst =>
      'தினமும் காலை 05:30 AM IST-க்கு மீட்டமைக்கப்படும்';

  @override
  String get aiConnectShowOnceTitle =>
      'இந்த டோக்கனை இப்போதே நகலெடுக்கவும் — இது மீண்டும் காட்டப்படாது';

  @override
  String get aiConnectShowOnceBody =>
      'உங்கள் பாதுகாப்பிற்காக, Sell-Ox ஒருவழி SHA-256 ஹாஷை மட்டுமே சேமிக்கிறது.';

  @override
  String get aiConnectCopyToken => 'டோக்கனை நகலெடு';

  @override
  String get aiConnectDismiss => 'நிராகரி';

  @override
  String get aiConnectConfigSnippetsTitle =>
      '1-தட்டல் கிளையன்ட் அமைப்புத் துணுக்குகள்';

  @override
  String get aiConnectCopyConfig => 'அமைப்பை நகலெடு';

  @override
  String get aiConnectPatSectionTitle => 'தனிப்பட்ட அணுகல் டோக்கன்கள் (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT உருவாக்கு';

  @override
  String get aiConnectNoTokensYet =>
      'இன்னும் டோக்கன்கள் இல்லை. உங்கள் AI கிளையன்ட்டை இணைக்க படிக்க-மட்டுமான PAT-ஐ உருவாக்கவும்.';

  @override
  String get aiConnectRevoke => 'ரத்து செய்';

  @override
  String get aiConnectRevokeAllTitle => 'அனைத்து AI அணுகலையும் ரத்து செய்';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'அனைத்து AI கிளையன்ட்களிலும் செயலில் உள்ள PAT டோக்கன்களை உடனடியாகச் செல்லாததாக்கவும்.';

  @override
  String get aiConnectRevokeAllConfirmTitle =>
      'அனைத்து AI டோக்கன்களையும் ரத்து செய்யவா?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'இணைக்கப்பட்ட ஒவ்வொரு AI கிளையன்ட்டும் உடனடியாக அணுகலை இழக்கும் (401 UNAUTHORIZED).';

  @override
  String get aiConnectCancel => 'ரத்து செய்';

  @override
  String get aiConnectConfirm => 'உறுதி செய்';

  @override
  String get aiConnectAuditTitle => 'MCP தணிக்கைப் பதிவு';

  @override
  String get aiConnectAuditEmpty =>
      'இன்னும் AI கருவி செயல்பாடு இல்லை — மேலே உள்ள அமைப்பை நகலெடுத்து Sell-Ox பற்றி உங்கள் AI-இடம் கேளுங்கள்!';

  @override
  String get aiConnectLoadMore => 'மேலும் ஏற்று';

  @override
  String get aiConnectCreatePatTitle => 'தனிப்பட்ட அணுகல் டோக்கனை உருவாக்கு';

  @override
  String get aiConnectTokenLabel => 'டோக்கன் பெயர்';

  @override
  String get aiConnectTokenLabelHint => 'எ.கா. Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'அனுமதிகள் (கட்டம் 1 படிக்க-மட்டும்)';

  @override
  String get aiConnectPhase2Badge => 'கட்டம் 2';

  @override
  String get aiConnectExpiryLabel => 'காலாவதி';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days நாட்கள்';
  }

  @override
  String get aiConnectAllTools => 'அனைத்தும்';

  @override
  String get aiConnectNeverUsed => 'பயன்படுத்தப்படவில்லை';

  @override
  String get aiConnectRefresh => 'புதுப்பி';

  @override
  String get aiConnectConnectedOauthTitle =>
      'இணைக்கப்பட்ட OAuth 2.1 கிளையன்ட்கள்';

  @override
  String get aiConnectScopeListingsReadLabel => 'விளம்பரங்களைப் படி';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'பொது விளம்பரங்களைத் தேடுங்கள், உலாவுங்கள், ஒப்பிடுங்கள் மற்றும் ஆய்வு செய்யுங்கள்.';

  @override
  String get aiConnectScopeMarketReadLabel => 'சந்தைப் புள்ளிவிவரங்களைப் படி';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'நியாயமான விலை வரம்புகள், பகுதி சராசரிகள் மற்றும் விலை போக்குகள்.';

  @override
  String get aiConnectScopeAccountReadLabel => 'என் கணக்கைப் படி';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'உங்கள் சேமித்த பொருட்கள், எச்சரிக்கைகள் மற்றும் விளம்பரச் சுருக்கங்களைக் காண்க.';

  @override
  String get aiConnectScopeListingsWriteLabel => 'விளம்பரங்களை எழுது';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'விளம்பரங்களை வரைவு செய், புதுப்பி, வெளியிடு அல்லது விற்றதாகக் குறி (HITL ஒப்புதல்).';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'எச்சரிக்கைகளை நிர்வகி';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'சேமித்த தேடல்கள் மற்றும் கண்காணிப்புப் பட்டியலை உருவாக்கவும் அல்லது இடைநிறுத்தவும்.';

  @override
  String get aiConnectScopeOffersWriteLabel => 'சலுகைகளை அனுப்பு';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'உங்கள் வெளிப்படையான ஒப்புதலுக்குப் பிறகு சலுகைகளை முன்மொழியவும்.';

  @override
  String get aiConnectStarterPlotsTitle => 'சிறந்த மதிப்பு மனைகள்';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam-இலிருந்து 5 km-க்குள் ₹60 லட்சத்திற்குக் குறைவான சிறந்த குடியிருப்பு மனைகளைக் கண்டறிந்து cent விலைகளை ஒப்பிடவும்.';

  @override
  String get aiConnectStarterScooterTitle => 'ஸ்கூட்டர் விலைச் சரிபார்ப்பு';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram-இல் ₹55,000-க்குக் குறைவான Honda Activa விளம்பரங்களை ஒப்பிட்டு சிறந்த சலுகைகளைக் காட்டவும்.';

  @override
  String get aiConnectStarterLaptopTitle => 'அருகிலுள்ள லேப்டாப் சலுகைகள்';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom அல்லது Kowdiar அருகே ₹45,000-க்குக் குறைவான 16 GB RAM கொண்ட சரிபார்க்கப்பட்ட லேப்டாப்களைப் பட்டியலிடவும்.';

  @override
  String get aiConnectOauthEmpty =>
      'இன்னும் இணைக்கப்பட்ட OAuth 2.1 கிளையன்ட்கள் இல்லை.';

  @override
  String get aiConnectOauthDisconnect => 'துண்டி';

  @override
  String get aiConnectOauthWriteNotice =>
      'எழுத்து அனுமதிகளுக்கு உங்கள் வெளிப்படையான HITL ஒப்புதல் தேவை.';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'எப்போதும் கேள் (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'ஒவ்வொரு எழுத்து கருவி அழைப்பும் உங்கள் பரிசீலனைக்காக நிலுவையிலுள்ள HITL முன்மொழிவை உருவாக்கும்.';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'குறைந்த அபாயச் செயல்களை அனுமதி (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING & ASK_QUESTION தானாக ஏற்கப்படும்; அதிக தாக்கமுள்ள மாற்றங்களுக்கு ஒப்புதல் தேவை.';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'எழுத்துகளை ஒருபோதும் அனுமதிக்காதே (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'இந்த MCP கிளையன்ட்டின் அனைத்து எழுத்து/மாற்றக் கருவி அழைப்புகளையும் தடுக்கும் (படிக்க-மட்டும் அணுகல்).';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName-க்கான MCP ஒப்புதல் கொள்கை';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP ஒப்புதல் கொள்கை';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'எச்சரிக்கை (NEVER_ALLOW): $clientName-இலிருந்து வரும் அனைத்து எழுத்து மற்றும் மாற்றக் கருவி அழைப்புகளும் HITL முன்மொழிவுகள் வரிசைப்படுத்தப்படாமல் உடனடியாக நிராகரிக்கப்படும்.';
  }

  @override
  String get alertsTitle => 'சேமித்த தேடல்கள் & விழிப்பூட்டல்கள்';

  @override
  String get alertsSettingsTooltip => 'விழிப்பூட்டல் விருப்பங்கள்';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit இல் $used விழிப்பூட்டல்கள் பயன்படுத்தப்பட்டன';
  }

  @override
  String get alertsQuotaReached =>
      'விழிப்பூட்டல் வரம்பு எட்டப்பட்டது — பயன்படுத்தாத தேடலை நீக்கவும் அல்லது மேம்படுத்தவும்';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius கி.மீ சுற்றளவு';
  }

  @override
  String get alertsPolygonBadge => 'வரைந்த பகுதி';

  @override
  String alertsNewMatches(int count) {
    return '$count புதியவை';
  }

  @override
  String get alertsPausedLabel => 'இடைநிறுத்தப்பட்டது';

  @override
  String get alertsFrequencyInstant => 'உடனடி';

  @override
  String get alertsFrequencyDaily => 'தினசரி';

  @override
  String get alertsFrequencyWeekly => 'வாராந்திர';

  @override
  String get alertsFrequencyOff => 'முடக்கம்';

  @override
  String get alertsFrequencyUnknown => 'தெரியவில்லை';

  @override
  String get alertsFrequencyInstantDesc =>
      'பொருத்தங்கள் வந்தவுடன் உடனடியாகத் தெரிவிக்கப்படும்.';

  @override
  String get alertsFrequencyDailyDesc => 'தினமும் ஒரு சுருக்கத் தொகுப்பு.';

  @override
  String get alertsFrequencyWeeklyDesc => 'வாரத்திற்கு ஒரு சுருக்கத் தொகுப்பு.';

  @override
  String get alertsFrequencyOffDesc =>
      'இடைநிறுத்தப்பட்டது — அறிவிப்புகள் அனுப்பப்படாது.';

  @override
  String get alertsViewMatches => 'பொருத்தங்களைப் பார்';

  @override
  String get alertsShowOnMap => 'வரைபடம்';

  @override
  String get alertsRename => 'பெயர் மாற்று';

  @override
  String get alertsRenameTitle => 'விழிப்பூட்டல் பெயரை மாற்று';

  @override
  String get alertsNameFieldLabel => 'விழிப்பூட்டல் பெயர்';

  @override
  String get alertsDelete => 'நீக்கு';

  @override
  String get alertsDeleteTitle => 'சேமித்த தேடலை நீக்கவா?';

  @override
  String get alertsDeleteMessage =>
      'இந்தத் தேடலுக்கான விழிப்பூட்டல்கள் இனி வராது.';

  @override
  String get alertsSave => 'சேமி';

  @override
  String get alertsCancel => 'ரத்து';

  @override
  String get alertsEmptyTitle => 'சேமித்த தேடல் விழிப்பூட்டல்கள் இல்லை';

  @override
  String get alertsEmptySubtitle =>
      'ஆராய்வில் அல்லது உலாவலில் வடிகட்டி, உடனடி விழிப்பூட்டல்களைப் பெற \'தேடலைச் சேமி\' என்பதைத் தட்டவும்.';

  @override
  String get alertsExploreMap => 'வரைபடத்தை ஆராய்';

  @override
  String get alertsLoadError => 'சேமித்த தேடல்களை ஏற்ற முடியவில்லை';

  @override
  String get alertsUpdateError => 'விழிப்பூட்டலைப் புதுப்பிக்க முடியவில்லை';

  @override
  String get alertsRetry => 'மீண்டும் முயல்க';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'பலபக்கப் பகுதி முன்னோட்டம் ($count முனைகள்)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'பகுதி முன்னோட்டம்';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI உதவியாளர்';

  @override
  String get assistantComposerHint =>
      'பட்டியல்கள், நியாயமான விலைகள் அல்லது சலுகைகள் பற்றி கேளுங்கள்...';

  @override
  String get assistantSend => 'அனுப்பு';

  @override
  String get assistantStop => 'நிறுத்து';

  @override
  String get assistantAskAiTitle => 'AI-யிடம் கேள்';

  @override
  String get assistantAskAiSubtitle =>
      'உங்கள் செயலில் உள்ள முறை, இடம் மற்றும் மொழியை அறிந்தது.';

  @override
  String get assistantListingContextPrefix => 'பட்டியல்:';

  @override
  String get assistantClearScope => 'அழி';

  @override
  String get assistantApprovalRequired => 'ஒப்புதல் தேவை';

  @override
  String get assistantApprove => 'ஒப்புக்கொள்';

  @override
  String get assistantReject => 'நிராகரி';

  @override
  String get assistantApproved => 'ஒப்புக்கொள்ளப்பட்டது';

  @override
  String get assistantRejected => 'நிராகரிக்கப்பட்டது';

  @override
  String get assistantToolRunning => 'இயங்குகிறது...';

  @override
  String get assistantToolDone => 'முடிந்தது';

  @override
  String get assistantToolFailed => 'தோல்வியடைந்தது';

  @override
  String get assistantViewListing => 'பார்';

  @override
  String get assistantRetry => 'மீண்டும் முயல்க';

  @override
  String get assistantStreaming => 'சிந்திக்கிறது...';

  @override
  String get assistantSendOfferLabel => 'சலுகை அனுப்பு';

  @override
  String get assistantAskSellerLabel => 'விற்பனையாளரிடம் கேள்வி கேள்';

  @override
  String get assistantDefaultFairDealsLabel => 'அருகிலுள்ள நல்ல சலுகைகள்';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'தற்போது எனக்கு அருகிலுள்ள சிறந்த சலுகைப் பட்டியல்களைக் காட்டு.';

  @override
  String get assistantDefaultCompareLabel => 'சிறந்த விருப்பங்களை ஒப்பிடு';

  @override
  String get assistantDefaultComparePrompt =>
      'இந்த முறையில் உள்ள சிறந்த 3 பட்டியல்களை விலை மற்றும் மதிப்பின் அடிப்படையில் ஒப்பிடு.';

  @override
  String get assistantDefaultDraftOfferLabel => 'சலுகையைத் தயார் செய்';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'எனக்குப் பிடித்த பட்டியலுக்கு நியாயமான சலுகையைத் தயார் செய்ய உதவு.';

  @override
  String get browseFilters => 'வடிப்பான்கள்';

  @override
  String get browseSort => 'வரிசை';

  @override
  String get browseMapView => 'வரைபடம்';

  @override
  String get browseResetAll => 'அனைத்தையும் மீட்டமை';

  @override
  String get browseAllCategories => 'அனைத்தும்';

  @override
  String get browseGridTooltip => 'கட்டக் காட்சி';

  @override
  String get browseListTooltip => 'பட்டியல் காட்சி';

  @override
  String get browseEmptyTitle => 'இந்த வடிப்பான்களுக்குப் பொருத்தங்கள் இல்லை';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'தற்போது $radiusKm km சுற்றளவில் விளம்பரங்கள் இல்லை.';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'தற்போது $areaLabel பகுதியில் விளம்பரங்கள் இல்லை.';
  }

  @override
  String get browseAllIndiaLabel => 'அனைத்து இந்தியா';

  @override
  String get browseWidenRadius => 'பகுதியை விரிவாக்கு';

  @override
  String get browseClearFilters => 'வடிப்பான்களை அழி';

  @override
  String get browseRetry => 'மீண்டும் முயற்சி';

  @override
  String get browseRetryLoadMore => 'மேலும் ஏற்ற மீண்டும் முயற்சி';

  @override
  String get browseEndOfFeed =>
      'பொருந்தும் அனைத்து விளம்பரங்களையும் பார்த்துவிட்டீர்கள்';

  @override
  String get browseOfflineBanner =>
      'ஆஃப்லைன் — சேமித்த விளம்பரங்கள் காட்டப்படுகின்றன';

  @override
  String get browseErrorLoading => 'தற்போது விளம்பரங்களை ஏற்ற முடியவில்லை';

  @override
  String get browseSelectCategoryHint =>
      'துல்லியமான வடிப்பான்களுக்கு துணை வகையைத் தேர்ந்தெடுக்கவும்';

  @override
  String browseResultsCount(int count) {
    return '$count முடிவுகள்';
  }

  @override
  String get browseSortNewest => 'புதியவை';

  @override
  String get browseSortNearest => 'அருகிலுள்ளவை';

  @override
  String get browseSortPriceAsc => 'விலை: குறைவிலிருந்து அதிகம்';

  @override
  String get browseSortPriceDesc => 'விலை: அதிகத்திலிருந்து குறைவு';

  @override
  String get browseSortRelevance => 'பொருத்தம்';

  @override
  String get browseSortBestValue => 'சிறந்த மதிப்பு';

  @override
  String get browseSortMostSaved => 'அதிகம் சேமிக்கப்பட்டவை';

  @override
  String get browseSortSubtitleBestValue =>
      'நியாய விலை, தூரம் மற்றும் நம்பிக்கையின் அடிப்படையில்';

  @override
  String get browseSortSubtitleNewest => 'சமீபத்திய விளம்பரங்கள் முதலில்';

  @override
  String get browseSortSubtitleNearest => 'அருகிலுள்ள விளம்பரங்கள் முதலில்';

  @override
  String get browseSortSubtitlePriceAsc => 'குறைந்த விலை முதலில்';

  @override
  String get browseSortSubtitlePriceDesc => 'அதிக விலை முதலில்';

  @override
  String get browseSortSubtitleRelevance => 'சிறந்த சொல் பொருத்தம் முதலில்';

  @override
  String get browseSortSubtitleMostSaved =>
      'வாங்குபவர்களால் அதிகம் சேமிக்கப்பட்டவை';

  @override
  String get browseRailRecentlyViewed => 'சமீபத்தில் பார்த்தவை';

  @override
  String get browseRailBecauseYouSaved => 'நீங்கள் சேமித்ததன் அடிப்படையில்';

  @override
  String get browseReset => 'மீட்டமை';

  @override
  String get browseDistanceAndArea => 'தூரம் & பகுதி';

  @override
  String get browseOffAnyArea => 'அணைக்கப்பட்டது (எந்தப் பகுதியும்)';

  @override
  String get browseListingType => 'விளம்பர வகை';

  @override
  String get browseListingTypeSale => 'விற்பனை';

  @override
  String get browseListingTypeRent => 'வாடகை';

  @override
  String get browseListingTypeFree => 'இலவசம்';

  @override
  String get browseCondition => 'நிலை';

  @override
  String get browseByCategory => 'வகை வாரியாக உலாவு';

  @override
  String get browsePickSubCategoryHint =>
      'மேலும் குறிப்பிட்ட வடிப்பான்களுக்கு துணை வகையைத் தேர்ந்தெடுக்கவும்';

  @override
  String get browseApplyFilters => 'வடிப்பான்களைப் பயன்படுத்து';

  @override
  String get browseDistance => 'தூரம்';

  @override
  String compareTitleWithCount(int count) {
    return 'ஒப்பிடு ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'அளவீடு';

  @override
  String get compareDiffOnlyLabel => 'வேறுபாடுகளை மட்டும் காட்டு';

  @override
  String get compareCrossModeWarning =>
      'வெவ்வேறு பிரிவுப் பொருட்களை ஒப்பிடுகிறீர்கள் — பொதுவான விலை, தூரம் மற்றும் நம்பிக்கை அளவீடுகள் மட்டுமே காட்டப்படுகின்றன.';

  @override
  String get compareMaxFourToast =>
      'ஒரே நேரத்தில் அதிகபட்சம் 4 பொருட்களை மட்டுமே ஒப்பிடலாம்';

  @override
  String get compareCrossModeToast =>
      'வேறு பிரிவிலிருந்து பொருள் சேர்க்கப்பட்டது';

  @override
  String get compareCopyAiPrompt => 'AI ப்ராம்ட் நகலெடு';

  @override
  String get comparePromptCopied =>
      'Claude / ChatGPT-க்கான ப்ராம்ட் நகலெடுக்கப்பட்டது';

  @override
  String get compareClearTray => 'அழி';

  @override
  String get compareEmptyTitle =>
      'பக்கத்திலொன்றாக ஒப்பிட 2 முதல் 4 விளம்பரங்களைத் தேர்ந்தெடுக்கவும்';

  @override
  String get compareEmptySubtitle =>
      'எந்த விளம்பரத்திலும் உள்ள ஒப்பீட்டு ஐகானைத் தட்டி இங்கே சேர்க்கவும்.';

  @override
  String get compareBrowseListings => 'விளம்பரங்களைப் பார்க்க';

  @override
  String get compareRetry => 'மீண்டும் முயல்க';

  @override
  String get compareLoadError => 'ஒப்பீட்டு அட்டவணையை ஏற்ற முடியவில்லை';

  @override
  String get compareRowPrice => 'விலை';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'தூரம்';

  @override
  String get compareRowCondition => 'நிலை';

  @override
  String get compareRowLocality => 'பகுதி';

  @override
  String get compareRowSeller => 'விற்பனையாளர்';

  @override
  String get compareRowVerdict => 'நியாயமான விலை';

  @override
  String get compareBestBadge => 'சிறந்தது';

  @override
  String get compareSoldBadge => 'விற்கப்பட்டது';

  @override
  String get dealsTitle => 'ஒப்பந்தங்கள்';

  @override
  String get dealsRoleAll => 'அனைத்தும்';

  @override
  String get dealsRoleBuying => 'வாங்குதல்';

  @override
  String get dealsRoleSelling => 'விற்றல்';

  @override
  String get dealsStatusOpen => 'திறந்தவை';

  @override
  String get dealsStatusArchived => 'காப்பகப்படுத்தப்பட்டவை';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'வடிகட்டி: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count நிலுவையில் உள்ள AI ஒப்புதல்கள்',
      one: '1 நிலுவையில் உள்ள AI ஒப்புதல்',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'மதிப்பாய்வு';

  @override
  String get dealsEmptyAllTitle => 'இன்னும் உரையாடல்கள் இல்லை';

  @override
  String get dealsEmptyAllSubtitle =>
      'வாங்க அல்லது விற்க அருகிலுள்ள எந்தப் பட்டியலிலிருந்தும் உரையாடலைத் தொடங்கவும்.';

  @override
  String get dealsEmptyBuying => 'வாங்கும் உரையாடல்கள் இன்னும் இல்லை';

  @override
  String get dealsEmptySelling => 'விற்கும் உரையாடல்கள் இன்னும் இல்லை';

  @override
  String get dealsEmptyArchived => 'காப்பகப்படுத்தப்பட்ட உரையாடல்கள் இல்லை';

  @override
  String get dealsExploreNearby => 'அருகில் தேடவும்';

  @override
  String get dealsArchivedToast => 'உரையாடல் காப்பகப்படுத்தப்பட்டது';

  @override
  String get dealsUndo => 'செயல்தவிர்';

  @override
  String get dealsArchive => 'காப்பகப்படுத்து';

  @override
  String get dealsBlockUser => 'பயனரைத் தடு';

  @override
  String get dealsReport => 'புகாரளி';

  @override
  String get dealsMarkSold => 'விற்றதாகக் குறி';

  @override
  String get dealsBlockedBanner =>
      'இந்த உரையாடலில் இனி நீங்கள் செய்தி அனுப்ப முடியாது.';

  @override
  String get dealsBlockConfirmTitle => 'இந்தப் பயனரைத் தடுக்கவா?';

  @override
  String get dealsReportSubmitted => 'புகார் சமர்ப்பிக்கப்பட்டது. நன்றி.';

  @override
  String get dealsCancel => 'ரத்து செய்';

  @override
  String get dealsConfirm => 'உறுதி செய்';

  @override
  String get dealsSubmit => 'சமர்ப்பி';

  @override
  String get dealsRetry => 'மீண்டும் முயற்சி';

  @override
  String get dealsTapToRetry => 'மீண்டும் முயற்சிக்கத் தட்டவும்';

  @override
  String get dealsTypeMessageHint => 'செய்தியைத் தட்டச்சு செய்யவும்...';

  @override
  String get dealsTypingLabel => 'தட்டச்சு செய்கிறார்...';

  @override
  String get dealsPhotoLabel => 'புகைப்படம்';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox இல் உரையாடலைப் பாதுகாப்பாகத் தொடங்கவும்';

  @override
  String get dealsScamWarningDefault =>
      'பாதுகாப்பு எச்சரிக்கை: முன்பணம் செலுத்தவோ, OTP அல்லது கட்டண QR ஐப் பகிரவோ வேண்டாம்.';

  @override
  String get dealsLoadError => 'உரையாடல்களை ஏற்ற முடியவில்லை';

  @override
  String get dealsReconnecting => 'நேரலை உரையாடல் மீண்டும் இணைக்கப்படுகிறது...';

  @override
  String get dealsQuickReplySeller1 => 'ஆம், இன்னும் கிடைக்கும்!';

  @override
  String get dealsQuickReplySeller2 => 'எப்போது பார்க்க விரும்புகிறீர்கள்?';

  @override
  String get dealsQuickReplySeller3 => 'சற்றுப் பேசிக் கொள்ளலாம்';

  @override
  String get dealsQuickReplySeller4 => 'அருகிலுள்ள பொது இடத்தில் சந்திக்கலாம்';

  @override
  String get dealsQuickReplyBuyer1 => 'இது இன்னும் கிடைக்குமா?';

  @override
  String get dealsQuickReplyBuyer2 => 'உங்கள் சிறந்த விலை என்ன?';

  @override
  String get dealsQuickReplyBuyer3 => 'இன்று சந்திக்கலாமா?';

  @override
  String get dealsQuickReplyBuyer4 => 'மேலும் புகைப்படங்களைப் பகிர முடியுமா?';

  @override
  String get dealsAiApprovals => 'AI ஒப்புதல்கள்';

  @override
  String get dealsFocusAddedToast => 'முக்கிய ஒப்பந்தங்களுக்கு மாற்றப்பட்டது';

  @override
  String get dealsFocusRemovedToast =>
      'முக்கிய ஒப்பந்தங்களிலிருந்து நீக்கப்பட்டது';

  @override
  String get dealsOutOfFocusAddedToast =>
      'குறைந்த முன்னுரிமை ஒப்பந்தங்களுக்கு மாற்றப்பட்டது';

  @override
  String get dealsOutOfFocusRemovedToast =>
      'அனைத்து உரையாடல்களுக்கும் மீட்டெடுக்கப்பட்டது';

  @override
  String get dealsAllConversations => 'அனைத்து உரையாடல்கள்';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'முக்கிய ஒப்பந்தங்கள் ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'முக்கிய ஒப்பந்தங்கள் · இங்குப் பின் செய்ய எந்த உரையாடலிலும் ☆ தட்டவும்';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'குறைந்த முன்னுரிமை ஒப்பந்தங்கள் ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'மறைக்கப்பட்ட அழைப்புப் பாலம் தயார் ($scheme: relay)';
  }

  @override
  String get dealsOfferAmountLabel => 'சலுகைத் தொகை (INR)';

  @override
  String get dealsOfferNoteLabel =>
      'பரிமாற்றம் அல்லது எடுப்புக் குறிப்பு (விருப்பம்)';

  @override
  String get dealsNoSafeMeetSpots =>
      'இந்த இடத்திற்குப் பாதுகாப்பான சந்திப்பு இடங்கள் இன்னும் கிடைக்கவில்லை.';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI மூலம் உங்கள் அருகிலுள்ள பாதுகாப்பான சந்திப்பு இடங்கள் தேடப்படுகின்றன...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'பட்டியல் பகுதிக்கு அருகில் பரிந்துரைக்கப்பட்டது: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'உங்களுக்கு அருகில் பரிந்துரைக்கப்பட்டது: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'சந்திப்புக் குறிப்புகள் (விருப்பம்)';

  @override
  String get dealsProposeSafeMeetVisit =>
      'SafeMeetSpot சந்திப்பைப் பரிந்துரைக்கவும்';

  @override
  String get dealsIdVerified => 'அடையாளம் சரிபார்க்கப்பட்டது';

  @override
  String get dealsVerifiedDealer => 'சரிபார்க்கப்பட்ட வணிகர்';

  @override
  String get dealsPhoneVerified => 'தொலைபேசி சரிபார்க்கப்பட்டது';

  @override
  String get dealsMakeOffer => 'சலுகை அனுப்பு';

  @override
  String get dealsScheduleVisit => 'சந்திப்பைத் திட்டமிடு';

  @override
  String get dealsStageToggle => 'ஒப்பந்த நிலை';

  @override
  String get dealsIcsCopied =>
      'நாட்காட்டி அழைப்பிதழ் (.ics) கிளிப்போர்டில் நகலெடுக்கப்பட்டது';

  @override
  String get dealsSafetySummaryCopied =>
      'பகிர்வதற்காகப் பாதுகாப்புப் பயணச் சுருக்கம் நகலெடுக்கப்பட்டது';

  @override
  String get dealsOfferAccepted => 'ஏற்கப்பட்டது';

  @override
  String get dealsOfferDeclined => 'நிராகரிக்கப்பட்டது';

  @override
  String get dealsOfferWithdrawn => 'திரும்பப் பெறப்பட்டது';

  @override
  String get dealsOfferExpired => 'காலாவதியானது';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours ம $minutes நி இல் காலாவதியாகும்';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes நி இல் காலாவதியாகும்';
  }

  @override
  String get dealsScamBannerTitle =>
      'பாதுகாப்பாக இருங்கள் — முன்பணம் செலுத்த வேண்டாம்';

  @override
  String get dealsScamBannerBody =>
      'UPI முன்பணம் அனுப்பவோ, பணம் பெறக் கட்டண QR ஐ ஸ்கேன் செய்யவோ, OTP குறியீடுகளைப் பகிரவோ வேண்டாம்.';

  @override
  String get dealsSpotPoliceAid => 'காவல் உதவி மையம்';

  @override
  String get dealsSpotMetro => 'மெட்ரோ நிலையம்';

  @override
  String get dealsSpotMall => 'வணிக வளாகம்';

  @override
  String get dealsSpotTechparkGate => 'டெக்பார்க் வாயில்';

  @override
  String get dealsSpotFuelStation => 'எரிபொருள் நிலையம்';

  @override
  String get dealsSpotPublicLandmark => 'பொது அடையாள இடம்';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters மீ';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km km';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox பாதுகாப்புப் பயணச் சுருக்கம்\n• பொருள்: $listingTitle\n• சந்திப்பவர்: $counterpartyName\n• நேரம்: $formattedIst\n• இடம்: $location$spotTag\n• நிலை: $status\nபாதுகாப்பு நினைவூட்டல்: பொது அல்லது CCTV உள்ள இடங்களில் சந்திக்கவும். UPI முன்பணம் செலுத்தவோ OTP பகிரவோ வேண்டாம்.';
  }

  @override
  String get dealsTimelineInquiry => 'விசாரணை';

  @override
  String get dealsTimelineNegotiating => 'பேச்சுவார்த்தை';

  @override
  String get dealsTimelineVisitScheduled => 'சந்திப்பு திட்டமிடப்பட்டது';

  @override
  String get dealsTimelineAgreed => 'ஒப்புக்கொள்ளப்பட்டது';

  @override
  String get dealsTimelineCompleted => 'முடிந்தது';

  @override
  String get dealsChatOnly => 'உரையாடல் மட்டும்';

  @override
  String get dealsMaskedCall => 'மறைக்கப்பட்ட அழைப்பு';

  @override
  String get dealsCallsDisabledSemantics =>
      'அழைப்புகள் முடக்கப்பட்டுள்ளன — உரையாடல் மட்டும் பயன்முறை';

  @override
  String get dealsMaskedCallSemantics =>
      'தனியுரிமை பாதுகாக்கப்பட்ட மறைக்கப்பட்ட அழைப்பைச் செய்யவும்';

  @override
  String get dealsSafetyWarningLabel => 'பாதுகாப்பு எச்சரிக்கை';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'ஒப்பந்த முன்னேற்ற நிலை: $stage';
  }

  @override
  String get dealsTimelineTitle => 'ஒப்பந்தக் காலவரிசை';

  @override
  String get dealsCancelled => 'ரத்து செய்யப்பட்டது';

  @override
  String get dealsOfferDraft => 'வரைவுச் சலுகை';

  @override
  String get dealsOfferYours => 'உங்கள் சலுகை';

  @override
  String get dealsOfferReceived => 'பெற்ற சலுகை';

  @override
  String get dealsOfferSend => 'சலுகை அனுப்பு';

  @override
  String get dealsOfferAccept => 'ஏற்றுக்கொள்';

  @override
  String get dealsOfferCounter => 'எதிர் சலுகை';

  @override
  String get dealsOfferDecline => 'நிராகரி';

  @override
  String get dealsOfferWithdraw => 'திரும்பப் பெறு';

  @override
  String get dealsVisitConfirmed => 'உறுதிசெய்யப்பட்டது';

  @override
  String get dealsVisitNoShow => 'வரவில்லை';

  @override
  String get dealsVisitCompleted => 'முடிந்தது';

  @override
  String get dealsVisitRescheduled => 'மறுதிட்டமிடப்பட்டது';

  @override
  String get dealsVisitProposed => 'பரிந்துரைக்கப்பட்டது';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'தேர்ந்தெடுக்கப்பட்ட SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed =>
      'உறுதிப்படுத்தலுக்குப் பிறகு துல்லியமான முகவரி காட்டப்படும்';

  @override
  String get dealsPrivacyHidden =>
      'சந்திப்பு உறுதிசெய்யப்படும் வரை துல்லியமான முகவரி மறைக்கப்படும்';

  @override
  String get dealsVisitScheduleLabel => 'சந்திப்பு அட்டவணை';

  @override
  String get dealsVisitScheduledTitle => 'திட்டமிடப்பட்ட சந்திப்பு';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'காரணம்: $reason';
  }

  @override
  String get dealsVisitConfirm => 'சந்திப்பை உறுதி செய்';

  @override
  String get dealsVisitReschedule => 'மறுதிட்டமிடு';

  @override
  String get dealsVisitAddToCalendar => 'நாட்காட்டியில் சேர் (.ics)';

  @override
  String get dealsVisitShareSafety => 'பாதுகாப்புப் பயணத்தைப் பகிர்';

  @override
  String get exploreListView => 'பட்டியல் காட்சி';

  @override
  String get exploreSearchThisArea => 'இந்தப் பகுதியில் தேடு';

  @override
  String get exploreMoreFilters => 'மேலும்';

  @override
  String get exploreAllSubCategories => 'அனைத்தும்';

  @override
  String get exploreMyLocation => 'என் இருப்பிடம்';

  @override
  String get exploreRadiusTitle => 'தேடல் தூரம் மற்றும் பகுதி';

  @override
  String get exploreApplyRadius => 'பயன்படுத்து';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'இந்தியா முழுவதும்';

  @override
  String get exploreStateScopeLabel => 'மாநிலம்';

  @override
  String get exploreSelectStateHint => 'மாநிலத்தைத் தேர்ந்தெடு';

  @override
  String get exploreHideBannerTooltip => 'மறை';

  @override
  String get exploreSearchAllIndia => 'இந்தியா முழுவதும் தேடு';

  @override
  String exploreWidenToKm(int km) {
    return '$km km வரை விரிவாக்கு';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'ஆஃப்லைன் — சேமித்த பகுதி காட்டப்படுகிறது';

  @override
  String get exploreEmptyTitle => 'இந்தப் பகுதியில் தற்போது விளம்பரங்கள் இல்லை';

  @override
  String get exploreClearFilters => 'வடிப்பான்களை அழி';

  @override
  String exploreListingsInView(int count) {
    return 'காட்சியில் $count விளம்பரங்கள்';
  }

  @override
  String get exploreExactPlotBoundary => 'துல்லியமான மனை எல்லை';

  @override
  String get exploreApproximatePrivacyRing => 'தோராயமான இருப்பிடம்';

  @override
  String get exploreRetry => 'மீண்டும் முயற்சி';

  @override
  String get exploreErrorLoadingMap =>
      'வரைபட முடிவுகளை இப்போது புதுப்பிக்க முடியவில்லை';

  @override
  String get exploreTechnoparkFallbackHint =>
      'Technopark பகுதி காட்டப்படுகிறது';

  @override
  String get explorePriceVerdictGood => 'நல்ல விலை';

  @override
  String get explorePriceVerdictFair => 'நியாயமான விலை';

  @override
  String get explorePriceVerdictHigh => 'அதிக விலை';

  @override
  String get explorePriceVerdictUnknown => 'மதிப்பீடு இல்லை';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'உங்கள் இருப்பிடத்தைக் கண்டறிய சாதனத்தின் இருப்பிடத்தை (GPS) இயக்கவும்.';

  @override
  String get exploreGpsPermissionBlocked =>
      'உங்களுக்கு அருகிலுள்ள விளம்பரங்களைக் காட்ட இருப்பிட அனுமதியை வழங்கவும்.';

  @override
  String get exploreGpsAcquireFailed =>
      'இப்போது GPS இருப்பிடத்தைப் பெற முடியவில்லை.';

  @override
  String get exploreSettings => 'அமைப்புகள்';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'இந்த இடத்திற்குப் பாதுகாப்பான சந்திப்பு இடங்கள் இன்னும் கிடைக்கவில்லை.';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI மூலம் உங்கள் அருகிலுள்ள பாதுகாப்பான சந்திப்பு இடங்களைத் தேடுகிறோம்...';

  @override
  String get exploreLassoAreaApplied =>
      'தனிப்பயன் பலகோணப் பகுதி தேடலுக்குப் பயன்படுத்தப்பட்டது';

  @override
  String get exploreClusterFree => 'இலவசம்';

  @override
  String get exploreDistance => 'தூரம்';

  @override
  String get exploreHeatmap => 'வெப்ப வரைபடம்';

  @override
  String get exploreDrawArea => 'பகுதியை வரை';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI-இடம் கேள்';

  @override
  String get exploreZoomToPlot => 'மனையைப் பெரிதாக்கு';

  @override
  String get exploreZoomToAd => 'விளம்பரத்தைப் பெரிதாக்கு';

  @override
  String get exploreZoomBack => 'திரும்பப் பெரிதாக்கு';

  @override
  String get exploreZoomInBannerTitle =>
      'இந்தப் பரந்த பகுதியில் அதிக விளம்பரங்கள் உள்ளன';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount-இல் $shownCount விளம்பரங்கள் காட்டப்படுகின்றன. அனைத்தையும் துல்லியமாகப் பார்க்க பெரிதாக்கவும்.';
  }

  @override
  String get exploreDismiss => 'நிராகரி';

  @override
  String get exploreZoomIn => 'பெரிதாக்கு';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'அனைத்தையும் பார் ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'விலை வெப்ப வரைபடம்';

  @override
  String get exploreHeatmapLow => 'குறைவு';

  @override
  String get exploreHeatmapHigh => 'அதிகம்';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'தனியுரிமைக்காக $suppressedCount பகுதிகள் மறைக்கப்பட்டுள்ளன (< $threshold ஒப்பீடுகள்)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return '$threshold+ ஒப்பீடுகள் உள்ள பகுதிகளுக்கு மட்டுமே காட்டப்படும்';
  }

  @override
  String get exploreHeatmapHideOverlay => 'மேலடுக்கை மறை';

  @override
  String get exploreHeatmapShowOverlay => 'மேலடுக்கைக் காட்டு';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'பகுதி தேர்ந்தெடுக்கப்பட்டது ($count புள்ளிகள்)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'வரைபடத்தில் பகுதியை வரையவும் ($count புள்ளிகள்)';
  }

  @override
  String get exploreLassoUndo => 'செயல்தவிர்';

  @override
  String get exploreLassoCloseShape => 'வடிவத்தை மூடு';

  @override
  String get exploreLassoClear => 'அழி';

  @override
  String get exploreLassoSaveArea => 'இந்தப் பகுதியைச் சேமி';

  @override
  String get exploreSafeMeetSpotSemantics =>
      'ஒரு SafeMeetSpot-ஐத் தேர்ந்தெடுக்கவும்';

  @override
  String get exploreSafeMeetSpotHeader => 'உங்களுக்கு அருகிலுள்ள SafeMeetSpots';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV அல்லது பாதுகாப்பு உள்ள நன்கு ஒளியூட்டப்பட்ட பொது இடத்தைத் தேர்ந்தெடுக்கவும்.';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'இந்த வடிப்பானுக்குப் பொருந்தும் SafeMeetSpots இல்லை.';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'நிறுத்து (வரைபடப் பகுதி)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox-இல் எடுக்கப்பட்டது';

  @override
  String get listingNegotiable => 'பேசித் தீர்மானிக்கலாம்';

  @override
  String get listingOpenToExchange => 'பரிமாற்றத்திற்குத் தயார்';

  @override
  String get listingSoldBanner =>
      'இந்தப் பொருள் விற்கப்பட்டுவிட்டது. கீழே உள்ள இதே போன்ற விளம்பரங்களைப் பார்க்கவும்.';

  @override
  String get listingReservedBanner =>
      'இந்த விளம்பரம் தற்போது முன்பதிவு செய்யப்பட்டுள்ளது.';

  @override
  String get listingUnavailableTitle => 'இந்த விளம்பரம் இனி கிடைக்காது';

  @override
  String get listingBrowseNearby => 'அருகில் உள்ளவற்றைப் பார்க்க';

  @override
  String get listingRetry => 'மீண்டும் முயல்க';

  @override
  String get listingApproxLocationCaption =>
      'தோராயமான பகுதி — விற்பனையாளர் பாதுகாப்பிற்காக சரியான முகவரி மறைக்கப்பட்டுள்ளது';

  @override
  String get listingPlotBoundaryCaption => 'மனை எல்லை வரைபடம்';

  @override
  String get listingSpecificationsTitle => 'விவரக்குறிப்புகள்';

  @override
  String get listingDescriptionTitle => 'விளக்கம்';

  @override
  String get listingSimilarListingsTitle => 'இதே போன்ற விளம்பரங்கள்';

  @override
  String get listingSellerCardTitle => 'விற்பனையாளர்';

  @override
  String get listingViewProfile => 'சுயவிவரம் பார்க்க';

  @override
  String get listingChatWithSeller => 'விற்பனையாளருடன் அரட்டை';

  @override
  String get listingSave => 'சேமி';

  @override
  String get listingSaved => 'சேமிக்கப்பட்டது';

  @override
  String get listingReport => 'புகார் அளி';

  @override
  String get listingReportSubmitted => 'புகார் சமர்ப்பிக்கப்பட்டது. நன்றி.';

  @override
  String get listingCancel => 'ரத்து செய்';

  @override
  String get listingSubmit => 'சமர்ப்பி';

  @override
  String get listingDetailsOptional =>
      'கூடுதல் விவரங்கள் (விருப்பத்திற்குரியது)';

  @override
  String get listingAreaConverterTitle => 'பரப்பளவு & அலகு விலை';

  @override
  String get listingEmiEstimatorTitle => 'மதிப்பிடப்பட்ட EMI கணிப்பான்';

  @override
  String get listingEmiMonthlyLabel => 'மாத EMI';

  @override
  String get listingDownPaymentLabel => 'முன்பணம்';

  @override
  String get listingInterestRateLabel => 'வட்டி விகிதம்';

  @override
  String get listingTenureLabel => 'கால அளவு';

  @override
  String get listingGadgetCalloutsTitle => 'முக்கிய சிறப்பம்சங்கள்';

  @override
  String get listingBatteryHealth => 'பேட்டரி நிலை';

  @override
  String get listingBillAvailable => 'அசல் ரசீது';

  @override
  String get listingBoxAvailable => 'அசல் பெட்டி';

  @override
  String get listingWarrantyLabel => 'உத்தரவாதம்';

  @override
  String get listingPickupSizeLabel => 'எடுத்துச் செல்லும் அளவு';

  @override
  String get listingReasonScam => 'மோசடி / ஏமாற்று';

  @override
  String get listingReasonMisleading => 'தவறான விவரங்கள்';

  @override
  String get listingReasonOffensive => 'ஆட்சேபனைக்குரிய உள்ளடக்கம்';

  @override
  String get listingReasonOther => 'மற்றவை';

  @override
  String get listingAskQuestionTitle => 'பொதுக் கேள்வி கேளுங்கள்';

  @override
  String get listingAskQuestionHint =>
      'எ.கா., அசல் ரசீது அல்லது சேவை வரலாறு உள்ளதா?';

  @override
  String get listingPostQuestion => 'கேள்வியைப் பதிவிடு';

  @override
  String get listingYou => 'நீங்கள்';

  @override
  String get listingReasonProhibitedItem => 'தடைசெய்யப்பட்ட பொருள்';

  @override
  String get listingReasonWrongCategory => 'தவறான வகை';

  @override
  String get listingReasonDuplicate => 'நகல் விளம்பரம்';

  @override
  String get listingReasonAlreadySold => 'ஏற்கனவே விற்கப்பட்டது';

  @override
  String get listingReportSheetSubtitle =>
      'ஒரு காரணத்தைத் தேர்ந்தெடுக்கவும். புகாரளிக்கப்பட்ட விளம்பரங்கள் உங்கள் பட்டியலிலிருந்து உடனே மறைக்கப்படும்.';

  @override
  String get listingReportSubmitError =>
      'தற்போது புகாரைச் சமர்ப்பிக்க முடியவில்லை. மீண்டும் முயல்க.';

  @override
  String get listingReportSubmittedTitle => 'புகார் சமர்ப்பிக்கப்பட்டது';

  @override
  String get listingReportSubmittedHiddenBody =>
      'புகார் சமர்ப்பிக்கப்பட்டது — இந்த விளம்பரம் உங்கள் பட்டியலிலிருந்து மறைக்கப்பட்டுள்ளது.';

  @override
  String get listingReportQuarantinedBody =>
      'பாதுகாப்பு ஆய்விற்காக இந்த விளம்பரம் தற்காலிகமாக நிறுத்தி வைக்கப்பட்டுள்ளது.';

  @override
  String get listingBlockSellerError =>
      'தற்போது விற்பனையாளரைத் தடுக்க முடியவில்லை.';

  @override
  String get listingBlockSeller => 'விற்பனையாளரைத் தடு';

  @override
  String get listingDone => 'முடிந்தது';

  @override
  String get listingSellerBlockedSnackbar =>
      'விற்பனையாளர் தடுக்கப்பட்டார். இவரது விளம்பரங்களை இனி பார்க்க மாட்டீர்கள்.';

  @override
  String get listingFallbackBandExplanation =>
      'அருகிலுள்ள ஒத்த விளம்பரங்களைக் கொண்டு மதிப்பிடப்பட்டது.';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'மொத்த விலை: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'மொத்த விலை: $qty-க்கு $exactTotal';
  }

  @override
  String get listingAskAi => 'AI-ஐக் கேளுங்கள்';

  @override
  String listingSellerSoldCount(int count) {
    return '$count விற்கப்பட்டன';
  }

  @override
  String get listingPhoneVerified => 'தொலைபேசி சரிபார்க்கப்பட்டது';

  @override
  String get listingEmailVerified => 'மின்னஞ்சல் சரிபார்க்கப்பட்டது';

  @override
  String get listingIdVerified => 'அடையாளம் சரிபார்க்கப்பட்டது';

  @override
  String get listingVerifiedDealer => 'சரிபார்க்கப்பட்ட விற்பனையாளர்';

  @override
  String get listingVerified => 'சரிபார்க்கப்பட்டது';

  @override
  String get listingFairPriceWhy => 'ஏன்?';

  @override
  String get listingFairPriceWhyTitle => 'இந்த விலை எவ்வாறு மதிப்பிடப்படுகிறது';

  @override
  String listingFairPriceComparables(int count) {
    return '$count ஒத்த விளம்பரங்கள்';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km சுற்றளவு';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'கடந்த $days நாட்கள்';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'இடைநிலை விலை: $median';
  }

  @override
  String get listingGotIt => 'புரிந்தது';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'விலை வரலாறு ($count)';
  }

  @override
  String get listingPriceEventListed => 'பட்டியலிடப்பட்டது';

  @override
  String get listingPriceEventDropped => 'விலை குறைந்தது';

  @override
  String get listingPriceEventRaised => 'விலை உயர்ந்தது';

  @override
  String get listingPriceEventRelisted => 'மீண்டும் பட்டியலிடப்பட்டது';

  @override
  String get listingPriceEventStatusUpdated => 'நிலை புதுப்பிக்கப்பட்டது';

  @override
  String listingQaTitle(int count) {
    return 'பொது கேள்வி & பதில் ($count)';
  }

  @override
  String get listingQaEmpty =>
      'இன்னும் கேள்விகள் இல்லை. விற்பனையாளரிடம் பொதுக் கேள்வி கேளுங்கள்.';

  @override
  String get listingQaOwnerBadge => 'உரிமையாளர்';

  @override
  String get listingQaAskButton => 'கேள்வி கேளுங்கள்';

  @override
  String get listingInspectedBadge => 'ஆய்வு செய்யப்பட்டது';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score சோதனைகளில் தேர்ச்சி';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'கூட்டாளர்: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'ஆய்வு அறிக்கையைப் பார்க்க';

  @override
  String get meHubTitle => 'நான்';

  @override
  String get meGuestTitle => 'Sell-Ox-க்கு வரவேற்கிறோம்';

  @override
  String get meGuestSubtitle =>
      'விளம்பரங்களைப் பதிவிட, விலை குறைவுகளைப் பார்க்க, பாதுகாப்பாக உரையாட உள்நுழையவும்.';

  @override
  String get meSignInCta => 'உள்நுழை / கணக்கு தொடங்கு';

  @override
  String get meEditProfile => 'திருத்து';

  @override
  String get meEditProfileTitle => 'சுயவிவரத்தைத் திருத்து';

  @override
  String get meDisplayNameLabel => 'காட்சிப் பெயர்';

  @override
  String get meSave => 'சேமி';

  @override
  String get meCancel => 'ரத்து';

  @override
  String get meViewPublicProfile => 'வாங்குபவர்களுக்குத் தெரிவது போல் பார்';

  @override
  String get mePhoneVerified => 'தொலைபேசி';

  @override
  String get meEmailVerified => 'மின்னஞ்சல்';

  @override
  String get meIdVerified => 'அடையாளம் சரிபார்க்கப்பட்டது';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge =>
      'விளம்பரங்களை வெளியிட மொபைல் எண்ணைச் சரிபார்க்கவும்';

  @override
  String get meStatActive => 'செயலில்';

  @override
  String get meStatSold => 'விற்றது';

  @override
  String get meStatRating => 'மதிப்பீடு';

  @override
  String get meStatAvgReply => 'சராசரி பதில்';

  @override
  String get meStatViews => 'பார்வைகள்';

  @override
  String get meStatChats => 'அரட்டைகள்';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit செயலில் உள்ள விளம்பரங்களில் $used பயன்படுத்தப்பட்டுள்ளது';
  }

  @override
  String get meQuotaFull =>
      'செயல் வரம்பை எட்டியது — பொருளை விற்றதாகக் குறிக்கவும் அல்லது மேம்படுத்தவும்';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP ஆன்லைனில் · $pats PATகள் · இன்று $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude அல்லது Gemini-ஐ இணைக்கத் தட்டவும்';

  @override
  String mePendingActions(int count) {
    return '$count ஒப்புதல் நிலுவையில் உள்ளது';
  }

  @override
  String get meTileListings => 'என் விளம்பரங்கள்';

  @override
  String get meTileReferrals => 'பரிந்துரை & இலவச பூஸ்ட்கள்';

  @override
  String get meTileSaved => 'சேமித்தவை';

  @override
  String get meTileAlerts => 'அறிவிப்புகள்';

  @override
  String get meTileAi => 'உங்கள் AI-ஐ இணைக்கவும்';

  @override
  String get meTileVerification => 'சரிபார்ப்பு';

  @override
  String get meTileNotifications => 'அறிவிப்புகள்';

  @override
  String get meTileSettings => 'அமைப்புகள்';

  @override
  String get meTileAssistant => 'AI உதவியாளர்';

  @override
  String get meTileAgentApprovals => 'ஏஜென்ட் செயல் ஒப்புதல்கள்';

  @override
  String get meReferralBannerTitle =>
      'பரிந்துரைத்து இலவச பூஸ்ட்களைப் பெறுங்கள்';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'மாத வரம்பு: $monthlyLimit விளம்பரங்கள் (ஒரு நண்பருக்கு +5) · $boostCredits இலவச 5-நாள் பூஸ்ட்கள்';
  }

  @override
  String get meMyListingsTitle => 'என் விளம்பரங்கள்';

  @override
  String get meNewListing => 'புதிய விளம்பரம்';

  @override
  String get meRetry => 'மீண்டும் முயல்க';

  @override
  String get meLoadError => 'விளம்பரங்களை ஏற்ற முடியவில்லை';

  @override
  String get meActionFailed => 'செயல் தோல்வியடைந்தது. மீண்டும் முயலவும்.';

  @override
  String get meStatusActive => 'செயலில்';

  @override
  String get meStatusDraft => 'வரைவு';

  @override
  String get meStatusPendingReview => 'ஆய்வில் உள்ளது';

  @override
  String get meStatusPaused => 'இடைநிறுத்தப்பட்டது';

  @override
  String get meStatusReserved => 'முன்பதிவு';

  @override
  String get meStatusSold => 'விற்றது';

  @override
  String get meStatusExpired => 'காலாவதியானது';

  @override
  String get meStatusRemoved => 'நீக்கப்பட்டது';

  @override
  String get meStatusRejected => 'நிராகரிக்கப்பட்டது';

  @override
  String get meStatusUnknown => 'தெரியாதது';

  @override
  String get meEmptyActive => 'செயலில் உள்ள விளம்பரங்கள் இல்லை';

  @override
  String get meEmptyDraft => 'வரைவுகள் எதுவும் சேமிக்கப்படவில்லை';

  @override
  String get meEmptyPendingReview => 'ஆய்வில் எதுவும் இல்லை';

  @override
  String get meEmptyPaused => 'இடைநிறுத்தப்பட்ட விளம்பரங்கள் இல்லை';

  @override
  String get meEmptyReserved => 'முன்பதிவு செய்யப்பட்ட விளம்பரங்கள் இல்லை';

  @override
  String get meEmptySold => 'விற்றதாகக் குறித்த பொருட்கள் இங்கே தோன்றும்';

  @override
  String get meEmptyExpired => 'காலாவதியான விளம்பரங்கள் இல்லை';

  @override
  String get meEmptyDefault => 'விளம்பரங்கள் எதுவும் கிடைக்கவில்லை';

  @override
  String meExpiresInDays(int days) {
    return '$days நாட்களில் காலாவதியாகும்';
  }

  @override
  String get meActionEdit => 'திருத்து';

  @override
  String get meActionPublish => 'வெளியிடு';

  @override
  String get meActionPause => 'இடைநிறுத்து';

  @override
  String get meActionResume => 'தொடர்';

  @override
  String get meActionReserve => 'முன்பதிவு செய்';

  @override
  String get meActionMarkSold => 'விற்றதாகக் குறி';

  @override
  String get meActionRenew => 'புதுப்பி';

  @override
  String get meActionRelist => 'மீண்டும் பதிவிடு';

  @override
  String get meActionReleaseReservation => 'முன்பதிவை நீக்கு';

  @override
  String get meActionDuplicate => 'நகலெடு';

  @override
  String get meActionDelete => 'நீக்கு';

  @override
  String get meActionBoost => 'பூஸ்ட்';

  @override
  String get meMarkSoldTitle => 'விளம்பரத்தை விற்றதாகக் குறி';

  @override
  String get meSoldOutsideOption => 'Sell-Ox-க்கு வெளியே விற்றது';

  @override
  String get meSoldPriceLabel => 'விற்ற விலை (₹, விருப்பத்தேர்வு)';

  @override
  String get meConfirmMarkSold => 'விற்றதை உறுதிசெய்';

  @override
  String get meDeleteTitle => 'இந்த விளம்பரத்தை நீக்கவா?';

  @override
  String get meDeleteMessage =>
      'இந்த விளம்பரம் தேடல் மற்றும் வரைபடத்திலிருந்து நீக்கப்படும்.';

  @override
  String get meBatchDraftsButton => 'தொகுப்பு வரைவுகள்';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title-க்கு $days-நாள் இலவச பரிந்துரை பூஸ்ட் செயல்படுத்தப்பட்டது!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'கட்டண பூஸ்ட் விரைவில் வருகிறது — இலவச பூஸ்ட்களைப் பெற நண்பர்களை அழைக்கவும்.';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count டீலர் வரைவுகள் உருவாக்கப்பட்டன';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'பரிந்துரை குறியீடு $code நகலெடுக்கப்பட்டது!';
  }

  @override
  String get meReferralCodeInvalid =>
      'சரியான பரிந்துரை குறியீட்டை உள்ளிடவும் (எ.கா. SX-ABC123)';

  @override
  String get meReferralCodeApplied =>
      'பரிந்துரை குறியீடு வெற்றிகரமாகப் பயன்படுத்தப்பட்டது!';

  @override
  String get meReferralCodeApplyError =>
      'பரிந்துரை குறியீட்டைப் பயன்படுத்த முடியவில்லை.';

  @override
  String get meReferralLoadError => 'பரிந்துரை வெகுமதிகளை ஏற்ற முடியவில்லை';

  @override
  String get meReferralMilestonesTitle => '3-படி வெகுமதி மைல்கற்கள்';

  @override
  String get meReferralRecentTitle => 'சமீபத்திய பரிந்துரைகள்';

  @override
  String get meReferralHeroTitle =>
      'நண்பர்களை அழைத்து இலவச பூஸ்ட்களைப் பெறுங்கள்';

  @override
  String get meReferralHeroSubtitle =>
      'உங்கள் நண்பர்கள் Sell-Ox-இல் இணைந்து தொலைபேசி எண்ணைச் சரிபார்க்கும்போது, ஒவ்வொரு நண்பருக்கும் +5 விளம்பரங்கள்/மாதம் (255 வரை) மற்றும் ஒவ்வொரு 3-வது நண்பருக்கும் 3 இலவச 5-நாள் பூஸ்ட்கள் கிடைக்கும்!';

  @override
  String get meReferralYourCodeLabel => 'உங்கள் பரிந்துரை குறியீடு';

  @override
  String get meReferralCopyCode => 'குறியீட்டை நகலெடு';

  @override
  String get meReferralShareInviteLink => 'அழைப்பு இணைப்பைப் பகிர்';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp-இல் பகிர்';

  @override
  String get meReferralLiveRewardsTitle => 'உங்கள் நேரடி வெகுமதிகள்';

  @override
  String get meReferralMonthlyAdLimitLabel => 'மாதாந்திர விளம்பர வரம்பு';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / மாதம்';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '$expiry வரை +$bonus/மாத போனஸ் செயலில்';
  }

  @override
  String get meReferralBaseLimitSubtitle =>
      '5 விளம்பரங்கள் / மாதம் + ஒரு நண்பருக்கு 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'இலவச $days-நாள் பூஸ்ட் கிரெடிட்கள்';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count உள்ளன';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return '$total-இல் திறக்கப்பட்டது';
  }

  @override
  String get meReferralVerifiedLabel => 'சரிபார்க்கப்பட்ட பரிந்துரைகள்';

  @override
  String meReferralJoinedCount(int count) {
    return '$count இணைந்துள்ளனர்';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count தொலைபேசி சரிபார்ப்பு நிலுவையில்';
  }

  @override
  String get meReferralPhoneVerifiedFriends =>
      'தொலைபேசி சரிபார்க்கப்பட்ட நண்பர்கள்';

  @override
  String get meReferralClaimTitle =>
      'நண்பரின் பரிந்துரை குறியீட்டைப் பெறுங்கள்';

  @override
  String get meReferralClaimSubtitle =>
      'உங்கள் நண்பர் பகிர்ந்த SX-XXXXXX அழைப்பு குறியீட்டை உள்ளிடவும்.';

  @override
  String get meReferralCodeFieldLabel => 'பரிந்துரை குறியீடு';

  @override
  String get meReferralApplyCode => 'குறியீட்டைப் பயன்படுத்து';

  @override
  String meReferralReferredWith(String code) {
    return 'பரிந்துரை குறியீடு: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'திறக்கப்பட்டது ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'நடைபெறுகிறது ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'பூட்டப்பட்டுள்ளது';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'படி $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry வரை செயலில்';
  }

  @override
  String get meReferralStatusVerified => 'சரிபார்க்கப்பட்டது';

  @override
  String get meReferralStatusPendingPhone => 'தொலைபேசி நிலுவையில்';

  @override
  String get meBoostPlan3d => '3-நாள் பூஸ்ட்';

  @override
  String get meBoostPlan7d => '7-நாள் பூஸ்ட்';

  @override
  String get meBoostPlanTop7d => 'முதல் இடம் (7 நாட்கள்)';

  @override
  String get meComingSoon => 'விரைவில்';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'விளம்பரப்படுத்தப்பட்ட பட்டியல்கள் ஒரு பக்கத்திற்கு <= $maxPerPage என வரையறுக்கப்பட்டுள்ளன.';
  }

  @override
  String get mePromoted => 'விளம்பரப்படுத்தப்பட்டது';

  @override
  String get meBoostListing => 'விளம்பரத்தை பூஸ்ட் செய்';

  @override
  String get mePaidBoostCheckoutComingSoon => 'கட்டண பூஸ்ட் · விரைவில்';

  @override
  String mePriceDropTitle(String amount) {
    return 'அதிக வாங்குபவர்களை அடைய விலையை $amount குறைக்கவும்';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'பரிந்துரை: $suggested • $watchers கண்காணிப்பாளர்களுக்கு அறிவிக்கும்.';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'பரிந்துரைக்கப்பட்ட விலை: $suggested';
  }

  @override
  String get mePriceDropApply => 'விலை குறைப்பைப் பயன்படுத்து';

  @override
  String get mePriceDropDismiss => 'நிராகரி';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-நாள் இலவச பரிந்துரை பூஸ்ட்';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'நண்பர்களைப் பரிந்துரைத்து 5 இலவச 5-நாள் விளம்பர பூஸ்ட்களைப் பெறுங்கள்!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'இலவசம் · 1 பூஸ்ட் கிரெடிட் · $available மீதம்';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'உங்கள் விளம்பரம் $days முழு நாட்களுக்கு தங்க நிற விளம்பர பேட்ஜ் & தேடலில் முதல் இடத்தைப் பெறும்.';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-நாள் இலவச பூஸ்ட்டை செயல்படுத்து';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'முதல் இடத்துடன் 5 இலவச 5-நாள் விளம்பர பூஸ்ட்களைப் பெற 3 சரிபார்க்கப்பட்ட நண்பர்களைப் பரிந்துரைக்கவும்.';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 நண்பர்கள் பரிந்துரைக்கப்பட்டனர்';
  }

  @override
  String get meReferralBoostShareNow => 'அழைப்பு இணைப்பை இப்போதே பகிர்';

  @override
  String get meReferralBoostViewMilestones => 'பரிந்துரை மைல்கற்களைப் பார்';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'கட்டண பூஸ்ட் திட்டங்கள் (3-நாள் / 7-நாள் / முதல் இடம்)';

  @override
  String get meBatchQueueSemantics => 'டீலர் தொகுப்பு வரைவு ஆய்வு வரிசை';

  @override
  String get meBatchQueueTitle => 'தொகுப்பு வரைவு வரிசை';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'ஒரு சமர்ப்பிப்பில் தொகுப்பு இறக்குமதி <= $max வரைவுகளாக வரையறுக்கப்பட்டுள்ளது ($total ஏற்றப்பட்டன). தொடர $excess நீக்கவும்.';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count தேர்ந்தெடுக்கப்பட்டன';
  }

  @override
  String get meBatchQueueClearSelection => 'தேர்வை அழி';

  @override
  String get meBatchQueueSelectAll => 'சரியான அனைத்தையும் தேர்ந்தெடு';

  @override
  String meBatchQueueMore(int count) {
    return 'வரிசையில் மேலும் +$count வரைவுகள்';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count வரைவுகளை உருவாக்கு';
  }

  @override
  String get meFunnelWindow7d => '7நா';

  @override
  String get meFunnelWindow30d => '30நா';

  @override
  String get meFunnelWindow90d => '90நா';

  @override
  String get meFunnelStageViews => 'பார்வைகள்';

  @override
  String get meFunnelStageSaves => 'சேமிப்புகள்';

  @override
  String get meFunnelStageChats => 'அரட்டைகள்';

  @override
  String get meFunnelStageOffers => 'சலுகைகள்';

  @override
  String get meFunnelStageDeals => 'ஒப்பந்தங்கள்';

  @override
  String get meFunnelSemantics => 'விற்பனையாளர் புனல் பகுப்பாய்வு';

  @override
  String get meFunnelTitle => 'விற்பனையாளர் புனல்';

  @override
  String get notifTitle => 'அறிவிப்புகள்';

  @override
  String get notifMarkAllRead => 'அனைத்தையும் படித்ததாகக் குறி';

  @override
  String get notifFilterAll => 'அனைத்தும்';

  @override
  String get notifFilterUnread => 'படிக்காதவை மட்டும்';

  @override
  String get notifEmptyTitle => 'புதிய அறிவிப்புகள் எதுவும் இல்லை!';

  @override
  String get notifEmptySubtitle =>
      'சேமித்த தேடல்கள், சலுகைகள் மற்றும் அரட்டைகளுக்கான எச்சரிக்கைகள் இங்கே தோன்றும்.';

  @override
  String get notifLoadError => 'அறிவிப்புகளைப் புதுப்பிக்க முடியவில்லை';

  @override
  String get notifMarkAllError =>
      'அறிவிப்புகளைப் படித்ததாகக் குறிக்க முடியவில்லை';

  @override
  String get notifRetry => 'மீண்டும் முயற்சி';

  @override
  String get notifActionOpenChat => 'அரட்டையைத் திற';

  @override
  String get notifActionViewOffer => 'சலுகையைப் பார்';

  @override
  String get notifActionViewVisit => 'சந்திப்பைப் பார்';

  @override
  String get notifActionReviewAction => 'செயலை மதிப்பாய்வு செய்';

  @override
  String get notifActionViewListing => 'விளம்பரத்தைப் பார்';

  @override
  String get notifActionViewAlerts => 'எச்சரிக்கைகளைப் பார்';

  @override
  String get notifActionViewReview => 'மதிப்பாய்வைப் பார்';

  @override
  String get notifActionSecuritySettings => 'பாதுகாப்பு அமைப்புகள்';

  @override
  String get notifActionViewDetails => 'விவரங்களைப் பார்';

  @override
  String savedTitle(int count) {
    return 'சேமித்தவை ($count)';
  }

  @override
  String get savedCompareToggle => 'ஒப்பிடு';

  @override
  String get savedAlertsTooltip => 'எச்சரிக்கைகள்';

  @override
  String get savedToggleLayoutTooltip => 'அமைப்பை மாற்று';

  @override
  String get savedCompareBanner =>
      'பக்கத்திலொன்றாக ஒப்பிட 2–4 விளம்பரங்களைத் தேர்ந்தெடுக்கவும்';

  @override
  String savedCompareCta(int count) {
    return 'ஒப்பிடு ($count)';
  }

  @override
  String get savedCompareMaxToast =>
      'அதிகபட்சம் 4 விளம்பரங்களை மட்டுமே ஒப்பிடலாம்';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'சேமித்த பிறகு -$formattedDrop குறைந்தது (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'முந்தைய விலை $formatted';
  }

  @override
  String get savedStatusSold => 'விற்கப்பட்டது';

  @override
  String get savedStatusExpired => 'காலாவதியானது';

  @override
  String get savedStatusRemoved => 'நீக்கப்பட்டது';

  @override
  String get savedFindSimilar => 'இதே போன்றவை';

  @override
  String get savedRemove => 'நீக்கு';

  @override
  String get savedRemovedToast => 'சேமித்தவற்றிலிருந்து நீக்கப்பட்டது';

  @override
  String get savedUndo => 'செயல்தவிர்';

  @override
  String get savedUnwatchError => 'சேமித்த பொருளைப் புதுப்பிக்க முடியவில்லை';

  @override
  String get savedEmptyTitle => 'இன்னும் சேமித்த பொருட்கள் இல்லை';

  @override
  String get savedEmptySubtitle =>
      'விலைக் குறைப்பைத் தொடர எந்த விளம்பரத்திலும் இதயத்தைத் தட்டவும்.';

  @override
  String get savedExploreNearby => 'அருகில் தேடு';

  @override
  String get savedLoadError => 'சேமித்த பொருட்களை ஏற்ற முடியவில்லை';

  @override
  String get savedRetry => 'மீண்டும் முயல்க';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'விலை $original-இலிருந்து $amount ($pct%) குறைந்துள்ளது';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'தனிப்பயன் பகுதி ($count புள்ளிகள்)';
  }

  @override
  String get savedCustomArea => 'தனிப்பயன் பகுதி';

  @override
  String get searchHint =>
      '\"பெங்களூருவில் 45k-க்கு கீழ் iPhone 14\" என முயற்சிக்கவும்';

  @override
  String get searchRecentSearches => 'சமீபத்திய தேடல்கள்';

  @override
  String get searchClearAll => 'அனைத்தையும் அழி';

  @override
  String get searchNearbyLocalities => 'அருகிலுள்ள பகுதிகள்';

  @override
  String get searchTryExamples => 'மங்லிஷ் & மலையாளத்தில் முயற்சிக்கவும்';

  @override
  String get searchViewOnMap => 'வரைபடத்தில் காண்க';

  @override
  String get searchOpenInBrowse => 'உலாவலில் திறக்கவும்';

  @override
  String get searchParsedFiltersLabel => 'பிரித்தெடுக்கப்பட்ட வடிப்பான்கள்';

  @override
  String get searchParseFallbackNotice =>
      'ஸ்மார்ட் பகுப்பாய்வு இல்லை — சொல் பொருத்தங்கள் காட்டப்படுகின்றன';

  @override
  String get searchEditPriceTitle => 'அதிகபட்ச விலையைத் திருத்து';

  @override
  String get searchApply => 'பயன்படுத்து';

  @override
  String get searchRemoveLimit => 'வரம்பை நீக்கு';

  @override
  String get searchCancel => 'ரத்து செய்';

  @override
  String get searchNoResultsTitle => 'பொருந்தும் விளம்பரங்கள் இல்லை';

  @override
  String get searchNoResultsSubtitle =>
      'வடிப்பானை நீக்கவும் அல்லது தேடல் சொற்களை மாற்றவும்.';

  @override
  String get searchErrorLoading => 'தேடல் முடிவுகளை ஏற்ற முடியவில்லை';

  @override
  String get searchRetry => 'மீண்டும் முயற்சி';

  @override
  String searchResultsCount(int count) {
    return '$count முடிவுகள்';
  }

  @override
  String get searchAreaSuggestion1 => 'பெங்களூரு';

  @override
  String get searchAreaSuggestion2 => 'மும்பை';

  @override
  String get searchAreaSuggestion3 => 'டெல்லி NCR';

  @override
  String get searchAreaSuggestion4 => 'ஹைதராபாத்';

  @override
  String get searchAreaSuggestion5 => 'கொச்சி';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'குரல் தேடல் ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'விசைப்பலகை மைக்கில் பேசவும் அல்லது விரைவுச் சொல்லைத் தட்டவும்...';

  @override
  String get searchVoiceSample1 => 'பெங்களூருவில் 60k-க்கு கீழ் Activa';

  @override
  String get searchVoiceSample2 => 'மும்பையில் 45k-க்கு கீழ் iPhone 14';

  @override
  String get searchVoiceSample3 => 'கொச்சியில் 2 BHK வாடகை';

  @override
  String get searchActionLabel => 'தேடு';

  @override
  String get searchPhotoSearchChip => 'புகைப்படத் தேடல்';

  @override
  String get searchVisualAppBarTitle => 'படத் தேடல்';

  @override
  String get searchVisualOfflineBanner =>
      'படத் தேடல் சேவை கிடைக்கவில்லை — இணையம் வந்ததும் முயற்சிக்கவும்.';

  @override
  String get searchVisualTakePhoto => 'புகைப்படம் எடு';

  @override
  String get searchVisualFromGallery => 'கேலரியிலிருந்து';

  @override
  String get searchVisualTrySamples => 'மாதிரி படத் தேடல்களை முயற்சிக்கவும்';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'படப் பொருத்தங்கள் ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% பொருத்தம்';
  }

  @override
  String get searchVisualEmptyTitle => 'அருகில் பொருந்தும் விளம்பரங்கள் இல்லை';

  @override
  String get searchVisualEmptySubtitle =>
      'வேறு கோணத்தில் முயற்சிக்கவும் அல்லது அருகிலுள்ள வகைகளைப் பார்க்கவும்.';

  @override
  String get searchVisualBrowseNearby => 'அருகில் உலாவு';

  @override
  String get searchPhotoCardTitle => 'புகைப்படத்தால் தேடு';

  @override
  String get searchPhotoIdleSubtitle =>
      'அருகிலுள்ள ஒத்த பொருட்களைக் கண்டறிய புகைப்படத்தைத் தேர்ந்தெடுக்கவும்';

  @override
  String get searchPhotoPickingSubtitle =>
      'புகைப்படத் தேர்வி திறக்கப்படுகிறது...';

  @override
  String get searchPhotoAnalyzingSubtitle =>
      'படம் பகுப்பாய்வு செய்யப்படுகிறது...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'பொருந்திய வகை: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'பொருத்தத்திற்குப் புகைப்படம் தயார்';

  @override
  String get searchPhotoErrorSubtitle =>
      'புகைப்படத்தைப் பகுப்பாய்வு செய்ய முடியவில்லை. மீண்டும் முயற்சிக்கவும்.';

  @override
  String get searchPhotoClearTooltip => 'புகைப்படத்தை அழி';

  @override
  String get searchPhotoChooseButton => 'புகைப்படத்தைத் தேர்ந்தெடு';

  @override
  String get searchVoiceListening => 'கேட்கிறது...';

  @override
  String get searchVoiceSwitchLanguage => 'குரல் மொழியை மாற்று';

  @override
  String get sellTitle => 'பொருள் விற்பனை';

  @override
  String sellEditTitle(String code) {
    return '$code திருத்து';
  }

  @override
  String get sellStepPhotos => 'புகைப்படங்கள்';

  @override
  String get sellStepSpecs => 'விவரங்கள்';

  @override
  String get sellStepLocation => 'இடம்';

  @override
  String get sellStepPrice => 'விலை';

  @override
  String get sellStepReview => 'சரிபார்ப்பு';

  @override
  String get sellPhoneGateTitle => 'முதலில் தொலைபேசி எண்ணைச் சரிபார்க்கவும்';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox பாதுகாப்பை உறுதிப்படுத்த, விளம்பரம் உருவாக்கும் முன் தொலைபேசி OTP சரிபார்ப்பு அவசியம்.';

  @override
  String get sellVerifyNow => 'இப்போது சரிபார்க்கவும்';

  @override
  String get sellPickModeTitle => 'வகை முறையைத் தேர்ந்தெடுக்கவும்';

  @override
  String get sellPickCategoryTitle => 'வகையைத் தேர்ந்தெடுக்கவும்';

  @override
  String get sellAddFromCamera => 'கேமரா';

  @override
  String get sellAddFromGallery => 'கேலரி';

  @override
  String get sellCoverBadge => 'முகப்பு';

  @override
  String get sellInAppBadge => 'செயலிக்குள்';

  @override
  String get sellProcessingBadge => 'செயலாக்கப்படுகிறது...';

  @override
  String get sellFailedBadge => 'தோல்வியடைந்தது';

  @override
  String get sellWaitingForCategory => 'வகை தேர்ந்தெடுத்த பின் பதிவேற்றப்படும்';

  @override
  String get sellWaitingToUpload => 'பதிவேற்றக் காத்திருக்கிறது';

  @override
  String get sellRetryUpload => 'மீண்டும் பதிவேற்று';

  @override
  String get sellPhotosInProgress =>
      'உங்கள் புகைப்படங்கள் இன்னும் தயாராகின்றன. தயாரானதும் வெளியிடலாம்.';

  @override
  String get sellPhotoHint =>
      'குறைந்தது 1 புகைப்படம் சேர்க்கவும் (அதிகபட்சம் 15). முகப்புப் படத்தை மாற்ற இழுத்து வரிசைப்படுத்தவும்.';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'செயலில் உள்ள விளம்பரத்தின் கடைசிப் புகைப்படத்தை நீக்க முடியாது.';

  @override
  String get sellListingTypeLabel => 'விளம்பர வகை';

  @override
  String get sellTypeSale => 'விற்பனை';

  @override
  String get sellTypeRent => 'வாடகை';

  @override
  String get sellTypeGiveaway => 'இலவசம்';

  @override
  String get sellConditionLabel => 'நிலை';

  @override
  String get sellTitleLabel => 'தலைப்பு *';

  @override
  String get sellTitleHint => 'எ.கா. Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'விளக்கம்';

  @override
  String get sellDescriptionHint =>
      'முக்கிய விவரங்கள், பயன்பாட்டுக் காலம் மற்றும் குறைபாடுகள் இருந்தால் குறிப்பிடவும்.';

  @override
  String get sellLocalitySearchHint => 'இந்தியா முழுவதும் இடத்தைத் தேடுங்கள்';

  @override
  String get sellUseGps => 'GPS பயன்படுத்து';

  @override
  String get sellOutsideServiceArea =>
      'இந்தியாவிற்குள் உள்ள சரியான இடத்தைத் தேர்ந்தெடுக்கவும். இதை வரைவாகச் சேமிக்கலாம்.';

  @override
  String get sellPrivacyLabel => 'இடத் தனியுரிமை';

  @override
  String get sellPrecisionApproximate => 'தோராயமான இடம் (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'பரிந்துரைக்கப்படுகிறது. சரியான இடத்தை 250–600m மறைத்து, நில எல்லையையும் மறைக்கும்.';

  @override
  String get sellPrecisionExact => 'சரியான இடம்';

  @override
  String get sellPrecisionExactWarning =>
      'எச்சரிக்கை: உங்கள் சரியான இடமும் நில எல்லையும் அனைவருக்கும் தெரியும்.';

  @override
  String get sellBoundaryTitle => 'நில எல்லை வரைபடம்';

  @override
  String get sellBoundaryHint =>
      'நில எல்லையை வரைய வரைபடத்தில் மூலைகளைத் தட்டவும் (குறைந்தது 3 புள்ளிகள்).';

  @override
  String get sellBoundarySelfIntersectError =>
      'எல்லைக் கோடுகள் ஒன்றையொன்று குறுக்கிடக் கூடாது.';

  @override
  String get sellBoundaryApproxWarning =>
      'இடத் துல்லியம் \'சரியான இடம்\' என அமைக்கப்படாவிட்டால் நில எல்லைகள் பொதுவில் மறைக்கப்படும்.';

  @override
  String get sellUndo => 'செயல்தவிர்';

  @override
  String get sellClear => 'அழி';

  @override
  String get sellApplyArea => 'பரப்பளவை விளம்பரத்தில் சேர்';

  @override
  String get sellPriceLabel => 'விலை (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'பொருளின் விலை (₹ INR)';

  @override
  String get sellItemPriceHelper => 'பொருளுக்கான முழு விலை';

  @override
  String get sellMonthlyRentLabel => 'மாத வாடகை (₹ / மாதம்)';

  @override
  String get sellTotalPlotPriceLabel => 'மொத்த நில விலை (₹)';

  @override
  String get sellTotalLotPriceLabel => 'மொத்த தொகுப்பு விலை (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'மொத்த சொத்து விலை (₹)';

  @override
  String get sellTotalPriceSegment => 'மொத்த விலை';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'ஒரு $unitTitle விலை (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'நிலப் பரப்பளவு';

  @override
  String get sellLotQuantityInlineLabel => 'தொகுப்பு எண்ணிக்கை';

  @override
  String get sellUnitInlineLabel => 'அலகு';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'வரைந்த பரப்பளவைப் பயன்படுத்து ($centsText cent)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'மொத்த விளம்பர விலையைக் கணக்கிட மேலே $unitPlural அளவில் நிலப் பரப்பளவை உள்ளிடவும்.';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'மொத்த விளம்பர விலையைக் கணக்கிட மேலே தொகுப்பு எண்ணிக்கையை (2+) உள்ளிடவும்.';

  @override
  String get sellPerUnitRateHeading => 'அலகு விலை';

  @override
  String get sellTotalListingPriceHeading => 'மொத்த விலை';

  @override
  String get sellFreeGiveawayNote =>
      'இலவச விளம்பரங்களுக்கு விலை ₹0 எனப் பூட்டப்பட்டுள்ளது.';

  @override
  String get sellMissingZeroWarning =>
      'இதே போன்ற விளம்பரங்களை விட இந்த விலை மிகவும் குறைவாக உள்ளது. ஒரு பூஜ்ஜியத்தைத் தவறவிட்டீர்களா?';

  @override
  String get sellNegotiableLabel => 'விலை பேசலாம்';

  @override
  String get sellExchangeLabel => 'பரிமாற்றத்திற்குத் தயார்';

  @override
  String get sellReviewTitle => 'வெளியிடத் தயாரா?';

  @override
  String get sellCheckPhotos => 'குறைந்தது 1 தயார் புகைப்படம்';

  @override
  String get sellCheckCategory => 'வகை தேர்ந்தெடுக்கப்பட்டது';

  @override
  String get sellCheckTitle => 'தலைப்பு (5+ எழுத்துகள்)';

  @override
  String get sellCheckPrice => 'சரியான முழு எண் INR விலை';

  @override
  String get sellCheckArea => 'சரியான இடக் குறியீடு';

  @override
  String get sellCheckBoundary => 'சரியான எல்லை வடிவம்';

  @override
  String get sellOfflineSavedHint =>
      'வரைவு சாதனத்தில் சேமிக்கப்பட்டது — இணையம் வந்ததும் ஒத்திசைக்கப்படும்.';

  @override
  String get sellConnectToPublish => 'வெளியிட இணையத்துடன் இணைக்கவும்';

  @override
  String get sellBack => 'பின்';

  @override
  String get sellNext => 'அடுத்து';

  @override
  String get sellSaveDraft => 'வரைவாகச் சேமி';

  @override
  String get sellPublish => 'விளம்பரத்தை வெளியிடு';

  @override
  String get sellSaveChanges => 'மாற்றங்களைச் சேமி';

  @override
  String get sellDiscardDraft => 'வரைவை நீக்கு';

  @override
  String get sellSaveAndExit => 'சேமித்து வெளியேறு';

  @override
  String get sellExitConfirmTitle => 'வெளியேறும் முன் வரைவைச் சேமிக்கவா?';

  @override
  String get sellPublishedTitle => 'விளம்பரம் வெளியிடப்பட்டது!';

  @override
  String get sellPendingReviewTitle =>
      'விளம்பரம் மதிப்பாய்விற்கு அனுப்பப்பட்டது';

  @override
  String get sellDone => 'முடிந்தது';

  @override
  String get sellVideoErrAlreadyAttached =>
      'ஒரு விளம்பரத்திற்கு 1 குறுகிய வீடியோ மட்டுமே இணைக்க முடியும்.';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'ஆதரிக்கப்படாத வடிவம். MP4, MOV அல்லது WebM பயன்படுத்தவும்.';

  @override
  String get sellVideoErrUnsupportedMime =>
      'ஆதரிக்கப்படாத MIME வகை. MP4, MOV அல்லது WebM பயன்படுத்தவும்.';

  @override
  String get sellVideoErrInvalidDuration =>
      'வீடியோவின் கால அளவு 0 வினாடிகளுக்கு மேல் இருக்க வேண்டும்.';

  @override
  String get sellVideoErrTooLong =>
      'வீடியோ 30 வினாடிகள் அல்லது அதற்கும் குறைவாக இருக்க வேண்டும். நீண்ட வீடியோக்களுக்கு YouTube இணைப்பை ஒட்டவும்.';

  @override
  String get sellVideoErrInvalidSize =>
      'வீடியோ கோப்பு காலியாக இருப்பதாகத் தெரிகிறது.';

  @override
  String get sellVideoErrRawTooLarge =>
      'அசல் வீடியோ 200 MB அல்லது அதற்கும் குறைவாக இருக்க வேண்டும். பெரிய வீடியோக்களுக்கு YouTube இணைப்பைப் பயன்படுத்தவும்.';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'சுருக்கப்பட்ட வீடியோ இன்னும் 50 MB-க்கு மேல் உள்ளது. அதை வெட்டவும் அல்லது YouTube இணைப்பைப் பயன்படுத்தவும்.';

  @override
  String get sellVideoErrPickerUnavailable =>
      'இந்தச் சாதனத்தில் வீடியோ தேர்வாளர் கிடைக்கவில்லை.';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'கேட்கிறது... நிறுத்தத் தட்டவும்';

  @override
  String get sellVoiceDictate => 'விளக்கத்தைப் பேசி உள்ளிடு';

  @override
  String get sellHintNoPhotosTitle => 'குறைந்தது 1 புகைப்படம் சேர்க்கவும்';

  @override
  String get sellHintNoPhotosBody =>
      'வெளியிடும் முன் விளம்பரத்திற்குத் தெளிவான முகப்புப் படம் அவசியம்.';

  @override
  String get sellHintFewPhotosTitle =>
      'விரைவான பதில்களுக்கு மேலும் கோணங்களைச் சேர்க்கவும்';

  @override
  String get sellHintFewPhotosBody =>
      '3+ புகைப்படங்கள் உள்ள விளம்பரங்களுக்குப் பொதுவாக அதிக வாங்குபவர் செய்திகள் கிடைக்கும்.';

  @override
  String get sellHintShortDescTitle => 'விளக்கத்தை விரிவுபடுத்தவும்';

  @override
  String get sellHintShortDescBody =>
      'பயன்பாட்டுக் காலம், நிலை மற்றும் உடன் வரும் பொருட்களைக் குறிப்பிடவும் அல்லது குரல் உள்ளீட்டைப் பயன்படுத்தவும்.';

  @override
  String get sellHintPriceMissingZeroTitle =>
      'விலை வழக்கத்திற்கு மாறாகக் குறைவாக உள்ளது';

  @override
  String get sellHintPriceMissingZeroBody =>
      'இதே போன்ற உள்ளூர் விளம்பரங்களுடன் ஒப்பிட்டு பூஜ்ஜியம் விடுபட்டுள்ளதா எனச் சரிபார்க்கவும்.';

  @override
  String get sellHintPriceAboveMarketTitle =>
      'வழக்கமான உள்ளூர் விலையை விட அதிகம்';

  @override
  String get sellHintPriceAboveMarketBody =>
      'போட்டித்தன்மையுள்ள விலையை அமைக்கவும் அல்லது \'விலை பேசலாம்\' எனக் குறிக்கவும்.';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'குரல் விளக்கம் ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'விசைப்பலகை மைக்கைப் பயன்படுத்தவும் அல்லது முக்கிய குறிப்புகளைத் தட்டச்சு செய்யவும்...';

  @override
  String get sellVoiceSheetAppend => 'விளக்கத்தில் சேர்';

  @override
  String get sellGpsUnavailable =>
      'நேரடி GPS பெற முடியவில்லை — இட அனுமதி/GPS-ஐச் சரிபார்க்கவும்.';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'இது $currentLabel என்பதற்குப் பதிலாக $suggestedLabel போலத் தெரிகிறது.';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel என்பதற்கு மாற்று';
  }

  @override
  String get sellModeConflictKeep => 'இதையே வைத்திரு';

  @override
  String get sellEnglishOnlyMessage =>
      'தயவுசெய்து விளம்பர விவரங்களை ஆங்கிலத்தில் எழுதவும். வாங்குபவர்கள் அதைத் தங்களின் மொழி அமைப்பில் தானாகவே பார்ப்பார்கள்.';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'தானாகக் கணக்கிடப்பட்டது: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle => 'தனியுரிமை இட மாற்றம் (3 KM வரை)';

  @override
  String get sellPrivacyShiftBody =>
      'பொது இடக் குறியீட்டை அருகிலுள்ள பகுதிக்கு 3 KM வரை மாற்றி உங்கள் சரியான வீட்டை மறைக்கவும். உங்கள் உண்மையான இடம் சேமிக்கப்படாது அல்லது காட்டப்படாது.';

  @override
  String get sellPrivacyRadiusStandard => 'நிலையானது (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 KM-க்குள்';

  @override
  String get sellPrivacyRadius3Km => '3 KM-க்குள்';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'அதிகபட்ச ஆரம்: $maxKm KM · தற்போதைய மாற்றம்: $offsetKm KM';
  }

  @override
  String get sellAiDraftTitle => 'AI புகைப்பட வரைவு';

  @override
  String get sellAiDraftCta => 'AI மூலம் தானாக நிரப்பு';

  @override
  String get sellAiDraftApplyAll => 'அனைத்தையும் பயன்படுத்து';

  @override
  String get sellAiDraftPromptLabel =>
      'AI-க்கான சுருக்கமான விவரங்கள் (விருப்பம்)';

  @override
  String get sellAiDraftPromptHint =>
      'எ.கா. 10 cent நிலம் 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'உங்கள் புகைப்படங்கள் மற்றும் குறிப்புகளிலிருந்து AI வகை, தலைப்பு, விளக்கம், விலை மற்றும் விவரங்களை நிரப்பும்.';

  @override
  String get sellAiDraftSubmitting =>
      'AI பகுப்பாய்விற்காக புகைப்படங்கள் அனுப்பப்படுகின்றன...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'புகைப்படங்கள் பகுப்பாய்வு செய்யப்படுகின்றன... (முயற்சி $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'கைமுறையாகத் தொடரவும்';

  @override
  String get sellAiDraftContinueManuallyShort => 'கைமுறையாகத் தொடர்';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'வெளியிடப்பட்ட விளம்பரங்களில் வகை பூட்டப்பட்டுள்ளது. $suggestedLabel பிரிவில் பதிவிட புதிய விளம்பரத்தை உருவாக்கவும்.';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return 'இது $currentLabel என்பதற்குப் பதிலாக $suggestedLabel போலத் தெரிகிறது. தானாக மாற்ற \"அனைத்தையும் பயன்படுத்து\" என்பதைத் தட்டவும்.';
  }

  @override
  String get sellAiDraftRegenerate => 'மீண்டும் உருவாக்கு';

  @override
  String get sellAiDraftTimeout =>
      'AI தானியங்கி நிரப்புதல் நேரம் முடிந்தது. கைமுறையாக நிரப்பவும் அல்லது மீண்டும் முயலவும்.';

  @override
  String get sellAiDraftFailed =>
      'AI தானியங்கி நிரப்புதல் தோல்வியடைந்தது. கைமுறையாகத் தொடரவும் அல்லது மீண்டும் முயலவும்.';

  @override
  String get sellAiDraftRetry => 'மீண்டும் முயல்';

  @override
  String get sellHintsBannerTitle => 'வெளியிடும் முன்';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cent · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'நிலத்தைக் காட்டு';

  @override
  String get sellVideoExternalUrlInvalid =>
      'சரியான YouTube, Instagram Reel அல்லது Facebook வீடியோ இணைப்பை உள்ளிடவும்';

  @override
  String get sellVideoTitle => 'குறுகிய வீடியோ (விருப்பம்)';

  @override
  String get sellVideoSubtitle =>
      '<= 30 வி · தானாகச் சுருக்கப்படும் <= 30 MB (அதிகபட்சம் 50 MB)';

  @override
  String get sellVideoCancel => 'ரத்துசெய்';

  @override
  String get sellVideoAttach => 'இணை';

  @override
  String get sellVideoRemoveTooltip => 'வீடியோவை நீக்கு';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'வேகமாகப் பதிவேற்ற வீடியோ மேம்படுத்தப்படுகிறது… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'அல்லது YouTube / Instagram / Facebook இணைப்பு';

  @override
  String get sellVideoExternalUrlHelper =>
      'எந்த நீள வீடியோவும் அனுமதிக்கப்படும் (விருப்பம்)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel முதல் உறுப்பினர்';
  }

  @override
  String get sellerActiveTab => 'செயலில் உள்ளவை';

  @override
  String get sellerSoldTab => 'விற்றவை';

  @override
  String get sellerSoldCountLabel => 'விற்றவை';

  @override
  String get sellerRatingLabel => 'மதிப்பீடு';

  @override
  String get sellerReportSeller => 'விற்பனையாளரைப் புகாரளி';

  @override
  String get sellerBlockSeller => 'விற்பனையாளரைத் தடு';

  @override
  String get sellerUnblockSeller => 'தடையை நீக்கு';

  @override
  String get sellerBlockedBanner =>
      'இந்த விற்பனையாளரை நீங்கள் தடுத்துள்ளீர்கள்.';

  @override
  String get sellerReportSubmitted => 'புகார் சமர்ப்பிக்கப்பட்டது. நன்றி.';

  @override
  String get sellerUnavailableTitle =>
      'இந்த விற்பனையாளர் சுயவிவரம் கிடைக்கவில்லை';

  @override
  String get sellerNoActiveListings =>
      'இந்த விற்பனையாளரிடம் தற்போது செயலில் உள்ள விளம்பரங்கள் இல்லை.';

  @override
  String get sellerNoSoldListings => 'இதுவரை விற்கப்பட்ட விளம்பரங்கள் இல்லை.';

  @override
  String get sellerLoadMore => 'மேலும் ஏற்று';

  @override
  String get sellerRetry => 'மீண்டும் முயற்சி';

  @override
  String get sellerCancel => 'ரத்து செய்';

  @override
  String get sellerConfirm => 'உறுதி செய்';

  @override
  String get sellerBlockConfirmBody =>
      'இந்த விற்பனையாளரின் விளம்பரங்கள் இனி உங்களுக்குக் காட்டப்படாது.';

  @override
  String get sellerPhoneVerified => 'தொலைபேசி சரிபார்க்கப்பட்டது';

  @override
  String get sellerEmailVerified => 'மின்னஞ்சல் சரிபார்க்கப்பட்டது';

  @override
  String get sellerIdVerified => 'அடையாளம் சரிபார்க்கப்பட்டது';

  @override
  String get sellerRepliesWhenAvailable => 'கிடைக்கும்போது பதிலளிப்பார்';

  @override
  String get sellerRepliesIn30Min => 'பொதுவாக ~30 நிமிடங்களில் பதிலளிப்பார்';

  @override
  String get sellerRepliesWithin2Hrs => 'பொதுவாக 2 மணி நேரத்தில் பதிலளிப்பார்';

  @override
  String get sellerRepliesWithinDay => 'பொதுவாக ஒரு நாளில் பதிலளிப்பார்';

  @override
  String get sellerDealerGstVerified => 'சரிபார்க்கப்பட்ட டீலர் (GST)';

  @override
  String get sellerReviewsTab => 'மதிப்புரைகள்';

  @override
  String get sellerReviewsUnavailable =>
      'சரிபார்க்கப்பட்ட மதிப்புரைகள் இன்னும் இல்லை.';

  @override
  String get sellerNoVerifiedDealReviews =>
      'சரிபார்க்கப்பட்ட பரிவர்த்தனை மதிப்புரைகள் இன்னும் இல்லை.';

  @override
  String get sellerReviewTagPunctual => 'நேரம் தவறாதவர்';

  @override
  String get sellerReviewTagFairPrice => 'நியாயமான விலை';

  @override
  String get sellerReviewTagItemAsDescribed => 'விவரித்தபடியே';

  @override
  String get sellerReviewTagResponsive => 'உடனடி பதில்';

  @override
  String get sellerReviewTagPolite => 'பணிவானவர்';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14 நாள் அவகாசம் • 48 மணி நேரத்தில் ஒரு திருத்தம்';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName குறித்து சரிபார்க்கப்பட்ட மதிப்புரையை எழுதுக';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName உடனான பரிவர்த்தனையை மதிப்பிடுக';
  }

  @override
  String get sellerReviewCommentHint =>
      'பரிவர்த்தனை அனுபவத்தைப் பகிரவும் (விருப்பத்திற்குரியது)';

  @override
  String get sellerReviewWindowClosed =>
      '14 நாள் மதிப்புரை சமர்ப்பிக்கும் அவகாசம் முடிந்துவிட்டது.';

  @override
  String get sellerReviewSaveSingleEdit => 'திருத்தத்தைச் சேமி';

  @override
  String get sellerReviewSubmitVerified =>
      'சரிபார்க்கப்பட்ட மதிப்புரையைச் சமர்ப்பி';

  @override
  String get sellerReviewEditedBadge => 'திருத்தப்பட்டது (1/1)';

  @override
  String get sellerReviewEditOpenBadge =>
      '48 மணி நேர ஒரு திருத்தம் திறந்துள்ளது';

  @override
  String get sellerReviewVerifiedWindowBadge =>
      '14 நாள் சரிபார்க்கப்பட்ட பரிவர்த்தனை';

  @override
  String get sellerReviewVerifiedDealBadge => 'சரிபார்க்கப்பட்ட பரிவர்த்தனை';

  @override
  String get sellerReviewEditOnceButton => 'ஒரு முறை திருத்து (48 மணி)';

  @override
  String get settingsAppBarTitle => 'அமைப்புகள்';

  @override
  String get settingsSectionLanguage => 'மொழி & பகுதி';

  @override
  String get settingsSectionAppearance => 'தோற்றம் & தரவு';

  @override
  String get settingsThemeTitle => 'தீம்';

  @override
  String get settingsThemeSystem => 'கணினி';

  @override
  String get settingsThemeLight => 'வெளிச்சம்';

  @override
  String get settingsThemeDark => 'இருள்';

  @override
  String get settingsNightMapTitle => 'இரவு வரைபடப் பயன்முறை';

  @override
  String get settingsNightMapAuto => 'தானியங்கி (மாலை 6–காலை 6 IST)';

  @override
  String get settingsNightMapDark => 'எப்போதும் இருள்';

  @override
  String get settingsNightMapMatch => 'செயலிக்கு ஏற்ப';

  @override
  String get settingsLowDataTitle => 'குறைந்த தரவுப் பயன்முறை';

  @override
  String get settingsLowDataSubtitle =>
      'சிறிய 320px படங்களைப் பயன்படுத்தி முன்கூட்டியே பதிவிறக்குவதை முடக்கவும்';

  @override
  String get settingsSectionPrivacy => 'தனியுரிமை & பாதுகாப்பு';

  @override
  String get settingsLocationPrecisionTitle =>
      'இயல்புநிலை இருப்பிடத் துல்லியம்';

  @override
  String get settingsPrecisionApprox =>
      'தோராயமானது (250–600m · பரிந்துரைக்கப்படுவது)';

  @override
  String get settingsPrecisionExact => 'துல்லியமான பின்';

  @override
  String get settingsShowPhoneTitle =>
      'அங்கீகரிக்கப்பட்ட ஒப்பந்தங்களில் தொலைபேசி எண்ணைக் காட்டு';

  @override
  String get settingsBlockedUsersTitle => 'தடுக்கப்பட்ட பயனர்கள்';

  @override
  String get settingsNoBlockedUsers => 'தடுக்கப்பட்ட பயனர்கள் யாரும் இல்லை.';

  @override
  String get settingsUnblock => 'தடையை நீக்கு';

  @override
  String get settingsSectionNotifications => 'அறிவிப்புகள் & அமைதி நேரம்';

  @override
  String get settingsNotifNewMatch => 'சேமித்த தேடல் புதிய பொருத்தங்கள்';

  @override
  String get settingsNotifPriceDrop => 'விலைக் குறைவுகள்';

  @override
  String get settingsNotifMessages => 'அரட்டைச் செய்திகள்';

  @override
  String get settingsNotifOffers => 'சலுகைகள் & சந்திப்புகள்';

  @override
  String get settingsNotifMarketing => 'குறிப்புகள் & புதுப்பிப்புகள்';

  @override
  String get settingsQuietHoursTitle =>
      'அமைதி நேரம் (22:00–07:00 IST · கட்டம் 2)';

  @override
  String get settingsSectionLegal => 'சட்டம் & குறைதீர்ப்பு அதிகாரி';

  @override
  String get settingsProhibitedTitle => 'தடைசெய்யப்பட்ட பொருட்கள் கொள்கை';

  @override
  String get settingsGrievanceTitle =>
      'குறைதீர்ப்பு அதிகாரி (தகவல் தொழில்நுட்ப விதிகள் 2021)';

  @override
  String get settingsViewLegalDetails => 'சட்டம் & கொள்கையைப் பார்';

  @override
  String get settingsSectionAccount => 'உங்கள் தரவு & கணக்கு';

  @override
  String get settingsExportDataTitle => 'என் தரவை ஏற்றுமதி செய் (DPDP)';

  @override
  String get settingsExportQueued =>
      'தரவு ஏற்றுமதி கோரப்பட்டது (24 மணி நேரத்தில் தயாராகும்).';

  @override
  String get settingsExportReady => 'உங்கள் தரவு ஏற்றுமதி தயாராக உள்ளது.';

  @override
  String get settingsLogoutTitle => 'வெளியேறு';

  @override
  String get settingsLogoutAllDevices => 'அனைத்து சாதனங்களிலிருந்தும் வெளியேறு';

  @override
  String get settingsDeleteAccountTitle => 'கணக்கை நீக்கு';

  @override
  String get settingsDeleteAccountWarning =>
      'நிரந்தரமாக அழிப்பதை உறுதிப்படுத்த DELETE எனப் பெரிய எழுத்துகளில் தட்டச்சு செய்க. இதை மாற்ற முடியாது.';

  @override
  String get settingsCancel => 'ரத்துசெய்';

  @override
  String get settingsConfirmDelete => 'நிரந்தரமாக நீக்கு';

  @override
  String get settingsActiveDealConflictTitle =>
      'செயலில் உள்ள ஒப்பந்தம் நடைபெறுகிறது';

  @override
  String get settingsSectionSupportAbout => 'ஆதரவு & பற்றி';

  @override
  String get settingsShareAppTitle => 'Sell-Ox-ஐப் பகிர்';

  @override
  String get settingsShareAppSubtitle =>
      'நண்பர்கள் மற்றும் அண்டை வீட்டாருக்குச் செயலியைப் பரிந்துரைக்கவும்';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox-ஐப் பகிர்';

  @override
  String get settingsShareButtonLabel => 'பகிர்';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox-ஐப் பாருங்கள் — கேரளாவிற்கான வரைபட அடிப்படையிலான உள்ளூர் சந்தை! அருகில் பாதுகாப்பாக வாங்கி விற்கவும்: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play-இல் மதிப்பிடுங்கள்';

  @override
  String get settingsRateAppSubtitle =>
      'சிறிய மதிப்பாய்வு மூலம் Sell-Ox-க்கு ஆதரவளிக்கவும்';

  @override
  String get settingsHelpFaqTitle => 'உதவி & FAQ';

  @override
  String get settingsHelpFaqSubtitle =>
      'பொதுவான கேள்விகள் மற்றும் விரைவான பதில்கள்';

  @override
  String get settingsHelpFooterPrompt => 'இன்னும் உதவி தேவையா?';

  @override
  String get settingsHelpFooterButton => 'இன்னும் உதவி தேவையா? கருத்து அனுப்பு';

  @override
  String get settingsHelpGrievanceLabel => 'குறைதீர்ப்பு அதிகாரி';

  @override
  String get settingsSendFeedbackTitle => 'கருத்து அனுப்பு';

  @override
  String get settingsSendFeedbackSubtitle =>
      'பிழைகள், யோசனைகள் அல்லது பாராட்டுகளை எங்கள் குழுவுடன் பகிருங்கள்';

  @override
  String get settingsFeedbackCategoryLabel => 'வகை';

  @override
  String get settingsFeedbackCategoryBug => 'பிழை';

  @override
  String get settingsFeedbackCategoryIdea => 'யோசனை';

  @override
  String get settingsFeedbackCategoryPraise => 'பாராட்டு';

  @override
  String get settingsFeedbackCategoryOther => 'மற்றவை';

  @override
  String get settingsFeedbackRatingLabel => 'மதிப்பீடு (விருப்பத்திற்குரியது)';

  @override
  String get settingsFeedbackMessageHint =>
      'உங்கள் கருத்தைத் தெரிவியுங்கள் (குறைந்தது 3 எழுத்துகள்)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'தயவுசெய்து குறைந்தது 3 எழுத்துகளையாவது உள்ளிடவும்.';

  @override
  String get settingsFeedbackSubmit => 'கருத்தைச் சமர்ப்பி';

  @override
  String get settingsFeedbackSuccessTitle => 'நன்றி! கருத்து பெறப்பட்டது.';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox-ஐ மேம்படுத்த எங்கள் குழு இதை ஆய்வு செய்யும்.';

  @override
  String get settingsFeedbackError =>
      'கருத்தை அனுப்ப முடியவில்லை. மீண்டும் முயற்சிக்கவும்.';

  @override
  String get settingsFeedbackRateButton => 'Google Play-இல் மதிப்பிடுங்கள்';

  @override
  String get settingsFeedbackDone => 'முடிந்தது';

  @override
  String get settingsConfirmExitTitle => 'வெளியேறும் முன் உறுதிப்படுத்து';

  @override
  String get settingsConfirmExitSubtitle =>
      'பின் செல்லும் பொத்தானை அழுத்தும்போது உறுதிப்படுத்தல் பெட்டியைக் காட்டு';

  @override
  String get settingsAppVersionTitle => 'செயலிப் பதிப்பு';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox-இலிருந்து வெளியேறவா?';

  @override
  String get settingsExitDialogBody =>
      'செயலியிலிருந்து வெளியேற விரும்புகிறீர்களா?';

  @override
  String get settingsExitDialogDontAskAgain => 'மீண்டும் கேட்க வேண்டாம்';

  @override
  String get settingsExitDialogConfirm => 'வெளியேறு';

  @override
  String get settingsMoreLanguages => 'மேலும் மொழிகள்';

  @override
  String get settingsFaq1Q =>
      '1. வரைபட பின்கள் மற்றும் தனியுரிமை விலகல் எப்படிச் செயல்படுகின்றன?';

  @override
  String get settingsFaq1A =>
      'இயல்புநிலையாக, விளம்பரங்கள் தோராயமான இருப்பிட விலகலை (250–600m) பயன்படுத்துவதால் உங்கள் துல்லியமான வீட்டு முகவரி பாதுகாப்பாக இருக்கும். இதை அமைப்புகள் → தனியுரிமை & பாதுகாப்பு அல்லது ஒவ்வொரு விளம்பரத்திலும் மாற்றலாம்.';

  @override
  String get settingsFaq2Q =>
      '2. AI புகைப்பட வரைவு மூலம் விளம்பரம் பதிவிடுவது எப்படி?';

  @override
  String get settingsFaq2A =>
      'விற்பனை தாவலைத் தட்டி, உங்கள் பொருளின் புகைப்படங்களை எடுக்கவும் அல்லது பதிவேற்றவும், பின்னர் AI வரைவைத் தட்டவும். Sell-Ox தலைப்பு, வகை, விளக்கம் மற்றும் விலை மதிப்பீட்டைப் பரிந்துரைக்கும்; வெளியிடும் முன் அவற்றைச் சரிபார்க்கலாம்.';

  @override
  String get settingsFaq3Q =>
      '3. அரட்டை, சலுகை அல்லது SafeMeetSpot சந்திப்பை எப்படித் திட்டமிடுவது?';

  @override
  String get settingsFaq3A =>
      'எந்த விளம்பரத்தையும் திறந்து அரட்டையைத் தட்டவும். உரையாடலுக்குள் நீங்கள் விலைச் சலுகையை அனுப்பலாம் அல்லது அருகிலுள்ள SafeMeetSpot பொது இடத்தில் சந்திப்பைத் திட்டமிடலாம்.';

  @override
  String get settingsFaq4Q =>
      '4. என் கணக்கை (தொலைபேசி / DigiLocker / டீலர்) எவ்வாறு சரிபார்ப்பது?';

  @override
  String get settingsFaq4A =>
      'நான் → சரிபார்ப்பு என்பதற்குச் செல்லவும். விளம்பரம் பதிவிடும் முன் தொலைபேசிச் சரிபார்ப்பு அவசியம். விருப்பத்தின்பேரில் DigiLocker மூலம் அடையாளத்தைச் சரிபார்க்கலாம் அல்லது டீலர் பேட்ஜுக்கு ஆவணங்களைச் சமர்ப்பிக்கலாம்.';

  @override
  String get settingsFaq5Q =>
      '5. பயனர் அல்லது விளம்பரத்தைப் புகாரளிப்பது அல்லது தடுப்பது எப்படி?';

  @override
  String get settingsFaq5A =>
      'விளம்பரம் அல்லது அரட்டை மெனுவை (⋮) திறந்து புகாரளி அல்லது தடு என்பதைத் தேர்ந்தெடுக்கவும். அமைப்புகள் → தனியுரிமை & பாதுகாப்பு → தடுக்கப்பட்ட பயனர்கள் என்பதில் எப்போது வேண்டுமானாலும் தடையை நீக்கலாம்.';

  @override
  String get settingsFaq6Q =>
      '6. பரிந்துரை கிரெடிட்கள் மூலம் விளம்பரத்தை ஊக்குவிப்பது எப்படி?';

  @override
  String get settingsFaq6A =>
      'நான் → பரிந்துரை & இலவச ஊக்குவிப்புகள் என்பதிலிருந்து உங்கள் அழைப்புக் குறியீட்டைப் பகிரவும். நண்பர்கள் இணைந்து சரிபார்க்கும்போது, வரைபடம் மற்றும் ஊட்டத்தில் அதிகத் தெரிவுநிலைக்காக விளம்பரங்களை ஊக்குவிக்கப் பயன்படுத்தக்கூடிய கிரெடிட்களைப் பெறுவீர்கள்.';

  @override
  String get settingsFaq7Q =>
      '7. என் கணக்கு மற்றும் தரவை ஏற்றுமதி அல்லது நீக்குவது எப்படி?';

  @override
  String get settingsFaq7A =>
      'அமைப்புகள் → உங்கள் தரவு & கணக்கு என்பதற்குச் செல்லவும். நீங்கள் DPDP தரவு ஏற்றுமதியைக் கோரலாம் அல்லது DELETE எனத் தட்டச்சு செய்து உங்கள் கணக்கை நிரந்தரமாக நீக்கலாம் (செயலில் ஒப்பந்தங்கள் எதுவும் இல்லாதபோது கிடைக்கும்).';

  @override
  String get settingsFaq8Q => '8. செயலி மொழியை மாற்றுவது எப்படி?';

  @override
  String get settingsFaq8A =>
      'ஆங்கிலம் மற்றும் மலையாளம் இடையே உடனடியாக மாற அமைப்புகள் → மொழி & பகுதி என்பதனைத் திறக்கவும். மேலும் இந்திய மொழிகள் விரைவில் வருகின்றன.';

  @override
  String get settingsFaq9Q =>
      '9. தரகர்கள் மற்றும் டீலர்களுக்கு என்ன அம்சங்கள் உள்ளன?';

  @override
  String get settingsFaq9A =>
      'சரிபார்க்கப்பட்ட டீலர்களுக்கு அதிகச் செயல் விளம்பர ஒதுக்கீடுகள், என் விளம்பரங்களிலிருந்து தொகுப்பு வரைவுப் பதிவேற்றங்கள், சுயவிவரத்தில் டீலர் பேட்ஜ் மற்றும் சரக்கு மேலாண்மைக் கருவிகள் கிடைக்கின்றன.';

  @override
  String get settingsFaq10Q =>
      '10. குறைதீர்ப்பு அதிகாரியை எவ்வாறு தொடர்புகொள்வது?';

  @override
  String settingsFaq10A(String email) {
    return 'தகவல் தொழில்நுட்ப விதிகள் 2021-இன் கீழ், எங்கள் குறைதீர்ப்பு அதிகாரியை நேரடியாக $email என்ற மின்னஞ்சலில் தொடர்புகொள்ளலாம். 24 மணி நேரத்திற்குள் ஒப்புகை அளித்து 15 நாட்களுக்குள் தீர்வு காண்போம்.';
  }

  @override
  String get settingsQuietHoursIstTitle => 'அமைதி நேரம் (IST)';

  @override
  String get settingsQuietHoursDisabled => 'முடக்கப்பட்டது';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'தொடக்கம்: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'முடிவு: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode அறிவிப்புகள் எப்போதும் அமைதி நேரத்தைத் தாண்டிச் செல்லும்.';
  }

  @override
  String get settingsLowDataModeTileTitle => 'குறைந்த தரவுப் பயன்முறை';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'மொபைல் தரவைச் சேமிக்கச் சிறிய thumb_320 பட முன்னோட்டங்களைப் பயன்படுத்தவும்.';

  @override
  String get shellExitDialogTitle => 'Sell-Ox-இலிருந்து வெளியேறவா?';

  @override
  String get shellExitDialogBody =>
      'செயலியிலிருந்து வெளியேற விரும்புகிறீர்களா?';

  @override
  String get shellExitDialogDontAsk => 'மீண்டும் கேட்க வேண்டாம்';

  @override
  String get shellExitDialogCancel => 'ரத்துசெய்';

  @override
  String get shellExitDialogConfirm => 'வெளியேறு';

  @override
  String get shellExitBackAgainHint => 'வெளியேற மீண்டும் பின்புறம் அழுத்தவும்';

  @override
  String get shellModePickerTitle => 'சந்தை முறையைத் தேர்ந்தெடுக்கவும்';

  @override
  String get shellComingSoon => 'விரைவில் வருகிறது';

  @override
  String get shellComingSoonTag => 'விரைவில்';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, இயல்புநிலை ஆரம் $km கிலோமீட்டர்';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, விரைவில் வருகிறது';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'தற்போதைய முறை: $modeLabel. வகை முறையை மாற்ற தட்டவும்';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI உதவியாளர்';

  @override
  String get shellNotificationsLabel => 'அறிவிப்புகள்';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'அறிவிப்புகள், $count படிக்காதவை';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label தாவல்';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label தாவல், $count படிக்காத செய்திகள்';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label தாவல், சரிபார்ப்பு அல்லது செயல் நிலுவையில் உள்ளது';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'விளம்பரம் உருவாக்கு ($label)';
  }

  @override
  String get shellFiltersTitle => 'வடிகட்டிகள்';

  @override
  String get shellFiltersReset => 'மீட்டமை';

  @override
  String shellFiltersShowCount(int count) {
    return '$count விளம்பரங்களைக் காட்டு';
  }

  @override
  String get shellFiltersApply => 'வடிகட்டிகளைப் பயன்படுத்து';

  @override
  String get shellFiltersEmpty => 'இந்த வகைக்கு கூடுதல் வடிகட்டிகள் இல்லை.';

  @override
  String get shellPlotAreaLabel => 'மனைப் பரப்பளவு';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'ஆம் · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'சிறப்பு';

  @override
  String get shellFairPriceGreat => 'சிறந்த சலுகை';

  @override
  String get shellFairPriceFairCompact => 'நியாயம்';

  @override
  String get shellFairPriceFair => 'நியாயமான விலை';

  @override
  String get shellFairPriceHighCompact => 'அதிகம்';

  @override
  String get shellFairPriceHigh => 'சற்று அதிகம்';

  @override
  String get shellFairPriceOverpriced => 'மிக அதிக விலை';

  @override
  String get shellFairPriceUnknownCompact => 'மதிப்பீடு இல்லை';

  @override
  String get shellFairPriceUnknown => 'மதிப்பீடு இல்லை';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'நியாயமான விலை மதிப்பீடு: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'புதுப்பிப்பு தேவை';

  @override
  String get shellForceUpdateBody =>
      'செயலியைத் தொடர்ந்து பயன்படுத்த Google Play-இல் Sell-Ox-ஐ சமீபத்திய பதிப்பிற்குப் புதுப்பிக்கவும்.';

  @override
  String get shellForceUpdateButton => 'Google Play-இல் புதுப்பி';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'சமீபத்திய பதிப்பு: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'மொத்தம் $price';
  }

  @override
  String get shellWatchlistRemove => 'கண்காணிப்புப் பட்டியலிலிருந்து நீக்கு';

  @override
  String get shellWatchlistAdd => 'கண்காணிப்புப் பட்டியலில் சேமி';

  @override
  String get shellListingReserved => 'முன்பதிவு செய்யப்பட்டது';

  @override
  String shellOfflineUpdatedAge(String age) {
    return 'புதுப்பிக்கப்பட்டது $age';
  }

  @override
  String get shellPricePinWithBoundary => 'மனை எல்லையுடன்';

  @override
  String get shellPricePinPromoted => 'விளம்பரப்படுத்தப்பட்டது';

  @override
  String get shellSafetyReport => 'புகாரளி';

  @override
  String get shellSafetyDismissTooltip => 'எச்சரிக்கையை மூடு';

  @override
  String get shellSafetyPrefixInfo => 'பாதுகாப்பு குறிப்பு';

  @override
  String get shellSafetyPrefixWarning => 'பாதுகாப்பு எச்சரிக்கை';

  @override
  String get shellSafetyPrefixDanger => 'கடும் பாதுகாப்பு எச்சரிக்கை';

  @override
  String get shellSelectOptionPlaceholder => 'விருப்பத்தைத் தேர்ந்தெடுக்கவும்';

  @override
  String get shellSelectDatePlaceholder => 'தேதியைத் தேர்ந்தெடுக்கவும்';

  @override
  String get shellAiSuggestedBadge => 'AI பரிந்துரை';

  @override
  String get shellSearchEllipsisHint => 'தேடு...';

  @override
  String get shellReferralPrompt => 'பரிந்துரைக் குறியீடு உள்ளதா?';

  @override
  String get shellReferralCodeLabel => 'பரிந்துரைக் குறியீடு';

  @override
  String get verificationAppBarTitle => 'சரிபார்ப்பு & நம்பிக்கை';

  @override
  String get verificationRequiredForSellBanner =>
      'விளம்பரங்களை வெளியிடவும் அரட்டைகளைத் தொடங்கவும் உங்கள் கைபேசி எண்ணை ஒருமுறை சரிபார்க்கவும்.';

  @override
  String get verificationTrustScoreTitle => 'நம்பிக்கை மதிப்பெண்';

  @override
  String get verificationUnlockedTitle => 'திறக்கப்பட்ட சலுகைகள்';

  @override
  String get verificationUnlockedPhone =>
      '20 விளம்பரங்களை வெளியிடு · அரட்டைகளைத் தொடங்கு · படிக்க மட்டும் PAT-களை உருவாக்கு';

  @override
  String get verificationUnlockedBasic =>
      'பொருட்களைப் பார்க்கவும் சேமிக்கவும் (விற்கவும் அரட்டையடிக்கவும் எண்ணைச் சரிபார்க்கவும்)';

  @override
  String get verificationPhoneTitle => 'கைபேசி எண்';

  @override
  String get verificationPhoneSubtitle =>
      'விற்பனை மற்றும் செய்திகளுக்குத் தேவை (Google பயனர்களுக்கு OTP இணைப்பு)';

  @override
  String get verificationVerifyPhoneCta => 'எண்ணைச் சரிபார்';

  @override
  String get verificationEmailTitle => 'மின்னஞ்சல் முகவரி';

  @override
  String get verificationEmailSubtitle =>
      '+5 நம்பிக்கை மதிப்பெண் & கணக்கு மீட்பு';

  @override
  String get verificationVerifyEmailCta => 'OTP மூலம் மின்னஞ்சலைச் சரிபார்';

  @override
  String get verificationGovtIdTitle => 'அரசு அடையாள அட்டை (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / ஓட்டுநர் உரிமம் / பாஸ்போர்ட் (+20 நம்பிக்கை மதிப்பெண்). மூல அடையாள அட்டைகள் ஒருபோதும் சேமிக்கப்படாது.';

  @override
  String get verificationDealerGstTitle => 'வியாபாரி GST';

  @override
  String get verificationDealerGstSubtitle =>
      'Pro கடை முகப்பு பேட்ஜ் & 200 செயலில் உள்ள விளம்பர வரம்பு';

  @override
  String get verificationPhase3ComingSoon => 'கட்டம் 3-இல் வருகிறது';

  @override
  String get verificationStatusVerified => 'சரிபார்க்கப்பட்டது';

  @override
  String get verificationStatusPending => 'நிலுவையில்';

  @override
  String get verificationStatusRejected => 'நிராகரிக்கப்பட்டது';

  @override
  String get verificationStatusUnverified => 'சரிபார்க்கப்படவில்லை';

  @override
  String get verificationSendOtp => 'OTP அனுப்பு';

  @override
  String get verificationVerifyOtp => 'குறியீட்டைச் சரிபார்';

  @override
  String get verificationOtpHint => '6 இலக்க OTP';

  @override
  String verificationResendIn(int sec) {
    return '$sec வி.இல் மீண்டும் அனுப்பு';
  }

  @override
  String get verificationResend => 'OTP மீண்டும் அனுப்பு';

  @override
  String get verificationEmailVerifiedSuccess =>
      'மின்னஞ்சல் வெற்றிகரமாகச் சரிபார்க்கப்பட்டது!';

  @override
  String get verificationPhoneVerifiedSuccess =>
      'கைபேசி எண் சரிபார்க்கப்பட்டது!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count முயற்சிகள் மீதமுள்ளன';
  }

  @override
  String get verificationKycStartError =>
      'KYC சரிபார்ப்பைத் தொடங்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.';

  @override
  String get verificationKycBrowserError =>
      'சரிபார்ப்பு உலாவியைத் திறக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.';

  @override
  String get verificationManualReviewSubmitted =>
      'சரிபார்ப்புக் கோரிக்கை சமர்ப்பிக்கப்பட்டது — ஆய்வில் உள்ளது. ஒப்புதல் அளிக்கப்பட்டதும் தெரிவிக்கப்படும்.';

  @override
  String get verificationDealerSubmitted =>
      'வியாபாரி சரிபார்ப்பு சமர்ப்பிக்கப்பட்டது — ஆய்வில் உள்ளது.';

  @override
  String get verificationDealerResubmit => 'மீண்டும் சமர்ப்பி';

  @override
  String get verificationDealerVerifyCta => 'வியாபாரியாகச் சரிபார்';

  @override
  String get verificationRetry => 'மீண்டும் முயற்சி';

  @override
  String get verificationChangeEmail => 'மின்னஞ்சலை மாற்று';

  @override
  String get verificationChangeNumber => 'எண்ணை மாற்று';

  @override
  String get verificationDealerSheetTitle => 'வியாபாரி GST / RERA சரிபார்ப்பு';

  @override
  String get verificationDealerSheetSubtitle =>
      'Pro கடை முகப்பு பேட்ஜ் மற்றும் அதிக விளம்பர வரம்பைப் பெற உங்கள் வணிக விவரங்களைச் சமர்ப்பிக்கவும்.';

  @override
  String get verificationDealerBusinessNameLabel => 'வணிகப் பெயர் *';

  @override
  String get verificationDealerBusinessNameHint => 'எ.கா. Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (விருப்பத்திற்குரியது)';

  @override
  String get verificationDealerGstinHelper =>
      '15-எழுத்து GSTIN வடிவம் (எ.கா. 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel =>
      'RERA பதிவு எண் (விருப்பத்திற்குரியது)';

  @override
  String get verificationDealerSubmitting => 'சமர்ப்பிக்கிறது...';

  @override
  String get verificationDealerSubmitCta => 'சரிபார்ப்பிற்குச் சமர்ப்பி';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ஓட்டுநர் உரிமம்';

  @override
  String get verificationDocPassport => 'பாஸ்போர்ட்';

  @override
  String get verificationIdVerifiedBadge => 'அடையாளம் சரிபார்க்கப்பட்டது';

  @override
  String get verificationGovtIdSemantic => 'அரசு அடையாள அட்டை KYC சரிபார்ப்பு';

  @override
  String get verificationGovtIdCardTitle => 'அரசு அடையாள அட்டை KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox ஒருபோதும் மூல ஆதார் அல்லது PAN எண்களைச் சேகரிப்பதோ சேமிப்பதோ இல்லை. சரிபார்ப்பு வெளிப்புற டோக்கனைஸ் செய்யப்பட்ட KYC அமர்வு வழியாக நடைபெறும்.';

  @override
  String get verificationMaskedIdLabel => 'மறைக்கப்பட்ட அடையாள எண்';

  @override
  String get verificationTokenRefLabel => 'டோக்கன் குறிப்பு';

  @override
  String get verificationResumeKycSession =>
      'டோக்கனைஸ் செய்யப்பட்ட KYC அமர்வைத் தொடர்';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc மூலம் சரிபார்';
  }
}
