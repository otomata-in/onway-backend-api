import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUPPORTED_LANGUAGES } from '@sellox/contracts';
import { describe, expect, it } from 'vitest';
import {
  applyAiLanguageSteering,
  buildAiLanguageSteeringInstruction,
  getAvailableCatalogLanguages,
  getLanguageEnglishName,
  hasMessageCatalog,
  resolveUserLanguage,
  t,
} from '../src/i18n/index.js';

const MESSAGES_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'src',
  'i18n',
  'messages',
);

function readCatalog(lang: string): Record<string, string> {
  return JSON.parse(readFileSync(join(MESSAGES_DIR, `${lang}.json`), 'utf8')) as Record<
    string,
    string
  >;
}

describe('Backend i18n helper (api/src/i18n)', () => {
  it('supports all 23 canonical language codes from @sellox/contracts', () => {
    expect(SUPPORTED_LANGUAGES).toHaveLength(23);
    for (const lang of SUPPORTED_LANGUAGES) {
      expect(resolveUserLanguage(lang.code)).toBe(lang.code);
      expect(resolveUserLanguage(`${lang.code.toUpperCase()}-IN`)).toBe(lang.code);
      expect(getLanguageEnglishName(lang.code)).toBe(lang.englishName);
    }
  });

  it('normalizes unknown, empty, or null languages cleanly to en', () => {
    expect(resolveUserLanguage(undefined)).toBe('en');
    expect(resolveUserLanguage(null)).toBe('en');
    expect(resolveUserLanguage('')).toBe('en');
    expect(resolveUserLanguage('xx-ZZ')).toBe('en');
    expect(resolveUserLanguage('ml_IN')).toBe('ml');
    expect(getLanguageEnglishName('unknown')).toBe('English');
  });

  it('loads en and ml catalogs with identical non-empty key sets', () => {
    const available = getAvailableCatalogLanguages();
    expect(available).toContain('en');
    expect(available).toContain('ml');
    expect(hasMessageCatalog('en')).toBe(true);
    expect(hasMessageCatalog('ml')).toBe(true);
    expect(hasMessageCatalog('hi')).toBe(false);

    const enCatalog = readCatalog('en');
    const mlCatalog = readCatalog('ml');
    const enKeys = Object.keys(enCatalog).sort();
    const mlKeys = Object.keys(mlCatalog).sort();
    expect(mlKeys).toEqual(enKeys);

    for (const key of enKeys) {
      expect(enCatalog[key]?.trim().length).toBeGreaterThan(0);
      expect(mlCatalog[key]?.trim().length).toBeGreaterThan(0);
    }
  });

  it('translates keys in en and ml and interpolates {param} placeholders', () => {
    expect(
      t('en', 'moderation.listing_approved.title', { listingTitle: 'Honda Activa' }),
    ).toBe('Listing approved: "Honda Activa"');
    expect(
      t('ml', 'moderation.listing_approved.title', { listingTitle: 'Honda Activa' }),
    ).toBe('പരസ്യം അംഗീകരിച്ചു: "Honda Activa"');
    expect(
      t('en', 'moderation.strike_issued.body', { count: 2, reason: 'PROHIBITED_ITEM' }),
    ).toBe('A policy strike (2) has been recorded on your account (PROHIBITED_ITEM).');
    expect(t('ml', 'error.UNAUTHORIZED')).toBe('തുടരാൻ ലോഗിൻ ചെയ്യേണ്ടതുണ്ട്');
  });

  it('falls back to en for canonical languages without a catalog yet, and to key when missing', () => {
    const expectedEn = t('en', 'error.NOT_FOUND');
    for (const lang of SUPPORTED_LANGUAGES) {
      if (lang.code === 'ml') {
        expect(t(lang.code, 'error.NOT_FOUND')).not.toBe(expectedEn);
      } else {
        expect(t(lang.code, 'error.NOT_FOUND')).toBe(expectedEn);
      }
    }
    expect(t('en', 'does.not.exist')).toBe('does.not.exist');
    expect(t('ml', 'does.not.exist')).toBe('does.not.exist');
    expect(t('en', 'moderation.listing_approved.title')).toBe(
      'Listing approved: "{listingTitle}"',
    );
  });

  it('builds AI language steering instructions only when language !== en', () => {
    expect(buildAiLanguageSteeringInstruction('en')).toBeNull();
    expect(buildAiLanguageSteeringInstruction(null)).toBeNull();
    expect(buildAiLanguageSteeringInstruction('en-IN')).toBeNull();

    expect(buildAiLanguageSteeringInstruction('ml')).toBe(
      'Respond in Malayalam. Keep listing fields in the language the user typed or English.',
    );
    expect(
      buildAiLanguageSteeringInstruction('ml', { keepListingFieldsInInputOrEnglish: false }),
    ).toBe('Respond in Malayalam.');
    expect(buildAiLanguageSteeringInstruction('hi')).toBe(
      'Respond in Hindi. Keep listing fields in the language the user typed or English.',
    );
    expect(buildAiLanguageSteeringInstruction('ta-IN')).toBe(
      'Respond in Tamil. Keep listing fields in the language the user typed or English.',
    );

    const base = 'You are the Sell-Ox Assistant.';
    expect(applyAiLanguageSteering(base, 'en')).toBe(base);
    expect(applyAiLanguageSteering(base, 'kn')).toBe(
      `${base}\nRespond in Kannada. Keep listing fields in the language the user typed or English.`,
    );
  });
});
