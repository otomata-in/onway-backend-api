import { describe, expect, it } from 'vitest';
import {
  CreateListingDraftBodySchema,
  UpdateListingBodySchema,
  containsNonEnglishScript,
} from '../src/index.js';

describe('English-only listing content', () => {
  it('detects non-Latin letters but allows English, digits, symbols and emoji', () => {
    expect(containsNonEnglishScript('iPhone 15 Pro 256GB — ₹48,000 😀 café')).toBe(false);
    expect(containsNonEnglishScript('6 cent plot near Technopark')).toBe(false);
    expect(containsNonEnglishScript('വീട് വിൽക്കാനുണ്ട്')).toBe(true);
    expect(containsNonEnglishScript('Plot പ്ലോട്ട്')).toBe(true);
    expect(containsNonEnglishScript('घर बिकाऊ है')).toBe(true);
  });

  it('rejects Malayalam title, description and attribute text on create and update', () => {
    const base = {
      categoryKey: 'gadgets.mobile',
      location: { lat: 10.5, lng: 76.2 },
    };
    expect(
      CreateListingDraftBodySchema.safeParse({ ...base, title: 'Used iPhone 13 in good condition' }).success,
    ).toBe(true);
    const bad = CreateListingDraftBodySchema.safeParse({
      ...base,
      title: 'ഐഫോൺ വിൽക്കാനുണ്ട്',
      description: 'നല്ല അവസ്ഥ',
      attributes: { brand: 'ആപ്പിൾ' },
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(bad.error.issues.map((i) => i.path.join('.')).sort()).toEqual([
        'attributes.brand',
        'description',
        'title',
      ]);
    }
    expect(UpdateListingBodySchema.safeParse({ description: 'സ്ഥലം വിൽപ്പനയ്ക്ക്' }).success).toBe(false);
    expect(UpdateListingBodySchema.safeParse({ description: 'Clear title, road access.' }).success).toBe(true);
  });
});
