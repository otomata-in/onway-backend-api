import type {
  DraftQualityWarning,
  ListingDraftOutput,
} from '../provider.js';
import { KERALA_DRAFT_FIXTURES } from './fixtures.js';

/**
 * Deterministic mode-specific mock listing draft fixtures (`P2-INT-01`, `P2-INT-02`)
 * covering all 5 canonical launch modes: `real_estate`, `gadgets`, `appliances`,
 * `furniture`, and `motors`.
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
] as const;

export type SupportedDraftMode = (typeof SUPPORTED_DRAFT_MODES)[number];

export interface ModeDraftFixture
  extends Omit<ListingDraftOutput, 'tokensUsed' | 'latencyMs' | 'missingRequiredKeys'> {
  readonly modeKey: SupportedDraftMode;
  readonly confidenceMap: Readonly<Record<string, number>>;
  readonly defaultMissingRequiredKeys: readonly string[];
}

function buildModeFixture(
  modeKey: SupportedDraftMode,
  base: (typeof KERALA_DRAFT_FIXTURES)[keyof typeof KERALA_DRAFT_FIXTURES],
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

  return MODE_DRAFT_FIXTURES.motors;
}
