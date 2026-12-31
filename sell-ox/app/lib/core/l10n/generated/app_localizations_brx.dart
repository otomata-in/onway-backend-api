// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Bodo (`brx`).
class AppLocalizationsBrx extends AppLocalizations {
  AppLocalizationsBrx([String locale = 'brx']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'खाथिनि जायगा-गुदि बाज़ार';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'नायदिं';

  @override
  String get navBrowse => 'नाय';

  @override
  String get navSell => 'फान्नो';

  @override
  String get navDeals => 'दिल';

  @override
  String get navMe => 'आं';

  @override
  String get modeAll => 'गासै मुवा';

  @override
  String get modeRealEstate => 'हा-हु आरो न\'';

  @override
  String get modeMotors => 'मटर';

  @override
  String get modeGadgets => 'मबाइल आरो गेजेट';

  @override
  String get modeAppliances => 'न\'नि मुवाफोर';

  @override
  String get modeFurniture => 'फार्निचार आरो न\'';

  @override
  String get modeFashion => 'फेसन आरो थांनाय';

  @override
  String get modeHobbies => 'खेल, बिजाब आरो आभ्यास';

  @override
  String get modePets => 'फिसिनाय जिउआरि';

  @override
  String get modeCommercial => 'फालांगि आरो शिल्प';

  @override
  String get modeFree => 'मोनफ्रामबो बेगरि';

  @override
  String get actionRetry => 'फिन नाजा';

  @override
  String get actionCancel => 'बातिल खालाम';

  @override
  String get actionConfirm => 'थि खालाम';

  @override
  String get actionSave => 'दोनथुम';

  @override
  String get actionApply => 'बाहाय';

  @override
  String get actionReset => 'गासै फिन खालाम';

  @override
  String get actionClose => 'बन्द खालाम';

  @override
  String get actionBack => 'उनथिं';

  @override
  String get actionNext => 'उननि';

  @override
  String get actionContinue => 'आगालाङो';

  @override
  String get actionSearch => 'नागिर';

  @override
  String get actionFilter => 'फिल्टार';

  @override
  String get actionSort => 'साजाय';

  @override
  String get actionShare => 'सेयार खालाम';

  @override
  String get actionReport => 'रिपोर्ट हो';

  @override
  String get actionApprove => 'मोनथाय हो';

  @override
  String get actionReject => 'नेवसि';

  @override
  String get actionListView => 'फारिलाइ नुथाय';

  @override
  String get actionMapView => 'मानचित्र नुथाय';

  @override
  String get searchPlaceholder =>
      '\'activa kazhakootam\' एबा \'വീട് കഴക്കൂട്ടം\' नागिर';

  @override
  String get searchThisArea => 'बे जायगायाव नागिर';

  @override
  String get verdictGreatDeal => 'जोबोर मोजां दाम';

  @override
  String get verdictFairPrice => 'मोजां दाम';

  @override
  String get verdictAboveMarket => 'बाज़ारनिफ्राय बांसिन';

  @override
  String get verdictOverpriced => 'जोबोर बांसिन दाम';

  @override
  String get verdictUnknown => 'अनुमान गैया';

  @override
  String get badgePromoted => 'फोसावनाय';

  @override
  String get badgeVerified => 'थि नायजानाय';

  @override
  String get badgeTakenInApp => 'Sell-Ox आव लानाय फट\'';

  @override
  String get badgeNegotiable => 'दाम रायलायनाय जायो';

  @override
  String get priceFree => 'बेगरि';

  @override
  String get pricePerMonthSuffix => '/दान';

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
    return '$km km बेंखन';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'अनुमानित जायगा (~$meters m)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'नुथायाव $count मुवा',
      one: 'नुथायाव 1 मुवा',
      zero: 'नुथायाव मुवा गैया',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'दा दा';

  @override
  String timeMinutesAgo(int minutes) {
    return '${minutes}m सिगां';
  }

  @override
  String timeHoursAgo(int hours) {
    return '${hours}h सिगां';
  }

  @override
  String timeDaysAgo(int days) {
    return '${days}d सिगां';
  }

  @override
  String get statusOfflineBanner =>
      'नोंथां अफलाइन दं। दोनथुमनाय मुवाफोर दिन्थिगासिनो।';

  @override
  String get errorGeneric => 'माबा गोरोन्थि जाबाय। अननानै फिन नाजा।';

  @override
  String get errorNetwork => 'जरायनो हायाखै। नोंथांनि इन्टारनेट नाय।';

  @override
  String get errorUnauthorized => 'आगालाङोनो अननानै साइन इन खालाम।';

  @override
  String get errorNotFound => 'बिनाय मुवा मोननाय जायाखै।';

  @override
  String get errorRateLimited => 'जोबोर बांसिन आरज। अननानै दसे ने।';

  @override
  String get splashContinueOffline => 'अफलाइन आगालाङो';

  @override
  String get splashContinueAsGuest => 'आलासि महरै आगालाङो';

  @override
  String get splashTakingLonger => 'जरायनो नेमनिफ्राय गोबाव सम लागासिनो';

  @override
  String get forceUpdateTitle => 'आपडेट नांगौ';

  @override
  String get forceUpdateBody =>
      'बाज़ारखौ रैखाथियै बाहायनायनि थाखाय Sell-Ox नि गोदान बिसान नांगौ।';

  @override
  String get forceUpdateButton => 'एप आपडेट खालाम';

  @override
  String get suspendedTitle => 'एकाउन्ट बन्द खालामबाय';

  @override
  String get suspendedBody =>
      'नोंथांनि एकाउन्ट दसे समनि थाखाय बन्द खालामनाय जाबाय। बेयो गोरोन्थि होनना सानोब्ला जोंनि दुखु-खौरां मावगिरिजों जराय।';

  @override
  String get suspendedContactGrievance => 'दुखु-खौरां मावगिरिजों जराय';

  @override
  String get suspendedBackToGuest => 'आलासि महरै नाय';

  @override
  String get onboardingSkip => 'नागार';

  @override
  String get onboardingLanguageTitle => 'नोंथांनि राव सायख\'';

  @override
  String get onboardingLanguageSubtitle =>
      'बेखौ माब्लाबाबो सेटिंआव सोलायनो हायो।';

  @override
  String get onboardingLocationTitle => 'नोंथांनि खाथियाव मुवा नागिर';

  @override
  String get onboardingLocationSubtitle =>
      'सिगांआव थाब्ला ल\' नोंथांनि खाथिनि 5–15 km नि मुवा दिन्थियो। उनाव माब्लाबाबो नायजाया।';

  @override
  String get onboardingAllowLocation => 'जायगा मोनथाय हो';

  @override
  String get onboardingUseDefaultArea => 'मानक सोहोर बाहाय (Bengaluru)';

  @override
  String get onboardingLocalitySearchHint =>
      'सोहोर एबा जायगा नागिर (जेरै Bengaluru, Kochi)';

  @override
  String get onboardingLocationDenied =>
      'जायगा मोनथाय होनाय जायाखै। गाहायाव नोंथांनि सोहोर सायख\' एबा मानक जायगाजों आगालाङो।';

  @override
  String get onboardingLocationOpenSettings => 'एप सेटिं खेव';

  @override
  String get onboardingLocationOffline =>
      'अफलाइन — खाथिनि Kerala जायगाफोर दिन्थिनाय जाबाय';

  @override
  String get onboardingLocationEmpty =>
      'मोनसेबो जायगा मोननाय जायाखै। \'Bengaluru\', \'Mumbai\', एबा \'Kochi\' नाजा।';

  @override
  String get onboardingModesTitle => 'दिनै नोंथां मा नागिरगासिनो?';

  @override
  String get onboardingModesSubtitle =>
      'नोंथांनि न\'नि स्क्रिन साजानो मोनसे एबा बांसिन बाहागो सायख\'।';

  @override
  String get onboardingAiTitle => 'नोंथांनि AI हेफाजाबगिरि जराय';

  @override
  String get onboardingAiSubtitle =>
      'MCP नि गेजेरजों Claude, Gemini, ChatGPT, एबा Cursor निफ्राय मुवा नागिर, दाम रुजु, आरो अलार्ट मोन।';

  @override
  String get onboardingSignInConnectAi => 'साइन इन खालाम आरो AI जराय';

  @override
  String get onboardingStartExploring => 'नायदिंनो जागाय';

  @override
  String get authSignInTitle => 'Sell-Ox आव साइन इन खालाम';

  @override
  String get authSignInSubtitle =>
      'आगालाङोनो नोंथांनि फोन नम्बर एबा Google जों थि नाय।';

  @override
  String get authReasonDeals =>
      'नम्बर सेयार खालामालासिनो रैखाथियै रायलायनो साइन इन खालाम।';

  @override
  String get authReasonSell => 'मुवा फोसोनो नोंथांनि नम्बर थि नाय।';

  @override
  String get authReasonDefault =>
      'मुवा दोनथुमनो, रायलायनो आरो दाम होनो साइन इन खालाम।';

  @override
  String get authMobileNumberLabel => 'मबाइल नम्बर';

  @override
  String get authMobileNumberHint => '10 अंकनि मबाइल नम्बर';

  @override
  String get authMobileNumberInvalid => 'मोनसे नंगौ मबाइल नम्बर लिर।';

  @override
  String get authSendOtp => '6 अंकनि OTP हर';

  @override
  String get authSendingOtp => 'कड हरगासिनो...';

  @override
  String get authOr => 'एबा';

  @override
  String get authContinueWithGoogle => 'Google जों आगालाङो';

  @override
  String get authGoogleUnavailable =>
      'बे बिल्डआव Google साइन-इन साजायनाय गैया।';

  @override
  String get authDpdpNotice =>
      'आगालाङोब्ला, नोंथां Sell-Ox नि नेम आरो गुफुरथि नितिआव मानि लाबाय (DPDP आएन मानिनाय)।';

  @override
  String get authOtpTitle => 'नोंथांनि नम्बर थि नाय';

  @override
  String authOtpSentTo(String phone) {
    return '$phone आव हरनाय 6 अंकनि कडखौ लिर';
  }

  @override
  String get authOtpVerifyButton => 'थि नाय आरो आगालाङो';

  @override
  String get authOtpVerifying => 'थि नायगासिनो...';

  @override
  String authOtpResendIn(int seconds) {
    return '${seconds}s उनाव OTP फिन हर';
  }

  @override
  String get authOtpResendButton => 'OTP फिन हर';

  @override
  String authOtpExpiresIn(String time) {
    return 'कड $time उनाव जोबगोन';
  }

  @override
  String get authOtpExpired => 'OTP जोबबाय। अननानै गोदान कड बि।';

  @override
  String get authOtpInvalid => 'गोरोन्थि कड। अननानै फिन नाजा।';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'गोरोन्थि कड। $remaining खेब नाजानो दं।';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'जोबोर बांसिन OTP नाजानाय। ${seconds}s उनाव फिन नाजा एबा Google बाहाय।';
  }

  @override
  String get authUseGoogleInstead => 'बेनि सोलाय Google साइन-इन बाहाय';

  @override
  String get authNoInternet => 'इन्टारनेट गैया। साइन इन खालामनो जराय।';

  @override
  String get placeholderComingSoon => 'बे बाहागोआव थाबैनो फैगासिनो।';

  @override
  String get navExploreSemantic => 'नायदिं मानचित्र टेब';

  @override
  String get navBrowseSemantic => 'नाय फारिलाइ टेब';

  @override
  String get navSellSemantic => 'मुवा फोसो (फान्नो)';

  @override
  String get navDealsSemantic => 'दिल टेब';

  @override
  String get navMeSemantic => 'आं प्रोफाइल टेब';

  @override
  String get actionEdit => 'सुजु';

  @override
  String get actionDelete => 'हुखार';

  @override
  String get actionViewAll => 'गासै नाय';

  @override
  String get actionChat => 'रायलाय';

  @override
  String get actionMakeOffer => 'दाम हो';

  @override
  String get actionClear => 'साफा खालाम';

  @override
  String get actionDone => 'जाबाय';

  @override
  String get actionCopy => 'कपि खालाम';

  @override
  String get actionCopied => 'कपि जाबाय';

  @override
  String get actionSignIn => 'साइन इन';

  @override
  String get actionSignOut => 'साइन आउट';

  @override
  String get statusLoading => 'लड जागासिनो...';

  @override
  String get statusEmpty => 'दासिम दिन्थिनो जेबो गैया';

  @override
  String get statusOfflineShort => 'अफलाइन';

  @override
  String get statusDraft => 'ड्राफ्ट';

  @override
  String get statusSold => 'फान्नाय जाबाय';

  @override
  String get statusReserved => 'दोननाय जाबाय';

  @override
  String get statusExpired => 'जोबबाय';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count फरायै खौरां',
      one: '1 फरायै खौरां',
      zero: 'फरायै खौरां गैया',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count नेनाय मोनथाय',
      one: '1 नेनाय मोनथाय',
      zero: 'नेनाय मोनथाय गैया',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count फट\'',
      one: '1 फट\'',
      zero: 'फट\' गैया',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI मावथाय मोनथाय';

  @override
  String get agentActionsSubtitle =>
      'जरायनाय AI हेफाजाबगिरिजों बिनाय मावथायफोरखौ नाय आरो मोनथाय हो।';

  @override
  String get assistantTitle => 'Sell-Ox हेफाजाबगिरि';

  @override
  String get assistantSubtitle =>
      'मुवा नागिरनो, दाम रुजुनो, एबा अलार्ट दोननो English एबा Malayalam आव सों।';

  @override
  String get searchImageTitle => 'फट\'जों नागिर';

  @override
  String get searchImageSubtitle =>
      'खाथियाव एखे बायदि मुवा नागिरनो फट\' ला एबा सायख\'।';

  @override
  String get sellVerifyPhonePrompt =>
      'मुवा फोसोनायनि सिगां नोंथांनि फोन नम्बर थि नाय।';

  @override
  String get offerTitle => 'अफार';

  @override
  String get offerSendTitle => 'दाम हो';

  @override
  String get offerCounterTitle => 'फिन दाम';

  @override
  String get offerAmountLabel => 'दामनि रां (₹)';

  @override
  String get offerAmountHint => 'नोंथांनि दाम लिर';

  @override
  String get offerAmountInvalid => 'मोनसे नंगौ दाम लिर।';

  @override
  String get offerMessageHint => 'फान्गिरिनि थाखाय बांसिन लिरथाय';

  @override
  String get offerSubmitButton => 'अफार हर';

  @override
  String get offerCounterButton => 'फिन दाम';

  @override
  String get offerAcceptButton => 'अफार मानि ला';

  @override
  String get offerRejectButton => 'अफार नेवसि';

  @override
  String get offerWithdrawButton => 'अफार बोखां';

  @override
  String get offerStatusPending => 'नेगासिनो';

  @override
  String get offerStatusAccepted => 'मानि लाबाय';

  @override
  String get offerStatusRejected => 'नेवसिबाय';

  @override
  String get offerStatusCountered => 'फिन दाम होबाय';

  @override
  String get offerStatusWithdrawn => 'बोखांबाय';

  @override
  String get offerStatusExpired => 'जोबबाय';

  @override
  String offerExpiresIn(String time) {
    return 'अफार $time उनाव जोबगोन';
  }

  @override
  String get offerSentConfirmation => 'फान्गिरिनो अफार हरनाय जाबाय।';

  @override
  String get offerAcceptedConfirmation =>
      'अफार मानि लाबाय। रायलायनायाव रैखाथियै लायनाय थि खालाम।';

  @override
  String get offerEmptyState => 'दासिम जेबो अफार गैया।';

  @override
  String get fairPriceTitle => 'मोजां दामनि अनुमान';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'सरासनस्रा रेंज: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'बाज़ारनि गेजेर: $median';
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
      other: '$count रुजुनाय मुवानि सायाव',
      one: '1 रुजुनाय मुवानि सायाव',
      zero: 'रुजुनो हानाय मुवा गैया',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'थि अनुमाननि थाखाय खाथियाव थोजासे खौरां गैया।';

  @override
  String get fairPriceDisclaimer =>
      'अनुमानफोर खाथिनि गोदान एखे बायदि मुवानि सायाव आन्जाद खालामजादों आरो थासारि बादियै सोलायनो हागौ।';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'बाज़ारनि गेजेरनिफ्राय $percent% खम';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'बाज़ारनि गेजेरनिफ्राय $percent% बांसिन';
  }

  @override
  String get assistantInputHint => 'English एबा Malayalam आव जेबो सों...';

  @override
  String get assistantSendSemantic => 'हेफाजाबगिरिनो खौरां हर';

  @override
  String get assistantThinking => 'सानगासिनो...';

  @override
  String get assistantClearChat => 'रायलायनाय साफा खालाम';

  @override
  String get assistantError =>
      'हेफाजाबगिरि दा फिन होनो हायाखै। अननानै फिन नाजा।';

  @override
  String get assistantWelcome =>
      'खुलुमबाय! आं नोंथांनि खाथिनि मुवा नागिरनो, मोजां दाम नायनो, एबा अलार्ट दोननो हायो।';

  @override
  String get assistantSuggestionNearby => 'खाथियाव स्कुटार नागिर';

  @override
  String get assistantSuggestionFairPrice => 'बे दामआ मोजां ना?';

  @override
  String get assistantSuggestionAlert => 'दाम खमब्ला आंनो अलार्ट हो';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count गोरोबनाय मुवा मोनबाय',
      one: '1 गोरोबनाय मुवा मोनबाय',
      zero: 'गोरोबनाय मुवा मोननाय जायाखै',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'मोनथाय नेगासिनो';

  @override
  String get agentActionStatusApproved => 'मोनथाय होबाय';

  @override
  String get agentActionStatusRejected => 'नेवसिबाय';

  @override
  String get agentActionStatusExpired => 'जोबबाय';

  @override
  String get agentActionStatusExecuted => 'जाबाय';

  @override
  String get agentActionConfirmApprove => 'बे AI मावथायनो मोनथाय होगोन ना?';

  @override
  String get agentActionConfirmReject => 'बे AI मावथायखौ नेवसिगोन ना?';

  @override
  String get agentActionEmpty =>
      'नोंथांनि मोनथाय नेगासिनो जेबो AI मावथाय गैया।';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName जों बिनाय';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time उनाव जोबगोन';
  }

  @override
  String get agentActionHitlNotice =>
      'जरायनाय AI हेफाजाबगिरिनिफ्राय लिरनाय मावथायफोरा अरायबो नोंथांनि आखायनि मोनथाय नांगौ।';

  @override
  String get boostTitle => 'मुवा बुस्ट खालाम';

  @override
  String get boostSubtitle =>
      'फोसावनाय जायगाजों खाथिनि बांसिन बाइगिरिफोरनाव सौहै।';

  @override
  String get boostPlan3Days => '3-साननि बुस्ट';

  @override
  String get boostPlan7Days => '7-साननि बुस्ट';

  @override
  String get boostPlanTop7Days => 'गोजौ जायगा (7 सान)';

  @override
  String get boostCheckoutCta => 'रां होनायाव आगालाङो';

  @override
  String get boostActiveLabel => 'बुस्ट सोलिगासिनो';

  @override
  String boostExpiresOn(String date) {
    return 'बुस्ट $date आव जोबगोन';
  }

  @override
  String get boostFairnessCapNote =>
      'मोजां नेम: मोनसे बिलायाव बांसिन 2 फोसावनाय मुवा।';

  @override
  String get nudgePriceDropTitle => 'दाम खमायनाय बोसोन';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'खाथिनि बांसिन बाइगिरिफोरखौ बोबोनो नोंथांनि दामखौ $suggestedPrice आव खमाय।';
  }

  @override
  String get nudgePriceDropApply => 'दाम बाहाय';

  @override
  String get nudgePriceDropDismiss => 'नागार';

  @override
  String get scamShieldTitle => 'ठगाय रैखाथि सांग्रांथि';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox आव रैखाथियै था। मुवा नुनायनि सिगां माब्लाबाबो सिगां रां दाहो एबा OTP दासेयार खालाम।';

  @override
  String get scamShieldOffPlatformPayment =>
      'एपनि बायजोआव एबा संदेहजनक लिंकजों रां होनायनि आरजनिफ्राय सांग्रां था।';

  @override
  String get scamShieldOtpWarning =>
      'नोंथांनि OTP, UPI PIN, एबा बैंकनि खौरां माब्लाबाबो सोरनोगौबो दासेयार खालाम।';

  @override
  String get scamShieldAdvanceWarning =>
      'थि नायजायै मुवानि थाखाय सिगां रां एबा कुरियार भाड़ा हरनायनिफ्राय गोजानाव था।';

  @override
  String get scamShieldReportButton => 'संदेहजनक खामानि रिपोर्ट हो';

  @override
  String get scamShieldSafetyTipsButton => 'रैखाथि बोसोन';

  @override
  String get scamShieldDismissButton => 'बुजिबाय';

  @override
  String get quietHoursTitle => 'सिरि सम';

  @override
  String get quietHoursSubtitle =>
      'नोंथां जिरायनाय समाव गोनांथार नङै नटिफिकेसन बन्द दोन।';

  @override
  String get quietHoursToggleLabel => 'सिरि सम चालू खालाम';

  @override
  String get quietHoursStartLabel => 'जागायनाय सम';

  @override
  String get quietHoursEndLabel => 'जोबनाय सम';

  @override
  String quietHoursActiveHint(String time) {
    return '$time सिम नटिफिकेसन बन्द दं';
  }

  @override
  String get quietHoursSaved => 'सिरि सम आपडेट जाबाय।';

  @override
  String get lowDataModeTitle => 'खम-डाटा मड';

  @override
  String get lowDataModeSubtitle =>
      'लासे इन्टारनेटआव मबाइल डाटा बाहायनाय खमाय।';

  @override
  String get lowDataModeToggleLabel => 'खम-डाटा मड चालू खालाम';

  @override
  String get lowDataModeDescription =>
      'खम-रिजोलुसन फट\' लड खालामो, भिडिअ\' निजे सोलिनाय बन्द खालामो, आरो मानचित्र टाइल गोबाव दोनथुमो।';

  @override
  String get oauthClientsTitle => 'जरायनाय AI हेफाजाबगिरि';

  @override
  String get oauthClientsSubtitle =>
      'नोंथांनि Sell-Ox एकाउन्टजों जरायनाय बायजोनि एपफोर सामलाय।';

  @override
  String get oauthClientsEmpty => 'दासिम जेबो AI हेफाजाबगिरि जरायनाय जायाखै।';

  @override
  String get oauthClientDisconnect => 'जरायनाय बोखार';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName जरायनाय बोखारगोन ना? बेयो नोंथांनि एकाउन्टनिफ्राय थाबैनो मोनथाय खोमागोन।';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'जोबथा बाहायनाय $time';
  }

  @override
  String get oauthScopeWriteBadge => 'लिरनाय मोनथाय';

  @override
  String get oauthScopeListingsWrite => 'मुवा ड्राफ्ट आरो सुजु';

  @override
  String get oauthScopeOffersWrite => 'अफार थियारि खालाम';

  @override
  String get oauthScopeAlertsWrite => 'अलार्ट सामलाय';

  @override
  String get videoTitle => 'गुसु भिडिअ\'';

  @override
  String get videoAddButton => 'गुसु भिडिअ\' दाजा';

  @override
  String get videoRecordButton => 'भिडिअ\' रेकर्ड खालाम';

  @override
  String get videoPickButton => 'गेलारिनिफ्राय सायख\'';

  @override
  String videoDurationLimitHint(int seconds) {
    return '${seconds}s सिम गुसु भिडिअ\'';
  }

  @override
  String get videoUploading => 'भिडिअ\' आपलड जागासिनो...';

  @override
  String get videoProcessing => 'भिडिअ\' साप जागासिनो...';

  @override
  String get videoReady => 'भिडिअ\' थियारि जाबाय';

  @override
  String get videoRemoveButton => 'भिडिअ\' बोखार';

  @override
  String get videoPlaySemantic => 'भिडिअ\' चलाय';

  @override
  String get videoPauseSemantic => 'भिडिअ\' दोनथ\'';

  @override
  String get videoMuteSemantic => 'भिडिअ\' सादेब बन्द खालाम';

  @override
  String get videoUnmuteSemantic => 'भिडिअ\' सादेब चालू खालाम';

  @override
  String videoErrorTooLong(int seconds) {
    return 'भिडिअ\' $seconds सेकेण्ड एबा गुसुसिन जानांगौ।';
  }

  @override
  String get videoErrorUploadFailed =>
      'भिडिअ\' आपलड फेल जाबाय। अननानै फिन नाजा।';

  @override
  String get languagePickerTitle => 'राव सायख\'';

  @override
  String get languageSearchHint => 'राव नागिर';

  @override
  String get languageBetaBadge => 'Beta';

  @override
  String get languageListingNote =>
      'मुवाफोर English आव लिरनाय दं। बाहागो आरो लेबेलफोर नोंथांनि राव बादियै जायो।';

  @override
  String get languageComingSoonHeader => 'थाबैनो फैगासिनो';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language थाबैनो फैगासिनो — दानो $fallback दिन्थिगासिनो।';
  }

  @override
  String get agentActionsAppBarTitle => 'एजेन्ट एक्सन इनबक्स';

  @override
  String get agentActionsAll => 'गासैबो';

  @override
  String get agentActionsPending => 'नेना दं';

  @override
  String get agentActionsApproved => 'गनायथि मोनबाय';

  @override
  String get agentActionsRejected => 'नेवसिबाय';

  @override
  String get agentActionsExpired => 'सम जोबबाय';

  @override
  String get agentActionsEmptyState =>
      'दा गनायथिनि थाखाय नेनाय जेबो एजेन्ट एक्सन गैया।';

  @override
  String get agentActionsApprove => 'गनायथि हो';

  @override
  String get agentActionsEditAndApprove => 'सुजु आरो गनायथि हो';

  @override
  String get agentActionsReject => 'नेवसि';

  @override
  String get agentActionsCancel => 'बातिल';

  @override
  String get agentActionsRefresh => 'रिफ्रेस खालाम';

  @override
  String get agentActionsDismiss => 'बोखार';

  @override
  String get agentActionsStaleBannerTitle =>
      'एक्सन थासारिया सोलायबाय (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle => 'गनायथि होनायनि सिगां नाय आरो सुजु';

  @override
  String get agentActionsProposedChanges => 'बिथां सोलायनायफोर';

  @override
  String get agentActionsInvalidAmount => 'मोनसे थार दाबियारि INR बिबां सो';

  @override
  String get agentActionsBefore => 'सिगां';

  @override
  String get agentActionsAfter => 'उनाव';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count नेना दं';
  }

  @override
  String get agentActionsCountdownExpired => 'सम जोबबाय';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hoursघ $minutesमि दं';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutesमि $secondsसे दं';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$secondsसे दं';
  }

  @override
  String get aiConnectAppBarTitle => 'नोंथांनि AI जुगजा (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT एबा Cursor आव Sell-Ox बाहाय';

  @override
  String get aiConnectHeroSubhead =>
      'Technopark खाथिनि प्लटनि सोमोन्दै नोंथांनि AI खौ सों, बाइकफोरखौ रुजु, एबा दाना बेसेनखौ नाय।';

  @override
  String get aiConnectTryAskingTitle => 'नोंथांनि AI खौ सोंना नाय';

  @override
  String get aiConnectCopiedToast => 'क्लिपबोर्डआव कपि जाबाय';

  @override
  String get aiConnectServerOnline => 'सार्भार अनलाइन';

  @override
  String get aiConnectServerOffline => 'सार्भार अफलाइन';

  @override
  String get aiConnectCopyUrl => 'URL कपि खालाम';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'दिनै $used / $limit कल ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'सानफ्रोमबो 05:30 AM IST आव रिसेट जायो';

  @override
  String get aiConnectShowOnceTitle =>
      'बे टकेनखौ दानो कपि खालाम — फिन दिन्थिनाय जानाय नङा';

  @override
  String get aiConnectShowOnceBody =>
      'नोंथांनि रैखाथिनि थाखाय Sell-Ox आ फक्त मोनसे-लामा SHA-256 हेसखौल\' दोनो।';

  @override
  String get aiConnectCopyToken => 'टकेन कपि खालाम';

  @override
  String get aiConnectDismiss => 'बन्द खालाम';

  @override
  String get aiConnectConfigSnippetsTitle => '1-टैप क्लायेन्ट कनफिग स्निपेट';

  @override
  String get aiConnectCopyConfig => 'कनफिग कपि खालाम';

  @override
  String get aiConnectPatSectionTitle => 'पार्सनेल एक्सेस टकेन (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT सोरजि';

  @override
  String get aiConnectNoTokensYet =>
      'दासिम जेबो टकेन गैया। नोंथांनि AI क्लायेन्ट जुगजानो फरायनो-ल\' PAT सोरजि।';

  @override
  String get aiConnectRevoke => 'बन्द खालाम';

  @override
  String get aiConnectRevokeAllTitle => 'गासै AI एक्सेस बन्द खालाम';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'गासै AI क्लायेन्टनि थाखाय गासै चालु PAT टकेनफोरखौ दानो बन्द खालाम।';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'गासै AI टकेन बन्द खालामनो?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'जुगजानाय गासै AI क्लायेन्टफोरनि एक्सेस दानो गैया जागोन (401 UNAUTHORIZED)।';

  @override
  String get aiConnectCancel => 'नागार';

  @override
  String get aiConnectConfirm => 'रोखा खालाम';

  @override
  String get aiConnectAuditTitle => 'MCP अडिट लग';

  @override
  String get aiConnectAuditEmpty =>
      'दासिम जेबो AI टुलनि खामानि गैया — गोजौनि कनफिग कपि खालाम आरो नोंथांनि AI खौ Sell-Ox नि सोमोन्दै सों!';

  @override
  String get aiConnectLoadMore => 'आरो दिन्थि';

  @override
  String get aiConnectCreatePatTitle => 'पार्सनेल एक्सेस टकेन सोरजि';

  @override
  String get aiConnectTokenLabel => 'टकेन लेबेल';

  @override
  String get aiConnectTokenLabelHint => 'बिदिन्थि: Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'स्कप (Phase 1 फरायनो-ल\')';

  @override
  String get aiConnectPhase2Badge => 'Phase 2';

  @override
  String get aiConnectExpiryLabel => 'जोबनाय सम';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days सान';
  }

  @override
  String get aiConnectAllTools => 'बयबो';

  @override
  String get aiConnectNeverUsed => 'माब्लाबाबो बाहायै';

  @override
  String get aiConnectRefresh => 'रिफ्रेस';

  @override
  String get aiConnectConnectedOauthTitle => 'जुगजानाय OAuth 2.1 क्लायेन्ट';

  @override
  String get aiConnectScopeListingsReadLabel => 'लिस्टिं फराय';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'पब्लिक लिस्टिंफोरखौ नागिर, नाय, रुजु आरो मोजाङै नाय।';

  @override
  String get aiConnectScopeMarketReadLabel => 'बाजारनि डेटा फराय';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'मोजां-बेसेननि सीमा, जायगानि गड़ आरो बेसेननि ट्रेन्ड।';

  @override
  String get aiConnectScopeAccountReadLabel => 'आंनि एकाउन्ट फराय';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'नोंथांनि गावनि दोननाय मुवा, एलार्ट आरो लिस्टिंनि गुबै खौरां नाय।';

  @override
  String get aiConnectScopeListingsWriteLabel => 'लिस्टिं लिर';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'लिस्टिं ड्राफ्ट खालाम, आपडेट खालाम, फोसाव एबा फानबाय होनना सिन हो (HITL गनायथि)।';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'एलार्ट सामलाय';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'दोननाय नागिरनाय आरो वाचलिस्ट मुवा सोरजि एबा थाथ\'।';

  @override
  String get aiConnectScopeOffersWriteLabel => 'अफार दैथाय';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'नोंथांनि रोखा गनायथिनि उनाव अफार हो।';

  @override
  String get aiConnectStarterPlotsTitle => 'मोजां बेसेननि प्लट';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam नि 5 KM नि गेजेराव ₹60 लाखनि सिङाव मोजां बेसेननि थाग्रा प्लट नागिर आरो cent आव बेसेन रुजु।';

  @override
  String get aiConnectStarterScooterTitle => 'स्कुटारनि बेसेन नाय';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram आव ₹55,000 नि सिङाव Honda Activa लिस्टिंफोरखौ रुजु आरो मोजां डिलफोरखौ दिन्थि।';

  @override
  String get aiConnectStarterLaptopTitle => 'खाथिनि लेपटप डिल';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom एबा Kowdiar नि खाथियाव ₹45,000 नि सिङाव 16 GB RAM गोनां थार लेपटपफोरखौ दिन्थि।';

  @override
  String get aiConnectOauthEmpty =>
      'दासिम जेबो जुगजानाय OAuth 2.1 क्लायेन्ट गैया।';

  @override
  String get aiConnectOauthDisconnect => 'जुगजानाय बोखार';

  @override
  String get aiConnectOauthWriteNotice =>
      'लिरनाय स्कपनि थाखाय नोंथांनि रोखा HITL गनायथि नांगौ।';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'जेब्लाबो सों (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'मोनफ्रोमबो लिरनाय टुल कलआ नोंथांनि नायनायनि थाखाय पेन्डिं HITL प्रस्ताव सोरजिगोन।';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'खम-जोखोम खामानिनि गनायथि हो (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING आरो ASK_QUESTION गावनो गनायथि होगोन; गोख्रों लिरनायाव गनायथि नांगौ।';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'माब्लाबाबो लिरनो गनायथि दाहो (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'बे MCP क्लायेन्टनि गासै लिरनाय/सोलायनाय टुल कलफोरखौ बन्द खालामगोन (फरायनो-ल\' एक्सेस)।';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName नि थाखाय MCP गनायथि नेम';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP गनायथि नेम';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'सावदान (NEVER_ALLOW): $clientName निफ्राय गासै लिरनाय आरो सोलायनाय टुल कलफोरखौ HITL प्रस्ताव दोननाय गैयालासै दानो नेवसिगोन।';
  }

  @override
  String get alertsTitle => 'दोनथुमनाय नागिरनाय आरो एलार्ट';

  @override
  String get alertsSettingsTooltip => 'एलार्टनि सायखनाय';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit नि गेजेराव $used एलार्ट बाहायबाय';
  }

  @override
  String get alertsQuotaReached =>
      'एलार्टनि सिमा जाबाय — बाहायै नागिरनायखौ बोखार एबा आपग्रेड खालाम';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km रेडियास';
  }

  @override
  String get alertsPolygonBadge => 'आंखा जायगा';

  @override
  String alertsNewMatches(int count) {
    return '$count गोदान';
  }

  @override
  String get alertsPausedLabel => 'होबथाबाय';

  @override
  String get alertsFrequencyInstant => 'लोगो-लोगो';

  @override
  String get alertsFrequencyDaily => 'सानफ्रोमबो';

  @override
  String get alertsFrequencyWeekly => 'हफ्ताफ्रोमबो';

  @override
  String get alertsFrequencyOff => 'बन्द';

  @override
  String get alertsFrequencyUnknown => 'मिथियै';

  @override
  String get alertsFrequencyInstantDesc =>
      'गोदान मेल मोनब्ला लोगो-लोगो खौरां होगोन।';

  @override
  String get alertsFrequencyDailyDesc => 'सानफ्रोमबो मोनसे गुबै खौरां।';

  @override
  String get alertsFrequencyWeeklyDesc => 'हफ्ताफ्रोमबो मोनसे गुबै खौरां।';

  @override
  String get alertsFrequencyOffDesc => 'होबथाबाय — जेबो खौरां हरनाय नङा।';

  @override
  String get alertsViewMatches => 'मेल नाय';

  @override
  String get alertsShowOnMap => 'मेप';

  @override
  String get alertsRename => 'मुं सोलाय';

  @override
  String get alertsRenameTitle => 'एलार्टनि मुं सोलाय';

  @override
  String get alertsNameFieldLabel => 'एलार्टनि मुं';

  @override
  String get alertsDelete => 'बोखार';

  @override
  String get alertsDeleteTitle => 'दोनथुमनाय नागिरनायखौ बोखारनो नामा?';

  @override
  String get alertsDeleteMessage =>
      'नोंथाङा बे नागिरनायनि एलार्टफोरखौ मोननो बन्द जागोन।';

  @override
  String get alertsSave => 'दोनथुम';

  @override
  String get alertsCancel => 'नेवसि';

  @override
  String get alertsEmptyTitle => 'जेबो दोनथुमनाय नागिरनाय एलार्ट गैया';

  @override
  String get alertsEmptySubtitle =>
      'Explore एबा Browse आव फिल्टार खालाम आरो लोगो-लोगो एलार्ट मोननो Save Search आव टॅप खालाम।';

  @override
  String get alertsExploreMap => 'मेप नाय';

  @override
  String get alertsLoadError => 'दोनथुमनाय नागिरनायफोरखौ लड खालामनो हायासै';

  @override
  String get alertsUpdateError => 'एलार्ट आपडेट खालामनो हायासै';

  @override
  String get alertsRetry => 'आरो नाजा';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'पलिगन जायगानि सिगां नायनाय ($count खना)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'जायगानि सिगां नायनाय';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI असिस्टेन्ट';

  @override
  String get assistantComposerHint =>
      'लिस्टिं, थार दाम, एबा अफारनि सोमोन्दै सों...';

  @override
  String get assistantSend => 'हर';

  @override
  String get assistantStop => 'होबथा';

  @override
  String get assistantAskAiTitle => 'AI खौ सों';

  @override
  String get assistantAskAiSubtitle =>
      'नोंथांनि सोलिथानाय मड, जायगा, आरो रावनि मिथिगौ दं।';

  @override
  String get assistantListingContextPrefix => 'लिस्टिं:';

  @override
  String get assistantClearScope => 'साफा खालाम';

  @override
  String get assistantApprovalRequired => 'गनायथि नांगौ';

  @override
  String get assistantApprove => 'गनाय';

  @override
  String get assistantReject => 'नेवसि';

  @override
  String get assistantApproved => 'गनायबाय';

  @override
  String get assistantRejected => 'नेवसिबाय';

  @override
  String get assistantToolRunning => 'सोलिदों...';

  @override
  String get assistantToolDone => 'जाबाय';

  @override
  String get assistantToolFailed => 'फेल जाबाय';

  @override
  String get assistantViewListing => 'नाय';

  @override
  String get assistantRetry => 'आरो नाजा';

  @override
  String get assistantStreaming => 'सानदों...';

  @override
  String get assistantSendOfferLabel => 'अफार हर';

  @override
  String get assistantAskSellerLabel => 'फांग्राखौ सोंथि सों';

  @override
  String get assistantDefaultFairDealsLabel => 'खाथियाव मोजां डिल';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'दासिम आंनि खाथियाव मोजां डिलनि लिस्टिंफोरखौ दिन्थि।';

  @override
  String get assistantDefaultCompareLabel => 'मोजां सायखनायफोरखौ रुजु';

  @override
  String get assistantDefaultComparePrompt =>
      'बे मडनि मोजांथार 3 लिस्टिंखौ दाम आरो बेसेनजों रुजु।';

  @override
  String get assistantDefaultDraftOfferLabel => 'मोनसे अफार लिर';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'आं मोजां मोननाय लिस्टिंनि थाखाय मोनसे थार अफार थियारि खालामनायाव मदद हो।';

  @override
  String get browseFilters => 'फिल्टरफोर';

  @override
  String get browseSort => 'साजाय';

  @override
  String get browseMapView => 'मेप';

  @override
  String get browseResetAll => 'गासै रिसेट खालाम';

  @override
  String get browseAllCategories => 'गासैबो';

  @override
  String get browseGridTooltip => 'ग्रिड नायथाय';

  @override
  String get browseListTooltip => 'फारिलाइ नायथाय';

  @override
  String get browseEmptyTitle => 'बे फिल्टरफोरजों गोरोबनाय गैया';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'दा $radiusKm km नि सिङाव जेबो लिसटिं मोनाखै।';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'दा $areaLabel आव जेबो लिसटिं मोनाखै।';
  }

  @override
  String get browseAllIndiaLabel => 'गासै भारत';

  @override
  String get browseWidenRadius => 'जायगा गुवार खालाम';

  @override
  String get browseClearFilters => 'फिल्टर खोमोर';

  @override
  String get browseRetry => 'फिन नाजा';

  @override
  String get browseRetryLoadMore => 'आरो लोड खालामनो नाजा';

  @override
  String get browseEndOfFeed => 'नोंथाङा गासै गोरोबनाय लिसटिंफोरखौ नायबाय';

  @override
  String get browseOfflineBanner => 'अफलाइन — सेभ जानाय लिसटिंफोरखौ दिन्थिदों';

  @override
  String get browseErrorLoading => 'दा लिसटिंफोरखौ लोड खालामनो हायाखै';

  @override
  String get browseSelectCategoryHint =>
      'डायनामिक स्किमा फिल्टरनि थाखाय मोनसे दालाय थाखो सायख\'';

  @override
  String browseResultsCount(int count) {
    return '$count फिथाइ';
  }

  @override
  String get browseSortNewest => 'गोदानसिन';

  @override
  String get browseSortNearest => 'खाथिसिन';

  @override
  String get browseSortPriceAsc => 'बेसेन: खमनिफ्राय बांसिन';

  @override
  String get browseSortPriceDesc => 'बेसेन: बांसिननिफ्राय खम';

  @override
  String get browseSortRelevance => 'गोरोबनाय';

  @override
  String get browseSortBestValue => 'मोजांसिन बेसेन';

  @override
  String get browseSortMostSaved => 'बांसिन सेभ जानाय';

  @override
  String get browseSortSubtitleBestValue =>
      'थार बेसेन, जानथाइ आरो फोथायथावनि समानथि';

  @override
  String get browseSortSubtitleNewest => 'गोदानसिन पोस्ट जानायखौ सिगाङाव';

  @override
  String get browseSortSubtitleNearest => 'खाथिसिन लिसटिंफोरखौ सिगाङाव';

  @override
  String get browseSortSubtitlePriceAsc => 'खमसिन बेसेनखौ सिगाङाव';

  @override
  String get browseSortSubtitlePriceDesc => 'बांसिन बेसेनखौ सिगाङाव';

  @override
  String get browseSortSubtitleRelevance => 'मोजांसिन सोदोब गोरोबनायखौ सिगाङाव';

  @override
  String get browseSortSubtitleMostSaved => 'बायग्राफोरजों बांसिन सेभ जानाय';

  @override
  String get browseRailRecentlyViewed => 'दा बावैसो नायनाय';

  @override
  String get browseRailBecauseYouSaved => 'नोंथाङा सेभ खालामनायनि थाखाय';

  @override
  String get browseReset => 'रिसेट';

  @override
  String get browseDistanceAndArea => 'जानथाइ आरो जायगा';

  @override
  String get browseOffAnyArea => 'बन्द (जेबो जायगा)';

  @override
  String get browseListingType => 'लिसटिंनि रोखोम';

  @override
  String get browseListingTypeSale => 'फान्नाय';

  @override
  String get browseListingTypeRent => 'भारा';

  @override
  String get browseListingTypeFree => 'बेसेन गैया';

  @override
  String get browseCondition => 'थासारि';

  @override
  String get browseByCategory => 'थाखो बादियै नाय';

  @override
  String get browsePickSubCategoryHint =>
      'आरो रोखा फिल्टरनि थाखाय मोनसे दालाय थाखो सायख\'';

  @override
  String get browseApplyFilters => 'फिल्टर बाहाय';

  @override
  String get browseDistance => 'जानथाइ';

  @override
  String compareTitleWithCount(int count) {
    return 'रुजु ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'मानदण्ड';

  @override
  String get compareDiffOnlyLabel => 'फारागफोरखौल\' दिन्थि';

  @override
  String get compareCrossModeWarning =>
      'गुबुन गुबुन मडनि मुवाफोरखौ रुजुगासिनो — मोनफा बेसेन, जानथाय आरो फोथायथि मानदण्ड दिन्थिगासिनो।';

  @override
  String get compareMaxFourToast => 'खेबसेयाव बारायैबो 4 मुवाफोरखौ रुजुनो हायो';

  @override
  String get compareCrossModeToast => 'गुबुन मडनिफ्राय मुवा दाजाबदेरबाय';

  @override
  String get compareCopyAiPrompt => 'AI प्रम्प्ट कपि खालाम';

  @override
  String get comparePromptCopied =>
      'Claude / ChatGPT नि थाखाय प्रम्प्ट कपि जाबाय';

  @override
  String get compareClearTray => 'खोमोर';

  @override
  String get compareEmptyTitle =>
      'खाथियाव खाथि रुजुनो 2 निफ्राय 4 लिस्टिं सायख';

  @override
  String get compareEmptySubtitle =>
      'बेयाव दाजाबदेरनो जायखिजाया लिस्टिंनि रुजु आइकनआव थु।';

  @override
  String get compareBrowseListings => 'लिस्टिंफोर नाय';

  @override
  String get compareRetry => 'फिन नाजा';

  @override
  String get compareLoadError => 'रुजुनाय मेट्रिक्स लड खालामनो हायाखै';

  @override
  String get compareRowPrice => 'बेसेन';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'जानथाय';

  @override
  String get compareRowCondition => 'थासारि';

  @override
  String get compareRowLocality => 'ओन्सोल';

  @override
  String get compareRowSeller => 'फानग्रा';

  @override
  String get compareRowVerdict => 'थार बेसेन';

  @override
  String get compareBestBadge => 'मोजांथार';

  @override
  String get compareSoldBadge => 'फानजाबाय';

  @override
  String get dealsTitle => 'डिलफोर';

  @override
  String get dealsRoleAll => 'गासैबो';

  @override
  String get dealsRoleBuying => 'बायनाय';

  @override
  String get dealsRoleSelling => 'फाननाय';

  @override
  String get dealsStatusOpen => 'गेवनाय';

  @override
  String get dealsStatusArchived => 'आर्काइभ जानाय';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'फिल्टार: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count AI गनायथि नेना दं',
      one: '1 AI गनायथि नेना दं',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'नायफिन';

  @override
  String get dealsEmptyAllTitle => 'दासिम जेबो रायज्लायनाय गैया';

  @override
  String get dealsEmptyAllSubtitle =>
      'बायनो एबा फाननो जायखिजाया खाथिनि लिस्टिंनिफ्राय च्याट जागाय।';

  @override
  String get dealsEmptyBuying => 'दासिम बायनाय च्याट गैया';

  @override
  String get dealsEmptySelling => 'दासिम फाननाय च्याट गैया';

  @override
  String get dealsEmptyArchived => 'आर्काइभ जानाय च्याट गैया';

  @override
  String get dealsExploreNearby => 'खाथियाव नाय';

  @override
  String get dealsArchivedToast => 'रायज्लायनाया आर्काइभ जाबाय';

  @override
  String get dealsUndo => 'फिन ला';

  @override
  String get dealsArchive => 'च्याट आर्काइभ खालाम';

  @override
  String get dealsBlockUser => 'बाहायग्राखौ ब्लक खालाम';

  @override
  String get dealsReport => 'रिपोर्ट खालाम';

  @override
  String get dealsMarkSold => 'फानबाय सिन हो';

  @override
  String get dealsBlockedBanner =>
      'नोंथाङा बे रायज्लायनायाव आरो मेसेज हरनो हानाय नङा।';

  @override
  String get dealsBlockConfirmTitle => 'बे बाहायग्राखौ ब्लक खालामगोन ना?';

  @override
  String get dealsReportSubmitted => 'रिपोर्ट जाबाय। साबायखर।';

  @override
  String get dealsCancel => 'बातिल';

  @override
  String get dealsConfirm => 'थि खालाम';

  @override
  String get dealsSubmit => 'हर';

  @override
  String get dealsRetry => 'फिन नाजा';

  @override
  String get dealsTapToRetry => 'फिन नाजानो थु';

  @override
  String get dealsTypeMessageHint => 'मेसेज लिर...';

  @override
  String get dealsTypingLabel => 'लिरगासिनो...';

  @override
  String get dealsPhotoLabel => 'फट\'';

  @override
  String get dealsStartSafelyPrompt => 'Sell-Ox आव रैखाथिजों रायज्लायनाय जागाय';

  @override
  String get dealsScamWarningDefault =>
      'रैखाथि सावधान: सिगाङावनो रां दा हो एबा OTP/पेमेंट QR दा शेयार खालाम।';

  @override
  String get dealsLoadError => 'रायज्लायनायफोरखौ लड खालामनो हायाखिसै';

  @override
  String get dealsReconnecting => 'लाइभ च्याट फिन जरा जागासिनो...';

  @override
  String get dealsQuickReplySeller1 => 'अं, दासिमबो दं!';

  @override
  String get dealsQuickReplySeller2 => 'नोंथाङा माब्ला नायनो लुबैयो?';

  @override
  String get dealsQuickReplySeller3 => 'एसे दाम खमायनो हागौ';

  @override
  String get dealsQuickReplySeller4 => 'खाथिनि रायजो जायगायाव लोगो हमनो हागौ';

  @override
  String get dealsQuickReplyBuyer1 => 'बेयो दासिमबो दं ना?';

  @override
  String get dealsQuickReplyBuyer2 => 'नोंथांनि मोजांथार दामआ बेसे?';

  @override
  String get dealsQuickReplyBuyer3 => 'जों दिनै लोगो हमनो हागौ ना?';

  @override
  String get dealsQuickReplyBuyer4 => 'आरो फट\' शेयार खालामनो हागौ ना?';

  @override
  String get dealsAiApprovals => 'AI गनायथिफोर';

  @override
  String get dealsFocusAddedToast => 'गाहाय नोजोर डिलफोरआव दोनबाय';

  @override
  String get dealsFocusRemovedToast => 'गाहाय नोजोर डिलफोरनिफ्राय बोखांबाय';

  @override
  String get dealsOutOfFocusAddedToast => 'नोजोरनि बायजो डिलफोरआव दोनबाय';

  @override
  String get dealsOutOfFocusRemovedToast => 'गासैबो रायज्लायनायाव फिन लाबोबाय';

  @override
  String get dealsAllConversations => 'गासैबो रायज्लायनायफोर';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'गाहाय नोजोर डिलफोर ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'गाहाय नोजोर डिलफोर · बेवहाय पिन खालामनो जायखिजाया च्याटाव ☆ थु';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'नोजोरनि बायजो डिलफोर ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'मास्क रिले कल ब्रिज थियारि ($scheme: रिले)';
  }

  @override
  String get dealsOfferAmountLabel => 'अफार रां (INR)';

  @override
  String get dealsOfferNoteLabel => 'सोलायनाय एबा लानो फैनाय नट (आबस्यक नङा)';

  @override
  String get dealsNoSafeMeetSpots =>
      'दासिम बे जायगानि थाखाय रैखाथि लोगो हमनाय जायगा मोनाखिसै।';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI जों नोंथांनि खाथिनि रैखाथि लोगो हमनाय जायगा नागिरगासिनो...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'लिस्टिं जायगानि खाथियाव थि खालामनाय: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'नोंथांनि खाथियाव थि खालामनाय: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'लोगो हमनाय नटफोर (आबस्यक नङा)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot नायनो प्रस्ताब हो';

  @override
  String get dealsIdVerified => 'ID नायनाय';

  @override
  String get dealsVerifiedDealer => 'नायनाय डिलार';

  @override
  String get dealsPhoneVerified => 'फन नायनाय';

  @override
  String get dealsMakeOffer => 'अफार हो';

  @override
  String get dealsScheduleVisit => 'नायनो सम थि खालाम';

  @override
  String get dealsStageToggle => 'डिल थाखो';

  @override
  String get dealsIcsCopied => 'केलेन्डार इनभाइट (.ics) क्लिपबोर्डआव कपि जाबाय';

  @override
  String get dealsSafetySummaryCopied =>
      'रैखाथि दावबायनाय सुंथाब शेयार खालामनो कपि जाबाय';

  @override
  String get dealsOfferAccepted => 'नाजावबाय';

  @override
  String get dealsOfferDeclined => 'नेवसिबाय';

  @override
  String get dealsOfferWithdrawn => 'बोखांबाय';

  @override
  String get dealsOfferExpired => 'सम जोबबाय';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours घन्टा $minutes मिनिटआव सम जोबगोन';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes मिनिटआव सम जोबगोन';
  }

  @override
  String get dealsScamBannerTitle => 'रैखाथिजों था — सिगाङावनो रां दा हो';

  @override
  String get dealsScamBannerBody =>
      'UPI जों सिगाङावनो रां दा हर, रां मोननो पेमेंट QR दा स्केन खालाम, एबा OTP कड दा शेयार खालाम।';

  @override
  String get dealsSpotPoliceAid => 'पुलिस हेफाजाब पस्ट';

  @override
  String get dealsSpotMetro => 'मेट्र\' स्टेसन';

  @override
  String get dealsSpotMall => 'शपिं मल';

  @override
  String get dealsSpotTechparkGate => 'टेकपार्क गेट';

  @override
  String get dealsSpotFuelStation => 'पेट्र\'ल पाम्प';

  @override
  String get dealsSpotPublicLandmark => 'रायजो सिन जायगा';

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
    return 'Sell-Ox रैखाथि दावबायनाय सुंथाब\n• मुवा: $listingTitle\n• लोगो हमगोन: $counterpartyName\n• सम: $formattedIst\n• जायगा: $location$spotTag\n• थाखो: $status\nरैखाथि गोसोखांथि: रायजो/CCTV जायगायाव लोगो हम। सिगाङावनो UPI रां दा हो एबा OTP दा शेयार खालाम।';
  }

  @override
  String get dealsTimelineInquiry => 'सोंनाय';

  @override
  String get dealsTimelineNegotiating => 'सावरायगासिनो';

  @override
  String get dealsTimelineVisitScheduled => 'नायनो सम थि जाबाय';

  @override
  String get dealsTimelineAgreed => 'मानिबाय';

  @override
  String get dealsTimelineCompleted => 'जोबबाय';

  @override
  String get dealsChatOnly => 'च्याट ल\'';

  @override
  String get dealsMaskedCall => 'मास्क कल';

  @override
  String get dealsCallsDisabledSemantics => 'कल बन्द — च्याट ल\' मड';

  @override
  String get dealsMaskedCallSemantics => 'गुपुत रैखाथि गोनां मास्क कल खालाम';

  @override
  String get dealsSafetyWarningLabel => 'रैखाथि सावधान';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'डिल दावगानाय थाखो: $stage';
  }

  @override
  String get dealsTimelineTitle => 'डिल टाइमलाइन';

  @override
  String get dealsCancelled => 'बातिल जाबाय';

  @override
  String get dealsOfferDraft => 'ड्राफ्ट अफार';

  @override
  String get dealsOfferYours => 'नोंथांनि अफार';

  @override
  String get dealsOfferReceived => 'मोननाय अफार';

  @override
  String get dealsOfferSend => 'अफार हर';

  @override
  String get dealsOfferAccept => 'नाजाव';

  @override
  String get dealsOfferCounter => 'उल्टा अफार';

  @override
  String get dealsOfferDecline => 'नेवसि';

  @override
  String get dealsOfferWithdraw => 'बोखां';

  @override
  String get dealsVisitConfirmed => 'थि जाबाय';

  @override
  String get dealsVisitNoShow => 'फैयाखिसै';

  @override
  String get dealsVisitCompleted => 'जोबबाय';

  @override
  String get dealsVisitRescheduled => 'सम सोलायबाय';

  @override
  String get dealsVisitProposed => 'प्रस्ताब होबाय';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'बासिनाय SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'थि खालामनायनि उनाव थार थिगना देखायगोन';

  @override
  String get dealsPrivacyHidden =>
      'नायनाया थि जायागोनसिम थार थिगना दोनखोमाना दं';

  @override
  String get dealsVisitScheduleLabel => 'नायनाय सम';

  @override
  String get dealsVisitScheduledTitle => 'थि खालामनाय नायनाय';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'जाहोन: $reason';
  }

  @override
  String get dealsVisitConfirm => 'नायनाय थि खालाम';

  @override
  String get dealsVisitReschedule => 'सम सोलाय';

  @override
  String get dealsVisitAddToCalendar => 'केलेन्डाराव दाजाब (.ics)';

  @override
  String get dealsVisitShareSafety => 'रैखाथि दावबायनाय शेयार खालाम';

  @override
  String get exploreListView => 'लिस्ट नायनाय';

  @override
  String get exploreSearchThisArea => 'बे जायगायाव नागिर';

  @override
  String get exploreMoreFilters => 'आरो';

  @override
  String get exploreAllSubCategories => 'बयबो';

  @override
  String get exploreMyLocation => 'आंनि जायगा';

  @override
  String get exploreRadiusTitle => 'नागिरनाय गोजान आरो जायगा';

  @override
  String get exploreApplyRadius => 'नागिर';

  @override
  String exploreRadiusKm(int km) {
    return '$km KM';
  }

  @override
  String get exploreAllIndiaLabel => 'गासै भारत';

  @override
  String get exploreStateScopeLabel => 'रायजो';

  @override
  String get exploreSelectStateHint => 'रायजो सायख\'';

  @override
  String get exploreHideBannerTooltip => 'दोनखोमा';

  @override
  String get exploreSearchAllIndia => 'गासै भारताव नागिर';

  @override
  String exploreWidenToKm(int km) {
    return '$km KM सिम फेदेर';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'अफलाइन — दोननाय जायगा दिन्थिगासिनो दं';

  @override
  String get exploreEmptyTitle => 'दानो बे जायगायाव जेबो लिस्टिं गैया';

  @override
  String get exploreClearFilters => 'फिल्टार खोमोर';

  @override
  String exploreListingsInView(int count) {
    return 'नायनायाव $count लिस्टिं दं';
  }

  @override
  String get exploreExactPlotBoundary => 'थिक प्लट सिमा';

  @override
  String get exploreApproximatePrivacyRing => 'अंदाजि जायगा';

  @override
  String get exploreRetry => 'फिन नाजा';

  @override
  String get exploreErrorLoadingMap => 'दानो मेपनि फिननाय आपडेट खालामनो हायाखै';

  @override
  String get exploreTechnoparkFallbackHint =>
      'Technopark जायगा दिन्थिगासिनो दं';

  @override
  String get explorePriceVerdictGood => 'मोजां बेसेन';

  @override
  String get explorePriceVerdictFair => 'थिक बेसेन';

  @override
  String get explorePriceVerdictHigh => 'गोबां बेसेन';

  @override
  String get explorePriceVerdictUnknown => 'अंदाज गैया';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'नोंथांनि जायगायाव लाखिनो डिभाइसनि Location (GPS) ऑन खालाम।';

  @override
  String get exploreGpsPermissionBlocked =>
      'नोंथांनि खाथिनि लिस्टिं दिन्थिनो Location गनायथि हो।';

  @override
  String get exploreGpsAcquireFailed => 'दानो GPS जायगा मोननो हायाखै।';

  @override
  String get exploreSettings => 'सेटिं';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'बे जायगानि थाखाय दासिम रैखाथियाव लोगो हमग्रा जायगा मोननाय जायाखै।';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI जों नोंथांनि खाथियाव रैखाथियाव लोगो हमग्रा जायगा नागिरगासिनो दं...';

  @override
  String get exploreLassoAreaApplied => 'सायख\'नाय जायगा नागिरनायाव बाहायबाय';

  @override
  String get exploreClusterFree => 'फ्रि';

  @override
  String get exploreDistance => 'गोजान';

  @override
  String get exploreHeatmap => 'हिटमेप';

  @override
  String get exploreDrawArea => 'जायगा आखाय';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI खौ सों';

  @override
  String get exploreZoomToPlot => 'प्लटसिम जुम';

  @override
  String get exploreZoomToAd => 'एडसिम जुम';

  @override
  String get exploreZoomBack => 'उनसिम जुम';

  @override
  String get exploreZoomInBannerTitle => 'बे गोलाव जायगायाव गोबां एड दं';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount नि $shownCount लिस्टिं दिन्थिगासिनो दं। गासै एड मोजाङै नायनो जुम इन खालाम।';
  }

  @override
  String get exploreDismiss => 'बन्द खालाम';

  @override
  String get exploreZoomIn => 'जुम इन';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'बयखौबो नाय ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'बेसेन हिटमेप';

  @override
  String get exploreHeatmapLow => 'खम';

  @override
  String get exploreHeatmapHigh => 'गोबां';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'रैखाथिनि थाखाय $suppressedCount जायगा दोनखोमाबाय (< $threshold रुजुनाय)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return '$threshold+ रुजुनाय गोनां सेलफोरनि थाखायल\' दिन्थिनाय जायो';
  }

  @override
  String get exploreHeatmapHideOverlay => 'अभारले दोनखोमा';

  @override
  String get exploreHeatmapShowOverlay => 'अभारले दिन्थि';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'जायगा सायख\'बाय ($count पयेन्ट)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'मेपाव जायगा आखाय ($count पयेन्ट)';
  }

  @override
  String get exploreLassoUndo => 'उनफिन';

  @override
  String get exploreLassoCloseShape => 'सिमा बन्द खालाम';

  @override
  String get exploreLassoClear => 'खोमोर';

  @override
  String get exploreLassoSaveArea => 'बे जायगा दोन';

  @override
  String get exploreSafeMeetSpotSemantics => 'मोनसे SafeMeetSpot सायख\'';

  @override
  String get exploreSafeMeetSpotHeader => 'नोंथांनि खाथिनि SafeMeetSpot';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV एबा रैखाथि गोनां मोजां सोरां थाग्रा पब्लिक पिन सायख\'।';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'बे फिल्टारजों जेबो SafeMeetSpot मिलायाखै।';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'अफ (मेप जायगा)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox आव लानाय';

  @override
  String get listingNegotiable => 'सावरायज्लायनो हायो';

  @override
  String get listingOpenToExchange => 'सोलाय-सोल\' खालामनो हायो';

  @override
  String get listingSoldBanner =>
      'बे मुवाया फानजाबाय। गाहायाव एखे रोखोमनि लिस्टिं नाय।';

  @override
  String get listingReservedBanner => 'बे लिस्टिंआ दा दोनथुमजानानै दं।';

  @override
  String get listingUnavailableTitle => 'बे लिस्टिंआ दा मोननो गैया';

  @override
  String get listingBrowseNearby => 'खाथियाव नाय';

  @override
  String get listingRetry => 'फिन नाजा';

  @override
  String get listingApproxLocationCaption =>
      'अन्दाजि जायगा — फानग्रानि रैखाथिनि थाखाय थार थंआ दोनखोमाजानाय दं';

  @override
  String get listingPlotBoundaryCaption => 'प्लटनि सिमा लाइन';

  @override
  String get listingSpecificationsTitle => 'बिबुंफोर';

  @override
  String get listingDescriptionTitle => 'फोरमायथि';

  @override
  String get listingSimilarListingsTitle => 'एखे रोखोमनि लिस्टिंफोर';

  @override
  String get listingSellerCardTitle => 'फानग्रा';

  @override
  String get listingViewProfile => 'प्रफाइल नाय';

  @override
  String get listingChatWithSeller => 'फानग्राजों रायज्लाय';

  @override
  String get listingSave => 'दोनथुम';

  @override
  String get listingSaved => 'दोनथुमबाय';

  @override
  String get listingReport => 'लिस्टिं रिपोर्ट हो';

  @override
  String get listingReportSubmitted => 'रिपोर्ट जमा जाबाय। साबायखर।';

  @override
  String get listingCancel => 'नेवसि';

  @override
  String get listingSubmit => 'जमा हो';

  @override
  String get listingDetailsOptional => 'उफ्रा फोरमायथि (गोनांथार नङा)';

  @override
  String get listingAreaConverterTitle => 'जायगा आरो इउनिट दर';

  @override
  String get listingEmiEstimatorTitle => 'अन्दाजि EMI हिसाब खालामग्रा';

  @override
  String get listingEmiMonthlyLabel => 'दानफ्रोमबो EMI';

  @override
  String get listingDownPaymentLabel => 'डाउन पेमेन्ट';

  @override
  String get listingInterestRateLabel => 'सुदनि हार';

  @override
  String get listingTenureLabel => 'सम';

  @override
  String get listingGadgetCalloutsTitle => 'गाहाय बिबुंनि बिथोनफोर';

  @override
  String get listingBatteryHealth => 'बेटारीनि थासारि';

  @override
  String get listingBillAvailable => 'गुबै बिल';

  @override
  String get listingBoxAvailable => 'गुबै बक्स';

  @override
  String get listingWarrantyLabel => 'वारेन्टी';

  @override
  String get listingPickupSizeLabel => 'पिकआप साइज';

  @override
  String get listingReasonScam => 'ठगायनाय / नंखाय';

  @override
  String get listingReasonMisleading => 'लामा सोलायग्रा फोरमायथि';

  @override
  String get listingReasonOffensive => 'गाज्रि एबा बाइदि बाथ्रा';

  @override
  String get listingReasonOther => 'गुबुन';

  @override
  String get listingAskQuestionTitle => 'रायजोनि सोंलु सों';

  @override
  String get listingAskQuestionHint =>
      'बायदि: गुबै बिल एबा सारभिस इथिहासा दं नामा?';

  @override
  String get listingPostQuestion => 'सोंलु पस्ट खालाम';

  @override
  String get listingYou => 'नोंथां';

  @override
  String get listingReasonProhibitedItem => 'मना खालामजानाय मुवा';

  @override
  String get listingReasonWrongCategory => 'गोरोन्थि थाखो';

  @override
  String get listingReasonDuplicate => 'नकल एड';

  @override
  String get listingReasonAlreadySold => 'आगोलावनो फानजाबाय';

  @override
  String get listingReportSheetSubtitle =>
      'मोनसे जाहोन सायख। रिपोर्ट होजानाय एडफोरा नोंथांनि फिडनिफ्राय थाबनो दोनखोमाजागोन।';

  @override
  String get listingReportSubmitError =>
      'दा रिपोर्ट जमा होनो हायाखै। अननानै फिन नाजा।';

  @override
  String get listingReportSubmittedTitle => 'रिपोर्ट जमा जाबाय';

  @override
  String get listingReportSubmittedHiddenBody =>
      'रिपोर्ट जमा जाबाय — बे एडआ नोंथांनि फिडनिफ्राय दोनखोमाजाबाय।';

  @override
  String get listingReportQuarantinedBody =>
      'रैखाथि नायबिजिरनायनि थाखाय बे एडखौ दसे समनि थाखाय दोनथनाय जाबाय।';

  @override
  String get listingBlockSellerError => 'दा फानग्राखौ ब्लक खालामनो हायाखै।';

  @override
  String get listingBlockSeller => 'फानग्राखौ ब्लक खालाम';

  @override
  String get listingDone => 'जाबाय';

  @override
  String get listingSellerBlockedSnackbar =>
      'फानग्राखौ ब्लक खालामबाय। नोंथांआ बिनि एडफोरखौ आरो नुनाय नङा।';

  @override
  String get listingFallbackBandExplanation =>
      'खाथिनि एखे रोखोमनि लिस्टिंफोरनिफ्राय अन्दाज खालामनाय।';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'गासै बेसेन: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return '$qty नि थाखाय गासै बेसेन: $exactTotal';
  }

  @override
  String get listingAskAi => 'AI खौ सों';

  @override
  String listingSellerSoldCount(int count) {
    return '$count फानजाबाय';
  }

  @override
  String get listingPhoneVerified => 'फोन थारबिजिरनाय';

  @override
  String get listingEmailVerified => 'इमेल थारबिजिरनाय';

  @override
  String get listingIdVerified => 'ID थारबिजिरनाय';

  @override
  String get listingVerifiedDealer => 'थारबिजिरनाय डिलार';

  @override
  String get listingVerified => 'थारबिजिरनाय';

  @override
  String get listingFairPriceWhy => 'मानो?';

  @override
  String get listingFairPriceWhyTitle =>
      'बे बेसेनखौ माबोरै अन्दाज खालामनाय जायो';

  @override
  String listingFairPriceComparables(int count) {
    return '$count रुजुजाग्रा';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km बेंखं';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'जोबथा $days सान';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'गेजेर बेसेन: $median';
  }

  @override
  String get listingGotIt => 'बुजिबाय';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'बेसेननि इथिहास ($count)';
  }

  @override
  String get listingPriceEventListed => 'लिस्ट खालामबाय';

  @override
  String get listingPriceEventDropped => 'बेसेन खमायबाय';

  @override
  String get listingPriceEventRaised => 'बेसेन बांबाय';

  @override
  String get listingPriceEventRelisted => 'फिन लिस्ट खालामबाय';

  @override
  String get listingPriceEventStatusUpdated => 'थासारि आपडेट जाबाय';

  @override
  String listingQaTitle(int count) {
    return 'रायजोनि सोंलु-फिन्नाय ($count)';
  }

  @override
  String get listingQaEmpty =>
      'दासिम जेबो सोंलु गैया। फानग्राखौ रायजोनि सोंलु सों।';

  @override
  String get listingQaOwnerBadge => 'बिगोमा';

  @override
  String get listingQaAskButton => 'मोनसे सोंलु सों';

  @override
  String get listingInspectedBadge => 'नायबिजिरजानाय';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score चेकपइन्ट उथ्रिबाय';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'लोगो: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'नायबिजिरनाय रिपोर्ट नाय';

  @override
  String get meHubTitle => 'आं';

  @override
  String get meGuestTitle => 'Sell-Ox आव बरायबाय';

  @override
  String get meGuestSubtitle =>
      'लिस्टिं होनो, बेसेन खमानायखौ नायनो आरो रैखाजों रायज्लायनो साइन इन खालाम।';

  @override
  String get meSignInCta => 'साइन इन / एकाउन्ट बानाय';

  @override
  String get meEditProfile => 'सुजु';

  @override
  String get meEditProfileTitle => 'प्रफाइल सुजु';

  @override
  String get meDisplayNameLabel => 'देखायनाय मुं';

  @override
  String get meSave => 'लाखि';

  @override
  String get meCancel => 'नेवसि';

  @override
  String get meViewPublicProfile => 'बायग्राफोरनि नोजोराव नाय';

  @override
  String get mePhoneVerified => 'फन';

  @override
  String get meEmailVerified => 'इमेल';

  @override
  String get meIdVerified => 'ID रोखा जाबाय';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge => 'लिस्टिं फोसावनो मबाइल नम्बर रोखा खालाम';

  @override
  String get meStatActive => 'मावथि';

  @override
  String get meStatSold => 'फान्नाय';

  @override
  String get meStatRating => 'रेटिं';

  @override
  String get meStatAvgReply => 'गर फिन';

  @override
  String get meStatViews => 'नायनाय';

  @override
  String get meStatChats => 'रायज्लायनाय';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit नि गेजेराव $used मावथि लिस्टिं बाहायबाय';
  }

  @override
  String get meQuotaFull =>
      'मावथि सिमा मोनबाय — मोनसे मुवा फान्नाय सिन हो एबा आपग्रेड खालाम';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP अनलाइन · $pats PATs · दिनै $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude एबा Gemini फोनांनो थु';

  @override
  String mePendingActions(int count) {
    return '$count गनायथिनि थाखाय नेनाय दं';
  }

  @override
  String get meTileListings => 'आंनि लिस्टिंफोर';

  @override
  String get meTileReferrals => 'रेफार आरो बेसेन गैयै बुस्ट';

  @override
  String get meTileSaved => 'लाखिनाय';

  @override
  String get meTileAlerts => 'एलार्टफोर';

  @override
  String get meTileAi => 'नोंनि AI फोनां';

  @override
  String get meTileVerification => 'रोखा खालामनाय';

  @override
  String get meTileNotifications => 'खौरांफोर';

  @override
  String get meTileSettings => 'सेटिंस';

  @override
  String get meTileAssistant => 'AI हेफाजाबगिरि';

  @override
  String get meTileAgentApprovals => 'एजेन्ट हाबा गनायथि';

  @override
  String get meReferralBannerTitle => 'रेफार खालाम आरो बेसेन गैयै बुस्ट मोन';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'दाननि सिमा: $monthlyLimit बिजाव (लोगोफाय +5) · $boostCredits बेसेन गैयै 5-साननि बुस्ट';
  }

  @override
  String get meMyListingsTitle => 'आंनि लिस्टिंफोर';

  @override
  String get meNewListing => 'गोदान लिस्टिं';

  @override
  String get meRetry => 'फिन नाजा';

  @override
  String get meLoadError => 'लिस्टिं ल\'ड खालामनो हायाखै';

  @override
  String get meActionFailed => 'हाबाया जायाखै। अन्नानै फिन नाजा।';

  @override
  String get meStatusActive => 'मावथि';

  @override
  String get meStatusDraft => 'ड्राफ्ट';

  @override
  String get meStatusPendingReview => 'नायबिजिरनायाव दं';

  @override
  String get meStatusPaused => 'दोनथ\'नाय';

  @override
  String get meStatusReserved => 'लाथिखानाय';

  @override
  String get meStatusSold => 'फान्नाय जाबाय';

  @override
  String get meStatusExpired => 'सम जोबनाय';

  @override
  String get meStatusRemoved => 'बोखारनाय';

  @override
  String get meStatusRejected => 'नागारनाय';

  @override
  String get meStatusUnknown => 'मिथियै';

  @override
  String get meEmptyActive => 'दासिम जेबो मावथि लिस्टिं गैया';

  @override
  String get meEmptyDraft => 'जेबो ड्राफ्ट लाखिनाय गैया';

  @override
  String get meEmptyPendingReview => 'नायबिजिरनायाव जेबो गैया';

  @override
  String get meEmptyPaused => 'दोनथ\'नाय लिस्टिं गैया';

  @override
  String get meEmptyReserved => 'लाथिखानाय लिस्टिं गैया';

  @override
  String get meEmptySold => 'नों फान्नाय सिन होनाय मुवाफोर बेयाव नुगोन';

  @override
  String get meEmptyExpired => 'सम जोबनाय लिस्टिं गैया';

  @override
  String get meEmptyDefault => 'जेबो लिस्टिं मोनाखै';

  @override
  String meExpiresInDays(int days) {
    return '$days साननि उनाव जोबगोन';
  }

  @override
  String get meActionEdit => 'सुजु';

  @override
  String get meActionPublish => 'फोसाव';

  @override
  String get meActionPause => 'दोनथ\'';

  @override
  String get meActionResume => 'फिन जागाय';

  @override
  String get meActionReserve => 'लाथिखा';

  @override
  String get meActionMarkSold => 'फान्नाय सिन हो';

  @override
  String get meActionRenew => 'गोदान खालाम';

  @override
  String get meActionRelist => 'फिन लिस्ट खालाम';

  @override
  String get meActionReleaseReservation => 'लाथिखानाय हगार';

  @override
  String get meActionDuplicate => 'नकल खालाम';

  @override
  String get meActionDelete => 'हुखुमोर';

  @override
  String get meActionBoost => 'बुस्ट खालाम';

  @override
  String get meMarkSoldTitle => 'लिस्टिंखौ फान्नाय सिन हो';

  @override
  String get meSoldOutsideOption => 'Sell-Ox नि बायजोआव फान्नाय जाबाय';

  @override
  String get meSoldPriceLabel => 'फान्नाय बेसेन (₹, नंगौनाङा)';

  @override
  String get meConfirmMarkSold => 'फान्नाय रोखा खालाम';

  @override
  String get meDeleteTitle => 'बे लिस्टिंखौ हुखुमोरगोन नामा?';

  @override
  String get meDeleteMessage =>
      'बे लिस्टिंखौ नागिरनाय आरो मेपनिफ्राय बोखारनाय जागोन।';

  @override
  String get meBatchDraftsButton => 'बेच ड्राफ्टफोर';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title नि थाखाय $days-साननि बेसेन गैयै रेफारेल बुस्ट चालू जाबाय!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'बेसेन होनाय बुस्ट चेकाउट थाबैनो फैगासिनो — बेसेन गैयै बुस्ट मोननो लोगोफोरखौ लिं।';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count डिलार ड्राफ्ट बानायबाय';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'रेफारेल क\'ड $code कपि जाबाय!';
  }

  @override
  String get meReferralCodeInvalid => 'मोजां रेफारेल क\'ड हो (जेरै SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'रेफारेल क\'ड मोजाङै बाहायजाबाय!';

  @override
  String get meReferralCodeApplyError => 'रेफारेल क\'ड बाहायनो हायाखै।';

  @override
  String get meReferralLoadError => 'रेफारेल बान्थाफोर ल\'ड खालामनो हायाखै';

  @override
  String get meReferralMilestonesTitle => '3-थाखोनि बान्था सीमाफोर';

  @override
  String get meReferralRecentTitle => 'दानि रेफारेलफोर';

  @override
  String get meReferralHeroTitle => 'लोगोफोरखौ लिं आरो बेसेन गैयै बुस्ट मोन';

  @override
  String get meReferralHeroSubtitle =>
      'जेब्ला नोंनि लोगोफोरा Sell-Ox आव हाबो आरो फन रोखा खालामो, नों मोनफ्रोम लोगोजों +5 बिजाव/दान (255 सिम) आरो मोनफ्रोम 3थि लोगोजों 3 बेसेन गैयै 5-साननि बुस्ट मोनगोन!';

  @override
  String get meReferralYourCodeLabel => 'नोंनि रेफारेल क\'ड';

  @override
  String get meReferralCopyCode => 'क\'ड कपि खालाम';

  @override
  String get meReferralShareInviteLink => 'लिंनाय लिंक सेयार खालाम';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp जों सेयार खालाम';

  @override
  String get meReferralLiveRewardsTitle => 'नोंनि लाइभ बान्थाफोर';

  @override
  String get meReferralMonthlyAdLimitLabel => 'दाननि बिजाव सिमा';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / दान';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '$expiry सिम +$bonus/दान बनास मावथि';
  }

  @override
  String get meReferralBaseLimitSubtitle => '5 बिजाव / दान + लोगोफाय 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'बेसेन गैयै $days-साननि बुस्ट क्रेडिट';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count मोननो दं';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return '$total नि गेजेराव खेवनाय';
  }

  @override
  String get meReferralVerifiedLabel => 'रोखा जाबाय रेफारेलफोर';

  @override
  String meReferralJoinedCount(int count) {
    return '$count हाबबाय';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count फन रोखा नङा';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'फन रोखा जानाय लोगोफोर';

  @override
  String get meReferralClaimTitle => 'लोगोनि रेफारेल क\'ड दावा खालाम';

  @override
  String get meReferralClaimSubtitle =>
      'नोंनि लोगोजों सेयार खालामनाय SX-XXXXXX लिंनाय क\'डखौ हो।';

  @override
  String get meReferralCodeFieldLabel => 'रेफारेल क\'ड';

  @override
  String get meReferralApplyCode => 'क\'ड बाहाय';

  @override
  String meReferralReferredWith(String code) {
    return 'रेफारेल क\'डजों लिंनाय: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'खेवनाय जाबाय ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'सोलिगासिनो ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'बन्द';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'थाखो $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry सिम मावथि';
  }

  @override
  String get meReferralStatusVerified => 'रोखा जाबाय';

  @override
  String get meReferralStatusPendingPhone => 'फन रोखा नङा';

  @override
  String get meBoostPlan3d => '3-साननि बुस्ट';

  @override
  String get meBoostPlan7d => '7-साननि बुस्ट';

  @override
  String get meBoostPlanTop7d => 'गोजौ जायगा (7 सान)';

  @override
  String get meComingSoon => 'थाबैनो फैगासिनो';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'प्रम\'ट लिस्टिंफोरा बिलाइफाय <= $maxPerPage सिम सिमाबाय।';
  }

  @override
  String get mePromoted => 'प्रम\'ट जाबाय';

  @override
  String get meBoostListing => 'लिस्टिं बुस्ट खालाम';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'बेसेन होनाय बुस्ट चेकाउट · थाबैनो फैगासिनो';

  @override
  String mePriceDropTitle(String amount) {
    return 'बां बायग्रा मोननो बेसेनखौ $amount खमाय';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'सुबुरुन: $suggested • $watchers नायग्राफोरनो खौरां होगोन।';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'सुबुरुन बेसेन: $suggested';
  }

  @override
  String get mePriceDropApply => 'बेसेन खमानाय बाहाय';

  @override
  String get mePriceDropDismiss => 'नेवसि';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-साननि बेसेन गैयै रेफारेल बुस्ट';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'लोगोफोरखौ रेफार खालामना 5 बेसेन गैयै 5-साननि बिजाव बुस्ट मोन!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'बेसेन गैयै · 1 बुस्ट क्रेडिट बाहायो · $available थालांबाय';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'नोंनि बिजावा $days आबुं साननि थाखाय सनानि प्रम\'ट बेज आरो ब्राउज आरो नागिरनायाव गोजौ जायगा मोनगोन।';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-साननि बेसेन गैयै बुस्ट चालू खालाम';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'गोजौ जायगा नुनो 5 बेसेन गैयै 5-साननि प्रम\'ट बुस्ट मोननो 3 रोखा जानाय लोगोफोरखौ रेफार खालाम।';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 लोगोफोर रेफार खालामबाय';
  }

  @override
  String get meReferralBoostShareNow => 'दानो लिंनाय लिंक सेयार खालाम';

  @override
  String get meReferralBoostViewMilestones => 'रेफारेल सीमाफोर नाय';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'बेसेन होनाय बुस्ट प्लानफोर (3-सान / 7-सान / गोजौ जायगा)';

  @override
  String get meBatchQueueSemantics => 'डिलार बेच ड्राफ्ट नायबिजिरनाय सारि';

  @override
  String get meBatchQueueTitle => 'बेच ड्राफ्ट सारि';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'बेच इमप\'र्टआ मोनफ्रोम जमा होनायाव <= $max ड्राफ्ट सिम सिमाबाय ($total ल\'ड जाबाय)। आगुवानो $excess बोखार।';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count सायख\'बाय';
  }

  @override
  String get meBatchQueueClearSelection => 'सायख\'नाय खोमोर';

  @override
  String get meBatchQueueSelectAll => 'मोजां गासैखौबो सायख\'';

  @override
  String meBatchQueueMore(int count) {
    return 'सारियाव आरो +$count ड्राफ्टफोर दं';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count ड्राफ्ट बानाय';
  }

  @override
  String get meFunnelWindow7d => '7 सान';

  @override
  String get meFunnelWindow30d => '30 सान';

  @override
  String get meFunnelWindow90d => '90 सान';

  @override
  String get meFunnelStageViews => 'नायनाय';

  @override
  String get meFunnelStageSaves => 'लाखिनाय';

  @override
  String get meFunnelStageChats => 'रायज्लायनाय';

  @override
  String get meFunnelStageOffers => 'प्रस्ताबफोर';

  @override
  String get meFunnelStageDeals => 'गोरोबथाफोर';

  @override
  String get meFunnelSemantics => 'फान्ग्रा फानेल एनालाइटिक्स';

  @override
  String get meFunnelTitle => 'फान्ग्रा फानेल';

  @override
  String get notifTitle => 'मिथिहोनायफोर';

  @override
  String get notifMarkAllRead => 'गासैबो फरायबाय सिन हो';

  @override
  String get notifFilterAll => 'गासैबो';

  @override
  String get notifFilterUnread => 'फरायैल\'';

  @override
  String get notifEmptyTitle => 'नोंथाङा गासैबो नायखाबाय!';

  @override
  String get notifEmptySubtitle =>
      'दोनथुमनाय नागिरनाय, अफार आरो चाटनि मिथिहोनायफोरा बेयाव नुजागोन।';

  @override
  String get notifLoadError => 'मिथिहोनायफोरखौ आपडेट खालामनो हायाखै';

  @override
  String get notifMarkAllError =>
      'मिथिहोनायफोरखौ फरायबाय होनना सिन होनो हायाखै';

  @override
  String get notifRetry => 'फिन नाजा';

  @override
  String get notifActionOpenChat => 'चाट खेव';

  @override
  String get notifActionViewOffer => 'अफार नाय';

  @override
  String get notifActionViewVisit => 'नायफैनाय नाय';

  @override
  String get notifActionReviewAction => 'हाबाफारि नाय';

  @override
  String get notifActionViewListing => 'लिस्टिं नाय';

  @override
  String get notifActionViewAlerts => 'सांग्रांथि नाय';

  @override
  String get notifActionViewReview => 'रिभिउ नाय';

  @override
  String get notifActionSecuritySettings => 'रैखाथि सेटिंफोर';

  @override
  String get notifActionViewDetails => 'गुवारै नाय';

  @override
  String savedTitle(int count) {
    return 'दोनथुमनाय ($count)';
  }

  @override
  String get savedCompareToggle => 'रुजु';

  @override
  String get savedAlertsTooltip => 'अलर्टफोर';

  @override
  String get savedToggleLayoutTooltip => 'लेआउट सोलाय';

  @override
  String get savedCompareBanner => 'खाथियाव खाथि रुजुनो 2–4 लिस्टिं सायख';

  @override
  String savedCompareCta(int count) {
    return 'रुजु ($count)';
  }

  @override
  String get savedCompareMaxToast => 'बारायैबो 4 लिस्टिं रुजुनो हायो';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'दोनथुमनायनिफ्राय -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'आगोलाव $formatted मोन';
  }

  @override
  String get savedStatusSold => 'फानजाबाय';

  @override
  String get savedStatusExpired => 'सम जोबबाय';

  @override
  String get savedStatusRemoved => 'गैया खालामबाय';

  @override
  String get savedFindSimilar => 'एखे रोखोमनि नागिर';

  @override
  String get savedRemove => 'गैया खालाम';

  @override
  String get savedRemovedToast => 'दोनथुमनायनिफ्राय गैया खालामबाय';

  @override
  String get savedUndo => 'आगोलाबादि खालाम';

  @override
  String get savedUnwatchError => 'दोनथुमनाय मुवा आपडेट खालामनो हायाखै';

  @override
  String get savedEmptyTitle => 'दासिम जेबो दोनथुमनाय मुवा गैया';

  @override
  String get savedEmptySubtitle =>
      'बेसेन खमायनाय नायनो जायखिजाया लिस्टिंनि बिखा साइनआव थु।';

  @override
  String get savedExploreNearby => 'खाथियाव नाय';

  @override
  String get savedLoadError => 'दोनथुमनाय मुवा लड खालामनो हायाखै';

  @override
  String get savedRetry => 'फिन नाजा';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'बेसेनआ $original निफ्राय खमायनानै $amount ($pct%) खमायबाय';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'गावनि जायगा ($count pts)';
  }

  @override
  String get savedCustomArea => 'गावनि जायगा';

  @override
  String get searchHint => '\"बेंगलुरुआव 45k नि सिङाव iPhone 14\" नागिरना नाय';

  @override
  String get searchRecentSearches => 'दा बावैसो नागिरनायफोर';

  @override
  String get searchClearAll => 'गासैबो खोमोर';

  @override
  String get searchNearbyLocalities => 'खाथिनि जायगाफोर';

  @override
  String get searchTryExamples => 'Manglish आरो मलयालम नाजाना नाय';

  @override
  String get searchViewOnMap => 'मेपआव नाय';

  @override
  String get searchOpenInBrowse => 'ब्राउजआव खेव';

  @override
  String get searchParsedFiltersLabel => 'बुजिनाय फिल्टरफोर';

  @override
  String get searchParseFallbackNotice =>
      'स्मार्ट पार्स मोनाखै — सोदोबजों गोरोबनायफोरखौ दिन्थिदों';

  @override
  String get searchEditPriceTitle => 'बांसिन बेसेन सुजु';

  @override
  String get searchApply => 'बाहाय';

  @override
  String get searchRemoveLimit => 'सीमा बोखार';

  @override
  String get searchCancel => 'बातिल';

  @override
  String get searchNoResultsTitle => 'गोरोबनाय लिसटिं मोनाखै';

  @override
  String get searchNoResultsSubtitle =>
      'मोनसे फिल्टर चिप बोखार एबा नागिरनाय सोदोबखौ गुवार खालाम।';

  @override
  String get searchErrorLoading => 'नागिरनाय फिथाइ लोड खालामनो हायाखै';

  @override
  String get searchRetry => 'फिन नाजा';

  @override
  String searchResultsCount(int count) {
    return '$count फिथाइ';
  }

  @override
  String get searchAreaSuggestion1 => 'बेंगलुरु';

  @override
  String get searchAreaSuggestion2 => 'मुंबाइ';

  @override
  String get searchAreaSuggestion3 => 'दिल्ली NCR';

  @override
  String get searchAreaSuggestion4 => 'हैदराबाद';

  @override
  String get searchAreaSuggestion5 => 'कोचि';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'भइस नागिरनाय ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'किबर्ड माइक बाहायना बुं एबा मोनसे बाथ्रा थु...';

  @override
  String get searchVoiceSample1 => 'बेंगलुरुआव 60k नि सिङाव Activa';

  @override
  String get searchVoiceSample2 => 'मुंबाइयाव 45k नि सिङाव iPhone 14';

  @override
  String get searchVoiceSample3 => 'कोचियाव 2 BHK भारा';

  @override
  String get searchActionLabel => 'नागिर';

  @override
  String get searchPhotoSearchChip => 'फट\' नागिरनाय';

  @override
  String get searchVisualAppBarTitle => 'भिजुयेल इमेज नागिरनाय';

  @override
  String get searchVisualOfflineBanner =>
      'फट\' नागिरनाय सिबिथाइ गैया — अनलाइन जानायनि उनाव फिन नाजा।';

  @override
  String get searchVisualTakePhoto => 'फट\' ला';

  @override
  String get searchVisualFromGallery => 'गेलारिनिफ्राय';

  @override
  String get searchVisualTrySamples => 'बिदिन्थि भिजुयेल नागिरनाय नाजाना नाय';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'भिजुयेल गोरोबनाय ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% गोरोबनाय';
  }

  @override
  String get searchVisualEmptyTitle => 'खाथियाव गोरोबनाय लिसटिं मोनाखै';

  @override
  String get searchVisualEmptySubtitle =>
      'गुबुन खनानिफ्राय फट\' ला एबा खाथिनि गासै थाखोफोरखौ नाय।';

  @override
  String get searchVisualBrowseNearby => 'खाथिनि नाय';

  @override
  String get searchPhotoCardTitle => 'फट\'जों नागिर';

  @override
  String get searchPhotoIdleSubtitle =>
      'खाथियाव रोखोमसे मुवा मोननो मोनसे फट\' सायख\'';

  @override
  String get searchPhotoPickingSubtitle => 'फट\' सायख\'ग्रा खेवदों...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'फट\'खौ बिजिरदों...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'गोरोबनाय थाखो: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'गोरोबहोनो फट\'या थियारि';

  @override
  String get searchPhotoErrorSubtitle =>
      'फट\'खौ बिजिरनो हायाखै। अन्नानै फिन नाजा।';

  @override
  String get searchPhotoClearTooltip => 'फट\' खोमोर';

  @override
  String get searchPhotoChooseButton => 'फट\' सायख\'';

  @override
  String get searchVoiceListening => 'खोनासंदों...';

  @override
  String get searchVoiceSwitchLanguage => 'भइस राव सोलाय';

  @override
  String get sellTitle => 'मुवा फान';

  @override
  String sellEditTitle(String code) {
    return '$code सुजु';
  }

  @override
  String get sellStepPhotos => 'फट\'फोर';

  @override
  String get sellStepSpecs => 'फोरमायथि';

  @override
  String get sellStepLocation => 'जायगा';

  @override
  String get sellStepPrice => 'बेसेन';

  @override
  String get sellStepReview => 'नायफिन';

  @override
  String get sellPhoneGateTitle => 'सिगां नोंथांनि फनखौ रोखा खालाम';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox खौ रैखा दोननो, लिस्टिं बानायनायनि सिगां फन OTP रोखा खालामनाया नांगौ।';

  @override
  String get sellVerifyNow => 'दा फन रोखा खालाम';

  @override
  String get sellPickModeTitle => 'मोनसे बाहागो म\'ड सायख\'';

  @override
  String get sellPickCategoryTitle => 'बाहागो सायख\'';

  @override
  String get sellAddFromCamera => 'केमेरा';

  @override
  String get sellAddFromGallery => 'गेलेरि';

  @override
  String get sellCoverBadge => 'कभार';

  @override
  String get sellInAppBadge => 'ऐप-आव';

  @override
  String get sellProcessingBadge => 'जागासिनो दं...';

  @override
  String get sellFailedBadge => 'फेलें जाबाय';

  @override
  String get sellWaitingForCategory => 'बाहागो सायख\'नायनि उनाव आपलोड जागोन';

  @override
  String get sellWaitingToUpload => 'आपलोडनि थाखाय नेगासिनो';

  @override
  String get sellRetryUpload => 'आपलोड फिन नाजा';

  @override
  String get sellPhotosInProgress =>
      'नोंथांनि फट\'फोर दाबो थियारि जागासिनो दं। थियारि जानायनि उनाव फोसावनो हागोन।';

  @override
  String get sellPhotoHint =>
      'खमआव 1 फट\' दाजाब (बांसिन 15)। कभार फट\' सायख\'नो टायलफोरखौ बोना दोन।';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'सोलिथाय लिस्टिंनि जोबथा फट\'खौ बोखारनो हाया।';

  @override
  String get sellListingTypeLabel => 'लिस्टिं रोखोम';

  @override
  String get sellTypeSale => 'फाननाय';

  @override
  String get sellTypeRent => 'भारा';

  @override
  String get sellTypeGiveaway => 'बेसेन गैयालासे';

  @override
  String get sellConditionLabel => 'थासारि';

  @override
  String get sellTitleLabel => 'मुं *';

  @override
  String get sellTitleHint => 'जेरै: Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'फोरमायथि';

  @override
  String get sellDescriptionHint =>
      'गोनां खौरां, बैसो आरो जायखिजाया खामानि गैया थानाय बिथिंफोरखौ लिर।';

  @override
  String get sellLocalitySearchHint => 'भारतनि जायखिजाया जायगा नागिर';

  @override
  String get sellUseGps => 'GPS बाहाय';

  @override
  String get sellOutsideServiceArea =>
      'अननानै भारतनि गेजेराव मोनसे मोजां जायगा सायख\'। नोंथाङा दाबो ड्राफ्ट महरै दोनथुमनो हागोन।';

  @override
  String get sellPrivacyLabel => 'जायगानि गोपनीयता';

  @override
  String get sellPrecisionApproximate => 'अन्दाज (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'सुबुरुन होनाय। थार पिनखौ 250–600m गुबुनाव दोनगोन आरो प्लट सिमाखौ दोनखुमागोन।';

  @override
  String get sellPrecisionExact => 'थार जायगा';

  @override
  String get sellPrecisionExactWarning =>
      'सांग्रांथि: नोंथांनि थार पिन आरो प्लट सिमा बयबो नुनो हागोन।';

  @override
  String get sellBoundaryTitle => 'प्लट सिमा आखिग्रा';

  @override
  String get sellBoundaryHint =>
      'प्लटनि सिमा होनो मेपआव खनाफोराव थु (खमआव 3 खना)।';

  @override
  String get sellBoundarySelfIntersectError =>
      'सिमानि लाइनफोरा गावखौ गाव बारनो हाया।';

  @override
  String get sellBoundaryApproxWarning =>
      'जायगानि थारथिखौ \'थार जायगा\' खालामब्लासिम प्लट सिमाफोरा बयनो नुजाया।';

  @override
  String get sellUndo => 'उलथा';

  @override
  String get sellClear => 'सफा';

  @override
  String get sellApplyArea => 'लिस्टिंआव एरिया बाहाय';

  @override
  String get sellPriceLabel => 'बेसेन (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'मुवानि बेसेन (₹ INR)';

  @override
  String get sellItemPriceHelper => 'मुवानि आबुं बेसेन';

  @override
  String get sellMonthlyRentLabel => 'दाननि भारा (₹ / दान)';

  @override
  String get sellTotalPlotPriceLabel => 'गासै प्लट बेसेन (₹)';

  @override
  String get sellTotalLotPriceLabel => 'गासै लट बेसेन (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'गासै सम्पति बेसेन (₹)';

  @override
  String get sellTotalPriceSegment => 'गासै बेसेन';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return '$unitTitle फाफा बेसेन (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'प्लट एरिया';

  @override
  String get sellLotQuantityInlineLabel => 'लट बिबां';

  @override
  String get sellUnitInlineLabel => 'इउनिट';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'आखिनाय प्लट एरिया बाहाय ($centsText cents)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'गासै लिस्टिं बेसेन साननो गोजौआव $unitPlural आव प्लट एरिया हो।';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'गासै लिस्टिं बेसेन साननो गोजौआव लट बिबां (2+) हो।';

  @override
  String get sellPerUnitRateHeading => 'इउनिट फाफा दर';

  @override
  String get sellTotalListingPriceHeading => 'गासै बेसेन';

  @override
  String get sellFreeGiveawayNote =>
      'बेसेन गैयालासे लिस्टिंफोरा ₹0 (फ्रि) आव लाखा जानाय दं।';

  @override
  String get sellMissingZeroWarning =>
      'बे बेसेना रोखोमसे लिस्टिंफोरनि सायाव जोबोद खम नुदों। नोंथाङा मोनसे शून्य बावदों नामा?';

  @override
  String get sellNegotiableLabel => 'बेसेन रायलायनाय जागोन';

  @override
  String get sellExchangeLabel => 'सोलायनो थियारि';

  @override
  String get sellReviewTitle => 'फोसावनो थियारि नामा?';

  @override
  String get sellCheckPhotos => 'खमआव 1 थियारि फट\'';

  @override
  String get sellCheckCategory => 'बाहागो सायख\'नाय जाबाय';

  @override
  String get sellCheckTitle => 'मुं (5+ हांखो)';

  @override
  String get sellCheckPrice => 'मोजां आबुं INR बेसेन';

  @override
  String get sellCheckArea => 'मोजां जायगा पिन';

  @override
  String get sellCheckBoundary => 'मोजां सिमा आखिनाय';

  @override
  String get sellOfflineSavedHint =>
      'ड्राफ्टआ नोंथांनि फनआवनो दोनथुमबाय — अनलाइन जानाय लोगोसे सिंक जागोन।';

  @override
  String get sellConnectToPublish => 'फोसावनो इन्टारनेटजों नांजाब';

  @override
  String get sellBack => 'उन';

  @override
  String get sellNext => 'उनाव';

  @override
  String get sellSaveDraft => 'ड्राफ्ट दोनथुम';

  @override
  String get sellPublish => 'लिस्टिं फोसाव';

  @override
  String get sellSaveChanges => 'सोलायनाय दोनथुम';

  @override
  String get sellDiscardDraft => 'ड्राफ्ट गारना हो';

  @override
  String get sellSaveAndExit => 'ड्राफ्ट दोनथुम आरो ओंखार';

  @override
  String get sellExitConfirmTitle =>
      'ओंखारनायनि सिगां नोंथांनि ड्राफ्टखौ दोनथुमनो नामा?';

  @override
  String get sellPublishedTitle => 'लिस्टिं फोसावजाबाय!';

  @override
  String get sellPendingReviewTitle => 'लिस्टिंखौ नायफिननो दैथायहरबाय';

  @override
  String get sellDone => 'जाबाय';

  @override
  String get sellVideoErrAlreadyAttached =>
      'मोनसे लिस्टिंआव खालि 1 सुंथा भिडिअ\'ल\' नांजाबनो हागोन।';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'मोजां नङै फरमेट। MP4, MOV एबा WebM बाहाय।';

  @override
  String get sellVideoErrUnsupportedMime =>
      'मोजां नङै MIME रोखोम। MP4, MOV एबा WebM बाहाय।';

  @override
  String get sellVideoErrInvalidDuration =>
      'भिडिअ\'नि समा 0 सेकेन्डनि बांसिन जानांगौ।';

  @override
  String get sellVideoErrTooLong =>
      'भिडिअ\'आ 30 सेकेन्ड एबा बेनि खम जानांगौ। लाउ भिडिअ\'नि थाखाय YouTube लिंक बाहाय।';

  @override
  String get sellVideoErrInvalidSize => 'भिडिअ\' फाइला लांदां नुदों।';

  @override
  String get sellVideoErrRawTooLarge =>
      'गुबुन भिडिअ\'आ 200 MB एबा बेनि खम जानांगौ। गेदेर भिडिअ\'नि थाखाय YouTube लिंक बाहाय।';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'कमप्रेस खालामनाय भिडिअ\'आ दाबो 50 MB नि बांसिन दं। अननानै खम खालाम एबा YouTube लिंक बाहाय।';

  @override
  String get sellVideoErrPickerUnavailable => 'बे डिभाइसआव भिडिअ\' पिकार गैया।';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'खोनागासिनो दं... थाबायनो थु';

  @override
  String get sellVoiceDictate => 'रावजों फोरमायथि लिर';

  @override
  String get sellHintNoPhotosTitle => 'खमआव 1 फट\' दाजाब';

  @override
  String get sellHintNoPhotosBody =>
      'फोसावनायनि सिगां लिस्टिंआव मोनसे रोखा कभार फट\' नांगौ।';

  @override
  String get sellHintFewPhotosTitle =>
      'गोख्रै फिन मोननो गोबां खनानि फट\' दाजाब';

  @override
  String get sellHintFewPhotosBody =>
      '3+ फट\' थानाय लिस्टिंफोराव सरासनस्राय बांसिन बायग्राफोरनि मेसेज फैयो।';

  @override
  String get sellHintShortDescTitle => 'नोंथांनि फोरमायथिखौ बांहो';

  @override
  String get sellHintShortDescBody =>
      'बैसो, थासारि आरो लोगोसे होनाय मुवाफोरनि मुं लिर एबा राव बाहाय।';

  @override
  String get sellHintPriceMissingZeroTitle => 'बेसेना असाधारण खम नुदों';

  @override
  String get sellHintPriceMissingZeroBody =>
      'रोखोमसे जायगानि लिस्टिंफोरजों नायनानै मोनसे शून्य बावदों नामा फिन नाय।';

  @override
  String get sellHintPriceAboveMarketTitle =>
      'सरासनस्राय जायगानि बेसेननि बांसिन';

  @override
  String get sellHintPriceAboveMarketBody =>
      'मोजां बेसेन दोन एबा बेसेन रायलायनाय जागोन होनना चिन्ह हो।';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'राव फोरमायथि ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'किबर्ड माइक बाहाय एबा बुंनाय बाथ्राफोरखौ लिर...';

  @override
  String get sellVoiceSheetAppend => 'फोरमायथिआव दाजाब';

  @override
  String get sellGpsUnavailable =>
      'लाइभ GPS फरायनो हायाखै — अननानै जायगानि अनुमति/GPS नाय।';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'बेयो $currentLabel नि बदलाय $suggestedLabel बादि नुदों।';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel आव सोलाय';
  }

  @override
  String get sellModeConflictKeep => 'दानिखौनो दोन';

  @override
  String get sellEnglishOnlyMessage =>
      'अननानै लिस्टिंनि खौरांफोरखौ English आव लिर। बायग्राफोरा बेखौ गावसोरनि रावआवनो गावआवनो नुनो हागोन।';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'गावआवनो साननाय: $formatted sq.ft';
  }

  @override
  String get sellPrivacyShiftTitle => 'गोपनीयता जायगा सोलायनाय (3 km सिम)';

  @override
  String get sellPrivacyShiftBody =>
      'बयबो नुग्रा पिनखौ खाथिनि जायगायाव 3 km सिम सोलायनानै नोंथांनि थार न\'खौ दोनखुमा। नोंथांनि थार जायगाया माब्लाबाबो दोनथुमजाया एबा बायग्राफोरनो देखायजाया।';

  @override
  String get sellPrivacyRadiusStandard => 'सरासनस्राय (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km गेजेराव';

  @override
  String get sellPrivacyRadius3Km => '3 km गेजेराव';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'बांसिन रेडियास: $maxKm km · दानि सोलायनाय: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI फट\' ड्राफ्ट';

  @override
  String get sellAiDraftCta => 'AI जों गावआवनो आबुं खालाम';

  @override
  String get sellAiDraftApplyAll => 'गासैखौ बाहाय';

  @override
  String get sellAiDraftPromptLabel => 'AI नि थाखाय थाब खौरां दाजाब (ऐच्छिक)';

  @override
  String get sellAiDraftPromptHint =>
      'जेरै: 10 cent प्लट 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'नोंथांनि फट\' आरो न\'टफोरनिफ्राय AI आ बाहागो, मुं, फोरमायथि, बेसेन आरो गुबुन खौरां आबुं खालामगोन।';

  @override
  String get sellAiDraftSubmitting =>
      'AI नायबिजिरनायनि थाखाय फट\' दैथायहरगासिनो...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'फट\'फोरखौ नायबिजिरगासिनो... (नाजा $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'गावनो सालायलां';

  @override
  String get sellAiDraftContinueManuallyShort => 'गावनो सालाय';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'फोसावनाय लिस्टिंआव बाहागोआ लाखा जानाय दं। $suggestedLabel आव पस्ट खालामनो गोदान लिस्टिं बानाय।';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return '$currentLabel नि बदलाय $suggestedLabel बादि नुदों। गावआवनो सोलायनो \"गासैखौ बाहाय\" आव थु।';
  }

  @override
  String get sellAiDraftRegenerate => 'फिन बानाय';

  @override
  String get sellAiDraftTimeout =>
      'AI गावआवनो आबुं खालामनायनि सम जोबबाय। गावनो लिर एबा फिन नाजा।';

  @override
  String get sellAiDraftFailed =>
      'AI गावआवनो आबुं खालामनाया फेलें जाबाय। गावनो सालाय एबा फिन नाजा।';

  @override
  String get sellAiDraftRetry => 'फिन नाजा';

  @override
  String get sellHintsBannerTitle => 'फोसावनायनि सिगां';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cents · $sqft sq ft';
  }

  @override
  String get sellBoundaryFitPlot => 'प्लट फिट खालाम';

  @override
  String get sellVideoExternalUrlInvalid =>
      'मोनसे मोजां YouTube, Instagram Reel, एबा Facebook भिडिअ\' लिंक हो';

  @override
  String get sellVideoTitle => 'सुंथा भिडिअ\' (ऐच्छिक)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · गावआवनो कमप्रेस <= 30 MB (बांसिन 50 MB)';

  @override
  String get sellVideoCancel => 'बातिल';

  @override
  String get sellVideoAttach => 'नांजाब';

  @override
  String get sellVideoRemoveTooltip => 'भिडिअ\' बोखार';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'गोख्रै आपलोडनि थाखाय भिडिअ\' मोजां खालामगासिनो… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'एबा YouTube / Instagram / Facebook लिंक';

  @override
  String get sellVideoExternalUrlHelper =>
      'जायखिजाया गोलाउ भिडिअ\' जागोन (ऐच्छिक)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel निफ्राय सोद्रोमा';
  }

  @override
  String get sellerActiveTab => 'सोलिथानाय लिस्टिं';

  @override
  String get sellerSoldTab => 'फांनाय';

  @override
  String get sellerSoldCountLabel => 'फांनाय';

  @override
  String get sellerRatingLabel => 'रेटिं';

  @override
  String get sellerReportSeller => 'फांग्राखौ रिपर्ट खालाम';

  @override
  String get sellerBlockSeller => 'फांग्राखौ ब्लक खालाम';

  @override
  String get sellerUnblockSeller => 'फांग्राखौ आनब्लक खालाम';

  @override
  String get sellerBlockedBanner => 'नोंथाङा बे फांग्राखौ ब्लक खालामबाय।';

  @override
  String get sellerReportSubmitted => 'रिपर्ट जमा जाबाय। साबायखर।';

  @override
  String get sellerUnavailableTitle => 'बे फांग्रानि प्रफाइलआ मोननो हाया';

  @override
  String get sellerNoActiveListings =>
      'दासिम बे फांग्रानि सोलिथानाय लिस्टिं गैया।';

  @override
  String get sellerNoSoldListings => 'दासिम फांनाय लिस्टिं गैया।';

  @override
  String get sellerLoadMore => 'आरो लड खालाम';

  @override
  String get sellerRetry => 'आरो नाजा';

  @override
  String get sellerCancel => 'नेवसि';

  @override
  String get sellerConfirm => 'थि खालाम';

  @override
  String get sellerBlockConfirmBody =>
      'नोंथाङा बे फांग्रानि लिस्टिंफोरखौ आरो नुनो मोना।';

  @override
  String get sellerPhoneVerified => 'फन थार जाबाय';

  @override
  String get sellerEmailVerified => 'इमेल थार जाबाय';

  @override
  String get sellerIdVerified => 'ID थार जाबाय';

  @override
  String get sellerRepliesWhenAvailable => 'सम मोनब्ला फिन होयो';

  @override
  String get sellerRepliesIn30Min => 'बांग्रायाव ~30 मिनिटनि गेजेराव फिन होयो';

  @override
  String get sellerRepliesWithin2Hrs => 'बांग्रायाव 2 घन्टा गेजेराव फिन होयो';

  @override
  String get sellerRepliesWithinDay => 'बांग्रायाव सानसे गेजेराव फिन होयो';

  @override
  String get sellerDealerGstVerified => 'थार जाबाय डिलार (GST)';

  @override
  String get sellerReviewsTab => 'रिभिउ';

  @override
  String get sellerReviewsUnavailable => 'दासिम थार जाबाय रिभिउ गैया।';

  @override
  String get sellerNoVerifiedDealReviews => 'दासिम थार जाबाय डिल रिभिउ गैया।';

  @override
  String get sellerReviewTagPunctual => 'सम मानिग्रा';

  @override
  String get sellerReviewTagFairPrice => 'थार दाम';

  @override
  String get sellerReviewTagItemAsDescribed => 'बुंनाय बायदिनो';

  @override
  String get sellerReviewTagResponsive => 'गोख्रै फिन होग्रा';

  @override
  String get sellerReviewTagPolite => 'गुरै आखु';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14 सान जमा सम • 48 घन्टा खेबसे सोलायनाय';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName नि थाखाय थार जाबाय रिभिउ लिर';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName जों नोंथांनि डिलखौ रेटिं हो';
  }

  @override
  String get sellerReviewCommentHint => 'डिलनि रोंगौथिखौ सेयार खालाम (ऑप्शनल)';

  @override
  String get sellerReviewWindowClosed =>
      '14 साननि रिभिउ जमा खालामनाय समआ जोबबाय।';

  @override
  String get sellerReviewSaveSingleEdit => 'खेबसे सोलायनायखौ दोनथुम';

  @override
  String get sellerReviewSubmitVerified => 'थार जाबाय रिभिउ जमा खालाम';

  @override
  String get sellerReviewEditedBadge => 'सोलायबाय (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 घन्टा खेबसे सोलायनाय गोखां';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 सान थार जाबाय डिल';

  @override
  String get sellerReviewVerifiedDealBadge => 'थार जाबाय डिल';

  @override
  String get sellerReviewEditOnceButton => 'खेबसे सोलाय (48 घन्टा)';

  @override
  String get settingsAppBarTitle => 'सेटिंफोर';

  @override
  String get settingsSectionLanguage => 'राव आरो ओनसोल';

  @override
  String get settingsSectionAppearance => 'नुथाय आरो डेटा';

  @override
  String get settingsThemeTitle => 'थिम';

  @override
  String get settingsThemeSystem => 'सिस्टेम';

  @override
  String get settingsThemeLight => 'सोरां';

  @override
  String get settingsThemeDark => 'खोमसि';

  @override
  String get settingsNightMapTitle => 'हरनि मेप मड';

  @override
  String get settingsNightMapAuto => 'गावनो गाव (6 PM–6 AM IST)';

  @override
  String get settingsNightMapDark => 'अरायबो खोमसि';

  @override
  String get settingsNightMapMatch => 'एपजों गोरोबहो';

  @override
  String get settingsLowDataTitle => 'खम-डेटा मड';

  @override
  String get settingsLowDataSubtitle =>
      'गुसुं 320px सावगारि बाहाय आरो सिगांनिफ्राय लड जानायखौ बन्द खालाम';

  @override
  String get settingsSectionPrivacy => 'प्राइवेसि आरो रैखाथि';

  @override
  String get settingsLocationPrecisionTitle => 'डिफल्ट जायगानि थिथि';

  @override
  String get settingsPrecisionApprox => 'खाथि-खालानि (250–600m · मोजां)';

  @override
  String get settingsPrecisionExact => 'थिक पिन';

  @override
  String get settingsShowPhoneTitle => 'गनायथि मोननाय डिलआव फन नं दिन्थि';

  @override
  String get settingsBlockedUsersTitle => 'ब्लक खालामजानाय बाहायगिरिफोर';

  @override
  String get settingsNoBlockedUsers => 'ब्लक खालामजानाय बाहायगिरि गैया।';

  @override
  String get settingsUnblock => 'आनब्लक';

  @override
  String get settingsSectionNotifications => 'मिथिहोनाय आरो सिरि थानाय सम';

  @override
  String get settingsNotifNewMatch => 'गोदान दोनथुमनाय नागिरनायजों गोरोबनायफोर';

  @override
  String get settingsNotifPriceDrop => 'बेसेन खम जानाय';

  @override
  String get settingsNotifMessages => 'चाट मेसेजफोर';

  @override
  String get settingsNotifOffers => 'अफार आरो नायफैनायफोर';

  @override
  String get settingsNotifMarketing => 'बोसोन आरो आपडेटफोर';

  @override
  String get settingsQuietHoursTitle =>
      'सिरि थानाय सम (22:00–07:00 IST · Phase 2)';

  @override
  String get settingsSectionLegal => 'आइन आरो अजद अफिसार';

  @override
  String get settingsProhibitedTitle => 'होबथाजानाय बेसादफोरनि निति';

  @override
  String get settingsGrievanceTitle => 'अजद अफिसार (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'आइन आरो निति नाय';

  @override
  String get settingsSectionAccount => 'नोंथांनि डेटा आरो एकाउन्ट';

  @override
  String get settingsExportDataTitle => 'आंनि डेटा एक्सपोर्ट खालाम (DPDP)';

  @override
  String get settingsExportQueued =>
      'डेटा एक्सपोर्ट खावलायनाय जाबाय (24 घन्टानि गेजेराव थियारि जागोन)।';

  @override
  String get settingsExportReady => 'नोंथांनि डेटा एक्सपोर्टआ थियारि जाबाय।';

  @override
  String get settingsLogoutTitle => 'लग आउट';

  @override
  String get settingsLogoutAllDevices => 'गासैबो डिभाइसनिफ्राय साइन आउट खालाम';

  @override
  String get settingsDeleteAccountTitle => 'एकाउन्ट डिलिट खालाम';

  @override
  String get settingsDeleteAccountWarning =>
      'जेब्लाबोनि थाखाय खोमोरनो रोखा खालामनो गेदेर हांखोआव DELETE लिर। बेखौ फिन मोनफिननो हाया।';

  @override
  String get settingsCancel => 'बातिल';

  @override
  String get settingsConfirmDelete => 'जेब्लाबोनि थाखाय डिलिट';

  @override
  String get settingsActiveDealConflictTitle => 'सोलिथाय डिल दं';

  @override
  String get settingsSectionSupportAbout => 'मदद आरो सोमोन्दै';

  @override
  String get settingsShareAppTitle => 'Sell-Ox सेयार खालाम';

  @override
  String get settingsShareAppSubtitle =>
      'लोगो आरो खाथि-खालानि मानसिफोरनो एपखौ सानजाव';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox सेयार खालाम';

  @override
  String get settingsShareButtonLabel => 'सेयार';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox खौ नाय — केरालायाव खाथि-खालानि मेप-सिगांनि बाजार! खाथियावनो रैखाथियै बाय आरो फान: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play आव जोंनो रेटिं हो';

  @override
  String get settingsRateAppSubtitle => 'गुसुं रिभिउजों Sell-Ox खौ मदद खालाम';

  @override
  String get settingsHelpFaqTitle => 'मदद आरो FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'सरासनस्रा सोंथि आरो थाब फिननायफोर';

  @override
  String get settingsHelpFooterPrompt => 'दाबो मदद नांगौ नामा?';

  @override
  String get settingsHelpFooterButton => 'दाबो मदद नांगौ? फिडबेक हर';

  @override
  String get settingsHelpGrievanceLabel => 'अजद अफिसार';

  @override
  String get settingsSendFeedbackTitle => 'फिडबेक हर';

  @override
  String get settingsSendFeedbackSubtitle =>
      'जोंनि टिमजों गोरोन्थि, बिबुंथि बा बाखनायनायखौ सेयार खालाम';

  @override
  String get settingsFeedbackCategoryLabel => 'थाखो';

  @override
  String get settingsFeedbackCategoryBug => 'गोरोन्थि';

  @override
  String get settingsFeedbackCategoryIdea => 'बिबुंथि';

  @override
  String get settingsFeedbackCategoryPraise => 'बाखनायनाय';

  @override
  String get settingsFeedbackCategoryOther => 'गुबुन';

  @override
  String get settingsFeedbackRatingLabel => 'रेटिं (मोनसेखौ बासिना ला)';

  @override
  String get settingsFeedbackMessageHint =>
      'नोंथांनि साननायखौ जोंनो खोन्था (खमथारबो 3 हांखो)...';

  @override
  String get settingsFeedbackMessageTooShort => 'अननानै खमथारबो 3 हांखो हो।';

  @override
  String get settingsFeedbackSubmit => 'फिडबेक जमा हो';

  @override
  String get settingsFeedbackSuccessTitle => 'साबायखर! फिडबेक मोनबाय।';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox खौ मोजांसिन खालामनो जोंनि टिमआ बेखौ नायगोन।';

  @override
  String get settingsFeedbackError => 'फिडबेक हरनो हायाखै। अननानै फिन नाजा।';

  @override
  String get settingsFeedbackRateButton => 'Google Play आव रेटिं हो';

  @override
  String get settingsFeedbackDone => 'जाबाय';

  @override
  String get settingsConfirmExitTitle => 'ओंखारनायनि सिगां रोखा खालाम';

  @override
  String get settingsConfirmExitSubtitle =>
      'उनफिननाय बटन थुब्ला रोखा खालामनाय डाइलग दिन्थि';

  @override
  String get settingsAppVersionTitle => 'एपनि भार्सन';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox निफ्राय ओंखारनो?';

  @override
  String get settingsExitDialogBody => 'नोंथाङा एपनिफ्राय ओंखारनो सानो नामा?';

  @override
  String get settingsExitDialogDontAskAgain => 'फिन दा सों';

  @override
  String get settingsExitDialogConfirm => 'ओंखार';

  @override
  String get settingsMoreLanguages => 'गोबां रावफोर';

  @override
  String get settingsFaq1Q =>
      '1. मेप पिन आरो प्राइवेसि अफसेटआ माबोरै खामानि मावो?';

  @override
  String get settingsFaq1A =>
      'डिफल्ट महरै, लिस्टिंफोरा खाथि-खालानि जायगा अफसेट (250–600m) बाहायो जाहाते नोंथांनि थिक ननि थंआ गोमोन थायो। नोंथाङा बे डिफल्टखौ सेटिंफोर → प्राइवेसि आरो रैखाथि आव बा मोनफा लिस्टिंआव सोलायनो हागोन।';

  @override
  String get settingsFaq2Q =>
      '2. AI फटो ड्राफ्टजों आं माबोरै एड पस्ट खालामगोन?';

  @override
  String get settingsFaq2A =>
      'फाननाय टेबआव थु, नोंथांनि बेसादनि फटो ला बा आपलड खालाम, आरो AI Draft आव थु। Sell-Ox आ मोनसे मुं, थाखो, फोरमायथि आरो बेसेननि बिबुंथि होगोन, जायखौ नोंथाङा फोसावनायनि सिगां नायनो हागोन।';

  @override
  String get settingsFaq3Q =>
      '3. आं माबोरै चाट खालामगोन, अफार होगोन बा SafeMeetSpot नायफैनाय थि खालामगोन?';

  @override
  String get settingsFaq3A =>
      'जायखिजाया लिस्टिं खेव आरो Chat आव थु। रायज्लायनायनि गेजेराव नोंथाङा थि बेसेननि अफार हरनो बा खाथिनि SafeMeetSpot रायजोनि जायगायाव लोगो हमनो सम थि खालामनो हागोन।';

  @override
  String get settingsFaq4Q =>
      '4. आंनि एकाउन्टखौ माबोरै थार खालामगोन (फन / DigiLocker / डिलार)?';

  @override
  String get settingsFaq4A =>
      'Me → Verification आव थां। एड पस्ट खालामनायनि सिगां फन थार खालामनाया गोनांथार। नोंथाङा गोसो जाब्ला DigiLocker नि गेजेरजों गावनि सिनायथि थार खालामनो बा Dealer बेजनि थाखाय नथि जमा होनो हागोन।';

  @override
  String get settingsFaq5Q =>
      '5. आं बाहायगिरि बा लिस्टिंखौ माबोरै रिपोर्ट बा ब्लक खालामगोन?';

  @override
  String get settingsFaq5A =>
      'लिस्टिं बा चाट मेनु (⋮) खेव आरो Report बा Block बासि। नोंथाङा सेटिंफोर → प्राइवेसि आरो रैखाथि → ब्लक खालामजानाय बाहायगिरिफोर आव जेब्लाखिजाया नायनो आरो आनब्लक खालामनो हागोन।';

  @override
  String get settingsFaq6Q =>
      '6. रिफारेल क्रेडिटजों आं लिस्टिंखौ माबोरै बुस्ट खालामगोन?';

  @override
  String get settingsFaq6A =>
      'Me → Refer & Free Boosts निफ्राय नोंथांनि लिंहरनाय कडखौ सेयार खालाम। जेब्ला लोगोफोरा जइन खालामो आरो थार खालामो, नोंथाङा मेप आरो फिडआव बांसिन नुजानो थाखाय लिस्टिंखौ बुस्ट खालामनो क्रेडिट मोनो।';

  @override
  String get settingsFaq7Q =>
      '7. आंनि एकाउन्ट आरो डेटाखौ माबोरै एक्सपोर्ट बा डिलिट खालामगोन?';

  @override
  String get settingsFaq7A =>
      'सेटिंफोर → नोंथांनि डेटा आरो एकाउन्ट आव थां। नोंथाङा DPDP डेटा एक्सपोर्ट खावलायनो बा DELETE लिरनानै एकाउन्टखौ जेब्लाबोनि थाखाय डिलिट खालामनो हागोन (सोलिथाय डिल गैयाब्लासो मोनगोन)।';

  @override
  String get settingsFaq8Q => '8. एपनि रावखौ आं माबोरै सोलायगोन?';

  @override
  String get settingsFaq8A =>
      'English आरो मालायमनि गेजेराव थाबैनो सोलायनो सेटिंफोर → राव आरो ओनसोल खेव। गोबां भारतनि रावफोर थाबैनो फैगासिनो दं।';

  @override
  String get settingsFaq9Q => '9. ब्रकार आरो डिलारफोरनि थाखाय मा सुबिदाफोर दं?';

  @override
  String get settingsFaq9A =>
      'थार खालामजानाय डिलारफोरा बांसिन सोलिथाय लिस्टिं कटा, My Listings निफ्राय बेच ड्राफ्ट आपलड, गावनि प्रफाइलआव Dealer बेज आरो बेसाद सामलायनायनि मोजां टुलफोर मोनो।';

  @override
  String get settingsFaq10Q => '10. अजद अफिसारजों आं माबोरै सोमोन्दो लानांगौ?';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 नि सिङाव, नोंथाङा जोंनि अजद अफिसारनो थोंजोंयै $email आव इमेल हरनो हागोन। जों 24 घन्टानि गेजेराव मिथिहोयो आरो 15 साननि गेजेराव सुस्रांङो।';
  }

  @override
  String get settingsQuietHoursIstTitle => 'सिरि थानाय सम (IST)';

  @override
  String get settingsQuietHoursDisabled => 'बन्द दं';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'जागायनाय: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'जोबनाय: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode मिथिहोनायफोरा अरायबो सिरि थानाय समखौ बाइपास खालामो।';
  }

  @override
  String get settingsLowDataModeTileTitle => 'खम-डेटा मड';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'मबाइल डेटा रैखा खालामनो गुसुं thumb_320 सावगारिफोर बाहाय।';

  @override
  String get shellExitDialogTitle => 'Sell-Ox निफ्राय ओंखारनो?';

  @override
  String get shellExitDialogBody => 'नोंथाङा ऐपनिफ्राय ओंखारनो सान्दों ना?';

  @override
  String get shellExitDialogDontAsk => 'फिन दा सों';

  @override
  String get shellExitDialogCancel => 'नेवसि';

  @override
  String get shellExitDialogConfirm => 'ओंखार';

  @override
  String get shellExitBackAgainHint => 'ओंखारनो थाखाय फिन उनथिं नार';

  @override
  String get shellModePickerTitle => 'हाथाय मोड बासिख\'';

  @override
  String get shellComingSoon => 'थाबैनो फैगासिनो';

  @override
  String get shellComingSoonTag => 'थाबैनो';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, डिफल्ट दायरा $km किल\'मिटार';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, थाबैनो फैगासिनो';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'दानि मोड: $modeLabel। थाखो मोड सोलायनो टॅप खालाम';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI हेफाजाबगिरि';

  @override
  String get shellNotificationsLabel => 'मिथिहोनायफोर';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'मिथिहोनायफोर, $count फरायै';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label टॅब';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label टॅब, $count फरायै खौरांफोर';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label टॅब, थि खालामनाय बा हाबा थालांदों';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'लिस्टिं बानाय ($label)';
  }

  @override
  String get shellFiltersTitle => 'फिल्टारफोर';

  @override
  String get shellFiltersReset => 'रिसेट';

  @override
  String shellFiltersShowCount(int count) {
    return '$count लिस्टिं दिन्थि';
  }

  @override
  String get shellFiltersApply => 'फिल्टार लागाय';

  @override
  String get shellFiltersEmpty => 'बे थाखोनि थाखाय उफ्रा फिल्टार गैया।';

  @override
  String get shellPlotAreaLabel => 'हा जौगाथाय जायगा';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'नंगौ · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'जोबोद मोजां';

  @override
  String get shellFairPriceGreat => 'जोबोद मोजां दाम';

  @override
  String get shellFairPriceFairCompact => 'थिक';

  @override
  String get shellFairPriceFair => 'थिक दाम';

  @override
  String get shellFairPriceHighCompact => 'बांद्राय';

  @override
  String get shellFairPriceHigh => 'एसे बांद्राय';

  @override
  String get shellFairPriceOverpriced => 'जोबोद बांद्राय दाम';

  @override
  String get shellFairPriceUnknownCompact => 'हिसिब गैया';

  @override
  String get shellFairPriceUnknown => 'हिसिब गैया';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'थिक दामनि राय: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'आपडेट नांगौ';

  @override
  String get shellForceUpdateBody =>
      'ऐपखौ सोलिहोनो थाखाय Google Play आव Sell-Ox खौ गोदान भार्सनाव आपडेट खालाम।';

  @override
  String get shellForceUpdateButton => 'Google Play आव आपडेट खालाम';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'गोदान भार्सन: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'गासै $price';
  }

  @override
  String get shellWatchlistRemove => 'वाचलिस्टनिफ्राय बोखार';

  @override
  String get shellWatchlistAdd => 'वाचलिस्टआव लाखि';

  @override
  String get shellListingReserved => 'लाखिकनाय';

  @override
  String shellOfflineUpdatedAge(String age) {
    return '$age सिगां आपडेट जाबाय';
  }

  @override
  String get shellPricePinWithBoundary => 'हा सिमाजों लोगोसे';

  @override
  String get shellPricePinPromoted => 'फोसावनाय';

  @override
  String get shellSafetyReport => 'रिपोर्ट';

  @override
  String get shellSafetyDismissTooltip => 'सांग्रांथि बंद खालाम';

  @override
  String get shellSafetyPrefixInfo => 'रैखाथि सुबुरुन';

  @override
  String get shellSafetyPrefixWarning => 'रैखाथि सांग्रांथि';

  @override
  String get shellSafetyPrefixDanger => 'रैखाथि हुसियार';

  @override
  String get shellSelectOptionPlaceholder => 'उपाय बासिख\'';

  @override
  String get shellSelectDatePlaceholder => 'खालार बासिख\'';

  @override
  String get shellAiSuggestedBadge => 'AI सुबुरुन';

  @override
  String get shellSearchEllipsisHint => 'नागिर...';

  @override
  String get shellReferralPrompt => 'रेफारेल कोड दं ना?';

  @override
  String get shellReferralCodeLabel => 'रेफारेल कोड';

  @override
  String get verificationAppBarTitle => 'थि खालामनाय आरो फोथायथि';

  @override
  String get verificationRequiredForSellBanner =>
      'लिस्टिं फोसावनो आरो राइलायनो थाखाय नोंथांनि मबाइल नम्बरखौ खेबसे थि खालाम।';

  @override
  String get verificationTrustScoreTitle => 'फोथायथि स्कोर';

  @override
  String get verificationUnlockedTitle => 'खुलिनाय खाबुफोर';

  @override
  String get verificationUnlockedPhone =>
      '20 लिस्टिं फोसाव · राइलाय · फरायग्रा PAT बानाय';

  @override
  String get verificationUnlockedBasic =>
      'मुवाफोर नाय आरो लाखि (फाननो आरो राइलायनो फोन थि खालाम)';

  @override
  String get verificationPhoneTitle => 'मबाइल नम्बर';

  @override
  String get verificationPhoneSubtitle =>
      'फाननो आरो खौरां दैथायनो नांगौ (Google बाहायग्राफोरनो OTP लिंक)';

  @override
  String get verificationVerifyPhoneCta => 'फोन थि खालाम';

  @override
  String get verificationEmailTitle => 'ईमेल थांखि';

  @override
  String get verificationEmailSubtitle =>
      '+5 फोथायथि स्कोर आरो एकाउन्ट मोनफिननाय';

  @override
  String get verificationVerifyEmailCta => 'OTP जों ईमेल थि खालाम';

  @override
  String get verificationGovtIdTitle => 'सरकारी ID (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / पासपोर्ट (+20 फोथायथि स्कोर)। थार ID फोजाया।';

  @override
  String get verificationDealerGstTitle => 'डिलार GST';

  @override
  String get verificationDealerGstSubtitle =>
      'प्रो स्टोरफ्रन्ट ब्याज आरो 200 सोलिथि लिस्टिं सिमा';

  @override
  String get verificationPhase3ComingSoon => 'Phase 3 आव फैगासिनो';

  @override
  String get verificationStatusVerified => 'थि जाबाय';

  @override
  String get verificationStatusPending => 'थालांदों';

  @override
  String get verificationStatusRejected => 'नेवसिजाबाय';

  @override
  String get verificationStatusUnverified => 'थि जायाखै';

  @override
  String get verificationSendOtp => 'OTP दैथाय';

  @override
  String get verificationVerifyOtp => 'कोड थि खालाम';

  @override
  String get verificationOtpHint => '6-अंकनि OTP';

  @override
  String verificationResendIn(int sec) {
    return '${sec}s उनाव फिन दैथाय';
  }

  @override
  String get verificationResend => 'OTP फिन दैथाय';

  @override
  String get verificationEmailVerifiedSuccess => 'ईमेल मोजाङै थि जाबाय!';

  @override
  String get verificationPhoneVerifiedSuccess => 'फोन नम्बर थि जाबाय!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count खेब नाजानाय थालांदों';
  }

  @override
  String get verificationKycStartError =>
      'KYC थि खालामनाय जागायनो हायाखिसै। अननानै फिन नाजा।';

  @override
  String get verificationKycBrowserError =>
      'थि खालामनाय ब्राउजार खुलिनो हायाखिसै। अननानै फिन नाजा।';

  @override
  String get verificationManualReviewSubmitted =>
      'थि खालामनाय आरज जमा जाबाय — नायबिजिरनायाव दं। गनायथि मोनब्ला मिथिहोनाय जागोन।';

  @override
  String get verificationDealerSubmitted =>
      'डिलार थि खालामनाय जमा जाबाय — नायबिजिरनायाव दं।';

  @override
  String get verificationDealerResubmit => 'फिन जमा हो';

  @override
  String get verificationDealerVerifyCta => 'डिलार महरै थि खालाम';

  @override
  String get verificationRetry => 'फिन नाजा';

  @override
  String get verificationChangeEmail => 'ईमेल सोलाय';

  @override
  String get verificationChangeNumber => 'नम्बर सोलाय';

  @override
  String get verificationDealerSheetTitle => 'डिलार GST / RERA थि खालामनाय';

  @override
  String get verificationDealerSheetSubtitle =>
      'प्रो स्टोरफ्रन्ट ब्याज आरो बांसिन लिस्टिं सिमा खुलिनो नोंथांनि फालांगि खौरां जमा हो।';

  @override
  String get verificationDealerBusinessNameLabel => 'फालांगिनि मुं *';

  @override
  String get verificationDealerBusinessNameHint => 'जेरै Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (उफ्रा)';

  @override
  String get verificationDealerGstinHelper =>
      '15-हाँखोनि GSTIN फर्मेट (जेरै 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA रेजिस्ट्रेसन ID (उफ्रा)';

  @override
  String get verificationDealerSubmitting => 'जमा होगासिनो...';

  @override
  String get verificationDealerSubmitCta => 'थि खालामनो जमा हो';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ड्राइभिं लाइसेन्स';

  @override
  String get verificationDocPassport => 'पासपोर्ट';

  @override
  String get verificationIdVerifiedBadge => 'ID थि जाबाय';

  @override
  String get verificationGovtIdSemantic => 'सरकारी ID KYC थि खालामनाय';

  @override
  String get verificationGovtIdCardTitle => 'सरकारी ID KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox आ माब्लाबाबो थार आधार बा PAN नम्बर बुथुमा बा दोना। थि खालामनाया बायजोनि टकेनाइज्ड KYC सेसनजों जायो।';

  @override
  String get verificationMaskedIdLabel => 'मास्क खालामनाय ID';

  @override
  String get verificationTokenRefLabel => 'टकेन रेफ';

  @override
  String get verificationResumeKycSession => 'टकेनाइज्ड KYC सेसन फिन जागाय';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc जों थि खालाम';
  }
}
