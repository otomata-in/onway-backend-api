import type {
  CompareAttributeRowDto,
  CompareListingsResponse,
  ListingDetailDto,
} from '@sellox/contracts';
import { ApiHttpError } from '../../plugins/error-handler.js';

export const COMPARE_MIN_IDS = 2;
export const COMPARE_MAX_IDS = 4;

/**
 * Parses and validates comma-separated listing IDs / publicCodes for `GET /v1/listings/compare`.
 * Strictly enforces `2..4` unique identifiers per `P1-API-04` AC.
 */
export function parseCompareIds(rawIds: string): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const part of rawIds.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const normalized = trimmed.toUpperCase().startsWith('SX-') ? trimmed.toUpperCase() : trimmed;
    if (!seen.has(normalized)) {
      seen.add(normalized);
      unique.push(normalized);
    }
  }

  if (unique.length < COMPARE_MIN_IDS || unique.length > COMPARE_MAX_IDS) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      `Provide between ${COMPARE_MIN_IDS} and ${COMPARE_MAX_IDS} unique listing IDs or publicCodes`,
    );
  }

  return unique;
}

function humanizeAttributeKey(key: string): string {
  return key
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function pickLowestNumericId(
  listings: readonly ListingDetailDto[],
  key: string,
): string | null {
  let bestId: string | null = null;
  let bestVal = Number.POSITIVE_INFINITY;
  let numericCount = 0;

  for (const item of listings) {
    const raw = item.attributes[key];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      numericCount += 1;
      if (raw < bestVal) {
        bestVal = raw;
        bestId = item.id;
      }
    }
  }

  return numericCount >= 2 ? bestId : null;
}

const VERDICT_RANK: Readonly<Record<string, number>> = {
  GREAT_DEAL: 4,
  FAIR: 3,
  ABOVE_MARKET: 2,
  UNKNOWN: 1,
};

/**
 * Builds a side-by-side comparison payload from already-sanitized `ListingDetailDto` records.
 * Guarantees zero private `location` or seller PII leakage.
 */
export function buildCompareListingsResponse(
  listings: readonly ListingDetailDto[],
): CompareListingsResponse {
  if (listings.length < COMPARE_MIN_IDS || listings.length > COMPARE_MAX_IDS) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      `Comparison requires between ${COMPARE_MIN_IDS} and ${COMPARE_MAX_IDS} accessible listings`,
    );
  }

  const allKeys = new Set<string>();
  for (const listing of listings) {
    for (const key of Object.keys(listing.attributes)) {
      allKeys.add(key);
    }
  }

  const sortedKeys = [...allKeys].sort((a, b) => a.localeCompare(b));
  const attributeRows: CompareAttributeRowDto[] = sortedKeys.map((key) => {
    const values: Record<string, unknown> = {};
    for (const listing of listings) {
      values[listing.id] =
        Object.prototype.hasOwnProperty.call(listing.attributes, key)
          ? listing.attributes[key]
          : null;
    }

    const bestListingId =
      key === 'km_driven' || key === 'odometer_km' || key === 'age_months'
        ? pickLowestNumericId(listings, key)
        : null;

    return {
      key,
      label: humanizeAttributeKey(key),
      ...(bestListingId !== null ? { bestListingId } : {}),
      values,
    };
  });

  // Price comparison summary
  let lowestPriceId: string | null = null;
  let lowestPrice = Number.POSITIVE_INFINITY;
  for (const listing of listings) {
    if (listing.price.amountInr < lowestPrice) {
      lowestPrice = listing.price.amountInr;
      lowestPriceId = listing.id;
    }
  }

  const bestValueSorted = [...listings].sort((a, b) => {
    const rankDiff =
      (VERDICT_RANK[b.fairPriceVerdict] ?? 0) - (VERDICT_RANK[a.fairPriceVerdict] ?? 0);
    if (rankDiff !== 0) return rankDiff;
    return a.price.amountInr - b.price.amountInr;
  });

  return {
    listings: [...listings],
    attributeRows,
    priceComparison: {
      lowestPriceId,
      bestValueId: bestValueSorted[0]?.id ?? lowestPriceId,
    },
  };
}
