import type { ItemCondition, ListingType } from '@sellox/contracts';
import type {
  CategorySchemaPromptContext,
  LocalityDictionaryEntry,
  ParsedAttributeFilterValue,
  ParsedSearchFiltersOutput,
} from '../provider.js';
import {
  BRAND_MODEL_LEXICON,
  CATEGORY_LEXICON_RULES,
  CONDITION_LEXICON,
  CONVERSATIONAL_STOPWORDS,
  KERALA_LOCALITY_GAZETTEER,
  LISTING_TYPE_KEYWORDS,
  MODE_ONLY_LEXICON,
  trigramSimilarity,
} from './manglishLexicon.js';

/**
 * Deterministic `< 5 ms` Bilingual (`en`/`ml`/Manglish) NL Search Pre-Parser
 * (`01 US-05.01–05.02`, `11 §3.1–3.4`).
 *
 * Extracts Indian currency (`55k`, `6.5L`, `40 lakh`, `1.2Cr`, Manglish postpositions `thaazhe`/`mukalil`),
 * Kerala localities (exact + fuzzy trigram), area (`5 cent`, `1200 sqft`), BHK, vehicle years (`2020+`),
 * fuel, transmission, gadgets RAM/storage/battery/bill, appliance capacity/star, furniture material/seats,
 * editable `parsedChips`, and residual `semanticQuery`.
 */

export interface ParsedSearchChip {
  readonly key: string;
  readonly label: string;
  readonly value: string | number | boolean;
}

export interface NlPreParseOptions {
  readonly modeHint?: string;
  readonly localities?: readonly LocalityDictionaryEntry[];
  readonly categoryCatalog?: readonly CategorySchemaPromptContext[];
  /**
   * When `true`, defaults `listingType` to `'SALE'` whenever a concrete non-rent, non-giveaway
   * item/property query has no explicit listingType token (`11 §3.4`).
   * When `false` (default for `ParsedSearchFiltersOutput`), leaves `listingType` as `null`
   * unless explicitly requested or implied by rental cues, while always populating `effectiveListingType`.
   */
  readonly defaultListingTypeToSale?: boolean;
  /**
   * When `true`, includes legacy shorthand alias `bhk` alongside canonical `bedrooms` when
   * `categoryCatalog` is empty.
   */
  readonly includeBhkAlias?: boolean;
}

export interface NlPreParseResult extends Omit<ParsedSearchFiltersOutput, 'parserSource' | 'tokensUsed'> {
  readonly effectiveListingType: ListingType;
  readonly parsedChips: readonly ParsedSearchChip[];
}

const CURRENCY_UNIT_PATTERN =
  '(?:k|thousand|ആയിരം|aayiram|l|lac|lacs|lakh|lakhs|ലക്ഷം|ലക്ഷത്തിന്|laksham|cr|crore|crores|കോടി|kodi)';

const AMOUNT_TOKEN_PATTERN = `(?:₹|rs\\.?\\s*)?(\\d+(?:,\\d+)*(?:\\.\\d+)?)\\s*(${CURRENCY_UNIT_PATTERN})?`;

export function parseIndianCurrencyAmount(
  rawNumber: string,
  rawUnit?: string,
): number | null {
  const cleaned = rawNumber.replace(/,/g, '').trim();
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return null;
  }

  const unit = (rawUnit ?? '').trim().toLowerCase();
  let multiplier = 1;
  if (unit === 'k' || unit === 'thousand' || unit === 'aayiram' || unit === 'ആയിരം') {
    multiplier = 1_000;
  } else if (
    unit === 'l' ||
    unit === 'lac' ||
    unit === 'lacs' ||
    unit === 'lakh' ||
    unit === 'lakhs' ||
    unit === 'laksham' ||
    unit.startsWith('ലക്ഷ')
  ) {
    multiplier = 100_000;
  } else if (
    unit === 'cr' ||
    unit === 'crore' ||
    unit === 'crores' ||
    unit === 'kodi' ||
    unit === 'കോടി'
  ) {
    multiplier = 10_000_000;
  }

  return Math.round(num * multiplier);
}

interface MatchedLocalityResult {
  readonly locality: LocalityDictionaryEntry;
  readonly matchedPhrase: string;
}

function escapeRegex(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeTerm(haystackLower: string, termLower: string): boolean {
  const hasMalayalam = /[\u0D00-\u0D7F]/.test(termLower);
  if (hasMalayalam) {
    return haystackLower.includes(termLower);
  }
  const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(termLower)}(?=$|[^a-z0-9])`, 'i');
  return re.test(haystackLower);
}

function matchLocalityFromGazetteer(
  normalizedLower: string,
  callerLocalities?: readonly LocalityDictionaryEntry[],
): MatchedLocalityResult | null {
  const pool: readonly LocalityDictionaryEntry[] =
    callerLocalities && callerLocalities.length > 0
      ? [...callerLocalities, ...KERALA_LOCALITY_GAZETTEER]
      : KERALA_LOCALITY_GAZETTEER;

  // Pass 1: Exact phrase/alias match (longest candidate wins so "Technopark TP2" beats "Technopark" and "Kakkanad Infopark" beats "Kakkanad")
  let bestExact: { locality: LocalityDictionaryEntry; phrase: string; len: number } | null = null;

  for (const loc of pool) {
    const candidates = [
      loc.nameEn,
      loc.nameMl,
      loc.slug.replace(/^(?:tvm|ekm)-/, '').replace(/-/g, ' '),
      ...loc.aliases,
    ];
    for (const rawCand of candidates) {
      const cand = rawCand.trim().toLowerCase();
      if (cand.length < 2) {
        continue;
      }
      if (containsWholeTerm(normalizedLower, cand)) {
        if (bestExact === null || cand.length > bestExact.len) {
          bestExact = { locality: loc, phrase: cand, len: cand.length };
        }
      }
    }
  }

  if (bestExact !== null) {
    return { locality: bestExact.locality, matchedPhrase: bestExact.phrase };
  }

  // Pass 2: Trigram fuzzy match (>= 0.68 Dice similarity on >= 5-char Latin tokens for typos like "kazhakootam", "kulathur")
  const words = normalizedLower
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 5 && !/^\d+$/.test(w));

  let bestFuzzy: { locality: LocalityDictionaryEntry; word: string; sim: number } | null = null;
  for (const word of words) {
    for (const loc of pool) {
      const latinTargets = [loc.nameEn, ...loc.aliases].filter((t) => /^[a-z\s]+$/i.test(t));
      for (const target of latinTargets) {
        if (target.includes(' ')) {
          continue;
        }
        const sim = trigramSimilarity(word, target);
        if (sim >= 0.68 && (bestFuzzy === null || sim > bestFuzzy.sim)) {
          bestFuzzy = { locality: loc, word, sim };
        }
      }
    }
  }

  if (bestFuzzy !== null) {
    return { locality: bestFuzzy.locality, matchedPhrase: bestFuzzy.word };
  }

  return null;
}

/**
 * Deterministically parses a bilingual (`en` / `ml` / Manglish) search query in `< 5 ms`.
 */
export function parseNaturalLanguageQuery(
  rawInputQuery: string,
  options?: NlPreParseOptions,
): NlPreParseResult {
  const startNs = process.hrtime.bigint();
  const normalizedRaw = rawInputQuery.normalize('NFKC').trim();
  const lower = normalizedRaw.toLowerCase();

  const explanations: string[] = [];
  const chips: ParsedSearchChip[] = [];
  const attributes: Record<string, ParsedAttributeFilterValue> = {};
  const consumedTerms: string[] = [];

  // Working copy for price extraction with non-price numeric spans masked out
  let priceScanText = lower;
  const maskForPrice = (pattern: RegExp): void => {
    priceScanText = priceScanText.replace(pattern, ' __MASK__ ');
  };

  // 1. Locality & explicit radius ("within 3 km")
  const explicitRadiusMatch = lower.match(/\bwithin\s+(\d+(?:\.\d+)?)\s*km\b/i);
  let explicitRadiusKm: number | null = null;
  if (explicitRadiusMatch?.[1]) {
    explicitRadiusKm = Number(explicitRadiusMatch[1]);
    consumedTerms.push(explicitRadiusMatch[0]);
    maskForPrice(/\bwithin\s+\d+(?:\.\d+)?\s*km\b/gi);
  }

  const localityHit = matchLocalityFromGazetteer(lower, options?.localities);
  if (localityHit) {
    explanations.push(`Matched locality: ${localityHit.locality.nameEn}`);
    chips.push({
      key: 'locality',
      label: localityHit.locality.nameEn,
      value: localityHit.locality.slug,
    });
    consumedTerms.push(localityHit.matchedPhrase);
    // Mask tokens like TP1/TP2/TP3 so digits don't interfere
    priceScanText = priceScanText.replace(
      new RegExp(escapeRegex(localityHit.matchedPhrase), 'gi'),
      ' __LOC__ ',
    );
  }

  const radiusKm =
    explicitRadiusKm ??
    (localityHit
      ? Number((localityHit.locality.defaultRadiusM / 1_000).toFixed(1))
      : null);

  if (explicitRadiusKm !== null) {
    chips.push({ key: 'radiusKm', label: `Within ${explicitRadiusKm} km`, value: explicitRadiusKm });
  }

  // 2. Extract non-currency numeric & domain attributes FIRST (masking them from price parsing)

  // 2a. BHK (`2bhk`, `3 bhk`)
  const bhkMatch = lower.match(/\b([1-8])\s*bhk\b/i);
  if (bhkMatch?.[1]) {
    const bedrooms = Number(bhkMatch[1]);
    attributes['bedrooms'] = bedrooms;
    if (options?.includeBhkAlias) {
      attributes['bhk'] = bedrooms;
    }
    chips.push({ key: 'bedrooms', label: `${bedrooms} BHK`, value: bedrooms });
    consumedTerms.push(bhkMatch[0]);
    maskForPrice(/\b[1-8]\s*bhk\b/gi);
  }

  // 2b. Area (`5 cent`, `10 സെന്റ്`, `1200 sqft`, `2 acre`)
  const areaMatch = lower.match(
  // eslint-disable-next-line no-misleading-character-class
    /(\d+(?:\.\d+)?)\s*(cents?|cent|സെന്റ്|acres?|acre|ഏക്കർ|sq\.?\s*ft|sqft|ചതുരശ്ര\s*അടി|sqm)(?=$|\s|[^a-z\u0D00-\u0D7F])/i,
  );
  if (areaMatch?.[1] && areaMatch[2]) {
    const val = Number(areaMatch[1]);
    const rawUnit = areaMatch[2].toLowerCase();
    let canonicalUnit: 'cents' | 'acres' | 'sqft' | 'sqm' = 'sqft';
    if (rawUnit.startsWith('cent') || rawUnit === 'സെന്റ്') {
      canonicalUnit = 'cents';
    } else if (rawUnit.startsWith('acre') || rawUnit === 'ഏക്കർ') {
      canonicalUnit = 'acres';
    } else if (rawUnit === 'sqm') {
      canonicalUnit = 'sqm';
    }

    attributes['area_value'] = val;
    attributes['area_unit'] = canonicalUnit;
    chips.push({ key: 'area', label: `${val} ${canonicalUnit}`, value: `${val} ${canonicalUnit}` });
    consumedTerms.push(areaMatch[0]);
    maskForPrice(
      /\d+(?:\.\d+)?\s*(?:cents?|cent|സെന്റ്|acres?|acre|ഏക്കർ|sq\.?\s*ft|sqft|ചതുരശ്ര\s*അടി|sqm)/gi,
    );
  }

  // 2c. Odometer / Mileage (`30000 km thazhe`, `under 25k km`)
  const kmAfterBound = lower.match(
    /\b(?:under|below|less\s+than|max)\s+(\d+(?:,\d+)*(?:\.\d+)?)\s*(k)?\s*kms?\b/i,
  );
  const kmBeforePostposition = lower.match(
    /\b(\d+(?:,\d+)*(?:\.\d+)?)\s*(k)?\s*kms?\s*(?:thaazhe|thazhe|kura|kuravu|താഴെ|max)?\b/i,
  );
  if (kmAfterBound?.[1]) {
    const maxKm = Math.round(
      Number(kmAfterBound[1].replace(/,/g, '')) * (kmAfterBound[2] ? 1_000 : 1),
    );
    attributes['km_driven'] = { max: maxKm };
    chips.push({ key: 'km_driven', label: `<= ${maxKm} km`, value: maxKm });
    consumedTerms.push(kmAfterBound[0]);
    maskForPrice(/\b(?:under|below|less\s+than|max)\s+\d+(?:,\d+)*(?:\.\d+)?\s*k?\s*kms?\b/gi);
  } else if (kmBeforePostposition?.[1]) {
    const maxKm = Math.round(
      Number(kmBeforePostposition[1].replace(/,/g, '')) *
        (kmBeforePostposition[2] ? 1_000 : 1),
    );
    attributes['km_driven'] = { max: maxKm };
    chips.push({ key: 'km_driven', label: `<= ${maxKm} km`, value: maxKm });
    consumedTerms.push(kmBeforePostposition[0]);
    maskForPrice(
      /\b\d+(?:,\d+)*(?:\.\d+)?\s*k?\s*kms?\s*(?:thaazhe|thazhe|kura|kuravu|താഴെ|max)?\b/gi,
    );
  }

  // 2d. Vehicle year (`2020+`, `2019 or newer`, `2021 model`)
  const yearMinMatch = lower.match(
    /\b(19[9]\d|20[0-2]\d)\s*(?:\+|(?:or\s+newer|onwards|and\s+above)\b)/i,
  );
  if (yearMinMatch?.[1]) {
    const minYear = Number(yearMinMatch[1]);
    attributes['year'] = { min: minYear };
    chips.push({ key: 'year', label: `${minYear}+`, value: minYear });
    consumedTerms.push(yearMinMatch[0]);
    maskForPrice(/\b(?:199\d|20[0-2]\d)\s*(?:\+|or\s+newer|onwards|and\s+above)/gi);
  } else {
    const exactYearMatch = lower.match(/\b(20[0-2]\d)\s*(?:model)?\b/i);
    if (
      exactYearMatch?.[1] &&
      !/\b20[0-2]\d\s*(?:രൂപ|rs|inr|thaazhe|thazhe|താഴെ|max)\b/i.test(lower)
    ) {
      // Only treat bare 2000..2029 as vehicle year when motors cues exist
      if (/\b(activa|scooter|bike|car|swift|innova|baleno|enfield|bullet|pulsar|duke|model|vandi)\b/i.test(lower)) {
        const yr = Number(exactYearMatch[1]);
        attributes['year'] = yr;
        chips.push({ key: 'year', label: `${yr}`, value: yr });
        consumedTerms.push(exactYearMatch[0]);
        maskForPrice(/\b20[0-2]\d(?:\s*model)?\b/gi);
      }
    }
  }

  // 2e. Gadgets RAM, Storage & Battery Health (`16gb ram`, `512gb`, `battery 85+`)
  const ramMatch = lower.match(/\b(\d{1,3})\s*gb\s*ram\b/i);
  if (ramMatch?.[1]) {
    const ramGb = Number(ramMatch[1]);
    attributes['ram_gb'] = ramGb;
    chips.push({ key: 'ram_gb', label: `${ramGb}GB RAM`, value: ramGb });
    consumedTerms.push(ramMatch[0]);
    maskForPrice(/\b\d{1,3}\s*gb\s*ram\b/gi);
  }

  const textWithoutRam = lower.replace(/\b\d{1,3}\s*gb\s*ram\b/gi, ' ');
  const storageMatch = textWithoutRam.match(/\b(\d{2,4})\s*(gb|tb)\b/i);
  if (storageMatch?.[1] && storageMatch[2]) {
    const rawVal = Number(storageMatch[1]);
    const storageGb = storageMatch[2].toLowerCase() === 'tb' ? rawVal * 1_024 : rawVal;
    attributes['storage_gb'] = storageGb;
    chips.push({ key: 'storage_gb', label: `${storageGb}GB`, value: storageGb });
    consumedTerms.push(storageMatch[0]);
    maskForPrice(/\b\d{2,4}\s*(?:gb|tb)\b/gi);
  }

  const batteryMatch = lower.match(/\bbattery(?:\s*health)?\s*(\d{2,3})\s*%?\s*\+?/i);
  if (batteryMatch?.[1]) {
    const minBat = Number(batteryMatch[1]);
    if (minBat >= 50 && minBat <= 100) {
      attributes['battery_health_pct'] = { min: minBat };
      chips.push({ key: 'battery_health_pct', label: `Battery ${minBat}%+`, value: minBat });
      consumedTerms.push(batteryMatch[0]);
      maskForPrice(/\bbattery(?:\s*health)?\s*\d{2,3}\s*%?\s*\+?/gi);
    }
  }

  // 2f. Appliances capacity (`7kg`, `1.5 ton`, `260L`, `55 inch`) & energy star (`5 star`)
  const capacityMatch = lower.match(
    /\b(\d+(?:\.\d+)?)\s*(kg|ton|tons|litres?|liter|inch|inches)\b/i,
  );
  if (capacityMatch?.[1] && capacityMatch[2]) {
    const capVal = Number(capacityMatch[1]);
    const rawCapUnit = capacityMatch[2].toLowerCase();
    const capUnit =
      rawCapUnit.startsWith('ton')
        ? 'ton'
        : rawCapUnit.startsWith('lit')
          ? 'litres'
          : rawCapUnit.startsWith('inch')
            ? 'inch'
            : 'kg';
    attributes['capacity_value'] = capVal;
    attributes['capacity_unit'] = capUnit;
    chips.push({ key: 'capacity', label: `${capVal} ${capUnit}`, value: `${capVal} ${capUnit}` });
    consumedTerms.push(capacityMatch[0]);
    maskForPrice(/\b\d+(?:\.\d+)?\s*(?:kg|tons?|litres?|liter|inch|inches)\b/gi);
  }

  const starMatch = lower.match(/\b([1-5])\s*[-\s]?star\b/i);
  if (starMatch?.[1]) {
    const stars = Number(starMatch[1]);
    attributes['energy_star'] = { min: stars };
    chips.push({ key: 'energy_star', label: `${stars} Star`, value: stars });
    consumedTerms.push(starMatch[0]);
    maskForPrice(/\b[1-5]\s*[-\s]?star\b/gi);
  }

  // 2g. Furniture seating capacity (`3 seat`, `3 seater`, `3 സീറ്റ്`) & material (`wood`/`തടി`/`teak`)
  const seatsMatch = lower.match(/(\d)\s*(?:[-\s]?seater|[-\s]?seat|സീറ്റ്|സീറ്റർ)/i);
  if (seatsMatch?.[1]) {
    const seats = Number(seatsMatch[1]);
    attributes['seating_capacity'] = seats;
    chips.push({ key: 'seating_capacity', label: `${seats} Seater`, value: seats });
    consumedTerms.push(seatsMatch[0]);
    maskForPrice(/\d\s*(?:[-\s]?seater|[-\s]?seat|സീറ്റ്|സീറ്റർ)/gi);
  }

  // 2h. Engine CC (`Classic 350` -> masked so 350 is not parsed as ₹350)
  maskForPrice(/\b(?:classic|hunter|meteor|duke|pulsar)\s*\d{3}\b/gi);
  maskForPrice(/\biphone\s*\d{1,2}\b/gi);
  maskForPrice(/\bm[1-4]\b/gi);

  // 3. Mode & Concrete Category Resolution (`manglishLexicon.ts`)
  let modeKey = options?.modeHint && options.modeHint !== 'all' ? options.modeHint : 'all';
  let categoryKey: string | null = null;
  const preservedPhrases = new Set<string>();

  for (const rule of CATEGORY_LEXICON_RULES) {
    const hitTerm = rule.terms.find((t) => containsWholeTerm(lower, t));
    if (hitTerm !== undefined) {
      modeKey = rule.modeKey;
      categoryKey = rule.categoryKey;
      if (rule.preserveInSemanticQuery) {
        for (const p of rule.preserveInSemanticQuery) {
          if (containsWholeTerm(lower, p)) {
            preservedPhrases.add(p);
          }
        }
      }
      if (!preservedPhrases.has(hitTerm)) {
        consumedTerms.push(hitTerm);
      }
      break;
    }
  }

  // Fallback inference: area in `cents`/`acres` without house/villa/apartment -> `real_estate.land`
  if (
    categoryKey === null &&
    (attributes['area_unit'] === 'cents' || attributes['area_unit'] === 'acres')
  ) {
    modeKey = 'real_estate';
    categoryKey = 'real_estate.land';
  } else if (categoryKey === null && attributes['bedrooms'] !== undefined) {
    modeKey = 'real_estate';
    categoryKey = 'real_estate.apartment';
  } else if (categoryKey === null) {
    for (const modeRule of MODE_ONLY_LEXICON) {
      const hit = modeRule.terms.find((t) => containsWholeTerm(lower, t));
      if (hit !== undefined) {
        modeKey = modeRule.modeKey;
        consumedTerms.push(hit);
        break;
      }
    }
  }

  if (categoryKey !== null) {
    explanations.push(`Matched category: ${categoryKey}`);
    chips.push({ key: 'categoryKey', label: categoryKey, value: categoryKey });
  }

  // 4. Brand, Model, Processor, Fuel, Transmission, Real Estate & Furniture enum attributes
  for (const bm of BRAND_MODEL_LEXICON) {
    if (modeKey !== 'all' && !bm.modeKeys.includes(modeKey)) {
      continue;
    }
    const matchedPattern = bm.patterns.find((re) => re.test(lower));
    if (matchedPattern) {
      attributes['brand'] = bm.brand;
      chips.push({ key: 'brand', label: bm.brand, value: bm.brand });
      if (bm.model !== undefined) {
        attributes['model'] = bm.model;
        chips.push({ key: 'model', label: bm.model, value: bm.model });
      }
      if (bm.engineCc !== undefined) {
        attributes['engine_cc'] = bm.engineCc;
      }
      const m = lower.match(matchedPattern);
      if (m?.[0]) {
        consumedTerms.push(m[0]);
      }
      break;
    }
  }

  // Apple M1/M2/M3/M4 processor chip
  if (categoryKey === 'gadgets.laptop') {
    const procMatch = lower.match(/\b(m[1-4](?:\s*(?:pro|max))?)\b/i);
    if (procMatch?.[1]) {
      const proc = procMatch[1].toUpperCase();
      attributes['processor'] = proc;
      chips.push({ key: 'processor', label: proc, value: proc });
      consumedTerms.push(procMatch[0]);
    }
  }

  if (/\bwith\s+bill|bill\s+available\b/i.test(lower)) {
    attributes['bill_available'] = true;
    chips.push({ key: 'bill_available', label: 'With Bill', value: true });
    consumedTerms.push('with bill', 'bill available');
  }
  if (/\bwith\s+box|box\s+available\b/i.test(lower)) {
    attributes['box_available'] = true;
    chips.push({ key: 'box_available', label: 'With Box', value: true });
    consumedTerms.push('with box', 'box available');
  }

  // Motors attributes: transmission, fuel, owners, registration_state
  if (modeKey === 'motors' || modeKey === 'all') {
    if (/\b(automatic|auto\s+gear|amt|cvt|dsg)\b|ഓട്ടോമാറ്റിക്/i.test(lower)) {
      attributes['transmission'] = 'automatic';
      chips.push({ key: 'transmission', label: 'Automatic', value: 'automatic' });
      consumedTerms.push('automatic', 'ഓട്ടോമാറ്റിക്');
    } else if (/\bmanual(?:\s+gear)?\b|മാനുവൽ/i.test(lower)) {
      attributes['transmission'] = 'manual';
      chips.push({ key: 'transmission', label: 'Manual', value: 'manual' });
      consumedTerms.push('manual', 'മാനുവൽ');
    }

    if (/\bdiesel\b|ഡീസൽ/i.test(lower)) {
      attributes['fuel'] = 'diesel';
      chips.push({ key: 'fuel', label: 'Diesel', value: 'diesel' });
      consumedTerms.push('diesel', 'ഡീസൽ');
    } else if (/\bpetrol\b|പെട്രോൾ/i.test(lower)) {
      attributes['fuel'] = 'petrol';
      chips.push({ key: 'fuel', label: 'Petrol', value: 'petrol' });
      consumedTerms.push('petrol', 'പെട്രോൾ');
    } else if (/\b(electric|ev)\b|ഇലക്ട്രിക്/i.test(lower)) {
      attributes['fuel'] = 'electric';
      chips.push({ key: 'fuel', label: 'Electric', value: 'electric' });
      consumedTerms.push('electric', 'ev');
    } else if (/\bcng\b/i.test(lower)) {
      attributes['fuel'] = 'cng';
      consumedTerms.push('cng');
    } else if (/\bhybrid\b/i.test(lower)) {
      attributes['fuel'] = 'hybrid';
      consumedTerms.push('hybrid');
    }

    if (/\b(single\s+owner|first\s+owner|1st\s+owner)\b|സിംഗിൾ\s*ഓണർ/i.test(lower)) {
      attributes['owners'] = { max: 1 };
      chips.push({ key: 'owners', label: 'Single Owner', value: 1 });
      consumedTerms.push('single owner', 'first owner', '1st owner');
    }

    const regMatch = lower.match(/\b(kl)(?:[-\s]?\d{1,2})?\s*(?:registration|registered|reg)\b/i);
    if (regMatch?.[1]) {
      attributes['registration_state'] = regMatch[1].toUpperCase();
      chips.push({ key: 'registration_state', label: 'KL Reg', value: 'KL' });
      consumedTerms.push(regMatch[0]);
    }
  }

  // Real Estate attributes: furnishing, tenant_preference, parking_slots, water_source, road_access
  if (modeKey === 'real_estate') {
    if (/\bsemi[-\s]?furnished\b/i.test(lower)) {
      attributes['furnishing'] = 'semi';
      chips.push({ key: 'furnishing', label: 'Semi-Furnished', value: 'semi' });
      consumedTerms.push('semi furnished', 'semi-furnished');
    } else if (/\bunfurnished\b/i.test(lower)) {
      attributes['furnishing'] = 'unfurnished';
      chips.push({ key: 'furnishing', label: 'Unfurnished', value: 'unfurnished' });
      consumedTerms.push('unfurnished');
    } else if (/\b(?:fully\s+)?furnished\b/i.test(lower)) {
      attributes['furnishing'] = 'full';
      chips.push({ key: 'furnishing', label: 'Furnished', value: 'full' });
      consumedTerms.push('fully furnished', 'furnished');
    }

    if (/\b(family\s+only|family|families)\b|കുടുംബത്തിന്/i.test(lower)) {
      attributes['tenant_preference'] = 'family';
      chips.push({ key: 'tenant_preference', label: 'Family', value: 'family' });
      consumedTerms.push('family only', 'family');
    } else if (/\b(bachelors?|working\s+men|working\s+women)\b/i.test(lower)) {
      attributes['tenant_preference'] = 'bachelors';
      chips.push({ key: 'tenant_preference', label: 'Bachelors', value: 'bachelors' });
      consumedTerms.push('bachelors', 'bachelor');
    }

    if (/\b(car\s+parking|covered\s+parking|parking)\b|പാർക്കിംഗ്/i.test(lower)) {
      attributes['parking_slots'] = { min: 1 };
      chips.push({ key: 'parking_slots', label: 'Parking', value: 1 });
      consumedTerms.push('car parking', 'parking');
    }

    if (/\bwell\s+water|open\s+well\b|കിണർ/i.test(lower)) {
      attributes['water_source'] = 'well';
      chips.push({ key: 'water_source', label: 'Well Water', value: 'well' });
      consumedTerms.push('well water', 'open well');
    } else if (/\bborewell\b/i.test(lower)) {
      attributes['water_source'] = 'borewell';
      consumedTerms.push('borewell');
    }

    if (/\b(road\s+access|tar\s+road|road\s+frontage)\b|റോഡ്\s*സൗകര്യമുള്ളത്|റോഡ്\s*സൗകര്യം/i.test(lower)) {
      attributes['road_access'] = true;
      chips.push({ key: 'road_access', label: 'Road Access', value: true });
      consumedTerms.push('road access', 'tar road', 'റോഡ് സൗകര്യമുള്ളത്', 'റോഡ് സൗകര്യം');
    }
  }

  // Furniture material (`teak`, `wood`, `തടി`)
  if (modeKey === 'furniture') {
    if (/\b(teak|rosewood|mahogany|wooden|wood)\b|തടി|തേക്ക്/i.test(lower)) {
      attributes['material'] = 'wood';
      chips.push({ key: 'material', label: 'Wood', value: 'wood' });
      consumedTerms.push('wooden', 'wood', 'തടി');
    } else if (/\bmetal|steel|iron\b/i.test(lower)) {
      attributes['material'] = 'metal';
      consumedTerms.push('metal', 'steel');
    }
  }

  // 5. ListingType detection (`GIVEAWAY`, `RENT`, `SALE`)
  let listingType: ListingType | null = null;
  const hitGiveaway = LISTING_TYPE_KEYWORDS.GIVEAWAY.find((t) => containsWholeTerm(lower, t));
  const hitRent = LISTING_TYPE_KEYWORDS.RENT.find((t) => containsWholeTerm(lower, t));
  const hitSale = LISTING_TYPE_KEYWORDS.SALE.find((t) => containsWholeTerm(lower, t));

  if (hitGiveaway !== undefined) {
    listingType = 'GIVEAWAY';
    consumedTerms.push(hitGiveaway, 'free', 'giveaway');
  } else if (
    hitRent !== undefined ||
    categoryKey === 'real_estate.pg_hostel' ||
    attributes['tenant_preference'] !== undefined
  ) {
    listingType = 'RENT';
    if (modeKey === 'all') {
      modeKey = 'real_estate';
    }
    if (hitRent !== undefined) {
      consumedTerms.push(hitRent);
    }
  } else if (hitSale !== undefined) {
    listingType = 'SALE';
    consumedTerms.push(hitSale);
  } else if (options?.defaultListingTypeToSale) {
    listingType = 'SALE';
  }

  const effectiveListingType: ListingType = listingType ?? 'SALE';
  if (listingType !== null) {
    chips.push({ key: 'listingType', label: listingType, value: listingType });
  }

  // 6. Indian Currency & Price Range Extraction (over masked `priceScanText`)
  let minPriceInr: number | null = null;
  let maxPriceInr: number | null = null;

  if (listingType === 'GIVEAWAY') {
    maxPriceInr = 0;
  } else {
    // 6a. Range: `between X and Y` / `15k-22k` / `3L to 5L`
    const rangeRegex = new RegExp(
      `(?:\\b(?:between|from)\\s*)?${AMOUNT_TOKEN_PATTERN}\\s*(?:and|to|-)\\s*${AMOUNT_TOKEN_PATTERN}(?:\\s*range)?`,
      'i',
    );
    const rangeMatch = priceScanText.match(rangeRegex);

    if (rangeMatch?.[1] && rangeMatch[3]) {
      const leftUnit = rangeMatch[2] ?? rangeMatch[4];
      const rightUnit = rangeMatch[4] ?? rangeMatch[2];
      minPriceInr = parseIndianCurrencyAmount(rangeMatch[1], leftUnit);
      maxPriceInr = parseIndianCurrencyAmount(rangeMatch[3], rightUnit);
      consumedTerms.push(rangeMatch[0]);
    } else {
      // 6b. Prefix ceiling (`under 55k`, `below 6.5L`, `under 1.2 Cr`)
      const prefixCeilingRe = new RegExp(
        `\\b(?:under|below|less\\s+than|max|upto|up\\s+to|within)\\s*${AMOUNT_TOKEN_PATTERN}`,
        'i',
      );
      // 6c. Postfix Manglish / Malayalam ceiling (`40 lakh thaazhe`, `15k-il thazhe`, `5 ലക്ഷത്തിന് താഴെ`, `12000 max`, `20000 രൂപയിൽ താഴെ`, `15000-ന് താഴെ`)
      const postfixCeilingRe = new RegExp(
        `${AMOUNT_TOKEN_PATTERN}(?:[-\\s]*(?:il|ന്|നു|ൽ))?(?:\\s*രൂപ(?:യിൽ|യ്ക്ക്)?)?\\s*(?:thaazhe|thazhe|kura|kuravu|max|maximum|താഴെ|കുറവ്)`,
        'i',
      );

      const preCeil = priceScanText.match(prefixCeilingRe);
      const postCeil = priceScanText.match(postfixCeilingRe);
      if (preCeil?.[1]) {
        maxPriceInr = parseIndianCurrencyAmount(preCeil[1], preCeil[2]);
        consumedTerms.push(preCeil[0]);
      } else if (postCeil?.[1]) {
        maxPriceInr = parseIndianCurrencyAmount(postCeil[1], postCeil[2]);
        consumedTerms.push(postCeil[0]);
      }

      // 6d. Prefix floor (`above 50L`, `over 10k`, `min 20k`)
      const prefixFloorRe = new RegExp(
        `\\b(?:above|over|more\\s+than|min|minimum|starting(?:\\s+from)?|from)\\s*${AMOUNT_TOKEN_PATTERN}`,
        'i',
      );
      // 6e. Postfix Manglish / Malayalam floor (`80 ലക്ഷത്തിന് മുകളിൽ`, `50k mukalil`)
      const postfixFloorRe = new RegExp(
        `${AMOUNT_TOKEN_PATTERN}(?:[-\\s]*(?:il|ന്|നു|ൽ))?(?:\\s*രൂപ(?:യിൽ|യ്ക്ക്)?)?\\s*(?:mukalil|mugalil|kooduthal|മുകളിൽ|കൂടുതൽ)`,
        'i',
      );

      const preFloor = priceScanText.match(prefixFloorRe);
      const postFloor = priceScanText.match(postfixFloorRe);
      if (preFloor?.[1]) {
        minPriceInr = parseIndianCurrencyAmount(preFloor[1], preFloor[2]);
        consumedTerms.push(preFloor[0]);
      } else if (postFloor?.[1]) {
        minPriceInr = parseIndianCurrencyAmount(postFloor[1], postFloor[2]);
        consumedTerms.push(postFloor[0]);
      }

      // 6f. Approximate budget (`around 50k`, `~50k`) -> ±20%
      if (minPriceInr === null && maxPriceInr === null) {
        const aroundRe = new RegExp(`(?:\\baround\\s+|~\\s*)${AMOUNT_TOKEN_PATTERN}`, 'i');
        const aroundMatch = priceScanText.match(aroundRe);
        if (aroundMatch?.[1]) {
          const mid = parseIndianCurrencyAmount(aroundMatch[1], aroundMatch[2]);
          if (mid !== null && mid > 0) {
            minPriceInr = Math.round(mid * 0.8);
            maxPriceInr = Math.round(mid * 1.2);
            consumedTerms.push(aroundMatch[0]);
          }
        }
      }

      // 6g. Trailing standalone price budget (`... 1.4L`, `... 18000 rent`)
      if (minPriceInr === null && maxPriceInr === null) {
        const explicitUnitPriceRe = new RegExp(
          `(?:^|\\s)(?:₹|rs\\.?\\s*)?(\\d+(?:\\.\\d+)?)\\s*(${CURRENCY_UNIT_PATTERN})(?=$|\\s)`,
          'i',
        );
        const rentPriceRe = /\b(\d{4,6})\s*(?:rent|vadaka|vadakaku|വാടക)\b/i;
        const unitHit = priceScanText.match(explicitUnitPriceRe);
        const rentHit = priceScanText.match(rentPriceRe);
        if (unitHit?.[1] && unitHit[2]) {
          maxPriceInr = parseIndianCurrencyAmount(unitHit[1], unitHit[2]);
          consumedTerms.push(unitHit[0]);
        } else if (rentHit?.[1]) {
          maxPriceInr = Number(rentHit[1]);
          consumedTerms.push(rentHit[1]);
        } else if (/\b(?:rent|rental|vadaka|vadakaku)\b|വാടക/i.test(lower)) {
          const bareRentHit = priceScanText.match(/(?:^|\s)(\d{4,6})(?=$|\s)/);
          if (bareRentHit?.[1]) {
            maxPriceInr = Number(bareRentHit[1]);
            consumedTerms.push(bareRentHit[1]);
          }
        }
      }
    }
  }

  if (maxPriceInr !== null) {
    explanations.push(`Max price: ₹${maxPriceInr}`);
    chips.push({ key: 'maxPriceInr', label: `<= ₹${maxPriceInr}`, value: maxPriceInr });
  }
  if (minPriceInr !== null) {
    explanations.push(`Min price: ₹${minPriceInr}`);
    chips.push({ key: 'minPriceInr', label: `>= ₹${minPriceInr}`, value: minPriceInr });
  }

  // 7. ItemCondition extraction (always `null` for `real_estate.*` per `AGENTS.md §4`)
  let condition: ItemCondition[] | null = null;
  if (modeKey !== 'real_estate') {
    for (const condRule of CONDITION_LEXICON) {
      const m = lower.match(condRule.regex);
      if (m?.[0]) {
        condition = [...condRule.conditions];
        consumedTerms.push(m[0]);
        chips.push({
          key: 'condition',
          label: condition.join('/'),
          value: condition.join(','),
        });
        break;
      }
    }
  }

  // 8. Filter attributes against optional `categoryCatalog` schema if caller supplied one
  if (categoryKey !== null && options?.categoryCatalog && options.categoryCatalog.length > 0) {
    const schema = options.categoryCatalog.find((c) => c.categoryKey === categoryKey);
    if (schema) {
      const allowed = new Set(schema.attributes.map((a) => a.key));
      for (const k of Object.keys(attributes)) {
        if (!allowed.has(k)) {
          delete attributes[k];
        }
      }
    }
  }

  // 9. Compute clean residual `semanticQuery` (retaining subjective/unstructured descriptors like "front load", "inverter", "quiet independent house", "sharing", "DSLR lens")
  let residual = normalizedRaw;
  const sortedConsumed = [...new Set(consumedTerms.map((t) => t.trim()).filter((t) => t.length > 0))]
    .sort((a, b) => b.length - a.length);

  for (const phrase of sortedConsumed) {
    if (preservedPhrases.has(phrase.toLowerCase())) {
      continue;
    }
    const hasMl = /[\u0D00-\u0D7F]/.test(phrase);
    if (hasMl) {
      residual = residual.replace(new RegExp(escapeRegex(phrase), 'gi'), ' ');
    } else {
      residual = residual.replace(
        new RegExp(`(?:^|\\s|[?,.!-])${escapeRegex(phrase)}(?=$|\\s|[?,.!-])`, 'gi'),
        ' ',
      );
    }
  }

  // Strip conversational stopwords & punctuation noise
  const stopSet = new Set(CONVERSATIONAL_STOPWORDS.map((s) => s.toLowerCase()));
  const residualTokens = residual
    .replace(/[?,!]+/g, ' ')
    .split(/\s+/)
    .map((tok) => tok.replace(/^[-–—]+|[-–—]+$/g, ''))
    .filter((tok) => {
      if (tok.length === 0) {
        return false;
      }
      const lowTok = tok.toLowerCase();
      if (stopSet.has(lowTok)) {
        return false;
      }
      if (/^(?:-?il|-?ന്|-?ൽ)$/i.test(lowTok)) {
        return false;
      }
      return true;
    });

  const semanticQuery = residualTokens.join(' ').trim();

  const structuredSignalCount =
    (categoryKey !== null ? 1 : 0) +
    (localityHit !== null ? 1 : 0) +
    (minPriceInr !== null || maxPriceInr !== null ? 1 : 0) +
    Object.keys(attributes).length;

  const confidence =
    structuredSignalCount >= 3
      ? 0.94
      : structuredSignalCount >= 1
        ? 0.88
        : 0.65;

  const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;

  return {
    modeKey,
    categoryKey,
    listingType,
    effectiveListingType,
    localitySlug: localityHit?.locality.slug ?? null,
    localityLat: localityHit?.locality.lat ?? null,
    localityLng: localityHit?.locality.lng ?? null,
    radiusKm,
    minPriceInr,
    maxPriceInr,
    condition,
    attributes,
    semanticQuery,
    confidence,
    explanations,
    parsedChips: Object.freeze(chips),
    latencyMs: Number(elapsedMs.toFixed(3)),
  };
}

