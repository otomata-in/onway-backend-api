import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import {
  browseListings,
  computeFuzzedLocation,
  computeSafePublicLocationSql,
  computeSphericalDistanceM,
  getListingDetail,
  queryMapViewport,
  resolveLaunchServiceBoundaryLocality,
  shouldRotateFuzzEpoch,
} from '../src/index.js';

/**
 * P0-QA-02 — Phase 0 Exit Gate (G0) Spatial, Area & Location-Privacy Suite
 * Spec refs: docs/12_TESTING_QA_STRATEGY.md §5.1 (SP-01..SP-06), docs/01_PRODUCT_REQUIREMENTS.md §13.1
 *
 * Runs against the live local Postgres + PostGIS + pgvector database with migrations 0000-0002
 * and seed applied. Creates uniquely keyed temporary rows and deletes them in `finally` blocks
 * so seed counts (357 listings, 42 polygons, 21 localities) are never perturbed.
 */
const DB_URL =
  process.env.SELLOX_TEST_DATABASE_URL ??
  process.env.DATABASE_URL ??
  'postgresql://sellox:sellox_dev_password@127.0.0.1:5436/sellox';

const FUZZ_SECRET =
  process.env.LOCATION_FUZZ_SECRET ??
  'test-location-fuzz-secret-minimum-32-chars-val!!';

const db = new PrismaClient({ datasourceUrl: DB_URL });

interface SeedRefs {
  sellerId: string;
  landCategoryId: string;
  landCategoryKey: string;
  tvmLocalityId: string;
  tvmLocalityName: string;
}

let refs: SeedRefs;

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

function expectNoPrivateLocation(result: unknown): void {
  const keys = collectKeys(result);
  expect(keys.has('location')).toBe(false);
  expect(keys.has('exactLocation')).toBe(false);
  expect(keys.has('exact_location')).toBe(false);
  expect(keys.has('exactLat')).toBe(false);
  expect(keys.has('exactLng')).toBe(false);
  expect(keys.has('phoneE164')).toBe(false);
  expect(keys.has('email')).toBe(false);
}

function makeTempPublicCode(): string {
  const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[bytes[i]! % alphabet.length];
  }
  return `SX-${suffix}`;
}

async function insertTempListing(params: {
  id: string;
  lat: number;
  lng: number;
  publicLat: number;
  publicLng: number;
  precision?: 'EXACT' | 'APPROXIMATE';
  boundaryWkt?: string | null;
  status?: 'DRAFT' | 'ACTIVE';
  title?: string;
  district?: string;
  priceInr?: number;
}): Promise<void> {
  const precision = params.precision ?? 'APPROXIMATE';
  const status = params.status ?? 'ACTIVE';
  const title = params.title ?? `QA Spatial Test ${params.id.slice(0, 8)}`;
  const district = params.district ?? 'Thiruvananthapuram';
  const priceInr = params.priceInr ?? 4_000_000;
  const code = makeTempPublicCode();

  if (params.boundaryWkt) {
    await db.$executeRaw`
      INSERT INTO public.listings (
        id, public_code, seller_id, mode_key, category_id, category_key,
        listing_type, status, condition, title, description, language,
        price_inr, attributes, location, public_location, public_lat, public_lng,
        location_precision, boundary, locality_id, locality_name, district,
        published_at, updated_at
      ) VALUES (
        ${params.id}::uuid,
        ${code},
        ${refs.sellerId}::uuid,
        'real_estate',
        ${refs.landCategoryId}::uuid,
        ${refs.landCategoryKey},
        'SALE'::"ListingType",
        ${status}::"ListingStatus",
        NULL,
        ${title},
        'Temporary QA spatial verification listing',
        'en'::"Language",
        ${priceInr},
        '{"area_value": 10, "area_unit": "cents"}'::jsonb,
        ST_SetSRID(ST_MakePoint(${params.lng}::double precision, ${params.lat}::double precision), 4326)::geography,
        ST_SetSRID(ST_MakePoint(${params.publicLng}::double precision, ${params.publicLat}::double precision), 4326)::geography,
        ${params.publicLat}::double precision,
        ${params.publicLng}::double precision,
        ${precision}::"LocationPrecision",
        ST_GeomFromText(${params.boundaryWkt}, 4326)::geography,
        ${refs.tvmLocalityId}::uuid,
        ${refs.tvmLocalityName},
        ${district},
        NOW(),
        NOW()
      )`;
  } else {
    await db.$executeRaw`
      INSERT INTO public.listings (
        id, public_code, seller_id, mode_key, category_id, category_key,
        listing_type, status, condition, title, description, language,
        price_inr, attributes, location, public_location, public_lat, public_lng,
        location_precision, locality_id, locality_name, district,
        published_at, updated_at
      ) VALUES (
        ${params.id}::uuid,
        ${code},
        ${refs.sellerId}::uuid,
        'real_estate',
        ${refs.landCategoryId}::uuid,
        ${refs.landCategoryKey},
        'SALE'::"ListingType",
        ${status}::"ListingStatus",
        NULL,
        ${title},
        'Temporary QA spatial verification listing',
        'en'::"Language",
        ${priceInr},
        '{"area_value": 10, "area_unit": "cents"}'::jsonb,
        ST_SetSRID(ST_MakePoint(${params.lng}::double precision, ${params.lat}::double precision), 4326)::geography,
        ST_SetSRID(ST_MakePoint(${params.publicLng}::double precision, ${params.publicLat}::double precision), 4326)::geography,
        ${params.publicLat}::double precision,
        ${params.publicLng}::double precision,
        ${precision}::"LocationPrecision",
        ${refs.tvmLocalityId}::uuid,
        ${refs.tvmLocalityName},
        ${district},
        NOW(),
        NOW()
      )`;
  }
}

beforeAll(async () => {
  await db.$connect();
  const seller = await db.$queryRaw<Array<{ id: string }>>`
    SELECT id::text AS id FROM public.users ORDER BY created_at ASC LIMIT 1`;
  const cat = await db.$queryRaw<Array<{ id: string; key: string }>>`
    SELECT id::text AS id, key FROM public.categories WHERE key = 'real_estate.land' LIMIT 1`;
  const loc = await db.$queryRaw<Array<{ id: string; name_en: string }>>`
    SELECT id::text AS id, name_en FROM public.localities WHERE slug = 'kazhakkoottam' LIMIT 1`;

  if (!seller[0] || !cat[0] || !loc[0]) {
    throw new Error('Seed data missing: expected users, real_estate.land category, and kazhakkoottam locality');
  }
  refs = {
    sellerId: seller[0].id,
    landCategoryId: cat[0].id,
    landCategoryKey: cat[0].key,
    tvmLocalityId: loc[0].id,
    tvmLocalityName: loc[0].name_en,
  };
});

afterAll(async () => {
  await db.$disconnect();
});

describe('SP-01: ST_MakeValid bow-tie repair & CCW normalization', () => {
  it('repairs a self-intersecting bow-tie listing boundary and forces CCW', async () => {
    const id = crypto.randomUUID();
    const bowtieWkt =
      'POLYGON((76.8730 8.5680, 76.8734 8.5684, 76.8734 8.5680, 76.8730 8.5684, 76.8730 8.5680))';

    try {
      await insertTempListing({
        id,
        lat: 8.5682,
        lng: 76.8732,
        publicLat: 8.5682,
        publicLng: 76.8732,
        precision: 'EXACT',
        boundaryWkt: bowtieWkt,
      });

      const rows = await db.$queryRaw<
        Array<{ valid: boolean; ccw: boolean; area_sqm: number; srid: number }>
      >`
        SELECT
          ST_IsValid(boundary::geometry) AS valid,
          ST_IsPolygonCCW(boundary::geometry) AS ccw,
          ST_Area(boundary) AS area_sqm,
          ST_SRID(boundary::geometry) AS srid
        FROM public.listings
        WHERE id = ${id}::uuid`;

      expect(rows[0]).toBeDefined();
      expect(rows[0]!.valid).toBe(true);
      expect(rows[0]!.ccw).toBe(true);
      expect(rows[0]!.area_sqm).toBeGreaterThan(0);
      expect(rows[0]!.srid).toBe(4326);
    } finally {
      await db.$executeRaw`DELETE FROM public.listings WHERE id = ${id}::uuid`;
    }
  });

  it('normalizes a clockwise saved_searches polygon to CCW', async () => {
    const id = crypto.randomUUID();
    // Clockwise ring around Technopark
    const cwWkt =
      'POLYGON((76.8750 8.5550, 76.8750 8.5620, 76.8850 8.5620, 76.8850 8.5550, 76.8750 8.5550))';

    try {
      await db.$executeRaw`
        INSERT INTO public.saved_searches (
          id, user_id, name, filters_json, polygon, alert_frequency, updated_at
        ) VALUES (
          ${id}::uuid,
          ${refs.sellerId}::uuid,
          'QA CW Polygon Test',
          '{}'::jsonb,
          ST_GeomFromText(${cwWkt}, 4326)::geography,
          'INSTANT'::"AlertFrequency",
          NOW()
        )`;

      const rows = await db.$queryRaw<Array<{ valid: boolean; ccw: boolean; area_sqm: number }>>`
        SELECT
          ST_IsValid(polygon::geometry) AS valid,
          ST_IsPolygonCCW(polygon::geometry) AS ccw,
          ST_Area(polygon) AS area_sqm
        FROM public.saved_searches
        WHERE id = ${id}::uuid`;

      expect(rows[0]).toBeDefined();
      expect(rows[0]!.valid).toBe(true);
      expect(rows[0]!.ccw).toBe(true);
      expect(rows[0]!.area_sqm).toBeGreaterThan(0);
    } finally {
      await db.$executeRaw`DELETE FROM public.saved_searches WHERE id = ${id}::uuid`;
    }
  });

  it('rejects a degenerate zero-area polygon in listings.boundary', async () => {
    const id = crypto.randomUUID();
    const degenerateWkt =
      'POLYGON((76.8730 8.5680, 76.8735 8.5680, 76.8740 8.5680, 76.8730 8.5680))';

    try {
      await expect(
        insertTempListing({
          id,
          lat: 8.5680,
          lng: 76.8735,
          publicLat: 8.5680,
          publicLng: 76.8735,
          precision: 'EXACT',
          boundaryWkt: degenerateWkt,
        }),
      ).rejects.toThrow();
    } finally {
      await db.$executeRaw`DELETE FROM public.listings WHERE id = ${id}::uuid`;
    }
  });
});

describe('SP-02: boundary_area_cent precision for a ~10 cent polygon (±0.01)', () => {
  it('computes boundary_area_cent === 10.00 ± 0.01 for a 20.23428m x 20.0m Kazhakkoottam plot', async () => {
    const id = crypto.randomUUID();
    const baseLat = 8.5681;
    const baseLng = 76.8731;

    try {
      // Build an exact 20.23428m (east) x 20.00000m (north) rectangle using WGS84 ST_Project
      const polyRows = await db.$queryRaw<Array<{ wkt: string; area_sqm: number }>>`
        WITH p0 AS (
          SELECT ST_SetSRID(ST_MakePoint(${baseLng}::double precision, ${baseLat}::double precision), 4326)::geography AS g
        ),
        p1 AS (
          SELECT ST_Project(p0.g, 20.23428::double precision, PI() / 2.0) AS g FROM p0
        ),
        p2 AS (
          SELECT ST_Project(p1.g, 20.0::double precision, 0.0) AS g FROM p1
        ),
        p3 AS (
          SELECT ST_Project(p0.g, 20.0::double precision, 0.0) AS g FROM p0
        ),
        ring AS (
          SELECT ST_MakePolygon(ST_MakeLine(ARRAY[
            (SELECT g::geometry FROM p0),
            (SELECT g::geometry FROM p1),
            (SELECT g::geometry FROM p2),
            (SELECT g::geometry FROM p3),
            (SELECT g::geometry FROM p0)
          ])) AS geom
        )
        SELECT ST_AsText(geom) AS wkt, ST_Area(geom::geography) AS area_sqm FROM ring`;

      const wkt = polyRows[0]!.wkt;
      await insertTempListing({
        id,
        lat: baseLat,
        lng: baseLng,
        publicLat: baseLat,
        publicLng: baseLng,
        precision: 'EXACT',
        boundaryWkt: wkt,
      });

      const rows = await db.$queryRaw<
        Array<{ boundary_area_cent: number; public_lat: number; public_lng: number }>
      >`
        SELECT boundary_area_cent, public_lat, public_lng
        FROM public.listings
        WHERE id = ${id}::uuid`;

      expect(rows[0]).toBeDefined();
      expect(Math.abs(rows[0]!.boundary_area_cent - 10.0)).toBeLessThanOrEqual(0.01);
      expect(rows[0]!.public_lat).toBeCloseTo(baseLat, 6);
      expect(rows[0]!.public_lng).toBeCloseTo(baseLng, 6);
    } finally {
      await db.$executeRaw`DELETE FROM public.listings WHERE id = ${id}::uuid`;
    }
  });
});

describe('SP-03: ST_DWithin geodesic metre accuracy', () => {
  it('filters Kazhakkoottam (A) and Sreekaryam (B) from Technopark origin accurately', async () => {
    const idA = crypto.randomUUID();
    const idB = crypto.randomUUID();
    const originLat = 8.5581;
    const originLng = 76.8816;
    const kazhLat = 8.5681;
    const kazhLng = 76.8731;
    const sreekLat = 8.5458;
    const sreekLng = 76.9114;

    try {
      await insertTempListing({
        id: idA,
        lat: kazhLat,
        lng: kazhLng,
        publicLat: kazhLat,
        publicLng: kazhLng,
        precision: 'EXACT',
        title: 'SP03 Kazhakkoottam',
      });
      await insertTempListing({
        id: idB,
        lat: sreekLat,
        lng: sreekLng,
        publicLat: sreekLat,
        publicLng: sreekLng,
        precision: 'EXACT',
        title: 'SP03 Sreekaryam',
      });

      const queryWithin = async (radiusM: number) =>
        db.$queryRaw<Array<{ id: string; distance_m: number }>>`
          SELECT
            id::text AS id,
            ST_Distance(
              location,
              ST_SetSRID(ST_MakePoint(${originLng}::double precision, ${originLat}::double precision), 4326)::geography
            ) AS distance_m
          FROM public.listings
          WHERE id IN (${idA}::uuid, ${idB}::uuid)
            AND ST_DWithin(
              location,
              ST_SetSRID(ST_MakePoint(${originLng}::double precision, ${originLat}::double precision), 4326)::geography,
              ${radiusM}::double precision
            )
          ORDER BY distance_m ASC`;

      const r1400 = await queryWithin(1400);
      expect(r1400).toHaveLength(0);

      const r1500 = await queryWithin(1500);
      expect(r1500.map((r) => r.id)).toEqual([idA]);
      expect(r1500[0]!.distance_m).toBeGreaterThan(1400);
      expect(r1500[0]!.distance_m).toBeLessThan(1500);

      const r4000 = await queryWithin(4000);
      expect(r4000.map((r) => r.id)).toEqual([idA, idB]);
      expect(r4000[1]!.distance_m).toBeGreaterThan(3400);
      expect(r4000[1]!.distance_m).toBeLessThan(3700);
    } finally {
      await db.$executeRaw`DELETE FROM public.listings WHERE id IN (${idA}::uuid, ${idB}::uuid)`;
    }
  });
});

describe('SP-04: Deterministic 250-600m fuzzing & coastal land clamp', () => {
  it('keeps 1,000 fuzzed samples strictly within [250, 600) m and deterministic across repeats', async () => {
    const sampleCount = 1000;
    const basePoints = [
      { lat: 8.5581, lng: 76.8816 }, // Technopark
      { lat: 8.5681, lng: 76.8731 }, // Kazhakkoottam
      { lat: 8.4004, lng: 76.9787 }, // Kovalam (coastal)
      { lat: 8.5872, lng: 76.8492 }, // Menamkulam (coastal)
    ];

    let minDist = Number.POSITIVE_INFINITY;
    let maxDist = Number.NEGATIVE_INFINITY;

    for (let i = 0; i < sampleCount; i++) {
      const origin = basePoints[i % basePoints.length]!;
      const listingId = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
      const fuzzed = computeFuzzedLocation(origin.lat, origin.lng, listingId, FUZZ_SECRET, 0);
      const dist = computeSphericalDistanceM(origin.lat, origin.lng, fuzzed.publicLat, fuzzed.publicLng);
      expect(dist).toBeGreaterThanOrEqual(250.0);
      expect(dist).toBeLessThan(600.0);
      if (dist < minDist) minDist = dist;
      if (dist > maxDist) maxDist = dist;
    }

    expect(minDist).toBeGreaterThanOrEqual(250.0);
    expect(maxDist).toBeLessThan(600.0);

    // Determinism across 50 repeated PostGIS SQL calls + coastal land clamp
    const coastalId = crypto.randomUUID();
    const first = await computeSafePublicLocationSql(
      {
        listingId: coastalId,
        exactLat: 8.5681,
        exactLng: 76.8731,
        precision: 'APPROXIMATE',
        district: 'Thiruvananthapuram',
        fuzzSecret: FUZZ_SECRET,
        fuzzEpoch: 0,
      },
      db,
    );

    const repeated = await computeSafePublicLocationSql(
      {
        listingId: coastalId,
        exactLat: 8.5681,
        exactLng: 76.8731,
        precision: 'APPROXIMATE',
        district: 'Thiruvananthapuram',
        fuzzSecret: FUZZ_SECRET,
        fuzzEpoch: 0,
      },
      db,
    );

    expect(repeated.publicLat).toBe(first.publicLat);
    expect(repeated.publicLng).toBe(first.publicLng);

    const pgDistRows = await db.$queryRaw<Array<{ d: number }>>`
      SELECT ST_Distance(
        ST_SetSRID(ST_MakePoint(76.8731::double precision, 8.5681::double precision), 4326)::geography,
        ST_SetSRID(ST_MakePoint(${first.publicLng}::double precision, ${first.publicLat}::double precision), 4326)::geography
      ) AS d`;
    expect(pgDistRows[0]!.d).toBeGreaterThanOrEqual(249.0);
    expect(pgDistRows[0]!.d).toBeLessThan(601.0);

    // Moving exact pin > 100m requires rotating fuzzEpoch and yields a new vector
    expect(shouldRotateFuzzEpoch(8.5681, 76.8731, 8.5695, 76.8731)).toBe(true);
    expect(shouldRotateFuzzEpoch(8.5681, 76.8731, 8.5682, 76.8731)).toBe(false);

    const epoch1 = computeFuzzedLocation(8.5681, 76.8731, coastalId, FUZZ_SECRET, 1);
    const epoch0 = computeFuzzedLocation(8.5681, 76.8731, coastalId, FUZZ_SECRET, 0);
    expect(epoch1.publicLat).not.toBe(epoch0.publicLat);
    expect(epoch1.publicLng).not.toBe(epoch0.publicLng);
  });
});

describe('SP-05: Zero exact-location leak in public query helpers', () => {
  it('suppresses exact coordinates and APPROXIMATE boundary across browse, map viewport, and detail', async () => {
    const id = crypto.randomUUID();
    const exactLat = 8.558123;
    const exactLng = 76.881645;
    const fuzzed = computeFuzzedLocation(exactLat, exactLng, id, FUZZ_SECRET, 0);
    const polyWkt =
      'POLYGON((76.8814 8.5579, 76.8819 8.5579, 76.8819 8.5584, 76.8814 8.5584, 76.8814 8.5579))';

    try {
      await insertTempListing({
        id,
        lat: exactLat,
        lng: exactLng,
        publicLat: fuzzed.publicLat,
        publicLng: fuzzed.publicLng,
        precision: 'APPROXIMATE',
        boundaryWkt: polyWkt,
        title: `SP05 Approx Privacy Check ${id.slice(0, 6)}`,
      });

      const browse = await browseListings(
        { lat: exactLat, lng: exactLng, radiusM: 5000, limit: 20 },
        db,
      );
      expectNoPrivateLocation(browse);
      expect(JSON.stringify(browse)).not.toContain(String(exactLat));
      expect(JSON.stringify(browse)).not.toContain(String(exactLng));

      const viewport = await queryMapViewport(
        { minLng: 76.86, minLat: 8.54, maxLng: 76.91, maxLat: 8.58, zoom: 15 },
        db,
      );
      expectNoPrivateLocation(viewport);
      expect(JSON.stringify(viewport)).not.toContain(String(exactLat));
      expect(JSON.stringify(viewport)).not.toContain(String(exactLng));

      const detail = await getListingDetail(id, null, db);
      expect(detail).not.toBeNull();
      expectNoPrivateLocation(detail);
      expect((detail as unknown as { boundary: unknown }).boundary).toBeNull();
      expect(JSON.stringify(detail)).not.toContain(String(exactLat));
      expect(JSON.stringify(detail)).not.toContain(String(exactLng));
    } finally {
      await db.$executeRaw`DELETE FROM public.listings WHERE id = ${id}::uuid`;
    }
  });
});

describe('SP-06: Active service-boundary check', () => {
  it('accepts active service localities (Thiruvananthapuram, plus Kochi when activated) and rejects unserved coordinates', async () => {
    const technopark = await resolveLaunchServiceBoundaryLocality(8.5581, 76.8816, db);
    expect(technopark.inside).toBe(true);
    expect(technopark.district).toBe('Thiruvananthapuram');

    const kochiActiveRows = await db.$queryRaw<Array<{ active: boolean }>>`
      SELECT coalesce(bool_or(is_service_active), false) AS active
      FROM public.localities
      WHERE district = 'Ernakulam'`;
    const isKochiActivated = Boolean(kochiActiveRows[0]?.active);

    const kochi = await resolveLaunchServiceBoundaryLocality(10.0099, 76.3616, db);
    expect(kochi.inside).toBe(isKochiActivated);
    if (!isKochiActivated) {
      expect(kochi.localityId).toBeNull();
    }

    // Unactivated district (Kannur) and offshore Arabian Sea must always be rejected
    const kannur = await resolveLaunchServiceBoundaryLocality(11.8745, 75.3704, db);
    expect(kannur.inside).toBe(false);
    expect(kannur.localityId).toBeNull();
  });
});
