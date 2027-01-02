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
import {
  EN_MESSAGES,
  formatWebMessage,
  loadWebMessages,
  type WebMessageCatalog,
} from '../i18n/loader';

export const WEB_LOCALE_STORAGE_KEY = 'sellox_preferred_lang';
export const WEB_LOCALE_COOKIE = 'sellox_lang';
export const WEB_LOCALE_EVENT = 'sellox:locale-updated';

/** Canonical top-level chrome keys backed by the shared ARB message catalog. */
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

const CHROME_KEY_TO_ARB: Readonly<Record<WebUiChromeKey, string>> = {
  explore: 'navExplore',
  browse: 'navBrowse',
  sell: 'navSell',
  deals: 'navDeals',
  me: 'navMe',
  aiAssistant: 'shellAiAssistant',
  brokerPro: 'meBrokerPro',
  signIn: 'authSignIn',
  signOut: 'settingsLogOut',
  notifications: 'notifTitle',
  settings: 'settingsTitle',
  saved: 'meTileSaved',
  alerts: 'alertsTitle',
  selectMode: 'shellSwitchMode',
  language: 'sectionLanguage',
  allModes: 'shellAllModes',
};

const CHROME_FALLBACK_EN: Readonly<Record<WebUiChromeKey, string>> = {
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

export interface WebLocaleContextValue {
  readonly locale: SupportedWebLocale;
  readonly setLocale: (next: SupportedWebLocale | string) => void;
  readonly t: (key: WebUiChromeKey) => string;
  readonly tArb: (
    key: string,
    params?: Readonly<Record<string, string | number | boolean | null | undefined>>,
  ) => string;
  readonly messages: WebMessageCatalog;
}

const DEFAULT_CONTEXT: WebLocaleContextValue = {
  locale: DEFAULT_WEB_LOCALE,
  setLocale: () => {},
  t: (key) => CHROME_FALLBACK_EN[key],
  tArb: (key, params) => formatWebMessage(EN_MESSAGES, DEFAULT_WEB_LOCALE, key, params),
  messages: EN_MESSAGES,
};

const WebLocaleContext = createContext<WebLocaleContextValue>(DEFAULT_CONTEXT);

function persistLocaleToDomAndStorage(
  locale: SupportedWebLocale,
  dispatchEvent: boolean,
): void {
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

export function LocaleProvider({
  children,
  initialLocale = DEFAULT_WEB_LOCALE,
}: {
  readonly children: ReactNode;
  readonly initialLocale?: SupportedWebLocale;
}) {
  const [locale, setLocaleState] = useState<SupportedWebLocale>(initialLocale);
  const [messages, setMessages] = useState<WebMessageCatalog>(EN_MESSAGES);

  useEffect(() => {
    let cancelled = false;
    loadWebMessages(locale).then((catalog) => {
      if (!cancelled) setMessages(catalog);
    });
    return () => {
      cancelled = true;
    };
  }, [locale]);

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

  const tArb = useCallback(
    (
      key: string,
      params?: Readonly<Record<string, string | number | boolean | null | undefined>>,
    ): string => formatWebMessage(messages, locale, key, params),
    [messages, locale],
  );

  const t = useCallback(
    (key: WebUiChromeKey): string => {
      const arbKey = CHROME_KEY_TO_ARB[key];
      const resolved = messages[arbKey];
      if (resolved && resolved.trim().length > 0) {
        return resolved;
      }
      return CHROME_FALLBACK_EN[key];
    },
    [messages],
  );

  const value = useMemo<WebLocaleContextValue>(
    () => ({ locale, setLocale, t, tArb, messages }),
    [locale, setLocale, t, tArb, messages],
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

/** Ergonomic hook returning the ARB-backed ICU formatter `(key, params?) => string`. */
export function useT() {
  return useContext(WebLocaleContext).tArb;
}
