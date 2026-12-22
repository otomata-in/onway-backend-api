import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WEB_LOCALE,
  REGIONAL_INDIAN_LOCALES,
  REGIONAL_LOCALE_CATALOGS,
  REGIONAL_UI_LABEL_KEYS,
  SUPPORTED_WEB_LOCALES,
  WEB_LOCALE_METADATA,
  getRegionalLabel,
  getRegionalLocaleCatalog,
  isSupportedWebLocale,
  normalizeWebLocale,
} from '../src/index.js';
import {
  SUPPORTED_WEB_LOCALES as I18N_SUBPATH_WEB_LOCALES,
  getRegionalLabel as getRegionalLabelFromSubpath,
} from '../src/i18n/index.js';

const SCRIPT_UNICODE_REGEX = {
  ml: /[\u0D00-\u0D7F]/, // Malayalam
  ta: /[\u0B80-\u0BFF]/, // Tamil
  kn: /[\u0C80-\u0CFF]/, // Kannada
  hi: /[\u0900-\u097F]/, // Devanagari (Hindi)
} as const;

describe('@sellox/config — Phase 4 Regional Indian Locales (`regionalLocales.ts`)', () => {
  it('exposes SUPPORTED_WEB_LOCALES = ["en", "ml", "ta", "kn", "hi"] from both root and ./i18n barrels', () => {
    expect(SUPPORTED_WEB_LOCALES).toEqual(['en', 'ml', 'ta', 'kn', 'hi']);
    expect(I18N_SUBPATH_WEB_LOCALES).toEqual(SUPPORTED_WEB_LOCALES);
    expect(REGIONAL_INDIAN_LOCALES).toEqual(['ml', 'ta', 'kn', 'hi']);
    expect(DEFAULT_WEB_LOCALE).toBe('en');

    for (const locale of SUPPORTED_WEB_LOCALES) {
      expect(isSupportedWebLocale(locale)).toBe(true);
      const meta = WEB_LOCALE_METADATA[locale];
      expect(meta.code).toBe(locale);
      expect(meta.bcp47).toBe(`${locale}-IN`);
      expect(meta.dir).toBe('ltr');
      expect(meta.nativeName.trim().length).toBeGreaterThan(0);
    }

    expect(isSupportedWebLocale('fr')).toBe(false);
    expect(isSupportedWebLocale(null)).toBe(false);
  });

  it('maintains 100% key parity across en, ml, ta, kn, and hi with authentic native Unicode scripts', () => {
    const expectedKeys = [...REGIONAL_UI_LABEL_KEYS].sort();
    expect(expectedKeys.length).toBeGreaterThanOrEqual(30);

    for (const locale of SUPPORTED_WEB_LOCALES) {
      const catalog = REGIONAL_LOCALE_CATALOGS[locale];
      expect(Object.keys(catalog).sort()).toEqual(expectedKeys);

      for (const key of REGIONAL_UI_LABEL_KEYS) {
        const label = catalog[key];
        expect(
          label.trim().length,
          `Empty label for ${locale}.${key}`,
        ).toBeGreaterThan(1);

        if (locale !== 'en') {
          expect(
            label,
            `Untranslated English copy in ${locale}.${key}`,
          ).not.toBe(REGIONAL_LOCALE_CATALOGS.en[key]);
          expect(
            SCRIPT_UNICODE_REGEX[locale].test(label),
            `Expected ${WEB_LOCALE_METADATA[locale].script} Unicode script in ${locale}.${key}: "${label}"`,
          ).toBe(true);
        }
      }
    }
  });

  it('normalizes BCP-47 / Accept-Language headers and resolves labels cleanly with fallback', () => {
    expect(normalizeWebLocale(undefined)).toBe('en');
    expect(normalizeWebLocale(null)).toBe('en');
    expect(normalizeWebLocale('')).toBe('en');
    expect(normalizeWebLocale('ta-IN,ta;q=0.9,en;q=0.8')).toBe('ta');
    expect(normalizeWebLocale('KN_IN')).toBe('kn');
    expect(normalizeWebLocale('hi-IN')).toBe('hi');
    expect(normalizeWebLocale('ml-IN')).toBe('ml');
    expect(normalizeWebLocale('fr-FR,kn-IN;q=0.8')).toBe('kn');
    expect(normalizeWebLocale('de-DE,fr;q=0.7')).toBe('en');

    expect(getRegionalLocaleCatalog('ta-IN')).toBe(REGIONAL_LOCALE_CATALOGS.ta);
    expect(getRegionalLabel('nav.sell', 'ta')).toBe('விற்க');
    expect(getRegionalLabel('nav.sell', 'kn')).toBe('ಮಾರಾಟ ಮಾಡಿ');
    expect(getRegionalLabel('nav.sell', 'hi')).toBe('बेचें');
    expect(getRegionalLabel('nav.sell', 'ml')).toBe('വിൽക്കുക');
    expect(getRegionalLabelFromSubpath('safety.protectedReservationNotice', 'hi')).toContain(
      '₹25,000',
    );
  });
});
