import { afterAll, describe, expect, it } from 'vitest';
import { Prisma, PrismaClient } from '@prisma/client';
import { buildAttributeFilterSql, type AttrFilterClause } from '../src/queries/types.js';

const DB_URL =
  process.env.SELLOX_TEST_DATABASE_URL ??
  'postgresql://sellox:sellox_dev_password@127.0.0.1:5436/sellox';
const db = new PrismaClient({ datasourceUrl: DB_URL });

afterAll(async () => {
  await db.$disconnect();
});

/** Inline rows, so the predicate runs in Postgres without reading or writing any table. */
const ROWS: Readonly<Record<string, Record<string, unknown>>> = {
  hyundai: { brand: 'Hyundai', model: 'Creta', year: 2021 },
  hyundaiPadded: { brand: '  HYUNDAI ', model: 'i20', year: 2023 },
  maruti: { brand: 'Maruti Suzuki', model: '800', year: 1999 },
  numericModel: { brand: 'Other', model: 800, year: 2005 },
  amenities: { amenities: ['Parking', 'Lift'], owner_verified: true },
  empty: {},
};

async function matches(...filters: AttrFilterClause[]): Promise<string[]> {
  const rows = await db.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT l.id
    FROM (
      SELECT key AS id, value AS attributes
      FROM jsonb_each(${JSON.stringify(ROWS)}::jsonb)
    ) AS l
    WHERE TRUE ${buildAttributeFilterSql(filters)}
  `);
  return rows.map((r) => r.id).sort();
}

describe('buildAttributeFilterSql text matching', () => {
  it.each(['hyundai', 'Hyundai', 'HYUNDAI', ' hyundai '])(
    "exact '%s' ignores case and surrounding spaces",
    async (value) => {
      expect(await matches({ key: 'brand', kind: 'exact', value })).toEqual([
        'hyundai',
        'hyundaiPadded',
      ]);
    },
  );

  it('does not turn exact into a partial or wildcard match', async () => {
    expect(await matches({ key: 'brand', kind: 'exact', value: 'maruti' })).toEqual([]);
    expect(await matches({ key: 'brand', kind: 'exact', value: 'hyunda%' })).toEqual([]);
  });

  it('matches a typed numeric model stored as text or number', async () => {
    expect(await matches({ key: 'model', kind: 'exact', value: '800' })).toEqual([
      'maruti',
      'numericModel',
    ]);
  });

  it('enum_in ignores case for scalar and array attributes', async () => {
    expect(
      await matches({ key: 'brand', kind: 'enum_in', values: ['hyundai', ' MARUTI SUZUKI '] }),
    ).toEqual(['hyundai', 'hyundaiPadded', 'maruti']);
    expect(
      await matches({ key: 'amenities', kind: 'enum_in', values: ['lift', 'pool'] }),
    ).toEqual(['amenities']);
  });

  it('ignores blank enum_in values', () => {
    expect(buildAttributeFilterSql([{ key: 'brand', kind: 'enum_in', values: ['', '  '] }])).toBe(
      Prisma.empty,
    );
  });

  it('keeps numeric, boolean and range filters working', async () => {
    expect(await matches({ key: 'year', kind: 'exact', value: 2021 })).toEqual(['hyundai']);
    expect(await matches({ key: 'owner_verified', kind: 'bool', value: true })).toEqual([
      'amenities',
    ]);
    expect(await matches({ key: 'year', kind: 'range', min: 2000, max: 2021 })).toEqual([
      'hyundai',
      'numericModel',
    ]);
  });
});
