import type { Language } from './enums.js';

/** Supported platform UI languages (English + all 22 scheduled Indian languages). Listing content stays English. */
export interface LanguageInfo {
  readonly code: Language;
  readonly englishName: string;
  readonly nativeName: string;
  readonly script: string;
  readonly rtl: boolean;
  /** `true` once the UI catalog has been reviewed by a native speaker. Others are shown as Beta. */
  readonly reviewed: boolean;
}

export const SUPPORTED_LANGUAGES: readonly LanguageInfo[] = Object.freeze([
  { code: 'en', englishName: 'English', nativeName: 'English', script: 'Latn', rtl: false, reviewed: true },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', script: 'Deva', rtl: false, reviewed: false },
  { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', script: 'Beng', rtl: false, reviewed: false },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', script: 'Telu', rtl: false, reviewed: false },
  { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', script: 'Deva', rtl: false, reviewed: false },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', script: 'Taml', rtl: false, reviewed: false },
  { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', script: 'Arab', rtl: true, reviewed: false },
  { code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી', script: 'Gujr', rtl: false, reviewed: false },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Knda', rtl: false, reviewed: false },
  { code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', script: 'Orya', rtl: false, reviewed: false },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', script: 'Mlym', rtl: false, reviewed: true },
  { code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', script: 'Guru', rtl: false, reviewed: false },
  { code: 'as', englishName: 'Assamese', nativeName: 'অসমীয়া', script: 'Beng', rtl: false, reviewed: false },
  { code: 'mai', englishName: 'Maithili', nativeName: 'मैथिली', script: 'Deva', rtl: false, reviewed: false },
  { code: 'sat', englishName: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱞᱤ', script: 'Olck', rtl: false, reviewed: false },
  { code: 'ks', englishName: 'Kashmiri', nativeName: 'کٲشُر', script: 'Arab', rtl: true, reviewed: false },
  { code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली', script: 'Deva', rtl: false, reviewed: false },
  { code: 'sd', englishName: 'Sindhi', nativeName: 'سنڌي', script: 'Arab', rtl: true, reviewed: false },
  { code: 'kok', englishName: 'Konkani', nativeName: 'कोंकणी', script: 'Deva', rtl: false, reviewed: false },
  { code: 'doi', englishName: 'Dogri', nativeName: 'डोगरी', script: 'Deva', rtl: false, reviewed: false },
  { code: 'mni', englishName: 'Manipuri (Meitei)', nativeName: 'মৈতৈলোন্', script: 'Beng', rtl: false, reviewed: false },
  { code: 'brx', englishName: 'Bodo', nativeName: 'बड़ो', script: 'Deva', rtl: false, reviewed: false },
  { code: 'sa', englishName: 'Sanskrit', nativeName: 'संस्कृतम्', script: 'Deva', rtl: false, reviewed: false },
]);

export const RTL_LANGUAGE_CODES: ReadonlySet<string> = new Set(
  SUPPORTED_LANGUAGES.filter((l) => l.rtl).map((l) => l.code),
);

export function isSupportedLanguage(code: string): code is Language {
  return SUPPORTED_LANGUAGES.some((l) => l.code === code);
}

/** Normalizes tags like `hi-IN` / `ta_IN` to a supported code, falling back to `en`. */
export function normalizeLanguageCode(raw: string | null | undefined): Language {
  const base = (raw ?? '').trim().toLowerCase().split(/[-_]/)[0] ?? '';
  return isSupportedLanguage(base) ? base : 'en';
}
