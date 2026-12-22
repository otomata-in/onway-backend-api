import type { Logger } from '@sellox/config';
import {
  type ListingPriceEvalJobPayload,
  ListingPriceEvalJobPayloadSchema,
  type ListingType,
  type PriceVerdict,
} from '@sellox/contracts/core';
import {
  type DbQueryExecutor,
  type PricePeersQueryInput,
  type PricePeersResult,
  queryPricePeers,
} from '@sellox/db';
import {
  FAIR_PRICE_DEFAULT_WINDOW_DAYS,
  FAIR_PRICE_MIN_PEERS,
  type FairPricePeerProvider,
  FairPriceService,
  type PricePerUnitHints,
  formatInrAmount,
} from '@sellox/domain';

export const PRICE_EVAL_METHOD_VERSION = 'iqr_v1' as const;
export const PRICE_EVAL_DEFAULT_RADIUS_M = 20_000 as const;

export interface PriceEvalListingRecord {
  readonly id: string;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly priceInr: number;
  readonly status: string;
  readonly deletedAt: Date | null;
  readonly localityId: string | null;
  readonly district: string;
  readonly publicLat: number;
  readonly publicLng: number;
  readonly attributes: Readonly<Record<string, unknown>>;
}

export interface PriceValuationUpsertInput {
  readonly listingId: string;
  readonly verdict: PriceVerdict;
  readonly p25Inr: number | null;
  readonly medianInr: number | null;
  readonly p75Inr: number | null;
  readonly sampleSize: number;
  readonly radiusUsedM: number;
  readonly peerListingIds: readonly string[];
  readonly explanationEn: string;
  readonly explanationMl: string;
  readonly methodVersion: string;
  readonly computedAt: Date;
}

export interface ListingPriceEvalRepository {
  getListingForPriceEval(listingId: string): Promise<PriceEvalListingRecord | null>;
  upsertPriceValuation(input: PriceValuationUpsertInput): Promise<void>;
}

export interface ListingPriceEvalDeps {
  readonly repo: ListingPriceEvalRepository;
  readonly peerProvider?: FairPricePeerProvider;
  readonly db?: DbQueryExecutor;
  readonly radiusM?: number;
  readonly windowDays?: number;
  readonly logger?: Logger;
  readonly now?: () => Date;
}

export interface ListingPriceEvalResult {
  readonly listingId: string;
  readonly skipped: boolean;
  readonly reason?: 'LISTING_NOT_FOUND' | 'LISTING_DELETED' | 'NON_PRICED_LISTING';
  readonly verdict: PriceVerdict;
  readonly insufficientSample: boolean;
  readonly peerCount: number;
  readonly p25Inr: number | null;
  readonly medianInr: number | null;
  readonly p75Inr: number | null;
  readonly confidenceScore: number;
  readonly deltaFromMedianPct: number | null;
}

function readPositiveNumber(
  attrs: Readonly<Record<string, unknown>>,
  key: string,
): number | undefined {
  const val = attrs[key];
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return val;
  }
  if (typeof val === 'string' && val.trim().length > 0) {
    const parsed = Number(val);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return undefined;
}

function extractUnitHints(attrs: Readonly<Record<string, unknown>>): PricePerUnitHints {
  const areaSqft =
    readPositiveNumber(attrs, 'built_up_sqft') ?? readPositiveNumber(attrs, 'area_sqft_normalized');
  const areaCent =
    readPositiveNumber(attrs, 'area_cents') ??
    (attrs.area_unit === 'cents' ? readPositiveNumber(attrs, 'area_value') : undefined);
  const odometerKm =
    readPositiveNumber(attrs, 'odometer_km') ?? readPositiveNumber(attrs, 'km_driven');

  return {
    ...(areaSqft !== undefined ? { areaSqft } : {}),
    ...(areaCent !== undefined ? { areaCent } : {}),
    ...(odometerKm !== undefined ? { odometerKm } : {}),
  };
}

function buildValuationExplanations(params: {
  readonly verdict: PriceVerdict;
  readonly peerCount: number;
  readonly radiusM: number;
  readonly p25Inr: number | null;
  readonly p75Inr: number | null;
}): { readonly explanationEn: string; readonly explanationMl: string } {
  if (params.verdict === 'UNKNOWN' || params.peerCount < FAIR_PRICE_MIN_PEERS) {
    return {
      explanationEn: 'Not enough similar listings nearby yet',
      explanationMl: 'സമീപത്ത് സമാനമായ പരസ്യങ്ങൾ കുറവാണ്',
    };
  }

  const radiusKm = Math.max(1, Math.round(params.radiusM / 1000));
  const rangeEn =
    params.p25Inr !== null && params.p75Inr !== null
      ? ` (${formatInrAmount(params.p25Inr)}–${formatInrAmount(params.p75Inr)})`
      : '';

  return {
    explanationEn: `Based on ${params.peerCount} similar listings within ${radiusKm} km${rangeEn}`,
    explanationMl: `${radiusKm} കി.മീ ചുറ്റളവിലുള്ള ${params.peerCount} സമാന പരസ്യങ്ങളുടെ അടിസ്ഥാനത്തിൽ${rangeEn}`,
  };
}

/**
 * BullMQ processor for `listing.price_eval` (`P2-WRK-02`, `03 §6 Q5`).
 *
 * Computes P25–P75 IQR range and `PriceVerdict` (`GOOD` / `FAIR` / `HIGH` / `UNKNOWN`)
 * using `@sellox/domain` `FairPriceService` backed by `@sellox/db` `queryPricePeers`.
 * Always persists `UNKNOWN` with null quantiles when fewer than `5` comparable peers exist.
 */
export async function processListingPriceEvalJob(
  rawPayload: ListingPriceEvalJobPayload,
  deps: ListingPriceEvalDeps,
): Promise<ListingPriceEvalResult> {
  const payload = ListingPriceEvalJobPayloadSchema.parse(rawPayload);
  const now = deps.now ? deps.now() : new Date();
  const radiusM = deps.radiusM ?? PRICE_EVAL_DEFAULT_RADIUS_M;
  const windowDays = deps.windowDays ?? FAIR_PRICE_DEFAULT_WINDOW_DAYS;

  const listing = await deps.repo.getListingForPriceEval(payload.listingId);
  if (!listing) {
    return {
      listingId: payload.listingId,
      skipped: true,
      reason: 'LISTING_NOT_FOUND',
      verdict: 'UNKNOWN',
      insufficientSample: true,
      peerCount: 0,
      p25Inr: null,
      medianInr: null,
      p75Inr: null,
      confidenceScore: 0,
      deltaFromMedianPct: null,
    };
  }

  if (listing.deletedAt !== null) {
    return {
      listingId: listing.id,
      skipped: true,
      reason: 'LISTING_DELETED',
      verdict: 'UNKNOWN',
      insufficientSample: true,
      peerCount: 0,
      p25Inr: null,
      medianInr: null,
      p75Inr: null,
      confidenceScore: 0,
      deltaFromMedianPct: null,
    };
  }

  if (listing.listingType === 'GIVEAWAY' || listing.priceInr <= 0) {
    return {
      listingId: listing.id,
      skipped: true,
      reason: 'NON_PRICED_LISTING',
      verdict: 'UNKNOWN',
      insufficientSample: true,
      peerCount: 0,
      p25Inr: null,
      medianInr: null,
      p75Inr: null,
      confidenceScore: 0,
      deltaFromMedianPct: null,
    };
  }

  const peerProvider: FairPricePeerProvider = deps.peerProvider ?? {
    queryPricePeers(input: PricePeersQueryInput): Promise<PricePeersResult> {
      return queryPricePeers(input, deps.db);
    },
  };

  const fairPriceService = new FairPriceService(peerProvider);
  const unitHints = extractUnitHints(listing.attributes);

  const assessment = await fairPriceService.evaluate({
    modeKey: listing.modeKey,
    categoryKey: listing.categoryKey,
    listingType: listing.listingType,
    excludeListingId: listing.id,
    ...(listing.localityId ? { localityId: listing.localityId } : {}),
    district: listing.district,
    lat: listing.publicLat,
    lng: listing.publicLng,
    radiusM,
    windowDays,
    targetPriceInr: listing.priceInr,
    ...unitHints,
  });

  const verdict: PriceVerdict = assessment.insufficientSample ? 'UNKNOWN' : assessment.verdict;
  const p25Inr = assessment.range?.p25Inr ?? null;
  const medianInr = assessment.range?.medianInr ?? null;
  const p75Inr = assessment.range?.p75Inr ?? null;
  const { explanationEn, explanationMl } = buildValuationExplanations({
    verdict,
    peerCount: assessment.peerCount,
    radiusM,
    p25Inr,
    p75Inr,
  });

  await deps.repo.upsertPriceValuation({
    listingId: listing.id,
    verdict,
    p25Inr,
    medianInr,
    p75Inr,
    sampleSize: assessment.peerCount,
    radiusUsedM: radiusM,
    peerListingIds: assessment.peers.slice(0, 10).map((p) => p.id),
    explanationEn,
    explanationMl,
    methodVersion: PRICE_EVAL_METHOD_VERSION,
    computedAt: now,
  });

  deps.logger?.info(
    {
      listingId: listing.id,
      triggeredBy: payload.triggeredBy,
      verdict,
      peerCount: assessment.peerCount,
      insufficientSample: assessment.insufficientSample,
      confidenceScore: assessment.confidenceScore,
    },
    'Completed listing.price_eval job',
  );

  return {
    listingId: listing.id,
    skipped: false,
    verdict,
    insufficientSample: assessment.insufficientSample,
    peerCount: assessment.peerCount,
    p25Inr,
    medianInr,
    p75Inr,
    confidenceScore: assessment.confidenceScore,
    deltaFromMedianPct: assessment.deltaFromMedianPct,
  };
}
