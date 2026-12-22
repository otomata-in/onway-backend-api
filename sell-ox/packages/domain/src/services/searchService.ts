import type { ItemCondition, ListingType } from '@sellox/contracts';
import {
  searchListingsP1,
  validateAttributeFilterKey,
  type AttrFilterClause,
  type DbQueryExecutor,
  type PublicGeoBounds,
  type SearchP1Input,
  type SearchP1Result,
} from '@sellox/db';
import {
  parseNaturalLanguageQuery,
  type CategorySchemaPromptContext,
  type LocalityDictionaryEntry,
  type ParsedSearchChip,
} from '@sellox/intelligence';

export interface SearchServiceInput {
  readonly queryText: string;
  readonly modeKey?: string;
  readonly categoryKey?: string;
  readonly listingType?: ListingType;
  readonly priceMin?: number;
  readonly priceMax?: number;
  readonly conditions?: readonly ItemCondition[];
  readonly lat?: number;
  readonly lng?: number;
  readonly radiusM?: number;
  readonly bbox?: PublicGeoBounds;
  readonly polygonGeoJson?: string;
  readonly attrFilters?: readonly AttrFilterClause[];
  readonly viewerId?: string | null;
  readonly cursor?: string;
  readonly offset?: number;
  readonly limit?: number;
  /** Optional DB-backed locality dictionary passed to the rule-based NL parser. */
  readonly localities?: readonly LocalityDictionaryEntry[];
  /** Optional category schema catalog passed to the rule-based NL parser. */
  readonly categoryCatalog?: readonly CategorySchemaPromptContext[];
}

export interface ComposedSearchQuery {
  readonly searchInput: SearchP1Input;
  readonly parsedChips: readonly ParsedSearchChip[];
  readonly semanticQuery: string;
  readonly matchedLocalitySlug: string | null;
  readonly usedNlParser: boolean;
}

export interface SearchServiceResult extends SearchP1Result {
  readonly composedQuery: ComposedSearchQuery;
}

export interface SearchExecutor {
  search(input: SearchP1Input): Promise<SearchP1Result>;
}

/**
 * Composes a deterministic Phase 1 search input by running `@sellox/intelligence`'s
 * `< 5 ms` rule-based bilingual NL pre-parser and merging extracted facets beneath
 * any explicit caller-supplied filters (`P1-DOM-03`, `01 US-05.01–05.02`).
 */
export function composeP1SearchQuery(input: SearchServiceInput): ComposedSearchQuery {
  const rawQuery = input.queryText.trim();
  if (rawQuery.length === 0) {
    return {
      searchInput: {
        queryText: '',
        ...(input.modeKey !== undefined ? { modeKey: input.modeKey } : {}),
        ...(input.categoryKey !== undefined ? { categoryKey: input.categoryKey } : {}),
        ...(input.listingType !== undefined ? { listingType: input.listingType } : {}),
        ...(input.priceMin !== undefined ? { priceMin: input.priceMin } : {}),
        ...(input.priceMax !== undefined ? { priceMax: input.priceMax } : {}),
        ...(input.conditions !== undefined ? { conditions: input.conditions } : {}),
        ...(input.lat !== undefined ? { lat: input.lat } : {}),
        ...(input.lng !== undefined ? { lng: input.lng } : {}),
        ...(input.radiusM !== undefined ? { radiusM: input.radiusM } : {}),
        ...(input.bbox !== undefined ? { bbox: input.bbox } : {}),
        ...(input.polygonGeoJson !== undefined ? { polygonGeoJson: input.polygonGeoJson } : {}),
        ...(input.attrFilters !== undefined ? { attrFilters: input.attrFilters } : {}),
        ...(input.viewerId !== undefined ? { viewerId: input.viewerId } : {}),
        ...(input.cursor !== undefined ? { cursor: input.cursor } : {}),
        ...(input.offset !== undefined ? { offset: input.offset } : {}),
        ...(input.limit !== undefined ? { limit: input.limit } : {}),
      },
      parsedChips: [],
      semanticQuery: '',
      matchedLocalitySlug: null,
      usedNlParser: false,
    };
  }

  const parsed = parseNaturalLanguageQuery(rawQuery, {
    ...(input.modeKey && input.modeKey !== 'all' ? { modeHint: input.modeKey } : {}),
    ...(input.localities !== undefined ? { localities: input.localities } : {}),
    ...(input.categoryCatalog !== undefined ? { categoryCatalog: input.categoryCatalog } : {}),
  });

  // Explicit caller filters always win over NL-inferred filters
  const modeKey = input.modeKey && input.modeKey !== 'all'
    ? input.modeKey
    : parsed.modeKey ?? input.modeKey;
  const categoryKey = input.categoryKey ?? parsed.categoryKey ?? undefined;
  const listingType = input.listingType ?? parsed.listingType ?? undefined;
  const priceMin = input.priceMin ?? parsed.minPriceInr ?? undefined;
  const priceMax = input.priceMax ?? parsed.maxPriceInr ?? undefined;
  const conditions =
    input.conditions && input.conditions.length > 0
      ? input.conditions
      : parsed.condition && parsed.condition.length > 0
        ? parsed.condition
        : undefined;

  const hasExplicitGeo =
    input.lat !== undefined ||
    input.lng !== undefined ||
    input.bbox !== undefined ||
    input.polygonGeoJson !== undefined;
  const lat = hasExplicitGeo ? input.lat : parsed.localityLat ?? undefined;
  const lng = hasExplicitGeo ? input.lng : parsed.localityLng ?? undefined;
  const radiusM =
    input.radiusM ??
    (parsed.radiusKm !== null
      ? Math.round(parsed.radiusKm * 1_000)
      : undefined);

  const mergedAttrFilters: AttrFilterClause[] = [];
  const explicitKeys = new Set<string>();
  for (const clause of input.attrFilters ?? []) {
    validateAttributeFilterKey(clause.key);
    explicitKeys.add(clause.key);
    mergedAttrFilters.push(clause);
  }

  for (const [key, value] of Object.entries(parsed.attributes)) {
    if (explicitKeys.has(key) || value === undefined || value === null) {
      continue;
    }
    try {
      validateAttributeFilterKey(key);
    } catch {
      continue;
    }

    if (typeof value === 'boolean') {
      mergedAttrFilters.push({ key, kind: 'bool', value });
    } else if (typeof value === 'number' || typeof value === 'string') {
      mergedAttrFilters.push({ key, kind: 'exact', value });
    } else if (Array.isArray(value)) {
      if (value.length > 0) {
        mergedAttrFilters.push({ key, kind: 'enum_in', values: value });
      }
    } else if (typeof value === 'object') {
      const obj = value as { min?: number; max?: number };
      if (obj.min !== undefined || obj.max !== undefined) {
        mergedAttrFilters.push({
          key,
          kind: 'range',
          ...(obj.min !== undefined ? { min: obj.min } : {}),
          ...(obj.max !== undefined ? { max: obj.max } : {}),
        });
      }
    }
  }

  const semanticQuery = parsed.semanticQuery.trim().length > 0
    ? parsed.semanticQuery.trim()
    : rawQuery;

  const searchInput: SearchP1Input = {
    queryText: semanticQuery,
    ...(modeKey !== undefined ? { modeKey } : {}),
    ...(categoryKey !== undefined ? { categoryKey } : {}),
    ...(listingType !== undefined ? { listingType } : {}),
    ...(priceMin !== undefined ? { priceMin } : {}),
    ...(priceMax !== undefined ? { priceMax } : {}),
    ...(conditions !== undefined ? { conditions } : {}),
    ...(lat !== undefined ? { lat } : {}),
    ...(lng !== undefined ? { lng } : {}),
    ...(radiusM !== undefined ? { radiusM } : {}),
    ...(input.bbox !== undefined ? { bbox: input.bbox } : {}),
    ...(input.polygonGeoJson !== undefined ? { polygonGeoJson: input.polygonGeoJson } : {}),
    ...(mergedAttrFilters.length > 0 ? { attrFilters: mergedAttrFilters } : {}),
    ...(input.viewerId !== undefined ? { viewerId: input.viewerId } : {}),
    ...(input.cursor !== undefined ? { cursor: input.cursor } : {}),
    ...(input.offset !== undefined ? { offset: input.offset } : {}),
    ...(input.limit !== undefined ? { limit: input.limit } : {}),
  };

  return {
    searchInput,
    parsedChips: parsed.parsedChips,
    semanticQuery,
    matchedLocalitySlug: parsed.localitySlug,
    usedNlParser: true,
  };
}

/**
 * Phase 1 Search Service (`P1-DOM-03`).
 * Composes bilingual rule-based NL queries and delegates execution to `@sellox/db` `searchListingsP1`
 * (or an injected `SearchExecutor` fake for unit tests).
 */
export class SearchService {
  private readonly executor: SearchExecutor;

  constructor(executor: SearchExecutor) {
    this.executor = executor;
  }

  public async search(input: SearchServiceInput): Promise<SearchServiceResult> {
    const composedQuery = composeP1SearchQuery(input);
    const result = await this.executor.search(composedQuery.searchInput);
    return {
      ...result,
      composedQuery,
    };
  }
}

export function createDbSearchExecutor(db: DbQueryExecutor): SearchExecutor {
  return {
    search(input: SearchP1Input): Promise<SearchP1Result> {
      return searchListingsP1(input, db);
    },
  };
}
