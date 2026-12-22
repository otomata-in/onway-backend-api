import type { Logger } from '@sellox/config';
import {
  type ListingRiskScanJobPayload,
  ListingRiskScanJobPayloadSchema,
  type RiskLevel,
  type RiskSignalType,
  RT_SERVER_EVENTS,
} from '@sellox/contracts/core';
import { scanProhibitedContent } from '@sellox/intelligence';
import type { RealtimeSocketEmitter } from '../lib/socket-emitter.js';

/** Default quarantine score threshold (`0..100`) triggering auto-hold to `PENDING_REVIEW`. */
export const RISK_AUTO_QUARANTINE_SCORE = 80 as const;

/** New account age window (hours) considered high-velocity risk in Phase 1. */
export const NEW_ACCOUNT_WINDOW_HOURS = 24 as const;

/** Recent listing count inside `NEW_ACCOUNT_WINDOW_HOURS` triggering `NEW_ACCOUNT` signal. */
export const NEW_ACCOUNT_VELOCITY_THRESHOLD = 3 as const;

/** Maximum 64-bit Hamming distance for cross-seller duplicate photo detection (`P2-WRK-03`). */
export const PHASH_DUPE_MAX_HAMMING = 6 as const;

/** Price anomaly ratio threshold (`< 35%` of peer median triggers `PRICE_ANOMALY`). */
export const PRICE_ANOMALY_RATIO_THRESHOLD = 0.35 as const;

/** Relist count threshold (`>= 3` relists triggers `RELIST_SPAM`). */
export const RELIST_SPAM_THRESHOLD = 3 as const;

export interface PhashDupeMatchSummary {
  readonly mediaId: string;
  readonly listingId: string;
  readonly hammingDistance: number;
  readonly crossSellerMatch: boolean;
}

export interface RiskScanListingRecord {
  readonly id: string;
  readonly sellerId: string;
  readonly status: string;
  readonly categoryKey: string;
  readonly title: string;
  readonly description: string;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly sellerCreatedAt: Date;
  readonly sellerListingsLast24h: number;
  /** Optional Phase 2 fields for price anomaly, relist spam, and cross-seller pHash checks. */
  readonly priceInr?: number;
  readonly peerMedianPriceInr?: number | null;
  readonly relistCount?: number;
  readonly mediaPhashes?: readonly bigint[];
}

export interface RiskSignalCreateInput {
  readonly listingId: string;
  readonly signalType: RiskSignalType;
  readonly riskLevel: RiskLevel;
  readonly score: number;
  readonly details: Record<string, unknown>;
}

export interface ListingRiskScanRepository {
  getListingForRiskScan(listingId: string): Promise<RiskScanListingRecord | null>;
  createRiskSignal(input: RiskSignalCreateInput): Promise<{ readonly id: string }>;
  /**
   * Transitions an `ACTIVE` listing to `PENDING_REVIEW` via optimistic CAS.
   * Returns `true` if transitioned, `false` if status had already changed.
   */
  quarantineListingToPendingReview(params: {
    readonly listingId: string;
    readonly riskScore: number;
    readonly riskLevel: RiskLevel;
    readonly reason: string;
  }): Promise<boolean>;
  updateListingRiskSummary(params: {
    readonly listingId: string;
    readonly riskScore: number;
    readonly riskLevel: RiskLevel;
  }): Promise<void>;
  findCrossSellerPhashDupes?(params: {
    readonly listingId: string;
    readonly sellerId: string;
    readonly phash: bigint;
    readonly maxHammingDistance: number;
  }): Promise<readonly PhashDupeMatchSummary[]>;
}

export interface ListingRiskScanDeps {
  readonly repo: ListingRiskScanRepository;
  readonly phashDupeChecker?: (params: {
    readonly listingId: string;
    readonly sellerId: string;
    readonly phash: bigint;
    readonly maxHammingDistance: number;
  }) => Promise<readonly PhashDupeMatchSummary[]>;
  readonly socketEmitter?: RealtimeSocketEmitter;
  readonly logger?: Logger;
  readonly now?: () => Date;
  readonly quarantineThreshold?: number;
}

export interface ListingRiskScanResult {
  readonly listingId: string;
  readonly skipped: boolean;
  readonly signalsCreated: readonly RiskSignalType[];
  readonly aggregateRiskScore: number;
  readonly riskLevel: RiskLevel;
  readonly quarantined: boolean;
  readonly policyCategory: string;
}

function buildScanCorpus(record: RiskScanListingRecord): string {
  const attrParts: string[] = [];
  for (const [k, v] of Object.entries(record.attributes)) {
    if (typeof v === 'string' && v.trim().length > 0) {
      attrParts.push(`${k}: ${v}`);
    }
  }
  return [record.title, record.description, ...attrParts].join('\n');
}

function computeAggregateRisk(scores: readonly number[]): {
  readonly score: number;
  readonly level: RiskLevel;
} {
  if (scores.length === 0) {
    return { score: 0, level: 'LOW' };
  }
  const sorted = [...scores].sort((a, b) => b - a);
  const max = sorted[0] ?? 0;
  let rest = 0;
  for (let i = 1; i < sorted.length; i += 1) {
    rest += sorted[i] ?? 0;
  }
  const score = Math.min(100, Math.round(max + 0.35 * rest));
  const level: RiskLevel = score >= 80 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';
  return { score, level };
}

/**
 * BullMQ processor for Phase 1 `listing.risk_scan` (`00 §10`, `04 §5.2`, `11 §6`).
 *
 * - Evaluates prohibited keywords via `scanProhibitedContent` (`scamPatterns.ts`).
 * - Evaluates `NEW_ACCOUNT` velocity (account age < 24h with >= 3 listings in 24h).
 * - Persists `RiskSignal` rows and auto-quarantines severe matches (`AUTO_REJECT` or
 *   score >= 80) to `PENDING_REVIEW`, emitting `listing:status_changed`.
 */
export async function processListingRiskScanJob(
  rawPayload: ListingRiskScanJobPayload,
  deps: ListingRiskScanDeps,
): Promise<ListingRiskScanResult> {
  const payload = ListingRiskScanJobPayloadSchema.parse(rawPayload);
  const now = deps.now ? deps.now() : new Date();
  const quarantineThreshold = deps.quarantineThreshold ?? RISK_AUTO_QUARANTINE_SCORE;

  const listing = await deps.repo.getListingForRiskScan(payload.listingId);
  if (!listing) {
    return {
      listingId: payload.listingId,
      skipped: true,
      signalsCreated: [],
      aggregateRiskScore: 0,
      riskLevel: 'LOW',
      quarantined: false,
      policyCategory: 'NONE',
    };
  }

  const corpus = buildScanCorpus(listing);
  const prohibited = scanProhibitedContent(corpus);
  const signalsCreated: RiskSignalType[] = [];
  const scores: number[] = [];

  if (prohibited.isProhibited) {
    await deps.repo.createRiskSignal({
      listingId: listing.id,
      signalType: 'PROHIBITED_CONTENT',
      riskLevel: prohibited.riskLevel,
      score: prohibited.score,
      details: {
        policyCategory: prohibited.policyCategory,
        matchedSignals: prohibited.matchedSignals,
        recommendedAction: prohibited.recommendedAction,
        explanationEn: prohibited.explanationEn,
        explanationMl: prohibited.explanationMl,
        trigger: payload.trigger,
      },
    });
    signalsCreated.push('PROHIBITED_CONTENT');
    scores.push(prohibited.score);
  }

  const accountAgeHours = (now.getTime() - listing.sellerCreatedAt.getTime()) / 3_600_000;
  if (
    accountAgeHours < NEW_ACCOUNT_WINDOW_HOURS &&
    listing.sellerListingsLast24h >= NEW_ACCOUNT_VELOCITY_THRESHOLD
  ) {
    const velocityScore = listing.sellerListingsLast24h >= 5 ? 65 : 45;
    const velocityLevel: RiskLevel = velocityScore >= 60 ? 'MEDIUM' : 'LOW';
    await deps.repo.createRiskSignal({
      listingId: listing.id,
      signalType: 'NEW_ACCOUNT',
      riskLevel: velocityLevel,
      score: velocityScore,
      details: {
        accountAgeHours: Math.round(accountAgeHours * 10) / 10,
        sellerListingsLast24h: listing.sellerListingsLast24h,
        trigger: payload.trigger,
      },
    });
    signalsCreated.push('NEW_ACCOUNT');
    scores.push(velocityScore);
  }

  // Phase 2: Cross-seller perceptual hash duplicate check (Hamming <= 6)
  const dupeChecker = deps.phashDupeChecker ?? deps.repo.findCrossSellerPhashDupes?.bind(deps.repo);
  if (dupeChecker && listing.mediaPhashes && listing.mediaPhashes.length > 0) {
    let closestMatch: PhashDupeMatchSummary | null = null;
    for (const phash of listing.mediaPhashes) {
      const matches = await dupeChecker({
        listingId: listing.id,
        sellerId: listing.sellerId,
        phash,
        maxHammingDistance: PHASH_DUPE_MAX_HAMMING,
      });
      for (const m of matches) {
        if (m.crossSellerMatch && m.hammingDistance <= PHASH_DUPE_MAX_HAMMING) {
          if (!closestMatch || m.hammingDistance < closestMatch.hammingDistance) {
            closestMatch = m;
          }
        }
      }
    }
    if (closestMatch) {
      const dupeScore = closestMatch.hammingDistance <= 2 ? 85 : 70;
      const dupeLevel: RiskLevel = dupeScore >= 80 ? 'HIGH' : 'MEDIUM';
      await deps.repo.createRiskSignal({
        listingId: listing.id,
        signalType: 'DUPLICATE_PHOTO',
        riskLevel: dupeLevel,
        score: dupeScore,
        details: {
          matchedMediaId: closestMatch.mediaId,
          matchedListingId: closestMatch.listingId,
          hammingDistance: closestMatch.hammingDistance,
          maxHammingThreshold: PHASH_DUPE_MAX_HAMMING,
          crossSellerMatch: true,
          trigger: payload.trigger,
        },
      });
      signalsCreated.push('DUPLICATE_PHOTO');
      scores.push(dupeScore);
    }
  }

  // Phase 2: Price anomaly check (< 35% of comparable peer median)
  if (
    typeof listing.priceInr === 'number' &&
    listing.priceInr > 0 &&
    typeof listing.peerMedianPriceInr === 'number' &&
    listing.peerMedianPriceInr > 0
  ) {
    const priceRatio = listing.priceInr / listing.peerMedianPriceInr;
    if (priceRatio < PRICE_ANOMALY_RATIO_THRESHOLD) {
      const anomalyScore = priceRatio < 0.2 ? 80 : 60;
      const anomalyLevel: RiskLevel = anomalyScore >= 80 ? 'HIGH' : 'MEDIUM';
      await deps.repo.createRiskSignal({
        listingId: listing.id,
        signalType: 'PRICE_ANOMALY',
        riskLevel: anomalyLevel,
        score: anomalyScore,
        details: {
          priceInr: listing.priceInr,
          peerMedianPriceInr: listing.peerMedianPriceInr,
          priceRatio: Math.round(priceRatio * 1000) / 1000,
          threshold: PRICE_ANOMALY_RATIO_THRESHOLD,
          trigger: payload.trigger,
        },
      });
      signalsCreated.push('PRICE_ANOMALY');
      scores.push(anomalyScore);
    }
  }

  // Phase 2: Relist spam check (>= 3 relists)
  if (typeof listing.relistCount === 'number' && listing.relistCount >= RELIST_SPAM_THRESHOLD) {
    const relistScore = listing.relistCount >= 5 ? 75 : 55;
    const relistLevel: RiskLevel = relistScore >= 80 ? 'HIGH' : 'MEDIUM';
    await deps.repo.createRiskSignal({
      listingId: listing.id,
      signalType: 'RELIST_SPAM',
      riskLevel: relistLevel,
      score: relistScore,
      details: {
        relistCount: listing.relistCount,
        threshold: RELIST_SPAM_THRESHOLD,
        trigger: payload.trigger,
      },
    });
    signalsCreated.push('RELIST_SPAM');
    scores.push(relistScore);
  }

  const { score: aggregateRiskScore, level: riskLevel } = computeAggregateRisk(scores);
  const shouldQuarantine =
    prohibited.recommendedAction === 'AUTO_REJECT' ||
    prohibited.recommendedAction === 'HOLD_PENDING_REVIEW' ||
    aggregateRiskScore >= quarantineThreshold;

  let quarantined = false;
  if (shouldQuarantine && listing.status === 'ACTIVE') {
    const reason = prohibited.isProhibited
      ? prohibited.policyCategory
      : signalsCreated[0] ?? 'HIGH_RISK_SCORE';
    quarantined = await deps.repo.quarantineListingToPendingReview({
      listingId: listing.id,
      riskScore: aggregateRiskScore,
      riskLevel,
      reason,
    });
    if (quarantined && deps.socketEmitter) {
      deps.socketEmitter.emitToUser(listing.sellerId, RT_SERVER_EVENTS.LISTING_STATUS_CHANGED, {
        listingId: listing.id,
        status: 'PENDING_REVIEW',
        reason,
      });
    }
  } else {
    await deps.repo.updateListingRiskSummary({
      listingId: listing.id,
      riskScore: aggregateRiskScore,
      riskLevel,
    });
  }

  deps.logger?.info(
    {
      listingId: listing.id,
      trigger: payload.trigger,
      signalsCreated,
      aggregateRiskScore,
      riskLevel,
      quarantined,
      policyCategory: prohibited.policyCategory,
    },
    'Completed Phase 1 listing.risk_scan job',
  );

  return {
    listingId: listing.id,
    skipped: false,
    signalsCreated,
    aggregateRiskScore,
    riskLevel,
    quarantined,
    policyCategory: prohibited.policyCategory,
  };
}
