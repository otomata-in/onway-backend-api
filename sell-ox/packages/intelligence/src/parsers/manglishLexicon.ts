import type { ItemCondition, ListingType } from '@sellox/contracts';
import type { LocalityDictionaryEntry } from '../provider.js';

/**
 * Bilingual (`en` / `ml`) + Romanized Manglish Marketplace Lexicon & Kerala Gazetteer
 * (`00 §4.1–4.3`, `03 §9.2`, `11 §3.2`).
 *
 * Pure zero-I/O dictionary tables powering `< 5 ms` deterministic NL query parsing.
 */

/**
 * Complete 21-locality Kerala launch & expansion gazetteer (`03_DATABASE_DESIGN.md §9.2`):
 * 16 Thiruvananthapuram Phase 1 localities + 5 Kochi/Ernakulam Phase 3 localities,
 * enriched with English, Malayalam (`ml`), Manglish, and common typo aliases.
 */
export const KERALA_LOCALITY_GAZETTEER: readonly LocalityDictionaryEntry[] = Object.freeze([
  {
    id: 'loc-tvm-technopark-p2',
    slug: 'tvm-technopark-p2',
    nameEn: 'Technopark Phase 2',
    nameMl: 'ടെക്നോപാർക്ക് ഫേസ് 2',
    aliases: ['tp2', 'technopark p2', 'technopark tp2', 'infosys campus', 'ust campus'],
    district: 'Thiruvananthapuram',
    lat: 8.554,
    lng: 76.879,
    defaultRadiusM: 1_500,
  },
  {
    id: 'loc-tvm-technopark-p3',
    slug: 'tvm-technopark-p3',
    nameEn: 'Technopark Phase 3',
    nameMl: 'ടെക്നോപാർക്ക് ഫേസ് 3',
    aliases: ['tp3', 'technopark p3', 'technopark tp3', 'ganga building', 'yamuna building'],
    district: 'Thiruvananthapuram',
    lat: 8.5506,
    lng: 76.8796,
    defaultRadiusM: 1_500,
  },
  {
    id: 'loc-tvm-technopark-p1',
    slug: 'tvm-technopark-p1',
    nameEn: 'Technopark Phase 1',
    nameMl: 'ടെക്നോപാർക്ക് ഫേസ് 1',
    aliases: [
      'technopark',
      'tp1',
      'it park',
      'thejaswini',
      'ടെക്നോപാർക്ക്',
      'ടെക്നോപാർക്കിന്',
    ],
    district: 'Thiruvananthapuram',
    lat: 8.5581,
    lng: 76.8816,
    defaultRadiusM: 5_000,
  },
  {
    id: 'loc-tvm-kazhakkoottam',
    slug: 'tvm-kazhakkoottam',
    nameEn: 'Kazhakkoottam',
    nameMl: 'കഴക്കൂട്ടം',
    aliases: [
      'kazhakootam',
      'kazhakuttam',
      'kazhakoottam',
      'kazhakkuttam',
      'kzk',
      'കഴക്കൂട്ടത്ത്',
      'കഴക്കൂട്ടം',
    ],
    district: 'Thiruvananthapuram',
    lat: 8.5681,
    lng: 76.8731,
    defaultRadiusM: 3_500,
  },
  {
    id: 'loc-tvm-kulathoor',
    slug: 'tvm-kulathoor',
    nameEn: 'Kulathoor',
    nameMl: 'കുളത്തൂർ',
    aliases: ['kulathur', 'kulathooru', 'arasumoodu', 'കുളത്തൂരിൽ'],
    district: 'Thiruvananthapuram',
    lat: 8.5472,
    lng: 76.8837,
    defaultRadiusM: 2_500,
  },
  {
    id: 'loc-tvm-sreekaryam',
    slug: 'tvm-sreekaryam',
    nameEn: 'Sreekaryam',
    nameMl: 'ശ്രീകാര്യം',
    aliases: ['sreekariyam', 'srikaryam', 'cet', 'ശ്രീകാര്യത്ത്'],
    district: 'Thiruvananthapuram',
    lat: 8.5458,
    lng: 76.9114,
    defaultRadiusM: 3_000,
  },
  {
    id: 'loc-tvm-pongumoodu',
    slug: 'tvm-pongumoodu',
    nameEn: 'Pongumoodu',
    nameMl: 'പോങ്ങുംമൂട്',
    aliases: ['pongummoodu', 'pongumood', 'bapuji nagar'],
    district: 'Thiruvananthapuram',
    lat: 8.5387,
    lng: 76.9234,
    defaultRadiusM: 2_000,
  },
  {
    id: 'loc-tvm-kariavattom',
    slug: 'tvm-kariavattom',
    nameEn: 'Kariavattom',
    nameMl: 'കാര്യവട്ടം',
    aliases: ['karyavattom', 'kariyavattom', 'greenfield', 'കാര്യവട്ടത്ത്'],
    district: 'Thiruvananthapuram',
    lat: 8.5698,
    lng: 76.8883,
    defaultRadiusM: 3_000,
  },
  {
    id: 'loc-tvm-kaniyapuram',
    slug: 'tvm-kaniyapuram',
    nameEn: 'Kaniyapuram',
    nameMl: 'കണിയാപുരം',
    aliases: ['kaniapuram', 'pallipuram'],
    district: 'Thiruvananthapuram',
    lat: 8.5961,
    lng: 76.8548,
    defaultRadiusM: 3_500,
  },
  {
    id: 'loc-tvm-attingal',
    slug: 'tvm-attingal',
    nameEn: 'Attingal',
    nameMl: 'ആറ്റിങ്ങൽ',
    aliases: ['attingal town', 'mamom'],
    district: 'Thiruvananthapuram',
    lat: 8.696,
    lng: 76.8152,
    defaultRadiusM: 5_000,
  },
  {
    id: 'loc-tvm-ulloor',
    slug: 'tvm-ulloor',
    nameEn: 'Ulloor',
    nameMl: 'ഉള്ളൂർ',
    aliases: ['ullur', 'medical college', 'ഉള്ളൂരിൽ'],
    district: 'Thiruvananthapuram',
    lat: 8.5318,
    lng: 76.9255,
    defaultRadiusM: 2_500,
  },
  {
    id: 'loc-tvm-pattom',
    slug: 'tvm-pattom',
    nameEn: 'Pattom',
    nameMl: 'പട്ടം',
    aliases: ['pattam', 'pattom junction', 'kesavadasapuram', 'പട്ടത്ത്'],
    district: 'Thiruvananthapuram',
    lat: 8.521,
    lng: 76.9422,
    defaultRadiusM: 2_500,
  },
  {
    id: 'loc-tvm-kowdiar',
    slug: 'tvm-kowdiar',
    nameEn: 'Kowdiar',
    nameMl: 'കവടിയാർ',
    aliases: ['kawdiar', 'kaudiar', 'kuravankonam', 'കവടിയാറിൽ'],
    district: 'Thiruvananthapuram',
    lat: 8.5249,
    lng: 76.9609,
    defaultRadiusM: 2_500,
  },
  {
    id: 'loc-tvm-vazhuthacaud',
    slug: 'tvm-vazhuthacaud',
    nameEn: 'Vazhuthacaud',
    nameMl: 'വഴുതക്കാട്',
    aliases: ['vazhuthakkad', 'vazhuthacaud', 'thycaud'],
    district: 'Thiruvananthapuram',
    lat: 8.5008,
    lng: 76.9597,
    defaultRadiusM: 2_000,
  },
  {
    id: 'loc-tvm-kovalam',
    slug: 'tvm-kovalam',
    nameEn: 'Kovalam',
    nameMl: 'കോവളം',
    aliases: ['vizhinjam', 'lighthouse beach'],
    district: 'Thiruvananthapuram',
    lat: 8.4004,
    lng: 76.9787,
    defaultRadiusM: 4_000,
  },
  {
    id: 'loc-tvm-thampanoor',
    slug: 'tvm-thampanoor',
    nameEn: 'Thampanoor',
    nameMl: 'തമ്പാനൂർ',
    aliases: [
      'tvm central',
      'east fort',
      'tvm',
      'trivandrum',
      'thiruvananthapuram',
      'തിരുവനന്തപുരം നഗരത്തിൽ',
      'തിരുവനന്തപുരം നഗരം',
      'തിരുവനന്തപുരം',
    ],
    district: 'Thiruvananthapuram',
    lat: 8.4875,
    lng: 76.9525,
    defaultRadiusM: 10_000,
  },
  {
    id: 'loc-ekm-kakkanad-infopark',
    slug: 'ekm-kakkanad-infopark',
    nameEn: 'Kakkanad Infopark',
    nameMl: 'കാക്കനാട് ഇൻഫോപാർക്ക്',
    aliases: ['kakkanad', 'kakanad', 'infopark', 'smartcity', 'കാക്കനാട്'],
    district: 'Ernakulam',
    lat: 10.0099,
    lng: 76.3616,
    defaultRadiusM: 3_500,
  },
  {
    id: 'loc-ekm-edappally',
    slug: 'ekm-edappally',
    nameEn: 'Edappally',
    nameMl: 'ഇടപ്പള്ളി',
    aliases: ['edapally', 'lulu kochi', 'ഇടപ്പള്ളിയിൽ'],
    district: 'Ernakulam',
    lat: 10.0261,
    lng: 76.3125,
    defaultRadiusM: 3_000,
  },
  {
    id: 'loc-ekm-vyttila',
    slug: 'ekm-vyttila',
    nameEn: 'Vyttila',
    nameMl: 'വൈറ്റില',
    aliases: ['vytilla', 'mobility hub'],
    district: 'Ernakulam',
    lat: 9.9658,
    lng: 76.3183,
    defaultRadiusM: 3_000,
  },
  {
    id: 'loc-ekm-aluva',
    slug: 'ekm-aluva',
    nameEn: 'Aluva',
    nameMl: 'ആലുവ',
    aliases: ['alwaye', 'bank junction'],
    district: 'Ernakulam',
    lat: 10.1004,
    lng: 76.357,
    defaultRadiusM: 4_500,
  },
  {
    id: 'loc-ekm-mg-road',
    slug: 'ekm-mg-road',
    nameEn: 'MG Road',
    nameMl: 'എം.ജി. റോഡ്',
    aliases: ['ernakulam south', 'marine drive', 'kochi', 'ernakulam', 'കൊച്ചി', 'എറണാകുളം'],
    district: 'Ernakulam',
    lat: 9.9746,
    lng: 76.2836,
    defaultRadiusM: 2_500,
  },
]);

export interface CategoryLexiconRule {
  readonly modeKey: string;
  readonly categoryKey: string;
  /** Keywords/phrases in lowercase English, Manglish, or Malayalam script. */
  readonly terms: readonly string[];
  /** Optional words that keep semantic meaning in `semanticQuery` (e.g. `independent house`, `study table`). */
  readonly preserveInSemanticQuery?: readonly string[];
}

/**
 * Ordered concrete category lexicon (`00 §4.2`, `11 §3.2 #3`).
 * Specific compound categories appear before broader single-token fallbacks.
 */
export const CATEGORY_LEXICON_RULES: readonly CategoryLexiconRule[] = Object.freeze([
  // real_estate
  {
    modeKey: 'real_estate',
    categoryKey: 'real_estate.pg_hostel',
    terms: ['paying guest', 'pg hostel', 'hostel', 'ladies hostel', 'gents hostel', 'ഹോസ്റ്റൽ'],
  },
  {
    modeKey: 'real_estate',
    categoryKey: 'real_estate.commercial_space',
    terms: ['commercial space', 'office space', 'shop room', 'godown', 'കടമുറി'],
  },
  {
    modeKey: 'real_estate',
    categoryKey: 'real_estate.villa',
    terms: ['villa', 'villas', 'വില്ല'],
  },
  {
    modeKey: 'real_estate',
    categoryKey: 'real_estate.apartment',
    terms: ['apartment', 'apartments', 'flat', 'flats', 'apts', 'ഫ്ലാറ്റ്', 'അപ്പാർട്ട്മെന്റ്'],
  },
  {
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    terms: [
      'house plot',
      'residential plot',
      'plot',
      'plots',
      'land',
      'sthalam',
      'bhoomi',
      'parambu',
      'പുരയിടം',
      'ഭൂമി',
      'സ്ഥലം',
      'പ്ലോട്ട്',
    ],
  },
  {
    modeKey: 'real_estate',
    categoryKey: 'real_estate.house',
    terms: ['independent house', 'house', 'veedu', 'veed', 'വീട്'],
    preserveInSemanticQuery: ['independent house'],
  },

  // motors
  {
    modeKey: 'motors',
    categoryKey: 'motors.scooter',
    terms: [
      'activa',
      'scooter',
      'scooty',
      'jupiter',
      'ntorq',
      'access 125',
      'honda dio',
      'ather 450',
      'ather',
      'ola s1',
      'vespa',
      'സ്കൂട്ടർ',
      'ആക്ടിവ',
    ],
  },
  {
    modeKey: 'motors',
    categoryKey: 'motors.bike',
    terms: [
      'royal enfield',
      'classic 350',
      'hunter 350',
      'himalayan',
      'bullet',
      'enfield',
      'pulsar',
      'ktm duke',
      'duke',
      'splendor',
      'yamaha fz',
      'r15',
      'apache',
      'motorcycle',
      'motorbike',
      'bike',
      'ബൈക്ക്',
      'ബുള്ളറ്റ്',
    ],
  },
  {
    modeKey: 'motors',
    categoryKey: 'motors.bicycle',
    terms: ['bicycle', 'geared cycle', 'mtb cycle', ' Hero cycle'.trim().toLowerCase(), 'സൈക്കിൾ'],
  },
  {
    modeKey: 'motors',
    categoryKey: 'motors.commercial_vehicle',
    terms: ['auto rickshaw', 'autorickshaw', 'pickup van', 'chota hathi', 'tipper lorry', 'ഓട്ടോറിക്ഷ'],
  },
  {
    modeKey: 'motors',
    categoryKey: 'motors.spare_parts',
    terms: ['spare parts', 'alloy wheels', 'car tyre', 'bike helmet'],
  },
  {
    modeKey: 'motors',
    categoryKey: 'motors.car',
    terms: [
      'maruti swift',
      'swift',
      'baleno',
      'innova',
      'creta',
      'i20',
      'nexon',
      'wagonr',
      'wagon r',
      'alto',
      'vw polo',
      'honda city',
      'hatchback',
      'sedan',
      'suv',
      'kaaru',
      'car',
      'കാർ',
    ],
  },

  // gadgets
  {
    modeKey: 'gadgets',
    categoryKey: 'gadgets.laptop',
    terms: [
      'macbook air',
      'macbook pro',
      'macbook',
      'thinkpad',
      'inspiron',
      'pavilion',
      'ideapad',
      'laptop',
      'notebook',
      'ലാപ്ടോപ്പ്',
      'ലാപ്‌ടോപ്പ്',
    ],
  },
  {
    modeKey: 'gadgets',
    categoryKey: 'gadgets.camera',
    terms: ['dslr', 'mirrorless camera', 'camera', 'ക്യാമറ'],
    preserveInSemanticQuery: ['dslr'],
  },
  {
    modeKey: 'gadgets',
    categoryKey: 'gadgets.tablet',
    terms: ['ipad', 'galaxy tab', 'tablet', 'ടാബ്‌ലെറ്റ്'],
  },
  {
    modeKey: 'gadgets',
    categoryKey: 'gadgets.smartwatch',
    terms: ['apple watch', 'galaxy watch', 'smartwatch', 'smart watch'],
  },
  {
    modeKey: 'gadgets',
    categoryKey: 'gadgets.audio',
    terms: ['airpods', 'earbuds', 'headphones', 'bluetooth speaker', 'soundbar'],
  },
  {
    modeKey: 'gadgets',
    categoryKey: 'gadgets.gaming',
    terms: ['ps5', 'ps4', 'playstation', 'xbox', 'nintendo switch'],
  },
  {
    modeKey: 'gadgets',
    categoryKey: 'gadgets.mobile',
    terms: [
      'iphone',
      'samsung galaxy',
      'google pixel',
      'pixel',
      'oneplus',
      'redmi',
      'smartphone',
      'mobile phone',
      'mobile',
      'phone',
      'ഫോൺ',
      'മൊബൈൽ',
      'ഐഫോൺ',
    ],
  },

  // appliances
  {
    modeKey: 'appliances',
    categoryKey: 'appliances.washing_machine',
    terms: ['washing machine', 'washer', 'വാഷിംഗ് മെഷീൻ'],
  },
  {
    modeKey: 'appliances',
    categoryKey: 'appliances.air_conditioner',
    terms: ['air conditioner', 'split ac', 'window ac', 'inverter ac', 'ac', 'എസി'],
    preserveInSemanticQuery: ['inverter'],
  },
  {
    modeKey: 'appliances',
    categoryKey: 'appliances.refrigerator',
    terms: ['refrigerator', 'double door fridge', 'single door fridge', 'fridge', 'ഫ്രിഡ്ജ്'],
  },
  {
    modeKey: 'appliances',
    categoryKey: 'appliances.television',
    terms: ['smart tv', 'led tv', 'oled tv', 'television', 'tv', 'ടിവി'],
  },
  {
    modeKey: 'appliances',
    categoryKey: 'appliances.microwave',
    terms: ['microwave oven', 'microwave', 'otg oven'],
  },
  {
    modeKey: 'appliances',
    categoryKey: 'appliances.water_purifier',
    terms: ['water purifier', 'aquaguard', 'ro purifier'],
  },
  {
    modeKey: 'appliances',
    categoryKey: 'appliances.kitchen',
    terms: ['mixer grinder', 'wet grinder', 'induction cooktop', 'gas stove'],
  },

  // furniture
  {
    modeKey: 'furniture',
    categoryKey: 'furniture.sofa',
    terms: ['sofa set', 'couch', 'recliner', 'sofa', 'സോഫ'],
  },
  {
    modeKey: 'furniture',
    categoryKey: 'furniture.bed',
    terms: ['king size bed', 'queen size bed', 'cot', 'kattil', 'bed', 'കട്ടിൽ'],
  },
  {
    modeKey: 'furniture',
    categoryKey: 'furniture.wardrobe',
    terms: ['wardrobe', 'almirah', 'almari', 'alamara', 'cupboard', 'അലമാര'],
  },
  {
    modeKey: 'furniture',
    categoryKey: 'furniture.dining',
    terms: ['dining table', 'dining set', 'dining', 'ഡൈനിംഗ്'],
  },
  {
    modeKey: 'furniture',
    categoryKey: 'furniture.table_chair',
    terms: ['study table', 'office chair', 'computer table', 'table', 'chair', 'മേശ', 'കസേര'],
    preserveInSemanticQuery: ['study table', 'office chair'],
  },
  {
    modeKey: 'furniture',
    categoryKey: 'furniture.office',
    terms: ['ergonomic desk', 'workstation desk', 'office desk'],
  },
]);

/** Mode-only Manglish cues when no leaf category is explicitly named (e.g., `vandi` -> `motors`). */
export const MODE_ONLY_LEXICON: ReadonlyArray<{
  readonly modeKey: string;
  readonly terms: readonly string[];
}> = Object.freeze([
  { modeKey: 'motors', terms: ['vandi', 'vaahanam', 'വാഹനം', 'വണ്ടി'] },
  { modeKey: 'real_estate', terms: ['property', 'properties', 'വസ്തു'] },
  { modeKey: 'furniture', terms: ['furniture', 'ഫർണിച്ചർ'] },
  { modeKey: 'appliances', terms: ['appliance', 'appliances', 'ഗൃഹോപകരണങ്ങൾ'] },
  { modeKey: 'gadgets', terms: ['gadget', 'gadgets', 'electronics'] },
]);

export interface BrandModelLexiconEntry {
  readonly modeKeys: readonly string[];
  readonly brand: string;
  readonly model?: string;
  readonly processor?: string;
  readonly engineCc?: number;
  readonly patterns: readonly RegExp[];
}

export const BRAND_MODEL_LEXICON: readonly BrandModelLexiconEntry[] = Object.freeze([
  {
    modeKeys: ['motors'],
    brand: 'Honda',
    model: 'Activa',
    patterns: [/\bhonda\s+activa(?:\s*6g|\s*5g|\s*125)?\b/i, /\bactiva(?:\s*6g|\s*5g|\s*125)?\b/i, /ആക്ടിവ/],
  },
  {
    modeKeys: ['motors'],
    brand: 'Royal Enfield',
    model: 'Classic 350',
    engineCc: 350,
    patterns: [/\broyal\s+enfield\s+classic\s*350\b/i, /\bclassic\s*350\b/i],
  },
  {
    modeKeys: ['motors'],
    brand: 'Royal Enfield',
    patterns: [/\broyal\s+enfield\b/i, /\bbullet\b/i],
  },
  {
    modeKeys: ['motors'],
    brand: 'Maruti Suzuki',
    model: 'Swift',
    patterns: [/\b(?:maruti\s+(?:suzuki\s+)?)?swift\b/i],
  },
  {
    modeKeys: ['motors'],
    brand: 'Maruti Suzuki',
    model: 'Baleno',
    patterns: [/\b(?:maruti\s+)?baleno\b/i],
  },
  {
    modeKeys: ['motors'],
    brand: 'Toyota',
    model: 'Innova',
    patterns: [/\b(?:toyota\s+)?innova(?:\s+crysta)?\b/i],
  },
  {
    modeKeys: ['motors'],
    brand: 'Hyundai',
    model: 'Creta',
    patterns: [/\b(?:hyundai\s+)?creta\b/i],
  },
  {
    modeKeys: ['motors'],
    brand: 'Hyundai',
    model: 'i20',
    patterns: [/\b(?:hyundai\s+)?i20\b/i],
  },
  {
    modeKeys: ['motors'],
    brand: 'Tata',
    model: 'Nexon',
    patterns: [/\b(?:tata\s+)?nexon\b/i],
  },
  {
    modeKeys: ['gadgets'],
    brand: 'Apple',
    model: 'MacBook Air',
    patterns: [/\bmacbook\s+air\b/i],
  },
  {
    modeKeys: ['gadgets'],
    brand: 'Apple',
    model: 'MacBook Pro',
    patterns: [/\bmacbook\s+pro\b/i],
  },
  {
    modeKeys: ['gadgets'],
    brand: 'Apple',
    model: 'iPhone 15',
    patterns: [/\biphone\s*15(?:\s*(?:pro|plus|max))*\b/i],
  },
  {
    modeKeys: ['gadgets'],
    brand: 'Apple',
    model: 'iPhone 14',
    patterns: [/\biphone\s*14(?:\s*(?:pro|plus|max))*\b/i],
  },
  {
    modeKeys: ['gadgets'],
    brand: 'Apple',
    model: 'iPhone 13',
    patterns: [/\biphone\s*13(?:\s*(?:pro|mini|max))*\b/i],
  },
  {
    modeKeys: ['gadgets'],
    brand: 'Apple',
    patterns: [/\b(?:apple|iphone|macbook|ipad)\b/i],
  },
  {
    modeKeys: ['gadgets'],
    brand: 'Canon',
    patterns: [/\bcanon\b/i],
  },
  {
    modeKeys: ['gadgets'],
    brand: 'Sony',
    patterns: [/\bsony\b/i],
  },
  {
    modeKeys: ['gadgets'],
    brand: 'Nikon',
    patterns: [/\bnikon\b/i],
  },
  {
    modeKeys: ['gadgets', 'appliances'],
    brand: 'Samsung',
    patterns: [/\bsamsung\b/i],
  },
  {
    modeKeys: ['appliances'],
    brand: 'LG',
    patterns: [/\blg\b/i],
  },
  {
    modeKeys: ['appliances'],
    brand: 'Whirlpool',
    patterns: [/\bwhirlpool\b/i],
  },
  {
    modeKeys: ['appliances'],
    brand: 'Bosch',
    patterns: [/\bbosch\b/i],
  },
]);

export const LISTING_TYPE_KEYWORDS: Readonly<Record<ListingType, readonly string[]>> = Object.freeze({
  GIVEAWAY: ['giveaway', 'free giveaway', 'free', 'സൗജന്യം', 'സൗജന്യമായി'],
  RENT: [
    'for rent',
    'rent',
    'rental',
    'lease',
    'vadakaku',
    'vadakaykku',
    'vadaka',
    'വാടകയ്ക്ക്',
    'വാടക',
  ],
  SALE: ['for sale', 'sale', 'buy', 'vilpanakku', 'vilpana', 'വിൽപ്പനയ്ക്ക്', 'വിൽപ്പന'],
});

export const CONDITION_LEXICON: ReadonlyArray<{
  readonly conditions: readonly ItemCondition[];
  readonly regex: RegExp;
}> = Object.freeze([
  {
    conditions: ['NEW'],
    regex: /\b(brand\s*new|sealed\s*pack|sealed|unused)\b|പുതിയത്/i,
  },
  {
    conditions: ['LIKE_NEW'],
    regex: /\b(mint\s*condition|mint|like\s*new)\b/i,
  },
  {
    conditions: ['LIKE_NEW', 'GOOD'],
    regex: /\b(good\s*condition|nalla)\b|നല്ല/i,
  },
  {
    conditions: ['FOR_PARTS'],
    regex: /\b(for\s*parts|not\s*working|dead\s*condition)\b/i,
  },
]);

export const CONVERSATIONAL_STOPWORDS: readonly string[] = Object.freeze([
  'undo',
  'indo',
  'kittumo',
  'venam',
  'aano',
  'aduthu',
  'aduthulla',
  'bhagathu',
  'near',
  'around',
  'within',
  'in',
  'of',
  'at',
  'for',
  'with',
  'and',
  'or',
  'range',
  'model',
  'condition',
  'registration',
  'ഭാഗത്ത്',
  'സമീപം',
  'അടുത്ത്',
  'ഉണ്ടോ',
  'വേണം',
  'കിട്ടുമോ',
  'രൂപയിൽ',
  'രൂപയ്ക്ക്',
  'രൂപ',
]);

/**
 * Character trigram Dice similarity (`0.0..1.0`) for typo-tolerant Kerala locality matching
 * (`"kazhakootam"` -> `"kazhakkoottam"`, `"kulathur"` -> `"kulathoor"`).
 */
export function trigramSimilarity(a: string, b: string): number {
  const s1 = a.toLowerCase().replace(/[^a-z0-9\u0D00-\u0D7F]/g, ''); // eslint-disable-line no-misleading-character-class
  const s2 = b.toLowerCase().replace(/[^a-z0-9\u0D00-\u0D7F]/g, ''); // eslint-disable-line no-misleading-character-class

  if (s1.length === 0 || s2.length === 0) {
    return 0;
  }
  if (s1 === s2) {
    return 1;
  }
  if (s1.length < 3 || s2.length < 3) {
    return s1 === s2 ? 1 : 0;
  }

  const padded1 = `  ${s1} `;
  const padded2 = `  ${s2} `;
  const grams1 = new Set<string>();
  const grams2 = new Set<string>();

  for (let i = 0; i <= padded1.length - 3; i += 1) {
    grams1.add(padded1.slice(i, i + 3));
  }
  for (let i = 0; i <= padded2.length - 3; i += 1) {
    grams2.add(padded2.slice(i, i + 3));
  }

  let intersection = 0;
  for (const g of grams1) {
    if (grams2.has(g)) {
      intersection += 1;
    }
  }

  return (2 * intersection) / (grams1.size + grams2.size);
}

