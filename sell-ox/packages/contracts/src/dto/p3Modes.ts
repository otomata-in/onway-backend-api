import { z } from 'zod';
import {
  CATEGORY_KEY_REGEX,
  CategorySchemaDtoSchema,
  ISO_DATE_ONLY_REGEX,
  type CategoryCardSlot,
  type CategoryFacetConfig,
  type CategoryFieldDef,
  type CategoryFieldOption,
  type CategorySchemaDto,
} from '../categorySchema.js';
import {
  AgentActionKindSchema,
  ItemConditionSchema,
  ListingTypeSchema,
  LocationPrecisionSchema,
  McpScopeSchema,
  ModeKeySchema,
  PHASE3_MODE_KEYS,
  VerificationStatusSchema,
  type ListingType,
} from '../enums.js';
import {
  GeoPointSchema,
  GeoPolygonSchema,
  InrAmountSchema,
  type LocalizedText,
} from '../envelopes.js';
import { ErrorCodeSchema } from '../errors.js';
import { ModeSummaryDtoSchema, type ModeSummaryDto } from './modes.js';

// ============================================================================
// Phase 3 Modes & Category Schemas (`fashion`, `hobbies`, `pets`, `commercial`,
// `free`), Batch Listing Drafts (`<= 50`), Per-Client MCP Approval Policies,
// Seller Funnel Analytics & Tokenized `GOVT_ID` KYC DTOs
// (00 §4.1, 01 §8.3, 01 §18 PCC-04/05, 04 §2.5, 04 §2.9, 04 §2.12, 10 §12.4)
// ============================================================================

export const Phase3ModeKeySchema = z.enum(PHASE3_MODE_KEYS);
export type Phase3ModeKey = z.infer<typeof Phase3ModeKeySchema>;
export const Phase3ModeKey = Phase3ModeKeySchema.enum;

export const PHASE3_CATEGORY_KEYS = [
  // fashion (7)
  'fashion.mens',
  'fashion.womens',
  'fashion.kids',
  'fashion.footwear',
  'fashion.watches',
  'fashion.bags_accessories',
  'fashion.ethnic_bridal',
  // hobbies (6)
  'hobbies.books',
  'hobbies.musical_instruments',
  'hobbies.sports_fitness',
  'hobbies.cycles_outdoor',
  'hobbies.art_collectibles',
  'hobbies.board_games',
  // pets (6)
  'pets.dogs',
  'pets.cats',
  'pets.fish_aquarium',
  'pets.birds_legal',
  'pets.food_accessories',
  'pets.adoption',
  // commercial (6)
  'commercial.machinery',
  'commercial.restaurant_kitchen',
  'commercial.medical_clinic',
  'commercial.office_pos',
  'commercial.agricultural',
  'commercial.wholesale_lot',
  // free (6)
  'free.household',
  'free.books_study',
  'free.electronics',
  'free.furniture',
  'free.kids_baby',
  'free.moving_out',
] as const;

export const Phase3CategoryKeySchema = z.enum(PHASE3_CATEGORY_KEYS);
export type Phase3CategoryKey = z.infer<typeof Phase3CategoryKeySchema>;
export const Phase3CategoryKey = Phase3CategoryKeySchema.enum;

export const MIN_PET_AGE_WEEKS = 8;
export const MAX_PET_AGE_WEEKS = 1500;
export const MAX_BATCH_LISTING_DRAFTS = 50;
export const PRO_ACTIVE_LISTINGS_CAP = 200;

// ============================================================================
// 1. Canonical Phase 3 Mode Definitions (`00 §4.1`, `01 §8.3`)
// ============================================================================

export const PHASE3_MODE_DEFINITIONS: readonly ModeSummaryDto[] = Object.freeze(
  [
    ModeSummaryDtoSchema.parse({
      key: 'fashion',
      name: 'Fashion & Lifestyle',
      names: { en: 'Fashion & Lifestyle', ml: 'ഫാഷൻ' },
      themePrimary: '#DB2777',
      iconKey: 'checkroom',
      defaultRadiusKm: 5,
      displayOrder: 6,
      enabled: true,
      isVirtual: false,
    }),
    ModeSummaryDtoSchema.parse({
      key: 'hobbies',
      name: 'Hobbies, Books & Sports',
      names: { en: 'Hobbies, Books & Sports', ml: 'ഹോബികൾ' },
      themePrimary: '#0D9488',
      iconKey: 'sports_cricket',
      defaultRadiusKm: 10,
      displayOrder: 7,
      enabled: true,
      isVirtual: false,
    }),
    ModeSummaryDtoSchema.parse({
      key: 'pets',
      name: 'Pets & Supplies',
      names: { en: 'Pets & Supplies', ml: 'വളർത്തുമൃഗങ്ങൾ' },
      themePrimary: '#D97706',
      iconKey: 'pets',
      defaultRadiusKm: 15,
      displayOrder: 8,
      enabled: true,
      isVirtual: false,
    }),
    ModeSummaryDtoSchema.parse({
      key: 'commercial',
      name: 'Commercial & Industrial',
      names: { en: 'Commercial & Industrial', ml: 'വ്യാവസായികം' },
      themePrimary: '#475569',
      iconKey: 'precision_manufacturing',
      defaultRadiusKm: 25,
      displayOrder: 9,
      enabled: true,
      isVirtual: false,
    }),
    ModeSummaryDtoSchema.parse({
      key: 'free',
      name: 'Free & Giveaway',
      names: { en: 'Free & Giveaway', ml: 'സൗജന്യം' },
      themePrimary: '#16A34A',
      iconKey: 'redeem',
      defaultRadiusKm: 3,
      displayOrder: 10,
      enabled: true,
      isVirtual: false,
    }),
  ],
);

// ============================================================================
// 2. Canonical Phase 3 Category Schemas (`01 §8.3`, `CategorySchemaDto`)
// ============================================================================

function opt(value: string, en: string, ml: string): CategoryFieldOption {
  return { value, label: { en, ml } };
}

function deriveFacets(
  fields: readonly CategoryFieldDef[],
): CategoryFacetConfig[] {
  const facets: CategoryFacetConfig[] = [];
  for (const field of fields) {
    if (field.facetConfig) {
      facets.push({
        fieldKey: field.key,
        ...field.facetConfig,
      });
    }
  }
  return facets.sort((a, b) => a.priority - b.priority);
}

const PICKUP_SIZE_OPTIONS: CategoryFieldOption[] = [
  opt('small', 'Small (Bag / Backpack)', 'ചെറുത് (ബാഗ്)'),
  opt('medium', 'Medium (Two-Wheeler / Car Trunk)', 'ഇടത്തരം (സ്കൂട്ടർ / കാർ)'),
  opt('large', 'Large (SUV / Auto-Rickshaw)', 'വലുത് (ഓട്ടോ / SUV)'),
  opt('xl', 'XL (Mini-Truck / Mover)', 'വളരെ വലുത് (മിനി ട്രക്ക്)'),
];

function buildP3CategorySchema(params: {
  categoryKey: Phase3CategoryKey;
  modeKey: Phase3ModeKey;
  name: LocalizedText;
  allowedListingTypes: ListingType[];
  requiresCondition: boolean;
  iconKey: string;
  fields: CategoryFieldDef[];
  cardSlots: CategoryCardSlot[];
}): CategorySchemaDto {
  const fieldKeys = params.fields.map((f) => f.key);
  return CategorySchemaDtoSchema.parse({
    categoryKey: params.categoryKey,
    modeKey: params.modeKey,
    schemaVersion: 1,
    name: params.name,
    allowedListingTypes: params.allowedListingTypes,
    requiresCondition: params.requiresCondition,
    supportsBoundary: false,
    fields: params.fields,
    facets: deriveFacets(params.fields),
    cardSlots: params.cardSlots,
    detailSections: [
      {
        id: 'specifications',
        title: { en: 'Details & Specifications', ml: 'വിവരങ്ങൾ' },
        fieldKeys,
      },
    ],
    sellSteps: [
      {
        stepKey: 'details',
        title: { en: 'Item Details', ml: 'ഇനത്തിന്റെ വിവരങ്ങൾ' },
        fieldKeys,
      },
    ],
    mapPinTemplate: {
      iconKey: params.iconKey,
      badgeFieldKey: params.cardSlots[0]?.fieldKey ?? null,
      showBoundary: false,
    },
  });
}

function createFashionFields(): CategoryFieldDef[] {
  return [
    {
      key: 'brand',
      type: 'string',
      label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
      requiredForPublish: true,
      validation: { minLength: 1, maxLength: 80 },
      facetConfig: { filterType: 'exact', priority: 1, quickChip: true },
      cardSlot: 1,
      uiHint: { widget: 'text', group: 'specs' },
    },
    {
      key: 'size',
      type: 'string',
      label: { en: 'Size', ml: 'സൈസ്' },
      requiredForPublish: true,
      validation: { minLength: 1, maxLength: 32 },
      facetConfig: { filterType: 'exact', priority: 2, quickChip: true },
      cardSlot: 2,
      uiHint: { widget: 'text', group: 'specs' },
    },
    {
      key: 'gender',
      type: 'enum',
      label: { en: 'Department', ml: 'വിഭാഗം' },
      requiredForPublish: true,
      options: [
        opt('men', 'Men', 'പുരുഷന്മാർ'),
        opt('women', 'Women', 'സ്ത്രീകൾ'),
        opt('unisex', 'Unisex', 'യൂണിസെക്സ്'),
        opt('kids', 'Kids', 'കുട്ടികൾ'),
      ],
      facetConfig: { filterType: 'multi_enum', priority: 3, quickChip: true },
      cardSlot: 3,
      uiHint: { widget: 'chips', group: 'specs' },
    },
    {
      key: 'material',
      type: 'string',
      label: { en: 'Material / Fabric', ml: 'മെറ്റീരിയൽ' },
      requiredForPublish: false,
      validation: { minLength: 1, maxLength: 80 },
      uiHint: { widget: 'text', group: 'specs' },
    },
    {
      key: 'color',
      type: 'string',
      label: { en: 'Color', ml: 'നിറം' },
      requiredForPublish: false,
      validation: { minLength: 1, maxLength: 40 },
      uiHint: { widget: 'text', group: 'specs' },
    },
    {
      key: 'original_packaging',
      type: 'boolean',
      label: { en: 'Original Box / Tags Included', ml: 'ഒറിജിനൽ ബോക്സ് / ടാഗ് ഉണ്ട്' },
      requiredForPublish: false,
      facetConfig: { filterType: 'boolean', priority: 4, quickChip: false },
      uiHint: { widget: 'toggle', group: 'authenticity' },
    },
    {
      key: 'authenticity_declared',
      type: 'boolean',
      label: {
        en: 'Genuine Item Declaration (No Counterfeits / Replicas)',
        ml: 'യഥാർത്ഥ ഉൽപ്പന്നം (വ്യാജ പകർപ്പല്ല)',
      },
      requiredForPublish: true,
      uiHint: { widget: 'toggle', group: 'authenticity' },
    },
  ];
}

function createHobbiesFields(includeIsbn: boolean): CategoryFieldDef[] {
  const fields: CategoryFieldDef[] = [
    {
      key: 'brand_or_author',
      type: 'string',
      label: includeIsbn
        ? { en: 'Author / Publisher', ml: 'രചയിതാവ് / പ്രസാധകർ' }
        : { en: 'Brand / Maker', ml: 'ബ്രാൻഡ് / നിർമ്മാതാവ്' },
      requiredForPublish: true,
      validation: { minLength: 1, maxLength: 120 },
      facetConfig: { filterType: 'exact', priority: 1, quickChip: true },
      cardSlot: 1,
      uiHint: { widget: 'text', group: 'specs' },
    },
    {
      key: 'age_years',
      type: 'integer',
      label: { en: 'Age (Years)', ml: 'പഴക്കം (വർഷം)' },
      unit: { key: 'years', en: 'yrs', ml: 'വർഷം' },
      requiredForPublish: true,
      validation: { min: 0, max: 100 },
      facetConfig: { filterType: 'range', priority: 2, quickChip: false },
      cardSlot: 2,
      uiHint: { widget: 'number', group: 'specs' },
    },
    {
      key: 'edition',
      type: 'string',
      label: { en: 'Model / Edition', ml: 'മോഡൽ / പതിപ്പ്' },
      requiredForPublish: false,
      validation: { minLength: 1, maxLength: 80 },
      uiHint: { widget: 'text', group: 'specs' },
    },
    {
      key: 'pickup_size',
      type: 'enum',
      label: { en: 'Pickup Size', ml: 'പിക്കപ്പ് വലുപ്പം' },
      requiredForPublish: false,
      options: PICKUP_SIZE_OPTIONS,
      facetConfig: { filterType: 'multi_enum', priority: 3, quickChip: false },
      cardSlot: 3,
      uiHint: { widget: 'chips', group: 'logistics' },
    },
  ];
  if (includeIsbn) {
    fields.push({
      key: 'isbn',
      type: 'string',
      label: { en: 'ISBN', ml: 'ISBN നമ്പർ' },
      requiredForPublish: false,
      validation: { minLength: 10, maxLength: 17, pattern: '^[0-9Xx\\-]{10,17}$' },
      uiHint: { widget: 'text', group: 'specs' },
    });
  }
  return fields;
}

function createLivePetFields(defaultAdoptionOnly: boolean): CategoryFieldDef[] {
  return [
    {
      key: 'species',
      type: 'enum',
      label: { en: 'Domestic Species', ml: 'വളർത്തുമൃഗ വിഭാഗം' },
      requiredForPublish: true,
      options: [
        opt('dog', 'Dog', 'നായ'),
        opt('cat', 'Cat', 'പൂച്ച'),
        opt('ornamental_fish', 'Ornamental Aquarium Fish', 'അലങ്കാര മത്സ്യം'),
        opt('legal_captive_bird', 'Legal Non-Native Pet Bird', 'അനുവദനീയമായ വളർത്തുപക്ഷി'),
        opt('other_domestic', 'Other Legal Domestic Pet', 'മറ്റ് വളർത്തുമൃഗം'),
      ],
      facetConfig: { filterType: 'multi_enum', priority: 1, quickChip: true },
      cardSlot: 1,
      uiHint: { widget: 'chips', group: 'animal' },
    },
    {
      key: 'breed',
      type: 'string',
      label: { en: 'Breed / Variety', ml: 'ഇനം (Breed)' },
      requiredForPublish: true,
      validation: { minLength: 2, maxLength: 80 },
      facetConfig: { filterType: 'exact', priority: 2, quickChip: true },
      uiHint: { widget: 'text', group: 'animal' },
    },
    {
      key: 'age_weeks',
      type: 'integer',
      label: { en: 'Age (Weeks, minimum 8 weeks)', ml: 'പ്രായം (ആഴ്ചകൾ — കുറഞ്ഞത് 8 ആഴ്ച)' },
      unit: { key: 'weeks', en: 'weeks', ml: 'ആഴ്ചകൾ' },
      requiredForPublish: true,
      validation: { min: MIN_PET_AGE_WEEKS, max: MAX_PET_AGE_WEEKS },
      facetConfig: { filterType: 'range', priority: 3, quickChip: false },
      cardSlot: 2,
      uiHint: { widget: 'number', group: 'animal' },
    },
    {
      key: 'vaccinated',
      type: 'boolean',
      label: { en: 'Vaccinated', ml: 'വാക്സിനേഷൻ എടുത്തത്' },
      requiredForPublish: true,
      facetConfig: { filterType: 'boolean', priority: 4, quickChip: true },
      cardSlot: 3,
      uiHint: { widget: 'toggle', group: 'health' },
    },
    {
      key: 'dewormed',
      type: 'boolean',
      label: { en: 'Dewormed', ml: 'വിരമരുന്ന് നൽകിയത്' },
      requiredForPublish: false,
      uiHint: { widget: 'toggle', group: 'health' },
    },
    {
      key: 'is_adoption',
      type: 'boolean',
      label: { en: 'Free Adoption / Rehoming', ml: 'സൗജന്യ ദത്തെടുക്കൽ' },
      requiredForPublish: true,
      facetConfig: { filterType: 'boolean', priority: 5, quickChip: defaultAdoptionOnly },
      uiHint: { widget: 'toggle', group: 'compliance' },
    },
    {
      key: 'non_wildlife_declaration',
      type: 'boolean',
      label: {
        en: 'Non-Wildlife Declaration (Not protected under Wildlife Protection Act, 1972)',
        ml: 'വന്യജീവി സംരക്ഷണ നിയമപ്രകാരം നിരോധിച്ച ജീവിയല്ലെന്ന് സാക്ഷ്യപ്പെടുത്തുന്നു',
      },
      requiredForPublish: true,
      uiHint: { widget: 'toggle', group: 'compliance' },
    },
    {
      key: 'gender',
      type: 'enum',
      label: { en: 'Gender', ml: 'ലിംഗം' },
      requiredForPublish: false,
      options: [
        opt('male', 'Male', 'ആൺ'),
        opt('female', 'Female', 'പെൺ'),
        opt('pair', 'Pair', 'ജോഡി'),
        opt('unknown', 'Unknown', 'അറിയില്ല'),
      ],
      uiHint: { widget: 'chips', group: 'animal' },
    },
    {
      key: 'license_or_registration',
      type: 'string',
      label: { en: 'Municipal / Kennel Registration ID', ml: 'രജിസ്ട്രേഷൻ നമ്പർ' },
      requiredForPublish: false,
      validation: { minLength: 2, maxLength: 80 },
      uiHint: { widget: 'text', group: 'compliance' },
    },
  ];
}

function createPetSuppliesFields(): CategoryFieldDef[] {
  return [
    {
      key: 'target_species',
      type: 'enum',
      label: { en: 'For Pet Type', ml: 'ഏത് വളർത്തുമൃഗത്തിന്' },
      requiredForPublish: true,
      options: [
        opt('dog', 'Dogs', 'നായകൾ'),
        opt('cat', 'Cats', 'പൂച്ചകൾ'),
        opt('fish', 'Aquarium / Fish', 'അക്വേറിയം / മത്സ്യം'),
        opt('bird', 'Pet Birds', 'വളർത്തുപക്ഷികൾ'),
        opt('all_pets', 'Multiple / General', 'എല്ലാം'),
      ],
      facetConfig: { filterType: 'multi_enum', priority: 1, quickChip: true },
      cardSlot: 1,
      uiHint: { widget: 'chips', group: 'specs' },
    },
    {
      key: 'brand',
      type: 'string',
      label: { en: 'Brand', ml: 'ബ്രാൻഡ്' },
      requiredForPublish: true,
      validation: { minLength: 1, maxLength: 80 },
      cardSlot: 2,
      uiHint: { widget: 'text', group: 'specs' },
    },
    {
      key: 'pickup_size',
      type: 'enum',
      label: { en: 'Pickup Size', ml: 'പിക്കപ്പ് വലുപ്പം' },
      requiredForPublish: false,
      options: PICKUP_SIZE_OPTIONS,
      cardSlot: 3,
      uiHint: { widget: 'chips', group: 'logistics' },
    },
    {
      key: 'non_wildlife_declaration',
      type: 'boolean',
      label: {
        en: 'Contains Zero Prohibited Wildlife Traps or Animal Parts',
        ml: 'നിരോധിത വന്യജീവി ഉൽപ്പന്നങ്ങളോ കെണികളോ ഉൾപ്പെട്ടിട്ടില്ല',
      },
      requiredForPublish: true,
      uiHint: { widget: 'toggle', group: 'compliance' },
    },
  ];
}

function createCommercialFields(): CategoryFieldDef[] {
  return [
    {
      key: 'brand',
      type: 'string',
      label: { en: 'Brand / Manufacturer', ml: 'ബ്രാൻഡ് / നിർമ്മാതാവ്' },
      requiredForPublish: true,
      validation: { minLength: 1, maxLength: 80 },
      facetConfig: { filterType: 'exact', priority: 1, quickChip: true },
      cardSlot: 1,
      uiHint: { widget: 'text', group: 'specs' },
    },
    {
      key: 'model',
      type: 'string',
      label: { en: 'Model / Capacity Spec', ml: 'മോഡൽ / ശേഷി' },
      requiredForPublish: true,
      validation: { minLength: 1, maxLength: 100 },
      uiHint: { widget: 'text', group: 'specs' },
    },
    {
      key: 'year',
      type: 'integer',
      label: { en: 'Manufacture Year', ml: 'നിർമ്മാണ വർഷം' },
      requiredForPublish: true,
      validation: { min: 1980, max: 2035 },
      facetConfig: { filterType: 'range', priority: 2, quickChip: false },
      cardSlot: 2,
      uiHint: { widget: 'number', group: 'specs' },
    },
    {
      key: 'pickup_size',
      type: 'enum',
      label: { en: 'Pickup / Freight Size', ml: 'പിക്കപ്പ് വലുപ്പം' },
      requiredForPublish: true,
      options: PICKUP_SIZE_OPTIONS,
      facetConfig: { filterType: 'multi_enum', priority: 3, quickChip: true },
      cardSlot: 3,
      uiHint: { widget: 'chips', group: 'logistics' },
    },
    {
      key: 'hours_used',
      type: 'integer',
      label: { en: 'Operating Hours', ml: 'പ്രവർത്തന മണിക്കൂർ' },
      unit: { key: 'hours', en: 'hrs', ml: 'മണിക്കൂർ' },
      requiredForPublish: false,
      validation: { min: 0, max: 200_000 },
      uiHint: { widget: 'number', group: 'specs' },
    },
    {
      key: 'power_phase',
      type: 'enum',
      label: { en: 'Power Supply', ml: 'വൈദ്യുതി ഫേസ്' },
      requiredForPublish: false,
      options: [
        opt('single', 'Single Phase', 'സിംഗിൾ ഫേസ്'),
        opt('three', 'Three Phase', 'ത്രീ ഫേസ്'),
        opt('manual_fuel', 'Manual / Fuel / Non-Electric', 'ഇന്ധനം / മാനുവൽ'),
      ],
      uiHint: { widget: 'chips', group: 'specs' },
    },
    {
      key: 'gst_invoice_available',
      type: 'boolean',
      label: { en: 'GST Tax Invoice Available', ml: 'GST ബിൽ ലഭ്യമാണ്' },
      requiredForPublish: false,
      facetConfig: { filterType: 'boolean', priority: 4, quickChip: true },
      uiHint: { widget: 'toggle', group: 'commercial' },
    },
  ];
}

function createWholesaleLotFields(): CategoryFieldDef[] {
  return [
    ...createCommercialFields(),
    {
      key: 'lot_quantity',
      type: 'integer',
      label: { en: 'Total Lot Quantity (Units)', ml: 'ആകെ എണ്ണം (Quantity)' },
      requiredForPublish: false,
      validation: { min: 1, max: 1_000_000 },
      facetConfig: { filterType: 'range', priority: 5, quickChip: false },
      uiHint: { widget: 'number', group: 'commercial' },
    },
    {
      key: 'lot_unit',
      type: 'enum',
      label: { en: 'Quantity Unit', ml: 'യൂണിറ്റ്' },
      requiredForPublish: false,
      options: [
        opt('unit', 'Units', 'യൂണിറ്റ്'),
        opt('piece', 'Pieces', 'എണ്ണം (Pieces)'),
        opt('pack', 'Packs', 'പായ്ക്ക്'),
        opt('box', 'Boxes / Cartons', 'ബോക്സ്'),
        opt('kg', 'Kilograms (kg)', 'കിലോഗ്രാം'),
        opt('ton', 'Tons', 'ടൺ'),
        opt('litre', 'Litres', 'ലിറ്റർ'),
        opt('meter', 'Meters', 'മീറ്റർ'),
      ],
      uiHint: { widget: 'chips', group: 'commercial' },
    },
  ];
}

function createFreeGiveawayFields(): CategoryFieldDef[] {
  return [
    {
      key: 'item_category_tag',
      type: 'string',
      label: { en: 'Item Type', ml: 'ഇനത്തിന്റെ തരം' },
      requiredForPublish: true,
      validation: { minLength: 2, maxLength: 60 },
      facetConfig: { filterType: 'exact', priority: 1, quickChip: true },
      cardSlot: 1,
      uiHint: { widget: 'text', group: 'specs' },
    },
    {
      key: 'pickup_size',
      type: 'enum',
      label: { en: 'Pickup Size', ml: 'പിക്കപ്പ് വലുപ്പം' },
      requiredForPublish: true,
      options: PICKUP_SIZE_OPTIONS,
      facetConfig: { filterType: 'multi_enum', priority: 2, quickChip: true },
      cardSlot: 2,
      uiHint: { widget: 'chips', group: 'logistics' },
    },
    {
      key: 'pickup_by',
      type: 'date',
      label: { en: 'Collect By Date', ml: 'ശേഖരിക്കേണ്ട അവസാന തീയതി' },
      requiredForPublish: true,
      cardSlot: 3,
      uiHint: { widget: 'date', group: 'logistics' },
    },
    {
      key: 'assembly_required',
      type: 'boolean',
      label: { en: 'Disassembly / Reassembly Needed', ml: 'അഴിച്ചെടുക്കേണ്ടതുണ്ട്' },
      requiredForPublish: false,
      uiHint: { widget: 'toggle', group: 'logistics' },
    },
  ];
}

const FASHION_CARD_SLOTS: CategoryCardSlot[] = [
  { slot: 1, fieldKey: 'brand', formatTemplate: { en: '{value}', ml: '{value}' } },
  { slot: 2, fieldKey: 'size', formatTemplate: { en: 'Size {value}', ml: 'സൈസ് {value}' } },
  { slot: 3, fieldKey: 'gender', formatTemplate: { en: '{value}', ml: '{value}' } },
];

const HOBBIES_CARD_SLOTS: CategoryCardSlot[] = [
  { slot: 1, fieldKey: 'brand_or_author', formatTemplate: { en: '{value}', ml: '{value}' } },
  { slot: 2, fieldKey: 'age_years', formatTemplate: { en: '{value} yrs', ml: '{value} വർഷം' } },
  { slot: 3, fieldKey: 'pickup_size', formatTemplate: { en: 'Pickup: {value}', ml: 'പിക്കപ്പ്: {value}' } },
];

const LIVE_PET_CARD_SLOTS: CategoryCardSlot[] = [
  { slot: 1, fieldKey: 'species', formatTemplate: { en: '{value}', ml: '{value}' } },
  { slot: 2, fieldKey: 'age_weeks', formatTemplate: { en: '{value} wks', ml: '{value} ആഴ്ച' } },
  { slot: 3, fieldKey: 'vaccinated', formatTemplate: { en: 'Vaccinated: {value}', ml: 'വാക്സിൻ: {value}' } },
];

const PET_SUPPLIES_CARD_SLOTS: CategoryCardSlot[] = [
  { slot: 1, fieldKey: 'target_species', formatTemplate: { en: '{value}', ml: '{value}' } },
  { slot: 2, fieldKey: 'brand', formatTemplate: { en: '{value}', ml: '{value}' } },
  { slot: 3, fieldKey: 'pickup_size', formatTemplate: { en: 'Pickup: {value}', ml: 'പിക്കപ്പ്: {value}' } },
];

const COMMERCIAL_CARD_SLOTS: CategoryCardSlot[] = [
  { slot: 1, fieldKey: 'brand', formatTemplate: { en: '{value}', ml: '{value}' } },
  { slot: 2, fieldKey: 'year', formatTemplate: { en: '{value}', ml: '{value}' } },
  { slot: 3, fieldKey: 'pickup_size', formatTemplate: { en: 'Pickup: {value}', ml: 'പിക്കപ്പ്: {value}' } },
];

const FREE_CARD_SLOTS: CategoryCardSlot[] = [
  { slot: 1, fieldKey: 'item_category_tag', formatTemplate: { en: '{value}', ml: '{value}' } },
  { slot: 2, fieldKey: 'pickup_size', formatTemplate: { en: 'Pickup: {value}', ml: 'പിക്കപ്പ്: {value}' } },
  { slot: 3, fieldKey: 'pickup_by', formatTemplate: { en: 'By {value}', ml: '{value}-നകം' } },
];

export const PHASE3_CATEGORY_SCHEMA_LIST: readonly CategorySchemaDto[] =
  Object.freeze([
    // fashion (7)
    buildP3CategorySchema({
      categoryKey: 'fashion.mens',
      modeKey: 'fashion',
      name: { en: "Men's Clothing", ml: 'പുരുഷന്മാരുടെ വസ്ത്രങ്ങൾ' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'checkroom',
      fields: createFashionFields(),
      cardSlots: FASHION_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'fashion.womens',
      modeKey: 'fashion',
      name: { en: "Women's Clothing", ml: 'സ്ത്രീകളുടെ വസ്ത്രങ്ങൾ' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'checkroom',
      fields: createFashionFields(),
      cardSlots: FASHION_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'fashion.kids',
      modeKey: 'fashion',
      name: { en: 'Kids & Baby Wear', ml: 'കുട്ടികളുടെ വസ്ത്രങ്ങൾ' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'child_care',
      fields: createFashionFields(),
      cardSlots: FASHION_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'fashion.footwear',
      modeKey: 'fashion',
      name: { en: 'Footwear & Sneakers', ml: 'ചെരുപ്പുകളും ഷൂസും' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'steps',
      fields: createFashionFields(),
      cardSlots: FASHION_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'fashion.watches',
      modeKey: 'fashion',
      name: { en: 'Watches', ml: 'വാച്ചുകൾ' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'watch',
      fields: createFashionFields(),
      cardSlots: FASHION_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'fashion.bags_accessories',
      modeKey: 'fashion',
      name: { en: 'Bags, Luggage & Accessories', ml: 'ബാഗുകളും ആക്സസറികളും' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'shopping_bag',
      fields: createFashionFields(),
      cardSlots: FASHION_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'fashion.ethnic_bridal',
      modeKey: 'fashion',
      name: { en: 'Ethnic & Occasion Wear', ml: 'പരമ്പരാഗത / വിവാഹ വസ്ത്രങ്ങൾ' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'auto_awesome',
      fields: createFashionFields(),
      cardSlots: FASHION_CARD_SLOTS,
    }),

    // hobbies (6)
    buildP3CategorySchema({
      categoryKey: 'hobbies.books',
      modeKey: 'hobbies',
      name: { en: 'Books & Textbooks', ml: 'പുസ്തകങ്ങൾ' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'menu_book',
      fields: createHobbiesFields(true),
      cardSlots: HOBBIES_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'hobbies.musical_instruments',
      modeKey: 'hobbies',
      name: { en: 'Musical Instruments', ml: 'സംഗീത ഉപകരണങ്ങൾ' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'piano',
      fields: createHobbiesFields(false),
      cardSlots: HOBBIES_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'hobbies.sports_fitness',
      modeKey: 'hobbies',
      name: { en: 'Sports & Gym Equipment', ml: 'സ്പോർട്സ് & ജിം ഉപകരണങ്ങൾ' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'fitness_center',
      fields: createHobbiesFields(false),
      cardSlots: HOBBIES_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'hobbies.cycles_outdoor',
      modeKey: 'hobbies',
      name: { en: 'Outdoor, Camping & Trekking', ml: 'ഔട്ട്ഡോർ & ക്യാമ്പിംഗ്' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'hiking',
      fields: createHobbiesFields(false),
      cardSlots: HOBBIES_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'hobbies.art_collectibles',
      modeKey: 'hobbies',
      name: { en: 'Art, Craft & Collectibles', ml: 'കലയും ശേഖരങ്ങളും' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'palette',
      fields: createHobbiesFields(false),
      cardSlots: HOBBIES_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'hobbies.board_games',
      modeKey: 'hobbies',
      name: { en: 'Board Games, Toys & Puzzles', ml: 'ബോർഡ് ഗെയിമുകളും കളിപ്പാട്ടങ്ങളും' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'extension',
      fields: createHobbiesFields(false),
      cardSlots: HOBBIES_CARD_SLOTS,
    }),

    // pets (6) — strict age_weeks >= 8 & non_wildlife_declaration
    buildP3CategorySchema({
      categoryKey: 'pets.dogs',
      modeKey: 'pets',
      name: { en: 'Dogs & Puppies (>= 8 Weeks)', ml: 'നായ്ക്കൾ (കുറഞ്ഞത് 8 ആഴ്ച)' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: false,
      iconKey: 'pets',
      fields: createLivePetFields(false),
      cardSlots: LIVE_PET_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'pets.cats',
      modeKey: 'pets',
      name: { en: 'Cats & Kittens (>= 8 Weeks)', ml: 'പൂച്ചകൾ (കുറഞ്ഞത് 8 ആഴ്ച)' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: false,
      iconKey: 'pets',
      fields: createLivePetFields(false),
      cardSlots: LIVE_PET_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'pets.fish_aquarium',
      modeKey: 'pets',
      name: { en: 'Ornamental Fish & Aquariums', ml: 'അലങ്കാര മത്സ്യങ്ങളും അക്വേറിയവും' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: false,
      iconKey: 'set_meal',
      fields: createLivePetFields(false),
      cardSlots: LIVE_PET_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'pets.birds_legal',
      modeKey: 'pets',
      name: { en: 'Legal Non-Native Pet Birds', ml: 'അനുവദനീയമായ വളർത്തുപക്ഷികൾ' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: false,
      iconKey: 'flutter_dash',
      fields: createLivePetFields(false),
      cardSlots: LIVE_PET_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'pets.food_accessories',
      modeKey: 'pets',
      name: { en: 'Pet Food, Crates & Accessories', ml: 'പെറ്റ് ഫുഡും ആക്സസറികളും' },
      allowedListingTypes: ['SALE', 'GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'inventory_2',
      fields: createPetSuppliesFields(),
      cardSlots: PET_SUPPLIES_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'pets.adoption',
      modeKey: 'pets',
      name: { en: 'Free Pet Adoption & Rehoming', ml: 'സൗജന്യ വളർത്തുമൃഗ ദത്തെടുക്കൽ' },
      allowedListingTypes: ['GIVEAWAY'],
      requiresCondition: false,
      iconKey: 'volunteer_activism',
      fields: createLivePetFields(true),
      cardSlots: LIVE_PET_CARD_SLOTS,
    }),

    // commercial (6)
    buildP3CategorySchema({
      categoryKey: 'commercial.machinery',
      modeKey: 'commercial',
      name: { en: 'Industrial Machinery & Tools', ml: 'വ്യാവസായിക യന്ത്രങ്ങൾ' },
      allowedListingTypes: ['SALE', 'RENT'],
      requiresCondition: true,
      iconKey: 'precision_manufacturing',
      fields: createCommercialFields(),
      cardSlots: COMMERCIAL_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'commercial.restaurant_kitchen',
      modeKey: 'commercial',
      name: { en: 'Restaurant, Bakery & Cafe Equipment', ml: 'ഹോട്ടൽ & ബേക്കറി ഉപകരണങ്ങൾ' },
      allowedListingTypes: ['SALE', 'RENT'],
      requiresCondition: true,
      iconKey: 'restaurant',
      fields: createCommercialFields(),
      cardSlots: COMMERCIAL_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'commercial.medical_clinic',
      modeKey: 'commercial',
      name: { en: 'Non-Restricted Clinic & Lab Furniture', ml: 'ക്ലിനിക്ക് & ലാബ് ഉപകരണങ്ങൾ' },
      allowedListingTypes: ['SALE'],
      requiresCondition: true,
      iconKey: 'medical_services',
      fields: createCommercialFields(),
      cardSlots: COMMERCIAL_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'commercial.office_pos',
      modeKey: 'commercial',
      name: { en: 'Retail POS, Racks & Shop Fittings', ml: 'കട ഫിറ്റിംഗുകളും ബില്ലിംഗ് ഉപകരണങ്ങളും' },
      allowedListingTypes: ['SALE'],
      requiresCondition: true,
      iconKey: 'point_of_sale',
      fields: createCommercialFields(),
      cardSlots: COMMERCIAL_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'commercial.agricultural',
      modeKey: 'commercial',
      name: { en: 'Agricultural & Farm Equipment', ml: 'കാർഷിക ഉപകരണങ്ങൾ' },
      allowedListingTypes: ['SALE', 'RENT'],
      requiresCondition: true,
      iconKey: 'agriculture',
      fields: createCommercialFields(),
      cardSlots: COMMERCIAL_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'commercial.wholesale_lot',
      modeKey: 'commercial',
      name: { en: 'Wholesale & Clearance Lots', ml: 'മൊത്തവ്യാപാര ശേഖരം' },
      allowedListingTypes: ['SALE'],
      requiresCondition: true,
      iconKey: 'warehouse',
      fields: createWholesaleLotFields(),
      cardSlots: COMMERCIAL_CARD_SLOTS,
    }),

    // free (6) — locked GIVEAWAY (priceInr === 0)
    buildP3CategorySchema({
      categoryKey: 'free.household',
      modeKey: 'free',
      name: { en: 'Free Household Items', ml: 'സൗജന്യ വീട്ടുപകരണങ്ങൾ' },
      allowedListingTypes: ['GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'redeem',
      fields: createFreeGiveawayFields(),
      cardSlots: FREE_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'free.books_study',
      modeKey: 'free',
      name: { en: 'Free Books & Study Material', ml: 'സൗജന്യ പുസ്തകങ്ങളും പഠനസാമഗ്രികളും' },
      allowedListingTypes: ['GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'auto_stories',
      fields: createFreeGiveawayFields(),
      cardSlots: FREE_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'free.electronics',
      modeKey: 'free',
      name: { en: 'Free Electronics & Parts', ml: 'സൗജന്യ ഇലക്ട്രോണിക്സ്' },
      allowedListingTypes: ['GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'memory',
      fields: createFreeGiveawayFields(),
      cardSlots: FREE_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'free.furniture',
      modeKey: 'free',
      name: { en: 'Free Furniture', ml: 'സൗജന്യ ഫർണിച്ചർ' },
      allowedListingTypes: ['GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'weekend',
      fields: createFreeGiveawayFields(),
      cardSlots: FREE_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'free.kids_baby',
      modeKey: 'free',
      name: { en: 'Free Kids & Baby Gear', ml: 'സൗജന്യ ശിശു സാമഗ്രികൾ' },
      allowedListingTypes: ['GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'stroller',
      fields: createFreeGiveawayFields(),
      cardSlots: FREE_CARD_SLOTS,
    }),
    buildP3CategorySchema({
      categoryKey: 'free.moving_out',
      modeKey: 'free',
      name: { en: 'Free Moving-Out Giveaways', ml: 'വീട് മാറുമ്പോൾ സൗജന്യമായി നൽകുന്നവ' },
      allowedListingTypes: ['GIVEAWAY'],
      requiresCondition: true,
      iconKey: 'local_shipping',
      fields: createFreeGiveawayFields(),
      cardSlots: FREE_CARD_SLOTS,
    }),
  ]);

export const PHASE3_CATEGORY_SCHEMAS: Readonly<
  Record<Phase3CategoryKey, CategorySchemaDto>
> = Object.freeze(
  Object.fromEntries(
    PHASE3_CATEGORY_SCHEMA_LIST.map((s) => [s.categoryKey, s]),
  ) as Record<Phase3CategoryKey, CategorySchemaDto>,
);

// ============================================================================
// 3. Batch Listing Draft DTOs (`POST /v1/listings/batch-draft` — capped <= 50)
// ============================================================================

export const BatchListingDraftItemSchema = z
  .object({
    clientRefId: z.string().trim().min(1).max(64).optional(),
    categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
    listingType: ListingTypeSchema.default('SALE'),
    title: z.string().trim().min(5).max(120).optional(),
    description: z.string().trim().max(4000).optional(),
    priceInr: InrAmountSchema.optional(),
    negotiable: z.boolean().default(true),
    condition: ItemConditionSchema.nullable().optional(),
    openToExchange: z.boolean().default(false),
    attributes: z.record(z.string(), z.unknown()).default({}),
    location: GeoPointSchema,
    locationPrecision: LocationPrecisionSchema.default('APPROXIMATE'),
    boundary: GeoPolygonSchema.nullable().optional(),
    localityId: z.string().uuid().optional(),
    mediaIds: z.array(z.string().uuid()).max(16).optional(),
  })
  .superRefine((item, ctx) => {
    if (
      item.categoryKey.startsWith('real_estate.') &&
      item.condition !== undefined &&
      item.condition !== null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['condition'],
        message: 'condition must be null for real_estate.* listings',
      });
    }
    if (
      item.categoryKey.startsWith('free.') &&
      item.listingType !== 'GIVEAWAY'
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['listingType'],
        message: 'free.* listings must set listingType to GIVEAWAY',
      });
    }
    if (
      item.listingType === 'GIVEAWAY' &&
      item.priceInr !== undefined &&
      item.priceInr !== 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['priceInr'],
        message: 'GIVEAWAY listings must have priceInr === 0',
      });
    }
  });
export type BatchListingDraftItem = z.infer<typeof BatchListingDraftItemSchema>;

export const BatchDraftSourceSchema = z.enum([
  'CSV_IMPORT',
  'MCP_BATCH',
  'DEALER_API',
]);
export type BatchDraftSource = z.infer<typeof BatchDraftSourceSchema>;
export const BatchDraftSource = BatchDraftSourceSchema.enum;

export const BatchCreateListingDraftsRequestSchema = z.object({
  items: z
    .array(BatchListingDraftItemSchema)
    .min(1)
    .max(MAX_BATCH_LISTING_DRAFTS),
  source: BatchDraftSourceSchema.default('CSV_IMPORT').optional(),
});
export type BatchCreateListingDraftsRequest = z.infer<
  typeof BatchCreateListingDraftsRequestSchema
>;

export const BatchDraftCreatedItemDtoSchema = z.object({
  index: z.number().int().min(0).max(MAX_BATCH_LISTING_DRAFTS - 1),
  clientRefId: z.string().min(1).max(64).nullable().optional(),
  listingId: z.string().uuid(),
  publicCode: z.string().min(1),
  categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
  status: z.literal('DRAFT').default('DRAFT'),
});
export type BatchDraftCreatedItemDto = z.infer<
  typeof BatchDraftCreatedItemDtoSchema
>;

export const BatchDraftRowErrorDtoSchema = z.object({
  index: z.number().int().min(0).max(MAX_BATCH_LISTING_DRAFTS - 1),
  clientRefId: z.string().min(1).max(64).nullable().optional(),
  code: ErrorCodeSchema,
  message: z.string().min(1),
});
export type BatchDraftRowErrorDto = z.infer<typeof BatchDraftRowErrorDtoSchema>;

export const BatchCreateListingDraftsResponseSchema = z.object({
  createdCount: z.number().int().min(0).max(MAX_BATCH_LISTING_DRAFTS),
  failedCount: z.number().int().min(0).max(MAX_BATCH_LISTING_DRAFTS).default(0),
  created: z
    .array(BatchDraftCreatedItemDtoSchema)
    .max(MAX_BATCH_LISTING_DRAFTS),
  errors: z
    .array(BatchDraftRowErrorDtoSchema)
    .max(MAX_BATCH_LISTING_DRAFTS)
    .default([]),
});
export type BatchCreateListingDraftsResponse = z.infer<
  typeof BatchCreateListingDraftsResponseSchema
>;

// ============================================================================
// 4. Per-Client MCP Approval Policy DTOs (`PATCH /v1/me/mcp-clients/:id`)
// ============================================================================

export const McpClientApprovalRuleSchema = z.enum([
  'ALWAYS_ASK',
  'ALLOW_LOW_RISK',
  'NEVER_ALLOW',
]);
export type McpClientApprovalRule = z.infer<typeof McpClientApprovalRuleSchema>;
export const McpClientApprovalRule = McpClientApprovalRuleSchema.enum;

export const LOW_RISK_AGENT_ACTION_KINDS = [
  'RENEW_LISTING',
  'ASK_QUESTION',
] as const;

export const McpClientPolicyDtoSchema = z.object({
  clientId: z.string().min(4).max(128),
  clientName: z.string().min(1).max(100),
  defaultRule: McpClientApprovalRuleSchema,
  kindOverrides: z
    .record(AgentActionKindSchema, McpClientApprovalRuleSchema)
    .default({}),
  grantedScopes: z.array(McpScopeSchema).default([]),
  updatedAt: z.string().datetime(),
});
export type McpClientPolicyDto = z.infer<typeof McpClientPolicyDtoSchema>;

export const UpsertMcpClientPolicyRequestSchema = z.object({
  defaultRule: McpClientApprovalRuleSchema,
  kindOverrides: z
    .record(AgentActionKindSchema, McpClientApprovalRuleSchema)
    .default({})
    .optional(),
});
export type UpsertMcpClientPolicyRequest = z.infer<
  typeof UpsertMcpClientPolicyRequestSchema
>;

// ============================================================================
// 5. Seller Funnel Analytics DTOs (`7d | 30d | 90d`: views -> saves -> chats -> offers -> deals)
// ============================================================================

export const SellerAnalyticsWindowSchema = z.enum(['7d', '30d', '90d']);
export type SellerAnalyticsWindow = z.infer<typeof SellerAnalyticsWindowSchema>;
export const SellerAnalyticsWindow = SellerAnalyticsWindowSchema.enum;

export const SellerFunnelAnalyticsQuerySchema = z.object({
  window: SellerAnalyticsWindowSchema.default('30d'),
  mode: ModeKeySchema.optional(),
  listingId: z.string().uuid().optional(),
});
export type SellerFunnelAnalyticsQuery = z.infer<
  typeof SellerFunnelAnalyticsQuerySchema
>;

export const SellerFunnelDailyPointDtoSchema = z.object({
  date: z.string().regex(ISO_DATE_ONLY_REGEX),
  views: z.number().int().min(0),
  saves: z.number().int().min(0),
  chats: z.number().int().min(0),
  offers: z.number().int().min(0),
  deals: z.number().int().min(0),
});
export type SellerFunnelDailyPointDto = z.infer<
  typeof SellerFunnelDailyPointDtoSchema
>;

export const SellerFunnelConversionRatesDtoSchema = z.object({
  viewToSavePct: z.number().finite().min(0).max(100),
  viewToChatPct: z.number().finite().min(0).max(100),
  chatToOfferPct: z.number().finite().min(0).max(100),
  offerToDealPct: z.number().finite().min(0).max(100),
});
export type SellerFunnelConversionRatesDto = z.infer<
  typeof SellerFunnelConversionRatesDtoSchema
>;

export const SellerFunnelAnalyticsDtoSchema = z.object({
  window: SellerAnalyticsWindowSchema,
  mode: ModeKeySchema.nullable().optional(),
  views: z.number().int().min(0),
  saves: z.number().int().min(0),
  chats: z.number().int().min(0),
  offers: z.number().int().min(0),
  deals: z.number().int().min(0),
  conversionRates: SellerFunnelConversionRatesDtoSchema.optional(),
  dailySeries: z.array(SellerFunnelDailyPointDtoSchema).default([]),
  activeListingsUsed: z.number().int().min(0).optional(),
  activeListingsLimit: z.number().int().positive().optional(),
  generatedAt: z.string().datetime(),
});
export type SellerFunnelAnalyticsDto = z.infer<
  typeof SellerFunnelAnalyticsDtoSchema
>;

// ============================================================================
// 6. Tokenized `GOVT_ID` KYC Verification DTOs (`POST /v1/verification/govt-id`)
//
// DPDP & KYC SECURITY INVARIANT (`04 §2.9`, `10 §12.4`, `P3-SEC-01`):
// - Sell-Ox NEVER accepts or exposes raw Aadhaar numbers, PAN numbers, or raw
//   identity document scans.
// - Both request and status schemas use `.strict()` (rejecting any unexpected
//   `aadhaar*` / `pan*` / `documentNumber` fields) AND inspect `maskedTarget`
//   and `providerRef` to reject unmasked 12-digit Aadhaar or 10-char PAN text.
// ============================================================================

export const FORBIDDEN_RAW_GOVT_ID_KEYS = [
  'aadhaar',
  'aadhaarNumber',
  'aadhaar_number',
  'pan',
  'panNumber',
  'pan_number',
  'govtIdNumber',
  'govt_id_number',
  'documentNumber',
  'document_number',
  'rawDocument',
  'documentImageBase64',
] as const;

const RAW_AADHAAR_REGEX = /(?:^|\D)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:\D|$)/;
const RAW_PAN_REGEX = /(?:^|[^A-Za-z0-9])[A-Z]{5}[0-9]{4}[A-Z](?:$|[^A-Za-z0-9])/i;
const MASK_CHAR_REGEX = /[*X]/;

const SafeKycProviderRefSchema = z
  .string()
  .trim()
  .min(4)
  .max(128)
  .refine(
    (val) => !RAW_AADHAAR_REGEX.test(val) && !RAW_PAN_REGEX.test(val),
    'providerRef must be an opaque KYC session/reference token and must never contain raw Aadhaar or PAN numbers',
  );

const SafeMaskedGovtIdTargetSchema = z
  .string()
  .trim()
  .min(4)
  .max(64)
  .refine(
    (val) => !RAW_AADHAAR_REGEX.test(val) && !RAW_PAN_REGEX.test(val),
    'maskedTarget must never contain unmasked Aadhaar or PAN numbers',
  )
  .refine(
    (val) => MASK_CHAR_REGEX.test(val),
    "maskedTarget must be masked with '*' or 'X' characters (e.g. 'XXXX-XXXX-4210')",
  );

export const GovtIdDocumentTypeSchema = z.enum([
  'DIGILOCKER',
  'DRIVING_LICENSE',
  'PASSPORT',
]);
export type GovtIdDocumentType = z.infer<typeof GovtIdDocumentTypeSchema>;
export const GovtIdDocumentType = GovtIdDocumentTypeSchema.enum;

export const GovtIdVerificationInitRequestSchema = z
  .object({
    documentType: GovtIdDocumentTypeSchema,
    redirectReturnUrl: z.string().url(),
    consentGranted: z.literal(true).default(true).optional(),
  })
  .strict();
export type GovtIdVerificationInitRequest = z.infer<
  typeof GovtIdVerificationInitRequestSchema
>;

export const GovtIdVerificationStatusDtoSchema = z
  .object({
    verificationId: z.string().uuid(),
    type: z.literal('GOVT_ID').default('GOVT_ID'),
    documentType: GovtIdDocumentTypeSchema.optional(),
    status: VerificationStatusSchema,
    providerRef: SafeKycProviderRefSchema,
    maskedTarget: SafeMaskedGovtIdTargetSchema.nullable(),
    providerSessionUrl: z.string().url().nullable().optional(),
    verifiedAt: z.string().datetime().nullable(),
    rejectedReason: z.string().max(240).nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
  })
  .strict();
export type GovtIdVerificationStatusDto = z.infer<
  typeof GovtIdVerificationStatusDtoSchema
>;
