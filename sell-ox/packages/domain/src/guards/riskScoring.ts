import type { RiskLevel, RiskSignalType } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';

/** Auto-hold threshold for composite listing risk score (`>= 80`). */
export const AUTO_HOLD_RISK_THRESHOLD = 80;

/** Maximum Hamming distance for cross-seller perceptual hash duplicate match (`<= 6`). */
export const PHASH_DUPLICATE_HAMMING_THRESHOLD = 6;

/** Price anomaly cutoff as a fraction of category median (`< 35%`). */
export const PRICE_ANOMALY_RATIO_THRESHOLD = 0.35;

/** Minimum relist count triggering relist-spam signal (`>= 3`). */
export const RELIST_SPAM_THRESHOLD = 3;

/** Hard cap on promoted/boosted listings shown per search/feed page (`<= 2`). */
export const MAX_PROMOTED_PER_PAGE = 2;

export const RISK_SIGNAL_WEIGHTS = Object.freeze({
  DUPLICATE_PHOTO: 45,
  PRICE_ANOMALY: 30,
  RELIST_SPAM: 25,
  PROHIBITED_CONTENT: 80,
} as const);

export interface ListingRiskSignal {
  readonly type: Extract<
    RiskSignalType,
    'DUPLICATE_PHOTO' | 'PRICE_ANOMALY' | 'RELIST_SPAM' | 'PROHIBITED_CONTENT'
  >;
  readonly weight: number;
  readonly detail: string;
}

export interface ListingRiskInput {
  readonly priceInr: number;
  readonly categoryMedianPriceInr?: number | null;
  readonly relistCount?: number;
  readonly crossSellerPhashDistances?: readonly number[];
  readonly prohibitedKeywordHits?: readonly string[];
  readonly additionalScore?: number;
}

export interface ListingRiskEvaluation {
  readonly score: number;
  readonly riskLevel: RiskLevel;
  readonly shouldAutoHold: boolean;
  readonly signals: readonly ListingRiskSignal[];
}

/**
 * Derives canonical `RiskLevel` from a `0..100` risk score.
 */
export function deriveListingRiskLevel(score: number): RiskLevel {
  if (score >= AUTO_HOLD_RISK_THRESHOLD) {
    return 'HIGH';
  }
  if (score >= 40) {
    return 'MEDIUM';
  }
  return 'LOW';
}

/**
 * Computes bitwise Hamming distance between two equal-length hex perceptual hashes.
 */
export function computePhashHammingDistance(hashA: string, hashB: string): number {
  const a = hashA.trim().toLowerCase();
  const b = hashB.trim().toLowerCase();

  if (a.length === 0 || a.length !== b.length) {
    throw DomainError.validation('Perceptual hashes must be non-empty strings of equal length', [
      { field: 'phash', issue: 'length_mismatch', message: 'Hashes must have equal length' },
    ]);
  }

  let distance = 0;
  for (let i = 0; i < a.length; i += 1) {
    const nibbleA = Number.parseInt(a[i] as string, 16);
    const nibbleB = Number.parseInt(b[i] as string, 16);
    if (Number.isNaN(nibbleA) || Number.isNaN(nibbleB)) {
      throw DomainError.validation('Perceptual hashes must contain valid hexadecimal characters', [
        { field: 'phash', issue: 'invalid_hex', message: 'Invalid hex character in hash' },
      ]);
    }
    let xor = nibbleA ^ nibbleB;
    while (xor > 0) {
      distance += xor & 1;
      xor >>= 1;
    }
  }
  return distance;
}

/**
 * Composite pure listing risk scorer evaluating:
 * - Cross-seller pHash duplicate (`Hamming <= 6`)
 * - Price anomaly (`priceInr < 35%` of category median)
 * - Relist spam (`relistCount >= 3`)
 * - Prohibited keyword hit
 *
 * Clamped to `[0, 100]`; triggers `shouldAutoHold` at `>= 80`.
 */
export function evaluateListingRiskScore(input: ListingRiskInput): ListingRiskEvaluation {
  const signals: ListingRiskSignal[] = [];
  let rawScore = input.additionalScore ?? 0;

  if (input.crossSellerPhashDistances && input.crossSellerPhashDistances.length > 0) {
    const minDistance = Math.min(...input.crossSellerPhashDistances);
    if (minDistance <= PHASH_DUPLICATE_HAMMING_THRESHOLD) {
      rawScore += RISK_SIGNAL_WEIGHTS.DUPLICATE_PHOTO;
      signals.push({
        type: 'DUPLICATE_PHOTO',
        weight: RISK_SIGNAL_WEIGHTS.DUPLICATE_PHOTO,
        detail: `Cross-seller pHash Hamming distance ${minDistance} <= ${PHASH_DUPLICATE_HAMMING_THRESHOLD}`,
      });
    }
  }

  if (
    input.categoryMedianPriceInr !== undefined &&
    input.categoryMedianPriceInr !== null &&
    input.categoryMedianPriceInr > 0 &&
    input.priceInr > 0
  ) {
    const ratio = input.priceInr / input.categoryMedianPriceInr;
    if (ratio < PRICE_ANOMALY_RATIO_THRESHOLD) {
      rawScore += RISK_SIGNAL_WEIGHTS.PRICE_ANOMALY;
      signals.push({
        type: 'PRICE_ANOMALY',
        weight: RISK_SIGNAL_WEIGHTS.PRICE_ANOMALY,
        detail: `Price is ${(ratio * 100).toFixed(1)}% of median (< ${PRICE_ANOMALY_RATIO_THRESHOLD * 100}%)`,
      });
    }
  }

  const relistCount = input.relistCount ?? 0;
  if (relistCount >= RELIST_SPAM_THRESHOLD) {
    rawScore += RISK_SIGNAL_WEIGHTS.RELIST_SPAM;
    signals.push({
      type: 'RELIST_SPAM',
      weight: RISK_SIGNAL_WEIGHTS.RELIST_SPAM,
      detail: `Listing relisted ${relistCount} times (>= ${RELIST_SPAM_THRESHOLD})`,
    });
  }

  if (input.prohibitedKeywordHits && input.prohibitedKeywordHits.length > 0) {
    rawScore += RISK_SIGNAL_WEIGHTS.PROHIBITED_CONTENT;
    signals.push({
      type: 'PROHIBITED_CONTENT',
      weight: RISK_SIGNAL_WEIGHTS.PROHIBITED_CONTENT,
      detail: `Matched prohibited keywords: ${input.prohibitedKeywordHits.join(', ')}`,
    });
  }

  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const riskLevel = deriveListingRiskLevel(score);
  const shouldAutoHold = score >= AUTO_HOLD_RISK_THRESHOLD;

  return Object.freeze({
    score,
    riskLevel,
    shouldAutoHold,
    signals: Object.freeze(signals),
  });
}

/**
 * Asserts the promoted/boosted count on a single pagination page does not exceed `MAX_PROMOTED_PER_PAGE`.
 */
export function assertPromotedCountWithinCap(
  promotedCount: number,
  maxPromoted: number = MAX_PROMOTED_PER_PAGE,
): void {
  if (promotedCount > maxPromoted) {
    throw DomainError.conflict(
      `Promoted listings per page (${promotedCount}) exceeds cap (${maxPromoted})`,
    );
  }
}

/**
 * Enforces the `<= MAX_PROMOTED_PER_PAGE` cap on a page of results by retaining
 * all organic items and at most `maxPromoted` promoted items in their original order.
 */
export function capPromotedPerPage<T>(
  items: readonly T[],
  isPromoted: (item: T) => boolean,
  maxPromoted: number = MAX_PROMOTED_PER_PAGE,
): readonly T[] {
  let promotedKept = 0;
  const result: T[] = [];

  for (const item of items) {
    if (isPromoted(item)) {
      if (promotedKept < maxPromoted) {
        result.push(item);
        promotedKept += 1;
      }
      continue;
    }
    result.push(item);
  }

  return Object.freeze(result);
}
