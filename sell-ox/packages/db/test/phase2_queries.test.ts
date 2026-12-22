import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import {
  HEATMAP_DEFAULT_MIN_SAMPLES,
  HEATMAP_LOCALITY_MIN_SAMPLES,
  HYBRID_RRF_K,
  PRICE_PEERS_MIN_SAMPLE_SIZE,
  queryHeatmapGrid,
  queryHybridRrfSearch,
  queryPhashDupes,
  queryPolygonSearch,
  queryPricePeers,
} from '../src/index.js';

const DB_URL =
  process.env.DATABASE_URL ??
  process.env.SELLOX_TEST_DATABASE_URL ??
  'postgresql://sellox:sellox_dev_password@127.0.0.1:5436/sellox';

const db = new PrismaClient({ datasourceUrl: DB_URL });

function collectKeys(value: unknown, out: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) {
    for (const v of value) collectKeys(v, out);
  } else if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out.add(k);
      collectKeys(v, out);
    }
  }
  return out;
}

function expectNoPrivateLocationOrPii(result: unknown): void {
  const keys = collectKeys(result);
  expect(keys.has('location')).toBe(false);
  expect(keys.has('exactLocation')).toBe(false);
  expect(keys.has('exact_location')).toBe(false);
  expect(keys.has('phoneE164')).toBe(false);
  expect(keys.has('email')).toBe(false);
}

const KAZHAK_BBOX_POLY = {
  type: 'Polygon' as const,
  coordinates: [
    [
      [76.86, 8.53],
      [76.93, 8.53],
      [76.93, 8.58],
      [76.86, 8.58],
      [76.86, 8.53],
    ],
  ],
};

beforeAll(async () => {
  await db.$connect();
});

afterAll(async () => {
  await db.$disconnect();
});

describe('Q2 queryPolygonSearch', () => {
  it('finds active listings inside a GeoJSON polygon and exposes no private location', async () => {
    const res = await queryPolygonSearch(
      {
        polygonGeoJson: KAZHAK_BBOX_POLY,
        spatialPredicate: 'intersects',
        limit: 20,
      },
      db,
    );

    expect(res.items.length).toBeGreaterThan(0);
    expect(res.totalCount).toBeGreaterThanOrEqual(res.items.length);
    expectNoPrivateLocationOrPii(res);
  });

  it('supports ST_Contains and real_estate boundary matching with privacy suppression', async () => {
    const res = await queryPolygonSearch(
      {
        polygonGeoJson: JSON.stringify(KAZHAK_BBOX_POLY),
        modeKey: 'real_estate',
        spatialPredicate: 'contains',
        matchBoundary: true,
        sort: 'price_asc',
        limit: 50,
      },
      db,
    );

    expect(res.items.length).toBeGreaterThan(0);
    for (const item of res.items) {
      if (item.locationPrecision === 'APPROXIMATE') {
        expect(item.boundary).toBeNull();
      }
    }
    for (let i = 1; i < res.items.length; i++) {
      expect(res.items[i]!.priceInr).toBeGreaterThanOrEqual(res.items[i - 1]!.priceInr);
    }
    expectNoPrivateLocationOrPii(res);
  });

  it('rejects invalid polygon GeoJSON', async () => {
    await expect(
      queryPolygonSearch({ polygonGeoJson: '{"type":"Point","coordinates":[76.88,8.55]}' }, db),
    ).rejects.toThrow(RangeError);
  });
});

describe('Q4 queryHybridRrfSearch', () => {
  it('returns empty result with default rrfK=60 when no query text or vectors provided', async () => {
    const res = await queryHybridRrfSearch({}, db);
    expect(res.items).toEqual([]);
    expect(res.rrfK).toBe(HYBRID_RRF_K);
    expect(res.totalCandidates).toBe(0);
    expect(res.hasMore).toBe(false);
  });

  it('combines FTS and trigram text signals with RRF k=60 and zero PII', async () => {
    const res = await queryHybridRrfSearch({ queryText: 'land', limit: 10 }, db);
    expect(res.rrfK).toBe(60);
    expect(res.items.length).toBeGreaterThan(0);
    expect(res.items[0]!.rrfScore).toBeGreaterThan(0);
    expectNoPrivateLocationOrPii(res);
  });

  it('ranks a seeded listing at #1 when queried with its own 768-dim text_vec', async () => {
    const sample = await db.$queryRaw<Array<{ listing_id: string; vec_text: string }>>`
      SELECT e.listing_id::text AS listing_id, e.text_vec::text AS vec_text
      FROM public.listing_embeddings e
      JOIN public.listings l ON l.id = e.listing_id
      WHERE e.text_vec IS NOT NULL
        AND l.status = 'ACTIVE'
        AND l.deleted_at IS NULL
      LIMIT 1
    `;
    const row = sample[0];
    expect(row).toBeDefined();
    const vec = JSON.parse(row!.vec_text) as number[];
    expect(vec).toHaveLength(768);

    const res = await queryHybridRrfSearch(
      {
        queryVector: vec,
        limit: 5,
      },
      db,
    );

    expect(res.items.length).toBeGreaterThan(0);
    expect(res.items[0]!.id).toBe(row!.listing_id);
    expect(res.items[0]!.textVecRank).toBe(1);
    expect(res.items[0]!.textVecDistance).toBeCloseTo(0, 4);
    expectNoPrivateLocationOrPii(res);
  });

  it('fuses text + vector ranks cleanly in hybrid mode', async () => {
    const sample = await db.$queryRaw<
      Array<{ listing_id: string; title: string; vec_text: string }>
    >`
      SELECT e.listing_id::text AS listing_id, l.title, e.text_vec::text AS vec_text
      FROM public.listing_embeddings e
      JOIN public.listings l ON l.id = e.listing_id
      WHERE e.text_vec IS NOT NULL
        AND l.status = 'ACTIVE'
        AND l.deleted_at IS NULL
      LIMIT 1
    `;
    const row = sample[0];
    expect(row).toBeDefined();
    const vec = JSON.parse(row!.vec_text) as number[];

    const res = await queryHybridRrfSearch(
      {
        queryText: row!.title.split(/\s+/)[0] ?? 'sale',
        queryVector: vec,
        limit: 10,
      },
      db,
    );

    expect(res.items.length).toBeGreaterThan(0);
    expect(res.items[0]!.rrfScore).toBeGreaterThan(0);
    expectNoPrivateLocationOrPii(res);
  });

  it('rejects wrong-dimension vectors', async () => {
    await expect(queryHybridRrfSearch({ queryVector: [0.1, 0.2, 0.3] }, db)).rejects.toThrow(
      RangeError,
    );
  });
});

describe('Q5 queryPricePeers', () => {
  it('computes IQR quantiles and verdicts when >= 5 comparable peers exist', async () => {
    const catRow = await db.$queryRaw<Array<{ mode_key: string; category_key: string }>>`
      SELECT mode_key, category_key
      FROM public.listings
      WHERE status = 'ACTIVE'
        AND deleted_at IS NULL
        AND listing_type = 'SALE'
        AND price_inr > 0
      GROUP BY mode_key, category_key
      HAVING COUNT(*) >= 5
      ORDER BY COUNT(*) DESC
      LIMIT 1
    `;
    const cat = catRow[0];
    expect(cat).toBeDefined();

    const base = await queryPricePeers(
      {
        modeKey: cat!.mode_key,
        categoryKey: cat!.category_key,
        listingType: 'SALE',
        peerLimit: 10,
      },
      db,
    );

    expect(base.peerCount).toBeGreaterThanOrEqual(PRICE_PEERS_MIN_SAMPLE_SIZE);
    expect(base.insufficientSample).toBe(false);
    expect(base.p25Inr).not.toBeNull();
    expect(base.medianInr).not.toBeNull();
    expect(base.p75Inr).not.toBeNull();
    expect(base.iqrInr).toBe(base.p75Inr! - base.p25Inr!);
    expect(base.p25Inr!).toBeLessThanOrEqual(base.medianInr!);
    expect(base.medianInr!).toBeLessThanOrEqual(base.p75Inr!);
    expect(base.peers.length).toBeGreaterThan(0);
    expectNoPrivateLocationOrPii(base);

    const good = await queryPricePeers(
      {
        modeKey: cat!.mode_key,
        categoryKey: cat!.category_key,
        listingType: 'SALE',
        targetPriceInr: Math.max(1, base.p25Inr! - 1),
      },
      db,
    );
    expect(good.verdict).toBe('GOOD');

    const high = await queryPricePeers(
      {
        modeKey: cat!.mode_key,
        categoryKey: cat!.category_key,
        listingType: 'SALE',
        targetPriceInr: base.p75Inr! + 1000,
      },
      db,
    );
    expect(high.verdict).toBe('HIGH');
  });

  it('flags insufficientSample and nulls quantiles when < 5 peers exist', async () => {
    const res = await queryPricePeers(
      {
        modeKey: 'non_existent_mode',
        categoryKey: 'non_existent.category',
        targetPriceInr: 10000,
      },
      db,
    );

    expect(res.peerCount).toBeLessThan(PRICE_PEERS_MIN_SAMPLE_SIZE);
    expect(res.insufficientSample).toBe(true);
    expect(res.p25Inr).toBeNull();
    expect(res.medianInr).toBeNull();
    expect(res.p75Inr).toBeNull();
    expect(res.iqrInr).toBeNull();
    expect(res.verdict).toBe('UNKNOWN');
  });
});

describe('Q6 queryHeatmapGrid', () => {
  it('aggregates ST_SnapToGrid cells and enforces k-anonymity default minSamples=5', async () => {
    const res = await queryHeatmapGrid(
      {
        minLng: 76.84,
        minLat: 8.50,
        maxLng: 76.98,
        maxLat: 8.62,
        cellSizeDeg: 0.01,
      },
      db,
    );

    expect(res.minSamples).toBe(HEATMAP_DEFAULT_MIN_SAMPLES);
    expect(res.totalCells).toBeGreaterThan(0);

    for (const cell of res.cells) {
      if (cell.sampleCount < res.minSamples) {
        expect(cell.suppressed).toBe(true);
        expect(cell.medianPriceInr).toBeNull();
        expect(cell.p25PriceInr).toBeNull();
        expect(cell.p75PriceInr).toBeNull();
        expect(cell.medianPricePerSqft).toBeNull();
        expect(cell.medianPricePerCent).toBeNull();
      } else {
        expect(cell.suppressed).toBe(false);
        expect(cell.medianPriceInr).not.toBeNull();
      }
    }
    expectNoPrivateLocationOrPii(res);
  });

  it('uses minSamples=3 by default when locality-scoped', async () => {
    const res = await queryHeatmapGrid(
      {
        minLng: 76.84,
        minLat: 8.50,
        maxLng: 76.98,
        maxLat: 8.62,
        localitySlug: 'kazhakkoottam',
        cellSizeDeg: 0.01,
      },
      db,
    );

    expect(res.minSamples).toBe(HEATMAP_LOCALITY_MIN_SAMPLES);
    expectNoPrivateLocationOrPii(res);
  });
});

describe('Q10b queryPhashDupes', () => {
  it('finds cross-seller duplicate pHash matches and excludes same-seller images', async () => {
    const sample = await db.$queryRaw<
      Array<{ listing_id: string; seller_id: string; phash: bigint }>
    >`
      SELECT l.id::text AS listing_id, l.seller_id::text AS seller_id, m.phash
      FROM public.listing_media m
      JOIN public.listings l ON l.id = m.listing_id
      WHERE m.phash IN (
        SELECT m2.phash
        FROM public.listing_media m2
        JOIN public.listings l2 ON l2.id = m2.listing_id
        WHERE m2.phash IS NOT NULL
        GROUP BY m2.phash
        HAVING COUNT(*) = 2 AND COUNT(DISTINCT l2.seller_id) = 2
      )
      LIMIT 1
    `;
    const row = sample[0];
    expect(row).toBeDefined();

    const matches = await queryPhashDupes(
      {
        phash: row!.phash,
        excludeListingId: row!.listing_id,
        excludeSellerId: row!.seller_id,
        maxHammingDistance: 8,
      },
      db,
    );

    expect(matches.length).toBeGreaterThanOrEqual(1);
    for (const match of matches) {
      expect(match.sellerId).not.toBe(row!.seller_id);
      expect(match.listingId).not.toBe(row!.listing_id);
      expect(match.hammingDistance).toBeLessThanOrEqual(8);
      expect(match.crossSellerMatch).toBe(true);
    }
    expect(matches.some((m) => m.hammingDistance === 0)).toBe(true);
    expectNoPrivateLocationOrPii(matches);
  });
});
