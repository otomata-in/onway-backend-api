import crypto from 'node:crypto';
import { LanguageSchema, type Language } from '@sellox/contracts/core';
import { z } from 'zod';
import { McpHttpError, type McpPrincipal } from '../auth/patAuth.js';
import type { McpRedisLike } from '../ratelimit/quotaLua.js';

/** Canonical 30-minute sliding TTL for stateful Streamable HTTP MCP sessions (`05 §2.1`). */
export const MCP_SESSION_TTL_SEC = 1_800 as const;
export const MCP_SESSION_KEY_PREFIX = 'mcp:sess:' as const;

export const McpLogLevelSchema = z.enum(['debug', 'info', 'warning', 'error']);
export type McpLogLevel = z.infer<typeof McpLogLevelSchema>;

export const McpSessionRecordSchema = z.object({
  sessionId: z.string().min(8),
  principalHash: z.string().length(64),
  principalType: z.enum(['ANONYMOUS', 'PAT']),
  userId: z.string().uuid().nullable(),
  tokenId: z.string().nullable(),
  clientId: z.string().nullable(),
  clientName: z.string().min(1),
  protocolVersion: z.string().min(1),
  supportsElicitation: z.boolean(),
  language: LanguageSchema,
  logLevel: McpLogLevelSchema.default('info'),
  initializedNotificationReceived: z.boolean().default(false),
  createdAt: z.string().datetime(),
  lastSeenAt: z.string().datetime(),
});

export type McpSessionRecord = z.infer<typeof McpSessionRecordSchema>;

export interface CreateMcpSessionInput {
  readonly principal: McpPrincipal;
  readonly clientName?: string | undefined;
  readonly protocolVersion: string;
  readonly supportsElicitation: boolean;
  readonly language: Language;
}

export interface McpSessionStoreOptions {
  readonly redis: McpRedisLike;
  readonly ttlSec?: number;
  readonly now?: () => number;
}

function timingSafeHexEquals(hexA: string, hexB: string): boolean {
  const bufA = Buffer.from(hexA, 'utf8');
  const bufB = Buffer.from(hexB, 'utf8');
  if (bufA.byteLength !== bufB.byteLength) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Redis-backed MCP Streamable HTTP session store (`mcp:sess:{sessionId}`, `1800s` sliding TTL)
 * enforcing strict `principalHash` binding (`05 §2.1`).
 *
 * Any attempt by another PAT user or another anonymous IP to reuse or terminate an existing
 * `Mcp-Session-Id` is rejected immediately with `403 FORBIDDEN`.
 */
export class McpSessionStore {
  private readonly redis: McpRedisLike;
  private readonly ttlSec: number;
  private readonly nowFn: () => number;

  constructor(options: McpSessionStoreOptions) {
    this.redis = options.redis;
    this.ttlSec = options.ttlSec ?? MCP_SESSION_TTL_SEC;
    this.nowFn =
      options.now ??
      (() => {
        const maybeClock = options.redis as unknown as { nowMs?: () => number };
        return typeof maybeClock.nowMs === 'function' ? maybeClock.nowMs() : Date.now();
      });
  }

  public static redisKey(sessionId: string): string {
    return `${MCP_SESSION_KEY_PREFIX}${sessionId}`;
  }

  public async createSession(input: CreateMcpSessionInput): Promise<McpSessionRecord> {
    const sessionId = `mcpsess_${crypto.randomBytes(16).toString('hex')}`;
    const nowIso = new Date(this.nowFn()).toISOString();

    const record: McpSessionRecord = {
      sessionId,
      principalHash: input.principal.principalHash,
      principalType: input.principal.kind,
      userId: input.principal.userId,
      tokenId: input.principal.tokenId,
      clientId: input.principal.clientId,
      clientName: input.clientName?.trim() || input.principal.clientName,
      protocolVersion: input.protocolVersion,
      supportsElicitation: input.supportsElicitation,
      language: input.language,
      logLevel: 'info',
      initializedNotificationReceived: false,
      createdAt: nowIso,
      lastSeenAt: nowIso,
    };

    await this.redis.set(
      McpSessionStore.redisKey(sessionId),
      JSON.stringify(record),
      'EX',
      this.ttlSec,
    );

    return record;
  }

  /**
   * Loads `mcp:sess:{sessionId}`, enforces constant-time `principalHash` binding (`403 FORBIDDEN`
   * on cross-principal hijack, `404 NOT_FOUND` on unknown/expired session), and refreshes the
   * 1800-second sliding TTL.
   */
  public async verifyAndTouchSession(
    sessionId: string,
    principal: McpPrincipal,
  ): Promise<McpSessionRecord> {
    const cleanId = sessionId.trim();
    if (!cleanId) {
      throw new McpHttpError('VALIDATION_ERROR', 400, 'Mcp-Session-Id header must not be empty');
    }

    const key = McpSessionStore.redisKey(cleanId);
    const rawJson = await this.redis.get(key);
    if (rawJson === null) {
      throw new McpHttpError('NOT_FOUND', 404, 'MCP session not found or expired');
    }

    let parsedRecord: McpSessionRecord;
    try {
      parsedRecord = McpSessionRecordSchema.parse(JSON.parse(rawJson));
    } catch {
      await this.redis.del(key);
      throw new McpHttpError('NOT_FOUND', 404, 'MCP session state invalid or expired');
    }

    if (!timingSafeHexEquals(parsedRecord.principalHash, principal.principalHash)) {
      throw new McpHttpError(
        'FORBIDDEN',
        403,
        'Mcp-Session-Id is bound to a different principal; cross-session access is forbidden',
      );
    }

    const updated: McpSessionRecord = {
      ...parsedRecord,
      lastSeenAt: new Date(this.nowFn()).toISOString(),
    };

    await this.redis.set(key, JSON.stringify(updated), 'EX', this.ttlSec);
    return updated;
  }

  public async updateSession(
    sessionId: string,
    principal: McpPrincipal,
    patch: Partial<Pick<McpSessionRecord, 'logLevel' | 'initializedNotificationReceived'>>,
  ): Promise<McpSessionRecord> {
    const current = await this.verifyAndTouchSession(sessionId, principal);
    const next: McpSessionRecord = {
      ...current,
      ...(patch.logLevel !== undefined ? { logLevel: patch.logLevel } : {}),
      ...(patch.initializedNotificationReceived !== undefined
        ? { initializedNotificationReceived: patch.initializedNotificationReceived }
        : {}),
      lastSeenAt: new Date(this.nowFn()).toISOString(),
    };

    await this.redis.set(
      McpSessionStore.redisKey(current.sessionId),
      JSON.stringify(next),
      'EX',
      this.ttlSec,
    );
    return next;
  }

  /**
   * Terminates `mcp:sess:{sessionId}` after verifying caller owns the session (`403` on hijack).
   */
  public async deleteSession(sessionId: string, principal: McpPrincipal): Promise<void> {
    const verified = await this.verifyAndTouchSession(sessionId, principal);
    await this.redis.del(McpSessionStore.redisKey(verified.sessionId));
  }
}
