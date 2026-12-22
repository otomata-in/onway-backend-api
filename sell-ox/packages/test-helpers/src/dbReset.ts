/**
 * Per-Test Database & Redis Reset Helpers (`12_TESTING_QA_STRATEGY.md §3.2`).
 *
 * Integration and concurrency suites always commit real PostgreSQL transactions
 * (never savepoint rollbacks) and truncate mutable tables between test cases
 * while preserving immutable reference tables.
 */

export const PRESERVED_REFERENCE_TABLES = [
  '_prisma_migrations',
  'modes',
  'categories',
  'localities',
  'safe_meet_spots',
] as const;

export const POSTGIS_SYSTEM_TABLES = [
  'spatial_ref_sys',
  'geography_columns',
  'geometry_columns',
  'raster_columns',
  'raster_overviews',
] as const;

export type PreservedReferenceTable =
  (typeof PRESERVED_REFERENCE_TABLES)[number];

/** Duck-typed `pg.Pool` / `pg.Client` query interface. */
export interface PgQueryExecutor {
  query<TRow = Record<string, unknown>>(
    queryText: string,
    values?: unknown[],
  ): Promise<{ rows: TRow[] }>;
}

/** Duck-typed PrismaClient raw SQL interface (avoids hard compile-time coupling to `@prisma/client`). */
export interface PrismaRawExecutor {
  $queryRawUnsafe<T = unknown>(query: string, ...values: unknown[]): Promise<T>;
  $executeRawUnsafe(query: string, ...values: unknown[]): Promise<number>;
}

export type SqlResetTarget = PgQueryExecutor | PrismaRawExecutor;

/** Duck-typed `ioredis` flush interface. */
export interface RedisFlushTarget {
  select?(dbIndex: number): Promise<unknown>;
  flushdb(): Promise<unknown>;
}

export interface TruncateMutableTablesOptions {
  /** PostgreSQL schema to inspect (default: `'public'`). */
  readonly schema?: string;
  /** Additional table names to preserve alongside `PRESERVED_REFERENCE_TABLES`. */
  readonly preserveTables?: readonly string[];
}

export interface TruncateMutableTablesResult {
  readonly truncatedTables: readonly string[];
  readonly preservedTables: readonly string[];
}

const SAFE_SQL_IDENTIFIER_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

function assertNotProduction(operationName: string): void {
  if (process.env['NODE_ENV'] === 'production') {
    throw new Error(
      `Refusing to execute ${operationName} when NODE_ENV === "production".`,
    );
  }
}

function assertSafeIdentifier(identifier: string, label: string): string {
  if (!SAFE_SQL_IDENTIFIER_RE.test(identifier)) {
    throw new Error(`Unsafe SQL ${label} identifier rejected: "${identifier}"`);
  }
  return `"${identifier}"`;
}

function isPgExecutor(target: SqlResetTarget): target is PgQueryExecutor {
  return typeof (target as PgQueryExecutor).query === 'function';
}

function isPrismaExecutor(target: SqlResetTarget): target is PrismaRawExecutor {
  return (
    typeof (target as PrismaRawExecutor).$queryRawUnsafe === 'function' &&
    typeof (target as PrismaRawExecutor).$executeRawUnsafe === 'function'
  );
}

async function listSchemaTables(
  target: SqlResetTarget,
  schema: string,
): Promise<string[]> {
  if (isPgExecutor(target)) {
    const res = await target.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = $1 ORDER BY tablename ASC`,
      [schema],
    );
    return res.rows.map((row) => row.tablename);
  }

  if (isPrismaExecutor(target)) {
    const rows = await target.$queryRawUnsafe<Array<{ tablename: string }>>(
      `SELECT tablename FROM pg_tables WHERE schemaname = $1 ORDER BY tablename ASC`,
      schema,
    );
    return rows.map((row) => row.tablename);
  }

  throw new TypeError(
    'truncateMutableTables expects either a `pg` Pool/Client (`.query`) or a `PrismaClient` (`.$queryRawUnsafe` / `.$executeRawUnsafe`).',
  );
}

async function executeRawStatement(
  target: SqlResetTarget,
  sql: string,
): Promise<void> {
  if (isPgExecutor(target)) {
    await target.query(sql);
    return;
  }
  if (isPrismaExecutor(target)) {
    await target.$executeRawUnsafe(sql);
    return;
  }
  throw new TypeError('Unsupported SQL executor target.');
}

/**
 * Dynamically truncates all mutable tables in `public` via
 * `TRUNCATE TABLE ... RESTART IDENTITY CASCADE` while preserving
 * `_prisma_migrations`, PostGIS system tables (`spatial_ref_sys`), and
 * canonical Sell-Ox reference tables (`modes`, `categories`, `localities`, `safe_meet_spots`).
 */
export async function truncateMutableTables(
  pgOrPrisma: SqlResetTarget,
  options: TruncateMutableTablesOptions = {},
): Promise<TruncateMutableTablesResult> {
  assertNotProduction('truncateMutableTables');

  const schema = options.schema ?? 'public';
  const quotedSchema = assertSafeIdentifier(schema, 'schema');

  const preservedSet = new Set<string>([
    ...PRESERVED_REFERENCE_TABLES,
    ...POSTGIS_SYSTEM_TABLES,
    ...(options.preserveTables ?? []),
  ]);

  const allTables = await listSchemaTables(pgOrPrisma, schema);
  const truncatedTables: string[] = [];
  const preservedTables: string[] = [];

  for (const tableName of allTables) {
    if (preservedSet.has(tableName)) {
      preservedTables.push(tableName);
    } else {
      truncatedTables.push(tableName);
    }
  }

  if (truncatedTables.length > 0) {
    const qualifiedList = truncatedTables
      .map(
        (tableName) =>
          `${quotedSchema}.${assertSafeIdentifier(tableName, 'table')}`,
      )
      .join(', ');
    await executeRawStatement(
      pgOrPrisma,
      `TRUNCATE TABLE ${qualifiedList} RESTART IDENTITY CASCADE`,
    );
  }

  return {
    truncatedTables,
    preservedTables,
  };
}

/**
 * Flushes the logical Redis test database (`FLUSHDB`), optionally switching to `dbIndex` (`0..15`) first.
 */
export async function flushTestRedis(
  redis: RedisFlushTarget,
  dbIndex?: number,
): Promise<void> {
  assertNotProduction('flushTestRedis');

  if (dbIndex !== undefined) {
    if (!Number.isInteger(dbIndex) || dbIndex < 0 || dbIndex > 15) {
      throw new RangeError(
        `Redis logical dbIndex must be an integer between 0 and 15 (received ${String(dbIndex)})`,
      );
    }
    if (typeof redis.select !== 'function') {
      throw new TypeError(
        'Provided Redis client does not implement `.select(dbIndex)`.',
      );
    }
    await redis.select(dbIndex);
  }

  await redis.flushdb();
}
