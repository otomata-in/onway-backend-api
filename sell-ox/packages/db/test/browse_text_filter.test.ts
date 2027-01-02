import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { browseListings, type BrowseListingRow, type BrowseSort } from '../src/index.js';

const DB_URL =
  process.env.SELLOX_TEST_DATABASE_URL ??
  'postgresql://sellox:sellox_dev_password@127.0.0.1:5436/sellox';
const db = new PrismaClient({ datasourceUrl: DB_URL });

const KAZHAKKOOTTAM = { lat: 8.5686, lng: 76.8731 };
const SORTS: readonly BrowseSort[] = ['newest', 'nearest', 'price_asc', 'price_desc', 'best_value'];

/** Reads every page, so a cursor that dropped the search text would show up as extra rows. */
async function allPages(queryText: string, sort: BrowseSort): Promise<BrowseListingRow[]> {
  const items: BrowseListingRow[] = [];
  let cursor: string | undefined;
  do {
    const page = await browseListings({ queryText, sort, cursor, limit: 5, ...KAZHAKKOOTTAM }, db);
    items.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor && items.length < 500);
  return items;
}

beforeAll(() => db.$connect());
afterAll(() => db.$disconnect());

describe('browseListings with search text', () => {
  it.each(SORTS)("'iphone' sorted by %s returns only iPhone listings", async (sort) => {
    const items = await allPages('iphone', sort);
    expect(items.length).toBeGreaterThan(5);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    for (const item of items) {
      expect(item.title.toLowerCase()).toContain('iphone');
    }
  });

  it('returns the same listings under every sort, in price order for price sorts', async () => {
    const byNewest = await allPages('activa', 'newest');
    const ascending = await allPages('activa', 'price_asc');
    expect(ascending.map((i) => i.id).sort()).toEqual(byNewest.map((i) => i.id).sort());
    const prices = ascending.map((i) => i.priceInr);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(ascending.some((i) => i.title.includes('Aquaguard'))).toBe(false);
  });

  it('finds close spellings when nothing matches exactly', async () => {
    const items = await allPages('aktiva', 'price_asc');
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.title).toContain('Activa');
    }
  });

  it('finds a listing by public code', async () => {
    const [first] = (await browseListings({ limit: 1 }, db)).items;
    const found = await browseListings({ queryText: first!.publicCode, sort: 'price_asc' }, db);
    expect(found.items.map((i) => i.id)).toEqual([first!.id]);
  });

  it('returns nothing for unknown words and treats LIKE wildcards as plain text', async () => {
    expect((await browseListings({ queryText: 'xyzzyqq', sort: 'newest' }, db)).items).toEqual([]);
    expect((await browseListings({ queryText: '%', sort: 'newest', limit: 50 }, db)).items.length)
      .toBeLessThan(50);
  });

  it('ignores blank search text', async () => {
    const plain = await browseListings({ sort: 'newest', limit: 5 }, db);
    const blank = await browseListings({ queryText: '   ', sort: 'newest', limit: 5 }, db);
    expect(blank.items.map((i) => i.id)).toEqual(plain.items.map((i) => i.id));
  });
});
