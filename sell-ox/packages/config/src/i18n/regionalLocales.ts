/**
 * @sellox/config/i18n/regionalLocales — 23-Language Indian Locale Catalogs.
 *
 * Extends web & cross-surface UI chrome, navigation, mode labels, and safety notices
 * across all 23 canonical platform languages (`en` + 22 Eighth Schedule Indian languages),
 * with full native catalogs for `en`, `ml`, `ta`, `kn`, and `hi` and clean fallback to
 * English for the remaining 18 languages until native translations are reviewed.
 *
 * Leaf package in the Sell-Ox monorepo DAG:
 * Zero imports from any other @sellox/* workspace package.
 */

export const SUPPORTED_WEB_LOCALES = [
  'en',
  'ml',
  'hi',
  'bn',
  'te',
  'mr',
  'ta',
  'ur',
  'gu',
  'kn',
  'or',
  'pa',
  'as',
  'mai',
  'sat',
  'ks',
  'ne',
  'sd',
  'kok',
  'doi',
  'mni',
  'brx',
  'sa',
] as const;
export type SupportedWebLocale = (typeof SUPPORTED_WEB_LOCALES)[number];

export const DEFAULT_WEB_LOCALE: SupportedWebLocale = 'en';

export const PRIMARY_WEB_LOCALES = ['en', 'ml', 'ta', 'kn', 'hi'] as const;
export type PrimaryWebLocale = (typeof PRIMARY_WEB_LOCALES)[number];

/** Languages currently 100% translated and selectable in the web language dropdown. */
export const AVAILABLE_WEB_LOCALES = ['en', 'ml'] as const;
export type AvailableWebLocale = (typeof AVAILABLE_WEB_LOCALES)[number];

export const REGIONAL_INDIAN_LOCALES = ['ml', 'ta', 'kn', 'hi'] as const;
export type RegionalIndianLocale = (typeof REGIONAL_INDIAN_LOCALES)[number];

export type WebLocaleScript =
  | 'Latin'
  | 'Malayalam'
  | 'Devanagari'
  | 'Bengali'
  | 'Telugu'
  | 'Tamil'
  | 'Arabic'
  | 'Gujarati'
  | 'Kannada'
  | 'Odia'
  | 'Gurmukhi'
  | 'Ol Chiki'
  | 'Meetei Mayek';

export interface WebLocaleMetadata {
  readonly code: SupportedWebLocale;
  readonly bcp47: string;
  readonly englishName: string;
  readonly nativeName: string;
  readonly script: WebLocaleScript;
  readonly dir: 'ltr' | 'rtl';
  readonly reviewed: boolean;
}

export const WEB_LOCALE_METADATA: Readonly<
  Record<SupportedWebLocale, WebLocaleMetadata>
> = Object.freeze({
  en: Object.freeze({
    code: 'en',
    bcp47: 'en-IN',
    englishName: 'English',
    nativeName: 'English',
    script: 'Latin',
    dir: 'ltr',
    reviewed: true,
  }),
  ml: Object.freeze({
    code: 'ml',
    bcp47: 'ml-IN',
    englishName: 'Malayalam',
    nativeName: 'മലയാളം',
    script: 'Malayalam',
    dir: 'ltr',
    reviewed: true,
  }),
  hi: Object.freeze({
    code: 'hi',
    bcp47: 'hi-IN',
    englishName: 'Hindi',
    nativeName: 'हिन्दी',
    script: 'Devanagari',
    dir: 'ltr',
    reviewed: false,
  }),
  bn: Object.freeze({
    code: 'bn',
    bcp47: 'bn-IN',
    englishName: 'Bengali',
    nativeName: 'বাংলা',
    script: 'Bengali',
    dir: 'ltr',
    reviewed: false,
  }),
  te: Object.freeze({
    code: 'te',
    bcp47: 'te-IN',
    englishName: 'Telugu',
    nativeName: 'తెలుగు',
    script: 'Telugu',
    dir: 'ltr',
    reviewed: false,
  }),
  mr: Object.freeze({
    code: 'mr',
    bcp47: 'mr-IN',
    englishName: 'Marathi',
    nativeName: 'मराठी',
    script: 'Devanagari',
    dir: 'ltr',
    reviewed: false,
  }),
  ta: Object.freeze({
    code: 'ta',
    bcp47: 'ta-IN',
    englishName: 'Tamil',
    nativeName: 'தமிழ்',
    script: 'Tamil',
    dir: 'ltr',
    reviewed: false,
  }),
  ur: Object.freeze({
    code: 'ur',
    bcp47: 'ur-IN',
    englishName: 'Urdu',
    nativeName: 'اردو',
    script: 'Arabic',
    dir: 'rtl',
    reviewed: false,
  }),
  gu: Object.freeze({
    code: 'gu',
    bcp47: 'gu-IN',
    englishName: 'Gujarati',
    nativeName: 'ગુજરાતી',
    script: 'Gujarati',
    dir: 'ltr',
    reviewed: false,
  }),
  kn: Object.freeze({
    code: 'kn',
    bcp47: 'kn-IN',
    englishName: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    script: 'Kannada',
    dir: 'ltr',
    reviewed: false,
  }),
  or: Object.freeze({
    code: 'or',
    bcp47: 'or-IN',
    englishName: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    script: 'Odia',
    dir: 'ltr',
    reviewed: false,
  }),
  pa: Object.freeze({
    code: 'pa',
    bcp47: 'pa-IN',
    englishName: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    script: 'Gurmukhi',
    dir: 'ltr',
    reviewed: false,
  }),
  as: Object.freeze({
    code: 'as',
    bcp47: 'as-IN',
    englishName: 'Assamese',
    nativeName: 'অসমীয়া',
    script: 'Bengali',
    dir: 'ltr',
    reviewed: false,
  }),
  mai: Object.freeze({
    code: 'mai',
    bcp47: 'mai-IN',
    englishName: 'Maithili',
    nativeName: 'मैथिली',
    script: 'Devanagari',
    dir: 'ltr',
    reviewed: false,
  }),
  sat: Object.freeze({
    code: 'sat',
    bcp47: 'sat-IN',
    englishName: 'Santali',
    nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ',
    script: 'Ol Chiki',
    dir: 'ltr',
    reviewed: false,
  }),
  ks: Object.freeze({
    code: 'ks',
    bcp47: 'ks-IN',
    englishName: 'Kashmiri',
    nativeName: 'کٲشُر',
    script: 'Arabic',
    dir: 'rtl',
    reviewed: false,
  }),
  ne: Object.freeze({
    code: 'ne',
    bcp47: 'ne-IN',
    englishName: 'Nepali',
    nativeName: 'नेपाली',
    script: 'Devanagari',
    dir: 'ltr',
    reviewed: false,
  }),
  sd: Object.freeze({
    code: 'sd',
    bcp47: 'sd-IN',
    englishName: 'Sindhi',
    nativeName: 'سنڌي',
    script: 'Arabic',
    dir: 'rtl',
    reviewed: false,
  }),
  kok: Object.freeze({
    code: 'kok',
    bcp47: 'kok-IN',
    englishName: 'Konkani',
    nativeName: 'कोंकणी',
    script: 'Devanagari',
    dir: 'ltr',
    reviewed: false,
  }),
  doi: Object.freeze({
    code: 'doi',
    bcp47: 'doi-IN',
    englishName: 'Dogri',
    nativeName: 'डोगरी',
    script: 'Devanagari',
    dir: 'ltr',
    reviewed: false,
  }),
  mni: Object.freeze({
    code: 'mni',
    bcp47: 'mni-IN',
    englishName: 'Manipuri',
    nativeName: 'ꯃꯤꯇꯩ ꯂꯣꯟ',
    script: 'Meetei Mayek',
    dir: 'ltr',
    reviewed: false,
  }),
  brx: Object.freeze({
    code: 'brx',
    bcp47: 'brx-IN',
    englishName: 'Bodo',
    nativeName: "बर'",
    script: 'Devanagari',
    dir: 'ltr',
    reviewed: false,
  }),
  sa: Object.freeze({
    code: 'sa',
    bcp47: 'sa-IN',
    englishName: 'Sanskrit',
    nativeName: 'संस्कृतम्',
    script: 'Devanagari',
    dir: 'ltr',
    reviewed: false,
  }),
});

export const REGIONAL_UI_LABEL_KEYS = [
  // Primary Navigation
  'nav.explore',
  'nav.browse',
  'nav.sell',
  'nav.deals',
  'nav.saved',
  'nav.account',
  'nav.developers',
  // Core UI Chrome & Discovery Actions
  'chrome.searchPlaceholder',
  'chrome.nearMe',
  'chrome.filters',
  'chrome.sortBy',
  'chrome.languageLabel',
  'chrome.signIn',
  'chrome.postListing',
  'chrome.makeOffer',
  'chrome.chatWithSeller',
  'chrome.share',
  'chrome.reportListing',
  'chrome.verifiedSeller',
  'chrome.inspectedBadge',
  'chrome.reserveWithToken',
  'chrome.getPartnerQuote',
  // Marketplace Modes (11 canonical modes)
  'mode.all',
  'mode.real_estate',
  'mode.motors',
  'mode.gadgets',
  'mode.appliances',
  'mode.furniture',
  'mode.fashion',
  'mode.hobbies',
  'mode.pets',
  'mode.commercial',
  'mode.free',
  // Trust, Safety & Compliance Notices
  'safety.meetInPublic',
  'safety.noAdvancePayment',
  'safety.neverShareOtp',
  'safety.approximateLocationNotice',
  'safety.protectedReservationNotice',
  'safety.grievanceSupport',
] as const;

export type RegionalUiLabelKey = (typeof REGIONAL_UI_LABEL_KEYS)[number];
export type RegionalLocaleCatalog = Readonly<Record<RegionalUiLabelKey, string>>;

const LABELS_EN: RegionalLocaleCatalog = Object.freeze({
  'nav.explore': 'Explore Map',
  'nav.browse': 'Browse',
  'nav.sell': 'Sell',
  'nav.deals': 'Deals & Chats',
  'nav.saved': 'Saved',
  'nav.account': 'Account',
  'nav.developers': 'Developers',
  'chrome.searchPlaceholder': 'Search cars, homes, mobiles near you...',
  'chrome.nearMe': 'Near Me',
  'chrome.filters': 'Filters',
  'chrome.sortBy': 'Sort By',
  'chrome.languageLabel': 'Language',
  'chrome.signIn': 'Sign In',
  'chrome.postListing': 'Post Ad',
  'chrome.makeOffer': 'Make Offer',
  'chrome.chatWithSeller': 'Chat with Seller',
  'chrome.share': 'Share',
  'chrome.reportListing': 'Report Listing',
  'chrome.verifiedSeller': 'Verified Seller',
  'chrome.inspectedBadge': 'Partner Inspected',
  'chrome.reserveWithToken': 'Reserve with Protected Hold',
  'chrome.getPartnerQuote': 'Get Movers / Inspection Quote',
  'mode.all': 'All Items',
  'mode.real_estate': 'Real Estate',
  'mode.motors': 'Motors',
  'mode.gadgets': 'Mobiles & Gadgets',
  'mode.appliances': 'Home Appliances',
  'mode.furniture': 'Furniture & Home',
  'mode.fashion': 'Fashion & Lifestyle',
  'mode.hobbies': 'Hobbies, Books & Sports',
  'mode.pets': 'Pets & Supplies',
  'mode.commercial': 'Commercial & Industrial',
  'mode.free': 'Free & Giveaway',
  'safety.meetInPublic': 'Meet in a well-lit public SafeMeetSpot and inspect the item in person.',
  'safety.noAdvancePayment': 'Avoid sending advance UPI/QR transfers directly to unknown sellers.',
  'safety.neverShareOtp': 'Never share your OTP, UPI PIN, or handover code before verifying the item.',
  'safety.approximateLocationNotice': 'Approximate neighbourhood shown to protect seller privacy.',
  'safety.protectedReservationNotice': 'Token hold is capped at 5% (max ₹25,000) and released only upon verified handover.',
  'safety.grievanceSupport': 'Report Abuse & Grievance Redressal',
});

const LABELS_ML: RegionalLocaleCatalog = Object.freeze({
  'nav.explore': 'മാപ്പ് കാണുക',
  'nav.browse': 'തിരയുക',
  'nav.sell': 'വിൽക്കുക',
  'nav.deals': 'ഡീലുകളും ചാറ്റും',
  'nav.saved': 'സേവ് ചെയ്തവ',
  'nav.account': 'അക്കൗണ്ട്',
  'nav.developers': 'ഡെവലപ്പർമാർ',
  'chrome.searchPlaceholder': 'അടുത്തുള്ള കാറുകൾ, വീടുകൾ, ഫോണുകൾ തിരയുക...',
  'chrome.nearMe': 'എന്റെ അടുത്ത്',
  'chrome.filters': 'ഫിൽട്ടറുകൾ',
  'chrome.sortBy': 'ക്രമീകരിക്കുക',
  'chrome.languageLabel': 'ഭാഷ',
  'chrome.signIn': 'സൈൻ ഇൻ',
  'chrome.postListing': 'പരസ്യം ഇടുക',
  'chrome.makeOffer': 'ഓഫർ നൽകുക',
  'chrome.chatWithSeller': 'വിൽപ്പനക്കാരനോട് ചാറ്റ് ചെയ്യുക',
  'chrome.share': 'പങ്കിടുക',
  'chrome.reportListing': 'പരാതിപ്പെടുക',
  'chrome.verifiedSeller': 'സ്ഥിരീകരിച്ച വിൽപ്പനക്കാരൻ',
  'chrome.inspectedBadge': 'പരിശോധിച്ച ഉൽപ്പന്നം',
  'chrome.reserveWithToken': 'സുരക്ഷിത ടോക്കൺ വഴി ബുക്ക് ചെയ്യുക',
  'chrome.getPartnerQuote': 'മൂവേഴ്സ് / പരിശോധന നിരക്ക് അറിയുക',
  'mode.all': 'എല്ലാം',
  'mode.real_estate': 'റിയൽ എസ്റ്റേറ്റ്',
  'mode.motors': 'വാഹനങ്ങൾ',
  'mode.gadgets': 'മൊബൈൽ & ഗാഡ്ജറ്റുകൾ',
  'mode.appliances': 'ഗൃഹോപകരണങ്ങൾ',
  'mode.furniture': 'ഫർണിച്ചർ',
  'mode.fashion': 'ഫാഷൻ',
  'mode.hobbies': 'ഹോബികൾ',
  'mode.pets': 'വളർത്തുമൃഗങ്ങൾ',
  'mode.commercial': 'വ്യാവസായികം',
  'mode.free': 'സൗജന്യം',
  'safety.meetInPublic': 'സുരക്ഷിതമായ പൊതു സ്ഥലത്ത് നേരിട്ട് കണ്ട് സാധനം പരിശോധിക്കുക.',
  'safety.noAdvancePayment': 'അപരിചിതർക്ക് മുൻകൂർ UPI/QR പണം അയക്കരുത്.',
  'safety.neverShareOtp': 'സാധനം നേരിട്ട് പരിശോധിക്കും മുൻപ് OTP അല്ലെങ്കിൽ UPI PIN പങ്കിടരുത്.',
  'safety.approximateLocationNotice': 'സ്വകാര്യത സംരക്ഷിക്കാൻ ഏകദേശ സ്ഥലം മാത്രമാണ് കാണിക്കുന്നത്.',
  'safety.protectedReservationNotice': 'ടോക്കൺ തുക പരമാവധി 5% (₹25,000 വരെ) മാത്രമാണ്; കൈമാറ്റം ഉറപ്പാക്കിയ ശേഷമേ റിലീസ് ചെയ്യൂ.',
  'safety.grievanceSupport': 'പരാതി പരിഹാര സഹായം',
});

const LABELS_TA: RegionalLocaleCatalog = Object.freeze({
  'nav.explore': 'வரைபடம்',
  'nav.browse': 'பொருட்கள்',
  'nav.sell': 'விற்க',
  'nav.deals': 'பேச்சுவார்த்தை',
  'nav.saved': 'சேமித்தவை',
  'nav.account': 'கணக்கு',
  'nav.developers': 'டெவலப்பர்கள்',
  'chrome.searchPlaceholder': 'உங்கள் அருகிலுள்ள கார், வீடு, மொபைல்களைத் தேடுங்கள்...',
  'chrome.nearMe': 'என் அருகில்',
  'chrome.filters': 'வடிகட்டிகள்',
  'chrome.sortBy': 'வரிசைப்படுத்து',
  'chrome.languageLabel': 'மொழி',
  'chrome.signIn': 'உள்நுழைக',
  'chrome.postListing': 'விளம்பரம் பதிவிடு',
  'chrome.makeOffer': 'விலை கேள்',
  'chrome.chatWithSeller': 'விற்பனையாளருடன் உரையாடு',
  'chrome.share': 'பகிர்',
  'chrome.reportListing': 'புகார் அளி',
  'chrome.verifiedSeller': 'சரிபார்க்கப்பட்ட விற்பனையாளர்',
  'chrome.inspectedBadge': 'பரிசோதிக்கப்பட்டது',
  'chrome.reserveWithToken': 'பாதுகாப்பான முன்பதிவு செய்',
  'chrome.getPartnerQuote': 'போக்குவரத்து / பரிசோதனை கட்டணம் பெறு',
  'mode.all': 'அனைத்தும்',
  'mode.real_estate': 'ரியல் எஸ்டேட்',
  'mode.motors': 'வாகனங்கள்',
  'mode.gadgets': 'மொபைல் & கேட்ஜெட்ஸ்',
  'mode.appliances': 'வீட்டு உபயோகப் பொருட்கள்',
  'mode.furniture': 'மரச்சாமான்கள்',
  'mode.fashion': 'ஃபேஷன்',
  'mode.hobbies': 'பொழுதுபோக்கு & புத்தகங்கள்',
  'mode.pets': 'செல்லப்பிராணிகள்',
  'mode.commercial': 'வணிகம் & தொழில்துறை',
  'mode.free': 'இலவசப் பகிர்வு',
  'safety.meetInPublic': 'பாதுகாப்பான பொது இடத்தில் நேரில் சந்தித்து பொருளைச் சரிபார்க்கவும்.',
  'safety.noAdvancePayment': 'அறிமுகமில்லாத விற்பனையாளருக்கு முன்பணம் UPI/QR மூலம் அனுப்ப வேண்டாம்.',
  'safety.neverShareOtp': 'பொருளை நேரில் சரிபார்க்கும் முன் OTP அல்லது UPI PIN-ஐப் பகிர வேண்டாம்.',
  'safety.approximateLocationNotice': 'விற்பனையாளரின் தனியுரிமைக்காக தோராயமான இடம் காட்டப்படுகிறது.',
  'safety.protectedReservationNotice': 'முன்பதிவுத் தொகை அதிகபட்சம் 5% (₹25,000 வரை); பொருள் ஒப்படைக்கப்பட்ட பிறகே விடுவிக்கப்படும்.',
  'safety.grievanceSupport': 'புகார் மற்றும் குறைதீர்ப்பு உதவி',
});

const LABELS_KN: RegionalLocaleCatalog = Object.freeze({
  'nav.explore': 'ನಕ್ಷೆ ನೋಡಿ',
  'nav.browse': 'ಹುಡುಕಿ',
  'nav.sell': 'ಮಾರಾಟ ಮಾಡಿ',
  'nav.deals': 'ಡೀಲ್ ಮತ್ತು ಚಾಟ್',
  'nav.saved': 'ಉಳಿಸಿದವು',
  'nav.account': 'ಖಾತೆ',
  'nav.developers': 'ಡೆವಲಪರ್‌ಗಳು',
  'chrome.searchPlaceholder': 'ನಿಮ್ಮ ಹತ್ತಿರದ ಕಾರು, ಮನೆ, ಮೊಬೈಲ್ ಹುಡುಕಿ...',
  'chrome.nearMe': 'ನನ್ನ ಹತ್ತಿರ',
  'chrome.filters': 'ಫಿಲ್ಟರ್‌ಗಳು',
  'chrome.sortBy': 'ವಿಂಗಡಿಸಿ',
  'chrome.languageLabel': 'ಭಾಷೆ',
  'chrome.signIn': 'ಸೈನ್ ಇನ್',
  'chrome.postListing': 'ಜಾಹೀರಾತು ಹಾಕಿ',
  'chrome.makeOffer': 'ಬೆಲೆ ತಿಳಿಸಿ',
  'chrome.chatWithSeller': 'ಮಾರಾಟಗಾರರೊಂದಿಗೆ ಚಾಟ್ ಮಾಡಿ',
  'chrome.share': 'ಹಂಚಿಕೊಳ್ಳಿ',
  'chrome.reportListing': 'ವರದಿ ಮಾಡಿ',
  'chrome.verifiedSeller': 'ಪರಿಶೀಲಿಸಿದ ಮಾರಾಟಗಾರ',
  'chrome.inspectedBadge': 'ಪಾಲುದಾರರಿಂದ ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
  'chrome.reserveWithToken': 'ಸುರಕ್ಷಿತ ಟೋಕನ್ ಮೂಲಕ ಕಾಯ್ದಿರಿಸಿ',
  'chrome.getPartnerQuote': 'ಸಾಗಣೆ / ತಪಾಸಣೆ ದರ ಪಡೆಯಿರಿ',
  'mode.all': 'ಎಲ್ಲಾ ವಸ್ತುಗಳು',
  'mode.real_estate': 'ರಿಯಲ್ ಎಸ್ಟೇಟ್',
  'mode.motors': 'ವಾಹನಗಳು',
  'mode.gadgets': 'ಮೊಬೈಲ್ ಮತ್ತು ಗ್ಯಾಜೆಟ್‌ಗಳು',
  'mode.appliances': 'ಗೃಹೋಪಯೋಗಿ ವಸ್ತುಗಳು',
  'mode.furniture': 'ಪೀಠೋಪಕರಣಗಳು',
  'mode.fashion': 'ಫ್ಯಾಷನ್',
  'mode.hobbies': 'ಹವ್ಯಾಸ, ಪುಸ್ತಕ ಮತ್ತು ಕ್ರೀಡೆ',
  'mode.pets': 'ಸಾಕುಪ್ರಾಣಿಗಳು',
  'mode.commercial': 'ವಾಣಿಜ್ಯ ಮತ್ತು ಕೈಗಾರಿಕಾ',
  'mode.free': 'ಉಚಿತ ಕೊಡುಗೆ',
  'safety.meetInPublic': 'ಸುರಕ್ಷಿತ ಸಾರ್ವಜನಿಕ ಸ್ಥಳದಲ್ಲಿ ಭೇಟಿಯಾಗಿ ವಸ್ತುವನ್ನು ನೇರವಾಗಿ ಪರಿಶೀಲಿಸಿ.',
  'safety.noAdvancePayment': 'ಅಪರಿಚಿತ ಮಾರಾಟಗಾರರಿಗೆ ಮುಂಗಡ UPI/QR ಹಣ ಕಳುಹಿಸಬೇಡಿ.',
  'safety.neverShareOtp': 'ವಸ್ತುವನ್ನು ಪರಿಶೀಲಿಸುವ ಮೊದಲು OTP ಅಥವಾ UPI PIN ಅನ್ನು ಎಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.',
  'safety.approximateLocationNotice': 'ಮಾರಾಟಗಾರರ ಗೌಪ್ಯತೆಗಾಗಿ ಅಂದಾಜು ಸ್ಥಳವನ್ನು ಮಾತ್ರ ತೋರಿಸಲಾಗಿದೆ.',
  'safety.protectedReservationNotice': 'ಟೋಕನ್ ಮೊತ್ತ ಗರಿಷ್ಠ 5% (₹25,000 ವರೆಗೆ) ಮಾತ್ರ; ವಸ್ತು ಹಸ್ತಾಂತರವಾದ ನಂತರವೇ ಬಿಡುಗಡೆ ಮಾಡಲಾಗುತ್ತದೆ.',
  'safety.grievanceSupport': 'ದೂರು ಮತ್ತು ಕುಂದುಕೊರತೆ ಪರಿಹಾರ',
});

const LABELS_HI: RegionalLocaleCatalog = Object.freeze({
  'nav.explore': 'मैप देखें',
  'nav.browse': 'ब्राउज़ करें',
  'nav.sell': 'बेचें',
  'nav.deals': 'डील्स और चैट',
  'nav.saved': 'सेव किए गए',
  'nav.account': 'अकाउंट',
  'nav.developers': 'डेवलपर्स',
  'chrome.searchPlaceholder': 'अपने पास कार, घर, मोबाइल खोजें...',
  'chrome.nearMe': 'मेरे पास',
  'chrome.filters': 'फ़िल्टर',
  'chrome.sortBy': 'क्रमबद्ध करें',
  'chrome.languageLabel': 'भाषा',
  'chrome.signIn': 'साइन इन',
  'chrome.postListing': 'विज्ञापन डालें',
  'chrome.makeOffer': 'ऑफ़र दें',
  'chrome.chatWithSeller': 'विक्रेता से चैट करें',
  'chrome.share': 'शेयर करें',
  'chrome.reportListing': 'रिपोर्ट करें',
  'chrome.verifiedSeller': 'सत्यापित विक्रेता',
  'chrome.inspectedBadge': 'पार्टनर द्वारा जाँचा गया',
  'chrome.reserveWithToken': 'सुरक्षित टोकन से रिज़र्व करें',
  'chrome.getPartnerQuote': 'मूवर्स / जाँच कोटेशन लें',
  'mode.all': 'सभी सामान',
  'mode.real_estate': 'रियल एस्टेट',
  'mode.motors': 'वाहन',
  'mode.gadgets': 'मोबाइल और गैजेट्स',
  'mode.appliances': 'घरेलू उपकरण',
  'mode.furniture': 'फ़र्नीचर और होम',
  'mode.fashion': 'फ़ैशन और लाइफ़स्टाइल',
  'mode.hobbies': 'हॉबी, किताबें और खेल',
  'mode.pets': 'पालतू जानवर',
  'mode.commercial': 'कॉमर्शियल और इंडस्ट्रियल',
  'mode.free': 'मुफ़्त और गिवअवे',
  'safety.meetInPublic': 'सुरक्षित सार्वजनिक स्थान पर मिलें और सामान की स्वयं जाँच करें।',
  'safety.noAdvancePayment': 'अनजान विक्रेताओं को पहले से UPI/QR से एडवांस भुगतान न भेजें।',
  'safety.neverShareOtp': 'सामान सत्यापित करने से पहले अपना OTP, UPI PIN या हैंडओवर कोड साझा न करें।',
  'safety.approximateLocationNotice': 'विक्रेता की गोपनीयता के लिए अनुमानित क्षेत्र दिखाया गया है।',
  'safety.protectedReservationNotice': 'टोकन होल्ड अधिकतम 5% (₹25,000 तक) सीमित है और सत्यापित हैंडओवर पर ही जारी होता है।',
  'safety.grievanceSupport': 'शिकायत एवं निवारण सहायता',
});

export const REGIONAL_LOCALE_CATALOGS: Readonly<
  Record<SupportedWebLocale, RegionalLocaleCatalog>
> = Object.freeze({
  en: LABELS_EN,
  ml: LABELS_ML,
  hi: LABELS_HI,
  bn: LABELS_EN,
  te: LABELS_EN,
  mr: LABELS_EN,
  ta: LABELS_TA,
  ur: LABELS_EN,
  gu: LABELS_EN,
  kn: LABELS_KN,
  or: LABELS_EN,
  pa: LABELS_EN,
  as: LABELS_EN,
  mai: LABELS_EN,
  sat: LABELS_EN,
  ks: LABELS_EN,
  ne: LABELS_EN,
  sd: LABELS_EN,
  kok: LABELS_EN,
  doi: LABELS_EN,
  mni: LABELS_EN,
  brx: LABELS_EN,
  sa: LABELS_EN,
});

const SUPPORTED_WEB_LOCALE_SET: ReadonlySet<string> = new Set(
  SUPPORTED_WEB_LOCALES,
);

const AVAILABLE_WEB_LOCALE_SET: ReadonlySet<string> = new Set(
  AVAILABLE_WEB_LOCALES,
);

export function isSupportedWebLocale(
  value: unknown,
): value is SupportedWebLocale {
  return typeof value === 'string' && SUPPORTED_WEB_LOCALE_SET.has(value);
}

export function isAvailableWebLocale(
  value: unknown,
): value is AvailableWebLocale {
  return typeof value === 'string' && AVAILABLE_WEB_LOCALE_SET.has(value);
}

/**
 * Normalizes a locale tag to a currently selectable (`AVAILABLE_WEB_LOCALES`) locale,
 * falling back to `en` (or `fallback` if available).
 */
export function normalizeAvailableWebLocale(
  locale?: string | null,
  fallback: SupportedWebLocale = DEFAULT_WEB_LOCALE,
): SupportedWebLocale {
  const candidate = normalizeWebLocale(locale);
  if (isAvailableWebLocale(candidate)) {
    return candidate;
  }
  return isAvailableWebLocale(fallback) ? fallback : DEFAULT_WEB_LOCALE;
}

/**
 * Normalizes an `Accept-Language` header or locale tag (`ta`, `ta-IN`, `ur_IN`, `ks-IN,en;q=0.8`)
 * into a canonical 23-language `SupportedWebLocale`.
 */
export function normalizeWebLocale(locale?: string | null): SupportedWebLocale {
  if (!locale) {
    return DEFAULT_WEB_LOCALE;
  }
  const candidates = locale.split(',');
  for (const rawCandidate of candidates) {
    const tag = rawCandidate.split(';')[0]?.trim().toLowerCase() ?? '';
    if (!tag) {
      continue;
    }
    const base = tag.split(/[-_]/)[0] ?? '';
    if (isSupportedWebLocale(base)) {
      return base;
    }
  }
  return DEFAULT_WEB_LOCALE;
}

/**
 * Returns the UI label catalog for the requested locale across all 23 canonical platform
 * languages (`en`, `ml`, `ta`, `kn`, `hi` have full native catalogs; the remaining 18
 * fall back cleanly to `LABELS_EN`).
 */
export function getRegionalLocaleCatalog(
  locale?: SupportedWebLocale | string | null,
): RegionalLocaleCatalog {
  return REGIONAL_LOCALE_CATALOGS[normalizeWebLocale(locale)] ?? LABELS_EN;
}

/**
 * Resolves a single localized UI chrome/navigation/safety label with safe fallback to English.
 */
export function getRegionalLabel(
  key: RegionalUiLabelKey,
  locale?: SupportedWebLocale | string | null,
): string {
  const catalog = getRegionalLocaleCatalog(locale);
  return catalog[key] ?? REGIONAL_LOCALE_CATALOGS.en[key];
}
