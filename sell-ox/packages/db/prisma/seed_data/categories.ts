import {
  CategorySchemaDtoSchema,
  type CategoryCardSlot,
  type CategoryFacetConfig,
  type CategoryFieldDef,
  type CategoryFieldOption,
  type CategorySchemaDto,
  type ListingType,
  type ModeKey,
} from '@sellox/contracts';
import { seedUuid } from './localities.js';

export interface SeedModeDef {
  readonly key: ModeKey;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly themePrimaryHex: string;
  readonly iconKey: string;
  readonly defaultRadiusKm: number;
  readonly sortOrder: number;
  readonly isVirtual: boolean;
  readonly enabled: boolean;
  readonly launchPhase: 1 | 3;
}

export interface SeedCategoryDef {
  readonly id: string;
  readonly key: string;
  readonly modeKey: Exclude<ModeKey, 'all' | 'fashion' | 'hobbies' | 'pets' | 'commercial' | 'free'>;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly iconKey: string;
  readonly sortOrder: number;
  readonly enabled: boolean;
  readonly allowsSale: boolean;
  readonly allowsRent: boolean;
  readonly allowsGiveaway: boolean;
  readonly listingValidityDays: number;
  readonly schemaVersion: number;
  readonly schemaJson: CategorySchemaDto;
}

/**
 * All 6 MVP Modes (`enabled: true`, Phase 1) + all 5 Phase 3 Modes (`enabled: false`, Phase 3)
 * per `00_FOUNDATION_DECISIONS.md §4.1`.
 */
export const SEED_MODES: readonly SeedModeDef[] = [
  {
    key: 'all',
    nameEn: 'All Items',
    nameMl: 'എല്ലാം',
    themePrimaryHex: '#4F46E5',
    iconKey: 'apps_grid',
    defaultRadiusKm: 5,
    sortOrder: 0,
    isVirtual: true,
    enabled: true,
    launchPhase: 1,
  },
  {
    key: 'real_estate',
    nameEn: 'Real Estate',
    nameMl: 'റിയൽ എസ്റ്റേറ്റ്',
    themePrimaryHex: '#059669',
    iconKey: 'home_work',
    defaultRadiusKm: 10,
    sortOrder: 1,
    isVirtual: false,
    enabled: true,
    launchPhase: 1,
  },
  {
    key: 'motors',
    nameEn: 'Motors',
    nameMl: 'വാഹനങ്ങൾ',
    themePrimaryHex: '#DC2626',
    iconKey: 'directions_car',
    defaultRadiusKm: 15,
    sortOrder: 2,
    isVirtual: false,
    enabled: true,
    launchPhase: 1,
  },
  {
    key: 'gadgets',
    nameEn: 'Mobiles & Gadgets',
    nameMl: 'മൊബൈൽ & ഗാഡ്ജറ്റുകൾ',
    themePrimaryHex: '#7C3AED',
    iconKey: 'devices',
    defaultRadiusKm: 5,
    sortOrder: 3,
    isVirtual: false,
    enabled: true,
    launchPhase: 1,
  },
  {
    key: 'appliances',
    nameEn: 'Home Appliances',
    nameMl: 'ഗൃഹോപകരണങ്ങൾ',
    themePrimaryHex: '#0891B2',
    iconKey: 'kitchen',
    defaultRadiusKm: 5,
    sortOrder: 4,
    isVirtual: false,
    enabled: true,
    launchPhase: 1,
  },
  {
    key: 'furniture',
    nameEn: 'Furniture & Home',
    nameMl: 'ഫർണിച്ചർ',
    themePrimaryHex: '#B45309',
    iconKey: 'chair',
    defaultRadiusKm: 5,
    sortOrder: 5,
    isVirtual: false,
    enabled: true,
    launchPhase: 1,
  },
  // Phase 3 Modes (disabled in P1)
  {
    key: 'fashion',
    nameEn: 'Fashion & Lifestyle',
    nameMl: 'ഫാഷൻ',
    themePrimaryHex: '#DB2777',
    iconKey: 'checkroom',
    defaultRadiusKm: 5,
    sortOrder: 6,
    isVirtual: false,
    enabled: false,
    launchPhase: 3,
  },
  {
    key: 'hobbies',
    nameEn: 'Hobbies, Books & Sports',
    nameMl: 'ഹോബികൾ',
    themePrimaryHex: '#0D9488',
    iconKey: 'sports_cricket',
    defaultRadiusKm: 10,
    sortOrder: 7,
    isVirtual: false,
    enabled: false,
    launchPhase: 3,
  },
  {
    key: 'pets',
    nameEn: 'Pets & Supplies',
    nameMl: 'വളർത്തുമൃഗങ്ങൾ',
    themePrimaryHex: '#D97706',
    iconKey: 'pets',
    defaultRadiusKm: 15,
    sortOrder: 8,
    isVirtual: false,
    enabled: false,
    launchPhase: 3,
  },
  {
    key: 'commercial',
    nameEn: 'Commercial & Industrial',
    nameMl: 'വ്യാവസായികം',
    themePrimaryHex: '#475569',
    iconKey: 'precision_manufacturing',
    defaultRadiusKm: 25,
    sortOrder: 9,
    isVirtual: false,
    enabled: false,
    launchPhase: 3,
  },
  {
    key: 'free',
    nameEn: 'Free & Giveaway',
    nameMl: 'സൗജന്യം',
    themePrimaryHex: '#16A34A',
    iconKey: 'redeem',
    defaultRadiusKm: 3,
    sortOrder: 10,
    isVirtual: false,
    enabled: false,
    launchPhase: 3,
  },
];

function opt(value: string, en: string, ml: string): CategoryFieldOption {
  return { value, label: { en, ml } };
}

function deriveFacetsFromFields(fields: readonly CategoryFieldDef[]): CategoryFacetConfig[] {
  const facets: CategoryFacetConfig[] = [];
  for (const f of fields) {
    if (f.facetConfig) {
      facets.push({
        fieldKey: f.key,
        ...f.facetConfig,
      });
    }
  }
  return facets.sort((a, b) => a.priority - b.priority);
}

function assignCardSlotsToFields(
  fields: readonly CategoryFieldDef[],
  slotKeys: readonly [string, string, string],
): CategoryFieldDef[] {
  return fields.map((f) => {
    const slotIdx = slotKeys.indexOf(f.key);
    if (slotIdx === 0 || slotIdx === 1 || slotIdx === 2) {
      return {
        ...f,
        cardSlot: (slotIdx + 1) as 1 | 2 | 3,
      };
    }
    const { cardSlot: _omitted, ...rest } = f;
    return rest;
  });
}

// ============================================================================
// 1. REAL ESTATE CANONICAL FIELDS (`00 §4.3`)
// ============================================================================

const RE_COMMON_FIELDS: readonly CategoryFieldDef[] = [
  {
    key: 'area_value',
    type: 'number',
    label: { en: 'Area', ml: 'വിസ്തീർണ്ണം' },
    unit: { key: 'cents', en: 'cents', ml: 'സെന്റ്' },
    requiredForPublish: true,
    validation: { min: 0.5, max: 1000 },
    facetConfig: {
      filterType: 'range',
      priority: 1,
      quickChip: true,
      presets: [
        { label: { en: 'Under 5 cents', ml: '5 സെന്റിൽ താഴെ' }, min: 0.5, max: 5 },
        { label: { en: '5–10 cents', ml: '5–10 സെന്റ്' }, min: 5, max: 10 },
        { label: { en: '10–25 cents', ml: '10–25 സെന്റ്' }, min: 10, max: 25 },
        { label: { en: '25+ cents', ml: '25+ സെന്റ്' }, min: 25, max: 1000 },
      ],
    },
    uiHint: { widget: 'number', group: 'specs' },
  },
  {
    key: 'area_unit',
    type: 'enum',
    label: { en: 'Area Unit', ml: 'യൂണിറ്റ്' },
    requiredForPublish: true,
    options: [
      opt('cents', 'Cents', 'സെന്റ്'),
      opt('acres', 'Acres', 'ഏക്കർ'),
      opt('sqft', 'Sq.ft', 'ച.അടി'),
      opt('sqm', 'Sq.m', 'ച.മീറ്റർ'),
    ],
    uiHint: { widget: 'chips', group: 'specs' },
  },
  {
    key: 'area_sqft_normalized',
    type: 'number',
    label: { en: 'Normalized Area (sq.ft)', ml: 'വിസ്തീർണ്ണം (ച.അടി)' },
    unit: { key: 'sqft', en: 'sq.ft', ml: 'ച.അടി' },
    requiredForPublish: false,
    validation: { min: 1, max: 50_000_000 },
  },
  {
    key: 'facing',
    type: 'enum',
    label: { en: 'Facing', ml: 'ദർശനം' },
    requiredForPublish: false,
    options: [
      opt('N', 'North', 'വടക്ക്'),
      opt('E', 'East', 'കിഴക്ക്'),
      opt('S', 'South', 'തെക്ക്'),
      opt('W', 'West', 'പടിഞ്ഞാറ്'),
      opt('NE', 'North-East', 'വടക്കുകിഴക്ക്'),
      opt('NW', 'North-West', 'വടക്കുപടിഞ്ഞാറ്'),
      opt('SE', 'South-East', 'തെക്കുകിഴക്ക്'),
      opt('SW', 'South-West', 'തെക്കുപടിഞ്ഞാറ്'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 5, quickChip: false },
    uiHint: { widget: 'chips', group: 'specs' },
  },
  {
    key: 'road_access',
    type: 'boolean',
    label: { en: 'Vehicle Road Access', ml: 'വാഹന റോഡ് സൗകര്യം' },
    requiredForPublish: true,
    facetConfig: { filterType: 'boolean', priority: 4, quickChip: true },
    uiHint: { widget: 'toggle', group: 'utilities' },
  },
  {
    key: 'road_width_ft',
    type: 'number',
    label: { en: 'Road Width', ml: 'റോഡ് വീതി' },
    unit: { key: 'ft', en: 'ft', ml: 'അടി' },
    requiredForPublish: false,
    visibleWhen: { fieldKey: 'road_access', op: 'eq', value: true },
    validation: { min: 3, max: 200 },
    facetConfig: { filterType: 'range', priority: 6, quickChip: false },
    uiHint: { widget: 'number', group: 'utilities' },
  },
  {
    key: 'water_source',
    type: 'enum',
    label: { en: 'Water Source', ml: 'കുടിവെള്ള സ്രോതസ്സ്' },
    requiredForPublish: false,
    options: [
      opt('municipal', 'Water Authority / Municipal', 'വാട്ടർ അതോറിറ്റി'),
      opt('well', 'Open Well', 'കിണർ'),
      opt('borewell', 'Borewell', 'കുഴൽകിണർ'),
      opt('none', 'None', 'ഇല്ല'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 7, quickChip: false },
    uiHint: { widget: 'chips', group: 'utilities' },
  },
  {
    key: 'electricity',
    type: 'boolean',
    label: { en: 'Electricity Connection', ml: 'വൈദ്യുതി കണക്ഷൻ' },
    requiredForPublish: false,
    facetConfig: { filterType: 'boolean', priority: 8, quickChip: false },
    uiHint: { widget: 'toggle', group: 'utilities' },
  },
  {
    key: 'ownership',
    type: 'enum',
    label: { en: 'Ownership', ml: 'ഉടമസ്ഥാവകാശം' },
    requiredForPublish: false,
    options: [
      opt('freehold', 'Freehold', 'സ്വന്തം പേരിൽ'),
      opt('leasehold', 'Leasehold', 'പാട്ടം'),
      opt('cooperative', 'Co-operative', 'സഹകരണ സംഘം'),
      opt('power_of_attorney', 'Power of Attorney', 'പവർ ഓഫ് അറ്റോർണി'),
    ],
    uiHint: { widget: 'chips', group: 'legal' },
  },
  {
    key: 'rera_id',
    type: 'string',
    label: { en: 'RERA Registration ID', ml: 'RERA രജിസ്ട്രേഷൻ നമ്പർ' },
    requiredForPublish: false,
    visibleWhen: { fieldKey: 'ownership', op: 'in', value: ['freehold', 'leasehold'] },
    validation: { maxLength: 64 },
    uiHint: { widget: 'text', group: 'legal' },
  },
];

const RE_RESIDENTIAL_FIELDS: readonly CategoryFieldDef[] = [
  {
    key: 'bedrooms',
    type: 'integer',
    label: { en: 'Bedrooms (BHK)', ml: 'കിടപ്പുമുറികൾ (BHK)' },
    requiredForPublish: true,
    validation: { min: 1, max: 12 },
    facetConfig: { filterType: 'range', priority: 1, quickChip: true },
    uiHint: { widget: 'chips', group: 'residential' },
  },
  {
    key: 'bathrooms',
    type: 'integer',
    label: { en: 'Bathrooms', ml: 'ബാത്ത്റൂമുകൾ' },
    requiredForPublish: true,
    validation: { min: 1, max: 12 },
    uiHint: { widget: 'chips', group: 'residential' },
  },
  {
    key: 'built_up_sqft',
    type: 'number',
    label: { en: 'Built-up Area', ml: 'കെട്ടിട വിസ്തീർണ്ണം' },
    unit: { key: 'sqft', en: 'sq.ft', ml: 'ച.അടി' },
    requiredForPublish: true,
    validation: { min: 100, max: 100_000 },
    facetConfig: { filterType: 'range', priority: 2, quickChip: false },
    uiHint: { widget: 'number', group: 'residential' },
  },
  {
    key: 'furnishing',
    type: 'enum',
    label: { en: 'Furnishing', ml: 'ഫർണിഷിംഗ്' },
    requiredForPublish: true,
    options: [
      opt('unfurnished', 'Unfurnished', 'അൺഫർണിഷ്ഡ്'),
      opt('semi', 'Semi-Furnished', 'സെമി-ഫർണിഷ്ഡ്'),
      opt('full', 'Fully Furnished', 'ഫുൾ ഫർണിഷ്ഡ്'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 3, quickChip: true },
    uiHint: { widget: 'chips', group: 'residential' },
  },
  {
    key: 'floors',
    type: 'integer',
    label: { en: 'Floors', ml: 'നിലകൾ' },
    requiredForPublish: false,
    validation: { min: 1, max: 10 },
    uiHint: { widget: 'number', group: 'residential' },
  },
  {
    key: 'floor_no',
    type: 'integer',
    label: { en: 'Floor Number', ml: 'നില നമ്പർ' },
    requiredForPublish: false,
    validation: { min: 0, max: 60 },
    uiHint: { widget: 'number', group: 'residential' },
  },
  {
    key: 'total_floors',
    type: 'integer',
    label: { en: 'Total Building Floors', ml: 'ആകെ നിലകൾ' },
    requiredForPublish: false,
    validation: { min: 1, max: 60 },
    uiHint: { widget: 'number', group: 'residential' },
  },
  {
    key: 'age_years',
    type: 'integer',
    label: { en: 'Property Age', ml: 'കെട്ടിട പഴക്കം' },
    unit: { key: 'yrs', en: 'yrs', ml: 'വർഷം' },
    requiredForPublish: false,
    validation: { min: 0, max: 120 },
    uiHint: { widget: 'number', group: 'residential' },
  },
  {
    key: 'parking_slots',
    type: 'integer',
    label: { en: 'Parking Slots', ml: 'പാർക്കിംഗ്' },
    requiredForPublish: false,
    validation: { min: 0, max: 20 },
    uiHint: { widget: 'number', group: 'residential' },
  },
];

const RE_RENT_FIELDS: readonly CategoryFieldDef[] = [
  {
    key: 'deposit_inr',
    type: 'integer',
    label: { en: 'Security Deposit', ml: 'അഡ്വാൻസ് തുക' },
    unit: { key: 'inr', en: '₹', ml: '₹' },
    requiredForPublish: true,
    applicableListingTypes: ['RENT'],
    validation: { min: 0, max: 50_000_000 },
    uiHint: { widget: 'number', group: 'rent' },
  },
  {
    key: 'available_from',
    type: 'date',
    label: { en: 'Available From', ml: 'ലഭ്യമാകുന്ന തീയതി' },
    requiredForPublish: false,
    applicableListingTypes: ['RENT'],
    uiHint: { widget: 'date', group: 'rent' },
  },
  {
    key: 'tenant_preference',
    type: 'enum',
    label: { en: 'Tenant Preference', ml: 'വാടകക്കാർ' },
    requiredForPublish: false,
    applicableListingTypes: ['RENT'],
    options: [
      opt('family', 'Family', 'കുടുംബം'),
      opt('bachelors', 'Working Professionals / Students', 'ബാച്ചിലേഴ്സ്'),
      opt('any', 'Anyone', 'എല്ലാവർക്കും'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 3, quickChip: true },
    uiHint: { widget: 'chips', group: 'rent' },
  },
];

// ============================================================================
// 2. MOTORS CANONICAL FIELDS (`00 §4.3`)
// ============================================================================

function buildMotorsFields(opts: {
  includeBodyType?: boolean;
  includeEngineCc?: boolean;
  engineCcRequired?: boolean;
  lightweightVehicle?: boolean;
}): CategoryFieldDef[] {
  const lightweight = Boolean(opts.lightweightVehicle);
  const base: CategoryFieldDef[] = [
    {
      key: 'brand',
      type: 'string',
      label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
      requiredForPublish: true,
      validation: { minLength: 2, maxLength: 60 },
      facetConfig: { filterType: 'exact', priority: 1, quickChip: true },
      uiHint: { widget: 'text', group: 'vehicle' },
    },
    {
      key: 'model',
      type: 'string',
      label: { en: 'Model', ml: 'മോഡൽ' },
      requiredForPublish: true,
      validation: { minLength: 1, maxLength: 80 },
      facetConfig: { filterType: 'exact', priority: 2, quickChip: false },
      uiHint: { widget: 'text', group: 'vehicle' },
    },
    {
      key: 'variant',
      type: 'string',
      label: { en: 'Variant', ml: 'വേരിയന്റ്' },
      requiredForPublish: false,
      validation: { maxLength: 80 },
      uiHint: { widget: 'text', group: 'vehicle' },
    },
    {
      key: 'year',
      type: 'integer',
      label: { en: 'Year', ml: 'വർഷം' },
      requiredForPublish: !lightweight,
      validation: { min: 1985, max: 2027 },
      facetConfig: { filterType: 'range', priority: 3, quickChip: true },
      uiHint: { widget: 'number', group: 'vehicle' },
    },
    {
      key: 'km_driven',
      type: 'integer',
      label: { en: 'KM Driven', ml: 'ഓടിയ ദൂരം' },
      unit: { key: 'km', en: 'km', ml: 'കി.മീ' },
      requiredForPublish: !lightweight,
      validation: { min: 0, max: 1_500_000 },
      facetConfig: { filterType: 'range', priority: 4, quickChip: true },
      uiHint: { widget: 'number', group: 'vehicle' },
    },
    {
      key: 'fuel',
      type: 'enum',
      label: { en: 'Fuel Type', ml: 'ഇന്ധനം' },
      requiredForPublish: !lightweight,
      options: [
        opt('petrol', 'Petrol', 'പെട്രോൾ'),
        opt('diesel', 'Diesel', 'ഡീസൽ'),
        opt('cng', 'CNG', 'സി.എൻ.ജി'),
        opt('electric', 'Electric (EV)', 'ഇലക്ട്രിക്'),
        opt('hybrid', 'Hybrid', 'ഹൈബ്രിഡ്'),
        opt('lpg', 'LPG', 'എൽ.പി.ജി'),
      ],
      facetConfig: { filterType: 'multi_enum', priority: 5, quickChip: true },
      uiHint: { widget: 'chips', group: 'vehicle' },
    },
    {
      key: 'transmission',
      type: 'enum',
      label: { en: 'Transmission', ml: 'ഗിയർബോക്സ്' },
      requiredForPublish: !lightweight,
      options: [
        opt('manual', 'Manual', 'മാനുവൽ'),
        opt('automatic', 'Automatic', 'ഓട്ടോമാറ്റിക്'),
      ],
      facetConfig: { filterType: 'multi_enum', priority: 6, quickChip: true },
      uiHint: { widget: 'chips', group: 'vehicle' },
    },
    {
      key: 'owners',
      type: 'integer',
      label: { en: 'Number of Owners', ml: 'ഉടമകളുടെ എണ്ണം' },
      requiredForPublish: !lightweight,
      validation: { min: 1, max: 10 },
      facetConfig: { filterType: 'range', priority: 7, quickChip: false },
      uiHint: { widget: 'chips', group: 'ownership' },
    },
    {
      key: 'registration_state',
      type: 'string',
      label: { en: 'Registration State', ml: 'രജിസ്ട്രേഷൻ സംസ്ഥാനം' },
      requiredForPublish: false,
      validation: { minLength: 2, maxLength: 10 },
      uiHint: { widget: 'text', group: 'ownership' },
    },
    {
      key: 'insurance_valid_till',
      type: 'date',
      label: { en: 'Insurance Valid Till', ml: 'ഇൻഷുറൻസ് കാലാവധി' },
      requiredForPublish: false,
      uiHint: { widget: 'date', group: 'ownership' },
    },
    {
      key: 'color',
      type: 'string',
      label: { en: 'Color', ml: 'നിറം' },
      requiredForPublish: false,
      validation: { maxLength: 40 },
      uiHint: { widget: 'text', group: 'vehicle' },
    },
  ];

  if (opts.includeBodyType) {
    base.push({
      key: 'body_type',
      type: 'enum',
      label: { en: 'Body Type', ml: 'ബോഡി ടൈപ്പ്' },
      requiredForPublish: true,
      options: [
        opt('hatchback', 'Hatchback', 'ഹാച്ച്ബാക്ക്'),
        opt('sedan', 'Sedan', 'സെഡാൻ'),
        opt('suv', 'SUV', 'എസ്.യു.വി'),
        opt('muv', 'MUV / MPV', 'എം.യു.വി'),
        opt('coupe', 'Coupe', 'കൂപ്പെ'),
        opt('convertible', 'Convertible', 'കൺവെർട്ടിബിൾ'),
        opt('pickup', 'Pickup', 'പിക്കപ്പ്'),
      ],
      facetConfig: { filterType: 'multi_enum', priority: 4, quickChip: true },
      uiHint: { widget: 'chips', group: 'vehicle' },
    });
  }

  if (opts.includeEngineCc) {
    base.push({
      key: 'engine_cc',
      type: 'integer',
      label: { en: 'Engine Displacement', ml: 'എഞ്ചിൻ സിസി' },
      unit: { key: 'cc', en: 'cc', ml: 'സിസി' },
      requiredForPublish: Boolean(opts.engineCcRequired),
      visibleWhen: { fieldKey: 'fuel', op: 'neq', value: 'electric' },
      validation: { min: 49, max: 2500 },
      facetConfig: { filterType: 'range', priority: 5, quickChip: false },
      uiHint: { widget: 'number', group: 'vehicle' },
    });
  }

  return base;
}

// ============================================================================
// 3. GADGETS CANONICAL FIELDS (`00 §4.3`)
// ============================================================================

function buildGadgetsFields(
  kind: 'mobile_tablet' | 'laptop' | 'general',
): CategoryFieldDef[] {
  const base: CategoryFieldDef[] = [
    {
      key: 'brand',
      type: 'string',
      label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
      requiredForPublish: true,
      validation: { minLength: 2, maxLength: 60 },
      facetConfig: { filterType: 'exact', priority: 1, quickChip: true },
      uiHint: { widget: 'text', group: 'device' },
    },
    {
      key: 'model',
      type: 'string',
      label: { en: 'Model', ml: 'മോഡൽ' },
      requiredForPublish: true,
      validation: { minLength: 1, maxLength: 100 },
      uiHint: { widget: 'text', group: 'device' },
    },
    {
      key: 'color',
      type: 'string',
      label: { en: 'Color', ml: 'നിറം' },
      requiredForPublish: false,
      validation: { maxLength: 40 },
      uiHint: { widget: 'text', group: 'device' },
    },
    {
      key: 'bill_available',
      type: 'boolean',
      label: { en: 'Original Bill Available', ml: 'ഒറിജിനൽ ബിൽ ഉണ്ട്' },
      requiredForPublish: true,
      facetConfig: { filterType: 'boolean', priority: 4, quickChip: true },
      uiHint: { widget: 'toggle', group: 'warranty' },
    },
    {
      key: 'box_available',
      type: 'boolean',
      label: { en: 'Original Box Available', ml: 'ബോക്സ് ഉണ്ട്' },
      requiredForPublish: false,
      facetConfig: { filterType: 'boolean', priority: 5, quickChip: false },
      uiHint: { widget: 'toggle', group: 'warranty' },
    },
    {
      key: 'warranty_till',
      type: 'date',
      label: { en: 'Warranty Valid Till', ml: 'വാറണ്ടി കാലാവധി' },
      requiredForPublish: false,
      visibleWhen: { fieldKey: 'bill_available', op: 'eq', value: true },
      uiHint: { widget: 'date', group: 'warranty' },
    },
  ];

  if (kind === 'mobile_tablet') {
    base.push(
      {
        key: 'storage_gb',
        type: 'integer',
        label: { en: 'Storage', ml: 'സ്റ്റോറേജ്' },
        unit: { key: 'gb', en: 'GB', ml: 'GB' },
        requiredForPublish: true,
        validation: { min: 8, max: 4096 },
        facetConfig: { filterType: 'range', priority: 2, quickChip: true },
        uiHint: { widget: 'chips', group: 'specs' },
      },
      {
        key: 'ram_gb',
        type: 'integer',
        label: { en: 'RAM', ml: 'റാം' },
        unit: { key: 'gb', en: 'GB', ml: 'GB' },
        requiredForPublish: true,
        validation: { min: 1, max: 128 },
        facetConfig: { filterType: 'range', priority: 3, quickChip: true },
        uiHint: { widget: 'chips', group: 'specs' },
      },
      {
        key: 'battery_health_pct',
        type: 'integer',
        label: { en: 'Battery Health', ml: 'ബാറ്ററി ഹെൽത്ത്' },
        unit: { key: 'pct', en: '%', ml: '%' },
        requiredForPublish: false,
        validation: { min: 0, max: 100 },
        uiHint: { widget: 'number', group: 'specs' },
      },
    );
  } else if (kind === 'laptop') {
    base.push(
      {
        key: 'processor',
        type: 'string',
        label: { en: 'Processor', ml: 'പ്രോസസർ' },
        requiredForPublish: true,
        validation: { minLength: 2, maxLength: 80 },
        uiHint: { widget: 'text', group: 'specs' },
      },
      {
        key: 'ram_gb',
        type: 'integer',
        label: { en: 'RAM', ml: 'റാം' },
        unit: { key: 'gb', en: 'GB', ml: 'GB' },
        requiredForPublish: true,
        validation: { min: 2, max: 256 },
        facetConfig: { filterType: 'range', priority: 2, quickChip: true },
        uiHint: { widget: 'chips', group: 'specs' },
      },
      {
        key: 'storage_gb',
        type: 'integer',
        label: { en: 'SSD / Storage', ml: 'സ്റ്റോറേജ്' },
        unit: { key: 'gb', en: 'GB', ml: 'GB' },
        requiredForPublish: true,
        validation: { min: 64, max: 8192 },
        facetConfig: { filterType: 'range', priority: 3, quickChip: true },
        uiHint: { widget: 'chips', group: 'specs' },
      },
      {
        key: 'screen_size_in',
        type: 'number',
        label: { en: 'Screen Size', ml: 'സ്ക്രീൻ വലുപ്പം' },
        unit: { key: 'in', en: 'in', ml: 'ഇഞ്ച്' },
        requiredForPublish: false,
        validation: { min: 10, max: 22 },
        uiHint: { widget: 'number', group: 'specs' },
      },
      {
        key: 'battery_health_pct',
        type: 'integer',
        label: { en: 'Battery Health', ml: 'ബാറ്ററി ഹെൽത്ത്' },
        unit: { key: 'pct', en: '%', ml: '%' },
        requiredForPublish: false,
        validation: { min: 0, max: 100 },
        uiHint: { widget: 'number', group: 'specs' },
      },
    );
  }

  return base;
}

// ============================================================================
// 4. APPLIANCES & 5. FURNITURE CANONICAL FIELDS (`00 §4.3`)
// ============================================================================

const APPLIANCES_COMMON_FIELDS: readonly CategoryFieldDef[] = [
  {
    key: 'brand',
    type: 'string',
    label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
    requiredForPublish: true,
    validation: { minLength: 2, maxLength: 60 },
    facetConfig: { filterType: 'exact', priority: 1, quickChip: true },
    uiHint: { widget: 'text', group: 'appliance' },
  },
  {
    key: 'model',
    type: 'string',
    label: { en: 'Model', ml: 'മോഡൽ' },
    requiredForPublish: false,
    validation: { maxLength: 80 },
    uiHint: { widget: 'text', group: 'appliance' },
  },
  {
    key: 'capacity_value',
    type: 'number',
    label: { en: 'Capacity / Size', ml: 'കപ്പാസിറ്റി' },
    requiredForPublish: true,
    validation: { min: 0.5, max: 10_000 },
    facetConfig: { filterType: 'range', priority: 2, quickChip: true },
    uiHint: { widget: 'number', group: 'appliance' },
  },
  {
    key: 'capacity_unit',
    type: 'enum',
    label: { en: 'Capacity Unit', ml: 'യൂണിറ്റ്' },
    requiredForPublish: true,
    options: [
      opt('litres', 'Litres (L)', 'ലിറ്റർ'),
      opt('kg', 'Kilograms (kg)', 'കിലോ'),
      opt('ton', 'Ton (TR)', 'ടൺ'),
      opt('inch', 'Inches (")', 'ഇഞ്ച്'),
      opt('watts', 'Watts (W)', 'വാട്ട്സ്'),
    ],
    uiHint: { widget: 'chips', group: 'appliance' },
  },
  {
    key: 'energy_star',
    type: 'integer',
    label: { en: 'BEE Energy Star Rating', ml: 'സ്റ്റാർ റേറ്റിംഗ്' },
    requiredForPublish: false,
    validation: { min: 1, max: 5 },
    facetConfig: { filterType: 'range', priority: 3, quickChip: false },
    uiHint: { widget: 'chips', group: 'appliance' },
  },
  {
    key: 'age_years',
    type: 'integer',
    label: { en: 'Age', ml: 'പഴക്കം' },
    unit: { key: 'yrs', en: 'yrs', ml: 'വർഷം' },
    requiredForPublish: true,
    validation: { min: 0, max: 30 },
    facetConfig: { filterType: 'range', priority: 4, quickChip: true },
    uiHint: { widget: 'number', group: 'condition' },
  },
  {
    key: 'warranty_till',
    type: 'date',
    label: { en: 'Warranty Valid Till', ml: 'വാറണ്ടി കാലാവധി' },
    requiredForPublish: false,
    uiHint: { widget: 'date', group: 'condition' },
  },
  {
    key: 'pickup_size',
    type: 'enum',
    label: { en: 'Pickup Vehicle Size', ml: 'കൊണ്ടുപോകാൻ വേണ്ട വാഹനം' },
    requiredForPublish: true,
    options: [
      opt('small', 'Two-Wheeler / Carry Bag', 'ഇരുചക്ര വാഹനം'),
      opt('medium', 'Car Boot / Hatchback', 'കാർ'),
      opt('large', 'Mini-Tempo / Ape', 'മിനി ടെമ്പോ'),
      opt('xl', 'Pickup Truck / Ace', 'പിക്കപ്പ് വാൻ'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 5, quickChip: false },
    uiHint: { widget: 'chips', group: 'logistics' },
  },
];

const FURNITURE_COMMON_FIELDS: readonly CategoryFieldDef[] = [
  {
    key: 'material',
    type: 'enum',
    label: { en: 'Material', ml: 'നിർമ്മാണ വസ്തു' },
    requiredForPublish: true,
    options: [
      opt('wood', 'Solid Wood (Teak / Mahogany)', 'തടി (തേക്ക് / മഹാഗണി)'),
      opt('engineered_wood', 'Engineered Wood / Plywood', 'പ്ലൈവുഡ് / MDF'),
      opt('metal', 'Metal / Steel', 'മെറ്റൽ / സ്റ്റീൽ'),
      opt('plastic', 'Plastic / Polymer', 'പ്ലാസ്റ്റിക്'),
      opt('fabric', 'Fabric Upholstered', 'ഫാബ്രിക്'),
      opt('leather', 'Leather / Leatherette', 'ലെതർ'),
      opt('glass', 'Tempered Glass', 'ഗ്ലാസ്'),
      opt('cane', 'Cane / Rattan', 'ചൂരൽ'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 1, quickChip: true },
    uiHint: { widget: 'chips', group: 'furniture' },
  },
  {
    key: 'seating_capacity',
    type: 'integer',
    label: { en: 'Seating Capacity', ml: 'സീറ്റുകളുടെ എണ്ണം' },
    requiredForPublish: false,
    validation: { min: 1, max: 16 },
    facetConfig: { filterType: 'range', priority: 2, quickChip: true },
    uiHint: { widget: 'chips', group: 'furniture' },
  },
  {
    key: 'length_cm',
    type: 'number',
    label: { en: 'Length', ml: 'നീളം' },
    unit: { key: 'cm', en: 'cm', ml: 'സെ.മീ' },
    requiredForPublish: false,
    validation: { min: 5, max: 1000 },
    uiHint: { widget: 'number', group: 'dimensions' },
  },
  {
    key: 'width_cm',
    type: 'number',
    label: { en: 'Width', ml: 'വീതി' },
    unit: { key: 'cm', en: 'cm', ml: 'സെ.മീ' },
    requiredForPublish: false,
    validation: { min: 5, max: 1000 },
    uiHint: { widget: 'number', group: 'dimensions' },
  },
  {
    key: 'height_cm',
    type: 'number',
    label: { en: 'Height', ml: 'ഉയരം' },
    unit: { key: 'cm', en: 'cm', ml: 'സെ.മീ' },
    requiredForPublish: false,
    validation: { min: 5, max: 1000 },
    uiHint: { widget: 'number', group: 'dimensions' },
  },
  {
    key: 'age_years',
    type: 'integer',
    label: { en: 'Age', ml: 'പഴക്കം' },
    unit: { key: 'yrs', en: 'yrs', ml: 'വർഷം' },
    requiredForPublish: true,
    validation: { min: 0, max: 50 },
    facetConfig: { filterType: 'range', priority: 3, quickChip: true },
    uiHint: { widget: 'number', group: 'furniture' },
  },
  {
    key: 'assembly_required',
    type: 'boolean',
    label: { en: 'Assembly Required', ml: 'അസംബ്ലി ആവശ്യമാണ്' },
    requiredForPublish: true,
    facetConfig: { filterType: 'boolean', priority: 4, quickChip: false },
    uiHint: { widget: 'toggle', group: 'logistics' },
  },
  {
    key: 'pickup_size',
    type: 'enum',
    label: { en: 'Pickup Vehicle Size', ml: 'കൊണ്ടുപോകാൻ വേണ്ട വാഹനം' },
    requiredForPublish: true,
    options: [
      opt('small', 'Two-Wheeler / Carry Bag', 'ഇരുചക്ര വാഹനം'),
      opt('medium', 'Car Boot / Hatchback', 'കാർ'),
      opt('large', 'Mini-Tempo / Ape', 'മിനി ടെമ്പോ'),
      opt('xl', 'Pickup Truck / Ace', 'പിക്കപ്പ് വാൻ'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 5, quickChip: false },
    uiHint: { widget: 'chips', group: 'logistics' },
  },
];

interface RawCategoryBlueprint {
  readonly key: string;
  readonly modeKey: SeedCategoryDef['modeKey'];
  readonly nameEn: string;
  readonly nameMl: string;
  readonly iconKey: string;
  readonly sortOrder: number;
  readonly allowedListingTypes: readonly ListingType[];
  readonly validityDays: number;
  readonly supportsBoundary: boolean;
  readonly fairPriceModelKey: string;
  readonly fields: readonly CategoryFieldDef[];
  readonly slotKeys: readonly [string, string, string];
}

function buildCardSlotsDto(
  fields: readonly CategoryFieldDef[],
  slotKeys: readonly [string, string, string],
): CategoryCardSlot[] {
  return slotKeys.map((fieldKey, idx) => {
    const field = fields.find((f) => f.key === fieldKey);
    const unitEn = field?.unit?.en ? ` ${field.unit.en}` : '';
    const unitMl = field?.unit?.ml ? ` ${field.unit.ml}` : '';
    return {
      slot: (idx + 1) as 1 | 2 | 3,
      fieldKey,
      formatTemplate: {
        en: `{value}${unitEn}`,
        ml: `{value}${unitMl}`,
      },
    };
  });
}

function makeCategoryDef(bp: RawCategoryBlueprint): SeedCategoryDef {
  const slottedFields = assignCardSlotsToFields(bp.fields, bp.slotKeys);
  const requiresCondition = bp.modeKey !== 'real_estate';
  const allFieldKeys = slottedFields.map((f) => f.key);

  const schemaCandidate: CategorySchemaDto = {
    categoryKey: bp.key,
    modeKey: bp.modeKey,
    schemaVersion: 1,
    name: { en: bp.nameEn, ml: bp.nameMl },
    allowedListingTypes: [...bp.allowedListingTypes],
    requiresCondition,
    supportsBoundary: bp.supportsBoundary,
    fairPriceModelKey: bp.fairPriceModelKey,
    fields: slottedFields,
    facets: deriveFacetsFromFields(slottedFields),
    cardSlots: buildCardSlotsDto(slottedFields, bp.slotKeys),
    detailSections: [
      {
        id: 'specifications',
        title: { en: 'Key Specifications', ml: 'പ്രധാന വിവരങ്ങൾ' },
        fieldKeys: allFieldKeys,
      },
    ],
    sellSteps: [
      {
        stepKey: 'details',
        title: { en: 'Item Specifications', ml: 'വിവരങ്ങൾ നൽകുക' },
        fieldKeys: allFieldKeys.filter((k) => k !== 'area_sqft_normalized'),
      },
    ],
    mapPinTemplate: {
      iconKey: bp.iconKey,
      badgeFieldKey: bp.slotKeys[0],
      showBoundary: bp.supportsBoundary,
    },
  };

  // Validate against canonical Zod contract at module initialization!
  const validatedSchema = CategorySchemaDtoSchema.parse(schemaCandidate);

  return {
    id: seedUuid(`category:${bp.key}`),
    key: bp.key,
    modeKey: bp.modeKey,
    nameEn: bp.nameEn,
    nameMl: bp.nameMl,
    iconKey: bp.iconKey,
    sortOrder: bp.sortOrder,
    enabled: true,
    allowsSale: bp.allowedListingTypes.includes('SALE'),
    allowsRent: bp.allowedListingTypes.includes('RENT'),
    allowsGiveaway: bp.allowedListingTypes.includes('GIVEAWAY'),
    listingValidityDays: bp.validityDays,
    schemaVersion: 1,
    schemaJson: validatedSchema,
  };
}

const pgHostelFields: CategoryFieldDef[] = [
  ...RE_COMMON_FIELDS.map((f) =>
    f.key === 'area_value' || f.key === 'area_unit'
      ? { ...f, requiredForPublish: false }
      : f,
  ),
  {
    key: 'furnishing',
    type: 'enum',
    label: { en: 'Furnishing', ml: 'ഫർണിഷിംഗ്' },
    requiredForPublish: true,
    options: [
      opt('unfurnished', 'Unfurnished', 'അൺഫർണിഷ്ഡ്'),
      opt('semi', 'Semi-Furnished', 'സെമി-ഫർണിഷ്ഡ്'),
      opt('full', 'Fully Furnished', 'ഫുൾ ഫർണിഷ്ഡ്'),
    ],
    facetConfig: { filterType: 'multi_enum', priority: 2, quickChip: true },
    uiHint: { widget: 'chips', group: 'residential' },
  },
  ...RE_RENT_FIELDS,
];

const CATEGORY_BLUEPRINTS: readonly RawCategoryBlueprint[] = [
  // ==========================================================================
  // real_estate (6 categories)
  // ==========================================================================
  {
    key: 'real_estate.land',
    modeKey: 'real_estate',
    nameEn: 'Plots & Land',
    nameMl: 'സ്ഥലം / പ്ലോട്ടുകൾ',
    iconKey: 'landscape',
    sortOrder: 1,
    allowedListingTypes: ['SALE'],
    validityDays: 60,
    supportsBoundary: true,
    fairPriceModelKey: 're_cent_comparables_v1',
    fields: RE_COMMON_FIELDS,
    slotKeys: ['area_value', 'facing', 'road_width_ft'],
  },
  {
    key: 'real_estate.house',
    modeKey: 'real_estate',
    nameEn: 'Independent Houses',
    nameMl: 'വീടുകൾ',
    iconKey: 'house',
    sortOrder: 2,
    allowedListingTypes: ['SALE', 'RENT'],
    validityDays: 60,
    supportsBoundary: true,
    fairPriceModelKey: 're_sqft_comparables_v1',
    fields: [...RE_COMMON_FIELDS, ...RE_RESIDENTIAL_FIELDS, ...RE_RENT_FIELDS],
    slotKeys: ['bedrooms', 'built_up_sqft', 'furnishing'],
  },
  {
    key: 'real_estate.apartment',
    modeKey: 'real_estate',
    nameEn: 'Apartments & Flats',
    nameMl: 'ഫ്ലാറ്റുകൾ / അപ്പാർട്ട്മെന്റുകൾ',
    iconKey: 'apartment',
    sortOrder: 3,
    allowedListingTypes: ['SALE', 'RENT'],
    validityDays: 60,
    supportsBoundary: false,
    fairPriceModelKey: 're_sqft_comparables_v1',
    fields: [...RE_COMMON_FIELDS, ...RE_RESIDENTIAL_FIELDS, ...RE_RENT_FIELDS],
    slotKeys: ['bedrooms', 'built_up_sqft', 'floor_no'],
  },
  {
    key: 'real_estate.villa',
    modeKey: 'real_estate',
    nameEn: 'Villas',
    nameMl: 'വില്ലകൾ',
    iconKey: 'villa',
    sortOrder: 4,
    allowedListingTypes: ['SALE', 'RENT'],
    validityDays: 60,
    supportsBoundary: true,
    fairPriceModelKey: 're_sqft_comparables_v1',
    fields: [...RE_COMMON_FIELDS, ...RE_RESIDENTIAL_FIELDS, ...RE_RENT_FIELDS],
    slotKeys: ['bedrooms', 'built_up_sqft', 'parking_slots'],
  },
  {
    key: 'real_estate.commercial_space',
    modeKey: 'real_estate',
    nameEn: 'Commercial & Office Space',
    nameMl: 'വാണിജ്യ കെട്ടിടങ്ങൾ / ഓഫീസ്',
    iconKey: 'storefront',
    sortOrder: 5,
    allowedListingTypes: ['SALE', 'RENT'],
    validityDays: 60,
    supportsBoundary: true,
    fairPriceModelKey: 're_sqft_comparables_v1',
    fields: [...RE_COMMON_FIELDS, ...RE_RENT_FIELDS],
    slotKeys: ['area_value', 'road_width_ft', 'ownership'],
  },
  {
    key: 'real_estate.pg_hostel',
    modeKey: 'real_estate',
    nameEn: 'PG & Hostels',
    nameMl: 'പി.ജി & ഹോസ്റ്റലുകൾ',
    iconKey: 'hotel',
    sortOrder: 6,
    allowedListingTypes: ['RENT'],
    validityDays: 60,
    supportsBoundary: false,
    fairPriceModelKey: 're_sqft_comparables_v1',
    fields: pgHostelFields,
    slotKeys: ['tenant_preference', 'furnishing', 'deposit_inr'],
  },

  // ==========================================================================
  // motors (6 categories)
  // ==========================================================================
  {
    key: 'motors.car',
    modeKey: 'motors',
    nameEn: 'Cars',
    nameMl: 'കാറുകൾ',
    iconKey: 'directions_car',
    sortOrder: 1,
    allowedListingTypes: ['SALE'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'motors_depreciation_v1',
    fields: buildMotorsFields({ includeBodyType: true }),
    slotKeys: ['year', 'km_driven', 'fuel'],
  },
  {
    key: 'motors.bike',
    modeKey: 'motors',
    nameEn: 'Motorcycles & Bikes',
    nameMl: 'ബൈക്കുകൾ',
    iconKey: 'two_wheeler',
    sortOrder: 2,
    allowedListingTypes: ['SALE'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'motors_depreciation_v1',
    fields: buildMotorsFields({ includeEngineCc: true, engineCcRequired: true }),
    slotKeys: ['year', 'km_driven', 'engine_cc'],
  },
  {
    key: 'motors.scooter',
    modeKey: 'motors',
    nameEn: 'Scooters & EVs',
    nameMl: 'സ്കൂട്ടറുകൾ',
    iconKey: 'electric_scooter',
    sortOrder: 3,
    allowedListingTypes: ['SALE'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'motors_depreciation_v1',
    fields: buildMotorsFields({ includeEngineCc: true, engineCcRequired: false }),
    slotKeys: ['year', 'km_driven', 'fuel'],
  },
  {
    key: 'motors.commercial_vehicle',
    modeKey: 'motors',
    nameEn: 'Commercial Vehicles',
    nameMl: 'വാണിജ്യ വാഹനങ്ങൾ',
    iconKey: 'local_shipping',
    sortOrder: 4,
    allowedListingTypes: ['SALE'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'motors_depreciation_v1',
    fields: buildMotorsFields({}),
    slotKeys: ['year', 'km_driven', 'fuel'],
  },
  {
    key: 'motors.bicycle',
    modeKey: 'motors',
    nameEn: 'Bicycles',
    nameMl: 'സൈക്കിളുകൾ',
    iconKey: 'pedal_bike',
    sortOrder: 5,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'motors_depreciation_v1',
    fields: buildMotorsFields({ lightweightVehicle: true }),
    slotKeys: ['brand', 'year', 'color'],
  },
  {
    key: 'motors.spare_parts',
    modeKey: 'motors',
    nameEn: 'Spare Parts & Accessories',
    nameMl: 'സ്പെയർ പാർട്സ് & ആക്സസറികൾ',
    iconKey: 'build',
    sortOrder: 6,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'motors_depreciation_v1',
    fields: buildMotorsFields({ lightweightVehicle: true }),
    slotKeys: ['brand', 'model', 'registration_state'],
  },

  // ==========================================================================
  // gadgets (8 categories)
  // ==========================================================================
  {
    key: 'gadgets.mobile',
    modeKey: 'gadgets',
    nameEn: 'Mobile Phones',
    nameMl: 'മൊബൈൽ ഫോണുകൾ',
    iconKey: 'smartphone',
    sortOrder: 1,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'gadgets_model_spec_v1',
    fields: buildGadgetsFields('mobile_tablet'),
    slotKeys: ['storage_gb', 'ram_gb', 'battery_health_pct'],
  },
  {
    key: 'gadgets.tablet',
    modeKey: 'gadgets',
    nameEn: 'Tablets & iPads',
    nameMl: 'ടാബ്‌ലെറ്റുകൾ',
    iconKey: 'tablet_mac',
    sortOrder: 2,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'gadgets_model_spec_v1',
    fields: buildGadgetsFields('mobile_tablet'),
    slotKeys: ['storage_gb', 'ram_gb', 'battery_health_pct'],
  },
  {
    key: 'gadgets.laptop',
    modeKey: 'gadgets',
    nameEn: 'Laptops & Desktops',
    nameMl: 'ലാപ്‌ടോപ്പുകൾ & കമ്പ്യൂട്ടറുകൾ',
    iconKey: 'laptop_mac',
    sortOrder: 3,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'gadgets_model_spec_v1',
    fields: buildGadgetsFields('laptop'),
    slotKeys: ['processor', 'ram_gb', 'storage_gb'],
  },
  {
    key: 'gadgets.camera',
    modeKey: 'gadgets',
    nameEn: 'Cameras & Lenses',
    nameMl: 'ക്യാമറകൾ & ലെൻസുകൾ',
    iconKey: 'photo_camera',
    sortOrder: 4,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'gadgets_model_spec_v1',
    fields: buildGadgetsFields('general'),
    slotKeys: ['brand', 'model', 'bill_available'],
  },
  {
    key: 'gadgets.smartwatch',
    modeKey: 'gadgets',
    nameEn: 'Smartwatches & Wearables',
    nameMl: 'സ്മാർട്ട് വാച്ചുകൾ',
    iconKey: 'watch',
    sortOrder: 5,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'gadgets_model_spec_v1',
    fields: buildGadgetsFields('general'),
    slotKeys: ['brand', 'model', 'bill_available'],
  },
  {
    key: 'gadgets.audio',
    modeKey: 'gadgets',
    nameEn: 'Headphones & Speakers',
    nameMl: 'ഹെഡ്ഫോണുകൾ & സ്പീക്കറുകൾ',
    iconKey: 'headphones',
    sortOrder: 6,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'gadgets_model_spec_v1',
    fields: buildGadgetsFields('general'),
    slotKeys: ['brand', 'model', 'box_available'],
  },
  {
    key: 'gadgets.gaming',
    modeKey: 'gadgets',
    nameEn: 'Gaming Consoles & Titles',
    nameMl: 'ഗെയിമിംഗ് കൺസോളുകൾ',
    iconKey: 'sports_esports',
    sortOrder: 7,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'gadgets_model_spec_v1',
    fields: buildGadgetsFields('general'),
    slotKeys: ['brand', 'model', 'bill_available'],
  },
  {
    key: 'gadgets.accessories',
    modeKey: 'gadgets',
    nameEn: 'Tech Accessories & Monitors',
    nameMl: 'മൊബൈൽ & കമ്പ്യൂട്ടർ ആക്സസറികൾ',
    iconKey: 'cable',
    sortOrder: 8,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'gadgets_model_spec_v1',
    fields: buildGadgetsFields('general'),
    slotKeys: ['brand', 'model', 'box_available'],
  },

  // ==========================================================================
  // appliances (8 categories)
  // ==========================================================================
  {
    key: 'appliances.refrigerator',
    modeKey: 'appliances',
    nameEn: 'Refrigerators',
    nameMl: 'ഫ്രിഡ്ജുകൾ',
    iconKey: 'kitchen',
    sortOrder: 1,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'appliances_age_brand_v1',
    fields: APPLIANCES_COMMON_FIELDS,
    slotKeys: ['brand', 'capacity_value', 'age_years'],
  },
  {
    key: 'appliances.washing_machine',
    modeKey: 'appliances',
    nameEn: 'Washing Machines',
    nameMl: 'വാഷിംഗ് മെഷീനുകൾ',
    iconKey: 'local_laundry_service',
    sortOrder: 2,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'appliances_age_brand_v1',
    fields: APPLIANCES_COMMON_FIELDS,
    slotKeys: ['brand', 'capacity_value', 'age_years'],
  },
  {
    key: 'appliances.air_conditioner',
    modeKey: 'appliances',
    nameEn: 'Air Conditioners',
    nameMl: 'എയർ കണ്ടീഷണറുകൾ (AC)',
    iconKey: 'ac_unit',
    sortOrder: 3,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'appliances_age_brand_v1',
    fields: APPLIANCES_COMMON_FIELDS,
    slotKeys: ['brand', 'capacity_value', 'energy_star'],
  },
  {
    key: 'appliances.television',
    modeKey: 'appliances',
    nameEn: 'Televisions',
    nameMl: 'ടെലിവിഷനുകൾ (TV)',
    iconKey: 'tv',
    sortOrder: 4,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'appliances_age_brand_v1',
    fields: APPLIANCES_COMMON_FIELDS,
    slotKeys: ['brand', 'capacity_value', 'age_years'],
  },
  {
    key: 'appliances.microwave',
    modeKey: 'appliances',
    nameEn: 'Microwaves & Ovens',
    nameMl: 'മൈക്രോവേവ് ഓവനുകൾ',
    iconKey: 'microwave',
    sortOrder: 5,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'appliances_age_brand_v1',
    fields: APPLIANCES_COMMON_FIELDS,
    slotKeys: ['brand', 'capacity_value', 'age_years'],
  },
  {
    key: 'appliances.water_purifier',
    modeKey: 'appliances',
    nameEn: 'Water Purifiers',
    nameMl: 'വാട്ടർ പ്യൂരിഫയറുകൾ',
    iconKey: 'water_drop',
    sortOrder: 6,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'appliances_age_brand_v1',
    fields: APPLIANCES_COMMON_FIELDS,
    slotKeys: ['brand', 'capacity_value', 'age_years'],
  },
  {
    key: 'appliances.kitchen',
    modeKey: 'appliances',
    nameEn: 'Kitchen Appliances',
    nameMl: 'അടുക്കള ഉപകരണങ്ങൾ',
    iconKey: 'blender',
    sortOrder: 7,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'appliances_age_brand_v1',
    fields: APPLIANCES_COMMON_FIELDS,
    slotKeys: ['brand', 'capacity_value', 'pickup_size'],
  },
  {
    key: 'appliances.other',
    modeKey: 'appliances',
    nameEn: 'Inverters, Fans & Other Appliances',
    nameMl: 'മറ്റ് ഗൃഹോപകരണങ്ങൾ',
    iconKey: 'electrical_services',
    sortOrder: 8,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'appliances_age_brand_v1',
    fields: APPLIANCES_COMMON_FIELDS,
    slotKeys: ['brand', 'age_years', 'pickup_size'],
  },

  // ==========================================================================
  // furniture (8 categories)
  // ==========================================================================
  {
    key: 'furniture.sofa',
    modeKey: 'furniture',
    nameEn: 'Sofas & Recliners',
    nameMl: 'സോഫകൾ',
    iconKey: 'weekend',
    sortOrder: 1,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'furniture_material_age_v1',
    fields: FURNITURE_COMMON_FIELDS,
    slotKeys: ['material', 'seating_capacity', 'age_years'],
  },
  {
    key: 'furniture.bed',
    modeKey: 'furniture',
    nameEn: 'Beds & Mattresses',
    nameMl: 'കട്ടിലുകൾ & കിടക്കകൾ',
    iconKey: 'bed',
    sortOrder: 2,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'furniture_material_age_v1',
    fields: FURNITURE_COMMON_FIELDS,
    slotKeys: ['material', 'length_cm', 'age_years'],
  },
  {
    key: 'furniture.wardrobe',
    modeKey: 'furniture',
    nameEn: 'Wardrobes & Almirahs',
    nameMl: 'അലമാരകൾ',
    iconKey: 'door_sliding',
    sortOrder: 3,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'furniture_material_age_v1',
    fields: FURNITURE_COMMON_FIELDS,
    slotKeys: ['material', 'height_cm', 'age_years'],
  },
  {
    key: 'furniture.dining',
    modeKey: 'furniture',
    nameEn: 'Dining Tables & Sets',
    nameMl: 'ഡൈനിംഗ് ടേബിളുകൾ',
    iconKey: 'table_restaurant',
    sortOrder: 4,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'furniture_material_age_v1',
    fields: FURNITURE_COMMON_FIELDS,
    slotKeys: ['material', 'seating_capacity', 'age_years'],
  },
  {
    key: 'furniture.table_chair',
    modeKey: 'furniture',
    nameEn: 'Study Tables & Chairs',
    nameMl: 'മേശകളും കസേരകളും',
    iconKey: 'desk',
    sortOrder: 5,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'furniture_material_age_v1',
    fields: FURNITURE_COMMON_FIELDS,
    slotKeys: ['material', 'age_years', 'pickup_size'],
  },
  {
    key: 'furniture.office',
    modeKey: 'furniture',
    nameEn: 'Ergonomic & Office Furniture',
    nameMl: 'ഓഫീസ് ഫർണിച്ചറുകൾ',
    iconKey: 'chair_alt',
    sortOrder: 6,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'furniture_material_age_v1',
    fields: FURNITURE_COMMON_FIELDS,
    slotKeys: ['material', 'age_years', 'assembly_required'],
  },
  {
    key: 'furniture.decor',
    modeKey: 'furniture',
    nameEn: 'Home Decor & Lighting',
    nameMl: 'ഹോം ഡെക്കർ & ലൈറ്റുകൾ',
    iconKey: 'light',
    sortOrder: 7,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'furniture_material_age_v1',
    fields: FURNITURE_COMMON_FIELDS,
    slotKeys: ['material', 'height_cm', 'pickup_size'],
  },
  {
    key: 'furniture.other',
    modeKey: 'furniture',
    nameEn: 'Shoe Racks, Shelves & Other Furniture',
    nameMl: 'മറ്റ് ഫർണിച്ചറുകൾ',
    iconKey: 'shelves',
    sortOrder: 8,
    allowedListingTypes: ['SALE', 'GIVEAWAY'],
    validityDays: 30,
    supportsBoundary: false,
    fairPriceModelKey: 'furniture_material_age_v1',
    fields: FURNITURE_COMMON_FIELDS,
    slotKeys: ['material', 'age_years', 'pickup_size'],
  },
];

export const SEED_CATEGORIES: readonly SeedCategoryDef[] = CATEGORY_BLUEPRINTS.map(makeCategoryDef);

export const CATEGORY_BY_KEY: ReadonlyMap<string, SeedCategoryDef> = new Map(
  SEED_CATEGORIES.map((c) => [c.key, c]),
);
