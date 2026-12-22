import {
  HeatmapQuerySchema,
  HeatmapResponseSchema,
  MAX_HEATMAP_CELLS,
  MIN_HEATMAP_K_ANONYMITY,
  type HeatmapCellDto,
  type HeatmapMetric,
  type HeatmapResponse,
  apiSuccessSchema,
} from '@sellox/contracts';
import {
  queryHeatmapGrid,
  type HeatmapGridQueryInput,
  type HeatmapGridResult,
} from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

export type QueryHeatmapGridFn = (input: HeatmapGridQueryInput) => Promise<HeatmapGridResult>;

function parseBbox(raw: string): {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
} {
  const parts = raw.split(',').map((p) => Number(p.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    throw new ApiHttpError('VALIDATION_ERROR', 'bbox must be minLng,minLat,maxLng,maxLat');
  }
  const [minLng, minLat, maxLng, maxLat] = parts as [number, number, number, number];
  if (minLng > maxLng || minLat > maxLat || minLat < -90 || maxLat > 90 || minLng < -180 || maxLng > 180) {
    throw new ApiHttpError('VALIDATION_ERROR', 'bbox coordinates out of range');
  }
  return { minLng, minLat, maxLng, maxLat };
}

function resolutionToCellSizeDeg(resolution: number): number {
  // Approximate grid spacing in degrees for resolutions 5..10
  const table: Readonly<Record<number, number>> = {
    5: 0.25,
    6: 0.1,
    7: 0.04,
    8: 0.015,
    9: 0.008,
    10: 0.004,
  };
  return table[resolution] ?? 0.01;
}

function pickMetricValue(
  metric: HeatmapMetric,
  cell: {
    medianPriceInr: number | null;
    medianPricePerSqft: number | null;
    medianPricePerCent: number | null;
    sampleCount: number;
  },
): number | null {
  switch (metric) {
    case 'PRICE_PER_SQFT':
      return cell.medianPricePerSqft;
    case 'PRICE_PER_CENT':
      return cell.medianPricePerCent;
    case 'LISTING_DENSITY':
    case 'DEMAND_INDEX':
      return cell.sampleCount;
    case 'MEDIAN_PRICE':
    default:
      return cell.medianPriceInr;
  }
}

export function mapHeatmapResultToResponse(
  metric: HeatmapMetric,
  resolution: number,
  result: HeatmapGridResult,
  kThreshold: number,
  now = new Date(),
): HeatmapResponse {
  let suppressedCellCount = 0;
  const cells: HeatmapCellDto[] = result.cells.slice(0, MAX_HEATMAP_CELLS).map((cell) => {
    const suppressed = cell.suppressed || cell.sampleCount < kThreshold;
    if (suppressed) {
      suppressedCellCount += 1;
    }
    return {
      cellId: cell.cellId,
      center: cell.center,
      metric,
      value: suppressed ? null : pickMetricValue(metric, cell),
      medianInr: suppressed ? null : cell.medianPriceInr,
      sampleCount: cell.sampleCount,
      suppressed,
    };
  });

  return {
    metric,
    resolution,
    kThreshold,
    cells,
    suppressedCellCount,
    generatedAt: now.toISOString(),
  };
}

export interface HeatmapRoutesOptions {
  readonly queryHeatmap?: QueryHeatmapGridFn;
  readonly kThreshold?: number;
  readonly now?: () => Date;
}

const heatmapRoutes: FastifyPluginAsync<HeatmapRoutesOptions> = async (
  app: FastifyInstance,
  opts: HeatmapRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const queryHeatmapFn: QueryHeatmapGridFn =
    opts.queryHeatmap ?? ((input) => queryHeatmapGrid(input, app.prisma));
  const kThreshold = opts.kThreshold ?? MIN_HEATMAP_K_ANONYMITY;
  const nowFn = opts.now ?? (() => new Date());

  typed.route({
    method: 'GET',
    url: '/v1/map/heatmap',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Map'],
      summary: 'Fetch k-anonymous spatial price heatmap grid cells (suppressed when count < k)',
      querystring: HeatmapQuerySchema,
      response: { 200: apiSuccessSchema(HeatmapResponseSchema) },
    },
    handler: async (req) => {
      const q = req.query;
      const bbox = parseBbox(q.bbox);
      const grid = await queryHeatmapFn({
        ...bbox,
        ...(q.modeKey !== undefined ? { modeKey: q.modeKey } : {}),
        ...(q.categoryKey !== undefined ? { categoryKey: q.categoryKey } : {}),
        listingType: q.listingType,
        cellSizeDeg: resolutionToCellSizeDeg(q.resolution),
        minSamples: kThreshold,
        maxCells: MAX_HEATMAP_CELLS,
      });

      const data = mapHeatmapResultToResponse(
        q.metric,
        q.resolution,
        grid,
        kThreshold,
        nowFn(),
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default heatmapRoutes;
