import dns from 'node:dns';
import { PrismaClient, type Prisma } from '@prisma/client';
import { createLogger, LOG_LEVEL_VALUES, type Logger, type LogLevel } from '@sellox/config';

// Avoid transient IPv6 resolution timeouts in Linux containers connecting to Neon (03 §7.2)
if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

export const DEFAULT_SLOW_QUERY_MS = 200 as const;

export interface CreatePrismaClientOptions {
  readonly logger?: Logger | undefined;
  readonly slowQueryThresholdMs?: number | undefined;
  readonly datasourceUrl?: string | undefined;
}

function resolveLogLevel(rawLevel: string | undefined): LogLevel {
  if (rawLevel && (LOG_LEVEL_VALUES as readonly string[]).includes(rawLevel)) {
    return rawLevel as LogLevel;
  }
  return 'info';
}

function resolveSlowQueryThresholdMs(overrideMs?: number): number {
  if (typeof overrideMs === 'number' && Number.isFinite(overrideMs) && overrideMs >= 0) {
    return overrideMs;
  }
  const parsed = Number(process.env.DB_SLOW_QUERY_MS ?? DEFAULT_SLOW_QUERY_MS);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_SLOW_QUERY_MS;
}

/**
 * Normalizes a SQL statement shape for slow-query diagnostics while stripping
 * any inline single-quoted literals and truncating length.
 *
 * Security invariant (AGENTS.md §4, 03 §7.2):
 * Query parameter bindings (`event.params`) are NEVER accessed or logged so
 * OTP hashes, phone numbers, emails, tokens, and private coordinates cannot leak.
 */
export function sanitizeQueryShapeForLog(query: string, maxLength = 400): string {
  const scrubbedLiterals = query
    .replace(/'(?:''|[^'])*'/g, "'?'")
    .replace(/\s+/g, ' ')
    .trim();
  return scrubbedLiterals.length > maxLength
    ? `${scrubbedLiterals.slice(0, maxLength)}...`
    : scrubbedLiterals;
}

type PrismaClientWithEvents = PrismaClient<
  Prisma.PrismaClientOptions,
  'query' | 'warn' | 'error'
>;

export function createPrismaClient(options: CreatePrismaClientOptions = {}): PrismaClient {
  const log =
    options.logger ??
    createLogger({
      service: '@sellox/db',
      env: process.env.NODE_ENV ?? 'development',
      level: resolveLogLevel(process.env.LOG_LEVEL),
    });
  const slowThresholdMs = resolveSlowQueryThresholdMs(options.slowQueryThresholdMs);

  const clientOptions: Prisma.PrismaClientOptions = {
    log: [
      { emit: 'event', level: 'query' },
      { emit: 'event', level: 'warn' },
      { emit: 'event', level: 'error' },
    ],
    ...(options.datasourceUrl !== undefined ? { datasourceUrl: options.datasourceUrl } : {}),
  };

  const client = new PrismaClient(clientOptions) as PrismaClientWithEvents;

  client.$on('query', (event) => {
    if (event.duration >= slowThresholdMs) {
      // Log query shape + duration ONLY; NEVER log event.params (contains OTP/PII/tokens/coords)
      log.warn(
        {
          durationMs: event.duration,
          target: event.target,
          slowThresholdMs,
          query: sanitizeQueryShapeForLog(event.query),
        },
        'slow_sql_query',
      );
    }
  });

  client.$on('warn', (event) => {
    log.warn({ target: event.target }, event.message);
  });

  client.$on('error', (event) => {
    log.error({ target: event.target }, event.message);
  });

  return client as unknown as PrismaClient;
}

interface GlobalPrismaHolder {
  __selloxPrisma?: PrismaClient | undefined;
}

const globalForPrisma = globalThis as unknown as GlobalPrismaHolder;
let modulePrismaSingleton: PrismaClient | undefined;

/**
 * Returns the process-wide singleton `PrismaClient`, initializing it lazily on first access.
 * Lazy initialization allows importing pure `@sellox/db` utilities in unit tests without
 * requiring an active `DATABASE_URL` at module-import time.
 */
export function getPrismaClient(options?: CreatePrismaClientOptions): PrismaClient {
  const existing = globalForPrisma.__selloxPrisma ?? modulePrismaSingleton;
  if (existing) {
    return existing;
  }

  const created = createPrismaClient(options);
  modulePrismaSingleton = created;
  if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.__selloxPrisma = created;
  }
  return created;
}

/**
 * Transparent lazy proxy to the singleton `PrismaClient`.
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, _receiver) {
    const client = getPrismaClient();
    const value = Reflect.get(client as unknown as object, prop, client);
    return typeof value === 'function' ? value.bind(client) : value;
  },
  has(_target, prop) {
    const client = getPrismaClient();
    return prop in (client as unknown as object);
  },
});

/**
 * Gracefully disconnects the active singleton `PrismaClient` if one was instantiated.
 */
export async function disconnectDb(): Promise<void> {
  const active = globalForPrisma.__selloxPrisma ?? modulePrismaSingleton;
  globalForPrisma.__selloxPrisma = undefined;
  modulePrismaSingleton = undefined;
  if (active) {
    await active.$disconnect();
  }
}
