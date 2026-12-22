import type { Logger } from '@sellox/config';
import {
  type IntelAggregateJobPayload,
  IntelAggregateJobPayloadSchema,
} from '@sellox/contracts/core';
import {
  type DbQueryExecutor,
  HEATMAP_DEFAULT_MIN_SAMPLES,
  type HeatmapGridQueryInput,
  type HeatmapGridResult,
  queryHeatmapGrid,
} from '@sellox/db';
import type { WorkerRedisClientLike } from '../lib/redis.js';

export const HEATMAP_CACHE_PREFIX = 'intel:heatmap' as const;
export const INTEL_DEFAULT_CACHE_TTL_SECONDS = 86_400 as const;

export interface MarketSegmentStatUpsertRow {
  readonly bucketDate: Date;
  readonly categoryKey: string;
  readonly district: string;
  readonly localitySlug: string | null;
  readonly activeCount: number;
  readonly soldCount30d: number;
  readonly p25Inr: number | null;
  readonly medianInr: number | null;
  readonly p75Inr: number | null;
  readonly medianPerCent: number | null;
  readonly medianDomDays: number | null;
}

export interface IntelAggregateRepository {
  computeSegmentStats(params: {
    readonly targetDateIso: string;
    readonly modes?: readonly string[];
  }): Promise<readonly MarketSegmentStatUpsertRow[]>;
  upsertMarketSegmentStats(rows: readonly MarketSegmentStatUpsertRow[]): Promise<number>;
  listHeatmapPrewarmScopes?(
    modes?: readonly string[],
  ): Promise<readonly HeatmapGridQueryInput[]>;
}

export interface IntelAggregateDeps {
  readonly repo: IntelAggregateRepository;
  readonly heatmapProvider?: (input: HeatmapGridQueryInput) => Promise<HeatmapGridResult>;
  readonly db?: DbQueryExecutor;
  readonly redis?: WorkerRedisClientLike;
  readonly cacheTtlSeconds?: number;
  readonly logger?: Logger;
  readonly now?: () => Date;
}

export interface IntelAggregateResult {
  readonly targetDateIso: string;
  readonly segmentsComputed: number;
  readonly segmentsUpserted: number;
  readonly heatmapsRebuilt: number;
  readonly totalHeatmapCells: number;
  readonly suppressedHeatmapCells: number;
  readonly cachedKeys: readonly string[];
}

export function buildHeatmapCacheKey(
  targetDateIso: string,
  scope: HeatmapGridQueryInput,
): string {
  const mode = scope.modeKey ?? 'all';
  const category = scope.categoryKey ?? 'all';
  const cell = scope.cellSizeDeg ?? 0.01;
  const locality = scope.localitySlug ?? scope.localityId ?? 'bbox';
  return `${HEATMAP_CACHE_PREFIX}:${targetDateIso}:${mode}:${category}:${locality}:${cell}`;
}

/**
 * BullMQ processor for nightly `intel.aggregate` (`P2-WRK-02`, `03 §6 Q5–Q6`).
 *
 * - Aggregates `MarketSegmentStat` daily rollups for `targetDateIso`.
 * - Pre-warms k-anonymous spatial heatmap grids (`minSamples >= 5` default, `>= 3`
 *   locality-scoped) and optionally caches serialized grids in Redis.
 */
export async function processIntelAggregateJob(
  rawPayload: IntelAggregateJobPayload,
  deps: IntelAggregateDeps,
): Promise<IntelAggregateResult> {
  const payload = IntelAggregateJobPayloadSchema.parse(rawPayload);
  const cacheTtlSeconds = deps.cacheTtlSeconds ?? INTEL_DEFAULT_CACHE_TTL_SECONDS;

  const segments = await deps.repo.computeSegmentStats({
    targetDateIso: payload.targetDateIso,
    ...(payload.modes ? { modes: payload.modes } : {}),
  });

  const segmentsUpserted =
    segments.length > 0 ? await deps.repo.upsertMarketSegmentStats(segments) : 0;

  let heatmapsRebuilt = 0;
  let totalHeatmapCells = 0;
  let suppressedHeatmapCells = 0;
  const cachedKeys: string[] = [];

  if (payload.rebuildHeatmaps && deps.repo.listHeatmapPrewarmScopes) {
    const heatmapFn =
      deps.heatmapProvider ??
      ((input: HeatmapGridQueryInput) => queryHeatmapGrid(input, deps.db));

    const scopes = await deps.repo.listHeatmapPrewarmScopes(payload.modes);
    for (const scope of scopes) {
      const kMin = scope.minSamples ?? (scope.localityId || scope.localitySlug ? 3 : HEATMAP_DEFAULT_MIN_SAMPLES);
      const grid = await heatmapFn({
        ...scope,
        minSamples: kMin,
      });

      heatmapsRebuilt += 1;
      totalHeatmapCells += grid.totalCells;
      suppressedHeatmapCells += grid.suppressedCells;

      if (deps.redis) {
        const key = buildHeatmapCacheKey(payload.targetDateIso, scope);
        await deps.redis.set(key, JSON.stringify(grid), 'EX', cacheTtlSeconds);
        cachedKeys.push(key);
      }
    }
  }

  deps.logger?.info(
    {
      targetDateIso: payload.targetDateIso,
      segmentsComputed: segments.length,
      segmentsUpserted,
      heatmapsRebuilt,
      totalHeatmapCells,
      suppressedHeatmapCells,
    },
    'Completed nightly intel.aggregate job',
  );

  return {
    targetDateIso: payload.targetDateIso,
    segmentsComputed: segments.length,
    segmentsUpserted,
    heatmapsRebuilt,
    totalHeatmapCells,
    suppressedHeatmapCells,
    cachedKeys,
  };
}
