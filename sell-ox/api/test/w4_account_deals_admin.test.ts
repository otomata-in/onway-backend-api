import crypto from 'node:crypto';
import type { PrismaClient } from '@sellox/db';
import {
  ConversationService,
  type ConversationTx,
  ModerationService,
  type ModerationTx,
} from '@sellox/domain';
import { describe, expect, it, vi } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
} from '../src/app.js';
import adminRoutes from '../src/modules/admin/routes.js';
import aiConnectRoutes from '../src/modules/ai-connect/routes.js';
import { hashPatToken, patRedisCacheKey } from '../src/modules/ai-connect/service.js';
import conversationsRoutes from '../src/modules/conversations/routes.js';
import meBlocksRoutes from '../src/modules/me/blocks.js';
import meDeleteAccountRoutes from '../src/modules/me/deleteAccount.js';
import meExportRoutes from '../src/modules/me/export.js';
import meListingsRoutes from '../src/modules/me/listings.js';
import meStatsRoutes from '../src/modules/me/stats.js';
import verificationsRoutes from '../src/modules/verifications/routes.js';
import { createBroadcaster } from '../src/realtime/broadcaster.js';

const NOW = new Date('2026-12-22T12:00:00.000Z');
const USER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const MOD_ID = '33333333-3333-4333-8333-333333333333';
const LISTING_ID = '44444444-4444-4444-8444-444444444444';
const CONV_ID = '55555555-5555-4555-8555-555555555555';
const MSG1_ID = '66666666-6666-4666-8666-666666666661';
const MSG2_ID = '66666666-6666-4666-8666-666666666662';
const MSG3_ID = '66666666-6666-4666-8666-666666666663';

function createBaseUser(overrides: Record<string, unknown> = {}) {
  return {
    id: USER_ID,
    displayName: 'Test User',
    phoneE164: '+919876543210',
    email: 'test@example.com',
    avatarUrl: null,
    bio: null,
    language: 'en' as const,
    role: 'USER' as const,
    status: 'ACTIVE' as const,
    quotaTier: 'FREE' as const,
    isDealer: false,
    phoneVerified: true,
    emailVerified: false,
    govtIdVerified: false,
    preferredModeKey: 'all',
    privacyPrefs: {},
    alertPrefs: {},
    quietHours: {},
    ratingAvg: null,
    ratingCount: 0,
    responseTimeMinutes: 15,
    trustScore: 80,
    strikeCount: 0,
    lastActiveAt: NOW,
    createdAt: new Date(NOW.getTime() - 2 * 86_400_000), // 2 days old (< 7d)
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  };
}

describe('W4 API Suites (P1-API-08, P1-API-09, P1-API-10)', () => {
  it('P1-API-08: blocks DELETE /v1/me with 409 when a RESERVED deal is active', async () => {
    const prisma = {
      $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(prisma),
      user: {
        findUnique: vi.fn().mockResolvedValue(createBaseUser()),
      },
      listing: {
        count: vi.fn().mockResolvedValue(1), // active RESERVED seller listing
      },
      conversation: {
        count: vi.fn().mockResolvedValue(0),
      },
    } as unknown as PrismaClient;

    const queues = createInMemoryQueueRegistry();
    const redis = createInMemoryRedis();
    const app = await buildApp({ prisma, redis, queues, disableDefaultRoutes: true, logger: false });
    await app.register(meDeleteAccountRoutes);
    await app.ready();

    const token = await app.signAccessToken({
      userId: USER_ID,
      role: 'USER',
      sessionId: 'sess-1',
    });

    const res = await app.inject({
      method: 'DELETE',
      url: '/v1/me',
      headers: { authorization: `Bearer ${token}` },
      payload: { confirmText: 'DELETE' },
    });

    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe('CONFLICT');
    expect(queues.getJobs('media.purge')).toHaveLength(0);
    await app.close();
  });

  it('P1-API-08: DELETE /v1/me scrubs PII, revokes PATs, evicts Redis, and enqueues media.purge', async () => {
    const patHash = hashPatToken('sx_pat_12345678_secret');
    const userUpdate = vi.fn().mockResolvedValue({});
    const apiTokenUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    const refreshTokenUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    const deviceUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    const listingUpdateMany = vi.fn().mockResolvedValue({ count: 1 });

    const tx = {
      user: {
        findUnique: vi.fn().mockResolvedValue(createBaseUser()),
        update: userUpdate,
      },
      listing: {
        count: vi.fn().mockResolvedValue(0),
        updateMany: listingUpdateMany,
      },
      conversation: {
        count: vi.fn().mockResolvedValue(0),
      },
      apiToken: {
        findMany: vi.fn().mockResolvedValue([{ id: 'tok-1', tokenHash: patHash }]),
        updateMany: apiTokenUpdateMany,
      },
      listingMedia: {
        findMany: vi.fn().mockResolvedValue([{ objectKeyRaw: 'uploads/user-1/photo.jpg' }]),
      },
      refreshToken: { updateMany: refreshTokenUpdateMany },
      device: { updateMany: deviceUpdateMany },
      oAuthRefreshToken: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    };

    const prisma = {
      $transaction: async (fn: (t: unknown) => Promise<unknown>) => fn(tx),
    } as unknown as PrismaClient;

    const redis = createInMemoryRedis();
    await redis.set(patRedisCacheKey(patHash), JSON.stringify({ userId: USER_ID }), 'EX', 60);
    const queues = createInMemoryQueueRegistry();

    const app = await buildApp({ prisma, redis, queues, disableDefaultRoutes: true, logger: false });
    await app.register(meDeleteAccountRoutes);
    await app.ready();

    const token = await app.signAccessToken({
      userId: USER_ID,
      role: 'USER',
      sessionId: 'sess-1',
    });

    const res = await app.inject({
      method: 'DELETE',
      url: '/v1/me',
      headers: { authorization: `Bearer ${token}` },
      payload: { confirmText: 'DELETE', reason: 'Leaving' },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.status).toBe('DELETED');
    expect(userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'DELETED',
          displayName: 'Deleted User',
          phoneE164: null,
          email: null,
        }),
      }),
    );
    expect(apiTokenUpdateMany).toHaveBeenCalled();
    expect(refreshTokenUpdateMany).toHaveBeenCalled();
    expect(deviceUpdateMany).toHaveBeenCalled();
    expect(await redis.get(patRedisCacheKey(patHash))).toBeNull();
    const purgeJobs = queues.getJobs('media.purge');
    expect(purgeJobs).toHaveLength(1);
    expect(purgeJobs[0]?.data.objectKeys).toEqual(['uploads/user-1/photo.jpg']);
    await app.close();
  });

  it('P1-API-08: POST /v1/me/export returns only caller-owned data and excludes counterparty messages', async () => {
    const messageFindMany = vi.fn().mockResolvedValue([
      {
        id: MSG1_ID,
        conversationId: CONV_ID,
        type: 'TEXT',
        body: 'My own message',
        createdAt: NOW,
      },
    ]);

    const prisma = {
      user: { findUnique: vi.fn().mockResolvedValue(createBaseUser()) },
      verification: { findMany: vi.fn().mockResolvedValue([]) },
      listing: { findMany: vi.fn().mockResolvedValue([]) },
      savedSearch: { findMany: vi.fn().mockResolvedValue([]) },
      watch: { findMany: vi.fn().mockResolvedValue([]) },
      message: { findMany: messageFindMany },
      userConsentRecord: { findMany: vi.fn().mockResolvedValue([]) },
      device: { findMany: vi.fn().mockResolvedValue([]) },
    } as unknown as PrismaClient;

    const app = await buildApp({ prisma, redis: createInMemoryRedis(), disableDefaultRoutes: true, logger: false });
    await app.register(meExportRoutes);
    await app.register(meListingsRoutes);
    await app.register(meStatsRoutes);
    await app.register(meBlocksRoutes);
    await app.ready();

    const token = await app.signAccessToken({
      userId: USER_ID,
      role: 'USER',
      sessionId: 'sess-1',
    });

    const res = await app.inject({
      method: 'POST',
      url: '/v1/me/export',
      headers: { authorization: `Bearer ${token}` },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.dataStandard).toBe('DPDP_2023_INDIA');
    expect(res.json().data.sentMessages).toHaveLength(1);
    expect(messageFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ senderId: USER_ID }),
      }),
    );
    await app.close();
  });

  it('P1-API-08: email OTP request/verify flow works end-to-end (DEC-001 REC-03)', async () => {
    let dispatchedCode = '';
    let storedChallenge: Record<string, unknown> | null = null;
    const verificationId = crypto.randomUUID();
    const challengeId = crypto.randomUUID();

    const prisma = {
      otpChallenge: {
        create: vi.fn().mockImplementation(async ({ data }) => {
          storedChallenge = {
            id: challengeId,
            ...data,
            attempts: 0,
            consumedAt: null,
          };
          return storedChallenge;
        }),
        findUnique: vi.fn().mockImplementation(async () => storedChallenge),
        update: vi.fn().mockImplementation(async ({ data }) => {
          storedChallenge = { ...storedChallenge, ...data };
          return storedChallenge;
        }),
      },
      verification: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockImplementation(async ({ data }) => ({
          id: verificationId,
          ...data,
          rejectedReason: null,
          expiresAt: data.expiresAt ?? null,
        })),
        update: vi.fn().mockImplementation(async ({ data }) => ({
          id: verificationId,
          type: 'EMAIL',
          ...data,
        })),
        findMany: vi.fn().mockResolvedValue([
          {
            id: verificationId,
            type: 'EMAIL',
            status: 'VERIFIED',
            maskedTarget: 'a***@example.com',
            verifiedAt: NOW,
            rejectedReason: null,
            expiresAt: null,
          },
        ]),
      },
      user: {
        update: vi.fn().mockResolvedValue({}),
      },
      $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(prisma),
    } as unknown as PrismaClient;

    const app = await buildApp({ prisma, redis: createInMemoryRedis(), disableDefaultRoutes: true, logger: false });
    await app.register(verificationsRoutes, {
      now: () => NOW,
      onEmailOtpDispatch: (rec) => {
        dispatchedCode = rec.code;
      },
    });
    await app.ready();

    const token = await app.signAccessToken({
      userId: USER_ID,
      role: 'USER',
      sessionId: 'sess-1',
    });

    const reqRes = await app.inject({
      method: 'POST',
      url: '/v1/verification/email/request',
      headers: { authorization: `Bearer ${token}` },
      payload: { email: 'alice@example.com' },
    });
    expect(reqRes.statusCode).toBe(200);
    expect(reqRes.json().data.challengeId).toBe(challengeId);
    expect(reqRes.json().data.maskedEmail).toBe('a***@example.com');
    expect(dispatchedCode).toMatch(/^\d{6}$/);

    const verifyRes = await app.inject({
      method: 'POST',
      url: '/v1/verification/email/verify',
      headers: { authorization: `Bearer ${token}` },
      payload: { challengeId, code: dispatchedCode },
    });
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.json().data.type).toBe('EMAIL');
    expect(verifyRes.json().data.status).toBe('VERIFIED');

    const listRes = await app.inject({
      method: 'GET',
      url: '/v1/me/verifications',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json().data[0].status).toBe('VERIFIED');
    await app.close();
  });

  it('P1-API-09: enforces 20/day <7d new-chat cap, supports ?after= backfill, and emits /rt + push', async () => {
    const emitted: Array<{ rooms: string | readonly string[]; event: string; payload: unknown }> = [];
    const broadcaster = createBroadcaster({
      to(rooms) {
        return {
          emit(event, payload) {
            emitted.push({ rooms, event, payload });
          },
        };
      },
    });

    let newChatsToday = 20;
    const txFake: ConversationTx = {
      findListingContext: async () => ({
        id: LISTING_ID,
        sellerId: OTHER_USER_ID,
        status: 'ACTIVE',
      }),
      findConversationByListingAndBuyer: async () => null,
      findConversationForUpdate: async () => ({
        id: CONV_ID,
        listingId: LISTING_ID,
        buyerId: USER_ID,
        sellerId: OTHER_USER_ID,
        status: 'OPEN',
        dealStage: 'ENQUIRY',
        buyerArchived: false,
        sellerArchived: false,
        buyerMuted: false,
        sellerMuted: false,
        buyerUnreadCount: 0,
        sellerUnreadCount: 0,
        buyerLastReadAt: NOW,
        sellerLastReadAt: null,
        lastMessageId: MSG1_ID,
        lastMessageAt: NOW,
        phoneRevealedToBuyer: false,
        exactLocationRevealedToBuyer: false,
        blockedByUserIds: Object.freeze([]),
        createdAt: NOW,
        version: 1,
      }),
      hasActiveBlockBetween: async () => false,
      countNewConversationsStartedSince: async () => newChatsToday,
      countMessagesSentSince: async () => 0,
      findMessageByClientMsgId: async () => null,
      createConversation: async (s) => s,
      updateConversationWithCas: async (_id, _v, next) => next,
      createMessage: async (rec) => rec,
      incrementListingChatsCount: async () => {},
    };

    const convDomainService = new ConversationService({
      repo: { runInTransaction: (fn) => fn(txFake) },
    });

    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue(createBaseUser()),
      },
      conversation: {
        findUnique: vi.fn().mockResolvedValue({
          id: CONV_ID,
          buyerId: USER_ID,
          sellerId: OTHER_USER_ID,
        }),
      },
      message: {
        findFirst: vi.fn().mockResolvedValue({
          id: MSG1_ID,
          createdAt: new Date('2026-12-22T11:55:00.000Z'),
        }),
        findMany: vi.fn().mockResolvedValue([
          {
            id: MSG2_ID,
            conversationId: CONV_ID,
            senderId: OTHER_USER_ID,
            type: 'TEXT',
            body: 'Backfill 1',
            riskFlags: [],
            clientMsgId: null,
            createdAt: new Date('2026-12-22T11:56:00.000Z'),
          },
          {
            id: MSG3_ID,
            conversationId: CONV_ID,
            senderId: OTHER_USER_ID,
            type: 'TEXT',
            body: 'Backfill 2',
            riskFlags: [],
            clientMsgId: null,
            createdAt: new Date('2026-12-22T11:57:00.000Z'),
          },
        ]),
      },
    } as unknown as PrismaClient;

    const queues = createInMemoryQueueRegistry();
    const app = await buildApp({ prisma, redis: createInMemoryRedis(), queues, disableDefaultRoutes: true, logger: false });
    await app.register(conversationsRoutes, {
      conversationService: convDomainService,
      broadcaster,
      now: () => NOW,
    });
    await app.ready();

    const token = await app.signAccessToken({
      userId: USER_ID,
      role: 'USER',
      sessionId: 'sess-1',
    });

    // 1) New account (<7d) hitting 20/day cap -> 429 QUOTA_EXCEEDED
    const capRes = await app.inject({
      method: 'POST',
      url: '/v1/conversations',
      headers: { authorization: `Bearer ${token}` },
      payload: { listingId: LISTING_ID, initialMessage: 'Hello' },
    });
    expect(capRes.statusCode).toBe(429);
    expect(capRes.json().error.code).toBe('QUOTA_EXCEEDED');

    // 2) Reconnect backfill ?after=MSG1_ID
    newChatsToday = 0;
    const backfillRes = await app.inject({
      method: 'GET',
      url: `/v1/conversations/${CONV_ID}/messages?after=${MSG1_ID}`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(backfillRes.statusCode).toBe(200);
    expect(backfillRes.json().data.map((m: { id: string }) => m.id)).toEqual([MSG2_ID, MSG3_ID]);

    // 3) POST message emits /rt message:new + conversation:updated + push enqueue
    const sendRes = await app.inject({
      method: 'POST',
      url: `/v1/conversations/${CONV_ID}/messages`,
      headers: {
        authorization: `Bearer ${token}`,
        'idempotency-key': 'msg-idem-key-1',
      },
      payload: { type: 'TEXT', body: 'Is this still available?', clientTempId: 'tmp-1' },
    });
    expect(sendRes.statusCode).toBe(201);
    expect(emitted.map((e) => e.event)).toContain('message:new');
    expect(emitted.map((e) => e.event)).toContain('conversation:updated');
    expect(emitted.map((e) => e.event)).toContain('message:ack');
    expect(queues.getJobs('notifications.push')).toHaveLength(1);
    await app.close();
  });

  it('P1-API-10: restricts PAT creation to read scopes in P1 and evicts Redis auth:pat:* on revoke', async () => {
    let createdHash = '';
    const tokenId = crypto.randomUUID();

    const prisma = {
      user: { findUnique: vi.fn().mockResolvedValue(createBaseUser()) },
      apiToken: {
        count: vi.fn().mockResolvedValue(0),
        create: vi.fn().mockImplementation(async ({ data }) => {
          createdHash = data.tokenHash;
          return {
            id: tokenId,
            ...data,
            lastUsedAt: null,
            revokedAt: null,
            createdAt: NOW,
          };
        }),
        findFirst: vi.fn().mockImplementation(async () => ({
          id: tokenId,
          tokenHash: createdHash,
        })),
        update: vi.fn().mockResolvedValue({}),
      },
    } as unknown as PrismaClient;

    const redis = createInMemoryRedis();
    const app = await buildApp({ prisma, redis, disableDefaultRoutes: true, logger: false });
    await app.register(aiConnectRoutes, { now: () => NOW });
    await app.ready();

    const token = await app.signAccessToken({
      userId: USER_ID,
      role: 'USER',
      sessionId: 'sess-1',
    });

    // Reject write scope in P1
    const forbiddenRes = await app.inject({
      method: 'POST',
      url: '/v1/me/api-tokens',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        name: 'Bad Write Token',
        scopes: ['listings:read', 'listings:write'],
      },
    });
    expect(forbiddenRes.statusCode).toBe(403);
    expect(forbiddenRes.json().error.code).toBe('FORBIDDEN');

    // Mint valid read-only PAT
    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/me/api-tokens',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        name: 'Claude Desktop',
        scopes: ['listings:read', 'market:read', 'account:read'],
        expiresInDays: 90,
      },
    });
    expect(createRes.statusCode).toBe(201);
    const plaintext = createRes.json().data.plaintextToken as string;
    expect(plaintext.startsWith('sx_pat_')).toBe(true);
    expect(createdHash).toBe(hashPatToken(plaintext));

    // Seed Redis auth cache and verify immediate eviction on DELETE
    await redis.set(patRedisCacheKey(createdHash), JSON.stringify({ userId: USER_ID }), 'EX', 60);
    expect(await redis.get(patRedisCacheKey(createdHash))).not.toBeNull();

    const revokeRes = await app.inject({
      method: 'DELETE',
      url: `/v1/me/api-tokens/${tokenId}`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(revokeRes.statusCode).toBe(200);
    expect(revokeRes.json().data.revoked).toBe(true);
    expect(await redis.get(patRedisCacheKey(createdHash))).toBeNull();
    await app.close();
  });

  it('P1-API-10: gates all /v1/admin/* routes to MODERATOR/ADMIN (USER -> 403)', async () => {
    const modTxFake: ModerationTx = {
      hasRecentReportByUser: async () => false,
      countReportsSubmittedSince: async () => 0,
      countDistinctVerifiedHighSevReportersSince: async () => 0,
      createReport: async (s) => s,
      findReportById: async () => null,
      updateReport: async (s) => s,
      createModerationActionAudit: async (a) => a,
      resolveOpenReportsForTarget: async () => 0,
      resolveOpenRiskSignalsForTarget: async () => {},
      quarantineListing: async () => {},
      applyListingModerationStatus: async () => {},
      applyUserEnforcement: async () => {},
    };
    const modService = new ModerationService({
      repo: { runInTransaction: (fn) => fn(modTxFake) },
    });

    const prisma = {
      report: { count: vi.fn().mockResolvedValue(2) },
      listing: {
        count: vi.fn().mockResolvedValue(1),
        groupBy: vi.fn().mockResolvedValue([{ modeKey: 'motors', _count: { _all: 5 } }]),
        findUnique: vi.fn().mockResolvedValue({
          id: LISTING_ID,
          sellerId: OTHER_USER_ID,
          status: 'PENDING_REVIEW',
        }),
      },
      user: {
        count: vi.fn().mockResolvedValue(3),
        findUnique: vi.fn().mockResolvedValue({
          id: MOD_ID,
          role: 'MODERATOR',
          status: 'ACTIVE',
        }),
      },
      mcpAuditLog: {
        count: vi.fn().mockResolvedValue(12),
      },
    } as unknown as PrismaClient;

    const app = await buildApp({ prisma, redis: createInMemoryRedis(), disableDefaultRoutes: true, logger: false });
    await app.register(adminRoutes, {
      moderationService: modService,
      now: () => NOW,
    });
    await app.ready();

    const userToken = await app.signAccessToken({
      userId: USER_ID,
      role: 'USER',
      sessionId: 'sess-user',
    });
    const modToken = await app.signAccessToken({
      userId: MOD_ID,
      role: 'MODERATOR',
      sessionId: 'sess-mod',
    });

    // USER -> 403 on all 4 admin routes
    for (const req of [
      { method: 'GET' as const, url: '/v1/admin/moderation/queue' },
      { method: 'GET' as const, url: '/v1/admin/metrics' },
      {
        method: 'POST' as const,
        url: `/v1/admin/listings/${LISTING_ID}/moderate`,
        payload: { action: 'APPROVE', reasonCode: 'OK' },
      },
      {
        method: 'POST' as const,
        url: `/v1/admin/users/${OTHER_USER_ID}/suspend`,
        payload: { action: 'WARN_USER', reason: 'Spam warning' },
      },
    ]) {
      const res = await app.inject({
        ...req,
        headers: { authorization: `Bearer ${userToken}` },
      });
      expect(res.statusCode).toBe(403);
      expect(res.json().error.code).toBe('FORBIDDEN');
    }

    // MODERATOR -> 200 on metrics and listing moderate
    const metricsRes = await app.inject({
      method: 'GET',
      url: '/v1/admin/metrics',
      headers: { authorization: `Bearer ${modToken}` },
    });
    expect(metricsRes.statusCode).toBe(200);
    expect(metricsRes.json().data.activeListingsByMode.motors).toBe(5);

    const moderateRes = await app.inject({
      method: 'POST',
      url: `/v1/admin/listings/${LISTING_ID}/moderate`,
      headers: { authorization: `Bearer ${modToken}` },
      payload: { action: 'APPROVE', reasonCode: 'VERIFIED_OK' },
    });
    expect(moderateRes.statusCode).toBe(200);
    expect(moderateRes.json().data.newStatus).toBe('ACTIVE');

    // MODERATOR cannot suspend another MODERATOR -> 403
    const modSuspendMod = await app.inject({
      method: 'POST',
      url: `/v1/admin/users/${MOD_ID}/suspend`,
      headers: { authorization: `Bearer ${modToken}` },
      payload: { action: 'SUSPEND_USER', reason: 'Cannot do this' },
    });
    expect(modSuspendMod.statusCode).toBe(403);
    await app.close();
  });
});
