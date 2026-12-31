// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Assamese (`as`).
class AppLocalizationsAs extends AppLocalizations {
  AppLocalizationsAs([String locale = 'as']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'হাইপাৰলোকেল মানচিত্ৰ-প্ৰথম বজাৰ';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'বিচাৰক';

  @override
  String get navBrowse => 'ব্ৰাউজ';

  @override
  String get navSell => 'বিক্ৰী';

  @override
  String get navDeals => 'ডিল';

  @override
  String get navMe => 'মই';

  @override
  String get modeAll => 'সকলো সামগ্ৰী';

  @override
  String get modeRealEstate => 'ৰিয়েল এষ্টেট';

  @override
  String get modeMotors => 'যানবাহন';

  @override
  String get modeGadgets => 'ম\'বাইল আৰু গেজেট';

  @override
  String get modeAppliances => 'ঘৰুৱা সঁজুলি';

  @override
  String get modeFurniture => 'আচবাব আৰু ঘৰ';

  @override
  String get modeFashion => 'ফেশ্বন আৰু জীৱনশৈলী';

  @override
  String get modeHobbies => 'চখ, কিতাপ আৰু খেল';

  @override
  String get modePets => 'পোহনীয়া জন্তু আৰু সামগ্ৰী';

  @override
  String get modeCommercial => 'বাণিজ্যিক আৰু ঔদ্যোগিক';

  @override
  String get modeFree => 'বিনামূলীয়া';

  @override
  String get actionRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String get actionCancel => 'বাতিল';

  @override
  String get actionConfirm => 'নিশ্চিত কৰক';

  @override
  String get actionSave => 'সংৰক্ষণ';

  @override
  String get actionApply => 'প্ৰয়োগ কৰক';

  @override
  String get actionReset => 'সকলো ৰিছেট';

  @override
  String get actionClose => 'বন্ধ কৰক';

  @override
  String get actionBack => 'পিছলৈ';

  @override
  String get actionNext => 'পৰৱৰ্তী';

  @override
  String get actionContinue => 'আগবাঢ়ক';

  @override
  String get actionSearch => 'বিচাৰক';

  @override
  String get actionFilter => 'ফিল্টাৰ';

  @override
  String get actionSort => 'সজাওক';

  @override
  String get actionShare => 'শ্বেয়াৰ';

  @override
  String get actionReport => 'ৰিপৰ্ট';

  @override
  String get actionApprove => 'অনুমোদন';

  @override
  String get actionReject => 'প্ৰত্যাখ্যান';

  @override
  String get actionListView => 'তালিকা দৃশ্য';

  @override
  String get actionMapView => 'মানচিত্ৰ দৃশ্য';

  @override
  String get searchPlaceholder =>
      '\'activa kazhakootam\' বা \'വീട് കഴക്കൂട്ടം\' বিচাৰক';

  @override
  String get searchThisArea => 'এই অঞ্চলত বিচাৰক';

  @override
  String get verdictGreatDeal => 'দুৰ্দান্ত ডিল';

  @override
  String get verdictFairPrice => 'ন্যায্য দাম';

  @override
  String get verdictAboveMarket => 'বজাৰতকৈ বেছি';

  @override
  String get verdictOverpriced => 'অত্যাধিক দাম';

  @override
  String get verdictUnknown => 'অনুমান নাই';

  @override
  String get badgePromoted => 'প্ৰম\'টেড';

  @override
  String get badgeVerified => 'প্ৰমাণিত';

  @override
  String get badgeTakenInApp => 'Sell-Ox ত তোলা ফটো';

  @override
  String get badgeNegotiable => 'দৰ-দাম সম্ভৱ';

  @override
  String get priceFree => 'বিনামূলীয়া';

  @override
  String get pricePerMonthSuffix => '/মাহ';

  @override
  String get pricePerCentSuffix => '/ছেণ্ট';

  @override
  String get pricePerSqftSuffix => '/বৰ্গফুট';

  @override
  String get pricePerAcreSuffix => '/একৰ';

  @override
  String distanceMeters(int meters) {
    return '$meters মি';
  }

  @override
  String distanceKilometers(String km) {
    return '$km কিমি';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km কিমি ব্যাসাৰ্ধ';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'আনুমানিক অঞ্চল (~$meters মি)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'দৃশ্যত $count টা লিষ্টিং',
      one: 'দৃশ্যত 1 টা লিষ্টিং',
      zero: 'দৃশ্যত কোনো লিষ্টিং নাই',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'এইমাত্ৰ';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutes মি. আগতে';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hours ঘ. আগতে';
  }

  @override
  String timeDaysAgo(int days) {
    return '$days দিন আগতে';
  }

  @override
  String get statusOfflineBanner =>
      'আপুনি অফলাইনত আছে। সংৰক্ষিত লিষ্টিংবোৰ দেখুওৱা হৈছে।';

  @override
  String get errorGeneric => 'কিবা ভুল হৈছে। অনুগ্ৰহ কৰি পুনৰ চেষ্টা কৰক।';

  @override
  String get errorNetwork =>
      'সংযোগ কৰিব পৰা নগ\'ল। আপোনাৰ ইণ্টাৰনেট সংযোগ পৰীক্ষা কৰক।';

  @override
  String get errorUnauthorized => 'আগবাঢ়িবলৈ অনুগ্ৰহ কৰি ছাইন ইন কৰক।';

  @override
  String get errorNotFound => 'অনুৰোধ কৰা সামগ্ৰীটো পোৱা নগ\'ল।';

  @override
  String get errorRateLimited =>
      'বহুত বেছি অনুৰোধ। অনুগ্ৰহ কৰি অলপ অপেক্ষা কৰক।';

  @override
  String get splashContinueOffline => 'অফলাইনত আগবাঢ়ক';

  @override
  String get splashContinueAsGuest => 'অতিথি হিচাপে আগবাঢ়ক';

  @override
  String get splashTakingLonger => 'সংযোগ হ\'বলৈ স্বাভাৱিকতকৈ বেছি সময় লাগিছে';

  @override
  String get forceUpdateTitle => 'আপডেটৰ প্ৰয়োজন';

  @override
  String get forceUpdateBody =>
      'বজাৰখন নিৰাপদে ব্যৱহাৰ কৰি থাকিবলৈ Sell-Ox ৰ নতুন সংস্কৰণৰ প্ৰয়োজন।';

  @override
  String get forceUpdateButton => 'এপ আপডেট কৰক';

  @override
  String get suspendedTitle => 'একাউণ্ট স্থগিত কৰা হৈছে';

  @override
  String get suspendedBody =>
      'আপোনাৰ একাউণ্ট সাময়িকভাৱে স্থগিত কৰা হৈছে। এইটো ভুল বুলি ভাবিলে আমাৰ অভিযোগ নিষ্পত্তি বিষয়াৰ সৈতে যোগাযোগ কৰক।';

  @override
  String get suspendedContactGrievance =>
      'অভিযোগ নিষ্পত্তি বিষয়াৰ সৈতে যোগাযোগ কৰক';

  @override
  String get suspendedBackToGuest => 'অতিথি হিচাপে চাওক';

  @override
  String get onboardingSkip => 'বাদ দিয়ক';

  @override
  String get onboardingLanguageTitle => 'আপোনাৰ ভাষা বাছনি কৰক';

  @override
  String get onboardingLanguageSubtitle =>
      'ছেটিঙত গৈ যিকোনো সময়তে ইয়াক সলনি কৰিব পাৰিব।';

  @override
  String get onboardingLocationTitle => 'আপোনাৰ ওচৰৰ লিষ্টিং বিচাৰক';

  @override
  String get onboardingLocationSubtitle =>
      'কেৱল এপ ব্যৱহাৰৰ সময়ত লোৱা অৱস্থানে আপোনাৰ চাৰিওফালৰ 5–15 কিমিৰ ভিতৰৰ লিষ্টিং দেখুৱায়। বেকগ্ৰাউণ্ডত কেতিয়াও ট্ৰেক কৰা নহয়।';

  @override
  String get onboardingAllowLocation => 'অৱস্থানৰ অনুমতি দিয়ক';

  @override
  String get onboardingUseDefaultArea => 'ডিফল্ট চহৰ ব্যৱহাৰ কৰক (বেংগালুৰু)';

  @override
  String get onboardingLocalitySearchHint =>
      'চহৰ বা অঞ্চল বিচাৰক (যেনে বেংগালুৰু, কোচি)';

  @override
  String get onboardingLocationDenied =>
      'অৱস্থানৰ অনুমতি দিয়া হোৱা নাই। তলত আপোনাৰ চহৰ বাছনি কৰক বা ডিফল্ট অঞ্চলেৰে আগবাঢ়ক।';

  @override
  String get onboardingLocationOpenSettings => 'এপ ছেটিং খোলক';

  @override
  String get onboardingLocationOffline =>
      'অফলাইন — কেৰালাৰ জনপ্ৰিয় অঞ্চলসমূহ দেখুওৱা হৈছে';

  @override
  String get onboardingLocationEmpty =>
      'কোনো মিল থকা অঞ্চল পোৱা নগ\'ল। \'Bengaluru\', \'Mumbai\', বা \'Kochi\' চেষ্টা কৰক।';

  @override
  String get onboardingModesTitle => 'আজি আপুনি কি বিচাৰি আছে?';

  @override
  String get onboardingModesSubtitle =>
      'আপোনাৰ হোম স্ক্ৰীন ব্যক্তিগতকৃত কৰিবলৈ এটা বা ততোধিক শ্ৰেণী বাছনি কৰক।';

  @override
  String get onboardingAiTitle => 'আপোনাৰ AI সহায়ক সংযোগ কৰক';

  @override
  String get onboardingAiSubtitle =>
      'MCP ৰ জৰিয়তে Claude, Gemini, ChatGPT, বা Cursor ৰ পৰা লিষ্টিং বিচাৰক, দাম তুলনা কৰক আৰু এলাৰ্ট লাভ কৰক।';

  @override
  String get onboardingSignInConnectAi => 'ছাইন ইন আৰু AI সংযোগ কৰক';

  @override
  String get onboardingStartExploring => 'বিচৰা আৰম্ভ কৰক';

  @override
  String get authSignInTitle => 'Sell-Ox ত ছাইন ইন কৰক';

  @override
  String get authSignInSubtitle =>
      'আগবাঢ়িবলৈ আপোনাৰ ফোন নম্বৰ বা Google ৰে প্ৰমাণিত কৰক।';

  @override
  String get authReasonDeals =>
      'নম্বৰ শ্বেয়াৰ নকৰাকৈ নিৰাপদে চেট কৰিবলৈ ছাইন ইন কৰক।';

  @override
  String get authReasonSell =>
      'লিষ্টিং পোষ্ট কৰিবলৈ আপোনাৰ নম্বৰ প্ৰমাণিত কৰক।';

  @override
  String get authReasonDefault =>
      'সামগ্ৰী সংৰক্ষণ, চেট আৰু অফাৰ দিবলৈ ছাইন ইন কৰক।';

  @override
  String get authMobileNumberLabel => 'ম\'বাইল নম্বৰ';

  @override
  String get authMobileNumberHint => '10-অংকৰ ম\'বাইল নম্বৰ';

  @override
  String get authMobileNumberInvalid => 'এটা বৈধ ম\'বাইল নম্বৰ লিখক।';

  @override
  String get authSendOtp => '6-অংকৰ OTP পঠাওক';

  @override
  String get authSendingOtp => 'ক\'ড পঠোৱা হৈছে...';

  @override
  String get authOr => 'অথবা';

  @override
  String get authContinueWithGoogle => 'Google ৰ সৈতে আগবাঢ়ক';

  @override
  String get authGoogleUnavailable =>
      'এই বিল্ডত Google ছাইন-ইন কনফিগাৰ কৰা হোৱা নাই।';

  @override
  String get authDpdpNotice =>
      'আগবাঢ়িলে আপুনি Sell-Ox ৰ চৰ্তাৱলী আৰু গোপনীয়তা নীতিত (DPDP আইন অনুগত) সন্মত হয়।';

  @override
  String get authOtpTitle => 'আপোনাৰ নম্বৰ প্ৰমাণিত কৰক';

  @override
  String authOtpSentTo(String phone) {
    return '$phone নম্বৰলৈ পঠোৱা 6-অংকৰ ক\'ডটো লিখক';
  }

  @override
  String get authOtpVerifyButton => 'প্ৰমাণিত কৰি আগবাঢ়ক';

  @override
  String get authOtpVerifying => 'প্ৰমাণিত কৰা হৈছে...';

  @override
  String authOtpResendIn(int seconds) {
    return '$seconds ছেকেণ্ডত OTP পুনৰ পঠাওক';
  }

  @override
  String get authOtpResendButton => 'OTP পুনৰ পঠাওক';

  @override
  String authOtpExpiresIn(String time) {
    return 'ক\'ডৰ ম্যাদ শেষ হ\'ব $time ত';
  }

  @override
  String get authOtpExpired =>
      'OTP ৰ ম্যাদ উকলি গ\'ল। অনুগ্ৰহ কৰি নতুন ক\'ড বিচাৰক।';

  @override
  String get authOtpInvalid => 'ভুল ক\'ড। অনুগ্ৰহ কৰি পুনৰ চেষ্টা কৰক।';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'ভুল ক\'ড। আৰু $remaining বাৰ চেষ্টা বাকী আছে।';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'বহুত বেছি OTP চেষ্টা। $seconds ছেকেণ্ডৰ পাছত চেষ্টা কৰক বা Google ব্যৱহাৰ কৰক।';
  }

  @override
  String get authUseGoogleInstead => 'তাৰ সলনি Google ছাইন-ইন ব্যৱহাৰ কৰক';

  @override
  String get authNoInternet => 'ইণ্টাৰনেট সংযোগ নাই। ছাইন ইন কৰিবলৈ সংযোগ কৰক।';

  @override
  String get placeholderComingSoon => 'এই পৰ্যায়ত শীঘ্ৰেই আহি আছে।';

  @override
  String get navExploreSemantic => 'মানচিত্ৰ বিচৰা টেব';

  @override
  String get navBrowseSemantic => 'তালিকা ব্ৰাউজ টেব';

  @override
  String get navSellSemantic => 'লিষ্টিং তৈয়াৰ কৰক (বিক্ৰী)';

  @override
  String get navDealsSemantic => 'ডিল টেব';

  @override
  String get navMeSemantic => 'মোৰ প্ৰফাইল টেব';

  @override
  String get actionEdit => 'সম্পাদনা';

  @override
  String get actionDelete => 'মচক';

  @override
  String get actionViewAll => 'সকলো চাওক';

  @override
  String get actionChat => 'চেট';

  @override
  String get actionMakeOffer => 'অফাৰ দিয়ক';

  @override
  String get actionClear => 'পৰিষ্কাৰ কৰক';

  @override
  String get actionDone => 'হ\'ল';

  @override
  String get actionCopy => 'কপি';

  @override
  String get actionCopied => 'কপি হ\'ল';

  @override
  String get actionSignIn => 'ছাইন ইন';

  @override
  String get actionSignOut => 'ছাইন আউট';

  @override
  String get statusLoading => 'ল\'ড হৈ আছে...';

  @override
  String get statusEmpty => 'এতিয়ালৈকে দেখুৱাবলৈ একো নাই';

  @override
  String get statusOfflineShort => 'অফলাইন';

  @override
  String get statusDraft => 'খচৰা';

  @override
  String get statusSold => 'বিক্ৰী হ\'ল';

  @override
  String get statusReserved => 'সংৰক্ষিত';

  @override
  String get statusExpired => 'ম্যাদ উকলিছে';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count টা অপঠিত বাৰ্তা',
      one: '1 টা অপঠিত বাৰ্তা',
      zero: 'কোনো অপঠিত বাৰ্তা নাই',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count টা বাকী থকা অনুমোদন',
      one: '1 টা বাকী থকা অনুমোদন',
      zero: 'কোনো বাকী থকা অনুমোদন নাই',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count খন ফটো',
      one: '1 খন ফটো',
      zero: 'কোনো ফটো নাই',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI কাৰ্যৰ অনুমোদন';

  @override
  String get agentActionsSubtitle =>
      'আপোনাৰ সংযুক্ত AI সহায়কে অনুৰোধ কৰা কাৰ্যসমূহ পৰ্যালোচনা আৰু অনুমোদন কৰক।';

  @override
  String get assistantTitle => 'Sell-Ox সহায়ক';

  @override
  String get assistantSubtitle =>
      'লিষ্টিং বিচাৰিবলৈ, দাম তুলনা কৰিবলৈ বা এলাৰ্ট ছেট কৰিবলৈ ইংৰাজী বা মালয়ালমত সোধক।';

  @override
  String get searchImageTitle => 'দৃশ্য সন্ধান';

  @override
  String get searchImageSubtitle =>
      'ওচৰৰ একেধৰণৰ লিষ্টিং বিচাৰিবলৈ ফটো তোলক বা বাছনি কৰক।';

  @override
  String get sellVerifyPhonePrompt =>
      'লিষ্টিং পোষ্ট কৰাৰ আগতে আপোনাৰ ফোন নম্বৰ প্ৰমাণিত কৰক।';

  @override
  String get offerTitle => 'অফাৰ';

  @override
  String get offerSendTitle => 'অফাৰ দিয়ক';

  @override
  String get offerCounterTitle => 'কাউণ্টাৰ অফাৰ';

  @override
  String get offerAmountLabel => 'অফাৰৰ পৰিমাণ (₹)';

  @override
  String get offerAmountHint => 'আপোনাৰ অফাৰৰ দাম লিখক';

  @override
  String get offerAmountInvalid => 'এটা বৈধ অফাৰৰ পৰিমাণ লিখক।';

  @override
  String get offerMessageHint => 'বিক্ৰেতাৰ বাবে ঐচ্ছিক টোকা';

  @override
  String get offerSubmitButton => 'অফাৰ পঠাওক';

  @override
  String get offerCounterButton => 'কাউণ্টাৰ';

  @override
  String get offerAcceptButton => 'অফাৰ গ্ৰহণ কৰক';

  @override
  String get offerRejectButton => 'অফাৰ নাকচ কৰক';

  @override
  String get offerWithdrawButton => 'অফাৰ প্ৰত্যাহাৰ কৰক';

  @override
  String get offerStatusPending => 'অপেক্ষাৰত';

  @override
  String get offerStatusAccepted => 'গ্ৰহণ কৰা হ\'ল';

  @override
  String get offerStatusRejected => 'নাকচ কৰা হ\'ল';

  @override
  String get offerStatusCountered => 'কাউণ্টাৰ কৰা হ\'ল';

  @override
  String get offerStatusWithdrawn => 'প্ৰত্যাহাৰ কৰা হ\'ল';

  @override
  String get offerStatusExpired => 'ম্যাদ উকলিছে';

  @override
  String offerExpiresIn(String time) {
    return 'অফাৰৰ ম্যাদ শেষ হ\'ব $time ত';
  }

  @override
  String get offerSentConfirmation => 'বিক্ৰেতালৈ অফাৰ পঠোৱা হ\'ল।';

  @override
  String get offerAcceptedConfirmation =>
      'অফাৰ গ্ৰহণ কৰা হ\'ল। চেটত নিৰাপদে সংগ্ৰহৰ সময় ঠিক কৰক।';

  @override
  String get offerEmptyState => 'এতিয়ালৈকে কোনো অফাৰ নাই।';

  @override
  String get fairPriceTitle => 'ন্যায্য দামৰ অনুমান';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'সাধাৰণ পৰিসৰ: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'বজাৰৰ মধ্যমা: $median';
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
      other: '$count টা তুলনামূলক লিষ্টিঙৰ ভিত্তিত',
      one: '1 টা তুলনামূলক লিষ্টিঙৰ ভিত্তিত',
      zero: 'কোনো তুলনামূলক লিষ্টিং নাই',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'নিৰ্ভৰযোগ্য অনুমানৰ বাবে ওচৰৰ পৰ্যাপ্ত তথ্য নাই।';

  @override
  String get fairPriceDisclaimer =>
      'অনুমানসমূহ ওচৰৰ শেহতীয়া একেধৰণৰ লিষ্টিঙৰ ওপৰত ভিত্তি কৰি তৈয়াৰ কৰা হয় আৰু অৱস্থা অনুসৰি ভিন্ন হ\'ব পাৰে।';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'বজাৰৰ মধ্যমাতকৈ $percent% কম';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'বজাৰৰ মধ্যমাতকৈ $percent% বেছি';
  }

  @override
  String get assistantInputHint => 'ইংৰাজী বা মালয়ালমত যিকোনো কথা সোধক...';

  @override
  String get assistantSendSemantic => 'সহায়কলৈ বাৰ্তা পঠাওক';

  @override
  String get assistantThinking => 'ভাবি থকা হৈছে...';

  @override
  String get assistantClearChat => 'চেট পৰিষ্কাৰ কৰক';

  @override
  String get assistantError =>
      'সহায়কে এই মুহূৰ্তত উত্তৰ দিব নোৱাৰিলে। অনুগ্ৰহ কৰি পুনৰ চেষ্টা কৰক।';

  @override
  String get assistantWelcome =>
      'নমস্কাৰ! মই আপোনাৰ বাবে ওচৰৰ লিষ্টিং বিচাৰিব পাৰো, ন্যায্য দাম পৰীক্ষা কৰিব পাৰো বা এলাৰ্ট ছেট কৰিব পাৰো।';

  @override
  String get assistantSuggestionNearby => 'ওচৰত স্কুটাৰ বিচাৰক';

  @override
  String get assistantSuggestionFairPrice => 'এই দামটো ন্যায্য নেকি?';

  @override
  String get assistantSuggestionAlert => 'দাম কমিলে মোক এলাৰ্ট কৰক';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count টা মিল থকা লিষ্টিং পোৱা গ\'ল',
      one: '1 টা মিল থকা লিষ্টিং পোৱা গ\'ল',
      zero: 'কোনো মিল থকা লিষ্টিং পোৱা নগ\'ল',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'অনুমোদনৰ অপেক্ষাত';

  @override
  String get agentActionStatusApproved => 'অনুমোদিত';

  @override
  String get agentActionStatusRejected => 'প্ৰত্যাখ্যাত';

  @override
  String get agentActionStatusExpired => 'ম্যাদ উকলিছে';

  @override
  String get agentActionStatusExecuted => 'সম্পূৰ্ণ হ\'ল';

  @override
  String get agentActionConfirmApprove => 'এই AI কাৰ্যটো অনুমোদন কৰিবনে?';

  @override
  String get agentActionConfirmReject => 'এই AI কাৰ্যটো প্ৰত্যাখ্যান কৰিবনে?';

  @override
  String get agentActionEmpty => 'আপোনাৰ অনুমোদনৰ বাবে কোনো AI কাৰ্য বাকী নাই।';

  @override
  String agentActionRequestedBy(String clientName) {
    return '$clientName ৰ দ্বাৰা অনুৰোধ কৰা হৈছে';
  }

  @override
  String agentActionExpiresIn(String time) {
    return 'ম্যাদ শেষ হ\'ব $time ত';
  }

  @override
  String get agentActionHitlNotice =>
      'সংযুক্ত AI সহায়কৰ পৰা অহা লিখনি কাৰ্যসমূহৰ বাবে সদায় আপোনাৰ মেনুৱেল অনুমোদনৰ প্ৰয়োজন।';

  @override
  String get boostTitle => 'লিষ্টিং বুষ্ট কৰক';

  @override
  String get boostSubtitle =>
      'প্ৰম\'টেড প্লেচমেণ্টৰ জৰিয়তে ওচৰৰ অধিক ক্ৰেতাৰ ওচৰ পাওক।';

  @override
  String get boostPlan3Days => '3-দিনীয়া বুষ্ট';

  @override
  String get boostPlan7Days => '7-দিনীয়া বুষ্ট';

  @override
  String get boostPlanTop7Days => 'শীৰ্ষ স্থান (7 দিন)';

  @override
  String get boostCheckoutCta => 'পৰিশোধলৈ আগবাঢ়ক';

  @override
  String get boostActiveLabel => 'বুষ্ট সক্ৰিয়';

  @override
  String boostExpiresOn(String date) {
    return 'বুষ্ট শেষ হ\'ব $date তাৰিখে';
  }

  @override
  String get boostFairnessCapNote =>
      'ন্যায্যতাৰ সীমা: প্ৰতি পৃষ্ঠাত সৰ্বাধিক 2 টা প্ৰম\'টেড লিষ্টিং।';

  @override
  String get nudgePriceDropTitle => 'প্ৰস্তাৱিত দাম হ্ৰাস';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'ওচৰৰ অধিক ক্ৰেতাক আকৰ্ষিত কৰিবলৈ আপোনাৰ দাম $suggestedPrice লৈ কমাওক।';
  }

  @override
  String get nudgePriceDropApply => 'দাম প্ৰয়োগ কৰক';

  @override
  String get nudgePriceDropDismiss => 'বাতিল কৰক';

  @override
  String get scamShieldTitle => 'প্ৰতাৰণা সুৰক্ষা সতৰ্কবাণী';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox ত সুৰক্ষিত থাকক। সামগ্ৰী নেদেখাকৈ কেতিয়াও আগধন নিদিব বা OTP শ্বেয়াৰ নকৰিব।';

  @override
  String get scamShieldOffPlatformPayment =>
      'এপৰ বাহিৰত বা সন্দেহজনক লিংকৰ জৰিয়তে ধন পৰিশোধৰ অনুৰোধৰ প্ৰতি সাৱধান হওক।';

  @override
  String get scamShieldOtpWarning =>
      'কাৰো লগত কেতিয়াও আপোনাৰ OTP, UPI PIN, বা বেংকৰ তথ্য শ্বেয়াৰ নকৰিব।';

  @override
  String get scamShieldAdvanceWarning =>
      'অপ্ৰমাণিত সামগ্ৰীৰ বাবে আগধন বা কুৰিয়াৰ মাচুল পঠোৱাৰ পৰা বিৰত থাকক।';

  @override
  String get scamShieldReportButton => 'সন্দেহজনক কাৰ্যকলাপ ৰিপৰ্ট কৰক';

  @override
  String get scamShieldSafetyTipsButton => 'সুৰক্ষাৰ পৰামৰ্শ';

  @override
  String get scamShieldDismissButton => 'বুজিলোঁ';

  @override
  String get quietHoursTitle => 'শান্ত সময়';

  @override
  String get quietHoursSubtitle =>
      'আপুনি জিৰণি লোৱাৰ সময়ত অ-জৰুৰী অধিসূচনাবোৰ নীৰৱ কৰক।';

  @override
  String get quietHoursToggleLabel => 'শান্ত সময় সক্ৰিয় কৰক';

  @override
  String get quietHoursStartLabel => 'আৰম্ভৰ সময়';

  @override
  String get quietHoursEndLabel => 'শেষৰ সময়';

  @override
  String quietHoursActiveHint(String time) {
    return '$time লৈকে অধিসূচনাবোৰ নীৰৱ হৈ থাকিব';
  }

  @override
  String get quietHoursSaved => 'শান্ত সময় আপডেট কৰা হ\'ল।';

  @override
  String get lowDataModeTitle => 'কম-ডেটা ম\'ড';

  @override
  String get lowDataModeSubtitle => 'ধীৰ সংযোগত ম\'বাইল ডেটাৰ ব্যৱহাৰ কমাওক।';

  @override
  String get lowDataModeToggleLabel => 'কম-ডেটা ম\'ড সক্ৰিয় কৰক';

  @override
  String get lowDataModeDescription =>
      'কম ৰিজ\'লিউচনৰ ফটো ল\'ড কৰে, ভিডিঅ\' অট\'প্লে বন্ধ কৰে আৰু মানচিত্ৰ টাইলবোৰ বেছি সময় কেছ কৰে।';

  @override
  String get oauthClientsTitle => 'সংযুক্ত AI সহায়কসমূহ';

  @override
  String get oauthClientsSubtitle =>
      'আপোনাৰ Sell-Ox একাউণ্টৰ সৈতে সংযুক্ত বাহ্যিক এপসমূহ পৰিচালনা কৰক।';

  @override
  String get oauthClientsEmpty => 'এতিয়ালৈকে কোনো AI সহায়ক সংযুক্ত হোৱা নাই।';

  @override
  String get oauthClientDisconnect => 'বিচ্ছিন্ন কৰক';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName বিচ্ছিন্ন কৰিবনে? ই লগে লগে আপোনাৰ একাউণ্টৰ প্ৰৱেশাধিকাৰ হেৰুৱাব।';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'শেষবাৰ ব্যৱহৃত $time';
  }

  @override
  String get oauthScopeWriteBadge => 'লিখনি প্ৰৱেশাধিকাৰ';

  @override
  String get oauthScopeListingsWrite => 'লিষ্টিং খচৰা আৰু সম্পাদনা';

  @override
  String get oauthScopeOffersWrite => 'অফাৰ প্ৰস্তুত কৰক';

  @override
  String get oauthScopeAlertsWrite => 'এলাৰ্ট পৰিচালনা কৰক';

  @override
  String get videoTitle => 'চুটি ভিডিঅ\'';

  @override
  String get videoAddButton => 'চুটি ভিডিঅ\' যোগ কৰক';

  @override
  String get videoRecordButton => 'ভিডিঅ\' ৰেকৰ্ড কৰক';

  @override
  String get videoPickButton => 'গেলেৰীৰ পৰা বাছনি কৰক';

  @override
  String videoDurationLimitHint(int seconds) {
    return 'সৰ্বাধিক $seconds ছেকেণ্ডৰ চুটি ভিডিঅ\'';
  }

  @override
  String get videoUploading => 'ভিডিঅ\' আপল\'ড হৈ আছে...';

  @override
  String get videoProcessing => 'ভিডিঅ\' প্ৰক্ৰিয়াকৰণ হৈ আছে...';

  @override
  String get videoReady => 'ভিডিঅ\' সাজু';

  @override
  String get videoRemoveButton => 'ভিডিঅ\' আঁতৰাওক';

  @override
  String get videoPlaySemantic => 'ভিডিঅ\' চলাওক';

  @override
  String get videoPauseSemantic => 'ভিডিঅ\' বিৰাম দিয়ক';

  @override
  String get videoMuteSemantic => 'ভিডিঅ\' মিউট কৰক';

  @override
  String get videoUnmuteSemantic => 'ভিডিঅ\' আনমিউট কৰক';

  @override
  String videoErrorTooLong(int seconds) {
    return 'ভিডিঅ\'টো $seconds ছেকেণ্ড বা তাতকৈ কম হ\'ব লাগিব।';
  }

  @override
  String get videoErrorUploadFailed =>
      'ভিডিঅ\' আপল\'ড ব্যৰ্থ হ\'ল। অনুগ্ৰহ কৰি পুনৰ চেষ্টা কৰক।';

  @override
  String get languagePickerTitle => 'ভাষা বাছনি কৰক';

  @override
  String get languageSearchHint => 'ভাষা বিচাৰক';

  @override
  String get languageBetaBadge => 'বিটা';

  @override
  String get languageListingNote =>
      'লিষ্টিংবোৰ ইংৰাজীত লিখা হয়। শ্ৰেণী আৰু লেবেল আপোনাৰ ভাষাত দেখা যায়।';

  @override
  String get languageComingSoonHeader => 'শীঘ্ৰেই আহি আছে';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language শীঘ্ৰেই আহি আছে — বৰ্তমান $fallback দেখুওৱা হৈছে।';
  }

  @override
  String get agentActionsAppBarTitle => 'এজেণ্ট কাৰ্য ইনবক্স';

  @override
  String get agentActionsAll => 'সকলো';

  @override
  String get agentActionsPending => 'বিচাৰাধীন';

  @override
  String get agentActionsApproved => 'অনুমোদিত';

  @override
  String get agentActionsRejected => 'প্ৰত্যাখ্যাত';

  @override
  String get agentActionsExpired => 'ম্যাদ উকলিল';

  @override
  String get agentActionsEmptyState =>
      'বৰ্তমান অনুমোদনৰ বাবে কোনো এজেণ্ট কাৰ্য বাকী নাই।';

  @override
  String get agentActionsApprove => 'অনুমোদন কৰক';

  @override
  String get agentActionsEditAndApprove => 'সম্পাদনা আৰু অনুমোদন';

  @override
  String get agentActionsReject => 'প্ৰত্যাখ্যান কৰক';

  @override
  String get agentActionsCancel => 'বাতিল কৰক';

  @override
  String get agentActionsRefresh => 'সতেজ কৰক';

  @override
  String get agentActionsDismiss => 'বাদ দিয়ক';

  @override
  String get agentActionsStaleBannerTitle =>
      'কাৰ্যৰ স্থিতি সলনি হৈছে (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'অনুমোদনৰ আগতে পৰ্যালোচনা আৰু সম্পাদনা কৰক';

  @override
  String get agentActionsProposedChanges => 'প্ৰস্তাৱিত পৰিৱৰ্তনসমূহ';

  @override
  String get agentActionsInvalidAmount => 'এটা বৈধ ধনাত্মক INR পৰিমাণ লিখক';

  @override
  String get agentActionsBefore => 'আগতে';

  @override
  String get agentActionsAfter => 'পিছত';

  @override
  String agentActionsPendingBadge(int count) {
    return '$count বিচাৰাধীন';
  }

  @override
  String get agentActionsCountdownExpired => 'ম্যাদ উকলিল';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hoursঘ $minutesমি বাকী';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutesমি $secondsছে বাকী';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$secondsছে বাকী';
  }

  @override
  String get aiConnectAppBarTitle => 'আপোনাৰ AI সংযোগ কৰক (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT বা Cursor-ৰ ভিতৰত Sell-Ox ব্যৱহাৰ কৰক';

  @override
  String get aiConnectHeroSubhead =>
      'টেকন\'পাৰ্কৰ ওচৰৰ প্লটৰ বিষয়ে আপোনাৰ AI-ক সোধক, বাইক তুলনা কৰক, বা ৰিয়েল টাইমত ন্যায্য মূল্য পৰীক্ষা কৰক।';

  @override
  String get aiConnectTryAskingTitle => 'আপোনাৰ AI-ক সুধি চাওক';

  @override
  String get aiConnectCopiedToast => 'ক্লিপব\'ৰ্ডত কপি কৰা হ\'ল';

  @override
  String get aiConnectServerOnline => 'চাৰ্ভাৰ অনলাইন';

  @override
  String get aiConnectServerOffline => 'চাৰ্ভাৰ অফলাইন';

  @override
  String get aiConnectCopyUrl => 'URL কপি কৰক';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'আজি $used / $limit কল ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'প্ৰতিদিনে পুৱা 05:30 IST-ত ৰিছেট হয়';

  @override
  String get aiConnectShowOnceTitle =>
      'এই টোকেনটো এতিয়াই কপি কৰক — ইয়াক পুনৰ দেখুওৱা নহ\'ব';

  @override
  String get aiConnectShowOnceBody =>
      'আপোনাৰ সুৰক্ষাৰ বাবে, Sell-Ox-এ কেৱল একমুখী SHA-256 হেছ সংৰক্ষণ কৰে।';

  @override
  String get aiConnectCopyToken => 'টোকেন কপি কৰক';

  @override
  String get aiConnectDismiss => 'বন্ধ কৰক';

  @override
  String get aiConnectConfigSnippetsTitle => '1-টেপ ক্লায়েণ্ট কনফিগ স্নিপেট';

  @override
  String get aiConnectCopyConfig => 'কনফিগ কপি কৰক';

  @override
  String get aiConnectPatSectionTitle => 'পাৰ্চনেল এক্সেছ টোকেন (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT তৈয়াৰ কৰক';

  @override
  String get aiConnectNoTokensYet =>
      'এতিয়াও কোনো টোকেন নাই। আপোনাৰ AI ক্লায়েণ্ট সংযোগ কৰিবলৈ এটা কেৱল-পঢ়িব-পৰা PAT তৈয়াৰ কৰক।';

  @override
  String get aiConnectRevoke => 'বাতিল কৰক';

  @override
  String get aiConnectRevokeAllTitle => 'সকলো AI এক্সেছ বাতিল কৰক';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'প্ৰতিটো AI ক্লায়েণ্টত থকা সকলো সক্ৰিয় PAT টোকেন তৎক্ষণাৎ অকাৰ্যকৰী কৰক।';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'সকলো AI টোকেন বাতিল কৰিব নেকি?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'সংযুক্ত প্ৰতিটো AI ক্লায়েণ্টে তৎক্ষণাৎ এক্সেছ হেৰুৱাব (401 UNAUTHORIZED)।';

  @override
  String get aiConnectCancel => 'বাতিল';

  @override
  String get aiConnectConfirm => 'নিশ্চিত কৰক';

  @override
  String get aiConnectAuditTitle => 'MCP অডিট লগ';

  @override
  String get aiConnectAuditEmpty =>
      'এতিয়াও কোনো AI টুলৰ কাৰ্যকলাপ নাই — ওপৰৰ এটা কনফিগ কপি কৰক আৰু আপোনাৰ AI-ক Sell-Ox-ৰ বিষয়ে সোধক!';

  @override
  String get aiConnectLoadMore => 'আৰু চাওক';

  @override
  String get aiConnectCreatePatTitle => 'পাৰ্চনেল এক্সেছ টোকেন তৈয়াৰ কৰক';

  @override
  String get aiConnectTokenLabel => 'টোকেন লেবেল';

  @override
  String get aiConnectTokenLabelHint => 'যেনে: Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'স্কোপসমূহ (পৰ্যায় 1 কেৱল-পঢ়িব-পৰা)';

  @override
  String get aiConnectPhase2Badge => 'পৰ্যায় 2';

  @override
  String get aiConnectExpiryLabel => 'ম্যাদ উকলাৰ সময়';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days দিন';
  }

  @override
  String get aiConnectAllTools => 'সকলো';

  @override
  String get aiConnectNeverUsed => 'কেতিয়াও ব্যৱহাৰ কৰা হোৱা নাই';

  @override
  String get aiConnectRefresh => 'ৰিফ্ৰেছ কৰক';

  @override
  String get aiConnectConnectedOauthTitle => 'সংযুক্ত OAuth 2.1 ক্লায়েণ্টসমূহ';

  @override
  String get aiConnectScopeListingsReadLabel => 'লিষ্টিং পঢ়ক';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'ৰাজহুৱা লিষ্টিংসমূহ সন্ধান, ব্ৰাউজ, তুলনা আৰু পৰীক্ষা কৰক।';

  @override
  String get aiConnectScopeMarketReadLabel => 'বজাৰৰ পৰিসংখ্যা পঢ়ক';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'ন্যায্য-মূল্যৰ পৰিসৰ, অঞ্চলৰ মধ্যম মূল্য, আৰু মূল্যৰ ধাৰা।';

  @override
  String get aiConnectScopeAccountReadLabel => 'মোৰ একাউণ্ট পঢ়ক';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'আপোনাৰ নিজৰ সংৰক্ষিত বস্তু, এলাৰ্ট, আৰু লিষ্টিঙৰ সাৰাংশ চাওক।';

  @override
  String get aiConnectScopeListingsWriteLabel => 'লিষ্টিং লিখক';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'লিষ্টিং খচৰা, আপডেট, প্ৰকাশ, বা বিক্ৰী হোৱা বুলি চিহ্নিত কৰক (HITL অনুমোদন)।';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'এলাৰ্ট পৰিচালনা কৰক';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'সংৰক্ষিত সন্ধান আৰু ৱাচলিষ্টৰ বস্তু তৈয়াৰ বা বিৰতি দিয়ক।';

  @override
  String get aiConnectScopeOffersWriteLabel => 'অফাৰ পঠিয়াওক';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'আপোনাৰ স্পষ্ট অনুমোদনৰ পিছত অফাৰ প্ৰস্তাৱ কৰক।';

  @override
  String get aiConnectStarterPlotsTitle => 'শ্ৰেষ্ঠ-মূল্যৰ প্লট';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam-ৰ 5 km-ৰ ভিতৰত ₹60 লাখৰ তলত শ্ৰেষ্ঠ-মূল্যৰ আৱাসিক প্লট বিচাৰক আৰু প্ৰতি cent মূল্য তুলনা কৰক।';

  @override
  String get aiConnectStarterScooterTitle => 'স্কুটাৰৰ মূল্য পৰীক্ষা';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram-ত ₹55,000-ৰ তলত Honda Activa লিষ্টিং তুলনা কৰক আৰু যিকোনো ভাল ডিল চিহ্নিত কৰক।';

  @override
  String get aiConnectStarterLaptopTitle => 'ওচৰৰ লেপটপ ডিল';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom বা Kowdiar-ৰ ওচৰত ₹45,000-ৰ তলত 16 GB RAM থকা সত্যাপিত লেপটপৰ তালিকা দিয়ক।';

  @override
  String get aiConnectOauthEmpty =>
      'এতিয়াও কোনো সংযুক্ত OAuth 2.1 ক্লায়েণ্ট নাই।';

  @override
  String get aiConnectOauthDisconnect => 'বিচ্ছিন্ন কৰক';

  @override
  String get aiConnectOauthWriteNotice =>
      'লিখাৰ স্কোপসমূহৰ বাবে আপোনাৰ স্পষ্ট HITL অনুমোদন প্ৰয়োজন।';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'সদায় সোধক (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'প্ৰতিটো ৰাইট টুল কলে আপোনাৰ পৰ্যালোচনাৰ বাবে এটা অমীমাংসিত HITL প্ৰস্তাৱ তৈয়াৰ কৰে।';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'কম-বিপদজনক কাম অনুমোদন কৰক (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING আৰু ASK_QUESTION স্বয়ংক্ৰিয়ভাৱে অনুমোদন কৰে; উচ্চ-প্ৰভাৱৰ লিখাৰ বাবে এতিয়াও অনুমোদন প্ৰয়োজন।';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'কেতিয়াও লিখাৰ অনুমতি নিদিব (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'এই MCP ক্লায়েণ্টৰ পৰা সকলো লিখাৰ/পৰিৱৰ্তনৰ টুল কল বন্ধ কৰে (কেৱল-পঢ়িব-পৰা এক্সেছ)।';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName-ৰ বাবে MCP অনুমোদন নীতি';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP অনুমোদন নীতি';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'সতৰ্কবাণী (NEVER_ALLOW): $clientName-ৰ পৰা সকলো লিখাৰ আৰু পৰিৱৰ্তনৰ টুল কল HITL প্ৰস্তাৱ শাৰীত নৰখাকৈয়ে তৎক্ষণাৎ নাকচ কৰা হ\'ব।';
  }

  @override
  String get alertsTitle => 'সংৰক্ষিত সন্ধান আৰু সতৰ্কবাৰ্তা';

  @override
  String get alertsSettingsTooltip => 'সতৰ্কবাৰ্তাৰ পছন্দসমূহ';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit টা সতৰ্কবাৰ্তাৰ ভিতৰত $used টা ব্যৱহৃত';
  }

  @override
  String get alertsQuotaReached =>
      'সতৰ্কবাৰ্তাৰ সীমা শেষ হৈছে — অব্যৱহৃত সন্ধান মচক বা আপগ্ৰেড কৰক';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius km ব্যাসাৰ্ধ';
  }

  @override
  String get alertsPolygonBadge => 'অংকিত অঞ্চল';

  @override
  String alertsNewMatches(int count) {
    return '$count টা নতুন';
  }

  @override
  String get alertsPausedLabel => 'বিৰত';

  @override
  String get alertsFrequencyInstant => 'তাৎক্ষণিক';

  @override
  String get alertsFrequencyDaily => 'দৈনিক';

  @override
  String get alertsFrequencyWeekly => 'সাপ্তাহিক';

  @override
  String get alertsFrequencyOff => 'বন্ধ';

  @override
  String get alertsFrequencyUnknown => 'অজ্ঞাত';

  @override
  String get alertsFrequencyInstantDesc => 'মিল পোৱাৰ লগে লগে অৱগত কৰক।';

  @override
  String get alertsFrequencyDailyDesc => 'প্ৰতিদিনে এটা সাৰাংশ বাৰ্তা।';

  @override
  String get alertsFrequencyWeeklyDesc => 'প্ৰতিসপ্তাহে এটা সাৰাংশ বাৰ্তা।';

  @override
  String get alertsFrequencyOffDesc => 'বিৰত — কোনো জাননী পঠিওৱা নহয়।';

  @override
  String get alertsViewMatches => 'মিলসমূহ চাওক';

  @override
  String get alertsShowOnMap => 'মানচিত্ৰ';

  @override
  String get alertsRename => 'নাম সলনি কৰক';

  @override
  String get alertsRenameTitle => 'সতৰ্কবাৰ্তাৰ নাম সলনি কৰক';

  @override
  String get alertsNameFieldLabel => 'সতৰ্কবাৰ্তাৰ নাম';

  @override
  String get alertsDelete => 'মচক';

  @override
  String get alertsDeleteTitle => 'সংৰক্ষিত সন্ধান মচিব নেকি?';

  @override
  String get alertsDeleteMessage =>
      'আপুনি এই সন্ধানৰ বাবে সতৰ্কবাৰ্তা পোৱা বন্ধ কৰিব।';

  @override
  String get alertsSave => 'সংৰক্ষণ কৰক';

  @override
  String get alertsCancel => 'বাতিল কৰক';

  @override
  String get alertsEmptyTitle => 'কোনো সংৰক্ষিত সন্ধান সতৰ্কবাৰ্তা নাই';

  @override
  String get alertsEmptySubtitle =>
      'তাৎক্ষণিক সতৰ্কবাৰ্তা পাবলৈ অন্বেষণ বা ব্ৰাউজত ফিল্টাৰ কৰি \"সন্ধান সংৰক্ষণ কৰক\" টেপ কৰক।';

  @override
  String get alertsExploreMap => 'মানচিত্ৰ অন্বেষণ কৰক';

  @override
  String get alertsLoadError => 'সংৰক্ষিত সন্ধানসমূহ লোড কৰিব পৰা নগ\'ল';

  @override
  String get alertsUpdateError => 'সতৰ্কবাৰ্তা আপডেট কৰিব পৰা নগ\'ল';

  @override
  String get alertsRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'বহুভুজ অঞ্চলৰ পূৰ্বদৃশ্য ($count টা শীৰ্ষবিন্দু)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'অঞ্চলৰ পূৰ্বদৃশ্য';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI সহায়ক';

  @override
  String get assistantComposerHint =>
      'বিজ্ঞাপন, ন্যায্য মূল্য বা প্ৰস্তাৱৰ বিষয়ে সোধক...';

  @override
  String get assistantSend => 'পঠিয়াওক';

  @override
  String get assistantStop => 'বন্ধ কৰক';

  @override
  String get assistantAskAiTitle => 'AI ক সোধক';

  @override
  String get assistantAskAiSubtitle =>
      'আপোনাৰ সক্ৰিয় মোড, অৱস্থান আৰু ভাষা সম্পৰ্কে সচেতন।';

  @override
  String get assistantListingContextPrefix => 'বিজ্ঞাপন:';

  @override
  String get assistantClearScope => 'মচি পেলাওক';

  @override
  String get assistantApprovalRequired => 'অনুমোদনৰ প্ৰয়োজন';

  @override
  String get assistantApprove => 'অনুমোদন কৰক';

  @override
  String get assistantReject => 'প্ৰত্যাখ্যান কৰক';

  @override
  String get assistantApproved => 'অনুমোদিত';

  @override
  String get assistantRejected => 'প্ৰত্যাখ্যাত';

  @override
  String get assistantToolRunning => 'চলি আছে...';

  @override
  String get assistantToolDone => 'সম্পূৰ্ণ';

  @override
  String get assistantToolFailed => 'বিফল';

  @override
  String get assistantViewListing => 'চাওক';

  @override
  String get assistantRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String get assistantStreaming => 'ভাবি থকা হৈছে...';

  @override
  String get assistantSendOfferLabel => 'প্ৰস্তাৱ পঠিয়াওক';

  @override
  String get assistantAskSellerLabel => 'বিক্ৰেতাক প্ৰশ্ন সোধক';

  @override
  String get assistantDefaultFairDealsLabel => 'ওচৰৰ ভাল ডিল';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'বৰ্তমান মোৰ ওচৰৰ ভাল ডিল থকা বিজ্ঞাপনসমূহ দেখুৱাওক।';

  @override
  String get assistantDefaultCompareLabel => 'শীৰ্ষ বিকল্প তুলনা কৰক';

  @override
  String get assistantDefaultComparePrompt =>
      'মূল্য আৰু মান অনুসৰি এই মোডৰ শীৰ্ষ 3 টা বিজ্ঞাপন তুলনা কৰক।';

  @override
  String get assistantDefaultDraftOfferLabel => 'প্ৰস্তাৱ প্ৰস্তুত কৰক';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'মোৰ পচন্দৰ এটা বিজ্ঞাপনৰ বাবে ন্যায্য প্ৰস্তাৱ প্ৰস্তুত কৰাত সহায় কৰক।';

  @override
  String get browseFilters => 'ফিল্টাৰ';

  @override
  String get browseSort => 'সজাওক';

  @override
  String get browseMapView => 'মানচিত্ৰ';

  @override
  String get browseResetAll => 'সকলো ৰিছেট কৰক';

  @override
  String get browseAllCategories => 'সকলো';

  @override
  String get browseGridTooltip => 'গ্ৰীড দৃশ্য';

  @override
  String get browseListTooltip => 'তালিকা দৃশ্য';

  @override
  String get browseEmptyTitle => 'এই ফিল্টাৰসমূহৰ বাবে কোনো মিল নাই';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'বৰ্তমান $radiusKm km ৰ ভিতৰত কোনো বিজ্ঞাপন পোৱা নগ\'ল।';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'বৰ্তমান $areaLabel ত কোনো বিজ্ঞাপন পোৱা নগ\'ল।';
  }

  @override
  String get browseAllIndiaLabel => 'সমগ্ৰ ভাৰত';

  @override
  String get browseWidenRadius => 'অঞ্চল বহল কৰক';

  @override
  String get browseClearFilters => 'ফিল্টাৰ মচক';

  @override
  String get browseRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String get browseRetryLoadMore => 'অধিক লোড কৰিবলৈ পুনৰ চেষ্টা কৰক';

  @override
  String get browseEndOfFeed => 'আপুনি সকলো মিলা বিজ্ঞাপন চাই শেষ কৰিলে';

  @override
  String get browseOfflineBanner => 'অফলাইন — কেচ কৰা বিজ্ঞাপন দেখুওৱা হৈছে';

  @override
  String get browseErrorLoading => 'বৰ্তমান বিজ্ঞাপনসমূহ লোড কৰিব পৰা নগ\'ল';

  @override
  String get browseSelectCategoryHint =>
      'ডাইনামিক স্কিমা ফিল্টাৰৰ বাবে এটা উপ-শ্ৰেণী বাছক';

  @override
  String browseResultsCount(int count) {
    return '$count টা ফলাফল';
  }

  @override
  String get browseSortNewest => 'নতুন';

  @override
  String get browseSortNearest => 'নিকটতম';

  @override
  String get browseSortPriceAsc => 'মূল্য: কমৰ পৰা বেছিকৈ';

  @override
  String get browseSortPriceDesc => 'মূল্য: বেছিৰ পৰা কমকৈ';

  @override
  String get browseSortRelevance => 'প্ৰাসংগিকতা';

  @override
  String get browseSortBestValue => 'সৰ্বোত্তম মূল্য';

  @override
  String get browseSortMostSaved => 'সৰ্বাধিক সংৰক্ষিত';

  @override
  String get browseSortSubtitleBestValue =>
      'ন্যায্য মূল্য, দূৰত্ব আৰু বিশ্বাসযোগ্যতাৰ ভাৰসাম্য';

  @override
  String get browseSortSubtitleNewest =>
      'সকলোতকৈ শেহতীয়াকৈ প\'ষ্ট কৰা বিজ্ঞাপন প্ৰথমে';

  @override
  String get browseSortSubtitleNearest => 'সকলোতকৈ ওচৰৰ বিজ্ঞাপন প্ৰথমে';

  @override
  String get browseSortSubtitlePriceAsc => 'সকলোতকৈ কম মূল্য প্ৰথমে';

  @override
  String get browseSortSubtitlePriceDesc => 'সকলোতকৈ বেছি মূল্য প্ৰথমে';

  @override
  String get browseSortSubtitleRelevance => 'সৰ্বোত্তম কীৱৰ্ড মিল প্ৰথমে';

  @override
  String get browseSortSubtitleMostSaved => 'ক্ৰেতাসকলে সৰ্বাধিক সংৰক্ষণ কৰা';

  @override
  String get browseRailRecentlyViewed => 'শেহতীয়াকৈ চোৱা';

  @override
  String get browseRailBecauseYouSaved => 'আপুনি সংৰক্ষণ কৰাৰ বাবে';

  @override
  String get browseReset => 'ৰিছেট';

  @override
  String get browseDistanceAndArea => 'দূৰত্ব আৰু অঞ্চল';

  @override
  String get browseOffAnyArea => 'বন্ধ (যিকোনো অঞ্চল)';

  @override
  String get browseListingType => 'বিজ্ঞাপনৰ ধৰণ';

  @override
  String get browseListingTypeSale => 'বিক্ৰী';

  @override
  String get browseListingTypeRent => 'ভাৰা';

  @override
  String get browseListingTypeFree => 'বিনামূলীয়া';

  @override
  String get browseCondition => 'অৱস্থা';

  @override
  String get browseByCategory => 'শ্ৰেণী অনুসৰি চাওক';

  @override
  String get browsePickSubCategoryHint =>
      'অধিক নিৰ্দিষ্ট ফিল্টাৰৰ বাবে এটা উপ-শ্ৰেণী বাছক';

  @override
  String get browseApplyFilters => 'ফিল্টাৰ প্ৰয়োগ কৰক';

  @override
  String get browseDistance => 'দূৰত্ব';

  @override
  String compareTitleWithCount(int count) {
    return 'তুলনা ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'মাপকাঠী';

  @override
  String get compareDiffOnlyLabel => 'কেৱল পাৰ্থক্যসমূহ হাইলাইট কৰক';

  @override
  String get compareCrossModeWarning =>
      'বেলেগ বেলেগ মোডৰ সামগ্ৰী তুলনা কৰা হৈছে — উমৈহতীয়া মূল্য, দূৰত্ব আৰু বিশ্বাসযোগ্যতাৰ মাপকাঠী দেখুওৱা হৈছে।';

  @override
  String get compareMaxFourToast =>
      'এবাৰত সৰ্বাধিক 4 টা সামগ্ৰী তুলনা কৰিব পাৰি';

  @override
  String get compareCrossModeToast => 'বেলেগ মোডৰ সামগ্ৰী যোগ কৰা হৈছে';

  @override
  String get compareCopyAiPrompt => 'AI প্ৰম্প্ট কপি কৰক';

  @override
  String get comparePromptCopied =>
      'Claude / ChatGPT ৰ বাবে প্ৰম্প্ট কপি কৰা হৈছে';

  @override
  String get compareClearTray => 'মচি পেলাওক';

  @override
  String get compareEmptyTitle =>
      'একেলগে তুলনা কৰিবলৈ 2 ৰ পৰা 4 টা বিজ্ঞাপন বাছনি কৰক';

  @override
  String get compareEmptySubtitle =>
      'ইয়াত যোগ কৰিবলৈ যিকোনো বিজ্ঞাপনৰ তুলনা আইকনত টেপ কৰক।';

  @override
  String get compareBrowseListings => 'বিজ্ঞাপন চাওক';

  @override
  String get compareRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String get compareLoadError => 'তুলনা তালিকা লোড কৰিব পৰা নগ’ল';

  @override
  String get compareRowPrice => 'মূল্য';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / km';

  @override
  String get compareRowDistance => 'দূৰত্ব';

  @override
  String get compareRowCondition => 'অৱস্থা';

  @override
  String get compareRowLocality => 'অঞ্চল';

  @override
  String get compareRowSeller => 'বিক্ৰেতা';

  @override
  String get compareRowVerdict => 'ন্যায্য মূল্য';

  @override
  String get compareBestBadge => 'শ্ৰেষ্ঠ';

  @override
  String get compareSoldBadge => 'বিক্ৰী হৈছে';

  @override
  String get dealsTitle => 'ডিলসমূহ';

  @override
  String get dealsRoleAll => 'সকলো';

  @override
  String get dealsRoleBuying => 'ক্ৰয়';

  @override
  String get dealsRoleSelling => 'বিক্ৰী';

  @override
  String get dealsStatusOpen => 'খোলা';

  @override
  String get dealsStatusArchived => 'আৰ্কাইভ কৰা';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'ফিল্টাৰ: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$countটা বাকী থকা AI অনুমোদন',
      one: '1টা বাকী থকা AI অনুমোদন',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'পৰ্যালোচনা';

  @override
  String get dealsEmptyAllTitle => 'এতিয়ালৈকে কোনো কথোপকথন নাই';

  @override
  String get dealsEmptyAllSubtitle =>
      'ক্ৰয় বা বিক্ৰী কৰিবলৈ ওচৰৰ যিকোনো বিজ্ঞাপনৰ পৰা চাট আৰম্ভ কৰক।';

  @override
  String get dealsEmptyBuying => 'এতিয়ালৈকে কোনো ক্ৰয়ৰ চাট নাই';

  @override
  String get dealsEmptySelling => 'এতিয়ালৈকে কোনো বিক্ৰীৰ চাট নাই';

  @override
  String get dealsEmptyArchived => 'কোনো আৰ্কাইভ কৰা চাট নাই';

  @override
  String get dealsExploreNearby => 'ওচৰৰবোৰ চাওক';

  @override
  String get dealsArchivedToast => 'কথোপকথন আৰ্কাইভ কৰা হ\'ল';

  @override
  String get dealsUndo => 'পূৰ্বৱৎ কৰক';

  @override
  String get dealsArchive => 'চাট আৰ্কাইভ কৰক';

  @override
  String get dealsBlockUser => 'ব্যৱহাৰকাৰীক ব্লক কৰক';

  @override
  String get dealsReport => 'ৰিপ\'ৰ্ট কৰক';

  @override
  String get dealsMarkSold => 'বিক্ৰী হ\'ল বুলি চিহ্নিত কৰক';

  @override
  String get dealsBlockedBanner =>
      'আপুনি এই কথোপকথনত আৰু বাৰ্তা পঠিয়াব নোৱাৰে।';

  @override
  String get dealsBlockConfirmTitle => 'এই ব্যৱহাৰকাৰীক ব্লক কৰিব নেকি?';

  @override
  String get dealsReportSubmitted => 'ৰিপ\'ৰ্ট দাখিল কৰা হ\'ল। ধন্যবাদ।';

  @override
  String get dealsCancel => 'বাতিল কৰক';

  @override
  String get dealsConfirm => 'নিশ্চিত কৰক';

  @override
  String get dealsSubmit => 'দাখিল কৰক';

  @override
  String get dealsRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String get dealsTapToRetry => 'পুনৰ চেষ্টা কৰিবলৈ টেপ কৰক';

  @override
  String get dealsTypeMessageHint => 'বাৰ্তা লিখক...';

  @override
  String get dealsTypingLabel => 'লিখি আছে...';

  @override
  String get dealsPhotoLabel => 'ফটো';

  @override
  String get dealsStartSafelyPrompt =>
      'Sell-Ox-ত সুৰক্ষিতভাৱে কথোপকথন আৰম্ভ কৰক';

  @override
  String get dealsScamWarningDefault =>
      'সুৰক্ষা সতৰ্কবাণী: কেতিয়াও অগ্ৰিম ধন নিদিব বা OTP/পেমেণ্ট QR শ্বেয়াৰ নকৰিব।';

  @override
  String get dealsLoadError => 'কথোপকথনসমূহ লোড কৰিব পৰা নগ\'ল';

  @override
  String get dealsReconnecting => 'লাইভ চাট পুনৰ সংযোগ হৈ আছে...';

  @override
  String get dealsQuickReplySeller1 => 'হয়, এতিয়াও উপলব্ধ আছে!';

  @override
  String get dealsQuickReplySeller2 => 'আপুনি কেতিয়া পৰিদৰ্শন কৰিব বিচাৰে?';

  @override
  String get dealsQuickReplySeller3 => 'অলপ দাম-দৰ কৰিব পাৰি';

  @override
  String get dealsQuickReplySeller4 => 'ওচৰৰ ৰাজহুৱা স্থানত লগ কৰিব পাৰি';

  @override
  String get dealsQuickReplyBuyer1 => 'এইটো এতিয়াও উপলব্ধ নেকি?';

  @override
  String get dealsQuickReplyBuyer2 => 'আপোনাৰ সৰ্বোত্তম দাম কিমান?';

  @override
  String get dealsQuickReplyBuyer3 => 'আমি আজি লগ কৰিব পাৰোঁনে?';

  @override
  String get dealsQuickReplyBuyer4 => 'আপুনি আৰু ফটো শ্বেয়াৰ কৰিব পাৰিবনে?';

  @override
  String get dealsAiApprovals => 'AI অনুমোদন';

  @override
  String get dealsFocusAddedToast => 'মুখ্য মনোযোগৰ ডিললৈ স্থানান্তৰ কৰা হ\'ল';

  @override
  String get dealsFocusRemovedToast => 'মুখ্য মনোযোগৰ ডিলৰ পৰা আঁতৰোৱা হ\'ল';

  @override
  String get dealsOutOfFocusAddedToast =>
      'মনোযোগৰ বাহিৰৰ ডিললৈ স্থানান্তৰ কৰা হ\'ল';

  @override
  String get dealsOutOfFocusRemovedToast =>
      'সকলো কথোপকথনলৈ পুনৰুদ্ধাৰ কৰা হ\'ল';

  @override
  String get dealsAllConversations => 'সকলো কথোপকথন';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'মুখ্য মনোযোগৰ ডিল ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'মুখ্য মনোযোগৰ ডিল · ইয়াত পিন কৰিবলৈ যিকোনো চাটত ☆ টেপ কৰক';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'মনোযোগৰ বাহিৰৰ ডিল ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'মাস্কড ৰিলে কল ব্ৰিজ সাজু ($scheme: relay)';
  }

  @override
  String get dealsOfferAmountLabel => 'প্ৰস্তাৱৰ পৰিমাণ (INR)';

  @override
  String get dealsOfferNoteLabel => 'বিনিময় বা পিকআপ টোকা (ঐচ্ছিক)';

  @override
  String get dealsNoSafeMeetSpots =>
      'এই স্থানৰ বাবে এতিয়ালৈকে সুৰক্ষিত সাক্ষাতৰ স্থান বিচাৰি পোৱা নগ\'ল।';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI-ৰ সহায়ত আপোনাৰ ওচৰৰ সুৰক্ষিত সাক্ষাতৰ স্থান বিচাৰি থকা হৈছে...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'বিজ্ঞাপনৰ এলেকাৰ ওচৰত পৰামৰ্শ দিয়া হৈছে: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'আপোনাৰ ওচৰত পৰামৰ্শ দিয়া হৈছে: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'সাক্ষাতৰ টোকা (ঐচ্ছিক)';

  @override
  String get dealsProposeSafeMeetVisit =>
      'SafeMeetSpot সাক্ষাতৰ প্ৰস্তাৱ দিয়ক';

  @override
  String get dealsIdVerified => 'পৰিচয় সত্যাপিত';

  @override
  String get dealsVerifiedDealer => 'সত্যাপিত ডিলাৰ';

  @override
  String get dealsPhoneVerified => 'ফোন সত্যাপিত';

  @override
  String get dealsMakeOffer => 'প্ৰস্তাৱ দিয়ক';

  @override
  String get dealsScheduleVisit => 'সাক্ষাৎ নিৰ্ধাৰণ কৰক';

  @override
  String get dealsStageToggle => 'ডিলৰ পৰ্যায়';

  @override
  String get dealsIcsCopied =>
      'কেলেণ্ডাৰ আমন্ত্ৰণ (.ics) ক্লিপবৰ্ডত কপি কৰা হ\'ল';

  @override
  String get dealsSafetySummaryCopied =>
      'শ্বেয়াৰ কৰিবলৈ সুৰক্ষা যাত্ৰাৰ সাৰাংশ কপি কৰা হ\'ল';

  @override
  String get dealsOfferAccepted => 'গৃহীত';

  @override
  String get dealsOfferDeclined => 'প্ৰত্যাখ্যাত';

  @override
  String get dealsOfferWithdrawn => 'প্ৰত্যাহাৰ কৰা হ\'ল';

  @override
  String get dealsOfferExpired => 'ম্যাদ উকলিছে';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hours ঘণ্টা $minutes মিনিটত ম্যাদ উকলিব';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutes মিনিটত ম্যাদ উকলিব';
  }

  @override
  String get dealsScamBannerTitle => 'সুৰক্ষিত থাকক — কেতিয়াও অগ্ৰিম ধন নিদিব';

  @override
  String get dealsScamBannerBody =>
      'কেতিয়াও UPI অগ্ৰিম নপঠিয়াব, ধন পাবলৈ পেমেণ্ট QR স্কেন নকৰিব বা OTP শ্বেয়াৰ নকৰিব।';

  @override
  String get dealsSpotPoliceAid => 'আৰক্ষী সাহায্য চকী';

  @override
  String get dealsSpotMetro => 'মেট্ৰ\' ষ্টেচন';

  @override
  String get dealsSpotMall => 'শ্বপিং মল';

  @override
  String get dealsSpotTechparkGate => 'টেকপাৰ্ক গেট';

  @override
  String get dealsSpotFuelStation => 'ইন্ধন কেন্দ্ৰ';

  @override
  String get dealsSpotPublicLandmark => 'ৰাজহুৱা স্মাৰক';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters মি';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km কিমি';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox সুৰক্ষা যাত্ৰাৰ সাৰাংশ\n• সামগ্ৰী: $listingTitle\n• সাক্ষাৎকাৰী: $counterpartyName\n• সময়: $formattedIst\n• স্থান: $location$spotTag\n• অৱস্থা: $status\nসুৰক্ষা সোঁৱৰণী: ৰাজহুৱা/CCTV এলেকাত লগ কৰক। কেতিয়াও UPI অগ্ৰিম নিদিব বা OTP শ্বেয়াৰ নকৰিব।';
  }

  @override
  String get dealsTimelineInquiry => 'অনুসন্ধান';

  @override
  String get dealsTimelineNegotiating => 'দাম-দৰ চলি আছে';

  @override
  String get dealsTimelineVisitScheduled => 'সাক্ষাৎ নিৰ্ধাৰিত';

  @override
  String get dealsTimelineAgreed => 'সম্মত';

  @override
  String get dealsTimelineCompleted => 'সম্পূৰ্ণ';

  @override
  String get dealsChatOnly => 'কেৱল চাট';

  @override
  String get dealsMaskedCall => 'মাস্কড কল';

  @override
  String get dealsCallsDisabledSemantics => 'কল নিষ্ক্ৰিয় — কেৱল চাট মোড';

  @override
  String get dealsMaskedCallSemantics => 'গোপনীয়তা-সুৰক্ষিত মাস্কড কল কৰক';

  @override
  String get dealsSafetyWarningLabel => 'সুৰক্ষা সতৰ্কবাণী';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'ডিলৰ অগ্ৰগতিৰ পৰ্যায়: $stage';
  }

  @override
  String get dealsTimelineTitle => 'ডিলৰ সময়ৰেখা';

  @override
  String get dealsCancelled => 'বাতিল কৰা হ\'ল';

  @override
  String get dealsOfferDraft => 'খচৰা প্ৰস্তাৱ';

  @override
  String get dealsOfferYours => 'আপোনাৰ প্ৰস্তাৱ';

  @override
  String get dealsOfferReceived => 'প্ৰাপ্ত প্ৰস্তাৱ';

  @override
  String get dealsOfferSend => 'প্ৰস্তাৱ পঠিয়াওক';

  @override
  String get dealsOfferAccept => 'গ্ৰহণ কৰক';

  @override
  String get dealsOfferCounter => 'প্ৰতি-প্ৰস্তাৱ';

  @override
  String get dealsOfferDecline => 'প্ৰত্যাখ্যান';

  @override
  String get dealsOfferWithdraw => 'প্ৰত্যাহাৰ';

  @override
  String get dealsVisitConfirmed => 'নিশ্চিত';

  @override
  String get dealsVisitNoShow => 'উপস্থিত নহ\'ল';

  @override
  String get dealsVisitCompleted => 'সম্পূৰ্ণ';

  @override
  String get dealsVisitRescheduled => 'পুনৰ নিৰ্ধাৰিত';

  @override
  String get dealsVisitProposed => 'প্ৰস্তাৱিত';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'নিৰ্বাচিত SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'নিশ্চিতকৰণৰ পাছত সঠিক ঠিকনা দেখুওৱা হ\'ব';

  @override
  String get dealsPrivacyHidden =>
      'সাক্ষাৎ নিশ্চিত নোহোৱালৈকে সঠিক ঠিকনা লুকুৱাই ৰখা হয়';

  @override
  String get dealsVisitScheduleLabel => 'সাক্ষাতৰ সময়সূচী';

  @override
  String get dealsVisitScheduledTitle => 'নিৰ্ধাৰিত সাক্ষাৎ';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'কাৰণ: $reason';
  }

  @override
  String get dealsVisitConfirm => 'সাক্ষাৎ নিশ্চিত কৰক';

  @override
  String get dealsVisitReschedule => 'পুনৰ নিৰ্ধাৰণ';

  @override
  String get dealsVisitAddToCalendar => 'কেলেণ্ডাৰত যোগ কৰক (.ics)';

  @override
  String get dealsVisitShareSafety => 'সুৰক্ষা যাত্ৰা শ্বেয়াৰ কৰক';

  @override
  String get exploreListView => 'তালিকা দৰ্শন';

  @override
  String get exploreSearchThisArea => 'এই অঞ্চলত বিচাৰক';

  @override
  String get exploreMoreFilters => 'অধিক';

  @override
  String get exploreAllSubCategories => 'সকলো';

  @override
  String get exploreMyLocation => 'মোৰ অৱস্থান';

  @override
  String get exploreRadiusTitle => 'সন্ধানৰ দূৰত্ব আৰু অঞ্চল';

  @override
  String get exploreApplyRadius => 'প্ৰয়োগ কৰক';

  @override
  String exploreRadiusKm(int km) {
    return '$km km';
  }

  @override
  String get exploreAllIndiaLabel => 'সমগ্ৰ ভাৰত';

  @override
  String get exploreStateScopeLabel => 'ৰাজ্য';

  @override
  String get exploreSelectStateHint => 'ৰাজ্য বাছক';

  @override
  String get exploreHideBannerTooltip => 'লুকুৱাওক';

  @override
  String get exploreSearchAllIndia => 'সমগ্ৰ ভাৰতত বিচাৰক';

  @override
  String exploreWidenToKm(int km) {
    return '$km km-লৈ বিস্তাৰ কৰক';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'অফলাইন — কেছ কৰা অঞ্চল দেখুওৱা হৈছে';

  @override
  String get exploreEmptyTitle => 'বৰ্তমান এই অঞ্চলত কোনো লিষ্টিং নাই';

  @override
  String get exploreClearFilters => 'ফিল্টাৰ মচক';

  @override
  String exploreListingsInView(int count) {
    return 'দৃশ্যমান $countটা লিষ্টিং';
  }

  @override
  String get exploreExactPlotBoundary => 'প্লটৰ সঠিক সীমা';

  @override
  String get exploreApproximatePrivacyRing => 'আনুমানিক অৱস্থান';

  @override
  String get exploreRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String get exploreErrorLoadingMap =>
      'বৰ্তমান মেপৰ ফলাফল আপডেট কৰিব পৰা নগ\'ল';

  @override
  String get exploreTechnoparkFallbackHint => 'Technopark অঞ্চল দেখুওৱা হৈছে';

  @override
  String get explorePriceVerdictGood => 'ভাল মূল্য';

  @override
  String get explorePriceVerdictFair => 'ন্যায্য মূল্য';

  @override
  String get explorePriceVerdictHigh => 'বেছি মূল্য';

  @override
  String get explorePriceVerdictUnknown => 'কোনো আনুমানিক মূল্য নাই';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'আপোনাৰ অৱস্থান কেন্দ্ৰীভূত কৰিবলৈ ডিভাইচৰ Location (GPS) অন কৰক।';

  @override
  String get exploreGpsPermissionBlocked =>
      'আপোনাৰ ওচৰৰ লিষ্টিং দেখুৱাবলৈ Location অনুমতি দিয়ক।';

  @override
  String get exploreGpsAcquireFailed => 'বৰ্তমান GPS সংকেত পাব পৰা নগ\'ল।';

  @override
  String get exploreSettings => 'ছেটিংছ';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'এই অৱস্থানৰ বাবে এতিয়াও কোনো SafeMeetSpot পোৱা নগ\'ল।';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI-ৰ সৈতে আপোনাৰ অৱস্থানৰ ওচৰৰ SafeMeetSpot বিচাৰি থকা হৈছে...';

  @override
  String get exploreLassoAreaApplied =>
      'সন্ধানত কাষ্টম বহুভুজ অঞ্চল প্ৰয়োগ কৰা হ\'ল';

  @override
  String get exploreClusterFree => 'বিনামূলীয়া';

  @override
  String get exploreDistance => 'দূৰত্ব';

  @override
  String get exploreHeatmap => 'হিটমেপ';

  @override
  String get exploreDrawArea => 'অঞ্চল আঁকক';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI-ক সোধক';

  @override
  String get exploreZoomToPlot => 'প্লটলৈ জুম কৰক';

  @override
  String get exploreZoomToAd => 'বিজ্ঞাপনলৈ জুম কৰক';

  @override
  String get exploreZoomBack => 'পিছলৈ জুম কৰক';

  @override
  String get exploreZoomInBannerTitle => 'এই বহল অঞ্চলত অতি বেছি বিজ্ঞাপন আছে';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCountটাৰ ভিতৰত $shownCountটা লিষ্টিং দেখুওৱা হৈছে। সকলো বিজ্ঞাপন সঠিকভাৱে চাবলৈ জুম ইন কৰক।';
  }

  @override
  String get exploreDismiss => 'বন্ধ কৰক';

  @override
  String get exploreZoomIn => 'জুম ইন';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'সকলো চাওক ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'মূল্যৰ হিটমেপ';

  @override
  String get exploreHeatmapLow => 'কম';

  @override
  String get exploreHeatmapHigh => 'বেছি';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'গোপনীয়তাৰ বাবে $suppressedCountটা অঞ্চল লুকুওৱা হৈছে (< $threshold তুলনা)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'কেৱল $threshold+ তুলনা থকা ছেলৰ বাবে দেখুওৱা হৈছে';
  }

  @override
  String get exploreHeatmapHideOverlay => 'অভাৰলে লুকুৱাওক';

  @override
  String get exploreHeatmapShowOverlay => 'অভাৰলে দেখুৱাওক';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'অঞ্চল নিৰ্বাচন কৰা হ\'ল ($countটা বিন্দু)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'মেপত অঞ্চল আঁকক ($countটা বিন্দু)';
  }

  @override
  String get exploreLassoUndo => 'পূৰ্ববৎ কৰক';

  @override
  String get exploreLassoCloseShape => 'আকৃতি বন্ধ কৰক';

  @override
  String get exploreLassoClear => 'মচক';

  @override
  String get exploreLassoSaveArea => 'এই অঞ্চল সংৰক্ষণ কৰক';

  @override
  String get exploreSafeMeetSpotSemantics => 'এটা SafeMeetSpot বাছক';

  @override
  String get exploreSafeMeetSpotHeader => 'আপোনাৰ ওচৰৰ SafeMeetSpot';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV বা নিৰাপত্তাৰ ব্যৱস্থা থকা ভালদৰে পোহৰযুক্ত ৰাজহুৱা স্থান বাছক।';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'এই ফিল্টাৰৰ সৈতে কোনো SafeMeetSpot নিমিলে।';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'বন্ধ (মেপ অঞ্চল)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox-ত লোৱা হৈছে';

  @override
  String get listingNegotiable => 'দৰ-দাম সম্ভৱ';

  @override
  String get listingOpenToExchange => 'বিনিময়ৰ বাবে মুকলি';

  @override
  String get listingSoldBanner =>
      'এই সামগ্ৰীটো বিক্ৰী হৈ গৈছে। তলত অনুৰূপ তালিকা চাওক।';

  @override
  String get listingReservedBanner => 'এই তালিকাখন বৰ্তমান সংৰক্ষিত হৈ আছে।';

  @override
  String get listingUnavailableTitle => 'এই তালিকাখন এতিয়া উপলব্ধ নহয়';

  @override
  String get listingBrowseNearby => 'ওচৰতে চাওক';

  @override
  String get listingRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String get listingApproxLocationCaption =>
      'আনুমানিক এলেকা — বিক্ৰেতাৰ সুৰক্ষাৰ বাবে সঠিক ঠিকনা লুকুৱাই ৰখা হৈছে';

  @override
  String get listingPlotBoundaryCaption => 'প্লটৰ সীমাৰেখা';

  @override
  String get listingSpecificationsTitle => 'বিৱৰণ';

  @override
  String get listingDescriptionTitle => 'বৰ্ণনা';

  @override
  String get listingSimilarListingsTitle => 'অনুৰূপ তালিকা';

  @override
  String get listingSellerCardTitle => 'বিক্ৰেতা';

  @override
  String get listingViewProfile => 'প্ৰ\'ফাইল চাওক';

  @override
  String get listingChatWithSeller => 'বিক্ৰেতাৰ সৈতে চেট কৰক';

  @override
  String get listingSave => 'সংৰক্ষণ কৰক';

  @override
  String get listingSaved => 'সংৰক্ষিত';

  @override
  String get listingReport => 'তালিকা ৰিপ\'ৰ্ট কৰক';

  @override
  String get listingReportSubmitted => 'ৰিপ\'ৰ্ট দাখিল হ\'ল। ধন্যবাদ।';

  @override
  String get listingCancel => 'বাতিল কৰক';

  @override
  String get listingSubmit => 'দাখিল কৰক';

  @override
  String get listingDetailsOptional => 'অতিৰিক্ত তথ্য (বৈকল্পিক)';

  @override
  String get listingAreaConverterTitle => 'কালি আৰু একক দৰ';

  @override
  String get listingEmiEstimatorTitle => 'আনুমানিক EMI কেলকুলেটৰ';

  @override
  String get listingEmiMonthlyLabel => 'মাহিলী EMI';

  @override
  String get listingDownPaymentLabel => 'ডাউন পেমেণ্ট';

  @override
  String get listingInterestRateLabel => 'সুতৰ হাৰ';

  @override
  String get listingTenureLabel => 'সময়সীমা';

  @override
  String get listingGadgetCalloutsTitle => 'মুখ্য বৈশিষ্ট্যসমূহ';

  @override
  String get listingBatteryHealth => 'বেটাৰী স্বাস্থ্য';

  @override
  String get listingBillAvailable => 'মূল বিল';

  @override
  String get listingBoxAvailable => 'মূল বক্স';

  @override
  String get listingWarrantyLabel => 'ৱাৰেণ্টী';

  @override
  String get listingPickupSizeLabel => 'পিকআপৰ আকাৰ';

  @override
  String get listingReasonScam => 'প্ৰৱঞ্চনা / জালিয়াতি';

  @override
  String get listingReasonMisleading => 'বিভ্ৰান্তিকৰ তথ্য';

  @override
  String get listingReasonOffensive => 'আপত্তিজনক বিষয়বস্তু';

  @override
  String get listingReasonOther => 'অন্যান্য';

  @override
  String get listingAskQuestionTitle => 'ৰাজহুৱা প্ৰশ্ন সোধক';

  @override
  String get listingAskQuestionHint =>
      'যেনে: মূল বিল বা চাৰ্ভিচ হিষ্ট্ৰী আছেনে?';

  @override
  String get listingPostQuestion => 'প্ৰশ্ন পোষ্ট কৰক';

  @override
  String get listingYou => 'আপুনি';

  @override
  String get listingReasonProhibitedItem => 'নিষিদ্ধ সামগ্ৰী';

  @override
  String get listingReasonWrongCategory => 'ভুল শ্ৰেণী';

  @override
  String get listingReasonDuplicate => 'ডুপ্লিকেট বিজ্ঞাপন';

  @override
  String get listingReasonAlreadySold => 'ইতিমধ্যে বিক্ৰী হৈছে';

  @override
  String get listingReportSheetSubtitle =>
      'এটা কাৰণ বাছক। ৰিপ\'ৰ্ট কৰা বিজ্ঞাপন লগে লগে আপোনাৰ ফিডৰ পৰা লুকাই যাব।';

  @override
  String get listingReportSubmitError =>
      'এই মুহূৰ্তত ৰিপ\'ৰ্ট দাখিল কৰিব পৰা নগ\'ল। অনুগ্ৰহ কৰি পুনৰ চেষ্টা কৰক।';

  @override
  String get listingReportSubmittedTitle => 'ৰিপ\'ৰ্ট দাখিল হ\'ল';

  @override
  String get listingReportSubmittedHiddenBody =>
      'ৰিপ\'ৰ্ট দাখিল হ\'ল — এই বিজ্ঞাপনটো আপোনাৰ ফিডৰ পৰা লুকুৱাই ৰখা হৈছে।';

  @override
  String get listingReportQuarantinedBody =>
      'সুৰক্ষা পৰ্যালোচনাৰ বাবে এই বিজ্ঞাপনটো সাময়িকভাৱে স্থগিত কৰা হৈছে।';

  @override
  String get listingBlockSellerError =>
      'এই মুহূৰ্তত বিক্ৰেতাক ব্লক কৰিব পৰা নগ\'ল।';

  @override
  String get listingBlockSeller => 'বিক্ৰেতাক ব্লক কৰক';

  @override
  String get listingDone => 'হ\'ল';

  @override
  String get listingSellerBlockedSnackbar =>
      'বিক্ৰেতাক ব্লক কৰা হ\'ল। আপুনি আৰু তেওঁৰ বিজ্ঞাপন নেদেখিব।';

  @override
  String get listingFallbackBandExplanation =>
      'ওচৰৰ অনুৰূপ তালিকাৰ ভিত্তিত অনুমান কৰা হৈছে।';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'মুঠ মূল্য: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return '$qty-ৰ বাবে মুঠ মূল্য: $exactTotal';
  }

  @override
  String get listingAskAi => 'AI-ক সোধক';

  @override
  String listingSellerSoldCount(int count) {
    return '$countটা বিক্ৰী';
  }

  @override
  String get listingPhoneVerified => 'ফোন সত্যাপিত';

  @override
  String get listingEmailVerified => 'ইমেইল সত্যাপিত';

  @override
  String get listingIdVerified => 'ID সত্যাপিত';

  @override
  String get listingVerifiedDealer => 'সত্যাপিত ডিলাৰ';

  @override
  String get listingVerified => 'সত্যাপিত';

  @override
  String get listingFairPriceWhy => 'কিয়?';

  @override
  String get listingFairPriceWhyTitle => 'এই মূল্য কেনেকৈ অনুমান কৰা হয়';

  @override
  String listingFairPriceComparables(int count) {
    return '$countটা তুলনামূলক';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm km ব্যাসাৰ্ধ';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'বিগত $days দিন';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'মধ্যক: $median';
  }

  @override
  String get listingGotIt => 'বুজিলোঁ';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'মূল্যৰ ইতিহাস ($count)';
  }

  @override
  String get listingPriceEventListed => 'তালিকাভুক্ত';

  @override
  String get listingPriceEventDropped => 'মূল্য কমিছে';

  @override
  String get listingPriceEventRaised => 'মূল্য বাঢ়িছে';

  @override
  String get listingPriceEventRelisted => 'পুনৰ তালিকাভুক্ত';

  @override
  String get listingPriceEventStatusUpdated => 'স্থিতি আপডেট হ\'ল';

  @override
  String listingQaTitle(int count) {
    return 'ৰাজহুৱা Q&A ($count)';
  }

  @override
  String get listingQaEmpty =>
      'এতিয়ালৈকে কোনো প্ৰশ্ন নাই। বিক্ৰেতাক এটা ৰাজহুৱা প্ৰশ্ন সোধক।';

  @override
  String get listingQaOwnerBadge => 'গৰাকী';

  @override
  String get listingQaAskButton => 'প্ৰশ্ন সোধক';

  @override
  String get listingInspectedBadge => 'পৰীক্ষিত';

  @override
  String listingInspectedScorePassed(String score) {
    return '$score চেকপইণ্ট উত্তীৰ্ণ';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'অংশীদাৰ: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'পৰীক্ষা প্ৰতিবেদন চাওক';

  @override
  String get meHubTitle => 'মই';

  @override
  String get meGuestTitle => 'Sell-Ox লৈ স্বাগতম';

  @override
  String get meGuestSubtitle =>
      'তালিকা পোষ্ট কৰিবলৈ, মূল্য হ্ৰাস ট্ৰেক কৰিবলৈ আৰু সুৰক্ষিতভাৱে চেট কৰিবলৈ ছাইন ইন কৰক।';

  @override
  String get meSignInCta => 'ছাইন ইন / একাউণ্ট খোলক';

  @override
  String get meEditProfile => 'সম্পাদনা';

  @override
  String get meEditProfileTitle => 'প্ৰ\'ফাইল সম্পাদনা';

  @override
  String get meDisplayNameLabel => 'প্ৰদৰ্শন নাম';

  @override
  String get meSave => 'সংৰক্ষণ';

  @override
  String get meCancel => 'বাতিল';

  @override
  String get meViewPublicProfile => 'ক্ৰেতাই যেনেকৈ দেখে তেনেকৈ চাওক';

  @override
  String get mePhoneVerified => 'ফোন';

  @override
  String get meEmailVerified => 'ইমেইল';

  @override
  String get meIdVerified => 'পৰিচয়পত্ৰ সত্যাপিত';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge =>
      'তালিকা প্ৰকাশ কৰিবলৈ মোবাইল নম্বৰ সত্যাপন কৰক';

  @override
  String get meStatActive => 'সক্ৰিয়';

  @override
  String get meStatSold => 'বিক্ৰী হ\'ল';

  @override
  String get meStatRating => 'ৰেটিং';

  @override
  String get meStatAvgReply => 'গড় উত্তৰ';

  @override
  String get meStatViews => 'দৰ্শন';

  @override
  String get meStatChats => 'চেট';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit টা সক্ৰিয় তালিকাৰ ভিতৰত $used টা ব্যৱহৃত';
  }

  @override
  String get meQuotaFull =>
      'সক্ৰিয় সীমা পূৰ্ণ হ\'ল — এটা সামগ্ৰী বিক্ৰী হ\'ল বুলি চিহ্নিত কৰক বা আপগ্ৰেড কৰক';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP অনলাইন · $pats টা PAT · আজি $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude বা Gemini সংযোগ কৰিবলৈ টেপ কৰক';

  @override
  String mePendingActions(int count) {
    return '$count টা অনুমোদন বাকী আছে';
  }

  @override
  String get meTileListings => 'মোৰ তালিকাসমূহ';

  @override
  String get meTileReferrals => 'ৰেফাৰ আৰু বিনামূলীয়া বুষ্ট';

  @override
  String get meTileSaved => 'সংৰক্ষিত';

  @override
  String get meTileAlerts => 'এলাৰ্ট';

  @override
  String get meTileAi => 'আপোনাৰ AI সংযোগ কৰক';

  @override
  String get meTileVerification => 'সত্যাপন';

  @override
  String get meTileNotifications => 'জাননীসমূহ';

  @override
  String get meTileSettings => 'ছেটিংছ';

  @override
  String get meTileAssistant => 'AI সহায়ক';

  @override
  String get meTileAgentApprovals => 'এজেণ্ট কাৰ্য অনুমোদন';

  @override
  String get meReferralBannerTitle =>
      'ৰেফাৰ কৰক আৰু বিনামূলীয়া বিজ্ঞাপন বুষ্ট আনলক কৰক';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'মাহেকীয়া সীমা: $monthlyLimit টা বিজ্ঞাপন (প্ৰতি বন্ধু +5) · $boostCredits টা বিনামূলীয়া 5-দিনীয়া বুষ্ট';
  }

  @override
  String get meMyListingsTitle => 'মোৰ তালিকাসমূহ';

  @override
  String get meNewListing => 'নতুন তালিকা';

  @override
  String get meRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String get meLoadError => 'তালিকাসমূহ লোড কৰিব পৰা নগ\'ল';

  @override
  String get meActionFailed =>
      'কাৰ্য ব্যৰ্থ হ\'ল। অনুগ্ৰহ কৰি পুনৰ চেষ্টা কৰক।';

  @override
  String get meStatusActive => 'সক্ৰিয়';

  @override
  String get meStatusDraft => 'খচৰা';

  @override
  String get meStatusPendingReview => 'পৰ্যালোচনাৰ অপেক্ষাত';

  @override
  String get meStatusPaused => 'বিৰতি দিয়া হৈছে';

  @override
  String get meStatusReserved => 'সংৰক্ষিত';

  @override
  String get meStatusSold => 'বিক্ৰী হ\'ল';

  @override
  String get meStatusExpired => 'ম্যাদ উকলিল';

  @override
  String get meStatusRemoved => 'আঁতৰোৱা হৈছে';

  @override
  String get meStatusRejected => 'নাকচ কৰা হৈছে';

  @override
  String get meStatusUnknown => 'অজ্ঞাত';

  @override
  String get meEmptyActive => 'এতিয়ালৈকে কোনো সক্ৰিয় তালিকা নাই';

  @override
  String get meEmptyDraft => 'কোনো খচৰা সংৰক্ষিত নাই';

  @override
  String get meEmptyPendingReview => 'পৰ্যালোচনাধীন কোনো সামগ্ৰী নাই';

  @override
  String get meEmptyPaused => 'কোনো বিৰতি দিয়া তালিকা নাই';

  @override
  String get meEmptyReserved => 'কোনো সংৰক্ষিত তালিকা নাই';

  @override
  String get meEmptySold =>
      'আপুনি বিক্ৰী হ\'ল বুলি চিহ্নিত কৰা সামগ্ৰীসমূহ ইয়াত দেখা যাব';

  @override
  String get meEmptyExpired => 'কোনো ম্যাদ উকলা তালিকা নাই';

  @override
  String get meEmptyDefault => 'কোনো তালিকা পোৱা নগ\'ল';

  @override
  String meExpiresInDays(int days) {
    return '$days দিনত ম্যাদ উকলিব';
  }

  @override
  String get meActionEdit => 'সম্পাদনা';

  @override
  String get meActionPublish => 'প্ৰকাশ কৰক';

  @override
  String get meActionPause => 'বিৰতি দিয়ক';

  @override
  String get meActionResume => 'পুনৰ আৰম্ভ কৰক';

  @override
  String get meActionReserve => 'সংৰক্ষণ কৰক';

  @override
  String get meActionMarkSold => 'বিক্ৰী হ\'ল চিহ্নিত কৰক';

  @override
  String get meActionRenew => 'নৱীকৰণ';

  @override
  String get meActionRelist => 'পুনৰ তালিকাভুক্ত কৰক';

  @override
  String get meActionReleaseReservation => 'সংৰক্ষণ মুক্ত কৰক';

  @override
  String get meActionDuplicate => 'নকল কৰক';

  @override
  String get meActionDelete => 'মচি পেলাওক';

  @override
  String get meActionBoost => 'বুষ্ট';

  @override
  String get meMarkSoldTitle => 'তালিকাখন বিক্ৰী হ\'ল বুলি চিহ্নিত কৰক';

  @override
  String get meSoldOutsideOption => 'Sell-Ox ৰ বাহিৰত বিক্ৰী হৈছে';

  @override
  String get meSoldPriceLabel => 'বিক্ৰী মূল্য (₹, ঐচ্ছিক)';

  @override
  String get meConfirmMarkSold => 'বিক্ৰী নিশ্চিত কৰক';

  @override
  String get meDeleteTitle => 'এই তালিকাখন মচি পেলাবনে?';

  @override
  String get meDeleteMessage =>
      'এই তালিকাখন সন্ধান আৰু মানচিত্ৰৰ পৰা আঁতৰোৱা হ\'ব।';

  @override
  String get meBatchDraftsButton => 'বেচ খচৰা';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title ৰ বাবে $days-দিনীয়া বিনামূলীয়া ৰেফাৰেল বুষ্ট সক্ৰিয় কৰা হৈছে!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'পেইড বুষ্ট চেকআউট শীঘ্ৰেই আহি আছে — বিনামূলীয়া বুষ্ট আনলক কৰিবলৈ বন্ধুসকলক আমন্ত্ৰণ জনাওক।';

  @override
  String meBatchDraftsCreated(int count) {
    return '$count টা ডিলাৰ খচৰা সৃষ্টি কৰা হৈছে';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'ৰেফাৰেল ক\'ড $code কপি কৰা হৈছে!';
  }

  @override
  String get meReferralCodeInvalid =>
      'এটা বৈধ ৰেফাৰেল ক\'ড দিয়ক (যেনে SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'ৰেফাৰেল ক\'ড সফলতাৰে প্ৰয়োগ কৰা হৈছে!';

  @override
  String get meReferralCodeApplyError => 'ৰেফাৰেল ক\'ড প্ৰয়োগ কৰিব পৰা নগ\'ল।';

  @override
  String get meReferralLoadError => 'ৰেফাৰেল পুৰস্কাৰসমূহ লোড কৰিব পৰা নগ\'ল';

  @override
  String get meReferralMilestonesTitle => '3-পদক্ষেপৰ পুৰস্কাৰ মাইলফলক';

  @override
  String get meReferralRecentTitle => 'শেহতীয়া ৰেফাৰেলসমূহ';

  @override
  String get meReferralHeroTitle =>
      'বন্ধুসকলক আমন্ত্ৰণ জনাওক আৰু বিনামূলীয়া বুষ্ট আনলক কৰক';

  @override
  String get meReferralHeroSubtitle =>
      'যেতিয়া আপোনাৰ বন্ধুসকলে Sell-Ox ত যোগদান কৰি নিজৰ ফোন সত্যাপন কৰে, তেতিয়া আপুনি প্ৰতি বন্ধুৰ বাবে মাহে +5 টা বিজ্ঞাপন (255 লৈকে) আৰু প্ৰতি 3য় বন্ধুৰ বাবে 3 টা বিনামূলীয়া 5-দিনীয়া বুষ্ট লাভ কৰে!';

  @override
  String get meReferralYourCodeLabel => 'আপোনাৰ ৰেফাৰেল ক\'ড';

  @override
  String get meReferralCopyCode => 'ক\'ড কপি কৰক';

  @override
  String get meReferralShareInviteLink => 'আমন্ত্ৰণ লিংক শ্বেয়াৰ কৰক';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp ৰ জৰিয়তে শ্বেয়াৰ কৰক';

  @override
  String get meReferralLiveRewardsTitle => 'আপোনাৰ লাইভ পুৰস্কাৰসমূহ';

  @override
  String get meReferralMonthlyAdLimitLabel => 'মাহেকীয়া বিজ্ঞাপন সীমা';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / মাহ';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '+$bonus/মাহ ব\'নাছ $expiry লৈকে সক্ৰিয়';
  }

  @override
  String get meReferralBaseLimitSubtitle =>
      'মাহে 5 টা বিজ্ঞাপন + প্ৰতি বন্ধু 5 টা';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'বিনামূলীয়া $days-দিনীয়া বুষ্ট ক্ৰেডিট';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$count টা উপলব্ধ';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return 'মুঠ $total টাৰ ভিতৰত আনলক কৰা হৈছে';
  }

  @override
  String get meReferralVerifiedLabel => 'সত্যাপিত ৰেফাৰেল';

  @override
  String meReferralJoinedCount(int count) {
    return '$count জনে যোগদান কৰিছে';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$count জন ফোন সত্যাপনৰ অপেক্ষাত';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'ফোন-সত্যাপিত বন্ধুসকল';

  @override
  String get meReferralClaimTitle => 'বন্ধুৰ ৰেফাৰেল ক\'ড দাবী কৰক';

  @override
  String get meReferralClaimSubtitle =>
      'আপোনাৰ বন্ধুৱে শ্বেয়াৰ কৰা SX-XXXXXX আমন্ত্ৰণ ক\'ডটো দিয়ক।';

  @override
  String get meReferralCodeFieldLabel => 'ৰেফাৰেল ক\'ড';

  @override
  String get meReferralApplyCode => 'ক\'ড প্ৰয়োগ কৰক';

  @override
  String meReferralReferredWith(String code) {
    return 'ৰেফাৰেল ক\'ড ব্যৱহৃত: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'আনলক হ\'ল ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'চলমান ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'লক কৰা হৈছে';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'পদক্ষেপ $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry লৈকে সক্ৰিয়';
  }

  @override
  String get meReferralStatusVerified => 'সত্যাপিত';

  @override
  String get meReferralStatusPendingPhone => 'ফোন বাকী আছে';

  @override
  String get meBoostPlan3d => '3-দিনীয়া বুষ্ট';

  @override
  String get meBoostPlan7d => '7-দিনীয়া বুষ্ট';

  @override
  String get meBoostPlanTop7d => 'শীৰ্ষ স্থান (7 দিন)';

  @override
  String get meComingSoon => 'শীঘ্ৰেই আহি আছে';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'প্ৰচাৰিত তালিকাসমূহ প্ৰতি পৃষ্ঠাত <= $maxPerPage টাত সীমিত।';
  }

  @override
  String get mePromoted => 'প্ৰচাৰিত';

  @override
  String get meBoostListing => 'তালিকা বুষ্ট কৰক';

  @override
  String get mePaidBoostCheckoutComingSoon =>
      'পেইড বুষ্ট চেকআউট · শীঘ্ৰেই আহি আছে';

  @override
  String mePriceDropTitle(String amount) {
    return 'অধিক ক্ৰেতা পাবলৈ মূল্য $amount হ্ৰাস কৰক';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'পৰামৰ্শিত: $suggested • $watchers জন দৰ্শকক জনাব।';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'পৰামৰ্শিত মূল্য: $suggested';
  }

  @override
  String get mePriceDropApply => 'মূল্য হ্ৰাস প্ৰয়োগ কৰক';

  @override
  String get mePriceDropDismiss => 'বাতিল কৰক';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-দিনীয়া বিনামূলীয়া ৰেফাৰেল বুষ্ট';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'বন্ধুসকলক ৰেফাৰ কৰি 5 টা বিনামূলীয়া 5-দিনীয়া বিজ্ঞাপন বুষ্ট আনলক কৰক!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'বিনামূলীয়া · 1 টা বুষ্ট ক্ৰেডিট ব্যৱহৃত · $available টা বাকী';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'আপোনাৰ বিজ্ঞাপনে $days পূৰ্ণ দিনৰ বাবে সোণালী প্ৰচাৰিত বেজ আৰু ব্ৰাউজ ও সন্ধানত শীৰ্ষ স্থান লাভ কৰিব।';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-দিনীয়া বিনামূলীয়া বুষ্ট সক্ৰিয় কৰক';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'শীৰ্ষ স্থানীয় দৃশ্যমানতাৰ সৈতে 5 টা বিনামূলীয়া 5-দিনীয়া প্ৰচাৰিত বুষ্ট আনলক কৰিবলৈ 3 জন সত্যাপিত বন্ধুক ৰেফাৰ কৰক।';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 জন বন্ধুক ৰেফাৰ কৰা হৈছে';
  }

  @override
  String get meReferralBoostShareNow => 'এতিয়াই আমন্ত্ৰণ লিংক শ্বেয়াৰ কৰক';

  @override
  String get meReferralBoostViewMilestones => 'ৰেফাৰেল মাইলফলক চাওক';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'পেইড বুষ্ট প্লেন (3-দিন / 7-দিন / শীৰ্ষ স্থান)';

  @override
  String get meBatchQueueSemantics => 'ডিলাৰ বেচ খচৰা পৰ্যালোচনা শাৰী';

  @override
  String get meBatchQueueTitle => 'বেচ খচৰা শাৰী';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'প্ৰতিবাৰ দাখিলত বেচ আমদানি <= $max খচৰাত সীমিত ($total টা লোড কৰা হৈছে)। আগবাঢ়িবলৈ $excess টা আঁতৰাওক।';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$count টা নিৰ্বাচিত';
  }

  @override
  String get meBatchQueueClearSelection => 'নিৰ্বাচন মচক';

  @override
  String get meBatchQueueSelectAll => 'সকলো বৈধ নিৰ্বাচন কৰক';

  @override
  String meBatchQueueMore(int count) {
    return 'শাৰীত আৰু +$count টা খচৰা আছে';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$count টা খচৰা সৃষ্টি কৰক';
  }

  @override
  String get meFunnelWindow7d => '7 দিন';

  @override
  String get meFunnelWindow30d => '30 দিন';

  @override
  String get meFunnelWindow90d => '90 দিন';

  @override
  String get meFunnelStageViews => 'দৰ্শন';

  @override
  String get meFunnelStageSaves => 'সংৰক্ষণ';

  @override
  String get meFunnelStageChats => 'চেট';

  @override
  String get meFunnelStageOffers => 'অফাৰ';

  @override
  String get meFunnelStageDeals => 'চুক্তি';

  @override
  String get meFunnelSemantics => 'বিক্ৰেতা ফানেল বিশ্লেষণ';

  @override
  String get meFunnelTitle => 'বিক্ৰেতা ফানেল';

  @override
  String get notifTitle => 'জাননীসমূহ';

  @override
  String get notifMarkAllRead => 'সকলো পঢ়া বুলি চিহ্নিত কৰক';

  @override
  String get notifFilterAll => 'সকলো';

  @override
  String get notifFilterUnread => 'কেৱল নপঢ়া';

  @override
  String get notifEmptyTitle => 'সকলো চাই শেষ হ\'ল!';

  @override
  String get notifEmptySubtitle =>
      'সংৰক্ষিত সন্ধান, অফাৰ আৰু চেটৰ সতৰ্কবাৰ্তাসমূহ ইয়াত দেখা যাব।';

  @override
  String get notifLoadError => 'জাননীসমূহ সতেজ কৰিব পৰা নগ\'ল';

  @override
  String get notifMarkAllError => 'জাননীসমূহ পঢ়া বুলি চিহ্নিত কৰিব পৰা নগ\'ল';

  @override
  String get notifRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String get notifActionOpenChat => 'চেট খোলক';

  @override
  String get notifActionViewOffer => 'অফাৰ চাওক';

  @override
  String get notifActionViewVisit => 'ভিজিট চাওক';

  @override
  String get notifActionReviewAction => 'কাৰ্য পৰ্যালোচনা কৰক';

  @override
  String get notifActionViewListing => 'তালিকা চাওক';

  @override
  String get notifActionViewAlerts => 'সতৰ্কবাৰ্তা চাওক';

  @override
  String get notifActionViewReview => 'পৰ্যালোচনা চাওক';

  @override
  String get notifActionSecuritySettings => 'সুৰক্ষা ছেটিংছ';

  @override
  String get notifActionViewDetails => 'বিৱৰণ চাওক';

  @override
  String savedTitle(int count) {
    return 'সংৰক্ষিত ($count)';
  }

  @override
  String get savedCompareToggle => 'তুলনা';

  @override
  String get savedAlertsTooltip => 'সতৰ্কবাৰ্তা';

  @override
  String get savedToggleLayoutTooltip => 'লেআউট সলনি কৰক';

  @override
  String get savedCompareBanner =>
      'একেলগে তুলনা কৰিবলৈ 2–4 টা বিজ্ঞাপন বাছনি কৰক';

  @override
  String savedCompareCta(int count) {
    return 'তুলনা ($count)';
  }

  @override
  String get savedCompareMaxToast => 'সৰ্বাধিক 4 টা বিজ্ঞাপন তুলনা কৰিব পাৰি';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'সংৰক্ষণ কৰাৰ পাছত -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'আগতে $formatted';
  }

  @override
  String get savedStatusSold => 'বিক্ৰী হৈছে';

  @override
  String get savedStatusExpired => 'ম্যাদ উকলিছে';

  @override
  String get savedStatusRemoved => 'আঁতৰোৱা হৈছে';

  @override
  String get savedFindSimilar => 'একে ধৰণৰ বিচাৰক';

  @override
  String get savedRemove => 'আঁতৰাওক';

  @override
  String get savedRemovedToast => 'সংৰক্ষিত তালিকাৰ পৰা আঁতৰোৱা হৈছে';

  @override
  String get savedUndo => 'পূৰ্বৰ অৱস্থালৈ';

  @override
  String get savedUnwatchError => 'সংৰক্ষিত সামগ্ৰী আপডেট কৰিব পৰা নগ’ল';

  @override
  String get savedEmptyTitle => 'এতিয়ালৈকে কোনো সংৰক্ষিত সামগ্ৰী নাই';

  @override
  String get savedEmptySubtitle =>
      'মূল্য হ্ৰাস অনুসৰণ কৰিবলৈ যিকোনো বিজ্ঞাপনৰ হাৰ্ট আইকনত টেপ কৰক।';

  @override
  String get savedExploreNearby => 'ওচৰত বিচাৰক';

  @override
  String get savedLoadError => 'সংৰক্ষিত সামগ্ৰী লোড কৰিব পৰা নগ’ল';

  @override
  String get savedRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return '$original ৰ পৰা মূল্য $amount ($pct%) হ্ৰাস পাইছে';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'কাষ্টম অঞ্চল ($count বিন্দু)';
  }

  @override
  String get savedCustomArea => 'কাষ্টম অঞ্চল';

  @override
  String get searchHint => '\"বেংগালুৰুত 45k ৰ তলত iPhone 14\" চেষ্টা কৰক';

  @override
  String get searchRecentSearches => 'শেহতীয়া সন্ধানসমূহ';

  @override
  String get searchClearAll => 'সকলো মচক';

  @override
  String get searchNearbyLocalities => 'ওচৰৰ অঞ্চলসমূহ';

  @override
  String get searchTryExamples => 'Manglish আৰু মালয়ালম চেষ্টা কৰক';

  @override
  String get searchViewOnMap => 'মানচিত্ৰত চাওক';

  @override
  String get searchOpenInBrowse => 'ব্ৰাউজত খোলক';

  @override
  String get searchParsedFiltersLabel => 'বিশ্লেষিত ফিল্টাৰসমূহ';

  @override
  String get searchParseFallbackNotice =>
      'স্মাৰ্ট বিশ্লেষণ উপলব্ধ নহয় — কীৱৰ্ডৰ সৈতে মিলা ফলাফল দেখুওৱা হৈছে';

  @override
  String get searchEditPriceTitle => 'সৰ্বোচ্চ মূল্য সম্পাদনা কৰক';

  @override
  String get searchApply => 'প্ৰয়োগ কৰক';

  @override
  String get searchRemoveLimit => 'সীমা আঁতৰাওক';

  @override
  String get searchCancel => 'বাতিল কৰক';

  @override
  String get searchNoResultsTitle => 'কোনো মিলা বিজ্ঞাপন পোৱা নগ\'ল';

  @override
  String get searchNoResultsSubtitle =>
      'এটা ফিল্টাৰ চিপ আঁতৰাই বা আপোনাৰ সন্ধানৰ শব্দ বহল কৰি চেষ্টা কৰক।';

  @override
  String get searchErrorLoading => 'সন্ধানৰ ফলাফল লোড কৰিব পৰা নগ\'ল';

  @override
  String get searchRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String searchResultsCount(int count) {
    return '$count টা ফলাফল';
  }

  @override
  String get searchAreaSuggestion1 => 'বেংগালুৰু';

  @override
  String get searchAreaSuggestion2 => 'মুম্বাই';

  @override
  String get searchAreaSuggestion3 => 'দিল্লী NCR';

  @override
  String get searchAreaSuggestion4 => 'হাইদৰাবাদ';

  @override
  String get searchAreaSuggestion5 => 'কোচি';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'ভয়েচ সন্ধান ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'কীবৰ্ড মাইক ব্যৱহাৰ কৰি কওক বা এটা দ্ৰুত বাক্য টেপ কৰক...';

  @override
  String get searchVoiceSample1 => 'বেংগালুৰুত 60k ৰ তলত Activa';

  @override
  String get searchVoiceSample2 => 'মুম্বাইত 45k ৰ তলত iPhone 14';

  @override
  String get searchVoiceSample3 => 'কোচিত 2 BHK ভাৰা';

  @override
  String get searchActionLabel => 'সন্ধান';

  @override
  String get searchPhotoSearchChip => 'ফটো সন্ধান';

  @override
  String get searchVisualAppBarTitle => 'দৃশ্যমান ছবি সন্ধান';

  @override
  String get searchVisualOfflineBanner =>
      'ছবি সন্ধান সেৱা উপলব্ধ নহয় — অনলাইন হ\'লে পুনৰ চেষ্টা কৰক।';

  @override
  String get searchVisualTakePhoto => 'ফটো তোলক';

  @override
  String get searchVisualFromGallery => 'গেলাৰীৰ পৰা';

  @override
  String get searchVisualTrySamples => 'নমুনা দৃশ্যমান সন্ধান চেষ্টা কৰক';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'দৃশ্যমান মিল ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% মিল';
  }

  @override
  String get searchVisualEmptyTitle => 'ওচৰত কোনো মিলা বিজ্ঞাপন পোৱা নগ\'ল';

  @override
  String get searchVisualEmptySubtitle =>
      'আন এটা কোণৰ পৰা চেষ্টা কৰক বা ওচৰৰ সকলো শ্ৰেণী চাওক।';

  @override
  String get searchVisualBrowseNearby => 'ওচৰত চাওক';

  @override
  String get searchPhotoCardTitle => 'ফটোৰে সন্ধান কৰক';

  @override
  String get searchPhotoIdleSubtitle =>
      'ওচৰৰ একেধৰণৰ সামগ্ৰী বিচাৰিবলৈ এখন ফটো বাছনি কৰক';

  @override
  String get searchPhotoPickingSubtitle => 'ফটো বাছনি খোলা হৈছে...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'ছবি বিশ্লেষণ কৰা হৈছে...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'মিলা শ্ৰেণী: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'মিল চোৱাৰ বাবে ফটো সাজু';

  @override
  String get searchPhotoErrorSubtitle =>
      'ফটো বিশ্লেষণ কৰিব পৰা নগ\'ল। অনুগ্ৰহ কৰি পুনৰ চেষ্টা কৰক।';

  @override
  String get searchPhotoClearTooltip => 'ফটো মচক';

  @override
  String get searchPhotoChooseButton => 'ফটো বাছক';

  @override
  String get searchVoiceListening => 'শুনি থকা হৈছে...';

  @override
  String get searchVoiceSwitchLanguage => 'ভয়েচৰ ভাষা সলনি কৰক';

  @override
  String get sellTitle => 'বস্তু বিক্ৰী কৰক';

  @override
  String sellEditTitle(String code) {
    return '$code সম্পাদনা কৰক';
  }

  @override
  String get sellStepPhotos => 'ফটো';

  @override
  String get sellStepSpecs => 'বিৱৰণ';

  @override
  String get sellStepLocation => 'অৱস্থান';

  @override
  String get sellStepPrice => 'মূল্য';

  @override
  String get sellStepReview => 'পৰ্যালোচনা';

  @override
  String get sellPhoneGateTitle => 'প্ৰথমে আপোনাৰ ফোন নম্বৰ পৰীক্ষা কৰক';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox সুৰক্ষিত ৰাখিবলৈ বিজ্ঞাপন তৈয়াৰ কৰাৰ আগতে ফোন OTP পৰীক্ষা প্ৰয়োজনীয়।';

  @override
  String get sellVerifyNow => 'এতিয়াই ফোন পৰীক্ষা কৰক';

  @override
  String get sellPickModeTitle => 'এটা শ্ৰেণীৰ ধৰণ বাছক';

  @override
  String get sellPickCategoryTitle => 'শ্ৰেণী নিৰ্বাচন কৰক';

  @override
  String get sellAddFromCamera => 'কেমেৰা';

  @override
  String get sellAddFromGallery => 'গেলাৰী';

  @override
  String get sellCoverBadge => 'কভাৰ';

  @override
  String get sellInAppBadge => 'ইন-এপ';

  @override
  String get sellProcessingBadge => 'প্ৰক্ৰিয়াকৰণ চলি আছে...';

  @override
  String get sellFailedBadge => 'বিফল হ\'ল';

  @override
  String get sellWaitingForCategory => 'শ্ৰেণী নিৰ্বাচন কৰাৰ পিছত আপলোড হ\'ব';

  @override
  String get sellWaitingToUpload => 'আপলোডৰ বাবে অপেক্ষাৰত';

  @override
  String get sellRetryUpload => 'পুনৰ আপলোড কৰক';

  @override
  String get sellPhotosInProgress =>
      'আপোনাৰ ফটোসমূহ এতিয়াও প্ৰস্তুত হৈ আছে। সাজু হোৱাৰ পিছত প্ৰকাশ কৰিব পাৰিব।';

  @override
  String get sellPhotoHint =>
      'কমপক্ষেও 1 খন ফটো যোগ কৰক (সৰ্বাধিক 15 খন)। কভাৰ ফটো সলনি কৰিবলৈ টানি সজাওক।';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'সক্ৰিয় বিজ্ঞাপনৰ অন্তিমখন ফটো মচিব নোৱাৰি।';

  @override
  String get sellListingTypeLabel => 'বিজ্ঞাপনৰ প্ৰকাৰ';

  @override
  String get sellTypeSale => 'বিক্ৰী';

  @override
  String get sellTypeRent => 'ভাড়া';

  @override
  String get sellTypeGiveaway => 'বিনামূলীয়া দান';

  @override
  String get sellConditionLabel => 'অৱস্থা';

  @override
  String get sellTitleLabel => 'শিৰোনাম *';

  @override
  String get sellTitleHint => 'যেনে: Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'বিৱৰণ';

  @override
  String get sellDescriptionHint =>
      'মুখ্য তথ্য, বয়স আৰু যিকোনো ত্ৰুটি উল্লেখ কৰক।';

  @override
  String get sellLocalitySearchHint => 'সমগ্ৰ ভাৰতত অঞ্চল সন্ধান কৰক';

  @override
  String get sellUseGps => 'GPS ব্যৱহাৰ কৰক';

  @override
  String get sellOutsideServiceArea =>
      'অনুগ্ৰহ কৰি ভাৰতৰ ভিতৰত এটা বৈধ অৱস্থান নিৰ্বাচন কৰক। তথাপিও খচৰা হিচাপে সংৰক্ষণ কৰিব পাৰিব।';

  @override
  String get sellPrivacyLabel => 'অৱস্থানৰ গোপনীয়তা';

  @override
  String get sellPrecisionApproximate => 'আনুমানিক (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'পৰামৰ্শিত। সঠিক পিন 250–600m অস্পষ্ট কৰে আৰু মাটিৰ সীমা লুকুৱায়।';

  @override
  String get sellPrecisionExact => 'সঠিক অৱস্থান';

  @override
  String get sellPrecisionExactWarning =>
      'সতৰ্কবাণী: আপোনাৰ সঠিক পিন আৰু মাটিৰ সীমা ৰাজহুৱাকৈ দেখা যাব।';

  @override
  String get sellBoundaryTitle => 'মাটিৰ সীমা আঁকক';

  @override
  String get sellBoundaryHint =>
      'মাটিৰ সীমা নিৰ্ধাৰণ কৰিবলৈ মানচিত্ৰত চুকবোৰত টেপ কৰক (কমপক্ষেও 3 টা বিন্দু)।';

  @override
  String get sellBoundarySelfIntersectError =>
      'সীমাৰ ৰেখাবোৰে পৰস্পৰক ছেদ কৰিব নোৱাৰে।';

  @override
  String get sellBoundaryApproxWarning =>
      'অৱস্থানৰ নিখুঁততা সঠিক হিচাপে নিৰ্ধাৰণ নকৰিলে মাটিৰ সীমা ৰাজহুৱাকৈ লুকুৱাই ৰখা হয়।';

  @override
  String get sellUndo => 'পূৰ্বাবস্থা';

  @override
  String get sellClear => 'মচক';

  @override
  String get sellApplyArea => 'বিজ্ঞাপনত কালি প্ৰয়োগ কৰক';

  @override
  String get sellPriceLabel => 'মূল্য (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'বস্তুৰ মূল্য (₹ INR)';

  @override
  String get sellItemPriceHelper => 'বস্তুটোৰ সম্পূৰ্ণ মূল্য';

  @override
  String get sellMonthlyRentLabel => 'মাহিলী ভাড়া (₹ / মাহ)';

  @override
  String get sellTotalPlotPriceLabel => 'মাটিৰ মুঠ মূল্য (₹)';

  @override
  String get sellTotalLotPriceLabel => 'লটৰ মুঠ মূল্য (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'সম্পত্তিৰ মুঠ মূল্য (₹)';

  @override
  String get sellTotalPriceSegment => 'মুঠ মূল্য';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'প্ৰতি $unitTitle মূল্য (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'মাটিৰ কালি';

  @override
  String get sellLotQuantityInlineLabel => 'লটৰ পৰিমাণ';

  @override
  String get sellUnitInlineLabel => 'একক';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'অঁকা মাটিৰ কালি ব্যৱহাৰ কৰক ($centsText cent)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'মুঠ বিজ্ঞাপন মূল্য গণনা কৰিবলৈ ওপৰত $unitPlural-ত মাটিৰ কালি লিখক।';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'মুঠ বিজ্ঞাপন মূল্য গণনা কৰিবলৈ ওপৰত লটৰ পৰিমাণ (2+) লিখক।';

  @override
  String get sellPerUnitRateHeading => 'প্ৰতি এককৰ দৰ';

  @override
  String get sellTotalListingPriceHeading => 'মুঠ মূল্য';

  @override
  String get sellFreeGiveawayNote =>
      'বিনামূলীয়া দানৰ বিজ্ঞাপন ₹0 (বিনামূলীয়া) ত লক কৰা আছে।';

  @override
  String get sellMissingZeroWarning =>
      'এই মূল্য অনুৰূপ বিজ্ঞাপনতকৈ বহুত কম যেন লাগিছে। আপুনি এটা শূন্য এৰি দিছে নেকি?';

  @override
  String get sellNegotiableLabel => 'মূল্য আলোচনাযোগ্য';

  @override
  String get sellExchangeLabel => 'বিনিময়ৰ বাবে ইচ্ছুক';

  @override
  String get sellReviewTitle => 'প্ৰকাশ কৰিবলৈ সাজু নে?';

  @override
  String get sellCheckPhotos => 'কমপক্ষেও 1 খন সাজু ফটো';

  @override
  String get sellCheckCategory => 'শ্ৰেণী নিৰ্বাচিত';

  @override
  String get sellCheckTitle => 'শিৰোনাম (5+ আখৰ)';

  @override
  String get sellCheckPrice => 'বৈধ পূৰ্ণসংখ্যা INR মূল্য';

  @override
  String get sellCheckArea => 'বৈধ অৱস্থান পিন';

  @override
  String get sellCheckBoundary => 'বৈধ সীমা বহুভুজ';

  @override
  String get sellOfflineSavedHint =>
      'খচৰা স্থানীয়ভাৱে সংৰক্ষণ কৰা হৈছে — অনলাইন হ\'লে ছিংক হ\'ব।';

  @override
  String get sellConnectToPublish => 'প্ৰকাশ কৰিবলৈ ইণ্টাৰনেটত সংযোগ কৰক';

  @override
  String get sellBack => 'পিছলৈ';

  @override
  String get sellNext => 'পৰৱৰ্তী';

  @override
  String get sellSaveDraft => 'খচৰা সংৰক্ষণ কৰক';

  @override
  String get sellPublish => 'বিজ্ঞাপন প্ৰকাশ কৰক';

  @override
  String get sellSaveChanges => 'সলনিসমূহ সংৰক্ষণ কৰক';

  @override
  String get sellDiscardDraft => 'খচৰা বাদ দিয়ক';

  @override
  String get sellSaveAndExit => 'খচৰা সংৰক্ষণ কৰি ওলাই যাওক';

  @override
  String get sellExitConfirmTitle => 'ওলাই যোৱাৰ আগতে খচৰা সংৰক্ষণ কৰিব নেকি?';

  @override
  String get sellPublishedTitle => 'বিজ্ঞাপন লাইভ হ\'ল!';

  @override
  String get sellPendingReviewTitle =>
      'পৰ্যালোচনাৰ বাবে বিজ্ঞাপন জমা দিয়া হৈছে';

  @override
  String get sellDone => 'সম্পন্ন';

  @override
  String get sellVideoErrAlreadyAttached =>
      'প্ৰতি বিজ্ঞাপনত কেৱল 1 টা চুটি ভিডিঅ\' সংলগ্ন কৰিব পাৰি।';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'অসমৰ্থিত ফৰ্মেট। MP4, MOV, বা WebM ব্যৱহাৰ কৰক।';

  @override
  String get sellVideoErrUnsupportedMime =>
      'অসমৰ্থিত MIME প্ৰকাৰ। MP4, MOV, বা WebM ব্যৱহাৰ কৰক।';

  @override
  String get sellVideoErrInvalidDuration =>
      'ভিডিঅ\'ৰ দৈৰ্ঘ্য 0 ছেকেণ্ডতকৈ বেছি হ\'ব লাগিব।';

  @override
  String get sellVideoErrTooLong =>
      'ভিডিঅ\' 30 ছেকেণ্ড বা তাতকৈ চুটি হ\'ব লাগিব। দীঘল ভিডিঅ\'ৰ বাবে YouTube লিংক পেষ্ট কৰক।';

  @override
  String get sellVideoErrInvalidSize => 'ভিডিঅ\' ফাইলটো খালী যেন লাগিছে।';

  @override
  String get sellVideoErrRawTooLarge =>
      'মূল ভিডিঅ\' 200 MB বা তাতকৈ সৰু হ\'ব লাগিব। ডাঙৰ ভিডিঅ\'ৰ বাবে YouTube লিংক ব্যৱহাৰ কৰক।';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'সংকোচিত ভিডিঅ\'টো এতিয়াও 50 MB তকৈ ডাঙৰ। অনুগ্ৰহ কৰি কাটি লওক বা YouTube লিংক ব্যৱহাৰ কৰক।';

  @override
  String get sellVideoErrPickerUnavailable =>
      'এই ডিভাইচত ভিডিঅ\' পিকাৰ উপলব্ধ নহয়।';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'শুনি আছো... বন্ধ কৰিবলৈ টেপ কৰক';

  @override
  String get sellVoiceDictate => 'কণ্ঠস্বৰেৰে বিৱৰণ লিখক';

  @override
  String get sellHintNoPhotosTitle => 'কমপক্ষেও 1 খন ফটো যোগ কৰক';

  @override
  String get sellHintNoPhotosBody =>
      'প্ৰকাশ কৰাৰ আগতে বিজ্ঞাপনত এখন স্পষ্ট কভাৰ ফটো থকাটো প্ৰয়োজন।';

  @override
  String get sellHintFewPhotosTitle =>
      'দ্ৰুত সঁহাৰিৰ বাবে অধিক কোণৰ ফটো যোগ কৰক';

  @override
  String get sellHintFewPhotosBody =>
      '3+ ফটো থকা বিজ্ঞাপনত সাধাৰণতে ক্ৰেতাৰ বেছি বাৰ্তা আহে।';

  @override
  String get sellHintShortDescTitle => 'আপোনাৰ বিৱৰণ বহলাওক';

  @override
  String get sellHintShortDescBody =>
      'বয়স, অৱস্থা আৰু অন্তৰ্ভুক্ত আনুষংগিক সামগ্ৰী উল্লেখ কৰক বা কণ্ঠস্বৰ ইনপুট ব্যৱহাৰ কৰক।';

  @override
  String get sellHintPriceMissingZeroTitle =>
      'মূল্য অস্বাভাৱিকভাৱে কম যেন লাগিছে';

  @override
  String get sellHintPriceMissingZeroBody =>
      'অনুৰূপ স্থানীয় বিজ্ঞাপনৰ সৈতে তুলনা কৰি শূন্য বাদ পৰিছে নেকি পুনৰ পৰীক্ষা কৰক।';

  @override
  String get sellHintPriceAboveMarketTitle => 'সাধাৰণ স্থানীয় মূল্যতকৈ বেছি';

  @override
  String get sellHintPriceAboveMarketBody =>
      'প্ৰতিযোগিতামূলক মূল্য বিবেচনা কৰক বা মূল্য আলোচনাযোগ্য বুলি চিহ্নিত কৰক।';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'কণ্ঠস্বৰ বিৱৰণ ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'কীব\'ৰ্ডৰ মাইক ব্যৱহাৰ কৰক বা কোৱা মুখ্য কথাবোৰ টাইপ কৰক...';

  @override
  String get sellVoiceSheetAppend => 'বিৱৰণত যোগ কৰক';

  @override
  String get sellGpsUnavailable =>
      'লাইভ GPS পঢ়িব পৰা নগ\'ল — অনুগ্ৰহ কৰি অৱস্থানৰ অনুমতি/GPS পৰীক্ষা কৰক।';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'এইটো $currentLabel ৰ সলনি $suggestedLabel যেন লাগিছে।';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel লৈ সলনি কৰক';
  }

  @override
  String get sellModeConflictKeep => 'বৰ্তমানৰটো ৰাখক';

  @override
  String get sellEnglishOnlyMessage =>
      'অনুগ্ৰহ কৰি বিজ্ঞাপনৰ বিৱৰণ ইংৰাজীত লিখক। ক্ৰেতাসকলে নিজৰ ভাষা ছেটিঙত স্বয়ংক্ৰিয়ভাৱে দেখা পাব।';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'স্বয়ংক্ৰিয় গণনা: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle => 'গোপনীয়তা অৱস্থান সলনি (3 km লৈকে)';

  @override
  String get sellPrivacyShiftBody =>
      'ৰাজহুৱা পিনটো কাষৰ অঞ্চললৈ 3 km লৈকে সলনি কৰি আপোনাৰ সঠিক ঘৰ লুকুৱাই ৰাখক। আপোনাৰ প্ৰকৃত অৱস্থান কেতিয়াও সংৰক্ষণ বা ক্ৰেতাক দেখুওৱা নহয়।';

  @override
  String get sellPrivacyRadiusStandard => 'সাধাৰণ (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 km ৰ ভিতৰত';

  @override
  String get sellPrivacyRadius3Km => '3 km ৰ ভিতৰত';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'সৰ্বাধিক ব্যাসাৰ্ধ: $maxKm km · বৰ্তমানৰ সলনি: $offsetKm km';
  }

  @override
  String get sellAiDraftTitle => 'AI ফটো খচৰা';

  @override
  String get sellAiDraftCta => 'AI ৰে স্বয়ংক্ৰিয়ভাৱে পূৰণ কৰক';

  @override
  String get sellAiDraftApplyAll => 'সকলো প্ৰয়োগ কৰক';

  @override
  String get sellAiDraftPromptLabel => 'AI ৰ বাবে চমু তথ্য যোগ কৰক (ঐচ্ছিক)';

  @override
  String get sellAiDraftPromptHint =>
      'যেনে: 10 cent মাটি 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'আপোনাৰ ফটো আৰু টোকাৰ পৰা AI এ শ্ৰেণী, শিৰোনাম, বিৱৰণ, মূল্য আৰু বৈশিষ্ট্য পূৰণ কৰে।';

  @override
  String get sellAiDraftSubmitting => 'AI বিশ্লেষণৰ বাবে ফটো জমা দিয়া হৈছে...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'ফটো বিশ্লেষণ চলি আছে... (পৰীক্ষা $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'হাতেৰে আগবাঢ়ক';

  @override
  String get sellAiDraftContinueManuallyShort => 'হাতেৰে আগবাঢ়ক';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'প্ৰকাশিত বিজ্ঞাপনত শ্ৰেণী লক কৰা থাকে। $suggestedLabel ত প\'ষ্ট কৰিবলৈ নতুন বিজ্ঞাপন তৈয়াৰ কৰক।';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return '$currentLabel ৰ সলনি $suggestedLabel যেন লাগিছে। স্বয়ংক্ৰিয়ভাৱে সলনি কৰিবলৈ \"সকলো প্ৰয়োগ কৰক\" ত টেপ কৰক।';
  }

  @override
  String get sellAiDraftRegenerate => 'পুনৰ সৃষ্টি কৰক';

  @override
  String get sellAiDraftTimeout =>
      'AI স্বয়ংক্ৰিয় পূৰণৰ সময় উকলি গ\'ল। হাতেৰে তথ্য পূৰণ কৰক বা পুনৰ চেষ্টা কৰক।';

  @override
  String get sellAiDraftFailed =>
      'AI স্বয়ংক্ৰিয় পূৰণ বিফল হ\'ল। হাতেৰে আগবাঢ়ক বা পুনৰ চেষ্টা কৰক।';

  @override
  String get sellAiDraftRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String get sellHintsBannerTitle => 'প্ৰকাশ কৰাৰ আগতে';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cent · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'মাটি খাপ খুৱাওক';

  @override
  String get sellVideoExternalUrlInvalid =>
      'এটা বৈধ YouTube, Instagram Reel, বা Facebook ভিডিঅ\' লিংক লিখক';

  @override
  String get sellVideoTitle => 'চুটি ভিডিঅ\' (ঐচ্ছিক)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · স্বয়ংক্ৰিয় সংকোচন <= 30 MB (সৰ্বাধিক 50 MB)';

  @override
  String get sellVideoCancel => 'বাতিল কৰক';

  @override
  String get sellVideoAttach => 'সংলগ্ন কৰক';

  @override
  String get sellVideoRemoveTooltip => 'ভিডিঅ\' আঁতৰাওক';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'দ্ৰুত আপলোডৰ বাবে ভিডিঅ\' অনুকূলন কৰা হৈছে… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'বা YouTube / Instagram / Facebook লিংক';

  @override
  String get sellVideoExternalUrlHelper =>
      'যিকোনো দৈৰ্ঘ্যৰ ভিডিঅ\' অনুমোদিত (ঐচ্ছিক)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel ৰ পৰা সদস্য';
  }

  @override
  String get sellerActiveTab => 'সক্ৰিয় বিজ্ঞাপন';

  @override
  String get sellerSoldTab => 'বিক্ৰী হৈছে';

  @override
  String get sellerSoldCountLabel => 'বিক্ৰী হৈছে';

  @override
  String get sellerRatingLabel => 'ৰেটিং';

  @override
  String get sellerReportSeller => 'বিক্ৰেতাক ৰিপ’ৰ্ট কৰক';

  @override
  String get sellerBlockSeller => 'বিক্ৰেতাক ব্লক কৰক';

  @override
  String get sellerUnblockSeller => 'বিক্ৰেতাক আনব্লক কৰক';

  @override
  String get sellerBlockedBanner => 'আপুনি এই বিক্ৰেতাক ব্লক কৰিছে।';

  @override
  String get sellerReportSubmitted => 'ৰিপ’ৰ্ট দাখিল কৰা হৈছে। ধন্যবাদ।';

  @override
  String get sellerUnavailableTitle => 'এই বিক্ৰেতাৰ প্ৰ’ফাইল উপলব্ধ নহয়';

  @override
  String get sellerNoActiveListings =>
      'বৰ্তমান এই বিক্ৰেতাৰ কোনো সক্ৰিয় বিজ্ঞাপন নাই।';

  @override
  String get sellerNoSoldListings =>
      'এতিয়ালৈকে কোনো বিক্ৰী হোৱা বিজ্ঞাপন নাই।';

  @override
  String get sellerLoadMore => 'আৰু চাওক';

  @override
  String get sellerRetry => 'পুনৰ চেষ্টা কৰক';

  @override
  String get sellerCancel => 'বাতিল কৰক';

  @override
  String get sellerConfirm => 'নিশ্চিত কৰক';

  @override
  String get sellerBlockConfirmBody =>
      'আপুনি আৰু এই বিক্ৰেতাৰ বিজ্ঞাপন দেখা নাপাব।';

  @override
  String get sellerPhoneVerified => 'ফোন সত্যাপিত';

  @override
  String get sellerEmailVerified => 'ইমেইল সত্যাপিত';

  @override
  String get sellerIdVerified => 'ID সত্যাপিত';

  @override
  String get sellerRepliesWhenAvailable => 'উপলব্ধ হ’লে উত্তৰ দিয়ে';

  @override
  String get sellerRepliesIn30Min => 'সাধাৰণতে ~30 মিনিটত উত্তৰ দিয়ে';

  @override
  String get sellerRepliesWithin2Hrs => 'সাধাৰণতে 2 ঘণ্টাৰ ভিতৰত উত্তৰ দিয়ে';

  @override
  String get sellerRepliesWithinDay => 'সাধাৰণতে এদিনৰ ভিতৰত উত্তৰ দিয়ে';

  @override
  String get sellerDealerGstVerified => 'সত্যাপিত ডিলাৰ (GST)';

  @override
  String get sellerReviewsTab => 'পৰ্যালোচনা';

  @override
  String get sellerReviewsUnavailable =>
      'এতিয়ালৈকে কোনো সত্যাপিত পৰ্যালোচনা নাই।';

  @override
  String get sellerNoVerifiedDealReviews =>
      'এতিয়ালৈকে কোনো সত্যাপিত লেনদেনৰ পৰ্যালোচনা নাই।';

  @override
  String get sellerReviewTagPunctual => 'সময়ানুৱৰ্তী';

  @override
  String get sellerReviewTagFairPrice => 'ন্যায্য মূল্য';

  @override
  String get sellerReviewTagItemAsDescribed => 'বৰ্ণনা অনুসৰি';

  @override
  String get sellerReviewTagResponsive => 'দ্ৰুত সঁহাৰি';

  @override
  String get sellerReviewTagPolite => 'নম্ৰ';

  @override
  String get sellerReviewPolicyWindowBadge =>
      'দাখিলৰ সময় 14 দিন • 48 ঘণ্টাত এবাৰ সম্পাদনা';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName ৰ বাবে সত্যাপিত পৰ্যালোচনা লিখক';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName ৰ সৈতে আপোনাৰ লেনদেন ৰেট কৰক';
  }

  @override
  String get sellerReviewCommentHint =>
      'লেনদেনৰ অভিজ্ঞতা শ্বেয়াৰ কৰক (ঐচ্ছিক)';

  @override
  String get sellerReviewWindowClosed =>
      'পৰ্যালোচনা দাখিল কৰাৰ 14 দিনৰ সময়সীমা শেষ হৈছে।';

  @override
  String get sellerReviewSaveSingleEdit => 'একক সম্পাদনা সংৰক্ষণ কৰক';

  @override
  String get sellerReviewSubmitVerified => 'সত্যাপিত পৰ্যালোচনা দাখিল কৰক';

  @override
  String get sellerReviewEditedBadge => 'সম্পাদিত (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 ঘণ্টাত এবাৰ সম্পাদনা খোলা আছে';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 দিনৰ সত্যাপিত লেনদেন';

  @override
  String get sellerReviewVerifiedDealBadge => 'সত্যাপিত লেনদেন';

  @override
  String get sellerReviewEditOnceButton => 'এবাৰ সম্পাদনা কৰক (48 ঘণ্টা)';

  @override
  String get settingsAppBarTitle => 'ছেটিংছ';

  @override
  String get settingsSectionLanguage => 'ভাষা আৰু অঞ্চল';

  @override
  String get settingsSectionAppearance => 'চেহেৰা আৰু ডেটা';

  @override
  String get settingsThemeTitle => 'থিম';

  @override
  String get settingsThemeSystem => 'ছিষ্টেম';

  @override
  String get settingsThemeLight => 'লাইট';

  @override
  String get settingsThemeDark => 'ডাৰ্ক';

  @override
  String get settingsNightMapTitle => 'নাইট মেপ ম\'ড';

  @override
  String get settingsNightMapAuto => 'স্বয়ংক্ৰিয় (6 PM–6 AM IST)';

  @override
  String get settingsNightMapDark => 'সদায় ডাৰ্ক';

  @override
  String get settingsNightMapMatch => 'এপৰ সৈতে মিলাওক';

  @override
  String get settingsLowDataTitle => 'কম-ডেটা ম\'ড';

  @override
  String get settingsLowDataSubtitle =>
      'কম্পেক্ট 320px ছবি ব্যৱহাৰ কৰক আৰু প্ৰিফেচিং বন্ধ কৰক';

  @override
  String get settingsSectionPrivacy => 'গোপনীয়তা আৰু সুৰক্ষা';

  @override
  String get settingsLocationPrecisionTitle => 'ডিফল্ট অৱস্থানৰ সঠিকতা';

  @override
  String get settingsPrecisionApprox => 'আনুমানিক (250–600m · পৰামৰ্শিত)';

  @override
  String get settingsPrecisionExact => 'সঠিক পিন';

  @override
  String get settingsShowPhoneTitle => 'অনুমোদিত ডিলত ফোন নম্বৰ দেখুৱাওক';

  @override
  String get settingsBlockedUsersTitle => 'ব্লক কৰা ব্যৱহাৰকাৰী';

  @override
  String get settingsNoBlockedUsers => 'কোনো ব্লক কৰা ব্যৱহাৰকাৰী নাই।';

  @override
  String get settingsUnblock => 'আনব্লক কৰক';

  @override
  String get settingsSectionNotifications => 'জাননী আৰু শান্ত সময়';

  @override
  String get settingsNotifNewMatch => 'নতুন সংৰক্ষিত অনুসন্ধানৰ মিল';

  @override
  String get settingsNotifPriceDrop => 'মূল্য হ্ৰাস';

  @override
  String get settingsNotifMessages => 'চেট বাৰ্তা';

  @override
  String get settingsNotifOffers => 'অফাৰ আৰু সাক্ষাৎ';

  @override
  String get settingsNotifMarketing => 'টিপছ আৰু আপডেট';

  @override
  String get settingsQuietHoursTitle =>
      'শান্ত সময় (22:00–07:00 IST · পৰ্যায় 2)';

  @override
  String get settingsSectionLegal => 'আইনী আৰু অভিযোগ বিষয়া';

  @override
  String get settingsProhibitedTitle => 'নিষিদ্ধ সামগ্ৰী নীতি';

  @override
  String get settingsGrievanceTitle => 'অভিযোগ বিষয়া (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'আইনী আৰু নীতি চাওক';

  @override
  String get settingsSectionAccount => 'আপোনাৰ ডেটা আৰু একাউণ্ট';

  @override
  String get settingsExportDataTitle => 'মোৰ ডেটা এক্সপ\'ৰ্ট কৰক (DPDP)';

  @override
  String get settingsExportQueued =>
      'ডেটা এক্সপ\'ৰ্টৰ অনুৰোধ কৰা হৈছে (24 ঘণ্টাৰ ভিতৰত সাজু হ\'ব)।';

  @override
  String get settingsExportReady => 'আপোনাৰ ডেটা এক্সপ\'ৰ্ট সাজু হৈছে।';

  @override
  String get settingsLogoutTitle => 'লগ আউট';

  @override
  String get settingsLogoutAllDevices => 'সকলো ডিভাইচৰ পৰা ছাইন আউট কৰক';

  @override
  String get settingsDeleteAccountTitle => 'একাউণ্ট মচি পেলাওক';

  @override
  String get settingsDeleteAccountWarning =>
      'স্থায়ীভাৱে মচি পেলোৱাটো নিশ্চিত কৰিবলৈ ডাঙৰ আখৰত DELETE লিখক। এই কাৰ্য পূৰ্বৰ অৱস্থালৈ ওভতাব নোৱাৰি।';

  @override
  String get settingsCancel => 'বাতিল কৰক';

  @override
  String get settingsConfirmDelete => 'স্থায়ীভাৱে মচক';

  @override
  String get settingsActiveDealConflictTitle => 'সক্ৰিয় ডিল চলি আছে';

  @override
  String get settingsSectionSupportAbout => 'সহায় আৰু বিষয়ে';

  @override
  String get settingsShareAppTitle => 'Sell-Ox শ্বেয়াৰ কৰক';

  @override
  String get settingsShareAppSubtitle =>
      'বন্ধু আৰু চুবুৰীয়াক এপটোৰ পৰামৰ্শ দিয়ক';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox শ্বেয়াৰ কৰক';

  @override
  String get settingsShareButtonLabel => 'শ্বেয়াৰ কৰক';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox চাওক — কেৰেলাৰ বাবে এটা মেপ-প্ৰথম স্থানীয় মাৰ্কেটপ্লেছ! ওচৰতে সুৰক্ষিতভাৱে কিনা-বেচা কৰক: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play-ত আমাক ৰেটিং দিয়ক';

  @override
  String get settingsRateAppSubtitle => 'এটা চমু ৰিভিউ দি Sell-Ox-ক সমৰ্থন কৰক';

  @override
  String get settingsHelpFaqTitle => 'সহায় আৰু FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'সাধাৰণ প্ৰশ্ন আৰু খৰতকীয়া উত্তৰ';

  @override
  String get settingsHelpFooterPrompt => 'এতিয়াও সহায়ৰ প্ৰয়োজন নেকি?';

  @override
  String get settingsHelpFooterButton =>
      'এতিয়াও সহায়ৰ প্ৰয়োজন নেকি? মতামত পঠিয়াওক';

  @override
  String get settingsHelpGrievanceLabel => 'অভিযোগ বিষয়া';

  @override
  String get settingsSendFeedbackTitle => 'মতামত পঠিয়াওক';

  @override
  String get settingsSendFeedbackSubtitle =>
      'বাগ, ধাৰণা বা প্ৰশংসা আমাৰ দলৰ সৈতে শ্বেয়াৰ কৰক';

  @override
  String get settingsFeedbackCategoryLabel => 'শ্ৰেণী';

  @override
  String get settingsFeedbackCategoryBug => 'বাগ';

  @override
  String get settingsFeedbackCategoryIdea => 'ধাৰণা';

  @override
  String get settingsFeedbackCategoryPraise => 'প্ৰশংসা';

  @override
  String get settingsFeedbackCategoryOther => 'অন্যান্য';

  @override
  String get settingsFeedbackRatingLabel => 'ৰেটিং (বৈকল্পিক)';

  @override
  String get settingsFeedbackMessageHint =>
      'আপুনি কি ভাবে আমাক জনাওক (ন্যূনতম 3 আখৰ)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'অনুগ্ৰহ কৰি কমেও 3টা আখৰ লিখক।';

  @override
  String get settingsFeedbackSubmit => 'মতামত জমা দিয়ক';

  @override
  String get settingsFeedbackSuccessTitle => 'ধন্যবাদ! মতামত পোৱা গ\'ল।';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox আৰু উন্নত কৰিবলৈ আমাৰ দলে ইয়াক পৰ্যালোচনা কৰিব।';

  @override
  String get settingsFeedbackError =>
      'মতামত পঠিয়াব পৰা নগ\'ল। অনুগ্ৰহ কৰি পুনৰ চেষ্টা কৰক।';

  @override
  String get settingsFeedbackRateButton => 'Google Play-ত আমাক ৰেটিং দিয়ক';

  @override
  String get settingsFeedbackDone => 'সম্পন্ন';

  @override
  String get settingsConfirmExitTitle => 'প্ৰস্থান কৰাৰ আগতে নিশ্চিত কৰক';

  @override
  String get settingsConfirmExitSubtitle =>
      'বেক বুটাম টিপিলে নিশ্চিতকৰণ ডায়লগ দেখুৱাওক';

  @override
  String get settingsAppVersionTitle => 'এপৰ সংস্কৰণ';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox বন্ধ কৰিবনে?';

  @override
  String get settingsExitDialogBody =>
      'আপুনি এপটোৰ পৰা প্ৰস্থান কৰিব বিচাৰেনে?';

  @override
  String get settingsExitDialogDontAskAgain => 'পুনৰ নোসোধিব';

  @override
  String get settingsExitDialogConfirm => 'প্ৰস্থান';

  @override
  String get settingsMoreLanguages => 'অধিক ভাষা';

  @override
  String get settingsFaq1Q => '1. মেপ পিন আৰু গোপনীয়তা অফছেটে কেনেকৈ কাম কৰে?';

  @override
  String get settingsFaq1A =>
      'ডিফল্টভাৱে, বিজ্ঞাপনসমূহত আনুমানিক অৱস্থান অফছেট (250–600m) ব্যৱহাৰ কৰা হয় যাতে আপোনাৰ সঠিক ঘৰৰ ঠিকনা গোপনে থাকে। আপুনি ছেটিংছ → গোপনীয়তা আৰু সুৰক্ষাত বা প্ৰতিটো বিজ্ঞাপনত এই ডিফল্ট সলনি কৰিব পাৰে।';

  @override
  String get settingsFaq2Q =>
      '2. AI ফটো ড্ৰাফ্টেৰে মই কেনেকৈ বিজ্ঞাপন পোষ্ট কৰিম?';

  @override
  String get settingsFaq2A =>
      'বিক্ৰী টেবত টেপ কৰক, আপোনাৰ সামগ্ৰীৰ ফটো তোলক বা আপল\'ড কৰক, আৰু AI ড্ৰাফ্টত টেপ কৰক। Sell-Ox-এ শিৰোনাম, শ্ৰেণী, বিৱৰণ আৰু মূল্যৰ অনুমান আগবঢ়াব যিটো আপুনি প্ৰকাশ কৰাৰ আগতে পৰ্যালোচনা কৰিব পাৰে।';

  @override
  String get settingsFaq3Q =>
      '3. মই কেনেকৈ চেট কৰিম, অফাৰ দিম বা SafeMeetSpot সাক্ষাৎ নিৰ্ধাৰণ কৰিম?';

  @override
  String get settingsFaq3A =>
      'যিকোনো বিজ্ঞাপন খোলক আৰু চেটত টেপ কৰক। কথোপকথনৰ ভিতৰত আপুনি এটা নিৰ্ধাৰিত মূল্য অফাৰ পঠিয়াব পাৰে বা ওচৰৰ SafeMeetSpot ৰাজহুৱা স্থানত সাক্ষাৎ নিৰ্ধাৰণ কৰিব পাৰে।';

  @override
  String get settingsFaq4Q =>
      '4. মই মোৰ একাউণ্ট (ফোন / DigiLocker / ডিলাৰ) কেনেকৈ সত্যাপন কৰিম?';

  @override
  String get settingsFaq4A =>
      'মই → সত্যাপনলৈ যাওক। বিজ্ঞাপন পোষ্ট কৰাৰ আগতে ফোন সত্যাপন বাধ্যতামূলক। আপুনি বৈকল্পিকভাৱে DigiLocker-ৰ জৰিয়তে আপোনাৰ পৰিচয় সত্যাপন কৰিব পাৰে বা ডিলাৰ বেজৰ বাবে নথিপত্ৰ জমা দিব পাৰে।';

  @override
  String get settingsFaq5Q =>
      '5. কোনো ব্যৱহাৰকাৰী বা বিজ্ঞাপন কেনেকৈ ৰিপ\'ৰ্ট বা ব্লক কৰিম?';

  @override
  String get settingsFaq5A =>
      'বিজ্ঞাপন বা চেট থ্ৰেড মেনু (⋮) খোলক আৰু ৰিপ\'ৰ্ট বা ব্লক বাছনি কৰক। আপুনি যিকোনো সময়তে ছেটিংছ → গোপনীয়তা আৰু সুৰক্ষা → ব্লক কৰা ব্যৱহাৰকাৰীত গৈ ব্যৱহাৰকাৰীসকলক চাব আৰু আনব্লক কৰিব পাৰে।';

  @override
  String get settingsFaq6Q =>
      '6. ৰেফাৰেল ক্ৰেডিটেৰে মই বিজ্ঞাপন এটা কেনেকৈ বুষ্ট কৰিম?';

  @override
  String get settingsFaq6A =>
      'মই → ৰেফাৰ আৰু বিনামূলীয়া বুষ্টৰ পৰা আপোনাৰ আমন্ত্ৰণ ক\'ড শ্বেয়াৰ কৰক। বন্ধুসকলে যোগদান কৰি সত্যাপন কৰিলে, আপুনি মেপ আৰু ফিডত অধিক দৃশ্যমানতাৰ বাবে বিজ্ঞাপন বুষ্ট কৰিবলৈ ব্যৱহাৰযোগ্য ক্ৰেডিট অৰ্জন কৰিব।';

  @override
  String get settingsFaq7Q =>
      '7. মই মোৰ একাউণ্ট আৰু ডেটা কেনেকৈ এক্সপ\'ৰ্ট বা মচি পেলাম?';

  @override
  String get settingsFaq7A =>
      'ছেটিংছ → আপোনাৰ ডেটা আৰু একাউণ্ট চাওক। আপুনি DPDP ডেটা এক্সপ\'ৰ্টৰ অনুৰোধ কৰিব পাৰে বা DELETE লিখি আপোনাৰ একাউণ্ট স্থায়ীভাৱে মচি পেলাব পাৰে (কোনো সক্ৰিয় ডিল নাথাকিলে উপলব্ধ)।';

  @override
  String get settingsFaq8Q => '8. মই এপৰ ভাষা কেনেকৈ সলনি কৰিম?';

  @override
  String get settingsFaq8A =>
      'ইংৰাজী আৰু মালয়ালমৰ মাজত লগে লগে সলনি কৰিবলৈ ছেটিংছ → ভাষা আৰু অঞ্চল খোলক। অধিক ভাৰতীয় ভাষা শীঘ্ৰেই আহি আছে।';

  @override
  String get settingsFaq9Q =>
      '9. ব্ৰোকাৰ আৰু ডিলাৰসকলৰ বাবে কি কি সুবিধা উপলব্ধ?';

  @override
  String get settingsFaq9A =>
      'সত্যাপিত ডিলাৰসকলে অধিক সক্ৰিয় বিজ্ঞাপনৰ কোটা, মোৰ বিজ্ঞাপনৰ পৰা বেচ ড্ৰাফ্ট আপল\'ড, প্ৰ\'ফাইলত ডিলাৰ বেজ, আৰু সুশৃংখল ইনভেণ্টৰী পৰিচালনা সঁজুলি লাভ কৰে।';

  @override
  String get settingsFaq10Q =>
      '10. মই অভিযোগ বিষয়াৰ সৈতে কেনেকৈ যোগাযোগ কৰিম?';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 অনুসৰি, আপুনি আমাৰ অভিযোগ বিষয়ালৈ পোনপটীয়াকৈ $email-ত ইমেইল কৰিব পাৰে। আমি 24 ঘণ্টাৰ ভিতৰত স্বীকাৰ কৰোঁ আৰু 15 দিনৰ ভিতৰত সমাধান কৰোঁ।';
  }

  @override
  String get settingsQuietHoursIstTitle => 'শান্ত সময় (IST)';

  @override
  String get settingsQuietHoursDisabled => 'নিষ্ক্ৰিয়';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'আৰম্ভণি: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'সমাপ্তি: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode জাননীয়ে সদায় শান্ত সময় অতিক্ৰম কৰে।';
  }

  @override
  String get settingsLowDataModeTileTitle => 'কম-ডেটা ম\'ড';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'ম\'বাইল ডেটা ৰাহি কৰিবলৈ কম্পেক্ট thumb_320 ছবিৰ প্ৰিভিউ ব্যৱহাৰ কৰক।';

  @override
  String get shellExitDialogTitle => 'Sell-Ox বন্ধ কৰিব নেকি?';

  @override
  String get shellExitDialogBody => 'আপুনি এপটো বন্ধ কৰিব বিচাৰে নেকি?';

  @override
  String get shellExitDialogDontAsk => 'আকৌ নুসুধিব';

  @override
  String get shellExitDialogCancel => 'বাতিল কৰক';

  @override
  String get shellExitDialogConfirm => 'প্ৰস্থান কৰক';

  @override
  String get shellExitBackAgainHint => 'বন্ধ কৰিবলৈ আকৌ বেক বুটাম টিপক';

  @override
  String get shellModePickerTitle => 'বজাৰ ম\'ড বাছনি কৰক';

  @override
  String get shellComingSoon => 'শীঘ্ৰেই আহি আছে';

  @override
  String get shellComingSoonTag => 'শীঘ্ৰেই আহি আছে';

  @override
  String shellRadiusKmShort(int km) {
    return '$km km';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, ডিফল্ট ব্যাসাৰ্ধ $km কিলোমিটাৰ';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, শীঘ্ৰেই আহি আছে';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'বৰ্তমান ম\'ড: $modeLabel। শ্ৰেণী ম\'ড সলাবলৈ টেপ কৰক';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI সহায়ক';

  @override
  String get shellNotificationsLabel => 'অধিসূচনা';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'অধিসূচনা, $count টা অপঠিত';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label টেব';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label টেব, $count টা অপঠিত বাৰ্তা';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label টেব, সত্যাপন বা কাৰ্য বাকী আছে';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'লিষ্টিং তৈয়াৰ কৰক ($label)';
  }

  @override
  String get shellFiltersTitle => 'ফিল্টাৰ';

  @override
  String get shellFiltersReset => 'ৰিছেট কৰক';

  @override
  String shellFiltersShowCount(int count) {
    return '$count টা লিষ্টিং দেখুৱাওক';
  }

  @override
  String get shellFiltersApply => 'ফিল্টাৰ প্ৰয়োগ কৰক';

  @override
  String get shellFiltersEmpty => 'এই শ্ৰেণীৰ বাবে কোনো অতিৰিক্ত ফিল্টাৰ নাই।';

  @override
  String get shellPlotAreaLabel => 'মাটিৰ কালি';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'হয় · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'উত্তম';

  @override
  String get shellFairPriceGreat => 'উত্তম ডিল';

  @override
  String get shellFairPriceFairCompact => 'ন্যায্য';

  @override
  String get shellFairPriceFair => 'ন্যায্য মূল্য';

  @override
  String get shellFairPriceHighCompact => 'বেছি';

  @override
  String get shellFairPriceHigh => 'অলপ বেছি';

  @override
  String get shellFairPriceOverpriced => 'অত্যাধিক মূল্য';

  @override
  String get shellFairPriceUnknownCompact => 'আনুমানিক নাই';

  @override
  String get shellFairPriceUnknown => 'কোনো আনুমানিক মূল্য নাই';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'ন্যায্য মূল্যৰ সিদ্ধান্ত: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'আপডেট প্ৰয়োজন';

  @override
  String get shellForceUpdateBody =>
      'এপটো ব্যৱহাৰ কৰি থাকিবলৈ অনুগ্ৰহ কৰি Google Play ত Sell-Ox শেহতীয়া সংস্কৰণলৈ আপডেট কৰক।';

  @override
  String get shellForceUpdateButton => 'Google Play ত আপডেট কৰক';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'শেহতীয়া সংস্কৰণ: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'মুঠ $price';
  }

  @override
  String get shellWatchlistRemove => 'ৱাচলিষ্টৰ পৰা আঁতৰাওক';

  @override
  String get shellWatchlistAdd => 'ৱাচলিষ্টত সংৰক্ষণ কৰক';

  @override
  String get shellListingReserved => 'সংৰক্ষিত';

  @override
  String shellOfflineUpdatedAge(String age) {
    return 'আপডেট কৰা হৈছে $age';
  }

  @override
  String get shellPricePinWithBoundary => 'মাটিৰ সীমাসহ';

  @override
  String get shellPricePinPromoted => 'প্ৰচাৰিত';

  @override
  String get shellSafetyReport => 'ৰিপ\'ৰ্ট কৰক';

  @override
  String get shellSafetyDismissTooltip => 'সতৰ্কবাণী বন্ধ কৰক';

  @override
  String get shellSafetyPrefixInfo => 'সুৰক্ষা পৰামৰ্শ';

  @override
  String get shellSafetyPrefixWarning => 'সুৰক্ষা সাৱধানতা';

  @override
  String get shellSafetyPrefixDanger => 'সুৰক্ষা সতৰ্কবাণী';

  @override
  String get shellSelectOptionPlaceholder => 'বিকল্প বাছনি কৰক';

  @override
  String get shellSelectDatePlaceholder => 'তাৰিখ বাছনি কৰক';

  @override
  String get shellAiSuggestedBadge => 'AI পৰামৰ্শিত';

  @override
  String get shellSearchEllipsisHint => 'সন্ধান কৰক...';

  @override
  String get shellReferralPrompt => 'ৰেফাৰেল ক\'ড আছে নেকি?';

  @override
  String get shellReferralCodeLabel => 'ৰেফাৰেল ক\'ড';

  @override
  String get verificationAppBarTitle => 'সত্যাপন আৰু বিশ্বাস';

  @override
  String get verificationRequiredForSellBanner =>
      'লিষ্টিং প্ৰকাশ কৰিবলৈ আৰু চেট আৰম্ভ কৰিবলৈ আপোনাৰ ম\'বাইল নম্বৰ এবাৰ সত্যাপন কৰক।';

  @override
  String get verificationTrustScoreTitle => 'বিশ্বাস স্ক\'ৰ';

  @override
  String get verificationUnlockedTitle => 'আনলক কৰা সুবিধাসমূহ';

  @override
  String get verificationUnlockedPhone =>
      '20 টা লিষ্টিং প্ৰকাশ কৰক · চেট আৰম্ভ কৰক · ৰিড-অ\'নলি PAT তৈয়াৰ কৰক';

  @override
  String get verificationUnlockedBasic =>
      'ব্ৰাউজ আৰু সংৰক্ষণ কৰক (বিক্ৰী আৰু চেট কৰিবলৈ ফোন সত্যাপন কৰক)';

  @override
  String get verificationPhoneTitle => 'ম\'বাইল নম্বৰ';

  @override
  String get verificationPhoneSubtitle =>
      'বিক্ৰী আৰু বাৰ্তালাপৰ বাবে প্ৰয়োজনীয় (Google ব্যৱহাৰকাৰীৰ বাবে OTP লিংক)';

  @override
  String get verificationVerifyPhoneCta => 'ফোন সত্যাপন কৰক';

  @override
  String get verificationEmailTitle => 'ইমেইল ঠিকনা';

  @override
  String get verificationEmailSubtitle =>
      '+5 বিশ্বাস স্ক\'ৰ আৰু একাউণ্ট পুনৰুদ্ধাৰ';

  @override
  String get verificationVerifyEmailCta => 'OTP ৰ জৰিয়তে ইমেইল সত্যাপন কৰক';

  @override
  String get verificationGovtIdTitle => 'চৰকাৰী পৰিচয়পত্ৰ (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / পাছপ\'ৰ্ট (+20 বিশ্বাস স্ক\'ৰ)। মূল ID কেতিয়াও সংৰক্ষণ কৰা নহয়।';

  @override
  String get verificationDealerGstTitle => 'ডিলাৰ GST';

  @override
  String get verificationDealerGstSubtitle =>
      'প্ৰ\' ষ্ট\'ৰফ্ৰণ্ট বেজ আৰু 200 টা সক্ৰিয় লিষ্টিং সীমা';

  @override
  String get verificationPhase3ComingSoon => 'পৰ্যায় 3 ত আহি আছে';

  @override
  String get verificationStatusVerified => 'সত্যাপিত';

  @override
  String get verificationStatusPending => 'বাকী আছে';

  @override
  String get verificationStatusRejected => 'নাকচ কৰা হ\'ল';

  @override
  String get verificationStatusUnverified => 'সত্যাপিত নহয়';

  @override
  String get verificationSendOtp => 'OTP পঠিয়াওক';

  @override
  String get verificationVerifyOtp => 'ক\'ড সত্যাপন কৰক';

  @override
  String get verificationOtpHint => '6-অংকৰ OTP';

  @override
  String verificationResendIn(int sec) {
    return '$sec ছেকেণ্ডত আকৌ পঠিয়াওক';
  }

  @override
  String get verificationResend => 'OTP আকৌ পঠিয়াওক';

  @override
  String get verificationEmailVerifiedSuccess => 'ইমেইল সফলতাৰে সত্যাপিত হ\'ল!';

  @override
  String get verificationPhoneVerifiedSuccess => 'ফোন নম্বৰ সত্যাপিত হ\'ল!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$count টা চেষ্টা বাকী আছে';
  }

  @override
  String get verificationKycStartError =>
      'KYC সত্যাপন আৰম্ভ কৰিব পৰা নগ\'ল। অনুগ্ৰহ কৰি আকৌ চেষ্টা কৰক।';

  @override
  String get verificationKycBrowserError =>
      'সত্যাপন ব্ৰাউজাৰ খুলিব পৰা নগ\'ল। অনুগ্ৰহ কৰি আকৌ চেষ্টা কৰক।';

  @override
  String get verificationManualReviewSubmitted =>
      'সত্যাপনৰ অনুৰোধ দাখিল কৰা হ\'ল — পৰ্যালোচনাধীন। অনুমোদিত হ\'লেই আপোনাক জনোৱা হ\'ব।';

  @override
  String get verificationDealerSubmitted =>
      'ডিলাৰ সত্যাপন দাখিল কৰা হ\'ল — পৰ্যালোচনাধীন।';

  @override
  String get verificationDealerResubmit => 'আকৌ দাখিল কৰক';

  @override
  String get verificationDealerVerifyCta => 'ডিলাৰ হিচাপে সত্যাপন কৰক';

  @override
  String get verificationRetry => 'আকৌ চেষ্টা কৰক';

  @override
  String get verificationChangeEmail => 'ইমেইল সলাওক';

  @override
  String get verificationChangeNumber => 'নম্বৰ সলাওক';

  @override
  String get verificationDealerSheetTitle => 'ডিলাৰ GST / RERA সত্যাপন';

  @override
  String get verificationDealerSheetSubtitle =>
      'প্ৰ\' ষ্ট\'ৰফ্ৰণ্ট বেজ আৰু অধিক লিষ্টিং সীমা আনলক কৰিবলৈ আপোনাৰ ব্যৱসায়ৰ বিৱৰণ দাখিল কৰক।';

  @override
  String get verificationDealerBusinessNameLabel => 'ব্যৱসায়ৰ নাম *';

  @override
  String get verificationDealerBusinessNameHint => 'যেনে: Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (ঐচ্ছিক)';

  @override
  String get verificationDealerGstinHelper =>
      '15-আখৰৰ GSTIN ফৰ্মেট (যেনে: 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA পঞ্জীয়ন ID (ঐচ্ছিক)';

  @override
  String get verificationDealerSubmitting => 'দাখিল কৰা হৈছে...';

  @override
  String get verificationDealerSubmitCta => 'সত্যাপনৰ বাবে দাখিল কৰক';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ড্ৰাইভিং লাইচেন্স';

  @override
  String get verificationDocPassport => 'পাছপ\'ৰ্ট';

  @override
  String get verificationIdVerifiedBadge => 'ID সত্যাপিত';

  @override
  String get verificationGovtIdSemantic => 'চৰকাৰী পৰিচয়পত্ৰ KYC সত্যাপন';

  @override
  String get verificationGovtIdCardTitle => 'চৰকাৰী পৰিচয়পত্ৰ KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox এ কেতিয়াও মূল আধাৰ বা PAN নম্বৰ সংগ্ৰহ বা সংৰক্ষণ নকৰে। বাহ্যিক ট\'কেনাইজড KYC ছেছনৰ জৰিয়তে সত্যাপন সম্পন্ন হয়।';

  @override
  String get verificationMaskedIdLabel => 'মাস্কড ID';

  @override
  String get verificationTokenRefLabel => 'ট\'কেন ৰেফাৰেন্স';

  @override
  String get verificationResumeKycSession =>
      'ট\'কেনাইজড KYC ছেছন পুনৰ আৰম্ভ কৰক';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc ৰ জৰিয়তে সত্যাপন কৰক';
  }
}
