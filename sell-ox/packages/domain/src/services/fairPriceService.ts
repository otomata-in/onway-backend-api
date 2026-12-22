import type { PriceVerdict } from '@sellox/contracts';
import type {
  PricePeerSummaryRow,
  PricePeersQueryInput,
  PricePeersResult,
} from '@sellox/db';

/** Minimum peer sample required before emitting a non-`UNKNOWN` verdict. */
export const FAIR_PRICE_MIN_PEERS = 5 as const;

/** Default lookback window in days for sold peer comps. */
export const FAIR_PRICE_DEFAULT_WINDOW_DAYS = 90 as const;

export type PricePerUnitKind = 'sqft' | 'cent' | 'acre' | 'km' | 'unit';

export interface PricePerUnitCue {
  readonly unit: PricePerUnitKind;
  readonly label: string;
  readonly valueInr: number;
  readonly formatted: string;
}

export interface FairPriceIqrRange {
  readonly p25Inr: number;
  readonly medianInr: number;
  readonly p75Inr: number;
  readonly iqrInr: number;
  readonly minInr: number | null;
  readonly maxInr: number | null;
}

export interface PricePerUnitHints {
  readonly areaSqft?: number | null;
  readonly areaCent?: number | null;
  readonly areaAcre?: number | null;
  readonly odometerKm?: number | null;
  readonly unitCount?: number | null;
  readonly unitLabel?: string | null;
}

export interface FairPriceAssessment {
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly verdict: PriceVerdict;
  readonly insufficientSample: boolean;
  readonly peerCount: number;
  readonly windowDays: number;
  readonly range: FairPriceIqrRange | null;
  readonly confidenceScore: number;
  readonly deltaFromMedianPct: number | null;
  readonly pricePerUnit: PricePerUnitCue | null;
  readonly peers: readonly PricePeerSummaryRow[];
}

export interface EvaluateFairPriceInput extends PricePeersQueryInput, PricePerUnitHints {}

/**
 * Injectable port wrapping `P2-DB-01`'s `queryPricePeers`.
 */
export interface FairPricePeerProvider {
  queryPricePeers(input: PricePeersQueryInput): Promise<PricePeersResult>;
}

/**
 * Formats a whole-rupee INR amount with Indian grouping (`en-IN`).
 */
export function formatInrAmount(amountInr: number): string {
  const rounded = Math.round(amountInr);
  return `₹${rounded.toLocaleString('en-IN')}`;
}

/**
 * Computes the IQR-based `PriceVerdict` (`GOOD` / `FAIR` / `HIGH` / `UNKNOWN`).
 * Always returns `'UNKNOWN'` when fewer than `FAIR_PRICE_MIN_PEERS` (5) peers exist.
 */
export function computeFairPriceVerdict(
  targetPriceInr: number | undefined,
  peerCount: number,
  p25Inr: number | null,
  p75Inr: number | null,
): PriceVerdict {
  if (
    peerCount < FAIR_PRICE_MIN_PEERS ||
    targetPriceInr === undefined ||
    !Number.isFinite(targetPriceInr) ||
    targetPriceInr <= 0 ||
    p25Inr === null ||
    p75Inr === null
  ) {
    return 'UNKNOWN';
  }

  if (targetPriceInr <= p25Inr) {
    return 'GOOD';
  }
  if (targetPriceInr <= p75Inr) {
    return 'FAIR';
  }
  return 'HIGH';
}

/**
 * Computes a normalized `[0, 1]` confidence score from peer count and IQR tightness.
 * Returns `0` when `< 5` peers are available.
 */
export function computeConfidenceScore(
  peerCount: number,
  p25Inr: number | null,
  medianInr: number | null,
  p75Inr: number | null,
): number {
  if (
    peerCount < FAIR_PRICE_MIN_PEERS ||
    p25Inr === null ||
    medianInr === null ||
    p75Inr === null ||
    medianInr <= 0
  ) {
    return 0;
  }

  const sampleFactor = Math.min(1, peerCount / 25);
  const relativeIqr = Math.max(0, (p75Inr - p25Inr) / medianInr);
  // Tighter IQR dispersion yields higher confidence; very wide spread dampens score.
  const dispersionFactor = 1 / (1 + relativeIqr);
  const raw = 0.65 * sampleFactor + 0.35 * dispersionFactor;
  return Number(Math.max(0.1, Math.min(1, raw)).toFixed(2));
}

/**
 * Computes a concise price-per-unit formatting cue (e.g., `₹4,250/sqft`, `₹6,50,000/cent`).
 */
export function formatPricePerUnitCue(
  priceInr: number | undefined,
  hints?: PricePerUnitHints,
): PricePerUnitCue | null {
  if (!hints || priceInr === undefined || !Number.isFinite(priceInr) || priceInr <= 0) {
    return null;
  }

  const build = (
    unit: PricePerUnitKind,
    label: string,
    divisor: number,
  ): PricePerUnitCue => {
    const valueInr = Math.round(priceInr / divisor);
    return {
      unit,
      label,
      valueInr,
      formatted: `${formatInrAmount(valueInr)}/${label}`,
    };
  };

  if (typeof hints.areaSqft === 'number' && Number.isFinite(hints.areaSqft) && hints.areaSqft > 0) {
    return build('sqft', 'sqft', hints.areaSqft);
  }
  if (typeof hints.areaCent === 'number' && Number.isFinite(hints.areaCent) && hints.areaCent > 0) {
    return build('cent', 'cent', hints.areaCent);
  }
  if (typeof hints.areaAcre === 'number' && Number.isFinite(hints.areaAcre) && hints.areaAcre > 0) {
    return build('acre', 'acre', hints.areaAcre);
  }
  if (
    typeof hints.odometerKm === 'number' &&
    Number.isFinite(hints.odometerKm) &&
    hints.odometerKm > 0
  ) {
    return build('km', 'km', hints.odometerKm);
  }
  if (
    typeof hints.unitCount === 'number' &&
    Number.isFinite(hints.unitCount) &&
    hints.unitCount > 0 &&
    typeof hints.unitLabel === 'string' &&
    hints.unitLabel.trim().length > 0
  ) {
    return build('unit', hints.unitLabel.trim(), hints.unitCount);
  }

  return null;
}

/**
 * Pure transformer converting `P2-DB-01` `PricePeersResult` into a rich `FairPriceAssessment`.
 */
export function assessFairPriceFromPeers(
  peerStats: PricePeersResult,
  options?: {
    readonly targetPriceInr?: number;
    readonly unitHints?: PricePerUnitHints;
  },
): FairPriceAssessment {
  const insufficientSample =
    peerStats.insufficientSample ||
    peerStats.peerCount < FAIR_PRICE_MIN_PEERS ||
    peerStats.p25Inr === null ||
    peerStats.medianInr === null ||
    peerStats.p75Inr === null;

  const targetPriceInr = options?.targetPriceInr;
  const verdict: PriceVerdict = insufficientSample
    ? 'UNKNOWN'
    : targetPriceInr !== undefined
      ? computeFairPriceVerdict(
          targetPriceInr,
          peerStats.peerCount,
          peerStats.p25Inr,
          peerStats.p75Inr,
        )
      : peerStats.verdict;

  const range: FairPriceIqrRange | null = insufficientSample
    ? null
    : {
        p25Inr: peerStats.p25Inr!,
        medianInr: peerStats.medianInr!,
        p75Inr: peerStats.p75Inr!,
        iqrInr: peerStats.iqrInr ?? peerStats.p75Inr! - peerStats.p25Inr!,
        minInr: peerStats.minInr,
        maxInr: peerStats.maxInr,
      };

  const confidenceScore = insufficientSample
    ? 0
    : computeConfidenceScore(
        peerStats.peerCount,
        peerStats.p25Inr,
        peerStats.medianInr,
        peerStats.p75Inr,
      );

  const deltaFromMedianPct =
    !insufficientSample &&
    targetPriceInr !== undefined &&
    Number.isFinite(targetPriceInr) &&
    targetPriceInr > 0 &&
    peerStats.medianInr !== null &&
    peerStats.medianInr > 0
      ? Number((((targetPriceInr - peerStats.medianInr) / peerStats.medianInr) * 100).toFixed(1))
      : null;

  const cuePrice =
    targetPriceInr !== undefined && targetPriceInr > 0
      ? targetPriceInr
      : range?.medianInr;

  const pricePerUnit = formatPricePerUnitCue(cuePrice, options?.unitHints);

  return {
    modeKey: peerStats.modeKey,
    categoryKey: peerStats.categoryKey,
    verdict,
    insufficientSample,
    peerCount: peerStats.peerCount,
    windowDays: peerStats.windowDays,
    range,
    confidenceScore,
    deltaFromMedianPct,
    pricePerUnit,
    peers: peerStats.peers,
  };
}

/**
 * Fair-Price Valuation Service (`P2-DOM-02`).
 *
 * Delegates comparable-peer SQL stats to an injectable `FairPricePeerProvider`
 * backed by `P2-DB-01`'s `queryPricePeers`, computing IQR verdict (`GOOD`/`FAIR`/`HIGH`/`UNKNOWN`),
 * confidence score, median delta %, and price-per-unit formatting cues.
 */
export class FairPriceService {
  private readonly peerProvider: FairPricePeerProvider;

  constructor(peerProvider: FairPricePeerProvider) {
    this.peerProvider = peerProvider;
  }

  public async evaluate(input: EvaluateFairPriceInput): Promise<FairPriceAssessment> {
    const {
      areaSqft,
      areaCent,
      areaAcre,
      odometerKm,
      unitCount,
      unitLabel,
      ...queryInput
    } = input;

    const peerStats = await this.peerProvider.queryPricePeers({
      ...queryInput,
      windowDays: queryInput.windowDays ?? FAIR_PRICE_DEFAULT_WINDOW_DAYS,
    });

    return assessFairPriceFromPeers(peerStats, {
      ...(input.targetPriceInr !== undefined ? { targetPriceInr: input.targetPriceInr } : {}),
      unitHints: {
        ...(areaSqft !== undefined ? { areaSqft } : {}),
        ...(areaCent !== undefined ? { areaCent } : {}),
        ...(areaAcre !== undefined ? { areaAcre } : {}),
        ...(odometerKm !== undefined ? { odometerKm } : {}),
        ...(unitCount !== undefined ? { unitCount } : {}),
        ...(unitLabel !== undefined ? { unitLabel } : {}),
      },
    });
  }
}
