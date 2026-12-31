import { describe, expect, it } from 'vitest';
import {
  AVAILABLE_WEB_LOCALES,
  buildLocaleSwitcherModel,
  isAvailableWebLocale,
  normalizeAvailableWebLocale,
} from '../src/lib/seoMetadata';

describe('Phase 0 web language gating', () => {
  it('exposes only en and ml as available locales', () => {
    expect([...AVAILABLE_WEB_LOCALES]).toEqual(['en', 'ml']);
    expect(isAvailableWebLocale('en')).toBe(true);
    expect(isAvailableWebLocale('ml')).toBe(true);
    expect(isAvailableWebLocale('hi')).toBe(false);
    expect(isAvailableWebLocale('sat')).toBe(false);
  });

  it('falls back hidden locales to en', () => {
    expect(normalizeAvailableWebLocale('hi')).toBe('en');
    expect(normalizeAvailableWebLocale('ta-IN')).toBe('en');
    expect(normalizeAvailableWebLocale('ml-IN')).toBe('ml');
    expect(normalizeAvailableWebLocale('unknown')).toBe('en');
  });

  it('marks incomplete locales unavailable in switcher model', () => {
    const model = buildLocaleSwitcherModel({ locale: 'hi', pathname: '/' });
    expect(model.activeLocale).toBe('en');
    const en = model.options.find((o) => o.code === 'en');
    const ml = model.options.find((o) => o.code === 'ml');
    const hi = model.options.find((o) => o.code === 'hi');
    expect(en?.available).toBe(true);
    expect(ml?.available).toBe(true);
    expect(hi?.available).toBe(false);
  });
});
