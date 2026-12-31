import { describe, expect, it } from 'vitest';
import {
  AVAILABLE_WEB_LOCALES,
  buildLocaleSwitcherModel,
  isAvailableWebLocale,
  normalizeAvailableWebLocale,
} from '../src/lib/seoMetadata';

describe('Web 23-language availability (all catalogs at 100%)', () => {
  it('exposes all 23 canonical languages as available', () => {
    expect([...AVAILABLE_WEB_LOCALES]).toHaveLength(23);
    expect(isAvailableWebLocale('en')).toBe(true);
    expect(isAvailableWebLocale('ml')).toBe(true);
    expect(isAvailableWebLocale('hi')).toBe(true);
    expect(isAvailableWebLocale('sat')).toBe(true);
    expect(isAvailableWebLocale('mni')).toBe(true);
  });

  it('normalizes supported BCP-47 tags and falls back unknown tags to en', () => {
    expect(normalizeAvailableWebLocale('hi')).toBe('hi');
    expect(normalizeAvailableWebLocale('ta-IN')).toBe('ta');
    expect(normalizeAvailableWebLocale('ml-IN')).toBe('ml');
    expect(normalizeAvailableWebLocale('unknown')).toBe('en');
  });

  it('marks en/ml reviewed and other 21 as beta in switcher model', () => {
    const model = buildLocaleSwitcherModel({ locale: 'hi', pathname: '/' });
    expect(model.activeLocale).toBe('hi');
    const en = model.options.find((o) => o.code === 'en');
    const ml = model.options.find((o) => o.code === 'ml');
    const hi = model.options.find((o) => o.code === 'hi');
    expect(en?.available).toBe(true);
    expect(en?.reviewed).toBe(true);
    expect(ml?.available).toBe(true);
    expect(ml?.reviewed).toBe(true);
    expect(hi?.available).toBe(true);
    expect(hi?.reviewed).toBe(false);
  });
});
