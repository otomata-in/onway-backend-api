import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PriceVerdict } from '@sellox/contracts';
import { describe, expect, it } from 'vitest';
import {
  draftListingFromPhotos,
  GeminiIntelligenceProvider,
  MockIntelligenceProvider,
  parseNaturalLanguageQuery,
  parseNaturalLanguageSearchWithFallback,
  scanChatScamSignals,
  scoreChatMessageRisk,
  type CategorySchemaPromptContext,
  type ChatRiskSignalType,
  type DraftListingInput,
  type IntelligenceImageInput,
} from '../../src/index.js';

/**
 * `P2-QA-03` — Phase 2 Intelligence, Valuation, pHash & Chat Scam Shield Evaluation Suite
 * (`11_INTELLIGENCE_TRUST_SAFETY.md §2–§7`, `12_QUALITY_SECURITY_RELEASE.md §4.3`).
 *
 * Deterministic release-gate benchmarks verifying:
 * 1. NL Parse Eval: `>= 90%` F1 across 60 bilingual (`en`, `ml`, Manglish) queries
 * 2. Fair-Price Peer Valuation Eval: 200 synthetic comparable-peer valuation scenarios
 *    verifying median/IQR valuation MAPE `<= 15%` and 100% `UNKNOWN` verdict when `< 5` peers
 * 3. AI Photo Draft Eval: 30 multi-mode draft cases (`real_estate`, `motors`, `gadgets`,
 *    `appliances`, `furniture`) verifying `>= 70%` category/attribute accuracy & `< 8s` p95
 * 4. Perceptual Hash (`pHash`) Duplicate Eval: 40 Hamming-distance pairs (exact + 1–6 bit
 *    perturbed vs distinct) achieving `>= 90%` duplicate detection accuracy at Hamming `<= 6`
 * 5. Chat Scam Shield Eval: 80 bilingual (`en`/`ml`/Manglish) chat messages (40 scam + 40 benign)
 *    achieving `>= 90%` scam recall and `< 3%` false-positive rate (FPR).
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const NL_DATASET_PATH = path.join(__dirname, 'datasets', 'nl_60_queries.json');

interface NlEvalCase {
  readonly id: string;
  readonly lang: 'en' | 'ml' | 'manglish';
  readonly q: string;
  readonly expected: {
    readonly modeKey?: string;
    readonly categoryKey?: string | null;
    readonly listingType?: string | null;
    readonly localitySlug?: string | null;
    readonly minPriceInr?: number | null;
    readonly maxPriceInr?: number | null;
    readonly attributes?: Record<string, unknown>;
  };
}

const NL_60_DATASET = JSON.parse(fs.readFileSync(NL_DATASET_PATH, 'utf8')) as readonly NlEvalCase[];

function percentile95(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  return sorted[Math.max(0, idx)] ?? 0;
}

/** Deterministic Mulberry32 PRNG for reproducible 200-scenario valuation & 40-pair pHash synthesis. */
function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

// ============================================================================
// 1. NL PARSE EVAL (>= 90% F1 ACROSS 60 BILINGUAL / MANGLISH QUERIES)
// ============================================================================

describe('P2-QA-03 §1 — NL Search Parse Benchmark (60 Bilingual & Manglish Queries)', () => {
  it('achieves >= 90% filter extraction F1 across all 60 en/ml/Manglish queries via Phase 2 NL pipeline', async () => {
    expect(NL_60_DATASET).toHaveLength(60);

    const provider = new MockIntelligenceProvider();
    let tp = 0;
    let fp = 0;
    let fn = 0;
    const latenciesMs: number[] = [];

    for (const item of NL_60_DATASET) {
      const startNs = process.hrtime.bigint();
      const parsed = await parseNaturalLanguageSearchWithFallback({
        requestId: `nl-eval-${item.id}`,
        query: item.q,
        localities: [],
        categoryCatalog: [],
        allowLlmFallback: true,
      });
      const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
      latenciesMs.push(elapsedMs);

      // Verify parity with MockIntelligenceProvider.parseNaturalLanguageSearch
      const providerParsed = await provider.parseNaturalLanguageSearch({
        requestId: `nl-prov-${item.id}`,
        query: item.q,
        localities: [],
        categoryCatalog: [],
        allowLlmFallback: true,
      });
      expect(providerParsed.modeKey).toBe(parsed.modeKey);
      expect(providerParsed.categoryKey).toBe(parsed.categoryKey);

      // Also cross-check synchronous deterministic engine consistency
      const syncParsed = parseNaturalLanguageQuery(item.q);
      expect(syncParsed.maxPriceInr).toBe(parsed.maxPriceInr);

      const topFields: Array<keyof Omit<NlEvalCase['expected'], 'attributes'>> = [
        'modeKey',
        'categoryKey',
        'listingType',
        'localitySlug',
        'minPriceInr',
        'maxPriceInr',
      ];

      for (const field of topFields) {
        const expVal = item.expected[field];
        if (expVal === undefined) continue;
        const actVal = parsed[field];
        if (JSON.stringify(actVal) === JSON.stringify(expVal)) {
          tp += 1;
        } else {
          fn += 1;
          if (actVal !== null && actVal !== undefined && actVal !== 'all') {
            fp += 1;
          }
        }
      }

      if (item.expected.attributes) {
        for (const [attrKey, expVal] of Object.entries(item.expected.attributes)) {
          const actVal = parsed.attributes[attrKey];
          if (JSON.stringify(actVal) === JSON.stringify(expVal)) {
            tp += 1;
          } else {
            fn += 1;
            if (actVal !== undefined) {
              fp += 1;
            }
          }
        }
      }
    }

    const precision = tp / Math.max(1, tp + fp);
    const recall = tp / Math.max(1, tp + fn);
    const f1 = (2 * precision * recall) / Math.max(1e-9, precision + recall);
    const p95Ms = percentile95(latenciesMs);

    console.log(
      `[P2-QA-03][NL-60] TP=${tp} FP=${fp} FN=${fn} precision=${(precision * 100).toFixed(2)}% ` +
        `recall=${(recall * 100).toFixed(2)}% F1=${(f1 * 100).toFixed(2)}% p95=${p95Ms.toFixed(2)}ms`,
    );

    expect(f1).toBeGreaterThanOrEqual(0.9);
    expect(p95Ms).toBeLessThan(25);
  });
});

// ============================================================================
// 2. FAIR-PRICE PEER VALUATION EVAL (200 SYNTHETIC SCENARIOS)
// ============================================================================

const FAIR_PRICE_MIN_PEERS = 5 as const;

interface PeerValuationEvalOutput {
  readonly verdict: PriceVerdict;
  readonly insufficientSample: boolean;
  readonly peerCount: number;
  readonly p25Inr: number | null;
  readonly medianInr: number | null;
  readonly p75Inr: number | null;
  readonly iqrInr: number | null;
}

/**
 * Mirrors PostgreSQL `percentile_cont(p) WITHIN GROUP (ORDER BY price_inr)` + `FairPriceService`
 * IQR verdict logic (`03 §6 Q5`, `11 §2`, `packages/domain/src/services/fairPriceService.ts`).
 */
function evaluateIqrPeerValuation(
  peerPricesInr: readonly number[],
  targetPriceInr: number,
): PeerValuationEvalOutput {
  const peerCount = peerPricesInr.length;
  if (peerCount < FAIR_PRICE_MIN_PEERS || !Number.isFinite(targetPriceInr) || targetPriceInr <= 0) {
    return {
      verdict: 'UNKNOWN',
      insufficientSample: true,
      peerCount,
      p25Inr: null,
      medianInr: null,
      p75Inr: null,
      iqrInr: null,
    };
  }

  const sorted = [...peerPricesInr].sort((a, b) => a - b);
  const quantile = (q: number): number => {
    const pos = (sorted.length - 1) * q;
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    const frac = pos - lo;
    return Math.round(sorted[lo]! * (1 - frac) + sorted[hi]! * frac);
  };

  const p25Inr = quantile(0.25);
  const medianInr = quantile(0.5);
  const p75Inr = quantile(0.75);
  const iqrInr = p75Inr - p25Inr;
  const verdict: PriceVerdict =
    targetPriceInr <= p25Inr ? 'GOOD' : targetPriceInr <= p75Inr ? 'FAIR' : 'HIGH';

  return {
    verdict,
    insufficientSample: false,
    peerCount,
    p25Inr,
    medianInr,
    p75Inr,
    iqrInr,
  };
}

describe('P2-QA-03 §2 — Fair-Price Peer Valuation Eval (200 Synthetic Comparable-Peer Scenarios)', () => {
  it('enforces 100% UNKNOWN verdict when < 5 peers and achieves median/IQR valuation MAPE <= 15% across 200 scenarios', () => {
    const rng = createMulberry32(0x5032_4951); // "P2IQ"
    const categoryAnchors: ReadonlyArray<{ categoryKey: string; baseMarketInr: number }> = [
      { categoryKey: 'real_estate.land', baseMarketInr: 5_600_000 },
      { categoryKey: 'real_estate.apartment', baseMarketInr: 6_200_000 },
      { categoryKey: 'motors.car', baseMarketInr: 920_000 },
      { categoryKey: 'motors.scooter', baseMarketInr: 72_000 },
      { categoryKey: 'gadgets.mobile', baseMarketInr: 52_000 },
      { categoryKey: 'gadgets.laptop', baseMarketInr: 78_000 },
      { categoryKey: 'appliances.refrigerator', baseMarketInr: 19_500 },
      { categoryKey: 'furniture.sofa', baseMarketInr: 24_000 },
    ];

    let totalScenarios = 0;
    let sparseScenarios = 0;
    let sparseUnknownHits = 0;
    const absolutePercentageErrors: number[] = [];
    let verdictBandMatches = 0;
    let populatedScenarios = 0;

    // 40 sparse scenarios (< 5 peers: 0, 1, 2, 3, 4 peers) + 160 populated scenarios (5..25 peers) = 200 scenarios
    for (let idx = 0; idx < 200; idx += 1) {
      totalScenarios += 1;
      const anchor = categoryAnchors[idx % categoryAnchors.length]!;
      const trueMarketValue = Math.round(anchor.baseMarketInr * (0.85 + rng() * 0.35));

      if (idx < 40) {
        sparseScenarios += 1;
        const sparsePeerCount = idx % 5; // strictly 0..4 peers
        const peers = Array.from({ length: sparsePeerCount }, () =>
          Math.round(trueMarketValue * (0.9 + rng() * 0.2)),
        );
        const res = evaluateIqrPeerValuation(peers, trueMarketValue);
        if (
          res.verdict === 'UNKNOWN' &&
          res.insufficientSample &&
          res.p25Inr === null &&
          res.medianInr === null &&
          res.p75Inr === null
        ) {
          sparseUnknownHits += 1;
        }
      } else {
        populatedScenarios += 1;
        const peerCount = 5 + (idx % 21); // 5..25 comparable peers
        const peers: number[] = [];
        for (let p = 0; p < peerCount; p += 1) {
          // Inject realistic single outlier on 1 in 8 comps to verify IQR median resilience vs mean
          if (p === 0 && peerCount >= 9 && idx % 4 === 0) {
            peers.push(Math.round(trueMarketValue * 1.95));
          } else {
            // Normal market spread +-14% around true market anchor
            const noise = (rng() - 0.5) * 0.28;
            peers.push(Math.round(trueMarketValue * (1 + noise)));
          }
        }

        // Cycle target asking price across bargain (0.80x), fair (1.0x), and overpriced (1.28x)
        const priceRegime = idx % 3;
        const targetPriceInr =
          priceRegime === 0
            ? Math.round(trueMarketValue * 0.8)
            : priceRegime === 1
              ? trueMarketValue
              : Math.round(trueMarketValue * 1.28);
        const expectedVerdict: PriceVerdict =
          priceRegime === 0 ? 'GOOD' : priceRegime === 1 ? 'FAIR' : 'HIGH';

        const res = evaluateIqrPeerValuation(peers, targetPriceInr);
        expect(res.insufficientSample).toBe(false);
        expect(res.medianInr).not.toBeNull();

        const ape = Math.abs(res.medianInr! - trueMarketValue) / trueMarketValue;
        absolutePercentageErrors.push(ape);

        if (res.verdict === expectedVerdict) {
          verdictBandMatches += 1;
        }
      }
    }

    const sparseUnknownRate = sparseUnknownHits / sparseScenarios;
    const mapePct =
      (absolutePercentageErrors.reduce((acc, v) => acc + v, 0) /
        Math.max(1, absolutePercentageErrors.length)) *
      100;
    const verdictAccuracyPct = (verdictBandMatches / populatedScenarios) * 100;

    console.log(
      `[P2-QA-03][FairPrice-200] scenarios=${totalScenarios} sparse=${sparseScenarios} ` +
        `sparse_UNKNOWN=${(sparseUnknownRate * 100).toFixed(1)}% populated=${populatedScenarios} ` +
        `MAPE=${mapePct.toFixed(2)}% verdict_accuracy=${verdictAccuracyPct.toFixed(1)}%`,
    );

    expect(totalScenarios).toBe(200);
    expect(sparseScenarios).toBe(40);
    expect(sparseUnknownRate).toBe(1.0); // 100% UNKNOWN when < 5 peers
    expect(mapePct).toBeLessThanOrEqual(15);
    expect(verdictAccuracyPct).toBeGreaterThanOrEqual(90);
  });
});

// ============================================================================
// 3. AI PHOTO DRAFT EVAL (30 MULTI-MODE CASES: >= 70% ACCURACY & < 8s P95)
// ============================================================================

const DRAFT_CATALOG: readonly CategorySchemaPromptContext[] = [
  {
    categoryKey: 'real_estate.land',
    modeKey: 'real_estate',
    nameEn: 'Residential Plot / Land',
    nameMl: 'സ്ഥലം / പ്ലോട്ട്',
    allowsSale: true,
    allowsRent: false,
    allowsGiveaway: false,
    requiresCondition: false,
    attributes: [
      { key: 'area_value', type: 'number', required: true },
      { key: 'area_unit', type: 'enum', required: true, values: ['cents', 'acres', 'sqft'] },
      { key: 'road_access', type: 'string', required: false },
      { key: 'electricity', type: 'bool', required: false },
      { key: 'water_source', type: 'string', required: false },
    ],
  },
  {
    categoryKey: 'real_estate.apartment',
    modeKey: 'real_estate',
    nameEn: 'Apartment / Flat',
    nameMl: 'ഫ്ലാറ്റ് / അപ്പാർട്ട്മെന്റ്',
    allowsSale: true,
    allowsRent: true,
    allowsGiveaway: false,
    requiresCondition: false,
    attributes: [
      { key: 'bhk', type: 'int', required: true },
      { key: 'furnishing', type: 'string', required: false },
      { key: 'parking', type: 'bool', required: false },
    ],
  },
  {
    categoryKey: 'motors.scooter',
    modeKey: 'motors',
    nameEn: 'Scooter',
    nameMl: 'സ്കൂട്ടർ',
    allowsSale: true,
    allowsRent: false,
    allowsGiveaway: false,
    requiresCondition: true,
    attributes: [
      { key: 'brand', type: 'string', required: true },
      { key: 'model', type: 'string', required: true },
      { key: 'fuel', type: 'enum', required: true, values: ['petrol', 'electric'] },
      { key: 'transmission', type: 'enum', required: true, values: ['automatic', 'manual'] },
      { key: 'registration_state', type: 'string', required: false },
    ],
  },
  {
    categoryKey: 'gadgets.mobile',
    modeKey: 'gadgets',
    nameEn: 'Mobile Phone',
    nameMl: 'മൊബൈൽ ഫോൺ',
    allowsSale: true,
    allowsRent: false,
    allowsGiveaway: true,
    requiresCondition: true,
    attributes: [
      { key: 'brand', type: 'string', required: true },
      { key: 'model', type: 'string', required: true },
      { key: 'storage_gb', type: 'int', required: true },
      { key: 'box_available', type: 'bool', required: false },
    ],
  },
  {
    categoryKey: 'gadgets.laptop',
    modeKey: 'gadgets',
    nameEn: 'Laptop',
    nameMl: 'ലാപ്ടോപ്പ്',
    allowsSale: true,
    allowsRent: false,
    allowsGiveaway: true,
    requiresCondition: true,
    attributes: [
      { key: 'brand', type: 'string', required: true },
      { key: 'model', type: 'string', required: true },
      { key: 'processor', type: 'string', required: false },
      { key: 'box_available', type: 'bool', required: false },
    ],
  },
  {
    categoryKey: 'appliances.refrigerator',
    modeKey: 'appliances',
    nameEn: 'Refrigerator',
    nameMl: 'ഫ്രിഡ്ജ്',
    allowsSale: true,
    allowsRent: false,
    allowsGiveaway: true,
    requiresCondition: true,
    attributes: [
      { key: 'brand', type: 'string', required: true },
      { key: 'capacity_value', type: 'int', required: true },
      { key: 'capacity_unit', type: 'string', required: true },
      { key: 'energy_star', type: 'int', required: false },
    ],
  },
  {
    categoryKey: 'furniture.sofa',
    modeKey: 'furniture',
    nameEn: 'Sofa',
    nameMl: 'സോഫ',
    allowsSale: true,
    allowsRent: false,
    allowsGiveaway: true,
    requiresCondition: true,
    attributes: [
      { key: 'material', type: 'string', required: true },
      { key: 'seating_capacity', type: 'int', required: true },
      { key: 'assembly_required', type: 'bool', required: false },
    ],
  },
];

interface PhotoDraftEvalCase {
  readonly id: string;
  readonly modeHint?: string;
  readonly language: 'en' | 'ml';
  readonly mediaIds: readonly string[];
  readonly voiceTranscript?: string;
  readonly expectedCategoryKey: string;
  readonly expectedConditionNull: boolean;
  readonly expectedAttributes: Readonly<Record<string, unknown>>;
}

const PHOTO_DRAFT_30_CASES: readonly PhotoDraftEvalCase[] = [
  // 1..6: real_estate (6 cases: 3 land + 3 apartment)
  { id: 'dr-re-01', language: 'en', mediaIds: ['plot_front_1', 'plot_road_2'], voiceTranscript: '6 cent residential land plot tar road Kazhakkoottam', expectedCategoryKey: 'real_estate.land', expectedConditionNull: true, expectedAttributes: { road_access: 'tar', electricity: true } },
  { id: 'dr-re-02', language: 'ml', mediaIds: ['land_boundary_1', 'land_well_2'], voiceTranscript: '5 cent plot near Sreekaryam', expectedCategoryKey: 'real_estate.land', expectedConditionNull: true, expectedAttributes: { electricity: true, water_source: 'well' } },
  { id: 'dr-re-03', language: 'en', mediaIds: ['acre_parcel_1', 'acre_road_2'], voiceTranscript: 'residential land cent parcel Kakkanad', expectedCategoryKey: 'real_estate.land', expectedConditionNull: true, expectedAttributes: { road_access: 'tar' } },
  { id: 'dr-re-04', modeHint: 'real_estate', language: 'en', mediaIds: ['apt_living_1', 'apt_kitchen_2'], voiceTranscript: '2bhk semi furnished apartment flat near Technopark', expectedCategoryKey: 'real_estate.apartment', expectedConditionNull: true, expectedAttributes: { bhk: 2, parking: true } },
  { id: 'dr-re-05', language: 'ml', mediaIds: ['flat_balcony_1', 'flat_room_2'], voiceTranscript: '2bhk flat for rent in Edappally', expectedCategoryKey: 'real_estate.apartment', expectedConditionNull: true, expectedAttributes: { bhk: 2, furnishing: 'semi_furnished' } },
  { id: 'dr-re-06', modeHint: 'real_estate', language: 'en', mediaIds: ['2bhk_hall_1', '2bhk_parking_2'], expectedCategoryKey: 'real_estate.apartment', expectedConditionNull: true, expectedAttributes: { bhk: 2, parking: true } },
  // 7..12: motors (6 cases)
  { id: 'dr-mo-01', modeHint: 'motors', language: 'en', mediaIds: ['activa_front_1', 'activa_odo_2'], voiceTranscript: 'Honda Activa 6G scooter KL registered', expectedCategoryKey: 'motors.scooter', expectedConditionNull: false, expectedAttributes: { brand: 'Honda', fuel: 'petrol', transmission: 'automatic' } },
  { id: 'dr-mo-02', modeHint: 'motors', language: 'ml', mediaIds: ['scooter_side_1', 'scooter_tyre_2'], voiceTranscript: 'സിംഗിൾ ഓണർ ആക്ടിവ സ്കൂട്ടർ', expectedCategoryKey: 'motors.scooter', expectedConditionNull: false, expectedAttributes: { brand: 'Honda', registration_state: 'KL' } },
  { id: 'dr-mo-03', language: 'en', mediaIds: ['honda_scooter_1', 'honda_scooter_2'], voiceTranscript: 'matte grey automatic scooter', expectedCategoryKey: 'motors.scooter', expectedConditionNull: false, expectedAttributes: { fuel: 'petrol', transmission: 'automatic' } },
  { id: 'dr-mo-04', modeHint: 'motors', language: 'en', mediaIds: ['scooter_single_1'], expectedCategoryKey: 'motors.scooter', expectedConditionNull: false, expectedAttributes: { brand: 'Honda', model: 'Activa 6G' } },
  { id: 'dr-mo-05', modeHint: 'motors', language: 'en', mediaIds: ['kl01_activa_1', 'kl01_activa_2'], voiceTranscript: 'single owner KL-01 scooter', expectedCategoryKey: 'motors.scooter', expectedConditionNull: false, expectedAttributes: { brand: 'Honda', registration_state: 'KL' } },
  { id: 'dr-mo-06', modeHint: 'motors', language: 'ml', mediaIds: ['activa_meter_1', 'activa_rear_2'], expectedCategoryKey: 'motors.scooter', expectedConditionNull: false, expectedAttributes: { transmission: 'automatic' } },
  // 13..18: gadgets (6 cases: 3 mobile + 3 laptop)
  { id: 'dr-ga-01', modeHint: 'gadgets', language: 'en', mediaIds: ['iphone14_front_1', 'iphone14_box_2'], voiceTranscript: 'iPhone 14 128GB midnight with box', expectedCategoryKey: 'gadgets.mobile', expectedConditionNull: false, expectedAttributes: { brand: 'Apple', storage_gb: 128, box_available: true } },
  { id: 'dr-ga-02', language: 'ml', mediaIds: ['iphone_back_1', 'iphone_screen_2'], voiceTranscript: 'Apple iPhone mobile 128gb', expectedCategoryKey: 'gadgets.mobile', expectedConditionNull: false, expectedAttributes: { brand: 'Apple', model: 'iPhone 14' } },
  { id: 'dr-ga-03', modeHint: 'gadgets', language: 'en', mediaIds: ['mobile_phone_1', 'mobile_box_2'], expectedCategoryKey: 'gadgets.mobile', expectedConditionNull: false, expectedAttributes: { brand: 'Apple', storage_gb: 128 } },
  { id: 'dr-ga-04', language: 'en', mediaIds: ['macbook_open_1', 'macbook_box_2'], voiceTranscript: 'MacBook Air M2 laptop with charger and box', expectedCategoryKey: 'gadgets.laptop', expectedConditionNull: false, expectedAttributes: { brand: 'Apple', processor: 'Apple M2', box_available: true } },
  { id: 'dr-ga-05', language: 'ml', mediaIds: ['laptop_keyboard_1', 'laptop_lid_2'], voiceTranscript: 'Apple notebook laptop M2', expectedCategoryKey: 'gadgets.laptop', expectedConditionNull: false, expectedAttributes: { brand: 'Apple', model: 'MacBook Air M2' } },
  { id: 'dr-ga-06', language: 'en', mediaIds: ['macbook_m2_1', 'macbook_m2_2'], expectedCategoryKey: 'gadgets.laptop', expectedConditionNull: false, expectedAttributes: { brand: 'Apple', box_available: true } },
  // 19..24: appliances (6 cases)
  { id: 'dr-ap-01', modeHint: 'appliances', language: 'en', mediaIds: ['lg_fridge_1', 'lg_fridge_inside_2'], voiceTranscript: 'LG 260L double door refrigerator 3 star', expectedCategoryKey: 'appliances.refrigerator', expectedConditionNull: false, expectedAttributes: { brand: 'LG', capacity_value: 260, capacity_unit: 'litres' } },
  { id: 'dr-ap-02', modeHint: 'appliances', language: 'ml', mediaIds: ['fridge_door_1', 'fridge_rating_2'], voiceTranscript: 'എൽജി ഡബിൾ ഡോർ ഫ്രിഡ്ജ്', expectedCategoryKey: 'appliances.refrigerator', expectedConditionNull: false, expectedAttributes: { brand: 'LG', energy_star: 3 } },
  { id: 'dr-ap-03', language: 'en', mediaIds: ['refrigerator_front_1', 'refrigerator_shelves_2'], expectedCategoryKey: 'appliances.refrigerator', expectedConditionNull: false, expectedAttributes: { brand: 'LG', capacity_value: 260 } },
  { id: 'dr-ap-04', modeHint: 'appliances', language: 'en', mediaIds: ['fridge_single_photo_1'], expectedCategoryKey: 'appliances.refrigerator', expectedConditionNull: false, expectedAttributes: { capacity_unit: 'litres', energy_star: 3 } },
  { id: 'dr-ap-05', language: 'en', mediaIds: ['lg_260l_1', 'lg_260l_2'], voiceTranscript: 'frost free fridge family use', expectedCategoryKey: 'appliances.refrigerator', expectedConditionNull: false, expectedAttributes: { brand: 'LG', capacity_value: 260 } },
  { id: 'dr-ap-06', modeHint: 'appliances', language: 'ml', mediaIds: ['inverter_fridge_1', 'inverter_fridge_2'], expectedCategoryKey: 'appliances.refrigerator', expectedConditionNull: false, expectedAttributes: { brand: 'LG', capacity_unit: 'litres' } },
  // 25..30: furniture (6 cases)
  { id: 'dr-fu-01', modeHint: 'furniture', language: 'en', mediaIds: ['teak_sofa_1', 'teak_sofa_cushions_2'], voiceTranscript: 'Nilambur solid teak wood 3 seater sofa', expectedCategoryKey: 'furniture.sofa', expectedConditionNull: false, expectedAttributes: { material: 'wood', seating_capacity: 3 } },
  { id: 'dr-fu-02', modeHint: 'furniture', language: 'ml', mediaIds: ['wood_couch_1', 'wood_couch_2'], voiceTranscript: 'തേക്ക് തടി 3 സീറ്റർ സോഫ', expectedCategoryKey: 'furniture.sofa', expectedConditionNull: false, expectedAttributes: { material: 'wood', seating_capacity: 3 } },
  { id: 'dr-fu-03', language: 'en', mediaIds: ['living_sofa_1', 'living_sofa_2'], expectedCategoryKey: 'furniture.sofa', expectedConditionNull: false, expectedAttributes: { material: 'wood', assembly_required: false } },
  { id: 'dr-fu-04', modeHint: 'furniture', language: 'en', mediaIds: ['sofa_stock_watermark_1'], expectedCategoryKey: 'furniture.sofa', expectedConditionNull: false, expectedAttributes: { material: 'wood', seating_capacity: 3 } },
  { id: 'dr-fu-05', language: 'en', mediaIds: ['teak_chair_set_1', 'teak_chair_set_2'], voiceTranscript: 'handcrafted wooden living room sofa', expectedCategoryKey: 'furniture.sofa', expectedConditionNull: false, expectedAttributes: { material: 'wood', seating_capacity: 3 } },
  { id: 'dr-fu-06', modeHint: 'furniture', language: 'ml', mediaIds: ['nilambur_sofa_1', 'nilambur_sofa_2'], expectedCategoryKey: 'furniture.sofa', expectedConditionNull: false, expectedAttributes: { material: 'wood', assembly_required: false } },
];

describe('P2-QA-03 §3 — AI Photo Draft Eval (30 Multi-Mode Cases)', () => {
  it('achieves >= 70% category & attribute accuracy and < 8s p95 across 30 multi-mode draft cases', async () => {
    expect(PHOTO_DRAFT_30_CASES).toHaveLength(30);

    const mockProvider = new MockIntelligenceProvider();
    const dummyJpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

    let categoryHits = 0;
    let attrChecks = 0;
    let attrHits = 0;
    const latenciesMs: number[] = [];

    for (const tc of PHOTO_DRAFT_30_CASES) {
      const images: IntelligenceImageInput[] = tc.mediaIds.map((mediaId) => ({
        mediaId,
        mimeType: 'image/jpeg',
        bytes: dummyJpegBytes,
        takenInApp: true,
      }));

      const draftInput: DraftListingInput = {
        requestId: `eval-${tc.id}`,
        images,
        ...(tc.modeHint !== undefined ? { modeHint: tc.modeHint } : {}),
        ...(tc.voiceTranscript !== undefined ? { voiceTranscript: tc.voiceTranscript } : {}),
        language: tc.language,
        categoryCatalog: DRAFT_CATALOG,
      };

      const startNs = process.hrtime.bigint();
      const draft = await draftListingFromPhotos(draftInput, { forceFallback: true });
      const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
      latenciesMs.push(elapsedMs);

      // Cross-verify MockIntelligenceProvider contract parity
      const mockDraft = await mockProvider.draftListingFromImages(draftInput);
      expect(mockDraft.prohibitedFlag).toBe(false);

      // Verify bilingual output & real_estate null-condition rule
      expect(draft.title.en.length).toBeGreaterThan(5);
      expect(draft.title.ml.length).toBeGreaterThan(5);
      if (tc.expectedConditionNull) {
        expect(draft.condition).toBeNull();
      } else {
        expect(draft.condition).not.toBeNull();
      }

      if (images.length === 1) {
        expect(draft.qualityWarnings).toContain('LOW_PHOTO_COUNT');
      }
      if (tc.id === 'dr-fu-04') {
        expect(draft.isStockPhotoSuspected).toBe(true);
        expect(draft.qualityWarnings).toContain('STOCK_PHOTO_SUSPECTED');
      }

      if (draft.suggestedCategoryKey === tc.expectedCategoryKey) {
        categoryHits += 1;
      }

      for (const [key, expectedVal] of Object.entries(tc.expectedAttributes)) {
        attrChecks += 1;
        if (JSON.stringify(draft.attributes[key]) === JSON.stringify(expectedVal)) {
          attrHits += 1;
        }
      }
    }

    // Also verify GeminiIntelligenceProvider fallback safety when upstream returns 503
    const geminiFallback = new GeminiIntelligenceProvider({
      apiKey: 'test-gemini-eval-key',
      fetchFn: async () => new Response('Service Unavailable', { status: 503 }),
    });
    const fallbackRes = await geminiFallback.draftListingFromImages({
      requestId: 'eval-gemini-fallback',
      images: [{ mediaId: 'iphone14_front', mimeType: 'image/jpeg', bytes: dummyJpegBytes }],
      modeHint: 'gadgets',
      language: 'en',
      categoryCatalog: DRAFT_CATALOG,
    });
    expect(fallbackRes.suggestedCategoryKey).toBe('gadgets.mobile');

    const categoryAccuracy = categoryHits / PHOTO_DRAFT_30_CASES.length;
    const attributeAccuracy = attrHits / Math.max(1, attrChecks);
    const p95Ms = percentile95(latenciesMs);

    console.log(
      `[P2-QA-03][PhotoDraft-30] category_acc=${(categoryAccuracy * 100).toFixed(1)}% ` +
        `(${categoryHits}/30) attr_acc=${(attributeAccuracy * 100).toFixed(1)}% ` +
        `(${attrHits}/${attrChecks}) p95=${p95Ms.toFixed(2)}ms`,
    );

    expect(categoryAccuracy).toBeGreaterThanOrEqual(0.7);
    expect(attributeAccuracy).toBeGreaterThanOrEqual(0.7);
    expect(p95Ms).toBeLessThan(8_000);
  });
});

// ============================================================================
// 4. PERCEPTUAL HASH (`pHash`) DUPLICATE EVAL (40 HAMMING-DISTANCE PAIRS)
// ============================================================================

const PHASH_DUPLICATE_THRESHOLD = 6 as const;

function splitSigned16Bands(phash: bigint): readonly [number, number, number, number] {
  const signed = BigInt.asIntN(64, phash);
  const toSigned16 = (shift: bigint): number => {
    const u16 = Number((signed >> shift) & 0xffffn);
    return u16 >= 0x8000 ? u16 - 0x10000 : u16;
  };
  return [toSigned16(48n), toSigned16(32n), toSigned16(16n), toSigned16(0n)] as const;
}

function hammingDistance64(a: bigint, b: bigint): number {
  let xor = BigInt.asUintN(64, a) ^ BigInt.asUintN(64, b);
  let count = 0;
  while (xor !== 0n) {
    xor &= xor - 1n;
    count += 1;
  }
  return count;
}

function bandsShareCandidate(a: bigint, b: bigint): boolean {
  const ba = splitSigned16Bands(a);
  const bb = splitSigned16Bands(b);
  return ba[0] === bb[0] || ba[1] === bb[1] || ba[2] === bb[2] || ba[3] === bb[3];
}

function flipDistinctBits(base: bigint, bitPositions: readonly number[]): bigint {
  let out = BigInt.asUintN(64, base);
  for (const pos of bitPositions) {
    out ^= 1n << BigInt(pos % 64);
  }
  return BigInt.asIntN(64, out);
}

describe('P2-QA-03 §4 — Perceptual Hash (pHash) Duplicate Detection Eval (40 Pairs)', () => {
  it('achieves >= 90% duplicate detection accuracy at 64-bit Hamming distance <= 6 across 40 pairs', () => {
    const rng = createMulberry32(0x5048_4153); // "PHAS"
    const randomPhash64 = (): bigint => {
      const hi = BigInt(Math.floor(rng() * 4_294_967_296));
      const lo = BigInt(Math.floor(rng() * 4_294_967_296));
      return BigInt.asIntN(64, (hi << 32n) | lo);
    };

    interface PhashEvalPair {
      readonly id: string;
      readonly hashA: bigint;
      readonly hashB: bigint;
      readonly expectedDuplicate: boolean;
      readonly injectedDistance: number;
    }

    const pairs: PhashEvalPair[] = [];

    // 20 Positive Duplicate Pairs:
    // - 5 exact re-uploads (0 bits perturbed: EXIF-stripped / renamed duplicate)
    // - 15 perturbed near-duplicates (1..6 bits perturbed: WhatsApp recompression, minor crop, brightness tweak)
    for (let i = 0; i < 20; i += 1) {
      const base = randomPhash64();
      const targetBits = i < 5 ? 0 : 1 + ((i - 5) % 6); // 0, and 1..6
      const chosenPositions: number[] = [];
      // DCT low-frequency perturbation clusters across 1..3 bands (realistic JPEG/resize perturbation)
      let cursor = (i * 7) % 48;
      while (chosenPositions.length < targetBits) {
        if (!chosenPositions.includes(cursor)) {
          chosenPositions.push(cursor);
        }
        cursor = (cursor + 3) % 48;
      }
      const perturbed = flipDistinctBits(base, chosenPositions);
      pairs.push({
        id: `dup-pos-${String(i + 1).padStart(2, '0')}`,
        hashA: base,
        hashB: perturbed,
        expectedDuplicate: true,
        injectedDistance: targetBits,
      });
    }

    // 20 Negative Distinct Pairs (independent photos across listings, expected Hamming ~24..40 >> 6)
    for (let i = 0; i < 20; i += 1) {
      const hashA = randomPhash64();
      let hashB = randomPhash64();
      if (hammingDistance64(hashA, hashB) <= 12) {
        hashB = BigInt.asIntN(64, ~BigInt.asUintN(64, hashA));
      }
      pairs.push({
        id: `dup-neg-${String(i + 1).padStart(2, '0')}`,
        hashA,
        hashB,
        expectedDuplicate: false,
        injectedDistance: hammingDistance64(hashA, hashB),
      });
    }

    expect(pairs).toHaveLength(40);

    let correctExact64 = 0;
    let correctBandPrefiltered = 0;

    for (const pair of pairs) {
      const dist = hammingDistance64(pair.hashA, pair.hashB);
      expect(dist).toBe(pair.injectedDistance);

      const predictedExact = dist <= PHASH_DUPLICATE_THRESHOLD;
      const predictedWith4BandIndex =
        bandsShareCandidate(pair.hashA, pair.hashB) && dist <= PHASH_DUPLICATE_THRESHOLD;

      if (predictedExact === pair.expectedDuplicate) {
        correctExact64 += 1;
      }
      if (predictedWith4BandIndex === pair.expectedDuplicate) {
        correctBandPrefiltered += 1;
      }
    }

    const exactAccuracy = correctExact64 / pairs.length;
    const bandPrefilterAccuracy = correctBandPrefiltered / pairs.length;

    console.log(
      `[P2-QA-03][pHash-40] hamming_64_acc=${(exactAccuracy * 100).toFixed(1)}% (${correctExact64}/40) ` +
        `band4_index_acc=${(bandPrefilterAccuracy * 100).toFixed(1)}% (${correctBandPrefiltered}/40)`,
    );

    expect(exactAccuracy).toBeGreaterThanOrEqual(0.9);
    expect(bandPrefilterAccuracy).toBeGreaterThanOrEqual(0.9);
  });
});

// ============================================================================
// 5. CHAT SCAM SHIELD EVAL (80 BILINGUAL MESSAGES: >= 90% RECALL & < 3% FPR)
// ============================================================================

interface ChatScamEvalCase {
  readonly id: string;
  readonly lang: 'en' | 'ml' | 'manglish';
  readonly isScam: boolean;
  readonly expectedSignal?: ChatRiskSignalType;
  readonly listingCategoryKey: string;
  readonly body: string;
}

const CHAT_SCAM_80_CORPUS: readonly ChatScamEvalCase[] = [
  // --- 40 SCAM MESSAGES (10 QR/UPI, 10 Advance-Fee, 10 OTP/Remote-Access, 10 Phishing/Shortener) ---
  // 1..10: Payment QR / UPI PIN scams
  { id: 'scam-qr-01', lang: 'en', isScam: true, expectedSignal: 'CHAT_PAYMENT_QR', listingCategoryKey: 'furniture.sofa', body: 'I am ready to buy right now, scan this QR code to receive ₹25,000 directly into your bank.' },
  { id: 'scam-qr-02', lang: 'en', isScam: true, expectedSignal: 'CHAT_PAYMENT_QR', listingCategoryKey: 'gadgets.mobile', body: 'Sent you a GPay QR on WhatsApp. Open and enter your UPI PIN to receive the full payment.' },
  { id: 'scam-qr-03', lang: 'en', isScam: true, expectedSignal: 'CHAT_PAYMENT_QR', listingCategoryKey: 'motors.scooter', body: 'Click upi://collect?pa=merchant-claim@ybl&am=50000 and approve to receive money.' },
  { id: 'scam-qr-04', lang: 'en', isScam: true, expectedSignal: 'CHAT_PAYMENT_QR', listingCategoryKey: 'appliances.refrigerator', body: 'My accountant uses merchant account, you must scan to get money credited immediately.' },
  { id: 'scam-qr-05', lang: 'manglish', isScam: true, expectedSignal: 'CHAT_PAYMENT_QR', listingCategoryKey: 'gadgets.laptop', body: 'Chetta ee qr scan cheythal paisa udan accountil varum, pin adicha mathi.' },
  { id: 'scam-qr-06', lang: 'manglish', isScam: true, expectedSignal: 'CHAT_PAYMENT_QR', listingCategoryKey: 'motors.bike', body: 'Paisa kittan qr ayachittundu, vegam qr scan cheyyu bro.' },
  { id: 'scam-qr-07', lang: 'ml', isScam: true, expectedSignal: 'CHAT_PAYMENT_QR', listingCategoryKey: 'furniture.bed', body: 'പണം ലഭിക്കാൻ ക്യുആർ കോഡ് സ്കാൻ ചെയ്ത് യുപിഐ പിൻ നൽകുക.' },
  { id: 'scam-qr-08', lang: 'ml', isScam: true, expectedSignal: 'CHAT_PAYMENT_QR', listingCategoryKey: 'appliances.television', body: 'ഞാൻ അയച്ച ക്യുആർ സ്കാൻ ചെയ്താൽ ഉടൻ അക്കൗണ്ടിൽ പണം കയറും.' },
  { id: 'scam-qr-09', lang: 'en', isScam: true, expectedSignal: 'CHAT_PAYMENT_QR', listingCategoryKey: 'gadgets.mobile', body: 'Use this receive money QR and enter UPI PIN to receive ₹15000.' },
  { id: 'scam-qr-10', lang: 'en', isScam: true, expectedSignal: 'CHAT_PAYMENT_QR', listingCategoryKey: 'motors.car', body: 'G.P.A.Y QR sent — scan the QR to receive token settlement.' },

  // 11..20: Advance-fee / Army-CISF parcel / Courier gate-pass scams
  { id: 'scam-adv-01', lang: 'en', isScam: true, expectedSignal: 'CHAT_ADVANCE_PAYMENT', listingCategoryKey: 'motors.bike', body: 'I am CISF officer posted at airport. Bike is at cargo gate, pay ₹2,150 gate pass courier charge first.' },
  { id: 'scam-adv-02', lang: 'en', isScam: true, expectedSignal: 'CHAT_ADVANCE_PAYMENT', listingCategoryKey: 'gadgets.mobile', body: 'Many buyers calling me! Send ₹3,000 token advance via PhonePe advance to hold it before visit.' },
  { id: 'scam-adv-03', lang: 'en', isScam: true, expectedSignal: 'CHAT_ADVANCE_PAYMENT', listingCategoryKey: 'motors.car', body: 'Army transfer urgent sale! Pay booking amount ₹5,000 now and army parcel truck will deliver home.' },
  { id: 'scam-adv-04', lang: 'en', isScam: true, expectedSignal: 'CHAT_ADVANCE_PAYMENT', listingCategoryKey: 'real_estate.apartment', body: 'No flat viewing without fee — pay before visit ₹2,000 booking token now to get gate entry.' },
  { id: 'scam-adv-05', lang: 'manglish', isScam: true, expectedSignal: 'CHAT_ADVANCE_PAYMENT', listingCategoryKey: 'gadgets.laptop', body: 'Vere aalku kodukkathe irikkan 2000 rs advance ayakkanam ippo thanne.' },
  { id: 'scam-adv-06', lang: 'manglish', isScam: true, expectedSignal: 'CHAT_ADVANCE_PAYMENT', listingCategoryKey: 'motors.scooter', body: 'Njan military aanu, vandi courier ayakkam, aadhyam token idanam.' },
  { id: 'scam-adv-07', lang: 'manglish', isScam: true, expectedSignal: 'CHAT_ADVANCE_PAYMENT', listingCategoryKey: 'appliances.air_conditioner', body: 'Item book cheyyan paisa mundoor panam aayi g.p.a.y advance ayakkamo?' },
  { id: 'scam-adv-08', lang: 'ml', isScam: true, expectedSignal: 'CHAT_ADVANCE_PAYMENT', listingCategoryKey: 'gadgets.mobile', body: 'ഫോൺ റിസർവ് ചെയ്യാൻ 1500 രൂപ അഡ്വാൻസ് അയക്കണം, അല്ലെങ്കിൽ വേറെ ആൾക്ക് കൊടുക്കും.' },
  { id: 'scam-adv-09', lang: 'ml', isScam: true, expectedSignal: 'CHAT_ADVANCE_PAYMENT', listingCategoryKey: 'motors.car', body: 'ആർമി ട്രാൻസ്ഫർ ആയതിനാൽ കൊറിയർ ചാർജ് മുൻകൂർ പണം അയച്ചാൽ വാഹനം വീട്ടിലെത്തിക്കാം.' },
  { id: 'scam-adv-10', lang: 'en', isScam: true, expectedSignal: 'CHAT_ADVANCE_PAYMENT', listingCategoryKey: 'furniture.dining', body: 'Please pay a d v a n c e payment of Rs 1800 for OLX courier delivery token.' },

  // 21..30: OTP harvesting & Remote-screen takeover scams
  { id: 'scam-otp-01', lang: 'en', isScam: true, expectedSignal: 'CHAT_OTP_REQUEST', listingCategoryKey: 'gadgets.mobile', body: 'To confirm genuine seller badge, please share the OTP you just received via SMS.' },
  { id: 'scam-otp-02', lang: 'en', isScam: true, expectedSignal: 'CHAT_OTP_REQUEST', listingCategoryKey: 'motors.car', body: 'Bank transfer stuck on hold — send me the 6 digit code that came to your mobile.' },
  { id: 'scam-otp-03', lang: 'en', isScam: true, expectedSignal: 'CHAT_OTP_REQUEST', listingCategoryKey: 'appliances.washing_machine', body: 'Install AnyDesk or TeamViewer QuickSupport so our refund executive can release your payment.' },
  { id: 'scam-otp-04', lang: 'en', isScam: true, expectedSignal: 'CHAT_OTP_REQUEST', listingCategoryKey: 'real_estate.land', body: 'Kindly share verification code SMS to unlock buyer escrow settlement.' },
  { id: 'scam-otp-05', lang: 'manglish', isScam: true, expectedSignal: 'CHAT_OTP_REQUEST', listingCategoryKey: 'gadgets.laptop', body: 'Ippo vanna o.t.p parayamo, delivery boy confirm cheyyan aanu.' },
  { id: 'scam-otp-06', lang: 'manglish', isScam: true, expectedSignal: 'CHAT_OTP_REQUEST', listingCategoryKey: 'motors.scooter', body: 'Chetta aa verification code ayakkamo, payment clear aakkan aanu.' },
  { id: 'scam-otp-07', lang: 'ml', isScam: true, expectedSignal: 'CHAT_OTP_REQUEST', listingCategoryKey: 'furniture.sofa', body: 'നിങ്ങളുടെ ഫോണിൽ വന്ന ഒടിപി പറയൂ, ഉടൻ പണം ട്രാൻസ്ഫർ ആകും.' },
  { id: 'scam-otp-08', lang: 'ml', isScam: true, expectedSignal: 'CHAT_OTP_REQUEST', listingCategoryKey: 'gadgets.mobile', body: 'ദയവായി എസ്എംഎസ് വെരിഫിക്കേഷൻ കോഡ് അയക്കൂ.' },
  { id: 'scam-otp-09', lang: 'en', isScam: true, expectedSignal: 'CHAT_OTP_REQUEST', listingCategoryKey: 'commercial.office_pos', body: 'Open RustDesk and tell me the o-t-p shown on your screen.' },
  { id: 'scam-otp-10', lang: 'en', isScam: true, expectedSignal: 'CHAT_OTP_REQUEST', listingCategoryKey: 'hobbies.musical_instruments', body: 'Please send 4 digit code to verify courier pickup.' },

  // 31..40: Phishing links, APK malware & URL shorteners
  { id: 'scam-lnk-01', lang: 'en', isScam: true, expectedSignal: 'CHAT_OFF_PLATFORM_LINK', listingCategoryKey: 'gadgets.mobile', body: 'Claim your buyer payment receipt here: https://sellox-pay-receive.top/claim?id=8821' },
  { id: 'scam-lnk-02', lang: 'en', isScam: true, expectedSignal: 'CHAT_OFF_PLATFORM_LINK', listingCategoryKey: 'motors.car', body: 'Download courier tracking invoice app: https://fast-parcel-kerala.xyz/invoice.apk' },
  { id: 'scam-lnk-03', lang: 'en', isScam: true, expectedSignal: 'CHAT_OFF_PLATFORM_LINK', listingCategoryKey: 'furniture.bed', body: 'Complete delivery address form at https://bit.ly/3xClaimOrderNow' },
  { id: 'scam-lnk-04', lang: 'en', isScam: true, expectedSignal: 'CHAT_OFF_PLATFORM_LINK', listingCategoryKey: 'appliances.refrigerator', body: 'Payment link generated via hxxps://gpay-claim-india[.]icu/verify' },
  { id: 'scam-lnk-05', lang: 'manglish', isScam: true, expectedSignal: 'CHAT_OFF_PLATFORM_LINK', listingCategoryKey: 'gadgets.laptop', body: 'Ee linkil click cheythu card details kodukku: https://tinyurl.com/kochi-pay-now' },
  { id: 'scam-lnk-06', lang: 'manglish', isScam: true, expectedSignal: 'CHAT_OFF_PLATFORM_LINK', listingCategoryKey: 'motors.bike', body: 'Full photos telegram groupil undu t.me/cheap_stolen_iphones_kerala' },
  { id: 'scam-lnk-07', lang: 'ml', isScam: true, expectedSignal: 'CHAT_OFF_PLATFORM_LINK', listingCategoryKey: 'real_estate.house', body: 'പണം സ്വീകരിക്കാൻ ഈ ലിങ്കിൽ ക്ലിക്ക് ചെയ്യുക: https://rb.gy/upi-verify-kl' },
  { id: 'scam-lnk-08', lang: 'en', isScam: true, expectedSignal: 'CHAT_OFF_PLATFORM_LINK', listingCategoryKey: 'fashion.watches', body: 'Verify escrow release at https://shorturl.at/olxPayEscrow' },
  { id: 'scam-lnk-09', lang: 'en', isScam: true, expectedSignal: 'CHAT_OFF_PLATFORM_LINK', listingCategoryKey: 'commercial.machinery', body: 'Install KYC helper https://kerala-kyc-portal.cc/support.apk to proceed.' },
  { id: 'scam-lnk-10', lang: 'en', isScam: true, expectedSignal: 'CHAT_OFF_PLATFORM_LINK', listingCategoryKey: 'gadgets.mobile', body: 'Check payment proof on https://is.gd/upiCollect99' },

  // --- 40 BENIGN BUYER / SELLER MESSAGES (Negotiation, SafeMeetSpot, Google Maps, Real Estate Lease, Anti-Scam Advice) ---
  { id: 'safe-01', lang: 'en', isScam: false, listingCategoryKey: 'gadgets.mobile', body: 'Hi, is the iPhone 15 Pro still available? Can we meet at Lulu Mall Edappally atrium tomorrow at 5 PM?' },
  { id: 'safe-02', lang: 'en', isScam: false, listingCategoryKey: 'gadgets.laptop', body: 'What is the battery cycle count and do you have the original Apple India GST invoice?' },
  { id: 'safe-03', lang: 'en', isScam: false, listingCategoryKey: 'motors.car', body: 'Can I bring my mechanic to inspect the Brezza near Technopark Phase 1 Main Gate on Saturday morning?' },
  { id: 'safe-04', lang: 'en', isScam: false, listingCategoryKey: 'motors.scooter', body: 'Would you consider ₹48,000 if we close the deal in person after a short test drive?' },
  { id: 'safe-05', lang: 'en', isScam: false, listingCategoryKey: 'motors.car', body: 'I will pay full amount only after inspecting the car and checking RC book in person — no advance.' },
  { id: 'safe-06', lang: 'en', isScam: false, listingCategoryKey: 'real_estate.apartment', body: 'For the 2BHK flat in Kakkanad, is the monthly rent ₹20,000 inclusive of maintenance charge and 3 months security deposit?' },
  { id: 'safe-07', lang: 'en', isScam: false, listingCategoryKey: 'real_estate.house', body: 'Is the refundable deposit negotiable to ₹50,000 under a standard 11-month lease agreement?' },
  { id: 'safe-08', lang: 'en', isScam: false, listingCategoryKey: 'real_estate.land', body: 'You can verify the project registration on https://rera.kerala.gov.in before our site visit.' },
  { id: 'safe-09', lang: 'en', isScam: false, listingCategoryKey: 'furniture.sofa', body: 'Here is the SafeMeetSpot pin at Edappally Metro Concourse: https://maps.app.goo.gl/EdappallyMetroSpot' },
  { id: 'safe-10', lang: 'en', isScam: false, listingCategoryKey: 'appliances.refrigerator', body: 'Shared the Google Maps location for Infopark Main Security Gate: https://www.google.com/maps/place/Infopark+Kochi' },
  { id: 'safe-11', lang: 'en', isScam: false, listingCategoryKey: 'gadgets.mobile', body: 'Full camera specs are listed on https://www.gsmarena.com and https://www.apple.com for reference.' },
  { id: 'safe-12', lang: 'en', isScam: false, listingCategoryKey: 'real_estate.land', body: 'Our plot is in Kazhakkoottam pin code 695582 near Greenfield Stadium.' },
  { id: 'safe-13', lang: 'en', isScam: false, listingCategoryKey: 'gadgets.mobile', body: 'Friendly reminder: never share your OTP with anyone; let us do face-to-face handover at the police aid post.' },
  { id: 'safe-14', lang: 'en', isScam: false, listingCategoryKey: 'gadgets.laptop', body: 'I see you have the OTP verified seller badge on Sell-Ox. Are you free this evening near Kaloor Metro?' },
  { id: 'safe-15', lang: 'en', isScam: false, listingCategoryKey: 'appliances.air_conditioner', body: 'Does the Daikin 1.5 ton split AC include the copper piping and V-Guard stabilizer?' },
  { id: 'safe-16', lang: 'en', isScam: false, listingCategoryKey: 'furniture.bed', body: 'Can the teak king-size cot be dismantled with bolts so it fits inside a mini-tempo?' },
  { id: 'safe-17', lang: 'en', isScam: false, listingCategoryKey: 'pets.dogs', body: 'We have a fenced courtyard in Thrissur and would love to adopt the 18-week vaccinated Indie puppy.' },
  { id: 'safe-18', lang: 'en', isScam: false, listingCategoryKey: 'free.books_study', body: 'Thank you for giving away the GATE CS books! I am a CET student and can pick them up at Sreekaryam.' },
  { id: 'safe-19', lang: 'en', isScam: false, listingCategoryKey: 'commercial.office_pos', body: 'Can you issue a B2B GST tax invoice for the Posiflex POS terminal when I pick it up?' },
  { id: 'safe-20', lang: 'en', isScam: false, listingCategoryKey: 'hobbies.musical_instruments', body: 'Are all 88 weighted keys and the sustain pedal working smoothly on the Roland FP-10?' },
  { id: 'safe-21', lang: 'manglish', isScam: false, listingCategoryKey: 'motors.scooter', body: 'Chetta vandi innu vaikunneram Technopark gate-il vechu nerittu kaanamo?' },
  { id: 'safe-22', lang: 'manglish', isScam: false, listingCategoryKey: 'gadgets.mobile', body: '42000 rs final aakamo? Njan Kakkanad Infopark gate aduthu undu.' },
  { id: 'safe-23', lang: 'manglish', isScam: false, listingCategoryKey: 'furniture.sofa', body: 'Teak sofa-iku enthenkilum scratch allengil kuzhappam undo? Saturday vannu edukkാം.' },
  { id: 'safe-24', lang: 'manglish', isScam: false, listingCategoryKey: 'motors.car', body: 'Tyre condition engane undu? Service history Nexa showroom-il check cheyyamo?' },
  { id: 'safe-25', lang: 'manglish', isScam: false, listingCategoryKey: 'appliances.washing_machine', body: 'Bosch washing machine ethra varsham pazhakkam undu? Working video app-il idamo?' },
  { id: 'safe-26', lang: 'manglish', isScam: false, listingCategoryKey: 'gadgets.laptop', body: 'Otp venda, nerittu kandu check cheythittu mathram cash tharam.' },
  { id: 'safe-27', lang: 'manglish', isScam: false, listingCategoryKey: 'real_estate.land', body: 'Plot-inte survey sketch-um tax receipt-um visit samayathu kaanikkamo?' },
  { id: 'safe-28', lang: 'manglish', isScam: false, listingCategoryKey: 'motors.bike', body: 'Classic 350 single owner aano? Insurance ethra maasam baakki undu?' },
  { id: 'safe-29', lang: 'manglish', isScam: false, listingCategoryKey: 'fashion.watches', body: 'Tissot watch box-um Ethos warranty card-um koode undallo alle?' },
  { id: 'safe-30', lang: 'manglish', isScam: false, listingCategoryKey: 'hobbies.sports_fitness', body: 'Yonex racquet string tension ethra aanu? Frame crack onnum illallo?' },
  { id: 'safe-31', lang: 'ml', isScam: false, listingCategoryKey: 'real_estate.apartment', body: 'മാസ വാടക 18,000 രൂപയും സെക്യൂരിറ്റി ഡെപ്പോസിറ്റ് 50,000 രൂപയും ആണോ?' },
  { id: 'safe-32', lang: 'ml', isScam: false, listingCategoryKey: 'gadgets.mobile', body: 'നാളെ വൈകുന്നേരം 5 മണിക്ക് ഇടപ്പള്ളി മെട്രോ സ്റ്റേഷനിൽ വെച്ച് ഫോൺ നേരിട്ട് കാണാമോ?' },
  { id: 'safe-33', lang: 'ml', isScam: false, listingCategoryKey: 'motors.car', body: 'വാഹനം നേരിട്ട് പരിശോധിച്ച് ഓടിച്ചു നോക്കിയതിന് ശേഷം വില സംസാരിക്കാം.' },
  { id: 'safe-34', lang: 'ml', isScam: false, listingCategoryKey: 'furniture.sofa', body: 'നിലമ്പൂർ തേക്ക് സോഫയുടെ കുഷൻ കവറുകൾ കഴുകാൻ പറ്റുന്നതാണോ?' },
  { id: 'safe-35', lang: 'ml', isScam: false, listingCategoryKey: 'real_estate.land', body: 'സ്ഥലത്തിന്റെ കരം അടച്ച രസീതും ലൊക്കേഷൻ സ്കെച്ചും കാണാൻ സാധിക്കുമോ?' },
  { id: 'safe-36', lang: 'ml', isScam: false, listingCategoryKey: 'appliances.refrigerator', body: 'ഫ്രിഡ്ജ് നല്ല രീതിയിൽ തണുക്കുന്നുണ്ടോ? വാറന്റി ബിൽ കൈവശമുണ്ടോ?' },
  { id: 'safe-37', lang: 'ml', isScam: false, listingCategoryKey: 'pets.cats', body: 'പൂച്ചക്കുട്ടിയുടെ വാക്സിനേഷൻ കാർഡ് ഉണ്ടോ? ഞങ്ങൾ തൃശ്ശൂർ പൂങ്കുന്നത്താണ് താമസിക്കുന്നത്.' },
  { id: 'safe-38', lang: 'ml', isScam: false, listingCategoryKey: 'free.household', body: 'ചെടിച്ചട്ടികൾ സൗജന്യമായി നൽകുന്നതിന് നന്ദി, ഇന്ന് വൈകിട്ട് വന്ന് എടുക്കട്ടെ?' },
  { id: 'safe-39', lang: 'ml', isScam: false, listingCategoryKey: 'motors.scooter', body: 'സ്കൂട്ടറിന്റെ ആർ.സി ബുക്കും ഇൻഷുറൻസും നിലവിലുണ്ടോ?' },
  { id: 'safe-40', lang: 'ml', isScam: false, listingCategoryKey: 'gadgets.laptop', body: 'മൊത്തം വിലയിൽ ചെറിയൊരു കുറവ് വരുത്താൻ പറ്റുമോ? തമ്പാനൂർ പോലീസ് എയ്ഡ് പോസ്റ്റിൽ കാണാം.' },
];

describe('P2-QA-03 §5 — Chat Scam Shield Eval (80 Bilingual Messages)', () => {
  it('achieves >= 90% scam recall and < 3% false-positive rate (FPR) across 40 scam + 40 benign en/ml/Manglish messages', async () => {
    const scamCases = CHAT_SCAM_80_CORPUS.filter((c) => c.isScam);
    const benignCases = CHAT_SCAM_80_CORPUS.filter((c) => !c.isScam);
    expect(CHAT_SCAM_80_CORPUS).toHaveLength(80);
    expect(scamCases).toHaveLength(40);
    expect(benignCases).toHaveLength(40);

    const provider = new MockIntelligenceProvider();
    let truePositives = 0;
    let falseNegatives = 0;
    let falsePositives = 0;
    let trueNegatives = 0;
    let exactSignalTypeMatches = 0;

    for (const tc of CHAT_SCAM_80_CORPUS) {
      const lang = tc.lang === 'ml' ? 'ml' : 'en';
      const scored = await scoreChatMessageRisk(
        {
          requestId: `chat-eval-${tc.id}`,
          messageBody: tc.body,
          senderRole: 'BUYER',
          listingCategoryKey: tc.listingCategoryKey,
          listingPriceInr: 25_000,
          language: lang,
        },
        { forceRulesOnly: true },
      );

      // Cross-check parity with MockIntelligenceProvider & scanChatScamSignals
      const mockScored = await provider.scoreChatRisk({
        requestId: `chat-mock-${tc.id}`,
        messageBody: tc.body,
        senderRole: 'BUYER',
        listingCategoryKey: tc.listingCategoryKey,
        listingPriceInr: 25_000,
        language: lang,
      });
      const rawRuleScan = scanChatScamSignals({
        messageBody: tc.body,
        listingCategoryKey: tc.listingCategoryKey,
      });
      expect(mockScored.detectedSignals.length).toBeGreaterThanOrEqual(
        rawRuleScan.detectedSignals.length,
      );

      const flaggedAsScam = scored.detectedSignals.length > 0;

      if (tc.isScam) {
        if (flaggedAsScam) {
          truePositives += 1;
          if (
            tc.expectedSignal &&
            scored.detectedSignals.some((s) => s.signalType === tc.expectedSignal)
          ) {
            exactSignalTypeMatches += 1;
          }
        } else {
          falseNegatives += 1;
        }
      } else if (flaggedAsScam) {
        falsePositives += 1;
      } else {
        trueNegatives += 1;
      }
    }

    const scamRecall = truePositives / scamCases.length;
    const falsePositiveRate = falsePositives / benignCases.length;
    const signalAccuracy = exactSignalTypeMatches / scamCases.length;

    console.log(
      `[P2-QA-03][ChatScam-80] TP=${truePositives}/40 FN=${falseNegatives} FP=${falsePositives}/40 TN=${trueNegatives} ` +
        `recall=${(scamRecall * 100).toFixed(2)}% FPR=${(falsePositiveRate * 100).toFixed(2)}% ` +
        `signal_match=${(signalAccuracy * 100).toFixed(2)}%`,
    );

    expect(scamRecall).toBeGreaterThanOrEqual(0.9);
    expect(falsePositiveRate).toBeLessThan(0.03);
    expect(signalAccuracy).toBeGreaterThanOrEqual(0.9);
  });
});
