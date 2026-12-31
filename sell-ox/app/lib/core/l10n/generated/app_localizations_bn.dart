// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Bengali Bangla (`bn`).
class AppLocalizationsBn extends AppLocalizations {
  AppLocalizationsBn([String locale = 'bn']) : super(locale);

  @override
  String get appTitle => 'Sell-Ox';

  @override
  String get appTagline => 'স্থানীয় ম্যাপ-ফার্স্ট মার্কেটপ্লেস';

  @override
  String get languageEnglish => 'English';

  @override
  String get languageMalayalam => 'മലയാളം';

  @override
  String get navExplore => 'খুঁজুন';

  @override
  String get navBrowse => 'ব্রাউজ';

  @override
  String get navSell => 'বিক্রি';

  @override
  String get navDeals => 'ডিল';

  @override
  String get navMe => 'আমি';

  @override
  String get modeAll => 'সব আইটেম';

  @override
  String get modeRealEstate => 'রিয়েল এস্টেট';

  @override
  String get modeMotors => 'যানবাহন';

  @override
  String get modeGadgets => 'মোবাইল ও গ্যাজেট';

  @override
  String get modeAppliances => 'গৃহস্থালী যন্ত্রপাতি';

  @override
  String get modeFurniture => 'আসবাব ও ঘর';

  @override
  String get modeFashion => 'ফ্যাশন ও লাইফস্টাইল';

  @override
  String get modeHobbies => 'শখ, বই ও খেলাধুলা';

  @override
  String get modePets => 'পোষা প্রাণী ও সামগ্রী';

  @override
  String get modeCommercial => 'বাণিজ্যিক ও শিল্প';

  @override
  String get modeFree => 'বিনামূল্যে';

  @override
  String get actionRetry => 'আবার চেষ্টা করুন';

  @override
  String get actionCancel => 'বাতিল';

  @override
  String get actionConfirm => 'নিশ্চিত করুন';

  @override
  String get actionSave => 'সংরক্ষণ';

  @override
  String get actionApply => 'প্রয়োগ করুন';

  @override
  String get actionReset => 'সব রিসেট';

  @override
  String get actionClose => 'বন্ধ';

  @override
  String get actionBack => 'পেছনে';

  @override
  String get actionNext => 'পরবর্তী';

  @override
  String get actionContinue => 'চালিয়ে যান';

  @override
  String get actionSearch => 'খুঁজুন';

  @override
  String get actionFilter => 'ফিল্টার';

  @override
  String get actionSort => 'সাজান';

  @override
  String get actionShare => 'শেয়ার';

  @override
  String get actionReport => 'রিপোর্ট';

  @override
  String get actionApprove => 'অনুমোদন';

  @override
  String get actionReject => 'প্রত্যাখ্যান';

  @override
  String get actionListView => 'তালিকা ভিউ';

  @override
  String get actionMapView => 'মানচিত্র ভিউ';

  @override
  String get searchPlaceholder =>
      'খুঁজুন \'activa kazhakootam\' বা \'വീട് കഴക്കൂട്ടം\'';

  @override
  String get searchThisArea => 'এই এলাকায় খুঁজুন';

  @override
  String get verdictGreatDeal => 'দারুণ ডিল';

  @override
  String get verdictFairPrice => 'ন্যায্য দাম';

  @override
  String get verdictAboveMarket => 'বাজারের চেয়ে বেশি';

  @override
  String get verdictOverpriced => 'অতিরিক্ত দাম';

  @override
  String get verdictUnknown => 'অনুমান নেই';

  @override
  String get badgePromoted => 'প্রমোটেড';

  @override
  String get badgeVerified => 'যাচাইকৃত';

  @override
  String get badgeTakenInApp => 'Sell-Ox-এ তোলা ছবি';

  @override
  String get badgeNegotiable => 'আলোচনা সাপেক্ষ';

  @override
  String get priceFree => 'ফ্রি';

  @override
  String get pricePerMonthSuffix => '/মাস';

  @override
  String get pricePerCentSuffix => '/সেন্ট';

  @override
  String get pricePerSqftSuffix => '/বর্গফুট';

  @override
  String get pricePerAcreSuffix => '/একর';

  @override
  String distanceMeters(int meters) {
    return '$meters মি.';
  }

  @override
  String distanceKilometers(String km) {
    return '$km KM';
  }

  @override
  String radiusKilometersLabel(int km) {
    return '$km KM ব্যাসার্ধ';
  }

  @override
  String approximateAreaHint(int meters) {
    return 'আনুমানিক এলাকা (~$meters মি.)';
  }

  @override
  String listingsInViewCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'দৃশ্যমান $countটি লিস্টিং',
      one: 'দৃশ্যমান 1টি লিস্টিং',
      zero: 'দৃশ্যমান কোনো লিস্টিং নেই',
    );
    return '$_temp0';
  }

  @override
  String get timeJustNow => 'এইমাত্র';

  @override
  String timeMinutesAgo(int minutes) {
    return '$minutesমি. আগে';
  }

  @override
  String timeHoursAgo(int hours) {
    return '$hoursঘণ্টা আগে';
  }

  @override
  String timeDaysAgo(int days) {
    return '$daysদিন আগে';
  }

  @override
  String get statusOfflineBanner =>
      'আপনি অফলাইনে আছেন। ক্যাশ করা লিস্টিং দেখানো হচ্ছে।';

  @override
  String get errorGeneric =>
      'কিছু একটা ভুল হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';

  @override
  String get errorNetwork =>
      'সংযোগ করা যায়নি। আপনার ইন্টারনেট সংযোগ পরীক্ষা করুন।';

  @override
  String get errorUnauthorized => 'চালিয়ে যেতে অনুগ্রহ করে সাইন ইন করুন।';

  @override
  String get errorNotFound => 'অনুরোধকৃত আইটেমটি পাওয়া যায়নি।';

  @override
  String get errorRateLimited =>
      'অনেক বেশি অনুরোধ। অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করুন।';

  @override
  String get splashContinueOffline => 'অফলাইনে চালিয়ে যান';

  @override
  String get splashContinueAsGuest => 'অতিথি হিসেবে চালিয়ে যান';

  @override
  String get splashTakingLonger =>
      'সংযোগ হতে স্বাভাবিকের চেয়ে বেশি সময় লাগছে';

  @override
  String get forceUpdateTitle => 'আপডেট প্রয়োজন';

  @override
  String get forceUpdateBody =>
      'মার্কেটপ্লেস নিরাপদে ব্যবহার চালিয়ে যেতে Sell-Ox-এর নতুন সংস্করণ প্রয়োজন।';

  @override
  String get forceUpdateButton => 'অ্যাপ আপডেট করুন';

  @override
  String get suspendedTitle => 'অ্যাকাউন্ট স্থগিত';

  @override
  String get suspendedBody =>
      'আপনার অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে। এটি ভুল বলে মনে হলে আমাদের অভিযোগ কর্মকর্তার সাথে যোগাযোগ করুন।';

  @override
  String get suspendedContactGrievance => 'অভিযোগ কর্মকর্তার সাথে যোগাযোগ করুন';

  @override
  String get suspendedBackToGuest => 'অতিথি হিসেবে ব্রাউজ করুন';

  @override
  String get onboardingSkip => 'এড়িয়ে যান';

  @override
  String get onboardingLanguageTitle => 'আপনার ভাষা বেছে নিন';

  @override
  String get onboardingLanguageSubtitle =>
      'আপনি সেটিংসে যেকোনো সময় এটি পরিবর্তন করতে পারেন।';

  @override
  String get onboardingLocationTitle => 'আপনার কাছাকাছি লিস্টিং খুঁজুন';

  @override
  String get onboardingLocationSubtitle =>
      'শুধুমাত্র ব্যবহারের সময় লোকেশন আপনার চারপাশের 5–15 KM-এর মধ্যে লিস্টিং দেখায়। ব্যাকগ্রাউন্ডে কখনও ট্র্যাক করা হয় না।';

  @override
  String get onboardingAllowLocation => 'লোকেশন অনুমতি দিন';

  @override
  String get onboardingUseDefaultArea => 'ডিফল্ট শহর ব্যবহার করুন (Bengaluru)';

  @override
  String get onboardingLocalitySearchHint =>
      'শহর বা এলাকা খুঁজুন (যেমন: Bengaluru, Kochi)';

  @override
  String get onboardingLocationDenied =>
      'লোকেশন অনুমতি দেওয়া হয়নি। নিচে আপনার শহর বেছে নিন বা ডিফল্ট এলাকা দিয়ে চালিয়ে যান।';

  @override
  String get onboardingLocationOpenSettings => 'অ্যাপ সেটিংস খুলুন';

  @override
  String get onboardingLocationOffline =>
      'অফলাইন — দ্রুত কেরালা এলাকাগুলো দেখানো হয়েছে';

  @override
  String get onboardingLocationEmpty =>
      'কোনো মিলযুক্ত এলাকা পাওয়া যায়নি। \'Bengaluru\', \'Mumbai\' বা \'Kochi\' চেষ্টা করুন।';

  @override
  String get onboardingModesTitle => 'আপনি আজ কী খুঁজছেন?';

  @override
  String get onboardingModesSubtitle =>
      'আপনার হোম স্ক্রিন সাজাতে এক বা একাধিক বিভাগ বেছে নিন।';

  @override
  String get onboardingAiTitle => 'আপনার AI সহকারী যুক্ত করুন';

  @override
  String get onboardingAiSubtitle =>
      'MCP-এর মাধ্যমে Claude, Gemini, ChatGPT বা Cursor থেকে লিস্টিং খুঁজুন, দাম তুলনা করুন ও অ্যালার্ট পান।';

  @override
  String get onboardingSignInConnectAi => 'সাইন ইন করে AI যুক্ত করুন';

  @override
  String get onboardingStartExploring => 'খোঁজা শুরু করুন';

  @override
  String get authSignInTitle => 'Sell-Ox-এ সাইন ইন করুন';

  @override
  String get authSignInSubtitle =>
      'চালিয়ে যেতে আপনার ফোন নম্বর বা Google দিয়ে যাচাই করুন।';

  @override
  String get authReasonDeals =>
      'নম্বর শেয়ার না করেই নিরাপদে চ্যাট করতে সাইন ইন করুন।';

  @override
  String get authReasonSell => 'লিস্টিং পোস্ট করতে আপনার নম্বর যাচাই করুন।';

  @override
  String get authReasonDefault =>
      'আইটেম সংরক্ষণ, চ্যাট ও অফার দিতে সাইন ইন করুন।';

  @override
  String get authMobileNumberLabel => 'মোবাইল নম্বর';

  @override
  String get authMobileNumberHint => '10-অঙ্কের মোবাইল নম্বর';

  @override
  String get authMobileNumberInvalid => 'একটি বৈধ মোবাইল নম্বর লিখুন।';

  @override
  String get authSendOtp => '6-অঙ্কের OTP পাঠান';

  @override
  String get authSendingOtp => 'কোড পাঠানো হচ্ছে...';

  @override
  String get authOr => 'অথবা';

  @override
  String get authContinueWithGoogle => 'Google দিয়ে চালিয়ে যান';

  @override
  String get authGoogleUnavailable =>
      'এই বিল্ডে Google Sign-In কনফিগার করা নেই।';

  @override
  String get authDpdpNotice =>
      'চালিয়ে যাওয়ার মাধ্যমে আপনি Sell-Ox-এর শর্তাবলী ও গোপনীয়তা নীতিতে (DPDP Act সম্মত) সম্মত হচ্ছেন।';

  @override
  String get authOtpTitle => 'আপনার নম্বর যাচাই করুন';

  @override
  String authOtpSentTo(String phone) {
    return '$phone-এ পাঠানো 6-অঙ্কের কোডটি লিখুন';
  }

  @override
  String get authOtpVerifyButton => 'যাচাই করে চালিয়ে যান';

  @override
  String get authOtpVerifying => 'যাচাই হচ্ছে...';

  @override
  String authOtpResendIn(int seconds) {
    return '$secondsসে.-এ আবার OTP পাঠান';
  }

  @override
  String get authOtpResendButton => 'OTP আবার পাঠান';

  @override
  String authOtpExpiresIn(String time) {
    return '$time-এ কোডের মেয়াদ শেষ';
  }

  @override
  String get authOtpExpired =>
      'OTP-এর মেয়াদ শেষ হয়েছে। অনুগ্রহ করে নতুন কোডের অনুরোধ করুন।';

  @override
  String get authOtpInvalid => 'ভুল কোড। অনুগ্রহ করে আবার চেষ্টা করুন।';

  @override
  String authOtpInvalidAttempts(int remaining) {
    return 'ভুল কোড। $remainingটি চেষ্টা বাকি।';
  }

  @override
  String authOtpTooManyAttempts(int seconds) {
    return 'অনেক বেশি OTP চেষ্টা হয়েছে। $secondsসে. পরে আবার চেষ্টা করুন বা Google ব্যবহার করুন।';
  }

  @override
  String get authUseGoogleInstead => 'এর পরিবর্তে Google Sign-In ব্যবহার করুন';

  @override
  String get authNoInternet => 'ইন্টারনেট সংযোগ নেই। সাইন ইন করতে সংযোগ করুন।';

  @override
  String get placeholderComingSoon => 'এই পর্বে শীঘ্রই আসছে।';

  @override
  String get navExploreSemantic => 'খুঁজুন মানচিত্র ট্যাব';

  @override
  String get navBrowseSemantic => 'ব্রাউজ তালিকা ট্যাব';

  @override
  String get navSellSemantic => 'লিস্টিং তৈরি করুন (বিক্রি)';

  @override
  String get navDealsSemantic => 'ডিল ট্যাব';

  @override
  String get navMeSemantic => 'আমি প্রোফাইল ট্যাব';

  @override
  String get actionEdit => 'সম্পাদনা';

  @override
  String get actionDelete => 'মুছুন';

  @override
  String get actionViewAll => 'সব দেখুন';

  @override
  String get actionChat => 'চ্যাট';

  @override
  String get actionMakeOffer => 'অফার করুন';

  @override
  String get actionClear => 'মুছুন';

  @override
  String get actionDone => 'সম্পন্ন';

  @override
  String get actionCopy => 'কপি';

  @override
  String get actionCopied => 'কপি হয়েছে';

  @override
  String get actionSignIn => 'সাইন ইন';

  @override
  String get actionSignOut => 'সাইন আউট';

  @override
  String get statusLoading => 'লোড হচ্ছে...';

  @override
  String get statusEmpty => 'এখনও দেখানোর কিছু নেই';

  @override
  String get statusOfflineShort => 'অফলাইন';

  @override
  String get statusDraft => 'খসড়া';

  @override
  String get statusSold => 'বিক্রিত';

  @override
  String get statusReserved => 'সংরক্ষিত';

  @override
  String get statusExpired => 'মেয়াদোত্তীর্ণ';

  @override
  String dealsUnreadCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$countটি অপঠিত বার্তা',
      one: '1টি অপঠিত বার্তা',
      zero: 'কোনো অপঠিত বার্তা নেই',
    );
    return '$_temp0';
  }

  @override
  String pendingActionsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$countটি মুলতুবি অনুমোদন',
      one: '1টি মুলতুবি অনুমোদন',
      zero: 'কোনো মুলতুবি অনুমোদন নেই',
    );
    return '$_temp0';
  }

  @override
  String photosCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$countটি ছবি',
      one: '1টি ছবি',
      zero: 'কোনো ছবি নেই',
    );
    return '$_temp0';
  }

  @override
  String get agentActionsTitle => 'AI অ্যাকশন অনুমোদন';

  @override
  String get agentActionsSubtitle =>
      'আপনার যুক্ত AI সহকারীর অনুরোধ করা অ্যাকশনগুলো পর্যালোচনা ও অনুমোদন করুন।';

  @override
  String get assistantTitle => 'Sell-Ox সহকারী';

  @override
  String get assistantSubtitle =>
      'লিস্টিং খুঁজতে, দাম তুলনা করতে বা অ্যালার্ট সেট করতে ইংরেজি বা মালায়ালামে জিজ্ঞাসা করুন।';

  @override
  String get searchImageTitle => 'ভিজ্যুয়াল অনুসন্ধান';

  @override
  String get searchImageSubtitle =>
      'কাছাকাছি অনুরূপ লিস্টিং খুঁজতে ছবি তুলুন বা বেছে নিন।';

  @override
  String get sellVerifyPhonePrompt =>
      'লিস্টিং পোস্ট করার আগে আপনার ফোন নম্বর যাচাই করুন।';

  @override
  String get offerTitle => 'অফার';

  @override
  String get offerSendTitle => 'একটি অফার করুন';

  @override
  String get offerCounterTitle => 'পাল্টা অফার';

  @override
  String get offerAmountLabel => 'অফারের পরিমাণ (₹)';

  @override
  String get offerAmountHint => 'আপনার অফারের দাম লিখুন';

  @override
  String get offerAmountInvalid => 'একটি বৈধ অফারের পরিমাণ লিখুন।';

  @override
  String get offerMessageHint => 'বিক্রেতার জন্য ঐচ্ছিক নোট';

  @override
  String get offerSubmitButton => 'অফার পাঠান';

  @override
  String get offerCounterButton => 'পাল্টা অফার';

  @override
  String get offerAcceptButton => 'অফার গ্রহণ করুন';

  @override
  String get offerRejectButton => 'অফার প্রত্যাখ্যান করুন';

  @override
  String get offerWithdrawButton => 'অফার প্রত্যাহার করুন';

  @override
  String get offerStatusPending => 'মুলতুবি';

  @override
  String get offerStatusAccepted => 'গৃহীত';

  @override
  String get offerStatusRejected => 'প্রত্যাখ্যাত';

  @override
  String get offerStatusCountered => 'পাল্টা অফার';

  @override
  String get offerStatusWithdrawn => 'প্রত্যাহার করা হয়েছে';

  @override
  String get offerStatusExpired => 'মেয়াদোত্তীর্ণ';

  @override
  String offerExpiresIn(String time) {
    return '$time-এ অফারের মেয়াদ শেষ';
  }

  @override
  String get offerSentConfirmation => 'বিক্রেতার কাছে অফার পাঠানো হয়েছে।';

  @override
  String get offerAcceptedConfirmation =>
      'অফার গৃহীত হয়েছে। চ্যাটে নিরাপদে পিকআপের সমন্বয় করুন।';

  @override
  String get offerEmptyState => 'এখনও কোনো অফার নেই।';

  @override
  String get fairPriceTitle => 'ন্যায্য দামের অনুমান';

  @override
  String fairPriceRangeLabel(String low, String high) {
    return 'সাধারণ পরিসীমা: $low – $high';
  }

  @override
  String fairPriceMedianLabel(String median) {
    return 'বাজারের গড়: $median';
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
      other: '$countটি তুলনামূলক লিস্টিংয়ের ভিত্তিতে',
      one: '1টি তুলনামূলক লিস্টিংয়ের ভিত্তিতে',
      zero: 'কোনো তুলনামূলক লিস্টিং নেই',
    );
    return '$_temp0';
  }

  @override
  String get fairPriceInsufficientData =>
      'নির্ভরযোগ্য অনুমানের জন্য কাছাকাছি পর্যাপ্ত ডেটা নেই।';

  @override
  String get fairPriceDisclaimer =>
      'অনুমানগুলো কাছাকাছি সাম্প্রতিক অনুরূপ লিস্টিংয়ের ভিত্তিতে তৈরি এবং অবস্থাভেদে ভিন্ন হতে পারে।';

  @override
  String fairPriceBelowMedianPercent(int percent) {
    return 'বাজারের গড়ের চেয়ে $percent% কম';
  }

  @override
  String fairPriceAboveMedianPercent(int percent) {
    return 'বাজারের গড়ের চেয়ে $percent% বেশি';
  }

  @override
  String get assistantInputHint =>
      'ইংরেজি বা মালায়ালামে যেকোনো কিছু জিজ্ঞাসা করুন...';

  @override
  String get assistantSendSemantic => 'সহকারীর কাছে বার্তা পাঠান';

  @override
  String get assistantThinking => 'ভাবছি...';

  @override
  String get assistantClearChat => 'চ্যাট মুছুন';

  @override
  String get assistantError =>
      'সহকারী এই মুহূর্তে উত্তর দিতে পারেনি। অনুগ্রহ করে আবার চেষ্টা করুন।';

  @override
  String get assistantWelcome =>
      'হাই! আমি কাছাকাছি লিস্টিং খুঁজতে, ন্যায্য দাম যাচাই করতে বা আপনার জন্য অ্যালার্ট সেট করতে পারি।';

  @override
  String get assistantSuggestionNearby => 'কাছাকাছি স্কুটার খুঁজুন';

  @override
  String get assistantSuggestionFairPrice => 'এই দাম কি ন্যায্য?';

  @override
  String get assistantSuggestionAlert => 'দাম কমলে আমাকে জানান';

  @override
  String assistantResultsCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$countটি মিলযুক্ত লিস্টিং পাওয়া গেছে',
      one: '1টি মিলযুক্ত লিস্টিং পাওয়া গেছে',
      zero: 'কোনো মিলযুক্ত লিস্টিং পাওয়া যায়নি',
    );
    return '$_temp0';
  }

  @override
  String get agentActionStatusPending => 'অনুমোদনের অপেক্ষায়';

  @override
  String get agentActionStatusApproved => 'অনুমোদিত';

  @override
  String get agentActionStatusRejected => 'প্রত্যাখ্যাত';

  @override
  String get agentActionStatusExpired => 'মেয়াদোত্তীর্ণ';

  @override
  String get agentActionStatusExecuted => 'সম্পন্ন';

  @override
  String get agentActionConfirmApprove => 'এই AI অ্যাকশনটি অনুমোদন করবেন?';

  @override
  String get agentActionConfirmReject => 'এই AI অ্যাকশনটি প্রত্যাখ্যান করবেন?';

  @override
  String get agentActionEmpty =>
      'আপনার অনুমোদনের অপেক্ষায় কোনো AI অ্যাকশন নেই।';

  @override
  String agentActionRequestedBy(String clientName) {
    return 'অনুরোধকারী: $clientName';
  }

  @override
  String agentActionExpiresIn(String time) {
    return '$time-এ মেয়াদ শেষ';
  }

  @override
  String get agentActionHitlNotice =>
      'যুক্ত AI সহকারীদের রাইট অ্যাকশনের জন্য সবসময় আপনার ম্যানুয়াল অনুমোদন প্রয়োজন।';

  @override
  String get boostTitle => 'লিস্টিং বুস্ট করুন';

  @override
  String get boostSubtitle =>
      'প্রমোটেড অবস্থানের মাধ্যমে কাছাকাছি আরও ক্রেতার কাছে পৌঁছান।';

  @override
  String get boostPlan3Days => '3-দিনের বুস্ট';

  @override
  String get boostPlan7Days => '7-দিনের বুস্ট';

  @override
  String get boostPlanTop7Days => 'শীর্ষ স্থান (7 দিন)';

  @override
  String get boostCheckoutCta => 'পেমেন্টে এগিয়ে যান';

  @override
  String get boostActiveLabel => 'বুস্ট সক্রিয়';

  @override
  String boostExpiresOn(String date) {
    return 'বুস্ট শেষ হবে $date';
  }

  @override
  String get boostFairnessCapNote =>
      'ন্যায্যতা সীমা: প্রতি পেজে সর্বোচ্চ 2টি প্রমোটেড লিস্টিং।';

  @override
  String get nudgePriceDropTitle => 'প্রস্তাবিত দাম কমানো';

  @override
  String nudgePriceDropBody(String suggestedPrice) {
    return 'কাছাকাছি আরও ক্রেতা আকর্ষণ করতে আপনার দাম $suggestedPrice-এ কমান।';
  }

  @override
  String get nudgePriceDropApply => 'দাম প্রয়োগ করুন';

  @override
  String get nudgePriceDropDismiss => 'বাদ দিন';

  @override
  String get scamShieldTitle => 'প্রতারণা সুরক্ষা সতর্কতা';

  @override
  String get scamShieldBannerBody =>
      'Sell-Ox-এ নিরাপদ থাকুন। আইটেম দেখার আগে কখনও অগ্রিম টাকা দেবেন না বা OTP শেয়ার করবেন না।';

  @override
  String get scamShieldOffPlatformPayment =>
      'অ্যাপের বাইরে বা সন্দেহজনক লিংকের মাধ্যমে পেমেন্ট করার অনুরোধ সম্পর্কে সতর্ক থাকুন।';

  @override
  String get scamShieldOtpWarning =>
      'কারও সাথে কখনও আপনার OTP, UPI PIN বা ব্যাংক বিবরণ শেয়ার করবেন না।';

  @override
  String get scamShieldAdvanceWarning =>
      'অযাচাইকৃত আইটেমের জন্য অগ্রিম জামানত বা কুরিয়ার ফি পাঠানো এড়িয়ে চলুন।';

  @override
  String get scamShieldReportButton => 'সন্দেহজনক কার্যকলাপ রিপোর্ট করুন';

  @override
  String get scamShieldSafetyTipsButton => 'নিরাপত্তা টিপস';

  @override
  String get scamShieldDismissButton => 'বুঝেছি';

  @override
  String get quietHoursTitle => 'নীরব সময়';

  @override
  String get quietHoursSubtitle =>
      'আপনার বিশ্রামের সময় অ-জরুরি বিজ্ঞপ্তি মিউট রাখুন।';

  @override
  String get quietHoursToggleLabel => 'নীরব সময় চালু করুন';

  @override
  String get quietHoursStartLabel => 'শুরুর সময়';

  @override
  String get quietHoursEndLabel => 'শেষের সময়';

  @override
  String quietHoursActiveHint(String time) {
    return '$time পর্যন্ত বিজ্ঞপ্তি মিউট থাকবে';
  }

  @override
  String get quietHoursSaved => 'নীরব সময় আপডেট হয়েছে।';

  @override
  String get lowDataModeTitle => 'লো-ডেটা মোড';

  @override
  String get lowDataModeSubtitle => 'ধীর সংযোগে মোবাইল ডেটা ব্যবহার কমান।';

  @override
  String get lowDataModeToggleLabel => 'লো-ডেটা মোড চালু করুন';

  @override
  String get lowDataModeDescription =>
      'কম রেজোলিউশনের ছবি লোড করে, ভিডিও অটোপ্লে বন্ধ রাখে এবং ম্যাপ টাইল বেশি সময় ক্যাশ করে।';

  @override
  String get oauthClientsTitle => 'যুক্ত AI সহকারী';

  @override
  String get oauthClientsSubtitle =>
      'আপনার Sell-Ox অ্যাকাউন্টের সাথে যুক্ত বাহ্যিক অ্যাপগুলো পরিচালনা করুন।';

  @override
  String get oauthClientsEmpty => 'এখনও কোনো AI সহকারী যুক্ত হয়নি।';

  @override
  String get oauthClientDisconnect => 'সংযোগ বিচ্ছিন্ন';

  @override
  String oauthClientDisconnectConfirm(String clientName) {
    return '$clientName-এর সংযোগ বিচ্ছিন্ন করবেন? এটি সাথে সাথে আপনার অ্যাকাউন্টে অ্যাক্সেস হারাবে।';
  }

  @override
  String oauthClientLastUsed(String time) {
    return 'সর্বশেষ ব্যবহৃত $time';
  }

  @override
  String get oauthScopeWriteBadge => 'রাইট অ্যাক্সেস';

  @override
  String get oauthScopeListingsWrite => 'লিস্টিং খসড়া ও সম্পাদনা';

  @override
  String get oauthScopeOffersWrite => 'অফার তৈরি';

  @override
  String get oauthScopeAlertsWrite => 'অ্যালার্ট পরিচালনা';

  @override
  String get videoTitle => 'ছোট ভিডিও';

  @override
  String get videoAddButton => 'ছোট ভিডিও যোগ করুন';

  @override
  String get videoRecordButton => 'ভিডিও রেকর্ড করুন';

  @override
  String get videoPickButton => 'গ্যালারি থেকে বেছে নিন';

  @override
  String videoDurationLimitHint(int seconds) {
    return 'সর্বোচ্চ $secondsসে. ছোট ভিডিও';
  }

  @override
  String get videoUploading => 'ভিডিও আপলোড হচ্ছে...';

  @override
  String get videoProcessing => 'ভিডিও প্রক্রিয়াকরণ হচ্ছে...';

  @override
  String get videoReady => 'ভিডিও প্রস্তুত';

  @override
  String get videoRemoveButton => 'ভিডিও সরান';

  @override
  String get videoPlaySemantic => 'ভিডিও চালান';

  @override
  String get videoPauseSemantic => 'ভিডিও থামান';

  @override
  String get videoMuteSemantic => 'ভিডিও মিউট করুন';

  @override
  String get videoUnmuteSemantic => 'ভিডিও আনমিউট করুন';

  @override
  String videoErrorTooLong(int seconds) {
    return 'ভিডিওটি $seconds সেকেন্ড বা তার কম হতে হবে।';
  }

  @override
  String get videoErrorUploadFailed =>
      'ভিডিও আপলোড ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';

  @override
  String get languagePickerTitle => 'ভাষা নির্বাচন করুন';

  @override
  String get languageSearchHint => 'ভাষা খুঁজুন';

  @override
  String get languageBetaBadge => 'বিটা';

  @override
  String get languageListingNote =>
      'লিস্টিংগুলো ইংরেজিতে লেখা থাকে। বিভাগ ও লেবেল আপনার ভাষায় দেখায়।';

  @override
  String get languageComingSoonHeader => 'শীঘ্রই আসছে';

  @override
  String languageFallbackNotice(String language, String fallback) {
    return '$language শীঘ্রই আসছে — আপাতত $fallback দেখানো হচ্ছে।';
  }

  @override
  String get agentActionsAppBarTitle => 'এজেন্ট অ্যাকশন ইনবক্স';

  @override
  String get agentActionsAll => 'সব';

  @override
  String get agentActionsPending => 'মুলতুবি';

  @override
  String get agentActionsApproved => 'অনুমোদিত';

  @override
  String get agentActionsRejected => 'প্রত্যাখ্যাত';

  @override
  String get agentActionsExpired => 'মেয়াদোত্তীর্ণ';

  @override
  String get agentActionsEmptyState =>
      'এই মুহূর্তে অনুমোদনের অপেক্ষায় কোনো এজেন্ট অ্যাকশন নেই।';

  @override
  String get agentActionsApprove => 'অনুমোদন';

  @override
  String get agentActionsEditAndApprove => 'সম্পাদনা ও অনুমোদন';

  @override
  String get agentActionsReject => 'প্রত্যাখ্যান';

  @override
  String get agentActionsCancel => 'বাতিল';

  @override
  String get agentActionsRefresh => 'রিফ্রেশ';

  @override
  String get agentActionsDismiss => 'বাদ দিন';

  @override
  String get agentActionsStaleBannerTitle =>
      'অ্যাকশনের অবস্থা পরিবর্তিত হয়েছে (409 Conflict)';

  @override
  String get agentActionsEditDialogTitle =>
      'অনুমোদনের আগে পর্যালোচনা ও সম্পাদনা করুন';

  @override
  String get agentActionsProposedChanges => 'প্রস্তাবিত পরিবর্তন';

  @override
  String get agentActionsInvalidAmount => 'একটি বৈধ ধনাত্মক INR পরিমাণ লিখুন';

  @override
  String get agentActionsBefore => 'আগে';

  @override
  String get agentActionsAfter => 'পরে';

  @override
  String agentActionsPendingBadge(int count) {
    return '$countটি মুলতুবি';
  }

  @override
  String get agentActionsCountdownExpired => 'মেয়াদোত্তীর্ণ';

  @override
  String agentActionsCountdownHoursMinutes(int hours, int minutes) {
    return '$hoursঘণ্টা $minutesমি. বাকি';
  }

  @override
  String agentActionsCountdownMinutesSeconds(int minutes, String seconds) {
    return '$minutesমি. $secondsসে. বাকি';
  }

  @override
  String agentActionsCountdownSeconds(int seconds) {
    return '$secondsসে. বাকি';
  }

  @override
  String get aiConnectAppBarTitle => 'আপনার AI যুক্ত করুন (MCP)';

  @override
  String get aiConnectHeroHeadline =>
      'Claude, Gemini, ChatGPT বা Cursor-এর ভেতরে Sell-Ox ব্যবহার করুন';

  @override
  String get aiConnectHeroSubhead =>
      'আপনার AI-কে Technopark-এর কাছাকাছি প্লট সম্পর্কে জিজ্ঞাসা করুন, বাইক তুলনা করুন বা রিয়েল-টাইমে ন্যায্য দাম যাচাই করুন।';

  @override
  String get aiConnectTryAskingTitle => 'আপনার AI-কে জিজ্ঞাসা করে দেখুন';

  @override
  String get aiConnectCopiedToast => 'ক্লিপবোর্ডে কপি হয়েছে';

  @override
  String get aiConnectServerOnline => 'সার্ভার অনলাইন';

  @override
  String get aiConnectServerOffline => 'সার্ভার অফলাইন';

  @override
  String get aiConnectCopyUrl => 'URL কপি করুন';

  @override
  String aiConnectDailyCalls(int used, int limit, String tier) {
    return 'আজ $used / $limit কল ($tier)';
  }

  @override
  String get aiConnectResetsAtIst => 'প্রতিদিন সকাল 05:30 AM IST-এ রিসেট হয়';

  @override
  String get aiConnectShowOnceTitle =>
      'এই টোকেনটি এখনই কপি করুন — এটি আর দেখানো হবে না';

  @override
  String get aiConnectShowOnceBody =>
      'আপনার নিরাপত্তার জন্য, Sell-Ox শুধুমাত্র একটি ওয়ান-ওয়ে SHA-256 হ্যাশ সংরক্ষণ করে।';

  @override
  String get aiConnectCopyToken => 'টোকেন কপি করুন';

  @override
  String get aiConnectDismiss => 'বাদ দিন';

  @override
  String get aiConnectConfigSnippetsTitle => '1-ট্যাপ ক্লায়েন্ট কনফিগ স্নিপেট';

  @override
  String get aiConnectCopyConfig => 'কনফিগ কপি করুন';

  @override
  String get aiConnectPatSectionTitle => 'পার্সোনাল অ্যাক্সেস টোকেন (PAT)';

  @override
  String get aiConnectGeneratePat => 'PAT তৈরি করুন';

  @override
  String get aiConnectNoTokensYet =>
      'এখনও কোনো টোকেন নেই। আপনার AI ক্লায়েন্ট যুক্ত করতে একটি রিড-অনলি PAT তৈরি করুন।';

  @override
  String get aiConnectRevoke => 'বাতিল করুন';

  @override
  String get aiConnectRevokeAllTitle => 'সব AI অ্যাক্সেস বাতিল করুন';

  @override
  String get aiConnectRevokeAllSubtitle =>
      'সব AI ক্লায়েন্ট জুড়ে সক্রিয় সমস্ত PAT টোকেন সাথে সাথে অকার্যকর করুন।';

  @override
  String get aiConnectRevokeAllConfirmTitle => 'সব AI টোকেন বাতিল করবেন?';

  @override
  String get aiConnectRevokeAllConfirmBody =>
      'যুক্ত প্রতিটি AI ক্লায়েন্ট সাথে সাথে অ্যাক্সেস হারাবে (401 UNAUTHORIZED)।';

  @override
  String get aiConnectCancel => 'বাতিল';

  @override
  String get aiConnectConfirm => 'নিশ্চিত করুন';

  @override
  String get aiConnectAuditTitle => 'MCP অডিট লগ';

  @override
  String get aiConnectAuditEmpty =>
      'এখনও কোনো AI টুল কার্যকলাপ নেই — উপরের একটি কনফিগ কপি করে আপনার AI-কে Sell-Ox সম্পর্কে জিজ্ঞাসা করুন!';

  @override
  String get aiConnectLoadMore => 'আরও লোড করুন';

  @override
  String get aiConnectCreatePatTitle => 'পার্সোনাল অ্যাক্সেস টোকেন তৈরি করুন';

  @override
  String get aiConnectTokenLabel => 'টোকেনের নাম';

  @override
  String get aiConnectTokenLabelHint => 'যেমন: Claude Desktop Home';

  @override
  String get aiConnectScopesLabel => 'স্কোপ (পর্ব 1 রিড-অনলি)';

  @override
  String get aiConnectPhase2Badge => 'পর্ব 2';

  @override
  String get aiConnectExpiryLabel => 'মেয়াদ';

  @override
  String aiConnectDaysLabel(int days) {
    return '$days দিন';
  }

  @override
  String get aiConnectAllTools => 'সব';

  @override
  String get aiConnectNeverUsed => 'কখনও ব্যবহৃত হয়নি';

  @override
  String get aiConnectRefresh => 'রিফ্রেশ';

  @override
  String get aiConnectConnectedOauthTitle => 'যুক্ত OAuth 2.1 ক্লায়েন্ট';

  @override
  String get aiConnectScopeListingsReadLabel => 'লিস্টিং পড়ুন';

  @override
  String get aiConnectScopeListingsReadDesc =>
      'পাবলিক লিস্টিং খুঁজুন, ব্রাউজ করুন, তুলনা করুন এবং দেখুন।';

  @override
  String get aiConnectScopeMarketReadLabel => 'বাজার পরিসংখ্যান পড়ুন';

  @override
  String get aiConnectScopeMarketReadDesc =>
      'ন্যায্য দামের সীমা, এলাকার গড় দাম এবং দামের প্রবণতা।';

  @override
  String get aiConnectScopeAccountReadLabel => 'আমার অ্যাকাউন্ট পড়ুন';

  @override
  String get aiConnectScopeAccountReadDesc =>
      'আপনার সংরক্ষিত আইটেম, অ্যালার্ট এবং লিস্টিং সারাংশ দেখুন।';

  @override
  String get aiConnectScopeListingsWriteLabel => 'লিস্টিং লিখুন';

  @override
  String get aiConnectScopeListingsWriteDesc =>
      'লিস্টিং খসড়া, আপডেট, প্রকাশ বা বিক্রি হিসেবে চিহ্নিত করুন (HITL অনুমোদন)।';

  @override
  String get aiConnectScopeAlertsWriteLabel => 'অ্যালার্ট পরিচালনা';

  @override
  String get aiConnectScopeAlertsWriteDesc =>
      'সংরক্ষিত অনুসন্ধান ও ওয়াচলিস্ট আইটেম তৈরি বা বিরতি দিন।';

  @override
  String get aiConnectScopeOffersWriteLabel => 'অফার পাঠান';

  @override
  String get aiConnectScopeOffersWriteDesc =>
      'আপনার স্পষ্ট অনুমোদনের পর অফার প্রস্তাব করুন।';

  @override
  String get aiConnectStarterPlotsTitle => 'সেরা মূল্যের প্লট';

  @override
  String get aiConnectStarterPlotsPrompt =>
      'Technopark Kazhakkoottam-এর 5 KM-এর মধ্যে ₹60 Lakhs-এর নিচে সেরা আবাসিক প্লট খুঁজুন এবং প্রতি cent-এ দাম তুলনা করুন।';

  @override
  String get aiConnectStarterScooterTitle => 'স্কুটারের দাম যাচাই';

  @override
  String get aiConnectStarterScooterPrompt =>
      'Thiruvananthapuram-এ ₹55,000-এর নিচে Honda Activa লিস্টিং তুলনা করুন এবং দারুণ ডিলগুলো চিহ্নিত করুন।';

  @override
  String get aiConnectStarterLaptopTitle => 'কাছাকাছি ল্যাপটপ ডিল';

  @override
  String get aiConnectStarterLaptopPrompt =>
      'Pattom বা Kowdiar-এর কাছে ₹45,000-এর নিচে 16 GB RAM-যুক্ত যাচাইকৃত ল্যাপটপের তালিকা দেখান।';

  @override
  String get aiConnectOauthEmpty => 'এখনও কোনো যুক্ত OAuth 2.1 ক্লায়েন্ট নেই।';

  @override
  String get aiConnectOauthDisconnect => 'সংযোগ বিচ্ছিন্ন';

  @override
  String get aiConnectOauthWriteNotice =>
      'রাইট স্কোপের জন্য আপনার স্পষ্ট HITL অনুমোদন প্রয়োজন।';

  @override
  String get aiConnectRuleAlwaysAskTitle => 'সবসময় জিজ্ঞাসা করুন (ALWAYS_ASK)';

  @override
  String get aiConnectRuleAlwaysAskDesc =>
      'প্রতিটি রাইট টুল কল আপনার পর্যালোচনার জন্য একটি মুলতুবি HITL প্রস্তাব তৈরি করে।';

  @override
  String get aiConnectRuleAllowLowRiskTitle =>
      'কম ঝুঁকির অ্যাকশন অনুমোদন (ALLOW_LOW_RISK)';

  @override
  String get aiConnectRuleAllowLowRiskDesc =>
      'RENEW_LISTING ও ASK_QUESTION স্বয়ংক্রিয়ভাবে অনুমোদন করে; গুরুত্বপূর্ণ রাইটে এখনও অনুমোদন লাগবে।';

  @override
  String get aiConnectRuleNeverAllowTitle =>
      'রাইট কখনও অনুমোদন নয় (NEVER_ALLOW)';

  @override
  String get aiConnectRuleNeverAllowDesc =>
      'এই MCP ক্লায়েন্ট থেকে সমস্ত রাইট/মিউটেশন টুল কল ব্লক করে (রিড-অনলি অ্যাক্সেস)।';

  @override
  String aiConnectPolicySemanticLabel(String clientName) {
    return '$clientName-এর জন্য MCP অনুমোদন নীতি';
  }

  @override
  String aiConnectPolicyHeader(String clientName) {
    return '$clientName — MCP অনুমোদন নীতি';
  }

  @override
  String aiConnectPolicyNeverAllowWarning(String clientName) {
    return 'সতর্কতা (NEVER_ALLOW): $clientName থেকে সমস্ত রাইট ও মিউটেশন টুল কল কোনো HITL প্রস্তাব সারিবদ্ধ না করেই সাথে সাথে প্রত্যাখ্যাত হবে।';
  }

  @override
  String get alertsTitle => 'সংরক্ষিত অনুসন্ধান ও অ্যালার্ট';

  @override
  String get alertsSettingsTooltip => 'অ্যালার্ট পছন্দসমূহ';

  @override
  String alertsQuotaLabel(int used, int limit) {
    return '$limit-টির মধ্যে $usedটি অ্যালার্ট ব্যবহৃত';
  }

  @override
  String get alertsQuotaReached =>
      'অ্যালার্ট সীমা পূর্ণ — অব্যবহৃত অনুসন্ধান মুছুন বা আপগ্রেড করুন';

  @override
  String alertsRadiusBadge(String radius) {
    return '$radius KM ব্যাসার্ধ';
  }

  @override
  String get alertsPolygonBadge => 'আঁকা এলাকা';

  @override
  String alertsNewMatches(int count) {
    return '$countটি নতুন';
  }

  @override
  String get alertsPausedLabel => 'বিরতিতে';

  @override
  String get alertsFrequencyInstant => 'তাৎক্ষণিক';

  @override
  String get alertsFrequencyDaily => 'দৈনিক';

  @override
  String get alertsFrequencyWeekly => 'সাপ্তাহিক';

  @override
  String get alertsFrequencyOff => 'বন্ধ';

  @override
  String get alertsFrequencyUnknown => 'অজানা';

  @override
  String get alertsFrequencyInstantDesc =>
      'ম্যাচ পাওয়ামাত্রই বিজ্ঞপ্তি পাঠান।';

  @override
  String get alertsFrequencyDailyDesc => 'প্রতিদিন একটি সারাংশ পাঠান।';

  @override
  String get alertsFrequencyWeeklyDesc => 'প্রতি সপ্তাহে একটি সারাংশ পাঠান।';

  @override
  String get alertsFrequencyOffDesc =>
      'বিরতিতে — কোনো বিজ্ঞপ্তি পাঠানো হবে না।';

  @override
  String get alertsViewMatches => 'ম্যাচ দেখুন';

  @override
  String get alertsShowOnMap => 'মানচিত্র';

  @override
  String get alertsRename => 'নাম বদলান';

  @override
  String get alertsRenameTitle => 'অ্যালার্টের নাম বদলান';

  @override
  String get alertsNameFieldLabel => 'অ্যালার্টের নাম';

  @override
  String get alertsDelete => 'মুছুন';

  @override
  String get alertsDeleteTitle => 'সংরক্ষিত অনুসন্ধান মুছবেন?';

  @override
  String get alertsDeleteMessage =>
      'আপনি এই অনুসন্ধানের জন্য আর অ্যালার্ট পাবেন না।';

  @override
  String get alertsSave => 'সংরক্ষণ';

  @override
  String get alertsCancel => 'বাতিল';

  @override
  String get alertsEmptyTitle => 'কোনো সংরক্ষিত অনুসন্ধান অ্যালার্ট নেই';

  @override
  String get alertsEmptySubtitle =>
      'তাৎক্ষণিক অ্যালার্ট পেতে খুঁজুন বা ব্রাউজ-এ ফিল্টার করে \'অনুসন্ধান সংরক্ষণ\' ট্যাপ করুন।';

  @override
  String get alertsExploreMap => 'মানচিত্র দেখুন';

  @override
  String get alertsLoadError => 'সংরক্ষিত অনুসন্ধান লোড করা যায়নি';

  @override
  String get alertsUpdateError => 'অ্যালার্ট আপডেট করা যায়নি';

  @override
  String get alertsRetry => 'আবার চেষ্টা করুন';

  @override
  String alertsPolygonPreviewSemanticWithCount(int count) {
    return 'বহুভুজ এলাকার প্রিভিউ ($countটি বিন্দু)';
  }

  @override
  String get alertsPolygonPreviewSemantic => 'এলাকার প্রিভিউ';

  @override
  String get assistantAppBarTitle => 'Sell-Ox AI সহকারী';

  @override
  String get assistantComposerHint =>
      'লিস্টিং, ন্যায্য দাম বা অফার সম্পর্কে জিজ্ঞাসা করুন...';

  @override
  String get assistantSend => 'পাঠান';

  @override
  String get assistantStop => 'থামুন';

  @override
  String get assistantAskAiTitle => 'AI-কে জিজ্ঞাসা করুন';

  @override
  String get assistantAskAiSubtitle =>
      'আপনার সক্রিয় মোড, অবস্থান এবং ভাষা সম্পর্কে সচেতন।';

  @override
  String get assistantListingContextPrefix => 'লিস্টিং:';

  @override
  String get assistantClearScope => 'মুছুন';

  @override
  String get assistantApprovalRequired => 'অনুমোদন প্রয়োজন';

  @override
  String get assistantApprove => 'অনুমোদন';

  @override
  String get assistantReject => 'প্রত্যাখ্যান';

  @override
  String get assistantApproved => 'অনুমোদিত';

  @override
  String get assistantRejected => 'প্রত্যাখ্যাত';

  @override
  String get assistantToolRunning => 'চলছে...';

  @override
  String get assistantToolDone => 'সম্পন্ন';

  @override
  String get assistantToolFailed => 'ব্যর্থ';

  @override
  String get assistantViewListing => 'দেখুন';

  @override
  String get assistantRetry => 'আবার চেষ্টা করুন';

  @override
  String get assistantStreaming => 'ভাবছি...';

  @override
  String get assistantSendOfferLabel => 'অফার পাঠান';

  @override
  String get assistantAskSellerLabel => 'বিক্রেতাকে প্রশ্ন করুন';

  @override
  String get assistantDefaultFairDealsLabel => 'কাছাকাছি ন্যায্য ডিল';

  @override
  String get assistantDefaultFairDealsPrompt =>
      'এই মুহূর্তে আমার কাছাকাছি দারুণ ডিলের লিস্টিংগুলো দেখান।';

  @override
  String get assistantDefaultCompareLabel => 'সেরা বিকল্প তুলনা';

  @override
  String get assistantDefaultComparePrompt =>
      'দাম ও মানের ভিত্তিতে এই মোডের শীর্ষ 3টি লিস্টিং তুলনা করুন।';

  @override
  String get assistantDefaultDraftOfferLabel => 'অফার খসড়া করুন';

  @override
  String get assistantDefaultDraftOfferPrompt =>
      'আমার পছন্দের একটি লিস্টিংয়ের জন্য ন্যায্য অফার তৈরি করতে সাহায্য করুন।';

  @override
  String get browseFilters => 'ফিল্টার';

  @override
  String get browseSort => 'সাজান';

  @override
  String get browseMapView => 'মানচিত্র';

  @override
  String get browseResetAll => 'সব রিসেট';

  @override
  String get browseAllCategories => 'সব';

  @override
  String get browseGridTooltip => 'গ্রিড ভিউ';

  @override
  String get browseListTooltip => 'তালিকা ভিউ';

  @override
  String get browseEmptyTitle => 'এই ফিল্টারে কোনো মিল পাওয়া যায়নি';

  @override
  String browseEmptySubtitle(int radiusKm) {
    return 'এই মুহূর্তে $radiusKm KM-এর মধ্যে কোনো লিস্টিং পাওয়া যায়নি।';
  }

  @override
  String browseEmptySubtitleForArea(String areaLabel) {
    return 'এই মুহূর্তে $areaLabel-এ কোনো লিস্টিং পাওয়া যায়নি।';
  }

  @override
  String get browseAllIndiaLabel => 'সমগ্র ভারত';

  @override
  String get browseWidenRadius => 'এলাকা বাড়ান';

  @override
  String get browseClearFilters => 'ফিল্টার মুছুন';

  @override
  String get browseRetry => 'আবার চেষ্টা করুন';

  @override
  String get browseRetryLoadMore => 'আরও লোড করতে আবার চেষ্টা করুন';

  @override
  String get browseEndOfFeed => 'আপনি সমস্ত মিলযুক্ত লিস্টিং দেখেছেন';

  @override
  String get browseOfflineBanner => 'অফলাইন — ক্যাশ করা লিস্টিং দেখানো হচ্ছে';

  @override
  String get browseErrorLoading => 'এই মুহূর্তে লিস্টিং লোড করা যায়নি';

  @override
  String get browseSelectCategoryHint =>
      'ডাইনামিক স্কিমা ফিল্টারের জন্য একটি উপ-বিভাগ বেছে নিন';

  @override
  String browseResultsCount(int count) {
    return '$countটি ফলাফল';
  }

  @override
  String get browseSortNewest => 'নতুনতম';

  @override
  String get browseSortNearest => 'নিকটতম';

  @override
  String get browseSortPriceAsc => 'দাম: কম থেকে বেশি';

  @override
  String get browseSortPriceDesc => 'দাম: বেশি থেকে কম';

  @override
  String get browseSortRelevance => 'প্রাসঙ্গিকতা';

  @override
  String get browseSortBestValue => 'সেরা মূল্য';

  @override
  String get browseSortMostSaved => 'সর্বাধিক সংরক্ষিত';

  @override
  String get browseSortSubtitleBestValue =>
      'ন্যায্য দাম, দূরত্ব ও বিশ্বাসের ভিত্তিতে ভারসাম্যপূর্ণ';

  @override
  String get browseSortSubtitleNewest => 'সর্বশেষ পোস্ট করাগুলো আগে';

  @override
  String get browseSortSubtitleNearest => 'সবচেয়ে কাছের লিস্টিংগুলো আগে';

  @override
  String get browseSortSubtitlePriceAsc => 'সবচেয়ে কম দামেরগুলো আগে';

  @override
  String get browseSortSubtitlePriceDesc => 'সবচেয়ে বেশি দামেরগুলো আগে';

  @override
  String get browseSortSubtitleRelevance => 'সেরা কিওয়ার্ড মিল আগে';

  @override
  String get browseSortSubtitleMostSaved => 'ক্রেতাদের সর্বাধিক সংরক্ষিত';

  @override
  String get browseRailRecentlyViewed => 'সম্প্রতি দেখা';

  @override
  String get browseRailBecauseYouSaved => 'আপনি সংরক্ষণ করেছেন বলে';

  @override
  String get browseReset => 'রিসেট';

  @override
  String get browseDistanceAndArea => 'দূরত্ব ও এলাকা';

  @override
  String get browseOffAnyArea => 'বন্ধ (যেকোনো এলাকা)';

  @override
  String get browseListingType => 'লিস্টিংয়ের ধরন';

  @override
  String get browseListingTypeSale => 'বিক্রি';

  @override
  String get browseListingTypeRent => 'ভাড়া';

  @override
  String get browseListingTypeFree => 'ফ্রি';

  @override
  String get browseCondition => 'অবস্থা';

  @override
  String get browseByCategory => 'বিভাগ অনুযায়ী ব্রাউজ করুন';

  @override
  String get browsePickSubCategoryHint =>
      'আরও নির্দিষ্ট ফিল্টারের জন্য একটি উপ-বিভাগ বেছে নিন';

  @override
  String get browseApplyFilters => 'ফিল্টার প্রয়োগ করুন';

  @override
  String get browseDistance => 'দূরত্ব';

  @override
  String compareTitleWithCount(int count) {
    return 'তুলনা ($count / 4)';
  }

  @override
  String get compareMetricHeader => 'মাপকাঠি';

  @override
  String get compareDiffOnlyLabel => 'শুধু পার্থক্য হাইলাইট করুন';

  @override
  String get compareCrossModeWarning =>
      'ভিন্ন মোডের আইটেম তুলনা করা হচ্ছে — সাধারণ দাম, দূরত্ব ও বিশ্বাসের মাপকাঠি দেখানো হচ্ছে।';

  @override
  String get compareMaxFourToast => 'একসাথে সর্বোচ্চ 4টি আইটেম তুলনা করা যায়';

  @override
  String get compareCrossModeToast => 'ভিন্ন মোড থেকে আইটেম যোগ করা হয়েছে';

  @override
  String get compareCopyAiPrompt => 'AI প্রম্পট কপি করুন';

  @override
  String get comparePromptCopied =>
      'Claude / ChatGPT-এর জন্য প্রম্পট কপি হয়েছে';

  @override
  String get compareClearTray => 'মুছুন';

  @override
  String get compareEmptyTitle =>
      'পাশাপাশি তুলনা করতে 2 থেকে 4টি লিস্টিং নির্বাচন করুন';

  @override
  String get compareEmptySubtitle =>
      'এখানে যোগ করতে যেকোনো লিস্টিংয়ের তুলনা আইকনে ট্যাপ করুন।';

  @override
  String get compareBrowseListings => 'লিস্টিং ব্রাউজ করুন';

  @override
  String get compareRetry => 'আবার চেষ্টা করুন';

  @override
  String get compareLoadError => 'তুলনা ম্যাট্রিক্স লোড করা যায়নি';

  @override
  String get compareRowPrice => 'দাম';

  @override
  String get compareRowPricePerCent => '₹ / cent';

  @override
  String get compareRowPricePerSqft => '₹ / sqft';

  @override
  String get compareRowPricePerKm => '₹ / KM';

  @override
  String get compareRowDistance => 'দূরত্ব';

  @override
  String get compareRowCondition => 'অবস্থা';

  @override
  String get compareRowLocality => 'এলাকা';

  @override
  String get compareRowSeller => 'বিক্রেতা';

  @override
  String get compareRowVerdict => 'ন্যায্য দাম';

  @override
  String get compareBestBadge => 'সেরা';

  @override
  String get compareSoldBadge => 'বিক্রিত';

  @override
  String get dealsTitle => 'ডিল';

  @override
  String get dealsRoleAll => 'সব';

  @override
  String get dealsRoleBuying => 'কেনা';

  @override
  String get dealsRoleSelling => 'বিক্রি';

  @override
  String get dealsStatusOpen => 'খোলা';

  @override
  String get dealsStatusArchived => 'আর্কাইভ করা';

  @override
  String dealsFilterByMode(String modeLabel) {
    return 'ফিল্টার: $modeLabel';
  }

  @override
  String dealsPendingAgentBanner(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$countটি মুলতুবি AI অনুমোদন',
      one: '1টি মুলতুবি AI অনুমোদন',
    );
    return '$_temp0';
  }

  @override
  String get dealsReview => 'পর্যালোচনা';

  @override
  String get dealsEmptyAllTitle => 'এখনও কোনো কথোপকথন নেই';

  @override
  String get dealsEmptyAllSubtitle =>
      'কেনা বা বিক্রির জন্য যেকোনো কাছাকাছি লিস্টিং থেকে চ্যাট শুরু করুন।';

  @override
  String get dealsEmptyBuying => 'এখনও কেনার কোনো চ্যাট নেই';

  @override
  String get dealsEmptySelling => 'এখনও বিক্রির কোনো চ্যাট নেই';

  @override
  String get dealsEmptyArchived => 'কোনো আর্কাইভ করা চ্যাট নেই';

  @override
  String get dealsExploreNearby => 'কাছাকাছি খুঁজুন';

  @override
  String get dealsArchivedToast => 'কথোপকথন আর্কাইভ হয়েছে';

  @override
  String get dealsUndo => 'পূর্বাবস্থায় ফেরান';

  @override
  String get dealsArchive => 'চ্যাট আর্কাইভ করুন';

  @override
  String get dealsBlockUser => 'ব্যবহারকারী ব্লক করুন';

  @override
  String get dealsReport => 'রিপোর্ট';

  @override
  String get dealsMarkSold => 'বিক্রিত চিহ্নিত করুন';

  @override
  String get dealsBlockedBanner =>
      'আপনি এই কথোপকথনে আর বার্তা পাঠাতে পারবেন না।';

  @override
  String get dealsBlockConfirmTitle => 'এই ব্যবহারকারীকে ব্লক করবেন?';

  @override
  String get dealsReportSubmitted => 'রিপোর্ট জমা হয়েছে। ধন্যবাদ।';

  @override
  String get dealsCancel => 'বাতিল';

  @override
  String get dealsConfirm => 'নিশ্চিত করুন';

  @override
  String get dealsSubmit => 'জমা দিন';

  @override
  String get dealsRetry => 'আবার চেষ্টা করুন';

  @override
  String get dealsTapToRetry => 'আবার চেষ্টা করতে ট্যাপ করুন';

  @override
  String get dealsTypeMessageHint => 'একটি বার্তা লিখুন...';

  @override
  String get dealsTypingLabel => 'টাইপ করছেন...';

  @override
  String get dealsPhotoLabel => 'ছবি';

  @override
  String get dealsStartSafelyPrompt => 'Sell-Ox-এ নিরাপদে কথোপকথন শুরু করুন';

  @override
  String get dealsScamWarningDefault =>
      'নিরাপত্তা সতর্কতা: কখনও অগ্রিম টাকা দেবেন না বা OTP/পেমেন্ট QR শেয়ার করবেন না।';

  @override
  String get dealsLoadError => 'কথোপকথন লোড করা যায়নি';

  @override
  String get dealsReconnecting => 'লাইভ চ্যাট পুনরায় যুক্ত হচ্ছে...';

  @override
  String get dealsQuickReplySeller1 => 'হ্যাঁ, এখনও পাওয়া যাচ্ছে!';

  @override
  String get dealsQuickReplySeller2 => 'আপনি কখন দেখে যেতে চান?';

  @override
  String get dealsQuickReplySeller3 => 'সামান্য আলোচনা সাপেক্ষ';

  @override
  String get dealsQuickReplySeller4 =>
      'কাছাকাছি কোনো জনসাধারণের স্থানে দেখা করতে পারি';

  @override
  String get dealsQuickReplyBuyer1 => 'এটি কি এখনও পাওয়া যাচ্ছে?';

  @override
  String get dealsQuickReplyBuyer2 => 'আপনার সেরা দাম কত?';

  @override
  String get dealsQuickReplyBuyer3 => 'আমরা কি আজ দেখা করতে পারি?';

  @override
  String get dealsQuickReplyBuyer4 => 'আরও কিছু ছবি শেয়ার করতে পারবেন?';

  @override
  String get dealsAiApprovals => 'AI অনুমোদন';

  @override
  String get dealsFocusAddedToast => 'প্রধান ফোকাস ডিলে সরানো হয়েছে';

  @override
  String get dealsFocusRemovedToast => 'প্রধান ফোকাস ডিল থেকে সরানো হয়েছে';

  @override
  String get dealsOutOfFocusAddedToast => 'ফোকাস-বহির্ভূত ডিলে সরানো হয়েছে';

  @override
  String get dealsOutOfFocusRemovedToast => 'সব কথোপকথনে ফিরিয়ে আনা হয়েছে';

  @override
  String get dealsAllConversations => 'সব কথোপকথন';

  @override
  String dealsMainFocusHeaderCount(int count) {
    return 'প্রধান ফোকাস ডিল ($count)';
  }

  @override
  String get dealsMainFocusHeaderEmpty =>
      'প্রধান ফোকাস ডিল · এখানে পিন করতে যেকোনো চ্যাটে ☆ ট্যাপ করুন';

  @override
  String dealsOutOfFocusHeaderCount(int count) {
    return 'ফোকাস-বহির্ভূত ডিল ($count)';
  }

  @override
  String dealsMaskedCallReady(String scheme) {
    return 'মাস্কড রিলে কল ব্রিজ প্রস্তুত ($scheme: relay)';
  }

  @override
  String get dealsOfferAmountLabel => 'অফারের পরিমাণ (INR)';

  @override
  String get dealsOfferNoteLabel => 'বিনিময় বা পিকআপ নোট (ঐচ্ছিক)';

  @override
  String get dealsNoSafeMeetSpots =>
      'এই অবস্থানের জন্য এখনও কোনো নিরাপদ সাক্ষাতের স্থান পাওয়া যায়নি।';

  @override
  String get dealsFindingSafeMeetSpots =>
      'AI দিয়ে আপনার কাছাকাছি নিরাপদ সাক্ষাতের স্থান খোঁজা হচ্ছে...';

  @override
  String dealsSuggestedNearListing(String locality) {
    return 'লিস্টিং এলাকার কাছে প্রস্তাবিত: $locality';
  }

  @override
  String dealsSuggestedNearYou(String locality) {
    return 'আপনার কাছাকাছি প্রস্তাবিত: $locality';
  }

  @override
  String get dealsMeetingNotesLabel => 'সাক্ষাতের নোট (ঐচ্ছিক)';

  @override
  String get dealsProposeSafeMeetVisit => 'SafeMeetSpot ভিজিট প্রস্তাব করুন';

  @override
  String get dealsIdVerified => 'পরিচয় যাচাইকৃত';

  @override
  String get dealsVerifiedDealer => 'যাচাইকৃত ডিলার';

  @override
  String get dealsPhoneVerified => 'ফোন যাচাইকৃত';

  @override
  String get dealsMakeOffer => 'অফার করুন';

  @override
  String get dealsScheduleVisit => 'ভিজিট নির্ধারণ করুন';

  @override
  String get dealsStageToggle => 'ডিলের ধাপ';

  @override
  String get dealsIcsCopied =>
      'ক্যালেন্ডার আমন্ত্রণ (.ics) ক্লিপবোর্ডে কপি হয়েছে';

  @override
  String get dealsSafetySummaryCopied =>
      'নিরাপত্তা ট্রিপ সারাংশ শেয়ারের জন্য কপি হয়েছে';

  @override
  String get dealsOfferAccepted => 'গৃহীত';

  @override
  String get dealsOfferDeclined => 'প্রত্যাখ্যাত';

  @override
  String get dealsOfferWithdrawn => 'প্রত্যাহার করা হয়েছে';

  @override
  String get dealsOfferExpired => 'মেয়াদোত্তীর্ণ';

  @override
  String dealsOfferExpiresInHm(int hours, int minutes) {
    return '$hoursঘণ্টা $minutesমি.-এ মেয়াদ শেষ';
  }

  @override
  String dealsOfferExpiresInM(int minutes) {
    return '$minutesমি.-এ মেয়াদ শেষ';
  }

  @override
  String get dealsScamBannerTitle => 'নিরাপদ থাকুন — কখনও অগ্রিম দেবেন না';

  @override
  String get dealsScamBannerBody =>
      'কখনও UPI অগ্রিম পাঠাবেন না, টাকা পাওয়ার জন্য পেমেন্ট QR স্ক্যান করবেন না বা OTP শেয়ার করবেন না।';

  @override
  String get dealsSpotPoliceAid => 'পুলিশ সহায়তা কেন্দ্র';

  @override
  String get dealsSpotMetro => 'মেট্রো স্টেশন';

  @override
  String get dealsSpotMall => 'শপিং মল';

  @override
  String get dealsSpotTechparkGate => 'টেকপার্ক গেট';

  @override
  String get dealsSpotFuelStation => 'ফুয়েল স্টেশন';

  @override
  String get dealsSpotPublicLandmark => 'জনসাধারণের স্থান';

  @override
  String dealsDistanceMeters(int meters) {
    return '$meters মি.';
  }

  @override
  String dealsDistanceKm(String km) {
    return '$km KM';
  }

  @override
  String dealsSafetyTripSummary(String listingTitle, String counterpartyName,
      String formattedIst, String location, String spotTag, String status) {
    return 'Sell-Ox নিরাপত্তা ট্রিপ সারাংশ\n• আইটেম: $listingTitle\n• সাক্ষাৎকারীর নাম: $counterpartyName\n• সময়: $formattedIst\n• অবস্থান: $location$spotTag\n• অবস্থা: $status\nনিরাপত্তা নির্দেশিকা: জনসাধারণের/CCTV এলাকায় দেখা করুন। কখনও UPI অগ্রিম দেবেন না বা OTP শেয়ার করবেন না।';
  }

  @override
  String get dealsTimelineInquiry => 'জিজ্ঞাসা';

  @override
  String get dealsTimelineNegotiating => 'দরদাম চলছে';

  @override
  String get dealsTimelineVisitScheduled => 'ভিজিট নির্ধারিত';

  @override
  String get dealsTimelineAgreed => 'সম্মত';

  @override
  String get dealsTimelineCompleted => 'সম্পন্ন';

  @override
  String get dealsChatOnly => 'শুধু চ্যাট';

  @override
  String get dealsMaskedCall => 'মাস্কড কল';

  @override
  String get dealsCallsDisabledSemantics => 'কল বন্ধ — শুধু চ্যাট মোড';

  @override
  String get dealsMaskedCallSemantics => 'গোপনীয়তা-সুরক্ষিত মাস্কড কল করুন';

  @override
  String get dealsSafetyWarningLabel => 'নিরাপত্তা সতর্কতা';

  @override
  String dealsProgressStageSemantics(String stage) {
    return 'ডিলের অগ্রগতির ধাপ: $stage';
  }

  @override
  String get dealsTimelineTitle => 'ডিলের সময়রেখা';

  @override
  String get dealsCancelled => 'বাতিল';

  @override
  String get dealsOfferDraft => 'খসড়া অফার';

  @override
  String get dealsOfferYours => 'আপনার অফার';

  @override
  String get dealsOfferReceived => 'প্রাপ্ত অফার';

  @override
  String get dealsOfferSend => 'অফার পাঠান';

  @override
  String get dealsOfferAccept => 'গ্রহণ করুন';

  @override
  String get dealsOfferCounter => 'পাল্টা অফার';

  @override
  String get dealsOfferDecline => 'প্রত্যাখ্যান';

  @override
  String get dealsOfferWithdraw => 'প্রত্যাহার';

  @override
  String get dealsVisitConfirmed => 'নিশ্চিত';

  @override
  String get dealsVisitNoShow => 'উপস্থিত হননি';

  @override
  String get dealsVisitCompleted => 'সম্পন্ন';

  @override
  String get dealsVisitRescheduled => 'পুনর্নির্ধারিত';

  @override
  String get dealsVisitProposed => 'প্রস্তাবিত';

  @override
  String dealsPrivacySafeMeetSpot(String spotType) {
    return 'বাছাইকৃত SafeMeetSpot ($spotType)';
  }

  @override
  String get dealsPrivacyRevealed => 'নিশ্চিত করার পর সঠিক ঠিকানা দেখানো হবে';

  @override
  String get dealsPrivacyHidden =>
      'ভিজিট নিশ্চিত না হওয়া পর্যন্ত সঠিক ঠিকানা লুকানো থাকবে';

  @override
  String get dealsVisitScheduleLabel => 'ভিজিটের সময়সূচি';

  @override
  String get dealsVisitScheduledTitle => 'নির্ধারিত ভিজিট';

  @override
  String dealsVisitCancelReason(String reason) {
    return 'কারণ: $reason';
  }

  @override
  String get dealsVisitConfirm => 'ভিজিট নিশ্চিত করুন';

  @override
  String get dealsVisitReschedule => 'পুনর্নির্ধারণ করুন';

  @override
  String get dealsVisitAddToCalendar => 'ক্যালেন্ডারে যোগ করুন (.ics)';

  @override
  String get dealsVisitShareSafety => 'নিরাপত্তা ট্রিপ শেয়ার করুন';

  @override
  String get exploreListView => 'তালিকা ভিউ';

  @override
  String get exploreSearchThisArea => 'এই এলাকায় খুঁজুন';

  @override
  String get exploreMoreFilters => 'আরও';

  @override
  String get exploreAllSubCategories => 'সব';

  @override
  String get exploreMyLocation => 'আমার অবস্থান';

  @override
  String get exploreRadiusTitle => 'অনুসন্ধানের দূরত্ব ও এলাকা';

  @override
  String get exploreApplyRadius => 'প্রয়োগ করুন';

  @override
  String exploreRadiusKm(int km) {
    return '$km KM';
  }

  @override
  String get exploreAllIndiaLabel => 'সমগ্র ভারত';

  @override
  String get exploreStateScopeLabel => 'রাজ্য';

  @override
  String get exploreSelectStateHint => 'রাজ্য নির্বাচন করুন';

  @override
  String get exploreHideBannerTooltip => 'লুকান';

  @override
  String get exploreSearchAllIndia => 'সমগ্র ভারতে খুঁজুন';

  @override
  String exploreWidenToKm(int km) {
    return '$km KM পর্যন্ত বাড়ান';
  }

  @override
  String get exploreOfflineCachedBanner =>
      'অফলাইন — ক্যাশ করা এলাকা দেখানো হচ্ছে';

  @override
  String get exploreEmptyTitle => 'এই মুহূর্তে এই এলাকায় কোনো লিস্টিং নেই';

  @override
  String get exploreClearFilters => 'ফিল্টার মুছুন';

  @override
  String exploreListingsInView(int count) {
    return 'দৃশ্যমান $countটি লিস্টিং';
  }

  @override
  String get exploreExactPlotBoundary => 'সঠিক প্লটের সীমানা';

  @override
  String get exploreApproximatePrivacyRing => 'আনুমানিক অবস্থান';

  @override
  String get exploreRetry => 'আবার চেষ্টা করুন';

  @override
  String get exploreErrorLoadingMap =>
      'এই মুহূর্তে মানচিত্রের ফলাফল আপডেট করা যায়নি';

  @override
  String get exploreTechnoparkFallbackHint => 'Technopark এলাকা দেখানো হচ্ছে';

  @override
  String get explorePriceVerdictGood => 'ভালো দাম';

  @override
  String get explorePriceVerdictFair => 'ন্যায্য দাম';

  @override
  String get explorePriceVerdictHigh => 'বেশি দাম';

  @override
  String get explorePriceVerdictUnknown => 'অনুমান নেই';

  @override
  String get exploreHeatmapUnitPerCent => '₹/cent';

  @override
  String get exploreHeatmapUnitPerSqft => '₹/sqft';

  @override
  String get exploreGpsServiceDisabled =>
      'আপনার অবস্থানে কেন্দ্র করতে ডিভাইসের লোকেশন (GPS) চালু করুন।';

  @override
  String get exploreGpsPermissionBlocked =>
      'কাছাকাছি লিস্টিং দেখতে লোকেশন অনুমতি দিন।';

  @override
  String get exploreGpsAcquireFailed =>
      'এই মুহূর্তে GPS অবস্থান পাওয়া যায়নি।';

  @override
  String get exploreSettings => 'সেটিংস';

  @override
  String get exploreSafeMeetSpotsEmpty =>
      'এই অবস্থানের জন্য এখনও কোনো নিরাপদ সাক্ষাতের স্থান পাওয়া যায়নি।';

  @override
  String get exploreSafeMeetSpotsLoading =>
      'AI দিয়ে আপনার কাছাকাছি নিরাপদ সাক্ষাতের স্থান খোঁজা হচ্ছে...';

  @override
  String get exploreLassoAreaApplied =>
      'কাস্টম বহুভুজ এলাকা অনুসন্ধানে প্রয়োগ করা হয়েছে';

  @override
  String get exploreClusterFree => 'ফ্রি';

  @override
  String get exploreDistance => 'দূরত্ব';

  @override
  String get exploreHeatmap => 'হিটম্যাপ';

  @override
  String get exploreDrawArea => 'এলাকা আঁকুন';

  @override
  String get exploreSafeMeetSpot => 'SafeMeetSpot';

  @override
  String get exploreAskAi => 'AI-কে জিজ্ঞাসা করুন';

  @override
  String get exploreZoomToPlot => 'প্লটে জুম করুন';

  @override
  String get exploreZoomToAd => 'বিজ্ঞাপনে জুম করুন';

  @override
  String get exploreZoomBack => 'পেছনে জুম করুন';

  @override
  String get exploreZoomInBannerTitle => 'এই বড় এলাকায় অনেক বেশি বিজ্ঞাপন';

  @override
  String exploreZoomInBannerSubtitle(int shownCount, int totalCount) {
    return '$totalCount-টির মধ্যে $shownCountটি লিস্টিং দেখানো হচ্ছে। সব বিজ্ঞাপন সঠিকভাবে দেখতে জুম ইন করুন।';
  }

  @override
  String get exploreDismiss => 'বাদ দিন';

  @override
  String get exploreZoomIn => 'জুম ইন';

  @override
  String exploreViewAllInList(int totalCount) {
    return 'সব দেখুন ($totalCount)';
  }

  @override
  String get exploreHeatmapTitle => 'দামের হিটম্যাপ';

  @override
  String get exploreHeatmapLow => 'কম';

  @override
  String get exploreHeatmapHigh => 'বেশি';

  @override
  String exploreHeatmapSuppressed(int suppressedCount, int threshold) {
    return 'গোপনীয়তার জন্য $suppressedCountটি এলাকা লুকানো হয়েছে (< $thresholdটি তুলনা)';
  }

  @override
  String exploreHeatmapThresholdNote(int threshold) {
    return 'শুধুমাত্র $threshold+ তুলনাযুক্ত ঘরের জন্য দেখানো হয়েছে';
  }

  @override
  String get exploreHeatmapHideOverlay => 'ওভারলে লুকান';

  @override
  String get exploreHeatmapShowOverlay => 'ওভারলে দেখান';

  @override
  String exploreLassoStatusClosed(int count) {
    return 'এলাকা নির্বাচিত ($countটি বিন্দু)';
  }

  @override
  String exploreLassoStatusDrawing(int count) {
    return 'মানচিত্রে এলাকা আঁকুন ($countটি বিন্দু)';
  }

  @override
  String get exploreLassoUndo => 'পূর্বাবস্থায় ফেরান';

  @override
  String get exploreLassoCloseShape => 'আকৃতি বন্ধ করুন';

  @override
  String get exploreLassoClear => 'মুছুন';

  @override
  String get exploreLassoSaveArea => 'এই এলাকা সংরক্ষণ করুন';

  @override
  String get exploreSafeMeetSpotSemantics => 'একটি SafeMeetSpot বেছে নিন';

  @override
  String get exploreSafeMeetSpotHeader => 'আপনার কাছাকাছি SafeMeetSpots';

  @override
  String get exploreSafeMeetSpotSubtitle =>
      'CCTV বা নিরাপত্তা উপস্থিতিসহ একটি আলোকিত জনসাধারণের স্থান বেছে নিন।';

  @override
  String get exploreSafeMeetSpotFilterEmpty =>
      'এই ফিল্টারে কোনো SafeMeetSpots মিলেনি।';

  @override
  String get exploreSafeMeetSpot24Hours => '24×7';

  @override
  String get exploreOffMapArea => 'বন্ধ (মানচিত্র এলাকা)';

  @override
  String get listingTakenInAppBadge => 'Sell-Ox-এ তোলা';

  @override
  String get listingNegotiable => 'আলোচনা সাপেক্ষ';

  @override
  String get listingOpenToExchange => 'বিনিময়ে আগ্রহী';

  @override
  String get listingSoldBanner =>
      'এই আইটেমটি বিক্রি হয়ে গেছে। নিচে অনুরূপ লিস্টিংগুলো দেখুন।';

  @override
  String get listingReservedBanner => 'এই লিস্টিংটি বর্তমানে সংরক্ষিত।';

  @override
  String get listingUnavailableTitle => 'এই লিস্টিংটি আর উপলব্ধ নেই';

  @override
  String get listingBrowseNearby => 'কাছাকাছি ব্রাউজ করুন';

  @override
  String get listingRetry => 'আবার চেষ্টা করুন';

  @override
  String get listingApproxLocationCaption =>
      'আনুমানিক এলাকা — বিক্রেতার নিরাপত্তার জন্য সঠিক ঠিকানা লুকানো';

  @override
  String get listingPlotBoundaryCaption => 'প্লটের সীমানা রেখা';

  @override
  String get listingSpecificationsTitle => 'বিবরণ';

  @override
  String get listingDescriptionTitle => 'বর্ণনা';

  @override
  String get listingSimilarListingsTitle => 'অনুরূপ লিস্টিং';

  @override
  String get listingSellerCardTitle => 'বিক্রেতা';

  @override
  String get listingViewProfile => 'প্রোফাইল দেখুন';

  @override
  String get listingChatWithSeller => 'বিক্রেতার সাথে চ্যাট করুন';

  @override
  String get listingSave => 'সংরক্ষণ';

  @override
  String get listingSaved => 'সংরক্ষিত';

  @override
  String get listingReport => 'লিস্টিং রিপোর্ট করুন';

  @override
  String get listingReportSubmitted => 'রিপোর্ট জমা হয়েছে। ধন্যবাদ।';

  @override
  String get listingCancel => 'বাতিল';

  @override
  String get listingSubmit => 'জমা দিন';

  @override
  String get listingDetailsOptional => 'অতিরিক্ত বিবরণ (ঐচ্ছিক)';

  @override
  String get listingAreaConverterTitle => 'আয়তন ও একক দর';

  @override
  String get listingEmiEstimatorTitle => 'আনুমানিক EMI ক্যালকুলেটর';

  @override
  String get listingEmiMonthlyLabel => 'মাসিক EMI';

  @override
  String get listingDownPaymentLabel => 'ডাউন পেমেন্ট';

  @override
  String get listingInterestRateLabel => 'সুদের হার';

  @override
  String get listingTenureLabel => 'মেয়াদ';

  @override
  String get listingGadgetCalloutsTitle => 'মূল বৈশিষ্ট্যসমূহ';

  @override
  String get listingBatteryHealth => 'ব্যাটারির স্বাস্থ্য';

  @override
  String get listingBillAvailable => 'মূল বিল';

  @override
  String get listingBoxAvailable => 'মূল বক্স';

  @override
  String get listingWarrantyLabel => 'ওয়ারেন্টি';

  @override
  String get listingPickupSizeLabel => 'পিকআপের আকার';

  @override
  String get listingReasonScam => 'প্রতারণা / স্ক্যাম';

  @override
  String get listingReasonMisleading => 'বিভ্রান্তিকর তথ্য';

  @override
  String get listingReasonOffensive => 'আপত্তিকর বিষয়বস্তু';

  @override
  String get listingReasonOther => 'অন্যান্য';

  @override
  String get listingAskQuestionTitle => 'একটি প্রকাশ্য প্রশ্ন করুন';

  @override
  String get listingAskQuestionHint =>
      'যেমন: মূল বিল বা সার্ভিস হিস্ট্রি কি আছে?';

  @override
  String get listingPostQuestion => 'প্রশ্ন পোস্ট করুন';

  @override
  String get listingYou => 'আপনি';

  @override
  String get listingReasonProhibitedItem => 'নিষিদ্ধ আইটেম';

  @override
  String get listingReasonWrongCategory => 'ভুল বিভাগ';

  @override
  String get listingReasonDuplicate => 'ডুপ্লিকেট বিজ্ঞাপন';

  @override
  String get listingReasonAlreadySold => 'ইতিমধ্যে বিক্রি হয়েছে';

  @override
  String get listingReportSheetSubtitle =>
      'একটি কারণ বেছে নিন। রিপোর্ট করা বিজ্ঞাপন সাথে সাথে আপনার ফিড থেকে লুকিয়ে যায়।';

  @override
  String get listingReportSubmitError =>
      'এই মুহূর্তে রিপোর্ট জমা দেওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';

  @override
  String get listingReportSubmittedTitle => 'রিপোর্ট জমা হয়েছে';

  @override
  String get listingReportSubmittedHiddenBody =>
      'রিপোর্ট জমা হয়েছে — এই বিজ্ঞাপনটি আপনার ফিড থেকে লুকানো হয়েছে।';

  @override
  String get listingReportQuarantinedBody =>
      'নিরাপত্তা পর্যালোচনার জন্য এই বিজ্ঞাপনটি সাময়িকভাবে স্থগিত করা হয়েছে।';

  @override
  String get listingBlockSellerError =>
      'এই মুহূর্তে বিক্রেতাকে ব্লক করা যায়নি।';

  @override
  String get listingBlockSeller => 'বিক্রেতা ব্লক করুন';

  @override
  String get listingDone => 'সম্পন্ন';

  @override
  String get listingSellerBlockedSnackbar =>
      'বিক্রেতাকে ব্লক করা হয়েছে। আপনি আর তার বিজ্ঞাপন দেখবেন না।';

  @override
  String get listingFallbackBandExplanation =>
      'কাছাকাছি তুলনামূলক লিস্টিং থেকে অনুমান করা হয়েছে।';

  @override
  String listingTotalPrice(String exactTotal) {
    return 'মোট দাম: $exactTotal';
  }

  @override
  String listingTotalPriceForQty(String exactTotal, String qty) {
    return 'মোট দাম: $qty-এর জন্য $exactTotal';
  }

  @override
  String get listingAskAi => 'AI-কে জিজ্ঞাসা করুন';

  @override
  String listingSellerSoldCount(int count) {
    return '$countটি বিক্রিত';
  }

  @override
  String get listingPhoneVerified => 'ফোন যাচাইকৃত';

  @override
  String get listingEmailVerified => 'ইমেল যাচাইকৃত';

  @override
  String get listingIdVerified => 'পরিচয় যাচাইকৃত';

  @override
  String get listingVerifiedDealer => 'যাচাইকৃত ডিলার';

  @override
  String get listingVerified => 'যাচাইকৃত';

  @override
  String get listingFairPriceWhy => 'কেন?';

  @override
  String get listingFairPriceWhyTitle => 'এই দাম কীভাবে অনুমান করা হয়েছে';

  @override
  String listingFairPriceComparables(int count) {
    return '$countটি তুলনামূলক';
  }

  @override
  String listingFairPriceRadius(String radiusKm) {
    return '$radiusKm KM ব্যাসার্ধ';
  }

  @override
  String listingFairPriceWindow(int days) {
    return 'গত $days দিন';
  }

  @override
  String listingFairPriceMedian(String median) {
    return 'গড় দাম: $median';
  }

  @override
  String get listingGotIt => 'বুঝেছি';

  @override
  String listingPriceHistoryTitle(int count) {
    return 'দামের ইতিহাস ($count)';
  }

  @override
  String get listingPriceEventListed => 'তালিকাভুক্ত';

  @override
  String get listingPriceEventDropped => 'দাম কমেছে';

  @override
  String get listingPriceEventRaised => 'দাম বেড়েছে';

  @override
  String get listingPriceEventRelisted => 'পুনরায় তালিকাভুক্ত';

  @override
  String get listingPriceEventStatusUpdated => 'অবস্থা আপডেট হয়েছে';

  @override
  String listingQaTitle(int count) {
    return 'প্রকাশ্য প্রশ্নোত্তর ($count)';
  }

  @override
  String get listingQaEmpty =>
      'এখনও কোনো প্রশ্ন নেই। বিক্রেতাকে প্রকাশ্য প্রশ্ন করুন।';

  @override
  String get listingQaOwnerBadge => 'মালিক';

  @override
  String get listingQaAskButton => 'প্রশ্ন করুন';

  @override
  String get listingInspectedBadge => 'পরিদর্শনকৃত';

  @override
  String listingInspectedScorePassed(String score) {
    return '$scoreটি চেকপয়েন্ট উত্তীর্ণ';
  }

  @override
  String listingInspectedPartnerDate(String partnerName, String date) {
    return 'সহযোগী: $partnerName • $date';
  }

  @override
  String get listingViewInspectionReport => 'পরিদর্শন রিপোর্ট দেখুন';

  @override
  String get meHubTitle => 'আমি';

  @override
  String get meGuestTitle => 'Sell-Ox-এ স্বাগতম';

  @override
  String get meGuestSubtitle =>
      'লিস্টিং পোস্ট করতে, দাম কমার খবর পেতে এবং নিরাপদে চ্যাট করতে সাইন ইন করুন।';

  @override
  String get meSignInCta => 'সাইন ইন / অ্যাকাউন্ট তৈরি করুন';

  @override
  String get meEditProfile => 'সম্পাদনা';

  @override
  String get meEditProfileTitle => 'প্রোফাইল সম্পাদনা';

  @override
  String get meDisplayNameLabel => 'প্রদর্শিত নাম';

  @override
  String get meSave => 'সংরক্ষণ';

  @override
  String get meCancel => 'বাতিল';

  @override
  String get meViewPublicProfile => 'ক্রেতারা যেমন দেখেন';

  @override
  String get mePhoneVerified => 'ফোন';

  @override
  String get meEmailVerified => 'ইমেল';

  @override
  String get meIdVerified => 'পরিচয় যাচাইকৃত';

  @override
  String get meProBadge => 'Pro';

  @override
  String get meVerifyPhoneNudge =>
      'লিস্টিং প্রকাশ করতে মোবাইল নম্বর যাচাই করুন';

  @override
  String get meStatActive => 'সক্রিয়';

  @override
  String get meStatSold => 'বিক্রিত';

  @override
  String get meStatRating => 'রেটিং';

  @override
  String get meStatAvgReply => 'গড় উত্তর';

  @override
  String get meStatViews => 'ভিউ';

  @override
  String get meStatChats => 'চ্যাট';

  @override
  String meQuotaLabel(int used, int limit) {
    return '$limit-টির মধ্যে $usedটি সক্রিয় লিস্টিং ব্যবহৃত';
  }

  @override
  String get meQuotaFull =>
      'সক্রিয় সীমা পূর্ণ — একটি আইটেম বিক্রিত চিহ্নিত করুন বা আপগ্রেড করুন';

  @override
  String meMcpConnected(int pats, int used, int limit) {
    return 'MCP অনলাইন · $patsটি PAT · আজ $used/$limit';
  }

  @override
  String get meMcpDisconnected => 'Claude বা Gemini যুক্ত করতে ট্যাপ করুন';

  @override
  String mePendingActions(int count) {
    return '$countটি অনুমোদনের অপেক্ষায়';
  }

  @override
  String get meTileListings => 'আমার লিস্টিং';

  @override
  String get meTileReferrals => 'রেফার ও ফ্রি বুস্ট';

  @override
  String get meTileSaved => 'সংরক্ষিত';

  @override
  String get meTileAlerts => 'অ্যালার্ট';

  @override
  String get meTileAi => 'আপনার AI যুক্ত করুন';

  @override
  String get meTileVerification => 'যাচাইকরণ';

  @override
  String get meTileNotifications => 'বিজ্ঞপ্তি';

  @override
  String get meTileSettings => 'সেটিংস';

  @override
  String get meTileAssistant => 'AI সহকারী';

  @override
  String get meTileAgentApprovals => 'এজেন্ট অ্যাকশন অনুমোদন';

  @override
  String get meReferralBannerTitle => 'রেফার করে ফ্রি বিজ্ঞাপন বুস্ট আনলক করুন';

  @override
  String meReferralBannerSubtitle(int monthlyLimit, int boostCredits) {
    return 'মাসিক সীমা: $monthlyLimitটি বিজ্ঞাপন (প্রতি বন্ধুর জন্য +5) · $boostCreditsটি ফ্রি 5-দিনের বুস্ট';
  }

  @override
  String get meMyListingsTitle => 'আমার লিস্টিং';

  @override
  String get meNewListing => 'নতুন লিস্টিং';

  @override
  String get meRetry => 'আবার চেষ্টা করুন';

  @override
  String get meLoadError => 'লিস্টিং লোড করা যায়নি';

  @override
  String get meActionFailed =>
      'অ্যাকশন ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';

  @override
  String get meStatusActive => 'সক্রিয়';

  @override
  String get meStatusDraft => 'খসড়া';

  @override
  String get meStatusPendingReview => 'পর্যালোচনাধীন';

  @override
  String get meStatusPaused => 'বিরতিতে';

  @override
  String get meStatusReserved => 'সংরক্ষিত';

  @override
  String get meStatusSold => 'বিক্রিত';

  @override
  String get meStatusExpired => 'মেয়াদোত্তীর্ণ';

  @override
  String get meStatusRemoved => 'সরানো হয়েছে';

  @override
  String get meStatusRejected => 'প্রত্যাখ্যাত';

  @override
  String get meStatusUnknown => 'অজানা';

  @override
  String get meEmptyActive => 'এখনও কোনো সক্রিয় লিস্টিং নেই';

  @override
  String get meEmptyDraft => 'কোনো খসড়া সংরক্ষিত নেই';

  @override
  String get meEmptyPendingReview => 'পর্যালোচনায় কিছু নেই';

  @override
  String get meEmptyPaused => 'কোনো বিরতিযুক্ত লিস্টিং নেই';

  @override
  String get meEmptyReserved => 'কোনো সংরক্ষিত লিস্টিং নেই';

  @override
  String get meEmptySold => 'বিক্রিত চিহ্নিত করা আইটেমগুলো এখানে দেখা যাবে';

  @override
  String get meEmptyExpired => 'কোনো মেয়াদোত্তীর্ণ লিস্টিং নেই';

  @override
  String get meEmptyDefault => 'কোনো লিস্টিং পাওয়া যায়নি';

  @override
  String meExpiresInDays(int days) {
    return '$daysদিনে মেয়াদ শেষ';
  }

  @override
  String get meActionEdit => 'সম্পাদনা';

  @override
  String get meActionPublish => 'প্রকাশ করুন';

  @override
  String get meActionPause => 'বিরতি দিন';

  @override
  String get meActionResume => 'পুনরায় চালু করুন';

  @override
  String get meActionReserve => 'সংরক্ষণ করুন';

  @override
  String get meActionMarkSold => 'বিক্রিত চিহ্নিত করুন';

  @override
  String get meActionRenew => 'নবায়ন করুন';

  @override
  String get meActionRelist => 'পুনরায় তালিকাভুক্ত করুন';

  @override
  String get meActionReleaseReservation => 'সংরক্ষণ ছাড়ুন';

  @override
  String get meActionDuplicate => 'অনুলিপি করুন';

  @override
  String get meActionDelete => 'মুছুন';

  @override
  String get meActionBoost => 'বুস্ট';

  @override
  String get meMarkSoldTitle => 'লিস্টিংটি বিক্রিত হিসেবে চিহ্নিত করুন';

  @override
  String get meSoldOutsideOption => 'Sell-Ox-এর বাইরে বিক্রি হয়েছে';

  @override
  String get meSoldPriceLabel => 'বিক্রয় মূল্য (₹, ঐচ্ছিক)';

  @override
  String get meConfirmMarkSold => 'বিক্রিত নিশ্চিত করুন';

  @override
  String get meDeleteTitle => 'এই লিস্টিংটি মুছবেন?';

  @override
  String get meDeleteMessage =>
      'এই লিস্টিংটি অনুসন্ধান ও মানচিত্র থেকে সরিয়ে ফেলা হবে।';

  @override
  String get meBatchDraftsButton => 'ব্যাচ খসড়া';

  @override
  String meReferralBoostActivated(int days, String title) {
    return '🎉 $title-এর জন্য $days-দিনের ফ্রি রেফারেল বুস্ট সক্রিয় হয়েছে!';
  }

  @override
  String get mePaidBoostComingSoon =>
      'পেইড বুস্ট চেকআউট শীঘ্রই আসছে — ফ্রি বুস্ট আনলক করতে বন্ধুদের আমন্ত্রণ জানান।';

  @override
  String meBatchDraftsCreated(int count) {
    return '$countটি ডিলার খসড়া তৈরি হয়েছে';
  }

  @override
  String meReferralCodeCopied(String code) {
    return 'রেফারেল কোড $code কপি হয়েছে!';
  }

  @override
  String get meReferralCodeInvalid =>
      'একটি বৈধ রেফারেল কোড লিখুন (যেমন: SX-ABC123)';

  @override
  String get meReferralCodeApplied => 'রেফারেল কোড সফলভাবে প্রয়োগ হয়েছে!';

  @override
  String get meReferralCodeApplyError => 'রেফারেল কোড প্রয়োগ করা যায়নি।';

  @override
  String get meReferralLoadError => 'রেফারেল পুরস্কার লোড করা যায়নি';

  @override
  String get meReferralMilestonesTitle => '3-ধাপের পুরস্কার মাইলফলক';

  @override
  String get meReferralRecentTitle => 'সাম্প্রতিক রেফারেল';

  @override
  String get meReferralHeroTitle =>
      'বন্ধুদের আমন্ত্রণ জানান ও ফ্রি বুস্ট আনলক করুন';

  @override
  String get meReferralHeroSubtitle =>
      'আপনার বন্ধুরা Sell-Ox-এ যোগ দিয়ে ফোন যাচাই করলে, প্রতিটি বন্ধুর জন্য আপনি পাবেন +5টি বিজ্ঞাপন/মাস (সর্বোচ্চ 255) এবং প্রতি 3য় বন্ধুর জন্য 3টি ফ্রি 5-দিনের বুস্ট!';

  @override
  String get meReferralYourCodeLabel => 'আপনার রেফারেল কোড';

  @override
  String get meReferralCopyCode => 'কোড কপি করুন';

  @override
  String get meReferralShareInviteLink => 'আমন্ত্রণ লিংক শেয়ার করুন';

  @override
  String get meReferralShareWhatsApp => 'WhatsApp-এ শেয়ার করুন';

  @override
  String get meReferralLiveRewardsTitle => 'আপনার বর্তমান পুরস্কার';

  @override
  String get meReferralMonthlyAdLimitLabel => 'মাসিক বিজ্ঞাপনের সীমা';

  @override
  String meReferralMonthlyAdLimitValue(int limit) {
    return '$limit / মাস';
  }

  @override
  String meReferralBonusActiveUntil(int bonus, String expiry) {
    return '$expiry পর্যন্ত +$bonus/মাস বোনাস সক্রিয়';
  }

  @override
  String get meReferralBaseLimitSubtitle =>
      '5টি বিজ্ঞাপন / মাস + প্রতি বন্ধুর জন্য 5';

  @override
  String meReferralFreeBoostCreditsLabel(int days) {
    return 'ফ্রি $days-দিনের বুস্ট ক্রেডিট';
  }

  @override
  String meReferralBoostCreditsAvailable(int count) {
    return '$countটি উপলব্ধ';
  }

  @override
  String meReferralBoostCreditsTotal(int total) {
    return 'আনলককৃত $total-টির মধ্যে';
  }

  @override
  String get meReferralVerifiedLabel => 'যাচাইকৃত রেফারেল';

  @override
  String meReferralJoinedCount(int count) {
    return '$countজন যোগ দিয়েছেন';
  }

  @override
  String meReferralPendingVerification(int count) {
    return '+$countজন ফোন যাচাইয়ের অপেক্ষায়';
  }

  @override
  String get meReferralPhoneVerifiedFriends => 'ফোন-যাচাইকৃত বন্ধু';

  @override
  String get meReferralClaimTitle => 'বন্ধুর রেফারেল কোড দাবি করুন';

  @override
  String get meReferralClaimSubtitle =>
      'আপনার বন্ধুর শেয়ার করা SX-XXXXXX আমন্ত্রণ কোড লিখুন।';

  @override
  String get meReferralCodeFieldLabel => 'রেফারেল কোড';

  @override
  String get meReferralApplyCode => 'কোড প্রয়োগ করুন';

  @override
  String meReferralReferredWith(String code) {
    return 'রেফারকৃত কোড: $code';
  }

  @override
  String get meReferralMilestoneUnlocked => 'আনলক হয়েছে ✓';

  @override
  String meReferralMilestoneInProgress(int current, int requiredCount) {
    return 'চলমান ($current/$requiredCount)';
  }

  @override
  String get meReferralMilestoneLocked => 'লক করা';

  @override
  String meReferralMilestoneStep(int tier) {
    return 'ধাপ $tier';
  }

  @override
  String meReferralActiveUntil(String expiry) {
    return '$expiry পর্যন্ত সক্রিয়';
  }

  @override
  String get meReferralStatusVerified => 'যাচাইকৃত';

  @override
  String get meReferralStatusPendingPhone => 'ফোন যাচাই বাকি';

  @override
  String get meBoostPlan3d => '3-দিনের বুস্ট';

  @override
  String get meBoostPlan7d => '7-দিনের বুস্ট';

  @override
  String get meBoostPlanTop7d => 'শীর্ষ স্থান (7 দিন)';

  @override
  String get meComingSoon => 'শীঘ্রই আসছে';

  @override
  String mePromotedPageCapNotice(int maxPerPage) {
    return 'প্রমোটেড লিস্টিং প্রতি পেজে সর্বোচ্চ <= $maxPerPageটি।';
  }

  @override
  String get mePromoted => 'প্রমোটেড';

  @override
  String get meBoostListing => 'লিস্টিং বুস্ট করুন';

  @override
  String get mePaidBoostCheckoutComingSoon => 'পেইড বুস্ট চেকআউট · শীঘ্রই আসছে';

  @override
  String mePriceDropTitle(String amount) {
    return 'আরও ক্রেতার কাছে পৌঁছাতে দাম $amount কমান';
  }

  @override
  String mePriceDropSuggestedWithWatchers(String suggested, int watchers) {
    return 'প্রস্তাবিত: $suggested • $watchersজন দর্শককে জানাবে।';
  }

  @override
  String mePriceDropSuggested(String suggested) {
    return 'প্রস্তাবিত দাম: $suggested';
  }

  @override
  String get mePriceDropApply => 'নতুন দাম প্রয়োগ করুন';

  @override
  String get mePriceDropDismiss => 'বাদ দিন';

  @override
  String meReferralBoostTitle(int days) {
    return '$days-দিনের ফ্রি রেফারেল বুস্ট';
  }

  @override
  String get meReferralBoostUnlockTitle =>
      'বন্ধুদের রেফার করে 5টি ফ্রি 5-দিনের বিজ্ঞাপন বুস্ট আনলক করুন!';

  @override
  String meReferralBoostFreeCreditSummary(int available) {
    return 'ফ্রি · 1টি বুস্ট ক্রেডিট ব্যবহৃত · $availableটি বাকি';
  }

  @override
  String meReferralBoostFreeCreditDesc(int days) {
    return 'আপনার বিজ্ঞাপন পুরো $days দিন সোনালী প্রমোটেড ব্যাজ এবং ব্রাউজ ও অনুসন্ধানে শীর্ষ স্থান পাবে।';
  }

  @override
  String meReferralBoostActivate(int days) {
    return '$days-দিনের ফ্রি বুস্ট সক্রিয় করুন';
  }

  @override
  String get meReferralBoostNoCreditsDesc =>
      'সর্বোচ্চ স্থানীয় দৃশ্যমানতাসহ 5টি ফ্রি 5-দিনের প্রমোটেড বুস্ট আনলক করতে 3জন যাচাইকৃত বন্ধুকে রেফার করুন।';

  @override
  String meReferralBoostProgress(int count) {
    return '$count / 3 বন্ধু রেফার করা হয়েছে';
  }

  @override
  String get meReferralBoostShareNow => 'এখনই আমন্ত্রণ লিংক শেয়ার করুন';

  @override
  String get meReferralBoostViewMilestones => 'রেফারেল মাইলফলক দেখুন';

  @override
  String get meReferralBoostPaidPlansLabel =>
      'পেইড বুস্ট প্ল্যান (3-দিন / 7-দিন / শীর্ষ স্থান)';

  @override
  String get meBatchQueueSemantics => 'ডিলার ব্যাচ খসড়া পর্যালোচনা সারি';

  @override
  String get meBatchQueueTitle => 'ব্যাচ খসড়া সারি';

  @override
  String meBatchQueueOverCap(int max, int total, int excess) {
    return 'প্রতি জমা দেওয়ার জন্য ব্যাচ আমদানি <= $maxটি খসড়ায় সীমাবদ্ধ ($totalটি লোড হয়েছে)। চালিয়ে যেতে $excessটি সরান।';
  }

  @override
  String meBatchQueueSelected(int count) {
    return '$countটি নির্বাচিত';
  }

  @override
  String get meBatchQueueClearSelection => 'নির্বাচন মুছুন';

  @override
  String get meBatchQueueSelectAll => 'সব বৈধ নির্বাচন করুন';

  @override
  String meBatchQueueMore(int count) {
    return 'সারিতে আরও +$countটি খসড়া';
  }

  @override
  String meBatchQueueCreate(int count) {
    return '$countটি খসড়া তৈরি করুন';
  }

  @override
  String get meFunnelWindow7d => '7 দিন';

  @override
  String get meFunnelWindow30d => '30 দিন';

  @override
  String get meFunnelWindow90d => '90 দিন';

  @override
  String get meFunnelStageViews => 'ভিউ';

  @override
  String get meFunnelStageSaves => 'সংরক্ষণ';

  @override
  String get meFunnelStageChats => 'চ্যাট';

  @override
  String get meFunnelStageOffers => 'অফার';

  @override
  String get meFunnelStageDeals => 'ডিল';

  @override
  String get meFunnelSemantics => 'বিক্রেতা ফানেল বিশ্লেষণ';

  @override
  String get meFunnelTitle => 'বিক্রেতা ফানেল';

  @override
  String get notifTitle => 'বিজ্ঞপ্তি';

  @override
  String get notifMarkAllRead => 'সব পড়া হয়েছে চিহ্নিত করুন';

  @override
  String get notifFilterAll => 'সব';

  @override
  String get notifFilterUnread => 'শুধু অপঠিত';

  @override
  String get notifEmptyTitle => 'আপনার সব বিজ্ঞপ্তি দেখা হয়ে গেছে!';

  @override
  String get notifEmptySubtitle =>
      'সংরক্ষিত অনুসন্ধান, অফার এবং চ্যাটের অ্যালার্ট এখানে দেখা যায়।';

  @override
  String get notifLoadError => 'বিজ্ঞপ্তি রিফ্রেশ করা যায়নি';

  @override
  String get notifMarkAllError =>
      'বিজ্ঞপ্তিগুলো পড়া হয়েছে চিহ্নিত করা যায়নি';

  @override
  String get notifRetry => 'আবার চেষ্টা করুন';

  @override
  String get notifActionOpenChat => 'চ্যাট খুলুন';

  @override
  String get notifActionViewOffer => 'অফার দেখুন';

  @override
  String get notifActionViewVisit => 'ভিজিট দেখুন';

  @override
  String get notifActionReviewAction => 'অ্যাকশন পর্যালোচনা করুন';

  @override
  String get notifActionViewListing => 'লিস্টিং দেখুন';

  @override
  String get notifActionViewAlerts => 'অ্যালার্ট দেখুন';

  @override
  String get notifActionViewReview => 'রিভিউ দেখুন';

  @override
  String get notifActionSecuritySettings => 'নিরাপত্তা সেটিংস';

  @override
  String get notifActionViewDetails => 'বিস্তারিত দেখুন';

  @override
  String savedTitle(int count) {
    return 'সংরক্ষিত ($count)';
  }

  @override
  String get savedCompareToggle => 'তুলনা';

  @override
  String get savedAlertsTooltip => 'অ্যালার্ট';

  @override
  String get savedToggleLayoutTooltip => 'লেআউট বদলান';

  @override
  String get savedCompareBanner => 'পাশাপাশি তুলনা করতে 2–4টি লিস্টিং বেছে নিন';

  @override
  String savedCompareCta(int count) {
    return 'তুলনা ($count)';
  }

  @override
  String get savedCompareMaxToast => 'সর্বোচ্চ 4টি লিস্টিং তুলনা করা যায়';

  @override
  String savedPriceDropSinceSaved(String formattedDrop, int pct) {
    return 'সংরক্ষণের পর -$formattedDrop (-$pct%)';
  }

  @override
  String savedWasPrice(String formatted) {
    return 'আগে ছিল $formatted';
  }

  @override
  String get savedStatusSold => 'বিক্রিত';

  @override
  String get savedStatusExpired => 'মেয়াদোত্তীর্ণ';

  @override
  String get savedStatusRemoved => 'সরানো হয়েছে';

  @override
  String get savedFindSimilar => 'অনুরূপ খুঁজুন';

  @override
  String get savedRemove => 'সরান';

  @override
  String get savedRemovedToast => 'সংরক্ষিত তালিকা থেকে সরানো হয়েছে';

  @override
  String get savedUndo => 'পূর্বাবস্থায় ফেরান';

  @override
  String get savedUnwatchError => 'সংরক্ষিত আইটেম আপডেট করা যায়নি';

  @override
  String get savedEmptyTitle => 'এখনও কোনো সংরক্ষিত আইটেম নেই';

  @override
  String get savedEmptySubtitle =>
      'দাম কমার খবর পেতে যেকোনো লিস্টিংয়ের হার্ট আইকনে ট্যাপ করুন।';

  @override
  String get savedExploreNearby => 'কাছাকাছি খুঁজুন';

  @override
  String get savedLoadError => 'সংরক্ষিত আইটেম লোড করা যায়নি';

  @override
  String get savedRetry => 'আবার চেষ্টা করুন';

  @override
  String savedPriceDropSemantic(String amount, int pct, String original) {
    return 'দাম $amount ($pct%) কমেছে, আগে ছিল $original';
  }

  @override
  String savedCustomAreaWithCount(int count) {
    return 'কাস্টম এলাকা ($countটি বিন্দু)';
  }

  @override
  String get savedCustomArea => 'কাস্টম এলাকা';

  @override
  String get searchHint => 'চেষ্টা করুন \"iPhone 14 under 45k in Bengaluru\"';

  @override
  String get searchRecentSearches => 'সাম্প্রতিক অনুসন্ধান';

  @override
  String get searchClearAll => 'সব মুছুন';

  @override
  String get searchNearbyLocalities => 'কাছাকাছি এলাকা';

  @override
  String get searchTryExamples => 'Manglish ও মালায়ালাম চেষ্টা করুন';

  @override
  String get searchViewOnMap => 'মানচিত্রে দেখুন';

  @override
  String get searchOpenInBrowse => 'ব্রাউজে খুলুন';

  @override
  String get searchParsedFiltersLabel => 'বিশ্লেষিত ফিল্টার';

  @override
  String get searchParseFallbackNotice =>
      'স্মার্ট বিশ্লেষণ অনুপলব্ধ — কিওয়ার্ড মিল দেখানো হচ্ছে';

  @override
  String get searchEditPriceTitle => 'সর্বোচ্চ দাম সম্পাদনা করুন';

  @override
  String get searchApply => 'প্রয়োগ করুন';

  @override
  String get searchRemoveLimit => 'সীমা সরান';

  @override
  String get searchCancel => 'বাতিল';

  @override
  String get searchNoResultsTitle => 'কোনো মিলযুক্ত লিস্টিং পাওয়া যায়নি';

  @override
  String get searchNoResultsSubtitle =>
      'একটি ফিল্টার চিপ সরিয়ে বা অনুসন্ধানের শব্দ বিস্তৃত করে চেষ্টা করুন।';

  @override
  String get searchErrorLoading => 'অনুসন্ধানের ফলাফল লোড করা যায়নি';

  @override
  String get searchRetry => 'আবার চেষ্টা করুন';

  @override
  String searchResultsCount(int count) {
    return '$countটি ফলাফল';
  }

  @override
  String get searchAreaSuggestion1 => 'Bengaluru';

  @override
  String get searchAreaSuggestion2 => 'Mumbai';

  @override
  String get searchAreaSuggestion3 => 'Delhi NCR';

  @override
  String get searchAreaSuggestion4 => 'Hyderabad';

  @override
  String get searchAreaSuggestion5 => 'Kochi';

  @override
  String searchVoiceSearchTitle(String localeTag) {
    return 'ভয়েস অনুসন্ধান ($localeTag)';
  }

  @override
  String get searchVoiceHint =>
      'কীবোর্ড মাইক ব্যবহার করে বলুন বা একটি দ্রুত বাক্যাংশে ট্যাপ করুন...';

  @override
  String get searchVoiceSample1 => 'Activa under 60k in Bengaluru';

  @override
  String get searchVoiceSample2 => 'iPhone 14 under 45k Mumbai';

  @override
  String get searchVoiceSample3 => '2 BHK rent in Kochi';

  @override
  String get searchActionLabel => 'খুঁজুন';

  @override
  String get searchPhotoSearchChip => 'ছবি দিয়ে খুঁজুন';

  @override
  String get searchVisualAppBarTitle => 'ছবি দিয়ে অনুসন্ধান';

  @override
  String get searchVisualOfflineBanner =>
      'ছবি অনুসন্ধান সেবা অনুপলব্ধ — অনলাইনে এসে আবার চেষ্টা করুন।';

  @override
  String get searchVisualTakePhoto => 'ছবি তুলুন';

  @override
  String get searchVisualFromGallery => 'গ্যালারি থেকে';

  @override
  String get searchVisualTrySamples => 'নমুনা ভিজ্যুয়াল অনুসন্ধান চেষ্টা করুন';

  @override
  String searchVisualMatchesTitle(int count) {
    return 'ভিজ্যুয়াল মিল ($count)';
  }

  @override
  String searchVisualSimilarityBadge(int percent) {
    return '$percent% মিল';
  }

  @override
  String get searchVisualEmptyTitle =>
      'কাছাকাছি কোনো মিলযুক্ত লিস্টিং পাওয়া যায়নি';

  @override
  String get searchVisualEmptySubtitle =>
      'অন্য কোনো অ্যাঙ্গেল চেষ্টা করুন বা কাছাকাছি সব বিভাগ ব্রাউজ করুন।';

  @override
  String get searchVisualBrowseNearby => 'কাছাকাছি ব্রাউজ করুন';

  @override
  String get searchPhotoCardTitle => 'ছবি দিয়ে খুঁজুন';

  @override
  String get searchPhotoIdleSubtitle =>
      'কাছাকাছি অনুরূপ আইটেম খুঁজতে একটি ছবি বেছে নিন';

  @override
  String get searchPhotoPickingSubtitle => 'ফটো পিকার খোলা হচ্ছে...';

  @override
  String get searchPhotoAnalyzingSubtitle => 'ছবি বিশ্লেষণ করা হচ্ছে...';

  @override
  String searchPhotoMatchedCategory(String category) {
    return 'মিলে যাওয়া বিভাগ: $category';
  }

  @override
  String get searchPhotoReadySubtitle => 'মেলানোর জন্য ছবি প্রস্তুত';

  @override
  String get searchPhotoErrorSubtitle =>
      'ছবি বিশ্লেষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';

  @override
  String get searchPhotoClearTooltip => 'ছবি মুছুন';

  @override
  String get searchPhotoChooseButton => 'ছবি বেছে নিন';

  @override
  String get searchVoiceListening => 'শুনছি...';

  @override
  String get searchVoiceSwitchLanguage => 'ভয়েস ভাষা বদলান';

  @override
  String get sellTitle => 'একটি আইটেম বিক্রি করুন';

  @override
  String sellEditTitle(String code) {
    return '$code সম্পাদনা করুন';
  }

  @override
  String get sellStepPhotos => 'ছবি';

  @override
  String get sellStepSpecs => 'বিবরণ';

  @override
  String get sellStepLocation => 'অবস্থান';

  @override
  String get sellStepPrice => 'দাম';

  @override
  String get sellStepReview => 'পর্যালোচনা';

  @override
  String get sellPhoneGateTitle => 'আগে আপনার ফোন যাচাই করুন';

  @override
  String get sellPhoneGateSubtitle =>
      'Sell-Ox নিরাপদ রাখতে লিস্টিং তৈরির আগে ফোন OTP যাচাই প্রয়োজন।';

  @override
  String get sellVerifyNow => 'এখনই ফোন যাচাই করুন';

  @override
  String get sellPickModeTitle => 'একটি বিভাগ মোড বেছে নিন';

  @override
  String get sellPickCategoryTitle => 'বিভাগ নির্বাচন করুন';

  @override
  String get sellAddFromCamera => 'ক্যামেরা';

  @override
  String get sellAddFromGallery => 'গ্যালারি';

  @override
  String get sellCoverBadge => 'কভার';

  @override
  String get sellInAppBadge => 'ইন-অ্যাপ';

  @override
  String get sellProcessingBadge => 'প্রক্রিয়াকরণ চলছে...';

  @override
  String get sellFailedBadge => 'ব্যর্থ';

  @override
  String get sellWaitingForCategory => 'বিভাগ বেছে নেওয়ার পর আপলোড হবে';

  @override
  String get sellWaitingToUpload => 'আপলোডের অপেক্ষায়';

  @override
  String get sellRetryUpload => 'পুনরায় আপলোড করুন';

  @override
  String get sellPhotosInProgress =>
      'আপনার ছবিগুলো এখনও প্রস্তুত হচ্ছে। প্রস্তুত হলেই প্রকাশ করতে পারবেন।';

  @override
  String get sellPhotoHint =>
      'কমপক্ষে 1টি ছবি যোগ করুন (সর্বোচ্চ 15টি)। কভার ছবি বদলাতে টাইল টেনে সাজান।';

  @override
  String get sellCannotDeleteLastActivePhoto =>
      'সক্রিয় লিস্টিংয়ের শেষ ছবিটি মুছে ফেলা যায় না।';

  @override
  String get sellListingTypeLabel => 'লিস্টিংয়ের ধরন';

  @override
  String get sellTypeSale => 'বিক্রি';

  @override
  String get sellTypeRent => 'ভাড়া';

  @override
  String get sellTypeGiveaway => 'বিনামূল্যে প্রদান';

  @override
  String get sellConditionLabel => 'অবস্থা';

  @override
  String get sellTitleLabel => 'শিরোনাম *';

  @override
  String get sellTitleHint => 'যেমন: Honda Activa 6G 2022';

  @override
  String get sellDescriptionLabel => 'বর্ণনা';

  @override
  String get sellDescriptionHint =>
      'মূল বিবরণ, বয়স এবং কোনো ত্রুটি থাকলে উল্লেখ করুন।';

  @override
  String get sellLocalitySearchHint => 'ভারতের যেকোনো এলাকা খুঁজুন';

  @override
  String get sellUseGps => 'GPS ব্যবহার করুন';

  @override
  String get sellOutsideServiceArea =>
      'অনুগ্রহ করে ভারতের ভেতরে একটি বৈধ অবস্থান নির্বাচন করুন। আপনি এটি খসড়া হিসেবেও সংরক্ষণ করতে পারেন।';

  @override
  String get sellPrivacyLabel => 'অবস্থানের গোপনীয়তা';

  @override
  String get sellPrecisionApproximate => 'আনুমানিক (250–600m)';

  @override
  String get sellPrecisionApproximateDesc =>
      'সুপারিশকৃত। সঠিক পিন 250–600m সরিয়ে রাখে এবং প্লটের সীমানা লুকায়।';

  @override
  String get sellPrecisionExact => 'সঠিক অবস্থান';

  @override
  String get sellPrecisionExactWarning =>
      'সতর্কতা: আপনার সঠিক পিন এবং প্লটের সীমানা প্রকাশ্যে দেখা যাবে।';

  @override
  String get sellBoundaryTitle => 'প্লট সীমানা অঙ্কনকারী';

  @override
  String get sellBoundaryHint =>
      'প্লটের রূপরেখা আঁকতে মানচিত্রে কোণাগুলোতে ট্যাপ করুন (সর্বনিম্ন 3টি বিন্দু)।';

  @override
  String get sellBoundarySelfIntersectError =>
      'সীমানার রেখাগুলো একে অপরকে ছেদ করতে পারবে না।';

  @override
  String get sellBoundaryApproxWarning =>
      'অবস্থানের সঠিকতা \'সঠিক অবস্থান\' সেট না করা পর্যন্ত প্লটের সীমানা প্রকাশ্যে লুকানো থাকবে।';

  @override
  String get sellUndo => 'পূর্বাবস্থায় ফেরান';

  @override
  String get sellClear => 'মুছুন';

  @override
  String get sellApplyArea => 'লিস্টিংয়ে আয়তন প্রয়োগ করুন';

  @override
  String get sellPriceLabel => 'দাম (₹ INR) *';

  @override
  String get sellItemPriceLabel => 'আইটেমের দাম (₹ INR)';

  @override
  String get sellItemPriceHelper => 'আইটেমের সম্পূর্ণ দাম';

  @override
  String get sellMonthlyRentLabel => 'মাসিক ভাড়া (₹ / মাস)';

  @override
  String get sellTotalPlotPriceLabel => 'মোট প্লটের দাম (₹)';

  @override
  String get sellTotalLotPriceLabel => 'মোট লটের দাম (₹)';

  @override
  String get sellTotalPropertyPriceLabel => 'মোট সম্পত্তির দাম (₹)';

  @override
  String get sellTotalPriceSegment => 'মোট দাম';

  @override
  String sellPricePerUnitLabel(String unitTitle) {
    return 'প্রতি $unitTitle দাম (₹)';
  }

  @override
  String get sellPlotAreaInlineLabel => 'প্লটের আয়তন';

  @override
  String get sellLotQuantityInlineLabel => 'লটের পরিমাণ';

  @override
  String get sellUnitInlineLabel => 'একক';

  @override
  String sellUseDrawnPlotAreaChip(String centsText) {
    return 'আঁকা প্লটের আয়তন ব্যবহার করুন ($centsText cent)';
  }

  @override
  String sellEnterPlotAreaPrompt(String unitPlural) {
    return 'মোট লিস্টিং মূল্য হিসাব করতে উপরে $unitPlural-এ প্লটের আয়তন লিখুন।';
  }

  @override
  String get sellEnterLotQtyPrompt =>
      'মোট লিস্টিং মূল্য হিসাব করতে উপরে লটের পরিমাণ (2+) লিখুন।';

  @override
  String get sellPerUnitRateHeading => 'প্রতি একক দর';

  @override
  String get sellTotalListingPriceHeading => 'মোট দাম';

  @override
  String get sellFreeGiveawayNote =>
      'বিনামূল্যে প্রদানের লিস্টিং ₹0 (ফ্রি)-এ নির্ধারিত।';

  @override
  String get sellMissingZeroWarning =>
      'এই দাম অনুরূপ লিস্টিংয়ের চেয়ে অনেক কম মনে হচ্ছে। আপনি কি একটি শূন্য বাদ দিয়েছেন?';

  @override
  String get sellNegotiableLabel => 'দাম আলোচনা সাপেক্ষ';

  @override
  String get sellExchangeLabel => 'বিনিময়ে আগ্রহী';

  @override
  String get sellReviewTitle => 'প্রকাশের জন্য প্রস্তুত?';

  @override
  String get sellCheckPhotos => 'কমপক্ষে 1টি প্রস্তুত ছবি';

  @override
  String get sellCheckCategory => 'বিভাগ নির্বাচিত';

  @override
  String get sellCheckTitle => 'শিরোনাম (5+ অক্ষর)';

  @override
  String get sellCheckPrice => 'বৈধ পূর্ণসংখ্যা INR দাম';

  @override
  String get sellCheckArea => 'বৈধ অবস্থান পিন';

  @override
  String get sellCheckBoundary => 'বৈধ সীমানা বহুভুজ';

  @override
  String get sellOfflineSavedHint =>
      'খসড়া স্থানীয়ভাবে সংরক্ষিত — অনলাইনে এলে সিঙ্ক হবে।';

  @override
  String get sellConnectToPublish => 'প্রকাশ করতে ইন্টারনেটে যুক্ত হন';

  @override
  String get sellBack => 'পেছনে';

  @override
  String get sellNext => 'পরবর্তী';

  @override
  String get sellSaveDraft => 'খসড়া সংরক্ষণ';

  @override
  String get sellPublish => 'লিস্টিং প্রকাশ করুন';

  @override
  String get sellSaveChanges => 'পরিবর্তন সংরক্ষণ করুন';

  @override
  String get sellDiscardDraft => 'খসড়া বাতিল করুন';

  @override
  String get sellSaveAndExit => 'খসড়া সংরক্ষণ করে বের হন';

  @override
  String get sellExitConfirmTitle => 'যাওয়ার আগে আপনার খসড়া সংরক্ষণ করবেন?';

  @override
  String get sellPublishedTitle => 'লিস্টিং লাইভ হয়েছে!';

  @override
  String get sellPendingReviewTitle => 'লিস্টিং পর্যালোচনার জন্য জমা হয়েছে';

  @override
  String get sellDone => 'সম্পন্ন';

  @override
  String get sellVideoErrAlreadyAttached =>
      'প্রতি লিস্টিংয়ে শুধুমাত্র 1টি ছোট ভিডিও যুক্ত করা যায়।';

  @override
  String get sellVideoErrUnsupportedFormat =>
      'অসমর্থিত ফরম্যাট। MP4, MOV বা WebM ব্যবহার করুন।';

  @override
  String get sellVideoErrUnsupportedMime =>
      'অসমর্থিত MIME টাইপ। MP4, MOV বা WebM ব্যবহার করুন।';

  @override
  String get sellVideoErrInvalidDuration =>
      'ভিডিওর দৈর্ঘ্য 0 সেকেন্ডের বেশি হতে হবে।';

  @override
  String get sellVideoErrTooLong =>
      'ভিডিওটি 30 সেকেন্ড বা তার কম হতে হবে। বড় ভিডিওর জন্য YouTube লিংক দিন।';

  @override
  String get sellVideoErrInvalidSize => 'ভিডিও ফাইলটি খালি বলে মনে হচ্ছে।';

  @override
  String get sellVideoErrRawTooLarge =>
      'মূল ভিডিও 200 MB বা তার কম হতে হবে। বড় ভিডিওর জন্য YouTube লিংক ব্যবহার করুন।';

  @override
  String get sellVideoErrCompressedTooLarge =>
      'সংকুচিত ভিডিওটি এখনও 50 MB-এর বেশি। অনুগ্রহ করে ছোট করুন বা YouTube লিংক ব্যবহার করুন।';

  @override
  String get sellVideoErrPickerUnavailable =>
      'এই ডিভাইসে ভিডিও পিকার উপলব্ধ নেই।';

  @override
  String get sellVoiceLangEn => 'English';

  @override
  String get sellVoiceLangMl => 'മലയാളം';

  @override
  String get sellVoiceListening => 'শুনছি... থামাতে ট্যাপ করুন';

  @override
  String get sellVoiceDictate => 'বর্ণনা বলে লিখুন';

  @override
  String get sellHintNoPhotosTitle => 'কমপক্ষে 1টি ছবি যোগ করুন';

  @override
  String get sellHintNoPhotosBody =>
      'প্রকাশের আগে লিস্টিংয়ে একটি স্পষ্ট কভার ছবি প্রয়োজন।';

  @override
  String get sellHintFewPhotosTitle => 'দ্রুত উত্তরের জন্য আরও ছবি দিন';

  @override
  String get sellHintFewPhotosBody =>
      '3+ ছবিসহ লিস্টিংয়ে সাধারণত বেশি ক্রেতার চ্যাট আসে।';

  @override
  String get sellHintShortDescTitle => 'আপনার বর্ণনা বিস্তারিত করুন';

  @override
  String get sellHintShortDescBody =>
      'বয়স, অবস্থা এবং সাথে থাকা আনুষঙ্গিক সামগ্রী উল্লেখ করুন বা ভয়েস ইনপুট ব্যবহার করুন।';

  @override
  String get sellHintPriceMissingZeroTitle => 'দাম অস্বাভাবিকভাবে কম মনে হচ্ছে';

  @override
  String get sellHintPriceMissingZeroBody =>
      'অনুরূপ স্থানীয় লিস্টিংয়ের তুলনায় কোনো শূন্য বাদ পড়েছে কিনা যাচাই করুন।';

  @override
  String get sellHintPriceAboveMarketTitle =>
      'সাধারণ স্থানীয় দামের চেয়ে বেশি';

  @override
  String get sellHintPriceAboveMarketBody =>
      'প্রতিযোগিতামূলক দাম দিন অথবা দাম আলোচনা সাপেক্ষ হিসেবে চিহ্নিত করুন।';

  @override
  String sellVoiceSheetTitle(String localeId) {
    return 'ভয়েস বর্ণনা ($localeId)';
  }

  @override
  String get sellVoiceSheetHint =>
      'কীবোর্ড মাইক ব্যবহার করুন বা মূল কথাগুলো টাইপ করুন...';

  @override
  String get sellVoiceSheetAppend => 'বর্ণনায় যুক্ত করুন';

  @override
  String get sellGpsUnavailable =>
      'লাইভ GPS পড়া যায়নি — অনুগ্রহ করে লোকেশন অনুমতি/GPS পরীক্ষা করুন।';

  @override
  String sellModeConflictMessage(String suggestedLabel, String currentLabel) {
    return 'এটি $currentLabel-এর পরিবর্তে $suggestedLabel বলে মনে হচ্ছে।';
  }

  @override
  String sellModeConflictSwitch(String suggestedLabel) {
    return '$suggestedLabel-এ বদলান';
  }

  @override
  String get sellModeConflictKeep => 'বর্তমানটিই রাখুন';

  @override
  String get sellEnglishOnlyMessage =>
      'অনুগ্রহ করে লিস্টিংয়ের বিবরণ ইংরেজিতে লিখুন। ক্রেতারা স্বয়ংক্রিয়ভাবে তাদের ভাষার সেটিং অনুযায়ী দেখবেন।';

  @override
  String sellAutoCalculatedSqft(String formatted) {
    return 'স্বয়ংক্রিয় হিসাব: $formatted sqft';
  }

  @override
  String get sellPrivacyShiftTitle =>
      'গোপনীয় অবস্থান স্থানান্তর (সর্বোচ্চ 3 KM)';

  @override
  String get sellPrivacyShiftBody =>
      'পাবলিক পিন কাছাকাছি এলাকার 3 KM পর্যন্ত সরিয়ে আপনার সঠিক বাড়ি লুকান। আপনার আসল অবস্থান কখনও সংরক্ষিত বা ক্রেতাদের দেখানো হয় না।';

  @override
  String get sellPrivacyRadiusStandard => 'সাধারণ (250–600m)';

  @override
  String get sellPrivacyRadius1Km => '1 KM-এর মধ্যে';

  @override
  String get sellPrivacyRadius3Km => '3 KM-এর মধ্যে';

  @override
  String sellPrivacyShiftStatus(String maxKm, String offsetKm) {
    return 'সর্বোচ্চ ব্যাসার্ধ: $maxKm KM · বর্তমান সরানো: $offsetKm KM';
  }

  @override
  String get sellAiDraftTitle => 'AI ফটো খসড়া';

  @override
  String get sellAiDraftCta => 'AI দিয়ে স্বয়ংক্রিয় পূরণ';

  @override
  String get sellAiDraftApplyAll => 'সব প্রয়োগ করুন';

  @override
  String get sellAiDraftPromptLabel =>
      'AI-এর জন্য সংক্ষিপ্ত বিবরণ যোগ করুন (ঐচ্ছিক)';

  @override
  String get sellAiDraftPromptHint =>
      'যেমন: 10 cent plot 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k';

  @override
  String get sellAiDraftIdleBody =>
      'AI আপনার ছবি ও নোট থেকে বিভাগ, শিরোনাম, বর্ণনা, দাম ও বিবরণ পূরণ করে।';

  @override
  String get sellAiDraftSubmitting => 'AI বিশ্লেষণের জন্য ছবি জমা হচ্ছে...';

  @override
  String sellAiDraftPolling(int attempts) {
    return 'ছবি বিশ্লেষণ চলছে... (চেষ্টা $attempts)';
  }

  @override
  String get sellAiDraftContinueManually => 'ম্যানুয়ালি চালিয়ে যান';

  @override
  String get sellAiDraftContinueManuallyShort => 'ম্যানুয়ালি চালিয়ে যান';

  @override
  String sellAiDraftModeLockedWarning(String suggestedLabel) {
    return 'প্রকাশিত লিস্টিংয়ে বিভাগ লক করা থাকে। $suggestedLabel-এ পোস্ট করতে নতুন লিস্টিং তৈরি করুন।';
  }

  @override
  String sellAiDraftModeMismatchWarning(
      String suggestedLabel, String currentLabel) {
    return '$currentLabel-এর পরিবর্তে $suggestedLabel মনে হচ্ছে। স্বয়ংক্রিয়ভাবে বদলাতে \"সব প্রয়োগ করুন\" ট্যাপ করুন।';
  }

  @override
  String get sellAiDraftRegenerate => 'পুনরায় তৈরি করুন';

  @override
  String get sellAiDraftTimeout =>
      'AI স্বয়ংক্রিয় পূরণের সময় শেষ। ম্যানুয়ালি পূরণ করুন বা আবার চেষ্টা করুন।';

  @override
  String get sellAiDraftFailed =>
      'AI স্বয়ংক্রিয় পূরণ ব্যর্থ হয়েছে। ম্যানুয়ালি চালিয়ে যান বা আবার চেষ্টা করুন।';

  @override
  String get sellAiDraftRetry => 'আবার চেষ্টা করুন';

  @override
  String get sellHintsBannerTitle => 'প্রকাশের আগে';

  @override
  String sellBoundaryAreaLabel(String cents, int sqft) {
    return '$cents cent · $sqft sqft';
  }

  @override
  String get sellBoundaryFitPlot => 'প্লট ফিট করুন';

  @override
  String get sellVideoExternalUrlInvalid =>
      'একটি বৈধ YouTube, Instagram Reel বা Facebook ভিডিও লিংক লিখুন';

  @override
  String get sellVideoTitle => 'ছোট ভিডিও (ঐচ্ছিক)';

  @override
  String get sellVideoSubtitle =>
      '<= 30s · স্বয়ংক্রিয় সংকুচিত <= 30 MB (সর্বোচ্চ 50 MB)';

  @override
  String get sellVideoCancel => 'বাতিল';

  @override
  String get sellVideoAttach => 'যুক্ত করুন';

  @override
  String get sellVideoRemoveTooltip => 'ভিডিও সরান';

  @override
  String sellVideoOptimizing(int percent, String tier) {
    return 'দ্রুত আপলোডের জন্য ভিডিও অপ্টিমাইজ হচ্ছে… $percent% ($tier)';
  }

  @override
  String get sellVideoExternalUrlLabel =>
      'অথবা YouTube / Instagram / Facebook লিংক';

  @override
  String get sellVideoExternalUrlHelper =>
      'যেকোনো দৈর্ঘ্যের ভিডিও অনুমোদিত (ঐচ্ছিক)';

  @override
  String sellerMemberSince(String dateLabel) {
    return '$dateLabel থেকে সদস্য';
  }

  @override
  String get sellerActiveTab => 'সক্রিয় লিস্টিং';

  @override
  String get sellerSoldTab => 'বিক্রিত';

  @override
  String get sellerSoldCountLabel => 'বিক্রিত';

  @override
  String get sellerRatingLabel => 'রেটিং';

  @override
  String get sellerReportSeller => 'বিক্রেতা রিপোর্ট করুন';

  @override
  String get sellerBlockSeller => 'বিক্রেতা ব্লক করুন';

  @override
  String get sellerUnblockSeller => 'বিক্রেতা আনব্লক করুন';

  @override
  String get sellerBlockedBanner => 'আপনি এই বিক্রেতাকে ব্লক করেছেন।';

  @override
  String get sellerReportSubmitted => 'রিপোর্ট জমা হয়েছে। ধন্যবাদ।';

  @override
  String get sellerUnavailableTitle => 'এই বিক্রেতার প্রোফাইল উপলব্ধ নেই';

  @override
  String get sellerNoActiveListings =>
      'এই মুহূর্তে এই বিক্রেতার কোনো সক্রিয় লিস্টিং নেই।';

  @override
  String get sellerNoSoldListings => 'এখনও কোনো বিক্রিত লিস্টিং নেই।';

  @override
  String get sellerLoadMore => 'আরও লোড করুন';

  @override
  String get sellerRetry => 'আবার চেষ্টা করুন';

  @override
  String get sellerCancel => 'বাতিল';

  @override
  String get sellerConfirm => 'নিশ্চিত করুন';

  @override
  String get sellerBlockConfirmBody =>
      'আপনি আর এই বিক্রেতার লিস্টিং দেখবেন না।';

  @override
  String get sellerPhoneVerified => 'ফোন যাচাইকৃত';

  @override
  String get sellerEmailVerified => 'ইমেল যাচাইকৃত';

  @override
  String get sellerIdVerified => 'পরিচয় যাচাইকৃত';

  @override
  String get sellerRepliesWhenAvailable => 'সুবিধামতো উত্তর দেন';

  @override
  String get sellerRepliesIn30Min => 'সাধারণত ~30 মি.-এ উত্তর দেন';

  @override
  String get sellerRepliesWithin2Hrs => 'সাধারণত 2 ঘণ্টার মধ্যে উত্তর দেন';

  @override
  String get sellerRepliesWithinDay => 'সাধারণত এক দিনের মধ্যে উত্তর দেন';

  @override
  String get sellerDealerGstVerified => 'যাচাইকৃত ডিলার (GST)';

  @override
  String get sellerReviewsTab => 'রিভিউ';

  @override
  String get sellerReviewsUnavailable => 'এখনও কোনো যাচাইকৃত রিভিউ নেই।';

  @override
  String get sellerNoVerifiedDealReviews => 'এখনও কোনো যাচাইকৃত ডিল রিভিউ নেই।';

  @override
  String get sellerReviewTagPunctual => 'সময়নিষ্ঠ';

  @override
  String get sellerReviewTagFairPrice => 'ন্যায্য দাম';

  @override
  String get sellerReviewTagItemAsDescribed => 'বর্ণনা অনুযায়ী';

  @override
  String get sellerReviewTagResponsive => 'দ্রুত উত্তরদাতা';

  @override
  String get sellerReviewTagPolite => 'ভদ্র';

  @override
  String get sellerReviewPolicyWindowBadge =>
      '14 দিন জমা দেওয়ার সময় • 48 ঘণ্টা একবার সম্পাদনা';

  @override
  String sellerReviewComposerSemanticsLabel(String counterpartyName) {
    return '$counterpartyName-এর জন্য যাচাইকৃত রিভিউ লিখুন';
  }

  @override
  String sellerReviewRateDealTitle(String counterpartyName) {
    return '$counterpartyName-এর সাথে আপনার ডিল মূল্যায়ন করুন';
  }

  @override
  String get sellerReviewCommentHint => 'ডিলের অভিজ্ঞতা শেয়ার করুন (ঐচ্ছিক)';

  @override
  String get sellerReviewWindowClosed =>
      'রিভিউ জমা দেওয়ার 14 দিনের সময় শেষ হয়ে গেছে।';

  @override
  String get sellerReviewSaveSingleEdit => 'একবার সম্পাদনা সংরক্ষণ করুন';

  @override
  String get sellerReviewSubmitVerified => 'যাচাইকৃত রিভিউ জমা দিন';

  @override
  String get sellerReviewEditedBadge => 'সম্পাদিত (1/1)';

  @override
  String get sellerReviewEditOpenBadge => '48 ঘণ্টা একবার সম্পাদনা খোলা';

  @override
  String get sellerReviewVerifiedWindowBadge => '14 দিন যাচাইকৃত ডিল';

  @override
  String get sellerReviewVerifiedDealBadge => 'যাচাইকৃত ডিল';

  @override
  String get sellerReviewEditOnceButton => 'একবার সম্পাদনা (48h)';

  @override
  String get settingsAppBarTitle => 'সেটিংস';

  @override
  String get settingsSectionLanguage => 'ভাষা ও অঞ্চল';

  @override
  String get settingsSectionAppearance => 'চেহারা ও ডেটা';

  @override
  String get settingsThemeTitle => 'থিম';

  @override
  String get settingsThemeSystem => 'সিস্টেম';

  @override
  String get settingsThemeLight => 'হালকা';

  @override
  String get settingsThemeDark => 'ডার্ক';

  @override
  String get settingsNightMapTitle => 'নাইট ম্যাপ মোড';

  @override
  String get settingsNightMapAuto =>
      'স্বয়ংক্রিয় (সন্ধ্যা 6 PM–সকাল 6 AM IST)';

  @override
  String get settingsNightMapDark => 'সবসময় ডার্ক';

  @override
  String get settingsNightMapMatch => 'অ্যাপ অনুযায়ী';

  @override
  String get settingsLowDataTitle => 'লো-ডেটা মোড';

  @override
  String get settingsLowDataSubtitle =>
      'ছোট 320px ছবি ব্যবহার করুন এবং প্রিফেচিং বন্ধ রাখুন';

  @override
  String get settingsSectionPrivacy => 'গোপনীয়তা ও নিরাপত্তা';

  @override
  String get settingsLocationPrecisionTitle => 'ডিফল্ট অবস্থানের সঠিকতা';

  @override
  String get settingsPrecisionApprox => 'আনুমানিক (250–600m · সুপারিশকৃত)';

  @override
  String get settingsPrecisionExact => 'সঠিক পিন';

  @override
  String get settingsShowPhoneTitle => 'অনুমোদিত ডিলে ফোন নম্বর দেখান';

  @override
  String get settingsBlockedUsersTitle => 'ব্লক করা ব্যবহারকারী';

  @override
  String get settingsNoBlockedUsers => 'কোনো ব্লক করা ব্যবহারকারী নেই।';

  @override
  String get settingsUnblock => 'আনব্লক';

  @override
  String get settingsSectionNotifications => 'বিজ্ঞপ্তি ও নীরব সময়';

  @override
  String get settingsNotifNewMatch => 'নতুন সংরক্ষিত অনুসন্ধান ম্যাচ';

  @override
  String get settingsNotifPriceDrop => 'দাম কমা';

  @override
  String get settingsNotifMessages => 'চ্যাট বার্তা';

  @override
  String get settingsNotifOffers => 'অফার ও ভিজিট';

  @override
  String get settingsNotifMarketing => 'টিপস ও আপডেট';

  @override
  String get settingsQuietHoursTitle => 'নীরব সময় (22:00–07:00 IST · পর্ব 2)';

  @override
  String get settingsSectionLegal => 'আইনি ও অভিযোগ কর্মকর্তা';

  @override
  String get settingsProhibitedTitle => 'নিষিদ্ধ আইটেম নীতি';

  @override
  String get settingsGrievanceTitle => 'অভিযোগ কর্মকর্তা (IT Rules 2021)';

  @override
  String get settingsViewLegalDetails => 'আইনি ও নীতি দেখুন';

  @override
  String get settingsSectionAccount => 'আপনার ডেটা ও অ্যাকাউন্ট';

  @override
  String get settingsExportDataTitle => 'আমার ডেটা এক্সপোর্ট করুন (DPDP)';

  @override
  String get settingsExportQueued =>
      'ডেটা এক্সপোর্টের অনুরোধ করা হয়েছে (24 ঘণ্টার মধ্যে প্রস্তুত হবে)।';

  @override
  String get settingsExportReady => 'আপনার ডেটা এক্সপোর্ট প্রস্তুত।';

  @override
  String get settingsLogoutTitle => 'লগ আউট';

  @override
  String get settingsLogoutAllDevices => 'সব ডিভাইস থেকে সাইন আউট করুন';

  @override
  String get settingsDeleteAccountTitle => 'অ্যাকাউন্ট মুছুন';

  @override
  String get settingsDeleteAccountWarning =>
      'স্থায়ীভাবে মুছে ফেলা নিশ্চিত করতে বড় হাতের অক্ষরে DELETE লিখুন। এটি পূর্বাবস্থায় ফেরানো যাবে না।';

  @override
  String get settingsCancel => 'বাতিল';

  @override
  String get settingsConfirmDelete => 'স্থায়ীভাবে মুছুন';

  @override
  String get settingsActiveDealConflictTitle => 'একটি সক্রিয় ডিল চলছে';

  @override
  String get settingsSectionSupportAbout => 'সহায়তা ও সম্পর্কে';

  @override
  String get settingsShareAppTitle => 'Sell-Ox শেয়ার করুন';

  @override
  String get settingsShareAppSubtitle =>
      'বন্ধু ও প্রতিবেশীদের অ্যাপটির পরামর্শ দিন';

  @override
  String get settingsShareSheetTitle => 'Sell-Ox শেয়ার করুন';

  @override
  String get settingsShareButtonLabel => 'শেয়ার';

  @override
  String settingsShareMessageTemplate(String link) {
    return 'Sell-Ox দেখুন — কেরালার জন্য একটি ম্যাপ-ফার্স্ট স্থানীয় মার্কেটপ্লেস! কাছাকাছি নিরাপদে কেনা-বেচা করুন: $link';
  }

  @override
  String get settingsRateAppTitle => 'Google Play-তে আমাদের রেট করুন';

  @override
  String get settingsRateAppSubtitle =>
      'একটি সংক্ষিপ্ত রিভিউ দিয়ে Sell-Ox-কে সহায়তা করুন';

  @override
  String get settingsHelpFaqTitle => 'সহায়তা ও FAQ';

  @override
  String get settingsHelpFaqSubtitle => 'সাধারণ প্রশ্ন এবং দ্রুত উত্তর';

  @override
  String get settingsHelpFooterPrompt => 'এখনও সাহায্য প্রয়োজন?';

  @override
  String get settingsHelpFooterButton => 'এখনও সাহায্য প্রয়োজন? মতামত পাঠান';

  @override
  String get settingsHelpGrievanceLabel => 'অভিযোগ কর্মকর্তা';

  @override
  String get settingsSendFeedbackTitle => 'মতামত পাঠান';

  @override
  String get settingsSendFeedbackSubtitle =>
      'আমাদের দলের সাথে বাগ, আইডিয়া বা প্রশংসা শেয়ার করুন';

  @override
  String get settingsFeedbackCategoryLabel => 'বিভাগ';

  @override
  String get settingsFeedbackCategoryBug => 'বাগ';

  @override
  String get settingsFeedbackCategoryIdea => 'আইডিয়া';

  @override
  String get settingsFeedbackCategoryPraise => 'প্রশংসা';

  @override
  String get settingsFeedbackCategoryOther => 'অন্যান্য';

  @override
  String get settingsFeedbackRatingLabel => 'রেটিং (ঐচ্ছিক)';

  @override
  String get settingsFeedbackMessageHint =>
      'আপনার মতামত জানান (সর্বনিম্ন 3 অক্ষর)...';

  @override
  String get settingsFeedbackMessageTooShort =>
      'অনুগ্রহ করে কমপক্ষে 3টি অক্ষর লিখুন।';

  @override
  String get settingsFeedbackSubmit => 'মতামত জমা দিন';

  @override
  String get settingsFeedbackSuccessTitle => 'ধন্যবাদ! মতামত পাওয়া গেছে।';

  @override
  String get settingsFeedbackSuccessBody =>
      'Sell-Ox আরও ভালো করতে আমাদের দল এটি পর্যালোচনা করবে।';

  @override
  String get settingsFeedbackError =>
      'মতামত পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';

  @override
  String get settingsFeedbackRateButton => 'Google Play-তে রেট করুন';

  @override
  String get settingsFeedbackDone => 'সম্পন্ন';

  @override
  String get settingsConfirmExitTitle => 'বের হওয়ার আগে নিশ্চিত করুন';

  @override
  String get settingsConfirmExitSubtitle =>
      'ব্যাক চাপলে নিশ্চিতকরণ ডায়ালগ দেখান';

  @override
  String get settingsAppVersionTitle => 'অ্যাপ সংস্করণ';

  @override
  String get settingsExitDialogTitle => 'Sell-Ox থেকে বের হবেন?';

  @override
  String get settingsExitDialogBody => 'আপনি কি অ্যাপ থেকে বের হতে চান?';

  @override
  String get settingsExitDialogDontAskAgain => 'আর জিজ্ঞাসা করবেন না';

  @override
  String get settingsExitDialogConfirm => 'বের হন';

  @override
  String get settingsMoreLanguages => 'আরও ভাষা';

  @override
  String get settingsFaq1Q =>
      '1. ম্যাপ পিন এবং গোপনীয়তা অফসেট কীভাবে কাজ করে?';

  @override
  String get settingsFaq1A =>
      'ডিফল্টভাবে, লিস্টিংগুলো একটি আনুমানিক অবস্থান অফসেট (250–600m) ব্যবহার করে যাতে আপনার সঠিক বাড়ির ঠিকানা গোপন থাকে। আপনি সেটিংস → গোপনীয়তা ও নিরাপত্তা বা প্রতিটি লিস্টিং থেকে এটি পরিবর্তন করতে পারেন।';

  @override
  String get settingsFaq2Q =>
      '2. AI ফটো খসড়া দিয়ে কীভাবে বিজ্ঞাপন পোস্ট করব?';

  @override
  String get settingsFaq2A =>
      'বিক্রি ট্যাবে ট্যাপ করুন, আইটেমের ছবি তুলুন বা আপলোড করুন এবং AI খসড়ায় ট্যাপ করুন। Sell-Ox একটি শিরোনাম, বিভাগ, বর্ণনা ও দামের অনুমান দেবে যা আপনি প্রকাশের আগে পর্যালোচনা করতে পারবেন।';

  @override
  String get settingsFaq3Q =>
      '3. কীভাবে চ্যাট করব, অফার দেব বা SafeMeetSpot ভিজিট নির্ধারণ করব?';

  @override
  String get settingsFaq3A =>
      'যেকোনো লিস্টিং খুলে চ্যাট ট্যাপ করুন। কথোপকথনের ভেতরে আপনি একটি নির্ধারিত মূল্যের অফার পাঠাতে বা কাছাকাছি SafeMeetSpot জনসাধারণের স্থানে ভিজিট নির্ধারণ করতে পারবেন।';

  @override
  String get settingsFaq4Q =>
      '4. কীভাবে আমার অ্যাকাউন্ট (ফোন / DigiLocker / ডিলার) যাচাই করব?';

  @override
  String get settingsFaq4A =>
      'আমি → যাচাইকরণ-এ যান। বিজ্ঞাপন পোস্ট করার আগে ফোন যাচাই বাধ্যতামূলক। আপনি ঐচ্ছিকভাবে DigiLocker দিয়ে পরিচয় যাচাই করতে বা ডিলার ব্যাজের জন্য নথি জমা দিতে পারেন।';

  @override
  String get settingsFaq5Q =>
      '5. কীভাবে কোনো ব্যবহারকারী বা লিস্টিং রিপোর্ট বা ব্লক করব?';

  @override
  String get settingsFaq5A =>
      'লিস্টিং বা চ্যাট থ্রেড মেনু (⋮) খুলে রিপোর্ট বা ব্লক বেছে নিন। আপনি যেকোনো সময় সেটিংস → গোপনীয়তা ও নিরাপত্তা → ব্লক করা ব্যবহারকারী-তে গিয়ে আনব্লক করতে পারবেন।';

  @override
  String get settingsFaq6Q =>
      '6. রেফারেল ক্রেডিট দিয়ে কীভাবে লিস্টিং বুস্ট করব?';

  @override
  String get settingsFaq6A =>
      'আমি → রেফার ও ফ্রি বুস্ট থেকে আপনার আমন্ত্রণ কোড শেয়ার করুন। বন্ধুরা যোগ দিয়ে যাচাই করলে আপনি ক্রেডিট পাবেন যা দিয়ে মানচিত্র ও ফিডে বেশি দৃশ্যমানতার জন্য লিস্টিং বুস্ট করতে পারবেন।';

  @override
  String get settingsFaq7Q =>
      '7. কীভাবে আমার অ্যাকাউন্ট ও ডেটা এক্সপোর্ট বা মুছব?';

  @override
  String get settingsFaq7A =>
      'সেটিংস → আপনার ডেটা ও অ্যাকাউন্ট-এ যান। আপনি DPDP ডেটা এক্সপোর্টের অনুরোধ করতে পারেন অথবা DELETE টাইপ করে স্থায়ীভাবে অ্যাকাউন্ট মুছতে পারেন (কোনো সক্রিয় ডিল না থাকলে)।';

  @override
  String get settingsFaq8Q => '8. কীভাবে অ্যাপের ভাষা পরিবর্তন করব?';

  @override
  String get settingsFaq8A =>
      'সেটিংস → ভাষা ও অঞ্চল খুলুন এবং সাথে সাথে ইংরেজি ও মালায়ালামের মধ্যে বদলান। আরও ভারতীয় ভাষা শীঘ্রই আসছে।';

  @override
  String get settingsFaq9Q => '9. ব্রোকার ও ডিলারদের জন্য কী কী সুবিধা আছে?';

  @override
  String get settingsFaq9A =>
      'যাচাইকৃত ডিলাররা বেশি সক্রিয় লিস্টিং কোটা, আমার লিস্টিং থেকে ব্যাচ খসড়া আপলোড, প্রোফাইলে ডিলার ব্যাজ এবং সুসংগঠিত ইনভেন্টরি ম্যানেজমেন্ট টুল পান।';

  @override
  String get settingsFaq10Q => '10. কীভাবে অভিযোগ কর্মকর্তার সাথে যোগাযোগ করব?';

  @override
  String settingsFaq10A(String email) {
    return 'IT Rules 2021 অনুযায়ী, আপনি সরাসরি আমাদের অভিযোগ কর্মকর্তাকে $email-এ ইমেল করতে পারেন। আমরা 24 ঘণ্টার মধ্যে প্রাপ্তি স্বীকার করি এবং 15 দিনের মধ্যে সমাধান করি।';
  }

  @override
  String get settingsQuietHoursIstTitle => 'নীরব সময় (IST)';

  @override
  String get settingsQuietHoursDisabled => 'নিষ্ক্রিয়';

  @override
  String settingsQuietHoursStartLabel(String time) {
    return 'শুরু: $time';
  }

  @override
  String settingsQuietHoursEndLabel(String time) {
    return 'শেষ: $time';
  }

  @override
  String settingsQuietHoursBypassNotice(String alertCode) {
    return '$alertCode বিজ্ঞপ্তি সবসময় নীরব সময় উপেক্ষা করে পৌঁছায়।';
  }

  @override
  String get settingsLowDataModeTileTitle => 'লো-ডেটা মোড';

  @override
  String get settingsLowDataModeTileSubtitle =>
      'মোবাইল ডেটা বাঁচাতে ছোট thumb_320 ছবির প্রিভিউ ব্যবহার করুন।';

  @override
  String get shellExitDialogTitle => 'Sell-Ox থেকে বের হবেন?';

  @override
  String get shellExitDialogBody => 'আপনি কি অ্যাপ থেকে বের হতে চান?';

  @override
  String get shellExitDialogDontAsk => 'আর জিজ্ঞাসা করবেন না';

  @override
  String get shellExitDialogCancel => 'বাতিল';

  @override
  String get shellExitDialogConfirm => 'বের হন';

  @override
  String get shellExitBackAgainHint => 'বের হতে আবার ব্যাক চাপুন';

  @override
  String get shellModePickerTitle => 'মার্কেটপ্লেস মোড বেছে নিন';

  @override
  String get shellComingSoon => 'শীঘ্রই আসছে';

  @override
  String get shellComingSoonTag => 'শীঘ্রই আসছে';

  @override
  String shellRadiusKmShort(int km) {
    return '$km KM';
  }

  @override
  String shellModeTileSemantics(String title, String description, int km) {
    return '$title, $description, ডিফল্ট ব্যাসার্ধ $km কিলোমিটার';
  }

  @override
  String shellModeTileComingSoonSemantics(String title) {
    return '$title, শীঘ্রই আসছে';
  }

  @override
  String shellCurrentModeSemantics(String modeLabel) {
    return 'বর্তমান মোড: $modeLabel। বিভাগ মোড বদলাতে ট্যাপ করুন';
  }

  @override
  String get shellAiAssistantLabel => 'Sell-Ox AI সহকারী';

  @override
  String get shellNotificationsLabel => 'বিজ্ঞপ্তি';

  @override
  String shellNotificationsUnreadSemantics(int count) {
    return 'বিজ্ঞপ্তি, $countটি অপঠিত';
  }

  @override
  String shellNavTabSemantics(String label) {
    return '$label ট্যাব';
  }

  @override
  String shellNavDealsUnreadSemantics(String label, int count) {
    return '$label ট্যাব, $countটি অপঠিত বার্তা';
  }

  @override
  String shellNavMePendingSemantics(String label) {
    return '$label ট্যাব, যাচাই বা অ্যাকশন মুলতুবি';
  }

  @override
  String shellNavSellSemantics(String label) {
    return 'লিস্টিং তৈরি করুন ($label)';
  }

  @override
  String get shellFiltersTitle => 'ফিল্টার';

  @override
  String get shellFiltersReset => 'রিসেট';

  @override
  String shellFiltersShowCount(int count) {
    return '$countটি লিস্টিং দেখান';
  }

  @override
  String get shellFiltersApply => 'ফিল্টার প্রয়োগ করুন';

  @override
  String get shellFiltersEmpty => 'এই বিভাগের জন্য কোনো অতিরিক্ত ফিল্টার নেই।';

  @override
  String get shellPlotAreaLabel => 'প্লটের আয়তন';

  @override
  String get shellUnitCentsSuffix => ' (cent)';

  @override
  String shellFilterYesPrefix(String label) {
    return 'হ্যাঁ · $label';
  }

  @override
  String get shellFairPriceGreatCompact => 'দারুণ';

  @override
  String get shellFairPriceGreat => 'দারুণ ডিল';

  @override
  String get shellFairPriceFairCompact => 'ন্যায্য';

  @override
  String get shellFairPriceFair => 'ন্যায্য দাম';

  @override
  String get shellFairPriceHighCompact => 'বেশি';

  @override
  String get shellFairPriceHigh => 'সামান্য বেশি';

  @override
  String get shellFairPriceOverpriced => 'অতিরিক্ত দাম';

  @override
  String get shellFairPriceUnknownCompact => 'অনুমান নেই';

  @override
  String get shellFairPriceUnknown => 'অনুমান নেই';

  @override
  String shellFairPriceSemantic(String verdict) {
    return 'ন্যায্য দামের রায়: $verdict';
  }

  @override
  String get shellForceUpdateTitle => 'আপডেট প্রয়োজন';

  @override
  String get shellForceUpdateBody =>
      'অ্যাপটি ব্যবহার চালিয়ে যেতে অনুগ্রহ করে Google Play থেকে Sell-Ox সর্বশেষ সংস্করণে আপডেট করুন।';

  @override
  String get shellForceUpdateButton => 'Google Play-তে আপডেট করুন';

  @override
  String shellForceUpdateLatestVersion(String version) {
    return 'সর্বশেষ সংস্করণ: $version';
  }

  @override
  String shellListingTotalPrice(String price) {
    return 'মোট $price';
  }

  @override
  String get shellWatchlistRemove => 'ওয়াচলিস্ট থেকে সরান';

  @override
  String get shellWatchlistAdd => 'ওয়াচলিস্টে সংরক্ষণ করুন';

  @override
  String get shellListingReserved => 'সংরক্ষিত';

  @override
  String shellOfflineUpdatedAge(String age) {
    return 'আপডেট হয়েছে $age';
  }

  @override
  String get shellPricePinWithBoundary => 'প্লট সীমানাসহ';

  @override
  String get shellPricePinPromoted => 'প্রমোটেড';

  @override
  String get shellSafetyReport => 'রিপোর্ট';

  @override
  String get shellSafetyDismissTooltip => 'সতর্কতা বাদ দিন';

  @override
  String get shellSafetyPrefixInfo => 'নিরাপত্তা টিপস';

  @override
  String get shellSafetyPrefixWarning => 'নিরাপত্তা সতর্কতা';

  @override
  String get shellSafetyPrefixDanger => 'গুরুতর সতর্কতা';

  @override
  String get shellSelectOptionPlaceholder => 'বিকল্প নির্বাচন করুন';

  @override
  String get shellSelectDatePlaceholder => 'তারিখ নির্বাচন করুন';

  @override
  String get shellAiSuggestedBadge => 'AI প্রস্তাবিত';

  @override
  String get shellSearchEllipsisHint => 'খুঁজুন...';

  @override
  String get shellReferralPrompt => 'রেফারেল কোড আছে?';

  @override
  String get shellReferralCodeLabel => 'রেফারেল কোড';

  @override
  String get verificationAppBarTitle => 'যাচাইকরণ ও বিশ্বাস';

  @override
  String get verificationRequiredForSellBanner =>
      'লিস্টিং প্রকাশ করতে ও চ্যাট শুরু করতে একবার আপনার মোবাইল নম্বর যাচাই করুন।';

  @override
  String get verificationTrustScoreTitle => 'বিশ্বাস স্কোর';

  @override
  String get verificationUnlockedTitle => 'আনলককৃত সুবিধা';

  @override
  String get verificationUnlockedPhone =>
      '20টি লিস্টিং প্রকাশ · চ্যাট শুরু · রিড-অনলি PAT তৈরি';

  @override
  String get verificationUnlockedBasic =>
      'আইটেম ব্রাউজ ও সংরক্ষণ (বিক্রি ও চ্যাটের জন্য ফোন যাচাই করুন)';

  @override
  String get verificationPhoneTitle => 'মোবাইল নম্বর';

  @override
  String get verificationPhoneSubtitle =>
      'বিক্রি ও মেসেজিংয়ের জন্য প্রয়োজন (Google ব্যবহারকারীদের জন্য OTP লিংক)';

  @override
  String get verificationVerifyPhoneCta => 'ফোন যাচাই করুন';

  @override
  String get verificationEmailTitle => 'ইমেল ঠিকানা';

  @override
  String get verificationEmailSubtitle =>
      '+5 বিশ্বাস স্কোর ও অ্যাকাউন্ট পুনরুদ্ধার';

  @override
  String get verificationVerifyEmailCta => 'OTP দিয়ে ইমেল যাচাই করুন';

  @override
  String get verificationGovtIdTitle => 'সরকারি পরিচয়পত্র (KYC)';

  @override
  String get verificationGovtIdSubtitle =>
      'DigiLocker / DL / পাসপোর্ট (+20 বিশ্বাস স্কোর)। আসল আইডি কখনও সংরক্ষিত হয় না।';

  @override
  String get verificationDealerGstTitle => 'ডিলার GST';

  @override
  String get verificationDealerGstSubtitle =>
      'Pro স্টোরফ্রন্ট ব্যাজ ও 200 সক্রিয় লিস্টিং সীমা';

  @override
  String get verificationPhase3ComingSoon => 'পর্ব 3-এ আসছে';

  @override
  String get verificationStatusVerified => 'যাচাইকৃত';

  @override
  String get verificationStatusPending => 'মুলতুবি';

  @override
  String get verificationStatusRejected => 'প্রত্যাখ্যাত';

  @override
  String get verificationStatusUnverified => 'অযাচাইকৃত';

  @override
  String get verificationSendOtp => 'OTP পাঠান';

  @override
  String get verificationVerifyOtp => 'কোড যাচাই করুন';

  @override
  String get verificationOtpHint => '6-অঙ্কের OTP';

  @override
  String verificationResendIn(int sec) {
    return '$secসে.-এ আবার পাঠান';
  }

  @override
  String get verificationResend => 'OTP আবার পাঠান';

  @override
  String get verificationEmailVerifiedSuccess => 'ইমেল সফলভাবে যাচাই হয়েছে!';

  @override
  String get verificationPhoneVerifiedSuccess => 'ফোন নম্বর যাচাই হয়েছে!';

  @override
  String verificationRemainingAttempts(int count) {
    return '$countটি চেষ্টা বাকি';
  }

  @override
  String get verificationKycStartError =>
      'KYC যাচাই শুরু করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';

  @override
  String get verificationKycBrowserError =>
      'যাচাইকরণ ব্রাউজার খোলা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';

  @override
  String get verificationManualReviewSubmitted =>
      'যাচাইকরণের অনুরোধ জমা হয়েছে — পর্যালোচনাধীন। অনুমোদিত হলে আপনাকে জানানো হবে।';

  @override
  String get verificationDealerSubmitted =>
      'ডিলার যাচাইকরণ জমা হয়েছে — পর্যালোচনাধীন।';

  @override
  String get verificationDealerResubmit => 'আবার জমা দিন';

  @override
  String get verificationDealerVerifyCta => 'ডিলার হিসেবে যাচাই করুন';

  @override
  String get verificationRetry => 'আবার চেষ্টা করুন';

  @override
  String get verificationChangeEmail => 'ইমেল পরিবর্তন করুন';

  @override
  String get verificationChangeNumber => 'নম্বর পরিবর্তন করুন';

  @override
  String get verificationDealerSheetTitle => 'ডিলার GST / RERA যাচাইকরণ';

  @override
  String get verificationDealerSheetSubtitle =>
      'Pro স্টোরফ্রন্ট ব্যাজ ও বেশি লিস্টিং সীমা আনলক করতে আপনার ব্যবসার বিবরণ জমা দিন।';

  @override
  String get verificationDealerBusinessNameLabel => 'ব্যবসার নাম *';

  @override
  String get verificationDealerBusinessNameHint => 'যেমন: Kochi Motors Pvt Ltd';

  @override
  String get verificationDealerGstinLabel => 'GSTIN (ঐচ্ছিক)';

  @override
  String get verificationDealerGstinHelper =>
      '15-অক্ষরের GSTIN ফরম্যাট (যেমন: 22AAAAA0000A1Z5)';

  @override
  String get verificationDealerReraLabel => 'RERA নিবন্ধন আইডি (ঐচ্ছিক)';

  @override
  String get verificationDealerSubmitting => 'জমা হচ্ছে...';

  @override
  String get verificationDealerSubmitCta => 'যাচাইয়ের জন্য জমা দিন';

  @override
  String get verificationDocDigilocker => 'DigiLocker';

  @override
  String get verificationDocDrivingLicense => 'ড্রাইভিং লাইসেন্স';

  @override
  String get verificationDocPassport => 'পাসপোর্ট';

  @override
  String get verificationIdVerifiedBadge => 'পরিচয় যাচাইকৃত';

  @override
  String get verificationGovtIdSemantic => 'সরকারি পরিচয়পত্র KYC যাচাইকরণ';

  @override
  String get verificationGovtIdCardTitle => 'সরকারি পরিচয়পত্র KYC';

  @override
  String get verificationGovtIdCardPrivacy =>
      'Sell-Ox কখনও আসল Aadhaar বা PAN নম্বর সংগ্রহ বা সংরক্ষণ করে না। যাচাইকরণ একটি বাহ্যিক টোকেনাইজড KYC সেশনের মাধ্যমে চলে।';

  @override
  String get verificationMaskedIdLabel => 'মাস্কড আইডি';

  @override
  String get verificationTokenRefLabel => 'টোকেন রেফারেন্স';

  @override
  String get verificationResumeKycSession =>
      'টোকেনাইজড KYC সেশন পুনরায় শুরু করুন';

  @override
  String verificationVerifyViaDoc(String doc) {
    return '$doc দিয়ে যাচাই করুন';
  }
}
