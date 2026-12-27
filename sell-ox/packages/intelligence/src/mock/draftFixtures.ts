import type {
  DraftQualityWarning,
  ListingDraftOutput,
} from '../provider.js';
import { KERALA_DRAFT_FIXTURES, type MockDraftTemplate } from './fixtures.js';

/**
 * Deterministic mode-specific mock listing draft fixtures (`P2-INT-01`, `P2-INT-02`, Phase 3)
 * covering all 10 canonical modes: `real_estate`, `gadgets`, `appliances`,
 * `furniture`, `motors`, `fashion`, `hobbies`, `pets`, `commercial`, and `free`.
 *
 * Each fixture provides bilingual `title`/`description`, schema-valid `attributes`,
 * explicit `confidenceMap` (aliased to `fieldConfidence` in `ListingDraftOutput`),
 * and `qualityWarnings`.
 */

export const SUPPORTED_DRAFT_MODES = [
  'real_estate',
  'gadgets',
  'appliances',
  'furniture',
  'motors',
  'fashion',
  'hobbies',
  'pets',
  'commercial',
  'free',
] as const;

export type SupportedDraftMode = (typeof SUPPORTED_DRAFT_MODES)[number];

export type Phase3DraftFixtureKey =
  | 'fashion_ethnic_bridal'
  | 'hobbies_musical_instruments'
  | 'pets_adoption'
  | 'commercial_restaurant_kitchen'
  | 'free_household';

export const PHASE3_DRAFT_FIXTURES: Readonly<Record<Phase3DraftFixtureKey, MockDraftTemplate>> =
  Object.freeze({
    fashion_ethnic_bridal: {
      suggestedCategoryKey: 'fashion.ethnic_bridal',
      categoryConfidence: 0.93,
      listingType: 'SALE',
      title: {
        en: 'Handloom Kanchipuram Silk Saree with Zari Border — Worn Once',
        ml: 'ഒരിക്കൽ മാത്രം ഉപയോഗിച്ച കൈത്തറി കാഞ്ചീപുരം പട്ടുസാരി',
      },
      description: {
        en: 'Authentic handloom silk saree in deep maroon and antique gold zari border with matching unstitched blouse piece, dry-cleaned and stored in muslin.',
        ml: 'മാച്ചിംഗ് ബ്ലൗസ് പീസോടുകൂടിയ കൈത്തറി കാഞ്ചീപുരം പട്ടുസാരി, ഡ്രൈ ക്ലീൻ ചെയ്ത മികച്ച കണ്ടീഷനിൽ.',
      },
      condition: 'LIKE_NEW',
      attributes: {
        brand: 'Nalli Silks',
        gender: 'women',
        fabric: 'silk',
        color: 'maroon',
        occasion: 'wedding',
        size: 'free_size',
      },
      fieldConfidence: {
        brand: 0.88,
        gender: 0.97,
        fabric: 0.92,
        color: 0.94,
        occasion: 0.9,
        size: 0.95,
      },
      defaultMissingRequiredKeys: [],
      detectedDefects: [],
      qualityWarnings: [] as DraftQualityWarning[],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
    hobbies_musical_instruments: {
      suggestedCategoryKey: 'hobbies.musical_instruments',
      categoryConfidence: 0.94,
      listingType: 'SALE',
      title: {
        en: 'Yamaha F310 Acoustic Guitar with Padded Gig Bag & Capo',
        ml: 'പാഡഡ് ബാഗും കാപ്പോയും സഹിതം യമഹ F310 അക്കൗസ്റ്റിക് ഗിറ്റാർ',
      },
      description: {
        en: 'Well-maintained Yamaha F310 spruce-top dreadnought acoustic guitar with fresh D’Addario strings, padded carry bag, tuner, and capo.',
        ml: 'പുതിയ സ്ട്രിംഗുകളും പാഡഡ് ബാഗും ട്യൂണറും സഹിതം നല്ല കണ്ടീഷനിലുള്ള യമഹ F310 അക്കൗസ്റ്റിക് ഗിറ്റാർ വിൽപ്പനയ്ക്ക്.',
      },
      condition: 'GOOD',
      attributes: {
        brand: 'Yamaha',
        instrument_type: 'acoustic_guitar',
        accessories_included: true,
      },
      fieldConfidence: {
        brand: 0.96,
        instrument_type: 0.95,
        accessories_included: 0.9,
      },
      defaultMissingRequiredKeys: [],
      detectedDefects: [],
      qualityWarnings: [] as DraftQualityWarning[],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
    pets_adoption: {
      suggestedCategoryKey: 'pets.adoption',
      categoryConfidence: 0.92,
      listingType: 'GIVEAWAY',
      title: {
        en: 'Healthy Vaccinated 4-Month Indie Puppy for Loving Home Adoption',
        ml: 'വാക്സിനേഷൻ എടുത്ത 4 മാസം പ്രായമുള്ള നായ്ക്കുട്ടി ദത്തെടുക്കാൻ',
      },
      description: {
        en: 'Friendly, dewormed, and first-round vaccinated Indie puppy looking for a caring family home. Adoption check and vaccination card included.',
        ml: 'ആരോഗ്യവാനായ, വാക്സിനേഷൻ കാർഡോടുകൂടിയ 4 മാസം പ്രായമുള്ള നായ്ക്കുട്ടിയെ സ്നേഹമുള്ള കുടുംബത്തിലേക്ക് സൗജന്യമായി ദത്ത് നൽകുന്നു.',
      },
      condition: 'GOOD',
      attributes: {
        species: 'dog',
        breed: 'Indian Pariah (Indie)',
        age_months: 4,
        vaccinated: true,
        non_wildlife_declaration: true,
      },
      fieldConfidence: {
        species: 0.98,
        breed: 0.89,
        age_months: 0.86,
        vaccinated: 0.91,
        non_wildlife_declaration: 0.99,
      },
      defaultMissingRequiredKeys: [],
      detectedDefects: [],
      qualityWarnings: [] as DraftQualityWarning[],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
    commercial_restaurant_kitchen: {
      suggestedCategoryKey: 'commercial.restaurant_kitchen',
      categoryConfidence: 0.93,
      listingType: 'SALE',
      title: {
        en: 'Commercial Stainless Steel 2-Deck Bakery Oven — 4 Tray Capacity',
        ml: 'കൊമേഴ്സ്യൽ സ്റ്റെയിൻലെസ് സ്റ്റീൽ 2-ഡെക്ക് ബേക്കറി ഓവൻ വിൽപ്പനയ്ക്ക്',
      },
      description: {
        en: 'Heavy-duty commercial 2-deck electric bakery oven with digital temperature controller and stainless steel body, lightly used in a café kitchen.',
        ml: 'ഡിജിറ്റൽ ടെമ്പറേച്ചർ കൺട്രോളറോടുകൂടിയ ഹെവി-ഡ്യൂട്ടി 2-ഡെക്ക് കൊമേഴ്സ്യൽ ബേക്കറി ഓവൻ മികച്ച കണ്ടീഷനിൽ വിൽപ്പനയ്ക്ക്.',
      },
      condition: 'GOOD',
      attributes: {
        brand: 'Blue Star',
        year: 2022,
        gst_invoice_available: true,
        power_phase: '3_phase',
      },
      fieldConfidence: {
        brand: 0.87,
        year: 0.85,
        gst_invoice_available: 0.9,
        power_phase: 0.88,
      },
      defaultMissingRequiredKeys: [],
      detectedDefects: [],
      qualityWarnings: [] as DraftQualityWarning[],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
    free_household: {
      suggestedCategoryKey: 'free.household',
      categoryConfidence: 0.91,
      listingType: 'GIVEAWAY',
      title: {
        en: 'Moving Out Giveaway — Ceramic Dinnerware Set & Storage Boxes',
        ml: 'വീട് മാറുന്നതിനാൽ സെറാമിക് പാത്രങ്ങളും സ്റ്റോറേജ് ബോക്സുകളും സൗജന്യമായി',
      },
      description: {
        en: 'Clean set of 12 ceramic plates, bowls, and airtight kitchen storage boxes available for free local pickup this weekend.',
        ml: 'നല്ല കണ്ടീഷനിലുള്ള സെറാമിക് പ്ലേറ്റുകളും എയർടൈറ്റ് കിച്ചൻ സ്റ്റോറേജ് ബോക്സുകളും നേരിട്ട് വന്ന് എടുക്കാവുന്നവർക്ക് സൗജന്യമായി നൽകുന്നു.',
      },
      condition: 'GOOD',
      attributes: {
        pickup_only: true,
        item_count: 12,
      },
      fieldConfidence: {
        pickup_only: 0.96,
        item_count: 0.84,
      },
      defaultMissingRequiredKeys: [],
      detectedDefects: [],
      qualityWarnings: [] as DraftQualityWarning[],
      isStockPhotoSuspected: false,
      prohibitedFlag: false,
    },
  });

export interface ModeDraftFixture
  extends Omit<ListingDraftOutput, 'tokensUsed' | 'latencyMs' | 'missingRequiredKeys'> {
  readonly modeKey: SupportedDraftMode;
  readonly confidenceMap: Readonly<Record<string, number>>;
  readonly defaultMissingRequiredKeys: readonly string[];
}

function buildModeFixture(
  modeKey: SupportedDraftMode,
  base: MockDraftTemplate,
  qualityWarningsOverride?: readonly DraftQualityWarning[],
): ModeDraftFixture {
  const warnings = qualityWarningsOverride ? [...qualityWarningsOverride] : [...base.qualityWarnings];
  return Object.freeze({
    modeKey,
    suggestedCategoryKey: base.suggestedCategoryKey,
    categoryConfidence: base.categoryConfidence,
    listingType: base.listingType,
    title: { ...base.title },
    description: { ...base.description },
    condition: base.suggestedCategoryKey.startsWith('real_estate.') ? null : base.condition,
    attributes: { ...base.attributes },
    fieldConfidence: { ...base.fieldConfidence },
    confidenceMap: Object.freeze({ ...base.fieldConfidence }),
    defaultMissingRequiredKeys: [...base.defaultMissingRequiredKeys],
    detectedDefects: [...base.detectedDefects],
    qualityWarnings: warnings,
    isStockPhotoSuspected: base.isStockPhotoSuspected,
    prohibitedFlag: false,
  });
}

export const MODE_DRAFT_FIXTURES: Readonly<Record<SupportedDraftMode, ModeDraftFixture>> =
  Object.freeze({
    real_estate: buildModeFixture('real_estate', KERALA_DRAFT_FIXTURES.real_estate_apartment),
    gadgets: buildModeFixture('gadgets', KERALA_DRAFT_FIXTURES.gadgets_mobile),
    appliances: buildModeFixture('appliances', KERALA_DRAFT_FIXTURES.appliances_refrigerator),
    furniture: buildModeFixture('furniture', KERALA_DRAFT_FIXTURES.furniture_sofa),
    motors: buildModeFixture('motors', KERALA_DRAFT_FIXTURES.motors_scooter),
    fashion: buildModeFixture('fashion', PHASE3_DRAFT_FIXTURES.fashion_ethnic_bridal),
    hobbies: buildModeFixture('hobbies', PHASE3_DRAFT_FIXTURES.hobbies_musical_instruments),
    pets: buildModeFixture('pets', PHASE3_DRAFT_FIXTURES.pets_adoption),
    commercial: buildModeFixture('commercial', PHASE3_DRAFT_FIXTURES.commercial_restaurant_kitchen),
    free: buildModeFixture('free', PHASE3_DRAFT_FIXTURES.free_household),
  });

export function selectModeDraftFixture(params: {
  readonly modeHint?: string;
  readonly voiceTranscript?: string;
  readonly mediaIds?: readonly string[];
}): ModeDraftFixture {
  const rawMode = (params.modeHint ?? '').trim().toLowerCase();
  if (rawMode === 'real_estate') return MODE_DRAFT_FIXTURES.real_estate;
  if (rawMode === 'gadgets') return MODE_DRAFT_FIXTURES.gadgets;
  if (rawMode === 'appliances') return MODE_DRAFT_FIXTURES.appliances;
  if (rawMode === 'furniture') return MODE_DRAFT_FIXTURES.furniture;
  if (rawMode === 'motors') return MODE_DRAFT_FIXTURES.motors;
  if (rawMode === 'fashion') return MODE_DRAFT_FIXTURES.fashion;
  if (rawMode === 'hobbies') return MODE_DRAFT_FIXTURES.hobbies;
  if (rawMode === 'pets') return MODE_DRAFT_FIXTURES.pets;
  if (rawMode === 'commercial') return MODE_DRAFT_FIXTURES.commercial;
  if (rawMode === 'free') return MODE_DRAFT_FIXTURES.free;

  const signalText = [params.voiceTranscript ?? '', ...(params.mediaIds ?? [])]
    .join(' ')
    .toLowerCase()
    .replace(/[_-]+/g, ' ');

  if (/\b(plot|land|cent|acre|apartment|flat|2bhk|3bhk|bhk|house|villa)\b/.test(signalText)) {
    if (/\b(plot|land|cent|acre)\b/.test(signalText)) {
      return buildModeFixture('real_estate', KERALA_DRAFT_FIXTURES.real_estate_land);
    }
    return MODE_DRAFT_FIXTURES.real_estate;
  }
  if (/\b(laptop|macbook|notebook)\b/.test(signalText)) {
    return buildModeFixture('gadgets', KERALA_DRAFT_FIXTURES.gadgets_laptop);
  }
  if (/\b(iphone|phone|mobile|pixel|samsung|oneplus)\b/.test(signalText)) {
    return MODE_DRAFT_FIXTURES.gadgets;
  }
  if (/\b(fridge|refrigerator|washing\s*machine|ac|lg|whirlpool|tv)\b/.test(signalText)) {
    return MODE_DRAFT_FIXTURES.appliances;
  }
  if (/\b(sofa|couch|teak|wood|chair|bed|table|wardrobe)\b/.test(signalText)) {
    return MODE_DRAFT_FIXTURES.furniture;
  }
  if (/\b(saree|lehenga|kurta|shirt|jeans|shoes|sneakers|handbag|watch|dress|fashion)\b/.test(signalText)) {
    return MODE_DRAFT_FIXTURES.fashion;
  }
  if (/\b(guitar|piano|violin|books?|novel|treadmill|dumbbell|chess|cricket|hobbies?)\b/.test(signalText)) {
    return MODE_DRAFT_FIXTURES.hobbies;
  }
  if (/\b(puppy|kitten|dog|cat|aquarium|fish|adoption|pet)\b/.test(signalText)) {
    return MODE_DRAFT_FIXTURES.pets;
  }
  if (/\b(bakery\s*oven|commercial|machinery|wholesale|pos|generator|lathe|clinic|dental)\b/.test(signalText)) {
    return MODE_DRAFT_FIXTURES.commercial;
  }
  if (/\b(giveaway|freebie|moving\s*out|free\s+stuff|free)\b/.test(signalText)) {
    return MODE_DRAFT_FIXTURES.free;
  }

  return MODE_DRAFT_FIXTURES.motors;
}
