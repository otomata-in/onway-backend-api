'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_WEB_LOCALE,
  WEB_LOCALE_METADATA,
  normalizeAvailableWebLocale,
  type SupportedWebLocale,
} from '../lib/seoMetadata';

export const WEB_LOCALE_STORAGE_KEY = 'sellox_preferred_lang';
export const WEB_LOCALE_COOKIE = 'sellox_lang';
export const WEB_LOCALE_EVENT = 'sellox:locale-updated';

export type WebUiChromeKey =
  | 'explore'
  | 'browse'
  | 'sell'
  | 'deals'
  | 'me'
  | 'aiAssistant'
  | 'brokerPro'
  | 'signIn'
  | 'signOut'
  | 'notifications'
  | 'settings'
  | 'saved'
  | 'alerts'
  | 'selectMode'
  | 'language'
  | 'allModes';

type ChromeDictionary = Readonly<Record<WebUiChromeKey, string>>;

const EN_CHROME: ChromeDictionary = {
  explore: 'Explore',
  browse: 'Browse',
  sell: 'Sell',
  deals: 'Deals',
  me: 'Me',
  aiAssistant: 'AI Assistant',
  brokerPro: 'Broker Pro',
  signIn: 'Sign In',
  signOut: 'Sign Out',
  notifications: 'Notifications',
  settings: 'Settings',
  saved: 'Saved',
  alerts: 'Alerts',
  selectMode: 'Switch Marketplace Mode',
  language: 'Language',
  allModes: 'All Modes',
};

const CHROME_TRANSLATIONS: Partial<Record<SupportedWebLocale, ChromeDictionary>> = {
  en: EN_CHROME,
  ml: {
    explore: 'കണ്ടെത്തുക',
    browse: 'ബ്രൗസ്',
    sell: 'വിൽക്കുക',
    deals: 'ഡീലുകൾ',
    me: 'ഞാൻ',
    aiAssistant: 'AI സഹായി',
    brokerPro: 'ബ്രോക്കർ പ്രോ',
    signIn: 'സൈൻ ഇൻ',
    signOut: 'സൈൻ ഔട്ട്',
    notifications: 'അറിയിപ്പുകൾ',
    settings: 'ക്രമീകരണങ്ങൾ',
    saved: 'സേവ് ചെയ്തവ',
    alerts: 'അലർട്ടുകൾ',
    selectMode: 'മാർക്കറ്റ് മോഡ് മാറ്റുക',
    language: 'ഭാഷ',
    allModes: 'എല്ലാ മോഡുകളും',
  },
  hi: {
    explore: 'खोजें',
    browse: 'ब्राउज़',
    sell: 'बेचें',
    deals: 'डील्स',
    me: 'मेरा खाता',
    aiAssistant: 'AI सहायक',
    brokerPro: 'ब्रोकर प्रो',
    signIn: 'साइन इन',
    signOut: 'साइन आउट',
    notifications: 'सूचनाएं',
    settings: 'सेटिंग्स',
    saved: 'सहेजे गए',
    alerts: 'अलर्ट्स',
    selectMode: 'मार्केटप्लेस मोड बदलें',
    language: 'भाषा',
    allModes: 'सभी मोड',
  },
  ta: {
    explore: 'ஆராய்',
    browse: 'உலாவு',
    sell: 'விற்கவும்',
    deals: 'ஒப்பந்தங்கள்',
    me: 'நான்',
    aiAssistant: 'AI உதவியாளர்',
    brokerPro: 'ப்ரோக்கர் ப்ரோ',
    signIn: 'உள்நுழைக',
    signOut: 'வெளியேறு',
    notifications: 'அறிவிப்புகள்',
    settings: 'அமைப்புகள்',
    saved: 'சேமித்தவை',
    alerts: 'எச்சரிக்கைகள்',
    selectMode: 'சந்தை பயன்முறையை மாற்று',
    language: 'மொழி',
    allModes: 'அனைத்து வகைகள்',
  },
  kn: {
    explore: 'ಅನ್ವೇಷಿಸಿ',
    browse: 'ಬ್ರೌಸ್',
    sell: 'ಮಾರಾಟ',
    deals: 'ಡೀಲ್‌ಗಳು',
    me: 'ನಾನು',
    aiAssistant: 'AI ಸಹಾಯಕ',
    brokerPro: 'ಬ್ರೋಕರ್ ಪ್ರೊ',
    signIn: 'ಸೈನ್ ಇನ್',
    signOut: 'ಸೈನ್ ಔಟ್',
    notifications: 'ಸೂಚನೆಗಳು',
    settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    saved: 'ಉಳಿಸಿದವು',
    alerts: 'ಅಲರ್ಟ್‌ಗಳು',
    selectMode: 'ಮಾರುಕಟ್ಟೆ ಮೋಡ್ ಬದಲಿಸಿ',
    language: 'ಭಾಷೆ',
    allModes: 'ಎಲ್ಲಾ ಮೋಡ್‌ಗಳು',
  },
  te: {
    explore: 'అన్వేషించు',
    browse: 'బ్రౌజ్',
    sell: 'అమ్మండి',
    deals: 'డీల్స్',
    me: 'నేను',
    aiAssistant: 'AI సహాయకుడు',
    brokerPro: 'బ్రోకర్ ప్రో',
    signIn: 'సైన్ ఇన్',
    signOut: 'సైన్ అవుట్',
    notifications: 'నోటిఫికేషన్లు',
    settings: 'సెట్టింగులు',
    saved: 'సేవ్ చేసినవి',
    alerts: 'అలర్ట్‌లు',
    selectMode: 'మార్కెట్‌ప్లేస్ మోడ్ మార్చండి',
    language: 'భాష',
    allModes: 'అన్ని మోడ్‌లు',
  },
};

export interface WebLocaleContextValue {
  readonly locale: SupportedWebLocale;
  readonly setLocale: (next: SupportedWebLocale | string) => void;
  readonly t: (key: WebUiChromeKey) => string;
}

const DEFAULT_CONTEXT: WebLocaleContextValue = {
  locale: DEFAULT_WEB_LOCALE,
  setLocale: () => {},
  t: (key) => EN_CHROME[key],
};

const WebLocaleContext = createContext<WebLocaleContextValue>(DEFAULT_CONTEXT);

function persistLocaleToDomAndStorage(locale: SupportedWebLocale, dispatchEvent: boolean): void {
  if (typeof document !== 'undefined') {
    const meta = WEB_LOCALE_METADATA[locale];
    document.documentElement.lang = locale;
    document.documentElement.dir = meta.dir;
    try {
      document.cookie = `${WEB_LOCALE_COOKIE}=${encodeURIComponent(locale)}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // Ignore cookie write errors
    }
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(WEB_LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage quota errors
    }
    if (dispatchEvent) {
      window.dispatchEvent(
        new CustomEvent(WEB_LOCALE_EVENT, { detail: { locale } }),
      );
    }
  }
}

function readCookieLocale(): string | null {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${WEB_LOCALE_COOKIE}=`));
    if (!match) return null;
    return decodeURIComponent(match.slice(WEB_LOCALE_COOKIE.length + 1));
  } catch {
    return null;
  }
}

function readInitialBrowserLocale(): SupportedWebLocale {
  if (typeof window === 'undefined') {
    return DEFAULT_WEB_LOCALE;
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const queryLang = params.get('lang');
    if (queryLang) {
      return normalizeAvailableWebLocale(queryLang);
    }
  } catch {
    // Ignore URL parsing errors
  }
  try {
    const stored = window.localStorage.getItem(WEB_LOCALE_STORAGE_KEY);
    if (stored) {
      return normalizeAvailableWebLocale(stored);
    }
  } catch {
    // Ignore storage read errors
  }
  const cookieLang = readCookieLocale();
  if (cookieLang) {
    return normalizeAvailableWebLocale(cookieLang);
  }
  return DEFAULT_WEB_LOCALE;
}

export function LocaleProvider({ children }: { readonly children: ReactNode }) {
  const [locale, setLocaleState] = useState<SupportedWebLocale>(DEFAULT_WEB_LOCALE);

  useEffect(() => {
    const initial = readInitialBrowserLocale();
    setLocaleState(initial);
    persistLocaleToDomAndStorage(initial, false);

    const onLocaleEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ locale?: string }>).detail;
      if (detail?.locale) {
        const normalized = normalizeAvailableWebLocale(detail.locale);
        setLocaleState(normalized);
        if (typeof document !== 'undefined') {
          document.documentElement.lang = normalized;
          document.documentElement.dir = WEB_LOCALE_METADATA[normalized].dir;
        }
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === WEB_LOCALE_STORAGE_KEY && event.newValue) {
        const normalized = normalizeAvailableWebLocale(event.newValue);
        setLocaleState(normalized);
        if (typeof document !== 'undefined') {
          document.documentElement.lang = normalized;
          document.documentElement.dir = WEB_LOCALE_METADATA[normalized].dir;
        }
      }
    };

    window.addEventListener(WEB_LOCALE_EVENT, onLocaleEvent);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(WEB_LOCALE_EVENT, onLocaleEvent);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setLocale = useCallback((next: SupportedWebLocale | string) => {
    const normalized = normalizeAvailableWebLocale(next);
    setLocaleState(normalized);
    persistLocaleToDomAndStorage(normalized, true);
  }, []);

  const t = useCallback(
    (key: WebUiChromeKey): string => {
      const dict = CHROME_TRANSLATIONS[locale];
      return dict?.[key] ?? EN_CHROME[key];
    },
    [locale],
  );

  const value = useMemo<WebLocaleContextValue>(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t],
  );

  return (
    <WebLocaleContext.Provider value={value}>
      {children}
    </WebLocaleContext.Provider>
  );
}

export function useWebLocale(): WebLocaleContextValue {
  return useContext(WebLocaleContext);
}
