import { execFile } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import type { Redis as RedisClient, RedisOptions } from 'ioredis';
import type { Pool as PgPool, PoolConfig } from 'pg';

const execFileAsync = promisify(execFile);

const REQUIRED_PG_EXTENSIONS = [
  'postgis',
  'vector',
  'pg_trgm',
  'unaccent',
  'citext',
  'pgcrypto',
] as const;

export type RequiredPgExtension = (typeof REQUIRED_PG_EXTENSIONS)[number];

export type TestInfraSource =
  | 'env'
  | 'local-test-stack'
  | 'local-dev-stack'
  | 'docker-compose';

export interface EndpointHostPort {
  readonly host: string;
  readonly port: number;
}

export interface BootTestComposeOptions {
  readonly repoRoot?: string;
  readonly composeRelativePath?: string;
  readonly timeoutMs?: number;
}

export interface AcquireTestInfraOptions {
  /** Explicit PostgreSQL connection URL override. */
  readonly databaseUrl?: string;
  /** Explicit direct PostgreSQL URL override (defaults to `databaseUrl`). */
  readonly directUrl?: string;
  /** Explicit Redis connection URL override. */
  readonly redisUrl?: string;
  /** Optional logical Redis DB index (`0..15`) appended to the Redis URL for worker isolation. */
  readonly redisDbIndex?: number;
  /** TCP socket reachability probe timeout per candidate endpoint in ms (default: `200`). */
  readonly probeTimeoutMs?: number;
  /** Maximum clients in the acquired `pg.Pool` (default: `10`). */
  readonly pgPoolMax?: number;
  /**
   * Boot `infra/docker/docker-compose.test.yml` when no candidate Postgres/Redis is reachable.
   * Defaults to `process.env.SELLOX_BOOT_TEST_COMPOSE === 'true'`.
   */
  readonly bootComposeIfUnreachable?: boolean;
  /** Tear down `docker-compose.test.yml` during `release()` if booted by this call (default: `false`). */
  readonly stopComposeOnRelease?: boolean;
  /**
   * Execute a fast `SELECT 1` + `PING` check after instantiating clients (default: `true`).
   * Set `false` for dry-run URL resolution in unit tests.
   */
  readonly verifyConnections?: boolean;
  /** Assert all 6 canonical Sell-Ox PostgreSQL extensions are installed (default: `false`). */
  readonly verifyPgExtensions?: boolean;
  /** Override monorepo root directory used to locate `infra/docker/docker-compose.test.yml`. */
  readonly repoRoot?: string;
}

export interface AcquiredTestInfra {
  readonly source: TestInfraSource;
  readonly bootedCompose: boolean;
  readonly acquireDurationMs: number;
  readonly databaseUrl: string;
  readonly directUrl: string;
  readonly redisUrl: string;
  readonly s3Endpoint: string;
  readonly s3Bucket: string;
  readonly pgPool: PgPool;
  readonly redis: RedisClient;
  /** Creates an additional isolated `ioredis` connection (useful for BullMQ / pub-sub subscribers). */
  createRedisClient(dbIndex?: number, overrides?: RedisOptions): RedisClient;
  /** Mutates `process.env` with acquired test URLs and returns a snapshot restore callback. */
  applyEnv(): () => void;
  /** Closes `pgPool` and all Redis clients created through this harness. */
  release(): Promise<void>;
}

export class TestInfraUnavailableError extends Error {
  public readonly probedPostgresUrls: readonly string[];
  public readonly probedRedisUrls: readonly string[];

  public constructor(
    message: string,
    probedPostgresUrls: readonly string[],
    probedRedisUrls: readonly string[],
  ) {
    super(message);
    this.name = 'TestInfraUnavailableError';
    this.probedPostgresUrls = probedPostgresUrls;
    this.probedRedisUrls = probedRedisUrls;
  }
}

type PgPoolConstructor = new (config?: PoolConfig) => PgPool;
type RedisConstructor = new (url: string, options?: RedisOptions) => RedisClient;

async function loadPgPoolConstructor(): Promise<PgPoolConstructor> {
  const pgModule = await import('pg');
  if ('Pool' in pgModule && typeof pgModule.Pool === 'function') {
    return pgModule.Pool as unknown as PgPoolConstructor;
  }
  const fallback = (
    pgModule as unknown as { default?: { Pool?: PgPoolConstructor } }
  ).default?.Pool;
  if (typeof fallback === 'function') {
    return fallback;
  }
  throw new Error('Unable to resolve pg.Pool constructor from "pg" module.');
}

async function loadRedisConstructor(): Promise<RedisConstructor> {
  const ioredisModule = await import('ioredis');
  if ('Redis' in ioredisModule && typeof ioredisModule.Redis === 'function') {
    return ioredisModule.Redis as unknown as RedisConstructor;
  }
  const fallback = (
    ioredisModule as unknown as { default?: RedisConstructor }
  ).default;
  if (typeof fallback === 'function') {
    return fallback;
  }
  throw new Error('Unable to resolve Redis constructor from "ioredis" module.');
}

export function resolveMonorepoRoot(): string {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  // packages/test-helpers/src (or dist) -> repo root is 3 levels up
  return path.resolve(currentDir, '..', '..', '..');
}

/**
 * Extracts `{ host, port }` from a `postgresql://` or `redis://` connection URL.
 */
export function parseEndpointHostPort(
  connectionUrl: string,
  defaultPort: number,
): EndpointHostPort {
  const parsed = new URL(connectionUrl);
  const host = parsed.hostname || '127.0.0.1';
  const port = parsed.port ? Number.parseInt(parsed.port, 10) : defaultPort;
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid port in connection URL: ${connectionUrl}`);
  }
  return { host, port };
}

/**
 * Appends or replaces the logical Redis database index (`0..15`) on a `redis://` URL.
 */
export function withRedisDbIndex(redisUrl: string, dbIndex?: number): string {
  if (dbIndex === undefined) {
    return redisUrl;
  }
  if (!Number.isInteger(dbIndex) || dbIndex < 0 || dbIndex > 15) {
    throw new RangeError(
      `Redis logical dbIndex must be an integer between 0 and 15 (received ${String(dbIndex)})`,
    );
  }
  const parsed = new URL(redisUrl);
  parsed.pathname = `/${String(dbIndex)}`;
  return parsed.toString();
}

/**
 * Fast non-blocking TCP socket reachability check (completes in `< 5 ms` on localhost).
 */
export function probeTcpEndpoint(
  host: string,
  port: number,
  timeoutMs = 200,
): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (reachable: boolean): void => {
      if (settled) {
        return;
      }
      settled = true;
      socket.removeAllListeners();
      socket.destroy();
      resolve(reachable);
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });
}

/**
 * Starts the ephemeral tmpfs-backed test stack via `docker compose -f infra/docker/docker-compose.test.yml up -d --wait`.
 */
export async function bootTestDockerCompose(
  options: BootTestComposeOptions = {},
): Promise<void> {
  const repoRoot = options.repoRoot ?? resolveMonorepoRoot();
  const composeFile = path.resolve(
    repoRoot,
    options.composeRelativePath ?? 'infra/docker/docker-compose.test.yml',
  );
  await execFileAsync(
    'docker',
    ['compose', '-f', composeFile, 'up', '-d', '--wait'],
    {
      cwd: repoRoot,
      timeout: options.timeoutMs ?? 120_000,
      env: process.env,
    },
  );
}

/**
 * Tears down the ephemeral `docker-compose.test.yml` stack.
 */
export async function stopTestDockerCompose(
  options: BootTestComposeOptions = {},
): Promise<void> {
  const repoRoot = options.repoRoot ?? resolveMonorepoRoot();
  const composeFile = path.resolve(
    repoRoot,
    options.composeRelativePath ?? 'infra/docker/docker-compose.test.yml',
  );
  await execFileAsync(
    'docker',
    ['compose', '-f', composeFile, 'down', '-v', '--remove-orphans'],
    {
      cwd: repoRoot,
      timeout: options.timeoutMs ?? 60_000,
      env: process.env,
    },
  );
}

/**
 * Verifies all 6 canonical Sell-Ox PostgreSQL extensions (`postgis`, `vector`, `pg_trgm`, `unaccent`, `citext`, `pgcrypto`) are active.
 */
export async function verifyRequiredPgExtensions(pool: PgPool): Promise<void> {
  const result = await pool.query<{ extname: string }>(
    `SELECT extname FROM pg_extension WHERE extname = ANY($1::text[])`,
    [Array.from(REQUIRED_PG_EXTENSIONS)],
  );
  const installed = new Set(
    result.rows.map((r: { extname: string }) => r.extname),
  );
  const missing = REQUIRED_PG_EXTENSIONS.filter((ext) => !installed.has(ext));
  if (missing.length > 0) {
    throw new Error(
      `Test PostgreSQL database is missing required Sell-Ox extensions: ${missing.join(', ')}`,
    );
  }
}

interface CandidateEndpoint {
  readonly url: string;
  readonly source: TestInfraSource;
}

function buildPostgresCandidates(
  options: AcquireTestInfraOptions,
): CandidateEndpoint[] {
  const candidates: CandidateEndpoint[] = [];
  const explicitUrl =
    options.databaseUrl ??
    process.env['TEST_DATABASE_URL'] ??
    process.env['DATABASE_URL'];
  if (explicitUrl && explicitUrl.trim().length > 0) {
    candidates.push({ url: explicitUrl.trim(), source: 'env' });
  }

  const testPgPort = process.env['SELLOX_TEST_PG_PORT'] ?? '5437';
  const testPgUser = process.env['POSTGRES_USER'] ?? 'sellox';
  const testPgPass = process.env['POSTGRES_PASSWORD'] ?? 'sellox_test_password';
  const testPgDb = process.env['POSTGRES_DB'] ?? 'sellox_test';
  candidates.push({
    url: `postgresql://${encodeURIComponent(testPgUser)}:${encodeURIComponent(testPgPass)}@127.0.0.1:${testPgPort}/${testPgDb}`,
    source: 'local-test-stack',
  });

  const devPgPort = process.env['SELLOX_PG_PORT'] ?? '5436';
  const devPgPass = process.env['POSTGRES_DEV_PASSWORD'] ?? 'sellox_dev_password';
  const devPgDb = process.env['POSTGRES_DEV_DB'] ?? 'sellox';
  candidates.push({
    url: `postgresql://${encodeURIComponent(testPgUser)}:${encodeURIComponent(devPgPass)}@127.0.0.1:${devPgPort}/${devPgDb}`,
    source: 'local-dev-stack',
  });

  return candidates;
}

function buildRedisCandidates(
  options: AcquireTestInfraOptions,
): CandidateEndpoint[] {
  const candidates: CandidateEndpoint[] = [];
  const explicitUrl =
    options.redisUrl ??
    process.env['TEST_REDIS_URL'] ??
    process.env['REDIS_URL'];
  if (explicitUrl && explicitUrl.trim().length > 0) {
    candidates.push({ url: explicitUrl.trim(), source: 'env' });
  }

  const testRedisPort = process.env['SELLOX_TEST_REDIS_PORT'] ?? '6383';
  candidates.push({
    url: `redis://127.0.0.1:${testRedisPort}`,
    source: 'local-test-stack',
  });

  const devRedisPort = process.env['SELLOX_REDIS_PORT'] ?? '6382';
  candidates.push({
    url: `redis://127.0.0.1:${devRedisPort}`,
    source: 'local-dev-stack',
  });

  return candidates;
}

async function selectFirstReachable(
  candidates: readonly CandidateEndpoint[],
  defaultPort: number,
  timeoutMs: number,
): Promise<CandidateEndpoint | null> {
  for (const candidate of candidates) {
    const { host, port } = parseEndpointHostPort(candidate.url, defaultPort);
    const ok = await probeTcpEndpoint(host, port, timeoutMs);
    if (ok) {
      return candidate;
    }
  }
  return null;
}

/**
 * Workstation-friendly test infrastructure manager.
 *
 * - **Fast path (`< 50 ms`):** Connects directly when `TEST_DATABASE_URL` / `DATABASE_URL` or local
 *   `sellox-test-postgres:5437` / `sellox-dev-postgres:5436` + Redis `6383` / `6382` are already listening,
 *   avoiding heavy nested Docker-in-Docker container spawns on 15GB RAM hosts.
 * - **Compose auto-boot path:** Boots `infra/docker/docker-compose.test.yml` when unreachable and
 *   `SELLOX_BOOT_TEST_COMPOSE === 'true'` (or `options.bootComposeIfUnreachable === true`).
 */
export async function acquireTestInfra(
  options: AcquireTestInfraOptions = {},
): Promise<AcquiredTestInfra> {
  const startedAt = performance.now();
  const probeTimeoutMs = options.probeTimeoutMs ?? 200;
  const pgCandidates = buildPostgresCandidates(options);
  const redisCandidates = buildRedisCandidates(options);

  let [selectedPg, selectedRedis] = await Promise.all([
    selectFirstReachable(pgCandidates, 5432, probeTimeoutMs),
    selectFirstReachable(redisCandidates, 6379, probeTimeoutMs),
  ]);

  let bootedCompose = false;
  const shouldBootCompose =
    options.bootComposeIfUnreachable ??
    process.env['SELLOX_BOOT_TEST_COMPOSE'] === 'true';

  if ((!selectedPg || !selectedRedis) && shouldBootCompose) {
    await bootTestDockerCompose({ repoRoot: options.repoRoot });
    bootedCompose = true;

    const testPgPort = process.env['SELLOX_TEST_PG_PORT'] ?? '5437';
    const testRedisPort = process.env['SELLOX_TEST_REDIS_PORT'] ?? '6383';
    selectedPg = {
      url: `postgresql://sellox:sellox_test_password@127.0.0.1:${testPgPort}/sellox_test`,
      source: 'docker-compose',
    };
    selectedRedis = {
      url: `redis://127.0.0.1:${testRedisPort}`,
      source: 'docker-compose',
    };
  }

  if (!selectedPg || !selectedRedis) {
    const pgList = pgCandidates.map((c) => c.url);
    const redisList = redisCandidates.map((c) => c.url);
    throw new TestInfraUnavailableError(
      [
        'Sell-Ox test infrastructure (PostgreSQL 16 + Redis 7) is not reachable.',
        `  Probed Postgres: ${pgList.join(', ')}`,
        `  Probed Redis:    ${redisList.join(', ')}`,
        'Start the test stack with `docker compose -f infra/docker/docker-compose.test.yml up -d --wait` or set `SELLOX_BOOT_TEST_COMPOSE=true`.',
      ].join('\n'),
      pgList,
      redisList,
    );
  }

  const databaseUrl = selectedPg.url;
  const directUrl =
    options.directUrl ?? process.env['DIRECT_URL'] ?? databaseUrl;
  const redisUrl = withRedisDbIndex(selectedRedis.url, options.redisDbIndex);

  const isTestStack =
    selectedPg.source === 'local-test-stack' ||
    selectedPg.source === 'docker-compose';
  const defaultMinioPort = isTestStack
    ? (process.env['SELLOX_TEST_MINIO_PORT'] ?? '9022')
    : (process.env['SELLOX_MINIO_PORT'] ?? '9020');
  const s3Endpoint =
    process.env['TEST_S3_ENDPOINT'] ??
    process.env['S3_ENDPOINT'] ??
    `http://127.0.0.1:${defaultMinioPort}`;
  const s3Bucket =
    process.env['TEST_S3_BUCKET'] ??
    process.env['S3_BUCKET'] ??
    'sellox-media-test';

  const [PgPoolCtor, RedisCtor] = await Promise.all([
    loadPgPoolConstructor(),
    loadRedisConstructor(),
  ]);

  const pgPool = new PgPoolCtor({
    connectionString: databaseUrl,
    max: options.pgPoolMax ?? 10,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  });

  const managedRedisClients: RedisClient[] = [];
  const createRedisClient = (
    dbIndex?: number,
    overrides: RedisOptions = {},
  ): RedisClient => {
    const targetUrl =
      dbIndex !== undefined ? withRedisDbIndex(selectedRedis.url, dbIndex) : redisUrl;
    const client = new RedisCtor(targetUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      lazyConnect: options.verifyConnections === false,
      ...overrides,
    });
    managedRedisClients.push(client);
    return client;
  };

  const redis = createRedisClient();

  try {
    if (options.verifyConnections !== false) {
      await Promise.all([pgPool.query('SELECT 1'), redis.ping()]);
      if (options.verifyPgExtensions) {
        await verifyRequiredPgExtensions(pgPool);
      }
    }
  } catch (err) {
    await Promise.allSettled([
      pgPool.end(),
      ...managedRedisClients.map((client) => client.quit()),
    ]);
    throw err;
  }

  const acquireDurationMs = Math.round((performance.now() - startedAt) * 100) / 100;

  return {
    source: bootedCompose ? 'docker-compose' : selectedPg.source,
    bootedCompose,
    acquireDurationMs,
    databaseUrl,
    directUrl,
    redisUrl,
    s3Endpoint,
    s3Bucket,
    pgPool,
    redis,
    createRedisClient,
    applyEnv(): () => void {
      const keys = [
        'NODE_ENV',
        'DATABASE_URL',
        'DIRECT_URL',
        'REDIS_URL',
        'S3_ENDPOINT',
        'S3_BUCKET',
      ] as const;
      const previous = new Map<string, string | undefined>();
      for (const key of keys) {
        previous.set(key, process.env[key]);
      }
      process.env['NODE_ENV'] = 'test';
      process.env['DATABASE_URL'] = databaseUrl;
      process.env['DIRECT_URL'] = directUrl;
      process.env['REDIS_URL'] = redisUrl;
      process.env['S3_ENDPOINT'] = s3Endpoint;
      process.env['S3_BUCKET'] = s3Bucket;

      return () => {
        for (const [key, val] of previous.entries()) {
          if (val === undefined) {
            delete process.env[key];
          } else {
            process.env[key] = val;
          }
        }
      };
    },
    async release(): Promise<void> {
      await Promise.allSettled([
        pgPool.end(),
        ...managedRedisClients.map(async (client) => {
          try {
            await client.quit();
          } catch {
            client.disconnect();
          }
        }),
      ]);
      if (bootedCompose && options.stopComposeOnRelease) {
        await stopTestDockerCompose({ repoRoot: options.repoRoot });
      }
    },
  };
}
