import type { PrismaClient } from '@sellox/db';
import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  signAccessToken,
} from '../src/app.js';

const TEST_JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';

const SELLER_ID = '10000000-0000-4000-8000-000000000001';
const OTHER_SELLER_ID = '10000000-0000-4000-8000-000000000002';
const BUYER_1_ID = '20000000-0000-4000-8000-000000000001';
const BUYER_2_ID = '20000000-0000-4000-8000-000000000002';

interface MockUser {
  id: string;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  phoneVerified: boolean;
  emailVerified: boolean;
  govtIdVerified: boolean;
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  responseTimeMedianS: number | null;
  responseRatePct: number | null;
  createdAt: Date;
  lastActiveAt: Date | null;
  quotaTier: 'FREE' | 'PRO';
  isDealer: boolean;
  deletedAt: Date | null;
  homeLocality: { nameEn: string; district: string } | null;
  _count: { listings: number };
}

interface MockListing {
  id: string;
  sellerId: string;
  status:
    | 'DRAFT'
    | 'ACTIVE'
    | 'PAUSED'
    | 'RESERVED'
    | 'EXPIRED'
    | 'SOLD'
    | 'REMOVED'
    | 'REJECTED';
  listingType: 'SALE' | 'RENT' | 'GIVEAWAY';
  priceInr: number;
  publishedAt: Date | null;
  expiresAt: Date | null;
  deletedAt: Date | null;
  version: number;
}

interface MockPriceHistory {
  id: string;
  listingId: string;
  oldPriceInr: number;
  newPriceInr: number;
  changedById: string;
  source: string;
  createdAt: Date;
}

interface MockConversation {
  id: string;
  sellerId: string;
  status: string;
  dealStage: string;
  sellerUnreadCount: number;
  lastMessageAt: Date | null;
  updatedAt: Date;
  listing: {
    id: string;
    publicCode: string;
    title: string;
    priceInr: number;
    modeKey: string;
    status: string;
  };
  buyer: {
    id: string;
    displayName: string;
    phoneVerified: boolean;
    govtIdVerified: boolean;
    isDealer: boolean;
  };
  lastMessage: {
    id: string;
    type: string;
    body: string | null;
    createdAt: Date;
  } | null;
  offers: Array<{
    id: string;
    amountInr: number;
    status: string;
  }>;
  visits: Array<{
    id: string;
    scheduledAt: Date;
    status: string;
  }>;
}

interface MockStore {
  users: Map<string, MockUser>;
  listings: Map<string, MockListing>;
  priceHistory: MockPriceHistory[];
  conversations: MockConversation[];
}

function makeUuid(prefix: string, n: number): string {
  const hex = n.toString(16).padStart(12, '0');
  return `${prefix}-0000-4000-8000-${hex}`;
}

function createMockUser(overrides: Partial<MockUser> & { id: string }): MockUser {
  return {
    role: 'USER',
    status: 'ACTIVE',
    displayName: 'Test Seller',
    bio: 'Broker Pro seller',
    avatarUrl: null,
    phoneVerified: true,
    emailVerified: false,
    govtIdVerified: true,
    ratingAvg: 4.8,
    ratingCount: 12,
    soldCount: 5,
    responseTimeMedianS: 600,
    responseRatePct: 95,
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    lastActiveAt: new Date('2026-06-01T12:00:00.000Z'),
    quotaTier: 'FREE',
    isDealer: false,
    deletedAt: null,
    homeLocality: { nameEn: 'Kakkanad', district: 'Ernakulam' },
    _count: { listings: 3 },
    ...overrides,
  };
}

function createMockPrisma(store: MockStore): PrismaClient {
  const prisma = {
    $queryRaw: async () => [{ ok: 1 }],
    $disconnect: async () => undefined,
    $transaction: async (ops: unknown) => {
      if (Array.isArray(ops)) {
        return Promise.all(ops);
      }
      if (typeof ops === 'function') {
        return (ops as (tx: unknown) => unknown)(prisma);
      }
      return ops;
    },
    user: {
      findUnique: async ({ where }: { where: { id: string } }) => {
        return store.users.get(where.id) ?? null;
      },
    },
    listing: {
      findMany: async ({
        where,
      }: {
        where?: { id?: { in?: string[] }; deletedAt?: null };
      }) => {
        const ids = where?.id?.in;
        const results: MockListing[] = [];
        for (const item of store.listings.values()) {
          if (where?.deletedAt === null && item.deletedAt !== null) continue;
          if (ids && !ids.includes(item.id)) continue;
          results.push({ ...item });
        }
        return results;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const existing = store.listings.get(where.id);
        if (!existing) {
          throw new Error(`Listing ${where.id} not found`);
        }
        const updated: MockListing = { ...existing };
        if ('status' in data && typeof data.status === 'string') {
          updated.status = data.status as MockListing['status'];
        }
        if ('publishedAt' in data) {
          updated.publishedAt = data.publishedAt as Date | null;
        }
        if ('expiresAt' in data) {
          updated.expiresAt = data.expiresAt as Date | null;
        }
        if ('deletedAt' in data) {
          updated.deletedAt = data.deletedAt as Date | null;
        }
        if ('priceInr' in data && typeof data.priceInr === 'number') {
          updated.priceInr = data.priceInr;
        }
        if (
          'version' in data &&
          typeof data.version === 'object' &&
          data.version !== null &&
          'increment' in data.version
        ) {
          updated.version += (data.version as { increment: number }).increment;
        }
        store.listings.set(where.id, updated);
        return { ...updated };
      },
    },
    listingPriceHistory: {
      create: async ({
        data,
      }: {
        data: {
          listingId: string;
          oldPriceInr: number;
          newPriceInr: number;
          changedById: string;
          source: string;
        };
      }) => {
        const entry: MockPriceHistory = {
          id: makeUuid('99000000', store.priceHistory.length + 1),
          listingId: data.listingId,
          oldPriceInr: data.oldPriceInr,
          newPriceInr: data.newPriceInr,
          changedById: data.changedById,
          source: data.source,
          createdAt: new Date(),
        };
        store.priceHistory.push(entry);
        return entry;
      },
    },
    conversation: {
      findMany: async ({
        where,
        take,
      }: {
        where?: { sellerId?: string };
        take?: number;
      }) => {
        const filtered = store.conversations
          .filter((c) => !where?.sellerId || c.sellerId === where.sellerId)
          .sort((a, b) => {
            const aTime = (a.lastMessageAt ?? a.updatedAt).getTime();
            const bTime = (b.lastMessageAt ?? b.updatedAt).getTime();
            return bTime - aTime;
          });
        return typeof take === 'number' ? filtered.slice(0, take) : filtered;
      },
    },
  };

  return prisma as unknown as PrismaClient;
}

async function createTestApp(store: MockStore): Promise<FastifyInstance> {
  const app = await buildApp({
    prisma: createMockPrisma(store),
    redis: createInMemoryRedis(),
    s3: createInMemoryS3Service(),
    queues: createInMemoryQueueRegistry(),
    env: { ...process.env, JWT_ACCESS_SECRET: TEST_JWT_SECRET },
    logger: false,
  });
  await app.ready();
  return app;
}

async function signUserToken(userId: string): Promise<string> {
  return signAccessToken(
    {
      userId,
      role: 'USER',
      sessionId: `sess-${userId}`,
      lang: 'en',
    },
    { secret: TEST_JWT_SECRET },
  );
}

describe('Broker Pro APIs', () => {
  const openApps: FastifyInstance[] = [];

  afterEach(async () => {
    while (openApps.length > 0) {
      const app = openApps.pop();
      if (app) {
        await app.close();
      }
    }
  });

  function createBaseStore(): MockStore {
    const users = new Map<string, MockUser>([
      [SELLER_ID, createMockUser({ id: SELLER_ID, displayName: 'Pro Broker', quotaTier: 'PRO' })],
      [OTHER_SELLER_ID, createMockUser({ id: OTHER_SELLER_ID, displayName: 'Other Seller' })],
    ]);
    return {
      users,
      listings: new Map<string, MockListing>(),
      priceHistory: [],
      conversations: [],
    };
  }

  describe('POST /v1/listings/bulk-action', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const store = createBaseStore();
      const app = await createTestApp(store);
      openApps.push(app);

      const resp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        payload: {
          listingIds: [makeUuid('30000000', 1)],
          action: 'PUBLISH',
        },
      });

      expect(resp.statusCode).toBe(401);
    });

    it('rejects empty listingIds and >50 listingIds with 400', async () => {
      const store = createBaseStore();
      const app = await createTestApp(store);
      openApps.push(app);
      const token = await signUserToken(SELLER_ID);

      const emptyResp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          listingIds: [],
          action: 'PUBLISH',
        },
      });
      expect(emptyResp.statusCode).toBe(400);

      const tooManyIds = Array.from({ length: 51 }, (_, idx) => makeUuid('30000000', idx + 1));
      const tooManyResp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          listingIds: tooManyIds,
          action: 'PAUSE',
        },
      });
      expect(tooManyResp.statusCode).toBe(400);
    });

    it('rejects PRICE_ADJUST_PCT without valid percentDelta or out of bounds with 400', async () => {
      const store = createBaseStore();
      const app = await createTestApp(store);
      openApps.push(app);
      const token = await signUserToken(SELLER_ID);
      const id = makeUuid('30000000', 1);

      const missingDeltaResp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          listingIds: [id],
          action: 'PRICE_ADJUST_PCT',
        },
      });
      expect(missingDeltaResp.statusCode).toBe(400);

      const belowMinResp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          listingIds: [id],
          action: 'PRICE_ADJUST_PCT',
          percentDelta: -51,
        },
      });
      expect(belowMinResp.statusCode).toBe(400);

      const aboveMaxResp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          listingIds: [id],
          action: 'PRICE_ADJUST_PCT',
          percentDelta: 101,
        },
      });
      expect(aboveMaxResp.statusCode).toBe(400);
    });

    it('enforces ownership: skips/reports non-owned & missing listings while mutating owned ones', async () => {
      const store = createBaseStore();
      const ownedId = makeUuid('30000000', 1);
      const nonOwnedId = makeUuid('30000000', 2);
      const missingId = makeUuid('30000000', 3);
      const deletedId = makeUuid('30000000', 4);

      store.listings.set(ownedId, {
        id: ownedId,
        sellerId: SELLER_ID,
        status: 'ACTIVE',
        listingType: 'SALE',
        priceInr: 100000,
        publishedAt: new Date('2026-01-01T00:00:00.000Z'),
        expiresAt: new Date('2026-02-01T00:00:00.000Z'),
        deletedAt: null,
        version: 1,
      });
      store.listings.set(nonOwnedId, {
        id: nonOwnedId,
        sellerId: OTHER_SELLER_ID,
        status: 'ACTIVE',
        listingType: 'SALE',
        priceInr: 200000,
        publishedAt: new Date('2026-01-01T00:00:00.000Z'),
        expiresAt: new Date('2026-02-01T00:00:00.000Z'),
        deletedAt: null,
        version: 1,
      });
      store.listings.set(deletedId, {
        id: deletedId,
        sellerId: SELLER_ID,
        status: 'REMOVED',
        listingType: 'SALE',
        priceInr: 150000,
        publishedAt: null,
        expiresAt: null,
        deletedAt: new Date('2026-01-02T00:00:00.000Z'),
        version: 2,
      });

      const app = await createTestApp(store);
      openApps.push(app);
      const token = await signUserToken(SELLER_ID);

      const resp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          // Include duplicate ownedId to verify deduplication
          listingIds: [ownedId, ownedId, nonOwnedId, missingId, deletedId],
          action: 'PAUSE',
        },
      });

      expect(resp.statusCode).toBe(200);
      const body = resp.json() as {
        data: {
          action: string;
          succeededCount: number;
          failedCount: number;
          updatedIds: string[];
          errors: Array<{ listingId: string; reason: string }>;
        };
      };

      expect(body.data.action).toBe('PAUSE');
      expect(body.data.succeededCount).toBe(1);
      expect(body.data.failedCount).toBe(3);
      expect(body.data.updatedIds).toEqual([ownedId]);
      expect(body.data.errors).toEqual([
        { listingId: nonOwnedId, reason: 'You do not own this listing' },
        { listingId: missingId, reason: 'Listing not found or already deleted' },
        { listingId: deletedId, reason: 'Listing not found or already deleted' },
      ]);

      // Owned listing mutated; non-owned untouched
      expect(store.listings.get(ownedId)?.status).toBe('PAUSED');
      expect(store.listings.get(ownedId)?.version).toBe(2);
      expect(store.listings.get(nonOwnedId)?.status).toBe('ACTIVE');
      expect(store.listings.get(nonOwnedId)?.version).toBe(1);
    });

    it('handles PUBLISH for DRAFT, PAUSED, EXPIRED and rejects invalid statuses', async () => {
      const store = createBaseStore();
      const draftId = makeUuid('31000000', 1);
      const pausedId = makeUuid('31000000', 2);
      const expiredId = makeUuid('31000000', 3);
      const soldId = makeUuid('31000000', 4);
      const originalPublishedAt = new Date('2025-11-01T00:00:00.000Z');

      store.listings.set(draftId, {
        id: draftId,
        sellerId: SELLER_ID,
        status: 'DRAFT',
        listingType: 'SALE',
        priceInr: 50000,
        publishedAt: null,
        expiresAt: null,
        deletedAt: null,
        version: 1,
      });
      store.listings.set(pausedId, {
        id: pausedId,
        sellerId: SELLER_ID,
        status: 'PAUSED',
        listingType: 'SALE',
        priceInr: 75000,
        publishedAt: originalPublishedAt,
        expiresAt: null,
        deletedAt: null,
        version: 3,
      });
      store.listings.set(expiredId, {
        id: expiredId,
        sellerId: SELLER_ID,
        status: 'EXPIRED',
        listingType: 'SALE',
        priceInr: 90000,
        publishedAt: originalPublishedAt,
        expiresAt: new Date('2025-12-01T00:00:00.000Z'),
        deletedAt: null,
        version: 2,
      });
      store.listings.set(soldId, {
        id: soldId,
        sellerId: SELLER_ID,
        status: 'SOLD',
        listingType: 'SALE',
        priceInr: 80000,
        publishedAt: originalPublishedAt,
        expiresAt: null,
        deletedAt: null,
        version: 4,
      });

      const app = await createTestApp(store);
      openApps.push(app);
      const token = await signUserToken(SELLER_ID);

      const beforeMs = Date.now();
      const resp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          listingIds: [draftId, pausedId, expiredId, soldId],
          action: 'PUBLISH',
        },
      });

      expect(resp.statusCode).toBe(200);
      const body = resp.json().data;
      expect(body.succeededCount).toBe(3);
      expect(body.failedCount).toBe(1);
      expect(body.updatedIds).toEqual([draftId, pausedId, expiredId]);
      expect(body.errors).toEqual([
        { listingId: soldId, reason: 'Cannot publish listing in SOLD status' },
      ]);

      const updatedDraft = store.listings.get(draftId)!;
      expect(updatedDraft.status).toBe('ACTIVE');
      expect(updatedDraft.publishedAt).not.toBeNull();
      expect(updatedDraft.expiresAt!.getTime()).toBeGreaterThanOrEqual(
        beforeMs + 29 * 24 * 60 * 60 * 1000,
      );
      expect(updatedDraft.version).toBe(2);

      // Existing publishedAt is preserved on re-publish
      expect(store.listings.get(pausedId)?.publishedAt?.toISOString()).toBe(
        originalPublishedAt.toISOString(),
      );
      expect(store.listings.get(expiredId)?.status).toBe('ACTIVE');
      expect(store.listings.get(soldId)?.status).toBe('SOLD');
    });

    it('handles PAUSE for ACTIVE and RESERVED and rejects DRAFT', async () => {
      const store = createBaseStore();
      const activeId = makeUuid('32000000', 1);
      const reservedId = makeUuid('32000000', 2);
      const draftId = makeUuid('32000000', 3);

      store.listings.set(activeId, {
        id: activeId,
        sellerId: SELLER_ID,
        status: 'ACTIVE',
        listingType: 'SALE',
        priceInr: 100000,
        publishedAt: new Date(),
        expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        deletedAt: null,
        version: 1,
      });
      store.listings.set(reservedId, {
        id: reservedId,
        sellerId: SELLER_ID,
        status: 'RESERVED',
        listingType: 'SALE',
        priceInr: 120000,
        publishedAt: new Date(),
        expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        deletedAt: null,
        version: 2,
      });
      store.listings.set(draftId, {
        id: draftId,
        sellerId: SELLER_ID,
        status: 'DRAFT',
        listingType: 'SALE',
        priceInr: 50000,
        publishedAt: null,
        expiresAt: null,
        deletedAt: null,
        version: 1,
      });

      const app = await createTestApp(store);
      openApps.push(app);
      const token = await signUserToken(SELLER_ID);

      const resp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          listingIds: [activeId, reservedId, draftId],
          action: 'PAUSE',
        },
      });

      expect(resp.statusCode).toBe(200);
      const body = resp.json().data;
      expect(body.succeededCount).toBe(2);
      expect(body.failedCount).toBe(1);
      expect(body.updatedIds).toEqual([activeId, reservedId]);
      expect(body.errors).toEqual([
        { listingId: draftId, reason: 'Cannot pause listing in DRAFT status' },
      ]);

      expect(store.listings.get(activeId)?.status).toBe('PAUSED');
      expect(store.listings.get(reservedId)?.status).toBe('PAUSED');
      expect(store.listings.get(draftId)?.status).toBe('DRAFT');
    });

    it('handles RENEW for ACTIVE, EXPIRED, PAUSED and rejects DRAFT', async () => {
      const store = createBaseStore();
      const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
      const tenDaysFromNow = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
      const pastDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);

      const activeId = makeUuid('33000000', 1);
      const expiredId = makeUuid('33000000', 2);
      const pausedId = makeUuid('33000000', 3);
      const draftId = makeUuid('33000000', 4);

      store.listings.set(activeId, {
        id: activeId,
        sellerId: SELLER_ID,
        status: 'ACTIVE',
        listingType: 'SALE',
        priceInr: 100000,
        publishedAt: pastDate,
        expiresAt: tenDaysFromNow,
        deletedAt: null,
        version: 1,
      });
      store.listings.set(expiredId, {
        id: expiredId,
        sellerId: SELLER_ID,
        status: 'EXPIRED',
        listingType: 'SALE',
        priceInr: 100000,
        publishedAt: pastDate,
        expiresAt: pastDate,
        deletedAt: null,
        version: 1,
      });
      store.listings.set(pausedId, {
        id: pausedId,
        sellerId: SELLER_ID,
        status: 'PAUSED',
        listingType: 'SALE',
        priceInr: 100000,
        publishedAt: pastDate,
        expiresAt: pastDate,
        deletedAt: null,
        version: 1,
      });
      store.listings.set(draftId, {
        id: draftId,
        sellerId: SELLER_ID,
        status: 'DRAFT',
        listingType: 'SALE',
        priceInr: 100000,
        publishedAt: null,
        expiresAt: null,
        deletedAt: null,
        version: 1,
      });

      const app = await createTestApp(store);
      openApps.push(app);
      const token = await signUserToken(SELLER_ID);

      const beforeMs = Date.now();
      const resp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          listingIds: [activeId, expiredId, pausedId, draftId],
          action: 'RENEW',
        },
      });

      expect(resp.statusCode).toBe(200);
      const body = resp.json().data;
      expect(body.succeededCount).toBe(3);
      expect(body.failedCount).toBe(1);
      expect(body.updatedIds).toEqual([activeId, expiredId, pausedId]);
      expect(body.errors).toEqual([
        { listingId: draftId, reason: 'Cannot renew listing in DRAFT status' },
      ]);

      // Future expiry is extended by 30 days from existing expiresAt
      expect(store.listings.get(activeId)?.expiresAt?.getTime()).toBe(
        tenDaysFromNow.getTime() + thirtyDaysMs,
      );
      expect(store.listings.get(activeId)?.status).toBe('ACTIVE');

      // EXPIRED becomes ACTIVE and expires ~30 days from now
      expect(store.listings.get(expiredId)?.status).toBe('ACTIVE');
      expect(store.listings.get(expiredId)?.expiresAt!.getTime()).toBeGreaterThanOrEqual(
        beforeMs + thirtyDaysMs - 1000,
      );

      // PAUSED stays PAUSED with refreshed expiry
      expect(store.listings.get(pausedId)?.status).toBe('PAUSED');
      expect(store.listings.get(pausedId)?.expiresAt!.getTime()).toBeGreaterThanOrEqual(
        beforeMs + thirtyDaysMs - 1000,
      );
    });

    it('handles DELETE by soft-deleting owned listings and marking REMOVED', async () => {
      const store = createBaseStore();
      const id1 = makeUuid('34000000', 1);
      const id2 = makeUuid('34000000', 2);

      store.listings.set(id1, {
        id: id1,
        sellerId: SELLER_ID,
        status: 'ACTIVE',
        listingType: 'SALE',
        priceInr: 100000,
        publishedAt: new Date(),
        expiresAt: new Date(),
        deletedAt: null,
        version: 1,
      });
      store.listings.set(id2, {
        id: id2,
        sellerId: SELLER_ID,
        status: 'DRAFT',
        listingType: 'SALE',
        priceInr: 50000,
        publishedAt: null,
        expiresAt: null,
        deletedAt: null,
        version: 5,
      });

      const app = await createTestApp(store);
      openApps.push(app);
      const token = await signUserToken(SELLER_ID);

      const resp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          listingIds: [id1, id2],
          action: 'DELETE',
        },
      });

      expect(resp.statusCode).toBe(200);
      const body = resp.json().data;
      expect(body.succeededCount).toBe(2);
      expect(body.failedCount).toBe(0);
      expect(body.updatedIds).toEqual([id1, id2]);

      expect(store.listings.get(id1)?.status).toBe('REMOVED');
      expect(store.listings.get(id1)?.deletedAt).toBeInstanceOf(Date);
      expect(store.listings.get(id1)?.version).toBe(2);
      expect(store.listings.get(id2)?.status).toBe('REMOVED');
      expect(store.listings.get(id2)?.deletedAt).toBeInstanceOf(Date);
      expect(store.listings.get(id2)?.version).toBe(6);
    });

    it('handles PRICE_ADJUST_PCT: updates prices, writes ListingPriceHistory, and skips GIVEAWAY/SOLD', async () => {
      const store = createBaseStore();
      const saleId = makeUuid('35000000', 1);
      const rentId = makeUuid('35000000', 2);
      const giveawayId = makeUuid('35000000', 3);
      const soldId = makeUuid('35000000', 4);

      store.listings.set(saleId, {
        id: saleId,
        sellerId: SELLER_ID,
        status: 'ACTIVE',
        listingType: 'SALE',
        priceInr: 1000000,
        publishedAt: new Date(),
        expiresAt: new Date(),
        deletedAt: null,
        version: 1,
      });
      store.listings.set(rentId, {
        id: rentId,
        sellerId: SELLER_ID,
        status: 'PAUSED',
        listingType: 'RENT',
        priceInr: 25000,
        publishedAt: new Date(),
        expiresAt: new Date(),
        deletedAt: null,
        version: 2,
      });
      store.listings.set(giveawayId, {
        id: giveawayId,
        sellerId: SELLER_ID,
        status: 'ACTIVE',
        listingType: 'GIVEAWAY',
        priceInr: 0,
        publishedAt: new Date(),
        expiresAt: new Date(),
        deletedAt: null,
        version: 1,
      });
      store.listings.set(soldId, {
        id: soldId,
        sellerId: SELLER_ID,
        status: 'SOLD',
        listingType: 'SALE',
        priceInr: 500000,
        publishedAt: new Date(),
        expiresAt: new Date(),
        deletedAt: null,
        version: 3,
      });

      const app = await createTestApp(store);
      openApps.push(app);
      const token = await signUserToken(SELLER_ID);

      // -15% adjustment
      const downResp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          listingIds: [saleId, rentId, giveawayId, soldId],
          action: 'PRICE_ADJUST_PCT',
          percentDelta: -15,
        },
      });

      expect(downResp.statusCode).toBe(200);
      const downBody = downResp.json().data;
      expect(downBody.succeededCount).toBe(2);
      expect(downBody.failedCount).toBe(2);
      expect(downBody.updatedIds).toEqual([saleId, rentId]);
      expect(downBody.errors).toEqual([
        { listingId: giveawayId, reason: 'Cannot adjust price on a GIVEAWAY listing' },
        { listingId: soldId, reason: 'Cannot adjust price for listing in SOLD status' },
      ]);

      expect(store.listings.get(saleId)?.priceInr).toBe(850000);
      expect(store.listings.get(saleId)?.version).toBe(2);
      expect(store.listings.get(rentId)?.priceInr).toBe(21250);
      expect(store.listings.get(rentId)?.version).toBe(3);

      expect(store.priceHistory).toHaveLength(2);
      expect(store.priceHistory[0]).toMatchObject({
        listingId: saleId,
        oldPriceInr: 1000000,
        newPriceInr: 850000,
        changedById: SELLER_ID,
        source: 'SELLER',
      });
      expect(store.priceHistory[1]).toMatchObject({
        listingId: rentId,
        oldPriceInr: 25000,
        newPriceInr: 21250,
        changedById: SELLER_ID,
        source: 'SELLER',
      });

      // +20% adjustment on saleId
      const upResp = await app.inject({
        method: 'POST',
        url: '/v1/listings/bulk-action',
        headers: { Authorization: `Bearer ${token}` },
        payload: {
          listingIds: [saleId],
          action: 'PRICE_ADJUST_PCT',
          percentDelta: 20,
        },
      });

      expect(upResp.statusCode).toBe(200);
      expect(store.listings.get(saleId)?.priceInr).toBe(1020000);
      expect(store.priceHistory).toHaveLength(3);
      expect(store.priceHistory[2]).toMatchObject({
        listingId: saleId,
        oldPriceInr: 850000,
        newPriceInr: 1020000,
        changedById: SELLER_ID,
        source: 'SELLER',
      });
    });
  });

  describe('GET /v1/me/leads', () => {
    function seedLeadsStore(): MockStore {
      const store = createBaseStore();

      // 1. NEW lead (unread chat, no offers, no visits)
      store.conversations.push({
        id: makeUuid('40000000', 1),
        sellerId: SELLER_ID,
        status: 'OPEN',
        dealStage: 'INQUIRY',
        sellerUnreadCount: 3,
        lastMessageAt: new Date('2026-06-05T10:00:00.000Z'),
        updatedAt: new Date('2026-06-05T10:00:00.000Z'),
        listing: {
          id: makeUuid('50000000', 1),
          publicCode: 'SLX-NEW1',
          title: '3BHK Kakkanad Flat',
          priceInr: 7500000,
          modeKey: 'properties',
          status: 'ACTIVE',
        },
        buyer: {
          id: BUYER_1_ID,
          displayName: 'Arjun Menon',
          phoneVerified: true,
          govtIdVerified: false,
          isDealer: false,
        },
        lastMessage: {
          id: makeUuid('60000000', 1),
          type: 'TEXT',
          body: 'Is this still available?',
          createdAt: new Date('2026-06-05T10:00:00.000Z'),
        },
        offers: [],
        visits: [],
      });

      // 2. OFFER lead (PENDING offer, unread chat, non-text message preview fallback)
      store.conversations.push({
        id: makeUuid('40000000', 2),
        sellerId: SELLER_ID,
        status: 'OPEN',
        dealStage: 'OFFER_MADE',
        sellerUnreadCount: 1,
        lastMessageAt: new Date('2026-06-04T10:00:00.000Z'),
        updatedAt: new Date('2026-06-04T10:00:00.000Z'),
        listing: {
          id: makeUuid('50000000', 2),
          publicCode: 'SLX-OFR1',
          title: '10 Cent Plot Edappally',
          priceInr: 9000000,
          modeKey: 'properties',
          status: 'ACTIVE',
        },
        buyer: {
          id: BUYER_2_ID,
          displayName: 'Sneha Nair',
          phoneVerified: true,
          govtIdVerified: true,
          isDealer: true,
        },
        lastMessage: {
          id: makeUuid('60000000', 2),
          type: 'OFFER',
          body: null,
          createdAt: new Date('2026-06-04T10:00:00.000Z'),
        },
        offers: [
          {
            id: makeUuid('70000000', 1),
            amountInr: 8500000,
            status: 'PENDING',
          },
        ],
        visits: [],
      });

      // 3. VISIT lead (has both COUNTERED offer and CONFIRMED visit -> VISIT takes precedence)
      store.conversations.push({
        id: makeUuid('40000000', 3),
        sellerId: SELLER_ID,
        status: 'OPEN',
        dealStage: 'VISIT_SCHEDULED',
        sellerUnreadCount: 0,
        lastMessageAt: new Date('2026-06-03T10:00:00.000Z'),
        updatedAt: new Date('2026-06-03T10:00:00.000Z'),
        listing: {
          id: makeUuid('50000000', 3),
          publicCode: 'SLX-VST1',
          title: 'Commercial Space MG Road',
          priceInr: 15000000,
          modeKey: 'properties',
          status: 'ACTIVE',
        },
        buyer: {
          id: BUYER_1_ID,
          displayName: 'Arjun Menon',
          phoneVerified: true,
          govtIdVerified: false,
          isDealer: false,
        },
        lastMessage: {
          id: makeUuid('60000000', 3),
          type: 'TEXT',
          body: 'See you tomorrow at 4pm',
          createdAt: new Date('2026-06-03T10:00:00.000Z'),
        },
        offers: [
          {
            id: makeUuid('70000000', 2),
            amountInr: 14500000,
            status: 'COUNTERED',
          },
        ],
        visits: [
          {
            id: makeUuid('80000000', 1),
            scheduledAt: new Date('2026-06-10T10:30:00.000Z'),
            status: 'CONFIRMED',
          },
        ],
      });

      // 4. CLOSED lead via ACCEPTED offer (NOT counted in pendingOffers)
      store.conversations.push({
        id: makeUuid('40000000', 4),
        sellerId: SELLER_ID,
        status: 'OPEN',
        dealStage: 'ACCEPTED',
        sellerUnreadCount: 0,
        lastMessageAt: new Date('2026-06-02T10:00:00.000Z'),
        updatedAt: new Date('2026-06-02T10:00:00.000Z'),
        listing: {
          id: makeUuid('50000000', 4),
          publicCode: 'SLX-CLS1',
          title: '2BHK Aluva Apartment',
          priceInr: 4500000,
          modeKey: 'properties',
          status: 'RESERVED',
        },
        buyer: {
          id: BUYER_2_ID,
          displayName: 'Sneha Nair',
          phoneVerified: true,
          govtIdVerified: true,
          isDealer: true,
        },
        lastMessage: null,
        offers: [
          {
            id: makeUuid('70000000', 3),
            amountInr: 4400000,
            status: 'ACCEPTED',
          },
        ],
        visits: [],
      });

      // 5. CLOSED lead via SOLD listing
      store.conversations.push({
        id: makeUuid('40000000', 5),
        sellerId: SELLER_ID,
        status: 'CLOSED',
        dealStage: 'COMPLETED',
        sellerUnreadCount: 0,
        lastMessageAt: new Date('2026-06-01T10:00:00.000Z'),
        updatedAt: new Date('2026-06-01T10:00:00.000Z'),
        listing: {
          id: makeUuid('50000000', 5),
          publicCode: 'SLX-SLD1',
          title: 'Villa in Tripunithura',
          priceInr: 12000000,
          modeKey: 'properties',
          status: 'SOLD',
        },
        buyer: {
          id: BUYER_1_ID,
          displayName: 'Arjun Menon',
          phoneVerified: true,
          govtIdVerified: false,
          isDealer: false,
        },
        lastMessage: {
          id: makeUuid('60000000', 5),
          type: 'TEXT',
          body: 'Thanks for the smooth deal!',
          createdAt: new Date('2026-06-01T10:00:00.000Z'),
        },
        offers: [],
        visits: [],
      });

      // 6. Another seller's conversation (must be excluded)
      store.conversations.push({
        id: makeUuid('40000000', 6),
        sellerId: OTHER_SELLER_ID,
        status: 'OPEN',
        dealStage: 'INQUIRY',
        sellerUnreadCount: 5,
        lastMessageAt: new Date('2026-06-06T10:00:00.000Z'),
        updatedAt: new Date('2026-06-06T10:00:00.000Z'),
        listing: {
          id: makeUuid('50000000', 6),
          publicCode: 'SLX-OTH1',
          title: 'Other Seller Property',
          priceInr: 3000000,
          modeKey: 'properties',
          status: 'ACTIVE',
        },
        buyer: {
          id: BUYER_1_ID,
          displayName: 'Arjun Menon',
          phoneVerified: true,
          govtIdVerified: false,
          isDealer: false,
        },
        lastMessage: null,
        offers: [],
        visits: [],
      });

      return store;
    }

    it('rejects unauthenticated requests with 401', async () => {
      const store = seedLeadsStore();
      const app = await createTestApp(store);
      openApps.push(app);

      const resp = await app.inject({
        method: 'GET',
        url: '/v1/me/leads',
      });

      expect(resp.statusCode).toBe(401);
    });

    it('returns accurate summary and items for stage=ALL (default)', async () => {
      const store = seedLeadsStore();
      const app = await createTestApp(store);
      openApps.push(app);
      const token = await signUserToken(SELLER_ID);

      const resp = await app.inject({
        method: 'GET',
        url: '/v1/me/leads',
        headers: { Authorization: `Bearer ${token}` },
      });

      expect(resp.statusCode).toBe(200);
      expect(resp.headers['cache-control']).toBe('no-store');

      const body = resp.json().data as {
        summary: {
          totalLeads: number;
          unreadChats: number;
          pendingOffers: number;
          upcomingVisits: number;
        };
        items: Array<{
          conversationId: string;
          leadStage: string;
          unreadCount: number;
          lastMessagePreview: string | null;
          latestOffer: { id: string; amountInr: number; status: string } | null;
          upcomingVisit: { id: string; scheduledAt: string; status: string } | null;
        }>;
      };

      expect(body.summary).toEqual({
        totalLeads: 5,
        unreadChats: 2,
        pendingOffers: 2, // 1 PENDING + 1 COUNTERED (ACCEPTED excluded)
        upcomingVisits: 1,
      });

      expect(body.items).toHaveLength(5);
      expect(body.items.map((i) => i.leadStage)).toEqual([
        'NEW',
        'OFFER',
        'VISIT',
        'CLOSED',
        'CLOSED',
      ]);

      // Verify preview fallbacks
      expect(body.items[0]?.lastMessagePreview).toBe('Is this still available?');
      expect(body.items[1]?.lastMessagePreview).toBe('[OFFER]');
      expect(body.items[3]?.lastMessagePreview).toBeNull();
    });

    it('correctly filters by stage=ALL|NEW|OFFER|VISIT|CLOSED while keeping full summary', async () => {
      const store = seedLeadsStore();
      const app = await createTestApp(store);
      openApps.push(app);
      const token = await signUserToken(SELLER_ID);

      const expectedByStage: Array<{
        stage: 'ALL' | 'NEW' | 'OFFER' | 'VISIT' | 'CLOSED';
        expectedIds: string[];
      }> = [
        {
          stage: 'ALL',
          expectedIds: [
            makeUuid('40000000', 1),
            makeUuid('40000000', 2),
            makeUuid('40000000', 3),
            makeUuid('40000000', 4),
            makeUuid('40000000', 5),
          ],
        },
        { stage: 'NEW', expectedIds: [makeUuid('40000000', 1)] },
        { stage: 'OFFER', expectedIds: [makeUuid('40000000', 2)] },
        { stage: 'VISIT', expectedIds: [makeUuid('40000000', 3)] },
        {
          stage: 'CLOSED',
          expectedIds: [makeUuid('40000000', 4), makeUuid('40000000', 5)],
        },
      ];

      for (const { stage, expectedIds } of expectedByStage) {
        const resp = await app.inject({
          method: 'GET',
          url: `/v1/me/leads?stage=${stage}`,
          headers: { Authorization: `Bearer ${token}` },
        });
        expect(resp.statusCode).toBe(200);
        const data = resp.json().data as {
          summary: {
            totalLeads: number;
            unreadChats: number;
            pendingOffers: number;
            upcomingVisits: number;
          };
          items: Array<{ conversationId: string; leadStage: string }>;
        };

        expect(data.summary).toEqual({
          totalLeads: 5,
          unreadChats: 2,
          pendingOffers: 2,
          upcomingVisits: 1,
        });
        expect(data.items.map((item) => item.conversationId)).toEqual(expectedIds);
        if (stage !== 'ALL') {
          for (const item of data.items) {
            expect(item.leadStage).toBe(stage);
          }
        }
      }
    });
  });

  describe('GET /v1/users/:id — isProSeller alignment', () => {
    it('returns isProSeller=true when quotaTier is PRO or isDealer is true, and false otherwise', async () => {
      const store = createBaseStore();
      const proOnlyId = makeUuid('61000000', 1);
      const dealerOnlyId = makeUuid('61000000', 2);
      const proAndDealerId = makeUuid('61000000', 3);
      const freeIndividualId = makeUuid('61000000', 4);

      store.users.set(
        proOnlyId,
        createMockUser({ id: proOnlyId, displayName: 'Pro Only', quotaTier: 'PRO', isDealer: false }),
      );
      store.users.set(
        dealerOnlyId,
        createMockUser({
          id: dealerOnlyId,
          displayName: 'Dealer Only',
          quotaTier: 'FREE',
          isDealer: true,
        }),
      );
      store.users.set(
        proAndDealerId,
        createMockUser({
          id: proAndDealerId,
          displayName: 'Pro Dealer',
          quotaTier: 'PRO',
          isDealer: true,
        }),
      );
      store.users.set(
        freeIndividualId,
        createMockUser({
          id: freeIndividualId,
          displayName: 'Regular Seller',
          quotaTier: 'FREE',
          isDealer: false,
        }),
      );

      const app = await createTestApp(store);
      openApps.push(app);

      const cases: Array<{
        userId: string;
        expectedIsProSeller: boolean;
        expectedIsDealer: boolean;
      }> = [
        { userId: proOnlyId, expectedIsProSeller: true, expectedIsDealer: false },
        { userId: dealerOnlyId, expectedIsProSeller: true, expectedIsDealer: true },
        { userId: proAndDealerId, expectedIsProSeller: true, expectedIsDealer: true },
        { userId: freeIndividualId, expectedIsProSeller: false, expectedIsDealer: false },
      ];

      for (const tc of cases) {
        const resp = await app.inject({
          method: 'GET',
          url: `/v1/users/${tc.userId}`,
        });
        expect(resp.statusCode).toBe(200);
        const profile = resp.json().data as {
          id: string;
          isProSeller: boolean;
          isDealer: boolean;
          verifications: string[];
        };
        expect(profile.id).toBe(tc.userId);
        expect(profile.isProSeller).toBe(tc.expectedIsProSeller);
        expect(profile.isDealer).toBe(tc.expectedIsDealer);
        if (tc.expectedIsDealer) {
          expect(profile.verifications).toContain('DEALER_GST');
        } else {
          expect(profile.verifications).not.toContain('DEALER_GST');
        }
      }
    });
  });
});
