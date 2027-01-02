import crypto from 'node:crypto';
import {
  MAX_ACTIVE_PATS_PER_USER,
  MCP_DAILY_CALL_LIMIT_FREE,
  MCP_DAILY_CALL_LIMIT_PRO,
  MCP_DAILY_EXPORT_ROWS_FREE,
  MCP_DAILY_EXPORT_ROWS_PRO,
  type McpAuditEntryDto,
  type McpAuditStatus,
  type McpScope,
  type McpStatusDto,
  PHASE1_MCP_READ_SCOPES,
  type PatTokenSummaryDto,
  type CreatedPatTokenResponse,
} from '@sellox/contracts';
import type { PrismaClient, McpScope as PrismaMcpScope } from '@sellox/db';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { RedisLike } from '../../plugins/redis.js';

const MS_PER_DAY = 86_400_000;

export const CONTRACT_TO_PRISMA_MCP_SCOPE: Readonly<Record<McpScope, PrismaMcpScope>> = {
  'listings:read': 'LISTINGS_READ',
  'market:read': 'MARKET_READ',
  'account:read': 'ACCOUNT_READ',
  'listings:write': 'LISTINGS_WRITE',
  'alerts:write': 'ALERTS_WRITE',
  'offers:write': 'OFFERS_WRITE',
  'chats:read': 'CHATS_READ',
  'chats:write': 'CHATS_WRITE',
};

export const PRISMA_TO_CONTRACT_MCP_SCOPE: Readonly<Record<string, McpScope>> = {
  LISTINGS_READ: 'listings:read',
  MARKET_READ: 'market:read',
  ACCOUNT_READ: 'account:read',
  LISTINGS_WRITE: 'listings:write',
  ALERTS_WRITE: 'alerts:write',
  OFFERS_WRITE: 'offers:write',
  CHATS_READ: 'chats:read',
  CHATS_WRITE: 'chats:write',
  // Also tolerate already-mapped strings if returned by test fakes
  'listings:read': 'listings:read',
  'market:read': 'market:read',
  'account:read': 'account:read',
  'listings:write': 'listings:write',
  'alerts:write': 'alerts:write',
  'offers:write': 'offers:write',
  'chats:read': 'chats:read',
  'chats:write': 'chats:write',
};

export function hashPatToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function patRedisCacheKey(tokenHash: string): string {
  return `auth:pat:${tokenHash}`;
}

export function generatePatToken(): {
  rawToken: string;
  tokenPrefix: string;
  tokenHash: string;
} {
  const shortId = crypto.randomBytes(4).toString('hex'); // 8 chars
  const secret = crypto.randomBytes(32).toString('base64url');
  const rawToken = `sx_pat_${shortId}_${secret}`;
  const tokenPrefix = `sx_pat_${shortId}`;
  const tokenHash = hashPatToken(rawToken);
  return { rawToken, tokenPrefix, tokenHash };
}

function mapPrismaScopeToContract(scope: string): McpScope {
  const mapped = PRISMA_TO_CONTRACT_MCP_SCOPE[scope];
  return mapped ?? 'listings:read';
}

function nextUtcMidnightIso(now: Date): string {
  const midnight = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0),
  );
  return midnight.toISOString();
}

export interface AiConnectServiceDeps {
  readonly prisma: PrismaClient;
  readonly redis: RedisLike;
  readonly mcpPublicBaseUrl: string;
  readonly now?: () => Date;
}

export class AiConnectService {
  private readonly prisma: PrismaClient;
  private readonly redis: RedisLike;
  private readonly mcpPublicBaseUrl: string;
  private readonly getNow: () => Date;

  constructor(deps: AiConnectServiceDeps) {
    this.prisma = deps.prisma;
    this.redis = deps.redis;
    this.mcpPublicBaseUrl = deps.mcpPublicBaseUrl;
    this.getNow = deps.now ?? (() => new Date());
  }

  public async listApiTokens(userId: string): Promise<PatTokenSummaryDto[]> {
    const tokens = await this.prisma.apiToken.findMany({
      where: {
        userId,
        revokedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    return tokens.map((t) => ({
      id: t.id,
      name: t.name,
      tokenPrefix: t.tokenPrefix,
      kind: t.kind,
      scopes: t.scopes.map(mapPrismaScopeToContract),
      quotaTier: t.quotaTier,
      lastUsedAt: t.lastUsedAt ? t.lastUsedAt.toISOString() : null,
      expiresAt: t.expiresAt ? t.expiresAt.toISOString() : null,
      createdAt: t.createdAt.toISOString(),
    }));
  }

  public async createPatToken(input: {
    readonly userId: string;
    readonly name: string;
    readonly scopes: readonly string[];
    readonly expiresInDays: number;
  }): Promise<CreatedPatTokenResponse> {
    const now = this.getNow();

    // Enforce Phase 1 read-only MCP scope restriction (`00 D-14`, `04 §2.12`, `05 §3.2`)
    const allowedSet = new Set<string>(PHASE1_MCP_READ_SCOPES);
    const forbiddenScopes = input.scopes.filter((s) => !allowedSet.has(s));
    if (forbiddenScopes.length > 0) {
      throw new ApiHttpError(
        'FORBIDDEN',
        `Write or Phase 2+ MCP scopes are disabled in Phase 1: ${forbiddenScopes.join(', ')}`,
      );
    }

    const activeCount = await this.prisma.apiToken.count({
      where: {
        userId: input.userId,
        kind: 'PAT',
        revokedAt: null,
      },
    });
    if (activeCount >= MAX_ACTIVE_PATS_PER_USER) {
      throw new ApiHttpError(
        'QUOTA_EXCEEDED',
        `Maximum of ${MAX_ACTIVE_PATS_PER_USER} active Personal Access Tokens reached`,
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
      select: { id: true, quotaTier: true, isDealer: true },
    });
    if (!user) {
      throw new ApiHttpError('UNAUTHORIZED', 'Authenticated user no longer exists');
    }

    const { rawToken, tokenPrefix, tokenHash } = generatePatToken();
    const expiresAt = new Date(now.getTime() + input.expiresInDays * MS_PER_DAY);
    const prismaScopes = (input.scopes as readonly McpScope[]).map(
      (s) => CONTRACT_TO_PRISMA_MCP_SCOPE[s],
    );
    const quotaTier = user.quotaTier === 'PRO' || user.isDealer ? 'PRO' : 'FREE';

    const created = await this.prisma.apiToken.create({
      data: {
        userId: input.userId,
        kind: 'PAT',
        name: input.name.trim(),
        tokenPrefix,
        tokenHash,
        scopes: prismaScopes,
        quotaTier,
        expiresAt,
      },
    });

    return {
      id: created.id,
      name: created.name,
      tokenPrefix: created.tokenPrefix,
      kind: created.kind,
      scopes: created.scopes.map(mapPrismaScopeToContract),
      quotaTier: created.quotaTier,
      lastUsedAt: created.lastUsedAt ? created.lastUsedAt.toISOString() : null,
      expiresAt: created.expiresAt ? created.expiresAt.toISOString() : null,
      createdAt: created.createdAt.toISOString(),
      plaintextToken: rawToken,
    };
  }

  public async revokeApiToken(userId: string, tokenId: string): Promise<{ revoked: boolean }> {
    const existing = await this.prisma.apiToken.findFirst({
      where: {
        id: tokenId,
        userId,
        revokedAt: null,
      },
      select: { id: true, tokenHash: true },
    });
    if (!existing) {
      throw new ApiHttpError('NOT_FOUND', 'API token not found');
    }

    await this.prisma.apiToken.update({
      where: { id: existing.id },
      data: { revokedAt: this.getNow() },
    });

    // Immediately evict cached token digest from Redis (`05 §3.1`)
    await this.redis.del(patRedisCacheKey(existing.tokenHash));

    return { revoked: true };
  }

  public async revokeAllApiTokens(userId: string): Promise<{
    revokedPatCount: number;
    revokedClientCount: number;
  }> {
    const activeTokens = await this.prisma.apiToken.findMany({
      where: {
        userId,
        revokedAt: null,
      },
      select: { id: true, tokenHash: true },
    });

    if (activeTokens.length > 0) {
      await this.prisma.apiToken.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: { revokedAt: this.getNow() },
      });

      const cacheKeys = activeTokens.map((t) => patRedisCacheKey(t.tokenHash));
      await this.redis.del(...cacheKeys);
    }

    return {
      revokedPatCount: activeTokens.length,
      revokedClientCount: 0,
    };
  }

  public async getMcpActivity(input: {
    readonly userId: string;
    readonly tool?: string;
    readonly limit: number;
    readonly cursor?: string;
  }): Promise<{
    data: McpAuditEntryDto[];
    cursor: string | null;
    nextCursor: string | null;
    hasMore: boolean;
  }> {
    let cursorCreatedAt: Date | null = null;
    let cursorId: string | null = null;
    if (input.cursor) {
      try {
        const parsed = JSON.parse(
          Buffer.from(input.cursor, 'base64url').toString('utf8'),
        ) as { v?: number; s?: string; id?: string };
        if (parsed.v !== 1 || typeof parsed.s !== 'string' || typeof parsed.id !== 'string') {
          throw new Error('Malformed cursor');
        }
        cursorCreatedAt = new Date(parsed.s);
        cursorId = parsed.id;
      } catch {
        throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor');
      }
    }

    const rows = await this.prisma.mcpAuditLog.findMany({
      where: {
        userId: input.userId,
        ...(input.tool ? { toolName: input.tool } : {}),
        ...(cursorCreatedAt && cursorId
          ? {
              OR: [
                { createdAt: { lt: cursorCreatedAt } },
                { createdAt: cursorCreatedAt, id: { gt: cursorId } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: input.limit + 1,
      include: {
        client: { select: { name: true } },
        apiToken: { select: { name: true, kind: true } },
      },
    });

    const hasMore = rows.length > input.limit;
    const pageRows = hasMore ? rows.slice(0, input.limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && lastRow
        ? Buffer.from(
            JSON.stringify({ v: 1, s: lastRow.createdAt.toISOString(), id: lastRow.id }),
            'utf8',
          ).toString('base64url')
        : null;

    const data: McpAuditEntryDto[] = pageRows.map((row) => ({
      id: row.id,
      tool: row.toolName,
      clientName: row.client?.name ?? row.apiToken?.name ?? null,
      tokenKind: row.apiToken?.kind ?? null,
      scopesUsed: row.scopesUsed.map(mapPrismaScopeToContract),
      durationMs: row.durationMs,
      resultCount: row.resultCount,
      status: (row.statusCode || 'OK') as McpAuditStatus,
      errorCode: (row.errorCode as McpAuditEntryDto['errorCode']) ?? null,
      createdAt: row.createdAt.toISOString(),
    }));

    return {
      data,
      cursor: input.cursor ?? null,
      nextCursor,
      hasMore,
    };
  }

  public async getMcpStatus(userId: string): Promise<McpStatusDto> {
    const now = this.getNow();
    const startOfUtcDay = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0),
    );

    const [user, activePatCount, dailyUsed, exportedToday] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, quotaTier: true, isDealer: true },
      }),
      this.prisma.apiToken.count({
        where: { userId, kind: 'PAT', revokedAt: null },
      }),
      this.prisma.mcpAuditLog.count({
        where: {
          userId,
          createdAt: { gte: startOfUtcDay },
        },
      }),
      this.prisma.mcpAuditLog.aggregate({
        where: {
          userId,
          toolName: 'export_results',
          createdAt: { gte: startOfUtcDay },
        },
        _sum: { resultCount: true },
      }),
    ]);

    const isPro = user ? user.quotaTier === 'PRO' || user.isDealer : false;
    const tier = isPro ? 'PRO' : 'FREE';
    const dailyLimit = isPro ? MCP_DAILY_CALL_LIMIT_PRO : MCP_DAILY_CALL_LIMIT_FREE;
    const exportsDailyLimitRows = isPro
      ? MCP_DAILY_EXPORT_ROWS_PRO
      : MCP_DAILY_EXPORT_ROWS_FREE;

    const baseUrl = this.mcpPublicBaseUrl.replace(/\/+$/, '');
    const mcpEndpointUrl = baseUrl.endsWith('/mcp') ? baseUrl : `${baseUrl}/mcp`;

    return {
      mcpEndpointUrl,
      serverStatus: 'ONLINE',
      oauthEnabled: false,
      writesEnabled: false,
      activePatCount,
      maxActivePatLimit: MAX_ACTIVE_PATS_PER_USER,
      connectedOauthClientsCount: 0,
      allowedScopes: [...PHASE1_MCP_READ_SCOPES],
      quota: {
        tier,
        dailyUsed,
        dailyLimit,
        exportsUsedRows: exportedToday._sum.resultCount ?? 0,
        exportsDailyLimitRows,
        resetAt: nextUtcMidnightIso(now),
      },
    };
  }
}
