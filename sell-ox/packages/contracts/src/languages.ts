import type { Language } from './enums.js';

export type LanguageStatus = 'full' | 'beta' | 'hidden';

/** Supported platform UI languages (English + all 22 scheduled Indian languages). Listing content stays English. */
export interface LanguageInfo {
  readonly code: Language;
  readonly englishName: string;
  readonly nativeName: string;
  readonly script: string;
  readonly rtl: boolean;
  /** `true` once the UI catalog has been reviewed by a native speaker. Others are shown as Beta. */
  readonly reviewed: boolean;
  /** UI picker availability: only `full` and `beta` (100% translated) are selectable. */
  readonly status: LanguageStatus;
}

export const SUPPORTED_LANGUAGES: readonly LanguageInfo[] = Object.freeze([
  { code: 'en', englishName: 'English', nativeName: 'English', script: 'Latn', rtl: false, reviewed: true, status: 'full' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', script: 'Deva', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', script: 'Beng', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', script: 'Telu', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', script: 'Deva', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', script: 'Taml', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', script: 'Arab', rtl: true, reviewed: false, status: 'hidden' },
  { code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી', script: 'Gujr', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Knda', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', script: 'Orya', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', script: 'Mlym', rtl: false, reviewed: true, status: 'full' },
  { code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', script: 'Guru', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'as', englishName: 'Assamese', nativeName: 'অসমীয়া', script: 'Beng', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'mai', englishName: 'Maithili', nativeName: 'मैथिली', script: 'Deva', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'sat', englishName: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱞᱤ', script: 'Olck', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'ks', englishName: 'Kashmiri', nativeName: 'کٲشُر', script: 'Arab', rtl: true, reviewed: false, status: 'hidden' },
  { code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली', script: 'Deva', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'sd', englishName: 'Sindhi', nativeName: 'سنڌي', script: 'Arab', rtl: true, reviewed: false, status: 'hidden' },
  { code: 'kok', englishName: 'Konkani', nativeName: 'कोंकणी', script: 'Deva', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'doi', englishName: 'Dogri', nativeName: 'डोगरी', script: 'Deva', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'mni', englishName: 'Manipuri (Meitei)', nativeName: 'ꯃꯤꯇꯩꯂꯣꯟ', script: 'Mtei', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'brx', englishName: 'Bodo', nativeName: 'बड़ो', script: 'Deva', rtl: false, reviewed: false, status: 'hidden' },
  { code: 'sa', englishName: 'Sanskrit', nativeName: 'संस्कृतम्', script: 'Deva', rtl: false, reviewed: false, status: 'hidden' },
]);

export const AVAILABLE_LANGUAGES: readonly LanguageInfo[] = Object.freeze(
  SUPPORTED_LANGUAGES.filter((l) => l.status !== 'hidden'),
);

export const RTL_LANGUAGE_CODES: ReadonlySet<string> = new Set(
  SUPPORTED_LANGUAGES.filter((l) => l.rtl).map((l) => l.code),
);

export function isSupportedLanguage(code: string): code is Language {
  return SUPPORTED_LANGUAGES.some((l) => l.code === code);
}

export function isAvailableLanguage(code: string): code is Language {
  return AVAILABLE_LANGUAGES.some((l) => l.code === code);
}

/** Normalizes tags like `hi-IN` / `ta_IN` to a supported code, falling back to `en`. */
export function normalizeLanguageCode(raw: string | null | undefined): Language {
  const base = (raw ?? '').trim().toLowerCase().split(/[-_]/)[0] ?? '';
  return isSupportedLanguage(base) ? base : 'en';
}

/** Normalizes a tag to a currently selectable (`full` or `beta`) language, falling back to `en`. */
export function normalizeAvailableLanguageCode(
  raw: string | null | undefined,
  fallback: Language = 'en',
): Language {
  const base = (raw ?? '').trim().toLowerCase().split(/[-_]/)[0] ?? '';
  if (isAvailableLanguage(base)) return base;
  return isAvailableLanguage(fallback) ? fallback : 'en';
}
