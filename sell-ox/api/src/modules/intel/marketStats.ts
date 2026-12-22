import type { MarketStatsDto, MarketStatsQuery } from '@sellox/contracts';
import {
  MARKET_STATS_MIN_SAMPLE_SIZE,
  type PrismaClient,
  queryMarketStats,
} from '@sellox/db';

export type QueryMarketStatsFn = typeof queryMarketStats;

export interface MarketStatsServiceDeps {
  readonly prisma: PrismaClient;
  readonly queryStats?: QueryMarketStatsFn | undefined;
}

/**
 * Baseline market stats service (`GET /v1/intel/market-stats`).
 * Enforces `insufficientSample: true` and suppresses quantile/DoM values when `< 3` comps.
 */
export class MarketStatsService {
  private readonly prisma: PrismaClient;
  private readonly queryStatsFn: QueryMarketStatsFn;

  constructor(deps: MarketStatsServiceDeps) {
    this.prisma = deps.prisma;
    this.queryStatsFn = deps.queryStats ?? queryMarketStats;
  }

  public async getMarketStats(query: MarketStatsQuery): Promise<MarketStatsDto> {
    const radiusM =
      query.radiusKm !== undefined ? Math.round(query.radiusKm * 1_000) : undefined;

    const row = await this.queryStatsFn(
      {
        categoryKey: query.category,
        listingType: query.listingType,
        ...(query.localityId !== undefined ? { localityId: query.localityId } : {}),
        ...(query.lat !== undefined ? { lat: query.lat } : {}),
        ...(query.lng !== undefined ? { lng: query.lng } : {}),
        ...(radiusM !== undefined ? { radiusM } : {}),
        windowDays: query.windowDays,
      },
      this.prisma,
    );

    const insufficientSample =
      row.insufficientSample || row.count < MARKET_STATS_MIN_SAMPLE_SIZE;

    return {
      categoryKey: row.categoryKey,
      listingType: row.listingType,
      localityName: row.localityName,
      windowDays: row.windowDays,
      count: row.count,
      activeCount: row.activeCount,
      soldCount: row.soldCount,
      medianInr: insufficientSample ? null : row.medianInr,
      p25Inr: insufficientSample ? null : row.p25Inr,
      p75Inr: insufficientSample ? null : row.p75Inr,
      avgDaysOnMarket: insufficientSample ? null : row.avgDaysOnMarket,
      insufficientSample,
      pricePerUnit: insufficientSample ? null : row.pricePerUnit,
    };
  }
}
