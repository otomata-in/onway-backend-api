import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import {
  browseListings,
  findDuplicateMediaByPhash,
  getListingDetail,
  queryConversationsInbox,
  queryMapViewport,
  queryModerationQueue,
  searchLocalities,
} from '../src/index.js';

/**
 * Integration test against the local dev Postgres (migrations 0000-0002 + `db:seed` applied).
 * Asserts seed counts and that no query result ever exposes the private `location` column.
 */
const DB_URL = process.env.SELLOX_TEST_DATABASE_URL ?? 'postgresql://sellox:sellox_dev_password@127.0.0.1:5436/sellox';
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

function expectNoPrivateLocation(result: unknown): void {
  const keys = collectKeys(result);
  expect(keys.has('location')).toBe(false);
  expect(keys.has('exactLocation')).toBe(false);
  expect(keys.has('exact_location')).toBe(false);
  expect(keys.has('phoneE164')).toBe(false);
  expect(keys.has('email')).toBe(false);
}

async function count(table: string): Promise<number> {
  const rows = await db.$queryRawUnsafe<Array<{ n: bigint }>>(`SELECT count(*) AS n FROM ${table}`);
  return Number(rows[0]?.n ?? 0);
}

beforeAll(async () => {
  await db.$connect();
});
afterAll(async () => {
  await db.$disconnect();
});

describe('seed counts', () => {
  it('seeds >=320 listings, >=36 leaf categories, >=21 localities, >=16 users', async () => {
    expect(await count('listings')).toBeGreaterThanOrEqual(320);
    expect(await count('localities')).toBeGreaterThanOrEqual(21);
    expect(await count('users')).toBeGreaterThanOrEqual(16);
    const cats = await db.$queryRaw<Array<{ n: bigint }>>`
      SELECT count(DISTINCT category_key) AS n FROM listings`;
    expect(Number(cats[0]?.n)).toBeGreaterThanOrEqual(36);
    expect(await count('categories')).toBeGreaterThanOrEqual(36);
  });

  it('seeds ~75% en / ~25% ml listings', async () => {
    const rows = await db.$queryRaw<Array<{ language: string; n: bigint }>>`
      SELECT language::text AS language, count(*) AS n FROM listings GROUP BY 1`;
    const en = Number(rows.find((r) => r.language === 'en')?.n ?? 0);
    const ml = Number(rows.find((r) => r.language === 'ml')?.n ?? 0);
    const ratio = ml / (en + ml);
    expect(ratio).toBeGreaterThan(0.2);
    expect(ratio).toBeLessThan(0.3);
  });

  it('seeds >=42 valid CCW plot polygons (including Kazhakkoottam–Sreekaryam)', async () => {
    const rows = await db.$queryRaw<Array<{ n: bigint; valid: bigint; ccw: bigint; inside: bigint }>>`
      SELECT count(*) AS n,
             count(*) FILTER (WHERE ST_IsValid(boundary::geometry)) AS valid,
             count(*) FILTER (WHERE ST_Area(boundary::geometry) > 0
               AND ST_OrientedEnvelope(boundary::geometry) IS NOT NULL
               AND ST_IsPolygonCCW(boundary::geometry)) AS ccw,
             count(*) FILTER (WHERE ST_X(location::geometry) BETWEEN 76.86 AND 76.93
               AND ST_Y(location::geometry) BETWEEN 8.53 AND 8.58
               AND ST_Covers(boundary, location)) AS inside
      FROM listings WHERE boundary IS NOT NULL`;
    const r = rows[0];
    const total = Number(r?.n);
    expect(total).toBeGreaterThanOrEqual(42);
    expect(Number(r?.valid)).toBe(total);
    expect(Number(r?.ccw)).toBe(total);
    expect(Number(r?.inside)).toBeGreaterThanOrEqual(42);
  });

  it('seeds ~3 media per listing, 768-dim embeddings and cross-seller duplicate pHash pairs', async () => {
    const listings = await count('listings');
    const media = await count('listing_media');
    expect(media).toBeGreaterThanOrEqual(listings * 3 - 15);
    const dims = await db.$queryRaw<Array<{ n: bigint; d: number }>>`
      SELECT count(*) AS n, min(vector_dims(text_vec)) AS d FROM listing_embeddings`;
    expect(Number(dims[0]?.n)).toBeGreaterThanOrEqual(320);
    expect(dims[0]?.d).toBe(768);
    const dup = await db.$queryRaw<Array<{ n: bigint }>>`
      SELECT count(*) AS n FROM (
        SELECT m.phash FROM listing_media m JOIN listings l ON l.id = m.listing_id
        WHERE m.phash IS NOT NULL
        GROUP BY m.phash HAVING count(*) >= 2 AND count(DISTINCT l.seller_id) >= 2) d`;
    expect(Number(dup[0]?.n)).toBeGreaterThanOrEqual(2);
  });

  it('seeds >=24 conversations with messages, watches, saved searches and signals', async () => {
    expect(await count('conversations')).toBeGreaterThanOrEqual(24);
    expect(await count('messages')).toBeGreaterThanOrEqual(24 * 2);
    expect(await count('watches')).toBeGreaterThan(0);
    expect(await count('saved_searches')).toBeGreaterThan(0);
    expect(await count('listing_price_history')).toBeGreaterThan(0);
    expect(await count('reports')).toBeGreaterThan(0);
    expect(await count('risk_signals')).toBeGreaterThan(0);
  });

  it('keeps public_location 250-600 m from private location for APPROXIMATE listings', async () => {
    const rows = await db.$queryRaw<Array<{ bad: bigint }>>`
      SELECT count(*) AS bad FROM listings
      WHERE location_precision = 'APPROXIMATE'
        AND NOT (ST_Distance(location, public_location) BETWEEN 249 AND 601)`;
    expect(Number(rows[0]?.bad)).toBe(0);
  });
});

describe('queries never expose private location', () => {
  it('browseListings', async () => {
    const res = await browseListings({ lat: 8.5581, lng: 76.8816, radiusM: 10_000, limit: 20 }, db);
    expect(JSON.stringify(res, (_k, v: unknown) => (typeof v === 'bigint' ? v.toString() : v)).length).toBeGreaterThan(50);
    expectNoPrivateLocation(res);
  });

  it('queryMapViewport', async () => {
    const res = await queryMapViewport({ minLng: 76.84, minLat: 8.52, maxLng: 76.94, maxLat: 8.6, zoom: 15 }, db);
    expectNoPrivateLocation(res);
  });

  it('getListingDetail suppresses boundary when APPROXIMATE and never returns location', async () => {
    const approx = await db.$queryRaw<Array<{ id: string }>>`
      SELECT id::text AS id FROM listings WHERE boundary IS NOT NULL AND location_precision = 'APPROXIMATE' AND status = 'ACTIVE' LIMIT 1`;
    const exact = await db.$queryRaw<Array<{ id: string }>>`
      SELECT id::text AS id FROM listings WHERE boundary IS NOT NULL AND location_precision = 'EXACT' AND status = 'ACTIVE' LIMIT 1`;
    const a = await getListingDetail(approx[0]?.id ?? '', null, db);
    const e = await getListingDetail(exact[0]?.id ?? '', null, db);
    expect(a).not.toBeNull();
    expect(e).not.toBeNull();
    expectNoPrivateLocation(a);
    expectNoPrivateLocation(e);
    expect((a as unknown as { boundary: unknown }).boundary).toBeNull();
    expect((e as unknown as { boundary: unknown }).boundary).not.toBeNull();
  });

  it('queryConversationsInbox', async () => {
    const buyer = await db.$queryRaw<Array<{ id: string }>>`SELECT buyer_id::text AS id FROM conversations LIMIT 1`;
    const res = await queryConversationsInbox({ userId: buyer[0]?.id ?? '' }, db);
    expectNoPrivateLocation(res);
    expect(JSON.stringify(res)).not.toBe('{}');
  });

  it('searchLocalities finds Kazhakkoottam', async () => {
    const res = await searchLocalities({ q: 'kazhak' }, db);
    expect(res.length).toBeGreaterThan(0);
    expectNoPrivateLocation(res);
  });

  it('moderation queue and duplicate pHash lookup expose no private location', async () => {
    const queue = await queryModerationQueue({}, db);
    expectNoPrivateLocation(queue);
    const m = await db.$queryRaw<Array<{ id: string; seller_id: string; phash: bigint }>>`
      SELECT l.id::text AS id, l.seller_id::text AS seller_id, m.phash
      FROM listing_media m JOIN listings l ON l.id = m.listing_id
      WHERE m.phash IN (
        SELECT m2.phash FROM listing_media m2 JOIN listings l2 ON l2.id = m2.listing_id
        WHERE m2.phash IS NOT NULL
        GROUP BY m2.phash HAVING count(*) >= 2 AND count(DISTINCT l2.seller_id) >= 2
      ) LIMIT 1`;
    const row = m[0];
    expect(row).toBeDefined();
    const dups = await findDuplicateMediaByPhash(
      { sourceListingId: row?.id ?? '', sellerId: row?.seller_id ?? '', phash: row?.phash ?? 0n, maxHammingDistance: 0 },
      db,
    );
    expect(dups.length).toBeGreaterThanOrEqual(1);
    expectNoPrivateLocation(dups);
  });
});
