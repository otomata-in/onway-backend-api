import crypto from 'node:crypto';
import {
  type ErrorCode,
  type McpScope,
  McpScopeSchema,
  type QuotaTier,
  QuotaTierSchema,
  type UserStatus,
} from '@sellox/contracts/core';
import { z } from 'zod';
import { type McpRedisLike, hashClientIp } from '../ratelimit/quotaLua.js';

/** Redis PAT lookup cache TTL (`auth:pat:{sha256}`, `60s` per `02 §6.3`, `05 §3.1`). */
export const PAT_AUTH_CACHE_TTL_SEC = 60 as const;
export const PAT_AUTH_KEY_PREFIX = 'auth:pat:' as const;

/** Tier 0 Anonymous scopes (`05 §3.1`). */
export const TIER0_ANONYMOUS_SCOPES: readonly McpScope[] = Object.freeze([
  'listings:read',
  'market:read',
]);

/**
 * Canonical PAT wire format (`05 §3.1`):
 * `sx_pat_<prefix>_<secret>` (e.g. `sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd`).
 */
const PAT_TOKEN_REGEX = /^sx_pat_([A-Za-z0-9]{3,16})_([A-Za-z0-9_-]{16,128})$/;

const PRISMA_SCOPE_KEY_TO_CANONICAL: Readonly<Record<string, McpScope>> = Object.freeze({
  LISTINGS_READ: 'listings:read',
  MARKET_READ: 'market:read',
  ACCOUNT_READ: 'account:read',
  LISTINGS_WRITE: 'listings:write',
  ALERTS_WRITE: 'alerts:write',
  OFFERS_WRITE: 'offers:write',
  CHATS_READ: 'chats:read',
  CHATS_WRITE: 'chats:write',
});

export class McpHttpError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly headers: Readonly<Record<string, string>>;

  constructor(
    code: ErrorCode,
    statusCode: number,
    message: string,
    headers: Readonly<Record<string, string>> = {},
  ) {
    super(message);
    this.name = 'McpHttpError';
    this.code = code;
    this.statusCode = statusCode;
    this.headers = headers;
  }
}

export interface AnonymousMcpPrincipal {
  readonly kind: 'ANONYMOUS';
  readonly principalHash: string;
  readonly ipHash: string;
  readonly scopes: readonly McpScope[];
  readonly quotaTier: 'ANON';
  readonly userId: null;
  readonly tokenId: null;
  readonly clientId: null;
  readonly clientName: 'anonymous';
}

export interface PatMcpPrincipal {
  readonly kind: 'PAT';
  readonly principalHash: string;
  readonly ipHash: string;
  readonly userId: string;
  readonly tokenId: string;
  readonly tokenPrefix: string;
  readonly clientId: string | null;
  readonly clientName: string;
  readonly scopes: readonly McpScope[];
  readonly quotaTier: QuotaTier;
}

export type McpPrincipal = AnonymousMcpPrincipal | PatMcpPrincipal;

export interface PatTokenDbRecord {
  readonly id: string;
  readonly userId: string;
  readonly clientId: string | null;
  readonly kind: 'PAT' | 'OAUTH_ACCESS' | string;
  readonly name: string;
  readonly tokenPrefix: string;
  readonly tokenHash: string;
  readonly scopes: readonly string[];
  readonly quotaTier: QuotaTier | string;
  readonly expiresAt: Date | null;
  readonly revokedAt: Date | null;
  readonly user: {
    readonly id: string;
    readonly status: UserStatus | string;
    readonly quotaTier: QuotaTier | string;
    readonly deletedAt: Date | null;
  };
}

export interface PatTokenRepository {
  findByTokenHash(tokenHash: string): Promise<PatTokenDbRecord | null>;
}

export interface PrismaApiTokenDelegateLike {
  apiToken: {
    findUnique(args: {
      where: { tokenHash: string };
      include: {
        user: {
          select: {
            id: true;
            status: true;
            quotaTier: true;
            deletedAt: true;
          };
        };
      };
    }): Promise<PatTokenDbRecord | null>;
  };
}

/**
 * Wraps `@sellox/db` PrismaClient to look up hashed `ApiToken` rows (`api_tokens`).
 */
export function createPrismaPatTokenRepository(
  db: PrismaApiTokenDelegateLike,
): PatTokenRepository {
  return {
    async findByTokenHash(tokenHash: string): Promise<PatTokenDbRecord | null> {
      return db.apiToken.findUnique({
        where: { tokenHash },
        include: {
          user: {
            select: {
              id: true,
              status: true,
              quotaTier: true,
              deletedAt: true,
            },
          },
        },
      });
    },
  };
}

export class InMemoryPatTokenRepository implements PatTokenRepository {
  private readonly recordsByHash = new Map<string, PatTokenDbRecord>();
  public lookupCount = 0;

  public upsertRecord(record: PatTokenDbRecord): void {
    this.recordsByHash.set(record.tokenHash, record);
  }

  public revokeByTokenHash(tokenHash: string, revokedAt: Date = new Date()): void {
    const existing = this.recordsByHash.get(tokenHash);
    if (existing) {
      this.recordsByHash.set(tokenHash, {
        ...existing,
        revokedAt,
      });
    }
  }

  public clear(): void {
    this.recordsByHash.clear();
    this.lookupCount = 0;
  }

  public async findByTokenHash(tokenHash: string): Promise<PatTokenDbRecord | null> {
    this.lookupCount += 1;
    return this.recordsByHash.get(tokenHash) ?? null;
  }
}

export function hashPatToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function computePrincipalHash(
  params:
    | { readonly kind: 'ANONYMOUS'; readonly ipHash: string }
    | { readonly kind: 'PAT'; readonly userId: string; readonly tokenId: string },
): string {
  const material =
    params.kind === 'ANONYMOUS'
      ? `anon:${params.ipHash}`
      : `pat:${params.userId}:${params.tokenId}`;
  return crypto.createHash('sha256').update(material, 'utf8').digest('hex');
}

/**
 * Normalizes both Prisma enum keys (`LISTINGS_READ`) and canonical contract strings
 * (`listings:read`) into canonical `@sellox/contracts` `McpScope` values.
 */
export function normalizeMcpScopes(rawScopes: readonly string[]): readonly McpScope[] {
  const normalized = new Set<McpScope>();
  for (const raw of rawScopes) {
    const mapped = PRISMA_SCOPE_KEY_TO_CANONICAL[raw] ?? raw;
    const parsed = McpScopeSchema.safeParse(mapped);
    if (parsed.success) {
      normalized.add(parsed.data);
    }
  }
  return Array.from(normalized);
}

const CachedPatRecordSchema = z.object({
  tokenId: z.string().min(1),
  userId: z.string().uuid(),
  clientId: z.string().nullable(),
  clientName: z.string().min(1),
  tokenPrefix: z.string().min(1),
  scopes: z.array(McpScopeSchema),
  quotaTier: QuotaTierSchema,
  expiresAtIso: z.string().datetime().nullable(),
});

type CachedPatRecord = z.infer<typeof CachedPatRecordSchema>;

export async function evictPatAuthCache(redis: McpRedisLike, tokenHash: string): Promise<void> {
  await redis.del(`${PAT_AUTH_KEY_PREFIX}${tokenHash}`);
}

export interface PatAuthenticatorOptions {
  readonly redis: McpRedisLike;
  readonly repository: PatTokenRepository;
  readonly mcpPublicBaseUrl?: string;
  readonly cacheTtlSec?: number;
  readonly now?: () => number;
}

/**
 * Resolves incoming `/mcp` requests into Tier 0 Anonymous or Tier 1 PAT (`sx_pat_*`)
 * principals with SHA-256 hashing and 60-second Redis cache (`auth:pat:{sha256}`) (`05 §3.1`).
 */
export class PatAuthenticator {
  private readonly redis: McpRedisLike;
  private readonly repository: PatTokenRepository;
  private readonly wwwAuthenticateHeader: string;
  private readonly cacheTtlSec: number;
  private readonly nowFn: () => number;

  constructor(options: PatAuthenticatorOptions) {
    this.redis = options.redis;
    this.repository = options.repository;
    this.cacheTtlSec = options.cacheTtlSec ?? PAT_AUTH_CACHE_TTL_SEC;
    const baseUrl = (options.mcpPublicBaseUrl ?? 'http://localhost:4200').replace(/\/+$/, '');
    this.wwwAuthenticateHeader = `Bearer resource_metadata="${baseUrl}/.well-known/oauth-protected-resource"`;
    this.nowFn =
      options.now ??
      (() => {
        const maybeClock = options.redis as unknown as { nowMs?: () => number };
        return typeof maybeClock.nowMs === 'function' ? maybeClock.nowMs() : Date.now();
      });
  }

  public async authenticate(params: {
    readonly authorizationHeader: string | string[] | undefined;
    readonly clientIp: string;
  }): Promise<McpPrincipal> {
    const ipHash = hashClientIp(params.clientIp);
    const rawHeader = Array.isArray(params.authorizationHeader)
      ? params.authorizationHeader[0]
      : params.authorizationHeader;

    if (rawHeader === undefined || rawHeader.trim().length === 0) {
      return {
        kind: 'ANONYMOUS',
        principalHash: computePrincipalHash({ kind: 'ANONYMOUS', ipHash }),
        ipHash,
        scopes: TIER0_ANONYMOUS_SCOPES,
        quotaTier: 'ANON',
        userId: null,
        tokenId: null,
        clientId: null,
        clientName: 'anonymous',
      };
    }

    const trimmed = rawHeader.trim();
    const bearerMatch = /^Bearer\s+(\S+)$/i.exec(trimmed);
    if (!bearerMatch || !bearerMatch[1]) {
      throw new McpHttpError(
        'UNAUTHORIZED',
        401,
        'Malformed Authorization header; expected "Bearer sx_pat_<prefix>_<secret>"',
        { 'WWW-Authenticate': this.wwwAuthenticateHeader },
      );
    }

    const rawToken = bearerMatch[1];
    if (!PAT_TOKEN_REGEX.test(rawToken)) {
      throw new McpHttpError(
        'UNAUTHORIZED',
        401,
        'Invalid Personal Access Token format',
        { 'WWW-Authenticate': this.wwwAuthenticateHeader },
      );
    }

    const tokenHash = hashPatToken(rawToken);
    const cacheKey = `${PAT_AUTH_KEY_PREFIX}${tokenHash}`;
    const nowMs = this.nowFn();

    // 1. Fast path: 60s Redis PAT cache (`auth:pat:{sha256}`)
    const cachedJson = await this.redis.get(cacheKey);
    if (cachedJson !== null) {
      try {
        const parsedCache = CachedPatRecordSchema.safeParse(JSON.parse(cachedJson));
        if (parsedCache.success) {
          const cached = parsedCache.data;
          if (cached.expiresAtIso !== null && Date.parse(cached.expiresAtIso) <= nowMs) {
            await this.redis.del(cacheKey);
            throw new McpHttpError('TOKEN_EXPIRED', 401, 'Personal access token has expired', {
              'WWW-Authenticate': this.wwwAuthenticateHeader,
            });
          }

          return this.toPatPrincipal(cached, ipHash);
        }
      } catch (err) {
        if (err instanceof McpHttpError) {
          throw err;
        }
        // Corrupt cache entry: evict and fall back to authoritative DB lookup
        await this.redis.del(cacheKey);
      }
    }

    // 2. Authoritative database lookup (`prisma.apiToken`)
    const dbRecord = await this.repository.findByTokenHash(tokenHash);
    if (!dbRecord || dbRecord.kind !== 'PAT') {
      throw new McpHttpError('UNAUTHORIZED', 401, 'Invalid Personal Access Token', {
        'WWW-Authenticate': this.wwwAuthenticateHeader,
      });
    }

    if (dbRecord.revokedAt !== null) {
      throw new McpHttpError('UNAUTHORIZED', 401, 'Personal Access Token has been revoked', {
        'WWW-Authenticate': this.wwwAuthenticateHeader,
      });
    }

    if (dbRecord.expiresAt !== null && dbRecord.expiresAt.getTime() <= nowMs) {
      throw new McpHttpError('TOKEN_EXPIRED', 401, 'Personal Access Token has expired', {
        'WWW-Authenticate': this.wwwAuthenticateHeader,
      });
    }

    if (dbRecord.user.status !== 'ACTIVE' || dbRecord.user.deletedAt !== null) {
      throw new McpHttpError('FORBIDDEN', 403, 'User account associated with PAT is not active');
    }

    const scopes = normalizeMcpScopes(dbRecord.scopes);
    const effectiveQuotaTier: QuotaTier =
      dbRecord.quotaTier === 'PRO' || dbRecord.user.quotaTier === 'PRO' ? 'PRO' : 'FREE';

    const cachePayload: CachedPatRecord = {
      tokenId: dbRecord.id,
      userId: dbRecord.userId,
      clientId: dbRecord.clientId,
      clientName: dbRecord.name,
      tokenPrefix: dbRecord.tokenPrefix,
      scopes: [...scopes],
      quotaTier: effectiveQuotaTier,
      expiresAtIso: dbRecord.expiresAt ? dbRecord.expiresAt.toISOString() : null,
    };

    const remainingUntilExpirySec =
      dbRecord.expiresAt !== null
        ? Math.max(1, Math.floor((dbRecord.expiresAt.getTime() - nowMs) / 1000))
        : this.cacheTtlSec;
    const effectiveTtlSec = Math.min(this.cacheTtlSec, remainingUntilExpirySec);

    await this.redis.set(cacheKey, JSON.stringify(cachePayload), 'EX', effectiveTtlSec);

    return this.toPatPrincipal(cachePayload, ipHash);
  }

  private toPatPrincipal(cached: CachedPatRecord, ipHash: string): PatMcpPrincipal {
    return {
      kind: 'PAT',
      principalHash: computePrincipalHash({
        kind: 'PAT',
        userId: cached.userId,
        tokenId: cached.tokenId,
      }),
      ipHash,
      userId: cached.userId,
      tokenId: cached.tokenId,
      tokenPrefix: cached.tokenPrefix,
      clientId: cached.clientId,
      clientName: cached.clientName,
      scopes: Object.freeze([...cached.scopes]),
      quotaTier: cached.quotaTier,
    };
  }
}
