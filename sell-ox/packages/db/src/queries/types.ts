import {
  Prisma,
  type AlertFrequency,
  type BoostPlan,
  type ConversationStatus,
  type DealStage,
  type ItemCondition,
  type Language,
  type ListingStatus,
  type ListingType,
  type LocationPrecision,
  type MediaStatus,
  type MediaType,
  type MessageType,
  type OfferStatus,
  type PriceVerdict,
  type PrismaClient,
  type QuotaTier,
  type ReportTargetType,
  type RiskLevel,
  type VerificationType,
} from '@prisma/client';
import { normalizePublicCode } from '../utils/publicCode.js';

/**
 * Minimal Prisma executor contract supporting both root `PrismaClient`
 * and interactive `$transaction` clients.
 */
export type DbQueryExecutor = Pick<PrismaClient, '$queryRaw'>;

/**
 * Strict allowlist regex for dynamic `listings.attributes` JSONB keys
 * (`AGENTS.md §4`, `00 §4.3`, `15_WORK_BREAKDOWN.md P0-DB-03`).
 */
export const SAFE_ATTRIBUTE_KEY_REGEX = /^[a-z0-9_]+$/;
export const MAX_ATTRIBUTE_KEY_LENGTH = 64 as const;

export type AttrFilterClause =
  | {
      readonly key: string;
      readonly kind: 'enum_in';
      readonly values: readonly string[];
    }
  | {
      readonly key: string;
      readonly kind: 'exact';
      readonly value: string | number | boolean;
    }
  | {
      readonly key: string;
      readonly kind: 'range';
      readonly min?: number | undefined;
      readonly max?: number | undefined;
    }
  | {
      readonly key: string;
      readonly kind: 'bool';
      readonly value: boolean;
    };

/**
 * Validates a dynamic JSONB attribute key against `/^[a-z0-9_]+$/` before binding.
 * Throws a `RangeError` if the key is empty, overlong, or contains non-allowlisted chars.
 */
export function validateAttributeFilterKey(key: string): string {
  if (
    typeof key !== 'string' ||
    key.length === 0 ||
    key.length > MAX_ATTRIBUTE_KEY_LENGTH ||
    !SAFE_ATTRIBUTE_KEY_REGEX.test(key)
  ) {
    throw new RangeError(
      `Invalid attribute filter key '${String(key)}': must match /^[a-z0-9_]+$/ (1..64 chars)`,
    );
  }
  return key;
}

/**
 * Builds 100% parameterized `Prisma.Sql` JSONB predicates for `l.attributes`
 * using validated keys and bound parameters (zero `Prisma.raw` user-input interpolation).
 * Text comparisons ignore letter case and surrounding spaces (`hyundai` matches `Hyundai`).
 */
export function buildAttributeFilterSql(
  filters?: readonly AttrFilterClause[] | undefined,
): Prisma.Sql {
  if (!filters || filters.length === 0) {
    return Prisma.empty;
  }

  const clauses: Prisma.Sql[] = [];

  for (const filter of filters) {
    const key = validateAttributeFilterKey(filter.key);

    switch (filter.kind) {
      case 'enum_in': {
        const cleanValues = filter.values.filter(
          (v) => typeof v === 'string' && v.trim().length > 0,
        );
        if (cleanValues.length > 0) {
          clauses.push(Prisma.sql`AND (
            lower(btrim(l.attributes ->> ${key})) IN (
              SELECT lower(btrim(v)) FROM unnest(${cleanValues}::text[]) AS v
            )
            OR (
              jsonb_typeof(l.attributes -> ${key}) = 'array'
              AND EXISTS (
                SELECT 1
                FROM jsonb_array_elements_text(l.attributes -> ${key}) AS elem
                WHERE lower(btrim(elem)) IN (
                  SELECT lower(btrim(v)) FROM unnest(${cleanValues}::text[]) AS v
                )
              )
            )
          )`);
        }
        break;
      }

      case 'exact': {
        if (typeof filter.value === 'boolean') {
          clauses.push(Prisma.sql`AND (
            CASE
              WHEN (l.attributes ->> ${key}) IN ('true', 'false')
              THEN (l.attributes ->> ${key})::boolean
              ELSE NULL
            END
          ) = ${filter.value}`);
        } else if (typeof filter.value === 'number') {
          if (!Number.isFinite(filter.value)) {
            throw new RangeError(`Non-finite numeric value for attribute '${key}'`);
          }
          clauses.push(Prisma.sql`AND (
            CASE
              WHEN (l.attributes ->> ${key}) ~ '^-?[0-9]+(\\.[0-9]+)?$'
              THEN (l.attributes ->> ${key})::double precision
              ELSE NULL
            END
          ) = ${filter.value}::double precision`);
        } else {
          clauses.push(
            Prisma.sql`AND lower(btrim(l.attributes ->> ${key})) = lower(btrim(${String(filter.value)}::text))`,
          );
        }
        break;
      }

      case 'bool': {
        clauses.push(Prisma.sql`AND (
          CASE
            WHEN (l.attributes ->> ${key}) IN ('true', 'false')
            THEN (l.attributes ->> ${key})::boolean
            ELSE NULL
          END
        ) = ${filter.value}`);
        break;
      }

      case 'range': {
        if (filter.min !== undefined) {
          if (!Number.isFinite(filter.min)) {
            throw new RangeError(`Non-finite min bound for attribute '${key}'`);
          }
          clauses.push(Prisma.sql`AND (
            CASE
              WHEN (l.attributes ->> ${key}) ~ '^-?[0-9]+(\\.[0-9]+)?$'
              THEN (l.attributes ->> ${key})::double precision
              ELSE NULL
            END
          ) >= ${filter.min}::double precision`);
        }
        if (filter.max !== undefined) {
          if (!Number.isFinite(filter.max)) {
            throw new RangeError(`Non-finite max bound for attribute '${key}'`);
          }
          clauses.push(Prisma.sql`AND (
            CASE
              WHEN (l.attributes ->> ${key}) ~ '^-?[0-9]+(\\.[0-9]+)?$'
              THEN (l.attributes ->> ${key})::double precision
              ELSE NULL
            END
          ) <= ${filter.max}::double precision`);
        }
        break;
      }
    }
  }

  return clauses.length > 0 ? Prisma.join(clauses, ' ') : Prisma.empty;
}

/**
 * Builds a bidirectional `blocks` exclusion clause (`l.seller_id` vs `viewerId`)
 * so blocked users never see each other's listings in discovery, map, or search.
 */
export function buildBidirectionalBlockExclusionSql(
  viewerId?: string | null | undefined,
): Prisma.Sql {
  if (!viewerId) {
    return Prisma.empty;
  }
  return Prisma.sql`AND NOT EXISTS (
    SELECT 1
    FROM public.blocks b
    WHERE (b.blocker_id = ${viewerId}::uuid AND b.blocked_id = l.seller_id)
       OR (b.blocker_id = l.seller_id AND b.blocked_id = ${viewerId}::uuid)
  )`;
}

/** Lowest trigram similarity accepted by the typo fallback in {@link buildListingTextFilterSql}. */
const TEXT_FILTER_TYPO_SIMILARITY = 0.4 as const;

/**
 * Keyword filter for listings (alias `l`) ordered by something other than relevance.
 *
 * Relevance search can accept loose matches because they rank last. Under a price, date or distance
 * sort they would come first, so this needs a full-text, title-substring or public-code match.
 * Similar spellings count only when no active listing matches exactly ("aktiva" finds Activas).
 */
export function buildListingTextFilterSql(queryText: string | undefined): Prisma.Sql {
  const text = queryText?.trim();
  if (!text) {
    return Prisma.empty;
  }
  const norm = Prisma.sql`LOWER(public.sellox_unaccent(${text}))`;
  const tsQuery = Prisma.sql`(
    websearch_to_tsquery('english', public.sellox_unaccent(${text}))
    || websearch_to_tsquery('simple', public.sellox_unaccent(${text}))
  )`;
  const publicCode = normalizePublicCode(text);
  const exactMatch = (alias: 'l' | 'tl'): Prisma.Sql => {
    const t = Prisma.raw(alias);
    return Prisma.sql`(
      ${t}.search_tsv @@ ${tsQuery}
      OR STRPOS(LOWER(public.sellox_unaccent(${t}.title)), ${norm}) > 0
      ${publicCode ? Prisma.sql`OR ${t}.public_code = ${publicCode}` : Prisma.empty}
    )`;
  };
  return Prisma.sql`AND (
    ${exactMatch('l')}
    OR (
      GREATEST(
        word_similarity(${norm}, LOWER(public.sellox_unaccent(l.title))),
        word_similarity(${norm}, LOWER(public.sellox_unaccent(l.locality_name)))
      ) >= ${TEXT_FILTER_TYPO_SIMILARITY}
      AND NOT EXISTS (
        SELECT 1
        FROM public.listings tl
        WHERE tl.status = 'ACTIVE'
          AND tl.deleted_at IS NULL
          AND ${exactMatch('tl')}
      )
    )
  )`;
}

// ============================================================================
// GeoJSON & Public Spatial Shapes (NEVER private `location`!)
// ============================================================================

export interface PublicGeoPoint {
  readonly lat: number;
  readonly lng: number;
}

export interface PublicGeoBounds {
  readonly minLat: number;
  readonly minLng: number;
  readonly maxLat: number;
  readonly maxLng: number;
}

export interface GeoJsonPolygon {
  readonly type: 'Polygon';
  readonly coordinates: readonly (readonly (readonly [number, number])[])[];
}

export function parseGeoJsonPolygon(raw: string | null | undefined): GeoJsonPolygon | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as { type?: unknown; coordinates?: unknown };
    if (parsed && parsed.type === 'Polygon' && Array.isArray(parsed.coordinates)) {
      return parsed as GeoJsonPolygon;
    }
    return null;
  } catch {
    return null;
  }
}

// ============================================================================
// Q1: Map Viewport Cluster & Pin Public Row Interfaces
// ============================================================================

export interface MapClusterRow {
  readonly clusterId: string;
  readonly point: PublicGeoPoint;
  readonly count: number;
  readonly minPriceInr: number;
  readonly medianPriceInr: number;
  readonly maxPriceInr: number;
  readonly bounds: PublicGeoBounds;
  readonly expandZoom: number;
}

export interface MapPinRow {
  readonly listingId: string;
  readonly publicCode: string;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly title: string;
  readonly priceInr: number;
  readonly priceVerdict: PriceVerdict;
  readonly locationPrecision: LocationPrecision;
  readonly point: PublicGeoPoint;
  readonly publicLat: number;
  readonly publicLng: number;
  readonly isPromoted: boolean;
  readonly boostPlan: BoostPlan | null;
  readonly isNewSince: boolean;
  readonly hasBoundary: boolean;
  readonly boundary: GeoJsonPolygon | null;
  readonly boundaryAreaCent: number | null;
  readonly attributes?: Readonly<Record<string, unknown>> | undefined;
  readonly thumbUrl: string | null;
}

export interface MapViewportResult {
  readonly kind: 'CLUSTERS' | 'PINS';
  readonly zoom: number;
  readonly totalInViewport: number;
  readonly clusters: readonly MapClusterRow[];
  readonly pins: readonly MapPinRow[];
}

// ============================================================================
// Q2 + Q3 + Q4: Public Listing Card, Media & Seller Row Interfaces
// ============================================================================

export interface PublicListingMediaItem {
  readonly id: string;
  readonly type: MediaType;
  readonly status: MediaStatus;
  readonly sortOrder: number;
  readonly urlThumb: string | null;
  readonly urlCard: string | null;
  readonly urlFull: string | null;
  readonly width: number | null;
  readonly height: number | null;
  readonly durationS: number | null;
  readonly blurhash: string | null;
  readonly takenInApp: boolean;
}

export interface PublicSellerSummary {
  readonly id: string;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly verifications: readonly VerificationType[];
  readonly ratingAvg: number | null;
}

export interface PublicSellerProfile extends PublicSellerSummary {
  readonly isDealer: boolean;
  readonly isProSeller: boolean;
  readonly quotaTier: QuotaTier;
  readonly phoneVerified: boolean;
  readonly emailVerified: boolean;
  readonly govtIdVerified: boolean;
  readonly ratingCount: number;
  readonly soldCount: number;
  readonly activeListingCount: number;
  readonly responseTimeMedianS: number | null;
  readonly memberSince: Date;
  readonly lastActiveAt: Date | null;
}

export interface BrowseListingRow {
  readonly id: string;
  readonly publicCode: string;
  readonly sellerId: string;
  readonly modeKey: string;
  readonly categoryId: string;
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly status: ListingStatus;
  readonly title: string;
  readonly language: Language;
  readonly priceInr: number;
  readonly negotiable: boolean;
  readonly openToExchange: boolean;
  readonly condition: ItemCondition | null;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly priceVerdict: PriceVerdict;
  readonly localityId: string | null;
  readonly localityName: string;
  readonly district: string;
  readonly publicPoint: PublicGeoPoint;
  readonly publicLat: number;
  readonly publicLng: number;
  readonly locationPrecision: LocationPrecision;
  readonly hasBoundary: boolean;
  readonly boundaryAreaCent: number | null;
  readonly distanceMeters: number | null;
  readonly isPromoted: boolean;
  readonly boostPlan: BoostPlan | null;
  readonly isWatched: boolean;
  readonly mediaCount: number;
  readonly thumbnail: PublicListingMediaItem | null;
  readonly seller: PublicSellerSummary;
  readonly p25Inr: number | null;
  readonly medianInr: number | null;
  readonly p75Inr: number | null;
  readonly publishedAt: Date | null;
  readonly expiresAt: Date | null;
  readonly createdAt: Date;
}

export type BrowseSort = 'newest' | 'nearest' | 'price_asc' | 'price_desc' | 'best_value';

export interface BrowseListingsResult {
  readonly items: readonly BrowseListingRow[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
}

// ============================================================================
// Q7: Listing Detail Public Row Interface
// ============================================================================

export interface ListingValuationSnapshot {
  readonly verdict: PriceVerdict;
  readonly p25Inr: number | null;
  readonly medianInr: number | null;
  readonly p75Inr: number | null;
  readonly sampleSize: number;
  readonly radiusUsedM: number | null;
  readonly explanationEn: string | null;
  readonly explanationMl: string | null;
}

export interface ListingDetailRow {
  readonly id: string;
  readonly publicCode: string;
  readonly sellerId: string;
  readonly modeKey: string;
  readonly categoryId: string;
  readonly categoryKey: string;
  readonly schemaVersion: number;
  readonly localityId: string | null;
  readonly localityName: string;
  readonly district: string;
  readonly listingType: ListingType;
  readonly status: ListingStatus;
  readonly title: string;
  readonly description: string;
  readonly language: Language;
  readonly priceInr: number;
  readonly negotiable: boolean;
  readonly openToExchange: boolean;
  readonly condition: ItemCondition | null;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly priceVerdict: PriceVerdict;
  readonly locationPrecision: LocationPrecision;
  readonly publicPoint: PublicGeoPoint;
  readonly publicLat: number;
  readonly publicLng: number;
  readonly hasBoundary: boolean;
  readonly boundary: GeoJsonPolygon | null;
  readonly boundaryAreaCent: number | null;
  readonly isPromoted: boolean;
  readonly boostPlan: BoostPlan | null;
  readonly viewsCount: number;
  readonly savesCount: number;
  readonly chatsCount: number;
  readonly relistCount: number;
  readonly priceChangeCount: number;
  readonly publicQuestionCount: number;
  readonly activeOfferCount: number;
  readonly isOwner: boolean;
  readonly isWatched: boolean;
  readonly viewerConversationId: string | null;
  readonly viewerHasReported: boolean;
  readonly riskLevel: RiskLevel;
  readonly media: readonly PublicListingMediaItem[];
  readonly seller: PublicSellerProfile;
  readonly valuation: ListingValuationSnapshot | null;
  readonly version: number;
  readonly publishedAt: Date | null;
  readonly expiresAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface SimilarListingsResult {
  readonly similar: readonly BrowseListingRow[];
  readonly cheaperNearby: readonly BrowseListingRow[];
}

// ============================================================================
// Q9: Chat Inbox Row Interface
// ============================================================================

export interface ConversationCounterpartySummary {
  readonly id: string;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly phoneVerified: boolean;
  readonly emailVerified: boolean;
}

export interface ConversationListingSummary {
  readonly id: string;
  readonly publicCode: string;
  readonly title: string;
  readonly priceInr: number;
  readonly status: ListingStatus;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly localityName: string;
  readonly thumbUrl: string | null;
}

export interface ConversationLastMessageSummary {
  readonly id: string;
  readonly type: MessageType;
  readonly body: string | null;
  readonly mediaUrl: string | null;
  readonly senderId: string | null;
  readonly createdAt: Date;
}

export interface ConversationActiveOfferSummary {
  readonly id: string;
  readonly amountInr: number;
  readonly status: OfferStatus;
  readonly senderId: string;
  readonly expiresAt: Date;
}

export interface ConversationInboxRow {
  readonly id: string;
  readonly status: ConversationStatus;
  readonly dealStage: DealStage;
  readonly viewerRole: 'BUYER' | 'SELLER';
  readonly unreadCount: number;
  readonly isArchived: boolean;
  readonly isMuted: boolean;
  readonly sortTimestamp: Date;
  readonly counterparty: ConversationCounterpartySummary;
  readonly listing: ConversationListingSummary;
  readonly lastMessage: ConversationLastMessageSummary | null;
  readonly activeOffer: ConversationActiveOfferSummary | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface ConversationInboxResult {
  readonly items: readonly ConversationInboxRow[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
}

// ============================================================================
// Localities & Safe Meet Spots
// ============================================================================

export interface LocalitySearchRow {
  readonly id: string;
  readonly slug: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly aliases: readonly string[];
  readonly district: string;
  readonly state: string;
  readonly pincode: string | null;
  readonly lat: number;
  readonly lng: number;
  readonly defaultRadiusM: number;
  readonly defaultRadiusKm: number;
  readonly isServiceActive: boolean;
  readonly launchPhase: number;
  readonly popularityRank: number;
  readonly activeListingsCount: number;
  readonly distanceMeters: number | null;
  readonly matchScore: number;
}

export interface LaunchBoundaryResolution {
  readonly inside: boolean;
  readonly localityId: string | null;
  readonly slug: string | null;
  readonly nameEn: string | null;
  readonly district: string | null;
}

export interface SafeMeetSpotRow {
  readonly id: string;
  readonly localityId: string | null;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly spotType: string;
  readonly address: string;
  readonly lat: number;
  readonly lng: number;
  readonly hasCctv: boolean;
  readonly is24Hours: boolean;
  readonly distanceMeters: number | null;
}

// ============================================================================
// Phase 1 Search (Q4), Alerts Matcher (Q8), Market Stats (Q5), Moderation (Q10)
// ============================================================================

export interface SearchP1ListingRow extends BrowseListingRow {
  readonly relevanceScore: number;
  readonly ftsScore: number;
  readonly trigramScore: number;
}

export interface SearchP1Result {
  readonly items: readonly SearchP1ListingRow[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
  readonly totalApprox: number;
}

export interface SavedSearchAlertMatchRow {
  readonly savedSearchId: string;
  readonly userId: string;
  readonly savedSearchName: string;
  readonly alertFrequency: AlertFrequency;
  readonly language: Language;
  readonly inQuietHours: boolean;
  readonly pushEnabled: boolean;
  readonly priceDropEnabled: boolean;
}

export interface MarketPricePerUnitSummary {
  readonly unit: 'cent' | 'sqft';
  readonly p25Inr: number | null;
  readonly medianInr: number | null;
  readonly p75Inr: number | null;
}

export interface MarketStatsRow {
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly localityName: string | null;
  readonly district: string | null;
  readonly windowDays: number;
  readonly count: number;
  readonly activeCount: number;
  readonly soldCount: number;
  readonly insufficientSample: boolean;
  readonly p25Inr: number | null;
  readonly medianInr: number | null;
  readonly p75Inr: number | null;
  readonly avgDaysOnMarket: number | null;
  readonly pricePerUnit: MarketPricePerUnitSummary | null;
}

export interface ModerationQueueListingSnapshot {
  readonly id: string;
  readonly publicCode: string;
  readonly title: string;
  readonly status: ListingStatus;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly priceInr: number;
  readonly sellerId: string;
  readonly sellerDisplayName: string;
}

export interface ModerationQueueItemRow {
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly reportCount: number;
  readonly maxRiskScore: number;
  readonly topRiskLevel: RiskLevel;
  readonly reportReasons: readonly string[];
  readonly signalTypes: readonly string[];
  readonly queuedSince: Date;
  readonly priorityScore: number;
  readonly listing: ModerationQueueListingSnapshot | null;
}

export interface DuplicateMediaPhashMatchRow {
  readonly mediaId: string;
  readonly listingId: string;
  readonly publicCode: string;
  readonly sellerId: string;
  readonly status: ListingStatus;
  readonly title: string;
  readonly hammingDistance: number;
  readonly crossSellerMatch: boolean;
}
