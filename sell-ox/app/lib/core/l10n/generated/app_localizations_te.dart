// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Telugu (`te`).
class AppLocalizationsTe extends AppLocalizations {
  AppLocalizationsTe([String locale = 'te']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'హైపర్‌లోకల్ మ్యాప్-ఫస్ట్ మార్కెట్‌ప్లేస్';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'అన్వేషించండి';

  @override
  String get navBrowse => 'బ్రౌజ్';

  @override
  String get navSell => 'అమ్మండి';

  @override
  String get navDeals => 'డీల్స్';

  @override
  String get navMe => 'నేను';

  @override
  String get modeAll => 'అన్ని వస్తువులు';

  @override
  String get modeRealEstate => 'రియల్ ఎస్టేట్';

  @override
  String get modeMotors => 'వాహనాలు';

  @override
  String get modeGadgets => 'మొబైల్స్ & గాడ్జెట్లు';

  @override
  String get modeAppliances => 'గృహోపకరణాలు';

  @override
  String get modeFurniture => 'ఫర్నిచర్ & ఇల్లు';

  @override
  String get modeFashion => 'ఫ్యాషన్ & లైఫ్‌స్టైల్';

  @override
  String get modeHobbies => 'హాబీలు, పుస్తకాలు & క్రీడలు';

  @override
  String get modePets => 'పెంపుడు జంతువులు & సామగ్రి';

  @override
  String get modeCommercial => 'వాణిజ్య & పారిశ్రామిక';

  @override
  String get modeFree => 'ఉచితం';

  @override
  String get actionRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get actionCancel => 'రద్దు';

  @override
  String get actionConfirm => 'నిర్ధారించండి';

  @override
  String get actionSave => 'సేవ్ చేయండి';

  @override
  String get actionApply => 'వర్తింపజేయండి';

  @override
  String get actionReset => 'రీసెట్';

  @override
  String get actionClose => 'మూసివేయండి';

  @override
  String get actionBack => 'వెనుకకు';

  @override
  String get actionNext => 'తరువాత';

  @override
  String get actionContinue => 'కొనసాగించండి';

  @override
  String get actionSearch => 'వెతకండి';

  @override
  String get actionFilter => 'ఫిల్టర్లు';

  @override
  String get actionSort => 'క్రమబద్ధీకరించండి';

  @override
  String get actionShare => 'షేర్ చేయండి';

  @override
  String get actionReport => 'రిపోర్ట్ చేయండి';

  @override
  String get actionApprove => 'ఆమోదించండి';

  @override
  String get actionReject => 'తిరస్కరించండి';

  @override
  String get actionListView => 'జాబితా వీక్షణ';

  @override
  String get actionMapView => 'మ్యాప్ వీక్షణ';

  @override
  String get searchPlaceholder =>
      '\'activa hyderabad\' లేదా \'ఇల్లు హైదరాబాద్\' అని వెతకండి';

  @override
  String get searchThisArea => 'ఈ ప్రాంతంలో వెతకండి';

  @override
  String get verdictGreatDeal => 'అద్భుతమైన డీల్';

  @override
  String get verdictFairPrice => 'సరైన ధర';

  @override
  String get verdictAboveMarket => 'మార్కెట్ కంటే ఎక్కువ';

  @override
  String get verdictOverpriced => 'చాలా ఎక్కువ ధర';

  @override
  String get verdictUnknown => 'అంచనా లేదు';

  @override
  String get badgePromoted => 'ప్రమోటెడ్';

  @override
  String get badgeVerified => 'ధృవీకరించబడింది';

  @override
  String get badgeTakenInApp => 'Sell-Ox లో తీసిన ఫోటో';

  @override
  String get badgeNegotiable => 'బేరం ఆడవచ్చు';

  @override
  String get priceFree => 'ఉచితం';

  @override
  String get pricePerMonthSuffix => '/నెల';

  @override
  String get pricePerCentSuffix => '/సెంట్';

  @override
  String get pricePerSqftSuffix => '/చ.అడుగు';

  @override
  String get pricePerAcreSuffix => '/ఎకరం';

  @override
  String distanceMeters(int meters) {
    return '$meters మీ';
  }

  @override
  String distanceKilometers(String km) {
    return '$km KM';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km KM పరిధి';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'సుమారు ప్రాంతం (~$meters మీ)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'వీక్షణలో $count లిస్టింగ్‌లు',
      one: 'వీక్షణలో 1 లిస్టింగ్',
      zero: 'వీక్షణలో లిస్టింగ్‌లు లేవు',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'ఇప్పుడే';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutesని క్రితం';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hoursగం క్రితం';
  }

  @override
  String timeDaysAgo(int days) {
    return '$daysరో క్రితం';
  }

  @override
  String get statusOfflineBanner =>
      'మీరు ఆఫ్‌లైన్‌లో ఉన్నారు. సేవ్ చేసిన లిస్టింగ్‌లు చూపబడుతున్నాయి.';

  @override
  String get errorGeneric => 'ఏదో తప్పు జరిగింది. దయచేసి మళ్లీ ప్రయత్నించండి.';

  @override
  String get errorNetwork =>
      'కనెక్ట్ చేయడం సాధ్యపడలేదు. మీ ఇంటర్నెట్ కనెక్షన్‌ను తనిఖీ చేయండి.';

  @override
  String get errorUnauthorized => 'కొనసాగడానికి దయచేసి సైన్ ఇన్ చేయండి.';

  @override
  String get errorNotFound => 'కోరిన వస్తువు కనుగొనబడలేదు.';

  @override
  String get errorRateLimited =>
      'చాలా ఎక్కువ అభ్యర్థనలు. దయచేసి కొంతసేపు వేచి ఉండండి.';

  @override
  String get splashContinueOffline => 'ఆఫ్‌లైన్‌లో కొనసాగండి';

  @override
  String get splashContinueAsGuest => 'అతిథిగా కొనసాగండి';

  @override
  String get splashTakingLonger =>
      'కనెక్ట్ కావడానికి సాధారణం కంటే ఎక్కువ సమయం పడుతోంది';

  @override
  String get forceUpdateTitle => 'అప్‌డేట్ అవసరం';

  @override
  String get forceUpdateBody =>
      'మార్కెట్‌ప్లేస్‌ను సురక్షితంగా ఉపయోగించడం కొనసాగించడానికి Sell-Ox కొత్త వెర్షన్ అవసరం.';

  @override
  String get forceUpdateButton => 'అప్‌డేట్ చేయండి';

  @override
  String get suspendedTitle => 'ఖాతా సస్పెండ్ చేయబడింది';

  @override
  String get suspendedBody =>
      'మీ ఖాతా తాత్కాలికంగా సస్పెండ్ చేయబడింది. ఇది పొరపాటు అని భావిస్తే మా ఫిర్యాదుల అధికారిని సంప్రదించండి.';

  @override
  String get suspendedContactGrievance => 'ఫిర్యాదుల అధికారిని సంప్రదించండి';

  @override
  String get suspendedBackToGuest => 'అతిథిగా బ్రౌజ్ చేయండి';

  @override
  String get onboardingSkip => 'దాటవేయి';

  @override
  String get onboardingLanguageTitle => 'మీ భాషను ఎంచుకోండి';

  @override
  String get onboardingLanguageSubtitle =>
      'సెట్టింగ్‌లలో దీనిని ఎప్పుడైనా మార్చుకోవచ్చు.';

  @override
  String get onboardingLocationTitle => 'మీ సమీపంలోని లిస్టింగ్‌లను కనుగొనండి';

  @override
  String get onboardingLocationSubtitle =>
      'మీ చుట్టూ 5–15 KM లోపల ఉన్న లిస్టింగ్‌లను చూపుతుంది. బ్యాక్‌గ్రౌండ్‌లో ట్రాక్ చేయబడదు.';

  @override
  String get onboardingAllowLocation => 'లొకేషన్ అనుమతించండి';

  @override
  String get onboardingUseDefaultArea => 'డిఫాల్ట్ నగరం (బెంగళూరు) ఉపయోగించండి';

  @override
  String get onboardingLocalitySearchHint =>
      'నగరం లేదా ప్రాంతాన్ని వెతకండి (ఉదా. బెంగళూరు, కొచ్చి)';

  @override
  String get onboardingLocationDenied =>
      'లొకేషన్ అనుమతి ఇవ్వబడలేదు. క్రింద మీ నగరాన్ని ఎంచుకోండి లేదా డిఫాల్ట్ ప్రాంతంతో కొనసాగండి.';

  @override
  String get onboardingLocationOpenSettings => 'యాప్ సెట్టింగ్‌లను తెరవండి';

  @override
  String get onboardingLocationOffline =>
      'ఆఫ్‌లైన్ — తక్షణ కేరళ ప్రాంతాలు చూపబడుతున్నాయి';

  @override
  String get onboardingLocationEmpty =>
      'సరిపోలే ప్రాంతం కనుగొనబడలేదు. \'బెంగళూరు\', \'ముంబై\' లేదా \'కొచ్చి\' ప్రయత్నించండి.';

  @override
  String get onboardingModesTitle => 'ఈరోజు మీరు ఏమి వెతుకుతున్నారు?';

  @override
  String get onboardingModesSubtitle =>
      'మీ హోమ్ స్క్రీన్‌ను వ్యక్తిగతీకరించడానికి ఒకటి లేదా అంతకంటే ఎక్కువ వర్గాలను ఎంచుకోండి.';

  @override
  String get onboardingAiTitle => 'మీ AI అసిస్టెంట్‌ను కనెక్ట్ చేయండి';

  @override
  String get onboardingAiSubtitle =>
      'MCP ద్వారా Claude, Gemini, ChatGPT లేదా Cursor నుండి లిస్టింగ్‌లను వెతకండి, ధరలను పోల్చండి మరియు అలర్ట్‌లు పొందండి.';

  @override
  String get onboardingSignInConnectAi => 'సైన్ ఇన్ చేసి AI కనెక్ట్ చేయండి';

  @override
  String get onboardingStartExploring => 'అన్వేషించడం ప్రారంభించండి';

  @override
  String get authSignInTitle => 'Sell-Ox కు సైన్ ఇన్ చేయండి';

  @override
  String get authSignInSubtitle =>
      'కొనసాగడానికి మీ ఫోన్ నంబర్ లేదా Google తో ధృవీకరించండి.';

  @override
  String get authReasonDeals =>
      'మీ నంబర్ షేర్ చేయకుండా సురక్షితంగా చాట్ చేయడానికి సైన్ ఇన్ చేయండి.';

  @override
  String get authReasonSell =>
      'లిస్టింగ్‌లను పోస్ట్ చేయడానికి మీ నంబర్‌ను ధృవీకరించండి.';

  @override
  String get authReasonDefault =>
      'వస్తువులను సేవ్ చేయడానికి, చాట్ చేయడానికి మరియు ఆఫర్‌లు చేయడానికి సైన్ ఇన్ చేయండి.';

  @override
  String get authMobileNumberLabel => 'మొబైల్ నంబర్';

  @override
  String get authMobileNumberHint => '10-అంకెల మొబైల్ నంబర్';

  @override
  String get authMobileNumberInvalid => 'సరైన మొబైల్ నంబర్‌ను నమోదు చేయండి.';

  @override
  String get authSendOtp => '6-అంకెల OTP పంపండి';

  @override
  String get authSendingOtp => 'కోడ్ పంపుతోంది...';

  @override
  String get authOr => 'లేదా';

  @override
  String get authContinueWithGoogle => 'Google తో కొనసాగండి';

  @override
  String get authGoogleUnavailable =>
      'ఈ బిల్డ్‌లో Google సైన్-ఇన్ కాన్ఫిగర్ చేయబడలేదు.';

  @override
  String get authDpdpNotice =>
      'కొనసాగడం ద్వారా, మీరు Sell-Ox నిబంధనలు & గోప్యతా విధానానికి (DPDP చట్టం అనుకూలం) అంగీకరిస్తున్నారు.';

  @override
  String get authOtpTitle => 'మీ నంబర్‌ను ధృవీకరించండి';

  @override
  String authOtpSentTo(String phone) {
    return '$phone కు పంపిన 6-అంకెల కోడ్‌ను నమోదు చేయండి';
  }

  @override
  String get authOtpVerifyButton => 'ధృవీకరించండి';

  @override
  String get authOtpVerifying => 'ధృవీకరిస్తోంది...';

  @override
  String authOtpResendIn(int seconds) {
    return '$secondsసె లో OTP మళ్లీ పంపండి';
  }

  @override
  String get authOtpResendButton => 'మళ్లీ OTP పంపండి';

  @override
  String authOtpExpiresIn(String time) {
    return 'కోడ్ $time లో గడువు ముగుస్తుంది';
  }

  @override
  String get authOtpExpired =>
      'OTP గడువు ముగిసింది. దయచేసి కొత్త కోడ్‌ను అభ్యర్థించండి.';

  @override
  String get authOtpInvalid => 'తప్పు కోడ్. దయచేసి మళ్లీ ప్రయత్నించండి.';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'తప్పు కోడ్. $remaining ప్రయత్నాలు మిగిలి ఉన్నాయి.';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'చాలా ఎక్కువ OTP ప్రయత్నాలు. $secondsసె తర్వాత మళ్లీ ప్రయత్నించండి లేదా Google ఉపయోగించండి.';
  }

  @override
  String get authUseGoogleInstead => 'బదులుగా Google సైన్-ఇన్ ఉపయోగించండి';

  @override
  String get authNoInternet =>
      'ఇంటర్నెట్ కనెక్షన్ లేదు. సైన్ ఇన్ చేయడానికి కనెక్ట్ అవ్వండి.';

  @override
  String get placeholderComingSoon => 'ఈ దశలో త్వరలో రాబోతోంది.';

  @override
  String get navExploreSemantic => 'అన్వేషణ మ్యాప్ ట్యాబ్';

  @override
  String get navBrowseSemantic => 'బ్రౌజ్ జాబితా ట్యాబ్';

  @override
  String get navSellSemantic => 'లిస్టింగ్ సృష్టించండి (అమ్మండి)';

  @override
  String get navDealsSemantic => 'డీల్స్ ట్యాబ్';

  @override
  String get navMeSemantic => 'నేను ప్రొఫైల్ ట్యాబ్';

  @override
  String get actionEdit => 'సవరించండి';

  @override
  String get actionDelete => 'తొలగించండి';

  @override
  String get actionViewAll => 'అన్నీ చూడండి';

  @override
  String get actionChat => 'చాట్';

  @override
  String get actionMakeOffer => 'ఆఫర్ చేయండి';

  @override
  String get actionClear => 'క్లియర్';

  @override
  String get actionDone => 'పూర్తయింది';

  @override
  String get actionCopy => 'కాపీ';

  @override
  String get actionCopied => 'కాపీ చేయబడింది';

  @override
  String get actionSignIn => 'సైన్ ఇన్';

  @override
  String get actionSignOut => 'సైన్ అవుట్';

  @override
  String get statusLoading => 'లోడ్ అవుతోంది...';

  @override
  String get statusEmpty => 'ఇంకా ఏమీ లేదు';

  @override
  String get statusOfflineShort => 'ఆఫ్‌లైన్';

  @override
  String get statusDraft => 'డ్రాఫ్ట్';

  @override
  String get statusSold => 'అమ్ముడైంది';

  @override
  String get statusReserved => 'రిజర్వ్ చేయబడింది';

  @override
  String get statusExpired => 'గడువు ముగిసింది';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count చదవని సందేశాలు',
      one: '1 చదవని సందేశం',
      zero: 'చదవని సందేశాలు లేవు',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count పెండింగ్ ఆమోదాలు',
      one: '1 పెండింగ్ ఆమోదం',
      zero: 'పెండింగ్ ఆమోదాలు లేవు',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count ఫోటోలు',
      one: '1 ఫోటో',
      zero: 'ఫోటోలు లేవు',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI చర్య ఆమోదాలు';

  @override
  String get agentActionsSubtitle =>
      'మీ కనెక్ట్ అయిన AI అసిస్టెంట్ అభ్యర్థించిన చర్యలను సమీక్షించి ఆమోదించండి.';

  @override
  String get assistantTitle => 'Sell-Ox అసిస్టెంట్';

  @override
  String get assistantSubtitle =>
      'లిస్టింగ్‌లను కనుగొనడానికి, ధరలను పోల్చడానికి లేదా అలర్ట్‌లు సెట్ చేయడానికి ఇంగ్లీష్ లేదా మలయాళంలో అడగండి.';

  @override
  String get searchImageTitle => 'విజువల్ శోధన';

  @override
  String get searchImageSubtitle =>
      'సమీపంలో ఇలాంటి లిస్టింగ్‌లను కనుగొనడానికి ఫోటో తీయండి లేదా ఎంచుకోండి.';

  @override
  String get sellVerifyPhonePrompt =>
      'లిస్టింగ్ పోస్ట్ చేసే ముందు మీ ఫోన్ నంబర్‌ను ధృవీకరించండి.';

  @override
  String get offerTitle => 'ఆఫర్‌లు';

  @override
  String get offerSendTitle => 'ఆఫర్ చేయండి';

  @override
  String get offerCounterTitle => 'ప్రతి-ఆఫర్';

  @override
  String get offerAmountLabel => 'ఆఫర్ మొత్తం (₹)';

  @override
  String get offerAmountHint => 'మీ ఆఫర్ ధరను నమోదు చేయండి';

  @override
  String get offerAmountInvalid => 'సరైన ఆఫర్ మొత్తాన్ని నమోదు చేయండి.';

  @override
  String get offerMessageHint => 'అమ్మకందారు కోసం ఐచ్ఛిక గమనిక';

  @override
  String get offerSubmitButton => 'ఆఫర్ పంపండి';

  @override
  String get offerCounterButton => 'ప్రతి-ఆఫర్';

  @override
  String get offerAcceptButton => 'ఆఫర్ ఆమోదం';

  @override
  String get offerRejectButton => 'తిరస్కరించండి';

  @override
  String get offerWithdrawButton => 'ఉపసంహరించండి';

  @override
  String get offerStatusPending => 'పెండింగ్‌లో';

  @override
  String get offerStatusAccepted => 'ఆమోదించబడింది';

  @override
  String get offerStatusRejected => 'తిరస్కరించబడింది';

  @override
  String get offerStatusCountered => 'ప్రతి-ఆఫర్ చేయబడింది';

  @override
  String get offerStatusWithdrawn => 'ఉపసంహరించబడింది';

  @override
  String get offerStatusExpired => 'గడువు ముగిసింది';

  @override
  String offerExpiresIn(String time) {
    return 'ఆఫర్ $time లో గడువు ముగుస్తుంది';
  }

  @override
  String get offerSentConfirmation => 'అమ్మకందారుకు ఆఫర్ పంపబడింది.';

  @override
  String get offerAcceptedConfirmation =>
      'ఆఫర్ ఆమోదించబడింది. చాట్‌లో సురక్షితంగా పికప్ సమన్వయం చేసుకోండి.';

  @override
  String get offerEmptyState => 'ఇంకా ఆఫర్‌లు లేవు.';

  @override
  String get fairPriceTitle => 'సరైన ధర అంచనా';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'సాధారణ శ్రేణి: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'మార్కెట్ మధ్యస్థం: $median';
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
      other: '$count పోల్చదగిన లిస్టింగ్‌ల ఆధారంగా',
      one: '1 పోల్చదగిన లిస్టింగ్ ఆధారంగా',
      zero: 'పోల్చదగిన లిస్టింగ్‌లు లేవు',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'నమ్మదగిన అంచనా కోసం సమీపంలో తగినంత డేటా లేదు.';

  @override
  String get fairPriceDisclaimer =>
      'అంచనాలు సమీపంలోని ఇటీవలి ఇలాంటి లిస్టింగ్‌లపై ఆధారపడి ఉంటాయి మరియు స్థితిని బట్టి మారవచ్చు.';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'మార్కెట్ మధ్యస్థం కంటే $percent% తక్కువ';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'మార్కెట్ మధ్యస్థం కంటే $percent% ఎక్కువ';
  }

  @override
  String get assistantInputHint => 'ఇంగ్లీష్ లేదా మలయాళంలో ఏదైనా అడగండి...';

  @override
  String get assistantSendSemantic => 'అసిస్టెంట్‌కు సందేశం పంపండి';

  @override
  String get assistantThinking => 'ఆలోచిస్తోంది...';

  @override
  String get assistantClearChat => 'చాట్ క్లియర్ చేయండి';

  @override
  String get assistantError =>
      'అసిస్టెంట్ ప్రస్తుతం స్పందించలేకపోయాడు. దయచేసి మళ్లీ ప్రయత్నించండి.';

  @override
  String get assistantWelcome =>
      'నమస్కారం! నేను సమీపంలోని లిస్టింగ్‌లను వెతకగలను, సరైన ధరలను తనిఖీ చేయగలను లేదా అలర్ట్‌లు సెట్ చేయగలను.';

  @override
  String get assistantSuggestionNearby => 'సమీపంలో స్కూటర్లను కనుగొనండి';

  @override
  String get assistantSuggestionFairPrice => 'ఈ ధర సరైనదేనా?';

  @override
  String get assistantSuggestionAlert => 'ధర తగ్గినప్పుడు అలర్ట్ చేయండి';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count సరిపోలే లిస్టింగ్‌లు కనుగొనబడ్డాయి',
      one: '1 సరిపోలే లిస్టింగ్ కనుగొనబడింది',
      zero: 'సరిపోలే లిస్టింగ్‌లు కనుగొనబడలేదు',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'ఆమోదం కోసం వేచి ఉంది';

  @override
  String get agentActionStatusApproved => 'ఆమోదించబడింది';

  @override
  String get agentActionStatusRejected => 'తిరస్కరించబడింది';

  @override
  String get agentActionStatusExpired => 'గడువు ముగిసింది';

  @override
  String get agentActionStatusExecuted => 'పూర్తయింది';

  @override
  String get agentActionConfirmApprove => 'ఈ AI చర్యను ఆమోదించాలా?';

  @override
  String get agentActionConfirmReject => 'ఈ AI చర్యను తిరస్కరించాలా?';

  @override
  String get agentActionEmpty => 'మీ ఆమోదం కోసం వేచి ఉన్న AI చర్యలు ఏవీ లేవు.';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName ద్వారా అభ్యర్థించబడింది';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time లో గడువు ముగుస్తుంది';
  }

  @override
  String get agentActionHitlNotice =>
      'కనెక్ట్ అయిన AI అసిస్టెంట్‌ల నుండి రైట్ చర్యలకు ఎల్లప్పుడూ మీ మాన్యువల్ ఆమోదం అవసరం.';

  @override
  String get boostTitle => 'లిస్టింగ్‌ను బూస్ట్ చేయండి';

  @override
  String get boostSubtitle =>
      'ప్రమోటెడ్ ప్లేస్‌మెంట్‌తో సమీపంలోని మరింత మంది కొనుగోలుదారులను చేరుకోండి.';

  @override
  String get boostPlan3Days => '3-రోజుల బూస్ట్';

  @override
  String get boostPlan7Days => '7-రోజుల బూస్ట్';

  @override
  String get boostPlanTop7Days => 'టాప్ స్లాట్ (7 రోజులు)';

  @override
  String get boostCheckoutCta => 'చెల్లింపుకు వెళ్లండి';

  @override
  String get boostActiveLabel => 'బూస్ట్ యాక్టివ్';

  @override
  String boostExpiresOn(String date) {
    return 'బూస్ట్ $date న ముగుస్తుంది';
  }

  @override
  String get boostFairnessCapNote =>
      'సమానత్వ పరిమితి: పేజీకి గరిష్టంగా 2 ప్రమోటెడ్ లిస్టింగ్‌లు.';

  @override
  String get nudgePriceDropTitle => 'సూచించిన ధర తగ్గింపు';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'సమీపంలోని మరింత మంది కొనుగోలుదారులను ఆకర్షించడానికి మీ ధరను $suggestedPrice కు తగ్గించండి.';
  }

  @override
  String get nudgePriceDropApply => 'ధరను వర్తింపజేయండి';

  @override
  String get nudgePriceDropDismiss => 'తీసివేయండి';

  @override
  String get scamShieldTitle => 'స్కామ్ షీల్డ్ హెచ్చరిక';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox లో సురక్షితంగా ఉండండి. వస్తువును చూసే ముందు ఎప్పుడూ అడ్వాన్స్ చెల్లించకండి లేదా OTPలు షేర్ చేయకండి.';

  @override
  String get scamShieldOffPlatformPayment =>
      'యాప్ వెలుపల లేదా అనుమానాస్పద లింకుల ద్వారా చెల్లించమనే అభ్యర్థనల పట్ల జాగ్రత్తగా ఉండండి.';

  @override
  String get scamShieldOtpWarning =>
      'మీ OTP, UPI PIN లేదా బ్యాంక్ వివరాలను ఎవరితోనూ షేర్ చేయకండి.';

  @override
  String get scamShieldAdvanceWarning =>
      'ధృవీకరించని వస్తువులకు అడ్వాన్స్ డిపాజిట్లు లేదా కొరియర్ ఫీజులు పంపకండి.';

  @override
  String get scamShieldReportButton => 'రిపోర్ట్ చేయండి';

  @override
  String get scamShieldSafetyTipsButton => 'భద్రతా చిట్కాలు';

  @override
  String get scamShieldDismissButton => 'అర్థమైంది';

  @override
  String get quietHoursTitle => 'నిశ్శబ్ద సమయాలు';

  @override
  String get quietHoursSubtitle =>
      'మీరు విశ్రాంతి తీసుకునే సమయంలో అత్యవసరం కాని నోటిఫికేషన్‌లను మ్యూట్ చేయండి.';

  @override
  String get quietHoursToggleLabel => 'నిశ్శబ్ద సమయాలను ప్రారంభించండి';

  @override
  String get quietHoursStartLabel => 'ప్రారంభ సమయం';

  @override
  String get quietHoursEndLabel => 'ముగింపు సమయం';

  @override
  String quietHoursActiveHint(String time) {
    return '$time వరకు నోటిఫికేషన్‌లు మ్యూట్ చేయబడ్డాయి';
  }

  @override
  String get quietHoursSaved => 'నిశ్శబ్ద సమయాలు అప్‌డేట్ చేయబడ్డాయి.';

  @override
  String get lowDataModeTitle => 'లో-డేటా మోడ్';

  @override
  String get lowDataModeSubtitle =>
      'నెమ్మదైన కనెక్షన్లలో మొబైల్ డేటా వినియోగాన్ని తగ్గించండి.';

  @override
  String get lowDataModeToggleLabel => 'లో-డేటా మోడ్‌ను ప్రారంభించండి';

  @override
  String get lowDataModeDescription =>
      'తక్కువ రిజల్యూషన్ ఫోటోలను లోడ్ చేస్తుంది, వీడియో ఆటోప్లేను నిలిపివేస్తుంది మరియు మ్యాప్ టైల్స్‌ను ఎక్కువసేపు క్యాష్ చేస్తుంది.';

  @override
  String get oauthClientsTitle => 'కనెక్ట్ అయిన AI అసిస్టెంట్‌లు';

  @override
  String get oauthClientsSubtitle =>
      'మీ Sell-Ox ఖాతాకు కనెక్ట్ అయిన బాహ్య యాప్‌లను నిర్వహించండి.';

  @override
  String get oauthClientsEmpty => 'ఇంకా AI అసిస్టెంట్‌లు కనెక్ట్ చేయబడలేదు.';

  @override
  String get oauthClientDisconnect => 'డిస్‌కనెక్ట్ చేయండి';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName ను డిస్‌కనెక్ట్ చేయాలా? అది తక్షణమే మీ ఖాతా యాక్సెస్ కోల్పోతుంది.';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'చివరిగా ఉపయోగించినది $time';
  }

  @override
  String get oauthScopeWriteBadge => 'రైట్ యాక్సెస్';

  @override
  String get oauthScopeListingsWrite => 'లిస్టింగ్‌లను డ్రాఫ్ట్ & సవరించండి';

  @override
  String get oauthScopeOffersWrite => 'ఆఫర్‌లను సిద్ధం చేయండి';

  @override
  String get oauthScopeAlertsWrite => 'అలర్ట్‌లను నిర్వహించండి';

  @override
  String get videoTitle => 'చిన్న వీడియో';

  @override
  String get videoAddButton => 'వీడియో జోడించు';

  @override
  String get videoRecordButton => 'వీడియో రికార్డ్';

  @override
  String get videoPickButton => 'గ్యాలరీ నుండి';

  @override
  String videoDurationLimitHint(int seconds) {
    return '$secondsసె వరకు చిన్న వీడియో';
  }

  @override
  String get videoUploading => 'వీడియో అప్‌లోడ్ అవుతోంది...';

  @override
  String get videoProcessing => 'వీడియో ప్రాసెస్ అవుతోంది...';

  @override
  String get videoReady => 'వీడియో సిద్ధంగా ఉంది';

  @override
  String get videoRemoveButton => 'వీడియో తీసివేయి';

  @override
  String get videoPlaySemantic => 'వీడియో ప్లే చేయండి';

  @override
  String get videoPauseSemantic => 'వీడియో పాజ్ చేయండి';

  @override
  String get videoMuteSemantic => 'వీడియో మ్యూట్ చేయండి';

  @override
  String get videoUnmuteSemantic => 'వీడియో అన్‌మ్యూట్ చేయండి';

  @override
  String videoErrorTooLong(int seconds) {
    return 'వీడియో $seconds సెకన్లు లేదా అంతకంటే తక్కువగా ఉండాలి.';
  }

  @override
  String get videoErrorUploadFailed =>
      'వీడియో అప్‌లోడ్ విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.';

  @override
  String get languagePickerTitle => 'భాషను ఎంచుకోండి';

  @override
  String get languageSearchHint => 'భాషను వెతకండి';

  @override
  String get languageBetaBadge => 'బీటా';

  @override
  String get languageListingNote =>
      'లిస్టింగ్‌లు ఆంగ్లంలో వ్రాయబడతాయి. వర్గాలు మరియు లేబుల్‌లు మీ భాషలో కనిపిస్తాయి.';

  @override
  String get languageComingSoonHeader => 'త్వరలో రాబోతోంది';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language త్వరలో రాబోతోంది — ప్రస్తుతానికి $fallback చూపబడుతోంది.';
  }

  @override
  String get agentActionsAppBarTitle => 'ఏజెంట్ చర్యల ఇన్‌బాక్స్';

  @override
  String get agentActionsAll => 'అన్నీ';

  @override
  String get agentActionsPending => 'పెండింగ్‌లో';

  @override
  String get agentActionsApproved => 'ఆమోదించబడింది';

  @override
  String get agentActionsRejected => 'తిరస్కరించబడింది';

  @override
  String get agentActionsExpired => 'గడువు ముగిసింది';

  @override
  String get agentActionsEmptyState =>
      'ప్రస్తుతం ఆమోదం కోసం ఏజెంట్ చర్యలు లేవు.';

  @override
  String get agentActionsApprove => 'ఆమోదించండి';

  @override
  String get agentActionsEditAndApprove => 'సవరించి ఆమోదించండి';

  @override
  String get agentActionsReject => 'తిరస్కరించండి';

  @override
  String get agentActionsCancel => 'రద్దు';

  @override
  String get agentActionsRefresh => 'రిఫ్రెష్';

  @override
  String get agentActionsDismiss => 'తీసివేయండి';

  @override
  String get agentActionsStaleBannerTitle =>
      'చర్య స్థితి మారింది (409 వైరుధ్యం)';

  @override
  String get agentActionsEditDialogTitle =>
      'ఆమోదించే ముందు సమీక్షించి సవరించండి';

  @override
  String get agentActionsProposedChanges => 'ప్రతిపాదిత మార్పులు';

  @override
  String get agentActionsInvalidAmount => 'సరైన ₹ మొత్తాన్ని నమోదు చేయండి';

  @override
  String get agentActionsBefore => 'ముందు';

  @override
  String get agentActionsAfter => 'తరువాత';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count పెండింగ్‌లో';
  }

  @override
  String get agentActionsCountdownExpired => 'గడువు ముగిసింది';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hoursగం $minutesని మిగిలి ఉంది';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutesని $secondsసె మిగిలి ఉంది';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$secondsసె మిగిలి ఉంది';
  }

  @override
  String get aiConnectAppBarTitle => 'మీ AI ని కనెక్ట్ చేయండి (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT లేదా Cursor లో Sell-Ox ను ఉపయోగించండి';

  @override
  String get aiConnectHeroSubhead =>
      'టెక్నోపార్క్ సమీపంలోని ప్లాట్ల గురించి మీ AI ని అడగండి, బైక్‌లను పోల్చండి లేదా సరైన ధరలను తక్షణమే తనిఖీ చేయండి.';

  @override
  String get aiConnectTryAskingTitle => 'మీ AI ని అడిగి చూడండి';

  @override
  String get aiConnectCopiedToast => 'క్లిప్‌బోర్డ్‌కు కాపీ చేయబడింది';

  @override
  String get aiConnectServerOnline => 'సర్వర్ ఆన్‌లైన్‌లో ఉంది';

  @override
  String get aiConnectServerOffline => 'సర్వర్ ఆఫ్‌లైన్‌లో ఉంది';

  @override
  String get aiConnectCopyUrl => 'URL కాపీ చేయండి';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'ఈరోజు $used / $limit కాల్స్ ($tier)';
  }

  @override
  String get aiConnectResetsAtIst =>
      'ప్రతిరోజూ ఉదయం 05:30 AM IST కు రీసెట్ అవుతుంది';

  @override
  String get aiConnectShowOnceTitle =>
      'ఈ టోకెన్‌ను ఇప్పుడే కాపీ చేయండి — ఇది మళ్లీ చూపబడదు';

  @override
  String get aiConnectShowOnceBody =>
      'మీ భద్రత కోసం, Sell-Ox కేవలం వన్-వే SHA-256 హ్యాష్‌ను మాత్రమే నిల్వ చేస్తుంది.';

  @override
  String get aiConnectCopyToken => 'టోకెన్ కాపీ చేయండి';

  @override
  String get aiConnectDismiss => 'తీసివేయండి';

  @override
  String get aiConnectConfigSnippetsTitle =>
      '1-ట్యాప్ క్లయింట్ కాన్ఫిగ్ స్నిప్పెట్‌లు';

  @override
  String get aiConnectCopyConfig => 'కాన్ఫిగ్ కాపీ చేయండి';

  @override
  String get aiConnectPatSectionTitle => 'వ్యక్తిగత యాక్సెస్ టోకెన్‌లు (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT సృష్టించండి';

  @override
  String get aiConnectNoTokensYet =>
      'ఇంకా టోకెన్‌లు లేవు. మీ AI క్లయింట్‌ను కనెక్ట్ చేయడానికి రీడ్-ఓన్లీ PAT ను సృష్టించండి.';

  @override
  String get aiConnectRevoke => 'రద్దు చేయండి';

  @override
  String get aiConnectRevokeAllTitle => 'అన్ని AI యాక్సెస్‌లను రద్దు చేయండి';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'ప్రతి AI క్లయింట్‌లోని అన్ని యాక్టివ్ PAT టోకెన్‌లను తక్షణమే చెల్లనివిగా చేయండి.';

  @override
  String get aiConnectRevokeAllConfirmTitle =>
      'అన్ని AI టోకెన్‌లను రద్దు చేయాలా?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'కనెక్ట్ అయిన ప్రతి AI క్లయింట్ తక్షణమే యాక్సెస్ కోల్పోతుంది (401 UNAUTHORIZED).';

  @override
  String get aiConnectCancel => 'రద్దు';

  @override
  String get aiConnectConfirm => 'నిర్ధారించండి';

  @override
  String get aiConnectAuditTitle => 'MCP ఆడిట్ లాగ్';

  @override
  String get aiConnectAuditEmpty =>
      'ఇంకా AI టూల్ కార్యాచరణ లేదు — పైన ఉన్న కాన్ఫిగ్‌ను కాపీ చేసి Sell-Ox గురించి మీ AI ని అడగండి!';

  @override
  String get aiConnectLoadMore => 'మరిన్ని లోడ్ చేయండి';

  @override
  String get aiConnectCreatePatTitle => 'వ్యక్తిగత యాక్సెస్ టోకెన్ సృష్టించండి';

  @override
  String get aiConnectTokenLabel => 'టోకెన్ లేబుల్';

  @override
  String get aiConnectTokenLabelHint => 'ఉదా. Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'స్కోప్‌లు (ఫేజ్ 1 రీడ్-ఓన్లీ)';

  @override
  String get aiConnectPhase2Badge => 'ఫేజ్ 2';

  @override
  String get aiConnectExpiryLabel => 'గడువు';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days రోజులు';
  }

  @override
  String get aiConnectAllTools => 'అన్నీ';

  @override
  String get aiConnectNeverUsed => 'ఎప్పుడూ ఉపయోగించలేదు';

  @override
  String get aiConnectRefresh => 'రిఫ్రెష్';

  @override
  String get aiConnectConnectedOauthTitle =>
      'కనెక్ట్ అయిన OAuth 2.1 క్లయింట్‌లు';

  @override
  String get aiConnectScopeListingsReadLabel => 'లిస్టింగ్‌లను చదవండి';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'పబ్లిక్ లిస్టింగ్‌లను వెతకండి, బ్రౌజ్ చేయండి, పోల్చండి మరియు పరిశీలించండి.';

  @override
  String get aiConnectScopeMarketReadLabel => 'మార్కెట్ గణాంకాలు చదవండి';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'సరైన ధర శ్రేణులు, ప్రాంతీయ మధ్యస్థ ధరలు మరియు ధర ట్రెండ్‌లు.';

  @override
  String get aiConnectScopeAccountReadLabel => 'నా ఖాతాను చదవండి';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'మీ సేవ్ చేసిన వస్తువులు, అలర్ట్‌లు మరియు లిస్టింగ్ సారాంశాలను చూడండి.';

  @override
  String get aiConnectScopeListingsWriteLabel => 'లిస్టింగ్‌లను రాయండి';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'లిస్టింగ్‌లను డ్రాఫ్ట్ చేయండి, అప్‌డేట్ చేయండి, ప్రచురించండి లేదా అమ్ముడైనట్లు గుర్తించండి (HITL ఆమోదం).';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'అలర్ట్‌లను నిర్వహించండి';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'సేవ్ చేసిన శోధనలు మరియు వాచ్‌లిస్ట్ అంశాలను సృష్టించండి లేదా పాజ్ చేయండి.';

  @override
  String get aiConnectScopeOffersWriteLabel => 'ఆఫర్‌లను పంపండి';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'మీ స్పష్టమైన ఆమోదం తరువాత ఆఫర్‌లను ప్రతిపాదించండి.';

  @override
  String get aiConnectStarterPlotsTitle => 'ఉత్తమ విలువ గల ప్లాట్లు';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'టెక్నోపార్క్ కజకూట్టం నుండి 5 KM లోపల ₹60 లక్షల లోపు ఉత్తమ నివాస ప్లాట్లను కనుగొని, ప్రతి cent ధరను పోల్చండి.';

  @override
  String get aiConnectStarterScooterTitle => 'స్కూటర్ ధర తనిఖీ';

  @override
  String get aiConnectStarterScooterPrompt =>
      'తిరువనంతపురంలో ₹55,000 లోపు Honda Activa లిస్టింగ్‌లను పోల్చి, అద్భుతమైన డీల్స్‌ను చూపించండి.';

  @override
  String get aiConnectStarterLaptopTitle => 'సమీపంలో ల్యాప్‌టాప్ డీల్స్';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'పట్టం లేదా కౌడియార్ సమీపంలో ₹45,000 లోపు 16 GB RAM ఉన్న ధృవీకరించిన ల్యాప్‌టాప్‌లను జాబితా చేయండి.';

  @override
  String get aiConnectOauthEmpty =>
      'ఇంకా కనెక్ట్ అయిన OAuth 2.1 క్లయింట్‌లు లేవు.';

  @override
  String get aiConnectOauthDisconnect => 'డిస్‌కనెక్ట్ చేయండి';

  @override
  String get aiConnectOauthWriteNotice =>
      'రైట్ స్కోప్‌లకు మీ స్పష్టమైన HITL ఆమోదం అవసరం.';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'ఎల్లప్పుడూ అడగండి (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'ప్రతి రైట్ టూల్ కాల్ మీ సమీక్ష కోసం పెండింగ్ HITL ప్రతిపాదనను సృష్టిస్తుంది.';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'తక్కువ రిస్క్ చర్యలను అనుమతించండి (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING & ASK_QUESTION లను ఆటో-ఆమోదిస్తుంది; పెద్ద మార్పులకు ఆమోదం అవసరం.';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'రైట్ చర్యలను ఎప్పుడూ అనుమతించవద్దు (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'ఈ MCP క్లయింట్ నుండి అన్ని రైట్/మార్పు టూల్ కాల్స్‌ను బ్లాక్ చేస్తుంది (రీడ్-ఓన్లీ యాక్సెస్).';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName కోసం MCP ఆమోద విధానం';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP ఆమోద విధానం';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'హెచ్చరిక (NEVER_ALLOW): $clientName నుండి వచ్చే అన్ని రైట్ టూల్ కాల్స్ HITL ప్రతిపాదనలు లేకుండానే తక్షణమే తిరస్కరించబడతాయి.';
  }

  @override
  String get alertsTitle => 'సేవ్ చేసిన శోధనలు & అలర్ట్‌లు';

  @override
  String get alertsSettingsTooltip => 'అలర్ట్ ప్రాధాన్యతలు';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit అలర్ట్‌లలో $used ఉపయోగించబడింది';
  }

  @override
  String get alertsQuotaReached =>
      'అలర్ట్ పరిమితి చేరుకుంది — ఉపయోగించని శోధనను తొలగించండి లేదా అప్‌గ్రేడ్ చేయండి';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius KM పరిధి';
  }

  @override
  String get alertsPolygonBadge => 'గీసిన ప్రాంతం';

  @override
  String alertsNewMatches(int count) {
    return '$count కొత్తవి';
  }

  @override
  String get alertsPausedLabel => 'పాజ్ చేయబడింది';

  @override
  String get alertsFrequencyInstant => 'తక్షణమే';

  @override
  String get alertsFrequencyDaily => 'రోజువారీ';

  @override
  String get alertsFrequencyWeekly => 'వారానికి';

  @override
  String get alertsFrequencyOff => 'ఆఫ్';

  @override
  String get alertsFrequencyUnknown => 'తెలియదు';

  @override
  String get alertsFrequencyInstantDesc =>
      'సరిపోలేవి కనిపించిన వెంటనే తెలియజేయండి.';

  @override
  String get alertsFrequencyDailyDesc => 'రోజుకు ఒక సారాంశం.';

  @override
  String get alertsFrequencyWeeklyDesc => 'వారానికి ఒక సారాంశం.';

  @override
  String get alertsFrequencyOffDesc =>
      'పాజ్ చేయబడింది — నోటిఫికేషన్‌లు పంపబడవు.';

  @override
  String get alertsViewMatches => 'సరిపోలినవి చూడండి';

  @override
  String get alertsShowOnMap => 'మ్యాప్';

  @override
  String get alertsRename => 'పేరు మార్చండి';

  @override
  String get alertsRenameTitle => 'అలర్ట్ పేరు మార్చండి';

  @override
  String get alertsNameFieldLabel => 'అలర్ట్ పేరు';

  @override
  String get alertsDelete => 'తొలగించండి';

  @override
  String get alertsDeleteTitle => 'సేవ్ చేసిన శోధనను తొలగించాలా?';

  @override
  String get alertsDeleteMessage =>
      'ఈ శోధన కోసం మీకు అలర్ట్‌లు రావడం ఆగిపోతుంది.';

  @override
  String get alertsSave => 'సేవ్ చేయండి';

  @override
  String get alertsCancel => 'రద్దు';

  @override
  String get alertsEmptyTitle => 'సేవ్ చేసిన శోధన అలర్ట్‌లు లేవు';

  @override
  String get alertsEmptySubtitle =>
      'అన్వేషించండి లేదా బ్రౌజ్‌లో ఫిల్టర్ చేసి, తక్షణ అలర్ట్‌ల కోసం శోధనను సేవ్ చేయండి నొక్కండి.';

  @override
  String get alertsExploreMap => 'మ్యాప్ అన్వేషించండి';

  @override
  String get alertsLoadError => 'సేవ్ చేసిన శోధనలను లోడ్ చేయలేకపోయాము';

  @override
  String get alertsUpdateError => 'అలర్ట్‌ను అప్‌డేట్ చేయలేకపోయాము';

  @override
  String get alertsRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'బహుభుజి ప్రాంతం ప్రివ్యూ ($count బిందువులు)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'ప్రాంతం ప్రివ్యూ';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI అసిస్టెంట్';

  @override
  String get assistantComposerHint =>
      'లిస్టింగ్‌లు, సరైన ధరలు లేదా ఆఫర్‌ల గురించి అడగండి...';

  @override
  String get assistantSend => 'పంపండి';

  @override
  String get assistantStop => 'ఆపండి';

  @override
  String get assistantAskAiTitle => 'AI ని అడగండి';

  @override
  String get assistantAskAiSubtitle =>
      'మీ యాక్టివ్ మోడ్, లొకేషన్ మరియు భాషను గుర్తిస్తుంది.';

  @override
  String get assistantListingContextPrefix => 'లిస్టింగ్:';

  @override
  String get assistantClearScope => 'క్లియర్';

  @override
  String get assistantApprovalRequired => 'ఆమోదం అవసరం';

  @override
  String get assistantApprove => 'ఆమోదించండి';

  @override
  String get assistantReject => 'తిరస్కరించండి';

  @override
  String get assistantApproved => 'ఆమోదించబడింది';

  @override
  String get assistantRejected => 'తిరస్కరించబడింది';

  @override
  String get assistantToolRunning => 'నడుస్తోంది...';

  @override
  String get assistantToolDone => 'పూర్తయింది';

  @override
  String get assistantToolFailed => 'విఫలమైంది';

  @override
  String get assistantViewListing => 'చూడండి';

  @override
  String get assistantRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get assistantStreaming => 'ఆలోచిస్తోంది...';

  @override
  String get assistantSendOfferLabel => 'ఆఫర్ పంపండి';

  @override
  String get assistantAskSellerLabel => 'అమ్మకందారుని ప్రశ్న అడగండి';

  @override
  String get assistantDefaultFairDealsLabel => 'సమీపంలో మంచి డీల్స్';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'ఇప్పుడు నా సమీపంలో అద్భుతమైన డీల్ లిస్టింగ్‌లను చూపించండి.';

  @override
  String get assistantDefaultCompareLabel => 'ఉత్తమ ఎంపికలను పోల్చండి';

  @override
  String get assistantDefaultComparePrompt =>
      'ఈ మోడ్‌లో ధర మరియు విలువ ఆధారంగా మొదటి 3 లిస్టింగ్‌లను పోల్చండి.';

  @override
  String get assistantDefaultDraftOfferLabel => 'ఆఫర్ డ్రాఫ్ట్ చేయండి';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'నాకు నచ్చిన లిస్టింగ్ కోసం సరైన ఆఫర్ సిద్ధం చేయడంలో సహాయం చేయండి.';

  @override
  String get browseFilters => 'ఫిల్టర్లు';

  @override
  String get browseSort => 'క్రమం';

  @override
  String get browseMapView => 'మ్యాప్';

  @override
  String get browseResetAll => 'అన్నీ రీసెట్';

  @override
  String get browseAllCategories => 'అన్నీ';

  @override
  String get browseGridTooltip => 'గ్రిడ్ వీక్షణ';

  @override
  String get browseListTooltip => 'జాబితా వీక్షణ';

  @override
  String get browseEmptyTitle => 'ఈ ఫిల్టర్లకు ఫలితాలు లేవు';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'ప్రస్తుతం $radiusKm KM పరిధిలో లిస్టింగ్‌లు ఏవీ కనుగొనబడలేదు.';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'ప్రస్తుతం $areaLabel లో లిస్టింగ్‌లు ఏవీ కనుగొనబడలేదు.';
  }

  @override
  String get browseAllIndiaLabel => 'మొత్తం భారతదేశం';

  @override
  String get browseWidenRadius => 'ప్రాంతాన్ని విస్తరించండి';

  @override
  String get browseClearFilters => 'ఫిల్టర్లు క్లియర్';

  @override
  String get browseRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get browseRetryLoadMore =>
      'మరిన్ని లోడ్ చేయడానికి మళ్లీ ప్రయత్నించండి';

  @override
  String get browseEndOfFeed => 'సరిపోలే అన్ని లిస్టింగ్‌లను మీరు చూసారు';

  @override
  String get browseOfflineBanner =>
      'ఆఫ్‌లైన్ — సేవ్ చేసిన లిస్టింగ్‌లు చూపబడుతున్నాయి';

  @override
  String get browseErrorLoading => 'ప్రస్తుతం లిస్టింగ్‌లను లోడ్ చేయలేకపోయాము';

  @override
  String get browseSelectCategoryHint =>
      'మరిన్ని ఫిల్టర్ల కోసం ఉప-వర్గాన్ని ఎంచుకోండి';

  @override
  String browseResultsCount(int count) {
    return '$count ఫలితాలు';
  }

  @override
  String get browseSortNewest => 'కొత్తవి';

  @override
  String get browseSortNearest => 'సమీపంలో';

  @override
  String get browseSortPriceAsc => 'ధర: తక్కువ నుండి ఎక్కువ';

  @override
  String get browseSortPriceDesc => 'ధర: ఎక్కువ నుండి తక్కువ';

  @override
  String get browseSortRelevance => 'సందర్భోచితం';

  @override
  String get browseSortBestValue => 'ఉత్తమ విలువ';

  @override
  String get browseSortMostSaved => 'ఎక్కువగా సేవ్ చేసినవి';

  @override
  String get browseSortSubtitleBestValue =>
      'సరైన ధర అంచనా, దూరం మరియు నమ్మకం ఆధారంగా';

  @override
  String get browseSortSubtitleNewest => 'ఇటీవల పోస్ట్ చేసినవి ముందుగా';

  @override
  String get browseSortSubtitleNearest => 'దగ్గరలోని లిస్టింగ్‌లు ముందుగా';

  @override
  String get browseSortSubtitlePriceAsc => 'తక్కువ ధర ఉన్నవి ముందుగా';

  @override
  String get browseSortSubtitlePriceDesc => 'ఎక్కువ ధర ఉన్నవి ముందుగా';

  @override
  String get browseSortSubtitleRelevance => 'ఉత్తమ కీవర్డ్ సరిపోలిక ముందుగా';

  @override
  String get browseSortSubtitleMostSaved =>
      'కొనుగోలుదారులు ఎక్కువగా సేవ్ చేసినవి';

  @override
  String get browseRailRecentlyViewed => 'ఇటీవల చూసినవి';

  @override
  String get browseRailBecauseYouSaved => 'మీరు సేవ్ చేసిన కారణంగా';

  @override
  String get browseReset => 'రీసెట్';

  @override
  String get browseDistanceAndArea => 'దూరం & ప్రాంతం';

  @override
  String get browseOffAnyArea => 'ఆఫ్ (ఏదైనా ప్రాంతం)';

  @override
  String get browseListingType => 'లిస్టింగ్ రకం';

  @override
  String get browseListingTypeSale => 'అమ్మకం';

  @override
  String get browseListingTypeRent => 'అద్దె';

  @override
  String get browseListingTypeFree => 'ఉచితం';

  @override
  String get browseCondition => 'స్థితి';

  @override
  String get browseByCategory => 'వర్గం వారీగా బ్రౌజ్ చేయండి';

  @override
  String get browsePickSubCategoryHint =>
      'మరిన్ని నిర్దిష్ట ఫిల్టర్ల కోసం ఉప-వర్గాన్ని ఎంచుకోండి';

  @override
  String get browseApplyFilters => 'ఫిల్టర్లను వర్తింపజేయండి';

  @override
  String get browseDistance => 'దూరం';

  @override
  String compareTitleWithCount(int count) {
    return 'పోల్చండి ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'ప్రమాణం';

  @override
  String get compareDiffOnlyLabel => 'తేడాలను మాత్రమే చూపించు';

  @override
  String get compareCrossModeWarning =>
      'వివిధ మోడ్‌ల వస్తువులను పోల్చుతున్నాము — ఉమ్మడి ధర, దూరం & నమ్మకం కొలమానాలు చూపబడుతున్నాయి.';

  @override
  String get compareMaxFourToast =>
      'ఒకేసారి గరిష్టంగా 4 వస్తువులను మాత్రమే పోల్చవచ్చు';

  @override
  String get compareCrossModeToast => 'వేరే మోడ్ నుండి వస్తువు జోడించబడింది';

  @override
  String get compareCopyAiPrompt => 'AI ప్రాంప్ట్ కాపీ';

  @override
  String get comparePromptCopied =>
      'Claude / ChatGPT కోసం ప్రాంప్ట్ కాపీ చేయబడింది';

  @override
  String get compareClearTray => 'క్లియర్';

  @override
  String get compareEmptyTitle =>
      'పక్కపక్కనే పోల్చడానికి 2 నుండి 4 లిస్టింగ్‌లను ఎంచుకోండి';

  @override
  String get compareEmptySubtitle =>
      'ఇక్కడ జోడించడానికి ఏదైనా లిస్టింగ్‌పై పోలిక చిహ్నాన్ని నొక్కండి.';

  @override
  String get compareBrowseListings => 'లిస్టింగ్‌లను బ్రౌజ్ చేయండి';

  @override
  String get compareRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get compareLoadError => 'పోలిక పట్టికను లోడ్ చేయలేకపోయాము';

  @override
  String get compareRowPrice => 'ధర';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / KM';

  @override
  String get compareRowDistance => 'దూరం';

  @override
  String get compareRowCondition => 'స్థితి';

  @override
  String get compareRowLocality => 'ప్రాంతం';

  @override
  String get compareRowSeller => 'అమ్మకందారు';

  @override
  String get compareRowVerdict => 'సరైన ధర';

  @override
  String get compareBestBadge => 'ఉత్తమం';

  @override
  String get compareSoldBadge => 'అమ్ముడైంది';

  @override
  String get dealsTitle => 'డీల్స్';

  @override
  String get dealsRoleAll => 'అన్నీ';

  @override
  String get dealsRoleBuying => 'కొనుగోలు';

  @override
  String get dealsRoleSelling => 'అమ్మకం';

  @override
  String get dealsStatusOpen => 'తెరిచి ఉన్నవి';

  @override
  String get dealsStatusArchived => 'ఆర్కైవ్ చేసినవి';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'ఫిల్టర్: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count పెండింగ్ AI ఆమోదాలు',
      one: '1 పెండింగ్ AI ఆమోదం',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'సమీక్ష';

  @override
  String get dealsEmptyAllTitle => 'ఇంకా సంభాషణలు లేవు';

  @override
  String get dealsEmptyAllSubtitle =>
      'కొనుగోలు లేదా అమ్మకం కోసం ఏదైనా సమీప లిస్టింగ్ నుండి చాట్ ప్రారంభించండి.';

  @override
  String get dealsEmptyBuying => 'ఇంకా కొనుగోలు చాట్‌లు లేవు';

  @override
  String get dealsEmptySelling => 'ఇంకా అమ్మకం చాట్‌లు లేవు';

  @override
  String get dealsEmptyArchived => 'ఆర్కైవ్ చేసిన చాట్‌లు లేవు';

  @override
  String get dealsExploreNearby => 'సమీపంలో అన్వేషించండి';

  @override
  String get dealsArchivedToast => 'సంభాషణ ఆర్కైవ్ చేయబడింది';

  @override
  String get dealsUndo => 'రద్దు చేయి';

  @override
  String get dealsArchive => 'చాట్ ఆర్కైవ్ చేయండి';

  @override
  String get dealsBlockUser => 'యూజర్‌ను బ్లాక్ చేయండి';

  @override
  String get dealsReport => 'రిపోర్ట్ చేయండి';

  @override
  String get dealsMarkSold => 'అమ్ముడైనట్లు గుర్తించండి';

  @override
  String get dealsBlockedBanner => 'ఈ సంభాషణలో మీరు ఇకపై సందేశాలు పంపలేరు.';

  @override
  String get dealsBlockConfirmTitle => 'ఈ యూజర్‌ను బ్లాక్ చేయాలా?';

  @override
  String get dealsReportSubmitted => 'రిపోర్ట్ సమర్పించబడింది. ధన్యవాదాలు.';

  @override
  String get dealsCancel => 'రద్దు';

  @override
  String get dealsConfirm => 'నిర్ధారించండి';

  @override
  String get dealsSubmit => 'సమర్పించండి';

  @override
  String get dealsRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get dealsTapToRetry => 'మళ్లీ ప్రయత్నించడానికి నొక్కండి';

  @override
  String get dealsTypeMessageHint => 'సందేశం టైప్ చేయండి...';

  @override
  String get dealsTypingLabel => 'టైప్ చేస్తున్నారు...';

  @override
  String get dealsPhotoLabel => 'ఫోటో';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox లో సురక్షితంగా సంభాషణను ప్రారంభించండి';

  @override
  String get dealsScamWarningDefault =>
      'భద్రతా హెచ్చరిక: ఎప్పుడూ అడ్వాన్స్ చెల్లించకండి లేదా OTPలు/పేమెంట్ QRలను షేర్ చేయకండి.';

  @override
  String get dealsLoadError => 'సంభాషణలను లోడ్ చేయలేకపోయాము';

  @override
  String get dealsReconnecting => 'లైవ్ చాట్ మళ్లీ కనెక్ట్ అవుతోంది...';

  @override
  String get dealsQuickReplySeller1 => 'అవును, ఇంకా అందుబాటులో ఉంది!';

  @override
  String get dealsQuickReplySeller2 => 'మీరు ఎప్పుడు పరిశీలించాలనుకుంటున్నారు?';

  @override
  String get dealsQuickReplySeller3 => 'కొంచెం బేరం ఆడవచ్చు';

  @override
  String get dealsQuickReplySeller4 => 'సమీపంలోని పబ్లిక్ ప్రదేశంలో కలవవచ్చు';

  @override
  String get dealsQuickReplyBuyer1 => 'ఇది ఇంకా అందుబాటులో ఉందా?';

  @override
  String get dealsQuickReplyBuyer2 => 'మీ ఉత్తమ ధర ఎంత?';

  @override
  String get dealsQuickReplyBuyer3 => 'మనం ఈరోజు కలవవచ్చా?';

  @override
  String get dealsQuickReplyBuyer4 => 'మరిన్ని ఫోటోలు షేర్ చేయగలరా?';

  @override
  String get dealsAiApprovals => 'AI ఆమోదాలు';

  @override
  String get dealsFocusAddedToast => 'ప్రధాన ఫోకస్ డీల్స్‌కు తరలించబడింది';

  @override
  String get dealsFocusRemovedToast =>
      'ప్రధాన ఫోకస్ డీల్స్ నుండి తీసివేయబడింది';

  @override
  String get dealsOutOfFocusAddedToast => 'ఫోకస్ కాని డీల్స్‌కు తరలించబడింది';

  @override
  String get dealsOutOfFocusRemovedToast =>
      'అన్ని సంభాషణలకు పునరుద్ధరించబడింది';

  @override
  String get dealsAllConversations => 'అన్ని సంభాషణలు';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'ప్రధాన ఫోకస్ డీల్స్ ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'ప్రధాన ఫోకస్ డీల్స్ · ఇక్కడ పిన్ చేయడానికి ఏదైనా చాట్‌పై ☆ నొక్కండి';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'ఫోకస్ కాని డీల్స్ ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'మాస్క్‌డ్ రిలే కాల్ సిద్ధంగా ఉంది ($scheme: రిలే)';
  }

  @override
  String get dealsOfferAmountLabel => 'ఆఫర్ మొత్తం (₹ INR)';

  @override
  String get dealsOfferNoteLabel => 'మార్పిడి లేదా పికప్ గమనిక (ఐచ్ఛికం)';

  @override
  String get dealsNoSafeMeetSpots =>
      'ఈ లొకేషన్ కోసం ఇంకా సురక్షితమైన కలయిక ప్రదేశాలు కనుగొనబడలేదు.';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI తో మీ సమీపంలోని SafeMeetSpot లను వెతుకుతున్నాము...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'లిస్టింగ్ ప్రాంతానికి సమీపంలో సూచించబడినవి: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'మీకు సమీపంలో సూచించబడినవి: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'కలయిక గమనికలు (ఐచ్ఛికం)';

  @override
  String get dealsProposeSafeMeetVisit =>
      'SafeMeetSpot సందర్శనను ప్రతిపాదించండి';

  @override
  String get dealsIdVerified => 'ID ధృవీకరించబడింది';

  @override
  String get dealsVerifiedDealer => 'ధృవీకరించబడిన డీలర్';

  @override
  String get dealsPhoneVerified => 'ఫోన్ ధృవీకరించబడింది';

  @override
  String get dealsMakeOffer => 'ఆఫర్ చేయండి';

  @override
  String get dealsScheduleVisit => 'సందర్శన షెడ్యూల్';

  @override
  String get dealsStageToggle => 'డీల్ దశ';

  @override
  String get dealsIcsCopied =>
      'క్యాలెండర్ ఆహ్వానం (.ics) క్లిప్‌బోర్డ్‌కు కాపీ చేయబడింది';

  @override
  String get dealsSafetySummaryCopied =>
      'షేర్ చేయడానికి భద్రతా యాత్ర సారాంశం కాపీ చేయబడింది';

  @override
  String get dealsOfferAccepted => 'ఆమోదించబడింది';

  @override
  String get dealsOfferDeclined => 'తిరస్కరించబడింది';

  @override
  String get dealsOfferWithdrawn => 'ఉపసంహరించబడింది';

  @override
  String get dealsOfferExpired => 'గడువు ముగిసింది';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hoursగం $minutesని లో గడువు ముగుస్తుంది';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutesని లో గడువు ముగుస్తుంది';
  }

  @override
  String get dealsScamBannerTitle =>
      'సురక్షితంగా ఉండండి — ఎప్పుడూ అడ్వాన్స్ చెల్లించకండి';

  @override
  String get dealsScamBannerBody =>
      'ఎప్పుడూ UPI అడ్వాన్స్‌లు పంపకండి, డబ్బు పొందడానికి పేమెంట్ QRలను స్కాన్ చేయకండి లేదా OTP కోడ్‌లను షేర్ చేయకండి.';

  @override
  String get dealsSpotPoliceAid => 'పోలీస్ సహాయ కేంద్రం';

  @override
  String get dealsSpotMetro => 'మెట్రో స్టేషన్';

  @override
  String get dealsSpotMall => 'షాపింగ్ మాల్';

  @override
  String get dealsSpotTechparkGate => 'టెక్‌పార్క్ గేట్';

  @override
  String get dealsSpotFuelStation => 'పెట్రోల్ బంక్';

  @override
  String get dealsSpotPublicLandmark => 'పబ్లిక్ ల్యాండ్‌మార్క్';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters మీ';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km KM';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox భద్రతా యాత్ర సారాంశం\n• వస్తువు: $listingTitle\n• కలవబోయే వారు: $counterpartyName\n• సమయం: $formattedIst\n• ప్రదేశం: $location$spotTag\n• స్థితి: $status\nభద్రతా సూచన: పబ్లిక్/CCTV ప్రాంతాలలో కలవండి. ఎప్పుడూ UPI అడ్వాన్స్‌లు చెల్లించకండి లేదా OTPలను షేర్ చేయకండి.';
  }

  @override
  String get dealsTimelineInquiry => 'విచారణ';

  @override
  String get dealsTimelineNegotiating => 'చర్చలు';

  @override
  String get dealsTimelineVisitScheduled => 'సందర్శన షెడ్యూల్';

  @override
  String get dealsTimelineAgreed => 'అంగీకరించబడింది';

  @override
  String get dealsTimelineCompleted => 'పూర్తయింది';

  @override
  String get dealsChatOnly => 'చాట్ మాత్రమే';

  @override
  String get dealsMaskedCall => 'మాస్క్‌డ్ కాల్';

  @override
  String get dealsCallsDisabledSemantics =>
      'కాల్స్ నిలిపివేయబడ్డాయి — చాట్ మాత్రమే మోడ్';

  @override
  String get dealsMaskedCallSemantics => 'గోప్యతతో కూడిన మాస్క్‌డ్ కాల్ చేయండి';

  @override
  String get dealsSafetyWarningLabel => 'భద్రతా హెచ్చరిక';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'డీల్ పురోగతి దశ: $stage';
  }

  @override
  String get dealsTimelineTitle => 'డీల్ టైమ్‌లైన్';

  @override
  String get dealsCancelled => 'రద్దు చేయబడింది';

  @override
  String get dealsOfferDraft => 'డ్రాఫ్ట్ ఆఫర్';

  @override
  String get dealsOfferYours => 'మీ ఆఫర్';

  @override
  String get dealsOfferReceived => 'అందిన ఆఫర్';

  @override
  String get dealsOfferSend => 'ఆఫర్ పంపండి';

  @override
  String get dealsOfferAccept => 'ఆమోదించండి';

  @override
  String get dealsOfferCounter => 'ప్రతి-ఆఫర్';

  @override
  String get dealsOfferDecline => 'తిరస్కరించండి';

  @override
  String get dealsOfferWithdraw => 'ఉపసంహరించండి';

  @override
  String get dealsVisitConfirmed => 'నిర్ధారించబడింది';

  @override
  String get dealsVisitNoShow => 'రాలేదు';

  @override
  String get dealsVisitCompleted => 'పూర్తయింది';

  @override
  String get dealsVisitRescheduled => 'పునఃషెడ్యూల్ చేయబడింది';

  @override
  String get dealsVisitProposed => 'ప్రతిపాదించబడింది';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'ఎంచుకున్న SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed =>
      'నిర్ధారణ తర్వాత ఖచ్చితమైన చిరునామా కనిపిస్తుంది';

  @override
  String get dealsPrivacyHidden =>
      'సందర్శన నిర్ధారించబడే వరకు ఖచ్చితమైన చిరునామా దాచబడుతుంది';

  @override
  String get dealsVisitScheduleLabel => 'సందర్శన షెడ్యూల్';

  @override
  String get dealsVisitScheduledTitle => 'షెడ్యూల్ చేసిన సందర్శన';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'కారణం: $reason';
  }

  @override
  String get dealsVisitConfirm => 'సందర్శనను నిర్ధారించండి';

  @override
  String get dealsVisitReschedule => 'పునఃషెడ్యూల్';

  @override
  String get dealsVisitAddToCalendar => 'క్యాలెండర్‌కు జోడించు (.ics)';

  @override
  String get dealsVisitShareSafety => 'భద్రతా యాత్ర షేర్';

  @override
  String get exploreListView => 'జాబితా వీక్షణ';

  @override
  String get exploreSearchThisArea => 'ఈ ప్రాంతంలో వెతకండి';

  @override
  String get exploreMoreFilters => 'మరిన్ని';

  @override
  String get exploreAllSubCategories => 'అన్నీ';

  @override
  String get exploreMyLocation => 'నా లొకేషన్';

  @override
  String get exploreRadiusTitle => 'శోధన దూరం & ప్రాంతం';

  @override
  String get exploreApplyRadius => 'వర్తింపజేయండి';

  @override
  String exploreRadiusKm(int km) {
    return '$km KM';
  }

  @override
  String get exploreAllIndiaLabel => 'మొత్తం భారతదేశం';

  @override
  String get exploreStateScopeLabel => 'రాష్ట్రం';

  @override
  String get exploreSelectStateHint => 'రాష్ట్రాన్ని ఎంచుకోండి';

  @override
  String get exploreHideBannerTooltip => 'దాచు';

  @override
  String get exploreSearchAllIndia => 'భారతదేశం అంతటా వెతకండి';

  @override
  String exploreWidenToKm(int km) {
    return '$km KM కు విస్తరించండి';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'ఆఫ్‌లైన్ — సేవ్ చేసిన ప్రాంతం చూపబడుతోంది';

  @override
  String get exploreEmptyTitle => 'ప్రస్తుతం ఈ ప్రాంతంలో లిస్టింగ్‌లు లేవు';

  @override
  String get exploreClearFilters => 'ఫిల్టర్లు క్లియర్';

  @override
  String exploreListingsInView(int count) {
    return 'వీక్షణలో $count లిస్టింగ్‌లు';
  }

  @override
  String get exploreExactPlotBoundary => 'ఖచ్చితమైన ప్లాట్ సరిహద్దు';

  @override
  String get exploreApproximatePrivacyRing => 'సుమారు లొకేషన్';

  @override
  String get exploreRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get exploreErrorLoadingMap =>
      'ప్రస్తుతం మ్యాప్ ఫలితాలను అప్‌డేట్ చేయలేకపోయాము';

  @override
  String get exploreTechnoparkFallbackHint =>
      'టెక్నోపార్క్ ప్రాంతం చూపబడుతోంది';

  @override
  String get explorePriceVerdictGood => 'మంచి ధర';

  @override
  String get explorePriceVerdictFair => 'సరైన ధర';

  @override
  String get explorePriceVerdictHigh => 'ఎక్కువ ధర';

  @override
  String get explorePriceVerdictUnknown => 'అంచనా లేదు';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'మీ స్థానాన్ని చూపడానికి పరికరంలో లొకేషన్ (GPS) ఆన్ చేయండి.';

  @override
  String get exploreGpsPermissionBlocked =>
      'మీ సమీపంలోని లిస్టింగ్‌లను చూపడానికి లొకేషన్ అనుమతి ఇవ్వండి.';

  @override
  String get exploreGpsAcquireFailed => 'ప్రస్తుతం GPS లొకేషన్ పొందలేకపోయాము.';

  @override
  String get exploreSettings => 'సెట్టింగ్‌లు';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'ఈ లొకేషన్ కోసం ఇంకా SafeMeetSpot లు కనుగొనబడలేదు.';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI తో మీ సమీపంలోని SafeMeetSpot లను వెతుకుతున్నాము...';

  @override
  String get exploreLassoAreaApplied =>
      'శోధనకు కస్టమ్ ప్రాంతం వర్తింపజేయబడింది';

  @override
  String get exploreClusterFree => 'ఉచితం';

  @override
  String get exploreDistance => 'దూరం';

  @override
  String get exploreHeatmap => 'హీట్‌మ్యాప్';

  @override
  String get exploreDrawArea => 'ప్రాంతం గీయండి';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI ని అడగండి';

  @override
  String get exploreZoomToPlot => 'ప్లాట్ జూమ్';

  @override
  String get exploreZoomToAd => 'యాడ్ జూమ్';

  @override
  String get exploreZoomBack => 'తిరిగి జూమ్';

  @override
  String get exploreZoomInBannerTitle =>
      'ఈ విస్తృత ప్రాంతంలో చాలా యాడ్స్ ఉన్నాయి';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount లిస్టింగ్‌లలో $shownCount చూపబడుతున్నాయి. అన్నీ సరిగ్గా చూడటానికి జూమ్ ఇన్ చేయండి.';
  }

  @override
  String get exploreDismiss => 'తీసివేయండి';

  @override
  String get exploreZoomIn => 'జూమ్ ఇన్';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'అన్నీ చూడండి ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'ధరల హీట్‌మ్యాప్';

  @override
  String get exploreHeatmapLow => 'తక్కువ';

  @override
  String get exploreHeatmapHigh => 'ఎక్కువ';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'గోప్యత కోసం $suppressedCount ప్రాంతాలు దాచబడ్డాయి (< $threshold పోలికలు)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return '$threshold+ పోలికలు ఉన్న సెల్‌లకు మాత్రమే చూపబడుతుంది';
  }

  @override
  String get exploreHeatmapHideOverlay => 'ఓవర్‌లే దాచు';

  @override
  String get exploreHeatmapShowOverlay => 'ఓవర్‌లే చూపించు';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'ప్రాంతం ఎంచుకోబడింది ($count బిందువులు)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'మ్యాప్‌పై ప్రాంతం గీయండి ($count బిందువులు)';
  }

  @override
  String get exploreLassoUndo => 'రద్దు చేయి';

  @override
  String get exploreLassoCloseShape => 'ఆకారాన్ని మూసివేయి';

  @override
  String get exploreLassoClear => 'క్లియర్';

  @override
  String get exploreLassoSaveArea => 'ఈ ప్రాంతాన్ని సేవ్ చేయండి';

  @override
  String get exploreSafeMeetSpotSemantics => 'SafeMeetSpot ను ఎంచుకోండి';

  @override
  String get exploreSafeMeetSpotHeader => 'మీ సమీపంలోని SafeMeetSpot లు';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV లేదా భద్రత ఉన్న బాగా వెలుతురు గల పబ్లిక్ ప్రదేశాన్ని ఎంచుకోండి.';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'ఈ ఫిల్టర్‌కు సరిపోలే SafeMeetSpot లు లేవు.';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'ఆఫ్ (మ్యాప్ ప్రాంతం)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox లో తీయబడింది';

  @override
  String get listingNegotiable => 'బేరం ఆడవచ్చు';

  @override
  String get listingOpenToExchange => 'మార్పిడికి సిద్ధం';

  @override
  String get listingSoldBanner =>
      'ఈ వస్తువు అమ్ముడైంది. క్రింద ఇలాంటి లిస్టింగ్‌లను చూడండి.';

  @override
  String get listingReservedBanner =>
      'ఈ లిస్టింగ్ ప్రస్తుతం రిజర్వ్ చేయబడింది.';

  @override
  String get listingUnavailableTitle => 'ఈ లిస్టింగ్ ఇకపై అందుబాటులో లేదు';

  @override
  String get listingBrowseNearby => 'సమీపంలో బ్రౌజ్ చేయండి';

  @override
  String get listingRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get listingApproxLocationCaption =>
      'సుమారు ప్రాంతం — అమ్మకందారు భద్రత కోసం ఖచ్చితమైన చిరునామా దాచబడింది';

  @override
  String get listingPlotBoundaryCaption => 'ప్లాట్ సరిహద్దు రేఖ';

  @override
  String get listingSpecificationsTitle => 'వివరాలు';

  @override
  String get listingDescriptionTitle => 'వివరణ';

  @override
  String get listingSimilarListingsTitle => 'ఇలాంటి లిస్టింగ్‌లు';

  @override
  String get listingSellerCardTitle => 'అమ్మకందారు';

  @override
  String get listingViewProfile => 'ప్రొఫైల్ చూడండి';

  @override
  String get listingChatWithSeller => 'అమ్మకందారుతో చాట్';

  @override
  String get listingSave => 'సేవ్ చేయండి';

  @override
  String get listingSaved => 'సేవ్ చేయబడింది';

  @override
  String get listingReport => 'లిస్టింగ్ రిపోర్ట్ చేయండి';

  @override
  String get listingReportSubmitted => 'రిపోర్ట్ సమర్పించబడింది. ధన్యవాదాలు.';

  @override
  String get listingCancel => 'రద్దు';

  @override
  String get listingSubmit => 'సమర్పించండి';

  @override
  String get listingDetailsOptional => 'అదనపు వివరాలు (ఐచ్ఛికం)';

  @override
  String get listingAreaConverterTitle => 'వైశాల్యం & యూనిట్ ధర';

  @override
  String get listingEmiEstimatorTitle => 'అంచనా EMI కాలిక్యులేటర్';

  @override
  String get listingEmiMonthlyLabel => 'నెలవారీ EMI';

  @override
  String get listingDownPaymentLabel => 'డౌన్ పేమెంట్';

  @override
  String get listingInterestRateLabel => 'వడ్డీ రేటు';

  @override
  String get listingTenureLabel => 'కాలపరిమితి';

  @override
  String get listingGadgetCalloutsTitle => 'ప్రధాన ఫీచర్ ముఖ్యాంశాలు';

  @override
  String get listingBatteryHealth => 'బ్యాటరీ ఆరోగ్యం';

  @override
  String get listingBillAvailable => 'అసలు బిల్లు';

  @override
  String get listingBoxAvailable => 'అసలు బాక్స్';

  @override
  String get listingWarrantyLabel => 'వారంటీ';

  @override
  String get listingPickupSizeLabel => 'పికప్ పరిమాణం';

  @override
  String get listingReasonScam => 'మోసం / స్కామ్';

  @override
  String get listingReasonMisleading => 'తప్పుదారి పట్టించే వివరాలు';

  @override
  String get listingReasonOffensive => 'అభ్యంతరకర కంటెంట్';

  @override
  String get listingReasonOther => 'ఇతర కారణం';

  @override
  String get listingAskQuestionTitle => 'పబ్లిక్ ప్రశ్న అడగండి';

  @override
  String get listingAskQuestionHint =>
      'ఉదా., అసలు బిల్లు లేదా సర్వీస్ రికార్డ్ అందుబాటులో ఉందా?';

  @override
  String get listingPostQuestion => 'ప్రశ్న పోస్ట్ చేయండి';

  @override
  String get listingYou => 'మీరు';

  @override
  String get listingReasonProhibitedItem => 'నిషేధించబడిన వస్తువు';

  @override
  String get listingReasonWrongCategory => 'తప్పు వర్గం';

  @override
  String get listingReasonDuplicate => 'నకిలీ యాడ్';

  @override
  String get listingReasonAlreadySold => 'ఇప్పటికే అమ్ముడైంది';

  @override
  String get listingReportSheetSubtitle =>
      'ఒక కారణాన్ని ఎంచుకోండి. రిపోర్ట్ చేసిన యాడ్స్ మీ ఫీడ్ నుండి తక్షణమే దాచబడతాయి.';

  @override
  String get listingReportSubmitError =>
      'ప్రస్తుతం రిపోర్ట్ సమర్పించలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.';

  @override
  String get listingReportSubmittedTitle => 'రిపోర్ట్ సమర్పించబడింది';

  @override
  String get listingReportSubmittedHiddenBody =>
      'రిపోర్ట్ సమర్పించబడింది — ఈ యాడ్ మీ ఫీడ్ నుండి దాచబడింది.';

  @override
  String get listingReportQuarantinedBody =>
      'భద్రతా సమీక్ష కోసం ఈ యాడ్ తాత్కాలికంగా నిలిపివేయబడింది.';

  @override
  String get listingBlockSellerError =>
      'ప్రస్తుతం అమ్మకందారును బ్లాక్ చేయలేకపోయాము.';

  @override
  String get listingBlockSeller => 'అమ్మకందారును బ్లాక్ చేయండి';

  @override
  String get listingDone => 'పూర్తయింది';

  @override
  String get listingSellerBlockedSnackbar =>
      'అమ్మకందారు బ్లాక్ చేయబడ్డారు. వారి యాడ్స్ ఇకపై మీకు కనిపించవు.';

  @override
  String get listingFallbackBandExplanation =>
      'సమీపంలోని పోల్చదగిన లిస్టింగ్‌ల ఆధారంగా అంచనా వేయబడింది.';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'మొత్తం ధర: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return '$qty కోసం మొత్తం ధర: $exactTotal';
  }

  @override
  String get listingAskAi => 'AI ని అడగండి';

  @override
  String listingSellerSoldCount(int count) {
    return '$count అమ్ముడయ్యాయి';
  }

  @override
  String get listingPhoneVerified => 'ఫోన్ ధృవీకరించబడింది';

  @override
  String get listingEmailVerified => 'ఇమెయిల్ ధృవీకరించబడింది';

  @override
  String get listingIdVerified => 'ID ధృవీకరించబడింది';

  @override
  String get listingVerifiedDealer => 'ధృవీకరించబడిన డీలర్';

  @override
  String get listingVerified => 'ధృవీకరించబడింది';

  @override
  String get listingFairPriceWhy => 'ఎందుకు?';

  @override
  String get listingFairPriceWhyTitle => 'ఈ ధర ఎలా అంచనా వేయబడింది';

  @override
  String listingFairPriceComparables(int count) {
    return '$count పోలికలు';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm KM పరిధి';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'గత $days రోజులు';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'మధ్యస్థ ధర: $median';
  }

  @override
  String get listingGotIt => 'అర్థమైంది';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'ధర చరిత్ర ($count)';
  }

  @override
  String get listingPriceEventListed => 'లిస్ట్ చేయబడింది';

  @override
  String get listingPriceEventDropped => 'ధర తగ్గింది';

  @override
  String get listingPriceEventRaised => 'ధర పెరిగింది';

  @override
  String get listingPriceEventRelisted => 'మళ్లీ లిస్ట్ చేయబడింది';

  @override
  String get listingPriceEventStatusUpdated => 'స్థితి అప్‌డేట్ చేయబడింది';

  @override
  String listingQaTitle(int count) {
    return 'పబ్లిక్ ప్రశ్నలు & సమాధానాలు ($count)';
  }

  @override
  String get listingQaEmpty =>
      'ఇంకా ప్రశ్నలు లేవు. అమ్మకందారుని పబ్లిక్ ప్రశ్న అడగండి.';

  @override
  String get listingQaOwnerBadge => 'యజమాని';

  @override
  String get listingQaAskButton => 'ప్రశ్న అడగండి';

  @override
  String get listingInspectedBadge => 'తనిఖీ చేయబడింది';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score చెక్‌పాయింట్లు పాస్ అయ్యాయి';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'భాగస్వామి: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'తనిఖీ నివేదిక చూడండి';

  @override
  String get meHubTitle => 'నేను';

  @override
  String get meGuestTitle => 'Sell-Ox కు స్వాగతం';

  @override
  String get meGuestSubtitle =>
      'లిస్టింగ్‌లను పోస్ట్ చేయడానికి, ధర తగ్గుదలలను ట్రాక్ చేయడానికి మరియు సురక్షితంగా చాట్ చేయడానికి సైన్ ఇన్ చేయండి.';

  @override
  String get meSignInCta => 'సైన్ ఇన్ / ఖాతా';

  @override
  String get meEditProfile => 'సవరించండి';

  @override
  String get meEditProfileTitle => 'ప్రొఫైల్ సవరించండి';

  @override
  String get meDisplayNameLabel => 'ప్రదర్శన పేరు';

  @override
  String get meSave => 'సేవ్ చేయండి';

  @override
  String get meCancel => 'రద్దు';

  @override
  String get meViewPublicProfile => 'కొనుగోలుదారులకు కనిపించే విధంగా చూడండి';

  @override
  String get mePhoneVerified => 'ఫోన్';

  @override
  String get meEmailVerified => 'ఇమెయిల్';

  @override
  String get meIdVerified => 'ID ధృవీకరించబడింది';

  @override
  String get meProBadge => 'ప్రో';

  @override
  String get meVerifyPhoneNudge =>
      'లిస్టింగ్‌లను ప్రచురించడానికి మొబైల్ నంబర్‌ను ధృవీకరించండి';

  @override
  String get meStatActive => 'యాక్టివ్';

  @override
  String get meStatSold => 'అమ్ముడయ్యాయి';

  @override
  String get meStatRating => 'రేటింగ్';

  @override
  String get meStatAvgReply => 'సగటు జవాబు';

  @override
  String get meStatViews => 'వీక్షణలు';

  @override
  String get meStatChats => 'చాట్‌లు';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit యాక్టివ్ లిస్టింగ్‌లలో $used ఉపయోగించబడ్డాయి';
  }

  @override
  String get meQuotaFull =>
      'యాక్టివ్ పరిమితి చేరుకుంది — వస్తువును అమ్ముడైనట్లు గుర్తించండి లేదా అప్‌గ్రేడ్ చేయండి';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP ఆన్‌లైన్ · $pats PATలు · ఈరోజు $used/$limit';
  }

  @override
  String get meMcpDisconnected =>
      'Claude లేదా Gemini ని కనెక్ట్ చేయడానికి నొక్కండి';

  @override
  String mePendingActions(int count) {
    return '$count ఆమోదం పెండింగ్‌లో';
  }

  @override
  String get meTileListings => 'నా లిస్టింగ్‌లు';

  @override
  String get meTileReferrals => 'రెఫర్ & ఉచిత బూస్ట్‌లు';

  @override
  String get meTileSaved => 'సేవ్ చేసినవి';

  @override
  String get meTileAlerts => 'అలర్ట్‌లు';

  @override
  String get meTileAi => 'మీ AI ని కనెక్ట్ చేయండి';

  @override
  String get meTileVerification => 'ధృవీకరణ';

  @override
  String get meTileNotifications => 'నోటిఫికేషన్‌లు';

  @override
  String get meTileSettings => 'సెట్టింగ్‌లు';

  @override
  String get meTileAssistant => 'AI అసిస్టెంట్';

  @override
  String get meTileAgentApprovals => 'ఏజెంట్ చర్య ఆమోదాలు';

  @override
  String get meReferralBannerTitle => 'రెఫర్ చేసి ఉచిత యాడ్ బూస్ట్‌లను పొందండి';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'నెలవారీ పరిమితి: $monthlyLimit యాడ్స్ (స్నేహితుడికి +5) · $boostCredits ఉచిత 5-రోజుల బూస్ట్‌లు';
  }

  @override
  String get meMyListingsTitle => 'నా లిస్టింగ్‌లు';

  @override
  String get meNewListing => 'కొత్త లిస్టింగ్';

  @override
  String get meRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get meLoadError => 'లిస్టింగ్‌లను లోడ్ చేయలేకపోయాము';

  @override
  String get meActionFailed => 'చర్య విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.';

  @override
  String get meStatusActive => 'యాక్టివ్';

  @override
  String get meStatusDraft => 'డ్రాఫ్ట్';

  @override
  String get meStatusPendingReview => 'సమీక్షలో ఉంది';

  @override
  String get meStatusPaused => 'పాజ్ చేయబడింది';

  @override
  String get meStatusReserved => 'రిజర్వ్ చేయబడింది';

  @override
  String get meStatusSold => 'అమ్ముడైంది';

  @override
  String get meStatusExpired => 'గడువు ముగిసింది';

  @override
  String get meStatusRemoved => 'తొలగించబడింది';

  @override
  String get meStatusRejected => 'తిరస్కరించబడింది';

  @override
  String get meStatusUnknown => 'తెలియదు';

  @override
  String get meEmptyActive => 'ఇంకా యాక్టివ్ లిస్టింగ్‌లు లేవు';

  @override
  String get meEmptyDraft => 'సేవ్ చేసిన డ్రాఫ్ట్‌లు లేవు';

  @override
  String get meEmptyPendingReview => 'సమీక్షలో ఏమీ లేదు';

  @override
  String get meEmptyPaused => 'పాజ్ చేసిన లిస్టింగ్‌లు లేవు';

  @override
  String get meEmptyReserved => 'రిజర్వ్ చేసిన లిస్టింగ్‌లు లేవు';

  @override
  String get meEmptySold =>
      'మీరు అమ్ముడైనట్లు గుర్తించిన వస్తువులు ఇక్కడ కనిపిస్తాయి';

  @override
  String get meEmptyExpired => 'గడువు ముగిసిన లిస్టింగ్‌లు లేవు';

  @override
  String get meEmptyDefault => 'లిస్టింగ్‌లు ఏవీ కనుగొనబడలేదు';

  @override
  String meExpiresInDays(int days) {
    return '$daysరో లో గడువు ముగుస్తుంది';
  }

  @override
  String get meActionEdit => 'సవరించండి';

  @override
  String get meActionPublish => 'ప్రచురించండి';

  @override
  String get meActionPause => 'పాజ్';

  @override
  String get meActionResume => 'పునఃప్రారంభించు';

  @override
  String get meActionReserve => 'రిజర్వ్';

  @override
  String get meActionMarkSold => 'అమ్ముడైంది';

  @override
  String get meActionRenew => 'పునరుద్ధరించండి';

  @override
  String get meActionRelist => 'మళ్లీ లిస్ట్ చేయండి';

  @override
  String get meActionReleaseReservation => 'రిజర్వేషన్ విడుదల';

  @override
  String get meActionDuplicate => 'డూప్లికేట్';

  @override
  String get meActionDelete => 'తొలగించండి';

  @override
  String get meActionBoost => 'బూస్ట్';

  @override
  String get meMarkSoldTitle => 'లిస్టింగ్‌ను అమ్ముడైనట్లు గుర్తించండి';

  @override
  String get meSoldOutsideOption => 'Sell-Ox వెలుపల అమ్ముడైంది';

  @override
  String get meSoldPriceLabel => 'అమ్మిన ధర (₹, ఐచ్ఛికం)';

  @override
  String get meConfirmMarkSold => 'అమ్ముడైందని నిర్ధారించండి';

  @override
  String get meDeleteTitle => 'ఈ లిస్టింగ్‌ను తొలగించాలా?';

  @override
  String get meDeleteMessage =>
      'ఈ లిస్టింగ్ శోధన మరియు మ్యాప్ నుండి తొలగించబడుతుంది.';

  @override
  String get meBatchDraftsButton => 'బ్యాచ్ డ్రాఫ్ట్‌లు';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title కోసం $days-రోజుల ఉచిత రెఫరల్ బూస్ట్ ప్రారంభించబడింది!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'పెయిడ్ బూస్ట్ చెక్‌అవుట్ త్వరలో వస్తుంది — ఉచిత బూస్ట్‌ల కోసం స్నేహితులను ఆహ్వానించండి.';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count డీలర్ డ్రాఫ్ట్‌లు సృష్టించబడ్డాయి';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'రెఫరల్ కోడ్ $code కాపీ చేయబడింది!';
  }

  @override
  String get meReferralCodeInvalid =>
      'సరైన రెఫరల్ కోడ్ నమోదు చేయండి (ఉదా. SX-ABC123)';

  @override
  String get meReferralCodeApplied =>
      'రెఫరల్ కోడ్ విజయవంతంగా వర్తింపజేయబడింది!';

  @override
  String get meReferralCodeApplyError => 'రెఫరల్ కోడ్‌ను వర్తింపజేయలేకపోయాము.';

  @override
  String get meReferralLoadError => 'రెఫరల్ రివార్డులను లోడ్ చేయలేకపోయాము';

  @override
  String get meReferralMilestonesTitle => '3-దశల రివార్డ్ మైలురాళ్ళు';

  @override
  String get meReferralRecentTitle => 'ఇటీవలి రెఫరల్స్';

  @override
  String get meReferralHeroTitle =>
      'స్నేహితులను ఆహ్వానించి ఉచిత బూస్ట్‌లను పొందండి';

  @override
  String get meReferralHeroSubtitle =>
      'మీ స్నేహితులు Sell-Ox లో చేరి ఫోన్ ధృవీకరించినప్పుడు, ప్రతి స్నేహితుడికి +5 యాడ్స్/నెల (255 వరకు) మరియు ప్రతి 3వ స్నేహితుడికి 3 ఉచిత 5-రోజుల బూస్ట్‌లు లభిస్తాయి!';

  @override
  String get meReferralYourCodeLabel => 'మీ రెఫరల్ కోడ్';

  @override
  String get meReferralCopyCode => 'కోడ్ కాపీ చేయండి';

  @override
  String get meReferralShareInviteLink => 'ఆహ్వాన లింక్ షేర్ చేయండి';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp ద్వారా షేర్ చేయండి';

  @override
  String get meReferralLiveRewardsTitle => 'మీ లైవ్ రివార్డులు';

  @override
  String get meReferralMonthlyAdLimitLabel => 'నెలవారీ యాడ్ పరిమితి';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return 'నెలకు $limit';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '$expiry వరకు +$bonus/నెల బోనస్ యాక్టివ్';
  }

  @override
  String get meReferralBaseLimitSubtitle =>
      'నెలకు 5 యాడ్స్ + ప్రతి స్నేహితుడికి 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'ఉచిత $days-రోజుల బూస్ట్ క్రెడిట్‌లు';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count అందుబాటులో ఉన్నాయి';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return 'అన్‌లాక్ చేసిన $total లో';
  }

  @override
  String get meReferralVerifiedLabel => 'ధృవీకరించిన రెఫరల్స్';

  @override
  String meReferralJoinedCount(int count) {
    return '$count మంది చేరారు';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count ఫోన్ ధృవీకరణ పెండింగ్‌లో';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'ఫోన్ ధృవీకరించిన స్నేహితులు';

  @override
  String get meReferralClaimTitle => 'స్నేహితుడి రెఫరల్ కోడ్ క్లెయిమ్ చేయండి';

  @override
  String get meReferralClaimSubtitle =>
      'మీ స్నేహితుడు షేర్ చేసిన SX-XXXXXX కోడ్‌ను నమోదు చేయండి.';

  @override
  String get meReferralCodeFieldLabel => 'రెఫరల్ కోడ్';

  @override
  String get meReferralApplyCode => 'కోడ్ వర్తింపజేయండి';

  @override
  String meReferralReferredWith(String code) {
    return 'కోడ్‌తో రెఫర్ చేయబడింది: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'అన్‌లాక్ చేయబడింది ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'పురోగతిలో ఉంది ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'లాక్ చేయబడింది';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'దశ $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry వరకు యాక్టివ్';
  }

  @override
  String get meReferralStatusVerified => 'ధృవీకరించబడింది';

  @override
  String get meReferralStatusPendingPhone => 'ఫోన్ పెండింగ్';

  @override
  String get meBoostPlan3d => '3-రోజుల బూస్ట్';

  @override
  String get meBoostPlan7d => '7-రోజుల బూస్ట్';

  @override
  String get meBoostPlanTop7d => 'టాప్ స్లాట్ (7 రోజులు)';

  @override
  String get meComingSoon => 'త్వరలో వస్తోంది';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'ప్రమోటెడ్ లిస్టింగ్‌లు పేజీకి <= $maxPerPage కు పరిమితం చేయబడ్డాయి.';
  }

  @override
  String get mePromoted => 'ప్రమోటెడ్';

  @override
  String get meBoostListing => 'లిస్టింగ్ బూస్ట్ చేయండి';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'పెయిడ్ బూస్ట్ చెక్‌అవుట్ · త్వరలో వస్తోంది';

  @override
  String mePriceDropTitle(String amount) {
    return 'ఎక్కువ మంది కొనుగోలుదారుల కోసం ధరను $amount తగ్గించండి';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'సూచించిన ధర: $suggested • $watchers వాచర్లకు తెలియజేస్తుంది.';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'సూచించిన ధర: $suggested';
  }

  @override
  String get mePriceDropApply => 'ధర తగ్గింపు వర్తింపజేయి';

  @override
  String get mePriceDropDismiss => 'తీసివేయండి';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-రోజుల ఉచిత రెఫరల్ బూస్ట్';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'స్నేహితులను రెఫర్ చేసి 5 ఉచిత 5-రోజుల యాడ్ బూస్ట్‌లను పొందండి!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'ఉచితం · 1 బూస్ట్ క్రెడిట్ ఉపయోగిస్తుంది · $available మిగిలి ఉన్నాయి';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'మీ యాడ్ $days పూర్తి రోజుల పాటు బంగారు ప్రమోటెడ్ బ్యాడ్జ్ & టాప్ ప్లేస్‌మెంట్ పొందుతుంది.';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-రోజుల ఉచిత బూస్ట్ ప్రారంభించండి';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'అత్యుత్తమ స్థానిక దృశ్యమానతతో 5 ఉచిత 5-రోజుల ప్రమోటెడ్ బూస్ట్‌లను పొందడానికి 3 ధృవీకరించిన స్నేహితులను రెఫర్ చేయండి.';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 స్నేహితులను రెఫర్ చేసారు';
  }

  @override
  String get meReferralBoostShareNow => 'ఆహ్వాన లింక్ ఇప్పుడే షేర్ చేయండి';

  @override
  String get meReferralBoostViewMilestones => 'రెఫరల్ మైలురాళ్ళను చూడండి';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'పెయిడ్ బూస్ట్ ప్లాన్‌లు (3-రో / 7-రో / టాప్ స్లాట్)';

  @override
  String get meBatchQueueSemantics => 'డీలర్ బ్యాచ్ డ్రాఫ్ట్ సమీక్ష క్యూ';

  @override
  String get meBatchQueueTitle => 'బ్యాచ్ డ్రాఫ్ట్ క్యూ';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'బ్యాచ్ దిగుమతి ఒక సారికి <= $max డ్రాఫ్ట్‌లకు పరిమితం ($total లోడ్ అయ్యాయి). కొనసాగడానికి $excess తొలగించండి.';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count ఎంచుకోబడ్డాయి';
  }

  @override
  String get meBatchQueueClearSelection => 'ఎంపిక క్లియర్';

  @override
  String get meBatchQueueSelectAll => 'చెల్లుబాటు అయ్యే అన్నీ ఎంచుకోండి';

  @override
  String meBatchQueueMore(int count) {
    return 'క్యూలో మరో +$count డ్రాఫ్ట్‌లు';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count డ్రాఫ్ట్‌లను సృష్టించండి';
  }

  @override
  String get meFunnelWindow7d => '7రో';

  @override
  String get meFunnelWindow30d => '30రో';

  @override
  String get meFunnelWindow90d => '90రో';

  @override
  String get meFunnelStageViews => 'వీక్షణలు';

  @override
  String get meFunnelStageSaves => 'సేవ్‌లు';

  @override
  String get meFunnelStageChats => 'చాట్‌లు';

  @override
  String get meFunnelStageOffers => 'ఆఫర్‌లు';

  @override
  String get meFunnelStageDeals => 'డీల్స్';

  @override
  String get meFunnelSemantics => 'అమ్మకందారు ఫన్నెల్ విశ్లేషణలు';

  @override
  String get meFunnelTitle => 'అమ్మకందారు ఫన్నెల్';

  @override
  String get notifTitle => 'నోటిఫికేషన్‌లు';

  @override
  String get notifMarkAllRead => 'అన్నీ చదివినట్లు గుర్తించు';

  @override
  String get notifFilterAll => 'అన్నీ';

  @override
  String get notifFilterUnread => 'చదవనివి మాత్రమే';

  @override
  String get notifEmptyTitle => 'అన్నీ చూసేసారు!';

  @override
  String get notifEmptySubtitle =>
      'సేవ్ చేసిన శోధనలు, ఆఫర్‌లు మరియు చాట్‌ల అలర్ట్‌లు ఇక్కడ కనిపిస్తాయి.';

  @override
  String get notifLoadError => 'నోటిఫికేషన్‌లను రిఫ్రెష్ చేయలేకపోయాము';

  @override
  String get notifMarkAllError =>
      'నోటిఫికేషన్‌లను చదివినట్లు గుర్తించలేకపోయాము';

  @override
  String get notifRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get notifActionOpenChat => 'చాట్ తెరవండి';

  @override
  String get notifActionViewOffer => 'ఆఫర్ చూడండి';

  @override
  String get notifActionViewVisit => 'సందర్శన చూడండి';

  @override
  String get notifActionReviewAction => 'చర్యను సమీక్షించండి';

  @override
  String get notifActionViewListing => 'లిస్టింగ్ చూడండి';

  @override
  String get notifActionViewAlerts => 'అలర్ట్‌లు చూడండి';

  @override
  String get notifActionViewReview => 'సమీక్ష చూడండి';

  @override
  String get notifActionSecuritySettings => 'భద్రతా సెట్టింగ్‌లు';

  @override
  String get notifActionViewDetails => 'వివరాలు చూడండి';

  @override
  String savedTitle(int count) {
    return 'సేవ్ చేసినవి ($count)';
  }

  @override
  String get savedCompareToggle => 'పోల్చండి';

  @override
  String get savedAlertsTooltip => 'అలర్ట్‌లు';

  @override
  String get savedToggleLayoutTooltip => 'లేఅవుట్ మార్చండి';

  @override
  String get savedCompareBanner =>
      'పక్కపక్కనే పోల్చడానికి 2–4 లిస్టింగ్‌లను ఎంచుకోండి';

  @override
  String savedCompareCta(int count) {
    return 'పోల్చండి ($count)';
  }

  @override
  String get savedCompareMaxToast => 'గరిష్టంగా 4 లిస్టింగ్‌లను పోల్చవచ్చు';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'సేవ్ చేసినప్పటి నుండి -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'ముందు $formatted';
  }

  @override
  String get savedStatusSold => 'అమ్ముడైంది';

  @override
  String get savedStatusExpired => 'గడువు ముగిసింది';

  @override
  String get savedStatusRemoved => 'తొలగించబడింది';

  @override
  String get savedFindSimilar => 'ఇలాంటివి కనుగొనండి';

  @override
  String get savedRemove => 'తీసివేయండి';

  @override
  String get savedRemovedToast => 'సేవ్ చేసిన వాటి నుండి తీసివేయబడింది';

  @override
  String get savedUndo => 'రద్దు చేయి';

  @override
  String get savedUnwatchError => 'సేవ్ చేసిన వస్తువును అప్‌డేట్ చేయలేకపోయాము';

  @override
  String get savedEmptyTitle => 'ఇంకా సేవ్ చేసిన వస్తువులు లేవు';

  @override
  String get savedEmptySubtitle =>
      'ధర తగ్గుదలలను ట్రాక్ చేయడానికి ఏదైనా లిస్టింగ్‌పై హార్ట్ గుర్తును నొక్కండి.';

  @override
  String get savedExploreNearby => 'సమీపంలో అన్వేషించండి';

  @override
  String get savedLoadError => 'సేవ్ చేసిన వస్తువులను లోడ్ చేయలేకపోయాము';

  @override
  String get savedRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'ధర $amount ($pct%) తగ్గింది, ముందు $original ఉండేది';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'కస్టమ్ ప్రాంతం ($count బిందువులు)';
  }

  @override
  String get savedCustomArea => 'కస్టమ్ ప్రాంతం';

  @override
  String get searchHint =>
      '\"బెంగళూరులో 45k లోపు iPhone 14\" అని ప్రయత్నించండి';

  @override
  String get searchRecentSearches => 'ఇటీవలి శోధనలు';

  @override
  String get searchClearAll => 'అన్నీ క్లియర్';

  @override
  String get searchNearbyLocalities => 'సమీప ప్రాంతాలు';

  @override
  String get searchTryExamples => 'మలయాళం & మంగ్లీష్ ప్రయత్నించండి';

  @override
  String get searchViewOnMap => 'మ్యాప్‌లో చూడండి';

  @override
  String get searchOpenInBrowse => 'బ్రౌజ్‌లో తెరవండి';

  @override
  String get searchParsedFiltersLabel => 'గుర్తించిన ఫిల్టర్లు';

  @override
  String get searchParseFallbackNotice =>
      'స్మార్ట్ పార్స్ అందుబాటులో లేదు — కీవర్డ్ ఫలితాలు చూపబడుతున్నాయి';

  @override
  String get searchEditPriceTitle => 'గరిష్ట ధరను సవరించండి';

  @override
  String get searchApply => 'వర్తింపజేయండి';

  @override
  String get searchRemoveLimit => 'పరిమితిని తీసివేయండి';

  @override
  String get searchCancel => 'రద్దు';

  @override
  String get searchNoResultsTitle => 'సరిపోలే లిస్టింగ్‌లు ఏవీ కనుగొనబడలేదు';

  @override
  String get searchNoResultsSubtitle =>
      'ఫిల్టర్ చిప్‌ను తీసివేయడానికి లేదా మీ శోధన పదాలను మార్చడానికి ప్రయత్నించండి.';

  @override
  String get searchErrorLoading => 'శోధన ఫలితాలను లోడ్ చేయలేకపోయాము';

  @override
  String get searchRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String searchResultsCount(int count) {
    return '$count ఫలితాలు';
  }

  @override
  String get searchAreaSuggestion1 => 'బెంగళూరు';

  @override
  String get searchAreaSuggestion2 => 'ముంబై';

  @override
  String get searchAreaSuggestion3 => 'ఢిల్లీ NCR';

  @override
  String get searchAreaSuggestion4 => 'హైదరాబాద్';

  @override
  String get searchAreaSuggestion5 => 'కొచ్చి';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'వాయిస్ శోధన ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'కీబోర్డ్ మైక్ ఉపయోగించి మాట్లాడండి లేదా శీఘ్ర వాక్యాన్ని నొక్కండి...';

  @override
  String get searchVoiceSample1 => 'బెంగళూరులో 60k లోపు Activa';

  @override
  String get searchVoiceSample2 => 'ముంబైలో 45k లోపు iPhone 14';

  @override
  String get searchVoiceSample3 => 'కొచ్చిలో 2 BHK అద్దె ఇల్లు';

  @override
  String get searchActionLabel => 'వెతకండి';

  @override
  String get searchPhotoSearchChip => 'ఫోటో శోధన';

  @override
  String get searchVisualAppBarTitle => 'విజువల్ ఇమేజ్ శోధన';

  @override
  String get searchVisualOfflineBanner =>
      'ఇమేజ్ శోధన సేవ అందుబాటులో లేదు — ఆన్‌లైన్‌లో ఉన్నప్పుడు మళ్లీ ప్రయత్నించండి.';

  @override
  String get searchVisualTakePhoto => 'ఫోటో తీయండి';

  @override
  String get searchVisualFromGallery => 'గ్యాలరీ నుండి';

  @override
  String get searchVisualTrySamples => 'నమూనా ఫోటో శోధనలను ప్రయత్నించండి';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'ఫోటో సరిపోలికలు ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% సరిపోలిక';
  }

  @override
  String get searchVisualEmptyTitle =>
      'సమీపంలో సరిపోలే లిస్టింగ్‌లు ఏవీ కనుగొనబడలేదు';

  @override
  String get searchVisualEmptySubtitle =>
      'మరొక కోణం నుండి ప్రయత్నించండి లేదా సమీప వర్గాలన్నింటినీ బ్రౌజ్ చేయండి.';

  @override
  String get searchVisualBrowseNearby => 'సమీపంలో బ్రౌజ్ చేయండి';

  @override
  String get searchPhotoCardTitle => 'ఫోటో ద్వారా వెతకండి';

  @override
  String get searchPhotoIdleSubtitle =>
      'సమీపంలో ఇలాంటి వస్తువులను కనుగొనడానికి ఫోటోను ఎంచుకోండి';

  @override
  String get searchPhotoPickingSubtitle => 'ఫోటో పికర్ తెరవబడుతోంది...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'ఫోటోను విశ్లేషిస్తోంది...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'సరిపోలిన వర్గం: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'సరిపోల్చడానికి ఫోటో సిద్ధంగా ఉంది';

  @override
  String get searchPhotoErrorSubtitle =>
      'ఫోటోను విశ్లేషించలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.';

  @override
  String get searchPhotoClearTooltip => 'ఫోటో క్లియర్';

  @override
  String get searchPhotoChooseButton => 'ఫోటో ఎంచుకోండి';

  @override
  String get searchVoiceListening => 'వింటోంది...';

  @override
  String get searchVoiceSwitchLanguage => 'వాయిస్ భాష మార్చండి';

  @override
  String get sellTitle => 'వస్తువును అమ్మండి';

  @override
  String sellEditTitle(String code) {
    return '$code సవరించండి';
  }

  @override
  String get sellStepPhotos => 'ఫోటోలు';

  @override
  String get sellStepSpecs => 'వివరాలు';

  @override
  String get sellStepLocation => 'లొకేషన్';

  @override
  String get sellStepPrice => 'ధర';

  @override
  String get sellStepReview => 'సమీక్ష';

  @override
  String get sellPhoneGateTitle => 'ముందు మీ ఫోన్‌ను ధృవీకరించండి';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox ను సురక్షితంగా ఉంచడానికి, లిస్టింగ్ సృష్టించే ముందు ఫోన్ OTP ధృవీకరణ అవసరం.';

  @override
  String get sellVerifyNow => 'ఇప్పుడే ఫోన్ ధృవీకరించండి';

  @override
  String get sellPickModeTitle => 'వర్గ మోడ్‌ను ఎంచుకోండి';

  @override
  String get sellPickCategoryTitle => 'వర్గాన్ని ఎంచుకోండి';

  @override
  String get sellAddFromCamera => 'కెమెరా';

  @override
  String get sellAddFromGallery => 'గ్యాలరీ';

  @override
  String get sellCoverBadge => 'కవర్';

  @override
  String get sellInAppBadge => 'యాప్‌లో';

  @override
  String get sellProcessingBadge => 'ప్రాసెస్ అవుతోంది...';

  @override
  String get sellFailedBadge => 'విఫలమైంది';

  @override
  String get sellWaitingForCategory =>
      'మీరు వర్గాన్ని ఎంచుకున్న తర్వాత అప్‌లోడ్ అవుతుంది';

  @override
  String get sellWaitingToUpload => 'అప్‌లోడ్ కోసం వేచి ఉంది';

  @override
  String get sellRetryUpload => 'మళ్లీ అప్‌లోడ్ చేయండి';

  @override
  String get sellPhotosInProgress =>
      'మీ ఫోటోలు ఇంకా సిద్ధమవుతున్నాయి. అవి సిద్ధమైన తర్వాత మీరు ప్రచురించవచ్చు.';

  @override
  String get sellPhotoHint =>
      'కనీసం 1 ఫోటో జోడించండి (గరిష్టంగా 15). కవర్ ఫోటోను మార్చడానికి టైల్స్‌ను డ్రాగ్ చేయండి.';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'యాక్టివ్ లిస్టింగ్ యొక్క చివరి ఫోటోను తొలగించలేరు.';

  @override
  String get sellListingTypeLabel => 'లిస్టింగ్ రకం';

  @override
  String get sellTypeSale => 'అమ్మకం';

  @override
  String get sellTypeRent => 'అద్దె';

  @override
  String get sellTypeGiveaway => 'ఉచితం';

  @override
  String get sellConditionLabel => 'స్థితి';

  @override
  String get sellTitleLabel => 'శీర్షిక *';

  @override
  String get sellTitleHint => 'ఉదా. Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'వివరణ';

  @override
  String get sellDescriptionHint =>
      'ప్రధాన వివరాలు, వయస్సు మరియు ఏవైనా లోపాలను పేర్కొనండి.';

  @override
  String get sellLocalitySearchHint => 'భారతదేశం అంతటా ప్రాంతాన్ని వెతకండి';

  @override
  String get sellUseGps => 'GPS ఉపయోగించండి';

  @override
  String get sellOutsideServiceArea =>
      'దయచేసి భారతదేశంలో సరైన లొకేషన్‌ను ఎంచుకోండి. మీరు దీనిని డ్రాఫ్ట్‌గా సేవ్ చేయవచ్చు.';

  @override
  String get sellPrivacyLabel => 'లొకేషన్ గోప్యత';

  @override
  String get sellPrecisionApproximate => 'సుమారు (250–600 మీ)';

  @override
  String get sellPrecisionApproximateDesc =>
      'సిఫార్సు చేయబడింది. ఖచ్చితమైన పిన్‌ను 250–600 మీ మార్చి ప్లాట్ సరిహద్దును దాస్తుంది.';

  @override
  String get sellPrecisionExact => 'ఖచ్చితమైన లొకేషన్';

  @override
  String get sellPrecisionExactWarning =>
      'హెచ్చరిక: మీ ఖచ్చితమైన పిన్ మరియు ప్లాట్ సరిహద్దు అందరికీ కనిపిస్తాయి.';

  @override
  String get sellBoundaryTitle => 'ప్లాట్ సరిహద్దు డ్రాయర్';

  @override
  String get sellBoundaryHint =>
      'ప్లాట్‌ను గీయడానికి మ్యాప్‌పై మూలలను నొక్కండి (కనీసం 3 బిందువులు).';

  @override
  String get sellBoundarySelfIntersectError =>
      'సరిహద్దు రేఖలు ఒకదానికొకటి క్రాస్ కాకూడదు.';

  @override
  String get sellBoundaryApproxWarning =>
      'లొకేషన్ ఖచ్చితత్వం ఖచ్చితమైనదిగా సెట్ చేస్తేనే ప్లాట్ సరిహద్దులు బహిరంగంగా కనిపిస్తాయి.';

  @override
  String get sellUndo => 'రద్దు చేయి';

  @override
  String get sellClear => 'క్లియర్';

  @override
  String get sellApplyArea => 'లిస్టింగ్‌కు వైశాల్యాన్ని వర్తింపజేయండి';

  @override
  String get sellPriceLabel => 'ధర (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'వస్తువు ధర (₹ INR)';

  @override
  String get sellItemPriceHelper => 'వస్తువు పూర్తి ధర';

  @override
  String get sellMonthlyRentLabel => 'నెలవారీ అద్దె (₹ / నెల)';

  @override
  String get sellTotalPlotPriceLabel => 'మొత్తం ప్లాట్ ధర (₹)';

  @override
  String get sellTotalLotPriceLabel => 'మొత్తం లాట్ ధర (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'మొత్తం ఆస్తి ధర (₹)';

  @override
  String get sellTotalPriceSegment => 'మొత్తం ధర';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'ప్రతి $unitTitle ధర (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'ప్లాట్ వైశాల్యం';

  @override
  String get sellLotQuantityInlineLabel => 'లాట్ పరిమాణం';

  @override
  String get sellUnitInlineLabel => 'యూనిట్';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'గీసిన ప్లాట్ వైశాల్యాన్ని ఉపయోగించండి ($centsText centలు)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'మొత్తం లిస్టింగ్ ధరను లెక్కించడానికి పైన $unitPlural లో ప్లాట్ వైశాల్యాన్ని నమోదు చేయండి.';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'మొత్తం లిస్టింగ్ ధరను లెక్కించడానికి పైన లాట్ పరిమాణాన్ని (2+) నమోదు చేయండి.';

  @override
  String get sellPerUnitRateHeading => 'ప్రతి యూనిట్ ధర';

  @override
  String get sellTotalListingPriceHeading => 'మొత్తం ధర';

  @override
  String get sellFreeGiveawayNote =>
      'ఉచిత లిస్టింగ్‌లు ₹0 (ఉచితం) కు లాక్ చేయబడతాయి.';

  @override
  String get sellMissingZeroWarning =>
      'ఈ ధర ఇలాంటి లిస్టింగ్‌ల కంటే చాలా తక్కువగా ఉంది. మీరు సున్నా మర్చిపోయారా?';

  @override
  String get sellNegotiableLabel => 'ధర బేరం ఆడవచ్చు';

  @override
  String get sellExchangeLabel => 'మార్పిడికి సిద్ధం';

  @override
  String get sellReviewTitle => 'ప్రచురించడానికి సిద్ధమా?';

  @override
  String get sellCheckPhotos => 'కనీసం 1 సిద్ధమైన ఫోటో';

  @override
  String get sellCheckCategory => 'వర్గం ఎంచుకోబడింది';

  @override
  String get sellCheckTitle => 'శీర్షిక (5+ అక్షరాలు)';

  @override
  String get sellCheckPrice => 'సరైన ₹ INR ధర';

  @override
  String get sellCheckArea => 'సరైన లొకేషన్ పిన్';

  @override
  String get sellCheckBoundary => 'సరైన సరిహద్దు బహుభుజి';

  @override
  String get sellOfflineSavedHint =>
      'డ్రాఫ్ట్ లోకల్‌గా సేవ్ చేయబడింది — ఆన్‌లైన్‌లో ఉన్నప్పుడు సింక్ అవుతుంది.';

  @override
  String get sellConnectToPublish =>
      'ప్రచురించడానికి ఇంటర్నెట్‌కు కనెక్ట్ చేయండి';

  @override
  String get sellBack => 'వెనుకకు';

  @override
  String get sellNext => 'తరువాత';

  @override
  String get sellSaveDraft => 'డ్రాఫ్ట్ సేవ్';

  @override
  String get sellPublish => 'లిస్టింగ్ ప్రచురించండి';

  @override
  String get sellSaveChanges => 'మార్పులను సేవ్ చేయండి';

  @override
  String get sellDiscardDraft => 'డ్రాఫ్ట్ తొలగించండి';

  @override
  String get sellSaveAndExit => 'సేవ్ చేసి నిష్క్రమించండి';

  @override
  String get sellExitConfirmTitle => 'వెళ్లే ముందు మీ డ్రాఫ్ట్‌ను సేవ్ చేయాలా?';

  @override
  String get sellPublishedTitle => 'లిస్టింగ్ లైవ్‌లో ఉంది!';

  @override
  String get sellPendingReviewTitle => 'సమీక్ష కోసం లిస్టింగ్ సమర్పించబడింది';

  @override
  String get sellDone => 'పూర్తయింది';

  @override
  String get sellVideoErrAlreadyAttached =>
      'ప్రతి లిస్టింగ్‌కు 1 చిన్న వీడియో మాత్రమే జత చేయవచ్చు.';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'మద్దతు లేని ఫార్మాట్. MP4, MOV లేదా WebM ఉపయోగించండి.';

  @override
  String get sellVideoErrUnsupportedMime =>
      'మద్దతు లేని MIME రకం. MP4, MOV లేదా WebM ఉపయోగించండి.';

  @override
  String get sellVideoErrInvalidDuration =>
      'వీడియో వ్యవధి 0 సెకన్ల కంటే ఎక్కువగా ఉండాలి.';

  @override
  String get sellVideoErrTooLong =>
      'వీడియో 30 సెకన్లు లేదా అంతకంటే తక్కువ ఉండాలి. పెద్ద వీడియోల కోసం YouTube లింక్ పేస్ట్ చేయండి.';

  @override
  String get sellVideoErrInvalidSize => 'వీడియో ఫైల్ ఖాళీగా కనిపిస్తోంది.';

  @override
  String get sellVideoErrRawTooLarge =>
      'రా వీడియో 200 MB లేదా అంతకంటే తక్కువ ఉండాలి. పెద్ద వీడియోల కోసం YouTube లింక్ ఉపయోగించండి.';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'కంప్రెస్ చేసిన వీడియో ఇంకా 50 MB కంటే ఎక్కువగా ఉంది. దయచేసి ట్రిమ్ చేయండి లేదా YouTube లింక్ ఉపయోగించండి.';

  @override
  String get sellVideoErrPickerUnavailable =>
      'ఈ పరికరంలో వీడియో పికర్ అందుబాటులో లేదు.';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'వింటోంది... ఆపడానికి నొక్కండి';

  @override
  String get sellVoiceDictate => 'వివరణను చెప్పండి';

  @override
  String get sellHintNoPhotosTitle => 'కనీసం 1 ఫోటో జోడించండి';

  @override
  String get sellHintNoPhotosBody =>
      'ప్రచురించే ముందు లిస్టింగ్‌లకు స్పష్టమైన కవర్ ఫోటో అవసరం.';

  @override
  String get sellHintFewPhotosTitle =>
      'వేగవంతమైన జవాబుల కోసం మరిన్ని కోణాలు జోడించండి';

  @override
  String get sellHintFewPhotosBody =>
      '3+ ఫోటోలు ఉన్న లిస్టింగ్‌లకు సాధారణంగా ఎక్కువ కొనుగోలుదారుల చాట్‌లు వస్తాయి.';

  @override
  String get sellHintShortDescTitle => 'మీ వివరణను విస్తరించండి';

  @override
  String get sellHintShortDescBody =>
      'వయస్సు, స్థితి మరియు జతచేసిన వస్తువులను పేర్కొనండి లేదా వాయిస్ ఇన్‌పుట్ ఉపయోగించండి.';

  @override
  String get sellHintPriceMissingZeroTitle =>
      'ధర అసాధారణంగా తక్కువగా కనిపిస్తోంది';

  @override
  String get sellHintPriceMissingZeroBody =>
      'సమీపంలోని ఇలాంటి లిస్టింగ్‌లతో పోలిస్తే సున్నా మిస్ అయ్యిందేమో మళ్లీ తనిఖీ చేయండి.';

  @override
  String get sellHintPriceAboveMarketTitle => 'సాధారణ స్థానిక ధర కంటే ఎక్కువ';

  @override
  String get sellHintPriceAboveMarketBody =>
      'పోటీ ధరను పెట్టండి లేదా ధర బేరం ఆడవచ్చని గుర్తించండి.';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'వాయిస్ వివరణ ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'కీబోర్డ్ మైక్ ఉపయోగించండి లేదా మాట్లాడిన వివరాలను టైప్ చేయండి...';

  @override
  String get sellVoiceSheetAppend => 'వివరణకు జోడించండి';

  @override
  String get sellGpsUnavailable =>
      'లైవ్ GPS చదవలేకపోయాము — దయచేసి లొకేషన్ అనుమతి/GPS తనిఖీ చేయండి.';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'ఇది $currentLabel కు బదులుగా $suggestedLabel లాగా కనిపిస్తోంది.';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel కు మారండి';
  }

  @override
  String get sellModeConflictKeep => 'ప్రస్తుతమే ఉంచండి';

  @override
  String get sellEnglishOnlyMessage =>
      'దయచేసి లిస్టింగ్ వివరాలను ఆంగ్లంలో రాయండి. కొనుగోలుదారులు తమ భాషా సెట్టింగ్‌లలో వాటిని స్వయంచాలకంగా చూస్తారు.';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'స్వయంచాలకంగా లెక్కించబడింది: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle => 'గోప్యతా లొకేషన్ మార్పు (3 KM వరకు)';

  @override
  String get sellPrivacyShiftBody =>
      'పబ్లిక్ పిన్‌ను సమీప ప్రాంతానికి 3 KM వరకు మార్చడం ద్వారా మీ ఖచ్చితమైన ఇంటిని దాచండి. మీ అసలు చిరునామా ఎప్పుడూ సేవ్ చేయబడదు.';

  @override
  String get sellPrivacyRadiusStandard => 'సాధారణం (250–600 మీ)';

  @override
  String get sellPrivacyRadius1Km => '1 KM లోపల';

  @override
  String get sellPrivacyRadius3Km => '3 KM లోపల';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'గరిష్ట పరిధి: $maxKm KM · ప్రస్తుత మార్పు: $offsetKm KM';
  }

  @override
  String get sellAiDraftTitle => 'AI ఫోటో డ్రాఫ్ట్';

  @override
  String get sellAiDraftCta => 'AI తో ఆటో-ఫిల్';

  @override
  String get sellAiDraftApplyAll => 'అన్నీ వర్తింపజేయి';

  @override
  String get sellAiDraftPromptLabel =>
      'AI కోసం శీఘ్ర వివరాలను జోడించండి (ఐచ్ఛికం)';

  @override
  String get sellAiDraftPromptHint =>
      'ఉదా. 10 cent ప్లాట్ 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'మీ ఫోటోలు మరియు గమనికల నుండి AI వర్గం, శీర్షిక, వివరణ, ధర & ఫీచర్లను నింపుతుంది.';

  @override
  String get sellAiDraftSubmitting =>
      'AI విశ్లేషణ కోసం ఫోటోలు పంపబడుతున్నాయి...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'ఫోటోలు విశ్లేషించబడుతున్నాయి... (ప్రయత్నం $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'మాన్యువల్‌గా కొనసాగించండి';

  @override
  String get sellAiDraftContinueManuallyShort => 'మాన్యువల్‌గా కొనసాగండి';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'ప్రచురించిన లిస్టింగ్‌లపై వర్గం లాక్ చేయబడింది. $suggestedLabel లో పోస్ట్ చేయడానికి కొత్త లిస్టింగ్ సృష్టించండి.';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return '$currentLabel కు బదులుగా $suggestedLabel లాగా కనిపిస్తోంది. ఆటోమేటిక్‌గా మారడానికి \"అన్నీ వర్తింపజేయి\" నొక్కండి.';
  }

  @override
  String get sellAiDraftRegenerate => 'మళ్లీ రూపొందించండి';

  @override
  String get sellAiDraftTimeout =>
      'AI ఆటో-ఫిల్ సమయం ముగిసింది. వివరాలను మాన్యువల్‌గా నింపండి లేదా మళ్లీ ప్రయత్నించండి.';

  @override
  String get sellAiDraftFailed =>
      'AI ఆటో-ఫిల్ విఫలమైంది. మాన్యువల్‌గా కొనసాగండి లేదా మళ్లీ ప్రయత్నించండి.';

  @override
  String get sellAiDraftRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get sellHintsBannerTitle => 'ప్రచురించే ముందు';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cent · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'ప్లాట్ ఫిట్';

  @override
  String get sellVideoExternalUrlInvalid =>
      'సరైన YouTube, Instagram Reel లేదా Facebook వీడియో లింక్ నమోదు చేయండి';

  @override
  String get sellVideoTitle => 'చిన్న వీడియో (ఐచ్ఛికం)';

  @override
  String get sellVideoSubtitle =>
      '<= 30సె · ఆటో-కంప్రెస్ <= 30 MB (గరిష్టంగా 50 MB)';

  @override
  String get sellVideoCancel => 'రద్దు';

  @override
  String get sellVideoAttach => 'జోడించు';

  @override
  String get sellVideoRemoveTooltip => 'వీడియో తీసివేయి';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'వేగవంతమైన అప్‌లోడ్ కోసం వీడియో ఆప్టిమైజ్ అవుతోంది… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'లేదా YouTube / Instagram / Facebook లింక్';

  @override
  String get sellVideoExternalUrlHelper =>
      'ఏదైనా వీడియో వ్యవధి అనుమతించబడుతుంది (ఐచ్ఛికం)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel నుండి సభ్యులు';
  }

  @override
  String get sellerActiveTab => 'యాక్టివ్';

  @override
  String get sellerSoldTab => 'అమ్ముడైనవి';

  @override
  String get sellerSoldCountLabel => 'అమ్ముడయ్యాయి';

  @override
  String get sellerRatingLabel => 'రేటింగ్';

  @override
  String get sellerReportSeller => 'అమ్మకందారును రిపోర్ట్ చేయండి';

  @override
  String get sellerBlockSeller => 'అమ్మకందారును బ్లాక్ చేయండి';

  @override
  String get sellerUnblockSeller => 'అన్‌బ్లాక్ చేయండి';

  @override
  String get sellerBlockedBanner => 'మీరు ఈ అమ్మకందారును బ్లాక్ చేసారు.';

  @override
  String get sellerReportSubmitted => 'రిపోర్ట్ సమర్పించబడింది. ధన్యవాదాలు.';

  @override
  String get sellerUnavailableTitle => 'ఈ అమ్మకందారు ప్రొఫైల్ అందుబాటులో లేదు';

  @override
  String get sellerNoActiveListings =>
      'ప్రస్తుతం ఈ అమ్మకందారు వద్ద యాక్టివ్ లిస్టింగ్‌లు లేవు.';

  @override
  String get sellerNoSoldListings => 'ఇంకా అమ్ముడైన లిస్టింగ్‌లు లేవు.';

  @override
  String get sellerLoadMore => 'మరిన్ని లోడ్ చేయండి';

  @override
  String get sellerRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get sellerCancel => 'రద్దు';

  @override
  String get sellerConfirm => 'నిర్ధారించండి';

  @override
  String get sellerBlockConfirmBody =>
      'మీరు ఇకపై ఈ అమ్మకందారు లిస్టింగ్‌లను చూడలేరు.';

  @override
  String get sellerPhoneVerified => 'ఫోన్ ధృవీకరించబడింది';

  @override
  String get sellerEmailVerified => 'ఇమెయిల్ ధృవీకరించబడింది';

  @override
  String get sellerIdVerified => 'ID ధృవీకరించబడింది';

  @override
  String get sellerRepliesWhenAvailable => 'అందుబాటులో ఉన్నప్పుడు స్పందిస్తారు';

  @override
  String get sellerRepliesIn30Min => 'సాధారణంగా ~30 నిమిషాల్లో స్పందిస్తారు';

  @override
  String get sellerRepliesWithin2Hrs => 'సాధారణంగా 2 గంటల్లో స్పందిస్తారు';

  @override
  String get sellerRepliesWithinDay => 'సాధారణంగా ఒక రోజులో స్పందిస్తారు';

  @override
  String get sellerDealerGstVerified => 'ధృవీకరించబడిన డీలర్ (GST)';

  @override
  String get sellerReviewsTab => 'సమీక్షలు';

  @override
  String get sellerReviewsUnavailable => 'ఇంకా ధృవీకరించిన సమీక్షలు లేవు.';

  @override
  String get sellerNoVerifiedDealReviews =>
      'ఇంకా ధృవీకరించిన డీల్ సమీక్షలు లేవు.';

  @override
  String get sellerReviewTagPunctual => 'సమయపాలన';

  @override
  String get sellerReviewTagFairPrice => 'సరైన ధర';

  @override
  String get sellerReviewTagItemAsDescribed => 'చెప్పినట్లే ఉంది';

  @override
  String get sellerReviewTagResponsive => 'త్వరగా స్పందిస్తారు';

  @override
  String get sellerReviewTagPolite => 'మర్యాదపూర్వకంగా';

  @override
  String get sellerReviewPolicyWindowBadge => '14 రో సమర్పణ • 48 గం ఒకే సవరణ';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName కోసం ధృవీకరించిన సమీక్ష రాయండి';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName తో మీ డీల్‌ను రేట్ చేయండి';
  }

  @override
  String get sellerReviewCommentHint => 'డీల్ అనుభవాన్ని పంచుకోండి (ఐచ్ఛికం)';

  @override
  String get sellerReviewWindowClosed =>
      '14 రోజుల సమీక్ష సమర్పణ గడువు ముగిసింది.';

  @override
  String get sellerReviewSaveSingleEdit => 'ఒకే సవరణను సేవ్ చేయండి';

  @override
  String get sellerReviewSubmitVerified => 'ధృవీకరించిన సమీక్ష సమర్పించండి';

  @override
  String get sellerReviewEditedBadge => 'సవరించబడింది (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 గం సవరణ అందుబాటులో';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 రో ధృవీకరించిన డీల్';

  @override
  String get sellerReviewVerifiedDealBadge => 'ధృవీకరించిన డీల్';

  @override
  String get sellerReviewEditOnceButton => 'ఒకసారి సవరించండి (48 గం)';

  @override
  String get settingsAppBarTitle => 'సెట్టింగ్‌లు';

  @override
  String get settingsSectionLanguage => 'భాష & ప్రాంతం';

  @override
  String get settingsSectionAppearance => 'రూపం & డేటా';

  @override
  String get settingsThemeTitle => 'థీమ్';

  @override
  String get settingsThemeSystem => 'సిస్టమ్';

  @override
  String get settingsThemeLight => 'లైట్';

  @override
  String get settingsThemeDark => 'డార్క్';

  @override
  String get settingsNightMapTitle => 'నైట్ మ్యాప్ మోడ్';

  @override
  String get settingsNightMapAuto => 'ఆటో (సాయంత్రం 6–ఉదయం 6 IST)';

  @override
  String get settingsNightMapDark => 'ఎల్లప్పుడూ డార్క్';

  @override
  String get settingsNightMapMatch => 'యాప్‌తో సరిపోల్చండి';

  @override
  String get settingsLowDataTitle => 'లో-డేటా మోడ్';

  @override
  String get settingsLowDataSubtitle =>
      'చిన్న 320px చిత్రాలను ఉపయోగించి ప్రీఫెచింగ్ నిలిపివేయండి';

  @override
  String get settingsSectionPrivacy => 'గోప్యత & భద్రత';

  @override
  String get settingsLocationPrecisionTitle => 'డిఫాల్ట్ లొకేషన్ ఖచ్చితత్వం';

  @override
  String get settingsPrecisionApprox =>
      'సుమారు (250–600 మీ · సిఫార్సు చేయబడింది)';

  @override
  String get settingsPrecisionExact => 'ఖచ్చితమైన పిన్';

  @override
  String get settingsShowPhoneTitle => 'ఆమోదించిన డీల్స్‌లో ఫోన్ చూపించు';

  @override
  String get settingsBlockedUsersTitle => 'బ్లాక్ చేసిన యూజర్లు';

  @override
  String get settingsNoBlockedUsers => 'బ్లాక్ చేసిన యూజర్లు లేరు.';

  @override
  String get settingsUnblock => 'అన్‌బ్లాక్';

  @override
  String get settingsSectionNotifications => 'నోటిఫికేషన్‌లు & నిశ్శబ్ద సమయాలు';

  @override
  String get settingsNotifNewMatch => 'కొత్త సేవ్ చేసిన శోధన ఫలితాలు';

  @override
  String get settingsNotifPriceDrop => 'ధర తగ్గుదలలు';

  @override
  String get settingsNotifMessages => 'చాట్ సందేశాలు';

  @override
  String get settingsNotifOffers => 'ఆఫర్‌లు & సందర్శనలు';

  @override
  String get settingsNotifMarketing => 'చిట్కాలు & అప్‌డేట్‌లు';

  @override
  String get settingsQuietHoursTitle =>
      'నిశ్శబ్ద సమయాలు (22:00–07:00 IST · ఫేజ్ 2)';

  @override
  String get settingsSectionLegal => 'చట్టపరమైన & ఫిర్యాదుల అధికారి';

  @override
  String get settingsProhibitedTitle => 'నిషేధిత వస్తువుల విధానం';

  @override
  String get settingsGrievanceTitle => 'ఫిర్యాదుల అధికారి (IT నియమాలు 2021)';

  @override
  String get settingsViewLegalDetails => 'చట్టపరమైన వివరాలు చూడండి';

  @override
  String get settingsSectionAccount => 'మీ డేటా & ఖాతా';

  @override
  String get settingsExportDataTitle => 'నా డేటాను ఎగుమతి చేయండి (DPDP)';

  @override
  String get settingsExportQueued =>
      'డేటా ఎగుమతి అభ్యర్థించబడింది (24 గంటల్లో సిద్ధమవుతుంది).';

  @override
  String get settingsExportReady => 'మీ డేటా ఎగుమతి సిద్ధంగా ఉంది.';

  @override
  String get settingsLogoutTitle => 'లాగ్ అవుట్';

  @override
  String get settingsLogoutAllDevices =>
      'అన్ని పరికరాల నుండి సైన్ అవుట్ చేయండి';

  @override
  String get settingsDeleteAccountTitle => 'ఖాతాను తొలగించండి';

  @override
  String get settingsDeleteAccountWarning =>
      'శాశ్వత తొలగింపును నిర్ధారించడానికి పెద్ద అక్షరాలలో DELETE అని టైప్ చేయండి. దీనిని వెనక్కి తీసుకోలేరు.';

  @override
  String get settingsCancel => 'రద్దు';

  @override
  String get settingsConfirmDelete => 'శాశ్వతంగా తొలగించండి';

  @override
  String get settingsActiveDealConflictTitle => 'యాక్టివ్ డీల్ పురోగతిలో ఉంది';

  @override
  String get settingsSectionSupportAbout => 'మద్దతు & గురించి';

  @override
  String get settingsShareAppTitle => 'Sell-Ox ను షేర్ చేయండి';

  @override
  String get settingsShareAppSubtitle =>
      'స్నేహితులు & పొరుగువారికి యాప్‌ను సిఫార్సు చేయండి';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox ను షేర్ చేయండి';

  @override
  String get settingsShareButtonLabel => 'షేర్';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox ను చూడండి — కేరళ కోసం మ్యాప్-ఫస్ట్ హైపర్‌లోకల్ మార్కెట్‌ప్లేస్! సమీపంలో సురక్షితంగా కొనండి & అమ్మండి: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play లో రేటింగ్ ఇవ్వండి';

  @override
  String get settingsRateAppSubtitle =>
      'చిన్న సమీక్షతో Sell-Ox కు మద్దతు ఇవ్వండి';

  @override
  String get settingsHelpFaqTitle => 'సహాయం & FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'సాధారణ ప్రశ్నలు మరియు శీఘ్ర సమాధానాలు';

  @override
  String get settingsHelpFooterPrompt => 'ఇంకా సహాయం కావాలా?';

  @override
  String get settingsHelpFooterButton =>
      'ఇంకా సహాయం కావాలా? ఫీడ్‌బ్యాక్ పంపండి';

  @override
  String get settingsHelpGrievanceLabel => 'ఫిర్యాదుల అధికారి';

  @override
  String get settingsSendFeedbackTitle => 'ఫీడ్‌బ్యాక్ పంపండి';

  @override
  String get settingsSendFeedbackSubtitle =>
      'బగ్స్, ఆలోచనలు లేదా ప్రశంసలను మా బృందంతో పంచుకోండి';

  @override
  String get settingsFeedbackCategoryLabel => 'వర్గం';

  @override
  String get settingsFeedbackCategoryBug => 'బగ్';

  @override
  String get settingsFeedbackCategoryIdea => 'ఆలోచన';

  @override
  String get settingsFeedbackCategoryPraise => 'ప్రశంస';

  @override
  String get settingsFeedbackCategoryOther => 'ఇతర';

  @override
  String get settingsFeedbackRatingLabel => 'రేటింగ్ (ఐచ్ఛికం)';

  @override
  String get settingsFeedbackMessageHint =>
      'మీ అభిప్రాయాన్ని చెప్పండి (కనీసం 3 అక్షరాలు)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'దయచేసి కనీసం 3 అక్షరాలను నమోదు చేయండి.';

  @override
  String get settingsFeedbackSubmit => 'ఫీడ్‌బ్యాక్ సమర్పించండి';

  @override
  String get settingsFeedbackSuccessTitle => 'ధన్యవాదాలు! ఫీడ్‌బ్యాక్ అందింది.';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox ను మెరుగుపరచడానికి మా బృందం దీనిని సమీక్షిస్తుంది.';

  @override
  String get settingsFeedbackError =>
      'ఫీడ్‌బ్యాక్ పంపలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.';

  @override
  String get settingsFeedbackRateButton => 'Google Play లో రేటింగ్';

  @override
  String get settingsFeedbackDone => 'పూర్తయింది';

  @override
  String get settingsConfirmExitTitle => 'నిష్క్రమించే ముందు నిర్ధారించండి';

  @override
  String get settingsConfirmExitSubtitle =>
      'వెనుకకు నొక్కినప్పుడు నిర్ధారణ డైలాగ్ చూపించు';

  @override
  String get settingsAppVersionTitle => 'యాప్ వెర్షన్';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox నుండి నిష్క్రమించాలా?';

  @override
  String get settingsExitDialogBody =>
      'మీరు యాప్ నుండి నిష్క్రమించాలనుకుంటున్నారా?';

  @override
  String get settingsExitDialogDontAskAgain => 'మళ్లీ అడగవద్దు';

  @override
  String get settingsExitDialogConfirm => 'నిష్క్రమించు';

  @override
  String get settingsMoreLanguages => 'మరిన్ని భాషలు';

  @override
  String get settingsFaq1Q =>
      '1. మ్యాప్ పిన్స్ మరియు గోప్యతా ఆఫ్‌సెట్ ఎలా పనిచేస్తాయి?';

  @override
  String get settingsFaq1A =>
      'డిఫాల్ట్‌గా, మీ ఖచ్చితమైన ఇంటి చిరునామా గోప్యంగా ఉండటానికి లిస్టింగ్‌లు సుమారు లొకేషన్ ఆఫ్‌సెట్ (250–600 మీ) ఉపయోగిస్తాయి. దీనిని మీరు సెట్టింగ్‌లు → గోప్యత & భద్రతలో మార్చుకోవచ్చు.';

  @override
  String get settingsFaq2Q =>
      '2. AI ఫోటో డ్రాఫ్ట్‌తో యాడ్‌ను ఎలా పోస్ట్ చేయాలి?';

  @override
  String get settingsFaq2A =>
      'అమ్మండి ట్యాబ్ నొక్కి, వస్తువు ఫోటోలను తీసి లేదా అప్‌లోడ్ చేసి, AI డ్రాఫ్ట్ నొక్కండి. ప్రచురించే ముందు సమీక్షించుకోవడానికి Sell-Ox శీర్షిక, వర్గం, వివరణ మరియు ధర అంచనాను సూచిస్తుంది.';

  @override
  String get settingsFaq3Q =>
      '3. చాట్ చేయడం, ఆఫర్ చేయడం లేదా SafeMeetSpot సందర్శనను షెడ్యూల్ చేయడం ఎలా?';

  @override
  String get settingsFaq3A =>
      'ఏదైనా లిస్టింగ్‌ను తెరిచి చాట్ నొక్కండి. సంభాషణలో మీరు ధర ఆఫర్ పంపవచ్చు లేదా సమీపంలోని SafeMeetSpot వద్ద సందర్శనను షెడ్యూల్ చేయవచ్చు.';

  @override
  String get settingsFaq4Q =>
      '4. నా ఖాతాను (ఫోన్ / DigiLocker / డీలర్) ఎలా ధృవీకరించాలి?';

  @override
  String get settingsFaq4A =>
      'నేను → ధృవీకరణకు వెళ్లండి. యాడ్స్ పోస్ట్ చేసే ముందు ఫోన్ ధృవీకరణ అవసరం. మీరు ఐచ్ఛికంగా DigiLocker ద్వారా మీ గుర్తింపును ధృవీకరించవచ్చు లేదా డీలర్ బ్యాడ్జ్ కోసం పత్రాలను సమర్పించవచ్చు.';

  @override
  String get settingsFaq5Q =>
      '5. యూజర్ లేదా లిస్టింగ్‌ను రిపోర్ట్ లేదా బ్లాక్ చేయడం ఎలా?';

  @override
  String get settingsFaq5A =>
      'లిస్టింగ్ లేదా చాట్ మెనూ (⋮) తెరిచి రిపోర్ట్ లేదా బ్లాక్ ఎంచుకోండి. సెట్టింగ్‌లు → గోప్యత & భద్రత → బ్లాక్ చేసిన యూజర్లలో ఎప్పుడైనా అన్‌బ్లాక్ చేయవచ్చు.';

  @override
  String get settingsFaq6Q =>
      '6. రెఫరల్ క్రెడిట్‌లతో లిస్టింగ్‌ను బూస్ట్ చేయడం ఎలా?';

  @override
  String get settingsFaq6A =>
      'నేను → రెఫర్ & ఉచిత బూస్ట్‌ల నుండి మీ ఆహ్వాన కోడ్‌ను షేర్ చేయండి. స్నేహితులు చేరి ధృవీకరించినప్పుడు, మీ లిస్టింగ్‌లను బూస్ట్ చేయడానికి క్రెడిట్‌లను సంపాదిస్తారు.';

  @override
  String get settingsFaq7Q =>
      '7. నా ఖాతా మరియు డేటాను ఎలా ఎగుమతి లేదా తొలగించాలి?';

  @override
  String get settingsFaq7A =>
      'సెట్టింగ్‌లు → మీ డేటా & ఖాతాకు వెళ్లండి. మీరు DPDP డేటా ఎగుమతిని అభ్యర్థించవచ్చు లేదా DELETE అని టైప్ చేసి మీ ఖాతాను శాశ్వతంగా తొలగించవచ్చు.';

  @override
  String get settingsFaq8Q => '8. యాప్ భాషను ఎలా మార్చాలి?';

  @override
  String get settingsFaq8A =>
      'సెట్టింగ్‌లు → భాష & ప్రాంతం తెరిచి భాషలను తక్షణమే మార్చుకోవచ్చు. మరిన్ని భారతీయ భాషలు త్వరలో రాబోతున్నాయి.';

  @override
  String get settingsFaq9Q =>
      '9. బ్రోకర్లు మరియు డీలర్లకు ఏ ఫీచర్లు అందుబాటులో ఉన్నాయి?';

  @override
  String get settingsFaq9A =>
      'ధృవీకరించబడిన డీలర్లు అధిక యాక్టివ్ లిస్టింగ్ పరిమితి, బ్యాచ్ డ్రాఫ్ట్ అప్‌లోడ్‌లు, ప్రొఫైల్‌పై డీలర్ బ్యాడ్జ్ మరియు ఇన్వెంటరీ నిర్వహణ సాధనాలను పొందుతారు.';

  @override
  String get settingsFaq10Q => '10. ఫిర్యాదుల అధికారిని ఎలా సంప్రదించాలి?';

  @override
  String settingsFaq10A(String email) {
    return 'IT నియమాలు 2021 ప్రకారం, మీరు మా ఫిర్యాదుల అధికారికి నేరుగా $email కు ఇమెయిల్ చేయవచ్చు. మేము 24 గంటల్లో స్పందించి 15 రోజుల్లో పరిష్కరిస్తాము.';
  }

  @override
  String get settingsQuietHoursIstTitle => 'నిశ్శబ్ద సమయాలు (IST)';

  @override
  String get settingsQuietHoursDisabled => 'నిలిపివేయబడింది';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'ప్రారంభం: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'ముగింపు: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode నోటిఫికేషన్‌లు ఎల్లప్పుడూ నిశ్శబ్ద సమయాలను దాటవేస్తాయి.';
  }

  @override
  String get settingsLowDataModeTileTitle => 'లో-డేటా మోడ్';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'మొబైల్ డేటా ఆదా చేయడానికి చిన్న thumb_320 చిత్ర ప్రివ్యూలను ఉపయోగించండి.';

  @override
  String get shellExitDialogTitle => 'Sell-Ox నుండి నిష్క్రమించాలా?';

  @override
  String get shellExitDialogBody =>
      'మీరు యాప్ నుండి నిష్క్రమించాలనుకుంటున్నారా?';

  @override
  String get shellExitDialogDontAsk => 'మళ్లీ అడగవద్దు';

  @override
  String get shellExitDialogCancel => 'రద్దు';

  @override
  String get shellExitDialogConfirm => 'నిష్క్రమించు';

  @override
  String get shellExitBackAgainHint =>
      'నిష్క్రమించడానికి మళ్లీ వెనుకకు నొక్కండి';

  @override
  String get shellModePickerTitle => 'మార్కెట్‌ప్లేస్ మోడ్ ఎంచుకోండి';

  @override
  String get shellComingSoon => 'త్వరలో వస్తోంది';

  @override
  String get shellComingSoonTag => 'త్వరలో వస్తోంది';

  @override
  String shellRadiusKmShort(int km) {
    return '$km KM';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, డిఫాల్ట్ పరిధి $km KM';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, త్వరలో వస్తోంది';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'ప్రస్తుత మోడ్: $modeLabel. వర్గ మోడ్ మార్చడానికి నొక్కండి';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI అసిస్టెంట్';

  @override
  String get shellNotificationsLabel => 'నోటిఫికేషన్‌లు';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'నోటిఫికేషన్‌లు, $count చదవనివి';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label ట్యాబ్';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label ట్యాబ్, $count చదవని సందేశాలు';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label ట్యాబ్, పెండింగ్ ధృవీకరణ లేదా చర్య';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'లిస్టింగ్ సృష్టించండి ($label)';
  }

  @override
  String get shellFiltersTitle => 'ఫిల్టర్లు';

  @override
  String get shellFiltersReset => 'రీసెట్';

  @override
  String shellFiltersShowCount(int count) {
    return '$count లిస్టింగ్‌లను చూపించు';
  }

  @override
  String get shellFiltersApply => 'ఫిల్టర్లను వర్తింపజేయండి';

  @override
  String get shellFiltersEmpty => 'ఈ వర్గానికి అదనపు ఫిల్టర్లు లేవు.';

  @override
  String get shellPlotAreaLabel => 'ప్లాట్ వైశాల్యం';

  @override
  String get shellUnitCentsSuffix => ' (centలు)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'అవును · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'అద్భుతం';

  @override
  String get shellFairPriceGreat => 'అద్భుతమైన డీల్';

  @override
  String get shellFairPriceFairCompact => 'సరైనది';

  @override
  String get shellFairPriceFair => 'సరైన ధర';

  @override
  String get shellFairPriceHighCompact => 'ఎక్కువ';

  @override
  String get shellFairPriceHigh => 'కొంచెం ఎక్కువ';

  @override
  String get shellFairPriceOverpriced => 'చాలా ఎక్కువ ధర';

  @override
  String get shellFairPriceUnknownCompact => 'అంచనా లేదు';

  @override
  String get shellFairPriceUnknown => 'అంచనా లేదు';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'సరైన ధర అంచనా: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'అప్‌డేట్ అవసరం';

  @override
  String get shellForceUpdateBody =>
      'యాప్‌ను ఉపయోగించడం కొనసాగించడానికి దయచేసి Google Play లో Sell-Ox ను తాజా వెర్షన్‌కు అప్‌డేట్ చేయండి.';

  @override
  String get shellForceUpdateButton => 'Google Play లో అప్‌డేట్';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'తాజా వెర్షన్: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'మొత్తం $price';
  }

  @override
  String get shellWatchlistRemove => 'వాచ్‌లిస్ట్ నుండి తీసివేయండి';

  @override
  String get shellWatchlistAdd => 'వాచ్‌లిస్ట్‌లో సేవ్ చేయండి';

  @override
  String get shellListingReserved => 'రిజర్వ్ చేయబడింది';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age క్రితం అప్‌డేట్';
  }

  @override
  String get shellPricePinWithBoundary => 'ప్లాట్ సరిహద్దుతో';

  @override
  String get shellPricePinPromoted => 'ప్రమోటెడ్';

  @override
  String get shellSafetyReport => 'రిపోర్ట్';

  @override
  String get shellSafetyDismissTooltip => 'హెచ్చరికను తీసివేయండి';

  @override
  String get shellSafetyPrefixInfo => 'భద్రతా చిట్కా';

  @override
  String get shellSafetyPrefixWarning => 'భద్రతా జాగ్రత్త';

  @override
  String get shellSafetyPrefixDanger => 'భద్రతా హెచ్చరిక';

  @override
  String get shellSelectOptionPlaceholder => 'ఎంపికను ఎంచుకోండి';

  @override
  String get shellSelectDatePlaceholder => 'తేదీని ఎంచుకోండి';

  @override
  String get shellAiSuggestedBadge => 'AI సూచించింది';

  @override
  String get shellSearchEllipsisHint => 'వెతకండి...';

  @override
  String get shellReferralPrompt => 'రెఫరల్ కోడ్ ఉందా?';

  @override
  String get shellReferralCodeLabel => 'రెఫరల్ కోడ్';

  @override
  String get verificationAppBarTitle => 'ధృవీకరణ & నమ్మకం';

  @override
  String get verificationRequiredForSellBanner =>
      'లిస్టింగ్‌లను ప్రచురించడానికి మరియు చాట్‌లను ప్రారంభించడానికి మీ మొబైల్ నంబర్‌ను ఒకసారి ధృవీకరించండి.';

  @override
  String get verificationTrustScoreTitle => 'నమ్మకం స్కోర్';

  @override
  String get verificationUnlockedTitle => 'అన్‌లాక్ చేసిన అధికారాలు';

  @override
  String get verificationUnlockedPhone =>
      '20 లిస్టింగ్‌లను ప్రచురించండి · చాట్‌లు ప్రారంభించండి · రీడ్-ఓన్లీ PATలు సృష్టించండి';

  @override
  String get verificationUnlockedBasic =>
      'వస్తువులను బ్రౌజ్ & సేవ్ చేయండి (అమ్మడానికి & చాట్ చేయడానికి ఫోన్ ధృవీకరించండి)';

  @override
  String get verificationPhoneTitle => 'మొబైల్ నంబర్';

  @override
  String get verificationPhoneSubtitle =>
      'అమ్మకం & సందేశాల కోసం అవసరం (Google యూజర్లకు OTP లింక్)';

  @override
  String get verificationVerifyPhoneCta => 'ఫోన్ ధృవీకరణ';

  @override
  String get verificationEmailTitle => 'ఇమెయిల్ చిరునామా';

  @override
  String get verificationEmailSubtitle => '+5 నమ్మకం స్కోర్ & ఖాతా పునరుద్ధరణ';

  @override
  String get verificationVerifyEmailCta => 'OTP ద్వారా ఇమెయిల్';

  @override
  String get verificationGovtIdTitle => 'ప్రభుత్వ ID (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / పాస్‌పోర్ట్ (+20 నమ్మకం స్కోర్). అసలు IDలు ఎప్పుడూ నిల్వ చేయబడవు.';

  @override
  String get verificationDealerGstTitle => 'డీలర్ GST';

  @override
  String get verificationDealerGstSubtitle =>
      'ప్రో స్టోర్‌ఫ్రంట్ బ్యాడ్జ్ & 200 యాక్టివ్ లిస్టింగ్ పరిమితి';

  @override
  String get verificationPhase3ComingSoon => 'ఫేజ్ 3 లో వస్తోంది';

  @override
  String get verificationStatusVerified => 'ధృవీకరించబడింది';

  @override
  String get verificationStatusPending => 'పెండింగ్‌లో';

  @override
  String get verificationStatusRejected => 'తిరస్కరించబడింది';

  @override
  String get verificationStatusUnverified => 'ధృవీకరించబడలేదు';

  @override
  String get verificationSendOtp => 'OTP పంపండి';

  @override
  String get verificationVerifyOtp => 'కోడ్ ధృవీకరించండి';

  @override
  String get verificationOtpHint => '6-అంకెల OTP';

  @override
  String verificationResendIn(int sec) {
    return '$secసె లో మళ్లీ పంపండి';
  }

  @override
  String get verificationResend => 'OTP మళ్లీ పంపండి';

  @override
  String get verificationEmailVerifiedSuccess =>
      'ఇమెయిల్ విజయవంతంగా ధృవీకరించబడింది!';

  @override
  String get verificationPhoneVerifiedSuccess => 'ఫోన్ నంబర్ ధృవీకరించబడింది!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count ప్రయత్నాలు మిగిలి ఉన్నాయి';
  }

  @override
  String get verificationKycStartError =>
      'KYC ధృవీకరణ ప్రారంభించలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.';

  @override
  String get verificationKycBrowserError =>
      'ధృవీకరణ బ్రౌజర్‌ను తెరవలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.';

  @override
  String get verificationManualReviewSubmitted =>
      'ధృవీకరణ అభ్యర్థన సమర్పించబడింది — సమీక్షలో ఉంది. ఆమోదించిన తర్వాత మీకు తెలియజేస్తాము.';

  @override
  String get verificationDealerSubmitted =>
      'డీలర్ ధృవీకరణ సమర్పించబడింది — సమీక్షలో ఉంది.';

  @override
  String get verificationDealerResubmit => 'మళ్లీ సమర్పించండి';

  @override
  String get verificationDealerVerifyCta => 'డీలర్ ధృవీకరణ';

  @override
  String get verificationRetry => 'మళ్లీ ప్రయత్నించండి';

  @override
  String get verificationChangeEmail => 'ఇమెయిల్ మార్చండి';

  @override
  String get verificationChangeNumber => 'నంబర్ మార్చండి';

  @override
  String get verificationDealerSheetTitle => 'డీలర్ GST / RERA ధృవీకరణ';

  @override
  String get verificationDealerSheetSubtitle =>
      'ప్రో స్టోర్‌ఫ్రంట్ బ్యాడ్జ్ మరియు అధిక లిస్టింగ్ పరిమితులను అన్‌లాక్ చేయడానికి మీ వ్యాపార వివరాలను సమర్పించండి.';

  @override
  String get verificationDealerBusinessNameLabel => 'వ్యాపారం పేరు *';

  @override
  String get verificationDealerBusinessNameHint =>
      'ఉదా. కొచ్చి మోటార్స్ ప్రైవేట్ లిమిటెడ్';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (ఐచ్ఛికం)';

  @override
  String get verificationDealerGstinHelper =>
      '15-అక్షరాల GSTIN ఫార్మాట్ (ఉదా. 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA రిజిస్ట్రేషన్ ID (ఐచ్ఛికం)';

  @override
  String get verificationDealerSubmitting => 'సమర్పిస్తోంది...';

  @override
  String get verificationDealerSubmitCta => 'సమర్పించండి';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'డ్రైవింగ్ లైసెన్స్';

  @override
  String get verificationDocPassport => 'పాస్‌పోర్ట్';

  @override
  String get verificationIdVerifiedBadge => 'ID ధృవీకరించబడింది';

  @override
  String get verificationGovtIdSemantic => 'ప్రభుత్వ ID KYC ధృవీకరణ';

  @override
  String get verificationGovtIdCardTitle => 'ప్రభుత్వ ID KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox అసలు ఆధార్ లేదా PAN నంబర్లను ఎప్పుడూ సేకరించదు లేదా నిల్వ చేయదు. ధృవీకరణ బాహ్య టోకనైజ్డ్ KYC సెషన్ ద్వారా జరుగుతుంది.';

  @override
  String get verificationMaskedIdLabel => 'మాస్క్ చేసిన ID';

  @override
  String get verificationTokenRefLabel => 'టోకెన్ రిఫరెన్స్';

  @override
  String get verificationResumeKycSession => 'టోకనైజ్డ్ KYC సెషన్ కొనసాగించండి';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc ద్వారా ధృవీకరించండి';
  }
}
