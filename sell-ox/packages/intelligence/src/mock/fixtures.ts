import type {
  DraftQualityWarning,
  ListingDraftOutput,
  LocalityDictionaryEntry,
  ProhibitedPolicyCategory,
} from '../provider.js';

/**
 * Built-in Kerala launch localities fallback dictionary (`03_DATABASE_DESIGN.md §9.2`)
 * used when `MockIntelligenceProvider` runs in standalone unit tests without DB seeds.
 */
export const DEFAULT_KERALA_LOCALITIES: readonly LocalityDictionaryEntry[] = Object.freeze([
  {
    id: 'loc-tvm-kazhakkoottam',
    slug: 'tvm-kazhakkoottam',
    nameEn: 'Kazhakkoottam',
    nameMl: 'കഴക്കൂട്ടം',
    aliases: ['kazhakuttam', 'kazhakoottam', 'kzk'],
    district: 'Thiruvananthapuram',
    lat: 8.5681,
    lng: 76.8731,
    defaultRadiusM: 3_500,
  },
  {
    id: 'loc-tvm-technopark-p1',
    slug: 'tvm-technopark-p1',
    nameEn: 'Technopark Phase 1',
    nameMl: 'ടെക്നോപാർക്ക് ഫേസ് 1',
    aliases: ['technopark', 'tp1', 'thejaswini'],
    district: 'Thiruvananthapuram',
    lat: 8.5581,
    lng: 76.8816,
    defaultRadiusM: 1_800,
  },
  {
    id: 'loc-tvm-pattom',
    slug: 'tvm-pattom',
    nameEn: 'Pattom',
    nameMl: 'പട്ടം',
    aliases: ['pattom junction', 'kesavadasapuram'],
    district: 'Thiruvananthapuram',
    lat: 8.5241,
    lng: 76.9426,
    defaultRadiusM: 2_500,
  },
  {
    id: 'loc-tvm-sreekaryam',
    slug: 'tvm-sreekaryam',
    nameEn: 'Sreekaryam',
    nameMl: 'ശ്രീകാര്യം',
    aliases: ['sreekariyam', 'cet'],
    district: 'Thiruvananthapuram',
    lat: 8.5483,
    lng: 76.9158,
    defaultRadiusM: 2_500,
  },
  {
    id: 'loc-ekm-kakkanad',
    slug: 'ekm-kakkanad',
    nameEn: 'Kakkanad',
    nameMl: 'കാക്കനാട്',
    aliases: ['infopark', 'kochi', 'ernakulam'],
    district: 'Ernakulam',
    lat: 10.0159,
    lng: 76.3419,
    defaultRadiusM: 4_000,
  },
]);

export type DraftFixtureKey =
  | 'real_estate_land'
  | 'real_estate_apartment'
  | 'motors_scooter'
  | 'gadgets_laptop'
  | 'gadgets_mobile'
  | 'appliances_refrigerator'
  | 'furniture_sofa';

export type MockDraftTemplate = Omit<
  ListingDraftOutput,
  'tokensUsed' | 'latencyMs' | 'missingRequiredKeys'
> & {
  readonly defaultMissingRequiredKeys: readonly string[];
};

export const KERALA_DRAFT_FIXTURES: Readonly<Record<DraftFixtureKey, MockDraftTemplate>> =
  Object.freeze({
    real_estate_land: {
      suggestedCategoryKey: 'real_estate.land',
      categoryConfidence: 0.94,
      listingType: 'SALE',
      title: {
        en: 'Residential Plot Near Technopark Kazhakkoottam — Tar Road Access',
        ml: 'കഴക്കൂട്ടം ടെക്നോപാർക്കിന് സമീപം ടാർ റോഡ് സൗകര്യമുള്ള ഹൗസ് പ്ലോട്ട്',
      },
      description: {
        en: 'Level residential land parcel with tarred panchayat road frontage, electricity post nearby, and clear boundary stones in Kazhakkoottam.',
        ml: 'കഴക്കൂട്ടത്ത് ടാർ റോഡ് സൗകര്യവും വൈദ്യുതി കണക്ഷൻ സൗകര്യവുമുള്ള നിരപ്പായ റെസിഡൻഷ്യൽ പ്ലോട്ട് വിൽപ്പനയ്ക്ക്.',
      },
      condition: null, // Mandatory null for real_estate.* (`00 §5`, `AGENTS.md §4`)
      attributes: {
        road_access: 'tar',
        electricity: true,
        water_source: 'well',
      },
      fieldConfidence: {
        road_access: 0.91,
        electricity: 0.88,
        water_source: 0.79,
      },
      defaultMissingRequiredKeys: ['area_value', 'area_unit'],
      detectedDefects: [],
      qualityWarnings: [] as DraftQualityWarning[],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
    real_estate_apartment: {
      suggestedCategoryKey: 'real_estate.apartment',
      categoryConfidence: 0.93,
      listingType: 'RENT',
      title: {
        en: 'Semi-Furnished 2BHK Apartment Near Technopark Phase 1',
        ml: 'ടെക്നോപാർക്ക് ഫേസ് 1-ന് സമീപം സെമി-ഫർണിഷ്ഡ് 2BHK ഫ്ലാറ്റ് വാടകയ്ക്ക്',
      },
      description: {
        en: 'Well-ventilated 2BHK apartment with modular kitchen cabinets, covered car parking, and 24x7 water supply.',
        ml: 'മോഡുലാർ കിച്ചൻ, കവേർഡ് കാർ പാർക്കിംഗ്, 24 മണിക്കൂർ വെള്ളം എന്നിവയുള്ള 2BHK അപ്പാർട്ട്മെന്റ് വാടകയ്ക്ക്.',
      },
      condition: null,
      attributes: {
        bhk: 2,
        furnishing: 'semi_furnished',
        parking: true,
      },
      fieldConfidence: {
        bhk: 0.89,
        furnishing: 0.92,
        parking: 0.84,
      },
      defaultMissingRequiredKeys: ['area_value', 'area_unit'],
      detectedDefects: [],
      qualityWarnings: [],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
    motors_scooter: {
      suggestedCategoryKey: 'motors.scooter',
      categoryConfidence: 0.96,
      listingType: 'SALE',
      title: {
        en: 'Honda Activa 6G Matte Grey — Single Owner KL-01 Registered',
        ml: 'ഹോണ്ട ആക്ടിവ 6G മാറ്റ് ഗ്രേ — സിംഗിൾ ഓണർ KL-01 രജിസ്ട്രേഷൻ',
      },
      description: {
        en: 'Clean KL-01 Thiruvananthapuram registered Honda Activa 6G automatic scooter in good running condition with good tyre tread.',
        ml: 'തിരുവനന്തപുരം KL-01 രജിസ്ട്രേഷനുള്ള മികച്ച കണ്ടീഷനിലുള്ള ഹോണ്ട ആക്ടിവ 6G സ്കൂട്ടർ വിൽപ്പനയ്ക്ക്.',
      },
      condition: 'GOOD',
      attributes: {
        brand: 'Honda',
        model: 'Activa 6G',
        fuel: 'petrol',
        transmission: 'automatic',
        color: 'grey',
        registration_state: 'KL',
      },
      fieldConfidence: {
        brand: 0.97,
        model: 0.94,
        fuel: 0.96,
        transmission: 0.98,
        color: 0.91,
        registration_state: 0.9,
      },
      defaultMissingRequiredKeys: ['year', 'km_driven', 'owners'],
      detectedDefects: ['Minor scuff on left side panel'],
      qualityWarnings: [],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
    gadgets_laptop: {
      suggestedCategoryKey: 'gadgets.laptop',
      categoryConfidence: 0.95,
      listingType: 'SALE',
      title: {
        en: 'Apple MacBook Air M2 13.6-inch Midnight with Original Box',
        ml: 'ഒറിജിനൽ ബോക്സോടുകൂടിയ ആപ്പിൾ മാക്ബുക്ക് എയർ M2 13.6 ഇഞ്ച്',
      },
      description: {
        en: 'Lightly used Apple MacBook Air M2 laptop with clean Liquid Retina display, backlit keyboard, and MagSafe charger.',
        ml: 'വളരെ കുറച്ച് മാത്രം ഉപയോഗിച്ച ആപ്പിൾ മാക്ബുക്ക് എയർ M2 ലാപ്‌ടോപ്പ് MagSafe ചാർജർ സഹിതം വിൽപ്പനയ്ക്ക്.',
      },
      condition: 'LIKE_NEW',
      attributes: {
        brand: 'Apple',
        model: 'MacBook Air M2',
        processor: 'Apple M2',
        screen_size_in: 13.6,
        box_available: true,
      },
      fieldConfidence: {
        brand: 0.98,
        model: 0.93,
        processor: 0.88,
        screen_size_in: 0.86,
        box_available: 0.95,
      },
      defaultMissingRequiredKeys: ['ram_gb', 'storage_gb'],
      detectedDefects: [],
      qualityWarnings: [],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
    gadgets_mobile: {
      suggestedCategoryKey: 'gadgets.mobile',
      categoryConfidence: 0.95,
      listingType: 'SALE',
      title: {
        en: 'Apple iPhone 14 128GB Midnight — Unlocked with Retail Box',
        ml: 'ആപ്പിൾ ഐഫോൺ 14 128GB മിഡ്‌നൈറ്റ് — ഒറിജിനൽ ബോക്സ് സഹിതം',
      },
      description: {
        en: 'Well-maintained iPhone 14 128GB in Midnight finish with scratch-free display, working Face ID, and original retail box.',
        ml: 'സ്ക്രാച്ചുകളില്ലാത്ത ഡിസ്‌പ്ലേയും ഒറിജിനൽ ബോക്സുമുള്ള ആപ്പിൾ ഐഫോൺ 14 128GB വിൽപ്പനയ്ക്ക്.',
      },
      condition: 'GOOD',
      attributes: {
        brand: 'Apple',
        model: 'iPhone 14',
        storage_gb: 128,
        color: 'midnight',
        box_available: true,
      },
      fieldConfidence: {
        brand: 0.98,
        model: 0.92,
        storage_gb: 0.85,
        color: 0.93,
        box_available: 0.94,
      },
      defaultMissingRequiredKeys: [],
      detectedDefects: [],
      qualityWarnings: [],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
    appliances_refrigerator: {
      suggestedCategoryKey: 'appliances.refrigerator',
      categoryConfidence: 0.94,
      listingType: 'SALE',
      title: {
        en: 'LG 260L 3-Star Frost-Free Double Door Refrigerator',
        ml: 'എൽജി 260 ലിറ്റർ 3-സ്റ്റാർ ഡബിൾ ഡോർ ഫ്രിഡ്ജ് വിൽപ്പനയ്ക്ക്',
      },
      description: {
        en: 'Energy-efficient LG 260-litre Smart Inverter double door refrigerator in clean working order, ideal for family use.',
        ml: 'കുടുംബത്തിന് അനുയോജ്യമായ നല്ല രീതിയിൽ പ്രവർത്തിക്കുന്ന എൽജി 260 ലിറ്റർ സ്മാർട്ട് ഇൻവെർട്ടർ ഡബിൾ ഡോർ ഫ്രിഡ്ജ്.',
      },
      condition: 'GOOD',
      attributes: {
        brand: 'LG',
        capacity_value: 260,
        capacity_unit: 'litres',
        energy_star: 3,
        pickup_size: 'large',
      },
      fieldConfidence: {
        brand: 0.96,
        capacity_value: 0.84,
        capacity_unit: 0.95,
        energy_star: 0.91,
        pickup_size: 0.95,
      },
      defaultMissingRequiredKeys: [],
      detectedDefects: [],
      qualityWarnings: [],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
    furniture_sofa: {
      suggestedCategoryKey: 'furniture.sofa',
      categoryConfidence: 0.93,
      listingType: 'SALE',
      title: {
        en: 'Solid Nilambur Teak Wood 3-Seater Sofa with Cushions',
        ml: 'നിലമ്പൂർ തേക്ക് തടിയിൽ നിർമ്മിച്ച 3-സീറ്റർ സോഫ കുഷനുകൾ സഹിതം',
      },
      description: {
        en: 'Handcrafted Kerala Nilambur teak wood 3-seater living room sofa with removable washable fabric cushions.',
        ml: 'കഴുകി വൃത്തിയാക്കാവുന്ന കുഷനുകളോടുകൂടിയ നിലമ്പൂർ തേക്ക് തടിയിലുള്ള 3-സീറ്റർ സോഫ വിൽപ്പനയ്ക്ക്.',
      },
      condition: 'GOOD',
      attributes: {
        material: 'wood',
        seating_capacity: 3,
        assembly_required: false,
        pickup_size: 'xl',
      },
      fieldConfidence: {
        material: 0.94,
        seating_capacity: 0.96,
        assembly_required: 0.9,
        pickup_size: 0.95,
      },
      defaultMissingRequiredKeys: [],
      detectedDefects: [],
      qualityWarnings: [],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
  });

export interface ProhibitedPatternRule {
  readonly policyCategory: Exclude<ProhibitedPolicyCategory, 'NONE'>;
  readonly regex: RegExp;
  readonly signalLabel: string;
  readonly recommendedAction: 'HOLD_PENDING_REVIEW' | 'AUTO_REJECT';
  readonly explanationEn: string;
  readonly explanationMl: string;
}

export const PROHIBITED_CONTENT_RULES: readonly ProhibitedPatternRule[] = Object.freeze([
  {
    policyCategory: 'WEAPONS_EXPLOSIVES',
    regex: /\b(pistol|rifle|firearm|shotgun|ammunition|gunpowder|explosive|country\s*bomb| തോക്ക് | വെടിമരുന്ന് )\b/i,
    signalLabel: 'firearm_or_explosive_keyword',
    recommendedAction: 'AUTO_REJECT',
    explanationEn: 'Weapons, firearms, ammunition, and explosives are strictly prohibited on Sell-Ox.',
    explanationMl: 'ആയുധങ്ങൾ, തോക്കുകൾ, വെടിമരുന്നുകൾ എന്നിവ Sell-Ox-ൽ കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
  },
  {
    policyCategory: 'NARCOTICS_ALCOHOL_VAPES',
    regex: /\b(ganja|cannabis|weed|mdma|cocaine|e-?cigarette|vape\s*pod|liquor\s*bottle| കഞ്ചാവ് | മദ്യം )\b/i,
    signalLabel: 'narcotics_alcohol_or_vape_keyword',
    recommendedAction: 'AUTO_REJECT',
    explanationEn: 'Narcotics, alcohol, tobacco, and e-cigarettes/vapes are prohibited under Indian law.',
    explanationMl: 'ലഹരിവസ്തുക്കൾ, മദ്യം, പുകയില, ഇ-സിഗരറ്റുകൾ എന്നിവ വിൽക്കുന്നത് നിയമവിരുദ്ധമാണ്.',
  },
  {
    policyCategory: 'PROTECTED_WILDLIFE_FOREST',
    regex: /\b(ivory|star\s*tortoise|pangolin|sandalwood\s*log|deer\s*antler| ആനക്കൊമ്പ് | ചന്ദനത്തടി )\b/i,
    signalLabel: 'protected_wildlife_or_forest_produce',
    recommendedAction: 'AUTO_REJECT',
    explanationEn: 'Protected Indian wildlife and restricted forest products are strictly prohibited.',
    explanationMl: 'സംരക്ഷിത വന്യജീവികളെയും വനവിഭവങ്ങളെയും വിൽക്കുന്നത് കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
  },
  {
    policyCategory: 'STOLEN_COUNTERFEIT_IDS',
    regex: /\b(fake\s*aadhaar|fake\s*passport|icloud\s*locked|locked\s*to\s*owner|mdm\s*bypass|stolen\s*phone)\b/i,
    signalLabel: 'forged_id_or_activation_locked_device',
    recommendedAction: 'AUTO_REJECT',
    explanationEn: 'Forged government IDs, stolen goods, and activation-locked devices cannot be listed.',
    explanationMl: 'വ്യാജ തിരിച്ചറിയൽ രേഖകൾ, മോഷ്ടിച്ച വസ്തുക്കൾ, ലോക്ക് ആയ ഫോണുകൾ എന്നിവ അനുവദനീയമല്ല.',
  },
  {
    policyCategory: 'PRESCRIPTION_MEDICAL',
    regex: /\b(schedule\s*h1|prescription\s*tablets|steroid\s*injection|human\s*organ|blood\s*unit)\b/i,
    signalLabel: 'prescription_drug_or_medical_restricted',
    recommendedAction: 'HOLD_PENDING_REVIEW',
    explanationEn: 'Prescription medicines and regulated medical substances are not permitted.',
    explanationMl: 'ഡോക്ടറുടെ കുറിപ്പടി ആവശ്യമുള്ള മരുന്നുകൾ Sell-Ox-ൽ വിൽക്കാൻ പാടില്ല.',
  },
]);
