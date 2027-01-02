import crypto from 'node:crypto';
import type {
  ListingCardDto,
  ModeKey,
  NlSearchParseBody,
  NlSearchParseResponse,
  ParsedSearchChip,
  SearchListingsQuery,
} from '@sellox/contracts';
import {
  type BrowseListingsInput,
  type BrowseSort,
  type PrismaClient,
  type SearchP1Input,
  browseListings,
  searchListingsP1,
} from '@sellox/db';
import { composeP1SearchQuery } from '@sellox/domain';
import type { RedisLike } from '../../plugins/redis.js';
import { mapBrowseRowToCardDto } from '../listings/service.js';
import { parseAttributeFilters, parseBbox } from '../map/service.js';
import { ApiHttpError } from '../../plugins/error-handler.js';

export const NL_PARSE_CACHE_TTL_SEC = 10 * 60;

export type SearchP1Fn = typeof searchListingsP1;
export type BrowseListingsFn = typeof browseListings;

export interface SearchApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly redis: RedisLike;
  readonly searchP1?: SearchP1Fn | undefined;
  readonly browse?: BrowseListingsFn | undefined;
  readonly parseCacheTtlSec?: number | undefined;
}

export interface SearchListingsPageResult {
  readonly items: ListingCardDto[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
  readonly totalApprox: number;
}

export function buildNlParseCacheKey(body: NlSearchParseBody): string {
  const normalized = JSON.stringify({
    q: body.query.trim().toLowerCase().replace(/\s+/g, ' '),
    m: body.modeHint ?? null,
    lat: body.lat !== undefined ? Number(body.lat.toFixed(3)) : null,
    lng: body.lng !== undefined ? Number(body.lng.toFixed(3)) : null,
  });
  const hash = crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 24);
  return `search:parse:v2:${hash}`;
}

function toBrowseSort(sort: SearchListingsQuery['sort']): BrowseSort {
  switch (sort) {
    case 'nearest':
    case 'newest':
    case 'price_asc':
    case 'price_desc':
    case 'best_value':
      return sort;
    default:
      return 'newest';
  }
}

export class SearchApiService {
  private readonly prisma: PrismaClient;
  private readonly redis: RedisLike;
  private readonly searchP1Fn: SearchP1Fn;
  private readonly browseFn: BrowseListingsFn;
  private readonly parseCacheTtlSec: number;

  constructor(deps: SearchApiServiceDeps) {
    this.prisma = deps.prisma;
    this.redis = deps.redis;
    this.searchP1Fn = deps.searchP1 ?? searchListingsP1;
    this.browseFn = deps.browse ?? browseListings;
    this.parseCacheTtlSec = deps.parseCacheTtlSec ?? NL_PARSE_CACHE_TTL_SEC;
  }

  public async search(
    query: SearchListingsQuery,
    rawQuery: Readonly<Record<string, unknown>>,
    viewerId?: string | null,
  ): Promise<SearchListingsPageResult> {
    const attrFilters = parseAttributeFilters(rawQuery);
    const bbox = query.bbox ? parseBbox(query.bbox) : undefined;
    const conditions =
      query.condition === undefined
        ? undefined
        : Array.isArray(query.condition)
          ? query.condition
          : [query.condition];
    const radiusM =
      query.radiusKm !== undefined ? Math.round(query.radiusKm * 1_000) : undefined;
    if (query.sort === 'nearest' && (query.lat === undefined || query.lng === undefined)) {
      throw new ApiHttpError('VALIDATION_ERROR', "Sort 'nearest' requires both 'lat' and 'lng'");
    }
    const hasKeyword = typeof query.q === 'string' && query.q.trim().length > 0;
    const requestedSort = query.sort ?? (hasKeyword ? 'relevance' : 'newest');

    const hiddenListingIds = await this.loadHiddenListingIds(viewerId);

    if (hasKeyword && requestedSort === 'relevance') {
      const searchInput: SearchP1Input = {
        queryText: query.q!.trim(),
        modeKey: query.mode,
        ...(query.category !== undefined ? { categoryKey: query.category } : {}),
        ...(query.listingType !== undefined ? { listingType: query.listingType } : {}),
        ...(query.priceMin !== undefined ? { priceMin: query.priceMin } : {}),
        ...(query.priceMax !== undefined ? { priceMax: query.priceMax } : {}),
        ...(conditions !== undefined ? { conditions } : {}),
        ...(query.lat !== undefined ? { lat: query.lat } : {}),
        ...(query.lng !== undefined ? { lng: query.lng } : {}),
        ...(radiusM !== undefined ? { radiusM } : {}),
        ...(bbox !== undefined ? { bbox } : {}),
        ...(query.polygon !== undefined ? { polygonGeoJson: query.polygon } : {}),
        ...(attrFilters.length > 0 ? { attrFilters } : {}),
        viewerId: viewerId ?? null,
        ...(query.cursor !== undefined ? { cursor: query.cursor } : {}),
        limit: query.limit,
      };
      const result = await this.searchP1Fn(searchInput, this.prisma);
      const mapped = result.items.map(mapBrowseRowToCardDto);
      const filtered =
        hiddenListingIds.size > 0
          ? mapped.filter((item) => !hiddenListingIds.has(item.id))
          : mapped;
      const removedCount = mapped.length - filtered.length;
      return {
        items: filtered,
        nextCursor: result.nextCursor,
        hasMore: result.hasMore,
        totalApprox: Math.max(0, result.totalApprox - removedCount),
      };
    }

    const browseInput: BrowseListingsInput = {
      ...(hasKeyword ? { queryText: query.q!.trim() } : {}),
      modeKey: query.mode,
      ...(query.category !== undefined ? { categoryKey: query.category } : {}),
      ...(query.listingType !== undefined ? { listingType: query.listingType } : {}),
      ...(query.priceMin !== undefined ? { priceMin: query.priceMin } : {}),
      ...(query.priceMax !== undefined ? { priceMax: query.priceMax } : {}),
      ...(conditions !== undefined ? { conditions } : {}),
      ...(query.lat !== undefined ? { lat: query.lat } : {}),
      ...(query.lng !== undefined ? { lng: query.lng } : {}),
      ...(radiusM !== undefined ? { radiusM } : {}),
      ...(bbox !== undefined ? { bbox } : {}),
      ...(query.polygon !== undefined ? { polygonGeoJson: query.polygon } : {}),
      ...(attrFilters.length > 0 ? { attrFilters } : {}),
      sort: toBrowseSort(requestedSort),
      viewerId: viewerId ?? null,
      ...(query.cursor !== undefined ? { cursor: query.cursor } : {}),
      limit: query.limit,
    };
    const result = await this.browseFn(browseInput, this.prisma);
    const mapped = result.items.map(mapBrowseRowToCardDto);
    const filtered =
      hiddenListingIds.size > 0
        ? mapped.filter((item) => !hiddenListingIds.has(item.id))
        : mapped;
    return {
      items: filtered,
      nextCursor: result.nextCursor,
      hasMore: result.hasMore,
      totalApprox: filtered.length,
    };
  }

  private async loadHiddenListingIds(
    viewerId?: string | null,
  ): Promise<Set<string>> {
    if (!viewerId || typeof this.prisma.hiddenListing?.findMany !== 'function') {
      return new Set();
    }
    const rows = await this.prisma.hiddenListing.findMany({
      where: { userId: viewerId },
      select: { listingId: true },
    });
    return new Set(rows.map((r) => r.listingId));
  }

  public async parseNaturalLanguage(
    body: NlSearchParseBody,
  ): Promise<NlSearchParseResponse> {
    const cacheKey = buildNlParseCacheKey(body);
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached) as NlSearchParseResponse;
      } catch {
        // Ignore corrupt cache entries and recompute
      }
    }

    // Do not pass caller proximity hints (`body.lat` / `body.lng`) as explicit
    // geo overrides into `composeP1SearchQuery`; otherwise a user in another
    // city searching "plot kazhakkoottam" gets their GPS coordinates instead of
    // Kazhakkoottam's parsed locality coordinates.
    const composed = composeP1SearchQuery({
      queryText: body.query,
      ...(body.modeHint ? { modeKey: body.modeHint } : {}),
    });

    const si = composed.searchInput;
    const inferChipKind = (key: string): ParsedSearchChip['kind'] => {
      if (key === 'mode' || key === 'modeKey') return 'mode';
      if (key === 'category' || key === 'categoryKey') return 'category';
      if (key === 'listingType' || key === 'listing_type' || key === 'type') return 'listing_type';
      if (key === 'priceMin' || key === 'priceMax' || key === 'price' || key === 'minPriceInr' || key === 'maxPriceInr') return 'price';
      if (key === 'locality' || key === 'location' || key === 'localitySlug') return 'locality';
      if (key === 'condition') return 'condition';
      if (key === 'q' || key === 'keyword') return 'keyword';
      return 'attribute';
    };

    const chips: ParsedSearchChip[] = composed.parsedChips.map((chip) => ({
      key: chip.key,
      kind: inferChipKind(chip.key),
      label: chip.label,
      value: chip.value,
      removable: true,
    }));

    const attributes: Record<string, string | number | boolean | string[] | { min?: number; max?: number }> = {};
    for (const clause of si.attrFilters ?? []) {
      if (clause.kind === 'bool' || clause.kind === 'exact') {
        attributes[clause.key] = clause.value;
      } else if (clause.kind === 'enum_in') {
        attributes[clause.key] = [...clause.values];
      } else if (clause.kind === 'range') {
        attributes[clause.key] = {
          ...(clause.min !== undefined ? { min: clause.min } : {}),
          ...(clause.max !== undefined ? { max: clause.max } : {}),
        };
      }
    }

    const response: NlSearchParseResponse = {
      parsed: {
        ...(si.modeKey ? { mode: si.modeKey as ModeKey } : {}),
        category: si.categoryKey ?? null,
        listingType: si.listingType ?? null,
        priceMin: si.priceMin ?? null,
        priceMax: si.priceMax ?? null,
        ...(si.conditions ? { condition: [...si.conditions] } : {}),
        attributes,
        location:
          si.lat !== undefined && si.lng !== undefined && composed.matchedLocalitySlug
            ? {
                name: composed.matchedLocalitySlug,
                lat: si.lat,
                lng: si.lng,
                radiusKm: si.radiusM ? Number((si.radiusM / 1_000).toFixed(1)) : 5,
              }
            : null,
        remainingTextQuery: composed.semanticQuery,
      },
      chips,
      confidence: chips.length > 0 ? 0.85 : 0.4,
      parserSource: 'rules',
      explanations:
        chips.length > 0
          ? [`Extracted ${chips.length} filter chip(s) using bilingual rule parser`]
          : [],
    };

    await this.redis.set(
      cacheKey,
      JSON.stringify(response),
      'EX',
      this.parseCacheTtlSec,
    );

    return response;
  }
}
