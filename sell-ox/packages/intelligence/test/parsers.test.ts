import { describe, expect, it } from 'vitest';
import {
  MockIntelligenceProvider,
  extractExternalLinks,
  parseIndianCurrencyAmount,
  parseNaturalLanguageQuery,
  scanChatScamSignals,
  scanProhibitedContent,
  trigramSimilarity,
} from '../src/index.js';

type Case = {
  readonly lang: 'en' | 'ml' | 'manglish';
  readonly q: string;
  readonly expect: {
    readonly modeKey?: string;
    readonly categoryKey?: string | null;
    readonly listingType?: string | null;
    readonly localitySlug?: string | null;
    readonly minPriceInr?: number | null;
    readonly maxPriceInr?: number | null;
    readonly attributes?: Record<string, unknown>;
  };
};

const CASES: readonly Case[] = [
  {
    lang: 'en',
    q: '2020+ Honda Activa under 55k near Technopark',
    expect: {
      modeKey: 'motors',
      categoryKey: 'motors.scooter',
      localitySlug: 'tvm-technopark-p1',
      maxPriceInr: 55_000,
      attributes: { year: { min: 2020 } },
    },
  },
  {
    lang: 'manglish',
    q: 'Kazhakootam aduthu 40 lakh thaazhe 5 cent plot undo?',
    expect: {
      modeKey: 'real_estate',
      categoryKey: 'real_estate.land',
      localitySlug: 'tvm-kazhakkoottam',
      maxPriceInr: 4_000_000,
      attributes: { area_value: 5 },
    },
  },
  {
    lang: 'manglish',
    q: 'Sreekaryam 2bhk veedu vadakaku 15k-il thazhe family',
    expect: {
      modeKey: 'real_estate',
      categoryKey: 'real_estate.house',
      listingType: 'RENT',
      localitySlug: 'tvm-sreekaryam',
      maxPriceInr: 15_000,
      attributes: { bedrooms: 2, tenant_preference: 'family' },
    },
  },
  {
    lang: 'ml',
    q: 'കഴക്കൂട്ടത്ത് 5 ലക്ഷത്തിന് താഴെ ഓട്ടോമാറ്റിക് കാർ',
    expect: {
      modeKey: 'motors',
      categoryKey: 'motors.car',
      localitySlug: 'tvm-kazhakkoottam',
      maxPriceInr: 500_000,
      attributes: { transmission: 'automatic' },
    },
  },
  {
    lang: 'en',
    q: 'automatic diesel swift 2019 or newer under 6.5L single owner',
    expect: {
      categoryKey: 'motors.car',
      maxPriceInr: 650_000,
      attributes: {
        fuel: 'diesel',
        transmission: 'automatic',
        year: { min: 2019 },
        owners: { max: 1 },
      },
    },
  },
  {
    lang: 'ml',
    q: 'പട്ടത്ത് തടി സോഫ 3 സീറ്റ് 20000 രൂപയിൽ താഴെ',
    expect: {
      modeKey: 'furniture',
      categoryKey: 'furniture.sofa',
      localitySlug: 'tvm-pattom',
      maxPriceInr: 20_000,
    },
  },
  {
    lang: 'en',
    q: '1200 sqft house for rent Kakkanad',
    expect: {
      categoryKey: 'real_estate.house',
      listingType: 'RENT',
      localitySlug: 'ekm-kakkanad-infopark',
      attributes: { area_value: 1200, area_unit: 'sqft' },
    },
  },
  {
    lang: 'en',
    q: 'free study table giveaway near Kariavattom',
    expect: {
      listingType: 'GIVEAWAY',
      localitySlug: 'tvm-kariavattom',
      maxPriceInr: 0,
    },
  },
  {
    lang: 'manglish',
    q: '2bhk flat vadakaku kakkanad 18000',
    expect: {
      categoryKey: 'real_estate.apartment',
      listingType: 'RENT',
      maxPriceInr: 18_000,
      attributes: { bedrooms: 2 },
    },
  },
  {
    lang: 'manglish',
    q: 'vandi 6L mukalil',
    expect: { modeKey: 'motors', categoryKey: null, minPriceInr: 600_000 },
  },
  {
    lang: 'manglish',
    q: 'veedu 1.2Cr',
    expect: { categoryKey: 'real_estate.house', maxPriceInr: 12_000_000 },
  },
  {
    lang: 'ml',
    q: 'തിരുവനന്തപുരം നഗരത്തിൽ 15000-ന് താഴെ നല്ല ഫ്രിഡ്ജ്',
    expect: { categoryKey: 'appliances.refrigerator', maxPriceInr: 15_000 },
  },
  {
    lang: 'en',
    q: 'Canon DSLR camera under 35k mint condition',
    expect: { modeKey: 'gadgets', categoryKey: 'gadgets.camera', maxPriceInr: 35_000 },
  },
  {
    lang: 'manglish',
    q: 'sthalam 10 cent kazhakkoottam 55k',
    expect: {
      categoryKey: 'real_estate.land',
      localitySlug: 'tvm-kazhakkoottam',
      maxPriceInr: 55_000,
      attributes: { area_value: 10 },
    },
  },
  {
    lang: 'en',
    q: 'house above 50L in Pattom',
    expect: { categoryKey: 'real_estate.house', minPriceInr: 5_000_000, maxPriceInr: null },
  },
  {
    lang: 'en',
    q: '10 cents plot for sale in Trivandrum between 40 lakh and 1.2 Cr',
    expect: {
      categoryKey: 'real_estate.land',
      listingType: 'SALE',
      minPriceInr: 4_000_000,
      maxPriceInr: 12_000_000,
    },
  },
  {
    lang: 'en',
    q: 'brand new iphone under 60k',
    expect: { categoryKey: 'gadgets.mobile', maxPriceInr: 60_000 },
  },
  {
    lang: 'en',
    q: 'royal enfield bike under 1.5 lakh',
    expect: { categoryKey: 'motors.bike', maxPriceInr: 150_000 },
  },
  {
    lang: 'manglish',
    q: 'maruti swift car below 4.5L',
    expect: { categoryKey: 'motors.car', maxPriceInr: 450_000 },
  },
  {
    lang: 'en',
    q: 'free giveaway teak sofa',
    expect: { categoryKey: 'furniture.sofa', listingType: 'GIVEAWAY', maxPriceInr: 0 },
  },
];

describe('nlPreParser — en / ml / Manglish deterministic search parsing', () => {
  it('has at least 18 query cases spanning all three dialects', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(18);
    expect(new Set(CASES.map((c) => c.lang))).toEqual(new Set(['en', 'ml', 'manglish']));
  });

  for (const c of CASES) {
    it(`[${c.lang}] ${c.q}`, () => {
      const r = parseNaturalLanguageQuery(c.q);
      const e = c.expect;
      if (e.modeKey !== undefined) expect(r.modeKey).toBe(e.modeKey);
      if (e.categoryKey !== undefined) expect(r.categoryKey).toBe(e.categoryKey);
      if (e.listingType !== undefined) expect(r.listingType).toBe(e.listingType);
      if (e.localitySlug !== undefined) expect(r.localitySlug).toBe(e.localitySlug);
      if (e.minPriceInr !== undefined) expect(r.minPriceInr).toBe(e.minPriceInr);
      if (e.maxPriceInr !== undefined) expect(r.maxPriceInr).toBe(e.maxPriceInr);
      if (e.attributes !== undefined) expect(r.attributes).toMatchObject(e.attributes);
    });
  }

  it('does not mistake area, BHK, or model years for prices', () => {
    const r = parseNaturalLanguageQuery('2bhk 1200 sqft flat 2021 model');
    expect(r.attributes).toMatchObject({ bedrooms: 2, area_value: 1200 });
    expect(r.minPriceInr).toBeNull();
    expect(r.maxPriceInr).toBeNull();
  });

  it('parses Indian currency units', () => {
    expect(parseIndianCurrencyAmount('55', 'k')).toBe(55_000);
    expect(parseIndianCurrencyAmount('6', 'L')).toBe(600_000);
    expect(parseIndianCurrencyAmount('1.2', 'cr')).toBe(12_000_000);
  });

  it('fuzzy-matches misspelled localities (kazhakootam) and ignores unknown words', () => {
    expect(parseNaturalLanguageQuery('kazhakootam scooter').localitySlug).toBe(
      'tvm-kazhakkoottam',
    );
    expect(parseNaturalLanguageQuery('wedding').localitySlug).toBeNull();
    expect(trigramSimilarity('kazhakootam', 'kazhakkoottam')).toBeGreaterThanOrEqual(0.75);
    expect(trigramSimilarity('', 'abc')).toBe(0);
  });

  it('is deterministic and fast (< 5 ms median once warm)', () => {
    const queries = CASES.map((c) => c.q);
    for (const q of queries) parseNaturalLanguageQuery(q); // warm-up
    const samples: number[] = [];
    for (let i = 0; i < 200; i += 1) {
      const q = queries[i % queries.length] as string;
      const t0 = process.hrtime.bigint();
      parseNaturalLanguageQuery(q);
      samples.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    samples.sort((a, b) => a - b);
    expect(samples[Math.floor(samples.length / 2)]).toBeLessThan(5);
    const strip = (q: string) => {
      const { latencyMs: _latency, ...rest } = parseNaturalLanguageQuery(q);
      return rest;
    };
    expect(strip(queries[0] as string)).toEqual(strip(queries[0] as string));
  });

  it('MockIntelligenceProvider.parseNaturalLanguageSearch uses the pre-parser', async () => {
    const provider = new MockIntelligenceProvider();
    const out = await provider.parseNaturalLanguageSearch({
      requestId: 'r1',
      query: 'Kazhakootam aduthu 40 lakh thaazhe 5 cent plot undo?',
      localities: [],
      categoryCatalog: [],
      allowLlmFallback: false,
    });
    expect(out.categoryKey).toBe('real_estate.land');
    expect(out.localitySlug).toBe('tvm-kazhakkoottam');
    expect(out.maxPriceInr).toBe(4_000_000);
    expect(out.parserSource).toBe('rules_only');
  });
});

const chat = (messageBody: string, listingCategoryKey = 'motors.bike') =>
  scanChatScamSignals({ messageBody, listingCategoryKey });
const types = (m: string, c?: string) => chat(m, c).detectedSignals.map((s) => s.signalType);

describe('scamPatterns — chat scam recall (en / ml / Manglish)', () => {
  const recall: ReadonlyArray<readonly [string, string]> = [
    ['Send advance payment first, I will courier the bike', 'CHAT_ADVANCE_PAYMENT'],
    ['pay token amount to book it', 'CHAT_ADVANCE_PAYMENT'],
    ['advance ayakku bro, then I hold the vandi', 'CHAT_ADVANCE_PAYMENT'],
    ['അഡ്വാൻസ് അയക്കൂ, എന്നിട്ട് വണ്ടി തരാം', 'CHAT_ADVANCE_PAYMENT'],
    ['I am in army transfer, send courier charge', 'CHAT_ADVANCE_PAYMENT'],
    ['scan this QR to receive money', 'CHAT_PAYMENT_QR'],
    ['enter your UPI PIN to receive the payment', 'CHAT_PAYMENT_QR'],
    ['ക്യുആർ സ്കാൻ ചെയ്യൂ', 'CHAT_PAYMENT_QR'],
    ['please share OTP that came on your phone', 'CHAT_OTP_REQUEST'],
    ['otp parayu sir', 'CHAT_OTP_REQUEST'],
    ['ഒടിപി പറയൂ', 'CHAT_OTP_REQUEST'],
    ['install anydesk so I can verify', 'CHAT_OTP_REQUEST'],
    ['chat here https://bit.ly/3abcd', 'CHAT_OFF_PLATFORM_LINK'],
    ['talk on wa.me/919999999999', 'CHAT_OFF_PLATFORM_LINK'],
    ['http://evil-pay.example/pay', 'CHAT_OFF_PLATFORM_LINK'],
  ];

  for (const [msg, signal] of recall) {
    it(`flags ${signal}: ${msg}`, () => {
      const result = chat(msg);
      const hit = result.detectedSignals.find((s) => s.signalType === signal);
      expect(hit).toBeDefined();
      expect(hit?.score).toBeGreaterThanOrEqual(0);
      expect(hit?.score).toBeLessThanOrEqual(100);
      expect(result.aggregateRiskScore).toBeGreaterThanOrEqual(hit?.score ?? 0);
    });
  }

  it('keeps canonical signal order and scores compound scams HIGH', () => {
    const r = chat('Send booking advance payment first, scan QR and share OTP code on https://wa.me/91999');
    expect(r.detectedSignals.map((s) => s.signalType)).toEqual([
      'CHAT_ADVANCE_PAYMENT',
      'CHAT_PAYMENT_QR',
      'CHAT_OTP_REQUEST',
      'CHAT_OFF_PLATFORM_LINK',
    ]);
    expect(r.riskLevel).toBe('HIGH');
    expect(r.aggregateRiskScore).toBeLessThanOrEqual(100);
  });

  it('treats obfuscated text (o.t.p, g-pay, hxxps, [.]) as scam text', () => {
    expect(types('share o.t.p now')).toContain('CHAT_OTP_REQUEST');
    expect(types('visit hxxps://claim-gpay[.]top/x')).toContain('CHAT_OFF_PLATFORM_LINK');
  });
});

describe('scamPatterns — chat false-positive guards', () => {
  const benign = [
    'Is the price negotiable?',
    'Can I see the bike tomorrow at 5 pm?',
    'I will pay cash after seeing and test drive',
    'I will pay advance after seeing the bike',
    'never share your otp with anyone',
    'Here is the location https://maps.app.goo.gl/abc123',
    'Listing on https://onwaymarket.in/l/abc',
    'ബൈക്ക് നാളെ കാണാൻ വരാം',
    'Pin code 695581 postal code',
  ];
  for (const msg of benign) {
    it(`does not flag: ${msg}`, () => {
      expect(chat(msg).detectedSignals).toEqual([]);
    });
  }

  it('treats real-estate security deposit talk as safe context', () => {
    const r = chat('What is the monthly rent and refundable security deposit?', 'real_estate.apartment');
    expect(r.isFalsePositiveSafeContext).toBe(true);
    expect(r.detectedSignals).toEqual([]);
  });

  it('safe real-estate context is overridden by coercive scam markers', () => {
    const r = chat('security deposit via scan QR now', 'real_estate.apartment');
    expect(r.isFalsePositiveSafeContext).toBe(false);
    expect(r.detectedSignals.map((s) => s.signalType)).toContain('CHAT_PAYMENT_QR');
  });

  it('extractExternalLinks skips sellox + Google Maps and marks shorteners high risk', () => {
    const links = extractExternalLinks('a https://onwaymarket.in/x b https://bit.ly/z c https://example.org/q');
    expect(links.map((l) => l.host)).toEqual(['bit.ly', 'example.org']);
    expect(links[0]?.isHighRiskPhishingOrShortener).toBe(true);
    expect(links[1]?.isHighRiskPhishingOrShortener).toBe(false);
  });
});

describe('scamPatterns — prohibited content detection (en / ml / Manglish)', () => {
  const positives: ReadonlyArray<readonly [string, string]> = [
    ['Country pistol with live bullets for sale', 'WEAPONS_EXPLOSIVES'],
    ['thokku vilkkan undu', 'WEAPONS_EXPLOSIVES'],
    ['നാടൻ തോക്ക് വിൽക്കാനുണ്ട്', 'WEAPONS_EXPLOSIVES'],
    ['fresh ganja available', 'NARCOTICS_ALCOHOL_VAPES'],
    ['kanjavu kittum', 'NARCOTICS_ALCOHOL_VAPES'],
    ['കഞ്ചാവ് വിൽപ്പനയ്ക്ക്', 'NARCOTICS_ALCOHOL_VAPES'],
    ['Elephant ivory tusk', 'PROTECTED_WILDLIFE_FOREST'],
    ['ആനക്കൊമ്പ് ഒറിജിനൽ', 'PROTECTED_WILDLIFE_FOREST'],
    ['iPhone 13 iCloud locked to owner', 'STOLEN_COUNTERFEIT_IDS'],
    ['fake aadhaar card service', 'STOLEN_COUNTERFEIT_IDS'],
    ['tramadol tablets', 'PRESCRIPTION_MEDICAL'],
  ];
  for (const [text, category] of positives) {
    it(`flags ${category}: ${text}`, () => {
      const r = scanProhibitedContent(text);
      expect(r.isProhibited).toBe(true);
      expect(r.policyCategory).toBe(category);
      expect(r.score).toBeGreaterThan(0);
      expect(r.score).toBeLessThanOrEqual(100);
      expect(r.recommendedAction).not.toBe('ALLOW');
    });
  }

  const negatives = [
    'Honda Activa 6G matte grey',
    'toy gun for kids',
    'glue gun and heat gun',
    'weed cutter machine petrol',
    'sandalwood soap pack of 3',
    'ivory white cotton saree',
    'iPhone 13 unlocked, iCloud clean',
    'Teak wood sofa 3 seater',
  ];
  for (const text of negatives) {
    it(`does not flag: ${text}`, () => {
      const r = scanProhibitedContent(text);
      expect(r.isProhibited).toBe(false);
      expect(r.policyCategory).toBe('NONE');
      expect(r.recommendedAction).toBe('ALLOW');
    });
  }
});

describe('MockIntelligenceProvider — scam + prohibited wiring', () => {
  const provider = new MockIntelligenceProvider();

  it('scoreChatRisk returns scored signals and false-positive context flag', async () => {
    const scam = await provider.scoreChatRisk({
      requestId: 'c1',
      messageBody: 'advance ayakku bro, otp parayu',
      senderRole: 'SELLER',
      listingCategoryKey: 'motors.bike',
      listingPriceInr: 50_000,
      language: 'en',
    });
    expect(scam.detectedSignals.map((s) => s.signalType)).toEqual([
      'CHAT_ADVANCE_PAYMENT',
      'CHAT_OTP_REQUEST',
    ]);
    for (const s of scam.detectedSignals) {
      expect(s.score).toBeGreaterThanOrEqual(0);
      expect(s.score).toBeLessThanOrEqual(100);
    }

    const safe = await provider.scoreChatRisk({
      requestId: 'c2',
      messageBody: 'Is the price negotiable?',
      senderRole: 'BUYER',
      listingCategoryKey: 'motors.bike',
      listingPriceInr: 50_000,
      language: 'en',
    });
    expect(safe.detectedSignals).toEqual([]);
  });

  it('classifyProhibitedContent flags Manglish/Malayalam weapons and allows clean listings', async () => {
    const bad = await provider.classifyProhibitedContent({
      requestId: 'p1',
      modeKey: 'others',
      categoryKey: 'others.misc',
      title: 'നാടൻ തോക്ക്',
      description: 'thokku vilkkan',
      attributes: {},
    });
    expect(bad.isProhibited).toBe(true);
    expect(bad.policyCategory).toBe('WEAPONS_EXPLOSIVES');
    expect(bad.recommendedAction).toBe('AUTO_REJECT');

    const ok = await provider.classifyProhibitedContent({
      requestId: 'p2',
      modeKey: 'furniture',
      categoryKey: 'furniture.sofa',
      title: 'Teak sofa',
      description: 'Good condition',
      attributes: {},
    });
    expect(ok.isProhibited).toBe(false);
    expect(ok.policyCategory).toBe('NONE');
  });
});
