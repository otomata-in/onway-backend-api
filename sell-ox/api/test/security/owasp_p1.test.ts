import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  assertNoLeakedPiiOrLocation,
} from '../../../packages/test-helpers/dist/privacyAsserts.js';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryS3Service,
  signAccessToken,
} from '../../src/app.js';

const TVM_KAZHAKKOOTTAM = { lat: 8.5681, lng: 76.8731 };
const TVM_BBOX = '76.80,8.45,77.00,8.65';

function makeSuffix(): string {
  return crypto.randomBytes(4).toString('hex');
}

function makeSyntheticPhone(seed: string): string {
  const digits = BigInt(`0x${crypto.createHash('sha256').update(seed).digest('hex').slice(0, 10)}`)
    .toString()
    .padStart(10, '0')
    .slice(0, 9);
  return `+917${digits}`;
}

describe('P1-SEC-01: OWASP API Top-10 (API1 BOLA, API3 Mass Assignment, API5 BFLA, API8 SQLi/Upload) & zero PII/location leak sweep', () => {
  let app: FastifyInstance;
  let jwtSecret: string;

  const createdUserIds: string[] = [];
  const createdListingIds: string[] = [];
  const createdMediaIds: string[] = [];
  const createdConversationIds: string[] = [];

  let userAId = '';
  let userBId = '';
  let userAToken = '';
  let userBToken = '';
  let userADraftId = '';
  let userAActiveId = '';
  let userAMediaId = '';
  let userAConvId = '';

  beforeAll(async () => {
    app = await buildApp({
      queues: createInMemoryQueueRegistry(),
      s3: createInMemoryS3Service(),
      logger: false,
    });
    await app.ready();
    jwtSecret = app.config.JWT_ACCESS_SECRET;

    const suffix = makeSuffix();
    userAId = crypto.randomUUID();
    userBId = crypto.randomUUID();

    await app.prisma.user.createMany({
      data: [
        {
          id: userAId,
          displayName: `Sec01 UserA ${suffix}`,
          phoneE164: makeSyntheticPhone(`sec01-a-${suffix}`),
          email: `sec01-a-${suffix}@sellox-test.invalid`,
          role: 'USER',
          status: 'ACTIVE',
          language: 'en',
          preferredModeKey: 'all',
          phoneVerified: true,
        },
        {
          id: userBId,
          displayName: `Sec01 UserB ${suffix}`,
          phoneE164: makeSyntheticPhone(`sec01-b-${suffix}`),
          email: `sec01-b-${suffix}@sellox-test.invalid`,
          role: 'USER',
          status: 'ACTIVE',
          language: 'en',
          preferredModeKey: 'all',
          phoneVerified: true,
        },
      ],
    });
    createdUserIds.push(userAId, userBId);

    userAToken = await signAccessToken(
      { userId: userAId, role: 'USER', sessionId: crypto.randomUUID(), lang: 'en' },
      { secret: jwtSecret },
    );
    userBToken = await signAccessToken(
      { userId: userBId, role: 'USER', sessionId: crypto.randomUUID(), lang: 'en' },
      { secret: jwtSecret },
    );

    // User A creates a private DRAFT listing
    const draftRes = await app.inject({
      method: 'POST',
      url: '/v1/listings',
      headers: {
        authorization: `Bearer ${userAToken}`,
        'idempotency-key': `sec01-draft-${suffix}`,
      },
      payload: {
        categoryKey: 'motors.bike',
        listingType: 'SALE',
        title: `Sec01 Private Draft ${suffix}`,
        description: 'Private draft belonging only to User A.',
        priceInr: 45000,
        condition: 'GOOD',
        attributes: {
          brand: 'Honda',
          model: 'Shine',
          year: 2020,
          km_driven: 22000,
          fuel: 'petrol',
          transmission: 'manual',
          owners: 1,
          engine_cc: 125,
        },
        location: TVM_KAZHAKKOOTTAM,
        locationPrecision: 'APPROXIMATE',
      },
    });
    expect(draftRes.statusCode).toBe(201);
    userADraftId = draftRes.json().data.id as string;
    createdListingIds.push(userADraftId);

    // Attach 1 READY media item to User A's draft
    userAMediaId = crypto.randomUUID();
    await app.prisma.listingMedia.create({
      data: {
        id: userAMediaId,
        listingId: userADraftId,
        type: 'IMAGE',
        status: 'READY',
        sortOrder: 0,
        objectKeyRaw: `test/sec01/${userAMediaId}.jpg`,
        urlThumb: `http://localhost:9020/sellox-media/test/sec01/${userAMediaId}_320.webp`,
        urlCard: `http://localhost:9020/sellox-media/test/sec01/${userAMediaId}_720.webp`,
        urlFull: `http://localhost:9020/sellox-media/test/sec01/${userAMediaId}_1440.webp`,
        mimeType: 'image/jpeg',
        sizeBytes: 65432,
        width: 800,
        height: 600,
        takenInApp: true,
      },
    });
    createdMediaIds.push(userAMediaId);

    // Find an existing seeded active listing (owned by someone else) so User A can start a conversation
    const seededListing = await app.prisma.listing.findFirst({
      where: {
        status: 'ACTIVE',
        deletedAt: null,
        sellerId: { notIn: [userAId, userBId] },
      },
      select: { id: true },
    });
    expect(seededListing).not.toBeNull();
    userAActiveId = seededListing!.id;

    const convRes = await app.inject({
      method: 'POST',
      url: '/v1/conversations',
      headers: {
        authorization: `Bearer ${userAToken}`,
        'idempotency-key': `sec01-conv-${suffix}`,
      },
      payload: {
        listingId: userAActiveId,
        initialMessage: 'Hello, is this still available?',
      },
    });
    expect([200, 201]).toContain(convRes.statusCode);
    userAConvId = convRes.json().data.id as string;
    createdConversationIds.push(userAConvId);
  });

  afterAll(async () => {
    if (!app) return;
    try {
      if (createdConversationIds.length > 0) {
        await app.prisma.message.deleteMany({
          where: { conversationId: { in: createdConversationIds } },
        });
        await app.prisma.conversation.deleteMany({
          where: { id: { in: createdConversationIds } },
        });
      }
      if (createdListingIds.length > 0) {
        await app.prisma.listingPriceHistory.deleteMany({
          where: { listingId: { in: createdListingIds } },
        });
        await app.prisma.listingMedia.deleteMany({
          where: {
            OR: [
              { id: { in: createdMediaIds } },
              { listingId: { in: createdListingIds } },
            ],
          },
        });
        await app.prisma.listing.deleteMany({
          where: { id: { in: createdListingIds } },
        });
      }
      if (createdUserIds.length > 0) {
        await app.prisma.refreshToken.deleteMany({
          where: { userId: { in: createdUserIds } },
        });
        await app.prisma.notification.deleteMany({
          where: { userId: { in: createdUserIds } },
        });
        await app.prisma.user.deleteMany({
          where: { id: { in: createdUserIds } },
        });
      }
    } finally {
      await app.close();
    }
  });

  describe('API1 — Cross-user BOLA / IDOR protection', () => {
    it('blocks User B from reading, updating, publishing, deleting User A draft', async () => {
      const getRes = await app.inject({
        method: 'GET',
        url: `/v1/listings/${userADraftId}`,
        headers: { authorization: `Bearer ${userBToken}` },
      });
      expect([403, 404]).toContain(getRes.statusCode);

      const patchRes = await app.inject({
        method: 'PATCH',
        url: `/v1/listings/${userADraftId}`,
        headers: { authorization: `Bearer ${userBToken}` },
        payload: { priceInr: 1 },
      });
      expect([403, 404]).toContain(patchRes.statusCode);

      const pubRes = await app.inject({
        method: 'POST',
        url: `/v1/listings/${userADraftId}/publish`,
        headers: { authorization: `Bearer ${userBToken}` },
        payload: { acceptWarnings: true },
      });
      expect([403, 404]).toContain(pubRes.statusCode);

      const delRes = await app.inject({
        method: 'DELETE',
        url: `/v1/listings/${userADraftId}`,
        headers: { authorization: `Bearer ${userBToken}` },
      });
      expect([403, 404]).toContain(delRes.statusCode);
    });

    it('blocks User B from deleting or reordering User A media', async () => {
      const delMediaRes = await app.inject({
        method: 'DELETE',
        url: `/v1/media/${userAMediaId}`,
        headers: { authorization: `Bearer ${userBToken}` },
      });
      expect([403, 404]).toContain(delMediaRes.statusCode);

      const reorderRes = await app.inject({
        method: 'PATCH',
        url: `/v1/listings/${userADraftId}/media/order`,
        headers: { authorization: `Bearer ${userBToken}` },
        payload: { mediaIds: [userAMediaId] },
      });
      expect([403, 404]).toContain(reorderRes.statusCode);
    });

    it('blocks User B from reading or sending messages in User A conversation', async () => {
      const getConvRes = await app.inject({
        method: 'GET',
        url: `/v1/conversations/${userAConvId}`,
        headers: { authorization: `Bearer ${userBToken}` },
      });
      expect([403, 404]).toContain(getConvRes.statusCode);

      const getMsgsRes = await app.inject({
        method: 'GET',
        url: `/v1/conversations/${userAConvId}/messages`,
        headers: { authorization: `Bearer ${userBToken}` },
      });
      expect([403, 404]).toContain(getMsgsRes.statusCode);

      const sendMsgRes = await app.inject({
        method: 'POST',
        url: `/v1/conversations/${userAConvId}/messages`,
        headers: {
          authorization: `Bearer ${userBToken}`,
          'idempotency-key': `sec01-bola-msg-${makeSuffix()}`,
        },
        payload: {
          type: 'TEXT',
          body: 'Unauthorized message injection',
          clientTempId: crypto.randomUUID(),
        },
      });
      expect([403, 404]).toContain(sendMsgRes.statusCode);
    });
  });

  describe('API3 — Mass-assignment rejection', () => {
    it('does not allow PATCH /v1/me to escalate role, status, or quotaTier', async () => {
      const before = await app.prisma.user.findUnique({
        where: { id: userAId },
        select: { role: true, status: true, quotaTier: true },
      });
      expect(before).toEqual({
        role: 'USER',
        status: 'ACTIVE',
        quotaTier: 'FREE',
      });

      await app.inject({
        method: 'PATCH',
        url: '/v1/me',
        headers: { authorization: `Bearer ${userAToken}` },
        payload: {
          displayName: 'Safe Name Update',
          role: 'ADMIN',
          status: 'SUSPENDED',
          quotaTier: 'PRO',
          trustScore: 100,
        },
      });

      const after = await app.prisma.user.findUnique({
        where: { id: userAId },
        select: { role: true, status: true, quotaTier: true },
      });
      expect(after).toEqual({
        role: 'USER',
        status: 'ACTIVE',
        quotaTier: 'FREE',
      });
    });

    it('does not allow POST /v1/listings to force status=ACTIVE or spoof sellerId', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/v1/listings',
        headers: {
          authorization: `Bearer ${userAToken}`,
          'idempotency-key': `sec01-mass-${makeSuffix()}`,
        },
        payload: {
          categoryKey: 'motors.bike',
          listingType: 'SALE',
          title: `Sec01 Mass Assign ${makeSuffix()}`,
          priceInr: 15000,
          condition: 'GOOD',
          status: 'ACTIVE',
          sellerId: userBId,
          attributes: {
            brand: 'Honda',
            model: 'Activa',
            year: 2020,
            km_driven: 15000,
            fuel: 'petrol',
            transmission: 'automatic',
            owners: 1,
            engine_cc: 110,
          },
          location: TVM_KAZHAKKOOTTAM,
          locationPrecision: 'APPROXIMATE',
        },
      });

      expect(res.statusCode).toBe(201);
      const created = res.json().data;
      createdListingIds.push(created.id);
      expect(created.status).toBe('DRAFT');

      const dbRow = await app.prisma.listing.findUnique({
        where: { id: created.id },
        select: { sellerId: true, status: true },
      });
      expect(dbRow?.sellerId).toBe(userAId);
      expect(dbRow?.status).toBe('DRAFT');
    });
  });

  describe('API5 — BFLA (USER -> /v1/admin/*)', () => {
    it('returns 403 FORBIDDEN for regular USER calling all Phase 1 admin endpoints', async () => {
      const queueRes = await app.inject({
        method: 'GET',
        url: '/v1/admin/moderation/queue',
        headers: { authorization: `Bearer ${userAToken}` },
      });
      expect(queueRes.statusCode).toBe(403);
      expect(queueRes.json().error.code).toBe('FORBIDDEN');

      const metricsRes = await app.inject({
        method: 'GET',
        url: '/v1/admin/metrics',
        headers: { authorization: `Bearer ${userAToken}` },
      });
      expect(metricsRes.statusCode).toBe(403);
      expect(metricsRes.json().error.code).toBe('FORBIDDEN');

      const modRes = await app.inject({
        method: 'POST',
        url: `/v1/admin/listings/${userADraftId}/moderate`,
        headers: { authorization: `Bearer ${userAToken}` },
        payload: {
          action: 'APPROVE',
          reasonCode: 'MANUAL_REVIEW',
        },
      });
      expect(modRes.statusCode).toBe(403);
      expect(modRes.json().error.code).toBe('FORBIDDEN');

      const suspendRes = await app.inject({
        method: 'POST',
        url: `/v1/admin/users/${userBId}/suspend`,
        headers: { authorization: `Bearer ${userAToken}` },
        payload: {
          action: 'SUSPEND_USER',
          reason: 'Attempting privilege escalation',
        },
      });
      expect(suspendRes.statusCode).toBe(403);
      expect(suspendRes.json().error.code).toBe('FORBIDDEN');
    });
  });

  describe('API8 — SQLi attr.* key rejection & SVG upload rejection', () => {
    it('rejects malicious JSONB attr.* SQLi keys with 400 VALIDATION_ERROR', async () => {
      const searchRes = await app.inject({
        method: 'GET',
        url: `/v1/search?attr.${encodeURIComponent("brand') OR 1=1--")}=test`,
      });
      expect(searchRes.statusCode).toBe(400);
      expect(searchRes.json().error.code).toBe('VALIDATION_ERROR');

      const mapRes = await app.inject({
        method: 'GET',
        url: `/v1/map/listings?bbox=${TVM_BBOX}&zoom=13&attr.${encodeURIComponent('foo;DROP TABLE users--')}=x`,
      });
      expect(mapRes.statusCode).toBe(400);
      expect(mapRes.json().error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects image/svg+xml presign upload with 415 UNSUPPORTED_MEDIA_TYPE', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/v1/media/upload-url',
        headers: {
          authorization: `Bearer ${userAToken}`,
          'idempotency-key': `sec01-svg-${makeSuffix()}`,
        },
        payload: {
          purpose: 'LISTING',
          listingId: userADraftId,
          type: 'IMAGE',
          mimeType: 'image/svg+xml',
          sizeBytes: 1024,
        },
      });
      expect(res.statusCode).toBe(415);
      expect(res.json().error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
    });
  });

  describe('Zero PII & private location leak sweep across public endpoints', () => {
    it('contains zero phoneE164, email, or private location keys on public payloads', async () => {
      const endpoints = [
        `/v1/map/listings?bbox=${TVM_BBOX}&zoom=13&mode=all`,
        '/v1/search?mode=all&limit=10',
        `/v1/listings/${userAActiveId}`,
        '/v1/intel/market-stats?mode=real_estate&category=real_estate.land',
        `/v1/users/${userAId}`,
      ];

      for (const url of endpoints) {
        const res = await app.inject({ method: 'GET', url });
        expect(res.statusCode).toBe(200);
        assertNoLeakedPiiOrLocation(res.json(), {
          forbidApproximateBoundary: !url.startsWith('/v1/listings/'),
        });
      }
    });
  });
});
