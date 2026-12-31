// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Gujarati (`gu`).
class AppLocalizationsGu extends AppLocalizations {
  AppLocalizationsGu([String locale = 'gu']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'સ્થાનિક નકશા-આધારિત બજાર';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'શોધો';

  @override
  String get navBrowse => 'બ્રાઉઝ';

  @override
  String get navSell => 'વેચો';

  @override
  String get navDeals => 'ડીલ્સ';

  @override
  String get navMe => 'હું';

  @override
  String get modeAll => 'બધી વસ્તુઓ';

  @override
  String get modeRealEstate => 'રિયલ એસ્ટેટ';

  @override
  String get modeMotors => 'વાહનો';

  @override
  String get modeGadgets => 'મોબાઇલ અને ગેજેટ્સ';

  @override
  String get modeAppliances => 'ઘરગથ્થુ ઉપકરણો';

  @override
  String get modeFurniture => 'ફર્નિચર અને ઘર';

  @override
  String get modeFashion => 'ફેશન અને લાઇફસ્ટાઇલ';

  @override
  String get modeHobbies => 'શોખ, પુસ્તકો અને રમતો';

  @override
  String get modePets => 'પાળતુ પ્રાણી અને સામાન';

  @override
  String get modeCommercial => 'વ્યાવસાયિક અને ઔદ્યોગિક';

  @override
  String get modeFree => 'મફત';

  @override
  String get actionRetry => 'ફરી પ્રયાસ કરો';

  @override
  String get actionCancel => 'રદ કરો';

  @override
  String get actionConfirm => 'ખાતરી કરો';

  @override
  String get actionSave => 'સાચવો';

  @override
  String get actionApply => 'લાગુ કરો';

  @override
  String get actionReset => 'બધું રીસેટ કરો';

  @override
  String get actionClose => 'બંધ કરો';

  @override
  String get actionBack => 'પાછળ';

  @override
  String get actionNext => 'આગળ';

  @override
  String get actionContinue => 'ચાલુ રાખો';

  @override
  String get actionSearch => 'શોધો';

  @override
  String get actionFilter => 'ફિલ્ટર';

  @override
  String get actionSort => 'ક્રમબદ્ધ કરો';

  @override
  String get actionShare => 'શેર કરો';

  @override
  String get actionReport => 'રિપોર્ટ કરો';

  @override
  String get actionApprove => 'મંજૂર કરો';

  @override
  String get actionReject => 'નકારો';

  @override
  String get actionListView => 'યાદી દૃશ્ય';

  @override
  String get actionMapView => 'નકશા દૃશ્ય';

  @override
  String get searchPlaceholder =>
      '\'activa kazhakootam\' અથવા \'വീട് കഴക്കൂട്ടം\' શોધો';

  @override
  String get searchThisArea => 'આ વિસ્તારમાં શોધો';

  @override
  String get verdictGreatDeal => 'શ્રેષ્ઠ ડીલ';

  @override
  String get verdictFairPrice => 'યોગ્ય કિંમત';

  @override
  String get verdictAboveMarket => 'બજાર કરતાં વધુ';

  @override
  String get verdictOverpriced => 'વધુ પડતી કિંમત';

  @override
  String get verdictUnknown => 'અંદાજ નથી';

  @override
  String get badgePromoted => 'પ્રમોટેડ';

  @override
  String get badgeVerified => 'ચકાસાયેલ';

  @override
  String get badgeTakenInApp => 'Sell-Ox માં લીધેલો ફોટો';

  @override
  String get badgeNegotiable => 'વાટાઘાટ શક્ય';

  @override
  String get priceFree => 'મફત';

  @override
  String get pricePerMonthSuffix => '/મહિનો';

  @override
  String get pricePerCentSuffix => '/સેન્ટ';

  @override
  String get pricePerSqftSuffix => '/ચો.ફૂટ';

  @override
  String get pricePerAcreSuffix => '/એકર';

  @override
  String distanceMeters(int meters) {
    return '$meters મી';
  }

  @override
  String distanceKilometers(String km) {
    return '$km કિમી';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km કિમી ત્રિજ્યા';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'અંદાજિત વિસ્તાર (~$meters મી)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'દૃશ્યમાં $count લિસ્ટિંગ',
      one: 'દૃશ્યમાં 1 લિસ્ટિંગ',
      zero: 'દૃશ્યમાં કોઈ લિસ્ટિંગ નથી',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'હમણાં જ';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes મિનિટ પહેલાં';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours કલાક પહેલાં';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days દિવસ પહેલાં';
  }

  @override
  String get statusOfflineBanner =>
      'તમે ઓફલાઇન છો. સાચવેલા લિસ્ટિંગ બતાવી રહ્યા છીએ.';

  @override
  String get errorGeneric => 'કંઈક ખોટું થયું. કૃપા કરીને ફરી પ્રયાસ કરો.';

  @override
  String get errorNetwork =>
      'કનેક્ટ થઈ શકતું નથી. તમારું ઇન્ટરનેટ કનેક્શન તપાસો.';

  @override
  String get errorUnauthorized => 'ચાલુ રાખવા માટે કૃપા કરીને સાઇન ઇન કરો.';

  @override
  String get errorNotFound => 'વિનંતી કરેલી વસ્તુ મળી શકી નથી.';

  @override
  String get errorRateLimited =>
      'ઘણી બધી વિનંતીઓ. કૃપા કરીને થોડી વાર રાહ જુઓ.';

  @override
  String get splashContinueOffline => 'ઓફલાઇન ચાલુ રાખો';

  @override
  String get splashContinueAsGuest => 'મહેમાન તરીકે ચાલુ રાખો';

  @override
  String get splashTakingLonger =>
      'કનેક્ટ થવામાં સામાન્ય કરતાં વધુ સમય લાગી રહ્યો છે';

  @override
  String get forceUpdateTitle => 'અપડેટ જરૂરી છે';

  @override
  String get forceUpdateBody =>
      'બજારનો સુરક્ષિત ઉપયોગ ચાલુ રાખવા માટે Sell-Ox નું નવું વર્ઝન જરૂરી છે.';

  @override
  String get forceUpdateButton => 'એપ અપડેટ કરો';

  @override
  String get suspendedTitle => 'ખાતું સસ્પેન્ડ થયેલ છે';

  @override
  String get suspendedBody =>
      'તમારું ખાતું અસ્થાયી રૂપે સસ્પેન્ડ કરવામાં આવ્યું છે. જો તમને લાગે કે આ ભૂલ છે, તો અમારા ફરિયાદ અધિકારીનો સંપર્ક કરો.';

  @override
  String get suspendedContactGrievance => 'ફરિયાદ અધિકારીનો સંપર્ક કરો';

  @override
  String get suspendedBackToGuest => 'મહેમાન તરીકે બ્રાઉઝ કરો';

  @override
  String get onboardingSkip => 'છોડો';

  @override
  String get onboardingLanguageTitle => 'તમારી ભાષા પસંદ કરો';

  @override
  String get onboardingLanguageSubtitle =>
      'તમે સેટિંગ્સમાં આને ગમે ત્યારે બદલી શકો છો.';

  @override
  String get onboardingLocationTitle => 'તમારી નજીકના લિસ્ટિંગ શોધો';

  @override
  String get onboardingLocationSubtitle =>
      'ફોરગ્રાઉન્ડ-ઓન્લી લોકેશન તમારી આસપાસ 5–15 કિમીના લિસ્ટિંગ બતાવે છે. બેકગ્રાઉન્ડમાં ક્યારેય ટ્રેક થતું નથી.';

  @override
  String get onboardingAllowLocation => 'લોકેશનની મંજૂરી આપો';

  @override
  String get onboardingUseDefaultArea => 'ડિફોલ્ટ શહેર વાપરો (બેંગલુરુ)';

  @override
  String get onboardingLocalitySearchHint =>
      'શહેર અથવા વિસ્તાર શોધો (દા.ત. બેંગલુરુ, કોચી)';

  @override
  String get onboardingLocationDenied =>
      'લોકેશન પરવાનગી મળી નથી. નીચે તમારું શહેર પસંદ કરો અથવા ડિફોલ્ટ વિસ્તાર સાથે ચાલુ રાખો.';

  @override
  String get onboardingLocationOpenSettings => 'એપ સેટિંગ્સ ખોલો';

  @override
  String get onboardingLocationOffline =>
      'ઓફલાઇન — કેરળના ઝડપી વિસ્તારો બતાવેલ છે';

  @override
  String get onboardingLocationEmpty =>
      'કોઈ મેળ ખાતો વિસ્તાર મળ્યો નથી. \'બેંગલુરુ\', \'મુંબઈ\' અથવા \'કોચી\' અજમાવો.';

  @override
  String get onboardingModesTitle => 'આજે તમે શું શોધી રહ્યા છો?';

  @override
  String get onboardingModesSubtitle =>
      'તમારી હોમ સ્ક્રીનને વ્યક્તિગત કરવા માટે એક કે વધુ શ્રેણીઓ પસંદ કરો.';

  @override
  String get onboardingAiTitle => 'તમારા AI સહાયકને કનેક્ટ કરો';

  @override
  String get onboardingAiSubtitle =>
      'MCP દ્વારા Claude, Gemini, ChatGPT અથવા Cursor માંથી લિસ્ટિંગ શોધો, કિંમતોની તુલના કરો અને અલર્ટ મેળવો.';

  @override
  String get onboardingSignInConnectAi => 'સાઇન ઇન અને AI કનેક્ટ કરો';

  @override
  String get onboardingStartExploring => 'શોધવાનું શરૂ કરો';

  @override
  String get authSignInTitle => 'Sell-Ox માં સાઇન ઇન કરો';

  @override
  String get authSignInSubtitle =>
      'ચાલુ રાખવા માટે તમારા ફોન નંબર અથવા Google થી ચકાસણી કરો.';

  @override
  String get authReasonDeals =>
      'તમારો નંબર શેર કર્યા વિના સુરક્ષિત ચેટ કરવા માટે સાઇન ઇન કરો.';

  @override
  String get authReasonSell => 'લિસ્ટિંગ પોસ્ટ કરવા માટે તમારો નંબર ચકાસો.';

  @override
  String get authReasonDefault =>
      'વસ્તુઓ સાચવવા, ચેટ કરવા અને ઓફર આપવા માટે સાઇન ઇન કરો.';

  @override
  String get authMobileNumberLabel => 'મોબાઇલ નંબર';

  @override
  String get authMobileNumberHint => '10-અંકનો મોબાઇલ નંબર';

  @override
  String get authMobileNumberInvalid => 'માન્ય મોબાઇલ નંબર દાખલ કરો.';

  @override
  String get authSendOtp => '6-અંકનો OTP મોકલો';

  @override
  String get authSendingOtp => 'કોડ મોકલાઈ રહ્યો છે...';

  @override
  String get authOr => 'અથવા';

  @override
  String get authContinueWithGoogle => 'Google સાથે ચાલુ રાખો';

  @override
  String get authGoogleUnavailable => 'આ બિલ્ડમાં Google સાઇન-ઇન ગોઠવેલ નથી.';

  @override
  String get authDpdpNotice =>
      'ચાલુ રાખીને, તમે Sell-Ox ની શરતો અને ગોપનીયતા નીતિ (DPDP કાયદાને અનુરૂપ) સાથે સંમત થાઓ છો.';

  @override
  String get authOtpTitle => 'તમારો નંબર ચકાસો';

  @override
  String authOtpSentTo(String phone) {
    return '$phone પર મોકલેલો 6-અંકનો કોડ દાખલ કરો';
  }

  @override
  String get authOtpVerifyButton => 'ચકાસો અને ચાલુ રાખો';

  @override
  String get authOtpVerifying => 'ચકાસણી થઈ રહી છે...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds સેકન્ડમાં OTP ફરી મોકલો';
  }

  @override
  String get authOtpResendButton => 'OTP ફરી મોકલો';

  @override
  String authOtpExpiresIn(String time) {
    return 'કોડ $time માં સમાપ્ત થશે';
  }

  @override
  String get authOtpExpired =>
      'OTP સમાપ્ત થઈ ગયો છે. કૃપા કરીને નવો કોડ માંગો.';

  @override
  String get authOtpInvalid => 'ખોટો કોડ. કૃપા કરીને ફરી પ્રયાસ કરો.';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'ખોટો કોડ. $remaining પ્રયાસ બાકી છે.';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'ઘણા બધા OTP પ્રયાસો. $seconds સેકન્ડમાં ફરી પ્રયાસ કરો અથવા Google નો ઉપયોગ કરો.';
  }

  @override
  String get authUseGoogleInstead => 'તેના બદલે Google સાઇન-ઇન વાપરો';

  @override
  String get authNoInternet =>
      'ઇન્ટરનેટ કનેક્શન નથી. સાઇન ઇન કરવા માટે કનેક્ટ કરો.';

  @override
  String get placeholderComingSoon => 'આ તબક્કામાં ટૂંક સમયમાં આવી રહ્યું છે.';

  @override
  String get navExploreSemantic => 'શોધ નકશા ટેબ';

  @override
  String get navBrowseSemantic => 'બ્રાઉઝ યાદી ટેબ';

  @override
  String get navSellSemantic => 'લિસ્ટિંગ બનાવો (વેચો)';

  @override
  String get navDealsSemantic => 'ડીલ્સ ટેબ';

  @override
  String get navMeSemantic => 'હું પ્રોફાઇલ ટેબ';

  @override
  String get actionEdit => 'સંપાદિત કરો';

  @override
  String get actionDelete => 'કાઢી નાખો';

  @override
  String get actionViewAll => 'બધું જુઓ';

  @override
  String get actionChat => 'ચેટ';

  @override
  String get actionMakeOffer => 'ઓફર આપો';

  @override
  String get actionClear => 'સાફ કરો';

  @override
  String get actionDone => 'પૂર્ણ';

  @override
  String get actionCopy => 'કોપી કરો';

  @override
  String get actionCopied => 'કોપી થઈ ગયું';

  @override
  String get actionSignIn => 'સાઇન ઇન';

  @override
  String get actionSignOut => 'સાઇન આઉટ';

  @override
  String get statusLoading => 'લોડ થઈ રહ્યું છે...';

  @override
  String get statusEmpty => 'હજી બતાવવા માટે કંઈ નથી';

  @override
  String get statusOfflineShort => 'ઓફલાઇન';

  @override
  String get statusDraft => 'ડ્રાફ્ટ';

  @override
  String get statusSold => 'વેચાઈ ગયું';

  @override
  String get statusReserved => 'આરક્ષિત';

  @override
  String get statusExpired => 'સમાપ્ત';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count ન વાંચેલા સંદેશા',
      one: '1 ન વાંચેલો સંદેશો',
      zero: 'કોઈ ન વાંચેલા સંદેશા નથી',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count બાકી મંજૂરીઓ',
      one: '1 બાકી મંજૂરી',
      zero: 'કોઈ બાકી મંજૂરી નથી',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count ફોટા',
      one: '1 ફોટો',
      zero: 'કોઈ ફોટા નથી',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI ક્રિયા મંજૂરીઓ';

  @override
  String get agentActionsSubtitle =>
      'તમારા કનેક્ટેડ AI સહાયક દ્વારા વિનંતી કરાયેલી ક્રિયાઓની સમીક્ષા કરો અને મંજૂર કરો.';

  @override
  String get assistantTitle => 'Sell-Ox સહાયક';

  @override
  String get assistantSubtitle =>
      'લિસ્ટિંગ શોધવા, કિંમતોની તુલના કરવા અથવા અલર્ટ સેટ કરવા અંગ્રેજી અથવા મલયાલમમાં પૂછો.';

  @override
  String get searchImageTitle => 'વિઝ્યુઅલ શોધ';

  @override
  String get searchImageSubtitle =>
      'નજીકના સમાન લિસ્ટિંગ શોધવા ફોટો લો અથવા પસંદ કરો.';

  @override
  String get sellVerifyPhonePrompt =>
      'લિસ્ટિંગ પોસ્ટ કરતા પહેલાં તમારો ફોન નંબર ચકાસો.';

  @override
  String get offerTitle => 'ઓફર્સ';

  @override
  String get offerSendTitle => 'ઓફર આપો';

  @override
  String get offerCounterTitle => 'કાઉન્ટર ઓફર';

  @override
  String get offerAmountLabel => 'ઓફર રકમ (₹)';

  @override
  String get offerAmountHint => 'તમારી ઓફર કિંમત દાખલ કરો';

  @override
  String get offerAmountInvalid => 'માન્ય ઓફર રકમ દાખલ કરો.';

  @override
  String get offerMessageHint => 'વેચનાર માટે વૈકલ્પિક નોંધ';

  @override
  String get offerSubmitButton => 'ઓફર મોકલો';

  @override
  String get offerCounterButton => 'કાઉન્ટર';

  @override
  String get offerAcceptButton => 'ઓફર સ્વીકારો';

  @override
  String get offerRejectButton => 'ઓફર નકારો';

  @override
  String get offerWithdrawButton => 'ઓફર પાછી ખેંચો';

  @override
  String get offerStatusPending => 'બાકી';

  @override
  String get offerStatusAccepted => 'સ્વીકૃત';

  @override
  String get offerStatusRejected => 'નકારાયેલ';

  @override
  String get offerStatusCountered => 'કાઉન્ટર કરેલ';

  @override
  String get offerStatusWithdrawn => 'પાછી ખેંચેલ';

  @override
  String get offerStatusExpired => 'સમાપ્ત';

  @override
  String offerExpiresIn(String time) {
    return 'ઓફર $time માં સમાપ્ત થશે';
  }

  @override
  String get offerSentConfirmation => 'વેચનારને ઓફર મોકલવામાં આવી છે.';

  @override
  String get offerAcceptedConfirmation =>
      'ઓફર સ્વીકારાઈ છે. ચેટમાં સુરક્ષિત રીતે પિકઅપની ગોઠવણ કરો.';

  @override
  String get offerEmptyState => 'હજી કોઈ ઓફર નથી.';

  @override
  String get fairPriceTitle => 'યોગ્ય-કિંમત અંદાજ';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'સામાન્ય શ્રેણી: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'બજાર મધ્યક: $median';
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
      other: '$count તુલનાત્મક લિસ્ટિંગ પર આધારિત',
      one: '1 તુલનાત્મક લિસ્ટિંગ પર આધારિત',
      zero: 'કોઈ તુલનાત્મક લિસ્ટિંગ નથી',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'વિશ્વસનીય અંદાજ માટે નજીકનો પૂરતો ડેટા નથી.';

  @override
  String get fairPriceDisclaimer =>
      'અંદાજો નજીકના તાજેતરના સમાન લિસ્ટિંગ પર આધારિત છે અને સ્થિતિ મુજબ બદલાઈ શકે છે.';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'બજાર મધ્યક કરતાં $percent% ઓછું';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'બજાર મધ્યક કરતાં $percent% વધુ';
  }

  @override
  String get assistantInputHint => 'અંગ્રેજી અથવા મલયાલમમાં કંઈપણ પૂછો...';

  @override
  String get assistantSendSemantic => 'સહાયકને સંદેશ મોકલો';

  @override
  String get assistantThinking => 'વિચારી રહ્યો છે...';

  @override
  String get assistantClearChat => 'ચેટ સાફ કરો';

  @override
  String get assistantError =>
      'સહાયક અત્યારે જવાબ આપી શક્યો નથી. કૃપા કરીને ફરી પ્રયાસ કરો.';

  @override
  String get assistantWelcome =>
      'નમસ્તે! હું નજીકના લિસ્ટિંગ શોધી શકું છું, યોગ્ય કિંમતો તપાસી શકું છું અથવા તમારા માટે અલર્ટ સેટ કરી શકું છું.';

  @override
  String get assistantSuggestionNearby => 'નજીકના સ્કૂટર શોધો';

  @override
  String get assistantSuggestionFairPrice => 'શું આ કિંમત યોગ્ય છે?';

  @override
  String get assistantSuggestionAlert => 'કિંમત ઘટે ત્યારે મને અલર્ટ કરો';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count મેળ ખાતા લિસ્ટિંગ મળ્યા',
      one: '1 મેળ ખાતું લિસ્ટિંગ મળ્યું',
      zero: 'કોઈ મેળ ખાતું લિસ્ટિંગ મળ્યું નથી',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'મંજૂરીની રાહ જોવાઈ રહી છે';

  @override
  String get agentActionStatusApproved => 'મંજૂર';

  @override
  String get agentActionStatusRejected => 'નકારાયેલ';

  @override
  String get agentActionStatusExpired => 'સમાપ્ત';

  @override
  String get agentActionStatusExecuted => 'પૂર્ણ';

  @override
  String get agentActionConfirmApprove => 'શું આ AI ક્રિયાને મંજૂર કરવી છે?';

  @override
  String get agentActionConfirmReject => 'શું આ AI ક્રિયાને નકારવી છે?';

  @override
  String get agentActionEmpty => 'તમારી મંજૂરીની રાહ જોતી કોઈ AI ક્રિયા નથી.';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName દ્વારા વિનંતી';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time માં સમાપ્ત થશે';
  }

  @override
  String get agentActionHitlNotice =>
      'કનેક્ટેડ AI સહાયકો તરફથી લખવાની ક્રિયાઓ માટે હંમેશા તમારી મેન્યુઅલ મંજૂરી જરૂરી છે.';

  @override
  String get boostTitle => 'લિસ્ટિંગ બૂસ્ટ કરો';

  @override
  String get boostSubtitle =>
      'પ્રમોટેડ પ્લેસમેન્ટ દ્વારા નજીકના વધુ ખરીદદારો સુધી પહોંચો.';

  @override
  String get boostPlan3Days => '3-દિવસનું બૂસ્ટ';

  @override
  String get boostPlan7Days => '7-દિવસનું બૂસ્ટ';

  @override
  String get boostPlanTop7Days => 'ટોપ સ્લોટ (7 દિવસ)';

  @override
  String get boostCheckoutCta => 'ચુકવણી માટે આગળ વધો';

  @override
  String get boostActiveLabel => 'બૂસ્ટ સક્રિય';

  @override
  String boostExpiresOn(String date) {
    return 'બૂસ્ટ $date ના રોજ સમાપ્ત થશે';
  }

  @override
  String get boostFairnessCapNote =>
      'નિષ્પક્ષતા મર્યાદા: દરેક પેજ પર વધુમાં વધુ 2 પ્રમોટેડ લિસ્ટિંગ.';

  @override
  String get nudgePriceDropTitle => 'સૂચવેલ કિંમત ઘટાડો';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'નજીકના વધુ ખરીદદારોને આકર્ષવા માટે તમારી કિંમત ઘટાડીને $suggestedPrice કરો.';
  }

  @override
  String get nudgePriceDropApply => 'કિંમત લાગુ કરો';

  @override
  String get nudgePriceDropDismiss => 'બંધ કરો';

  @override
  String get scamShieldTitle => 'છેતરપિંડી સુરક્ષા ચેતવણી';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox પર સુરક્ષિત રહો. વસ્તુ જોયા પહેલાં ક્યારેય એડવાન્સ ચુકવણી ન કરો કે OTP શેર ન કરો.';

  @override
  String get scamShieldOffPlatformPayment =>
      'એપની બહાર અથવા શંકાસ્પદ લિંક દ્વારા ચુકવણી કરવાની વિનંતીઓથી સાવધ રહો.';

  @override
  String get scamShieldOtpWarning =>
      'તમારો OTP, UPI PIN અથવા બેંક વિગતો ક્યારેય કોઈની સાથે શેર ન કરો.';

  @override
  String get scamShieldAdvanceWarning =>
      'ચકાસ્યા વગરની વસ્તુઓ માટે એડવાન્સ ડિપોઝિટ કે કુરિયર ફી મોકલવાનું ટાળો.';

  @override
  String get scamShieldReportButton => 'શંકાસ્પદ પ્રવૃત્તિની જાણ કરો';

  @override
  String get scamShieldSafetyTipsButton => 'સુરક્ષા ટિપ્સ';

  @override
  String get scamShieldDismissButton => 'સમજાઈ ગયું';

  @override
  String get quietHoursTitle => 'શાંત સમય';

  @override
  String get quietHoursSubtitle =>
      'તમે આરામ કરો ત્યારે બિન-તાત્કાલિક સૂચનાઓ મ્યૂટ કરો.';

  @override
  String get quietHoursToggleLabel => 'શાંત સમય ચાલુ કરો';

  @override
  String get quietHoursStartLabel => 'શરૂઆતનો સમય';

  @override
  String get quietHoursEndLabel => 'સમાપ્તિનો સમય';

  @override
  String quietHoursActiveHint(String time) {
    return '$time સુધી સૂચનાઓ મ્યૂટ રહેશે';
  }

  @override
  String get quietHoursSaved => 'શાંત સમય અપડેટ થયો.';

  @override
  String get lowDataModeTitle => 'ઓછો-ડેટા મોડ';

  @override
  String get lowDataModeSubtitle =>
      'ધીમા કનેક્શન પર મોબાઇલ ડેટાનો વપરાશ ઘટાડો.';

  @override
  String get lowDataModeToggleLabel => 'ઓછો-ડેટા મોડ ચાલુ કરો';

  @override
  String get lowDataModeDescription =>
      'ઓછા રિઝોલ્યુશનવાળા ફોટા લોડ કરે છે, વીડિયો ઓટોપ્લે બંધ કરે છે અને નકશા ટાઇલ્સ લાંબા સમય સુધી સાચવે છે.';

  @override
  String get oauthClientsTitle => 'કનેક્ટેડ AI સહાયકો';

  @override
  String get oauthClientsSubtitle =>
      'તમારા Sell-Ox ખાતા સાથે જોડાયેલી બાહ્ય એપ્સનું સંચાલન કરો.';

  @override
  String get oauthClientsEmpty => 'હજી સુધી કોઈ AI સહાયક કનેક્ટ થયો નથી.';

  @override
  String get oauthClientDisconnect => 'ડિસ્કનેક્ટ કરો';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return 'શું $clientName ને ડિસ્કનેક્ટ કરવું છે? તે તમારા ખાતાની ઍક્સેસ તરત જ ગુમાવશે.';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'છેલ્લે $time વપરાયેલ';
  }

  @override
  String get oauthScopeWriteBadge => 'લખવાની ઍક્સેસ';

  @override
  String get oauthScopeListingsWrite => 'લિસ્ટિંગ ડ્રાફ્ટ અને સંપાદિત કરો';

  @override
  String get oauthScopeOffersWrite => 'ઓફર્સ તૈયાર કરો';

  @override
  String get oauthScopeAlertsWrite => 'અલર્ટ્સનું સંચાલન કરો';

  @override
  String get videoTitle => 'ટૂંકો વીડિયો';

  @override
  String get videoAddButton => 'ટૂંકો વીડિયો ઉમેરો';

  @override
  String get videoRecordButton => 'વીડિયો રેકોર્ડ કરો';

  @override
  String get videoPickButton => 'ગેલેરીમાંથી પસંદ કરો';

  @override
  String videoDurationLimitHint(int seconds) {
    return '$seconds સેકન્ડ સુધીનો ટૂંકો વીડિયો';
  }

  @override
  String get videoUploading => 'વીડિયો અપલોડ થઈ રહ્યો છે...';

  @override
  String get videoProcessing => 'વીડિયો પ્રોસેસ થઈ રહ્યો છે...';

  @override
  String get videoReady => 'વીડિયો તૈયાર છે';

  @override
  String get videoRemoveButton => 'વીડિયો દૂર કરો';

  @override
  String get videoPlaySemantic => 'વીડિયો ચલાવો';

  @override
  String get videoPauseSemantic => 'વીડિયો થોભાવો';

  @override
  String get videoMuteSemantic => 'વીડિયો મ્યૂટ કરો';

  @override
  String get videoUnmuteSemantic => 'વીડિયો અનમ્યૂટ કરો';

  @override
  String videoErrorTooLong(int seconds) {
    return 'વીડિયો $seconds સેકન્ડ અથવા તેનાથી ઓછો હોવો જોઈએ.';
  }

  @override
  String get videoErrorUploadFailed =>
      'વીડિયો અપલોડ નિષ્ફળ ગયું. કૃપા કરીને ફરી પ્રયાસ કરો.';

  @override
  String get languagePickerTitle => 'ભાષા પસંદ કરો';

  @override
  String get languageSearchHint => 'ભાષા શોધો';

  @override
  String get languageBetaBadge => 'બીટા';

  @override
  String get languageListingNote =>
      'લિસ્ટિંગ અંગ્રેજીમાં લખાય છે. શ્રેણીઓ અને લેબલ્સ તમારી ભાષામાં દેખાય છે.';

  @override
  String get languageComingSoonHeader => 'ટૂંક સમયમાં આવી રહ્યું છે';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language ટૂંક સમયમાં આવી રહ્યું છે — હમણાં $fallback બતાવી રહ્યા છીએ.';
  }

  @override
  String get agentActionsAppBarTitle => 'એજન્ટ એક્શન ઇનબૉક્સ';

  @override
  String get agentActionsAll => 'બધા';

  @override
  String get agentActionsPending => 'બાકી';

  @override
  String get agentActionsApproved => 'મંજૂર';

  @override
  String get agentActionsRejected => 'અસ્વીકૃત';

  @override
  String get agentActionsExpired => 'સમાપ્ત';

  @override
  String get agentActionsEmptyState =>
      'હાલમાં મંજૂરી માટે કોઈ એજન્ટ ક્રિયાઓ બાકી નથી.';

  @override
  String get agentActionsApprove => 'મંજૂર કરો';

  @override
  String get agentActionsEditAndApprove => 'સંપાદિત કરો અને મંજૂર કરો';

  @override
  String get agentActionsReject => 'અસ્વીકાર કરો';

  @override
  String get agentActionsCancel => 'રદ કરો';

  @override
  String get agentActionsRefresh => 'રીફ્રેશ કરો';

  @override
  String get agentActionsDismiss => 'બંધ કરો';

  @override
  String get agentActionsStaleBannerTitle =>
      'ક્રિયાની સ્થિતિ બદલાઈ ગઈ (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'મંજૂર કરતા પહેલા સમીક્ષા અને સંપાદન કરો';

  @override
  String get agentActionsProposedChanges => 'સૂચિત ફેરફારો';

  @override
  String get agentActionsInvalidAmount => 'માન્ય ધન INR રકમ દાખલ કરો';

  @override
  String get agentActionsBefore => 'પહેલા';

  @override
  String get agentActionsAfter => 'પછી';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count બાકી';
  }

  @override
  String get agentActionsCountdownExpired => 'સમાપ્ત';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '${hours}h ${minutes}m બાકી';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '${minutes}m ${seconds}s બાકી';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '${seconds}s બાકી';
  }

  @override
  String get aiConnectAppBarTitle => 'તમારું AI કનેક્ટ કરો (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT અથવા Cursor માં Sell-Ox વાપરો';

  @override
  String get aiConnectHeroSubhead =>
      'Technopark પાસેના પ્લોટ વિશે તમારા AI ને પૂછો, બાઇકની સરખામણી કરો અથવા રિયલ ટાઇમમાં યોગ્ય કિંમત તપાસો.';

  @override
  String get aiConnectTryAskingTitle => 'તમારા AI ને પૂછી જુઓ';

  @override
  String get aiConnectCopiedToast => 'ક્લિપબોર્ડ પર કૉપિ થયું';

  @override
  String get aiConnectServerOnline => 'સર્વર ઑનલાઇન';

  @override
  String get aiConnectServerOffline => 'સર્વર ઑફલાઇન';

  @override
  String get aiConnectCopyUrl => 'URL કૉપિ કરો';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'આજે $used / $limit કૉલ ($tier)';
  }

  @override
  String get aiConnectResetsAtIst =>
      'દરરોજ સવારે 05:30 AM IST વાગ્યે રીસેટ થાય છે';

  @override
  String get aiConnectShowOnceTitle =>
      'આ ટોકન હમણાં જ કૉપિ કરો — તે ફરી દેખાડવામાં નહીં આવે';

  @override
  String get aiConnectShowOnceBody =>
      'તમારી સુરક્ષા માટે, Sell-Ox ફક્ત વન-વે SHA-256 હૅશ જ સાચવે છે.';

  @override
  String get aiConnectCopyToken => 'ટોકન કૉપિ કરો';

  @override
  String get aiConnectDismiss => 'બંધ કરો';

  @override
  String get aiConnectConfigSnippetsTitle => '1-ટૅપ ક્લાયન્ટ કૉન્ફિગ સ્નિપેટ્સ';

  @override
  String get aiConnectCopyConfig => 'કૉન્ફિગ કૉપિ કરો';

  @override
  String get aiConnectPatSectionTitle => 'પર્સનલ ઍક્સેસ ટોકન્સ (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT બનાવો';

  @override
  String get aiConnectNoTokensYet =>
      'હજી કોઈ ટોકન નથી. તમારા AI ક્લાયન્ટને કનેક્ટ કરવા માટે રીડ-ઓન્લી PAT બનાવો.';

  @override
  String get aiConnectRevoke => 'રદ કરો';

  @override
  String get aiConnectRevokeAllTitle => 'બધા AI ઍક્સેસ રદ કરો';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'દરેક AI ક્લાયન્ટના બધા સક્રિય PAT ટોકન તરત જ અમાન્ય કરો.';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'બધા AI ટોકન રદ કરવા?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'દરેક કનેક્ટેડ AI ક્લાયન્ટનો ઍક્સેસ તરત જ બંધ થઈ જશે (401 UNAUTHORIZED).';

  @override
  String get aiConnectCancel => 'રદ કરો';

  @override
  String get aiConnectConfirm => 'પુષ્ટિ કરો';

  @override
  String get aiConnectAuditTitle => 'MCP ઑડિટ લૉગ';

  @override
  String get aiConnectAuditEmpty =>
      'હજી કોઈ AI ટૂલ પ્રવૃત્તિ નથી — ઉપરથી કૉન્ફિગ કૉપિ કરો અને તમારા AI ને Sell-Ox વિશે પૂછો!';

  @override
  String get aiConnectLoadMore => 'વધુ લોડ કરો';

  @override
  String get aiConnectCreatePatTitle => 'પર્સનલ ઍક્સેસ ટોકન બનાવો';

  @override
  String get aiConnectTokenLabel => 'ટોકન લેબલ';

  @override
  String get aiConnectTokenLabelHint => 'દા.ત. Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'સ્કોપ્સ (Phase 1 રીડ-ઓન્લી)';

  @override
  String get aiConnectPhase2Badge => 'Phase 2';

  @override
  String get aiConnectExpiryLabel => 'સમાપ્તિ';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days દિવસ';
  }

  @override
  String get aiConnectAllTools => 'બધા';

  @override
  String get aiConnectNeverUsed => 'ક્યારેય વપરાયું નથી';

  @override
  String get aiConnectRefresh => 'રીફ્રેશ';

  @override
  String get aiConnectConnectedOauthTitle => 'કનેક્ટેડ OAuth 2.1 ક્લાયન્ટ્સ';

  @override
  String get aiConnectScopeListingsReadLabel => 'લિસ્ટિંગ્સ વાંચો';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'સાર્વજનિક લિસ્ટિંગ્સ શોધો, બ્રાઉઝ કરો, સરખાવો અને તપાસો.';

  @override
  String get aiConnectScopeMarketReadLabel => 'માર્કેટ આંકડા વાંચો';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'યોગ્ય કિંમત શ્રેણી, વિસ્તારની સરેરાશ અને કિંમત વલણો.';

  @override
  String get aiConnectScopeAccountReadLabel => 'મારું એકાઉન્ટ વાંચો';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'તમારી સાચવેલી વસ્તુઓ, અલર્ટ્સ અને લિસ્ટિંગ સારાંશ જુઓ.';

  @override
  String get aiConnectScopeListingsWriteLabel => 'લિસ્ટિંગ્સ લખો';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'લિસ્ટિંગ્સનો ડ્રાફ્ટ બનાવો, અપડેટ કરો, પ્રકાશિત કરો અથવા વેચાયેલું ચિહ્નિત કરો (HITL મંજૂરી).';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'અલર્ટ્સ મેનેજ કરો';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'સાચવેલી શોધ અને વૉચલિસ્ટ આઇટમ્સ બનાવો અથવા થોભાવો.';

  @override
  String get aiConnectScopeOffersWriteLabel => 'ઑફર મોકલો';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'તમારી સ્પષ્ટ મંજૂરી પછી ઑફર સૂચવો.';

  @override
  String get aiConnectStarterPlotsTitle => 'શ્રેષ્ઠ મૂલ્યના પ્લોટ';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam ના 5 km ની અંદર ₹60 લાખથી ઓછી કિંમતના શ્રેષ્ઠ રહેણાંક પ્લોટ શોધો અને પ્રતિ cent કિંમતની સરખામણી કરો.';

  @override
  String get aiConnectStarterScooterTitle => 'સ્કૂટર કિંમત તપાસ';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram માં ₹55,000 થી ઓછી કિંમતના Honda Activa લિસ્ટિંગ્સની સરખામણી કરો અને સારા સોદા બતાવો.';

  @override
  String get aiConnectStarterLaptopTitle => 'નજીકના લૅપટૉપ સોદા';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom અથવા Kowdiar પાસે ₹45,000 થી ઓછી કિંમતના 16 GB RAM વાળા ચકાસાયેલા લૅપટૉપની યાદી આપો.';

  @override
  String get aiConnectOauthEmpty => 'હજી કોઈ OAuth 2.1 ક્લાયન્ટ કનેક્ટેડ નથી.';

  @override
  String get aiConnectOauthDisconnect => 'ડિસ્કનેક્ટ';

  @override
  String get aiConnectOauthWriteNotice =>
      'રાઇટ સ્કોપ્સ માટે તમારી સ્પષ્ટ HITL મંજૂરી જરૂરી છે.';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'હંમેશા પૂછો (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'દરેક રાઇટ ટૂલ કૉલ તમારી સમીક્ષા માટે પેન્ડિંગ HITL પ્રસ્તાવ બનાવે છે.';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'ઓછા જોખમની ક્રિયાઓને મંજૂરી (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING અને ASK_QUESTION આપોઆપ મંજૂર થાય છે; મોટા ફેરફારો માટે હજી પણ મંજૂરી જરૂરી છે.';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'રાઇટ્સને ક્યારેય મંજૂરી નહીં (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'આ MCP ક્લાયન્ટમાંથી આવતા બધા રાઇટ/મ્યુટેશન ટૂલ કૉલ બ્લૉક કરે છે (રીડ-ઓન્લી ઍક્સેસ).';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName માટે MCP મંજૂરી નીતિ';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP મંજૂરી નીતિ';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'ચેતવણી (NEVER_ALLOW): $clientName ના બધા રાઇટ અને મ્યુટેશન ટૂલ કૉલ HITL પ્રસ્તાવ મૂક્યા વગર તરત જ નકારવામાં આવશે.';
  }

  @override
  String get alertsTitle => 'સાચવેલી શોધ અને એલર્ટ';

  @override
  String get alertsSettingsTooltip => 'એલર્ટ પસંદગીઓ';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit માંથી $used એલર્ટ વપરાયા છે';
  }

  @override
  String get alertsQuotaReached =>
      'એલર્ટ મર્યાદા પૂર્ણ થઈ — બિનજરૂરી શોધ કાઢી નાખો અથવા અપગ્રેડ કરો';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km ત્રિજ્યા';
  }

  @override
  String get alertsPolygonBadge => 'દોરેલો વિસ્તાર';

  @override
  String alertsNewMatches(int count) {
    return '$count નવા';
  }

  @override
  String get alertsPausedLabel => 'થોભાવેલ';

  @override
  String get alertsFrequencyInstant => 'તાત્કાલિક';

  @override
  String get alertsFrequencyDaily => 'દૈનિક';

  @override
  String get alertsFrequencyWeekly => 'સાપ્તાહિક';

  @override
  String get alertsFrequencyOff => 'બંધ';

  @override
  String get alertsFrequencyUnknown => 'અજ્ઞાત';

  @override
  String get alertsFrequencyInstantDesc =>
      'મેળ ખાતી લિસ્ટિંગ આવતા જ સૂચના આપો.';

  @override
  String get alertsFrequencyDailyDesc => 'દરરોજ એક સારાંશ સૂચના.';

  @override
  String get alertsFrequencyWeeklyDesc => 'દર અઠવાડિયે એક સારાંશ સૂચના.';

  @override
  String get alertsFrequencyOffDesc =>
      'થોભાવેલ — કોઈ સૂચના મોકલવામાં આવશે નહીં.';

  @override
  String get alertsViewMatches => 'મેળ જુઓ';

  @override
  String get alertsShowOnMap => 'નકશો';

  @override
  String get alertsRename => 'નામ બદલો';

  @override
  String get alertsRenameTitle => 'એલર્ટનું નામ બદલો';

  @override
  String get alertsNameFieldLabel => 'એલર્ટનું નામ';

  @override
  String get alertsDelete => 'કાઢી નાખો';

  @override
  String get alertsDeleteTitle => 'સાચવેલી શોધ કાઢી નાખવી છે?';

  @override
  String get alertsDeleteMessage => 'તમને આ શોધ માટે એલર્ટ મળવાના બંધ થઈ જશે.';

  @override
  String get alertsSave => 'સાચવો';

  @override
  String get alertsCancel => 'રદ કરો';

  @override
  String get alertsEmptyTitle => 'કોઈ સાચવેલ શોધ એલર્ટ નથી';

  @override
  String get alertsEmptySubtitle =>
      'તાત્કાલિક એલર્ટ મેળવવા માટે એક્સપ્લોર અથવા બ્રાઉઝમાં ફિલ્ટર કરો અને \'શોધ સાચવો\' પર ટેપ કરો.';

  @override
  String get alertsExploreMap => 'નકશો જુઓ';

  @override
  String get alertsLoadError => 'સાચવેલી શોધ લોડ થઈ શકી નથી';

  @override
  String get alertsUpdateError => 'એલર્ટ અપડેટ થઈ શક્યું નથી';

  @override
  String get alertsRetry => 'ફરી પ્રયાસ કરો';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'પોલીગોન વિસ્તાર પૂર્વાવલોકન ($count બિંદુઓ)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'વિસ્તાર પૂર્વાવલોકન';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI સહાયક';

  @override
  String get assistantComposerHint =>
      'લિસ્ટિંગ, યોગ્ય ભાવ અથવા ઓફર વિશે પૂછો...';

  @override
  String get assistantSend => 'મોકલો';

  @override
  String get assistantStop => 'રોકો';

  @override
  String get assistantAskAiTitle => 'AI ને પૂછો';

  @override
  String get assistantAskAiSubtitle =>
      'તમારા સક્રિય મોડ, સ્થાન અને ભાષાને સમજે છે.';

  @override
  String get assistantListingContextPrefix => 'લિસ્ટિંગ:';

  @override
  String get assistantClearScope => 'સાફ કરો';

  @override
  String get assistantApprovalRequired => 'મંજૂરી જરૂરી છે';

  @override
  String get assistantApprove => 'મંજૂર કરો';

  @override
  String get assistantReject => 'નકારો';

  @override
  String get assistantApproved => 'મંજૂર થયું';

  @override
  String get assistantRejected => 'નકારવામાં આવ્યું';

  @override
  String get assistantToolRunning => 'ચાલી રહ્યું છે...';

  @override
  String get assistantToolDone => 'પૂર્ણ';

  @override
  String get assistantToolFailed => 'નિષ્ફળ';

  @override
  String get assistantViewListing => 'જુઓ';

  @override
  String get assistantRetry => 'ફરી પ્રયાસ કરો';

  @override
  String get assistantStreaming => 'વિચારી રહ્યું છે...';

  @override
  String get assistantSendOfferLabel => 'ઓફર મોકલો';

  @override
  String get assistantAskSellerLabel => 'વિક્રેતાને પ્રશ્ન પૂછો';

  @override
  String get assistantDefaultFairDealsLabel => 'નજીકની સારી ડીલ';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'હાલમાં મારી નજીકની શ્રેષ્ઠ ડીલ વાળી લિસ્ટિંગ બતાવો.';

  @override
  String get assistantDefaultCompareLabel => 'ટોચના વિકલ્પોની તુલના';

  @override
  String get assistantDefaultComparePrompt =>
      'આ મોડમાં ભાવ અને મૂલ્ય મુજબ ટોચની 3 લિસ્ટિંગની તુલના કરો.';

  @override
  String get assistantDefaultDraftOfferLabel => 'ઓફર તૈયાર કરો';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'મને ગમતી લિસ્ટિંગ માટે યોગ્ય ઓફર તૈયાર કરવામાં મદદ કરો.';

  @override
  String get browseFilters => 'ફિલ્ટર્સ';

  @override
  String get browseSort => 'ક્રમ';

  @override
  String get browseMapView => 'નકશો';

  @override
  String get browseResetAll => 'બધું રીસેટ કરો';

  @override
  String get browseAllCategories => 'બધું';

  @override
  String get browseGridTooltip => 'ગ્રિડ વ્યૂ';

  @override
  String get browseListTooltip => 'લિસ્ટ વ્યૂ';

  @override
  String get browseEmptyTitle => 'આ ફિલ્ટર્સ માટે કોઈ મેળ ખાતી જાહેરાત નથી';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'હાલમાં $radiusKm km ની અંદર કોઈ જાહેરાત મળી નથી.';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'હાલમાં $areaLabel માં કોઈ જાહેરાત મળી નથી.';
  }

  @override
  String get browseAllIndiaLabel => 'સમગ્ર ભારત';

  @override
  String get browseWidenRadius => 'વિસ્તાર વધારો';

  @override
  String get browseClearFilters => 'ફિલ્ટર્સ સાફ કરો';

  @override
  String get browseRetry => 'ફરી પ્રયાસ કરો';

  @override
  String get browseRetryLoadMore => 'વધુ લોડ કરવા ફરી પ્રયાસ કરો';

  @override
  String get browseEndOfFeed => 'તમે બધી મેળ ખાતી જાહેરાતો જોઈ લીધી છે';

  @override
  String get browseOfflineBanner => 'ઓફલાઇન — કેશ્ડ જાહેરાતો બતાવી રહ્યા છીએ';

  @override
  String get browseErrorLoading => 'હાલમાં જાહેરાતો લોડ થઈ શકી નથી';

  @override
  String get browseSelectCategoryHint =>
      'ડાયનેમિક ફિલ્ટર્સ માટે પેટા-શ્રેણી પસંદ કરો';

  @override
  String browseResultsCount(int count) {
    return '$count પરિણામો';
  }

  @override
  String get browseSortNewest => 'નવીનતમ';

  @override
  String get browseSortNearest => 'નજીકનું';

  @override
  String get browseSortPriceAsc => 'કિંમત: ઓછી થી વધુ';

  @override
  String get browseSortPriceDesc => 'કિંમત: વધુ થી ઓછી';

  @override
  String get browseSortRelevance => 'સુસંગતતા';

  @override
  String get browseSortBestValue => 'શ્રેષ્ઠ મૂલ્ય';

  @override
  String get browseSortMostSaved => 'સૌથી વધુ સેવ કરેલ';

  @override
  String get browseSortSubtitleBestValue =>
      'વાજબી કિંમત, અંતર અને વિશ્વાસના સંતુલન મુજબ';

  @override
  String get browseSortSubtitleNewest => 'સૌથી તાજેતરની પોસ્ટ પહેલા';

  @override
  String get browseSortSubtitleNearest => 'સૌથી નજીકની જાહેરાતો પહેલા';

  @override
  String get browseSortSubtitlePriceAsc => 'સૌથી ઓછી કિંમત પહેલા';

  @override
  String get browseSortSubtitlePriceDesc => 'સૌથી વધુ કિંમત પહેલા';

  @override
  String get browseSortSubtitleRelevance => 'શ્રેષ્ઠ કીવર્ડ મેચ પહેલા';

  @override
  String get browseSortSubtitleMostSaved => 'ખરીદદારો દ્વારા સૌથી વધુ સેવ કરેલ';

  @override
  String get browseRailRecentlyViewed => 'તાજેતરમાં જોયેલ';

  @override
  String get browseRailBecauseYouSaved => 'તમે સેવ કર્યું તેથી';

  @override
  String get browseReset => 'રીસેટ';

  @override
  String get browseDistanceAndArea => 'અંતર અને વિસ્તાર';

  @override
  String get browseOffAnyArea => 'બંધ (કોઈપણ વિસ્તાર)';

  @override
  String get browseListingType => 'જાહેરાતનો પ્રકાર';

  @override
  String get browseListingTypeSale => 'વેચાણ';

  @override
  String get browseListingTypeRent => 'ભાડું';

  @override
  String get browseListingTypeFree => 'મફત';

  @override
  String get browseCondition => 'સ્થિતિ';

  @override
  String get browseByCategory => 'શ્રેણી મુજબ બ્રાઉઝ કરો';

  @override
  String get browsePickSubCategoryHint =>
      'વધુ ચોક્કસ ફિલ્ટર્સ માટે પેટા-શ્રેણી પસંદ કરો';

  @override
  String get browseApplyFilters => 'ફિલ્ટર્સ લાગુ કરો';

  @override
  String get browseDistance => 'અંતર';

  @override
  String compareTitleWithCount(int count) {
    return 'તુલના ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'માપદંડ';

  @override
  String get compareDiffOnlyLabel => 'ફક્ત તફાવત હાઇલાઇટ કરો';

  @override
  String get compareCrossModeWarning =>
      'અલગ-અલગ મોડની વસ્તુઓની તુલના થઈ રહી છે — સમાન ભાવ, અંતર અને વિશ્વાસના માપદંડ બતાવ્યા છે.';

  @override
  String get compareMaxFourToast =>
      'એકસાથે વધુમાં વધુ 4 વસ્તુઓની તુલના કરી શકાય છે';

  @override
  String get compareCrossModeToast => 'અલગ મોડમાંથી વસ્તુ ઉમેરવામાં આવી';

  @override
  String get compareCopyAiPrompt => 'AI પ્રોમ્પ્ટ કોપી કરો';

  @override
  String get comparePromptCopied => 'Claude / ChatGPT માટે પ્રોમ્પ્ટ કોપી થયો';

  @override
  String get compareClearTray => 'સાફ કરો';

  @override
  String get compareEmptyTitle =>
      'સાથે-સાથે તુલના કરવા માટે 2 થી 4 લિસ્ટિંગ પસંદ કરો';

  @override
  String get compareEmptySubtitle =>
      'અહીં ઉમેરવા માટે કોઈપણ લિસ્ટિંગ પર તુલના આઇકન પર ટેપ કરો.';

  @override
  String get compareBrowseListings => 'લિસ્ટિંગ બ્રાઉઝ કરો';

  @override
  String get compareRetry => 'ફરી પ્રયાસ કરો';

  @override
  String get compareLoadError => 'તુલના કોષ્ટક લોડ થઈ શક્યું નથી';

  @override
  String get compareRowPrice => 'ભાવ';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'અંતર';

  @override
  String get compareRowCondition => 'સ્થિતિ';

  @override
  String get compareRowLocality => 'વિસ્તાર';

  @override
  String get compareRowSeller => 'વિક્રેતા';

  @override
  String get compareRowVerdict => 'યોગ્ય ભાવ';

  @override
  String get compareBestBadge => 'શ્રેષ્ઠ';

  @override
  String get compareSoldBadge => 'વેચાઈ ગયું';

  @override
  String get dealsTitle => 'ડીલ્સ';

  @override
  String get dealsRoleAll => 'બધા';

  @override
  String get dealsRoleBuying => 'ખરીદી';

  @override
  String get dealsRoleSelling => 'વેચાણ';

  @override
  String get dealsStatusOpen => 'ખુલ્લા';

  @override
  String get dealsStatusArchived => 'આર્કાઇવ કરેલા';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'ફિલ્ટર: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count બાકી AI મંજૂરીઓ',
      one: '1 બાકી AI મંજૂરી',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'સમીક્ષા';

  @override
  String get dealsEmptyAllTitle => 'હજુ સુધી કોઈ વાતચીત નથી';

  @override
  String get dealsEmptyAllSubtitle =>
      'ખરીદવા અથવા વેચવા માટે નજીકની કોઈપણ લિસ્ટિંગમાંથી ચેટ શરૂ કરો.';

  @override
  String get dealsEmptyBuying => 'હજુ સુધી ખરીદીની કોઈ ચેટ નથી';

  @override
  String get dealsEmptySelling => 'હજુ સુધી વેચાણની કોઈ ચેટ નથી';

  @override
  String get dealsEmptyArchived => 'કોઈ આર્કાઇવ કરેલી ચેટ નથી';

  @override
  String get dealsExploreNearby => 'નજીકનું જુઓ';

  @override
  String get dealsArchivedToast => 'વાતચીત આર્કાઇવ થઈ';

  @override
  String get dealsUndo => 'પૂર્વવત કરો';

  @override
  String get dealsArchive => 'ચેટ આર્કાઇવ કરો';

  @override
  String get dealsBlockUser => 'વપરાશકર્તાને બ્લોક કરો';

  @override
  String get dealsReport => 'રિપોર્ટ કરો';

  @override
  String get dealsMarkSold => 'વેચાઈ ગયેલ ચિહ્નિત કરો';

  @override
  String get dealsBlockedBanner => 'તમે હવે આ વાતચીતમાં સંદેશ મોકલી શકતા નથી.';

  @override
  String get dealsBlockConfirmTitle => 'આ વપરાશકર્તાને બ્લોક કરીએ?';

  @override
  String get dealsReportSubmitted => 'રિપોર્ટ સબમિટ થયો. આભાર.';

  @override
  String get dealsCancel => 'રદ કરો';

  @override
  String get dealsConfirm => 'પુષ્ટિ કરો';

  @override
  String get dealsSubmit => 'સબમિટ કરો';

  @override
  String get dealsRetry => 'ફરી પ્રયાસ કરો';

  @override
  String get dealsTapToRetry => 'ફરી પ્રયાસ કરવા ટૅપ કરો';

  @override
  String get dealsTypeMessageHint => 'સંદેશ લખો...';

  @override
  String get dealsTypingLabel => 'ટાઇપ કરી રહ્યા છે...';

  @override
  String get dealsPhotoLabel => 'ફોટો';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox માં સુરક્ષિત રીતે વાતચીત શરૂ કરો';

  @override
  String get dealsScamWarningDefault =>
      'સુરક્ષા ચેતવણી: ક્યારેય એડવાન્સ ચૂકવશો નહીં અથવા OTP/પેમેન્ટ QR શેર કરશો નહીં.';

  @override
  String get dealsLoadError => 'વાતચીત લોડ કરી શકાઈ નથી';

  @override
  String get dealsReconnecting => 'લાઇવ ચેટ ફરી કનેક્ટ થઈ રહી છે...';

  @override
  String get dealsQuickReplySeller1 => 'હા, હજુ ઉપલબ્ધ છે!';

  @override
  String get dealsQuickReplySeller2 => 'તમે ક્યારે તપાસવા માંગો છો?';

  @override
  String get dealsQuickReplySeller3 => 'થોડો ભાવ-તાલ થઈ શકે છે';

  @override
  String get dealsQuickReplySeller4 => 'નજીકના જાહેર સ્થળે મળી શકીએ છીએ';

  @override
  String get dealsQuickReplyBuyer1 => 'શું આ હજુ ઉપલબ્ધ છે?';

  @override
  String get dealsQuickReplyBuyer2 => 'તમારી શ્રેષ્ઠ કિંમત શું છે?';

  @override
  String get dealsQuickReplyBuyer3 => 'શું આપણે આજે મળી શકીએ?';

  @override
  String get dealsQuickReplyBuyer4 => 'શું તમે વધુ ફોટા શેર કરી શકો છો?';

  @override
  String get dealsAiApprovals => 'AI મંજૂરીઓ';

  @override
  String get dealsFocusAddedToast => 'મુખ્ય ફોકસ ડીલ્સમાં ખસેડ્યું';

  @override
  String get dealsFocusRemovedToast => 'મુખ્ય ફોકસ ડીલ્સમાંથી દૂર કર્યું';

  @override
  String get dealsOutOfFocusAddedToast => 'ફોકસ બહારની ડીલ્સમાં ખસેડ્યું';

  @override
  String get dealsOutOfFocusRemovedToast => 'બધી વાતચીતોમાં પાછું લાવ્યું';

  @override
  String get dealsAllConversations => 'બધી વાતચીતો';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'મુખ્ય ફોકસ ડીલ્સ ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'મુખ્ય ફોકસ ડીલ્સ · અહીં પિન કરવા કોઈપણ ચેટ પર ☆ ટૅપ કરો';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'ફોકસ બહારની ડીલ્સ ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'માસ્ક્ડ રિલે કોલ બ્રિજ તૈયાર છે ($scheme: relay)';
  }

  @override
  String get dealsOfferAmountLabel => 'ઓફરની રકમ (INR)';

  @override
  String get dealsOfferNoteLabel => 'એક્સચેન્જ અથવા પિકઅપ નોંધ (વૈકલ્પિક)';

  @override
  String get dealsNoSafeMeetSpots =>
      'આ સ્થાન માટે હજુ સુધી સુરક્ષિત મળવાના સ્થળો મળ્યા નથી.';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI વડે તમારા સ્થાનની નજીક સુરક્ષિત મળવાના સ્થળો શોધી રહ્યા છીએ...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'લિસ્ટિંગ વિસ્તારની નજીક સૂચવેલ: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'તમારી નજીક સૂચવેલ: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'મીટિંગ નોંધો (વૈકલ્પિક)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot મુલાકાત સૂચવો';

  @override
  String get dealsIdVerified => 'ID ચકાસાયેલ';

  @override
  String get dealsVerifiedDealer => 'ચકાસાયેલ ડીલર';

  @override
  String get dealsPhoneVerified => 'ફોન ચકાસાયેલ';

  @override
  String get dealsMakeOffer => 'ઓફર કરો';

  @override
  String get dealsScheduleVisit => 'મુલાકાત ગોઠવો';

  @override
  String get dealsStageToggle => 'ડીલનો તબક્કો';

  @override
  String get dealsIcsCopied =>
      'કેલેન્ડર આમંત્રણ (.ics) ક્લિપબોર્ડ પર કોપી થયું';

  @override
  String get dealsSafetySummaryCopied =>
      'શેર કરવા માટે સુરક્ષા ટ્રિપ સારાંશ કોપી થયો';

  @override
  String get dealsOfferAccepted => 'સ્વીકૃત';

  @override
  String get dealsOfferDeclined => 'અસ્વીકૃત';

  @override
  String get dealsOfferWithdrawn => 'પાછી ખેંચી';

  @override
  String get dealsOfferExpired => 'સમયસમાપ્ત';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours કલાક $minutes મિનિટમાં સમાપ્ત થશે';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes મિનિટમાં સમાપ્ત થશે';
  }

  @override
  String get dealsScamBannerTitle =>
      'સુરક્ષિત રહો — ક્યારેય એડવાન્સ ચૂકવશો નહીં';

  @override
  String get dealsScamBannerBody =>
      'ક્યારેય UPI એડવાન્સ મોકલશો નહીં, પૈસા મેળવવા પેમેન્ટ QR સ્કેન કરશો નહીં કે OTP કોડ શેર કરશો નહીં.';

  @override
  String get dealsSpotPoliceAid => 'પોલીસ સહાય પોસ્ટ';

  @override
  String get dealsSpotMetro => 'મેટ્રો સ્ટેશન';

  @override
  String get dealsSpotMall => 'શોપિંગ મોલ';

  @override
  String get dealsSpotTechparkGate => 'ટેકપાર્ક ગેટ';

  @override
  String get dealsSpotFuelStation => 'પેટ્રોલ પંપ';

  @override
  String get dealsSpotPublicLandmark => 'જાહેર સ્થળ';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters મી.';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km km';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox સુરક્ષા ટ્રિપ સારાંશ\n• વસ્તુ: $listingTitle\n• મળનાર વ્યક્તિ: $counterpartyName\n• સમય: $formattedIst\n• સ્થાન: $location$spotTag\n• સ્થિતિ: $status\nસુરક્ષા સૂચના: જાહેર/CCTV વિસ્તારોમાં જ મળો. ક્યારેય UPI એડવાન્સ ચૂકવશો નહીં કે OTP શેર કરશો નહીં.';
  }

  @override
  String get dealsTimelineInquiry => 'પૂછપરછ';

  @override
  String get dealsTimelineNegotiating => 'ભાવ-તાલ';

  @override
  String get dealsTimelineVisitScheduled => 'મુલાકાત ગોઠવેલ';

  @override
  String get dealsTimelineAgreed => 'સંમત';

  @override
  String get dealsTimelineCompleted => 'પૂર્ણ';

  @override
  String get dealsChatOnly => 'ફક્ત ચેટ';

  @override
  String get dealsMaskedCall => 'માસ્ક્ડ કોલ';

  @override
  String get dealsCallsDisabledSemantics => 'કોલ્સ બંધ છે — ફક્ત ચેટ મોડ';

  @override
  String get dealsMaskedCallSemantics => 'ગોપનીયતા-સુરક્ષિત માસ્ક્ડ કોલ કરો';

  @override
  String get dealsSafetyWarningLabel => 'સુરક્ષા ચેતવણી';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'ડીલ પ્રગતિ તબક્કો: $stage';
  }

  @override
  String get dealsTimelineTitle => 'ડીલ સમયરેખા';

  @override
  String get dealsCancelled => 'રદ કરેલ';

  @override
  String get dealsOfferDraft => 'ડ્રાફ્ટ ઓફર';

  @override
  String get dealsOfferYours => 'તમારી ઓફર';

  @override
  String get dealsOfferReceived => 'મળેલી ઓફર';

  @override
  String get dealsOfferSend => 'ઓફર મોકલો';

  @override
  String get dealsOfferAccept => 'સ્વીકારો';

  @override
  String get dealsOfferCounter => 'કાઉન્ટર ઓફર';

  @override
  String get dealsOfferDecline => 'નકારો';

  @override
  String get dealsOfferWithdraw => 'પાછી ખેંચો';

  @override
  String get dealsVisitConfirmed => 'પુષ્ટિ થયેલ';

  @override
  String get dealsVisitNoShow => 'ગેરહાજર';

  @override
  String get dealsVisitCompleted => 'પૂર્ણ';

  @override
  String get dealsVisitRescheduled => 'ફરી ગોઠવેલ';

  @override
  String get dealsVisitProposed => 'સૂચવેલ';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'પસંદ કરેલ SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'પુષ્ટિ પછી ચોક્કસ સરનામું દેખાશે';

  @override
  String get dealsPrivacyHidden =>
      'મુલાકાતની પુષ્ટિ ન થાય ત્યાં સુધી ચોક્કસ સરનામું છુપાયેલું રહેશે';

  @override
  String get dealsVisitScheduleLabel => 'મુલાકાતનું સમયપત્રક';

  @override
  String get dealsVisitScheduledTitle => 'ગોઠવેલી મુલાકાત';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'કારણ: $reason';
  }

  @override
  String get dealsVisitConfirm => 'મુલાકાતની પુષ્ટિ કરો';

  @override
  String get dealsVisitReschedule => 'ફરી ગોઠવો';

  @override
  String get dealsVisitAddToCalendar => 'કેલેન્ડરમાં ઉમેરો (.ics)';

  @override
  String get dealsVisitShareSafety => 'સુરક્ષા ટ્રિપ શેર કરો';

  @override
  String get exploreListView => 'યાદી દૃશ્ય';

  @override
  String get exploreSearchThisArea => 'આ વિસ્તારમાં શોધો';

  @override
  String get exploreMoreFilters => 'વધુ';

  @override
  String get exploreAllSubCategories => 'બધા';

  @override
  String get exploreMyLocation => 'મારું સ્થાન';

  @override
  String get exploreRadiusTitle => 'શોધનું અંતર અને વિસ્તાર';

  @override
  String get exploreApplyRadius => 'લાગુ કરો';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'સમગ્ર ભારત';

  @override
  String get exploreStateScopeLabel => 'રાજ્ય';

  @override
  String get exploreSelectStateHint => 'રાજ્ય પસંદ કરો';

  @override
  String get exploreHideBannerTooltip => 'છુપાવો';

  @override
  String get exploreSearchAllIndia => 'સમગ્ર ભારતમાં શોધો';

  @override
  String exploreWidenToKm(int km) {
    return '$km km સુધી વધારો';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'ઑફલાઇન — સાચવેલો વિસ્તાર બતાવી રહ્યા છીએ';

  @override
  String get exploreEmptyTitle => 'હાલમાં આ વિસ્તારમાં કોઈ લિસ્ટિંગ નથી';

  @override
  String get exploreClearFilters => 'ફિલ્ટર સાફ કરો';

  @override
  String exploreListingsInView(int count) {
    return 'દૃશ્યમાં $count લિસ્ટિંગ્સ';
  }

  @override
  String get exploreExactPlotBoundary => 'પ્લોટની ચોક્કસ સીમા';

  @override
  String get exploreApproximatePrivacyRing => 'અંદાજિત સ્થાન';

  @override
  String get exploreRetry => 'ફરી પ્રયાસ કરો';

  @override
  String get exploreErrorLoadingMap =>
      'હાલમાં નકશાના પરિણામો અપડેટ કરી શકાયા નથી';

  @override
  String get exploreTechnoparkFallbackHint =>
      'Technopark વિસ્તાર બતાવી રહ્યા છીએ';

  @override
  String get explorePriceVerdictGood => 'સારી કિંમત';

  @override
  String get explorePriceVerdictFair => 'યોગ્ય કિંમત';

  @override
  String get explorePriceVerdictHigh => 'વધુ કિંમત';

  @override
  String get explorePriceVerdictUnknown => 'કોઈ અંદાજ નથી';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'તમારા સ્થાન પર કેન્દ્રિત કરવા માટે ઉપકરણનું લોકેશન (GPS) ચાલુ કરો.';

  @override
  String get exploreGpsPermissionBlocked =>
      'તમારી નજીકના લિસ્ટિંગ્સ જોવા માટે લોકેશનની પરવાનગી આપો.';

  @override
  String get exploreGpsAcquireFailed => 'હાલમાં GPS લોકેશન મેળવી શકાયું નથી.';

  @override
  String get exploreSettings => 'સેટિંગ્સ';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'આ સ્થાન માટે હજી સુધી કોઈ SafeMeetSpot મળ્યા નથી.';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI ની મદદથી તમારી નજીકના SafeMeetSpot શોધી રહ્યા છીએ...';

  @override
  String get exploreLassoAreaApplied => 'શોધમાં કસ્ટમ પૉલિગૉન વિસ્તાર લાગુ થયો';

  @override
  String get exploreClusterFree => 'મફત';

  @override
  String get exploreDistance => 'અંતર';

  @override
  String get exploreHeatmap => 'હીટમૅપ';

  @override
  String get exploreDrawArea => 'વિસ્તાર દોરો';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI ને પૂછો';

  @override
  String get exploreZoomToPlot => 'પ્લોટ પર ઝૂમ';

  @override
  String get exploreZoomToAd => 'જાહેરાત પર ઝૂમ';

  @override
  String get exploreZoomBack => 'પાછા ઝૂમ';

  @override
  String get exploreZoomInBannerTitle =>
      'આ મોટા વિસ્તારમાં ઘણી બધી જાહેરાતો છે';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount માંથી $shownCount લિસ્ટિંગ્સ બતાવી રહ્યા છીએ. બધી જાહેરાતો ચોક્કસ જોવા માટે ઝૂમ ઇન કરો.';
  }

  @override
  String get exploreDismiss => 'બંધ કરો';

  @override
  String get exploreZoomIn => 'ઝૂમ ઇન';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'બધા જુઓ ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'કિંમત હીટમૅપ';

  @override
  String get exploreHeatmapLow => 'ઓછું';

  @override
  String get exploreHeatmapHigh => 'વધુ';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'ગોપનીયતા માટે $suppressedCount વિસ્તારો છુપાવેલા છે (< $threshold સરખામણીઓ)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'ફક્ત $threshold+ સરખામણીઓ ધરાવતા સેલ્સ માટે બતાવેલ';
  }

  @override
  String get exploreHeatmapHideOverlay => 'ઓવરલે છુપાવો';

  @override
  String get exploreHeatmapShowOverlay => 'ઓવરલે બતાવો';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'વિસ્તાર પસંદ થયો ($count બિંદુઓ)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'નકશા પર વિસ્તાર દોરો ($count બિંદુઓ)';
  }

  @override
  String get exploreLassoUndo => 'પૂર્વવત્';

  @override
  String get exploreLassoCloseShape => 'આકાર બંધ કરો';

  @override
  String get exploreLassoClear => 'સાફ કરો';

  @override
  String get exploreLassoSaveArea => 'આ વિસ્તાર સાચવો';

  @override
  String get exploreSafeMeetSpotSemantics => 'SafeMeetSpot પસંદ કરો';

  @override
  String get exploreSafeMeetSpotHeader => 'તમારી નજીકના SafeMeetSpots';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV અથવા સુરક્ષાની હાજરીવાળું પ્રકાશિત જાહેર સ્થળ પસંદ કરો.';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'આ ફિલ્ટર સાથે કોઈ SafeMeetSpot મેળ ખાતું નથી.';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'બંધ (નકશા વિસ્તાર)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox માં લીધેલ';

  @override
  String get listingNegotiable => 'ભાવતાલ શક્ય';

  @override
  String get listingOpenToExchange => 'એક્સચેન્જ માટે ખુલ્લું';

  @override
  String get listingSoldBanner =>
      'આ વસ્તુ વેચાઈ ગઈ છે. નીચે સમાન જાહેરાતો જુઓ.';

  @override
  String get listingReservedBanner => 'આ જાહેરાત હાલમાં આરક્ષિત છે.';

  @override
  String get listingUnavailableTitle => 'આ જાહેરાત હવે ઉપલબ્ધ નથી';

  @override
  String get listingBrowseNearby => 'આસપાસની જુઓ';

  @override
  String get listingRetry => 'ફરી પ્રયાસ કરો';

  @override
  String get listingApproxLocationCaption =>
      'અંદાજિત વિસ્તાર — વેચનારની સુરક્ષા માટે ચોક્કસ સરનામું છુપાવેલ છે';

  @override
  String get listingPlotBoundaryCaption => 'પ્લોટની સીમાની રૂપરેખા';

  @override
  String get listingSpecificationsTitle => 'વિશિષ્ટતાઓ';

  @override
  String get listingDescriptionTitle => 'વિગત';

  @override
  String get listingSimilarListingsTitle => 'સમાન જાહેરાતો';

  @override
  String get listingSellerCardTitle => 'વેચનાર';

  @override
  String get listingViewProfile => 'પ્રોફાઇલ જુઓ';

  @override
  String get listingChatWithSeller => 'વેચનાર સાથે ચેટ કરો';

  @override
  String get listingSave => 'સાચવો';

  @override
  String get listingSaved => 'સાચવેલ';

  @override
  String get listingReport => 'જાહેરાતની ફરિયાદ કરો';

  @override
  String get listingReportSubmitted => 'ફરિયાદ સબમિટ થઈ ગઈ. આભાર.';

  @override
  String get listingCancel => 'રદ કરો';

  @override
  String get listingSubmit => 'સબમિટ કરો';

  @override
  String get listingDetailsOptional => 'વધારાની વિગતો (વૈકલ્પિક)';

  @override
  String get listingAreaConverterTitle => 'વિસ્તાર અને એકમ દર';

  @override
  String get listingEmiEstimatorTitle => 'અંદાજિત EMI કેલ્ક્યુલેટર';

  @override
  String get listingEmiMonthlyLabel => 'માસિક EMI';

  @override
  String get listingDownPaymentLabel => 'ડાઉન પેમેન્ટ';

  @override
  String get listingInterestRateLabel => 'વ્યાજ દર';

  @override
  String get listingTenureLabel => 'અવધિ';

  @override
  String get listingGadgetCalloutsTitle => 'મુખ્ય વિશિષ્ટતાઓ';

  @override
  String get listingBatteryHealth => 'બેટરી હેલ્થ';

  @override
  String get listingBillAvailable => 'મૂળ બિલ';

  @override
  String get listingBoxAvailable => 'મૂળ બોક્સ';

  @override
  String get listingWarrantyLabel => 'વોરંટી';

  @override
  String get listingPickupSizeLabel => 'પિકઅપ કદ';

  @override
  String get listingReasonScam => 'છેતરપિંડી / ફ્રોડ';

  @override
  String get listingReasonMisleading => 'ગેરમાર્ગે દોરતી વિગતો';

  @override
  String get listingReasonOffensive => 'વાંધાજનક સામગ્રી';

  @override
  String get listingReasonOther => 'અન્ય';

  @override
  String get listingAskQuestionTitle => 'જાહેર પ્રશ્ન પૂછો';

  @override
  String get listingAskQuestionHint =>
      'દા.ત., શું મૂળ બિલ અથવા સર્વિસ ઇતિહાસ ઉપલબ્ધ છે?';

  @override
  String get listingPostQuestion => 'પ્રશ્ન પોસ્ટ કરો';

  @override
  String get listingYou => 'તમે';

  @override
  String get listingReasonProhibitedItem => 'પ્રતિબંધિત વસ્તુ';

  @override
  String get listingReasonWrongCategory => 'ખોટી શ્રેણી';

  @override
  String get listingReasonDuplicate => 'ડુપ્લિકેટ જાહેરાત';

  @override
  String get listingReasonAlreadySold => 'પહેલેથી વેચાઈ ગયું';

  @override
  String get listingReportSheetSubtitle =>
      'એક કારણ પસંદ કરો. ફરિયાદ કરેલી જાહેરાતો તરત જ તમારા ફીડમાંથી છુપાવી દેવામાં આવે છે.';

  @override
  String get listingReportSubmitError =>
      'હમણાં ફરિયાદ સબમિટ કરી શકાઈ નથી. કૃપા કરીને ફરી પ્રયાસ કરો.';

  @override
  String get listingReportSubmittedTitle => 'ફરિયાદ સબમિટ થઈ';

  @override
  String get listingReportSubmittedHiddenBody =>
      'ફરિયાદ સબમિટ થઈ — આ જાહેરાત તમારા ફીડમાંથી છુપાવી દેવામાં આવી છે.';

  @override
  String get listingReportQuarantinedBody =>
      'સુરક્ષા સમીક્ષા માટે આ જાહેરાતને અસ્થાયી રૂપે સ્થગિત કરવામાં આવી છે.';

  @override
  String get listingBlockSellerError => 'હમણાં વેચનારને બ્લોક કરી શકાયા નથી.';

  @override
  String get listingBlockSeller => 'વેચનારને બ્લોક કરો';

  @override
  String get listingDone => 'પૂર્ણ';

  @override
  String get listingSellerBlockedSnackbar =>
      'વેચનારને બ્લોક કર્યા છે. હવે તમને તેમની જાહેરાતો દેખાશે નહીં.';

  @override
  String get listingFallbackBandExplanation =>
      'આસપાસની સમાન જાહેરાતોના આધારે અંદાજિત.';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'કુલ કિંમત: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'કુલ કિંમત: $qty માટે $exactTotal';
  }

  @override
  String get listingAskAi => 'AI ને પૂછો';

  @override
  String listingSellerSoldCount(int count) {
    return '$count વેચાયા';
  }

  @override
  String get listingPhoneVerified => 'ફોન ચકાસાયેલ';

  @override
  String get listingEmailVerified => 'ઈમેલ ચકાસાયેલ';

  @override
  String get listingIdVerified => 'ID ચકાસાયેલ';

  @override
  String get listingVerifiedDealer => 'ચકાસાયેલ ડીલર';

  @override
  String get listingVerified => 'ચકાસાયેલ';

  @override
  String get listingFairPriceWhy => 'શા માટે?';

  @override
  String get listingFairPriceWhyTitle =>
      'આ કિંમતનો અંદાજ કેવી રીતે લગાવવામાં આવે છે';

  @override
  String listingFairPriceComparables(int count) {
    return '$count સમાન જાહેરાતો';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km ત્રિજ્યા';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'છેલ્લા $days દિવસ';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'મધ્યસ્થ: $median';
  }

  @override
  String get listingGotIt => 'સમજાયું';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'કિંમત ઇતિહાસ ($count)';
  }

  @override
  String get listingPriceEventListed => 'સૂચિબદ્ધ';

  @override
  String get listingPriceEventDropped => 'કિંમત ઘટી';

  @override
  String get listingPriceEventRaised => 'કિંમત વધી';

  @override
  String get listingPriceEventRelisted => 'ફરી સૂચિબદ્ધ';

  @override
  String get listingPriceEventStatusUpdated => 'સ્થિતિ અપડેટ થઈ';

  @override
  String listingQaTitle(int count) {
    return 'જાહેર પ્રશ્નોત્તરી ($count)';
  }

  @override
  String get listingQaEmpty =>
      'હજી સુધી કોઈ પ્રશ્ન નથી. વેચનારને જાહેર પ્રશ્ન પૂછો.';

  @override
  String get listingQaOwnerBadge => 'માલિક';

  @override
  String get listingQaAskButton => 'પ્રશ્ન પૂછો';

  @override
  String get listingInspectedBadge => 'તપાસાયેલ';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score ચેકપોઇન્ટ પાસ';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'ભાગીદાર: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'તપાસ અહેવાલ જુઓ';

  @override
  String get meHubTitle => 'હું';

  @override
  String get meGuestTitle => 'Sell-Ox માં આપનું સ્વાગત છે';

  @override
  String get meGuestSubtitle =>
      'જાહેરાતો મૂકવા, ભાવ ઘટાડા ટ્રૅક કરવા અને સુરક્ષિત ચેટ કરવા સાઇન ઇન કરો.';

  @override
  String get meSignInCta => 'સાઇન ઇન / એકાઉન્ટ બનાવો';

  @override
  String get meEditProfile => 'ફેરફાર કરો';

  @override
  String get meEditProfileTitle => 'પ્રોફાઇલ સંપાદિત કરો';

  @override
  String get meDisplayNameLabel => 'પ્રદર્શન નામ';

  @override
  String get meSave => 'સાચવો';

  @override
  String get meCancel => 'રદ કરો';

  @override
  String get meViewPublicProfile => 'ખરીદદારોને દેખાય તેમ જુઓ';

  @override
  String get mePhoneVerified => 'ફોન';

  @override
  String get meEmailVerified => 'ઇમેઇલ';

  @override
  String get meIdVerified => 'ID ચકાસાયેલ';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge => 'જાહેરાતો પ્રકાશિત કરવા મોબાઇલ નંબર ચકાસો';

  @override
  String get meStatActive => 'સક્રિય';

  @override
  String get meStatSold => 'વેચાયેલ';

  @override
  String get meStatRating => 'રેટિંગ';

  @override
  String get meStatAvgReply => 'સરેરાશ જવાબ';

  @override
  String get meStatViews => 'વ્યૂઝ';

  @override
  String get meStatChats => 'ચેટ્સ';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit માંથી $used સક્રિય જાહેરાતો વપરાઈ';
  }

  @override
  String get meQuotaFull =>
      'સક્રિય મર્યાદા પૂર્ણ — કોઈ વસ્તુ વેચાયેલી માર્ક કરો અથવા અપગ્રેડ કરો';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP ઓનલાઇન · $pats PATs · આજે $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude અથવા Gemini કનેક્ટ કરવા ટૅપ કરો';

  @override
  String mePendingActions(int count) {
    return '$count મંજૂરી બાકી';
  }

  @override
  String get meTileListings => 'મારી જાહેરાતો';

  @override
  String get meTileReferrals => 'રેફર કરો અને મફત બૂસ્ટ';

  @override
  String get meTileSaved => 'સાચવેલ';

  @override
  String get meTileAlerts => 'એલર્ટ્સ';

  @override
  String get meTileAi => 'તમારું AI કનેક્ટ કરો';

  @override
  String get meTileVerification => 'ચકાસણી';

  @override
  String get meTileNotifications => 'સૂચનાઓ';

  @override
  String get meTileSettings => 'સેટિંગ્સ';

  @override
  String get meTileAssistant => 'AI સહાયક';

  @override
  String get meTileAgentApprovals => 'એજન્ટ ક્રિયા મંજૂરીઓ';

  @override
  String get meReferralBannerTitle => 'રેફર કરો અને મફત જાહેરાત બૂસ્ટ મેળવો';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'માસિક મર્યાદા: $monthlyLimit જાહેરાતો (મિત્ર દીઠ +5) · $boostCredits મફત 5-દિવસના બૂસ્ટ';
  }

  @override
  String get meMyListingsTitle => 'મારી જાહેરાતો';

  @override
  String get meNewListing => 'નવી જાહેરાત';

  @override
  String get meRetry => 'ફરી પ્રયાસ કરો';

  @override
  String get meLoadError => 'જાહેરાતો લોડ થઈ શકી નહીં';

  @override
  String get meActionFailed => 'ક્રિયા નિષ્ફળ ગઈ. કૃપા કરીને ફરી પ્રયાસ કરો.';

  @override
  String get meStatusActive => 'સક્રિય';

  @override
  String get meStatusDraft => 'ડ્રાફ્ટ';

  @override
  String get meStatusPendingReview => 'સમીક્ષા બાકી';

  @override
  String get meStatusPaused => 'રોકેલ';

  @override
  String get meStatusReserved => 'આરક્ષિત';

  @override
  String get meStatusSold => 'વેચાયેલ';

  @override
  String get meStatusExpired => 'સમાપ્ત';

  @override
  String get meStatusRemoved => 'દૂર કરેલ';

  @override
  String get meStatusRejected => 'અસ્વીકૃત';

  @override
  String get meStatusUnknown => 'અજ્ઞાત';

  @override
  String get meEmptyActive => 'હજુ સુધી કોઈ સક્રિય જાહેરાત નથી';

  @override
  String get meEmptyDraft => 'કોઈ ડ્રાફ્ટ સાચવેલ નથી';

  @override
  String get meEmptyPendingReview => 'સમીક્ષા હેઠળ કંઈ નથી';

  @override
  String get meEmptyPaused => 'કોઈ રોકેલી જાહેરાત નથી';

  @override
  String get meEmptyReserved => 'કોઈ આરક્ષિત જાહેરાત નથી';

  @override
  String get meEmptySold => 'તમે વેચાયેલી માર્ક કરેલી વસ્તુઓ અહીં દેખાશે';

  @override
  String get meEmptyExpired => 'કોઈ સમાપ્ત જાહેરાત નથી';

  @override
  String get meEmptyDefault => 'કોઈ જાહેરાત મળી નથી';

  @override
  String meExpiresInDays(int days) {
    return '$days દિવસમાં સમાપ્ત';
  }

  @override
  String get meActionEdit => 'ફેરફાર કરો';

  @override
  String get meActionPublish => 'પ્રકાશિત કરો';

  @override
  String get meActionPause => 'રોકો';

  @override
  String get meActionResume => 'ફરી શરૂ કરો';

  @override
  String get meActionReserve => 'આરક્ષિત કરો';

  @override
  String get meActionMarkSold => 'વેચાયેલ માર્ક કરો';

  @override
  String get meActionRenew => 'નવીકરણ કરો';

  @override
  String get meActionRelist => 'ફરી મૂકો';

  @override
  String get meActionReleaseReservation => 'આરક્ષણ છોડો';

  @override
  String get meActionDuplicate => 'ડુપ્લિકેટ કરો';

  @override
  String get meActionDelete => 'કાઢી નાખો';

  @override
  String get meActionBoost => 'બૂસ્ટ કરો';

  @override
  String get meMarkSoldTitle => 'જાહેરાત વેચાયેલી તરીકે માર્ક કરો';

  @override
  String get meSoldOutsideOption => 'Sell-Ox ની બહાર વેચાઈ';

  @override
  String get meSoldPriceLabel => 'વેચાણ ભાવ (₹, વૈકલ્પિક)';

  @override
  String get meConfirmMarkSold => 'વેચાણની પુષ્ટિ કરો';

  @override
  String get meDeleteTitle => 'આ જાહેરાત કાઢી નાખવી છે?';

  @override
  String get meDeleteMessage => 'આ જાહેરાત શોધ અને નકશા પરથી દૂર કરવામાં આવશે.';

  @override
  String get meBatchDraftsButton => 'બેચ ડ્રાફ્ટ્સ';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title માટે $days-દિવસનું મફત રેફરલ બૂસ્ટ સક્રિય થયું!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'પેઇડ બૂસ્ટ ચેકઆઉટ ટૂંક સમયમાં આવી રહ્યું છે — મફત બૂસ્ટ મેળવવા મિત્રોને આમંત્રિત કરો.';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count ડીલર ડ્રાફ્ટ્સ બનાવ્યા';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'રેફરલ કોડ $code કૉપિ થયો!';
  }

  @override
  String get meReferralCodeInvalid =>
      'માન્ય રેફરલ કોડ દાખલ કરો (દા.ત. SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'રેફરલ કોડ સફળતાપૂર્વક લાગુ થયો!';

  @override
  String get meReferralCodeApplyError => 'રેફરલ કોડ લાગુ થઈ શક્યો નહીં.';

  @override
  String get meReferralLoadError => 'રેફરલ રિવોર્ડ્સ લોડ થઈ શક્યા નહીં';

  @override
  String get meReferralMilestonesTitle => '3-તબક્કાના રિવોર્ડ માઇલસ્ટોન';

  @override
  String get meReferralRecentTitle => 'તાજેતરના રેફરલ્સ';

  @override
  String get meReferralHeroTitle => 'મિત્રોને આમંત્રિત કરો અને મફત બૂસ્ટ મેળવો';

  @override
  String get meReferralHeroSubtitle =>
      'જ્યારે તમારા મિત્રો Sell-Ox માં જોડાઈને ફોન ચકાસે છે, ત્યારે તમને દરેક મિત્ર દીઠ +5 જાહેરાતો/મહિને (255 સુધી) અને દર ત્રીજા મિત્ર પર 3 મફત 5-દિવસના બૂસ્ટ મળે છે!';

  @override
  String get meReferralYourCodeLabel => 'તમારો રેફરલ કોડ';

  @override
  String get meReferralCopyCode => 'કોડ કૉપિ કરો';

  @override
  String get meReferralShareInviteLink => 'આમંત્રણ લિંક શેર કરો';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp પર શેર કરો';

  @override
  String get meReferralLiveRewardsTitle => 'તમારા લાઇવ રિવોર્ડ્સ';

  @override
  String get meReferralMonthlyAdLimitLabel => 'માસિક જાહેરાત મર્યાદા';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / મહિનો';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '$expiry સુધી +$bonus/મહિને બોનસ સક્રિય';
  }

  @override
  String get meReferralBaseLimitSubtitle => '5 જાહેરાતો / મહિનો + મિત્ર દીઠ 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'મફત $days-દિવસના બૂસ્ટ ક્રેડિટ્સ';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count ઉપલબ્ધ';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return 'કુલ $total અનલૉક થયામાંથી';
  }

  @override
  String get meReferralVerifiedLabel => 'ચકાસાયેલ રેફરલ્સ';

  @override
  String meReferralJoinedCount(int count) {
    return '$count જોડાયા';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count ફોન ચકાસણી બાકી';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'ફોન-ચકાસાયેલ મિત્રો';

  @override
  String get meReferralClaimTitle => 'મિત્રનો રેફરલ કોડ ક્લેમ કરો';

  @override
  String get meReferralClaimSubtitle =>
      'તમારા મિત્રએ શેર કરેલો SX-XXXXXX આમંત્રણ કોડ દાખલ કરો.';

  @override
  String get meReferralCodeFieldLabel => 'રેફરલ કોડ';

  @override
  String get meReferralApplyCode => 'કોડ લાગુ કરો';

  @override
  String meReferralReferredWith(String code) {
    return 'આ કોડથી રેફર: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'અનલૉક ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'પ્રગતિમાં ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'લૉક';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'તબક્કો $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry સુધી સક્રિય';
  }

  @override
  String get meReferralStatusVerified => 'ચકાસાયેલ';

  @override
  String get meReferralStatusPendingPhone => 'ફોન બાકી';

  @override
  String get meBoostPlan3d => '3-દિવસનું બૂસ્ટ';

  @override
  String get meBoostPlan7d => '7-દિવસનું બૂસ્ટ';

  @override
  String get meBoostPlanTop7d => 'ટૉપ સ્લોટ (7 દિવસ)';

  @override
  String get meComingSoon => 'ટૂંક સમયમાં';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'પ્રમોટેડ જાહેરાતો પેજ દીઠ <= $maxPerPage સુધી મર્યાદિત છે.';
  }

  @override
  String get mePromoted => 'પ્રમોટેડ';

  @override
  String get meBoostListing => 'જાહેરાત બૂસ્ટ કરો';

  @override
  String get mePaidBoostCheckoutComingSoon => 'પેઇડ બૂસ્ટ ચેકઆઉટ · ટૂંક સમયમાં';

  @override
  String mePriceDropTitle(String amount) {
    return 'વધુ ખરીદદારો સુધી પહોંચવા ભાવ $amount ઘટાડો';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'સૂચવેલ: $suggested • $watchers જોનારાઓને સૂચિત કરે છે.';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'સૂચવેલ ભાવ: $suggested';
  }

  @override
  String get mePriceDropApply => 'ભાવ ઘટાડો લાગુ કરો';

  @override
  String get mePriceDropDismiss => 'બંધ કરો';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-દિવસનું મફત રેફરલ બૂસ્ટ';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'મિત્રોને રેફર કરીને 5 મફત 5-દિવસના જાહેરાત બૂસ્ટ મેળવો!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'મફત · 1 બૂસ્ટ ક્રેડિટ વપરાશે · $available બાકી';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'તમારી જાહેરાતને $days પૂર્ણ દિવસો માટે ગોલ્ડ પ્રમોટેડ બેજ અને બ્રાઉઝ તથા શોધમાં ટોચનું સ્થાન મળે છે.';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-દિવસનું મફત બૂસ્ટ સક્રિય કરો';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'ટોચની સ્થાનિક દૃશ્યતા સાથે 5 મફત 5-દિવસના પ્રમોટેડ બૂસ્ટ મેળવવા 3 ચકાસાયેલ મિત્રોને રેફર કરો.';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 મિત્રો રેફર કર્યા';
  }

  @override
  String get meReferralBoostShareNow => 'આમંત્રણ લિંક હમણાં શેર કરો';

  @override
  String get meReferralBoostViewMilestones => 'રેફરલ માઇલસ્ટોન જુઓ';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'પેઇડ બૂસ્ટ પ્લાન્સ (3-દિવસ / 7-દિવસ / ટૉપ સ્લોટ)';

  @override
  String get meBatchQueueSemantics => 'ડીલર બેચ ડ્રાફ્ટ સમીક્ષા ક્યૂ';

  @override
  String get meBatchQueueTitle => 'બેચ ડ્રાફ્ટ ક્યૂ';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'બેચ ઇમ્પોર્ટ સબમિશન દીઠ <= $max ડ્રાફ્ટ્સ સુધી મર્યાદિત છે ($total લોડ થયા). આગળ વધવા $excess દૂર કરો.';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count પસંદ કરેલ';
  }

  @override
  String get meBatchQueueClearSelection => 'પસંદગી સાફ કરો';

  @override
  String get meBatchQueueSelectAll => 'બધા માન્ય પસંદ કરો';

  @override
  String meBatchQueueMore(int count) {
    return 'ક્યૂમાં વધુ +$count ડ્રાફ્ટ્સ';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count ડ્રાફ્ટ્સ બનાવો';
  }

  @override
  String get meFunnelWindow7d => '7 દિવસ';

  @override
  String get meFunnelWindow30d => '30 દિવસ';

  @override
  String get meFunnelWindow90d => '90 દિવસ';

  @override
  String get meFunnelStageViews => 'વ્યૂઝ';

  @override
  String get meFunnelStageSaves => 'સેવ્સ';

  @override
  String get meFunnelStageChats => 'ચેટ્સ';

  @override
  String get meFunnelStageOffers => 'ઓફર્સ';

  @override
  String get meFunnelStageDeals => 'ડીલ્સ';

  @override
  String get meFunnelSemantics => 'વિક્રેતા ફનલ એનાલિટિક્સ';

  @override
  String get meFunnelTitle => 'વિક્રેતા ફનલ';

  @override
  String get notifTitle => 'સૂચનાઓ';

  @override
  String get notifMarkAllRead => 'બધી વંચાયેલ ચિહ્નિત કરો';

  @override
  String get notifFilterAll => 'બધી';

  @override
  String get notifFilterUnread => 'માત્ર ન વંચાયેલ';

  @override
  String get notifEmptyTitle => 'તમે બધી સૂચનાઓ જોઈ લીધી છે!';

  @override
  String get notifEmptySubtitle =>
      'સાચવેલી શોધ, ઓફર અને ચેટ માટેના અલર્ટ અહીં દેખાય છે.';

  @override
  String get notifLoadError => 'સૂચનાઓ રિફ્રેશ કરી શકાઈ નથી';

  @override
  String get notifMarkAllError => 'સૂચનાઓને વંચાયેલ તરીકે ચિહ્નિત કરી શકાઈ નથી';

  @override
  String get notifRetry => 'ફરી પ્રયાસ કરો';

  @override
  String get notifActionOpenChat => 'ચેટ ખોલો';

  @override
  String get notifActionViewOffer => 'ઓફર જુઓ';

  @override
  String get notifActionViewVisit => 'મુલાકાત જુઓ';

  @override
  String get notifActionReviewAction => 'ક્રિયાની સમીક્ષા કરો';

  @override
  String get notifActionViewListing => 'જાહેરાત જુઓ';

  @override
  String get notifActionViewAlerts => 'અલર્ટ જુઓ';

  @override
  String get notifActionViewReview => 'સમીક્ષા જુઓ';

  @override
  String get notifActionSecuritySettings => 'સુરક્ષા સેટિંગ્સ';

  @override
  String get notifActionViewDetails => 'વિગતો જુઓ';

  @override
  String savedTitle(int count) {
    return 'સાચવેલ ($count)';
  }

  @override
  String get savedCompareToggle => 'તુલના';

  @override
  String get savedAlertsTooltip => 'એલર્ટ';

  @override
  String get savedToggleLayoutTooltip => 'લેઆઉટ બદલો';

  @override
  String get savedCompareBanner =>
      'સાથે-સાથે તુલના કરવા માટે 2–4 લિસ્ટિંગ પસંદ કરો';

  @override
  String savedCompareCta(int count) {
    return 'તુલના ($count)';
  }

  @override
  String get savedCompareMaxToast =>
      'વધુમાં વધુ 4 લિસ્ટિંગની તુલના કરી શકાય છે';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'સાચવ્યા પછી -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'પહેલા $formatted';
  }

  @override
  String get savedStatusSold => 'વેચાઈ ગયું';

  @override
  String get savedStatusExpired => 'સમાપ્ત';

  @override
  String get savedStatusRemoved => 'દૂર કરેલ';

  @override
  String get savedFindSimilar => 'આના જેવું શોધો';

  @override
  String get savedRemove => 'દૂર કરો';

  @override
  String get savedRemovedToast => 'સાચવેલમાંથી દૂર કર્યું';

  @override
  String get savedUndo => 'પાછું લાવો';

  @override
  String get savedUnwatchError => 'સાચવેલી વસ્તુ અપડેટ થઈ શકી નથી';

  @override
  String get savedEmptyTitle => 'હજુ સુધી કોઈ વસ્તુ સાચવેલી નથી';

  @override
  String get savedEmptySubtitle =>
      'ભાવમાં ઘટાડો ટ્રેક કરવા માટે કોઈપણ લિસ્ટિંગ પર હાર્ટ પર ટેપ કરો.';

  @override
  String get savedExploreNearby => 'નજીકમાં શોધો';

  @override
  String get savedLoadError => 'સાચવેલી વસ્તુઓ લોડ થઈ શકી નથી';

  @override
  String get savedRetry => 'ફરી પ્રયાસ કરો';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'ભાવ $original થી $amount ($pct%) ઘટ્યો';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'કસ્ટમ વિસ્તાર ($count બિંદુ)';
  }

  @override
  String get savedCustomArea => 'કસ્ટમ વિસ્તાર';

  @override
  String get searchHint => '\"બેંગલુરુમાં 45k થી ઓછામાં iPhone 14\" અજમાવો';

  @override
  String get searchRecentSearches => 'તાજેતરની શોધ';

  @override
  String get searchClearAll => 'બધું સાફ કરો';

  @override
  String get searchNearbyLocalities => 'નજીકના વિસ્તારો';

  @override
  String get searchTryExamples => 'મંગ્લિશ અને મલયાલમ અજમાવો';

  @override
  String get searchViewOnMap => 'નકશા પર જુઓ';

  @override
  String get searchOpenInBrowse => 'બ્રાઉઝમાં ખોલો';

  @override
  String get searchParsedFiltersLabel => 'ઓળખાયેલા ફિલ્ટર્સ';

  @override
  String get searchParseFallbackNotice =>
      'સ્માર્ટ પાર્સ ઉપલબ્ધ નથી — કીવર્ડ મેચ બતાવી રહ્યા છીએ';

  @override
  String get searchEditPriceTitle => 'મહત્તમ કિંમત બદલો';

  @override
  String get searchApply => 'લાગુ કરો';

  @override
  String get searchRemoveLimit => 'મર્યાદા દૂર કરો';

  @override
  String get searchCancel => 'રદ કરો';

  @override
  String get searchNoResultsTitle => 'કોઈ મેળ ખાતી જાહેરાત મળી નથી';

  @override
  String get searchNoResultsSubtitle =>
      'કોઈ ફિલ્ટર ચિપ દૂર કરો અથવા વધુ સામાન્ય શબ્દોથી શોધો.';

  @override
  String get searchErrorLoading => 'શોધ પરિણામો લોડ થઈ શક્યા નથી';

  @override
  String get searchRetry => 'ફરી પ્રયાસ કરો';

  @override
  String searchResultsCount(int count) {
    return '$count પરિણામો';
  }

  @override
  String get searchAreaSuggestion1 => 'બેંગલુરુ';

  @override
  String get searchAreaSuggestion2 => 'મુંબઈ';

  @override
  String get searchAreaSuggestion3 => 'દિલ્હી NCR';

  @override
  String get searchAreaSuggestion4 => 'હૈદરાબાદ';

  @override
  String get searchAreaSuggestion5 => 'કોચ્ચિ';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'વૉઇસ શોધ ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'કીબોર્ડ માઇકથી બોલો અથવા ઝડપી વાક્ય પર ટૅપ કરો...';

  @override
  String get searchVoiceSample1 => 'બેંગલુરુમાં 60k થી ઓછામાં Activa';

  @override
  String get searchVoiceSample2 => 'મુંબઈમાં 45k થી ઓછામાં iPhone 14';

  @override
  String get searchVoiceSample3 => 'કોચ્ચિમાં 2 BHK ભાડે';

  @override
  String get searchActionLabel => 'શોધો';

  @override
  String get searchPhotoSearchChip => 'ફોટો શોધ';

  @override
  String get searchVisualAppBarTitle => 'વિઝ્યુઅલ ઇમેજ શોધ';

  @override
  String get searchVisualOfflineBanner =>
      'ઇમેજ શોધ સેવા ઉપલબ્ધ નથી — ઓનલાઇન થાઓ ત્યારે ફરી પ્રયાસ કરો.';

  @override
  String get searchVisualTakePhoto => 'ફોટો લો';

  @override
  String get searchVisualFromGallery => 'ગેલેરીમાંથી';

  @override
  String get searchVisualTrySamples => 'નમૂના વિઝ્યુઅલ શોધ અજમાવો';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'વિઝ્યુઅલ મેચ ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% મેચ';
  }

  @override
  String get searchVisualEmptyTitle => 'નજીકમાં કોઈ મેળ ખાતી જાહેરાત મળી નથી';

  @override
  String get searchVisualEmptySubtitle =>
      'બીજો એંગલ અજમાવો અથવા નજીકની બધી શ્રેણીઓ બ્રાઉઝ કરો.';

  @override
  String get searchVisualBrowseNearby => 'નજીકમાં બ્રાઉઝ કરો';

  @override
  String get searchPhotoCardTitle => 'ફોટો દ્વારા શોધો';

  @override
  String get searchPhotoIdleSubtitle =>
      'નજીકમાં સમાન વસ્તુઓ શોધવા ફોટો પસંદ કરો';

  @override
  String get searchPhotoPickingSubtitle => 'ફોટો પિકર ખૂલી રહ્યું છે...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'છબીનું વિશ્લેષણ થઈ રહ્યું છે...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'મેળ ખાતી શ્રેણી: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'ફોટો મેચિંગ માટે તૈયાર છે';

  @override
  String get searchPhotoErrorSubtitle =>
      'ફોટોનું વિશ્લેષણ થઈ શક્યું નથી. કૃપા કરીને ફરી પ્રયાસ કરો.';

  @override
  String get searchPhotoClearTooltip => 'ફોટો સાફ કરો';

  @override
  String get searchPhotoChooseButton => 'ફોટો પસંદ કરો';

  @override
  String get searchVoiceListening => 'સાંભળી રહ્યા છીએ...';

  @override
  String get searchVoiceSwitchLanguage => 'વૉઇસ ભાષા બદલો';

  @override
  String get sellTitle => 'વસ્તુ વેચો';

  @override
  String sellEditTitle(String code) {
    return '$code સંપાદિત કરો';
  }

  @override
  String get sellStepPhotos => 'ફોટા';

  @override
  String get sellStepSpecs => 'વિગતો';

  @override
  String get sellStepLocation => 'સ્થાન';

  @override
  String get sellStepPrice => 'કિંમત';

  @override
  String get sellStepReview => 'સમીક્ષા';

  @override
  String get sellPhoneGateTitle => 'પહેલા તમારો ફોન ચકાસો';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox ને સુરક્ષિત રાખવા માટે, લિસ્ટિંગ બનાવતા પહેલા ફોન OTP ચકાસણી જરૂરી છે.';

  @override
  String get sellVerifyNow => 'હમણાં ફોન ચકાસો';

  @override
  String get sellPickModeTitle => 'કેટેગરી મોડ પસંદ કરો';

  @override
  String get sellPickCategoryTitle => 'કેટેગરી પસંદ કરો';

  @override
  String get sellAddFromCamera => 'કેમેરા';

  @override
  String get sellAddFromGallery => 'ગેલેરી';

  @override
  String get sellCoverBadge => 'કવર';

  @override
  String get sellInAppBadge => 'એપમાં';

  @override
  String get sellProcessingBadge => 'પ્રક્રિયા ચાલુ છે...';

  @override
  String get sellFailedBadge => 'નિષ્ફળ';

  @override
  String get sellWaitingForCategory => 'કેટેગરી પસંદ કર્યા પછી અપલોડ થશે';

  @override
  String get sellWaitingToUpload => 'અપલોડની રાહ જોઈ રહ્યું છે';

  @override
  String get sellRetryUpload => 'ફરીથી અપલોડ કરો';

  @override
  String get sellPhotosInProgress =>
      'તમારા ફોટા હજી તૈયાર થઈ રહ્યા છે. તે તૈયાર થતાં જ તમે પ્રકાશિત કરી શકો છો.';

  @override
  String get sellPhotoHint =>
      'ઓછામાં ઓછો 1 ફોટો ઉમેરો (મહત્તમ 15). કવર ફોટોનો ક્રમ બદલવા ટાઇલ્સ ખેંચો.';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'સક્રિય લિસ્ટિંગનો છેલ્લો ફોટો કાઢી શકાતો નથી.';

  @override
  String get sellListingTypeLabel => 'લિસ્ટિંગનો પ્રકાર';

  @override
  String get sellTypeSale => 'વેચાણ';

  @override
  String get sellTypeRent => 'ભાડે';

  @override
  String get sellTypeGiveaway => 'મફત આપવું';

  @override
  String get sellConditionLabel => 'સ્થિતિ';

  @override
  String get sellTitleLabel => 'શીર્ષક *';

  @override
  String get sellTitleHint => 'દા.ત. Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'વર્ણન';

  @override
  String get sellDescriptionHint => 'મુખ્ય વિગતો, ઉંમર અને કોઈપણ ખામીઓ જણાવો.';

  @override
  String get sellLocalitySearchHint => 'સમગ્ર ભારતમાં વિસ્તાર શોધો';

  @override
  String get sellUseGps => 'GPS વાપરો';

  @override
  String get sellOutsideServiceArea =>
      'કૃપા કરીને ભારતની અંદર માન્ય સ્થાન પસંદ કરો. તમે હજી પણ ડ્રાફ્ટ તરીકે સાચવી શકો છો.';

  @override
  String get sellPrivacyLabel => 'સ્થાનની ગોપનીયતા';

  @override
  String get sellPrecisionApproximate => 'આશરે (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'ભલામણ કરેલ. ચોક્કસ પિનને 250–600m સુધી અસ્પષ્ટ રાખે છે અને પ્લોટની સીમા છુપાવે છે.';

  @override
  String get sellPrecisionExact => 'ચોક્કસ સ્થાન';

  @override
  String get sellPrecisionExactWarning =>
      'ચેતવણી: તમારો ચોક્કસ પિન અને પ્લોટની સીમા જાહેરમાં દેખાશે.';

  @override
  String get sellBoundaryTitle => 'પ્લોટ સીમા ડ્રોઅર';

  @override
  String get sellBoundaryHint =>
      'પ્લોટની રૂપરેખા બનાવવા નકશા પર ખૂણાઓ પર ટૅપ કરો (ઓછામાં ઓછા 3 શિરોબિંદુઓ).';

  @override
  String get sellBoundarySelfIntersectError =>
      'સીમાની રેખાઓ એકબીજાને ઓળંગી શકતી નથી.';

  @override
  String get sellBoundaryApproxWarning =>
      'સ્થાનની ચોકસાઈ \'ચોક્કસ\' પર સેટ ન હોય ત્યાં સુધી પ્લોટની સીમાઓ જાહેરમાં છુપાયેલી રહે છે.';

  @override
  String get sellUndo => 'પૂર્વવત્ કરો';

  @override
  String get sellClear => 'સાફ કરો';

  @override
  String get sellApplyArea => 'લિસ્ટિંગમાં વિસ્તાર લાગુ કરો';

  @override
  String get sellPriceLabel => 'કિંમત (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'વસ્તુની કિંમત (₹ INR)';

  @override
  String get sellItemPriceHelper => 'વસ્તુની સંપૂર્ણ કિંમત';

  @override
  String get sellMonthlyRentLabel => 'માસિક ભાડું (₹ / મહિનો)';

  @override
  String get sellTotalPlotPriceLabel => 'કુલ પ્લોટ કિંમત (₹)';

  @override
  String get sellTotalLotPriceLabel => 'કુલ લોટ કિંમત (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'કુલ મિલકત કિંમત (₹)';

  @override
  String get sellTotalPriceSegment => 'કુલ કિંમત';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return '$unitTitle દીઠ કિંમત (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'પ્લોટ વિસ્તાર';

  @override
  String get sellLotQuantityInlineLabel => 'લોટ જથ્થો';

  @override
  String get sellUnitInlineLabel => 'એકમ';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'દોરેલ પ્લોટ વિસ્તાર વાપરો ($centsText cent)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'કુલ લિસ્ટિંગ કિંમત ગણવા માટે ઉપર $unitPlural માં પ્લોટ વિસ્તાર દાખલ કરો.';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'કુલ લિસ્ટિંગ કિંમત ગણવા માટે ઉપર લોટ જથ્થો (2+) દાખલ કરો.';

  @override
  String get sellPerUnitRateHeading => 'એકમ દીઠ દર';

  @override
  String get sellTotalListingPriceHeading => 'કુલ કિંમત';

  @override
  String get sellFreeGiveawayNote => 'મફત આપવાના લિસ્ટિંગ ₹0 (મફત) પર લૉક છે.';

  @override
  String get sellMissingZeroWarning =>
      'આ કિંમત સમાન લિસ્ટિંગ કરતાં ઘણી ઓછી લાગે છે. શું તમે શૂન્ય ભૂલી ગયા?';

  @override
  String get sellNegotiableLabel => 'કિંમતમાં ફેરફાર શક્ય';

  @override
  String get sellExchangeLabel => 'બદલામાં આપવા તૈયાર';

  @override
  String get sellReviewTitle => 'પ્રકાશિત કરવા તૈયાર છો?';

  @override
  String get sellCheckPhotos => 'ઓછામાં ઓછો 1 તૈયાર ફોટો';

  @override
  String get sellCheckCategory => 'કેટેગરી પસંદ કરેલ';

  @override
  String get sellCheckTitle => 'શીર્ષક (5+ અક્ષરો)';

  @override
  String get sellCheckPrice => 'માન્ય પૂર્ણાંક INR કિંમત';

  @override
  String get sellCheckArea => 'માન્ય સ્થાન પિન';

  @override
  String get sellCheckBoundary => 'માન્ય સીમા બહુકોણ';

  @override
  String get sellOfflineSavedHint =>
      'ડ્રાફ્ટ સ્થાનિક રીતે સાચવ્યો — ઓનલાઇન થતાં સિંક થશે.';

  @override
  String get sellConnectToPublish => 'પ્રકાશિત કરવા ઇન્ટરનેટ સાથે જોડાઓ';

  @override
  String get sellBack => 'પાછળ';

  @override
  String get sellNext => 'આગળ';

  @override
  String get sellSaveDraft => 'ડ્રાફ્ટ સાચવો';

  @override
  String get sellPublish => 'લિસ્ટિંગ પ્રકાશિત કરો';

  @override
  String get sellSaveChanges => 'ફેરફારો સાચવો';

  @override
  String get sellDiscardDraft => 'ડ્રાફ્ટ કાઢી નાખો';

  @override
  String get sellSaveAndExit => 'ડ્રાફ્ટ સાચવો અને બહાર નીકળો';

  @override
  String get sellExitConfirmTitle =>
      'બહાર નીકળતા પહેલા તમારો ડ્રાફ્ટ સાચવવો છે?';

  @override
  String get sellPublishedTitle => 'લિસ્ટિંગ લાઇવ છે!';

  @override
  String get sellPendingReviewTitle => 'લિસ્ટિંગ સમીક્ષા માટે સબમિટ થયું';

  @override
  String get sellDone => 'પૂર્ણ';

  @override
  String get sellVideoErrAlreadyAttached =>
      'દરેક લિસ્ટિંગ સાથે ફક્ત 1 ટૂંકો વિડિયો જોડી શકાય છે.';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'અસમર્થિત ફોર્મેટ. MP4, MOV અથવા WebM વાપરો.';

  @override
  String get sellVideoErrUnsupportedMime =>
      'અસમર્થિત MIME પ્રકાર. MP4, MOV અથવા WebM વાપરો.';

  @override
  String get sellVideoErrInvalidDuration =>
      'વિડિયોનો સમયગાળો 0 સેકન્ડથી વધુ હોવો જોઈએ.';

  @override
  String get sellVideoErrTooLong =>
      'વિડિયો 30 સેકન્ડ કે તેથી ટૂંકો હોવો જોઈએ. લાંબા વિડિયો માટે YouTube લિંક પેસ્ટ કરો.';

  @override
  String get sellVideoErrInvalidSize => 'વિડિયો ફાઇલ ખાલી લાગે છે.';

  @override
  String get sellVideoErrRawTooLarge =>
      'મૂળ વિડિયો 200 MB કે તેથી નાનો હોવો જોઈએ. મોટા વિડિયો માટે YouTube લિંક વાપરો.';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'કમ્પ્રેસ્ડ વિડિયો હજી પણ 50 MB થી વધુ છે. કૃપા કરીને તેને ટ્રિમ કરો અથવા YouTube લિંક વાપરો.';

  @override
  String get sellVideoErrPickerUnavailable =>
      'આ ઉપકરણ પર વિડિયો પિકર ઉપલબ્ધ નથી.';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'સાંભળી રહ્યું છે... રોકવા માટે ટૅપ કરો';

  @override
  String get sellVoiceDictate => 'બોલીને વર્ણન લખો';

  @override
  String get sellHintNoPhotosTitle => 'ઓછામાં ઓછો 1 ફોટો ઉમેરો';

  @override
  String get sellHintNoPhotosBody =>
      'પ્રકાશિત કરતા પહેલા લિસ્ટિંગ માટે સ્પષ્ટ કવર ફોટો જરૂરી છે.';

  @override
  String get sellHintFewPhotosTitle => 'ઝડપી જવાબ માટે વધુ ખૂણાના ફોટા ઉમેરો';

  @override
  String get sellHintFewPhotosBody =>
      '3+ ફોટાવાળા લિસ્ટિંગને સામાન્ય રીતે ખરીદદારો તરફથી વધુ ચેટ મળે છે.';

  @override
  String get sellHintShortDescTitle => 'તમારું વર્ણન વિસ્તૃત કરો';

  @override
  String get sellHintShortDescBody =>
      'ઉંમર, સ્થિતિ અને સાથે આવતી એક્સેસરીઝ જણાવો અથવા વૉઇસ ઇનપુટ વાપરો.';

  @override
  String get sellHintPriceMissingZeroTitle => 'કિંમત અસામાન્ય રીતે ઓછી લાગે છે';

  @override
  String get sellHintPriceMissingZeroBody =>
      'સમાન સ્થાનિક લિસ્ટિંગની સરખામણીમાં શૂન્ય રહી ગયું નથી ને તે ફરી ચકાસો.';

  @override
  String get sellHintPriceAboveMarketTitle => 'સામાન્ય સ્થાનિક કિંમત કરતાં વધુ';

  @override
  String get sellHintPriceAboveMarketBody =>
      'સ્પર્ધાત્મક કિંમત રાખવાનું વિચારો અથવા કિંમતને \'ફેરફાર શક્ય\' તરીકે ચિહ્નિત કરો.';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'વૉઇસ વર્ણન ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'કીબોર્ડ માઇક વાપરો અથવા બોલેલા મુખ્ય મુદ્દાઓ ટાઇપ કરો...';

  @override
  String get sellVoiceSheetAppend => 'વર્ણનમાં ઉમેરો';

  @override
  String get sellGpsUnavailable =>
      'લાઇવ GPS વાંચી શકાયું નથી — કૃપા કરીને સ્થાન પરવાનગી/GPS ચકાસો.';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'આ $currentLabel ને બદલે $suggestedLabel જેવું લાગે છે.';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel પર બદલો';
  }

  @override
  String get sellModeConflictKeep => 'હાલનું રાખો';

  @override
  String get sellEnglishOnlyMessage =>
      'કૃપા કરીને લિસ્ટિંગની વિગતો અંગ્રેજીમાં લખો. ખરીદદારો તેને આપમેળે તેમની ભાષામાં જોશે.';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'આપમેળે ગણતરી: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle => 'ગોપનીયતા સ્થાન શિફ્ટ (3 km સુધી)';

  @override
  String get sellPrivacyShiftBody =>
      'જાહેર પિનને નજીકના વિસ્તારમાં 3 km સુધી ખસેડીને તમારું ચોક્કસ ઘર છુપાવો. તમારું સાચું સ્થાન ક્યારેય સાચવવામાં કે ખરીદદારોને બતાવવામાં આવતું નથી.';

  @override
  String get sellPrivacyRadiusStandard => 'માનક (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km ની અંદર';

  @override
  String get sellPrivacyRadius3Km => '3 km ની અંદર';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'મહત્તમ ત્રિજ્યા: $maxKm km · હાલનો શિફ્ટ: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI ફોટો ડ્રાફ્ટ';

  @override
  String get sellAiDraftCta => 'AI થી આપમેળે ભરો';

  @override
  String get sellAiDraftApplyAll => 'બધું લાગુ કરો';

  @override
  String get sellAiDraftPromptLabel => 'AI માટે ઝડપી વિગતો ઉમેરો (વૈકલ્પિક)';

  @override
  String get sellAiDraftPromptHint =>
      'દા.ત. 10 cent plot 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI તમારા ફોટા અને નોંધો પરથી કેટેગરી, શીર્ષક, વર્ણન, કિંમત અને વિગતો ભરે છે.';

  @override
  String get sellAiDraftSubmitting =>
      'AI વિશ્લેષણ માટે ફોટા સબમિટ થઈ રહ્યા છે...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'ફોટાનું વિશ્લેષણ ચાલુ છે... (પ્રયાસ $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'જાતે ચાલુ રાખો';

  @override
  String get sellAiDraftContinueManuallyShort => 'જાતે ચાલુ રાખો';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'પ્રકાશિત લિસ્ટિંગ પર કેટેગરી લૉક હોય છે. $suggestedLabel માં પોસ્ટ કરવા નવું લિસ્ટિંગ બનાવો.';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return 'આ $currentLabel ને બદલે $suggestedLabel જેવું લાગે છે. આપમેળે બદલવા માટે \"બધું લાગુ કરો\" પર ટૅપ કરો.';
  }

  @override
  String get sellAiDraftRegenerate => 'ફરીથી બનાવો';

  @override
  String get sellAiDraftTimeout =>
      'AI ઓટો-ફિલનો સમય પૂરો થયો. વિગતો જાતે ભરો અથવા ફરી પ્રયાસ કરો.';

  @override
  String get sellAiDraftFailed =>
      'AI ઓટો-ફિલ નિષ્ફળ ગયું. જાતે ચાલુ રાખો અથવા ફરી પ્રયાસ કરો.';

  @override
  String get sellAiDraftRetry => 'ફરી પ્રયાસ કરો';

  @override
  String get sellHintsBannerTitle => 'પ્રકાશિત કરતા પહેલા';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cent · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'પ્લોટ ફિટ કરો';

  @override
  String get sellVideoExternalUrlInvalid =>
      'માન્ય YouTube, Instagram Reel અથવા Facebook વિડિયો લિંક દાખલ કરો';

  @override
  String get sellVideoTitle => 'ટૂંકો વિડિયો (વૈકલ્પિક)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · આપમેળે કમ્પ્રેસ્ડ <= 30 MB (મહત્તમ 50 MB)';

  @override
  String get sellVideoCancel => 'રદ કરો';

  @override
  String get sellVideoAttach => 'જોડો';

  @override
  String get sellVideoRemoveTooltip => 'વિડિયો દૂર કરો';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'ઝડપી અપલોડ માટે વિડિયો ઑપ્ટિમાઇઝ થઈ રહ્યો છે… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'અથવા YouTube / Instagram / Facebook લિંક';

  @override
  String get sellVideoExternalUrlHelper =>
      'કોઈપણ લંબાઈનો વિડિયો માન્ય છે (વૈકલ્પિક)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel થી સભ્ય';
  }

  @override
  String get sellerActiveTab => 'સક્રિય જાહેરાતો';

  @override
  String get sellerSoldTab => 'વેચાયેલ';

  @override
  String get sellerSoldCountLabel => 'વેચાયેલ';

  @override
  String get sellerRatingLabel => 'રેટિંગ';

  @override
  String get sellerReportSeller => 'વેચનારની જાણ કરો';

  @override
  String get sellerBlockSeller => 'વેચનારને બ્લોક કરો';

  @override
  String get sellerUnblockSeller => 'વેચનારને અનબ્લોક કરો';

  @override
  String get sellerBlockedBanner => 'તમે આ વેચનારને બ્લોક કર્યા છે.';

  @override
  String get sellerReportSubmitted => 'રિપોર્ટ સબમિટ થયો. આભાર.';

  @override
  String get sellerUnavailableTitle => 'આ વેચનારની પ્રોફાઇલ ઉપલબ્ધ નથી';

  @override
  String get sellerNoActiveListings =>
      'હાલમાં આ વેચનારની કોઈ સક્રિય જાહેરાત નથી.';

  @override
  String get sellerNoSoldListings => 'હજુ સુધી કોઈ વેચાયેલી જાહેરાત નથી.';

  @override
  String get sellerLoadMore => 'વધુ લોડ કરો';

  @override
  String get sellerRetry => 'ફરી પ્રયાસ કરો';

  @override
  String get sellerCancel => 'રદ કરો';

  @override
  String get sellerConfirm => 'પુષ્ટિ કરો';

  @override
  String get sellerBlockConfirmBody =>
      'તમને હવે આ વેચનારની જાહેરાતો દેખાશે નહીં.';

  @override
  String get sellerPhoneVerified => 'ફોન ચકાસાયેલ';

  @override
  String get sellerEmailVerified => 'ઇમેઇલ ચકાસાયેલ';

  @override
  String get sellerIdVerified => 'ID ચકાસાયેલ';

  @override
  String get sellerRepliesWhenAvailable => 'ઉપલબ્ધ હોય ત્યારે જવાબ આપે છે';

  @override
  String get sellerRepliesIn30Min => 'સામાન્ય રીતે ~30 મિનિટમાં જવાબ આપે છે';

  @override
  String get sellerRepliesWithin2Hrs => 'સામાન્ય રીતે 2 કલાકમાં જવાબ આપે છે';

  @override
  String get sellerRepliesWithinDay => 'સામાન્ય રીતે એક દિવસમાં જવાબ આપે છે';

  @override
  String get sellerDealerGstVerified => 'ચકાસાયેલ ડીલર (GST)';

  @override
  String get sellerReviewsTab => 'રિવ્યૂ';

  @override
  String get sellerReviewsUnavailable => 'હજુ સુધી કોઈ ચકાસાયેલ રિવ્યૂ નથી.';

  @override
  String get sellerNoVerifiedDealReviews =>
      'હજુ સુધી કોઈ ચકાસાયેલ ડીલ રિવ્યૂ નથી.';

  @override
  String get sellerReviewTagPunctual => 'સમયપાબંદ';

  @override
  String get sellerReviewTagFairPrice => 'વાજબી કિંમત';

  @override
  String get sellerReviewTagItemAsDescribed => 'વર્ણન મુજબ';

  @override
  String get sellerReviewTagResponsive => 'ઝડપી પ્રતિસાદ';

  @override
  String get sellerReviewTagPolite => 'વિનમ્ર';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14 દિવસ સબમિટ સમય • 48 કલાક એકવાર ફેરફાર';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName માટે ચકાસાયેલ રિવ્યૂ લખો';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName સાથેની તમારી ડીલને રેટ કરો';
  }

  @override
  String get sellerReviewCommentHint => 'ડીલનો અનુભવ શેર કરો (વૈકલ્પિક)';

  @override
  String get sellerReviewWindowClosed =>
      'રિવ્યૂ સબમિટ કરવાની 14 દિવસની સમયમર્યાદા પૂર્ણ થઈ ગઈ છે.';

  @override
  String get sellerReviewSaveSingleEdit => 'એકમાત્ર ફેરફાર સાચવો';

  @override
  String get sellerReviewSubmitVerified => 'ચકાસાયેલ રિવ્યૂ સબમિટ કરો';

  @override
  String get sellerReviewEditedBadge => 'સંપાદિત (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 કલાક એકવાર ફેરફાર ખુલ્લો';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 દિવસ ચકાસાયેલ ડીલ';

  @override
  String get sellerReviewVerifiedDealBadge => 'ચકાસાયેલ ડીલ';

  @override
  String get sellerReviewEditOnceButton => 'એકવાર ફેરફાર કરો (48 કલાક)';

  @override
  String get settingsAppBarTitle => 'સેટિંગ્સ';

  @override
  String get settingsSectionLanguage => 'ભાષા અને પ્રદેશ';

  @override
  String get settingsSectionAppearance => 'દેખાવ અને ડેટા';

  @override
  String get settingsThemeTitle => 'થીમ';

  @override
  String get settingsThemeSystem => 'સિસ્ટમ';

  @override
  String get settingsThemeLight => 'લાઇટ';

  @override
  String get settingsThemeDark => 'ડાર્ક';

  @override
  String get settingsNightMapTitle => 'નાઇટ મેપ મોડ';

  @override
  String get settingsNightMapAuto => 'ઓટો (6 PM–6 AM IST)';

  @override
  String get settingsNightMapDark => 'હંમેશા ડાર્ક';

  @override
  String get settingsNightMapMatch => 'એપ મુજબ';

  @override
  String get settingsLowDataTitle => 'લો-ડેટા મોડ';

  @override
  String get settingsLowDataSubtitle =>
      'નાની 320px ઇમેજ વાપરો અને પ્રીફેચિંગ બંધ કરો';

  @override
  String get settingsSectionPrivacy => 'ગોપનીયતા અને સુરક્ષા';

  @override
  String get settingsLocationPrecisionTitle => 'ડિફોલ્ટ લોકેશન ચોકસાઈ';

  @override
  String get settingsPrecisionApprox => 'અંદાજિત (250–600m · ભલામણ કરેલ)';

  @override
  String get settingsPrecisionExact => 'ચોક્કસ પિન';

  @override
  String get settingsShowPhoneTitle => 'મંજૂર ડીલમાં ફોન નંબર બતાવો';

  @override
  String get settingsBlockedUsersTitle => 'બ્લોક કરેલા યુઝર્સ';

  @override
  String get settingsNoBlockedUsers => 'કોઈ બ્લોક કરેલા યુઝર્સ નથી.';

  @override
  String get settingsUnblock => 'અનબ્લોક કરો';

  @override
  String get settingsSectionNotifications => 'નોટિફિકેશન અને શાંત સમય';

  @override
  String get settingsNotifNewMatch => 'સેવ કરેલી સર્ચના નવા મેચ';

  @override
  String get settingsNotifPriceDrop => 'ભાવમાં ઘટાડો';

  @override
  String get settingsNotifMessages => 'ચેટ મેસેજ';

  @override
  String get settingsNotifOffers => 'ઓફર્સ અને મુલાકાતો';

  @override
  String get settingsNotifMarketing => 'ટિપ્સ અને અપડેટ્સ';

  @override
  String get settingsQuietHoursTitle => 'શાંત સમય (22:00–07:00 IST · તબક્કો 2)';

  @override
  String get settingsSectionLegal => 'કાનૂની અને ફરિયાદ અધિકારી';

  @override
  String get settingsProhibitedTitle => 'પ્રતિબંધિત વસ્તુઓની નીતિ';

  @override
  String get settingsGrievanceTitle => 'ફરિયાદ અધિકારી (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'કાનૂની માહિતી અને નીતિ જુઓ';

  @override
  String get settingsSectionAccount => 'તમારો ડેટા અને એકાઉન્ટ';

  @override
  String get settingsExportDataTitle => 'મારો ડેટા એક્સપોર્ટ કરો (DPDP)';

  @override
  String get settingsExportQueued =>
      'ડેટા એક્સપોર્ટની વિનંતી મળી (24 કલાકમાં તૈયાર થશે).';

  @override
  String get settingsExportReady => 'તમારો ડેટા એક્સપોર્ટ તૈયાર છે.';

  @override
  String get settingsLogoutTitle => 'લોગ આઉટ';

  @override
  String get settingsLogoutAllDevices => 'બધા ડિવાઇસમાંથી સાઇન આઉટ કરો';

  @override
  String get settingsDeleteAccountTitle => 'એકાઉન્ટ ડિલીટ કરો';

  @override
  String get settingsDeleteAccountWarning =>
      'કાયમી ધોરણે ભૂંસી નાખવાની પુષ્ટિ કરવા માટે મોટા અક્ષરોમાં DELETE લખો. આ પૂર્વવત્ કરી શકાશે નહીં.';

  @override
  String get settingsCancel => 'રદ કરો';

  @override
  String get settingsConfirmDelete => 'કાયમી ડિલીટ કરો';

  @override
  String get settingsActiveDealConflictTitle => 'સક્રિય ડીલ ચાલુ છે';

  @override
  String get settingsSectionSupportAbout => 'સપોર્ટ અને વિશે';

  @override
  String get settingsShareAppTitle => 'Sell-Ox શેર કરો';

  @override
  String get settingsShareAppSubtitle => 'મિત્રો અને પડોશીઓને એપની ભલામણ કરો';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox શેર કરો';

  @override
  String get settingsShareButtonLabel => 'શેર કરો';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox જુઓ — કેરળ માટે મેપ-ફર્સ્ટ હાઇપરલોકલ માર્કેટપ્લેસ! આસપાસ સુરક્ષિત રીતે ખરીદો અને વેચો: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play પર રેટ કરો';

  @override
  String get settingsRateAppSubtitle =>
      'ટૂંકી સમીક્ષા આપીને Sell-Ox ને સપોર્ટ કરો';

  @override
  String get settingsHelpFaqTitle => 'મદદ અને FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'સામાન્ય પ્રશ્નો અને ઝડપી જવાબો';

  @override
  String get settingsHelpFooterPrompt => 'હજુ પણ મદદ જોઈએ છે?';

  @override
  String get settingsHelpFooterButton => 'હજુ મદદ જોઈએ છે? પ્રતિસાદ મોકલો';

  @override
  String get settingsHelpGrievanceLabel => 'ફરિયાદ અધિકારી';

  @override
  String get settingsSendFeedbackTitle => 'પ્રતિસાદ મોકલો';

  @override
  String get settingsSendFeedbackSubtitle =>
      'અમારી ટીમ સાથે બગ, વિચારો અથવા પ્રશંસા શેર કરો';

  @override
  String get settingsFeedbackCategoryLabel => 'શ્રેણી';

  @override
  String get settingsFeedbackCategoryBug => 'બગ';

  @override
  String get settingsFeedbackCategoryIdea => 'વિચાર';

  @override
  String get settingsFeedbackCategoryPraise => 'પ્રશંસા';

  @override
  String get settingsFeedbackCategoryOther => 'અન્ય';

  @override
  String get settingsFeedbackRatingLabel => 'રેટિંગ (વૈકલ્પિક)';

  @override
  String get settingsFeedbackMessageHint =>
      'તમારો અભિપ્રાય જણાવો (ઓછામાં ઓછા 3 અક્ષરો)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'કૃપા કરીને ઓછામાં ઓછા 3 અક્ષરો દાખલ કરો.';

  @override
  String get settingsFeedbackSubmit => 'પ્રતિસાદ સબમિટ કરો';

  @override
  String get settingsFeedbackSuccessTitle => 'આભાર! પ્રતિસાદ મળી ગયો છે.';

  @override
  String get settingsFeedbackSuccessBody =>
      'અમારી ટીમ Sell-Ox ને વધુ બહેતર બનાવવા તેની સમીક્ષા કરશે.';

  @override
  String get settingsFeedbackError =>
      'પ્રતિસાદ મોકલી શકાયો નથી. કૃપા કરીને ફરી પ્રયાસ કરો.';

  @override
  String get settingsFeedbackRateButton => 'Google Play પર રેટ કરો';

  @override
  String get settingsFeedbackDone => 'પૂર્ણ';

  @override
  String get settingsConfirmExitTitle => 'બહાર નીકળતા પહેલા પુષ્ટિ કરો';

  @override
  String get settingsConfirmExitSubtitle =>
      'બેક દબાવતી વખતે પુષ્ટિ ડાયલોગ બતાવો';

  @override
  String get settingsAppVersionTitle => 'એપ વર્ઝન';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox માંથી બહાર નીકળવું છે?';

  @override
  String get settingsExitDialogBody => 'શું તમે એપમાંથી બહાર નીકળવા માંગો છો?';

  @override
  String get settingsExitDialogDontAskAgain => 'ફરીથી પૂછશો નહીં';

  @override
  String get settingsExitDialogConfirm => 'બહાર નીકળો';

  @override
  String get settingsMoreLanguages => 'વધુ ભાષાઓ';

  @override
  String get settingsFaq1Q =>
      '1. મેપ પિન અને ગોપનીયતા ઓફસેટ કેવી રીતે કામ કરે છે?';

  @override
  String get settingsFaq1A =>
      'ડિફોલ્ટ રૂપે, લિસ્ટિંગ અંદાજિત લોકેશન ઓફસેટ (250–600m) વાપરે છે જેથી તમારા ઘરનું ચોક્કસ સરનામું ખાનગી રહે. તમે સેટિંગ્સ → ગોપનીયતા અને સુરક્ષા અથવા દરેક લિસ્ટિંગમાં આ બદલી શકો છો.';

  @override
  String get settingsFaq2Q =>
      '2. AI ફોટો ડ્રાફ્ટ વડે જાહેરાત કેવી રીતે પોસ્ટ કરવી?';

  @override
  String get settingsFaq2A =>
      'વેચો ટેબ પર ટેપ કરો, તમારી વસ્તુના ફોટા લો અથવા અપલોડ કરો અને AI ડ્રાફ્ટ પર ટેપ કરો. Sell-Ox શીર્ષક, શ્રેણી, વર્ણન અને અંદાજિત ભાવ સૂચવે છે જેને તમે પ્રકાશિત કરતા પહેલા ચકાસી શકો છો.';

  @override
  String get settingsFaq3Q =>
      '3. ચેટ, ઓફર અથવા SafeMeetSpot મુલાકાત કેવી રીતે શેડ્યૂલ કરવી?';

  @override
  String get settingsFaq3A =>
      'કોઈપણ લિસ્ટિંગ ખોલો અને ચેટ પર ટેપ કરો. વાતચીતમાં તમે નિર્ધારિત ભાવની ઓફર મોકલી શકો છો અથવા નજીકના SafeMeetSpot જાહેર સ્થળ પર મુલાકાત શેડ્યૂલ કરી શકો છો.';

  @override
  String get settingsFaq4Q =>
      '4. મારું એકાઉન્ટ (ફોન / DigiLocker / ડીલર) કેવી રીતે વેરિફાય કરવું?';

  @override
  String get settingsFaq4A =>
      'હું → વેરિફિકેશન પર જાઓ. જાહેરાત પોસ્ટ કરતા પહેલા ફોન વેરિફિકેશન જરૂરી છે. તમે વૈકલ્પિક રીતે DigiLocker દ્વારા ઓળખ વેરિફાય કરી શકો છો અથવા ડીલર બેજ માટે દસ્તાવેજો સબમિટ કરી શકો છો.';

  @override
  String get settingsFaq5Q =>
      '5. યુઝર અથવા લિસ્ટિંગની ફરિયાદ અથવા બ્લોક કેવી રીતે કરવું?';

  @override
  String get settingsFaq5A =>
      'લિસ્ટિંગ અથવા ચેટ મેનુ (⋮) ખોલો અને રિપોર્ટ અથવા બ્લોક પસંદ કરો. તમે ગમે ત્યારે સેટિંગ્સ → ગોપનીયતા અને સુરક્ષા → બ્લોક કરેલા યુઝર્સમાં જઈને અનબ્લોક કરી શકો છો.';

  @override
  String get settingsFaq6Q =>
      '6. રેફરલ ક્રેડિટ વડે લિસ્ટિંગ બૂસ્ટ કેવી રીતે કરવું?';

  @override
  String get settingsFaq6A =>
      'હું → રેફર અને ફ્રી બૂસ્ટ્સમાંથી તમારો ઇન્વાઇટ કોડ શેર કરો. જ્યારે મિત્રો જોડાય અને વેરિફાય કરે, ત્યારે તમને ક્રેડિટ મળે છે જેનાથી તમે તમારા લિસ્ટિંગ બૂસ્ટ કરી શકો છો.';

  @override
  String get settingsFaq7Q =>
      '7. મારું એકાઉન્ટ અને ડેટા એક્સપોર્ટ અથવા ડિલીટ કેવી રીતે કરવું?';

  @override
  String get settingsFaq7A =>
      'સેટિંગ્સ → તમારો ડેટા અને એકાઉન્ટ પર જાઓ. તમે DPDP ડેટા એક્સપોર્ટની વિનંતી કરી શકો છો અથવા DELETE લખીને તમારું એકાઉન્ટ કાયમી ડિલીટ કરી શકો છો (કોઈ સક્રિય ડીલ ન હોય ત્યારે ઉપલબ્ધ).';

  @override
  String get settingsFaq8Q => '8. એપની ભાષા કેવી રીતે બદલવી?';

  @override
  String get settingsFaq8A =>
      'અંગ્રેજી અને મલયાલમ વચ્ચે તરત સ્વિચ કરવા માટે સેટિંગ્સ → ભાષા અને પ્રદેશ ખોલો. વધુ ભારતીય ભાષાઓ ટૂંક સમયમાં આવી રહી છે.';

  @override
  String get settingsFaq9Q =>
      '9. બ્રોકર્સ અને ડીલર્સ માટે કઈ સુવિધાઓ ઉપલબ્ધ છે?';

  @override
  String get settingsFaq9A =>
      'વેરિફાઇડ ડીલર્સને વધુ સક્રિય લિસ્ટિંગ ક્વોટા, મારા લિસ્ટિંગ્સમાંથી બેચ ડ્રાફ્ટ અપલોડ, પ્રોફાઇલ પર ડીલર બેજ અને ઇન્વેન્ટરી મેનેજમેન્ટ ટૂલ્સ મળે છે.';

  @override
  String get settingsFaq10Q => '10. ફરિયાદ અધિકારીનો સંપર્ક કેવી રીતે કરવો?';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 હેઠળ, તમે અમારા ફરિયાદ અધિકારીને સીધો $email પર ઈમેલ કરી શકો છો. અમે 24 કલાકમાં સ્વીકાર કરીએ છીએ અને 15 દિવસમાં ઉકેલ લાવીએ છીએ.';
  }

  @override
  String get settingsQuietHoursIstTitle => 'શાંત સમય (IST)';

  @override
  String get settingsQuietHoursDisabled => 'બંધ છે';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'શરૂઆત: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'સમાપ્તિ: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode નોટિફિકેશન હંમેશા શાંત સમયને બાયપાસ કરે છે.';
  }

  @override
  String get settingsLowDataModeTileTitle => 'લો-ડેટા મોડ';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'મોબાઇલ ડેટા બચાવવા માટે નાના thumb_320 ઇમેજ પ્રિવ્યૂ વાપરો.';

  @override
  String get shellExitDialogTitle => 'Sell-Ox માંથી બહાર નીકળવું છે?';

  @override
  String get shellExitDialogBody => 'શું તમે એપમાંથી બહાર નીકળવા માંગો છો?';

  @override
  String get shellExitDialogDontAsk => 'ફરીથી પૂછશો નહીં';

  @override
  String get shellExitDialogCancel => 'રદ કરો';

  @override
  String get shellExitDialogConfirm => 'બહાર નીકળો';

  @override
  String get shellExitBackAgainHint => 'બહાર નીકળવા માટે ફરીથી બેક દબાવો';

  @override
  String get shellModePickerTitle => 'માર્કેટપ્લેસ મોડ પસંદ કરો';

  @override
  String get shellComingSoon => 'ટૂંક સમયમાં આવી રહ્યું છે';

  @override
  String get shellComingSoonTag => 'ટૂંક સમયમાં';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, ડિફોલ્ટ ત્રિજ્યા $km કિલોમીટર';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, ટૂંક સમયમાં આવી રહ્યું છે';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'હાલનો મોડ: $modeLabel. કેટેગરી મોડ બદલવા ટૅપ કરો';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI આસિસ્ટન્ટ';

  @override
  String get shellNotificationsLabel => 'સૂચનાઓ';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'સૂચનાઓ, $count વાંચવાની બાકી';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label ટૅબ';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label ટૅબ, $count વાંચવાના બાકી સંદેશાઓ';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label ટૅબ, ચકાસણી અથવા ક્રિયા બાકી છે';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'લિસ્ટિંગ બનાવો ($label)';
  }

  @override
  String get shellFiltersTitle => 'ફિલ્ટર્સ';

  @override
  String get shellFiltersReset => 'રીસેટ કરો';

  @override
  String shellFiltersShowCount(int count) {
    return '$count લિસ્ટિંગ બતાવો';
  }

  @override
  String get shellFiltersApply => 'ફિલ્ટર્સ લાગુ કરો';

  @override
  String get shellFiltersEmpty => 'આ કેટેગરી માટે કોઈ વધારાના ફિલ્ટર્સ નથી.';

  @override
  String get shellPlotAreaLabel => 'પ્લોટ વિસ્તાર';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'હા · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'શ્રેષ્ઠ';

  @override
  String get shellFairPriceGreat => 'શ્રેષ્ઠ ડીલ';

  @override
  String get shellFairPriceFairCompact => 'યોગ્ય';

  @override
  String get shellFairPriceFair => 'યોગ્ય કિંમત';

  @override
  String get shellFairPriceHighCompact => 'ઊંચી';

  @override
  String get shellFairPriceHigh => 'થોડી ઊંચી';

  @override
  String get shellFairPriceOverpriced => 'વધુ પડતી કિંમત';

  @override
  String get shellFairPriceUnknownCompact => 'અંદાજ નથી';

  @override
  String get shellFairPriceUnknown => 'કોઈ અંદાજ નથી';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'યોગ્ય કિંમતનો નિર્ણય: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'અપડેટ જરૂરી છે';

  @override
  String get shellForceUpdateBody =>
      'એપનો ઉપયોગ ચાલુ રાખવા માટે કૃપા કરીને Google Play પરથી Sell-Ox ને નવીનતમ સંસ્કરણ પર અપડેટ કરો.';

  @override
  String get shellForceUpdateButton => 'Google Play પર અપડેટ કરો';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'નવીનતમ સંસ્કરણ: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'કુલ $price';
  }

  @override
  String get shellWatchlistRemove => 'વૉચલિસ્ટમાંથી દૂર કરો';

  @override
  String get shellWatchlistAdd => 'વૉચલિસ્ટમાં સાચવો';

  @override
  String get shellListingReserved => 'આરક્ષિત';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age અપડેટ થયેલ';
  }

  @override
  String get shellPricePinWithBoundary => 'પ્લોટ સીમા સાથે';

  @override
  String get shellPricePinPromoted => 'પ્રમોટેડ';

  @override
  String get shellSafetyReport => 'રિપોર્ટ કરો';

  @override
  String get shellSafetyDismissTooltip => 'ચેતવણી બંધ કરો';

  @override
  String get shellSafetyPrefixInfo => 'સુરક્ષા ટિપ';

  @override
  String get shellSafetyPrefixWarning => 'સુરક્ષા સાવચેતી';

  @override
  String get shellSafetyPrefixDanger => 'સુરક્ષા ચેતવણી';

  @override
  String get shellSelectOptionPlaceholder => 'વિકલ્પ પસંદ કરો';

  @override
  String get shellSelectDatePlaceholder => 'તારીખ પસંદ કરો';

  @override
  String get shellAiSuggestedBadge => 'AI સૂચિત';

  @override
  String get shellSearchEllipsisHint => 'શોધો...';

  @override
  String get shellReferralPrompt => 'શું તમારી પાસે રેફરલ કોડ છે?';

  @override
  String get shellReferralCodeLabel => 'રેફરલ કોડ';

  @override
  String get verificationAppBarTitle => 'ચકાસણી અને વિશ્વાસ';

  @override
  String get verificationRequiredForSellBanner =>
      'લિસ્ટિંગ પ્રકાશિત કરવા અને ચેટ શરૂ કરવા માટે તમારો મોબાઇલ નંબર એકવાર ચકાસો.';

  @override
  String get verificationTrustScoreTitle => 'ટ્રસ્ટ સ્કોર';

  @override
  String get verificationUnlockedTitle => 'અનલૉક કરેલ સુવિધાઓ';

  @override
  String get verificationUnlockedPhone =>
      '20 લિસ્ટિંગ પ્રકાશિત કરો · ચેટ શરૂ કરો · રીડ-ઓન્લી PATs બનાવો';

  @override
  String get verificationUnlockedBasic =>
      'બ્રાઉઝ કરો અને સાચવો (વેચાણ અને ચેટ માટે ફોન ચકાસો)';

  @override
  String get verificationPhoneTitle => 'મોબાઇલ નંબર';

  @override
  String get verificationPhoneSubtitle =>
      'વેચાણ અને મેસેજિંગ માટે જરૂરી (Google વપરાશકર્તાઓ માટે OTP લિંક)';

  @override
  String get verificationVerifyPhoneCta => 'ફોન ચકાસો';

  @override
  String get verificationEmailTitle => 'ઇમેઇલ સરનામું';

  @override
  String get verificationEmailSubtitle => '+5 ટ્રસ્ટ સ્કોર અને એકાઉન્ટ રિકવરી';

  @override
  String get verificationVerifyEmailCta => 'OTP દ્વારા ઇમેઇલ ચકાસો';

  @override
  String get verificationGovtIdTitle => 'સરકારી ઓળખપત્ર (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / પાસપોર્ટ (+20 ટ્રસ્ટ સ્કોર). મૂળ ઓળખપત્ર ક્યારેય સાચવવામાં આવતું નથી.';

  @override
  String get verificationDealerGstTitle => 'ડીલર GST';

  @override
  String get verificationDealerGstSubtitle =>
      'પ્રો સ્ટોરફ્રન્ટ બેજ અને 200 સક્રિય લિસ્ટિંગ મર્યાદા';

  @override
  String get verificationPhase3ComingSoon => 'ફેઝ 3 માં આવી રહ્યું છે';

  @override
  String get verificationStatusVerified => 'ચકાસાયેલ';

  @override
  String get verificationStatusPending => 'બાકી';

  @override
  String get verificationStatusRejected => 'અસ્વીકૃત';

  @override
  String get verificationStatusUnverified => 'ચકાસાયેલ નથી';

  @override
  String get verificationSendOtp => 'OTP મોકલો';

  @override
  String get verificationVerifyOtp => 'કોડ ચકાસો';

  @override
  String get verificationOtpHint => '6-અંકનો OTP';

  @override
  String verificationResendIn(int sec) {
    return '${sec}s માં ફરીથી મોકલો';
  }

  @override
  String get verificationResend => 'OTP ફરીથી મોકલો';

  @override
  String get verificationEmailVerifiedSuccess => 'ઇમેઇલ સફળતાપૂર્વક ચકાસાયો!';

  @override
  String get verificationPhoneVerifiedSuccess => 'ફોન નંબર ચકાસાયો!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count પ્રયાસો બાકી';
  }

  @override
  String get verificationKycStartError =>
      'KYC ચકાસણી શરૂ કરી શકાઈ નહીં. કૃપા કરીને ફરીથી પ્રયાસ કરો.';

  @override
  String get verificationKycBrowserError =>
      'ચકાસણી બ્રાઉઝર ખોલી શકાયું નહીં. કૃપા કરીને ફરીથી પ્રયાસ કરો.';

  @override
  String get verificationManualReviewSubmitted =>
      'ચકાસણી વિનંતી સબમિટ થઈ ગઈ — સમીક્ષા હેઠળ છે. મંજૂર થતાં તમને જાણ કરવામાં આવશે.';

  @override
  String get verificationDealerSubmitted =>
      'ડીલર ચકાસણી સબમિટ થઈ — સમીક્ષા હેઠળ છે.';

  @override
  String get verificationDealerResubmit => 'ફરીથી સબમિટ કરો';

  @override
  String get verificationDealerVerifyCta => 'ડીલર તરીકે ચકાસો';

  @override
  String get verificationRetry => 'ફરીથી પ્રયાસ કરો';

  @override
  String get verificationChangeEmail => 'ઇમેઇલ બદલો';

  @override
  String get verificationChangeNumber => 'નંબર બદલો';

  @override
  String get verificationDealerSheetTitle => 'ડીલર GST / RERA ચકાસણી';

  @override
  String get verificationDealerSheetSubtitle =>
      'પ્રો સ્ટોરફ્રન્ટ બેજ અને વધુ લિસ્ટિંગ મર્યાદા અનલૉક કરવા તમારા વ્યવસાયની વિગતો સબમિટ કરો.';

  @override
  String get verificationDealerBusinessNameLabel => 'વ્યવસાયનું નામ *';

  @override
  String get verificationDealerBusinessNameHint => 'દા.ત. Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (વૈકલ્પિક)';

  @override
  String get verificationDealerGstinHelper =>
      '15-અક્ષરનું GSTIN ફોર્મેટ (દા.ત. 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA રજીસ્ટ્રેશન ID (વૈકલ્પિક)';

  @override
  String get verificationDealerSubmitting => 'સબમિટ થઈ રહ્યું છે...';

  @override
  String get verificationDealerSubmitCta => 'ચકાસણી માટે સબમિટ કરો';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ડ્રાઇવિંગ લાઇસન્સ';

  @override
  String get verificationDocPassport => 'પાસપોર્ટ';

  @override
  String get verificationIdVerifiedBadge => 'ID ચકાસાયેલ';

  @override
  String get verificationGovtIdSemantic => 'સરકારી ઓળખપત્ર KYC ચકાસણી';

  @override
  String get verificationGovtIdCardTitle => 'સરકારી ઓળખપત્ર KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox ક્યારેય મૂળ આધાર અથવા PAN નંબર એકત્રિત અથવા સાચવતું નથી. ચકાસણી બાહ્ય ટોકનાઇઝ્ડ KYC સત્ર દ્વારા થાય છે.';

  @override
  String get verificationMaskedIdLabel => 'માસ્ક કરેલ ID';

  @override
  String get verificationTokenRefLabel => 'ટોકન સંદર્ભ';

  @override
  String get verificationResumeKycSession => 'ટોકનાઇઝ્ડ KYC સત્ર ફરી શરૂ કરો';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc દ્વારા ચકાસો';
  }
}
