import crypto from 'node:crypto';
import type { PrismaClient } from '@sellox/db';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  signAccessToken,
} from '../src/app.js';

const TEST_JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';
const USER_ID = '00000000-0000-4000-8000-000000000001';
const ADMIN_ID = '00000000-0000-4000-8000-000000000002';

interface StoredFeedback {
  id: string;
  userId: string | null;
  category: string;
  rating: number | null;
  message: string;
  appVersion: string | null;
  platform: string | null;
  locale: string | null;
  createdAt: Date;
}

function createMockPrisma(store: StoredFeedback[]): PrismaClient {
  return {
    $queryRaw: async () => [{ ok: 1 }],
    $disconnect: async () => undefined,
    user: {
      findUnique: async ({ where }: { where: { id: string } }) => ({
        id: where.id,
        role: where.id === ADMIN_ID ? 'ADMIN' : 'USER',
        status: 'ACTIVE',
        deletedAt: null,
      }),
    },
    appFeedback: {
      create: async ({
        data,
      }: {
        data: {
          userId: string | null;
          category: string;
          rating: number | null;
          message: string;
          appVersion: string | null;
          platform: string | null;
          locale: string | null;
        };
      }) => {
        const row: StoredFeedback = {
          id: crypto.randomUUID(),
          userId: data.userId,
          category: data.category,
          rating: data.rating,
          message: data.message,
          appVersion: data.appVersion,
          platform: data.platform,
          locale: data.locale,
          createdAt: new Date(Date.now() + store.length * 1000),
        };
        store.push(row);
        return { id: row.id };
      },
      findMany: async ({
        take,
        cursor,
        skip,
      }: {
        take: number;
        cursor?: { id: string };
        skip?: number;
      }) => {
        const sorted = [...store].sort((a, b) => {
          const dt = b.createdAt.getTime() - a.createdAt.getTime();
          if (dt !== 0) return dt;
          return b.id.localeCompare(a.id);
        });
        let start = 0;
        if (cursor?.id) {
          const idx = sorted.findIndex((r) => r.id === cursor.id);
          start = idx === -1 ? sorted.length : idx + (skip ?? 0);
        }
        return sorted.slice(start, start + take);
      },
    },
  } as unknown as PrismaClient;
}

describe('App Feedback API (/v1/app-feedback & /v1/admin/app-feedback)', () => {
  const openApps: Array<{ close(): Promise<void> }> = [];

  afterEach(async () => {
    while (openApps.length > 0) {
      const app = openApps.pop();
      if (app) {
        await app.close();
      }
    }
  });

  async function makeApp(store: StoredFeedback[]) {
    const app = await buildApp({
      prisma: createMockPrisma(store),
      redis: createInMemoryRedis(),
      s3: createInMemoryS3Service(),
      queues: createInMemoryQueueRegistry(),
      env: { ...process.env, JWT_ACCESS_SECRET: TEST_JWT_SECRET },
      logger: false,
    });
    openApps.push(app);
    await app.ready();
    return app;
  }

  it('allows anonymous feedback submission (201) with userId null', async () => {
    const store: StoredFeedback[] = [];
    const app = await makeApp(store);

    const resp = await app.inject({
      method: 'POST',
      url: '/v1/app-feedback',
      payload: {
        category: 'IDEA',
        rating: 5,
        message: '  Add dark mode for night browsing!  ',
        appVersion: '1.2.3',
        platform: 'android',
        locale: 'ml',
      },
    });

    expect(resp.statusCode).toBe(201);
    const body = resp.json();
    expect(body.data.id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(body.meta.requestId).toBeTruthy();

    expect(store).toHaveLength(1);
    expect(store[0]).toMatchObject({
      userId: null,
      category: 'IDEA',
      rating: 5,
      message: 'Add dark mode for night browsing!',
      appVersion: '1.2.3',
      platform: 'android',
      locale: 'ml',
    });
  });

  it('allows authenticated feedback submission (201) and stores userId', async () => {
    const store: StoredFeedback[] = [];
    const app = await makeApp(store);

    const token = await signAccessToken(
      { userId: USER_ID, role: 'USER', sessionId: 'sess-fb-1', lang: 'en' },
      { secret: TEST_JWT_SECRET },
    );

    const resp = await app.inject({
      method: 'POST',
      url: '/v1/app-feedback',
      headers: { Authorization: `Bearer ${token}` },
      payload: {
        category: 'BUG',
        rating: 2,
        message: 'Search filter resets after going back',
        platform: 'web',
      },
    });

    expect(resp.statusCode).toBe(201);
    expect(store).toHaveLength(1);
    expect(store[0]?.userId).toBe(USER_ID);
    expect(store[0]?.category).toBe('BUG');
    expect(store[0]?.rating).toBe(2);
    expect(store[0]?.platform).toBe('web');
  });

  it('rejects invalid payloads with 400 (short message, bad category, bad rating)', async () => {
    const store: StoredFeedback[] = [];
    const app = await makeApp(store);

    const shortMsg = await app.inject({
      method: 'POST',
      url: '/v1/app-feedback',
      payload: { category: 'OTHER', message: 'hi' },
    });
    expect(shortMsg.statusCode).toBe(400);

    const badCategory = await app.inject({
      method: 'POST',
      url: '/v1/app-feedback',
      payload: { category: 'COMPLAINT', message: 'Valid feedback message' },
    });
    expect(badCategory.statusCode).toBe(400);

    const badRating = await app.inject({
      method: 'POST',
      url: '/v1/app-feedback',
      payload: { category: 'PRAISE', rating: 6, message: 'Great marketplace app!' },
    });
    expect(badRating.statusCode).toBe(400);

    expect(store).toHaveLength(0);
  });

  it('protects GET /v1/admin/app-feedback (401 anon, 403 USER, 200 ADMIN with pagination)', async () => {
    const store: StoredFeedback[] = [];
    const app = await makeApp(store);

    // Seed two items via the public endpoint
    await app.inject({
      method: 'POST',
      url: '/v1/app-feedback',
      payload: { category: 'PRAISE', rating: 5, message: 'First feedback item' },
    });
    await app.inject({
      method: 'POST',
      url: '/v1/app-feedback',
      payload: { category: 'IDEA', rating: 4, message: 'Second feedback item' },
    });

    // 401 unauthenticated
    const anonResp = await app.inject({
      method: 'GET',
      url: '/v1/admin/app-feedback',
    });
    expect(anonResp.statusCode).toBe(401);

    // 403 for USER
    const userToken = await signAccessToken(
      { userId: USER_ID, role: 'USER', sessionId: 'sess-user-1', lang: 'en' },
      { secret: TEST_JWT_SECRET },
    );
    const userResp = await app.inject({
      method: 'GET',
      url: '/v1/admin/app-feedback',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    expect(userResp.statusCode).toBe(403);

    // 200 for ADMIN with pagination
    const adminToken = await signAccessToken(
      { userId: ADMIN_ID, role: 'ADMIN', sessionId: 'sess-admin-1', lang: 'en' },
      { secret: TEST_JWT_SECRET },
    );
    const page1 = await app.inject({
      method: 'GET',
      url: '/v1/admin/app-feedback?limit=1',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(page1.statusCode).toBe(200);
    const body1 = page1.json();
    expect(body1.data.items).toHaveLength(1);
    expect(body1.data.items[0].message).toBe('Second feedback item');
    expect(body1.data.nextCursor).toBe(body1.data.items[0].id);

    const page2 = await app.inject({
      method: 'GET',
      url: `/v1/admin/app-feedback?limit=1&cursor=${body1.data.nextCursor}`,
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(page2.statusCode).toBe(200);
    const body2 = page2.json();
    expect(body2.data.items).toHaveLength(1);
    expect(body2.data.items[0].message).toBe('First feedback item');
    expect(body2.data.nextCursor).toBeNull();
  });
});
